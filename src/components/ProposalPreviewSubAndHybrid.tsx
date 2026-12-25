import React, { useEffect, useState } from 'react';
import {
  AffiliateCardId,
  calculateSubscriptionSummary,
  getPlanVisualTheme,
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  HiPlusCounts,
  MAX_FREED_ACCOUNTS,
  normalizeSubscriptionPeriod,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  isHiPlusCardSpendMetCounts,
  PreedPromoSelectOptions,
  PreedPromotionTriggerBanner,
} from './PreedPromotionPopupModal';
import {
  ShieldCheck,
  User,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import { HybridProposalSection } from './HybridProposalSection';
import {
  CardSpendProgressBarBox,
  SubscriptionBottomNetSummaryCard,
  SubscriptionFirstMonthBillingNotice,
  SubscriptionTermTotalsBox,
} from './ProposalComplianceBlocks';
import { ProposalSubscriptionItemsPopupCard } from './ProposalItemsPopupModal';
import {
  getEffectiveStoreDisplayName,
} from '../utils/shareQuoteCodec';

const sanitizeFiveYearText = (text?: string): string => {
  if (!text) return '';
  return text.replace(/3년\s*(무상|A\/?S)/gi, '5년 $1');
};

const resolveMastheadCareSummary = (
  items?: any[],
  fallbackCare?: string
): string => {
  const list = Array.isArray(items) && items.length > 0 ? items : [{}];
  const cares = list.map((it) =>
    sanitizeFiveYearText((it?.careService || fallbackCare || '').trim())
  );
  if (cares.every((c) => c.includes('케어없음'))) {
    return '5년 무상 A/S 포함';
  }
  if (cares.every((c) => c.includes('셀프케어'))) {
    return '5년 무상 A/S · 셀프케어 포함';
  }
  return '5년 무상 A/S · 전문케어 포함';
};

export const ProposalPreviewSubAndHybrid: React.FC<Record<string, any>> = ({
  activeCustomer,
  activePlan,
  cardMonthlyDiscount,
  currentCard,
  currentCardTier,
  finalMonthlyFee,
  fmtCat,
  fmtModel,
  generalHiPreedSummary,
  generalSummary,
  hasBothPlans,
  hiPlusMonthlySupport,
  hybridCombinedNetTotal,
  hybridTotalDiscountAndSupport,
  onApplyHiPlusPromo,
  onOpenSubGuide,
  periodLabel,
  representativePeriod,
  state,
  subCardBenefitLabel,
  subHeaderTitle,
  subSummary,
  totalBaseMonthly,
  useMobileFluid,
}) => {
  const todayText = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  const hasSubPreedActive =
    !state.hideSubPreed && (subSummary.hiSummary?.totalAccounts || 0) > 0;
  const hasSubCardActive =
    cardMonthlyDiscount > 0 && Boolean(currentCard) && Boolean(currentCardTier);
  const previewFullStoreName = getEffectiveStoreDisplayName();

  const originHasPreed = hasSubPreedActive && hiPlusMonthlySupport > 0;
  const originHasCard = hasSubCardActive;
  const defaultCompareMode: 'both' | 'preed' | 'card' | 'base' =
    originHasPreed && originHasCard
      ? 'both'
      : originHasPreed
      ? 'preed'
      : originHasCard
      ? 'card'
      : 'base';

  const [subCompareMode, setSubCompareMode] = useState<
    'both' | 'preed' | 'card' | 'base'
  >(defaultCompareMode);

  useEffect(() => {
    setSubCompareMode(defaultCompareMode);
  }, [activePlan, state.quoteMode, defaultCompareMode]);

  const handleSelectHiPlusPromo = (
    nextCounts: HiPlusCounts,
    options?: PreedPromoSelectOptions
  ) => {
    if (!onApplyHiPlusPromo) return;
    const nextTotal =
      (nextCounts.hi72 || 0) +
      (nextCounts.hi90 || 0) +
      (nextCounts.hi108 || 0);
    const shouldShowCard =
      originHasCard ||
      Boolean(options?.autoActivateSubCard ?? isHiPlusCardSpendMetCounts(nextCounts));
    setSubCompareMode(
      nextTotal > 0
        ? shouldShowCard
          ? 'both'
          : 'preed'
        : originHasCard
        ? 'card'
        : 'base'
    );
    onApplyHiPlusPromo(nextCounts, options);
  };

  const effectiveViewState =
    state.quoteMode !== 'subscription' || subCompareMode === defaultCompareMode
      ? state
      : subCompareMode === 'preed'
      ? {
          ...state,
          selectedCardId: 'none' as AffiliateCardId,
          selectedCardTierId: '',
          subLotteBilling5p: false,
        }
      : subCompareMode === 'card'
      ? {
          ...state,
          hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
        }
      : {
          ...state,
          hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
          selectedCardId: 'none' as AffiliateCardId,
          selectedCardTierId: '',
          subLotteBilling5p: false,
        };

  const viewSubSummary =
    state.quoteMode === 'subscription' && subCompareMode !== defaultCompareMode
      ? calculateSubscriptionSummary(effectiveViewState)
      : subSummary;

  const hiSummary = viewSubSummary.hiSummary || {
    totalAccounts: 0,
    totalHiPlusSupport: 0,
    totalMonthlyDeposit: 0,
    totalMaturityRefund: 0,
  };
  const viewHiPlusMonthly = Number(viewSubSummary.hiPlusMonthly) || 0;
  const viewCardDiscount = Number(viewSubSummary.cardDiscount) || 0;
  const viewCurrentCard = viewSubSummary.currentCard;
  const viewCurrentCardTier = viewSubSummary.currentCardTier;
  const hasPreedBenefit =
    !effectiveViewState.hideSubPreed &&
    (hiSummary.totalAccounts || 0) > 0 &&
    viewHiPlusMonthly > 0;
  const viewHasSubCardActive =
    viewCardDiscount > 0 && Boolean(viewCurrentCard) && Boolean(viewCurrentCardTier);

  const viewFinalMonthlyFee = Number(viewSubSummary.finalMonthlyFee) || 0;
  const viewFinalTotalFee = Number(viewSubSummary.finalTotalFee) || 0;
  const finalSurplus = getSubscriptionSurplusMeta(
    viewFinalMonthlyFee,
    viewSubSummary.hiPlusPayoutMethod
  );
  void finalMonthlyFee;
  void viewFinalTotalFee;

  const lotteBillingDiscount = Math.max(
    0,
    Number(viewSubSummary.subLotteBillingDiscount) || 0
  );
  const resolvedSubCardBenefitLabel =
    getSubCardBenefitLabel(viewCurrentCard || currentCard);
  const rawTotalBaseMonthly =
    typeof viewSubSummary.rawTotalBaseMonthly === 'number'
      ? viewSubSummary.rawTotalBaseMonthly
      : totalBaseMonthly;
  const viewTotalBaseMonthly =
    typeof viewSubSummary.totalBaseMonthly === 'number'
      ? viewSubSummary.totalBaseMonthly
      : totalBaseMonthly;
  const totalOneTimeCb = Math.max(0, Number(viewSubSummary.totalSubCashback) || 0);
  const phaseSegments: SubscriptionPhaseSegment[] = Array.isArray(
    viewSubSummary.phaseSegments
  )
    ? viewSubSummary.phaseSegments
    : [];
  const isMixed = Boolean(viewSubSummary.isMixedPeriod) && phaseSegments.length >= 2;
  const isPreed36On60Sub = Boolean(viewSubSummary.isPreed36On60Sub);
  const hasMultiPhaseFeel =
    Boolean(viewSubSummary.hasMultiPhaseFeel || viewSubSummary.isMixedPeriod) &&
    phaseSegments.length >= 2;
  const targetCardMinSpend = Number(viewSubSummary.targetCardMinSpend) || 0;
  const recognizedPreedSpend = Number(viewSubSummary.recognizedPreedSpend) || 0;

  const originCardShort =
    currentCard?.shortName || currentCard?.name || '제휴카드';
  const proposalHeroLabel =
    subCompareMode === 'both'
      ? `Hi구독플러스 + ${originCardShort} 혜택 적용`
      : subCompareMode === 'preed'
      ? originHasCard
        ? 'Hi구독플러스 단독 적용 (카드 미적용)'
        : 'Hi구독플러스 지원금 적용'
      : subCompareMode === 'card'
      ? `${originCardShort} ${getSubCardBenefitLabel(currentCard)} 적용`
      : '원래의 기본 구독료 기준';

  const renderOriginalMonthlyFeeBlock = () => {
    if (isMixed) {
      return (
        <div className="space-y-1 pb-1.5 border-b border-[#F1F5F9]">
          <div className="text-[11.5px] font-bold text-[#374151]">
            구간별 원래의 월 구독료 ({viewSubSummary.displayItems.length}품목)
          </div>
          {phaseSegments.map((seg) => {
            const segRaw = seg.rawBaseMonthly ?? seg.baseMonthly;
            return (
              <div key={`sub-orig-${seg.key}`} className="ledger-row text-xs">
                <span className="ledger-row-label font-medium text-[#4B5563]">
                  • {seg.startMonth}~{seg.endMonth}개월 ({seg.activeItemCount}품목)
                </span>
                <span className="ledger-row-value font-extrabold text-[#111827] font-mono tabular-nums">
                  {segRaw !== seg.baseMonthly ? (
                    <>
                      <span className="text-[11px] text-[#9CA3AF] line-through mr-1.5">
                        월 {segRaw.toLocaleString()}원
                      </span>
                      월 {seg.baseMonthly.toLocaleString()}원
                    </>
                  ) : (
                    <>월 {segRaw.toLocaleString()}원</>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div className="ledger-row text-[#111827]">
        <span className="ledger-row-label font-bold text-[#374151]">
          원래의 월 구독료 ({viewSubSummary.displayItems.length}품목)
        </span>
        {rawTotalBaseMonthly !== viewTotalBaseMonthly ? (
          <span className="ledger-row-value font-mono tabular-nums">
            <span className="inline-block text-xs text-[#9CA3AF] line-through mr-1.5">
              월 {rawTotalBaseMonthly.toLocaleString()}원
            </span>
            <span className="inline-block font-extrabold text-[#111827]">
              월 {viewTotalBaseMonthly.toLocaleString()}원
            </span>
          </span>
        ) : (
          <span className="ledger-row-value font-extrabold text-[#111827] font-mono tabular-nums">
            월 {rawTotalBaseMonthly.toLocaleString()}원
          </span>
        )}
      </div>
    );
  };

  return (
    <>
      {/* ==================== CASE B: 고객 제시용 구독 제안서 (A4 공식 종이 문서) ==================== */}
      {state.quoteMode === 'subscription' && (
        <div className="space-y-5">
          {/* 1. 공식 문서 마스트헤드 */}
          <div className="border-b-2 border-[#111827] pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-black tracking-widest text-[#111827] uppercase whitespace-nowrap">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-bold text-[#4B5563] break-keep">
                  {previewFullStoreName} · 가전 구독 견적 제안서
                </span>
                {hasBothPlans && (
                  <span
                    style={{ backgroundColor: getPlanVisualTheme(activePlan).accentHex }}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] text-white text-[11px] font-black tracking-tight shadow-2xs whitespace-nowrap"
                  >
                    제안 {activePlan}안
                  </span>
                )}
                {activeCustomer && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] border border-[#D1D5DB] text-[#111827] text-[11px] font-bold break-keep max-w-full">
                    <User className="w-3 h-3 shrink-0" />
                    {activeCustomer.name} 고객님 귀하
                  </span>
                )}
              </div>
              <h1 className="text-lg sm:text-2xl font-black text-[#111827] tracking-tight break-keep leading-snug">
                {subHeaderTitle}
              </h1>
            </div>

            <div className="@min-[580px]:text-right space-y-1 max-w-full">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] text-xs font-bold text-[#111827] break-keep max-w-full">
                <ShieldCheck className="w-3.5 h-3.5 text-[#374151] shrink-0" />
                <span>
                  {resolveMastheadCareSummary(
                    subSummary.displayItems,
                    state.careService
                  )}
                </span>
              </div>
              <div className="text-[11px] text-[#6B7280] font-medium font-mono tabular-nums">
                발행일 {todayText}
              </div>
            </div>
          </div>

          {/* 2. [섹션 1] 맞춤 월 체감 구독료 & 최종 혜택가 요약표 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] break-keep">
                1. {hasMultiPhaseFeel ? '구간별 월 체감 구독료 · 최종 혜택가' : '월 체감 구독료 · 최종 혜택가 요약'}
              </h2>
              {viewSubSummary.totalSubBenefit > 0 && (
                <span className="text-xs font-bold text-[#374151] font-mono tabular-nums whitespace-nowrap">
                  총 할인·지원 혜택 -{viewSubSummary.totalSubBenefit.toLocaleString()}원
                </span>
              )}
            </div>

            <div className="border-y-2 border-[#111827] bg-[#FAFAFA] p-3.5 sm:p-4 space-y-3">
              {(originHasPreed || originHasCard) && (
                <div className="no-print">
                  {originHasPreed && originHasCard ? (
                    <div className="grid grid-cols-3 mobile-keep-grid gap-1.5 bg-[#E5E7EB]/70 p-1 rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('both')}
                        className={`py-1.5 px-1 sm:px-1.5 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'both'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        Hi구독플러스+카드
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('preed')}
                        className={`py-1.5 px-1 sm:px-1.5 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'preed'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        Hi구독플러스만
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('card')}
                        className={`py-1.5 px-1 sm:px-1.5 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'card'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        제휴카드만
                      </button>
                    </div>
                  ) : originHasCard ? (
                    <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 bg-[#E5E7EB]/70 p-1 rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('card')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'card'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        제휴카드 ({originCardShort})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('base')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'base'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        혜택 미적용 (원 구독료)
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 bg-[#E5E7EB]/70 p-1 rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('preed')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'preed'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        Hi구독플러스 지원 적용
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('base')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          subCompareMode === 'base'
                            ? 'font-extrabold bg-[#111827] text-white'
                            : 'font-semibold text-[#374151] hover:bg-white/60'
                        }`}
                      >
                        혜택 미적용 (원 구독료)
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-extrabold text-[#111827] break-keep">
                    {proposalHeroLabel}
                  </span>
                  <span className="text-xs font-semibold text-[#4B5563] font-mono tabular-nums whitespace-nowrap shrink-0">
                    약정 {periodLabel}
                  </span>
                </div>

                {!hasMultiPhaseFeel && (
                  <>
                    <div className="flex items-baseline justify-between gap-2 flex-wrap py-1 border-b border-[#E5E7EB]">
                      <span className="text-xs font-bold text-[#374151] font-mono tabular-nums">
                        원래의 월 구독료: <strong className="font-extrabold text-[#111827]">월 {rawTotalBaseMonthly.toLocaleString()}원</strong>
                      </span>
                      <span
                        className={`${
                          Math.max(0, viewFinalMonthlyFee) >= 1_000_000
                            ? 'text-2xl sm:text-3xl tracking-tighter'
                            : Math.max(0, viewFinalMonthlyFee) >= 100_000
                            ? 'text-2xl sm:text-[2rem] tracking-tighter'
                            : 'text-3xl sm:text-[2.25rem] tracking-tight'
                        } font-black text-[#E60012] font-mono tabular-nums whitespace-nowrap ml-auto leading-tight`}
                      >
                        <span className="font-sans text-xs sm:text-sm font-extrabold text-[#E60012] mr-1.5 align-baseline">
                          체감가
                        </span>
                        {finalSurplus.isSurplusZone ? (
                          '월\u00A00원'
                        ) : (
                          <>
                            월{'\u00A0'}
                            <SpringNumberFlow
                              value={Math.max(0, viewFinalMonthlyFee)}
                              suffix="원"
                            />
                          </>
                        )}
                      </span>
                    </div>

                    {finalSurplus.monthlySurplus > 0 && (
                      <div className="rounded-[4px] bg-[#E60012] text-white px-3 py-1.5 text-xs sm:text-sm font-bold text-center font-mono tabular-nums break-keep">
                        + 매월 {finalSurplus.monthlySurplus.toLocaleString()}원 고객 계좌 초과 입금
                      </div>
                    )}
                  </>
                )}

                {!hasPreedBenefit && !viewHasSubCardActive && (
                  <SubscriptionFirstMonthBillingNotice subSummary={viewSubSummary} fmtCat={fmtCat} fmtModel={fmtModel} />
                )}
                <SubscriptionTermTotalsBox subSummary={viewSubSummary} />
              </div>
            </div>
          </div>

          {!state.hideSubPreed && onApplyHiPlusPromo && (
            <PreedPromotionTriggerBanner
              variant="hiplus"
              currentCounts={effectiveViewState.hiPlusCounts}
              supportPeriodMonths={
                Number(viewSubSummary.effectiveHiPlusPeriod) ||
                representativePeriod
              }
              maxSelectableCount={MAX_FREED_ACCOUNTS}
              onSelectCounts={handleSelectHiPlusPromo}
              previewQuoteState={state}
            />
          )}

          {/* 2-B. 프로모션 버튼 직하단: 구독 구성 모델 및 개별 원 구독료 즉시 확인 (일반 견적서 STEP 1 대칭) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] break-keep">
                2. 구독 가전 구성 및 무상 케어
              </h2>
              {onOpenSubGuide && hasPreedBenefit && (
                <button
                  type="button"
                  onClick={onOpenSubGuide}
                  className="no-print text-xs font-bold text-[#111827] underline cursor-pointer"
                >
                  Hi구독플러스 →
                </button>
              )}
            </div>

            <ProposalSubscriptionItemsPopupCard
              items={subSummary.displayItems}
              fallbackPeriod={normalizeSubscriptionPeriod(
                state.subscriptionPeriod,
                60
              )}
              periodLabel={periodLabel}
              totalPrincipal={Math.max(0, Number(subSummary.totalPrincipal) || 0)}
              rawTotalBaseMonthly={rawTotalBaseMonthly}
              finalNetTotal={Math.max(0, Number(viewSubSummary.finalTotalFee) || 0)}
              showOnlinePriceComparison={Boolean(state.showSubOnlinePriceComparison)}
              isMixedPeriod={isMixed}
              fallbackCare={state.careService}
              fmtCat={fmtCat}
              fmtModel={fmtModel}
              stepBadge="STEP 1"
            />
          </div>

          {/* 3. [섹션 3] 월 할인 산출 및 웅진프리드 상조결합 조건 */}
          {(hasPreedBenefit || viewHasSubCardActive) && (
            <div className="space-y-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] break-keep">
                3.{' '}
                {hasPreedBenefit
                  ? '월 할인 산출 내역 및 Hi구독플러스 납입 · 환급 조건'
                  : `월 구독 할인 및 제휴카드(${resolvedSubCardBenefitLabel}) 실적 안내`}
              </h2>

              {hasPreedBenefit ? (
                <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-3.5 items-stretch">
                  <div className="rounded-[4px] border border-[#D1D5DB] border-t-2 border-t-[#111827] bg-white p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                          A. 월 구독 요금 및 할인 산출 내역
                        </span>
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] text-[#374151] text-[11px] font-semibold whitespace-nowrap shrink-0">
                          {isMixed ? periodLabel : `1~${representativePeriod}개월`}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs sm:text-sm">
                        {renderOriginalMonthlyFeeBlock()}
                        <div className="ledger-row text-[#111827]">
                          <div className="ledger-row-label space-y-0.5">
                            <div className="font-semibold text-[#111827]">
                              (-) {hiSummary.comboLabel || `Hi구독플러스 ${hiSummary.totalAccounts}구좌`} 월 지원
                              {isPreed36On60Sub ? ' (1~36개월)' : ''}
                            </div>
                            <div className="text-[10.5px] font-medium text-[#6B7280]">
                              {isPreed36On60Sub
                                ? '↳ 1~36개월 집중 수령(37~60개월 0원) · B항목 만기 100% 환급 조건'
                                : '↳ B항목 Hi구독플러스 별도 납입(만기 100% 환급) 조건'}
                            </div>
                          </div>
                          <span className="ledger-row-value font-bold text-[#111827] font-mono tabular-nums">
                            월 -{viewHiPlusMonthly.toLocaleString()}원
                          </span>
                        </div>
                        {viewHasSubCardActive && viewCurrentCard && (
                          <div className="ledger-row text-[#111827]">
                            <span className="ledger-row-label font-medium text-[#374151]">
                              (-) {viewCurrentCard.shortName || viewCurrentCard.name} ({resolvedSubCardBenefitLabel})
                            </span>
                            <span className="ledger-row-value font-bold text-[#111827] font-mono tabular-nums">
                              월 -{viewCardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <SubscriptionFirstMonthBillingNotice subSummary={viewSubSummary} fmtCat={fmtCat} fmtModel={fmtModel} />
                      {hasMultiPhaseFeel && phaseSegments.length >= 2 ? (
                        <div className="pt-2 border-t-2 border-[#111827] flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <span className="text-xs font-extrabold text-[#111827] break-keep">
                            구간별 월 체감 구독료
                          </span>
                          <div className="flex flex-col items-end gap-0.5 ml-auto text-right font-mono tabular-nums">
                            {phaseSegments.map((seg) => (
                              <span
                                key={`boxa-preed-${seg.key}`}
                                className="text-xs sm:text-sm font-black text-[#E60012] leading-snug break-keep"
                              >
                                <span className="text-[11px] font-bold text-[#374151] mr-1.5">
                                  {seg.startMonth}~{seg.endMonth}개월
                                </span>
                                {seg.surplusFinalMonthly > 0
                                  ? `월 0원 (+${seg.surplusFinalMonthly.toLocaleString()}원)`
                                  : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t-2 border-[#111827] ledger-row items-center">
                          <span className="ledger-row-label text-xs font-extrabold text-[#111827]">
                            최종 월 체감 구독료
                          </span>
                          <span className="ledger-row-value text-base sm:text-lg font-black text-[#E60012] font-mono tabular-nums">
                            {finalSurplus.isSurplusZone ? (
                              <>
                                <span className="inline-block">월 0원</span>{' '}
                                <span className="inline-block text-xs sm:text-sm font-extrabold">
                                  (+{finalSurplus.monthlySurplus.toLocaleString()}원)
                                </span>
                              </>
                            ) : (
                              `월 ${Math.max(0, viewFinalMonthlyFee).toLocaleString()}원`
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-[4px] border border-[#D1D5DB] border-t-2 border-t-[#111827] bg-[#FAFAFA] p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#111827] break-keep">
                          B. [위 지원금 조건] Hi구독플러스 납입 · 100% 환급
                        </span>
                        <span className="px-2 py-0.5 rounded-[3px] bg-white border border-[#D1D5DB] text-[#111827] text-[11px] font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                          {hiSummary.totalAccounts}구좌
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#4B5563] leading-snug break-keep">
                        A항목의 월 지원금은 <strong className="font-bold text-[#111827]">{hiSummary.comboLabel || 'Hi구독플러스'} 별도 가입·납입</strong> 조건으로 지급되며, 전환 서비스 미이용 시 만기에 원금 100%를 돌려받습니다.
                      </p>
                      <div className="grid grid-cols-1 min-[360px]:grid-cols-3 mobile-keep-grid gap-1.5 min-[360px]:text-center pt-0.5">
                        <div className="bg-white rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] min-w-0 overflow-hidden">
                          <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] break-keep leading-tight">
                            1~90회 별도납입
                          </div>
                          <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                            월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
                          </div>
                        </div>
                        <div className="bg-white rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] min-w-0 overflow-hidden">
                          <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] break-keep leading-tight">
                            91~120회 거치
                          </div>
                          <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                            월 0원
                          </div>
                        </div>
                        <div className="bg-white rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#CBD5E1] min-w-0 overflow-hidden">
                          <div className="text-[10px] sm:text-[10.5px] font-bold text-[#111827] break-keep leading-tight">
                            120회 만기환급
                          </div>
                          <div className="text-[10.5px] @min-[680px]:text-sm font-black tracking-tighter text-[#E60012] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                            {Math.round(hiSummary.totalMaturityRefund / 10000).toLocaleString()}만원
                          </div>
                        </div>
                      </div>
                    </div>

                    {viewHasSubCardActive && targetCardMinSpend > 0 && viewCurrentCard ? (
                      <CardSpendProgressBarBox
                        cardName={viewCurrentCard.shortName || viewCurrentCard.name}
                        benefitLabel={resolvedSubCardBenefitLabel}
                        cardDiscount={viewCardDiscount}
                        minSpendLabel={viewCurrentCardTier?.minSpendLabel}
                        targetMinSpend={targetCardMinSpend}
                        recognizedPreedSpend={recognizedPreedSpend}
                        hasSubPreedActive={hasPreedBenefit}
                        compact
                      />
                    ) : (
                      <div className="rounded-[4px] bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#1F2937] flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#4B5563] break-keep">
                          미이용 시 120개월 만기 납입원금 100% 환급
                        </span>
                        <span className="font-bold text-[#111827] whitespace-nowrap">
                          제1금융권 8개 은행 보증
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                viewHasSubCardActive &&
                viewCurrentCard &&
                viewCurrentCardTier && (
                  <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-3.5 items-stretch">
                    <div className="rounded-[4px] border border-[#D1D5DB] border-t-2 border-t-[#111827] bg-white p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                            A. 월 구독 요금 및 할인 산출 내역
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] text-[#374151] text-[11px] font-semibold whitespace-nowrap shrink-0">
                            {isMixed ? periodLabel : `1~${representativePeriod}개월`}
                          </span>
                        </div>
                        <div className="space-y-2 text-xs sm:text-sm">
                          {renderOriginalMonthlyFeeBlock()}
                          <div className="ledger-row text-[#111827]">
                            <span className="ledger-row-label font-medium text-[#374151]">
                              (-) {viewCurrentCard.shortName || viewCurrentCard.name} ({resolvedSubCardBenefitLabel})
                            </span>
                            <span className="ledger-row-value font-bold text-[#111827] font-mono tabular-nums">
                              월 -{viewCardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <SubscriptionFirstMonthBillingNotice subSummary={viewSubSummary} fmtCat={fmtCat} fmtModel={fmtModel} />
                        {hasMultiPhaseFeel && phaseSegments.length >= 2 ? (
                          <div className="pt-2 border-t-2 border-[#111827] flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                            <span className="text-xs font-extrabold text-[#111827] break-keep">
                              구간별 월 체감 구독료
                            </span>
                            <div className="flex flex-col items-end gap-0.5 ml-auto text-right font-mono tabular-nums">
                              {phaseSegments.map((seg) => (
                                <span
                                  key={`boxa-card-${seg.key}`}
                                  className="text-xs sm:text-sm font-black text-[#E60012] leading-snug break-keep"
                                >
                                  <span className="text-[11px] font-bold text-[#374151] mr-1.5">
                                    {seg.startMonth}~{seg.endMonth}개월
                                  </span>
                                  {seg.surplusFinalMonthly > 0
                                    ? `월 0원 (+${seg.surplusFinalMonthly.toLocaleString()}원)`
                                    : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="pt-2 border-t-2 border-[#111827] ledger-row items-center">
                            <span className="ledger-row-label text-xs font-extrabold text-[#111827]">
                              제휴카드 반영 월 체감가
                            </span>
                            <span className="ledger-row-value text-base sm:text-lg font-black text-[#E60012] font-mono tabular-nums">
                              {finalSurplus.isSurplusZone
                                ? '월 0원'
                                : `월 ${Math.max(0, viewFinalMonthlyFee).toLocaleString()}원`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[4px] border border-[#D1D5DB] border-t-2 border-t-[#111827] bg-[#FAFAFA] p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                            B. 전월 실적 및 혜택 요약
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] bg-white border border-[#D1D5DB] text-[#111827] text-[11px] font-bold whitespace-nowrap shrink-0">
                            {viewCurrentCard.shortName || viewCurrentCard.name}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 mobile-keep-grid gap-1.5 min-[360px]:text-center pt-0.5">
                          <div className="bg-white rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] min-w-0 overflow-hidden">
                            <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] break-keep leading-tight">
                              실적 기준
                            </div>
                            <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                              {viewCurrentCardTier.minSpendShort}↑
                            </div>
                          </div>
                          <div className="bg-white rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] min-w-0 overflow-hidden">
                            <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] break-keep leading-tight">
                              월 할인
                            </div>
                            <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                              -{viewCardDiscount.toLocaleString()}원
                            </div>
                          </div>
                          <div className="bg-white rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#CBD5E1] min-w-0 overflow-hidden">
                            <div className="text-[10px] sm:text-[10.5px] font-bold text-[#111827] break-keep leading-tight">
                              약정 총 혜택
                            </div>
                            <div className="text-[10.5px] @min-[680px]:text-sm font-black tracking-tighter text-[#E60012] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                              -{viewSubSummary.totalSubBenefit.toLocaleString()}원
                            </div>
                          </div>
                        </div>
                      </div>
                      <CardSpendProgressBarBox
                        cardName={viewCurrentCard.shortName || viewCurrentCard.name}
                        benefitLabel={resolvedSubCardBenefitLabel}
                        cardDiscount={viewCardDiscount}
                        minSpendLabel={viewCurrentCardTier.minSpendLabel}
                        targetMinSpend={viewCurrentCardTier.minSpendAmount || 0}
                        recognizedPreedSpend={0}
                        hasSubPreedActive={false}
                        compact
                      />
                      {(lotteBillingDiscount > 0 || totalOneTimeCb > 0) && (
                        <div className="text-[11px] font-semibold text-[#374151] font-mono tabular-nums">
                          {lotteBillingDiscount > 0 && totalOneTimeCb > 0
                            ? `※ 5% 청구할인(-${lotteBillingDiscount.toLocaleString()}원) · 캐시백(-${totalOneTimeCb.toLocaleString()}원) 포함`
                            : lotteBillingDiscount > 0
                            ? `※ 롯데카드 5% 청구할인(-${lotteBillingDiscount.toLocaleString()}원) 포함`
                            : `※ 캐시백(-${totalOneTimeCb.toLocaleString()}원) 포함`}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}

              <SubscriptionBottomNetSummaryCard subSummary={viewSubSummary} />
            </div>
          )}

          {/* 4. 필수 확인 사항 */}
          {hasPreedBenefit ? (
            <div className="rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] p-3.5 sm:p-4 space-y-2 text-xs text-[#374151]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E5E7EB] pb-1.5">
                <span className="font-extrabold text-[#111827]">
                  Hi구독플러스 필수 확인사항
                </span>
                <span className="text-[11px] font-medium text-[#6B7280]">
                  할부거래법 제27조 제1금융권 8개 은행 지급보증
                </span>
              </div>
              <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] leading-relaxed break-keep">
                <div>
                  <strong className="text-[#111827]">· 지원금 지급:</strong> 구독 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독기간 매월 계좌로 현금 지원금이 별도 입금됩니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 만기 100% 환급:</strong> 1~90회 납입 및 91~120회(30개월) 0원 거치 후 120개월 만기 해약 신청 시(전환 서비스 미이용 시) 납입 원금 100%를 환급합니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 중도 해지 유의:</strong> 중도 해지·3회 이상 연체 시 지원금 중단·환수 및 잔여 구독료 본인 부담 전환(공정위 해약환급금 고시 적용 · 수령 후 14일 내 청약철회 가능).
                </div>
                <div>
                  <strong className="text-[#111827]">· 상품 성격·보증:</strong> 예·적금이 아닌 선불식 할부거래(라이프케어) 상품이며, 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증으로 보전합니다.
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] p-3.5 sm:p-4 space-y-2 text-xs text-[#374151]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E5E7EB] pb-1.5">
                <span className="font-extrabold text-[#111827]">
                  구독 및 제휴카드 유의사항
                </span>
                <span className="text-[11px] font-medium text-[#6B7280]">
                  공식 구독 약정 기준
                </span>
              </div>
              <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] leading-relaxed break-keep">
                <div>
                  <strong className="text-[#111827]">· 약정 및 케어:</strong> 약정 기간 무상 A/S 및 선택 케어가 제공되며 만료 시 소유권이 이전됩니다(중도 해지 시 위약금·철거비 발생 가능).
                </div>
                {hasSubCardActive && (
                  <div>
                    <strong className="text-[#111827]">· 제휴카드 기준:</strong> 자동이체 등록 및 전월 이용실적 충족 시 매월 혜택이 적용되며 카드사 정책·결제일에 따라 일부 변동될 수 있습니다.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== CASE C: 일반+구독 혼합 제안서 ==================== */}
      {state.quoteMode === 'hybrid' && (
        <HybridProposalSection
          variant="staff"
          planState={state}
          activePlan={activePlan}
          hasBothPlans={hasBothPlans}
          activeCustomer={activeCustomer}
          customerName={activeCustomer?.name}
          storeName={previewFullStoreName}
          createdAt={todayText}
          useMobileFluid={useMobileFluid}
          generalSummary={generalSummary}
          generalHiPreedSummary={generalHiPreedSummary}
          subSummary={subSummary}
          hiPlusSummary={subSummary.hiSummary}
          currentCard={currentCard}
          currentCardTier={currentCardTier}
          subCardBenefitLabel={subCardBenefitLabel}
          hybridTotalDiscountAndSupport={hybridTotalDiscountAndSupport}
          hybridCombinedNetTotal={hybridCombinedNetTotal}
          onApplyHiPlusPromo={onApplyHiPlusPromo}
          fmtCat={fmtCat}
          fmtModel={fmtModel}
        />
      )}
    </>
  );
};
