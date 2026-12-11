import {
  AFFILIATE_CARDS,
  AffiliateCardId,
  calculateAutoTierCashback,
  GENERAL_HIPREED_PLANS,
  GeneralCardType,
  GeneralHiPreedCounts,
  GeneralHiPreedKey,
  GeneralPlanData,
  MAX_GENERAL_HIPREED_ACCOUNTS,
} from '../types/proposal';

export type PopSalesCalcMode =
  | 'general_single'
  | 'general_set'
  | 'sub_single'
  | 'sub_multi';

export const LIVE_QUOTE_POP_BRIDGE_KEY = 'himart_live_quote_pop_bridge_v1';

export interface LiveQuotePopBridgePayload {
  activeMode: 'general' | 'subscription' | 'hybrid';
  general: GeneralPlanData;
  subscription: GeneralPlanData;
  hybrid: GeneralPlanData;
  updatedAt: number;
}

export interface PopSalesCalcHelperState {
  calcMode: PopSalesCalcMode;
  // 일반 단품 · 일반 세트 공용 할인 보조값
  instantDiscMan: string;
  multiSetDiscMan: string;
  extraPointMan: string;
  generalCardType: GeneralCardType;
  autoTierCashback: boolean;
  manualCardCashbackMan: string;
  hiPreedCounts: GeneralHiPreedCounts;
  includeAllCare50k: boolean;

  // 구독 단품 전용 보조값
  subMonthlyFeeWon: string;
  subPrincipalMan: string;
  subPeriod: 36 | 48 | 60;
  subCareLabel: string;
  subCardId: AffiliateCardId;
  subCardTierId: string;
  subHiPlusCounts: {
    hi72: number;
    hi90: number;
    hi108: number;
  };
}

export function createDefaultPopSalesCalcHelper(): PopSalesCalcHelperState {
  return {
    calcMode: 'general_single',
    instantDiscMan: '',
    multiSetDiscMan: '',
    extraPointMan: '',
    generalCardType: '롯데 제휴카드',
    autoTierCashback: true,
    manualCardCashbackMan: '',
    hiPreedCounts: { hf75: 0, hf150: 0, hf225: 0, hf300: 0 },
    includeAllCare50k: true,

    subMonthlyFeeWon: '',
    subPrincipalMan: '',
    subPeriod: 60,
    subCareLabel: '무상 A/S 5년 · 전문 케어 포함',
    subCardId: 'lotte',
    subCardTierId: 'lotte-30',
    subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
  };
}

/**
 * 직원이 '382' (만원 단위)로 입력하든 '3,820,000' (원 단위)로 입력하든 만원 단위 숫자로 스마트 정규화
 */
export function smartParseToManwon(raw: string | number | null | undefined): number {
  if (raw == null) return 0;
  const cleaned = String(raw).replace(/[,원만\s]/g, '').trim();
  if (!cleaned) return 0;
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  // 20,000 이상이면 원 단위로 입력한 것으로 자동 판별 (예: 3820000 -> 382만원, 590000 -> 59만원)
  if (num >= 20000) {
    return Math.round((num / 10000) * 10) / 10;
  }
  return Math.round(num * 10) / 10;
}

/**
 * 월 구독료처럼 '64900' (원) 또는 '6.5' (만원)으로 입력했을 때 원 단위로 스마트 정규화
 */
export function smartParseToWon(raw: string | number | null | undefined): number {
  if (raw == null) return 0;
  const cleaned = String(raw).replace(/[,원만\s]/g, '').trim();
  if (!cleaned) return 0;
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num < 500) {
    return Math.round(num * 10000);
  }
  return Math.round(num);
}

export function formatManwonClean(man: number): string {
  if (!Number.isFinite(man) || man <= 0) return '';
  const rounded = Math.round(man * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function adjustGeneralHiPreedCount(
  counts: GeneralHiPreedCounts | undefined,
  key: GeneralHiPreedKey,
  delta: number
): GeneralHiPreedCounts {
  const safe: GeneralHiPreedCounts = {
    hf75: Math.max(0, Math.floor(Number(counts?.hf75) || 0)),
    hf150: Math.max(0, Math.floor(Number(counts?.hf150) || 0)),
    hf225: Math.max(0, Math.floor(Number(counts?.hf225) || 0)),
    hf300: Math.max(0, Math.floor(Number(counts?.hf300) || 0)),
  };
  const otherSum =
    (key === 'hf75' ? 0 : safe.hf75) +
    (key === 'hf150' ? 0 : safe.hf150) +
    (key === 'hf225' ? 0 : safe.hf225) +
    (key === 'hf300' ? 0 : safe.hf300);
  const maxAllowed = Math.max(0, MAX_GENERAL_HIPREED_ACCOUNTS - otherSum);
  return {
    ...safe,
    [key]: Math.max(0, Math.min(maxAllowed, safe[key] + Math.trunc(delta))),
  };
}

export function computeGeneralSingleOrSetResult(params: {
  baseManRaw: string | number;
  instantDiscManRaw?: string | number;
  multiSetDiscManRaw?: string | number;
  extraPointManRaw?: string | number;
  cardType: GeneralCardType;
  autoTierCashback: boolean;
  manualCardCashbackManRaw?: string | number;
  hiPreedCounts?: GeneralHiPreedCounts;
  includeAllCare50k?: boolean;
  isSetMode?: boolean;
}) {
  const baseMan = smartParseToManwon(params.baseManRaw);
  const instantMan = smartParseToManwon(params.instantDiscManRaw);
  const multiMan = params.isSetMode ? smartParseToManwon(params.multiSetDiscManRaw) : 0;
  const pointMan = smartParseToManwon(params.extraPointManRaw);

  const payBeforeCardWon = Math.max(0, Math.round((baseMan - instantMan - multiMan) * 10000));
  const autoCardWon = params.autoTierCashback
    ? calculateAutoTierCashback(payBeforeCardWon, params.cardType)
    : Math.round(smartParseToManwon(params.manualCardCashbackManRaw) * 10000);
  const cardMan = Math.round((autoCardWon / 10000) * 10) / 10;

  const safePreed = params.hiPreedCounts || { hf75: 0, hf150: 0, hf225: 0, hf300: 0 };
  let preedSupportWon = 0;
  let preedMaturityRefundWon = 0;
  let preedAccounts = 0;
  const preedParts: string[] = [];

  for (const pl of GENERAL_HIPREED_PLANS) {
    const c = safePreed[pl.id] || 0;
    if (c <= 0) continue;
    preedAccounts += c;
    preedSupportWon += pl.supportAmount * c;
    preedMaturityRefundWon += pl.maturityRefund * c;
    preedParts.push(`${pl.name}×${c}구좌`);
  }
  const preedMan = Math.round((preedSupportWon / 10000) * 10) / 10;

  const totalDiscountMan =
    Math.round((instantMan + multiMan + pointMan + cardMan + preedMan) * 10) / 10;
  const finalMan = Math.max(0, Math.round((baseMan - totalDiscountMan) * 10) / 10);

  const benefitSegments: string[] = [];
  if (instantMan > 0) benefitSegments.push(`즉시특별혜택 -${formatManwonClean(instantMan)}만`);
  if (multiMan > 0) benefitSegments.push(`다품목동시혜택 -${formatManwonClean(multiMan)}만`);
  if (cardMan > 0 && params.cardType !== '미정' && params.cardType !== '일반카드') {
    benefitSegments.push(`${params.cardType} 캐시백 -${formatManwonClean(cardMan)}만`);
  }
  if (pointMan > 0) benefitSegments.push(`L.Point·추가혜택 -${formatManwonClean(pointMan)}만`);
  if (preedMan > 0) {
    benefitSegments.push(
      `Hi프리드 지원 -${formatManwonClean(preedMan)}만(150회 만기 100% 환급 기준)`
    );
  }
  if (params.includeAllCare50k) {
    benefitSegments.push('가전수리 올케어(5만원·34개 품목 보장) 가입 가능');
  }

  const autoBenefitLine =
    benefitSegments.length > 0
      ? `${benefitSegments.join(' · ')} (제휴카드 전월 실적 조건 충족 시)`
      : '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)';

  return {
    baseMan,
    finalMan,
    totalDiscountMan,
    cardMan,
    preedMan,
    preedAccounts,
    preedMaturityMan: Math.round(preedMaturityRefundWon / 10000),
    preedComboText: preedParts.join(' + '),
    baseManStr: formatManwonClean(baseMan),
    finalManStr: baseMan > 0 ? formatManwonClean(finalMan) : '',
    saveBadgeStr:
      totalDiscountMan > 0 ? `총 -${formatManwonClean(totalDiscountMan)}만원 혜택` : '',
    autoBenefitLine,
  };
}

export function computeSingleSubscriptionResult(params: {
  monthlyFeeRaw: string | number;
  principalManRaw?: string | number;
  period: 36 | 48 | 60;
  careLabel?: string;
  cardId: AffiliateCardId;
  cardTierId: string;
  hiPlusCounts?: { hi72: number; hi90: number; hi108: number };
}) {
  const period = params.period === 36 || params.period === 48 ? params.period : 60;
  let baseMonthlyWon = smartParseToWon(params.monthlyFeeRaw);
  const principalMan = smartParseToManwon(params.principalManRaw);
  if (baseMonthlyWon <= 0 && principalMan > 0) {
    baseMonthlyWon = Math.floor((principalMan * 10000) / period / 100) * 100;
  }

  const cardObj = AFFILIATE_CARDS.find((c) => c.id === params.cardId);
  const tierObj =
    cardObj?.tiers.find((t) => t.id === params.cardTierId) || cardObj?.tiers[0];
  const rawCardDiscWon = cardObj && tierObj ? tierObj.monthlyDiscount : 0;
  // 회귀 방지 불변식: 제휴카드 할인액은 반드시 원 월 구독료를 상한으로 캡핑!
  const cappedCardDiscWon =
    baseMonthlyWon > 0 ? Math.min(rawCardDiscWon, baseMonthlyWon) : rawCardDiscWon;
  const minSpendMan = tierObj ? Math.round(tierObj.minSpendAmount / 10000) : 30;

  const hp = params.hiPlusCounts || { hi72: 0, hi90: 0, hi108: 0 };
  const unit72 = period === 36 ? 20000 : period === 48 ? 15000 : 12000;
  const unit90 = period === 36 ? 25000 : period === 48 ? 18750 : 15000;
  const unit108 = period === 36 ? 30000 : period === 48 ? 22500 : 18000;

  const hiPlusMonthlySupportWon =
    (hp.hi72 || 0) * unit72 + (hp.hi90 || 0) * unit90 + (hp.hi108 || 0) * unit108;
  const hiPlusDepositWon =
    (hp.hi72 || 0) * 40000 + (hp.hi90 || 0) * 50000 + (hp.hi108 || 0) * 60000;
  const hiPlusMaturityMan =
    (hp.hi72 || 0) * 360 + (hp.hi90 || 0) * 450 + (hp.hi108 || 0) * 540;
  const totalHiPlusAccounts = (hp.hi72 || 0) + (hp.hi90 || 0) + (hp.hi108 || 0);

  const finalMonthlyWon = Math.max(
    0,
    baseMonthlyWon - cappedCardDiscWon - hiPlusMonthlySupportWon
  );
  const isZeroMonthly = baseMonthlyWon > 0 && finalMonthlyWon === 0;

  const spendSatisfied =
    totalHiPlusAccounts > 0 &&
    tierObj &&
    hiPlusDepositWon >= tierObj.minSpendAmount;

  const parts: string[] = [`${period}개월 구독`];
  if (params.careLabel) parts.push(params.careLabel);
  if (cardObj && cappedCardDiscWon > 0) {
    parts.push(
      `${cardObj.shortName} 월 -${(cappedCardDiscWon / 10000).toFixed(1).replace(/\.0$/, '')}만(${
        spendSatisfied
          ? `프리드 납입으로 ${minSpendMan}만 실적 자동충족`
          : `전월실적 ${minSpendMan}만 이상`
      })`
    );
  }
  if (totalHiPlusAccounts > 0) {
    parts.push(
      `Hi구독플러스 ${totalHiPlusAccounts}구좌 월 -${(hiPlusMonthlySupportWon / 10000)
        .toFixed(1)
        .replace(/\.0$/, '')}만(120개월 만기 ${hiPlusMaturityMan.toLocaleString('ko-KR')}만 100% 환급)`
    );
  }

  return {
    period,
    baseMonthlyWon,
    cappedCardDiscWon,
    hiPlusMonthlySupportWon,
    finalMonthlyWon,
    isZeroMonthly,
    baseMonthlyDisplayMan:
      baseMonthlyWon > 0 ? `월 ${baseMonthlyWon.toLocaleString('ko-KR')}원` : '',
    finalMonthlyDisplayStr:
      baseMonthlyWon > 0
        ? isZeroMonthly
          ? '월 0원'
          : `월 ${finalMonthlyWon.toLocaleString('ko-KR')}원`
        : '',
    autoSubBenefitLine: parts.join(' · '),
  };
}

export function saveLiveQuoteBridgeSnapshot(payload: LiveQuotePopBridgePayload): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LIVE_QUOTE_POP_BRIDGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLiveQuoteBridgeSnapshot(): LiveQuotePopBridgePayload | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LIVE_QUOTE_POP_BRIDGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && (parsed.general || parsed.subscription)) {
      return parsed as LiveQuotePopBridgePayload;
    }
  } catch {
    // ignore
  }
  return null;
}
