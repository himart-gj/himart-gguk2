import React from 'react';
import {
  getSubCardBenefitLabel,
  getSubscriptionSurplusMeta,
  getValidDisplayModelName,
  normalizeSubscriptionPeriod,
  SubscriptionPeriod,
  SubscriptionPhaseSegment,
} from '../types/proposal';
import {
  ArrowRight,
  Layers,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { SpringNumberFlow } from './SpringNumberFlow';
import {
  PreedSafetyGuideBox,
  SubscriptionCardSpendGaugeCard,
  SubscriptionRefundTimelineCard,
} from './ProposalComplianceBlocks';
import {
  getEffectiveStoreDisplayName,
} from '../utils/shareQuoteCodec';

const sanitizeFiveYearText = (text?: string): string => {
  if (!text) return '';
  return text.replace(/3년\s*(무상|A\/?S)/gi, '5년 $1');
};

const isGenericSubPlaceholderCategory = (raw?: string): boolean => {
  const t = (raw || '').trim();
  return !t || /^(맞춤\s*)?구독\s*(가전|품목)(\s*\d+)?$/i.test(t);
};

const resolveMastheadCareSummary = (
  items?: any[],
  fallbackCare?: string
): string => {
  const list = Array.isArray(items) && items.length > 0 ? items : [{}];
  const cares = list.map((it) =>
    sanitizeFiveYearText((it?.careService || fallbackCare || '').trim())
  );
  if (cares.every((c) => c.includes('케어없음'))) {
    return '약정 기간 5년 무상 A/S 기본 포함';
  }
  if (cares.every((c) => c.includes('셀프케어'))) {
    return '약정 기간 무상 A/S 및 셀프 케어서비스 포함';
  }
  return '약정 기간 무상 A/S 및 전문 케어서비스 포함';
};

// 계단식 카드 내부 월요금 자릿수·컨테이너 폭 반응형 크기 (십만원·백만원 단위 넘침 원천 차단)
const getSubStepBasePriceCls = (amount: number): string => {
  const abs = Math.abs(Math.round(Number(amount) || 0));
  if (abs >= 1_000_000) {
    return 'text-xl @min-[660px]:text-[1.04rem] @min-[760px]:text-[1.18rem] @min-[840px]:text-[1.32rem] tracking-tighter';
  }
  if (abs >= 100_000) {
    return 'text-xl @min-[660px]:text-[1.14rem] @min-[760px]:text-[1.28rem] @min-[840px]:text-[1.45rem] tracking-tighter';
  }
  return 'text-xl @min-[660px]:text-[1.26rem] @min-[820px]:text-2xl tracking-tight';
};

const getSubStepHeroPriceCls = (amount: number): string => {
  const abs = Math.abs(Math.round(Number(amount) || 0));
  if (abs >= 1_000_000) {
    return 'text-2xl @min-[660px]:text-[1.1rem] @min-[760px]:text-[1.25rem] @min-[840px]:text-[1.42rem] tracking-tighter';
  }
  if (abs >= 100_000) {
    return 'text-2xl @min-[660px]:text-[1.22rem] @min-[760px]:text-[1.38rem] @min-[840px]:text-[1.58rem] tracking-tighter';
  }
  return 'text-2xl @min-[660px]:text-[1.42rem] @min-[820px]:text-[1.75rem] tracking-tight';
};

interface SubscriptionItemsTableOrCardsProps {
  items: any[];
  fallbackPeriod: SubscriptionPeriod;
  fallbackCare?: string;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
  compact?: boolean;
}

const SubscriptionItemsTableOrCards: React.FC<SubscriptionItemsTableOrCardsProps> = ({
  items,
  fallbackPeriod,
  fallbackCare,
  fmtCat = (v) => (v || '').trim(),
  fmtModel = (v) => (v || '').trim(),
  compact = false,
}) => {
  const list = Array.isArray(items) && items.length > 0 ? items : [{}];

  return (
    <div className="rounded-xl border border-[#D1D5DB] overflow-hidden bg-white">
      <div className={compact ? 'hidden' : 'hidden @min-[580px]:block'}>
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#4B5563] text-xs">
              <th className="py-2.5 px-3.5 font-bold">품목 · 모델명</th>
              <th className="py-2.5 px-3 font-bold">약정 · 무상보증</th>
              <th className="py-2.5 px-3 font-bold">케어 서비스</th>
              <th className="py-2.5 px-3.5 font-bold text-right">기본 월 구독료</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {list.map((it: any, idx: number) => {
              const itemPeriod = normalizeSubscriptionPeriod(it.period, fallbackPeriod);
              const formattedCat = fmtCat(it.category);
              const realCat = isGenericSubPlaceholderCategory(formattedCat)
                ? ''
                : formattedCat;
              const rawValidModel = getValidDisplayModelName(it.modelName, it.monthlyFee);
              const validModel = rawValidModel ? fmtModel(rawValidModel) : '';
              const displayTitle =
                realCat || (validModel ? '구독 가전' : `구독 품목 ${idx + 1}`);
              const cleanCare = sanitizeFiveYearText(
                (it.careService || fallbackCare || '방문케어 (전문가 점검)').trim()
              );
              return (
                <tr key={it.id || idx} className="bg-white">
                  <td className="py-2.5 px-3.5">
                    <span className="inline-block w-6 text-xs font-extrabold text-[#9CA3AF] font-mono tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <strong className="font-extrabold text-[#111827] break-keep">
                      {displayTitle}
                    </strong>
                    {validModel && (
                      <span className="ml-1.5 text-xs font-mono text-[#6B7280] break-all">
                        {validModel}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-semibold text-[#374151] font-mono tabular-nums whitespace-nowrap">
                    {itemPeriod}개월 약정 · 5년 무상 A/S
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#4B5563] break-keep">
                    {cleanCare}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-extrabold text-[#111827] font-mono tabular-nums whitespace-nowrap">
                    월 {(Number(it.monthlyFee) || 0).toLocaleString()}원
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={compact ? 'divide-y divide-[#E5E7EB]' : '@min-[580px]:hidden divide-y divide-[#E5E7EB]'}>
        {list.map((it: any, idx: number) => {
          const itemPeriod = normalizeSubscriptionPeriod(it.period, fallbackPeriod);
          const formattedCat = fmtCat(it.category);
          const realCat = isGenericSubPlaceholderCategory(formattedCat)
            ? ''
            : formattedCat;
          const rawValidModel = getValidDisplayModelName(it.modelName, it.monthlyFee);
          const validModel = rawValidModel ? fmtModel(rawValidModel) : '';
          const displayTitle =
            realCat || (validModel ? '구독 가전' : `구독 품목 ${idx + 1}`);
          const cleanCare = sanitizeFiveYearText(
            (it.careService || fallbackCare || '방문케어 (전문가 점검)').trim()
          );
          return (
            <div key={it.id || idx} className="p-3 space-y-1 bg-white">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="text-xs font-extrabold text-[#9CA3AF] font-mono tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <strong className="text-sm font-extrabold text-[#111827] break-keep">
                    {displayTitle}
                  </strong>
                  {validModel && (
                    <span className="text-xs font-mono text-[#6B7280] break-all">
                      {validModel}
                    </span>
                  )}
                </div>
                <span className="text-sm font-black text-[#111827] font-mono tabular-nums whitespace-nowrap ml-auto">
                  월 {(Number(it.monthlyFee) || 0).toLocaleString()}원
                </span>
              </div>
              <div className="text-[11.5px] font-medium text-[#4B5563] break-keep">
                {itemPeriod}개월 약정 · 5년 무상 A/S · {cleanCare}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProposalPreviewSubAndHybrid: React.FC<Record<string, any>> = ({
  activeCustomer,
  activePlan,
  cardMonthlyDiscount,
  currentCard,
  currentCardTier,
  finalMonthlyFee,
  finalTotal60Fee,
  fmtCat,
  fmtModel,
  generalHiPreedSummary,
  generalSummary,
  hasBothPlans,
  hiPlusMonthlySupport,
  hybridCombinedNetTotal,
  hybridTotalDiscountAndSupport,
  onOpenSubGuide,
  periodLabel,
  representativePeriod,
  state,
  subCardBenefitLabel,
  subHeaderTitle,
  subSummary,
  totalBaseMonthly,
  totalPrincipal,
  useMobileFluid,
}) => {
  const step1DiscountRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.instantDiscount > 0
      ? [{ key: 'instant-base', label: '기본 즉시할인', amount: generalSummary.instantDiscount }]
      : []),
    ...(generalSummary.extraDiscountItems || []).map((it: any, idx: number) => ({
      key: it.id || `extra-disc-${idx}`,
      label: (it.description || '').trim() || '추가 즉시할인',
      amount: Math.max(0, Number(it.amount) || 0),
    })),
    ...(generalSummary.pointUsed > 0
      ? [{ key: 'point-used', label: '포인트 즉시사용', amount: generalSummary.pointUsed }]
      : []),
  ];

  const step2CashbackRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.tierCashback > 0
      ? [{ key: 'tier-cashback', label: '금액대별 캐시백', amount: generalSummary.tierCashback }]
      : []),
    ...(generalSummary.extraCashback > 0
      ? [{ key: 'extra-cashback', label: '배송익월 추가 캐시백', amount: generalSummary.extraCashback }]
      : []),
  ];

  const step2ExtraRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.extraEtcItems || []).map((it: any, idx: number) => ({
      key: it.id || `extra-etc-${idx}`,
      label: (it.description || '').trim() || '추가 혜택',
      amount: Math.max(0, Number(it.amount) || 0),
    })),
    ...(generalSummary.remainingPoints > 0
      ? [{ key: 'remaining-points', label: '잔여 포인트 차감', amount: generalSummary.remainingPoints }]
      : []),
  ];

  const subCashbackRows: { key: string; label: string; amount: number }[] = [
    ...(subSummary.subTierCashback > 0
      ? [
          {
            key: 'sub-tier-cb',
            label: `${currentCard?.shortName || '제휴카드'} 금액대별 캐시백 (원금 ${Math.floor(
              totalPrincipal / 10000
            ).toLocaleString()}만원 구간)`,
            amount: subSummary.subTierCashback,
          },
        ]
      : []),
    ...(subSummary.subExtraCashback > 0
      ? [
          {
            key: 'sub-extra-cb',
            label: '구독 추가 일시 캐시백',
            amount: subSummary.subExtraCashback,
          },
        ]
      : []),
  ];

  const todayText = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  const hasSubPreedActive =
    !state.hideSubPreed && (subSummary.hiSummary?.totalAccounts || 0) > 0;
  const hasSubCardActive =
    cardMonthlyDiscount > 0 && Boolean(currentCard) && Boolean(currentCardTier);
  const subSurplus = getSubscriptionSurplusMeta(
    subSummary.finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );
  const previewFullStoreName = getEffectiveStoreDisplayName();

  // 구독 단독 제안서(CASE B) 전용 파생 데이터 (카드 단독 2단 / 프리드 단독 2단 / 결합 3단 자동 적응)
  const hiSummary = subSummary.hiSummary || {
    totalAccounts: 0,
    totalHiPlusSupport: 0,
    totalMonthlyDeposit: 0,
    totalMaturityRefund: 0,
  };
  const hasPreedBenefit = hasSubPreedActive && hiPlusMonthlySupport > 0;
  const isTwoStepSubLayout =
    (hasPreedBenefit && !hasSubCardActive) || (!hasPreedBenefit && hasSubCardActive);
  const isSingleBaseSubLayout = !hasPreedBenefit && !hasSubCardActive;

  const rawAfterPreed =
    typeof subSummary.baseMonthlyAfterPreed === 'number'
      ? subSummary.baseMonthlyAfterPreed
      : totalBaseMonthly - (hasPreedBenefit ? hiPlusMonthlySupport : 0);
  const preedSurplus = getSubscriptionSurplusMeta(
    rawAfterPreed,
    subSummary.hiPlusPayoutMethod
  );
  const finalSurplus = getSubscriptionSurplusMeta(
    finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );
  const lotteBillingDiscount = Math.max(
    0,
    Number(subSummary.subLotteBillingDiscount) || 0
  );
  const lotteMonthlyDiscount = Math.max(
    0,
    Number(subSummary.subLotteMonthlyDiscount) || 0
  );
  const resolvedSubCardBenefitLabel =
    subCardBenefitLabel || getSubCardBenefitLabel(currentCard);
  const rawTotalBaseMonthly =
    typeof subSummary.rawTotalBaseMonthly === 'number'
      ? subSummary.rawTotalBaseMonthly
      : totalBaseMonthly;
  const totalOneTimeCb = Math.max(0, Number(subSummary.totalSubCashback) || 0);
  const phaseSegments: SubscriptionPhaseSegment[] = Array.isArray(
    subSummary.phaseSegments
  )
    ? subSummary.phaseSegments
    : [];
  const isMixed = Boolean(subSummary.isMixedPeriod) && phaseSegments.length >= 2;
  const targetCardMinSpend = Number(subSummary.targetCardMinSpend) || 0;
  const recognizedPreedSpend = Number(subSummary.recognizedPreedSpend) || 0;
  const additionalCardSpendNeeded = Math.max(
    0,
    Number(subSummary.additionalCardSpendNeeded) || 0
  );

  return (
    <>
      {/* ==================== CASE B: 고객 제시용 구독 제안서 (카드단독 2단 / 프리드단독 2단 / 결합 3단 적응형) ==================== */}
      {state.quoteMode === 'subscription' && (
        <div className="space-y-6">
          {/* 1. 공식 마스트헤드 */}
          <div className="border-b-2 border-[#111827] pb-4 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-3">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-black tracking-wider whitespace-nowrap">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-extrabold text-[#4B5563] break-keep">
                  {previewFullStoreName} · 공식 가전 구독 맞춤 제안서
                </span>
                {hasBothPlans && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-extrabold whitespace-nowrap">
                    견적 {activePlan}안
                  </span>
                )}
                {activeCustomer && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap">
                    <User className="w-3 h-3 shrink-0" />
                    {activeCustomer.name} 고객님 맞춤 설계
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight break-keep leading-snug">
                {subHeaderTitle}
              </h1>
            </div>

            <div className="@min-[580px]:text-right space-y-1 shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F3F4F6] border border-[#D1D5DB] text-xs font-extrabold text-[#111827] break-keep">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>
                  {resolveMastheadCareSummary(
                    subSummary.displayItems,
                    state.careService
                  )}
                </span>
              </div>
              <div className="text-xs text-[#6B7280] font-medium font-mono tabular-nums">
                설계 기준일: {todayText}
              </div>
            </div>
          </div>

          {/* 2. [핵심 블록 1] 한눈에 보는 월 체감 구독료 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <h2 className="text-base font-extrabold text-[#111827] break-keep">
                  {isSingleBaseSubLayout
                    ? '한눈에 보는 약정 월 구독료'
                    : '한눈에 보는 단계별 월 체감 구독료'}
                </h2>
              </div>
              {subSummary.totalSubBenefit > 0 && (
                <span className="px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] text-xs font-extrabold font-mono tabular-nums whitespace-nowrap">
                  {periodLabel}간 총 -{subSummary.totalSubBenefit.toLocaleString()}원 혜택 설계
                </span>
              )}
            </div>

            <div
              className={`grid grid-cols-1 ${
                isSingleBaseSubLayout
                  ? ''
                  : isTwoStepSubLayout
                  ? '@min-[560px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
                  : '@min-[660px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]'
              } gap-2 @min-[820px]:gap-2.5 items-stretch`}
            >
              {/* 기준 카드: 원래 가전 구독료 */}
              <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] p-3.5 @min-[820px]:p-4 flex flex-col justify-between min-w-0 overflow-hidden">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-[#E5E7EB] text-[#374151] text-[11px] font-extrabold whitespace-nowrap">
                    {isSingleBaseSubLayout ? '기본 약정 설계' : '혜택 적용 전 기준'}
                  </span>
                  <div className="text-sm font-bold text-[#374151] mt-2 break-keep">
                    {isSingleBaseSubLayout ? '월 기본 구독료' : '원래 가전 구독료'}
                  </div>
                </div>
                <div className="mt-3">
                  <div
                    className={`${getSubStepBasePriceCls(
                      rawTotalBaseMonthly
                    )} font-extrabold font-mono tabular-nums whitespace-nowrap leading-tight ${
                      hasPreedBenefit || hasSubCardActive || lotteBillingDiscount > 0
                        ? 'text-[#6B7280] line-through'
                        : 'text-[#111827]'
                    }`}
                  >
                    월 {rawTotalBaseMonthly.toLocaleString()}원
                  </div>
                  {lotteBillingDiscount > 0 && (
                    <div className="text-[11px] font-extrabold text-[#1D4ED8] mt-1 font-mono tabular-nums break-keep leading-snug">
                      롯데카드 5% 청구할인(최대 5만원) 반영 시 월 {totalBaseMonthly.toLocaleString()}원
                    </div>
                  )}
                  <div className="text-[11.5px] text-[#6B7280] mt-1 font-mono tabular-nums break-keep leading-snug">
                    <span className="whitespace-nowrap">
                      {subSummary.displayItems.length}품목 합산
                    </span>
                    {' · '}
                    <span className="whitespace-nowrap">
                      약정 원금 {totalPrincipal.toLocaleString()}원
                    </span>
                  </div>
                </div>
              </div>

              {/* 1단계 구독프리드 카드 (구독프리드 혜택이 실제로 선택된 안일 때만 노출) */}
              {hasPreedBenefit && (
                <>
                  <div
                    className={`hidden ${
                      isTwoStepSubLayout ? '@min-[560px]:flex' : '@min-[660px]:flex'
                    } items-center justify-center px-0.5 text-[#9CA3AF]`}
                  >
                    <ArrowRight className="w-4 h-4 @min-[820px]:w-5 @min-[820px]:h-5 shrink-0" />
                  </div>

                  <div
                    className={`rounded-xl p-3.5 @min-[820px]:p-4 flex flex-col justify-between min-w-0 overflow-hidden ${
                      !hasSubCardActive
                        ? 'bg-[#EFF6FF]/80 border-2 border-[#1D4ED8] shadow-2xs'
                        : 'bg-white border-2 border-[#1F2937]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded text-white text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                            !hasSubCardActive ? 'bg-[#1D4ED8]' : 'bg-[#111827]'
                          }`}
                        >
                          {hasSubCardActive ? '1단계 · 기본 확정' : '구독프리드 혜택 적용'}
                        </span>
                        <span className="text-[11px] font-bold text-[#4B5563] whitespace-nowrap">
                          카드 실적 무관
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-[#111827] mt-2 break-keep">
                        {hasSubCardActive ? '구독프리드만 적용 시' : '구독프리드 현금지원 반영 시'}
                      </div>
                      <div className="text-xs font-bold text-[#1D4ED8] mt-0.5 font-mono tabular-nums break-keep leading-snug">
                        <span className="whitespace-nowrap">
                          매월 -{hiPlusMonthlySupport.toLocaleString()}원
                        </span>{' '}
                        <span className="whitespace-nowrap">
                          현금지원 ({hiSummary.totalAccounts}구좌)
                        </span>
                      </div>
                    </div>
                    <div
                      className={`mt-3 pt-2.5 border-t ${
                        !hasSubCardActive ? 'border-[#BFDBFE]' : 'border-[#E5E7EB]'
                      }`}
                    >
                      <div
                        className={`${
                          !hasSubCardActive
                            ? `${getSubStepHeroPriceCls(
                                preedSurplus.displayNetMonthly
                              )} text-[#1D4ED8]`
                            : `${getSubStepBasePriceCls(
                                preedSurplus.displayNetMonthly
                              )} text-[#111827]`
                        } font-black font-mono tabular-nums whitespace-nowrap leading-tight`}
                      >
                        {preedSurplus.isSurplusZone ? (
                          '월 0원'
                        ) : (
                          <>
                            월 <SpringNumberFlow value={preedSurplus.displayNetMonthly} suffix="원" />
                          </>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-[#4B5563] mt-1 break-keep leading-snug">
                        {preedSurplus.monthlySurplus > 0 ? (
                          <>
                            카드 안 써도{' '}
                            <span className="whitespace-nowrap text-[#0F766E] font-extrabold">
                              매월 +{preedSurplus.monthlySurplus.toLocaleString()}원 초과 입금
                            </span>
                          </>
                        ) : (
                          '카드 실적 없이 매월 동일 적용'
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* 제휴카드 혜택 카드 (제휴카드가 실제로 선택된 안일 때만 노출) */}
              {hasSubCardActive && currentCard && currentCardTier && (
                <>
                  <div
                    className={`hidden ${
                      isTwoStepSubLayout ? '@min-[560px]:flex' : '@min-[660px]:flex'
                    } items-center justify-center px-0.5 text-[#1D4ED8]`}
                  >
                    {hasPreedBenefit ? (
                      <PlusCircle className="w-4 h-4 @min-[820px]:w-5 @min-[820px]:h-5 shrink-0" />
                    ) : (
                      <ArrowRight className="w-4 h-4 @min-[820px]:w-5 @min-[820px]:h-5 shrink-0" />
                    )}
                  </div>

                  <div className="rounded-xl bg-[#EFF6FF]/80 border-2 border-[#1D4ED8] p-3.5 @min-[820px]:p-4 flex flex-col justify-between shadow-2xs min-w-0 overflow-hidden">
                    <div>
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-[#1D4ED8] text-white text-[11px] font-extrabold whitespace-nowrap shrink-0">
                          {hasPreedBenefit ? '2단계 · 추가 혜택' : '제휴카드 혜택 적용'}
                        </span>
                        <span className="text-[11px] font-extrabold text-[#1E40AF] whitespace-nowrap">
                          {currentCard.shortName || currentCard.name}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-[#111827] mt-2 break-keep">
                        {hasPreedBenefit
                          ? `+ 제휴카드 ${resolvedSubCardBenefitLabel} 추가 시`
                          : `제휴카드 ${resolvedSubCardBenefitLabel} 반영 시`}
                      </div>
                      <div className="text-xs font-bold text-[#1D4ED8] mt-0.5 font-mono tabular-nums break-keep leading-snug">
                        <span className="whitespace-nowrap">
                          매월 -{cardMonthlyDiscount.toLocaleString()}원 {resolvedSubCardBenefitLabel}
                        </span>{' '}
                        <span className="whitespace-nowrap">
                          ({currentCardTier.minSpendShort} 구간)
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#BFDBFE]">
                      {isMixed && (
                        <div className="text-[11px] font-extrabold text-[#1E40AF] font-mono tabular-nums mb-0.5">
                          1~36개월 체감가
                        </div>
                      )}
                      <div
                        className={`${getSubStepHeroPriceCls(
                          Math.max(0, finalMonthlyFee)
                        )} font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap leading-tight`}
                      >
                        {finalSurplus.isSurplusZone ? (
                          '월 0원'
                        ) : (
                          <>
                            월 <SpringNumberFlow value={Math.max(0, finalMonthlyFee)} suffix="원" />
                          </>
                        )}
                      </div>
                      <div className="text-xs font-extrabold text-[#0F766E] mt-1 font-mono tabular-nums break-keep leading-snug">
                        {isMixed && phaseSegments[1] ? (
                          phaseSegments[1].surplusFinalMonthly > 0 ? (
                            <>
                              <span className="whitespace-nowrap">37~60개월 월 0원</span>{' '}
                              <span className="whitespace-nowrap">
                                (+월 {phaseSegments[1].surplusFinalMonthly.toLocaleString()}원 입금)
                              </span>
                            </>
                          ) : (
                            <span className="text-[#1E3A8A] whitespace-nowrap">
                              37~60개월 월 {phaseSegments[1].effectiveFinalMonthly.toLocaleString()}원
                            </span>
                          )
                        ) : finalSurplus.monthlySurplus > 0 ? (
                          <>
                            <span className="whitespace-nowrap">
                              매월 +{finalSurplus.monthlySurplus.toLocaleString()}원씩
                            </span>{' '}
                            <span className="whitespace-nowrap">고객 통장 순입금</span>
                          </>
                        ) : (
                          <span className="text-[#1E3A8A] whitespace-nowrap">
                            {representativePeriod}개월 약정 월 체감가
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {isMixed && (
              <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-3.5 space-y-2">
                <div className="text-xs font-extrabold text-[#111827]">
                  품목별 약정 기간에 따른 구간별 월 체감 요금 변화
                </div>
                <div className="grid mobile-keep-grid grid-cols-1 @min-[520px]:grid-cols-2 gap-2">
                  {phaseSegments.map((seg, idx) => {
                    const segTermLabel =
                      seg.startMonth === 1
                        ? `${seg.months}개월`
                        : `${seg.startMonth}~${seg.endMonth}개월`;
                    const segTotalText =
                      seg.surplusFinalMonthly > 0
                        ? `${segTermLabel} 총 +${(
                            seg.surplusFinalMonthly * seg.months
                          ).toLocaleString()}원 입금`
                        : `${segTermLabel} 총 ${(
                            seg.effectiveFinalMonthly * seg.months
                          ).toLocaleString()}원`;
                    return (
                      <div
                        key={`prop-phase-${seg.key}`}
                        className={`rounded-lg px-3.5 py-2.5 border flex items-center justify-between gap-2 flex-wrap ${
                          idx > 0
                            ? 'bg-[#F0FDFA] border-[#99F6E4]'
                            : 'bg-white border-[#D1D5DB]'
                        }`}
                      >
                        <div>
                          <span className="text-xs font-extrabold text-[#111827] block whitespace-nowrap">
                            {seg.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#6B7280] whitespace-nowrap">
                            {seg.endedItemCount > 0
                              ? `완납 후 ${seg.activeItemCount}품목 진행`
                              : `${seg.activeItemCount}품목 진행`}
                          </span>
                        </div>
                        <div className="text-right ml-auto">
                          <span
                            className={`text-sm sm:text-base font-black font-mono tabular-nums block whitespace-nowrap ${
                              idx > 0 ? 'text-[#0F766E]' : 'text-[#1D4ED8]'
                            }`}
                          >
                            {seg.surplusFinalMonthly > 0
                              ? `월 0원 (+월 ${seg.surplusFinalMonthly.toLocaleString()}원 입금)`
                              : `월 ${seg.effectiveFinalMonthly.toLocaleString()}원`}
                          </span>
                          <span
                            className={`text-xs font-bold font-mono tabular-nums block mt-0.5 whitespace-nowrap ${
                              seg.surplusFinalMonthly > 0
                                ? 'text-[#0F766E]'
                                : 'text-[#374151]'
                            }`}
                          >
                            {segTotalText}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-xl px-4 py-3 border-2 border-[#1D4ED8]/35 bg-[#EFF6FF]/75 text-[#111827] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[#111827] break-keep">
                  최종 혜택가 합계
                </div>
                <div className="text-[11px] font-semibold text-[#4B5563] break-keep">
                  {isMixed && phaseSegments[1]
                    ? `1~36개월 합계${
                        phaseSegments[1].surplusFinalMonthly > 0
                          ? '에서 37~60개월 초과입금분 차감'
                          : ' + 37~60개월 합계'
                      }${
                        totalOneTimeCb > 0
                          ? ` · 1회성 캐시백 -${totalOneTimeCb.toLocaleString()}원 반영`
                          : ''
                      } 실구매 총액`
                    : `${representativePeriod}개월 약정 실구매 체감 총액${
                        totalOneTimeCb > 0
                          ? ` (1회성 캐시백 -${totalOneTimeCb.toLocaleString()}원 반영)`
                          : ''
                      }`}
                </div>
              </div>
              <span className="text-base sm:text-xl font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                {finalTotal60Fee < 0
                  ? `총 0원 (+${Math.abs(finalTotal60Fee).toLocaleString()}원 플러스 혜택)`
                  : `총 ${Math.max(0, finalTotal60Fee).toLocaleString()}원`}
              </span>
            </div>
          </div>

          {/* 3. [핵심 블록 2] 혜택 내역 구조 (프리드 포함 시 통장 입출금 / 카드 단독 시 청구·할인 요약) */}
          {(hasPreedBenefit || hasSubCardActive) && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <h2 className="text-base font-extrabold text-[#111827] break-keep">
                    {hasPreedBenefit
                      ? '매월 내 통장 입출금 구조 (사라지는 비용 vs 돌려받는 내 돈)'
                      : `매월 구독료 청구 및 제휴카드 ${resolvedSubCardBenefitLabel} 구조`}
                  </h2>
                </div>
                {hasPreedBenefit && (
                  <span className="text-xs font-semibold text-[#6B7280] break-keep">
                    왜 구독프리드를 먼저 결합하는지 한눈에 비교해 보세요
                  </span>
                )}
              </div>

              {hasPreedBenefit ? (
                <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-3.5 items-stretch">
                  <div className="rounded-xl border border-[#D1D5DB] bg-white p-4 flex flex-col justify-between space-y-3 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                        <span className="text-sm font-extrabold text-[#111827] break-keep">
                          A. 가전 구독 실부담 (소비 지출)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] text-[11px] font-bold whitespace-nowrap shrink-0">
                          {isMixed ? periodLabel : `1~${representativePeriod}개월`}
                        </span>
                      </div>
                      <div className="space-y-1.5 text-xs sm:text-sm">
                        <div className="flex items-baseline justify-between gap-2 text-[#374151]">
                          <span className="break-keep min-w-0">
                            가전 원 구독료 ({subSummary.displayItems.length}품목)
                          </span>
                          <span className="font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                            월 {rawTotalBaseMonthly.toLocaleString()}원
                          </span>
                        </div>
                        {lotteBillingDiscount > 0 && (
                          <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] font-bold">
                            <span className="break-keep min-w-0">
                              (-) 롯데 제휴카드 5% 청구할인 (최대 5만원)
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              월 -{lotteMonthlyDiscount.toLocaleString()}원 (총 -{lotteBillingDiscount.toLocaleString()}원)
                            </span>
                          </div>
                        )}
                        <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] font-bold">
                          <span className="break-keep min-w-0">(-) Hi구독플러스 매월 통장 현금입금</span>
                          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                            -{hiPlusMonthlySupport.toLocaleString()}원
                          </span>
                        </div>
                        {hasSubCardActive && currentCard && (
                          <div className="flex items-baseline justify-between gap-2 text-[#1F2937] font-semibold">
                            <span className="break-keep min-w-0">
                              (-) {currentCard.name} 월 {resolvedSubCardBenefitLabel}
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              -{cardMonthlyDiscount.toLocaleString()}원
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="pt-2.5 border-t border-[#E5E7EB] flex items-baseline justify-between gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-[#111827] break-keep">
                        매달 실제 가전 값으로 나가는 돈
                      </span>
                      <span className="text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                        {finalSurplus.isSurplusZone
                          ? `월 0원 (+${finalSurplus.monthlySurplus.toLocaleString()}원 입금)`
                          : `월 ${Math.max(0, finalMonthlyFee).toLocaleString()}원`}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#0F766E]/40 bg-[#F0FDFA]/45 p-4 flex flex-col justify-between space-y-3 min-w-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[#0F766E]/20 pb-2 gap-2">
                        <span className="text-sm font-extrabold text-[#111827] break-keep">
                          B. Hi구독플러스 납입 (만기 100% 환급 원금)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-[#0F766E]/30 text-[#115E59] text-[11px] font-extrabold font-mono tabular-nums whitespace-nowrap shrink-0">
                          총 {hiSummary.totalAccounts}구좌
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center pt-0.5">
                        <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                          <div className="text-[10.5px] sm:text-[11px] font-bold text-[#6B7280] whitespace-nowrap">
                            1~90회 납입
                          </div>
                          <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                            월 {hiSummary.totalMonthlyDeposit.toLocaleString()}원
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                          <div className="text-[10.5px] sm:text-[11px] font-bold text-[#6B7280] whitespace-nowrap">
                            91~120회 거치
                          </div>
                          <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                            30개월 0원
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-2 border border-[#0D9488]/50 min-w-0 overflow-hidden">
                          <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#115E59] whitespace-nowrap">
                            120회 만기환급
                          </div>
                          <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#0F766E] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                            {Math.round(hiSummary.totalMaturityRefund / 10000).toLocaleString()}만원
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#1F2937] flex flex-wrap items-center justify-between gap-2">
                      {hasSubCardActive && targetCardMinSpend > 0 ? (
                        additionalCardSpendNeeded === 0 ? (
                          <>
                            <span className="font-bold text-[#1F2937] break-keep">
                              프리드 카드 자동납부(
                              <span className="font-mono tabular-nums whitespace-nowrap">
                                월 {recognizedPreedSpend.toLocaleString()}원
                              </span>
                              )로 카드 전월실적 해결
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#0F766E] text-white text-[11px] font-extrabold shrink-0 whitespace-nowrap">
                              추가 카드지출 0원
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="font-semibold text-[#374151] break-keep">
                              프리드 자동납부{' '}
                              <strong className="font-mono tabular-nums whitespace-nowrap">
                                월 {recognizedPreedSpend.toLocaleString()}원
                              </strong>{' '}
                              실적 자동 인정
                            </span>
                            <span className="font-extrabold text-[#1D4ED8] font-mono tabular-nums shrink-0 whitespace-nowrap">
                              추가 생활비 월 {additionalCardSpendNeeded.toLocaleString()}원만 사용
                            </span>
                          </>
                        )
                      ) : (
                        <>
                          <span className="font-semibold text-[#4B5563] break-keep">
                            상조·라이프케어 미이용 시 120개월 만기 원금 100% 환급 보장
                          </span>
                          <span className="font-extrabold text-[#0F766E] shrink-0 whitespace-nowrap">
                            1금융권 8개사 보증
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                hasSubCardActive &&
                currentCard &&
                currentCardTier && (
                  <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-3.5 items-stretch">
                    <div className="rounded-xl border border-[#D1D5DB] bg-white p-4 flex flex-col justify-between space-y-3 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2 gap-2">
                          <span className="text-sm font-extrabold text-[#111827] break-keep">
                            A. 매월 가전 구독 실부담 내역
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#F3F4F6] text-[#374151] text-[11px] font-bold whitespace-nowrap shrink-0">
                            {isMixed ? periodLabel : `1~${representativePeriod}개월`}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs sm:text-sm">
                          <div className="flex items-baseline justify-between gap-2 text-[#374151]">
                            <span className="break-keep min-w-0">
                              가전 원 구독료 ({subSummary.displayItems.length}품목)
                            </span>
                            <span className="font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
                              월 {rawTotalBaseMonthly.toLocaleString()}원
                            </span>
                          </div>
                          {lotteBillingDiscount > 0 && (
                            <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] font-bold">
                              <span className="break-keep min-w-0">
                                (-) 롯데 제휴카드 5% 청구할인 (최대 5만원)
                              </span>
                              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                                월 -{lotteMonthlyDiscount.toLocaleString()}원 (총 -{lotteBillingDiscount.toLocaleString()}원)
                              </span>
                            </div>
                          )}
                          <div className="flex items-baseline justify-between gap-2 text-[#1D4ED8] font-bold">
                            <span className="break-keep min-w-0">
                              (-) {currentCard.name} 월 {resolvedSubCardBenefitLabel}
                            </span>
                            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                              -{cardMonthlyDiscount.toLocaleString()}원
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="pt-2.5 border-t border-[#E5E7EB] flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="text-xs font-extrabold text-[#111827] break-keep">
                          제휴카드 혜택 반영 월 체감가
                        </span>
                        <span className="text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                          {finalSurplus.isSurplusZone
                            ? '월 0원'
                            : `월 ${Math.max(0, finalMonthlyFee).toLocaleString()}원`}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/50 p-4 flex flex-col justify-between space-y-3 min-w-0">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-[#BFDBFE] pb-2 gap-2">
                          <span className="text-sm font-extrabold text-[#111827] break-keep">
                            B. 제휴카드 전월 실적 및 총 혜택 요약
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-[#93C5FD] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap shrink-0">
                            {currentCard.shortName || currentCard.name} · {resolvedSubCardBenefitLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-center pt-0.5">
                          <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                            <div className="text-[11px] font-bold text-[#6B7280] whitespace-nowrap">
                              전월 실적 기준
                            </div>
                            <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#111827] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              {currentCardTier.minSpendShort} 이상
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-2 border border-[#E5E7EB] min-w-0 overflow-hidden">
                            <div className="text-[10.5px] font-bold text-[#6B7280] whitespace-nowrap">
                              {resolvedSubCardBenefitLabel}
                            </div>
                            <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#1D4ED8] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              -{cardMonthlyDiscount.toLocaleString()}원
                            </div>
                          </div>
                          <div className="bg-white rounded-lg p-2 border border-[#93C5FD] min-w-0 overflow-hidden">
                            <div className="text-[11px] font-extrabold text-[#1E40AF] whitespace-nowrap">
                              약정 총 혜택
                            </div>
                            <div className="text-[11.5px] @min-[760px]:text-sm font-black text-[#1D4ED8] mt-0.5 font-mono tabular-nums whitespace-nowrap">
                              -{subSummary.totalSubBenefit.toLocaleString()}원
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#374151] flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold break-keep">
                          구독료 자동이체 등록 및 전월 이용실적 충족 시 매월 {resolvedSubCardBenefitLabel} 적용
                        </span>
                        {(lotteBillingDiscount > 0 || totalOneTimeCb > 0) && (
                          <span className="font-extrabold text-[#0F766E] font-mono tabular-nums whitespace-nowrap">
                            {lotteBillingDiscount > 0 && totalOneTimeCb > 0
                              ? `5% 청구할인 -${lotteBillingDiscount.toLocaleString()}원 · 1회 캐시백 -${totalOneTimeCb.toLocaleString()}원`
                              : lotteBillingDiscount > 0
                              ? `5% 청구할인(최대 5만원) -${lotteBillingDiscount.toLocaleString()}원 포함`
                              : `+1회 캐시백 -${totalOneTimeCb.toLocaleString()}원 포함`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* 4. [블록 3] 선택하신 구독 가전 및 무상 케어 명세 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#111827] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {hasPreedBenefit || hasSubCardActive ? 3 : 2}
                </span>
                <h2 className="text-base font-extrabold text-[#111827] break-keep">
                  구독 가전 구성 및 포함 무상 케어 안내
                </h2>
              </div>
              {onOpenSubGuide && hasPreedBenefit && (
                <button
                  type="button"
                  onClick={onOpenSubGuide}
                  className="no-print text-xs font-extrabold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  프리드 8대 전환 · 멤버십 혜택 상세 보기 →
                </button>
              )}
            </div>

            <SubscriptionItemsTableOrCards
              items={subSummary.displayItems}
              fallbackPeriod={normalizeSubscriptionPeriod(
                state.subscriptionPeriod,
                60
              )}
              fallbackCare={state.careService}
              fmtCat={fmtCat}
              fmtModel={fmtModel}
            />
          </div>

          {/* 5. [블록 4] 필수 확인 사항 (프리드 결합 여부별 분리 안내) */}
          {hasPreedBenefit ? (
            <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-4 space-y-2 text-xs text-[#374151]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E5E7EB] pb-2">
                <span className="font-extrabold text-[#111827]">
                  가입 및 제휴 결합 필수 확인 사항
                </span>
                <span className="text-[11px] font-semibold text-[#6B7280]">
                  할부거래법 제27조 제1금융권 8개 은행 지급보증 상품
                </span>
              </div>
              <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11.5px] leading-relaxed break-keep">
                <div>
                  <strong className="text-[#111827]">· 지원금 지급 기준:</strong> 가전 구독 계약 유지 및 Hi구독플러스 1~90회 정상 납입 시 구독 약정 기간 동안 매월 지정 계좌로 현금 지원금이 별도 입금됩니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 만기 100% 환급:</strong> 1~90회 납입 후 91~120회(30개월) 무납입 거치를 거쳐 총 120개월 만기 도래 후 해약 신청 시(상조·전환 미이용 시) 납입 원금 100%를 전액 환급합니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 중도 해지 유의:</strong> 만기 전 중도 해지 또는 월 부금 3회 이상 연체 시 지원금 지급이 중단·환수되며 잔여 구독료는 본인 부담으로 전환됩니다(공정위 해약환급금 산정기준 고시 적용 · 계약서 수령일로부터 14일 이내 청약철회 가능).
                </div>
                <div>
                  <strong className="text-[#111827]">· 상품 성격 및 보증:</strong> 예·적금 등 금융상품이 아닌 웅진프리드라이프 선불식 할부거래 상품이며, 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증으로 보전합니다.
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] p-4 space-y-2 text-xs text-[#374151]">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E5E7EB] pb-2">
                <span className="font-extrabold text-[#111827]">
                  가전 구독 및 제휴카드 유의사항 안내
                </span>
                <span className="text-[11px] font-semibold text-[#6B7280]">
                  롯데하이마트 공식 구독 약정 기준
                </span>
              </div>
              <div className="grid grid-cols-1 @min-[620px]:grid-cols-2 gap-x-6 gap-y-1.5 text-[11.5px] leading-relaxed break-keep">
                <div>
                  <strong className="text-[#111827]">· 구독 약정 및 케어:</strong> 약정 기간 동안 무상 A/S 및 선택하신 방문·셀프 케어서비스가 기본 제공되며, 약정 만료 시 소유권이 고객님께 이전됩니다.
                </div>
                <div>
                  <strong className="text-[#111827]">· 중도 해지 유의:</strong> 약정 기간 내 중도 해지 시 잔여 기간 및 약정 조건에 따른 위약금·회수(철거) 비용이 발생할 수 있습니다.
                </div>
                {hasSubCardActive && (
                  <div className="@min-[620px]:col-span-2">
                    <strong className="text-[#111827]">· 제휴카드 혜택 기준:</strong> 롯데·신한 제휴카드 월 캐시백(현금입금) 및 우리·삼성 제휴카드 월 청구할인 혜택은 구독료 자동이체 등록 및 카드사 전월 이용실적 충족 시 적용되며, 카드사 정책·결제일에 따라 일부 변동될 수 있습니다.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== CASE C: 일반+구독 혼합 제안서 ==================== */}
      {state.quoteMode === 'hybrid' && (
        <div className="space-y-4">
          <div className="border-b-2 border-[#111827] pb-3.5 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-black tracking-wider">
                  LOTTE HIMART
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4B5563]">
                  <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  일반 + 구독 통합 맞춤 제안서
                </span>
                {hasBothPlans && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#111827] text-white text-[11px] font-extrabold">
                    견적 {activePlan}안
                  </span>
                )}
                {activeCustomer && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-extrabold whitespace-nowrap">
                    <User className="w-3 h-3 shrink-0" />
                    {activeCustomer.name} 고객님 맞춤 설계
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#111827] break-keep">
                일반구매 · 구독구매 통합 맞춤 설계안
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
              <span className="px-2.5 py-1 rounded-lg bg-[#F9FAFB] border border-[#D1D5DB] text-xs font-extrabold text-[#111827] whitespace-nowrap">
                일반카드: {state.generalCardType === '미정' || state.generalCardType === '일반카드' ? '미적용' : state.generalCardType}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-extrabold text-[#1D4ED8] whitespace-nowrap">
                구독기간: {periodLabel}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F9FAFB] border-2 border-[#111827] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-[#1D4ED8] inline-flex items-center gap-1 break-keep">
                <Sparkles className="w-4 h-4 shrink-0" />
                일반구매 {generalSummary.displayItems.length}품목 + 구독케어 {subSummary.displayItems.length}품목 핵심 요약
              </span>
              {hybridTotalDiscountAndSupport > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white text-[#1D4ED8] border border-[#BFDBFE] text-[11.5px] font-extrabold tabular-nums whitespace-nowrap">
                  통합 총 -{hybridTotalDiscountAndSupport.toLocaleString()}원 혜택
                </span>
              )}
            </div>

            <div className={`grid ${useMobileFluid ? 'grid-cols-1 min-[480px]:grid-cols-2' : 'grid-cols-2'} gap-2.5`}>
              <div className="rounded-xl bg-white border border-[#D1D5DB] px-3.5 py-2.5 space-y-1 min-w-0 overflow-hidden">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[11.5px] font-extrabold text-[#4B5563]">
                    ① 일반구매 일시불 체감가
                  </span>
                  <span className="text-[11px] font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                    실결제 {generalSummary.payPrice.toLocaleString()}원
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap leading-tight tracking-tight">
                  {generalSummary.rawNet.toLocaleString()}원
                </div>
              </div>

              <div className="rounded-xl bg-white border border-[#BFDBFE] px-3.5 py-2.5 space-y-1 min-w-0 overflow-hidden">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[11.5px] font-extrabold text-[#1D4ED8]">
                    ② 매월 구독 체감 ({periodLabel})
                  </span>
                  <span className="text-[11px] font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                    {subSurplus.isSurplusZone || subSummary.finalTotalFee <= 0
                      ? subSummary.totalTermSurplus > 0
                        ? `총 +${subSummary.totalTermSurplus.toLocaleString()}원 초과 입금`
                        : '총 체감 0원'
                      : `약정 총 ${subSummary.finalTotalFee.toLocaleString()}원`}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {subSurplus.isSurplusZone ? (
                    <>
                      <span className="text-2xl sm:text-3xl font-black text-[#0F766E] font-mono tabular-nums whitespace-nowrap leading-tight">
                        월 0원
                      </span>
                      {subSurplus.monthlySurplus > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#0F766E] text-white text-xs sm:text-sm font-black font-mono tabular-nums whitespace-nowrap">
                          +매월 {subSurplus.monthlySurplus.toLocaleString()}원 초과 입금
                        </span>
                      )}
                    </>
                  ) : (
                    <span
                      className={`${
                        subSummary.finalMonthlyFee >= 100_000
                          ? 'text-xl sm:text-2xl tracking-tighter'
                          : 'text-2xl sm:text-3xl tracking-tight'
                      } font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap leading-tight`}
                    >
                      월 {subSummary.finalMonthlyFee.toLocaleString()}원
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-extrabold text-[#111827]">
                  {periodLabel} 만기 기준 통합 최종 체감 합계
                </div>
                <div className="text-[11.5px] font-semibold text-[#4B5563] font-mono tabular-nums break-keep">
                  {subSummary.finalTotalFee < 0
                    ? `일시불 체감 ${generalSummary.rawNet.toLocaleString()}원 − 구독 누적 초과입금분 ${Math.abs(
                        subSummary.finalTotalFee
                      ).toLocaleString()}원 상계 반영`
                    : `일시불 체감 ${generalSummary.rawNet.toLocaleString()}원 + 구독 ${periodLabel} 총 체감 ${subSummary.finalTotalFee.toLocaleString()}원`}
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap ml-auto">
                {hybridCombinedNetTotal.toLocaleString()}원
              </div>
            </div>
          </div>

          <div className={`grid ${useMobileFluid ? 'grid-cols-1 @min-[760px]:grid-cols-2' : 'grid-cols-2'} gap-4 items-start`}>
            {/* 좌측: 일반구매 */}
            <div className="rounded-2xl border border-[#D1D5DB] bg-white overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F9FAFB] border-b border-[#E5E7EB] flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#111827] flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#111827]" />
                  일반구매 ({generalSummary.displayItems.length}품목)
                </span>
                <span className="text-[11.5px] font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                  합계 {generalSummary.sum.toLocaleString()}원
                </span>
              </div>

              <div className="divide-y divide-[#E5E7EB]">
                {generalSummary.displayItems.map((it: any, idx: number) => {
                  const amt =
                    (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1);
                  const rawValidModel = getValidDisplayModelName(
                    it.modelName,
                    it.unitPrice
                  );
                  const validModel = rawValidModel ? fmtModel(rawValidModel) : '';
                  return (
                    <div key={it.id} className="ledger-row px-4 py-2.5 text-xs">
                      <div className="ledger-row-label flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-[#111827]">
                          {idx + 1}. {fmtCat(it.category) || `일반가전 ${idx + 1}`}
                        </span>
                        {validModel && (
                          <span className="text-[11.5px] font-semibold text-[#4B5563] bg-[#F9FAFB] border border-[#E5E7EB] px-1.5 py-0.5 rounded font-mono break-all">
                            {validModel}
                          </span>
                        )}
                        {it.quantity > 1 && (
                          <span className="text-xs font-extrabold text-[#1D4ED8] shrink-0 whitespace-nowrap">
                            ×{it.quantity}개
                          </span>
                        )}
                      </div>
                      <span className="ledger-row-value font-black text-[#111827] font-mono tabular-nums whitespace-nowrap">
                        {amt.toLocaleString()}원
                      </span>
                    </div>
                  );
                })}

                {step1DiscountRows.map((row) => (
                  <div key={row.key} className="ledger-row px-4 py-2 text-xs bg-[#F9FAFB]/60">
                    <span className="ledger-row-label font-semibold text-[#4B5563]">
                      (-) {row.label}
                    </span>
                    <span className="ledger-row-value font-extrabold text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap">
                      -{row.amount.toLocaleString()}원
                    </span>
                  </div>
                ))}

                {!state.hideHiPreed && generalSummary.hiFreedSupport > 0 && (
                  <div className="ledger-row px-4 py-2 text-xs bg-[#F9FAFB]/60">
                    <span className="ledger-row-label font-semibold text-[#4B5563]">
                      (-) 하이프리드 결합 지원금
                    </span>
                    <span className="ledger-row-value font-extrabold text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap">
                      -{generalSummary.hiFreedSupport.toLocaleString()}원
                    </span>
                  </div>
                )}

                <div className="ledger-row px-4 py-2.5 bg-[#F9FAFB] text-xs">
                  <span className="ledger-row-label font-black text-[#111827]">
                    매장 카드 실결제가
                  </span>
                  <span className="ledger-row-value text-sm font-black text-[#111827] font-mono tabular-nums whitespace-nowrap">
                    {generalSummary.payPrice.toLocaleString()}원
                  </span>
                </div>

                {[...step2CashbackRows, ...step2ExtraRows].map((row) => (
                  <div key={row.key} className="ledger-row px-4 py-2 text-xs">
                    <span className="ledger-row-label font-semibold text-[#4B5563]">
                      (-) {row.label}
                    </span>
                    <span className="ledger-row-value font-extrabold text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap">
                      -{row.amount.toLocaleString()}원
                    </span>
                  </div>
                ))}

                <div className="ledger-row px-4 py-3 bg-[#EFF6FF]/80 border-t border-[#BFDBFE]">
                  <div className="ledger-row-label space-y-0.5">
                    <div className="text-xs font-black text-[#1D4ED8]">
                      일반구매 최종 혜택가
                    </div>
                    {generalSummary.rawNet < 0 && (
                      <div className="inline-flex items-center px-2 py-0.5 rounded bg-[#0F766E] text-white text-[11px] font-black font-mono tabular-nums">
                        오히려 +{Math.abs(generalSummary.rawNet).toLocaleString()}원 더 이득
                      </div>
                    )}
                  </div>
                  <span className="ledger-row-value text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap">
                    <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
                  </span>
                </div>
              </div>
            </div>

            {/* 우측: 구독구매 */}
            <div className="space-y-3">
              <div className="rounded-2xl border border-[#D1D5DB] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                  <span className="text-xs font-extrabold text-[#111827] break-keep">
                    구독구매 단계별 월 체감 ({periodLabel})
                  </span>
                  <span className="text-xs font-bold text-[#6B7280] font-mono tabular-nums whitespace-nowrap shrink-0">
                    원 월 {rawTotalBaseMonthly.toLocaleString()}원
                  </span>
                </div>
                {lotteBillingDiscount > 0 && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EFF6FF]/65 border border-[#BFDBFE] px-3 py-2 text-xs">
                    <span className="font-extrabold text-[#1E40AF] break-keep">
                      롯데 제휴카드 5% 청구할인 (최대 5만원)
                    </span>
                    <span className="font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap shrink-0">
                      월 -{lotteMonthlyDiscount.toLocaleString()}원 (총 -{lotteBillingDiscount.toLocaleString()}원)
                    </span>
                  </div>
                )}
                {hasPreedBenefit && (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F9FAFB] border border-[#D1D5DB] px-3 py-2 text-xs">
                    <span className="font-extrabold text-[#111827] break-keep">
                      1단계 · 프리드 단독 ({hiSummary.totalAccounts}구좌)
                    </span>
                    <span className="font-black text-sm text-[#111827] font-mono tabular-nums whitespace-nowrap shrink-0">
                      {preedSurplus.isSurplusZone
                        ? '월 0원'
                        : `월 ${preedSurplus.displayNetMonthly.toLocaleString()}원`}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-[#EFF6FF] border-2 border-[#1D4ED8] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="text-xs font-extrabold text-[#1E40AF] block break-keep">
                      {hasPreedBenefit && hasSubCardActive
                        ? `2단계 · +${currentCard?.shortName || '제휴카드'} ${resolvedSubCardBenefitLabel} 최종`
                        : hasSubCardActive
                        ? `${currentCard?.shortName || '제휴카드'} ${resolvedSubCardBenefitLabel} 월 체감가`
                        : hasPreedBenefit
                        ? '구독프리드 적용 월 체감 구독료'
                        : '최종 월 체감 구독료'}
                    </span>
                    {subCashbackRows.length > 0 && (
                      <span className="text-[11px] font-bold text-[#1D4ED8] font-mono tabular-nums break-keep">
                        추가 캐시백 -{totalOneTimeCb.toLocaleString()}원 별도
                      </span>
                    )}
                  </div>
                  <span className="text-base sm:text-lg font-black text-[#1D4ED8] font-mono tabular-nums whitespace-nowrap shrink-0">
                    {finalSurplus.isSurplusZone
                      ? '월 0원'
                      : `월 ${Math.max(0, finalMonthlyFee).toLocaleString()}원`}
                  </span>
                </div>
              </div>

              <SubscriptionItemsTableOrCards
                compact
                items={subSummary.displayItems}
                fallbackPeriod={normalizeSubscriptionPeriod(
                  state.subscriptionPeriod,
                  60
                )}
                fallbackCare={state.careService}
                fmtCat={fmtCat}
                fmtModel={fmtModel}
              />
            </div>
          </div>

          <div className="space-y-3">
            {hasSubPreedActive ? (
              <SubscriptionRefundTimelineCard
                hiSummary={subSummary.hiSummary}
                payoutMethod={subSummary.hiPlusPayoutMethod}
                useMobileFluid={useMobileFluid}
                showGeneralLine={!state.hideHiPreed && (generalHiPreedSummary?.totalAccounts || 0) > 0}
                generalHiPreedSummary={!state.hideHiPreed ? generalHiPreedSummary : null}
              />
            ) : !state.hideHiPreed && generalHiPreedSummary?.totalAccounts > 0 ? (
              <div className="rounded-2xl bg-[#F0FDFA]/70 border border-[#0F766E]/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-[#111827] break-keep">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <span>지원상품(하이프리드) 납입 · 100% 만기 환급 안내 (서비스 미이용 시):</span>
                </span>
                <span className="text-[11.5px] font-extrabold text-[#0F766E] break-keep font-mono tabular-nums whitespace-nowrap">
                  거치 없음 · 150회 만기 {generalHiPreedSummary.totalMaturityRefund.toLocaleString()}원 100% 환급
                </span>
              </div>
            ) : null}

            {hasSubCardActive && currentCard && currentCardTier && (
              <SubscriptionCardSpendGaugeCard
                cardName={currentCard.name}
                benefitLabel={resolvedSubCardBenefitLabel}
                cardDiscount={cardMonthlyDiscount}
                minSpendLabel={currentCardTier.minSpendLabel}
                targetCardMinSpend={subSummary.targetCardMinSpend || 0}
                countPreedTowardCardSpend={subSummary.countPreedTowardCardSpend}
                hasSubPreedActive={hasSubPreedActive}
                payoutMethod={subSummary.hiPlusPayoutMethod}
                recognizedPreedSpend={subSummary.recognizedPreedSpend || 0}
                additionalCardSpendNeeded={subSummary.additionalCardSpendNeeded || 0}
                representativePeriod={representativePeriod}
              />
            )}
          </div>

          <PreedSafetyGuideBox
            hasHiPlus={hasSubPreedActive}
            hasGeneralHiPreed={!state.hideHiPreed && (generalHiPreedSummary?.totalAccounts || 0) > 0}
          />
        </div>
      )}
    </>
  );
};
