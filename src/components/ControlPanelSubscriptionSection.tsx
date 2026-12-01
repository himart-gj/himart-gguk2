import React, { useRef, useState } from 'react';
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
  embeddedSplitMode = false,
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
  const customCareInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const prevPreedSnapshotRef = useRef<
    Record<
      number,
      {
        hideSubPreed: boolean;
        hiPlusCounts: { hi72: number; hi90: number; hi108: number };
      }
    >
  >({});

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

  const handleApplyZeroFeeHiPlusPreset = () => {
    const targetMonthly = Math.max(0, Number(liveSubSummary?.totalBaseMonthly ?? totalBaseMonthly) || 0);
    if (targetMonthly <= 0 || maxSubAccountsAvailable <= 0) return;

    const u108 = getHiPlusUnitMonthlySupport(HI_PLUS_PLANS[2], representativePeriod);
    const u90 = getHiPlusUnitMonthlySupport(HI_PLUS_PLANS[1], representativePeriod);
    const u72 = getHiPlusUnitMonthlySupport(HI_PLUS_PLANS[0], representativePeriod);

    let best = { hi72: 0, hi90: 0, hi108: 0, diff: Number.POSITIVE_INFINITY, acc: 99 };
    for (let c108 = 0; c108 <= maxSubAccountsAvailable; c108++) {
      for (let c90 = 0; c90 <= maxSubAccountsAvailable - c108; c90++) {
        for (let c72 = 0; c72 <= maxSubAccountsAvailable - c108 - c90; c72++) {
          const acc = c108 + c90 + c72;
          if (acc === 0) continue;
          const sup = c108 * u108 + c90 * u90 + c72 * u72;
          const diff = Math.abs(targetMonthly - sup);
          if (diff < best.diff || (diff === best.diff && acc < best.acc)) {
            best = { hi72: c72, hi90: c90, hi108: c108, diff, acc };
          }
        }
      }
    }

    if (best.acc <= maxSubAccountsAvailable) {
      onChange((prev: any) => ({
        ...prev,
        hideSubPreed: false,
        hiPlusPayoutMethod: 'card_bank',
        countPreedTowardCardSpend: true,
        hiPlusCounts: { hi72: best.hi72, hi90: best.hi90, hi108: best.hi108 },
      }));
    }
  };

  if (!showSubscription) return null;

  const rawBaseSum = liveSubSummary.rawTotalBaseMonthly ?? totalBaseMonthly;
  void Wallet;
  void fixedPayoutSpec;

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

      {/* ==================== 상단 한눈에 보는 3단계 상담 설계 흐름 요약 바 ==================== */}
      {(() => {
        const topEffBase = liveSubSummary.totalBaseMonthly ?? totalBaseMonthly;
        const topPreedMonthly = !state.hideSubPreed ? hiPlusMonthly : 0;
        const topAfterPreed = getSubscriptionSurplusMeta(
          topEffBase - topPreedMonthly,
          'card_bank'
        );
        const topFinalMeta = getSubscriptionSurplusMeta(
          rawFinalMonthly,
          'card_bank'
        );
        return (
          <div className="w-full rounded-[18px] bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 p-3 sm:px-4 sm:py-3 shadow-2xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#111827] dark:text-slate-100">
                <span className="px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[11px] font-black">
                  구독 상담 순서
                </span>
                <span>프리드 기본 확정 → 제휴카드 보너스(덤)</span>
              </span>
              <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-400 font-mono tabular-nums">
                품목별 36·60개월 개별 설정 지원
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 px-2 py-2 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-[#4B5563] dark:text-slate-400 truncate">
                  ① 기본 구독료
                </div>
                <div className="text-[11.5px] @min-[420px]:text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                  월 {topEffBase.toLocaleString()}원
                </div>
              </div>
              <div className="rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/35 border border-[#93C5FD] dark:border-blue-700 px-2 py-2 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 truncate">
                  ② 프리드 확정
                </div>
                <div className="text-[11.5px] @min-[420px]:text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap mt-0.5">
                  {topAfterPreed.isSurplusZone
                    ? '월 0원'
                    : `월 ${topAfterPreed.displayNetMonthly.toLocaleString()}원`}
                </div>
              </div>
              <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/35 border border-[#99F6E4] dark:border-teal-700 px-2 py-2 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#0F766E] dark:text-teal-300 truncate">
                  ③ +카드 덤 최종
                </div>
                <div className="text-[11.5px] @min-[420px]:text-sm font-black text-[#0F766E] dark:text-teal-200 font-mono tabular-nums whitespace-nowrap mt-0.5">
                  {topFinalMeta.isSurplusZone
                    ? topFinalMeta.monthlySurplus > 0
                      ? `+${topFinalMeta.monthlySurplus.toLocaleString()}원`
                      : '월 0원'
                    : `월 ${rawFinalMonthly.toLocaleString()}원`}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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

          <div className="space-y-3.5">
            {state.items.map((item: any, index: number) => {
              const itemPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
                item.period,
                normalizeSubscriptionPeriod(state.subscriptionPeriod, 60)
              );

              const itemPrincipal = getSubscriptionItemPrincipal(item, itemPeriod);
              const hasInvalidNumericModel =
                Boolean((item.modelName || '').trim()) &&
                !getValidDisplayModelName(item.modelName, item.monthlyFee);
              const hasScannedAllCare = (item.warrantyType || '').includes(
                '가전수리올케어'
              );
              const currentCareText = item.careService ?? '';
              const isCustomCareMode =
                Boolean(customCareItemIds[item.id]) ||
                !SUB_CARE_OPTIONS.includes(currentCareText);

              return (
                <div
                  key={item.id}
                  className="bg-[#F8FAFC] dark:bg-slate-900/70 p-3.5 sm:p-4 rounded-2xl border border-[#D1D6DB] dark:border-slate-800 space-y-3"
                >
                  {/* Row 1: 번호 + 품목명 + 모델명/품번 + 삭제 (폴드 커버·분할화면에서도 모델명 전체 노출) */}
                  <div className="flex flex-col @min-[500px]:flex-row @min-[500px]:items-center gap-2">
                    <div className="flex items-center gap-2 @min-[500px]:w-[42%] shrink-0">
                      <span className="text-xs font-mono font-black text-[#1D4ED8] dark:text-blue-400 bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 rounded-lg px-2 py-1.5 shrink-0">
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
                        className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-base sm:text-sm font-extrabold placeholder:text-xs placeholder:font-medium placeholder:text-[#8B95A1] text-[#111827] dark:text-slate-100 focus:border-[#1D4ED8] focus:outline-none"
                      />
                      {state.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSubItem(item.id)}
                          className="@min-[500px]:hidden p-2 text-[#6B7280] hover:text-[#DC2626] rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer shrink-0"
                          aria-label={`품목 ${index + 1} 삭제`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-1 min-w-0">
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
                        placeholder="모델명·품번 (예: RF85DB9581APW)"
                        className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border text-base sm:text-sm font-mono font-semibold placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-[#8B95A1] text-[#111827] dark:text-slate-100 focus:outline-none ${
                          hasInvalidNumericModel
                            ? 'border-amber-400 dark:border-amber-500 focus:border-amber-500'
                            : 'border-[#D1D5DB] dark:border-slate-700 focus:border-[#1D4ED8]'
                        }`}
                      />
                      {state.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSubItem(item.id)}
                          className="hidden @min-[500px]:inline-flex p-2 text-[#6B7280] hover:text-[#DC2626] rounded-xl hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer shrink-0"
                          aria-label={`품목 ${index + 1} 삭제`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {hasInvalidNumericModel && (
                    <p className="text-[11.5px] font-bold text-amber-700 dark:text-amber-300">
                      ※ 숫자만 입력된 모델명은 고객 견적서 배지에 노출되지 않습니다. 월 요금은 아래 ‘기본 월 요금’ 칸에 입력해 주세요.
                    </p>
                  )}

                  {/* Row 2: 구독 개월수 대형 2분할 버튼 [3년(36개월) / 5년(60개월)] (기존 올케어 버튼 자리) */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300">
                        구독 약정 기간 선택
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {hasScannedAllCare && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-extrabold text-[11px]">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            가전수리올케어 스캔 반영됨
                          </span>
                        )}
                        {itemPrincipal > 0 && (
                          <span className="text-[#4E5968] dark:text-slate-300 font-semibold">
                            약정 원금{' '}
                            <strong className="text-[#191F28] dark:text-white font-mono tabular-nums font-black text-xs sm:text-sm">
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

                    <div className="grid grid-cols-2 gap-2.5 w-full">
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
                            className={`min-h-[48px] py-3 px-4 rounded-xl text-sm sm:text-base font-black flex items-center justify-center gap-2 border-2 transition cursor-pointer whitespace-nowrap schedule-tactile ${
                              active
                                ? 'bg-[#1B64DA] border-[#1B64DA] text-white shadow-[0_4px_12px_rgba(27,100,218,0.24)]'
                                : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-200 hover:border-[#1B64DA] hover:text-[#1B64DA]'
                            }`}
                          >
                            {active && <Check className="w-4 h-4 stroke-[3] shrink-0" />}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Row 3: 기본 월 구독료 대형 입력창 */}
                  <div className="relative flex items-center rounded-xl bg-white dark:bg-slate-800 border-2 border-[#93C5FD] dark:border-blue-500/50 focus-within:border-[#1B64DA] px-3.5 py-2 transition">
                    <span className="pr-3 text-xs sm:text-sm font-black text-[#1B64DA] dark:text-blue-300 whitespace-nowrap shrink-0">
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
                      className="w-full py-1 pr-7 pl-1 bg-transparent border-0 text-xl sm:text-2xl font-black font-mono tabular-nums text-[#191F28] dark:text-white text-right focus:outline-none"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm sm:text-base font-extrabold text-[#4E5968] dark:text-slate-300 pointer-events-none">
                      원
                    </span>
                  </div>

                  {/* Row 4: 구독 케어서비스 빠른 선택 + AI 사진 스캔 / 수기 직접 입력 칸 (상시 노출) */}
                  <div className="rounded-xl bg-white dark:bg-slate-800/90 border border-[#E5E8EB] dark:border-slate-700 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-extrabold text-[#4E5968] dark:text-slate-300">
                        구독 케어서비스 (AI 스캔 자동반영 · 수기 직접 입력)
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {[
                          { short: '방문케어', full: SUB_CARE_OPTIONS[0] },
                          { short: '셀프케어', full: SUB_CARE_OPTIONS[1] },
                          { short: '케어없음', full: SUB_CARE_OPTIONS[2] },
                        ].map((preset) => {
                          const isPresetActive =
                            !customCareItemIds[item.id] && currentCareText === preset.full;
                          return (
                            <button
                              key={preset.short}
                              type="button"
                              onClick={() => {
                                setCustomCareItemIds((prev) => ({
                                  ...prev,
                                  [item.id]: false,
                                }));
                                handleUpdateSubItem(item.id, {
                                  careService: preset.full,
                                  careType: preset.full,
                                });
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-extrabold border transition cursor-pointer ${
                                isPresetActive
                                  ? 'bg-[#EFF6FF] dark:bg-blue-500/25 border-[#1B64DA] dark:border-blue-400 text-[#1B64DA] dark:text-blue-300'
                                  : 'bg-[#F8FAFC] dark:bg-slate-900 border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 hover:border-[#1B64DA]'
                              }`}
                            >
                              {preset.short}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setCustomCareItemIds((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }));
                            const nextVal = SUB_CARE_OPTIONS.includes(currentCareText)
                              ? ''
                              : currentCareText;
                            handleUpdateSubItem(item.id, {
                              careService: nextVal,
                              careType: nextVal,
                            });
                            window.setTimeout(() => {
                              customCareInputRefs.current[item.id]?.focus();
                            }, 0);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-extrabold border transition cursor-pointer ${
                            isCustomCareMode
                              ? 'bg-[#191F28] dark:bg-blue-600 border-[#191F28] dark:border-blue-500 text-white'
                              : 'bg-[#F8FAFC] dark:bg-slate-900 border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 hover:border-[#191F28]'
                          }`}
                        >
                          직접 수기입력
                        </button>
                      </div>
                    </div>

                    <input
                      ref={(el) => {
                        customCareInputRefs.current[item.id] = el;
                      }}
                      type="text"
                      value={currentCareText}
                      onChange={(e) =>
                        handleUpdateSubItem(item.id, {
                          careService: e.target.value,
                          careType: e.target.value,
                        })
                      }
                      placeholder="AI 사진 스캔 내용 또는 상세 케어서비스 수기 입력 (예: 4개월 방문케어 + 필터교체)"
                      className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 focus:border-[#1B64DA] text-base sm:text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>


      {/* ==================== [분리 카드 2] STEP 2. Hi구독 플러스(프리드) 우선 설계 ==================== */}
      <section className="w-full bg-white dark:bg-[#131C2E] rounded-[20px] border-2 border-[#1D4ED8] dark:border-blue-500 shadow-[0_2px_12px_rgba(29,78,216,0.06)] dark:shadow-none overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-[#EFF6FF]/80 dark:bg-blue-950/35 border-b border-[#BFDBFE] dark:border-blue-800/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white whitespace-nowrap shrink-0">
              STEP 2 · 주력 혜택
            </span>
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#111827] dark:text-slate-100 tracking-tight flex items-center gap-1.5 break-keep">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
              <span>Hi구독 플러스(프리드) 구좌 설계</span>
            </h3>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {!state.hideSubPreed && (
              <span className="text-xs font-mono tabular-nums font-extrabold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-[#1D4ED8] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/40 whitespace-nowrap">
                {state.quoteMode === 'hybrid'
                  ? `합산 ${generalHiPreedSummary.totalAccounts + hiSummary.totalAccounts}/${MAX_FREED_ACCOUNTS}구좌`
                  : `${hiSummary.totalAccounts}/${MAX_FREED_ACCOUNTS}구좌`}
              </span>
            )}
            {!state.hideSubPreed && hiSummary.totalAccounts > 0 && (
              <button
                type="button"
                onClick={handleResetHiPlus}
                className="text-xs font-bold text-[#4B5563] hover:text-[#111827] dark:text-slate-300 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 cursor-pointer"
              >
                초기화
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleHideSubPreed}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                state.hideSubPreed
                  ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                  : 'bg-white dark:bg-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#374151] dark:text-slate-300 border-[#D1D5DB] dark:border-slate-700'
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
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#D1D5DB] dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#374151] dark:text-slate-300">
              <span>구독프리드 영역이 제안서 및 고객 공유 화면에서 비노출 처리됩니다.</span>
              <button
                type="button"
                onClick={handleToggleHideSubPreed}
                className="px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-blue-600 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                다시 표시
              </button>
            </div>
          ) : (
            <>
              {/* 원클릭 구좌 자동 조립 바 */}
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E7EB] dark:border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#374151] dark:text-slate-300">
                  빠른 구좌 자동 조립
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleApplyZeroFeeHiPlusPreset}
                    disabled={(liveSubSummary?.totalBaseMonthly ?? totalBaseMonthly) <= 0 || maxSubAccountsAvailable <= 0}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>원구독료 0원 맞춤 배정</span>
                  </button>

                  {autoSpendHiPlusPreset && liveSubSummary?.currentCardTier && (
                    <button
                      type="button"
                      onClick={handleApplyAutoSpendHiPlusPreset}
                      title={
                        isAutoSpendPresetApplied
                          ? '다시 누르면 이전 구좌 선택으로 되돌아갑니다'
                          : '클릭 시 제휴카드 전월실적을 자동 충족하는 구좌가 선택됩니다'
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold border transition cursor-pointer ${
                        isAutoSpendPresetApplied
                          ? 'bg-[#0F766E] hover:bg-[#115E59] text-white border-[#0F766E]'
                          : 'bg-white dark:bg-slate-800 hover:bg-[#EFF6FF] text-[#111827] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isAutoSpendPresetApplied
                          ? '실적 자동충족 해제'
                          : `카드실적 ${Math.round(liveSubSummary.currentCardTier.minSpendAmount / 10000)}만 맞춤`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* 구좌 선택 카드 (각 구좌별 지원금 + 월 정액 납입금 동시 표기) */}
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
                      className={`p-3.5 rounded-2xl border-2 flex flex-col @sm:flex-row @lg:flex-col items-stretch @sm:items-center @lg:items-stretch justify-between gap-3 transition ${
                        active
                          ? 'bg-[#EFF6FF]/80 dark:bg-blue-500/15 border-[#1D4ED8] dark:border-blue-400 shadow-2xs'
                          : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E7EB] dark:border-slate-800'
                      }`}
                    >
                      <div className="text-left space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-[#111827] dark:text-white break-keep">
                            {plan.buttonLabel}
                          </span>
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
                            총 {(plan.totalSupport / 10000).toLocaleString()}만 지원
                          </span>
                        </div>
                        <div className="text-base sm:text-lg font-black text-[#1D4ED8] dark:text-blue-400 font-mono tabular-nums">
                          가전 지원 월 -{monthlyUnitSupport.toLocaleString()}원
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums">
                          프리드 납입 월 {plan.monthlyDeposit1to90.toLocaleString()}원
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 rounded-xl p-1 border border-[#D1D5DB] dark:border-slate-700 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAdjustHiPlus(plan.id, -1)}
                          disabled={count === 0}
                          aria-label={`${plan.buttonLabel} 감소`}
                          className="w-9 h-9 rounded-lg hover:bg-[#F3F4F6] dark:hover:bg-slate-700 text-[#111827] dark:text-slate-100 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-mono tabular-nums font-black min-w-[2.6rem] text-center text-[#111827] dark:text-white">
                          {count}구좌
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustHiPlus(plan.id, 1)}
                          disabled={!canAdd}
                          aria-label={`${plan.buttonLabel} 추가`}
                          className="w-9 h-9 rounded-lg bg-[#111827] dark:bg-blue-600 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 프리드 단독 적용 시 1차 확정 체감가 + 납입/만기환급 요약 */}
              {hiSummary.totalAccounts > 0 && (() => {
                const effBase = liveSubSummary?.totalBaseMonthly ?? totalBaseMonthly;
                const afterPreed = effBase - hiSummary.monthlyHiPlusSupport;
                const preedSurplusMeta = getSubscriptionSurplusMeta(afterPreed, 'card_bank');
                return (
                  <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-800 bg-[#EFF6FF]/60 dark:bg-blue-950/25 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#BFDBFE]/80 dark:border-blue-800/70">
                      <div>
                        <span className="text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300 block">
                          1단계 확정 · 카드 조건 없이 구독프리드만 적용 시
                        </span>
                        <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 font-mono tabular-nums">
                          원 구독료 월 {effBase.toLocaleString()}원 − 프리드 지원 월 {hiSummary.monthlyHiPlusSupport.toLocaleString()}원
                        </span>
                      </div>
                      <div className="text-right ml-auto">
                        <span className="text-xl sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums">
                          {preedSurplusMeta.isSurplusZone
                            ? '월 0원'
                            : `월 ${preedSurplusMeta.displayNetMonthly.toLocaleString()}원`}
                        </span>
                        {preedSurplusMeta.monthlySurplus > 0 && (
                          <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-[#0F766E] text-white text-xs font-extrabold font-mono tabular-nums">
                            +월 {preedSurplusMeta.monthlySurplus.toLocaleString()}원 입금
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 @md:grid-cols-3 gap-2">
                      <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-3 py-2.5">
                        <span className="text-[11px] font-extrabold text-[#374151] dark:text-slate-300 block">
                          프리드 월 납입금 (1~90회)
                        </span>
                        <span className="text-base sm:text-lg font-black text-[#111827] dark:text-white font-mono tabular-nums mt-0.5 block">
                          월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
                        </span>
                        <span className="text-[10.5px] font-bold text-[#1D4ED8] dark:text-blue-300">
                          91~120회 월 0원 거치 · 카드실적 포함
                        </span>
                      </div>

                      <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#BFDBFE] dark:border-blue-800 px-3 py-2.5">
                        <span className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 block">
                          가전 구독 총 지원금 ({periodLabel})
                        </span>
                        <span className="text-base sm:text-lg font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums mt-0.5 block">
                          {hiSummary.totalHiPlusSupport.toLocaleString()}원
                        </span>
                        <span className="text-[10.5px] font-semibold text-[#4B5563] dark:text-slate-400">
                          매월 고객 통장으로 별도 현금 입금
                        </span>
                      </div>

                      <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/35 border border-[#99F6E4] dark:border-teal-700 px-3 py-2.5">
                        <span className="text-[11px] font-extrabold text-[#0F766E] dark:text-teal-300 block">
                          120개월 만기 100% 환급 원금
                        </span>
                        <span className="text-base sm:text-lg font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums mt-0.5 block">
                          {hiSummary.totalMaturityRefund.toLocaleString()}원
                        </span>
                        <span className="text-[10.5px] font-bold text-[#0F766E] dark:text-teal-400">
                          미이용 시 납입 원금 전액 환급
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </section>

      {/* ==================== [분리 카드 3] STEP 3. 제휴카드 보너스(덤) 추가 혜택 ==================== */}
      <section className="w-full bg-white dark:bg-[#131C2E] rounded-[20px] border border-[#D1D5DB] dark:border-slate-800 shadow-[0_2px_12px_rgba(17,24,39,0.04)] dark:shadow-none overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900/60 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#374151] dark:bg-slate-700 text-white whitespace-nowrap shrink-0">
              STEP 3 · 보너스 덤
            </span>
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#111827] dark:text-slate-100 tracking-tight flex items-center gap-1.5 break-keep">
              <CreditCard className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
              <span>구독 제휴카드 추가 혜택 · 캐시백</span>
            </h3>
          </div>
          {cardDiscount > 0 && currentCard && (
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1D4ED8] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 font-mono tabular-nums">
              {currentCard.shortName} 월 -{cardDiscount.toLocaleString()}원 추가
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
                      ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{card.shortName}</span>
                  {hasPrincipalTier && (
                    <span
                      className={`text-[11px] font-bold leading-tight mt-1 px-1.5 py-0.5 rounded ${
                        selected
                          ? 'bg-white/15 text-white'
                          : 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-300'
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
                  ? 'bg-[#4B5563] text-white border-[#4B5563]'
                  : 'bg-white dark:bg-slate-800 text-[#6B7280] dark:text-slate-400 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700'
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
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#1D4ED8] dark:border-blue-400 text-[#111827] dark:text-slate-100'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E7EB] dark:border-slate-700 text-[#374151] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#374151] dark:text-slate-300 break-keep">
                      전월 {tier.minSpendShort} 이상
                    </div>
                    <div className="text-sm sm:text-base font-black text-[#1D4ED8] dark:text-blue-400 font-mono tabular-nums whitespace-nowrap @sm:mt-0.5">
                      월 -{tier.monthlyDiscount.toLocaleString()}원
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 프리드 납입금 제휴카드 전월실적 자동 포함 브릿지 */}
          {!state.hideSubPreed && hiSummary.totalAccounts > 0 && currentCard && liveSubSummary.currentCardTier && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-[13px] font-bold leading-snug break-keep flex flex-wrap items-center justify-between gap-2 ${
                liveSubSummary.additionalCardSpendNeeded === 0
                  ? 'bg-[#F0FDFA] dark:bg-teal-950/45 border-[#99F6E4] dark:border-teal-700 text-[#0F766E] dark:text-teal-200'
                  : 'bg-[#EFF6FF]/70 dark:bg-slate-800 border-[#BFDBFE] dark:border-blue-500/40 text-[#1D4ED8] dark:text-blue-300'
              }`}
            >
              <span>
                프리드 납입금 카드실적 자동 포함{' '}
                <strong className="text-sm font-mono tabular-nums font-black text-[#111827] dark:text-white">
                  월 {liveSubSummary.recognizedPreedSpend.toLocaleString()}원
                </strong>
              </span>
              {liveSubSummary.additionalCardSpendNeeded === 0 ? (
                <strong className="text-xs sm:text-sm font-black text-[#0F766E] dark:text-teal-300">
                  추가 카드 사용액 0원 (프리드 납입금만으로 전월실적 충족)
                </strong>
              ) : (
                <span>
                  추가 필요 카드 사용액:{' '}
                  <strong className="text-sm font-mono tabular-nums font-black text-[#111827] dark:text-white">
                    월 {liveSubSummary.additionalCardSpendNeeded.toLocaleString()}원
                  </strong>
                </span>
              )}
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
                      ? 'bg-[#EFF6FF] dark:bg-blue-950/45 border-[#1D4ED8] dark:border-blue-400 text-[#111827] dark:text-slate-100 shadow-2xs'
                      : 'bg-white dark:bg-slate-800/90 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#111827] dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                        isLotte5pOn
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-[#F3F4F6] dark:bg-slate-700 text-[#374151] dark:text-slate-300 border border-[#D1D5DB] dark:border-slate-600'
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
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-300'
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
                  ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#BFDBFE] dark:border-blue-500/30 text-[#1D4ED8] dark:text-blue-300'
                  : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E7EB] dark:border-slate-700 text-[#374151] dark:text-slate-300'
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
                  <span className="text-[#1D4ED8] dark:text-blue-300 font-mono font-bold">
                    {(3000000 - totalPrincipal).toLocaleString()}원
                  </span>{' '}
                  부족)
                </span>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E7EB] dark:border-slate-800">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label className="text-xs font-extrabold text-[#374151] dark:text-slate-300 break-keep">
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
                    className="text-xs font-bold text-[#1D4ED8] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    자동 복원
                  </button>
                ) : (
                  <span className="text-[11.5px] font-medium text-[#6B7280] dark:text-slate-400">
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-base sm:text-sm font-black font-mono tabular-nums text-right text-[#1D4ED8] dark:text-blue-400 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E7EB] dark:border-slate-800">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label className="text-xs font-extrabold text-[#374151] dark:text-slate-300 break-keep">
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
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-blue-500/20 border border-[#D1D5DB] dark:border-slate-700 text-[11.5px] font-extrabold text-[#111827] dark:text-slate-100 cursor-pointer"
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
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[11.5px] font-medium text-[#6B7280] dark:text-slate-400 cursor-pointer"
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-base sm:text-sm font-black font-mono tabular-nums text-right text-[#1D4ED8] dark:text-blue-400 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== [분리 카드 4] 실시간 3단 월 체감가 결론 대시보드 (고시인성 단색 포인트) ==================== */}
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
        const afterPreedOnly = effectiveBaseMonthly - activePreedMonthly;
        const afterPreedMeta = getSubscriptionSurplusMeta(afterPreedOnly, 'card_bank');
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
          <section className="w-full rounded-[20px] bg-white dark:bg-[#131C2E] border-2 border-[#111827] dark:border-blue-500 shadow-[0_4px_18px_rgba(17,24,39,0.07)] overflow-hidden">
            {/* 상단 3단계 흐름 요약 (원구독료 -> 1순위 프리드 확정가 -> 프리드 납입/만기환급) */}
            <div className="p-4 sm:p-5 bg-[#F8FAFC] dark:bg-slate-900/70 border-b border-[#E5E7EB] dark:border-slate-800 grid grid-cols-1 @md:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-2.5">
                <div className="text-xs font-extrabold text-[#4B5563] dark:text-slate-300">
                  기준 · 기본 월 구독료
                </div>
                <div className="text-xl sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums mt-0.5">
                  월 {effectiveBaseMonthly.toLocaleString()}원
                </div>
                {liveSubSummary.subLotteBillingDiscount > 0 && (
                  <div className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 mt-0.5 font-mono tabular-nums">
                    5%할인 반영 (전표 월 {rawBaseSum.toLocaleString()}원)
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-800 border-2 border-[#111827] dark:border-slate-500 px-3.5 py-2.5">
                <div className="text-xs font-extrabold text-[#111827] dark:text-slate-200">
                  1단계 · 프리드 단독 체감가
                </div>
                <div className="text-xl sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums mt-0.5">
                  {afterPreedMeta.isSurplusZone
                    ? '월 0원'
                    : `월 ${afterPreedMeta.displayNetMonthly.toLocaleString()}원`}
                </div>
                <div className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 mt-0.5 font-mono tabular-nums break-keep">
                  {activePreedMonthly > 0
                    ? `프리드 -${activePreedMonthly.toLocaleString()}원 (실적 무관)`
                    : 'STEP 2에서 구좌 선택 가능'}
                </div>
              </div>

              <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/35 border border-[#99F6E4] dark:border-teal-700 px-3.5 py-2.5">
                <div className="text-xs font-extrabold text-[#0F766E] dark:text-teal-300">
                  프리드 별도 납입 (100% 환급)
                </div>
                <div className="text-xl sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums mt-0.5">
                  {!state.hideSubPreed && hiSummary.totalAccounts > 0
                    ? `월 ${hiSummary.totalMonthlyDeposit.toLocaleString()}원`
                    : '미선택 (0원)'}
                </div>
                <div className="text-[11px] font-bold text-[#0F766E] dark:text-teal-400 mt-0.5">
                  {!state.hideSubPreed && hiSummary.totalAccounts > 0
                    ? `만기 ${hiSummary.totalMaturityRefund.toLocaleString()}원 전액 환급`
                    : '90회 납입 · 30개월 0원 거치'}
                </div>
              </div>
            </div>

            {/* 메인 최종 월 체감가 (+ 카드 보너스 덤 반영) */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-300 text-xs font-extrabold">
                    <span>
                      2단계 · 카드 추가 혜택 반영 최종 체감 구독료 ({state.activeGeneralPlan}안 · {periodLabel})
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#374151] dark:text-slate-300 break-keep font-mono tabular-nums">
                    기본 월 {effectiveBaseMonthly.toLocaleString()}원 − 총 월 혜택 {totalMonthlySupportAndCard.toLocaleString()}원 (프리드 {activePreedMonthly.toLocaleString()}원 + 카드 {cardDiscount.toLocaleString()}원)
                  </div>
                </div>

                <div className="text-right ml-auto">
                  <div className="text-[clamp(2rem,7.2vw,2.85rem)] font-black tracking-tight text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums leading-none">
                    {liveSurplus.isSurplusZone
                      ? '월 0원'
                      : `월 ${rawFinalMonthly.toLocaleString()}원`}
                  </div>
                </div>
              </div>

              {oneTimeBenefitSum > 0 && (
                <div className="rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-400 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#1D4ED8] dark:text-blue-200">
                  <div className="font-bold break-keep">
                    {liveSubSummary.totalSubCashback > 0 &&
                    liveSubSummary.subLotteBillingDiscount > 0 ? (
                      <>
                        원구독료 5% 청구할인 · 일시 캐시백 총{' '}
                        <strong className="font-mono tabular-nums font-black">
                          -{oneTimeBenefitSum.toLocaleString()}원
                        </strong>{' '}
                        추가 절감
                      </>
                    ) : liveSubSummary.subLotteBillingDiscount > 0 ? (
                      <>
                        롯데카드 5% 청구할인{' '}
                        <strong className="font-mono tabular-nums font-black">
                          -{liveSubSummary.subLotteBillingDiscount.toLocaleString()}원
                        </strong>{' '}
                        (최대 5만원) 원구독료 반영
                      </>
                    ) : (
                      <>
                        1회 입금 캐시백 총{' '}
                        <strong className="font-mono tabular-nums font-black">
                          -{liveSubSummary.totalSubCashback.toLocaleString()}원
                        </strong>{' '}
                        추가 절감
                      </>
                    )}
                  </div>
                  <div className="font-black text-sm sm:text-base font-mono tabular-nums ml-auto text-[#1D4ED8] dark:text-blue-300">
                    {liveSurplus.isSurplusZone || liveSubSummary.finalTotalFee <= 0
                      ? `최종 ${periodLabel} 체감 0원`
                      : `최종 ${periodLabel} 체감 ${liveSubSummary.finalTotalFee.toLocaleString()}원`}
                  </div>
                </div>
              )}

              {bothSubPlansHavePrice && (
                <div className="pt-2.5 border-t border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-mono tabular-nums font-bold text-[#374151] dark:text-slate-300 break-keep">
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
                    <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 font-mono tabular-nums font-extrabold text-[#1D4ED8] dark:text-blue-300 ml-auto">
                      {minSubEntry.planNum}안이 {maxSubEntry.planNum}안보다 월{' '}
                      {clearMonthlyGap.toLocaleString()}원 · {periodLabel} 총{' '}
                      {clearTotalGap.toLocaleString()}원 유리
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-slate-800 text-[#374151] dark:text-slate-300 font-bold ml-auto">
                      안별 체감 요금 동일
                    </span>
                  )}
                </div>
              )}
            </div>

            {liveSurplus.monthlySurplus > 0 || liveTermSurplus > 0 ? (
              <div className="px-4 sm:px-5 py-4 bg-[#0F766E] text-white border-t border-[#115E59] flex flex-wrap items-center justify-between gap-2.5">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white break-keep">
                      구독료 전액 상쇄 후 매월 고객 통장 순입금분
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white/20 text-white text-[11px] sm:text-xs font-extrabold">
                      {periodLabel} 총 체감 0원
                    </span>
                  </div>
                  {liveTermSurplus > 0 && (
                    <div className="text-xs sm:text-sm font-bold text-teal-100 font-mono tabular-nums break-keep">
                      {periodLabel} 약정 기간 총 +{liveTermSurplus.toLocaleString()}원 통장 초과 입금
                    </div>
                  )}
                </div>
                <div className="text-[clamp(1.75rem,7vw,2.55rem)] font-black font-mono tabular-nums text-white ml-auto leading-none tracking-tight">
                  {liveSurplus.monthlySurplus > 0
                    ? `+ 매월 ${liveSurplus.monthlySurplus.toLocaleString()}원`
                    : `+ 총 ${liveTermSurplus.toLocaleString()}원`}
                </div>
              </div>
            ) : totalBaseMonthly > 0 ? (
              <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900/70 border-t border-[#E5E7EB] dark:border-slate-800 ledger-row items-center text-xs sm:text-sm">
                <span className="ledger-row-label font-extrabold text-[#374151] dark:text-slate-300">
                  {periodLabel} 약정 총 체감 합계 (원금 {totalPrincipal.toLocaleString()}원)
                </span>
                <span className="ledger-row-value text-lg sm:text-2xl font-mono tabular-nums font-black text-[#111827] dark:text-white">
                  {liveSurplus.isSurplusZone || liveSubSummary.finalTotalFee <= 0
                    ? '총 0원'
                    : `총 ${liveSubSummary.finalTotalFee.toLocaleString()}원`}
                </span>
              </div>
            ) : null}
          </section>
        );
      })()}

      {!embeddedSplitMode && state.quoteMode === 'subscription' && (
        <button
          type="button"
          onClick={onShowProposal}
          className="w-full min-h-[46px] py-3.5 px-6 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition cursor-pointer schedule-tactile shadow-[0_4px_14px_rgba(29,78,216,0.22)]"
        >
          <span>스토리 제안서 완성 · 고객 공유하기</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
