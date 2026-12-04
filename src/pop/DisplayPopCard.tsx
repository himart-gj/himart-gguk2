import React, { useEffect, useRef, useState } from 'react';
import { Printer, FileText, Pencil, Trash2, CheckSquare, Square } from 'lucide-react';
import { DisplayPopItem, DisplayPopPaperSize } from './displayTypes';

// 기준 캔버스: ISO A-시리즈 1 : 1.4142 비율 (A5 148.5mm × 210mm @ 96DPI 기준)
export const DISPLAY_BASE_W_PX = 561.26; // 148.5mm
export const DISPLAY_BASE_H_PX = 793.7; // 210.0mm

// A4 세로 단독 인쇄 배율 (148.5 -> 210mm = 1.4141배)
export const DISPLAY_A4_PRINT_SCALE = 1.4141;
// A3 세로 단독 인쇄 배율 (안전 높이 내 1.90배)
export const DISPLAY_A3_PRINT_SCALE = 1.9;

export interface DisplayPopCardProps {
  item: DisplayPopItem;
  paperSize: DisplayPopPaperSize;
  isPrintSheet?: boolean;
  /** 인쇄 시 적용할 고정 스케일 (A5=1, A4세로=1.4141, A3세로=1.9) */
  printScaleOverride?: number;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  onEdit?: (item: DisplayPopItem) => void;
  onDelete?: (id: string) => void;
  onQuickPrint?: (item: DisplayPopItem) => void;
  onQuickDownloadPdf?: (item: DisplayPopItem) => void;
}

function formatWon(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '0';
  return new Intl.NumberFormat('ko-KR').format(Math.round(num));
}

function getHeroPriceFontPx(formattedSalePrice: string): number {
  const len = formattedSalePrice.length;
  if (len <= 7) return 80; // 예: 990,000
  if (len <= 9) return 68; // 예: 2,390,000
  if (len <= 10) return 58; // 예: 12,390,000
  return 48;
}

function getModelDisplayFontPx(modelName: string): number {
  const len = (modelName || '').trim().length;
  if (len <= 12) return 30;
  if (len <= 16) return 25;
  if (len <= 20) return 21;
  if (len <= 25) return 17.5;
  return 15;
}

export const DisplayPopCard: React.FC<DisplayPopCardProps> = ({
  item,
  paperSize,
  isPrintSheet = false,
  printScaleOverride,
  isSelected = false,
  onToggleSelect,
  onEdit,
  onDelete,
  onQuickPrint,
  onQuickDownloadPdf,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState<number>(1);

  useEffect(() => {
    if (isPrintSheet) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const availableW = entry.contentRect.width;
        if (availableW <= 0) continue;
        if (availableW < DISPLAY_BASE_W_PX) {
          setPreviewScale(availableW / DISPLAY_BASE_W_PX);
        } else if (paperSize === 'a3-portrait' || paperSize === 'a4-portrait') {
          setPreviewScale(Math.min(1.04, availableW / DISPLAY_BASE_W_PX));
        } else {
          setPreviewScale(1);
        }
      }
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, [isPrintSheet, paperSize]);

  const effectiveScale = isPrintSheet ? printScaleOverride ?? 1 : previewScale;
  const stageWidthPx = DISPLAY_BASE_W_PX * effectiveScale;
  const stageHeightPx = DISPLAY_BASE_H_PX * effectiveScale;

  const listP = Math.max(0, Number(item.listPrice) || 0);
  const saleP = Math.max(0, Number(item.salePrice) || 0);
  const finalP = Math.max(0, Number(item.finalBenefitPrice) || 0);

  const diffAmount = listP > saleP && saleP > 0 ? listP - saleP : 0;
  const discountRate =
    diffAmount > 0 && listP > 0
      ? Math.min(95, Math.max(1, Math.round((diffAmount / listP) * 100)))
      : 0;

  const saleStr = formatWon(saleP);
  const listStr = formatWon(listP);
  const diffStr = formatWon(diffAmount);
  const finalStr = formatWon(finalP);

  const pricePx = getHeroPriceFontPx(saleStr);
  const modelPx = getModelDisplayFontPx(item.modelName);

  const showToolbar =
    !isPrintSheet &&
    Boolean(onEdit || onDelete || onQuickPrint || onQuickDownloadPdf || onToggleSelect);

  return (
    <div
      ref={containerRef}
      className={
        isPrintSheet
          ? 'w-full h-full flex items-center justify-center'
          : 'w-full flex flex-col items-center print:w-full print:h-full'
      }
    >
      {/* 화면용 개별 카드 액션 바 */}
      {showToolbar && (
        <div
          className={`no-print print:hidden mb-2 rounded-xl px-2.5 py-1.5 border flex items-center justify-between gap-1.5 flex-wrap transition-all ${
            isSelected
              ? 'bg-rose-50 border-rose-400'
              : 'bg-white border-slate-200 shadow-2xs'
          }`}
          style={{ width: `${stageWidthPx}px`, maxWidth: '100%' }}
        >
          <div className="flex items-center gap-1">
            {onToggleSelect && (
              <button
                type="button"
                onClick={() => onToggleSelect(item.id)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-rose-600 text-white border-rose-700'
                    : 'bg-slate-50 hover:bg-rose-50 text-slate-700 border-slate-200'
                }`}
              >
                {isSelected ? (
                  <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Square className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                )}
                <span>{isSelected ? '선택됨' : '선택'}</span>
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3 shrink-0" />
                <span>수정</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3 h-3 shrink-0" />
                <span>삭제</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 ml-auto">
            {onQuickPrint && (
              <button
                type="button"
                onClick={() => onQuickPrint(item)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3 h-3 shrink-0" />
                <span>단독 인쇄</span>
              </button>
            )}
            {onQuickDownloadPdf && (
              <button
                type="button"
                onClick={() => onQuickDownloadPdf(item)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E60012] hover:bg-[#C8000F] text-white text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3 h-3 shrink-0" />
                <span>단독 PDF</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 고정 종횡비 스테이지 (A5 / A4세로 / A3세로 모두 1:1.4142 비율) */}
      <div
        className="relative shrink-0"
        style={{ width: `${stageWidthPx}px`, height: `${stageHeightPx}px` }}
      >
        <div
          className={
            isPrintSheet
              ? 'pop-card-print w-[148.5mm] h-[210mm] border-[7px] border-slate-900 bg-white p-[22px] flex flex-col justify-between gap-[12px] box-border shrink-0 origin-top-left absolute top-0 left-0 m-0 select-none overflow-hidden text-slate-900'
              : `pop-card-print w-[148.5mm] h-[210mm] border-[7px] ${
                  isSelected
                    ? 'border-rose-600 ring-4 ring-rose-400/35'
                    : 'border-slate-900'
                } bg-white p-[22px] flex flex-col justify-between gap-[12px] shadow-xl box-border shrink-0 origin-top-left absolute top-0 left-0 select-none overflow-hidden text-slate-900`
          }
          style={
            effectiveScale === 1
              ? undefined
              : { transform: `scale(${effectiveScale})` }
          }
        >
          {/* [Zone 1] 상단 헤더 바 & 타이틀 (시안 A) */}
          <div>
            <div className="bg-slate-900 text-white rounded-xl px-3.5 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="bg-[#FFE600] text-slate-950 text-[11px] px-2.5 py-0.5 rounded-md font-black tracking-tight whitespace-nowrap shrink-0">
                  DISPLAY SPECIAL
                </span>
                <span className="text-[13px] font-extrabold tracking-tight text-white whitespace-nowrap truncate">
                  매장 진열상품 특별 기획전
                </span>
              </div>
              <span className="border border-white/40 bg-white/10 text-white text-[11.5px] px-2.5 py-0.5 rounded-full font-black whitespace-nowrap shrink-0">
                {item.badgeText || '전시 1대 한정'}
              </span>
            </div>

            <div className="text-center mt-3.5">
              <h2 className="text-[33px] font-black text-slate-900 tracking-tight leading-none whitespace-nowrap">
                매장 전시상품 <span className="text-[#E60012]">파격 특가</span>
              </h2>
              <p className="text-[12.5px] font-bold text-slate-500 mt-1.5 whitespace-nowrap">
                새상품과 동일한 정품 보증 혜택을 합리적인 전시 할인가로 만나보세요
              </p>
            </div>
          </div>

          {/* [Zone 2] 모델명 & 스펙 박스 + 2대 안심칩 (무상 A/S 동일 · 빠른배송 가능) */}
          <div>
            <div className="rounded-2xl border-2 border-slate-800 bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="inline-flex items-center gap-1.5 min-w-0">
                  {item.brand && (
                    <span className="bg-slate-900 text-white text-[11.5px] px-2.5 py-0.5 rounded-md font-black whitespace-nowrap shrink-0">
                      {item.brand}
                    </span>
                  )}
                  <span className="text-[14.5px] font-extrabold text-slate-700 truncate">
                    {item.category || '매장 전시 가전'}
                  </span>
                </div>
                <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider shrink-0">
                  MODEL
                </span>
              </div>

              <div className="bg-white rounded-xl border border-slate-300 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-extrabold text-slate-400 shrink-0">
                  모델명
                </span>
                <span
                  className="font-black text-slate-950 tracking-tight text-right break-all leading-tight"
                  style={{ fontSize: `${modelPx}px` }}
                >
                  {item.modelName || '모델명 미입력'}
                </span>
              </div>

              {item.specLine && item.specLine.trim() && (
                <div className="mt-2 text-[12px] font-bold text-slate-600 text-center truncate">
                  {item.specLine}
                </div>
              )}
            </div>

            {item.showTrustPills && (
              <div className="grid grid-cols-2 gap-2 mt-2.5">
                <div className="rounded-xl bg-[#F1F5F9] border border-slate-300/90 py-2 px-2.5 text-center">
                  <div className="text-[12.5px] font-black text-slate-800 tracking-tight whitespace-nowrap">
                    ✓ 정품 무상 A/S 동일
                  </div>
                </div>
                <div className="rounded-xl bg-[#FFF1F2] border border-rose-200 py-2 px-2.5 text-center">
                  <div className="text-[12.5px] font-black text-[#E60012] tracking-tight whitespace-nowrap">
                    ✓ 빠른배송 가능
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* [Zone 3] 시그니처 레드 티켓 히어로 가격 스테이지 */}
          <div
            className="flex-1 flex flex-col justify-between rounded-2xl border-[2.5px] border-rose-900/30 text-white p-5 relative overflow-hidden"
            style={{
              background:
                'repeating-linear-gradient(-45deg, rgba(255,255,255,0.045) 0px, rgba(255,255,255,0.045) 2px, transparent 2px, transparent 9px), linear-gradient(145deg, #EE0028 0%, #C8001D 62%, #9E0015 100%)',
            }}
          >
            {/* 상단: 정상가 & 즉시 할인율 스탬프 */}
            <div className="flex items-start justify-between gap-2 border-b border-white/20 pb-3 min-h-[60px]">
              <div>
                <div className="text-[12px] font-extrabold text-white/80">
                  {listP > 0 ? '정상가 (출고가 기준)' : '한정 수량 특별 기획'}
                </div>
                {listP > 0 ? (
                  <div className="text-[23px] font-extrabold text-white/70 line-through tabular-nums tracking-tight leading-tight">
                    {listStr}원
                  </div>
                ) : (
                  <div className="text-[16px] font-black text-[#FFE600] leading-tight mt-0.5">
                    진열 현품 특별 우대가
                  </div>
                )}
              </div>

              {discountRate > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-[11.5px] font-extrabold text-[#FFE600]">
                      즉시 할인 금액
                    </div>
                    <div className="text-[17px] font-black text-white tabular-nums tracking-tight">
                      -{diffStr}원
                    </div>
                  </div>
                  <div className="bg-[#FFE600] text-slate-950 rounded-xl px-3 py-1.5 text-center shadow-md">
                    <span className="text-[27px] font-black tabular-nums tracking-tight leading-none">
                      {discountRate}%
                    </span>
                    <span className="block text-[9.5px] font-black tracking-wider">
                      할인
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 중앙: 전시 상품 특별 할인가 빅타이포 */}
            <div className="my-auto text-right py-3">
              <div className="text-[16px] mb-2 font-black text-[#FFE600] tracking-tight">
                전시 상품 특별 할인가
              </div>
              <div
                className="flex items-baseline justify-end text-white whitespace-nowrap tabular-nums"
                style={{ textShadow: '0 6px 18px rgba(0,0,0,0.32)' }}
              >
                <span
                  className="inline-block font-black leading-[0.86] tracking-[-0.045em]"
                  style={{
                    fontSize: `${pricePx}px`,
                    transform: 'scaleY(1.12)',
                    transformOrigin: 'center 78%',
                  }}
                >
                  {saleStr}
                </span>
                <span className="text-[29px] font-black ml-1.5">원</span>
              </div>
            </div>

            {/* 하단: 선택형 추가 체감 혜택 줄 */}
            {item.showExtraBenefit && finalP > 0 && (
              <div className="rounded-xl bg-slate-950/85 border border-[#FFE600] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-extrabold text-slate-200 truncate">
                  {item.extraBenefitLabel || '제휴카드 캐시백(전월 실적 조건 충족 시)'}
                </span>
                <div className="flex items-baseline gap-1 shrink-0 tabular-nums">
                  <span className="text-[11.5px] font-extrabold text-amber-300">
                    최종
                  </span>
                  <span className="text-[19.5px] font-black text-[#FFE600]">
                    {finalStr}원
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* [Zone 4] 하단 안내 문구 및 지점명 */}
          <div className="pt-1 border-t border-slate-200 flex items-center justify-between gap-2">
            <div className="text-[9.8px] font-bold text-slate-400 leading-tight">
              ※ 매장 진열 상품 특성상 미세 스크래치가 있을 수 있으며 한정 수량 소진 시 종료됩니다.
            </div>
            {item.showStoreFooter && (
              <div className="text-[11px] px-2.5 py-1 rounded-md bg-slate-900 text-white font-black tracking-tight whitespace-nowrap shrink-0">
                롯데하이마트 경기광주점
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DisplayPopCard;
