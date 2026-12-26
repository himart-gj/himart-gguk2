import {
  AppStep,
  createInitialState,
  extractGeneralPlanData,
  MAX_QUOTE_PLANS,
  ProposalState,
  QuoteMode,
  resolveGeneralPlansFromState,
  syncActivePlanIntoGeneralPlans,
} from '../types/proposal';
import { isFriendRestrictedMode } from './friendAccessGuard';
import { isOwnerMarketingDbUnlocked } from './marketingDbEngine';

export const HIMART_WORKSPACE_DRAFT_STORAGE_KEY =
  'himart_active_workspace_draft_v1';
export const LOTTE_PLAN_DRAFTS_MIRROR_KEY = 'himart_lotte_plan_drafts_v109';

export function hydrateLottePlanDraftsFromLocalBackup(): void {
  if (typeof window === 'undefined') return;
  try {
    if (
      typeof sessionStorage !== 'undefined' &&
      typeof localStorage !== 'undefined' &&
      !sessionStorage.getItem(LOTTE_PLAN_DRAFTS_MIRROR_KEY)
    ) {
      const backedUp = localStorage.getItem(LOTTE_PLAN_DRAFTS_MIRROR_KEY);
      if (backedUp) {
        sessionStorage.setItem(LOTTE_PLAN_DRAFTS_MIRROR_KEY, backedUp);
      }
    }
  } catch {
    // ignore
  }
}

export function mirrorLottePlanDraftsToLocalBackup(): void {
  if (typeof window === 'undefined') return;
  try {
    if (
      typeof sessionStorage !== 'undefined' &&
      typeof localStorage !== 'undefined'
    ) {
      const cur = sessionStorage.getItem(LOTTE_PLAN_DRAFTS_MIRROR_KEY);
      if (cur) {
        localStorage.setItem(LOTTE_PLAN_DRAFTS_MIRROR_KEY, cur);
      }
    }
  } catch {
    // ignore
  }
}

// 12시간 이내 재진입·카메라 복귀·강제 리로드 시 작업 중이던 화면(step)까지 그대로 복원
export const ACTIVE_STEP_RESUME_TTL_MS = 12 * 60 * 60 * 1000;
// 7일 이내 작성 중인 견적 데이터 보존
export const DRAFT_DATA_RETENTION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// 카메라·파일 선택기 호출 후 백그라운드 복귀 보호 유예 시간 (3분)
const CAMERA_PICKER_GRACE_MS = 180_000;

export interface ActiveWorkspaceCustomerRef {
  id: string;
  name: string;
  phone?: string;
  activeQuoteId?: string;
}

export interface WorkspaceDraftSnapshot {
  v: 1;
  savedAt: number;
  step: AppStep;
  stepHistory: AppStep[];
  activeMode: QuoteMode;
  foldStageMode?: 'input' | 'preview' | 'split';
  generalState: ProposalState;
  subscriptionState: ProposalState;
  hybridState: ProposalState;
  activeCustomer: ActiveWorkspaceCustomerRef | null;
}

const VALID_STEPS: readonly AppStep[] = [
  'home',
  'input',
  'proposal',
  'pop-printer',
  'crm',
  'himobile',
  'insurance',
  'care-table',
  'lotte-plan',
  'allcare-guide',
  'marketing-db',
];

const VALID_QUOTE_MODES: readonly QuoteMode[] = [
  'general',
  'subscription',
  'hybrid',
];

let registeredFlusher: (() => WorkspaceDraftSnapshot | null) | null = null;
let currentActiveStep: AppStep = 'home';
let currentIsBusy = false;
let ocrParsingCount = 0;
let lastFilePickerOpenTs = 0;
let globalLocksInstalled = false;
const safeIdleListeners = new Set<() => void>();

function isValidStep(val: unknown): val is AppStep {
  return typeof val === 'string' && (VALID_STEPS as readonly string[]).includes(val);
}

function isValidQuoteMode(val: unknown): val is QuoteMode {
  return (
    typeof val === 'string' &&
    (VALID_QUOTE_MODES as readonly string[]).includes(val)
  );
}

export function sanitizeRestoredProposalState(
  raw: unknown,
  expectedMode: QuoteMode
): ProposalState {
  const fallback = createInitialState(expectedMode);
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  try {
    const src = raw as Partial<ProposalState>;
    const rawPlans = resolveGeneralPlansFromState({
      ...fallback,
      ...src,
      quoteMode: expectedMode,
    } as ProposalState);
    const cleanPlans =
      rawPlans.length > 0
        ? rawPlans.slice(0, MAX_QUOTE_PLANS).map((p) => extractGeneralPlanData(p))
        : [extractGeneralPlanData(fallback)];
    const rawActive = Math.floor(Number(src.activeGeneralPlan) || 1);
    const activeGeneralPlan =
      rawActive >= 1 && rawActive <= cleanPlans.length ? rawActive : 1;
    const activeFields = cleanPlans[activeGeneralPlan - 1] || cleanPlans[0];

    return syncActivePlanIntoGeneralPlans({
      ...fallback,
      ...src,
      ...activeFields,
      quoteMode: expectedMode,
      activeGeneralPlan,
      generalPlans: cleanPlans,
      generalPlan1: cleanPlans[0],
      generalPlan2: cleanPlans[1] ?? fallback.generalPlan2,
    });
  } catch {
    return fallback;
  }
}

function sanitizeStepForSecurity(step: AppStep): AppStep {
  if (step === 'marketing-db') {
    if (isFriendRestrictedMode() || !isOwnerMarketingDbUnlocked()) {
      return 'home';
    }
  }
  return step;
}

function parseRawSnapshot(rawStr: string | null): WorkspaceDraftSnapshot | null {
  if (!rawStr) return null;
  try {
    const parsed = JSON.parse(rawStr);
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) return null;
    const savedAt = Number(parsed.savedAt) || 0;
    if (savedAt <= 0) return null;
    const activeMode: QuoteMode = isValidQuoteMode(parsed.activeMode)
      ? parsed.activeMode
      : 'subscription';
    const rawStep: AppStep = isValidStep(parsed.step) ? parsed.step : 'home';
    const rawHist: AppStep[] = Array.isArray(parsed.stepHistory)
      ? parsed.stepHistory.filter(isValidStep).slice(-12)
      : [];
    const foldStageMode =
      parsed.foldStageMode === 'input' ||
      parsed.foldStageMode === 'preview' ||
      parsed.foldStageMode === 'split'
        ? parsed.foldStageMode
        : undefined;

    const ac = parsed.activeCustomer;
    const activeCustomer: ActiveWorkspaceCustomerRef | null =
      ac && typeof ac === 'object' && typeof ac.id === 'string' && typeof ac.name === 'string'
        ? {
            id: ac.id,
            name: ac.name,
            ...(typeof ac.phone === 'string' ? { phone: ac.phone } : {}),
            ...(typeof ac.activeQuoteId === 'string'
              ? { activeQuoteId: ac.activeQuoteId }
              : {}),
          }
        : null;

    return {
      v: 1,
      savedAt,
      step: rawStep,
      stepHistory: rawHist,
      activeMode,
      ...(foldStageMode ? { foldStageMode } : {}),
      generalState: sanitizeRestoredProposalState(parsed.generalState, 'general'),
      subscriptionState: sanitizeRestoredProposalState(
        parsed.subscriptionState,
        'subscription'
      ),
      hybridState: sanitizeRestoredProposalState(parsed.hybridState, 'hybrid'),
      activeCustomer,
    };
  } catch {
    return null;
  }
}

export function loadWorkspaceDraftSnapshot(
  nowMs: number = Date.now()
): WorkspaceDraftSnapshot | null {
  if (typeof window === 'undefined') return null;
  hydrateLottePlanDraftsFromLocalBackup();

  let sessionSnap: WorkspaceDraftSnapshot | null = null;
  let localSnap: WorkspaceDraftSnapshot | null = null;

  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionSnap = parseRawSnapshot(
        sessionStorage.getItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY)
      );
    }
  } catch {
    // ignore
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localSnap = parseRawSnapshot(
        localStorage.getItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY)
      );
    }
  } catch {
    // ignore
  }

  const chosen =
    sessionSnap && localSnap
      ? sessionSnap.savedAt >= localSnap.savedAt
        ? sessionSnap
        : localSnap
      : sessionSnap || localSnap;

  if (!chosen) return null;

  const ageMs = Math.max(0, nowMs - chosen.savedAt);
  if (ageMs > DRAFT_DATA_RETENTION_TTL_MS) {
    return null;
  }

  const shouldResumeStep = ageMs <= ACTIVE_STEP_RESUME_TTL_MS;
  const effectiveStep = shouldResumeStep
    ? sanitizeStepForSecurity(chosen.step)
    : 'home';
  const cleanedHistory = shouldResumeStep
    ? chosen.stepHistory
        .map(sanitizeStepForSecurity)
        .filter((s, idx, arr) => s !== effectiveStep && (idx === 0 || arr[idx - 1] !== s))
    : [];

  const effectiveHistory: AppStep[] =
    effectiveStep !== 'home' && cleanedHistory.length === 0
      ? ['home']
      : effectiveStep === 'home'
      ? []
      : cleanedHistory;

  return {
    ...chosen,
    step: effectiveStep,
    stepHistory: effectiveHistory,
  };
}

export function saveWorkspaceDraftSnapshot(
  snapshot: Omit<WorkspaceDraftSnapshot, 'v' | 'savedAt'> & { savedAt?: number }
): void {
  if (typeof window === 'undefined') return;
  const safeStep = sanitizeStepForSecurity(snapshot.step);
  const payload: WorkspaceDraftSnapshot = {
    v: 1,
    savedAt: snapshot.savedAt ?? Date.now(),
    step: safeStep,
    stepHistory: (snapshot.stepHistory || [])
      .filter(isValidStep)
      .map(sanitizeStepForSecurity)
      .slice(-12),
    activeMode: snapshot.activeMode,
    ...(snapshot.foldStageMode ? { foldStageMode: snapshot.foldStageMode } : {}),
    generalState: snapshot.generalState,
    subscriptionState: snapshot.subscriptionState,
    hybridState: snapshot.hybridState,
    activeCustomer: snapshot.activeCustomer,
  };

  mirrorLottePlanDraftsToLocalBackup();
  const serialized = JSON.stringify(payload);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY, serialized);
    }
  } catch {
    // ignore quota errors
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY, serialized);
    }
  } catch {
    // ignore quota errors
  }
}

export function registerWorkspaceDraftFlusher(
  getter: (() => WorkspaceDraftSnapshot | null) | null
): () => void {
  registeredFlusher = getter;
  return () => {
    if (registeredFlusher === getter) {
      registeredFlusher = null;
    }
  };
}

export function flushRegisteredWorkspaceDraftNow(): boolean {
  if (!registeredFlusher) return false;
  try {
    const snap = registeredFlusher();
    if (!snap) return false;
    saveWorkspaceDraftSnapshot(snap);
    return true;
  } catch {
    return false;
  }
}

export function markCameraOrFilePickerOpened(nowMs: number = Date.now()): void {
  lastFilePickerOpenTs = nowMs;
  flushRegisteredWorkspaceDraftNow();
}

export function setOcrParsingActive(active: boolean): void {
  if (active) {
    ocrParsingCount += 1;
    lastFilePickerOpenTs = Date.now();
    flushRegisteredWorkspaceDraftNow();
  } else {
    ocrParsingCount = Math.max(0, ocrParsingCount - 1);
    flushRegisteredWorkspaceDraftNow();
    notifySafeIdleListenersIfEligible();
  }
}

export function isRecentCameraOrOcrActivity(nowMs: number = Date.now()): boolean {
  if (ocrParsingCount > 0) return true;
  if (lastFilePickerOpenTs > 0 && nowMs - lastFilePickerOpenTs < CAMERA_PICKER_GRACE_MS) {
    return true;
  }
  return false;
}

function isEditableElementFocused(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  const tag = (el.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    const type = ((el as HTMLInputElement).type || '').toLowerCase();
    if (type !== 'button' && type !== 'submit' && type !== 'reset') {
      return true;
    }
  }
  return Boolean(el.isContentEditable);
}

export function setWorkspaceActiveStepState(params: {
  step: AppStep;
  isBusy?: boolean;
}): void {
  currentActiveStep = params.step;
  currentIsBusy = Boolean(params.isBusy);
  notifySafeIdleListenersIfEligible();
}

/**
 * 서비스워커 새 버전 감지 시 자동 SKIP_WAITING 및 window.location.reload() 허용 여부:
 * - 견적 입력/제안서/플랜계산기/POP/CRM 등 작업 화면(step !== 'home')일 때는 절대 강제 새로고침 금지!
 * - 카메라/파일 선택기 호출 직후 또는 AI 스캔(OCR) 진행 중일 때도 절대 강제 새로고침 금지!
 * - 입력창 포커스 중이거나 모달이 열려 있을 때도 강제 새로고침 금지!
 */
export function canSafelyAutoReloadForSwUpdate(nowMs: number = Date.now()): boolean {
  if (currentActiveStep !== 'home') return false;
  if (currentIsBusy) return false;
  if (isRecentCameraOrOcrActivity(nowMs)) return false;
  if (isEditableElementFocused()) return false;
  return true;
}

export function subscribeSafeIdleForSwUpdate(listener: () => void): () => void {
  safeIdleListeners.add(listener);
  return () => {
    safeIdleListeners.delete(listener);
  };
}

function notifySafeIdleListenersIfEligible(): void {
  if (!canSafelyAutoReloadForSwUpdate()) return;
  safeIdleListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
}

export function installGlobalCameraAndLifecycleDraftLocks(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  if (globalLocksInstalled) {
    return () => {};
  }
  globalLocksInstalled = true;
  hydrateLottePlanDraftsFromLocalBackup();

  const onCaptureClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (
      target.tagName === 'INPUT' &&
      ((target as HTMLInputElement).type || '').toLowerCase() === 'file'
    ) {
      markCameraOrFilePickerOpened();
    }
  };

  const onCaptureChange = (e: Event) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.tagName === 'INPUT' &&
      ((target as HTMLInputElement).type || '').toLowerCase() === 'file'
    ) {
      markCameraOrFilePickerOpened();
    }
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      flushRegisteredWorkspaceDraftNow();
    }
  };

  const onPageHide = () => {
    mirrorLottePlanDraftsToLocalBackup();
    flushRegisteredWorkspaceDraftNow();
  };

  document.addEventListener('click', onCaptureClick, true);
  document.addEventListener('change', onCaptureChange, true);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('beforeunload', onPageHide);

  return () => {
    globalLocksInstalled = false;
    document.removeEventListener('click', onCaptureClick, true);
    document.removeEventListener('change', onCaptureChange, true);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('beforeunload', onPageHide);
  };
}

export const PAST_DELIVERY_POPUP_DISMISSED_KEY =
  'himart_past_delivery_popup_dismissed_session';
export const OPEN_ADMIN_UPLOAD_HUB_EVENT = 'himart_gj_open_admin_upload_hub';

/**
 * 삼성 인터넷·안드로이드 백그라운드 탭 강제 중지(OOM/절전 킬) 방어:
 * 화면이 다른 앱(카톡·카메라·갤러리)으로 전환되어 hidden 상태일 때는
 * 주기적 시트 폴링 및 시계 리렌더링 타이머를 즉시 건너뛰고 전면 복귀 시에만 실행합니다.
 */
export function isForegroundPageVisible(): boolean {
  if (typeof document === 'undefined') return true;
  if (document.visibilityState === 'hidden' || document.hidden === true) {
    return false;
  }
  return true;
}
