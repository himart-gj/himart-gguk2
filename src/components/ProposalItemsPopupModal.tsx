import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Layers, ShoppingBag, X } from 'lucide-react';
import {
  getSubscriptionItemMonthlyFee,
  getSubscriptionItemPrincipal,
  getValidDisplayModelName,
  normalizeSubscriptionPeriod,
  SubscriptionPeriod,
} from '../types/proposal';

const sanitizeFiveYearText = (text?: string): string => {
  if (!text) return '';
  return text.replace(/3년\s*(무상|A\/?S)/gi, '5년 $1');
};

const isGenericSubPlaceholderCategory = (raw?: string): boolean => {
  const t = (raw || '').trim();
  return !t || /^(맞춤\s*)?구독\s*(가전|품목)(\s*\d+)?$/i.test(t);
};

/** 인라인 요약바에서는 모델코드를 완전히 숨기고 순수 품목군 이름만 짧게 추출 */
function extractPureCategoryLabel(raw?: string | null): string {
  const base = (raw || '').trim();
  if (!base) return '';
  const withoutParens = base.replace(/\([^)]*[A-Za-z0-9]{3,}[^)]*\)/g, '').trim();
  const withoutCodes = withoutParens
    .replace(/\b(?=[A-Za-z0-9-]*[A-Za-z])(?=[A-Za-z0-9-]*\d)[A-Za-z0-9-]{4,}\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return withoutCodes || base.slice(0, 10);
}

function summarizeCategoryPreview(
  labels: string[],
  fallbackUnitLabel: string,
  totalCount: number
): string {
  const clean = labels.filter(Boolean);
  if (clean.length === 0) return `${fallbackUnitLabel} ${totalCount}품목`;
  if (clean.length === 1) return clean[0];
  if (clean.length === 2) return `${clean[0]} · ${clean[1]}`;
  return `${clean[0]} · ${clean[1]} 외 ${clean.length - 2}건`;
}

export interface ProposalGeneralItemsPopupCardProps {
  items: any[];
  totalSum: number;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
  stepBadge?: string;
  compact?: boolean;
  hideFooterSumRow?: boolean;
}

export const ProposalGeneralItemsPopupCard: React.FC<
  ProposalGeneralItemsPopupCardProps
> = ({
  items,
  totalSum,
  fmtCat = (v) => (v || '').trim(),
  fmtModel = (v) => (v || '').trim(),
  stepBadge,
  compact = false,
  hideFooterSumRow = false,
}) => {
  const [open, setOpen] = useState(false);
  const safeItems = Array.isArray(items) && items.length > 0 ? items : [{}];

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const previewText = summarizeCategoryPreview(
    safeItems.map((it) => extractPureCategoryLabel(fmtCat(it?.category))),
    '일반가전',
    safeItems.length
  );

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="no-print fixed inset-0 z-[95] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="일시불 구성 모델 및 개별 금액"
          >
            <div
              className="modal-kb-safe w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-xl sm:rounded-[6px] bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#111827] shadow-2xl overflow-hidden text-[#111827] dark:text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-800/80 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-[4px] bg-[#111827] dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                      구성 모델 및 개별 금액 ({safeItems.length}품목)
                    </div>
                    <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                      품목별 모델명 · 기준 행사가 상세 내역
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="팝업 닫기"
                  className="p-1.5 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 overflow-y-auto overscroll-contain flex-1 min-h-0">
                {safeItems.map((it: any, idx: number) => {
                  const qty = Math.max(1, Number(it?.quantity) || 1);
                  const unitPrice = Number(it?.unitPrice) || 0;
                  const lineTotal = unitPrice * qty;
                  const rawValidModel = getValidDisplayModelName(
                    it?.modelName,
                    it?.unitPrice
                  );
                  const validModel = rawValidModel ? fmtModel(rawValidModel) : '';
                  const catTitle =
                    fmtCat(it?.category) || `가전품목 ${idx + 1}`;
                  return (
                    <div
                      key={it?.id || idx}
                      className="px-4 py-3 flex items-start justify-between gap-3 bg-white dark:bg-[#131C2E]"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 text-[10.5px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                            {catTitle}
                          </span>
                          {qty > 1 && (
                            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
                              ×{qty}개
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] sm:text-xs font-mono font-semibold text-[#4B5563] dark:text-slate-300 break-all">
                          {validModel ? (
                            <span className="inline-block max-w-full break-all px-2 py-0.5 rounded-[3px] bg-[#F9FAFB] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700">
                              {validModel}
                            </span>
                          ) : (
                            <span className="text-[#9CA3AF] dark:text-slate-500 font-sans">
                              모델명 별도 안내
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
                          {lineTotal.toLocaleString()}원
                        </div>
                        {qty > 1 && (
                          <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                            단가 {unitPrice.toLocaleString()}원
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-800/90 border-t border-[#E5E7EB] dark:border-slate-700 space-y-2.5 shrink-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-[#374151] dark:text-slate-300">
                    제품 합계 금액 ({safeItems.length}품목)
                  </span>
                  <span className="text-base sm:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
                    {totalSum.toLocaleString()}원
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full min-h-[40px] py-2 px-4 rounded-[4px] bg-[#111827] dark:bg-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (compact) {
    return (
      <>
        <div className="px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#131C2E] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {stepBadge && (
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10px] font-bold whitespace-nowrap shrink-0">
                {stepBadge}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                {previewText} ({safeItems.length}품목)
              </div>
              <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                기준 행사가 합계 {totalSum.toLocaleString()}원
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] border border-[#CBD5E1] dark:border-slate-600 text-[#111827] dark:text-slate-100 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3 h-3 shrink-0" />
            <span>모델·금액 보기</span>
          </button>
        </div>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 overflow-hidden bg-white dark:bg-[#131C2E]">
        <div className="px-3.5 sm:px-5 py-3 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {stepBadge && (
              <span className="px-2 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10.5px] font-bold whitespace-nowrap shrink-0">
                {stepBadge}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-slate-100 break-keep">
                선택 가전 구성 ({safeItems.length}품목)
              </div>
              <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-400 break-keep">
                {previewText}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] border border-[#CBD5E1] dark:border-slate-600 text-[#111827] dark:text-slate-100 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>모델·개별금액 보기</span>
          </button>
        </div>

        {!hideFooterSumRow && (
          <div className="ledger-row px-3.5 sm:px-5 py-2.5 bg-[#F9FAFB] dark:bg-slate-800/75 border-t border-[#E5E7EB] dark:border-slate-700">
            <span className="ledger-row-label text-xs font-bold text-[#374151] dark:text-slate-300">
              제품 합계 금액 (기준 행사가)
            </span>
            <span className="ledger-row-value text-sm sm:text-base font-extrabold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
              {totalSum.toLocaleString()}원
            </span>
          </div>
        )}
      </section>
      {modalNode}
    </>
  );
};

export interface ProposalSubscriptionItemsPopupCardProps {
  items: any[];
  fallbackPeriod: SubscriptionPeriod;
  periodLabel: string;
  totalPrincipal: number;
  rawTotalBaseMonthly: number;
  isMixedPeriod?: boolean;
  fallbackCare?: string;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
  stepBadge?: string;
  compact?: boolean;
}

export const ProposalSubscriptionItemsPopupCard: React.FC<
  ProposalSubscriptionItemsPopupCardProps
> = ({
  items,
  fallbackPeriod,
  periodLabel,
  totalPrincipal,
  rawTotalBaseMonthly,
  isMixedPeriod = false,
  fallbackCare,
  fmtCat = (v) => (v || '').trim(),
  fmtModel = (v) => (v || '').trim(),
  stepBadge,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const safeItems = Array.isArray(items) && items.length > 0 ? items : [{}];

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const pureCats = safeItems.map((it) => {
    const formatted = fmtCat(it?.category);
    if (isGenericSubPlaceholderCategory(formatted)) return '';
    return extractPureCategoryLabel(formatted);
  });
  const previewText = summarizeCategoryPreview(
    pureCats,
    '구독 가전',
    safeItems.length
  );

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="no-print fixed inset-0 z-[95] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="구독 구성 모델 및 개별 요금"
          >
            <div
              className="modal-kb-safe w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-xl sm:rounded-[6px] bg-white dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#111827] shadow-2xl overflow-hidden text-[#111827] dark:text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-800/80 border-b border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-[4px] bg-[#111827] dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                    <Layers className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                      구독 구성 모델 및 개별 원 구독료 ({safeItems.length}품목)
                    </div>
                    <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300">
                      {periodLabel} · 5년 무상 A/S 기본 포함
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="팝업 닫기"
                  className="p-1.5 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-[#E5E7EB] dark:divide-slate-700/80 overflow-y-auto overscroll-contain flex-1 min-h-0">
                {safeItems.map((it: any, idx: number) => {
                  const itemPeriod = normalizeSubscriptionPeriod(
                    it?.period,
                    fallbackPeriod
                  );
                  const monthlyFee = getSubscriptionItemMonthlyFee(
                    it,
                    fallbackPeriod
                  );
                  const itemPrincipal = getSubscriptionItemPrincipal(
                    it,
                    fallbackPeriod
                  );
                  const formattedCat = fmtCat(it?.category);
                  const realCat = isGenericSubPlaceholderCategory(formattedCat)
                    ? ''
                    : formattedCat;
                  const rawValidModel = getValidDisplayModelName(
                    it?.modelName,
                    monthlyFee
                  );
                  const validModel = rawValidModel ? fmtModel(rawValidModel) : '';
                  const displayTitle =
                    realCat || (validModel ? '구독 가전' : `구독 품목 ${idx + 1}`);
                  const cleanCare = sanitizeFiveYearText(
                    (it?.careService || fallbackCare || '방문케어').trim()
                  );

                  return (
                    <div
                      key={it?.id || idx}
                      className="px-4 py-3 flex items-start justify-between gap-3 bg-white dark:bg-[#131C2E]"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F3F4F6] dark:bg-slate-800 text-[10.5px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                            {displayTitle}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-[3px] text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap bg-[#F3F4F6] dark:bg-slate-800 text-[#374151] dark:text-slate-200 border border-[#D1D5DB] dark:border-slate-700">
                            {itemPeriod}개월
                          </span>
                        </div>
                        <div className="text-[11px] sm:text-xs font-mono font-semibold text-[#4B5563] dark:text-slate-300 break-all">
                          {validModel ? (
                            <span className="inline-block max-w-full break-all px-2 py-0.5 rounded-[3px] bg-[#F9FAFB] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700">
                              {validModel}
                            </span>
                          ) : (
                            <span className="text-[#9CA3AF] dark:text-slate-500 font-sans">
                              모델명 별도 안내
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 break-keep">
                          5년 무상 A/S · {cleanCare}
                        </div>
                      </div>

                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white whitespace-nowrap">
                          월{'\u00A0'}{monthlyFee.toLocaleString()}원
                        </div>
                        <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                          원금 {itemPrincipal.toLocaleString()}원
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-4 py-3 bg-[#F9FAFB] dark:bg-slate-800/90 border-t border-[#E5E7EB] dark:border-slate-700 space-y-2 shrink-0">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#4B5563] dark:text-slate-300">
                    {isMixedPeriod ? '1구간 기본 원 구독료 합계' : '기본 원 구독료 합계'}
                  </span>
                  <span className="font-extrabold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
                    월{'\u00A0'}{rawTotalBaseMonthly.toLocaleString()}원
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-[#374151] dark:text-slate-300">
                    약정 원금 합계 ({safeItems.length}품목)
                  </span>
                  <span className="text-base sm:text-lg font-extrabold text-[#111827] dark:text-white font-mono tabular-nums whitespace-nowrap">
                    {totalPrincipal.toLocaleString()}원
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full min-h-[40px] py-2 px-4 rounded-[4px] bg-[#111827] dark:bg-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (compact) {
    return (
      <>
        <div className="px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#131C2E] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {stepBadge && (
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10px] font-bold whitespace-nowrap shrink-0">
                {stepBadge}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-[#111827] dark:text-white break-keep">
                {previewText} ({safeItems.length}품목)
              </div>
              <div className="text-[10.5px] font-medium text-[#6B7280] dark:text-slate-400 break-keep font-mono tabular-nums">
                원 구독료 월{' '}{rawTotalBaseMonthly.toLocaleString()}원 · {periodLabel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] border border-[#CBD5E1] dark:border-slate-600 text-[#111827] dark:text-slate-100 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Eye className="w-3 h-3 shrink-0" />
            <span>구독 모델·요금 보기</span>
          </button>
        </div>
        {modalNode}
      </>
    );
  }

  return (
    <>
      <section className="rounded-[4px] border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] px-3.5 sm:px-5 py-3 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {stepBadge && (
            <span className="px-2 py-0.5 rounded-[3px] bg-[#111827] dark:bg-slate-700 text-white text-[10.5px] font-bold whitespace-nowrap shrink-0">
              {stepBadge}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
              선택 구독 가전 ({safeItems.length}품목) · {previewText}
            </div>
            <div className="text-[11px] font-medium text-[#4B5563] dark:text-slate-400 break-keep font-mono tabular-nums">
              원 구독료 합계 월{' '}{rawTotalBaseMonthly.toLocaleString()}원 · {periodLabel} · 5년 무상 A/S 포함
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white dark:bg-slate-800 hover:bg-[#F3F4F6] border border-[#CBD5E1] dark:border-slate-600 text-[#111827] dark:text-slate-100 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>구독 모델·요금 보기</span>
        </button>
      </section>
      {modalNode}
    </>
  );
};
