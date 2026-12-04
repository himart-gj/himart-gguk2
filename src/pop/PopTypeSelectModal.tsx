import React, { useEffect } from 'react';
import { ChevronRight, Printer, RefreshCw, Tag } from 'lucide-react';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import {
  getStoredPopPrinterKind,
  PopPrinterKind,
  setStoredPopPrinterKind,
} from './popModeSelector';

export interface PopTypeSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectKind: (kind: PopPrinterKind) => void;
}

export const PopTypeSelectModal: React.FC<PopTypeSelectModalProps> = ({
  isOpen,
  onClose,
  onSelectKind,
}) => {
  const currentKind = getStoredPopPrinterKind();

  useEffect(() => {
    if (!isOpen) return;
    try {
      window.history.pushState({ appGuard: true, tag: 'pop-type-select' }, '');
    } catch {
      // ignore
    }
    const myBackHandler = (): boolean => {
      onClose();
      return true;
    };
    const prevHandler = (window as any).__modalInternalBackHandler;
    (window as any).__modalInternalBackHandler = myBackHandler;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if ((window as any).__modalInternalBackHandler === myBackHandler) {
        (window as any).__modalInternalBackHandler = prevHandler;
      }
    };
  }, [isOpen, onClose]);

  const handleChoose = (kind: PopPrinterKind) => {
    setStoredPopPrinterKind(kind);
    onSelectKind(kind);
    onClose();
  };

  return (
    <FlagshipModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="POP 출력 선택"
      subtitle="출력하실 매장 POP 종류를 선택해 주세요."
      icon={<Printer className="w-5 h-5 text-[#E60012]" />}
      maxWidthClass="max-w-lg"
      zIndexClass="z-50 no-print"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* 1. 구독 POP */}
        <button
          type="button"
          onClick={() => handleChoose('subscription')}
          className={`group rounded-2xl border-2 p-4 text-left flex flex-col justify-between gap-3 transition-all cursor-pointer schedule-tactile ${
            currentKind === 'subscription'
              ? 'border-[#1B64DA] bg-[#EFF6FF]/60 dark:bg-blue-500/15'
              : 'border-[#E5E8EB] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#1B64DA]'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-xl bg-[#1B64DA] text-white flex items-center justify-center shadow-xs">
                <RefreshCw className="w-5 h-5" />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 text-[11px] font-extrabold">
                가전구독 · 프리드
              </span>
            </div>

            <div>
              <div className="text-base font-black text-[#191F28] dark:text-white">
                구독 POP
              </div>
              <p className="text-xs font-medium text-[#4E5968] dark:text-slate-400 mt-1 leading-relaxed break-keep">
                견적 사진 AI 스캔 · 엑셀 일괄 등록 · 하단 미니(4분할) / 기본 쇼카드 / A3 포스터
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between text-xs font-extrabold text-[#1B64DA] dark:text-blue-300">
            <span>구독 POP 열기</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>

        {/* 2. 전시 POP */}
        <button
          type="button"
          onClick={() => handleChoose('display')}
          className={`group rounded-2xl border-2 p-4 text-left flex flex-col justify-between gap-3 transition-all cursor-pointer schedule-tactile ${
            currentKind === 'display'
              ? 'border-[#E60012] bg-[#FFF1F2]/60 dark:bg-rose-500/15'
              : 'border-[#E5E8EB] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#E60012]'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-xl bg-[#E60012] text-white flex items-center justify-center shadow-xs">
                <Tag className="w-5 h-5" />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[11px] font-extrabold">
                진열 특가 가격표
              </span>
            </div>

            <div>
              <div className="text-base font-black text-[#191F28] dark:text-white">
                전시 POP
              </div>
              <p className="text-xs font-medium text-[#4E5968] dark:text-slate-400 mt-1 leading-relaxed break-keep">
                모델명·금액 직접 입력 · 엑셀/파일 검색 · A3 세로형 / A4 세로 / A4 2분할 인쇄뷰
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between text-xs font-extrabold text-[#E60012] dark:text-rose-300">
            <span>전시 POP 열기</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>
      </div>
    </FlagshipModalShell>
  );
};

export default PopTypeSelectModal;
