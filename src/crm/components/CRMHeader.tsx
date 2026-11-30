import React from 'react';
import {
  BellRing,
  Camera,
  Plus,
  RefreshCw,
  Truck,
} from 'lucide-react';

interface CRMHeaderProps {
  totalCount: number;
  urgentCount: number;
  todayTomorrowDeliveryCount: number;
  unconfirmedLogisticsCount: number;
  unpaidGiftCount: number;
  pastDueDeliveryCount?: number;
  onOpenPastDueModal?: () => void;
  grossSalesTotal: number;
  netDeliverySalesTotal: number;
  pipelineSalesTotal: number;
  isLoading: boolean;
  onRefresh: () => void;
  onOpenSlipUploadModal: () => void;
  onOpenNewModal: () => void;
  onOpenSettings: () => void;
  onOpenBriefing: () => void;
  onQuickFilter: (tab: any) => void;
  onFocusSettlement?: () => void;
  onBackToHome: () => void;
  backLabel?: string;
}

export const CRMHeader: React.FC<CRMHeaderProps> = ({
  totalCount,
  urgentCount,
  pastDueDeliveryCount = 0,
  onOpenPastDueModal,
  isLoading,
  onRefresh,
  onOpenSlipUploadModal,
  onOpenNewModal,
  onOpenBriefing,
  backLabel,
}) => {
  return (
    <div
      data-back-label={backLabel || '홈'}
      className="bg-white dark:bg-[#131C2E] border-b border-[#E5E8EB] dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          {/* 좌측: 타이틀 + 활성 고객수 */}
          <div className="flex items-center gap-1.5 min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-[#191F28] dark:text-slate-50 tracking-tight whitespace-nowrap shrink-0">
              고객관리
            </h1>
            <span className="px-1.5 py-0.5 rounded-md bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 text-[11px] font-extrabold font-mono tabular-nums shrink-0">
              {totalCount}명
            </span>
          </div>

          {/* 우측: 배송확인 + 브리핑 + 동기화 + [전표등록] + [수기] (중복 톱니바퀴 설정 아이콘 제거) */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0 ml-auto">
            {pastDueDeliveryCount > 0 && onOpenPastDueModal && (
              <button
                type="button"
                onClick={onOpenPastDueModal}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-blue-100 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 transition cursor-pointer shrink-0 whitespace-nowrap"
                title="배송일 경과 고객 배송완료 확인"
              >
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">배송확인</span>
                <span className="font-mono tabular-nums">{pastDueDeliveryCount}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenBriefing}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold border transition cursor-pointer shrink-0 whitespace-nowrap ${
                urgentCount > 0
                  ? 'bg-[#FFF1F2] dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-[#E60012] dark:text-rose-300 border-[#FECDD3] dark:border-rose-500/35'
                  : 'bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-200 border-[#E5E8EB] dark:border-slate-700'
              }`}
              title="출근 모닝 브리핑 & 오늘의 할 일 열기"
            >
              <BellRing className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">브리핑</span>
              {urgentCount > 0 && (
                <span className="px-1.5 rounded-full bg-[#E60012] text-white text-[10.5px] font-extrabold font-mono tabular-nums">
                  {urgentCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="p-1.5 sm:px-2.5 sm:py-1.5 inline-flex items-center gap-1 rounded-xl border border-[#E5E8EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-200 text-xs font-extrabold transition disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap"
              title="클라우드 고객 목록 동기화 새로고침"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${
                  isLoading ? 'animate-spin text-[#1B64DA] dark:text-blue-400' : ''
                }`}
              />
              <span className="hidden xl:inline">동기화</span>
            </button>

            <button
              type="button"
              id="crm-open-slip-upload-btn"
              onClick={onOpenSlipUploadModal}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-extrabold bg-[#1B64DA] hover:bg-[#1552B5] text-white shadow-2xs transition cursor-pointer shrink-0 whitespace-nowrap"
              title="HISIS 판매접수등록 전표 사진 여러 장 자동 등록"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">전표 사진 등록</span>
              <span className="sm:hidden">전표등록</span>
            </button>

            <button
              type="button"
              id="crm-open-manual-new-btn"
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11.5px] sm:text-xs font-extrabold bg-[#191F28] dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-[#191F28] dark:border-slate-700 shadow-2xs transition cursor-pointer shrink-0 whitespace-nowrap"
              title="수기 상담/계약 고객 등록"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">수기 등록</span>
              <span className="sm:hidden">수기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
