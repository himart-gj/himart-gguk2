import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CONSULTANT_PROFILE_UPDATED_EVENT,
  loadConsultantProfile,
} from '../utils/shareQuoteCodec';
import { CustomerItem } from '../crm/types/crm';
import { getCachedCustomers } from '../crm/services/gasApi';
import * as XLSX from 'xlsx';
import {
  parseModelIncentiveExcelWithMeta,
  upsertMonthlyIncentiveSheet,
} from '../crm/utils/settlementEngine';
import { GoogleGenAI, Type } from '@google/genai';
import { toPng } from 'html-to-image';
import {
  compressImageFile,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
  generateContentWithTier1Retry,
} from '../utils/aiImageParser';
import {
  CalendarDays,
  Layers,
  Table2,
  Users,
} from 'lucide-react';
import {
  loadGitHubSyncConfig,
} from '../utils/careTableParser';
import { isFriendRestrictedMode } from '../utils/friendAccessGuard';
import {
  classifyRoleGroup,
  CORNER_GROUP_ORDER,
  DAY_CODE_OPTIONS,
  DayScheduleCode,
  detectYearMonthFromText,
  OBSOLETE_FAKE_NAMES,
  parseUniversalExcelSchedule,
  reconcileOcrEmployees,
  SCHEDULES_STORAGE_KEY,
  EmployeeMonthlySchedule,
  extractDynamicStaffRoster,
  fetchRemoteSchedules,
  formatUpdatedAtNow,
  getDaySpecialKind,
  getOrCreateMonthSchedule,
  HOLIDAY_NAMES_BY_MONTH,
  isOffDayCode,
  loadAllSchedules,
  loadSavedUserName,
  matchesKoreanQuery,
  MonthlyScheduleData,
  normalizeScheduleCode,
  parseScheduleFileForHub,
  publishSchedulesToGitHub,
  saveAllSchedules,
  saveUserName,
  SCHEDULE_UPDATED_EVENT,
  ScheduleModalProps,
  SchedulesMap,
  ScheduleViewMode,
  syncSchedulesToDevServer,
  UndoSnapshot,
  WEEKDAY_KO,
} from './scheduleEngine';
import { ScheduleModalBody } from './ScheduleModalBody';

export * from './scheduleEngine';

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  isDark: isDarkProp,
  onToggleTheme,
  customers: customersProp,
  onOpenCrmCustomer,
}) => {
  // DOM 테마 자동 감지 폴백
  const [domDark, setDomDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme') === 'dark'
      : false
  );

  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    const sync = () => {
      setDomDark(document.documentElement.getAttribute('data-theme') === 'dark');
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const isDark = isDarkProp ?? domDark;

  const handleInternalToggleTheme = () => {
    if (onToggleTheme) {
      onToggleTheme();
      return;
    }
    if (typeof document !== 'undefined') {
      const next = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('himart_ui_theme', next);
      } catch {
        // ignore
      }
      setDomDark(next === 'dark');
    }
  };

  const [schedules, setSchedules] = useState<SchedulesMap>(() => loadAllSchedules());
  const [savedName, setSavedName] = useState<string>(() => loadSavedUserName());
  const [nameInput, setNameInput] = useState<string>(() => loadSavedUserName());
  const [isEditingName, setIsEditingName] = useState<boolean>(false);

  useEffect(() => {
    const syncProfileName = () => {
      const next = loadSavedUserName();
      setSavedName(next);
      setNameInput(next);
    };
    window.addEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, syncProfileName);
    return () => window.removeEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, syncProfileName);
  }, []);

  // 4대 뷰 모드: 'today' | 'calendar' | 'week' | 'full'
  const [activeView, setActiveView] = useState<ScheduleViewMode>('today');

  // 현재 선택된 기준 날짜
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  // 내 월간 달력 뷰에서 조회 중인 대상 직원 (기본: 내 이름 또는 첫 번째 직원)
  const [calendarTargetName, setCalendarTargetName] = useState<string>('');

  // 전체/주간 표 검색 & 코너 필터 & 접힌 그룹
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCornerFilter, setSelectedCornerFilter] = useState<string>('ALL');
  const [collapsedCorners, setCollapsedCorners] = useState<Record<string, boolean>>({});
  const [showHeatmapRow, setShowHeatmapRow] = useState<boolean>(true);

  // 빠른 페인트(도장) 연속 입력 모드
  const [isPaintMode, setIsPaintMode] = useState<boolean>(false);
  const [paintCode, setPaintCode] = useState<DayScheduleCode>('O');

  // 동료 비교 & 맞교대(스왑) 시뮬레이터 상태
  const [isSwapPanelOpen, setIsSwapPanelOpen] = useState<boolean>(false);
  const [compareNames, setCompareNames] = useState<string[]>([]);
  const [swapDayA, setSwapDayA] = useState<number | null>(null);
  const [swapDayB, setSwapDayB] = useState<number | null>(null);

  // 내보내기 드롭다운 & 월 빠른 선택 드롭다운 & 직원 추가 모달
  const [isExportMenuOpen, setIsExportMenuOpen] = useState<boolean>(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState<boolean>(false);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState<boolean>(false);
  const [newStaffName, setNewStaffName] = useState<string>('');
  const [newStaffRole, setNewStaffRole] = useState<string>('대형');

  // Undo 스택 (최대 20단계) & Sonner 스타일 하단 토스트
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);

  // 파일 업로드 & 알림 상태
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportCaptureRef = useRef<HTMLDivElement>(null);
  const monthPickerBtnRef = useRef<HTMLButtonElement>(null);
  const exportMenuBtnRef = useRef<HTMLButtonElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);

  useEffect(() => {
    const syncSchedules = () => setSchedules(loadAllSchedules());
    window.addEventListener(SCHEDULE_UPDATED_EVENT, syncSchedules);
    return () => {
      window.removeEventListener(SCHEDULE_UPDATED_EVENT, syncSchedules);
    };
  }, []);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
    canUndo?: boolean;
  } | null>(null);

  // 셀 클릭 시 반응형 바텀시트(모바일) / 컨텍스트 모달(PC)
  const [editingCell, setEditingCell] = useState<{
    empName: string;
    empRole: string;
    day: number;
    currentCode: DayScheduleCode;
  } | null>(null);
  const [isEditingRoleInSheet, setIsEditingRoleInSheet] = useState<boolean>(false);
  const [roleDraftInSheet, setRoleDraftInSheet] = useState<string>('');

  // 휴무표 삭제/관리 모달
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const currentYear = selectedDate.getFullYear();
  const currentMonth = selectedDate.getMonth() + 1;
  const currentDay = selectedDate.getDate();
  const currentYearMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

  useEffect(() => {
    if (!isOpen) return;
    const loadedName = loadSavedUserName();
    setSavedName(loadedName);
    setNameInput(loadedName);
    setIsEditingName(!loadedName);
    if (loadedName) {
      setCalendarTargetName(loadedName);
    }
    setSchedules(loadAllSchedules());

    fetchRemoteSchedules().then((merged) => {
      if (merged) {
        setSchedules(merged);
      }
    });
  }, [isOpen]);

  // 토스트 자동 닫힘 타이머 (에러 제외 4.5초)
  useEffect(() => {
    if (!notice || notice.type === 'error') return;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const monthData = useMemo(
    () => getOrCreateMonthSchedule(schedules, currentYearMonth),
    [schedules, currentYearMonth]
  );

  // 구글 시트(_매장공유_휴무표) 또는 로컬 로드 월간 휴무표 employees 기반 동적 직원 명단
  const dynamicStaffRoster = useMemo(
    () =>
      monthData.employees.length > 0
        ? monthData.employees.map((e) => ({ name: e.name, role: e.role }))
        : extractDynamicStaffRoster(schedules),
    [monthData.employees, schedules]
  );

  // calendarTargetName 자동 보정
  useEffect(() => {
    if (savedName && monthData.employees.some((e) => e.name === savedName)) {
      if (!calendarTargetName) setCalendarTargetName(savedName);
      return;
    }
    if (
      monthData.employees.length > 0 &&
      (!calendarTargetName || !monthData.employees.some((e) => e.name === calendarTargetName))
    ) {
      setCalendarTargetName(monthData.employees[0].name);
    }
  }, [savedName, monthData.employees, calendarTargetName]);

  const daysInMonth = useMemo(
    () => new Date(currentYear, currentMonth, 0).getDate(),
    [currentYear, currentMonth]
  );

  const pushUndoAndCommit = (
    nextSchedules: SchedulesMap,
    toastText: string,
    undoLabel: string
  ) => {
    setUndoStack((prev) => [
      ...prev.slice(-19),
      { label: undoLabel, schedules },
    ]);
    setSchedules(nextSchedules);
    saveAllSchedules(nextSchedules);
    syncSchedulesToDevServer(nextSchedules);
    setNotice({
      type: 'success',
      text: toastText,
      canUndo: true,
    });

    const gh = loadGitHubSyncConfig();
    if (gh.repo && gh.token) {
      publishSchedulesToGitHub(nextSchedules, gh);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setSchedules(last.schedules);
    saveAllSchedules(last.schedules);
    syncSchedulesToDevServer(last.schedules);
    setNotice({
      type: 'info',
      text: `↩ 실행 취소됨: ${last.label}`,
      canUndo: false,
    });

    const gh = loadGitHubSyncConfig();
    if (gh.repo && gh.token) {
      publishSchedulesToGitHub(last.schedules, gh);
    }
  };

  const handleSaveUserName = (targetName?: string) => {
    const clean = (targetName ?? nameInput).trim();
    if (!clean) return;
    saveUserName(clean);
    setSavedName(clean);
    setNameInput(clean);
    setCalendarTargetName(clean);
    setIsEditingName(false);
    setNotice({
      type: 'success',
      text: `👤 내 이름이 [${clean}]님으로 설정되었습니다.`,
    });
  };

  const handleMoveMonth = (delta: number) => {
    setSelectedDate((prev) => {
      const next = new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      const now = new Date();
      if (
        next.getFullYear() === now.getFullYear() &&
        next.getMonth() === now.getMonth()
      ) {
        return now;
      }
      return next;
    });
    setEditingCell(null);
    setIsMonthPickerOpen(false);
  };

  const handleSelectYearMonth = (ym: string) => {
    const [yStr, mStr] = ym.split('-');
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    if (!isNaN(y) && !isNaN(m)) {
      const now = new Date();
      if (y === now.getFullYear() && m === now.getMonth() + 1) {
        setSelectedDate(now);
      } else {
        setSelectedDate(new Date(y, m - 1, 1));
      }
    }
    setEditingCell(null);
    setIsMonthPickerOpen(false);
  };

  const handleMoveDay = (delta: number) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + delta);
      return next;
    });
  };

  const handleJumpToToday = () => {
    setSelectedDate(new Date());
  };

  // 셀 스케줄 코드 변경 저장 (Undo 지원)
  const handleUpdateCellCode = (
    empName: string,
    day: number,
    newCode: DayScheduleCode,
    keepSheetOpen = false
  ) => {
    const updatedAt = formatUpdatedAtNow();
    const baseMonth = getOrCreateMonthSchedule(schedules, currentYearMonth);
    const prevEmp = baseMonth.employees.find((e) => e.name === empName);
    const prevCode = prevEmp?.days[String(day)] || '';
    if (prevCode === newCode) {
      if (!keepSheetOpen) setEditingCell(null);
      return;
    }

    const updatedEmployees = baseMonth.employees.map((emp) => {
      if (emp.name !== empName) return emp;
      const nextDays = { ...emp.days };
      if (!newCode) {
        delete nextDays[String(day)];
      } else {
        nextDays[String(day)] = newCode;
      }
      return {
        ...emp,
        days: nextDays,
      };
    });

    const nextSchedules: SchedulesMap = {
      ...schedules,
      [currentYearMonth]: {
        yearMonth: currentYearMonth,
        updatedAt,
        isRegistered: true,
        employees: updatedEmployees,
      },
    };

    const codeText = newCode || '정상출근';
    pushUndoAndCommit(
      nextSchedules,
      `✏️ ${empName}님 ${currentMonth}/${day} → [${codeText}] 변경됨`,
      `${empName} ${currentMonth}/${day} 변경`
    );

    if (!keepSheetOpen) {
      setEditingCell(null);
    }
  };

  // 직원 담당(코너) 변경
  const handleUpdateEmployeeRole = (empName: string, nextRole: string) => {
    const cleanRole = nextRole.trim() || '매장';
    const updatedAt = formatUpdatedAtNow();
    const baseMonth = getOrCreateMonthSchedule(schedules, currentYearMonth);
    const updatedEmployees = baseMonth.employees.map((emp) =>
      emp.name === empName ? { ...emp, role: cleanRole } : emp
    );

    const nextSchedules: SchedulesMap = {
      ...schedules,
      [currentYearMonth]: {
        ...baseMonth,
        yearMonth: currentYearMonth,
        updatedAt,
        isRegistered: true,
        employees: updatedEmployees,
      },
    };

    pushUndoAndCommit(
      nextSchedules,
      `🏷️ ${empName}님의 담당이 [${cleanRole}](으)로 수정되었습니다.`,
      `${empName} 담당 변경`
    );
    setIsEditingRoleInSheet(false);
    setEditingCell((prev) => (prev ? { ...prev, empRole: cleanRole } : null));
  };

  // 신규 직원 행 추가
  const handleAddStaffMember = () => {
    const cleanName = newStaffName.trim();
    const cleanRole = newStaffRole.trim() || '대형';
    if (!cleanName) return;

    const baseMonth = getOrCreateMonthSchedule(schedules, currentYearMonth);
    if (baseMonth.employees.some((e) => e.name === cleanName)) {
      setNotice({
        type: 'error',
        text: `이미 [${cleanName}] 직원이 명단에 존재합니다.`,
      });
      return;
    }

    const updatedAt = formatUpdatedAtNow();
    const nextSchedules: SchedulesMap = {
      ...schedules,
      [currentYearMonth]: {
        ...baseMonth,
        yearMonth: currentYearMonth,
        updatedAt,
        isRegistered: true,
        employees: [
          ...baseMonth.employees,
          { name: cleanName, role: cleanRole, days: {} },
        ],
      },
    };

    pushUndoAndCommit(
      nextSchedules,
      `➕ [${cleanName} (${cleanRole})] 직원이 ${currentMonth}월 명단에 추가되었습니다.`,
      `${cleanName} 직원 추가`
    );
    setNewStaffName('');
    setIsAddStaffOpen(false);
  };

  // 직원 행 삭제
  const handleDeleteEmployeeRow = (empName: string) => {
    const updatedAt = formatUpdatedAtNow();
    const baseMonth = getOrCreateMonthSchedule(schedules, currentYearMonth);
    const updatedEmployees = baseMonth.employees.filter(
      (emp) => emp.name !== empName
    );

    const nextSchedules: SchedulesMap = {
      ...schedules,
      [currentYearMonth]: {
        ...baseMonth,
        yearMonth: currentYearMonth,
        updatedAt,
        employees: updatedEmployees,
      },
    };

    pushUndoAndCommit(
      nextSchedules,
      `🗑️ 휴무표에서 [${empName}] 직원 줄이 삭제되었습니다.`,
      `${empName} 직원 줄 삭제`
    );
    setEditingCell(null);
  };

  // 1:1 휴무 맞교대(스왑) 실행
  const handleExecuteMutualSwap = () => {
    if (compareNames.length < 2 || !swapDayA || !swapDayB) return;
    const [nameA, nameB] = compareNames;
    const baseMonth = getOrCreateMonthSchedule(schedules, currentYearMonth);
    const empA = baseMonth.employees.find((e) => e.name === nameA);
    const empB = baseMonth.employees.find((e) => e.name === nameB);
    if (!empA || !empB) return;

    const codeA_on_dayA = empA.days[String(swapDayA)] || '';
    const codeA_on_dayB = empA.days[String(swapDayB)] || '';
    const codeB_on_dayA = empB.days[String(swapDayA)] || '';
    const codeB_on_dayB = empB.days[String(swapDayB)] || '';

    const updatedEmployees = baseMonth.employees.map((emp) => {
      if (emp.name === nameA) {
        const nextDays = { ...emp.days };
        if (codeB_on_dayA) nextDays[String(swapDayA)] = codeB_on_dayA;
        else delete nextDays[String(swapDayA)];
        if (codeB_on_dayB) nextDays[String(swapDayB)] = codeB_on_dayB;
        else delete nextDays[String(swapDayB)];
        return { ...emp, days: nextDays };
      }
      if (emp.name === nameB) {
        const nextDays = { ...emp.days };
        if (codeA_on_dayA) nextDays[String(swapDayA)] = codeA_on_dayA;
        else delete nextDays[String(swapDayA)];
        if (codeA_on_dayB) nextDays[String(swapDayB)] = codeA_on_dayB;
        else delete nextDays[String(swapDayB)];
        return { ...emp, days: nextDays };
      }
      return emp;
    });

    const nextSchedules: SchedulesMap = {
      ...schedules,
      [currentYearMonth]: {
        ...baseMonth,
        yearMonth: currentYearMonth,
        updatedAt: formatUpdatedAtNow(),
        isRegistered: true,
        employees: updatedEmployees,
      },
    };

    pushUndoAndCommit(
      nextSchedules,
      `⇄ [${nameA}] ${swapDayA}일 ↔ [${nameB}] ${swapDayB}일 맞교대가 반영되었습니다!`,
      `${nameA}·${nameB} 휴무 맞교대`
    );
    setSwapDayA(null);
    setSwapDayB(null);
  };

  // 사진(JPG/PNG) 또는 엑셀(.xlsx) 업로드 처리 (기존 3중 파서 + Gemini OCR 100% 보존)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setIsUploading(true);
    setNotice({
      type: 'info',
      text: `⏳ [${file.name}] 휴무표를 분석하여 ${currentYear}년 ${currentMonth}월 스케줄에 저장 중입니다...`,
    });

    try {
      const updatedAt = formatUpdatedAtNow();
      let targetYearMonth = currentYearMonth;
      let parsedEmployees: EmployeeMonthlySchedule[] = [];

      const detectedFromFileName = detectYearMonthFromText(
        file.name,
        currentYear
      );
      if (detectedFromFileName) {
        targetYearMonth = detectedFromFileName;
      }

      let excelPrevYearMonth: string | undefined;
      let excelPrevMonthPatch:
        | Record<string, Record<string, DayScheduleCode>>
        | undefined;

      if (/\.(xlsx|xls|csv|tsv|gsheet)$/i.test(file.name)) {
        if (file.name.includes('수당') || file.name.includes('단가표') || file.name.endsWith('.gsheet')) {
          const incMeta = await parseModelIncentiveExcelWithMeta(file);
          const incYm = incMeta.detectedYearMonth || targetYearMonth;
          const savedSheet = upsertMonthlyIncentiveSheet(incYm, incMeta.rules, file.name, incMeta.rules.length >= 200);
          setNotice({
            type: 'success',
            text: `✅ [${incYm} 모델 수당 단가표] 총 ${savedSheet.rules.length}개 모델이 [통합 고객관리 > 모델수당]에 반영되었습니다!`,
          });
          setIsUploading(false);
          return;
        }
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array', cellDates: false });
        const parsedResult = await parseUniversalExcelSchedule(
          wb,
          file.name,
          targetYearMonth
        );
        targetYearMonth = parsedResult.yearMonth;
        parsedEmployees = parsedResult.employees;
        excelPrevYearMonth = parsedResult.prevYearMonth;
        excelPrevMonthPatch = parsedResult.prevMonthPatch;
      } else {
        const apiKey = await ensureEffectiveGeminiApiKey();
        if (!apiKey) {
          throw new Error(
            'Gemini API 키가 설정되지 않아 사진 인식을 사용할 수 없습니다.'
          );
        }

        const compressed = await compressImageFile(file, 3000, 0.95);
        const base64Data = compressed.base64 || compressed.base64Data;
        const mimeType = compressed.mimeType;
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `당신은 롯데하이마트 경기광주점 월간 휴무 계획표 격자 이미지를 1칸의 오차도 없이 정밀 판독하는 전문 AI입니다.
반드시 아래 규칙을 지켜 1일부터 말일(31일)까지 모든 날짜 칸(빈칸 포함)을 상단 날짜 헤더와 1:1로 대조하여 순서대로 읽으세요.

[1. 상단 타이틀 연월 추출]
- 상단 타이틀(예: '10월 휴무 계획표', '11월 휴무 계획표')에서 해당 연도(year, 기본 ${currentYear})와 월(month, 1~12 정수)을 정확히 추출하세요.

[2. 표의 열(Column) 구조 및 칸 밀림(Column Shift) 절대 방지 규칙]
- 좌측 고정열: [사용연차] | [NO] | [성명] | [담당]
- 중앙 날짜열: [1일]부터 [31일](또는 해당 월 말일)까지의 세로 열 (상단 날짜 숫자 1~31 및 요일 세로줄 기준).
- ⚠️ 주의 0: 표 왼쪽 앞부분에 첫 번째 '1'일보다 먼저 나오는 25~31일 열들은 전달 말일 열이므로 절대 이번 달 25~31일로 읽지 말고 건너뛰며, 반드시 첫 번째 '1'일 열부터 이번 달 말일 열까지만 읽으세요!
- ⚠️ 주의 1: 말일 오른쪽 옆에 있는 '1' 열은 다음 달 1일 열이므로 현재 월(1~31일) 날짜와 절대 혼동하거나 앞당겨 읽지 마세요!
- ⚠️ 주의 2: 셀 주변의 굵은 빨간색 테두리 박스와 표 중앙의 '1 페이지' 반투명 워터마크 글씨는 무시하고 그 아래 실제 셀 기호만 읽으세요!
- ⚠️ 주의 3: 상단 '총 근무인원' 행과 '결원(휴무,교육,지원 등)' 요약 행, 그리고 하단 '대형 / 생활' 합계 행은 직원 명단이 아니므로 반드시 제외하고, 실제 직원 행만 추출하세요!

[3. 직원 명단 및 담당 추출 규칙]
- 이미지의 [성명] 및 [담당] 열에 적힌 실제 직원을 누락 없이 그대로 추출하세요.${
  dynamicStaffRoster.length > 0
    ? `\n- 참고용 기존 로드 명단(신규 직원은 누락 없이 추가): ${dynamicStaffRoster
        .map((r, i) => `${i + 1}: ${r.name}(${r.role})`)
        .join(', ')}`
    : ''
}

[4. 기호 정규화 및 1~31일 전수 매핑 규칙]
- 동그라미('O', 'o', '○', '0', 'ㅇ', '휴무', 'OFF') -> 무조건 대문자 'O'로 통일
- 빈칸, 공백, '-', '근무', '정상', '출근' -> '' (정상 출근)
- '연차', 'V'(휴가), '반차', '교육', '회의', 'HP', '출휴', '사가' -> 원문 그대로 유지
- 각 직원을 읽을 때 빈칸을 건너뛰지 말고 먼저 cellTrace 필드에 "1:O, 2:, 3:, 4:, 5:, 6:O, ... 31:" 형태로 1일부터 31일까지 모든 칸을 순서대로 기록한 뒤, schedule 배열에도 1일부터 31일까지 day(1~31 정수)와 status('', 'O', '연차', 'V', '반차', '교육', '회의', 'HP', '출휴', '사가')를 정확히 출력하세요.`;

        const responseSchema = {
          type: Type.OBJECT,
          properties: {
            year: { type: Type.INTEGER },
            month: { type: Type.INTEGER },
            yearMonth: { type: Type.STRING },
            employees: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  no: { type: Type.INTEGER },
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  cellTrace: {
                    type: Type.STRING,
                    description:
                      '1일부터 31일까지 빈칸 포함 전수 문자열 (예: "1:O, 2:, 3:, 4:, 5:, 6:O, ...")',
                  },
                  schedule: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        day: { type: Type.INTEGER },
                        status: { type: Type.STRING },
                      },
                      required: ['day', 'status'],
                    },
                  },
                },
                required: ['no', 'name', 'role', 'cellTrace', 'schedule'],
              },
            },
          },
          required: ['month', 'employees'],
        };

        const { text: rawText } = await generateContentWithTier1Retry(
          ai,
          GEMINI_MODELS,
          [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
                { text: prompt },
              ],
            },
          ],
          {
            responseMimeType: 'application/json',
            responseSchema,
            maxOutputTokens: 16384,
          }
        );

        const cleanedJson = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```\s*$/i, '')
          .trim();

        const parsedAi = JSON.parse(cleanedJson);
        if (
          typeof parsedAi.yearMonth === 'string' &&
          /^\d{4}-\d{2}$/.test(parsedAi.yearMonth.trim())
        ) {
          targetYearMonth = parsedAi.yearMonth.trim();
        } else if (
          typeof parsedAi.month === 'number' &&
          parsedAi.month >= 1 &&
          parsedAi.month <= 12
        ) {
          const y =
            typeof parsedAi.year === 'number' && parsedAi.year >= 2024
              ? parsedAi.year
              : currentYear;
          targetYearMonth = `${y}-${String(parsedAi.month).padStart(2, '0')}`;
        }

        if (
          Array.isArray(parsedAi.employees) &&
          parsedAi.employees.length > 0
        ) {
          const [imgY, imgM] = targetYearMonth.split('-').map(Number);
          const maxDaysImg =
            imgY && imgM ? new Date(imgY, imgM, 0).getDate() : 31;

          const rawExtracted = parsedAi.employees
            .filter((emp: any) => {
              const nm = String(emp?.name || '').trim();
              if (!nm || OBSOLETE_FAKE_NAMES.has(nm)) return false;
              if (
                nm.includes('근무인원') ||
                nm.includes('결원') ||
                nm.includes('합계') ||
                nm.includes('대형') ||
                nm.includes('생활')
              ) {
                return false;
              }
              return true;
            })
            .map((emp: any, idx: number) => {
              const cleanDays: Record<string, DayScheduleCode> = {};

              if (typeof emp.cellTrace === 'string' && emp.cellTrace.trim()) {
                const pairs = emp.cellTrace.split(',');
                for (const pair of pairs) {
                  const [dStr, valStr] = pair.split(':');
                  const dNum = parseInt(String(dStr || '').trim(), 10);
                  if (dNum >= 1 && dNum <= maxDaysImg) {
                    const code = normalizeScheduleCode(String(valStr || ''));
                    if (code) {
                      cleanDays[String(dNum)] = code;
                    }
                  }
                }
              }

              if (Array.isArray(emp.schedule)) {
                for (const cell of emp.schedule) {
                  const dNum = Number(cell?.day);
                  if (dNum >= 1 && dNum <= maxDaysImg) {
                    const code = normalizeScheduleCode(
                      String(cell?.status || '')
                    );
                    if (code) {
                      cleanDays[String(dNum)] = code;
                    }
                  }
                }
              }

              if (emp.days && typeof emp.days === 'object') {
                Object.entries(emp.days).forEach(([dKey, val]) => {
                  const dNum = parseInt(dKey, 10);
                  if (dNum >= 1 && dNum <= maxDaysImg) {
                    const code = normalizeScheduleCode(String(val || ''));
                    if (code) {
                      cleanDays[String(dNum)] = code;
                    }
                  }
                });
              }

              return {
                no: Number(emp.no) || idx + 1,
                name: String(emp.name || '').trim(),
                role: String(emp.role || '매장').trim(),
                days: cleanDays,
              };
            });

          parsedEmployees = reconcileOcrEmployees(rawExtracted);
        } else {
          throw new Error('이미지에서 직원별 휴무 데이터를 인식하지 못했습니다.');
        }
      }

      const nextSchedules: SchedulesMap = {
        ...schedules,
        [targetYearMonth]: {
          yearMonth: targetYearMonth,
          updatedAt,
          isRegistered: true,
          employees: parsedEmployees,
        },
      };

      if (
        excelPrevYearMonth &&
        excelPrevMonthPatch &&
        Object.keys(excelPrevMonthPatch).length > 0
      ) {
        if (
          nextSchedules[excelPrevYearMonth]?.employees &&
          nextSchedules[excelPrevYearMonth].employees.length > 0
        ) {
          const prevMonthData = nextSchedules[excelPrevYearMonth];
          nextSchedules[excelPrevYearMonth] = {
            ...prevMonthData,
            updatedAt,
            isRegistered: true,
            employees: prevMonthData.employees.map((emp) => {
              const patchForEmp = excelPrevMonthPatch?.[emp.name];
              if (!patchForEmp) return emp;
              const nextDays = { ...emp.days };
              for (const [dKey, codeVal] of Object.entries(patchForEmp)) {
                if (codeVal) {
                  nextDays[dKey] = codeVal;
                } else {
                  delete nextDays[dKey];
                }
              }
              return {
                ...emp,
                days: nextDays,
              };
            }),
          };
        } else {
          nextSchedules[excelPrevYearMonth] = {
            yearMonth: excelPrevYearMonth,
            updatedAt,
            isRegistered: true,
            employees: parsedEmployees.map((emp) => {
              const patchForEmp = excelPrevMonthPatch?.[emp.name] || {};
              const cleanPrevDays: Record<string, DayScheduleCode> = {};
              for (const [dKey, codeVal] of Object.entries(patchForEmp)) {
                if (codeVal) {
                  cleanPrevDays[dKey] = codeVal;
                }
              }
              return {
                name: emp.name,
                role: emp.role,
                days: cleanPrevDays,
              };
            }),
          };
        }
      }

      setUndoStack((prev) => [
        ...prev.slice(-19),
        { label: `${targetYearMonth} 업로드 이전`, schedules },
      ]);
      setSchedules(nextSchedules);
      saveAllSchedules(nextSchedules);
      syncSchedulesToDevServer(nextSchedules);

      const [yStr, mStr] = targetYearMonth.split('-');
      setSelectedDate(new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 1, 1));

      const gh = loadGitHubSyncConfig();
      let syncedRemote = false;
      if (gh.repo && gh.token) {
        syncedRemote = await publishSchedulesToGitHub(nextSchedules, gh);
      }

      setNotice({
        type: 'success',
        text: syncedRemote
          ? `✅ [${targetYearMonth}] 휴무표 (${parsedEmployees.length}명) 저장 + 전 직원 자동 업데이트 완료!`
          : `✅ [${targetYearMonth}] 휴무표 (${parsedEmployees.length}명)가 성공적으로 저장되었습니다!`,
        canUndo: true,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text:
          err?.message ||
          '휴무표 파일 분석 중 오류가 발생했습니다. 선명한 사진이나 엑셀 파일을 업로드해 주세요.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  // 모바일 하드웨어 뒤로가기 보호 핸들러
  useEffect(() => {
    if (!isOpen) return;
    (window as any).__modalInternalBackHandler = (): boolean => {
      if (isDeleteModalOpen) {
        setIsDeleteModalOpen(false);
        return true;
      }
      if (isAddStaffOpen) {
        setIsAddStaffOpen(false);
        return true;
      }
      if (isExportMenuOpen) {
        setIsExportMenuOpen(false);
        return true;
      }
      if (isMonthPickerOpen) {
        setIsMonthPickerOpen(false);
        return true;
      }
      if (editingCell !== null) {
        setEditingCell(null);
        setIsEditingRoleInSheet(false);
        return true;
      }
      if (isSwapPanelOpen) {
        setIsSwapPanelOpen(false);
        return true;
      }
      if (isPaintMode) {
        setIsPaintMode(false);
        return true;
      }
      if (isEditingName && Boolean(savedName)) {
        setIsEditingName(false);
        return true;
      }
      if (activeView !== 'today') {
        setActiveView('today');
        return true;
      }
      return false;
    };
    return () => {
      delete (window as any).__modalInternalBackHandler;
    };
  }, [
    isOpen,
    isDeleteModalOpen,
    isAddStaffOpen,
    isExportMenuOpen,
    isMonthPickerOpen,
    editingCell,
    isSwapPanelOpen,
    isPaintMode,
    isEditingName,
    savedName,
    activeView,
  ]);

  const handleDeleteMonth = (ym: string) => {
    if (!schedules[ym]) return;
    const next = { ...schedules };
    delete next[ym];
    pushUndoAndCommit(
      next,
      `🗑️ [${ym}] 휴무표 데이터가 삭제되었습니다.`,
      `${ym} 월간 데이터 삭제`
    );
  };

  const handleDeleteAllSchedules = () => {
    setUndoStack((prev) => [
      ...prev.slice(-19),
      { label: '전체 휴무표 초기화', schedules },
    ]);
    try {
      localStorage.removeItem(SCHEDULES_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSchedules({});
    saveAllSchedules({});
    syncSchedulesToDevServer({});
    setIsDeleteModalOpen(false);
    const gh = loadGitHubSyncConfig();
    if (gh.repo && gh.token) {
      publishSchedulesToGitHub({}, gh);
    }
    setNotice({
      type: 'success',
      text: '🗑️ 저장된 모든 월의 휴무표 데이터가 초기화되었습니다.',
      canUndo: true,
    });
  };

  const savedYearMonths = useMemo(() => {
    return Object.keys(schedules)
      .filter(
        (ym) => schedules[ym]?.employees && schedules[ym]?.employees.length > 0
      )
      .sort();
  }, [schedules]);

  const isCurrentMonthRegistered = Boolean(
    schedules[currentYearMonth] &&
      schedules[currentYearMonth]?.isRegistered !== false
  );

  // 일자별 전체 통계 및 코너 공백(0명 근무 코너) 전수 계산
  const dailySummaryMap = useMemo(() => {
    const map: Record<
      number,
      {
        workingCount: number;
        restingCount: number;
        vacantCorners: string[];
        cornerCounts: Record<string, number>;
      }
    > = {};

    const presentCorners = new Set<string>();
    monthData.employees.forEach((emp) => {
      presentCorners.add(classifyRoleGroup(emp.role));
    });

    for (let d = 1; d <= daysInMonth; d++) {
      const cornerCounts: Record<string, number> = {
        '점장·부점장·SCM': 0,
        대형: 0,
        '생활·주방·쿠쿠·KBB': 0,
        '애플·모바일·통신': 0,
      };
      let workingCount = 0;
      let restingCount = 0;

      monthData.employees.forEach((emp) => {
        const code = emp.days[String(d)] || '';
        const isAway =
          code === 'O' ||
          code === '연차' ||
          code === 'V' ||
          code === '출휴' ||
          code === '사가' ||
          code === '교육' ||
          code === '회의';
        if (isAway) {
          restingCount++;
        } else {
          workingCount++;
          const g = classifyRoleGroup(emp.role);
          cornerCounts[g] = (cornerCounts[g] || 0) + 1;
        }
      });

      const vacantCorners: string[] = [];
      if (isCurrentMonthRegistered && monthData.employees.length > 0) {
        CORNER_GROUP_ORDER.forEach((g) => {
          if (presentCorners.has(g) && (cornerCounts[g] || 0) === 0) {
            vacantCorners.push(g);
          }
        });
      }

      map[d] = {
        workingCount,
        restingCount,
        vacantCorners,
        cornerCounts,
      };
    }

    return map;
  }, [monthData.employees, daysInMonth, isCurrentMonthRegistered]);

  // 직원별 월간 통계 계산 (정기휴무 O, 연차/V, 반차, 출근일)
  const employeeStatsMap = useMemo(() => {
    const stats: Record<
      string,
      { offO: number; annualV: number; half: number; eduMeet: number; workDays: number }
    > = {};

    monthData.employees.forEach((emp) => {
      let offO = 0;
      let annualV = 0;
      let half = 0;
      let eduMeet = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const c = emp.days[String(d)] || '';
        if (c === 'O') offO++;
        else if (c === '연차' || c === 'V' || c === '출휴' || c === '사가') annualV++;
        else if (c === '반차') half++;
        else if (c === '교육' || c === '회의') eduMeet++;
      }
      const workDays = Math.max(0, daysInMonth - offO - annualV - eduMeet);
      stats[emp.name] = { offO, annualV, half, eduMeet, workDays };
    });

    return stats;
  }, [monthData.employees, daysInMonth]);

  // 내 직원 정보 & 남은 휴무일 & 다음 휴무 D-Day
  const myEmployee = useMemo(() => {
    if (!savedName) return null;
    return (
      monthData.employees.find((e) => e.name === savedName) ||
      monthData.employees.find((e) => e.name.includes(savedName)) ||
      null
    );
  }, [monthData, savedName]);

  const myTodayCode: DayScheduleCode = useMemo(() => {
    if (!myEmployee) return '';
    return myEmployee.days[String(currentDay)] || '';
  }, [myEmployee, currentDay]);

  const myRemainingOffDays = useMemo(() => {
    if (!myEmployee) return [];
    const list: { day: number; code: DayScheduleCode }[] = [];
    for (let d = currentDay; d <= daysInMonth; d++) {
      const c = myEmployee.days[String(d)];
      if (isOffDayCode(c)) {
        list.push({ day: d, code: c });
      }
    }
    return list;
  }, [myEmployee, currentDay, daysInMonth]);

  // 선택된 날짜 기준 주간(월~일 7일) 날짜 배열 계산
  const currentWeekDates = useMemo(() => {
    const base = new Date(currentYear, currentMonth - 1, currentDay);
    const dow = base.getDay(); // 0(일) ~ 6(토)
    // 월요일 시작으로 정렬 (일요일이면 -6, 그 외 1 - dow)
    const diffToMon = dow === 0 ? -6 : 1 - dow;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon);

    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const mSched = getOrCreateMonthSchedule(schedules, ym);
      const isReg = Boolean(schedules[ym] && schedules[ym]?.isRegistered !== false);
      const dayNum = d.getDate();

      let working = 0;
      let vacant = false;
      const presentGroups = new Set<string>();
      const gCounts: Record<string, number> = {};

      mSched.employees.forEach((emp) => {
        const g = classifyRoleGroup(emp.role);
        presentGroups.add(g);
        const c = emp.days[String(dayNum)] || '';
        const away =
          c === 'O' ||
          c === '연차' ||
          c === 'V' ||
          c === '출휴' ||
          c === '사가' ||
          c === '교육' ||
          c === '회의';
        if (!away) {
          working++;
          gCounts[g] = (gCounts[g] || 0) + 1;
        }
      });

      if (isReg && mSched.employees.length > 0) {
        presentGroups.forEach((g) => {
          if ((gCounts[g] || 0) === 0) vacant = true;
        });
      }

      const myEmpInDate = savedName
        ? mSched.employees.find((e) => e.name === savedName)
        : null;
      const myCodeInDate = myEmpInDate?.days[String(dayNum)] || '';

      return {
        date: d,
        yearMonth: ym,
        day: dayNum,
        dow: d.getDay(),
        isSameMonth: d.getMonth() + 1 === currentMonth,
        isRegistered: isReg,
        workingCount: working,
        hasVacancy: vacant,
        myCode: myCodeInDate,
      };
    });
  }, [currentYear, currentMonth, currentDay, schedules, savedName]);

  // 오늘 근무자 vs 휴무자 분류
  const { workingByGroup, restingList } = useMemo(() => {
    const groups: Record<
      string,
      { name: string; role: string; code: DayScheduleCode }[]
    > = {
      '점장·부점장·SCM': [],
      대형: [],
      '생활·주방·쿠쿠·KBB': [],
      '애플·모바일·통신': [],
    };
    const resting: { name: string; role: string; code: DayScheduleCode }[] = [];

    monthData.employees.forEach((emp) => {
      const code = emp.days[String(currentDay)] || '';
      if (
        code === 'O' ||
        code === '연차' ||
        code === 'V' ||
        code === '출휴' ||
        code === '사가' ||
        code === '교육' ||
        code === '회의'
      ) {
        resting.push({ name: emp.name, role: emp.role, code });
      } else {
        const gKey = classifyRoleGroup(emp.role);
        if (!groups[gKey]) groups[gKey] = [];
        groups[gKey].push({ name: emp.name, role: emp.role, code });
      }
    });

    return { workingByGroup: groups, restingList: resting };
  }, [monthData, currentDay]);

  // 검색어 + 코너 필터 + 비교선택 반영된 직원 목록 (코너별 그룹 유지 & 내 이름 상단 강조)
  const filteredEmployeesByCorner = useMemo(() => {
    const filtered = monthData.employees.filter((emp) => {
      if (selectedCornerFilter === 'COMPARE') {
        return compareNames.includes(emp.name);
      }
      if (
        selectedCornerFilter !== 'ALL' &&
        classifyRoleGroup(emp.role) !== selectedCornerFilter
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        return (
          matchesKoreanQuery(emp.name, searchQuery) ||
          matchesKoreanQuery(emp.role, searchQuery)
        );
      }
      return true;
    });

    const grouped: {
      corner: string;
      employees: EmployeeMonthlySchedule[];
    }[] = CORNER_GROUP_ORDER.map((corner) => ({
      corner,
      employees: filtered
        .filter((e) => classifyRoleGroup(e.role) === corner)
        .sort((a, b) => {
          if (a.name === savedName) return -1;
          if (b.name === savedName) return 1;
          return 0;
        }),
    })).filter((g) => g.employees.length > 0);

    return grouped;
  }, [monthData.employees, selectedCornerFilter, searchQuery, compareNames, savedName]);

  // 내 월간 달력 뷰용 데이터 (선택된 직원 1명의 7열 달력 셀 & 연속 휴무 계산)
  const personalCalendarData = useMemo(() => {
    const targetEmp =
      monthData.employees.find((e) => e.name === calendarTargetName) ||
      myEmployee ||
      monthData.employees[0] ||
      null;

    const firstDow = new Date(currentYear, currentMonth - 1, 1).getDay();
    const cells: (null | {
      day: number;
      dow: number;
      code: DayScheduleCode;
      holidayName?: string;
      isStreakStart?: boolean;
      isStreakEnd?: boolean;
      inStreak?: boolean;
    })[] = [];

    for (let i = 0; i < firstDow; i++) {
      cells.push(null);
    }

    // 연속 휴무(2일 이상 O/연차/V) 구간 탐색
    const streaks: { start: number; end: number; length: number }[] = [];
    if (targetEmp) {
      let s = -1;
      for (let d = 1; d <= daysInMonth + 1; d++) {
        const off = d <= daysInMonth && isOffDayCode(targetEmp.days[String(d)]);
        if (off && s === -1) {
          s = d;
        } else if (!off && s !== -1) {
          const len = d - s;
          if (len >= 2) {
            streaks.push({ start: s, end: d - 1, length: len });
          }
          s = -1;
        }
      }
    }

    const monthHolidays = HOLIDAY_NAMES_BY_MONTH[currentYearMonth] || {};

    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(currentYear, currentMonth - 1, d).getDay();
      const code = targetEmp?.days[String(d)] || '';
      const matchedStreak = streaks.find((st) => d >= st.start && d <= st.end);
      cells.push({
        day: d,
        dow,
        code,
        holidayName: monthHolidays[d],
        inStreak: Boolean(matchedStreak),
        isStreakStart: matchedStreak?.start === d,
        isStreakEnd: matchedStreak?.end === d,
      });
    }

    return {
      targetEmp,
      cells,
      streaks,
      stats: targetEmp ? employeeStatsMap[targetEmp.name] : null,
    };
  }, [
    monthData.employees,
    calendarTargetName,
    myEmployee,
    currentYear,
    currentMonth,
    currentYearMonth,
    daysInMonth,
    employeeStatsMap,
  ]);

  // 동료 2명 휴무 겹침 & 맞교대 가능일 분석
  const swapComparisonAnalysis = useMemo(() => {
    if (compareNames.length < 2) return null;
    const [nameA, nameB] = compareNames;
    const empA = monthData.employees.find((e) => e.name === nameA);
    const empB = monthData.employees.find((e) => e.name === nameB);
    if (!empA || !empB) return null;

    const overlapOffDays: number[] = [];
    const onlyAOffDays: number[] = [];
    const onlyBOffDays: number[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const offA = isOffDayCode(empA.days[String(d)]);
      const offB = isOffDayCode(empB.days[String(d)]);
      if (offA && offB) overlapOffDays.push(d);
      else if (offA && !offB) onlyAOffDays.push(d);
      else if (!offA && offB) onlyBOffDays.push(d);
    }

    return {
      empA,
      empB,
      overlapOffDays,
      onlyAOffDays,
      onlyBOffDays,
    };
  }, [compareNames, monthData.employees, daysInMonth]);

  const toggleCompareEmployee = (name: string) => {
    setCompareNames((prev) => {
      if (prev.includes(name)) {
        return prev.filter((n) => n !== name);
      }
      if (prev.length >= 2) {
        return [prev[1], name];
      }
      return [...prev, name];
    });
    setSwapDayA(null);
    setSwapDayB(null);
  };

  // [내보내기 1] 카카오톡 오픈 단톡방 브리핑 텍스트 원터치 복사
  const handleCopyKakaoBriefing = async () => {
    const weekday = WEEKDAY_KO[selectedDate.getDay()];
    const totalWork = monthData.employees.length - restingList.length;
    const lines: string[] = [
      `📅 [롯데하이마트 경기광주점] ${currentMonth}월 ${currentDay}일(${weekday}) 근무 브리핑`,
      `━━━━━━━━━━━━━━`,
      `🟢 근무 인원: 총 ${totalWork}명`,
    ];

    CORNER_GROUP_ORDER.forEach((corner) => {
      const list = workingByGroup[corner] || [];
      const names =
        list.length > 0
          ? list
              .map((e) =>
                e.code ? `${e.name}(${e.code})` : e.name
              )
              .join(', ')
          : '⚠️ 전원 휴무(공백)';
      lines.push(`• ${corner}: ${names}`);
    });

    lines.push(`━━━━━━━━━━━━━━`);
    if (restingList.length === 0) {
      lines.push(`🔴 휴무·연차·교육: 없음 (전원 근무)`);
    } else {
      const restText = restingList
        .map((e) => `${e.name}(${e.code})`)
        .join(', ');
      lines.push(`🔴 휴무·연차·교육(${restingList.length}명): ${restText}`);
    }

    const vacancy = dailySummaryMap[currentDay]?.vacantCorners || [];
    if (vacancy.length > 0) {
      lines.push(`⚠️ 코너 공백 주의: ${vacancy.join(', ')}`);
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setIsExportMenuOpen(false);
      setNotice({
        type: 'success',
        text: `💬 ${currentMonth}/${currentDay}(${weekday}) 단톡방 근무 브리핑이 클립보드에 복사되었습니다!`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: '클립보드 복사에 실패했습니다. 브라우저 권한을 확인해 주세요.',
      });
    }
  };

  // [내보내기 2] 현재 월 휴무표 엑셀(.xlsx) 다운로드
  const handleExportExcel = () => {
    const headerRow = [
      'NO',
      '성명',
      '담당',
      '정기휴무(O)',
      '연차·휴가',
      ...Array.from({ length: daysInMonth }, (_, i) => {
        const d = i + 1;
        const dow = WEEKDAY_KO[new Date(currentYear, currentMonth - 1, d).getDay()];
        return `${d}(${dow})`;
      }),
    ];

    const bodyRows = monthData.employees.map((emp, idx) => {
      const st = employeeStatsMap[emp.name] || { offO: 0, annualV: 0 };
      return [
        idx + 1,
        emp.name,
        emp.role,
        st.offO,
        st.annualV,
        ...Array.from(
          { length: daysInMonth },
          (_, i) => emp.days[String(i + 1)] || ''
        ),
      ];
    });

    const summaryWorkRow = [
      '',
      '총 근무인원',
      '합계',
      '',
      '',
      ...Array.from(
        { length: daysInMonth },
        (_, i) => dailySummaryMap[i + 1]?.workingCount ?? 0
      ),
    ];

    const summaryRestRow = [
      '',
      '결원(휴무·연차·교육)',
      '합계',
      '',
      '',
      ...Array.from(
        { length: daysInMonth },
        (_, i) => dailySummaryMap[i + 1]?.restingCount ?? 0
      ),
    ];

    const ws = XLSX.utils.aoa_to_sheet([
      [`롯데하이마트 경기광주점 ${currentYear}년 ${currentMonth}월 근무·휴무 계획표`],
      [],
      headerRow,
      ...bodyRows,
      [],
      summaryWorkRow,
      summaryRestRow,
    ]);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${currentMonth}월_휴무표`);
    XLSX.writeFile(
      wb,
      `롯데하이마트_경기광주점_${currentYearMonth}_휴무표.xlsx`
    );
    setIsExportMenuOpen(false);
    setNotice({
      type: 'success',
      text: `📊 [${currentYearMonth}] 휴무표 엑셀(.xlsx) 파일이 다운로드되었습니다.`,
    });
  };

  // [내보내기 3] 현재 화면 고화질 이미지(.png) 다운로드
  const handleExportPng = async () => {
    if (!exportCaptureRef.current) return;
    setIsExportingImage(true);
    setIsExportMenuOpen(false);
    try {
      const dataUrl = await toPng(exportCaptureRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: isDark ? '#0B1120' : '#F2F4F6',
      });
      const link = document.createElement('a');
      link.download = `경기광주점_휴무표_${currentYearMonth}_${activeView}.png`;
      link.href = dataUrl;
      link.click();
      setNotice({
        type: 'success',
        text: `🖼️ 현재 휴무표 화면이 고화질 이미지(.png)로 저장되었습니다.`,
      });
    } catch {
      setNotice({
        type: 'error',
        text: '이미지 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setIsExportingImage(false);
    }
  };

  // [내보내기 4] 개인 휴무일 스마트폰 기본 캘린더(.ics) 일괄 등록 파일 생성
  const handleDownloadIcs = (targetEmpName?: string) => {
    const targetName = targetEmpName || calendarTargetName || savedName;
    const emp = monthData.employees.find((e) => e.name === targetName);
    if (!emp) {
      setNotice({
        type: 'error',
        text: '캘린더로 내보낼 직원을 먼저 선택해 주세요.',
      });
      return;
    }

    const events: string[] = [];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    for (let d = 1; d <= daysInMonth; d++) {
      const code = emp.days[String(d)];
      if (!code) continue;
      const startDate = new Date(currentYear, currentMonth - 1, d);
      const endDate = new Date(currentYear, currentMonth - 1, d + 1);
      const fmt = (dt: Date) =>
        `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(
          dt.getDate()
        ).padStart(2, '0')}`;

      const titleMap: Record<string, string> = {
        O: `🏖️ 정기휴무 (${emp.name})`,
        연차: `🌴 연차휴무 (${emp.name})`,
        V: `✈️ 휴가 (${emp.name})`,
        반차: `🌤️ 반차 (${emp.name})`,
        교육: `📘 교육/출장 (${emp.name})`,
        회의: `📋 외부회의 (${emp.name})`,
        HP: `⚡ HP근무 (${emp.name})`,
        출휴: `👶 출산휴가 (${emp.name})`,
        사가: `🏡 사규/경조휴가 (${emp.name})`,
      };

      events.push(
        [
          'BEGIN:VEVENT',
          `UID:himart-gj-${currentYearMonth}-${d}-${encodeURIComponent(emp.name)}@himart.local`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${fmt(startDate)}`,
          `DTEND;VALUE=DATE:${fmt(endDate)}`,
          `SUMMARY:${titleMap[code] || `[${code}] ${emp.name}`}`,
          `DESCRIPTION:롯데하이마트 경기광주점 ${currentYear}년 ${currentMonth}월 근태 일정 (${emp.name} / ${emp.role})`,
          'END:VEVENT',
        ].join('\r\n')
      );
    }

    if (events.length === 0) {
      setNotice({
        type: 'info',
        text: `${emp.name}님의 ${currentMonth}월 등록된 휴무/일정이 없습니다.`,
      });
      return;
    }

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Lotte Hi-Mart Gwangju//Schedule Pro//KO',
      'CALSCALE:GREGORIAN',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${emp.name}_${currentYearMonth}_휴무일정.ics`;
    a.click();
    URL.revokeObjectURL(url);
    setIsExportMenuOpen(false);
    setNotice({
      type: 'success',
      text: `📱 [${emp.name}]님의 ${currentMonth}월 일정(${events.length}건) 캘린더(.ics) 파일이 저장되었습니다!`,
    });
  };

  // 편집 시트 내 같은 코너 동료 근무 현황 계산
  const editingCellPeerInfo = useMemo(() => {
    if (!editingCell) return null;
    const targetGroup = classifyRoleGroup(editingCell.empRole);
    const workingPeers = monthData.employees.filter((e) => {
      if (e.name === editingCell.empName) return false;
      if (classifyRoleGroup(e.role) !== targetGroup) return false;
      const c = e.days[String(editingCell.day)] || '';
      return !(
        c === 'O' ||
        c === '연차' ||
        c === 'V' ||
        c === '출휴' ||
        c === '사가' ||
        c === '교육' ||
        c === '회의'
      );
    });
    return {
      cornerGroup: targetGroup,
      workingPeers,
    };
  }, [editingCell, monthData.employees]);

  if (!isOpen) return null;

  const selectedWeekday = WEEKDAY_KO[selectedDate.getDay()];
  const todayReal = new Date();
  const isSelectedToday =
    selectedDate.getFullYear() === todayReal.getFullYear() &&
    selectedDate.getMonth() === todayReal.getMonth() &&
    selectedDate.getDate() === todayReal.getDate();

  const todayVacancies = dailySummaryMap[currentDay]?.vacantCorners || [];

  // 기호 배지 렌더러 (고대비 + 컴팩트 대응)
  const renderCodeBadge = (
    code: DayScheduleCode,
    size: 'xs' | 'sm' | 'md' = 'sm',
    dayNumberForCell?: number
  ) => {
    if (!code) return null;
    const sizeCls =
      size === 'xs'
        ? 'px-1 py-0.5 rounded text-[10px] font-black leading-none inline-flex items-center justify-center'
        : size === 'sm'
        ? 'px-1.5 py-0.5 rounded-md text-[11px] font-black leading-tight inline-flex items-center justify-center'
        : 'px-2.5 py-1 rounded-lg text-xs font-black inline-flex items-center justify-center';

    let colorCls = '';
    switch (code) {
      case 'O':
        colorCls = 'bg-[#E60012] text-white shadow-2xs';
        break;
      case '연차':
      case 'V':
        colorCls = 'bg-[#1B64DA] text-white shadow-2xs';
        break;
      case '반차':
      case '출휴':
      case '사가':
        colorCls = 'bg-[#EFF6FF] text-[#1B64DA] border border-[#BFDBFE] dark:bg-blue-500/25 dark:text-blue-200 dark:border-blue-400/40';
        break;
      case '교육':
      case '회의':
        colorCls = 'bg-[#4E5968] text-white';
        break;
      case 'HP':
        colorCls = 'bg-[#F2F4F6] text-[#191F28] border border-[#D1D6DB] dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
        break;
      default:
        colorCls = 'bg-slate-200 text-slate-800';
    }

    const badgeEl = <span className={`${sizeCls} ${colorCls}`}>{code}</span>;

    if (dayNumberForCell !== undefined) {
      return (
        <div className="flex flex-col items-center justify-center leading-none gap-0.5">
          <span
            className={`text-[9px] font-extrabold leading-none font-mono ${
              isDark ? 'text-slate-400' : 'text-stone-500'
            }`}
          >
            {dayNumberForCell}
          </span>
          {badgeEl}
        </div>
      );
    }

    return badgeEl;
  };

  // 셀 클릭 시 공통 처리 (페인트 모드면 즉시 도장 찍기, 아니면 시트 오픈)
  const handleCellInteraction = (
    emp: EmployeeMonthlySchedule,
    dayNum: number
  ) => {
    if (isPaintMode) {
      const current = emp.days[String(dayNum)] || '';
      // 같은 코드가 이미 찍혀 있으면 지우개처럼 토글 해제 가능
      const nextToApply = current === paintCode ? '' : paintCode;
      handleUpdateCellCode(emp.name, dayNum, nextToApply, true);
      return;
    }

    window.history.pushState({ appGuard: true }, '');
    const currentCode = emp.days[String(dayNum)] || '';
    setIsEditingRoleInSheet(false);
    setRoleDraftInSheet(emp.role);
    setEditingCell({
      empName: emp.name,
      empRole: emp.role,
      day: dayNum,
      currentCode,
    });
  };


  // 테마별 공통 서피스 클래스
  const shellBg = isDark
    ? 'bg-[#0B1120] text-slate-100 border-slate-700'
    : 'bg-[#F2F4F6] text-[#191F28] border-[#D1D6DB]';
  const headerBg = isDark
    ? 'bg-[#131C2E]/95 border-slate-800 text-slate-100'
    : 'bg-white/95 border-[#E5E8EB] text-[#191F28]';
  const cardBg = isDark
    ? 'bg-[#131C2E] border-slate-800 text-slate-100'
    : 'bg-white border-[#E5E8EB] text-[#191F28]';
  const subtleBg = isDark
    ? 'bg-slate-900/70 border-slate-800 text-slate-200'
    : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]';
  const mutedText = isDark ? 'text-slate-400' : 'text-[#4E5968]';

  const VIEW_TABS: {
    id: ScheduleViewMode;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'today',
      label: '일일 브리핑',
      shortLabel: '일일',
      icon: <Users className="w-3.5 h-3.5" />,
    },
    {
      id: 'calendar',
      label: '내 월간 달력',
      shortLabel: '내 달력',
      icon: <CalendarDays className="w-3.5 h-3.5" />,
    },
    {
      id: 'week',
      label: '주간(7일) 표',
      shortLabel: '주간표',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      id: 'full',
      label: '전체 매트릭스',
      shortLabel: '전체표',
      icon: <Table2 className="w-3.5 h-3.5" />,
    },
  ];

  // CRM 고객 배송·재연락 일정 양방향 연동 (휴무일 배송 충돌 즉시 감지)
  const crmEventsByDay = useMemo(() => {
    const sourceList = (customersProp && customersProp.length > 0
      ? customersProp
      : getCachedCustomers()
    ).filter((c) => !c.deletedAt && c.status !== '취소/보류');
    const map: Record<number, { type: 'delivery' | 'followup'; customer: CustomerItem }[]> = {};
    for (const c of sourceList) {
      if (c.deliveryDate && c.deliveryDate.startsWith(currentYearMonth)) {
        const d = parseInt(c.deliveryDate.slice(8, 10), 10);
        if (d >= 1 && d <= 31) {
          if (!map[d]) map[d] = [];
          map[d].push({ type: 'delivery', customer: c });
        }
      }
      if (c.followUpDate && c.followUpDate.startsWith(currentYearMonth)) {
        const d = parseInt(c.followUpDate.slice(8, 10), 10);
        if (d >= 1 && d <= 31) {
          if (!map[d]) map[d] = [];
          map[d].push({ type: 'followup', customer: c });
        }
      }
    }
    return map;
  }, [customersProp, currentYearMonth]);
  const selectedDayCrmEvents = crmEventsByDay[currentDay] || [];


  return (
    <ScheduleModalBody
      ctx={{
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
      }}
    />
  );
};
