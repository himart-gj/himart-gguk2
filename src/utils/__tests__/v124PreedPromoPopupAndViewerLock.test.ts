import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildPreedPromoTierRows,
  PreedPromotionPopupModal,
  PreedPromotionTriggerBanner,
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

test('1) Hi구독플러스 및 Hi웅진플랜 72·90·108 (1개~12개) 월 지원금(총지원금) / 월 납부액(총 납부액) 수리 검증', () => {
  // 36개월 기준 72 구간 1~12개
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

  // 60개월 기준 Hi구독플러스 90 구간
  const hi90_60 = buildPreedPromoTierRows({
    variant: 'hiplus',
    tierKey: 'hi90',
    supportPeriodMonths: 60,
  });
  assert.equal(hi90_60.rows[0].monthlySupport, 15_000);
  assert.equal(hi90_60.rows[0].totalSupport, 900_000);
  assert.equal(hi90_60.rows[0].monthlyDeposit, 50_000);
  assert.equal(hi90_60.rows[0].totalDeposit, 4_500_000);

  // Hi웅진플랜 108 구간 (항상 36개월 청구할인)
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

test('2) 프로모션 팝업 SSR: 상단 72·90·108 버튼, 1~12개 행, 90회 납입·30회 거치·120회 만기 환급 문구 및 금지어 0건 검증', () => {
  const popupHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal, {
      isOpen: true,
      onClose: () => {},
      variant: 'hiplus',
      currentCounts: { hi72: 0, hi90: 0, hi108: 0 },
      supportPeriodMonths: 36,
      onSelectCounts: () => {},
    })
  );

  assert.ok(popupHtml.includes('>72<'));
  assert.ok(popupHtml.includes('>90<'));
  assert.ok(popupHtml.includes('>108<'));
  for (let c = 1; c <= 12; c += 1) {
    assert.ok(popupHtml.includes(`${c}개`), `${c}개 행이 표시되어야 함`);
  }
  assert.ok(popupHtml.includes('월 지원금'));
  assert.ok(popupHtml.includes('(총지원금)'));
  assert.ok(popupHtml.includes('월 납부액'));
  assert.ok(popupHtml.includes('(총 납부액)'));
  assert.ok(popupHtml.includes('90회 납입'));
  assert.ok(popupHtml.includes('30회 거치'));
  assert.ok(popupHtml.includes('120회 만기'));
  assert.ok(popupHtml.includes('환급'));

  // v114 명칭 불변식 검증
  assert.ok(!popupHtml.includes('상조'));
  assert.ok(!popupHtml.includes('웅진프리드'));
  assert.ok(!popupHtml.includes('하이프리드'));
});

test('3) 입력기 프리드 0개 초기 셋팅 상태에서도 구독·혼합·롯데플랜 직원 제안서 및 고객 뷰어 모두 프로모션 버튼 노출 검증', () => {
  // (A) 구독 0구좌 상태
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
  assert.ok(staffSubHtml.includes('Hi구독플러스 프로모션 혜택 보기'));

  // (B) 혼합구매 0구좌 상태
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
  assert.ok(staffHybHtml.includes('Hi구독플러스 프로모션 혜택 보기'));

  // (C) 롯데 플랜카드 0구좌 상태 (고객 뷰어)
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
  assert.ok(viewerLpHtml.includes('Hi웅진플랜 프로모션 혜택 보기'));

  // 24개월 플랜에서 웅진플랜 1개 적용 시 36개월 전환 후 0개 미적용 복원 시 24개월 원복 검증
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
  // 원본 payload.state는 전혀 변형되지 않음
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

  // 잠금 해제 상태에서는 시뮬레이터와 프로모션 선택 버튼이 모두 노출됨
  const unlockedHtml = renderToStaticMarkup(
    React.createElement(CustomerShareQuoteView, { payload: decodedUnlocked })
  );
  assert.ok(unlockedHtml.includes('id="benefit-simulator"'));
  assert.ok(unlockedHtml.includes('data-testid="open-preed-promo-hiplus"'));
  assert.ok(unlockedHtml.includes('Hi구독플러스+카드'));

  // 확정 잠금(lockModification: true) 상태에서는 시뮬레이터·프로모션 변경 버튼·카드 비교 탭이 모두 차단됨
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
