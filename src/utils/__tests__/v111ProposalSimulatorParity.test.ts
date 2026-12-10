import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createInitialState,
  getSubCardBenefitLabel,
  syncActivePlanIntoGeneralPlans,
} from '../../types/proposal';
import { CustomerProposalSheet } from '../../components/CustomerProposalSheet';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const QV_ROOT = path.resolve(REPO_ROOT, '../quote-view');

test('1. 통합앱 제안서와 고객 시뮬레이터(quote-view) 6대 공통 제안서 컴포넌트가 100% 바이트 단위로 일치한다', () => {
  if (!fs.existsSync(QV_ROOT)) return;

  const sharedComponents = [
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

  for (const rel of sharedComponents) {
    const repoContent = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf-8');
    const qvContent = fs.readFileSync(path.join(QV_ROOT, rel), 'utf-8');
    assert.equal(
      repoContent,
      qvContent,
      `${rel} must be 100% identical between himart-gguk2 and quote-view`
    );
  }
});

test('2. 폴드8 울트라 펼침(가로·세로) 2단/3단 통일(@min-[580px] + max-w-[920px]) 및 ledger-row 무넘침 CSS가 전 파일에 적용되어 있다', () => {
  const proposalFiles = [
    'src/components/ProposalPreview.tsx',
    'src/components/ProposalPreviewSubAndHybrid.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/HybridProposalSection.tsx',
    'src/components/LottePlanWoongjinBlocks.tsx',
    'src/components/ProposalPreviewFreedGuide.tsx',
  ];

  for (const rel of proposalFiles) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf-8');
    assert.ok(
      !src.includes('@min-[720px]:grid-cols-'),
      `${rel} must not use @min-[720px]:grid-cols-* (prevents 2-col on Fold unfolded)`
    );
    assert.ok(
      src.includes('@min-[580px]:'),
      `${rel} must use standardized @min-[580px] A4 breakpoint`
    );
  }

  const repoViewer = fs.readFileSync(
    path.join(REPO_ROOT, 'src/components/CustomerShareQuoteView.tsx'),
    'utf-8'
  );
  assert.ok(repoViewer.includes("'max-w-[920px]'"));
  assert.ok(!repoViewer.includes('min-[640px]:max-w-3xl'));

  const repoCss = fs.readFileSync(path.join(REPO_ROOT, 'src/index.css'), 'utf-8');
  assert.ok(!repoCss.includes('flex-wrap: nowrap !important'));
  assert.ok(repoCss.includes('min-width: min(100%, 5.5rem)'));

  if (fs.existsSync(QV_ROOT)) {
    const qvViewer = fs.readFileSync(
      path.join(QV_ROOT, 'src/components/CustomerViewerRoot.tsx'),
      'utf-8'
    );
    const qvCss = fs.readFileSync(path.join(QV_ROOT, 'src/index.css'), 'utf-8');
    assert.ok(qvViewer.includes("'max-w-[920px]'"));
    assert.ok(!qvViewer.includes('min-[640px]:max-w-3xl'));
    assert.ok(!qvCss.includes('flex-wrap: nowrap !important'));
  }
});

test('3. 고객 시뮬레이터 구독 제안서 SSR 렌더링 시 통합앱 제안서(31327.jpg)의 모든 구성요소가 1:1 동일하게 출력된다', () => {
  const base = createInitialState('subscription');
  const subState = syncActivePlanIntoGeneralPlans({
    ...base,
    quoteMode: 'subscription',
    subscriptionPeriod: 60,
    hiPlusSupportPeriod: 60,
    selectedCardId: 'lotte',
    selectedCardTierId: 'lotte-30',
    subLotteBilling5p: true,
    hiPlusCounts: { hi72: 0, hi90: 8, hi108: 0 },
    hideSubPreed: false,
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85C9002AP',
        monthlyFee: 105400,
        period: 60,
        careService: '전문케어',
        warrantyType: '5년 무상 A/S 기본 포함',
      },
      {
        id: 's2',
        category: '워시타워',
        modelName: 'WL21EGZ',
        monthlyFee: 75315,
        period: 60,
        careService: '전문케어',
        warrantyType: '5년 무상 A/S 기본 포함',
      },
    ],
  });

  const genSummary = calculateGeneralPurchaseSummary(subState);
  const genHiPreed = calculateGeneralHiPreedSummary(subState.generalHiPreedCounts, false);
  const subSummary = calculateSubscriptionSummary(subState);

  const html = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      createdAt: '2026.12.10',
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      customerName: '최소영',
      embeddedInViewer: true,
      generalHeaderTitle: '맞춤 구매 제안서',
      generalHiPreed: genHiPreed,
      generalSummary: genSummary,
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
      subHeaderTitle: '냉장고 외 1건 구독 제안서 (60개월)',
      subSummary,
    })
  );

  assert.ok(html.includes('LOTTE HIMART'));
  assert.ok(html.includes('롯데하이마트 경기광주점 · 가전 구독 견적 제안서'));
  assert.ok(html.includes('최소영 고객님 귀하'));
  assert.ok(html.includes('발행일 2026.12.10'));
  assert.ok(html.includes('상조결합+카드'));
  assert.ok(html.includes('상조결합만'));
  assert.ok(html.includes('제휴카드만'));
  assert.ok(html.includes('1~60개월'));
  assert.ok(html.includes('첫달 청구금'));
  assert.ok(html.includes('웅진프리드 전환 · 멤버십 상세 안내'));
  assert.ok(html.includes('웅진프리드라이프(상조·라이프케어) 결합 필수 확인사항'));
});
