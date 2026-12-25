import React from 'react';
import {
  Layers,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import {
  getLottePlanQuoteMeta,
  getPlanVisualTheme,
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  HiPlusCounts,
  HiPlusPayoutMethod,
  MAX_FREED_ACCOUNTS,
  normalizeSubscriptionPeriod,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  PreedPromoCardFallbackSource,
  PreedPromoSelectOptions,
  PreedPromotionTriggerBanner,
} from './PreedPromotionPopupModal';
import {
  HybridBottomCombinedNetSummaryCard,
  PreedSafetyGuideBox,
  SubscriptionCardSpendGaugeCard,
  SubscriptionRefundTimelineCard,
  SubscriptionFirstMonthBillingNotice,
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
  customerName?: string;
  storeName?: string;
  createdAt?: string;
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
  onApplyHiPlusPromo?: (
    counts: HiPlusCounts,
    options?: PreedPromoSelectOptions
  ) => void;
  onApplyWoongjinPromo?: (
    counts: HiPlusCounts,
    options?: PreedPromoSelectOptions
  ) => void;
  isQuoteLocked?: boolean;
  isModifiedFromOrigin?: boolean;
  onResetOrigin?: () => void;
  previewCardFallback?: PreedPromoCardFallbackSource | null;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
}

export const HybridProposalSection: React.FC<HybridProposalSectionProps> = ({
  variant,
  planState,
  activePlan,
  hasBothPlans,
  activeCustomer,
  customerName,
  storeName,
  createdAt,
  embeddedInViewer: _embeddedInViewer = false,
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
  onApplyHiPlusPromo,
  onApplyWoongjinPromo,
  isQuoteLocked = false,
  isModifiedFromOrigin = false,
  onResetOrigin,
  previewCardFallback,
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
  const isPreed36On60Sub = Boolean(subSummary.isPreed36On60Sub);
  const hasMultiPhaseFeel =
    Boolean(subSummary.hasMultiPhaseFeel || subSummary.isMixedPeriod) &&
    phaseSegments.length >= 2;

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

  void _embeddedInViewer;
  const resolvedCustomerName = (customerName || activeCustomer?.name || '').trim();
  const resolvedDateText =
    (createdAt || '').trim() ||
    new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  const resolvedStoreLabel = (storeName || '').trim();

  return (
    <div className="space-y-5">
      {/* 1. A4 견적서 문서 헤더 (통합앱 제안서 = 고객 시뮬레이터 1:1 동일) */}
      <div className="border-b-2 border-[#111827] dark:border-slate-500 pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-black tracking-widest text-[#111827] dark:text-slate-200 uppercase whitespace-nowrap">
              LOTTE HIMART
            </span>
            <span className="text-xs font-bold text-[#4B5563] dark:text-slate-300 break-keep">
              {resolvedStoreLabel
                ? `${resolvedStoreLabel} · 일반 + 구독 통합 견적 제안서`
                : '일반 + 구독 통합 견적 제안서'}
            </span>
            {hasBothPlans && (
              <span
                style={{ backgroundColor: getPlanVisualTheme(activePlan).accentHex }}
                className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] text-white text-[11px] font-black tracking-tight shadow-2xs whitespace-nowrap"
              >
                제안 {activePlan}안
              </span>
            )}
            {resolvedCustomerName && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-100 text-[11px] font-bold break-keep max-w-full">
                <User className="w-3 h-3 shrink-0" />
                <span>{resolvedCustomerName} 고객님 귀하</span>
              </span>
            )}
          </div>
          {isStaff ? (
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] break-keep leading-snug">
              일반 · 구독 통합 맞춤 견적서
            </h1>
          ) : (
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] dark:text-white break-keep leading-snug">
              일반 · 구독 통합 맞춤 견적서
            </h2>
          )}
        </div>
        <div className="@min-[580px]:text-right space-y-1 max-w-full">
          <div className="flex items-center gap-1.5 flex-wrap @min-[580px]:justify-end text-[11px] font-semibold text-[#374151] dark:text-slate-300">
            <span className="px-2 py-0.5 rounded-[3px] bg-[#F9FAFB] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 break-keep max-w-full">
              일반결제: {generalCardBadgeText}
            </span>
            <span className="px-2 py-0.5 rounded-[3px] bg-[#F9FAFB] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 break-keep">
              구독약정: {periodLabel}
            </span>
          </div>
          <div className="text-[11px] text-[#6B7280] dark:text-slate-400 font-medium font-mono tabular-nums">
            발행일 {resolvedDateText}
          </div>
        </div>
      </div>

      {/* 2. 상단 문서 요약표 (조잡한 네모 박스 대신 정돈된 A4 원장 요약 테이블) */}
      <section className="border-y-2 border-[#111827] dark:border-slate-500 bg-[#FAFAFA] dark:bg-slate-900/60">
        <div className="px-3.5 sm:px-4 py-2 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
            통합 견적 핵심 요약 (일반 {generalSummary.displayItems.length}품목 + 구독 {subSummary.displayItems.length}품목)
          </span>
          {hybridTotalDiscountAndSupport > 0 && (
            <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
              총 할인·지원 혜택 -{hybridTotalDiscountAndSupport.toLocaleString()}원
            </span>
          )}
        </div>

        <div
          className={`grid ${
            effectiveFluid
              ? 'grid-cols-1 @min-[580px]:grid-cols-2 mobile-keep-grid'
              : 'grid-cols-2'
          } divide-y @min-[580px]:divide-y-0 @min-[580px]:divide-x divide-[#E5E7EB] dark:divide-slate-700 bg-white dark:bg-[#131C2E]`}
        >
          {/* 요약 열 1: ① 일반구매 */}
          <div className="px-3.5 sm:px-4 py-3 space-y-1 min-w-0 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-xs font-extrabold text-[#111827] dark:text-slate-200 whitespace-nowrap">
                ① 일반구매 최종 혜택가
              </span>
              <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                당일 실결제 {generalSummary.payPrice.toLocaleString()}원
              </span>
            </div>
            <div className="text-lg sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap leading-tight tracking-tight">
              <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
            </div>
          </div>

          {/* 요약 열 2: ② 구독구매 */}
          <div className="px-3.5 sm:px-4 py-3 space-y-1 min-w-0 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-xs font-extrabold text-[#111827] dark:text-slate-200 whitespace-nowrap">
                ② 구독구매 {hasMultiPhaseFeel ? '구간별 월 체감' : `월 체감 (${periodLabel})`}
              </span>
              <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                {finalTotalFee < 0
                  ? `약정 총 +${Math.abs(finalTotalFee).toLocaleString()}원 입금`
                  : `약정 혜택가 ${Math.max(0, finalTotalFee).toLocaleString()}원`}
              </span>
            </div>

            {hasMultiPhaseFeel ? (
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 mobile-keep-grid gap-1.5 pt-0.5">
                {phaseSegments.slice(0, 2).map((seg) => (
                  <div key={seg.key} className="min-w-0">
                    <div className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                      {seg.startMonth}~{seg.endMonth}개월 (원 월{(seg.rawBaseMonthly ?? seg.baseMonthly).toLocaleString()}원)
                    </div>
                    <div className="text-xs sm:text-sm font-black font-mono tabular-nums break-keep text-[#E60012] dark:text-[#FF4D5A]">
                      <span className="font-sans text-[10.5px] font-extrabold mr-1 align-baseline">
                        체감가
                      </span>
                      {seg.surplusFinalMonthly > 0
                        ? `월 0원 (+월 ${seg.surplusFinalMonthly.toLocaleString()}원 입금)`
                        : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                {finalSurplus.isSurplusZone ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg sm:text-2xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap leading-tight">
                      <span className="font-sans text-xs sm:text-sm font-extrabold mr-1.5 align-baseline">
                        체감가
                      </span>
                      월{'\u00A0'}0원
                    </span>
                    {finalSurplus.monthlySurplus > 0 && (
                      <span className="px-2 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
                        +월{'\u00A0'}{finalSurplus.monthlySurplus.toLocaleString()}원 입금
                      </span>
                    )}
                  </div>
                ) : (
                  <span
                    className={`${
                      finalMonthlyFee >= 100_000
                        ? 'text-lg sm:text-2xl tracking-tighter'
                        : 'text-xl sm:text-2xl tracking-tight'
                    } font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap leading-tight`}
                  >
                    <span className="font-sans text-xs sm:text-sm font-extrabold mr-1.5 align-baseline">
                      체감가
                    </span>
                    <SpringNumberFlow
                      value={Math.max(0, finalMonthlyFee)}
                      prefix={'월\u00A0'}
                      suffix="원"
                    />
                  </span>
                )}
                <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  원 구독료 월{'\u00A0'}{rawBaseMonthly.toLocaleString()}원
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="px-3.5 sm:px-4 py-3 border-t border-[#D1D5DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 ledger-row items-center">
          <div className="ledger-row-label space-y-0.5">
            <div className="text-xs sm:text-sm font-black text-[#111827] dark:text-white">
              통합 최종 혜택 합계
            </div>
            <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
              {finalTotalFee < 0
                ? `일시불 ${generalSummary.rawNet.toLocaleString()}원 − 구독 초과입금 ${Math.abs(
                    finalTotalFee
                  ).toLocaleString()}원`
                : `일시불 ${generalSummary.rawNet.toLocaleString()}원 + 구독 총 혜택가 ${finalTotalFee.toLocaleString()}원`}
            </div>
          </div>
          <div className="ledger-row-value text-xl sm:text-3xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
            <SpringNumberFlow value={hybridCombinedNetTotal} suffix="원" />
          </div>
        </div>
      </section>

      {(!planState.hideSubPreed || isQuoteLocked) &&
        (Boolean(onApplyHiPlusPromo) || isQuoteLocked) && (
          <PreedPromotionTriggerBanner
            variant="hiplus"
            currentCounts={planState.hiPlusCounts}
            supportPeriodMonths={
              Number(subSummary.effectiveHiPlusPeriod) || representativePeriod
            }
            maxSelectableCount={
              !planState.hideHiPreed
                ? Math.max(0, MAX_FREED_ACCOUNTS - generalHiPreedAcc)
                : MAX_FREED_ACCOUNTS
            }
            onSelectCounts={onApplyHiPlusPromo}
            isLocked={isQuoteLocked}
            isCustomerViewer={!isStaff}
            isModifiedFromOrigin={isModifiedFromOrigin}
            onResetOrigin={onResetOrigin}
            previewQuoteState={planState}
            previewCardFallback={previewCardFallback}
          />
        )}

      {isLottePlanQuote &&
        (!planState.hideSubPreed || isQuoteLocked) &&
        (Boolean(onApplyWoongjinPromo) || isQuoteLocked) && (
          <PreedPromotionTriggerBanner
            variant="woongjin"
            currentCounts={lottePlanMeta.woongjinCounts}
            supportPeriodMonths={36}
            maxSelectableCount={MAX_FREED_ACCOUNTS}
            onSelectCounts={onApplyWoongjinPromo}
            isLocked={isQuoteLocked}
            isCustomerViewer={!isStaff}
            isModifiedFromOrigin={isModifiedFromOrigin}
            onResetOrigin={onResetOrigin}
            lottePlanContext={{
              isPlanApplied: lottePlanMeta.isPlanApplied,
              spendManwon: lottePlanMeta.spendManwon,
              cardUsageMode: lottePlanMeta.cardUsageMode,
            }}
          />
        )}

      {/* 2-B. 프로모션 버튼 직하단: ① 일반 가전 · ② 구독 가전 구성 모델 및 개별 금액 상단 즉시 확인 */}
      <div
        className={`grid ${
          effectiveFluid ? 'grid-cols-1 @min-[580px]:grid-cols-2' : 'grid-cols-2'
        } gap-2.5 sm:gap-3.5`}
      >
        <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] overflow-hidden">
          <ProposalGeneralItemsPopupCard
            items={generalSummary.displayItems}
            totalSum={generalSummary.sum}
            finalNetTotal={generalSummary.rawNet}
            showOnlinePriceComparison={Boolean(planState.showOnlinePriceComparison)}
            fmtCat={formatCat}
            fmtModel={formatMod}
            stepBadge="① 일반 구성"
            compact
          />
        </div>
        <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] overflow-hidden">
          <ProposalSubscriptionItemsPopupCard
            items={subItemsList}
            fallbackPeriod={representativePeriod}
            periodLabel={periodLabel}
            totalPrincipal={totalPrincipal}
            rawTotalBaseMonthly={rawBaseMonthly}
            finalNetTotal={Math.max(0, Number(subSummary.finalTotalFee) || 0)}
            showOnlinePriceComparison={Boolean(planState.showSubOnlinePriceComparison)}
            isMixedPeriod={isMixed}
            fallbackCare={planState.careService}
            fmtCat={formatCat}
            fmtModel={formatMod}
            stepBadge="② 구독 구성"
            compact
          />
        </div>
      </div>

      {/* 3. ① 일반구매 / ② 구독구매 상세 산출 내역 (A4 문서 2단 명세표) */}
      <div
        className={`grid ${
          effectiveFluid ? 'grid-cols-1 @min-[580px]:grid-cols-2' : 'grid-cols-2'
        } gap-3.5 sm:gap-4 items-start`}
      >
        {/* [좌측 표] ① 일반구매 상세 내역 */}
        <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#111827] dark:border-t-slate-400 bg-white dark:bg-[#131C2E] overflow-hidden">
          <div className="px-3.5 sm:px-4 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/80 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <ShoppingBag className="w-3.5 h-3.5 text-[#111827] dark:text-slate-200 shrink-0" />
              <span className="text-xs sm:text-[13px] font-extrabold text-[#111827] dark:text-white break-keep">
                ① 일반구매 상세 내역 ({generalSummary.displayItems.length}품목)
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 whitespace-nowrap ml-auto">
              일시불 · 할부
            </span>
          </div>

          <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80">

            {/* 제품 합계 금액 (검정색 명확 표기) */}
            <div className="ledger-row px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#131C2E] text-xs">
              <span className="ledger-row-label font-bold text-[#374151] dark:text-slate-300">
                제품 합계 금액 (기준 행사가)
              </span>
              <span className="ledger-row-value text-sm font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
                {generalSummary.sum.toLocaleString()}원
              </span>
            </div>

            {step1DiscountRows.map((row) => (
              <div
                key={row.key}
                className="ledger-row px-3.5 sm:px-4 py-2 text-xs bg-white dark:bg-[#131C2E]"
              >
                <span className="ledger-row-label font-medium text-[#374151] dark:text-slate-300">
                  (-) {row.label}
                </span>
                <span className="ledger-row-value font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}

            {!planState.hideHiPreed && generalSummary.hiFreedSupport > 0 && (
              <div className="ledger-row px-3.5 sm:px-4 py-2 text-xs bg-white dark:bg-[#131C2E]">
                <div className="ledger-row-label space-y-0.5">
                  <div className="font-semibold text-[#111827] dark:text-slate-100">
                    (-) {generalHiPreedSummary?.comboLabel || `Hi프리드 ${generalHiPreedAcc}건`} 선지원
                  </div>
                  <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
                    ↳ 아래 Hi프리드 150회 별도 납입 · 만기 100% 환급 조건
                  </div>
                </div>
                <span className="ledger-row-value font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  -{generalSummary.hiFreedSupport.toLocaleString()}원
                </span>
              </div>
            )}

            {step1TotalDeduct > 0 && step1DiscountRows.length + (generalHiPreedAcc > 0 ? 1 : 0) >= 2 && (
              <div className="ledger-row px-3.5 sm:px-4 py-1.5 bg-[#FAFAFA] dark:bg-slate-800/40 text-[11.5px]">
                <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                  결제 전 할인 합계
                </span>
                <span className="ledger-row-value font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  -{step1TotalDeduct.toLocaleString()}원
                </span>
              </div>
            )}

            <div className="ledger-row px-3.5 sm:px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/90 border-y border-[#CBD5E1] dark:border-slate-600 text-xs">
              <span className="ledger-row-label font-extrabold text-[#0F172A] dark:text-white">
                당일 카드 실결제가
              </span>
              <span className="ledger-row-value text-sm font-extrabold text-[#0F172A] dark:text-white font-mono tabular-nums">
                {generalSummary.payPrice.toLocaleString()}원
              </span>
            </div>

            {[...step2CashbackRows, ...step2ExtraRows].map((row) => (
              <div key={row.key} className="ledger-row px-3.5 sm:px-4 py-2 text-xs bg-white dark:bg-[#131C2E]">
                <span className="ledger-row-label font-medium text-[#374151] dark:text-slate-300">
                  (-) {row.label}
                </span>
                <span className="ledger-row-value font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}

            {step2TotalRefund > 0 && step2CashbackRows.length + step2ExtraRows.length >= 2 && (
              <div className="ledger-row px-3.5 sm:px-4 py-1.5 bg-[#FAFAFA] dark:bg-slate-800/40 text-[11.5px]">
                <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                  사후 캐시백·적립 합계
                </span>
                <span className="ledger-row-value font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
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
                  <div className="inline-flex items-center px-2 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10.5px] font-bold font-mono tabular-nums">
                    +{Math.abs(generalSummary.rawNet).toLocaleString()}원 초과 혜택
                  </div>
                )}
              </div>
              <span className="ledger-row-value text-lg sm:text-xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
              </span>
            </div>
          </div>
        </section>

        {/* [우측 표] ② 구독구매 상세 내역 */}
        <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#111827] dark:border-t-rose-500 bg-white dark:bg-[#131C2E] overflow-hidden">
          <div className="px-3.5 sm:px-4 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/80 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="w-3.5 h-3.5 text-[#111827] dark:text-slate-200 shrink-0" />
              <span className="text-xs sm:text-[13px] font-extrabold text-[#111827] dark:text-white break-keep">
                ② 구독구매 상세 내역 ({subSummary.displayItems.length}품목)
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap ml-auto">
              {periodLabel}
            </span>
          </div>

          <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80">

            {/* 원래의 월 구독료 상시 표시 (단일 약정 및 36·60개월 혼합 약정 모두 누락 없이 검정 잉크로 표시!) */}
            {isMixed ? (
              <div className="px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#131C2E] space-y-1.5 text-xs">
                <div className="font-bold text-[#374151] dark:text-slate-300">
                  구간별 원래의 월 구독료 합계
                </div>
                <div className="space-y-1">
                  {phaseSegments.map((seg) => {
                    const segRaw = seg.rawBaseMonthly ?? seg.baseMonthly;
                    return (
                      <div key={`orig-${seg.key}`} className="ledger-row text-xs">
                        <span className="ledger-row-label font-medium text-[#4B5563] dark:text-slate-400">
                          • {seg.startMonth}~{seg.endMonth}개월 ({seg.activeItemCount}품목)
                        </span>
                        <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
                          {segRaw !== seg.baseMonthly ? (
                            <>
                              <span className="text-[11px] text-[#9CA3AF] line-through mr-1.5">
                                월{'\u00A0'}{segRaw.toLocaleString()}원
                              </span>
                              월{'\u00A0'}{seg.baseMonthly.toLocaleString()}원
                            </>
                          ) : (
                            <>월{'\u00A0'}{segRaw.toLocaleString()}원</>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="ledger-row px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#131C2E] text-xs">
                <span className="ledger-row-label font-bold text-[#374151] dark:text-slate-300">
                  원래의 월 구독료 합계
                </span>
                <div className="ledger-row-value">
                  {rawBaseMonthly !== billedBaseMonthly ? (
                    <span className="font-mono tabular-nums break-keep">
                      <span className="inline-block text-[11px] text-[#9CA3AF] line-through mr-1.5">
                        월{'\u00A0'}{rawBaseMonthly.toLocaleString()}원
                      </span>
                      <span className="inline-block text-sm font-extrabold text-[#111827] dark:text-white">
                        월{'\u00A0'}{billedBaseMonthly.toLocaleString()}원
                      </span>
                    </span>
                  ) : (
                    <span className="text-sm font-extrabold text-[#111827] dark:text-white font-mono tabular-nums break-keep">
                      월{'\u00A0'}{rawBaseMonthly.toLocaleString()}원
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* 차감 1: 웅진프리드 상조결합 월 지원금 (아래 프리드 납입 블록과 직결 안내) */}
            {hasPreedBenefit && (
              <div className="ledger-row px-3.5 sm:px-4 py-2 bg-white dark:bg-[#131C2E] text-xs">
                <div className="ledger-row-label space-y-0.5">
                  <div className="font-semibold text-[#111827] dark:text-slate-100">
                    (-) {effectiveHiSummary?.comboLabel || `Hi구독플러스 ${preedAccounts}구좌`} 월 지원{isPreed36On60Sub ? ' (1~36개월)' : ''}
                  </div>
                  <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
                    ↳ 아래 Hi구독플러스 별도 납입(만기 100% 환급) 조건
                  </div>
                </div>
                <span className="ledger-row-value text-sm font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  월{'\u00A0'}-{hiPlusMonthly.toLocaleString()}원
                </span>
              </div>
            )}

            {/* 차감 2: 제휴카드 매월 혜택 */}
            {hasSubCardActive && (
              <div className="ledger-row px-3.5 sm:px-4 py-2 bg-white dark:bg-[#131C2E] text-xs">
                <span className="ledger-row-label font-medium text-[#374151] dark:text-slate-300">
                  (-) {currentCard?.shortName || currentCard?.name || '제휴카드'} ({resolvedCardBenefitLabel})
                </span>
                <span className="ledger-row-value text-sm font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  월{'\u00A0'}-{cardDiscount.toLocaleString()}원
                </span>
              </div>
            )}

            {/* 첫달 및 이후 청구금 빨간 별표 안내 */}
            <div className="px-3.5 sm:px-4 py-2 bg-white dark:bg-[#131C2E]">
              <SubscriptionFirstMonthBillingNotice subSummary={subSummary} fmtCat={formatCat} fmtModel={formatMod} />
            </div>

            {/* 최종 월 체감 구독료 & 구간별·약정 총 혜택가 */}
            <div className="px-3.5 sm:px-4 py-3 bg-[#F8FAFC] dark:bg-slate-900/80 border-t-2 border-[#111827] dark:border-rose-500 space-y-2.5">
              {hasMultiPhaseFeel ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-white">
                    구간별 월 체감 구독료
                  </span>
                  <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 break-keep text-right">
                    {isPreed36On60Sub && !isMixed
                      ? '1~36M Hi구독플러스 집중 · 37~60M 분리'
                      : '36·60개월 구간 분리 산출'}
                  </span>
                </div>
              ) : (
                <div className="ledger-row items-center">
                  <span className="ledger-row-label text-xs sm:text-[13px] font-black text-[#111827] dark:text-white">
                    최종 월 체감 구독료 ({periodLabel})
                  </span>
                  <div className="ledger-row-value">
                    {finalSurplus.isSurplusZone ? (
                      <div className="text-right space-y-0.5">
                        <div className="text-lg sm:text-xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap">
                          월{'\u00A0'}0원
                        </div>
                        {finalSurplus.monthlySurplus > 0 && (
                          <div className="inline-flex items-center px-2 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
                            +월{'\u00A0'}{finalSurplus.monthlySurplus.toLocaleString()}원 입금
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-lg sm:text-xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap">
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
        </section>
      </div>

      {/* 3-B. ① 일반구매 · ② 구독구매 상세 내역 직하단(상조·환급 설명 바로 위): 통합 최종 혜택 합계(최종 혜택가) */}
      <HybridBottomCombinedNetSummaryCard
        generalRawNet={generalSummary.rawNet}
        subFinalTotalFee={finalTotalFee}
        hybridCombinedNetTotal={hybridCombinedNetTotal}
        hybridTotalDiscountAndSupport={hybridTotalDiscountAndSupport}
        periodLabel={periodLabel}
      />

      {/* 4. 웅진프리드라이프 상조·라이프케어 결합 조건 상세 및 제휴카드 전월실적 */}
      {(hasSubPreedActive ||
        (!planState.hideHiPreed &&
          generalHiPreedAcc > 0 &&
          Boolean(generalHiPreedSummary)) ||
        Boolean(hasSubCardActive && currentCard && currentCardTier)) && (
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
            <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-[#111827] dark:text-white break-keep">
                <ShieldCheck className="w-4 h-4 text-[#374151] dark:text-slate-300 shrink-0" />
                <span>↳ [위 선지원금 조건] {generalHiPreedSummary.comboLabel || 'Hi프리드'} · 1~150회 별도 납입 · 만기 100% 환급</span>
              </span>
              <span className="text-[11.5px] font-extrabold text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums break-keep">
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
      )}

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
