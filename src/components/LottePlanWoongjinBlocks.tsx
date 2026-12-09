import React from 'react';
import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import {
  calculateLottePlanBillingBreakdown,
  calculateWoongjinPlanFreedSummary,
  getLottePlanQuoteMeta,
  getRecommendedWoongjinCountsForSpend,
  HiPlusCounts,
  HiPlusKey,
  LottePlanCardUsageMode,
  MAX_FREED_ACCOUNTS,
  ProposalState,
  WOONGJIN_PLAN_FREED_PLANS,
} from '../types/proposal';

export const LottePlanMonthlyFlowSheetBox: React.FC<{
  simState: ProposalState;
  payPrice: number;
}> = ({ simState, payPrice }) => {
  const lottePlanMeta = getLottePlanQuoteMeta(simState);
  if (!lottePlanMeta.isLottePlan) return null;

  const bd = calculateLottePlanBillingBreakdown({
    cardPayAmount: payPrice,
    isPlanServiceApplied: lottePlanMeta.isPlanApplied,
    selectedSpend: lottePlanMeta.spendManwon || 120,
    selectedMonths: lottePlanMeta.months || 36,
    cardUsageMode: lottePlanMeta.cardUsageMode,
    woongjinCounts: lottePlanMeta.woongjinCounts,
  });

  if (
    bd.woongjinSummary.totalAccounts === 0 &&
    lottePlanMeta.cardUsageMode !== 'no_card'
  ) {
    return null;
  }

  return (
    <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-[#E5E7EB] dark:border-slate-700">
        <span className="font-extrabold text-[#111827] dark:text-slate-100 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
          <span>
            36개월 명세서 흐름 (
            {lottePlanMeta.cardUsageMode === 'no_card'
              ? '카드 미사용 상쇄형'
              : `월 ${lottePlanMeta.spendManwon}만 사용형`}
            )
          </span>
        </span>
        {bd.woongjinSummary.totalAccounts > 0 && (
          <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-600 text-[#111827] dark:text-slate-200 text-[11px] font-bold whitespace-nowrap">
            웅진프리드 상조결합 · {bd.woongjinSummary.shortComboLabel}
          </span>
        )}
      </div>

      {lottePlanMeta.cardUsageMode === 'no_card' ? (
        <div className="rounded-[4px] bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 p-3 space-y-1.5 leading-snug break-keep">
          {lottePlanMeta.isPlanApplied && (
            <div className="ledger-row font-semibold text-[#374151] dark:text-slate-300">
              <span className="ledger-row-label">① 플랜 미사용 월 청구금</span>
              <span className="ledger-row-value font-mono font-bold text-[#111827] dark:text-slate-100">
                월 +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원
              </span>
            </div>
          )}
          {bd.woongjinSummary.totalAccounts > 0 && (
            <div className="ledger-row font-semibold text-[#374151] dark:text-slate-300">
              <span className="ledger-row-label">
                ② Hi웅진플랜(웅진프리드 상조결합) 36개월 청구할인
              </span>
              <span className="ledger-row-value font-mono font-bold text-[#111827] dark:text-slate-100">
                월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원
              </span>
            </div>
          )}
          <p className="pt-1.5 border-t border-[#E5E7EB] dark:border-slate-800 text-[11px] font-medium text-[#374151] dark:text-slate-300">
            {bd.woongjinSummary.totalAccounts === 0
              ? `※ 프리드 미적용·카드 미사용 시 선할인금이 매월 +${bd.scheduledPlanMonthlyCharge.toLocaleString()}원 청구됩니다.`
              : bd.extraMonthlyNeedBillInNoCard > 0
              ? `※ 미사용 청구금을 0원 상쇄 후 월 -${bd.extraMonthlyNeedBillInNoCard.toLocaleString()}원 추가 청구할인 (월 청구액 한도 내 차감 · 현금 캐시백 불가)`
              : bd.unoffsetMonthlyChargeInNoCard === 0
              ? `※ 미사용 월 청구금(+${bd.scheduledPlanMonthlyCharge.toLocaleString()}원)이 청구할인으로 0원 전액 상쇄됩니다.`
              : `※ 청구할인 차감 후 잔여 월 ${bd.unoffsetMonthlyChargeInNoCard.toLocaleString()}원만 청구됩니다.`}
          </p>
        </div>
      ) : (
        <div className="rounded-[4px] bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 p-3 space-y-1.5 leading-snug break-keep">
          {lottePlanMeta.isPlanApplied && (
            <div className="ledger-row font-semibold text-[#374151] dark:text-slate-300">
              <span className="ledger-row-label">
                ① 월 {lottePlanMeta.spendManwon}만 사용 선할인 유지
              </span>
              <span className="ledger-row-value font-mono font-bold text-[#111827] dark:text-slate-100">
                -{bd.rawPlanPreDiscount.toLocaleString()}원
              </span>
            </div>
          )}
          {bd.woongjinSummary.totalAccounts > 0 && (
            <div className="ledger-row font-semibold text-[#374151] dark:text-slate-300">
              <span className="ledger-row-label">
                ② Hi웅진플랜(웅진프리드 상조결합) 36개월 추가 청구할인
              </span>
              <span className="ledger-row-value font-mono font-bold text-[#111827] dark:text-slate-100">
                월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원
              </span>
            </div>
          )}
        </div>
      )}

      {bd.woongjinSummary.totalAccounts > 0 && (
        <div className="rounded-[4px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-3 py-2 flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-semibold text-[#374151] dark:text-slate-200 break-keep">
            ↳ [위 청구할인 조건] 웅진프리드 별도 납입 · 120개월 만기 시{' '}
            <strong className="text-[#1D4ED8] dark:text-blue-300 font-extrabold font-mono tabular-nums whitespace-nowrap">
              {bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 100% 환급
            </strong>{' '}
            (상조 미이용 시)
          </span>
          <span className="font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums whitespace-nowrap">
            별도 납입 월 {bd.woongjinSummary.totalMonthlyDeposit.toLocaleString()}원
          </span>
        </div>
      )}
    </div>
  );
};

export const LottePlanViewerSimulatorBox: React.FC<{
  simState: ProposalState;
  onSelectCardUsageMode: (mode: LottePlanCardUsageMode) => void;
  onSetWoongjinCounts: (counts: HiPlusCounts) => void;
  onAdjustWoongjin: (key: HiPlusKey, delta: number) => void;
  onResetOrigin: () => void;
}> = ({
  simState,
  onSelectCardUsageMode,
  onSetWoongjinCounts,
  onAdjustWoongjin,
  onResetOrigin,
}) => {
  const lottePlanMeta = getLottePlanQuoteMeta(simState);
  const woongjinSummary = calculateWoongjinPlanFreedSummary(
    lottePlanMeta.woongjinCounts,
    false
  );

  return (
    <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-[#0B1120] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <div className="text-xs font-extrabold text-[#111827] dark:text-white flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#374151] dark:text-slate-300 shrink-0" />
            <span>롯데 플랜 · Hi웅진플랜(웅진프리드 상조결합) 조건 비교</span>
          </div>
          <p className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 break-keep">
            카드 사용 여부 및 상조결합 구좌 수(최대 {MAX_FREED_ACCOUNTS}구좌 · 120개월 만기 100% 환급) 비교
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-[3px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-[11.5px] font-bold font-mono tabular-nums whitespace-nowrap text-[#111827] dark:text-white">
          {woongjinSummary.totalAccounts}/{MAX_FREED_ACCOUNTS}구좌
        </span>
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSelectCardUsageMode('use_card')}
          className={`p-2.5 rounded-[4px] border text-left transition cursor-pointer ${
            lottePlanMeta.cardUsageMode === 'use_card'
              ? 'bg-white dark:bg-slate-800 border-2 border-[#111827] dark:border-blue-400'
              : 'bg-white dark:bg-[#131C2E] border-[#D1D5DB] dark:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-extrabold text-[#111827] dark:text-white">
              카드 사용하는 경우
            </span>
            {lottePlanMeta.cardUsageMode === 'use_card' && (
              <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 shrink-0 stroke-[3]" />
            )}
          </div>
          <p className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-300 mt-0.5 break-keep">
            {lottePlanMeta.isPlanApplied
              ? `월 ${lottePlanMeta.spendManwon}만 사용 · 선할인 유지 + 추가할인`
              : '매월 카드 대금에서 청구할인'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectCardUsageMode('no_card')}
          className={`p-2.5 rounded-[4px] border text-left transition cursor-pointer ${
            lottePlanMeta.cardUsageMode === 'no_card'
              ? 'bg-white dark:bg-slate-800 border-2 border-[#111827] dark:border-blue-400'
              : 'bg-white dark:bg-[#131C2E] border-[#D1D5DB] dark:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-extrabold text-[#111827] dark:text-white">
              카드 사용 안 하는 경우
            </span>
            {lottePlanMeta.cardUsageMode === 'no_card' && (
              <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 shrink-0 stroke-[3]" />
            )}
          </div>
          <p className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-300 mt-0.5 break-keep">
            미사용 월 청구금을 프리드 청구할인으로 상쇄
          </p>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={onResetOrigin}
          className="px-2.5 py-1 rounded-[4px] bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-bold text-[#111827] dark:text-slate-200 cursor-pointer"
        >
          추천안 복원
        </button>
        {lottePlanMeta.isPlanApplied && (
          <button
            type="button"
            onClick={() =>
              onSetWoongjinCounts(
                getRecommendedWoongjinCountsForSpend(
                  lottePlanMeta.spendManwon || 120
                )
              )
            }
            className="px-2.5 py-1 rounded-[4px] bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-bold text-[#111827] dark:text-slate-200 cursor-pointer"
          >
            1:1 상쇄 맞춤
          </button>
        )}
        {woongjinSummary.totalAccounts > 0 && (
          <button
            type="button"
            onClick={() => onSetWoongjinCounts({ hi72: 0, hi90: 0, hi108: 0 })}
            className="px-2.5 py-1 rounded-[4px] bg-white dark:bg-[#131C2E] border border-[#D1D5DB] dark:border-slate-700 text-[11px] font-semibold text-[#4B5563] dark:text-slate-300 cursor-pointer"
          >
            0구좌 해제
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
        {WOONGJIN_PLAN_FREED_PLANS.map((plan) => {
          const cnt = lottePlanMeta.woongjinCounts[plan.id] || 0;
          const canAdd = woongjinSummary.totalAccounts < MAX_FREED_ACCOUNTS;
          return (
            <div
              key={plan.id}
              className={`rounded-[4px] border p-2.5 flex flex-row min-[420px]:flex-col items-center min-[420px]:items-stretch justify-between gap-2 ${
                cnt > 0
                  ? 'bg-white dark:bg-[#131C2E] border-[#111827] dark:border-blue-400'
                  : 'bg-white dark:bg-[#131C2E]/80 border-[#E5E7EB] dark:border-slate-700'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#111827] dark:text-white leading-snug">
                  {plan.buttonLabel}
                </div>
                <div className="text-[11px] font-bold text-[#111827] dark:text-slate-200 font-mono tabular-nums whitespace-nowrap mt-0.5">
                  월 -{(plan.monthlySupport36 / 1000).toLocaleString()}천원 (총{' '}
                  {plan.totalSupport / 10000}만)
                </div>
                <div className="text-[10px] font-medium text-[#6B7280] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  별도 납입 월 {(plan.monthlyDeposit1to90 / 10000).toLocaleString()}만
                </div>
              </div>
              <div className="flex items-center justify-between gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={cnt === 0}
                  onClick={() => onAdjustWoongjin(plan.id, -1)}
                  aria-label={`${plan.buttonLabel} 구좌 감소`}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#D1D5DB] dark:border-slate-700 font-bold text-sm flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  −
                </button>
                <span className="text-xs font-extrabold font-mono tabular-nums min-w-[1.25rem] text-center">
                  {cnt}
                </span>
                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => onAdjustWoongjin(plan.id, 1)}
                  aria-label={`${plan.buttonLabel} 구좌 추가`}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-[4px] bg-[#111827] dark:bg-blue-600 text-white font-bold text-sm flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
