import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarClock,
  Check,
  CreditCard,
  ListOrdered,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildLottePlanStorySummary,
  calculateLottePlanBillingBreakdown,
  calculateWoongjinPlanFreedSummary,
  GeneralPlanData,
  getLottePlanQuoteMeta,
  getRecommendedWoongjinCountsForSpend,
  HiPlusCounts,
  HiPlusKey,
  LOTTE_PLAN_INSTALLMENT_OPTIONS,
  LottePlanCardUsageMode,
  LottePlanInstallmentMonths,
  LottePlanInstallmentScheduleBreakdown,
  MAX_FREED_ACCOUNTS,
  ProposalState,
  WOONGJIN_PLAN_FREED_PLANS,
} from '../types/proposal';
import { SpringNumberFlow } from './SpringNumberFlow';

export const LottePlanInstallmentPopupModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  schedule: LottePlanInstallmentScheduleBreakdown;
  cardUsageMode?: LottePlanCardUsageMode;
}> = ({ isOpen, onClose, schedule, cardUsageMode = 'use_card' }) => {
  if (!isOpen) return null;

  const showNoCardColumn = schedule.applyNoCardMonthlyCharge;
  const colCount = showNoCardColumn ? 5 : 4;

  const modalNode = (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`롯데 플랜 ${schedule.installmentLabel} 월별 청구 내역`}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#111827] dark:border-t-blue-500 shadow-2xl overflow-hidden text-[#111827] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-800/80 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-md bg-[#111827] dark:bg-blue-600 text-white flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                롯데 플랜 {schedule.installmentLabel} · 월별 청구 금액 상세표
              </h3>
              <p className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                {showNoCardColumn
                  ? `1차 5% 할인 → ${
                      schedule.isInstallment
                        ? `${schedule.installmentMonths}개월 분할`
                        : '일시불'
                    } → 플랜 할인 + 미사용 월 ${schedule.activeMonthlyNonUsageCharge.toLocaleString()}원 자동 반영`
                  : `1차 5% 청구할인 우선 적용 → ${schedule.installmentMonths}개월 할부 분할 → 플랜 할인 차감`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="월별 청구 내역 닫기"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto overscroll-contain space-y-3.5 text-xs">
          {/* 계산 순서 안내 박스 */}
          <div className="rounded-lg bg-[#F8FAFC] dark:bg-slate-900/80 border border-[#E5E7EB] dark:border-slate-700 p-3 space-y-1.5 leading-snug break-keep">
            <div className="ledger-row">
              <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                ① 당일 카드 결제원금
              </span>
              <span className="ledger-row-value font-mono tabular-nums font-extrabold text-[#111827] dark:text-white">
                {schedule.cardPayAmount.toLocaleString()}원
              </span>
            </div>
            <div className="ledger-row">
              <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                ② 1차 5% 청구할인 우선 차감 (최대 5만원)
              </span>
              <span className="ledger-row-value font-mono tabular-nums font-bold text-[#111827] dark:text-slate-200">
                -{schedule.applied5pDiscount.toLocaleString()}원 → 잔여{' '}
                {schedule.principalAfter5p.toLocaleString()}원
              </span>
            </div>
            <div className="ledger-row">
              <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
                ③ 플랜 약정 청구할인 총액
                {schedule.planTotalMonths > 0
                  ? ` (월 ${schedule.planSpendManwon}만 × ${schedule.planTotalMonths}개월)`
                  : ''}
              </span>
              <span className="ledger-row-value font-mono tabular-nums font-extrabold text-[#1D4ED8] dark:text-blue-300">
                -{schedule.planPreDiscount.toLocaleString()}원
              </span>
            </div>
            {showNoCardColumn && (
              <div className="ledger-row">
                <span className="ledger-row-label font-semibold text-[#DC2626] dark:text-red-400">
                  ④ Hi웅진플랜 미가입 · 카드 미사용 월 청구금 ({schedule.planTotalMonths}개월)
                </span>
                <span className="ledger-row-value font-mono tabular-nums font-extrabold text-[#DC2626] dark:text-red-400">
                  월 +{schedule.activeMonthlyNonUsageCharge.toLocaleString()}원
                </span>
              </div>
            )}
            {schedule.isInstallment && schedule.planPreDiscount > 0 && (
              <p className="pt-1.5 border-t border-[#E5E7EB] dark:border-slate-700 text-[11px] font-semibold text-[#1E40AF] dark:text-blue-300">
                {showNoCardColumn
                  ? schedule.firstMonthInstallmentOnlyBill === 0 &&
                    schedule.firstMonthBaseInstallment > 0
                    ? `✓ 첫 달 할부금(${schedule.firstMonthBaseInstallment.toLocaleString()}원)은 플랜 선할인으로 0원 상쇄되나, Hi웅진플랜 미가입·카드 미사용 설정에 따라 월 미사용 청구금(+${schedule.activeMonthlyNonUsageCharge.toLocaleString()}원)이 자동 합산되어 청구됩니다.`
                    : `✓ 첫 달 할부금에서 플랜 할인(-${schedule.firstMonthPlanDiscount.toLocaleString()}원) 차감 후, Hi웅진플랜 미가입·카드 미사용 월 청구금(+${schedule.activeMonthlyNonUsageCharge.toLocaleString()}원)이 매월 자동 반영됩니다.`
                  : schedule.firstMonthActualBill === 0 &&
                    schedule.firstMonthBaseInstallment > 0
                  ? `✓ 첫 달 할부금(${schedule.firstMonthBaseInstallment.toLocaleString()}원)이 플랜 신청 할인금(${schedule.planPreDiscount.toLocaleString()}원)보다 적어 첫 달은 0원 청구되며, 남은 플랜 할인금(${schedule.remainingPlanDiscountAfterFirst.toLocaleString()}원)이 나머지 ${
                      schedule.installmentMonths - 1
                    }개월 동안 매월 청구할인으로 차감됩니다.`
                  : `✓ 첫 달(1회차) 할부금에서 플랜 신청 할인금(-${schedule.firstMonthPlanDiscount.toLocaleString()}원)이 전액 우선 차감됩니다.`}
              </p>
            )}
          </div>

          {/* 월별 청구 테이블 (+ 하단 남은 약정 기간 청구 안내 통합) */}
          <div className="rounded-lg border border-[#D1D5DB] dark:border-slate-700 overflow-x-auto">
            <table className="w-full text-left border-collapse text-[10.5px] sm:text-xs">
              <thead>
                <tr className="bg-[#111827] dark:bg-slate-800 text-white text-[10px] sm:text-[11px]">
                  <th className="py-2 px-1.5 sm:px-2.5 font-bold break-keep">청구 회차</th>
                  <th className="py-2 px-1.5 sm:px-2.5 font-bold text-right break-keep">
                    5%차감 할부금
                  </th>
                  <th className="py-2 px-1.5 sm:px-2.5 font-bold text-right break-keep">
                    플랜 청구할인
                  </th>
                  {showNoCardColumn && (
                    <th className="py-2 px-1.5 sm:px-2.5 font-bold text-right break-keep text-red-200">
                      미사용 청구금
                    </th>
                  )}
                  <th className="py-2 px-1.5 sm:px-2.5 font-bold text-right break-keep">
                    실제 청구금
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 bg-white dark:bg-[#131C2E]">
                {schedule.rows.map((row) => (
                  <tr
                    key={row.monthIndex}
                    className={
                      row.monthIndex === 1
                        ? 'bg-[#EFF6FF]/60 dark:bg-blue-950/30'
                        : ''
                    }
                  >
                    <td className="py-2 px-1.5 sm:px-2.5 font-bold text-[#111827] dark:text-slate-100 break-keep">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5">
                        <span>{row.label}</span>
                        {row.isFirstMonthZeroBilled ? (
                          <span className="self-start px-1 py-0.5 rounded bg-[#1D4ED8] text-white text-[9.5px] font-extrabold whitespace-nowrap">
                            0원 청구
                          </span>
                        ) : (
                          showNoCardColumn &&
                          row.isFirstMonthInstallmentZero && (
                            <span className="self-start px-1 py-0.5 rounded bg-[#FEE2E2] dark:bg-red-950 text-[#DC2626] dark:text-red-300 text-[9.5px] font-extrabold whitespace-nowrap">
                              할부 0원+미사용
                            </span>
                          )
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums font-semibold text-[#374151] dark:text-slate-300 whitespace-nowrap">
                      {row.baseInstallment.toLocaleString()}원
                    </td>
                    <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums font-bold text-[#1D4ED8] dark:text-blue-300 whitespace-nowrap">
                      {row.planBillingDiscount > 0
                        ? `-${row.planBillingDiscount.toLocaleString()}원`
                        : '0원'}
                    </td>
                    {showNoCardColumn && (
                      <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums font-bold text-[#DC2626] dark:text-red-400 whitespace-nowrap">
                        +{row.noCardMonthlyCharge.toLocaleString()}원
                      </td>
                    )}
                    <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums font-black text-[#111827] dark:text-white whitespace-nowrap">
                      {row.actualBilledAmount.toLocaleString()}원
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#F8FAFC] dark:bg-slate-800/90 border-t-2 border-[#111827] dark:border-slate-600 font-extrabold">
                  <td className="py-2 px-1.5 sm:px-2.5 text-[#111827] dark:text-white break-keep">
                    {showNoCardColumn && schedule.hasRemainingPlanPeriodInfo
                      ? `1~${schedule.installmentMonths}회차 소계 (${schedule.installmentLabel})`
                      : `합계 (${schedule.installmentLabel})`}
                  </td>
                  <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums text-[#374151] dark:text-slate-300 whitespace-nowrap">
                    {schedule.principalAfter5p.toLocaleString()}원
                  </td>
                  <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums text-[#1D4ED8] dark:text-blue-300 whitespace-nowrap">
                    -{schedule.appliedPlanDiscountOnInstallments.toLocaleString()}원
                  </td>
                  {showNoCardColumn && (
                    <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums text-[#DC2626] dark:text-red-400 whitespace-nowrap">
                      +{schedule.totalInstallmentPeriodNoCardCharge.toLocaleString()}원
                    </td>
                  )}
                  <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums text-xs sm:text-sm font-black text-[#1D4ED8] dark:text-blue-300 whitespace-nowrap">
                    {schedule.totalActualBilled.toLocaleString()}원
                  </td>
                </tr>

                {/* 월예시표 하단: 할부 종료 후 남은 약정 기간(플랜 종류별 12/24/36M) 카드 미사용·프리드 미가입 청구 안내 */}
                {schedule.hasRemainingPlanPeriodInfo &&
                  schedule.remainingPlanMonths > 0 &&
                  (showNoCardColumn ? (
                    <>
                      <tr className="bg-[#FEF2F2] dark:bg-red-950/30 border-t border-[#FECACA] dark:border-red-900/60">
                        <td
                          colSpan={colCount - 1}
                          className="py-2 px-1.5 sm:px-2.5 font-bold text-[#991B1B] dark:text-red-300 break-keep leading-snug"
                        >
                          <div>
                            남은 약정 기간 ({schedule.remainingPlanStartMonth}~
                            {schedule.remainingPlanEndMonth}회차 · 잔여{' '}
                            {schedule.remainingPlanMonths}개월) 미사용 청구금
                          </div>
                          <div className="text-[10px] font-medium text-[#B91C1C] dark:text-red-400 font-mono tabular-nums">
                            카드 미사용 · Hi웅진플랜 미가입: 월 +
                            {schedule.remainingPlanMonthlyChargeIfNoCard.toLocaleString()}
                            원 × {schedule.remainingPlanMonths}개월
                          </div>
                        </td>
                        <td className="py-2 px-1.5 sm:px-2.5 text-right font-mono tabular-nums font-black text-[#DC2626] dark:text-red-300 whitespace-nowrap">
                          +{schedule.remainingPlanTotalChargeIfNoCard.toLocaleString()}원
                        </td>
                      </tr>
                      <tr className="bg-[#111827] dark:bg-slate-900 text-white font-extrabold">
                        <td
                          colSpan={colCount - 1}
                          className="py-2.5 px-1.5 sm:px-2.5 break-keep"
                        >
                          1~{schedule.planTotalMonths}회차 ({schedule.planTotalMonths}개월 약정 전체) 총 실제 청구액
                        </td>
                        <td className="py-2.5 px-1.5 sm:px-2.5 text-right font-mono tabular-nums text-xs sm:text-sm font-black text-blue-300 whitespace-nowrap">
                          {schedule.fullPlanTermActualBilled.toLocaleString()}원
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr className="bg-[#FFFBEB] dark:bg-amber-950/25 border-t border-[#FDE68A] dark:border-amber-800/60">
                      <td
                        colSpan={colCount}
                        className="py-2.5 px-2 sm:px-3 text-[10.5px] sm:text-[11px] text-[#78350F] dark:text-amber-200 break-keep leading-snug space-y-0.5"
                      >
                        <div className="font-extrabold text-[#92400E] dark:text-amber-100">
                          ※ 할부 종료 후 남은 약정 기간 ({schedule.remainingPlanStartMonth}~
                          {schedule.remainingPlanEndMonth}회차 · 잔여{' '}
                          {schedule.remainingPlanMonths}개월) 청구 안내
                        </div>
                        <div>
                          • 월 {schedule.planSpendManwon}만원 카드 사용실적 충족 시:{' '}
                          <strong className="font-extrabold">남은 기간 추가 청구 0원</strong>
                        </div>
                        <div>
                          • 남은 기간 카드 사용실적이 없거나 Hi웅진플랜 미가입 시:{' '}
                          <strong className="font-mono tabular-nums font-extrabold text-[#DC2626] dark:text-red-300">
                            월 +{schedule.remainingPlanMonthlyChargeIfNoCard.toLocaleString()}원 ×{' '}
                            {schedule.remainingPlanMonths}개월 = 총 +
                            {schedule.remainingPlanTotalChargeIfNoCard.toLocaleString()}원
                          </strong>{' '}
                          청구
                        </div>
                      </td>
                    </tr>
                  ))}
              </tfoot>
            </table>
          </div>

          {schedule.carryOverPlanCredit > 0 && (
            <div className="rounded-lg bg-[#EFF6FF] dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800 px-3 py-2 text-[11px] font-semibold text-[#1E40AF] dark:text-blue-200 break-keep">
              ※ 할부원금 전액을 0원으로 차감하고 남은 플랜 할인 잔여분{' '}
              <strong className="font-mono tabular-nums font-extrabold">
                {schedule.carryOverPlanCredit.toLocaleString()}원
              </strong>
              은 이후 카드 이용 청구대금에서 이월 할인됩니다.
            </div>
          )}

          {cardUsageMode === 'no_card' &&
            schedule.hasPreedApplied &&
            schedule.planPreDiscount > 0 && (
              <div className="rounded-lg bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3 py-2 text-[11px] font-medium text-[#4B5563] dark:text-slate-300 break-keep">
                ※ 카드 미사용 선택 시 위 할부 기간에는 선할인이 먼저 적용되며, 약정 기간 매월 발생하는 미사용 청구금은 선택한 Hi웅진플랜 월 청구할인으로 상쇄됩니다.
              </div>
            )}
        </div>

        <div className="px-4 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/80 border-t border-[#E5E7EB] dark:border-slate-700 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] py-2 px-4 rounded-lg bg-[#111827] dark:bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
          >
            확인 완료 (닫기)
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
};

export const LottePlanTopThreeStageBanner: React.FC<{
  state: Partial<ProposalState> & Partial<GeneralPlanData>;
  useMobileFluid?: boolean;
}> = ({ state, useMobileFluid = false }) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const story = buildLottePlanStorySummary(state);
  const sch = story.installmentSchedule;

  return (
    <>
      <section className="border-y-2 border-[#111827] dark:border-slate-500 bg-white dark:bg-[#131C2E]">
        <div
          className={`grid ${
            useMobileFluid
              ? 'grid-cols-1 @min-[580px]:grid-cols-3 mobile-keep-grid'
              : 'grid-cols-1 @min-[580px]:grid-cols-3 mobile-keep-grid'
          } divide-y @min-[580px]:divide-y-0 @min-[580px]:divide-x divide-[#E5E7EB] dark:divide-slate-700`}
        >
          {/* 1단계: 얼마 결제 */}
          <div className="p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden bg-white dark:bg-[#131C2E]">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-[11.5px] font-bold text-[#4B5563] dark:text-slate-300 break-keep">
                ① 당일 카드 결제가
              </span>
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[10px] font-extrabold text-[#111827] dark:text-slate-200 break-keep">
                {sch.installmentLabel}
              </span>
            </div>
            <div className="mt-1.5">
              <div
                className={`${
                  Math.abs(story.cardPayAmount) >= 10_000_000
                    ? 'text-lg @min-[740px]:text-[1.32rem] tracking-tighter'
                    : 'text-lg @min-[740px]:text-2xl tracking-tight'
                } font-extrabold text-[#0F172A] dark:text-white font-mono tabular-nums break-keep leading-tight`}
              >
                <SpringNumberFlow value={story.cardPayAmount} suffix="원" />
              </div>
              <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 mt-1 font-mono tabular-nums break-keep leading-snug">
                {story.totalInstantDeduct > 0
                  ? `기준가 ${story.baseSum.toLocaleString()}원 − 선차감 ${story.totalInstantDeduct.toLocaleString()}원`
                  : `제품 합계 ${story.baseSum.toLocaleString()}원`}
              </div>
            </div>
          </div>

          {/* 2단계: 청구할인 · 약정할인 후 실제 청구액 */}
          <div className="p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden bg-white dark:bg-[#131C2E]">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-[11.5px] font-bold text-[#4B5563] dark:text-slate-300 break-keep">
                ② 청구할인 후 실제 청구액
              </span>
              {story.totalNetBillingDiscount > 0 && (
                <span className="text-[10.5px] font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
                  -{story.totalNetBillingDiscount.toLocaleString()}원 할인
                </span>
              )}
            </div>
            <div className="mt-1.5 space-y-1">
              <div
                className={`${
                  Math.abs(story.netCardBillTotal) >= 10_000_000
                    ? 'text-lg @min-[740px]:text-[1.32rem] tracking-tighter'
                    : 'text-lg @min-[740px]:text-2xl tracking-tight'
                } font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums break-keep leading-tight`}
              >
                {story.netCardBillTotal < 0 ? (
                  <>
                    0원{' '}
                    <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-300">
                      (+{Math.abs(story.netCardBillTotal).toLocaleString()}원 추가차감)
                    </span>
                  </>
                ) : (
                  <SpringNumberFlow value={story.netCardBillTotal} suffix="원" />
                )}
              </div>
              {sch.isInstallment || sch.applyNoCardMonthlyCharge ? (
                <div className="flex items-center justify-between gap-1.5 flex-wrap text-[10.5px]">
                  <span className="font-semibold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep leading-snug">
                    {sch.isInstallment
                      ? `첫달 ${sch.firstMonthActualBill.toLocaleString()}원 · 2~${sch.installmentMonths}회 월 ${sch.subsequentActualBill.toLocaleString()}원`
                      : `첫달 ${sch.firstMonthActualBill.toLocaleString()}원`}
                    {sch.applyNoCardMonthlyCharge
                      ? ` (미사용 +${sch.activeMonthlyNonUsageCharge.toLocaleString()}원 포함)`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPopupOpen(true)}
                    className="no-print text-[#1D4ED8] dark:text-blue-300 font-extrabold underline cursor-pointer shrink-0"
                  >
                    월별 청구표 →
                  </button>
                </div>
              ) : (
                <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep leading-snug">
                  5% 청구할인 · 플랜 약정할인 반영
                </div>
              )}
            </div>
          </div>

          {/* 3단계: 캐시백 · 적립 후 최종 혜택가 */}
          <div className="bg-[#F8FAFC] dark:bg-blue-950/25 p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-[11.5px] font-black text-[#111827] dark:text-white break-keep">
                ③ 최종 혜택가
              </span>
              {story.totalAllBenefits > 0 && (
                <span className="text-[10.5px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
                  총 -{story.totalAllBenefits.toLocaleString()}원 혜택
                </span>
              )}
            </div>
            <div className="mt-1.5">
              <div
                className={`${
                  Math.abs(story.finalNetPrice) >= 10_000_000
                    ? 'text-xl @min-[740px]:text-[1.5rem] tracking-tighter'
                    : 'text-xl @min-[740px]:text-[1.58rem] tracking-tight'
                } font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums break-keep leading-tight`}
              >
                <SpringNumberFlow value={story.finalNetPrice} suffix="원" />
              </div>
              <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 mt-1 font-mono tabular-nums break-keep leading-snug">
                {story.totalRefundAndPoints > 0
                  ? `실청구액 − 캐시백·적립 ${story.totalRefundAndPoints.toLocaleString()}원`
                  : '실제 청구 금액 기준 최종 혜택가'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <LottePlanInstallmentPopupModal
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        schedule={sch}
        cardUsageMode={story.meta.cardUsageMode}
      />
    </>
  );
};

export const LottePlanStoryWaterfallCard: React.FC<{
  planData: Partial<ProposalState> & Partial<GeneralPlanData>;
  stepBadge?: string;
}> = ({ planData, stepBadge = 'STEP 2' }) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const story = buildLottePlanStorySummary(planData);
  const sch = story.installmentSchedule;

  return (
    <>
      <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 overflow-hidden bg-white dark:bg-[#131C2E]">
        <div className="px-3.5 sm:px-5 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/75 border-b border-[#111827] dark:border-slate-600 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {stepBadge && (
              <span className="px-2 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10.5px] font-bold shrink-0 whitespace-nowrap">
                {stepBadge}
              </span>
            )}
            <span className="text-xs sm:text-[13px] font-extrabold tracking-tight text-[#111827] dark:text-slate-100 break-keep">
              결제 → 실제 청구금액 → 최종 혜택가 산출 내역
            </span>
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap ml-auto">
            {story.totalAllBenefits > 0
              ? `총 할인·혜택 -${story.totalAllBenefits.toLocaleString()}원`
              : '기준 행사가'}
          </span>
        </div>

        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/75">
          {/* 출발점: 기준 행사가 */}
          <div className="ledger-row px-3.5 sm:px-5 py-2.5 bg-white dark:bg-[#131C2E] text-xs sm:text-sm">
            <span className="ledger-row-label font-bold text-[#374151] dark:text-slate-300">
              제품 합계 금액 (기준 행사가)
            </span>
            <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
              {story.baseSum.toLocaleString()}원
            </span>
          </div>

          {/* 결제 전 선차감 */}
          {story.instantRows.map((row) => (
            <div
              key={row.key}
              className="ledger-row px-3.5 sm:px-5 py-2 bg-white dark:bg-[#131C2E]"
            >
              <div className="ledger-row-label flex items-center gap-1.5 flex-wrap">
                <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-300 text-[10px] font-bold shrink-0 whitespace-nowrap">
                  {row.badge}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#111827] dark:text-slate-100 break-keep">
                  {row.label}
                </span>
              </div>
              <span className="ledger-row-value text-xs sm:text-sm font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                {row.amount > 0 ? `-${row.amount.toLocaleString()}원` : '0원 (상계)'}
              </span>
            </div>
          ))}

          {/* 1단계 결론: 당일 카드 결제가 */}
          <div className="ledger-row px-3.5 sm:px-5 py-3 bg-[#F8FAFC] dark:bg-slate-800/90 border-y border-[#CBD5E1] dark:border-slate-600">
            <div className="ledger-row-label flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-white">
                ① 당일 매장 카드 결제가
              </span>
              <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-600 text-[10.5px] font-extrabold text-[#111827] dark:text-slate-200 whitespace-nowrap">
                {sch.installmentLabel}
              </span>
            </div>
            <span className="ledger-row-value text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white font-mono tabular-nums">
              <SpringNumberFlow value={story.cardPayAmount} suffix="원" />
            </span>
          </div>

          {/* 2단계 차감: 청구할인 · 플랜 약정할인 */}
          {story.billingRows.map((row) => (
            <div
              key={row.key}
              className="ledger-row px-3.5 sm:px-5 py-2 bg-white dark:bg-[#131C2E]"
            >
              <div className="ledger-row-label space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-300 text-[10px] font-bold shrink-0 whitespace-nowrap">
                    {row.badge}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#111827] dark:text-slate-100 break-keep">
                    {row.label}
                  </span>
                </div>
                {row.subLabel && (
                  <div className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-400 break-keep">
                    {row.subLabel}
                  </div>
                )}
              </div>
              <span className="ledger-row-value text-xs sm:text-sm font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                {row.amount > 0 ? `-${row.amount.toLocaleString()}원` : '0원 (상계)'}
              </span>
            </div>
          ))}

          {story.billingRows.length >= 2 && (
            <div className="ledger-row px-3.5 sm:px-5 py-1.5 bg-[#FAFAFA] dark:bg-slate-800/40 text-xs">
              <span className="ledger-row-label font-bold text-[#4B5563] dark:text-slate-300">
                청구할인 · 약정할인 합계
              </span>
              <span className="ledger-row-value font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                -{story.totalNetBillingDiscount.toLocaleString()}원
              </span>
            </div>
          )}

          {/* 2단계 결론: 실제 카드 청구 금액 (+ 할부 시 첫달·월별 청구 요약 & 별도 팝업 버튼) */}
          <div className="px-3.5 sm:px-5 py-3 bg-[#F8FAFC] dark:bg-slate-800/90 border-y border-[#CBD5E1] dark:border-slate-600 space-y-2">
            <div className="ledger-row items-center">
              <div className="ledger-row-label space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-white">
                  ② 청구·약정할인 적용 후 실제 청구 금액
                </div>
                {story.meta.woongjinTotalAccounts > 0 && sch.isInstallment && (
                  <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 break-keep">
                    당일 할부({sch.installmentMonths}개월) 실청구 합계{' '}
                    {story.purchaseInstallmentBillTotal.toLocaleString()}원 − Hi웅진플랜 36M 청구할인 반영
                  </div>
                )}
              </div>
              <span className="ledger-row-value text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white font-mono tabular-nums">
                {story.netCardBillTotal < 0 ? (
                  <>
                    0원{' '}
                    <span className="text-xs font-bold text-[#1D4ED8] dark:text-blue-300">
                      (+{Math.abs(story.netCardBillTotal).toLocaleString()}원 추가차감)
                    </span>
                  </>
                ) : (
                  <SpringNumberFlow value={story.netCardBillTotal} suffix="원" />
                )}
              </span>
            </div>

            {(sch.isInstallment || sch.applyNoCardMonthlyCharge) && (
              <div className="rounded-[4px] bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-[#111827] dark:text-white break-keep font-mono tabular-nums">
                    첫달(1회차) 청구금{' '}
                    <span className="text-[#1D4ED8] dark:text-blue-300 font-black">
                      {sch.firstMonthActualBill.toLocaleString()}원
                    </span>
                    {sch.firstMonthActualBill === 0 &&
                      sch.firstMonthBaseInstallment > 0 && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-950 text-[#1D4ED8] dark:text-blue-300 text-[10px] font-extrabold">
                          첫달 0원 청구
                        </span>
                      )}
                    {sch.applyNoCardMonthlyCharge &&
                      sch.firstMonthInstallmentOnlyBill === 0 &&
                      sch.firstMonthBaseInstallment > 0 && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-[#FEE2E2] dark:bg-red-950 text-[#DC2626] dark:text-red-300 text-[10px] font-extrabold">
                          할부 0원 + 미사용 {sch.activeMonthlyNonUsageCharge.toLocaleString()}원
                        </span>
                      )}
                    {sch.isInstallment && (
                      <>
                        {' · '}2~{sch.installmentMonths}회차{' '}
                        <span className="font-black text-[#111827] dark:text-white">
                          월 {sch.subsequentActualBill.toLocaleString()}원
                        </span>
                      </>
                    )}
                    {sch.applyNoCardMonthlyCharge && (
                      <span className="ml-1 text-[11px] font-bold text-[#DC2626] dark:text-red-400">
                        (미사용 월 +{sch.activeMonthlyNonUsageCharge.toLocaleString()}원 반영)
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-400 break-keep">
                    {sch.applyNoCardMonthlyCharge && sch.hasRemainingPlanPeriodInfo
                      ? `할부 종료 후 남은 ${sch.remainingPlanStartMonth}~${sch.remainingPlanEndMonth}회차(${sch.remainingPlanMonths}개월): Hi웅진플랜 미가입·카드 미사용 시 월 +${sch.remainingPlanMonthlyChargeIfNoCard.toLocaleString()}원씩 총 +${sch.remainingPlanTotalChargeIfNoCard.toLocaleString()}원 청구`
                      : sch.remainingPlanDiscountAfterFirst > 0
                      ? `1차 5% 할인(-${sch.applied5pDiscount.toLocaleString()}원) 후 ${sch.installmentMonths}개월 분할 · 잔여 플랜할인 매월 -${sch.subsequentMonthlyPlanDiscount.toLocaleString()}원씩 자동 차감`
                      : `1차 5% 할인(-${sch.applied5pDiscount.toLocaleString()}원) 우선 적용 후 ${sch.installmentMonths}개월 할부 분할`}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPopupOpen(true)}
                  className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-[#111827] dark:bg-blue-600 hover:opacity-90 text-white text-[11px] font-extrabold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ListOrdered className="w-3.5 h-3.5 shrink-0" />
                  <span>월별 청구금액 상세 보기</span>
                </button>
              </div>
            )}
          </div>

          {/* 3단계 차감: 사후 캐시백 · 롤라머니 · 포인트 적립 */}
          {story.refundAndPointsRows.map((row) => (
            <div
              key={row.key}
              className="ledger-row px-3.5 sm:px-5 py-2 bg-white dark:bg-[#131C2E]"
            >
              <div className="ledger-row-label space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-300 text-[10px] font-bold shrink-0 whitespace-nowrap">
                    {row.badge}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#111827] dark:text-slate-100 break-keep">
                    {row.label}
                  </span>
                </div>
                {row.subLabel && (
                  <div className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-400 break-keep">
                    {row.subLabel}
                  </div>
                )}
              </div>
              <span className="ledger-row-value text-xs sm:text-sm font-bold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                {row.amount > 0 ? `-${row.amount.toLocaleString()}원` : '0원 (상계)'}
              </span>
            </div>
          ))}

          {story.refundAndPointsRows.length >= 2 && (
            <div className="ledger-row px-3.5 sm:px-5 py-1.5 bg-[#FAFAFA] dark:bg-slate-800/40 text-xs">
              <span className="ledger-row-label font-bold text-[#4B5563] dark:text-slate-300">
                캐시백 · 롤라머니 · 포인트 합계
              </span>
              <span className="ledger-row-value font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                -{story.totalRefundAndPoints.toLocaleString()}원
              </span>
            </div>
          )}

          {/* 3단계 최종 결론: 최종 혜택가 */}
          <div className="ledger-row px-3.5 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-blue-950/35 border-t-2 border-[#111827] dark:border-blue-500">
            <div className="ledger-row-label space-y-0.5">
              <div className="text-sm sm:text-base font-black text-[#111827] dark:text-white">
                ③ 최종 혜택가
              </div>
              {story.finalNetPrice < 0 && (
                <div className="inline-flex items-center px-2 py-0.5 rounded-[3px] bg-[#1D4ED8] text-white text-[10.5px] font-bold">
                  +{Math.abs(story.finalNetPrice).toLocaleString()}원 초과 혜택
                </div>
              )}
            </div>
            <span className="ledger-row-value text-xl sm:text-2xl font-black font-mono tabular-nums text-[#1D4ED8] dark:text-blue-300">
              <SpringNumberFlow value={story.finalNetPrice} suffix="원" />
            </span>
          </div>
        </div>
      </section>

      <LottePlanInstallmentPopupModal
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        schedule={sch}
        cardUsageMode={story.meta.cardUsageMode}
      />
    </>
  );
};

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
          <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-600 text-[#111827] dark:text-slate-200 text-[11px] font-bold break-keep max-w-full">
            {bd.woongjinSummary.shortComboLabel}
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
                ② {bd.woongjinSummary.shortComboLabel} (36개월 청구할인)
              </span>
              <span className="ledger-row-value font-mono font-bold text-[#111827] dark:text-slate-100">
                월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원
              </span>
            </div>
          )}
          <p className="pt-1.5 border-t border-[#E5E7EB] dark:border-slate-800 text-[11px] font-medium text-[#374151] dark:text-slate-300">
            {bd.woongjinSummary.totalAccounts === 0
              ? `※ Hi웅진플랜 미적용·카드 미사용 시 선할인금이 매월 +${bd.scheduledPlanMonthlyCharge.toLocaleString()}원 청구됩니다.`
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
                ② {bd.woongjinSummary.shortComboLabel} (36개월 추가 청구할인)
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
            ↳ [위 청구할인 조건] Hi웅진플랜 별도 납입 · 120개월 만기 시{' '}
            <strong className="text-[#1D4ED8] dark:text-blue-300 font-extrabold font-mono tabular-nums whitespace-nowrap">
              {bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 100% 환급
            </strong>{' '}
            (미이용 시)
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
  onSelectInstallmentMonths?: (months: LottePlanInstallmentMonths) => void;
  onSetWoongjinCounts: (counts: HiPlusCounts) => void;
  onAdjustWoongjin: (key: HiPlusKey, delta: number) => void;
  onResetOrigin: () => void;
}> = ({
  simState,
  onSelectCardUsageMode,
  onSelectInstallmentMonths,
  onSetWoongjinCounts,
  onAdjustWoongjin,
  onResetOrigin,
}) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const story = buildLottePlanStorySummary(simState);
  const lottePlanMeta = story.meta;
  const sch = story.installmentSchedule;
  const woongjinSummary = calculateWoongjinPlanFreedSummary(
    lottePlanMeta.woongjinCounts,
    false
  );

  return (
    <>
      <div className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-[#0B1120] p-3.5 space-y-3">
        {/* 고객 할부 결제 비교 컨트롤 (일시불 · 2~5개월 할부) */}
        {onSelectInstallmentMonths && (
          <div className="rounded-[4px] bg-white dark:bg-[#131C2E] border border-[#E5E7EB] dark:border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-[#111827] dark:text-white flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                <span>결제 할부 개월 선택 (1차 5% 청구할인 우선 차감)</span>
              </span>
              {(sch.isInstallment || sch.applyNoCardMonthlyCharge) && (
                <button
                  type="button"
                  onClick={() => setIsPopupOpen(true)}
                  className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 underline cursor-pointer"
                >
                  월별 청구내역 팝업 →
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 gap-1">
              {LOTTE_PLAN_INSTALLMENT_OPTIONS.map((opt) => {
                const active = lottePlanMeta.installmentMonths === opt.months;
                return (
                  <button
                    key={opt.months}
                    type="button"
                    onClick={() => onSelectInstallmentMonths(opt.months)}
                    className={`py-2 px-0.5 sm:px-1 rounded-[4px] border text-[11px] sm:text-xs font-extrabold transition cursor-pointer break-keep ${
                      active
                        ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500'
                        : 'bg-[#F9FAFB] dark:bg-slate-800 text-[#374151] dark:text-slate-300 border-[#D1D5DB] dark:border-slate-700'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>

            {(sch.isInstallment || sch.applyNoCardMonthlyCharge) && (
              <div className="rounded-[4px] bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E7EB] dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-[#374151] dark:text-slate-200 space-y-0.5 font-mono tabular-nums break-keep">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span>
                    첫달 청구{' '}
                    <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                      {sch.firstMonthActualBill.toLocaleString()}원
                    </strong>
                    {sch.isInstallment && (
                      <>
                        {' · '}2~{sch.installmentMonths}회차{' '}
                        <strong className="font-black text-[#111827] dark:text-white">
                          월 {sch.subsequentActualBill.toLocaleString()}원
                        </strong>
                      </>
                    )}
                  </span>
                  {sch.applyNoCardMonthlyCharge ? (
                    <span className="text-[10.5px] font-bold text-[#DC2626] dark:text-red-400">
                      (미사용 월 +{sch.activeMonthlyNonUsageCharge.toLocaleString()}원 자동 반영)
                    </span>
                  ) : (
                    sch.subsequentMonthlyPlanDiscount > 0 && (
                      <span className="text-[10.5px] text-[#4B5563] dark:text-slate-400">
                        (매월 플랜할인 -{sch.subsequentMonthlyPlanDiscount.toLocaleString()}원)
                      </span>
                    )
                  )}
                </div>
                {sch.applyNoCardMonthlyCharge && sch.hasRemainingPlanPeriodInfo && (
                  <div className="text-[10.5px] font-semibold text-[#B91C1C] dark:text-red-300">
                    ↳ 남은 {sch.remainingPlanStartMonth}~{sch.remainingPlanEndMonth}회차({sch.remainingPlanMonths}개월): 월 +{sch.remainingPlanMonthlyChargeIfNoCard.toLocaleString()}원씩 총 +{sch.remainingPlanTotalChargeIfNoCard.toLocaleString()}원 청구
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {(lottePlanMeta.isPlanApplied || woongjinSummary.totalAccounts > 0) && (
          <>
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-extrabold text-[#111827] dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#374151] dark:text-slate-300 shrink-0" />
                  <span>롯데 플랜 · Hi웅진플랜 조건 비교</span>
                </div>
                <p className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 break-keep">
                  카드 사용 여부 및 Hi웅진플랜 구좌 수(최대 {MAX_FREED_ACCOUNTS}구좌 · 120개월 만기 100% 환급) 비교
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
                  {woongjinSummary.totalAccounts > 0
                    ? '미사용 월 청구금을 Hi웅진플랜 청구할인으로 상쇄'
                    : story.billingBreakdown.scheduledPlanMonthlyCharge > 0
                    ? `Hi웅진플랜 미가입 시 월 +${story.billingBreakdown.scheduledPlanMonthlyCharge.toLocaleString()}원 청구 반영`
                    : '카드 실적 미사용 기준'}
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

            <div className="grid grid-cols-1 min-[540px]:grid-cols-3 gap-2">
              {WOONGJIN_PLAN_FREED_PLANS.map((plan) => {
                const cnt = lottePlanMeta.woongjinCounts[plan.id] || 0;
                const canAdd = woongjinSummary.totalAccounts < MAX_FREED_ACCOUNTS;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-[4px] border p-2.5 flex flex-row min-[540px]:flex-col items-center min-[540px]:items-stretch justify-between gap-2 ${
                      cnt > 0
                        ? 'bg-white dark:bg-[#131C2E] border-[#111827] dark:border-blue-400'
                        : 'bg-white dark:bg-[#131C2E]/80 border-[#E5E7EB] dark:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#111827] dark:text-white leading-snug">
                        {plan.buttonLabel}
                      </div>
                      <div className="text-[11px] font-bold text-[#111827] dark:text-slate-200 font-mono tabular-nums break-keep mt-0.5">
                        월 -{(plan.monthlySupport36 / 1000).toLocaleString()}천원 (총{' '}
                        {plan.totalSupport / 10000}만)
                      </div>
                      <div className="text-[10px] font-medium text-[#6B7280] dark:text-slate-400 font-mono tabular-nums break-keep">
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
          </>
        )}
      </div>

      <LottePlanInstallmentPopupModal
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        schedule={sch}
        cardUsageMode={lottePlanMeta.cardUsageMode}
      />
    </>
  );
};
