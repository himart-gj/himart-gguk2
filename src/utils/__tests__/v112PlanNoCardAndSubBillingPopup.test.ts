import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  buildLottePlanStorySummary,
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createInitialState,
  getSubCardBenefitLabel,
} from '../../types/proposal';
import {
  createDefaultLottePlanDraft,
  evaluateLottePlanDraft,
} from '../../components/LottePlanCalcView';
import { LottePlanInstallmentPopupModal } from '../../components/LottePlanWoongjinBlocks';
import { SubscriptionBillingExamplePopupModal } from '../../components/ProposalComplianceBlocks';
import { ProposalPreviewSubAndHybrid } from '../../components/ProposalPreviewSubAndHybrid';
import { CustomerProposalSheet } from '../../components/CustomerProposalSheet';
import { HybridProposalSection } from '../../components/HybridProposalSection';

test('1. [요구사항 1·2] 플랜계산기 프리드 미가입 + 카드 미사용 설정 시 2만원(플랜별 2/2.5/3만) 자동 표시, 프리드 가입 시 미표시 및 월예시표 하단 잔여 약정기간 청구 표시 검증', () => {
  // 1-A) 월 70만 × 24개월 플랜 (선할인 480,000원, 미사용 월 청구금 20,000원), 5개월 할부, 프리드 미가입(0구좌), 카드 미사용(no_card)
  const draftNoCardNoPreed = {
    ...createDefaultLottePlanDraft(),
    items: [
      {
        id: 'lp-1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 1_250_000, // 5% 청구할인 5만원 차감 후 할부원금 1,200,000원 -> 5개월 할부 회차당 240,000원
      },
    ],
    installmentMonths: 5 as const,
    isPlanServiceApplied: true,
    selectedSpend: 70 as const,
    selectedMonths: 24 as const,
    cardUsageMode: 'no_card' as const,
    woongjinCounts: { hi72: 0, hi90: 0, hi108: 0 },
    hideWoongjinFreed: false,
  };

  const evNoCard = evaluateLottePlanDraft(draftNoCardNoPreed);
  const schNoCard = evNoCard.installmentSchedule;

  assert.equal(schNoCard.applyNoCardMonthlyCharge, true);
  assert.equal(schNoCard.activeMonthlyNonUsageCharge, 20_000);
  // 1회차: 할부금 240,000 - 플랜할인 240,000 = 할부 0원 + 미사용 20,000원 = 20,000원
  assert.equal(schNoCard.firstMonthInstallmentOnlyBill, 0);
  assert.equal(schNoCard.firstMonthActualBill, 20_000);
  // 잔여 플랜할인: 480,000 - 240,000 = 240,000원 / 4개월 = 60,000원 -> 2~5회차: (240,000 - 60,000) + 미사용 20,000 = 월 200,000원
  assert.equal(schNoCard.subsequentInstallmentOnlyBill, 180_000);
  assert.equal(schNoCard.subsequentActualBill, 200_000);
  // 1~5회차 소계: 20,000 + 200,000 * 4 = 820,000원
  assert.equal(schNoCard.totalActualBilled, 820_000);
  // 남은 약정 기간: 6~24회차 (잔여 19개월) × 월 20,000원 = 380,000원 -> 1~24회차 전체 청구 합계 1,200,000원 (= netCardBillTotal)
  assert.equal(schNoCard.hasRemainingPlanPeriodInfo, true);
  assert.equal(schNoCard.remainingPlanStartMonth, 6);
  assert.equal(schNoCard.remainingPlanEndMonth, 24);
  assert.equal(schNoCard.remainingPlanMonths, 19);
  assert.equal(schNoCard.remainingPlanMonthlyChargeIfNoCard, 20_000);
  assert.equal(schNoCard.remainingPlanTotalChargeIfNoCard, 380_000);
  assert.equal(schNoCard.fullPlanTermActualBilled, 1_200_000);
  assert.equal(evNoCard.netCardBillTotal, 1_200_000);

  const popupNoCardHtml = renderToStaticMarkup(
    React.createElement(LottePlanInstallmentPopupModal, {
      isOpen: true,
      onClose: () => {},
      schedule: schNoCard,
      cardUsageMode: 'no_card',
    })
  );
  assert.ok(popupNoCardHtml.includes('미사용 청구금'));
  assert.ok(popupNoCardHtml.includes('+20,000원'));
  assert.ok(popupNoCardHtml.includes('남은 약정 기간 (6~24회차 · 잔여 19개월)'));
  assert.ok(popupNoCardHtml.includes('+380,000원'));
  assert.ok(popupNoCardHtml.includes('1,200,000원'));

  // 1-B) 플랜 종류 변경 (120만 × 12개월 -> 월 25,000원, 5개월 할부 후 남은 6~12회차 7개월 = +175,000원)
  const ev120x12 = evaluateLottePlanDraft({
    ...draftNoCardNoPreed,
    selectedSpend: 120 as const,
    selectedMonths: 12 as const,
  });
  assert.equal(ev120x12.installmentSchedule.activeMonthlyNonUsageCharge, 25_000);
  assert.equal(ev120x12.installmentSchedule.remainingPlanStartMonth, 6);
  assert.equal(ev120x12.installmentSchedule.remainingPlanEndMonth, 12);
  assert.equal(ev120x12.installmentSchedule.remainingPlanMonths, 7);
  assert.equal(ev120x12.installmentSchedule.remainingPlanTotalChargeIfNoCard, 175_000);

  // 1-C) 카드 사용 설정(use_card) + 프리드 미가입(0구좌): 1~5회차엔 2만원 미합산, 월예시표 하단엔 남은 기간 실적 미충족/프리드 미가입 시 청구 안내 노출
  const evUseCardNoPreed = evaluateLottePlanDraft({
    ...draftNoCardNoPreed,
    cardUsageMode: 'use_card' as const,
  });
  assert.equal(evUseCardNoPreed.installmentSchedule.applyNoCardMonthlyCharge, false);
  assert.equal(evUseCardNoPreed.installmentSchedule.firstMonthActualBill, 0);
  assert.equal(evUseCardNoPreed.installmentSchedule.subsequentActualBill, 180_000);
  assert.equal(evUseCardNoPreed.installmentSchedule.hasRemainingPlanPeriodInfo, true);

  const popupUseCardNoPreedHtml = renderToStaticMarkup(
    React.createElement(LottePlanInstallmentPopupModal, {
      isOpen: true,
      onClose: () => {},
      schedule: evUseCardNoPreed.installmentSchedule,
      cardUsageMode: 'use_card',
    })
  );
  assert.ok(!popupUseCardNoPreedHtml.includes('>미사용 청구금<'));
  assert.ok(popupUseCardNoPreedHtml.includes('남은 약정 기간 (6~24회차 · 잔여 19개월) 청구 안내'));
  assert.ok(popupUseCardNoPreedHtml.includes('총 +380,000원'));

  // 1-D) 프리드 가입(1구좌 이상) 시: 카드 미사용(no_card)이어도 2만원 미사용 청구열 및 잔여기간 미사용 청구 행이 절대 노출되지 않아야 함!
  const evWithPreed = evaluateLottePlanDraft({
    ...draftNoCardNoPreed,
    selectedMonths: 36 as const,
    woongjinCounts: { hi72: 1, hi90: 0, hi108: 0 },
  });
  const storyWithPreed = buildLottePlanStorySummary(evWithPreed.planData);
  assert.equal(storyWithPreed.installmentSchedule.hasPreedApplied, true);
  assert.equal(storyWithPreed.installmentSchedule.applyNoCardMonthlyCharge, false);
  assert.equal(storyWithPreed.installmentSchedule.hasRemainingPlanPeriodInfo, false);

  const popupWithPreedHtml = renderToStaticMarkup(
    React.createElement(LottePlanInstallmentPopupModal, {
      isOpen: true,
      onClose: () => {},
      schedule: storyWithPreed.installmentSchedule,
      cardUsageMode: 'no_card',
    })
  );
  assert.ok(!popupWithPreedHtml.includes('>미사용 청구금<'));
  assert.ok(!popupWithPreedHtml.includes('+20,000원'));
  assert.ok(!popupWithPreedHtml.includes('남은 약정 기간'));
});

test('2. [요구사항 3] 구독 제안서 & 고객 시뮬레이터 36·60개월 혼합 세팅 시 2번 A박스 최하단에 총금액 대신 1~36개월 / 37~60개월 구간별 월 체감 구독료가 출력된다', () => {
  const base = createInitialState('subscription');
  const mixedState = {
    ...base,
    items: [
      {
        id: 'm-1',
        category: '식기세척기',
        modelName: 'DW60BB837UAP',
        monthlyFee: 32_000,
        period: 36 as const,
        careService: '방문케어 포함',
        warrantyType: '5년 무상 A/S',
      },
      {
        id: 'm-2',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 68_000,
        period: 60 as const,
        careService: '방문케어 포함',
        warrantyType: '5년 무상 A/S',
      },
    ],
    subscriptionPeriod: 60 as const,
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 }, // 60M 기준 월 -24,000원
    hideSubPreed: false,
    selectedCardId: 'lotte' as const,
    selectedCardTierId: 'lotte-30', // 월 -18,000원
    subLotteBilling5p: false,
  };

  const subSummary = calculateSubscriptionSummary(mixedState);
  assert.equal(subSummary.isMixedPeriod, true);
  assert.equal(subSummary.phaseSegments.length, 2);
  // 1~36개월: (32,000 + 68,000) - 24,000 - 18,000 = 월 58,000원
  // 37~60개월: 68,000 - 24,000 - 18,000 = 월 26,000원
  assert.equal(subSummary.phaseSegments[0].effectiveFinalMonthly, 58_000);
  assert.equal(subSummary.phaseSegments[1].effectiveFinalMonthly, 26_000);

  const staffHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid, {
      activeCustomer: null,
      activePlan: 1,
      cardMonthlyDiscount: subSummary.cardDiscount,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      finalMonthlyFee: subSummary.finalMonthlyFee,
      fmtCat: (v?: string) => v || '',
      fmtModel: (v?: string) => v || '',
      generalHiPreedSummary: calculateGeneralHiPreedSummary(
        mixedState.generalHiPreedCounts,
        true
      ),
      generalSummary: calculateGeneralPurchaseSummary(mixedState),
      hasBothPlans: false,
      hiPlusMonthlySupport: subSummary.hiPlusMonthly,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      periodLabel: subSummary.periodLabel,
      representativePeriod: subSummary.representativePeriod,
      state: mixedState,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '구독 제안서',
      subSummary,
      totalBaseMonthly: subSummary.totalBaseMonthly,
      useMobileFluid: true,
    })
  );

  const custHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      embeddedInViewer: true,
      generalHeaderTitle: '',
      generalHiPreed: calculateGeneralHiPreedSummary(
        mixedState.generalHiPreedCounts,
        true
      ),
      generalSummary: calculateGeneralPurchaseSummary(mixedState),
      hasBothPlans: false,
      hideInlineSafetyBox: true,
      hiPlusSummary: subSummary.hiSummary,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      simState: mixedState,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '구독 제안서',
      subSummary,
    })
  );

  for (const html of [staffHtml, custHtml]) {
    const sec2Idx = html.indexOf('A. 월 구독 요금 및 할인 산출 내역');
    const sec2Slice = html.slice(sec2Idx);
    assert.ok(sec2Idx > 0, '2번 A박스가 존재해야 함');
    assert.ok(!sec2Slice.includes('구독 최종 혜택가'), '2번 A박스 하단에 총금액 라벨이 나오면 안 됨');
    assert.ok(sec2Slice.includes('구간별 월 체감 구독료'));
    assert.ok(sec2Slice.includes('1~36개월'));
    assert.ok(sec2Slice.includes('월 58,000원'));
    assert.ok(sec2Slice.includes('37~60개월'));
    assert.ok(sec2Slice.includes('월 26,000원'));
  }
});

test('3. [요구사항 4] 구독·혼합 제안서 실 청구예시 팝업 버튼 + 지원금·제휴카드 적용 체감가 괄호 병기 및 동일 약정개월 다품목 개별 십원단위 산출 검증', () => {
  const base = createInitialState('hybrid');
  // 동일 60개월 약정 2품목:
  // 품목 1: 월 35,920원 * 60 = 2,155,200원 -> 2~60회차 월 35,900원, 첫달 37,100원
  // 품목 2: 월 24,990원 * 60 = 1,499,400원 -> 2~60회차 월 24,900원, 첫달 30,300원
  // 품목별 개별 산출 합계: 첫달 37,100 + 30,300 = 67,400원 / 이후 월 35,900 + 24,900 = 60,800원
  // (만약 총원금 3,654,600원으로 합산 계산했다면 이후 월 60,900원·첫달 61,500원이 나왔을 것!)
  const hybridState = {
    ...base,
    generalItems: [
      {
        id: 'g-1',
        category: 'TV',
        modelName: 'KQ75QD70',
        quantity: 1,
        unitPrice: 2_000_000,
      },
    ],
    items: [
      {
        id: 's-1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 35_920,
        period: 60 as const,
        careService: '방문케어',
        warrantyType: '5년 무상 A/S',
      },
      {
        id: 's-2',
        category: '세탁기',
        modelName: 'WF25CB8895BB',
        monthlyFee: 24_990,
        period: 60 as const,
        careService: '방문케어',
        warrantyType: '5년 무상 A/S',
      },
    ],
    subscriptionPeriod: 60 as const,
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 }, // 월 -24,000원
    hideSubPreed: false,
    selectedCardId: 'lotte' as const,
    selectedCardTierId: 'lotte-30', // 월 -18,000원 (총 혜택 -42,000원)
    subLotteBilling5p: false,
  };

  const subSummary = calculateSubscriptionSummary(hybridState);
  const meta = subSummary.firstMonthBillingMeta;

  assert.equal(meta.itemRows.length, 2);
  assert.equal(meta.itemRows[0].firstMonthCardBill, 37_100);
  assert.equal(meta.itemRows[0].subsequentCardBill, 35_900);
  assert.equal(meta.itemRows[1].firstMonthCardBill, 30_300);
  assert.equal(meta.itemRows[1].subsequentCardBill, 24_900);
  assert.equal(meta.firstMonthCardBill, 67_400);
  assert.equal(meta.subsequentCardBill, 60_800);
  // 지원금(-24,000) + 제휴카드(-18,000) = -42,000원 적용 체감가: 첫달 25,400원 · 이후 월 18,800원
  assert.equal(meta.firstMonthNetFeel, 25_400);
  assert.equal(meta.subsequentNetFeel, 18_800);

  const genSummary = calculateGeneralPurchaseSummary(hybridState);
  const hybridHtml = renderToStaticMarkup(
    React.createElement(HybridProposalSection, {
      variant: 'customer',
      planState: hybridState,
      activePlan: 1,
      hasBothPlans: false,
      generalSummary: genSummary,
      generalHiPreedSummary: calculateGeneralHiPreedSummary(
        hybridState.generalHiPreedCounts,
        true
      ),
      subSummary,
      hiPlusSummary: subSummary.hiSummary,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      hybridTotalDiscountAndSupport: subSummary.totalSubBenefit,
      hybridCombinedNetTotal: genSummary.rawNet + subSummary.finalTotalFee,
    })
  );

  // 인라인 영역에는 [실 청구예시 보기] 버튼만 단독 노출되고 외부에 실청구/체감 숫자가 중복 노출되지 않아야 함
  assert.ok(hybridHtml.includes('실 청구예시 보기'));
  assert.ok(!hybridHtml.includes('67,400원'));
  assert.ok(!hybridHtml.includes('25,400원'));

  // [실 청구예시] 팝업 모달 내부: 회차별 실청구/체감가 표 + 품목별 개별 산출 표 노출 검증
  const popupHtml = renderToStaticMarkup(
    React.createElement(SubscriptionBillingExamplePopupModal, {
      isOpen: true,
      onClose: () => {},
      subSummary,
    })
  );
  assert.ok(popupHtml.includes('구독 월별 실 청구예시 및 체감가 상세'));
  assert.ok(popupHtml.includes('67,400원'));
  assert.ok(popupHtml.includes('월 60,800원'));
  assert.ok(popupHtml.includes('(지원금·제휴카드 적용 체감 25,400원)'));
  assert.ok(popupHtml.includes('(지원금·제휴카드 적용 체감 월 18,800원)'));
  assert.ok(popupHtml.includes('월 18,800원'));
  assert.ok(popupHtml.includes('37,100원'));
  assert.ok(popupHtml.includes('30,300원'));
});
