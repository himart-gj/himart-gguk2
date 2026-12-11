import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildLottePlanExtraBenefits } from '../../types/lottePlanFreedEngine';
import {
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  calculateWoongjinPlanFreedSummary,
  createInitialState,
  getSubCardBenefitLabel,
  syncActivePlanIntoGeneralPlans,
} from '../../types/proposal';
import { CustomerProposalSheet } from '../../components/CustomerProposalSheet';
import { ProposalPreviewFreedGuide } from '../../components/ProposalPreviewFreedGuide';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

test('1. 일반·구독·혼합·롯데플랜 전 제안서 SSR 렌더링 시 상조/웅진프리드 표기 0건 및 전용 상품명(Hi프리드·Hi구독플러스·Hi웅진플랜) 정확 노출 검증', () => {
  // (A) 일반 견적: Hi프리드 75 × 1건 + Hi프리드 150 × 1건
  const genBase = createInitialState('general');
  const genState = syncActivePlanIntoGeneralPlans({
    ...genBase,
    quoteMode: 'general',
    generalItems: [
      { id: 'g1', category: 'TV', modelName: 'KQ85QD70', quantity: 1, unitPrice: 3800000 },
    ],
    generalHiPreedCounts: { hf75: 1, hf150: 1, hf225: 0, hf300: 0 },
    hideHiPreed: false,
  });
  const genSummary = calculateGeneralPurchaseSummary(genState);
  const genHiPreed = calculateGeneralHiPreedSummary(genState.generalHiPreedCounts, false);
  const emptySub = calculateSubscriptionSummary(genState);

  const genHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      createdAt: '2026.12.11',
      customerName: '홍길동',
      embeddedInViewer: true,
      generalHeaderTitle: 'TV 맞춤 구매 제안서',
      generalHiPreed: genHiPreed,
      generalSummary: genSummary,
      hasBothPlans: false,
      hideInlineSafetyBox: false,
      hiPlusSummary: emptySub.hiSummary,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      simState: genState,
      storeName: '롯데하이마트 경기광주점',
      subHeaderTitle: '',
      subSummary: emptySub,
    })
  );

  assert.ok(genHtml.includes('Hi프리드 75 × 1건 + Hi프리드 150 × 1건'));
  assert.ok(genHtml.includes('Hi프리드 필수 확인사항'));
  assert.ok(!genHtml.includes('상조'), '일반 제안서에 상조 단어가 없어야 함');
  assert.ok(!genHtml.includes('웅진프리드'), '일반 제안서에 웅진프리드 단어가 없어야 함');
  assert.ok(!genHtml.includes('하이프리드'), '일반 제안서에 구형 하이프리드 표기가 없어야 함');

  // (B) 구독 견적: Hi구독플러스 72 × 1구좌 + Hi구독플러스 90 × 1구좌
  const subBase = createInitialState('subscription');
  const subState = syncActivePlanIntoGeneralPlans({
    ...subBase,
    quoteMode: 'subscription',
    subscriptionPeriod: 60,
    selectedCardId: 'lotte',
    selectedCardTierId: 'lotte-30',
    hiPlusCounts: { hi72: 1, hi90: 1, hi108: 0 },
    hideSubPreed: false,
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85C9002AP',
        monthlyFee: 85000,
        period: 60,
        careService: '전문케어',
      },
    ],
  });
  const subSummary = calculateSubscriptionSummary(subState);
  const subHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      createdAt: '2026.12.11',
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      customerName: '김민수',
      embeddedInViewer: true,
      generalHeaderTitle: '',
      generalHiPreed: calculateGeneralHiPreedSummary(subState.generalHiPreedCounts, false),
      generalSummary: calculateGeneralPurchaseSummary(subState),
      hasBothPlans: false,
      hideInlineSafetyBox: false,
      hiPlusSummary: subSummary.hiSummary,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      onOpenSubGuide: () => {},
      onSelectSubCompareMode: () => {},
      originHasSubCard: true,
      originHasSubPreed: true,
      originSubCardShort: '롯데 제휴카드',
      simState: subState,
      storeName: '롯데하이마트 경기광주점',
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subCompareMode: 'both',
      subHeaderTitle: '냉장고 구독 제안서 (60개월)',
      subSummary,
    })
  );

  assert.ok(subHtml.includes('Hi구독플러스 72 × 1구좌 + Hi구독플러스 90 × 1구좌'));
  assert.ok(subHtml.includes('Hi구독플러스+카드'));
  assert.ok(subHtml.includes('Hi구독플러스만'));
  assert.ok(subHtml.includes('Hi구독플러스 필수 확인사항'));
  assert.ok(!subHtml.includes('상조'), '구독 제안서에 상조 단어가 없어야 함');
  assert.ok(!subHtml.includes('웅진프리드'), '구독 제안서에 웅진프리드 단어가 없어야 함');

  // (C) 혼합 견적: Hi프리드 150 + Hi구독플러스 72
  const hybBase = createInitialState('hybrid');
  const hybState = syncActivePlanIntoGeneralPlans({
    ...hybBase,
    quoteMode: 'hybrid',
    generalItems: [
      { id: 'g1', category: 'TV', modelName: 'KQ75', quantity: 1, unitPrice: 2500000 },
    ],
    generalHiPreedCounts: { hf75: 0, hf150: 1, hf225: 0, hf300: 0 },
    items: [
      {
        id: 's1',
        category: '세탁건조기',
        modelName: 'WD25',
        monthlyFee: 68000,
        period: 60,
        careService: '방문케어',
      },
    ],
    hiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 },
    selectedCardId: 'lotte',
    selectedCardTierId: 'lotte-30',
  });
  const hybGenSum = calculateGeneralPurchaseSummary(hybState);
  const hybGenPreed = calculateGeneralHiPreedSummary(hybState.generalHiPreedCounts, false);
  const hybSubSum = calculateSubscriptionSummary(hybState);
  const hybHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      createdAt: '2026.12.11',
      currentCard: hybSubSum.currentCard,
      currentCardTier: hybSubSum.currentCardTier,
      customerName: '박지훈',
      embeddedInViewer: true,
      generalHeaderTitle: '통합 제안서',
      generalHiPreed: hybGenPreed,
      generalSummary: hybGenSum,
      hasBothPlans: false,
      hideInlineSafetyBox: false,
      hiPlusSummary: hybSubSum.hiSummary,
      hybridCombinedNetTotal: hybGenSum.rawNet + hybSubSum.finalTotalFee,
      hybridTotalDiscountAndSupport:
        hybGenSum.totalDiscountAndBenefit + hybSubSum.totalSubBenefit,
      simState: hybState,
      storeName: '롯데하이마트 경기광주점',
      subCardBenefitLabel: getSubCardBenefitLabel(hybSubSum.currentCard),
      subHeaderTitle: '통합 제안서',
      subSummary: hybSubSum,
    })
  );

  assert.ok(hybHtml.includes('Hi프리드 150 × 1건'));
  assert.ok(hybHtml.includes('Hi구독플러스 72 × 1구좌'));
  assert.ok(!hybHtml.includes('상조'), '혼합 제안서에 상조 단어가 없어야 함');
  assert.ok(!hybHtml.includes('웅진프리드'), '혼합 제안서에 웅진프리드 단어가 없어야 함');

  // (D) 롯데플랜 견적: Hi웅진플랜 72 + Hi웅진플랜 90
  const lpBase = createInitialState('general');
  const lpExtra = buildLottePlanExtraBenefits({
    cardPayAmount: 3000000,
    isPlanServiceApplied: true,
    selectedSpend: 120,
    selectedMonths: 36,
    billingDiscount5p: 50000,
    lolaMoney3p: 30000,
    installmentMonths: 5,
    cardUsageMode: 'no_card',
    woongjinCounts: { hi72: 1, hi90: 1, hi108: 0 },
  });
  const lpState = syncActivePlanIntoGeneralPlans({
    ...lpBase,
    quoteMode: 'general',
    generalCardType: '롯데 제휴카드',
    generalItems: [
      { id: 'lp1', category: '에어컨', modelName: 'AF19', quantity: 1, unitPrice: 3000000 },
    ],
    hiPlusCounts: { hi72: 1, hi90: 1, hi108: 0 },
    hideSubPreed: false,
    extraBenefits: lpExtra,
  });
  const lpGenSum = calculateGeneralPurchaseSummary(lpState);
  const lpHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      createdAt: '2026.12.11',
      customerName: '이서연',
      embeddedInViewer: true,
      generalHeaderTitle: '에어컨 롯데 플랜 제안서',
      generalHiPreed: calculateGeneralHiPreedSummary(lpState.generalHiPreedCounts, true),
      generalSummary: lpGenSum,
      hasBothPlans: false,
      hideInlineSafetyBox: false,
      hiPlusSummary: calculateSubscriptionSummary(lpState).hiSummary,
      hybridCombinedNetTotal: 0,
      hybridTotalDiscountAndSupport: 0,
      simState: lpState,
      storeName: '롯데하이마트 경기광주점',
      subHeaderTitle: '',
      subSummary: calculateSubscriptionSummary(lpState),
    })
  );

  assert.ok(lpHtml.includes('Hi웅진플랜 72 × 1구좌 + Hi웅진플랜 90 × 1구좌'));
  assert.ok(lpHtml.includes('Hi웅진플랜 필수 확인사항'));
  assert.ok(!lpHtml.includes('상조'), '롯데플랜 제안서에 상조 단어가 없어야 함');
  assert.ok(!lpHtml.includes('웅진프리드'), '롯데플랜 제안서에 웅진프리드 단어가 없어야 함');
});

test('2. 안내서 버튼 대표 명칭(Hi프리드 · Hi구독플러스 · Hi웅진플랜) 및 안내서 상단 헤더 구조 검증', () => {
  const previewSrc = fs.readFileSync(
    path.join(REPO_ROOT, 'src/components/ProposalPreview.tsx'),
    'utf-8'
  );
  const lotteSrc = fs.readFileSync(
    path.join(REPO_ROOT, 'src/components/LottePlanCalcView.tsx'),
    'utf-8'
  );
  const viewerSrc = fs.readFileSync(
    path.join(REPO_ROOT, 'src/components/CustomerShareQuoteView.tsx'),
    'utf-8'
  );

  assert.ok(previewSrc.includes('<span>Hi프리드</span>'));
  assert.ok(previewSrc.includes('<span>Hi구독플러스</span>'));
  assert.ok(!previewSrc.includes('하이프리드 안내'));
  assert.ok(!previewSrc.includes('구독프리드 안내'));

  assert.ok(lotteSrc.includes('<span>Hi웅진플랜</span>'));
  assert.ok(!lotteSrc.includes('>Hi웅진플랜 안내<'));

  assert.ok(viewerSrc.includes('<span>{activePreedRepName}</span>'));
  assert.ok(!viewerSrc.includes('웅진프리드(상조) 환급 안내'));

  // 안내서 상단 헤더 3종 검증
  const genGuideHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewFreedGuide, {
      activeTab: 'guide-general',
      guideGeneralSummary: calculateGeneralHiPreedSummary(
        { hf75: 0, hf150: 1, hf225: 0, hf300: 0 },
        false
      ),
      isGuideTab: true,
      scale: 1,
      useMobileFluid: true,
    })
  );
  assert.ok(genGuideHtml.includes('LOTTE HIMART'));
  assert.ok(genGuideHtml.includes('웅진프리드라이프 × 하이마트 구매 결합상품'));
  assert.ok(genGuideHtml.includes('Hi프리드 핵심 가이드'));

  const subGuideHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewFreedGuide, {
      activeTab: 'guide-sub',
      guideHiSummary: calculateSubscriptionSummary(createInitialState('subscription')).hiSummary,
      isGuideTab: true,
      representativePeriod: 60,
      scale: 1,
      useMobileFluid: true,
    })
  );
  assert.ok(subGuideHtml.includes('웅진프리드라이프 × 하이마트 구독 결합상품'));
  assert.ok(subGuideHtml.includes('Hi구독플러스 핵심 가이드'));

  const planGuideHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewFreedGuide, {
      activeTab: 'guide-sub',
      guideHiSummary: calculateWoongjinPlanFreedSummary({ hi72: 1, hi90: 0, hi108: 0 }, false),
      isGuideTab: true,
      isWoongjinPlanMode: true,
      representativePeriod: 36,
      scale: 1,
      useMobileFluid: true,
    })
  );
  assert.ok(planGuideHtml.includes('웅진프리드라이프 × 롯데플랜 결합상품 (36개월)'));
  assert.ok(planGuideHtml.includes('Hi웅진플랜 핵심 가이드'));
});
