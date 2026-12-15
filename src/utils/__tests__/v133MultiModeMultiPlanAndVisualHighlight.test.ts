import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  addEmptyGeneralPlanInState,
  createInitialState,
  duplicateActiveGeneralPlanInState,
  extractGeneralPlanData,
  getActiveCompareModes,
  getModePlanSummaries,
  getPlanVisualTheme,
  MAX_QUOTE_PLANS,
  ProposalState,
  resolveModePlansFromState,
  switchQuoteModeInState,
  syncActivePlanIntoGeneralPlans,
} from '../../types/proposal';
import {
  decodeSharedQuoteToken,
  encodeCompactQuoteToken,
  loadConsultantProfile,
  packCompactQuoteV2,
  SharedQuotePayload,
} from '../shareQuoteCodec';
import { maskProposalStateModels } from '../modelMasker';
import { composeCustomerShareMessages } from '../../components/ShareQuoteLinkModal';
import { CustomerShareQuoteView } from '../../components/CustomerShareQuoteView';

const QV_ROOT = path.resolve(process.cwd(), '../quote-view');

async function loadQuoteViewModulesIfAvailable(): Promise<{
  decoder: any;
  CustomerViewerRoot: React.ComponentType<{ payload: any }>;
} | null> {
  if (!fs.existsSync(QV_ROOT)) return null;
  const decoderModPath = path.join(QV_ROOT, 'src/utils/viewerQuoteDecoder.ts');
  const rootModPath = path.join(QV_ROOT, 'src/components/CustomerViewerRoot.tsx');
  const decoder = await import(decoderModPath);
  const rootMod = await import(rootModPath);
  return {
    decoder,
    CustomerViewerRoot: rootMod.CustomerShareQuoteView,
  };
}

test('1) 동일 구매방식(일반·구독·혼합) 1안 ~ 6안(복제 2안 포함) V2 URL 코덱 및 전용 뷰어(quote-view) 100% 무손실 복원 검증', async () => {
  assert.equal(MAX_QUOTE_PLANS, 6);
  const qv = await loadQuoteViewModulesIfAvailable();

  // 1안 생성 후 복제만으로 2안 만든 상태(데이터 100% 동일 시에도 절대 탈락하지 않아야 함)
  let dupTwoState = createInitialState('general');
  dupTwoState = syncActivePlanIntoGeneralPlans({
    ...dupTwoState,
    generalItems: [
      {
        id: 'g-1',
        category: 'QLED TV',
        modelName: 'KQ85QD70AFXKR',
        quantity: 1,
        unitPrice: 3_400_000,
      },
    ],
    instantDiscount: 200_000,
  });
  dupTwoState = duplicateActiveGeneralPlanInState(dupTwoState);
  assert.equal(resolveModePlansFromState(dupTwoState, 'general').length, 2);

  const dupPayload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-15',
    customerName: '박복제',
    consultant: loadConsultantProfile(),
    state: dupTwoState,
  };
  const dupPacked = packCompactQuoteV2(dupPayload);
  const dupDecodedMain = await decodeSharedQuoteToken(
    await encodeCompactQuoteToken(dupPayload)
  );
  assert.ok(dupDecodedMain);
  assert.equal(dupDecodedMain.state.generalPlans?.length, 2, '복제 직후 2안도 누락 없이 보존되어야 함');
  if (qv) {
    const dupDecodedQv = qv.decoder.unpackCompactQuoteV2(dupPacked);
    assert.ok(dupDecodedQv);
    assert.equal(dupDecodedQv.state.generalPlans?.length, 2, 'quote-view에서도 복제 2안이 보존되어야 함');
  }

  // 일반구매 1안 ~ 6안 풀세트 생성 및 4·5·6안 무손실 왕복 검증
  let sixPlanState = createInitialState('general');
  sixPlanState = syncActivePlanIntoGeneralPlans({
    ...sixPlanState,
    generalItems: [
      {
        id: 'p1-i1',
        category: '냉장고',
        modelName: 'RF85C9011AP',
        quantity: 1,
        unitPrice: 2_500_000,
      },
    ],
    instantDiscount: 100_000,
  });

  for (let pNum = 2; pNum <= 6; pNum += 1) {
    sixPlanState = addEmptyGeneralPlanInState(sixPlanState);
    sixPlanState = syncActivePlanIntoGeneralPlans({
      ...sixPlanState,
      generalItems: [
        {
          id: `p${pNum}-i1`,
          category: `${pNum}안 맞춤가전`,
          modelName: `MDL${pNum}000XKR`,
          quantity: 1,
          unitPrice: 2_000_000 + pNum * 350_000,
        },
      ],
      instantDiscount: pNum * 50_000,
    });
  }

  assert.equal(resolveModePlansFromState(sixPlanState, 'general').length, 6);

  const sixPayload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-15',
    customerName: '육안검증',
    consultant: loadConsultantProfile(),
    state: sixPlanState,
  };

  const sixToken = await encodeCompactQuoteToken(sixPayload);
  const decodedMain = await decodeSharedQuoteToken(sixToken);
  assert.ok(decodedMain);

  const targetsToVerify: SharedQuotePayload[] = [decodedMain];
  if (qv) {
    const decodedQv = await qv.decoder.decodeSharedQuoteToken(sixToken);
    assert.ok(decodedQv);
    targetsToVerify.push(decodedQv);
  }

  for (const dec of targetsToVerify) {
    const plans = dec.state.generalPlans!;
    assert.equal(plans.length, 6, '일반 1~6안 전체가 1개도 빠짐없이 복원되어야 함');
    assert.equal(dec.state.activeGeneralPlan, 1, '고객 초기 진입은 1안부터 시작');
    for (let pNum = 1; pNum <= 6; pNum += 1) {
      const p = plans[pNum - 1];
      if (pNum === 1) {
        assert.equal(p.generalItems[0].unitPrice, 2_500_000);
      } else {
        assert.equal(p.generalItems[0].category, `${pNum}안 맞춤가전`);
        assert.equal(p.generalItems[0].unitPrice, 2_000_000 + pNum * 350_000);
        assert.equal(p.instantDiscount, pNum * 50_000);
      }
    }
  }

  const htmlList = [
    renderToStaticMarkup(
      React.createElement(CustomerShareQuoteView, { payload: decodedMain })
    ),
  ];
  if (qv && targetsToVerify[1]) {
    htmlList.push(
      renderToStaticMarkup(
        React.createElement(qv.CustomerViewerRoot, { payload: targetsToVerify[1] })
      )
    );
  }

  for (const html of htmlList) {
    for (let pNum = 1; pNum <= 6; pNum += 1) {
      assert.ok(html.includes(`data-testid="customer-plan-card-${pNum}"`), `${pNum}안 카드가 렌더링되어야 함`);
      assert.ok(html.includes(`제안 ${pNum}안`), `제안 ${pNum}안 배지가 노출되어야 함`);
      const th = getPlanVisualTheme(pNum);
      assert.ok(
        html.toLowerCase().includes(th.accentHex.toLowerCase()),
        `${pNum}안 고유 컬러(${th.accentHex})가 반영되어야 함`
      );
    }
  }
});

test('2) [핵심 버그 재현 해결] 일반구매 1안·2안 + 혼합구매 1안 동시 발송 시 일반 1·2안이 모두 보존되고 뷰어에 동시 노출된다', async () => {
  const qv = await loadQuoteViewModulesIfAvailable();
  const genBase = createInitialState('general');
  const genPlan1 = extractGeneralPlanData({
    ...genBase,
    generalItems: [
      {
        id: 'g1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_200_000,
      },
    ],
    generalCardType: '롯데 제휴카드',
    instantDiscount: 150_000,
  });
  const genPlan2 = extractGeneralPlanData({
    ...genBase,
    generalItems: [
      {
        id: 'g2',
        category: '냉장고+김치냉장고 세트',
        modelName: 'RQ48C9422AP',
        quantity: 1,
        unitPrice: 4_900_000,
      },
    ],
    generalCardType: '삼성 제휴카드',
    instantDiscount: 350_000,
  });

  const hybBase = createInitialState('hybrid');
  const hybPlan1 = extractGeneralPlanData({
    ...hybBase,
    generalItems: [
      {
        id: 'hg1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_200_000,
      },
    ],
    items: [
      {
        id: 'hs1',
        category: '정수기',
        modelName: 'CHP-7211N',
        monthlyFee: 28_900,
        period: 60,
        careService: '전문케어',
      },
    ],
  });

  const staffStateOnHybrid: ProposalState = {
    ...hybBase,
    ...hybPlan1,
    quoteMode: 'hybrid',
    compareModes: ['general', 'hybrid'],
    activeGeneralPlan: 1,
    generalPlans: [hybPlan1],
    generalPlan1: hybPlan1,
    modeConfigs: {
      general: genPlan2,
      hybrid: hybPlan1,
    },
    modePlans: {
      general: [genPlan1, genPlan2],
      hybrid: [hybPlan1],
    },
    modeActivePlans: {
      general: 2,
      hybrid: 1,
    },
  };

  assert.deepEqual(getActiveCompareModes(staffStateOnHybrid), ['general', 'hybrid']);

  const switchedToGen = switchQuoteModeInState(staffStateOnHybrid, 'general');
  assert.equal(switchedToGen.generalPlans?.length, 2);
  assert.deepEqual(getActiveCompareModes(switchedToGen), ['general', 'hybrid']);
  const switchedBackHyb = switchQuoteModeInState(switchedToGen, 'hybrid');
  assert.equal(resolveModePlansFromState(switchedBackHyb, 'general').length, 2);

  const sharePayload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-15',
    customerName: '이혼합',
    consultant: loadConsultantProfile(),
    state: switchedToGen,
  };

  const token = await encodeCompactQuoteToken(sharePayload);
  const decMain = await decodeSharedQuoteToken(token);
  assert.ok(decMain);

  const decodedList: SharedQuotePayload[] = [decMain];
  if (qv) {
    const decQv = await qv.decoder.decodeSharedQuoteToken(token);
    assert.ok(decQv);
    decodedList.push(decQv);
  }

  for (const dec of decodedList) {
    assert.deepEqual(getActiveCompareModes(dec.state), ['general', 'hybrid']);
    const genPlans = resolveModePlansFromState(dec.state, 'general');
    const hybPlans = resolveModePlansFromState(dec.state, 'hybrid');
    assert.equal(genPlans.length, 2, '일반구매 1안·2안 2개가 모두 살아있어야 함');
    assert.equal(genPlans[0].generalItems[0].unitPrice, 3_200_000);
    assert.equal(genPlans[1].generalItems[0].unitPrice, 4_900_000);
    assert.equal(hybPlans.length, 1, '혼합구매 1안도 살아있어야 함');
    assert.equal(hybPlans[0].items[0].monthlyFee, 28_900);
  }

  const htmlList = [
    renderToStaticMarkup(
      React.createElement(CustomerShareQuoteView, { payload: decMain })
    ),
  ];
  if (qv && decodedList[1]) {
    htmlList.push(
      renderToStaticMarkup(
        React.createElement(qv.CustomerViewerRoot, { payload: decodedList[1] })
      )
    );
  }

  for (const html of htmlList) {
    assert.ok(html.includes('구매 방식별 견적 비교 (2종)'), '복수 구매방식 비교 배너 노출');
    assert.ok(html.includes('일반구매 설계'), '일반구매 탭 노출');
    assert.ok(html.includes('일반 + 구독 혼합'), '혼합구매 탭 노출');
    assert.ok(html.includes('data-testid="customer-multi-plan-switcher"'), '다중 안 선택 카드 영역 동시 노출');
    assert.ok(html.includes('data-testid="customer-plan-card-1"'), '일반 1안 카드 노출');
    assert.ok(html.includes('data-testid="customer-plan-card-2"'), '일반 2안 카드 노출');
    assert.ok(html.toLowerCase().includes('#1d4ed8'), '1안 블루 컬러 노출');
    assert.ok(html.toLowerCase().includes('#059669'), '2안 그린 컬러 노출');
    assert.ok(html.includes('현재 열람중'), '현재 열람중 배지 노출');
    assert.ok(html.includes('눌러서 보기'), '미선택 안 클릭 유도 표시 노출');
  }
});

test('3) 일반 2개 안 + 구독 2개 안 + 혼합 2개 안 3종 통합 공유 · 모델가림 마스킹 · 카톡 요약 문구 전수 검증', async () => {
  const qv = await loadQuoteViewModulesIfAvailable();
  const gBase = createInitialState('general');
  const g1 = extractGeneralPlanData({
    ...gBase,
    generalItems: [{ id: 'g1', category: 'TV', modelName: 'KQ75QD60AFXKR', quantity: 1, unitPrice: 2_400_000 }],
  });
  const g2 = extractGeneralPlanData({
    ...gBase,
    generalItems: [{ id: 'g2', category: 'OLED TV', modelName: 'OLED77B4NNA', quantity: 1, unitPrice: 3_900_000 }],
  });

  const sBase = createInitialState('subscription');
  const s1 = extractGeneralPlanData({
    ...sBase,
    items: [{ id: 's1', category: '워시타워', modelName: 'WL21EGZ', monthlyFee: 68_000, period: 60, careService: '전문케어' }],
  });
  const s2 = extractGeneralPlanData({
    ...sBase,
    items: [{ id: 's2', category: '워시콤보', modelName: 'FH25EAE', monthlyFee: 89_000, period: 60, careService: '전문케어' }],
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
  });

  const hBase = createInitialState('hybrid');
  const h1 = extractGeneralPlanData({
    ...hBase,
    generalItems: [{ id: 'hg1', category: 'TV', modelName: 'KQ75QD60AFXKR', quantity: 1, unitPrice: 2_400_000 }],
    items: [{ id: 'hs1', category: '워시타워', modelName: 'WL21EGZ', monthlyFee: 68_000, period: 60, careService: '전문케어' }],
  });
  const h2 = extractGeneralPlanData({
    ...hBase,
    generalItems: [{ id: 'hg2', category: 'OLED TV', modelName: 'OLED77B4NNA', quantity: 1, unitPrice: 3_900_000 }],
    items: [{ id: 'hs2', category: '워시콤보', modelName: 'FH25EAE', monthlyFee: 89_000, period: 60, careService: '전문케어' }],
  });

  const fullMultiState: ProposalState = {
    ...gBase,
    ...g1,
    quoteMode: 'general',
    compareModes: ['general', 'subscription', 'hybrid'],
    activeGeneralPlan: 1,
    generalPlans: [g1, g2],
    generalPlan1: g1,
    generalPlan2: g2,
    modeConfigs: { general: g1, subscription: s1, hybrid: h1 },
    modePlans: {
      general: [g1, g2],
      subscription: [s1, s2],
      hybrid: [h1, h2],
    },
  };

  const masked = maskProposalStateModels(fullMultiState);
  assert.ok(masked.modePlans?.general?.[1]?.generalItems[0].modelName.startsWith('OLE'));
  assert.ok(masked.modePlans?.general?.[1]?.generalItems[0].modelName.includes('***'));
  assert.ok(masked.modePlans?.subscription?.[1]?.items[0].modelName.startsWith('FH2'));
  assert.ok(masked.modePlans?.subscription?.[1]?.items[0].modelName.includes('***'));
  assert.ok(masked.modePlans?.hybrid?.[1]?.items[0].modelName.includes('***'));

  const msg = composeCustomerShareMessages({
    profile: loadConsultantProfile(),
    customerName: '최통합',
    effectiveShareState: masked,
    activeCompareList: ['general', 'subscription'],
    activeUrl: 'https://himart-gj.github.io/quote-view/?s=test',
  });
  assert.ok(msg.kakao.includes('[일반구매 1안]'));
  assert.ok(msg.kakao.includes('[일반구매 2안]'));
  assert.ok(msg.kakao.includes('[구독구매 1안]'));
  assert.ok(msg.kakao.includes('[구독구매 2안]'));

  const token = await encodeCompactQuoteToken({
    v: 1,
    createdAt: '2026-12-15',
    customerName: '최통합',
    consultant: loadConsultantProfile(),
    state: masked,
  });

  const mainDecoded = await decodeSharedQuoteToken(token);
  assert.ok(mainDecoded);
  const targets = [mainDecoded];
  if (qv) {
    const qvDecoded = await qv.decoder.decodeSharedQuoteToken(token);
    assert.ok(qvDecoded);
    targets.push(qvDecoded);
  }

  for (const dec of targets) {
    assert.equal(getModePlanSummaries(dec.state, 'general').length, 2);
    assert.equal(getModePlanSummaries(dec.state, 'subscription').length, 2);
    assert.equal(getModePlanSummaries(dec.state, 'hybrid').length, 2);

    const switchedSub = switchQuoteModeInState(dec.state, 'subscription');
    assert.equal(switchedSub.generalPlans?.length, 2);
    assert.equal(switchedSub.generalPlans?.[1]?.hiPlusCounts.hi72, 2);

    const switchedHyb = switchQuoteModeInState(switchedSub, 'hybrid');
    assert.equal(switchedHyb.generalPlans?.length, 2);
    assert.equal(switchedHyb.generalPlans?.[1]?.generalItems[0].unitPrice, 3_900_000);
  }
});
