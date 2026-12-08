import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  AFFILIATE_CARDS,
  buildSubscriptionTermTotalsBreakdown,
  calculateSubscriptionSummary,
  createInitialState,
  extractGeneralPlanData,
} from '../../types/proposal';
import {
  packCompactQuoteV2,
  SharedQuotePayload,
} from '../shareQuoteCodec';
import {
  FORBIDDEN_POP_RULES,
  computePackageSubCalculation,
  createDefaultStorePopSpec,
  syncPackageSubAutoFields,
} from '../../pop/storePopStudioConfig';

test('1. 삼성 제휴카드 1구간 전월 실적 조건이 30만원(월 13,000원 할인)으로 적용되고 레거시 samsung-40 ID도 하위 호환된다', () => {
  const samsung = AFFILIATE_CARDS.find((c) => c.id === 'samsung');
  assert.ok(samsung, '삼성 제휴카드 정의가 존재해야 함');
  assert.equal(samsung.tiers[0].minSpendAmount, 300000);
  assert.equal(samsung.tiers[0].minSpendShort, '30만원');
  assert.equal(samsung.tiers[0].minSpendLabel, '전월 실적 30만원 이상');
  assert.equal(samsung.tiers[0].monthlyDiscount, 13000);

  // 신규 samsung-30 ID 검증
  const basePlan = createInitialState('subscription').generalPlan1;
  const sumNew = calculateSubscriptionSummary({
    ...basePlan,
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 80000,
        period: 60,
        careService: '방문케어',
      },
    ],
    selectedCardId: 'samsung',
    selectedCardTierId: 'samsung-30',
    hiPlusCounts: { hi72: 0, hi90: 6, hi108: 0 }, // 월 30만원 납입 -> 30만원 실적 100% 자동 충족!
  });
  assert.equal(sumNew.cardDiscount, 13000);
  assert.equal(sumNew.targetCardMinSpend, 300000);
  assert.equal(sumNew.recognizedPreedSpend, 300000);
  assert.equal(sumNew.additionalCardSpendNeeded, 0);

  // 기존 저장 견적 / 공유 링크의 samsung-40 ID 하위 호환 검증
  const normalizedLegacy = extractGeneralPlanData({
    ...basePlan,
    selectedCardId: 'samsung',
    selectedCardTierId: 'samsung-40',
  });
  const sumLegacy = calculateSubscriptionSummary({
    ...normalizedLegacy,
    items: sumNew.displayItems,
  });
  assert.equal(sumLegacy.cardDiscount, 13000);
  assert.equal(sumLegacy.targetCardMinSpend, 300000);
});

test('2. 구독·혼합 금액대별 캐시백은 삼성·신한 선택 시에만 노출·산출되며 타 카드 전환 시 수동 입력값도 0원으로 차단된다', () => {
  const basePlan = createInitialState('subscription').generalPlan1;
  const items = [
    {
      id: 's1',
      category: '세탁건조기',
      modelName: 'WH9',
      monthlyFee: 100000,
      period: 60 as const, // 원금 6,000,000원 -> 500만 구간 250,000원
      careService: '방문케어',
    },
  ];

  const sumSamsungManual = calculateSubscriptionSummary({
    ...basePlan,
    items,
    selectedCardId: 'samsung',
    selectedCardTierId: 'samsung-30',
    subAutoTierCashback: false,
    subManualTierCashback: 300000,
  });
  assert.equal(sumSamsungManual.subTierCashback, 300000);

  // 롯데·우리·미적용으로 변경 시 수동 금액대별 캐시백이 남아 있어도 무조건 0원이어야 함
  for (const nonEligibleCard of ['lotte', 'woori', 'none'] as const) {
    const sumOther = calculateSubscriptionSummary({
      ...basePlan,
      items,
      selectedCardId: nonEligibleCard,
      selectedCardTierId: nonEligibleCard === 'lotte' ? 'lotte-30' : '',
      subAutoTierCashback: false,
      subManualTierCashback: 300000,
    });
    assert.equal(
      sumOther.subTierCashback,
      0,
      `${nonEligibleCard} 카드일 때 subTierCashback은 0이어야 함`
    );
  }

  const subSectionSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ControlPanelSubscriptionSection.tsx'),
    'utf8'
  );
  assert.ok(
    subSectionSrc.includes('isSubTierCashbackEligibleCard(state.selectedCardId)') ||
      subSectionSrc.includes('liveSubSummary.isTierCashbackCard'),
    '금액대별 캐시백 입력칸이 삼성·신한 조건부로만 렌더링되어야 함'
  );
});

test('3. 구독·혼합 추가 즉시할인(subInstantDiscount)이 약정 청구원금·월 구독료·총 체감금액에 반영되고 공유 코덱(himart-gguk2 <-> quote-view)에서 1:1 복원된다', async () => {
  const baseState = createInitialState('hybrid');
  const planWithInstant = extractGeneralPlanData({
    ...baseState.generalPlan1,
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85',
        monthlyFee: 100000,
        period: 60, // 약정 원금 6,000,000원
        careService: '방문케어',
      },
    ],
    selectedCardId: 'lotte',
    selectedCardTierId: 'lotte-30', // 월 -18,000원
    subLotteBilling5p: true, // -50,000원
    subInstantDiscount: 250000, // 추가 즉시할인 -250,000원 -> 원금 총 -300,000원 차감 (5,700,000원 -> 월 95,000원)
    subExtraCashback: 100000, // 1회성 추가 캐시백 -100,000원
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 }, // 60M 월 -24,000원
  } as any);

  const subSum: any = calculateSubscriptionSummary(planWithInstant);
  assert.equal(subSum.totalPrincipal, 6000000);
  assert.equal(subSum.subInstantDiscount, 250000);
  assert.equal(subSum.subLotteBillingDiscount, 50000);
  assert.equal(subSum.billedPrincipal, 5700000);
  // 월 청구 기본 구독료: 5,700,000 / 60 = 월 95,000원
  assert.equal(subSum.billedBaseMonthly, 95000);
  // 최종 월 체감 구독료: 95,000 - 24,000 - 18,000 = 월 53,000원
  assert.equal(subSum.finalMonthlyFee, 53000);
  // 전체 기간 총 체감금액: 53,000 * 60 (3,180,000) - 1회 캐시백 100,000 = 3,080,000원
  assert.equal(subSum.finalTotalFee, 3080000);

  const totals: any = buildSubscriptionTermTotalsBreakdown(subSum);
  assert.equal(totals.subInstantDiscount, 250000);
  assert.equal(totals.finalTermNetTotal, 3080000);

  // URL 코덱 직렬화 -> quote-view viewerQuoteDecoder 역직렬화 1:1 대칭 검증
  const payload: SharedQuotePayload = {
    v: 1,
    createdAt: '2026-12-08',
    customerName: '테스트',
    consultant: {
      name: '상담사',
      roleTitle: '고객 맞춤 가전 컨설턴트',
      phone: '010-0000-0000',
      storeName: '롯데하이마트 경기광주점',
      greeting: '안녕하세요',
    },
    state: {
      ...baseState,
      quoteMode: 'hybrid',
      generalPlans: [planWithInstant],
      generalPlan1: planWithInstant,
      ...planWithInstant,
    },
  };

  const packed = packCompactQuoteV2(payload);
  const viewerDecoderPath = path.resolve(
    process.cwd(),
    '../quote-view/src/utils/viewerQuoteDecoder.ts'
  );
  const viewerDecoder: any = await import(viewerDecoderPath);
  const unpacked = viewerDecoder.unpackCompactQuoteV2(packed);
  assert.ok(unpacked, 'quote-view에서 정상 역직렬화되어야 함');
  assert.equal((unpacked.state.generalPlan1 as any).subInstantDiscount, 250000);
  assert.equal((unpacked.state as any).subInstantDiscount, 250000);
});

test('4. 매장 POP 다품목 구독 5대 개선: 구간별 체감가·프리드 카드실적 인정·프리드 만기환급금·하단 2단 혜택 분리·계약금 및 총 체감원금 정밀 검증', () => {
  const baseSpec = createDefaultStorePopSpec();

  // [시나리오 A] 36개월(40,000원) + 60개월(80,000원) 혼합 + 프리드 8구좌(hi72×8 -> 월 32만 납입, 만기 2,880만 환급) + 카드 월 18,000원(실적 30만원 기준)
  const pkgSatisfied = syncPackageSubAutoFields({
    ...baseSpec.pkg,
    saleMode: 'sub',
    showCardBenefit: true,
    showPreedBenefit: true,
    subCardMonthlyDiscount: 18000,
    subCardMinSpendWon: 300000,
    subHiPlusCounts: { hi72: 8, hi90: 0, hi108: 0 },
    items: [
      {
        id: 'p1',
        cat: '인덕션',
        model: 'CIR36',
        customImg: '',
        cx: 0.35,
        by: 0.9,
        scale: 1,
        baseW: 0.22,
        flip: false,
        z: 1,
        subPeriod: 36,
        monthlyFee: 40000,
      },
      {
        id: 'p2',
        cat: '세탁건조기',
        model: 'WH960',
        customImg: '',
        cx: 0.65,
        by: 0.9,
        scale: 1,
        baseW: 0.22,
        flip: false,
        z: 2,
        subPeriod: 60,
        monthlyFee: 80000,
      },
    ],
  } as any);

  const calcA: any = computePackageSubCalculation(pkgSatisfied);
  assert.equal(calcA.isMixedPeriod, true);
  // 1) 구간별 월 체감가:
  // 1~36개월: 120,000 - 프리드(8*12,000=96,000) - 카드(18,000) = 월 6,000원
  // 37~60개월: 80,000 - 96,000 - 18,000 = -34,000원 -> 월 0원 (+월 34,000원 입금)
  assert.equal(calcA.phase1FinalWon, 6000);
  assert.equal(calcA.phase2FinalWon, 0);
  assert.equal(calcA.phase2SurplusWon, 34000);

  // 2) 프리드 납입금(월 32만) >= 카드 기준실적(30만) -> 자동 실적 충족 (추가 사용 0원)
  assert.equal(calcA.hiPlusMonthlyDepositWon, 320000);
  assert.equal(calcA.cardMinSpendWon, 300000);
  assert.equal(calcA.isCardSpendSatisfiedByPreed, true);
  assert.equal(calcA.additionalCardSpendNeededWon, 0);
  assert.ok(
    pkgSatisfied.cardBenefitDesc.includes('충족'),
    `카드 혜택 설명에 프리드 실적 충족 안내가 포함되어야 함: ${pkgSatisfied.cardBenefitDesc}`
  );

  // 3) 프리드 칸에 매월 가전지원금 대신 만기 환급금(2,880만원) 표시
  assert.equal(calcA.hiPlusMaturityRefundWon, 28800000);
  assert.equal(
    pkgSatisfied.preedBenefitDesc.includes('가전지원금'),
    false,
    `프리드 설명에서 매월 가전지원금 문구가 제거되어야 함: ${pkgSatisfied.preedBenefitDesc}`
  );
  assert.ok(
    pkgSatisfied.preedBenefitDesc.includes('2,880만원'),
    `프리드 설명에 만기 시 돌려받는 금액(2,880만원)이 표시되어야 함: ${pkgSatisfied.preedBenefitDesc}`
  );

  // 4) 계약금 및 총 체감가 원금:
  // 계약금: 40,000*36 (1,440,000) + 80,000*60 (4,800,000) = 6,240,000원
  // 총 체감원금: 1구간(6,000 * 36 = 216,000) + 2구간(-34,000 * 24 = -816,000) = -600,000원 -> 총 0원 (+600,000원 초과혜택)
  assert.equal(calcA.totalPrincipalWon, 6240000);
  assert.equal(calcA.totalNetPrincipalWon, 0);
  assert.equal(calcA.totalNetSurplusWon, 600000);

  // [시나리오 B] 프리드 3구좌(hi72×3 -> 월 12만 납입) < 카드 기준실적(30만) -> 월 18만원 추가 사용 안내 & 양수 총 체감원금
  const pkgPartial = syncPackageSubAutoFields({
    ...pkgSatisfied,
    subHiPlusCounts: { hi72: 3, hi90: 0, hi108: 0 }, // 월 지원 36,000원, 월 납입 120,000원, 만기 1,080만원
  } as any);
  const calcB: any = computePackageSubCalculation(pkgPartial);
  assert.equal(calcB.isCardSpendSatisfiedByPreed, false);
  assert.equal(calcB.additionalCardSpendNeededWon, 180000);
  assert.ok(
    pkgPartial.cardBenefitDesc.includes('18만'),
    `카드 혜택 설명에 추가 필요 금액(18만원)이 포함되어야 함: ${pkgPartial.cardBenefitDesc}`
  );
  // 1~36개월: 120,000 - 36,000 - 18,000 = 66,000원 * 36 = 2,376,000원
  // 37~60개월: 80,000 - 36,000 - 18,000 = 26,000원 * 24 = 624,000원
  // 총 체감가 원금: 3,000,000원
  assert.equal(calcB.totalNetPrincipalWon, 3000000);
  assert.equal(calcB.totalNetSurplusWon, 0);

  // POP 금지어('청구할인' 등) 위반 0건 확인
  const joinedAutoText = [
    pkgSatisfied.cardBenefitTitle,
    pkgSatisfied.cardBenefitDesc,
    pkgSatisfied.preedBenefitTitle,
    pkgSatisfied.preedBenefitDesc,
  ].join(' ');
  for (const rule of FORBIDDEN_POP_RULES) {
    assert.equal(
      new RegExp(rule.re.source, rule.re.flags.replace('g', '')).test(joinedAutoText),
      false,
      `금지어 규칙 위반: ${rule.label} (${joinedAutoText})`
    );
  }

  // 아트보드 본문에 1~36개월/37~60개월 분리, 제휴카드 혜택/프리드지원금 혜택 2단 분리, 계약금/총 체감원금 표기가 구현되어 있는지 확인
  const artboardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pop/StorePopArtboardPackage.tsx'),
    'utf8'
  );
  assert.ok(artboardSrc.includes('제휴카드 혜택'));
  assert.ok(artboardSrc.includes('프리드지원금 혜택'));
  assert.ok(artboardSrc.includes('계약금'));
  assert.ok(artboardSrc.includes('체감'));
  assert.ok(artboardSrc.includes('37~60개월'));
});
