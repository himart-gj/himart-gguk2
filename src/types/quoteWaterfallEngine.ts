import {
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  GeneralPlanData,
  SubscriptionPeriod,
} from './proposal';
// ==================== v100 단계별 워터폴 · 다중약정 총액 · 카드실적 프로그레스 바 엔진 ====================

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
      label: '매장 기본 즉시할인',
      subLabel: '현장 결제 시 즉시 차감',
      amount: gen.instantDiscount,
    });
  }
  gen.extraDiscountItems.forEach((b, idx) => {
    const amt = Math.max(0, Number(b.amount) || 0);
    const desc = (b.description || '').trim() || `추가 현장 할인 ${idx + 1}`;
    if (amt > 0 || (b.description || '').trim() !== '') {
      instantRows.push({
        key: `extra-disc-${b.id || idx}`,
        label: desc,
        subLabel: '현장 추가 즉시할인',
        amount: amt,
      });
    }
  });
  if (gen.pointUsed > 0) {
    instantRows.push({
      key: 'point-used',
      label: 'L.POINT 현장 즉시 사용',
      subLabel: '보유·적립 포인트 결제 즉시 차감',
      amount: gen.pointUsed,
    });
  }
  if (!planData.hideHiPreed && gen.hiFreedSupport > 0) {
    instantRows.push({
      key: 'hipreed-support',
      label: `하이프리드 결합 즉시 선지원 (${gen.comboLabel || `${gen.hiFreedAccounts}구좌`})`,
      subLabel: '당일 결제금에서 즉시 차감 · 만기 시 납입금 100% 환급',
      amount: gen.hiFreedSupport,
      badge: '즉시 선지원',
    });
  }

  const totalInstantDeduct = gen.totalStep1InstantDiscount + gen.hiFreedSupport;

  const postBenefitRows: GeneralWaterfallRow[] = [];
  if (gen.tierCashback > 0) {
    postBenefitRows.push({
      key: 'tier-cashback',
      label:
        cardType && cardType !== '미정'
          ? `구매 금액대 캐시백 (${cardType})`
          : '구매 금액대 캐시백',
      subLabel: '결제 완료 후 카드사·매장 환급',
      amount: gen.tierCashback,
    });
  }
  if (gen.extraCashback > 0) {
    postBenefitRows.push({
      key: 'extra-cashback',
      label: '배송 익월 추가 캐시백',
      subLabel: '배송 완료 익월 말 입금·환급',
      amount: gen.extraCashback,
    });
  }
  gen.extraEtcItems.forEach((b, idx) => {
    const amt = Math.max(0, Number(b.amount) || 0);
    const desc = (b.description || '').trim() || `추가 사후 혜택 ${idx + 1}`;
    if (amt > 0 || (b.description || '').trim() !== '') {
      postBenefitRows.push({
        key: `extra-etc-${b.id || idx}`,
        label: desc,
        subLabel: '결제·배송 후 추후 수령 혜택',
        amount: amt,
      });
    }
  });
  if (gen.remainingPoints > 0) {
    postBenefitRows.push({
      key: 'remaining-points',
      label: 'L.POINT 추후 적립',
      subLabel:
        gen.pointUsed > 0
          ? `총 적립 ${gen.earnedPoints.toLocaleString()}P 중 즉시사용 제외 잔여분`
          : '배송 완료 후 L.POINT 적립',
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
  representativePeriod: SubscriptionPeriod;
  periodLabel: string;
  totalPrincipal: number;
  subInstantDiscount: number;
  subLotteBillingDiscount: number;
  subPrincipalDiscount: number;
  billedPrincipal: number;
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
            baseMonthly: subSummary.totalBaseMonthly,
            hiPlusMonthly: subSummary.hiPlusMonthly,
            cardDiscount: subSummary.cardDiscount,
            rawFinalMonthly: subSummary.finalMonthlyFee,
            effectiveFinalMonthly: Math.max(0, subSummary.finalMonthlyFee),
            surplusFinalMonthly: Math.max(0, -subSummary.finalMonthlyFee),
            phaseBaseTotal: subSummary.billedPrincipal,
            phasePaidTotal:
              Math.max(0, subSummary.finalMonthlyFee) * subSummary.representativePeriod,
            phaseNetTotal: subSummary.totalTermBillingBeforeCashback,
            phaseSurplusTotal:
              Math.max(0, -subSummary.finalMonthlyFee) * subSummary.representativePeriod,
          },
        ];

  const phasesPaidSumBeforeCashback = phases.reduce(
    (acc, p) => acc + p.phasePaidTotal,
    0
  );

  return {
    isMixedPeriod,
    representativePeriod: subSummary.representativePeriod,
    periodLabel: subSummary.periodLabel,
    totalPrincipal: subSummary.totalPrincipal,
    subInstantDiscount: subSummary.subInstantDiscount || 0,
    subLotteBillingDiscount: subSummary.subLotteBillingDiscount || 0,
    subPrincipalDiscount:
      (subSummary.subInstantDiscount || 0) + (subSummary.subLotteBillingDiscount || 0),
    billedPrincipal: subSummary.billedPrincipal,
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
  const hasSubPreedActive = params.hasSubPreedActive !== false && (Number(params.recognizedPreedSpend) || 0) > 0;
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
      ? `실적 100% 충족 (+월 ${surplusSpend.toLocaleString()}원 여유)`
      : '실적 100% 자동 충족 완료'
    : recognizedPreedSpend > 0
    ? `${progressPct}% 자동 반영 · 잔여 월 ${shortfall.toLocaleString()}원`
    : `목표 실적 월 ${targetMinSpend.toLocaleString()}원`;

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
