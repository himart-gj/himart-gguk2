import React, { useEffect, useState } from 'react';
import {
  AffiliateCardId,
  calculateSubscriptionSummary,
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  normalizeSubscriptionPeriod,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  ShieldCheck,
  User,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import { HybridProposalSection } from './HybridProposalSection';
import {
  CardSpendProgressBarBox,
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

  const viewSubInstantDiscount = Math.max(
    0,
    Number(viewSubSummary.subInstantDiscount) || 0
  );
  const lotteBillingDiscount = Math.max(
    0,
    Number(viewSubSummary.subLotteBillingDiscount) || 0
  );
  const viewPrincipalDiscount = viewSubInstantDiscount + lotteBillingDiscount;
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
  const targetCardMinSpend = Number(viewSubSummary.targetCardMinSpend) || 0;
  const recognizedPreedSpend = Number(viewSubSummary.recognizedPreedSpend) || 0;

  const originCardShort =
    currentCard?.shortName || currentCard?.name || '제휴카드';
  const proposalHeroLabel =
    subCompareMode === 'both'
      ? `프리드 + ${originCardShort} 결합 혜택 적용`
      : subCompareMode === 'preed'
      ? originHasCard
        ? '프리드만 단독 적용 (카드 미적용)'
        : '구독프리드 지원금 적용'
      : subCompareMode === 'card'
      ? `${originCardShort} ${getSubCardBenefitLabel(currentCard)} 적용`
      : '기본 구독료 기준';

  return (
    <>
      {/* ==================== CASE B: 고객 제시용 구독 제안서 ==================== */}
      {state.quoteMode === 'subscription' && (
        <div className="space-y-5">
          {/* 1. 공식 마스트헤드 */}
          <div className="border-b-2 border-[#111827] pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-black tracking-wider whitespace-nowrap">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-extrabold text-[#4B5563] break-keep">
                  {previewFullStoreName} · 가전 구독 제안서
                </span>
                {hasBothPlans && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-extrabold whitespace-nowrap">
                    견적 {activePlan}안
                  </span>
                )}
                {activeCustomer && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap">
                    <User className="w-3 h-3 shrink-0" />
                    {activeCustomer.name} 고객님
                  </span>
                )}
              </div>
              <h1 className="text-lg sm:text-2xl font-black text-[#111827] tracking-tight break-keep leading-snug">
                {subHeaderTitle}
              </h1>
            </div>

            <div className="@min-[580px]:text-right space-y-1 shrink-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F3F4F6] border border-[#D1D5DB] text-xs font-extrabold text-[#111827] whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>
                  {resolveMastheadCareSummary(
                    subSummary.displayItems,
                    state.careService
                  )}
                </span>
              </div>
              <div className="text-[11.5px] text-[#6B7280] font-medium font-mono tabular-nums">
                설계일 {todayText}
              </div>
            </div>
          </div>

          {/* 2. [핵심 블록 1] 맞춤 월 체감 구독료 & 최종 혜택가 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#111827] break-keep">
                  {isMixed ? '구간별 월 체감 구독료 · 최종 혜택가' : '맞춤 월 체감 구독료 · 최종 혜택가'}
                </h2>
              </div>
              {viewSubSummary.totalSubBenefit > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] text-xs font-extrabold font-mono tabular-nums whitespace-nowrap">
                  총 -{viewSubSummary.totalSubBenefit.toLocaleString()}원 혜택
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-[#D1D5DB] bg-white p-3.5 sm:p-4 space-y-3 shadow-2xs">
              {(originHasPreed || originHasCard) && (
                <div className="no-print space-y-1.5">
                  {originHasPreed && originHasCard ? (
                    <div className="grid grid-cols-3 mobile-keep-grid gap-1.5 bg-[#F3F4F6] p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('both')}
                        className={`py-2 px-1.5 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'both'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        프리드+카드
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('preed')}
                        className={`py-2 px-1.5 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'preed'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        프리드만
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('card')}
                        className={`py-2 px-1.5 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'card'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        제휴카드만
                      </button>
                    </div>
                  ) : originHasCard ? (
                    <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 bg-[#F3F4F6] p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('card')}
                        className={`py-2 px-2 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'card'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        제휴카드 ({originCardShort})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('base')}
                        className={`py-2 px-2 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'base'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        혜택 미적용
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 bg-[#F3F4F6] p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('preed')}
                        className={`py-2 px-2 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'preed'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        프리드 지원 적용
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubCompareMode('base')}
                        className={`py-2 px-2 rounded-lg text-xs transition cursor-pointer leading-tight ${
                          subCompareMode === 'base'
                            ? 'font-extrabold bg-[#111827] text-white shadow-xs'
                            : 'font-bold text-[#4B5563] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        혜택 미적용
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl bg-[#EFF6FF]/75 border-2 border-[#1D4ED8] p-3.5 sm:p-4 space-y-2.5 overflow-hidden">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-extrabold text-[#1E40AF] break-keep">
                    {proposalHeroLabel}
                  </span>
                  <span className="text-xs font-bold text-[#4B5563] font-mono tabular-nums whitespace-nowrap shrink-0">
                    {periodLabel}
                  </span>
                </div>

                {/* 36·60개월 혼합일 때는 합산 월요금 비노출 (바로 아래 양옆 구간 카드에 표시) */}
                {!isMixed && (
                  <>
                    <div className="flex items-baseline justify-end gap-2">
                      <span
                        className={`${
                          Math.max(0, viewFinalMonthlyFee) >= 1_000_000
                            ? 'text-2xl sm:text-3xl tracking-tighter'
                            : Math.max(0, viewFinalMonthlyFee) >= 100_000
                            ? 'text-2xl sm:text-[2rem] tracking-tighter'
                            : 'text-3xl sm:text-[2.25rem] tracking-tight'
                        } font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto leading-tight`}
                      >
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
                      <div className="rounded-lg bg-[#0F766E] text-white px-3 py-1.5 text-xs sm:text-sm font-extrabold text-center font-mono tabular-nums break-keep">
                        + 매월 {finalSurplus.monthlySurplus.toLocaleString()}원 계좌 초과 입금
                      </div>
                    )}
                  </>
                )}

                <SubscriptionTermTotalsBox subSummary={viewSubSummary} />
              </div>
            </div>
          </div>

          {/* 3. [핵심 블록 2] 월 혜택 및 프리드 납입·환급 구조 */}
          {(hasPreedBenefit || viewHasSubCardActive) && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#111827] break-keep">
                  {hasPreedBenefit
                    ? '월 지원금 · 프리드 100% 만기 환급 구조'
                    : `제휴카드 ${resolvedSubCardBenefitLabel} · 실적 안내`}
                </h2>
              </div>

              {hasPreedBenefit ? (
                <div className="grid grid-cols-1 @min-[720px]:grid-cols-2 gap-3.5 items-stretch">
                  <div className="rounded-xl border border-[#D1D5DB] bg-white p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                          A. 월 구독 지원 · 할인 내역
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] text-[11px] font-bold whitespace-nowrap shrink-0">
                          {isMixed ? periodLabel : `1~${representativePeriod}개월`}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        {!isMixed && (
                          <div className="ledger-row text-[#374151]">
                            <span className="ledger-row-label font-semibold">
                              원 구독료 ({viewSubSummary.displayItems.length}품목)
                            </span>
                            {viewPrincipalDiscount > 0 ? (
                              <span className="ledger-row-value font-mono tabular-nums">
                                <span className="text-xs text-[#9CA3AF] line-through mr-1.5">
                                  월 {rawTotalBaseMonthly.toLocaleString()}원
                                </span>
                                <span className="font-extrabold text-[#111827]">
                                  월 {viewTotalBaseMonthly.toLocaleString()}원
                                </span>
                              </span>
                            ) : (
                              <span className="ledger-row-value font-bold font-mono tabular-nums">
                                월 {rawTotalBaseMonthly.toLocaleString()}원
                              </span>
                            )}
                          </div>
                        )}
                        <div className="ledger-row text-[#0F766E] font-bold">
                          <span className="ledger-row-label">
                            (-) Hi구독플러스 월 입금 ({hiSummary.totalAccounts}구좌)
                          </span>
                          <span className="ledger-row-value font-mono tabular-nums">
                            월 -{viewHiPlusMonthly.toLocaleString()}원
                          </span>
                        </div>
                        {viewHasSubCardActive && viewCurrentCard && (
                          <div className="ledger-row text-[#1D4ED8] font-bold">
                            <span className="ledger-row-label">
                              (-) {viewCurrentCard.shortName || viewCurrentCard.name} ({resolvedSubCardBenefitLabel})
                            </span>
                            <span className="ledger-row-value font-mono tabular-nums">
                              월 -{viewCardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#E5E7EB] ledger-row items-center">
                      <span className="ledger-row-label text-xs font-extrabold text-[#111827]">
                        {isMixed ? '구독 최종 혜택가' : '월 실부담 체감가'}
                      </span>
                      <span className="ledger-row-value text-base sm:text-lg font-black text-[#1D4ED8] font-mono tabular-nums">
                        {isMixed
                          ? viewFinalTotalFee < 0
                            ? `0원 (+${Math.abs(viewFinalTotalFee).toLocaleString()}원 입금)`
                            : `${Math.max(0, viewFinalTotalFee).toLocaleString()}원`
                          : finalSurplus.isSurplusZone
                          ? `월 0원 (+${finalSurplus.monthlySurplus.toLocaleString()}원)`
                          : `월 ${Math.max(0, viewFinalMonthlyFee).toLocaleString()}원`}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#0F766E]/40 bg-[#F0FDFA]/45 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#0F766E]/20 pb-2 gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                          B. 프리드 납입 · 만기 100% 환급
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#0F766E]/30 text-[#115E59] text-[11px] font-extrabold font-mono tabular-nums whitespace-nowrap shrink-0">
                          총 {hiSummary.totalAccounts}구좌
                        </span>
                      </div>
                      <div className="grid grid-cols-3 mobile-keep-grid gap-1.5 text-center pt-0.5">
                        <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0">
                          <div className="text-[10.5px] font-bold text-[#6B7280] whitespace-nowrap">
                            1~90회 납입
                          </div>
                          <div className="text-xs sm:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                            월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0">
                          <div className="text-[10.5px] font-bold text-[#6B7280] whitespace-nowrap">
                            91~120회 거치
                          </div>
                          <div className="text-xs sm:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                            월 0원
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-[#0D9488]/50 min-w-0">
                          <div className="text-[10.5px] font-extrabold text-[#115E59] whitespace-nowrap">
                            120회 만기환급
                          </div>
                          <div className="text-xs sm:text-sm font-black text-[#0F766E] mt-0.5 font-mono tabular-nums whitespace-nowrap">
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
                      <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#1F2937] flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#4B5563] break-keep">
                          미이용 시 120개월 만기 원금 100% 환급
                        </span>
                        <span className="font-extrabold text-[#0F766E] whitespace-nowrap">
                          1금융권 8개사 보증
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                viewHasSubCardActive &&
                viewCurrentCard &&
                viewCurrentCardTier && (
                  <div className="grid grid-cols-1 @min-[720px]:grid-cols-2 gap-3.5 items-stretch">
                    <div className="rounded-xl border border-[#D1D5DB] bg-white p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                            A. 월 구독 할인 내역
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] text-[11px] font-bold whitespace-nowrap shrink-0">
                            {isMixed ? periodLabel : `1~${representativePeriod}개월`}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs sm:text-sm">
                          {!isMixed && (
                            <div className="ledger-row text-[#374151]">
                              <span className="ledger-row-label font-semibold">
                                원 구독료 ({viewSubSummary.displayItems.length}품목)
                              </span>
                              {viewPrincipalDiscount > 0 ? (
                                <span className="ledger-row-value font-mono tabular-nums">
                                  <span className="text-xs text-[#9CA3AF] line-through mr-1.5">
                                    월 {rawTotalBaseMonthly.toLocaleString()}원
                                  </span>
                                  <span className="font-extrabold text-[#111827]">
                                    월 {viewTotalBaseMonthly.toLocaleString()}원
                                  </span>
                                </span>
                              ) : (
                                <span className="ledger-row-value font-bold font-mono tabular-nums">
                                  월 {rawTotalBaseMonthly.toLocaleString()}원
                                </span>
                              )}
                            </div>
                          )}
                          <div className="ledger-row text-[#1D4ED8] font-bold">
                            <span className="ledger-row-label">
                              (-) {viewCurrentCard.shortName || viewCurrentCard.name} ({resolvedSubCardBenefitLabel})
                            </span>
                            <span className="ledger-row-value font-mono tabular-nums">
                              월 -{viewCardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-[#E5E7EB] ledger-row items-center">
                        <span className="ledger-row-label text-xs font-extrabold text-[#111827]">
                          {isMixed ? '구독 최종 혜택가' : '제휴카드 반영 월 체감가'}
                        </span>
                        <span className="ledger-row-value text-base sm:text-lg font-black text-[#1D4ED8] font-mono tabular-nums">
                          {isMixed
                            ? `${Math.max(0, viewFinalTotalFee).toLocaleString()}원`
                            : finalSurplus.isSurplusZone
                            ? '월 0원'
                            : `월 ${Math.max(0, viewFinalMonthlyFee).toLocaleString()}원`}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/50 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-[#BFDBFE] pb-2 gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827]">
                            B. 전월 실적 및 혜택 요약
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-[#93C5FD] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap shrink-0">
                            {viewCurrentCard.shortName || viewCurrentCard.name}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 mobile-keep-grid gap-1.5 text-center pt-0.5">
                          <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0">
                            <div className="text-[10.5px] font-bold text-[#6B7280] whitespace-nowrap">
                              실적 기준
                            </div>
                            <div className="text-xs sm:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              {viewCurrentCardTier.minSpendShort}↑
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0">
                            <div className="text-[10.5px] font-bold text-[#6B7280] whitespace-nowrap">
                              월 혜택
                            </div>
                            <div className="text-xs sm:text-sm font-black text-[#1D4ED8] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              -{viewCardDiscount.toLocaleString()}원
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-2 border border-[#93C5FD] min-w-0">
                            <div className="text-[10.5px] font-extrabold text-[#1E40AF] whitespace-nowrap">
                              약정 총 혜택
                            </div>
                            <div className="text-xs sm:text-sm font-black text-[#1D4ED8] mt-0.5 font-mono tabular-nums whitespace-nowrap">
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
                        <div className="text-[11px] font-bold text-[#0F766E] font-mono tabular-nums">
                          {lotteBillingDiscount > 0 && totalOneTimeCb > 0
                            ? `※ 5% 청구할인(-${lotteBillingDiscount.toLocaleString()}원) · 추가 캐시백(-${totalOneTimeCb.toLocaleString()}원) 포함`
                            : lotteBillingDiscount > 0
                            ? `※ 롯데카드 5% 청구할인(-${lotteBillingDiscount.toLocaleString()}원) 포함`
                            : `※ 추가 캐시백(-${totalOneTimeCb.toLocaleString()}원) 포함`}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* 4. [블록 3] 구독 품목 구성 (모델명 숨김 + 팝업 버튼) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {hasPreedBenefit || viewHasSubCardActive ? 3 : 2}
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#111827] break-keep">
                  구독 가전 구성 및 무상 케어
                </h2>
              </div>
              {onOpenSubGuide && hasPreedBenefit && (
                <button
                  type="button"
                  onClick={onOpenSubGuide}
                  className="no-print text-xs font-extrabold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  프리드 전환 · 멤버십 안내 →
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
              isMixedPeriod={isMixed}
              fallbackCare={state.careService}
              fmtCat={fmtCat}
              fmtModel={fmtModel}
            />
          </div>

          {/* 5. [블록 4] 필수 확인 사항 (법적 필수 내용 100% 보존 + 간결화) */}
          {hasPreedBenefit ? (
            <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-3.5 sm:p-4 space-y-2 text-xs text-[#374151]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E5E7EB] pb-1.5">
                <span className="font-extrabold text-[#111827]">
                  가입 및 결합 필수 확인사항
                </span>
                <span className="text-[11px] font-semibold text-[#6B7280]">
                  할부거래법 제27조 제1금융권 8개 은행 지급보증
                </span>
              </div>
              <div className="grid grid-cols-1 @min-[720px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] leading-relaxed break-keep">
                <div>
                  <strong className="text-[#111827]">· 지원금 지급:</strong> 구독 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독기간 매월 계좌로 현금 지원금이 별도 입금됩니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 만기 100% 환급:</strong> 1~90회 납입 및 91~120회(30개월) 0원 거치 후 120개월 만기 해약 신청 시(상조·전환 미이용 시) 납입 원금 100%를 환급합니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 중도 해지 유의:</strong> 중도 해지·3회 이상 연체 시 지원금 중단·환수 및 잔여 구독료 본인 부담 전환(공정위 해약환급금 고시 적용 · 수령 후 14일 내 청약철회 가능).
                </div>
                <div>
                  <strong className="text-[#111827]">· 상품 성격·보증:</strong> 예·적금이 아닌 웅진프리드라이프 선불식 할부거래 상품이며, 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증으로 보전합니다.
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-3.5 sm:p-4 space-y-2 text-xs text-[#374151]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E5E7EB] pb-1.5">
                <span className="font-extrabold text-[#111827]">
                  구독 및 제휴카드 유의사항
                </span>
                <span className="text-[11px] font-semibold text-[#6B7280]">
                  공식 구독 약정 기준
                </span>
              </div>
              <div className="grid grid-cols-1 @min-[720px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] leading-relaxed break-keep">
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
          fmtCat={fmtCat}
          fmtModel={fmtModel}
        />
      )}
    </>
  );
};
