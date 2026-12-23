import {
  AffiliateCardId,
  extractGeneralPlanData,
  GENERAL_CARD_OPTIONS,
  GeneralCardType,
  GeneralExtraBenefitItem,
  GeneralPlanData,
  getActiveCompareModes,
  HiPlusPayoutMethod,
  MAX_QUOTE_PLANS,
  normalizeAffiliateCardId,
  normalizeProductVisualKind,
  PRODUCT_VISUAL_KINDS,
  ProductVisualKind,
  normalizeHiPlusPayoutMethod,
  normalizeSelectedCardTierId,
  normalizeSubPrepayCardType,
  normalizeSubscriptionPeriod,
  ProposalState,
  QuoteMode,
  hasPlanMeaningfulContent,
  hasPlanMeaningfulContentForMode,
  resolveComparisonModePlanData,
  resolveGeneralPlansFromState,
  resolveModePlansFromState,
  resolveShareableModePlansFromState,
  SUB_CARE_OPTIONS,
  SubPrepayCardType,
  SubscriptionPeriod,
  switchQuoteModeInState,
} from '../types/proposal';
import {
  enrichProposalStateProductCatalog,
  sanitizeHttpsProductImageUrl,
  sanitizeProductSpecList,
} from './productCatalogEnricher';
import { loadSavedUserName } from '../components/ScheduleModal';
import { ADMIN_PIN_CODE } from './careTableParser';
import {
  FRIEND_DEVICE_REVOKED_KEY,
  FRIEND_ROLE_CHANGED_EVENT,
  persistVerifiedOwnerStaffPin,
  FRIEND_SESSION_STORAGE_KEY,
  isFriendRestrictedMode,
  PENDING_INVITE_PROMPT_KEY,
  readFriendSession,
} from './friendAccessGuard';
import {
  fetchAllFriendRemoteProfiles,
  FriendRemoteProfile,
  UNCONFIGURED_PIN_SENTINEL,
} from './storeCloudSync';

export interface ConsultantProfile {
  name: string;
  roleTitle: string;
  phone: string;
  storeName: string;
  greeting: string;
  hideStoreMap?: boolean;
  storeCustomized?: boolean;
  remoteAppliedAt?: string;
}

export interface SharedQuotePayload {
  v: 1;
  createdAt: string;
  customerName?: string;
  consultant: ConsultantProfile;
  state: ProposalState;
  lockModification?: boolean;
}

export interface EncodedQuoteLinks {
  compactUrl: string;
  shortUrl: string;
  mode?: 'server' | 'external' | 'compact';
  token?: string;
  isShortened?: boolean;
}

export const OWNER_DEFAULT_STORE_NAME = '롯데하이마트 경기광주점';
export const FRIEND_NEUTRAL_STORE_NAME = '롯데하이마트';
export const CONSULTANT_PROFILE_UPDATED_EVENT =
  'himart_consultant_profile_updated';

const DEFAULT_STORE_NAME = OWNER_DEFAULT_STORE_NAME;
const DEFAULT_ROLE_TITLE = '고객 맞춤 가전 컨설턴트';

export function normalizeConsultantRoleTitle(raw?: string | null): string {
  const trimmed = String(raw || '').trim();
  if (
    !trimmed ||
    trimmed === '수석 가전 컨설턴트' ||
    trimmed === '가전 전문 컨설턴트'
  ) {
    return DEFAULT_ROLE_TITLE;
  }
  return trimmed;
}
const DEFAULT_GREETING =
  '고객님 가계에 가장 유리한 플랜을 직접 비교해 보시고 편하게 연락 주세요!';
const DEFAULT_WARRANTY = 'AS연장보험';

const COMMON_CATEGORIES = [
  '냉장고',
  '김치냉장고',
  '세탁건조기',
  '워시타워',
  '세탁기',
  '건조기',
  'TV',
  '에어컨',
  '시스템에어컨',
  '식기세척기',
  '의류관리기',
  '청소기',
  '로봇청소기',
  '공기청정기',
  '정수기',
  '전기레인지',
  '안마의자',
  '전기밥솥',
  '노트북',
  '모바일',
] as const;

const SUB_CARD_IDS: AffiliateCardId[] = [
  'none',
  'lotte',
  'samsung',
  'shinhan',
  'woori',
  'lotte_members',
  'lotte_class',
];

const SUB_PREPAY_CARD_IDS: SubPrepayCardType[] = [
  'none',
  'lotte_members',
  'lotte_class',
  'samsung',
  'shinhan',
  'kb',
  'other',
];

const QUOTE_MODES: QuoteMode[] = ['general', 'subscription', 'hybrid'];

const CONSULTANT_STORAGE_KEY = 'himart_gj_consultant_profile_v1';
export const CUSTOMER_TAB_LOCK_KEY = 'himart_customer_tab_lock_v1';
export const CUSTOMER_DEVICE_VIEWER_ONLY_KEY = 'himart_customer_viewer_only_v1';
export const STAFF_TRUSTED_DEVICE_KEY = 'himart_staff_trusted_device_v1';
export const STAFF_VERIFIED_V2_KEY = 'himart_staff_verified_gate_v2';
export const STAFF_CUSTOM_PIN_KEY = 'himart_staff_custom_pin_v1';
export const CUSTOM_VIEWER_BASE_URL_KEY = 'himart_custom_viewer_base_url_v1';
export const LAST_CUSTOMER_QUOTE_CACHE_KEY = 'himart_last_customer_quote_v1';

export type BootEntryMode = 'customer-quote' | 'public-gate' | 'staff-app';

export function getEffectiveStaffPin(): string {
  try {
    const custom = (localStorage.getItem(STAFF_CUSTOM_PIN_KEY) || '').trim();
    if (custom.length >= 4) return custom;
  } catch {
    // ignore
  }
  return ADMIN_PIN_CODE;
}

export function saveCustomStaffPin(nextPin: string): boolean {
  const cleaned = (nextPin || '').trim();
  if (cleaned.length < 4) return false;
  try {
    localStorage.setItem(STAFF_CUSTOM_PIN_KEY, cleaned);
    return true;
  } catch {
    return false;
  }
}

export function normalizeViewerBaseUrl(rawUrl: string): string {
  let cleaned = (rawUrl || '').trim();
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  try {
    const u = new URL(cleaned);
    const cleanPath = u.pathname
      .replace(/\/index\.html$/i, '')
      .replace(/\/+$/, '');
    return `${u.origin}${cleanPath}`;
  } catch {
    return cleaned.split('?')[0].split('#')[0].replace(/\/+$/, '');
  }
}

export const DEFAULT_DEDICATED_VIEWER_URL = 'https://himart-gj.github.io/quote-view';

export function loadCustomViewerBaseUrl(): string {
  try {
    const stored = localStorage.getItem(CUSTOM_VIEWER_BASE_URL_KEY);
    if (stored === null) {
      return DEFAULT_DEDICATED_VIEWER_URL;
    }
    const trimmed = stored.trim();
    return trimmed ? normalizeViewerBaseUrl(trimmed) : '';
  } catch {
    return DEFAULT_DEDICATED_VIEWER_URL;
  }
}

export async function syncViewerBaseUrlFromServer(): Promise<string> {
  const localVal = loadCustomViewerBaseUrl();
  if (typeof fetch === 'undefined') return localVal;
  try {
    const res = await fetch('/api/viewer-config');
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.viewerBaseUrl === 'string' && data.viewerBaseUrl.trim()) {
        const normalized = normalizeViewerBaseUrl(data.viewerBaseUrl);
        if (normalized && !localVal) {
          localStorage.setItem(CUSTOM_VIEWER_BASE_URL_KEY, normalized);
          return normalized;
        }
      }
    }
  } catch {
    // ignore
  }
  return localVal;
}

export function saveCustomViewerBaseUrl(url: string): string {
  const normalized = normalizeViewerBaseUrl(url);
  try {
    if (normalized) {
      localStorage.setItem(CUSTOM_VIEWER_BASE_URL_KEY, normalized);
    } else {
      localStorage.removeItem(CUSTOM_VIEWER_BASE_URL_KEY);
    }
  } catch {
    // ignore
  }
  if (typeof fetch !== 'undefined') {
    fetch('/api/viewer-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewerBaseUrl: normalized }),
    }).catch(() => {});
  }
  return normalized;
}

export function loadConsultantProfile(): ConsultantProfile {
  const isFriend = isFriendRestrictedMode();
  try {
    const raw = localStorage.getItem(CONSULTANT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const rawStore = String(parsed.storeName || '').trim();
        const storeCustomized = Boolean(parsed.storeCustomized);
        const remoteAppliedAt =
          typeof parsed.remoteAppliedAt === 'string' && parsed.remoteAppliedAt.trim()
            ? parsed.remoteAppliedAt.trim()
            : undefined;

        const resolvedStoreName = isFriend
          ? !storeCustomized &&
            !remoteAppliedAt &&
            (!rawStore || rawStore === DEFAULT_STORE_NAME)
            ? FRIEND_NEUTRAL_STORE_NAME
            : rawStore || FRIEND_NEUTRAL_STORE_NAME
          : rawStore || DEFAULT_STORE_NAME;

        return {
          name: String(parsed.name || loadSavedUserName() || '전문 상담사').trim(),
          roleTitle: normalizeConsultantRoleTitle(parsed.roleTitle),
          phone: String(parsed.phone || '').trim(),
          storeName: resolvedStoreName,
          greeting: String(parsed.greeting || DEFAULT_GREETING).trim(),
          ...(isFriend || parsed.hideStoreMap ? { hideStoreMap: true } : {}),
          ...(storeCustomized ? { storeCustomized: true } : {}),
          ...(remoteAppliedAt ? { remoteAppliedAt } : {}),
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    name: loadSavedUserName() || '전문 상담사',
    roleTitle: DEFAULT_ROLE_TITLE,
    phone: '',
    storeName: isFriend ? FRIEND_NEUTRAL_STORE_NAME : DEFAULT_STORE_NAME,
    greeting: DEFAULT_GREETING,
    ...(isFriend ? { hideStoreMap: true } : {}),
  };
}

export function saveConsultantProfile(profile: ConsultantProfile): void {
  try {
    const normalized: ConsultantProfile = {
      ...profile,
      ...(isFriendRestrictedMode() ? { hideStoreMap: true } : {}),
    };
    const nextJson = JSON.stringify(normalized);
    const prevJson = localStorage.getItem(CONSULTANT_STORAGE_KEY);
    if (prevJson !== nextJson) {
      localStorage.setItem(CONSULTANT_STORAGE_KEY, nextJson);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(CONSULTANT_PROFILE_UPDATED_EVENT));
      }
    }
  } catch {
    // ignore
  }
}

export function getEffectiveStoreDisplayName(): string {
  const storeName = (loadConsultantProfile().storeName || '').trim();
  if (storeName) return storeName;
  return isFriendRestrictedMode() ? FRIEND_NEUTRAL_STORE_NAME : DEFAULT_STORE_NAME;
}

export function getShortBranchLabel(storeNameInput?: string): string {
  const full = String(storeNameInput ?? getEffectiveStoreDisplayName()).trim();
  if (!full || full === FRIEND_NEUTRAL_STORE_NAME || full === '하이마트') {
    return '';
  }
  const stripped = full
    .replace(/^롯데하이마트\s*/i, '')
    .replace(/^하이마트\s*/i, '')
    .trim();
  return stripped || full;
}

export function applyRemoteFriendProfileToLocal(
  remote: FriendRemoteProfile
): boolean {
  if (!remote || !remote.updatedAt) return false;
  const current = loadConsultantProfile();
  if (current.remoteAppliedAt === remote.updatedAt) return false;

  const hasAnyValue = Boolean(
    remote.storeName.trim() ||
      remote.consultantName.trim() ||
      remote.phone.trim()
  );
  if (!hasAnyValue) return false;

  const nextStore = remote.storeName.trim() || current.storeName;
  const nextName = remote.consultantName.trim() || current.name;
  const nextPhone = remote.phone.trim() || current.phone;

  const nextProfile: ConsultantProfile = {
    ...current,
    storeName: nextStore,
    name: nextName,
    phone: nextPhone,
    hideStoreMap: true,
    storeCustomized: Boolean(remote.storeName.trim() || current.storeCustomized),
    remoteAppliedAt: remote.updatedAt,
  };
  saveConsultantProfile(nextProfile);
  return true;
}

export async function syncFriendRemoteProfileFromCloud(
  explicitCodeId?: string
): Promise<boolean> {
  if (!isFriendRestrictedMode()) return false;
  const codeId = String(
    explicitCodeId || readFriendSession()?.codeId || ''
  ).trim();
  if (!codeId) return false;
  try {
    const map = await fetchAllFriendRemoteProfiles();
    const matched = map[codeId];
    if (!matched) return false;
    return applyRemoteFriendProfileToLocal(matched);
  } catch {
    return false;
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const cleaned = b64url.trim().replace(/\s+/g, '');
  const padded = cleaned
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(cleaned.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

type PackedMoney = number | string;

function packMoney(val?: number): PackedMoney {
  const n = Math.max(0, Math.round(Number(val) || 0));
  if (n === 0) return 0;
  if (n % 10000 === 0) return n / 10000;
  return String(n);
}

function unpackMoney(packed: PackedMoney | undefined | null): number {
  if (typeof packed === 'number') return Math.max(0, Math.round(packed * 10000));
  if (typeof packed === 'string') return Math.max(0, Number(packed) || 0);
  return 0;
}

function packCat(cat?: string): number | string {
  const trimmed = (cat || '').trim();
  const idx = (COMMON_CATEGORIES as readonly string[]).indexOf(trimmed);
  return idx >= 0 ? idx : trimmed;
}

function unpackCat(val: number | string | undefined): string {
  if (typeof val === 'number' && val >= 0 && val < COMMON_CATEGORIES.length) {
    return COMMON_CATEGORIES[val];
  }
  return typeof val === 'string' ? val : '';
}

function packVisualKind(kind?: ProductVisualKind): number {
  const norm = normalizeProductVisualKind(kind);
  if (!norm || norm === 'generic') return 0;
  const idx = PRODUCT_VISUAL_KINDS.indexOf(norm);
  return idx >= 0 ? idx + 1 : 0;
}

function unpackVisualKind(val: unknown): ProductVisualKind | undefined {
  const n = Number(val) || 0;
  if (n >= 1 && n <= PRODUCT_VISUAL_KINDS.length) {
    return PRODUCT_VISUAL_KINDS[n - 1];
  }
  return undefined;
}

function trimTrailingZeros(arr: any[]): any[] {
  const copy = [...arr];
  while (
    copy.length > 0 &&
    (copy[copy.length - 1] === 0 || copy[copy.length - 1] === '')
  ) {
    copy.pop();
  }
  return copy;
}

function packPlanTuple(plan: GeneralPlanData): any[] {
  const validGen = (plan.generalItems || []).filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.unitPrice) || 0) > 0
  );
  const genTuples = validGen.map((it) => {
    const cleanImg = sanitizeHttpsProductImageUrl(it.imageUrl);
    const cleanSpecs = sanitizeProductSpecList(it.keySpecs);
    return trimTrailingZeros([
      packCat(it.category),
      (it.modelName || '').trim(),
      Math.max(1, Number(it.quantity) || 1) === 1
        ? 0
        : Math.max(1, Number(it.quantity) || 1),
      packMoney(it.unitPrice),
      packMoney(it.onlineLowestPrice),
      cleanImg || '',
      cleanSpecs.length > 0 ? cleanSpecs.join('|') : '',
      packVisualKind(it.visualKind),
    ]);
  });

  const validSub = (plan.items || []).filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const fallbackPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
    plan.subscriptionPeriod,
    60
  );
  const effectivePlanCare =
    (
      validSub[0]?.careService ??
      plan.items?.[0]?.careService ??
      plan.careService ??
      SUB_CARE_OPTIONS[0]
    ).trim() || SUB_CARE_OPTIONS[0];
  const effectivePlanWarranty = (plan.warrantyType || DEFAULT_WARRANTY).trim();

  const subTuples = validSub.map((it) => {
    const p: SubscriptionPeriod = normalizeSubscriptionPeriod(
      it.period,
      fallbackPeriod
    );
    const itCare = (it.careService ?? effectivePlanCare).trim() || effectivePlanCare;
    const optIdx = SUB_CARE_OPTIONS.indexOf(itCare as any);
    const itCarePacked =
      itCare === effectivePlanCare
        ? 0
        : optIdx >= 0
        ? optIdx + 1
        : itCare;
    const itWarranty = (it.warrantyType || '').trim();
    const itWarrantyPacked =
      !itWarranty || itWarranty === effectivePlanWarranty ? 0 : itWarranty;
    const resolvedMonthlyFee =
      (Number(it.monthlyFee) || 0) > 0
        ? Math.round(Number(it.monthlyFee))
        : (Number(it.contractAmount) || 0) > 0 && p > 0
        ? Math.round(Number(it.contractAmount) / p)
        : 0;
    const cleanImg = sanitizeHttpsProductImageUrl(it.imageUrl);
    const cleanSpecs = sanitizeProductSpecList(it.keySpecs);
    return trimTrailingZeros([
      packCat(it.category),
      (it.modelName || '').trim(),
      packMoney(resolvedMonthlyFee),
      p === 60 ? 0 : p,
      it.contractAmount ? packMoney(it.contractAmount) : 0,
      itCarePacked,
      itWarrantyPacked,
      packMoney(it.onlineLowestPrice),
      cleanImg || '',
      cleanSpecs.length > 0 ? cleanSpecs.join('|') : '',
      packVisualKind(it.visualKind),
    ]);
  });

  const cardIdx = Math.max(
    0,
    GENERAL_CARD_OPTIONS.indexOf(plan.generalCardType || '미정')
  );
  const extTuples = (plan.extraBenefits || [])
    .filter((b) => (Number(b.amount) || 0) > 0 || (b.description || '').trim() !== '')
    .map((b) => [
      b.type === 'etc' ? 1 : 0,
      (b.description || '').trim(),
      packMoney(b.amount),
    ]);

  const hp = plan.generalHiPreedCounts || { hf75: 0, hf150: 0, hf225: 0, hf300: 0 };
  const hpArr =
    hp.hf75 || hp.hf150 || hp.hf225 || hp.hf300
      ? [hp.hf75 || 0, hp.hf150 || 0, hp.hf225 || 0, hp.hf300 || 0]
      : 0;

  const careIdx = SUB_CARE_OPTIONS.indexOf(effectivePlanCare as any);
  const carePacked = careIdx >= 0 ? careIdx : effectivePlanCare;

  const normSelectedCardId = normalizeAffiliateCardId(plan.selectedCardId);
  const subCardIdx = SUB_CARD_IDS.indexOf(normSelectedCardId);
  const subCardPacked = subCardIdx >= 0 ? subCardIdx : normSelectedCardId;

  const normPrepayCard = normalizeSubPrepayCardType(plan.subPrepayCardType);
  const prepayCardIdx = SUB_PREPAY_CARD_IDS.indexOf(normPrepayCard);
  const prepayCardPacked = prepayCardIdx >= 0 ? prepayCardIdx : 0;

  const hiPlus = plan.hiPlusCounts || { hi72: 0, hi90: 0, hi108: 0 };
  const hiPlusArr =
    hiPlus.hi72 || hiPlus.hi90 || hiPlus.hi108
      ? [hiPlus.hi72 || 0, hiPlus.hi90 || 0, hiPlus.hi108 || 0]
      : 0;

  const warrantyStr =
    !effectivePlanWarranty || effectivePlanWarranty === DEFAULT_WARRANTY
      ? ''
      : effectivePlanWarranty;

  const hidePreedMask =
    (plan.hideHiPreed ? 1 : 0) |
    (plan.hideSubPreed ? 2 : 0) |
    (plan.hiPlusSupportPeriod === 36 ? 4 : 0) |
    (plan.showOnlinePriceComparison ? 8 : 0) |
    (plan.showSubOnlinePriceComparison ? 16 : 0);

  const payoutMethod = normalizeHiPlusPayoutMethod(plan.hiPlusPayoutMethod);
  const payoutMethodCode =
    payoutMethod === 'card_bill' ? 1 : payoutMethod === 'bank_bank' ? 2 : 0;
  const countPreedFlag = plan.countPreedTowardCardSpend ? 1 : 0;
  const lotteBilling5pFlag = plan.subLotteBilling5p ? 1 : 0;

  return trimTrailingZeros([
    genTuples,
    subTuples,
    cardIdx,
    packMoney(plan.instantDiscount),
    packMoney(plan.earnedPoints),
    packMoney(plan.pointUsed),
    plan.autoTierCashback === false ? 2 : 1,
    packMoney(plan.manualTierCashback),
    packMoney(plan.extraCashback),
    extTuples.length > 0 ? extTuples : 0,
    hpArr,
    fallbackPeriod === 60 ? 0 : fallbackPeriod,
    carePacked,
    plan.warrantyYears === 3 ? 3 : 0,
    plan.allCare === false ? 0 : 1,
    subCardPacked,
    plan.selectedCardTierId || '',
    hiPlusArr,
    plan.subAutoTierCashback === false ? 2 : 1,
    packMoney(plan.subManualTierCashback),
    packMoney(plan.subExtraCashback),
    warrantyStr,
    hidePreedMask,
    payoutMethodCode,
    countPreedFlag,
    lotteBilling5pFlag,
    packMoney(plan.subInstantDiscount),
    packMoney(plan.subPrepayAmount),
    prepayCardPacked,
  ]);
}

function unpackPlanTuple(tuple: any[], prefix: string): GeneralPlanData {
  const arr = Array.isArray(tuple) ? tuple : [];
  const rawGen = Array.isArray(arr[0]) ? arr[0] : [];
  const rawSub = Array.isArray(arr[1]) ? arr[1] : [];

  const generalItems =
    rawGen.length > 0
      ? rawGen.map((g: any[], idx: number) => {
          const onlineLowestPrice = unpackMoney(g?.[4]);
          const imageUrl = sanitizeHttpsProductImageUrl(
            typeof g?.[5] === 'string' ? g[5] : ''
          );
          const keySpecs = sanitizeProductSpecList(
            typeof g?.[6] === 'string' && g[6] ? g[6].split('|') : []
          );
          const visualKind = unpackVisualKind(g?.[7]);
          return {
            id: `${prefix}-g-${idx + 1}`,
            category: unpackCat(g?.[0]),
            modelName: String(g?.[1] || ''),
            quantity: g?.[2] ? Math.max(1, Number(g[2]) || 1) : 1,
            unitPrice: unpackMoney(g?.[3]),
            ...(onlineLowestPrice > 0 ? { onlineLowestPrice } : {}),
            ...(imageUrl ? { imageUrl } : {}),
            ...(keySpecs.length > 0 ? { keySpecs } : {}),
            ...(visualKind ? { visualKind } : {}),
          };
        })
      : [
          {
            id: `${prefix}-g-1`,
            category: '',
            modelName: '',
            quantity: 1,
            unitPrice: 0,
          },
        ];

  const subPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(arr[11], 60);
  const careService =
    typeof arr[12] === 'number' && SUB_CARE_OPTIONS[arr[12]]
      ? SUB_CARE_OPTIONS[arr[12]]
      : typeof arr[12] === 'string' && arr[12]
      ? arr[12]
      : SUB_CARE_OPTIONS[0];
  const resolvedPlanWarranty =
    typeof arr[21] === 'string' && arr[21] ? arr[21] : DEFAULT_WARRANTY;

  const items =
    rawSub.length > 0
      ? rawSub.map((s: any[], idx: number) => {
          const period: SubscriptionPeriod = normalizeSubscriptionPeriod(
            s?.[3],
            60
          );
          const contractAmount = s?.[4] ? unpackMoney(s[4]) : undefined;
          const rawMonthlyFee = unpackMoney(s?.[2]);
          const monthlyFee =
            rawMonthlyFee > 0
              ? rawMonthlyFee
              : contractAmount && contractAmount > 0 && period > 0
              ? Math.round(contractAmount / period)
              : 0;
          const itemCare =
            typeof s?.[5] === 'number' && s[5] >= 1 && SUB_CARE_OPTIONS[s[5] - 1]
              ? SUB_CARE_OPTIONS[s[5] - 1]
              : typeof s?.[5] === 'string' && s[5]
              ? s[5]
              : careService;
          const itemWarranty =
            typeof s?.[6] === 'string' && s[6] ? s[6] : resolvedPlanWarranty;
          const onlineLowestPrice = unpackMoney(s?.[7]);
          const imageUrl = sanitizeHttpsProductImageUrl(
            typeof s?.[8] === 'string' ? s[8] : ''
          );
          const keySpecs = sanitizeProductSpecList(
            typeof s?.[9] === 'string' && s[9] ? s[9].split('|') : []
          );
          const visualKind = unpackVisualKind(s?.[10]);
          return {
            id: `${prefix}-s-${idx + 1}`,
            category: unpackCat(s?.[0]),
            modelName: String(s?.[1] || ''),
            monthlyFee,
            period,
            careService: itemCare,
            warrantyType: itemWarranty,
            ...(contractAmount ? { contractAmount } : {}),
            ...(onlineLowestPrice > 0 ? { onlineLowestPrice } : {}),
            ...(imageUrl ? { imageUrl } : {}),
            ...(keySpecs.length > 0 ? { keySpecs } : {}),
            ...(visualKind ? { visualKind } : {}),
          };
        })
      : [
          {
            id: `${prefix}-s-1`,
            category: '',
            modelName: '',
            monthlyFee: 0,
            period: subPeriod,
            careService,
            warrantyType: resolvedPlanWarranty,
          },
        ];

  const cardType: GeneralCardType =
    typeof arr[2] === 'number' && GENERAL_CARD_OPTIONS[arr[2]]
      ? GENERAL_CARD_OPTIONS[arr[2]]
      : '미정';

  const rawExt = Array.isArray(arr[9]) ? arr[9] : [];
  const extraBenefits: GeneralExtraBenefitItem[] = rawExt.map(
    (e: any[], idx: number) => ({
      id: `${prefix}-e-${idx + 1}`,
      type: e?.[0] === 1 ? 'etc' : 'discount',
      description: String(e?.[1] || ''),
      amount: unpackMoney(e?.[2]),
    })
  );

  const rawHp = Array.isArray(arr[10]) ? arr[10] : [0, 0, 0, 0];

  const rawSelectedCardId =
    typeof arr[15] === 'number' && SUB_CARD_IDS[arr[15]]
      ? SUB_CARD_IDS[arr[15]]
      : typeof arr[15] === 'string' && arr[15]
      ? arr[15]
      : 'none';
  const selectedCardId: AffiliateCardId =
    normalizeAffiliateCardId(rawSelectedCardId);

  const rawPrepayCard =
    typeof arr[28] === 'number' && SUB_PREPAY_CARD_IDS[arr[28]]
      ? SUB_PREPAY_CARD_IDS[arr[28]]
      : typeof arr[28] === 'string' && arr[28]
      ? arr[28]
      : 'none';
  const subPrepayCardType: SubPrepayCardType =
    normalizeSubPrepayCardType(rawPrepayCard);

  const rawHiPlus = Array.isArray(arr[17]) ? arr[17] : [0, 0, 0];
  const hidePreedMask = Number(arr[22]) || 0;
  const hiPlusPayoutMethod: HiPlusPayoutMethod = 'card_bank';
  const countPreedTowardCardSpend = arr[24] === 0 ? false : true;

  return {
    generalItems,
    generalCardType: cardType,
    instantDiscount: unpackMoney(arr[3]),
    earnedPoints: unpackMoney(arr[4]),
    pointUsed: unpackMoney(arr[5]),
    autoTierCashback: arr[6] === 0 || arr[6] === 2 ? false : true,
    manualTierCashback: unpackMoney(arr[7]),
    extraCashback: unpackMoney(arr[8]),
    extraBenefits,
    generalHiPreedCounts: {
      hf75: Number(rawHp[0]) || 0,
      hf150: Number(rawHp[1]) || 0,
      hf225: Number(rawHp[2]) || 0,
      hf300: Number(rawHp[3]) || 0,
    },
    hideHiPreed: Boolean(hidePreedMask & 1),
    items,
    subscriptionPeriod: subPeriod,
    careService,
    warrantyType:
      typeof arr[21] === 'string' && arr[21] ? arr[21] : DEFAULT_WARRANTY,
    warrantyYears: arr[13] === 3 ? 3 : 5,
    allCare: Boolean(arr[14]),
    selectedCardId,
    selectedCardTierId: normalizeSelectedCardTierId(selectedCardId, String(arr[16] || '')),
    hiPlusCounts: {
      hi72: Number(rawHiPlus[0]) || 0,
      hi90: Number(rawHiPlus[1]) || 0,
      hi108: Number(rawHiPlus[2]) || 0,
    },
    ...(hidePreedMask & 4 ? { hiPlusSupportPeriod: 36 as SubscriptionPeriod } : {}),
    hideSubPreed: Boolean(hidePreedMask & 2),
    hiPlusPayoutMethod,
    countPreedTowardCardSpend,
    subAutoTierCashback: arr[18] === 0 || arr[18] === 2 ? false : true,
    subManualTierCashback: unpackMoney(arr[19]),
    subExtraCashback: unpackMoney(arr[20]),
    subInstantDiscount: unpackMoney(arr[26]),
    subLotteBilling5p:
      selectedCardId === 'lotte_members' ? false : Boolean(arr[25]),
    subPrepayAmount: unpackMoney(arr[27]),
    subPrepayCardType,
    showOnlinePriceComparison: Boolean(hidePreedMask & 8),
    showSubOnlinePriceComparison: Boolean(hidePreedMask & 16),
  };
}

function isPlanEffectivelyEmpty(plan: GeneralPlanData, mode?: QuoteMode): boolean {
  return !hasPlanMeaningfulContentForMode(plan, mode) && !hasPlanMeaningfulContent(plan);
}

export function packCompactQuoteV2(payload: SharedQuotePayload): any[] {
  const st = enrichProposalStateProductCatalog(payload.state);
  const primaryMode: QuoteMode = st.quoteMode || 'general';
  const rawPlans = resolveModePlansFromState(st, primaryMode);
  const validIndexed = rawPlans
    .slice(0, MAX_QUOTE_PLANS)
    .map((p, idx) => ({
      p,
      origNum: idx + 1,
      empty: isPlanEffectivelyEmpty(p, primaryMode),
    }))
    .filter((entry, idx) => idx === 0 || !entry.empty);

  const rawActiveOrig = Math.max(
    1,
    Math.floor(Number(st.activeGeneralPlan) || 1)
  );
  const matchedActiveIdx = validIndexed.findIndex(
    (entry) => entry.origNum === rawActiveOrig
  );
  const packedActivePlan = matchedActiveIdx >= 0 ? matchedActiveIdx + 1 : 1;

  const packedTuples = validIndexed.map((entry) => packPlanTuple(entry.p));
  const p1Tuple = packedTuples[0];
  const p2Tuple = packedTuples.length >= 2 ? packedTuples[1] : 0;
  const extraPlanTuples =
    packedTuples.length >= 3 ? packedTuples.slice(2) : 0;

  const c = payload.consultant;
  const shouldHideMap = Boolean(c.hideStoreMap || isFriendRestrictedMode());
  const effectiveStore =
    (c.storeName || '').trim() ||
    (isFriendRestrictedMode() ? FRIEND_NEUTRAL_STORE_NAME : DEFAULT_STORE_NAME);
  const profTuple = trimTrailingZeros([
    c.name || '',
    c.phone || '',
    normalizeConsultantRoleTitle(c.roleTitle) === DEFAULT_ROLE_TITLE ? '' : normalizeConsultantRoleTitle(c.roleTitle),
    effectiveStore === DEFAULT_STORE_NAME ? '' : effectiveStore,
    c.greeting === DEFAULT_GREETING ? '' : c.greeting || '',
    shouldHideMap ? 1 : 0,
  ]);

  const dateCompact = (payload.createdAt || '').replace(/-/g, '');
  const modeIdx = Math.max(0, QUOTE_MODES.indexOf(primaryMode));
  const activeCompare = getActiveCompareModes(st);
  const compareMask =
    activeCompare.length >= 2
      ? (activeCompare.includes('general') ? 1 : 0) |
        (activeCompare.includes('subscription') ? 2 : 0) |
        (activeCompare.includes('hybrid') ? 4 : 0)
      : 0;

  const genModePlans =
    compareMask > 0 && activeCompare.includes('general')
      ? primaryMode === 'general'
        ? validIndexed.map((e) => e.p)
        : resolveShareableModePlansFromState(st, 'general').slice(0, MAX_QUOTE_PLANS)
      : [];
  const subModePlans =
    compareMask > 0 && activeCompare.includes('subscription')
      ? primaryMode === 'subscription'
        ? validIndexed.map((e) => e.p)
        : resolveShareableModePlansFromState(st, 'subscription').slice(0, MAX_QUOTE_PLANS)
      : [];
  const hybModePlans =
    compareMask > 0 && activeCompare.includes('hybrid')
      ? primaryMode === 'hybrid'
        ? validIndexed.map((e) => e.p)
        : resolveShareableModePlansFromState(st, 'hybrid').slice(0, MAX_QUOTE_PLANS)
      : [];

  const modeConfigsTuple =
    compareMask > 0
      ? [
          genModePlans.length > 0 ? packPlanTuple(genModePlans[0]) : 0,
          subModePlans.length > 0 ? packPlanTuple(subModePlans[0]) : 0,
          hybModePlans.length > 0 ? packPlanTuple(hybModePlans[0]) : 0,
        ]
      : 0;

  const rawModeExtra =
    compareMask > 0
      ? trimTrailingZeros([
          primaryMode !== 'general' && genModePlans.length >= 2
            ? genModePlans.slice(1).map((p) => packPlanTuple(p))
            : 0,
          primaryMode !== 'subscription' && subModePlans.length >= 2
            ? subModePlans.slice(1).map((p) => packPlanTuple(p))
            : 0,
          primaryMode !== 'hybrid' && hybModePlans.length >= 2
            ? hybModePlans.slice(1).map((p) => packPlanTuple(p))
            : 0,
        ])
      : [];
  const modeExtraPlansTuple = rawModeExtra.length > 0 ? rawModeExtra : 0;

  const hasMultiplePackedPlans = p2Tuple !== 0 || Array.isArray(extraPlanTuples);
  const effectiveActiveSlot = hasMultiplePackedPlans
    ? 1
    : packedActivePlan >= 3 && Array.isArray(extraPlanTuples)
    ? packedActivePlan
    : packedActivePlan === 2 && p2Tuple !== 0
    ? 2
    : 1;

  return trimTrailingZeros([
    2,
    dateCompact,
    payload.customerName || '',
    profTuple,
    modeIdx,
    effectiveActiveSlot,
    p1Tuple,
    p2Tuple,
    compareMask,
    modeConfigsTuple,
    extraPlanTuples,
    payload.lockModification ? 1 : 0,
    modeExtraPlansTuple,
  ]);
}

export function unpackCompactQuoteV2(arr: any[]): SharedQuotePayload | null {
  if (!Array.isArray(arr) || arr[0] !== 2) return null;
  const rawDate = String(arr[1] || '');
  const createdAt =
    rawDate.length === 8
      ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
      : rawDate || new Date().toISOString().slice(0, 10);
  const customerName = arr[2] ? String(arr[2]) : undefined;
  const prof = Array.isArray(arr[3]) ? arr[3] : [];
  const consultant: ConsultantProfile = {
    name: String(prof[0] || '전문 상담사'),
    phone: String(prof[1] || ''),
    roleTitle: normalizeConsultantRoleTitle(prof[2]),
    storeName: String(prof[3] || DEFAULT_STORE_NAME),
    greeting: String(prof[4] || DEFAULT_GREETING),
    ...(prof[5] ? { hideStoreMap: true } : {}),
  };

  const quoteMode: QuoteMode = QUOTE_MODES[Number(arr[4]) || 0] || 'general';
  const hasPlan2 = Array.isArray(arr[7]);

  const plan1 = unpackPlanTuple(arr[6], 'p1');
  const plan2 = hasPlan2
    ? unpackPlanTuple(arr[7], 'p2')
    : unpackPlanTuple([], 'p2');

  const rawExtra = Array.isArray(arr[10])
    ? arr[10].filter(Array.isArray).slice(0, MAX_QUOTE_PLANS - 2)
    : [];
  const extraPlans = rawExtra.map((tuple: any[], idx: number) =>
    extractGeneralPlanData(unpackPlanTuple(tuple, `p${idx + 3}`))
  );

  const generalPlans: GeneralPlanData[] =
    extraPlans.length > 0
      ? [
          extractGeneralPlanData(plan1),
          extractGeneralPlanData(plan2),
          ...extraPlans,
        ]
      : hasPlan2
      ? [extractGeneralPlanData(plan1), extractGeneralPlanData(plan2)]
      : [extractGeneralPlanData(plan1)];

  const compareMask = Number(arr[8]) || 0;
  const rawActiveNum = Math.floor(Number(arr[5]) || 1);
  const activeGeneralPlan =
    generalPlans.length >= 2
      ? 1
      : rawActiveNum >= 1 && rawActiveNum <= generalPlans.length
      ? rawActiveNum
      : 1;
  const activeFields = generalPlans[activeGeneralPlan - 1] || generalPlans[0];

  const compareModes: QuoteMode[] = [];
  if (compareMask & 1) compareModes.push('general');
  if (compareMask & 2) compareModes.push('subscription');
  if (compareMask & 4) compareModes.push('hybrid');

  const rawMc = Array.isArray(arr[9]) ? arr[9] : null;
  const rawModeExtra = Array.isArray(arr[12]) ? arr[12] : null;

  const unpackModeExtraList = (slotIdx: number, prefix: string): GeneralPlanData[] => {
    const slot = rawModeExtra && Array.isArray(rawModeExtra[slotIdx]) ? rawModeExtra[slotIdx] : [];
    return slot
      .filter(Array.isArray)
      .slice(0, MAX_QUOTE_PLANS - 1)
      .map((tuple: any[], idx: number) =>
        extractGeneralPlanData(unpackPlanTuple(tuple, `${prefix}-p${idx + 2}`))
      );
  };

  const modeConfigs = rawMc
    ? {
        ...(Array.isArray(rawMc[0])
          ? { general: unpackPlanTuple(rawMc[0], 'mc-gen') }
          : quoteMode === 'general'
          ? { general: generalPlans[0] }
          : {}),
        ...(Array.isArray(rawMc[1])
          ? { subscription: unpackPlanTuple(rawMc[1], 'mc-sub') }
          : quoteMode === 'subscription'
          ? { subscription: generalPlans[0] }
          : {}),
        ...(Array.isArray(rawMc[2])
          ? { hybrid: unpackPlanTuple(rawMc[2], 'mc-hyb') }
          : quoteMode === 'hybrid'
          ? { hybrid: generalPlans[0] }
          : {}),
      }
    : undefined;

  const buildUnpackedModePlans = (
    m: QuoteMode,
    slotIdx: number,
    prefix: string
  ): GeneralPlanData[] | undefined => {
    const extras = unpackModeExtraList(slotIdx, prefix);
    if (m === quoteMode) {
      if (generalPlans.length >= 2 || extras.length === 0) {
        return generalPlans;
      }
      return [generalPlans[0], ...extras].slice(0, MAX_QUOTE_PLANS);
    }
    const first = modeConfigs?.[m]
      ? extractGeneralPlanData(modeConfigs[m]!)
      : null;
    if (!first) return undefined;
    return [first, ...extras].slice(0, MAX_QUOTE_PLANS);
  };

  const genPlansUnpacked = buildUnpackedModePlans('general', 0, 'mp-gen');
  const subPlansUnpacked = buildUnpackedModePlans('subscription', 1, 'mp-sub');
  const hybPlansUnpacked = buildUnpackedModePlans('hybrid', 2, 'mp-hyb');

  const modePlans =
    compareModes.length >= 2 || rawMc || rawModeExtra
      ? {
          ...(genPlansUnpacked ? { general: genPlansUnpacked } : {}),
          ...(subPlansUnpacked ? { subscription: subPlansUnpacked } : {}),
          ...(hybPlansUnpacked ? { hybrid: hybPlansUnpacked } : {}),
        }
      : {
          [quoteMode]: generalPlans,
        };

  const effectivePrimaryPlans = modePlans[quoteMode] || generalPlans;

  const baseState: ProposalState = {
    quoteMode,
    ...(compareModes.length >= 2 ? { compareModes } : {}),
    ...(modeConfigs ? { modeConfigs } : {}),
    modePlans,
    activeGeneralPlan,
    generalPlans: effectivePrimaryPlans,
    generalPlan1: effectivePrimaryPlans[0],
    generalPlan2: effectivePrimaryPlans[1] ?? extractGeneralPlanData(plan2),
    ...extractGeneralPlanData(activeFields),
  };

  const state: ProposalState =
    compareModes.length >= 2 && !compareModes.includes(baseState.quoteMode)
      ? switchQuoteModeInState(baseState, compareModes[0])
      : baseState;

  const lockModification = Boolean(arr[11]);

  return {
    v: 1,
    createdAt,
    ...(customerName ? { customerName } : {}),
    consultant,
    state,
    ...(lockModification ? { lockModification: true } : {}),
  };
}

export function extractShareParamsFromLocation(
  searchStr?: string,
  hashStr?: string,
  pathnameStr?: string
): { shortCode?: string; token?: string } {
  try {
    const p =
      typeof pathnameStr === 'string'
        ? pathnameStr
        : typeof window !== 'undefined'
        ? window.location.pathname
        : '';
    const pathMatch = p.match(/\/q\/([A-Za-z0-9_-]{4,16})\/?$/);
    if (pathMatch && pathMatch[1]) {
      return { shortCode: pathMatch[1] };
    }
  } catch {
    // ignore
  }

  try {
    const s =
      typeof searchStr === 'string'
        ? searchStr
        : typeof window !== 'undefined'
        ? window.location.search
        : '';
    if (s) {
      const params = new URLSearchParams(s);
      const qCode = params.get('q');
      if (qCode && qCode.trim()) {
        return { shortCode: qCode.trim() };
      }
      const sToken = params.get('s');
      if (sToken && sToken.trim()) {
        return { token: sToken.trim() };
      }
      const qShare = params.get('share');
      if (qShare && qShare.trim()) {
        return { token: qShare.trim() };
      }
    }
  } catch {
    // ignore
  }

  try {
    const h =
      typeof hashStr === 'string'
        ? hashStr
        : typeof window !== 'undefined'
        ? window.location.hash
        : '';
    const clean = h.replace(/^#/, '').trim();
    if (clean.startsWith('s=')) {
      const token = decodeURIComponent(clean.slice(2)).trim();
      if (token) return { token };
    }
    if (clean.startsWith('share=')) {
      const token = decodeURIComponent(clean.slice('share='.length)).trim();
      if (token) return { token };
    }
  } catch {
    // ignore
  }

  return {};
}

export function extractRawShareTokenFromUrl(
  searchStr?: string,
  hashStr?: string
): string | null {
  const extracted = extractShareParamsFromLocation(searchStr, hashStr);
  return extracted.token || extracted.shortCode || null;
}

function hasVerifiedStaffFootprint(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    if (localStorage.getItem(CUSTOMER_DEVICE_VIEWER_ONLY_KEY) === '1') {
      return false;
    }
    if (localStorage.getItem(FRIEND_DEVICE_REVOKED_KEY) === '1') {
      return false;
    }
    if (isFriendRestrictedMode()) {
      return true;
    }
    if (
      localStorage.getItem(STAFF_VERIFIED_V2_KEY) === '1' ||
      localStorage.getItem(STAFF_TRUSTED_DEVICE_KEY) === '1'
    ) {
      localStorage.setItem(STAFF_VERIFIED_V2_KEY, '1');
      return true;
    }
    if (
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(PENDING_INVITE_PROMPT_KEY) === '1'
    ) {
      return false;
    }
    const host =
      typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    const isAiStudioPreview =
      host.startsWith('ais-dev-') ||
      host.startsWith('ais-pre-') ||
      host === 'localhost' ||
      host === '127.0.0.1';
    if (
      isAiStudioPreview ||
      localStorage.getItem('gookji_crm_customers_cache_v3') ||
      localStorage.getItem('himart_crm_model_incentives_v1') ||
      localStorage.getItem('himart_crm_model_incentive_sheets_v1') ||
      localStorage.getItem('himart_gj_consultant_profile_v1') ||
      localStorage.getItem('himart_gj_my_name') ||
      localStorage.getItem('himart_gj_schedules_v5') ||
      localStorage.getItem('gemini_api_key')
    ) {
      localStorage.setItem(STAFF_VERIFIED_V2_KEY, '1');
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export function resolveBootEntryMode(): BootEntryMode {
  if (typeof window === 'undefined') return 'staff-app';

  const { token, shortCode } = extractShareParamsFromLocation();
  const hasShareInUrl = Boolean(token || shortCode);
  const isVerifiedStaff = hasVerifiedStaffFootprint();

  if (hasShareInUrl) {
    try {
      sessionStorage.setItem(CUSTOMER_TAB_LOCK_KEY, '1');
      if (!isVerifiedStaff) {
        localStorage.setItem(CUSTOMER_DEVICE_VIEWER_ONLY_KEY, '1');
      }
    } catch {
      // ignore
    }
    return 'customer-quote';
  }

  try {
    if (sessionStorage.getItem(CUSTOMER_TAB_LOCK_KEY) === '1') {
      return loadCachedCustomerQuotePayload() ? 'customer-quote' : 'public-gate';
    }
    if (!isVerifiedStaff) {
      return 'public-gate';
    }
  } catch {
    return 'public-gate';
  }

  return 'staff-app';
}

export function detectCustomerSandboxMode(): boolean {
  return resolveBootEntryMode() !== 'staff-app';
}

export function unlockStaffDeviceWithPin(pin: string): boolean {
  const input = (pin || '').trim();
  if (!input) return false;
  const effectivePin = getEffectiveStaffPin();
  const matchesEffective =
    effectivePin !== UNCONFIGURED_PIN_SENTINEL && input === effectivePin;
  const matchesAdmin =
    ADMIN_PIN_CODE !== UNCONFIGURED_PIN_SENTINEL && input === ADMIN_PIN_CODE;
  if (!matchesEffective && !matchesAdmin) return false;
  try {
    localStorage.removeItem(FRIEND_DEVICE_REVOKED_KEY);
    localStorage.removeItem(FRIEND_SESSION_STORAGE_KEY);
    localStorage.setItem(STAFF_VERIFIED_V2_KEY, '1');
    persistVerifiedOwnerStaffPin(input);
    localStorage.setItem(STAFF_TRUSTED_DEVICE_KEY, '1');
    localStorage.removeItem(CUSTOMER_DEVICE_VIEWER_ONLY_KEY);
    sessionStorage.removeItem(CUSTOMER_TAB_LOCK_KEY);
    sessionStorage.removeItem(PENDING_INVITE_PROMPT_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(FRIEND_ROLE_CHANGED_EVENT));
    }
  } catch {
    // ignore
  }
  return true;
}

export function cacheCustomerQuotePayload(payload: SharedQuotePayload): void {
  const serialized = JSON.stringify(payload);
  try {
    sessionStorage.setItem(LAST_CUSTOMER_QUOTE_CACHE_KEY, serialized);
  } catch {
    // ignore
  }
  try {
    localStorage.setItem(LAST_CUSTOMER_QUOTE_CACHE_KEY, serialized);
  } catch {
    // ignore
  }
}

export function loadCachedCustomerQuotePayload(): SharedQuotePayload | null {
  try {
    const raw =
      (typeof sessionStorage !== 'undefined' &&
        sessionStorage.getItem(LAST_CUSTOMER_QUOTE_CACHE_KEY)) ||
      (typeof localStorage !== 'undefined' &&
        localStorage.getItem(LAST_CUSTOMER_QUOTE_CACHE_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SharedQuotePayload;
    if (parsed && typeof parsed === 'object' && parsed.state) {
      if (parsed.consultant) {
        parsed.consultant.roleTitle = normalizeConsultantRoleTitle(
          parsed.consultant.roleTitle
        );
      }
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function encodeCompactQuoteToken(
  payload: SharedQuotePayload
): Promise<string> {
  const compactTuple = packCompactQuoteV2(payload);
  const jsonStr = JSON.stringify(compactTuple);
  const rawBytes = new TextEncoder().encode(jsonStr);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const compressedBuf = await new Response(cs.readable).arrayBuffer();
      return '2d_' + bytesToBase64Url(new Uint8Array(compressedBuf));
    } catch {
      try {
        const csRaw = new CompressionStream('deflate-raw');
        const writer = csRaw.writable.getWriter();
        writer.write(rawBytes);
        writer.close();
        const compressedBuf = await new Response(csRaw.readable).arrayBuffer();
        return '2_' + bytesToBase64Url(new Uint8Array(compressedBuf));
      } catch {
        return '2u_' + bytesToBase64Url(rawBytes);
      }
    }
  }
  return '2u_' + bytesToBase64Url(rawBytes);
}

function resolveEffectiveViewerBaseUrl(): {
  baseUrl: string;
  usingCustomDomain: boolean;
} {
  const custom = loadCustomViewerBaseUrl();
  if (custom && /^https?:\/\//i.test(custom)) {
    const normalized = custom.endsWith('/') ? custom : `${custom}/`;
    return { baseUrl: normalized, usingCustomDomain: true };
  }
  const fallback =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname.replace(/\/index\.html$/, '/')}`
      : '';
  return { baseUrl: fallback, usingCustomDomain: false };
}

export async function encodeSharedQuoteUrl(
  payload: SharedQuotePayload
): Promise<string> {
  const token = await encodeCompactQuoteToken(payload);
  const { baseUrl } = resolveEffectiveViewerBaseUrl();
  return `${baseUrl}?s=${token}`;
}

function shortenUrlViaJsonp(targetUrl: string): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return Promise.resolve(null);
  }
  const providers = ['https://is.gd/create.php', 'https://v.gd/create.php'];
  const tryProvider = (base: string): Promise<string | null> =>
    new Promise((resolve) => {
      const cbName = `__hmShortCb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const script = document.createElement('script');
      let settled = false;
      const cleanup = () => {
        try {
          delete (window as any)[cbName];
        } catch {
          (window as any)[cbName] = undefined;
        }
        if (script.parentNode) script.parentNode.removeChild(script);
      };
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup();
          resolve(null);
        }
      }, 2500);
      (window as any)[cbName] = (data: any) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        if (data && typeof data.shorturl === 'string' && data.shorturl.startsWith('http')) {
          resolve(data.shorturl);
        } else {
          resolve(null);
        }
      };
      script.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();
        resolve(null);
      };
      script.src = `${base}?format=json&callback=${cbName}&url=${encodeURIComponent(targetUrl)}`;
      document.body.appendChild(script);
    });

  return tryProvider(providers[0]).then((first) =>
    first ? first : tryProvider(providers[1])
  );
}

export async function createShortenedQuoteLinks(
  payload: SharedQuotePayload
): Promise<EncodedQuoteLinks> {
  const token = await encodeCompactQuoteToken(payload);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const { baseUrl, usingCustomDomain } = resolveEffectiveViewerBaseUrl();
  const compactUrl = `${baseUrl}?s=${token}`;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      shortUrl: compactUrl,
      compactUrl,
      isShortened: false,
      mode: 'compact',
      token,
    };
  }

  const isLocal =
    !usingCustomDomain &&
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(window.location.hostname);

  if (typeof fetch !== 'undefined' && origin) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2200);
      const res = await fetch('/api/share-quote/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          fullUrl: compactUrl,
          externalOnly: usingCustomDomain,
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data && data.externalShortUrl && typeof data.externalShortUrl === 'string') {
          return {
            compactUrl,
            shortUrl: data.externalShortUrl,
            mode: 'external',
            token,
          };
        }
        if (!usingCustomDomain && data && data.code) {
          const shortUrl = `${origin}/q/${data.code}`;
          return {
            compactUrl,
            shortUrl,
            mode: 'server',
            token,
          };
        }
      }
    } catch {
      // ignore
    }
  }

  if (!isLocal && /^https?:\/\//i.test(compactUrl)) {
    if (typeof fetch !== 'undefined') {
      const endpoints = [
        `https://is.gd/create.php?format=json&url=${encodeURIComponent(compactUrl)}`,
        `https://v.gd/create.php?format=json&url=${encodeURIComponent(compactUrl)}`,
      ];
      for (const ep of endpoints) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 2400);
          const res = await fetch(ep, { signal: ctrl.signal });
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            if (data && typeof data.shorturl === 'string' && data.shorturl.startsWith('http')) {
              return {
                compactUrl,
                shortUrl: data.shorturl.replace(/^http:\/\//i, 'https://'),
                mode: 'external',
                token,
              };
            }
          }
        } catch {
          // ignore
        }
      }
    }

    const jsonpShort = await shortenUrlViaJsonp(compactUrl);
    if (jsonpShort) {
      return {
        compactUrl,
        shortUrl: jsonpShort.replace(/^http:\/\//i, 'https://'),
        mode: 'external',
        token,
      };
    }

    if (typeof fetch !== 'undefined') {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 2400);
        const tinyRes = await fetch(
          `https://tinyurl.com/api-create.php?url=${encodeURIComponent(compactUrl)}`,
          { signal: ctrl.signal }
        );
        clearTimeout(timer);
        if (tinyRes.ok) {
          const tinyUrl = (await tinyRes.text()).trim();
          if (/^https?:\/\//i.test(tinyUrl)) {
            return {
              compactUrl,
              shortUrl: tinyUrl.replace(/^http:\/\//i, 'https://'),
              mode: 'external',
              token,
            };
          }
        }
      } catch {
        // ignore
      }
    }
  }

  return {
    compactUrl,
    shortUrl: compactUrl,
    mode: 'compact',
    token,
  };
}

export async function decodeSharedQuoteToken(
  token: string
): Promise<SharedQuotePayload | null> {
  try {
    const cleanToken = (token || '').trim();
    if (!cleanToken) return null;

    if (
      cleanToken.startsWith('2d_') ||
      cleanToken.startsWith('2_') ||
      cleanToken.startsWith('2u_')
    ) {
      let jsonBytes: Uint8Array;
      if (cleanToken.startsWith('2d_')) {
        if (typeof DecompressionStream === 'undefined') return null;
        const compressed = base64UrlToBytes(cleanToken.slice(3));
        const ds = new DecompressionStream('deflate');
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        jsonBytes = new Uint8Array(buf);
      } else if (cleanToken.startsWith('2_')) {
        if (typeof DecompressionStream === 'undefined') return null;
        const compressed = base64UrlToBytes(cleanToken.slice(2));
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        jsonBytes = new Uint8Array(buf);
      } else {
        jsonBytes = base64UrlToBytes(cleanToken.slice(3));
      }
      const arr = JSON.parse(new TextDecoder().decode(jsonBytes));
      const unpacked = unpackCompactQuoteV2(arr);
      if (unpacked) {
        cacheCustomerQuotePayload(unpacked);
        return unpacked;
      }
      return null;
    }

    let jsonBytes: Uint8Array;
    if (cleanToken.startsWith('z1.')) {
      if (typeof DecompressionStream === 'undefined') {
        return null;
      }
      const compressed = base64UrlToBytes(cleanToken.slice(3));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(compressed);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      jsonBytes = new Uint8Array(buf);
    } else if (cleanToken.startsWith('u1.')) {
      jsonBytes = base64UrlToBytes(cleanToken.slice(3));
    } else {
      jsonBytes = base64UrlToBytes(cleanToken);
    }

    const jsonText = new TextDecoder().decode(jsonBytes);
    const parsed = JSON.parse(jsonText) as SharedQuotePayload;
    if (!parsed || typeof parsed === 'object' === false || !parsed.state) {
      return null;
    }
    if (parsed.consultant) {
      parsed.consultant.roleTitle = normalizeConsultantRoleTitle(
        parsed.consultant.roleTitle
      );
    }
    cacheCustomerQuotePayload(parsed);
    return parsed;
  } catch (err) {
    console.error('Failed to decode shared quote token:', err);
    return null;
  }
}

export async function decodeSharedQuoteFromHash(
  hashOrSearchStr?: string
): Promise<SharedQuotePayload | null> {
  if (typeof hashOrSearchStr === 'string' && hashOrSearchStr.trim()) {
    const trimmed = hashOrSearchStr.trim();
    const extracted = trimmed.startsWith('?')
      ? extractShareParamsFromLocation(trimmed, '', '')
      : trimmed.startsWith('#')
      ? extractShareParamsFromLocation('', trimmed, '')
      : trimmed.startsWith('/q/')
      ? extractShareParamsFromLocation('', '', trimmed)
      : { token: trimmed };

    if (extracted.shortCode && typeof fetch !== 'undefined') {
      try {
        const res = await fetch(`/api/share-quote/${encodeURIComponent(extracted.shortCode)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.token) {
            return decodeSharedQuoteToken(data.token);
          }
        }
      } catch {
        // ignore
      }
    }
    if (extracted.token) {
      return decodeSharedQuoteToken(extracted.token);
    }
  }

  const loc = extractShareParamsFromLocation();
  if (loc.shortCode && typeof fetch !== 'undefined') {
    try {
      const res = await fetch(`/api/share-quote/${encodeURIComponent(loc.shortCode)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.token) {
          const decoded = await decodeSharedQuoteToken(data.token);
          if (decoded) return decoded;
        }
      }
    } catch {
      // ignore
    }
  }

  if (loc.token) {
    const decoded = await decodeSharedQuoteToken(loc.token);
    if (decoded) return decoded;
  }

  return loadCachedCustomerQuotePayload();
}
