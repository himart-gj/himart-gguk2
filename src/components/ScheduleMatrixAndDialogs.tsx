import React from 'react';
import { ViewportSafePopover } from './ui/ViewportSafePopover';
import {
  AlertTriangle,
  ArrowLeftRight,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Loader2,
  Moon,
  Paintbrush,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Table2,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CORNER_GROUP_ORDER,
  DAY_CODE_OPTIONS,
  DayScheduleCode,
  getCornerDividerCellBg,
  getDaySpecialKind,
  getMatrixBodyCellBg,
  getMatrixStickyHeaderBg,
  getOrCreateMonthSchedule,
  getShortHolidayBadge,
  HOLIDAY_NAMES_BY_MONTH,
  isOffDayCode,
  WEEKDAY_KO,
} from './scheduleEngine';

export const ScheduleMatrixViews: React.FC<{ ctx: Record<string, any> }> = ({ ctx }) => {
  const {
    VIEW_TABS,
    activeView,
    calendarTargetName,
    cardBg,
    collapsedCorners,
    compareNames,
    crmEventsByDay,
    currentDay,
    currentMonth,
    currentWeekDates,
    currentYear,
    currentYearMonth,
    customersProp,
    dailySummaryMap,
    daysInMonth,
    domDark,
    dynamicStaffRoster,
    editingCell,
    editingCellPeerInfo,
    employeeStatsMap,
    exportCaptureRef,
    exportMenuBtnRef,
    fileInputRef,
    filteredEmployeesByCorner,
    handleAddStaffMember,
    handleCellInteraction,
    handleCopyKakaoBriefing,
    handleDeleteAllSchedules,
    handleDeleteEmployeeRow,
    handleDeleteMonth,
    handleDownloadIcs,
    handleExecuteMutualSwap,
    handleExportExcel,
    handleExportPng,
    handleFileUpload,
    handleInternalToggleTheme,
    handleJumpToToday,
    handleMoveDay,
    handleMoveMonth,
    handleSaveUserName,
    handleSelectYearMonth,
    handleUndo,
    handleUpdateCellCode,
    handleUpdateEmployeeRole,
    headerBg,
    isAddStaffOpen,
    isCurrentMonthRegistered,
    isDark,
    isDeleteModalOpen,
    isEditingName,
    isEditingRoleInSheet,
    isExportMenuOpen,
    isExportingImage,
    isMonthPickerOpen,
    isOpen,
    isPaintMode,
    isSelectedToday,
    isSwapPanelOpen,
    isUploading,
    monthData,
    monthPickerBtnRef,
    mutedText,
    myEmployee,
    myRemainingOffDays,
    myTodayCode,
    nameInput,
    newStaffName,
    newStaffRole,
    notice,
    onClose,
    onOpenCrmCustomer,
    onToggleTheme,
    paintCode,
    personalCalendarData,
    pushUndoAndCommit,
    renderCodeBadge,
    restingList,
    roleDraftInSheet,
    savedName,
    savedYearMonths,
    schedules,
    searchQuery,
    selectedCornerFilter,
    selectedDate,
    selectedDayCrmEvents,
    selectedWeekday,
    setActiveView,
    setCalendarTargetName,
    setCollapsedCorners,
    setCompareNames,
    setDomDark,
    setEditingCell,
    setIsAddStaffOpen,
    setIsDeleteModalOpen,
    setIsEditingName,
    setIsEditingRoleInSheet,
    setIsExportMenuOpen,
    setIsExportingImage,
    setIsMonthPickerOpen,
    setIsPaintMode,
    setIsSwapPanelOpen,
    setIsUploading,
    setNameInput,
    setNewStaffName,
    setNewStaffRole,
    setNotice,
    setPaintCode,
    setRoleDraftInSheet,
    setSavedName,
    setSchedules,
    setSearchQuery,
    setSelectedCornerFilter,
    setSelectedDate,
    setShowHeatmapRow,
    setSwapDayA,
    setSwapDayB,
    setUndoStack,
    shellBg,
    showHeatmapRow,
    subtleBg,
    swapComparisonAnalysis,
    swapDayA,
    swapDayB,
    todayReal,
    todayVacancies,
    toggleCompareEmployee,
    undoStack,
    workingByGroup
  } = ctx;
  return (
    <>
          {/* ===================================================================== */}
          {/* [VIEW 3 & VIEW 4 공통 필터 바] 검색(초성 지원) + 코너 필터 칩 */}
          {/* ===================================================================== */}
          {(activeView === 'week' || activeView === 'full') && (
            <div className={`rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2.5 ${cardBg}`}>
              {/* 초성/이름/담당 검색창 */}
              <div className="relative flex-1 min-w-[190px] max-w-xs">
                <Search
                  className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${mutedText}`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="이름·담당·초성 검색 (예: ㄱㅅㅇ, 대형)"
                  className={`w-full pl-9 pr-8 py-1.5 rounded-xl border text-base sm:text-xs font-bold focus:outline-none ${subtleBg}`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${mutedText}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* 코너 필터 칩 */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'ALL', label: `전체 (${monthData.employees.length})` },
                  ...CORNER_GROUP_ORDER.map((c) => ({ id: c, label: c })),
                ].map((chip) => {
                  const active = selectedCornerFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setSelectedCornerFilter(chip.id)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${
                        active
                          ? isDark
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-[#18181B] text-white border-[#18181B]'
                          : subtleBg
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}

                {activeView === 'full' && (
                  <button
                    type="button"
                    onClick={() => setShowHeatmapRow((v) => !v)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer ${
                      showHeatmapRow
                        ? isDark
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : subtleBg
                    }`}
                  >
                    {showHeatmapRow ? '✓ 근무인원 합계행' : '근무인원 합계행'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* [VIEW 3] 📆 주간(7일) 포커스 표 (가로 스크롤 부담 제로 주간 타임라인) */}
          {/* ===================================================================== */}
          {activeView === 'week' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveDay(-7)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${cardBg}`}
                  >
                    ◀ 이전 7일
                  </button>
                  <button
                    type="button"
                    onClick={handleJumpToToday}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${subtleBg}`}
                  >
                    이번 주
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveDay(7)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${cardBg}`}
                  >
                    다음 7일 ▶
                  </button>
                </div>
                <span className="text-xs sm:text-sm font-black font-mono">
                  {currentWeekDates[0].date.getMonth() + 1}/
                  {currentWeekDates[0].day}(월) ~{' '}
                  {currentWeekDates[6].date.getMonth() + 1}/
                  {currentWeekDates[6].day}(일)
                </span>
              </div>

              <div className={`w-full overflow-x-auto rounded-2xl border shadow-xs ${cardBg}`}>
                <table className="w-full border-collapse min-w-[620px] text-center">
                  <thead>
                    <tr
                      className={
                        isDark
                          ? 'bg-[#1B2230] text-slate-100 border-b border-white/10'
                          : 'bg-[#18181B] text-white border-b border-stone-700'
                      }
                    >
                      <th className="sticky left-0 z-20 bg-inherit w-36 min-w-[140px] px-3 py-2.5 text-left text-xs font-black border-r border-white/10">
                        성명 · 코너 (월합계)
                      </th>
                      {currentWeekDates.map((wd) => {
                        const isTodayCol =
                          wd.date.getFullYear() === todayReal.getFullYear() &&
                          wd.date.getMonth() === todayReal.getMonth() &&
                          wd.date.getDate() === wd.day;
                        const holiday =
                          HOLIDAY_NAMES_BY_MONTH[wd.yearMonth]?.[wd.day];
                        const isRed = wd.dow === 0 || Boolean(holiday);
                        const wdKind = getDaySpecialKind(
                          wd.yearMonth,
                          wd.day,
                          wd.dow
                        );
                        return (
                          <th
                            key={wd.date.toISOString()}
                            onClick={() => setSelectedDate(new Date(wd.date))}
                            className={`px-2 py-2 border-r last:border-r-0 border-white/10 cursor-pointer ${
                              isTodayCol
                                ? 'bg-amber-400 text-slate-950'
                                : getMatrixStickyHeaderBg(wdKind, isDark)
                            }`}
                          >
                            <div
                              className={`text-xs font-black font-mono ${
                                isTodayCol
                                  ? 'text-slate-950'
                                  : isRed
                                  ? 'text-rose-300'
                                  : wd.dow === 6
                                  ? 'text-sky-300'
                                  : ''
                              }`}
                            >
                              {wd.date.getMonth() + 1}/{wd.day} ({WEEKDAY_KO[wd.dow]})
                              {holiday ? ` · ${getShortHolidayBadge(holiday)}` : ''}
                            </div>
                            <div
                              className={`text-[10px] font-bold font-mono mt-0.5 ${
                                isTodayCol ? 'text-slate-900' : 'opacity-80'
                              }`}
                            >
                              근무 {wd.workingCount}명
                              {wd.hasVacancy && ' ⚠️'}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredEmployeesByCorner.map((group) => (
                      <React.Fragment key={group.corner}>
                        <tr
                          className={
                            isDark
                              ? 'bg-[#111622] text-sky-300 border-b border-white/10'
                              : 'bg-[#F8FAFC] text-[#1B64DA] border-b border-[#E5E8EB]'
                          }
                        >
                          <td
                            className={`sticky left-0 z-10 px-3 py-1.5 text-left text-[11px] font-black border-r ${
                              isDark
                                ? 'bg-[#111622] border-white/10'
                                : 'bg-[#F8FAFC] border-[#E5E8EB]'
                            }`}
                          >
                            ▪ {group.corner} ({group.employees.length}명)
                          </td>
                          {currentWeekDates.map((wd) => {
                            const wdKind = getDaySpecialKind(
                              wd.yearMonth,
                              wd.day,
                              wd.dow
                            );
                            return (
                              <td
                                key={`wk-div-${group.corner}-${wd.date.toISOString()}`}
                                className={`border-r last:border-r-0 ${
                                  isDark ? 'border-white/5' : 'border-[#E5E8EB]'
                                } ${getCornerDividerCellBg(wdKind, isDark)}`}
                              />
                            );
                          })}
                        </tr>
                        {group.employees.map((emp) => {
                          const isMe = emp.name === savedName;
                          const st = employeeStatsMap[emp.name];
                          return (
                            <tr
                              key={emp.name}
                              className={`border-b last:border-b-0 ${
                                isDark ? 'border-white/5' : 'border-[#E5E8EB]'
                              } ${
                                isMe
                                  ? isDark
                                    ? 'bg-amber-400/10'
                                    : 'bg-amber-50/80'
                                  : ''
                              }`}
                            >
                              <td
                                className={`sticky left-0 z-10 px-3 py-2 text-left border-r whitespace-nowrap ${
                                  isMe
                                    ? 'bg-amber-300 text-slate-950 border-amber-400 font-black'
                                    : isDark
                                    ? 'bg-[#151A25] border-white/10'
                                    : 'bg-white border-[#E5E8EB]'
                                }`}
                              >
                                <div className="text-xs font-black flex items-center justify-between gap-1">
                                  <span>
                                    {isMe ? `⭐ ${emp.name}` : emp.name}{' '}
                                    <span className="text-[10px] opacity-65">
                                      ({emp.role})
                                    </span>
                                  </span>
                                  {st && (
                                    <span className="text-[10px] font-mono opacity-75">
                                      휴{st.offO}·연{st.annualV}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {currentWeekDates.map((wd) => {
                                const mSched =
                                  wd.yearMonth === currentYearMonth
                                    ? monthData
                                    : getOrCreateMonthSchedule(
                                        schedules,
                                        wd.yearMonth
                                      );
                                const targetEmpInDay = mSched.employees.find(
                                  (e) => e.name === emp.name
                                );
                                const code =
                                  targetEmpInDay?.days[String(wd.day)] || '';
                                const canEdit = wd.yearMonth === currentYearMonth;
                                const wdKind = getDaySpecialKind(
                                  wd.yearMonth,
                                  wd.day,
                                  wd.dow
                                );
                                const isTodayCol =
                                  wd.date.getFullYear() === todayReal.getFullYear() &&
                                  wd.date.getMonth() === todayReal.getMonth() &&
                                  wd.date.getDate() === wd.day;
                                const colBgCls = getMatrixBodyCellBg(
                                  wdKind,
                                  isDark,
                                  isMe
                                );

                                return (
                                  <td
                                    key={wd.date.toISOString()}
                                    onClick={() => {
                                      if (!canEdit) {
                                        setSelectedDate(new Date(wd.date));
                                        return;
                                      }
                                      handleCellInteraction(emp, wd.day);
                                    }}
                                    className={`px-1.5 py-2 border-r last:border-r-0 cursor-pointer ${
                                      isDark ? 'border-white/5' : 'border-[#E5E8EB]'
                                    } ${
                                      isTodayCol
                                        ? isDark
                                          ? 'bg-amber-400/15 ring-1 ring-inset ring-[#1B64DA]/60'
                                          : 'bg-amber-100/75 ring-1 ring-inset ring-[#1B64DA]'
                                        : colBgCls ||
                                          (isDark
                                            ? 'hover:bg-white/5'
                                            : 'hover:bg-[#F8FAFC]')
                                    } ${!canEdit ? 'opacity-50' : ''}`}
                                  >
                                    {code ? (
                                      renderCodeBadge(code, 'sm')
                                    ) : (
                                      <span
                                        className={`text-[11px] font-semibold ${mutedText}`}
                                      >
                                        ·
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* [VIEW 4] 🗓️ 전체 매트릭스 (코너 접기/펼치기 + 합계 고정열 + 근무인원 히트맵) */}
          {/* ===================================================================== */}
          {activeView === 'full' && (
            <div className="space-y-2.5">
              {/* 상단 기호 범례 & 안내 */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className={`text-xs font-bold ${mutedText}`}>
                  💡 좌측 이름과 상단 날짜가 고정됩니다 · 이름 옆 체크박스로 동료 휴무를 비교하거나 칸을 터치해 수정하세요.
                </p>
                <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-black">
                  <span className="px-2 py-0.5 rounded bg-[#E60012] text-white">
                    O 정기휴무
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#1B64DA] text-white">
                    연차 · V 휴가
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1B64DA] border border-[#BFDBFE]">
                    반차 · 출휴 · 사가
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#4E5968] text-white">
                    교육 · 회의
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F2F4F6] text-[#191F28] border border-[#D1D6DB]">
                    HP
                  </span>
                </div>
              </div>

              {/* 매트릭스 스크롤 컨테이너 */}
              <div
                className={`w-full max-h-[60dvh] overflow-auto relative rounded-2xl border shadow-sm schedule-matrix-scroll ${cardBg}`}
              >
                <table className="w-full border-collapse min-w-[1220px] text-center">
                  <thead>
                    {/* Row 1: 날짜 헤더 */}
                    <tr
                      className={`sticky top-0 z-20 ${
                        isDark
                          ? 'bg-[#161D2B] text-slate-100'
                          : 'bg-[#191F28] text-white'
                      }`}
                    >
                      <th
                        className={`sticky top-0 left-0 z-30 w-44 min-w-[176px] px-2.5 py-2 text-left text-xs font-black border-r border-b border-white/15 ${
                          isDark ? 'bg-[#161D2B]' : 'bg-[#191F28]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>성명 (담당)</span>
                          <span className="text-[10px] font-mono opacity-75">
                            휴무·연차
                          </span>
                        </div>
                      </th>
                      {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(
                        (d) => {
                          const dow = new Date(
                            currentYear,
                            currentMonth - 1,
                            d
                          ).getDay();
                          const holidayName =
                            HOLIDAY_NAMES_BY_MONTH[currentYearMonth]?.[d];
                          const isRed = dow === 0 || Boolean(holidayName);
                          const isTodayCol =
                            todayReal.getFullYear() === currentYear &&
                            todayReal.getMonth() + 1 === currentMonth &&
                            todayReal.getDate() === d;
                          const hasVacancy =
                            (dailySummaryMap[d]?.vacantCorners.length || 0) > 0;
                          const isOverlapDay =
                            swapComparisonAnalysis?.overlapOffDays.includes(d);

                          return (
                            <th
                              key={d}
                              onClick={() =>
                                setSelectedDate(
                                  new Date(currentYear, currentMonth - 1, d)
                                )
                              }
                              title={
                                holidayName
                                  ? `${d}일 (${holidayName})`
                                  : hasVacancy
                                  ? `코너 공백: ${dailySummaryMap[d]?.vacantCorners.join(', ')}`
                                  : `${d}일 일일 브리핑 기준일로 선택`
                              }
                              className={`sticky top-0 z-20 px-1 py-1.5 border-r border-b border-white/15 cursor-pointer ${
                                isTodayCol
                                  ? 'bg-amber-400 text-slate-950'
                                  : isOverlapDay
                                  ? 'bg-[#1B64DA] text-white'
                                  : getMatrixStickyHeaderBg(
                                      getDaySpecialKind(currentYearMonth, d, dow),
                                      isDark
                                    )
                              }`}
                            >
                              <div
                                className={`text-xs font-black font-mono leading-tight ${
                                  isTodayCol
                                    ? 'text-slate-950'
                                    : isRed
                                    ? 'text-rose-300'
                                    : dow === 6
                                    ? 'text-sky-300'
                                    : ''
                                }`}
                              >
                                {d}
                              </div>
                              <div
                                className={`text-[10px] font-bold leading-tight ${
                                  isTodayCol
                                    ? 'text-slate-900'
                                    : isRed
                                    ? 'text-rose-200'
                                    : dow === 6
                                    ? 'text-sky-200'
                                    : 'text-slate-400'
                                }`}
                              >
                                {WEEKDAY_KO[dow]}
                              </div>
                              {holidayName && (
                                <div
                                  className={`text-[8px] font-extrabold leading-none mt-0.5 px-0.5 rounded ${
                                    isTodayCol
                                      ? 'bg-slate-950/15 text-slate-950'
                                      : 'bg-rose-500/35 text-rose-100'
                                  }`}
                                >
                                  {getShortHolidayBadge(holidayName)}
                                </div>
                              )}
                              {hasVacancy && (
                                <div className="text-[9px] leading-none mt-0.5 text-rose-400 font-black">
                                  ⚠️
                                </div>
                              )}
                            </th>
                          );
                        }
                      )}
                    </tr>

                    {/* Row 2: 일자별 총 근무 인원 히트맵 요약 행 */}
                    {showHeatmapRow && isCurrentMonthRegistered && (
                      <tr
                        className={
                          isDark
                            ? 'bg-[#111622] border-b border-white/10 text-[10px]'
                            : 'bg-[#F8FAFC] border-b border-[#E5E8EB] text-[10px]'
                        }
                      >
                        <th
                          className={`sticky left-0 z-20 px-2.5 py-1 text-left font-black border-r ${
                            isDark
                              ? 'bg-[#111622] border-white/10 text-emerald-300'
                              : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]'
                          }`}
                        >
                          일자별 총 근무 인원
                        </th>
                        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(
                          (d) => {
                            const summary = dailySummaryMap[d];
                            const work = summary?.workingCount ?? 0;
                            const vacant =
                              (summary?.vacantCorners.length || 0) > 0;
                            const lowStaff = work <= Math.floor(monthData.employees.length * 0.55);
                            const sumDow = new Date(
                              currentYear,
                              currentMonth - 1,
                              d
                            ).getDay();
                            const sumKind = getDaySpecialKind(
                              currentYearMonth,
                              d,
                              sumDow
                            );
                            const sumWeekendBg =
                              sumKind === 'holiday'
                                ? isDark
                                  ? 'bg-rose-500/22 text-rose-200'
                                  : 'bg-rose-200/80 text-rose-900'
                                : sumKind === 'sunday'
                                ? isDark
                                  ? 'bg-rose-500/15 text-emerald-300'
                                  : 'bg-rose-100/80 text-emerald-800'
                                : sumKind === 'saturday'
                                ? isDark
                                  ? 'bg-sky-500/15 text-emerald-300'
                                  : 'bg-sky-100/80 text-emerald-800'
                                : isDark
                                ? 'text-emerald-400'
                                : 'text-emerald-700';

                            return (
                              <td
                                key={`sum-${d}`}
                                className={`py-1 font-mono font-black border-r last:border-r-0 ${
                                  isDark ? 'border-white/5' : 'border-[#E5E8EB]'
                                } ${
                                  vacant
                                    ? 'bg-rose-500/30 text-rose-500'
                                    : lowStaff
                                    ? isDark
                                      ? 'bg-amber-400/20 text-amber-300'
                                      : 'bg-amber-100 text-amber-900'
                                    : sumWeekendBg
                                }`}
                              >
                                {work}
                              </td>
                            );
                          }
                        )}
                      </tr>
                    )}
                  </thead>

                  <tbody>
                    {filteredEmployeesByCorner.length === 0 ? (
                      <tr>
                        <td
                          colSpan={daysInMonth + 1}
                          className={`py-12 text-center text-xs font-bold ${mutedText}`}
                        >
                          검색 조건에 일치하는 직원이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filteredEmployeesByCorner.map((group) => {
                        const isCollapsed = Boolean(collapsedCorners[group.corner]);
                        return (
                          <React.Fragment key={group.corner}>
                            {/* 코너 그룹 접기/펼치기 헤더 행 */}
                            <tr
                              onClick={() =>
                                setCollapsedCorners((prev) => ({
                                  ...prev,
                                  [group.corner]: !prev[group.corner],
                                }))
                              }
                              className={`cursor-pointer border-b ${
                                isDark
                                  ? 'bg-[#1B2230]/90 hover:bg-[#222B3D] border-white/10 text-sky-300'
                                  : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] border-[#E5E8EB] text-[#1B64DA]'
                              }`}
                            >
                              <td
                                className={`sticky left-0 z-10 px-2.5 py-1.5 text-left text-[11px] font-black border-r ${
                                  isDark
                                    ? 'bg-[#1B2230] border-white/10'
                                    : 'bg-[#F8FAFC] border-[#E5E8EB]'
                                }`}
                              >
                                <span>{isCollapsed ? '▶' : '▼'} </span>
                                <span>{group.corner}</span>
                                <span className="ml-1 font-mono opacity-80">
                                  ({group.employees.length})
                                </span>
                              </td>
                              {Array.from(
                                { length: daysInMonth },
                                (_, i) => i + 1
                              ).map((d) => {
                                const cDow = new Date(
                                  currentYear,
                                  currentMonth - 1,
                                  d
                                ).getDay();
                                const cKind = getDaySpecialKind(
                                  currentYearMonth,
                                  d,
                                  cDow
                                );
                                return (
                                  <td
                                    key={`corner-div-${group.corner}-${d}`}
                                    className={`border-r last:border-r-0 ${
                                      isDark
                                        ? 'border-white/5'
                                        : 'border-[#E5E8EB]'
                                    } ${getCornerDividerCellBg(cKind, isDark)}`}
                                  />
                                );
                              })}
                            </tr>

                            {!isCollapsed &&
                              group.employees.map((emp) => {
                                const isMe = emp.name === savedName;
                                const isCompared = compareNames.includes(emp.name);
                                const st = employeeStatsMap[emp.name] || {
                                  offO: 0,
                                  annualV: 0,
                                };

                                return (
                                  <tr
                                    key={emp.name}
                                    className={`border-b last:border-b-0 ${
                                      isDark
                                        ? 'border-white/5 hover:bg-white/[0.03]'
                                        : 'border-[#E5E8EB] hover:bg-[#F8FAFC]'
                                    } ${
                                      isMe
                                        ? isDark
                                          ? 'bg-amber-400/10'
                                          : 'bg-amber-50/75'
                                        : isCompared
                                        ? isDark
                                          ? 'bg-indigo-500/15'
                                          : 'bg-indigo-50/70'
                                        : ''
                                    }`}
                                  >
                                    {/* 좌측 고정 성명 + 비교 체크 + 월간 휴무/연차 배지 */}
                                    <td
                                      className={`sticky left-0 z-10 px-2 py-1.5 text-xs font-black border-r whitespace-nowrap ${
                                        isMe
                                          ? 'bg-amber-300 text-slate-950 border-amber-400'
                                          : isCompared
                                          ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                                          : isDark
                                          ? 'bg-[#151A25] text-slate-100 border-white/10'
                                          : 'bg-white text-[#191F28] border-[#E5E8EB]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <input
                                            type="checkbox"
                                            checked={isCompared}
                                            onChange={() => {
                                              toggleCompareEmployee(emp.name);
                                              if (!isSwapPanelOpen) {
                                                setIsSwapPanelOpen(true);
                                              }
                                            }}
                                            title="동료 휴무 비교/맞교대 선택"
                                            className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer shrink-0"
                                          />
                                          <span className="truncate">
                                            {isMe ? `⭐${emp.name}` : emp.name}
                                          </span>
                                          <span className="text-[10px] font-bold opacity-70">
                                            ({emp.role})
                                          </span>
                                        </div>
                                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${isDark ? "bg-white/10" : "bg-black/8"}`}>
                                          {st.offO}/{st.annualV}
                                        </span>
                                      </div>
                                    </td>

                                    {/* 1일 ~ 말일 셀 */}
                                    {Array.from(
                                      { length: daysInMonth },
                                      (_, i) => i + 1
                                    ).map((d) => {
                                      const code = emp.days[String(d)] || '';
                                      const dDow = new Date(
                                        currentYear,
                                        currentMonth - 1,
                                        d
                                      ).getDay();
                                      const dKind = getDaySpecialKind(
                                        currentYearMonth,
                                        d,
                                        dDow
                                      );
                                      const colBgCls = getMatrixBodyCellBg(
                                        dKind,
                                        isDark,
                                        isMe
                                      );
                                      const isTodayCol =
                                        todayReal.getFullYear() === currentYear &&
                                        todayReal.getMonth() + 1 === currentMonth &&
                                        todayReal.getDate() === d;
                                      const isOverlapCell =
                                        isCompared &&
                                        Boolean(
                                          swapComparisonAnalysis?.overlapOffDays.includes(
                                            d
                                          )
                                        );

                                      return (
                                        <td
                                          key={`${emp.name}-${d}`}
                                          onClick={() =>
                                            handleCellInteraction(emp, d)
                                          }
                                          className={`px-0.5 py-1 border-r last:border-r-0 cursor-pointer align-middle ${
                                            isDark
                                              ? 'border-white/5'
                                              : 'border-[#E5E8EB]'
                                          } ${
                                            isTodayCol
                                              ? isDark
                                                ? 'bg-amber-400/15 ring-1 ring-inset ring-[#1B64DA]/60'
                                                : 'bg-amber-100/75 ring-1 ring-inset ring-[#1B64DA]'
                                              : isOverlapCell
                                              ? 'bg-rose-500/20 ring-1 ring-inset ring-rose-400'
                                              : colBgCls
                                          }`}
                                        >
                                          {renderCodeBadge(
                                            code,
                                            'xs',
                                            code ? d : undefined
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

    </>
  );
};

export const ScheduleFloatingDialogs: React.FC<{ ctx: Record<string, any> }> = ({ ctx }) => {
  const {
    VIEW_TABS,
    activeView,
    calendarTargetName,
    cardBg,
    collapsedCorners,
    compareNames,
    crmEventsByDay,
    currentDay,
    currentMonth,
    currentWeekDates,
    currentYear,
    currentYearMonth,
    customersProp,
    dailySummaryMap,
    daysInMonth,
    domDark,
    dynamicStaffRoster,
    editingCell,
    editingCellPeerInfo,
    employeeStatsMap,
    exportCaptureRef,
    exportMenuBtnRef,
    fileInputRef,
    filteredEmployeesByCorner,
    handleAddStaffMember,
    handleCellInteraction,
    handleCopyKakaoBriefing,
    handleDeleteAllSchedules,
    handleDeleteEmployeeRow,
    handleDeleteMonth,
    handleDownloadIcs,
    handleExecuteMutualSwap,
    handleExportExcel,
    handleExportPng,
    handleFileUpload,
    handleInternalToggleTheme,
    handleJumpToToday,
    handleMoveDay,
    handleMoveMonth,
    handleSaveUserName,
    handleSelectYearMonth,
    handleUndo,
    handleUpdateCellCode,
    handleUpdateEmployeeRole,
    headerBg,
    isAddStaffOpen,
    isCurrentMonthRegistered,
    isDark,
    isDeleteModalOpen,
    isEditingName,
    isEditingRoleInSheet,
    isExportMenuOpen,
    isExportingImage,
    isMonthPickerOpen,
    isOpen,
    isPaintMode,
    isSelectedToday,
    isSwapPanelOpen,
    isUploading,
    monthData,
    monthPickerBtnRef,
    mutedText,
    myEmployee,
    myRemainingOffDays,
    myTodayCode,
    nameInput,
    newStaffName,
    newStaffRole,
    notice,
    onClose,
    onOpenCrmCustomer,
    onToggleTheme,
    paintCode,
    personalCalendarData,
    pushUndoAndCommit,
    renderCodeBadge,
    restingList,
    roleDraftInSheet,
    savedName,
    savedYearMonths,
    schedules,
    searchQuery,
    selectedCornerFilter,
    selectedDate,
    selectedDayCrmEvents,
    selectedWeekday,
    setActiveView,
    setCalendarTargetName,
    setCollapsedCorners,
    setCompareNames,
    setDomDark,
    setEditingCell,
    setIsAddStaffOpen,
    setIsDeleteModalOpen,
    setIsEditingName,
    setIsEditingRoleInSheet,
    setIsExportMenuOpen,
    setIsExportingImage,
    setIsMonthPickerOpen,
    setIsPaintMode,
    setIsSwapPanelOpen,
    setIsUploading,
    setNameInput,
    setNewStaffName,
    setNewStaffRole,
    setNotice,
    setPaintCode,
    setRoleDraftInSheet,
    setSavedName,
    setSchedules,
    setSearchQuery,
    setSelectedCornerFilter,
    setSelectedDate,
    setShowHeatmapRow,
    setSwapDayA,
    setSwapDayB,
    setUndoStack,
    shellBg,
    showHeatmapRow,
    subtleBg,
    swapComparisonAnalysis,
    swapDayA,
    swapDayB,
    todayReal,
    todayVacancies,
    toggleCompareEmployee,
    undoStack,
    workingByGroup
  } = ctx;
  return (
    <>
      {/* ==================== Vaul 스타일 반응형 바텀시트(모바일) / 센터 시트(PC) 셀 편집기 ==================== */}
      {editingCell && (
        <div
          className="fixed inset-0 z-60 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            setEditingCell(null);
            setIsEditingRoleInSheet(false);
          }}
        >
          <div
            className={`w-full sm:max-w-md rounded-t-[20px] sm:rounded-[20px] border border-t-[3px] border-t-[#E60012] p-5 shadow-2xl space-y-4 schedule-sheet-enter ${cardBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 모바일 드래그 핸들 바 */}
            <div className="w-10 h-1.5 rounded-full bg-slate-400/40 mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-black">
                    {editingCell.empName}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-bold border ${subtleBg}`}
                  >
                    {editingCell.empRole}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsEditingRoleInSheet((v) => !v)}
                    className={`text-[11.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${mutedText}`}
                  >
                    <Edit3 className="w-3 h-3" /> 담당변경
                  </button>
                </div>
                <p className={`text-xs font-bold mt-1 ${mutedText}`}>
                  {currentYear}년 {currentMonth}월 {editingCell.day}일 (
                  {
                    WEEKDAY_KO[
                      new Date(
                        currentYear,
                        currentMonth - 1,
                        editingCell.day
                      ).getDay()
                    ]
                  }
                  요일) 근태 상태 선택
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingCell(null);
                  setIsEditingRoleInSheet(false);
                }}
                className={`p-1.5 rounded-xl border cursor-pointer ${subtleBg}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 담당(코너) 인라인 수정창 */}
            {isEditingRoleInSheet && (
              <div className={`p-3 rounded-2xl border flex items-center gap-2 ${subtleBg}`}>
                <input
                  type="text"
                  value={roleDraftInSheet}
                  onChange={(e) => setRoleDraftInSheet(e.target.value)}
                  placeholder="담당 입력 (예: 대형, 생활, 쿠쿠, 모바일)"
                  className={`flex-1 px-3 py-1.5 rounded-xl border text-base sm:text-xs font-black ${cardBg}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateEmployeeRole(
                      editingCell.empName,
                      roleDraftInSheet
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#1B64DA] text-white text-xs font-extrabold cursor-pointer"
                >
                  저장
                </button>
              </div>
            )}

            {/* 같은 코너 동료 근무 현황 실시간 가이드 */}
            {editingCellPeerInfo && (
              <div
                className={`rounded-2xl border p-3 text-xs space-y-1 ${
                  editingCellPeerInfo.workingPeers.length === 0
                    ? isDark
                      ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                    : subtleBg
                }`}
              >
                <div className="font-black flex items-center justify-between">
                  <span>
                    같은 [{editingCellPeerInfo.cornerGroup}] 코너 근무 동료
                  </span>
                  <span className="font-mono">
                    {editingCellPeerInfo.workingPeers.length}명 근무
                  </span>
                </div>
                <div className={mutedText}>
                  {editingCellPeerInfo.workingPeers.length > 0
                    ? editingCellPeerInfo.workingPeers
                        .map((p) => `${p.name}(${p.role})`)
                        .join(', ')
                    : '⚠️ 이 직원이 쉬면 해당 코너 근무자가 0명이 됩니다!'}
                </div>
              </div>
            )}

            {/* 2x4 근태 상태 선택 그리드 */}
            <div className="grid grid-cols-2 gap-2">
              {DAY_CODE_OPTIONS.map((opt) => {
                const selected = editingCell.currentCode === opt.value;
                return (
                  <button
                    key={opt.value || 'work'}
                    type="button"
                    onClick={() =>
                      handleUpdateCellCode(
                        editingCell.empName,
                        editingCell.day,
                        opt.value
                      )
                    }
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-0.5 cursor-pointer schedule-tactile ${
                      selected
                        ? `ring-2 ${opt.activeRing} ${
                            isDark ? 'bg-slate-800 border-slate-600' : 'bg-[#EFF6FF] border-[#1B64DA]'
                          }`
                        : subtleBg
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-black border ${opt.chipCls}`}
                      >
                        {opt.shortLabel}
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />}
                    </div>
                    <span className="text-xs font-black mt-1">{opt.label}</span>
                    <span className={`text-[11.5px] font-medium ${mutedText}`}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 하단 부가 액션 (동료 비교 담기 / 직원 줄 삭제) */}
            <div className={`pt-2 border-t flex items-center justify-between gap-2 ${isDark ? "border-slate-800" : "border-[#E5E8EB]"}`}>
              <button
                type="button"
                onClick={() => {
                  toggleCompareEmployee(editingCell.empName);
                  setIsSwapPanelOpen(true);
                  setEditingCell(null);
                  if (activeView === 'today' || activeView === 'calendar') {
                    setActiveView('full');
                  }
                }}
                className={`px-3 py-2 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer ${subtleBg}`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>맞교대 비교 대상에 담기</span>
              </button>

              <button
                type="button"
                onClick={() => handleDeleteEmployeeRow(editingCell.empName)}
                className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-[#E60012] hover:text-white text-[#E60012] dark:text-rose-400 text-xs font-black flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>직원 줄 삭제</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 신규 직원 추가 모달 ==================== */}
      {isAddStaffOpen && (
        <div
          className="fixed inset-0 z-60 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setIsAddStaffOpen(false)}
        >
          <div
            className={`w-full max-w-sm rounded-[20px] border border-t-[3px] border-t-[#E60012] p-5 shadow-2xl space-y-4 schedule-sheet-enter ${cardBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#059669]" />
                <span>{currentMonth}월 신규 직원 행 추가</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddStaffOpen(false)}
                className={`p-1 rounded-lg cursor-pointer ${mutedText}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">성명</label>
                <input
                  type="text"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="예: 홍길동"
                  className={`w-full px-3.5 py-2 rounded-xl border text-base sm:text-xs font-bold ${subtleBg}`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">담당 코너/직책</label>
                <input
                  type="text"
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value)}
                  placeholder="예: 대형, 생활, 주방, 쿠쿠, 모바일, 점장"
                  className={`w-full px-3.5 py-2 rounded-xl border text-base sm:text-xs font-bold ${subtleBg}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddStaffOpen(false)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${subtleBg}`}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleAddStaffMember}
                className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                명단에 추가
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 저장된 휴무표 삭제 / 관리 모달 ==================== */}
      {isDeleteModalOpen && (
        <div
          className="fixed inset-0 z-60 bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          onClick={() => setIsDeleteModalOpen(false)}
        >
          <div
            className={`w-full max-w-lg rounded-[20px] shadow-2xl border border-t-[3px] border-t-[#E60012] overflow-hidden schedule-sheet-enter ${cardBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${headerBg}`}
            >
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-[#E60012]" />
                <h3 className="font-extrabold text-base">저장된 휴무표 관리 및 삭제</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className={`p-1 rounded-lg cursor-pointer ${mutedText}`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className={`p-4 rounded-2xl border space-y-2.5 ${subtleBg}`}>
                <div className={`text-xs font-bold ${mutedText}`}>
                  현재 조회 중인 월 ({currentYearMonth.replace('-', '.')})
                </div>
                <button
                  type="button"
                  disabled={!schedules[currentYearMonth]}
                  onClick={() => handleDeleteMonth(currentYearMonth)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-[#E60012] hover:text-white text-[#E60012] dark:text-rose-400 border border-rose-500/30 disabled:opacity-40 text-xs font-extrabold cursor-pointer transition-colors"
                >
                  현재 보고 있는 {currentYear}년 {currentMonth}월 휴무표 삭제
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-extrabold flex items-center justify-between">
                  <span>저장된 월별 목록 ({savedYearMonths.length}개)</span>
                  <span className={`text-[11.5px] font-normal ${mutedText}`}>
                    개별 삭제 가능
                  </span>
                </div>
                {savedYearMonths.length === 0 ? (
                  <div className={`text-xs text-center py-4 rounded-xl ${subtleBg} ${mutedText}`}>
                    저장된 휴무표가 없습니다.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {savedYearMonths.map((ym) => (
                      <div
                        key={ym}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${subtleBg}`}
                      >
                        <div className="font-extrabold flex items-center gap-2 font-mono tabular-nums">
                          <span>📅 {ym.replace('-', '.')}</span>
                          <span className={`text-[11.5px] font-sans font-medium ${mutedText}`}>
                            ({schedules[ym]?.employees?.length || 0}명 등록)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMonth(ym)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-[#E60012] hover:text-white text-[#E60012] dark:text-rose-400 text-xs font-bold cursor-pointer transition-colors"
                        >
                          삭제
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={`pt-3 border-t ${isDark ? "border-slate-800" : "border-[#E5E8EB]"}`}>
                <button
                  type="button"
                  onClick={handleDeleteAllSchedules}
                  className="w-full py-2.5 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white font-extrabold text-xs cursor-pointer shadow-2xs"
                >
                  저장된 전체 휴무표 초기화
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
};
