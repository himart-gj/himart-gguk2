import {
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  GeneralPlanData,
  SubscriptionPeriod,
} from './proposal';
// ==================== 단계별 워터폴 · 다중약정 총액 · 카드실적 프로그레스 바 엔진 ====================

export interface GeneralWaterfallRow {
  key: string;
  label: string;
  subLabel?: string;
  amount: number;
  badge?: string;
}

export interface GeneralWaterfallBreakdown {
  baseSum: number;
  instantRows: GeneralWaterfallRow[];
  totalInstantDeduct: number;
  payPrice: number;
  postBenefitRows: GeneralWaterfallRow[];
  totalPostBenefit: number;
  finalNetPrice: number;
  displayFinalNetPrice: number;
  surplusNetAmount: number;
  totalBenefit: number;
  cardTypeLabel: string;
}

export function buildGeneralWaterfallBreakdown(
  planData: GeneralPlanData
): GeneralWaterfallBreakdown {
  const gen = calculateGeneralPurchaseSummary(planData);
  const cardType = (planData.generalCardType || '').trim();
  const cardTypeLabel = cardType && cardType !== '미정' ? cardType : '결제 수단 미지정';

  const instantRows: GeneralWaterfallRow[] = [];
  if (gen.instantDiscount > 0) {
    instantRows.push({
      key: 'base-instant',
      label: '기본 즉시할인',
      amount: gen.instantDiscount,
    });
  }
  gen.extraDiscountItems.forEach((b, idx) => {
    const amt = Math.max(0, Number(b.amount) || 0);
    const desc = (b.description || '').trim() || `추가 할인 ${idx + 1}`;
    if (amt > 0 || (b.description || '').trim() !== '') {
      instantRows.push({
        key: `extra-disc-${b.id || idx}`,
        label: desc,
        amount: amt,
      });
    }
  });
  if (gen.pointUsed > 0) {
    instantRows.push({
      key: 'point-used',
      label: 'L.POINT 즉시 사용',
      amount: gen.pointUsed,
    });
  }
  if (!planData.hideHiPreed && gen.hiFreedSupport > 0) {
    instantRows.push({
      key: 'hipreed-support',
      label: `${gen.comboLabel || `Hi프리드 ${gen.hiFreedAccounts}건`} 선지원`,
      subLabel: '↳ 아래 Hi프리드 150회 별도납입 · 만기 100% 환급 조건',
      amount: gen.hiFreedSupport,
      badge: 'Hi프리드',
    });
  }

  const totalInstantDeduct = gen.totalStep1InstantDiscount + gen.hiFreedSupport;

  const postBenefitRows: GeneralWaterfallRow[] = [];
  if (gen.tierCashback > 0) {
    postBenefitRows.push({
      key: 'tier-cashback',
      label:
        cardType && cardType !== '미정'
          ? `금액대별 캐시백 (${cardType})`
          : '금액대별 캐시백',
      amount: gen.tierCashback,
    });
  }
  if (gen.extraCashback > 0) {
    postBenefitRows.push({
      key: 'extra-cashback',
      label: '추가 캐시백',
      amount: gen.extraCashback,
    });
  }
  gen.extraEtcItems.forEach((b, idx) => {
    const amt = Math.max(0, Number(b.amount) || 0);
    const desc = (b.description || '').trim() || `추가 혜택 ${idx + 1}`;
    if (amt > 0 || (b.description || '').trim() !== '') {
      postBenefitRows.push({
        key: `extra-etc-${b.id || idx}`,
        label: desc,
        amount: amt,
      });
    }
  });
  if (gen.remainingPoints > 0) {
    postBenefitRows.push({
      key: 'remaining-points',
      label: 'L.POINT 적립',
      subLabel:
        gen.pointUsed > 0
          ? `총 ${gen.earnedPoints.toLocaleString()}P 중 잔여분`
          : undefined,
      amount: gen.remainingPoints,
    });
  }

  const totalPostBenefit = gen.totalStep2Cashback + gen.totalStep2ExtraBenefit;
  const finalNetPrice = gen.rawNet;
  const displayFinalNetPrice = Math.max(0, finalNetPrice);
  const surplusNetAmount = finalNetPrice < 0 ? Math.abs(finalNetPrice) : 0;

  return {
    baseSum: gen.sum,
    instantRows,
    totalInstantDeduct,
    payPrice: gen.payPrice,
    postBenefitRows,
    totalPostBenefit,
    finalNetPrice,
    displayFinalNetPrice,
    surplusNetAmount,
    totalBenefit: gen.totalDiscountAndBenefit,
    cardTypeLabel,
  };
}

export interface SubscriptionPhaseTotalRow {
  key: string;
  label: string;
  startMonth: number;
  endMonth: number;
  months: number;
  activeItemCount: number;
  endedItemCount: number;
  rawBaseMonthly: number;
  baseMonthly: number;
  hiPlusMonthly: number;
  cardDiscount: number;
  rawFinalMonthly: number;
  effectiveFinalMonthly: number;
  surplusFinalMonthly: number;
  phaseBaseTotal: number;
  phasePaidTotal: number;
  phaseNetTotal: number;
  phaseSurplusTotal: number;
}

export interface SubscriptionTermTotalsBreakdown {
  isMixedPeriod: boolean;
  isPreed36On60Sub: boolean;
  hasMultiPhaseFeel: boolean;
  hiPlusSupportPeriod: SubscriptionPeriod;
  representativePeriod: SubscriptionPeriod;
  periodLabel: string;
  totalPrincipal: number;
  subInstantDiscount: number;
  subLotteBillingDiscount: number;
  subPrincipalDiscount: number;
  subPrepayAmount: number;
  subPrepayDiscount: number;
  subActualPrepayPaid: number;
  billedPrincipal: number;
  preedTotalAccounts: number;
  preedComboLabel: string;
  preedTermSupport: number;
  cardTermDiscount: number;
  phases: SubscriptionPhaseTotalRow[];
  phasesCombinedBeforeCashback: number;
  phasesPaidSumBeforeCashback: number;
  oneTimeCashback: number;
  subTierCashback: number;
  subExtraCashback: number;
  finalTermNetTotal: number;
  displayFinalTermNetTotal: number;
  totalTermSurplus: number;
  totalSubBenefit: number;
}

export function buildSubscriptionTermTotalsBreakdown(
  subSummary: ReturnType<typeof calculateSubscriptionSummary>
): SubscriptionTermTotalsBreakdown {
  const segs = Array.isArray(subSummary.phaseSegments) ? subSummary.phaseSegments : [];
  const isMixedPeriod = Boolean(subSummary.isMixedPeriod && segs.length >= 2);
  const isPreed36On60Sub = Boolean((subSummary as any).isPreed36On60Sub);
  const hasMultiPhaseFeel = Boolean(
    ((subSummary as any).hasMultiPhaseFeel || subSummary.isMixedPeriod) &&
      segs.length >= 2
  );
  const phases: SubscriptionPhaseTotalRow[] =
    segs.length > 0
      ? segs.map((seg) => ({
          key: seg.key,
          label: seg.label,
          startMonth: seg.startMonth,
          endMonth: seg.endMonth,
          months: seg.months,
          activeItemCount: seg.activeItemCount,
          endedItemCount: seg.endedItemCount,
          rawBaseMonthly: seg.rawBaseMonthly ?? seg.baseMonthly,
          baseMonthly: seg.baseMonthly,
          hiPlusMonthly: seg.hiPlusMonthly,
          cardDiscount: seg.cardDiscount,
          rawFinalMonthly: seg.rawFinalMonthly,
          effectiveFinalMonthly: seg.effectiveFinalMonthly,
          surplusFinalMonthly: seg.surplusFinalMonthly,
          phaseBaseTotal: seg.baseMonthly * seg.months,
          phasePaidTotal: seg.effectiveFinalMonthly * seg.months,
          phaseNetTotal: seg.rawFinalMonthly * seg.months,
          phaseSurplusTotal: seg.surplusFinalMonthly * seg.months,
        }))
      : [
          {
            key: `phase-1-${subSummary.representativePeriod}`,
            label: `${subSummary.representativePeriod}개월`,
            startMonth: 1,
            endMonth: subSummary.representativePeriod,
            months: subSummary.representativePeriod,
            activeItemCount: subSummary.displayItems.length,
            endedItemCount: 0,
            rawBaseMonthly: subSummary.rawTotalBaseMonthly ?? subSummary.totalBaseMonthly,
            baseMonthly: subSummary.totalBaseMonthly,
            hiPlusMonthly: subSummary.hiPlusMonthly,
            cardDiscount: subSummary.cardDiscount,
            rawFinalMonthly: subSummary.finalMonthlyFee,
            effectiveFinalMonthly: Math.max(0, subSummary.finalMonthlyFee),
            surplusFinalMonthly: Math.max(0, -subSummary.finalMonthlyFee),
            phaseBaseTotal: subSummary.billedPrincipal,
            phasePaidTotal:
              Math.max(0, subSummary.finalMonthlyFee) * subSummary.representativePeriod,
            phaseNetTotal:
              (subSummary as any).monthlyTermNetTotal ??
              subSummary.totalTermBillingBeforeCashback,
            phaseSurplusTotal:
              Math.max(0, -subSummary.finalMonthlyFee) * subSummary.representativePeriod,
          },
        ];

  const phasesPaidSumBeforeCashback = phases.reduce(
    (acc, p) => acc + p.phasePaidTotal,
    0
  );

  const repMonths = Math.max(0, Number(subSummary.representativePeriod) || 60);
  const hiPlusSupportPeriod: SubscriptionPeriod =
    (subSummary as any).hiPlusSupportPeriod === 36 ? 36 : repMonths === 36 ? 36 : 60;
  const preedTermSupport =
    hasMultiPhaseFeel && segs.length >= 2
      ? segs.reduce((acc, seg) => acc + seg.hiPlusMonthly * seg.months, 0)
      : Math.max(0, Number(subSummary.hiPlusMonthly) || 0) * hiPlusSupportPeriod;
  const cardTermDiscount =
    hasMultiPhaseFeel && segs.length >= 2
      ? segs.reduce((acc, seg) => acc + seg.cardDiscount * seg.months, 0)
      : Math.max(0, Number(subSummary.cardDiscount) || 0) * repMonths;

  const subPrepayAmount = Math.max(0, Number((subSummary as any).subPrepayAmount) || 0);
  const subPrepayDiscount = Math.max(
    0,
    Number((subSummary as any).subPrepayDiscount) || 0
  );
  const subActualPrepayPaid = Math.max(
    0,
    Number((subSummary as any).subActualPrepayPaid) || 0
  );

  return {
    isMixedPeriod,
    isPreed36On60Sub,
    hasMultiPhaseFeel,
    hiPlusSupportPeriod,
    representativePeriod: subSummary.representativePeriod,
    periodLabel: subSummary.periodLabel,
    totalPrincipal: subSummary.totalPrincipal,
    subInstantDiscount: subSummary.subInstantDiscount || 0,
    subLotteBillingDiscount: subSummary.subLotteBillingDiscount || 0,
    subPrincipalDiscount:
      (subSummary.subInstantDiscount || 0) + (subSummary.subLotteBillingDiscount || 0),
    subPrepayAmount,
    subPrepayDiscount,
    subActualPrepayPaid,
    billedPrincipal: subSummary.billedPrincipal,
    preedTotalAccounts: subSummary.hiSummary?.totalAccounts || 0,
    preedComboLabel: subSummary.hiSummary?.comboLabel || '',
    preedTermSupport,
    cardTermDiscount,
    phases,
    phasesCombinedBeforeCashback: subSummary.totalTermBillingBeforeCashback,
    phasesPaidSumBeforeCashback,
    oneTimeCashback: subSummary.totalSubCashback,
    subTierCashback: subSummary.subTierCashback,
    subExtraCashback: subSummary.subExtraCashback,
    finalTermNetTotal: subSummary.finalTotalFee,
    displayFinalTermNetTotal: Math.max(0, subSummary.finalTotalFee),
    totalTermSurplus: subSummary.totalTermSurplus,
    totalSubBenefit: subSummary.totalSubBenefit,
  };
}

export interface CardSpendProgressMeta {
  hasTarget: boolean;
  targetMinSpend: number;
  recognizedPreedSpend: number;
  hasSubPreedActive: boolean;
  cardDiscount: number;
  rawPct: number;
  progressPct: number;
  shortfall: number;
  surplusSpend: number;
  isSatisfied: boolean;
  statusBadgeText: string;
}

export function buildCardSpendProgressMeta(params: {
  targetMinSpend: number;
  recognizedPreedSpend: number;
  hasSubPreedActive?: boolean;
  cardDiscount?: number;
}): CardSpendProgressMeta {
  const targetMinSpend = Math.max(0, Math.round(Number(params.targetMinSpend) || 0));
  const hasSubPreedActive =
    params.hasSubPreedActive !== false && (Number(params.recognizedPreedSpend) || 0) > 0;
  const recognizedPreedSpend = hasSubPreedActive
    ? Math.max(0, Math.round(Number(params.recognizedPreedSpend) || 0))
    : 0;
  const cardDiscount = Math.max(0, Math.round(Number(params.cardDiscount) || 0));
  const hasTarget = targetMinSpend > 0;
  const rawPct = hasTarget ? Math.round((recognizedPreedSpend / targetMinSpend) * 100) : 0;
  const progressPct = hasTarget ? Math.min(100, Math.max(0, rawPct)) : 0;
  const shortfall = hasTarget ? Math.max(0, targetMinSpend - recognizedPreedSpend) : 0;
  const surplusSpend = hasTarget ? Math.max(0, recognizedPreedSpend - targetMinSpend) : 0;
  const isSatisfied = hasTarget && shortfall === 0;

  const statusBadgeText = !hasTarget
    ? '실적 조건 없음'
    : isSatisfied
    ? surplusSpend > 0
      ? `실적 100% 충족 (+월 ${surplusSpend.toLocaleString()}원)`
      : '실적 100% 자동 충족'
    : recognizedPreedSpend > 0
    ? `${progressPct}% 반영 · 잔여 월 ${shortfall.toLocaleString()}원`
    : `기준 월 ${targetMinSpend.toLocaleString()}원`;

  return {
    hasTarget,
    targetMinSpend,
    recognizedPreedSpend,
    hasSubPreedActive,
    cardDiscount,
    rawPct,
    progressPct,
    shortfall,
    surplusSpend,
    isSatisfied,
    statusBadgeText,
  };
}
