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
    <div className="rounded-2xl bg-[#EFF6FF]/75 dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-800 p-3.5 sm:p-4 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-black text-[#1E40AF] dark:text-blue-300 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            36개월 매월 카드 명세서 흐름 (
            {lottePlanMeta.cardUsageMode === 'no_card'
              ? '카드 사용 안 함 · 무실적 상쇄형'
              : `월 ${lottePlanMeta.spendManwon}만원 카드 사용 · 추가할인형`}
            )
          </span>
        </span>
        {bd.woongjinSummary.totalAccounts > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-[#93C5FD] dark:border-blue-700 text-[#1D4ED8] dark:text-blue-300 text-[11px] font-extrabold">
            {bd.woongjinSummary.shortComboLabel}
          </span>
        )}
      </div>

      {lottePlanMeta.cardUsageMode === 'no_card' ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#DBEAFE] dark:border-slate-700 p-3 space-y-1.5 leading-relaxed break-keep">
          {lottePlanMeta.isPlanApplied && (
            <div className="flex items-center justify-between gap-2 font-bold text-[#374151] dark:text-slate-300">
              <span>① 결제 시 플랜 선할인 → 카드 미사용 월 청구금</span>
              <span className="font-mono tabular-nums font-extrabold text-[#DC2626] whitespace-nowrap">
                월 +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원 청구
              </span>
            </div>
          )}
          {bd.woongjinSummary.totalAccounts > 0 && (
            <div className="flex items-center justify-between gap-2 font-bold text-[#1D4ED8] dark:text-blue-300">
              <span>② Hi웅진플랜 36개월 자동 청구할인</span>
              <span className="font-mono tabular-nums font-extrabold whitespace-nowrap">
                월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원 청구할인
              </span>
            </div>
          )}
          <p className="pt-1.5 border-t border-[#E5E7EB] dark:border-slate-800 text-[11px] font-semibold text-[#191F28] dark:text-slate-200">
            {bd.woongjinSummary.totalAccounts === 0
              ? `⚠️ 프리드 미적용 상태에서 카드를 사용하지 않으면 선할인금(${bd.scheduledPlanPreDiscount.toLocaleString()}원)이 매월 +${bd.scheduledPlanMonthlyCharge.toLocaleString()}원씩 다시 청구됩니다.`
              : bd.extraMonthlyNeedBillInNoCard > 0
              ? `✅ 플랜 미사용 청구금(월 +${bd.scheduledPlanMonthlyCharge.toLocaleString()}원)을 0원으로 전액 상쇄하고도 매월 -${bd.extraMonthlyNeedBillInNoCard.toLocaleString()}원 추가 청구할인이 남습니다. (※ 청구할인 전용·캐시백 불가이므로 초과분은 할부금 등 월 카드 청구액 한도 내 차감)`
              : bd.unoffsetMonthlyChargeInNoCard === 0
              ? `✅ 카드를 쓰지 않아 매월 청구되는 +${bd.scheduledPlanMonthlyCharge.toLocaleString()}원이 Hi웅진플랜 청구할인(-${bd.scheduledWoongjinMonthly.toLocaleString()}원)으로 0원 상쇄되어, 실적 부담 없이 선할인 혜택을 그대로 받으십니다.`
              : `ℹ️ 매월 청구금(+${bd.scheduledPlanMonthlyCharge.toLocaleString()}원) 중 -${bd.scheduledWoongjinMonthly.toLocaleString()}원이 청구할인되어 차액 월 ${bd.unoffsetMonthlyChargeInNoCard.toLocaleString()}원만 청구됩니다.`}
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#DBEAFE] dark:border-slate-700 p-3 space-y-1.5 leading-relaxed break-keep">
          {lottePlanMeta.isPlanApplied && (
            <div className="flex items-center justify-between gap-2 font-bold text-[#059669] dark:text-emerald-400">
              <span>
                ① 월 {lottePlanMeta.spendManwon}만원 사용으로 플랜 선할인 유지 (월 청구 면제)
              </span>
              <span className="font-mono tabular-nums font-extrabold whitespace-nowrap">
                -{bd.rawPlanPreDiscount.toLocaleString()}원
              </span>
            </div>
          )}
          {bd.woongjinSummary.totalAccounts > 0 && (
            <div className="flex items-center justify-between gap-2 font-bold text-[#1D4ED8] dark:text-blue-300">
              <span>② 카드 결제대금에서 Hi웅진플랜 추가 청구할인 (36개월)</span>
              <span className="font-mono tabular-nums font-extrabold whitespace-nowrap">
                월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원 (총 -
                {bd.scheduledWoongjinTotal.toLocaleString()}원)
              </span>
            </div>
          )}
        </div>
      )}

      {bd.woongjinSummary.totalAccounts > 0 && (
        <div className="rounded-xl bg-[#F0FDFA]/90 dark:bg-teal-950/40 border border-[#0F766E]/35 px-3 py-2.5 flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-bold text-[#115E59] dark:text-teal-200 break-keep">
            Hi웅진플랜 만기 100% 환급: 1~90회 납입 + 30개월 0원 거치 후 120개월 만기 시{' '}
            <strong className="text-[#0F766E] dark:text-teal-300 font-mono tabular-nums whitespace-nowrap">
              {bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 전액 환급
            </strong>{' '}
            (미이용 시)
          </span>
          <span className="font-extrabold text-[#0F766E] dark:text-teal-300 font-mono tabular-nums whitespace-nowrap">
            프리드 월 {bd.woongjinSummary.totalMonthlyDeposit.toLocaleString()}원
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
    <div className="rounded-xl border border-[#E5E8EB] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#0B1120] p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <div className="text-xs font-black text-[#191F28] dark:text-white flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#E60012] dark:text-rose-400 shrink-0" />
            <span>롯데 플랜 · 웅진플랜프리드(Hi웅진플랜) 비교</span>
          </div>
          <p className="text-[11px] font-medium text-[#8B95A1] dark:text-slate-400 mt-0.5 break-keep">
            카드 사용 여부와 구좌 수(최대 {MAX_FREED_ACCOUNTS}구좌 · 36개월 청구할인 전용)를 눌러 비교해 보세요
          </p>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full border text-[11.5px] font-black font-mono tabular-nums whitespace-nowrap ${
            woongjinSummary.totalAccounts >= MAX_FREED_ACCOUNTS
              ? 'bg-[#FFF1F2] dark:bg-rose-950/60 border-[#FECDD3] dark:border-rose-700 text-[#E60012] dark:text-rose-300'
              : 'bg-white dark:bg-[#131C2E] border-[#D1D6DB] dark:border-white/10 text-[#191F28] dark:text-white'
          }`}
        >
          {woongjinSummary.totalAccounts}/{MAX_FREED_ACCOUNTS}구좌
        </span>
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSelectCardUsageMode('use_card')}
          className={`p-2.5 rounded-xl border-2 text-left transition cursor-pointer ${
            lottePlanMeta.cardUsageMode === 'use_card'
              ? 'bg-[#EFF6FF] dark:bg-blue-950/45 border-[#1B64DA] dark:border-[#60A5FA]'
              : 'bg-white dark:bg-[#131C2E] border-[#E5E8EB] dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-black text-[#191F28] dark:text-white">
              💳 카드 사용하는 경우
            </span>
            {lottePlanMeta.cardUsageMode === 'use_card' && (
              <Check className="w-3.5 h-3.5 text-[#1B64DA] dark:text-[#60A5FA] shrink-0 stroke-[3]" />
            )}
          </div>
          <p className="text-[10.5px] font-semibold text-[#4E5968] dark:text-slate-300 mt-0.5 break-keep">
            {lottePlanMeta.isPlanApplied
              ? `월 ${lottePlanMeta.spendManwon}만 사용 · 선할인 유지 + 추가 청구할인`
              : '매월 카드 사용대금에서 청구할인'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectCardUsageMode('no_card')}
          className={`p-2.5 rounded-xl border-2 text-left transition cursor-pointer ${
            lottePlanMeta.cardUsageMode === 'no_card'
              ? 'bg-[#FFF1F2] dark:bg-rose-950/45 border-[#E60012] dark:border-rose-400'
              : 'bg-white dark:bg-[#131C2E] border-[#E5E8EB] dark:border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-black text-[#191F28] dark:text-white">
              🛡️ 카드 사용 안 하는 경우
            </span>
            {lottePlanMeta.cardUsageMode === 'no_card' && (
              <Check className="w-3.5 h-3.5 text-[#E60012] dark:text-rose-400 shrink-0 stroke-[3]" />
            )}
          </div>
          <p className="text-[10.5px] font-semibold text-[#4E5968] dark:text-slate-300 mt-0.5 break-keep">
            실적 미사용 월 청구금을 프리드 청구할인으로 상쇄
          </p>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={onResetOrigin}
          className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/50 border border-[#BFDBFE] dark:border-blue-800 text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-300 cursor-pointer"
        >
          상담사 추천안 복원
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
            className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 cursor-pointer"
          >
            현재 플랜 1:1 상쇄 맞춤
          </button>
        )}
        {woongjinSummary.totalAccounts > 0 && (
          <button
            type="button"
            onClick={() => onSetWoongjinCounts({ hi72: 0, hi90: 0, hi108: 0 })}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-white/10 text-[11px] font-bold text-[#4E5968] dark:text-slate-300 cursor-pointer"
          >
            프리드 해제(0구좌)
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
              className={`rounded-lg border p-2.5 flex flex-row min-[420px]:flex-col items-center min-[420px]:items-stretch justify-between gap-2 ${
                cnt > 0
                  ? 'bg-white dark:bg-[#131C2E] border-[#1B64DA] dark:border-[#60A5FA] shadow-2xs'
                  : 'bg-white/80 dark:bg-[#131C2E]/70 border-[#E5E8EB] dark:border-white/10'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-black text-[#191F28] dark:text-white leading-snug">
                  {plan.buttonLabel}
                </div>
                <div className="text-[11px] font-extrabold text-[#E60012] dark:text-rose-400 font-mono tabular-nums whitespace-nowrap mt-0.5">
                  월 -{(plan.monthlySupport36 / 1000).toLocaleString()}천원 (총{' '}
                  {plan.totalSupport / 10000}만)
                </div>
                <div className="text-[10px] font-semibold text-[#8B95A1] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  납입 월 {(plan.monthlyDeposit1to90 / 10000).toLocaleString()}만
                </div>
              </div>
              <div className="flex items-center justify-between gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={cnt === 0}
                  onClick={() => onAdjustWoongjin(plan.id, -1)}
                  aria-label={`${plan.buttonLabel} 구좌 감소`}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#F2F4F6] dark:bg-[#1E293B] border border-[#E5E8EB] dark:border-white/10 font-black text-sm flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  −
                </button>
                <span className="text-xs font-black font-mono tabular-nums min-w-[1.25rem] text-center">
                  {cnt}
                </span>
                <button
                  type="button"
                  disabled={!canAdd}
                  onClick={() => onAdjustWoongjin(plan.id, 1)}
                  aria-label={`${plan.buttonLabel} 구좌 추가`}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#191F28] dark:bg-[#1B64DA] text-white font-black text-sm flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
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
