import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
} from '../utils/aiImageParser';
import { fetchCompareModelsSpecsWithAi } from './storePopAiAssistant';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import { composeExplainPopWithAi } from './storePopExplainAiDirector';
import {
  applyHybridModePresetLabels,
  createDefaultHybridComboItem,
  HybridComboItem,
  HybridComboMode,
  recalculateHybridComboTotals,
} from './storePopHybridConfig';
import {
  computeAutoMixedSetStageLayout,
  createDefaultMixedSetItem,
  MixedSetStageItem,
  recalculateMixedSetTotals,
} from './storePopMixedSetConfig';
import {
  buildCompanionCuttingFromCompare,
  CompareModelColumn,
  createDefaultCompareBest3Fields,
  createDefaultFourthCompareModel,
  CuttingBadgeItem,
  PopPrimaryCategory,
} from './storePopIspConfig';
import { pickContextAwareDesignerPalette } from './storePopPaletteAndTypo';
import {
  computeSingleSubscriptionResult,
  formatManwonClean,
  normalizeStrictSubPeriod,
} from './storePopSalesCalcEngine';
import {
  applySmartThemeVariantTransition,
  computeAutoPackageStageLayout,
  estimateApplianceBaseWidth,
  FORBIDDEN_POP_RULES,
  getActiveVariantForSpec,
  isValidHigherBasePrice,
  normalizePackageSubPeriod,
  PackageStageItem,
  parseFlexibleKoreanPriceWon,
  resolvePrimaryCategoryForSpec,
  StorePopFormat,
  StorePopSpec,
  stripPriceTokensFromSpecText,
  syncPackageSubAutoFields,
} from './storePopStudioConfig';
import {
  getAllowedFormatsForCategory,
  getDesignsForPrimaryCategory,
} from './storePopWizardConfig';

export interface UniversalPopAutofillResult {
  nextSpec: StorePopSpec;
  targetCategory: PopPrimaryCategory;
  categorySwitched: boolean;
  usedGemini: boolean;
  cutoutLoadedCount: number;
  summary: string;
}

function sanitizeRetailCopy(raw?: string | null): string {
  let out = String(raw || '').trim();
  if (!out) return '';
  for (const r of FORBIDDEN_POP_RULES) {
    out = out.replace(new RegExp(r.re.source, 'gi'), r.fix);
  }
  return out;
}

function extractJsonObject<T>(raw: string): T | null {
  const txt = String(raw || '').trim();
  if (!txt) return null;
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  const s = candidate.indexOf('{');
  const e = candidate.lastIndexOf('}');
  if (s === -1 || e === -1 || e <= s) return null;
  try {
    return JSON.parse(candidate.slice(s, e + 1)) as T;
  } catch {
    return null;
  }
}

/** 원(KRW) 금액을 단품/세트 일시불용 깔끔한 '만원' 숫자 문자열로 변환 (예: 3740000 -> '374', 549000 -> '54.9') */
export function formatWonToCleanManwonNumStr(won: number): string {
  if (!Number.isFinite(won) || won <= 0) return '';
  const man = Math.round((won / 10000) * 10) / 10;
  return formatManwonClean(man);
}

/** 원(KRW) 금액을 비교표용 '374만원' / '54.9만원' 문자열로 변환 */
export function formatWonToComparePriceStr(won: number): string {
  const numStr = formatWonToCleanManwonNumStr(won);
  return numStr ? `${numStr}만원` : '';
}

/** 월 구독료 텍스트('월 42,900원', '42900원', '월 4.29만', '4만2900원')를 정확한 원(KRW) 정수로 파싱 */
export function parseMonthlySubscriptionFeeWon(raw?: string | number | null): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return raw < 500 ? Math.round(raw * 10000) : Math.round(raw);
  }
  const s = String(raw || '').trim();
  if (!s) return 0;

  // 예: '4만 2,900원' 또는 '4만2900'
  const compoundMatch = s.match(/([0-9]+)\s*만\s*([0-9,]+)\s*원?/);
  if (compoundMatch) {
    const manPart = parseInt(compoundMatch[1], 10) * 10000;
    const remPart = parseInt(compoundMatch[2].replace(/,/g, ''), 10) || 0;
    return manPart + remPart;
  }

  // 예: '4.29만원' / '3.9만'
  const manDecMatch = s.match(/([0-9]+(?:\.[0-9]+)?)\s*만(?:원)?/);
  if (manDecMatch) {
    return Math.round(parseFloat(manDecMatch[1]) * 10000);
  }

  // 예: '42,900원' / '42900'
  const numOnly = s.replace(/[^0-9.]/g, '');
  const n = parseFloat(numOnly);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return n < 500 ? Math.round(n * 10000) : Math.round(n);
}

function detectBrandFromText(text: string): string {
  const u = String(text || '').toUpperCase();
  if (/삼성|SAMSUNG|BESPOKE|비스포크|무풍|\b(KQ|KU|UN|WD|WF|WA|DV|RF|RB|RQ|RW|AF|AR|AX|DF|DW|NZ|NT)/.test(u)) {
    return '삼성';
  }
  if (/LG|엘지|올레드|트롬|오브제|디오스|휘센|코드제로|스탠바이미|그램|\b(OLED|QNED|FH|FX|WL|WR|F2|M8|W8|Z3|S8|FQ|AS|A9|CD|27ART)/.test(u)) {
    return 'LG전자';
  }
  if (/쿠쿠|CUCKOO|\b(CRP|CJH|CFD)/.test(u)) return '쿠쿠';
  if (/쿠첸|CUCHEN|\b(CRT|CRH)/.test(u)) return '쿠첸';
  if (/로보락|ROBOROCK|\bQREVO/.test(u)) return '로보락';
  if (/다이슨|DYSON|\b(SV|HD|TP)/.test(u)) return '다이슨';
  if (/미닉스|MINIX|\bMNFD/.test(u)) return '미닉스';
  if (/\bTCL\b|\b[5-9][0-9]C[6-8][0-9]{2}/.test(u)) return 'TCL';
  if (/샤오미|XIAOMI/.test(u)) return '샤오미';
  if (/하이얼|HAIER/.test(u)) return '하이얼';
  if (/TCL|\b\d{2}C\d/.test(u)) return 'TCL';
  return '';
}

function inferApplianceCategoryLabel(text: string): string {
  const q = String(text || '');
  if (/세탁건조|올인원\s*콤보|AI\s*콤보|워시콤보|워시타워|\b(WD25|FH25|WL2)/i.test(q)) return '세탁건조기';
  if (/건조기|\bDV/i.test(q)) return '건조기';
  if (/세탁기|통돌이|\b(WF|WA)/i.test(q)) return '세탁기';
  if (/김치|\b(RQ|Z3|Z4)/i.test(q)) return '김치냉장고';
  if (/냉장고|키친핏|오브제\s*냉장|\b(RF|RB|M8|W8)/i.test(q)) return '냉장고';
  if (/TV|올레드|OLED|QLED|QNED|스탠바이미|\b(KQ|KU|OLED\d{2}|85C|75C)/i.test(q)) return 'TV';
  if (/에어컨|무풍|휘센|\b(AF|AR|FQ)/i.test(q)) return '에어컨';
  if (/밥솥|트윈프레셔|\b(CRP|CJH|CRT)/i.test(q)) return '전기밥솥';
  if (/음식물|\b(CFD|MNFD)/i.test(q)) return '음식물처리기';
  if (/식기세척|\b(DW|CD)/i.test(q)) return '식기세척기';
  if (/로봇청소기|로보락|청소기|제트|코드제로|\b(QREVO|A9|SV)/i.test(q)) return '청소기';
  if (/공기청정|\b(AX|AS)/i.test(q)) return '공기청정기';
  if (/정수기|\bWD5/i.test(q)) return '정수기';
  if (/안마의자|세라젬|바디프랜드/i.test(q)) return '안마가전';
  if (/노트북|그램|갤럭시북|\b(NT9|16Z|17Z)/i.test(q)) return '노트북';
  return '프리미엄 가전';
}

export interface ParsedSegmentItem {
  rawSegment: string;
  brand: string;
  categoryLabel: string;
  modelCode: string;
  modelName: string;
  salePriceWon: number;
  basePriceWon: number;
  baseMonthlySubWon?: number;
  monthlySubWon: number;
  subPeriod: 36 | 60;
  isZeroAddon: boolean;
  rankNum?: 1 | 2 | 3 | 4;
  customNote: string;
}

const MODEL_CODE_REGEX = /(?<![A-Z0-9])([A-Z]{1,5}[0-9]{1,4}[A-Z0-9-]{2,14}|[0-9]{2}[A-Z]{1,5}[0-9]{2,6}[A-Z0-9-]{0,10})(?![A-Z0-9])/g;
const NON_MODEL_TOKENS = new Set([
  'A4',
  'A3',
  'A5',
  '1F',
  '2F',
  '3F',
  '4K',
  '8K',
  'AI',
  'TV',
  'VS',
  'POP',
  'BEST',
  'BEST1',
  'BEST2',
  'BEST3',
  'TOP3',
  'LPOINT',
  'OLED',
  'QLED',
  'QNED',
  'MINI',
]);

function extractModelCodesFromText(text: string): string[] {
  const upper = String(text || '').toUpperCase();
  const out: string[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(MODEL_CODE_REGEX.source, 'g');
  while ((m = re.exec(upper)) !== null) {
    const tok = m[1].replace(/^-+|-+$/g, '');
    if (tok.length < 5) continue;
    if (NON_MODEL_TOKENS.has(tok)) continue;
    if (/^\d+(?:MAN|WON|KG|MM|CM|HZ|INCH)$/.test(tok)) continue;
    if (!/[A-Z]/.test(tok) || !/[0-9]/.test(tok)) continue;
    if (!out.includes(tok)) out.push(tok);
  }
  return out;
}

/**
 * 사용자의 자유 입력 문장과 현재 선택된 POP 카테고리를 종합해 목표 카테고리를 지능적으로 판별
 */
export function detectTargetCategoryFromUniversalPrompt(
  promptText: string,
  currentCategory: PopPrimaryCategory,
  allowCategorySwitch = true
): PopPrimaryCategory {
  if (!allowCategorySwitch) return currentCategory;
  const q = String(promptText || '').trim();
  if (!q) return currentCategory;

  // 1) 명시적 카테고리 키워드 최우선 존중
  if (/설명\s*(?:형|POP|보드)|원리\s*설명|시공\s*안내|동선\s*안내|Q&A\s*보드|글자\s*만으로.*공지/i.test(q)) {
    return 'explain';
  }
  if (/(?:커팅|컷팅)\s*(?:POP|배지|스티커|토퍼|시트)/i.test(q) && !/설명\s*(?:형|POP)/i.test(q)) {
    return 'cutting';
  }
  const codesForIntent = extractModelCodesFromText(q);
  const isExplicitGeneralVsSubCompare =
    /(?:일반|일시불)[^,;/]{0,30}(?:vs|대|또는)[^,;/]{0,20}(?:가전\s*)?구독|양면\s*비교|일반\s*(?:구매)?\s*vs\s*구독/i.test(
      q
    ) ||
    (codesForIntent.length <= 1 &&
      /(?:일반|일시불|혜택가)/i.test(q) &&
      /구독|월\s*[0-9,]+\s*원/i.test(q) &&
      /(?:\s|^)vs(?:\s|$)|비교/i.test(q) &&
      !/비교\s*표|베스트\s*[34]|인기\s*[34]\s*종/i.test(q));
  if (isExplicitGeneralVsSubCompare) {
    return 'hybrid_combo';
  }

  const isMixedSetPurchaseIntent =
    /혼합\s*(?:세트|패키지|구매|POP)|섞어서\s*(?:구매|세트)|일반\s*(?:구매)?\s*(?:랑|와|과|\+|·|,)\s*구독\s*(?:구매)?[^.?!]{0,25}(?:세트|패키지|결합|묶|섞)/i.test(
      q
    ) ||
    (codesForIntent.length >= 2 &&
      /(?:일반\s*구매|일반가|일시불|일반\s*[0-9])/i.test(q) &&
      /(?:구독|월\s*[0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원)|0원\s*결합)/i.test(q) &&
      !/(?:\s|^)vs(?:\s|$)|양면\s*비교|한눈(?:에)?\s*비교/i.test(q));
  if (isMixedSetPurchaseIntent) {
    return 'mixed_set';
  }

  const hasBothGeneralAndSubIntent =
    /일반\s*(?:구매)?\s*[+·,/&와과]\s*구독|구독\s*(?:구매)?\s*[+·,/&와과]\s*일반|동시\s*연출/i.test(
      q
    );
  if (hasBothGeneralAndSubIntent) {
    return codesForIntent.length >= 2 || /세트|패키지|혼수|입주/i.test(q)
      ? 'mixed_set'
      : 'hybrid_combo';
  }
  if (/비교\s*(?:표|POP|보드|해\s*줘|만들어)|(?:\s|^)VS(?:\s|$)|맞대결|라이벌\s*비교|베스트\s*[34]\s*비교/i.test(q)) {
    return 'compare';
  }
  if (/구독\s*(?:세트|패키지|다품목|결합)|다품목\s*구독/i.test(q)) {
    return 'sub_set';
  }
  if (/(?:일반|일시불|혼수|입주|동시구매|다품목)\s*(?:세트|패키지)/i.test(q) && !/구독/i.test(q)) {
    return 'general_set';
  }
  if (/구독\s*(?:단품|쇼카드|특가|POP)/i.test(q)) {
    return 'sub_single';
  }
  if (/(?:일반\s*단품|진열\s*특가|손글씨\s*특가|가격표\s*도크)/i.test(q) && !/구독/i.test(q)) {
    return 'general_single';
  }

  // 2) 현재 카테고리가 이미 비교표·커팅·설명형·세트·구독 중 하나라면 사용자의 현재 탭 선택을 충실히 유지!
  if (currentCategory !== 'general_single') {
    return currentCategory;
  }

  // 3) 기본 탭(general_single) 상태에서 여러 모델 + 월 구독료가 나열된 경우 자동 전환 보조
  const codes = extractModelCodesFromText(q);
  const monthlyMatches = q.match(/월\s*[0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원)/g) || [];
  if (codes.length >= 2 && monthlyMatches.length >= 2) {
    return 'sub_set';
  }
  if (
    monthlyMatches.length >= 1 &&
    /(?:행사가|판매가|일시불|최대\s*혜택가|일반가)\s*[:：]?\s*[0-9]/i.test(q)
  ) {
    return codes.length >= 2 && !/(?:\s|^)vs(?:\s|$)|비교/i.test(q)
      ? 'mixed_set'
      : 'hybrid_combo';
  }
  if (codes.length === 1 && monthlyMatches.length >= 1 && !/(?:행사가|판매가|일시불)\s*[0-9]/i.test(q)) {
    return 'sub_single';
  }

  return currentCategory;
}

/**
 * 한 줄 자연어에서 품목/모델 세그먼트들을 정밀 분리 파싱 (오프라인 & 온라인 검증 겸용)
 */
export function parsePromptSegmentsDeterministic(promptText: string): {
  segments: ParsedSegmentItem[];
  globalSubPeriod: 36 | 60;
  globalBaseTotalWon: number;
  globalFinalTotalWon: number;
  globalCardMonthlyDiscountWon: number;
  themeNote: string;
} {
  const q = String(promptText || '').trim();
  const globalSubPeriod: 36 | 60 = /36\s*개월|3\s*년\s*구독/i.test(q) ? 36 : 60;

  let globalBaseTotalWon = 0;
  let globalFinalTotalWon = 0;
  const baseTotalM = q.match(/(?:합산|정상\s*합산|정상가|기준가|출고가)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원))/i);
  if (baseTotalM) {
    globalBaseTotalWon = parseFlexibleKoreanPriceWon(baseTotalM[1]);
  }
  const finalTotalM = q.match(/(?:세트\s*행사가|최종\s*혜택가|최대\s*혜택가|최종\s*체감가|최종\s*행사가|체감가|세트\s*가격|행사가|특가|판매가)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원))/i);
  if (finalTotalM) {
    globalFinalTotalWon = parseFlexibleKoreanPriceWon(finalTotalM[1]);
  }

  let globalCardMonthlyDiscountWon = 0;
  const cardDiscM = q.match(/(?:제휴\s*카드|카드\s*할인|카드\s*혜택)\s*(?:월\s*)?[-ㅡ]?\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|천원|원))/i);
  if (cardDiscM) {
    globalCardMonthlyDiscountWon = parseMonthlySubscriptionFeeWon(cardDiscM[1]);
  }

  // 구분자: 줄바꿈, '/', ' vs ', ',', '+' (단 숫자 천단위 콤마 42,900 및 '+0원 결합' 토큰 보호!)
  const protectedTokens = q
    .replace(/(\d),(\d{3})(?![0-9])/g, '$1__COMMA__$2')
    .replace(/\+\s*0\s*원/g, '__PLUS_ZERO_WON__');
  const rawParts = protectedTokens
    .split(/\n+|\s+(?:vs|VS|대)\s+|\s*[\/+]\s*|,\s*/)
    .map((s) =>
      s
        .replace(/__COMMA__/g, ',')
        .replace(/__PLUS_ZERO_WON__/g, '+0원')
        .trim()
    )
    .filter(Boolean);

  const segments: ParsedSegmentItem[] = [];

  for (const part of rawParts) {
    // 순수 멘트/혜택 지시 조각이고 모델/품목 단서가 없으면 themeNote로 보존
    const codes = extractModelCodesFromText(part);
    const hasApplianceWord =
      /(TV|올레드|QLED|냉장고|김치|세탁|건조|워시|콤보|타워|에어컨|무풍|휘센|밥솥|음식물|식기세척|청소기|로보락|다이슨|공기청정|정수기|노트북|그램|스탠바이미|안마)/i.test(
        part
      );
    const isZero = /\+?\s*0\s*원\s*(?:결합|증정|추가|구독)|무상\s*결합/i.test(part);

    if (codes.length === 0 && !hasApplianceWord && rawParts.length > 1) {
      continue;
    }

    const modelCode = codes[0] || '';
    const subPeriod: 36 | 60 = /36\s*개월|3\s*년/i.test(part)
      ? 36
      : /60\s*개월|5\s*년/i.test(part)
      ? 60
      : globalSubPeriod;

    // 월 구독료 추출 ('월 42,900원', '기존 월 28,900원 -> 월 21,900원', '구독료 39900원', '월 4.2만')
    let monthlySubWon = 0;
    let baseMonthlySubWon = 0;
    if (!isZero) {
      const allMonthlyMatches = Array.from(
        part.matchAll(/(?:(기존|원래|정상)\s*)?(?:구독\s*월|체감\s*월|월\s*구독료?|월)\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원)?)/gi)
      )
        .map((m) => ({
          isOrig: Boolean(m[1]),
          val: parseMonthlySubscriptionFeeWon(m[2]),
        }))
        .filter((x) => x.val > 0);

      if (allMonthlyMatches.length >= 2) {
        const origHit = allMonthlyMatches.find((x) => x.isOrig);
        const nonOrigHit = allMonthlyMatches.find((x) => !x.isOrig);
        if (origHit && nonOrigHit) {
          monthlySubWon = nonOrigHit.val;
          baseMonthlySubWon = origHit.val > monthlySubWon ? origHit.val : 0;
        } else {
          const vals = allMonthlyMatches.map((x) => x.val);
          monthlySubWon = Math.min(...vals);
          const maxV = Math.max(...vals);
          baseMonthlySubWon = maxV > monthlySubWon ? maxV : 0;
        }
      } else if (allMonthlyMatches.length === 1) {
        monthlySubWon = allMonthlyMatches[0].val;
      } else if (/구독/.test(q)) {
        const bareWonM = part.match(/(?<![0-9A-Za-z])([1-9][0-9],[0-9]{3}|[1-9][0-9]{4})\s*원?(?![0-9가-힣A-Za-z])/);
        if (bareWonM) {
          monthlySubWon = parseMonthlySubscriptionFeeWon(bareWonM[1]);
        }
      }
    }

    // 일시불 기준가 & 행사가 추출 (월 구독료 부분 제거 후 추출)
    const partWithoutMonthly = part
      .replace(/(?:구독\s*월|체감\s*월|월\s*구독료?|월)\s*[0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원)?/gi, ' ')
      .replace(/(?:36|60)\s*개월/g, ' ');

    let basePriceWon = 0;
    let salePriceWon = 0;
    const explicitBaseM = partWithoutMonthly.match(
      /(?:정상가|기준가|출고가|정가)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원))/i
    );
    if (explicitBaseM) {
      basePriceWon = parseFlexibleKoreanPriceWon(explicitBaseM[1]);
    }
    const explicitSaleM = partWithoutMonthly.match(
      /(?:최대\s*혜택가|최종\s*혜택가|최종\s*체감가|최종\s*행사가|체감가|혜택가|행사가|할인가|판매가|진열가|특가)\s*[:：]?\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원))/i
    );
    if (explicitSaleM) {
      salePriceWon = parseFlexibleKoreanPriceWon(explicitSaleM[1]);
    }

    if (!salePriceWon) {
      const allPriceMatches = Array.from(
        partWithoutMonthly.matchAll(/([0-9,]+(?:\.[0-9]+)?)\s*(만원|만\s*원|만|원)(?![가-힣A-Za-z0-9])/g)
      ).filter((pm) => {
        const full = pm[0];
        if (/^0\s*원/.test(full)) return false;
        const w = parseFlexibleKoreanPriceWon(full);
        return w >= 50000; // 일반 가전 판매가는 최소 5만원 이상 (월 구독료 오인 방지)
      });

      if (allPriceMatches.length >= 2) {
        const p1 = parseFlexibleKoreanPriceWon(allPriceMatches[0][0]);
        const p2 = parseFlexibleKoreanPriceWon(allPriceMatches[1][0]);
        basePriceWon = Math.max(p1, p2);
        salePriceWon = Math.min(p1, p2);
      } else if (allPriceMatches.length === 1) {
        salePriceWon = parseFlexibleKoreanPriceWon(allPriceMatches[0][0]);
      }
    }

    const rankM = part.match(/([1-4])\s*(?:위|번)/);
    const rankNum = rankM ? (Number(rankM[1]) as 1 | 2 | 3 | 4) : undefined;

    const brand = detectBrandFromText(part);
    const categoryLabel = inferApplianceCategoryLabel(part);

    // 깔끔한 표시용 모델명 정리 (지시어·브랜드 단독 잔여물 제거)
    const cleanedName = partWithoutMonthly
      .replace(new RegExp(modelCode || '__NONE__', 'gi'), ' ')
      .replace(/[0-9,]+(?:\.[0-9]+)?\s*(?:만원|만\s*원|만|원)/g, ' ')
      .replace(
        /(?:판매\s*)?[1-4]\s*(?:위|번)|정상가|기준가|출고가|최대\s*혜택가|최종\s*혜택가|최종\s*체감가|체감가|혜택가|행사가|진열가|특가|구독\s*세트(?:로)?|일반\s*세트(?:로)?|구독\s*단품(?:으로)?|일반\s*단품(?:으로)?|비교\s*(?:표|POP|보드)(?:로)?|(?:가성비|프리미엄|실속|신혼|혼수|입주)?\s*(?:추천|위주|컨셉|멘트)(?:으로|로)?.*|(?:다\s*)?(?:만들어|넣어|채워|써|완성해)\s*줘.*|\+?\s*0\s*원\s*결합/gi,
        ' '
      )
      .replace(/\b(?:삼성전자|삼성|SAMSUNG|LG전자|LG|엘지|TCL|쿠쿠|쿠첸|로보락|다이슨|미닉스|샤오미|하이얼)\b/gi, ' ')
      .replace(/(?:삼성전자|삼성|LG전자|엘지)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    segments.push({
      rawSegment: part,
      brand,
      categoryLabel,
      modelCode,
      modelName: sanitizeRetailCopy(cleanedName.replace(/(?:제휴카드|청구\s*할인|캐시백|특당|특별\s*혜택|혜택)\s*멘트.*/gi, '').trim()).slice(0, 22) || categoryLabel,
      salePriceWon,
      basePriceWon: basePriceWon > salePriceWon && salePriceWon > 0 ? basePriceWon : 0,
      baseMonthlySubWon,
      monthlySubWon,
      subPeriod,
      isZeroAddon: isZero,
      rankNum,
      customNote: '',
    });
  }

  return {
    segments,
    globalSubPeriod,
    globalBaseTotalWon,
    globalFinalTotalWon,
    globalCardMonthlyDiscountWon,
    themeNote: q,
  };
}

interface GeminiUniversalExtractionJson {
  targetCategory?: PopPrimaryCategory;
  headline?: string;
  kicker?: string;
  subLead?: string;
  stockBadge?: string;
  benefitLine?: string;
  periodText?: string;
  tileKeyword?: string;
  priceLabel?: string;
  subPeriodMonths?: number;
  basePriceWon?: number;
  finalPriceWon?: number;
  baseMonthlyWon?: number;
  finalMonthlyWon?: number;
  cardMonthlyDiscountWon?: number;
  items?: Array<{
    brand?: string;
    categoryLabel?: string;
    modelCode?: string;
    modelName?: string;
    specs?: string;
    salePriceWon?: number;
    basePriceWon?: number;
    monthlySubWon?: number;
    subPeriod?: number;
    isZeroAddon?: boolean;
    rankBadge?: string;
    recommendTarget?: string;
    recommendReason?: string;
    mainTitle?: string;
    subCopy?: string;
  }>;
}

async function extractUniversalPlanWithGemini(params: {
  apiKey: string;
  promptText: string;
  targetCategory: PopPrimaryCategory;
  branchName: string;
}): Promise<GeminiUniversalExtractionJson | null> {
  const { apiKey, promptText, targetCategory, branchName } = params;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `당신은 롯데하이마트 ${branchName}의 매장 시그니처 POP 수석 AI 디렉터입니다.
매니저가 입력한 한 줄 요청에서 모델코드·브랜드·품목·가격·구독료·멘트 의도를 정밀 추출하고, 빈칸에 들어갈 최고의 매장 세일즈 카피까지 한 번에 완성해 JSON으로만 출력하세요.

[매니저 입력]: "${promptText}"
[적용할 POP 유형]: "${targetCategory}"

[절대 준수 규칙]
1. 가격/구독료 사실성: 매니저 입력에 없는 가격이나 구독료를 절대 임의로 지어내지 마세요(입력에 없으면 0).
   - "374만" -> 3740000, "54.9만원" -> 549000, "월 42,900원" -> 42900 (모두 정확한 원 KRW 숫자로 환산).
   - 기준가(basePriceWon)는 매니저가 명시했고 행사가(finalPriceWon)보다 확실히 높을 때만 넣고, 아니면 0으로 두세요.
2. 구독 기간 엄수: 하이마트 가전 구독 약정 기간은 **36** 또는 **60** (개월) 두 가지만 존재합니다(48, 72 절대 금지).
3. 공정위·매장 컴플라이언스: "청구할인"(→ "제휴카드 캐시백" 사용), "특당", "A동/B동" 표현 절대 금지.
4. 유형별 추출 포인트:
   - "compare"(비교표): items 배열에 2~4개 비교 모델을 순서대로 담고 brand, modelCode(대문자), modelName, salePriceWon, basePriceWon, monthlySubWon, rankBadge("판매 1위" 등), recommendTarget, recommendReason 작성.
   - "sub_set"(구독 세트): items 배열에 각 구독 품목의 categoryLabel("75형 TV" 등), modelCode, monthlySubWon(원 단위 월구독료), subPeriod(36 또는 60), isZeroAddon(+0원 소형 결합 여부)을 담고, headline/kicker/benefitLine을 매력적인 다품목 구독 멘트로 작성.
   - "general_set"(일반 세트): items 배열에 세트 품목들을 담고 basePriceWon(세트 기준가 합계, 없으면 0), finalPriceWon(세트 최종 행사가), headline/kicker/benefitLine 작성.
   - "sub_single"(구독 단품): items[0]에 모델 정보, subPeriodMonths(36 또는 60), baseMonthlyWon(할인 전 월구독료, 없으면 0), finalMonthlyWon(최종 월구독료), headline/kicker/subLead/benefitLine 작성.
   - "general_single"(일반 단품): items[0]에 모델 정보·핵심스펙 3개(specs, 가격숫자 제외), basePriceWon, finalPriceWon, headline/kicker/subLead/stockBadge/benefitLine/tileKeyword(4글자, 예: "단독특가") 작성.
   - "cutting"(커팅 POP): items 배열(1~8개)에 각 다이컷 배지의 categoryLabel(상단 품목/키워드), mainTitle(중앙 큰 글씨 8자 이내, 예: "판매 1위", "단독특가!"), subCopy(하단 보조문구 16자 이내), modelCode(언급 시) 작성.

반드시 아래 JSON 객체만 출력하세요:
{
  "headline": "메인 대제목 (20자 이내)",
  "kicker": "상단 배지 문구 (18자 이내)",
  "subLead": "보조 리드 한 줄 (34자 이내)",
  "stockBadge": "한정/특별배정 짧은 배지 (12자 이내)",
  "benefitLine": "핵심 혜택 요약 한 줄 (34자 이내)",
  "periodText": "명시된 기간이 있을 때만 기재, 없으면 빈문자열",
  "tileKeyword": "4글자 키워드",
  "priceLabel": "가격 라벨 (12자 이내)",
  "subPeriodMonths": 60,
  "basePriceWon": 0,
  "finalPriceWon": 0,
  "baseMonthlyWon": 0,
  "finalMonthlyWon": 0,
  "cardMonthlyDiscountWon": 0,
  "items": [
    {
      "brand": "",
      "categoryLabel": "",
      "modelCode": "",
      "modelName": "",
      "specs": "",
      "salePriceWon": 0,
      "basePriceWon": 0,
      "monthlySubWon": 0,
      "subPeriod": 60,
      "isZeroAddon": false,
      "rankBadge": "",
      "recommendTarget": "",
      "recommendReason": "",
      "mainTitle": "",
      "subCopy": ""
    }
  ]
}`;

    for (const mName of [...GEMINI_MODELS, 'gemini-2.5-flash']) {
      try {
        const resp = await ai.models.generateContent({
          model: mName,
          contents: prompt,
          config: buildGeminiFastConfig(mName, {
            responseMimeType: 'application/json',
            maxOutputTokens: 1800,
          }),
        });
        const parsed = extractJsonObject<GeminiUniversalExtractionJson>(
          String((resp as any)?.text || '')
        );
        if (parsed) return parsed;
      } catch {
        // try next model
      }
    }
  } catch {
    // fallback to deterministic
  }
  return null;
}

function ensureSpecInTargetCategory(
  prev: StorePopSpec,
  targetCat: PopPrimaryCategory,
  promptText: string
): StorePopSpec {
  const curCat = resolvePrimaryCategoryForSpec(prev);
  const designs = getDesignsForPrimaryCategory(targetCat);
  const curVar = getActiveVariantForSpec(prev);

  let chosenTpl = prev.tpl;
  let chosenVar = curVar;

  if (curCat !== targetCat || !designs.some((d) => d.tpl === prev.tpl)) {
    const first = designs[0];
    chosenTpl = first.tpl;
    chosenVar = first.variant;
  }

  // 일반 단품 내에서 진열/손글씨/한정 의도 명시 시 해당 템플릿으로 스마트 매칭
  if (targetCat === 'general_single') {
    if (/진열|전시\s*상품|현품/i.test(promptText)) {
      chosenTpl = 'display';
      chosenVar = prev.displayVariant || 'C';
    } else if (/손글씨|마카|칠판|초크/i.test(promptText)) {
      chosenTpl = 'dock_hand';
      chosenVar = /칠판|네온/i.test(promptText) ? 'D' : 'B';
    } else if (/가격표\s*도크|ESL|행택/i.test(promptText)) {
      chosenTpl = 'dock_hand';
      chosenVar = /행택/i.test(promptText) ? 'F' : 'A';
    } else if (/선착순|긴급|도어버스터|한정\s*특가/i.test(promptText) && curCat !== 'general_single') {
      chosenTpl = 'limited';
      chosenVar = 'B';
    }
  }

  const nextSingleKind: 'sale' | 'sub' = targetCat === 'sub_single' ? 'sub' : 'sale';
  const nextPkgMode: 'sale' | 'sub' = targetCat === 'sub_set' ? 'sub' : 'sale';

  let transitioned = applySmartThemeVariantTransition(
    {
      ...prev,
      primaryCategory: targetCat,
      singleSaleKind: nextSingleKind,
      pkg: {
        ...prev.pkg,
        saleMode:
          targetCat === 'general_set' || targetCat === 'sub_set'
            ? nextPkgMode
            : prev.pkg.saleMode,
      },
    },
    chosenTpl,
    chosenVar,
    prev.month
  );

  const allowedFmts = getAllowedFormatsForCategory(targetCat, chosenTpl);
  const nextFmt: StorePopFormat = allowedFmts.some((f) => f.id === transitioned.fmt)
    ? transitioned.fmt
    : allowedFmts[0]?.id || 'A4';

  transitioned = {
    ...transitioned,
    primaryCategory: targetCat,
    singleSaleKind: nextSingleKind,
    fmt: nextFmt,
  };

  if (prev.styleLocked) {
    transitioned.colorConfig = prev.colorConfig;
    transitioned.typoConfig = prev.typoConfig;
    transitioned.sectorStyles = prev.sectorStyles;
  }

  return transitioned;
}

/**
 * [만능 AI 원클릭 자동 완성 엔진]
 * 전 7개 POP 카테고리 어디서든 모델명·가격·구독월금액·멘트를 자유롭게 던져주면
 * 실사 투명 누끼부터 모든 입력칸과 세일즈 멘트까지 한 번에 정교하게 채워줍니다.
 */
export async function autofillPopSpecFromFreeformPrompt(params: {
  spec: StorePopSpec;
  promptText: string;
  allowCategorySwitch?: boolean;
  onProgress?: (statusMsg: string) => void;
}): Promise<UniversalPopAutofillResult> {
  const { spec, promptText, allowCategorySwitch = true, onProgress } = params;
  const cleanPrompt = String(promptText || '').trim();
  if (!cleanPrompt) {
    throw new Error('모델명, 가격, 월 구독료 또는 원하시는 멘트를 한 줄 입력해 주세요.');
  }

  const prevCat = resolvePrimaryCategoryForSpec(spec);
  const targetCat = detectTargetCategoryFromUniversalPrompt(
    cleanPrompt,
    prevCat,
    allowCategorySwitch
  );
  const categorySwitched = targetCat !== prevCat;
  let workingSpec = ensureSpecInTargetCategory(spec, targetCat, cleanPrompt);

  // ── [7] 설명형 POP ('explain') → 무제약 전 범위 설명형 AI 디렉터 직결 ──
  if (targetCat === 'explain') {
    onProgress?.('설명형 POP 무제약 AI 디렉터가 내용·구도·실사 비주얼을 조립하는 중...');
    const expRes = await composeExplainPopWithAi({
      spec: workingSpec,
      promptText: cleanPrompt,
      autoAdjustOrientation: true,
      autoSyncColor: !workingSpec.styleLocked,
    });
    return {
      nextSpec: expRes.nextSpec,
      targetCategory: 'explain',
      categorySwitched,
      usedGemini: expRes.usedGemini,
      cutoutLoadedCount: 0,
      summary: expRes.summary,
    };
  }

  onProgress?.('입력하신 모델·가격·구독 조건과 맞춤 세일즈 멘트를 분석하는 중...');
  const det = parsePromptSegmentsDeterministic(cleanPrompt);
  const apiKey = await ensureEffectiveGeminiApiKey();
  const aiPlan = apiKey
    ? await extractUniversalPlanWithGemini({
        apiKey,
        promptText: cleanPrompt,
        targetCategory: targetCat,
        branchName: workingSpec.store.branchName || '경기광주점',
      })
    : null;
  const usedGemini = Boolean(aiPlan);

  // ── [5] 비교표 ('compare') — 2~4개 모델 스펙 5줄 + 가격 + 구독료 + 추천멘트 + 전원 실사누끼 ──
  if (targetCat === 'compare') {
    const aiItems = Array.isArray(aiPlan?.items)
      ? aiPlan!.items!.filter(
          (x) => (x?.modelCode && x.modelCode.trim()) || (x?.modelName && x.modelName.trim())
        )
      : [];
    const sourceCount = Math.max(aiItems.length, det.segments.length);
    const modelCount = Math.max(2, Math.min(4, sourceCount || 3));

    const asksVs = /(?:\s|^)VS(?:\s|$)|맞대결|1\s*:\s*1/i.test(cleanPrompt) || sourceCount === 2;
    const nextCompareVariant =
      sourceCount === 4
        ? 'D'
        : asksVs && sourceCount === 2
        ? 'B'
        : workingSpec.compareVariant || 'A';

    const baseCompare = createDefaultCompareBest3Fields();
    const seedModels: CompareModelColumn[] = [
      ...baseCompare.models.slice(0, 3),
      createDefaultFourthCompareModel(),
    ];

    for (let i = 0; i < modelCount; i++) {
      const aiIt = aiItems[i];
      const detIt = det.segments[i];
      const code = (aiIt?.modelCode || detIt?.modelCode || '').trim().toUpperCase();
      const brand =
        sanitizeRetailCopy(aiIt?.brand) ||
        detIt?.brand ||
        detectBrandFromText(`${code} ${aiIt?.modelName || detIt?.modelName || ''}`) ||
        '프리미엄';
      const rawDetName =
        detIt?.modelName && detIt.modelName !== detIt.categoryLabel ? detIt.modelName : '';
      const name =
        stripPriceTokensFromSpecText(aiIt?.modelName) ||
        stripPriceTokensFromSpecText(rawDetName) ||
        '';

      const saleWon = Number(aiIt?.salePriceWon) > 0 ? Number(aiIt!.salePriceWon) : detIt?.salePriceWon || 0;
      const baseWon = Number(aiIt?.basePriceWon) > 0 ? Number(aiIt!.basePriceWon) : detIt?.basePriceWon || 0;
      const subWon = Number(aiIt?.monthlySubWon) > 0 ? Number(aiIt!.monthlySubWon) : detIt?.monthlySubWon || 0;
      const subP = normalizePackageSubPeriod(aiIt?.subPeriod || detIt?.subPeriod, det.globalSubPeriod);

      const saleStr = saleWon > 0 ? formatWonToComparePriceStr(saleWon) : '';
      const rawBaseStr = baseWon > 0 ? formatWonToComparePriceStr(baseWon) : '';
      const validBaseStr = isValidHigherBasePrice(rawBaseStr, saleStr) ? rawBaseStr : '';
      const subStr =
        subWon > 0 ? `${subP}개월 월 ${subWon.toLocaleString('ko-KR')}원` : '';

      seedModels[i] = {
        ...seedModels[i],
        id: `cmp_${i + 1}`,
        rankNum: (i + 1) as 1 | 2 | 3 | 4,
        rankBadge: sanitizeRetailCopy(aiIt?.rankBadge) || `판매 ${i + 1}위`,
        tierTag:
          i === 0
            ? '매장 최다판매 BEST'
            : i === 1
            ? '프리미엄 추천'
            : i === 2
            ? '실속 베스트'
            : '가성비 추천',
        brand,
        modelCode: code,
        modelName: name,
        customImg: '',
        summaryChips: stripPriceTokensFromSpecText(aiIt?.specs) || '',
        salePriceText: saleStr,
        basePriceText: validBaseStr,
        subPeriod: subP,
        subMonthlyText: subStr,
        recommendTarget:
          sanitizeRetailCopy(aiIt?.recommendTarget) || seedModels[i].recommendTarget,
        recommendReason:
          sanitizeRetailCopy(aiIt?.recommendReason) || seedModels[i].recommendReason,
      };
    }

    onProgress?.(`비교 모델 ${modelCount}종의 품목 맞춤 비교항목 5줄과 실사 투명 누끼를 불러오는 중...`);
    const seededCompare = {
      ...workingSpec.compare,
      modelCount: (modelCount === 4 ? 4 : 3) as 3 | 4,
      boardTitle: sanitizeRetailCopy(aiPlan?.headline) || workingSpec.compare.boardTitle,
      boardSubtitle: sanitizeRetailCopy(aiPlan?.subLead) || workingSpec.compare.boardSubtitle,
      vsHighlightLabel: sanitizeRetailCopy(aiPlan?.kicker) || workingSpec.compare.vsHighlightLabel,
      bottomNotice:
        sanitizeRetailCopy(aiPlan?.benefitLine) || workingSpec.compare.bottomNotice,
      models: seedModels,
    };

    const fullCompareRes = await fetchCompareModelsSpecsWithAi({
      compare: seededCompare,
      targetCount: modelCount,
    });

    // 사용자가 명시한 모델코드·가격·구독료·헤드라인이 카탈로그 폴백에 의해 덮어써지지 않도록 100% 보존
    const preservedModels = fullCompareRes.updatedCompare.models.map((col, idx) => {
      if (idx >= modelCount) return col;
      const seed = seedModels[idx];
      const resolvedCode = seed.modelCode || (idx < sourceCount ? '' : col.modelCode);
      const fallbackCleanTitle =
        seed.modelName ||
        (col.modelName && !col.modelName.includes('WL22GEHU') ? col.modelName : '') ||
        [det.segments[idx]?.categoryLabel || '', resolvedCode ? `(${resolvedCode})` : '']
          .filter(Boolean)
          .join(' ')
          .trim() ||
        resolvedCode ||
        col.modelName;
      return {
        ...col,
        brand: seed.brand && seed.brand !== '프리미엄' ? seed.brand : col.brand,
        modelCode: resolvedCode,
        modelName:
          resolvedCode && fallbackCleanTitle && !fallbackCleanTitle.includes(resolvedCode)
            ? `${fallbackCleanTitle} (${resolvedCode})`
            : fallbackCleanTitle,
        salePriceText: seed.salePriceText,
        basePriceText: seed.basePriceText,
        subMonthlyText: seed.subMonthlyText,
      };
    });

    const mergedCompare = {
      ...fullCompareRes.updatedCompare,
      modelCount: (modelCount === 4 ? 4 : 3) as 3 | 4,
      models: preservedModels,
      boardTitle:
        sanitizeRetailCopy(aiPlan?.headline) || fullCompareRes.updatedCompare.boardTitle,
      boardSubtitle:
        sanitizeRetailCopy(aiPlan?.subLead) || fullCompareRes.updatedCompare.boardSubtitle,
    };

    const companionCutting = buildCompanionCuttingFromCompare(
      mergedCompare,
      workingSpec.store.branchName || '경기광주점',
      workingSpec.cutting
    );

    const nextSpec: StorePopSpec = {
      ...workingSpec,
      primaryCategory: 'compare',
      tpl: 'compare_best3',
      compareVariant: nextCompareVariant,
      compare: mergedCompare,
      cutting: companionCutting,
    };

    return {
      nextSpec,
      targetCategory: 'compare',
      categorySwitched,
      usedGemini: usedGemini || fullCompareRes.usedGemini,
      cutoutLoadedCount: fullCompareRes.cutoutLoadedCount,
      summary: `비교표 ${modelCount}개 모델 스펙·가격·추천멘트${
        fullCompareRes.cutoutLoadedCount > 0
          ? ` + 실사 누끼 ${fullCompareRes.cutoutLoadedCount}종`
          : ''
      }을 한 번에 완성했습니다!`,
    };
  }

  // ── [3 & 4] 다품목 일반 세트 ('general_set') & 다품목 구독 세트 ('sub_set') ──
  if (targetCat === 'general_set' || targetCat === 'sub_set') {
    const isSubSet = targetCat === 'sub_set';
    const aiItems = Array.isArray(aiPlan?.items) ? aiPlan!.items! : [];
    const rawCount = Math.max(aiItems.length, det.segments.length);

    const mainEntries: Array<{
      cat: string;
      model: string;
      monthlyFee: number;
      subPeriod: 36 | 60;
      salePriceWon: number;
    }> = [];
    let zeroAddonEntry: { cat: string; model: string; origFeeText: string } | null = null;

    for (let i = 0; i < rawCount; i++) {
      const aiIt = aiItems[i];
      const detIt = det.segments[i];
      const isZero = Boolean(aiIt?.isZeroAddon || detIt?.isZeroAddon);
      const code = (aiIt?.modelCode || detIt?.modelCode || '').trim().toUpperCase();
      const specificDetName =
        detIt?.modelName &&
        detIt.modelName !== '프리미엄 가전' &&
        detIt.modelName.length <= 16
          ? detIt.modelName
          : '';
      const cat =
        sanitizeRetailCopy(aiIt?.categoryLabel || aiIt?.modelName) ||
        specificDetName ||
        detIt?.categoryLabel ||
        inferApplianceCategoryLabel(`${code} ${detIt?.rawSegment || ''}`);
      const monthlyWon =
        Number(aiIt?.monthlySubWon) > 0
          ? parseMonthlySubscriptionFeeWon(aiIt!.monthlySubWon)
          : detIt?.monthlySubWon || 0;
      const subP = normalizePackageSubPeriod(
        aiIt?.subPeriod || detIt?.subPeriod,
        normalizePackageSubPeriod(aiPlan?.subPeriodMonths, det.globalSubPeriod)
      );
      const saleWon =
        Number(aiIt?.salePriceWon) > 0 ? Number(aiIt!.salePriceWon) : detIt?.salePriceWon || 0;

      if (isZero && isSubSet) {
        zeroAddonEntry = {
          cat,
          model: code || cat,
          origFeeText: monthlyWon > 0 ? `월 ${formatWonToCleanManwonNumStr(monthlyWon)}만원 상당` : '결합 특별혜택',
        };
      } else if (code || cat) {
        mainEntries.push({
          cat,
          model: code,
          monthlyFee: monthlyWon,
          subPeriod: subP,
          salePriceWon: saleWon,
        });
      }
    }

    const cappedEntries = mainEntries.slice(0, 6);
    onProgress?.(
      `${isSubSet ? '구독 세트' : '일반 세트'} ${cappedEntries.length}품목 실사 투명 누끼를 병렬로 불러오는 중...`
    );

    let cutoutLoadedCount = 0;
    const builtItems: PackageStageItem[] = await Promise.all(
      cappedEntries.map(async (ent, idx) => {
        let customImg = '';
        let resolvedCat = ent.cat;
        let resolvedModel = ent.model;
        let suggestedW = estimateApplianceBaseWidth(`${ent.cat} ${ent.model}`);

        const lookupQuery = (ent.model || ent.cat).trim();
        if (lookupQuery.length >= 2) {
          try {
            const cut = await fetchModelCutoutWithAi(lookupQuery);
            if (cut.ok && cut.cutoutDataUrl) {
              customImg = cut.cutoutDataUrl;
              cutoutLoadedCount++;
              if (cut.suggestedBaseW) suggestedW = cut.suggestedBaseW;
            }
            if (!resolvedModel && cut.modelCode) resolvedModel = cut.modelCode;
            if ((!resolvedCat || resolvedCat === '프리미엄 가전') && cut.productName) {
              resolvedCat = stripPriceTokensFromSpecText(cut.productName).slice(0, 18);
            }
          } catch {
            // ignore individual cutout failure
          }
        }

        return {
          id: `pk_ai_${idx + 1}_${Date.now().toString(36)}`,
          cat: resolvedCat || `세트 품목 ${idx + 1}`,
          model: resolvedModel,
          customImg,
          cx: 0.5,
          by: 0.9,
          scale: 1,
          baseW: suggestedW,
          flip: false,
          z: idx + 1,
          subPeriod: ent.subPeriod,
          monthlyFee: isSubSet ? ent.monthlyFee : undefined,
        };
      })
    );

    let zeroAddonImg = workingSpec.pkg.zeroAddonImg || '';
    if (zeroAddonEntry && zeroAddonEntry.model) {
      try {
        const zCut = await fetchModelCutoutWithAi(zeroAddonEntry.model);
        if (zCut.ok && zCut.cutoutDataUrl) {
          zeroAddonImg = zCut.cutoutDataUrl;
          cutoutLoadedCount++;
        }
      } catch {
        // ignore
      }
    }

    const laidOutItems =
      builtItems.length > 0 ? computeAutoPackageStageLayout(builtItems) : workingSpec.pkg.items;

    const itemCatSummary = laidOutItems
      .map((x) => x.cat)
      .filter(Boolean)
      .slice(0, 3)
      .join(' + ');

    if (isSubSet) {
      const cardDiscWon =
        Number(aiPlan?.cardMonthlyDiscountWon) > 0
          ? parseMonthlySubscriptionFeeWon(aiPlan!.cardMonthlyDiscountWon)
          : det.globalCardMonthlyDiscountWon;

      const repPeriod = normalizePackageSubPeriod(
        aiPlan?.subPeriodMonths,
        laidOutItems[0]?.subPeriod || det.globalSubPeriod
      );

      let nextPkg = syncPackageSubAutoFields({
        ...workingSpec.pkg,
        saleMode: 'sub',
        freePlaced: false,
        subMonths: `${repPeriod}개월`,
        items: laidOutItems,
        showCardBenefit: cardDiscWon > 0,
        subCardMonthlyDiscount: cardDiscWon,
        zeroAddonEnabled: Boolean(zeroAddonEntry),
        zeroAddonCat: zeroAddonEntry?.cat || workingSpec.pkg.zeroAddonCat,
        zeroAddonModel: zeroAddonEntry?.model || workingSpec.pkg.zeroAddonModel,
        zeroAddonOrigFee: zeroAddonEntry?.origFeeText || workingSpec.pkg.zeroAddonOrigFee,
        zeroAddonImg,
        subKicker:
          sanitizeRetailCopy(aiPlan?.kicker) ||
          `${repPeriod}개월 무상케어 · 초기 목돈 부담 ZERO 다품목 구독`,
        title:
          sanitizeRetailCopy(aiPlan?.headline) ||
          (laidOutItems.length >= 2
            ? `${laidOutItems.length}품목 구독 다 해도 매월 이 금액!`
            : '프리미엄 가전 다품목 구독 패키지'),
        priceLabel: sanitizeRetailCopy(aiPlan?.priceLabel) || '월 통합 체감 구독료',
        period: sanitizeRetailCopy(aiPlan?.periodText) || '',
        condNote:
          sanitizeRetailCopy(aiPlan?.benefitLine) ||
          (itemCatSummary ? `${itemCatSummary} 정품 무상 A/S · 전문 케어 포함` : ''),
      });

      // 품목별 월요금 없이 총 월 구독료만 입력된 경우 보정
      const hasAnyItemFee = laidOutItems.some((x) => (x.monthlyFee || 0) > 0);
      const fallbackTotalMonthlyWon =
        parseMonthlySubscriptionFeeWon(aiPlan?.finalMonthlyWon) ||
        det.segments[0]?.monthlySubWon ||
        0;
      if (!hasAnyItemFee && fallbackTotalMonthlyWon > 0) {
        const manStr = formatWonToCleanManwonNumStr(fallbackTotalMonthlyWon);
        nextPkg = {
          ...nextPkg,
          baseTotal: '',
          finalTotal: manStr,
        };
      }

      return {
        nextSpec: {
          ...workingSpec,
          primaryCategory: 'sub_set',
          tpl: 'package',
          packageVariant: zeroAddonEntry ? 'D' : workingSpec.packageVariant,
          pkg: nextPkg,
        },
        targetCategory: 'sub_set',
        categorySwitched,
        usedGemini,
        cutoutLoadedCount,
        summary: `구독 세트 ${laidOutItems.length}품목 월 구독료·멘트${
          cutoutLoadedCount > 0 ? ` + 실사 누끼 ${cutoutLoadedCount}종` : ''
        }을 한 번에 완성했습니다!`,
      };
    }

    // 일반 다품목 세트 ('general_set')
    const sumSegSaleWon = cappedEntries.reduce((acc, x) => acc + (x.salePriceWon || 0), 0);
    const resolvedFinalWon =
      Number(aiPlan?.finalPriceWon) > 0
        ? Number(aiPlan!.finalPriceWon)
        : det.globalFinalTotalWon > 0
        ? det.globalFinalTotalWon
        : sumSegSaleWon;
    const resolvedBaseWon =
      Number(aiPlan?.basePriceWon) > 0
        ? Number(aiPlan!.basePriceWon)
        : det.globalBaseTotalWon > 0
        ? det.globalBaseTotalWon
        : sumSegSaleWon > resolvedFinalWon
        ? sumSegSaleWon
        : 0;

    const finalManStr = resolvedFinalWon > 0 ? formatWonToCleanManwonNumStr(resolvedFinalWon) : '';
    const rawBaseManStr = resolvedBaseWon > 0 ? formatWonToCleanManwonNumStr(resolvedBaseWon) : '';
    const validBaseManStr = isValidHigherBasePrice(rawBaseManStr, finalManStr)
      ? rawBaseManStr
      : '';
    const diffMan =
      validBaseManStr && finalManStr
        ? Math.round(((resolvedBaseWon - resolvedFinalWon) / 10000) * 10) / 10
        : 0;

    const benefitDesc = sanitizeRetailCopy(aiPlan?.benefitLine);

    return {
      nextSpec: {
        ...workingSpec,
        primaryCategory: 'general_set',
        tpl: 'package',
        pkg: {
          ...workingSpec.pkg,
          saleMode: 'sale',
          freePlaced: false,
          items: laidOutItems,
          subKicker:
            sanitizeRetailCopy(aiPlan?.kicker) ||
            '웨딩 · 입주 · 이사 고객 최다 선택 다품목 패키지',
          period: sanitizeRetailCopy(aiPlan?.periodText) || '',
          title:
            sanitizeRetailCopy(aiPlan?.headline) ||
            (itemCatSummary ? `${itemCatSummary} 다 해도 요 금액!` : '다품목 동시구매 스페셜 세트'),
          priceLabel: sanitizeRetailCopy(aiPlan?.priceLabel) || '세트 최대 혜택 행사가',
          baseTotal: validBaseManStr,
          finalTotal: finalManStr,
          saveOverride: diffMan > 0 ? `총 -${formatManwonClean(diffMan)}만원 특별혜택` : '',
          showCardBenefit: Boolean(benefitDesc),
          cardBenefitTitle: '적용 혜택 요약',
          cardBenefitDesc: benefitDesc,
          condNote: sanitizeRetailCopy(aiPlan?.subLead) || '',
        },
      },
      targetCategory: 'general_set',
      categorySwitched,
      usedGemini,
      cutoutLoadedCount,
      summary: `일반 세트 ${laidOutItems.length}품목 구성·혜택가·멘트${
        cutoutLoadedCount > 0 ? ` + 실사 누끼 ${cutoutLoadedCount}종` : ''
      }을 한 번에 완성했습니다!`,
    };
  }

  // ── [6] 커팅 POP ('cutting') — 다중 다이컷 배지 문구·순위·품목·실사누끼 일괄 완성 ──
  if (targetCat === 'cutting') {
    const aiItems = Array.isArray(aiPlan?.items) ? aiPlan!.items! : [];
    const pureCopyTokens =
      aiItems.length === 0 && det.segments.length === 0
        ? cleanPrompt
            .replace(/(?:커팅\s*(?:POP|배지)?(?:로)?|[0-9]+\s*개\s*배지.*|(?:힘있게|멋지게|깔끔하게)?\s*(?:만들어|채워|써|넣어)\s*줘.*)$/gi, '')
            .split(/[,/\n]+/)
            .map((s) => sanitizeRetailCopy(s).trim())
            .filter(Boolean)
        : [];
    const count = Math.max(aiItems.length, det.segments.length, pureCopyTokens.length, 1);
    const asksDuplicate = /똑같이|동일\s*복사|한\s*가지만\s*반복/i.test(cleanPrompt);

    let cutoutLoadedCount = 0;
    const nextBadges: CuttingBadgeItem[] = await Promise.all(
      Array.from({ length: Math.min(12, count) }, async (_, idx) => {
        const aiIt = aiItems[idx];
        const detIt = det.segments[idx];
        const pureTok = pureCopyTokens[idx] || '';
        const code = (aiIt?.modelCode || detIt?.modelCode || '').trim().toUpperCase();
        const rankProbe = `${aiIt?.mainTitle || ''} ${pureTok}`;
        const rankNum: 0 | 1 | 2 | 3 =
          detIt?.rankNum && detIt.rankNum <= 3
            ? (detIt.rankNum as 1 | 2 | 3)
            : /1\s*위/.test(rankProbe)
            ? 1
            : /2\s*위/.test(rankProbe)
            ? 2
            : /3\s*위/.test(rankProbe)
            ? 3
            : 0;

        let customImg = '';
        let catLabel =
          sanitizeRetailCopy(aiIt?.categoryLabel) ||
          detIt?.categoryLabel ||
          sanitizeRetailCopy(aiPlan?.kicker) ||
          '매장 특별 추천';

        if (code) {
          try {
            const cut = await fetchModelCutoutWithAi(code);
            if (cut.ok && cut.cutoutDataUrl) {
              customImg = cut.cutoutDataUrl;
              cutoutLoadedCount++;
            }
            if (cut.productName && catLabel === '매장 특별 추천') {
              catLabel = stripPriceTokensFromSpecText(cut.productName).slice(0, 16);
            }
          } catch {
            // ignore
          }
        }

        const priceHint =
          detIt?.salePriceWon && detIt.salePriceWon > 0
            ? `혜택가 ${formatWonToComparePriceStr(detIt.salePriceWon)}`
            : detIt?.monthlySubWon && detIt.monthlySubWon > 0
            ? `월 ${detIt.monthlySubWon.toLocaleString('ko-KR')}원`
            : '';

        const mainTitle =
          sanitizeRetailCopy(aiIt?.mainTitle) ||
          pureTok.slice(0, 10) ||
          (rankNum > 0
            ? `판매 ${rankNum}위`
            : detIt?.modelName && detIt.modelName !== '프리미엄 가전'
            ? detIt.modelName.slice(0, 10)
            : sanitizeRetailCopy(aiPlan?.headline)?.slice(0, 10) || `추천 POINT ${idx + 1}`);

        const subCopy =
          sanitizeRetailCopy(aiIt?.subCopy) ||
          priceHint ||
          sanitizeRetailCopy(aiPlan?.subLead)?.slice(0, 18) ||
          '놓치면 아쉬운 단독 혜택!';

        return {
          id: `cut_ai_${idx + 1}_${Date.now().toString(36)}`,
          rankNum,
          topKicker: code || '',
          categoryLabel: catLabel,
          mainTitle,
          subCopy,
          metricBig: rankNum > 0 ? `BEST ${rankNum}` : 'PICK!',
          customImg,
          modelCode: code,
          tiltDeg: idx % 2 === 0 ? -4 : -3,
        };
      })
    );

    let nextFmt = workingSpec.fmt;
    let nextGrid = workingSpec.cutting.sheetGrid;
    if (/1\s*개\s*풀|특대형|초대형|1\s*분할/i.test(cleanPrompt)) {
      nextGrid = '1up';
      nextFmt = /A3/i.test(cleanPrompt) ? 'CUTTING_A3_1UP' : 'CUTTING_A4_1UP';
    } else if (/2\s*분할|2\s*개씩/i.test(cleanPrompt)) {
      nextGrid = '2up';
      nextFmt = /A3/i.test(cleanPrompt) ? 'CUTTING_A3_2UP' : 'CUTTING_A4_2UP';
    } else if (/4\s*분할|4\s*개씩/i.test(cleanPrompt)) {
      nextGrid = '4up';
      nextFmt = /A3/i.test(cleanPrompt) ? 'CUTTING_A3_4UP' : 'CUTTING_A4_4UP';
    } else if (/6\s*분할|6\s*개씩/i.test(cleanPrompt)) {
      nextGrid = '6up';
      nextFmt = /A3/i.test(cleanPrompt) ? 'CUTTING_A3_6UP' : 'CUTTING_A4_6UP';
    }

    return {
      nextSpec: {
        ...workingSpec,
        primaryCategory: 'cutting',
        tpl: 'edge_cutting',
        fmt: nextFmt,
        cutting: {
          ...workingSpec.cutting,
          sheetGrid: nextGrid,
          fillMode: asksDuplicate ? 'duplicate_first' : 'individual',
          previewPageIndex: 0,
          badges: nextBadges,
        },
      },
      targetCategory: 'cutting',
      categorySwitched,
      usedGemini,
      cutoutLoadedCount,
      summary: `커팅 POP 배지 ${nextBadges.length}개 문구${
        cutoutLoadedCount > 0 ? ` + 실사 누끼 ${cutoutLoadedCount}종` : ''
      }를 한 번에 채웠습니다!`,
    };
  }

  // ── [NEW v139] 일반구매 + 가전구독 혼합구매 세트 ('mixed_set') ──
  if (targetCat === 'mixed_set') {
    const segs = det.segments;
    let cutoutLoadedCount = 0;
    const builtStageItems: MixedSetStageItem[] = [];

    for (let i = 0; i < Math.min(6, Math.max(1, segs.length)); i++) {
      const seg = segs[i];
      const aiIt = aiPlan?.items?.[i];
      const code = (aiIt?.modelCode || seg?.modelCode || '').trim().toUpperCase();
      const query = code || aiIt?.modelName || seg?.modelName || '';
      let customImg = '';
      let fetchedName = '';
      let fetchedBrand = '';
      let fetchedSpecs = '';

      if (query) {
        onProgress?.(`[${query}] 실사 투명 누끼 및 스펙 불러오는 중...`);
        try {
          const cut = await fetchModelCutoutWithAi(query);
          if (cut.ok && cut.cutoutDataUrl) {
            customImg = cut.cutoutDataUrl;
            cutoutLoadedCount++;
          }
          fetchedName = stripPriceTokensFromSpecText(cut.productName || cut.brandCat);
          fetchedBrand = cut.brandCat ? cut.brandCat.split(' ')[0] : '';
          fetchedSpecs = stripPriceTokensFromSpecText(cut.specs);
        } catch {
          // ignore
        }
      }

      const catTitle =
        sanitizeRetailCopy(aiIt?.modelName) ||
        fetchedName ||
        seg?.modelName ||
        seg?.categoryLabel ||
        (i === 0 ? '주력 일반가전' : '무상케어 구독가전');
      const specsStr =
        stripPriceTokensFromSpecText(aiIt?.specs) ||
        fetchedSpecs ||
        seg?.customNote ||
        '';

      const saleWon = Number(aiIt?.salePriceWon || seg?.salePriceWon || 0);
      const baseWon = Number(aiIt?.basePriceWon || seg?.basePriceWon || 0);
      const subWon = Number(aiIt?.monthlySubWon || seg?.monthlySubWon || 0);
      const subPeriod = seg?.subPeriod === 36 ? 36 : det.globalSubPeriod;
      const isZero = Boolean(seg?.isZeroAddon);

      const segRawText = `${seg?.rawSegment || ''} ${seg?.customNote || ''}`;
      const explicitSubWord = /구독|월\s*[0-9]|0원\s*결합/i.test(segRawText);
      const explicitGenWord = /일반\s*구매|일시불|일반\s*[0-9]/i.test(segRawText);

      const isSubItem =
        isZero ||
        (subWon > 0 && saleWon === 0) ||
        (explicitSubWord && !explicitGenWord) ||
        (segs.length >= 2 &&
          i === segs.length - 1 &&
          builtStageItems.every((x) => x.purchaseType === 'general'));

      builtStageItems.push(
        createDefaultMixedSetItem({
          id: `mset_ai_${i + 1}`,
          purchaseType: isSubItem ? 'sub' : 'general',
          cat: catTitle,
          model: code,
          brand: fetchedBrand,
          specs: specsStr,
          customImg,
          basePriceMan:
            !isSubItem && baseWon > saleWon && saleWon > 0
              ? formatManwonClean(baseWon / 10000)
              : '',
          finalPriceMan: !isSubItem && saleWon > 0 ? formatManwonClean(saleWon / 10000) : '',
          subPeriod,
          monthlyFee: isSubItem ? subWon : 0,
          isZeroAddon: isSubItem ? isZero : false,
          zeroOrigNote: isZero
            ? subWon > 0
              ? `월 ${subWon.toLocaleString('ko-KR')}원 상당`
              : '월 구독료 0원 결합'
            : '',
        })
      );
    }

    if (builtStageItems.length === 1 && builtStageItems[0].purchaseType === 'general') {
      const m = cleanPrompt.match(/월\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원))/);
      const parsedSub = m ? parseMonthlySubscriptionFeeWon(m[1]) : 0;
      builtStageItems.push(
        createDefaultMixedSetItem({
          id: 'mset_ai_sub_extra',
          purchaseType: 'sub',
          cat: '무상케어 구독가전',
          subPeriod: det.globalSubPeriod,
          monthlyFee: parsedSub,
        })
      );
    }

    const laidOutItems = computeAutoMixedSetStageLayout(builtStageItems);
    const hasZero = laidOutItems.some((x) => x.isZeroAddon);

    const nextMixedSet = recalculateMixedSetTotals({
      mixedSet: {
        ...workingSpec.mixedSet,
        freePlaced: false,
        kicker:
          sanitizeRetailCopy(aiPlan?.kicker) ||
          workingSpec.mixedSet.kicker ||
          `혼수 · 입주 ${laidOutItems.length}품목 스마트 혼합세트`,
        title:
          sanitizeRetailCopy(aiPlan?.headline) ||
          `${laidOutItems.filter((x) => x.purchaseType === 'general').length}품목 일반특가 + ${
            laidOutItems.filter((x) => x.purchaseType === 'sub').length
          }품목 무상구독 세트`,
        subLead:
          sanitizeRetailCopy(aiPlan?.subLead) ||
          workingSpec.mixedSet.subLead,
        items: laidOutItems,
      },
      instantDiscMan: workingSpec.salesCalc.instantDiscMan,
      multiSetDiscMan: workingSpec.salesCalc.multiSetDiscMan,
      extraPointMan: workingSpec.salesCalc.extraPointMan,
      autoTierCashback: workingSpec.salesCalc.autoTierCashback,
      manualCardCashbackMan: workingSpec.salesCalc.manualCardCashbackMan,
      generalCardType: workingSpec.salesCalc.generalCardType,
      hiPreedCounts: workingSpec.salesCalc.hiPreedCounts,
      includeAllCare50k: workingSpec.salesCalc.includeAllCare50k,
    });

    const recommendedVar = hasZero ? 'D' : workingSpec.mixedSetVariant || 'A';

    return {
      nextSpec: {
        ...workingSpec,
        primaryCategory: 'mixed_set',
        tpl: 'mixed_set',
        mixedSetVariant: workingSpec.mixedSetVariant?.startsWith('custom_')
          ? workingSpec.mixedSetVariant
          : recommendedVar,
        mixedSet: nextMixedSet,
      },
      targetCategory: 'mixed_set',
      categorySwitched,
      usedGemini: Boolean(aiPlan),
      cutoutLoadedCount,
      summary: `일반+구독 한 무대 혼합구매 세트(${laidOutItems.length}품목${
        cutoutLoadedCount > 0 ? ` · 실사 누끼 ${cutoutLoadedCount}종` : ''
      }) POP를 한 번에 완성했습니다!`,
    };
  }

  // ── [NEW] 일반+구독 동시 연출 ('hybrid_combo') ──
  if (targetCat === 'hybrid_combo') {
    const segs = det.segments;
    let cutoutLoadedCount = 0;

    const distinctCodesInPrompt = extractModelCodesFromText(cleanPrompt);
    const isSingleModelVsSub =
      distinctCodesInPrompt.length <= 1 &&
      /(?:\s|^)vs(?:\s|$)|양면\s*비교|한눈(?:에)?\s*비교/i.test(cleanPrompt);

    let resolvedMode: HybridComboMode = workingSpec.hybrid.mode || 'single_vs_sub';
    if (isSingleModelVsSub) {
      resolvedMode = 'single_vs_sub';
    } else if (segs.length >= 3 || /세트\s*[+·&]\s*세트|혼합\s*(?:세트|패키지)|풀\s*패키지/i.test(cleanPrompt)) {
      resolvedMode = 'set_plus_set';
    } else if (segs.length === 2) {
      resolvedMode = 'single_plus_single';
    } else if (segs.length === 1) {
      resolvedMode = 'single_vs_sub';
    }

    const builtItems: HybridComboItem[] = [];
    for (let i = 0; i < Math.max(1, segs.length); i++) {
      const seg = segs[i];
      const aiIt = aiPlan?.items?.[i];
      const code = (aiIt?.modelCode || seg?.modelCode || '').trim().toUpperCase();
      const query = code || aiIt?.modelName || seg?.modelName || '';
      let customImg = '';
      let fetchedName = '';
      let fetchedSpecs = '';

      if (query) {
        onProgress?.(`[${query}] 실사 투명 누끼 및 스펙 불러오는 중...`);
        try {
          const cut = await fetchModelCutoutWithAi(query);
          if (cut.ok && cut.cutoutDataUrl) {
            customImg = cut.cutoutDataUrl;
            cutoutLoadedCount++;
          }
          fetchedName = stripPriceTokensFromSpecText(cut.productName || cut.brandCat);
          fetchedSpecs = stripPriceTokensFromSpecText(cut.specs);
        } catch {
          // ignore
        }
      }

      const catTitle =
        sanitizeRetailCopy(aiIt?.modelName) ||
        fetchedName ||
        seg?.modelName ||
        seg?.categoryLabel ||
        '인기 가전';
      const specsStr =
        stripPriceTokensFromSpecText(aiIt?.specs) ||
        fetchedSpecs ||
        seg?.customNote ||
        '';

      const saleWon = Number(aiIt?.salePriceWon || seg?.salePriceWon || 0);
      const baseWon = Number(aiIt?.basePriceWon || seg?.basePriceWon || 0);
      const subWon = Number(aiIt?.monthlySubWon || seg?.monthlySubWon || 0);
      const subPeriod = seg?.subPeriod === 36 ? 36 : det.globalSubPeriod;

      if (resolvedMode === 'single_vs_sub') {
        const mergedSaleWon =
          saleWon || segs.find((s) => s.salePriceWon > 0)?.salePriceWon || 0;
        const mergedBaseWon =
          baseWon || segs.find((s) => s.basePriceWon > 0)?.basePriceWon || 0;
        const mergedSubWon =
          subWon ||
          segs.find((s) => s.monthlySubWon > 0)?.monthlySubWon ||
          (() => {
            const m = cleanPrompt.match(/월\s*([0-9,]+(?:\.[0-9]+)?\s*(?:만원|만|원))/);
            return m ? parseMonthlySubscriptionFeeWon(m[1]) : 0;
          })();
        const finMan = mergedSaleWon > 0 ? formatManwonClean(mergedSaleWon / 10000) : '';
        const basMan =
          mergedBaseWon > mergedSaleWon && mergedSaleWon > 0
            ? formatManwonClean(mergedBaseWon / 10000)
            : '';
        builtItems.push(
          createDefaultHybridComboItem({
            id: 'hyb_gen_1',
            purchaseType: 'general',
            cat: catTitle,
            model: code,
            specs: specsStr,
            customImg,
            basePriceMan: basMan,
            finalPriceMan: finMan,
          }),
          createDefaultHybridComboItem({
            id: 'hyb_sub_1',
            purchaseType: 'sub',
            cat: catTitle,
            model: code,
            specs: specsStr,
            customImg,
            subPeriod,
            baseMonthlyWon: mergedSubWon,
            finalMonthlyWon: mergedSubWon,
          })
        );
        break;
      } else {
        const isSubSeg =
          seg?.isZeroAddon ||
          (subWon > 0 && saleWon === 0) ||
          (i > 0 && builtItems.every((x) => x.purchaseType === 'general') && i === segs.length - 1 && subWon > 0);
        builtItems.push(
          createDefaultHybridComboItem({
            purchaseType: isSubSeg ? 'sub' : 'general',
            cat: catTitle,
            model: code,
            specs: specsStr,
            customImg,
            basePriceMan:
              !isSubSeg && baseWon > saleWon && saleWon > 0
                ? formatManwonClean(baseWon / 10000)
                : '',
            finalPriceMan: !isSubSeg && saleWon > 0 ? formatManwonClean(saleWon / 10000) : '',
            subPeriod,
            baseMonthlyWon: isSubSeg ? subWon : 0,
            finalMonthlyWon: isSubSeg ? subWon : 0,
            isZeroAddon: Boolean(seg?.isZeroAddon),
          })
        );
      }
    }

    if (!builtItems.some((x) => x.purchaseType === 'general')) {
      builtItems.unshift(createDefaultHybridComboItem({ purchaseType: 'general' }));
    }
    if (!builtItems.some((x) => x.purchaseType === 'sub')) {
      builtItems.push(createDefaultHybridComboItem({ purchaseType: 'sub' }));
    }

    const presetHyb = applyHybridModePresetLabels(
      {
        ...workingSpec.hybrid,
        items: builtItems,
      },
      resolvedMode
    );

    const nextHybrid = recalculateHybridComboTotals({
      hybrid: {
        ...presetHyb,
        headline: sanitizeRetailCopy(aiPlan?.headline) || presetHyb.headline,
        subLead: sanitizeRetailCopy(aiPlan?.subLead) || presetHyb.subLead,
        kicker: sanitizeRetailCopy(aiPlan?.kicker) || presetHyb.kicker,
      },
      instantDiscMan: workingSpec.salesCalc.instantDiscMan,
      multiSetDiscMan: workingSpec.salesCalc.multiSetDiscMan,
      extraPointMan: workingSpec.salesCalc.extraPointMan,
      autoTierCashback: workingSpec.salesCalc.autoTierCashback,
      manualCardCashbackMan: workingSpec.salesCalc.manualCardCashbackMan,
      generalCardType: workingSpec.salesCalc.generalCardType,
      hiPreedCounts: workingSpec.salesCalc.hiPreedCounts,
      includeAllCare50k: workingSpec.salesCalc.includeAllCare50k,
    });

    const nextVar =
      resolvedMode === 'single_vs_sub'
        ? 'A'
        : resolvedMode === 'single_plus_single'
        ? 'C'
        : 'E';

    return {
      nextSpec: {
        ...workingSpec,
        primaryCategory: 'hybrid_combo',
        tpl: 'hybrid_combo',
        hybridVariant: workingSpec.hybridVariant?.startsWith('custom_')
          ? workingSpec.hybridVariant
          : nextVar,
        hybrid: nextHybrid,
      },
      targetCategory: 'hybrid_combo',
      categorySwitched,
      usedGemini: Boolean(aiPlan),
      cutoutLoadedCount,
      summary: `일반+구독 동시 연출 POP(${
        resolvedMode === 'single_vs_sub'
          ? '양면 비교'
          : resolvedMode === 'single_plus_single'
          ? '1+1 결합'
          : '다품목 혼합세트'
      })${cutoutLoadedCount > 0 ? ` + 실사 누끼 ${cutoutLoadedCount}종` : ''}을 완성했습니다!`,
    };
  }

  // ── [1 & 2] 일반 단품 ('general_single') & 구독 단품 ('sub_single') ──
  const isSubSingle = targetCat === 'sub_single';
  const aiFirst = aiPlan?.items?.[0];
  const detFirst = det.segments[0];

  const rawCode = (aiFirst?.modelCode || detFirst?.modelCode || '').trim().toUpperCase();
  const rawNameQuery =
    rawCode ||
    stripPriceTokensFromSpecText(aiFirst?.modelName || detFirst?.modelName || '').trim();

  let cutoutLoadedCount = 0;
  let customImg = workingSpec.single.customImg;
  let resolvedCode = rawCode;
  let resolvedBrandCat = sanitizeRetailCopy([
    sanitizeRetailCopy(aiFirst?.brand) || detFirst?.brand,
    stripPriceTokensFromSpecText(aiFirst?.modelName || aiFirst?.categoryLabel) ||
      (detFirst?.modelName !== '프리미엄 가전' ? detFirst?.modelName : detFirst?.categoryLabel),
  ]
    .filter(Boolean)
    .join(' ')
    .trim());
  let resolvedSpecs = sanitizeRetailCopy(stripPriceTokensFromSpecText(aiFirst?.specs));

  if (rawNameQuery && rawNameQuery.length >= 2) {
    onProgress?.(`"${rawNameQuery}" 모델 실사 투명 누끼와 핵심 스펙을 검색하는 중...`);
    try {
      const cut = await fetchModelCutoutWithAi(rawNameQuery);
      if (cut.ok && cut.cutoutDataUrl) {
        customImg = cut.cutoutDataUrl;
        cutoutLoadedCount = 1;
      }
      if (!resolvedCode && cut.modelCode) resolvedCode = cut.modelCode;
      if (!resolvedBrandCat && (cut.brandCat || cut.productName)) {
        resolvedBrandCat = stripPriceTokensFromSpecText(
          `${cut.brandCat} ${cut.productName}`.trim()
        );
      }
      if (!resolvedSpecs && cut.specs) {
        resolvedSpecs = stripPriceTokensFromSpecText(cut.specs);
      }
    } catch {
      // ignore cutout error
    }
  }

  if (isSubSingle) {
    const subPeriod = normalizeStrictSubPeriod(
      aiPlan?.subPeriodMonths || aiFirst?.subPeriod || detFirst?.subPeriod,
      det.globalSubPeriod
    );
    const finalMonthlyWon =
      parseMonthlySubscriptionFeeWon(aiPlan?.finalMonthlyWon) ||
      parseMonthlySubscriptionFeeWon(aiFirst?.monthlySubWon) ||
      detFirst?.monthlySubWon ||
      0;
    const candidateBaseMonthly =
      parseMonthlySubscriptionFeeWon(aiPlan?.baseMonthlyWon) ||
      detFirst?.baseMonthlySubWon ||
      0;
    const baseMonthlyWon = candidateBaseMonthly > finalMonthlyWon ? candidateBaseMonthly : 0;

    const finalCommaStr = finalMonthlyWon > 0 ? finalMonthlyWon.toLocaleString('ko-KR') : '';
    const baseCommaStr =
      baseMonthlyWon > finalMonthlyWon && finalMonthlyWon > 0
        ? baseMonthlyWon.toLocaleString('ko-KR')
        : '';

    const calcRes = computeSingleSubscriptionResult({
      monthlyFeeRaw: String(baseMonthlyWon || finalMonthlyWon || ''),
      period: subPeriod,
      careLabel: workingSpec.salesCalc.subCareLabel,
      cardId: 'none',
      cardTierId: '',
      hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    });

    const headline =
      sanitizeRetailCopy(aiPlan?.headline) ||
      `${resolvedBrandCat || '인기 가전'} 무상케어 구독 특별전`;
    const kicker =
      sanitizeRetailCopy(aiPlan?.kicker) || `${subPeriod}개월 안심 무상케어 가전구독`;
    const lead =
      sanitizeRetailCopy(aiPlan?.subLead) ||
      '초기 목돈 부담 ZERO! 무상 A/S 연장과 전문 케어까지 한 번에 누리세요';
    const benefit =
      sanitizeRetailCopy(aiPlan?.benefitLine) || calcRes.autoSubBenefitLine;

    const nextColor = workingSpec.styleLocked
      ? workingSpec.colorConfig
      : pickContextAwareDesignerPalette({
          category: 'sub_single',
          tpl: workingSpec.tpl,
          variant: getActiveVariantForSpec(workingSpec),
          productText: `${resolvedBrandCat} ${resolvedCode} ${headline}`,
          month: workingSpec.month,
          current: workingSpec.colorConfig,
        });

    return {
      nextSpec: {
        ...workingSpec,
        primaryCategory: 'sub_single',
        singleSaleKind: 'sub',
        colorConfig: nextColor,
        salesCalc: {
          ...workingSpec.salesCalc,
          calcMode: 'sub_single',
          subPeriod,
          subMonthlyFeeWon: baseCommaStr || finalCommaStr,
        },
        single: {
          ...workingSpec.single,
          kicker,
          stockBadge: sanitizeRetailCopy(aiPlan?.stockBadge) || '구독 특별배정',
          period: sanitizeRetailCopy(aiPlan?.periodText) || '',
          lead,
          headline,
          brandCat: resolvedBrandCat || workingSpec.single.brandCat,
          modelCode: resolvedCode || workingSpec.single.modelCode,
          specs: resolvedSpecs || workingSpec.single.specs,
          priceLabel: sanitizeRetailCopy(aiPlan?.priceLabel) || `${subPeriod}개월 월 체감 구독료`,
          basePrice: baseCommaStr,
          finalPrice: finalCommaStr,
          benefit,
          customImg,
        },
        dockHand: {
          ...workingSpec.dockHand,
          topTargetKicker: kicker,
          tileKeyword: (sanitizeRetailCopy(aiPlan?.tileKeyword) || '구독특가').slice(0, 4),
          twoLineSubHeadline: headline,
          brandCat: resolvedBrandCat || workingSpec.dockHand.brandCat,
          modelCode: resolvedCode || workingSpec.dockHand.modelCode,
          featureOneLine: lead,
          specPills: resolvedSpecs || workingSpec.dockHand.specPills,
          subMonthlyText: finalCommaStr ? `월 ${finalCommaStr}원` : '',
          subPeriodNote: `${subPeriod}개월 가전구독 · 무상케어 포함`,
          cardBenefitNote: benefit,
          customImg,
        },
      },
      targetCategory: 'sub_single',
      categorySwitched,
      usedGemini,
      cutoutLoadedCount,
      summary: `구독 단품(${subPeriod}개월) 모델·월구독료·멘트${
        cutoutLoadedCount > 0 ? ' + 실사 투명 누끼' : ''
      }를 한 번에 완성했습니다!`,
    };
  }

  // 일반 단품 ('general_single' — 쇼카드 / 한정특가 / 진열보증 / 도크·손글씨 전 필드 동시 동기화!)
  const saleWon =
    Number(aiPlan?.finalPriceWon) > 0
      ? Number(aiPlan!.finalPriceWon)
      : Number(aiFirst?.salePriceWon) > 0
      ? Number(aiFirst!.salePriceWon)
      : det.globalFinalTotalWon > 0
      ? det.globalFinalTotalWon
      : detFirst?.salePriceWon || 0;

  const baseWon =
    Number(aiPlan?.basePriceWon) > 0
      ? Number(aiPlan!.basePriceWon)
      : Number(aiFirst?.basePriceWon) > 0
      ? Number(aiFirst!.basePriceWon)
      : det.globalBaseTotalWon > 0
      ? det.globalBaseTotalWon
      : detFirst?.basePriceWon || 0;

  const finalManStr = saleWon > 0 ? formatWonToCleanManwonNumStr(saleWon) : '';
  const rawBaseManStr = baseWon > 0 ? formatWonToCleanManwonNumStr(baseWon) : '';
  const validBaseManStr = isValidHigherBasePrice(rawBaseManStr, finalManStr)
    ? rawBaseManStr
    : '';

  const headline =
    sanitizeRetailCopy(aiPlan?.headline) ||
    (resolvedBrandCat ? `${resolvedBrandCat} 특별 행사가` : '매장 단독 베스트 추천 특가');
  const kicker =
    sanitizeRetailCopy(aiPlan?.kicker) || 'BEST PICK · 매장 특별 추천';
  const lead =
    sanitizeRetailCopy(aiPlan?.subLead) ||
    '매장에서 직접 실물을 확인하고 최대 체감 혜택가로 만나보세요';
  const stockBadge =
    sanitizeRetailCopy(aiPlan?.stockBadge) || '특별배정 한정수량';
  const benefit =
    sanitizeRetailCopy(aiPlan?.benefitLine) || '';
  const period = sanitizeRetailCopy(aiPlan?.periodText) || '';
  const tileKw = (sanitizeRetailCopy(aiPlan?.tileKeyword) || '단독특가').slice(0, 4);

  return {
    nextSpec: {
      ...workingSpec,
      primaryCategory: 'general_single',
      singleSaleKind: 'sale',
      single: {
        ...workingSpec.single,
        kicker,
        stockBadge,
        period,
        lead,
        headline,
        brandCat: resolvedBrandCat || workingSpec.single.brandCat,
        modelCode: resolvedCode || workingSpec.single.modelCode,
        specs: resolvedSpecs || workingSpec.single.specs,
        priceLabel: sanitizeRetailCopy(aiPlan?.priceLabel) || '최대 혜택 행사가',
        basePrice: validBaseManStr,
        finalPrice: finalManStr,
        benefit,
        customImg,
      },
      display: {
        ...workingSpec.display,
        badgeText: stockBadge || workingSpec.display.badgeText,
        brandCat: resolvedBrandCat || workingSpec.display.brandCat,
        modelCode: resolvedCode || workingSpec.display.modelCode,
        headline,
        specs: resolvedSpecs || workingSpec.display.specs,
        listPrice: validBaseManStr,
        displayPrice: finalManStr,
        benefit,
        customImg,
      },
      dockHand: {
        ...workingSpec.dockHand,
        topTargetKicker: kicker,
        tileKeyword: tileKw,
        twoLineSubHeadline: headline,
        brandCat: resolvedBrandCat || workingSpec.dockHand.brandCat,
        modelCode: resolvedCode || workingSpec.dockHand.modelCode,
        featureOneLine: lead,
        specPills: resolvedSpecs || workingSpec.dockHand.specPills,
        listPrice: validBaseManStr,
        salePrice: finalManStr,
        subMonthlyText: '',
        subPeriodNote: '',
        cardBenefitNote: benefit,
        customImg,
      },
    },
    targetCategory: 'general_single',
    categorySwitched,
    usedGemini,
    cutoutLoadedCount,
    summary: `단품 모델·스펙·가격·맞춤 멘트${
      cutoutLoadedCount > 0 ? ' + 실사 투명 누끼' : ''
    }를 한 번에 채웠습니다!`,
  };
}
