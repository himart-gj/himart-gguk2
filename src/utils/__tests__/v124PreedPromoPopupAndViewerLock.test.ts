import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildPreedPromoTierRows,
  describeWoongjinRowBenefit,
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
  assert.equal(hi90_60.rows[0].totalSupport, 900_000);
  assert.equal(hi90_60.rows[0].monthlyDeposit, 50_000);
  assert.equal(hi90_60.rows[0].totalDeposit, 4_500_000);

  const wj108 = buildPreedPromoTierRows({
    variant: 'woongjin',
    tierKey: 'hi108',
  });
  assert.equal(wj108.effectiveSupportMonths, 36);
  assert.deepEqual(wj108.rows[0], {
    count: 1,
    monthlySupport: 30_000,
    totalSupport: 1_080_000,
    monthlyDeposit: 60_000,
    totalDeposit: 5_400_000,
  });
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
  // 1) 플랜 구간 매칭 및 월 미사용 청구금 해석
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

  // 2) 카드 사용 조건: 72플랜 1개 -> 월 40,000원 중 36개월간 월 20,000원 지원 -> 36개월 체감 월 20,000원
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

  // 3) 카드 미사용 조건: 72플랜 1개 -> 청구금 무마, 2개 -> 월 20,000원 청구할인(청구금 무마 포함), 3개 -> 월 40,000원 청구할인
  const noCard72x1 = describeWoongjinRowBenefit({
    monthlySupport: 20_000,
    monthlyDeposit: 40_000,
    cardUsageMode: 'no_card',
    isPlanApplied: true,
    planMonthlyCharge: 20_000,
  });
  assert.equal(noCard72x1.isWaiverOnly, true);
  assert.equal(noCard72x1.benefitPrimary, '청구금 무마');
  assert.equal(noCard72x1.depositPrimary, '월 40,000원');
  assert.equal(noCard72x1.depositSub, '');

  const noCard72x2 = describeWoongjinRowBenefit({
    monthlySupport: 40_000,
    monthlyDeposit: 80_000,
    cardUsageMode: 'no_card',
    isPlanApplied: true,
    planMonthlyCharge: 20_000,
  });
  assert.equal(noCard72x2.isWaiverOnly, false);
  assert.equal(noCard72x2.extraBillingDiscount, 20_000);
  assert.equal(noCard72x2.benefitPrimary, '월 20,000원 청구할인');
  assert.equal(noCard72x2.benefitSub, '청구금 무마 포함');
  assert.equal(noCard72x2.depositPrimary, '월 80,000원');

  const noCard72x3 = describeWoongjinRowBenefit({
    monthlySupport: 60_000,
    monthlyDeposit: 120_000,
    cardUsageMode: 'no_card',
    isPlanApplied: true,
    planMonthlyCharge: 20_000,
  });
  assert.equal(noCard72x3.benefitPrimary, '월 40,000원 청구할인');
  assert.equal(noCard72x3.benefitSub, '청구금 무마 포함');

  // 4) SSR 검증: 카드 사용 팝업 vs 카드 미사용 팝업 및 v126 미니멀 버튼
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
        spendManwon: 120, // 90 플랜 -> 자동으로 90 탭 활성화
        cardUsageMode: 'no_card',
      },
    })
  );
  assert.ok(wjNoCardPopupHtml.includes('90 플랜 맞춤'));
  assert.ok(wjNoCardPopupHtml.includes('청구금 무마'));
  assert.ok(wjNoCardPopupHtml.includes('월 25,000원 청구할인'));
  assert.ok(wjNoCardPopupHtml.includes('월 50,000원 청구할인'));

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
  assert.ok(wjNoCardBanner1Html.includes('text-lg sm:text-xl font-black'));
  assert.ok(!wjNoCardBanner1Html.includes('플랜 청구금 무마'));
  assert.ok(!wjNoCardBanner1Html.includes('월 40,000원 납부'));

  const wjNoCardBanner2Html = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'woongjin',
      currentCounts: { hi72: 2, hi90: 0, hi108: 0 },
      onSelectCounts: () => {},
      lottePlanContext: {
        isPlanApplied: true,
        spendManwon: 70,
        cardUsageMode: 'no_card',
      },
    })
  );
  assert.equal(
    wjNoCardBanner2Html.replace(/<[^>]+>/g, '').trim(),
    'Hi웅진플랜 프로모션'
  );
  assert.ok(!wjNoCardBanner2Html.includes('청구할인'));
  assert.ok(!wjNoCardBanner2Html.includes('월 80,000원 납부'));

  for (const html of [
    wjUseCardPopupHtml,
    wjNoCardPopupHtml,
    wjNoCardBanner1Html,
    wjNoCardBanner2Html,
  ]) {
    assert.ok(!html.includes('총지원금'));
    assert.ok(!html.includes('총할인액'));
    assert.ok(!html.includes('총 납부액'));
    assert.ok(!html.includes('(총 '));
    assert.ok(!html.includes('상조'));
    assert.ok(!html.includes('웅진프리드'));
    assert.ok(!html.includes('하이프리드'));
  }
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
  assert.ok(viewerLpHtml.includes('Hi웅진플랜 프로모션'));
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
