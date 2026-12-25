import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Info,
  ShieldCheck,
  User,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import { HybridProposalSection } from './HybridProposalSection';
import {
  LottePlanMonthlyFlowSheetBox,
  LottePlanStoryWaterfallCard,
  LottePlanTopThreeStageBanner,
} from './LottePlanWoongjinBlocks';
import {
  AffiliateCardId,
  getHiPlusUnitMonthlySupport,
  getLottePlanQuoteMeta,
  getPlanVisualTheme,
  getSubCardBenefitLabel,
  getSubLotteBilling5pMeta,
  getSubscriptionSurplusMeta,
  HI_PLUS_PLANS,
  HiPlusCounts,
  HiPlusKey,
  HiPlusPayoutMethod,
  isLotteClassCardId,
  MAX_FREED_ACCOUNTS,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  CardSpendProgressBarBox,
  GeneralPriceWaterfallCard,
  PreedSafetyGuideBox,
  SubscriptionBottomNetSummaryCard,
  SubscriptionFirstMonthBillingNotice,
  SubscriptionTermTotalsBox,
} from './ProposalComplianceBlocks';
import {
  ProposalGeneralItemsPopupCard,
  ProposalSubscriptionItemsPopupCard,
} from './ProposalItemsPopupModal';
import { PreedPromotionTriggerBanner } from './PreedPromotionPopupModal';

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

const resolveShortBranch = (storeName?: string): string =>
  (storeName || '').replace(/^롯데하이마트\s*/, '').trim();

/* ============================================================================
 * 모바일 고객 뷰어 구독 전용 본문 (호환 유지 + A4 문서 규율 및 혼합 원 구독료 상시 표시)
 * ========================================================================== */
export interface SubscriptionMobileViewerBodyProps {
  simState: Record<string, any>;
  originCleanPlan: Record<string, any>;
  originSubAffiliateCard: Record<string, any> | null;
  subSummary: Record<string, any>;
  hiPlusSummary: Record<string, any>;
  currentCard: Record<string, any> | undefined;
  currentCardTier: Record<string, any> | undefined;
  autoSpendHiPlusPreset: HiPlusCounts | null;
  canAddMoreLifecare: boolean;
  onSetSimState: React.Dispatch<React.SetStateAction<any>>;
  onAdjustHiPlus: (key: HiPlusKey, delta: number) => void;
  onSetHiPlusCounts: (counts: HiPlusCounts) => void;
  onToggleSelectedSubCard: (cardId: AffiliateCardId) => void;
  onOpenFreedGuideTab?: () => void;
}

type MobileSubCompareMode = 'both' | 'preed' | 'card' | 'base';

export const SubscriptionMobileViewerBody: React.FC<
  SubscriptionMobileViewerBodyProps
> = ({
  simState,
  originCleanPlan,
  originSubAffiliateCard,
  subSummary,
  hiPlusSummary,
  currentCard,
  currentCardTier,
  autoSpendHiPlusPreset,
  canAddMoreLifecare,
  onSetSimState,
  onAdjustHiPlus,
  onSetHiPlusCounts,
  onToggleSelectedSubCard,
  onOpenFreedGuideTab,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const originPreedCounts: HiPlusCounts = {
    hi72: Number(originCleanPlan?.hiPlusCounts?.hi72) || 0,
    hi90: Number(originCleanPlan?.hiPlusCounts?.hi90) || 0,
    hi108: Number(originCleanPlan?.hiPlusCounts?.hi108) || 0,
  };
  const originAccTotal = !originCleanPlan?.hideSubPreed
    ? originPreedCounts.hi72 + originPreedCounts.hi90 + originPreedCounts.hi108
    : 0;

  const curAccounts = !simState.hideSubPreed
    ? Number(hiPlusSummary?.totalAccounts) || 0
    : 0;
  const curHasCard =
    (Number(subSummary.cardDiscount) || 0) > 0 &&
    Boolean(currentCard) &&
    Boolean(currentCardTier);

  const planHasPreed =
    !simState.hideSubPreed && (originAccTotal > 0 || curAccounts > 0);
  const planHasCard =
    Boolean(
      originSubAffiliateCard &&
        Array.isArray(originSubAffiliateCard.tiers) &&
        originSubAffiliateCard.tiers.length > 0
    ) || curHasCard;

  const savedActiveConfigRef = useRef<{
    hiPlusCounts: HiPlusCounts;
    selectedCardId: AffiliateCardId;
    selectedCardTierId: string;
    subLotteBilling5p: boolean;
  }>({
    hiPlusCounts:
      curAccounts > 0
        ? {
            hi72: Number(simState.hiPlusCounts?.hi72) || 0,
            hi90: Number(simState.hiPlusCounts?.hi90) || 0,
            hi108: Number(simState.hiPlusCounts?.hi108) || 0,
          }
        : { ...originPreedCounts },
    selectedCardId:
      (simState.selectedCardId && simState.selectedCardId !== 'none'
        ? simState.selectedCardId
        : originSubAffiliateCard?.id) || 'none',
    selectedCardTierId:
      simState.selectedCardTierId ||
      originCleanPlan?.selectedCardTierId ||
      originSubAffiliateCard?.tiers?.[0]?.id ||
      '',
    subLotteBilling5p: Boolean(
      simState.subLotteBilling5p ?? originCleanPlan?.subLotteBilling5p
    ),
  });

  useEffect(() => {
    savedActiveConfigRef.current = {
      hiPlusCounts: {
        hi72: Number(originCleanPlan?.hiPlusCounts?.hi72) || 0,
        hi90: Number(originCleanPlan?.hiPlusCounts?.hi90) || 0,
        hi108: Number(originCleanPlan?.hiPlusCounts?.hi108) || 0,
      },
      selectedCardId:
        (originSubAffiliateCard?.id as AffiliateCardId) || 'none',
      selectedCardTierId:
        originCleanPlan?.selectedCardTierId ||
        originSubAffiliateCard?.tiers?.[0]?.id ||
        '',
      subLotteBilling5p: Boolean(originCleanPlan?.subLotteBilling5p),
    };
    setDrawerOpen(false);
  }, [originCleanPlan, originSubAffiliateCard]);

  const activeCompareMode: MobileSubCompareMode =
    curAccounts > 0 && curHasCard
      ? 'both'
      : curAccounts > 0
      ? 'preed'
      : curHasCard
      ? 'card'
      : 'base';

  const handleSelectMode = (mode: MobileSubCompareMode) => {
    if (curAccounts > 0) {
      savedActiveConfigRef.current.hiPlusCounts = { ...simState.hiPlusCounts };
    }
    if (simState.selectedCardId && simState.selectedCardId !== 'none') {
      savedActiveConfigRef.current.selectedCardId = simState.selectedCardId;
      savedActiveConfigRef.current.selectedCardTierId =
        simState.selectedCardTierId || '';
      savedActiveConfigRef.current.subLotteBilling5p = Boolean(
        simState.subLotteBilling5p
      );
    }

    const snapCounts = savedActiveConfigRef.current.hiPlusCounts;
    const fallbackCounts: HiPlusCounts =
      (snapCounts.hi72 || 0) + (snapCounts.hi90 || 0) + (snapCounts.hi108 || 0) > 0
        ? snapCounts
        : originPreedCounts;

    const fallbackCardId: AffiliateCardId =
      savedActiveConfigRef.current.selectedCardId !== 'none'
        ? savedActiveConfigRef.current.selectedCardId
        : originSubAffiliateCard
        ? (originSubAffiliateCard.id as AffiliateCardId)
        : 'none';

    const fallbackTierId =
      savedActiveConfigRef.current.selectedCardTierId ||
      originCleanPlan?.selectedCardTierId ||
      originSubAffiliateCard?.tiers?.[0]?.id ||
      '';

    if (mode === 'both') {
      onSetSimState((prev: any) => ({
        ...prev,
        hiPlusCounts: { ...fallbackCounts },
        selectedCardId: fallbackCardId,
        selectedCardTierId: fallbackCardId !== 'none' ? fallbackTierId : '',
        subLotteBilling5p:
          isLotteClassCardId(fallbackCardId)
            ? savedActiveConfigRef.current.subLotteBilling5p
            : false,
      }));
    } else if (mode === 'preed') {
      onSetSimState((prev: any) => ({
        ...prev,
        hiPlusCounts: { ...fallbackCounts },
        selectedCardId: 'none' as AffiliateCardId,
        selectedCardTierId: '',
        subLotteBilling5p: false,
      }));
    } else if (mode === 'card') {
      onSetSimState((prev: any) => ({
        ...prev,
        hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
        selectedCardId: fallbackCardId,
        selectedCardTierId: fallbackCardId !== 'none' ? fallbackTierId : '',
        subLotteBilling5p:
          isLotteClassCardId(fallbackCardId)
            ? savedActiveConfigRef.current.subLotteBilling5p
            : false,
      }));
    } else {
      onSetSimState((prev: any) => ({
        ...prev,
        hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
        selectedCardId: 'none' as AffiliateCardId,
        selectedCardTierId: '',
        subLotteBilling5p: false,
      }));
    }
  };

  const rawBaseMonthly =
    typeof subSummary.rawTotalBaseMonthly === 'number'
      ? subSummary.rawTotalBaseMonthly
      : Number(subSummary.totalBaseMonthly) || 0;
  const baseMonthly = Number(subSummary.totalBaseMonthly) || 0;
  const finalSurplus = getSubscriptionSurplusMeta(
    subSummary.finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );

  const snapCounts = savedActiveConfigRef.current.hiPlusCounts;
  const refCounts: HiPlusCounts =
    curAccounts > 0
      ? simState.hiPlusCounts
      : (snapCounts.hi72 || 0) + (snapCounts.hi90 || 0) + (snapCounts.hi108 || 0) > 0
      ? snapCounts
      : originPreedCounts;

  const refAccTotal =
    (refCounts.hi72 || 0) + (refCounts.hi90 || 0) + (refCounts.hi108 || 0);
  const refPreedSup =
    curAccounts > 0
      ? Number(subSummary.hiPlusMonthly) || 0
      : HI_PLUS_PLANS.reduce((acc, p) => {
          const c = refCounts[p.id] || 0;
          return (
            acc +
            c * getHiPlusUnitMonthlySupport(p, subSummary.effectiveHiPlusPeriod || subSummary.representativePeriod)
          );
        }, 0);

  const refCardObj = currentCard || originSubAffiliateCard || null;
  const refTierObj =
    currentCardTier ||
    (refCardObj && Array.isArray(refCardObj.tiers)
      ? refCardObj.tiers.find(
          (t: any) => t.id === originCleanPlan?.selectedCardTierId
        ) || refCardObj.tiers[0]
      : null);
  const refCardDisc = curHasCard
    ? Number(subSummary.cardDiscount) || 0
    : refTierObj?.monthlyDiscount || 0;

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
  const viewerMonthlyVal = Math.max(0, Number(subSummary.finalMonthlyFee) || 0);

  const cardDisplayShort =
    refCardObj?.shortName || refCardObj?.name || '제휴카드';
  const refCardBenefitLabel = getSubCardBenefitLabel(refCardObj);

  const totalPrincipalVal = Math.max(0, Number(subSummary.totalPrincipal) || 0);
  const hasAnyPrincipalDiscNow = baseMonthly !== rawBaseMonthly;
  void getSubLotteBilling5pMeta;

  const heroLabel =
    activeCompareMode === 'both'
      ? `Hi구독플러스 + ${cardDisplayShort} 적용`
      : activeCompareMode === 'preed'
      ? planHasCard
        ? 'Hi구독플러스 단독 적용'
        : 'Hi구독플러스 지원 적용'
      : activeCompareMode === 'card'
      ? `${cardDisplayShort} ${refCardBenefitLabel} 적용`
      : '원래의 기본 구독료 기준';

  const showModeSwitch = planHasPreed || planHasCard;

  return (
    <div className="no-print space-y-4">
      <div className="bg-white dark:bg-[#131C2E] rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-4 space-y-3">
        {showModeSwitch && (
          <div>
            {planHasPreed && planHasCard ? (
              <div className="grid grid-cols-3 mobile-keep-grid gap-1 bg-[#E5E7EB]/70 dark:bg-slate-800 p-1 rounded-[4px]">
                <button
                  type="button"
                  onClick={() => handleSelectMode('both')}
                  className={`py-2 px-1 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'both'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  Hi구독플러스+카드
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('preed')}
                  className={`py-2 px-1 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'preed'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  Hi구독플러스만
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('card')}
                  className={`py-2 px-1 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'card'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  제휴카드만
                </button>
              </div>
            ) : planHasCard ? (
              <div className="grid grid-cols-2 mobile-keep-grid gap-1 bg-[#E5E7EB]/70 dark:bg-slate-800 p-1 rounded-[4px]">
                <button
                  type="button"
                  onClick={() => handleSelectMode('card')}
                  className={`py-2 px-2 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'card'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  제휴카드 ({cardDisplayShort})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('base')}
                  className={`py-2 px-2 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'base'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  혜택 미적용
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 mobile-keep-grid gap-1 bg-[#E5E7EB]/70 dark:bg-slate-800 p-1 rounded-[4px]">
                <button
                  type="button"
                  onClick={() => handleSelectMode('preed')}
                  className={`py-2 px-2 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'preed'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  Hi구독플러스 ({refAccTotal}구좌)
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('base')}
                  className={`py-2 px-2 rounded-[3px] text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'base'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                      : 'font-semibold text-[#374151] dark:text-slate-300'
                  }`}
                >
                  혜택 미적용
                </button>
              </div>
            )}
          </div>
        )}

        <div className="border-y-2 border-[#111827] dark:border-rose-500 bg-[#FAFAFA] dark:bg-slate-900/70 p-3.5 sm:p-4 space-y-2.5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
              {heroLabel}
            </span>
            <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap shrink-0">
              {subSummary.periodLabel}
            </span>
          </div>

          {!hasMultiPhaseFeel && (
            <>
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-[#374151] dark:text-slate-300 font-mono tabular-nums">
                  원 구독료 월 {rawBaseMonthly.toLocaleString()}원
                </span>
                <span
                  className={`${
                    viewerMonthlyVal >= 1_000_000
                      ? 'text-[clamp(1.22rem,5vw,1.6rem)] tracking-tighter'
                      : viewerMonthlyVal >= 100_000
                      ? 'text-[clamp(1.36rem,5.6vw,1.78rem)] tracking-tighter'
                      : 'text-[clamp(1.52rem,6.5vw,1.9rem)] tracking-tight'
                  } font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap ml-auto leading-tight`}
                >
                  <span className="font-sans text-[11px] sm:text-xs font-extrabold text-[#E60012] dark:text-[#FF4D5A] mr-1.5 align-baseline">
                    체감가
                  </span>
                  {finalSurplus.isSurplusZone ? (
                    '월\u00A00원'
                  ) : (
                    <>
                      월{'\u00A0'}
                      <SpringNumberFlow value={viewerMonthlyVal} suffix="원" />
                    </>
                  )}
                </span>
              </div>

              {finalSurplus.monthlySurplus > 0 && (
                <div className="rounded-[4px] bg-[#E60012] text-white px-2.5 py-1.5 text-xs font-bold text-center font-mono tabular-nums break-keep">
                  + 매월 {finalSurplus.monthlySurplus.toLocaleString()}원 계좌 초과 입금
                </div>
              )}
            </>
          )}

          <SubscriptionTermTotalsBox subSummary={subSummary} />
        </div>

        {/* 월 요금 및 할인 요약 (단일 및 혼합 약정 모두 원 구독료 표시) */}
        <div className="space-y-1.5 text-xs pt-1.5 border-t border-[#E5E7EB] dark:border-slate-700">
          {isMixed ? (
            <div className="space-y-1 pb-1 border-b border-[#F1F5F9] dark:border-slate-800">
              <div className="font-bold text-[#374151] dark:text-slate-300">
                구간별 원래의 월 구독료 ({subSummary.displayItems.length}품목)
              </div>
              {phaseSegments.map((seg) => {
                const segRaw = seg.rawBaseMonthly ?? seg.baseMonthly;
                return (
                  <div key={`mob-orig-${seg.key}`} className="ledger-row text-xs">
                    <span className="ledger-row-label font-medium text-[#4B5563] dark:text-slate-400">
                      • {seg.startMonth}~{seg.endMonth}개월 ({seg.activeItemCount}품목)
                    </span>
                    <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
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
          ) : (
            <div className="ledger-row text-[#374151] dark:text-slate-300">
              <span className="ledger-row-label font-bold">
                원래의 월 구독료 ({subSummary.displayItems.length}품목)
              </span>
              {hasAnyPrincipalDiscNow ? (
                <span className="ledger-row-value font-mono tabular-nums">
                  <span className="text-xs text-[#9CA3AF] line-through mr-1.5">
                    월 {rawBaseMonthly.toLocaleString()}원
                  </span>
                  <span className="font-extrabold text-[#111827] dark:text-white">
                    월 {baseMonthly.toLocaleString()}원
                  </span>
                </span>
              ) : (
                <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
                  월 {rawBaseMonthly.toLocaleString()}원
                </span>
              )}
            </div>
          )}

          {planHasPreed && (
            <div
              className={`ledger-row text-[#111827] dark:text-slate-100 transition-opacity ${
                curAccounts === 0 ? 'opacity-30' : ''
              }`}
            >
              <div className="ledger-row-label space-y-0.5">
                <div className="font-semibold">
                  (-) {hiPlusSummary?.comboLabel || `Hi구독플러스 ${refAccTotal}구좌`} 월 지원{isPreed36On60Sub ? ' (1~36개월)' : ''}
                </div>
                <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
                  ↳ 아래 Hi구독플러스 별도 납입(만기 100% 환급) 조건
                </div>
              </div>
              <span className="ledger-row-value font-bold font-mono tabular-nums">
                월 -{refPreedSup.toLocaleString()}원
              </span>
            </div>
          )}

          {planHasCard && (
            <div
              className={`ledger-row text-[#111827] dark:text-slate-100 transition-opacity ${
                !curHasCard ? 'opacity-30' : ''
              }`}
            >
              <span className="ledger-row-label font-medium text-[#374151] dark:text-slate-300">
                (-) {cardDisplayShort} ({refCardBenefitLabel})
              </span>
              <span className="ledger-row-value font-bold font-mono tabular-nums">
                월 -{refCardDisc.toLocaleString()}원
              </span>
            </div>
          )}

          <SubscriptionFirstMonthBillingNotice
            subSummary={subSummary}
            className="pt-1"
          />

          {hasMultiPhaseFeel && phaseSegments.length >= 2 ? (
            <div className="pt-1.5 border-t border-[#111827] dark:border-slate-600 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                구간별 월 체감 구독료
              </span>
              <div className="flex flex-col items-end gap-0.5 ml-auto text-right font-mono tabular-nums">
                {phaseSegments.map((seg) => (
                  <span
                    key={`mob-phase-${seg.key}`}
                    className="text-xs sm:text-sm font-black text-[#E60012] dark:text-[#FF4D5A] leading-snug break-keep"
                  >
                    <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 mr-1.5">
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
            <div className="pt-1.5 border-t border-[#111827] dark:border-slate-600 ledger-row items-center">
              <span className="ledger-row-label font-extrabold text-[#111827] dark:text-white">
                최종 월 체감 구독료
              </span>
              <span className="ledger-row-value font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                {finalSurplus.isSurplusZone
                  ? '월 0원'
                  : `월 ${viewerMonthlyVal.toLocaleString()}원`}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 1-B. 구독 가전 구성 및 모델·원요금 상단 즉시 확인 */}
      <ProposalSubscriptionItemsPopupCard
        items={subSummary.displayItems}
        fallbackPeriod={subSummary.representativePeriod}
        periodLabel={subSummary.periodLabel}
        totalPrincipal={totalPrincipalVal}
        rawTotalBaseMonthly={rawBaseMonthly}
        finalNetTotal={Math.max(0, Number(subSummary.finalTotalFee) || 0)}
        showOnlinePriceComparison={Boolean(simState.showSubOnlinePriceComparison)}
        isMixedPeriod={isMixed}
        fallbackCare={simState.careService}
        stepBadge="STEP 1"
      />

      {/* 2. 웅진프리드 상조결합 별도 납입 · 만기 100% 환급 조건 */}
      {planHasPreed && curAccounts > 0 && (
        <div className="bg-white dark:bg-[#131C2E] rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#E5E7EB] dark:border-slate-700 pb-2">
            <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
              ↳ [위 지원금 조건] Hi구독플러스 납입 · 만기 100% 환급
            </span>
            <span className="px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[10.5px] font-bold whitespace-nowrap">
              원금 100% 보전
            </span>
          </div>

          <div className="grid grid-cols-3 mobile-keep-grid gap-1.5 text-center">
            <div className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
              <div className="text-[10px] sm:text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                1~90회 별도납입
              </div>
              <div className="text-[11px] sm:text-sm font-extrabold text-[#111827] dark:text-white mt-0.5 font-mono tabular-nums break-keep leading-tight">
                월 {Math.round(hiPlusSummary.totalMonthlyDeposit / 10000).toLocaleString()}만원
              </div>
            </div>
            <div className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
              <div className="text-[10px] sm:text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                91~120회 거치
              </div>
              <div className="text-[11px] sm:text-sm font-extrabold text-[#111827] dark:text-white mt-0.5 font-mono tabular-nums break-keep leading-tight">
                월 0원
              </div>
            </div>
            <div className="bg-[#F8FAFC] dark:bg-slate-800/90 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#CBD5E1] dark:border-slate-600 min-w-0 overflow-hidden">
              <div className="text-[10px] sm:text-[11px] font-bold text-[#111827] dark:text-slate-200 break-keep leading-tight">
                120회 만기환급
              </div>
              <div className="text-[11px] sm:text-sm font-black text-[#E60012] dark:text-[#FF4D5A] mt-0.5 font-mono tabular-nums break-keep leading-tight">
                {Math.round(hiPlusSummary.totalMaturityRefund / 10000).toLocaleString()}만원
              </div>
            </div>
          </div>

          {curHasCard && currentCard && currentCardTier ? (
            <CardSpendProgressBarBox
              cardName={currentCard.shortName || currentCard.name}
              benefitLabel={refCardBenefitLabel}
              cardDiscount={subSummary.cardDiscount || 0}
              minSpendLabel={currentCardTier.minSpendLabel}
              targetMinSpend={subSummary.targetCardMinSpend || 0}
              recognizedPreedSpend={subSummary.recognizedPreedSpend || 0}
              hasSubPreedActive={curAccounts > 0}
              compact
              onOpenGuide={onOpenFreedGuideTab}
            />
          ) : (
            <div className="text-[11px] font-semibold text-[#374151] dark:text-slate-200 bg-[#F9FAFB] dark:bg-slate-800/70 rounded-[4px] px-2.5 py-2 border border-[#E5E7EB] dark:border-slate-700 flex flex-wrap items-center justify-between gap-1.5">
              <span className="break-keep">
                미이용 시 120개월 만기 원금{' '}
                {Math.round(hiPlusSummary.totalMaturityRefund / 10000).toLocaleString()}만원 100% 환급
              </span>
              {onOpenFreedGuideTab && (
                <button
                  type="button"
                  onClick={onOpenFreedGuideTab}
                  className="text-[#111827] dark:text-blue-300 font-bold underline cursor-pointer shrink-0"
                >
                  Hi구독플러스 →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {(!planHasPreed || curAccounts === 0) && curHasCard && currentCard && currentCardTier && (
        <CardSpendProgressBarBox
          cardName={currentCard.shortName || currentCard.name}
          benefitLabel={refCardBenefitLabel}
          cardDiscount={subSummary.cardDiscount || 0}
          minSpendLabel={currentCardTier.minSpendLabel}
          targetMinSpend={subSummary.targetCardMinSpend || 0}
          recognizedPreedSpend={0}
          hasSubPreedActive={false}
        />
      )}

      <SubscriptionBottomNetSummaryCard subSummary={subSummary} />

      {/* 3. 고객 직접 비교 아코디언 */}
      {(planHasPreed || Boolean(originSubAffiliateCard)) && (
        <div className="bg-white dark:bg-[#131C2E] rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 overflow-hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="w-full px-3.5 sm:px-5 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white cursor-pointer"
          >
            <span className="break-keep text-left">
              {planHasPreed && originSubAffiliateCard
                ? 'Hi구독플러스 구좌 수 · 제휴카드 비교'
                : planHasPreed
                ? `Hi구독플러스 구좌 수 직접 조절 (최대 ${MAX_FREED_ACCOUNTS}구좌)`
                : '제휴카드 혜택 비교'}
            </span>
            <span className="text-[#374151] dark:text-slate-300 shrink-0 whitespace-nowrap">
              {drawerOpen ? '접기 ▲' : '열기 ▼'}
            </span>
          </button>

          {drawerOpen && (
            <div className="px-3.5 sm:px-5 pb-4 pt-2 border-t border-[#E5E7EB] dark:border-slate-700 space-y-3">
              {planHasPreed && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-extrabold text-[#111827] dark:text-white">
                      Hi구독플러스 구좌 조절 ({curAccounts}/{MAX_FREED_ACCOUNTS}구좌)
                    </span>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => onSetHiPlusCounts(originPreedCounts)}
                        className="px-2 py-1 rounded-[3px] bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#111827] cursor-pointer whitespace-nowrap"
                      >
                        추천 복원
                      </button>
                      {autoSpendHiPlusPreset &&
                        originSubAffiliateCard &&
                        Array.isArray(originSubAffiliateCard.tiers) &&
                        originSubAffiliateCard.tiers.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              onSetSimState((prev: any) => ({
                                ...prev,
                                selectedCardId: originSubAffiliateCard.id,
                                selectedCardTierId:
                                  prev.selectedCardTierId ||
                                  originCleanPlan.selectedCardTierId ||
                                  originSubAffiliateCard.tiers[0]?.id ||
                                  '',
                                subLotteBilling5p:
                                  isLotteClassCardId(originSubAffiliateCard.id)
                                    ? Boolean(
                                        prev.subLotteBilling5p ||
                                          originCleanPlan?.subLotteBilling5p
                                      )
                                    : false,
                                hiPlusCounts: { ...autoSpendHiPlusPreset },
                              }));
                            }}
                            className="px-2 py-1 rounded-[3px] bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#111827] cursor-pointer whitespace-nowrap"
                          >
                            실적 자동충족
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() =>
                          onSetHiPlusCounts({ hi72: 0, hi90: 0, hi108: 0 })
                        }
                        className="px-2 py-1 rounded-[3px] bg-[#F9FAFB] border border-[#D1D5DB] text-[11px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
                      >
                        0구좌
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {HI_PLUS_PLANS.map((p) => {
                      const cnt = simState.hiPlusCounts?.[p.id] || 0;
                      const unitSup = getHiPlusUnitMonthlySupport(
                        p,
                        subSummary.effectiveHiPlusPeriod ||
                          subSummary.representativePeriod
                      );
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 bg-[#F9FAFB] dark:bg-slate-800/70 rounded-[4px] px-3 py-2 border border-[#E5E7EB] dark:border-slate-700"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                              {p.name}
                            </div>
                            <div className="text-[11px] font-semibold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
                              상조납입금 월 {p.monthlyDeposit1to90.toLocaleString()}원 · 월 할인 -{unitSup.toLocaleString()}원
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={cnt === 0}
                              onClick={() => onAdjustHiPlus(p.id, -1)}
                              className="w-7 h-7 rounded-[4px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 font-bold text-xs cursor-pointer disabled:opacity-30"
                            >
                              -
                            </button>
                            <span className="text-xs font-extrabold w-6 text-center font-mono tabular-nums">
                              {cnt}
                            </span>
                            <button
                              type="button"
                              disabled={!canAddMoreLifecare}
                              onClick={() => onAdjustHiPlus(p.id, 1)}
                              className="w-7 h-7 rounded-[4px] bg-[#111827] dark:bg-blue-600 text-white font-bold text-xs cursor-pointer disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {originSubAffiliateCard && (
                <div
                  className={`${
                    planHasPreed
                      ? 'pt-2 border-t border-[#E5E7EB] dark:border-slate-700 '
                      : ''
                  }space-y-2`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-[#111827] dark:text-white">
                      {originSubAffiliateCard.shortName || originSubAffiliateCard.name} 혜택
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleSelectedSubCard(
                          originSubAffiliateCard.id as AffiliateCardId
                        )
                      }
                      className={`px-3 py-1 rounded-[4px] text-xs font-bold border cursor-pointer transition whitespace-nowrap ${
                        simState.selectedCardId === originSubAffiliateCard.id
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#F9FAFB] text-[#4B5563] border-[#D1D5DB]'
                      }`}
                    >
                      {simState.selectedCardId === originSubAffiliateCard.id
                        ? '✓ 카드 적용중'
                        : '+ 카드 켜기'}
                    </button>
                  </div>

                  {currentCard &&
                    currentCard.id === originSubAffiliateCard.id &&
                    Array.isArray(currentCard.tiers) &&
                    (currentCard.tiers.length > 0 ? (
                      <div className="grid grid-cols-3 mobile-keep-grid gap-1.5">
                        {currentCard.tiers.map((tier: any) => {
                          const active = simState.selectedCardTierId === tier.id;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              onClick={() =>
                                onSetSimState((prev: any) => ({
                                  ...prev,
                                  selectedCardTierId: tier.id,
                                }))
                              }
                              className={`py-1.5 px-2 rounded-[4px] border text-center cursor-pointer transition ${
                                active
                                  ? 'bg-white border-2 border-[#111827] text-[#111827]'
                                  : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#6B7280]'
                              }`}
                            >
                              <div className="text-[10.5px] font-semibold whitespace-nowrap">
                                {tier.minSpendShort}↑
                              </div>
                              <div className="text-xs font-extrabold text-[#111827] font-mono tabular-nums whitespace-nowrap">
                                -{(tier.monthlyDiscount / 1000).toLocaleString()}천원
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-2.5 py-2 text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 break-keep">
                        전월 실적 조건 없음 · 선납 금액대 캐시백 자동 반영
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. 필수 확인 사항 */}
      {planHasPreed ? (
        <div className="bg-[#F9FAFB] dark:bg-slate-800/70 rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-1.5 text-[11px] text-[#374151] dark:text-slate-300 leading-relaxed break-keep">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap">
            <span className="font-extrabold text-[#111827] dark:text-white">
              Hi구독플러스 필수 확인사항
            </span>
            <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
              제1금융권 8개 은행 지급보증
            </span>
          </div>
          <div>
            · <strong className="text-[#111827] dark:text-white">지원금·만기환급:</strong> 구독 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독기간 매월 지원금이 입금되며, 91~120회(30개월) 0원 거치 후 120개월 만기 해약 신청 시(전환 서비스 미이용 시) 납입 원금 100%를 환급합니다.
          </div>
          <div>
            · <strong className="text-[#111827] dark:text-white">중도해지·상품성격:</strong> 중도 해지·3회 연체 시 지원 중단·환수 및 공정위 해약환급금 고시가 적용됩니다. 예·적금이 아닌 선불식 할부거래(라이프케어) 상품(수령 후 14일 내 청약철회 가능)이며 선수금 50%를 제1금융권 8개 은행 지급보증으로 보전합니다.
          </div>
        </div>
      ) : (
        <div className="bg-[#F9FAFB] dark:bg-slate-800/70 rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-1.5 text-[11px] text-[#374151] dark:text-slate-300 leading-relaxed break-keep">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap">
            <span className="font-extrabold text-[#111827] dark:text-white">
              구독 및 제휴카드 유의사항
            </span>
            <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
              5년 무상 A/S 포함
            </span>
          </div>
          <div>
            · <strong className="text-[#111827] dark:text-white">약정 및 케어:</strong> 약정 기간 무상 A/S 및 선택 케어가 기본 제공되며 만료 시 소유권이 이전됩니다(중도 해지 시 위약금·철거비 발생 가능).
          </div>
          {planHasCard && (
            <div>
              · <strong className="text-[#111827] dark:text-white">제휴카드 기준:</strong> 자동이체 등록 및 전월 이용실적 충족 시 매월 혜택이 적용되며 카드사 정책·결제일에 따라 일부 변동될 수 있습니다.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 고객 전용 A4 원페이지 공식 견적서 시트 (일반 · 구독 · 혼합 통합)
 * ========================================================================== */
export const CustomerProposalSheet: React.FC<Record<string, any>> = ({
  activePlan,
  createdAt,
  currentCard,
  currentCardTier,
  customerName,
  embeddedInViewer = false,
  generalHeaderTitle,
  generalHiPreed,
  generalSummary,
  hasBothPlans,
  hideInlineSafetyBox = false,
  hiPlusSummary,
  hybridCombinedNetTotal,
  hybridTotalDiscountAndSupport,
  isModifiedFromOrigin = false,
  isQuoteLocked = false,
  onApplyHiPlusPromo,
  onApplyWoongjinPromo,
  onOpenSubGuide,
  onResetOrigin,
  onSelectPayoutMethod,
  onSelectSubCompareMode,
  originHasSubCard,
  originHasSubPreed,
  originSubCardShort,
  previewCardFallback,
  simState,
  storeName,
  subCardBenefitLabel,
  subCompareMode,
  subHeaderTitle,
  subSummary,
}) => {
  const lottePlanMeta = getLottePlanQuoteMeta(simState);
  const isLottePlanQuote = lottePlanMeta.isLottePlan;

  const step1TotalDeduct =
    generalSummary.totalStep1InstantDiscount +
    (!simState.hideHiPreed ? generalSummary.hiFreedSupport : 0);
  const step2TotalRefund =
    generalSummary.totalStep2Cashback + generalSummary.totalStep2ExtraBenefit;

  const subSurplus = getSubscriptionSurplusMeta(
    subSummary.finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );
  const hasSubPreedActive =
    !simState.hideSubPreed && (hiPlusSummary?.totalAccounts || 0) > 0;
  const hasSubCardActive =
    subSummary.cardDiscount > 0 && Boolean(currentCard) && Boolean(currentCardTier);
  const handlePayoutSelect = onSelectPayoutMethod as
    | ((method: HiPlusPayoutMethod) => void)
    | undefined;

  const hasPreedBenefit =
    hasSubPreedActive && (Number(subSummary.hiPlusMonthly) || 0) > 0;

  const lotteBillingDiscount = Math.max(
    0,
    Number(subSummary.subLotteBillingDiscount) || 0
  );
  const resolvedSubCardBenefitLabel =
    subCardBenefitLabel || getSubCardBenefitLabel(currentCard);
  const rawTotalBaseMonthly =
    typeof subSummary.rawTotalBaseMonthly === 'number'
      ? subSummary.rawTotalBaseMonthly
      : Number(subSummary.totalBaseMonthly) || 0;
  const billedBaseMonthly = Number(subSummary.totalBaseMonthly) || 0;
  const totalOneTimeCb = Math.max(0, Number(subSummary.totalSubCashback) || 0);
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
  const targetCardMinSpend = Number(subSummary.targetCardMinSpend) || 0;
  const recognizedPreedSpend = Number(subSummary.recognizedPreedSpend) || 0;

  const todayText = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  const resolvedDateText = (createdAt || '').trim() || todayText;
  const resolvedStoreName = (storeName || '').trim();
  const shortBranch = resolveShortBranch(resolvedStoreName);
  const resolvedCustomerName = (customerName || '').trim();

  const effectiveOriginHasPreed =
    typeof originHasSubPreed === 'boolean' ? originHasSubPreed : hasPreedBenefit;
  const effectiveOriginHasCard =
    typeof originHasSubCard === 'boolean' ? originHasSubCard : hasSubCardActive;
  const effectiveOriginCardShort =
    (originSubCardShort || '').trim() ||
    currentCard?.shortName ||
    currentCard?.name ||
    '제휴카드';
  const effectiveSubCompareMode: 'both' | 'preed' | 'card' | 'base' =
    subCompareMode ||
    (hasPreedBenefit && hasSubCardActive
      ? 'both'
      : hasPreedBenefit
      ? 'preed'
      : hasSubCardActive
      ? 'card'
      : 'base');

  const proposalHeroLabel =
    effectiveSubCompareMode === 'both'
      ? `Hi구독플러스 + ${currentCard?.shortName || currentCard?.name || effectiveOriginCardShort} 혜택 적용`
      : effectiveSubCompareMode === 'preed'
      ? effectiveOriginHasCard
        ? 'Hi구독플러스 단독 적용 (카드 미적용)'
        : 'Hi구독플러스 지원금 적용'
      : effectiveSubCompareMode === 'card'
      ? `${currentCard?.shortName || currentCard?.name || effectiveOriginCardShort} ${resolvedSubCardBenefitLabel} 적용`
      : '원래의 기본 구독료 기준';

  const representativePeriod = Number(subSummary.representativePeriod) || 60;
  const boxAPeriodBadge = isMixed
    ? subSummary.periodLabel
    : `1~${representativePeriod}개월`;

  const renderSubOriginalMonthlyBlock = () => {
    if (isMixed) {
      return (
        <div className="space-y-1 pb-1.5 border-b border-[#F1F5F9] dark:border-slate-800">
          <div className="text-[11.5px] font-bold text-[#374151] dark:text-slate-300">
            구간별 원래의 월 구독료 ({subSummary.displayItems.length}품목)
          </div>
          {phaseSegments.map((seg) => {
            const segRaw = seg.rawBaseMonthly ?? seg.baseMonthly;
            return (
              <div key={`sheet-orig-${seg.key}`} className="ledger-row text-xs">
                <span className="ledger-row-label font-medium text-[#4B5563] dark:text-slate-400">
                  • {seg.startMonth}~{seg.endMonth}개월 ({seg.activeItemCount}품목)
                </span>
                <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
                  {segRaw !== seg.baseMonthly ? (
                    <>
                      <span className="inline-block text-[11px] text-[#9CA3AF] line-through mr-1.5">
                        월 {segRaw.toLocaleString()}원
                      </span>
                      <span className="inline-block">월 {seg.baseMonthly.toLocaleString()}원</span>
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
      <div className="ledger-row text-[#111827] dark:text-slate-100">
        <span className="ledger-row-label font-bold text-[#374151] dark:text-slate-300">
          원래의 월 구독료 ({subSummary.displayItems.length}품목)
        </span>
        {rawTotalBaseMonthly !== billedBaseMonthly ? (
          <span className="ledger-row-value font-mono tabular-nums">
            <span className="inline-block text-xs text-[#9CA3AF] line-through mr-1.5">
              월 {rawTotalBaseMonthly.toLocaleString()}원
            </span>
            <span className="inline-block font-extrabold text-[#111827] dark:text-white">
              월 {billedBaseMonthly.toLocaleString()}원
            </span>
          </span>
        ) : (
          <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
            월 {rawTotalBaseMonthly.toLocaleString()}원
          </span>
        )}
      </div>
    );
  };

  const activePlanTheme = getPlanVisualTheme(activePlan);

  return (
    <section
      style={
        hasBothPlans
          ? {
              borderTopWidth: '4px',
              borderTopStyle: 'solid',
              borderTopColor: activePlanTheme.accentHex,
            }
          : undefined
      }
      className={`@container bg-white dark:bg-[#131C2E] text-[#111827] dark:text-slate-100 overflow-hidden ${
        embeddedInViewer
          ? 'p-4 sm:p-6 lg:p-8 space-y-5'
          : 'rounded-[3px] border border-[#CBD5E1] dark:border-slate-700 shadow-[0_6px_28px_rgba(15,23,42,0.08)] p-4 sm:p-6 lg:p-8 space-y-5'
      }`}
    >
      {/* ==================== CASE A: 일반구매 단독 A4 공식 견적서 (통합앱 ProposalPreview 1:1 동일) ==================== */}
      {simState.quoteMode === 'general' && (
        <div className="space-y-5">
          <div className="border-b-2 border-[#111827] dark:border-slate-500 pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-black tracking-widest text-[#111827] dark:text-slate-200 uppercase whitespace-nowrap">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-bold text-[#4B5563] dark:text-slate-300 break-keep">
                  {isLottePlanQuote
                    ? shortBranch
                      ? `${shortBranch} 롯데 플랜 공식 견적 제안서`
                      : '롯데 플랜 공식 견적 제안서'
                    : shortBranch
                    ? `${shortBranch} 공식 견적 제안서`
                    : '공식 맞춤 견적 제안서'}
                </span>
                {hasBothPlans && (
                  <span
                    style={{ backgroundColor: activePlanTheme.accentHex }}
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
              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] dark:text-white break-keep leading-tight">
                {generalHeaderTitle}
              </h2>
            </div>
            <div className="flex flex-col @min-[580px]:items-end gap-1 max-w-full @min-[580px]:text-right">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-xs font-bold text-[#111827] dark:text-slate-100 max-w-full break-keep self-start @min-[580px]:self-end">
                <CreditCard className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                <span>
                  {isLottePlanQuote
                    ? lottePlanMeta.isPlanApplied
                      ? `롯데 플랜 (월 ${lottePlanMeta.spendManwon}만 × ${lottePlanMeta.months}M · ${
                          lottePlanMeta.cardUsageMode === 'no_card' ? '미사용' : '사용'
                        }${
                          lottePlanMeta.installmentMonths >= 2
                            ? ` · ${lottePlanMeta.installmentMonths}개월 할부`
                            : ''
                        })`
                      : `롯데 플랜 카드${
                          lottePlanMeta.installmentMonths >= 2
                            ? ` (${lottePlanMeta.installmentMonths}개월 할부)`
                            : ''
                        }`
                    : simState.generalCardType === '미정' ||
                      simState.generalCardType === '일반카드'
                    ? '제휴카드 미적용'
                    : simState.generalCardType}
                </span>
              </span>
              <span className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                발행일 {resolvedDateText}
              </span>
            </div>
          </div>

          {/* A4 원페이지 상단 요약표 */}
          {isLottePlanQuote ? (
            <>
              <LottePlanTopThreeStageBanner state={simState} useMobileFluid />
              {(!simState.hideSubPreed || isQuoteLocked) &&
                (Boolean(onApplyWoongjinPromo) || isQuoteLocked) && (
                  <PreedPromotionTriggerBanner
                    variant="woongjin"
                    currentCounts={lottePlanMeta.woongjinCounts}
                    supportPeriodMonths={36}
                    maxSelectableCount={MAX_FREED_ACCOUNTS}
                    onSelectCounts={onApplyWoongjinPromo}
                    isLocked={Boolean(isQuoteLocked)}
                    isCustomerViewer={true}
                    isModifiedFromOrigin={Boolean(isModifiedFromOrigin)}
                    onResetOrigin={onResetOrigin}
                    lottePlanContext={{
                      isPlanApplied: lottePlanMeta.isPlanApplied,
                      spendManwon: lottePlanMeta.spendManwon,
                      cardUsageMode: lottePlanMeta.cardUsageMode,
                    }}
                  />
                )}
            </>
          ) : (
            <div className="border-y-2 border-[#111827] dark:border-slate-500 bg-white dark:bg-[#131C2E]">
              <div className="grid grid-cols-1 @min-[580px]:grid-cols-3 mobile-keep-grid divide-y @min-[580px]:divide-y-0 @min-[580px]:divide-x divide-[#E5E7EB] dark:divide-slate-700">
                <div className="p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden">
                  <span className="text-[11.5px] font-bold text-[#4B5563] dark:text-slate-300 break-keep">
                    ① 당일 카드 실결제가
                  </span>
                  <div className="mt-1.5">
                    <div
                      className={`${
                        Math.abs(generalSummary.payPrice) >= 10_000_000
                          ? 'text-lg @min-[740px]:text-[1.32rem] tracking-tighter'
                          : 'text-lg @min-[740px]:text-2xl tracking-tight'
                      } font-extrabold text-[#0F172A] dark:text-white font-mono tabular-nums break-keep leading-tight`}
                    >
                      <SpringNumberFlow value={generalSummary.payPrice} suffix="원" />
                    </div>
                    <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 mt-1 font-mono tabular-nums break-keep leading-snug">
                      {step1TotalDeduct > 0
                        ? `기준가 ${generalSummary.sum.toLocaleString()}원 − 할인 ${step1TotalDeduct.toLocaleString()}원`
                        : `제품 합계 ${generalSummary.sum.toLocaleString()}원`}
                    </div>
                  </div>
                </div>

                <div className="p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden">
                  <span className="text-[11.5px] font-bold text-[#4B5563] dark:text-slate-300 break-keep">
                    ② 사후 캐시백 · 적립
                  </span>
                  <div className="mt-1.5">
                    <div
                      className={`${
                        step2TotalRefund >= 10_000_000
                          ? 'text-lg @min-[740px]:text-[1.32rem] tracking-tighter'
                          : 'text-lg @min-[740px]:text-2xl tracking-tight'
                      } font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums break-keep leading-tight`}
                    >
                      {step2TotalRefund > 0 ? `-${step2TotalRefund.toLocaleString()}원` : '0원'}
                    </div>
                    <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 mt-1 break-keep leading-snug">
                      {step2TotalRefund > 0
                        ? '결제 후 캐시백 · 포인트 환급'
                        : '현장 즉시 차감 적용'}
                    </div>
                  </div>
                </div>

                <div className="bg-[#F8FAFC] dark:bg-rose-950/25 p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <span className="text-[11.5px] font-black text-[#111827] dark:text-white break-keep">
                      ③ 최종 혜택가
                    </span>
                    {generalSummary.totalDiscountAndBenefit > 0 && (
                      <span className="text-[10.5px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
                        총 -{generalSummary.totalDiscountAndBenefit.toLocaleString()}원 혜택
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5">
                    <div
                      className={`${
                        Math.abs(generalSummary.rawNet) >= 10_000_000
                          ? 'text-xl @min-[740px]:text-[1.5rem] tracking-tighter'
                          : 'text-xl @min-[740px]:text-[1.58rem] tracking-tight'
                      } font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums break-keep leading-tight`}
                    >
                      <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
                    </div>
                    <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 mt-1 break-keep leading-snug">
                      당일 실결제가 − 사후 환급 반영
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <ProposalGeneralItemsPopupCard
            items={generalSummary.displayItems}
            totalSum={generalSummary.sum}
            finalNetTotal={generalSummary.rawNet}
            showOnlinePriceComparison={Boolean(simState.showOnlinePriceComparison)}
            stepBadge="STEP 1"
            hideFooterSumRow
          />

          {isLottePlanQuote ? (
            <LottePlanStoryWaterfallCard planData={simState} stepBadge="STEP 2" />
          ) : (
            <GeneralPriceWaterfallCard
              planData={simState}
              stepBadge="STEP 2"
              accentTone="crimson"
            />
          )}

          {isLottePlanQuote && (
            <LottePlanMonthlyFlowSheetBox simState={simState} payPrice={generalSummary.payPrice} />
          )}

          {isLottePlanQuote && (
            <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 p-3 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-extrabold text-[#111827] dark:text-white">
                <Info className="w-4 h-4 text-[#374151] dark:text-slate-300 shrink-0" />
                <span>롯데 플랜 카드 정산 안내</span>
              </div>
              <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-2">
                <div className="p-2 rounded-[4px] bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 break-keep">
                  <CheckCircle2 className="w-3.5 h-3.5 inline text-[#374151] dark:text-slate-300 mr-1" />
                  캐시백: <strong>결제일 익월 말일</strong> 입금
                </div>
                <div className="p-2 rounded-[4px] bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 break-keep">
                  <CheckCircle2 className="w-3.5 h-3.5 inline text-[#374151] dark:text-slate-300 mr-1" />
                  롤라머니: <strong>결제 1주 내</strong> 적립 (현금교환)
                </div>
              </div>
            </div>
          )}

          {!simState.hideHiPreed && generalHiPreed.totalAccounts > 0 && (
            <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[#111827] dark:text-white break-keep">
                <ShieldCheck className="w-4 h-4 text-[#374151] dark:text-slate-300 shrink-0" />
                <span>
                  ↳ [위 선지원금 조건] {generalHiPreed.comboLabel || 'Hi프리드'} · 1~150회 별도 납입 후 만기 시 원금{' '}
                  <strong className="text-[#E60012] dark:text-[#FF4D5A] font-black font-mono tabular-nums break-keep">
                    {generalHiPreed.totalMaturityRefund.toLocaleString()}원 100% 환급
                  </strong>{' '}
                  (미이용 시)
                </span>
              </span>
              <span className="text-[11.5px] font-bold text-[#111827] dark:text-slate-200 font-mono tabular-nums break-keep">
                별도 납입 월 {generalHiPreed.totalMonthlyDeposit.toLocaleString()}원
              </span>
            </div>
          )}

          {!hideInlineSafetyBox && (
            <PreedSafetyGuideBox
              hasHiPlus={false}
              hasGeneralHiPreed={!simState.hideHiPreed && generalHiPreed.totalAccounts > 0}
              hasWoongjinPlanFreed={isLottePlanQuote && lottePlanMeta.woongjinTotalAccounts > 0}
            />
          )}
        </div>
      )}

      {/* ==================== CASE B: 구독구매 단독 A4 공식 견적서 (통합앱 ProposalPreviewSubAndHybrid 1:1 동일) ==================== */}
      {simState.quoteMode === 'subscription' && (
        <div className="space-y-5">
          {/* 1. 공식 문서 마스트헤드 */}
          <div className="border-b-2 border-[#111827] dark:border-slate-500 pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-black tracking-widest text-[#111827] dark:text-slate-200 uppercase whitespace-nowrap">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-bold text-[#4B5563] dark:text-slate-300 break-keep">
                  {resolvedStoreName
                    ? `${resolvedStoreName} · 가전 구독 견적 제안서`
                    : '공식 가전 구독 견적 제안서'}
                </span>
                {hasBothPlans && (
                  <span
                    style={{ backgroundColor: activePlanTheme.accentHex }}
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
              <h2 className="text-lg sm:text-2xl font-black text-[#111827] dark:text-white tracking-tight break-keep leading-snug">
                {subHeaderTitle}
              </h2>
            </div>

            <div className="@min-[580px]:text-right space-y-1 max-w-full">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-xs font-bold text-[#111827] dark:text-slate-100 break-keep max-w-full">
                <ShieldCheck className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                <span>
                  {resolveMastheadCareSummary(
                    subSummary.displayItems,
                    simState.careService
                  )}
                </span>
              </div>
              <div className="text-[11px] text-[#6B7280] dark:text-slate-400 font-medium font-mono tabular-nums">
                발행일 {resolvedDateText}
              </div>
            </div>
          </div>

          {/* 2. [섹션 1] 맞춤 월 체감 구독료 · 최종 혜택가 요약표 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white break-keep">
                1. {hasMultiPhaseFeel ? '구간별 월 체감 구독료 · 최종 혜택가' : '월 체감 구독료 · 최종 혜택가 요약'}
              </h3>
              {subSummary.totalSubBenefit > 0 && (
                <span className="text-xs font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
                  총 할인·지원 혜택 -{subSummary.totalSubBenefit.toLocaleString()}원
                </span>
              )}
            </div>

            <div className="border-y-2 border-[#111827] dark:border-rose-500 bg-[#FAFAFA] dark:bg-slate-900/70 p-3.5 sm:p-4 space-y-3 overflow-hidden">
              {!isQuoteLocked && onSelectSubCompareMode && (effectiveOriginHasPreed || effectiveOriginHasCard) && (
                <div className="no-print">
                  {effectiveOriginHasPreed && effectiveOriginHasCard ? (
                    <div className="grid grid-cols-3 mobile-keep-grid gap-1.5 bg-[#E5E7EB]/70 dark:bg-slate-800 p-1 rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('both')}
                        className={`py-1.5 px-1 sm:px-1.5 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'both'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        Hi구독플러스+카드
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('preed')}
                        className={`py-1.5 px-1 sm:px-1.5 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'preed'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        Hi구독플러스만
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('card')}
                        className={`py-1.5 px-1 sm:px-1.5 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'card'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        제휴카드만
                      </button>
                    </div>
                  ) : effectiveOriginHasCard ? (
                    <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 bg-[#E5E7EB]/70 dark:bg-slate-800 p-1 rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('card')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'card'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        제휴카드 ({effectiveOriginCardShort})
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('base')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'base'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        혜택 미적용 (원 구독료)
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 mobile-keep-grid gap-1.5 bg-[#E5E7EB]/70 dark:bg-slate-800 p-1 rounded-[4px]">
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('preed')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'preed'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                        }`}
                      >
                        Hi구독플러스 지원 적용
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSubCompareMode('base')}
                        className={`py-1.5 px-1.5 sm:px-2 rounded-[3px] text-[11px] sm:text-xs break-keep transition cursor-pointer leading-tight ${
                          effectiveSubCompareMode === 'base'
                            ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white'
                            : 'font-semibold text-[#374151] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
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
                  <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    {proposalHeroLabel}
                  </span>
                  <span className="text-xs font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap shrink-0">
                    약정 {subSummary.periodLabel}
                  </span>
                </div>

                {!hasMultiPhaseFeel && (
                  <>
                    <div className="flex items-baseline justify-between gap-2 flex-wrap py-1 border-b border-[#E5E7EB] dark:border-slate-700">
                      <span className="text-xs font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
                        원래의 월 구독료: <strong className="font-extrabold text-[#111827] dark:text-white">월 {rawTotalBaseMonthly.toLocaleString()}원</strong>
                      </span>
                      <span
                        className={`${
                          Math.max(0, subSummary.finalMonthlyFee) >= 1_000_000
                            ? 'text-2xl sm:text-3xl tracking-tighter'
                            : Math.max(0, subSummary.finalMonthlyFee) >= 100_000
                            ? 'text-2xl sm:text-[2rem] tracking-tighter'
                            : 'text-3xl sm:text-[2.25rem] tracking-tight'
                        } font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap ml-auto leading-tight`}
                      >
                        <span className="font-sans text-xs sm:text-sm font-extrabold text-[#E60012] dark:text-[#FF4D5A] mr-1.5 align-baseline">
                          체감가
                        </span>
                        {subSurplus.isSurplusZone ? (
                          '월\u00A00원'
                        ) : (
                          <>
                            월{'\u00A0'}
                            <SpringNumberFlow
                              value={Math.max(0, Number(subSummary.finalMonthlyFee) || 0)}
                              suffix="원"
                            />
                          </>
                        )}
                      </span>
                    </div>

                    {subSurplus.monthlySurplus > 0 && (
                      <div className="rounded-[4px] bg-[#E60012] text-white px-3 py-1.5 text-xs sm:text-sm font-bold text-center font-mono tabular-nums break-keep">
                        + 매월 {subSurplus.monthlySurplus.toLocaleString()}원 고객 계좌 초과 입금
                      </div>
                    )}
                  </>
                )}

                {!hasPreedBenefit && !hasSubCardActive && (
                  <SubscriptionFirstMonthBillingNotice subSummary={subSummary} />
                )}
                <SubscriptionTermTotalsBox subSummary={subSummary} />
              </div>
            </div>
          </div>

          {(!simState.hideSubPreed || isQuoteLocked) &&
            (Boolean(onApplyHiPlusPromo) || isQuoteLocked) && (
              <PreedPromotionTriggerBanner
                variant="hiplus"
                currentCounts={simState.hiPlusCounts}
                supportPeriodMonths={
                  Number(subSummary.effectiveHiPlusPeriod) ||
                  representativePeriod
                }
                maxSelectableCount={MAX_FREED_ACCOUNTS}
                onSelectCounts={onApplyHiPlusPromo}
                isLocked={Boolean(isQuoteLocked)}
                isCustomerViewer={true}
                isModifiedFromOrigin={Boolean(isModifiedFromOrigin)}
                onResetOrigin={onResetOrigin}
                previewQuoteState={simState}
                previewCardFallback={previewCardFallback}
              />
            )}

          {/* 2-B. 프로모션 버튼 직하단: 구독 구성 모델 및 개별 원 구독료 즉시 확인 (일반 견적서 STEP 1 대칭) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white break-keep">
                2. 구독 가전 구성 및 무상 케어
              </h3>
              {onOpenSubGuide && hasPreedBenefit && (
                <button
                  type="button"
                  onClick={onOpenSubGuide}
                  className="no-print text-xs font-bold text-[#111827] dark:text-blue-300 underline cursor-pointer break-keep"
                >
                  Hi구독플러스 →
                </button>
              )}
            </div>

            <ProposalSubscriptionItemsPopupCard
              items={subSummary.displayItems}
              fallbackPeriod={representativePeriod as any}
              periodLabel={subSummary.periodLabel}
              totalPrincipal={Math.max(0, Number(subSummary.totalPrincipal) || 0)}
              rawTotalBaseMonthly={rawTotalBaseMonthly}
              finalNetTotal={Math.max(0, Number(subSummary.finalTotalFee) || 0)}
              showOnlinePriceComparison={Boolean(simState.showSubOnlinePriceComparison)}
              isMixedPeriod={isMixed}
              fallbackCare={simState.careService}
              stepBadge="STEP 1"
            />
          </div>

          {/* 3. [섹션 3] 월 할인 산출 및 웅진프리드 상조결합 조건 */}
          {(hasPreedBenefit || hasSubCardActive) && (
            <div className="space-y-2">
              <h3 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white break-keep">
                3.{' '}
                {hasPreedBenefit
                  ? '월 할인 산출 내역 및 Hi구독플러스 납입 · 환급 조건'
                  : `월 구독 할인 및 제휴카드(${resolvedSubCardBenefitLabel}) 실적 안내`}
              </h3>

              {hasPreedBenefit ? (
                <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-3.5 items-stretch">
                  <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#111827] bg-white dark:bg-slate-900 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                          A. 월 구독 요금 및 할인 산출 내역
                        </span>
                        <span className="px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 text-[#374151] dark:text-slate-300 text-[11px] font-semibold whitespace-nowrap shrink-0">
                          {boxAPeriodBadge}
                        </span>
                      </div>
                      <div className="space-y-2 text-xs sm:text-sm">
                        {renderSubOriginalMonthlyBlock()}
                        <div className="ledger-row text-[#111827] dark:text-slate-100">
                          <div className="ledger-row-label space-y-0.5">
                            <div className="font-semibold text-[#111827] dark:text-white">
                              (-) {hiPlusSummary?.comboLabel || `Hi구독플러스 ${hiPlusSummary?.totalAccounts || 0}구좌`} 월 지원
                              {isPreed36On60Sub ? ' (1~36개월)' : ''}
                            </div>
                            <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
                              {isPreed36On60Sub
                                ? '↳ 1~36개월 집중 수령(37~60개월 0원) · B항목 만기 100% 환급 조건'
                                : '↳ B항목 Hi구독플러스 별도 납입(만기 100% 환급) 조건'}
                            </div>
                          </div>
                          <span className="ledger-row-value font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                            월 -{subSummary.hiPlusMonthly.toLocaleString()}원
                          </span>
                        </div>
                        {hasSubCardActive && currentCard && (
                          <div className="ledger-row text-[#111827] dark:text-slate-100">
                            <span className="ledger-row-label font-medium text-[#374151] dark:text-slate-300">
                              (-) {currentCard.shortName || currentCard.name} ({resolvedSubCardBenefitLabel})
                            </span>
                            <span className="ledger-row-value font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                              월 -{subSummary.cardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <SubscriptionFirstMonthBillingNotice subSummary={subSummary} />
                      {hasMultiPhaseFeel && phaseSegments.length >= 2 ? (
                        <div className="pt-2 border-t-2 border-[#111827] dark:border-slate-600 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                            구간별 월 체감 구독료
                          </span>
                          <div className="flex flex-col items-end gap-0.5 ml-auto text-right font-mono tabular-nums">
                            {phaseSegments.map((seg) => (
                              <span
                                key={`cust-boxa-preed-${seg.key}`}
                                className="text-xs sm:text-sm font-black text-[#E60012] dark:text-[#FF4D5A] leading-snug break-keep"
                              >
                                <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 mr-1.5">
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
                        <div className="pt-2 border-t-2 border-[#111827] dark:border-slate-600 ledger-row items-center">
                          <span className="ledger-row-label text-xs font-extrabold text-[#111827] dark:text-white">
                            최종 월 체감 구독료
                          </span>
                          <span className="ledger-row-value text-base sm:text-lg font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                            {subSurplus.isSurplusZone ? (
                              <>
                                <span className="inline-block">월 0원</span>{' '}
                                <span className="inline-block text-xs sm:text-sm font-extrabold">
                                  (+{subSurplus.monthlySurplus.toLocaleString()}원)
                                </span>
                              </>
                            ) : (
                              `월 ${Math.max(0, subSummary.finalMonthlyFee).toLocaleString()}원`
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#111827] bg-[#FAFAFA] dark:bg-slate-800/70 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                          B. [위 지원금 조건] Hi구독플러스 납입 · 100% 환급
                        </span>
                        <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-100 text-[11px] font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                          {hiPlusSummary?.totalAccounts || 0}구좌
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                        A항목의 월 지원금은 <strong className="font-bold text-[#111827] dark:text-white">{hiPlusSummary?.comboLabel || 'Hi구독플러스'} 별도 가입·납입</strong> 조건으로 지급되며, 전환 서비스 미이용 시 만기에 원금 100%를 돌려받습니다.
                      </p>
                      <div className="grid grid-cols-1 min-[360px]:grid-cols-3 mobile-keep-grid gap-1.5 min-[360px]:text-center pt-0.5">
                        <div className="bg-white dark:bg-slate-900 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
                          <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                            1~90회 별도납입
                          </div>
                          <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] dark:text-white min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                            월 {(hiPlusSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                          </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
                          <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                            91~120회 거치
                          </div>
                          <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] dark:text-white min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                            월 0원
                          </div>
                        </div>
                        <div className="bg-white dark:bg-slate-900 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#CBD5E1] dark:border-slate-600 min-w-0 overflow-hidden">
                          <div className="text-[10px] sm:text-[10.5px] font-bold text-[#111827] dark:text-slate-200 break-keep leading-tight">
                            120회 만기환급
                          </div>
                          <div className="text-[10.5px] @min-[680px]:text-sm font-black tracking-tighter text-[#E60012] dark:text-[#FF4D5A] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                            {Math.round((hiPlusSummary?.totalMaturityRefund || 0) / 10000).toLocaleString()}만원
                          </div>
                        </div>
                      </div>
                    </div>

                    {hasSubCardActive && targetCardMinSpend > 0 && currentCard ? (
                      <CardSpendProgressBarBox
                        cardName={currentCard.shortName || currentCard.name}
                        benefitLabel={resolvedSubCardBenefitLabel}
                        cardDiscount={subSummary.cardDiscount || 0}
                        minSpendLabel={currentCardTier?.minSpendLabel}
                        targetMinSpend={targetCardMinSpend}
                        recognizedPreedSpend={recognizedPreedSpend}
                        hasSubPreedActive={hasPreedBenefit}
                        compact
                      />
                    ) : (
                      <div className="rounded-[4px] bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2 text-xs text-[#1F2937] dark:text-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#4B5563] dark:text-slate-300 break-keep">
                          미이용 시 120개월 만기 납입원금 100% 환급
                        </span>
                        <span className="font-bold text-[#111827] dark:text-slate-100 break-keep">
                          제1금융권 8개 은행 보증
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                hasSubCardActive &&
                currentCard &&
                currentCardTier && (
                  <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-3.5 items-stretch">
                    <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#111827] bg-white dark:bg-slate-900 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                            A. 월 구독 요금 및 할인 산출 내역
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 text-[#374151] dark:text-slate-300 text-[11px] font-semibold whitespace-nowrap shrink-0">
                            {boxAPeriodBadge}
                          </span>
                        </div>
                        <div className="space-y-2 text-xs sm:text-sm">
                          {renderSubOriginalMonthlyBlock()}
                          <div className="ledger-row text-[#111827] dark:text-slate-100">
                            <span className="ledger-row-label font-medium text-[#374151] dark:text-slate-300">
                              (-) {currentCard.shortName || currentCard.name} ({resolvedSubCardBenefitLabel})
                            </span>
                            <span className="ledger-row-value font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                              월 -{subSummary.cardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <SubscriptionFirstMonthBillingNotice subSummary={subSummary} />
                        {hasMultiPhaseFeel && phaseSegments.length >= 2 ? (
                          <div className="pt-2 border-t-2 border-[#111827] dark:border-slate-600 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                            <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                              구간별 월 체감 구독료
                            </span>
                            <div className="flex flex-col items-end gap-0.5 ml-auto text-right font-mono tabular-nums">
                              {phaseSegments.map((seg) => (
                                <span
                                  key={`cust-boxa-card-${seg.key}`}
                                  className="text-xs sm:text-sm font-black text-[#E60012] dark:text-[#FF4D5A] leading-snug break-keep"
                                >
                                  <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 mr-1.5">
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
                          <div className="pt-2 border-t-2 border-[#111827] dark:border-slate-600 ledger-row items-center">
                            <span className="ledger-row-label text-xs font-extrabold text-[#111827] dark:text-white">
                              제휴카드 반영 월 체감가
                            </span>
                            <span className="ledger-row-value text-base sm:text-lg font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                              {subSurplus.isSurplusZone
                                ? '월 0원'
                                : `월 ${Math.max(0, subSummary.finalMonthlyFee).toLocaleString()}원`}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#111827] bg-[#FAFAFA] dark:bg-slate-800/70 p-3.5 sm:p-4 flex flex-col justify-between space-y-2.5 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                            B. 전월 실적 및 혜택 요약
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-100 text-[11px] font-bold break-keep shrink-0">
                            {currentCard.shortName || currentCard.name}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 mobile-keep-grid gap-1.5 min-[360px]:text-center pt-0.5">
                          <div className="bg-white dark:bg-slate-900 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
                            <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                              실적 기준
                            </div>
                            <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] dark:text-white min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                              {currentCardTier.minSpendShort}↑
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
                            <div className="text-[10px] sm:text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                              월 할인
                            </div>
                            <div className="text-[10.5px] @min-[680px]:text-sm font-extrabold tracking-tighter text-[#111827] dark:text-slate-100 min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                              -{subSummary.cardDiscount.toLocaleString()}원
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900 rounded-[4px] px-2.5 py-1.5 min-[360px]:px-1.5 min-[360px]:py-2 sm:p-2 flex items-center justify-between gap-2 min-[360px]:block border border-[#CBD5E1] dark:border-slate-600 min-w-0 overflow-hidden">
                            <div className="text-[10px] sm:text-[10.5px] font-bold text-[#111827] dark:text-slate-200 break-keep leading-tight">
                              약정 총 혜택
                            </div>
                            <div className="text-[10.5px] @min-[680px]:text-sm font-black tracking-tighter text-[#E60012] dark:text-[#FF4D5A] min-[360px]:mt-0.5 font-mono tabular-nums break-keep leading-tight">
                              -{subSummary.totalSubBenefit.toLocaleString()}원
                            </div>
                          </div>
                        </div>
                      </div>
                      <CardSpendProgressBarBox
                        cardName={currentCard.shortName || currentCard.name}
                        benefitLabel={resolvedSubCardBenefitLabel}
                        cardDiscount={subSummary.cardDiscount || 0}
                        minSpendLabel={currentCardTier.minSpendLabel}
                        targetMinSpend={currentCardTier.minSpendAmount || 0}
                        recognizedPreedSpend={0}
                        hasSubPreedActive={false}
                        compact
                      />
                      {(lotteBillingDiscount > 0 || totalOneTimeCb > 0) && (
                        <div className="text-[11px] font-semibold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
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

              <SubscriptionBottomNetSummaryCard subSummary={subSummary} />
            </div>
          )}

          {/* 4. 필수 확인 사항 */}
          {!hideInlineSafetyBox &&
            (hasPreedBenefit ? (
              <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-4 space-y-2 text-xs text-[#374151] dark:text-slate-300">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap gap-2">
                  <span className="font-extrabold text-[#111827] dark:text-white break-keep">
                    Hi구독플러스 필수 확인사항
                  </span>
                  <span className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep">
                    할부거래법 제27조 제1금융권 8개 은행 지급보증
                  </span>
                </div>
                <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] leading-relaxed break-keep">
                  <div>
                    <strong className="text-[#111827] dark:text-white">· 지원금 지급:</strong> 구독 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독기간 매월 계좌로 현금 지원금이 별도 입금됩니다.
                  </div>
                  <div>
                    <strong className="text-[#111827] dark:text-white">· 만기 100% 환급:</strong> 1~90회 납입 및 91~120회(30개월) 0원 거치 후 120개월 만기 해약 신청 시(전환 서비스 미이용 시) 납입 원금 100%를 환급합니다.
                  </div>
                  <div>
                    <strong className="text-[#111827] dark:text-white">· 중도 해지 유의:</strong> 중도 해지·3회 이상 연체 시 지원금 중단·환수 및 잔여 구독료 본인 부담 전환(공정위 해약환급금 고시 적용 · 수령 후 14일 내 청약철회 가능).
                  </div>
                  <div>
                    <strong className="text-[#111827] dark:text-white">· 상품 성격·보증:</strong> 예·적금이 아닌 선불식 할부거래(라이프케어) 상품이며, 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증으로 보전합니다.
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-4 space-y-2 text-xs text-[#374151] dark:text-slate-300">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap gap-2">
                  <span className="font-extrabold text-[#111827] dark:text-white break-keep">
                    구독 및 제휴카드 유의사항
                  </span>
                  <span className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep">
                    공식 구독 약정 기준
                  </span>
                </div>
                <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] leading-relaxed break-keep">
                  <div>
                    <strong className="text-[#111827] dark:text-white">· 약정 및 케어:</strong> 약정 기간 무상 A/S 및 선택 케어가 제공되며 만료 시 소유권이 이전됩니다(중도 해지 시 위약금·철거비 발생 가능).
                  </div>
                  {hasSubCardActive && (
                    <div>
                      <strong className="text-[#111827] dark:text-white">· 제휴카드 기준:</strong> 자동이체 등록 및 전월 이용실적 충족 시 매월 혜택이 적용되며 카드사 정책·결제일에 따라 일부 변동될 수 있습니다.
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* ==================== CASE C: 일반+구독 혼합 제안서 ==================== */}
      {simState.quoteMode === 'hybrid' && (
        <HybridProposalSection
          variant="customer"
          planState={simState}
          activePlan={activePlan}
          hasBothPlans={hasBothPlans}
          customerName={resolvedCustomerName}
          storeName={resolvedStoreName}
          createdAt={resolvedDateText}
          embeddedInViewer={embeddedInViewer}
          hideInlineSafetyBox={hideInlineSafetyBox}
          generalSummary={generalSummary}
          generalHiPreedSummary={generalHiPreed}
          subSummary={subSummary}
          hiPlusSummary={hiPlusSummary}
          currentCard={currentCard}
          currentCardTier={currentCardTier}
          subCardBenefitLabel={resolvedSubCardBenefitLabel}
          hybridTotalDiscountAndSupport={hybridTotalDiscountAndSupport}
          hybridCombinedNetTotal={hybridCombinedNetTotal}
          onSelectPayoutMethod={handlePayoutSelect}
          onApplyHiPlusPromo={onApplyHiPlusPromo}
          onApplyWoongjinPromo={onApplyWoongjinPromo}
          isQuoteLocked={Boolean(isQuoteLocked)}
          isModifiedFromOrigin={Boolean(isModifiedFromOrigin)}
          onResetOrigin={onResetOrigin}
          previewCardFallback={previewCardFallback}
        />
      )}
    </section>
  );
};
