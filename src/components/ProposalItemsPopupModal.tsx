import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  getSubscriptionItemMonthlyFee,
  getSubscriptionItemPrincipal,
  getValidDisplayModelName,
  normalizeProductVisualKind,
  normalizeSubscriptionPeriod,
  ProductVisualKind,
  SubscriptionPeriod,
} from '../types/proposal';
import {
  calculateOnlinePriceComparison,
  inferApplianceVisualKind,
  inferProductSpecsFromModelAndCategory,
  sanitizeHttpsProductImageUrl,
  sanitizeProductSpecList,
} from '../utils/productCatalogEnricher';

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

const ApplianceStudioThumbnailSvg: React.FC<{ kind: ProductVisualKind }> = ({
  kind,
}) => {
  switch (kind) {
    case 'refrigerator':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <defs>
            <linearGradient id="ap-rf" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
          <rect x="14" y="7" width="36" height="50" rx="4" fill="url(#ap-rf)" stroke="#475569" strokeWidth="1.8" />
          <line x1="32" y1="7" x2="32" y2="57" stroke="#475569" strokeWidth="1.5" />
          <line x1="14" y1="33" x2="50" y2="33" stroke="#475569" strokeWidth="1.5" />
          <rect x="35" y="15" width="9" height="12" rx="1.5" fill="#1E293B" opacity="0.82" />
          <line x1="29" y1="18" x2="29" y2="27" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="29" y1="39" x2="29" y2="48" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'kimchi_fridge':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="15" y="7" width="34" height="50" rx="4" fill="#F1F5F9" stroke="#475569" strokeWidth="1.8" />
          <line x1="32" y1="7" x2="32" y2="29" stroke="#475569" strokeWidth="1.5" />
          <line x1="15" y1="29" x2="49" y2="29" stroke="#475569" strokeWidth="1.6" />
          <line x1="15" y1="43" x2="49" y2="43" stroke="#475569" strokeWidth="1.5" />
          <line x1="24" y1="34" x2="40" y2="34" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="24" y1="48" x2="40" y2="48" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'washer_dryer':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="15" y="8" width="34" height="48" rx="5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <line x1="15" y1="18" x2="49" y2="18" stroke="#64748B" strokeWidth="1.4" />
          <circle cx="23" cy="13" r="1.8" fill="#1D4ED8" />
          <rect x="33" y="11.5" width="10" height="3" rx="1.5" fill="#64748B" />
          <circle cx="32" cy="37" r="12" fill="#1E293B" stroke="#64748B" strokeWidth="2.2" />
          <circle cx="32" cy="37" r="7.5" fill="#38BDF8" opacity="0.32" />
        </svg>
      );
    case 'tv':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="7" y="13" width="50" height="31" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="1.8" />
          <rect x="10" y="16" width="44" height="25" rx="1.5" fill="#1E3A8A" opacity="0.78" />
          <path d="M10 35 L25 24 L37 32 L46 25 L54 34 L54 41 L10 41 Z" fill="#38BDF8" opacity="0.45" />
          <line x1="25" y1="44" x2="21" y2="51" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <line x1="39" y1="44" x2="43" y2="51" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <line x1="17" y1="51" x2="47" y2="51" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'aircon':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="21" y="7" width="22" height="50" rx="4" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <circle cx="32" cy="20" r="5.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <circle cx="32" cy="34" r="5.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          <rect x="27" y="45" width="10" height="6" rx="1.5" fill="#CBD5E1" />
        </svg>
      );
    case 'system_aircon':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="10" y="16" width="44" height="28" rx="5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <rect x="17" y="22" width="30" height="16" rx="2.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.3" />
          <line x1="17" y1="19" x2="47" y2="19" stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="17" y1="41" x2="47" y2="41" stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'dishwasher':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="13" y="11" width="38" height="43" rx="4" fill="#F1F5F9" stroke="#475569" strokeWidth="1.8" />
          <line x1="13" y1="21" x2="51" y2="21" stroke="#64748B" strokeWidth="1.5" />
          <rect x="22" y="15" width="20" height="2.6" rx="1.3" fill="#475569" />
          <circle cx="26" cy="36" r="6" fill="none" stroke="#94A3B8" strokeWidth="1.6" />
          <circle cx="38" cy="36" r="6" fill="none" stroke="#94A3B8" strokeWidth="1.6" />
        </svg>
      );
    case 'styler':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="19" y="7" width="26" height="50" rx="3.5" fill="#1E293B" stroke="#475569" strokeWidth="1.8" />
          <rect x="22" y="10" width="20" height="44" rx="2" fill="#334155" />
          <path d="M29 22 L32 19 L35 22 M32 19 L32 16" stroke="#E2E8F0" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <rect x="27" y="23" width="10" height="17" rx="2" fill="#94A3B8" opacity="0.55" />
        </svg>
      );
    case 'robot_vacuum':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="18" y="9" width="28" height="24" rx="4" fill="#F1F5F9" stroke="#475569" strokeWidth="1.7" />
          <circle cx="32" cy="42" r="13" fill="#F8FAFC" stroke="#334155" strokeWidth="1.9" />
          <circle cx="32" cy="42" r="4" fill="#1E293B" />
        </svg>
      );
    case 'vacuum':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="28" y="10" width="8" height="12" rx="3" fill="#334155" />
          <line x1="32" y1="22" x2="32" y2="49" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <rect x="21" y="48" width="22" height="6" rx="2.5" fill="#1E293B" />
        </svg>
      );
    case 'air_purifier':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="20" y="9" width="24" height="46" rx="11" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <ellipse cx="32" cy="15" rx="8" ry="2.8" fill="#38BDF8" opacity="0.5" />
          <line x1="25" y1="33" x2="39" y2="33" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="2 2" />
          <line x1="25" y1="39" x2="39" y2="39" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="2 2" />
          <line x1="25" y1="45" x2="39" y2="45" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      );
    case 'water_purifier':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="19" y="10" width="26" height="44" rx="5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <rect x="24" y="25" width="16" height="20" rx="2.5" fill="#E2E8F0" />
          <line x1="32" y1="25" x2="32" y2="31" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="36" r="2.2" fill="#38BDF8" />
        </svg>
      );
    case 'cooker':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="11" y="16" width="42" height="32" rx="5" fill="#1E293B" stroke="#475569" strokeWidth="1.8" />
          <circle cx="24" cy="31" r="7" fill="none" stroke="#F87171" strokeWidth="1.7" />
          <circle cx="41" cy="28" r="5" fill="none" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="41" cy="39" r="3.5" fill="none" stroke="#94A3B8" strokeWidth="1.4" />
        </svg>
      );
    case 'massage_chair':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <path d="M22 14 C22 10 36 10 36 16 L38 34 L47 38 C50 39 50 47 45 48 L25 48 C20 48 17 42 18 35 Z" fill="#334155" stroke="#475569" strokeWidth="1.8" />
          <line x1="22" y1="52" x2="44" y2="52" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'laptop':
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="13" y="15" width="38" height="25" rx="2.5" fill="#1E293B" stroke="#475569" strokeWidth="1.8" />
          <rect x="16" y="18" width="32" height="19" rx="1" fill="#3B82F6" opacity="0.35" />
          <path d="M8 42 L56 42 L52 47 L12 47 Z" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
          <rect x="14" y="12" width="36" height="40" rx="6" fill="#F8FAFC" stroke="#475569" strokeWidth="1.8" />
          <rect x="21" y="20" width="22" height="14" rx="3" fill="#E2E8F0" />
          <circle cx="32" cy="42" r="3" fill="#1D4ED8" />
        </svg>
      );
  }
};

const ProductItemVisualBox: React.FC<{
  imageUrl?: string;
  visualKind: ProductVisualKind;
  alt: string;
}> = ({ imageUrl, visualKind, alt }) => {
  const cleanUrl = sanitizeHttpsProductImageUrl(imageUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [cleanUrl]);

  const proxiedSrc = cleanUrl
    ? `https://wsrv.nl/?url=${encodeURIComponent(cleanUrl)}&w=240&h=240&fit=contain&we&output=webp`
    : '';

  return (
    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-[6px] bg-[#F4F6F9] dark:bg-slate-800/90 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden p-1">
      {cleanUrl && !imgFailed ? (
        <img
          src={proxiedSrc}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal"
        />
      ) : (
        <ApplianceStudioThumbnailSvg kind={visualKind} />
      )}
    </div>
  );
};

const OnlineBundleComparisonSummaryBox: React.FC<{
  items: any[];
  finalNetTotal?: number;
  enabled?: boolean;
  isSubscription?: boolean;
  periodLabel?: string;
}> = ({
  items,
  finalNetTotal,
  enabled = false,
  isSubscription = false,
  periodLabel,
}) => {
  const cmp = calculateOnlinePriceComparison({
    items,
    himartFinalNetTotal: finalNetTotal,
    enabled,
  });

  if (!cmp.shouldDisplay) return null;

  const isPartial = cmp.pricedItemCount < cmp.totalItemCount;
  const himartLabel = isSubscription
    ? `하이마트 다품목 구독 최종 체감 총액${periodLabel ? ` (${periodLabel})` : ''}`
    : cmp.totalItemCount >= 2
    ? `하이마트 다품목 세트 최종 혜택 합산가 (${cmp.totalItemCount}품목)`
    : '하이마트 최종 혜택 체감가';

  return (
    <div className="rounded-[6px] bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#131924] dark:text-white break-keep">
          <TrendingDown className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
          <span>
            {cmp.totalItemCount >= 2
              ? '인터넷 최저가 합산 vs 다품목 세트 최종 혜택가 비교'
              : '인터넷 최저가 vs 하이마트 최종 혜택가 비교'}
          </span>
        </span>
        {isPartial && (
          <span className="text-[10px] font-semibold text-[#64748B] dark:text-slate-400">
            최저가 확인 {cmp.pricedItemCount}/{cmp.totalItemCount}품목 합산 기준
          </span>
        )}
      </div>

      <div className="space-y-1.5 text-xs">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-[#64748B] dark:text-slate-400 break-keep">
            인터넷 최저가 개별 단순 합산
          </span>
          <span className="font-mono tabular-nums font-bold text-[#64748B] dark:text-slate-400 line-through whitespace-nowrap">
            {cmp.onlineLowestSum.toLocaleString()}원
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span className="font-extrabold text-[#131924] dark:text-white break-keep">
            {himartLabel}
          </span>
          <span className="text-sm sm:text-base font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums whitespace-nowrap">
            {cmp.himartFinalNetTotal.toLocaleString()}원
          </span>
        </div>
      </div>

      {cmp.isHimartAdvantage ? (
        <div className="px-2.5 py-1.5 rounded-[4px] bg-[#FFF1F2] dark:bg-rose-950/40 border border-[#FECDD3] dark:border-rose-800/60 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#BE123C] dark:text-rose-200 break-keep">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
            <span>온라인 개별 구매 대비 세트 혜택 우위</span>
          </span>
          <span className="text-xs sm:text-[13px] font-black text-[#E60012] dark:text-rose-300 font-mono tabular-nums whitespace-nowrap">
            -{cmp.advantageAmount.toLocaleString()}원 더 유리
          </span>
        </div>
      ) : (
        <div className="text-[10.5px] font-medium text-[#64748B] dark:text-slate-400 break-keep">
          ※ 하이마트 정품 지정일 무료배송 · 전문기사 안심설치 · 사후 A/S 케어 포함 기준
        </div>
      )}
    </div>
  );
};

export interface ProposalGeneralItemsPopupCardProps {
  items: any[];
  totalSum: number;
  finalNetTotal?: number;
  showOnlinePriceComparison?: boolean;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
  stepBadge?: string;
  compact?: boolean;
  hideFooterSumRow?: boolean;
  defaultOpenForTest?: boolean;
}

export const ProposalGeneralItemsPopupCard: React.FC<
  ProposalGeneralItemsPopupCardProps
> = ({
  items,
  totalSum,
  finalNetTotal,
  showOnlinePriceComparison = false,
  fmtCat = (v) => (v || '').trim(),
  fmtModel = (v) => (v || '').trim(),
  stepBadge,
  compact = false,
  hideFooterSumRow = false,
  defaultOpenForTest = false,
}) => {
  const [open, setOpen] = useState(defaultOpenForTest);
  const [expandedSpecsMap, setExpandedSpecsMap] = useState<Record<number, boolean>>(
    {}
  );
  const [expandAllSpecs, setExpandAllSpecs] = useState(false);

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

  const toggleItemSpec = (idx: number) => {
    setExpandedSpecsMap((prev) => ({
      ...prev,
      [idx]: !(prev[idx] ?? expandAllSpecs),
    }));
  };

  const handleToggleAllSpecs = () => {
    const next = !expandAllSpecs;
    setExpandAllSpecs(next);
    setExpandedSpecsMap({});
  };

  const previewText = summarizeCategoryPreview(
    safeItems.map((it) => extractPureCategoryLabel(fmtCat(it?.category))),
    '일반가전',
    safeItems.length
  );

  const resolvedFinalNet =
    typeof finalNetTotal === 'number' && !Number.isNaN(finalNetTotal)
      ? finalNetTotal
      : totalSum;

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-[95] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="일시불 구성 모델 및 개별 금액"
    >
      <div
        className="modal-kb-safe w-full sm:max-w-xl max-h-[88dvh] flex flex-col rounded-t-xl sm:rounded-[8px] bg-[#FDFEFF] dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#111827] shadow-2xl overflow-hidden text-[#131924] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#F4F6F9] dark:bg-slate-800/80 border-b border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-[4px] bg-[#111827] dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                구성 모델 · 스펙 · 개별 금액 ({safeItems.length}품목)
              </div>
              <div className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                제품 이미지 · 핵심 스펙 · 기준 행사가 상세 내역
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleAllSpecs}
              className="px-2 py-1 rounded-[4px] bg-white dark:bg-slate-700 border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-bold text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
            >
              {expandAllSpecs ? '스펙 전체접기' : '스펙 전체보기'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="팝업 닫기"
              className="p-1.5 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-700/80 overflow-y-auto overscroll-contain flex-1 min-h-0">
          {safeItems.map((it: any, idx: number) => {
            const qty = Math.max(1, Number(it?.quantity) || 1);
            const unitPrice = Number(it?.unitPrice) || 0;
            const lineTotal = unitPrice * qty;
            const rawValidModel = getValidDisplayModelName(
              it?.modelName,
              it?.unitPrice
            );
            const validModel = rawValidModel ? fmtModel(rawValidModel) : '';
            const catTitle = fmtCat(it?.category) || `가전품목 ${idx + 1}`;
            const visualKind = inferApplianceVisualKind(
              it?.modelName,
              it?.category,
              normalizeProductVisualKind(it?.visualKind)
            );
            const customSpecs = sanitizeProductSpecList(it?.keySpecs);
            const specsList =
              customSpecs.length > 0
                ? customSpecs
                : inferProductSpecsFromModelAndCategory(
                    it?.modelName,
                    it?.category,
                    visualKind
                  );
            const isSpecOpen = expandedSpecsMap[idx] ?? expandAllSpecs;
            const unitOnlinePrice = Math.max(
              0,
              Math.round(Number(it?.onlineLowestPrice) || 0)
            );
            const lineOnlineTotal = unitOnlinePrice * qty;

            return (
              <div
                key={it?.id || idx}
                className="px-4 py-3 bg-[#FDFEFF] dark:bg-[#131C2E] space-y-2"
              >
                <div className="flex items-start gap-3">
                  <ProductItemVisualBox
                    imageUrl={it?.imageUrl}
                    visualKind={visualKind}
                    alt={catTitle}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F4F6F9] dark:bg-slate-800 text-[10.5px] font-bold text-[#475569] dark:text-slate-300 font-mono tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-[#131924] dark:text-white break-keep">
                        {catTitle}
                      </span>
                      {qty > 1 && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F4F6F9] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[#131924] dark:text-slate-200 text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap">
                          ×{qty}개
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="text-[11px] sm:text-xs font-mono font-semibold text-[#475569] dark:text-slate-300 break-all">
                        {validModel ? (
                          <span className="inline-block max-w-full break-all px-2 py-0.5 rounded-[3px] bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                            {validModel}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8] dark:text-slate-500 font-sans">
                            모델명 별도 안내
                          </span>
                        )}
                      </div>

                      {specsList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleItemSpec(idx)}
                          className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[4px] border text-[10.5px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                            isSpecOpen
                              ? 'bg-[#131924] dark:bg-slate-700 text-white border-[#131924] dark:border-slate-600'
                              : 'bg-[#F4F6F9] dark:bg-slate-800 text-[#334155] dark:text-slate-200 border-[#CBD5E1] dark:border-slate-600 hover:bg-[#E2E8F0]'
                          }`}
                        >
                          <Sparkles className="w-2.5 h-2.5 shrink-0" />
                          <span>핵심 스펙</span>
                          {isSpecOpen ? (
                            <ChevronUp className="w-3 h-3 shrink-0" />
                          ) : (
                            <ChevronDown className="w-3 h-3 shrink-0" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="text-[10px] font-sans font-semibold text-[#64748B] dark:text-slate-400">
                      기준 행사가
                    </div>
                    <div className="text-sm sm:text-base font-extrabold text-[#131924] dark:text-white whitespace-nowrap">
                      {lineTotal.toLocaleString()}원
                    </div>
                    {qty > 1 && (
                      <div className="text-[10.5px] font-medium text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                        단가 {unitPrice.toLocaleString()}원
                      </div>
                    )}
                    {showOnlinePriceComparison && lineOnlineTotal > 0 && (
                      <div className="mt-0.5 text-[10.5px] font-semibold text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                        온라인 최저 {lineOnlineTotal.toLocaleString()}원
                      </div>
                    )}
                  </div>
                </div>

                {isSpecOpen && specsList.length > 0 && (
                  <div className="ml-0 sm:ml-[68px] px-2.5 py-2 rounded-[5px] bg-[#F4F6F9] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 flex flex-wrap items-center gap-1.5">
                    {specsList.map((sp, spIdx) => (
                      <span
                        key={spIdx}
                        className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-bold text-[#1E293B] dark:text-slate-200 break-keep"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-4 py-3 bg-[#F4F6F9] dark:bg-slate-800/90 border-t border-[#E2E8F0] dark:border-slate-700 space-y-2.5 shrink-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold text-[#334155] dark:text-slate-300">
              제품 기준가 합계 ({safeItems.length}품목)
            </span>
            <span className="text-base sm:text-lg font-extrabold text-[#131924] dark:text-white font-mono tabular-nums whitespace-nowrap">
              {totalSum.toLocaleString()}원
            </span>
          </div>

          <OnlineBundleComparisonSummaryBox
            items={safeItems}
            finalNetTotal={resolvedFinalNet}
            enabled={showOnlinePriceComparison}
          />

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full min-h-[40px] py-2 px-4 rounded-[4px] bg-[#131924] dark:bg-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );

  const modalNode = open
    ? typeof document !== 'undefined'
      ? createPortal(modalContent, document.body)
      : modalContent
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
  finalNetTotal?: number;
  showOnlinePriceComparison?: boolean;
  isMixedPeriod?: boolean;
  fallbackCare?: string;
  fmtCat?: (raw?: string | null) => string;
  fmtModel?: (raw?: string | null) => string;
  stepBadge?: string;
  compact?: boolean;
  defaultOpenForTest?: boolean;
}

export const ProposalSubscriptionItemsPopupCard: React.FC<
  ProposalSubscriptionItemsPopupCardProps
> = ({
  items,
  fallbackPeriod,
  periodLabel,
  totalPrincipal,
  rawTotalBaseMonthly,
  finalNetTotal,
  showOnlinePriceComparison = false,
  isMixedPeriod = false,
  fallbackCare,
  fmtCat = (v) => (v || '').trim(),
  fmtModel = (v) => (v || '').trim(),
  stepBadge,
  compact = false,
  defaultOpenForTest = false,
}) => {
  const [open, setOpen] = useState(defaultOpenForTest);
  const [expandedSpecsMap, setExpandedSpecsMap] = useState<Record<number, boolean>>(
    {}
  );
  const [expandAllSpecs, setExpandAllSpecs] = useState(false);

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

  const toggleItemSpec = (idx: number) => {
    setExpandedSpecsMap((prev) => ({
      ...prev,
      [idx]: !(prev[idx] ?? expandAllSpecs),
    }));
  };

  const handleToggleAllSpecs = () => {
    const next = !expandAllSpecs;
    setExpandAllSpecs(next);
    setExpandedSpecsMap({});
  };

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

  const resolvedFinalNet =
    typeof finalNetTotal === 'number' && !Number.isNaN(finalNetTotal)
      ? finalNetTotal
      : totalPrincipal;

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-[95] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="구독 구성 모델 및 개별 요금"
    >
      <div
        className="modal-kb-safe w-full sm:max-w-xl max-h-[88dvh] flex flex-col rounded-t-xl sm:rounded-[8px] bg-[#FDFEFF] dark:bg-[#131C2E] border border-[#CBD5E1] dark:border-slate-700 border-t-4 border-t-[#111827] shadow-2xl overflow-hidden text-[#131924] dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#F4F6F9] dark:bg-slate-800/80 border-b border-[#E2E8F0] dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-[4px] bg-[#111827] dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                구독 모델 · 스펙 · 원 구독료 ({safeItems.length}품목)
              </div>
              <div className="text-[11px] font-medium text-[#475569] dark:text-slate-300">
                {periodLabel} · 5년 무상 A/S 기본 포함
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleAllSpecs}
              className="px-2 py-1 rounded-[4px] bg-white dark:bg-slate-700 border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-bold text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
            >
              {expandAllSpecs ? '스펙 전체접기' : '스펙 전체보기'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="팝업 닫기"
              className="p-1.5 rounded-[4px] hover:bg-black/5 dark:hover:bg-white/10 text-[#4B5563] dark:text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-700/80 overflow-y-auto overscroll-contain flex-1 min-h-0">
          {safeItems.map((it: any, idx: number) => {
            const itemPeriod = normalizeSubscriptionPeriod(
              it?.period,
              fallbackPeriod
            );
            const monthlyFee = getSubscriptionItemMonthlyFee(it, fallbackPeriod);
            const itemPrincipal = getSubscriptionItemPrincipal(it, fallbackPeriod);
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

            const visualKind = inferApplianceVisualKind(
              it?.modelName,
              it?.category,
              normalizeProductVisualKind(it?.visualKind)
            );
            const customSpecs = sanitizeProductSpecList(it?.keySpecs);
            const specsList =
              customSpecs.length > 0
                ? customSpecs
                : inferProductSpecsFromModelAndCategory(
                    it?.modelName,
                    it?.category,
                    visualKind
                  );
            const isSpecOpen = expandedSpecsMap[idx] ?? expandAllSpecs;
            const unitOnlinePrice = Math.max(
              0,
              Math.round(Number(it?.onlineLowestPrice) || 0)
            );

            return (
              <div
                key={it?.id || idx}
                className="px-4 py-3 bg-[#FDFEFF] dark:bg-[#131C2E] space-y-2"
              >
                <div className="flex items-start gap-3">
                  <ProductItemVisualBox
                    imageUrl={it?.imageUrl}
                    visualKind={visualKind}
                    alt={displayTitle}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded-[3px] bg-[#F4F6F9] dark:bg-slate-800 text-[10.5px] font-bold text-[#475569] dark:text-slate-300 font-mono tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-[#131924] dark:text-white break-keep">
                        {displayTitle}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-[3px] text-[10.5px] font-bold font-mono tabular-nums whitespace-nowrap bg-[#F4F6F9] dark:bg-slate-800 text-[#334155] dark:text-slate-200 border border-[#CBD5E1] dark:border-slate-700">
                        {itemPeriod}개월
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="text-[11px] sm:text-xs font-mono font-semibold text-[#475569] dark:text-slate-300 break-all">
                        {validModel ? (
                          <span className="inline-block max-w-full break-all px-2 py-0.5 rounded-[3px] bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                            {validModel}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8] dark:text-slate-500 font-sans">
                            모델명 별도 안내
                          </span>
                        )}
                      </div>

                      {specsList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleItemSpec(idx)}
                          className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[4px] border text-[10.5px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                            isSpecOpen
                              ? 'bg-[#131924] dark:bg-slate-700 text-white border-[#131924] dark:border-slate-600'
                              : 'bg-[#F4F6F9] dark:bg-slate-800 text-[#334155] dark:text-slate-200 border-[#CBD5E1] dark:border-slate-600 hover:bg-[#E2E8F0]'
                          }`}
                        >
                          <Sparkles className="w-2.5 h-2.5 shrink-0" />
                          <span>핵심 스펙</span>
                          {isSpecOpen ? (
                            <ChevronUp className="w-3 h-3 shrink-0" />
                          ) : (
                            <ChevronDown className="w-3 h-3 shrink-0" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="text-[11px] font-medium text-[#64748B] dark:text-slate-400 break-keep">
                      5년 무상 A/S · {cleanCare}
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="text-sm sm:text-base font-extrabold text-[#131924] dark:text-white whitespace-nowrap">
                      월{'\u00A0'}
                      {monthlyFee.toLocaleString()}원
                    </div>
                    <div className="text-[10.5px] font-medium text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                      기준 원금 {itemPrincipal.toLocaleString()}원
                    </div>
                    {showOnlinePriceComparison && unitOnlinePrice > 0 && (
                      <div className="mt-0.5 text-[10.5px] font-semibold text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                        온라인 최저 {unitOnlinePrice.toLocaleString()}원
                      </div>
                    )}
                  </div>
                </div>

                {isSpecOpen && specsList.length > 0 && (
                  <div className="ml-0 sm:ml-[68px] px-2.5 py-2 rounded-[5px] bg-[#F4F6F9] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 flex flex-wrap items-center gap-1.5">
                    {specsList.map((sp, spIdx) => (
                      <span
                        key={spIdx}
                        className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-bold text-[#1E293B] dark:text-slate-200 break-keep"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-4 py-3 bg-[#F4F6F9] dark:bg-slate-800/90 border-t border-[#E2E8F0] dark:border-slate-700 space-y-2.5 shrink-0">
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-[#475569] dark:text-slate-300">
                {isMixedPeriod ? '1구간 기본 원 구독료 합계' : '기본 원 구독료 합계'}
              </span>
              <span className="font-extrabold text-[#131924] dark:text-white font-mono tabular-nums whitespace-nowrap">
                월{'\u00A0'}
                {rawTotalBaseMonthly.toLocaleString()}원
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold text-[#334155] dark:text-slate-300">
                약정 기준 원금 합계 ({safeItems.length}품목)
              </span>
              <span className="text-base sm:text-lg font-extrabold text-[#131924] dark:text-white font-mono tabular-nums whitespace-nowrap">
                {totalPrincipal.toLocaleString()}원
              </span>
            </div>
          </div>

          <OnlineBundleComparisonSummaryBox
            items={safeItems}
            finalNetTotal={resolvedFinalNet}
            enabled={showOnlinePriceComparison}
            isSubscription
            periodLabel={periodLabel}
          />

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full min-h-[40px] py-2 px-4 rounded-[4px] bg-[#131924] dark:bg-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );

  const modalNode = open
    ? typeof document !== 'undefined'
      ? createPortal(modalContent, document.body)
      : modalContent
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
                원 구독료 월{'\u00A0'}
                {rawTotalBaseMonthly.toLocaleString()}원 · {periodLabel}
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
              원 구독료 합계 월{'\u00A0'}
              {rawTotalBaseMonthly.toLocaleString()}원 · {periodLabel} · 5년 무상 A/S 포함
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
