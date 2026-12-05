import React, { useEffect } from 'react';
import { Check, FileText, LayoutGrid, Maximize2, Tv, X } from 'lucide-react';
import {
  STORE_POP_FORMAT_OPTIONS,
  StorePopFormat,
} from './storePopStudioConfig';

export interface StorePopFormatModalProps {
  isOpen: boolean;
  currentFormat: StorePopFormat;
  queueCount: number;
  onSelectFormat: (fmt: StorePopFormat) => void;
  onClose: () => void;
}

export const StorePopFormatModal: React.FC<StorePopFormatModalProps> = ({
  isOpen,
  currentFormat,
  queueCount,
  onSelectFormat,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const renderIcon = (id: StorePopFormat, active: boolean) => {
    const cls = `w-5 h-5 ${active ? 'text-white' : 'text-[#191F28] dark:text-slate-200'}`;
    if (id === 'A4') return <FileText className={cls} />;
    if (id === 'A5_2UP') return <LayoutGrid className={cls} />;
    if (id === 'A3') return <Maximize2 className={cls} />;
    return <Tv className={cls} />;
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#0F172A] text-[#191F28] dark:text-slate-100 border border-[#E5E8EB] dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#F8FAFC] dark:bg-slate-900/90 border-b border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 text-[11px] font-black">
              출력 · 송출 규격 설정
            </span>
            <h2 className="text-lg font-black tracking-tight mt-1">
              인쇄 용지 및 매장 TV 화면 규격 선택
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 flex items-center justify-center text-[#4E5968] hover:text-[#191F28] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STORE_POP_FORMAT_OPTIONS.map((opt) => {
            const isSel = currentFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectFormat(opt.id);
                  onClose();
                }}
                className={`rounded-2xl border-2 p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSel
                    ? 'border-[#E60012] bg-[#FFF1F2]/65 dark:bg-rose-500/15 shadow-md'
                    : 'border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#191F28]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isSel
                        ? 'bg-[#E60012]'
                        : 'bg-[#F2F4F6] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700'
                    }`}
                  >
                    {renderIcon(opt.id, isSel)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-sm font-black text-[#191F28] dark:text-white">
                        {opt.title}
                      </span>
                      {isSel && <Check className="w-4 h-4 text-[#E60012] shrink-0" />}
                    </div>
                    <div className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-300 mt-0.5">
                      {opt.dimLabel} · {opt.sub}
                    </div>
                  </div>
                </div>

                <p className="text-xs font-semibold text-[#4E5968] dark:text-slate-400 leading-relaxed break-keep">
                  {opt.detail}
                </p>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3 bg-[#F8FAFC] dark:bg-slate-900/70 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-[#4E5968] dark:text-slate-400">
          <span>
            현재 보관함에 담긴 시안: <b className="text-[#191F28] dark:text-white">{queueCount}건</b> (일괄 인쇄 · PDF · TV 랜덤모션 MP4 지원)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white font-black cursor-pointer"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};

export default StorePopFormatModal;
