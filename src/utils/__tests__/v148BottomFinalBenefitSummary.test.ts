import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createInitialState,
  getSubCardBenefitLabel,
} from '../../types/proposal';
import { ProposalPreviewSubAndHybrid } from '../../components/ProposalPreviewSubAndHybrid';
import {
  CustomerProposalSheet,
  SubscriptionMobileViewerBody,
} from '../../components/CustomerProposalSheet';

test('1. [구독 견적서] 스크린샷 실사 시나리오(원금 3,130,830원 - 구독지원금 1,440,000원 - 제휴카드 1,080,000원 = 최종 혜택가 610,830원): 직원 제안서 및 고객 공유 시트 모두 3번 A·B 상세 박스 아래(필수 확인사항 위)에 최종 혜택가 610,830원이 표시된다', () => {
  const base = createInitialState('subscription');
  const subState = {
    ...base,
    quoteMode: 'subscription' as const,
    subscriptionPeriod: 60 as const,
    items: [
      {
        id: 'kimchi-1',
        category: '김치냉장고',
        modelName: 'RQ49DB94A1',
        monthlyFee: 52181,
        period: 60 as const,
        careService: '전문케어',
      },
    ],
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
    selectedCardId: 'lotte_class' as const,
    selectedCardTierId: 'lotte-30',
  };

  const subSummary = calculateSubscriptionSummary(subState as any);
  const expectedNetStr = `${subSummary.finalTotalFee.toLocaleString()}원`;
  assert.equal(subSummary.finalMonthlyFee, 10181);

  const genSummary = calculateGeneralPurchaseSummary(subState as any);
  const genHiPreed = calculateGeneralHiPreedSummary(
    subState.generalHiPreedCounts,
    true
  );

  const staffHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid, {
      activePlan: 2,
      cardMonthlyDiscount: subSummary.cardDiscount,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      finalMonthlyFee: subSummary.finalMonthlyFee,
      generalHiPreedSummary: genHiPreed,
      generalSummary: genSummary,
      hasBothPlans: true,
      hiPlusMonthlySupport: subSummary.hiPlusMonthly,
      hybridCombinedNetTotal: subSummary.finalTotalFee,
      hybridTotalDiscountAndSupport: subSummary.totalSubBenefit,
      periodLabel: subSummary.periodLabel,
      representativePeriod: subSummary.representativePeriod,
      state: subState,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '김치냉장고 구독 제안서 (60개월)',
      subSummary,
      totalBaseMonthly: subSummary.totalBaseMonthly,
      useMobileFluid: true,
    })
  );

  const custHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 2,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      embeddedInViewer: true,
      generalHeaderTitle: '',
      generalHiPreed: genHiPreed,
      generalSummary: genSummary,
      hasBothPlans: true,
      hideInlineSafetyBox: false,
      hiPlusSummary: subSummary.hiSummary,
      hybridCombinedNetTotal: subSummary.finalTotalFee,
      hybridTotalDiscountAndSupport: subSummary.totalSubBenefit,
      simState: subState,
      storeName: '롯데하이마트',
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '김치냉장고 구독 제안서 (60개월)',
      subSummary,
    })
  );

  for (const [label, html] of [
    ['직원 구독 제안서', staffHtml],
    ['고객 공유 구독 견적서', custHtml],
  ] as const) {
    const boxBIdx = html.indexOf('B. [위 지원금 조건] Hi구독플러스 납입');
    const bottomBannerIdx = html.indexOf('data-testid="subscription-bottom-net-summary"');
    const safetyIdx = html.indexOf('Hi구독플러스 필수 확인사항');

    assert.ok(boxBIdx > 0, `${label}: 3번 B 박스가 렌더링되어야 함`);
    assert.ok(
      bottomBannerIdx > boxBIdx,
      `${label}: 하단 최종 혜택가 요약 카드가 3번 A·B 상세 박스 아래에 위치해야 함`
    );
    assert.ok(
      safetyIdx > bottomBannerIdx,
      `${label}: 하단 최종 혜택가 요약 카드가 필수 확인사항 바로 위에 위치해야 함`
    );

    const bottomSlice = html.slice(bottomBannerIdx, safetyIdx);
    assert.ok(bottomSlice.includes('최종 혜택가'), `${label}: '최종 혜택가' 라벨이 노출되어야 함`);
    assert.ok(
      bottomSlice.includes(expectedNetStr),
      `${label}: 상단과 동일한 최종 혜택가(${expectedNetStr})가 하단에도 표시되어야 함`
    );
    assert.ok(
      bottomSlice.includes('#E60012'),
      `${label}: 크림슨 레드(#E60012) 강조가 적용되어야 함`
    );
  }

  const mobHtml = renderToStaticMarkup(
    React.createElement(SubscriptionMobileViewerBody, {
      simState: subState,
      originCleanPlan: subState,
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
  assert.ok(
    mobHtml.includes('data-testid="subscription-bottom-net-summary"'),
    '모바일 구독 뷰어 하단에도 최종 혜택가 요약 카드가 노출되어야 함'
  );
});

test('2. [혼합 견적서] 일반 + 구독 혼합 구매 시 직원 제안서 및 고객 공유 시트 모두 하단 상세 산출 내역 아래(필수 확인사항 위)에 통합 최종 혜택 합계(최종 혜택가)가 표시된다', () => {
  const base = createInitialState('hybrid');
  const hybridState = {
    ...base,
    quoteMode: 'hybrid' as const,
    generalItems: [
      {
        id: 'g-1',
        category: 'OLED TV',
        modelName: 'OLED65C4',
        price: 2800000,
      },
    ],
    instantDiscount: 300000,
    tierCashback: 100000,
    items: [
      {
        id: 's-1',
        category: '김치냉장고',
        modelName: 'RQ49DB94A1',
        monthlyFee: 52181,
        period: 60 as const,
        careService: '전문케어',
      },
    ],
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
    selectedCardId: 'lotte_class' as const,
    selectedCardTierId: 'lotte-30',
  };

  const genSummary = calculateGeneralPurchaseSummary(hybridState as any);
  const genHiPreed = calculateGeneralHiPreedSummary(
    hybridState.generalHiPreedCounts,
    true
  );
  const subSummary = calculateSubscriptionSummary(hybridState as any);
  const combinedNet = genSummary.rawNet + subSummary.finalTotalFee;
  const combinedDiscount =
    genSummary.totalDiscountAndBenefit + subSummary.totalSubBenefit;

  const staffHybridHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid, {
      activePlan: 1,
      cardMonthlyDiscount: subSummary.cardDiscount,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      finalMonthlyFee: subSummary.finalMonthlyFee,
      generalHiPreedSummary: genHiPreed,
      generalSummary: genSummary,
      hasBothPlans: false,
      hiPlusMonthlySupport: subSummary.hiPlusMonthly,
      hybridCombinedNetTotal: combinedNet,
      hybridTotalDiscountAndSupport: combinedDiscount,
      periodLabel: subSummary.periodLabel,
      representativePeriod: subSummary.representativePeriod,
      state: hybridState,
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '혼합 제안서',
      subSummary,
      totalBaseMonthly: subSummary.totalBaseMonthly,
      useMobileFluid: true,
    })
  );

  const custHybridHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet, {
      activePlan: 1,
      currentCard: subSummary.currentCard,
      currentCardTier: subSummary.currentCardTier,
      embeddedInViewer: true,
      generalHeaderTitle: '혼합 제안서',
      generalHiPreed: genHiPreed,
      generalSummary: genSummary,
      hasBothPlans: false,
      hideInlineSafetyBox: false,
      hiPlusSummary: subSummary.hiSummary,
      hybridCombinedNetTotal: combinedNet,
      hybridTotalDiscountAndSupport: combinedDiscount,
      simState: hybridState,
      storeName: '롯데하이마트',
      subCardBenefitLabel: getSubCardBenefitLabel(subSummary.currentCard),
      subHeaderTitle: '혼합 제안서',
      subSummary,
    })
  );

  for (const [label, html] of [
    ['직원 혼합 제안서', staffHybridHtml],
    ['고객 공유 혼합 견적서', custHybridHtml],
  ] as const) {
    const subDetailIdx = html.indexOf('② 구독구매 상세 내역');
    const bottomHybridIdx = html.indexOf('data-testid="hybrid-bottom-net-summary"');
    const preedExplainIdx = html.indexOf('[위 지원금 적용 조건] Hi구독플러스 별도 납입');
    assert.ok(subDetailIdx > 0, `${label}: ② 구독구매 상세 내역이 렌더링되어야 함`);
    assert.ok(preedExplainIdx > 0, `${label}: Hi구독플러스(상조) 별도 납입·환급 조건 박스가 렌더링되어야 함`);
    assert.ok(
      bottomHybridIdx > subDetailIdx,
      `${label}: 하단 통합 최종 혜택 합계(최종 혜택가)가 ①·② 상세 산출 내역 아래에 위치해야 함`
    );
    assert.ok(
      bottomHybridIdx < preedExplainIdx,
      `${label}: 하단 통합 최종 혜택 합계(최종 혜택가)가 상조 설명(Hi구독플러스 별도 납입·만기 100% 환급) 바로 위쪽에 위치해야 함`
    );

    const bottomSlice = html.slice(bottomHybridIdx, preedExplainIdx);
    assert.ok(
      bottomSlice.includes('통합 최종 혜택 합계 (최종 혜택가)'),
      `${label}: 상조 설명 위쪽에 통합 최종 혜택가 타이틀 노출`
    );
    assert.ok(
      bottomSlice.includes(`${combinedNet.toLocaleString()}원`),
      `${label}: 상단과 동일한 통합 최종 혜택가(${combinedNet.toLocaleString()}원) 노출`
    );
  }
});

test('3. PWA v149+ 버전 3종 동기화 및 quote-view(v76+) 공유 컴포넌트 1:1 바이트 일치 검증', () => {
  const root = process.cwd();
  const mainTsx = fs.readFileSync(path.join(root, 'src/main.tsx'), 'utf8');
  const swJs = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
  const modMap = fs.readFileSync(path.join(root, 'MODIFICATION_MAP.md'), 'utf8');

  const verMatch = mainTsx.match(/APP_BUILD_VERSION = 'v(\d+)'/);
  assert.ok(verMatch, 'APP_BUILD_VERSION 상수가 존재해야 함');
  const verNum = Number(verMatch[1]);
  assert.ok(verNum >= 149, `APP_BUILD_VERSION(v${verNum})은 v149 이상이어야 함`);
  assert.ok(mainTsx.includes(`./sw.js?v=${verNum}`));
  assert.ok(swJs.includes(`'himart-shell-v${verNum}'`));
  assert.ok(swJs.includes(`'himart-data-v${verNum}'`));
  assert.ok(modMap.includes('**v149 + quote-view v76**'));

  const qvRoot = path.resolve(root, '../quote-view');
  if (fs.existsSync(qvRoot)) {
    for (const rel of [
      'src/components/ProposalComplianceBlocks.tsx',
      'src/components/CustomerProposalSheet.tsx',
      'src/components/HybridProposalSection.tsx',
    ]) {
      assert.equal(
        fs.readFileSync(path.join(root, rel), 'utf8'),
        fs.readFileSync(path.join(qvRoot, rel), 'utf8'),
        `${rel} 1:1 바이트 일치 필수`
      );
    }
  }
});
