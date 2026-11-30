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
  compressImageFile,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
  generateContentWithTier1Retry,
} from '../utils/aiImageParser';
import {
  GitHubSyncConfig,
  loadGitHubSyncConfig,
} from '../utils/careTableParser';
import { isFriendRestrictedMode } from '../utils/friendAccessGuard';

export const USER_NAME_STORAGE_KEY = 'himart_gj_user_name';
export const SCHEDULES_STORAGE_KEY = 'himart_gj_schedules_v4';
export const SCHEDULE_UPDATED_EVENT = 'himart_gj_schedule_updated';

export const OBSOLETE_FAKE_NAMES = new Set<string>([]);

// 성명 패턴 스캔 시 제외할 직책/근태/요약 키워드
const NON_NAME_KEYWORDS = new Set([
  '합계',
  '총계',
  '소계',
  '총인원',
  '총근무인원',
  '근무인원',
  '결원',
  '사용연차',
  '성명',
  '이름',
  '사원명',
  '직원명',
  '성함',
  '근무자',
  '구분',
  '담당',
  '직책',
  '부서',
  '코너',
  '직급',
  '파트',
  '비고',
  '대형',
  '생활',
  '주방',
  '쿠쿠',
  '모바일',
  '애플',
  '통신',
  '점장',
  '부점장',
  '지점장',
  '판매사',
  '선임',
  '수석',
  '책임',
  '사원',
  '대리',
  '과장',
  '차장',
  '부장',
  '연차',
  '반차',
  '교육',
  '회의',
  '휴무',
  '휴가',
  '정상',
  '출근',
  '근무',
  '오전',
  '오후',
  '월요일',
  '화요일',
  '수요일',
  '목요일',
  '금요일',
  '토요일',
  '일요일',
  '일자',
  '날짜',
  '요일',
  '페이지',
  '오전반차',
  '오후반차',
  '정규휴무',
  '정기휴무',
  '특별휴가',
  '연차휴가',
  '정상근무',
  '출장',
  '하계',
  '동계',
  '리프',
  '생주',
  '미화',
  '출휴',
  '사가',
]);

export type DayScheduleCode =
  | '' // 정상 출근
  | 'O' // 정기 휴무
  | '연차' // 연차
  | 'V' // 휴가(Summer/Refresh)
  | '반차' // 반차
  | '교육' // 교육
  | '회의' // 회의
  | 'HP' // HP 근무
  | '출휴' // 출산휴가
  | '사가'; // 사규/경조휴가

export interface EmployeeMonthlySchedule {
  name: string;
  role: string;
  /** key: "1" ~ "31", value: DayScheduleCode */
  days: Record<string, DayScheduleCode>;
}

export interface MonthlyScheduleData {
  yearMonth: string; // 'YYYY-MM', e.g., '2026-10'
  updatedAt: string;
  employees: EmployeeMonthlySchedule[];
  isRegistered?: boolean;
}

export type SchedulesMap = Record<string, MonthlyScheduleData>;

export function isOffDayCode(code?: string): boolean {
  const c = (code || '').trim().toUpperCase();
  return (
    c === 'O' ||
    c === '연차' ||
    c === 'V' ||
    c === '출휴' ||
    c === '사가' ||
    c === '휴무' ||
    c === '휴가'
  );
}

// 기본 직원 명단 (보안 정책상 정적 하드코딩 비움 — 구글 시트/로컬 월간 휴무표에서 동적 생성)
export const GWANGJU_STAFF_ROSTER: { name: string; role: string }[] = [];

const NAME_TYPO_MAP: Record<string, string> = {};

/**
 * 비공개 구글 시트(_매장공유_휴무표) 또는 로컬에 로드된 월간 휴무표 데이터의 employees 배열에서
 * 중복 없는 직원 이름·담당 목록을 동적으로 추출합니다 (최신 월 우선).
 */
export function extractDynamicStaffRoster(
  schedules?: SchedulesMap
): { name: string; role: string }[] {
  const map = schedules ?? loadAllSchedules();
  const sortedKeys = Object.keys(map)
    .filter((k) => Array.isArray(map[k]?.employees) && map[k].employees.length > 0)
    .sort()
    .reverse();

  const seen = new Set<string>();
  const roster: { name: string; role: string }[] = [];
  for (const ymKey of sortedKeys) {
    for (const emp of map[ymKey].employees) {
      const cleanName = (emp?.name || '').trim();
      if (!cleanName || seen.has(cleanName)) continue;
      seen.add(cleanName);
      roster.push({
        name: cleanName,
        role: (emp?.role || '').trim() || '매장',
      });
    }
  }
  return roster;
}

export function loadSavedUserName(): string {
  try {
    const raw = localStorage.getItem(USER_NAME_STORAGE_KEY)?.trim() || '';
    if (raw && OBSOLETE_FAKE_NAMES.has(raw)) {
      localStorage.removeItem(USER_NAME_STORAGE_KEY);
    } else if (raw) {
      if (NAME_TYPO_MAP[raw]) {
        const corrected = NAME_TYPO_MAP[raw];
        localStorage.setItem(USER_NAME_STORAGE_KEY, corrected);
        return corrected;
      }
      return raw;
    }
    // 전역 통합 환경설정의 담당 컨설턴트 성함을 자동 기본값으로 연동 (중복 입력 방지)
    const prof = loadConsultantProfile();
    const profName = (prof?.name || '').trim();
    if (profName && profName !== '전문 상담사' && !OBSOLETE_FAKE_NAMES.has(profName)) {
      return NAME_TYPO_MAP[profName] || profName;
    }
    return '';
  } catch {
    return '';
  }
}

export function saveUserName(name: string): void {
  try {
    const raw = name.trim();
    const clean = NAME_TYPO_MAP[raw] || raw;
    if (clean) {
      localStorage.setItem(USER_NAME_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(USER_NAME_STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent(SCHEDULE_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

function parseUpdatedAtMs(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const s = String(val ?? '').trim();
  if (!s) return 0;
  if (/^\d{10,15}$/.test(s)) return Number(s);
  const iso = s.replace(/\./g, '-').replace(/\s+/g, ' ').trim().replace(' ', 'T');
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

export function loadAllSchedules(): SchedulesMap {
  if (isFriendRestrictedMode()) return {};
  try {
    // 구버전 하드코딩 캐시 키 정리
    localStorage.removeItem('himart_gj_schedules_v1');
    localStorage.removeItem('himart_gj_schedules_v2');
    localStorage.removeItem('himart_gj_schedules_v3');

    const raw = localStorage.getItem(SCHEDULES_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as SchedulesMap;
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }

    // 비정상 샘플 이름이 포함된 구버전 월 데이터 필터링
    const cleanedMap: SchedulesMap = {};
    for (const ymKey of Object.keys(parsed)) {
      const monthObj = parsed[ymKey];
      const emps = monthObj?.employees;
      if (!Array.isArray(emps)) continue;
      if (emps.some((e) => OBSOLETE_FAKE_NAMES.has((e?.name || '').trim()))) {
        continue;
      }
      const [ymY, ymM] = ymKey.split('-').map(Number);
      const maxDaysForYm =
        ymY && ymM ? new Date(ymY, ymM, 0).getDate() : 31;
      cleanedMap[ymKey] = {
        ...monthObj,
        updatedAt:
          typeof monthObj.updatedAt === 'number'
            ? new Date(monthObj.updatedAt)
                .toISOString()
                .slice(0, 16)
                .replace('T', ' ')
            : String(monthObj.updatedAt || ''),
        employees: emps.map((e) => {
          const normalizedDays: Record<string, DayScheduleCode> = {};
          if (e.days && typeof e.days === 'object') {
            for (const [dKey, rawVal] of Object.entries(e.days)) {
              const dNum = parseInt(dKey, 10);
              if (!dNum || dNum < 1 || dNum > maxDaysForYm) continue;
              const norm = normalizeScheduleCode(String(rawVal || ''));
              if (norm) {
                normalizedDays[String(dNum)] = norm;
              }
            }
          }
          return {
            ...e,
            name: NAME_TYPO_MAP[e.name] || e.name,
            days: normalizedDays,
          };
        }),
      };
    }

    return cleanedMap;
  } catch {
    return {};
  }
}

export function saveAllSchedules(map: SchedulesMap): void {
  if (isFriendRestrictedMode()) return;
  try {
    localStorage.setItem(SCHEDULES_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(SCHEDULE_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export function syncSchedulesToDevServer(map: SchedulesMap): void {
  if (isFriendRestrictedMode()) return;
  try {
    fetch('/api/schedule/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schedules: map }),
    }).catch(() => {});
  } catch {
    // ignore
  }
}

/**
 * [원격 동기화 1] 서버/GitHub에 배포된 최신 휴무표(/schedule-data.json) 자동 가져오기 및 병합
 */
export async function fetchRemoteSchedules(): Promise<SchedulesMap | null> {
  if (isFriendRestrictedMode()) return null;
  try {
    let ghMap: SchedulesMap | null = null;
    let staticMap: SchedulesMap | null = null;
    const gh = loadGitHubSyncConfig();
    const branch = gh.branch || 'main';

    if (gh.repo) {
      try {
        const ghApiUrl = `https://api.github.com/repos/${gh.repo}/contents/public/schedule-data.json?ref=${branch}`;
        const headers: Record<string, string> = {
          Accept: 'application/vnd.github.v3.raw',
        };
        if (gh.token) {
          headers.Authorization = `Bearer ${gh.token}`;
        }
        const ghRes = await fetch(ghApiUrl, {
          cache: 'no-store',
          headers,
        });
        if (ghRes.ok) {
          ghMap = (await ghRes.json()) as SchedulesMap;
        }
      } catch {
        // ignore github fetch error and fallback to static schedule-data.json
      }
    }

    try {
      const res = await fetch(`./schedule-data.json?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        staticMap = (await res.json()) as SchedulesMap;
      }
    } catch {
      // ignore
    }

    // GitHub 데이터와 로컬 정적 파일(./schedule-data.json)을 모두 확인하여 월별로 더 최신(updatedAt)인 데이터를 채택
    const remoteMap: SchedulesMap = {};
    if (ghMap && typeof ghMap === 'object') {
      Object.assign(remoteMap, ghMap);
    }
    if (staticMap && typeof staticMap === 'object') {
      for (const [ym, stMonth] of Object.entries(staticMap)) {
        if (!stMonth || !Array.isArray(stMonth.employees)) continue;
        const existing = remoteMap[ym];
        if (
          !existing ||
          !existing.updatedAt ||
          (stMonth.updatedAt &&
            parseUpdatedAtMs(stMonth.updatedAt) >=
              parseUpdatedAtMs(existing.updatedAt))
        ) {
          remoteMap[ym] = stMonth;
        }
      }
    }

    if (Object.keys(remoteMap).length === 0) {
      return null;
    }

    const localMap = loadAllSchedules();
    const merged: SchedulesMap = { ...localMap };
    let hasChanges = false;

    for (const [ym, remoteMonth] of Object.entries(remoteMap)) {
      if (!remoteMonth || !Array.isArray(remoteMonth.employees)) continue;
      const localMonth = localMap[ym];
      if (
        !localMonth ||
        localMonth.isRegistered === false ||
        !localMonth.updatedAt ||
        (remoteMonth.updatedAt &&
          parseUpdatedAtMs(remoteMonth.updatedAt) >=
            parseUpdatedAtMs(localMonth.updatedAt))
      ) {
        merged[ym] = remoteMonth;
        hasChanges = true;
      }
    }

    if (hasChanges) {
      saveAllSchedules(merged);
    }
    return merged;
  } catch {
    return null;
  }
}

/**
 * [원격 동기화 2] 관리자가 휴무표를 업로드하거나 수정했을 때 GitHub 저장소(public/schedule-data.json)에 자동 배포
 */
export async function publishSchedulesToGitHub(
  schedulesMap: SchedulesMap,
  config?: GitHubSyncConfig
): Promise<boolean> {
  try {
    const gh = config || loadGitHubSyncConfig();
    const repo = gh.repo.trim();
    const token = gh.token.trim();
    const branch = gh.branch.trim() || 'main';
    if (!repo || !token) return false;

    const filePath = 'public/schedule-data.json';
    const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;

    let currentSha: string | undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (getRes.ok) {
      const info = await getRes.json();
      currentSha = info.sha;
    }

    const jsonText = JSON.stringify(schedulesMap, null, 2);
    const bytes = new TextEncoder().encode(jsonText);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const base64Content = btoa(binary);

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `chore: 월간 휴무표 데이터 자동 동기화 (${new Date().toISOString().slice(0, 10)})`,
        content: base64Content,
        branch,
        ...(currentSha ? { sha: currentSha } : {}),
      }),
    });

    return putRes.ok;
  } catch {
    return false;
  }
}

export function getOrCreateMonthSchedule(
  schedules: SchedulesMap,
  yearMonth: string
): MonthlyScheduleData {
  if (schedules[yearMonth]) {
    return {
      ...schedules[yearMonth],
      isRegistered: schedules[yearMonth].isRegistered ?? true,
    };
  }
  // 등록되지 않은 월이거나 삭제된 월인 경우 가장 최근 등록된 월의 직원 명단(또는 기본 명단)으로 빈 휴무표 반환
  const sortedKeys = Object.keys(schedules)
    .filter((k) => schedules[k]?.employees?.length > 0)
    .sort();
  const baseRoster =
    sortedKeys.length > 0
      ? schedules[sortedKeys[sortedKeys.length - 1]].employees
      : GWANGJU_STAFF_ROSTER;

  return {
    yearMonth,
    updatedAt: '미등록 (사진/엑셀 업로드로 등록 가능)',
    isRegistered: false,
    employees: baseRoster.map((emp) => ({
      name: emp.name,
      role: emp.role,
      days: {},
    })),
  };
}

/**
 * [2-1] 근태 기호 유연 정규화
 */
export function normalizeScheduleCode(raw: string): DayScheduleCode {
  const rawTrim = String(raw ?? '').trim();
  if (!rawTrim) return '';
  const s = rawTrim.toUpperCase();

  // 출산휴가 ('출휴')
  if (s === '출휴' || s.includes('출휴') || s.includes('출산')) {
    return '출휴';
  }

  // 사규/경조휴가 ('사가')
  if (
    s === '사가' ||
    s.includes('사가') ||
    s.includes('사규') ||
    s.includes('경조')
  ) {
    return '사가';
  }

  // 정기 휴무 ('O')
  if (
    s === 'O' ||
    s === '○' ||
    s === '●' ||
    s === '◯' ||
    s === '0' ||
    s === 'ㅇ' ||
    s === '휴무' ||
    s === '휴' ||
    s === '정규휴무' ||
    s === '정기휴무' ||
    s === 'OFF' ||
    s.includes('정규휴무') ||
    s.includes('정기휴무')
  ) {
    return 'O';
  }

  // 연차 ('연차')
  if (s === '연차' || s === '연' || s === '연차휴가' || s.includes('연차')) {
    return '연차';
  }

  // 휴가 ('V')
  if (
    s === 'V' ||
    s === '휴가' ||
    s === '하계' ||
    s === '동계' ||
    s === '리프' ||
    s === '특별휴가' ||
    s.includes('휴가') ||
    s.includes('하계') ||
    s.includes('동계') ||
    s.includes('리프')
  ) {
    return 'V';
  }

  // 반차 ('반차')
  if (
    s === '반차' ||
    s === '반' ||
    s === '오전반차' ||
    s === '오후반차' ||
    s.includes('반차')
  ) {
    return '반차';
  }

  // 교육 ('교육')
  if (
    s === '교육' ||
    s === '교' ||
    s === '출장' ||
    s.includes('교육') ||
    s.includes('출장')
  ) {
    return '교육';
  }

  // 회의 ('회의')
  if (s === '회의' || s === '회' || s.includes('회의')) {
    return '회의';
  }

  // HP ('HP')
  if (s === 'HP' || s.includes('HP')) {
    return 'HP';
  }

  // 정상 출근 ('근무', '정상', '정상근무', '출근', '-', '' 또는 숫자)
  if (
    s === '근무' ||
    s === '정상' ||
    s === '정상근무' ||
    s === '출근' ||
    s === '-' ||
    s === '_' ||
    /^\d+(\.\d+)?$/.test(s)
  ) {
    return '';
  }

  return '';
}

/**
 * 한글 인명(2~4글자) 여부 판별 (요약/직책/근태 어휘 제외)
 */
function isValidKoreanStaffName(raw: string): boolean {
  const clean = String(raw || '')
    .replace(/\s+/g, '')
    .replace(/^\d+[.)]?\s*/, '')
    .trim();
  if (!clean || clean.length < 2 || clean.length > 4) return false;
  if (OBSOLETE_FAKE_NAMES.has(clean) || NON_NAME_KEYWORDS.has(clean)) {
    return false;
  }
  if (
    clean.includes('인원') ||
    clean.includes('합계') ||
    clean.includes('소계') ||
    clean.includes('결원') ||
    clean.includes('연차') ||
    clean.includes('휴무') ||
    clean.includes('휴가') ||
    clean.includes('계획') ||
    clean.includes('성명') ||
    clean.includes('이름') ||
    clean.includes('담당') ||
    clean.includes('직책') ||
    clean.includes('구분') ||
    clean.includes('페이지') ||
    clean.includes('근무')
  ) {
    return false;
  }
  return /^[가-힣]{2,4}$/.test(clean);
}

/**
 * 셀 값에서 1~31일 날짜 정수를 추출
 */
function extractDayNumberFromCell(cellVal: any): number | null {
  if (cellVal === null || cellVal === undefined || cellVal === '') return null;

  if (cellVal instanceof Date && !isNaN(cellVal.getTime())) {
    return cellVal.getDate();
  }

  if (typeof cellVal === 'number') {
    if (Number.isInteger(cellVal) && cellVal >= 1 && cellVal <= 31) {
      return cellVal;
    }
    // 엑셀 시리얼 날짜 (예: 2020년~2035년 -> 약 43831 ~ 49675)
    if (cellVal >= 43000 && cellVal <= 52000) {
      const utcDays = Math.floor(cellVal - 25569);
      const d = new Date(utcDays * 86400 * 1000);
      const day = d.getUTCDate();
      if (day >= 1 && day <= 31) return day;
    }
    return null;
  }

  const str = String(cellVal).trim();
  if (!str) return null;

  // 1) 단순 숫자 "1" ~ "31" 또는 "1일" ~ "31일" 또는 "1(목)" / "1일(목)"
  const mSimple = str.match(
    /^0?([1-9]|[12]\d|3[01])\s*(?:일)?(?:\s*[(（][월화수목금토일][)）])?$/
  );
  if (mSimple) {
    return parseInt(mSimple[1], 10);
  }

  // 2) YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD
  const mFullDate = str.match(
    /^20\d{2}\s*[-./년]\s*\d{1,2}\s*[-./월]\s*0?([1-9]|[12]\d|3[01])\s*일?/
  );
  if (mFullDate) {
    return parseInt(mFullDate[1], 10);
  }

  // 3) MM/DD, MM-DD, MM.DD (예: 10/1, 10-01, 11.1)
  const mMonthDay = str.match(
    /^(?:0?[1-9]|1[0-2])\s*[-./월]\s*0?([1-9]|[12]\d|3[01])\s*(?:일)?(?:\s*[(（][월화수목금토일][)）])?$/
  );
  if (mMonthDay) {
    return parseInt(mMonthDay[1], 10);
  }

  return null;
}

/**
 * 텍스트에서 연-월('YYYY-MM') 자동 감지
 */
export function detectYearMonthFromText(
  text: string,
  fallbackYear: number
): string | null {
  if (!text) return null;
  const s = String(text);

  // 2026년 11월, 2026년_11월, 2026-11, 2026.10 등
  const ymMatch = s.match(/20(\d{2})[\s년.\-/_]+(0?[1-9]|1[0-2])(?:\s*월|[^0-9]|$)/);
  if (ymMatch) {
    const y = 2000 + parseInt(ymMatch[1], 10);
    const m = parseInt(ymMatch[2], 10);
    return `${y}-${String(m).padStart(2, '0')}`;
  }

  // "11월 휴무", "11월" 등
  const mOnlyMatch = s.match(/(?:^|[^0-9])(0?[1-9]|1[0-2])\s*월/);
  if (mOnlyMatch) {
    const m = parseInt(mOnlyMatch[1], 10);
    if (m >= 1 && m <= 12) {
      return `${fallbackYear}-${String(m).padStart(2, '0')}`;
    }
  }

  return null;
}

/**
 * 엑셀 업로드 시: 하드코딩 명단을 강제하지 않고 엑셀에 적힌 직원 명단과 근태(days)를 100% 신뢰하여 반영
 * (직책 누락 시 기존 로드된 월간 휴무표 직책 정보로 자동 보완)
 */
function finalizeExcelEmployees(
  rawList: { name: string; role: string; days: Record<string, DayScheduleCode> }[]
): EmployeeMonthlySchedule[] {
  const result: EmployeeMonthlySchedule[] = [];
  const seenNames = new Set<string>();
  const dynamicRoster = extractDynamicStaffRoster();

  for (const item of rawList) {
    const cleanRawName = item.name.replace(/\s+/g, '').trim();
    if (!cleanRawName || OBSOLETE_FAKE_NAMES.has(cleanRawName)) continue;
    const finalName = NAME_TYPO_MAP[cleanRawName] || cleanRawName;

    const stdMatch = dynamicRoster.find((s) => s.name === finalName);
    const rawRole = (item.role || '').trim();
    const finalRole =
      rawRole && rawRole !== '매장'
        ? rawRole
        : stdMatch?.role || rawRole || '매장';

    if (seenNames.has(finalName)) {
      const existing = result.find((e) => e.name === finalName);
      if (existing) {
        existing.days = { ...existing.days, ...item.days };
        if (existing.role === '매장' && finalRole !== '매장') {
          existing.role = finalRole;
        }
      }
    } else {
      seenNames.add(finalName);
      result.push({
        name: finalName,
        role: finalRole,
        days: { ...item.days },
      });
    }
  }

  return result;
}

/**
 * 사진(이미지) AI OCR 업로드 전용:
 * 기존 로드된 휴무표 직원 명단 기준으로 1글자 OCR 오인식만 보정하되,
 * 새로운 직원 이름이 있으면 누락시키지 않고 그대로 포함하며 날짜별 근태(days)는 100% 그대로 보존합니다.
 */
export function reconcileOcrEmployees(
  rawList: { no?: number; name: string; role: string; days: Record<string, DayScheduleCode> }[]
): EmployeeMonthlySchedule[] {
  const dynamicRoster = extractDynamicStaffRoster();
  return rawList.map((r) => {
    const rawName = r.name.replace(/\s+/g, '').trim();
    const typoCorrected = NAME_TYPO_MAP[rawName] || rawName;

    // 1) 정확히 일치하는 기존 로드 직원 확인
    const exactMatch = dynamicRoster.find(
      (s) => s.name === typoCorrected
    );
    if (exactMatch) {
      return {
        name: exactMatch.name,
        role: r.role && r.role !== '매장' ? r.role : exactMatch.role,
        days: r.days || {},
      };
    }

    // 2) 담당(role)이 같고 이름 3글자 중 2글자가 일치하는 1글자 OCR 깨짐 보정
    const fuzzyOcrMatch = dynamicRoster.find((s) => {
      if (s.name.length !== 3 || typoCorrected.length !== 3) return false;
      let matchChars = 0;
      for (let i = 0; i < 3; i++) {
        if (s.name[i] === typoCorrected[i]) matchChars++;
      }
      const sameRole =
        r.role &&
        (s.role.includes(r.role) || r.role.includes(s.role));
      return matchChars >= 2 && sameRole;
    });

    if (fuzzyOcrMatch) {
      return {
        name: fuzzyOcrMatch.name,
        role: fuzzyOcrMatch.role,
        days: r.days || {},
      };
    }

    // 3) 신규 직원 또는 타 지점 직원은 이름/담당/근태 모두 100% 그대로 유지
    return {
      name: typoCorrected,
      role: r.role || '매장',
      days: r.days || {},
    };
  });
}

/**
 * [1] 양식이 바뀌어도 절대 실패하지 않는 '3중 만능 엑셀/CSV 파서 + AI 자동 폴백'
 * 1단계(자율 격자 위치 탐색) ➔ 2단계(세로형 Long DB & 요약형 표 호환) ➔ 3단계(Gemini AI 만능 폴백)
 */
export async function parseUniversalExcelSchedule(
  wb: XLSX.WorkBook,
  fileName: string,
  fallbackYearMonth: string
): Promise<{
  yearMonth: string;
  employees: EmployeeMonthlySchedule[];
  prevYearMonth?: string;
  prevMonthPatch?: Record<string, Record<string, DayScheduleCode>>;
}> {
  const defaultYear =
    parseInt(fallbackYearMonth.split('-')[0], 10) || new Date().getFullYear();

  let detectedYearMonth =
    detectYearMonthFromText(fileName, defaultYear) || fallbackYearMonth;

  const sheetCsvTexts: string[] = [];

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    if (!sheet) continue;

    const ymFromSheetName = detectYearMonthFromText(sheetName, defaultYear);
    if (ymFromSheetName) {
      detectedYearMonth = ymFromSheetName;
    }

    const rows = XLSX.utils.sheet_to_json<any[]>(sheet, {
      header: 1,
      defval: '',
    });
    if (!rows || rows.length === 0) continue;

    // 상단 1~10행 셀 텍스트에서 연/월 자동 감지
    for (let rIdx = 0; rIdx < Math.min(rows.length, 10); rIdx++) {
      const rowText = (rows[rIdx] || []).map((c) => String(c ?? '')).join(' ');
      const ymFromRow = detectYearMonthFromText(rowText, defaultYear);
      if (ymFromRow) {
        detectedYearMonth = ymFromRow;
        break;
      }
    }

    // 3단계 폴백 대비 CSV 텍스트 보관
    const csvText = XLSX.utils.sheet_to_csv(sheet, { blankrows: false }).trim();
    if (csvText) {
      sheetCsvTexts.push(`[시트: ${sheetName}]\n${csvText}`);
    }

    const [targetY, targetM] = detectedYearMonth.split('-').map(Number);
    const maxDaysInTargetMonth =
      targetY && targetM ? new Date(targetY, targetM, 0).getDate() : 31;
    const prevDateObj = new Date(
      targetY || defaultYear,
      (targetM || 1) - 2,
      1
    );
    const prevYearMonth = `${prevDateObj.getFullYear()}-${String(
      prevDateObj.getMonth() + 1
    ).padStart(2, '0')}`;

    // =========================================================================
    // [1단계] 가로형 격자 표(Matrix) 자율 위치 탐색 (헤더 위치·병합 무관)
    // =========================================================================
    let bestDateRowIdx = -1;
    let bestDayColMap: Record<number, number> = {};
    let bestPrevMonthDayColMap: Record<number, number> = {};
    let maxDayCount = 0;

    // 상단 1~20행 전체를 스캔하여 날짜(1~31일)가 가장 많이 포함된 행 탐색 (절대 중간 break 금지)
    const scanHeaderLimit = Math.min(rows.length, 20);
    for (let rIdx = 0; rIdx < scanHeaderLimit; rIdx++) {
      const r = rows[rIdx] || [];
      const dayEntries: { cIdx: number; dayNum: number }[] = [];
      for (let cIdx = 0; cIdx < r.length; cIdx++) {
        const dayNum = extractDayNumberFromCell(r[cIdx]);
        if (dayNum !== null && dayNum >= 1 && dayNum <= 31) {
          dayEntries.push({ cIdx, dayNum });
        }
      }
      if (dayEntries.length < 7) continue;

      const firstOneIdx = dayEntries.findIndex((e) => e.dayNum === 1);
      const foundDays: Record<number, number> = {};
      const prevMonthDays: Record<number, number> = {};

      if (firstOneIdx !== -1) {
        // 첫 번째 1일 이전에 위치한 20~31일 열들은 전월 말일(prevMonthDayColMap)로 분리
        for (let i = 0; i < firstOneIdx; i++) {
          const { cIdx, dayNum } = dayEntries[i];
          if (dayNum >= 20 && dayNum <= 31 && prevMonthDays[dayNum] === undefined) {
            prevMonthDays[dayNum] = cIdx;
          }
        }
        // 첫 번째 1일부터 오른쪽으로 진행하면서 날짜가 증가하는 구간만 당월에 등록
        let prevDayNum = 0;
        for (let i = firstOneIdx; i < dayEntries.length; i++) {
          const { cIdx, dayNum } = dayEntries[i];
          if (dayNum < prevDayNum) {
            break;
          }
          if (dayNum <= maxDaysInTargetMonth && foundDays[dayNum] === undefined) {
            foundDays[dayNum] = cIdx;
          }
          prevDayNum = dayNum;
        }
      } else {
        for (const { cIdx, dayNum } of dayEntries) {
          if (dayNum <= maxDaysInTargetMonth && foundDays[dayNum] === undefined) {
            foundDays[dayNum] = cIdx;
          }
        }
      }

      const count = Object.keys(foundDays).length;
      if (count > maxDayCount) {
        maxDayCount = count;
        bestDateRowIdx = rIdx;
        bestDayColMap = foundDays;
        bestPrevMonthDayColMap = prevMonthDays;
      }
    }

    if (maxDayCount >= 7) {
      const dateColSet = new Set<number>([
        ...Object.values(bestDayColMap),
        ...Object.values(bestPrevMonthDayColMap),
      ]);

      // 성명 열(nameColIdx) 및 담당/직책 열(roleColIdx) 자율 탐색
      // 방법 A: 상단 1~20행에서 키워드 탐색 (날짜 행과 다른 줄이어도 독립 탐색)
      let keywordNameColIdx = -1;
      let keywordRoleColIdx = -1;

      for (let rIdx = 0; rIdx < scanHeaderLimit; rIdx++) {
        const r = rows[rIdx] || [];
        for (let cIdx = 0; cIdx < Math.min(r.length, 15); cIdx++) {
          const cleanCell = String(r[cIdx] ?? '').replace(/\s+/g, '');
          if (!cleanCell) continue;
          if (
            keywordNameColIdx === -1 &&
            (cleanCell.includes('성명') ||
              cleanCell.includes('이름') ||
              cleanCell.includes('사원명') ||
              cleanCell.includes('직원명') ||
              cleanCell.includes('성함') ||
              cleanCell.includes('근무자'))
          ) {
            keywordNameColIdx = cIdx;
          }
          if (
            keywordRoleColIdx === -1 &&
            (cleanCell.includes('담당') ||
              cleanCell.includes('직책') ||
              cleanCell.includes('부서') ||
              cleanCell.includes('코너') ||
              cleanCell.includes('직급') ||
              cleanCell.includes('파트'))
          ) {
            keywordRoleColIdx = cIdx;
          }
        }
      }

      // 방법 B: 데이터 패턴 자율 스캔 (좌측 0~10번 열 중 2~4글자 한글 이름이 가장 많이 등장하는 열 계산)
      let patternNameColIdx = -1;
      let maxNameHits = 0;
      const maxColToScan = 10;

      for (let cIdx = 0; cIdx <= maxColToScan; cIdx++) {
        let hits = 0;
        for (let rIdx = 0; rIdx < rows.length; rIdx++) {
          if (rIdx === bestDateRowIdx) continue;
          const cellStr = String(rows[rIdx]?.[cIdx] ?? '').trim();
          if (isValidKoreanStaffName(cellStr)) {
            hits++;
          }
        }
        if (hits > maxNameHits) {
          maxNameHits = hits;
          patternNameColIdx = cIdx;
        }
      }

      // 키워드 열에 실제 한글 이름이 2명 이상 있는지 검증, 없으면 패턴 스캔 열 채택
      let nameColIdx = keywordNameColIdx;
      if (nameColIdx !== -1) {
        let keywordHits = 0;
        for (let rIdx = 0; rIdx < rows.length; rIdx++) {
          if (rIdx === bestDateRowIdx) continue;
          if (isValidKoreanStaffName(String(rows[rIdx]?.[nameColIdx] ?? ''))) {
            keywordHits++;
          }
        }
        if (keywordHits < 2 && maxNameHits >= 2) {
          nameColIdx = patternNameColIdx;
        }
      } else if (patternNameColIdx !== -1) {
        nameColIdx = patternNameColIdx;
      } else {
        nameColIdx = 0;
      }

      // roleColIdx 결정: 키워드로 못 찾았으면 nameColIdx + 1 또는 nameColIdx - 1 중 직책 텍스트가 있는 열 자동 탐색
      let roleColIdx =
        keywordRoleColIdx !== -1 && keywordRoleColIdx !== nameColIdx
          ? keywordRoleColIdx
          : -1;

      if (roleColIdx === -1) {
        const candidates = [nameColIdx + 1, nameColIdx - 1].filter(
          (c) => c >= 0 && !dateColSet.has(c)
        );
        for (const candCol of candidates) {
          let roleLikeCount = 0;
          for (let rIdx = bestDateRowIdx + 1; rIdx < rows.length; rIdx++) {
            const val = String(rows[rIdx]?.[candCol] ?? '').trim();
            if (
              val &&
              val.length >= 1 &&
              val.length <= 10 &&
              !/^\d+$/.test(val)
            ) {
              roleLikeCount++;
            }
          }
          if (roleLikeCount >= 2) {
            roleColIdx = candCol;
            break;
          }
        }
      }

      const matrixEmployees: {
        name: string;
        role: string;
        days: Record<string, DayScheduleCode>;
      }[] = [];
      const prevMonthPatch: Record<string, Record<string, DayScheduleCode>> = {};

      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        if (rIdx <= bestDateRowIdx) continue;
        const r = rows[rIdx] || [];

        const fullRowText = r.map((c) => String(c ?? '')).join(' ');
        if (
          fullRowText.includes('연중 휴가계획') ||
          fullRowText.includes('연중휴가') ||
          fullRowText.includes('지원현황')
        ) {
          break;
        }

        const rawName = String(r[nameColIdx] ?? '')
          .replace(/\s+/g, '')
          .replace(/^\d+[.)]?\s*/, '')
          .trim();

        if (!isValidKoreanStaffName(rawName)) continue;

        // 행 전체에 합계/근무인원/결원 요약 키워드가 있으면 스킵
        const rowJoined = r
          .slice(0, Math.min(r.length, 6))
          .map((c) => String(c ?? ''))
          .join(' ');
        if (
          rowJoined.includes('근무인원') ||
          rowJoined.includes('결원') ||
          rowJoined.includes('합계') ||
          rowJoined.includes('총계')
        ) {
          continue;
        }

        const days: Record<string, DayScheduleCode> = {};
        Object.entries(bestDayColMap).forEach(([dayStr, colIdx]) => {
          if (colIdx === nameColIdx || colIdx === roleColIdx) return;
          const code = normalizeScheduleCode(String(r[colIdx] ?? ''));
          if (code) {
            days[dayStr] = code;
          }
        });

        const finalEmpName = NAME_TYPO_MAP[rawName] || rawName;
        if (Object.keys(bestPrevMonthDayColMap).length > 0) {
          const prevDaysForEmp: Record<string, DayScheduleCode> = {};
          Object.entries(bestPrevMonthDayColMap).forEach(([dayStr, colIdx]) => {
            if (colIdx === nameColIdx || colIdx === roleColIdx) return;
            const code = normalizeScheduleCode(String(r[colIdx] ?? ''));
            prevDaysForEmp[dayStr] = code;
          });
          prevMonthPatch[finalEmpName] = prevDaysForEmp;
        }

        const rawRole =
          roleColIdx >= 0 ? String(r[roleColIdx] ?? '').trim() : '';

        matrixEmployees.push({
          name: rawName,
          role: rawRole || '매장',
          days,
        });
      }

      const finalizedMatrix = finalizeExcelEmployees(matrixEmployees);
      if (finalizedMatrix.length >= 3) {
        return {
          yearMonth: detectedYearMonth,
          employees: finalizedMatrix,
          ...(Object.keys(prevMonthPatch).length > 0
            ? { prevYearMonth, prevMonthPatch }
            : {}),
        };
      }
    }

    // =========================================================================
    // [2단계] 세로형 일자별 표(Long DB: 날짜 | 성명 | 근태상태) & 요약형 표(Summary: 성명 | 일정요약)
    // =========================================================================
    const stage2Map = new Map<
      string,
      { name: string; role: string; days: Record<string, DayScheduleCode> }
    >();

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const r = rows[rIdx] || [];
      if (r.length < 2) continue;

      // 행 안에서 한글 이름 셀 찾기
      let rowName = '';
      let rowNameCol = -1;
      for (let cIdx = 0; cIdx < Math.min(r.length, 8); cIdx++) {
        const cand = String(r[cIdx] ?? '').replace(/\s+/g, '').trim();
        if (isValidKoreanStaffName(cand)) {
          rowName = cand;
          rowNameCol = cIdx;
          break;
        }
      }
      if (!rowName) continue;

      if (!stage2Map.has(rowName)) {
        stage2Map.set(rowName, { name: rowName, role: '매장', days: {} });
      }
      const empEntry = stage2Map.get(rowName)!;

      // 같은 행의 다른 셀들 분석:
      // 케이스 A: 요약형 문자열 (예: "10/1(O), 10/14(연차)" 또는 "1일(휴무), 6일(O)" 또는 "1, 6, 8, 9")
      // 케이스 B: 세로형 단일 일자 + 근태상태 (예: 날짜 셀 = "10/14" 또는 14, 상태 셀 = "연차" 또는 "O")
      let singleDayInRow: number | null = null;
      let singleCodeInRow: DayScheduleCode = '';

      for (let cIdx = 0; cIdx < r.length; cIdx++) {
        if (cIdx === rowNameCol) continue;
        const cellVal = r[cIdx];
        const cellStr = String(cellVal ?? '').trim();
        if (!cellStr) continue;

        // 요약형 패턴 1: "(10/)?14일?\s*[:(（]?\s*(O|연차|V|반차|교육|회의|HP|출휴|사가|휴무|휴가)"
        const summaryRegex =
          /(?:(?:0?[1-9]|1[0-2])\s*[-./월]\s*)?0?([1-9]|[12]\d|3[01])\s*일?\s*[(（:：-]?\s*(O|o|○|휴무|정기휴무|연차|V|v|휴가|반차|오전반차|오후반차|교육|회의|HP|출휴|출산|사가|사규|경조)\s*[)）]?/g;
        let matchSummary: RegExpExecArray | null;
        let matchedAnySummary = false;
        while ((matchSummary = summaryRegex.exec(cellStr)) !== null) {
          matchedAnySummary = true;
          const dNum = parseInt(matchSummary[1], 10);
          const code = normalizeScheduleCode(matchSummary[2]);
          if (dNum >= 1 && dNum <= maxDaysInTargetMonth && code) {
            empEntry.days[String(dNum)] = code;
          }
        }
        if (matchedAnySummary) continue;

        // 요약형 패턴 2: 쉼표로 구분된 휴무 일자 나열 (예: "1, 6, 8, 9, 15, 20")
        if (/^\d{1,2}(?:\s*,\s*\d{1,2}){2,}$/.test(cellStr)) {
          cellStr.split(',').forEach((part) => {
            const dNum = parseInt(part.trim(), 10);
            if (dNum >= 1 && dNum <= maxDaysInTargetMonth && !empEntry.days[String(dNum)]) {
              empEntry.days[String(dNum)] = 'O';
            }
          });
          continue;
        }

        // 세로형 단일 날짜인지 확인
        const maybeDay = extractDayNumberFromCell(cellVal);
        if (maybeDay !== null && singleDayInRow === null) {
          singleDayInRow = maybeDay;
          continue;
        }

        // 세로형 근태 코드인지 확인
        const maybeCode = normalizeScheduleCode(cellStr);
        if (maybeCode) {
          singleCodeInRow = maybeCode;
          continue;
        }

        // 직책/담당 텍스트 보완
        if (
          empEntry.role === '매장' &&
          cellStr.length >= 2 &&
          cellStr.length <= 8 &&
          !/^\d+$/.test(cellStr)
        ) {
          empEntry.role = cellStr;
        }
      }

      if (singleDayInRow !== null && singleDayInRow <= maxDaysInTargetMonth) {
        empEntry.days[String(singleDayInRow)] = singleCodeInRow || 'O';
      }
    }

    const stage2List = finalizeExcelEmployees(Array.from(stage2Map.values()));
    const stage2WithDays = stage2List.filter(
      (e) => Object.keys(e.days).length > 0
    );
    if (stage2WithDays.length >= 3) {
      return {
        yearMonth: detectedYearMonth,
        employees: stage2List,
      };
    }
  }

  // =========================================================================
  // [3단계] 초강력 Gemini AI 엑셀 폴백 (어떤 기상천외한 엑셀 양식도 100% 해결)
  // =========================================================================
  const apiKey = await ensureEffectiveGeminiApiKey();
  if (!apiKey || sheetCsvTexts.length === 0) {
    throw new Error(
      '엑셀 파일에서 직원 성명 및 휴무 데이터를 찾지 못했습니다.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const combinedCsv = sheetCsvTexts.join('\n\n').slice(0, 60000);

  const aiPrompt = `다음은 매장 월간 휴무표 엑셀/CSV 데이터입니다. 양식이 비정형이어도 표의 맥락을 파악하여 직원별 월간 스케줄 JSON으로 정확히 변환하세요.

[변환 규칙]
1. 파일명("${fileName}") 및 데이터 상단에서 연도(year, 기본 ${defaultYear})와 월(month, 1~12 정수)을 추출하세요.
2. 실제 직원(2~4글자 성명)과 담당/직책(role, 없으면 "매장")을 모두 추출하세요. ('총 근무인원', '결원', '합계' 등 요약 행은 제외)
3. 각 직원의 1일~31일 중 휴무/연차/휴가/반차/교육/회의/HP 일자를 찾아 schedule 배열에 { day: 1~31 정수, status: 기호 }로 반환하세요.
   - 정기휴무('O', '○', '0', '휴무', '휴', 'OFF') -> 'O'
   - 연차('연차', '연') -> '연차'
   - 휴가('V', '휴가', '리프', '하계', '동계') -> 'V'
   - 반차('반차', '반', '오전반차', '오후반차') -> '반차'
   - 교육('교육', '교', '출장') -> '교육'
   - 회의('회의', '회') -> '회의'
   - HP -> 'HP'
   - 정상 출근일은 생략하거나 status를 ''로 설정하세요.

[엑셀/CSV 원문]
${combinedCsv}`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      year: { type: Type.INTEGER },
      month: { type: Type.INTEGER },
      employees: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            role: { type: Type.STRING },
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
          required: ['name', 'role', 'schedule'],
        },
      },
    },
    required: ['month', 'employees'],
  };

  const { text: rawJsonText } = await generateContentWithTier1Retry(
    ai,
    GEMINI_MODELS,
    [{ role: 'user', parts: [{ text: aiPrompt }] }],
    {
      responseMimeType: 'application/json',
      responseSchema,
      maxOutputTokens: 16384,
    }
  );

  const cleanedJson = rawJsonText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsedAi = JSON.parse(cleanedJson);
  if (
    typeof parsedAi.month === 'number' &&
    parsedAi.month >= 1 &&
    parsedAi.month <= 12
  ) {
    const y =
      typeof parsedAi.year === 'number' && parsedAi.year >= 2024
        ? parsedAi.year
        : defaultYear;
    detectedYearMonth = `${y}-${String(parsedAi.month).padStart(2, '0')}`;
  }

  const [aiY, aiM] = detectedYearMonth.split('-').map(Number);
  const maxDaysAi = aiY && aiM ? new Date(aiY, aiM, 0).getDate() : 31;

  const aiEmployeesRaw: {
    name: string;
    role: string;
    days: Record<string, DayScheduleCode>;
  }[] = (parsedAi.employees || [])
    .filter((emp: any) => isValidKoreanStaffName(String(emp?.name || '')))
    .map((emp: any) => {
      const days: Record<string, DayScheduleCode> = {};
      if (Array.isArray(emp.schedule)) {
        for (const item of emp.schedule) {
          const dNum = Number(item?.day);
          if (dNum >= 1 && dNum <= maxDaysAi) {
            const code = normalizeScheduleCode(String(item?.status || ''));
            if (code) {
              days[String(dNum)] = code;
            }
          }
        }
      }
      return {
        name: String(emp.name || '').trim(),
        role: String(emp.role || '매장').trim(),
        days,
      };
    });

  const finalizedAi = finalizeExcelEmployees(aiEmployeesRaw);
  if (finalizedAi.length === 0) {
    throw new Error('엑셀 파일에서 유효한 직원 휴무 데이터를 추출하지 못했습니다.');
  }

  return {
    yearMonth: detectedYearMonth,
    employees: finalizedAi,
  };
}

/**
 * [통합 업로드 센터 공용] 월간 근무·휴무표 파일(엑셀/CSV 또는 사진)을
 * ScheduleModal과 100% 동일한 파서(3중 엑셀 파서 + Gemini Vision OCR)로 파싱해 SchedulesMap에 반영합니다.
 */
export async function parseScheduleFileForHub(
  file: File,
  fallbackYearMonth: string,
  existingSchedules?: SchedulesMap
): Promise<{
  nextSchedules: SchedulesMap;
  targetYearMonth: string;
  employeeCount: number;
  updatedAt: string;
}> {
  const baseSchedules = existingSchedules ?? loadAllSchedules();
  const dynamicRoster = extractDynamicStaffRoster(baseSchedules);
  const [fallbackYear] = fallbackYearMonth.split('-').map(Number);
  const resolvedFallbackYear =
    Number.isFinite(fallbackYear) && fallbackYear >= 2024
      ? fallbackYear
      : new Date().getFullYear();

  const updatedAt = formatUpdatedAtNow();
  let targetYearMonth = fallbackYearMonth;
  let parsedEmployees: EmployeeMonthlySchedule[] = [];
  let excelPrevYearMonth: string | undefined;
  let excelPrevMonthPatch:
    | Record<string, Record<string, DayScheduleCode>>
    | undefined;

  const detectedFromFileName = detectYearMonthFromText(
    file.name,
    resolvedFallbackYear
  );
  if (detectedFromFileName) {
    targetYearMonth = detectedFromFileName;
  }

  if (/\.(xlsx|xls|csv|tsv)$/i.test(file.name)) {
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
- 상단 타이틀(예: '10월 휴무 계획표', '11월 휴무 계획표')에서 해당 연도(year, 기본 ${resolvedFallbackYear})와 월(month, 1~12 정수)을 정확히 추출하세요.

[2. 표의 열(Column) 구조 및 칸 밀림(Column Shift) 절대 방지 규칙]
- 좌측 고정열: [사용연차] | [NO] | [성명] | [담당]
- 중앙 날짜열: [1일]부터 [31일](또는 해당 월 말일)까지의 세로 열 (상단 날짜 숫자 1~31 및 요일 세로줄 기준).
- 표 왼쪽 앞부분에 첫 번째 '1'일보다 먼저 나오는 전달 말일 열은 건너뛰고, 말일 오른쪽 다음 달 '1' 열도 제외하세요.
- 상단 '총 근무인원'·'결원' 요약 행 및 하단 합계 행은 제외하고 실제 직원 행만 추출하세요.

[3. 직원 명단 및 담당 추출 규칙]
- 이미지의 [성명] 및 [담당] 열에 적힌 실제 직원을 누락 없이 그대로 추출하세요.${
      dynamicRoster.length > 0
        ? `\n- 참고용 기존 로드 명단(신규 직원은 누락 없이 추가): ${dynamicRoster
            .map((r, i) => `${i + 1}: ${r.name}(${r.role})`)
            .join(', ')}`
        : ''
    }

[4. 기호 정규화 및 1~31일 전수 매핑 규칙]
- 동그라미('O', 'o', '○', '0', 'ㅇ', '휴무', 'OFF') -> 무조건 대문자 'O'
- 빈칸, 공백, '-', '근무', '정상', '출근' -> ''
- '연차', 'V', '반차', '교육', '회의', 'HP', '출휴', '사가' -> 원문 유지
- cellTrace 필드에 "1:O, 2:, ..." 형식으로 전수 기록 후 schedule 배열을 정확히 출력하세요.`;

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
              cellTrace: { type: Type.STRING },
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
            { inlineData: { mimeType, data: base64Data } },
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
          : resolvedFallbackYear;
      targetYearMonth = `${y}-${String(parsedAi.month).padStart(2, '0')}`;
    }

    if (Array.isArray(parsedAi.employees) && parsedAi.employees.length > 0) {
      const [imgY, imgM] = targetYearMonth.split('-').map(Number);
      const maxDaysImg = imgY && imgM ? new Date(imgY, imgM, 0).getDate() : 31;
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
            for (const pair of emp.cellTrace.split(',')) {
              const [dStr, valStr] = pair.split(':');
              const dNum = parseInt(String(dStr || '').trim(), 10);
              if (dNum >= 1 && dNum <= maxDaysImg) {
                const code = normalizeScheduleCode(String(valStr || ''));
                if (code) cleanDays[String(dNum)] = code;
              }
            }
          }
          if (Array.isArray(emp.schedule)) {
            for (const cell of emp.schedule) {
              const dNum = Number(cell?.day);
              if (dNum >= 1 && dNum <= maxDaysImg) {
                const code = normalizeScheduleCode(String(cell?.status || ''));
                if (code) cleanDays[String(dNum)] = code;
              }
            }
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
    ...baseSchedules,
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
    Object.keys(excelPrevMonthPatch).length > 0 &&
    nextSchedules[excelPrevYearMonth]?.employees?.length
  ) {
    const prevMonthData = nextSchedules[excelPrevYearMonth];
    nextSchedules[excelPrevYearMonth] = {
      ...prevMonthData,
      updatedAt,
      isRegistered: true,
      employees: prevMonthData.employees.map((emp) => {
        const patchForEmp = excelPrevMonthPatch?.[emp.name];
        if (!patchForEmp) return emp;
        const mergedDays = { ...emp.days };
        Object.entries(patchForEmp).forEach(([dStr, code]) => {
          if (code) mergedDays[dStr] = code;
          else delete mergedDays[dStr];
        });
        return { ...emp, days: mergedDays };
      }),
    };
  }

  saveAllSchedules(nextSchedules);
  return {
    nextSchedules,
    targetYearMonth,
    employeeCount: parsedEmployees.length,
    updatedAt,
  };
}

export function classifyRoleGroup(role: string): string {
  const r = role.trim().toUpperCase();
  if (
    r.includes('점장') ||
    r.includes('SCM') ||
    r.includes('미화') ||
    r.includes('지원') ||
    r.includes('시설')
  ) {
    return '점장·부점장·SCM';
  }
  if (r.includes('대형')) return '대형';
  if (
    r.includes('생주') ||
    r.includes('생활') ||
    r.includes('주방') ||
    r.includes('쿠쿠') ||
    r.includes('KBB') ||
    r.includes('빌트인') ||
    r.includes('계절')
  ) {
    return '생활·주방·쿠쿠·KBB';
  }
  return '애플·모바일·통신';
}

export const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'] as const;

export const CORNER_GROUP_ORDER = [
  '점장·부점장·SCM',
  '대형',
  '생활·주방·쿠쿠·KBB',
  '애플·모바일·통신',
] as const;

// 2025~2028 대한민국 법정·대체공휴일 매핑 (상단 헤더 및 하단 세로 전체 열 배경 강조용)
export const HOLIDAY_NAMES_BY_MONTH: Record<string, Record<number, string>> = {
  '2025-01': { 1: '신정', 27: '임시공휴일', 28: '설연휴', 29: '설날', 30: '설연휴' },
  '2025-03': { 1: '삼일절', 3: '대체공휴일' },
  '2025-05': { 1: '노동절', 5: '어린이날', 6: '대체공휴일' },
  '2025-06': { 3: '대통령선거', 6: '현충일' },
  '2025-08': { 15: '광복절' },
  '2025-10': { 3: '개천절', 5: '추석연휴', 6: '추석', 7: '추석연휴', 8: '대체공휴일', 9: '한글날' },
  '2025-12': { 25: '성탄절' },
  '2026-01': { 1: '신정' },
  '2026-02': { 16: '설연휴', 17: '설날', 18: '설연휴' },
  '2026-03': { 1: '삼일절', 2: '대체공휴일' },
  '2026-05': { 1: '노동절', 5: '어린이날', 24: '부처님오신날', 25: '대체공휴일' },
  '2026-06': { 3: '지방선거', 6: '현충일' },
  '2026-07': { 17: '제헌절' },
  '2026-08': { 15: '광복절', 17: '대체공휴일' },
  '2026-09': { 24: '추석연휴', 25: '추석', 26: '추석연휴' },
  '2026-10': { 3: '개천절', 5: '대체공휴일', 9: '한글날' },
  '2026-12': { 25: '성탄절' },
  '2027-01': { 1: '신정' },
  '2027-02': { 6: '설연휴', 7: '설날', 8: '설연휴', 9: '대체공휴일' },
  '2027-03': { 1: '삼일절' },
  '2027-05': { 1: '노동절', 3: '대체공휴일', 5: '어린이날', 13: '부처님오신날' },
  '2027-06': { 6: '현충일' },
  '2027-07': { 17: '제헌절', 19: '대체공휴일' },
  '2027-08': { 15: '광복절', 16: '대체공휴일' },
  '2027-09': { 14: '추석연휴', 15: '추석', 16: '추석연휴' },
  '2027-10': { 3: '개천절', 4: '대체공휴일', 9: '한글날', 11: '대체공휴일' },
  '2027-12': { 25: '성탄절', 27: '대체공휴일' },
  '2028-01': { 1: '신정', 26: '설연휴', 27: '설날', 28: '설연휴' },
  '2028-03': { 1: '삼일절' },
  '2028-05': { 1: '노동절', 2: '부처님오신날', 5: '어린이날' },
  '2028-06': { 6: '현충일' },
  '2028-07': { 17: '제헌절' },
  '2028-08': { 15: '광복절' },
  '2028-10': { 2: '추석연휴', 3: '추석·개천절', 4: '추석연휴', 5: '대체공휴일', 9: '한글날' },
  '2028-12': { 25: '성탄절' },
};

export type DaySpecialKind = 'holiday' | 'sunday' | 'saturday' | 'weekday';

export function getDaySpecialKind(
  yearMonth: string,
  day: number,
  dow: number
): DaySpecialKind {
  if (HOLIDAY_NAMES_BY_MONTH[yearMonth]?.[day]) return 'holiday';
  if (dow === 0) return 'sunday';
  if (dow === 6) return 'saturday';
  return 'weekday';
}

export function getShortHolidayBadge(holidayName?: string): string {
  if (!holidayName) return '';
  if (holidayName.includes('대체')) return '대체';
  if (holidayName.includes('임시')) return '임시';
  if (holidayName.includes('부처님')) return '석탄';
  if (holidayName.includes('어린이')) return '어린';
  if (holidayName.includes('선거')) return '선거';
  return holidayName.slice(0, 2);
}

export function getMatrixStickyHeaderBg(kind: DaySpecialKind, isDark: boolean): string {
  if (kind === 'holiday') {
    return isDark ? 'bg-[#3D1524]' : 'bg-[#4A1423]';
  }
  if (kind === 'sunday') {
    return isDark ? 'bg-[#311320]' : 'bg-[#38121D]';
  }
  if (kind === 'saturday') {
    return isDark ? 'bg-[#12263F]' : 'bg-[#112A45]';
  }
  return isDark ? 'bg-[#161D2B]' : 'bg-[#18181B]';
}

export function getMatrixBodyCellBg(
  kind: DaySpecialKind,
  isDark: boolean,
  isMe = false
): string {
  if (kind === 'holiday') {
    if (isDark) {
      return isMe
        ? 'bg-rose-500/25 hover:bg-rose-500/32'
        : 'bg-rose-500/[0.18] hover:bg-rose-500/[0.26]';
    }
    return isMe
      ? 'bg-rose-200/75 hover:bg-rose-200/95'
      : 'bg-rose-100/90 hover:bg-rose-200/75';
  }
  if (kind === 'sunday') {
    if (isDark) {
      return isMe
        ? 'bg-rose-500/20 hover:bg-rose-500/28'
        : 'bg-rose-500/[0.12] hover:bg-rose-500/[0.20]';
    }
    return isMe
      ? 'bg-rose-100/70 hover:bg-rose-200/70'
      : 'bg-rose-50/95 hover:bg-rose-100/80';
  }
  if (kind === 'saturday') {
    if (isDark) {
      return isMe
        ? 'bg-sky-500/20 hover:bg-sky-500/28'
        : 'bg-sky-500/[0.12] hover:bg-sky-500/[0.20]';
    }
    return isMe
      ? 'bg-sky-100/70 hover:bg-sky-200/70'
      : 'bg-sky-50/95 hover:bg-sky-100/80';
  }
  return '';
}

export function getCornerDividerCellBg(kind: DaySpecialKind, isDark: boolean): string {
  if (kind === 'holiday') {
    return isDark ? 'bg-rose-500/22' : 'bg-rose-200/70';
  }
  if (kind === 'sunday') {
    return isDark ? 'bg-rose-500/15' : 'bg-rose-200/50';
  }
  if (kind === 'saturday') {
    return isDark ? 'bg-sky-500/15' : 'bg-sky-200/50';
  }
  return '';
}

// 한글 초성 검색 지원 유틸 (예: 'ㅎㄱㄷ' -> '홍길동', 'ㄷㅎ' -> '대형')
const CHOSEONG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

function extractChoseong(str: string): string {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i) - 0xac00;
    if (code >= 0 && code < 11172) {
      out += CHOSEONG_LIST[Math.floor(code / 588)];
    } else {
      out += str[i];
    }
  }
  return out;
}

export function matchesKoreanQuery(target: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const cleanTarget = target.toLowerCase();
  if (cleanTarget.includes(q)) return true;
  const choseongTarget = extractChoseong(cleanTarget);
  return choseongTarget.includes(q);
}

export function formatUpdatedAtNow(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

export interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
  customers?: CustomerItem[];
  onOpenCrmCustomer?: (customerId?: string) => void;
}

export type ScheduleViewMode = 'today' | 'calendar' | 'week' | 'full';

// 10색 무지개 혼선을 제거하고 4대 시맨틱 컬러 군(정상근무 / 정기휴무 레드 / 휴가·연차 블루 / 외근·교육 슬레이트)으로 통일
export const DAY_CODE_OPTIONS: {
  value: DayScheduleCode;
  shortLabel: string;
  label: string;
  desc: string;
  chipCls: string;
  activeRing: string;
}[] = [
  {
    value: '',
    shortLabel: '출근',
    label: '정상 출근',
    desc: '빈칸 (매장 정상 근무)',
    chipCls: 'bg-emerald-50 text-[#059669] border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30',
    activeRing: 'ring-emerald-500',
  },
  {
    value: 'O',
    shortLabel: 'O',
    label: 'O (정기휴무)',
    desc: '주간·월간 정기 휴무일',
    chipCls: 'bg-[#E60012] text-white border-[#E60012]',
    activeRing: 'ring-[#E60012]',
  },
  {
    value: '연차',
    shortLabel: '연차',
    label: '연차 휴무',
    desc: '개인 연차 사용일',
    chipCls: 'bg-[#1B64DA] text-white border-[#1B64DA]',
    activeRing: 'ring-[#1B64DA]',
  },
  {
    value: 'V',
    shortLabel: 'V',
    label: 'V (휴가)',
    desc: '리프레시·하계·동계 휴가',
    chipCls: 'bg-[#1B64DA] text-white border-[#1B64DA]',
    activeRing: 'ring-[#1B64DA]',
  },
  {
    value: '반차',
    shortLabel: '반차',
    label: '반차',
    desc: '오전/오후 반일 연차',
    chipCls: 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE] dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/40',
    activeRing: 'ring-[#1B64DA]',
  },
  {
    value: '교육',
    shortLabel: '교육',
    label: '교육·출장',
    desc: '본사/외부 교육 및 출장',
    chipCls: 'bg-[#4E5968] text-white border-[#4E5968]',
    activeRing: 'ring-slate-500',
  },
  {
    value: '회의',
    shortLabel: '회의',
    label: '회의',
    desc: '지점/영업부 외부 회의',
    chipCls: 'bg-[#4E5968] text-white border-[#4E5968]',
    activeRing: 'ring-slate-500',
  },
  {
    value: 'HP',
    shortLabel: 'HP',
    label: 'HP 근무',
    desc: 'HP 지정 근무일',
    chipCls: 'bg-[#F2F4F6] text-[#191F28] border-[#D1D6DB] dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    activeRing: 'ring-slate-400',
  },
  {
    value: '출휴',
    shortLabel: '출휴',
    label: '출산휴가',
    desc: '출산전후·배우자 출산휴가',
    chipCls: 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE] dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/40',
    activeRing: 'ring-[#1B64DA]',
  },
  {
    value: '사가',
    shortLabel: '사가',
    label: '사규·경조휴가',
    desc: '사규/경조 특별휴가',
    chipCls: 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE] dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/40',
    activeRing: 'ring-[#1B64DA]',
  },
];

export interface UndoSnapshot {
  label: string;
  schedules: SchedulesMap;
}
