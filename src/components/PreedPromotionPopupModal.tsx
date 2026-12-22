import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AFFILIATE_CARDS,
  AffiliateCardId,
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  getHiPlusUnitMonthlySupport,
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  HI_PLUS_PLANS,
  HiPlusCounts,
  HiPlusKey,
  HiPlusPayoutMethod,
  HiPlusPlanSpec,
  MAX_FREED_ACCOUNTS,
  normalizeAffiliateCardId,
  normalizeSelectedCardTierId,
  SubscriptionPhaseSegment,
  WOONGJIN_PLAN_FREED_PLANS,
} from '../types/proposal';

export type PreedPromoVariant = 'hiplus' | 'woongjin';
export type LottePromoCardUsageMode = 'use_card' | 'no_card';
export type PreedPromoRecommendationKind = 'card_spend_met' | 'max_saving';

export interface LottePlanPromoContext {
  isPlanApplied: boolean;
  spendManwon: number;
  cardUsageMode: LottePromoCardUsageMode;
}

export interface PreedPromoSelectOptions {
  cardUsageMode?: LottePromoCardUsageMode;
  autoActivateSubCard?: boolean;
}

export interface PreedPromoCardFallbackSource {
  selectedCardId?: AffiliateCardId;
  selectedCardTierId?: string;
  subLotteBilling5p?: boolean;
}

export interface PreedPromoTierRow {
  count: number;
  monthlySupport: number;
  totalSupport: number;
  monthlyDeposit: number;
  totalDeposit: number;
}

export interface PreedPromoRowRecommendation {
  kind: PreedPromoRecommendationKind;
  badgeLabel: string;
  starOnDeposit: boolean;
}

export interface WoongjinRowBenefitDisplay {
  benefitPrimary: string;
  benefitSub: string;
  depositPrimary: string;
  depositSub: string;
  isWaiverOnly: boolean;
  extraBillingDiscount: number;
  netEffectiveDeposit36: number;
}

export interface PreedPromoQuickPreviewSummary {
  quoteMode: 'subscription' | 'hybrid';
  tierKey: HiPlusKey;
  planName: string;
  planCode: string;
  count: number;
  comboLabel: string;
  periodLabel: string;
  representativePeriod: number;
  supportPeriodMonths: number;
  isPreed36On60Sub: boolean;
  hasMultiPhaseFeel: boolean;
  phaseSegments: SubscriptionPhaseSegment[];
  finalMonthlyFee: number;
  isSurplusZone: boolean;
  monthlySurplus: number;
  finalSubTotalFee: number;
  generalPayPrice: number;
  generalNetPrice: number;
  generalTotalSum: number;
  hybridCombinedNetTotal: number;
  subItemCount: number;
  rawBaseMonthly: number;
  billedBaseMonthly: number;
  monthlyBaseReduction: number;
  monthlyPreedSupport: number;
  hasActiveCard: boolean;
  autoActivatedCard: boolean;
  cardName: string;
  cardBenefitLabel: string;
  cardMinSpendShort: string;
  monthlyCardDiscount: number;
  totalOneTimeSubCashback: number;
  totalMonthlyDiscount: number;
  monthlyDeposit: number;
  depositMonths: number;
  deferMonths: number;
  maturityMonths: number;
  subMaturityRefund: number;
  generalPreedMaturityRefund: number;
  combinedMaturityRefund: number;
}

export function getPreedPromoPlans(
  variant: PreedPromoVariant
): HiPlusPlanSpec[] {
  return variant === 'woongjin' ? WOONGJIN_PLAN_FREED_PLANS : HI_PLUS_PLANS;
}

export function getHiPlusCardSpendRecommendedCount(tierKey: HiPlusKey): number {
  if (tierKey === 'hi72') return 8; // 8 * 40,000 = 320,000원 (32만원)
  if (tierKey === 'hi90') return 6; // 6 * 50,000 = 300,000원 (30만원)
  return 5; // 5 * 60,000 = 300,000원 (30만원)
}

export function isHiPlusCardSpendMetCounts(
  counts?: Partial<HiPlusCounts> | null
): boolean {
  const c72 = Math.max(0, Math.floor(Number(counts?.hi72) || 0));
  const c90 = Math.max(0, Math.floor(Number(counts?.hi90) || 0));
  const c108 = Math.max(0, Math.floor(Number(counts?.hi108) || 0));
  if (c72 >= getHiPlusCardSpendRecommendedCount('hi72')) return true;
  if (c90 >= getHiPlusCardSpendRecommendedCount('hi90')) return true;
  if (c108 >= getHiPlusCardSpendRecommendedCount('hi108')) return true;
  const totalMonthlyDeposit = c72 * 40_000 + c90 * 50_000 + c108 * 60_000;
  return totalMonthlyDeposit >= 300_000;
}

export function getPreedPromoRowRecommendation(params: {
  variant: PreedPromoVariant;
  tierKey: HiPlusKey;
  count: number;
}): PreedPromoRowRecommendation | null {
  const { variant, tierKey, count } = params;
  if (count === MAX_FREED_ACCOUNTS) {
    return {
      kind: 'max_saving',
      badgeLabel: '★ 추천 최대 적립구간',
      starOnDeposit: false,
    };
  }
  if (
    variant === 'hiplus' &&
    count === getHiPlusCardSpendRecommendedCount(tierKey)
  ) {
    return {
      kind: 'card_spend_met',
      badgeLabel: '★ 추천 카드 사용실적충족',
      starOnDeposit: true,
    };
  }
  return null;
}

export function applyHiPlusPromoWithCardRule<
  T extends {
    hideSubPreed?: boolean;
    hiPlusCounts?: HiPlusCounts;
    selectedCardId?: AffiliateCardId;
    selectedCardTierId?: string;
    subLotteBilling5p?: boolean;
    subAutoTierCashback?: boolean;
    countPreedTowardCardSpend?: boolean;
    hiPlusPayoutMethod?: HiPlusPayoutMethod;
  }
>(
  prev: T,
  nextCounts: HiPlusCounts,
  options?: PreedPromoSelectOptions,
  fallbackCardSource?: PreedPromoCardFallbackSource | null
): T {
  const shouldActivateCard =
    options?.autoActivateSubCard ?? isHiPlusCardSpendMetCounts(nextCounts);

  if (!shouldActivateCard) {
    return {
      ...prev,
      hideSubPreed: false,
      hiPlusCounts: { ...nextCounts },
    };
  }

  const curCardId = normalizeAffiliateCardId(prev.selectedCardId);
  const curCardSpec = AFFILIATE_CARDS.find((c) => c.id === curCardId);
  if (curCardSpec && curCardSpec.tiers.length > 0) {
    const validTierId =
      normalizeSelectedCardTierId(curCardId, prev.selectedCardTierId) ||
      curCardSpec.tiers[0].id;
    return {
      ...prev,
      hideSubPreed: false,
      hiPlusCounts: { ...nextCounts },
      selectedCardId: curCardId,
      selectedCardTierId: validTierId,
      countPreedTowardCardSpend: true,
    };
  }

  const fallbackCardId = normalizeAffiliateCardId(
    fallbackCardSource?.selectedCardId
  );
  const fallbackCardSpec = AFFILIATE_CARDS.find((c) => c.id === fallbackCardId);
  if (fallbackCardSpec && fallbackCardSpec.tiers.length > 0) {
    const validTierId =
      normalizeSelectedCardTierId(
        fallbackCardId,
        fallbackCardSource?.selectedCardTierId
      ) || fallbackCardSpec.tiers[0].id;
    return {
      ...prev,
      hideSubPreed: false,
      hiPlusCounts: { ...nextCounts },
      selectedCardId: fallbackCardId,
      selectedCardTierId: validTierId,
      subLotteBilling5p:
        fallbackCardId === 'lotte'
          ? Boolean(fallbackCardSource?.subLotteBilling5p ?? true)
          : false,
      subAutoTierCashback: prev.subAutoTierCashback ?? true,
      countPreedTowardCardSpend: true,
    };
  }

  const defaultLotte =
    AFFILIATE_CARDS.find((c) => c.id === 'lotte') || AFFILIATE_CARDS[0];
  const defaultTierId = defaultLotte?.tiers?.[0]?.id || 'lotte-30';

  return {
    ...prev,
    hideSubPreed: false,
    hiPlusCounts: { ...nextCounts },
    selectedCardId: (defaultLotte?.id || 'lotte') as AffiliateCardId,
    selectedCardTierId: defaultTierId,
    subLotteBilling5p: (defaultLotte?.id || 'lotte') === 'lotte',
    subAutoTierCashback: prev.subAutoTierCashback ?? true,
    countPreedTowardCardSpend: true,
    hiPlusPayoutMethod: prev.hiPlusPayoutMethod || 'card_bank',
  };
}

export function simulatePreedPromoPreview(params: {
  quoteState: Record<string, any>;
  tierKey: HiPlusKey;
  count: number;
  fallbackCardSource?: PreedPromoCardFallbackSource | null;
}): PreedPromoQuickPreviewSummary {
  const { quoteState, tierKey, fallbackCardSource } = params;
  const safeCount = Math.max(
    1,
    Math.min(MAX_FREED_ACCOUNTS, Math.floor(Number(params.count) || 1))
  );
  const nextCounts: HiPlusCounts = {
    hi72: tierKey === 'hi72' ? safeCount : 0,
    hi90: tierKey === 'hi90' ? safeCount : 0,
    hi108: tierKey === 'hi108' ? safeCount : 0,
  };

  const hadCardBefore =
    normalizeAffiliateCardId(quoteState?.selectedCardId) !== 'none';
  const shouldAutoActivate = isHiPlusCardSpendMetCounts(nextCounts);

  const simulatedState = applyHiPlusPromoWithCardRule(
    (quoteState || {}) as any,
    nextCounts,
    { autoActivateSubCard: shouldAutoActivate },
    fallbackCardSource
  );

  const quoteMode: 'subscription' | 'hybrid' =
    simulatedState?.quoteMode === 'hybrid' ? 'hybrid' : 'subscription';

  const subSummary = calculateSubscriptionSummary(simulatedState as any);
  const genSummary =
    quoteMode === 'hybrid'
      ? calculateGeneralPurchaseSummary(simulatedState as any)
      : null;
  const genPreedSummary =
    quoteMode === 'hybrid'
      ? calculateGeneralHiPreedSummary(
          simulatedState?.generalHiPreedCounts,
          Boolean(simulatedState?.hideHiPreed)
        )
      : null;

  const planSpec =
    HI_PLUS_PLANS.find((p) => p.id === tierKey) || HI_PLUS_PLANS[0];
  const hiSummary = subSummary.hiSummary;
  const finalMonthlyFee = Number(subSummary.finalMonthlyFee) || 0;
  const finalSubTotalFee = Number(subSummary.finalTotalFee) || 0;
  const surplusMeta = getSubscriptionSurplusMeta(
    finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );

  const rawBaseMonthly =
    typeof subSummary.rawTotalBaseMonthly === 'number'
      ? subSummary.rawTotalBaseMonthly
      : Number(subSummary.totalBaseMonthly) || 0;
  const billedBaseMonthly = Number(subSummary.totalBaseMonthly) || 0;
  const monthlyBaseReduction = Math.max(0, rawBaseMonthly - billedBaseMonthly);
  const monthlyPreedSupport = Math.max(0, Number(subSummary.hiPlusMonthly) || 0);
  const monthlyCardDiscount = Math.max(0, Number(subSummary.cardDiscount) || 0);
  const hasActiveCard =
    monthlyCardDiscount > 0 &&
    Boolean(subSummary.currentCard) &&
    Boolean(subSummary.currentCardTier);

  const cardBenefitRaw = getSubCardBenefitLabel(subSummary.currentCard);
  const cardBenefitShort =
    cardBenefitRaw === '캐시백(현금입금)' ? '캐시백' : '청구할인';

  const generalPayPrice = genSummary ? Number(genSummary.payPrice) || 0 : 0;
  const generalNetPrice = genSummary ? Number(genSummary.rawNet) || 0 : 0;
  const generalTotalSum = genSummary ? Number(genSummary.sum) || 0 : 0;
  const hybridCombinedNetTotal =
    quoteMode === 'hybrid' ? generalNetPrice + finalSubTotalFee : finalSubTotalFee;

  const subMaturityRefund =
    Math.max(0, Number(hiSummary?.totalMaturityRefund) || 0) ||
    planSpec.maturityRefund * safeCount;
  const generalPreedMaturityRefund = genPreedSummary
    ? Math.max(0, Number(genPreedSummary.totalMaturityRefund) || 0)
    : 0;

  return {
    quoteMode,
    tierKey,
    planName: planSpec.name,
    planCode: planSpec.planCode,
    count: safeCount,
    comboLabel: `${planSpec.name} × ${safeCount}개`,
    periodLabel: subSummary.periodLabel || '60개월',
    representativePeriod: Number(subSummary.representativePeriod) || 60,
    supportPeriodMonths: Number(subSummary.effectiveHiPlusPeriod) || 60,
    isPreed36On60Sub: Boolean(subSummary.isPreed36On60Sub),
    hasMultiPhaseFeel:
      Boolean(subSummary.hasMultiPhaseFeel || subSummary.isMixedPeriod) &&
      Array.isArray(subSummary.phaseSegments) &&
      subSummary.phaseSegments.length >= 2,
    phaseSegments: Array.isArray(subSummary.phaseSegments)
      ? subSummary.phaseSegments
      : [],
    finalMonthlyFee,
    isSurplusZone: surplusMeta.isSurplusZone,
    monthlySurplus: surplusMeta.monthlySurplus,
    finalSubTotalFee,
    generalPayPrice,
    generalNetPrice,
    generalTotalSum,
    hybridCombinedNetTotal,
    subItemCount: Array.isArray(subSummary.displayItems)
      ? subSummary.displayItems.length
      : 1,
    rawBaseMonthly,
    billedBaseMonthly,
    monthlyBaseReduction,
    monthlyPreedSupport,
    hasActiveCard,
    autoActivatedCard: !hadCardBefore && hasActiveCard,
    cardName:
      subSummary.currentCard?.shortName ||
      subSummary.currentCard?.name ||
      '제휴카드',
    cardBenefitLabel: cardBenefitShort,
    cardMinSpendShort: subSummary.currentCardTier?.minSpendShort || '',
    monthlyCardDiscount,
    totalOneTimeSubCashback: Math.max(
      0,
      Number(subSummary.totalSubCashback) || 0
    ),
    totalMonthlyDiscount:
      monthlyBaseReduction + monthlyPreedSupport + monthlyCardDiscount,
    monthlyDeposit:
      Math.max(0, Number(hiSummary?.totalMonthlyDeposit) || 0) ||
      planSpec.monthlyDeposit1to90 * safeCount,
    depositMonths: planSpec.depositMonths || 90,
    deferMonths: planSpec.deferMonths || 30,
    maturityMonths:
      (planSpec.depositMonths || 90) + (planSpec.deferMonths || 30),
    subMaturityRefund,
    generalPreedMaturityRefund,
    combinedMaturityRefund: subMaturityRefund + generalPreedMaturityRefund,
  };
}

export function resolveLotteMatchingTierKey(
  ctx?: LottePlanPromoContext | null
): HiPlusKey {
  if (!ctx || !ctx.isPlanApplied) return 'hi72';
  if (ctx.spendManwon >= 200) return 'hi108';
  if (ctx.spendManwon >= 120) return 'hi90';
  return 'hi72';
}

export function resolveLottePlanMonthlyCharge(
  ctx?: LottePlanPromoContext | null,
  fallbackUnitSupport = 20_000
): number {
  if (!ctx) return fallbackUnitSupport;
  if (!ctx.isPlanApplied) return 0;
  if (ctx.spendManwon >= 200) return 30_000;
  if (ctx.spendManwon >= 120) return 25_000;
  if (ctx.spendManwon > 0) return 20_000;
  return fallbackUnitSupport;
}

export function resolveLottePlanCodeLabelByCharge(charge: number): string {
  if (charge >= 30_000) return '108';
  if (charge >= 25_000) return '90';
  return '72';
}

export function resolveDefaultPromoTierKey(
  counts?: Partial<HiPlusCounts> | null,
  fallbackTier: HiPlusKey = 'hi72'
): HiPlusKey {
  const c72 = Math.max(0, Math.floor(Number(counts?.hi72) || 0));
  const c90 = Math.max(0, Math.floor(Number(counts?.hi90) || 0));
  const c108 = Math.max(0, Math.floor(Number(counts?.hi108) || 0));
  if (c72 > 0 && c90 === 0 && c108 === 0) return 'hi72';
  if (c90 > 0 && c72 === 0 && c108 === 0) return 'hi90';
  if (c108 > 0 && c72 === 0 && c90 === 0) return 'hi108';
  if (c72 > 0) return 'hi72';
  if (c90 > 0) return 'hi90';
  if (c108 > 0) return 'hi108';
  return fallbackTier;
}

export function describeWoongjinRowBenefit(params: {
  monthlySupport: number;
  monthlyDeposit: number;
  cardUsageMode: LottePromoCardUsageMode;
  isPlanApplied: boolean;
  planMonthlyCharge: number;
}): WoongjinRowBenefitDisplay {
  const {
    monthlySupport,
    monthlyDeposit,
    cardUsageMode,
    isPlanApplied,
    planMonthlyCharge,
  } = params;
  const netEffectiveDeposit36 = Math.max(0, monthlyDeposit - monthlySupport);

  if (cardUsageMode === 'use_card') {
    return {
      benefitPrimary: `월 ${monthlySupport.toLocaleString()}원 지원`,
      benefitSub: '',
      depositPrimary: `월 ${monthlyDeposit.toLocaleString()}원`,
      depositSub: `36개월 체감 월 ${netEffectiveDeposit36.toLocaleString()}원`,
      isWaiverOnly: false,
      extraBillingDiscount: 0,
      netEffectiveDeposit36,
    };
  }

  if (isPlanApplied && planMonthlyCharge > 0) {
    if (monthlySupport === planMonthlyCharge) {
      return {
        benefitPrimary: '청구금 무마',
        benefitSub: '미사용 청구 0원',
        depositPrimary: `월 ${monthlyDeposit.toLocaleString()}원`,
        depositSub: '',
        isWaiverOnly: true,
        extraBillingDiscount: 0,
        netEffectiveDeposit36,
      };
    }
    if (monthlySupport > planMonthlyCharge) {
      const extra = monthlySupport - planMonthlyCharge;
      return {
        benefitPrimary: `월 ${extra.toLocaleString()}원 청구할인`,
        benefitSub: '청구금 무마 포함',
        depositPrimary: `월 ${monthlyDeposit.toLocaleString()}원`,
        depositSub: '',
        isWaiverOnly: false,
        extraBillingDiscount: extra,
        netEffectiveDeposit36,
      };
    }
    const remaining = planMonthlyCharge - monthlySupport;
    return {
      benefitPrimary: `월 ${monthlySupport.toLocaleString()}원 상쇄`,
      benefitSub: `잔여 청구 ${remaining.toLocaleString()}원`,
      depositPrimary: `월 ${monthlyDeposit.toLocaleString()}원`,
      depositSub: '',
      isWaiverOnly: false,
      extraBillingDiscount: 0,
      netEffectiveDeposit36,
    };
  }

  return {
    benefitPrimary: `월 ${monthlySupport.toLocaleString()}원 청구할인`,
    benefitSub: '',
    depositPrimary: `월 ${monthlyDeposit.toLocaleString()}원`,
    depositSub: '',
    isWaiverOnly: false,
    extraBillingDiscount: monthlySupport,
    netEffectiveDeposit36,
  };
}

export function buildPreedPromoTierRows(params: {
  variant: PreedPromoVariant;
  tierKey: HiPlusKey;
  supportPeriodMonths?: number;
  maxCount?: number;
}): {
  plan: HiPlusPlanSpec;
  unitMonthlySupport: number;
  effectiveSupportMonths: number;
  rows: PreedPromoTierRow[];
} {
  const plans = getPreedPromoPlans(params.variant);
  const plan = plans.find((p) => p.id === params.tierKey) || plans[0];
  const effectiveSupportMonths =
    params.variant === 'woongjin'
      ? 36
      : params.supportPeriodMonths === 36 ||
        params.supportPeriodMonths === 48 ||
        params.supportPeriodMonths === 60
      ? params.supportPeriodMonths
      : 60;
  const unitMonthlySupport =
    params.variant === 'woongjin'
      ? plan.monthlySupport36
      : getHiPlusUnitMonthlySupport(plan, effectiveSupportMonths);
  const limit = Math.max(
    1,
    Math.min(MAX_FREED_ACCOUNTS, Math.floor(params.maxCount || MAX_FREED_ACCOUNTS))
  );

  const rows: PreedPromoTierRow[] = [];
  for (let count = 1; count <= limit; count += 1) {
    rows.push({
      count,
      monthlySupport: unitMonthlySupport * count,
      totalSupport: plan.totalSupport * count,
      monthlyDeposit: plan.monthlyDeposit1to90 * count,
      totalDeposit: plan.maturityRefund * count,
    });
  }

  return {
    plan,
    unitMonthlySupport,
    effectiveSupportMonths,
    rows,
  };
}

function formatManwonClean(won: number): string {
  if (won % 1_000 === 0) {
    return `${(won / 10_000).toLocaleString()}만`;
  }
  return `${won.toLocaleString()}원`;
}

function formatMaturityManwon(won: number): string {
  if (won > 0 && won % 10_000 === 0) {
    return `${(won / 10_000).toLocaleString()}만원`;
  }
  return `${won.toLocaleString()}원`;
}

export interface PreedPromoQuickPreviewModalProps {
  summary: PreedPromoQuickPreviewSummary;
  isCurrentActive?: boolean;
  maxSelectableCount?: number;
  onStepCount?: (nextCount: number) => void;
  onClose: () => void;
  onApply: () => void;
}

export const PreedPromoQuickPreviewModal: React.FC<
  PreedPromoQuickPreviewModalProps
> = ({
  summary,
  isCurrentActive = false,
  maxSelectableCount = MAX_FREED_ACCOUNTS,
  onStepCount,
  onClose,
  onApply,
}) => {
  const canStepPrev = Boolean(onStepCount) && summary.count > 1;
  const canStepNext =
    Boolean(onStepCount) && summary.count < maxSelectableCount;

  return (
    <div
      className="no-print fixed inset-0 z-[85] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${summary.planName} ${summary.count}개 적용 미리보기`}
      data-testid="preed-promo-quick-preview-modal"
    >
      <div
        className="w-full max-w-[430px] max-h-[90dvh] flex flex-col rounded-2xl bg-[#FDFEFF] dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 shadow-2xl overflow-hidden text-[#131924] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 간결 헤더 + 갯수 바로 넘기기 */}
        <div className="px-4 py-3 bg-[#F4F6F9] dark:bg-slate-800/90 border-b border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#131924] dark:bg-slate-700 text-white text-[10px] font-extrabold tracking-tight whitespace-nowrap">
                미리보기
              </span>
              <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 tabular-nums whitespace-nowrap">
                약정 {summary.periodLabel}
              </span>
            </div>
            <h4 className="text-sm sm:text-[15px] font-black text-[#131924] dark:text-white tracking-tight mt-0.5 break-keep">
              {summary.planName} · {summary.count}개 적용 시
            </h4>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onStepCount && maxSelectableCount > 1 && (
              <div className="inline-flex items-center rounded-lg bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 p-0.5 mr-0.5">
                <button
                  type="button"
                  disabled={!canStepPrev}
                  onClick={() => canStepPrev && onStepCount(summary.count - 1)}
                  aria-label="이전 구좌 수 미리보기"
                  className="p-1 rounded-md text-[#131924] dark:text-slate-200 hover:bg-[#F4F6F9] dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-[11px] font-black tabular-nums text-[#131924] dark:text-white whitespace-nowrap">
                  {summary.count}개
                </span>
                <button
                  type="button"
                  disabled={!canStepNext}
                  onClick={() => canStepNext && onStepCount(summary.count + 1)}
                  aria-label="다음 구좌 수 미리보기"
                  className="p-1 rounded-md text-[#131924] dark:text-slate-200 hover:bg-[#F4F6F9] dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="미리보기 닫기"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 본문 3단 핵심 요약: ① 최종 금액 · ② 월 할인 내역 · ③ 내 돈 입금해 모이는 돈 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3.5 space-y-3.5">
          {/* ① 최종 얼마인가요? */}
          <div className="pb-3.5 border-b border-[#E5E7EB] dark:border-slate-700/80">
            {summary.quoteMode === 'subscription' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#4B5563] dark:text-slate-300">
                    최종 월 체감 구독료
                  </span>
                  <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 tabular-nums">
                    원 구독료 월 {summary.rawBaseMonthly.toLocaleString()}원
                  </span>
                </div>

                {summary.hasMultiPhaseFeel ? (
                  <div className="space-y-1 pt-0.5">
                    {summary.phaseSegments.map((seg) => (
                      <div
                        key={`pv-seg-${seg.key}`}
                        className="flex items-baseline justify-between gap-2 tabular-nums"
                      >
                        <span className="text-xs font-bold text-[#374151] dark:text-slate-300">
                          {seg.startMonth}~{seg.endMonth}개월
                        </span>
                        <span className="text-lg sm:text-xl font-black text-[#E60012] dark:text-[#FF4D5A]">
                          {seg.surplusFinalMonthly > 0
                            ? `월 0원 (+${seg.surplusFinalMonthly.toLocaleString()}원 입금)`
                            : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <span className="text-2xl sm:text-[28px] font-black text-[#E60012] dark:text-[#FF4D5A] tabular-nums tracking-tight leading-none">
                      {summary.isSurplusZone
                        ? '월 0원'
                        : `월 ${Math.max(0, summary.finalMonthlyFee).toLocaleString()}원`}
                    </span>
                    {summary.monthlySurplus > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#E60012] text-white text-[11px] font-extrabold tabular-nums whitespace-nowrap">
                        +매월 {summary.monthlySurplus.toLocaleString()}원 초과 입금
                      </span>
                    )}
                  </div>
                )}

                <div className="text-[11.5px] font-semibold text-[#4B5563] dark:text-slate-300 tabular-nums break-keep">
                  {summary.finalSubTotalFee < 0
                    ? `약정 총액 기준 ${Math.abs(summary.finalSubTotalFee).toLocaleString()}원 플러스 혜택`
                    : `약정 ${summary.periodLabel} 총 체감가 ${summary.finalSubTotalFee.toLocaleString()}원`}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#F4F6F9] dark:bg-slate-800/80 px-3 py-2.5 min-w-0">
                    <div className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300">
                      구독 월 체감가
                    </div>
                    {summary.hasMultiPhaseFeel ? (
                      <div className="mt-1 space-y-0.5 tabular-nums">
                        {summary.phaseSegments.map((seg) => (
                          <div
                            key={`hyb-pv-${seg.key}`}
                            className="text-[11px] font-black text-[#E60012] dark:text-[#FF4D5A] leading-tight"
                          >
                            {seg.startMonth}~{seg.endMonth}M:{' '}
                            {seg.surplusFinalMonthly > 0
                              ? `0원(+${formatManwonClean(seg.surplusFinalMonthly)})`
                              : `${seg.effectiveFinalMonthly.toLocaleString()}원`}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 text-base sm:text-lg font-black text-[#E60012] dark:text-[#FF4D5A] tabular-nums leading-tight">
                        {summary.isSurplusZone
                          ? '월 0원'
                          : `월 ${Math.max(0, summary.finalMonthlyFee).toLocaleString()}원`}
                      </div>
                    )}
                    <div className="mt-0.5 text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 tabular-nums">
                      {summary.monthlySurplus > 0
                        ? `+월 ${summary.monthlySurplus.toLocaleString()}원 입금`
                        : `원 구독료 월 ${summary.rawBaseMonthly.toLocaleString()}원`}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F4F6F9] dark:bg-slate-800/80 px-3 py-2.5 min-w-0">
                    <div className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300">
                      일반 최종 혜택가
                    </div>
                    <div className="mt-1 text-base sm:text-lg font-black text-[#131924] dark:text-white tabular-nums leading-tight">
                      {summary.generalNetPrice.toLocaleString()}원
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 tabular-nums">
                      결제가 {summary.generalPayPrice.toLocaleString()}원
                    </div>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2 pt-0.5 flex-wrap">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-[#131924] dark:text-white">
                      일반 + 구독 통합 최종 합계
                    </div>
                    <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 tabular-nums break-keep">
                      {summary.finalSubTotalFee < 0
                        ? `일반 ${summary.generalNetPrice.toLocaleString()}원 − 구독 초과입금 ${Math.abs(
                            summary.finalSubTotalFee
                          ).toLocaleString()}원`
                        : `일반 ${summary.generalNetPrice.toLocaleString()}원 + 구독 총 체감 ${summary.finalSubTotalFee.toLocaleString()}원`}
                    </div>
                  </div>
                  <span className="text-xl sm:text-2xl font-black text-[#E60012] dark:text-[#FF4D5A] tabular-nums ml-auto">
                    {summary.hybridCombinedNetTotal.toLocaleString()}원
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* ② 월 어떻게 할인되나요? */}
          <div className="space-y-2 pb-3.5 border-b border-[#E5E7EB] dark:border-slate-700/80">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#131924] dark:text-white">
                월 할인 내역
              </span>
              <span className="text-[11px] font-extrabold text-[#131924] dark:text-slate-200 tabular-nums">
                매월 총 -{summary.totalMonthlyDiscount.toLocaleString()}원
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2 text-[#4B5563] dark:text-slate-300">
                <span className="font-semibold break-keep">
                  원래 월 구독료 ({summary.subItemCount}품목)
                </span>
                <span className="font-bold text-[#131924] dark:text-white tabular-nums whitespace-nowrap">
                  월 {summary.rawBaseMonthly.toLocaleString()}원
                </span>
              </div>

              {summary.monthlyBaseReduction > 0 && (
                <div className="flex items-center justify-between gap-2 text-[#374151] dark:text-slate-200">
                  <span className="font-semibold break-keep">
                    (-) 선납 · 즉시 · 5% 월 차감
                  </span>
                  <span className="font-extrabold text-[#131924] dark:text-white tabular-nums whitespace-nowrap">
                    -월 {summary.monthlyBaseReduction.toLocaleString()}원
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-[#131924] dark:text-white">
                <span className="font-bold break-keep">
                  (-) {summary.comboLabel} 지원
                  {summary.isPreed36On60Sub ? ' (1~36개월)' : ''}
                </span>
                <span className="font-black text-[#E60012] dark:text-[#FF4D5A] tabular-nums whitespace-nowrap">
                  -월 {summary.monthlyPreedSupport.toLocaleString()}원
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[#374151] dark:text-slate-200">
                <span className="font-semibold break-keep flex items-center gap-1 flex-wrap">
                  <span>
                    (-){' '}
                    {summary.hasActiveCard
                      ? `${summary.cardName} (${summary.cardBenefitLabel}${
                          summary.cardMinSpendShort
                            ? ` · ${summary.cardMinSpendShort}`
                            : ''
                        })`
                      : '제휴카드 할인'}
                  </span>
                  {summary.autoActivatedCard && (
                    <span className="px-1.5 py-0.2 rounded bg-[#F4F6F9] dark:bg-slate-700 text-[#131924] dark:text-slate-100 text-[10px] font-extrabold whitespace-nowrap">
                      실적충족 자동반영
                    </span>
                  )}
                </span>
                <span className="font-extrabold text-[#131924] dark:text-white tabular-nums whitespace-nowrap">
                  {summary.hasActiveCard
                    ? `-월 ${summary.monthlyCardDiscount.toLocaleString()}원`
                    : '미적용'}
                </span>
              </div>

              {summary.totalOneTimeSubCashback > 0 && (
                <div className="flex items-center justify-between gap-2 text-[#4B5563] dark:text-slate-300 pt-0.5">
                  <span className="font-semibold break-keep">
                    (-) 추가 일시 캐시백 (총 체감가 반영)
                  </span>
                  <span className="font-bold text-[#131924] dark:text-white tabular-nums whitespace-nowrap">
                    -{summary.totalOneTimeSubCashback.toLocaleString()}원
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ③ 내 돈 입금해서 모이는 돈 (만기 100% 환급 적립금) */}
          <div className="rounded-xl bg-[#F4F6F9] dark:bg-slate-800/85 p-3.5 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-extrabold text-[#131924] dark:text-white">
                  내 돈 입금해 모이는 돈 (100% 환급)
                </div>
                <div className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-300 mt-0.5">
                  {summary.maturityMonths}회 만기 해약 시 납입원금 전액 환급
                </div>
              </div>
              <span className="text-xl sm:text-2xl font-black text-[#131924] dark:text-white tabular-nums ml-auto">
                {formatMaturityManwon(summary.subMaturityRefund)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-lg bg-[#FDFEFF] dark:bg-slate-900/80 px-2 py-2 border border-[#E2E8F0] dark:border-slate-700">
                <div className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400">
                  1~{summary.depositMonths}회 입금
                </div>
                <div className="text-[11.5px] sm:text-xs font-extrabold text-[#131924] dark:text-white tabular-nums mt-0.5 whitespace-nowrap">
                  월 {summary.monthlyDeposit.toLocaleString()}원
                </div>
              </div>
              <div className="rounded-lg bg-[#FDFEFF] dark:bg-slate-900/80 px-2 py-2 border border-[#E2E8F0] dark:border-slate-700">
                <div className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400">
                  {summary.depositMonths + 1}~{summary.maturityMonths}회 거치
                </div>
                <div className="text-[11.5px] sm:text-xs font-extrabold text-[#131924] dark:text-white tabular-nums mt-0.5 whitespace-nowrap">
                  월 0원
                </div>
              </div>
              <div className="rounded-lg bg-[#FDFEFF] dark:bg-slate-900/80 px-2 py-2 border border-[#CBD5E1] dark:border-slate-600">
                <div className="text-[10px] font-bold text-[#131924] dark:text-slate-200">
                  {summary.maturityMonths}회 만기금
                </div>
                <div className="text-[11.5px] sm:text-xs font-black text-[#E60012] dark:text-[#FF4D5A] tabular-nums mt-0.5 whitespace-nowrap">
                  {formatMaturityManwon(summary.subMaturityRefund)}
                </div>
              </div>
            </div>

            {summary.generalPreedMaturityRefund > 0 && (
              <div className="pt-1 border-t border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#4B5563] dark:text-slate-300 break-keep">
                  일반구매 Hi프리드 만기금({formatMaturityManwon(summary.generalPreedMaturityRefund)}) 합산 시
                </span>
                <span className="font-black text-[#131924] dark:text-white tabular-nums whitespace-nowrap">
                  총 {formatMaturityManwon(summary.combinedMaturityRefund)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 하단 버튼: 닫기(목록 유지) / 이 조건 선택 */}
        <div className="px-4 py-3 bg-[#FDFEFF] dark:bg-[#131C2E] border-t border-[#E5E7EB] dark:border-slate-700 grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-3 rounded-xl bg-[#F4F6F9] dark:bg-slate-800 hover:bg-[#E2E8F0] dark:hover:bg-slate-700 text-[#131924] dark:text-slate-100 text-xs sm:text-sm font-extrabold cursor-pointer transition"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={onApply}
            data-testid="promo-quick-preview-apply"
            className={`py-2.5 px-3 rounded-xl text-white text-xs sm:text-sm font-black cursor-pointer transition ${
              isCurrentActive
                ? 'bg-[#131924] dark:bg-blue-600 hover:opacity-95'
                : 'bg-[#E60012] hover:bg-[#C8000F]'
            }`}
          >
            {isCurrentActive ? '현재 적용중' : '이 조건 선택'}
          </button>
        </div>
      </div>
    </div>
  );
};

export interface PreedPromotionPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  variant: PreedPromoVariant;
  currentCounts?: Partial<HiPlusCounts> | null;
  supportPeriodMonths?: number;
  maxSelectableCount?: number;
  onSelectCounts: (
    nextCounts: HiPlusCounts,
    options?: PreedPromoSelectOptions
  ) => void;
  isCustomerViewer?: boolean;
  isModifiedFromOrigin?: boolean;
  onResetOrigin?: () => void;
  lottePlanContext?: LottePlanPromoContext | null;
  previewQuoteState?: Record<string, any> | null;
  previewCardFallback?: PreedPromoCardFallbackSource | null;
}

export const PreedPromotionPopupModal: React.FC<
  PreedPromotionPopupModalProps
> = ({
  isOpen,
  onClose,
  variant,
  currentCounts,
  supportPeriodMonths = 60,
  maxSelectableCount = MAX_FREED_ACCOUNTS,
  onSelectCounts,
  isCustomerViewer = false,
  isModifiedFromOrigin = false,
  onResetOrigin,
  lottePlanContext,
  previewQuoteState,
  previewCardFallback,
}) => {
  const defaultTierForContext: HiPlusKey =
    variant === 'woongjin'
      ? resolveLotteMatchingTierKey(lottePlanContext)
      : 'hi72';

  const [selectedTier, setSelectedTier] = useState<HiPlusKey>(() =>
    resolveDefaultPromoTierKey(currentCounts, defaultTierForContext)
  );

  const [activeCardMode, setActiveCardMode] =
    useState<LottePromoCardUsageMode>(
      () => lottePlanContext?.cardUsageMode ?? 'use_card'
    );

  const [previewTarget, setPreviewTarget] = useState<{
    tier: HiPlusKey;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedTier(
        resolveDefaultPromoTierKey(currentCounts, defaultTierForContext)
      );
      setActiveCardMode(lottePlanContext?.cardUsageMode ?? 'use_card');
      setPreviewTarget(null);
    }
  }, [
    isOpen,
    currentCounts,
    defaultTierForContext,
    lottePlanContext?.cardUsageMode,
  ]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewTarget) {
          setPreviewTarget(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, previewTarget]);

  const safeCounts: HiPlusCounts = useMemo(
    () => ({
      hi72: Math.max(0, Math.floor(Number(currentCounts?.hi72) || 0)),
      hi90: Math.max(0, Math.floor(Number(currentCounts?.hi90) || 0)),
      hi108: Math.max(0, Math.floor(Number(currentCounts?.hi108) || 0)),
    }),
    [currentCounts]
  );

  const totalActiveAccounts =
    safeCounts.hi72 + safeCounts.hi90 + safeCounts.hi108;

  const plans = getPreedPromoPlans(variant);
  const brandTitle = variant === 'woongjin' ? 'Hi웅진플랜' : 'Hi구독플러스';
  const isWoongjin = variant === 'woongjin';
  const hasPreviewSupport = !isWoongjin && Boolean(previewQuoteState);

  const isLottePlanApplied = lottePlanContext
    ? Boolean(lottePlanContext.isPlanApplied)
    : true;
  const matchingLotteTierKey =
    isWoongjin && lottePlanContext?.isPlanApplied
      ? resolveLotteMatchingTierKey(lottePlanContext)
      : null;

  const tierTable = useMemo(
    () =>
      buildPreedPromoTierRows({
        variant,
        tierKey: selectedTier,
        supportPeriodMonths,
        maxCount: MAX_FREED_ACCOUNTS,
      }),
    [variant, selectedTier, supportPeriodMonths]
  );

  const activePreviewSummary = useMemo(() => {
    if (!hasPreviewSupport || !previewTarget || !previewQuoteState) return null;
    return simulatePreedPromoPreview({
      quoteState: previewQuoteState,
      tierKey: previewTarget.tier,
      count: previewTarget.count,
      fallbackCardSource: previewCardFallback,
    });
  }, [hasPreviewSupport, previewTarget, previewQuoteState, previewCardFallback]);

  const popupPlanMonthlyCharge = resolveLottePlanMonthlyCharge(
    lottePlanContext,
    tierTable.unitMonthlySupport
  );
  const popupPlanCodeLabel = resolveLottePlanCodeLabelByCharge(
    popupPlanMonthlyCharge
  );

  if (!isOpen) return null;

  const isSingleTierExactMatch = (tier: HiPlusKey, count: number): boolean => {
    const otherSum =
      (tier === 'hi72' ? 0 : safeCounts.hi72) +
      (tier === 'hi90' ? 0 : safeCounts.hi90) +
      (tier === 'hi108' ? 0 : safeCounts.hi108);
    if (otherSum !== 0 || safeCounts[tier] !== count) return false;
    if (isWoongjin && lottePlanContext) {
      return activeCardMode === lottePlanContext.cardUsageMode;
    }
    return true;
  };

  const handleChooseRow = (tier: HiPlusKey, count: number) => {
    if (count > maxSelectableCount) return;
    const next: HiPlusCounts = {
      hi72: tier === 'hi72' ? count : 0,
      hi90: tier === 'hi90' ? count : 0,
      hi108: tier === 'hi108' ? count : 0,
    };
    if (isWoongjin) {
      onSelectCounts(next, { cardUsageMode: activeCardMode });
    } else {
      onSelectCounts(next, {
        autoActivateSubCard: isHiPlusCardSpendMetCounts(next),
      });
    }
    setPreviewTarget(null);
    onClose();
  };

  const handleClearZero = () => {
    if (isWoongjin) {
      onSelectCounts(
        { hi72: 0, hi90: 0, hi108: 0 },
        { cardUsageMode: activeCardMode }
      );
    } else {
      onSelectCounts(
        { hi72: 0, hi90: 0, hi108: 0 },
        { autoActivateSubCard: false }
      );
    }
    setPreviewTarget(null);
    onClose();
  };

  const rowGridColsClass = !isWoongjin
    ? hasPreviewSupport
      ? 'grid-cols-[44px_0.95fr_1.05fr_98px] sm:grid-cols-[68px_1fr_1fr_124px]'
      : 'grid-cols-[54px_1fr_1fr_52px] sm:grid-cols-[72px_1fr_1fr_74px]'
    : activeCardMode === 'use_card'
    ? 'grid-cols-[52px_0.92fr_1.18fr_50px] sm:grid-cols-[72px_1fr_1.1fr_74px]'
    : 'grid-cols-[52px_1.18fr_0.92fr_50px] sm:grid-cols-[72px_1.1fr_1fr_74px]';

  const modalNode = (
    <div
      className="no-print fixed inset-0 z-[75] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${brandTitle} 프로모션 72·90·108 월 혜택 및 납부액 선택`}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#1D4ED8] shadow-2xl overflow-hidden text-[#111827] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 타이틀 헤더 */}
        <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] dark:bg-slate-800/90 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#1D4ED8] text-white text-[10.5px] font-extrabold whitespace-nowrap">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>만기 100% 환급</span>
              </span>
              <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 tabular-nums tracking-tight">
                {tierTable.effectiveSupportMonths}개월 혜택 기준
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#111827] dark:text-white break-keep leading-snug">
              {brandTitle} 72 · 90 · 108 월 혜택표
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="프로모션 팝업 닫기"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 상단 컨트롤 영역: (롯데플랜 전용) 카드 사용/미사용 전환 + 72 / 90 / 108 탭 */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-white dark:bg-[#131C2E] border-b border-[#E5E7EB] dark:border-slate-700 shrink-0 space-y-2">
          {isWoongjin && (
            <div
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F1F5F9] dark:bg-slate-800/90 border border-[#E2E8F0] dark:border-slate-700"
              role="tablist"
              aria-label="롯데 플랜 카드 사용 여부 기준"
            >
              <button
                type="button"
                data-testid="woongjin-mode-use-card"
                onClick={() => setActiveCardMode('use_card')}
                className={`py-2 px-2.5 rounded-lg text-left transition cursor-pointer flex items-center justify-between gap-1.5 ${
                  activeCardMode === 'use_card'
                    ? 'bg-white dark:bg-[#1D4ED8] text-[#111827] dark:text-white shadow-xs border border-[#CBD5E1] dark:border-blue-400'
                    : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-black flex items-center gap-1 leading-tight">
                    <CreditCard className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-200 shrink-0" />
                    <span>카드 사용 시</span>
                  </div>
                  <div
                    className={`text-[10.5px] font-bold mt-0.5 leading-tight break-keep ${
                      activeCardMode === 'use_card'
                        ? 'text-[#1D4ED8] dark:text-blue-100'
                        : 'text-[#6B7280] dark:text-slate-400'
                    }`}
                  >
                    36개월간 매월 회비 지원
                  </div>
                </div>
                {activeCardMode === 'use_card' && (
                  <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-white stroke-[3] shrink-0" />
                )}
              </button>

              <button
                type="button"
                data-testid="woongjin-mode-no-card"
                onClick={() => setActiveCardMode('no_card')}
                className={`py-2 px-2.5 rounded-lg text-left transition cursor-pointer flex items-center justify-between gap-1.5 ${
                  activeCardMode === 'no_card'
                    ? 'bg-white dark:bg-[#1D4ED8] text-[#111827] dark:text-white shadow-xs border border-[#CBD5E1] dark:border-blue-400'
                    : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-black leading-tight">
                    카드 미사용 시
                  </div>
                  <div
                    className={`text-[10.5px] font-bold mt-0.5 leading-tight break-keep ${
                      activeCardMode === 'no_card'
                        ? 'text-[#1D4ED8] dark:text-blue-100'
                        : 'text-[#6B7280] dark:text-slate-400'
                    }`}
                  >
                    {isLottePlanApplied
                      ? '1개 청구무마 · 2개+ 청구할인'
                      : '36개월간 매월 청구할인'}
                  </div>
                </div>
                {activeCardMode === 'no_card' && (
                  <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-white stroke-[3] shrink-0" />
                )}
              </button>
            </div>
          )}

          {/* 72 / 90 / 108 구간 탭 */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {plans.map((p) => {
              const isSelected = selectedTier === p.id;
              const activeCntInTier = safeCounts[p.id] || 0;
              const isMatchingPlan =
                matchingLotteTierKey === p.id && activeCntInTier === 0;
              const unitMonthly = isWoongjin
                ? p.monthlySupport36
                : getHiPlusUnitMonthlySupport(p, tierTable.effectiveSupportMonths);
              const unitNet36 = Math.max(
                0,
                p.monthlyDeposit1to90 - p.monthlySupport36
              );
              const thisTabCharge = resolveLottePlanMonthlyCharge(
                lottePlanContext,
                unitMonthly
              );

              const subCaption = !isWoongjin
                ? `1개 월 ${unitMonthly.toLocaleString()}원`
                : activeCardMode === 'use_card'
                ? `월 ${formatManwonClean(unitMonthly)} 지원·체감 ${formatManwonClean(unitNet36)}`
                : isLottePlanApplied && unitMonthly === thisTabCharge
                ? `1개 무마 · +월 ${formatManwonClean(unitMonthly)}`
                : isLottePlanApplied
                ? `월 ${formatManwonClean(unitMonthly)} 상쇄·할인`
                : `월 ${formatManwonClean(unitMonthly)} 청구할인`;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedTier(p.id)}
                  className={`relative py-2 px-1.5 sm:px-3 rounded-xl border-2 text-center transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#111827] dark:bg-[#1D4ED8] border-[#111827] dark:border-blue-400 text-white shadow-xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 hover:border-[#1D4ED8]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 flex-wrap">
                    <span className="text-base sm:text-lg font-black tabular-nums tracking-tight leading-none">
                      {p.planCode}
                    </span>
                    {activeCntInTier > 0 ? (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums tracking-tight ${
                          isSelected
                            ? 'bg-white text-[#111827]'
                            : 'bg-[#1D4ED8] text-white'
                        }`}
                      >
                        {activeCntInTier}개
                      </span>
                    ) : isMatchingPlan ? (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-extrabold ${
                          isSelected
                            ? 'bg-blue-500/30 text-blue-100'
                            : 'bg-[#DBEAFE] text-[#1D4ED8]'
                        }`}
                      >
                        플랜맞춤
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={`text-[10px] sm:text-[11px] font-bold mt-1 tabular-nums tracking-tight whitespace-nowrap leading-tight ${
                      isSelected
                        ? 'text-blue-200 dark:text-blue-100'
                        : 'text-[#1D4ED8] dark:text-blue-300'
                    }`}
                  >
                    {subCaption}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
            <span className="font-bold text-[#374151] dark:text-slate-300 break-keep">
              {!isWoongjin ? (
                <>
                  <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                    {tierTable.plan.name}
                  </strong>{' '}
                  · 1개당 월 {tierTable.unitMonthlySupport.toLocaleString()}원 지원 / 월{' '}
                  {tierTable.plan.monthlyDeposit1to90.toLocaleString()}원 납부
                </>
              ) : activeCardMode === 'use_card' ? (
                <>
                  <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                    {tierTable.plan.name}
                  </strong>{' '}
                  · 36개월간 1개당 월 {tierTable.unitMonthlySupport.toLocaleString()}원 지원 (체감 월{' '}
                  {Math.max(
                    0,
                    tierTable.plan.monthlyDeposit1to90 - tierTable.unitMonthlySupport
                  ).toLocaleString()}
                  원)
                </>
              ) : isLottePlanApplied && popupPlanMonthlyCharge > 0 ? (
                tierTable.unitMonthlySupport === popupPlanMonthlyCharge ? (
                  <>
                    <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                      {popupPlanCodeLabel} 플랜 맞춤
                    </strong>{' '}
                    · 1개 청구금 무마, 2개부터 월 {tierTable.unitMonthlySupport.toLocaleString()}원씩 청구할인
                  </>
                ) : (
                  <>
                    <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                      현재 {popupPlanCodeLabel} 플랜(미사용 월 {popupPlanMonthlyCharge.toLocaleString()}원)
                    </strong>{' '}
                    · {tierTable.plan.name} (1개당 월 {tierTable.unitMonthlySupport.toLocaleString()}원 상쇄·할인)
                  </>
                )
              ) : (
                <>
                  <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                    {tierTable.plan.name}
                  </strong>{' '}
                  · 1개당 월 {tierTable.unitMonthlySupport.toLocaleString()}원 청구할인 / 월{' '}
                  {tierTable.plan.monthlyDeposit1to90.toLocaleString()}원 납부
                </>
              )}
            </span>

            <div className="flex items-center gap-1.5 ml-auto">
              {isCustomerViewer && isModifiedFromOrigin && onResetOrigin && (
                <button
                  type="button"
                  onClick={() => {
                    onResetOrigin();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#BFDBFE] dark:border-blue-700 text-[#1D4ED8] dark:text-blue-300 font-extrabold text-[11px] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>초기 셋팅 복귀</span>
                </button>
              )}
              {totalActiveAccounts > 0 && (
                <button
                  type="button"
                  onClick={handleClearZero}
                  className="px-2 py-1 rounded-md bg-[#F3F4F6] dark:bg-slate-800 hover:bg-[#E5E7EB] border border-[#D1D5DB] dark:border-slate-600 text-[#374151] dark:text-slate-200 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                >
                  미적용 (0개)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 중앙 스크롤 테이블: 1개 ~ 12개 심플 월 혜택 / 월 납부액 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-5 py-2.5 space-y-2">
          <div className="rounded-xl border border-[#CBD5E1] dark:border-slate-700 overflow-hidden">
            <div
              className={`grid ${rowGridColsClass} items-center bg-[#111827] dark:bg-slate-800 text-white px-2.5 sm:px-3.5 py-2 text-[10.5px] sm:text-xs font-extrabold`}
            >
              <div>갯수</div>
              <div className="text-right pr-1.5 sm:pr-3">
                {!isWoongjin
                  ? '월 지원금'
                  : activeCardMode === 'use_card'
                  ? '36개월 월 지원'
                  : '36개월 청구 혜택'}
              </div>
              <div className="text-right pr-1.5 sm:pr-3">월 납부액</div>
              <div className="text-center">
                {hasPreviewSupport ? '보기 · 선택' : '선택'}
              </div>
            </div>

            <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 bg-white dark:bg-[#131C2E]">
              {tierTable.rows.map((row) => {
                const isCurrentRow = isSingleTierExactMatch(
                  selectedTier,
                  row.count
                );
                const isOverCap = row.count > maxSelectableCount;
                const recommendation = getPreedPromoRowRecommendation({
                  variant,
                  tierKey: selectedTier,
                  count: row.count,
                });
                const wjDisplay = isWoongjin
                  ? describeWoongjinRowBenefit({
                      monthlySupport: row.monthlySupport,
                      monthlyDeposit: row.monthlyDeposit,
                      cardUsageMode: activeCardMode,
                      isPlanApplied: isLottePlanApplied,
                      planMonthlyCharge: popupPlanMonthlyCharge,
                    })
                  : null;

                const rowHighlightClass = isOverCap
                  ? 'opacity-40 cursor-not-allowed bg-[#F9FAFB] dark:bg-slate-900/50'
                  : isCurrentRow
                  ? 'bg-[#EFF6FF] dark:bg-blue-950/45 border-l-4 border-l-[#1D4ED8] cursor-pointer'
                  : recommendation?.kind === 'card_spend_met'
                  ? 'bg-[#FFFBEB]/85 hover:bg-[#FEF3C7]/70 dark:bg-amber-950/20 dark:hover:bg-amber-950/35 border-l-4 border-l-[#D97706] cursor-pointer'
                  : recommendation?.kind === 'max_saving'
                  ? 'bg-[#F0F7FF]/85 hover:bg-[#E0F2FE]/70 dark:bg-blue-950/25 dark:hover:bg-blue-950/40 border-l-4 border-l-[#1D4ED8] cursor-pointer'
                  : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 cursor-pointer';

                const recommendationBadgeNode = recommendation ? (
                  <div className="mb-1 flex items-center justify-between gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-black tracking-tight leading-tight whitespace-nowrap ${
                        recommendation.kind === 'card_spend_met'
                          ? 'bg-[#FEF3C7] dark:bg-amber-900/60 text-[#92400E] dark:text-amber-200 border border-[#F59E0B]'
                          : 'bg-[#DBEAFE] dark:bg-blue-900/60 text-[#1E40AF] dark:text-blue-200 border border-[#60A5FA]'
                      }`}
                    >
                      {recommendation.badgeLabel}
                    </span>
                  </div>
                ) : null;

                const rowColumnsLeftNode = (
                  <>
                    {/* 1열: 1개 ~ 12개 */}
                    <div className="flex items-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[42px] sm:min-w-[54px] px-1.5 py-0.5 rounded-md text-[11px] sm:text-xs font-black tabular-nums tracking-tight whitespace-nowrap ${
                          isCurrentRow
                            ? 'bg-[#1D4ED8] text-white'
                            : recommendation?.kind === 'card_spend_met'
                            ? 'bg-[#D97706] text-white'
                            : recommendation?.kind === 'max_saving'
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#F3F4F6] dark:bg-slate-800 text-[#111827] dark:text-slate-100 border border-[#D1D5DB] dark:border-slate-700'
                        }`}
                      >
                        {recommendation ? `★ ${row.count}개` : `${row.count}개`}
                      </span>
                    </div>

                    {/* 2열: 월 지원금 또는 롯데플랜 카드사용/미사용 맞춤 월 혜택 */}
                    <div className="text-right pr-1.5 sm:pr-3 tabular-nums tracking-tight min-w-0">
                      {!wjDisplay ? (
                        <div className="text-xs sm:text-sm font-black text-[#1D4ED8] dark:text-blue-300 leading-tight whitespace-nowrap">
                          월 {row.monthlySupport.toLocaleString()}원
                        </div>
                      ) : wjDisplay.isWaiverOnly ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#ECFDF5] dark:bg-emerald-950/60 border border-[#A7F3D0] dark:border-emerald-700 text-[#047857] dark:text-emerald-300 text-[11.5px] sm:text-xs font-black leading-tight whitespace-nowrap">
                            {wjDisplay.benefitPrimary}
                          </span>
                          {wjDisplay.benefitSub && (
                            <div className="text-[10px] sm:text-[10.5px] font-bold text-[#059669] dark:text-emerald-400 leading-tight whitespace-nowrap">
                              {wjDisplay.benefitSub}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="text-[11.5px] sm:text-sm font-black text-[#1D4ED8] dark:text-blue-300 leading-tight whitespace-nowrap">
                            {wjDisplay.benefitPrimary}
                          </div>
                          {wjDisplay.benefitSub && (
                            <div className="text-[10px] sm:text-[10.5px] font-bold text-[#047857] dark:text-emerald-300 leading-tight whitespace-nowrap">
                              {wjDisplay.benefitSub}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 3열: 월 납부액 */}
                    <div className="text-right pr-1.5 sm:pr-3 tabular-nums tracking-tight min-w-0">
                      <div
                        className={`text-xs sm:text-sm font-extrabold leading-tight whitespace-nowrap ${
                          recommendation?.starOnDeposit
                            ? 'text-[#B45309] dark:text-amber-300 font-black'
                            : 'text-[#111827] dark:text-slate-100'
                        }`}
                      >
                        {wjDisplay
                          ? wjDisplay.depositPrimary
                          : recommendation?.starOnDeposit
                          ? `★ 월 ${row.monthlyDeposit.toLocaleString()}원`
                          : `월 ${row.monthlyDeposit.toLocaleString()}원`}
                      </div>
                      {wjDisplay?.depositSub && (
                        <div className="text-[10px] sm:text-[10.5px] font-extrabold text-[#E60012] dark:text-[#FF4D5A] leading-tight whitespace-nowrap mt-0.5">
                          {wjDisplay.depositSub}
                        </div>
                      )}
                    </div>
                  </>
                );

                if (hasPreviewSupport) {
                  return (
                    <div
                      key={`${selectedTier}-${row.count}`}
                      data-testid={`promo-row-${selectedTier}-${row.count}`}
                      onClick={() => {
                        if (!isOverCap) {
                          setPreviewTarget({
                            tier: selectedTier,
                            count: row.count,
                          });
                        }
                      }}
                      className={`w-full px-2.5 sm:px-3.5 ${
                        recommendation ? 'pt-2 pb-2.5' : 'py-2.5'
                      } text-left transition ${rowHighlightClass}`}
                    >
                      {recommendationBadgeNode}
                      <div className={`grid ${rowGridColsClass} items-center`}>
                        {rowColumnsLeftNode}

                        {/* 4열: 간결 [보기] + [선택/적용중] */}
                        <div className="flex items-center justify-end gap-1 sm:gap-1.5">
                          {isOverCap ? (
                            <span className="px-1.5 py-1 rounded bg-[#E5E7EB] dark:bg-slate-800 text-[#6B7280] text-[10px] font-bold whitespace-nowrap">
                              한도초과
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                data-testid={`promo-preview-${selectedTier}-${row.count}`}
                                aria-label={`${tierTable.plan.name} ${row.count}개 미리보기`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewTarget({
                                    tier: selectedTier,
                                    count: row.count,
                                  });
                                }}
                                className="inline-flex items-center justify-center px-2 sm:px-2.5 py-1 rounded-md bg-[#F4F6F9] dark:bg-slate-800 hover:bg-[#E2E8F0] dark:hover:bg-slate-700 border border-[#CBD5E1] dark:border-slate-600 text-[#131924] dark:text-slate-100 text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition"
                              >
                                보기
                              </button>
                              {isCurrentRow ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleChooseRow(selectedTier, row.count);
                                  }}
                                  className="inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-1 rounded-md bg-[#1D4ED8] text-white text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
                                >
                                  <Check className="w-3 h-3 stroke-[3] shrink-0" />
                                  <span>적용중</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`promo-choose-${selectedTier}-${row.count}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleChooseRow(selectedTier, row.count);
                                  }}
                                  className="inline-flex items-center justify-center px-2 sm:px-2.5 py-1 rounded-md bg-[#111827] dark:bg-slate-700 hover:bg-[#E60012] text-white text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap cursor-pointer transition"
                                >
                                  선택
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={`${selectedTier}-${row.count}`}
                    type="button"
                    data-testid={`promo-row-${selectedTier}-${row.count}`}
                    disabled={isOverCap}
                    onClick={() => handleChooseRow(selectedTier, row.count)}
                    className={`w-full px-2.5 sm:px-3.5 ${
                      recommendation ? 'pt-2 pb-2.5' : 'py-2.5'
                    } text-left transition ${rowHighlightClass}`}
                  >
                    {recommendationBadgeNode}
                    <div className={`grid ${rowGridColsClass} items-center`}>
                      {rowColumnsLeftNode}

                      {/* 4열: 선택 CTA */}
                      <div className="flex justify-center">
                        {isOverCap ? (
                          <span className="px-1.5 py-1 rounded bg-[#E5E7EB] dark:bg-slate-800 text-[#6B7280] text-[10px] font-bold whitespace-nowrap">
                            한도초과
                          </span>
                        ) : isCurrentRow ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-1 rounded-md bg-[#1D4ED8] text-white text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap">
                            <Check className="w-3 h-3 stroke-[3] shrink-0" />
                            <span>적용중</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center px-2 sm:px-2.5 py-1 rounded-md bg-[#111827] dark:bg-slate-700 hover:bg-[#1D4ED8] text-white text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap transition">
                            선택
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {maxSelectableCount < MAX_FREED_ACCOUNTS && (
            <p className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 break-keep px-1">
              ※ 일반구매 Hi프리드와 합산 최대 {MAX_FREED_ACCOUNTS}개까지 선택 가능합니다 (현재 {maxSelectableCount}개 선택 가능).
            </p>
          )}
        </div>

        {/* 하단 필수 고지: 90회 납입 · 30회 거치 · 120회 만기 시 100% 환급 */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/95 border-t-2 border-[#111827] dark:border-blue-500 shrink-0">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-white break-keep leading-snug">
                90회 납입 · 30회 거치(월 0원) · 120회 만기 시 납부원금 100% 전액 환급
              </div>
              <p className="text-[10.5px] sm:text-[11px] font-medium text-[#4B5563] dark:text-slate-300 break-keep leading-snug">
                라이프케어 미이용 만기 해약 신청 기준
                {isCustomerViewer
                  ? ' · 고객 뷰어 변경분은 새로고침 시 초기 셋팅으로 돌아옵니다'
                  : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      {activePreviewSummary && previewTarget && (
        <PreedPromoQuickPreviewModal
          summary={activePreviewSummary}
          isCurrentActive={isSingleTierExactMatch(
            previewTarget.tier,
            previewTarget.count
          )}
          maxSelectableCount={maxSelectableCount}
          onStepCount={(nextCnt) =>
            setPreviewTarget({ tier: previewTarget.tier, count: nextCnt })
          }
          onClose={() => setPreviewTarget(null)}
          onApply={() =>
            handleChooseRow(previewTarget.tier, previewTarget.count)
          }
        />
      )}
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
};

export interface PreedPromotionTriggerBannerProps {
  variant: PreedPromoVariant;
  currentCounts?: Partial<HiPlusCounts> | null;
  supportPeriodMonths?: number;
  maxSelectableCount?: number;
  onSelectCounts?: (
    nextCounts: HiPlusCounts,
    options?: PreedPromoSelectOptions
  ) => void;
  isLocked?: boolean;
  isCustomerViewer?: boolean;
  isModifiedFromOrigin?: boolean;
  onResetOrigin?: () => void;
  lottePlanContext?: LottePlanPromoContext | null;
  previewQuoteState?: Record<string, any> | null;
  previewCardFallback?: PreedPromoCardFallbackSource | null;
  className?: string;
}

export const PreedPromotionTriggerBanner: React.FC<
  PreedPromotionTriggerBannerProps
> = ({
  variant,
  currentCounts,
  supportPeriodMonths = 60,
  maxSelectableCount = MAX_FREED_ACCOUNTS,
  onSelectCounts,
  isLocked = false,
  isCustomerViewer = false,
  isModifiedFromOrigin = false,
  onResetOrigin,
  lottePlanContext,
  previewQuoteState,
  previewCardFallback,
  className = '',
}) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const safeCounts: HiPlusCounts = {
    hi72: Math.max(0, Math.floor(Number(currentCounts?.hi72) || 0)),
    hi90: Math.max(0, Math.floor(Number(currentCounts?.hi90) || 0)),
    hi108: Math.max(0, Math.floor(Number(currentCounts?.hi108) || 0)),
  };
  const totalAccounts =
    safeCounts.hi72 + safeCounts.hi90 + safeCounts.hi108;

  const plans = getPreedPromoPlans(variant);
  const brandTitle = variant === 'woongjin' ? 'Hi웅진플랜' : 'Hi구독플러스';
  const isWoongjin = variant === 'woongjin';
  const effectiveMonths = isWoongjin
    ? 36
    : supportPeriodMonths === 36 ||
      supportPeriodMonths === 48 ||
      supportPeriodMonths === 60
    ? supportPeriodMonths
    : 60;

  if (isLocked) {
    let activeMonthlySupport = 0;
    let activeMonthlyDeposit = 0;
    let firstActiveUnitSupport = 20_000;
    const comboParts: string[] = [];

    plans.forEach((p) => {
      const cnt = safeCounts[p.id] || 0;
      if (cnt > 0) {
        const unitMonthly = isWoongjin
          ? p.monthlySupport36
          : getHiPlusUnitMonthlySupport(p, effectiveMonths);
        if (comboParts.length === 0) {
          firstActiveUnitSupport = unitMonthly;
        }
        activeMonthlySupport += unitMonthly * cnt;
        activeMonthlyDeposit += p.monthlyDeposit1to90 * cnt;
        comboParts.push(`${p.name} × ${cnt}개`);
      }
    });

    const comboText = comboParts.join(' + ');
    const cardMode: LottePromoCardUsageMode =
      lottePlanContext?.cardUsageMode ?? 'use_card';
    const isPlanApplied = lottePlanContext
      ? Boolean(lottePlanContext.isPlanApplied)
      : true;
    const quotePlanCharge = resolveLottePlanMonthlyCharge(
      lottePlanContext,
      firstActiveUnitSupport
    );
    const activeWjSummary =
      isWoongjin && totalAccounts > 0
        ? describeWoongjinRowBenefit({
            monthlySupport: activeMonthlySupport,
            monthlyDeposit: activeMonthlyDeposit,
            cardUsageMode: cardMode,
            isPlanApplied,
            planMonthlyCharge: quotePlanCharge,
          })
        : null;

    let lockedSummaryText =
      '상담 확정된 공식 견적입니다 (카드 사용금액 · 프리드 갯수 변경 잠금)';
    if (totalAccounts > 0) {
      if (!isWoongjin) {
        lockedSummaryText = `${comboText} 확정 적용 (월 ${activeMonthlySupport.toLocaleString()}원 지원 · 월 ${activeMonthlyDeposit.toLocaleString()}원 납부)`;
      } else if (activeWjSummary) {
        lockedSummaryText =
          cardMode === 'use_card'
            ? `${comboText} 확정 적용 (36개월 ${activeWjSummary.benefitPrimary} · ${activeWjSummary.depositSub})`
            : activeWjSummary.isWaiverOnly
            ? `${comboText} 확정 적용 (청구금 무마 · ${activeWjSummary.depositPrimary} 납부)`
            : activeWjSummary.extraBillingDiscount > 0 && isPlanApplied && quotePlanCharge > 0
            ? `${comboText} 확정 적용 (청구금 무마 + ${activeWjSummary.benefitPrimary} · ${activeWjSummary.depositPrimary} 납부)`
            : `${comboText} 확정 적용 (${activeWjSummary.benefitPrimary} · ${activeWjSummary.depositPrimary} 납부)`;
      }
    }

    return (
      <div
        className={`no-print rounded-lg border border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${className}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111827] dark:bg-blue-600 text-white text-[10.5px] font-extrabold whitespace-nowrap shrink-0">
            <Lock className="w-3 h-3 shrink-0" />
            <span>확정 견적 잠금</span>
          </span>
          <span className="font-bold text-[#111827] dark:text-slate-100 break-keep">
            {lockedSummaryText}
          </span>
        </div>
      </div>
    );
  }

  if (!onSelectCounts) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsPopupOpen(true)}
        data-testid={`open-preed-promo-${variant}`}
        className={`no-print w-full min-h-[52px] sm:min-h-[58px] px-5 py-3.5 rounded-xl bg-[#E60012] hover:bg-[#C8000F] active:scale-[0.995] text-white border-2 border-[#B91C1C] dark:border-rose-400 shadow-sm flex items-center justify-center gap-2.5 cursor-pointer transition ${className}`}
      >
        <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 text-rose-100" />
        <span className="text-lg sm:text-xl font-black tracking-tight leading-none break-keep">
          {isCustomerViewer ? '클릭하여 프로모션 직접체험' : `${brandTitle} 프로모션`}
        </span>
        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 text-rose-100" />
      </button>

      <PreedPromotionPopupModal
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        variant={variant}
        currentCounts={currentCounts}
        supportPeriodMonths={effectiveMonths}
        maxSelectableCount={maxSelectableCount}
        onSelectCounts={onSelectCounts}
        isCustomerViewer={isCustomerViewer}
        isModifiedFromOrigin={isModifiedFromOrigin}
        onResetOrigin={onResetOrigin}
        lottePlanContext={lottePlanContext}
        previewQuoteState={previewQuoteState}
        previewCardFallback={previewCardFallback}
      />
    </>
  );
};
