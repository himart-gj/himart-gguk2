import React from 'react';
import {
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  getActiveCompareModes,
  getModePlanSummaries,
  getPlanVisualTheme,
  getSubscriptionSurplusMeta,
  ProposalState,
  QuoteMode,
  resolveComparisonModePlanData,
  switchGeneralPlanInState,
  switchQuoteModeInState,
} from '../types/proposal';
import { Check, Layers } from 'lucide-react';

export interface QuoteModeComparisonControlBarProps {
  state: ProposalState;
  onChange: React.Dispatch<React.SetStateAction<ProposalState>>;
  onSwitchMode?: (mode: QuoteMode) => void;
  onShowProposal: () => void;
}

export const QuoteModeComparisonControlBar: React.FC<
  QuoteModeComparisonControlBarProps
> = ({ state, onChange, onSwitchMode, onShowProposal }) => {
  const activeCompare = getActiveCompareModes(state);

  const getModeValidPlanCount = (m: QuoteMode): number => {
    const summaries = getModePlanSummaries(state, m);
    const validCount = summaries.filter((s) => s.hasData).length;
    if (m === state.quoteMode) {
      return Math.max(summaries.length, validCount, 1);
    }
    const rawLen = Array.isArray(state.modePlans?.[m]) ? state.modePlans![m]!.length : 0;
    if (rawLen >= 2) return Math.max(rawLen, validCount);
    return validCount;
  };

  const curModePlanLen = Array.isArray(state.generalPlans)
    ? state.generalPlans.length
    : 1;

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#F2F4F6] dark:bg-[#1E293B] border border-[#E5E8EB] dark:border-white/10 w-full">
          {([
            { id: 'general' as QuoteMode, label: '일반 구매' },
            { id: 'subscription' as QuoteMode, label: '구독 구매' },
            { id: 'hybrid' as QuoteMode, label: '일반+구독 혼합' },
          ]).map((m) => {
            const isCur = state.quoteMode === m.id;
            const pCount = getModeValidPlanCount(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (onSwitchMode) {
                    onSwitchMode(m.id);
                  } else {
                    onChange((prev) => switchQuoteModeInState(prev, m.id));
                  }
                }}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1 ${
                  isCur
                    ? 'bg-[#191F28] dark:bg-[#60A5FA] text-white dark:text-[#0B1120] shadow-xs'
                    : 'text-[#4E5968] dark:text-slate-300 hover:text-[#191F28] dark:hover:text-white'
                }`}
              >
                <span>{m.label}</span>
                {pCount >= 2 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-black tabular-nums ${
                      isCur
                        ? 'bg-white/20 dark:bg-[#0B1120]/20 text-white dark:text-[#0B1120]'
                        : 'bg-[#DBEAFE] dark:bg-blue-500/25 text-[#1D4ED8] dark:text-blue-300'
                    }`}
                  >
                    {pCount}안
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 whitespace-nowrap mr-0.5">
            공유 비교탭 포함:
          </span>
          {([
            { id: 'general' as QuoteMode, label: '일반' },
            { id: 'subscription' as QuoteMode, label: '구독' },
            { id: 'hybrid' as QuoteMode, label: '혼합' },
          ]).map((m) => {
            const checked = activeCompare.includes(m.id);
            const pCount = getModeValidPlanCount(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange((prev) => {
                    const curList = getActiveCompareModes(prev);
                    const exists = curList.includes(m.id);
                    let nextList: QuoteMode[];
                    if (exists) {
                      nextList = curList.filter((x) => x !== m.id);
                      if (nextList.length === 0) nextList = [prev.quoteMode];
                    } else {
                      const order: QuoteMode[] = ['general', 'subscription', 'hybrid'];
                      nextList = order.filter((x) => curList.includes(x) || x === m.id);
                    }
                    return {
                      ...prev,
                      compareModes: nextList.length >= 2 ? nextList : undefined,
                    };
                  });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold border inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                  checked
                    ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1B64DA] dark:text-[#93C5FD] border-[#BFDBFE] dark:border-[#3B82F6]/40'
                    : 'bg-white dark:bg-[#131C2E] text-[#8B95A1] dark:text-slate-400 border-[#E5E8EB] dark:border-white/10 hover:border-[#CBD5E1] hover:text-[#191F28] dark:hover:text-white'
                }`}
              >
                <span className="font-mono text-[11.5px]">{checked ? '✓' : '+'}</span>
                <span>{m.label}</span>
                {pCount >= 1 && (
                  <span className="text-[10.5px] font-extrabold opacity-85">
                    ({pCount}안)
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onChange((prev) => {
                const curList = getActiveCompareModes(prev);
                const isAll3 = curList.length === 3;
                return {
                  ...prev,
                  compareModes: isAll3
                    ? undefined
                    : ['general', 'subscription', 'hybrid'],
                };
              });
            }}
            className={`px-2.5 py-1 rounded-lg text-[11.5px] font-extrabold transition cursor-pointer whitespace-nowrap border ${
              activeCompare.length === 3
                ? 'bg-[#191F28] dark:bg-[#60A5FA] text-white dark:text-[#0B1120] border-[#191F28] dark:border-[#60A5FA]'
                : 'bg-[#F2F4F6] dark:bg-[#1E293B] text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-white/10 hover:text-[#191F28] dark:hover:text-white'
            }`}
          >
            {activeCompare.length === 3 ? '✓ 3종 포함' : '3종 비교'}
          </button>
        </div>
      </div>

      {(activeCompare.length >= 2 || curModePlanLen >= 2) && (
        <div className="px-3.5 py-2 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-xs font-medium text-[#1E3A8A] dark:text-blue-100 flex flex-wrap items-center justify-between gap-2">
          <span className="break-keep flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#1B64DA] dark:text-[#93C5FD] shrink-0" />
            <span>
              <strong className="text-[#1B64DA] dark:text-[#93C5FD] font-extrabold">
                {activeCompare
                  .map((m) => {
                    const label =
                      m === 'general' ? '일반' : m === 'subscription' ? '구독' : '혼합';
                    const cnt = Math.max(1, getModeValidPlanCount(m));
                    return cnt >= 2 ? `${label}(1~${cnt}안)` : `${label}(1안)`;
                  })
                  .join(' + ')}
              </strong>{' '}
              고객 링크 발송 시 모든 안이 함께 동봉됩니다
            </span>
          </span>
          {activeCompare.length >= 2 && (
            <button
              type="button"
              onClick={onShowProposal}
              className="px-2.5 py-1 rounded-lg bg-[#1B64DA] text-white text-[11.5px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
            >
              비교 제안서 →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export interface PreviewModeComparisonBarProps {
  state: ProposalState;
  onChange: React.Dispatch<React.SetStateAction<ProposalState>>;
  onSwitchMode?: (mode: QuoteMode) => void;
  onEnsureProposalTab: () => void;
}

export const PreviewModeComparisonBar: React.FC<
  PreviewModeComparisonBarProps
> = ({ state, onChange, onSwitchMode, onEnsureProposalTab }) => {
  const curList = getActiveCompareModes(state);

  const getModeCount = (m: QuoteMode): number => {
    const summaries = getModePlanSummaries(state, m);
    const valid = summaries.filter((s) => s.hasData).length;
    if (m === state.quoteMode) return Math.max(summaries.length, valid, 1);
    const rawLen = Array.isArray(state.modePlans?.[m]) ? state.modePlans![m]!.length : 0;
    return rawLen >= 2 ? Math.max(rawLen, valid) : valid;
  };

  const handleSelectOrViewMode = (modeId: QuoteMode) => {
    if (onSwitchMode) {
      onSwitchMode(modeId);
    } else {
      onChange((prev) => switchQuoteModeInState(prev, modeId));
    }
    onEnsureProposalTab();
  };

  const handleToggleIncludeMode = (e: React.MouseEvent, modeId: QuoteMode) => {
    e.stopPropagation();
    onChange((prev) => {
      const prevList = getActiveCompareModes(prev);
      const exists = prevList.includes(modeId);
      let nextList: QuoteMode[];
      if (exists) {
        nextList = prevList.filter((x) => x !== modeId);
        if (nextList.length === 0) nextList = [prev.quoteMode];
      } else {
        const order: QuoteMode[] = ['general', 'subscription', 'hybrid'];
        nextList = order.filter((x) => prevList.includes(x) || x === modeId);
      }
      return {
        ...prev,
        compareModes: nextList.length >= 2 ? nextList : undefined,
      };
    });
    onEnsureProposalTab();
  };

  return (
    <div className="inline-flex items-center gap-0.5 bg-[#F2F4F6] dark:bg-[#1E293B] p-0.5 rounded-lg border border-[#E5E8EB] dark:border-white/10 shrink-0">
      {([
        { id: 'general' as QuoteMode, label: '일반' },
        { id: 'subscription' as QuoteMode, label: '구독' },
        { id: 'hybrid' as QuoteMode, label: '혼합' },
      ]).map((m) => {
        const checked = curList.includes(m.id);
        const isCurrentView = state.quoteMode === m.id;
        const cnt = getModeCount(m.id);
        return (
          <div
            key={m.id}
            className={`inline-flex items-center rounded-md overflow-hidden transition ${
              isCurrentView
                ? 'bg-[#191F28] text-white dark:bg-[#60A5FA] dark:text-[#0B1120]'
                : checked
                ? 'bg-[#EFF6FF] text-[#1B64DA] dark:bg-[#1B64DA]/25 dark:text-[#93C5FD]'
                : 'text-[#8B95A1] hover:text-[#191F28] dark:hover:text-white'
            }`}
          >
            <button
              type="button"
              onClick={(e) => handleToggleIncludeMode(e, m.id)}
              title={`${m.label} 견적을 고객 공유 탭에 포함/제외`}
              className="pl-1.5 pr-0.5 py-1 text-[11.5px] font-mono font-bold cursor-pointer opacity-85 hover:opacity-100"
            >
              {checked ? '☑' : '☐'}
            </button>
            <button
              type="button"
              onClick={() => handleSelectOrViewMode(m.id)}
              title={`${m.label} 제안서 화면으로 전환`}
              className="pr-2 pl-0.5 py-1 font-bold text-xs cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
            >
              <span>{m.label}</span>
              {cnt >= 2 && (
                <span className="text-[10.5px] font-black opacity-90">
                  {cnt}안
                </span>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
};

export function formatComparisonCardPriceHierarchy(
  mode: QuoteMode,
  gSum: ReturnType<typeof calculateGeneralPurchaseSummary>,
  sSum: ReturnType<typeof calculateSubscriptionSummary>
): { mainLabel: string; mainAmount: string; subLine: string } {
  const sSurplus = getSubscriptionSurplusMeta(
    sSum.finalMonthlyFee,
    sSum.hiPlusPayoutMethod
  );
  const isMultiPhase = Boolean(
    (sSum.hasMultiPhaseFeel || sSum.isMixedPeriod) &&
      Array.isArray(sSum.phaseSegments) &&
      sSum.phaseSegments.length >= 2
  );

  const formatMonthlyDetail = (withPrefix: boolean): string => {
    const pfx = withPrefix ? '구독 ' : '';
    if (isMultiPhase) {
      return sSum.phaseSegments
        .slice(0, 2)
        .map((seg) =>
          seg.surplusFinalMonthly > 0
            ? `${seg.startMonth}~${seg.endMonth}개월 월 0원(+${seg.surplusFinalMonthly.toLocaleString()}원)`
            : `${seg.startMonth}~${seg.endMonth}개월 월 ${seg.effectiveFinalMonthly.toLocaleString()}원`
        )
        .join(' · ');
    }
    if (sSurplus.isSurplusZone) {
      return sSurplus.monthlySurplus > 0
        ? `${pfx}월 0원 (+월 ${sSurplus.monthlySurplus.toLocaleString()}원 입금)`
        : `${pfx}월 0원`;
    }
    return `${pfx}월 ${Math.max(0, sSum.finalMonthlyFee).toLocaleString()}원`;
  };

  if (mode === 'general') {
    return {
      mainLabel: '최종 체감가',
      mainAmount: `${gSum.rawNet.toLocaleString()}원`,
      subLine: `당일 실결제 ${gSum.payPrice.toLocaleString()}원`,
    };
  }

  if (mode === 'subscription') {
    const subTotalAmount =
      sSum.finalTotalFee < 0
        ? `0원 (+${Math.abs(sSum.finalTotalFee).toLocaleString()}원 입금)`
        : sSurplus.isSurplusZone && sSum.totalTermSurplus > 0 && sSum.finalTotalFee === 0
        ? `0원 (+${sSum.totalTermSurplus.toLocaleString()}원 입금)`
        : `${Math.max(0, sSum.finalTotalFee).toLocaleString()}원`;
    return {
      mainLabel: '최종 체감가',
      mainAmount: subTotalAmount,
      subLine: isMultiPhase
        ? `구독 ${formatMonthlyDetail(false)}`
        : `${formatMonthlyDetail(true)} (${sSum.periodLabel})`,
    };
  }

  const hybCombinedNet = gSum.rawNet + sSum.finalTotalFee;
  const hybTotalAmount =
    hybCombinedNet < 0
      ? `0원 (+${Math.abs(hybCombinedNet).toLocaleString()}원 입금)`
      : `${hybCombinedNet.toLocaleString()}원`;
  const hybSubMonthlyShort = isMultiPhase
    ? `구독 ${sSum.phaseSegments
        .slice(0, 2)
        .map((seg) =>
          seg.surplusFinalMonthly > 0
            ? `${seg.startMonth}~${seg.endMonth}M 월 0원`
            : `${seg.startMonth}~${seg.endMonth}M 월 ${seg.effectiveFinalMonthly.toLocaleString()}원`
        )
        .join('→')}`
    : sSurplus.isSurplusZone
    ? sSurplus.monthlySurplus > 0
      ? `구독 월 0원(+월 ${sSurplus.monthlySurplus.toLocaleString()}원)`
      : '구독 월 0원'
    : `구독 월 ${Math.max(0, sSum.finalMonthlyFee).toLocaleString()}원`;

  return {
    mainLabel: '최종 체감가',
    mainAmount: hybTotalAmount,
    subLine: `일반 일시불 ${gSum.rawNet.toLocaleString()}원 + ${hybSubMonthlyShort}`,
  };
}

export interface MultiModeTabSwitcherBannerProps {
  state: ProposalState;
  originState?: ProposalState;
  onSelectMode: (mode: QuoteMode) => void;
  onSelectModeAndPlan?: (mode: QuoteMode, planNum: number) => void;
  compact?: boolean;
}

export const MultiModeTabSwitcherBanner: React.FC<
  MultiModeTabSwitcherBannerProps
> = ({ state, originState, onSelectMode, onSelectModeAndPlan, compact = false }) => {
  const refState = originState || state;
  const compareModes = getActiveCompareModes(refState);
  if (compareModes.length < 2) return null;

  const getModeMeta = (m: QuoteMode, idx: number) => {
    const modeSummaries = getModePlanSummaries(refState, m);
    const validPlans = modeSummaries.filter((s) => s.hasData);
    const displayPlans = validPlans.length > 0 ? validPlans : modeSummaries.slice(0, 1);
    const activePlanIdx =
      state.quoteMode === m
        ? Math.min(
            displayPlans.length,
            Math.max(1, Math.floor(Number(state.activeGeneralPlan) || 1))
          ) - 1
        : Math.min(
            displayPlans.length,
            Math.max(1, Math.floor(Number(state.modeActivePlans?.[m]) || 1))
          ) - 1;
    const primaryData =
      displayPlans[activePlanIdx]?.data ||
      displayPlans[0]?.data ||
      resolveComparisonModePlanData(refState, m);

    const gSum = calculateGeneralPurchaseSummary(primaryData);
    const sSum = calculateSubscriptionSummary(primaryData);
    const hierarchy = formatComparisonCardPriceHierarchy(m, gSum, sSum);

    const planCount = displayPlans.length;
    const planBadge =
      planCount >= 2
        ? `방식 ${idx + 1} · ${planCount}개 안 (${displayPlans.map((p) => `${p.planNum}안`).join('·')})`
        : `방식 ${idx + 1}`;

    const title =
      m === 'general'
        ? '일반구매 설계'
        : m === 'subscription'
        ? `구독구매 (${sSum.periodLabel})`
        : '일반 + 구독 혼합';

    return {
      badge: planBadge,
      title,
      mainLabel: hierarchy.mainLabel,
      mainAmount: hierarchy.mainAmount,
      sub: hierarchy.subLine,
      displayPlans,
    };
  };

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-white/15 text-[#191F28] dark:text-[#F1F5F9] shadow-[0_2px_10px_rgba(25,31,40,0.05)] ${
        compact ? 'p-3 space-y-2' : 'p-3.5 space-y-2.5'
      } no-print`}
    >
      <div className="flex items-center justify-between text-xs font-bold gap-2 flex-wrap">
        <span className="text-[#191F28] dark:text-white flex items-center gap-1.5 font-extrabold">
          <Layers className="w-3.5 h-3.5 text-[#1B64DA] dark:text-[#60A5FA] shrink-0" />
          <span>구매 방식별 견적 비교 ({compareModes.length}종)</span>
        </span>
        <span className="text-[11px] font-semibold text-[#4E5968] dark:text-slate-300">
          방식 또는 1안·2안 버튼을 눌러 바로 전환
        </span>
      </div>
      <div
        className={`grid ${
          compareModes.length === 3
            ? 'grid-cols-1 min-[560px]:grid-cols-3'
            : 'grid-cols-1 min-[380px]:grid-cols-2'
        } gap-2`}
      >
        {compareModes.map((m, idx) => {
          const active = state.quoteMode === m;
          const meta = getModeMeta(m, idx);
          return (
            <div
              key={m}
              role="button"
              tabIndex={0}
              onClick={() => onSelectMode(m)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectMode(m);
                }
              }}
              className={`p-2.5 sm:p-3 rounded-xl text-left border-2 transition cursor-pointer schedule-tactile min-w-0 flex flex-col justify-between ${
                active
                  ? 'bg-[#FDFEFF] dark:bg-[#1E293B] text-[#191F28] dark:text-white border-[#191F28] dark:border-[#60A5FA] ring-1 ring-[#191F28]/10 shadow-[0_3px_12px_rgba(15,23,42,0.08)]'
                  : 'bg-[#F4F6F9] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100 border-[#CBD5E1] dark:border-white/10 hover:bg-white hover:border-[#1B64DA]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5 mb-0.5">
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10.5px] font-extrabold tracking-tight ${
                      active
                        ? 'bg-[#191F28] dark:bg-blue-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
                    }`}
                  >
                    {meta.badge}
                  </span>
                  {active ? (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#191F28] dark:bg-blue-600 text-[10px] font-black text-white whitespace-nowrap">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>열람중</span>
                    </span>
                  ) : (
                    <span className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                      눌러서 보기 →
                    </span>
                  )}
                </div>
                <div className="text-xs sm:text-[13px] font-extrabold text-[#191F28] dark:text-white break-keep leading-snug mt-0.5">
                  {meta.title}
                </div>

                {meta.displayPlans.length >= 2 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {meta.displayPlans.map((pEntry) => {
                      const theme = getPlanVisualTheme(pEntry.planNum);
                      const isPlanSelected =
                        active && (state.activeGeneralPlan || 1) === pEntry.planNum;
                      return (
                        <button
                          key={`${m}-pill-${pEntry.planNum}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSelectModeAndPlan) {
                              onSelectModeAndPlan(m, pEntry.planNum);
                            } else {
                              onSelectMode(m);
                            }
                          }}
                          style={
                            isPlanSelected
                              ? {
                                  backgroundColor: theme.accentHex,
                                  borderColor: theme.accentHex,
                                  color: '#FFFFFF',
                                }
                              : {
                                  backgroundColor: theme.softBgHex,
                                  borderColor: theme.softBorderHex,
                                  color: theme.textHex,
                                }
                          }
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-black transition cursor-pointer inline-flex items-center gap-1 ${
                            isPlanSelected ? 'shadow-xs' : 'hover:opacity-95'
                          }`}
                        >
                          <span>{pEntry.planNum}안</span>
                          {isPlanSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-2 pt-2 border-t border-[#E5E7EB] dark:border-slate-700/80">
                <div
                  data-testid={`mode-tab-main-${m}`}
                  className="text-[15px] sm:text-[17px] font-black tabular-nums tracking-tight break-keep leading-tight text-[#E60012] dark:text-[#FF4D5A]"
                >
                  <span className="text-[11px] font-extrabold mr-1 align-baseline whitespace-nowrap">
                    {meta.mainLabel}
                  </span>
                  <span className="whitespace-nowrap">{meta.mainAmount}</span>
                </div>
                <div
                  data-testid={`mode-tab-sub-${m}`}
                  className="text-[11px] sm:text-[11.5px] font-semibold mt-0.5 tabular-nums break-keep leading-snug text-[#4B5563] dark:text-slate-300"
                >
                  {meta.sub}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface MultiModeComparisonSectionProps {
  state: ProposalState;
  activeCustomer?: { id: string; name: string; phone?: string } | null;
  fmtCat: (raw?: string | null) => string;
  fmtModel: (raw?: string | null) => string;
}

export const MultiModeComparisonSection: React.FC<
  MultiModeComparisonSectionProps
> = () => {
  return null;
};
