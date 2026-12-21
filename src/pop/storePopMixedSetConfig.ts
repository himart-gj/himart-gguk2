import {
  AFFILIATE_CARDS,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  GeneralCardType,
  GeneralHiPreedCounts,
  GeneralPlanData,
} from '../types/proposal';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
  CustomExtraDiscountRow,
  formatManwonClean,
  normalizeStrictSubPeriod,
  PopSalesCalcHelperState,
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
  /** 일반구매 품목 단품 기준 정상가(만원, 선택 — 행사가보다 높을 때 취소선 합산에 반영) */
  basePriceMan: string;
  /** 일반구매 품목 전사 등록 행사가(만원) */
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
  /** 품목별 기준 정상가 순수 합계(만원 문자열, 검산표 표시용) */
  generalRawBaseSumMan: string;
  /** 품목별 전사 행사가 1차 합계(또는 세트 행사가 오버라이드, 검산표 표시용) */
  generalSaleSumMan: string;
  /** 3단계 추가 할인·포인트·캐시백 차감 합계(만원 문자열, 검산표 표시용) */
  generalExtraDiscMan: string;
  /** 전사 세트 합산 행사가 직접 지정(만원, 선택 — 입력 시 기준 합산가는 유지하고 행사가 합계를 이 금액으로 적용 후 3단계 추가할인 차감) */
  generalSaleOverrideMan: string;
  /** 일반구매 최종 혜택가 수동 고정(만원, 선택 — 입력 시 최종가를 이 값으로 고정) */
  generalManualFinalMan: string;
  /** 품목 미입력 시 수동 기준가(만원, 선택) */
  generalManualBaseMan: string;
  /** POP 취소선 노출용 합산 기준가 (기준가 > 최종가일 때만 노출) */
  generalBaseTotalMan: string;
  /** POP 메인 노출용 일반구매 행사 최종 혜택가 */
  generalFinalTotalMan: string;
  generalSaveBadge: string;
  generalBenefitDesc: string;

  // [파트 2] 가전구독 결합 품목군 월 기본 금액 · 월 체감가 · 약정 총액
  subBadgeLabel: string;
  subPriceLabel: string;
  subPeriod: PackageSubPeriod;
  subPeriodLabel: string;
  /** +0원 결합 품목 원 월요금까지 포함한 전체 원래 월 구독료(원) */
  subOrigMonthlyWithZeroWon: number;
  /** 청구 대상 품목 원래 월 구독료 합계(원) */
  subBaseMonthlyWon: number;
  /** 제휴카드·Hi구독플러스 반영 후 월 체감 구독료(원) */
  subFinalMonthlyWon: number;
  /** 품목 미입력 시 월 기본 구독료 직접 입력(원, 선택) */
  subManualBaseMonthlyWon: number;
  /** 월 체감 구독료 직접 고정값(원, 선택) */
  subManualFinalMonthlyWon: number;
  subManualFinalLocked: boolean;
  /** 구독 약정 기간 전체 원 구독료 총합(원) */
  subBaseTermTotalWon: number;
  /** 구독 약정 기간 전체 실제 체감 구독 총액(원) */
  subFinalTermTotalWon: number;
  subCardId: string;
  subCardTierId: string;
  subCardMonthlyDiscountWon: number;
  subCardMinSpendWon: number;
  subHiPlusCounts: PackageHiPlusCounts;
  subCareLabel: string;
  subBenefitDesc: string;

  // [파트 3] 일반 + 구독 최종 통합 실구매 총액 ("최종적으로 얼마에 사는 거다")
  showGrandTotalBar: boolean;
  grandTotalBadgeLabel: string;
  grandTotalLabel: string;
  /** 일반 기준 총액 + 구독 약정 원 총액(원) */
  combinedBaseTotalWon: number;
  /** 일반 행사 최종가 + 구독 약정 체감 총액 = 최종 통합 실구매 체감 총액(원) */
  combinedFinalTotalWon: number;
  /** 기준 총합 대비 통합 총 할인·지원 혜택 금액(원) */
  combinedTotalSaveWon: number;
  /** 통합 최종 실구매 총액 수동 고정(만원, 선택) */
  combinedManualFinalMan: string;
  /** 통합 최종 실구매 총액 산출 근거 한 줄(예: '일반 최종 474만원 + 구독 60개월 체감 총 490.8만원') */
  combinedFormulaText: string;

  // 하단 통합 시너지 요약 배너 & 유의사항
  synergyBannerText: string;
  condNote: string;

  items: MixedSetStageItem[];
}

function roundMan1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function formatWonToManwonClean(won: number): string {
  if (!Number.isFinite(won) || won <= 0) return '';
  return formatManwonClean(roundMan1(won / 10000));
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
    generalPriceLabel: '일반구매 행사 최종가',
    generalRawBaseSumMan: '',
    generalSaleSumMan: '',
    generalExtraDiscMan: '',
    generalSaleOverrideMan: '',
    generalManualFinalMan: '',
    generalManualBaseMan: '',
    generalBaseTotalMan: '',
    generalFinalTotalMan: '',
    generalSaveBadge: '',
    generalBenefitDesc: '',
    subBadgeLabel: '무상케어 구독 결합',
    subPriceLabel: '구독 결합 월 체감가',
    subPeriod: 60,
    subPeriodLabel: '60개월',
    subOrigMonthlyWithZeroWon: 0,
    subBaseMonthlyWon: 0,
    subFinalMonthlyWon: 0,
    subManualBaseMonthlyWon: 0,
    subManualFinalMonthlyWon: 0,
    subManualFinalLocked: false,
    subBaseTermTotalWon: 0,
    subFinalTermTotalWon: 0,
    subCardId: 'lotte',
    subCardTierId: 'none',
    subCardMonthlyDiscountWon: 0,
    subCardMinSpendWon: 300000,
    subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    subCareLabel: '무상 A/S 연장 · 전문 케어 포함',
    subBenefitDesc: '',
    showGrandTotalBar: true,
    grandTotalBadgeLabel: '최종 통합 구매가',
    grandTotalLabel: '일반 + 구독 최종 통합 실구매 총액',
    combinedBaseTotalWon: 0,
    combinedFinalTotalWon: 0,
    combinedTotalSaveWon: 0,
    combinedManualFinalMan: '',
    combinedFormulaText: '',
    synergyBannerText: '',
    condNote: '',
    items: [],
  };
}

/**
 * 혼합구매 세트(일반구매 품목군 + 가전구독 품목군 + 통합 최종 실구매 총액) 1원·0.1만원 무오차 정밀 합산 엔진 (v140)
 *
 * [핵심 수리 규율]
 * 1) 일반구매:
 *    - 기준 총 합산가(summedItemBaseMan) = ∑(기준가 || 행사가) (예: 300 + 400 = 700만)
 *    - 1차 행사가 합계(saleBeforeExtraMan) = 전사 세트 행사가 직접 지정값(generalSaleOverrideMan) || ∑(품목 행사가 || 기준가) (예: 250 + 320 = 570만)
 *    - 3단계 추가할인(즉시·다품목·포인트·캐시백·기타할인·하이프리드)은 절대 기준가(700만)가 아닌 **1차 행사가 합계(570만)**에서 차감!
 *    - 일반구매 행사 최종가(finalGenMan) = 수동 최종가 고정값(generalManualFinalMan) || (saleBeforeExtraMan - 추가할인)
 *    - 취소선 역전(base <= final) 및 삭제된 이전 품목의 잔류 총액 고스트 현상 100% 원천 차단
 * 2) 구독구매:
 *    - 원래 월 구독료(subBaseMonthlyWon)와 제휴카드·Hi구독플러스 반영 월 체감가(subFinalMonthlyWon)를 모두 정확히 보존
 *    - 품목별 36개월·60개월 약정을 반영한 약정 원 총액(subBaseTermTotalWon)과 약정 체감 총액(subFinalTermTotalWon) 산출
 * 3) 최종 통합 실구매 총액:
 *    - combinedFinalTotalWon = 일반구매 행사 최종가(원) + 구독 약정 체감 총액(원)
 */
export function recalculateMixedSetTotals(params: {
  mixedSet: MixedSetPopFields;
  instantDiscMan?: string;
  multiSetDiscMan?: string;
  extraPointMan?: string;
  autoTierCashback?: boolean;
  manualCardCashbackMan?: string;
  customExtraDiscounts?: CustomExtraDiscountRow[];
  generalCardType?: GeneralCardType;
  hiPreedCounts?: GeneralHiPreedCounts;
  includeAllCare50k?: boolean;
  preserveCustomCopy?: boolean;
}): MixedSetPopFields {
  const { mixedSet, preserveCustomCopy = false } = params;
  const items = Array.isArray(mixedSet.items) ? mixedSet.items : [];
  const genItems = items.filter((it) => it.purchaseType === 'general');
  const subItems = items.filter((it) => it.purchaseType === 'sub');

  // ── 1) 일반구매 품목군 정밀 3단 합산 ──
  const pricedGenItems = genItems.filter(
    (it) => smartParseToManwon(it.basePriceMan) > 0 || smartParseToManwon(it.finalPriceMan) > 0
  );

  const summedItemBaseMan = roundMan1(
    pricedGenItems.reduce((acc, it) => {
      const b = smartParseToManwon(it.basePriceMan);
      const f = smartParseToManwon(it.finalPriceMan);
      return acc + (b > 0 ? b : f);
    }, 0)
  );

  const summedItemSaleMan = roundMan1(
    pricedGenItems.reduce((acc, it) => {
      const f = smartParseToManwon(it.finalPriceMan);
      const b = smartParseToManwon(it.basePriceMan);
      return acc + (f > 0 ? f : b);
    }, 0)
  );

  const saleOverrideMan = smartParseToManwon(mixedSet.generalSaleOverrideMan);
  const manualFinalMan = smartParseToManwon(mixedSet.generalManualFinalMan);
  const manualBaseMan = smartParseToManwon(mixedSet.generalManualBaseMan);

  const saleBeforeExtraMan =
    saleOverrideMan > 0
      ? saleOverrideMan
      : pricedGenItems.length > 0
      ? summedItemSaleMan
      : manualBaseMan > 0
      ? manualBaseMan
      : 0;

  const effectiveGenBaseMan =
    pricedGenItems.length > 0
      ? Math.max(summedItemBaseMan, saleBeforeExtraMan)
      : manualBaseMan > 0
      ? Math.max(manualBaseMan, saleBeforeExtraMan)
      : saleOverrideMan > 0
      ? saleOverrideMan
      : manualFinalMan > 0
      ? manualFinalMan
      : 0;

  // 핵심 수정: 3단계 추가할인·금액대 캐시백은 반드시 1차 행사가 합계(saleBeforeExtraMan) 기준으로 차감!
  const genExtraCalc = computeGeneralSingleOrSetResult({
    baseManRaw: saleBeforeExtraMan,
    instantDiscManRaw: params.instantDiscMan,
    multiSetDiscManRaw: params.multiSetDiscMan,
    extraPointManRaw: params.extraPointMan,
    cardType: params.generalCardType,
    autoTierCashback: params.autoTierCashback,
    manualCardCashbackManRaw: params.manualCardCashbackMan,
    customExtraDiscounts: params.customExtraDiscounts,
    hiPreedCounts: params.hiPreedCounts,
    includeAllCare50k: params.includeAllCare50k,
    isSetMode: true,
  });

  const resolvedGenFinalMan =
    manualFinalMan > 0
      ? manualFinalMan
      : saleBeforeExtraMan > 0
      ? genExtraCalc.finalMan
      : 0;

  const itemOrBundleRuleDiscMan =
    effectiveGenBaseMan > saleBeforeExtraMan && saleBeforeExtraMan > 0
      ? roundMan1(effectiveGenBaseMan - saleBeforeExtraMan)
      : 0;
  const extraStep3DiscMan = manualFinalMan > 0 ? 0 : genExtraCalc.totalDiscountMan;
  const totalGenDiscountMan =
    effectiveGenBaseMan > resolvedGenFinalMan && resolvedGenFinalMan > 0
      ? roundMan1(effectiveGenBaseMan - resolvedGenFinalMan)
      : 0;

  const safeGenBaseStr =
    totalGenDiscountMan > 0 ? formatManwonClean(effectiveGenBaseMan) : '';
  const resolvedGenFinalStr =
    resolvedGenFinalMan > 0 ? formatManwonClean(resolvedGenFinalMan) : '';
  const resolvedGenSaveBadge =
    totalGenDiscountMan > 0
      ? `일반 총 -${formatManwonClean(totalGenDiscountMan)}만원 혜택`
      : '';

  const autoGenBenefitParts: string[] = [];
  if (manualFinalMan > 0) {
    if (totalGenDiscountMan > 0) {
      autoGenBenefitParts.push(`세트 특별 할인 -${formatManwonClean(totalGenDiscountMan)}만 적용`);
    }
  } else {
    if (itemOrBundleRuleDiscMan > 0) {
      autoGenBenefitParts.push(
        `${saleOverrideMan > 0 ? '전사 세트 행사가' : '전사 행사가'} -${formatManwonClean(itemOrBundleRuleDiscMan)}만`
      );
    }
    if (extraStep3DiscMan > 0 && genExtraCalc.autoBenefitLine) {
      autoGenBenefitParts.push(genExtraCalc.autoBenefitLine);
    }
  }

  const resolvedGenBenefitDesc =
    preserveCustomCopy && (mixedSet.generalBenefitDesc || '').trim()
      ? mixedSet.generalBenefitDesc
      : autoGenBenefitParts.length > 0
      ? autoGenBenefitParts.join(' · ')
      : '';

  // ── 2) 구독구매 품목군 합산 (월 기본 금액 + 월 체감가 + 약정 기간 총액) ──
  const billedSubItems = subItems.filter(
    (it) => !it.isZeroAddon && Math.max(0, Math.round(Number(it.monthlyFee) || 0)) > 0
  );
  const zeroAddonItems = subItems.filter((it) => Boolean(it.isZeroAddon));

  const summedSubBaseWon = billedSubItems.reduce(
    (acc, it) => acc + Math.max(0, Math.round(Number(it.monthlyFee) || 0)),
    0
  );
  const zeroAddonMonthlyWon = zeroAddonItems.reduce(
    (acc, it) => acc + Math.max(0, Math.round(Number(it.monthlyFee) || 0)),
    0
  );
  const manualSubBaseWon = Math.max(0, Math.round(Number(mixedSet.subManualBaseMonthlyWon) || 0));

  const rawSubBaseWon = subItems.length > 0 ? summedSubBaseWon : manualSubBaseWon;
  const subOrigMonthlyWithZeroWon = rawSubBaseWon + zeroAddonMonthlyWon;

  const periodSourceItems = billedSubItems.length > 0 ? billedSubItems : subItems;
  const has36 = periodSourceItems.some((it) => it.subPeriod === 36);
  const has60 = periodSourceItems.some((it) => it.subPeriod === 60);
  const representativePeriod: PackageSubPeriod = has60
    ? 60
    : has36
    ? 36
    : normalizeStrictSubPeriod(mixedSet.subPeriod, 60);
  const subPeriodLabel = has36 && has60 ? '36·60개월' : `${representativePeriod}개월`;

  const subCalc = computeSingleSubscriptionResult({
    monthlyFeeRaw: rawSubBaseWon,
    period: representativePeriod,
    careLabel: mixedSet.subCareLabel,
    cardId: mixedSet.subCardId || 'none',
    cardTierId: mixedSet.subCardTierId || 'none',
    hiPlusCounts: mixedSet.subHiPlusCounts,
  });

  const hasManualSubFinal =
    Boolean(mixedSet.subManualFinalLocked) ||
    Math.max(0, Math.round(Number(mixedSet.subManualFinalMonthlyWon) || 0)) > 0;
  const resolvedSubFinalMonthlyWon = hasManualSubFinal
    ? Math.max(0, Math.round(Number(mixedSet.subManualFinalMonthlyWon) || 0))
    : rawSubBaseWon > 0
    ? subCalc.finalMonthlyWon
    : 0;

  const billedPrincipalWon =
    billedSubItems.length > 0
      ? billedSubItems.reduce(
          (acc, it) =>
            acc +
            Math.max(0, Math.round(Number(it.monthlyFee) || 0)) *
              normalizeStrictSubPeriod(it.subPeriod, 60),
          0
        )
      : rawSubBaseWon * representativePeriod;

  const zeroPrincipalWon = zeroAddonItems.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Math.round(Number(it.monthlyFee) || 0)) *
        normalizeStrictSubPeriod(it.subPeriod, 60),
    0
  );

  const subBaseTermTotalWon = billedPrincipalWon + zeroPrincipalWon;

  let subFinalTermTotalWon = 0;
  if (hasManualSubFinal) {
    subFinalTermTotalWon = resolvedSubFinalMonthlyWon * representativePeriod;
  } else if (billedSubItems.length > 0 && has36 && has60) {
    const monthlyDiscWon = subCalc.cappedCardDiscWon + subCalc.hiPlusMonthlySupportWon;
    const phase1Net = Math.max(0, summedSubBaseWon - monthlyDiscWon);
    const only60BaseWon = billedSubItems
      .filter((it) => normalizeStrictSubPeriod(it.subPeriod, 60) === 60)
      .reduce((acc, it) => acc + Math.max(0, Math.round(Number(it.monthlyFee) || 0)), 0);
    const phase2Net = Math.max(0, only60BaseWon - monthlyDiscWon);
    subFinalTermTotalWon = phase1Net * 36 + phase2Net * 24;
  } else if (rawSubBaseWon > 0) {
    subFinalTermTotalWon = resolvedSubFinalMonthlyWon * representativePeriod;
  }

  const periodTag = has36 && has60 ? '36·60개월 맞춤 구독' : `${representativePeriod}개월 구독`;
  const subBenefitParts: string[] = [];
  if (rawSubBaseWon > 0 || zeroAddonItems.length > 0 || hasManualSubFinal) {
    subBenefitParts.push(periodTag);
    if ((mixedSet.subCareLabel || '').trim()) {
      subBenefitParts.push(mixedSet.subCareLabel.trim());
    }
    if (!hasManualSubFinal && subCalc.cappedCardDiscWon > 0) {
      subBenefitParts.push(
        `${subCalc.cardShortName || '제휴카드'} 월 -${formatManwonClean(subCalc.cappedCardDiscWon / 10000)}만(전월 ${subCalc.minSpendMan}만↑)`
      );
    }
    if (!hasManualSubFinal && subCalc.totalHiPlusAccounts > 0 && subCalc.hiPlusMonthlySupportWon > 0) {
      subBenefitParts.push(
        `Hi구독플러스 ${subCalc.totalHiPlusAccounts}구좌 월 -${formatManwonClean(subCalc.hiPlusMonthlySupportWon / 10000)}만`
      );
    }
    if (zeroAddonItems.length > 0) {
      const zName = zeroAddonItems[0].cat || zeroAddonItems[0].model || '추가 가전';
      subBenefitParts.push(`${zName} +0원 결합`);
    }
  }

  const resolvedSubBenefitDesc =
    preserveCustomCopy && (mixedSet.subBenefitDesc || '').trim()
      ? mixedSet.subBenefitDesc
      : subBenefitParts.length > 0
      ? subBenefitParts.join(' · ')
      : '';

  // ── 3) 일반 + 구독 최종 통합 실구매 총액 ("최종적으로 얼마에 사는 거다") ──
  const genBaseWon = Math.round(
    (effectiveGenBaseMan > 0 ? effectiveGenBaseMan : resolvedGenFinalMan) * 10000
  );
  const genFinalWon = Math.round(resolvedGenFinalMan * 10000);
  const hasAnySubComponent =
    rawSubBaseWon > 0 || zeroAddonItems.length > 0 || hasManualSubFinal;

  const combinedBaseTotalWon = genBaseWon + subBaseTermTotalWon;
  const manualCombinedFinalMan = smartParseToManwon(mixedSet.combinedManualFinalMan);
  const combinedFinalTotalWon =
    manualCombinedFinalMan > 0
      ? Math.round(manualCombinedFinalMan * 10000)
      : genFinalWon + subFinalTermTotalWon;
  const combinedTotalSaveWon = Math.max(0, combinedBaseTotalWon - combinedFinalTotalWon);

  let combinedFormulaText = '';
  if (genFinalWon > 0 && hasAnySubComponent) {
    const subTermStr =
      subFinalTermTotalWon > 0
        ? `${formatWonToManwonClean(subFinalTermTotalWon)}만원`
        : '0원';
    combinedFormulaText = `일반 최종 ${formatWonToManwonClean(genFinalWon)}만원 + 구독 ${subPeriodLabel} 체감 총액 ${subTermStr}`;
  } else if (genFinalWon > 0) {
    combinedFormulaText = `일반구매 세트 최종 혜택가 ${formatWonToManwonClean(genFinalWon)}만원`;
  } else if (hasAnySubComponent && subFinalTermTotalWon > 0) {
    combinedFormulaText = `구독 ${subPeriodLabel} 약정 체감 총액 ${formatWonToManwonClean(subFinalTermTotalWon)}만원`;
  }

  return {
    ...mixedSet,
    generalPriceLabel: mixedSet.generalPriceLabel || '일반구매 행사 최종가',
    subPriceLabel: mixedSet.subPriceLabel || '구독 결합 월 체감가',
    showGrandTotalBar: mixedSet.showGrandTotalBar ?? true,
    grandTotalBadgeLabel: mixedSet.grandTotalBadgeLabel || '최종 통합 구매가',
    grandTotalLabel: mixedSet.grandTotalLabel || '일반 + 구독 최종 통합 실구매 총액',
    generalRawBaseSumMan: effectiveGenBaseMan > 0 ? formatManwonClean(effectiveGenBaseMan) : '',
    generalSaleSumMan: saleBeforeExtraMan > 0 ? formatManwonClean(saleBeforeExtraMan) : '',
    generalExtraDiscMan: extraStep3DiscMan > 0 ? formatManwonClean(extraStep3DiscMan) : '',
    generalBaseTotalMan: safeGenBaseStr,
    generalFinalTotalMan: resolvedGenFinalStr,
    generalSaveBadge: resolvedGenSaveBadge,
    generalBenefitDesc: resolvedGenBenefitDesc,
    subPeriod: representativePeriod,
    subPeriodLabel,
    subOrigMonthlyWithZeroWon,
    subBaseMonthlyWon: rawSubBaseWon,
    subFinalMonthlyWon: resolvedSubFinalMonthlyWon,
    subBaseTermTotalWon,
    subFinalTermTotalWon,
    subCardMonthlyDiscountWon: subCalc.cappedCardDiscWon,
    subCardMinSpendWon: subCalc.minSpendMan * 10000,
    subBenefitDesc: resolvedSubBenefitDesc,
    combinedBaseTotalWon,
    combinedFinalTotalWon,
    combinedTotalSaveWon,
    combinedFormulaText,
  };
}

/**
 * 통합앱 메인 견적 계산기(특히 [혼합] 탭 또는 [일반]+[구독] 탭) 데이터를 혼합구매 세트 POP + salesCalc로 1:1 무오차 직결 매핑
 * - calculateGeneralPurchaseSummary / calculateSubscriptionSummary 본체 수식을 그대로 사용하여 카드 '미정', 포인트 즉시사용/적립, 추가혜택까지 1원 오차 없이 일치
 */
export function mapLiveQuoteSnapshotToMixedSetPop(params: {
  hybridPlan?: GeneralPlanData | null;
  generalPlan?: GeneralPlanData | null;
  subPlan?: GeneralPlanData | null;
  activeQuoteMode?: 'general' | 'subscription' | 'hybrid';
  prevMixedSet: MixedSetPopFields;
}): {
  nextMixedSet: MixedSetPopFields;
  syncedSalesCalcPatch: Partial<PopSalesCalcHelperState>;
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
    (it) =>
      (it.modelName || it.category || '').trim() !== '' ||
      (it.monthlyFee || 0) > 0 ||
      (it.contractAmount || 0) > 0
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

  const maxSubSlots = Math.max(1, 6 - mappedGen.length);
  const mappedSub: MixedSetStageItem[] = validSub.slice(0, maxSubSlots).map((it, idx) => {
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

  // 본체 일반구매 정밀 요약 엔진 실행 (포인트 이중합산 방지, generalCardType: '미정' 및 부분 객체 기본값 존중, 추가혜택 반영)
  const normalizedGenSource: GeneralPlanData | null = genSource
    ? {
        ...genSource,
        generalCardType: genSource.generalCardType || '미정',
        autoTierCashback: Boolean(genSource.autoTierCashback),
      }
    : null;
  const genSummary = normalizedGenSource ? calculateGeneralPurchaseSummary(normalizedGenSource) : null;
  const subSummary = subSource ? calculateSubscriptionSummary(subSource) : null;

  const instTotalWon = genSummary
    ? genSummary.instantDiscount + genSummary.extraDiscountSum
    : 0;
  const instMan = instTotalWon > 0 ? formatManwonClean(instTotalWon / 10000) : '';

  const totalPointsWon = genSummary
    ? genSummary.pointUsed + genSummary.remainingPoints
    : 0;
  const ptMan = totalPointsWon > 0 ? formatManwonClean(totalPointsWon / 10000) : '';

  const totalCashbackWon = genSummary ? genSummary.totalStep2Cashback : 0;
  const cbMan = totalCashbackWon > 0 ? formatManwonClean(totalCashbackWon / 10000) : '';

  const customExtraDiscounts: CustomExtraDiscountRow[] = (genSummary?.extraEtcItems || [])
    .filter((b) => (Number(b.amount) || 0) > 0)
    .map((b, i) => ({
      id: `imp_etc_${i}`,
      label: (b.description || '추가혜택').trim(),
      amountMan: formatManwonClean(Number(b.amount) / 10000),
    }));

  const hiPreedCounts: GeneralHiPreedCounts =
    genSource && !genSource.hideHiPreed && genSource.generalHiPreedCounts
      ? {
          hf75: Number(genSource.generalHiPreedCounts.hf75) || 0,
          hf150: Number(genSource.generalHiPreedCounts.hf150) || 0,
          hf225: Number(genSource.generalHiPreedCounts.hf225) || 0,
          hf300: Number(genSource.generalHiPreedCounts.hf300) || 0,
        }
      : { hf75: 0, hf150: 0, hf225: 0, hf300: 0 };

  // 만약 일반 품목이 5개 이상이어서 POP 무대 4개 슬롯으로 잘렸다면, 전체 기준 합산가와 행사가 합계를 누락 없이 세트 행사가로 보존
  const fullGenSumMan =
    genSummary && genSummary.sum > 0 && validGen.length > mappedGen.length
      ? formatManwonClean(genSummary.sum / 10000)
      : '';

  const matchedCard = AFFILIATE_CARDS.find((c) => c.id === subSource?.selectedCardId);
  const hasActiveSubCard =
    Boolean(matchedCard && subSummary && subSummary.cardDiscount > 0 && subSource?.selectedCardTierId);
  const nextCardId = matchedCard ? matchedCard.id : 'none';
  const nextTierId = hasActiveSubCard ? subSource!.selectedCardTierId : 'none';

  const nextSubHiPlus: PackageHiPlusCounts =
    subSource && !subSource.hideSubPreed && subSource.hiPlusCounts
      ? {
          hi72: Number(subSource.hiPlusCounts.hi72) || 0,
          hi90: Number(subSource.hiPlusCounts.hi90) || 0,
          hi108: Number(subSource.hiPlusCounts.hi108) || 0,
        }
      : { hi72: 0, hi90: 0, hi108: 0 };

  const totalCount = combinedItems.length;
  const nextTitle =
    totalCount >= 2
      ? `혼수 · 입주 ${totalCount}품목 일반 + 구독 혼합 세트`
      : prevMixedSet.title;

  const syncedSalesCalcPatch: Partial<PopSalesCalcHelperState> = {
    calcMode: 'mixed_set',
    instantDiscMan: instMan,
    multiSetDiscMan: '',
    extraPointMan: ptMan,
    generalCardType: genSource?.generalCardType || '미정',
    autoTierCashback: false,
    manualCardCashbackMan: cbMan,
    customExtraDiscounts,
    hiPreedCounts,
    includeAllCare50k: false,
  };

  const recalculated = recalculateMixedSetTotals({
    mixedSet: {
      ...prevMixedSet,
      freePlaced: false,
      title: nextTitle,
      generalSaleOverrideMan: fullGenSumMan,
      generalManualFinalMan: '',
      generalManualBaseMan: fullGenSumMan,
      subManualBaseMonthlyWon: 0,
      subManualFinalMonthlyWon: 0,
      subManualFinalLocked: false,
      combinedManualFinalMan: '',
      subCardId: nextCardId,
      subCardTierId: nextTierId,
      subHiPlusCounts: nextSubHiPlus,
      items: combinedItems,
    },
    instantDiscMan: instMan,
    multiSetDiscMan: '',
    extraPointMan: ptMan,
    manualCardCashbackMan: cbMan,
    autoTierCashback: false,
    customExtraDiscounts,
    generalCardType: genSource?.generalCardType || '미정',
    hiPreedCounts,
    includeAllCare50k: false,
  });

  return {
    nextMixedSet: recalculated,
    syncedSalesCalcPatch,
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
    desc: 'TV·냉장고는 일시불 행사가 + 워시타워·정수기는 60개월 무상케어 구독(제휴카드 반영)',
    build: () => ({
      kicker: '혼수 · 입주 베스트 4품목 혼합 설계',
      title: '대형가전 일시불 특가 + 케어가전 무상 구독 세트',
      subLead: '목돈 부담은 절반으로 낮추고 정기 케어가 꼭 필요한 가전은 60개월 무상 A/S로 안심 결합',
      synergyBannerText: '일시불 동시구매 특별 우대 + 60개월 방문케어 · 무상 A/S 연장 동시 적용',
      generalSaleOverrideMan: '',
      generalManualFinalMan: '',
      generalManualBaseMan: '',
      subManualBaseMonthlyWon: 0,
      subManualFinalMonthlyWon: 0,
      subManualFinalLocked: false,
      combinedManualFinalMan: '',
      subCardId: 'lotte',
      subCardTierId: 'lotte-30',
      subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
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
      synergyBannerText: '제휴카드 결합 시 식기세척기 월 부담 대폭 절감 + 소형 주방가전 체감 0원 결합',
      generalSaleOverrideMan: '',
      generalManualFinalMan: '',
      generalManualBaseMan: '',
      subManualBaseMonthlyWon: 0,
      subManualFinalMonthlyWon: 0,
      subManualFinalLocked: false,
      combinedManualFinalMan: '',
      subCardId: 'lotte',
      subCardTierId: 'lotte-30',
      subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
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
      subLead: '고장 걱정 없는 TV는 일시불 최대 혜택으로, 소모품 관리가 필요한 청소기는 구독으로 똑똑하게!',
      synergyBannerText: '일반구매 혜택과 구독 정기 소모품·무상 A/S 케어를 동시에 챙기세요',
      generalSaleOverrideMan: '',
      generalManualFinalMan: '',
      generalManualBaseMan: '',
      subManualBaseMonthlyWon: 0,
      subManualFinalMonthlyWon: 0,
      subManualFinalLocked: false,
      combinedManualFinalMan: '',
      subCardId: 'lotte',
      subCardTierId: 'lotte-30',
      subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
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
