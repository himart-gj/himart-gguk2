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
  | 'sub_multi'
  | 'hybrid_combo'
  | 'mixed_set';

/** 하이마트 가전 구독은 오직 36개월 · 60개월 2가지만 존재 */
export type StrictHimartSubPeriod = 36 | 60;

export function normalizeStrictSubPeriod(raw: unknown, fallback: StrictHimartSubPeriod = 60): StrictHimartSubPeriod {
  const n = Number(String(raw ?? '').replace(/[^0-9]/g, ''));
  if (n === 36) return 36;
  if (n === 60) return 60;
  return fallback;
}

export interface CustomExtraDiscountRow {
  id: string;
  label: string;
  amountMan: string;
}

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
  // 일반 단품 · 일반 세트 핵심 3칸 (즉시할인 · L.POINT · 캐시백) + 선택형 기타 할인
  instantDiscMan: string;
  multiSetDiscMan: string;
  extraPointMan: string;
  generalCardType: GeneralCardType;
  autoTierCashback: boolean;
  manualCardCashbackMan: string;
  customExtraDiscounts?: CustomExtraDiscountRow[];
  hiPreedCounts: GeneralHiPreedCounts;
  includeAllCare50k: boolean;

  // 구독 단품 전용 (36개월 / 60개월 2종 하드락)
  subMonthlyFeeWon: string;
  subPrincipalMan: string;
  subPeriod: StrictHimartSubPeriod;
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
    autoTierCashback: false,
    manualCardCashbackMan: '',
    customExtraDiscounts: [],
    hiPreedCounts: { hf75: 0, hf150: 0, hf225: 0, hf300: 0 },
    includeAllCare50k: false,

    subMonthlyFeeWon: '',
    subPrincipalMan: '',
    subPeriod: 60,
    subCareLabel: '무상 A/S · 전문 케어 포함',
    subCardId: 'lotte',
    subCardTierId: 'lotte-30',
    subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
  };
}

/**
 * 이전 탭·단품 POP에서 입력했던 일반 할인값이 혼합 세트 등 신규 세트 계산에 잔류·오염되지 않도록 일반 할인 슬롯만 깨끗하게 초기화
 */
export function resetGeneralSalesCalcDiscounts(
  prev: PopSalesCalcHelperState,
  nextCalcMode?: PopSalesCalcMode
): PopSalesCalcHelperState {
  return {
    ...prev,
    calcMode: nextCalcMode || prev.calcMode,
    instantDiscMan: '',
    multiSetDiscMan: '',
    extraPointMan: '',
    autoTierCashback: false,
    manualCardCashbackMan: '',
    customExtraDiscounts: [],
    hiPreedCounts: { hf75: 0, hf150: 0, hf225: 0, hf300: 0 },
    includeAllCare50k: false,
  };
}

/**
 * 직원이 '382' (만원 단위)로 입력하든 '3,820,000' / '15,000원' (원 단위)로 입력하든 만원 단위 숫자로 오차 없이 정규화
 */
export function smartParseToManwon(raw: string | number | null | undefined): number {
  if (raw == null) return 0;
  const rawStr = String(raw).trim();
  if (!rawStr) return 0;

  // '억' + '만' 또는 '만원'/'만' 단위 명시
  const eokMatch = rawStr.match(/([0-9]+(?:\.[0-9]+)?)\s*억/);
  const manMatch = rawStr.match(/([0-9,]+(?:\.[0-9]+)?)\s*만(?:원)?/);
  if (eokMatch || manMatch) {
    const eokMan = eokMatch ? parseFloat(eokMatch[1]) * 10000 : 0;
    const manVal = manMatch ? parseFloat(manMatch[1].replace(/,/g, '')) : 0;
    const totalMan = Math.round((eokMan + manVal) * 10) / 10;
    return Number.isFinite(totalMan) && totalMan > 0 ? totalMan : 0;
  }

  // '천원' 명시 (예: '5천원' -> 0.5만)
  const cheonMatch = rawStr.match(/([0-9,]+(?:\.[0-9]+)?)\s*천\s*원?/);
  if (cheonMatch) {
    const v = Math.round(parseFloat(cheonMatch[1].replace(/,/g, '')) * 0.1 * 10) / 10;
    return Number.isFinite(v) && v > 0 ? v : 0;
  }

  const hasExplicitWonWithoutMan = /원/.test(rawStr) && !/만/.test(rawStr);
  const cleaned = rawStr.replace(/[,원만\s]/g, '').trim();
  if (!cleaned) return 0;
  const num = parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;

  // '원'만 명시되어 있거나 10,000 이상(예: 10,000원=1만, 3,000,000=300만)이면 원(KRW) 단위로 해석
  if (hasExplicitWonWithoutMan || num >= 10000) {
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
  cardType?: GeneralCardType;
  autoTierCashback?: boolean;
  manualCardCashbackManRaw?: string | number;
  customExtraDiscounts?: CustomExtraDiscountRow[];
  hiPreedCounts?: GeneralHiPreedCounts;
  includeAllCare50k?: boolean;
  isSetMode?: boolean;
}) {
  const baseMan = smartParseToManwon(params.baseManRaw);
  const instantMan = smartParseToManwon(params.instantDiscManRaw);
  const multiMan = params.isSetMode ? smartParseToManwon(params.multiSetDiscManRaw) : 0;
  const pointMan = smartParseToManwon(params.extraPointManRaw);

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

  const cardType = params.cardType || '롯데 제휴카드';
  const payBeforeCardWon = Math.max(
    0,
    Math.round((baseMan - instantMan - multiMan - preedMan) * 10000)
  );
  const manualCashbackMan = smartParseToManwon(params.manualCardCashbackManRaw);
  const autoCardWon = params.autoTierCashback
    ? calculateAutoTierCashback(payBeforeCardWon, cardType)
    : Math.round(manualCashbackMan * 10000);
  const cardMan = Math.round((autoCardWon / 10000) * 10) / 10;

  // 선택형 '+ 기타 할인 항목 추가' 합산 (0원·빈칸은 완전 제외)
  let customExtraMan = 0;
  const validCustomRows: Array<{ label: string; man: number }> = [];
  for (const row of params.customExtraDiscounts || []) {
    const m = smartParseToManwon(row.amountMan);
    if (m > 0) {
      customExtraMan += m;
      validCustomRows.push({ label: (row.label || '추가할인').trim(), man: m });
    }
  }
  customExtraMan = Math.round(customExtraMan * 10) / 10;

  const totalDiscountMan =
    Math.round((instantMan + multiMan + pointMan + cardMan + customExtraMan + preedMan) * 10) / 10;
  const finalMan = Math.max(0, Math.round((baseMan - totalDiscountMan) * 10) / 10);

  // 미입력(0원) 항목은 절대 POP 텍스트에 노출하지 않음!
  const benefitSegments: string[] = [];
  if (instantMan > 0) benefitSegments.push(`즉시할인 -${formatManwonClean(instantMan)}만`);
  if (multiMan > 0) benefitSegments.push(`세트할인 -${formatManwonClean(multiMan)}만`);
  if (pointMan > 0) benefitSegments.push(`L.POINT -${formatManwonClean(pointMan)}만`);
  if (cardMan > 0) benefitSegments.push(`캐시백 -${formatManwonClean(cardMan)}만`);
  for (const cr of validCustomRows) {
    benefitSegments.push(`${cr.label} -${formatManwonClean(cr.man)}만`);
  }
  if (preedMan > 0) {
    benefitSegments.push(`Hi프리드 -${formatManwonClean(preedMan)}만`);
  }
  if (params.includeAllCare50k) {
    benefitSegments.push('가전수리 올케어(5만원) 가입 가능');
  }

  const autoBenefitLine = benefitSegments.length > 0 ? benefitSegments.join(' · ') : '';

  return {
    baseMan,
    finalMan,
    instantMan,
    multiMan,
    pointMan,
    cardMan,
    customExtraMan,
    totalDiscountMan,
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
  period: number;
  careLabel?: string;
  cardId: AffiliateCardId | 'none' | string;
  cardTierId: string;
  hiPlusCounts?: { hi72: number; hi90: number; hi108: number };
}) {
  // 하이마트 구독 36개월 / 60개월 하드락
  const period: StrictHimartSubPeriod = normalizeStrictSubPeriod(params.period, 60);
  let baseMonthlyWon = smartParseToWon(params.monthlyFeeRaw);
  const principalMan = smartParseToManwon(params.principalManRaw);
  if (baseMonthlyWon <= 0 && principalMan > 0) {
    baseMonthlyWon = Math.floor((principalMan * 10000) / period / 100) * 100;
  }

  const cardObj =
    params.cardId === 'none'
      ? undefined
      : AFFILIATE_CARDS.find((c) => c.id === params.cardId);
  const tierObj =
    params.cardTierId === 'none'
      ? undefined
      : cardObj?.tiers.find((t) => t.id === params.cardTierId) || cardObj?.tiers[0];
  const rawCardDiscWon = cardObj && tierObj ? tierObj.monthlyDiscount : 0;
  // 회귀 방지 불변식: 제휴카드 할인액은 반드시 원 월 구독료를 상한으로 캡핑!
  const cappedCardDiscWon =
    baseMonthlyWon > 0 ? Math.min(rawCardDiscWon, baseMonthlyWon) : rawCardDiscWon;
  const minSpendMan = tierObj ? Math.round(tierObj.minSpendAmount / 10000) : 30;

  const hp = params.hiPlusCounts || { hi72: 0, hi90: 0, hi108: 0 };
  const unit72 = period === 36 ? 20000 : 12000;
  const unit90 = period === 36 ? 25000 : 15000;
  const unit108 = period === 36 ? 30000 : 18000;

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
  if (params.careLabel && params.careLabel.trim()) parts.push(params.careLabel.trim());
  if (cardObj && cappedCardDiscWon > 0) {
    parts.push(
      `${cardObj.shortName} 월 -${(cappedCardDiscWon / 10000).toFixed(1).replace(/\.0$/, '')}만(${
        spendSatisfied
          ? `구독플러스 납입으로 ${minSpendMan}만 실적 자동충족`
          : `전월실적 ${minSpendMan}만 이상`
      })`
    );
  }
  if (totalHiPlusAccounts > 0 && hiPlusMonthlySupportWon > 0) {
    parts.push(
      `Hi구독플러스 ${totalHiPlusAccounts}구좌 월 -${(hiPlusMonthlySupportWon / 10000)
        .toFixed(1)
        .replace(/\.0$/, '')}만(만기 ${hiPlusMaturityMan.toLocaleString('ko-KR')}만 100% 환급)`
    );
  }

  return {
    period,
    baseMonthlyWon,
    cappedCardDiscWon,
    hiPlusMonthlySupportWon,
    totalHiPlusAccounts,
    minSpendMan,
    cardShortName: cardObj?.shortName || '',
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
    if (parsed && typeof parsed === 'object' && (parsed.general || parsed.subscription || parsed.hybrid)) {
      return parsed as LiveQuotePopBridgePayload;
    }
  } catch {
    // ignore
  }
  return null;
}
