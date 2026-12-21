import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createEmptyGeneralPlanData,
} from '../../types/proposal';
import {
  createDefaultMixedSetFields,
  createDefaultMixedSetItem,
  formatWonToManwonClean,
  mapLiveQuoteSnapshotToMixedSetPop,
  recalculateMixedSetTotals,
} from '../../pop/storePopMixedSetConfig';
import {
  createDefaultPopSalesCalcHelper,
  resetGeneralSalesCalcDiscounts,
  smartParseToManwon,
} from '../../pop/storePopSalesCalcEngine';
import { formatManwonDisplay } from '../../pop/storePopStudioConfig';

test('v140.1: 일반구매 2품목(기준 300+400=700만, 전사 행사가 250+320=570만) 입력 시 기준합산 700만·행사최종 570만이 산출되고 3단계 추가할인(-50만)은 570만에서 차감되어 520만이 된다', () => {
  const baseFields = {
    ...createDefaultMixedSetFields('연말'),
    items: [
      createDefaultMixedSetItem({
        id: 'g1',
        purchaseType: 'general',
        cat: '75형 TV',
        basePriceMan: '300',
        finalPriceMan: '250',
      }),
      createDefaultMixedSetItem({
        id: 'g2',
        purchaseType: 'general',
        cat: '4도어 냉장고',
        basePriceMan: '400',
        finalPriceMan: '320',
      }),
    ],
  };

  // (a) 3단계 추가 할인 없을 때: 250 + 320 = 570만원 (기준합산 700만원)
  const noExtra = recalculateMixedSetTotals({ mixedSet: baseFields });
  assert.equal(noExtra.generalRawBaseSumMan, '700');
  assert.equal(noExtra.generalSaleSumMan, '570');
  assert.equal(noExtra.generalBaseTotalMan, '700');
  assert.equal(noExtra.generalFinalTotalMan, '570');
  assert.equal(noExtra.generalSaveBadge, '일반 총 -130만원 혜택');

  // (b) 3단계 추가 할인(다품목 20만 + 캐시백 30만 = 50만) 적용 시: 570 - 50 = 520만원 (700 - 50 = 650만원 오차 원천 차단)
  const withExtra = recalculateMixedSetTotals({
    mixedSet: baseFields,
    multiSetDiscMan: '20',
    manualCardCashbackMan: '30',
  });
  assert.equal(withExtra.generalRawBaseSumMan, '700');
  assert.equal(withExtra.generalSaleSumMan, '570');
  assert.equal(withExtra.generalExtraDiscMan, '50');
  assert.equal(withExtra.generalBaseTotalMan, '700');
  assert.equal(withExtra.generalFinalTotalMan, '520');
  assert.equal(withExtra.generalSaveBadge, '일반 총 -180만원 혜택');
});

test('v140.2: 품목 기준가(300+400=700만) 입력 후 전사 세트 합산 행사가(generalSaleOverrideMan=590만) 지정 시 기준가 700만을 유지한 채 590만에서 추가할인(-20만)이 차감되어 570만이 된다', () => {
  const res = recalculateMixedSetTotals({
    mixedSet: {
      ...createDefaultMixedSetFields('신년'),
      generalSaleOverrideMan: '590',
      items: [
        createDefaultMixedSetItem({
          id: 'g1',
          purchaseType: 'general',
          cat: '올레드 TV',
          basePriceMan: '300',
          finalPriceMan: '',
        }),
        createDefaultMixedSetItem({
          id: 'g2',
          purchaseType: 'general',
          cat: '오브제 냉장고',
          basePriceMan: '400',
          finalPriceMan: '',
        }),
      ],
    },
    manualCardCashbackMan: '20',
  });

  assert.equal(res.generalRawBaseSumMan, '700');
  assert.equal(res.generalSaleSumMan, '590');
  assert.equal(res.generalBaseTotalMan, '700');
  assert.equal(res.generalFinalTotalMan, '570');
  assert.equal(res.generalSaveBadge, '일반 총 -130만원 혜택');
});

test('v140.3: 일반구매 행사 최종가 + 구독 원래 월금액/월체감가 + 최종 통합 실구매 총액(combinedFinalTotalWon) 3단 수식이 1원 오차 없이 일치한다', () => {
  const res = recalculateMixedSetTotals({
    mixedSet: {
      ...createDefaultMixedSetFields('혼수'),
      subCardId: 'lotte',
      subCardTierId: 'lotte-30',
      subHiPlusCounts: { hi72: 0, hi90: 1, hi108: 0 }, // 60M 기준 월 -15,000원
      items: [
        createDefaultMixedSetItem({
          id: 'g1',
          purchaseType: 'general',
          cat: '75형 TV',
          basePriceMan: '300',
          finalPriceMan: '250',
        }),
        createDefaultMixedSetItem({
          id: 'g2',
          purchaseType: 'general',
          cat: '4도어 냉장고',
          basePriceMan: '400',
          finalPriceMan: '320',
        }),
        createDefaultMixedSetItem({
          id: 's1',
          purchaseType: 'sub',
          cat: '워시타워',
          subPeriod: 60,
          monthlyFee: 64900,
        }),
        createDefaultMixedSetItem({
          id: 's2',
          purchaseType: 'sub',
          cat: '얼음정수기',
          subPeriod: 60,
          monthlyFee: 29900,
        }),
      ],
    },
    multiSetDiscMan: '20', // 일반 최종 = 570 - 20 = 550만원 (5,500,000원)
  });

  assert.equal(res.generalFinalTotalMan, '550');
  assert.equal(res.subBaseMonthlyWon, 94800);
  const expectedSubFinalMonthly = 94800 - res.subCardMonthlyDiscountWon - 15000;
  assert.equal(res.subFinalMonthlyWon, expectedSubFinalMonthly);
  assert.equal(res.subBaseTermTotalWon, 94800 * 60);
  assert.equal(res.subFinalTermTotalWon, expectedSubFinalMonthly * 60);

  // 최종 통합 실구매 총액 = 일반 최종(5,500,000) + 구독 60개월 체감 총액
  assert.equal(res.combinedFinalTotalWon, 5_500_000 + expectedSubFinalMonthly * 60);
  assert.equal(res.combinedBaseTotalWon, 7_000_000 + 94800 * 60);
  assert.equal(res.combinedTotalSaveWon, res.combinedBaseTotalWon - res.combinedFinalTotalWon);
  assert.ok(res.combinedFormulaText.includes('일반 최종 550만원'));
  assert.ok(
    res.combinedFormulaText.includes(
      `구독 60개월 체감 총액 ${formatWonToManwonClean(res.subFinalTermTotalWon)}만원`
    )
  );
});

test('v140.4: 메인 계산기 브릿지(mapLiveQuoteSnapshotToMixedSetPop)에서 카드 "미정" 및 포인트 즉시사용(pointUsed)·적립(earnedPoints)이 이중 차감 없이 본체 수식과 100% 일치한다', () => {
  const plan = createEmptyGeneralPlanData('hybrid', 1);
  plan.generalItems = [
    { id: '1', category: 'TV', modelName: 'KQ75QD70', quantity: 1, unitPrice: 3_000_000 },
    { id: '2', category: '냉장고', modelName: 'RF85C9001', quantity: 1, unitPrice: 4_000_000 },
  ];
  plan.generalCardType = '미정';
  plan.autoTierCashback = true; // 카드 '미정'이므로 자동 캐시백은 0원이어야 함!
  plan.instantDiscount = 300_000; // -30만
  plan.earnedPoints = 200_000;
  plan.pointUsed = 200_000; // 적립 20만 전액 즉시사용 -> 총 포인트 혜택은 40만이 아니라 20만!
  plan.items = [
    {
      id: 's1',
      category: '세탁건조기',
      modelName: 'WD25DB8995',
      monthlyFee: 60_000,
      period: 60,
      careService: '방문케어',
    },
  ];
  plan.selectedCardId = 'none';
  plan.selectedCardTierId = 'none';

  const mainGenSum = calculateGeneralPurchaseSummary(plan);
  const mainSubSum = calculateSubscriptionSummary(plan);
  assert.equal(mainGenSum.rawNet, 6_500_000); // 700만 - 30만 - 20만 = 650만

  const mapped = mapLiveQuoteSnapshotToMixedSetPop({
    hybridPlan: plan,
    activeQuoteMode: 'hybrid',
    prevMixedSet: createDefaultMixedSetFields('혼수'),
  });

  assert.equal(mapped.nextMixedSet.generalBaseTotalMan, '700');
  assert.equal(mapped.nextMixedSet.generalFinalTotalMan, '650');
  assert.equal(mapped.nextMixedSet.subBaseMonthlyWon, 60_000);
  assert.equal(mapped.nextMixedSet.subFinalMonthlyWon, mainSubSum.finalMonthlyFee);
  assert.equal(
    mapped.nextMixedSet.combinedFinalTotalWon,
    mainGenSum.rawNet + mainSubSum.finalTotalFee
  );
});

test('v140.5: 품목을 모두 삭제했을 때 이전 프리셋 가격(474만원 등)이 잔류하지 않고 깨끗이 0/빈 문자열로 정리되며, 원·만원 단위 파싱(10,000원=1만, 3,000,000=300만)이 정확히 작동한다', () => {
  const stale = {
    ...createDefaultMixedSetFields('테스트'),
    generalBaseTotalMan: '568',
    generalFinalTotalMan: '474',
    subBaseMonthlyWon: 94800,
    subFinalMonthlyWon: 81800,
    items: [],
  };
  const cleaned = recalculateMixedSetTotals({ mixedSet: stale });
  assert.equal(cleaned.generalBaseTotalMan, '');
  assert.equal(cleaned.generalFinalTotalMan, '');
  assert.equal(cleaned.subBaseMonthlyWon, 0);
  assert.equal(cleaned.subFinalMonthlyWon, 0);
  assert.equal(cleaned.combinedFinalTotalWon, 0);

  assert.equal(smartParseToManwon('10,000'), 1);
  assert.equal(smartParseToManwon('15,000원'), 1.5);
  assert.equal(smartParseToManwon('3,000,000'), 300);
  assert.equal(smartParseToManwon('300'), 300);
  assert.equal(formatManwonDisplay('3,000,000'), '300');

  const dirtySc = {
    ...createDefaultPopSalesCalcHelper(),
    instantDiscMan: '35',
    multiSetDiscMan: '15',
    extraPointMan: '10',
    manualCardCashbackMan: '20',
    autoTierCashback: true,
  };
  const resetSc = resetGeneralSalesCalcDiscounts(dirtySc, 'mixed_set');
  assert.equal(resetSc.calcMode, 'mixed_set');
  assert.equal(resetSc.instantDiscMan, '');
  assert.equal(resetSc.multiSetDiscMan, '');
  assert.equal(resetSc.extraPointMan, '');
  assert.equal(resetSc.manualCardCashbackMan, '');
  assert.equal(resetSc.autoTierCashback, false);
});
