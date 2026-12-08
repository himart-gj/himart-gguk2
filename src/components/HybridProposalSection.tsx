import React from 'react';
import {
  Layers,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import {
  getLottePlanQuoteMeta,
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  HiPlusPayoutMethod,
  normalizeSubscriptionPeriod,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  PreedSafetyGuideBox,
  SubscriptionCardSpendGaugeCard,
  SubscriptionRefundTimelineCard,
  SubscriptionTermTotalsBox,
} from './ProposalComplianceBlocks';
import {
  ProposalGeneralItemsPopupCard,
  ProposalSubscriptionItemsPopupCard,
} from './ProposalItemsPopupModal';

export interface HybridProposalSectionProps {
  variant: 'staff' | 'customer';
  planState: Record<string, any>;
  activePlan: number;
  hasBothPlans: boolean;
  activeCustomer?: { name?: string } | null;
  embeddedInViewer?: boolean;
  hideInlineSafetyBox?: boolean;
  useMobileFluid?: boolean;
  generalSummary: Record<string, any>;
  generalHiPreedSummary?: any;
  subSummary: Record<string, any>;
  hiPlusSummary?: any;
  currentCard?: Record<string, any>;
  currentCardTier?: Record<string, any>;
  subCardBenefitLabel?: string;
  hybridTotalDiscountAndSupport: number;
  hybridCombinedNetTotal: number;
  onSelectPayoutMethod?: (method: HiPlusPayoutMethod) => void;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
}

export const HybridProposalSection: React.FC<HybridProposalSectionProps> = ({
  variant,
  planState,
  activePlan,
  hasBothPlans,
  activeCustomer,
  embeddedInViewer = false,
  hideInlineSafetyBox = false,
  useMobileFluid = true,
  generalSummary,
  generalHiPreedSummary,
  subSummary,
  hiPlusSummary,
  currentCard,
  currentCardTier,
  subCardBenefitLabel,
  hybridTotalDiscountAndSupport,
  hybridCombinedNetTotal,
  onSelectPayoutMethod,
  fmtCat,
  fmtModel,
}) => {
  const isStaff = variant === 'staff';
  const effectiveFluid = isStaff ? Boolean(useMobileFluid) : true;
  const lottePlanMeta = getLottePlanQuoteMeta(planState as any);
  const isLottePlanQuote = lottePlanMeta.isLottePlan;

  const step1DiscountRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.instantDiscount > 0
      ? [{ key: 'instant-base', label: '기본 즉시할인', amount: generalSummary.instantDiscount }]
      : []),
    ...(generalSummary.extraDiscountItems || [])
      .filter((it: any) => (Number(it.amount) || 0) > 0)
      .map((it: any, idx: number) => ({
        key: it.id || `extra-disc-${idx}`,
        label: (it.description || '').trim() || '추가 즉시할인',
        amount: Math.max(0, Number(it.amount) || 0),
      })),
    ...(generalSummary.pointUsed > 0
      ? [{ key: 'point-used', label: '포인트 즉시사용', amount: generalSummary.pointUsed }]
      : []),
  ];

  const step2CashbackRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.tierCashback > 0
      ? [
          {
            key: 'tier-cashback',
            label: isLottePlanQuote
              ? lottePlanMeta.isPlanApplied && generalSummary.tierCashback >= 60000
                ? '롯데플랜 기본·신청 캐시백'
                : '롯데플랜 캐시백'
              : '금액대별 캐시백',
            amount: generalSummary.tierCashback,
          },
        ]
      : []),
    ...(generalSummary.extraCashback > 0
      ? [
          {
            key: 'extra-cashback',
            label: '추가 캐시백',
            amount: generalSummary.extraCashback,
          },
        ]
      : []),
  ];

  const step2ExtraRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.extraEtcItems || [])
      .filter((it: any) => (Number(it.amount) || 0) > 0)
      .map((it: any, idx: number) => ({
        key: it.id || `extra-etc-${idx}`,
        label: (it.description || '').trim() || '추가 혜택',
        amount: Math.max(0, Number(it.amount) || 0),
      })),
    ...(generalSummary.remainingPoints > 0
      ? [{ key: 'remaining-points', label: 'L.POINT 적립', amount: generalSummary.remainingPoints }]
      : []),
  ];

  const generalHiPreedAcc = !planState.hideHiPreed
    ? Number(generalHiPreedSummary?.totalAccounts) || 0
    : 0;

  const effectiveHiSummary = hiPlusSummary || subSummary.hiSummary || {
    totalAccounts: 0,
    totalHiPlusSupport: 0,
    totalMonthlyDeposit: 0,
    totalMaturityRefund: 0,
  };
  const preedAccounts = Number(effectiveHiSummary.totalAccounts) || 0;
  const hasSubPreedActive = !planState.hideSubPreed && preedAccounts > 0;
  const hiPlusMonthly = Math.max(0, Number(subSummary.hiPlusMonthly) || 0);
  const hasPreedBenefit = hasSubPreedActive && hiPlusMonthly > 0;

  const cardDiscount = Math.max(0, Number(subSummary.cardDiscount) || 0);
  const hasSubCardActive =
    cardDiscount > 0 && Boolean(currentCard) && Boolean(currentCardTier);
  const resolvedCardBenefitLabel =
    subCardBenefitLabel || getSubCardBenefitLabel(currentCard as any);

  const periodLabel = subSummary.periodLabel || '60개월';
  const representativePeriod = normalizeSubscriptionPeriod(
    subSummary.representativePeriod ?? planState.subscriptionPeriod,
    60
  );
  const totalPrincipal = Math.max(0, Number(subSummary.totalPrincipal) || 0);
  const subInstantDiscount = Math.max(
    0,
    Number(subSummary.subInstantDiscount) || 0
  );
  const lotteBillingDiscount = Math.max(
    0,
    Number(subSummary.subLotteBillingDiscount) || 0
  );
  const totalPrincipalDiscount = subInstantDiscount + lotteBillingDiscount;
  const billedBaseMonthly = Math.max(0, Number(subSummary.totalBaseMonthly) || 0);
  const rawBaseMonthly =
    typeof subSummary.rawTotalBaseMonthly === 'number'
      ? subSummary.rawTotalBaseMonthly
      : billedBaseMonthly;

  const finalMonthlyFee = Number(subSummary.finalMonthlyFee) || 0;
  const finalTotalFee = Number(subSummary.finalTotalFee) || 0;
  const finalSurplus = getSubscriptionSurplusMeta(
    finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );

  const phaseSegments: SubscriptionPhaseSegment[] = Array.isArray(
    subSummary.phaseSegments
  )
    ? subSummary.phaseSegments
    : [];
  const isMixed = Boolean(subSummary.isMixedPeriod) && phaseSegments.length >= 2;

  const subItemsList =
    Array.isArray(subSummary.displayItems) && subSummary.displayItems.length > 0
      ? subSummary.displayItems
      : [{}];

  const formatCat = (raw?: string | null) =>
    fmtCat ? fmtCat(raw) : (raw || '').trim();
  const formatMod = (raw?: string | null) =>
    fmtModel ? fmtModel(raw) : (raw || '').trim();

  const generalCardBadgeText = isLottePlanQuote
    ? '롯데 플랜 카드'
    : planState.generalCardType === '미정' || planState.generalCardType === '일반카드'
    ? '미적용'
    : planState.generalCardType;

  const step1TotalDeduct =
    generalSummary.totalStep1InstantDiscount +
    (!planState.hideHiPreed ? generalSummary.hiFreedSupport : 0);
  const step2TotalRefund =
    generalSummary.totalStep2Cashback + generalSummary.totalStep2ExtraBenefit;

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* 1. 상단 마스트헤드 */}
      <div className="border-b-2 border-[#111827] dark:border-slate-600 pb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0 flex-1 basis-48 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(!embeddedInViewer || isStaff) && (
              <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10.5px] font-black tracking-wider whitespace-nowrap">
                LOTTE HIMART
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-extrabold text-[#4B5563] dark:text-slate-300 whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
              일반 + 구독 통합 제안서
            </span>
            {hasBothPlans && (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#111827] dark:bg-blue-600 text-white text-[11px] font-extrabold whitespace-nowrap">
                견적 {activePlan}안
              </span>
            )}
            {isStaff && activeCustomer?.name && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap">
                <User className="w-3 h-3 shrink-0" />
                {activeCustomer.name} 고객님
              </span>
            )}
          </div>
          {isStaff ? (
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] break-keep leading-snug">
              일반 · 구독 통합 맞춤 설계안
            </h1>
          ) : (
            <h2 className="text-base sm:text-xl font-black tracking-tight text-[#111827] dark:text-white break-keep leading-snug">
              일반 · 구독 통합 맞춤 설계안
            </h2>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <span className="px-2.5 py-1 rounded-lg bg-[#F9FAFB] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[11px] font-extrabold text-[#111827] dark:text-slate-100 whitespace-nowrap">
            일반카드: {generalCardBadgeText}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#BFDBFE] dark:border-blue-800 text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 whitespace-nowrap">
            구독: {periodLabel}
          </span>
        </div>
      </div>

      {/* 2. 상단 통합 핵심 요약 박스 */}
      <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border-2 border-[#111827] dark:border-slate-500 p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-[#111827] dark:text-white break-keep">
            <Sparkles className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
            일반 {generalSummary.displayItems.length}품목 + 구독 {subSummary.displayItems.length}품목 요약
          </span>
          {hybridTotalDiscountAndSupport > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#BFDBFE] dark:border-blue-700 text-[#1D4ED8] dark:text-blue-300 text-[11px] font-extrabold font-mono tabular-nums whitespace-nowrap">
              총 -{hybridTotalDiscountAndSupport.toLocaleString()}원 혜택
            </span>
          )}
        </div>

        <div
          className={`grid ${
            effectiveFluid
              ? 'grid-cols-1 @min-[540px]:grid-cols-2 mobile-keep-grid'
              : 'grid-cols-2'
          } gap-2.5`}
        >
          {/* 요약 타일 1: ① 일반구매 */}
          <div className="rounded-xl bg-white dark:bg-[#131C2E] px-3.5 py-2.5 border border-[#CBD5E1] dark:border-slate-700 border-l-4 border-l-[#111827] dark:border-l-slate-300 space-y-1.5 min-w-0 overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#111827] dark:text-slate-200 whitespace-nowrap">
                <span
                  className="px-1.5 py-0.5 rounded bg-[#111827] dark:bg-slate-200 text-white dark:text-[#111827] text-[10.5px] font-black leading-none"
                  style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
                >
                  ① 일반구매
                </span>
                <span>최종 혜택가</span>
              </span>
              <span className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                실결제 {generalSummary.payPrice.toLocaleString()}원
              </span>
            </div>
            <div className="text-lg sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap leading-tight tracking-tight">
              <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
            </div>
          </div>

          {/* 요약 타일 2: ② 구독구매 (36·60개월 혼합 시 월 합산 대신 구간별 요금 양옆 표시) */}
          <div className="rounded-xl bg-white dark:bg-[#131C2E] px-3.5 py-2.5 border border-[#93C5FD] dark:border-blue-800 border-l-4 border-l-[#1D4ED8] dark:border-l-blue-400 space-y-1.5 min-w-0 overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#1E3A8A] dark:text-blue-200 whitespace-nowrap">
                <span
                  className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[10.5px] font-black leading-none"
                  style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
                >
                  ② 구독구매
                </span>
                <span>{isMixed ? '구간별 월 체감' : `월 체감 (${periodLabel})`}</span>
              </span>
              <span className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                {finalTotalFee < 0
                  ? `+${Math.abs(finalTotalFee).toLocaleString()}원 입금`
                  : `혜택가 ${Math.max(0, finalTotalFee).toLocaleString()}원`}
              </span>
            </div>

            {isMixed ? (
              <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 pt-0.5">
                {phaseSegments.slice(0, 2).map((seg, idx) => (
                  <div
                    key={seg.key}
                    className={`rounded-lg px-2 py-1 border min-w-0 ${
                      idx > 0
                        ? 'bg-[#F0FDFA] dark:bg-teal-950/40 border-[#99F6E4] dark:border-teal-800'
                        : 'bg-[#EFF6FF]/70 dark:bg-blue-950/40 border-[#BFDBFE] dark:border-blue-800'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-[#475569] dark:text-slate-300 whitespace-nowrap">
                      {seg.startMonth}~{seg.endMonth}개월
                    </div>
                    <div
                      className={`text-xs sm:text-sm font-black font-mono tabular-nums whitespace-nowrap ${
                        seg.surplusFinalMonthly > 0
                          ? 'text-[#0F766E] dark:text-teal-300'
                          : 'text-[#1D4ED8] dark:text-blue-300'
                      }`}
                    >
                      {seg.surplusFinalMonthly > 0
                        ? `+월 ${seg.surplusFinalMonthly.toLocaleString()}원`
                        : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                {finalSurplus.isSurplusZone ? (
                  <>
                    <span className="text-lg sm:text-2xl font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums whitespace-nowrap leading-tight">
                      월{'\u00A0'}0원
                    </span>
                    {finalSurplus.monthlySurplus > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-[#0F766E] text-white text-[11px] font-black font-mono tabular-nums whitespace-nowrap">
                        +월{'\u00A0'}{finalSurplus.monthlySurplus.toLocaleString()}원 입금
                      </span>
                    )}
                  </>
                ) : (
                  <span
                    className={`${
                      finalMonthlyFee >= 100_000
                        ? 'text-lg sm:text-2xl tracking-tighter'
                        : 'text-xl sm:text-2xl tracking-tight'
                    } font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap leading-tight`}
                  >
                    <SpringNumberFlow
                      value={Math.max(0, finalMonthlyFee)}
                      prefix={'월\u00A0'}
                      suffix="원"
                    />
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#CBD5E1] dark:border-slate-700 ledger-row items-center">
          <div className="ledger-row-label space-y-0.5">
            <div className="text-xs font-extrabold text-[#111827] dark:text-white">
              통합 최종 혜택 합계
            </div>
            <div className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
              {finalTotalFee < 0
                ? `일시불 ${generalSummary.rawNet.toLocaleString()}원 − 구독 초과입금 ${Math.abs(
                    finalTotalFee
                  ).toLocaleString()}원`
                : `일시불 ${generalSummary.rawNet.toLocaleString()}원 + 구독 ${finalTotalFee.toLocaleString()}원`}
            </div>
          </div>
          <div className="ledger-row-value text-xl sm:text-3xl font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
            <SpringNumberFlow value={hybridCombinedNetTotal} suffix="원" />
          </div>
        </div>
      </div>

      {/* 3. 일반구매 / 구독구매 상세 비교 명세 (폴드8 세로모드 줄바꿈 원천 차단 @min-[720px]:grid-cols-2) */}
      <div
        className={`grid ${
          effectiveFluid ? 'grid-cols-1 @min-[720px]:grid-cols-2' : 'grid-cols-2'
        } gap-3.5 @min-[820px]:gap-4 items-start`}
      >
        {/* [섹션 1] ① 일반구매 통합 명세 카드 */}
        <div className="rounded-2xl border-2 border-[#334155] dark:border-slate-600 bg-white dark:bg-[#131C2E] overflow-hidden shadow-2xs">
          <div className="px-3.5 sm:px-4 py-2.5 border-t-4 border-t-[#111827] dark:border-t-slate-300 bg-[#F1F5F9] dark:bg-slate-800 border-b border-[#CBD5E1] dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#111827] dark:bg-slate-200 text-white dark:text-[#111827] text-[11px] font-black tracking-tight whitespace-nowrap shrink-0"
                style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
              >
                <ShoppingBag className="w-3 h-3 shrink-0" />
                ① 일반구매
              </span>
              <span className="text-xs font-black text-[#111827] dark:text-white whitespace-nowrap">
                {generalSummary.displayItems.length}품목
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-[#475569] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap ml-auto">
              기준가 {generalSummary.sum.toLocaleString()}원
            </span>
          </div>

          <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80">
            {/* 품목 리스트 인라인 숨김 + 팝업 버튼 */}
            <ProposalGeneralItemsPopupCard
              items={generalSummary.displayItems}
              totalSum={generalSummary.sum}
              fmtCat={formatCat}
              fmtModel={formatMod}
              compact
            />

            {step1DiscountRows.map((row) => (
              <div
                key={row.key}
                className="ledger-row px-3.5 sm:px-4 py-2 text-xs bg-[#F8FAFC]/80 dark:bg-slate-800/40"
              >
                <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                  (-) {row.label}
                </span>
                <span className="ledger-row-value font-extrabold text-[#1D4ED8] dark:text-blue-400 font-mono tabular-nums">
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}

            {!planState.hideHiPreed && generalSummary.hiFreedSupport > 0 && (
              <div className="ledger-row px-3.5 sm:px-4 py-2 text-xs bg-[#F0FDFA]/65 dark:bg-teal-950/30">
                <span className="ledger-row-label font-bold text-[#0F766E] dark:text-teal-300">
                  (-) 하이프리드 지원
                  {generalHiPreedAcc > 0 ? ` (${generalHiPreedAcc}구좌)` : ''}
                </span>
                <span className="ledger-row-value font-extrabold text-[#0F766E] dark:text-teal-300 font-mono tabular-nums">
                  -{generalSummary.hiFreedSupport.toLocaleString()}원
                </span>
              </div>
            )}

            {step1TotalDeduct > 0 && (
              <div className="ledger-row px-3.5 sm:px-4 py-1.5 bg-[#EFF6FF]/65 dark:bg-blue-950/30 text-[11.5px]">
                <span className="ledger-row-label font-extrabold text-[#1E40AF] dark:text-blue-300">
                  현장 할인 합계
                </span>
                <span className="ledger-row-value font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                  -{step1TotalDeduct.toLocaleString()}원
                </span>
              </div>
            )}

            <div className="ledger-row px-3.5 sm:px-4 py-2.5 bg-[#F1F5F9] dark:bg-slate-800/90 text-xs">
              <span className="ledger-row-label font-black text-[#111827] dark:text-white">
                당일 카드 실결제가
              </span>
              <span className="ledger-row-value text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums">
                {generalSummary.payPrice.toLocaleString()}원
              </span>
            </div>

            {[...step2CashbackRows, ...step2ExtraRows].map((row) => (
              <div key={row.key} className="ledger-row px-3.5 sm:px-4 py-2 text-xs">
                <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                  (-) {row.label}
                </span>
                <span className="ledger-row-value font-extrabold text-[#1D4ED8] dark:text-blue-400 font-mono tabular-nums">
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}

            {step2TotalRefund > 0 && (
              <div className="ledger-row px-3.5 sm:px-4 py-1.5 bg-[#F0FDFA]/70 dark:bg-teal-950/30 text-[11.5px]">
                <span className="ledger-row-label font-extrabold text-[#115E59] dark:text-teal-300">
                  사후 환급 합계
                </span>
                <span className="ledger-row-value font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums">
                  -{step2TotalRefund.toLocaleString()}원
                </span>
              </div>
            )}

            <div className="ledger-row px-3.5 sm:px-4 py-3 bg-[#F8FAFC] dark:bg-slate-900/80 border-t-2 border-[#111827] dark:border-slate-500 items-center">
              <div className="ledger-row-label space-y-0.5">
                <div className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-white">
                  일시불 최종 혜택가
                </div>
                {generalSummary.rawNet < 0 && (
                  <div className="inline-flex items-center px-2 py-0.5 rounded bg-[#0F766E] text-white text-[10.5px] font-black font-mono tabular-nums">
                    +{Math.abs(generalSummary.rawNet).toLocaleString()}원 초과 혜택
                  </div>
                )}
              </div>
              <span className="ledger-row-value text-lg sm:text-xl font-black text-[#111827] dark:text-white font-mono tabular-nums">
                <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
              </span>
            </div>
          </div>
        </div>

        {/* 1열 스택(<720px)일 때 일반/구독 구분선 */}
        {effectiveFluid && (
          <div className="@min-[720px]:hidden flex items-center gap-2 py-0.5 select-none">
            <div className="h-px flex-1 bg-[#BFDBFE] dark:bg-blue-800" />
            <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] dark:bg-blue-950/70 border border-[#93C5FD] dark:border-blue-700 text-[#1D4ED8] dark:text-blue-300 text-[11px] font-extrabold whitespace-nowrap">
              ▼ ② 구독구매 상세 내역
            </span>
            <div className="h-px flex-1 bg-[#BFDBFE] dark:bg-blue-800" />
          </div>
        )}

        {/* [섹션 2] ② 구독구매 통합 명세 카드 */}
        <div className="rounded-2xl border-2 border-[#3B82F6] dark:border-blue-500 bg-white dark:bg-[#131C2E] overflow-hidden shadow-2xs">
          <div className="px-3.5 sm:px-4 py-2.5 border-t-4 border-t-[#1D4ED8] dark:border-t-blue-400 bg-[#DBEAFE]/75 dark:bg-blue-950/60 border-b border-[#93C5FD] dark:border-blue-800 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[11px] font-black tracking-tight whitespace-nowrap shrink-0"
                style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
              >
                <Layers className="w-3 h-3 shrink-0" />
                ② 구독구매
              </span>
              <span className="text-xs font-black text-[#1E3A8A] dark:text-blue-100 whitespace-nowrap">
                {subSummary.displayItems.length}품목
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-[#1E40AF] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap ml-auto">
              {periodLabel}
            </span>
          </div>

          <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80">
            {/* 구독 품목 리스트 인라인 숨김 + 팝업 버튼 */}
            <ProposalSubscriptionItemsPopupCard
              items={subItemsList}
              fallbackPeriod={representativePeriod}
              periodLabel={periodLabel}
              totalPrincipal={totalPrincipal}
              rawTotalBaseMonthly={rawBaseMonthly}
              isMixedPeriod={isMixed}
              fallbackCare={planState.careService}
              fmtCat={formatCat}
              fmtModel={formatMod}
              compact
            />

            {/* 단일 약정일 때만 합산 원 구독료 표시 (36·60 혼합 시 월 합산 요금 비노출) */}
            {!isMixed && (
              <div className="ledger-row px-3.5 sm:px-4 py-2.5 bg-[#F1F5F9] dark:bg-slate-800/90 text-xs">
                <span className="ledger-row-label font-black text-[#111827] dark:text-white">
                  원 구독료 합계
                </span>
                <div className="ledger-row-value">
                  {totalPrincipalDiscount > 0 ? (
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      <span className="text-[11px] text-[#9CA3AF] line-through mr-1.5">
                        월{'\u00A0'}{rawBaseMonthly.toLocaleString()}원
                      </span>
                      <span className="text-sm font-black text-[#111827] dark:text-white">
                        월{'\u00A0'}{billedBaseMonthly.toLocaleString()}원
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
                      월{'\u00A0'}{rawBaseMonthly.toLocaleString()}원
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* 차감 1: 구독프리드 매월 지원금 */}
            {hasPreedBenefit && (
              <div className="ledger-row px-3.5 sm:px-4 py-2 bg-[#F0FDFA]/70 dark:bg-teal-950/30 text-xs">
                <span className="ledger-row-label font-extrabold text-[#0F766E] dark:text-teal-300">
                  (-) 구독프리드 월 지원 ({preedAccounts}구좌)
                </span>
                <span className="ledger-row-value text-sm font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums">
                  월{'\u00A0'}-{hiPlusMonthly.toLocaleString()}원
                </span>
              </div>
            )}

            {/* 차감 2: 제휴카드 매월 혜택 */}
            {hasSubCardActive && (
              <div className="ledger-row px-3.5 sm:px-4 py-2 bg-[#EFF6FF]/45 dark:bg-blue-950/30 text-xs">
                <span className="ledger-row-label font-extrabold text-[#1D4ED8] dark:text-blue-300">
                  (-) {currentCard?.shortName || currentCard?.name || '제휴카드'} ({resolvedCardBenefitLabel})
                </span>
                <span className="ledger-row-value text-sm font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                  월{'\u00A0'}-{cardDiscount.toLocaleString()}원
                </span>
              </div>
            )}

            {/* 최종 월 체감 구독료 & 구간별(양옆) 및 최종 혜택가 */}
            <div className="px-3.5 sm:px-4 py-3 bg-[#EFF6FF] dark:bg-blue-950/60 border-t-2 border-[#1D4ED8] dark:border-blue-500 space-y-2.5">
              {isMixed ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-[13px] font-black text-[#1E40AF] dark:text-blue-200">
                    구간별 월 체감 구독료
                  </span>
                  <span className="text-[11px] font-bold text-[#475569] dark:text-slate-300 whitespace-nowrap">
                    36·60개월 분리
                  </span>
                </div>
              ) : (
                <div className="ledger-row items-center">
                  <span className="ledger-row-label text-xs sm:text-[13px] font-black text-[#1E40AF] dark:text-blue-200">
                    최종 월 체감 구독료 ({periodLabel})
                  </span>
                  <div className="ledger-row-value">
                    {finalSurplus.isSurplusZone ? (
                      <div className="text-right space-y-0.5">
                        <div className="text-lg sm:text-xl font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums whitespace-nowrap">
                          월{'\u00A0'}0원
                        </div>
                        {finalSurplus.monthlySurplus > 0 && (
                          <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#0F766E] text-white text-[10.5px] font-black font-mono tabular-nums whitespace-nowrap">
                            +월{'\u00A0'}{finalSurplus.monthlySurplus.toLocaleString()}원 입금
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-lg sm:text-xl font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap">
                        <SpringNumberFlow
                          value={Math.max(0, finalMonthlyFee)}
                          prefix={'월\u00A0'}
                          suffix="원"
                        />
                      </span>
                    )}
                  </div>
                </div>
              )}

              <SubscriptionTermTotalsBox subSummary={subSummary} compact />
            </div>
          </div>
        </div>
      </div>

      {/* 4. 프리드 만기 100% 환급 타임라인 및 제휴카드 전월 실적 게이지 */}
      <div className="space-y-3">
        {hasSubPreedActive ? (
          <SubscriptionRefundTimelineCard
            hiSummary={effectiveHiSummary}
            payoutMethod={subSummary.hiPlusPayoutMethod}
            onSelectPayoutMethod={onSelectPayoutMethod}
            useMobileFluid={effectiveFluid}
            showGeneralLine={!planState.hideHiPreed && generalHiPreedAcc > 0}
            generalHiPreedSummary={!planState.hideHiPreed ? generalHiPreedSummary : null}
          />
        ) : !planState.hideHiPreed && generalHiPreedAcc > 0 && generalHiPreedSummary ? (
          <div className="rounded-2xl bg-[#F0FDFA]/70 dark:bg-teal-950/30 border border-[#0F766E]/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-[#111827] dark:text-white break-keep">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-teal-400 shrink-0" />
              <span>하이프리드 만기 100% 환급 (미이용 시)</span>
            </span>
            <span className="text-[11.5px] font-extrabold text-[#0F766E] dark:text-teal-300 font-mono tabular-nums whitespace-nowrap">
              150회 만기 {(Number(generalHiPreedSummary.totalMaturityRefund) || 0).toLocaleString()}원 환급
            </span>
          </div>
        ) : null}

        {hasSubCardActive && currentCard && currentCardTier && (
          <SubscriptionCardSpendGaugeCard
            cardName={currentCard.name}
            benefitLabel={resolvedCardBenefitLabel}
            cardDiscount={cardDiscount}
            minSpendLabel={currentCardTier.minSpendLabel}
            targetCardMinSpend={subSummary.targetCardMinSpend || 0}
            countPreedTowardCardSpend={subSummary.countPreedTowardCardSpend}
            hasSubPreedActive={hasSubPreedActive}
            payoutMethod={subSummary.hiPlusPayoutMethod}
            recognizedPreedSpend={subSummary.recognizedPreedSpend || 0}
            additionalCardSpendNeeded={subSummary.additionalCardSpendNeeded || 0}
            representativePeriod={representativePeriod}
          />
        )}
      </div>

      {!hideInlineSafetyBox && (
        <PreedSafetyGuideBox
          hasHiPlus={hasSubPreedActive}
          hasGeneralHiPreed={!planState.hideHiPreed && generalHiPreedAcc > 0}
          hasWoongjinPlanFreed={isLottePlanQuote && lottePlanMeta.woongjinTotalAccounts > 0}
        />
      )}
    </div>
  );
};
