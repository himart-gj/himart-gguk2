import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronRight,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getHiPlusUnitMonthlySupport,
  HI_PLUS_PLANS,
  HiPlusCounts,
  HiPlusKey,
  HiPlusPlanSpec,
  MAX_FREED_ACCOUNTS,
  WOONGJIN_PLAN_FREED_PLANS,
} from '../types/proposal';

export type PreedPromoVariant = 'hiplus' | 'woongjin';

export interface PreedPromoTierRow {
  count: number;
  monthlySupport: number;
  totalSupport: number;
  monthlyDeposit: number;
  totalDeposit: number;
}

export function getPreedPromoPlans(
  variant: PreedPromoVariant
): HiPlusPlanSpec[] {
  return variant === 'woongjin' ? WOONGJIN_PLAN_FREED_PLANS : HI_PLUS_PLANS;
}

export function resolveDefaultPromoTierKey(
  counts?: Partial<HiPlusCounts> | null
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
  return 'hi72';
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

export interface PreedPromotionPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  variant: PreedPromoVariant;
  currentCounts?: Partial<HiPlusCounts> | null;
  supportPeriodMonths?: number;
  maxSelectableCount?: number;
  onSelectCounts: (nextCounts: HiPlusCounts) => void;
  isCustomerViewer?: boolean;
  isModifiedFromOrigin?: boolean;
  onResetOrigin?: () => void;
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
}) => {
  const [selectedTier, setSelectedTier] = useState<HiPlusKey>(() =>
    resolveDefaultPromoTierKey(currentCounts)
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedTier(resolveDefaultPromoTierKey(currentCounts));
    }
  }, [isOpen, currentCounts]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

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
  const supportNoun = variant === 'woongjin' ? '청구할인' : '지원금';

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

  if (!isOpen) return null;

  const isSingleTierExactMatch = (tier: HiPlusKey, count: number): boolean => {
    const otherSum =
      (tier === 'hi72' ? 0 : safeCounts.hi72) +
      (tier === 'hi90' ? 0 : safeCounts.hi90) +
      (tier === 'hi108' ? 0 : safeCounts.hi108);
    return otherSum === 0 && safeCounts[tier] === count;
  };

  const handleChooseRow = (tier: HiPlusKey, count: number) => {
    if (count > maxSelectableCount) return;
    const next: HiPlusCounts = {
      hi72: tier === 'hi72' ? count : 0,
      hi90: tier === 'hi90' ? count : 0,
      hi108: tier === 'hi108' ? count : 0,
    };
    onSelectCounts(next);
    onClose();
  };

  const handleClearZero = () => {
    onSelectCounts({ hi72: 0, hi90: 0, hi108: 0 });
    onClose();
  };

  const modalNode = (
    <div
      className="no-print fixed inset-0 z-[75] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${brandTitle} 프로모션 72·90·108 지원금 및 납부액 선택`}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#1D4ED8] shadow-2xl overflow-hidden text-[#111827] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 타이틀 헤더 */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-800/90 border-b border-[#E5E7EB] dark:border-slate-700 flex items-start justify-between gap-2.5 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#1D4ED8] text-white text-[10.5px] font-extrabold whitespace-nowrap">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>만기 100% 환급 프로모션</span>
              </span>
              <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums">
                {tierTable.effectiveSupportMonths}개월 혜택 기준
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-[#111827] dark:text-white break-keep leading-snug">
              {brandTitle} 72 · 90 · 108 구간별 지원 혜택표
            </h3>
            <p className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
              상단 72 · 90 · 108 버튼을 누르고 1개~12개 중 원하는 구성을 선택하면 견적에 즉시 반영됩니다
            </p>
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

        {/* 상단 72 / 90 / 108 구간 선택 탭 바 */}
        <div className="px-4 sm:px-5 py-3 bg-white dark:bg-[#131C2E] border-b border-[#E5E7EB] dark:border-slate-700 shrink-0 space-y-2">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {plans.map((p) => {
              const isSelected = selectedTier === p.id;
              const activeCntInTier = safeCounts[p.id] || 0;
              const unitMonthly =
                variant === 'woongjin'
                  ? p.monthlySupport36
                  : getHiPlusUnitMonthlySupport(p, tierTable.effectiveSupportMonths);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedTier(p.id)}
                  className={`relative py-2.5 px-2 sm:px-3 rounded-xl border-2 text-center transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#111827] dark:bg-[#1D4ED8] border-[#111827] dark:border-blue-400 text-white shadow-xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 hover:border-[#1D4ED8]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 flex-wrap">
                    <span className="text-base sm:text-lg font-black font-mono tabular-nums leading-none">
                      {p.planCode}
                    </span>
                    {activeCntInTier > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold font-mono tabular-nums ${
                          isSelected
                            ? 'bg-white text-[#111827]'
                            : 'bg-[#1D4ED8] text-white'
                        }`}
                      >
                        {activeCntInTier}개
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10.5px] sm:text-[11px] font-bold mt-1 font-mono tabular-nums break-keep leading-tight ${
                      isSelected
                        ? 'text-blue-200 dark:text-blue-100'
                        : 'text-[#1D4ED8] dark:text-blue-300'
                    }`}
                  >
                    1개 월 {(unitMonthly / 10000).toLocaleString()}만 · 총{' '}
                    {Math.round(p.totalSupport / 10000).toLocaleString()}만
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
            <span className="font-bold text-[#374151] dark:text-slate-300 break-keep">
              선택 구간:{' '}
              <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                {tierTable.plan.name}
              </strong>{' '}
              (1개당 월 {tierTable.unitMonthlySupport.toLocaleString()}원 {supportNoun} / 월{' '}
              {tierTable.plan.monthlyDeposit1to90.toLocaleString()}원 납부)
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

        {/* 중앙 스크롤 테이블: 1개 ~ 12개 월 지원금(총지원금) / 월 납부액(총 납부액) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-5 py-3 space-y-2">
          <div className="rounded-xl border border-[#CBD5E1] dark:border-slate-700 overflow-hidden">
            <div className="grid grid-cols-[52px_1fr_1fr_58px] sm:grid-cols-[68px_1fr_1fr_76px] items-center bg-[#111827] dark:bg-slate-800 text-white px-2.5 sm:px-3.5 py-2 text-[10.5px] sm:text-xs font-extrabold">
              <div>갯수</div>
              <div className="text-right pr-1.5 sm:pr-3">
                월 지원금 <span className="font-semibold text-blue-200">(총지원금)</span>
              </div>
              <div className="text-right pr-1.5 sm:pr-3">
                월 납부액 <span className="font-semibold text-slate-300">(총 납부액)</span>
              </div>
              <div className="text-center">선택</div>
            </div>

            <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 bg-white dark:bg-[#131C2E]">
              {tierTable.rows.map((row) => {
                const isCurrentRow = isSingleTierExactMatch(
                  selectedTier,
                  row.count
                );
                const isOverCap = row.count > maxSelectableCount;

                return (
                  <button
                    key={`${selectedTier}-${row.count}`}
                    type="button"
                    disabled={isOverCap}
                    onClick={() => handleChooseRow(selectedTier, row.count)}
                    className={`w-full grid grid-cols-[52px_1fr_1fr_58px] sm:grid-cols-[68px_1fr_1fr_76px] items-center px-2.5 sm:px-3.5 py-2.5 text-left transition ${
                      isOverCap
                        ? 'opacity-40 cursor-not-allowed bg-[#F9FAFB] dark:bg-slate-900/50'
                        : isCurrentRow
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/45 cursor-pointer'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 cursor-pointer'
                    }`}
                  >
                    {/* 1열: 1개 ~ 12개 */}
                    <div className="flex items-center gap-1">
                      <span
                        className={`inline-flex items-center justify-center min-w-[36px] sm:min-w-[44px] px-1.5 py-0.5 rounded-md text-[11px] sm:text-xs font-black font-mono tabular-nums ${
                          isCurrentRow
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#F3F4F6] dark:bg-slate-800 text-[#111827] dark:text-slate-100 border border-[#D1D5DB] dark:border-slate-700'
                        }`}
                      >
                        {row.count}개
                      </span>
                    </div>

                    {/* 2열: 월 지원금 (총지원금) */}
                    <div className="text-right pr-1.5 sm:pr-3 font-mono tabular-nums min-w-0">
                      <div className="text-xs sm:text-sm font-black text-[#1D4ED8] dark:text-blue-300 leading-tight whitespace-nowrap">
                        월 {row.monthlySupport.toLocaleString()}원
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-bold text-[#1E40AF] dark:text-blue-200/90 leading-tight whitespace-nowrap">
                        (총 {row.totalSupport.toLocaleString()}원)
                      </div>
                    </div>

                    {/* 3열: 월 납부액 (총 납부액) */}
                    <div className="text-right pr-1.5 sm:pr-3 font-mono tabular-nums min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-slate-100 leading-tight whitespace-nowrap">
                        월 {row.monthlyDeposit.toLocaleString()}원
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 leading-tight whitespace-nowrap">
                        (총 {row.totalDeposit.toLocaleString()}원)
                      </div>
                    </div>

                    {/* 4열: 선택 CTA */}
                    <div className="flex justify-center">
                      {isOverCap ? (
                        <span className="px-1.5 py-1 rounded bg-[#E5E7EB] dark:bg-slate-800 text-[#6B7280] text-[10px] font-bold whitespace-nowrap">
                          한도초과
                        </span>
                      ) : isCurrentRow ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-[#1D4ED8] text-white text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap">
                          <Check className="w-3 h-3 stroke-[3] shrink-0" />
                          <span>적용중</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center px-2 sm:px-2.5 py-1 rounded-md bg-[#111827] dark:bg-slate-700 hover:bg-[#1D4ED8] text-white text-[10.5px] sm:text-[11px] font-extrabold whitespace-nowrap transition">
                          선택
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {maxSelectableCount < MAX_FREED_ACCOUNTS && (
            <p className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 break-keep px-1">
              ※ 일반구매 Hi프리드 구좌와 합산하여 최대 {MAX_FREED_ACCOUNTS}개까지 선택 가능합니다 (현재 {brandTitle} 최대 {maxSelectableCount}개 선택 가능).
            </p>
          )}
        </div>

        {/* 하단 필수 고지: 90회 납입 · 30회 거치 · 120회 만기 시 100% 환급 */}
        <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] dark:bg-slate-800/95 border-t-2 border-[#111827] dark:border-blue-500 shrink-0 space-y-1.5">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-white break-keep leading-snug">
                90회 납입 · 30회 거치(월 0원) · 120회 만기 시 총 납부액 100% 전액 환급
              </div>
              <p className="text-[10.5px] sm:text-[11px] font-medium text-[#4B5563] dark:text-slate-300 break-keep leading-snug">
                1~90회 정기 납입 후 91~120회(30회)는 월 0원 거치하며, 120회 만기 시 라이프케어 미이용 해약 신청 시 납부원금 100% 전액 환급됩니다.
                {isCustomerViewer
                  ? ' (고객 뷰어에서 변경해 보셔도 새로고침하거나 초기 셋팅 복귀 시 원래 제안 조건으로 돌아옵니다)'
                  : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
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
  onSelectCounts?: (nextCounts: HiPlusCounts) => void;
  isLocked?: boolean;
  isCustomerViewer?: boolean;
  isModifiedFromOrigin?: boolean;
  onResetOrigin?: () => void;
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
  const effectiveMonths =
    variant === 'woongjin'
      ? 36
      : supportPeriodMonths === 36 ||
        supportPeriodMonths === 48 ||
        supportPeriodMonths === 60
      ? supportPeriodMonths
      : 60;

  let activeMonthlySupport = 0;
  let activeTotalSupport = 0;
  let activeMonthlyDeposit = 0;
  let activeTotalRefund = 0;
  const comboParts: string[] = [];

  plans.forEach((p) => {
    const cnt = safeCounts[p.id] || 0;
    if (cnt > 0) {
      const unitMonthly =
        variant === 'woongjin'
          ? p.monthlySupport36
          : getHiPlusUnitMonthlySupport(p, effectiveMonths);
      activeMonthlySupport += unitMonthly * cnt;
      activeTotalSupport += p.totalSupport * cnt;
      activeMonthlyDeposit += p.monthlyDeposit1to90 * cnt;
      activeTotalRefund += p.maturityRefund * cnt;
      comboParts.push(`${p.name} × ${cnt}개`);
    }
  });

  const comboText = comboParts.join(' + ');

  if (isLocked) {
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
            {totalAccounts > 0
              ? `${comboText} 확정 적용 (월 -${activeMonthlySupport.toLocaleString()}원 · 120회 만기 ${activeTotalRefund.toLocaleString()}원 환급)`
              : '상담 확정된 공식 견적입니다 (카드 사용금액 · 프리드 갯수 변경 잠금)'}
          </span>
        </div>
      </div>
    );
  }

  if (!onSelectCounts) return null;

  return (
    <>
      <div
        className={`no-print rounded-xl border-2 border-[#1D4ED8] dark:border-blue-500 bg-gradient-to-r from-[#EFF6FF] via-[#F8FAFC] to-white dark:from-blue-950/50 dark:via-[#131C2E] dark:to-[#131C2E] p-3 sm:p-3.5 shadow-xs ${className}`}
      >
        <div className="flex flex-col @min-[580px]:flex-row @min-[580px]:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#1D4ED8] text-white text-[10.5px] font-extrabold whitespace-nowrap">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>{brandTitle} 특별 프로모션</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-white dark:bg-slate-800 border border-[#BFDBFE] dark:border-blue-700 text-[#1D4ED8] dark:text-blue-300 text-[10.5px] font-extrabold font-mono tabular-nums whitespace-nowrap">
                72 · 90 · 108 (1~12개)
              </span>
              <span className="text-[10.5px] font-bold text-[#374151] dark:text-slate-300 break-keep">
                90회 납입 · 30회 거치 · 120회 만기 100% 환급
              </span>
            </div>

            {totalAccounts > 0 ? (
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-black text-[#111827] dark:text-white break-keep leading-snug">
                  현재 <span className="text-[#1D4ED8] dark:text-blue-300">{comboText}</span> 적용중 ·{' '}
                  <span className="font-mono tabular-nums text-[#1D4ED8] dark:text-blue-300">
                    월 -{activeMonthlySupport.toLocaleString()}원
                  </span>{' '}
                  <span className="font-mono tabular-nums text-xs font-extrabold">
                    (총 -{activeTotalSupport.toLocaleString()}원)
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
                  별도 납부 월 {activeMonthlyDeposit.toLocaleString()}원 × 90회 → 30회 거치 후 120회 만기 시{' '}
                  <strong className="font-extrabold text-[#111827] dark:text-white">
                    {activeTotalRefund.toLocaleString()}원 100% 환급
                  </strong>
                </div>
              </div>
            ) : (
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-black text-[#111827] dark:text-white break-keep leading-snug">
                  {variant === 'woongjin'
                    ? '36개월 카드 청구할인 받고 120회 만기 시 납부원금 100% 전액 환급!'
                    : '매월 구독료 지원금 받고 120회 만기 시 납부원금 100% 전액 환급!'}
                </div>
                <div className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 break-keep">
                  버튼을 눌러 <strong className="text-[#1D4ED8] dark:text-blue-300">72 · 90 · 108</strong> 구간별{' '}
                  <strong className="text-[#111827] dark:text-white">1개~12개 월 지원금·납부액</strong>을 비교하고 바로 적용해 보세요
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 self-stretch @min-[580px]:self-center">
            {isCustomerViewer && isModifiedFromOrigin && onResetOrigin && (
              <button
                type="button"
                onClick={onResetOrigin}
                className="min-h-[40px] px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] border border-[#CBD5E1] dark:border-slate-600 text-[#111827] dark:text-slate-200 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>초기 셋팅</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsPopupOpen(true)}
              data-testid={`open-preed-promo-${variant}`}
              className="flex-1 @min-[580px]:flex-initial min-h-[40px] px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap transition"
            >
              <span>
                {totalAccounts > 0
                  ? `${brandTitle} 혜택표 · 갯수 변경`
                  : `${brandTitle} 프로모션 혜택 보기`}
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>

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
      />
    </>
  );
};
