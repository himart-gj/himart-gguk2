import {
  AFFILIATE_CARDS,
  GeneralPlanData,
} from '../types/proposal';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
  formatManwonClean,
  normalizeStrictSubPeriod,
  smartParseToManwon,
} from './storePopSalesCalcEngine';
import type {
  PackageHiPlusCounts,
  PackageStageItem,
  PackageSubPeriod,
} from './storePopStudioConfig';

/**
 * 일반구매 품목 + 가전구독 품목을 한 세트로 섞어서 구매하는 혼합구매 세트(mixed_set) 전용 아이템
 * - PackageStageItem과 100% 호환되어 미리보기 무대에서 터치/마우스 드래그, ↘ 크기 조절, 좌우 반전, 자동 정렬을 그대로 지원
 */
export interface MixedSetStageItem extends PackageStageItem {
  purchaseType: 'general' | 'sub';
  brand: string;
  specs: string;
  /** 일반구매 품목 단품 기준가(만원, 선택 — 행사가보다 높을 때만 취소선 노출) */
  basePriceMan: string;
  /** 일반구매 품목 단품 행사가(만원) */
  finalPriceMan: string;
  /** 구독 약정 개월 (하이마트 36 | 60 하드락) */
  subPeriod: PackageSubPeriod;
  /** 구독 월 기본 구독료(원) */
  monthlyFee: number;
  /** +0원 추가 결합 품목 강조 여부 (켜면 월 청구 합산에서 0원 처리 & '+0원 결합' 스탬프 표시) */
  isZeroAddon?: boolean;
  /** +0원 결합 시 원래 월 구독료 안내 문구 (예: '월 18,900원 상당') */
  zeroOrigNote?: string;
}

export interface MixedSetPopFields {
  kicker: string;
  /** 행사 기간 — 기본값 반드시 '' (임의 고정 날짜 금지) */
  period: string;
  title: string;
  subLead: string;
  freePlaced: boolean;

  // [파트 1] 일반구매 세트 품목군 합산 & 혜택
  generalBadgeLabel: string;
  generalPriceLabel: string;
  generalBaseTotalMan: string;
  generalFinalTotalMan: string;
  generalSaveBadge: string;
  generalBenefitDesc: string;

  // [파트 2] 가전구독 결합 품목군 합산 & 혜택
  subBadgeLabel: string;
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
  subBenefitDesc: string;

  // 하단 통합 시너지 요약 배너 & 유의사항
  synergyBannerText: string;
  condNote: string;

  items: MixedSetStageItem[];
}

function estimateMixedApplianceWidth(catOrModel: string): number {
  const s = String(catOrModel || '').toUpperCase();
  if (s.includes('TV') || s.includes('OLED') || s.includes('QNED') || s.includes('QLED')) return 0.34;
  if (s.includes('노트북') || s.includes('그램') || s.includes('인덕션') || s.includes('식기')) return 0.24;
  if (s.includes('양문') || s.includes('냉장') || s.includes('김치')) return 0.23;
  if (s.includes('워시') || s.includes('콤보') || s.includes('타워') || s.includes('세탁') || s.includes('건조')) return 0.21;
  if (s.includes('에어컨') || s.includes('스타일러') || s.includes('드레서') || s.includes('청소') || s.includes('정수')) return 0.17;
  return 0.21;
}

export function computeAutoMixedSetStageLayout(items: MixedSetStageItem[]): MixedSetStageItem[] {
  const n = items.length;
  if (n === 0) return [];
  const weights = items.map((it) => Math.max(0.13, it.baseW || estimateMixedApplianceWidth(`${it.cat} ${it.model}`)));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const usableSpan = n === 1 ? 0.42 : n === 2 ? 0.68 : n === 3 ? 0.8 : n === 4 ? 0.86 : 0.9;
  const startX = (1 - usableSpan) / 2;

  let cursor = startX;
  return items.map((it, idx) => {
    const share = (weights[idx] / totalW) * usableSpan;
    const cx = Number((cursor + share / 2).toFixed(4));
    cursor += share;
    return {
      ...it,
      cx,
      by: 0.9,
      scale: 1,
      z: idx + 1,
    };
  });
}

export function createDefaultMixedSetItem(
  partial: Partial<MixedSetStageItem> & { purchaseType: 'general' | 'sub' }
): MixedSetStageItem {
  const catModel = `${partial.cat || ''} ${partial.model || ''}`.trim();
  return {
    id:
      partial.id ||
      `mset_${partial.purchaseType}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    purchaseType: partial.purchaseType,
    cat: partial.cat ?? '',
    model: partial.model ?? '',
    brand: partial.brand ?? '',
    specs: partial.specs ?? '',
    customImg: partial.customImg ?? '',
    cx: partial.cx ?? 0.5,
    by: partial.by ?? 0.9,
    scale: partial.scale ?? 1,
    baseW: partial.baseW ?? estimateMixedApplianceWidth(catModel),
    flip: Boolean(partial.flip),
    z: partial.z ?? 1,
    basePriceMan: partial.basePriceMan ?? '',
    finalPriceMan: partial.finalPriceMan ?? '',
    subPeriod: partial.subPeriod === 36 ? 36 : 60,
    monthlyFee: Math.max(0, Math.round(Number(partial.monthlyFee) || 0)),
    isZeroAddon: Boolean(partial.isZeroAddon),
    zeroOrigNote: partial.zeroOrigNote ?? '',
  };
}

export function createDefaultMixedSetFields(shortSeason = '시즌 스페셜'): MixedSetPopFields {
  return {
    kicker: '혼수 · 입주 스마트 혼합구매 세트',
    period: '',
    title: `${shortSeason} 일반 + 구독 스마트 혼합 세트`,
    subLead: '목돈 주력 가전은 일시불 특가로, 케어 필수 가전은 무상케어 구독으로 한 번에 묶었습니다',
    freePlaced: false,
    generalBadgeLabel: '일반구매 구성',
    generalPriceLabel: '일반구매 세트 혜택가',
    generalBaseTotalMan: '',
    generalFinalTotalMan: '',
    generalSaveBadge: '',
    generalBenefitDesc: '',
    subBadgeLabel: '무상케어 구독 결합',
    subPriceLabel: '구독 결합 월 체감가',
    subPeriod: 60,
    subBaseMonthlyWon: 0,
    subFinalMonthlyWon: 0,
    subCardId: 'lotte',
    subCardTierId: 'none',
    subCardMonthlyDiscountWon: 0,
    subCardMinSpendWon: 300000,
    subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    subCareLabel: '무상 A/S 연장 · 전문 케어 포함',
    subBenefitDesc: '',
    synergyBannerText: '',
    condNote: '',
    items: [],
  };
}

/**
 * 혼합구매 세트(일반구매 품목군 + 가전구독 품목군) 정밀 합산 및 할인·제휴카드·Hi구독플러스 자동 연산
 * - 취소선 역전(base <= final) 원천 차단
 * - 카드 월 할인 원 구독료 초과 시 음수 방지(0원 하한 캡핑)
 * - 0원 할인 항목 자동 숨김 및 '청구할인' 금칙어 제로
 */
export function recalculateMixedSetTotals(params: {
  mixedSet: MixedSetPopFields;
  instantDiscMan?: string;
  multiSetDiscMan?: string;
  extraPointMan?: string;
  autoTierCashback?: boolean;
  manualCardCashbackMan?: string;
  generalCardType?: any;
  hiPreedCounts?: any;
  includeAllCare50k?: boolean;
}): MixedSetPopFields {
  const { mixedSet } = params;
  const items = Array.isArray(mixedSet.items) ? mixedSet.items : [];
  const genItems = items.filter((it) => it.purchaseType === 'general');
  const subItems = items.filter((it) => it.purchaseType === 'sub');

  // 1) 일반구매 품목군 합계
  const summedGenBaseMan = genItems.reduce((acc, it) => {
    const b = smartParseToManwon(it.basePriceMan);
    const f = smartParseToManwon(it.finalPriceMan);
    return acc + (b > 0 ? b : f);
  }, 0);
  const summedGenDirectFinalMan = genItems.reduce((acc, it) => {
    const f = smartParseToManwon(it.finalPriceMan);
    const b = smartParseToManwon(it.basePriceMan);
    return acc + (f > 0 ? f : b);
  }, 0);

  const rawGenBaseMan =
    summedGenBaseMan > 0 ? summedGenBaseMan : smartParseToManwon(mixedSet.generalBaseTotalMan);

  const genCalc = computeGeneralSingleOrSetResult({
    baseManRaw: rawGenBaseMan,
    instantDiscManRaw: params.instantDiscMan,
    multiSetDiscManRaw: params.multiSetDiscMan,
    extraPointManRaw: params.extraPointMan,
    cardType: params.generalCardType,
    autoTierCashback: params.autoTierCashback,
    manualCardCashbackManRaw: params.manualCardCashbackMan,
    hiPreedCounts: params.hiPreedCounts,
    includeAllCare50k: params.includeAllCare50k,
    isSetMode: true,
  });

  const hasExtraGenDiscounts = genCalc.totalDiscountMan > 0;
  const resolvedGenFinalStr = hasExtraGenDiscounts
    ? genCalc.finalManStr
    : summedGenDirectFinalMan > 0
    ? formatManwonClean(summedGenDirectFinalMan)
    : mixedSet.generalFinalTotalMan;

  const candidateGenBaseStr =
    rawGenBaseMan > 0 ? formatManwonClean(rawGenBaseMan) : mixedSet.generalBaseTotalMan;
  const finalGenManNum = smartParseToManwon(resolvedGenFinalStr);
  const baseGenManNum = smartParseToManwon(candidateGenBaseStr);

  const safeGenBaseStr =
    baseGenManNum > 0 && finalGenManNum > 0 && baseGenManNum > finalGenManNum
      ? formatManwonClean(baseGenManNum)
      : '';

  const autoGenSaveDiff =
    baseGenManNum > finalGenManNum && finalGenManNum > 0
      ? Math.round((baseGenManNum - finalGenManNum) * 10) / 10
      : 0;
  const resolvedGenSaveBadge = hasExtraGenDiscounts
    ? genCalc.saveBadgeStr
    : autoGenSaveDiff > 0
    ? `일반 -${formatManwonClean(autoGenSaveDiff)}만원 혜택`
    : mixedSet.generalSaveBadge;

  // 2) 구독구매 품목군 합계 (+0원 결합 품목은 월 청구 합산에서 0원 처리)
  const billedSubItems = subItems.filter((it) => !it.isZeroAddon);
  const zeroAddonItems = subItems.filter((it) => Boolean(it.isZeroAddon));
  const summedSubBaseWon = billedSubItems.reduce(
    (acc, it) => acc + Math.max(0, Math.round(Number(it.monthlyFee) || 0)),
    0
  );
  const rawSubBaseWon =
    summedSubBaseWon > 0
      ? summedSubBaseWon
      : subItems.length === 0
      ? Math.max(0, Math.round(Number(mixedSet.subBaseMonthlyWon) || 0))
      : 0;

  const has36 = subItems.some((it) => it.subPeriod === 36);
  const has60 = subItems.some((it) => it.subPeriod === 60);
  const representativePeriod: PackageSubPeriod =
    has60 || (!has36 && mixedSet.subPeriod === 60)
      ? 60
      : normalizeStrictSubPeriod(mixedSet.subPeriod, 60);

  const subCalc = computeSingleSubscriptionResult({
    monthlyFeeRaw: rawSubBaseWon,
    period: representativePeriod,
    careLabel: mixedSet.subCareLabel,
    cardId: mixedSet.subCardId || 'none',
    cardTierId: mixedSet.subCardTierId || 'none',
    hiPlusCounts: mixedSet.subHiPlusCounts,
  });

  const periodTag = has36 && has60 ? '36·60개월 맞춤 구독' : `${representativePeriod}개월 구독`;
  const subBenefitParts: string[] = [];
  if (rawSubBaseWon > 0 || zeroAddonItems.length > 0) {
    subBenefitParts.push(periodTag);
    if (mixedSet.subCareLabel.trim()) {
      subBenefitParts.push(mixedSet.subCareLabel.trim());
    }
    if (subCalc.cappedCardDiscWon > 0) {
      subBenefitParts.push(
        `${subCalc.cardShortName || '제휴카드'} 월 -${formatManwonClean(subCalc.cappedCardDiscWon / 10000)}만(전월 ${subCalc.minSpendMan}만↑)`
      );
    }
    if (subCalc.totalHiPlusAccounts > 0 && subCalc.hiPlusMonthlySupportWon > 0) {
      subBenefitParts.push(
        `Hi구독플러스 ${subCalc.totalHiPlusAccounts}구좌 월 -${formatManwonClean(subCalc.hiPlusMonthlySupportWon / 10000)}만`
      );
    }
    if (zeroAddonItems.length > 0) {
      const zName = zeroAddonItems[0].cat || zeroAddonItems[0].model || '추가 가전';
      subBenefitParts.push(`${zName} +0원 결합`);
    }
  }

  return {
    ...mixedSet,
    subPeriod: representativePeriod,
    generalBaseTotalMan: safeGenBaseStr,
    generalFinalTotalMan: resolvedGenFinalStr,
    generalSaveBadge: resolvedGenSaveBadge,
    generalBenefitDesc: hasExtraGenDiscounts ? genCalc.autoBenefitLine : mixedSet.generalBenefitDesc,
    subBaseMonthlyWon: rawSubBaseWon,
    subFinalMonthlyWon: rawSubBaseWon > 0 ? subCalc.finalMonthlyWon : 0,
    subCardMonthlyDiscountWon: subCalc.cappedCardDiscWon,
    subCardMinSpendWon: subCalc.minSpendMan * 10000,
    subBenefitDesc:
      subBenefitParts.length > 0 ? subBenefitParts.join(' · ') : mixedSet.subBenefitDesc,
  };
}

/**
 * 통합앱 메인 견적 계산기(특히 [혼합] 탭 또는 [일반]+[구독] 탭) 데이터를 혼합구매 세트 POP로 1클릭 직결 매핑
 */
export function mapLiveQuoteSnapshotToMixedSetPop(params: {
  hybridPlan?: GeneralPlanData | null;
  generalPlan?: GeneralPlanData | null;
  subPlan?: GeneralPlanData | null;
  activeQuoteMode?: 'general' | 'subscription' | 'hybrid';
  prevMixedSet: MixedSetPopFields;
}): {
  nextMixedSet: MixedSetPopFields;
  importedGenCount: number;
  importedSubCount: number;
} {
  const { hybridPlan, generalPlan, subPlan, activeQuoteMode, prevMixedSet } = params;

  const hybGenRaw = (hybridPlan?.generalItems || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
  );
  const hybSubRaw = (hybridPlan?.items || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
  );

  const genSource =
    activeQuoteMode === 'hybrid' && hybGenRaw.length > 0
      ? hybridPlan!
      : hybGenRaw.length > 0 && hybSubRaw.length > 0
      ? hybridPlan!
      : generalPlan || hybridPlan;

  const subSource =
    activeQuoteMode === 'hybrid' && hybSubRaw.length > 0
      ? hybridPlan!
      : hybGenRaw.length > 0 && hybSubRaw.length > 0
      ? hybridPlan!
      : subPlan || hybridPlan;

  const validGen = (genSource?.generalItems || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
  );
  const validSub = (subSource?.items || []).filter(
    (it) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
  );

  const mappedGen: MixedSetStageItem[] = validGen.slice(0, 4).map((it, idx) => {
    const qty = Math.max(1, Number(it.quantity) || 1);
    const totalWon = (Number(it.unitPrice) || 0) * qty;
    const manStr = totalWon > 0 ? formatManwonClean(totalWon / 10000) : '';
    return createDefaultMixedSetItem({
      id: `mset_imp_g_${idx}_${Date.now().toString(36)}`,
      purchaseType: 'general',
      cat: it.category || '일반가전',
      model: (it.modelName || '').toUpperCase(),
      basePriceMan: manStr,
      finalPriceMan: manStr,
    });
  });

  const mappedSub: MixedSetStageItem[] = validSub.slice(0, 4).map((it, idx) => {
    const period: PackageSubPeriod = normalizeStrictSubPeriod(it.period, 60);
    const feeWon =
      Number(it.monthlyFee) > 0
        ? Math.round(Number(it.monthlyFee))
        : Number(it.contractAmount) > 0
        ? Math.floor(Number(it.contractAmount) / period / 100) * 100
        : 0;
    return createDefaultMixedSetItem({
      id: `mset_imp_s_${idx}_${Date.now().toString(36)}`,
      purchaseType: 'sub',
      cat: it.category || '구독가전',
      model: (it.modelName || '').toUpperCase(),
      specs: it.careService ? `${period}개월 · ${it.careService}` : `${period}개월 무상케어`,
      subPeriod: period,
      monthlyFee: feeWon,
    });
  });

  const combinedItems = computeAutoMixedSetStageLayout([...mappedGen, ...mappedSub].slice(0, 6));

  const instMan = genSource?.instantDiscount
    ? formatManwonClean(genSource.instantDiscount / 10000)
    : '';
  const ptMan =
    (genSource?.earnedPoints || 0) + (genSource?.pointUsed || 0) > 0
      ? formatManwonClean(((genSource?.earnedPoints || 0) + (genSource?.pointUsed || 0)) / 10000)
      : '';
  const cbWon = (genSource?.manualTierCashback || 0) + (genSource?.extraCashback || 0);
  const cbMan = cbWon > 0 ? formatManwonClean(cbWon / 10000) : '';

  const matchedCard = AFFILIATE_CARDS.find((c) => c.id === subSource?.selectedCardId);
  const nextCardId = matchedCard ? matchedCard.id : prevMixedSet.subCardId;
  const nextTierId =
    matchedCard && subSource?.selectedCardTierId ? subSource.selectedCardTierId : 'none';

  const totalCount = combinedItems.length;
  const nextTitle =
    totalCount >= 2
      ? `혼수 · 입주 ${totalCount}품목 일반 + 구독 혼합 세트`
      : prevMixedSet.title;

  const recalculated = recalculateMixedSetTotals({
    mixedSet: {
      ...prevMixedSet,
      freePlaced: false,
      title: nextTitle,
      subCardId: nextCardId,
      subCardTierId: nextTierId,
      subHiPlusCounts: subSource?.hiPlusCounts
        ? {
            hi72: Number(subSource.hiPlusCounts.hi72) || 0,
            hi90: Number(subSource.hiPlusCounts.hi90) || 0,
            hi108: Number(subSource.hiPlusCounts.hi108) || 0,
          }
        : prevMixedSet.subHiPlusCounts,
      items: combinedItems,
    },
    instantDiscMan: instMan,
    extraPointMan: ptMan,
    manualCardCashbackMan: cbMan,
    autoTierCashback: Boolean(genSource?.autoTierCashback && !cbMan),
    generalCardType: (genSource as any)?.cardType,
    hiPreedCounts: (genSource as any)?.hiPreedCounts,
  });

  return {
    nextMixedSet: recalculated,
    importedGenCount: mappedGen.length,
    importedSubCount: mappedSub.length,
  };
}

export interface MixedSetQuickStarterPreset {
  id: string;
  label: string;
  desc: string;
  build: () => Partial<MixedSetPopFields> & { items: MixedSetStageItem[] };
}

export const MIXED_SET_QUICK_PRESETS: readonly MixedSetQuickStarterPreset[] = [
  {
    id: 'wedding_4set',
    label: '신혼·입주 4품목 (일반2 + 구독2)',
    desc: 'TV·냉장고는 일시불 특가 + 워시타워·정수기는 60개월 무상케어 구독',
    build: () => ({
      kicker: '혼수 · 입주 베스트 4품목 혼합 설계',
      title: '대형가전 일시불 특가 + 케어가전 무상 구독 세트',
      subLead: '목돈 부담은 절반으로 낮추고 정기 케어가 꼭 필요한 가전은 60개월 무상 A/S로 안심 결합',
      synergyBannerText: '일시불 동시구매 특별 우대 + 60개월 방문케어 · 무상 A/S 연장 동시 적용',
      items: computeAutoMixedSetStageLayout([
        createDefaultMixedSetItem({
          id: 'mp_g1',
          purchaseType: 'general',
          cat: '75형 QLED TV',
          model: 'KQ75QD70AFXKR',
          brand: '삼성',
          basePriceMan: '289',
          finalPriceMan: '239',
        }),
        createDefaultMixedSetItem({
          id: 'mp_g2',
          purchaseType: 'general',
          cat: '비스포크 4도어 냉장고',
          model: 'RF85C9001AP',
          brand: '삼성',
          basePriceMan: '279',
          finalPriceMan: '235',
        }),
        createDefaultMixedSetItem({
          id: 'mp_s1',
          purchaseType: 'sub',
          cat: '비스포크 AI 콤보',
          model: 'WD25DB8995BZ',
          brand: '삼성',
          subPeriod: 60,
          monthlyFee: 64900,
        }),
        createDefaultMixedSetItem({
          id: 'mp_s2',
          purchaseType: 'sub',
          cat: '얼음정수기',
          model: 'RWP71411AAA',
          brand: '삼성',
          subPeriod: 60,
          monthlyFee: 29900,
        }),
      ]),
    }),
  },
  {
    id: 'kitchen_zero_3set',
    label: '주방 3품목 (일반1 + 구독1 + 0원결합)',
    desc: '냉장고 일반구매 + 식기세척기 구독 + 전기밥솥 +0원 추가 결합',
    build: () => ({
      kicker: '주방 리모델링 · 이사 인기 혼합 패키지',
      title: '냉장고 특별 행사가 + 식기세척기 구독 · 밥솥 0원 결합',
      subLead: '주방 핵심 가전을 일반구매 할인과 무상케어 구독 결합으로 가장 알뜰하게 완성하세요',
      synergyBannerText: '제휴카드 · Hi구독플러스 결합 시 소형 주방가전 월 체감 0원 추가 증정 효과',
      items: computeAutoMixedSetStageLayout([
        createDefaultMixedSetItem({
          id: 'mp2_g1',
          purchaseType: 'general',
          cat: '디오스 오브제 냉장고',
          model: 'M874AAA031',
          brand: 'LG',
          basePriceMan: '265',
          finalPriceMan: '219',
        }),
        createDefaultMixedSetItem({
          id: 'mp2_s1',
          purchaseType: 'sub',
          cat: '오브제 식기세척기 14인용',
          model: 'DUE6BGE',
          brand: 'LG',
          subPeriod: 60,
          monthlyFee: 31900,
        }),
        createDefaultMixedSetItem({
          id: 'mp2_s2',
          purchaseType: 'sub',
          cat: '6인용 트윈프레셔 IH밥솥',
          model: 'CRP-DHP0610FD',
          brand: '쿠쿠',
          subPeriod: 60,
          monthlyFee: 15900,
          isZeroAddon: true,
          zeroOrigNote: '월 15,900원 상당',
        }),
      ]),
    }),
  },
  {
    id: 'living_1plus1',
    label: '인기 1+1 혼합 (일반1 + 구독1)',
    desc: '거실 대형 TV는 일반구매 + 로봇청소기/스타일러는 무상케어 구독',
    build: () => ({
      kicker: '고객 최다 선택 1 + 1 스마트 혼합세트',
      title: '대형 올레드 TV 특가 + 로봇청소기 무상케어 구독 세트',
      subLead: '고장 걱정 없는 TV는 일시불 최대 캐시백으로, 소모품 관리가 필요한 청소기는 구독으로 똑똑하게!',
      synergyBannerText: '일반구매 캐시백 혜택과 구독 정기 소모품·무상 A/S 케어를 동시에 챙기세요',
      items: computeAutoMixedSetStageLayout([
        createDefaultMixedSetItem({
          id: 'mp3_g1',
          purchaseType: 'general',
          cat: '77형 올레드 evo TV',
          model: 'OLED77C5KNA',
          brand: 'LG',
          basePriceMan: '459',
          finalPriceMan: '399',
        }),
        createDefaultMixedSetItem({
          id: 'mp3_s1',
          purchaseType: 'sub',
          cat: '로보킹 AI 올인원 로봇청소기',
          model: 'B95AWBH',
          brand: 'LG',
          subPeriod: 60,
          monthlyFee: 38900,
        }),
      ]),
    }),
  },
];
