export type QuoteMode = 'general' | 'subscription' | 'hybrid';
export type AppStep = 'home' | 'input' | 'proposal' | 'pop-printer' | 'crm' | 'himobile' | 'insurance' | 'care-table' | 'lotte-plan' | 'allcare-guide' | 'marketing-db';
export type SubscriptionPeriod = 36 | 48 | 60;

export function normalizeSubscriptionPeriod(
  raw: unknown,
  fallback: SubscriptionPeriod = 60
): SubscriptionPeriod {
  const num = Number(raw);
  if (num === 36 || num === 60) return num;
  return fallback === 36 || fallback === 60 ? fallback : 60;
}

// ==================== 일반구매(일시불) 타입 ====================
export type ProductVisualKind =
  | 'refrigerator'
  | 'kimchi_fridge'
  | 'washer_dryer'
  | 'tv'
  | 'aircon'
  | 'system_aircon'
  | 'dishwasher'
  | 'styler'
  | 'vacuum'
  | 'robot_vacuum'
  | 'air_purifier'
  | 'water_purifier'
  | 'cooker'
  | 'massage_chair'
  | 'laptop'
  | 'generic';

export const PRODUCT_VISUAL_KINDS: readonly ProductVisualKind[] = [
  'refrigerator',
  'kimchi_fridge',
  'washer_dryer',
  'tv',
  'aircon',
  'system_aircon',
  'dishwasher',
  'styler',
  'vacuum',
  'robot_vacuum',
  'air_purifier',
  'water_purifier',
  'cooker',
  'massage_chair',
  'laptop',
  'generic',
] as const;

export function normalizeProductVisualKind(raw?: unknown): ProductVisualKind | undefined {
  const s = String(raw || '').trim() as ProductVisualKind;
  return (PRODUCT_VISUAL_KINDS as readonly string[]).includes(s) ? s : undefined;
}

export interface GeneralPurchaseItem {
  id: string;
  category: string;
  modelName: string;
  quantity: number;
  unitPrice: number; // 단가(행사가)
  name?: string;
  code?: string;
  qty?: number;
  price?: number;
  discount1?: number; // 기타할인1 (즉시할인 합계)
  discount2?: number; // 기타할인2 (L.Point 합계)
  cashback?: number; // 캐시백 (금액대 캐시백)
  imageUrl?: string; // 제품 대표 이미지 URL (HTTPS)
  keySpecs?: string[]; // 핵심 스펙 태그 (3~4개)
  onlineLowestPrice?: number; // 인터넷 최저가 (단품 1대 기준, 직원 보정 가능)
  visualKind?: ProductVisualKind; // 모델 마스킹 후에도 보존되는 제품 외형 아키타입
}

export type GeneralExtraBenefitType = 'discount' | 'etc';

export interface GeneralExtraBenefitItem {
  id: string;
  type: GeneralExtraBenefitType; // 'discount' = 즉시할인성 추가혜택, 'etc' = 캐시백/사은품 등 실결제 이후 추가혜택
  description: string;
  amount: number;
}

export type GeneralCardType =
  | '롯데 제휴카드'
  | '삼성 제휴카드'
  | '신한 제휴카드'
  | '우리 제휴카드'
  | '일반카드'
  | '미정';

export const GENERAL_CARD_OPTIONS: GeneralCardType[] = [
  '롯데 제휴카드',
  '삼성 제휴카드',
  '신한 제휴카드',
  '우리 제휴카드',
  '일반카드',
  '미정',
];

export const AFFILIATE_GENERAL_CARD_OPTIONS: GeneralCardType[] = [
  '롯데 제휴카드',
  '삼성 제휴카드',
  '신한 제휴카드',
  '우리 제휴카드',
];

export function isAffiliateGeneralCardType(
  card?: string | null
): card is GeneralCardType {
  return (
    card === '롯데 제휴카드' ||
    card === '삼성 제휴카드' ||
    card === '신한 제휴카드' ||
    card === '우리 제휴카드'
  );
}

export const GENERAL_CATEGORY_PRESETS = [
  '냉장고',
  '김치냉장고',
  '세탁건조기',
  'TV',
  '에어컨',
  '시스템에어컨',
  '식기세척기',
  '청소기',
];

export type GeneralHiPreedKey = 'hf75' | 'hf150' | 'hf225' | 'hf300';

export interface GeneralHiPreedCounts {
  hf75: number;
  hf150: number;
  hf225: number;
  hf300: number;
}

export interface GeneralHiPreedPlanSpec {
  id: GeneralHiPreedKey;
  name: string;
  buttonLabel: string;
  planCode: string; // '75' | '150' | '225' | '300'
  supportAmount: number; // 750,000 | 1,500,000 | 2,250,000 | 3,000,000
  monthlyInstallment35: number; // 23,473 | 46,946 | 70,419 | 93,892 (35개월 할부 매월 상쇄액)
  installmentMonths: number; // 35
  monthlyDeposit: number; // 33,000 | 66,000 | 99,000 | 132,000
  depositMonths: number; // 150 (1~150회차 정기 납입 · 별도 거치기간 없음)
  maturityRefund: number; // 4,950,000 | 9,900,000 | 14,850,000 | 19,800,000 (150회 만기 100% 환급 원금)
}

export const MAX_FREED_ACCOUNTS = 12;
export const MAX_GENERAL_HIPREED_ACCOUNTS = MAX_FREED_ACCOUNTS;
export const MAX_LIFECARE_TOTAL_ACCOUNTS = MAX_FREED_ACCOUNTS;

export const GENERAL_HIPREED_PLANS: GeneralHiPreedPlanSpec[] = [
  {
    id: 'hf75',
    name: 'Hi프리드 75',
    buttonLabel: 'Hi프리드 75',
    planCode: '75',
    supportAmount: 750000,
    monthlyInstallment35: 23473,
    installmentMonths: 35,
    monthlyDeposit: 33000,
    depositMonths: 150,
    maturityRefund: 4950000,
  },
  {
    id: 'hf150',
    name: 'Hi프리드 150',
    buttonLabel: 'Hi프리드 150',
    planCode: '150',
    supportAmount: 1500000,
    monthlyInstallment35: 46946,
    installmentMonths: 35,
    monthlyDeposit: 66000,
    depositMonths: 150,
    maturityRefund: 9900000,
  },
  {
    id: 'hf225',
    name: 'Hi프리드 225',
    buttonLabel: 'Hi프리드 225',
    planCode: '225',
    supportAmount: 2250000,
    monthlyInstallment35: 70419,
    installmentMonths: 35,
    monthlyDeposit: 99000,
    depositMonths: 150,
    maturityRefund: 14850000,
  },
  {
    id: 'hf300',
    name: 'Hi프리드 300',
    buttonLabel: 'Hi프리드 300',
    planCode: '300',
    supportAmount: 3000000,
    monthlyInstallment35: 93892,
    installmentMonths: 35,
    monthlyDeposit: 132000,
    depositMonths: 150,
    maturityRefund: 19800000,
  },
];

export function calculateGeneralHiPreedSummary(
  counts: GeneralHiPreedCounts,
  hidden = false
) {
  if (hidden) {
    return {
      totalAccounts: 0,
      totalSupport: 0,
      monthlyInstallment35: 0,
      totalMonthlyDeposit: 0,
      totalMaturityRefund: 0,
      comboParts: [] as string[],
      comboLabel: '',
      activePlans: [] as (GeneralHiPreedPlanSpec & {
        count: number;
        subSupportAmount: number;
        subMonthlyInstallment35: number;
        subMonthlyDeposit: number;
        subMaturityRefund: number;
      })[],
    };
  }
  const safeCounts = counts || { hf75: 0, hf150: 0, hf225: 0, hf300: 0 };
  const totalAccounts =
    (safeCounts.hf75 || 0) +
    (safeCounts.hf150 || 0) +
    (safeCounts.hf225 || 0) +
    (safeCounts.hf300 || 0);

  let totalSupport = 0;
  let monthlyInstallment35 = 0;
  let totalMonthlyDeposit = 0;
  let totalMaturityRefund = 0;

  const comboParts: string[] = [];
  const activePlans: (GeneralHiPreedPlanSpec & {
    count: number;
    subSupportAmount: number;
    subMonthlyInstallment35: number;
    subMonthlyDeposit: number;
    subMaturityRefund: number;
  })[] = [];

  GENERAL_HIPREED_PLANS.forEach((plan) => {
    const count = safeCounts[plan.id] || 0;
    if (count > 0) {
      const subSupportAmount = plan.supportAmount * count;
      const subMonthlyInstallment35 = plan.monthlyInstallment35 * count;
      const subMonthlyDeposit = plan.monthlyDeposit * count;
      const subMaturityRefund = plan.maturityRefund * count;

      totalSupport += subSupportAmount;
      monthlyInstallment35 += subMonthlyInstallment35;
      totalMonthlyDeposit += subMonthlyDeposit;
      totalMaturityRefund += subMaturityRefund;

      comboParts.push(`${plan.name} × ${count}건`);
      activePlans.push({
        ...plan,
        count,
        subSupportAmount,
        subMonthlyInstallment35,
        subMonthlyDeposit,
        subMaturityRefund,
      });
    }
  });

  const comboLabel = comboParts.join(' + ');

  return {
    totalAccounts,
    totalSupport,
    monthlyInstallment35,
    totalMonthlyDeposit,
    totalMaturityRefund,
    comboParts,
    comboLabel,
    activePlans,
  };
}

export function calculateTierCashbackByAmount(amount: number): number {
  if (amount >= 20000000) return 1000000;
  if (amount >= 15000000) return 750000;
  if (amount >= 12000000) return 600000;
  if (amount >= 10000000) return 500000;
  if (amount >= 7000000) return 350000;
  if (amount >= 5000000) return 250000;
  if (amount >= 3000000) return 150000;
  return 0;
}

export function calculateAutoTierCashback(
  payPrice: number,
  cardType: GeneralCardType
): number {
  if (cardType === '미정' || cardType === '일반카드') return 0;
  return calculateTierCashbackByAmount(payPrice);
}

// ==================== 구독 선납(Prepayment) 결제카드 타입 ====================
export type SubPrepayCardType =
  | 'none'
  | 'lotte_members'
  | 'lotte_class'
  | 'samsung'
  | 'shinhan'
  | 'kb'
  | 'other';

export const SUB_PREPAY_AFFILIATE_OPTIONS: {
  id: SubPrepayCardType;
  label: string;
  shortLabel: string;
  tierCashbackEligible: boolean;
}[] = [
  { id: 'lotte_members', label: '롯데 멤버스', shortLabel: '멤버스', tierCashbackEligible: true },
  { id: 'lotte_class', label: '롯데 클래스', shortLabel: '클래스', tierCashbackEligible: false },
  { id: 'samsung', label: '삼성 제휴', shortLabel: '삼성', tierCashbackEligible: true },
  { id: 'shinhan', label: '신한 제휴', shortLabel: '신한', tierCashbackEligible: true },
];

export function normalizeSubPrepayCardType(raw?: unknown): SubPrepayCardType {
  const s = String(raw || '').trim();
  if (
    s === 'lotte_members' ||
    s === 'lotte_class' ||
    s === 'samsung' ||
    s === 'shinhan' ||
    s === 'kb' ||
    s === 'other'
  ) {
    return s;
  }
  return 'none';
}

export function isPrepayAffiliatePopupCard(
  card?: SubPrepayCardType | string | null
): boolean {
  return (
    card === 'lotte_members' ||
    card === 'lotte_class' ||
    card === 'samsung' ||
    card === 'shinhan'
  );
}

export function isPrepayTierCashbackEligibleCard(
  card?: SubPrepayCardType | string | null
): boolean {
  return (
    card === 'lotte_members' ||
    card === 'samsung' ||
    card === 'shinhan' ||
    card === 'kb'
  );
}

export function getSubPrepayCardLabel(
  card?: SubPrepayCardType | string | null
): string {
  switch (card) {
    case 'lotte_members':
      return '제휴카드(멤버스)';
    case 'lotte_class':
      return '제휴카드(클래스)';
    case 'samsung':
      return '제휴카드(삼성)';
    case 'shinhan':
      return '제휴카드(신한)';
    case 'kb':
      return '국민카드';
    case 'other':
      return '그 외 카드';
    default:
      return '미선택';
  }
}

export function calculateSubPrepayMeta(
  rawPrepayAmount?: number,
  maxAllowed?: number
): {
  subPrepayAmount: number;
  subPrepayDiscount: number;
  subActualPrepayPaid: number;
} {
  const raw = Math.max(0, Math.round(Number(rawPrepayAmount) || 0));
  const subPrepayAmount =
    typeof maxAllowed === 'number' && maxAllowed >= 0
      ? Math.min(raw, Math.max(0, Math.round(maxAllowed)))
      : raw;
  // 선납 신청금액의 7% 즉시할인 (1원 단위 정밀 계산: 예 1,000,000원 신청 → 70,000원 즉시할인 → 실제 선납 결제금 930,000원)
  const subPrepayDiscount = Math.round(subPrepayAmount * 0.07);
  const subActualPrepayPaid = Math.max(0, subPrepayAmount - subPrepayDiscount);
  return {
    subPrepayAmount,
    subPrepayDiscount,
    subActualPrepayPaid,
  };
}

export function normalizeAffiliateCardId(raw?: unknown): AffiliateCardId {
  const s = String(raw || '').trim();
  if (s === 'lotte_class') return 'lotte';
  if (
    s === 'woori' ||
    s === 'lotte' ||
    s === 'lotte_members' ||
    s === 'samsung' ||
    s === 'shinhan' ||
    s === 'none'
  ) {
    return s;
  }
  return 'none';
}

export function isLotteClassCardId(cardId?: AffiliateCardId | string | null): boolean {
  return cardId === 'lotte' || cardId === 'lotte_class';
}

export function isSubTierCashbackEligibleCard(
  cardId?: AffiliateCardId | string
): boolean {
  return (
    cardId === 'lotte_members' ||
    cardId === 'samsung' ||
    cardId === 'shinhan'
  );
}

export function isAnySubTierCashbackEligible(
  cardId?: AffiliateCardId | string | null,
  prepayCardType?: SubPrepayCardType | string | null
): boolean {
  return (
    isPrepayTierCashbackEligibleCard(prepayCardType) ||
    isSubTierCashbackEligibleCard(cardId || undefined)
  );
}

export function normalizeSelectedCardTierId(
  cardId?: AffiliateCardId | string,
  tierId?: string | null
): string {
  if (cardId === 'lotte_members') return '';
  const raw = String(tierId || '').trim();
  if (!raw) return '';
  if (raw === 'samsung-40') return 'samsung-30';
  if (raw === 'samsung-80') return 'samsung-70';
  if (cardId === 'samsung' && raw === '40') return 'samsung-30';
  if (cardId === 'samsung' && (raw === '70' || raw === '80')) return 'samsung-70';
  return raw;
}

export function calculateAutoSubscriptionTierCashback(
  actualPrepayPaidAmount: number,
  cardId?: AffiliateCardId | string,
  prepayCardType?: SubPrepayCardType | string
): number {
  if (!isAnySubTierCashbackEligible(cardId, prepayCardType)) return 0;
  return calculateTierCashbackByAmount(
    Math.max(0, Number(actualPrepayPaidAmount) || 0)
  );
}

export function calculateSubLotteBilling5pDiscount(
  totalPrincipal: number,
  cardId?: AffiliateCardId | string,
  enabled?: boolean
): number {
  if (!isLotteClassCardId(cardId) || !enabled || !(totalPrincipal > 0)) return 0;
  return Math.min(Math.floor(totalPrincipal * 0.05), 50000);
}

/**
 * 롯데 클래스 제휴카드 5% 청구할인(최대 5만원, 계약 통합 1회 한도) 산출 메타:
 * - 60개월 품목이 1개라도 포함되어 있으면 60개월 품목 합산 계약금에 대해서만 5%(최대 5만원) 적용
 * - 36개월 품목만 있으면 36개월 품목 합산 총 계약금에 대해 5%(최대 5만원) 적용
 * - 품목이 여러 개여도 품목별 각각 5만원이 아닌 합산 최대 5만원 1회 한도만 적용
 */
export function getSubLotteBilling5pMeta(
  items: SubscriptionItem[],
  fallbackPeriod: SubscriptionPeriod = 60,
  cardId?: AffiliateCardId | string,
  enabled?: boolean,
  subInstantDiscount: number = 0,
  subPrepayAmount: number = 0
): {
  targetPeriod: SubscriptionPeriod;
  eligiblePrincipal: number;
  discountAmount: number;
} {
  const safeFallback: SubscriptionPeriod = normalizeSubscriptionPeriod(
    fallbackPeriod,
    60
  );
  const list = items || [];
  const validList = list.filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const source = validList.length > 0 ? validList : list;
  const itemPeriods: SubscriptionPeriod[] =
    source.length > 0
      ? source.map((it) => normalizeSubscriptionPeriod(it.period, safeFallback))
      : [safeFallback];
  const has60 = itemPeriods.some((p) => p === 60);
  const targetPeriod: SubscriptionPeriod = has60
    ? 60
    : ((Math.max(...itemPeriods) as SubscriptionPeriod) || safeFallback);

  const eligiblePrincipal = source.reduce((sum, it, idx) => {
    if (itemPeriods[idx] !== targetPeriod) return sum;
    return sum + getSubscriptionItemPrincipal(it, safeFallback);
  }, 0);

  const priorDeductOnTarget = Math.min(
    eligiblePrincipal,
    Math.max(0, Math.round(Number(subInstantDiscount) || 0)) +
      Math.max(0, Math.round(Number(subPrepayAmount) || 0))
  );
  const eligibleAfterInstant = Math.max(0, eligiblePrincipal - priorDeductOnTarget);
  const discountAmount = calculateSubLotteBilling5pDiscount(
    eligibleAfterInstant,
    cardId,
    enabled
  );

  return {
    targetPeriod,
    eligiblePrincipal,
    discountAmount,
  };
}

export interface GeneralPlanData {
  generalItems: GeneralPurchaseItem[];
  generalCardType: GeneralCardType;
  instantDiscount: number;
  earnedPoints: number;
  pointUsed: number;
  autoTierCashback: boolean;
  manualTierCashback: number;
  extraCashback: number;
  extraBenefits: GeneralExtraBenefitItem[];
  generalHiPreedCounts: GeneralHiPreedCounts;
  hideHiPreed?: boolean;

  // 구독구매 필드 통합 (1안 / 2안 개별 저장·복원용)
  items: SubscriptionItem[];
  subscriptionPeriod: SubscriptionPeriod;
  careService: string;
  warrantyType?: string;
  warrantyYears: 3 | 5;
  allCare: boolean;
  selectedCardId: AffiliateCardId;
  selectedCardTierId: string;
  hiPlusCounts: HiPlusCounts;
  hiPlusSupportPeriod?: SubscriptionPeriod;
  hideSubPreed?: boolean;
  hiPlusPayoutMethod?: HiPlusPayoutMethod;
  countPreedTowardCardSpend?: boolean;
  subAutoTierCashback?: boolean;
  subManualTierCashback?: number;
  subExtraCashback?: number;
  subInstantDiscount?: number;
  subLotteBilling5p?: boolean;
  subPrepayAmount?: number;
  subPrepayCardType?: SubPrepayCardType;
  showOnlinePriceComparison?: boolean;
  showSubOnlinePriceComparison?: boolean;
}

export function extractGeneralPlanData(
  source?: Partial<GeneralPlanData> | null
): GeneralPlanData {
  const s = source || {};
  const normCardId = normalizeAffiliateCardId(s.selectedCardId);
  return {
    generalItems: (s.generalItems || []).map((it) => ({
      ...it,
      ...(Array.isArray(it.keySpecs) ? { keySpecs: [...it.keySpecs] } : {}),
    })),
    generalCardType: s.generalCardType || '미정',
    instantDiscount: Number(s.instantDiscount) || 0,
    earnedPoints: Number(s.earnedPoints) || 0,
    pointUsed: Number(s.pointUsed) || 0,
    autoTierCashback: s.autoTierCashback ?? true,
    manualTierCashback: Number(s.manualTierCashback) || 0,
    extraCashback: Number(s.extraCashback) || 0,
    extraBenefits: (s.extraBenefits || []).map((b) => ({ ...b })),
    generalHiPreedCounts: {
      hf75: 0,
      hf150: 0,
      hf225: 0,
      hf300: 0,
      ...(s.generalHiPreedCounts || {}),
    },
    hideHiPreed: Boolean(s.hideHiPreed),

    items: (s.items || []).map((it) => ({
      ...it,
      ...(Array.isArray(it.keySpecs) ? { keySpecs: [...it.keySpecs] } : {}),
      period: normalizeSubscriptionPeriod(
        it.period,
        normalizeSubscriptionPeriod(s.subscriptionPeriod, 60)
      ),
    })),
    subscriptionPeriod: normalizeSubscriptionPeriod(s.subscriptionPeriod, 60),
    careService: s.careService || SUB_CARE_OPTIONS[0],
    warrantyType: s.warrantyType || 'AS연장보험',
    warrantyYears: 5,
    allCare: s.allCare ?? false,
    selectedCardId: normCardId,
    selectedCardTierId: normalizeSelectedCardTierId(normCardId, s.selectedCardTierId),
    hiPlusCounts: {
      hi72: 0,
      hi90: 0,
      hi108: 0,
      ...(s.hiPlusCounts || {}),
    },
    ...(s.hiPlusSupportPeriod === 36 || s.hiPlusSupportPeriod === 60
      ? { hiPlusSupportPeriod: s.hiPlusSupportPeriod }
      : {}),
    hideSubPreed: Boolean(s.hideSubPreed),
    hiPlusPayoutMethod: normalizeHiPlusPayoutMethod(s.hiPlusPayoutMethod),
    countPreedTowardCardSpend: s.countPreedTowardCardSpend ?? true,
    subAutoTierCashback: s.subAutoTierCashback ?? true,
    subManualTierCashback: Math.max(0, Number(s.subManualTierCashback) || 0),
    subExtraCashback: Math.max(0, Number(s.subExtraCashback) || 0),
    subInstantDiscount: Math.max(0, Number(s.subInstantDiscount) || 0),
    subLotteBilling5p: normCardId === 'lotte_members' ? false : Boolean(s.subLotteBilling5p),
    subPrepayAmount: Math.max(0, Math.round(Number(s.subPrepayAmount) || 0)),
    subPrepayCardType: normalizeSubPrepayCardType(s.subPrepayCardType),
    showOnlinePriceComparison: Boolean(s.showOnlinePriceComparison),
    showSubOnlinePriceComparison: Boolean(s.showSubOnlinePriceComparison),
  };
}

export function cloneGeneralPlanData(
  source: GeneralPlanData,
  idPrefix = 'plan2'
): GeneralPlanData {
  const normCardId = normalizeAffiliateCardId(source.selectedCardId);
  return {
    generalItems: (source.generalItems || []).map((it, idx) => ({
      ...it,
      ...(Array.isArray(it.keySpecs) ? { keySpecs: [...it.keySpecs] } : {}),
      id: `${idPrefix}-item-${Date.now()}-${idx}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
    })),
    generalCardType: source.generalCardType || '미정',
    instantDiscount: Number(source.instantDiscount) || 0,
    earnedPoints: Number(source.earnedPoints) || 0,
    pointUsed: Number(source.pointUsed) || 0,
    autoTierCashback: source.autoTierCashback ?? true,
    manualTierCashback: Number(source.manualTierCashback) || 0,
    extraCashback: Number(source.extraCashback) || 0,
    extraBenefits: (source.extraBenefits || []).map((b, idx) => ({
      ...b,
      id: `${idPrefix}-ext-${Date.now()}-${idx}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
    })),
    generalHiPreedCounts: {
      hf75: 0,
      hf150: 0,
      hf225: 0,
      hf300: 0,
      ...(source.generalHiPreedCounts || {}),
    },
    hideHiPreed: Boolean(source.hideHiPreed),

    items: (source.items || []).map((it, idx) => ({
      ...it,
      ...(Array.isArray(it.keySpecs) ? { keySpecs: [...it.keySpecs] } : {}),
      id: `${idPrefix}-sub-${Date.now()}-${idx}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      period: normalizeSubscriptionPeriod(
        it.period,
        normalizeSubscriptionPeriod(source.subscriptionPeriod, 60)
      ),
    })),
    subscriptionPeriod: normalizeSubscriptionPeriod(source.subscriptionPeriod, 60),
    careService: source.careService || SUB_CARE_OPTIONS[0],
    warrantyType: source.warrantyType || 'AS연장보험',
    warrantyYears: 5,
    allCare: source.allCare ?? false,
    selectedCardId: normCardId,
    selectedCardTierId: normalizeSelectedCardTierId(normCardId, source.selectedCardTierId),
    hiPlusCounts: {
      hi72: 0,
      hi90: 0,
      hi108: 0,
      ...(source.hiPlusCounts || {}),
    },
    ...(source.hiPlusSupportPeriod === 36 || source.hiPlusSupportPeriod === 60
      ? { hiPlusSupportPeriod: source.hiPlusSupportPeriod }
      : {}),
    hideSubPreed: Boolean(source.hideSubPreed),
    hiPlusPayoutMethod: normalizeHiPlusPayoutMethod(source.hiPlusPayoutMethod),
    countPreedTowardCardSpend: source.countPreedTowardCardSpend ?? true,
    subAutoTierCashback: source.subAutoTierCashback ?? true,
    subManualTierCashback: Math.max(0, Number(source.subManualTierCashback) || 0),
    subExtraCashback: Math.max(0, Number(source.subExtraCashback) || 0),
    subInstantDiscount: Math.max(0, Number(source.subInstantDiscount) || 0),
    subLotteBilling5p: normCardId === 'lotte_members' ? false : Boolean(source.subLotteBilling5p),
    subPrepayAmount: Math.max(0, Math.round(Number(source.subPrepayAmount) || 0)),
    subPrepayCardType: normalizeSubPrepayCardType(source.subPrepayCardType),
    showOnlinePriceComparison: Boolean(source.showOnlinePriceComparison),
    showSubOnlinePriceComparison: Boolean(source.showSubOnlinePriceComparison),
  };
}

export const MAX_QUOTE_PLANS = 6;

export interface PlanVisualTheme {
  planNum: number;
  labelName: string;
  accentHex: string;
  softBgHex: string;
  softBorderHex: string;
  textHex: string;
  darkAccentHex: string;
  badgeSolidCls: string;
  badgeOutlineCls: string;
  cardInactiveCls: string;
  cardActiveCls: string;
  staffTabActiveCls: string;
  staffTabDotCls: string;
}

export const PLAN_VISUAL_THEMES: readonly PlanVisualTheme[] = [
  {
    planNum: 1,
    labelName: '블루',
    accentHex: '#1D4ED8',
    softBgHex: '#EFF6FF',
    softBorderHex: '#93C5FD',
    textHex: '#1E40AF',
    darkAccentHex: '#60A5FA',
    badgeSolidCls: 'bg-[#1D4ED8] text-white border border-[#1D4ED8]',
    badgeOutlineCls: 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300 border border-[#93C5FD] dark:border-blue-500/50',
    cardInactiveCls: 'bg-[#EFF6FF]/65 dark:bg-blue-950/25 text-[#111827] dark:text-slate-100 border-[#93C5FD] dark:border-blue-500/40 hover:border-[#1D4ED8]',
    cardActiveCls: 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#111827] dark:text-white border-[#1D4ED8] dark:border-blue-400 ring-2 ring-[#1D4ED8]/25 shadow-sm',
    staffTabActiveCls: 'bg-[#EFF6FF] dark:bg-blue-950/55 text-[#1E40AF] dark:text-blue-200 border-[#1D4ED8] dark:border-blue-400 shadow-xs',
    staffTabDotCls: 'bg-[#1D4ED8] dark:bg-blue-400',
  },
  {
    planNum: 2,
    labelName: '그린',
    accentHex: '#059669',
    softBgHex: '#ECFDF5',
    softBorderHex: '#6EE7B7',
    textHex: '#065F46',
    darkAccentHex: '#34D399',
    badgeSolidCls: 'bg-[#059669] text-white border border-[#059669]',
    badgeOutlineCls: 'bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-300 border border-[#6EE7B7] dark:border-emerald-500/50',
    cardInactiveCls: 'bg-[#ECFDF5]/65 dark:bg-emerald-950/25 text-[#111827] dark:text-slate-100 border-[#6EE7B7] dark:border-emerald-500/40 hover:border-[#059669]',
    cardActiveCls: 'bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#111827] dark:text-white border-[#059669] dark:border-emerald-400 ring-2 ring-[#059669]/25 shadow-sm',
    staffTabActiveCls: 'bg-[#ECFDF5] dark:bg-emerald-950/55 text-[#065F46] dark:text-emerald-200 border-[#059669] dark:border-emerald-400 shadow-xs',
    staffTabDotCls: 'bg-[#059669] dark:bg-emerald-400',
  },
  {
    planNum: 3,
    labelName: '퍼플',
    accentHex: '#7C3AED',
    softBgHex: '#F5F3FF',
    softBorderHex: '#C4B5FD',
    textHex: '#5B21B6',
    darkAccentHex: '#A78BFA',
    badgeSolidCls: 'bg-[#7C3AED] text-white border border-[#7C3AED]',
    badgeOutlineCls: 'bg-[#F5F3FF] dark:bg-violet-950/60 text-[#7C3AED] dark:text-violet-300 border border-[#C4B5FD] dark:border-violet-500/50',
    cardInactiveCls: 'bg-[#F5F3FF]/65 dark:bg-violet-950/25 text-[#111827] dark:text-slate-100 border-[#C4B5FD] dark:border-violet-500/40 hover:border-[#7C3AED]',
    cardActiveCls: 'bg-[#F5F3FF] dark:bg-violet-950/60 text-[#111827] dark:text-white border-[#7C3AED] dark:border-violet-400 ring-2 ring-[#7C3AED]/25 shadow-sm',
    staffTabActiveCls: 'bg-[#F5F3FF] dark:bg-violet-950/55 text-[#5B21B6] dark:text-violet-200 border-[#7C3AED] dark:border-violet-400 shadow-xs',
    staffTabDotCls: 'bg-[#7C3AED] dark:bg-violet-400',
  },
  {
    planNum: 4,
    labelName: '앰버',
    accentHex: '#D97706',
    softBgHex: '#FFFBEB',
    softBorderHex: '#FCD34D',
    textHex: '#92400E',
    darkAccentHex: '#FBBF24',
    badgeSolidCls: 'bg-[#D97706] text-white border border-[#D97706]',
    badgeOutlineCls: 'bg-[#FFFBEB] dark:bg-amber-950/60 text-[#B45309] dark:text-amber-300 border border-[#FCD34D] dark:border-amber-500/50',
    cardInactiveCls: 'bg-[#FFFBEB]/75 dark:bg-amber-950/25 text-[#111827] dark:text-slate-100 border-[#FCD34D] dark:border-amber-500/40 hover:border-[#D97706]',
    cardActiveCls: 'bg-[#FFFBEB] dark:bg-amber-950/60 text-[#111827] dark:text-white border-[#D97706] dark:border-amber-400 ring-2 ring-[#D97706]/25 shadow-sm',
    staffTabActiveCls: 'bg-[#FFFBEB] dark:bg-amber-950/55 text-[#92400E] dark:text-amber-200 border-[#D97706] dark:border-amber-400 shadow-xs',
    staffTabDotCls: 'bg-[#D97706] dark:bg-amber-400',
  },
  {
    planNum: 5,
    labelName: '로즈',
    accentHex: '#E11D48',
    softBgHex: '#FFF1F2',
    softBorderHex: '#FDA4AF',
    textHex: '#9F1239',
    darkAccentHex: '#FB7185',
    badgeSolidCls: 'bg-[#E11D48] text-white border border-[#E11D48]',
    badgeOutlineCls: 'bg-[#FFF1F2] dark:bg-rose-950/60 text-[#E11D48] dark:text-rose-300 border border-[#FDA4AF] dark:border-rose-500/50',
    cardInactiveCls: 'bg-[#FFF1F2]/65 dark:bg-rose-950/25 text-[#111827] dark:text-slate-100 border-[#FDA4AF] dark:border-rose-500/40 hover:border-[#E11D48]',
    cardActiveCls: 'bg-[#FFF1F2] dark:bg-rose-950/60 text-[#111827] dark:text-white border-[#E11D48] dark:border-rose-400 ring-2 ring-[#E11D48]/25 shadow-sm',
    staffTabActiveCls: 'bg-[#FFF1F2] dark:bg-rose-950/55 text-[#9F1239] dark:text-rose-200 border-[#E11D48] dark:border-rose-400 shadow-xs',
    staffTabDotCls: 'bg-[#E11D48] dark:bg-rose-400',
  },
  {
    planNum: 6,
    labelName: '틸',
    accentHex: '#0891B2',
    softBgHex: '#ECFEFF',
    softBorderHex: '#67E8F9',
    textHex: '#155E75',
    darkAccentHex: '#22D3EE',
    badgeSolidCls: 'bg-[#0891B2] text-white border border-[#0891B2]',
    badgeOutlineCls: 'bg-[#ECFEFF] dark:bg-cyan-950/60 text-[#0891B2] dark:text-cyan-300 border border-[#67E8F9] dark:border-cyan-500/50',
    cardInactiveCls: 'bg-[#ECFEFF]/65 dark:bg-cyan-950/25 text-[#111827] dark:text-slate-100 border-[#67E8F9] dark:border-cyan-500/40 hover:border-[#0891B2]',
    cardActiveCls: 'bg-[#ECFEFF] dark:bg-cyan-950/60 text-[#111827] dark:text-white border-[#0891B2] dark:border-cyan-400 ring-2 ring-[#0891B2]/25 shadow-sm',
    staffTabActiveCls: 'bg-[#ECFEFF] dark:bg-cyan-950/55 text-[#155E75] dark:text-cyan-200 border-[#0891B2] dark:border-cyan-400 shadow-xs',
    staffTabDotCls: 'bg-[#0891B2] dark:bg-cyan-400',
  },
];

export function getPlanVisualTheme(planNum?: number): PlanVisualTheme {
  const safeIdx = Math.max(0, (Math.floor(Number(planNum) || 1) - 1)) % PLAN_VISUAL_THEMES.length;
  return PLAN_VISUAL_THEMES[safeIdx];
}

export function hasPlanMeaningfulContentForMode(
  plan?: Partial<GeneralPlanData> | null,
  mode?: QuoteMode
): boolean {
  if (!plan) return false;
  const hasGenItems = (plan.generalItems || []).some(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.unitPrice) || 0) > 0
  );
  const genFreed =
    (plan.generalHiPreedCounts?.hf75 || 0) +
    (plan.generalHiPreedCounts?.hf150 || 0) +
    (plan.generalHiPreedCounts?.hf225 || 0) +
    (plan.generalHiPreedCounts?.hf300 || 0);
  const hasGenSide =
    hasGenItems ||
    (Number(plan.instantDiscount) || 0) > 0 ||
    (Number(plan.extraCashback) || 0) > 0 ||
    (Number(plan.manualTierCashback) || 0) > 0 ||
    (Number(plan.pointUsed) || 0) > 0 ||
    (Number(plan.earnedPoints) || 0) > 0 ||
    (plan.extraBenefits || []).some(
      (b) => (Number(b.amount) || 0) > 0 || (b.description || '').trim() !== ''
    ) ||
    genFreed > 0;

  const hasSubItems = (plan.items || []).some(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const subFreed =
    (plan.hiPlusCounts?.hi72 || 0) +
    (plan.hiPlusCounts?.hi90 || 0) +
    (plan.hiPlusCounts?.hi108 || 0);
  const hasSubSide =
    hasSubItems ||
    (Number(plan.subExtraCashback) || 0) > 0 ||
    (Number(plan.subInstantDiscount) || 0) > 0 ||
    (Number(plan.subManualTierCashback) || 0) > 0 ||
    (Number(plan.subPrepayAmount) || 0) > 0 ||
    Boolean(plan.subLotteBilling5p) ||
    subFreed > 0;

  if (mode === 'general') return hasGenSide;
  if (mode === 'subscription') return hasSubSide;
  if (mode === 'hybrid') return hasGenSide || hasSubSide;
  return hasGenSide || hasSubSide;
}

export function hasPlanMeaningfulContent(
  plan?: Partial<GeneralPlanData> | null
): boolean {
  if (!plan) return false;
  const hasGen = (plan.generalItems || []).some(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.unitPrice) || 0) > 0
  );
  if (hasGen) return true;
  const hasSub = (plan.items || []).some(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  if (hasSub) return true;
  if (
    (Number(plan.instantDiscount) || 0) > 0 ||
    (Number(plan.extraCashback) || 0) > 0 ||
    (Number(plan.subExtraCashback) || 0) > 0 ||
    (Number(plan.subInstantDiscount) || 0) > 0 ||
    (Number(plan.subPrepayAmount) || 0) > 0 ||
    Boolean(plan.subLotteBilling5p)
  ) {
    return true;
  }
  const genFreed =
    (plan.generalHiPreedCounts?.hf75 || 0) +
    (plan.generalHiPreedCounts?.hf150 || 0) +
    (plan.generalHiPreedCounts?.hf225 || 0) +
    (plan.generalHiPreedCounts?.hf300 || 0);
  const subFreed =
    (plan.hiPlusCounts?.hi72 || 0) +
    (plan.hiPlusCounts?.hi90 || 0) +
    (plan.hiPlusCounts?.hi108 || 0);
  return genFreed + subFreed > 0;
}

export function resolveGeneralPlansFromState(
  state: ProposalState
): GeneralPlanData[] {
  const mode: QuoteMode = state.quoteMode || 'general';
  const liveSnapshot = extractGeneralPlanData(state);
  const rawActive = Math.max(
    1,
    Math.floor(Number(state.activeGeneralPlan) || 1)
  );

  if (Array.isArray(state.generalPlans) && state.generalPlans.length > 0) {
    const plans = state.generalPlans
      .slice(0, MAX_QUOTE_PLANS)
      .map((p) => extractGeneralPlanData(p));
    const clampedIdx = Math.min(plans.length, rawActive) - 1;
    plans[clampedIdx] = liveSnapshot;
    return plans;
  }

  // 하위 호환: generalPlans가 없는 기존 저장 데이터 복원
  const p1 =
    rawActive === 1
      ? liveSnapshot
      : extractGeneralPlanData(state.generalPlan1 || state);
  const rawP2 =
    rawActive === 2
      ? liveSnapshot
      : state.generalPlan2
      ? extractGeneralPlanData(state.generalPlan2)
      : null;

  if (rawActive === 2 || (rawP2 && hasPlanMeaningfulContent(rawP2))) {
    return [p1, rawP2 || createEmptyGeneralPlanData(mode, 2)];
  }
  return [p1];
}

export function syncActivePlanIntoGeneralPlans(
  state: ProposalState
): ProposalState {
  const mode: QuoteMode = state.quoteMode || 'general';
  const nextPlans = resolveGeneralPlansFromState(state);
  const clampedActive = Math.min(
    nextPlans.length,
    Math.max(1, Math.floor(Number(state.activeGeneralPlan) || 1))
  );
  const activeData = nextPlans[clampedActive - 1];
  const fallbackPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(mode, 2),
    hideHiPreed: Boolean(activeData.hideHiPreed),
    hideSubPreed: Boolean(activeData.hideSubPreed),
  };

  return {
    ...state,
    ...activeData,
    modeConfigs: {
      ...(state.modeConfigs || {}),
      [mode]: activeData,
    },
    modePlans: {
      ...(state.modePlans || {}),
      [mode]: nextPlans,
    },
    modeActivePlans: {
      ...(state.modeActivePlans || {}),
      [mode]: clampedActive,
    },
    activeGeneralPlan: clampedActive,
    generalPlans: nextPlans,
    generalPlan1: nextPlans[0],
    generalPlan2: nextPlans[1] ?? fallbackPlan2,
  };
}

export function applyAllGeneralPlansPatch(
  prev: ProposalState,
  patchFn: (plan: GeneralPlanData, idx: number) => GeneralPlanData
): ProposalState {
  const mode: QuoteMode = prev.quoteMode || 'general';
  const currentPlans = resolveGeneralPlansFromState(prev);
  const nextPlans = currentPlans.map((p, idx) =>
    extractGeneralPlanData(patchFn(p, idx))
  );
  const clampedActive = Math.min(
    nextPlans.length,
    Math.max(1, Math.floor(Number(prev.activeGeneralPlan) || 1))
  );
  const activeData = nextPlans[clampedActive - 1];
  const fallbackPlan2: GeneralPlanData = patchFn(
    createEmptyGeneralPlanData(mode, 2),
    1
  );

  return {
    ...prev,
    ...activeData,
    activeGeneralPlan: clampedActive,
    generalPlans: nextPlans,
    generalPlan1: nextPlans[0],
    generalPlan2: nextPlans[1] ?? extractGeneralPlanData(fallbackPlan2),
  };
}

export function switchGeneralPlanInState(
  prev: ProposalState,
  targetPlan: number
): ProposalState {
  const plans = resolveGeneralPlansFromState(prev);
  const target = Math.floor(Number(targetPlan) || 1);
  if (target < 1 || target > plans.length) return prev;
  if (prev.activeGeneralPlan === target && Array.isArray(prev.generalPlans)) {
    return prev;
  }

  const nextActive = extractGeneralPlanData(plans[target - 1]);
  const fallbackPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(prev.quoteMode || 'general', 2),
    hideHiPreed: Boolean(nextActive.hideHiPreed),
    hideSubPreed: Boolean(nextActive.hideSubPreed),
  };

  const mode: QuoteMode = prev.quoteMode || 'general';
  return {
    ...prev,
    ...nextActive,
    modeConfigs: {
      ...(prev.modeConfigs || {}),
      [mode]: nextActive,
    },
    modePlans: {
      ...(prev.modePlans || {}),
      [mode]: plans,
    },
    modeActivePlans: {
      ...(prev.modeActivePlans || {}),
      [mode]: target,
    },
    activeGeneralPlan: target,
    generalPlans: plans,
    generalPlan1: plans[0],
    generalPlan2: plans[1] ?? fallbackPlan2,
  };
}

export function addEmptyGeneralPlanInState(prev: ProposalState): ProposalState {
  const mode: QuoteMode = prev.quoteMode || 'general';
  const plans = resolveGeneralPlansFromState(prev);
  if (plans.length >= MAX_QUOTE_PLANS) return prev;

  const newPlanNum = plans.length + 1;
  const freshPlan: GeneralPlanData = {
    ...createEmptyGeneralPlanData(mode, newPlanNum),
    hideHiPreed: false,
    hideSubPreed: false,
  };
  const nextPlans = [...plans, freshPlan];
  const fallbackPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(mode, 2),
    hideHiPreed: false,
    hideSubPreed: false,
  };

  return {
    ...prev,
    ...freshPlan,
    modeConfigs: {
      ...(prev.modeConfigs || {}),
      [mode]: freshPlan,
    },
    modePlans: {
      ...(prev.modePlans || {}),
      [mode]: nextPlans,
    },
    modeActivePlans: {
      ...(prev.modeActivePlans || {}),
      [mode]: newPlanNum,
    },
    activeGeneralPlan: newPlanNum,
    generalPlans: nextPlans,
    generalPlan1: nextPlans[0],
    generalPlan2: nextPlans[1] ?? fallbackPlan2,
  };
}

export function duplicateActiveGeneralPlanInState(
  prev: ProposalState
): ProposalState {
  const mode: QuoteMode = prev.quoteMode || 'general';
  const plans = resolveGeneralPlansFromState(prev);
  if (plans.length >= MAX_QUOTE_PLANS) return prev;

  const activeIdx =
    Math.min(
      plans.length,
      Math.max(1, Math.floor(Number(prev.activeGeneralPlan) || 1))
    ) - 1;
  const sourcePlan = plans[activeIdx];
  const newPlanNum = plans.length + 1;
  const srcSubAcc =
    (sourcePlan.hiPlusCounts?.hi72 || 0) +
    (sourcePlan.hiPlusCounts?.hi90 || 0) +
    (sourcePlan.hiPlusCounts?.hi108 || 0);
  const srcGenAcc =
    (sourcePlan.generalHiPreedCounts?.hf75 || 0) +
    (sourcePlan.generalHiPreedCounts?.hf150 || 0) +
    (sourcePlan.generalHiPreedCounts?.hf225 || 0) +
    (sourcePlan.generalHiPreedCounts?.hf300 || 0);
  const clonedPlan: GeneralPlanData = {
    ...cloneGeneralPlanData(sourcePlan, `plan${newPlanNum}`),
    hideSubPreed: srcSubAcc > 0 ? Boolean(sourcePlan.hideSubPreed) : false,
    hideHiPreed: srcGenAcc > 0 ? Boolean(sourcePlan.hideHiPreed) : false,
  };
  const nextPlans = [...plans, extractGeneralPlanData(clonedPlan)];
  const fallbackPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(mode, 2),
    hideHiPreed: Boolean(clonedPlan.hideHiPreed),
    hideSubPreed: Boolean(clonedPlan.hideSubPreed),
  };

  return {
    ...prev,
    ...clonedPlan,
    modeConfigs: {
      ...(prev.modeConfigs || {}),
      [mode]: extractGeneralPlanData(clonedPlan),
    },
    modePlans: {
      ...(prev.modePlans || {}),
      [mode]: nextPlans,
    },
    modeActivePlans: {
      ...(prev.modeActivePlans || {}),
      [mode]: newPlanNum,
    },
    activeGeneralPlan: newPlanNum,
    generalPlans: nextPlans,
    generalPlan1: nextPlans[0],
    generalPlan2: nextPlans[1] ?? fallbackPlan2,
  };
}

export function copyPlan1ToPlan2InState(prev: ProposalState): ProposalState {
  return duplicateActiveGeneralPlanInState(prev);
}

export function deleteGeneralPlanInState(
  prev: ProposalState,
  targetPlan: number
): ProposalState {
  const mode: QuoteMode = prev.quoteMode || 'general';
  const plans = resolveGeneralPlansFromState(prev);
  if (plans.length <= 1) return prev;

  const delIdx = Math.floor(Number(targetPlan) || 0) - 1;
  if (delIdx < 0 || delIdx >= plans.length) return prev;

  const curActiveIdx =
    Math.min(
      plans.length,
      Math.max(1, Math.floor(Number(prev.activeGeneralPlan) || 1))
    ) - 1;
  const nextPlans = plans.filter((_, idx) => idx !== delIdx);
  const nextActiveIdx =
    delIdx < curActiveIdx
      ? curActiveIdx - 1
      : Math.min(nextPlans.length - 1, curActiveIdx);
  const nextActivePlan = nextActiveIdx + 1;
  const nextActiveData = extractGeneralPlanData(nextPlans[nextActiveIdx]);
  const fallbackPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(mode, 2),
    hideHiPreed: Boolean(nextActiveData.hideHiPreed),
    hideSubPreed: Boolean(nextActiveData.hideSubPreed),
  };

  return {
    ...prev,
    ...nextActiveData,
    modeConfigs: {
      ...(prev.modeConfigs || {}),
      [mode]: nextActiveData,
    },
    modePlans: {
      ...(prev.modePlans || {}),
      [mode]: nextPlans,
    },
    modeActivePlans: {
      ...(prev.modeActivePlans || {}),
      [mode]: nextActivePlan,
    },
    activeGeneralPlan: nextActivePlan,
    generalPlans: nextPlans,
    generalPlan1: nextPlans[0],
    generalPlan2: nextPlans[1] ?? fallbackPlan2,
  };
}

export function confirmActiveGeneralPlanInState(
  prev: ProposalState,
  targetPlan?: number
): ProposalState {
  const mode: QuoteMode = prev.quoteMode || 'general';
  const plans = resolveGeneralPlansFromState(prev);
  const chosenIdx =
    Math.min(
      plans.length,
      Math.max(
        1,
        Math.floor(Number(targetPlan ?? prev.activeGeneralPlan) || 1)
      )
    ) - 1;
  const chosenData = extractGeneralPlanData(plans[chosenIdx]);
  const emptyPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(mode, 2),
    hideHiPreed: Boolean(chosenData.hideHiPreed),
    hideSubPreed: Boolean(chosenData.hideSubPreed),
  };

  return {
    ...prev,
    ...chosenData,
    modeConfigs: {
      ...(prev.modeConfigs || {}),
      [mode]: chosenData,
    },
    modePlans: {
      ...(prev.modePlans || {}),
      [mode]: [chosenData],
    },
    modeActivePlans: {
      ...(prev.modeActivePlans || {}),
      [mode]: 1,
    },
    activeGeneralPlan: 1,
    generalPlans: [chosenData],
    generalPlan1: chosenData,
    generalPlan2: emptyPlan2,
  };
}

export function calculateGeneralPurchaseSummary(state: GeneralPlanData) {
  const items = state.generalItems || [];
  const validItems = items.filter(
    (it) => (it.category || '').trim() !== '' || (Number(it.unitPrice) || 0) > 0
  );
  const displayItems = validItems.length > 0 ? validItems : items;

  const sum = displayItems.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Number(it.unitPrice) || 0) *
        Math.max(1, Number(it.quantity) || 1),
    0
  );

  const instantDiscount = Math.max(0, Number(state.instantDiscount) || 0);
  const earnedPoints = Math.max(0, Number(state.earnedPoints) || 0);
  const pointUsed = Math.max(0, Number(state.pointUsed) || 0);
  const remainingPoints = Math.max(0, earnedPoints - pointUsed);

  const extraBenefits = state.extraBenefits || [];
  const extraDiscountItems = extraBenefits.filter(
    (b) =>
      b.type === 'discount' &&
      (Number(b.amount) > 0 || (b.description || '').trim() !== '')
  );
  const extraEtcItems = extraBenefits.filter(
    (b) =>
      b.type === 'etc' &&
      (Number(b.amount) > 0 || (b.description || '').trim() !== '')
  );

  const extraDiscountSum = extraDiscountItems.reduce(
    (acc, b) => acc + Math.max(0, Number(b.amount) || 0),
    0
  );
  const extraEtcSum = extraEtcItems.reduce(
    (acc, b) => acc + Math.max(0, Number(b.amount) || 0),
    0
  );

  const totalStep1InstantDiscount =
    instantDiscount + extraDiscountSum + pointUsed;

  const freedSummary = calculateGeneralHiPreedSummary(
    state.generalHiPreedCounts || { hf75: 0, hf150: 0, hf225: 0, hf300: 0 },
    Boolean(state.hideHiPreed)
  );
  const hiFreedAccounts = freedSummary.totalAccounts;
  const hiFreedSupport = freedSummary.totalSupport;
  const hiFreedMonthlyInstallment35 = freedSummary.monthlyInstallment35;
  const hiFreedMonthlyDeposit = freedSummary.totalMonthlyDeposit;
  const hiFreedMaturityRefund = freedSummary.totalMaturityRefund;

  const payPrice = Math.max(
    0,
    sum - totalStep1InstantDiscount - hiFreedSupport
  );

  const tierCashback =
    state.autoTierCashback !== false
      ? calculateAutoTierCashback(payPrice, state.generalCardType)
      : Math.max(0, Number(state.manualTierCashback) || 0);

  const extraCashback = Math.max(0, Number(state.extraCashback) || 0);
  const totalStep2Cashback = tierCashback + extraCashback;
  const totalStep2ExtraBenefit = extraEtcSum + remainingPoints;

  const rawNet =
    sum -
    totalStep1InstantDiscount -
    hiFreedSupport -
    totalStep2Cashback -
    totalStep2ExtraBenefit;

  const totalDiscountAndBenefit =
    totalStep1InstantDiscount +
    hiFreedSupport +
    totalStep2Cashback +
    totalStep2ExtraBenefit;

  return {
    displayItems,
    sum,
    instantDiscount,
    earnedPoints,
    pointUsed,
    remainingPoints,
    extraDiscountItems,
    extraEtcItems,
    extraDiscountSum,
    extraEtcSum,
    totalStep1InstantDiscount,
    hiFreedAccounts,
    hiFreedSupport,
    hiFreedMonthlyInstallment35,
    hiFreedMonthlyDeposit,
    hiFreedMaturityRefund,
    comboLabel: freedSummary.comboLabel,
    comboParts: freedSummary.comboParts,
    activeFreedPlans: freedSummary.activePlans,
    payPrice,
    tierCashback,
    extraCashback,
    totalStep2Cashback,
    totalStep2ExtraBenefit,
    rawNet,
    totalDiscountAndBenefit,
  };
}

export function getValidDisplayModelName(
  rawModelName: unknown,
  monthlyFeeOrPrice?: number
): string {
  const trimmed = String(rawModelName ?? '').trim();
  if (!trimmed || trimmed === '-') return '';
  const digitsOnly = trimmed.replace(/[,\s원]/g, '');
  if (/^\d+$/.test(digitsOnly)) {
    const numVal = Number(digitsOnly);
    if (
      monthlyFeeOrPrice !== undefined &&
      numVal === Math.round(Number(monthlyFeeOrPrice) || 0)
    ) {
      return '';
    }
    return '';
  }
  return trimmed;
}

export function getSubscriptionItemMonthlyFee(
  item: SubscriptionItem,
  fallbackPeriod: SubscriptionPeriod = 60
): number {
  const explicitMonthly = Math.max(0, Math.round(Number(item.monthlyFee) || 0));
  if (explicitMonthly > 0) return explicitMonthly;
  const explicitContract = Math.max(0, Math.round(Number(item.contractAmount) || 0));
  if (explicitContract > 0) {
    const safeFallback: SubscriptionPeriod = normalizeSubscriptionPeriod(
      fallbackPeriod,
      60
    );
    const itemPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
      item.period,
      safeFallback
    );
    return itemPeriod > 0 ? Math.round(explicitContract / itemPeriod) : 0;
  }
  return 0;
}

export function getSubscriptionItemPrincipal(
  item: SubscriptionItem,
  fallbackPeriod: SubscriptionPeriod = 60
): number {
  const safeFallback: SubscriptionPeriod = normalizeSubscriptionPeriod(
    fallbackPeriod,
    60
  );
  const itemPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
    item.period,
    safeFallback
  );
  const monthly = Math.max(0, Number(item.monthlyFee) || 0);
  const byMonthly = monthly * itemPeriod;
  const explicitContract = Math.max(0, Number(item.contractAmount) || 0);
  if (
    explicitContract > 0 &&
    (monthly === 0 || Math.abs(explicitContract - byMonthly) <= itemPeriod * 5)
  ) {
    return explicitContract;
  }
  return byMonthly;
}

export function getSubscriptionSurplusMeta(
  rawNetMonthly: number,
  payoutMethod?: HiPlusPayoutMethod | unknown
) {
  const isSurplusZone = rawNetMonthly <= 0;
  const displayNetMonthly = isSurplusZone ? 0 : rawNetMonthly;
  const monthlySurplus = rawNetMonthly < 0 ? Math.abs(rawNetMonthly) : 0;
  const method = normalizeHiPlusPayoutMethod(payoutMethod);
  const isCardBill = method === 'card_bill';
  const surplusBadgeText =
    monthlySurplus > 0
      ? `+ 매월 통장 초과 입금 ${monthlySurplus.toLocaleString()}원`
      : '';
  const surplusInlineText =
    monthlySurplus > 0
      ? `+매월 ${monthlySurplus.toLocaleString()}원 통장 초과 입금`
      : '';
  const surplusStickyText =
    monthlySurplus > 0
      ? `매월 +${monthlySurplus.toLocaleString()}원 초과 입금`
      : '';

  return {
    isSurplusZone,
    displayNetMonthly,
    monthlySurplus,
    isCardBill,
    surplusBadgeText,
    surplusInlineText,
    surplusStickyText,
  };
}

export function getSubscriptionPeriodSummary(
  items: SubscriptionItem[],
  fallbackPeriod: SubscriptionPeriod = 60
) {
  const safeFallback: SubscriptionPeriod = normalizeSubscriptionPeriod(
    fallbackPeriod,
    60
  );
  const list = items || [];
  const validList = list.filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const periodSource = validList.length > 0 ? validList : list;

  const itemPeriods: SubscriptionPeriod[] =
    periodSource.length > 0
      ? periodSource.map((it) =>
          normalizeSubscriptionPeriod(it.period, safeFallback)
        )
      : [safeFallback];

  const uniquePeriods = Array.from(new Set(itemPeriods)).sort((a, b) => a - b);
  const all36 = uniquePeriods.length === 1 && uniquePeriods[0] === 36;
  const all60 = uniquePeriods.length === 1 && uniquePeriods[0] === 60;
  const isMixedPeriod = uniquePeriods.length > 1;

  const periodLabel = isMixedPeriod
    ? `${uniquePeriods.join('·')}개월 맞춤`
    : `${uniquePeriods[0]}개월`;

  const representativePeriod: SubscriptionPeriod =
    uniquePeriods[uniquePeriods.length - 1] || safeFallback;

  const totalBaseMonthly = list.reduce(
    (sum, item) => sum + getSubscriptionItemMonthlyFee(item, safeFallback),
    0
  );

  const totalPrincipal = list.reduce(
    (sum, item) => sum + getSubscriptionItemPrincipal(item, safeFallback),
    0
  );

  return {
    representativePeriod,
    periodLabel,
    isMixedPeriod,
    all36,
    all60,
    totalBaseMonthly,
    totalPrincipal,
  };
}

export interface SubscriptionPhaseSegment {
  key: string;
  startMonth: number;
  endMonth: number;
  months: number;
  label: string;
  activeItemCount: number;
  endedItemCount: number;
  rawBaseMonthly: number;
  baseMonthly: number;
  hiPlusMonthly: number;
  rawAfterPreed: number;
  effectiveAfterPreed: number;
  surplusAfterPreed: number;
  cardDiscount: number;
  rawFinalMonthly: number;
  effectiveFinalMonthly: number;
  surplusFinalMonthly: number;
}

export interface SubscriptionFirstMonthItemBreakdown {
  index: number;
  category: string;
  modelName: string;
  period: SubscriptionPeriod;
  rawPrincipal: number;
  principalDiscount: number;
  billedPrincipal: number;
  rawMonthlyFee: number;
  firstMonthCardBill: number;
  subsequentCardBill: number;
  hasTenWonDifference: boolean;
}

export interface SubscriptionFirstMonthPhaseRow {
  key: string;
  label: string;
  shortLabel: string;
  activeItemCount: number;
  cardBill: number;
  hiPlusMonthly: number;
  cardDiscount: number;
  totalBenefit: number;
  netFeel: number;
}

export interface SubscriptionFirstMonthBillingMeta {
  hasPrincipal: boolean;
  hasTenWonDifference: boolean;
  isMixedItemPeriods: boolean;
  hasMultiPhaseBilling: boolean;
  representativePeriod: SubscriptionPeriod;
  firstMonthCardBill: number; // 첫달 실제 카드 청구금 (품목별 십원·일원 단위 전 회차분 별도 산출 후 합산)
  subsequentCardBill: number; // 2회차~ 이후 월 카드 청구금 (품목별 백원 단위 절사 합산)
  after36CardBill: number; // 36+60 혼합 또는 36M 프리드 집중 시 37~60회차 월 카드 청구금
  firstMonthNetFeel: number; // 첫달 혜택(지원금·제휴카드) 반영 체감 부담금 (음수면 초과입금)
  subsequentNetFeel: number; // 2회차~ 혜택 반영 체감 부담금 (음수면 초과입금)
  after36NetFeel: number; // 37~60회차 혜택 반영 체감 부담금
  phase1HiPlusMonthly: number;
  phase2HiPlusMonthly: number;
  cardDiscount: number;
  itemRows: SubscriptionFirstMonthItemBreakdown[];
  phaseRows: SubscriptionFirstMonthPhaseRow[];
}

export function calculateSubscriptionFirstMonthBillingMeta(params: {
  items: SubscriptionItem[];
  fallbackPeriod?: SubscriptionPeriod;
  subPrincipalDiscount?: number;
  phase1HiPlusMonthly?: number;
  phase2HiPlusMonthly?: number;
  cardDiscount?: number;
}): SubscriptionFirstMonthBillingMeta {
  const safeFallback: SubscriptionPeriod = normalizeSubscriptionPeriod(
    params.fallbackPeriod,
    60
  );
  const list = params.items || [];
  const validList = list.filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const source = validList.length > 0 ? validList : list;
  const itemPeriods: SubscriptionPeriod[] =
    source.length > 0
      ? source.map((it) => normalizeSubscriptionPeriod(it.period, safeFallback))
      : [safeFallback];
  const uniquePeriods = Array.from(new Set(itemPeriods)).sort((a, b) => a - b);
  const isMixedItemPeriods = uniquePeriods.length > 1;
  const representativePeriod: SubscriptionPeriod =
    uniquePeriods[uniquePeriods.length - 1] || safeFallback;

  const sourcePrincipals = source.map((it) =>
    getSubscriptionItemPrincipal(it, safeFallback)
  );
  const totalSourcePrincipal = sourcePrincipals.reduce((a, b) => a + b, 0);
  const has60 = itemPeriods.some((p) => p === 60);
  const targetPeriod: SubscriptionPeriod = has60
    ? 60
    : uniquePeriods[uniquePeriods.length - 1] || safeFallback;

  const targetPrincipalSum = sourcePrincipals.reduce(
    (sum, p, idx) => (itemPeriods[idx] === targetPeriod ? sum + p : sum),
    0
  );
  const safeTotalDisc = Math.max(
    0,
    Math.min(Math.round(params.subPrincipalDiscount || 0), totalSourcePrincipal)
  );
  let remTargetDisc = Math.min(safeTotalDisc, targetPrincipalSum);
  let remNonTargetDisc = Math.max(0, safeTotalDisc - remTargetDisc);

  // 각 구독 품목별로 원금 차감(즉시할인·청구할인·선납금) 배분 후 품목마다 독립적으로 첫달(십원단위 합산) 및 이후(백원단위) 청구금 산출
  const itemDiscounts = source.map((_, idx) => {
    const rawP = sourcePrincipals[idx] || 0;
    if (rawP <= 0) return 0;
    if (itemPeriods[idx] === targetPeriod) {
      const applied = Math.min(rawP, remTargetDisc);
      remTargetDisc -= applied;
      return applied;
    }
    const applied = Math.min(rawP, remNonTargetDisc);
    remNonTargetDisc -= applied;
    return applied;
  });

  const calcSingleItemBill = (principal: number, months: number) => {
    if (principal <= 0 || months <= 0) return { first: 0, sub: 0 };
    const sub = Math.floor(principal / months / 100) * 100;
    const first = Math.max(0, principal - sub * Math.max(0, months - 1));
    return { first, sub };
  };

  const itemRows: SubscriptionFirstMonthItemBreakdown[] = source.map(
    (it, idx) => {
      const period = itemPeriods[idx] || safeFallback;
      const rawPrincipal = sourcePrincipals[idx] || 0;
      const principalDiscount = itemDiscounts[idx] || 0;
      const billedPrincipal = Math.max(0, rawPrincipal - principalDiscount);
      const rawMonthlyFee = getSubscriptionItemMonthlyFee(it, safeFallback);
      const bill = calcSingleItemBill(billedPrincipal, period);
      const cat = (it.category || '').trim() || `구독 품목 ${idx + 1}`;
      const mod = (it.modelName || '').trim();
      return {
        index: idx + 1,
        category: cat,
        modelName: mod,
        period,
        rawPrincipal,
        principalDiscount,
        billedPrincipal,
        rawMonthlyFee,
        firstMonthCardBill: bill.first,
        subsequentCardBill: bill.sub,
        hasTenWonDifference: billedPrincipal > 0 && bill.first !== bill.sub,
      };
    }
  );

  const p1HiPlus = Math.max(0, Math.round(params.phase1HiPlusMonthly || 0));
  const p2HiPlus = Math.max(
    0,
    Math.round(params.phase2HiPlusMonthly ?? params.phase1HiPlusMonthly ?? 0)
  );
  const cDisc = Math.max(0, Math.round(params.cardDiscount || 0));

  const phaseEndSet = new Set<SubscriptionPeriod>(uniquePeriods);
  if (p1HiPlus !== p2HiPlus && phaseEndSet.has(60)) {
    phaseEndSet.add(36);
  }
  const allPhaseEnds = Array.from(phaseEndSet).sort((a, b) => a - b);
  const hasMultiPhaseBilling = allPhaseEnds.length > 1;

  const firstMonthCardBill = itemRows.reduce(
    (sum, r) => sum + r.firstMonthCardBill,
    0
  );
  const subsequentCardBill = itemRows.reduce(
    (sum, r) => sum + r.subsequentCardBill,
    0
  );

  const p1Benefit = p1HiPlus + cDisc;
  const firstMonthNetFeel = firstMonthCardBill - p1Benefit;
  const subsequentNetFeel = subsequentCardBill - p1Benefit;

  const firstEnd = allPhaseEnds[0] || representativePeriod;
  const phaseRows: SubscriptionFirstMonthPhaseRow[] = [
    {
      key: 'm-1',
      label: '1회차 (첫달)',
      shortLabel: '첫달',
      activeItemCount: itemRows.filter((r) => r.billedPrincipal > 0).length || itemRows.length,
      cardBill: firstMonthCardBill,
      hiPlusMonthly: p1HiPlus,
      cardDiscount: cDisc,
      totalBenefit: p1Benefit,
      netFeel: firstMonthNetFeel,
    },
    {
      key: `m-2-${firstEnd}`,
      label: hasMultiPhaseBilling
        ? `2~${firstEnd}회차 (매월)`
        : `2~${firstEnd}회차 (이후 매월)`,
      shortLabel: hasMultiPhaseBilling ? `2~${firstEnd}회 월` : '이후 월',
      activeItemCount: itemRows.filter((r) => r.period >= firstEnd).length || itemRows.length,
      cardBill: subsequentCardBill,
      hiPlusMonthly: p1HiPlus,
      cardDiscount: cDisc,
      totalBenefit: p1Benefit,
      netFeel: subsequentNetFeel,
    },
  ];

  for (let i = 1; i < allPhaseEnds.length; i++) {
    const startM = allPhaseEnds[i - 1] + 1;
    const endM = allPhaseEnds[i];
    const activeRows = itemRows.filter((r) => r.period >= endM);
    const segBill = activeRows.reduce((s, r) => s + r.subsequentCardBill, 0);
    const segHiPlus = endM <= 36 ? p1HiPlus : p2HiPlus;
    const segBenefit = segHiPlus + cDisc;
    phaseRows.push({
      key: `m-${startM}-${endM}`,
      label: `${startM}~${endM}회차 (매월)`,
      shortLabel: `${startM}~${endM}회 월`,
      activeItemCount: activeRows.length,
      cardBill: segBill,
      hiPlusMonthly: segHiPlus,
      cardDiscount: cDisc,
      totalBenefit: segBenefit,
      netFeel: segBill - segBenefit,
    });
  }

  const lastLaterRow =
    phaseRows.length >= 3 ? phaseRows[phaseRows.length - 1] : null;
  const after36CardBill = lastLaterRow
    ? lastLaterRow.cardBill
    : subsequentCardBill;
  const after36NetFeel = lastLaterRow
    ? lastLaterRow.netFeel
    : subsequentCardBill - (p2HiPlus + cDisc);

  const totalBilledPrincipal = itemRows.reduce(
    (sum, r) => sum + r.billedPrincipal,
    0
  );
  const hasPrincipal = totalBilledPrincipal > 0;
  const hasTenWonDifference =
    hasPrincipal &&
    (firstMonthCardBill !== subsequentCardBill ||
      itemRows.some((r) => r.hasTenWonDifference));

  return {
    hasPrincipal,
    hasTenWonDifference,
    isMixedItemPeriods,
    hasMultiPhaseBilling,
    representativePeriod,
    firstMonthCardBill,
    subsequentCardBill,
    after36CardBill,
    firstMonthNetFeel,
    subsequentNetFeel,
    after36NetFeel,
    phase1HiPlusMonthly: p1HiPlus,
    phase2HiPlusMonthly: p2HiPlus,
    cardDiscount: cDisc,
    itemRows,
    phaseRows,
  };
}

export function calculateSubscriptionPhases(
  items: SubscriptionItem[],
  fallbackPeriod: SubscriptionPeriod = 60,
  hiPlusMonthly = 0,
  cardDiscount = 0,
  subLotteBillingDiscount = 0,
  hiPlusSupportPeriod?: SubscriptionPeriod
): SubscriptionPhaseSegment[] {
  const safeFallback: SubscriptionPeriod = normalizeSubscriptionPeriod(
    fallbackPeriod,
    60
  );
  const list = items || [];
  const validList = list.filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const source = validList.length > 0 ? validList : list;
  const itemPeriods: SubscriptionPeriod[] =
    source.length > 0
      ? source.map((it) => normalizeSubscriptionPeriod(it.period, safeFallback))
      : [safeFallback];
  const uniqueItemPeriods = Array.from(new Set(itemPeriods)).sort((a, b) => a - b);
  const effectivePreedPeriod: SubscriptionPeriod =
    hiPlusSupportPeriod === 36 || hiPlusSupportPeriod === 60
      ? hiPlusSupportPeriod
      : uniqueItemPeriods[uniqueItemPeriods.length - 1] || safeFallback;
  const phaseEndSet = new Set<SubscriptionPeriod>(uniqueItemPeriods);
  if (
    hiPlusMonthly > 0 &&
    effectivePreedPeriod === 36 &&
    phaseEndSet.has(60)
  ) {
    phaseEndSet.add(36);
  }
  const uniquePeriods = Array.from(phaseEndSet).sort((a, b) => a - b);
  const isMixed = uniquePeriods.length > 1;

  const sourcePrincipals = source.map((it) =>
    getSubscriptionItemPrincipal(it, safeFallback)
  );
  const has60 = itemPeriods.some((p) => p === 60);
  const lotteTargetPeriod: SubscriptionPeriod = has60
    ? 60
    : uniquePeriods[uniquePeriods.length - 1] || safeFallback;

  const targetPrincipalSum = sourcePrincipals.reduce(
    (sum, p, idx) => (itemPeriods[idx] === lotteTargetPeriod ? sum + p : sum),
    0
  );
  const targetRawMonthlySum = source.reduce(
    (sum, it, idx) =>
      itemPeriods[idx] === lotteTargetPeriod
        ? sum + getSubscriptionItemMonthlyFee(it, safeFallback)
        : sum,
    0
  );
  const totalSourcePrincipal = sourcePrincipals.reduce((a, b) => a + b, 0);
  const safeTotalPrincipalDisc = Math.max(
    0,
    Math.min(Math.round(subLotteBillingDiscount || 0), totalSourcePrincipal)
  );
  const safeLotteDisc = Math.min(safeTotalPrincipalDisc, targetPrincipalSum);
  const spilloverNonTargetDisc = Math.max(0, safeTotalPrincipalDisc - safeLotteDisc);
  const nonTargetPrincipalSum = Math.max(0, totalSourcePrincipal - targetPrincipalSum);

  // 60개월 포함 시 60개월 품목 합산 계약금에서 우선 차감, 초과분은 단기 품목 원금에서 차감
  const targetBilledMonthlySum =
    safeLotteDisc > 0 && targetPrincipalSum > 0 && lotteTargetPeriod > 0
      ? Math.round(Math.max(0, targetPrincipalSum - safeLotteDisc) / lotteTargetPeriod)
      : targetRawMonthlySum;

  let prevEnd = 0;
  return uniquePeriods.map((endMonth) => {
    const startMonth = prevEnd + 1;
    const months = Math.max(1, endMonth - prevEnd);
    const activeIndices: number[] = [];
    source.forEach((it, idx) => {
      if (normalizeSubscriptionPeriod(it.period, safeFallback) >= endMonth) {
        activeIndices.push(idx);
      }
    });
    const endedItemCount = Math.max(0, source.length - activeIndices.length);
    const rawBaseMonthly = activeIndices.reduce(
      (sum, idx) => sum + getSubscriptionItemMonthlyFee(source[idx], safeFallback),
      0
    );
    const nonTargetActiveMonthly = activeIndices.reduce(
      (sum, idx) =>
        itemPeriods[idx] !== lotteTargetPeriod
          ? sum + getSubscriptionItemMonthlyFee(source[idx], safeFallback)
          : sum,
      0
    );
    const hasActiveTargetItems = activeIndices.some(
      (idx) => itemPeriods[idx] === lotteTargetPeriod
    );
    const nonTargetPeriod = uniquePeriods[0] || 36;
    const adjustedNonTargetMonthly =
      spilloverNonTargetDisc > 0 && nonTargetActiveMonthly > 0 && nonTargetPrincipalSum > 0
        ? Math.round(Math.max(0, nonTargetPrincipalSum - spilloverNonTargetDisc) / nonTargetPeriod)
        : nonTargetActiveMonthly;
    const baseMonthly =
      safeTotalPrincipalDisc <= 0
        ? rawBaseMonthly
        : adjustedNonTargetMonthly + (hasActiveTargetItems ? targetBilledMonthlySum : 0);

    const segHiPlusMonthly =
      endMonth <= effectivePreedPeriod ? hiPlusMonthly : 0;
    const rawAfterPreed = baseMonthly - segHiPlusMonthly;
    const effectiveAfterPreed = Math.max(0, rawAfterPreed);
    const surplusAfterPreed = Math.max(0, -rawAfterPreed);

    const rawFinalMonthly = baseMonthly - segHiPlusMonthly - cardDiscount;
    const effectiveFinalMonthly = Math.max(0, rawFinalMonthly);
    const surplusFinalMonthly = Math.max(0, -rawFinalMonthly);

    prevEnd = endMonth;

    return {
      key: `phase-${startMonth}-${endMonth}`,
      startMonth,
      endMonth,
      months,
      label: isMixed ? `${startMonth}~${endMonth}개월차` : `${endMonth}개월`,
      activeItemCount: activeIndices.length,
      endedItemCount,
      rawBaseMonthly,
      baseMonthly,
      hiPlusMonthly: segHiPlusMonthly,
      rawAfterPreed,
      effectiveAfterPreed,
      surplusAfterPreed,
      cardDiscount,
      rawFinalMonthly,
      effectiveFinalMonthly,
      surplusFinalMonthly,
    };
  });
}

export function recommendCardSpendHiPlusCounts(
  targetMinSpend: number,
  maxAccounts: number = MAX_FREED_ACCOUNTS
): HiPlusCounts | null {
  if (
    !Number.isFinite(targetMinSpend) ||
    targetMinSpend <= 0 ||
    maxAccounts <= 0 ||
    targetMinSpend > maxAccounts * 60000
  ) {
    return null;
  }

  if (targetMinSpend === 300000 && maxAccounts >= 6) {
    return { hi72: 0, hi90: 6, hi108: 0 };
  }

  let best: {
    counts: HiPlusCounts;
    overshoot: number;
    totalAcc: number;
    nonZeroTypes: number;
  } | null = null;

  for (let c108 = 0; c108 <= maxAccounts; c108++) {
    for (let c90 = 0; c90 <= maxAccounts - c108; c90++) {
      for (let c72 = 0; c72 <= maxAccounts - c108 - c90; c72++) {
        const totalAcc = c72 + c90 + c108;
        if (totalAcc === 0) continue;
        const deposit = c72 * 40000 + c90 * 50000 + c108 * 60000;
        if (deposit < targetMinSpend) continue;
        const overshoot = deposit - targetMinSpend;
        const nonZeroTypes =
          (c72 > 0 ? 1 : 0) + (c90 > 0 ? 1 : 0) + (c108 > 0 ? 1 : 0);
        if (
          !best ||
          overshoot < best.overshoot ||
          (overshoot === best.overshoot && nonZeroTypes < best.nonZeroTypes) ||
          (overshoot === best.overshoot &&
            nonZeroTypes === best.nonZeroTypes &&
            totalAcc < best.totalAcc)
        ) {
          best = {
            counts: { hi72: c72, hi90: c90, hi108: c108 },
            overshoot,
            totalAcc,
            nonZeroTypes,
          };
        }
      }
    }
  }

  return best ? best.counts : null;
}

export function calculateSubscriptionSummary(planData: GeneralPlanData) {
  const items = planData.items || [];
  const validItems = items.filter(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
  const displayItems = validItems.length > 0 ? validItems : items;

  const fallbackPeriod: SubscriptionPeriod = normalizeSubscriptionPeriod(
    planData.subscriptionPeriod,
    60
  );
  const periodInfo = getSubscriptionPeriodSummary(items, fallbackPeriod);
  const period: SubscriptionPeriod = periodInfo.representativePeriod;
  const representativePeriod: SubscriptionPeriod =
    periodInfo.representativePeriod;
  const periodLabel = periodInfo.periodLabel;
  const isMixedPeriod = periodInfo.isMixedPeriod;

  const validSubNames = items
    .map((it) => {
      const cat = (it.category || '').trim();
      const mod = (it.modelName || '').trim();
      if (!cat && !mod) return '';
      const itemPeriod = normalizeSubscriptionPeriod(it.period, fallbackPeriod);
      if (cat && mod) return `${cat}(${mod}·${itemPeriod}M)`;
      return `${cat || mod}(${itemPeriod}M)`;
    })
    .filter(Boolean);

  const rawTotalBaseMonthly = periodInfo.totalBaseMonthly;
  const totalPrincipal = periodInfo.totalPrincipal;

  const normalizedSelectedCardId = normalizeAffiliateCardId(
    planData.selectedCardId
  );
  const currentCard = AFFILIATE_CARDS.find(
    (c) => c.id === normalizedSelectedCardId
  );
  const normalizedSelectedTierId = normalizeSelectedCardTierId(
    normalizedSelectedCardId,
    planData.selectedCardTierId
  );
  const currentCardTier = currentCard?.tiers.find(
    (t) => t.id === normalizedSelectedTierId
  );
  const cardDiscount = currentCardTier?.monthlyDiscount || 0;

  const requestedPreedPeriod: SubscriptionPeriod =
    planData.hiPlusSupportPeriod === 36 ? 36 : 60;
  const effectiveHiPlusPeriod: SubscriptionPeriod =
    representativePeriod === 36 ? 36 : requestedPreedPeriod;

  const hiSummary = calculateHiPlusSummary(
    planData.hiPlusCounts || { hi72: 0, hi90: 0, hi108: 0 },
    effectiveHiPlusPeriod,
    Boolean(planData.hideSubPreed)
  );
  const hiPlusMonthly = hiSummary.monthlyHiPlusSupport;

  const hiPlusPayoutMethod = normalizeHiPlusPayoutMethod(
    planData.hiPlusPayoutMethod
  );
  const hasActiveSubPreed = !planData.hideSubPreed && hiSummary.totalAccounts > 0;
  const countPreedTowardCardSpend = hasActiveSubPreed
    ? true
    : Boolean(planData.countPreedTowardCardSpend ?? true);
  const targetCardMinSpend = currentCardTier?.minSpendAmount || 0;
  const recognizedPreedSpend = hasActiveSubPreed
    ? hiSummary.totalMonthlyDeposit
    : 0;
  const additionalCardSpendNeeded = Math.max(
    0,
    targetCardMinSpend - recognizedPreedSpend
  );

  const rawSubInstantDiscount = Math.max(
    0,
    Math.round(Number(planData.subInstantDiscount) || 0)
  );
  const effectiveSubInstantDiscount = Math.min(rawSubInstantDiscount, totalPrincipal);
  const subInstantDiscount =
    totalPrincipal > 0 ? effectiveSubInstantDiscount : rawSubInstantDiscount;

  // 선납(Prepayment) 7% 즉시할인 및 실제 선납 결제금액 (1원 단위 정밀 산출)
  const subPrepayCardType = normalizeSubPrepayCardType(planData.subPrepayCardType);
  const maxPrepayAllowed =
    totalPrincipal > 0
      ? Math.max(0, totalPrincipal - effectiveSubInstantDiscount)
      : undefined;
  const prepayMeta = calculateSubPrepayMeta(
    planData.subPrepayAmount,
    maxPrepayAllowed
  );
  const subPrepayAmount = prepayMeta.subPrepayAmount;
  const subPrepayDiscount = prepayMeta.subPrepayDiscount;
  const subActualPrepayPaid = prepayMeta.subActualPrepayPaid;

  // 300만원 이상 금액대 캐시백: 선납 결제카드(멤버스·삼성·신한·국민) 또는 STEP 3(멤버스·삼성·신한) 선택 시 7% 즉시할인 차감 후 고객 실제 선납 납부금액(subActualPrepayPaid) 300만원 이상 기준 1회 자동 산출
  const isPrepayTierCashbackCard =
    isPrepayTierCashbackEligibleCard(subPrepayCardType);
  const isStep3TierCashbackCard = isSubTierCashbackEligibleCard(
    normalizedSelectedCardId
  );
  const isTierCashbackCard =
    isPrepayTierCashbackCard || isStep3TierCashbackCard;
  const autoSubTierCashback = calculateAutoSubscriptionTierCashback(
    subActualPrepayPaid,
    normalizedSelectedCardId,
    subPrepayCardType
  );
  const subTierCashback = isTierCashbackCard
    ? planData.subAutoTierCashback !== false
      ? autoSubTierCashback
      : Math.max(0, Number(planData.subManualTierCashback) || 0)
    : 0;
  const subExtraCashback = Math.max(0, Number(planData.subExtraCashback) || 0);
  const totalSubCashback = subTierCashback + subExtraCashback;

  const subLotteBilling5p =
    isLotteClassCardId(normalizedSelectedCardId) &&
    Boolean(planData.subLotteBilling5p);
  const lotte5pMeta = getSubLotteBilling5pMeta(
    items,
    fallbackPeriod,
    normalizedSelectedCardId,
    subLotteBilling5p,
    effectiveSubInstantDiscount,
    subPrepayAmount
  );
  const subLotteTargetPeriod = lotte5pMeta.targetPeriod;
  const subLotteEligiblePrincipal = lotte5pMeta.eligiblePrincipal;
  const subLotteBillingDiscount = lotte5pMeta.discountAmount;

  const subPrincipalDiscount = Math.min(
    totalPrincipal,
    effectiveSubInstantDiscount + subLotteBillingDiscount
  );
  const totalMonthlyPrincipalReduction = Math.min(
    totalPrincipal,
    subPrincipalDiscount + subPrepayAmount
  );
  const billedPrincipal = Math.max(
    0,
    totalPrincipal - totalMonthlyPrincipalReduction
  );

  const isPreed36On60Sub =
    hasActiveSubPreed &&
    representativePeriod === 60 &&
    effectiveHiPlusPeriod === 36;
  const hasMultiPhaseFeel = isMixedPeriod || isPreed36On60Sub;

  const phaseSegments = calculateSubscriptionPhases(
    items,
    fallbackPeriod,
    hiPlusMonthly,
    cardDiscount,
    totalMonthlyPrincipalReduction,
    effectiveHiPlusPeriod
  );

  const firstMonthBillingMeta = calculateSubscriptionFirstMonthBillingMeta({
    items,
    fallbackPeriod,
    subPrincipalDiscount: totalMonthlyPrincipalReduction,
    phase1HiPlusMonthly: hiPlusMonthly,
    phase2HiPlusMonthly: isPreed36On60Sub ? 0 : hiPlusMonthly,
    cardDiscount,
  });

  const billedBaseMonthly =
    totalMonthlyPrincipalReduction > 0
      ? isMixedPeriod
        ? phaseSegments[0]?.baseMonthly ?? rawTotalBaseMonthly
        : representativePeriod > 0
        ? Math.round(billedPrincipal / representativePeriod)
        : rawTotalBaseMonthly
      : rawTotalBaseMonthly;

  const totalBaseMonthly = billedBaseMonthly;
  const subLotteMonthlyDiscount = Math.max(
    0,
    rawTotalBaseMonthly - billedBaseMonthly
  );

  const monthlyCashbackEquiv = 0;

  const baseMonthlyAfterPreed = totalBaseMonthly - hiPlusMonthly;
  const displayMonthlyAfterPreed = Math.max(0, baseMonthlyAfterPreed);
  const surplusMonthlyAfterPreed = Math.max(0, -baseMonthlyAfterPreed);

  const monthlyBillingAfterCardAndHiPlus =
    totalBaseMonthly - cardDiscount - hiPlusMonthly;

  const finalMonthlyFee = monthlyBillingAfterCardAndHiPlus;

  const totalMonthlyDiscountOverTerm =
    hasMultiPhaseFeel && phaseSegments.length >= 2
      ? phaseSegments.reduce(
          (acc, seg) => acc + (seg.hiPlusMonthly + seg.cardDiscount) * seg.months,
          0
        )
      : cardDiscount * representativePeriod +
        hiPlusMonthly * effectiveHiPlusPeriod;

  const monthlyTermNetTotal = billedPrincipal - totalMonthlyDiscountOverTerm;
  const totalTermBillingBeforeCashback =
    monthlyTermNetTotal + subActualPrepayPaid;

  const finalTotalFee = totalTermBillingBeforeCashback - totalSubCashback;
  const totalSubBenefit = totalPrincipal - finalTotalFee;

  const totalTermSurplus =
    finalTotalFee < 0
      ? Math.abs(finalTotalFee)
      : !isMixedPeriod && finalMonthlyFee < 0
      ? Math.abs(finalMonthlyFee) * representativePeriod
      : phaseSegments.reduce(
          (acc, seg) => acc + seg.surplusFinalMonthly * seg.months,
          0
        );

  const hasSubData =
    rawTotalBaseMonthly > 0 ||
    totalPrincipal > 0 ||
    subPrepayAmount > 0 ||
    items.some(
      (it) =>
        (it.category || '').trim() !== '' || (it.modelName || '').trim() !== ''
    );

  return {
    displayItems,
    validSubNames,
    period,
    representativePeriod,
    periodLabel,
    isMixedPeriod,
    isPreed36On60Sub,
    hasMultiPhaseFeel,
    hiPlusSupportPeriod: effectiveHiPlusPeriod,
    effectiveHiPlusPeriod,
    firstMonthBillingMeta,
    subscriptionPeriod: representativePeriod,
    rawTotalBaseMonthly,
    billedBaseMonthly,
    totalBaseMonthly,
    totalMonthlyFee: totalBaseMonthly,
    totalPrincipal,
    billedPrincipal,
    subLotteMonthlyDiscount,
    currentCard,
    currentCardTier,
    cardDiscount,
    hiSummary,
    hiPlusMonthly,
    baseMonthlyAfterPreed,
    displayMonthlyAfterPreed,
    surplusMonthlyAfterPreed,
    phaseSegments,
    hiPlusPayoutMethod,
    countPreedTowardCardSpend,
    targetCardMinSpend,
    recognizedPreedSpend,
    additionalCardSpendNeeded,
    isTierCashbackCard,
    isPrepayTierCashbackCard,
    isStep3TierCashbackCard,
    autoSubTierCashback,
    subTierCashback,
    subExtraCashback,
    subInstantDiscount,
    subPrincipalDiscount,
    totalMonthlyPrincipalReduction,
    subPrepayAmount,
    subPrepayDiscount,
    subActualPrepayPaid,
    subPrepayCardType,
    totalSubCashback,
    subLotteBilling5p,
    subLotteTargetPeriod,
    subLotteEligiblePrincipal,
    subLotteBillingDiscount,
    monthlyCashbackEquiv,
    monthlyBillingAfterCardAndHiPlus,
    totalMonthlyDiscountOverTerm,
    monthlyTermNetTotal,
    totalTermBillingBeforeCashback,
    finalMonthlyFee,
    finalTotalFee,
    totalTermSurplus,
    totalSubBenefit,
    hasSubData,
  };
}

export interface ResolvedPlanSummaryEntry {
  planNum: number;
  data: GeneralPlanData;
  genSummary: ReturnType<typeof calculateGeneralPurchaseSummary>;
  subSummary: ReturnType<typeof calculateSubscriptionSummary>;
  hasGen: boolean;
  hasSub: boolean;
  hasData: boolean;
}

export function getAllGeneralPlanSummaries(
  state: ProposalState
): ResolvedPlanSummaryEntry[] {
  const plans = resolveGeneralPlansFromState(state);
  return plans.map((data, idx) => {
    const genSummary = calculateGeneralPurchaseSummary(data);
    const subSummary = calculateSubscriptionSummary(data);
    const hasGen =
      genSummary.sum > 0 ||
      data.generalItems.some(
        (it) =>
          (it.category || '').trim() !== '' ||
          (it.modelName || '').trim() !== ''
      );
    const hasSub = subSummary.hasSubData;
    const hasData =
      state.quoteMode === 'general'
        ? hasGen
        : state.quoteMode === 'subscription'
        ? hasSub
        : hasGen || hasSub;

    return {
      planNum: idx + 1,
      data,
      genSummary,
      subSummary,
      hasGen,
      hasSub,
      hasData,
    };
  });
}

export function getModePlanSummaries(
  state: ProposalState,
  mode: QuoteMode
): ResolvedPlanSummaryEntry[] {
  const plans = resolveModePlansFromState(state, mode);
  return plans.map((data, idx) => {
    const genSummary = calculateGeneralPurchaseSummary(data);
    const subSummary = calculateSubscriptionSummary(data);
    const hasGen =
      genSummary.sum > 0 ||
      data.generalItems.some(
        (it) =>
          (it.category || '').trim() !== '' ||
          (it.modelName || '').trim() !== ''
      );
    const hasSub = subSummary.hasSubData;
    const hasData =
      mode === 'general'
        ? hasGen
        : mode === 'subscription'
        ? hasSub
        : hasGen || hasSub;

    return {
      planNum: idx + 1,
      data,
      genSummary,
      subSummary,
      hasGen,
      hasSub,
      hasData,
    };
  });
}

export function getGeneralPlan1And2Summaries(state: ProposalState) {
  const allPlans = getAllGeneralPlanSummaries(state);
  const mode: QuoteMode = state.quoteMode || 'general';
  const emptyPlan2 = createEmptyGeneralPlanData(mode, 2);

  const p1 = allPlans[0];
  const p2 = allPlans[1];

  const plan1Data = p1
    ? p1.data
    : extractGeneralPlanData(state.generalPlan1 || state);
  const plan2Data = p2
    ? p2.data
    : state.generalPlan2
    ? extractGeneralPlanData(state.generalPlan2)
    : emptyPlan2;

  const plan1Summary = p1
    ? p1.genSummary
    : calculateGeneralPurchaseSummary(plan1Data);
  const plan2Summary = p2
    ? p2.genSummary
    : calculateGeneralPurchaseSummary(plan2Data);

  const plan1SubSummary = p1
    ? p1.subSummary
    : calculateSubscriptionSummary(plan1Data);
  const plan2SubSummary = p2
    ? p2.subSummary
    : calculateSubscriptionSummary(plan2Data);

  const hasPlan1Data = p1 ? p1.hasData : false;
  const hasPlan2Data = p2 ? p2.hasData : false;

  const validPlansCount = allPlans.filter((p) => p.hasData).length;
  const hasMultiplePlans =
    allPlans.length >= 2 &&
    (validPlansCount >= 2 || (Number(state.activeGeneralPlan) || 1) > 1);

  return {
    plan1Data,
    plan2Data,
    plan1Summary,
    plan2Summary,
    plan1SubSummary,
    plan2SubSummary,
    hasPlan1Data,
    hasPlan2Data,
    allPlans,
    totalPlanCount: allPlans.length,
    validPlansCount,
    hasMultiplePlans,
  };
}

// ==================== 구독구매 타입 ====================
export const SUB_CARE_OPTIONS = [
  '방문케어 (전문가 점검·교체)',
  '셀프케어 (필터·소모품 정기배송)',
  '케어없음 (자가관리)',
];

export interface SubscriptionItem {
  id: string;
  category: string;
  modelName: string;
  modelCode?: string;
  monthlyFee: number;
  period?: SubscriptionPeriod;
  careService: string;
  careType?: string;
  warrantyType?: string;
  cardName?: string;
  contractAmount?: number;
  imageUrl?: string;
  keySpecs?: string[];
  onlineLowestPrice?: number;
  visualKind?: ProductVisualKind;
}

export type AffiliateCardId =
  | 'woori'
  | 'lotte'
  | 'lotte_class'
  | 'lotte_members'
  | 'samsung'
  | 'shinhan'
  | 'none';

export interface CardTier {
  id: string;
  minSpendLabel: string;
  minSpendShort: string;
  minSpendAmount: number;
  monthlyDiscount: number;
}

export interface AffiliateCardSpec {
  id: AffiliateCardId;
  name: string;
  shortName: string;
  benefitType: '청구할인' | '캐시백(현금입금)' | '캐시백' | '미적용';
  tiers: CardTier[];
}

export function getSubCardBenefitLabel(
  card?: { id?: string; benefitType?: string } | null
): '캐시백(현금입금)' | '청구할인' {
  if (
    card?.benefitType === '캐시백(현금입금)' ||
    card?.benefitType === '캐시백' ||
    card?.id === 'lotte' ||
    card?.id === 'lotte_class' ||
    card?.id === 'lotte_members' ||
    card?.id === 'shinhan'
  ) {
    return '캐시백(현금입금)';
  }
  return '청구할인';
}

export type HiPlusPayoutMethod = 'card_bank' | 'card_bill' | 'bank_bank';

export interface HiPlusPayoutOptionSpec {
  id: HiPlusPayoutMethod;
  title: string;
  shortTitle: string;
  desc: string;
}

export const HI_PLUS_PAYOUT_OPTIONS: HiPlusPayoutOptionSpec[] = [
  {
    id: 'card_bank',
    title: '카드납 + 통장 입금',
    shortTitle: '카드납 · 통장입금',
    desc: '제휴카드로 월 납입금 자동이체(카드 사용실적 자동 포함) · 월 지원금은 고객 계좌로 입금',
  },
];

export function normalizeHiPlusPayoutMethod(
  _raw?: unknown
): HiPlusPayoutMethod {
  return 'card_bank';
}

export type HiPlusKey = 'hi72' | 'hi90' | 'hi108';

export interface HiPlusCounts {
  hi72: number;
  hi90: number;
  hi108: number;
}

export interface HiPlusPlanSpec {
  id: HiPlusKey;
  name: string;
  buttonLabel: string;
  planCode: string; // '72' | '90' | '108'
  totalSupport: number; // 720,000 | 900,000 | 1,080,000
  monthlySupport36: number; // 20,000 | 25,000 | 30,000
  monthlySupport48?: number; // 15,000 | 18,750 | 22,500
  monthlySupport60: number; // 12,000 | 15,000 | 18,000
  monthlyDeposit1to90: number; // 40,000 | 50,000 | 60,000
  depositMonths: number; // 90 (1~90회차 정기 납입)
  deferMonths: number; // 30 (90회 완납 후 91~120개월차 월 0원 거치)
  maturityRefund: number; // 3,600,000 | 4,500,000 | 5,400,000 (120개월 만기 100% 환급 원금)
}

export interface ProposalState {
  quoteMode: QuoteMode;
  compareModes?: QuoteMode[];
  modeConfigs?: {
    general?: GeneralPlanData;
    subscription?: GeneralPlanData;
    hybrid?: GeneralPlanData;
  };
  modePlans?: {
    general?: GeneralPlanData[];
    subscription?: GeneralPlanData[];
    hybrid?: GeneralPlanData[];
  };
  modeActivePlans?: {
    general?: number;
    subscription?: number;
    hybrid?: number;
  };

  // 다중 견적안 상태 (1안 ~ 최대 6안, 하위호환 generalPlan1/generalPlan2 동기화)
  activeGeneralPlan: number;
  generalPlan1: GeneralPlanData;
  generalPlan2: GeneralPlanData;
  generalPlans?: GeneralPlanData[];

  generalItems: GeneralPurchaseItem[];
  generalCardType: GeneralCardType;
  instantDiscount: number;
  earnedPoints: number;
  pointUsed: number;
  autoTierCashback: boolean;
  manualTierCashback: number;
  extraCashback: number;
  extraBenefits: GeneralExtraBenefitItem[];
  generalHiPreedCounts: GeneralHiPreedCounts;
  hideHiPreed?: boolean;

  // 구독구매 상태
  items: SubscriptionItem[];
  subscriptionPeriod: SubscriptionPeriod;
  careService: string;
  warrantyType?: string;
  warrantyYears: 3 | 5;
  allCare: boolean;
  selectedCardId: AffiliateCardId;
  selectedCardTierId: string;
  hiPlusCounts: HiPlusCounts;
  hiPlusSupportPeriod?: SubscriptionPeriod;
  hideSubPreed?: boolean;
  hiPlusPayoutMethod?: HiPlusPayoutMethod;
  countPreedTowardCardSpend?: boolean;
  subAutoTierCashback?: boolean;
  subManualTierCashback?: number;
  subExtraCashback?: number;
  subInstantDiscount?: number;
  subLotteBilling5p?: boolean;
  subPrepayAmount?: number;
  subPrepayCardType?: SubPrepayCardType;
  showOnlinePriceComparison?: boolean;
  showSubOnlinePriceComparison?: boolean;
}

export const MAX_HI_PLUS_ACCOUNTS = MAX_FREED_ACCOUNTS;

/**
 * [매장 제휴카드 월 혜택 단가표 유지보수 안내]
 * - 카드사 월별 프로모션에 따라 아래 tiers의 monthlyDiscount / minSpendAmount 값만 갱신하면
 *   전체 계산식·제안서·공유뷰어에 일괄 반영됩니다.
 */
export const AFFILIATE_CARDS: AffiliateCardSpec[] = [
  {
    id: 'woori',
    name: '우리 제휴카드',
    shortName: '우리 제휴카드',
    benefitType: '청구할인',
    tiers: [
      { id: 'woori-30', minSpendLabel: '전월 실적 30만원 이상', minSpendShort: '30만원', minSpendAmount: 300000, monthlyDiscount: 18000 },
      { id: 'woori-70', minSpendLabel: '전월 실적 70만원 이상', minSpendShort: '70만원', minSpendAmount: 700000, monthlyDiscount: 20000 },
      { id: 'woori-120', minSpendLabel: '전월 실적 120만원 이상', minSpendShort: '120만원', minSpendAmount: 1200000, monthlyDiscount: 22000 },
    ],
  },
  {
    id: 'lotte',
    name: '롯데 클래스 제휴카드',
    shortName: '롯데 클래스',
    benefitType: '캐시백(현금입금)',
    tiers: [
      { id: 'lotte-30', minSpendLabel: '전월 실적 30만원 이상', minSpendShort: '30만원', minSpendAmount: 300000, monthlyDiscount: 18000 },
      { id: 'lotte-70', minSpendLabel: '전월 실적 70만원 이상', minSpendShort: '70만원', minSpendAmount: 700000, monthlyDiscount: 20000 },
      { id: 'lotte-150', minSpendLabel: '전월 실적 150만원 이상', minSpendShort: '150만원', minSpendAmount: 1500000, monthlyDiscount: 22000 },
    ],
  },
  {
    id: 'lotte_members',
    name: '롯데 멤버스 제휴카드',
    shortName: '롯데 멤버스',
    benefitType: '캐시백(현금입금)',
    tiers: [],
  },
  {
    id: 'samsung',
    name: '삼성 제휴카드',
    shortName: '삼성 제휴카드',
    benefitType: '청구할인',
    tiers: [
      { id: 'samsung-30', minSpendLabel: '전월 실적 30만원 이상', minSpendShort: '30만원', minSpendAmount: 300000, monthlyDiscount: 13000 },
      { id: 'samsung-70', minSpendLabel: '전월 실적 70만원 이상', minSpendShort: '70만원', minSpendAmount: 700000, monthlyDiscount: 17000 },
      { id: 'samsung-150', minSpendLabel: '전월 실적 150만원 이상', minSpendShort: '150만원', minSpendAmount: 1500000, monthlyDiscount: 20000 },
    ],
  },
  {
    id: 'shinhan',
    name: '신한 제휴카드',
    shortName: '신한 제휴카드',
    benefitType: '캐시백(현금입금)',
    tiers: [
      { id: 'shinhan-50', minSpendLabel: '전월 실적 50만원 이상', minSpendShort: '50만원', minSpendAmount: 500000, monthlyDiscount: 10000 },
      { id: 'shinhan-100', minSpendLabel: '전월 실적 100만원 이상', minSpendShort: '100만원', minSpendAmount: 1000000, monthlyDiscount: 20000 },
      { id: 'shinhan-200', minSpendLabel: '전월 실적 200만원 이상', minSpendShort: '200만원', minSpendAmount: 2000000, monthlyDiscount: 30000 },
    ],
  },
];

export const HI_PLUS_PLANS: HiPlusPlanSpec[] = [
  {
    id: 'hi72',
    name: 'Hi구독플러스 72',
    buttonLabel: 'Hi구독플러스 72',
    planCode: '72',
    totalSupport: 720000,
    monthlySupport36: 20000,
    monthlySupport48: 15000,
    monthlySupport60: 12000,
    monthlyDeposit1to90: 40000,
    depositMonths: 90,
    deferMonths: 30,
    maturityRefund: 3600000,
  },
  {
    id: 'hi90',
    name: 'Hi구독플러스 90',
    buttonLabel: 'Hi구독플러스 90',
    planCode: '90',
    totalSupport: 900000,
    monthlySupport36: 25000,
    monthlySupport48: 18750,
    monthlySupport60: 15000,
    monthlyDeposit1to90: 50000,
    depositMonths: 90,
    deferMonths: 30,
    maturityRefund: 4500000,
  },
  {
    id: 'hi108',
    name: 'Hi구독플러스 108',
    buttonLabel: 'Hi구독플러스 108',
    planCode: '108',
    totalSupport: 1080000,
    monthlySupport36: 30000,
    monthlySupport48: 22500,
    monthlySupport60: 18000,
    monthlyDeposit1to90: 60000,
    depositMonths: 90,
    deferMonths: 30,
    maturityRefund: 5400000,
  },
];

export function getHiPlusUnitMonthlySupport(
  plan: HiPlusPlanSpec,
  period: number
): number {
  if (period === 36) return plan.monthlySupport36;
  if (period === 48 && typeof plan.monthlySupport48 === 'number') {
    return plan.monthlySupport48;
  }
  if (period === 60) return plan.monthlySupport60;
  if (Number.isFinite(period) && period > 0) {
    return Math.round(plan.totalSupport / period);
  }
  return plan.monthlySupport60;
}

export function calculateHiPlusSummary(
  counts: HiPlusCounts,
  period: number,
  hidden = false
) {
  if (hidden) {
    return {
      totalAccounts: 0,
      monthlyHiPlusSupport: 0,
      totalHiPlusSupport: 0,
      totalMonthlyDeposit: 0,
      totalMaturityRefund: 0,
      comboLabel: '',
      comboParts: [] as string[],
      activePlans: [] as {
        plan: HiPlusPlanSpec;
        count: number;
        monthlySupport: number;
        totalSupport: number;
      }[],
    };
  }
  const safeCounts = counts || { hi72: 0, hi90: 0, hi108: 0 };
  const totalAccounts =
    (safeCounts.hi72 || 0) + (safeCounts.hi90 || 0) + (safeCounts.hi108 || 0);

  const monthlyHiPlusSupport = HI_PLUS_PLANS.reduce((sum, plan) => {
    const count = safeCounts[plan.id] || 0;
    const unitMonthly = getHiPlusUnitMonthlySupport(plan, period);
    return sum + count * unitMonthly;
  }, 0);

  const totalHiPlusSupport = HI_PLUS_PLANS.reduce((sum, plan) => {
    const count = safeCounts[plan.id] || 0;
    return sum + count * plan.totalSupport;
  }, 0);

  const totalMonthlyDeposit = HI_PLUS_PLANS.reduce((sum, plan) => {
    const count = safeCounts[plan.id] || 0;
    return sum + count * plan.monthlyDeposit1to90;
  }, 0);

  const totalMaturityRefund = HI_PLUS_PLANS.reduce((sum, plan) => {
    const count = safeCounts[plan.id] || 0;
    return sum + count * plan.maturityRefund;
  }, 0);

  const comboParts: string[] = [];
  const activePlans: {
    plan: HiPlusPlanSpec;
    count: number;
    monthlySupport: number;
    totalSupport: number;
  }[] = [];

  HI_PLUS_PLANS.forEach((plan) => {
    const count = safeCounts[plan.id] || 0;
    if (count > 0) {
      const unitMonthly = getHiPlusUnitMonthlySupport(plan, period);
      comboParts.push(`${plan.name} × ${count}구좌`);
      activePlans.push({
        plan,
        count,
        monthlySupport: unitMonthly,
        totalSupport: plan.totalSupport * count,
      });
    }
  });

  const comboLabel = comboParts.join(' + ');

  return {
    totalAccounts,
    monthlyHiPlusSupport,
    totalHiPlusSupport,
    totalMonthlyDeposit,
    totalMaturityRefund,
    comboLabel,
    comboParts,
    activePlans,
  };
}

export function getActiveCompareModes(state: ProposalState): QuoteMode[] {
  const raw = Array.isArray(state.compareModes) ? state.compareModes : [];
  const valid = raw.filter(
    (m): m is QuoteMode =>
      m === 'general' || m === 'subscription' || m === 'hybrid'
  );
  const unique = Array.from(new Set(valid));
  if (unique.length >= 2) {
    const order: QuoteMode[] = ['general', 'subscription', 'hybrid'];
    return order.filter((m) => unique.includes(m));
  }
  return [state.quoteMode];
}

export function hasMeaningfulGeneralItems(
  data?: GeneralPlanData | null
): boolean {
  if (!data || !Array.isArray(data.generalItems)) return false;
  return data.generalItems.some(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.unitPrice) || 0) > 0
  );
}

export function hasMeaningfulSubItems(data?: GeneralPlanData | null): boolean {
  if (!data || !Array.isArray(data.items)) return false;
  return data.items.some(
    (it) =>
      (it.category || '').trim() !== '' ||
      (it.modelName || '').trim() !== '' ||
      (Number(it.monthlyFee) || 0) > 0 ||
      (Number(it.contractAmount) || 0) > 0
  );
}

export function resolveComparisonModePlanData(
  state: ProposalState,
  mode: QuoteMode
): GeneralPlanData {
  const liveData = extractGeneralPlanData(state);
  if (state.quoteMode === mode) {
    return liveData;
  }
  const rawModePlans = state.modePlans?.[mode];
  const activeModePlanIdx = Math.max(
    0,
    Math.min(
      (Array.isArray(rawModePlans) ? rawModePlans.length : 1) - 1,
      Math.floor(Number(state.modeActivePlans?.[mode]) || 1) - 1
    )
  );
  const fromModePlans =
    Array.isArray(rawModePlans) &&
    rawModePlans.length > 0 &&
    (rawModePlans.length >= 2 ||
      rawModePlans.some((p) => hasPlanMeaningfulContentForMode(p, mode)))
      ? extractGeneralPlanData(rawModePlans[activeModePlanIdx] || rawModePlans[0])
      : null;
  const configured =
    fromModePlans ||
    (state.modeConfigs?.[mode]
      ? extractGeneralPlanData(state.modeConfigs[mode]!)
      : null);

  const genFallback =
    state.quoteMode === 'general' || hasMeaningfulGeneralItems(liveData)
      ? liveData
      : state.modeConfigs?.general &&
        hasMeaningfulGeneralItems(state.modeConfigs.general)
      ? extractGeneralPlanData(state.modeConfigs.general)
      : state.modeConfigs?.hybrid &&
        hasMeaningfulGeneralItems(state.modeConfigs.hybrid)
      ? extractGeneralPlanData(state.modeConfigs.hybrid)
      : liveData;

  const subFallback =
    state.quoteMode === 'subscription' || hasMeaningfulSubItems(liveData)
      ? liveData
      : state.modeConfigs?.subscription &&
        hasMeaningfulSubItems(state.modeConfigs.subscription)
      ? extractGeneralPlanData(state.modeConfigs.subscription)
      : state.modeConfigs?.hybrid &&
        hasMeaningfulSubItems(state.modeConfigs.hybrid)
      ? extractGeneralPlanData(state.modeConfigs.hybrid)
      : liveData;

  if (!configured) {
    return {
      ...liveData,
      generalItems: genFallback.generalItems,
      generalCardType: genFallback.generalCardType,
      instantDiscount: genFallback.instantDiscount,
      earnedPoints: genFallback.earnedPoints,
      pointUsed: genFallback.pointUsed,
      autoTierCashback: genFallback.autoTierCashback,
      manualTierCashback: genFallback.manualTierCashback,
      extraCashback: genFallback.extraCashback,
      extraBenefits: genFallback.extraBenefits,
      generalHiPreedCounts: genFallback.generalHiPreedCounts,
      hideHiPreed: genFallback.hideHiPreed,
      items: subFallback.items,
      subscriptionPeriod: subFallback.subscriptionPeriod,
      careService: subFallback.careService,
      warrantyType: subFallback.warrantyType,
      warrantyYears: subFallback.warrantyYears,
      allCare: subFallback.allCare,
      selectedCardId: subFallback.selectedCardId,
      selectedCardTierId: subFallback.selectedCardTierId,
      hiPlusCounts: subFallback.hiPlusCounts,
      hiPlusSupportPeriod: subFallback.hiPlusSupportPeriod,
      hideSubPreed: subFallback.hideSubPreed,
      hiPlusPayoutMethod: subFallback.hiPlusPayoutMethod,
      countPreedTowardCardSpend: subFallback.countPreedTowardCardSpend,
      subAutoTierCashback: subFallback.subAutoTierCashback,
      subManualTierCashback: subFallback.subManualTierCashback,
      subExtraCashback: subFallback.subExtraCashback,
      subInstantDiscount: subFallback.subInstantDiscount,
      subLotteBilling5p: subFallback.subLotteBilling5p,
      subPrepayAmount: subFallback.subPrepayAmount,
      subPrepayCardType: subFallback.subPrepayCardType,
    };
  }

  const needGenFallback =
    (mode === 'general' || mode === 'hybrid') &&
    !hasMeaningfulGeneralItems(configured) &&
    hasMeaningfulGeneralItems(genFallback);
  const needSubFallback =
    (mode === 'subscription' || mode === 'hybrid') &&
    !hasMeaningfulSubItems(configured) &&
    hasMeaningfulSubItems(subFallback);

  return {
    ...configured,
    ...(needGenFallback
      ? {
          generalItems: genFallback.generalItems,
          generalCardType: genFallback.generalCardType,
          instantDiscount: genFallback.instantDiscount,
          earnedPoints: genFallback.earnedPoints,
          pointUsed: genFallback.pointUsed,
          autoTierCashback: genFallback.autoTierCashback,
          manualTierCashback: genFallback.manualTierCashback,
          extraCashback: genFallback.extraCashback,
          extraBenefits: genFallback.extraBenefits,
          generalHiPreedCounts: genFallback.generalHiPreedCounts,
          hideHiPreed: genFallback.hideHiPreed,
        }
      : {}),
    ...(needSubFallback
      ? {
          items: subFallback.items,
          subscriptionPeriod: subFallback.subscriptionPeriod,
          careService: subFallback.careService,
          warrantyType: subFallback.warrantyType,
          warrantyYears: subFallback.warrantyYears,
          allCare: subFallback.allCare,
          selectedCardId: subFallback.selectedCardId,
          selectedCardTierId: subFallback.selectedCardTierId,
          hiPlusCounts: subFallback.hiPlusCounts,
          hiPlusSupportPeriod: subFallback.hiPlusSupportPeriod,
          hideSubPreed: subFallback.hideSubPreed,
          hiPlusPayoutMethod: subFallback.hiPlusPayoutMethod,
          countPreedTowardCardSpend: subFallback.countPreedTowardCardSpend,
          subAutoTierCashback: subFallback.subAutoTierCashback,
          subManualTierCashback: subFallback.subManualTierCashback,
          subExtraCashback: subFallback.subExtraCashback,
          subInstantDiscount: subFallback.subInstantDiscount,
          subLotteBilling5p: subFallback.subLotteBilling5p,
          subPrepayAmount: subFallback.subPrepayAmount,
          subPrepayCardType: subFallback.subPrepayCardType,
        }
      : {}),
  };
}

export function resolveModePlansFromState(
  state: ProposalState,
  mode: QuoteMode
): GeneralPlanData[] {
  if (state.quoteMode === mode) {
    return resolveGeneralPlansFromState(state);
  }
  const stored = state.modePlans?.[mode];
  if (Array.isArray(stored) && stored.length > 0) {
    const normalized = stored
      .slice(0, MAX_QUOTE_PLANS)
      .map((p) => extractGeneralPlanData(p));
    if (
      normalized.length >= 2 ||
      normalized.some((p) => hasPlanMeaningfulContentForMode(p, mode))
    ) {
      return normalized;
    }
  }
  return [resolveComparisonModePlanData(state, mode)];
}

export function resolveShareableModePlansFromState(
  state: ProposalState,
  mode: QuoteMode
): GeneralPlanData[] {
  const plans = resolveModePlansFromState(state, mode);
  const valid = plans.filter(
    (p) => hasPlanMeaningfulContentForMode(p, mode) || hasPlanMeaningfulContent(p)
  );
  return valid.length > 0
    ? valid
    : [plans[0] || resolveComparisonModePlanData(state, mode)];
}

export function switchQuoteModeInState(
  prev: ProposalState,
  targetMode: QuoteMode
): ProposalState {
  if (prev.quoteMode === targetMode) return prev;
  const currentPlans = resolveGeneralPlansFromState(prev);
  const currentActivePlan = Math.min(
    currentPlans.length,
    Math.max(1, Math.floor(Number(prev.activeGeneralPlan) || 1))
  );
  const currentSnapshot =
    currentPlans[currentActivePlan - 1] || extractGeneralPlanData(prev);

  const targetPlans = resolveModePlansFromState(prev, targetMode);
  const savedTargetActive = prev.modeActivePlans?.[targetMode];
  const targetActivePlan = Math.min(
    targetPlans.length,
    Math.max(1, Math.floor(Number(savedTargetActive) || 1))
  );
  const targetData = extractGeneralPlanData(
    targetPlans[targetActivePlan - 1] || targetPlans[0]
  );
  const fallbackPlan2: GeneralPlanData = {
    ...createEmptyGeneralPlanData(targetMode, 2),
    hideHiPreed: Boolean(targetData.hideHiPreed),
    hideSubPreed: Boolean(targetData.hideSubPreed),
  };

  return {
    ...prev,
    quoteMode: targetMode,
    modeConfigs: {
      ...(prev.modeConfigs || {}),
      [prev.quoteMode]: currentSnapshot,
      [targetMode]: targetData,
    },
    modePlans: {
      ...(prev.modePlans || {}),
      [prev.quoteMode]: currentPlans,
      [targetMode]: targetPlans,
    },
    modeActivePlans: {
      ...(prev.modeActivePlans || {}),
      [prev.quoteMode]: currentActivePlan,
      [targetMode]: targetActivePlan,
    },
    activeGeneralPlan: targetActivePlan,
    generalPlans: targetPlans,
    generalPlan1: targetPlans[0],
    generalPlan2: targetPlans[1] ?? fallbackPlan2,
    ...targetData,
  };
}

export const createEmptyGeneralPlanData = (
  mode: QuoteMode,
  planNum: number = 1
): GeneralPlanData => ({
  generalItems: [
    {
      id: `gen-${mode}-p${planNum}-1`,
      category: "",
      modelName: "",
      quantity: 1,
      unitPrice: 0,
    },
  ],
  generalCardType: "미정",
  instantDiscount: 0,
  earnedPoints: 0,
  pointUsed: 0,
  autoTierCashback: true,
  manualTierCashback: 0,
  extraCashback: 0,
  extraBenefits: [],
  generalHiPreedCounts: {
    hf75: 0,
    hf150: 0,
    hf225: 0,
    hf300: 0,
  },
  hideHiPreed: false,
  items: [
    {
      id: `sub-${mode}-p${planNum}-1`,
      category: "",
      modelName: "",
      monthlyFee: 0,
      period: 60,
      careService: SUB_CARE_OPTIONS[0],
    },
  ],
  subscriptionPeriod: 60,
  careService: SUB_CARE_OPTIONS[0],
  warrantyType: "AS연장보험",
  warrantyYears: 5,
  allCare: false,
  selectedCardId: "none",
  selectedCardTierId: "",
  hiPlusCounts: {
    hi72: 0,
    hi90: 0,
    hi108: 0,
  },
  hideSubPreed: false,
  hiPlusPayoutMethod: "card_bank",
  countPreedTowardCardSpend: true,
  subAutoTierCashback: true,
  subManualTierCashback: 0,
  subExtraCashback: 0,
  subInstantDiscount: 0,
  subLotteBilling5p: false,
  subPrepayAmount: 0,
  subPrepayCardType: "none",
  showOnlinePriceComparison: false,
  showSubOnlinePriceComparison: false,
});

export const createInitialState = (mode: QuoteMode): ProposalState => {
  const plan1 = createEmptyGeneralPlanData(mode, 1);
  const plan2 = createEmptyGeneralPlanData(mode, 2);

  return {
    quoteMode: mode,
    activeGeneralPlan: 1,
    generalPlans: [plan1],
    generalPlan1: plan1,
    generalPlan2: plan2,
    ...plan1,
  };
};

// ==================== HISIS 판매접수등록 전표 → ProposalState 정식 빌더 ====================
export interface HisisSlipGeneralItemInput {
  category: string;
  modelName: string;
  productName?: string;
  quantity: number;
  /** 전산 접수금액 (행 합계) */
  receiptAmount: number;
  /** 전산 에누리 (행 합계) */
  discountAmount?: number;
  /** 전산 실구매가 (행 합계) */
  actualPrice: number;
}

export interface HisisSlipSubscriptionItemInput {
  category: string;
  modelName: string;
  /** 하단 [결제] 영역 신용카드 결제금액 기준 구독 약정원금 */
  contractAmount: number;
  /** SET-CARD 뒤 숫자(36 | 48 | 60) */
  period: SubscriptionPeriod;
  /** 월 구독료 (미지정 시 Math.round(contractAmount / period)) */
  monthlyFee?: number;
  careService?: string;
  warrantyType?: string;
}

export interface BuildProposalFromHisisSlipInput {
  mode: 'general' | 'subscription';
  generalItems?: HisisSlipGeneralItemInput[];
  subscriptionItems?: HisisSlipSubscriptionItemInput[];
  generalCardType?: GeneralCardType;
}

/**
 * HISIS [판매접수등록] 전표 추출 품목 데이터를 통합 견적기에서 즉시 열어 수정·공유 가능한
 * 정식 ProposalState 객체로 1원 오차 없이 변환합니다.
 */
export function buildProposalStateFromHisisSlip(
  input: BuildProposalFromHisisSlipInput
): ProposalState {
  if (input.mode === 'subscription') {
    const base = createInitialState('subscription');
    const rawSubs = Array.isArray(input.subscriptionItems)
      ? input.subscriptionItems
      : [];

    const builtSubItems: SubscriptionItem[] =
      rawSubs.length > 0
        ? rawSubs.map((it, idx) => {
            const period = normalizeSubscriptionPeriod(it.period, 60);
            const contractAmount = Math.max(
              0,
              Math.round(Number(it.contractAmount) || 0)
            );
            const monthlyFee =
              it.monthlyFee !== undefined && Number(it.monthlyFee) > 0
                ? Math.round(Number(it.monthlyFee))
                : period > 0
                ? Math.round(contractAmount / period)
                : 0;
            const cleanModel = (it.modelName || '').trim();
            const cleanCat = (it.category || '').trim() || '구독가전';
            return {
              id: `hisis-sub-${Date.now()}-${idx}`,
              category: cleanCat,
              modelName: cleanModel,
              modelCode: cleanModel,
              monthlyFee,
              contractAmount,
              period,
              careService: it.careService || SUB_CARE_OPTIONS[0],
              careType: it.careService || SUB_CARE_OPTIONS[0],
              warrantyType: it.warrantyType || 'AS연장보험',
            };
          })
        : base.generalPlan1.items;

    const repPeriod = normalizeSubscriptionPeriod(
      builtSubItems[0]?.period,
      60
    );

    const plan1: GeneralPlanData = {
      ...base.generalPlan1,
      items: builtSubItems,
      subscriptionPeriod: repPeriod,
      careService: builtSubItems[0]?.careService || SUB_CARE_OPTIONS[0],
      warrantyType: builtSubItems[0]?.warrantyType || 'AS연장보험',
      warrantyYears: 5,
      allCare: Boolean(
        builtSubItems.some((it) =>
          (it.warrantyType || '').includes('가전수리올케어')
        )
      ),
      selectedCardId: 'none',
      selectedCardTierId: '',
      subAutoTierCashback: false,
      subManualTierCashback: 0,
      subExtraCashback: 0,
      subInstantDiscount: 0,
      subLotteBilling5p: false,
      subPrepayAmount: 0,
      subPrepayCardType: 'none',
    };

    return {
      ...base,
      quoteMode: 'subscription',
      activeGeneralPlan: 1,
      generalPlans: [plan1],
      generalPlan1: plan1,
      ...plan1,
    };
  }

  // 일반구매 전표: payPrice === 실구매가 합계, rawNet === 실구매가 합계 1원 오차 없이 일치
  const base = createInitialState('general');
  const rawGen = Array.isArray(input.generalItems) ? input.generalItems : [];

  let totalInstantDiscount = 0;
  const builtGeneralItems: GeneralPurchaseItem[] =
    rawGen.length > 0
      ? rawGen.map((it, idx) => {
          const qty = Math.max(1, Math.round(Number(it.quantity) || 1));
          const actual = Math.max(0, Math.round(Number(it.actualPrice) || 0));
          const receipt = Math.max(
            actual,
            Math.round(Number(it.receiptAmount) || actual)
          );

          let unitPrice = 0;
          let itemDiscount = 0;

          if (receipt > actual) {
            unitPrice =
              receipt % qty === 0 ? receipt / qty : Math.ceil(receipt / qty);
            itemDiscount = Math.max(0, unitPrice * qty - actual);
          } else {
            unitPrice =
              actual % qty === 0 ? actual / qty : Math.ceil(actual / qty);
            itemDiscount = Math.max(0, unitPrice * qty - actual);
          }

          totalInstantDiscount += itemDiscount;

          const cleanModel = (it.modelName || '').trim();
          const cleanCat = (it.category || '').trim() || '일반가전';

          return {
            id: `hisis-gen-${Date.now()}-${idx}`,
            category: cleanCat,
            modelName: cleanModel,
            code: cleanModel,
            name: it.productName || cleanCat,
            quantity: qty,
            qty,
            unitPrice,
            price: unitPrice * qty,
            discount1: idx === 0 ? itemDiscount : 0,
            discount2: 0,
            cashback: 0,
          };
        })
      : base.generalPlan1.generalItems;

  if (builtGeneralItems.length > 0 && totalInstantDiscount > 0) {
    builtGeneralItems[0] = {
      ...builtGeneralItems[0],
      discount1: totalInstantDiscount,
    };
  }

  const plan1: GeneralPlanData = {
    ...base.generalPlan1,
    generalItems: builtGeneralItems,
    generalCardType: input.generalCardType || '일반카드',
    instantDiscount: totalInstantDiscount,
    earnedPoints: 0,
    pointUsed: 0,
    autoTierCashback: false,
    manualTierCashback: 0,
    extraCashback: 0,
    extraBenefits: [],
  };

  return {
    ...base,
    quoteMode: 'general',
    activeGeneralPlan: 1,
    generalPlans: [plan1],
    generalPlan1: plan1,
    ...plan1,
  };
}

import {
  applyLottePlanSimPatch,
  buildLottePlanExtraBenefits,
  type LottePlanCardUsageMode,
  type LottePlanInstallmentMonths,
  type LottePlanQuoteBuildInput,
} from './lottePlanFreedEngine';

export {
  buildLottePlanStorySummary,
  calculateLottePlanBillingBreakdown,
  calculateLottePlanInstallmentSchedule,
  calculateWoongjinPlanFreedSummary,
  getLottePlanQuoteMeta,
  getRecommendedWoongjinCountsForSpend,
  LOTTE_PLAN_INSTALLMENT_OPTIONS,
  LOTTE_PLAN_TIER_MATRIX,
  normalizeLottePlanInstallmentMonths,
  WOONGJIN_PLAN_FREED_PLANS,
} from './lottePlanFreedEngine';
export type {
  LottePlanCardUsageMode,
  LottePlanInstallmentMonths,
  LottePlanInstallmentScheduleBreakdown,
  LottePlanInstallmentScheduleRow,
  LottePlanQuoteBuildInput,
  LottePlanQuoteMeta,
  LottePlanStoryLineItem,
  LottePlanStorySummary,
} from './lottePlanFreedEngine';

export function buildProposalStateFromLottePlan(
  input: LottePlanQuoteBuildInput
): ProposalState {
  const base = createInitialState('general');
  const rawItems = Array.isArray(input.items) ? input.items : [];
  const generalItems: GeneralPurchaseItem[] =
    rawItems.length > 0
      ? rawItems.map((it, idx) => {
          const qty = Math.max(1, Math.round(Number(it.quantity) || 1));
          const unitPrice = Math.max(0, Math.round(Number(it.unitPrice) || 0));
          const cleanCat = (it.category || '').trim() || `가전품목 ${idx + 1}`;
          const cleanModel = (it.modelName || '').trim();
          return {
            id: it.id || `lp-item-${idx + 1}`,
            category: cleanCat,
            modelName: cleanModel,
            code: cleanModel,
            name: cleanCat,
            quantity: qty,
            qty,
            unitPrice,
            price: unitPrice * qty,
            discount1: 0,
            discount2: 0,
            cashback: 0,
            ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
            ...(Array.isArray(it.keySpecs) && it.keySpecs.length > 0
              ? { keySpecs: [...it.keySpecs] }
              : {}),
            ...(Number(it.onlineLowestPrice) > 0
              ? { onlineLowestPrice: Math.round(Number(it.onlineLowestPrice)) }
              : {}),
            ...(it.visualKind ? { visualKind: it.visualKind } : {}),
          };
        })
      : base.generalPlan1.generalItems;

  const totalPrice = generalItems.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Number(it.unitPrice) || 0) *
        Math.max(1, Number(it.quantity) || 1),
    0
  );
  const step1Deduction =
    Math.max(0, Math.round(input.instantDiscount || 0)) +
    Math.max(0, Math.round(input.lpointUsed || 0));
  const cardPayAmount = Math.max(0, totalPrice - step1Deduction);

  const safeWjCounts: HiPlusCounts = {
    hi72: Math.max(0, Math.floor(Number(input.woongjinCounts?.hi72) || 0)),
    hi90: Math.max(0, Math.floor(Number(input.woongjinCounts?.hi90) || 0)),
    hi108: Math.max(0, Math.floor(Number(input.woongjinCounts?.hi108) || 0)),
  };
  const wjTotalAccounts =
    safeWjCounts.hi72 + safeWjCounts.hi90 + safeWjCounts.hi108;
  void wjTotalAccounts;

  const extraBenefits = buildLottePlanExtraBenefits({
    cardPayAmount,
    isPlanServiceApplied: input.isPlanServiceApplied,
    selectedSpend: input.selectedSpend,
    selectedMonths: input.selectedMonths,
    installmentMonths: input.installmentMonths,
    billingDiscount5p: input.billingDiscount5p,
    lolaMoney3p: input.lolaMoney3p,
    cardUsageMode: input.cardUsageMode,
    woongjinCounts: safeWjCounts,
  });

  const tierCb =
    Math.max(0, Math.round(input.baseCashback40k || 0)) +
    Math.max(0, Math.round(input.planExtraCashback20k || 0));

  const plan1: GeneralPlanData = {
    ...base.generalPlan1,
    generalItems,
    generalCardType: '롯데 제휴카드',
    instantDiscount: Math.max(0, Math.round(input.instantDiscount || 0)),
    earnedPoints: 0,
    pointUsed: Math.max(0, Math.round(input.lpointUsed || 0)),
    autoTierCashback: false,
    manualTierCashback: tierCb,
    extraCashback: Math.max(0, Math.round(input.extraCashback || 0)),
    extraBenefits,
    generalHiPreedCounts: { hf75: 0, hf150: 0, hf225: 0, hf300: 0 },
    hideHiPreed: true,
    subscriptionPeriod: 36,
    hiPlusCounts: safeWjCounts,
    hideSubPreed: Boolean(input.hideWoongjinFreed),
    showOnlinePriceComparison: Boolean(input.showOnlinePriceComparison),
  };

  return {
    ...base,
    quoteMode: 'general',
    activeGeneralPlan: 1,
    generalPlans: [plan1],
    generalPlan1: plan1,
    ...plan1,
  };
}

export function rebuildLottePlanSimState(
  prev: ProposalState,
  patch: {
    cardUsageMode?: LottePlanCardUsageMode;
    woongjinCounts?: Partial<HiPlusCounts>;
    selectedSpend?: 70 | 120 | 200;
    selectedMonths?: 12 | 24 | 36;
    installmentMonths?: LottePlanInstallmentMonths;
    hideSubPreed?: boolean;
  }
): ProposalState {
  return applyLottePlanSimPatch(prev, patch, extractGeneralPlanData);
}

export * from './quoteWaterfallEngine';
