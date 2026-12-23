import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createInitialState,
  extractGeneralPlanData,
  ProposalState,
} from '../../types/proposal';
import { maskProposalStateModels } from '../modelMasker';
import {
  decodeSharedQuoteToken,
  encodeCompactQuoteToken,
  loadConsultantProfile,
  SharedQuotePayload,
} from '../shareQuoteCodec';
import {
  calculateOnlinePriceComparison,
  enrichProposalStateProductCatalog,
  inferApplianceVisualKind,
  inferProductSpecsFromModelAndCategory,
} from '../productCatalogEnricher';
import {
  ProposalGeneralItemsPopupCard,
  ProposalSubscriptionItemsPopupCard,
} from '../../components/ProposalItemsPopupModal';

const QV_ROOT = path.resolve(process.cwd(), '../quote-view');

test('1. [모델명 마스킹 시 이미지·핵심 스펙 보존] 앞 3글자 외 *** 마스킹을 적용해도 제품 시각 카테고리·실사 이미지 URL·핵심 스펙 배지는 100% 보존된다', () => {
  const base = createInitialState('hybrid');
  const plan = extractGeneralPlanData({
    ...base,
    showOnlinePriceComparison: true,
    generalItems: [
      {
        id: 'g1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_450_000,
        onlineLowestPrice: 3_290_000,
        imageUrl: 'https://images.samsung.com/is/image/samsung/rf85db9581apw.png',
        keySpecs: ['875L 대용량', '에너지 1등급', '오토오픈도어'],
      },
      {
        id: 'g2',
        category: '세탁건조기',
        modelName: 'WD25DB8995BZ',
        quantity: 1,
        unitPrice: 3_850_000,
        onlineLowestPrice: 3_720_000,
      },
    ],
    items: [
      {
        id: 's1',
        category: '식기세척기',
        modelName: 'DW60BB837UAP',
        monthlyFee: 38_000,
        period: 60,
        careService: '방문케어',
        onlineLowestPrice: 1_590_000,
        keySpecs: ['14인용 빌트인', '열풍건조', '100℃ 트루스팀'],
      },
    ],
  });

  const enrichedState: ProposalState = enrichProposalStateProductCatalog({
    ...base,
    ...plan,
    quoteMode: 'hybrid',
    generalPlans: [plan],
    generalPlan1: plan,
  });

  const masked = maskProposalStateModels(enrichedState);
  const g1 = masked.generalItems[0];
  const g2 = masked.generalItems[1];
  const s1 = masked.items[0];

  // 모델코드는 앞 3글자 외 *** 마스킹됨
  assert.match(g1.modelName, /^RF8\*+$/);
  assert.match(g2.modelName, /^WD2\*+$/);
  assert.match(s1.modelName, /^DW6\*+$/);

  // 그러나 이미지 URL, 시각 아키타입, 핵심 스펙, 인터넷 최저가는 손실 없이 그대로 유지됨
  assert.equal(
    g1.imageUrl,
    'https://images.samsung.com/is/image/samsung/rf85db9581apw.png'
  );
  assert.deepEqual(g1.keySpecs, ['875L 대용량', '에너지 1등급', '오토오픈도어']);
  assert.equal(g1.visualKind, 'refrigerator');
  assert.equal(g1.onlineLowestPrice, 3_290_000);

  // 사전 스펙을 직접 안 넣은 g2도 마스킹 전에 원본 코드 기반으로 자동 추론된 스펙/비주얼 종류가 보존됨
  assert.equal(g2.visualKind, 'washer_dryer');
  assert.ok(Array.isArray(g2.keySpecs) && g2.keySpecs.length >= 2);
  assert.equal(g2.onlineLowestPrice, 3_720_000);

  // 구독 품목 역시 마스킹 후에도 스펙/시각 종류/인터넷 최저가 보존
  assert.equal(s1.visualKind, 'dishwasher');
  assert.deepEqual(s1.keySpecs, ['14인용 빌트인', '열풍건조', '100℃ 트루스팀']);
  assert.equal(s1.onlineLowestPrice, 1_590_000);
});

test('2. [V2 공유 링크 코덱 & quote-view 디코더 호환] 이미지·스펙·온라인 최저가·ON/OFF 토글이 압축 토큰(?s=) 왕복 후에도 무손실 복원된다', async () => {
  const base = createInitialState('general');
  const p1 = extractGeneralPlanData({
    ...base,
    showOnlinePriceComparison: true,
    instantDiscount: 600_000,
    autoTierCashback: false,
    manualTierCashback: 450_000,
    generalItems: [
      {
        id: 'g1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_500_000,
        onlineLowestPrice: 3_320_000,
        imageUrl: 'https://img.danawa.com/prod_img/500000/111/222/img/1234567_1.jpg',
        keySpecs: ['875L 4도어', '에너지 1등급', 'AI 하이브리드 쿨링'],
        visualKind: 'refrigerator',
      },
      {
        id: 'g2',
        category: 'TV',
        modelName: 'OLED77C4KNA',
        quantity: 1,
        unitPrice: 4_800_000,
        onlineLowestPrice: 4_550_000,
        keySpecs: ['77형(195cm) 4K OLED', '알파9 AI 프로세서', '돌비비전·144Hz'],
        visualKind: 'tv',
      },
    ],
  });

  const maskedState = maskProposalStateModels({
    ...base,
    ...p1,
    generalPlans: [p1],
    generalPlan1: p1,
  });

  const payload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-23',
    customerName: '홍길동',
    consultant: loadConsultantProfile(),
    state: maskedState,
  };

  const token = await encodeCompactQuoteToken(payload);
  const decoded = await decodeSharedQuoteToken(token);
  assert.ok(decoded, '통합앱 디코더 복원 성공');

  assert.equal(decoded!.state.showOnlinePriceComparison, true);
  assert.equal(decoded!.state.generalItems[0].onlineLowestPrice, 3_320_000);
  assert.equal(
    decoded!.state.generalItems[0].imageUrl,
    'https://img.danawa.com/prod_img/500000/111/222/img/1234567_1.jpg'
  );
  assert.deepEqual(decoded!.state.generalItems[0].keySpecs, [
    '875L 4도어',
    '에너지 1등급',
    'AI 하이브리드 쿨링',
  ]);
  assert.equal(decoded!.state.generalItems[0].visualKind, 'refrigerator');
  assert.equal(decoded!.state.generalItems[1].onlineLowestPrice, 4_550_000);
  assert.equal(decoded!.state.generalItems[1].visualKind, 'tv');

  // quote-view 미니 뷰어 디코더에서도 100% 동일하게 복원되는지 교차 검증
  const qvDecoderMod = await import(
    path.join(QV_ROOT, 'src/utils/viewerQuoteDecoder.ts')
  );
  const qvDecoded = await qvDecoderMod.decodeSharedQuoteToken(token);
  assert.ok(qvDecoded, 'quote-view 미니 뷰어 디코더 복원 성공');
  assert.equal(qvDecoded.state.showOnlinePriceComparison, true);
  assert.equal(qvDecoded.state.generalItems[0].onlineLowestPrice, 3_320_000);
  assert.deepEqual(qvDecoded.state.generalItems[0].keySpecs, [
    '875L 4도어',
    '에너지 1등급',
    'AI 하이브리드 쿨링',
  ]);
});

test('3. [다품목 온라인 최저가 합산 vs 하이마트 세트 최종 체감가 수리 연산 & ON/OFF 제어] 수량 반영 온라인 합산가와 매장 세트 최종 혜택가 비교 및 차액 산출이 정확하다', () => {
  const base = createInitialState('general');
  const plan = extractGeneralPlanData({
    ...base,
    showOnlinePriceComparison: true,
    instantDiscount: 700_000,
    earnedPoints: 200_000,
    autoTierCashback: false,
    manualTierCashback: 500_000,
    generalItems: [
      {
        id: 'g1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_600_000,
        onlineLowestPrice: 3_350_000,
      },
      {
        id: 'g2',
        category: '시스템에어컨',
        modelName: 'AJ072MB1PBC1',
        quantity: 2,
        unitPrice: 2_200_000, // 2대 = 4,400,000
        onlineLowestPrice: 2_050_000, // 2대 = 4,100,000
      },
    ],
  });
  // 매장 기준가 합계: 3,600,000 + 4,400,000 = 8,000,000
  // 매장 세트 최종 혜택가(rawNet): 8,000,000 - 700,000(즉시) - 200,000(포인트) - 500,000(캐시백) = 6,600,000
  // 온라인 개별 최저가 합산: 3,350,000 + (2,050,000 * 2) = 7,450,000
  // 하이마트 세트 우위 절감액: 7,450,000 - 6,600,000 = +850,000원 유리!

  const genSummary = calculateGeneralPurchaseSummary(plan);
  assert.equal(genSummary.rawNet, 6_600_000);

  const cmp = calculateOnlinePriceComparison({
    items: genSummary.displayItems,
    himartFinalNetTotal: genSummary.rawNet,
    enabled: Boolean(plan.showOnlinePriceComparison),
  });

  assert.equal(cmp.enabled, true);
  assert.equal(cmp.pricedItemCount, 2);
  assert.equal(cmp.totalItemCount, 2);
  assert.equal(cmp.onlineLowestSum, 7_450_000);
  assert.equal(cmp.himartFinalNetTotal, 6_600_000);
  assert.equal(cmp.advantageAmount, 850_000);
  assert.equal(cmp.isHimartAdvantage, true);

  // 직원이 OFF로 끈 경우 고객 화면에 노출되지 않음
  const cmpOff = calculateOnlinePriceComparison({
    items: genSummary.displayItems,
    himartFinalNetTotal: genSummary.rawNet,
    enabled: false,
  });
  assert.equal(cmpOff.shouldDisplay, false);
});

test('4. [팝업 UI 렌더링 및 컴플라이언스] ProposalItemsPopupModal이 초기 열림 옵션에서 제품 썸네일, 핵심 스펙 버튼, 온라인 최저가 합산 비교 박스를 렌더링하고 금지 용어를 포함하지 않는다', () => {
  const items = [
    {
      id: 'g1',
      category: '냉장고',
      modelName: 'RF8********',
      quantity: 1,
      unitPrice: 3_600_000,
      onlineLowestPrice: 3_350_000,
      keySpecs: ['875L 4도어', '에너지 1등급', '오토오픈도어'],
      visualKind: 'refrigerator' as const,
    },
    {
      id: 'g2',
      category: '워시타워',
      modelName: 'WL2****',
      quantity: 1,
      unitPrice: 3_900_000,
      onlineLowestPrice: 3_700_000,
      keySpecs: ['세탁 25kg · 건조 21kg', '에너지 1등급', '트루스팀'],
      visualKind: 'washer_dryer' as const,
    },
  ];

  const htmlOn = renderToStaticMarkup(
    React.createElement(ProposalGeneralItemsPopupCard, {
      items,
      totalSum: 7_500_000,
      finalNetTotal: 6_450_000,
      showOnlinePriceComparison: true,
      defaultOpenForTest: true,
    })
  );

  assert.ok(htmlOn.includes('핵심 스펙'), '핵심 스펙 버튼이 렌더링되어야 함');
  assert.ok(htmlOn.includes('7,050,000원'), '온라인 최저가 합산액(335만+370만=705만원) 표시');
  assert.ok(htmlOn.includes('6,450,000원'), '다품목 세트 최종 체감 합산가 표시');
  assert.ok(htmlOn.includes('600,000원'), '세트 절감 우위 금액(60만원) 표시');
  assert.ok(!htmlOn.includes('정상가'), '금지 가격 용어(정상가) 미사용');
  assert.ok(!htmlOn.includes('기존가'), '금지 가격 용어(기존가) 미사용');

  const subHtmlOn = renderToStaticMarkup(
    React.createElement(ProposalSubscriptionItemsPopupCard, {
      items: [
        {
          id: 's1',
          category: '정수기',
          modelName: 'WD5*******',
          monthlyFee: 29_900,
          period: 60,
          careService: '방문케어',
          onlineLowestPrice: 1_190_000,
          keySpecs: ['냉온정 직수형', '고온살균', '스테인리스 직수관'],
          visualKind: 'water_purifier' as const,
        },
      ],
      fallbackPeriod: 60,
      periodLabel: '60개월 약정',
      totalPrincipal: 1_794_000,
      rawTotalBaseMonthly: 29_900,
      finalNetTotal: 894_000,
      showOnlinePriceComparison: true,
      defaultOpenForTest: true,
    })
  );

  assert.ok(subHtmlOn.includes('핵심 스펙'), '구독 팝업 핵심 스펙 버튼 렌더링');
  assert.ok(subHtmlOn.includes('1,190,000원'), '구독 팝업 온라인 최저가 합산 표시');
  assert.ok(subHtmlOn.includes('894,000원'), '구독 팝업 약정 최종 체감 총액 표시');

  // Visual kind 추론 검증
  assert.equal(inferApplianceVisualKind('RF85DB9581APW', '냉장고'), 'refrigerator');
  assert.equal(inferApplianceVisualKind('OLED77C4KNA', 'TV'), 'tv');
  const autoSpecs = inferProductSpecsFromModelAndCategory('RF85DB9581APW', '냉장고');
  assert.ok(autoSpecs.length >= 2);

  // quote-view 동기화 파일 존재 체크
  assert.ok(fs.existsSync(path.join(QV_ROOT, 'src/components/ProposalItemsPopupModal.tsx')));
});
