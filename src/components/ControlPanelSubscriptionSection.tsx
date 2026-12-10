import React, { useRef, useState } from 'react';
import {
  AFFILIATE_CARDS,
  getHiPlusUnitMonthlySupport,
  getSubCardBenefitLabel,
  getSubLotteBilling5pMeta,
  getSubscriptionItemPrincipal,
  getSubscriptionPeriodSummary,
  getSubscriptionSurplusMeta,
  getValidDisplayModelName,
  HI_PLUS_PLANS,
  isSubTierCashbackEligibleCard,
  MAX_FREED_ACCOUNTS,
  normalizeSubscriptionPeriod,
  recommendCardSpendHiPlusCounts,
  SUB_CARE_OPTIONS,
  SubscriptionPeriod,
  syncActivePlanIntoGeneralPlans,
} from '../types/proposal';
import { inferCategoryFromModelCode } from '../utils/aiImageParser';
import {
  Camera,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { FormattedMoneyInput } from './FormattedMoneyInput';
import {
  CardSpendProgressBarBox,
  SubscriptionFirstMonthBillingNotice,
  SubscriptionTermTotalsBox,
} from './ProposalComplianceBlocks';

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

export const dispatchPreviewShortcut = (
  action: 'proposal' | 'share' | 'guide-sub'
) => {
  try {
    sessionStorage.setItem('himart_pending_preview_action', action);
    window.dispatchEvent(
      new CustomEvent('himart:preview-action', { detail: { action } })
    );
  } catch {
    // ignore
  }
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
  embeddedSplitMode = false,
  onShowProposal,
  parseError,
  periodLabel,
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

  const effectiveHiPlusPeriod: SubscriptionPeriod =
    representativePeriod === 36
      ? 36
      : state.hiPlusSupportPeriod === 36
      ? 36
      : 60;

  const handleSelectHiPlusSupportPeriod = (targetPeriod: SubscriptionPeriod) => {
    onChange((prev: any) =>
      syncActivePlanIntoGeneralPlans({
        ...prev,
        hiPlusSupportPeriod: targetPeriod,
      })
    );
  };

  const handleToggleHideSubPreed = () => {
    onChange((prev: any) =>
      syncActivePlanIntoGeneralPlans({
        ...prev,
        hideSubPreed: !prev.hideSubPreed,
      })
    );
  };

  // 일괄 약정기간 변경 (품목별 개별 36/60 설정도 그대로 가능)
  const handleSetAllItemsPeriod = (targetPeriod: SubscriptionPeriod) => {
    onChange((prev: any) => {
      const nextItems = (Array.isArray(prev.items) ? prev.items : []).map((it: any) => ({
        ...it,
        period: targetPeriod,
      }));
      const repPeriod = getSubscriptionPeriodSummary(
        nextItems,
        targetPeriod
      ).representativePeriod;
      return {
        ...prev,
        items: nextItems,
        subscriptionPeriod: repPeriod,
      };
    });
  };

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
      const newItem = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: categoryName,
        modelName: '',
        modelCode: '',
        monthlyFee: 0,
        period: defaultPeriod,
        careService: defaultCare,
        careType: defaultCare,
        warrantyType: '5년 무상 A/S 기본 포함',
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
    if (!currentCard || !liveSubSummary?.currentCardTier) {
      const defaultLotte = AFFILIATE_CARDS[0];
      const defaultTier = defaultLotte.tiers[0];
      const rec = recommendCardSpendHiPlusCounts(
        defaultTier.minSpendAmount,
        maxSubAccountsAvailable
      );
      onChange((prev: any) => ({
        ...prev,
        selectedCardId: defaultLotte.id,
        selectedCardTierId: defaultTier.id,
        subLotteBilling5p: defaultLotte.id === 'lotte',
        hideSubPreed: false,
        hiPlusPayoutMethod: 'card_bank',
        countPreedTowardCardSpend: true,
        hiPlusCounts: { ...rec },
      }));
      return;
    }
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
    const targetMonthly = Math.max(
      0,
      Number(liveSubSummary?.totalBaseMonthly ?? totalBaseMonthly) || 0
    );
    if (targetMonthly <= 0 || maxSubAccountsAvailable <= 0) return;

    const u108 = getHiPlusUnitMonthlySupport(HI_PLUS_PLANS[2], effectiveHiPlusPeriod);
    const u90 = getHiPlusUnitMonthlySupport(HI_PLUS_PLANS[1], effectiveHiPlusPeriod);
    const u72 = getHiPlusUnitMonthlySupport(HI_PLUS_PLANS[0], effectiveHiPlusPeriod);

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

  const handleSetMax12Accounts = () => {
    if (maxSubAccountsAvailable <= 0) return;
    onChange((prev: any) => ({
      ...prev,
      hideSubPreed: false,
      hiPlusPayoutMethod: 'card_bank',
      countPreedTowardCardSpend: true,
      hiPlusCounts: { hi72: 0, hi90: 0, hi108: maxSubAccountsAvailable },
    }));
  };

  if (!showSubscription) return null;

  const rawBaseSum = liveSubSummary.rawTotalBaseMonthly ?? totalBaseMonthly;
  const effectiveBaseMonthly = liveSubSummary.totalBaseMonthly ?? totalBaseMonthly;
  const activePreedMonthly = !state.hideSubPreed ? hiPlusMonthly : 0;
  const afterPreedOnly = effectiveBaseMonthly - activePreedMonthly;
  const afterPreedMeta = getSubscriptionSurplusMeta(afterPreedOnly, 'card_bank');
  const liveSurplus = getSubscriptionSurplusMeta(rawFinalMonthly, 'card_bank');

  const allItems36 = state.items.every(
    (it: any) => normalizeSubscriptionPeriod(it.period, 60) === 36
  );
  const allItems60 = state.items.every(
    (it: any) => normalizeSubscriptionPeriod(it.period, 60) === 60
  );

  // 단독 구독 입력 화면(입력 집중 모드)일 때 미리보기 VIEW 1과 동일한 7:5 Sticky 2단 배치 사용
  const useTwoColStudio = state.quoteMode === 'subscription' && !embeddedSplitMode;

  const handleShortcutClick = (action: 'proposal' | 'share' | 'guide-sub') => {
    dispatchPreviewShortcut(action);
    onShowProposal();
  };

  return (
    <div
      onClick={() => setLastFocusedSection('subscription')}
      onMouseEnter={() => setLastFocusedSection('subscription')}
      className={`@container w-full ${
        useTwoColStudio
          ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
          : 'space-y-4'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* ==================== 좌측 입력 폼 (STEP 1 -> STEP 2 프리드 우선 -> STEP 3 카드 보너스) ==================== */}
      <div className={useTwoColStudio ? 'lg:col-span-7 space-y-4 min-w-0' : 'space-y-4 min-w-0'}>
        {/* STEP 1: 구독 가전 품목 및 기본 월 구독료 */}
        <section className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded bg-[#111827] text-white text-xs font-extrabold shrink-0">
                STEP 1
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-slate-100 break-keep">
                구독 가전 품목 및 기본 월 구독료
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[#4B5563] dark:text-slate-400">
                일괄 약정:
              </span>
              <button
                type="button"
                onClick={() => handleSetAllItemsPeriod(36)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                  allItems36
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700'
                }`}
              >
                36개월
              </button>
              <button
                type="button"
                onClick={() => handleSetAllItemsPeriod(60)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                  allItems60
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700'
                }`}
              >
                60개월
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isParsing}
                title="구독 전산 캡처 이미지 AI 자동 판독 (Ctrl+V 지원)"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] text-[#1D4ED8] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>판독중</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" />
                    <span>사진 스캔</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleAddSubItem}
                className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-bold cursor-pointer"
              >
                + 품목 추가
              </button>
              <button
                type="button"
                onClick={handleResetSubItems}
                title="구독 품목 초기화"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-xs font-semibold text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>초기화</span>
              </button>
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            {/* 빠른 구독 품목 프리셋 칩 */}
            <div className="flex flex-wrap gap-1.5 pb-0.5">
              {SUB_CATEGORY_PRESETS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleQuickAddSubCategory(cat)}
                  className="px-2 py-1 rounded-lg bg-[#F9FAFB] dark:bg-slate-800 hover:bg-[#EFF6FF] text-[#4B5563] dark:text-slate-300 hover:text-[#1D4ED8] font-bold text-xs border border-[#E5E7EB] dark:border-slate-700 transition cursor-pointer"
                >
                  +{cat}
                </button>
              ))}
            </div>

            {subScanNotice && (
              <p className="text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl py-2 px-3">
                {subScanNotice}
              </p>
            )}
            {parseError && (
              <p className="text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl py-2 px-3">
                {parseError}
              </p>
            )}

            {/* 컴팩트 품목 리스트 (품목별 36·60개월 개별 선택 + 모델명 무잘림 반응형) */}
            <div className="space-y-2.5">
              {state.items.map((item: any, index: number) => {
                const itemPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
                  item.period,
                  normalizeSubscriptionPeriod(state.subscriptionPeriod, 60)
                );
                const itemPrincipal = getSubscriptionItemPrincipal(item, itemPeriod);
                const hasInvalidNumericModel =
                  Boolean((item.modelName || '').trim()) &&
                  !getValidDisplayModelName(item.modelName, item.monthlyFee);
                const currentCareText = item.careService ?? '';
                const isCustomCareMode =
                  Boolean(customCareItemIds[item.id]) ||
                  (Boolean(currentCareText) && !SUB_CARE_OPTIONS.includes(currentCareText));

                return (
                  <div
                    key={item.id}
                    className="@container rounded-xl bg-[#F9FAFB] dark:bg-slate-900/70 border border-[#E5E7EB] dark:border-slate-800 p-3 space-y-2"
                  >
                    {/* 메인 입력 줄: 품목명 · 모델명 · 품목별 [36개월/60개월] · 월 구독료 · 삭제 */}
                    <div className="grid grid-cols-1 @min-[540px]:grid-cols-12 gap-2 items-center">
                      <div className="@min-[540px]:col-span-3 flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded bg-[#E5E7EB] dark:bg-slate-700 text-[#1F2937] dark:text-slate-100 text-xs font-extrabold flex items-center justify-center shrink-0 font-mono tabular-nums">
                          {index + 1}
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
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-base sm:text-xs font-bold text-[#111827] dark:text-slate-100 focus:border-[#1D4ED8] focus:outline-none"
                        />
                        {state.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSubItem(item.id)}
                            className="@min-[540px]:hidden px-2 py-1 rounded text-xs font-bold text-[#9CA3AF] hover:text-[#DC2626] shrink-0 cursor-pointer"
                          >
                            삭제
                          </button>
                        )}
                      </div>

                      <div className="@min-[540px]:col-span-3 min-w-0">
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
                          placeholder="모델명 (예: RF85DB9581APW)"
                          className={`w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border text-base sm:text-xs font-mono text-[#374151] dark:text-slate-200 focus:outline-none ${
                            hasInvalidNumericModel
                              ? 'border-amber-400 focus:border-amber-500'
                              : 'border-[#D1D5DB] dark:border-slate-700 focus:border-[#1D4ED8]'
                          }`}
                        />
                      </div>

                      {/* 품목별 36개월 / 60개월 개별 설정 */}
                      <div className="@min-[540px]:col-span-2 grid grid-cols-2 gap-1">
                        {([36, 60] as SubscriptionPeriod[]).map((p) => {
                          const active = itemPeriod === p;
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => handleUpdateSubItem(item.id, { period: p })}
                              className={`py-1.5 rounded-lg text-[11px] font-extrabold border cursor-pointer transition whitespace-nowrap ${
                                active
                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                  : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-300 border-[#D1D5DB] dark:border-slate-700'
                              }`}
                            >
                              {p}개월
                            </button>
                          );
                        })}
                      </div>

                      <div className="@min-[540px]:col-span-3 flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-semibold text-[#6B7280] shrink-0">
                          월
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
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-right text-base sm:text-xs font-extrabold text-[#111827] dark:text-white font-mono tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <span className="text-xs font-semibold text-[#4B5563] shrink-0">
                          원
                        </span>
                      </div>

                      <div className="hidden @min-[540px]:block @min-[540px]:col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveSubItem(item.id)}
                          disabled={state.items.length <= 1}
                          className="px-1.5 py-1 rounded text-xs font-bold text-[#9CA3AF] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                          title="삭제"
                        >
                          삭제
                        </button>
                      </div>
                    </div>

                    {hasInvalidNumericModel && (
                      <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        ※ 숫자만 입력된 모델명은 표시되지 않습니다. 월 구독료는 오른쪽 금액 칸에 입력해 주세요.
                      </p>
                    )}

                    {/* 하단 보조 줄: 케어서비스 선택 및 품목 원금 표시 */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#E5E7EB]/80 dark:border-slate-800 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-bold text-[#6B7280] mr-0.5">케어:</span>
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
                              className={`px-2 py-0.5 rounded-md font-bold border transition cursor-pointer ${
                                isPresetActive
                                  ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                                  : 'bg-white dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700 text-[#4B5563] dark:text-slate-300'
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
                              [item.id]: !prev[item.id],
                            }));
                            window.setTimeout(() => {
                              customCareInputRefs.current[item.id]?.focus();
                            }, 0);
                          }}
                          className={`px-2 py-0.5 rounded-md font-bold border transition cursor-pointer ${
                            isCustomCareMode
                              ? 'bg-[#111827] border-[#111827] text-white'
                              : 'bg-white dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700 text-[#4B5563] dark:text-slate-300'
                          }`}
                        >
                          직접입력
                        </button>
                      </div>

                      {itemPrincipal > 0 && (
                        <span className="text-[#6B7280] dark:text-slate-400 font-mono tabular-nums ml-auto">
                          원금 {itemPrincipal.toLocaleString()}원
                        </span>
                      )}
                    </div>

                    {isCustomCareMode && (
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
                        placeholder="상세 케어서비스 수기 입력 (예: 4개월 방문케어 + 필터교체)"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-base sm:text-xs font-semibold text-[#111827] dark:text-slate-100 focus:border-[#1D4ED8] focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* STEP 1 하단 기본 구독료 합계 바 (미리보기 VIEW 1 동일) */}
          <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-t border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-bold text-[#374151] dark:text-slate-200">
              가전 기본 월 구독료 합계 (
              <span className="font-mono tabular-nums">{state.items.length}</span>
              품목)
            </span>
            <div className="text-right ml-auto">
              <span className="text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
                월 {effectiveBaseMonthly.toLocaleString()}원
              </span>
              <span className="block text-xs text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                {(liveSubSummary.subInstantDiscount || 0) + liveSubSummary.subLotteBillingDiscount > 0
                  ? `약정 원금 ${totalPrincipal.toLocaleString()}원 (${[
                      (liveSubSummary.subInstantDiscount || 0) > 0
                        ? `추가 즉시할인 -${(liveSubSummary.subInstantDiscount || 0).toLocaleString()}원`
                        : '',
                      liveSubSummary.subLotteBillingDiscount > 0
                        ? `롯데 5% -${liveSubSummary.subLotteBillingDiscount.toLocaleString()}원`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')} 반영됨)`
                  : `약정 원금 합계 ${totalPrincipal.toLocaleString()}원`}
              </span>
            </div>
          </div>
        </section>

        {/* STEP 2: Hi구독플러스 (웅진프리드 상조결합) 우선 설계 */}
        <section className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-700 overflow-hidden">
          <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded bg-[#111827] text-white text-xs font-extrabold shrink-0">
                STEP 2 · 상조결합 지원
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-slate-100 break-keep">
                Hi구독플러스 (웅진프리드 상조·라이프케어 결합) 구좌 설계
              </h2>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {!state.hideSubPreed && (
                <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-[#93C5FD] text-[#1E40AF] dark:text-blue-300 text-xs font-extrabold font-mono tabular-nums">
                  {state.quoteMode === 'hybrid'
                    ? `합산 ${generalHiPreedSummary.totalAccounts + hiSummary.totalAccounts} / ${MAX_FREED_ACCOUNTS}구좌`
                    : `${hiSummary.totalAccounts} / ${MAX_FREED_ACCOUNTS}구좌`}
                </span>
              )}
              {!state.hideSubPreed && (
                <button
                  type="button"
                  onClick={handleResetHiPlus}
                  className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-xs font-semibold text-[#4B5563] hover:text-[#111827] cursor-pointer"
                >
                  0구좌 초기화
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleHideSubPreed}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border transition cursor-pointer ${
                  state.hideSubPreed
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white dark:bg-slate-800 text-[#4B5563] dark:text-slate-300 border-[#D1D5DB] dark:border-slate-700'
                }`}
              >
                {state.hideSubPreed ? (
                  <>
                    <EyeOff className="w-3 h-3" />
                    <span>숨김중 (보이기)</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3 h-3" />
                    <span>숨기기</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3.5">
            {state.hideSubPreed ? (
              <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-900/60 border border-[#D1D5DB] px-4 py-3 flex items-center justify-between gap-2 text-xs text-[#374151] dark:text-slate-300">
                <span>현재 안({state.activeGeneralPlan}안)에서 구독프리드 영역이 숨김 처리되어 있습니다.</span>
                <button
                  type="button"
                  onClick={handleToggleHideSubPreed}
                  className="px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  다시 표시
                </button>
              </div>
            ) : (
              <>
                {/* 60개월 구독 포함 시 프리드 지원금 수령 기간(36개월 / 60개월) 직원 전용 선택 바 */}
                {representativePeriod === 60 && (
                  <div className="bg-[#EFF6FF]/75 dark:bg-blue-950/35 rounded-xl p-3 border border-[#BFDBFE] dark:border-blue-800/80 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-extrabold text-[#111827] dark:text-white">
                        프리드 지원금 수령 기간 선택 (직원 설계 전용)
                      </div>
                      <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 break-keep">
                        {effectiveHiPlusPeriod === 36
                          ? '1~36개월에 지원금을 집중 수령하며, 37~60개월은 프리드 지원 종료 기준으로 월 체감가가 2구간 분리 산출됩니다.'
                          : '1~60개월 전체 구독 기간 동안 매월 균등하게 지원금을 수령합니다.'}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 w-full @min-[480px]:w-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectHiPlusSupportPeriod(36)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition whitespace-nowrap ${
                          effectiveHiPlusPeriod === 36
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                        }`}
                      >
                        36개월 수령
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectHiPlusSupportPeriod(60)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition whitespace-nowrap ${
                          effectiveHiPlusPeriod === 60
                            ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                            : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                        }`}
                      >
                        60개월 수령
                      </button>
                    </div>
                  </div>
                )}

                {/* 원클릭 구좌 자동 조립 바 (미리보기 VIEW 1 3버튼 동일) */}
                <div className="bg-[#F9FAFB] dark:bg-slate-900/60 rounded-xl p-3 border border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#374151] dark:text-slate-300">
                    원클릭 구좌 자동 조립:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={handleApplyZeroFeeHiPlusPreset}
                      disabled={effectiveBaseMonthly <= 0 || maxSubAccountsAvailable <= 0}
                      className="px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-extrabold cursor-pointer disabled:opacity-40"
                    >
                      원구독료 0원 맞춤 배정
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyAutoSpendHiPlusPreset}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
                        isAutoSpendPresetApplied
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] text-[#111827] dark:text-slate-100 border-[#D1D5DB] dark:border-slate-700'
                      }`}
                    >
                      카드 전월실적 자동충족 배정
                    </button>
                    <button
                      type="button"
                      onClick={handleSetMax12Accounts}
                      disabled={maxSubAccountsAvailable <= 0}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] text-[#111827] dark:text-slate-100 border border-[#D1D5DB] dark:border-slate-700 text-xs font-bold cursor-pointer disabled:opacity-40"
                    >
                      12구좌 풀한도 채우기
                    </button>
                  </div>
                </div>

                {/* 72 / 90 / 108 3종 카드 */}
                <div className="grid grid-cols-1 @min-[520px]:grid-cols-3 gap-2.5">
                  {HI_PLUS_PLANS.map((plan) => {
                    const count = state.hiPlusCounts[plan.id] || 0;
                    const active = count > 0;
                    const canAdd =
                      hiSummary.totalAccounts +
                        (state.quoteMode === 'hybrid'
                          ? generalHiPreedSummary.totalAccounts
                          : 0) <
                      MAX_FREED_ACCOUNTS;
                    const unitSup = getHiPlusUnitMonthlySupport(
                      plan,
                      effectiveHiPlusPeriod
                    );

                    return (
                      <div
                        key={plan.id}
                        className={`rounded-xl p-3.5 border-2 flex flex-col justify-between gap-3 transition ${
                          active
                            ? 'bg-white dark:bg-slate-800 border-[#111827] dark:border-blue-400'
                            : 'bg-[#F9FAFB] dark:bg-slate-900/60 border-[#E5E7EB] dark:border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <span className="text-sm font-black text-[#111827] dark:text-white">
                              {plan.buttonLabel}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[11px] font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums">
                              총 {plan.totalSupport / 10000}만 지원
                            </span>
                          </div>
                          <div className="text-base font-black text-[#111827] dark:text-white mt-1.5 font-mono tabular-nums">
                            지원 월 -{unitSup.toLocaleString()}원
                            <span className="ml-1 text-[11px] font-bold text-[#6B7280] dark:text-slate-400">
                              ({effectiveHiPlusPeriod}M)
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[#4B5563] dark:text-slate-300 mt-0.5 font-mono tabular-nums">
                            별도 상조납입 월 {plan.monthlyDeposit1to90.toLocaleString()}원
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg p-1 border border-[#D1D5DB] dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() => handleAdjustHiPlus(plan.id, -1)}
                            disabled={count === 0}
                            aria-label={`${plan.buttonLabel} 감소`}
                            className="w-8 h-8 rounded bg-[#F3F4F6] dark:bg-slate-700 hover:bg-[#E5E7EB] font-black text-sm text-[#111827] dark:text-white flex items-center justify-center disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums">
                            {count}구좌
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustHiPlus(plan.id, 1)}
                            disabled={!canAdd}
                            aria-label={`${plan.buttonLabel} 추가`}
                            className="w-8 h-8 rounded bg-[#111827] dark:bg-blue-600 hover:bg-[#1F2937] font-black text-sm text-white flex items-center justify-center disabled:opacity-30 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 프리드 단독 적용 시 1차 결론 바 */}
                {activePreedMonthly > 0 && (
                  <div className="rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-[#1E40AF] dark:text-blue-300">
                        {liveSubSummary.isPreed36On60Sub
                          ? '카드 조건 없이 확정되는 구간별 1차 체감가 (36개월 집중 수령)'
                          : '카드 조건 없이 확정되는 1차 기본 체감가'}
                      </div>
                      <div className="text-xs text-[#4B5563] dark:text-slate-300 mt-0.5 font-mono tabular-nums">
                        원 구독료 월 {effectiveBaseMonthly.toLocaleString()}원 - 프리드 지원 월 {activePreedMonthly.toLocaleString()}원
                        {liveSubSummary.isPreed36On60Sub ? ' (1~36개월 적용)' : ''}
                      </div>
                    </div>
                    <div className="text-right ml-auto">
                      {liveSubSummary.isPreed36On60Sub &&
                      Array.isArray(liveSubSummary.phaseSegments) &&
                      liveSubSummary.phaseSegments.length >= 2 ? (
                        <div className="text-sm sm:text-base font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                          1~36M{' '}
                          {liveSubSummary.phaseSegments[0].surplusAfterPreed > 0
                            ? `월 0원 (+${liveSubSummary.phaseSegments[0].surplusAfterPreed.toLocaleString()}원)`
                            : `월 ${liveSubSummary.phaseSegments[0].effectiveAfterPreed.toLocaleString()}원`}
                          {' · '}37~60M 월{' '}
                          {liveSubSummary.phaseSegments[1].effectiveAfterPreed.toLocaleString()}원
                        </div>
                      ) : (
                        <span className="text-xl font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                          {afterPreedMeta.isSurplusZone
                            ? afterPreedMeta.monthlySurplus > 0
                              ? `월 0원 (+월 ${afterPreedMeta.monthlySurplus.toLocaleString()}원 입금)`
                              : '월 0원'
                            : `월 ${afterPreedMeta.displayNetMonthly.toLocaleString()}원`}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* STEP 3: 제휴카드 추가 혜택 */}
        <section className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#374151] text-white text-xs font-extrabold shrink-0">
                STEP 3 · 제휴카드 혜택
              </span>
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-slate-100 break-keep">
                제휴카드 사용 시 월 혜택 (선택)
              </h2>
            </div>
            <span className="text-xs font-extrabold text-[#374151] dark:text-slate-300 font-mono tabular-nums">
              {currentCard && cardDiscount > 0
                ? `${currentCard.shortName} 월 -${cardDiscount.toLocaleString()}원 (${getSubCardBenefitLabel(currentCard)})`
                : '제휴카드 미적용'}
            </span>
          </div>

          <div className="p-4 space-y-3.5">
            {/* 카드사 선택 */}
            <div className="grid grid-cols-2 @min-[520px]:grid-cols-5 gap-2">
              {AFFILIATE_CARDS.map((card) => {
                const selected = state.selectedCardId === card.id;
                const hasPrincipalTier = isSubTierCashbackEligibleCard(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleCardSelect(card.id)}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                      selected
                        ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                        : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <div>{card.shortName}</div>
                    <div
                      className={`text-[10px] font-medium leading-tight mt-0.5 ${
                        selected ? 'text-gray-300' : 'text-[#6B7280]'
                      }`}
                    >
                      {getSubCardBenefitLabel(card)}
                      {hasPrincipalTier ? ' · 300만↑추가' : ''}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleCardSelect('none')}
                className={`col-span-2 @min-[520px]:col-span-1 py-2 px-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                  state.selectedCardId === 'none'
                    ? 'bg-[#374151] text-white border-[#374151]'
                    : 'bg-white dark:bg-slate-800 text-[#6B7280] border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                }`}
              >
                카드 미적용
              </button>
            </div>

            {/* 카드 실적 구간 */}
            {currentCard && (
              <div className="grid grid-cols-1 @min-[480px]:grid-cols-3 gap-2">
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
                      className={`py-2 px-3 rounded-xl border-2 text-left @min-[480px]:text-center cursor-pointer transition ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#1D4ED8] text-[#111827] dark:text-white'
                          : 'bg-[#F9FAFB] dark:bg-slate-900/60 border-[#E5E7EB] dark:border-slate-700 text-[#4B5563] dark:text-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="text-xs font-bold">
                        전월 {tier.minSpendShort} 이상
                      </div>
                      <div className="text-sm font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums mt-0.5">
                        월 -{tier.monthlyDiscount.toLocaleString()}원
                      </div>
                      <div className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400 mt-0.5">
                        {getSubCardBenefitLabel(currentCard)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 롯데 5% 청구할인 토글 */}
            {state.selectedCardId === 'lotte' &&
              (() => {
                const isLotte5pOn = Boolean(state.subLotteBilling5p);
                const lotteMeta = getSubLotteBilling5pMeta(
                  state.items,
                  representativePeriod,
                  'lotte',
                  true
                );
                const preview5p = lotteMeta.discountAmount;
                const basisSuffix = liveSubSummary.isMixedPeriod
                  ? ` · ${lotteMeta.targetPeriod}개월 기준`
                  : '';
                return (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev: any) => ({
                        ...prev,
                        subLotteBilling5p: !prev.subLotteBilling5p,
                      }))
                    }
                    className={`w-full rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-2 text-left text-xs font-bold cursor-pointer transition ${
                      isLotte5pOn
                        ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1E3A8A]'
                        : 'bg-[#F9FAFB] dark:bg-slate-800 border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 break-keep">
                      <CreditCard className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      <span>
                        {isLotte5pOn
                          ? `[적용됨] 롯데카드 5% 청구할인 (최대 5만원${basisSuffix})`
                          : `+ 롯데카드 5% 청구할인 적용하기 (최대 5만원${basisSuffix})`}
                      </span>
                    </span>
                    <span className="font-extrabold font-mono tabular-nums shrink-0">
                      -{preview5p.toLocaleString()}원
                    </span>
                  </button>
                );
              })()}

            {/* 프리드 납입금 카드실적 자동 포함 상태 표시 (시각 프로그레스 바) */}
            {currentCard && liveSubSummary.currentCardTier ? (
              <CardSpendProgressBarBox
                cardName={currentCard.shortName || currentCard.name}
                benefitLabel={getSubCardBenefitLabel(currentCard)}
                cardDiscount={cardDiscount}
                minSpendLabel={liveSubSummary.currentCardTier.minSpendLabel}
                targetMinSpend={liveSubSummary.targetCardMinSpend || 0}
                recognizedPreedSpend={liveSubSummary.recognizedPreedSpend || 0}
                hasSubPreedActive={!state.hideSubPreed && hiSummary.totalAccounts > 0}
                compact
              />
            ) : (
              <div className="rounded-xl px-3.5 py-2.5 border border-[#E5E7EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-800/60 text-[#4B5563] dark:text-slate-300 text-xs font-semibold leading-relaxed break-keep">
                제휴카드 미적용 상태입니다.{' '}
                {activePreedMonthly > 0
                  ? 'STEP 2 구독프리드 혜택만으로 조건 없는 기본 체감가가 설계됩니다.'
                  : '필요 시 제휴카드 또는 구독프리드 혜택을 선택해 보세요.'}
              </div>
            )}

            {/* 금액대별 캐시백(삼성·신한 선택 시에만 노출) + 추가 즉시할인 / 추가 일시 캐시백 */}
            <div className="space-y-2.5 pt-1">
              {isSubTierCashbackEligibleCard(state.selectedCardId) && (
                <div className="bg-[#EFF6FF]/60 dark:bg-blue-950/30 rounded-xl p-3 border border-[#BFDBFE] dark:border-blue-800/70">
                  <div className="flex items-center justify-between text-xs font-bold text-[#1E3A8A] dark:text-blue-200 mb-1 gap-2 flex-wrap">
                    <span>구독원금 금액대별 캐시백 (삼성·신한 전용)</span>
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
                        className="text-[#1D4ED8] dark:text-blue-300 underline cursor-pointer"
                      >
                        자동복원
                      </button>
                    ) : (
                      <span className="text-[#1D4ED8] dark:text-blue-300">원금 구간 자동 산출</span>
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
                    placeholder="원금 300만 이상 시 자동 적용 (0원)"
                    className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#93C5FD] dark:border-blue-700 text-right text-base sm:text-sm font-extrabold text-[#111827] dark:text-white font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 @min-[520px]:grid-cols-2 gap-2.5">
                <div className="bg-[#F9FAFB] dark:bg-slate-900/60 rounded-xl p-3 border border-[#E5E7EB] dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs font-bold text-[#374151] dark:text-slate-300 mb-1 gap-1 flex-wrap">
                    <span>추가 즉시할인 (원금 차감)</span>
                    <div className="flex items-center gap-1">
                      {[50000, 100000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() =>
                            onChange((prev: any) => ({
                              ...prev,
                              subInstantDiscount:
                                Math.max(0, Number(prev.subInstantDiscount) || 0) + amt,
                            }))
                          }
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#D1D5DB] text-[11px] font-extrabold text-[#111827] dark:text-white cursor-pointer"
                        >
                          +{amt / 10000}만
                        </button>
                      ))}
                      {(state.subInstantDiscount || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev: any) => ({
                              ...prev,
                              subInstantDiscount: 0,
                            }))
                          }
                          className="text-[#6B7280] hover:text-[#111827] underline cursor-pointer"
                        >
                          초기화
                        </button>
                      )}
                    </div>
                  </div>
                  <FormattedMoneyInput
                    stepAmount={10000}
                    value={state.subInstantDiscount || ''}
                    onValueChange={(val) =>
                      onChange((prev: any) => ({
                        ...prev,
                        subInstantDiscount: val,
                      }))
                    }
                    placeholder="0"
                    className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-right text-base sm:text-sm font-extrabold text-[#111827] dark:text-white font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div className="bg-[#F9FAFB] dark:bg-slate-900/60 rounded-xl p-3 border border-[#E5E7EB] dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs font-bold text-[#374151] dark:text-slate-300 mb-1 gap-1 flex-wrap">
                    <span>추가 일시 캐시백 (1회 입금)</span>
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
                          className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#D1D5DB] text-[11px] font-extrabold text-[#111827] dark:text-white cursor-pointer"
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
                          className="text-[#6B7280] hover:text-[#111827] underline cursor-pointer"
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
                    className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-right text-base sm:text-sm font-extrabold text-[#111827] dark:text-white font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ==================== 우측 실시간 요약 & 화면 이동 패널 (상담사 실시간 체감 브리핑 보드 — 안별 혜택 적응형) ==================== */}
      <div
        className={
          useTwoColStudio
            ? 'lg:col-span-5 lg:sticky lg:top-24 space-y-4 min-w-0'
            : 'space-y-4 min-w-0'
        }
      >
        <div className="bg-white dark:bg-[#131C2E] rounded-2xl border-2 border-[#111827] dark:border-blue-500 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-800 pb-3">
            <div>
              <span className="text-xs font-extrabold text-[#6B7280] dark:text-slate-400">
                상담사 실시간 체감 브리핑 보드 ({state.activeGeneralPlan}안)
              </span>
              <h3 className="text-base font-black text-[#111827] dark:text-white mt-0.5 break-keep">
                {activePreedMonthly > 0 && cardDiscount > 0
                  ? '프리드 우선 → 카드 보너스 3단 결론'
                  : cardDiscount > 0
                  ? `제휴카드 ${getSubCardBenefitLabel(currentCard)} 단독 적용 요약`
                  : activePreedMonthly > 0
                  ? '구독프리드 현금지원 적용 요약'
                  : '구독 요금 실시간 요약'}
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-slate-800 text-[#1F2937] dark:text-slate-200 text-xs font-extrabold font-mono tabular-nums shrink-0">
              {periodLabel} 기준
            </span>
          </div>

          {/* 혜택 요약 줄 (선택된 혜택만 정확히 표시) */}
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-2 py-1.5 px-3 rounded-lg bg-[#F9FAFB] dark:bg-slate-900/60">
              <div className="min-w-0">
                <span className="font-semibold text-[#4B5563] dark:text-slate-300 block">
                  기준 · 가전 원 구독료
                </span>
                {((liveSubSummary.subInstantDiscount || 0) + liveSubSummary.subLotteBillingDiscount) > 0 && (
                  <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 block mt-0.5">
                    {[
                      (liveSubSummary.subInstantDiscount || 0) > 0
                        ? `추가 즉시할인(-${(liveSubSummary.subInstantDiscount || 0).toLocaleString()}원)`
                        : '',
                      liveSubSummary.subLotteBillingDiscount > 0
                        ? `롯데카드 5% 할인(최대 5만원${liveSubSummary.isMixedPeriod ? ` · ${liveSubSummary.subLotteTargetPeriod}개월 기준` : ''})`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}{' '}
                    반영
                  </span>
                )}
              </div>
              {((liveSubSummary.subInstantDiscount || 0) + liveSubSummary.subLotteBillingDiscount) > 0 ? (
                <div className="text-right font-mono tabular-nums shrink-0">
                  <span className="text-xs text-[#9CA3AF] line-through mr-1.5 whitespace-nowrap">
                    월 {rawBaseSum.toLocaleString()}원
                  </span>
                  <span className="font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
                    월 {effectiveBaseMonthly.toLocaleString()}원
                  </span>
                </div>
              ) : (
                <span
                  className={`font-bold font-mono tabular-nums shrink-0 ${
                    activePreedMonthly > 0 || cardDiscount > 0
                      ? 'text-[#6B7280] line-through'
                      : 'text-[#111827] dark:text-white'
                  }`}
                >
                  월 {rawBaseSum.toLocaleString()}원
                </span>
              )}
            </div>

            {activePreedMonthly > 0 && (
              <div className="flex items-center justify-between gap-2 py-2.5 px-3 rounded-lg bg-[#F9FAFB] dark:bg-slate-900/60 border border-[#D1D5DB] dark:border-slate-700">
                <div className="min-w-0">
                  <span className="text-xs font-extrabold text-[#111827] dark:text-white block">
                    {cardDiscount > 0
                      ? '1단계 · 구독프리드만 적용 시'
                      : '구독프리드 현금지원 적용 시'}
                  </span>
                  <span className="text-xs text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
                    월 -{activePreedMonthly.toLocaleString()}원 현금지원 ({hiSummary.totalAccounts}구좌 · {effectiveHiPlusPeriod}개월 수령)
                  </span>
                </div>
                <span className="text-sm sm:text-lg font-black text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap shrink-0">
                  {liveSubSummary.isPreed36On60Sub &&
                  Array.isArray(liveSubSummary.phaseSegments) &&
                  liveSubSummary.phaseSegments.length >= 2
                    ? `1~36M 월 ${liveSubSummary.phaseSegments[0].effectiveAfterPreed.toLocaleString()}원 · 37~60M 월 ${liveSubSummary.phaseSegments[1].effectiveAfterPreed.toLocaleString()}원`
                    : afterPreedMeta.isSurplusZone
                    ? afterPreedMeta.monthlySurplus > 0
                      ? `월 0원 (+${afterPreedMeta.monthlySurplus.toLocaleString()}원)`
                      : '월 0원'
                    : `월 ${afterPreedMeta.displayNetMonthly.toLocaleString()}원`}
                </span>
              </div>
            )}

            {!(liveSubSummary.hasMultiPhaseFeel || liveSubSummary.isMixedPeriod) && (
              <div className="flex items-center justify-between gap-2 py-3 px-3.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/40 border-2 border-[#1D4ED8] dark:border-blue-500">
                <div className="min-w-0">
                  <span className="text-xs font-extrabold text-[#1E40AF] dark:text-blue-300 block">
                    {activePreedMonthly > 0 && cardDiscount > 0
                      ? '2단계 · 제휴카드 추가 시 최종'
                      : cardDiscount > 0
                      ? `제휴카드 ${getSubCardBenefitLabel(currentCard)} 반영 월 체감가`
                      : activePreedMonthly > 0
                      ? '최종 확정 월 체감 구독료'
                      : '약정 기간 기본 월 구독료'}
                  </span>
                  <span className="text-xs text-[#1E3A8A]/85 dark:text-blue-200 font-mono tabular-nums break-keep">
                    {currentCard && cardDiscount > 0
                      ? `${currentCard.shortName} 월 -${cardDiscount.toLocaleString()}원 ${getSubCardBenefitLabel(currentCard)} 반영`
                      : activePreedMonthly > 0
                      ? '제휴카드 미선택 (프리드 단독 혜택)'
                      : '제휴카드 · 구독프리드 미선택'}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums block whitespace-nowrap">
                    {liveSurplus.isSurplusZone
                      ? '월 0원'
                      : `월 ${rawFinalMonthly.toLocaleString()}원`}
                  </span>
                  {liveSurplus.monthlySurplus > 0 && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#0F766E] text-white text-xs font-extrabold font-mono tabular-nums whitespace-nowrap">
                      + 매월 {liveSurplus.monthlySurplus.toLocaleString()}원 초과 입금
                    </span>
                  )}
                </div>
              </div>
            )}

            <SubscriptionFirstMonthBillingNotice subSummary={liveSubSummary} />
            <SubscriptionTermTotalsBox subSummary={liveSubSummary} compact />
          </div>

          {/* 프리드 별도 납입 & 환급 요약 (구독프리드 구좌가 설정된 안일 때만 표시) */}
          {activePreedMonthly > 0 && (
            <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-900/60 border border-[#E5E7EB] dark:border-slate-800 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#374151] dark:text-slate-300">
                  프리드 월 정액 납입금 (1~90회)
                </span>
                <strong className="text-sm font-black text-[#111827] dark:text-white font-mono tabular-nums">
                  월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#374151] dark:text-slate-300">
                  91~120회(30개월) 거치 기간
                </span>
                <strong className="text-[#111827] dark:text-white font-extrabold font-mono tabular-nums">
                  월 0원
                </strong>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-[#E5E7EB] dark:border-slate-700">
                <span className="font-extrabold text-[#111827] dark:text-slate-200">
                  120개월 만기 상조 미이용 시 원금 환급
                </span>
                <strong className="text-sm font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                  {hiSummary.totalMaturityRefund.toLocaleString()}원 (100%)
                </strong>
              </div>
            </div>
          )}

          {bothSubPlansHavePrice && Array.isArray(validSubPlans) && validSubPlans.length >= 2 && (
            <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-900/60 border border-[#E5E7EB] px-3 py-2 text-[11.5px] font-bold text-[#374151] flex flex-wrap items-center justify-between gap-1">
              <span className="font-mono tabular-nums">
                {validSubPlans
                  .map(
                    (p: any) =>
                      `${p.planNum}안 월 ${Math.max(0, p.subSummary.finalMonthlyFee).toLocaleString()}원`
                  )
                  .join(' vs ')}
              </span>
              <span className="text-[#1D4ED8] font-extrabold">다중안 비교중</span>
            </div>
          )}

          {/* 화면 바로가기 버튼 */}
          {!embeddedSplitMode && state.quoteMode === 'subscription' && (
            <div
              className={`grid grid-cols-1 ${
                activePreedMonthly > 0
                  ? '@min-[380px]:grid-cols-3'
                  : '@min-[380px]:grid-cols-2'
              } gap-2 pt-1`}
            >
              <button
                type="button"
                onClick={() => handleShortcutClick('proposal')}
                className="py-2.5 px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                고객 제안서 보기 →
              </button>
              <button
                type="button"
                onClick={() => handleShortcutClick('share')}
                className="py-2.5 px-3 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                모바일 뷰어 공유 →
              </button>
              {activePreedMonthly > 0 && (
                <button
                  type="button"
                  onClick={() => handleShortcutClick('guide-sub')}
                  className="py-2.5 px-3 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#111827] border border-[#D1D5DB] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  프리드 안내서 →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
