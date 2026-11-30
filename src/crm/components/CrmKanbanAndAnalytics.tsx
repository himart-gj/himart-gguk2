import React, { useEffect, useMemo, useState } from 'react';
import { CustomerItem, CustomerStatus, FilterTab } from '../types/crm';
import { formatCurrency, formatShortManwon, getDeliveryDDay } from '../utils/date';
import { resolveCustomerPerformanceProfile } from '../utils/settlementEngine';
import {
  DayScheduleCode,
  isOffDayCode,
  loadAllSchedules,
  loadSavedUserName,
  SCHEDULE_UPDATED_EVENT,
} from '../../components/ScheduleModal';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calculator,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MailOpen,
  MessageSquare,
  Phone,
  TrendingUp,
  Truck,
} from 'lucide-react';

// ============================================================================
// 1. 컴팩트 1줄 가망 파이프라인 & 단계별 빠른 필터 바
// ============================================================================
export interface CrmAnalyticsStripProps {
  customers: CustomerItem[];
  isDark: boolean;
  onSelectFilter: (tab: FilterTab) => void;
}

export const CrmAnalyticsStrip: React.FC<CrmAnalyticsStripProps> = ({
  customers,
  isDark,
  onSelectFilter,
}) => {
  const metrics = useMemo(() => {
    const closed = customers.filter(
      (c) => c.status === '계약완료' || c.status === '발송완료' || c.status === '배송완료'
    );
    const activeLeads = customers.filter(
      (c) =>
        c.status === '신규/미발송' ||
        c.status === '상담진행중' ||
        c.status === '미구매/고민중'
    );
    const pipelinePerfSum = activeLeads.reduce(
      (s, c) => s + resolveCustomerPerformanceProfile(c).performanceAmount,
      0
    );
    const totalValid = customers.filter((c) => c.status !== '취소/보류').length;
    const convRate =
      totalValid > 0 ? Math.round((closed.length / totalValid) * 100) : 0;

    return {
      activeLeadCount: activeLeads.length,
      pipelinePerfSum,
      convRate,
      byStatus: {
        newLead: customers.filter((c) => c.status === '신규/미발송').length,
        consulting: customers.filter((c) => c.status === '상담진행중').length,
        hesitating: customers.filter((c) => c.status === '미구매/고민중').length,
        contracted: closed.length,
      },
    };
  }, [customers]);

  const cardCls = isDark
    ? 'bg-[#131C2E] border-slate-800 text-slate-100'
    : 'bg-white border-[#E5E8EB] text-[#191F28]';
  const mutedCls = isDark ? 'text-slate-400' : 'text-[#4E5968]';

  return (
    <div
      className={`rounded-[20px] border px-3.5 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs ${cardCls}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 font-extrabold ${mutedCls}`}>
          <TrendingUp className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400" />
          <span>상담·고민 가망 ({metrics.activeLeadCount}명)</span>
        </span>
        <span className="font-black font-mono tabular-nums text-[#191F28] dark:text-slate-50">
          {formatShortManwon(metrics.pipelinePerfSum)}
        </span>
        <span className={`text-[11.5px] font-bold ${mutedCls}`}>
          · 성약률 <strong className="font-mono tabular-nums text-[#1B64DA] dark:text-blue-400">{metrics.convRate}%</strong>
        </span>
      </div>

      <div className="flex items-center gap-2.5 text-[11.5px] font-black font-mono tabular-nums flex-wrap">
        <button
          type="button"
          onClick={() => onSelectFilter('신규/미발송')}
          className="text-[#E60012] dark:text-rose-400 hover:underline cursor-pointer"
        >
          ● 신규 {metrics.byStatus.newLead}
        </button>
        <button
          type="button"
          onClick={() => onSelectFilter('상담진행중')}
          className="text-[#1B64DA] dark:text-blue-400 hover:underline cursor-pointer"
        >
          ● 상담 {metrics.byStatus.consulting}
        </button>
        <button
          type="button"
          onClick={() => onSelectFilter('미구매/고민중')}
          className="text-[#4E5968] dark:text-slate-300 hover:underline cursor-pointer"
        >
          ● 고민 {metrics.byStatus.hesitating}
        </button>
        <button
          type="button"
          onClick={() => onSelectFilter('계약완료')}
          className="text-[#191F28] dark:text-white hover:underline cursor-pointer"
        >
          ● 확정 {metrics.byStatus.contracted}
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 2. 5단계 드래그 앤 드롭 칸반 파이프라인 보드 (무채색·블루·레드 3색 절제)
// ============================================================================
const KANBAN_COLUMNS: {
  status: CustomerStatus;
  title: string;
  accentDot: string;
  nextStatus?: CustomerStatus;
}[] = [
  {
    status: '신규/미발송',
    title: '신규 · 문자미발송',
    accentDot: 'bg-[#E60012]',
    nextStatus: '상담진행중',
  },
  {
    status: '상담진행중',
    title: '상담 진행중',
    accentDot: 'bg-[#1B64DA]',
    nextStatus: '미구매/고민중',
  },
  {
    status: '미구매/고민중',
    title: '미구매 · 고민중',
    accentDot: 'bg-[#8B95A1]',
    nextStatus: '계약완료',
  },
  {
    status: '계약완료',
    title: '계약 완료 (배송대기)',
    accentDot: 'bg-[#1B64DA]',
    nextStatus: '배송완료',
  },
  {
    status: '배송완료',
    title: '배송 완료 (사은품 미지급건)',
    accentDot: 'bg-[#191F28] dark:bg-slate-300',
  },
];

export interface CrmKanbanBoardProps {
  customers: CustomerItem[];
  isDark: boolean;
  onSelectCustomer: (customer: CustomerItem) => void;
  onStatusChange: (id: string, nextStatus: CustomerStatus) => void;
  onOpenSMS: (customer: CustomerItem) => void;
  onOpenQuote: (customer: CustomerItem) => void;
}

export const CrmKanbanBoard: React.FC<CrmKanbanBoardProps> = ({
  customers,
  isDark,
  onSelectCustomer,
  onStatusChange,
  onOpenSMS,
  onOpenQuote,
}) => {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<CustomerStatus | null>(
    null
  );

  const colBg = isDark
    ? 'bg-[#0B1120] border-slate-800 text-slate-100'
    : 'bg-[#F2F4F6] border-[#E5E8EB] text-[#191F28]';
  const cardCls = isDark
    ? 'bg-[#131C2E] border-slate-800 hover:border-blue-400/60 text-slate-100'
    : 'bg-white border-[#E5E8EB] hover:border-[#1B64DA] text-[#191F28]';

  return (
    <div className="flex gap-3 overflow-x-auto pb-3 schedule-matrix-scroll">
      {KANBAN_COLUMNS.map((col) => {
        const colItems = customers.filter((c) => c.status === col.status);
        const colAmount = colItems.reduce(
          (s, c) => s + resolveCustomerPerformanceProfile(c).performanceAmount,
          0
        );
        const isOver = dragOverStatus === col.status;

        return (
          <div
            key={col.status}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverStatus(col.status);
            }}
            onDragLeave={() => setDragOverStatus(null)}
            onDrop={(e) => {
              e.preventDefault();
              const droppedId =
                e.dataTransfer.getData('text/plain') || draggingId;
              setDragOverStatus(null);
              setDraggingId(null);
              if (droppedId) {
                onStatusChange(droppedId, col.status);
              }
            }}
            className={`min-w-[252px] w-[78vw] max-w-[290px] sm:min-w-[290px] sm:w-[290px] snap-start shrink-0 rounded-[20px] border p-3 flex flex-col gap-2.5 transition-colors ${colBg} ${
              isOver ? 'ring-2 ring-[#1B64DA] dark:ring-blue-400' : ''
            }`}
          >
            <div className="px-1 pt-0.5 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-black text-xs sm:text-sm">
                  <span className={`w-2.5 h-2.5 rounded-full ${col.accentDot}`} />
                  <span>{col.title}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11.5px] font-black font-mono tabular-nums border ${
                    isDark
                      ? 'bg-[#131C2E] border-slate-700 text-slate-200'
                      : 'bg-white border-[#D1D6DB] text-[#191F28]'
                  }`}
                >
                  {colItems.length}
                </span>
              </div>
              <div
                className={`text-[11.5px] font-mono tabular-nums font-bold ${
                  isDark ? 'text-slate-400' : 'text-[#4E5968]'
                }`}
              >
                실적합계 {formatCurrency(colAmount)}원
              </div>
            </div>

            <div className="space-y-2 min-h-[180px] max-h-[58dvh] overflow-y-auto pr-0.5">
              {colItems.length === 0 ? (
                <div
                  className={`py-10 text-center text-[11.5px] font-bold border-2 border-dashed rounded-2xl ${
                    isDark
                      ? 'border-slate-800 text-slate-500'
                      : 'border-[#D1D6DB] text-[#8B95A1]'
                  }`}
                >
                  여기로 카드를 끌어놓으세요
                </div>
              ) : (
                colItems.map((c) => {
                  const dday = getDeliveryDDay(c.deliveryDate, c.status);
                  const perf = resolveCustomerPerformanceProfile(c);
                  return (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(c.id);
                        e.dataTransfer.setData('text/plain', c.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStatus(null);
                      }}
                      onClick={() => onSelectCustomer(c)}
                      className={`rounded-2xl border p-3 shadow-2xs space-y-2 cursor-grab active:cursor-grabbing schedule-tactile ${cardCls} ${
                        draggingId === c.id ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <div className="text-sm font-black truncate">
                            {c.name}
                          </div>
                          <div
                            className={`text-[11.5px] font-mono tabular-nums ${
                              isDark ? 'text-slate-400' : 'text-[#8B95A1]'
                            }`}
                          >
                            {c.phone || '연락처 미입력'}
                          </div>
                        </div>
                        {c.deliveryDate && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-black border shrink-0 ${dday.badgeClass}`}
                          >
                            {dday.label}
                          </span>
                        )}
                      </div>

                      <div
                        className={`rounded-xl px-2.5 py-2 text-xs border ${
                          isDark
                            ? 'bg-slate-900/70 border-slate-800'
                            : 'bg-[#F8FAFC] border-[#E5E8EB]'
                        }`}
                      >
                        <div className="font-bold truncate">
                          {c.items || '상담 품목 미입력'}
                        </div>
                        <div className="ledger-row mt-1 text-[11.5px] font-mono tabular-nums">
                          <span className={isDark ? 'text-slate-300' : 'text-[#4E5968]'}>
                            {perf.saleType === 'subscription' ? '원금 ' : '합계 '}
                            {formatCurrency(perf.performanceAmount)}원
                          </span>
                          <span className="font-black text-[#E60012] dark:text-rose-400">
                            체감 {formatCurrency(c.netAmount)}원
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-between pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1">
                          {c.phone && (
                            <>
                              <a
                                href={`tel:${c.phone.replace(/[^0-9]/g, '')}`}
                                className={`p-1.5 rounded-lg border ${
                                  isDark
                                    ? 'bg-slate-800 text-slate-200 border-slate-700'
                                    : 'bg-[#F8FAFC] text-[#191F28] border-[#E5E8EB]'
                                }`}
                                title="전화"
                              >
                                <Phone className="w-3 h-3" />
                              </a>
                              <a
                                href={`sms:${c.phone.replace(/[^0-9+]/g, '')}`}
                                className={`p-1.5 rounded-lg border ${
                                  isDark
                                    ? 'bg-slate-800 text-slate-300 border-slate-700'
                                    : 'bg-[#F8FAFC] text-[#4E5968] border-[#E5E8EB]'
                                }`}
                                title="기본 문자앱 열기"
                              >
                                <MailOpen className="w-3 h-3" />
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenSMS(c)}
                            className="p-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 cursor-pointer"
                            title="안내문자 템플릿"
                          >
                            <MessageSquare className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenQuote(c)}
                            className="p-1.5 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 cursor-pointer"
                            title="견적열기"
                          >
                            <Calculator className="w-3 h-3" />
                          </button>
                        </div>

                        {col.nextStatus && (
                          <button
                            type="button"
                            onClick={() => onStatusChange(c.id, col.nextStatus!)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-black inline-flex items-center gap-1 border cursor-pointer ${
                              isDark
                                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                                : 'bg-[#F8FAFC] hover:bg-[#EFF6FF] border-[#D1D6DB] hover:border-[#BFDBFE] text-[#191F28] hover:text-[#1B64DA]'
                            }`}
                          >
                            <span>다음 단계</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// 3. 배송 예정일(🚚) · 재연락 팔로업(🔔) · 내 매장 휴무(O/연차) 통합 월간 캘린더 + 모바일 하단 일정 리스트
// ============================================================================
const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;

export interface CrmDeliveryCalendarProps {
  customers: CustomerItem[];
  isDark: boolean;
  onSelectCustomer: (customer: CustomerItem) => void;
}

export const CrmDeliveryCalendar: React.FC<CrmDeliveryCalendarProps> = ({
  customers,
  isDark,
  onSelectCustomer,
}) => {
  const today = useMemo(() => new Date(), []);
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate());
  const [scheduleTick, setScheduleTick] = useState<number>(0);

  useEffect(() => {
    const onSchedUpdate = () => setScheduleTick((t) => t + 1);
    window.addEventListener(SCHEDULE_UPDATED_EVENT, onSchedUpdate);
    return () => window.removeEventListener(SCHEDULE_UPDATED_EVENT, onSchedUpdate);
  }, []);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth() + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDow = new Date(year, month - 1, 1).getDay();
  const ymPrefix = `${year}-${String(month).padStart(2, '0')}`;

  // 매장 휴무표에서 내 근무/휴무 코드 연동
  const { myName, myScheduleDays } = useMemo(() => {
    void scheduleTick;
    const saved = loadSavedUserName();
    const allSched = loadAllSchedules();
    const mSched = allSched[ymPrefix];
    const emp =
      saved && mSched?.employees
        ? mSched.employees.find((e) => e.name.trim() === saved.trim())
        : undefined;
    return {
      myName: saved,
      myScheduleDays: (emp?.days || {}) as Record<string, DayScheduleCode>,
    };
  }, [ymPrefix, scheduleTick]);

  const eventsByDay = useMemo(() => {
    const map: Record<
      number,
      { type: 'delivery' | 'followup'; customer: CustomerItem }[]
    > = {};
    customers.forEach((c) => {
      if (c.status === '취소/보류') return;
      if (c.deliveryDate && c.deliveryDate.startsWith(ymPrefix)) {
        const d = parseInt(c.deliveryDate.slice(8, 10), 10);
        if (d >= 1 && d <= 31) {
          if (!map[d]) map[d] = [];
          map[d].push({ type: 'delivery', customer: c });
        }
      }
      if (c.followUpDate && c.followUpDate.startsWith(ymPrefix)) {
        const d = parseInt(c.followUpDate.slice(8, 10), 10);
        if (d >= 1 && d <= 31) {
          if (!map[d]) map[d] = [];
          map[d].push({ type: 'followup', customer: c });
        }
      }
    });
    return map;
  }, [customers, ymPrefix]);

  // 월 변경 시 일정이 있는 첫 날짜 또는 오늘 날짜로 자동 선택
  useEffect(() => {
    if (today.getFullYear() === year && today.getMonth() + 1 === month) {
      setSelectedDay(today.getDate());
      return;
    }
    const eventDays = Object.keys(eventsByDay)
      .map(Number)
      .sort((a, b) => a - b);
    setSelectedDay(eventDays[0] || 1);
  }, [year, month, today, eventsByDay]);

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const cardCls = isDark
    ? 'bg-[#131C2E] border-slate-800 text-slate-100'
    : 'bg-white border-[#E5E8EB] text-[#191F28]';

  const clampedSelectedDay = Math.min(Math.max(1, selectedDay), daysInMonth);
  const selectedDayEvents = eventsByDay[clampedSelectedDay] || [];
  const selectedDayDow = WEEKDAY_KO[new Date(year, month - 1, clampedSelectedDay).getDay()];
  const selectedDayMyCode = myScheduleDays[String(clampedSelectedDay)] || '';
  const isSelectedDayMyOff = isOffDayCode(selectedDayMyCode);

  return (
    <div className="space-y-2.5">
      <div className={`rounded-[20px] border overflow-hidden shadow-2xs ${cardCls}`}>
        <div
          className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
            isDark
              ? 'bg-slate-900/70 border-slate-800'
              : 'bg-[#F8FAFC] border-[#E5E8EB]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
            <Calendar className="w-4 h-4 text-[#1B64DA] dark:text-blue-400 shrink-0" />
            <span>배송 · 재연락 · 내 휴무 통합 달력</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCursorDate(new Date(year, month - 2, 1))}
              className={`p-1.5 rounded-xl border cursor-pointer ${
                isDark
                  ? 'bg-[#131C2E] border-slate-700 hover:bg-slate-800'
                  : 'bg-white border-[#D1D6DB] hover:bg-[#F2F4F6]'
              }`}
              title="이전 달"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 text-xs sm:text-sm font-black font-mono tabular-nums whitespace-nowrap">
              {year}.{String(month).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setCursorDate(new Date(year, month, 1))}
              className={`p-1.5 rounded-xl border cursor-pointer ${
                isDark
                  ? 'bg-[#131C2E] border-slate-700 hover:bg-slate-800'
                  : 'bg-white border-[#D1D6DB] hover:bg-[#F2F4F6]'
              }`}
              title="다음 달"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-extrabold flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30">
              <Truck className="w-3 h-3" /> 배송예정
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F4F6] dark:bg-slate-800 text-[#191F28] dark:text-slate-200 border border-[#E5E8EB] dark:border-slate-700">
              <Bell className="w-3 h-3 text-[#1B64DA] dark:text-blue-400" /> 재연락
            </span>
            {myName && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30">
                {myName} 휴무연동
              </span>
            )}
          </div>
        </div>

        <div
          className={`grid grid-cols-7 text-center py-1.5 text-[11.5px] font-black border-b ${
            isDark ? 'border-slate-800' : 'border-[#E5E8EB]'
          }`}
        >
          {WEEKDAY_KO.map((w, i) => (
            <div
              key={w}
              className={
                i === 0
                  ? 'text-[#E60012] dark:text-rose-400'
                  : i === 6
                  ? 'text-[#1B64DA] dark:text-blue-400'
                  : ''
              }
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((day, idx) => {
            if (!day) {
              return (
                <div
                  key={`empty-${idx}`}
                  className={`min-h-[64px] sm:min-h-[96px] border-b border-r ${
                    isDark
                      ? 'border-slate-800/60 bg-[#0B1120]/40'
                      : 'border-[#E5E8EB] bg-[#F8FAFC]/60'
                  }`}
                />
              );
            }

            const dayEvents = eventsByDay[day] || [];
            const delivCount = dayEvents.filter((e) => e.type === 'delivery').length;
            const followCount = dayEvents.filter((e) => e.type === 'followup').length;
            const myCode = myScheduleDays[String(day)] || '';
            const myOff = isOffDayCode(myCode);
            const hasOffOverlap = myOff && dayEvents.length > 0;
            const isToday =
              today.getFullYear() === year &&
              today.getMonth() + 1 === month &&
              today.getDate() === day;
            const isSelected = clampedSelectedDay === day;

            return (
              <div
                key={day}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDay(day)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedDay(day);
                }}
                className={`min-h-[64px] sm:min-h-[96px] p-1 sm:p-2 border-b border-r flex flex-col justify-between gap-1 text-left cursor-pointer transition-colors ${
                  isDark ? 'border-slate-800' : 'border-[#E5E8EB]'
                } ${
                  isSelected
                    ? isDark
                      ? 'bg-blue-500/15 ring-2 ring-inset ring-[#60A5FA]'
                      : 'bg-[#EFF6FF]/65 ring-2 ring-inset ring-[#1B64DA]'
                    : myOff
                    ? isDark
                      ? 'bg-rose-500/[0.07]'
                      : 'bg-[#FFF1F2]/45'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-0.5 w-full">
                  <span
                    className={`text-[11.5px] sm:text-xs font-black font-mono tabular-nums leading-none ${
                      isToday
                        ? 'px-1.5 py-0.5 rounded-full bg-[#E60012] text-white'
                        : ''
                    }`}
                  >
                    {day}
                  </span>
                  {myCode && (
                    <span
                      className={`px-1 py-0.2 rounded text-[9.5px] font-black leading-none shrink-0 ${
                        myOff
                          ? 'bg-[#FFF1F2] dark:bg-rose-500/25 text-[#E60012] dark:text-rose-300'
                          : 'bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
                      }`}
                    >
                      {myCode}
                    </span>
                  )}
                </div>

                {/* 모바일(640px 미만): 잘림 없는 건수 배지 / 데스크톱: 고객명 직접 노출 */}
                {dayEvents.length > 0 && (
                  <>
                    <div className="flex flex-col gap-0.5 sm:hidden">
                      {delivCount > 0 && (
                        <span
                          className={`px-1 py-0.5 rounded text-[10px] font-extrabold text-center leading-none ${
                            hasOffOverlap
                              ? 'bg-[#E60012] text-white'
                              : 'bg-[#1B64DA] text-white'
                          }`}
                        >
                          배송 {delivCount}
                        </span>
                      )}
                      {followCount > 0 && (
                        <span className="px-1 py-0.5 rounded text-[10px] font-extrabold text-center leading-none bg-[#191F28] dark:bg-slate-700 text-white">
                          연락 {followCount}
                        </span>
                      )}
                    </div>

                    <div className="hidden sm:block space-y-1 overflow-y-auto max-h-16">
                      {dayEvents.map((ev, eIdx) => (
                        <button
                          key={`${ev.customer.id}-${ev.type}-${eIdx}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDay(day);
                            onSelectCustomer(ev.customer);
                          }}
                          className={`w-full text-left px-1.5 py-0.5 rounded-md text-[11px] font-extrabold truncate cursor-pointer ${
                            ev.type === 'delivery'
                              ? hasOffOverlap
                                ? 'bg-[#E60012] text-white'
                                : 'bg-[#1B64DA] text-white'
                              : 'bg-[#191F28] dark:bg-slate-700 text-white'
                          }`}
                        >
                          {ev.type === 'delivery' ? '배송' : '연락'} · {ev.customer.name}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 선택된 날짜의 상세 고객 배송 · 재연락 아젠다 리스트 (모바일·PC 즉시 확인) */}
      <div className={`rounded-[20px] border p-3.5 sm:p-4 space-y-2.5 shadow-2xs ${cardCls}`}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
            <span>
              {month}월 {clampedSelectedDay}일 ({selectedDayDow}) 일정
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 text-[11px] font-mono font-black">
              {selectedDayEvents.length}건
            </span>
            {myName && selectedDayMyCode && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  isSelectedDayMyOff
                    ? 'bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30'
                    : 'bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
                }`}
              >
                내 근무: {selectedDayMyCode === 'O' ? '정기휴무(O)' : selectedDayMyCode}
              </span>
            )}
          </div>
        </div>

        {isSelectedDayMyOff && selectedDayEvents.length > 0 && (
          <div className="px-3 py-2 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] dark:border-rose-500/30 text-xs font-extrabold text-[#E60012] dark:text-rose-300 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              내 휴무일({selectedDayMyCode})에 예정된 고객 일정이 있습니다. 전날 해피콜 또는 동료 인계를 확인해 주세요.
            </span>
          </div>
        )}

        {selectedDayEvents.length === 0 ? (
          <div className="py-4 text-center text-xs font-semibold text-[#8B95A1] dark:text-slate-400">
            선택하신 날짜에 예정된 배송·재연락 일정이 없습니다.
          </div>
        ) : (
          <div className="space-y-1.5">
            {selectedDayEvents.map((ev, idx) => (
              <div
                key={`${ev.customer.id}-${ev.type}-agenda-${idx}`}
                onClick={() => onSelectCustomer(ev.customer)}
                className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${
                  isDark
                    ? 'bg-slate-900/70 border-slate-800 hover:border-blue-400/50'
                    : 'bg-[#F8FAFC] border-[#E5E8EB] hover:border-[#1B64DA]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                        ev.type === 'delivery'
                          ? 'bg-[#1B64DA] text-white'
                          : 'bg-[#191F28] dark:bg-slate-700 text-white'
                      }`}
                    >
                      {ev.type === 'delivery' ? '배송예정' : '재연락'}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold truncate">
                      {ev.customer.name} 고객님
                    </span>
                    <span className="text-[11px] font-mono text-[#8B95A1]">
                      {ev.customer.phone}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#4E5968] dark:text-slate-300 truncate mt-0.5">
                    {ev.customer.items || '품목 미입력'}
                  </p>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {ev.customer.phone && (
                    <a
                      href={`tel:${ev.customer.phone.replace(/[^0-9]/g, '')}`}
                      className={`p-2 rounded-lg border ${
                        isDark
                          ? 'bg-slate-800 border-slate-700 text-slate-200'
                          : 'bg-white border-[#D1D6DB] text-[#191F28]'
                      }`}
                      title="전화 걸기"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectCustomer(ev.customer)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    상세보기
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
