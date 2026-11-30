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
  getShortHolidayBadge,
  HOLIDAY_NAMES_BY_MONTH,
  isOffDayCode,
  WEEKDAY_KO,
} from './scheduleEngine';

import { ScheduleFloatingDialogs, ScheduleMatrixViews } from './ScheduleMatrixAndDialogs';

export const ScheduleModalBody: React.FC<{ ctx: Record<string, any> }> = ({ ctx }) => {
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
    <div
      className="schedule-pro-modal fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-3 no-print"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-[1460px] h-[96dvh] sm:h-auto sm:max-h-[94dvh] rounded-t-[20px] sm:rounded-[20px] border border-t-[3px] border-t-[#E60012] shadow-2xl flex flex-col overflow-hidden schedule-modal-enter ${shellBg}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 숨김 파일 업로드 input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.xlsx,.xls,.csv"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* ==================== 1) 슬림 2단 커맨드 헤더 ==================== */}
        <div className={`px-3.5 sm:px-6 pt-3 pb-2.5 border-b shrink-0 ${headerBg}`}>
          {/* Row 1: 타이틀 + 월 선택기 + 내 이름 칩 + 액션 도구 모음 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* 좌측: 브랜드 아이콘 + 타이틀 + 월 네비게이터 */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-wrap">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  isDark
                    ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                    : 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]'
                }`}
              >
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>

              <div className="min-w-0 mr-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[15px] sm:text-[17px] font-extrabold tracking-tight truncate">
                    경기광주점 근무·휴무 스튜디오
                  </h2>
                  {isCurrentMonthRegistered && (
                    <span
                      className={`hidden md:inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-bold tabular-nums ${
                        isDark
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                          : 'bg-emerald-50 text-[#059669] border border-emerald-200'
                      }`}
                    >
                      {monthData.employees.length}명 등록됨
                    </span>
                  )}
                </div>
                <p className={`text-[11.5px] font-medium hidden lg:block ${mutedText}`}>
                  주간 브리핑 · 개인 달력(.ics) · 빠른 페인트 편집 · 맞교대 시뮬레이터
                </p>
              </div>

              {/* 컴팩트 월 선택기 ([◀] 2026.11 ▼ [▶]) */}
              <div className="relative">
                <div
                  className={`inline-flex items-center rounded-xl border p-0.5 ${
                    isDark
                      ? 'bg-slate-800 border-slate-700'
                      : 'bg-[#F8FAFC] border-[#D1D6DB] shadow-2xs'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleMoveMonth(-1)}
                    title="이전 달"
                    className={`p-1.5 rounded-lg cursor-pointer schedule-tactile ${
                      isDark ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-[#E5E8EB] text-[#4E5968]'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    ref={monthPickerBtnRef}
                    type="button"
                    onClick={() => setIsMonthPickerOpen((v) => !v)}
                    className="px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-extrabold font-mono tabular-nums flex items-center gap-1 cursor-pointer"
                  >
                    <span>
                      {currentYear}.{String(currentMonth).padStart(2, '0')}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-65" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveMonth(1)}
                    title="다음 달"
                    className={`p-1.5 rounded-lg cursor-pointer schedule-tactile ${
                      isDark ? 'hover:bg-slate-700 text-slate-200' : 'hover:bg-[#E5E8EB] text-[#4E5968]'
                    }`}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 저장된 달 빠른 선택 팝오버 */}
                <ViewportSafePopover
                  isOpen={isMonthPickerOpen}
                  onClose={() => setIsMonthPickerOpen(false)}
                  anchorRef={monthPickerBtnRef}
                  preferredWidth={256}
                  align="start"
                  mobileFullWidth
                  className={`rounded-2xl border p-3 shadow-xl ${cardBg}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11.5px] font-extrabold">📂 저장된 휴무표 월 선택</span>
                    <button
                      type="button"
                      onClick={() => setIsMonthPickerOpen(false)}
                      className={`p-0.5 rounded cursor-pointer ${mutedText}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {savedYearMonths.length === 0 ? (
                    <p className={`text-xs py-2 ${mutedText}`}>
                      아직 업로드된 휴무표가 없습니다.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {savedYearMonths.map((ym) => {
                        const active = ym === currentYearMonth;
                        return (
                          <button
                            key={ym}
                            type="button"
                            onClick={() => handleSelectYearMonth(ym)}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold font-mono tabular-nums border flex items-center justify-between cursor-pointer schedule-tactile ${
                              active
                                ? isDark
                                  ? 'bg-[#60A5FA] text-[#0B1120] border-[#60A5FA]'
                                  : 'bg-[#191F28] text-white border-[#191F28]'
                                : isDark
                                ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                                : 'bg-[#F8FAFC] border-[#E5E8EB] hover:bg-[#F2F4F6]'
                            }`}
                          >
                            <span>{ym.replace('-', '.')}</span>
                            {active && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleJumpToToday();
                      setIsMonthPickerOpen(false);
                    }}
                    className={`mt-2 w-full py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                      isDark
                        ? 'bg-blue-500/15 hover:bg-blue-500/25 border-blue-500/30 text-blue-300'
                        : 'bg-[#EFF6FF] hover:bg-blue-100/70 border-[#BFDBFE] text-[#1B64DA]'
                    }`}
                  >
                    오늘 날짜로 즉시 이동
                  </button>
                </ViewportSafePopover>
              </div>
            </div>

            {/* 우측: 내 이름 칩 + 테마 토글 + 업로드 + 내보내기 + 삭제 + 닫기 */}
            <div className="flex items-center gap-1.5 flex-wrap ml-auto">
              {/* 내 이름 프로필 칩 */}
              <button
                type="button"
                onClick={() => {
                  window.history.pushState({ appGuard: true }, '');
                  setIsEditingName((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                  savedName
                    ? isDark
                      ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                      : 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]'
                    : 'bg-[#1B64DA] text-white border-[#1B64DA]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{savedName ? `${savedName}님` : '내 이름 설정'}</span>
              </button>

              {/* Undo 되돌리기 버튼 (히스토리 있을 때 노출) */}
              {undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  title={`되돌리기 (${undoStack[undoStack.length - 1].label})`}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-blue-300 border-slate-700'
                      : 'bg-white hover:bg-[#F2F4F6] text-[#191F28] border-[#D1D6DB]'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">되돌리기</span>
                </button>
              )}

              {/* 내보내기 / 공유 드롭다운 */}
              <div className="relative">
                <button
                  ref={exportMenuBtnRef}
                  type="button"
                  onClick={() => setIsExportMenuOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      : 'bg-white hover:bg-[#F2F4F6] text-[#191F28] border-[#D1D6DB]'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="sm:hidden">공유</span><span className="hidden sm:inline">공유·내보내기</span>
                </button>

                <ViewportSafePopover
                  isOpen={isExportMenuOpen}
                  onClose={() => setIsExportMenuOpen(false)}
                  anchorRef={exportMenuBtnRef}
                  preferredWidth={272}
                  align="end"
                  mobileFullWidth
                  className={`rounded-2xl border p-2 shadow-2xl space-y-1 ${cardBg}`}
                >
                  <button
                    type="button"
                    onClick={handleCopyKakaoBriefing}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-extrabold flex items-center gap-2.5 cursor-pointer ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F2F4F6]'
                    }`}
                  >
                    <Copy className="w-4 h-4 text-[#1B64DA] shrink-0" />
                    <div>
                      <div>카톡 일일 근무브리핑 복사</div>
                      <div className={`text-[11.5px] font-medium ${mutedText}`}>
                        {currentMonth}/{currentDay} 코너별 근무·휴무 명단
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadIcs()}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-extrabold flex items-center gap-2.5 cursor-pointer ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F2F4F6]'
                    }`}
                  >
                    <CalendarDays className="w-4 h-4 text-[#059669] shrink-0" />
                    <div>
                      <div>스마트폰 캘린더(.ics) 등록</div>
                      <div className={`text-[11.5px] font-medium ${mutedText}`}>
                        아이폰·갤럭시 기본 달력에 휴무 추가
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-extrabold flex items-center gap-2.5 cursor-pointer ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F2F4F6]'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#059669] shrink-0" />
                    <div>
                      <div>엑셀(.xlsx) 파일 다운로드</div>
                      <div className={`text-[11.5px] font-medium ${mutedText}`}>
                        연차합계·일자별 근무인원 포함
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isExportingImage}
                    onClick={handleExportPng}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-extrabold flex items-center gap-2.5 cursor-pointer disabled:opacity-50 ${
                      isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F2F4F6]'
                    }`}
                  >
                    <ImageIcon className="w-4 h-4 text-[#1B64DA] shrink-0" />
                    <div>
                      <div>현재 화면 이미지(.png) 저장</div>
                      <div className={`text-[11.5px] font-medium ${mutedText}`}>
                        단톡방 공유용 고해상도 캡처
                      </div>
                    </div>
                  </button>
                </ViewportSafePopover>
              </div>



              {/* 닫기 */}
              <button
                type="button"
                onClick={onClose}
                aria-label="휴무표 닫기"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                  isDark
                    ? 'bg-slate-800 hover:bg-[#E60012] text-slate-200 hover:text-white border-slate-700'
                    : 'bg-[#F2F4F6] hover:bg-[#E60012] hover:text-white text-[#4E5968] border-[#E5E8EB]'
                }`}
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">닫기</span>
              </button>
            </div>
          </div>

          {/* Row 2: 4대 뷰 슬라이딩 세그먼트 탭 + 우측 보조 실행 버튼 */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div
              className={`grid grid-cols-4 sm:inline-flex p-1 rounded-2xl border w-full sm:w-auto ${
                isDark
                  ? 'bg-[#0B1120] border-slate-800'
                  : 'bg-[#F2F4F6] border-[#E5E8EB]'
              }`}
            >
              {VIEW_TABS.map((tab) => {
                const active = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id !== 'today' && activeView === 'today') {
                        window.history.pushState({ appGuard: true }, '');
                      }
                      setActiveView(tab.id);
                    }}
                    className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer schedule-tab-btn ${
                      active
                        ? isDark
                          ? 'bg-[#60A5FA] text-[#0B1120] shadow-2xs'
                          : 'bg-[#191F28] text-white shadow-2xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-[#4E5968] hover:text-[#191F28]'
                    }`}
                  >
                    {tab.icon}
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* 우측 퀵 유틸리티 (주간표 / 전체표 활성 시 빠른 페인트 & 맞교대 비교 & 직원 추가) */}
            <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto justify-end">
              {(activeView === 'full' || activeView === 'week') && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPaintMode((v) => !v);
                      setEditingCell(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                      isPaintMode
                        ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] shadow-2xs'
                        : isDark
                        ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                        : 'bg-white text-[#191F28] border-[#D1D6DB] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    <span>{isPaintMode ? '페인트 입력 켜짐' : '빠른 페인트 편집'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsSwapPanelOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                      isSwapPanelOpen || compareNames.length > 0
                        ? isDark
                          ? 'bg-blue-500/20 text-blue-200 border-blue-400/40'
                          : 'bg-[#1B64DA] text-white border-[#1B64DA]'
                        : isDark
                        ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                        : 'bg-white text-[#191F28] border-[#D1D6DB] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>
                      맞교대·비교{compareNames.length > 0 ? `(${compareNames.length})` : ''}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAddStaffOpen(true)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                      isDark
                        ? 'bg-slate-800 text-emerald-300 border-slate-700 hover:bg-slate-700'
                        : 'bg-white text-[#059669] border-[#D1D6DB] hover:bg-emerald-50'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>직원 추가</span>
                  </button>
                </>
              )}


            </div>
          </div>
        </div>

        {/* ==================== 내 이름 원터치 설정 드로어 바 ==================== */}
        {isEditingName && (
          <div
            className={`px-4 sm:px-6 py-3 border-b space-y-2.5 shrink-0 ${
              isDark
                ? 'bg-slate-900/90 border-slate-800 text-slate-100'
                : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                <Sparkles className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                <span>
                  내 이름 1회 선택 (메인 홈 휴무 카운트다운·내 달력·표 상단 고정에 자동 연동됩니다)
                </span>
              </div>
              {savedName && (
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className={`text-xs font-bold cursor-pointer ${mutedText}`}
                >
                  닫기
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveUserName();
                }}
                placeholder="직원 이름 입력 (예: 홍길동)"
                className={`px-3.5 py-1.5 rounded-xl border text-base sm:text-xs font-extrabold w-48 sm:w-56 focus:outline-none ${
                  isDark
                    ? 'bg-[#0B1120] border-slate-700 text-white placeholder:text-slate-500'
                    : 'bg-white border-[#D1D6DB] text-[#191F28] placeholder:text-[#8B95A1]'
                }`}
              />
              <button
                type="button"
                onClick={() => handleSaveUserName()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-xl bg-[#1B64DA] hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer schedule-tactile"
              >
                <Save className="w-3.5 h-3.5" />
                <span>저장</span>
              </button>
              <span className={`text-[11.5px] font-bold ${mutedText}`}>
                {dynamicStaffRoster.length > 0
                  ? '아래 명단 칩을 누르면 즉시 반영됩니다:'
                  : '구글 시트 연동 또는 월간 휴무표 업로드 시 직원 칩이 자동 생성됩니다.'}
              </span>
            </div>

            {dynamicStaffRoster.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {dynamicStaffRoster.map((emp) => {
                  const selected = savedName === emp.name;
                  return (
                    <button
                      key={emp.name}
                      type="button"
                      onClick={() => handleSaveUserName(emp.name)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-extrabold border cursor-pointer schedule-tactile ${
                        selected
                          ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] shadow-2xs'
                          : isDark
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                          : 'bg-white hover:bg-[#F2F4F6] text-[#191F28] border-[#D1D6DB]'
                      }`}
                    >
                      {emp.name}{' '}
                      <span className="text-[11.5px] opacity-75">({emp.role})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== 빠른 페인트(연속 입력) 툴바 ==================== */}
        {isPaintMode && (activeView === 'full' || activeView === 'week') && (
          <div
            className={`px-4 sm:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
              isDark
                ? 'bg-slate-900/90 border-slate-700 text-slate-100'
                : 'bg-[#F8FAFC] border-[#D1D6DB] text-[#191F28]'
            }`}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#191F28] text-white text-xs font-black">
                <Paintbrush className="w-3.5 h-3.5" />
                도장 선택 후 표의 날짜 칸을 터치하세요:
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {DAY_CODE_OPTIONS.map((opt) => {
                  const active = paintCode === opt.value;
                  return (
                    <button
                      key={opt.value || 'work'}
                      type="button"
                      onClick={() => setPaintCode(opt.value)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${
                        opt.chipCls
                      } ${
                        active
                          ? (isDark ? 'ring-2 ring-offset-1 ring-white scale-105' : 'ring-2 ring-offset-1 ring-slate-900 scale-105')
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPaintMode(false)}
              className="px-3 py-1 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer"
            >
              페인트 종료
            </button>
          </div>
        )}

        {/* ==================== 동료 휴무 비교 & 맞교대 시뮬레이터 패널 ==================== */}
        {isSwapPanelOpen && (activeView === 'full' || activeView === 'week') && (
          <div
            className={`px-4 sm:px-6 py-3 border-b space-y-2.5 shrink-0 ${
              isDark
                ? 'bg-slate-900/90 border-blue-500/30 text-slate-100'
                : 'bg-[#EFF6FF]/65 border-[#BFDBFE] text-[#191F28]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1B64DA] text-white text-xs font-black">
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  동료 휴무 비교 & 1:1 맞교대 시뮬레이터
                </span>
                <span className={`text-xs font-bold ${mutedText}`}>
                  비교할 직원 2명을 선택하면 겹치는 휴무일과 맞교대 가능한 날짜를 자동 추출합니다.
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {compareNames.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompareNames([]);
                      setSwapDayA(null);
                      setSwapDayB(null);
                      if (selectedCornerFilter === 'COMPARE') {
                        setSelectedCornerFilter('ALL');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-500 cursor-pointer"
                  >
                    선택 초기화
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsSwapPanelOpen(false)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${mutedText}`}
                >
                  접기
                </button>
              </div>
            </div>

            {/* 직원 2명 빠른 토글 칩 */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {monthData.employees.map((emp) => {
                const pickedIdx = compareNames.indexOf(emp.name);
                const picked = pickedIdx !== -1;
                return (
                  <button
                    key={emp.name}
                    type="button"
                    onClick={() => toggleCompareEmployee(emp.name)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${
                      picked
                        ? 'bg-[#1B64DA] text-white border-[#1B64DA] shadow-2xs'
                        : isDark
                        ? 'bg-[#0B0E14] text-slate-300 border-white/10 hover:bg-white/10'
                        : 'bg-white text-slate-800 border-indigo-200 hover:bg-indigo-100/50'
                    }`}
                  >
                    {picked && <span className="mr-1 font-mono">{pickedIdx + 1}</span>}
                    {emp.name}
                    <span className="text-[10px] opacity-70 ml-0.5">({emp.role})</span>
                  </button>
                );
              })}
            </div>

            {/* 2명 선택 완료 시 비교 결과 & 원터치 맞교대 컨트롤 */}
            {swapComparisonAnalysis && (
              <div
                className={`rounded-2xl border p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${cardBg}`}
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 flex-wrap font-black">
                    <span className="text-[#1B64DA]">
                      ① {swapComparisonAnalysis.empA.name} ({swapComparisonAnalysis.empA.role})
                    </span>
                    <span>↔</span>
                    <span className="text-emerald-500">
                      ② {swapComparisonAnalysis.empB.name} ({swapComparisonAnalysis.empB.role})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCornerFilter((prev) =>
                          prev === 'COMPARE' ? 'ALL' : 'COMPARE'
                        )
                      }
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                        selectedCornerFilter === 'COMPARE'
                          ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                          : isDark
                          ? 'bg-white/5 border-white/15 text-slate-200'
                          : 'bg-stone-100 border-stone-300 text-stone-800'
                      }`}
                    >
                      {selectedCornerFilter === 'COMPARE'
                        ? '전체 명단 다시 보기'
                        : '표에서 이 2명만 모아보기'}
                    </button>
                  </div>
                  <div className={`flex flex-wrap gap-x-4 gap-y-1 font-bold ${mutedText}`}>
                    <span>
                      🔴 함께 쉬는 날({swapComparisonAnalysis.overlapOffDays.length}일):{' '}
                      <strong className={isDark ? 'text-rose-300' : 'text-rose-600'}>
                        {swapComparisonAnalysis.overlapOffDays.length > 0
                          ? swapComparisonAnalysis.overlapOffDays.map((d) => `${d}일`).join(', ')
                          : '없음'}
                      </strong>
                    </span>
                    <span>
                      🔵 {swapComparisonAnalysis.empA.name} 단독 휴무:{' '}
                      {swapComparisonAnalysis.onlyAOffDays.map((d) => `${d}일`).join(', ') || '없음'}
                    </span>
                    <span>
                      🟢 {swapComparisonAnalysis.empB.name} 단독 휴무:{' '}
                      {swapComparisonAnalysis.onlyBOffDays.map((d) => `${d}일`).join(', ') || '없음'}
                    </span>
                  </div>
                </div>

                {/* 날짜 맞교대 선택 셀렉터 */}
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <select
                    value={swapDayA ?? ''}
                    onChange={(e) =>
                      setSwapDayA(e.target.value ? Number(e.target.value) : null)
                    }
                    className={`px-2.5 py-1.5 rounded-xl border text-base sm:text-xs font-black ${subtleBg}`}
                  >
                    <option value="">
                      {swapComparisonAnalysis.empA.name} 휴무일 선택
                    </option>
                    {swapComparisonAnalysis.onlyAOffDays.map((d) => (
                      <option key={d} value={d}>
                        {currentMonth}/{d}일 ({swapComparisonAnalysis.empA.days[String(d)]})
                      </option>
                    ))}
                  </select>

                  <span className="text-xs font-black">⇄</span>

                  <select
                    value={swapDayB ?? ''}
                    onChange={(e) =>
                      setSwapDayB(e.target.value ? Number(e.target.value) : null)
                    }
                    className={`px-2.5 py-1.5 rounded-xl border text-base sm:text-xs font-black ${subtleBg}`}
                  >
                    <option value="">
                      {swapComparisonAnalysis.empB.name} 휴무일 선택
                    </option>
                    {swapComparisonAnalysis.onlyBOffDays.map((d) => (
                      <option key={d} value={d}>
                        {currentMonth}/{d}일 ({swapComparisonAnalysis.empB.days[String(d)]})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={!swapDayA || !swapDayB}
                    onClick={handleExecuteMutualSwap}
                    className="px-3.5 py-2 sm:py-1.5 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] disabled:opacity-40 text-white text-xs font-black cursor-pointer schedule-tactile"
                  >
                    ⇄ 맞교대 즉시 적용
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 3) 메인 본문 스크롤 스테이지 ==================== */}
        <div
          ref={exportCaptureRef}
          className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4"
        >
          {/* 미등록 월 안내 배너 (일일 브리핑 외 뷰 상단) */}
          {!isCurrentMonthRegistered && activeView !== 'today' && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                isDark
                  ? 'bg-slate-900/80 border-slate-700 text-slate-200'
                  : 'bg-[#F8FAFC] border-[#D1D6DB] text-[#191F28]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#1B64DA] shrink-0" />
                <div>
                  <div className="font-black text-xs sm:text-sm">
                    {currentYear}년 {currentMonth}월 휴무표가 아직 업로드되지 않았습니다.
                  </div>
                  <div className="text-[11px] opacity-80 font-medium">
                    비공개 구글 시트에 해당 월 휴무표가 등록되면 자동으로 동기화됩니다.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* [VIEW 1] 👥 일일 브리핑 (7일 미니 날짜 스트립 + 코너 공백 감지 + 카드) */}
          {/* ===================================================================== */}
          {activeView === 'today' &&
            (!isCurrentMonthRegistered ? (
              <div
                className={`rounded-3xl border-2 border-dashed p-8 sm:p-14 text-center flex flex-col items-center justify-center gap-4 ${
                  isDark
                    ? 'bg-[#131C2E] border-blue-500/30'
                    : 'bg-white border-[#BFDBFE]'
                }`}
              >
                <div
                  className={`w-16 h-16 rounded-3xl flex items-center justify-center shadow-xs ${
                    isDark
                      ? 'bg-blue-500/15 text-blue-300'
                      : 'bg-[#EFF6FF] text-[#1B64DA]'
                  }`}
                >
                  <Calendar className="w-8 h-8" />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h3 className="text-base sm:text-xl font-black">
                    {currentYear}년 {currentMonth}월 휴무표가 아직 비어 있습니다
                  </h3>
                  <p className={`text-xs sm:text-sm font-medium leading-relaxed ${mutedText}`}>
                    비공개 구글 시트에 해당 월 휴무표가 업로드되면 자동으로 반영됩니다.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => setActiveView('full')}
                    className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-black border cursor-pointer schedule-tactile ${subtleBg}`}
                  >
                    <Table2 className="w-4 h-4" />
                    <span>빈 표에서 직접 입력하기</span>
                  </button>
                </div>
                {selectedDayCrmEvents.length > 0 && (
                  <div className="w-full max-w-lg mt-2 rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/70 dark:bg-slate-900 p-3 text-left space-y-1.5">
                    <div className="text-xs font-extrabold text-[#1B64DA] dark:text-blue-300">
                      오늘({currentMonth}/{currentDay}) 예정된 내 고객 배송·재연락 ({selectedDayCrmEvents.length}건)
                    </div>
                    {selectedDayCrmEvents.map((ev, idx) => (
                      <button
                        key={`${ev.customer.id}-${idx}`}
                        type="button"
                        onClick={() => onOpenCrmCustomer?.(ev.customer.id)}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between text-xs font-bold cursor-pointer"
                      >
                        <span className="truncate">
                          [{ev.type === 'delivery' ? '배송' : '재연락'}] {ev.customer.name} · {ev.customer.items}
                        </span>
                        <span className="text-[#1B64DA] dark:text-blue-300 font-extrabold shrink-0 ml-2">
                          CRM 열기 →
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* (1) 7일 인터랙티브 주간 날짜 스트립 (월~일 원터치 조회) */}
                <div className={`rounded-2xl border p-3 sm:p-4 shadow-2xs space-y-3 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMoveDay(-7)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${subtleBg}`}
                      >
                        ◀ 지난주
                      </button>
                      <button
                        type="button"
                        onClick={handleJumpToToday}
                        className={`px-3 py-1 rounded-xl text-xs font-black cursor-pointer schedule-tactile ${
                          isSelectedToday
                            ? isDark
                              ? 'bg-[#60A5FA] text-[#0B1120]'
                              : 'bg-[#1B64DA] text-white'
                            : `${subtleBg} border`
                        }`}
                      >
                        오늘 ({todayReal.getMonth() + 1}/{todayReal.getDate()})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveDay(7)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${subtleBg}`}
                      >
                        다음주 ▶
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-black">
                      <span className={`px-2.5 py-1 rounded-full border font-mono ${isDark ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" : "bg-emerald-50 text-emerald-800 border-emerald-200"}`}>
                        근무 {monthData.employees.length - restingList.length}명
                      </span>
                      <span className={`px-2.5 py-1 rounded-full border font-mono ${isDark ? "bg-rose-500/15 text-rose-300 border-rose-400/30" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
                        휴무·연차·교육 {restingList.length}명
                      </span>
                    </div>
                  </div>

                  {/* 월~일 7개 날짜 카드 그리드 */}
                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                    {currentWeekDates.map((item) => {
                      const isSelected =
                        item.date.getFullYear() === currentYear &&
                        item.date.getMonth() + 1 === currentMonth &&
                        item.date.getDate() === currentDay;
                      const isTodayItem =
                        item.date.getFullYear() === todayReal.getFullYear() &&
                        item.date.getMonth() === todayReal.getMonth() &&
                        item.date.getDate() === todayReal.getDate();
                      const holidayName =
                        HOLIDAY_NAMES_BY_MONTH[item.yearMonth]?.[item.day];
                      const isRedDay = item.dow === 0 || Boolean(holidayName);
                      const specialKind = getDaySpecialKind(
                        item.yearMonth,
                        item.day,
                        item.dow
                      );

                      return (
                        <button
                          key={item.date.toISOString()}
                          type="button"
                          onClick={() => setSelectedDate(new Date(item.date))}
                          className={`relative rounded-2xl p-2 sm:p-2.5 border text-center flex flex-col items-center justify-between gap-1 cursor-pointer schedule-tactile ${
                            isSelected
                              ? isDark
                                ? 'bg-sky-400 text-slate-950 border-sky-300 shadow-md'
                                : 'bg-[#191F28] text-white border-[#191F28] shadow-md'
                              : specialKind === 'holiday'
                              ? isDark
                                ? 'bg-rose-500/20 hover:bg-rose-500/28 border-rose-400/35'
                                : 'bg-rose-100/90 hover:bg-rose-200/80 border-rose-300'
                              : specialKind === 'sunday'
                              ? isDark
                                ? 'bg-rose-500/14 hover:bg-rose-500/22 border-rose-400/25'
                                : 'bg-rose-50/95 hover:bg-rose-100/85 border-rose-200'
                              : specialKind === 'saturday'
                              ? isDark
                                ? 'bg-sky-500/14 hover:bg-sky-500/22 border-sky-400/25'
                                : 'bg-sky-50/95 hover:bg-sky-100/85 border-sky-200'
                              : isDark
                              ? 'bg-[#1B2230]/80 hover:bg-[#232C3E] border-white/10'
                              : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] border-[#E5E8EB]'
                          } ${!item.isSameMonth ? 'opacity-60' : ''}`}
                        >
                          <span
                            className={`text-[10px] sm:text-xs font-extrabold ${
                              isSelected
                                ? 'opacity-90'
                                : isRedDay
                                ? 'text-rose-500'
                                : item.dow === 6
                                ? 'text-sky-500'
                                : mutedText
                            }`}
                          >
                            {WEEKDAY_KO[item.dow]}
                            {isTodayItem && '·오늘'}
                          </span>

                          <span className="text-sm sm:text-lg font-black font-mono leading-none">
                            {item.day}
                          </span>

                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            {item.isRegistered ? (
                              <span
                                className={`text-[10px] font-black font-mono px-1.5 py-0.5 rounded-full ${
                                  isSelected
                                    ? isDark
                                      ? 'bg-slate-950/15 text-slate-950'
                                      : 'bg-white/20 text-white'
                                    : isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {item.workingCount}명
                              </span>
                            ) : (
                              <span className="text-[10px] opacity-50">-</span>
                            )}
                            {item.hasVacancy && (
                              <span
                                title="코너 공백 주의"
                                className="w-2 h-2 rounded-full bg-rose-500 inline-block"
                              />
                            )}
                            {isOffDayCode(item.myCode) && (
                              <span
                                title={`내 휴무 (${item.myCode})`}
                                className="w-2 h-2 rounded-full bg-amber-400 inline-block"
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* (2) 코너 공백 자동 감지 경고 배너 */}
                {todayVacancies.length > 0 && (
                  <div
                    className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${
                      isDark
                        ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                        : 'bg-rose-50 border-rose-300 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      <span>
                        코너 공백 알림: {currentMonth}월 {currentDay}일({selectedWeekday})에{' '}
                        <u className="underline-offset-4">
                          [{todayVacancies.join(', ')}]
                        </u>{' '}
                        근무자가 0명입니다.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('full');
                        setIsSwapPanelOpen(true);
                      }}
                      className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer schedule-tactile"
                    >
                      맞교대 시뮬레이터 열기
                    </button>
                  </div>
                )}

                {/* (3) 내 스케줄 브리핑 스트립 (내 이름 설정 시) */}
                {myEmployee && (
                  <div
                    className={`rounded-2xl border p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${
                      isDark
                        ? 'bg-slate-900/80 border-blue-500/30'
                        : 'bg-[#EFF6FF]/70 border-[#BFDBFE]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${
                          isDark
                            ? 'bg-[#60A5FA] text-[#0B1120]'
                            : 'bg-[#1B64DA] text-white'
                        }`}
                      >
                        {myEmployee.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black">
                            {myEmployee.name}님 ({myEmployee.role})
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                              isOffDayCode(myTodayCode)
                                ? 'bg-rose-500 text-white'
                                : myTodayCode
                                ? 'bg-sky-500 text-white'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {currentMonth}/{currentDay}({selectedWeekday}):{' '}
                            {myTodayCode === 'O'
                              ? '정기 휴무(O)'
                              : myTodayCode === '연차'
                              ? '연차 휴무'
                              : myTodayCode === 'V'
                              ? '휴가(V)'
                              : myTodayCode === '출휴'
                              ? '출산 휴가(출휴)'
                              : myTodayCode === '사가'
                              ? '사규 휴가(사가)'
                              : myTodayCode
                              ? myTodayCode
                              : '정상 근무'}
                          </span>
                        </div>
                        <div className={`text-xs font-bold mt-1 flex items-center gap-1.5 flex-wrap ${mutedText}`}>
                          <span>
                            남은 이번 달 휴무{' '}
                            <strong className={isDark ? 'text-blue-300' : 'text-[#1B64DA]'}>
                              {myRemainingOffDays.length}일
                            </strong>
                          </span>
                          {myRemainingOffDays.slice(0, 6).map((d) => (
                            <button
                              key={d.day}
                              type="button"
                              onClick={() =>
                                setSelectedDate(
                                  new Date(currentYear, currentMonth - 1, d.day)
                                )
                              }
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-black font-mono border cursor-pointer ${
                                d.day === currentDay
                                  ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                                  : subtleBg
                              }`}
                            >
                              {d.day}일({d.code})
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCalendarTargetName(myEmployee.name);
                        setActiveView('calendar');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${subtleBg}`}
                    >
                      내 월간 달력 보기 →
                    </button>
                  </div>
                )}

                {/* 선택 날짜의 내 고객 배송 · 재연락 연동 스트립 */}
                {selectedDayCrmEvents.length > 0 && (
                  <div
                    className={`rounded-2xl border p-3.5 space-y-2 ${
                      myEmployee && isOffDayCode(myTodayCode)
                        ? isDark
                          ? 'bg-rose-950/30 border-rose-500/40'
                          : 'bg-[#FFF1F2] border-[#FECDD3]'
                        : isDark
                        ? 'bg-slate-900/80 border-slate-800'
                        : 'bg-white border-[#E5E8EB]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#1B64DA] text-white text-[11px]">
                          고객 일정 {selectedDayCrmEvents.length}건
                        </span>
                        <span>
                          {currentMonth}월 {currentDay}일({selectedWeekday}) 내 고객 배송 · 재연락
                        </span>
                      </span>
                      {myEmployee && isOffDayCode(myTodayCode) && (
                        <span className="text-[11px] font-extrabold text-[#E60012] dark:text-rose-300">
                          내 휴무일({myTodayCode})과 겹침 · 사전 해피콜 권장
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {selectedDayCrmEvents.map((ev, idx) => (
                        <button
                          key={`${ev.customer.id}-today-${idx}`}
                          type="button"
                          onClick={() => onOpenCrmCustomer?.(ev.customer.id)}
                          className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 text-xs cursor-pointer ${subtleBg}`}
                        >
                          <span className="font-bold truncate">
                            <strong className="text-[#1B64DA] dark:text-blue-300 mr-1">
                              [{ev.type === 'delivery' ? '배송' : '재연락'}]
                            </strong>
                            {ev.customer.name} · {ev.customer.items || '품목 미입력'}
                          </span>
                          <span className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-300 shrink-0">
                            상세 →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* (4) 좌측 7칸 오늘 근무자(코너별) + 우측 5칸 오늘 휴무·연차·교육자 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                    <div className={`flex items-center justify-between border-b pb-2.5 ${isDark ? "border-slate-800" : "border-[#E5E8EB]"}`}>
                      <h3 className="text-sm sm:text-base font-black flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                        <span>
                          {currentMonth}월 {currentDay}일({selectedWeekday}) 근무자 명단
                        </span>
                      </h3>
                      <span className={`text-xs font-bold ${mutedText}`}>
                        이름 터치 시 상태 즉시 변경
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {CORNER_GROUP_ORDER.map((groupTitle) => {
                        const list = workingByGroup[groupTitle] || [];
                        const isEmptyCorner = list.length === 0;
                        return (
                          <div
                            key={groupTitle}
                            className={`rounded-2xl border p-3 space-y-2 ${
                              isEmptyCorner
                                ? isDark
                                  ? 'bg-rose-950/30 border-rose-500/40'
                                  : 'bg-rose-50/70 border-rose-300'
                                : subtleBg
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black">{groupTitle}</span>
                              <span
                                className={`text-[11px] font-black font-mono px-2 py-0.5 rounded-full ${
                                  isEmptyCorner
                                    ? 'bg-rose-500 text-white'
                                    : isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {isEmptyCorner ? '0명 공백' : `${list.length}명`}
                              </span>
                            </div>

                            {isEmptyCorner ? (
                              <p className="text-xs font-bold text-rose-500">
                                해당 코너 근무자가 없습니다.
                              </p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {list.map((emp) => {
                                  const isMe = emp.name === savedName;
                                  const fullEmp = monthData.employees.find(
                                    (e) => e.name === emp.name
                                  );
                                  return (
                                    <button
                                      key={emp.name}
                                      type="button"
                                      onClick={() =>
                                        fullEmp &&
                                        handleCellInteraction(fullEmp, currentDay)
                                      }
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${
                                        isMe
                                          ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-2xs'
                                          : isDark
                                          ? 'bg-[#121722] hover:bg-white/10 text-slate-100 border-white/10'
                                          : 'bg-white hover:bg-[#EFF6FF] text-[#191F28] border-[#E5E8EB]'
                                      }`}
                                    >
                                      <span>{emp.name}</span>
                                      <span className="text-[10px] opacity-65">
                                        ({emp.role})
                                      </span>
                                      {emp.code && renderCodeBadge(emp.code, 'xs')}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 우측 5칸: 휴무·연차·교육자 명단 */}
                  <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${cardBg}`}>
                    <div className={`flex items-center justify-between border-b pb-2.5 ${isDark ? "border-slate-800" : "border-[#E5E8EB]"}`}>
                      <h3 className="text-sm sm:text-base font-black flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                        <span>휴무 · 연차 · 교육 명단</span>
                      </h3>
                      <span className="text-xs font-black font-mono text-rose-500">
                        총 {restingList.length}명
                      </span>
                    </div>

                    {restingList.length === 0 ? (
                      <div className={`py-10 text-center text-xs font-bold ${mutedText}`}>
                        선택하신 날짜에는 휴무·연차·교육자가 없습니다 (전원 출근).
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {restingList.map((emp) => {
                          const isMe = emp.name === savedName;
                          const fullEmp = monthData.employees.find(
                            (e) => e.name === emp.name
                          );
                          return (
                            <button
                              key={emp.name}
                              type="button"
                              onClick={() =>
                                fullEmp && handleCellInteraction(fullEmp, currentDay)
                              }
                              className={`p-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 cursor-pointer schedule-tactile ${
                                isMe
                                  ? 'bg-amber-400/20 border-amber-400'
                                  : subtleBg
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-black truncate">
                                  {emp.name}
                                </div>
                                <div className={`text-[11px] font-bold truncate ${mutedText}`}>
                                  {emp.role}
                                </div>
                              </div>
                              {renderCodeBadge(emp.code, 'md')}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

          {/* ===================================================================== */}
          {/* [VIEW 2] 📅 내 월간 달력 (가로 스크롤 제로 7열 개인/동료 달력 + 연휴 감지) */}
          {/* ===================================================================== */}
          {activeView === 'calendar' && (
            <div className="space-y-4">
              {/* 상단 조회 대상 직원 원터치 선택 바 */}
              <div className={`rounded-2xl border p-3 sm:p-4 space-y-3 ${cardBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-black flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                    <span>직원별 월간 달력 조회</span>
                    <span className={`text-[11px] font-medium ${mutedText}`}>
                      (날짜 칸을 누르면 해당일 근무 상태를 바로 수정합니다)
                    </span>
                  </div>
                  {personalCalendarData.streaks.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-black text-[#1B64DA] dark:text-blue-400">
                        ✨ 연속 휴무:
                      </span>
                      {personalCalendarData.streaks.map((st) => (
                        <span
                          key={st.start}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-black font-mono ${
                            isDark
                              ? 'bg-blue-500/15 text-blue-300 border border-blue-400/30'
                              : 'bg-[#EFF6FF] text-[#1B64DA] border border-[#BFDBFE]'
                          }`}
                        >
                          {currentMonth}/{st.start}~{st.end}일 ({st.length}일 연속)
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {monthData.employees.map((emp) => {
                    const active =
                      personalCalendarData.targetEmp?.name === emp.name;
                    const isMe = emp.name === savedName;
                    return (
                      <button
                        key={emp.name}
                        type="button"
                        onClick={() => setCalendarTargetName(emp.name)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-black border cursor-pointer schedule-tactile ${
                          active
                            ? isDark
                              ? 'bg-sky-400 text-slate-950 border-sky-300 shadow-xs'
                              : 'bg-[#191F28] text-white border-[#191F28] shadow-xs'
                            : isDark
                            ? 'bg-[#1B2230] text-slate-300 border-white/10 hover:bg-white/10'
                            : 'bg-[#F8FAFC] text-[#191F28] border-[#E5E8EB] hover:bg-[#F2F4F6]'
                        }`}
                      >
                        {isMe ? `⭐ ${emp.name}` : emp.name}
                        <span className="text-[10px] opacity-70 ml-1">
                          ({emp.role})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 월간 4대 요약 지표 미니 카드 */}
                {personalCalendarData.stats && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div className={`rounded-xl border p-2.5 ${subtleBg}`}>
                      <div className={`text-[11px] font-bold ${mutedText}`}>
                        {isCurrentMonthRegistered ? '정상 근무 예정' : '근무표 상태'}
                      </div>
                      <div className={`text-base sm:text-lg font-black font-mono ${isCurrentMonthRegistered ? 'text-emerald-500' : mutedText}`}>
                        {isCurrentMonthRegistered ? `${personalCalendarData.stats.workDays}일` : '미등록'}
                      </div>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${subtleBg}`}>
                      <div className={`text-[11px] font-bold ${mutedText}`}>
                        정기 휴무 (O)
                      </div>
                      <div className="text-base sm:text-lg font-black font-mono text-rose-500">
                        {personalCalendarData.stats.offO}일
                      </div>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${subtleBg}`}>
                      <div className={`text-[11px] font-bold ${mutedText}`}>
                        연차 · 휴가 (V)
                      </div>
                      <div className="text-base sm:text-lg font-black font-mono text-[#1B64DA] dark:text-blue-400">
                        {personalCalendarData.stats.annualV}일
                        {personalCalendarData.stats.half > 0 &&
                          ` (+반차 ${personalCalendarData.stats.half})`}
                      </div>
                    </div>
                    <div className={`rounded-xl border p-2.5 ${subtleBg}`}>
                      <div className={`text-[11px] font-bold ${mutedText}`}>
                        교육 · 외부회의
                      </div>
                      <div className="text-base sm:text-lg font-black font-mono text-sky-500">
                        {personalCalendarData.stats.eduMeet}일
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 7열 월간 달력 그리드 (바형 스마트폰 390px 완벽 대응) */}
              <div className={`rounded-2xl border overflow-hidden shadow-xs ${cardBg}`}>
                <div
                  className={`grid grid-cols-7 border-b text-center py-2 text-xs font-black ${
                    isDark
                      ? 'bg-[#1B2230] border-white/10'
                      : 'bg-[#F8FAFC] border-[#E5E8EB]'
                  }`}
                >
                  {WEEKDAY_KO.map((w, idx) => (
                    <div
                      key={w}
                      className={`py-0.5 rounded-md ${
                        idx === 0
                          ? isDark
                            ? 'text-rose-400 bg-rose-500/15'
                            : 'text-rose-600 bg-rose-100/80'
                          : idx === 6
                          ? isDark
                            ? 'text-sky-400 bg-sky-500/15'
                            : 'text-sky-600 bg-sky-100/80'
                          : ''
                      }`}
                    >
                      {w}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7">
                  {personalCalendarData.cells.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className={`min-h-[68px] sm:min-h-[86px] border-b border-r border-current/5 ${
                            isDark ? 'bg-[#0E121B]/50' : 'bg-slate-100/50'
                          }`}
                        />
                      );
                    }

                    const isTodayCell =
                      todayReal.getFullYear() === currentYear &&
                      todayReal.getMonth() + 1 === currentMonth &&
                      todayReal.getDate() === cell.day;
                    const isRed = cell.dow === 0 || Boolean(cell.holidayName);
                    const off = isOffDayCode(cell.code);
                    const dayWorkCount = dailySummaryMap[cell.day]?.workingCount ?? 0;
                    const cellKind = getDaySpecialKind(
                      currentYearMonth,
                      cell.day,
                      cell.dow
                    );

                    return (
                      <button
                        key={cell.day}
                        type="button"
                        onClick={() => {
                          if (personalCalendarData.targetEmp) {
                            handleCellInteraction(
                              personalCalendarData.targetEmp,
                              cell.day
                            );
                          }
                        }}
                        className={`min-h-[68px] sm:min-h-[88px] p-1.5 sm:p-2.5 border-b border-r border-current/10 flex flex-col justify-between text-left cursor-pointer transition-colors ${
                          cellKind === 'holiday'
                            ? isDark
                              ? 'bg-rose-500/[0.20] hover:bg-rose-500/[0.28]'
                              : 'bg-rose-100/90 hover:bg-rose-200/80'
                            : cellKind === 'sunday'
                            ? isDark
                              ? 'bg-rose-500/[0.13] hover:bg-rose-500/[0.20]'
                              : 'bg-rose-50/95 hover:bg-rose-100/80'
                            : cellKind === 'saturday'
                            ? isDark
                              ? 'bg-sky-500/[0.13] hover:bg-sky-500/[0.20]'
                              : 'bg-sky-50/95 hover:bg-sky-100/80'
                            : off
                            ? isDark
                              ? 'bg-amber-400/[0.08] hover:bg-amber-400/[0.15]'
                              : 'bg-amber-50/70 hover:bg-amber-100/70'
                            : isDark
                            ? 'hover:bg-white/5'
                            : 'hover:bg-[#F8FAFC]'
                        } ${
                          isTodayCell
                            ? 'ring-2 ring-inset ring-[#1B64DA]'
                            : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1 w-full">
                          <span
                            className={`text-xs sm:text-sm font-black font-mono leading-none ${
                              isRed
                                ? 'text-rose-500'
                                : cell.dow === 6
                                ? 'text-sky-500'
                                : ''
                            }`}
                          >
                            {cell.day}
                          </span>
                          {cell.inStreak && (
                            <span className={`text-[9px] font-black px-1 rounded hidden sm:inline ${isDark ? "bg-amber-400/25 text-amber-300" : "bg-amber-100 text-amber-900"}`}>
                              연휴
                            </span>
                          )}
                        </div>

                        {cell.holidayName && (
                          <div className="text-[9px] sm:text-[10px] font-bold text-rose-500 truncate w-full">
                            {cell.holidayName}
                          </div>
                        )}

                        {(() => {
                          const dayCrm = crmEventsByDay[cell.day] || [];
                          const delivN = dayCrm.filter((e) => e.type === 'delivery').length;
                          const followN = dayCrm.filter((e) => e.type === 'followup').length;
                          return (
                            <div className="mt-auto space-y-0.5 w-full">
                              {(delivN > 0 || followN > 0) && (
                                <div className="flex items-center gap-0.5 flex-wrap">
                                  {delivN > 0 && (
                                    <span className="px-1 py-0.2 rounded bg-[#1B64DA] text-white text-[9px] font-extrabold leading-tight">
                                      배송{delivN}
                                    </span>
                                  )}
                                  {followN > 0 && (
                                    <span className="px-1 py-0.2 rounded bg-[#191F28] dark:bg-slate-700 text-white text-[9px] font-extrabold leading-tight">
                                      연락{followN}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="flex items-center justify-between gap-1 w-full">
                                {cell.code ? (
                                  renderCodeBadge(cell.code, 'sm')
                                ) : isCurrentMonthRegistered ? (
                                  <span className={`text-[10px] font-semibold ${mutedText}`}>
                                    출근
                                  </span>
                                ) : (
                                  <span className={`text-[10px] opacity-40 ${mutedText}`}>
                                    -
                                  </span>
                                )}
                                {isCurrentMonthRegistered && (
                                  <span className={`text-[9px] font-mono hidden sm:inline ${mutedText}`}>
                                    매장 {dayWorkCount}명
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}


          <ScheduleMatrixViews ctx={ctx} />
        </div>

        {/* ==================== Sonner 스타일 플로팅 토스트 (Undo 지원) ==================== */}
        {notice && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-70 w-[92vw] max-w-md pointer-events-auto schedule-sheet-enter">
            <div
              className={`rounded-2xl px-4 py-3 shadow-2xl border flex items-center justify-between gap-3 text-xs font-black ${
                notice.type === 'error'
                  ? 'bg-[#E60012] text-white border-[#E60012]'
                  : isDark
                  ? 'bg-slate-800 text-slate-100 border-slate-700'
                  : 'bg-[#191F28] text-white border-slate-700'
              }`}
            >
              <span className="leading-snug">{notice.text}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {notice.canUndo && undoStack.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="px-2.5 py-1 rounded-lg bg-[#60A5FA] hover:bg-blue-300 text-[#0B1120] text-[11.5px] font-extrabold cursor-pointer"
                  >
                    ↩ 되돌리기
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>


      <ScheduleFloatingDialogs ctx={ctx} />
    </div>
  );
};
