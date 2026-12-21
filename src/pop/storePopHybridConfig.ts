import {
  AFFILIATE_CARDS,
  calculateAutoTierCashback,
  GENERAL_HIPREED_PLANS,
  GeneralPlanData,
} from '../types/proposal';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
  formatManwonClean,
  normalizeStrictSubPeriod,
  smartParseToManwon,
  smartParseToWon,
} from './storePopSalesCalcEngine';
import type { PackageHiPlusCounts, PackageSubPeriod } from './storePopStudioConfig';

/**
 * 일반구매 + 구독구매 동시 연출 3대 실전 모드
 * 1) single_vs_sub: 동일 모델(또는 동일 세트)을 [일반구매 혜택가] vs [구독 월 체감가] 양면 병기 비교
 * 2) single_plus_single: 품목 A는 [일반구매] + 품목 B는 [구독구매] 1+1 동시 결합
 * 3) set_plus_set: 여러 [일반구매 세트 품목들] + 여러 [구독구매 세트 품목들] 혼합 패키지
 */
export type HybridComboMode =
  | 'single_vs_sub'
  | 'single_plus_single'
  | 'set_plus_set';

export interface HybridComboItem {
  id: string;
  purchaseType: 'general' | 'sub';
  cat: string;
  model: string;
  brand: string;
  specs: string;
  customImg: string;
  /** 일반구매 품목 기준가(만원) — 행사가보다 높을 때만 취소선 표시 */
  basePriceMan: string;
  /** 일반구매 품목 행사가/혜택가(만원) */
  finalPriceMan: string;
  /** 구독구매 약정 개월 (하이마트 36 | 60 하드락) */
  subPeriod: PackageSubPeriod;
  /** 구독구매 월 기본 구독료(원) */
  baseMonthlyWon: number;
  /** 구독구매 월 체감 구독료(원, 개별 지정 시) */
  finalMonthlyWon: number;
  /** 결합 체감 0원 강조 여부 */
  isZeroAddon?: boolean;
}

export interface HybridComboPopFields {
  mode: HybridComboMode;
  kicker: string;
  /** 행사기간 — 기본값 반드시 '' (고정 날짜 금지) */
  period: string;
  headline: string;
  subLead: string;

  // [좌측/상단] 일반구매 존
  generalZoneTitle: string;
  generalPriceLabel: string;
  generalBaseTotalMan: string;
  generalFinalTotalMan: string;
  generalSaveOverride: string;
  generalBenefitLine: string;

  // [우측/하단] 구독구매 존
  subZoneTitle: string;
  subPriceLabel: string;
  subPeriod: PackageSubPeriod;
  subBaseMonthlyWon: number;
  subFinalMonthlyWon: number;
  subCardId: string;
  subCardTierId: string;
  subCardMonthlyDiscountWon: number;
  subCardMinSpendWon: number;
  subHiPlusCounts: PackageHiPlusCounts;
  subCareLabel: string;
  subBenefitLine: string;

  // 하단 통합 결합 혜택 요약 & 유의사항
  combinedSummaryNote: string;
  condNote: string;

  // 품목 리스트 (single_vs_sub일 때는 items[0]을 공유 히어로로 사용, 1+1 및 혼합세트는 purchaseType별 분기)
  items: HybridComboItem[];
}

export const HYBRID_COMBO_MODE_OPTIONS: ReadonlyArray<{
  id: HybridComboMode;
  shortLabel: string;
  badge: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'single_vs_sub',
    shortLabel: '① 한 모델 일반 vs 구독',
    badge: '양면 비교형',
    title: '동일 모델(세트) 일반구매 vs 가전구독 한눈 비교',
    desc: '같은 제품을 일시불 최대혜택가로 살지, 36·60개월 월 구독으로 쓸지 한 장에서 바로 비교',
  },
  {
    id: 'single_plus_single',
    shortLabel: '② 단품(일반)+단품(구독)',
    badge: '1 + 1 결합형',
    title: '단품 일반구매 + 단품 구독구매 1+1 맞춤 결합',
    desc: '예: 대형 TV는 일시불 혜택가로 사고, 세탁건조기·정수기는 무상케어 월 구독으로 똑똑하게 결합',
  },
  {
    id: 'set_plus_set',
    shortLabel: '③ 일반세트+구독세트 혼합',
    badge: '다품목 혼합형',
    title: '다품목 일반구매 세트 + 다품목 가전구독 세트 통합 패키지',
    desc: '혼수·이사 다품목 중 일반구매 품목군과 케어 필수 구독 품목군을 한 장의 패키지로 완벽 연출',
  },
] as const;

export function createDefaultHybridComboItem(
  partial: Partial<HybridComboItem> & { purchaseType: 'general' | 'sub' }
): HybridComboItem {
  return {
    id: partial.id || `hyb_${partial.purchaseType}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    purchaseType: partial.purchaseType,
    cat: partial.cat ?? '',
    model: partial.model ?? '',
    brand: partial.brand ?? '',
    specs: partial.specs ?? '',
    customImg: partial.customImg ?? '',
    basePriceMan: partial.basePriceMan ?? '',
    finalPriceMan: partial.finalPriceMan ?? '',
    subPeriod: partial.subPeriod === 36 ? 36 : 60,
    baseMonthlyWon: Math.max(0, Math.round(Number(partial.baseMonthlyWon) || 0)),
    finalMonthlyWon: Math.max(0, Math.round(Number(partial.finalMonthlyWon) || 0)),
    isZeroAddon: Boolean(partial.isZeroAddon),
  };
}

export function createDefaultHybridComboFields(shortSeason = '시즌 스페셜'): HybridComboPopFields {
  return {
    mode: 'single_vs_sub',
    kicker: '일반구매 · 가전구독 동시 맞춤 설계',
    period: '',
    headline: `${shortSeason} 일반구매 vs 가전구독`,
    subLead: '목돈 일시불 최대 혜택부터 초기 부담 없는 무상케어 구독까지 유리한 방식으로 선택하세요',
    generalZoneTitle: '일반구매 혜택가',
    generalPriceLabel: '최대 혜택 구매가',
    generalBaseTotalMan: '',
    generalFinalTotalMan: '',
    generalSaveOverride: '',
    generalBenefitLine: '',
    subZoneTitle: '무상케어 가전구독',
    subPriceLabel: '월 체감 구독료',
    subPeriod: 60,
    subBaseMonthlyWon: 0,
    subFinalMonthlyWon: 0,
    subCardId: 'lotte',
    subCardTierId: 'lotte-30',
    subCardMonthlyDiscountWon: 0,
    subCardMinSpendWon: 300000,
    subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    subCareLabel: '무상 A/S · 전문 케어 포함',
    subBenefitLine: '',
    combinedSummaryNote: '',
    condNote: '',
    items: [
      createDefaultHybridComboItem({
        id: 'hyb_gen_1',
        purchaseType: 'general',
      }),
      createDefaultHybridComboItem({
        id: 'hyb_sub_1',
        purchaseType: 'sub',
      }),
    ],
  };
}

export function applyHybridModePresetLabels(
  prev: HybridComboPopFields,
  nextMode: HybridComboMode,
  shortSeason = '스페셜'
): HybridComboPopFields {
  const genItems = prev.items.filter((i) => i.purchaseType === 'general');
  const subItems = prev.items.filter((i) => i.purchaseType === 'sub');
  const ensuredItems = [...prev.items];
  if (genItems.length === 0) {
    ensuredItems.unshift(createDefaultHybridComboItem({ purchaseType: 'general' }));
  }
  if (subItems.length === 0) {
    ensuredItems.push(createDefaultHybridComboItem({ purchaseType: 'sub' }));
  }

  if (nextMode === 'single_vs_sub') {
    return {
      ...prev,
      mode: nextMode,
      items: ensuredItems,
      kicker: '일반구매 vs 가전구독 · 내게 맞는 구매방식 비교',
      headline: `${shortSeason} 일반구매 vs 가전구독`,
      subLead: '일시불 최대 할인 혜택과 초기 부담 없는 36·60개월 무상케어 구독을 동시에 비교해 보세요',
      generalZoneTitle: 'OPTION 1 · 일반구매',
      generalPriceLabel: '일시불 최대 혜택가',
      subZoneTitle: 'OPTION 2 · 가전구독',
      subPriceLabel: '월 체감 구독료',
    };
  }
  if (nextMode === 'single_plus_single') {
    return {
      ...prev,
      mode: nextMode,
      items: ensuredItems,
      kicker: '일반구매 + 가전구독 1+1 스마트 결합',
      headline: '주력 가전 일반특가 + 케어 가전 구독 결합',
      subLead: '일반구매 할인과 무상케어 가전구독 혜택을 합쳐 초기 부담은 낮추고 총혜택은 극대화했습니다',
      generalZoneTitle: '일반구매 품목',
      generalPriceLabel: '일반구매 최종 혜택가',
      subZoneTitle: '가전구독 결합 품목',
      subPriceLabel: '결합 월 체감 구독료',
    };
  }
  return {
    ...prev,
    mode: nextMode,
    items: ensuredItems,
    kicker: '혼수 · 입주 일반세트 + 구독세트 통합 설계',
    headline: `${shortSeason} 일반 + 구독 혼합 패키지`,
    subLead: '다품목 일시불 동시구매 우대와 정기 케어 필수 가전 구독을 한 번에 묶은 매장 최다 선택 플랜',
    generalZoneTitle: '일반구매 세트 구성',
    generalPriceLabel: '일반세트 최종 혜택가',
    subZoneTitle: '가전구독 세트 구성',
    subPriceLabel: '구독세트 월 통합 체감가',
  };
}

/**
 * 일반구매 품목 합계 + 구독구매 품목 합계 및 할인·제휴카드·Hi구독플러스 혜택을 동시 산출
 */
export function recalculateHybridComboTotals(params: {
  hybrid: HybridComboPopFields;
  instantDiscMan?: string;
  multiSetDiscMan?: string;
  extraPointMan?: string;
  autoTierCashback?: boolean;
  manualCardCashbackMan?: string;
  generalCardType?: any;
  hiPreedCounts?: any;
  includeAllCare50k?: boolean;
}): HybridComboPopFields {
  const { hybrid } = params;
  const genItems = (hybrid.items || []).filter((it) => it.purchaseType === 'general');
  const subItems = (hybrid.items || []).filter((it) => it.purchaseType === 'sub');

  // 1) 일반구매 합산 기준가
  const summedGenBaseMan = genItems.reduce((acc, it) => {
    const b = smartParseToManwon(it.basePriceMan);
    const f = smartParseToManwon(it.finalPriceMan);
    return acc + (b > 0 ? b : f);
  }, 0);
  const summedGenFinalDirectMan = genItems.reduce((acc, it) => {
    const f = smartParseToManwon(it.finalPriceMan);
    const b = smartParseToManwon(it.basePriceMan);
    return acc + (f > 0 ? f : b);
  }, 0);

  const rawGenBase = summedGenBaseMan > 0 ? summedGenBaseMan : smartParseToManwon(hybrid.generalBaseTotalMan);
  const saleBaseBeforeExtra =
    summedGenFinalDirectMan > 0
      ? summedGenFinalDirectMan
      : smartParseToManwon(hybrid.generalFinalTotalMan) || rawGenBase;

  const genCalc = computeGeneralSingleOrSetResult({
    baseManRaw: saleBaseBeforeExtra,
    instantDiscManRaw: params.instantDiscMan,
    multiSetDiscManRaw: params.multiSetDiscMan,
    extraPointManRaw: params.extraPointMan,
    cardType: params.generalCardType,
    autoTierCashback: params.autoTierCashback,
    manualCardCashbackManRaw: params.manualCardCashbackMan,
    hiPreedCounts: params.hiPreedCounts,
    includeAllCare50k: params.includeAllCare50k,
    isSetMode: hybrid.mode === 'set_plus_set',
  });

  const hasExtraGeneralDiscounts = genCalc.totalDiscountMan > 0;
  const resolvedGenBaseManStr = rawGenBase > 0 ? formatManwonClean(rawGenBase) : hybrid.generalBaseTotalMan;
  const resolvedGenFinalManStr = hasExtraGeneralDiscounts
    ? genCalc.finalManStr
    : summedGenFinalDirectMan > 0
    ? formatManwonClean(summedGenFinalDirectMan)
    : hybrid.generalFinalTotalMan;

  // 2) 구독구매 합산 월 기본료 (single_vs_sub일 때는 subItems[0] 또는 hybrid.subBaseMonthlyWon 사용)
  const targetSubItems =
    hybrid.mode === 'single_vs_sub'
      ? subItems.slice(0, 1)
      : subItems;
  const summedSubBaseWon = targetSubItems.reduce(
    (acc, it) => acc + Math.max(0, Math.round(Number(it.baseMonthlyWon) || 0)),
    0
  );
  const rawSubBaseWon = summedSubBaseWon > 0 ? summedSubBaseWon : Math.max(0, Math.round(Number(hybrid.subBaseMonthlyWon) || 0));
  const representativePeriod: PackageSubPeriod =
    targetSubItems.some((it) => it.subPeriod === 60) || hybrid.subPeriod === 60
      ? 60
      : normalizeStrictSubPeriod(hybrid.subPeriod, 60);

  const subCalc = computeSingleSubscriptionResult({
    monthlyFeeRaw: rawSubBaseWon,
    period: representativePeriod,
    careLabel: hybrid.subCareLabel,
    cardId: hybrid.subCardId || 'none',
    cardTierId: hybrid.subCardTierId || 'none',
    hiPlusCounts: hybrid.subHiPlusCounts,
  });

  return {
    ...hybrid,
    subPeriod: representativePeriod,
    generalBaseTotalMan:
      resolvedGenBaseManStr && resolvedGenFinalManStr && smartParseToManwon(resolvedGenBaseManStr) > smartParseToManwon(resolvedGenFinalManStr)
        ? resolvedGenBaseManStr
        : hasExtraGeneralDiscounts && genCalc.baseMan > genCalc.finalMan
        ? genCalc.baseManStr
        : '',
    generalFinalTotalMan: resolvedGenFinalManStr,
    generalSaveOverride: hasExtraGeneralDiscounts ? genCalc.saveBadgeStr : hybrid.generalSaveOverride,
    generalBenefitLine: hasExtraGeneralDiscounts ? genCalc.autoBenefitLine : hybrid.generalBenefitLine,
    subBaseMonthlyWon: rawSubBaseWon,
    subFinalMonthlyWon: rawSubBaseWon > 0 ? subCalc.finalMonthlyWon : hybrid.subFinalMonthlyWon,
    subCardMonthlyDiscountWon: subCalc.cappedCardDiscWon,
    subCardMinSpendWon: subCalc.minSpendMan * 10000,
    subBenefitLine: rawSubBaseWon > 0 ? subCalc.autoSubBenefitLine : hybrid.subBenefitLine,
  };
}

/**
 * 통합앱 메인 계산기(특히 혼합견적 hybrid / 일반+구독 동시 입력본) 스냅샷을 HybridComboPopFields로 1클릭 변환
 */
export function mapLiveQuoteSnapshotToHybridPop(params: {
  hybridPlan?: GeneralPlanData | null;
  generalPlan?: GeneralPlanData | null;
  subPlan?: GeneralPlanData | null;
  activeQuoteMode?: 'general' | 'subscription' | 'hybrid';
  prevHybrid: HybridComboPopFields;
}): {
  nextHybrid: HybridComboPopFields;
  importedGenCount: number;
  importedSubCount: number;
  detectedMode: HybridComboMode;
} {
  const { hybridPlan, generalPlan, subPlan, activeQuoteMode, prevHybrid } = params;

  // 우선순위: hybrid 탭에 일반+구독 품목이 있으면 최우선 사용, 없으면 general 탭 + subscription 탭을 결합!
  const hybGenRaw = (hybridPlan?.generalItems || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
  );
  const hybSubRaw = (hybridPlan?.items || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
  );

  const genSourcePlan =
    activeQuoteMode === 'hybrid' && hybGenRaw.length > 0
      ? hybridPlan!
      : hybGenRaw.length > 0 && hybSubRaw.length > 0
      ? hybridPlan!
      : generalPlan || hybridPlan;

  const subSourcePlan =
    activeQuoteMode === 'hybrid' && hybSubRaw.length > 0
      ? hybridPlan!
      : hybGenRaw.length > 0 && hybSubRaw.length > 0
      ? hybridPlan!
      : subPlan || hybridPlan;

  const validGen = (genSourcePlan?.generalItems || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
  );
  const validSub = (subSourcePlan?.items || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
  );

  const mappedGenItems: HybridComboItem[] = validGen.slice(0, 6).map((it, idx) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const totalWon = (Number(it.unitPrice) || 0) * qty;
    const manStr = totalWon > 0 ? formatManwonClean(totalWon / 10000) : '';
    return createDefaultHybridComboItem({
      id: `hyb_imp_g_${idx}_${Date.now().toString(36)}`,
      purchaseType: 'general',
      cat: it.category || '일반가전',
      model: it.modelName || '',
      basePriceMan: '',
      finalPriceMan: manStr,
    });
  });

  const mappedSubItems: HybridComboItem[] = validSub.slice(0, 6).map((it, idx) => {
    const period: PackageSubPeriod = normalizeStrictSubPeriod(it.period, 60);
    const feeWon =
      Number(it.monthlyFee) > 0
        ? Math.round(Number(it.monthlyFee))
        : Number(it.contractAmount) > 0
        ? Math.floor(Number(it.contractAmount) / period / 100) * 100
        : 0;
    return createDefaultHybridComboItem({
      id: `hyb_imp_s_${idx}_${Date.now().toString(36)}`,
      purchaseType: 'sub',
      cat: it.category || '구독가전',
      model: it.modelName || '',
      specs: it.careService ? `${period}개월 · ${it.careService}` : `${period}개월 구독`,
      subPeriod: period,
      baseMonthlyWon: feeWon,
      finalMonthlyWon: feeWon,
    });
  });

  // 동일 모델 1:1 비교인지, 서로 다른 1+1 결합인지, 다품목 혼합 세트인지 자동 판별
  let detectedMode: HybridComboMode = 'set_plus_set';
  if (mappedGenItems.length <= 1 && mappedSubItems.length <= 1) {
    const gCode = (mappedGenItems[0]?.model || '').trim().toUpperCase();
    const sCode = (mappedSubItems[0]?.model || '').trim().toUpperCase();
    if (gCode && sCode && gCode === sCode) {
      detectedMode = 'single_vs_sub';
    } else if (mappedGenItems.length === 1 && mappedSubItems.length === 1) {
      detectedMode = 'single_plus_single';
    } else {
      detectedMode = prevHybrid.mode;
    }
  }

  // 일반구매 총 할인 계산
  const totalGenBaseWon = validGen.reduce(
    (acc, it) => acc + (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1),
    0
  );
  const instWon = Number(genSourcePlan?.instantDiscount) || 0;
  const ptWon = Math.max(Number(genSourcePlan?.earnedPoints) || 0, Number(genSourcePlan?.pointUsed) || 0);
  const payBeforeCard = Math.max(0, totalGenBaseWon - instWon);
  const cardCashWon = genSourcePlan?.autoTierCashback
    ? calculateAutoTierCashback(payBeforeCard, genSourcePlan.generalCardType || '롯데 제휴카드')
    : Number(genSourcePlan?.manualTierCashback) || 0;
  const extraCashWon = Number(genSourcePlan?.extraCashback) || 0;
  const extraBenWon = (genSourcePlan?.extraBenefits || []).reduce(
    (acc, b) => acc + (Number(b.amount) || 0),
    0
  );
  let preedGenWon = 0;
  for (const pl of GENERAL_HIPREED_PLANS) {
    const cnt = genSourcePlan?.generalHiPreedCounts?.[pl.id] || 0;
    if (cnt > 0) preedGenWon += pl.supportAmount * cnt;
  }
  const totalGenDiscWon = instWon + ptWon + cardCashWon + extraCashWon + extraBenWon + preedGenWon;
  const finalGenWon = Math.max(0, totalGenBaseWon - totalGenDiscWon);

  const genBenefitSegs: string[] = [];
  if (instWon > 0) genBenefitSegs.push(`즉시할인 -${formatManwonClean(instWon / 10000)}만`);
  if (cardCashWon + extraCashWon > 0) {
    genBenefitSegs.push(`캐시백 -${formatManwonClean((cardCashWon + extraCashWon) / 10000)}만`);
  }
  if (ptWon > 0) genBenefitSegs.push(`L.POINT -${formatManwonClean(ptWon / 10000)}만`);
  if (preedGenWon > 0) genBenefitSegs.push(`Hi프리드 -${formatManwonClean(preedGenWon / 10000)}만`);

  // 구독구매 제휴카드 + Hi구독플러스 계산
  const subCardId = subSourcePlan?.selectedCardId || 'none';
  const subTierId = subSourcePlan?.selectedCardTierId || 'none';
  const subHp: PackageHiPlusCounts = {
    hi72: subSourcePlan?.hiPlusCounts?.hi72 || 0,
    hi90: subSourcePlan?.hiPlusCounts?.hi90 || 0,
    hi108: subSourcePlan?.hiPlusCounts?.hi108 || 0,
  };
  const sumSubBaseWon = mappedSubItems.reduce((acc, it) => acc + it.baseMonthlyWon, 0);
  const repPeriod: PackageSubPeriod = mappedSubItems.some((it) => it.subPeriod === 60)
    ? 60
    : mappedSubItems[0]?.subPeriod || 60;

  const subRes = computeSingleSubscriptionResult({
    monthlyFeeRaw: sumSubBaseWon,
    period: repPeriod,
    careLabel: prevHybrid.subCareLabel || '무상 A/S · 정기케어 포함',
    cardId: subCardId,
    cardTierId: subTierId,
    hiPlusCounts: subHp,
  });

  const combinedItems = [
    ...(mappedGenItems.length > 0
      ? mappedGenItems
      : [createDefaultHybridComboItem({ purchaseType: 'general' })]),
    ...(mappedSubItems.length > 0
      ? mappedSubItems
      : [createDefaultHybridComboItem({ purchaseType: 'sub' })]),
  ];

  const presetApplied = applyHybridModePresetLabels(
    {
      ...prevHybrid,
      items: combinedItems,
    },
    detectedMode
  );

  const cardObj = AFFILIATE_CARDS.find((c) => c.id === subCardId);
  const tierObj = cardObj?.tiers.find((t) => t.id === subTierId);

  const nextHybrid: HybridComboPopFields = {
    ...presetApplied,
    generalBaseTotalMan:
      totalGenBaseWon > finalGenWon && finalGenWon > 0
        ? formatManwonClean(totalGenBaseWon / 10000)
        : '',
    generalFinalTotalMan:
      finalGenWon > 0
        ? formatManwonClean(finalGenWon / 10000)
        : totalGenBaseWon > 0
        ? formatManwonClean(totalGenBaseWon / 10000)
        : '',
    generalSaveOverride:
      totalGenDiscWon > 0 ? `총 -${formatManwonClean(totalGenDiscWon / 10000)}만원 혜택` : '',
    generalBenefitLine: genBenefitSegs.join(' · '),
    subPeriod: repPeriod,
    subBaseMonthlyWon: sumSubBaseWon,
    subFinalMonthlyWon: sumSubBaseWon > 0 ? subRes.finalMonthlyWon : 0,
    subCardId,
    subCardTierId: subTierId,
    subCardMonthlyDiscountWon: subRes.cappedCardDiscWon,
    subCardMinSpendWon: tierObj ? tierObj.minSpendAmount : 300000,
    subHiPlusCounts: subHp,
    subBenefitLine: sumSubBaseWon > 0 ? subRes.autoSubBenefitLine : '',
  };

  return {
    nextHybrid,
    importedGenCount: mappedGenItems.length,
    importedSubCount: mappedSubItems.length,
    detectedMode,
  };
}

export function parseHybridMonthlyInputToWon(raw: string): number {
  return smartParseToWon(raw);
}
