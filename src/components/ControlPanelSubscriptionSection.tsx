import React, { useEffect, useRef, useState } from 'react';
import {
  AFFILIATE_CARDS,
  applyAllGeneralPlansPatch,
  getHiPlusUnitMonthlySupport,
  getSubscriptionItemPrincipal,
  getSubscriptionSurplusMeta,
  getValidDisplayModelName,
  HI_PLUS_PAYOUT_OPTIONS,
  HI_PLUS_PLANS,
  isSubTierCashbackEligibleCard,
  MAX_FREED_ACCOUNTS,
  normalizeSubscriptionPeriod,
  recommendCardSpendHiPlusCounts,
  SUB_CARE_OPTIONS,
  SubscriptionPeriod,
} from '../types/proposal';
import { inferCategoryFromModelCode } from '../utils/aiImageParser';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { FormattedMoneyInput } from './FormattedMoneyInput';

const SUB_CATEGORY_PRESETS = [
  '정수기',
  '공기청정기',
  '식기세척기',
  '워시타워',
  '냉장고',
  '김치냉장고',
  '에어컨',
  '로봇청소기',
  '의류관리기',
];

const formatPeriodYearMonth = (period: SubscriptionPeriod | number): string => {
  if (period === 36) return '3년(36개월)';
  if (period === 60) return '5년(60개월)';
  return `${period}개월`;
};

export const ControlPanelSubscriptionSection: React.FC<Record<string, any>> = ({
  bothSubPlansHavePrice,
  cardDiscount,
  currentCard,
  fileInputRef,
  generalHiPreedSummary,
  handleAddSubItem,
  handleAdjustHiPlus,
  handleCardSelect,
  handleFileChange,
  handleRemoveSubItem,
  handleResetHiPlus,
  handleResetSubItems,
  handleUpdateSubItem,
  hiPlusMonthly,
  hiSummary,
  isParsing,
  liveSubSummary,
  onChange,
  onShowProposal,
  parseError,
  periodLabel,
  plan1SubSummary,
  plan2SubSummary,
  rawFinalMonthly,
  representativePeriod,
  setLastFocusedSection,
  showSubscription,
  state,
  subScanNotice,
  totalBaseMonthly,
  totalPrincipal,
  validSubPlans,
}) => {
  const [customCareItemIds, setCustomCareItemIds] = useState<Record<string, boolean>>({});
  const [openCareDropdownId, setOpenCareDropdownId] = useState<string | null>(null);
  const customCareInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const careDropdownWrapRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevPreedSnapshotRef = useRef<
    Record<
      number,
      {
        hideSubPreed: boolean;
        hiPlusCounts: { hi72: number; hi90: number; hi108: number };
      }
    >
  >({});

  useEffect(() => {
    if (!openCareDropdownId) return;
    const handlePointerDown = (ev: MouseEvent | PointerEvent) => {
      const wrapEl = careDropdownWrapRefs.current[openCareDropdownId];
      if (wrapEl && ev.target instanceof Node && wrapEl.contains(ev.target)) {
        return;
      }
      setOpenCareDropdownId(null);
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpenCareDropdownId(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openCareDropdownId]);

  const handleToggleHideSubPreed = () => {
    onChange((prev: any) => {
      const nextHidden = !prev.hideSubPreed;
      return applyAllGeneralPlansPatch(prev, (plan) => ({
        ...plan,
        hideSubPreed: nextHidden,
      }));
    });
  };

  const fixedPayoutSpec = HI_PLUS_PAYOUT_OPTIONS[0];

  const handleQuickAddSubCategory = (categoryName: string) => {
    onChange((prev: any) => {
      const items = Array.isArray(prev.items) ? prev.items : [];
      const emptyIdx = items.findIndex(
        (it: any) =>
          (it.category || '').trim() === '' &&
          (!it.monthlyFee || Number(it.monthlyFee) === 0)
      );
      if (emptyIdx !== -1) {
        return {
          ...prev,
          items: items.map((it: any, idx: number) =>
            idx === emptyIdx ? { ...it, category: categoryName } : it
          ),
        };
      }
      const defaultPeriod = normalizeSubscriptionPeriod(
        prev.subscriptionPeriod,
        60
      );
      const defaultCare = prev.careService || SUB_CARE_OPTIONS[0];
      const defaultWarranty = 'AS연장보험';
      const newItem = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: categoryName,
        modelName: '',
        modelCode: '',
        monthlyFee: 0,
        period: defaultPeriod,
        careService: defaultCare,
        careType: defaultCare,
        warrantyType: defaultWarranty,
      };
      return {
        ...prev,
        items: [...items, newItem],
      };
    });
  };

  const maxSubAccountsAvailable =
    state.quoteMode === 'hybrid' && !state.hideHiPreed
      ? Math.max(0, MAX_FREED_ACCOUNTS - (generalHiPreedSummary?.totalAccounts || 0))
      : MAX_FREED_ACCOUNTS;

  const autoSpendHiPlusPreset =
    currentCard && liveSubSummary?.currentCardTier
      ? recommendCardSpendHiPlusCounts(
          liveSubSummary.currentCardTier.minSpendAmount,
          maxSubAccountsAvailable
        )
      : null;

  const isAutoSpendPresetApplied = Boolean(
    autoSpendHiPlusPreset &&
      !state.hideSubPreed &&
      (state.hiPlusCounts?.hi72 || 0) === autoSpendHiPlusPreset.hi72 &&
      (state.hiPlusCounts?.hi90 || 0) === autoSpendHiPlusPreset.hi90 &&
      (state.hiPlusCounts?.hi108 || 0) === autoSpendHiPlusPreset.hi108
  );

  const handleApplyAutoSpendHiPlusPreset = () => {
    if (!autoSpendHiPlusPreset) return;
    const planKey = Math.max(1, Number(state.activeGeneralPlan) || 1);

    if (isAutoSpendPresetApplied) {
      const saved = prevPreedSnapshotRef.current[planKey];
      delete prevPreedSnapshotRef.current[planKey];
      onChange((prev: any) => {
        if (saved) {
          return {
            ...prev,
            hideSubPreed: saved.hideSubPreed,
            hiPlusPayoutMethod: 'card_bank',
            countPreedTowardCardSpend: true,
            hiPlusCounts: { ...saved.hiPlusCounts },
          };
        }
        return {
          ...prev,
          hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
        };
      });
      return;
    }

    prevPreedSnapshotRef.current[planKey] = {
      hideSubPreed: Boolean(state.hideSubPreed),
      hiPlusCounts: {
        hi72: Number(state.hiPlusCounts?.hi72) || 0,
        hi90: Number(state.hiPlusCounts?.hi90) || 0,
        hi108: Number(state.hiPlusCounts?.hi108) || 0,
      },
    };

    onChange((prev: any) => ({
      ...prev,
      hideSubPreed: false,
      hiPlusPayoutMethod: 'card_bank',
      countPreedTowardCardSpend: true,
      hiPlusCounts: { ...autoSpendHiPlusPreset },
    }));
  };

  if (!showSubscription) return null;

  const rawBaseSum = liveSubSummary.rawTotalBaseMonthly ?? totalBaseMonthly;
  const displayPeriodHeader =
    !liveSubSummary.isMixedPeriod && (representativePeriod === 36 || representativePeriod === 60)
      ? formatPeriodYearMonth(representativePeriod)
      : periodLabel;

  return (
    <div
      onClick={() => setLastFocusedSection('subscription')}
      onMouseEnter={() => setLastFocusedSection('subscription')}
      className="@container w-full space-y-4"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* ==================== [분리 카드 1] STEP 1. 구독 품목 및 기본 월 요금 ==================== */}
      <section className="w-full bg-white dark:bg-[#131C2E] rounded-[20px] border border-[#E5E8EB] dark:border-slate-800 shadow-[0_2px_12px_rgba(25,31,40,0.04)] dark:shadow-none overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900/60 border-b border-[#E5E8EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#1B64DA] text-white whitespace-nowrap shrink-0">
              STEP 1
            </span>
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight">
              구독 품목 및 기본 월 요금 ({state.activeGeneralPlan}안)
            </h3>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isParsing}
              title="구독 전산 캡처 이미지 AI 자동 판독 (Ctrl+V 지원)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] dark:hover:bg-blue-500/25 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 font-bold text-xs transition cursor-pointer disabled:opacity-50"
            >
              {isParsing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B64DA] dark:text-blue-300" />
                  <span>판독 중...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-300" />
                  <span>전산 사진 스캔</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleAddSubItem}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#191F28] dark:bg-slate-700 hover:bg-[#262F3D] dark:hover:bg-slate-600 text-white font-bold text-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> 품목 추가
            </button>
            <button
              type="button"
              onClick={handleResetSubItems}
              title="구독 품목 초기화"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#8B95A1] dark:text-slate-400 border border-[#E5E8EB] dark:border-slate-700 font-bold text-xs transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> 초기화
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {/* 빠른 구독 품목 프리셋 칩 */}
          <div className="flex flex-wrap gap-1.5">
            {SUB_CATEGORY_PRESETS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleQuickAddSubCategory(cat)}
                className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-blue-500/15 text-[#4E5968] dark:text-slate-300 hover:text-[#1B64DA] dark:hover:text-blue-300 font-bold text-xs border border-[#E5E8EB] dark:border-slate-700 hover:border-[#BFDBFE] transition cursor-pointer"
              >
                +{cat}
              </button>
            ))}
          </div>

          {subScanNotice && (
            <p className="text-xs font-semibold text-[#1B64DA] dark:text-blue-300 bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 rounded-xl py-2 px-3">
              {subScanNotice}
            </p>
          )}
          {parseError && (
            <p className="text-xs font-semibold text-[#E60012] dark:text-rose-300 bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] dark:border-rose-500/30 rounded-xl py-2 px-3">
              {parseError}
            </p>
          )}

          <div className="space-y-3">
            {state.items.map((item: any, index: number) => {
              const itemPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
                item.period,
                normalizeSubscriptionPeriod(state.subscriptionPeriod, 60)
              );

              const isCustomCare =
                Boolean(customCareItemIds[item.id]) ||
                !SUB_CARE_OPTIONS.includes(item.careService);
              const itemPrincipal = getSubscriptionItemPrincipal(item, itemPeriod);
              const hasInvalidNumericModel =
                Boolean((item.modelName || '').trim()) &&
                !getValidDisplayModelName(item.modelName, item.monthlyFee);
              const hasScannedAllCare = (item.warrantyType || '').includes(
                '가전수리올케어'
              );

              return (
                <div
                  key={item.id}
                  className="bg-[#F8FAFC] dark:bg-slate-900/70 p-3.5 sm:p-4 rounded-2xl border border-[#E5E8EB] dark:border-slate-800 space-y-2.5"
                >
                  {/* Row 1: Index + Category + Full Model Code + Delete */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-extrabold text-[#1B64DA] dark:text-blue-400 bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 rounded-md px-1.5 py-0.5 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <input
                      type="text"
                      value={item.category}
                      onChange={(e) =>
                        handleUpdateSubItem(item.id, {
                          category: e.target.value,
                        })
                      }
                      placeholder={`품목명 ${index + 1}`}
                      className="w-[38%] sm:w-[35%] px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-sm font-extrabold text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.modelName}
                      onChange={(e) => {
                        const nextModel = e.target.value;
                        const inferred =
                          !(item.category || '').trim() &&
                          nextModel.trim().length >= 3
                            ? inferCategoryFromModelCode(nextModel)
                            : '';
                        handleUpdateSubItem(item.id, {
                          modelName: nextModel,
                          modelCode: nextModel,
                          ...(inferred && inferred !== '가전품목'
                            ? { category: inferred }
                            : {}),
                        });
                      }}
                      placeholder="모델명/품번 (예: RF85DB9581APW)"
                      className={`flex-1 min-w-0 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border text-base sm:text-sm font-mono font-semibold text-[#191F28] dark:text-slate-100 focus:outline-none ${
                        hasInvalidNumericModel
                          ? 'border-amber-400 dark:border-amber-500 focus:border-amber-500'
                          : 'border-[#E5E8EB] dark:border-slate-700 focus:border-[#1B64DA]'
                      }`}
                    />
                    {state.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSubItem(item.id)}
                        className="p-2 text-[#8B95A1] hover:text-[#E60012] rounded-xl hover:bg-[#FFF1F2] dark:hover:bg-rose-500/15 transition cursor-pointer shrink-0"
                        aria-label={`품목 ${index + 1} 삭제`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {hasInvalidNumericModel && (
                    <p className="text-[11.5px] font-bold text-amber-700 dark:text-amber-300">
                      ※ 숫자만 입력된 모델명은 고객 견적서 배지에 노출되지 않습니다. 월 요금은 아래 ‘기본 월 요금’ 칸에 입력해 주세요.
                    </p>
                  )}

                  {/* Row 2: Care Service Dropdown + Large Prominent Base Monthly Fee Input */}
                  <div className="grid grid-cols-1 @md:grid-cols-12 gap-2.5 items-stretch">
                    <div
                      ref={(el) => {
                        careDropdownWrapRefs.current[item.id] = el;
                      }}
                      className="@md:col-span-5 relative flex"
                    >
                      <button
                        type="button"
                        aria-label={`품목 ${index + 1} 케어서비스 선택`}
                        aria-expanded={openCareDropdownId === item.id}
                        onClick={() =>
                          setOpenCareDropdownId((prev) =>
                            prev === item.id ? null : item.id
                          )
                        }
                        className={`w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border text-left text-base sm:text-xs font-bold text-[#191F28] dark:text-slate-100 flex items-center justify-between gap-1.5 transition cursor-pointer ${
                          openCareDropdownId === item.id
                            ? 'border-[#1B64DA] ring-2 ring-[#1B64DA]/15'
                            : 'border-[#E5E8EB] dark:border-slate-700 hover:border-[#CBD5E1]'
                        }`}
                      >
                        <span className="truncate">
                          {isCustomCare ? '직접 입력' : item.careService}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-[#4E5968] dark:text-slate-400 transition-transform duration-150 ${
                            openCareDropdownId === item.id
                              ? 'rotate-180 text-[#1B64DA] dark:text-blue-400'
                              : ''
                          }`}
                        />
                      </button>

                      {openCareDropdownId === item.id && (
                        <div className="absolute left-0 right-0 sm:min-w-[240px] top-[calc(100%+4px)] z-30 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 shadow-[0_10px_28px_rgba(15,23,42,0.14)] overflow-hidden divide-y divide-[#F2F4F6] dark:divide-slate-700/70">
                          {[...SUB_CARE_OPTIONS, 'custom'].map((opt) => {
                            const isOptCustom = opt === 'custom';
                            const isSelectedOpt = isOptCustom
                              ? isCustomCare
                              : !isCustomCare && item.careService === opt;
                            const labelText = isOptCustom ? '직접 입력' : opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setOpenCareDropdownId(null);
                                  if (isOptCustom) {
                                    setCustomCareItemIds((prev) => ({
                                      ...prev,
                                      [item.id]: true,
                                    }));
                                    const nextCustomValue = SUB_CARE_OPTIONS.includes(
                                      item.careService
                                    )
                                      ? ''
                                      : item.careService || '';
                                    handleUpdateSubItem(item.id, {
                                      careService: nextCustomValue,
                                      careType: nextCustomValue,
                                    });
                                    requestAnimationFrame(() => {
                                      customCareInputRefs.current[item.id]?.focus({
                                        preventScroll: true,
                                      });
                                    });
                                  } else {
                                    setCustomCareItemIds((prev) => ({
                                      ...prev,
                                      [item.id]: false,
                                    }));
                                    handleUpdateSubItem(item.id, {
                                      careService: opt,
                                      careType: opt,
                                    });
                                  }
                                }}
                                className={`w-full px-3 py-2.5 text-left text-sm sm:text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                                  isSelectedOpt
                                    ? 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300'
                                    : 'text-[#191F28] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-700/60'
                                }`}
                              >
                                <span className="break-keep">{labelText}</span>
                                {isSelectedOpt && (
                                  <Check className="w-3.5 h-3.5 shrink-0 text-[#1B64DA] dark:text-blue-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="@md:col-span-7 relative flex items-center rounded-xl bg-white dark:bg-slate-800 border-2 border-[#BFDBFE] dark:border-blue-500/40 focus-within:border-[#1B64DA] transition">
                      <span className="pl-3 pr-2 text-xs font-extrabold text-[#1B64DA] dark:text-blue-300 whitespace-nowrap shrink-0">
                        기본 월 요금
                      </span>
                      <FormattedMoneyInput
                        stepAmount={1000}
                        value={item.monthlyFee || ''}
                        onValueChange={(val) =>
                          handleUpdateSubItem(item.id, {
                            monthlyFee: val,
                          })
                        }
                        placeholder="0"
                        className="w-full py-2 pr-8 pl-1 bg-transparent border-0 text-lg sm:text-xl font-black font-mono tabular-nums text-[#191F28] dark:text-white text-right focus:outline-none"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-extrabold text-[#4E5968] dark:text-slate-300 pointer-events-none">
                        원
                      </span>
                    </div>
                  </div>

                  {isCustomCare && (
                    <div>
                      <input
                        ref={(el) => {
                          customCareInputRefs.current[item.id] = el;
                        }}
                        type="text"
                        value={item.careService || ''}
                        onChange={(e) =>
                          handleUpdateSubItem(item.id, {
                            careService: e.target.value,
                            careType: e.target.value,
                          })
                        }
                        placeholder="상세 케어서비스 직접 입력 (예: 6개월 방문케어 + 필터교체)"
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#1B64DA] dark:border-blue-400 text-base sm:text-xs font-medium text-[#191F28] dark:text-slate-100 focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Row 3: 구독 개월수 선택 버튼 [3년(36개월) / 5년(60개월)] (기존 가전올케어 수동 버튼 대체 자리) */}
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1 rounded-xl border border-[#D1D6DB] dark:border-slate-700">
                      {(
                        [
                          { period: 36 as SubscriptionPeriod, label: '3년(36개월)' },
                          { period: 60 as SubscriptionPeriod, label: '5년(60개월)' },
                        ] as const
                      ).map((opt) => {
                        const active = itemPeriod === opt.period;
                        return (
                          <button
                            key={opt.period}
                            type="button"
                            onClick={() =>
                              handleUpdateSubItem(item.id, {
                                period: opt.period,
                              })
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#1B64DA] text-white shadow-2xs'
                                : 'text-[#4E5968] dark:text-slate-300 hover:bg-[#F2F4F6] dark:hover:bg-slate-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 ml-auto text-xs">
                      {hasScannedAllCare && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-extrabold text-[11px]">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          올케어 스캔 반영됨
                        </span>
                      )}
                      {itemPrincipal > 0 && (
                        <span className="text-[#4E5968] dark:text-slate-300 font-semibold">
                          약정 원금{' '}
                          <strong className="text-[#191F28] dark:text-white font-mono tabular-nums font-extrabold text-[13px]">
                            {itemPrincipal.toLocaleString()}원
                          </strong>
                        </span>
                      )}
                      {item.cardName && (
                        <span className="text-[#1B64DA] dark:text-blue-300 font-extrabold">
                          인식 카드: {item.cardName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* STEP 1 하단 기본 월 구독료 합계 강조 바 */}
          <div className="rounded-2xl bg-[#EFF6FF]/85 dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800/70 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-[#191F28] dark:text-white">
                기본 월 구독료 합계 ({displayPeriodHeader})
              </div>
              <div className="text-[11.5px] font-semibold text-[#4E5968] dark:text-slate-300 break-keep">
                약정 원금{' '}
                <span className="font-mono tabular-nums font-bold text-[#191F28] dark:text-slate-100">
                  {totalPrincipal.toLocaleString()}원
                </span>{' '}
                · 5년 무상 A/S 기본 포함
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#191F28] dark:text-white font-mono tabular-nums whitespace-nowrap ml-auto">
              월 {rawBaseSum.toLocaleString()}원
            </div>
          </div>
        </div>
      </section>

      {/* ==================== [분리 카드 2] STEP 2. 구독 제휴카드 및 캐시백 ==================== */}
      <section className="w-full bg-white dark:bg-[#131C2E] rounded-[20px] border border-[#E5E8EB] dark:border-slate-800 shadow-[0_2px_12px_rgba(25,31,40,0.04)] dark:shadow-none overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900/60 border-b border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#191F28] dark:bg-blue-600 text-white whitespace-nowrap shrink-0">
              STEP 2
            </span>
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#1B64DA] dark:text-blue-400 shrink-0" />
              <span>구독 제휴카드 · 실적 구간 · 캐시백</span>
            </h3>
          </div>
          {cardDiscount > 0 && currentCard && (
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 font-mono tabular-nums">
              {currentCard.shortName} 월 -{cardDiscount.toLocaleString()}원
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-2 @lg:grid-cols-5 gap-2">
            {AFFILIATE_CARDS.map((card) => {
              const selected = state.selectedCardId === card.id;
              const hasPrincipalTier = isSubTierCashbackEligibleCard(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleCardSelect(card.id)}
                  className={`py-2.5 px-2.5 rounded-xl font-extrabold text-xs sm:text-[13px] break-keep leading-tight border transition cursor-pointer flex flex-col items-center justify-center ${
                    selected
                      ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-200 border-[#E5E8EB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{card.shortName}</span>
                  {hasPrincipalTier && (
                    <span
                      className={`text-[11px] font-bold leading-tight mt-1 px-1.5 py-0.5 rounded ${
                        selected
                          ? 'bg-white/15 text-white'
                          : 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300'
                      }`}
                    >
                      300만↑캐시백
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleCardSelect('none')}
              className={`col-span-2 @lg:col-span-1 py-2.5 px-2.5 rounded-xl font-bold text-xs sm:text-[13px] break-keep leading-tight border transition cursor-pointer ${
                state.selectedCardId === 'none'
                  ? 'bg-[#4E5968] text-white border-[#4E5968]'
                  : 'bg-white dark:bg-slate-800 text-[#8B95A1] dark:text-slate-400 border-[#E5E8EB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700'
              }`}
            >
              카드 미적용
            </button>
          </div>

          {currentCard && (
            <div className="grid grid-cols-1 @sm:grid-cols-3 gap-2">
              {currentCard.tiers.map((tier: any) => {
                const active = state.selectedCardTierId === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      onChange((prev: any) => ({
                        ...prev,
                        selectedCardTierId: tier.id,
                      }))
                    }
                    className={`py-2.5 px-3 rounded-xl border-2 flex @sm:block items-center justify-between text-left @sm:text-center transition cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#1B64DA] dark:border-blue-400 text-[#191F28] dark:text-slate-100'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300 break-keep">
                      전월 {tier.minSpendShort} 이상
                    </div>
                    <div className="text-sm sm:text-base font-black text-[#1B64DA] dark:text-blue-400 font-mono tabular-nums whitespace-nowrap @sm:mt-0.5">
                      월 -{tier.monthlyDiscount.toLocaleString()}원
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {state.selectedCardId === 'lotte' &&
            (() => {
              const isLotte5pOn = Boolean(state.subLotteBilling5p);
              const previewLotte5p = Math.min(Math.floor(totalPrincipal * 0.05), 50000);
              return (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev: any) => ({
                      ...prev,
                      subLotteBilling5p: !prev.subLotteBilling5p,
                    }))
                  }
                  className={`w-full rounded-xl px-3.5 py-3 border-2 flex flex-wrap items-center justify-between gap-2 text-left transition cursor-pointer schedule-tactile ${
                    isLotte5pOn
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-500 dark:border-emerald-400 text-[#191F28] dark:text-slate-100 shadow-2xs'
                      : 'bg-white dark:bg-slate-800/90 border-[#BFDBFE] dark:border-blue-500/40 hover:bg-[#EFF6FF]/60 dark:hover:bg-blue-500/15 text-[#191F28] dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        isLotte5pOn
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/40'
                      }`}
                    >
                      {isLotte5pOn ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        <CreditCard className="w-3 h-3" />
                      )}
                    </span>
                    <span className="text-xs sm:text-[13px] font-extrabold break-keep">
                      {isLotte5pOn
                        ? '롯데카드 5% 청구할인 적용됨 (원구독료 반영 · 최대 5만원)'
                        : '+ 롯데카드 5% 청구할인 적용하기 (최대 5만원)'}
                    </span>
                  </div>
                  <span
                    className={`font-mono tabular-nums whitespace-nowrap text-xs sm:text-sm font-black px-2.5 py-1 rounded-lg ml-auto ${
                      isLotte5pOn
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300'
                    }`}
                  >
                    {isLotte5pOn
                      ? totalPrincipal > 0
                        ? `-${previewLotte5p.toLocaleString()}원 · 원구독료 월 ${liveSubSummary.totalBaseMonthly.toLocaleString()}원`
                        : `-${previewLotte5p.toLocaleString()}원 청구할인`
                      : totalPrincipal > 0
                      ? `클릭 시 -${previewLotte5p.toLocaleString()}원`
                      : '원금 5% · 최대 5만원'}
                  </span>
                </button>
              );
            })()}

          {liveSubSummary.isTierCashbackCard && (
            <div
              className={`rounded-xl px-3.5 py-2.5 border text-xs font-semibold ${
                totalPrincipal >= 3000000
                  ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300'
                  : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
              }`}
            >
              {totalPrincipal >= 3000000 ? (
                <span>
                  ✓ <strong>{currentCard?.shortName}</strong> 구독원금{' '}
                  <strong className="font-mono">{totalPrincipal.toLocaleString()}원</strong> 충족 · 금액대별 캐시백{' '}
                  <strong className="font-mono font-extrabold">
                    -{liveSubSummary.autoSubTierCashback.toLocaleString()}원
                  </strong>{' '}
                  자동 반영됨
                </span>
              ) : (
                <span>
                  {currentCard?.shortName} 구독원금 300만원 이상 시 금액대별 캐시백 적용 (현재{' '}
                  <strong className="font-mono">{totalPrincipal.toLocaleString()}원</strong> ·{' '}
                  <span className="text-[#E60012] dark:text-rose-400 font-mono font-bold">
                    {(3000000 - totalPrincipal).toLocaleString()}원
                  </span>{' '}
                  부족)
                </span>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E8EB] dark:border-slate-800">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300 break-keep">
                  (-) 금액대별 캐시백 (300만↑)
                </label>
                {state.subAutoTierCashback === false ? (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev: any) => ({
                        ...prev,
                        subAutoTierCashback: true,
                        subManualTierCashback: 0,
                      }))
                    }
                    className="text-xs font-bold text-[#1B64DA] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    자동 복원
                  </button>
                ) : (
                  <span className="text-[11.5px] font-medium text-[#8B95A1] dark:text-slate-400">
                    {liveSubSummary.isTierCashbackCard ? '자동계산' : '삼성·신한 전용'}
                  </span>
                )}
              </div>
              <FormattedMoneyInput
                stepAmount={10000}
                value={liveSubSummary.subTierCashback || ''}
                onValueChange={(val, raw) => {
                  if (raw === '') {
                    onChange((prev: any) => ({
                      ...prev,
                      subAutoTierCashback: false,
                      subManualTierCashback: 0,
                    }));
                    return;
                  }
                  onChange((prev: any) => ({
                    ...prev,
                    subAutoTierCashback: false,
                    subManualTierCashback: val,
                  }));
                }}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-sm font-black font-mono tabular-nums text-right text-[#1B64DA] dark:text-blue-400 focus:border-[#1B64DA] focus:outline-none"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E8EB] dark:border-slate-800">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300 break-keep">
                  (-) 구독 추가 캐시백 (1회 입금)
                </label>
                <div className="flex items-center gap-1">
                  {[50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() =>
                        onChange((prev: any) => ({
                          ...prev,
                          subExtraCashback:
                            Math.max(0, Number(prev.subExtraCashback) || 0) + amt,
                        }))
                      }
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-blue-500/20 border border-[#E5E8EB] dark:border-slate-700 text-[11.5px] font-extrabold text-[#191F28] dark:text-slate-100 cursor-pointer"
                    >
                      +{amt / 10000}만
                    </button>
                  ))}
                  {(state.subExtraCashback || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev: any) => ({
                          ...prev,
                          subExtraCashback: 0,
                        }))
                      }
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-[11.5px] font-medium text-[#8B95A1] dark:text-slate-400 cursor-pointer"
                    >
                      초기화
                    </button>
                  )}
                </div>
              </div>
              <FormattedMoneyInput
                stepAmount={10000}
                value={state.subExtraCashback || ''}
                onValueChange={(val) =>
                  onChange((prev: any) => ({
                    ...prev,
                    subExtraCashback: val,
                  }))
                }
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-sm font-black font-mono tabular-nums text-right text-[#1B64DA] dark:text-blue-400 focus:border-[#1B64DA] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== [분리 카드 3] STEP 3. Hi구독 플러스(프리드) 결합 & 납입금 ==================== */}
      <section className="w-full bg-white dark:bg-[#131C2E] rounded-[20px] border border-[#E5E8EB] dark:border-slate-800 shadow-[0_2px_12px_rgba(25,31,40,0.04)] dark:shadow-none overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-emerald-50/70 dark:bg-emerald-950/25 border-b border-emerald-200/80 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-600 text-white whitespace-nowrap shrink-0">
              STEP 3
            </span>
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-emerald-400 shrink-0" />
              <span>Hi구독 플러스(프리드) 결합 · 납입금 안내</span>
            </h3>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {!state.hideSubPreed && (
              <span className="text-xs font-mono tabular-nums font-extrabold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/40 whitespace-nowrap">
                {state.quoteMode === 'hybrid'
                  ? `합산 ${generalHiPreedSummary.totalAccounts + hiSummary.totalAccounts}/${MAX_FREED_ACCOUNTS}구좌`
                  : `${hiSummary.totalAccounts}/${MAX_FREED_ACCOUNTS}구좌`}
              </span>
            )}
            {!state.hideSubPreed && hiSummary.totalAccounts > 0 && (
              <button
                type="button"
                onClick={handleResetHiPlus}
                className="text-xs font-bold text-[#8B95A1] hover:text-[#E60012] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 cursor-pointer"
              >
                초기화
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleHideSubPreed}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                state.hideSubPreed
                  ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                  : 'bg-white dark:bg-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
              }`}
            >
              {state.hideSubPreed ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>숨김중 (보이기)</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>프리드 숨기기</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {state.hideSubPreed ? (
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E8EB] dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-2 text-xs text-[#4E5968] dark:text-slate-300">
              <span>구독프리드 영역이 제안서 및 고객 공유 화면에서 비노출 처리됩니다.</span>
              <button
                type="button"
                onClick={handleToggleHideSubPreed}
                className="px-3 py-1.5 rounded-lg bg-[#191F28] dark:bg-blue-600 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                다시 표시
              </button>
            </div>
          ) : (
            <>
              {/* 구좌 선택 카드 (각 구좌별 지원금 + 월 납입금 동시 크게 표기) */}
              <div className="grid grid-cols-1 @lg:grid-cols-3 gap-2.5">
                {HI_PLUS_PLANS.map((plan) => {
                  const count = state.hiPlusCounts[plan.id] || 0;
                  const active = count > 0;
                  const canAdd =
                    hiSummary.totalAccounts +
                      (state.quoteMode === 'hybrid'
                        ? generalHiPreedSummary.totalAccounts
                        : 0) <
                    MAX_FREED_ACCOUNTS;
                  const monthlyUnitSupport = getHiPlusUnitMonthlySupport(
                    plan,
                    representativePeriod
                  );

                  return (
                    <div
                      key={plan.id}
                      className={`p-3.5 rounded-2xl border-2 flex flex-row @lg:flex-col items-center @lg:items-stretch justify-between gap-3 transition ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#1B64DA] dark:border-blue-400 shadow-2xs'
                          : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800'
                      }`}
                    >
                      <div className="text-left space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-[#191F28] dark:text-white break-keep">
                            {plan.buttonLabel}
                          </span>
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
                            총 {(plan.totalSupport / 10000).toLocaleString()}만 지원
                          </span>
                        </div>
                        <div className="text-sm sm:text-base font-black text-[#1B64DA] dark:text-blue-400 font-mono tabular-nums whitespace-nowrap">
                          지원 월 -{monthlyUnitSupport.toLocaleString()}원
                        </div>
                        <div className="text-xs sm:text-[13px] font-extrabold text-[#4E5968] dark:text-slate-200 font-mono tabular-nums whitespace-nowrap">
                          프리드 납입 월 {plan.monthlyDeposit1to90.toLocaleString()}원
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 rounded-xl p-1 border border-[#D1D6DB] dark:border-slate-700 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAdjustHiPlus(plan.id, -1)}
                          disabled={count === 0}
                          aria-label={`${plan.buttonLabel} 감소`}
                          className="w-9 h-9 rounded-lg hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#191F28] dark:text-slate-100 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-mono tabular-nums font-black min-w-[2.6rem] text-center text-[#191F28] dark:text-white">
                          {count}구좌
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustHiPlus(plan.id, 1)}
                          disabled={!canAdd}
                          aria-label={`${plan.buttonLabel} 추가`}
                          className="w-9 h-9 rounded-lg bg-[#191F28] dark:bg-blue-600 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 프리드 납입금 · 월 지원금 · 만기 환급금 대형 KPI 보드 */}
              {hiSummary.totalAccounts > 0 ? (
                <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/45 dark:bg-emerald-950/25 p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-[#191F28] dark:text-white flex items-center gap-1.5">
                      <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>선택된 프리드 납입금 · 지원금 · 만기 100% 환급 요약</span>
                    </span>
                    <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-700 px-2.5 py-0.5 rounded-full font-mono tabular-nums">
                      총 {hiSummary.totalAccounts}구좌 결합
                    </span>
                  </div>

                  <div className="grid grid-cols-1 @md:grid-cols-3 gap-2.5">
                    {/* 1. 프리드 월 납입금 대형 카드 */}
                    <div className="rounded-xl bg-white dark:bg-slate-900 border-2 border-[#191F28] dark:border-slate-500 px-3.5 py-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300">
                          프리드 월 납입금 (1~90회)
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-950/70 text-[#1B64DA] dark:text-blue-300 text-[10.5px] font-extrabold">
                          카드실적 포함
                        </span>
                      </div>
                      <div className="text-xl sm:text-2xl font-black text-[#191F28] dark:text-white font-mono tabular-nums whitespace-nowrap mt-1.5">
                        월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
                      </div>
                      <div className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400 mt-1">
                        91~120회차(30개월) 월 0원 거치
                      </div>
                    </div>

                    {/* 2. 매월 통장 입금 지원금 카드 */}
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#BFDBFE] dark:border-blue-700 px-3.5 py-3 flex flex-col justify-between">
                      <span className="text-xs font-extrabold text-[#1B64DA] dark:text-blue-300">
                        구독 월 현금지원 ({periodLabel})
                      </span>
                      <div className="text-xl sm:text-2xl font-black text-[#1B64DA] dark:text-blue-400 font-mono tabular-nums whitespace-nowrap mt-1.5">
                        월 -{hiSummary.monthlyHiPlusSupport.toLocaleString()}원
                      </div>
                      <div className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400 mt-1 font-mono tabular-nums">
                        약정 총 {hiSummary.totalHiPlusSupport.toLocaleString()}원 통장 입금
                      </div>
                    </div>

                    {/* 3. 120개월 만기 100% 환급 원금 카드 */}
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 px-3.5 py-3 flex flex-col justify-between">
                      <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        120개월 만기 100% 환급금
                      </span>
                      <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300 font-mono tabular-nums whitespace-nowrap mt-1.5">
                        {hiSummary.totalMaturityRefund.toLocaleString()}원
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                        미이용 시 납입 원금 전액 환급
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* 상조회비 납부·지원금 방식 (카드납 + 통장 입금 고정) & 카드 사용실적 자동 포함 안내 */}
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5E8EB] dark:border-slate-800 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                        상조회비 납부 · 지원금 방식
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#1B64DA] text-white text-xs font-extrabold">
                        <Check className="w-3 h-3 stroke-[3]" />
                        {fixedPayoutSpec.title}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#4E5968] dark:text-slate-300 leading-snug break-keep">
                      프리드 결합 시 상조회비는 제휴카드로 자동납부되어{' '}
                      <strong className="text-[#1B64DA] dark:text-blue-300 font-extrabold">
                        카드 전월 사용실적에 자동 포함
                      </strong>
                      되며, 월 지원금은 고객 계좌(통장)로 입금됩니다.
                    </p>
                  </div>

                  {autoSpendHiPlusPreset && liveSubSummary?.currentCardTier && (
                    <button
                      type="button"
                      onClick={handleApplyAutoSpendHiPlusPreset}
                      title={
                        isAutoSpendPresetApplied
                          ? '다시 누르면 이전 구좌 선택으로 되돌아갑니다'
                          : '클릭 시 카드 전월실적을 충족하는 추천 구좌가 자동 선택됩니다'
                      }
                      className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer shrink-0 whitespace-nowrap ${
                        isAutoSpendPresetApplied
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                          : 'bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] text-[#1B64DA] dark:text-blue-300 border-[#BFDBFE] dark:border-blue-500/40'
                      }`}
                    >
                      {isAutoSpendPresetApplied ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>실적 자동충족 적용됨 (해제)</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            실적 {Math.round(liveSubSummary.currentCardTier.minSpendAmount / 10000)}만 자동충족 추천
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {hiSummary.totalAccounts > 0 && currentCard && liveSubSummary.currentCardTier && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-[13px] font-bold leading-snug break-keep flex flex-wrap items-center justify-between gap-2 ${
                      liveSubSummary.additionalCardSpendNeeded === 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                        : 'bg-white dark:bg-slate-800 border-[#BFDBFE] dark:border-blue-500/40 text-[#1B64DA] dark:text-blue-300'
                    }`}
                  >
                    <span>
                      프리드 납입금 카드실적 자동 포함{' '}
                      <strong className="text-sm sm:text-base font-mono tabular-nums whitespace-nowrap font-black text-[#191F28] dark:text-white">
                        월 {liveSubSummary.recognizedPreedSpend.toLocaleString()}원
                      </strong>
                    </span>
                    {liveSubSummary.additionalCardSpendNeeded === 0 ? (
                      <strong className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                        추가 카드 사용액 0원 (납입금만으로 전월실적 충족!)
                      </strong>
                    ) : (
                      <span>
                        추가 필요 카드 사용액:{' '}
                        <strong className="text-sm sm:text-base font-mono tabular-nums whitespace-nowrap font-black text-[#E60012] dark:text-rose-300">
                          월 {liveSubSummary.additionalCardSpendNeeded.toLocaleString()}원
                        </strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* ==================== [분리 카드 4] 실시간 월 체감가 · 기본 월요금 · 초과 입금분 대형 결론 카드 ==================== */}
      {(() => {
        const liveSurplus = getSubscriptionSurplusMeta(
          rawFinalMonthly,
          'card_bank'
        );
        const liveTermSurplus =
          typeof liveSubSummary.totalTermSurplus === 'number'
            ? liveSubSummary.totalTermSurplus
            : liveSubSummary.finalTotalFee < 0
            ? Math.abs(liveSubSummary.finalTotalFee)
            : liveSurplus.monthlySurplus > 0
            ? liveSurplus.monthlySurplus * representativePeriod
            : 0;
        const oneTimeBenefitSum =
          liveSubSummary.totalSubCashback + liveSubSummary.subLotteBillingDiscount;
        const effectiveBaseMonthly =
          liveSubSummary.totalBaseMonthly ?? totalBaseMonthly;
        const activePreedMonthly = !state.hideSubPreed ? hiPlusMonthly : 0;
        const totalMonthlySupportAndCard = cardDiscount + activePreedMonthly;

        const compareList =
          Array.isArray(validSubPlans) && validSubPlans.length >= 2
            ? validSubPlans
            : [
                { planNum: 1, subSummary: plan1SubSummary },
                { planNum: 2, subSummary: plan2SubSummary },
              ];
        let minSubEntry = compareList[0];
        let maxSubEntry = compareList[0];
        for (const entry of compareList) {
          if (entry.subSummary.finalMonthlyFee < minSubEntry.subSummary.finalMonthlyFee) {
            minSubEntry = entry;
          }
          if (entry.subSummary.finalMonthlyFee > maxSubEntry.subSummary.finalMonthlyFee) {
            maxSubEntry = entry;
          }
        }
        const clearMonthlyGap = Math.abs(
          maxSubEntry.subSummary.finalMonthlyFee -
            minSubEntry.subSummary.finalMonthlyFee
        );
        const clearTotalGap = Math.abs(
          maxSubEntry.subSummary.finalTotalFee -
            minSubEntry.subSummary.finalTotalFee
        );

        return (
          <section className="w-full rounded-[20px] bg-white dark:bg-[#131C2E] border-2 border-[#E60012] dark:border-[#FF4D58] shadow-[0_6px_20px_rgba(230,0,18,0.08)] overflow-hidden">
            {/* 상단 3분할 핵심 월 금액 대시보드 (기본 월 구독료 / 월 할인·지원 합계 / 프리드 월 납입금) */}
            <div className="p-4 sm:p-5 bg-[#F8FAFC] dark:bg-slate-900/70 border-b border-[#E5E8EB] dark:border-slate-800 grid grid-cols-1 @md:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 px-3.5 py-2.5">
                <div className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300">
                  기본 월 구독료 합계
                </div>
                <div className="text-lg sm:text-xl font-black text-[#191F28] dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                  월 {effectiveBaseMonthly.toLocaleString()}원
                </div>
                {liveSubSummary.subLotteBillingDiscount > 0 && (
                  <div className="text-[11px] font-bold text-[#1B64DA] dark:text-blue-300 mt-0.5 font-mono tabular-nums">
                    5%할인 반영 (전표 월 {rawBaseSum.toLocaleString()}원)
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-800 border border-[#BFDBFE] dark:border-blue-800/70 px-3.5 py-2.5">
                <div className="text-xs font-extrabold text-[#1B64DA] dark:text-blue-300">
                  매월 지원 · 카드 할인 합계
                </div>
                <div className="text-lg sm:text-xl font-black text-[#1B64DA] dark:text-blue-400 font-mono tabular-nums whitespace-nowrap mt-0.5">
                  -월 {totalMonthlySupportAndCard.toLocaleString()}원
                </div>
                <div className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5 font-mono tabular-nums break-keep">
                  카드 -{cardDiscount.toLocaleString()}원
                  {activePreedMonthly > 0
                    ? ` · 프리드 -${activePreedMonthly.toLocaleString()}원`
                    : ''}
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800/70 px-3.5 py-2.5">
                <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  프리드 월 납입금 (별도 적립)
                </div>
                <div className="text-lg sm:text-xl font-black text-[#191F28] dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                  {!state.hideSubPreed && hiSummary.totalAccounts > 0
                    ? `월 ${hiSummary.totalMonthlyDeposit.toLocaleString()}원`
                    : '미선택 (0원)'}
                </div>
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {!state.hideSubPreed && hiSummary.totalAccounts > 0
                    ? `만기 ${hiSummary.totalMaturityRefund.toLocaleString()}원 100% 환급`
                    : 'STEP 3에서 구좌 추가 가능'}
                </div>
              </div>
            </div>

            {/* 메인 월 체감가 + 프리드 월 초과 입금분 대형 강조 영역 */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-xs font-extrabold">
                    <span>최종 월 체감 구독료 ({state.activeGeneralPlan}안 · {displayPeriodHeader})</span>
                  </div>
                  <div className="text-xs font-semibold text-[#4E5968] dark:text-slate-300 break-keep">
                    기본 월 {effectiveBaseMonthly.toLocaleString()}원 − 혜택 월{' '}
                    {totalMonthlySupportAndCard.toLocaleString()}원 반영
                  </div>
                </div>

                <div className="text-right ml-auto">
                  <div className="text-[clamp(2rem,7vw,2.75rem)] font-black tracking-tight text-[#E60012] dark:text-[#FF4D58] font-mono tabular-nums whitespace-nowrap leading-none">
                    {liveSurplus.isSurplusZone
                      ? '월 0원'
                      : `월 ${rawFinalMonthly.toLocaleString()}원`}
                  </div>
                </div>
              </div>

              {/* 프리드로 인한 월 초과 입금분 대형 배너 */}
              {liveSurplus.monthlySurplus > 0 && (
                <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-50">
                      프리드 지원금 월 초과 입금분 (고객 통장 입금)
                    </div>
                    {liveTermSurplus > 0 && (
                      <div className="text-xs font-bold text-emerald-100 font-mono tabular-nums">
                        약정 기간 누적 +{liveTermSurplus.toLocaleString()}원 초과 혜택 예상
                      </div>
                    )}
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums whitespace-nowrap ml-auto">
                    + 매월 {liveSurplus.monthlySurplus.toLocaleString()}원
                  </div>
                </div>
              )}

              {/* 1회성 혜택(롯데 5% 청구할인 + 300만↑ 구간 캐시백 + 추가 캐시백) */}
              {oneTimeBenefitSum > 0 ? (
                <div className="rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#1B64DA] dark:border-blue-400 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1B64DA] dark:text-blue-200">
                  <div className="font-bold break-keep">
                    {liveSubSummary.totalSubCashback > 0 &&
                    liveSubSummary.subLotteBillingDiscount > 0 ? (
                      <>
                        원구독료 5% 청구할인 · 일시 캐시백 총{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap font-black">
                          -{oneTimeBenefitSum.toLocaleString()}원
                        </strong>{' '}
                        실부담 절감 반영
                      </>
                    ) : liveSubSummary.subLotteBillingDiscount > 0 ? (
                      <>
                        롯데카드 5% 청구할인{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap font-black">
                          -{liveSubSummary.subLotteBillingDiscount.toLocaleString()}원
                        </strong>{' '}
                        (최대 5만원) 원구독료 반영
                      </>
                    ) : (
                      <>
                        1회 입금 캐시백 총{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap font-black">
                          -{liveSubSummary.totalSubCashback.toLocaleString()}원
                        </strong>{' '}
                        실부담 절감 반영
                      </>
                    )}
                  </div>
                  <div className="font-black text-sm sm:text-base font-mono tabular-nums whitespace-nowrap ml-auto text-[#1B64DA] dark:text-blue-300">
                    {liveSurplus.isSurplusZone || liveSubSummary.finalTotalFee <= 0
                      ? `최종 ${periodLabel} 체감 0원`
                      : `최종 ${periodLabel} 체감 ${liveSubSummary.finalTotalFee.toLocaleString()}원`}
                  </div>
                </div>
              ) : totalBaseMonthly > 0 ? (
                <div className="pt-2.5 border-t border-[#E5E8EB] dark:border-slate-800 ledger-row text-xs sm:text-sm">
                  <span className="ledger-row-label font-bold text-[#4E5968] dark:text-slate-300">
                    최종 {periodLabel} 체감 합계 (원금 {totalPrincipal.toLocaleString()}원)
                  </span>
                  <span className="ledger-row-value text-base sm:text-lg font-mono tabular-nums whitespace-nowrap font-black text-[#191F28] dark:text-white">
                    {liveSurplus.isSurplusZone || liveSubSummary.finalTotalFee <= 0
                      ? '0원'
                      : `${liveSubSummary.finalTotalFee.toLocaleString()}원`}
                  </span>
                </div>
              ) : null}

              {/* 다중 안(1안~N안) 구독 비교 요약 */}
              {bothSubPlansHavePrice && (
                <div className="pt-2.5 border-t border-[#E5E8EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono tabular-nums font-bold text-[#4E5968] dark:text-slate-300 break-keep">
                    {compareList
                      .map((p: any) => {
                        const pSurplus = getSubscriptionSurplusMeta(
                          p.subSummary.finalMonthlyFee,
                          'card_bank'
                        );
                        const mLabel = pSurplus.isSurplusZone
                          ? pSurplus.monthlySurplus > 0
                            ? `월 0원(+${pSurplus.monthlySurplus.toLocaleString()}원 초과입금)`
                            : '월 0원'
                          : `월 ${p.subSummary.finalMonthlyFee.toLocaleString()}원`;
                        return `[${p.planNum}안: ${mLabel}]`;
                      })
                      .join(' vs ')}
                  </div>
                  {clearMonthlyGap > 0 || clearTotalGap > 0 ? (
                    <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 font-mono tabular-nums font-extrabold text-[#1B64DA] dark:text-blue-300 whitespace-nowrap ml-auto">
                      {minSubEntry.planNum}안이 {maxSubEntry.planNum}안보다 월{' '}
                      {clearMonthlyGap.toLocaleString()}원 · {periodLabel} 총{' '}
                      {clearTotalGap.toLocaleString()}원 유리
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 font-bold whitespace-nowrap ml-auto">
                      안별 체감 요금 동일
                    </span>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {state.quoteMode === 'subscription' && (
        <button
          type="button"
          onClick={onShowProposal}
          className="w-full min-h-[46px] py-3.5 px-6 rounded-2xl bg-[#E60012] hover:bg-[#C8000F] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition cursor-pointer schedule-tactile shadow-[0_4px_14px_rgba(230,0,18,0.2)]"
        >
          <span>스토리 제안서 완성 · 고객 공유하기</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
