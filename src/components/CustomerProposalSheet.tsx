import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Info,
  Layers,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import {
  AffiliateCardId,
  calculateSubLotteBilling5pDiscount,
  getHiPlusUnitMonthlySupport,
  getLottePlanQuoteMeta,
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  getValidDisplayModelName,
  HI_PLUS_PLANS,
  HiPlusCounts,
  HiPlusKey,
  HiPlusPayoutMethod,
  MAX_FREED_ACCOUNTS,
  normalizeSubscriptionPeriod,
  SubscriptionPeriod,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  PreedSafetyGuideBox,
  SubscriptionCardSpendGaugeCard,
  SubscriptionRefundTimelineCard,
} from './ProposalComplianceBlocks';

const sanitizeFiveYearText = (text?: string): string => {
  if (!text) return '';
  return text.replace(/3년\s*(무상|A\/?S)/gi, '5년 $1');
};

const isGenericSubPlaceholderCategory = (raw?: string): boolean => {
  const t = (raw || '').trim();
  return !t || /^(맞춤\s*)?구독\s*(가전|품목)(\s*\d+)?$/i.test(t);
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
    return '약정 기간 5년 무상 A/S 기본 포함';
  }
  if (cares.every((c) => c.includes('셀프케어'))) {
    return '약정 기간 무상 A/S 및 셀프 케어서비스 포함';
  }
  return '약정 기간 무상 A/S 및 전문 케어서비스 포함';
};

// 고객용 시트 계단식 카드 월요금 자릿수·컨테이너 폭 반응형 크기 (십만원·백만원 단위 넘침 원천 차단)
const getSheetStepBasePriceCls = (amount: number): string => {
  const abs = Math.abs(Math.round(Number(amount) || 0));
  if (abs >= 1_000_000) {
    return 'text-xl @min-[660px]:text-[1.04rem] @min-[760px]:text-[1.18rem] @min-[840px]:text-[1.32rem] tracking-tighter';
  }
  if (abs >= 100_000) {
    return 'text-xl @min-[660px]:text-[1.14rem] @min-[760px]:text-[1.28rem] @min-[840px]:text-[1.45rem] tracking-tighter';
  }
  return 'text-xl @min-[660px]:text-[1.26rem] @min-[820px]:text-2xl tracking-tight';
};

const getSheetStepHeroPriceCls = (amount: number): string => {
  const abs = Math.abs(Math.round(Number(amount) || 0));
  if (abs >= 1_000_000) {
    return 'text-2xl @min-[660px]:text-[1.1rem] @min-[760px]:text-[1.25rem] @min-[840px]:text-[1.42rem] tracking-tighter';
  }
  if (abs >= 100_000) {
    return 'text-2xl @min-[660px]:text-[1.22rem] @min-[760px]:text-[1.38rem] @min-[840px]:text-[1.58rem] tracking-tighter';
  }
  return 'text-2xl @min-[660px]:text-[1.42rem] @min-[820px]:text-[1.75rem] tracking-tight';
};

interface SheetSubItemsBlockProps {
  items: any[];
  fallbackPeriod: SubscriptionPeriod;
  fallbackCare?: string;
  compact?: boolean;
}

const SheetSubItemsBlock: React.FC<SheetSubItemsBlockProps> = ({
  items,
  fallbackPeriod,
  fallbackCare,
  compact = false,
}) => {
  const list = Array.isArray(items) && items.length > 0 ? items : [{}];

  return (
    <div className="rounded-xl border border-[#D1D5DB] dark:border-slate-700 overflow-hidden bg-white dark:bg-[#131C2E]">
      <div className={compact ? 'hidden' : 'hidden @min-[580px]:block'}>
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-[#F9FAFB] dark:bg-slate-800/70 border-b border-[#E5E7EB] dark:border-slate-700 text-[#4B5563] dark:text-slate-300 text-xs">
              <th className="py-2.5 px-3.5 font-bold">품목 · 모델명</th>
              <th className="py-2.5 px-3 font-bold">약정 · 무상보증</th>
              <th className="py-2.5 px-3 font-bold">케어 서비스</th>
              <th className="py-2.5 px-3.5 font-bold text-right">기본 월 구독료</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-700">
            {list.map((it: any, idx: number) => {
              const itemPeriod = normalizeSubscriptionPeriod(it.period, fallbackPeriod);
              const rawCat = (it.category || '').trim();
              const realCat = isGenericSubPlaceholderCategory(rawCat) ? '' : rawCat;
              const validModel = getValidDisplayModelName(it.modelName, it.monthlyFee);
              const displayTitle =
                realCat || (validModel ? '구독 가전' : `구독 품목 ${idx + 1}`);
              const cleanCare = sanitizeFiveYearText(
                (it.careService || fallbackCare || '방문케어 (전문가 점검)').trim()
              );
              return (
                <tr key={it.id || idx} className="bg-white dark:bg-[#131C2E]">
                  <td className="py-2.5 px-3.5">
                    <span className="inline-block w-6 text-xs font-extrabold text-[#9CA3AF] font-mono tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <strong className="font-extrabold text-[#111827] dark:text-white break-keep">
                      {displayTitle}
                    </strong>
                    {validModel && (
                      <span className="ml-1.5 text-xs font-mono text-[#6B7280] dark:text-slate-400 break-all">
                        {validModel}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-semibold text-[#374151] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
                    {itemPeriod}개월 약정 · 5년 무상 A/S
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#4B5563] dark:text-slate-300 break-keep">
                    {cleanCare}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-extrabold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
                    월 {(Number(it.monthlyFee) || 0).toLocaleString()}원
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={compact ? 'divide-y divide-[#E5E7EB] dark:divide-slate-700' : '@min-[580px]:hidden divide-y divide-[#E5E7EB] dark:divide-slate-700'}>
        {list.map((it: any, idx: number) => {
          const itemPeriod = normalizeSubscriptionPeriod(it.period, fallbackPeriod);
          const rawCat = (it.category || '').trim();
          const realCat = isGenericSubPlaceholderCategory(rawCat) ? '' : rawCat;
          const validModel = getValidDisplayModelName(it.modelName, it.monthlyFee);
          const displayTitle =
            realCat || (validModel ? '구독 가전' : `구독 품목 ${idx + 1}`);
          const cleanCare = sanitizeFiveYearText(
            (it.careService || fallbackCare || '방문케어 (전문가 점검)').trim()
          );
          return (
            <div key={it.id || idx} className="p-3 space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="text-xs font-extrabold text-[#9CA3AF] font-mono tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <strong className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    {displayTitle}
                  </strong>
                  {validModel && (
                    <span className="text-xs font-mono text-[#6B7280] dark:text-slate-400 break-all">
                      {validModel}
                    </span>
                  )}
                </div>
                <span className="text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap ml-auto">
                  월 {(Number(it.monthlyFee) || 0).toLocaleString()}원
                </span>
              </div>
              <div className="text-[11.5px] font-medium text-[#4B5563] dark:text-slate-300 break-keep">
                {itemPeriod}개월 약정 · 5년 무상 A/S · {cleanCare}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
 * 모바일 고객 뷰어 구독 전용 본문 (안별 카드 단독 / 프리드 단독 / 결합 자동 적응형 UI)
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

  // 현재 안(1안/2안)에 실제로 설정된 혜택 기준 판별 (타 안의 프리드 누수 100% 차단)
  const planHasPreed =
    !simState.hideSubPreed && (originAccTotal > 0 || curAccounts > 0);
  const planHasCard = Boolean(originSubAffiliateCard) || curHasCard;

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
          fallbackCardId !== 'none'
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
          fallbackCardId !== 'none'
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
            c * getHiPlusUnitMonthlySupport(p, subSummary.representativePeriod)
          );
        }, 0);

  const refCardObj = currentCard || originSubAffiliateCard || null;
  const refTierObj =
    currentCardTier ||
    (refCardObj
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
  const totalOneTimeCb = Math.max(0, Number(subSummary.totalSubCashback) || 0);
  const viewerMonthlyVal = Math.max(0, Number(subSummary.finalMonthlyFee) || 0);

  const cardDisplayShort =
    refCardObj?.shortName || refCardObj?.name || '제휴카드';
  const refCardBenefitLabel = getSubCardBenefitLabel(refCardObj);

  const totalPrincipalVal = Math.max(0, Number(subSummary.totalPrincipal) || 0);
  const planHasLotte5p =
    refCardObj?.id === 'lotte' &&
    Boolean(
      curHasCard
        ? simState.subLotteBilling5p
        : savedActiveConfigRef.current.subLotteBilling5p ||
            originCleanPlan?.subLotteBilling5p
    );
  const activeLotteTotalDisc = Math.max(
    0,
    Number(subSummary.subLotteBillingDiscount) || 0
  );
  const activeLotteMonthlyDisc = Math.max(
    0,
    Number(subSummary.subLotteMonthlyDiscount) || 0
  );
  const refLotteTotalDisc =
    activeLotteTotalDisc > 0
      ? activeLotteTotalDisc
      : planHasLotte5p
      ? calculateSubLotteBilling5pDiscount(totalPrincipalVal, 'lotte', true)
      : 0;
  const refLotteMonthlyDisc =
    activeLotteMonthlyDisc > 0
      ? activeLotteMonthlyDisc
      : refLotteTotalDisc > 0 && (Number(subSummary.representativePeriod) || 0) > 0
      ? Math.max(
          0,
          rawBaseMonthly -
            Math.round(
              Math.max(0, totalPrincipalVal - refLotteTotalDisc) /
                Number(subSummary.representativePeriod)
            )
        )
      : 0;

  const heroLabel =
    activeCompareMode === 'both'
      ? '1순위 프리드 + 2순위 제휴카드 결합 시'
      : activeCompareMode === 'preed'
      ? planHasCard
        ? '카드 실적 없이 구독프리드만 적용 시'
        : '구독프리드 현금지원 적용 시'
      : activeCompareMode === 'card'
      ? `${cardDisplayShort} ${refCardBenefitLabel} 적용 시`
      : planHasPreed || planHasCard
      ? '혜택 적용 전 기본 구독료'
      : '약정 기간 기본 월 구독료';

  const showModeSwitch = planHasPreed || planHasCard;

  return (
    <div className="no-print space-y-3">
      {/* 1. 상단 원터치 비교 스위치 + 메인 숫자 카드 (안별 혜택에 맞춰 2버튼/3버튼 자동 적응) */}
      <div className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-5 space-y-3 shadow-2xs">
        {showModeSwitch && (
          <div className="space-y-1.5">
            <div className="text-[11px] sm:text-xs font-bold text-[#6B7280] dark:text-slate-400 break-keep">
              {planHasPreed && planHasCard
                ? '아래 버튼을 눌러 혜택 단계별 요금을 바로 비교해 보세요'
                : planHasCard
                ? '제휴카드 혜택 적용 전·후 월 요금을 바로 비교해 보세요'
                : '구독프리드 혜택 적용 전·후 월 요금을 바로 비교해 보세요'}
            </div>

            {planHasPreed && planHasCard ? (
              <div className="grid grid-cols-3 gap-1 bg-[#F3F4F6] dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleSelectMode('both')}
                  className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'both'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  프리드+카드 덤
                  <br />
                  <span className="text-[10px] opacity-80">(최대혜택)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('preed')}
                  className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'preed'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  프리드만 적용
                  <br />
                  <span className="text-[10px] opacity-80">(카드실적 X)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('base')}
                  className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'base'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  혜택 미적용
                  <br />
                  <span className="text-[10px] opacity-80">(원 구독료)</span>
                </button>
              </div>
            ) : planHasCard ? (
              <div className="grid grid-cols-2 gap-1 bg-[#F3F4F6] dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleSelectMode('card')}
                  className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'card'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  제휴카드 혜택 적용
                  <br />
                  <span className="text-[10px] opacity-80">
                    ({cardDisplayShort} {refCardBenefitLabel})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('base')}
                  className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'base'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  혜택 미적용
                  <br />
                  <span className="text-[10px] opacity-80">(원 구독료)</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1 bg-[#F3F4F6] dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleSelectMode('preed')}
                  className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'preed'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  구독프리드 혜택 적용
                  <br />
                  <span className="text-[10px] opacity-80">
                    ({refAccTotal}구좌 현금지원)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectMode('base')}
                  className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs transition cursor-pointer leading-tight ${
                    activeCompareMode === 'base'
                      ? 'font-extrabold bg-[#111827] dark:bg-blue-600 text-white shadow-xs'
                      : 'font-bold text-[#4B5563] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700'
                  }`}
                >
                  혜택 미적용
                  <br />
                  <span className="text-[10px] opacity-80">(원 구독료)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* 즉시 바뀌는 메인 숫자 카드 (십만원 이상 자릿수 반응형 + '월' 줄쪼개짐 원천 차단) */}
        <div className="rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/35 border-2 border-[#1D4ED8] dark:border-blue-500 p-3.5 sm:p-4 space-y-2 overflow-hidden">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-extrabold text-[#1E40AF] dark:text-blue-300 break-keep">
              {heroLabel}
            </span>
            <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap shrink-0">
              {subSummary.periodLabel} 기준
            </span>
          </div>

          <div className="flex items-baseline justify-end gap-2">
            <span
              className={`${
                viewerMonthlyVal >= 1_000_000
                  ? 'text-[clamp(1.22rem,5vw,1.6rem)] tracking-tighter'
                  : viewerMonthlyVal >= 100_000
                  ? 'text-[clamp(1.36rem,5.6vw,1.78rem)] tracking-tighter'
                  : 'text-[clamp(1.52rem,6.5vw,1.9rem)] tracking-tight'
              } font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap ml-auto leading-tight`}
            >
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
            <div className="rounded-lg bg-[#0F766E] text-white px-2.5 py-1.5 text-xs font-extrabold text-center font-mono tabular-nums break-keep">
              + {activeCompareMode === 'preed' ? '카드 안 써도 ' : ''}
              <span className="whitespace-nowrap">
                매월 {finalSurplus.monthlySurplus.toLocaleString()}원
              </span>{' '}
              고객 통장 초과 입금
            </div>
          )}

          {isMixed && (
            <div className="grid grid-cols-1 min-[540px]:grid-cols-2 gap-1.5 pt-1">
              {phaseSegments.map((seg, idx) => {
                const segTermLabel =
                  seg.startMonth === 1
                    ? `${seg.months}개월`
                    : `${seg.startMonth}~${seg.endMonth}개월`;
                const segTotalText =
                  seg.surplusFinalMonthly > 0
                    ? `${segTermLabel} 총 +${(
                        seg.surplusFinalMonthly * seg.months
                      ).toLocaleString()}원 입금`
                    : `${segTermLabel} 총 ${(
                        seg.effectiveFinalMonthly * seg.months
                      ).toLocaleString()}원`;
                return (
                  <div
                    key={`mv-seg-${seg.key}`}
                    className="rounded-lg bg-white/95 dark:bg-slate-900/85 border border-[#BFDBFE] dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-[11px]"
                  >
                    <div className="min-w-0">
                      <span className="font-extrabold text-[#111827] dark:text-slate-100 block whitespace-nowrap">
                        {seg.label}
                      </span>
                      <span className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400 block whitespace-nowrap">
                        {seg.endedItemCount > 0
                          ? `완납 후 ${seg.activeItemCount}품목`
                          : `${seg.activeItemCount}품목 진행`}
                      </span>
                    </div>
                    <div className="text-right ml-auto shrink-0">
                      <span
                        className={`font-black font-mono tabular-nums block text-xs whitespace-nowrap ${
                          idx > 0 ? 'text-[#0F766E] dark:text-teal-300' : 'text-[#1D4ED8] dark:text-blue-300'
                        }`}
                      >
                        {seg.surplusFinalMonthly > 0
                          ? `월 0원 (+${seg.surplusFinalMonthly.toLocaleString()}원)`
                          : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                      </span>
                      <span
                        className={`text-[10.5px] font-bold font-mono tabular-nums block mt-0.5 whitespace-nowrap ${
                          seg.surplusFinalMonthly > 0
                            ? 'text-[#0F766E] dark:text-teal-300'
                            : 'text-[#374151] dark:text-slate-300'
                        }`}
                      >
                        {segTotalText}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-lg bg-white dark:bg-slate-900/90 border border-[#93C5FD] dark:border-blue-500/50 px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
              최종 혜택가 합계
            </span>
            <span className="text-sm sm:text-base font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap ml-auto">
              {subSummary.finalTotalFee < 0
                ? `총 0원 (+${Math.abs(subSummary.finalTotalFee).toLocaleString()}원 플러스 혜택)`
                : `총 ${Math.max(0, Number(subSummary.finalTotalFee) || 0).toLocaleString()}원`}
            </span>
          </div>
        </div>

        {/* 계산 내역 요약 (해당 안에 포함된 혜택 항목만 정확히 노출) */}
        <div className="space-y-1.5 text-xs sm:text-sm pt-1.5 border-t border-[#E5E7EB] dark:border-slate-700">
          <div className="flex items-baseline justify-between gap-2 text-[#4B5563] dark:text-slate-300">
            <span className="break-keep min-w-0">
              가전 원 구독료 (
              <span className="font-mono tabular-nums">
                {subSummary.displayItems.length}
              </span>
              품목)
            </span>
            <span className="font-bold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap shrink-0">
              월 {rawBaseMonthly.toLocaleString()}원
            </span>
          </div>

          {refLotteTotalDisc > 0 && (
            <div
              className={`space-y-0.5 transition-opacity ${
                !curHasCard || activeLotteTotalDisc === 0 ? 'opacity-30' : ''
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] dark:text-blue-300 font-bold">
                <span className="break-keep min-w-0">
                  롯데 제휴카드 5% 청구할인 (최대 5만원)
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                  월 -{refLotteMonthlyDisc.toLocaleString()}원 (총 -{refLotteTotalDisc.toLocaleString()}원)
                </span>
              </div>
              {curHasCard && activeLotteTotalDisc > 0 && baseMonthly !== rawBaseMonthly && (
                <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#6B7280] dark:text-slate-400">
                  <span className="break-keep min-w-0">
                    └ 5% 청구할인 반영 월 청구 구독료
                  </span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0 font-semibold">
                    월 {baseMonthly.toLocaleString()}원
                  </span>
                </div>
              )}
            </div>
          )}

          {planHasPreed && (
            <div
              className={`flex items-baseline justify-between gap-2 text-[#1D4ED8] dark:text-blue-300 font-bold transition-opacity ${
                curAccounts === 0 ? 'opacity-30' : ''
              }`}
            >
              <span className="break-keep min-w-0">
                {planHasCard ? '1순위 · ' : ''}Hi구독플러스 지원 (
                <span className="font-mono tabular-nums">{refAccTotal}</span>구좌 · 현금입금)
              </span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                월 -{refPreedSup.toLocaleString()}원
              </span>
            </div>
          )}

          {planHasCard && (
            <div
              className={`flex items-baseline justify-between gap-2 text-[#1F2937] dark:text-slate-200 font-semibold transition-opacity ${
                !curHasCard ? 'opacity-30' : ''
              }`}
            >
              <span className="break-keep min-w-0">
                {planHasPreed
                  ? `2순위 · ${cardDisplayShort} ${refCardBenefitLabel}${
                      refTierObj?.minSpendShort ? ` (${refTierObj.minSpendShort})` : ''
                    }`
                  : `${cardDisplayShort} ${refCardBenefitLabel}${
                      refTierObj?.minSpendShort
                        ? ` (전월 ${refTierObj.minSpendShort})`
                        : ''
                    }`}
              </span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0 text-[#1D4ED8] dark:text-blue-300 font-bold">
                월 -{refCardDisc.toLocaleString()}원
              </span>
            </div>
          )}

          {totalOneTimeCb > 0 && curHasCard && (
            <div className="flex items-baseline justify-between gap-2 text-[#0F766E] dark:text-teal-300 font-bold">
              <span className="break-keep min-w-0">추가 1회성 캐시백 혜택</span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                -{totalOneTimeCb.toLocaleString()}원
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. 프리드 별도 납입 · 만기 100% 환급 카드 (프리드가 적용된 안일 때만 노출) */}
      {planHasPreed && curAccounts > 0 && (
        <div className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
              프리드 별도 납입 · 만기 100% 환급
            </span>
            <span className="px-2 py-0.5 rounded bg-[#F0FDFA] dark:bg-teal-950/50 border border-[#0D9488]/30 text-[#115E59] dark:text-teal-300 text-[10.5px] font-extrabold whitespace-nowrap">
              원금 100% 보전
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-lg p-2 border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
              <div className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                1~90회 납입
              </div>
              <div className="text-xs sm:text-sm font-black text-[#111827] dark:text-white mt-0.5 font-mono tabular-nums whitespace-nowrap">
                월 {Math.round(hiPlusSummary.totalMonthlyDeposit / 10000).toLocaleString()}만원
              </div>
            </div>
            <div className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-lg p-2 border border-[#E5E7EB] dark:border-slate-700 min-w-0 overflow-hidden">
              <div className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                91~120회
              </div>
              <div className="text-xs sm:text-sm font-black text-[#111827] dark:text-white mt-0.5 font-mono tabular-nums whitespace-nowrap">
                월 0원
              </div>
            </div>
            <div className="bg-[#F0FDFA]/80 dark:bg-teal-950/40 rounded-lg p-2 border border-[#0D9488]/40 min-w-0 overflow-hidden">
              <div className="text-[10px] sm:text-[11px] font-extrabold text-[#115E59] dark:text-teal-300 whitespace-nowrap">
                120회 환급
              </div>
              <div className="text-xs sm:text-sm font-black text-[#0F766E] dark:text-teal-300 mt-0.5 font-mono tabular-nums whitespace-nowrap">
                {Math.round(hiPlusSummary.totalMaturityRefund / 10000).toLocaleString()}만원
              </div>
            </div>
          </div>

          <div className="text-[11px] sm:text-xs font-bold text-[#115E59] dark:text-teal-200 bg-[#F0FDFA]/70 dark:bg-teal-950/35 rounded-lg px-2.5 py-2 border border-[#0D9488]/25 flex flex-wrap items-center justify-between gap-1.5">
            <span className="break-keep">
              {curHasCard &&
              currentCard &&
              currentCardTier &&
              subSummary.additionalCardSpendNeeded === 0
                ? `프리드 자동납부만으로 ${currentCard.shortName || currentCard.name} 전월실적(${currentCardTier.minSpendShort}) 100% 자동 충족!`
                : `상조·전환 미이용 시 120개월 만기에 원금 ${Math.round(
                    hiPlusSummary.totalMaturityRefund / 10000
                  ).toLocaleString()}만원 전액 환급`}
            </span>
            {onOpenFreedGuideTab && (
              <button
                type="button"
                onClick={onOpenFreedGuideTab}
                className="text-[#1D4ED8] dark:text-blue-300 font-extrabold underline cursor-pointer shrink-0 whitespace-nowrap"
              >
                상세 안내서 →
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. 고객 직접 비교 아코디언 (카드 단독 안이면 카드 실적 구간만, 프리드 포함 안이면 구좌 조절 노출) */}
      {(planHasPreed || Boolean(originSubAffiliateCard)) && (
        <div className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-700 overflow-hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="w-full px-3.5 sm:px-5 py-3.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white cursor-pointer"
          >
            <span className="break-keep text-left">
              {planHasPreed && originSubAffiliateCard
                ? `직접 구좌 수 · 카드 실적 바꿔서 비교해보기`
                : planHasPreed
                ? `직접 구좌 수 바꿔서 비교해보기 (최대 ${MAX_FREED_ACCOUNTS}구좌)`
                : `제휴카드 전월 실적 구간별 요금 비교해보기`}
            </span>
            <span className="text-[#1D4ED8] dark:text-blue-300 shrink-0 whitespace-nowrap">
              {drawerOpen ? '접기 ▲' : '열기 ▼'}
            </span>
          </button>

          {drawerOpen && (
            <div className="px-3.5 sm:px-5 pb-4 pt-2 border-t border-[#E5E7EB] dark:border-slate-700 space-y-3">
              {planHasPreed && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                      {originSubAffiliateCard ? '1순위 · ' : ''}Hi구독플러스 구좌 조절 ({curAccounts}/{MAX_FREED_ACCOUNTS}구좌)
                    </span>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => onSetHiPlusCounts(originPreedCounts)}
                        className="px-2 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] font-extrabold text-[#1D4ED8] cursor-pointer whitespace-nowrap"
                      >
                        추천 복원
                      </button>
                      {autoSpendHiPlusPreset && originSubAffiliateCard && (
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
                                originSubAffiliateCard.id === 'lotte'
                                  ? Boolean(
                                      prev.subLotteBilling5p ||
                                        originCleanPlan?.subLotteBilling5p
                                    )
                                  : false,
                              hiPlusCounts: { ...autoSpendHiPlusPreset },
                            }));
                          }}
                          className="px-2 py-1 rounded-md bg-[#F0FDFA] border border-[#99F6E4] text-[11px] font-extrabold text-[#0F766E] cursor-pointer whitespace-nowrap"
                        >
                          실적 자동충족
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onSetHiPlusCounts({ hi72: 0, hi90: 0, hi108: 0 })
                        }
                        className="px-2 py-1 rounded-md bg-[#F9FAFB] border border-[#D1D5DB] text-[11px] font-bold text-[#4B5563] cursor-pointer whitespace-nowrap"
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
                        subSummary.representativePeriod
                      );
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 bg-[#F9FAFB] dark:bg-slate-800/70 rounded-xl px-3 py-2 border border-[#E5E7EB] dark:border-slate-700"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                              {p.name}
                            </div>
                            <div className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums break-keep">
                              <span className="whitespace-nowrap">
                                월 -{unitSup.toLocaleString()}원 지원
                              </span>{' '}
                              <span className="whitespace-nowrap">
                                (납입 {p.monthlyDeposit1to90.toLocaleString()}원)
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={cnt === 0}
                              onClick={() => onAdjustHiPlus(p.id, -1)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 font-black text-xs cursor-pointer disabled:opacity-30"
                            >
                              -
                            </button>
                            <span className="text-xs font-black w-6 text-center font-mono tabular-nums">
                              {cnt}
                            </span>
                            <button
                              type="button"
                              disabled={!canAddMoreLifecare}
                              onClick={() => onAdjustHiPlus(p.id, 1)}
                              className="w-7 h-7 rounded-lg bg-[#111827] dark:bg-blue-600 text-white font-black text-xs cursor-pointer disabled:opacity-30"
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
                    <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                      {planHasPreed
                        ? `2순위 · ${originSubAffiliateCard.shortName || originSubAffiliateCard.name} ${getSubCardBenefitLabel(originSubAffiliateCard)} ON/OFF`
                        : `${originSubAffiliateCard.shortName || originSubAffiliateCard.name} ${getSubCardBenefitLabel(originSubAffiliateCard)} ON/OFF · 실적 구간`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleSelectedSubCard(
                          originSubAffiliateCard.id as AffiliateCardId
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold border cursor-pointer transition whitespace-nowrap ${
                        simState.selectedCardId === originSubAffiliateCard.id
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#F9FAFB] text-[#4B5563] border-[#D1D5DB]'
                      }`}
                    >
                      {simState.selectedCardId === originSubAffiliateCard.id
                        ? `✓ ${originSubAffiliateCard.shortName || originSubAffiliateCard.name} 적용중`
                        : `+ ${originSubAffiliateCard.shortName || originSubAffiliateCard.name} 켜기`}
                    </button>
                  </div>

                  {currentCard && currentCard.id === originSubAffiliateCard.id && (
                    <div className="grid grid-cols-3 gap-1.5">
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
                            className={`py-1.5 px-2 rounded-lg border text-center cursor-pointer transition ${
                              active
                                ? 'bg-[#EFF6FF] border-2 border-[#1D4ED8] text-[#111827]'
                                : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#6B7280]'
                            }`}
                          >
                            <div className="text-[10.5px] font-bold whitespace-nowrap">
                              {tier.minSpendShort}↑
                            </div>
                            <div className="text-xs font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap">
                              -{(tier.monthlyDiscount / 1000).toLocaleString()}천원
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. 구독 가전 및 무상케어 구성 */}
      <div className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
            구독 가전 및 무상케어 구성
          </span>
          <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 whitespace-nowrap shrink-0">
            5년 무상 A/S 기본 포함
          </span>
        </div>
        <div className="divide-y divide-[#F3F4F6] dark:divide-slate-800 text-xs">
          {subSummary.displayItems.map((it: any, idx: number) => {
            const itemPeriod = normalizeSubscriptionPeriod(
              it.period,
              subSummary.representativePeriod
            );
            const rawCat = (it.category || '').trim();
            const realCat = isGenericSubPlaceholderCategory(rawCat) ? '' : rawCat;
            const validModel = getValidDisplayModelName(it.modelName, it.monthlyFee);
            const title =
              realCat || (validModel ? '구독 가전' : `구독 품목 ${idx + 1}`);
            const cleanCare = sanitizeFiveYearText(
              (it.careService || simState.careService || '방문케어').trim()
            );
            return (
              <div
                key={it.id || idx}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-bold text-[#111827] dark:text-white break-keep">
                    {String(idx + 1).padStart(2, '0')}. {title}
                  </span>
                  <span className="block text-[11px] text-[#6B7280] dark:text-slate-400 break-keep mt-0.5">
                    {[validModel, `${itemPeriod}개월`, cleanCare]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <span className="font-extrabold text-[#111827] dark:text-white shrink-0 font-mono tabular-nums whitespace-nowrap">
                  월 {(Number(it.monthlyFee) || 0).toLocaleString()}원
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. 필수 확인 사항 (프리드 결합 안 vs 카드/기본 구독 단독 안 분리 안내) */}
      {planHasPreed ? (
        <div className="bg-[#F9FAFB] dark:bg-slate-800/70 rounded-2xl border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-4 space-y-1.5 text-[11px] sm:text-xs text-[#374151] dark:text-slate-300 leading-relaxed break-keep">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap">
            <span className="font-extrabold text-[#111827] dark:text-white">
              가입 및 제휴 결합 필수 확인 사항
            </span>
            <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
              제1금융권 8개 은행 지급보증
            </span>
          </div>
          <div>
            · <strong className="text-[#111827] dark:text-white">지원금 및 만기환급:</strong> 가전 구독 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독기간 매월 현금 지원금이 별도 입금되며, 91~120회(30개월) 0원 거치 후 120개월 만기 해약 신청 시(상조·전환 미이용 시) 납입 원금 100%를 전액 환급합니다.
          </div>
          <div>
            · <strong className="text-[#111827] dark:text-white">중도해지 및 상품성격:</strong> 중도 해지·3회 이상 연체 시 지원금 중단·환수 및 공정위 해약환급금 고시가 적용됩니다. 예·적금이 아닌 웅진프리드라이프 선불식 할부거래 상품(계약서 수령 후 14일 내 청약철회 가능)이며 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증으로 보전합니다.
          </div>
        </div>
      ) : (
        <div className="bg-[#F9FAFB] dark:bg-slate-800/70 rounded-2xl border border-[#D1D5DB] dark:border-slate-700 p-3.5 sm:p-4 space-y-1.5 text-[11px] sm:text-xs text-[#374151] dark:text-slate-300 leading-relaxed break-keep">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap">
            <span className="font-extrabold text-[#111827] dark:text-white">
              가전 구독 및 제휴카드 유의사항 안내
            </span>
            <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
              무상 A/S · 전문 케어 포함
            </span>
          </div>
          <div>
            · <strong className="text-[#111827] dark:text-white">구독 약정 및 무상케어:</strong> 약정 기간 동안 무상 A/S 및 선택하신 방문·셀프 케어서비스가 기본 제공되며, 약정 만료 후 소유권이 고객님께 이전됩니다 (약정 기간 내 중도 해지 시 잔여 기간에 따른 위약금·철거비가 발생할 수 있습니다).
          </div>
          {planHasCard && (
            <div>
              · <strong className="text-[#111827] dark:text-white">제휴카드 혜택 기준:</strong> 롯데·신한 제휴카드 월 캐시백(현금입금) 및 우리·삼성 제휴카드 월 청구할인 혜택은 구독료 자동이체 등록 및 카드사 전월 이용실적 조건 충족 시 매월 적용되며, 카드사 정책 및 결제일에 따라 일부 변동될 수 있습니다.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const CustomerProposalSheet: React.FC<Record<string, any>> = ({
  activePlan,
  currentCard,
  currentCardTier,
  embeddedInViewer = false,
  generalHeaderTitle,
  generalHiPreed,
  generalSummary,
  hasBothPlans,
  hideInlineSafetyBox = false,
  hiPlusSummary,
  hybridCombinedNetTotal,
  hybridTotalDiscountAndSupport,
  onSelectPayoutMethod,
  simState,
  subCardBenefitLabel,
  subHeaderTitle,
  subSummary,
}) => {
  const step1DiscountRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.instantDiscount > 0
      ? [{ key: 'instant-base', label: '기본 즉시할인', amount: generalSummary.instantDiscount }]
      : []),
    ...(generalSummary.extraDiscountItems || []).map((it: any, idx: number) => ({
      key: it.id || `extra-disc-${idx}`,
      label: (it.description || '').trim() || '추가 즉시할인',
      amount: Math.max(0, Number(it.amount) || 0),
    })),
    ...(generalSummary.pointUsed > 0
      ? [{ key: 'point-used', label: '포인트 즉시사용', amount: generalSummary.pointUsed }]
      : []),
  ];

  const lottePlanMeta = getLottePlanQuoteMeta(simState);
  const isLottePlanQuote = lottePlanMeta.isLottePlan;

  const step2CashbackRows: { key: string; label: string; amount: number; badge?: string }[] = [
    ...(generalSummary.tierCashback > 0
      ? [
          {
            key: 'tier-cashback',
            label: isLottePlanQuote
              ? lottePlanMeta.isPlanApplied && generalSummary.tierCashback >= 60000
                ? '롯데 플랜 기본·신청 캐시백 (기본 4만 + 플랜신청 2만)'
                : '롯데 플랜 제휴카드 캐시백'
              : '금액대별 캐시백',
            amount: generalSummary.tierCashback,
            badge: '캐시백',
          },
        ]
      : []),
    ...(generalSummary.extraCashback > 0
      ? [
          {
            key: 'extra-cashback',
            label: isLottePlanQuote ? '롯데 플랜 추가 캐시백' : '배송익월 추가 캐시백',
            amount: generalSummary.extraCashback,
            badge: '캐시백',
          },
        ]
      : []),
  ];

  const step2ExtraRows: { key: string; label: string; amount: number; badge?: string }[] = [
    ...(generalSummary.extraEtcItems || [])
      .filter((it: any) => (Number(it.amount) || 0) > 0)
      .map((it: any, idx: number) => {
        const desc = (it.description || '').trim() || '추가 혜택';
        const isBillingRow = /청구할인|선할인/.test(desc);
        const isPointRow = /롤라머니|적립/.test(desc);
        return {
          key: it.id || `extra-etc-${idx}`,
          label: desc,
          amount: Math.max(0, Number(it.amount) || 0),
          badge: isLottePlanQuote
            ? isBillingRow
              ? '청구할인'
              : isPointRow
              ? '적립환급'
              : '카드혜택'
            : undefined,
        };
      }),
    ...(generalSummary.remainingPoints > 0
      ? [
          {
            key: 'remaining-points',
            label: '잔여 포인트 차감',
            amount: generalSummary.remainingPoints,
          },
        ]
      : []),
  ];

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

  // 구독 단독 제안서(CASE B) 파생값
  const hasPreedBenefit =
    hasSubPreedActive && (Number(subSummary.hiPlusMonthly) || 0) > 0;
  const isTwoStepSubLayout =
    (hasPreedBenefit && !hasSubCardActive) || (!hasPreedBenefit && hasSubCardActive);
  const isSingleBaseSubLayout = !hasPreedBenefit && !hasSubCardActive;

  const rawAfterPreed =
    typeof subSummary.baseMonthlyAfterPreed === 'number'
      ? subSummary.baseMonthlyAfterPreed
      : (Number(subSummary.totalBaseMonthly) || 0) -
        (hasPreedBenefit ? Number(subSummary.hiPlusMonthly) || 0 : 0);
  const preedSurplus = getSubscriptionSurplusMeta(
    rawAfterPreed,
    subSummary.hiPlusPayoutMethod
  );
  const lotteBillingDiscount = Math.max(
    0,
    Number(subSummary.subLotteBillingDiscount) || 0
  );
  const lotteMonthlyDiscount = Math.max(
    0,
    Number(subSummary.subLotteMonthlyDiscount) || 0
  );
  const resolvedSubCardBenefitLabel =
    subCardBenefitLabel || getSubCardBenefitLabel(currentCard);
  const rawTotalBaseMonthly =
    typeof subSummary.rawTotalBaseMonthly === 'number'
      ? subSummary.rawTotalBaseMonthly
      : Number(subSummary.totalBaseMonthly) || 0;
  const totalOneTimeCb = Math.max(0, Number(subSummary.totalSubCashback) || 0);
  const phaseSegments: SubscriptionPhaseSegment[] = Array.isArray(
    subSummary.phaseSegments
  )
    ? subSummary.phaseSegments
    : [];
  const isMixed = Boolean(subSummary.isMixedPeriod) && phaseSegments.length >= 2;
  const targetCardMinSpend = Number(subSummary.targetCardMinSpend) || 0;
  const recognizedPreedSpend = Number(subSummary.recognizedPreedSpend) || 0;
  const additionalCardSpendNeeded = Math.max(
    0,
    Number(subSummary.additionalCardSpendNeeded) || 0
  );
  const todayText = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  return (
    <section
      className={`@container rounded-2xl bg-white dark:bg-[#131C2E] border border-[#D1D5DB] dark:border-slate-700 shadow-sm p-4 sm:p-7 space-y-4 sm:space-y-6 text-[#111827] dark:text-slate-100 overflow-hidden ${
        !embeddedInViewer && simState.quoteMode === 'general'
          ? 'border-t-[4px] border-t-[#E60012]'
          : ''
      }`}
    >
      {/* ==================== CASE A: 일반구매 단독 스토리 제안서 ==================== */}
      {simState.quoteMode === 'general' && (
        <div className="space-y-3 sm:space-y-4">
          <div className="border-b border-[#E5E8EB] dark:border-slate-700/80 pb-2 sm:pb-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0 flex-1 basis-48 space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                {!embeddedInViewer && (
                  <span className="px-1.5 py-0.5 rounded bg-[#E60012] text-white text-[10.5px] font-black tracking-wider">
                    LOTTE HIMART
                  </span>
                )}
                <span className="text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300">
                  {isLottePlanQuote ? '롯데 플랜 맞춤 제안서' : '공식 맞춤 제안서'}
                </span>
                {hasBothPlans && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#191F28] dark:bg-blue-600 text-white text-[11px] font-extrabold">
                    견적 {activePlan}안
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-xl font-black tracking-tight text-[#191F28] dark:text-white break-keep leading-snug">
                {generalHeaderTitle}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-700 text-[11px] sm:text-xs font-extrabold text-[#191F28] dark:text-slate-100 max-w-full break-keep">
              <CreditCard className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400 shrink-0" />
              <span>
                {isLottePlanQuote
                  ? lottePlanMeta.isPlanApplied
                    ? `롯데 플랜 카드 (월 ${lottePlanMeta.spendManwon}만 × ${lottePlanMeta.months}개월)`
                    : '롯데 플랜 제휴카드 (기본형)'
                  : simState.generalCardType === '미정' ||
                    simState.generalCardType === '일반카드'
                  ? '제휴카드 미적용'
                  : simState.generalCardType}
              </span>
            </span>
          </div>

          <div className="space-y-2">
            <div className="rounded-2xl bg-[#EFF6FF]/90 dark:bg-blue-950/30 border-2 border-[#1D4ED8] dark:border-blue-500 p-3.5 sm:p-4 overflow-hidden">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-xs font-black text-[#1D4ED8] dark:text-blue-300">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  ③ 최종 혜택 체감 구매가
                </span>
                {generalSummary.totalDiscountAndBenefit > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-[#BFDBFE] dark:border-blue-700 text-[#1D4ED8] dark:text-blue-300 text-[11px] font-extrabold font-mono tabular-nums whitespace-nowrap">
                    총 -{generalSummary.totalDiscountAndBenefit.toLocaleString()}원 혜택
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <div
                  className={`${
                    Math.abs(generalSummary.rawNet) >= 10_000_000
                      ? 'text-[clamp(1.4rem,6vw,1.95rem)] tracking-tighter'
                      : 'text-[clamp(1.65rem,7vw,2.15rem)] tracking-tight'
                  } font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap leading-none`}
                >
                  <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
                </div>
                <div className="text-[11px] font-bold text-[#4E5968] dark:text-slate-300 break-keep">
                  ① 실결제가 − ② 사후 환급 혜택
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 mobile-keep-grid gap-2">
              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E5E8EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
                <span className="text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300 break-keep">
                  ① 오늘 매장 실결제가
                </span>
                <div className="mt-1 text-[clamp(0.88rem,3.6vw,1.2rem)] font-black text-[#191F28] dark:text-white font-mono tabular-nums whitespace-nowrap tracking-tight">
                  <SpringNumberFlow value={generalSummary.payPrice} suffix="원" />
                </div>
                <div className="text-[10px] font-medium text-[#8B95A1] mt-0.5 font-mono tabular-nums truncate">
                  {step1TotalDeduct > 0
                    ? `현장 -${step1TotalDeduct.toLocaleString()}원`
                    : `기준가 ${generalSummary.sum.toLocaleString()}원`}
                </div>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E5E8EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
                <span className="text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300 break-keep">
                  ② 사후 환급 혜택
                </span>
                <div className="mt-1 text-[clamp(0.88rem,3.6vw,1.2rem)] font-black text-[#1B64DA] dark:text-blue-400 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  {step2TotalRefund > 0 ? `-${step2TotalRefund.toLocaleString()}원` : '0원'}
                </div>
                <div className="text-[10px] font-medium text-[#8B95A1] mt-0.5 truncate">
                  {step2TotalRefund > 0 ? '캐시백·포인트 환급' : '현장 차감 중심'}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#131C2E]">
            <div className="px-3.5 sm:px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E5E8EB] dark:border-slate-700/80 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#191F28] dark:text-slate-100 break-keep">
                선택하신 가전 패키지 구성 ({generalSummary.displayItems.length}품목)
              </span>
              <span className="text-[11px] font-bold text-[#8B95A1] whitespace-nowrap shrink-0">기준 행사가</span>
            </div>
            <div className="divide-y divide-[#E5E8EB] dark:divide-slate-700/70">
              {generalSummary.displayItems.map((it: any, idx: number) => {
                const lineAmt =
                  (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1);
                const validModel = getValidDisplayModelName(it.modelName, it.unitPrice);
                return (
                  <div key={it.id || idx} className="ledger-row px-3.5 sm:px-4 py-2.5">
                    <div className="ledger-row-label flex items-center gap-2 flex-wrap">
                      <span className="w-5 h-5 rounded-md bg-[#F2F4F6] dark:bg-slate-800 text-[#191F28] dark:text-slate-200 border border-[#E5E8EB] text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[13px] sm:text-sm font-extrabold text-[#191F28] dark:text-slate-100 break-keep">
                        {it.category || `가전품목 ${idx + 1}`}
                      </span>
                      {validModel && (
                        <span className="text-[11px] sm:text-xs font-semibold text-[#4E5968] bg-[#F8FAFC] border border-[#E5E8EB] px-1.5 py-0.5 rounded font-mono break-all">
                          {validModel}
                        </span>
                      )}
                      {it.quantity > 1 && (
                        <span className="text-xs font-extrabold text-[#1D4ED8] whitespace-nowrap">
                          ×{it.quantity}개
                        </span>
                      )}
                    </div>
                    <span className="ledger-row-value text-[13px] sm:text-sm font-black text-[#191F28] dark:text-white font-mono tabular-nums whitespace-nowrap">
                      {lineAmt.toLocaleString()}원
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#131C2E]">
            <div className="divide-y divide-[#E5E8EB] dark:divide-slate-700/70">
              {step1DiscountRows.map((row) => (
                <div key={row.key} className="ledger-row px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm">
                  <span className="ledger-row-label font-bold">{row.label}</span>
                  <span className="ledger-row-value font-extrabold text-[#1B64DA] font-mono tabular-nums">
                    -{row.amount.toLocaleString()}원
                  </span>
                </div>
              ))}
              {!simState.hideHiPreed && generalSummary.hiFreedSupport > 0 && (
                <div className="ledger-row px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm">
                  <span className="ledger-row-label font-bold">하이프리드 결합 지원금</span>
                  <span className="ledger-row-value font-extrabold text-[#1B64DA] font-mono tabular-nums">
                    -{generalSummary.hiFreedSupport.toLocaleString()}원
                  </span>
                </div>
              )}
              {[...step2CashbackRows, ...step2ExtraRows].map((row) => (
                <div key={row.key} className="ledger-row px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm">
                  <span className="ledger-row-label font-bold">{row.label}</span>
                  <span className="ledger-row-value font-extrabold text-[#1B64DA] font-mono tabular-nums">
                    -{row.amount.toLocaleString()}원
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isLottePlanQuote && (
            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E5E8EB] dark:border-slate-700 p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-black text-[#191F28] dark:text-white">
                <Info className="w-4 h-4 text-[#1B64DA]" />
                <span>롯데 플랜 제휴카드 필수 안내사항</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E8EB] break-keep">
                  <CheckCircle2 className="w-3.5 h-3.5 inline text-[#1B64DA] mr-1" />
                  캐시백: <strong>결제일 다음 달 말일</strong> 입금
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E8EB] break-keep">
                  <CheckCircle2 className="w-3.5 h-3.5 inline text-[#1B64DA] mr-1" />
                  롤라머니: <strong>결제 후 일주일 이내</strong> 적립 (로카앱 현금교환)
                </div>
              </div>
            </div>
          )}

          {!simState.hideHiPreed && generalHiPreed.totalAccounts > 0 && (
            <div className="rounded-2xl bg-[#F0FDFA]/80 border border-[#0F766E]/35 px-3.5 py-3 flex flex-wrap items-center justify-between gap-1.5 text-xs">
              <span className="font-bold text-[#111827] dark:text-white break-keep">
                하이프리드 만기 100% 환급 안내: 150회 만기 시 납입 원금{' '}
                <strong className="text-[#0F766E] font-mono tabular-nums whitespace-nowrap">
                  {generalHiPreed.totalMaturityRefund.toLocaleString()}원 100% 전액 환급
                </strong>{' '}
                (미이용 시)
              </span>
              <span className="font-bold text-[#0F766E] font-mono tabular-nums whitespace-nowrap">
                월 납입금 {generalHiPreed.totalMonthlyDeposit.toLocaleString()}원
              </span>
            </div>
          )}

          {!hideInlineSafetyBox && (
            <PreedSafetyGuideBox
              hasHiPlus={false}
              hasGeneralHiPreed={!simState.hideHiPreed && generalHiPreed.totalAccounts > 0}
            />
          )}
        </div>
      )}

      {/* ==================== CASE B: 구독구매 단독 제안서 (카드단독 2단 / 프리드단독 2단 / 결합 3단 적응형) ==================== */}
      {simState.quoteMode === 'subscription' && (
        <div className="space-y-5 sm:space-y-6">
          {/* 1. 공식 마스트헤드 */}
          <div className="border-b-2 border-[#111827] dark:border-slate-600 pb-4 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-3">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-black tracking-wider whitespace-nowrap">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-extrabold text-[#4B5563] dark:text-slate-300 break-keep">
                  공식 가전 구독 맞춤 제안서
                </span>
                {hasBothPlans && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-extrabold whitespace-nowrap">
                    견적 {activePlan}안
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#111827] dark:text-white tracking-tight break-keep">
                {subHeaderTitle}
              </h2>
            </div>

            <div className="@min-[580px]:text-right space-y-1 shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-xs font-extrabold text-[#111827] dark:text-slate-100 break-keep">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>
                  {resolveMastheadCareSummary(
                    subSummary.displayItems,
                    simState.careService
                  )}
                </span>
              </div>
              <div className="text-xs text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                설계 기준일: {todayText}
              </div>
            </div>
          </div>

          {/* 2. [핵심 블록 1] 한눈에 보는 월 체감 구독료 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <h3 className="text-base font-extrabold text-[#111827] dark:text-white break-keep">
                  {isSingleBaseSubLayout
                    ? '한눈에 보는 약정 월 구독료'
                    : '한눈에 보는 단계별 월 체감 구독료'}
                </h3>
              </div>
              {subSummary.totalSubBenefit > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#EFF6FF] dark:bg-blue-950/50 border border-[#BFDBFE] dark:border-blue-800 text-[#1E40AF] dark:text-blue-300 text-xs font-extrabold font-mono tabular-nums whitespace-nowrap">
                  {subSummary.periodLabel}간 총 -{subSummary.totalSubBenefit.toLocaleString()}원 혜택 설계
                </span>
              )}
            </div>

            <div
              className={`grid grid-cols-1 ${
                isSingleBaseSubLayout
                  ? ''
                  : isTwoStepSubLayout
                  ? '@min-[560px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
                  : '@min-[660px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]'
              } gap-2 @min-[820px]:gap-2.5 items-stretch`}
            >
              {/* 기준 카드: 원래 가전 구독료 */}
              <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 p-3.5 @min-[820px]:p-4 flex flex-col justify-between min-w-0 overflow-hidden">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-[#E5E7EB] dark:bg-slate-700 text-[#374151] dark:text-slate-200 text-[11px] font-extrabold whitespace-nowrap">
                    {isSingleBaseSubLayout ? '기본 약정 설계' : '혜택 적용 전 기준'}
                  </span>
                  <div className="text-sm font-bold text-[#374151] dark:text-slate-200 mt-2 break-keep">
                    {isSingleBaseSubLayout ? '월 기본 구독료' : '원래 가전 구독료'}
                  </div>
                </div>
                <div className="mt-3">
                  <div
                    className={`${getSheetStepBasePriceCls(
                      rawTotalBaseMonthly
                    )} font-extrabold font-mono tabular-nums whitespace-nowrap leading-tight ${
                      hasPreedBenefit || hasSubCardActive || lotteBillingDiscount > 0
                        ? 'text-[#6B7280] line-through'
                        : 'text-[#111827] dark:text-white'
                    }`}
                  >
                    월 {rawTotalBaseMonthly.toLocaleString()}원
                  </div>
                  {lotteBillingDiscount > 0 && (
                    <div className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep leading-snug">
                      롯데카드 5% 청구할인(최대 5만원) 반영 시 월 {(Number(subSummary.totalBaseMonthly) || 0).toLocaleString()}원
                    </div>
                  )}
                  <div className="text-[11.5px] text-[#6B7280] mt-1 font-mono tabular-nums break-keep leading-snug">
                    <span className="whitespace-nowrap">
                      {subSummary.displayItems.length}품목 합산
                    </span>
                    {' · '}
                    <span className="whitespace-nowrap">
                      약정 원금 {(Number(subSummary.totalPrincipal) || 0).toLocaleString()}원
                    </span>
                  </div>
                </div>
              </div>

              {/* 1단계 구독프리드 카드 (구독프리드 혜택이 실제로 선택된 경우에만 노출) */}
              {hasPreedBenefit && (
                <>
                  <div
                    className={`hidden ${
                      isTwoStepSubLayout ? '@min-[560px]:flex' : '@min-[660px]:flex'
                    } items-center justify-center px-0.5 text-[#9CA3AF]`}
                  >
                    <ArrowRight className="w-4 h-4 @min-[820px]:w-5 @min-[820px]:h-5 shrink-0" />
                  </div>

                  <div
                    className={`rounded-xl p-3.5 @min-[820px]:p-4 flex flex-col justify-between min-w-0 overflow-hidden ${
                      !hasSubCardActive
                        ? 'bg-[#EFF6FF]/80 dark:bg-blue-950/35 border-2 border-[#1D4ED8] dark:border-blue-500 shadow-2xs'
                        : 'bg-white dark:bg-slate-900 border-2 border-[#1F2937] dark:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-white text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                            !hasSubCardActive ? 'bg-[#1D4ED8]' : 'bg-[#111827]'
                          }`}
                        >
                          {hasSubCardActive ? '1단계 · 기본 확정' : '구독프리드 혜택 적용'}
                        </span>
                        <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 whitespace-nowrap">
                          카드 실적 무관
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-[#111827] dark:text-white mt-2 break-keep">
                        {hasSubCardActive ? '구독프리드만 적용 시' : '구독프리드 현금지원 반영 시'}
                      </div>
                      <div className="text-xs font-bold text-[#1D4ED8] dark:text-blue-300 mt-0.5 font-mono tabular-nums break-keep leading-snug">
                        <span className="whitespace-nowrap">
                          매월 -{subSummary.hiPlusMonthly.toLocaleString()}원
                        </span>{' '}
                        <span className="whitespace-nowrap">
                          현금지원 ({hiPlusSummary.totalAccounts}구좌)
                        </span>
                      </div>
                    </div>
                    <div
                      className={`mt-3 pt-2.5 border-t ${
                        !hasSubCardActive
                          ? 'border-[#BFDBFE] dark:border-blue-800'
                          : 'border-[#E5E7EB] dark:border-slate-700'
                      }`}
                    >
                      <div
                        className={`${
                          !hasSubCardActive
                            ? `${getSheetStepHeroPriceCls(
                                preedSurplus.displayNetMonthly
                              )} text-[#1D4ED8] dark:text-blue-300`
                            : `${getSheetStepBasePriceCls(
                                preedSurplus.displayNetMonthly
                              )} text-[#111827] dark:text-white`
                        } font-black font-mono tabular-nums whitespace-nowrap leading-tight`}
                      >
                        {preedSurplus.isSurplusZone
                          ? '월 0원'
                          : `월 ${preedSurplus.displayNetMonthly.toLocaleString()}원`}
                      </div>
                      <div className="text-xs font-semibold text-[#4B5563] dark:text-slate-400 mt-1 break-keep leading-snug">
                        {preedSurplus.monthlySurplus > 0 ? (
                          <>
                            카드 안 써도{' '}
                            <span className="whitespace-nowrap text-[#0F766E] dark:text-teal-300 font-extrabold">
                              매월 +{preedSurplus.monthlySurplus.toLocaleString()}원 초과 입금
                            </span>
                          </>
                        ) : (
                          '카드 실적 없이 매월 동일 적용'
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* 제휴카드 혜택 카드 (제휴카드가 실제로 선택된 경우에만 노출) */}
              {hasSubCardActive && currentCard && currentCardTier && (
                <>
                  <div
                    className={`hidden ${
                      isTwoStepSubLayout ? '@min-[560px]:flex' : '@min-[660px]:flex'
                    } items-center justify-center px-0.5 text-[#1D4ED8]`}
                  >
                    {hasPreedBenefit ? (
                      <PlusCircle className="w-4 h-4 @min-[820px]:w-5 @min-[820px]:h-5 shrink-0" />
                    ) : (
                      <ArrowRight className="w-4 h-4 @min-[820px]:w-5 @min-[820px]:h-5 shrink-0" />
                    )}
                  </div>

                  <div className="rounded-xl bg-[#EFF6FF]/80 dark:bg-blue-950/35 border-2 border-[#1D4ED8] dark:border-blue-500 p-3.5 @min-[820px]:p-4 flex flex-col justify-between shadow-2xs min-w-0 overflow-hidden">
                    <div>
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-extrabold whitespace-nowrap shrink-0">
                          {hasPreedBenefit ? '2단계 · 추가 혜택' : '제휴카드 혜택 적용'}
                        </span>
                        <span className="text-[11px] font-extrabold text-[#1E40AF] dark:text-blue-300 whitespace-nowrap">
                          {currentCard.shortName || currentCard.name}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-[#111827] dark:text-white mt-2 break-keep">
                        {hasPreedBenefit
                          ? `+ 제휴카드 ${resolvedSubCardBenefitLabel} 추가 시`
                          : `제휴카드 ${resolvedSubCardBenefitLabel} 반영 시`}
                      </div>
                      <div className="text-xs font-bold text-[#1D4ED8] dark:text-blue-300 mt-0.5 font-mono tabular-nums break-keep leading-snug">
                        <span className="whitespace-nowrap">
                          매월 -{subSummary.cardDiscount.toLocaleString()}원 {resolvedSubCardBenefitLabel}
                        </span>{' '}
                        <span className="whitespace-nowrap">
                          ({currentCardTier.minSpendShort} 구간)
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#BFDBFE] dark:border-blue-800">
                      {isMixed && (
                        <div className="text-[11px] font-extrabold text-[#1E40AF] dark:text-blue-300 font-mono tabular-nums mb-0.5">
                          1~36개월 체감가
                        </div>
                      )}
                      <div
                        className={`${getSheetStepHeroPriceCls(
                          Math.max(0, subSummary.finalMonthlyFee)
                        )} font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap leading-tight`}
                      >
                        {subSurplus.isSurplusZone
                          ? '월 0원'
                          : `월 ${Math.max(0, subSummary.finalMonthlyFee).toLocaleString()}원`}
                      </div>
                      <div className="text-xs font-extrabold text-[#0F766E] dark:text-teal-300 mt-1 font-mono tabular-nums break-keep leading-snug">
                        {isMixed && phaseSegments[1] ? (
                          phaseSegments[1].surplusFinalMonthly > 0 ? (
                            <>
                              <span className="whitespace-nowrap">37~60개월 월 0원</span>{' '}
                              <span className="whitespace-nowrap">
                                (+월 {phaseSegments[1].surplusFinalMonthly.toLocaleString()}원 입금)
                              </span>
                            </>
                          ) : (
                            <span className="text-[#1E3A8A] dark:text-blue-200 whitespace-nowrap">
                              37~60개월 월 {phaseSegments[1].effectiveFinalMonthly.toLocaleString()}원
                            </span>
                          )
                        ) : subSurplus.monthlySurplus > 0 ? (
                          <>
                            <span className="whitespace-nowrap">
                              매월 +{subSurplus.monthlySurplus.toLocaleString()}원씩
                            </span>{' '}
                            <span className="whitespace-nowrap">고객 통장 순입금</span>
                          </>
                        ) : (
                          <span className="text-[#1E3A8A] dark:text-blue-200 whitespace-nowrap">
                            {subSummary.representativePeriod}개월 약정 월 체감가
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {isMixed && (
              <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-2">
                <div className="text-xs font-extrabold text-[#111827] dark:text-white">
                  품목별 약정 기간에 따른 구간별 월 체감 요금 변화
                </div>
                <div className="grid grid-cols-1 @min-[520px]:grid-cols-2 gap-2">
                  {phaseSegments.map((seg, idx) => {
                    const segTermLabel =
                      seg.startMonth === 1
                        ? `${seg.months}개월`
                        : `${seg.startMonth}~${seg.endMonth}개월`;
                    const segTotalText =
                      seg.surplusFinalMonthly > 0
                        ? `${segTermLabel} 총 +${(
                            seg.surplusFinalMonthly * seg.months
                          ).toLocaleString()}원 입금`
                        : `${segTermLabel} 총 ${(
                            seg.effectiveFinalMonthly * seg.months
                          ).toLocaleString()}원`;
                    return (
                      <div
                        key={`cs-phase-${seg.key}`}
                        className={`rounded-lg px-3.5 py-2.5 border flex items-center justify-between gap-2 flex-wrap ${
                          idx > 0
                            ? 'bg-[#F0FDFA] dark:bg-teal-950/35 border-[#99F6E4] dark:border-teal-700'
                            : 'bg-white dark:bg-slate-900 border-[#D1D5DB] dark:border-slate-700'
                        }`}
                      >
                        <div>
                          <span className="text-xs font-extrabold text-[#111827] dark:text-white block whitespace-nowrap">
                            {seg.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                            {seg.endedItemCount > 0
                              ? `완납 후 ${seg.activeItemCount}품목 진행`
                              : `${seg.activeItemCount}품목 진행`}
                          </span>
                        </div>
                        <div className="text-right ml-auto">
                          <span
                            className={`text-sm sm:text-base font-black font-mono tabular-nums block whitespace-nowrap ${
                              idx > 0 ? 'text-[#0F766E] dark:text-teal-300' : 'text-[#1D4ED8] dark:text-blue-300'
                            }`}
                          >
                            {seg.surplusFinalMonthly > 0
                              ? `월 0원 (+월 ${seg.surplusFinalMonthly.toLocaleString()}원 입금)`
                              : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                          </span>
                          <span
                            className={`text-xs font-bold font-mono tabular-nums block mt-0.5 whitespace-nowrap ${
                              seg.surplusFinalMonthly > 0
                                ? 'text-[#0F766E] dark:text-teal-300'
                                : 'text-[#374151] dark:text-slate-300'
                            }`}
                          >
                            {segTotalText}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-xl px-4 py-3 border-2 border-[#1D4ED8]/35 bg-[#EFF6FF]/75 dark:bg-blue-950/40 dark:border-blue-500/45 text-[#111827] dark:text-white flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                  최종 혜택가 합계
                </div>
                <div className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 break-keep">
                  {isMixed && phaseSegments[1]
                    ? `1~36개월 합계${
                        phaseSegments[1].surplusFinalMonthly > 0
                          ? '에서 37~60개월 초과입금분 차감'
                          : ' + 37~60개월 합계'
                      }${
                        totalOneTimeCb > 0
                          ? ` · 1회성 캐시백 -${totalOneTimeCb.toLocaleString()}원 반영`
                          : ''
                      } 실구매 총액`
                    : `${subSummary.representativePeriod}개월 약정 실구매 체감 총액${
                        totalOneTimeCb > 0
                          ? ` (1회성 캐시백 -${totalOneTimeCb.toLocaleString()}원 반영)`
                          : ''
                      }`}
                </div>
              </div>
              <span className="text-base sm:text-xl font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap ml-auto">
                {subSummary.finalTotalFee < 0
                  ? `총 0원 (+${Math.abs(subSummary.finalTotalFee).toLocaleString()}원 플러스 혜택)`
                  : `총 ${Math.max(0, Number(subSummary.finalTotalFee) || 0).toLocaleString()}원`}
              </span>
            </div>
          </div>

          {/* 3. [핵심 블록 2] 혜택 내역 구조 (프리드 포함 시 통장 입출금 2박스 / 카드 단독 시 청구·실적 요약 2박스) */}
          {(hasPreedBenefit || hasSubCardActive) && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <h3 className="text-base font-extrabold text-[#111827] dark:text-white break-keep">
                    {hasPreedBenefit
                      ? '매월 내 통장 입출금 구조 (사라지는 비용 vs 돌려받는 내 돈)'
                      : `매월 구독료 청구 및 제휴카드 ${resolvedSubCardBenefitLabel} 구조`}
                  </h3>
                </div>
              </div>

              {hasPreedBenefit ? (
                <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-3.5 items-stretch">
                  <div className="rounded-xl border border-[#D1D5DB] bg-white dark:bg-slate-900 p-4 flex flex-col justify-between space-y-3 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                        <span className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                          A. 가전 구독 실부담 (소비 지출)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] text-[11px] font-bold whitespace-nowrap shrink-0">
                          {subSummary.periodLabel}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        <div className="flex items-baseline justify-between gap-2 text-[#374151] dark:text-slate-300">
                          <span className="break-keep min-w-0">
                            가전 원 구독료 ({subSummary.displayItems.length}품목)
                          </span>
                          <span className="font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                            월 {rawTotalBaseMonthly.toLocaleString()}원
                          </span>
                        </div>
                        {lotteBillingDiscount > 0 && (
                          <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] dark:text-blue-300 font-bold">
                            <span className="break-keep min-w-0">
                              (-) 롯데 제휴카드 5% 청구할인 (최대 5만원)
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              월 -{lotteMonthlyDiscount.toLocaleString()}원 (총 -{lotteBillingDiscount.toLocaleString()}원)
                            </span>
                          </div>
                        )}
                        <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] font-bold">
                          <span className="break-keep min-w-0">(-) Hi구독플러스 매월 통장 현금입금</span>
                          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                            -{subSummary.hiPlusMonthly.toLocaleString()}원
                          </span>
                        </div>
                        {hasSubCardActive && currentCard && (
                          <div className="flex items-baseline justify-between gap-2 text-[#1F2937] dark:text-slate-200 font-semibold">
                            <span className="break-keep min-w-0">
                              (-) {currentCard.name} 월 {resolvedSubCardBenefitLabel}
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              -{subSummary.cardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-[#E5E7EB] flex items-baseline justify-between gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                        매달 실제 가전 값으로 나가는 돈
                      </span>
                      <span className="text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                        {subSurplus.isSurplusZone
                          ? `월 0원 (+${subSurplus.monthlySurplus.toLocaleString()}원 입금)`
                          : `월 ${Math.max(0, subSummary.finalMonthlyFee).toLocaleString()}원`}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#0F766E]/40 bg-[#F0FDFA]/45 p-4 flex flex-col justify-between space-y-3 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-[#0F766E]/20 pb-2">
                        <span className="text-sm font-extrabold text-[#111827] break-keep">
                          B. Hi구독플러스 납입 (만기 100% 환급 원금)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#0F766E]/30 text-[#115E59] text-[11px] font-extrabold font-mono tabular-nums whitespace-nowrap shrink-0">
                          총 {hiPlusSummary?.totalAccounts || 0}구좌
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center pt-0.5">
                        <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                          <div className="text-[11px] font-bold text-[#6B7280] whitespace-nowrap">1~90회 납입</div>
                          <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                            월 {(hiPlusSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                          <div className="text-[11px] font-bold text-[#6B7280] whitespace-nowrap">91~120회 거치</div>
                          <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                            30개월 0원
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-[#0D9488]/50 min-w-0 overflow-hidden">
                          <div className="text-[11px] font-extrabold text-[#115E59] whitespace-nowrap">120회 만기환급</div>
                          <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#0F766E] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                            {Math.round((hiPlusSummary?.totalMaturityRefund || 0) / 10000).toLocaleString()}만원
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#1F2937] flex flex-wrap items-center justify-between gap-2">
                      {hasSubCardActive && targetCardMinSpend > 0 ? (
                        additionalCardSpendNeeded === 0 ? (
                          <>
                            <span className="font-bold break-keep">
                              프리드 카드 자동납부(
                              <span className="font-mono tabular-nums whitespace-nowrap">
                                월 {recognizedPreedSpend.toLocaleString()}원
                              </span>
                              )로 카드 전월실적 해결
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#0F766E] text-white text-[11px] font-extrabold whitespace-nowrap">
                              추가 카드지출 0원
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="font-semibold break-keep">
                              프리드 자동납부{' '}
                              <span className="font-mono tabular-nums whitespace-nowrap">
                                월 {recognizedPreedSpend.toLocaleString()}원
                              </span>{' '}
                              실적 인정
                            </span>
                            <span className="font-extrabold text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap">
                              추가 월 {additionalCardSpendNeeded.toLocaleString()}원 사용
                            </span>
                          </>
                        )
                      ) : (
                        <>
                          <span className="font-semibold text-[#4B5563] break-keep">
                            상조·전환 미이용 시 120개월 만기 원금 100% 환급 보장
                          </span>
                          <span className="font-extrabold text-[#0F766E] whitespace-nowrap">
                            1금융권 8개사 보증
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                hasSubCardActive &&
                currentCard &&
                currentCardTier && (
                  <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-3.5 items-stretch">
                    <div className="rounded-xl border border-[#D1D5DB] bg-white dark:bg-slate-900 p-4 flex flex-col justify-between space-y-3 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                          <span className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                            A. 매월 가전 구독 실부담 내역
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] text-[11px] font-bold whitespace-nowrap shrink-0">
                            {subSummary.periodLabel}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs sm:text-sm">
                          <div className="flex items-baseline justify-between gap-2 text-[#374151] dark:text-slate-300">
                            <span className="break-keep min-w-0">
                              가전 원 구독료 ({subSummary.displayItems.length}품목)
                            </span>
                            <span className="font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                              월 {rawTotalBaseMonthly.toLocaleString()}원
                            </span>
                          </div>
                          {lotteBillingDiscount > 0 && (
                            <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] dark:text-blue-300 font-bold">
                              <span className="break-keep min-w-0">
                                (-) 롯데 제휴카드 5% 청구할인 (최대 5만원)
                              </span>
                              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                                월 -{lotteMonthlyDiscount.toLocaleString()}원 (총 -{lotteBillingDiscount.toLocaleString()}원)
                              </span>
                            </div>
                          )}
                          <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] dark:text-blue-300 font-bold">
                            <span className="break-keep min-w-0">
                              (-) {currentCard.name} 월 {resolvedSubCardBenefitLabel}
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              -{subSummary.cardDiscount.toLocaleString()}원
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="pt-2.5 border-t border-[#E5E7EB] flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                          제휴카드 혜택 반영 월 체감가
                        </span>
                        <span className="text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                          {subSurplus.isSurplusZone
                            ? '월 0원'
                            : `월 ${Math.max(0, subSummary.finalMonthlyFee).toLocaleString()}원`}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/50 dark:bg-blue-950/30 p-4 flex flex-col justify-between space-y-3 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-[#BFDBFE] pb-2">
                          <span className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                            B. 제휴카드 전월 실적 및 총 혜택 요약
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-[#93C5FD] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap shrink-0">
                            {currentCard.shortName || currentCard.name} · {resolvedSubCardBenefitLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-center pt-0.5">
                          <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                            <div className="text-[11px] font-bold text-[#6B7280] whitespace-nowrap">전월 실적 기준</div>
                            <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              {currentCardTier.minSpendShort} 이상
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                            <div className="text-[10.5px] font-bold text-[#6B7280] whitespace-nowrap">{resolvedSubCardBenefitLabel}</div>
                            <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#1D4ED8] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              -{subSummary.cardDiscount.toLocaleString()}원
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-2 border border-[#93C5FD] min-w-0 overflow-hidden">
                            <div className="text-[11px] font-extrabold text-[#1E40AF] whitespace-nowrap">약정 총 혜택</div>
                            <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#1D4ED8] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              -{subSummary.totalSubBenefit.toLocaleString()}원
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#374151] flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold break-keep">
                          구독료 자동이체 등록 및 전월 이용실적 충족 시 매월 {resolvedSubCardBenefitLabel} 적용
                        </span>
                        {(lotteBillingDiscount > 0 || totalOneTimeCb > 0) && (
                          <span className="font-extrabold text-[#0F766E] font-mono tabular-nums whitespace-nowrap">
                            {lotteBillingDiscount > 0 && totalOneTimeCb > 0
                              ? `5% 청구할인 -${lotteBillingDiscount.toLocaleString()}원 · 1회 캐시백 -${totalOneTimeCb.toLocaleString()}원`
                              : lotteBillingDiscount > 0
                              ? `5% 청구할인(최대 5만원) -${lotteBillingDiscount.toLocaleString()}원 포함`
                              : `+1회 캐시백 -${totalOneTimeCb.toLocaleString()}원 포함`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* 4. [블록 3] 구독 가전 구성 및 포함 무상 케어 안내 */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                {hasPreedBenefit || hasSubCardActive ? 3 : 2}
              </span>
              <h3 className="text-base font-extrabold text-[#111827] dark:text-white break-keep">
                구독 가전 구성 및 포함 무상 케어 안내
              </h3>
            </div>

            <SheetSubItemsBlock
              items={subSummary.displayItems}
              fallbackPeriod={subSummary.representativePeriod}
              fallbackCare={simState.careService}
            />
          </div>

          {/* 5. [블록 4] 필수 확인 사항 (프리드 포함 여부별 분리) */}
          {!hideInlineSafetyBox &&
            (hasPreedBenefit ? (
              <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-4 space-y-2 text-xs text-[#374151]">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 flex-wrap gap-2">
                  <span className="font-extrabold text-[#111827]">
                    가입 및 제휴 결합 필수 확인 사항
                  </span>
                  <span className="text-[11px] font-semibold text-[#6B7280]">
                    할부거래법 제27조 제1금융권 8개 은행 지급보증 상품
                  </span>
                </div>
                <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11.5px] leading-relaxed break-keep">
                  <div>
                    <strong className="text-[#111827]">· 지원금 지급 기준:</strong> 가전 구독 계약 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독 약정 기간 동안 매월 지정 계좌로 현금 지원금이 별도 입금됩니다.
                  </div>
                  <div>
                    <strong className="text-[#111827]">· 만기 100% 환급:</strong> 1~90회 납입 후 91~120회(30개월) 무납입 거치를 거쳐 총 120개월 만기 도래 후 해약 신청 시(상조·전환 미이용 시) 납입 원금 100%를 전액 환급합니다.
                  </div>
                  <div>
                    <strong className="text-[#111827]">· 중도 해지 유의:</strong> 만기 전 중도 해지 또는 월 부금 3회 이상 연체 시 지원금 지급이 중단·환수되며 잔여 구독료는 본인 부담으로 전환됩니다(공정위 해약환급금 산정기준 고시 적용 · 14일 내 청약철회 가능).
                  </div>
                  <div>
                    <strong className="text-[#111827]">· 상품 성격 및 보증:</strong> 예·적금 등 금융상품이 아닌 웅진프리드라이프 선불식 할부거래 상품이며, 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증으로 보전합니다.
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-4 space-y-2 text-xs text-[#374151]">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 flex-wrap gap-2">
                  <span className="font-extrabold text-[#111827]">
                    가전 구독 및 제휴카드 유의사항 안내
                  </span>
                  <span className="text-[11px] font-semibold text-[#6B7280]">
                    롯데하이마트 공식 구독 약정 기준
                  </span>
                </div>
                <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11.5px] leading-relaxed break-keep">
                  <div>
                    <strong className="text-[#111827]">· 구독 약정 및 케어:</strong> 약정 기간 동안 무상 A/S 및 선택하신 방문·셀프 케어서비스가 기본 제공되며, 약정 만료 시 소유권이 고객님께 이전됩니다.
                  </div>
                  <div>
                    <strong className="text-[#111827]">· 중도 해지 유의:</strong> 약정 기간 내 중도 해지 시 잔여 기간 및 약정 조건에 따른 위약금·회수(철거) 비용이 발생할 수 있습니다.
                  </div>
                  {hasSubCardActive && (
                    <div className="@min-[620px]:col-span-2">
                      <strong className="text-[#111827]">· 제휴카드 혜택 기준:</strong> 롯데·신한 제휴카드 월 캐시백(현금입금) 및 우리·삼성 제휴카드 월 청구할인 혜택은 구독료 자동이체 등록 및 카드사 전월 이용실적 충족 시 적용되며, 카드사 정책·결제일에 따라 일부 변동될 수 있습니다.
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* ==================== CASE C: 일반+구독 혼합 제안서 ==================== */}
      {simState.quoteMode === 'hybrid' && (
        <div className="space-y-3.5 sm:space-y-4">
          <div className="border-b-2 border-[#111827] pb-3 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0 flex-1 basis-48 space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                {!embeddedInViewer && (
                  <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10.5px] font-black tracking-wider">
                    LOTTE HIMART
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#4B5563]">
                  <Layers className="w-3 h-3 text-[#1D4ED8]" />
                  일반 + 구독 통합 제안서
                </span>
                {hasBothPlans && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#111827] text-white text-[11px] font-extrabold">
                    견적 {activePlan}안
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-xl font-black tracking-tight text-[#111827] dark:text-white break-keep leading-snug">
                일반구매 · 구독구매 통합 맞춤 제안서
              </h2>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-lg bg-[#F9FAFB] border border-[#D1D5DB] text-[11px] sm:text-xs font-extrabold text-[#111827] whitespace-nowrap">
                일반카드: {simState.generalCardType === '미정' || simState.generalCardType === '일반카드' ? '미적용' : simState.generalCardType}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] sm:text-xs font-extrabold text-[#1D4ED8] whitespace-nowrap">
                구독: {subSummary.periodLabel}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#EFF6FF]/90 dark:bg-blue-950/30 border-2 border-[#1D4ED8] dark:border-blue-500 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-black text-[#1D4ED8] dark:text-blue-300 break-keep">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                일반구매 {generalSummary.displayItems.length}품목 + 구독케어 {subSummary.displayItems.length}품목 핵심 요약
              </span>
              {hybridTotalDiscountAndSupport > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-extrabold font-mono tabular-nums whitespace-nowrap">
                  통합 총 -{hybridTotalDiscountAndSupport.toLocaleString()}원 혜택
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-white px-3 py-2.5 border border-[#D1D5DB] space-y-1 min-w-0 overflow-hidden">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[11px] font-extrabold text-[#4B5563]">
                    ① 일반구매 일시불 체감가
                  </span>
                  <span className="text-[10.5px] font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                    실결제 {generalSummary.payPrice.toLocaleString()}원
                  </span>
                </div>
                <div className="text-lg sm:text-xl font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap tracking-tight">
                  <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
                </div>
              </div>

              <div className="rounded-xl bg-white px-3 py-2.5 border border-[#BFDBFE] space-y-1 min-w-0 overflow-hidden">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[11px] font-extrabold text-[#1D4ED8]">
                    ② 매월 구독 체감 ({subSummary.periodLabel})
                  </span>
                  <span className="text-[10.5px] font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                    {subSurplus.isSurplusZone || subSummary.finalTotalFee <= 0
                      ? '총 체감 0원'
                      : `약정 총 ${subSummary.finalTotalFee.toLocaleString()}원`}
                  </span>
                </div>
                <div
                  className={`${
                    subSummary.finalMonthlyFee >= 100_000
                      ? 'text-lg sm:text-xl tracking-tighter'
                      : 'text-xl sm:text-2xl tracking-tight'
                  } font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap leading-tight`}
                >
                  {subSurplus.isSurplusZone
                    ? '월 0원'
                    : `월 ${subSummary.finalMonthlyFee.toLocaleString()}원`}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#BFDBFE] flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#111827] break-keep">
                {subSummary.periodLabel} 만기 기준 통합 최종 체감 합계
              </div>
              <div className="text-lg sm:text-2xl font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                <SpringNumberFlow value={hybridCombinedNetTotal} suffix="원" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 @min-[760px]:grid-cols-2 gap-3.5 items-start">
            <div className="rounded-2xl border border-[#D1D5DB] bg-white overflow-hidden">
              <div className="px-3.5 py-2.5 bg-[#F9FAFB] border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#111827] flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  일반구매 ({generalSummary.displayItems.length}품목)
                </span>
                <span className="text-[11px] font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                  합계 {generalSummary.sum.toLocaleString()}원
                </span>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {generalSummary.displayItems.map((it: any, idx: number) => {
                  const amt =
                    (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1);
                  const validModel = getValidDisplayModelName(it.modelName, it.unitPrice);
                  return (
                    <div key={it.id || idx} className="ledger-row px-3.5 py-2.5 text-xs">
                      <span className="ledger-row-label font-extrabold text-[#111827]">
                        {idx + 1}. {it.category || `일반가전 ${idx + 1}`}{' '}
                        {validModel ? `(${validModel})` : ''}
                      </span>
                      <span className="ledger-row-value font-black text-[#111827] font-mono tabular-nums">
                        {amt.toLocaleString()}원
                      </span>
                    </div>
                  );
                })}
                <div className="ledger-row px-3.5 py-3 bg-[#EFF6FF]/80 border-t border-[#BFDBFE]">
                  <span className="ledger-row-label text-xs font-black text-[#1D4ED8]">일반구매 최종 혜택가</span>
                  <span className="ledger-row-value text-base font-black text-[#1D4ED8] font-mono tabular-nums">
                    {generalSummary.rawNet.toLocaleString()}원
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl border border-[#D1D5DB] bg-white p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2 text-xs">
                  <span className="font-extrabold text-[#111827] break-keep">
                    구독구매 단계별 월 체감 ({subSummary.periodLabel})
                  </span>
                  <span className="font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap shrink-0">
                    원 월 {rawTotalBaseMonthly.toLocaleString()}원
                  </span>
                </div>
                {lotteBillingDiscount > 0 && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EFF6FF]/65 border border-[#BFDBFE] px-3 py-2 text-xs">
                    <span className="font-extrabold text-[#1E40AF] break-keep">
                      롯데 제휴카드 5% 청구할인 (최대 5만원)
                    </span>
                    <span className="font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap shrink-0">
                      월 -{lotteMonthlyDiscount.toLocaleString()}원 (총 -{lotteBillingDiscount.toLocaleString()}원)
                    </span>
                  </div>
                )}
                {hasPreedBenefit && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] px-3 py-2 text-xs">
                    <span className="font-extrabold text-[#111827] break-keep">
                      1단계 · 프리드 단독 ({hiPlusSummary?.totalAccounts || 0}구좌)
                    </span>
                    <span className="font-black text-[#111827] font-mono tabular-nums whitespace-nowrap shrink-0">
                      {preedSurplus.isSurplusZone
                        ? '월 0원'
                        : `월 ${preedSurplus.displayNetMonthly.toLocaleString()}원`}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EFF6FF] border-2 border-[#1D4ED8] px-3 py-2.5">
                  <span className="text-xs font-extrabold text-[#1E40AF] break-keep">
                    {hasPreedBenefit && hasSubCardActive
                      ? `2단계 · +${currentCard?.shortName || '제휴카드'} ${resolvedSubCardBenefitLabel} 최종`
                      : hasSubCardActive
                      ? `${currentCard?.shortName || '제휴카드'} ${resolvedSubCardBenefitLabel} 월 체감가`
                      : hasPreedBenefit
                      ? '구독프리드 적용 월 체감 구독료'
                      : '최종 월 체감 구독료'}
                  </span>
                  <span className="text-base sm:text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap shrink-0">
                    {subSurplus.isSurplusZone
                      ? '월 0원'
                      : `월 ${Math.max(0, subSummary.finalMonthlyFee).toLocaleString()}원`}
                  </span>
                </div>
              </div>

              <SheetSubItemsBlock
                compact
                items={subSummary.displayItems}
                fallbackPeriod={subSummary.representativePeriod}
                fallbackCare={simState.careService}
              />
            </div>
          </div>

          <div className="space-y-3">
            {hasSubPreedActive && (
              <SubscriptionRefundTimelineCard
                hiSummary={hiPlusSummary}
                payoutMethod={subSummary.hiPlusPayoutMethod}
                onSelectPayoutMethod={handlePayoutSelect}
                useMobileFluid
                showGeneralLine={!simState.hideHiPreed && generalHiPreed.totalAccounts > 0}
                generalHiPreedSummary={!simState.hideHiPreed ? generalHiPreed : null}
              />
            )}

            {hasSubCardActive && currentCard && currentCardTier && (
              <SubscriptionCardSpendGaugeCard
                cardName={currentCard.name}
                benefitLabel={resolvedSubCardBenefitLabel}
                cardDiscount={subSummary.cardDiscount}
                minSpendLabel={currentCardTier.minSpendLabel}
                targetCardMinSpend={subSummary.targetCardMinSpend || 0}
                countPreedTowardCardSpend={subSummary.countPreedTowardCardSpend}
                hasSubPreedActive={hasSubPreedActive}
                payoutMethod={subSummary.hiPlusPayoutMethod}
                recognizedPreedSpend={subSummary.recognizedPreedSpend || 0}
                additionalCardSpendNeeded={subSummary.additionalCardSpendNeeded || 0}
                representativePeriod={subSummary.representativePeriod}
              />
            )}
          </div>

          {!hideInlineSafetyBox && (
            <PreedSafetyGuideBox
              hasHiPlus={hasSubPreedActive}
              hasGeneralHiPreed={!simState.hideHiPreed && generalHiPreed.totalAccounts > 0}
            />
          )}
        </div>
      )}
    </section>
  );
};
