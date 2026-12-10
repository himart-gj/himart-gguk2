import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  buildLottePlanStorySummary,
  calculateGeneralPurchaseSummary,
  calculateGeneralHiPreedSummary,
  calculateLottePlanInstallmentSchedule,
  calculateSubscriptionSummary,
  createInitialState,
  getLottePlanQuoteMeta,
  getSubCardBenefitLabel,
  rebuildLottePlanSimState,
} from '../../types/proposal';
import {
  createDefaultLottePlanDraft,
  evaluateLottePlanDraft,
  LottePlanCalcView,
} from '../../components/LottePlanCalcView';
import {
  LottePlanInstallmentPopupModal,
  LottePlanStoryWaterfallCard,
  LottePlanTopThreeStageBanner,
  LottePlanViewerSimulatorBox,
} from '../../components/LottePlanWoongjinBlocks';
import {
  CustomerProposalSheet,
  SubscriptionMobileViewerBody,
} from '../../components/CustomerProposalSheet';
import { ProposalPreviewSubAndHybrid } from '../../components/ProposalPreviewSubAndHybrid';
import {
  packCompactQuoteV2,
  unpackCompactQuoteV2,
} from '../shareQuoteCodec';

test('1. [요구사항 1] 구독 첫달 십원단위 일괄 합산 · 이후 십원단위 제외 청구금 산출 및 빨간 별표(*) 안내 노출 검증', () => {
  const base = createInitialState('subscription');
  const state = {
    ...base,
    items: [
      {
        id: 'sub-1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 35920,
        period: 60 as const,
        careService: '전문 방문케어 포함',
        warrantyType: '5년 무상 A/S 기본 포함',
      },
    ],
    subscriptionPeriod: 60 as const,
    selectedCardId: 'lotte' as const,
    selectedCardTierId: 'lotte-30',
    subLotteBilling5p: false,
    hiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 },
    hideSubPreed: false,
  };

  const subSummary = calculateSubscriptionSummary(state);
  const meta = subSummary.firstMonthBillingMeta;

  // 35,920원 * 60개월 = 2,155,200원 -> 2~60회차는 십원단위(20원) 제외 월 35,900원, 1회차는 35,900 + (20*60) = 37,100원
  assert.equal(subSummary.totalPrincipal, 2_155_200);
  assert.equal(meta.subsequentCardBill, 35_900);
  assert.equal(meta.firstMonthCardBill, 37_100);
  assert.equal(
    meta.firstMonthCardBill + meta.subsequentCardBill * 59,
    subSummary.totalPrincipal
  );
  assert.equal(meta.hasTenWonDifference, true);

  // 직원 구독 제안서 SSR: 빨간 별표(*)와 첫달/이후 청구금 안내가 롯데 제휴카드 캐시백과 최종 월 체감 구독료 사이에 렌더링됨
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
        state.generalHiPreedCounts,
        true
      ),
      generalSummary: calculateGeneralPurchaseSummary(state),
      hasBothPlans: false,
      hiPlusMonthlySupport: subSummary.hiPlusMonthly,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      periodLabel: subSummary.periodLabel,
      representativePeriod: subSummary.representativePeriod,
      state,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '냉장고 구독 제안서 (60개월)',
      subSummary,
      totalBaseMonthly: subSummary.totalBaseMonthly,
      useMobileFluid: false,
    })
  );

  const cardIdx = staffHtml.indexOf(`(-) 롯데 제휴카드 (${getSubCardBenefitLabel(subSummary.currentCard)})`);
  const noticeIdx = staffHtml.indexOf('첫달 청구금');
  const finalFeelIdx = staffHtml.indexOf('최종 월 체감 구독료');
  assert.ok(cardIdx > 0, '제휴카드 캐시백 줄이 존재해야 함');
  assert.ok(noticeIdx > cardIdx, '첫달 청구금 안내가 제휴카드 캐시백 아래에 위치해야 함');
  assert.ok(
    finalFeelIdx > noticeIdx,
    '첫달 청구금 안내가 최종 월 체감 구독료 위에 위치해야 함'
  );
  assert.ok(staffHtml.includes('text-[#DC2626]'));
  assert.ok(staffHtml.includes('37,100원'));
  assert.ok(staffHtml.includes('월 35,900원'));

  // 고객 제안서 & 고객 모바일 시뮬레이터 SSR 검증
  const custHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      embeddedInViewer: true,
      generalHeaderTitle: '',
      generalHiPreed: calculateGeneralHiPreedSummary(
        state.generalHiPreedCounts,
        true
      ),
      generalSummary: calculateGeneralPurchaseSummary(state),
      hasBothPlans: false,
      hideInlineSafetyBox: true,
      hiPlusSummary: subSummary.hiSummary,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      simState: state,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '냉장고 구독 제안서',
      subSummary,
    })
  );
  assert.ok(custHtml.includes('첫달 청구금'));
  assert.ok(custHtml.includes('37,100원'));
  assert.ok(custHtml.includes('월 35,900원'));

  const mobHtml = renderToStaticMarkup(
    React.createElement(SubscriptionMobileViewerBody, {
      simState: state,
      originCleanPlan: state,
      originSubAffiliateCard: subSummary.currentCard || null,
      subSummary,
      hiPlusSummary: subSummary.hiSummary,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      autoSpendHiPlusPreset: null,
      canAddMoreLifecare: true,
      onSetSimState: () => {},
      onAdjustHiPlus: () => {},
      onSetHiPlusCounts: () => {},
      onToggleSelectedSubCard: () => {},
    })
  );
  assert.ok(mobHtml.includes('첫달 청구금'));
  assert.ok(mobHtml.includes('37,100원'));
});

test('2. [요구사항 2·3] 플랜계산기 일시불·2~5개월 할부 버튼 및 1차 5% 청구할인 → 할부 분할 → 첫달 0원·잔여 개월 균등 청구할인 연산 검증', () => {
  // 예: 결제가 2,050,000원 -> 1차 5% 최대 5만원 차감 -> 2,000,000원 / 5개월 = 월 400,000원
  // 플랜 선할인 600,000원(월 120만 × 24개월):
  // - 1회차(첫달): 400,000원 < 600,000원 -> 400,000원 할인 -> 첫달 실제 청구금 0원(빵원)
  // - 잔여 할인금 200,000원 / 남은 4개월(2~5회차) = 매월 50,000원 청구할인 -> 2~5회차 실제 청구금 월 350,000원
  const schedule = calculateLottePlanInstallmentSchedule({
    cardPayAmount: 2_050_000,
    installmentMonths: 5,
    billingDiscount5p: 50_000,
    planPreDiscount: 600_000,
  });

  assert.equal(schedule.applied5pDiscount, 50_000);
  assert.equal(schedule.principalAfter5p, 2_000_000);
  assert.equal(schedule.firstMonthBaseInstallment, 400_000);
  assert.equal(schedule.subsequentBaseInstallment, 400_000);
  assert.equal(schedule.firstMonthPlanDiscount, 400_000);
  assert.equal(schedule.firstMonthActualBill, 0);
  assert.equal(schedule.rows[0].isFirstMonthZeroBilled, true);
  assert.equal(schedule.remainingPlanDiscountAfterFirst, 200_000);
  assert.equal(schedule.subsequentMonthlyPlanDiscount, 50_000);
  assert.equal(schedule.subsequentActualBill, 350_000);
  assert.equal(schedule.rows.length, 5);
  for (let i = 1; i < 5; i++) {
    assert.equal(schedule.rows[i].planBillingDiscount, 50_000);
    assert.equal(schedule.rows[i].actualBilledAmount, 350_000);
  }
  assert.equal(schedule.totalActualBilled, 1_400_000);

  // LottePlanCalcView SSR: STEP 1 아래 일시불 / 2개월 / 3개월 / 4개월 / 5개월 버튼 존재 검증
  const calcViewHtml = renderToStaticMarkup(
    React.createElement(LottePlanCalcView, { onBackToHome: () => {} })
  );
  assert.ok(calcViewHtml.includes('할부 결제 개월 선택'));
  for (const label of ['일시불', '2개월', '3개월', '4개월', '5개월']) {
    assert.ok(
      calcViewHtml.includes(`>${label}</button>`),
      `STEP 1에 ${label} 할부 선택 버튼이 존재해야 함`
    );
  }
});

test('3. [요구사항 3·4] 플랜 3단계 스토리(결제가 → 실청구액[월별 요약+상세 팝업] → 최종 혜택가) 및 고객 시뮬레이터 연동 검증', () => {
  const draft = {
    ...createDefaultLottePlanDraft(),
    items: [
      {
        id: 'lp-1',
        category: 'TV',
        modelName: 'KQ85QD70AFXKR',
        quantity: 1,
        unitPrice: 2_150_000,
      },
    ],
    instantDiscount: 100_000, // 당일 결제가 2,050,000원
    installmentMonths: 5 as const,
    isPlanServiceApplied: true,
    selectedSpend: 120 as const,
    selectedMonths: 24 as const, // 플랜 할인 600,000원
  };

  const ev = evaluateLottePlanDraft(draft);
  const story = buildLottePlanStorySummary(ev.planData);
  const genSummary = calculateGeneralPurchaseSummary(ev.planData);

  // 1단계: 결제가 2,050,000원
  assert.equal(story.cardPayAmount, 2_050_000);
  // 2단계: 5% 청구할인(50,000) + 플랜 약정할인(600,000) = 650,000 -> 실청구액 1,400,000원
  assert.equal(story.totalNetBillingDiscount, 650_000);
  assert.equal(story.netCardBillTotal, 1_400_000);
  // 3단계: 캐시백(40,000 + 20,000) + 롤라머니(30,000) = 90,000 -> 최종 혜택가 1,310,000원
  assert.equal(story.totalRefundAndPoints, 90_000);
  assert.equal(story.finalNetPrice, 1_310_000);
  assert.equal(story.finalNetPrice, genSummary.rawNet);

  // 3단계 배너 + 스토리 원장 + 월별 청구 상세 팝업 SSR 검증
  const bannerHtml = renderToStaticMarkup(
    React.createElement(LottePlanTopThreeStageBanner, { state: ev.planData })
  );
  assert.ok(bannerHtml.includes('① 당일 카드 결제가'));
  assert.ok(bannerHtml.includes('5개월 할부'));
  assert.ok(bannerHtml.includes('② 청구할인 후 실제 청구액'));
  assert.ok(bannerHtml.includes('③ 최종 혜택가'));

  const waterfallHtml = renderToStaticMarkup(
    React.createElement(LottePlanStoryWaterfallCard, { planData: ev.planData })
  );
  assert.ok(waterfallHtml.includes('첫달 0원 청구'));
  assert.ok(waterfallHtml.includes('월 350,000원'));
  assert.ok(waterfallHtml.includes('월별 청구금액 상세 보기'));

  const modalHtml = renderToStaticMarkup(
    React.createElement(LottePlanInstallmentPopupModal, {
      isOpen: true,
      onClose: () => {},
      schedule: story.installmentSchedule,
    })
  );
  assert.ok(modalHtml.includes('1회차 (첫달)'));
  assert.ok(modalHtml.includes('5회차'));
  assert.ok(modalHtml.includes('350,000원'));

  // 고객 시뮬레이터에서 할부 개월 변경(5개월 -> 3개월) 시 실시간 재산출 검증
  const baseProposal = {
    ...createInitialState('general'),
    ...ev.planData,
    generalPlans: [ev.planData],
    generalPlan1: ev.planData,
  };
  const sim3m = rebuildLottePlanSimState(baseProposal, { installmentMonths: 3 });
  assert.equal(getLottePlanQuoteMeta(sim3m).installmentMonths, 3);
  const story3m = buildLottePlanStorySummary(sim3m);
  // 2,000,000 / 3개월 -> 2~3회차 666,600원, 1회차 666,800원; 플랜 600,000원 차감 시 1회차 66,800원 청구, 2~3회차 666,600원 청구
  assert.equal(story3m.installmentSchedule.firstMonthActualBill, 66_800);
  assert.equal(story3m.installmentSchedule.subsequentActualBill, 666_600);
  assert.equal(story3m.installmentSchedule.totalActualBilled, 1_400_000);

  const simBoxHtml = renderToStaticMarkup(
    React.createElement(LottePlanViewerSimulatorBox, {
      simState: baseProposal,
      onSelectCardUsageMode: () => {},
      onSelectInstallmentMonths: () => {},
      onSetWoongjinCounts: () => {},
      onAdjustWoongjin: () => {},
      onResetOrigin: () => {},
    })
  );
  assert.ok(simBoxHtml.includes('결제 할부 개월 선택'));
  assert.ok(simBoxHtml.includes('월별 청구내역 팝업'));
});

test('4. [요구사항 5] 60개월 구독 + 프리드 지원금 36개월 수령 선택 시 2구간(1~36M / 37~60M) 월 체감가 분리, 공유 코덱 호환 및 고객 선택 버튼 미노출 검증', () => {
  const base = createInitialState('subscription');
  const state60Sub36Preed = {
    ...base,
    items: [
      {
        id: 'sub-60',
        category: '워시타워',
        modelName: 'WL21WDU',
        monthlyFee: 50_000, // 60개월 원금 3,000,000원
        period: 60 as const,
        careService: '전문 방문케어 포함',
        warrantyType: '5년 무상 A/S 기본 포함',
      },
    ],
    subscriptionPeriod: 60 as const,
    hiPlusSupportPeriod: 36 as const, // 직원이 36개월 수령 선택!
    hiPlusCounts: { hi72: 0, hi90: 0, hi108: 1 }, // 108플랜 1구좌: 36M 기준 월 30,000원 (총 1,080,000원)
    hideSubPreed: false,
    selectedCardId: 'lotte' as const,
    selectedCardTierId: 'lotte-30', // 월 15,000원 캐시백 (60개월간 총 900,000원)
    subLotteBilling5p: false,
  };

  const sum36 = calculateSubscriptionSummary(state60Sub36Preed);
  assert.equal(sum36.representativePeriod, 60);
  assert.equal(sum36.effectiveHiPlusPeriod, 36);
  assert.equal(sum36.isPreed36On60Sub, true);
  assert.equal(sum36.hasMultiPhaseFeel, true);
  assert.equal(sum36.hiPlusMonthly, 30_000);
  assert.equal(sum36.hiSummary.totalHiPlusSupport, 1_080_000);
  assert.equal(sum36.phaseSegments.length, 2);

  // 1~36개월: 50,000 - 30,000(프리드 36M) - 18,000(롯데카드 30만구간) = 월 2,000원
  assert.equal(sum36.phaseSegments[0].startMonth, 1);
  assert.equal(sum36.phaseSegments[0].endMonth, 36);
  assert.equal(sum36.phaseSegments[0].effectiveFinalMonthly, 2_000);

  // 37~60개월: 50,000 - 0(프리드 종료) - 18,000(카드 유지) = 월 32,000원
  assert.equal(sum36.phaseSegments[1].startMonth, 37);
  assert.equal(sum36.phaseSegments[1].endMonth, 60);
  assert.equal(sum36.phaseSegments[1].effectiveFinalMonthly, 32_000);

  // 60개월 총 최종 혜택가: 3,000,000 - 1,080,000(프리드) - 1,080,000(카드 18,000*60) = 840,000원 (= 2,000*36 + 32,000*24)
  assert.equal(sum36.finalTotalFee, 840_000);

  // 비교: 기본 60개월 수령 시 (월 18,000원 × 60 = 1,080,000원 -> 단일 구간 월 14,000원)
  const sum60 = calculateSubscriptionSummary({
    ...state60Sub36Preed,
    hiPlusSupportPeriod: 60,
  });
  assert.equal(sum60.isPreed36On60Sub, false);
  assert.equal(sum60.hasMultiPhaseFeel, false);
  assert.equal(sum60.hiPlusMonthly, 18_000);
  assert.equal(sum60.finalMonthlyFee, 14_000);
  assert.equal(sum60.finalTotalFee, 840_000);

  // 고객 공유 링크 코덱 왕복 보존 검증
  const fullState = {
    ...state60Sub36Preed,
    generalPlans: [state60Sub36Preed],
    generalPlan1: state60Sub36Preed,
  };
  const packed = packCompactQuoteV2({
    v: 1,
    createdAt: '2026.12.10',
    consultant: {
      name: '홍길동',
      roleTitle: '고객 맞춤 가전 컨설턴트',
      phone: '010-0000-0000',
      storeName: '롯데하이마트 경기광주점',
      greeting: '',
    },
    state: fullState,
  });
  const decoded = unpackCompactQuoteV2(packed);
  assert.ok(decoded, '공유 토큰 디코딩 성공');
  assert.equal(decoded!.state.hiPlusSupportPeriod, 36);
  const decodedSum = calculateSubscriptionSummary(decoded!.state);
  assert.equal(decodedSum.isPreed36On60Sub, true);
  assert.equal(decodedSum.phaseSegments[0].effectiveFinalMonthly, 2_000);
  assert.equal(decodedSum.phaseSegments[1].effectiveFinalMonthly, 32_000);

  // 직원 입력 컴포넌트에는 수령 기간 선택 UI가 존재하고, 고객 제안서·고객 시뮬레이터에는 절대 존재하지 않아야 함
  const staffInputSrc = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'src/components/ControlPanelSubscriptionSection.tsx'
    ),
    'utf-8'
  );
  assert.ok(
    staffInputSrc.includes('프리드 지원금 수령 기간 선택'),
    '직원 구독 계산기 입력 화면에는 36/60개월 수령 기간 선택 UI가 있어야 함'
  );

  for (const relCustomerFile of [
    'src/components/CustomerProposalSheet.tsx',
    'src/components/CustomerShareQuoteView.tsx',
    'src/components/ProposalPreviewSubAndHybrid.tsx',
  ]) {
    const custSrc = fs.readFileSync(
      path.resolve(process.cwd(), relCustomerFile),
      'utf-8'
    );
    assert.ok(
      !custSrc.includes('handleSelectHiPlusSupportPeriod') &&
        !custSrc.includes('프리드 지원금 수령 기간 선택'),
      `${relCustomerFile}에는 고객용 36/60개월 수령 기간 변경 버튼이 없어야 함`
    );
  }
});

test('5. himart-gguk2 (v110) <-> quote-view (v57) 공유 모듈 1:1 패리티 및 버전 동기화 검증', () => {
  const qvRoot = path.resolve(process.cwd(), '../quote-view');
  if (!fs.existsSync(qvRoot)) return;

  for (const rel of [
    'src/types/proposal.ts',
    'src/types/lottePlanFreedEngine.ts',
    'src/types/quoteWaterfallEngine.ts',
    'src/components/ProposalComplianceBlocks.tsx',
    'src/components/LottePlanWoongjinBlocks.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/HybridProposalSection.tsx',
  ]) {
    const a = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf-8');
    const b = fs.readFileSync(path.resolve(qvRoot, rel), 'utf-8');
    assert.equal(a, b, `${rel} 파일이 himart-gguk2와 quote-view 간 100% 일치해야 함`);
  }

  const qvSw = fs.readFileSync(path.resolve(qvRoot, 'public/sw.js'), 'utf-8');
  const qvMain = fs.readFileSync(path.resolve(qvRoot, 'src/main.tsx'), 'utf-8');
  const qvDecoder = fs.readFileSync(
    path.resolve(qvRoot, 'src/utils/viewerQuoteDecoder.ts'),
    'utf-8'
  );
  assert.ok(qvSw.includes('quote-view-shell-v57'));
  assert.ok(qvMain.includes('./sw.js?v=57'));
  assert.ok(qvDecoder.includes('hiPlusSupportPeriod: 36'));
});
