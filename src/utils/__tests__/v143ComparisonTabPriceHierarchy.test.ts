import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  createInitialState,
  extractGeneralPlanData,
  ProposalState,
} from '../../types/proposal';
import {
  loadConsultantProfile,
  SharedQuotePayload,
} from '../shareQuoteCodec';
import { MultiModeTabSwitcherBanner } from '../../components/MultiModeComparisonSection';
import { CustomerShareQuoteView } from '../../components/CustomerShareQuoteView';

const QV_ROOT = path.resolve(process.cwd(), '../quote-view');

test('1. [복수 구매방식 비교 탭] 일반 · 구독 · 혼합 3종 비교 시 모든 카드 상단 메인 금액은 최종 체감·혜택 총액(레드 강조)이고 하단 보조 글씨는 월 요금 / 일시불+월 요금으로 표시된다', () => {
  const genBase = createInitialState('general');
  const genPlan = extractGeneralPlanData({
    ...genBase,
    generalItems: [
      {
        id: 'g1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_500_000,
      },
      {
        id: 'g2',
        category: '세탁건조기',
        modelName: 'WD25DB8995BZ',
        quantity: 1,
        unitPrice: 3_800_000,
      },
    ],
    instantDiscount: 500_000,
    autoTierCashback: false,
    manualTierCashback: 300_000,
  });
  // 일반: 기준 7,300,000 - 즉시 500,000 = 실결제 6,800,000 - 캐시백 300,000 = 최종 6,500,000원

  const subBase = createInitialState('subscription');
  const subPlan = extractGeneralPlanData({
    ...subBase,
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 65_000,
        period: 60,
        careService: '전문케어',
      },
      {
        id: 's2',
        category: '세탁건조기',
        modelName: 'WD25DB8995BZ',
        monthlyFee: 70_000,
        period: 60,
        careService: '전문케어',
      },
    ],
    selectedCardId: 'woori',
    selectedCardTierId: 'woori-30', // -18,000원/월
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 }, // 60개월 기준 12,000 * 2 = -24,000원/월
  });
  // 구독: 원 월 135,000 - 카드 18,000 - 프리드 24,000 = 월 체감 93,000원 -> 60개월 최종 총액 5,580,000원

  const hybBase = createInitialState('hybrid');
  const hybPlan = extractGeneralPlanData({
    ...hybBase,
    generalItems: [
      {
        id: 'hg1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_500_000,
      },
    ],
    instantDiscount: 300_000,
    autoTierCashback: false,
    manualTierCashback: 100_000, // 일반 일시불 최종 3,100,000원
    items: [
      {
        id: 'hs1',
        category: '세탁건조기',
        modelName: 'WD25DB8995BZ',
        monthlyFee: 70_000,
        period: 60,
        careService: '전문케어',
      },
    ],
    selectedCardId: 'woori',
    selectedCardTierId: 'woori-30', // -18,000원
    hiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 }, // -12,000원 -> 구독 월 체감 40,000원, 60개월 총 2,400,000원
  });
  // 혼합: 일반 3,100,000 + 구독 2,400,000 = 최종 체감가 5,500,000원 / 하단: 일시불 3,100,000원 + 구독 월 40,000원

  const multiState: ProposalState = {
    ...genBase,
    ...genPlan,
    quoteMode: 'general',
    compareModes: ['general', 'subscription', 'hybrid'],
    activeGeneralPlan: 1,
    generalPlans: [genPlan],
    generalPlan1: genPlan,
    modeConfigs: {
      general: genPlan,
      subscription: subPlan,
      hybrid: hybPlan,
    },
    modePlans: {
      general: [genPlan],
      subscription: [subPlan],
      hybrid: [hybPlan],
    },
  };

  // 직원 제안서 상단 배너 SSR 검증
  const bannerHtml = renderToStaticMarkup(
    React.createElement(MultiModeTabSwitcherBanner, {
      state: multiState,
      onSelectMode: () => {},
    })
  );

  // 1) 일반구매 카드: 상단 6,500,000원 / 하단 실결제 6,800,000원
  assert.ok(
    bannerHtml.includes('6,500,000원'),
    '일반구매 상단 최종 혜택가 6,500,000원이 노출되어야 함'
  );
  // 2) 구독구매 카드: 상단 메인(data-testid="mode-tab-main-subscription")에 총액 5,580,000원(레드 강조)이 먼저 오고, 하단 보조(data-testid="mode-tab-sub-subscription")에 월 93,000원이 일반 색상으로 노출되어야 함
  const subMainMatch = bannerHtml.match(
    /data-testid="mode-tab-main-subscription"[^>]*>([\s\S]*?)<\/div>/
  );
  const subSubMatch = bannerHtml.match(
    /data-testid="mode-tab-sub-subscription"[^>]*>([\s\S]*?)<\/div>/
  );
  assert.ok(subMainMatch, '구독구매 상단 메인 가격 요소가 존재해야 함');
  assert.ok(subSubMatch, '구독구매 하단 보조 가격 요소가 존재해야 함');
  assert.ok(
    subMainMatch[1].includes('5,580,000원'),
    `구독구매 상단 메인 금액에 최종 총액 5,580,000원이 크게 표시되어야 함 (실제: ${subMainMatch[1]})`
  );
  assert.ok(
    subMainMatch[0].includes('#E60012'),
    '구독구매 상단 메인 금액은 레드(#E60012) 계열로 강조되어야 함'
  );
  assert.ok(
    subSubMatch[1].includes('월 93,000원'),
    `구독구매 하단 보조 줄에 월 93,000원이 일반 글씨로 표시되어야 함 (실제: ${subSubMatch[1]})`
  );

  // 3) 혼합구매 카드: 상단 메인(data-testid="mode-tab-main-hybrid")에 최종 합산 체감가 5,500,000원(레드 강조), 하단 보조(data-testid="mode-tab-sub-hybrid")에 일반 일시불 3,100,000원 + 구독 월 40,000원이 표시되어야 함
  const hybMainMatch = bannerHtml.match(
    /data-testid="mode-tab-main-hybrid"[^>]*>([\s\S]*?)<\/div>/
  );
  const hybSubMatch = bannerHtml.match(
    /data-testid="mode-tab-sub-hybrid"[^>]*>([\s\S]*?)<\/div>/
  );
  assert.ok(hybMainMatch, '혼합구매 상단 메인 가격 요소가 존재해야 함');
  assert.ok(hybSubMatch, '혼합구매 하단 보조 가격 요소가 존재해야 함');
  assert.ok(
    hybMainMatch[1].includes('5,500,000원'),
    `혼합구매 상단 메인 금액에 최종 체감가 5,500,000원이 크게 표시되어야 함 (실제: ${hybMainMatch[1]})`
  );
  assert.ok(
    hybMainMatch[0].includes('#E60012'),
    '혼합구매 상단 메인 금액도 레드(#E60012)로 강조되어야 함'
  );
  assert.ok(
    hybSubMatch[1].includes('3,100,000원') &&
      hybSubMatch[1].includes('월 40,000원'),
    `혼합구매 하단 보조 줄에 일반 일시불 3,100,000원과 구독 월 40,000원이 함께 표시되어야 함 (실제: ${hybSubMatch[1]})`
  );

  // 4) 현재 활성 카드(general)의 메인 가격 역시 흰색에 묻히지 않고 레드 강조가 유지되어야 함
  const genMainMatch = bannerHtml.match(
    /data-testid="mode-tab-main-general"[^>]*>([\s\S]*?)<\/div>/
  );
  assert.ok(genMainMatch, '일반구매 상단 메인 가격 요소가 존재해야 함');
  assert.ok(
    genMainMatch[0].includes('#E60012') || genMainMatch[0].includes('#FF6B77'),
    '선택된 탭에서도 상단 최종 금액이 레드 컬러로 일관되게 강조되어야 함'
  );
});

test('2. [고객 공유 견적서 & 다중 설계안 카드 & quote-view 1:1 동기화] 구독·혼합 다중 안(1안·2안) 카드와 quote-view 뷰어에서도 상단 최종 총액(레드) + 하단 월 요금 위계가 동일하게 적용된다', async () => {
  const subBase = createInitialState('subscription');
  const s1 = extractGeneralPlanData({
    ...subBase,
    items: [
      {
        id: 's1',
        category: '워시타워',
        modelName: 'WL21EGZ',
        monthlyFee: 68_000,
        period: 60,
        careService: '전문케어',
      },
    ], // 월 68,000 -> 총 4,080,000원
  });
  const s2 = extractGeneralPlanData({
    ...subBase,
    items: [
      {
        id: 's2',
        category: '워시타워',
        modelName: 'WL21EGZ',
        monthlyFee: 68_000,
        period: 60,
        careService: '전문케어',
      },
    ],
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 }, // -24,000 -> 월 44,000 -> 총 2,640,000원
  });

  const hBase = createInitialState('hybrid');
  const h1 = extractGeneralPlanData({
    ...hBase,
    generalItems: [
      {
        id: 'hg1',
        category: 'OLED TV',
        modelName: 'OLED77B4NNA',
        quantity: 1,
        unitPrice: 3_900_000,
      },
    ],
    instantDiscount: 400_000,
    autoTierCashback: false,
    manualTierCashback: 0, // 일시불 3,500,000원
    items: [
      {
        id: 'hs1',
        category: '정수기',
        modelName: 'WD523ACB',
        monthlyFee: 32_000,
        period: 60,
        careService: '전문케어',
      },
    ], // 월 32,000 -> 60개월 1,920,000원 -> 통합 최종 체감가 5,420,000원
  });
  const h2 = extractGeneralPlanData({
    ...hBase,
    ...h1,
    hiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 }, // -12,000 -> 월 20,000 -> 구독 총 1,200,000원 -> 통합 4,700,000원
  });

  const subPayload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-22',
    customerName: '김비교',
    consultant: loadConsultantProfile(),
    state: {
      ...subBase,
      ...s1,
      quoteMode: 'subscription',
      compareModes: ['subscription', 'hybrid'],
      activeGeneralPlan: 1,
      generalPlans: [s1, s2],
      generalPlan1: s1,
      generalPlan2: s2,
      modeConfigs: { subscription: s1, hybrid: h1 },
      modePlans: {
        subscription: [s1, s2],
        hybrid: [h1, h2],
      },
    },
  };

  const mainSubHtml = renderToStaticMarkup(
    React.createElement(CustomerShareQuoteView, { payload: subPayload })
  );

  // 구독 2안 카드(customer-plan-card-2): 상단 2,640,000원(레드), 하단 월 44,000원(일반 글씨)
  const plan2CardMatch = mainSubHtml.match(
    /data-testid="customer-plan-card-2"[\s\S]*?<\/button>/
  );
  assert.ok(plan2CardMatch, '구독 2안 카드가 렌더링되어야 함');
  const idxTotal = plan2CardMatch[0].indexOf('2,640,000원');
  const idxMonthly = plan2CardMatch[0].indexOf('월 44,000원');
  assert.ok(idxTotal > -1, '구독 2안 카드에 최종 총액 2,640,000원이 표시되어야 함');
  assert.ok(idxMonthly > -1, '구독 2안 카드에 월 44,000원이 표시되어야 함');
  assert.ok(
    idxTotal < idxMonthly,
    '구독 다중 안 카드에서도 최종 총액이 상단에 먼저 나오고 월 요금이 그 아래에 나와야 함'
  );

  // 혼합 다중 안 모드 확인
  const hybPayload: SharedQuotePayload = {
    ...subPayload,
    state: {
      ...hBase,
      ...h1,
      quoteMode: 'hybrid',
      compareModes: ['subscription', 'hybrid'],
      activeGeneralPlan: 1,
      generalPlans: [h1, h2],
      generalPlan1: h1,
      generalPlan2: h2,
      modeConfigs: { subscription: s1, hybrid: h1 },
      modePlans: {
        subscription: [s1, s2],
        hybrid: [h1, h2],
      },
    },
  };

  const mainHybHtml = renderToStaticMarkup(
    React.createElement(CustomerShareQuoteView, { payload: hybPayload })
  );
  const hybCard1Match = mainHybHtml.match(
    /data-testid="customer-plan-card-1"[\s\S]*?<\/button>/
  );
  assert.ok(hybCard1Match, '혼합 1안 카드가 렌더링되어야 함');
  const idxHybTotal = hybCard1Match[0].indexOf('5,420,000원');
  const idxHybSub = hybCard1Match[0].indexOf('3,500,000원');
  const idxHybMonthly = hybCard1Match[0].indexOf('월 32,000원');
  assert.ok(idxHybTotal > -1, '혼합 1안 카드 상단에 최종 체감가 5,420,000원이 표시되어야 함');
  assert.ok(
    idxHybSub > -1 && idxHybMonthly > -1,
    '혼합 1안 카드 하단에 일시불 3,500,000원과 구독 월 32,000원이 함께 표시되어야 함'
  );
  assert.ok(
    idxHybTotal < idxHybSub && idxHybTotal < idxHybMonthly,
    '혼합 다중 안 카드에서도 최종 체감가 총액이 위에, 일시불+구독 월 요금이 아래에 배치되어야 함'
  );

  // quote-view 저장소 동기화 검증
  if (fs.existsSync(QV_ROOT)) {
    const qvMod = await import(
      path.join(QV_ROOT, 'src/components/CustomerViewerRoot.tsx')
    );
    const qvHtml = renderToStaticMarkup(
      React.createElement(qvMod.CustomerShareQuoteView, { payload: hybPayload })
    );
    assert.ok(
      qvHtml.includes('data-testid="mode-tab-main-subscription"') &&
        qvHtml.includes('data-testid="mode-tab-main-hybrid"'),
      'quote-view 상단 방식 비교 탭에도 동일한 가격 위계가 적용되어야 함'
    );
    assert.ok(
      qvHtml.includes('5,420,000원') && qvHtml.includes('월 32,000원'),
      'quote-view에서도 최종 체감가 상단 + 일시불·구독 월 요금 하단 위계가 일치해야 함'
    );
  }
});
