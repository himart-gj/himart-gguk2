import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  applyHiPlusPromoWithCardRule,
  buildPreedPromoTierRows,
  describeWoongjinRowBenefit,
  getHiPlusCardSpendRecommendedCount,
  getPreedPromoRowRecommendation,
  isHiPlusCardSpendMetCounts,
  PreedPromotionPopupModal,
  PreedPromotionTriggerBanner,
  resolveLotteMatchingTierKey,
  resolveLottePlanMonthlyCharge,
} from '../../components/PreedPromotionPopupModal';
import {
  createDefaultLottePlanDraft,
  evaluateLottePlanDraft,
} from '../../components/LottePlanCalcView';
import { ProposalPreviewSubAndHybrid } from '../../components/ProposalPreviewSubAndHybrid';
import { CustomerProposalSheet } from '../../components/CustomerProposalSheet';
import { CustomerShareQuoteView } from '../../components/CustomerShareQuoteView';
import {
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createInitialState,
  getLottePlanQuoteMeta,
  getSubCardBenefitLabel,
  rebuildLottePlanSimState,
} from '../../types/proposal';
import {
  decodeSharedQuoteToken,
  encodeCompactQuoteToken,
  loadConsultantProfile,
  SharedQuotePayload,
} from '../shareQuoteCodec';

test('1) Hi구독플러스 및 Hi웅진플랜 72·90·108 (1개~12개) 수리 검증', () => {
  const hi72_36 = buildPreedPromoTierRows({
    variant: 'hiplus',
    tierKey: 'hi72',
    supportPeriodMonths: 36,
  });
  assert.equal(hi72_36.rows.length, 12);
  assert.deepEqual(hi72_36.rows[0], {
    count: 1,
    monthlySupport: 20_000,
    totalSupport: 720_000,
    monthlyDeposit: 40_000,
    totalDeposit: 3_600_000,
  });
  assert.deepEqual(hi72_36.rows[7], {
    count: 8,
    monthlySupport: 160_000,
    totalSupport: 5_760_000,
    monthlyDeposit: 320_000,
    totalDeposit: 28_800_000,
  });
  assert.deepEqual(hi72_36.rows[11], {
    count: 12,
    monthlySupport: 240_000,
    totalSupport: 8_640_000,
    monthlyDeposit: 480_000,
    totalDeposit: 43_200_000,
  });

  const hi90_60 = buildPreedPromoTierRows({
    variant: 'hiplus',
    tierKey: 'hi90',
    supportPeriodMonths: 60,
  });
  assert.equal(hi90_60.rows[0].monthlySupport, 15_000);
  assert.equal(hi90_60.rows[5].count, 6);
  assert.equal(hi90_60.rows[5].monthlyDeposit, 300_000);

  const wj108 = buildPreedPromoTierRows({
    variant: 'woongjin',
    tierKey: 'hi108',
  });
  assert.equal(wj108.effectiveSupportMonths, 36);
  assert.equal(wj108.rows[4].count, 5);
  assert.equal(wj108.rows[4].monthlyDeposit, 300_000);
  assert.deepEqual(wj108.rows[11], {
    count: 12,
    monthlySupport: 360_000,
    totalSupport: 12_960_000,
    monthlyDeposit: 720_000,
    totalDeposit: 64_800_000,
  });
});

test('2) v125·v126 심플 표기: 프로모션 버튼 "프리드 명칭 + 프로모션" 큰 글자 단독 표기(간략 설명 0건) 및 팝업 총액 제거·금지어 0건 검증', () => {
  const hiplusPopupHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'hiplus',
      currentCounts: { hi72: 2, hi90: 0, hi108: 0 },
      supportPeriodMonths: 36,
      onSelectCounts: () => {},
    })
  );

  const hiplusBannerHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'hiplus',
      currentCounts: { hi72: 2, hi90: 0, hi108: 0 },
      supportPeriodMonths: 36,
      onSelectCounts: () => {},
    })
  );

  assert.ok(hiplusPopupHtml.includes('>72<'));
  assert.ok(hiplusPopupHtml.includes('>90<'));
  assert.ok(hiplusPopupHtml.includes('>108<'));
  for (let c = 1; c <= 12; c += 1) {
    assert.ok(hiplusPopupHtml.includes(`${c}개`), `${c}개 행이 표시되어야 함`);
  }
  assert.ok(hiplusPopupHtml.includes('월 지원금'));
  assert.ok(hiplusPopupHtml.includes('월 납부액'));
  assert.ok(hiplusPopupHtml.includes('90회 납입'));
  assert.ok(hiplusPopupHtml.includes('30회 거치'));
  assert.ok(hiplusPopupHtml.includes('120회 만기'));
  assert.ok(hiplusPopupHtml.includes('환급'));

  // 총지원금 / 총할인액 / 총 납부액 / (총 ...원) / · 총 72만 완전 제거 검증
  for (const html of [hiplusPopupHtml, hiplusBannerHtml]) {
    assert.ok(!html.includes('총지원금'));
    assert.ok(!html.includes('총할인액'));
    assert.ok(!html.includes('총 납부액'));
    assert.ok(!html.includes('(총 '));
    assert.ok(!html.includes('· 총 '));
    assert.ok(!html.includes('3,600,000'));
    assert.ok(!html.includes('7,200,000'));
    assert.ok(!html.includes('720,000'));
    assert.ok(!html.includes('1,440,000'));
    // v114 명칭 불변식
    assert.ok(!html.includes('상조'));
    assert.ok(!html.includes('웅진프리드'));
    assert.ok(!html.includes('하이프리드'));
  }

  // v126: 프로모션 트리거 버튼은 간략 설명 없이 큰 글자로 'Hi구독플러스 프로모션'만 표시
  const strippedHiplusText = hiplusBannerHtml.replace(/<[^>]+>/g, '').trim();
  assert.equal(strippedHiplusText, 'Hi구독플러스 프로모션');
  assert.ok(hiplusBannerHtml.includes('text-lg sm:text-xl font-black'));
  assert.ok(!hiplusBannerHtml.includes('월 40,000원 지원'));
  assert.ok(!hiplusBannerHtml.includes('월 80,000원 납부'));
  assert.ok(!hiplusBannerHtml.includes('90회 납입'));
  assert.ok(!hiplusBannerHtml.includes('혜택 보기'));
  assert.ok(!hiplusBannerHtml.includes('갯수 변경'));
});

test('2-B) v125·v126 롯데플랜(Hi웅진플랜) 팝업 카드 사용/미사용 직관 해석 및 트리거 버튼 "Hi웅진플랜 프로모션" 단독 표기 검증', () => {
  assert.equal(
    resolveLotteMatchingTierKey({
      isPlanApplied: true,
      spendManwon: 70,
      cardUsageMode: 'no_card',
    }),
    'hi72'
  );
  assert.equal(
    resolveLotteMatchingTierKey({
      isPlanApplied: true,
      spendManwon: 120,
      cardUsageMode: 'no_card',
    }),
    'hi90'
  );
  assert.equal(
    resolveLotteMatchingTierKey({
      isPlanApplied: true,
      spendManwon: 200,
      cardUsageMode: 'no_card',
    }),
    'hi108'
  );
  assert.equal(
    resolveLottePlanMonthlyCharge({
      isPlanApplied: true,
      spendManwon: 70,
      cardUsageMode: 'no_card',
    }),
    20_000
  );
  assert.equal(
    resolveLottePlanMonthlyCharge({
      isPlanApplied: true,
      spendManwon: 120,
      cardUsageMode: 'no_card',
    }),
    25_000
  );
  assert.equal(
    resolveLottePlanMonthlyCharge({
      isPlanApplied: true,
      spendManwon: 200,
      cardUsageMode: 'no_card',
    }),
    30_000
  );

  const useCard72x1 = describeWoongjinRowBenefit({
    monthlySupport: 20_000,
    monthlyDeposit: 40_000,
    cardUsageMode: 'use_card',
    isPlanApplied: true,
    planMonthlyCharge: 20_000,
  });
  assert.equal(useCard72x1.benefitPrimary, '월 20,000원 지원');
  assert.equal(useCard72x1.depositPrimary, '월 40,000원');
  assert.equal(useCard72x1.depositSub, '36개월 체감 월 20,000원');

  const noCard72x1 = describeWoongjinRowBenefit({
    monthlySupport: 20_000,
    monthlyDeposit: 40_000,
    cardUsageMode: 'no_card',
    isPlanApplied: true,
    planMonthlyCharge: 20_000,
  });
  assert.equal(noCard72x1.isWaiverOnly, true);
  assert.equal(noCard72x1.benefitPrimary, '청구금 무마');

  const noCard72x2 = describeWoongjinRowBenefit({
    monthlySupport: 40_000,
    monthlyDeposit: 80_000,
    cardUsageMode: 'no_card',
    isPlanApplied: true,
    planMonthlyCharge: 20_000,
  });
  assert.equal(noCard72x2.extraBillingDiscount, 20_000);
  assert.equal(noCard72x2.benefitPrimary, '월 20,000원 청구할인');
  assert.equal(noCard72x2.benefitSub, '청구금 무마 포함');

  const wjUseCardPopupHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'woongjin',
      currentCounts: { hi72: 1, hi90: 0, hi108: 0 },
      onSelectCounts: () => {},
      lottePlanContext: {
        isPlanApplied: true,
        spendManwon: 70,
        cardUsageMode: 'use_card',
      },
    })
  );
  assert.ok(wjUseCardPopupHtml.includes('카드 사용 시'));
  assert.ok(wjUseCardPopupHtml.includes('월 20,000원 지원'));
  assert.ok(wjUseCardPopupHtml.includes('36개월 체감 월 20,000원'));

  const wjNoCardPopupHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'woongjin',
      currentCounts: { hi72: 0, hi90: 0, hi108: 0 },
      onSelectCounts: () => {},
      lottePlanContext: {
        isPlanApplied: true,
        spendManwon: 120,
        cardUsageMode: 'no_card',
      },
    })
  );
  assert.ok(wjNoCardPopupHtml.includes('90 플랜 맞춤'));
  assert.ok(wjNoCardPopupHtml.includes('청구금 무마'));
  assert.ok(wjNoCardPopupHtml.includes('월 25,000원 청구할인'));
  assert.ok(wjNoCardPopupHtml.includes('★ 추천 최대 적립구간'));
  assert.ok(!wjNoCardPopupHtml.includes('추천 카드 사용실적충족'));

  const wjNoCardBanner1Html = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'woongjin',
      currentCounts: { hi72: 1, hi90: 0, hi108: 0 },
      onSelectCounts: () => {},
      lottePlanContext: {
        isPlanApplied: true,
        spendManwon: 70,
        cardUsageMode: 'no_card',
      },
    })
  );
  assert.equal(
    wjNoCardBanner1Html.replace(/<[^>]+>/g, '').trim(),
    'Hi웅진플랜 프로모션'
  );
});

test('2-C) v127 별표(★) 추천 배지(12구좌 최대 적립구간 + 구독 전용 72→32만/8개, 90→30만/6개, 108→30만/5개 카드 사용실적충족) 및 추천구간 이상 선택 시 카드 혜택 자동 활성화 검증', () => {
  // 1) 추천 행 매핑 정밀 검증
  assert.equal(getHiPlusCardSpendRecommendedCount('hi72'), 8); // 8 * 4만 = 32만원
  assert.equal(getHiPlusCardSpendRecommendedCount('hi90'), 6); // 6 * 5만 = 30만원
  assert.equal(getHiPlusCardSpendRecommendedCount('hi108'), 5); // 5 * 6만 = 30만원

  // 구독(hiplus): 각 구간별 카드실적충족 행 + 12개 최대 적립구간 행 정확히 2개씩만 별표 표시
  for (const [tierKey, cardSpendCount] of [
    ['hi72', 8],
    ['hi90', 6],
    ['hi108', 5],
  ] as const) {
    for (let count = 1; count <= 12; count += 1) {
      const rec = getPreedPromoRowRecommendation({
        variant: 'hiplus',
        tierKey,
        count,
      });
      if (count === cardSpendCount) {
        assert.deepEqual(rec, {
          kind: 'card_spend_met',
          badgeLabel: '★ 추천 카드 사용실적충족',
          starOnDeposit: true,
        });
      } else if (count === 12) {
        assert.deepEqual(rec, {
          kind: 'max_saving',
          badgeLabel: '★ 추천 최대 적립구간',
          starOnDeposit: false,
        });
      } else {
        assert.equal(rec, null);
      }
    }
  }

  // 플랜(woongjin): 72, 90, 108 모두 오직 12개 행에만 '★ 추천 최대 적립구간' 표시 (카드 사용실적충족 미표시)
  for (const tierKey of ['hi72', 'hi90', 'hi108'] as const) {
    for (let count = 1; count <= 12; count += 1) {
      const rec = getPreedPromoRowRecommendation({
        variant: 'woongjin',
        tierKey,
        count,
      });
      if (count === 12) {
        assert.deepEqual(rec, {
          kind: 'max_saving',
          badgeLabel: '★ 추천 최대 적립구간',
          starOnDeposit: false,
        });
      } else {
        assert.equal(rec, null);
      }
    }
  }

  // 2) SSR 검증: 구독 72(★ 월 320,000원), 90(★ 월 300,000원), 108(★ 월 300,000원) 및 ★ 12개
  const sub72Popup = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'hiplus',
      currentCounts: { hi72: 1, hi90: 0, hi108: 0 },
      onSelectCounts: () => {},
    })
  );
  assert.ok(sub72Popup.includes('★ 추천 카드 사용실적충족'));
  assert.ok(sub72Popup.includes('★ 8개'));
  assert.ok(sub72Popup.includes('★ 월 320,000원'));
  assert.ok(sub72Popup.includes('★ 추천 최대 적립구간'));
  assert.ok(sub72Popup.includes('★ 12개'));

  const sub90Popup = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'hiplus',
      currentCounts: { hi72: 0, hi90: 1, hi108: 0 },
      onSelectCounts: () => {},
    })
  );
  assert.ok(sub90Popup.includes('★ 추천 카드 사용실적충족'));
  assert.ok(sub90Popup.includes('★ 6개'));
  assert.ok(sub90Popup.includes('★ 월 300,000원'));
  assert.ok(sub90Popup.includes('★ 추천 최대 적립구간'));
  assert.ok(sub90Popup.includes('★ 12개'));

  const sub108Popup = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'hiplus',
      currentCounts: { hi72: 0, hi90: 0, hi108: 1 },
      onSelectCounts: () => {},
    })
  );
  assert.ok(sub108Popup.includes('★ 추천 카드 사용실적충족'));
  assert.ok(sub108Popup.includes('★ 5개'));
  assert.ok(sub108Popup.includes('★ 월 300,000원'));
  assert.ok(sub108Popup.includes('★ 추천 최대 적립구간'));
  assert.ok(sub108Popup.includes('★ 12개'));

  // 3) 카드사용실적 충족 추천구간 이상 판정 및 초기에 카드 미체크(none) 시 카드 혜택 자동 활성화 검증
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 7, hi90: 0, hi108: 0 }), false);
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 8, hi90: 0, hi108: 0 }), true);
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 12, hi90: 0, hi108: 0 }), true);
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 0, hi90: 5, hi108: 0 }), false);
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 0, hi90: 6, hi108: 0 }), true);
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 0, hi90: 0, hi108: 4 }), false);
  assert.equal(isHiPlusCardSpendMetCounts({ hi72: 0, hi90: 0, hi108: 5 }), true);

  const initialNoCardSub = {
    ...createInitialState('subscription'),
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 70_000,
        period: 60 as const,
        careService: '전문케어' as const,
      },
    ],
    selectedCardId: 'none' as const,
    selectedCardTierId: '',
    subLotteBilling5p: false,
  };

  // 추천구간 미만(72 × 7개 = 28만원) 선택 시 -> 초기 카드 미체크(none) 그대로 유지
  const belowThresholdState = applyHiPlusPromoWithCardRule(initialNoCardSub, {
    hi72: 7,
    hi90: 0,
    hi108: 0,
  });
  assert.equal(belowThresholdState.selectedCardId, 'none');
  assert.equal(
    calculateSubscriptionSummary(belowThresholdState).cardDiscount,
    0
  );

  // 추천구간 이상(72 × 8개 = 32만원) 선택 시 -> 초기 카드 미체크여도 제휴카드 혜택 자동 표시!
  const met72x8State = applyHiPlusPromoWithCardRule(initialNoCardSub, {
    hi72: 8,
    hi90: 0,
    hi108: 0,
  });
  const met72x8Summary = calculateSubscriptionSummary(met72x8State);
  assert.equal(met72x8State.selectedCardId, 'lotte');
  assert.equal(met72x8State.selectedCardTierId, 'lotte-30');
  assert.equal(met72x8State.subLotteBilling5p, true);
  assert.equal(met72x8Summary.cardDiscount, 18_000);
  assert.equal(met72x8Summary.additionalCardSpendNeeded, 0);

  // 제안서 SSR 렌더링 시 카드 사용 혜택(롯데 클래스 · -18,000원)이 함께 표시되는지 검증
  const met72x8ProposalHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid, {
      state: met72x8State,
      activePlan: 1,
      hasBothPlans: false,
      generalSummary: calculateGeneralPurchaseSummary(met72x8State),
      generalHiPreedSummary: calculateGeneralHiPreedSummary(
        met72x8State.generalHiPreedCounts,
        true
      ),
      subSummary: met72x8Summary,
      currentCard: met72x8Summary.currentCard,
      currentCardTier: met72x8Summary.currentCardTier,
      cardMonthlyDiscount: met72x8Summary.cardDiscount,
      hiPlusMonthlySupport: met72x8Summary.hiPlusMonthly,
      finalMonthlyFee: met72x8Summary.finalMonthlyFee,
      totalBaseMonthly: met72x8Summary.totalBaseMonthly,
      representativePeriod: met72x8Summary.representativePeriod,
      periodLabel: met72x8Summary.periodLabel,
      subCardBenefitLabel: getSubCardBenefitLabel(met72x8Summary.currentCard),
      subHeaderTitle: '냉장고 구독 제안서',
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      onApplyHiPlusPromo: () => {},
    })
  );
  assert.ok(met72x8ProposalHtml.includes('Hi구독플러스+카드'));
  assert.ok(met72x8ProposalHtml.includes('롯데 클래스'));
  assert.ok(met72x8ProposalHtml.includes('18,000원'));

  // 이미 다른 제휴카드(예: 우리 제휴카드 woori-70)가 체크되어 있었을 경우 기존 카드 그대로 유지
  const existingWooriSub = {
    ...initialNoCardSub,
    selectedCardId: 'woori' as const,
    selectedCardTierId: 'woori-70',
  };
  const met90x6KeepWoori = applyHiPlusPromoWithCardRule(existingWooriSub, {
    hi72: 0,
    hi90: 6,
    hi108: 0,
  });
  assert.equal(met90x6KeepWoori.selectedCardId, 'woori');
  assert.equal(met90x6KeepWoori.selectedCardTierId, 'woori-70');

  // 고객 뷰어에서 원본에 우리카드가 있었으나 고객이 카드를 껐다가(none) 108 × 5개(30만원) 선택 시 원본 우리카드 복원
  const viewerRestoredOriginCard = applyHiPlusPromoWithCardRule(
    { ...existingWooriSub, selectedCardId: 'none' as const, selectedCardTierId: '' },
    { hi72: 0, hi90: 0, hi108: 5 },
    undefined,
    existingWooriSub
  );
  assert.equal(viewerRestoredOriginCard.selectedCardId, 'woori');
  assert.equal(viewerRestoredOriginCard.selectedCardTierId, 'woori-70');
});

test('3) 입력기 프리드 0개 초기 셋팅 상태에서도 구독·혼합·롯데플랜 직원 제안서 및 고객 뷰어 모두 "프리드명칭 + 프로모션" 버튼 노출 검증', () => {
  const subZero = {
    ...createInitialState('subscription'),
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 65000,
        period: 60 as const,
        careService: '전문케어' as const,
      },
    ],
    hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    hideSubPreed: false,
  };
  const subSum = calculateSubscriptionSummary(subZero);
  const genSum = calculateGeneralPurchaseSummary(subZero);
  const genPreed = calculateGeneralHiPreedSummary(subZero.generalHiPreedCounts, true);

  const staffSubHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid, {
      state: subZero,
      activePlan: 1,
      hasBothPlans: false,
      generalSummary: genSum,
      generalHiPreedSummary: genPreed,
      subSummary: subSum,
      currentCard: subSum.currentCard,
      currentCardTier: subSum.currentCardTier,
      cardMonthlyDiscount: subSum.cardDiscount,
      hiPlusMonthlySupport: subSum.hiPlusMonthly,
      finalMonthlyFee: subSum.finalMonthlyFee,
      totalBaseMonthly: subSum.totalBaseMonthly,
      representativePeriod: subSum.representativePeriod,
      periodLabel: subSum.periodLabel,
      subCardBenefitLabel: getSubCardBenefitLabel(subSum.currentCard),
      subHeaderTitle: '냉장고 구독 제안서',
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      onApplyHiPlusPromo: () => {},
    })
  );
  assert.ok(staffSubHtml.includes('data-testid="open-preed-promo-hiplus"'));
  assert.ok(staffSubHtml.includes('Hi구독플러스 프로모션'));
  assert.ok(!staffSubHtml.includes('프로모션 혜택 보기'));

  const hybZero = {
    ...subZero,
    quoteMode: 'hybrid' as const,
    generalItems: [
      {
        id: 'g1',
        category: 'TV',
        modelName: 'KQ85QD70AFXKR',
        quantity: 1,
        unitPrice: 2_800_000,
      },
    ],
  };
  const hybGenSum = calculateGeneralPurchaseSummary(hybZero);
  const hybSubSum = calculateSubscriptionSummary(hybZero);
  const staffHybHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid, {
      state: hybZero,
      activePlan: 1,
      hasBothPlans: false,
      generalSummary: hybGenSum,
      generalHiPreedSummary: genPreed,
      subSummary: hybSubSum,
      currentCard: hybSubSum.currentCard,
      currentCardTier: hybSubSum.currentCardTier,
      cardMonthlyDiscount: hybSubSum.cardDiscount,
      hiPlusMonthlySupport: hybSubSum.hiPlusMonthly,
      finalMonthlyFee: hybSubSum.finalMonthlyFee,
      totalBaseMonthly: hybSubSum.totalBaseMonthly,
      representativePeriod: hybSubSum.representativePeriod,
      periodLabel: hybSubSum.periodLabel,
      subCardBenefitLabel: getSubCardBenefitLabel(hybSubSum.currentCard),
      subHeaderTitle: '통합 제안서',
      hybridCombinedNetTotal: hybGenSum.rawNet + hybSubSum.finalTotalFee,
      hybridTotalDiscountAndSupport:
        hybGenSum.totalDiscountAndBenefit + hybSubSum.totalSubBenefit,
      onApplyHiPlusPromo: () => {},
    })
  );
  assert.ok(staffHybHtml.includes('data-testid="open-preed-promo-hiplus"'));
  assert.ok(staffHybHtml.includes('Hi구독플러스 프로모션'));
  assert.ok(!staffHybHtml.includes('프로모션 혜택 보기'));

  const lpDraftZero = {
    ...createDefaultLottePlanDraft(),
    items: [
      {
        id: 'lp1',
        category: '워시타워',
        modelName: 'WL21WDU',
        quantity: 1,
        unitPrice: 3_200_000,
      },
    ],
    selectedSpend: 120 as const,
    selectedMonths: 24 as const,
    woongjinCounts: { hi72: 0, hi90: 0, hi108: 0 },
    hideWoongjinFreed: false,
  };
  const lpEval = evaluateLottePlanDraft(lpDraftZero);
  assert.equal(lpEval.planData.hideSubPreed, false);

  const lpState = {
    ...createInitialState('general'),
    ...lpEval.planData,
    quoteMode: 'general' as const,
    generalPlans: [lpEval.planData],
    generalPlan1: lpEval.planData,
  };
  const lpPayload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-13',
    customerName: '홍길동',
    consultant: loadConsultantProfile(),
    state: lpState,
  };
  const viewerLpHtml = renderToStaticMarkup(
    React.createElement(CustomerShareQuoteView, { payload: lpPayload })
  );
  assert.ok(viewerLpHtml.includes('data-testid="open-preed-promo-woongjin"'));
  assert.ok(viewerLpHtml.includes('클릭하여 프로모션 직접체험'));
  assert.ok(!viewerLpHtml.includes('프로모션 혜택 보기'));

  const simWithWj = rebuildLottePlanSimState(lpState, {
    woongjinCounts: { hi72: 1, hi90: 0, hi108: 0 },
    selectedMonths: 36,
  });
  assert.equal(getLottePlanQuoteMeta(simWithWj).months, 36);
  assert.equal(getLottePlanQuoteMeta(simWithWj).woongjinTotalAccounts, 1);

  const simReverted = rebuildLottePlanSimState(simWithWj, {
    woongjinCounts: { hi72: 0, hi90: 0, hi108: 0 },
    selectedMonths: 24,
  });
  assert.equal(getLottePlanQuoteMeta(simReverted).months, 24);
  assert.equal(getLottePlanQuoteMeta(simReverted).woongjinTotalAccounts, 0);
  assert.equal(getLottePlanQuoteMeta(lpPayload.state).months, 24);
  assert.equal(getLottePlanQuoteMeta(lpPayload.state).woongjinTotalAccounts, 0);
});

test('4) 확정 견적 조건 변경 블럭(lockModification) V2 코덱 직렬화 및 고객 뷰어 변경 차단 검증', async () => {
  const subState = {
    ...createInitialState('subscription'),
    items: [
      {
        id: 's1',
        category: '식기세척기',
        modelName: 'DUBJ4ES',
        monthlyFee: 42000,
        period: 60 as const,
        careService: '셀프케어' as const,
      },
    ],
    selectedCardId: 'lotte' as const,
    selectedCardTierId: 'lotte-30',
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
    hideSubPreed: false,
  };

  const unlockedPayload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-13',
    customerName: '김고객',
    consultant: loadConsultantProfile(),
    state: subState,
  };
  const unlockedToken = await encodeCompactQuoteToken(unlockedPayload);
  const decodedUnlocked = await decodeSharedQuoteToken(unlockedToken);
  assert.ok(decodedUnlocked);
  assert.equal(Boolean(decodedUnlocked.lockModification), false);

  const lockedPayload: SharedQuotePayload = {
    ...unlockedPayload,
    lockModification: true,
  };
  const lockedToken = await encodeCompactQuoteToken(lockedPayload);
  const decodedLocked = await decodeSharedQuoteToken(lockedToken);
  assert.ok(decodedLocked);
  assert.equal(decodedLocked.lockModification, true);

  const unlockedHtml = renderToStaticMarkup(
    React.createElement(CustomerShareQuoteView, { payload: decodedUnlocked })
  );
  assert.ok(unlockedHtml.includes('id="benefit-simulator"'));
  assert.ok(unlockedHtml.includes('data-testid="open-preed-promo-hiplus"'));
  assert.ok(unlockedHtml.includes('Hi구독플러스+카드'));

  const lockedHtml = renderToStaticMarkup(
    React.createElement(CustomerShareQuoteView, { payload: decodedLocked })
  );
  assert.ok(lockedHtml.includes('확정 견적 (변경 잠금)'));
  assert.ok(lockedHtml.includes('확정 견적 잠금'));
  assert.ok(!lockedHtml.includes('id="benefit-simulator"'));
  assert.ok(!lockedHtml.includes('조건 변경 비교'));
  assert.ok(!lockedHtml.includes('data-testid="open-preed-promo-hiplus"'));
  assert.ok(!lockedHtml.includes('Hi구독플러스+카드'));
  assert.ok(!lockedHtml.includes('제휴카드만'));
});

test('5) quote-view 전용 미니 뷰어 디코더 및 공유 컴포넌트 1:1 바이트 동기화 검증', () => {
  const root = process.cwd();
  const quoteViewRoot = path.resolve(root, '../quote-view');
  if (!fs.existsSync(quoteViewRoot)) return;

  const sharedFiles = [
    'src/components/PreedPromotionPopupModal.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/HybridProposalSection.tsx',
    'src/components/ProposalComplianceBlocks.tsx',
    'src/components/LottePlanWoongjinBlocks.tsx',
    'src/components/ProposalItemsPopupModal.tsx',
    'src/components/ProposalPreviewFreedGuide.tsx',
    'src/types/proposal.ts',
    'src/types/quoteWaterfallEngine.ts',
    'src/types/lottePlanFreedEngine.ts',
  ];

  for (const rel of sharedFiles) {
    const a = fs.readFileSync(path.join(root, rel), 'utf8');
    const b = fs.readFileSync(`${quoteViewRoot}/${rel}`, 'utf8');
    assert.equal(a, b, `${rel} must be 100% byte-for-byte identical in quote-view`);
  }
});
