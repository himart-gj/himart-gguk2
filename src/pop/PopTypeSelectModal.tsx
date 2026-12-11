import React, { useEffect } from 'react';
import { ChevronRight, Palette, Printer, RefreshCw } from 'lucide-react';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import {
  getStoredPopPrinterKind,
  OPEN_POP_TYPE_SELECT_MODAL_EVENT,
  PopPrinterKind,
  requestOpenStorePopHub,
  setStoredPopPrinterKind,
} from './popModeSelector';

export interface PopTypeSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenModal?: () => void;
  onSelectKind?: (kind: PopPrinterKind) => void;
  onSelectPopKind?: (kind: PopPrinterKind) => void;
}

export const PopTypeSelectModal: React.FC<PopTypeSelectModalProps> = ({
  isOpen,
  onClose,
  onOpenModal,
  onSelectKind,
  onSelectPopKind,
}) => {
  const currentKind = getStoredPopPrinterKind();

  useEffect(() => {
    if (!onOpenModal) return;
    const handler = () => onOpenModal();
    window.addEventListener(OPEN_POP_TYPE_SELECT_MODAL_EVENT, handler);
    return () => window.removeEventListener(OPEN_POP_TYPE_SELECT_MODAL_EVENT, handler);
  }, [onOpenModal]);

  const handleChoose = (kind: PopPrinterKind) => {
    if (kind === 'store') {
      requestOpenStorePopHub();
    }
    setStoredPopPrinterKind(kind);
    onSelectKind?.(kind);
    onSelectPopKind?.(kind);
    onClose();
  };

  return (
    <FlagshipModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="POP 출력 선택"
      subtitle="용도에 맞는 POP 스튜디오를 선택해 주세요."
      icon={<Printer className="w-5 h-5 text-[#E60012]" />}
      maxWidthClass="max-w-xl"
      zIndexClass="z-50 no-print"
    >
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* 1. 기존 구독 POP (100% 원형 보존) */}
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
                단품 구독 · 프리드
              </span>
            </div>

            <div>
              <div className="text-base font-black text-[#191F28] dark:text-white">
                구독 POP
              </div>
              <p className="text-xs font-medium text-[#4E5968] dark:text-slate-400 mt-1 leading-relaxed break-keep">
                가격표 촬영 AI 스캔 · 4만원(플러스72) 기준 월 구독료 · 제휴카드 혜택 자동 계산 인쇄
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between text-xs font-extrabold text-[#1B64DA] dark:text-blue-300">
            <span>구독 POP 열기</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>

        {/* 2. 매장 시그니처 POP (점주도 5대 대표 메뉴 · 21종 시안 허브로 전환) */}
        <button
          type="button"
          onClick={() => handleChoose('store')}
          className={`group rounded-2xl border-2 p-4 text-left flex flex-col justify-between gap-3 transition-all cursor-pointer schedule-tactile ${
            currentKind === 'store'
              ? 'border-[#E60012] bg-[#FFF1F2]/60 dark:bg-rose-500/15'
              : 'border-[#E5E8EB] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#E60012]'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-xl bg-[#E60012] text-white flex items-center justify-center shadow-xs">
                <Palette className="w-5 h-5" />
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[11px] font-extrabold">
                5대 메뉴 · 21종 시안
              </span>
            </div>

            <div>
              <div className="text-base font-black text-[#191F28] dark:text-white">
                매장 시그니처 POP
              </div>
              <p className="text-xs font-medium text-[#4E5968] dark:text-slate-400 mt-1 leading-relaxed break-keep">
                단품·세트 쇼카드 · 가격표 도크/손글씨 · BEST 3 비교 · 엣지 컷팅 · 설치/체험 5대 점주도 스튜디오
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between text-xs font-extrabold text-[#E60012] dark:text-rose-300">
            <span>5대 대표 메뉴 선택하기</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </div>
        </button>
      </div>
    </FlagshipModalShell>
  );
};

export default PopTypeSelectModal;
