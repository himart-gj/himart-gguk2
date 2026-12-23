import { isReservedLeadDbSheetId, resolveBuiltInMasterCloudSheetId } from './ownerDbSheetLinks';
// ============================================================================
// 외부 지인(친구) 전용 초대코드 · 다중기기 허용 · 휴무표 공유 ON/OFF · 원격 차단 보안 가드
// - 비공개 구글 시트(_친구기기_접근관리) 서버 검증 연동
// - localStorage + IndexedDB 이중 기기 고유 토큰(deviceToken) 영속화
// - 친구 세션 시 오너 전용 기능 로컬 흔적 즉시 소거 + 휴무표 공유 ON/OFF 실시간 반영
// ============================================================================

export const FRIEND_SESSION_STORAGE_KEY = 'himart_friend_session_v1';
export const FRIEND_DEVICE_TOKEN_KEY = 'himart_friend_device_token_v1';
export const FRIEND_DEVICE_REVOKED_KEY = 'himart_friend_revoked_v1';
export const FRIEND_SCHEDULE_ALLOWED_KEY = 'himart_friend_schedule_allowed_v1';
export const FRIEND_INVITE_CREDENTIAL_CACHE_KEY = 'himart_friend_invite_cred_v1';
export const PENDING_INVITE_PROMPT_KEY = 'himart_pending_invite_prompt_v1';
export const FRIEND_ROLE_CHANGED_EVENT = 'himart_friend_role_changed';
export const FRIEND_SHARED_AI_SYNC_EVENT = 'himart_friend_shared_ai_sync';

const INTERNAL_CLOUD_CONFIG_KEY = 'himart_care_gh_sync_config_v1';
const INTERNAL_TARGET_SHEET_ID_KEY = 'himart_gj_target_sheet_id_v1';
const INTERNAL_CLOUD_UPDATED_EVENT = 'himart_gj_store_cloud_updated';
const INTERNAL_STAFF_VERIFIED_V2_KEY = 'himart_staff_verified_gate_v2';
const INTERNAL_STAFF_TRUSTED_DEVICE_KEY = 'himart_staff_trusted_device_v1';
const INTERNAL_STAFF_CUSTOM_PIN_KEY = 'himart_staff_custom_pin_v1';
const INTERNAL_OWNER_DB_PIN_KEY = 'himart_gj_owner_db_pin_v1';
export const CLOUD_MASTER_ADMIN_PIN_KEY = 'himart_cloud_master_admin_pin_v1';
const IDB_CLOUD_MASTER_PIN_KEY = 'himart_cloud_master_admin_pin_idb_v1';
const INTERNAL_OWNER_DB_UNLOCKED_KEY = 'himart_gj_owner_db_unlocked_v1';
const INTERNAL_ADMIN_UNLOCKED_KEY = 'himart_gj_admin_unlocked';
const INTERNAL_CUSTOMER_VIEWER_ONLY_KEY = 'himart_customer_viewer_only_v1';
const INTERNAL_CUSTOMER_TAB_LOCK_KEY = 'himart_customer_tab_lock_v1';

const RELAY_XOR_KEY = 0x5a;
const DEFAULT_RELAY_BYTES: readonly number[] = [
  50, 46, 46, 42, 41, 96, 117, 117, 41, 57, 40, 51, 42, 46, 116, 61, 53, 53, 61,
  54, 63, 116, 57, 53, 55, 117, 55, 59, 57, 40, 53, 41, 117, 41, 117, 27, 17,
  60, 35, 57, 56, 45, 32, 32, 107, 54, 62, 14, 55, 27, 31, 21, 62, 12, 99, 104,
  47, 2, 54, 57, 111, 27, 21, 43, 48, 19, 27, 32, 46, 3, 106, 16, 106, 29, 41,
  106, 3, 24, 25, 31, 106, 13, 40, 49, 34, 55, 24, 63, 8, 19, 8, 62, 105, 8, 12,
  119, 19, 34, 55, 60, 107, 10, 17, 110, 53, 49, 20, 117, 63, 34, 63, 57,
];

export function resolveBuiltInDefaultRelayUrl(): string {
  let out = '';
  for (let i = 0; i < DEFAULT_RELAY_BYTES.length; i++) {
    out += String.fromCharCode(DEFAULT_RELAY_BYTES[i] ^ RELAY_XOR_KEY);
  }
  return out;
}

const IDB_NAME = 'himart_device_auth_db';
const IDB_VERSION = 1;
const IDB_STORE_NAME = 'tokens';

export interface FriendSessionRecord {
  role: 'friend';
  deviceToken: string;
  codeId: string;
  label: string;
  verifiedAt: string;
  scheduleAllowed?: boolean;
}

export type FriendInviteStatus = 'ACTIVE' | 'BOUND' | 'REVOKED';

export interface FriendInviteItem {
  codeId: string;
  inviteCode: string;
  label: string;
  status: FriendInviteStatus;
  maxDevices: number;
  rowNumber?: number;
  boundDeviceCount?: number;
  boundDevicePreview?: string;
  boundUserAgent?: string;
  aiAllowed?: boolean;
  scheduleAllowed?: boolean;
  createdAt: string;
  boundAt: string;
  lastSeenAt: string;
}

export interface FriendSharedAiMeta {
  hasSharedKey: boolean;
  maskedSharedKey: string;
  globalEnabled: boolean;
  friendAiMap: Record<string, boolean>;
}

export interface AuthenticateDeviceResult {
  ok: boolean;
  role?: 'staff' | 'friend';
  codeId?: string;
  label?: string;
  scheduleAllowed?: boolean;
  codeAlreadyUsed?: boolean;
  revoked?: boolean;
  error?: string;
}

function isValidGasUrl(raw?: string | null): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (
    /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/(?:exec|dev)/i.test(s) ||
    /^https:\/\/script\.googleusercontent\.com\//i.test(s) ||
    /^http:\/\/localhost(?::\d+)?\//i.test(s) ||
    /^http:\/\/127\.0\.0\.1(?::\d+)?\//i.test(s)
  ) {
    return s;
  }
  return '';
}

function encodeB64UrlUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeB64UrlUtf8(token: string): string {
  let b64 = String(token || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) {
    b64 += '=';
  }
  const cleaned = b64.replace(/\s+/g, '');
  if (!cleaned) return '';
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

const V81_MASTER_CLOUD_HEAL_FLAG = 'himart_v82_master_cloud_healed_v1';

function readMarketingOnlyGasUrl(): string {
  if (typeof localStorage === 'undefined') return '';
  try {
    const raw = localStorage.getItem('himart_gj_marketing_db_state_v1');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return isValidGasUrl(parsed?.config?.gasWebAppUrl);
  } catch {
    return '';
  }
}

export async function persistCloudMasterPinToIdb(pin: string): Promise<void> {
  const clean = String(pin || '').trim().replace(/^#(?:db)?/i, '').trim();
  if (clean.length < 4) return;
  const db = await openAuthTokenDb();
  if (!db) return;
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch {}
      resolve();
    };
    const timer = setTimeout(finish, 1200);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).put(clean, IDB_CLOUD_MASTER_PIN_KEY);
      tx.oncomplete = () => { clearTimeout(timer); finish(); };
      tx.onerror = () => { clearTimeout(timer); finish(); };
    } catch {
      clearTimeout(timer);
      finish();
    }
  });
}

export async function hydrateCloudMasterPinFromIdb(): Promise<string> {
  if (typeof localStorage === 'undefined' || localStorage.getItem(FRIEND_SESSION_STORAGE_KEY)) {
    return '';
  }
  const existingMaster = String(localStorage.getItem(CLOUD_MASTER_ADMIN_PIN_KEY) || '').trim();
  if (/^\d{8}$/.test(existingMaster)) return existingMaster;

  const db = await openAuthTokenDb();
  if (!db) return existingMaster;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: string) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch {}
      resolve(val);
    };
    const timer = setTimeout(() => finish(existingMaster), 1200);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const req = tx.objectStore(IDB_STORE_NAME).get(IDB_CLOUD_MASTER_PIN_KEY);
      req.onsuccess = () => {
        clearTimeout(timer);
        const val = typeof req.result === 'string' ? req.result.trim() : '';
        if (val.length >= 4) {
          try {
            localStorage.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, val);
          } catch {}
          finish(val);
        } else {
          finish(existingMaster);
        }
      };
      req.onerror = () => { clearTimeout(timer); finish(existingMaster); };
    } catch {
      clearTimeout(timer);
      finish(existingMaster);
    }
  });
}

function isAbortTimeoutError(err: unknown): boolean {
  const name = String((err as any)?.name || '');
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    msg.includes('aborted') ||
    msg.includes('abort') ||
    msg.includes('timed out')
  );
}

function formatGasNetworkCatchError(err: unknown): string {
  if (isAbortTimeoutError(err)) {
    return '구글 시트 응답 지연으로 연결 시간이 초과되었습니다. 잠시 후 [새로고침]을 한 번 더 눌러주세요.';
  }
  const raw = String((err as any)?.message || '').trim();
  if (!raw || /failed to fetch|networkerror|load failed/i.test(raw)) {
    return '구글 시트 통신 오류 (인터넷 연결 또는 웹앱 배포 권한을 확인해 주세요)';
  }
  return `구글 시트 통신 오류 (${raw})`;
}

function isGasTransientLockError(rawErr: unknown): boolean {
  const s = String(rawErr || '').toLowerCase();
  return (
    s.includes('lock timeout') ||
    s.includes('holding the lock') ||
    s.includes('waitlock') ||
    s.includes('service invoked too many times') ||
    s.includes('잠시 후 다시 시도')
  );
}

async function fetchGasWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 22000,
  retryOnAbort = 1
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  let attempt = 0;
  while (true) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error('GAS_TIMEOUT')), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: ctrl.signal });
    } catch (err) {
      if (attempt < retryOnAbort && isAbortTimeoutError(err)) {
        attempt++;
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

async function postGasJsonWithLockRetry(
  url: string,
  payload: Record<string, unknown>,
  maxLockRetries = 2
): Promise<{ httpOk: boolean; status: number; json: any }> {
  let lockAttempt = 0;
  while (true) {
    const res = await fetchGasWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { httpOk: false, status: res.status, json: null };
    }
    const json = await res.json();
    if (
      !json?.ok &&
      lockAttempt < maxLockRetries &&
      isGasTransientLockError(json?.error)
    ) {
      lockAttempt++;
      await new Promise((r) => setTimeout(r, 450 * lockAttempt));
      continue;
    }
    return { httpOk: true, status: res.status, json };
  }
}

export function ensureMasterCloudBindingHealedV81(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    // 친구 제한 모드에서는 오너 설정 마이그레이션 생략
    if (localStorage.getItem(FRIEND_SESSION_STORAGE_KEY)) return;
    const builtInUrl = resolveBuiltInDefaultRelayUrl();
    const builtInSheetId = resolveBuiltInMasterCloudSheetId();
    const alreadyHealed = localStorage.getItem(V81_MASTER_CLOUD_HEAL_FLAG) === '1';
    const mdbOnlyUrl = readMarketingOnlyGasUrl();

    const rawCfgStr = localStorage.getItem(INTERNAL_CLOUD_CONFIG_KEY);
    let parsedCfg: any = null;
    try {
      parsedCfg = rawCfgStr ? JSON.parse(rawCfgStr) : null;
    } catch {
      parsedCfg = null;
    }
    const curRepo = isValidGasUrl(parsedCfg?.repo);
    const curToken = String(parsedCfg?.token || '').trim();

    // 저장된 PIN 중 8자리 숫자 관리자 PIN이 있으면 복구 우선
    const pinPool = [
      localStorage.getItem(CLOUD_MASTER_ADMIN_PIN_KEY) || '',
      curToken,
      localStorage.getItem(INTERNAL_STAFF_CUSTOM_PIN_KEY) || '',
      localStorage.getItem(INTERNAL_OWNER_DB_PIN_KEY) || '',
    ]
      .map((p) => String(p || '').trim().replace(/^#(?:db)?/i, '').trim())
      .filter((p) => p && p !== '__HIMART_CLOUD_PIN_REQUIRED__');
    const eightDigitPin = pinPool.find((p) => /^\d{8}$/.test(p));
    const bestToken = eightDigitPin || pinPool[0] || curToken;

    // 1) v81 최초 1회 또는 마케팅DB 전용 스크립트 URL이 본체 설정에 섞여 들어온 경우 즉시 본체 공식 서버로 복원
    const isPollutedByMdbUrl = Boolean(mdbOnlyUrl && curRepo && curRepo === mdbOnlyUrl && curRepo !== builtInUrl);
    if (!alreadyHealed || !curRepo || isPollutedByMdbUrl || (eightDigitPin && curToken !== eightDigitPin)) {
      localStorage.setItem(
        INTERNAL_CLOUD_CONFIG_KEY,
        JSON.stringify({
          repo: (!alreadyHealed || !curRepo || isPollutedByMdbUrl) ? builtInUrl : curRepo,
          branch: String(parsedCfg?.branch || 'main').trim() || 'main',
          token: bestToken,
        })
      );
      if (eightDigitPin) {
        localStorage.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, eightDigitPin);
        void persistCloudMasterPinToIdb(eightDigitPin);
      }
    }

    // 2) 시트 ID가 비어있거나 인스타·구독·랜딩 예약 DB 시트 ID이면 즉시 본체 통합 클라우드 시트로 고정
    const curSid = String(localStorage.getItem(INTERNAL_TARGET_SHEET_ID_KEY) || '').trim();
    if (!alreadyHealed || !curSid || isReservedLeadDbSheetId(curSid)) {
      localStorage.setItem(INTERNAL_TARGET_SHEET_ID_KEY, builtInSheetId);
    }

    if (!alreadyHealed) {
      localStorage.setItem(V81_MASTER_CLOUD_HEAL_FLAG, '1');
    }
  } catch {
    // ignore storage errors
  }
}

function readStoredCloudRepo(): { repo: string; branch: string; token: string } {
  const builtInUrl = resolveBuiltInDefaultRelayUrl();
  if (typeof localStorage === 'undefined') {
    return { repo: builtInUrl, branch: 'main', token: '' };
  }
  ensureMasterCloudBindingHealedV81();
  try {
    const raw = localStorage.getItem(INTERNAL_CLOUD_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const explicitRepo = isValidGasUrl(parsed?.repo);
      const mdbOnlyUrl = readMarketingOnlyGasUrl();
      const safeRepo =
        explicitRepo && !(mdbOnlyUrl && explicitRepo === mdbOnlyUrl && explicitRepo !== builtInUrl)
          ? explicitRepo
          : builtInUrl;
      return {
        repo: safeRepo,
        branch: String(parsed?.branch || 'main').trim() || 'main',
        token: String(parsed?.token || '').trim(),
      };
    }
  } catch {
    // ignore parse error
  }
  return { repo: builtInUrl, branch: 'main', token: '' };
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function generateRandomDeviceTokenHex(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }
  let fallback = '';
  for (let i = 0; i < 48; i++) {
    fallback += Math.floor(Math.random() * 16).toString(16);
  }
  return fallback;
}

function isValidDeviceToken(candidate?: string | null): candidate is string {
  const s = String(candidate || '').trim();
  return /^[0-9a-f]{32,128}$/i.test(s);
}

function openAuthTokenDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      resolve(db);
    };
    const timer = setTimeout(() => finish(null), 1500);
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
            db.createObjectStore(IDB_STORE_NAME);
          }
        } catch {
          // ignore
        }
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        finish(req.result);
      };
      req.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };
      req.onblocked = () => {
        clearTimeout(timer);
        finish(null);
      };
    } catch {
      clearTimeout(timer);
      finish(null);
    }
  });
}

async function readDeviceTokenFromIdb(): Promise<string> {
  const db = await openAuthTokenDb();
  if (!db) return '';
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: string) => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve(val);
    };
    const timer = setTimeout(() => finish(''), 1200);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const getReq = store.get(FRIEND_DEVICE_TOKEN_KEY);
      getReq.onsuccess = () => {
        clearTimeout(timer);
        const val = typeof getReq.result === 'string' ? getReq.result.trim() : '';
        finish(val);
      };
      getReq.onerror = () => {
        clearTimeout(timer);
        finish('');
      };
    } catch {
      clearTimeout(timer);
      finish('');
    }
  });
}

async function writeDeviceTokenToIdb(token: string): Promise<void> {
  const db = await openAuthTokenDb();
  if (!db) return;
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve();
    };
    const timer = setTimeout(finish, 1200);
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      store.put(token, FRIEND_DEVICE_TOKEN_KEY);
      tx.oncomplete = () => {
        clearTimeout(timer);
        finish();
      };
      tx.onerror = () => {
        clearTimeout(timer);
        finish();
      };
    } catch {
      clearTimeout(timer);
      finish();
    }
  });
}

export async function getOrCreateDeviceBindingToken(): Promise<string> {
  let lsToken = '';
  try {
    if (typeof localStorage !== 'undefined') {
      lsToken = (localStorage.getItem(FRIEND_DEVICE_TOKEN_KEY) || '').trim();
    }
  } catch {
    lsToken = '';
  }

  const idbToken = await readDeviceTokenFromIdb();

  if (isValidDeviceToken(lsToken)) {
    if (idbToken !== lsToken) {
      await writeDeviceTokenToIdb(lsToken);
    }
    return lsToken;
  }

  if (isValidDeviceToken(idbToken)) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(FRIEND_DEVICE_TOKEN_KEY, idbToken);
      }
    } catch {
      // ignore
    }
    return idbToken;
  }

  const existingSession = readFriendSession();
  if (existingSession && isValidDeviceToken(existingSession.deviceToken)) {
    const recovered = existingSession.deviceToken.trim();
    try {
      localStorage.setItem(FRIEND_DEVICE_TOKEN_KEY, recovered);
    } catch {
      // ignore
    }
    await writeDeviceTokenToIdb(recovered);
    return recovered;
  }

  const freshToken = generateRandomDeviceTokenHex();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(FRIEND_DEVICE_TOKEN_KEY, freshToken);
    }
  } catch {
    // ignore
  }
  await writeDeviceTokenToIdb(freshToken);
  return freshToken;
}

export function buildFriendInviteUrl(rawGasUrl?: string): string {
  const gasUrl = isValidGasUrl(rawGasUrl ?? readStoredCloudRepo().repo);
  if (!gasUrl) return '';
  const encoded = encodeB64UrlUtf8(gasUrl);
  if (typeof window === 'undefined' || !window.location) {
    return `https://himart-gj.github.io/himart-gguk2/?invite=${encoded}`;
  }
  const cleanPath = window.location.pathname.replace(/\/index\.html$/i, '/');
  const base = `${window.location.origin}${cleanPath}`;
  return `${base}?invite=${encoded}`;
}

export function cleanInviteQueryFromAddressBar(): void {
  if (typeof window === 'undefined' || !window.location) return;
  try {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('invite')) return;
    params.delete('invite');
    const rest = params.toString();
    const cleanUrl = `${window.location.pathname}${rest ? `?${rest}` : ''}${
      window.location.hash || ''
    }`;
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState({}, '', cleanUrl);
    }
  } catch {
    // ignore
  }
}

function shouldKeepInviteQueryInAddressBar(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isInApp =
    /KAKAOTALK|Instagram|NAVER\(inapp|Line\/|FBAN|FBAV|DaumApps|EverytimeApp/i.test(
      ua
    );
  if (isInApp) return true;

  const isIosTouchMac =
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const isIos = /iPhone|iPad|iPod/i.test(ua) || isIosTouchMac;
  const isStandalone =
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    (window.navigator as any)?.standalone === true;

  if (isIos && !isStandalone) return true;

  return false;
}

export function bootstrapInviteFromUrl(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const rawInvite = (params.get('invite') || '').trim();
    if (!rawInvite) return false;

    let candidateUrl = isValidGasUrl(rawInvite);
    if (!candidateUrl) {
      try {
        const decoded = decodeB64UrlUtf8(rawInvite).trim();
        if (decoded.startsWith('{')) {
          const obj = JSON.parse(decoded);
          candidateUrl = isValidGasUrl(obj?.url || obj?.repo || '');
        } else {
          candidateUrl = isValidGasUrl(decoded);
        }
      } catch {
        candidateUrl = '';
      }
    }

    if (!candidateUrl) {
      cleanInviteQueryFromAddressBar();
      return false;
    }

    if (!shouldKeepInviteQueryInAddressBar()) {
      cleanInviteQueryFromAddressBar();
    }

    const prev = readStoredCloudRepo();
    const nextCfg = {
      repo: candidateUrl,
      branch: prev.branch || 'main',
      token: prev.token || '',
    };
    localStorage.setItem(INTERNAL_CLOUD_CONFIG_KEY, JSON.stringify(nextCfg));

    try {
      sessionStorage.setItem(PENDING_INVITE_PROMPT_KEY, '1');
      sessionStorage.removeItem(INTERNAL_CUSTOMER_TAB_LOCK_KEY);
    } catch {
      // ignore
    }

    window.dispatchEvent(new CustomEvent(INTERNAL_CLOUD_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function readFriendSession(): FriendSessionRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    if (localStorage.getItem(FRIEND_DEVICE_REVOKED_KEY) === '1') {
      return null;
    }
    const raw = localStorage.getItem(FRIEND_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.role === 'friend' &&
      typeof parsed.deviceToken === 'string' &&
      parsed.deviceToken.trim().length > 0
    ) {
      const explicitScheduleFlag =
        typeof parsed.scheduleAllowed === 'boolean'
          ? parsed.scheduleAllowed
          : localStorage.getItem(FRIEND_SCHEDULE_ALLOWED_KEY) === '1';
      return {
        role: 'friend',
        deviceToken: parsed.deviceToken.trim(),
        codeId: String(parsed.codeId || '').trim(),
        label: String(parsed.label || '외부지인').trim(),
        verifiedAt: String(parsed.verifiedAt || '').trim(),
        scheduleAllowed: explicitScheduleFlag,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function isFriendRestrictedMode(): boolean {
  return readFriendSession() !== null;
}

export function isFriendScheduleAllowed(): boolean {
  const session = readFriendSession();
  if (!session) return false;
  return Boolean(session.scheduleAllowed);
}

export function canAccessStoreSchedule(): boolean {
  if (!isFriendRestrictedMode()) return true;
  return isFriendScheduleAllowed();
}

export function purgeLocalScheduleDataOnly(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem('himart_gj_schedules_v4');
    localStorage.removeItem('himart_gj_schedules_v5');
    localStorage.removeItem('himart_gj_user_name');
    localStorage.removeItem('himart_gj_my_name');
  } catch {
    // ignore
  }
}

export function purgeLocalOwnerStateOnly(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(INTERNAL_OWNER_DB_UNLOCKED_KEY);
    localStorage.removeItem(INTERNAL_ADMIN_UNLOCKED_KEY);
    localStorage.removeItem(INTERNAL_OWNER_DB_PIN_KEY);
    localStorage.removeItem(CLOUD_MASTER_ADMIN_PIN_KEY);
  } catch {
    // ignore
  }
}

export function purgeLocalScheduleAndOwnerState(): void {
  purgeLocalOwnerStateOnly();
  if (!isFriendScheduleAllowed()) {
    purgeLocalScheduleDataOnly();
  }
}

export function syncFriendSchedulePermission(allowed: boolean): void {
  if (typeof localStorage === 'undefined') return;
  const session = readFriendSession();
  if (!session) return;

  const prevAllowed = Boolean(session.scheduleAllowed);
  const nextAllowed = Boolean(allowed);

  try {
    localStorage.setItem(FRIEND_SCHEDULE_ALLOWED_KEY, nextAllowed ? '1' : '0');
    localStorage.setItem(
      FRIEND_SESSION_STORAGE_KEY,
      JSON.stringify({
        ...session,
        scheduleAllowed: nextAllowed,
      })
    );
  } catch {
    // ignore
  }

  if (!nextAllowed) {
    purgeLocalScheduleDataOnly();
  }

  if (prevAllowed !== nextAllowed && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FRIEND_ROLE_CHANGED_EVENT));
    window.dispatchEvent(new CustomEvent('himart_gj_schedule_updated'));
  }
}

export function sanitizeAdminPinInput(rawPin?: string | null): string {
  const s = String(rawPin || '').trim().replace(/^#(?:db)?/i, '').trim();
  if (!s || s === '__HIMART_CLOUD_PIN_REQUIRED__') return '';
  return s;
}

export function collectCandidateAdminPins(primaryPin?: string | null): string[] {
  const seen = new Set<string>();
  const add = (val?: string | null) => {
    const clean = sanitizeAdminPinInput(val);
    if (clean.length >= 4 && !seen.has(clean)) {
      seen.add(clean);
    }
  };
  const explicitPrimary = sanitizeAdminPinInput(primaryPin);
  add(explicitPrimary);
  if (typeof localStorage !== 'undefined') {
    try {
      add(localStorage.getItem(CLOUD_MASTER_ADMIN_PIN_KEY));
      add(readStoredCloudRepo().token);
      add(localStorage.getItem(INTERNAL_STAFF_CUSTOM_PIN_KEY));
      add(localStorage.getItem(INTERNAL_OWNER_DB_PIN_KEY));
    } catch {
      // ignore
    }
  }
  const list = Array.from(seen);
  // primaryPin이 8자리가 아닌 로컬 4자리 번호이고 저장소에 8자리 클라우드 관리자 PIN이 있다면 8자리 PIN을 최우선 시도
  if (!/^\d{8}$/.test(explicitPrimary) && list.length > 1) {
    list.sort((a, b) => {
      const aScore = /^\d{8}$/.test(a) ? 2 : a.length >= 6 ? 1 : 0;
      const bScore = /^\d{8}$/.test(b) ? 2 : b.length >= 6 ? 1 : 0;
      return bScore - aScore;
    });
  }
  return list;
}

export function buildCandidateGasUrls(primaryUrl?: string | null): string[] {
  const builtIn = resolveBuiltInDefaultRelayUrl();
  const seen = new Set<string>();
  const add = (raw?: string | null) => {
    const valid = isValidGasUrl(raw);
    if (!valid || seen.has(valid)) return;
    seen.add(valid);
  };
  // 본체 공식 서버(스마트상담 통합 클라우드 DB 연결 스크립트)를 항상 1순위로 시도하여 잘못 붙여넣은 컨테이너 URL로 인한 실패·지연 원천 차단
  add(builtIn);
  add(primaryUrl);
  add(readStoredCloudRepo().repo);
  add(readMarketingOnlyGasUrl());
  return Array.from(seen);
}

export function healStoredCloudAuth(verifiedUrl: string, verifiedPin?: string): void {
  if (typeof localStorage === 'undefined') return;
  const cleanUrl = isValidGasUrl(verifiedUrl);
  if (!cleanUrl) return;
  try {
    const prev = readStoredCloudRepo();
    const incomingPin = sanitizeAdminPinInput(verifiedPin);
    const existingMasterPin = sanitizeAdminPinInput(localStorage.getItem(CLOUD_MASTER_ADMIN_PIN_KEY));
    const bestPin =
      incomingPin ||
      (/^\d{8}$/.test(existingMasterPin) ? existingMasterPin : '') ||
      sanitizeAdminPinInput(prev.token);

    if (incomingPin) {
      localStorage.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, incomingPin);
      void persistCloudMasterPinToIdb(incomingPin);
    }

    if (prev.repo !== cleanUrl || (bestPin && prev.token !== bestPin)) {
      localStorage.setItem(
        INTERNAL_CLOUD_CONFIG_KEY,
        JSON.stringify({
          repo: cleanUrl,
          branch: prev.branch || 'main',
          token: bestPin || prev.token || '',
        })
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(INTERNAL_CLOUD_UPDATED_EVENT));
      }
    }
  } catch {
    // ignore
  }
}

export function persistVerifiedOwnerStaffPin(rawPin: string): void {
  const cleanPin = sanitizeAdminPinInput(rawPin);
  if (typeof localStorage === 'undefined' || cleanPin.length < 4) return;
  try {
    const prev = readStoredCloudRepo();
    const existingCloudPin = sanitizeAdminPinInput(prev.token);
    // 기존에 8자리 클라우드 시트 PIN이 저장되어 있는데 4자리 로컬 DB 잠금 번호로 해제한 경우 클라우드 시트 PIN 덮어쓰기 방지
    const shouldUpdateCloudToken =
      !existingCloudPin ||
      cleanPin.length >= existingCloudPin.length ||
      !/^\d{8}$/.test(existingCloudPin);
    localStorage.setItem(
      INTERNAL_CLOUD_CONFIG_KEY,
      JSON.stringify({
        repo: isValidGasUrl(prev.repo) || resolveBuiltInDefaultRelayUrl(),
        branch: prev.branch || 'main',
        token: shouldUpdateCloudToken ? cleanPin : existingCloudPin,
      })
    );
    if (shouldUpdateCloudToken) {
      localStorage.setItem(INTERNAL_STAFF_CUSTOM_PIN_KEY, cleanPin);
    }
    localStorage.setItem(INTERNAL_OWNER_DB_PIN_KEY, cleanPin);
    localStorage.setItem(INTERNAL_OWNER_DB_UNLOCKED_KEY, '1');
    localStorage.setItem(INTERNAL_ADMIN_UNLOCKED_KEY, 'true');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(INTERNAL_CLOUD_UPDATED_EVENT));
      window.dispatchEvent(new CustomEvent('himart_gj_marketing_db_updated'));
    }
  } catch {
    // ignore
  }
}

function readSavedSheetId(): string {
  const masterDefault = resolveBuiltInMasterCloudSheetId();
  if (typeof localStorage === 'undefined') return masterDefault;
  ensureMasterCloudBindingHealedV81();
  try {
    const s = String(localStorage.getItem(INTERNAL_TARGET_SHEET_ID_KEY) || '').trim();
    if (!s || isReservedLeadDbSheetId(s)) {
      localStorage.setItem(INTERNAL_TARGET_SHEET_ID_KEY, masterDefault);
      return masterDefault;
    }
    const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{20,})/);
    const id = m?.[1] || (/^[a-zA-Z0-9-_]{20,}$/.test(s) ? s : '');
    if (!id || isReservedLeadDbSheetId(id)) {
      localStorage.setItem(INTERNAL_TARGET_SHEET_ID_KEY, masterDefault);
      return masterDefault;
    }
    return id;
  } catch {
    return masterDefault;
  }
}

let ramOnlyFriendSharedApiKey = '';

export function getRamOnlyFriendSharedApiKey(): string {
  return isFriendRestrictedMode() ? ramOnlyFriendSharedApiKey : '';
}

export function dispatchFriendSharedAiSync(
  aiEnabled: boolean,
  sharedApiKey: string
): void {
  const active = Boolean(aiEnabled && sharedApiKey && isFriendRestrictedMode());
  ramOnlyFriendSharedApiKey = active ? String(sharedApiKey).trim() : '';
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(FRIEND_SHARED_AI_SYNC_EVENT, {
      detail: {
        aiEnabled: active,
        sharedApiKey: ramOnlyFriendSharedApiKey,
      },
    })
  );
}

export function revokeLocalFriendAccess(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(FRIEND_DEVICE_REVOKED_KEY, '1');
    localStorage.removeItem(FRIEND_SESSION_STORAGE_KEY);
    localStorage.removeItem(FRIEND_SCHEDULE_ALLOWED_KEY);
    localStorage.removeItem(FRIEND_INVITE_CREDENTIAL_CACHE_KEY);
    localStorage.removeItem(INTERNAL_STAFF_VERIFIED_V2_KEY);
    localStorage.removeItem(INTERNAL_STAFF_TRUSTED_DEVICE_KEY);
    localStorage.removeItem('himart_care_table_dataset_v1');
    purgeLocalOwnerStateOnly();
    purgeLocalScheduleDataOnly();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('himart_partner_manuals_session_v1');
    }
  } catch {
    // ignore
  }
  dispatchFriendSharedAiSync(false, '');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FRIEND_ROLE_CHANGED_EVENT));
  }
}

export async function authenticateDeviceWithCloud(
  rawCredential: string
): Promise<AuthenticateDeviceResult> {
  const credential = String(rawCredential || '')
    .replace(/[\s-]+/g, '')
    .trim();
  if (!credential) {
    return {
      ok: false,
      error: '보안 코드 또는 8자리 초대코드를 입력해 주세요.',
    };
  }

  const gasUrl = isValidGasUrl(readStoredCloudRepo().repo);
  if (!gasUrl) {
    return {
      ok: false,
      error: '연결된 매장 보안 서버 정보가 없습니다. 전달받은 전용 초대 링크로 다시 접속해 주세요.',
    };
  }

  const deviceToken = await getOrCreateDeviceBindingToken();

  try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'authenticateDevice',
        credential,
        deviceToken,
        spreadsheetId: resolveBuiltInMasterCloudSheetId(),
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: `보안 서버 응답 오류 (${res.status}): 잠시 후 다시 시도해 주세요.`,
      };
    }

    const json = await res.json();

    if (json?.ok && json.role === 'staff') {
      try {
        localStorage.removeItem(FRIEND_SESSION_STORAGE_KEY);
        localStorage.removeItem(FRIEND_DEVICE_REVOKED_KEY);
        localStorage.removeItem(FRIEND_SCHEDULE_ALLOWED_KEY);
        localStorage.removeItem(FRIEND_INVITE_CREDENTIAL_CACHE_KEY);
        localStorage.removeItem(INTERNAL_CUSTOMER_VIEWER_ONLY_KEY);
        localStorage.setItem(INTERNAL_STAFF_VERIFIED_V2_KEY, '1');
        localStorage.setItem(INTERNAL_STAFF_TRUSTED_DEVICE_KEY, '1');
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(INTERNAL_CUSTOMER_TAB_LOCK_KEY);
          sessionStorage.removeItem(PENDING_INVITE_PROMPT_KEY);
        }
      } catch {
        // ignore
      }
      persistVerifiedOwnerStaffPin(credential);
      dispatchFriendSharedAiSync(false, '');
      cleanInviteQueryFromAddressBar();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(FRIEND_ROLE_CHANGED_EVENT));
      }
      return { ok: true, role: 'staff' };
    }

    if (json?.ok && json.role === 'friend') {
      const initScheduleAllowed = Boolean(json.scheduleAllowed === true);
      const session: FriendSessionRecord = {
        role: 'friend',
        deviceToken,
        codeId: String(json.codeId || '').trim(),
        label: String(json.label || '외부지인').trim(),
        verifiedAt: String(json.verifiedAt || new Date().toISOString()),
        scheduleAllowed: initScheduleAllowed,
      };
      try {
        const prev = readStoredCloudRepo();
        localStorage.setItem(
          INTERNAL_CLOUD_CONFIG_KEY,
          JSON.stringify({
            repo: gasUrl,
            branch: prev.branch || 'main',
            token: '',
          })
        );
        localStorage.setItem(FRIEND_SESSION_STORAGE_KEY, JSON.stringify(session));
        localStorage.setItem(
          FRIEND_SCHEDULE_ALLOWED_KEY,
          initScheduleAllowed ? '1' : '0'
        );
        localStorage.setItem(FRIEND_INVITE_CREDENTIAL_CACHE_KEY, credential);
        localStorage.removeItem(FRIEND_DEVICE_REVOKED_KEY);
        localStorage.removeItem(INTERNAL_CUSTOMER_VIEWER_ONLY_KEY);
        localStorage.removeItem(INTERNAL_STAFF_TRUSTED_DEVICE_KEY);
        localStorage.setItem(INTERNAL_STAFF_VERIFIED_V2_KEY, '1');
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(INTERNAL_CUSTOMER_TAB_LOCK_KEY);
          sessionStorage.removeItem(PENDING_INVITE_PROMPT_KEY);
        }
      } catch {
        // ignore
      }
      if (typeof json.aiEnabled === 'boolean') {
        dispatchFriendSharedAiSync(
          Boolean(json.aiEnabled),
          String(json.sharedApiKey || '')
        );
      }
      cleanInviteQueryFromAddressBar();
      purgeLocalScheduleAndOwnerState();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(FRIEND_ROLE_CHANGED_EVENT));
      }
      return {
        ok: true,
        role: 'friend',
        codeId: session.codeId,
        label: session.label,
        scheduleAllowed: initScheduleAllowed,
      };
    }

    return {
      ok: false,
      codeAlreadyUsed: Boolean(json?.codeAlreadyUsed),
      revoked: Boolean(json?.revoked),
      error: String(
        json?.error || '보안 코드가 일치하지 않거나 사용할 수 없는 코드입니다.'
      ),
    };
  } catch {
    return {
      ok: false,
      error: '보안 서버와 통신할 수 없습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
    };
  }
}

export async function verifyFriendSessionHeartbeat(): Promise<
  'not-friend' | 'valid' | 'revoked' | 'offline'
> {
  if (!isFriendRestrictedMode()) return 'not-friend';
  const session = readFriendSession();
  if (!session) return 'not-friend';

  const gasUrl = isValidGasUrl(readStoredCloudRepo().repo);
  if (!gasUrl) return 'offline';

  try {
    const idbOrLocalToken = await getOrCreateDeviceBindingToken();
    const deviceToken = session.deviceToken || idbOrLocalToken;
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'verifyFriendSession',
        deviceToken,
        codeId: session.codeId || '',
        spreadsheetId: resolveBuiltInMasterCloudSheetId(),
      }),
    });

    if (!res.ok) return 'offline';
    const json = await res.json();

    if (json && (json.valid === false || json.revoked === true)) {
      revokeLocalFriendAccess();
      return 'revoked';
    }

    if (json && typeof json.aiEnabled === 'boolean') {
      dispatchFriendSharedAiSync(
        Boolean(json.aiEnabled),
        String(json.sharedApiKey || '')
      );
    }

    if (json && typeof json.scheduleAllowed === 'boolean') {
      syncFriendSchedulePermission(Boolean(json.scheduleAllowed));
    }

    if (json && typeof json.codeId === 'string' && json.codeId.trim()) {
      const nextCodeId = json.codeId.trim();
      const nextLabel =
        typeof json.label === 'string' && json.label.trim()
          ? json.label.trim()
          : session.label;
      const latestSession = readFriendSession() || session;
      if (nextCodeId !== latestSession.codeId || nextLabel !== latestSession.label) {
        try {
          localStorage.setItem(
            FRIEND_SESSION_STORAGE_KEY,
            JSON.stringify({
              ...latestSession,
              deviceToken,
              codeId: nextCodeId,
              label: nextLabel,
            })
          );
        } catch {
          // ignore
        }
      }
    }

    return 'valid';
  } catch {
    return 'offline';
  }
}

export function formatFriendInviteCode(raw: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (digits.length === 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return String(raw || '').trim();
}

function normalizeInviteItem(raw: any): FriendInviteItem {
  const statusStr = String(raw?.status || 'ACTIVE').toUpperCase();
  const status: FriendInviteStatus =
    statusStr === 'BOUND'
      ? 'BOUND'
      : statusStr === 'REVOKED'
      ? 'REVOKED'
      : 'ACTIVE';
  const previewStr = raw?.boundDevicePreview
    ? String(raw.boundDevicePreview)
    : undefined;
  const inferredCount =
    typeof raw?.boundDeviceCount === 'number'
      ? Math.max(0, raw.boundDeviceCount)
      : previewStr
      ? previewStr.split('/').map((s) => s.trim()).filter(Boolean).length
      : status === 'BOUND'
      ? 1
      : 0;
  const rawRow = Number(raw?.rowNumber);
  return {
    codeId: String(raw?.codeId || '').trim(),
    inviteCode: String(raw?.inviteCode || '').trim(),
    label: String(raw?.label || '친구1').trim(),
    status,
    maxDevices: Math.max(1, Number(raw?.maxDevices) || 1),
    ...(Number.isFinite(rawRow) && rawRow >= 2 ? { rowNumber: Math.floor(rawRow) } : {}),
    boundDeviceCount: inferredCount,
    boundDevicePreview: previewStr,
    boundUserAgent: raw?.boundUserAgent ? String(raw.boundUserAgent) : undefined,
    aiAllowed: raw?.aiAllowed !== false,
    scheduleAllowed: raw?.scheduleAllowed === true,
    createdAt: String(raw?.createdAt || '').trim(),
    boundAt: String(raw?.boundAt || '').trim(),
    lastSeenAt: String(raw?.lastSeenAt || '').trim(),
  };
}

function parseSharedAiMeta(raw: any): FriendSharedAiMeta | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rawMap =
    raw.friendAiMap && typeof raw.friendAiMap === 'object' ? raw.friendAiMap : {};
  const cleanMap: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(rawMap)) {
    if (k) cleanMap[k] = v !== false;
  }
  return {
    hasSharedKey: Boolean(raw.hasSharedKey),
    maskedSharedKey: String(raw.maskedSharedKey || '').trim(),
    globalEnabled: Boolean(raw.globalEnabled),
    friendAiMap: cleanMap,
  };
}

function formatFriendlyGasError(rawError: unknown, fallback: string): {
  needsSpreadsheetId: boolean;
  message: string;
} {
  const s = String(rawError || '').trim();
  if (!s) return { needsSpreadsheetId: false, message: fallback };
  if (s.includes('getSheetByName')) {
    return {
      needsSpreadsheetId: true,
      message:
        '현재 독립형 Apps Script에 시트가 연결되지 않았습니다! 상단 [연동할 구글 시트 주소(URL)] 칸에 기존 구글 시트 주소를 붙여넣고 [Apps Script 코드 복사] → Code.gs 붙여넣기·새 버전 배포를 해주세요. (기존 시트의 초대 목록과 4대 자료는 단 1건도 삭제되지 않고 그대로 살아있습니다!)',
    };
  }
  return { needsSpreadsheetId: false, message: s };
}

function normalizeSheetIdCandidate(raw?: string | null): string {
  const s = String(raw || '').trim();
  if (!s || isReservedLeadDbSheetId(s)) return '';
  const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{20,})/);
  const id = m?.[1] || (/^[a-zA-Z0-9-_]{20,}$/.test(s) ? s : '');
  if (!id || isReservedLeadDbSheetId(id)) return '';
  return id;
}

function normalizeInviteItemsWithInferredRows(rawItems: any): FriendInviteItem[] {
  if (!Array.isArray(rawItems)) return [];
  const total = rawItems.length;
  return rawItems.map((raw, idx) => {
    const normalized = normalizeInviteItem(raw);
    if (!normalized.rowNumber) {
      // Code.gs reads rows 2..lastRow in order and returns records.slice().reverse()
      normalized.rowNumber = 2 + (total - 1 - idx);
    }
    return normalized;
  });
}

function parseOptionalSheetGid(val: unknown): number | undefined {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
}

export async function fetchFriendInviteList(
  rawGasUrl: string,
  pin: string,
  spreadsheetIdOverride?: string
): Promise<{
  ok: boolean;
  items: FriendInviteItem[];
  sharedAi?: FriendSharedAiMeta;
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  friendSheetGid?: number;
  needsSpreadsheetId?: boolean;
  error?: string;
}> {
  const urls = buildCandidateGasUrls(rawGasUrl);
  const pins = collectCandidateAdminPins(pin);
  const spreadsheetId =
    normalizeSheetIdCandidate(spreadsheetIdOverride) || readSavedSheetId();
  if (!urls.length || !pins.length) {
    return {
      ok: false,
      items: [],
      error: '[클라우드 설정] 탭에서 8자리 관리자 업로드 PIN을 1회 입력 후 저장해 주세요.',
    };
  }
  let lastError = '초대코드 목록을 불러오지 못했습니다.';
  let lastNeedsSid = false;
  let fallbackEmptyResult: {
    ok: boolean;
    items: FriendInviteItem[];
    sharedAi?: FriendSharedAiMeta;
    spreadsheetId?: string;
    spreadsheetTitle?: string;
    friendSheetGid?: number;
  } | null = null;

  for (const gasUrl of urls) {
    for (let pIdx = 0; pIdx < pins.length; pIdx++) {
      const candidatePin = pins[pIdx];
      try {
        const { httpOk, status, json } = await postGasJsonWithLockRetry(gasUrl, {
          action: 'listFriendInvites',
          pin: candidatePin,
          ...(spreadsheetId ? { spreadsheetId } : {}),
        });
        if (!httpOk) {
          lastError = `구글 시트 응답 오류 (${status})`;
          break; // try next URL
        }
        if (json?.ok) {
          const items = normalizeInviteItemsWithInferredRows(json.items);
          const respSid = normalizeSheetIdCandidate(json.spreadsheetId) || undefined;
          const respTitle = json.spreadsheetTitle ? String(json.spreadsheetTitle).trim() : undefined;
          const respGid = parseOptionalSheetGid(json.friendSheetGid);
          const builtInUrl = resolveBuiltInDefaultRelayUrl();
          // 비기본 URL이 빈 목록(0명)을 반환한 경우 본체 공식 서버에 기존 등록 친구가 있는지 먼저 확인
          if (items.length === 0 && gasUrl !== builtInUrl && urls.includes(builtInUrl)) {
            fallbackEmptyResult = {
              ok: true,
              items,
              sharedAi: parseSharedAiMeta(json.sharedAi),
              spreadsheetId: respSid,
              spreadsheetTitle: respTitle,
              friendSheetGid: respGid,
            };
            break;
          }
          healStoredCloudAuth(gasUrl, candidatePin);
          return {
            ok: true,
            items,
            sharedAi: parseSharedAiMeta(json.sharedAi),
            spreadsheetId: respSid,
            spreadsheetTitle: respTitle,
            friendSheetGid: respGid,
          };
        }
        const rawErr = String(json?.error || '');
        const formatted = formatFriendlyGasError(
          rawErr,
          '초대코드 목록을 불러오지 못했습니다. 최신 Apps Script 코드로 업데이트되었는지 확인해 주세요.'
        );
        lastError = formatted.message;
        lastNeedsSid = Boolean(json?.needsSpreadsheetId) || formatted.needsSpreadsheetId;
        // PIN 불일치가 아니면 같은 URL에서 다른 PIN을 더 시도할 필요 없음
        if (!rawErr.includes('비밀번호') && !rawErr.includes('PIN')) {
          break;
        }
      } catch (err: any) {
        lastError = formatGasNetworkCatchError(err);
        break; // network/CORS error on this URL -> try fallback default relay URL
      }
    }
  }

  if (fallbackEmptyResult) {
    return fallbackEmptyResult;
  }
  return {
    ok: false,
    items: [],
    needsSpreadsheetId: lastNeedsSid,
    error: lastError,
  };
}

export async function issueNewFriendInvite(
  rawGasUrl: string,
  pin: string,
  label: string,
  maxDevices = 3,
  spreadsheetIdOverride?: string
): Promise<{
  ok: boolean;
  item?: FriendInviteItem;
  items?: FriendInviteItem[];
  sharedAi?: FriendSharedAiMeta;
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  friendSheetGid?: number;
  needsSpreadsheetId?: boolean;
  error?: string;
}> {
  const urls = buildCandidateGasUrls(rawGasUrl);
  const pins = collectCandidateAdminPins(pin);
  const spreadsheetId =
    normalizeSheetIdCandidate(spreadsheetIdOverride) || readSavedSheetId();
  if (!urls.length || !pins.length) {
    return {
      ok: false,
      error: '[클라우드 설정] 탭에서 관리자 PIN을 먼저 저장해 주세요.',
    };
  }
  let lastError = '초대코드 발급에 실패했습니다.';
  let lastNeedsSid = false;

  for (const gasUrl of urls) {
    for (const candidatePin of pins) {
      try {
        const { httpOk, status, json } = await postGasJsonWithLockRetry(gasUrl, {
          action: 'issueFriendInvite',
          pin: candidatePin,
          label: String(label || '').trim() || '친구1',
          maxDevices: Math.max(1, Math.min(5, Math.floor(Number(maxDevices) || 3))),
          ...(spreadsheetId ? { spreadsheetId } : {}),
        });
        if (!httpOk) {
          lastError = `구글 시트 응답 오류 (${status})`;
          break;
        }
        if (json?.ok) {
          healStoredCloudAuth(gasUrl, candidatePin);
          const parsedItems = Array.isArray(json.items)
            ? normalizeInviteItemsWithInferredRows(json.items)
            : undefined;
          let parsedItem = json.item ? normalizeInviteItem(json.item) : undefined;
          if (parsedItem && !parsedItem.rowNumber && parsedItems) {
            const matchedInList = parsedItems.find((it) => it.codeId === parsedItem?.codeId);
            if (matchedInList?.rowNumber) {
              parsedItem = { ...parsedItem, rowNumber: matchedInList.rowNumber };
            }
          }
          return {
            ok: true,
            item: parsedItem,
            items: parsedItems,
            sharedAi: parseSharedAiMeta(json.sharedAi),
            spreadsheetId: normalizeSheetIdCandidate(json.spreadsheetId) || undefined,
            spreadsheetTitle: json.spreadsheetTitle ? String(json.spreadsheetTitle).trim() : undefined,
            friendSheetGid: parseOptionalSheetGid(json.friendSheetGid),
          };
        }
        const rawErr = String(json?.error || '');
        const formatted = formatFriendlyGasError(
          rawErr,
          '초대코드 발급에 실패했습니다. 구글 시트의 Apps Script 코드를 최신 버전으로 배포해 주세요.'
        );
        lastError = formatted.message;
        lastNeedsSid = Boolean(json?.needsSpreadsheetId) || formatted.needsSpreadsheetId;
        if (!rawErr.includes('비밀번호') && !rawErr.includes('PIN')) break;
      } catch (err: any) {
        lastError = formatGasNetworkCatchError(err);
        break;
      }
    }
  }
  return {
    ok: false,
    needsSpreadsheetId: lastNeedsSid,
    error: lastError,
  };
}

export async function mutateFriendInviteStatus(
  rawGasUrl: string,
  pin: string,
  codeId: string,
  mode: 'revoke' | 'reset_device' | 'activate' | 'delete' | 'set_max_devices',
  options?: { maxDevices?: number; spreadsheetId?: string }
): Promise<{
  ok: boolean;
  items?: FriendInviteItem[];
  sharedAi?: FriendSharedAiMeta;
  metadataCleaned?: boolean;
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  friendSheetGid?: number;
  needsSpreadsheetId?: boolean;
  message?: string;
  error?: string;
}> {
  const urls = buildCandidateGasUrls(rawGasUrl);
  const pins = collectCandidateAdminPins(pin);
  const spreadsheetId =
    normalizeSheetIdCandidate(options?.spreadsheetId) || readSavedSheetId();
  if (!urls.length || !pins.length || !codeId) {
    return {
      ok: false,
      error: '필수 요청 정보(URL · PIN · 코드ID)가 누락되었습니다.',
    };
  }
  let lastError = '상태 변경에 실패했습니다.';
  let lastNeedsSid = false;

  for (const gasUrl of urls) {
    for (const candidatePin of pins) {
      try {
        const { httpOk, status, json } = await postGasJsonWithLockRetry(gasUrl, {
          action: 'updateFriendInviteStatus',
          pin: candidatePin,
          codeId,
          mode,
          ...(typeof options?.maxDevices === 'number'
            ? { maxDevices: options.maxDevices }
            : {}),
          ...(spreadsheetId ? { spreadsheetId } : {}),
        });
        if (!httpOk) {
          lastError = `구글 시트 응답 오류 (${status})`;
          break;
        }
        if (json?.ok) {
          healStoredCloudAuth(gasUrl, candidatePin);
          return {
            ok: true,
            metadataCleaned: Boolean(json.metadataCleaned),
            spreadsheetId: normalizeSheetIdCandidate(json.spreadsheetId) || undefined,
            spreadsheetTitle: json.spreadsheetTitle ? String(json.spreadsheetTitle).trim() : undefined,
            friendSheetGid: parseOptionalSheetGid(json.friendSheetGid),
            message: json.message ? String(json.message) : undefined,
            items: Array.isArray(json.items)
              ? normalizeInviteItemsWithInferredRows(json.items)
              : undefined,
            sharedAi: parseSharedAiMeta(json.sharedAi),
          };
        }
        const rawErr = String(json?.error || '');
        const formatted = formatFriendlyGasError(rawErr, '상태 변경에 실패했습니다.');
        lastError = formatted.message;
        lastNeedsSid = Boolean(json?.needsSpreadsheetId) || formatted.needsSpreadsheetId;
        if (!rawErr.includes('비밀번호') && !rawErr.includes('PIN')) break;
      } catch (err: any) {
        lastError = formatGasNetworkCatchError(err);
        break;
      }
    }
  }

  return {
    ok: false,
    needsSpreadsheetId: lastNeedsSid,
    error: lastError,
  };
}

export async function purgeRevokedFriendInvites(
  rawGasUrl: string,
  pin: string,
  revokedCodeIds: string[],
  options?: { spreadsheetId?: string }
): Promise<{
  ok: boolean;
  deletedCount: number;
  items?: FriendInviteItem[];
  sharedAi?: FriendSharedAiMeta;
  needsSpreadsheetId?: boolean;
  error?: string;
}> {
  const cleanIds = Array.from(
    new Set((revokedCodeIds || []).map((id) => String(id || '').trim()).filter(Boolean))
  );
  const urls = buildCandidateGasUrls(rawGasUrl);
  const pins = collectCandidateAdminPins(pin);
  const spreadsheetId =
    normalizeSheetIdCandidate(options?.spreadsheetId) || readSavedSheetId();

  if (!urls.length || !pins.length || cleanIds.length === 0) {
    return {
      ok: false,
      deletedCount: 0,
      error: cleanIds.length === 0 ? '정리할 차단 계정이 없습니다.' : '필수 요청 정보(URL · PIN)가 누락되었습니다.',
    };
  }

  // 1차 시도: 최신 Code.gs의 purge_revoked 원자적 일괄 삭제 호출 (_개인별_CRM클라우드 + 시트 행 + 메타데이터 한 번에 삭제)
  for (const gasUrl of urls) {
    for (const candidatePin of pins) {
      try {
        const { httpOk, json } = await postGasJsonWithLockRetry(gasUrl, {
          action: 'updateFriendInviteStatus',
          pin: candidatePin,
          codeId: cleanIds[0],
          codeIds: cleanIds,
          mode: 'purge_revoked',
          ...(spreadsheetId ? { spreadsheetId } : {}),
        });
        if (!httpOk) break;
        if (json?.ok) {
          healStoredCloudAuth(gasUrl, candidatePin);
          return {
            ok: true,
            deletedCount:
              typeof json.deletedCount === 'number'
                ? Math.max(0, json.deletedCount)
                : cleanIds.length,
            items: Array.isArray(json.items)
              ? normalizeInviteItemsWithInferredRows(json.items)
              : undefined,
            sharedAi: parseSharedAiMeta(json.sharedAi),
          };
        }
        const rawErr = String(json?.error || '');
        if (rawErr.includes('지원하지 않는 상태 변경 모드') || rawErr.includes('purge_revoked')) {
          break;
        }
        if (!rawErr.includes('비밀번호') && !rawErr.includes('PIN')) {
          break;
        }
      } catch {
        break;
      }
    }
  }

  // 2차 폴백: 구버전 Code.gs 배포 환경에서도 즉시 시트 행 삭제가 이뤄지도록 개별 mode='delete' 순차 실행
  let deletedCount = 0;
  let latestItems: FriendInviteItem[] | undefined;
  let latestSharedAi: FriendSharedAiMeta | undefined;
  let lastError = '차단 계정 일괄 삭제에 실패했습니다.';
  let lastNeedsSid = false;

  for (const cid of cleanIds) {
    const step = await mutateFriendInviteStatus(rawGasUrl, pin, cid, 'delete', {
      spreadsheetId,
    });
    if (step.ok) {
      deletedCount++;
      if (step.items) latestItems = step.items;
      if (step.sharedAi) latestSharedAi = step.sharedAi;
    } else {
      if (step.error) lastError = step.error;
      if (step.needsSpreadsheetId) lastNeedsSid = true;
    }
  }

  if (deletedCount > 0) {
    return {
      ok: true,
      deletedCount,
      items: latestItems,
      sharedAi: latestSharedAi,
    };
  }

  return {
    ok: false,
    deletedCount: 0,
    needsSpreadsheetId: lastNeedsSid,
    error: lastError,
  };
}
