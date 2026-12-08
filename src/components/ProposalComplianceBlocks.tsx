import React from 'react';
import {
  AlertCircle,
  Check,
  CreditCard,
  Info,
  ShieldCheck,
  Wallet,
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
      className={`mt-1.5 rounded-xl border ${
        isAutoSatisfied
          ? 'bg-[#F0FDFA] dark:bg-teal-950/45 border-[#99F6E4] dark:border-teal-700/70 text-[#0F766E] dark:text-teal-200'
          : 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#BFDBFE] dark:border-blue-800/70 text-[#1D4ED8] dark:text-blue-300'
      } ${
        compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
      } font-bold leading-snug break-keep flex items-start gap-1.5`}
    >
      <CreditCard
        className={`w-4 h-4 shrink-0 mt-0.5 ${
          isAutoSatisfied
            ? 'text-[#0F766E] dark:text-teal-400'
            : 'text-[#1D4ED8] dark:text-blue-400'
        }`}
      />
      <div className="min-w-0">
        {isAutoSatisfied ? (
          <span>
            프리드 월 납입금 카드실적 자동 포함{' '}
            <strong className="font-mono tabular-nums font-black text-[#111827] dark:text-white">
              {recognizedPreedSpend.toLocaleString()}원
            </strong>{' '}
            → 추가 카드 사용액:{' '}
            <strong className="font-black text-[#0F766E] dark:text-teal-300">
              없음 (납입금만으로 실적 100% 자동 충족)
            </strong>
          </span>
        ) : (
          <span>
            프리드 월 납입금 카드실적 자동 포함{' '}
            <strong className="font-mono tabular-nums font-black text-[#111827] dark:text-white">
              {recognizedPreedSpend.toLocaleString()}원
            </strong>{' '}
            → 추가 필요 카드 사용:{' '}
            <strong className="font-mono tabular-nums font-black text-[#111827] dark:text-white">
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
      className={`rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 ${
        compact ? 'px-2.5 py-1.5 text-[10.5px]' : 'px-3.5 py-2 text-[11px]'
      } font-semibold text-[#374151] dark:text-slate-300 leading-snug break-keep flex items-start gap-1.5`}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4B5563] dark:text-slate-400" />
      <span>
        ※ 제휴카드 월 {benefitLabel}(
        <span className="font-mono tabular-nums">
          -{cardDiscount.toLocaleString()}원
        </span>
        )은 가전 구독기간({representativePeriod}개월) 동안 적용된 후 종료됩니다.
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
        compact ? 'mt-2 pt-2 space-y-1.5' : 'mt-2.5 pt-2.5 space-y-2'
      } border-t border-[#E5E7EB] dark:border-slate-700`}
    >
      <div
        className={`${
          compact ? 'text-xs' : 'text-xs sm:text-sm'
        } font-bold text-[#374151] dark:text-slate-300 leading-snug break-keep`}
      >
        ※ 프리드(Hi구독 플러스) 월 정액 납입금{' '}
        <strong className="text-sm sm:text-base font-mono tabular-nums font-black text-[#111827] dark:text-white">
          월 {totalMonthlyDeposit.toLocaleString()}원
        </strong>
        (1~90회 · 카드실적 자동 포함)은 별도 납입입니다
      </div>
      <div
        className={`rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border border-[#99F6E4] dark:border-teal-700/70 ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
        } font-bold text-[#0F766E] dark:text-teal-300 leading-snug break-keep`}
      >
        총 납입 원금{' '}
        <strong className="font-mono tabular-nums font-black text-[#111827] dark:text-white">
          {totalMaturityRefund.toLocaleString()}원
        </strong>
        (90회 완납 · 30개월 0원 거치) → 120개월 만기 시{' '}
        <strong className="font-mono tabular-nums font-black text-[#0F766E] dark:text-teal-300">
          {totalMaturityRefund.toLocaleString()}원(100%)
        </strong>{' '}
        전액 환급{' '}
        <span className="font-semibold text-[#4B5563] dark:text-slate-300">
          (상조·전환 미이용 시)
        </span>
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
      : hiSummary.comboLabel || `Hi구독 플러스 총 ${hiSummary.totalAccounts}구좌`;

  return (
    <section className="rounded-2xl border border-[#D1D5DB] dark:border-slate-700/80 bg-white dark:bg-[#131C2E] overflow-hidden">
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E5E7EB] dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-teal-400 shrink-0" />
          <span className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-slate-100 tracking-tight break-keep">
            지원상품(Hi구독 플러스) 납입금 · 100% 만기 환급 안내
          </span>
        </div>
        <span className="text-[11px] font-extrabold text-[#374151] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-2.5 py-0.5 rounded-full break-keep tabular-nums">
          {planSummaryLine} (총 {hiSummary.totalAccounts}구좌)
        </span>
      </div>

      <div className="p-3.5 sm:p-4 space-y-3 bg-white dark:bg-[#131C2E]">
        <div
          className={`grid mobile-keep-grid ${
            useMobileFluid
              ? 'grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4'
              : 'grid-cols-4'
          } gap-2.5 items-stretch`}
        >
          <div className="min-w-0 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 tracking-tight break-keep">
              ① 가전 총 지원금
            </span>
            <span className="text-[clamp(1rem,4vw,1.3rem)] font-black text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums break-keep tracking-tight mt-1">
              {hiSummary.totalHiPlusSupport.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-semibold text-[#374151] dark:text-slate-300 mt-0.5 leading-snug break-keep tabular-nums">
              월 -{hiSummary.monthlyHiPlusSupport.toLocaleString()}원 ×{' '}
              {representativePeriod}개월
            </span>
          </div>

          <div className="min-w-0 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-extrabold text-[#374151] dark:text-slate-300 tracking-tight break-keep">
              ② 프리드 월 납입금
            </span>
            <span className="text-[clamp(1rem,4vw,1.35rem)] font-black text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-bold text-[#1D4ED8] dark:text-blue-300 mt-0.5 leading-snug break-keep">
              1~90회 · 카드실적 자동 포함
            </span>
          </div>

          <div className="min-w-0 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-extrabold text-[#374151] dark:text-slate-300 tracking-tight break-keep">
              ③ 91~120개월 거치
            </span>
            <span className="text-[clamp(1rem,4vw,1.3rem)] font-black text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1">
              월 0원
            </span>
            <span className="text-[10.5px] font-semibold text-[#4B5563] dark:text-slate-400 mt-0.5 leading-snug break-keep">
              30개월 무납입 거치 유지
            </span>
          </div>

          <div className="min-w-0 rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border border-[#99F6E4] dark:border-teal-700 px-3 py-2.5 flex flex-col justify-between">
            <span className="text-[11px] font-extrabold text-[#0F766E] dark:text-teal-300 tracking-tight break-keep">
              ④ 120개월 만기 환급
            </span>
            <span className="text-[clamp(1rem,4vw,1.3rem)] font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums break-keep tracking-tight mt-1">
              {hiSummary.totalMaturityRefund.toLocaleString()}원
            </span>
            <span className="text-[10.5px] font-bold text-[#0F766E] dark:text-teal-400 mt-0.5 leading-snug break-keep">
              미이용 시 원금 100% 환급
            </span>
          </div>
        </div>

        {showGeneralLine &&
          generalHiPreedSummary &&
          generalHiPreedSummary.totalAccounts > 0 && (
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-2.5 text-xs font-bold text-[#111827] dark:text-slate-100 flex flex-wrap items-center justify-between gap-2 break-keep">
              <span>
                일반 하이프리드 병행 (거치 없음 · 150회 만기): 월 납입금{' '}
                <strong className="text-sm font-black font-mono tabular-nums">
                  월 {generalHiPreedSummary.totalMonthlyDeposit.toLocaleString()}원
                </strong>
              </span>
              <span className="text-sm font-mono tabular-nums font-black text-[#0F766E] dark:text-teal-300">
                150회 만기 100% 환급{' '}
                {generalHiPreedSummary.totalMaturityRefund.toLocaleString()}원
              </span>
            </div>
          )}

        <div className="rounded-xl border border-[#BFDBFE] dark:border-blue-800/70 bg-[#EFF6FF]/75 dark:bg-blue-950/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[11px] font-extrabold">
              <Check className="w-3 h-3 stroke-[3]" />
              {fixedOpt.title}
            </span>
            <span className="text-xs font-bold text-[#111827] dark:text-slate-100 break-keep">
              {fixedOpt.desc}
            </span>
          </div>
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
    ? '롯데플랜 제휴카드 결제 및 지원상품(Hi웅진플랜) 1~90회차 정상 납입 유지 시 36개월간 매월 카드 청구할인 적용 (청구할인 전용 · 카드납+캐시백 및 현금 캐시백 불가, 매월 카드 청구액 한도 내 차감)'
    : hasHiPlus && hasGeneralHiPreed
    ? 'Hi구독 플러스(구독 계약 유지 및 1~90회 정상 납입) · 일반 하이프리드(하이마트 제휴카드 35개월 할부 결제 및 1~35회차 자동이체 유지 필수)'
    : hasHiPlus
    ? '가전 구독 계약 유지 및 지원상품(Hi구독 플러스) 1~90회차 정상 납입 유지 시 구독 기간 동안 매월 고객 계좌로 지원금 입금'
    : '하이마트 제휴카드 35개월 할부 선결제 및 1~35회차 자동이체 유지 필수 (매월 할부 원리금 100% 상쇄)';

  const maturityText = hasWoongjinPlanFreed
    ? '1~90회 정기 납입 + 91~120회(30개월) 무납입 거치 후 총 120개월 만기 도래 시 해약 신청하면 납입 원금 100% 전액 환급 (상조·전환 서비스 미이용 시)'
    : hasHiPlus && hasGeneralHiPreed
    ? 'Hi구독 플러스(1~90회 납입 + 30개월 무납입 거치 · 120개월 만기) / 일반 하이프리드(거치기간 없이 1~150회[150개월] 납입 완료 시 만기) 도래 후 해약 신청 시 납입 원금 100% 환급 (상조·전환 서비스 미이용 시)'
    : hasHiPlus
    ? '1~90회 납입 + 30개월 무납입 거치 후 총 120개월 만기 도래 시 해약 신청하면 납입 원금 100% 전액 환급 (상조·전환 서비스 미이용 시)'
    : '별도 거치기간 없이 1~150회(150개월) 납입 완료 후 해약 신청 시 납입 원금 100% 전액 환급 (상조·전환 서비스 미이용 시)';

  return [
    { label: '가입 조건', text: conditionText },
    { label: '만기 환급', text: maturityText },
    {
      label: '중도 해지',
      text: "만기 전 중도 해지 또는 월 부금 3회 이상 연체 시 가전 지원금 지급 중단·환수 및 잔여 할부금·구독료 본인 부담 전환. 해약환급금은 공정거래위원회 '선불식 할부계약의 해제에 따른 해약환급금 산정기준 고시'에 따라 납입 원금보다 적거나 없을 수 있습니다.",
    },
    {
      label: '청약철회',
      text: '할부거래에 관한 법률 제24조에 의거 계약서 수령일(미수령 시 계약일)로부터 14일 이내 청약철회 가능 (단, 가전 지원금·서비스 개시 시 관련 정산 기준 적용).',
    },
    {
      label: '상품 성격',
      text: '예·적금·보험 등 금융상품이 아닌 웅진프리드라이프 선불식 할부거래(상조·라이프케어) 상품이며, 할부거래법 제27조에 따라 선수금의 50%를 제1금융권(우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행) 지급보증·예치 계약으로 보전합니다.',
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

  return (
    <section className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#E5E7EB] dark:border-slate-700">
        <span className="text-[11.5px] font-black text-[#111827] dark:text-slate-100 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
          <span>가입 전 꼭 확인하세요</span>
        </span>
        <span className="text-[10px] font-bold text-[#4B5563] dark:text-slate-400">
          웅진프리드라이프 제휴 결합 필수 안내
        </span>
      </div>
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start gap-2 text-[10.5px] leading-snug break-keep"
          >
            <span className="px-1.5 py-0.5 rounded bg-[#111827] dark:bg-slate-700 text-white text-[9.5px] font-extrabold shrink-0 min-w-[50px] text-center">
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

  const fixedOpt = HI_PLUS_PAYOUT_OPTIONS[0];

  const planSummaryLine =
    hiSummary.activePlans && hiSummary.activePlans.length > 0
      ? hiSummary.activePlans
          .map((p) => `${p.plan.name} × ${p.count}구좌`)
          .join(' + ')
      : hiSummary.comboLabel || `Hi구독 플러스 ${hiSummary.totalAccounts}구좌`;

  return (
    <section className="rounded-2xl border border-[#D1D5DB] dark:border-slate-700/80 bg-white dark:bg-[#131C2E] overflow-hidden">
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E5E7EB] dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Wallet className="w-4 h-4 text-[#0F766E] dark:text-teal-400 shrink-0" />
          <span className="text-xs sm:text-sm font-black text-[#111827] dark:text-slate-100 tracking-tight break-keep">
            프리드 정액 납입 · 100% 원금 환급 구조
          </span>
        </div>
        <span className="text-[11px] sm:text-xs font-extrabold text-[#374151] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 px-2.5 py-0.5 rounded-full break-keep tabular-nums">
          {planSummaryLine}
        </span>
      </div>

      <div className="p-3.5 sm:p-4 space-y-3 bg-white dark:bg-[#131C2E]">
        <div
          className={`grid mobile-keep-grid ${
            useMobileFluid
              ? 'grid-cols-1 min-[520px]:grid-cols-3'
              : 'grid-cols-3'
          } gap-2.5 items-stretch`}
        >
          <div className="min-w-0 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-3 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <span className="text-xs font-extrabold text-[#374151] dark:text-slate-300 tracking-tight break-keep">
                1~90회 정액 납입금
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#BFDBFE] dark:border-blue-800 text-[#1D4ED8] dark:text-blue-300 text-[10px] font-extrabold shrink-0">
                카드실적 포함
              </span>
            </div>
            <span className="text-lg sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1.5">
              월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
            </span>
            <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 mt-1 leading-snug break-keep">
              7년 6개월 별도 정기 납입
            </span>
          </div>

          <div className="min-w-0 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-3 flex flex-col justify-between">
            <span className="text-xs font-extrabold text-[#374151] dark:text-slate-300 tracking-tight break-keep">
              91~120회 무납입 거치
            </span>
            <span className="text-lg sm:text-2xl font-black text-[#111827] dark:text-white font-mono tabular-nums break-keep tracking-tight mt-1.5">
              월 0원
            </span>
            <span className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 mt-1 leading-snug break-keep">
              30개월 추가 납입 없음
            </span>
          </div>

          <div className="min-w-0 rounded-xl bg-[#F0FDFA] dark:bg-teal-950/35 border border-[#99F6E4] dark:border-teal-700 px-3.5 py-3 flex flex-col justify-between">
            <span className="text-xs font-extrabold text-[#0F766E] dark:text-teal-300 tracking-tight break-keep">
              120회(10년) 만기 환급
            </span>
            <span className="text-lg sm:text-2xl font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums break-keep tracking-tight mt-1.5">
              {hiSummary.totalMaturityRefund.toLocaleString()}원
            </span>
            <span className="text-[11px] font-bold text-[#0F766E] dark:text-teal-400 mt-1 leading-snug break-keep">
              미이용 시 원금 100% 환급
            </span>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#374151] dark:text-slate-300 leading-snug break-keep">
          가전 구독 지원금은 구독 기간 동안 별도 입금되며, 프리드 납입금은 90회(월{' '}
          <strong className="font-mono tabular-nums font-black text-[#111827] dark:text-white">
            {hiSummary.totalMonthlyDeposit.toLocaleString()}원
          </strong>
          )로 마감된 뒤 30개월 0원 거치 후 120개월 만기 해약 신청 시 원금{' '}
          <strong className="font-mono tabular-nums font-black text-[#0F766E] dark:text-teal-300">
            {hiSummary.totalMaturityRefund.toLocaleString()}원(100%)
          </strong>
          을 전액 돌려받습니다 (상조·전환 미이용 시).
        </p>

        {showGeneralLine &&
          generalHiPreedSummary &&
          generalHiPreedSummary.totalAccounts > 0 && (
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#D1D5DB] dark:border-slate-700 px-3.5 py-2.5 text-xs font-bold text-[#111827] dark:text-slate-100 flex flex-wrap items-center justify-between gap-2 break-keep">
              <span>
                일반 하이프리드 병행 (거치 없음 · 150회 만기): 월 납입금{' '}
                <strong className="text-sm font-black font-mono tabular-nums">
                  월 {generalHiPreedSummary.totalMonthlyDeposit.toLocaleString()}원
                </strong>
              </span>
              <span className="text-sm font-mono tabular-nums font-black text-[#0F766E] dark:text-teal-300">
                150회 만기 100% 환급{' '}
                {generalHiPreedSummary.totalMaturityRefund.toLocaleString()}원
              </span>
            </div>
          )}

        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-extrabold text-[#111827] dark:text-white flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#111827] dark:bg-slate-700 text-white text-[11px] font-extrabold">
                <Check className="w-3 h-3 stroke-[3]" />
                {fixedOpt.title}
              </span>
              <span>납부 · 가전 지원금 수령 기준</span>
            </div>
            <div className="text-xs font-semibold text-[#374151] dark:text-slate-300 leading-snug break-keep">
              {fixedOpt.desc}
            </div>
          </div>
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
  benefitLabel,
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
      className={`rounded-xl border ${
        meta.isSatisfied
          ? 'bg-[#F0FDFA]/90 dark:bg-teal-950/40 border-[#5EEAD4] dark:border-teal-700/80'
          : meta.recognizedPreedSpend > 0
          ? 'bg-[#EFF6FF]/90 dark:bg-blue-950/40 border-[#93C5FD] dark:border-blue-800/80'
          : 'bg-[#F8FAFC] dark:bg-slate-800/75 border-[#D1D5DB] dark:border-slate-700'
      } ${compact ? 'p-2.5 sm:p-3 space-y-2' : 'p-3 sm:p-3.5 space-y-2.5'} min-w-0`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <CreditCard
            className={`w-3.5 h-3.5 shrink-0 ${
              meta.isSatisfied
                ? 'text-[#0F766E] dark:text-teal-300'
                : 'text-[#1D4ED8] dark:text-blue-400'
            }`}
          />
          <span className="text-[11.5px] sm:text-xs font-extrabold text-[#111827] dark:text-slate-100 break-keep">
            {cardName} 전월실적 충족 바
          </span>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-extrabold font-mono tabular-nums break-keep ${
            meta.isSatisfied
              ? 'bg-[#0F766E] text-white'
              : meta.recognizedPreedSpend > 0
              ? 'bg-[#1D4ED8] text-white'
              : 'bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-600 text-[#374151] dark:text-slate-200'
          }`}
        >
          {meta.isSatisfied
            ? '100% 자동 충족 ✓'
            : meta.recognizedPreedSpend > 0
            ? `${meta.progressPct}% 자동 반영`
            : minSpendLabel || `기준 월 ${meta.targetMinSpend.toLocaleString()}원`}
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px] sm:text-xs">
          <span className="font-bold text-[#374151] dark:text-slate-300 break-keep">
            {meta.hasSubPreedActive
              ? '구독프리드 자동납부 실적 인정액'
              : '제휴카드 전월 이용실적 기준'}
          </span>
          <span className="font-black text-[#111827] dark:text-white font-mono tabular-nums ml-auto">
            월 {meta.recognizedPreedSpend.toLocaleString()}원{' '}
            <span className="text-[11px] font-bold text-[#6B7280] dark:text-slate-400">
              / 기준 {meta.targetMinSpend.toLocaleString()}원
            </span>
          </span>
        </div>

        <div
          className="relative h-3 w-full rounded-full bg-[#E5E7EB] dark:bg-slate-700/90 overflow-hidden shadow-inner"
          role="progressbar"
          aria-valuenow={meta.progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              meta.isSatisfied
                ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E]'
                : meta.recognizedPreedSpend > 0
                ? 'bg-gradient-to-r from-[#3B82F6] to-[#1D4ED8]'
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
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-0.5 text-[11px] sm:text-xs">
          {!meta.isSatisfied && meta.recognizedPreedSpend > 0 && (
            <span className="font-bold text-[#1E3A8A] dark:text-blue-200 break-keep">
              일반 생활비{' '}
              <strong className="font-black text-[#1D4ED8] dark:text-white font-mono tabular-nums">
                월 {meta.shortfall.toLocaleString()}원
              </strong>
              만 추가 사용 시 충족
            </span>
          )}

          {onOpenGuide && (
            <div className="flex items-center gap-2 ml-auto shrink-0">
              <button
                type="button"
                onClick={onOpenGuide}
                className="text-[#0F766E] dark:text-teal-300 font-extrabold underline cursor-pointer"
              >
                상세 안내서 →
              </button>
            </div>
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
    <section className="rounded-2xl border border-[#D1D5DB] dark:border-slate-700/80 bg-white dark:bg-[#131C2E] overflow-hidden">
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E5E7EB] dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <CreditCard className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
          <span className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-slate-100 tracking-tight break-keep">
            2순위 추가 혜택 · {cardName} 전월실적 자동 포함 현황
          </span>
        </div>
        <span className="text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300 bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#BFDBFE] dark:border-blue-800 px-2.5 py-0.5 rounded-full font-mono tabular-nums">
          월 -{cardDiscount.toLocaleString()}원 {benefitLabel}
        </span>
      </div>

      <div className="p-3.5 sm:p-4 space-y-2.5">
        <CardSpendProgressBarBox
          cardName={cardName}
          benefitLabel={benefitLabel}
          cardDiscount={cardDiscount}
          minSpendLabel={minSpendLabel}
          targetMinSpend={targetCardMinSpend}
          recognizedPreedSpend={recognizedPreedSpend}
          hasSubPreedActive={hasSubPreedActive}
        />

        <p className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 leading-snug break-keep flex items-start gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4B5563] dark:text-slate-400" />
          <span>
            제휴카드 월 {benefitLabel}(
            <span className="font-mono tabular-nums">
              -{cardDiscount.toLocaleString()}원
            </span>
            )은 가전 구독 약정 기간({representativePeriod}개월) 동안 적용된 후 종료됩니다.
          </span>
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
  const isCrimson = accentTone === 'crimson';

  return (
    <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-700/80 overflow-hidden bg-white dark:bg-[#131C2E]">
      <div className="px-3.5 sm:px-5 py-3 bg-[#F8FAFC] dark:bg-slate-800/75 border-b border-[#E5E8EB] dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {stepBadge && (
            <span className="px-2 py-0.5 rounded bg-[#1B64DA] text-white text-[11px] font-extrabold shrink-0">
              {stepBadge}
            </span>
          )}
          <span className="text-xs sm:text-[13px] font-extrabold tracking-tight text-[#191F28] dark:text-slate-100 break-keep">
            단계별 금액 산출 내역 (할인 차감 → 당일 결제가 → 추후 환급 → 최종 체감가)
          </span>
        </div>
        <span className="text-[11px] sm:text-xs font-extrabold text-[#1B64DA] dark:text-blue-300 font-mono tabular-nums ml-auto">
          {wf.totalBenefit > 0
            ? `총 혜택 -${wf.totalBenefit.toLocaleString()}원`
            : '기준 행사가 적용'}
        </span>
      </div>

      <div className="divide-y divide-[#E5E8EB] dark:divide-slate-700/75">
        {/* 기준가 출발점 */}
        <div className="ledger-row px-3.5 sm:px-5 py-2.5 bg-[#F9FAFB] dark:bg-slate-900/50 text-xs sm:text-sm">
          <span className="ledger-row-label font-extrabold text-[#4E5968] dark:text-slate-300">
            패키지 기준 행사가 합계
          </span>
          <span className="ledger-row-value font-black text-[#191F28] dark:text-white font-mono tabular-nums">
            {wf.baseSum.toLocaleString()}원
          </span>
        </div>

        {/* 1단계: 현장 즉시할인 및 결합 선지원 */}
        {wf.instantRows.length > 0 ? (
          <>
            {wf.instantRows.map((row) => (
              <div key={row.key} className="ledger-row px-3.5 sm:px-5 py-2.5">
                <div className="ledger-row-label space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#BFDBFE] dark:border-blue-800 text-[#1B64DA] dark:text-blue-300 text-[10.5px] font-extrabold shrink-0">
                      {row.badge || '현장 즉시할인'}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[#191F28] dark:text-slate-100 break-keep">
                      {row.label}
                    </span>
                  </div>
                  {row.subLabel && (
                    <div className="text-[11px] font-medium text-[#6B7684] dark:text-slate-400 break-keep">
                      {row.subLabel}
                    </div>
                  )}
                </div>
                <span className="ledger-row-value text-sm sm:text-base font-extrabold text-[#1B64DA] dark:text-blue-300 font-mono tabular-nums">
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}
            <div className="ledger-row px-3.5 sm:px-5 py-2 bg-[#EFF6FF]/60 dark:bg-blue-950/25 text-xs">
              <span className="ledger-row-label font-extrabold text-[#1E40AF] dark:text-blue-300">
                ↳ 현장 즉시할인 · 선지원 차감 합계 ({wf.instantRows.length}건)
              </span>
              <span className="ledger-row-value font-black text-[#1B64DA] dark:text-blue-300 font-mono tabular-nums">
                총 -{wf.totalInstantDeduct.toLocaleString()}원 할인
              </span>
            </div>
          </>
        ) : (
          <div className="ledger-row px-3.5 sm:px-5 py-2 text-xs text-[#6B7684] dark:text-slate-400">
            <span className="ledger-row-label font-semibold">현장 즉시할인 항목</span>
            <span className="ledger-row-value font-mono tabular-nums">0원</span>
          </div>
        )}

        {/* 당일 매장 카드 실결제가 */}
        <div className="ledger-row px-3.5 sm:px-5 py-3.5 bg-[#F1F5F9] dark:bg-slate-800/90">
          <div className="ledger-row-label space-y-0.5">
            <div className="text-xs sm:text-sm font-black text-[#191F28] dark:text-white">
              ① 오늘 매장 카드 실결제가 (당일 결제 금액)
            </div>
            <div className="text-[11px] font-semibold text-[#4E5968] dark:text-slate-300 font-mono tabular-nums break-keep">
              기준가 {wf.baseSum.toLocaleString()}원 − 현장할인{' '}
              {wf.totalInstantDeduct.toLocaleString()}원
            </div>
          </div>
          <span className="ledger-row-value text-base sm:text-xl font-black text-[#191F28] dark:text-white font-mono tabular-nums">
            <SpringNumberFlow value={wf.payPrice} suffix="원" />
          </span>
        </div>

        {/* 2단계: 결제 후 추후 받는 환급·적립 혜택 */}
        {postRows.length > 0 ? (
          <>
            {postRows.map((row) => (
              <div key={row.key} className="ledger-row px-3.5 sm:px-5 py-2.5">
                <div className="ledger-row-label space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#F0FDFA] dark:bg-teal-950/60 border border-[#99F6E4] dark:border-teal-700 text-[#0F766E] dark:text-teal-300 text-[10.5px] font-extrabold shrink-0">
                      {row.badge || '추후 환급혜택'}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[#191F28] dark:text-slate-100 break-keep">
                      {row.label}
                    </span>
                  </div>
                  {row.subLabel && (
                    <div className="text-[11px] font-medium text-[#6B7684] dark:text-slate-400 break-keep">
                      {row.subLabel}
                    </div>
                  )}
                </div>
                <span className="ledger-row-value text-sm sm:text-base font-extrabold text-[#0F766E] dark:text-teal-300 font-mono tabular-nums">
                  -{row.amount.toLocaleString()}원
                </span>
              </div>
            ))}
            <div className="ledger-row px-3.5 sm:px-5 py-2 bg-[#F0FDFA]/65 dark:bg-teal-950/25 text-xs">
              <span className="ledger-row-label font-extrabold text-[#115E59] dark:text-teal-300">
                ↳ 결제 후 추후 받는 환급 · 적립 혜택 합계 ({postRows.length}건)
              </span>
              <span className="ledger-row-value font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums">
                총 -{wf.totalPostBenefit.toLocaleString()}원 환급·적립
              </span>
            </div>
          </>
        ) : (
          <div className="ledger-row px-3.5 sm:px-5 py-2 text-xs text-[#6B7684] dark:text-slate-400">
            <span className="ledger-row-label font-semibold">
              결제 후 추후 환급 · 적립 혜택 (현장 즉시차감 100% 반영됨)
            </span>
            <span className="ledger-row-value font-mono tabular-nums">0원</span>
          </div>
        )}

        {/* 최종 혜택 체감 구매가 */}
        <div
          className={`ledger-row px-3.5 sm:px-5 py-4 border-t-2 ${
            isCrimson
              ? 'bg-[#FFF1F2] dark:bg-rose-950/35 border-[#E60012]'
              : 'bg-[#EFF6FF] dark:bg-blue-950/45 border-[#1D4ED8]'
          }`}
        >
          <div className="ledger-row-label space-y-0.5">
            <div
              className={`text-sm sm:text-base font-black ${
                isCrimson
                  ? 'text-[#E60012] dark:text-rose-300'
                  : 'text-[#1D4ED8] dark:text-blue-300'
              }`}
            >
              ② 모든 혜택 반영 최종 체감 구매가
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#4E5968] dark:text-slate-300 font-mono tabular-nums break-keep">
              실결제가 {wf.payPrice.toLocaleString()}원 − 추후 혜택{' '}
              {wf.totalPostBenefit.toLocaleString()}원 = 최종 체감 부담금
            </div>
            {wf.surplusNetAmount > 0 && (
              <div className="inline-flex items-center px-2.5 py-0.5 rounded bg-[#0F766E] text-white text-[11px] font-black mt-1">
                가전 구매 후 오히려 +{wf.surplusNetAmount.toLocaleString()}원 플러스 혜택
              </div>
            )}
          </div>
          <span
            className={`ledger-row-value text-xl sm:text-3xl font-black font-mono tabular-nums ${
              isCrimson
                ? 'text-[#E60012] dark:text-rose-300'
                : 'text-[#1D4ED8] dark:text-blue-300'
            }`}
          >
            <SpringNumberFlow value={wf.finalNetPrice} suffix="원" />
          </span>
        </div>
      </div>
    </section>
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
  const totals = buildSubscriptionTermTotalsBreakdown(subSummary as ReturnType<typeof calculateSubscriptionSummary>);

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {totals.isMixedPeriod && (
        <div
          className={`grid grid-cols-1 ${
            compact ? '' : '@min-[600px]:grid-cols-2'
          } gap-2`}
        >
          {totals.phases.map((phase, idx) => (
            <div
              key={phase.key}
              className={`rounded-xl px-3 py-2.5 border min-w-0 ${
                idx > 0
                  ? 'bg-[#F0FDFA] dark:bg-teal-950/35 border-[#99F6E4] dark:border-teal-700'
                  : 'bg-white dark:bg-slate-900/90 border-[#BFDBFE] dark:border-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-extrabold text-[#111827] dark:text-white">
                      {phase.label}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-slate-800 text-[10.5px] font-bold text-[#475569] dark:text-slate-300 font-mono tabular-nums">
                      {phase.months}개월간
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 mt-0.5 break-keep">
                    {phase.endedItemCount > 0
                      ? `단기 품목 완납 후 ${phase.activeItemCount}품목 진행`
                      : `${phase.activeItemCount}품목 동시 진행`}
                  </div>
                </div>

                <div className="text-right ml-auto">
                  <div
                    className={`text-sm sm:text-base font-black font-mono tabular-nums ${
                      idx > 0
                        ? 'text-[#0F766E] dark:text-teal-300'
                        : 'text-[#1D4ED8] dark:text-blue-300'
                    }`}
                  >
                    {phase.surplusFinalMonthly > 0
                      ? `월 0원 (+월 ${phase.surplusFinalMonthly.toLocaleString()}원 입금)`
                      : `월 ${phase.effectiveFinalMonthly.toLocaleString()}원`}
                  </div>
                  <div
                    className={`text-[11px] sm:text-xs font-extrabold font-mono tabular-nums mt-0.5 ${
                      phase.surplusFinalMonthly > 0
                        ? 'text-[#0F766E] dark:text-teal-300'
                        : 'text-[#1E293B] dark:text-slate-200'
                    }`}
                  >
                    {phase.surplusFinalMonthly > 0
                      ? `${phase.months}개월 누적 +${phase.phaseSurplusTotal.toLocaleString()}원 입금`
                      : `이 구간(${phase.months}개월) 총액 ${phase.phasePaidTotal.toLocaleString()}원`}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl bg-white dark:bg-slate-900/90 border border-[#93C5FD] dark:border-blue-500/50 px-3.5 py-3 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <span className="font-bold text-[#4B5563] dark:text-slate-300 break-keep">
            약정 원금 합계 ({totals.periodLabel})
          </span>
          <span className="font-extrabold text-[#111827] dark:text-white font-mono tabular-nums ml-auto">
            {totals.totalPrincipal.toLocaleString()}원
          </span>
        </div>

        {totals.subInstantDiscount > 0 && (
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11.5px] text-[#1D4ED8] dark:text-blue-300">
            <span className="font-bold break-keep">
              (-) 구독 추가 즉시할인 (원금 차감)
            </span>
            <span className="font-extrabold font-mono tabular-nums ml-auto">
              -{totals.subInstantDiscount.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.subLotteBillingDiscount > 0 && (
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11.5px] text-[#1D4ED8] dark:text-blue-300">
            <span className="font-bold break-keep">
              (-) 롯데카드 5% 할인 (최대 5만원 · 원금 차감)
            </span>
            <span className="font-extrabold font-mono tabular-nums ml-auto">
              -{totals.subLotteBillingDiscount.toLocaleString()}원
            </span>
          </div>
        )}

        {totals.isMixedPeriod && (
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11.5px] text-[#334155] dark:text-slate-300">
            <span className="font-semibold break-keep">
              구간별 총액 합산 ({totals.phases.map((p) => `${p.startMonth}~${p.endMonth}개월`).join(' + ')})
            </span>
            <span className="font-extrabold font-mono tabular-nums ml-auto">
              {totals.phasesCombinedBeforeCashback < 0
                ? `0원 (+${Math.abs(totals.phasesCombinedBeforeCashback).toLocaleString()}원 입금)`
                : `${totals.phasesCombinedBeforeCashback.toLocaleString()}원`}
            </span>
          </div>
        )}

        {totals.oneTimeCashback > 0 && (
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11.5px] text-[#0F766E] dark:text-teal-300">
            <span className="font-bold break-keep">
              (-) 구독 1회성 캐시백 차감
            </span>
            <span className="font-extrabold font-mono tabular-nums ml-auto">
              -{totals.oneTimeCashback.toLocaleString()}원
            </span>
          </div>
        )}

        <div className="pt-2 border-t border-[#E5E7EB] dark:border-slate-700 space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <span className="text-xs sm:text-sm font-black text-[#111827] dark:text-white break-keep">
              구독 전체 기간({totals.periodLabel}) 총 체감금액
            </span>
            <span
              className={`text-base sm:text-xl font-black font-mono tabular-nums ml-auto ${
                totals.finalTermNetTotal < 0
                  ? 'text-[#0F766E] dark:text-teal-300'
                  : 'text-[#1D4ED8] dark:text-blue-300'
              }`}
            >
              {totals.finalTermNetTotal < 0
                ? '총 0원'
                : `총 ${totals.displayFinalTermNetTotal.toLocaleString()}원`}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {totals.totalSubBenefit > 0 && (
              <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums break-keep">
                약정 원금 대비 총 -{totals.totalSubBenefit.toLocaleString()}원 절감
              </span>
            )}
            {totals.finalTermNetTotal < 0 && (
              <span className="px-2 py-0.5 rounded bg-[#0F766E] text-white text-[10.5px] font-black font-mono tabular-nums ml-auto">
                +{Math.abs(totals.finalTermNetTotal).toLocaleString()}원 플러스 혜택
              </span>
            )}
          </div>
        </div>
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

  return (
    <div className="rounded-2xl bg-white dark:bg-[#131C2E] border border-[#D1D5DB] dark:border-slate-700/80 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#111827] dark:text-slate-100 break-keep">
            <ShieldCheck className="w-4 h-4 text-[#4B5563] dark:text-slate-400 shrink-0" />
            <span>
              {preedRows.length > 0
                ? '제휴카드 · 결합상품 필수 유의사항 안내 (법적 보증 · 청약철회)'
                : '제휴카드 · 프로모션 유의사항 안내'}
            </span>
          </div>
          {preedRows.length > 0 && !open && (
            <p className="no-print text-[10.5px] font-medium text-[#4B5563] dark:text-slate-400 mt-0.5 pl-5.5 break-keep">
              할부거래법 14일 청약철회 · 제1금융권 50% 지급보증 · 중도해지 기준 확인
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
        } px-3.5 sm:px-4 pb-3.5 text-xs text-[#374151] dark:text-slate-300 space-y-2.5 leading-relaxed break-keep border-t border-[#E5E7EB] dark:border-slate-700/80 pt-3`}
      >
        <p className="text-[11px] text-[#4B5563] dark:text-slate-400">
          • 본 제안서의 캐시백 및 제휴카드 월 캐시백/청구할인은 카드사 전월 실적 조건 충족 및 당월 행사 기준이며 결제일에 따라 일부 변동될 수 있습니다.
        </p>

        {preedRows.length > 0 && (
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#D1D5DB] dark:border-slate-700 p-3 space-y-1.5">
            <div className="text-[11px] font-extrabold text-[#111827] dark:text-slate-100 pb-1 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 flex-wrap">
              <span>웅진프리드라이프 제휴 결합 필수 고지</span>
              <span className="text-[10px] font-semibold text-[#4B5563] dark:text-slate-400">
                가입 전 필수 확인
              </span>
            </div>
            {preedRows.map((row) => (
              <div
                key={row.label}
                className="flex items-start gap-2 text-[10.5px] leading-snug break-keep"
              >
                <span className="px-1.5 py-0.5 rounded bg-[#111827] dark:bg-slate-700 text-white text-[9.5px] font-extrabold shrink-0 min-w-[50px] text-center">
                  {row.label}
                </span>
                <span className="text-[#374151] dark:text-slate-300 font-medium flex-1 min-w-0">
                  {row.text}
                </span>
              </div>
            ))}
          </div>
        )}

        <p className="no-print text-[11px] text-[#4B5563] dark:text-slate-400">
          • 재고 확인 및 배송일 지정은 아래 담당 컨설턴트에게 문의해 주시면 신속히 안내해 드립니다.
        </p>
      </div>
    </div>
  );
};
