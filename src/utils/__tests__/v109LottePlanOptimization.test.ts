import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  createDefaultLottePlanDraft,
  evaluateLottePlanDraft,
  LottePlanCalcView,
  LottePlanDraft,
} from '../../components/LottePlanCalcView';
import {
  buildGeneralWaterfallBreakdown,
  buildProposalStateFromLottePlan,
  calculateGeneralPurchaseSummary,
  getAllGeneralPlanSummaries,
  switchGeneralPlanInState,
} from '../../types/proposal';
import { getLottePlanQuoteMeta } from '../../types/lottePlanFreedEngine';
import {
  decodeSharedQuoteToken,
  encodeCompactQuoteToken,
} from '../shareQuoteCodec';

const ROOT = process.cwd();

test('1. evaluateLottePlanDraft는 카드 사용/미사용·포인트·추가혜택·프리드숨김 전 케이스에서 일반구매 워터폴과 1원 오차 없이 일치한다', () => {
  const draftUseCard: LottePlanDraft = {
    ...createDefaultLottePlanDraft(),
    items: [
      {
        id: 'it-1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_200_000,
      },
      {
        id: 'it-2',
        category: '세탁기',
        modelName: 'WF24CB8895BV',
        quantity: 1,
        unitPrice: 1_800_000,
      },
    ],
    instantDiscount: 300_000,
    earnedPoints: 120_000,
    lpointUsed: 50_000,
    extraCashback: 100_000,
    customBenefits: [
      {
        id: 'cb-disc-1',
        type: 'discount',
        description: '다품목 동시구매 즉시할인',
        amount: 150_000,
      },
      {
        id: 'cb-etc-1',
        type: 'etc',
        description: '브랜드 사은 캐시백',
        amount: 80_000,
      },
    ],
    useBaseCashback40k: true,
    useBillingDiscount5p: true,
    useLolaMoney3p: true,
    isPlanServiceApplied: true,
    selectedSpend: 120,
    selectedMonths: 24,
    cardUsageMode: 'use_card',
    woongjinCounts: { hi72: 0, hi90: 1, hi108: 0 },
    hideWoongjinFreed: false,
  };

  const evA = evaluateLottePlanDraft(draftUseCard);
  const sumA = calculateGeneralPurchaseSummary(evA.planData);
  const wfA = buildGeneralWaterfallBreakdown(evA.planData);

  // 총 행사가 5,000,000 - (즉시 300,000 + 다품목즉시 150,000 + 포인트사용 50,000 = 500,000) = 실결제가 4,500,000
  assert.equal(evA.totalPrice, 5_000_000);
  assert.equal(evA.step1Deduction, 500_000);
  assert.equal(evA.cardPayAmount, 4_500_000);
  assert.equal(evA.remainingPoints, 70_000);
  assert.equal(evA.effectiveMonths, 36);
  assert.equal(evA.planPreDiscount, 900_000);
  assert.equal(evA.billingBreakdown.woongjinTotalDiscount, 900_000);

  // 일반구매 요약 및 워터폴 1원 정합성 검증
  assert.equal(sumA.sum, evA.totalPrice);
  assert.equal(sumA.payPrice, evA.cardPayAmount);
  assert.equal(sumA.rawNet, evA.finalNetPrice);
  assert.equal(wfA.payPrice, evA.cardPayAmount);
  assert.equal(wfA.finalNetPrice, evA.finalNetPrice);
  assert.equal(wfA.totalBenefit, evA.totalAllBenefit);

  // 고객 뷰어 롯데플랜 메타 태그 보존 확인
  const metaA = getLottePlanQuoteMeta({ ...evA.planData, quoteMode: 'general' });
  assert.equal(metaA.isLottePlan, true);
  assert.equal(metaA.spendManwon, 120);
  assert.equal(metaA.months, 36);
  assert.equal(metaA.cardUsageMode, 'use_card');

  // Case B: 프리드 숨기기(hideWoongjinFreed = true) 시 상조결합 혜택 제외 및 원래 약정 개월(24M) 복원
  const evHidden = evaluateLottePlanDraft({
    ...draftUseCard,
    hideWoongjinFreed: true,
  });
  const sumHidden = calculateGeneralPurchaseSummary(evHidden.planData);
  assert.equal(evHidden.effectiveMonths, 24);
  assert.equal(evHidden.planPreDiscount, 600_000);
  assert.equal(evHidden.billingBreakdown.woongjinSummary.totalAccounts, 0);
  assert.equal(sumHidden.payPrice, evHidden.cardPayAmount);
  assert.equal(sumHidden.rawNet, evHidden.finalNetPrice);

  // Case C: 카드 사용 안 하는 경우 (200만 36M 선할인 108만 vs Hi웅진플랜 108 1구좌 108만 0원 상쇄)
  const draftNoCard: LottePlanDraft = {
    ...draftUseCard,
    selectedSpend: 200,
    selectedMonths: 36,
    cardUsageMode: 'no_card',
    woongjinCounts: { hi72: 0, hi90: 0, hi108: 1 },
    hideWoongjinFreed: false,
  };
  const evNoCard = evaluateLottePlanDraft(draftNoCard);
  const sumNoCard = calculateGeneralPurchaseSummary(evNoCard.planData);
  assert.equal(evNoCard.billingBreakdown.combinedPlanAndWoongjinBenefit, 1_080_000);
  assert.equal(evNoCard.billingBreakdown.offsetMonthlyInNoCard, 30_000);
  assert.equal(evNoCard.billingBreakdown.unoffsetMonthlyChargeInNoCard, 0);
  assert.equal(sumNoCard.payPrice, evNoCard.cardPayAmount);
  assert.equal(sumNoCard.rawNet, evNoCard.finalNetPrice);
});

test('2. 다중 비교안(1안·2안) 롯데 플랜 ProposalState가 고객 공유 링크 코덱 왕복 후에도 독립 보존된다', async () => {
  const draft1: LottePlanDraft = {
    ...createDefaultLottePlanDraft(),
    items: [
      {
        id: 'p1-1',
        category: 'TV',
        modelName: 'KQ85QD70AFXKR',
        quantity: 1,
        unitPrice: 4_000_000,
      },
    ],
    instantDiscount: 200_000,
    selectedSpend: 120,
    selectedMonths: 24,
    cardUsageMode: 'use_card',
  };
  const draft2: LottePlanDraft = {
    ...createDefaultLottePlanDraft(),
    items: [
      {
        id: 'p2-1',
        category: 'TV',
        modelName: 'KQ85QD70AFXKR',
        quantity: 1,
        unitPrice: 4_000_000,
      },
    ],
    instantDiscount: 200_000,
    selectedSpend: 200,
    selectedMonths: 36,
    cardUsageMode: 'no_card',
    woongjinCounts: { hi72: 0, hi90: 0, hi108: 1 },
  };

  const ev1 = evaluateLottePlanDraft(draft1);
  const ev2 = evaluateLottePlanDraft(draft2);

  const base = buildProposalStateFromLottePlan({
    items: draft1.items,
    instantDiscount: draft1.instantDiscount,
    lpointUsed: draft1.lpointUsed,
    extraCashback: draft1.extraCashback,
    baseCashback40k: ev1.baseCashback40k,
    planExtraCashback20k: ev1.planExtraCashback20k,
    billingDiscount5p: ev1.billingDiscount5p,
    lolaMoney3p: ev1.lolaMoney3p,
    planPreDiscount: ev1.planPreDiscount,
    isPlanServiceApplied: draft1.isPlanServiceApplied,
    selectedSpend: draft1.selectedSpend,
    selectedMonths: ev1.effectiveMonths,
    cardUsageMode: draft1.cardUsageMode,
    woongjinCounts: draft1.woongjinCounts,
  });

  const multiState = {
    ...base,
    ...ev1.planData,
    quoteMode: 'general' as const,
    activeGeneralPlan: 1,
    generalPlans: [ev1.planData, ev2.planData],
    generalPlan1: ev1.planData,
    generalPlan2: ev2.planData,
  };

  const token = await encodeCompactQuoteToken({
    v: 1,
    createdAt: '2026.12.10',
    customerName: '홍길동',
    consultant: {
      storeName: '롯데하이마트 경기광주점',
      name: '상담사',
      roleTitle: '전문 상담사',
      phone: '010-0000-0000',
      greeting: '',
    },
    state: multiState,
  });

  const decoded = await decodeSharedQuoteToken(token);
  assert.ok(decoded, '다중 안 롯데 플랜 공유 토큰 디코딩 성공');
  const summaries = getAllGeneralPlanSummaries(decoded!.state);
  assert.equal(summaries.length, 2);
  assert.equal(summaries[0].genSummary.rawNet, ev1.finalNetPrice);
  assert.equal(summaries[1].genSummary.rawNet, ev2.finalNetPrice);
  assert.notEqual(ev1.finalNetPrice, ev2.finalNetPrice);
  const switched1 = switchGeneralPlanInState(decoded!.state, 1);
  const switched2 = switchGeneralPlanInState(decoded!.state, 2);
  assert.equal(getLottePlanQuoteMeta(switched1).isLottePlan, true);
  assert.equal(getLottePlanQuoteMeta(switched2).isLottePlan, true);
  assert.equal(getLottePlanQuoteMeta(switched2).cardUsageMode, 'no_card');
});

test('3. LottePlanCalcView가 SSR 렌더링을 통과하고 3모드·다중안·AI스캔·A4 원페이지 제안서 구조를 갖춘다', () => {
  const html = renderToStaticMarkup(
    React.createElement(LottePlanCalcView, { onBackToHome: () => {} })
  );
  assert.ok(html.includes('롯데 플랜 견적 설계'));
  assert.ok(html.includes('CRM 고객저장'));
  assert.ok(html.includes('안 추가 (2안)'));
  assert.ok(html.includes('전산 사진 스캔'));
  assert.ok(html.includes('입력 집중'));
  assert.ok(html.includes('제안서 미리보기'));
  assert.ok(html.includes('좌우 동시 보기'));

  const lotteSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/LottePlanCalcView.tsx'),
    'utf-8'
  );
  assert.ok(lotteSrc.includes('ProposalGeneralItemsPopupCard'));
  assert.ok(lotteSrc.includes('GeneralPriceWaterfallCard'));
  assert.ok(lotteSrc.includes('LottePlanMonthlyFlowSheetBox'));
  assert.ok(lotteSrc.includes('PreedSafetyGuideBox'));
  assert.ok(lotteSrc.includes('SaveToCrmModal'));
  assert.ok(lotteSrc.includes('ShareQuoteLinkModal'));
  assert.ok(lotteSrc.includes('#1D4ED8'));
});
