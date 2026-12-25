import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CreditCard,
  Info,
  ListOrdered,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  GeneralPlanData,
  HI_PLUS_PAYOUT_OPTIONS,
  HiPlusPayoutMethod,
  calculateSubscriptionSummary,
} from '../types/proposal';
import {
  GeneralWaterfallRow,
  buildCardSpendProgressMeta,
  buildGeneralWaterfallBreakdown,
  buildSubscriptionTermTotalsBreakdown,
} from '../types/quoteWaterfallEngine';
import { SpringNumberFlow } from './SpringNumberFlow';

interface CardSpendSimulationBadgeProps {
  enabled?: boolean;
  payoutMethod?: HiPlusPayoutMethod;
  recognizedPreedSpend: number;
  additionalCardSpendNeeded: number;
  targetCardMinSpend: number;
  compact?: boolean;
}

export const CardSpendSimulationBadge: React.FC<
  CardSpendSimulationBadgeProps
> = ({
  enabled = true,
  recognizedPreedSpend,
  additionalCardSpendNeeded,
  targetCardMinSpend,
  compact = false,
}) => {
  if (!enabled || targetCardMinSpend <= 0) return null;
  const isAutoSatisfied = additionalCardSpendNeeded === 0;

  return (
    <div
      className={`mt-1.5 rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-800/70 text-[#374151] dark:text-slate-200 ${
        compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
      } font-semibold leading-snug break-keep flex items-start gap-1.5`}
    >
      <CreditCard className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4B5563] dark:text-slate-400" />
      <div className="min-w-0">
        {isAutoSatisfied ? (
          <span>
            Hi구독플러스 월 납입금 실적 인정{' '}
            <strong className="font-mono tabular-nums font-bold text-[#111827] dark:text-white whitespace-nowrap">
              {recognizedPreedSpend.toLocaleString()}원
            </strong>{' '}
            →{' '}
            <strong className="font-extrabold text-[#E60012] dark:text-[#FF4D5A]">
              카드 전월실적 100% 자동 충족
            </strong>
          </span>
        ) : (
          <span>
            Hi구독플러스 월 납입금 실적 인정{' '}
            <strong className="font-mono tabular-nums font-bold text-[#111827] dark:text-white whitespace-nowrap">
              {recognizedPreedSpend.toLocaleString()}원
            </strong>{' '}
            → 잔여 실사용{' '}
            <strong className="font-mono tabular-nums font-bold text-[#111827] dark:text-white whitespace-nowrap">
              월 {additionalCardSpendNeeded.toLocaleString()}원
            </strong>
          </span>
        )}
      </div>
    </div>
  );
};

interface CardDiscountTermNoticeProps {
  cardDiscount: number;
  benefitLabel: string;
  representativePeriod: number;
  compact?: boolean;
}

export const CardDiscountTermNotice: React.FC<CardDiscountTermNoticeProps> = ({
  cardDiscount,
  benefitLabel,
  representativePeriod,
  compact = false,
}) => {
  if (cardDiscount <= 0) return null;
  return (
    <div
      className={`rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 ${
        compact ? 'px-2.5 py-1.5 text-[10.5px]' : 'px-3 py-2 text-[11px]'
      } font-medium text-[#4B5563] dark:text-slate-300 leading-snug break-keep flex items-start gap-1.5`}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6B7280] dark:text-slate-400" />
      <span>
        제휴카드 월 {benefitLabel}(
        <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-slate-100 whitespace-nowrap">
          -{cardDiscount.toLocaleString()}원
        </span>
        )은 구독기간({representativePeriod}개월) 적용 후 종료됩니다.
      </span>
    </div>
  );
};

interface HiPlusInBoxCalloutProps {
  totalAccounts: number;
  totalMonthlyDeposit: number;
  totalMaturityRefund: number;
  compact?: boolean;
}

export const HiPlusInBoxCallout: React.FC<HiPlusInBoxCalloutProps> = ({
  totalAccounts,
  totalMonthlyDeposit,
  totalMaturityRefund,
  compact = false,
}) => {
  if (totalAccounts <= 0) return null;
  return (
    <div
      className={`${
        compact ? 'mt-2 pt-2 space-y-1' : 'mt-2.5 pt-2.5 space-y-1.5'
      } border-t border-[#E5E7EB] dark:border-slate-700`}
    >
      <div
        className={`${
          compact ? 'text-[11.5px]' : 'text-xs'
        } font-semibold text-[#374151] dark:text-slate-300 leading-snug break-keep`}
      >
        ↳ [위 지원금 조건] Hi구독플러스{' '}
        <strong className="font-mono tabular-nums font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
          월 {totalMonthlyDeposit.toLocaleString()}원
        </strong>
        (1~90회 · 카드실적 포함) 별도 납입
      </div>
      <div
        className={`rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-1.5 text-xs'
        } font-semibold text-[#374151] dark:text-slate-200 leading-snug break-keep`}
      >
        90회 완납 · 30개월 0원 거치 후 120개월 만기 시{' '}
        <strong className="font-mono tabular-nums font-extrabold text-[#E60012] dark:text-[#FF4D5A] whitespace-nowrap">
          {totalMaturityRefund.toLocaleString()}원(100%)
        </strong>{' '}
        전액 환급 (미이용 시)
      </div>
    </div>
  );
};

interface HiPlusInlineSummaryCardProps {
  hiSummary: {
    totalAccounts: number;
    monthlyHiPlusSupport: number;
    totalHiPlusSupport: number;
    totalMonthlyDeposit: number;
    totalMaturityRefund: number;
    comboLabel?: string;
    activePlans?: { plan: { name: string }; count: number }[];
  };
  representativePeriod: number;
  payoutMethod?: HiPlusPayoutMethod;
  onSelectPayoutMethod?: (method: HiPlusPayoutMethod) => void;
  useMobileFluid?: boolean;
  generalHiPreedSummary?: {
    totalAccounts: number;
    totalMaturityRefund: number;
    totalMonthlyDeposit: number;
    comboLabel?: string;
  } | null;
  showGeneralLine?: boolean;
}

export const HiPlusInlineSummaryCard: React.FC<
  HiPlusInlineSummaryCardProps
> = ({
  hiSummary,
  representativePeriod,
  useMobileFluid = false,
  generalHiPreedSummary,
  showGeneralLine = false,
}) => {
  if (!hiSummary || hiSummary.totalAccounts <= 0) return null;
  const fixedOpt = HI_PLUS_PAYOUT_OPTIONS[0];

  const planSummaryLine =
    hiSummary.activePlans && hiSummary.activePlans.length > 0
      ? hiSummary.activePlans
          .map((p) => `${p.plan.name} × ${p.count}구좌`)
          .join(' + ')
      : hiSummary.comboLabel || `Hi구독플러스 ${hiSummary.totalAccounts}구좌`;

  return (
    <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] overflow-hidden">
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/75 border-b border-[#E5E7EB] dark:border-slate-700 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#111827] dark:text-slate-200 shrink-0" />
          <span className="text-xs sm:text-[13px] font-extrabold text-[#111827] dark:text-slate-100 tracking-tight break-keep">
            ↳ [위 지원금 적용 조건] Hi구독플러스 납입 · 만기 100% 환급
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-2 py-0.5 rounded-[3px] break-keep tabular-nums">
          {planSummaryLine}
        </span>
      </div>

      <div className="p-3.5 sm:p-4 space-y-2.5 bg-white dark:bg-[#131C2E]">
        <div className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug break-keep pb-2 border-b border-[#F1F5F9] dark:border-slate-800">
          위 구독 월 지원금은 <strong className="font-bold text-[#111827] dark:text-white">{planSummaryLine} 별도 납입</strong> 혜택이며, 전환 서비스 미이용 시 만기에 납입 원금 <strong className="font-bold text-[#111827] dark:text-white">100%를 환급</strong>받습니다.
        </div>

        <div
          className={`grid mobile-keep-grid ${
            useMobileFluid
              ? 'grid-cols-1 min-[360px]:grid-cols-2 @min-[580px]:grid-cols-4'
              : 'grid-cols-4'
          } gap-2 items-stretch`}
        >
          <div className="min-w-0 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 tracking-tight break-keep">
              ① 구독지원금 총액
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              {hiSummary.totalHiPlusSupport.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 leading-snug break-keep tabular-nums">
              월 -{hiSummary.monthlyHiPlusSupport.toLocaleString()}원 × {representativePeriod}개월
            </span>
          </div>

          <div className="min-w-0 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 tracking-tight break-keep">
              ② 별도 월 납입 (1~90회)
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-semibold text-[#374151] dark:text-slate-300 mt-0.5 leading-snug break-keep">
              제휴카드 전월실적 인정
            </span>
          </div>

          <div className="min-w-0 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-300 tracking-tight break-keep">
              ③ 91~120회 거치기간
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              월 0원
            </span>
            <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 leading-snug break-keep">
              30개월 납입 없음
            </span>
          </div>

          <div className="min-w-0 rounded-[4px] bg-[#F8FAFC] dark:bg-slate-800/90 border border-[#CBD5E1] dark:border-slate-600 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-bold text-[#111827] dark:text-slate-200 tracking-tight break-keep">
              ④ 120회 만기 환급금
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums break-keep tracking-tight mt-1">
              {hiSummary.totalMaturityRefund.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-bold text-[#E60012] dark:text-[#FF4D5A] mt-0.5 leading-snug break-keep">
              미이용 시 원금 100% 환급
            </span>
          </div>
        </div>

        {showGeneralLine &&
          generalHiPreedSummary &&
          generalHiPreedSummary.totalAccounts > 0 && (
            <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#111827] dark:text-slate-100 flex flex-wrap items-center justify-between gap-2 break-keep">
              <span>
                일반구매 {generalHiPreedSummary.comboLabel || 'Hi프리드'} 병행 (1~150회 별도 납입):{' '}
                <strong className="font-extrabold font-mono tabular-nums whitespace-nowrap">
                  월 {generalHiPreedSummary.totalMonthlyDeposit.toLocaleString()}원
                </strong>
              </span>
              <span className="font-mono tabular-nums font-extrabold text-[#E60012] dark:text-[#FF4D5A] whitespace-nowrap">
                만기 100% 환급 {generalHiPreedSummary.totalMaturityRefund.toLocaleString()}원
              </span>
            </div>
          )}

        <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 flex items-center gap-1.5 flex-wrap break-keep">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10px] font-bold shrink-0">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
            {fixedOpt.title}
          </span>
          <span>구독 지원금은 구독 기간 매월 고객님 지정 계좌로 별도 입금됩니다.</span>
        </div>
      </div>
    </section>
  );
};

export interface PreedComplianceRow {
  label: string;
  text: string;
}

export function getPreedComplianceRows({
  hasHiPlus,
  hasGeneralHiPreed,
  hasWoongjinPlanFreed = false,
}: {
  hasHiPlus: boolean;
  hasGeneralHiPreed: boolean;
  hasWoongjinPlanFreed?: boolean;
}): PreedComplianceRow[] {
  if (!hasHiPlus && !hasGeneralHiPreed && !hasWoongjinPlanFreed) return [];

  const conditionText = hasWoongjinPlanFreed
    ? '롯데플랜 제휴카드 결제 및 Hi웅진플랜 1~90회 정상 납입 유지 시 36개월간 매월 청구할인 적용 (청구할인 전용 · 현금 캐시백 불가, 월 청구액 한도 내 차감)'
    : hasHiPlus && hasGeneralHiPreed
    ? 'Hi구독플러스(구독 유지 · 1~90회 정상 납입) 및 Hi프리드(제휴카드 35개월 할부 결제 · 1~35회 자동이체 유지 필수)'
    : hasHiPlus
    ? '가전 구독 계약 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독기간 매월 고객 계좌로 지원금 입금'
    : '하이마트 제휴카드 35개월 할부 선결제 및 Hi프리드 1~35회 자동이체 유지 필수 (매월 할부 원리금 상쇄)';

  const maturityText = hasWoongjinPlanFreed
    ? '1~90회 납입 + 91~120회(30개월) 0원 거치 후 120개월 만기 해약 신청 시 납입 원금 100% 환급 (전환 서비스 미이용 시)'
    : hasHiPlus && hasGeneralHiPreed
    ? 'Hi구독플러스(90회 납입 + 30개월 거치 · 120개월 만기) / Hi프리드(거치 없이 150회 납입 만기) 도래 후 해약 신청 시 원금 100% 환급 (전환 서비스 미이용 시)'
    : hasHiPlus
    ? '1~90회 납입 + 30개월 0원 거치 후 120개월 만기 해약 신청 시 납입 원금 100% 환급 (전환 서비스 미이용 시)'
    : '거치기간 없이 1~150회(150개월) 완납 후 만기 해약 신청 시 납입 원금 100% 환급 (전환 서비스 미이용 시)';

  return [
    { label: '가입 조건', text: conditionText },
    { label: '만기 환급', text: maturityText },
    {
      label: '중도 해지',
      text: "만기 전 중도 해지·월 부금 3회 이상 연체 시 지원금 중단·환수 및 잔여 할부금·구독료 본인 부담 전환. 해약환급금은 공정위 '선불식 할부계약 해약환급금 산정기준 고시'에 따라 납입 원금보다 적거나 없을 수 있음.",
    },
    {
      label: '청약철회',
      text: '할부거래법 제24조에 의거 계약서 수령일(미수령 시 계약일)로부터 14일 이내 청약철회 가능 (지원금·서비스 개시 시 정산 기준 적용).',
    },
    {
      label: '상품 성격',
      text: '예·적금·보험 등 금융상품이 아닌 선불식 할부거래(라이프케어) 상품이며, 할부거래법 제27조에 따라 선수금 50%를 제1금융권 8개 은행(우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행) 지급보증·예치 계약으로 보전합니다.',
    },
  ];
}

interface PreedSafetyGuideBoxProps {
  hasHiPlus: boolean;
  hasGeneralHiPreed: boolean;
  hasWoongjinPlanFreed?: boolean;
}

export const PreedSafetyGuideBox: React.FC<PreedSafetyGuideBoxProps> = ({
  hasHiPlus,
  hasGeneralHiPreed,
  hasWoongjinPlanFreed = false,
}) => {
  const rows = getPreedComplianceRows({
    hasHiPlus,
    hasGeneralHiPreed,
    hasWoongjinPlanFreed,
  });
  if (rows.length === 0) return null;
  const productTitle = hasWoongjinPlanFreed
    ? 'Hi웅진플랜'
    : hasHiPlus && hasGeneralHiPreed
    ? 'Hi프리드 · Hi구독플러스'
    : hasHiPlus
    ? 'Hi구독플러스'
    : 'Hi프리드';

  return (
    <section className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-2.5 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#E5E7EB] dark:border-slate-700">
        <span className="text-[11.5px] font-extrabold text-[#111827] dark:text-slate-100 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
          <span>{productTitle} 필수 확인사항</span>
        </span>
        <span className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400">
          가입 전 필수 고지
        </span>
      </div>
      <div className="space-y-1">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start gap-2 text-[10.5px] leading-snug break-keep"
          >
            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[9.5px] font-bold shrink-0 min-w-[48px] text-center">
              {row.label}
            </span>
            <span className="text-[#374151] dark:text-slate-300 font-medium flex-1 min-w-0">
              {row.text}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

interface SubscriptionRefundTimelineCardProps {
  hiSummary: {
    totalAccounts: number;
    monthlyHiPlusSupport: number;
    totalHiPlusSupport: number;
    totalMonthlyDeposit: number;
    totalMaturityRefund: number;
    comboLabel?: string;
    activePlans?: { plan: { name: string }; count: number }[];
  };
  payoutMethod?: HiPlusPayoutMethod;
  onSelectPayoutMethod?: (method: HiPlusPayoutMethod) => void;
  useMobileFluid?: boolean;
  generalHiPreedSummary?: {
    totalAccounts: number;
    totalMaturityRefund: number;
    totalMonthlyDeposit: number;
    comboLabel?: string;
  } | null;
  showGeneralLine?: boolean;
}

export const SubscriptionRefundTimelineCard: React.FC<
  SubscriptionRefundTimelineCardProps
> = ({
  hiSummary,
  useMobileFluid = false,
  generalHiPreedSummary,
  showGeneralLine = false,
}) => {
  if (!hiSummary || hiSummary.totalAccounts <= 0) return null;

  const planSummaryLine =
    hiSummary.activePlans && hiSummary.activePlans.length > 0
      ? hiSummary.activePlans
          .map((p) => `${p.plan.name} × ${p.count}구좌`)
          .join(' + ')
      : hiSummary.comboLabel || `Hi구독플러스 ${hiSummary.totalAccounts}구좌`;

  return (
    <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] overflow-hidden">
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/75 border-b border-[#E5E7EB] dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Wallet className="w-4 h-4 text-[#111827] dark:text-slate-200 shrink-0" />
          <span className="text-xs sm:text-[13px] font-extrabold text-[#111827] dark:text-slate-100 tracking-tight break-keep">
            ↳ [위 지원금 적용 조건] Hi구독플러스 별도 납입 · 만기 100% 환급
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-2 py-0.5 rounded-[3px] break-keep tabular-nums">
          {planSummaryLine}
        </span>
      </div>

      <div className="p-3.5 sm:p-4 space-y-2.5 bg-white dark:bg-[#131C2E]">
        <div className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug break-keep pb-2 border-b border-[#F1F5F9] dark:border-slate-800">
          위 구독 할인 내역의 <strong className="font-bold text-[#111827] dark:text-white">{planSummaryLine} 월 지원금(월 -{hiSummary.monthlyHiPlusSupport.toLocaleString()}원)</strong>은 아래 별도 납입(1~90회) 조건으로 지급되며, 서비스 미이용 시 만기에 납입 원금 <strong className="font-bold text-[#111827] dark:text-white">100%를 전액 환급</strong>받습니다.
        </div>

        <div
          className={`grid mobile-keep-grid ${
            useMobileFluid
              ? 'grid-cols-1 @min-[520px]:grid-cols-3'
              : 'grid-cols-3'
          } gap-2 items-stretch`}
        >
          <div className="min-w-0 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <span className="text-[11.5px] font-bold text-[#374151] dark:text-slate-300 tracking-tight whitespace-nowrap">
                1~90회 별도 납입
              </span>
              <span className="px-1.5 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-600 text-[#374151] dark:text-slate-200 text-[10px] font-bold shrink-0 whitespace-nowrap">
                카드실적 인정
              </span>
            </div>
            <span className="text-sm sm:text-base lg:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 break-keep">
              7년 6개월 적립형 부금 납입
            </span>
          </div>

          <div className="min-w-0 rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11.5px] font-bold text-[#374151] dark:text-slate-300 tracking-tight whitespace-nowrap">
              91~120회 거치기간
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              월 0원
            </span>
            <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 break-keep">
              30개월 추가 납입 없음
            </span>
          </div>

          <div className="min-w-0 rounded-[4px] bg-[#F8FAFC] dark:bg-slate-800/90 border border-[#CBD5E1] dark:border-slate-600 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11.5px] font-bold text-[#111827] dark:text-slate-200 tracking-tight whitespace-nowrap">
              120회 만기 환급금
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums break-keep tracking-tight mt-1">
              {hiSummary.totalMaturityRefund.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-bold text-[#E60012] dark:text-[#FF4D5A] mt-0.5 break-keep">
              미이용 시 원금 100% 환급
            </span>
          </div>
        </div>

        {showGeneralLine &&
          generalHiPreedSummary &&
          generalHiPreedSummary.totalAccounts > 0 && (
            <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/70 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#111827] dark:text-slate-100 flex flex-wrap items-center justify-between gap-2 break-keep">
              <span>
                일반구매 {generalHiPreedSummary.comboLabel || 'Hi프리드'} 병행 (1~150회 별도 납입):{' '}
                <strong className="font-extrabold font-mono tabular-nums whitespace-nowrap">
                  월 {generalHiPreedSummary.totalMonthlyDeposit.toLocaleString()}원
                </strong>
              </span>
              <span className="font-mono tabular-nums font-extrabold text-[#E60012] dark:text-[#FF4D5A] whitespace-nowrap">
                만기 100% 환급 {generalHiPreedSummary.totalMaturityRefund.toLocaleString()}원
              </span>
            </div>
          )}

        <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
          ※ 구독 지원금은 구독 기간 매월 고객 지정 계좌로 별도 입금되며, 전환 서비스 미이용 시 120개월 만기에 납입 원금 100%를 환급합니다.
        </div>
      </div>
    </section>
  );
};

interface SubscriptionCardSpendGaugeCardProps {
  cardName: string;
  benefitLabel: string;
  cardDiscount: number;
  minSpendLabel: string;
  targetCardMinSpend: number;
  countPreedTowardCardSpend?: boolean;
  hasSubPreedActive?: boolean;
  payoutMethod?: HiPlusPayoutMethod;
  recognizedPreedSpend: number;
  additionalCardSpendNeeded: number;
  representativePeriod: number;
}

export interface CardSpendProgressBarBoxProps {
  cardName: string;
  benefitLabel: string;
  cardDiscount: number;
  minSpendLabel?: string;
  targetMinSpend: number;
  recognizedPreedSpend: number;
  hasSubPreedActive?: boolean;
  compact?: boolean;
  onOpenGuide?: () => void;
}

export const CardSpendProgressBarBox: React.FC<CardSpendProgressBarBoxProps> = ({
  cardName,
  cardDiscount,
  minSpendLabel,
  targetMinSpend,
  recognizedPreedSpend,
  hasSubPreedActive = false,
  compact = false,
  onOpenGuide,
}) => {
  const meta = buildCardSpendProgressMeta({
    targetMinSpend,
    recognizedPreedSpend,
    hasSubPreedActive,
    cardDiscount,
  });

  if (!meta.hasTarget && cardDiscount <= 0) return null;

  const barWidthPct = meta.isSatisfied
    ? 100
    : meta.recognizedPreedSpend > 0
    ? Math.max(8, meta.progressPct)
    : 0;

  return (
    <div
      className={`rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-800/70 ${
        compact ? 'p-2.5 sm:p-3 space-y-1.5' : 'p-3 sm:p-3.5 space-y-2'
      } min-w-0`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <CreditCard className="w-3.5 h-3.5 shrink-0 text-[#374151] dark:text-slate-300" />
          <span className="text-[11.5px] sm:text-xs font-extrabold text-[#111827] dark:text-slate-100 break-keep">
            {cardName} 전월실적
          </span>
        </div>
        <span
          className={`px-2 py-0.5 rounded-[3px] text-[10.5px] font-bold font-mono tabular-nums break-keep max-w-full text-right ${
            meta.isSatisfied
              ? 'bg-[#111827] dark:bg-blue-600 text-white'
              : meta.recognizedPreedSpend > 0
              ? 'bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-600 text-[#111827] dark:text-slate-200'
              : 'bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-600 text-[#374151] dark:text-slate-200'
          }`}
        >
          {meta.isSatisfied
            ? '100% 자동 충족 ✓'
            : meta.recognizedPreedSpend > 0
            ? `Hi구독플러스 납입 ${meta.progressPct}% 반영`
            : minSpendLabel || `월 ${meta.targetMinSpend.toLocaleString()}원`}
        </span>
      </div>

      <div className="space-y-1">
        <div className="ledger-row text-[11px] sm:text-xs">
          <span className="ledger-row-label font-semibold text-[#4B5563] dark:text-slate-300">
            {meta.hasSubPreedActive ? 'Hi구독플러스 월 납입 실적 인정액' : '전월 실적 기준'}
          </span>
          <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
            <span className="inline-block">월 {meta.recognizedPreedSpend.toLocaleString()}원</span>{' '}
            <span className="inline-block text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
              / {meta.targetMinSpend.toLocaleString()}원
            </span>
          </span>
        </div>

        <div
          className="relative h-2 w-full rounded-full bg-[#E5E7EB] dark:bg-slate-700/90 overflow-hidden"
          role="progressbar"
          aria-valuenow={meta.progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              meta.isSatisfied
                ? 'bg-[#1D4ED8]'
                : meta.recognizedPreedSpend > 0
                ? 'bg-[#374151] dark:bg-blue-500'
                : 'bg-slate-400'
            }`}
            style={{
              width: `${barWidthPct}%`,
              WebkitPrintColorAdjust: 'exact',
              printColorAdjust: 'exact',
            }}
          />
        </div>
      </div>

      {((!meta.isSatisfied && meta.recognizedPreedSpend > 0) || onOpenGuide) && (
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
          {!meta.isSatisfied && meta.recognizedPreedSpend > 0 && (
            <span className="font-medium text-[#374151] dark:text-slate-300 break-keep">
              잔여 생활비 실사용{' '}
              <strong className="font-extrabold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
                월 {meta.shortfall.toLocaleString()}원
              </strong>{' '}
              충족 시 적용
            </span>
          )}

          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="text-[#111827] dark:text-blue-300 font-bold underline cursor-pointer ml-auto shrink-0"
            >
              Hi구독플러스 →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const SubscriptionCardSpendGaugeCard: React.FC<
  SubscriptionCardSpendGaugeCardProps
> = ({
  cardName,
  benefitLabel,
  cardDiscount,
  minSpendLabel,
  targetCardMinSpend,
  hasSubPreedActive = false,
  recognizedPreedSpend,
  representativePeriod,
}) => {
  if (cardDiscount <= 0 || !cardName) return null;

  return (
    <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] overflow-hidden">
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/75 border-b border-[#E5E7EB] dark:border-slate-700 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <CreditCard className="w-4 h-4 text-[#111827] dark:text-slate-200 shrink-0" />
          <span className="text-xs sm:text-[13px] font-extrabold text-[#111827] dark:text-slate-100 tracking-tight break-keep">
            {cardName} 전월실적 안내
          </span>
        </div>
        <span className="text-xs font-bold text-[#111827] dark:text-slate-100 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-2 py-0.5 rounded-[3px] font-mono tabular-nums break-keep max-w-full">
          월 -{cardDiscount.toLocaleString()}원 {benefitLabel}
        </span>
      </div>

      <div className="p-3.5 sm:p-4 space-y-2">
        <CardSpendProgressBarBox
          cardName={cardName}
          benefitLabel={benefitLabel}
          cardDiscount={cardDiscount}
          minSpendLabel={minSpendLabel}
          targetMinSpend={targetCardMinSpend}
          recognizedPreedSpend={recognizedPreedSpend}
          hasSubPreedActive={hasSubPreedActive}
        />

        <p className="text-[11px] font-medium text-[#4B5563] dark:text-slate-400 leading-snug break-keep">
          ※ 제휴카드 월 {benefitLabel}(-{cardDiscount.toLocaleString()}원)은 구독기간({representativePeriod}개월) 적용 후 종료됩니다.
        </p>
      </div>
    </section>
  );
};

export interface GeneralPriceWaterfallCardProps {
  planData: GeneralPlanData | Record<string, any>;
  stepBadge?: string;
  accentTone?: 'crimson' | 'blue';
  customPostRows?: GeneralWaterfallRow[];
}

export const GeneralPriceWaterfallCard: React.FC<GeneralPriceWaterfallCardProps> = ({
  planData,
  stepBadge = 'STEP 2',
  accentTone = 'crimson',
  customPostRows,
}) => {
  const wf = buildGeneralWaterfallBreakdown(planData as GeneralPlanData);
  const postRows =
    customPostRows && customPostRows.length > 0 ? customPostRows : wf.postBenefitRows;

  return (
    <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 overflow-hidden bg-white dark:bg-[#131C2E]">
      <div className="px-3.5 sm:px-5 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/75 border-b border-[#111827] dark:border-slate-600 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {stepBadge && (
            <span className="px-2 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10.5px] font-bold shrink-0 whitespace-nowrap">
              {stepBadge}
            </span>
          )}
          <span className="text-xs sm:text-[13px] font-extrabold tracking-tight text-[#111827] dark:text-slate-100 break-keep">
            할인 및 최종 혜택가 산출 내역
          </span>
        </div>
        <span className="text-[11px] sm:text-xs font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap ml-auto">
          {wf.totalBenefit > 0
            ? `총 할인·혜택 -${wf.totalBenefit.toLocaleString()}원`
            : '기준 행사가'}
        </span>
      </div>

      <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/75">
        {/* 기준가 출발점 (단정한 검정 글씨) */}
        <div className="ledger-row px-3.5 sm:px-5 py-2.5 bg-white dark:bg-[#131C2E] text-xs sm:text-sm">
          <span className="ledger-row-label font-bold text-[#374151] dark:text-slate-300">
            제품 합계 금액 (기준 행사가)
          </span>
          <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
            {wf.baseSum.toLocaleString()}원
          </span>
        </div>

        {/* 1단계: 현장 즉시할인 및 결합 선지원 (깔끔한 검정/차콜 잉크) */}
        {wf.instantRows.length > 0 && (
          <>
            {wf.instantRows.map((row) => (
              <div key={row.key} className="ledger-row px-3.5 sm:px-5 py-2 bg-white dark:bg-[#131C2E]">
                <div className="ledger-row-label space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-300 text-[10px] font-bold shrink-0 whitespace-nowrap">
                      {row.badge || '즉시할인'}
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
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}
            {wf.instantRows.length >= 2 && (
              <div className="ledger-row px-3.5 sm:px-5 py-1.5 bg-[#FAFAFA] dark:bg-slate-800/40 text-xs">
                <span className="ledger-row-label font-bold text-[#4B5563] dark:text-slate-300">
                  결제 전 할인 합계
                </span>
                <span className="ledger-row-value font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  -{wf.totalInstantDeduct.toLocaleString()}원
                </span>
              </div>
            )}
          </>
        )}

        {/* 당일 매장 카드 실결제가 (중간 구분선 강조 · 진한 다크네이비/검정) */}
        <div className="ledger-row px-3.5 sm:px-5 py-3 bg-[#F8FAFC] dark:bg-slate-800/90 border-y border-[#CBD5E1] dark:border-slate-600">
          <div className="ledger-row-label">
            <div className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-white">
              ① 당일 카드 실결제가
            </div>
          </div>
          <span className="ledger-row-value text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white font-mono tabular-nums">
            <SpringNumberFlow value={wf.payPrice} suffix="원" />
          </span>
        </div>

        {/* 2단계: 결제 후 추후 받는 환급·적립 혜택 (깔끔한 검정/차콜 잉크) */}
        {postRows.length > 0 && (
          <>
            {postRows.map((row) => (
              <div key={row.key} className="ledger-row px-3.5 sm:px-5 py-2 bg-white dark:bg-[#131C2E]">
                <div className="ledger-row-label space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#374151] dark:text-slate-300 text-[10px] font-bold shrink-0 whitespace-nowrap">
                      {row.badge || '사후혜택'}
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
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}
            {postRows.length >= 2 && (
              <div className="ledger-row px-3.5 sm:px-5 py-1.5 bg-[#FAFAFA] dark:bg-slate-800/40 text-xs">
                <span className="ledger-row-label font-bold text-[#4B5563] dark:text-slate-300">
                  사후 캐시백 · 적립 합계
                </span>
                <span className="ledger-row-value font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  -{wf.totalPostBenefit.toLocaleString()}원
                </span>
              </div>
            )}
          </>
        )}

        {/* 최종 혜택가 (임팩트 레드 #E60012 강조) */}
        <div
          className={`ledger-row px-3.5 sm:px-5 py-3.5 border-t-2 ${
            accentTone === 'blue'
              ? 'bg-[#F8FAFC] dark:bg-blue-950/35 border-[#111827] dark:border-blue-500'
              : 'bg-[#FFF1F2]/55 dark:bg-rose-950/35 border-[#E60012] dark:border-rose-500'
          }`}
        >
          <div className="ledger-row-label space-y-0.5">
            <div className="text-sm sm:text-base font-black text-[#111827] dark:text-white">
              ② 최종 혜택가
            </div>
            {wf.surplusNetAmount > 0 && (
              <div
                className={`inline-flex items-center px-2 py-0.5 rounded-[3px] text-white text-[10.5px] font-bold ${
                  accentTone === 'blue' ? 'bg-[#1D4ED8]' : 'bg-[#E60012]'
                }`}
              >
                +{wf.surplusNetAmount.toLocaleString()}원 초과 혜택
              </div>
            )}
          </div>
          <span
            className={`ledger-row-value text-xl sm:text-2xl font-black font-mono tabular-nums ${
              accentTone === 'blue'
                ? 'text-[#E60012] dark:text-[#FF4D5A]'
                : 'text-[#E60012] dark:text-[#FF4D5A]'
            }`}
          >
            <SpringNumberFlow value={wf.finalNetPrice} suffix="원" />
          </span>
        </div>
      </div>
    </section>
  );
};

export interface SubscriptionBillingExamplePopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  subSummary: ReturnType<typeof calculateSubscriptionSummary> | Record<string, any>;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
}

export const SubscriptionBillingExamplePopupModal: React.FC<
  SubscriptionBillingExamplePopupModalProps
> = ({
  isOpen,
  onClose,
  subSummary,
  fmtCat = (v) => (v || '').trim(),
  fmtModel = (v) => (v || '').trim(),
}) => {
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

  if (!isOpen) return null;

  const meta = (subSummary as any)?.firstMonthBillingMeta;
  if (!meta || !meta.hasPrincipal) return null;

  const hiPlusMonthly = Math.max(
    0,
    Number((subSummary as any)?.hiPlusMonthly ?? meta.phase1HiPlusMonthly) || 0
  );
  const cardDiscount = Math.max(
    0,
    Number((subSummary as any)?.cardDiscount ?? meta.cardDiscount) || 0
  );
  const hasPreed = hiPlusMonthly > 0;
  const hasCard = cardDiscount > 0;
  const hasAnyBenefit = hasPreed || hasCard;

  const benefitTitle =
    hasPreed && hasCard
      ? '지원금·제휴카드 적용 체감가'
      : hasPreed
      ? '지원금 적용 체감가'
      : hasCard
      ? '제휴카드 적용 체감가'
      : '실제 부담 금액';

  const fmtFeel = (v: number) =>
    v < 0
      ? `0원 (+${Math.abs(v).toLocaleString()}원 입금)`
      : `${Math.max(0, v).toLocaleString()}원`;

  const itemRows: any[] = Array.isArray(meta.itemRows) ? meta.itemRows : [];
  const phaseRows: any[] = Array.isArray(meta.phaseRows) ? meta.phaseRows : [];
  const totalBilledPrincipal = itemRows.reduce(
    (s, r) => s + (Number(r.billedPrincipal) || 0),
    0
  );

  const modalNode = (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="구독 실 청구예시 및 혜택 적용 체감가 상세"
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
                구독 월별 실 청구예시 및 체감가 상세
              </h3>
              <p className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep leading-tight">
                구독 품목별 십원단위 첫달 일괄 청구 · 2회차부터 십원단위 제외
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="실 청구예시 팝업 닫기"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto overscroll-contain space-y-4 text-xs">
          {/* 1. 회차별 실 청구금액 vs 지원금·제휴카드 적용 체감가 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-[#111827] dark:text-white">
                ① 회차별 실제 카드 청구금 · {benefitTitle}
              </span>
              {hasAnyBenefit && (
                <span className="text-[10.5px] font-bold text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums break-keep">
                  {hasPreed && hasCard
                    ? `지원금 -${hiPlusMonthly.toLocaleString()}원 · 카드 -${cardDiscount.toLocaleString()}원`
                    : hasPreed
                    ? `지원금 월 -${hiPlusMonthly.toLocaleString()}원`
                    : `제휴카드 월 -${cardDiscount.toLocaleString()}원`}
                </span>
              )}
            </div>

            <div className="rounded-lg border border-[#D1D5DB] dark:border-slate-700 overflow-x-auto">
              <table className="w-full text-left border-collapse text-[10.5px] sm:text-xs">
                <thead>
                  <tr className="bg-[#111827] dark:bg-slate-800 text-white text-[10px] sm:text-[11px]">
                    <th className="py-2 px-2 sm:px-2.5 font-bold break-keep">청구 구간</th>
                    <th className="py-2 px-2 sm:px-2.5 font-bold text-right break-keep">
                      실제 카드 청구금
                    </th>
                    {hasAnyBenefit && (
                      <th className="py-2 px-2 sm:px-2.5 font-bold text-right break-keep">
                        지원금·카드 혜택
                      </th>
                    )}
                    <th className="py-2 px-2 sm:px-2.5 font-bold text-right break-keep">
                      {benefitTitle}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 bg-white dark:bg-[#131C2E]">
                  {phaseRows.map((row, idx) => (
                    <tr
                      key={row.key}
                      className={
                        idx === 0 ? 'bg-[#EFF6FF]/60 dark:bg-blue-950/30' : ''
                      }
                    >
                      <td className="py-2 px-2 sm:px-2.5 font-bold text-[#111827] dark:text-slate-100 break-keep">
                        <div>{row.label}</div>
                        {idx === 0 && meta.hasTenWonDifference && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-[#FEE2E2] dark:bg-red-950 text-[#DC2626] dark:text-red-300 text-[9.5px] font-extrabold">
                            품목별 십원단위 합산
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
                        {idx === 0
                          ? `${row.cardBill.toLocaleString()}원`
                          : `월 ${row.cardBill.toLocaleString()}원`}
                      </td>
                      {hasAnyBenefit && (
                        <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-bold text-[#374151] dark:text-slate-300 whitespace-nowrap">
                          {row.totalBenefit > 0
                            ? `-${row.totalBenefit.toLocaleString()}원`
                            : '0원'}
                        </td>
                      )}
                      <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-black text-[#E60012] dark:text-[#FF4D5A] whitespace-nowrap">
                        {idx === 0
                          ? fmtFeel(row.netFeel)
                          : `월 ${fmtFeel(row.netFeel)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. 구독 품목별 별도 산출 내역 */}
          {itemRows.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-[#111827] dark:text-white">
                  ② 구독 품목별 실 청구금 내역 ({itemRows.length}품목 개별 산출)
                </span>
                <span className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400">
                  품목마다 십원단위 별도 계산
                </span>
              </div>

              <div className="rounded-lg border border-[#D1D5DB] dark:border-slate-700 overflow-x-auto">
                <table className="w-full text-left border-collapse text-[10.5px] sm:text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] dark:bg-slate-800/90 border-b border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[10px] sm:text-[11px]">
                      <th className="py-2 px-2 sm:px-2.5 font-extrabold break-keep">
                        구독 품목 (약정)
                      </th>
                      <th className="py-2 px-2 sm:px-2.5 font-extrabold text-right break-keep">
                        약정원금
                      </th>
                      <th className="py-2 px-2 sm:px-2.5 font-extrabold text-right break-keep">
                        첫달 실청구
                      </th>
                      <th className="py-2 px-2 sm:px-2.5 font-extrabold text-right break-keep">
                        2회차~ 월청구
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 bg-white dark:bg-[#131C2E]">
                    {itemRows.map((it) => {
                      const catText = fmtCat(it.category) || `품목 ${it.index}`;
                      const modText = fmtModel(it.modelName);
                      return (
                        <tr key={`sub-bill-item-${it.index}`}>
                          <td className="py-2 px-2 sm:px-2.5 font-bold text-[#111827] dark:text-slate-100 break-keep">
                            <div>
                              {it.index}. {catText}{' '}
                              <span className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400">
                                ({it.period}개월)
                              </span>
                            </div>
                            {modText && (
                              <div className="text-[10px] font-mono text-[#6B7280] dark:text-slate-400 break-all">
                                {modText}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-semibold text-[#374151] dark:text-slate-300 whitespace-nowrap">
                            <div>{it.billedPrincipal.toLocaleString()}원</div>
                            {it.principalDiscount > 0 && (
                              <div className="text-[9.5px] text-[#E60012] dark:text-[#FF4D5A]">
                                (-{it.principalDiscount.toLocaleString()}원 반영)
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
                            {it.firstMonthCardBill.toLocaleString()}원
                          </td>
                          <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-bold text-[#374151] dark:text-slate-200 whitespace-nowrap">
                            월 {it.subsequentCardBill.toLocaleString()}원
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {itemRows.length >= 2 && (
                    <tfoot>
                      <tr className="bg-[#F8FAFC] dark:bg-slate-800/90 border-t-2 border-[#111827] dark:border-slate-600 font-extrabold">
                        <td className="py-2 px-2 sm:px-2.5 text-[#111827] dark:text-white break-keep">
                          품목 합산 ({itemRows.length}품목)
                        </td>
                        <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums text-[#374151] dark:text-slate-300 whitespace-nowrap">
                          {totalBilledPrincipal.toLocaleString()}원
                        </td>
                        <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-black text-[#E60012] dark:text-[#FF4D5A] whitespace-nowrap">
                          {meta.firstMonthCardBill.toLocaleString()}원
                        </td>
                        <td className="py-2 px-2 sm:px-2.5 text-right font-mono tabular-nums font-black text-[#111827] dark:text-white whitespace-nowrap">
                          월 {meta.subsequentCardBill.toLocaleString()}원
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-[#F8FAFC] dark:bg-slate-900/80 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2 text-[11px] font-medium text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
            ※ 구독 결제는 전체 합계 금액이 아닌 <strong className="font-bold text-[#111827] dark:text-white">각 구독 품목별로 별도 계산</strong>되어 품목마다 십원단위 금액이 첫 달(1회차)에 일괄 청구되며, 2회차부터는 십원단위를 제외한 금액으로 매월 청구됩니다.
          </div>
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

export interface SubscriptionFirstMonthBillingNoticeProps {
  subSummary: ReturnType<typeof calculateSubscriptionSummary> | Record<string, any>;
  className?: string;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
}

export const SubscriptionFirstMonthBillingNotice: React.FC<
  SubscriptionFirstMonthBillingNoticeProps
> = ({ subSummary, className = '', fmtCat, fmtModel }) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const meta = (subSummary as any)?.firstMonthBillingMeta;
  if (!meta || !meta.hasPrincipal) return null;

  return (
    <>
      <div
        className={`no-print flex items-center text-[10.5px] sm:text-[11px] leading-snug ${className}`}
      >
        <button
          type="button"
          onClick={() => setIsPopupOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[#FEF2F2] dark:bg-red-950/40 hover:bg-[#FEE2E2] dark:hover:bg-red-950/60 border border-[#FECACA] dark:border-red-800/70 text-[#111827] dark:text-slate-100 text-[10.5px] sm:text-[11px] font-extrabold cursor-pointer transition shrink-0"
        >
          <span
            className="text-[#DC2626] dark:text-red-400 font-black"
            aria-hidden="true"
          >
            *
          </span>
          <ListOrdered className="w-3 h-3 text-[#DC2626] dark:text-red-400 shrink-0" />
          <span>실 청구예시 보기</span>
        </button>
      </div>

      <SubscriptionBillingExamplePopupModal
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        subSummary={subSummary}
        fmtCat={fmtCat}
        fmtModel={fmtModel}
      />
    </>
  );
};

export interface SubscriptionTermTotalsBoxProps {
  subSummary: ReturnType<typeof calculateSubscriptionSummary> | Record<string, any>;
  compact?: boolean;
}

export const SubscriptionTermTotalsBox: React.FC<SubscriptionTermTotalsBoxProps> = ({
  subSummary,
  compact = false,
}) => {
  const totals = buildSubscriptionTermTotalsBreakdown(
    subSummary as ReturnType<typeof calculateSubscriptionSummary>
  );

  return (
    <div className={`@container min-w-0 ${compact ? 'space-y-2' : 'space-y-2.5'}`}>
      {/* 36·60개월 혼합 또는 60개월 구독 + 36개월 프리드 집중 수령 시 좌우 2열(좁은 폭 1열) 구간별 체감 구독료 표기 */}
      {totals.hasMultiPhaseFeel && totals.phases.length >= 2 && (
        <div className="grid grid-cols-1 @min-[380px]:grid-cols-2 mobile-keep-grid gap-2">
          {totals.phases.map((phase) => (
            <div
              key={phase.key}
              className="rounded-[4px] px-2.5 sm:px-3.5 py-2.5 border border-[#D1D5DB] dark:border-slate-700 bg-[#FAFAFA] dark:bg-slate-900/90 min-w-0 overflow-hidden flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between gap-1 flex-wrap pb-1 border-b border-[#E5E7EB] dark:border-slate-700/70">
                <span className="text-[11.5px] sm:text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                  {phase.startMonth}~{phase.endMonth}개월
                </span>
                <span className="px-1.5 py-0.5 rounded-[3px] bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-[10px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
                  {totals.isPreed36On60Sub && !totals.isMixedPeriod
                    ? phase.hiPlusMonthly > 0
                      ? 'Hi구독플러스 지원'
                      : '지원 종료'
                    : `${phase.activeItemCount}품목`}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5 text-[11px] font-mono tabular-nums">
                <span className="font-sans font-semibold text-[#4B5563] dark:text-slate-400 break-keep">
                  원 구독료
                </span>
                <span className="font-bold text-[#111827] dark:text-slate-100 ml-auto text-right break-keep">
                  {phase.rawBaseMonthly !== phase.baseMonthly ? (
                    <>
                      <span className="inline-block line-through text-[#9CA3AF] mr-1 text-[10px]">
                        {phase.rawBaseMonthly.toLocaleString()}
                      </span>
                      <span className="inline-block">월{'\u00A0'}{phase.baseMonthly.toLocaleString()}원</span>
                    </>
                  ) : (
                    <span className="inline-block">월{'\u00A0'}{phase.rawBaseMonthly.toLocaleString()}원</span>
                  )}
                </span>
              </div>

              <div>
                {phase.surplusFinalMonthly > 0 ? (
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                      <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 break-keep">
                        체감 구독료
                      </span>
                      <span className="text-sm sm:text-base font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums ml-auto leading-tight">
                        <span className="font-sans text-[10.5px] font-extrabold mr-1 align-baseline">
                          체감가
                        </span>
                        월{'\u00A0'}0원
                      </span>
                    </div>
                    <div className="inline-flex items-center px-1.5 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10px] font-bold font-mono tabular-nums break-keep max-w-full">
                      +월{'\u00A0'}{phase.surplusFinalMonthly.toLocaleString()}원 입금
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5">
                    <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 break-keep">
                      체감 구독료
                    </span>
                    <span className="text-sm sm:text-base font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums ml-auto leading-tight">
                      <span className="font-sans text-[10.5px] font-extrabold mr-1 align-baseline">
                        체감가
                      </span>
                      월{'\u00A0'}{phase.effectiveFinalMonthly.toLocaleString()}원
                    </span>
                  </div>
                )}
              </div>

              <div className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-400 font-mono tabular-nums break-keep pt-1 border-t border-[#E5E7EB] dark:border-slate-700/70">
                {phase.surplusFinalMonthly > 0
                  ? `${phase.months}개월 +${phase.phaseSurplusTotal.toLocaleString()}원`
                  : `${phase.months}개월 합계 ${phase.phasePaidTotal.toLocaleString()}원`}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 약정 원금 → 중간 차감(검정/차콜) → 최종 혜택가(#1D4ED8 단일 강조) */}
      <div className="rounded-[4px] bg-white dark:bg-slate-900/90 border border-[#D1D5DB] dark:border-slate-700 px-3 sm:px-3.5 py-2.5 space-y-1.5 text-xs">
        <div className="ledger-row">
          <span className="ledger-row-label font-bold text-[#374151] dark:text-slate-300">
            약정 원금 합계
          </span>
          <span className="ledger-row-value font-extrabold text-[#111827] dark:text-white font-mono tabular-nums">
            {totals.totalPrincipal.toLocaleString()}원
          </span>
        </div>

        {totals.subPrepayDiscount > 0 && (
          <div className="ledger-row text-[11.5px] text-[#111827] dark:text-slate-200">
            <span className="ledger-row-label font-semibold text-[#374151] dark:text-slate-300">
              (-) 선납금 7% 즉시할인
            </span>
            <span className="ledger-row-value font-bold font-mono tabular-nums">
              -{totals.subPrepayDiscount.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.subInstantDiscount > 0 && (
          <div className="ledger-row text-[11.5px] text-[#111827] dark:text-slate-200">
            <span className="ledger-row-label font-semibold text-[#374151] dark:text-slate-300">
              (-) 추가 즉시할인
            </span>
            <span className="ledger-row-value font-bold font-mono tabular-nums">
              -{totals.subInstantDiscount.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.subLotteBillingDiscount > 0 && (
          <div className="ledger-row text-[11.5px] text-[#111827] dark:text-slate-200">
            <span className="ledger-row-label font-semibold text-[#374151] dark:text-slate-300">
              (-) 5% 청구할인
            </span>
            <span className="ledger-row-value font-bold font-mono tabular-nums">
              -{totals.subLotteBillingDiscount.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.preedTermSupport > 0 && (
          <div className="ledger-row text-[11.5px] text-[#111827] dark:text-slate-200">
            <span className="ledger-row-label font-semibold text-[#374151] dark:text-slate-300">
              (-) 구독지원금 총액 (
              {totals.preedComboLabel ||
                (totals.preedTotalAccounts > 0
                  ? `Hi구독플러스 ${totals.preedTotalAccounts}구좌`
                  : 'Hi구독플러스')}
              {totals.isPreed36On60Sub ? ' · 36개월 수령' : ''})
            </span>
            <span className="ledger-row-value font-bold font-mono tabular-nums">
              -{totals.preedTermSupport.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.cardTermDiscount > 0 && (
          <div className="ledger-row text-[11.5px] text-[#111827] dark:text-slate-200">
            <span className="ledger-row-label font-semibold text-[#374151] dark:text-slate-300">
              (-) 제휴카드 총 혜택
            </span>
            <span className="ledger-row-value font-bold font-mono tabular-nums">
              -{totals.cardTermDiscount.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.oneTimeCashback > 0 && (
          <div className="ledger-row text-[11.5px] text-[#111827] dark:text-slate-200">
            <span className="ledger-row-label font-semibold text-[#374151] dark:text-slate-300">
              {totals.subTierCashback > 0 && totals.subExtraCashback > 0
                ? '(-) 금액대·추가 캐시백'
                : totals.subTierCashback > 0
                ? '(-) 금액대별 캐시백'
                : '(-) 추가 캐시백'}
            </span>
            <span className="ledger-row-value font-bold font-mono tabular-nums">
              -{totals.oneTimeCashback.toLocaleString()}원
            </span>
          </div>
        )}

        <div className="pt-2 border-t-2 border-[#111827] dark:border-slate-600 ledger-row items-center">
          <div className="ledger-row-label flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="text-xs sm:text-sm font-black text-[#111827] dark:text-white">
              최종 혜택가
            </span>
            {totals.subActualPrepayPaid > 0 && (
              <span className="text-[11px] sm:text-xs font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
                (고객 실제 선납금 {totals.subActualPrepayPaid.toLocaleString()}원 포함)
              </span>
            )}
          </div>
          <div className="ledger-row-value flex flex-wrap items-center justify-end gap-1.5">
            {totals.finalTermNetTotal < 0 && (
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
                +{Math.abs(totals.finalTermNetTotal).toLocaleString()}원 입금
              </span>
            )}
            <span className="text-base sm:text-xl font-black font-mono tabular-nums whitespace-nowrap text-[#E60012] dark:text-[#FF4D5A]">
              {totals.finalTermNetTotal < 0
                ? '0원'
                : `${totals.displayFinalTermNetTotal.toLocaleString()}원`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface SubscriptionBottomNetSummaryCardProps {
  subSummary: ReturnType<typeof calculateSubscriptionSummary> | Record<string, any>;
}

export const SubscriptionBottomNetSummaryCard: React.FC<
  SubscriptionBottomNetSummaryCardProps
> = ({ subSummary }) => {
  const totals = buildSubscriptionTermTotalsBreakdown(
    subSummary as ReturnType<typeof calculateSubscriptionSummary>
  );

  const subFormulaParts: string[] = [
    `약정 원금 ${totals.totalPrincipal.toLocaleString()}원`,
  ];
  if (totals.subPrepayDiscount > 0) {
    subFormulaParts.push(
      `선납 7% 할인 -${totals.subPrepayDiscount.toLocaleString()}원`
    );
  }
  if (totals.subInstantDiscount > 0) {
    subFormulaParts.push(
      `즉시할인 -${totals.subInstantDiscount.toLocaleString()}원`
    );
  }
  if (totals.subLotteBillingDiscount > 0) {
    subFormulaParts.push(
      `5% 청구할인 -${totals.subLotteBillingDiscount.toLocaleString()}원`
    );
  }
  if (totals.preedTermSupport > 0) {
    subFormulaParts.push(
      `구독지원금 -${totals.preedTermSupport.toLocaleString()}원`
    );
  }
  if (totals.cardTermDiscount > 0) {
    subFormulaParts.push(
      `제휴카드 -${totals.cardTermDiscount.toLocaleString()}원`
    );
  }
  if (totals.oneTimeCashback > 0) {
    subFormulaParts.push(
      `캐시백 -${totals.oneTimeCashback.toLocaleString()}원`
    );
  }

  return (
    <div
      data-testid="subscription-bottom-net-summary"
      className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#E60012] dark:border-t-rose-500 bg-[#FFF1F2]/55 dark:bg-rose-950/30 px-3.5 sm:px-4 py-3 ledger-row items-center"
    >
      <div className="ledger-row-label space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm sm:text-base font-black text-[#111827] dark:text-white break-keep">
            최종 혜택가
          </span>
          {totals.periodLabel && (
            <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#FECDD3] dark:border-rose-500/40 text-[10.5px] font-extrabold text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap">
              약정 {totals.periodLabel}
            </span>
          )}
          {totals.totalSubBenefit > 0 && (
            <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
              총 할인·지원 -{totals.totalSubBenefit.toLocaleString()}원
            </span>
          )}
        </div>
        <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
          {subFormulaParts.join(' · ')}
          {totals.subActualPrepayPaid > 0
            ? ` (실제 선납금 ${totals.subActualPrepayPaid.toLocaleString()}원 포함)`
            : ''}
        </div>
      </div>

      <div className="ledger-row-value flex flex-wrap items-center justify-end gap-1.5">
        {totals.finalTermNetTotal < 0 && (
          <span className="px-2 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
            +{Math.abs(totals.finalTermNetTotal).toLocaleString()}원 입금
          </span>
        )}
        <span className="text-xl sm:text-2xl font-black font-mono tabular-nums whitespace-nowrap text-[#E60012] dark:text-[#FF4D5A]">
          {totals.finalTermNetTotal < 0 ? (
            '0원'
          ) : (
            <SpringNumberFlow
              value={totals.displayFinalTermNetTotal}
              suffix="원"
            />
          )}
        </span>
      </div>
    </div>
  );
};

export interface HybridBottomCombinedNetSummaryCardProps {
  generalRawNet: number;
  subFinalTotalFee: number;
  hybridCombinedNetTotal: number;
  hybridTotalDiscountAndSupport?: number;
  periodLabel?: string;
}

export const HybridBottomCombinedNetSummaryCard: React.FC<
  HybridBottomCombinedNetSummaryCardProps
> = ({
  generalRawNet,
  subFinalTotalFee,
  hybridCombinedNetTotal,
  hybridTotalDiscountAndSupport = 0,
  periodLabel,
}) => {
  return (
    <div
      data-testid="hybrid-bottom-net-summary"
      className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 border-t-2 border-t-[#E60012] dark:border-t-rose-500 bg-[#FFF1F2]/55 dark:bg-rose-950/30 px-3.5 sm:px-4 py-3.5 ledger-row items-center"
    >
      <div className="ledger-row-label space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm sm:text-base font-black text-[#111827] dark:text-white break-keep">
            통합 최종 혜택 합계 (최종 혜택가)
          </span>
          {periodLabel && (
            <span className="px-2 py-0.5 rounded-[3px] bg-white dark:bg-slate-900 border border-[#FECDD3] dark:border-rose-500/40 text-[10.5px] font-extrabold text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap">
              일반 + 구독 {periodLabel}
            </span>
          )}
          {hybridTotalDiscountAndSupport > 0 && (
            <span className="text-[11px] font-bold text-[#374151] dark:text-slate-300 font-mono tabular-nums break-keep">
              총 할인·지원 -{hybridTotalDiscountAndSupport.toLocaleString()}원
            </span>
          )}
        </div>
        <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 font-mono tabular-nums break-keep">
          {subFinalTotalFee < 0
            ? `① 일반구매 최종 혜택가 ${generalRawNet.toLocaleString()}원 − ② 구독 약정 초과입금 ${Math.abs(
                subFinalTotalFee
              ).toLocaleString()}원`
            : `① 일반구매 최종 혜택가 ${generalRawNet.toLocaleString()}원 + ② 구독 약정 최종 혜택가 ${subFinalTotalFee.toLocaleString()}원`}
        </div>
      </div>
      <div className="ledger-row-value flex flex-wrap items-center justify-end gap-1.5">
        {hybridCombinedNetTotal < 0 && (
          <span className="px-2 py-0.5 rounded-[3px] bg-[#E60012] text-white text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
            +{Math.abs(hybridCombinedNetTotal).toLocaleString()}원 초과 혜택
          </span>
        )}
        <span className="text-xl sm:text-3xl font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap">
          <SpringNumberFlow value={hybridCombinedNetTotal} suffix="원" />
        </span>
      </div>
    </div>
  );
};

interface UnifiedComplianceAccordionProps {
  open: boolean;
  onToggle: () => void;
  hasHiPlus: boolean;
  hasGeneralHiPreed: boolean;
  hasWoongjinPlanFreed?: boolean;
  chevronUpIcon: React.ReactNode;
  chevronDownIcon: React.ReactNode;
}

export const UnifiedComplianceAccordion: React.FC<
  UnifiedComplianceAccordionProps
> = ({
  open,
  onToggle,
  hasHiPlus,
  hasGeneralHiPreed,
  hasWoongjinPlanFreed = false,
  chevronUpIcon,
  chevronDownIcon,
}) => {
  const preedRows = getPreedComplianceRows({
    hasHiPlus,
    hasGeneralHiPreed,
    hasWoongjinPlanFreed,
  });
  const productTitle = hasWoongjinPlanFreed
    ? 'Hi웅진플랜'
    : hasHiPlus && hasGeneralHiPreed
    ? 'Hi프리드 · Hi구독플러스'
    : hasHiPlus
    ? 'Hi구독플러스'
    : 'Hi프리드';

  return (
    <div className="rounded-[4px] bg-white dark:bg-[#131C2E] border border-[#D1D5DB] dark:border-slate-700 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#111827] dark:text-slate-100 break-keep">
            <ShieldCheck className="w-4 h-4 text-[#374151] dark:text-slate-400 shrink-0" />
            <span>
              {preedRows.length > 0
                ? `제휴카드 · ${productTitle} 필수 유의사항`
                : '제휴카드 · 프로모션 유의사항'}
            </span>
          </div>
          {preedRows.length > 0 && !open && (
            <p className="no-print text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 mt-0.5 pl-5.5 break-keep">
              {productTitle} 가입 조건 · 14일 청약철회 · 제1금융권 50% 지급보증 · 중도해지 기준 확인
            </p>
          )}
        </div>
        <span className="no-print text-[#374151] dark:text-slate-300 shrink-0">
          {open ? chevronUpIcon : chevronDownIcon}
        </span>
      </button>

      <div
        className={`${
          open ? 'block' : 'hidden print:block'
        } px-3.5 sm:px-4 pb-3.5 text-xs text-[#374151] dark:text-slate-300 space-y-2 leading-relaxed break-keep border-t border-[#E5E7EB] dark:border-slate-700 pt-3`}
      >
        <p className="text-[11px] text-[#4B5563] dark:text-slate-400">
          • 캐시백 및 제휴카드 월 혜택은 카드사 전월 실적 충족 및 당월 행사 기준이며 결제일에 따라 일부 변동될 수 있습니다.
        </p>

        {preedRows.length > 0 && (
          <div className="rounded-[4px] bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 p-3 space-y-1.5">
            <div className="text-[11px] font-extrabold text-[#111827] dark:text-slate-100 pb-1 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
              <span>{productTitle} 필수 고지</span>
              <span className="text-[10px] font-semibold text-[#6B7280] dark:text-slate-400">
                가입 전 필수 확인
              </span>
            </div>
            {preedRows.map((row) => (
              <div
                key={row.label}
                className="flex items-start gap-2 text-[10.5px] leading-snug break-keep"
              >
                <span className="px-1.5 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[9.5px] font-bold shrink-0 min-w-[48px] text-center">
                  {row.label}
                </span>
                <span className="text-[#374151] dark:text-slate-300 font-medium flex-1 min-w-0">
                  {row.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
