import React, { useRef, useState } from 'react';
import {
  Calculator,
  Check,
  Gift,
  MailOpen,
  MessageSquare,
  Phone,
  Truck,
} from 'lucide-react';
import { CustomerItem, CustomerStatus } from '../types/crm';
import {
  formatCurrency,
  getDeliveryDDay,
  getFollowUpInfo,
  isUrgentCustomer,
} from '../utils/date';
import { resolveCustomerPerformanceProfile } from '../utils/settlementEngine';

interface CompactCustomerCardProps {
  customer: CustomerItem;
  isDark?: boolean;
  onSelectCustomer: (customer: CustomerItem) => void;
  onOpenSMS: (customer: CustomerItem, e: React.MouseEvent) => void;
  onOpenQuote: (customer: CustomerItem, e: React.MouseEvent) => void;
  onToggleLogistics?: (customer: CustomerItem) => void;
  onToggleGift?: (customer: CustomerItem) => void;
}

const STATUS_BADGE_LIGHT: Record<CustomerStatus, string> = {
  '신규/미발송': 'bg-[#FFF1F2] text-[#E60012] border-[#FECDD3]',
  발송완료: 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]',
  상담진행중: 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]',
  '미구매/고민중': 'bg-[#F2F4F6] text-[#4E5968] border-[#E5E8EB]',
  계약완료: 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]',
  배송완료: 'bg-[#F2F4F6] text-[#4E5968] border-[#E5E8EB]',
  '취소/보류': 'bg-[#F2F4F6] text-[#8B95A1] border-[#E5E8EB]',
};

const STATUS_BADGE_DARK: Record<CustomerStatus, string> = {
  '신규/미발송': 'bg-rose-500/20 text-rose-300 border-rose-400/30',
  발송완료: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
  상담진행중: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
  '미구매/고민중': 'bg-slate-800 text-slate-300 border-slate-700',
  계약완료: 'bg-blue-500/20 text-blue-300 border-blue-400/30',
  배송완료: 'bg-slate-800 text-slate-300 border-slate-700',
  '취소/보류': 'bg-slate-800 text-slate-400 border-slate-700',
};

export const CompactCustomerCard: React.FC<CompactCustomerCardProps> = ({
  customer,
  isDark = false,
  onSelectCustomer,
  onOpenSMS,
  onOpenQuote,
  onToggleLogistics,
  onToggleGift,
}) => {
  const dday = getDeliveryDDay(customer.deliveryDate, customer.status);
  const isContractOrDelivered =
    customer.status === '계약완료' ||
    customer.status === '발송완료' ||
    customer.status === '배송완료';
  const followUp = getFollowUpInfo(customer);
  const urgent = isUrgentCustomer(customer);
  const allQuotes = customer.quotes || [];
  const confirmedSlips = allQuotes.filter((q) => Boolean(q?.isConfirmedSlip));
  const slipCount = confirmedSlips.length;
  const draftQuoteCount = allQuotes.length - slipCount;

  const sortedSlips = [...confirmedSlips].sort((a, b) => {
    const da = (a.contractDate || a.createdAt || '').slice(0, 10);
    const db = (b.contractDate || b.createdAt || '').slice(0, 10);
    if (da !== db) return db.localeCompare(da);
    return 0;
  });
  const slipOrderNos = sortedSlips
    .map((s) => (s.orderNo || '').trim())
    .filter(Boolean);
  if (slipOrderNos.length === 0 && customer.orderNo?.trim()) {
    slipOrderNos.push(customer.orderNo.trim());
  }

  const pendingSlipCount = confirmedSlips.filter(
    (s) => s.deliveryStatus !== '배송완료'
  ).length;
  const doneSlipCount = confirmedSlips.filter(
    (s) => s.deliveryStatus === '배송완료'
  ).length;

  const orderNoSummary = (() => {
    if (slipOrderNos.length === 0) return '';
    if (slipOrderNos.length === 1) return slipOrderNos[0];
    return `${slipOrderNos[0]} 외 ${slipOrderNos.length - 1}`;
  })();

  const hasUnpaidGift =
    Boolean(customer.giftItems && customer.giftItems.trim()) &&
    !customer.giftSent;
  const perf = resolveCustomerPerformanceProfile(customer);
  const fallbackQuoteWithNet = allQuotes.find(
    (q) => (Number(q.netAmount) || 0) > 0 || (Number(q.paidAmount) || 0) > 0
  );
  const effectiveNetAmount =
    (Number(customer.netAmount) || 0) > 0
      ? customer.netAmount
      : fallbackQuoteWithNet?.netAmount ?? customer.netAmount ?? 0;

  const conciseItemsHeadline = (() => {
    if (slipCount >= 2) {
      const firstSummary = (sortedSlips[0]?.itemSummary || customer.items || '')
        .split(/\s*\+\s*|\s*,\s*/)[0]
        ?.trim();
      return firstSummary
        ? `${firstSummary} 외 ${slipCount - 1}건`
        : `확정 전표 ${slipCount}건 통합`;
    }
    if (slipCount === 1 && confirmedSlips[0]?.itemSummary) {
      return confirmedSlips[0].itemSummary;
    }
    return customer.items || '상담 품목 미입력';
  })();

  const statusDisplayLabel =
    customer.status === '계약완료' || customer.status === '발송완료'
      ? '배송진행'
      : customer.status;

  // 부가 메타 정보를 다색 배지 대신 한 줄 텍스트로 깔끔하게 통합
  const metaParts: string[] = [];
  if (slipCount > 0) {
    metaParts.push(
      slipCount >= 2
        ? `전표 ${slipCount}건(대기${pendingSlipCount}·완료${doneSlipCount})`
        : `전표 1건`
    );
  }
  if (draftQuoteCount > 0) metaParts.push(`견적 ${draftQuoteCount}`);
  if (customer.preedOrderNos && customer.preedOrderNos.length > 0) {
    const firstNo = customer.preedOrderNos[0];
    const extraCnt = customer.preedOrderNos.length - 1;
    metaParts.push(
      `프리드 ${firstNo}${extraCnt > 0 ? ` 외 ${extraCnt}` : ''}${
        customer.preedMailSentAt ? '(메일✓)' : ''
      }`
    );
  } else if (perf.freedDetail.totalCount > 0) {
    metaParts.push(`프리드 ${perf.freedDetail.totalCount}건`);
  }

  // 모바일 좌우 스와이프 제스처 지원
  const touchStartXRef = useRef<number | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<number>(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const dx = e.touches[0].clientX - touchStartXRef.current;
    if (Math.abs(dx) > 12) {
      setSwipeOffset(Math.max(-88, Math.min(88, dx)));
    }
  };

  const handleTouchEnd = () => {
    if (swipeOffset <= -56 && onToggleLogistics && isContractOrDelivered) {
      onToggleLogistics(customer);
    } else if (swipeOffset >= 56) {
      const syntheticEvt = { stopPropagation: () => {} } as React.MouseEvent;
      onOpenSMS(customer, syntheticEvt);
    }
    setSwipeOffset(0);
    touchStartXRef.current = null;
  };

  const cardSurface = isDark
    ? urgent
      ? 'bg-[#131C2E] border-rose-500/65 text-slate-100 hover:border-rose-400'
      : 'bg-[#131C2E] border-slate-800 text-slate-100 hover:border-blue-400/50'
    : urgent
    ? 'bg-white border-[#FECDD3] border-l-[3px] border-l-[#E60012] text-[#191F28] hover:border-[#E60012] shadow-[0_2px_10px_rgba(25,31,40,0.04)]'
    : 'bg-white border-[#E5E8EB] text-[#191F28] hover:border-[#1B64DA] shadow-[0_2px_10px_rgba(25,31,40,0.03)]';

  const stripSurface = isDark
    ? 'bg-slate-900/70 border-slate-800'
    : 'bg-[#F8FAFC] border-[#E5E8EB]';

  const mutedText = isDark ? 'text-slate-400' : 'text-[#8B95A1]';

  return (
    <div className="relative overflow-hidden rounded-[20px]">
      {swipeOffset !== 0 && (
        <div
          className={`absolute inset-0 rounded-[20px] flex items-center justify-between px-5 text-xs font-extrabold ${
            swipeOffset > 0
              ? 'bg-[#1B64DA] text-white'
              : 'bg-[#191F28] text-white'
          }`}
        >
          <span>안내문자 작성</span>
          <span>✓ 물류확정 토글</span>
        </div>
      )}

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => onSelectCustomer(customer)}
        style={{
          transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
        }}
        className={`group relative rounded-[20px] border cursor-pointer hover:shadow-md p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 schedule-tactile ${cardSurface}`}
      >
        <div>
          {/* 1행: 고객명 + 대표 상태 1개 + 우측 최우선 일정 D-Day 1개 */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="text-[15px] sm:text-base font-extrabold tracking-tight truncate">
                {customer.name}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border whitespace-nowrap shrink-0 ${
                  isDark
                    ? STATUS_BADGE_DARK[customer.status]
                    : STATUS_BADGE_LIGHT[customer.status]
                }`}
              >
                {statusDisplayLabel}
              </span>
            </div>

            {customer.deliveryDate ? (
              <span
                className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-extrabold font-mono tabular-nums border ${dday.badgeClass}`}
              >
                {dday.label}
              </span>
            ) : followUp.hasFollowUp ? (
              <span
                className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                  followUp.isDueOrOverdue
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : isDark
                    ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                    : 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]'
                }`}
              >
                {followUp.label.replace(/^📞\s*/, '')}
              </span>
            ) : (
              <span
                className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-bold border ${dday.badgeClass}`}
              >
                {dday.label}
              </span>
            )}
          </div>

          {/* 2행: 연락처 · 전표/견적/프리드 요약 · 전표번호 (배지 남발 없이 1줄 스캔) */}
          <div className="mt-1 flex items-center gap-1.5 flex-wrap text-[11.5px]">
            <span className={`font-semibold font-mono tabular-nums ${mutedText}`}>
              {customer.phone || '연락처 미입력'}
            </span>
            {metaParts.length > 0 && (
              <span className="text-[#4E5968] dark:text-slate-300 font-bold">
                · {metaParts.join(' · ')}
              </span>
            )}
            {customer.deliveryDate && followUp.hasFollowUp && (
              <span
                className={`font-extrabold ${
                  followUp.isDueOrOverdue
                    ? 'text-[#E60012] dark:text-rose-300'
                    : 'text-[#1B64DA] dark:text-blue-300'
                }`}
              >
                · {followUp.label.replace(/^📞\s*/, '')}
              </span>
            )}
            {orderNoSummary && (
              <span
                className={`px-1.5 py-0.2 rounded text-[10.5px] font-mono tabular-nums border ${
                  isDark
                    ? 'bg-slate-800/80 text-slate-300 border-slate-700'
                    : 'bg-[#F2F4F6] text-[#4E5968] border-[#E5E8EB]'
                }`}
                title={slipOrderNos.join(', ')}
              >
                {orderNoSummary}
              </span>
            )}
          </div>

          {/* 3행: 대표 품목 + 실적/체감가 (초록·빨강 충돌 제거, 체감가만 레드 강조) */}
          <div className={`mt-2 rounded-xl px-3 py-2 border ${stripSurface}`}>
            <p className="text-xs font-bold text-[#191F28] dark:text-slate-100 line-clamp-1">
              {conciseItemsHeadline}
            </p>
            <div className="mt-0.5 ledger-row text-[11.5px] font-mono tabular-nums">
              <span className={`ledger-row-label truncate ${mutedText}`}>
                {perf.saleType === 'subscription'
                  ? '구독원금 '
                  : perf.saleType === 'hybrid' || slipCount >= 2
                  ? '통합실적 '
                  : '제품합계 '}
                <strong className="text-[#191F28] dark:text-slate-100 font-extrabold">
                  {formatCurrency(perf.performanceAmount)}원
                </strong>
              </span>
              <span
                className={`ledger-row-value font-extrabold ${
                  isDark ? 'text-[#FF3B47]' : 'text-[#E60012]'
                }`}
              >
                {perf.saleType === 'subscription'
                  ? '월체감 '
                  : perf.saleType === 'hybrid'
                  ? '일반결제 '
                  : '체감 '}
                {formatCurrency(effectiveNetAmount)}원
              </span>
            </div>
          </div>
        </div>

        {/* 하단: 원터치 물류/사은품 체크 + 명확한 4대 액션 */}
        <div
          className={`flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t ${
            isDark ? 'border-slate-800' : 'border-[#E5E8EB]'
          }`}
        >
          <div
            className="flex flex-wrap items-center gap-1 text-[11px] font-bold min-w-0"
            onClick={(e) => e.stopPropagation()}
          >
            {isContractOrDelivered && (
              <button
                type="button"
                onClick={() => onToggleLogistics?.(customer)}
                title="클릭하여 물류확정 상태 즉시 변경"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer whitespace-nowrap shrink-0 schedule-tactile ${
                  customer.logisticsConfirmed
                    ? isDark
                      ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                      : 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]'
                    : isDark
                    ? 'bg-slate-800 text-slate-300 border-slate-700'
                    : 'bg-[#F8FAFC] text-[#4E5968] border-[#E5E8EB]'
                }`}
              >
                {customer.logisticsConfirmed ? (
                  <Check className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <Truck className="w-2.5 h-2.5 shrink-0" />
                )}
                <span>
                  {customer.status === '배송완료'
                    ? '배송완료'
                    : customer.logisticsConfirmed
                    ? '물류확정'
                    : '배송대기'}
                </span>
              </button>
            )}

            {customer.giftItems && (
              <button
                type="button"
                onClick={() => onToggleGift?.(customer)}
                title="클릭하여 사은품 지급완료 상태 즉시 변경"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer whitespace-nowrap shrink-0 schedule-tactile ${
                  hasUnpaidGift
                    ? isDark
                      ? 'bg-rose-500/20 text-rose-300 border-rose-400/30'
                      : 'bg-[#FFF1F2] text-[#E60012] border-[#FECDD3]'
                    : isDark
                    ? 'bg-slate-800 text-slate-400 border-slate-700'
                    : 'bg-[#F2F4F6] text-[#4E5968] border-[#E5E8EB]'
                }`}
              >
                <Gift className="w-2.5 h-2.5 shrink-0" />
                <span>{customer.giftSent ? '사은품완료' : '사은품미지급'}</span>
              </button>
            )}
          </div>

          <div
            className="flex items-center justify-end gap-1 ml-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {customer.phone && (
              <>
                <a
                  href={`tel:${customer.phone.replace(/[^0-9]/g, '')}`}
                  className={`p-1.5 rounded-lg border shrink-0 transition ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] text-[#191F28] border-[#E5E8EB]'
                  }`}
                  title="전화 걸기"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`sms:${customer.phone.replace(/[^0-9+]/g, '')}`}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 schedule-tactile ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] text-[#4E5968] border-[#E5E8EB]'
                  }`}
                  title="휴대폰 기본 문자 대화창 열기"
                >
                  <MailOpen className="w-3 h-3 shrink-0" />
                  <span>문자앱</span>
                </a>
              </>
            )}
            <button
              type="button"
              onClick={(e) => onOpenSMS(customer, e)}
              className={`px-2 py-1 rounded-lg border text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 schedule-tactile ${
                isDark
                  ? 'bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border-blue-500/30'
                  : 'bg-[#EFF6FF] hover:bg-blue-100/80 text-[#1B64DA] border-[#BFDBFE]'
              }`}
              title="맞춤 안내문자 템플릿 작성·발송"
            >
              <MessageSquare className="w-3 h-3 shrink-0" />
              <span>문자작성</span>
            </button>
            <button
              type="button"
              onClick={(e) => onOpenQuote(customer, e)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 schedule-tactile ${
                isDark
                  ? 'bg-[#60A5FA] hover:bg-blue-300 text-[#0B1120]'
                  : 'bg-[#191F28] hover:bg-slate-800 text-white'
              }`}
              title="통합 견적기에서 이 고객 견적 불러오기"
            >
              <Calculator className="w-3 h-3 shrink-0" />
              <span>견적열기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
