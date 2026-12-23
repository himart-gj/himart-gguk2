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
  isLotteClassCardId,
  isPrepayAffiliatePopupCard,
  isPrepayTierCashbackEligibleCard,
  isSubTierCashbackEligibleCard,
  MAX_FREED_ACCOUNTS,
  normalizeAffiliateCardId,
  normalizeSubPrepayCardType,
  normalizeSubscriptionPeriod,
  recommendCardSpendHiPlusCounts,
  SUB_CARE_OPTIONS,
  SUB_PREPAY_AFFILIATE_OPTIONS,
  SubPrepayCardType,
  SubscriptionPhaseSegment,
  SubscriptionPeriod,
  syncActivePlanIntoGeneralPlans,
} from '../types/proposal';
import { inferCategoryFromModelCode } from '../utils/aiImageParser';
import {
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
} from 'lucide-react';
import { FormattedMoneyInput } from './FormattedMoneyInput';
import {
  StaffItemCatalogQuickRow,
  StaffOnlineComparisonControlBar,
} from './StaffOnlinePriceAndSpecControls';
import { CardSpendProgressBarBox } from './ProposalComplianceBlocks';
import { ViewportSafePopover } from './ui/ViewportSafePopover';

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
  rawFinalMonthly,
  representativePeriod,
  setLastFocusedSection,
  showSubscription,
  state,
  subScanNotice,
  totalBaseMonthly,
  totalPrincipal,
}) => {
  const [customCareItemIds, setCustomCareItemIds] = useState<Record<string, boolean>>({});
  const customCareInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const prepayAffiliateBtnRef = useRef<HTMLButtonElement | null>(null);
  const step3LotteBtnRef = useRef<HTMLButtonElement | null>(null);
  const [isPrepayAffiliateOpen, setIsPrepayAffiliateOpen] = useState(false);
  const [isStep3LottePopupOpen, setIsStep3LottePopupOpen] = useState(false);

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

  const handleSelectPrepayCard = (nextCard: SubPrepayCardType) => {
    setIsPrepayAffiliateOpen(false);
    onChange((prev: any) => {
      const cur = normalizeSubPrepayCardType(prev.subPrepayCardType);
      const target = cur === nextCard ? 'none' : nextCard;
      return {
        ...prev,
        subPrepayCardType: target,
        subAutoTierCashback: true,
        subManualTierCashback: 0,
      };
    });
  };

  const handleTierCashbackInput = (val: number, raw: string) => {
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
  };

  const handleRestoreAutoTierCashback = () => {
    onChange((prev: any) => ({
      ...prev,
      subAutoTierCashback: true,
      subManualTierCashback: 0,
    }));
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
      const defaultLotte = AFFILIATE_CARDS.find((c) => c.id === 'lotte') || AFFILIATE_CARDS[0];
      const defaultTier = defaultLotte.tiers[0];
      if (!defaultTier) return;
      const rec = recommendCardSpendHiPlusCounts(
        defaultTier.minSpendAmount,
        maxSubAccountsAvailable
      );
      if (!rec) return;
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

  const normCardId = normalizeAffiliateCardId(state.selectedCardId);
  const isStep3LotteSelected =
    normCardId === 'lotte' || normCardId === 'lotte_members';
  const isStep3LotteMembers = normCardId === 'lotte_members';
  const isStep3LotteClass = isLotteClassCardId(normCardId);
  const isStep3CardActive = normCardId !== 'none';

  const curPrepayCardType = normalizeSubPrepayCardType(state.subPrepayCardType);
  const isPrepayAffiliateSelected = isPrepayAffiliatePopupCard(curPrepayCardType);
  const activePrepayAffiliateOpt = SUB_PREPAY_AFFILIATE_OPTIONS.find(
    (opt) => opt.id === curPrepayCardType
  );
  const showPrepayTierCashbackBox =
    isPrepayTierCashbackEligibleCard(curPrepayCardType);
  const showStep3TierCashbackBox = isSubTierCashbackEligibleCard(normCardId);

  const allItems36 = state.items.every(
    (it: any) => normalizeSubscriptionPeriod(it.period, 60) === 36
  );
  const allItems60 = state.items.every(
    (it: any) => normalizeSubscriptionPeriod(it.period, 60) === 60
  );

  const otherStep3Cards = AFFILIATE_CARDS.filter(
    (c) => c.id !== 'lotte' && c.id !== 'lotte_members'
  );

  return (
    <div
      onClick={() => setLastFocusedSection('subscription')}
      onMouseEnter={() => setLastFocusedSection('subscription')}
      className="@container w-full space-y-4 min-w-0"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* ==================== STEP 1: 구독 가전 품목 · 선납금 · 기본 월 구독료 ==================== */}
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

        <div className="p-4 space-y-3">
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

                  <StaffItemCatalogQuickRow
                    item={item}
                    showOnlineInput={Boolean(state.showSubOnlinePriceComparison)}
                    onPatchItem={(patch) => handleUpdateSubItem(item.id, patch)}
                  />
                </div>
              );
            })}
          </div>

          <StaffOnlineComparisonControlBar
            enabled={Boolean(state.showSubOnlinePriceComparison)}
            onToggleEnabled={(next) =>
              onChange((prev: any) =>
                syncActivePlanIntoGeneralPlans({
                  ...prev,
                  showSubOnlinePriceComparison: next,
                })
              )
            }
            items={state.items}
            himartFinalNetTotal={Math.max(0, Number(liveSubSummary?.finalTotalFee) || 0)}
            isSubscription
            onBatchPatchItems={(patchMap) =>
              onChange((prev: any) =>
                syncActivePlanIntoGeneralPlans({
                  ...prev,
                  items: (prev.items || []).map((it: any) =>
                    patchMap[it.id] ? { ...it, ...patchMap[it.id] } : it
                  ),
                })
              )
            }
          />

          {/* ==================== 구독 선납 신청금액 & 선납 결제카드 입력 박스 ==================== */}
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-extrabold text-[#111827] dark:text-slate-100">
                  구독 선납 신청금액
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 text-[10.5px] font-extrabold text-[#1D4ED8] dark:text-blue-300">
                  선납금 7% 즉시할인
                </span>
              </div>

              {(state.subPrepayAmount || 0) > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev: any) => ({
                      ...prev,
                      subPrepayAmount: 0,
                    }))
                  }
                  className="text-[11px] font-bold text-[#6B7280] hover:text-[#111827] dark:hover:text-white underline cursor-pointer"
                >
                  선납 초기화
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 @min-[540px]:grid-cols-12 gap-2 items-center">
              <div className="@min-[540px]:col-span-5 relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-semibold text-[#6B7280] dark:text-slate-400">
                  선납금
                </span>
                <FormattedMoneyInput
                  stepAmount={100000}
                  value={state.subPrepayAmount || ''}
                  onValueChange={(val) =>
                    onChange((prev: any) => ({
                      ...prev,
                      subPrepayAmount: Math.max(0, Math.round(val)),
                    }))
                  }
                  placeholder="0"
                  className="w-full pl-13 pr-6 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-right text-base sm:text-xs font-extrabold text-[#111827] dark:text-white font-mono tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-medium text-[#6B7280] dark:text-slate-400">
                  원
                </span>
              </div>

              {/* 선납 결제카드 선택: [제휴카드 ▾ (멤버스·클래스·삼성·신한)] · [국민] · [그 외] */}
              <div className="@min-[540px]:col-span-7 grid grid-cols-3 gap-1.5">
                <div className="relative">
                  <button
                    ref={prepayAffiliateBtnRef}
                    type="button"
                    onClick={() => setIsPrepayAffiliateOpen((v) => !v)}
                    className={`w-full py-1.5 px-2 rounded-lg border text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap ${
                      isPrepayAffiliateSelected
                        ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                        : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <span className="truncate">
                      {activePrepayAffiliateOpt
                        ? `제휴 · ${activePrepayAffiliateOpt.shortLabel}`
                        : '제휴카드'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  </button>

                  <ViewportSafePopover
                    isOpen={isPrepayAffiliateOpen}
                    onClose={() => setIsPrepayAffiliateOpen(false)}
                    anchorRef={prepayAffiliateBtnRef}
                    preferredWidth={240}
                    align="start"
                    className="rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#131C2E] shadow-xl p-2 space-y-1"
                  >
                    <div className="px-2 py-1 text-[11px] font-extrabold text-[#6B7280] dark:text-slate-400 border-b border-[#E5E7EB] dark:border-slate-800">
                      선납 제휴카드 선택
                    </div>
                    {SUB_PREPAY_AFFILIATE_OPTIONS.map((opt) => {
                      const active = curPrepayCardType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectPrepayCard(opt.id)}
                          className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                            active
                              ? 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-300'
                              : 'hover:bg-[#F3F4F6] dark:hover:bg-slate-800 text-[#111827] dark:text-slate-100'
                          }`}
                        >
                          <span>{opt.shortLabel}</span>
                          <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
                            {opt.tierCashbackEligible ? '실결제 300만↑ 캐시백' : '캐시백 제외'}
                          </span>
                        </button>
                      );
                    })}
                  </ViewportSafePopover>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPrepayCard('kb')}
                  className={`py-1.5 px-2 rounded-lg border text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                    curPrepayCardType === 'kb'
                      ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                      : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                  }`}
                >
                  국민
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPrepayCard('other')}
                  className={`py-1.5 px-2 rounded-lg border text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                    curPrepayCardType === 'other'
                      ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                      : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                  }`}
                >
                  그 외
                </button>
              </div>
            </div>

            {/* 1원 단위 7% 즉시할인 및 실제 선납 결제금액 실시간 표시 */}
            {liveSubSummary.subPrepayAmount > 0 && (
              <div className="rounded-lg bg-white dark:bg-slate-800/90 border border-[#BFDBFE] dark:border-blue-800/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                <span className="font-bold text-[#374151] dark:text-slate-300">
                  7% 즉시할인{' '}
                  <strong className="font-extrabold text-[#DC2626] dark:text-rose-300">
                    -{liveSubSummary.subPrepayDiscount.toLocaleString()}원
                  </strong>
                </span>
                <span className="font-extrabold text-[#E60012] dark:text-[#FF4D5A] ml-auto">
                  고객 실제 선납 결제금 {liveSubSummary.subActualPrepayPaid.toLocaleString()}원
                </span>
              </div>
            )}

            {/* 선납 금액대 캐시백 대상 카드(멤버스·삼성·신한·국민) 선택 시에만 노출 (7% 할인 제외 실제 선납 결제금 300만원 이상 기준) */}
            {showPrepayTierCashbackBox && (
              <div className="bg-[#EFF6FF]/70 dark:bg-blue-950/35 rounded-lg p-2.5 border border-[#BFDBFE] dark:border-blue-800/70 space-y-1">
                <div className="flex items-center justify-between text-[11.5px] font-bold text-[#1E3A8A] dark:text-blue-200 gap-2 flex-wrap">
                  <span>금액대별 캐시백 (7% 할인 후 실제 선납 300만원 이상)</span>
                  {state.subAutoTierCashback === false ? (
                    <button
                      type="button"
                      onClick={handleRestoreAutoTierCashback}
                      className="text-[#1D4ED8] dark:text-blue-300 underline cursor-pointer"
                    >
                      자동복원
                    </button>
                  ) : (
                    <span className="text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                      실제 선납 {liveSubSummary.subActualPrepayPaid.toLocaleString()}원 기준 자동
                    </span>
                  )}
                </div>
                <FormattedMoneyInput
                  stepAmount={10000}
                  value={liveSubSummary.subTierCashback || ''}
                  onValueChange={handleTierCashbackInput}
                  placeholder="7% 할인 후 실제 선납 300만 이상 시 자동 적용 (0원)"
                  className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#93C5FD] dark:border-blue-700 text-right text-base sm:text-xs font-extrabold text-[#111827] dark:text-white font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            )}
          </div>
        </div>

        {/* STEP 1 하단 기본 구독료 합계 바 */}
        <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-t border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold text-[#374151] dark:text-slate-200">
            가전 기본 월 구독료 합계 (
            <span className="font-mono tabular-nums">{state.items.length}</span>
            품목)
          </span>
          <div className="text-right ml-auto">
            {rawBaseSum !== effectiveBaseMonthly && rawBaseSum > 0 && (
              <span className="text-xs font-semibold text-[#9CA3AF] line-through mr-1.5 font-mono tabular-nums">
                월 {rawBaseSum.toLocaleString()}원
              </span>
            )}
            <span className="text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
              월 {effectiveBaseMonthly.toLocaleString()}원
            </span>
            <span className="block text-xs text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
              {(liveSubSummary.subPrepayAmount || 0) +
                (liveSubSummary.subInstantDiscount || 0) +
                liveSubSummary.subLotteBillingDiscount >
              0
                ? `약정 원금 ${totalPrincipal.toLocaleString()}원 (${[
                    (liveSubSummary.subPrepayAmount || 0) > 0
                      ? `선납 -${liveSubSummary.subPrepayAmount.toLocaleString()}원`
                      : '',
                    (liveSubSummary.subInstantDiscount || 0) > 0
                      ? `즉시할인 -${(liveSubSummary.subInstantDiscount || 0).toLocaleString()}원`
                      : '',
                    liveSubSummary.subLotteBillingDiscount > 0
                      ? `롯데 5% -${liveSubSummary.subLotteBillingDiscount.toLocaleString()}원`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')} 반영)`
                : `약정 원금 합계 ${totalPrincipal.toLocaleString()}원`}
            </span>
          </div>
        </div>
      </section>

      {/* ==================== STEP 2: Hi구독플러스 (간소화) ==================== */}
      <section className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-700 overflow-hidden">
        <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded bg-[#111827] text-white text-xs font-extrabold shrink-0">
              STEP 2
            </span>
            <h2 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-slate-100 break-keep">
              Hi구독플러스
            </h2>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {!state.hideSubPreed && (
              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-[#93C5FD] text-[#1E40AF] dark:text-blue-300 text-xs font-extrabold font-mono tabular-nums">
                {state.quoteMode === 'hybrid'
                  ? `합산 ${generalHiPreedSummary.totalAccounts + hiSummary.totalAccounts}/${MAX_FREED_ACCOUNTS}구좌`
                  : `${hiSummary.totalAccounts}/${MAX_FREED_ACCOUNTS}구좌`}
              </span>
            )}
            {!state.hideSubPreed && hiSummary.totalAccounts > 0 && (
              <button
                type="button"
                onClick={handleResetHiPlus}
                className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-xs font-semibold text-[#4B5563] hover:text-[#111827] cursor-pointer"
              >
                초기화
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

        <div className="p-4 space-y-3">
          {state.hideSubPreed ? (
            <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-900/60 border border-[#D1D5DB] px-4 py-3 flex items-center justify-between gap-2 text-xs text-[#374151] dark:text-slate-300">
              <span>현재 안({state.activeGeneralPlan}안)에서 Hi구독플러스 영역이 숨김 처리되어 있습니다.</span>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                {representativePeriod === 60 && (
                  <div className="inline-flex items-center gap-1 bg-[#F3F4F6] dark:bg-slate-900 p-1 rounded-lg border border-[#E5E7EB] dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleSelectHiPlusSupportPeriod(36)}
                      className={`px-2.5 py-1 rounded-md text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                        effectiveHiPlusPeriod === 36
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-[#4B5563] dark:text-slate-300'
                      }`}
                    >
                      36개월 할인
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectHiPlusSupportPeriod(60)}
                      className={`px-2.5 py-1 rounded-md text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                        effectiveHiPlusPeriod === 60
                          ? 'bg-[#111827] dark:bg-blue-600 text-white'
                          : 'text-[#4B5563] dark:text-slate-300'
                      }`}
                    >
                      60개월 할인
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={handleApplyZeroFeeHiPlusPreset}
                    disabled={effectiveBaseMonthly <= 0 || maxSubAccountsAvailable <= 0}
                    className="px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-extrabold cursor-pointer disabled:opacity-40"
                  >
                    0원 맞춤
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyAutoSpendHiPlusPreset}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer transition ${
                      isAutoSpendPresetApplied
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] text-[#111827] dark:text-slate-100 border-[#D1D5DB] dark:border-slate-700'
                    }`}
                  >
                    카드실적 맞춤
                  </button>
                  <button
                    type="button"
                    onClick={handleSetMax12Accounts}
                    disabled={maxSubAccountsAvailable <= 0}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] text-[#111827] dark:text-slate-100 border border-[#D1D5DB] dark:border-slate-700 text-xs font-bold cursor-pointer disabled:opacity-40"
                  >
                    12구좌
                  </button>
                </div>
              </div>

              {/* Hi구독플러스 72 / 90 / 108 간소화 카드 (상조납입금 얼마 · 월 할인 얼마) */}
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
                      className={`rounded-xl p-3 border-2 flex flex-col justify-between gap-2.5 transition ${
                        active
                          ? 'bg-white dark:bg-slate-800 border-[#111827] dark:border-blue-400'
                          : 'bg-[#F9FAFB] dark:bg-slate-900/60 border-[#E5E7EB] dark:border-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-black text-[#111827] dark:text-white">
                          {plan.buttonLabel}
                        </div>
                        <div className="text-xs font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums">
                          상조납입금 월 {plan.monthlyDeposit1to90.toLocaleString()}원
                        </div>
                        <div className="text-sm font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                          월 할인 -{unitSup.toLocaleString()}원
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

              {/* STEP 2 프리드 선택 시 바로 아래 체감가 바 */}
              {activePreedMonthly > 0 && (
                <div className="rounded-xl bg-[#FFF1F2]/80 dark:bg-rose-950/35 border border-[#FECDD3] dark:border-rose-800 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#B91C1C] dark:text-rose-300">
                      Hi구독플러스 적용 월 체감가
                    </div>
                    <div className="text-xs text-[#4B5563] dark:text-slate-300 mt-0.5 font-mono tabular-nums">
                      월 {effectiveBaseMonthly.toLocaleString()}원 - 월 할인 {activePreedMonthly.toLocaleString()}원
                      {liveSubSummary.isPreed36On60Sub ? ' (1~36개월 적용)' : ''}
                    </div>
                  </div>
                  <div className="text-right ml-auto">
                    {liveSubSummary.isPreed36On60Sub &&
                    Array.isArray(liveSubSummary.phaseSegments) &&
                    liveSubSummary.phaseSegments.length >= 2 ? (
                      <div className="text-sm sm:text-base font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                        1~36M 체감가{' '}
                        {liveSubSummary.phaseSegments[0].surplusAfterPreed > 0
                          ? `월 0원 (+${liveSubSummary.phaseSegments[0].surplusAfterPreed.toLocaleString()}원)`
                          : `월 ${liveSubSummary.phaseSegments[0].effectiveAfterPreed.toLocaleString()}원`}
                        {' · '}37~60M 월{' '}
                        {liveSubSummary.phaseSegments[1].effectiveAfterPreed.toLocaleString()}원
                      </div>
                    ) : (
                      <span className="text-xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                        체감가{' '}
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

      {/* ==================== STEP 3: 제휴카드 혜택 (롯데 멤버스/클래스 팝업 + 하단 체감가) ==================== */}
      <section className="bg-white dark:bg-[#131C2E] rounded-2xl border border-[#D1D5DB] dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-900/60 border-b border-[#E5E7EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#374151] text-white text-xs font-extrabold shrink-0">
              STEP 3
            </span>
            <h2 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-slate-100 break-keep">
              제휴카드 사용 시 월 혜택 (선택)
            </h2>
          </div>
          <span className="text-xs font-extrabold text-[#374151] dark:text-slate-300 font-mono tabular-nums">
            {isStep3LotteMembers
              ? '롯데 멤버스 (금액대 캐시백 전용)'
              : currentCard && cardDiscount > 0
              ? `${currentCard.shortName} 월 -${cardDiscount.toLocaleString()}원 (${getSubCardBenefitLabel(currentCard)})`
              : '제휴카드 미적용'}
          </span>
        </div>

        <div className="p-4 space-y-3.5">
          {/* 카드사 선택: 우리 / 롯데(팝업: 멤버스·클래스) / 삼성 / 신한 / 카드 미적용 */}
          <div className="grid grid-cols-2 @min-[520px]:grid-cols-5 gap-2">
            {/* 1) 우리 제휴카드 */}
            {otherStep3Cards
              .filter((c) => c.id === 'woori')
              .map((card) => {
                const selected = normCardId === card.id;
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
                    </div>
                  </button>
                );
              })}

            {/* 2) 롯데 제휴카드 (클릭 시 멤버스 / 클래스 팝업) */}
            <div className="relative">
              <button
                ref={step3LotteBtnRef}
                type="button"
                onClick={() => setIsStep3LottePopupOpen((v) => !v)}
                className={`w-full h-full py-2 px-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                  isStep3LotteSelected
                    ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                    : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="flex items-center justify-center gap-1">
                  <span>
                    {isStep3LotteMembers
                      ? '롯데 · 멤버스'
                      : isStep3LotteClass
                      ? '롯데 · 클래스'
                      : '롯데 제휴카드'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
                </div>
                <div
                  className={`text-[10px] font-medium leading-tight mt-0.5 ${
                    isStep3LotteSelected ? 'text-gray-300' : 'text-[#6B7280]'
                  }`}
                >
                  {isStep3LotteMembers
                    ? '실결제 300만↑ 캐시백'
                    : isStep3LotteClass
                    ? '캐시백 · 5% 청구할인'
                    : '멤버스 · 클래스 선택'}
                </div>
              </button>

              <ViewportSafePopover
                isOpen={isStep3LottePopupOpen}
                onClose={() => setIsStep3LottePopupOpen(false)}
                anchorRef={step3LotteBtnRef}
                preferredWidth={240}
                align="start"
                className="rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#131C2E] shadow-xl p-2 space-y-1"
              >
                <div className="px-2 py-1 text-[11px] font-extrabold text-[#6B7280] dark:text-slate-400 border-b border-[#E5E7EB] dark:border-slate-800">
                  롯데 제휴카드 구분 선택
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsStep3LottePopupOpen(false);
                    handleCardSelect('lotte_members');
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                    isStep3LotteMembers
                      ? 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-300'
                      : 'hover:bg-[#F3F4F6] dark:hover:bg-slate-800 text-[#111827] dark:text-slate-100'
                  }`}
                >
                  <span>멤버스</span>
                  <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
                    실결제 300만↑ 캐시백
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsStep3LottePopupOpen(false);
                    handleCardSelect('lotte');
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                    isStep3LotteClass
                      ? 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1D4ED8] dark:text-blue-300'
                      : 'hover:bg-[#F3F4F6] dark:hover:bg-slate-800 text-[#111827] dark:text-slate-100'
                  }`}
                >
                  <span>클래스</span>
                  <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
                    월 실적 캐시백 · 5% 할인
                  </span>
                </button>
              </ViewportSafePopover>
            </div>

            {/* 3) 삼성 · 신한 제휴카드 */}
            {otherStep3Cards
              .filter((c) => c.id !== 'woori')
              .map((card) => {
                const selected = normCardId === card.id;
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
                      {hasPrincipalTier ? ' · 실결제 300만↑추가' : ''}
                    </div>
                  </button>
                );
              })}

            {/* 4) 카드 미적용 */}
            <button
              type="button"
              onClick={() => handleCardSelect('none')}
              className={`col-span-2 @min-[520px]:col-span-1 py-2 px-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                normCardId === 'none'
                  ? 'bg-[#374151] text-white border-[#374151]'
                  : 'bg-white dark:bg-slate-800 text-[#6B7280] border-[#D1D5DB] dark:border-slate-700 hover:bg-[#F9FAFB]'
              }`}
            >
              카드 미적용
            </button>
          </div>

          {/* 카드 실적 구간 (롯데 멤버스 선택 시 숨김) */}
          {currentCard && !isStep3LotteMembers && currentCard.tiers.length > 0 && (
            <div className="grid grid-cols-1 @min-[480px]:grid-cols-3 gap-2">
              {currentCard.tiers.map((tier: any) => {
                const active = liveSubSummary.currentCardTier?.id === tier.id;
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

          {/* 롯데 클래스 전용 5% 청구할인 토글 */}
          {isStep3LotteClass &&
            (() => {
              const isLotte5pOn = Boolean(state.subLotteBilling5p);
              const lotteMeta = getSubLotteBilling5pMeta(
                state.items,
                representativePeriod,
                'lotte',
                true,
                state.subInstantDiscount || 0,
                state.subPrepayAmount || 0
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
                        ? `[적용됨] 롯데 클래스 5% 청구할인 (최대 5만원${basisSuffix})`
                        : `+ 롯데 클래스 5% 청구할인 적용하기 (최대 5만원${basisSuffix})`}
                    </span>
                  </span>
                  <span className="font-extrabold font-mono tabular-nums shrink-0">
                    -{preview5p.toLocaleString()}원
                  </span>
                </button>
              );
            })()}

          {/* 프리드 납입금 카드실적 자동 포함 상태 표시 (롯데 멤버스 제외) */}
          {currentCard && !isStep3LotteMembers && liveSubSummary.currentCardTier && (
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
          )}

          {/* 금액대별 캐시백(롯데 멤버스·삼성·신한 선택 시에만 노출 · 7% 할인 후 실제 선납 결제금 300만원 이상 기준) + 추가 즉시할인 / 추가 일시 캐시백 */}
          <div className="space-y-2.5 pt-1">
            {showStep3TierCashbackBox && (
              <div className="bg-[#EFF6FF]/60 dark:bg-blue-950/30 rounded-xl p-3 border border-[#BFDBFE] dark:border-blue-800/70">
                <div className="flex items-center justify-between text-xs font-bold text-[#1E3A8A] dark:text-blue-200 mb-1 gap-2 flex-wrap">
                  <span>금액대별 캐시백 (멤버스·삼성·신한 · 7% 할인 후 실제 선납 300만원 이상)</span>
                  {state.subAutoTierCashback === false ? (
                    <button
                      type="button"
                      onClick={handleRestoreAutoTierCashback}
                      className="text-[#1D4ED8] dark:text-blue-300 underline cursor-pointer"
                    >
                      자동복원
                    </button>
                  ) : (
                    <span className="text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums">
                      실제 선납 {liveSubSummary.subActualPrepayPaid.toLocaleString()}원 기준 자동 산출
                    </span>
                  )}
                </div>
                <FormattedMoneyInput
                  stepAmount={10000}
                  value={liveSubSummary.subTierCashback || ''}
                  onValueChange={handleTierCashbackInput}
                  placeholder="7% 할인 후 실제 선납 300만 이상 시 자동 적용 (0원)"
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

          {/* STEP 3 제휴카드 선택 시 바로 아래 체감가 바 (프리드 미선택 시 카드 체감가만, 프리드 선택 시 포함 최종 체감가만) */}
          {isStep3CardActive && (
            <div className="rounded-xl bg-[#FFF1F2]/90 dark:bg-rose-950/40 border-2 border-[#E60012] dark:border-rose-500 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#B91C1C] dark:text-rose-300">
                  {activePreedMonthly > 0
                    ? '프리드 + 제휴카드 포함 최종 월 체감가'
                    : '제휴카드 적용 월 체감가'}
                </div>
                <div className="text-xs text-[#4B5563] dark:text-slate-300 mt-0.5 font-mono tabular-nums break-keep">
                  {activePreedMonthly > 0
                    ? `Hi구독플러스 월 -${activePreedMonthly.toLocaleString()}원 + ${
                        currentCard?.shortName || '제휴카드'
                      }${cardDiscount > 0 ? ` 월 -${cardDiscount.toLocaleString()}원` : ''}`
                    : `${currentCard?.shortName || '제휴카드'}${
                        cardDiscount > 0
                          ? ` 월 -${cardDiscount.toLocaleString()}원 반영`
                          : liveSubSummary.subTierCashback > 0
                          ? ` 금액대 캐시백 -${liveSubSummary.subTierCashback.toLocaleString()}원 별도 입금`
                          : ' 적용'
                      }`}
                </div>
              </div>

              <div className="text-right ml-auto">
                {(liveSubSummary.isPreed36On60Sub ||
                  liveSubSummary.hasMultiPhaseFeel ||
                  liveSubSummary.isMixedPeriod) &&
                Array.isArray(liveSubSummary.phaseSegments) &&
                liveSubSummary.phaseSegments.length >= 2 ? (
                  <div className="text-sm sm:text-base font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                    {activePreedMonthly > 0 ? '최종 체감가 ' : '체감가 '}
                    {liveSubSummary.phaseSegments
                      .map((seg: SubscriptionPhaseSegment) => {
                        const segShort = `${seg.startMonth}~${seg.endMonth}M`;
                        return seg.surplusFinalMonthly > 0
                          ? `${segShort} 월 0원 (+${seg.surplusFinalMonthly.toLocaleString()}원)`
                          : `${segShort} 월 ${seg.effectiveFinalMonthly.toLocaleString()}원`;
                      })
                      .join(' · ')}
                  </div>
                ) : (
                  <span className="text-xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                    {activePreedMonthly > 0 ? '최종 체감가 ' : '체감가 '}
                    {liveSurplus.isSurplusZone
                      ? liveSurplus.monthlySurplus > 0
                        ? `월 0원 (+월 ${liveSurplus.monthlySurplus.toLocaleString()}원 입금)`
                        : '월 0원'
                      : `월 ${rawFinalMonthly.toLocaleString()}원`}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 구독 단독 모드 제안서 완성 CTA 버튼 */}
      {!embeddedSplitMode && state.quoteMode === 'subscription' && (
        <button
          type="button"
          onClick={onShowProposal}
          className="w-full min-h-[42px] py-3.5 px-6 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer schedule-tactile"
        >
          <Check className="w-4 h-4" />
          <span>구독 제안서 완성 · 고객 공유하기 →</span>
        </button>
      )}
    </div>
  );
};
