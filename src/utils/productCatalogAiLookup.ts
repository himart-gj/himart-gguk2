import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
  inferCategoryFromModelCode,
} from './aiImageParser';
import {
  inferApplianceVisualKind,
  inferProductSpecsFromModelAndCategory,
  isMaskedModelString,
  loadLocalModelCatalogCache,
  sanitizeHttpsProductImageUrl,
  sanitizeProductSpecList,
  saveModelToLocalCatalogCache,
} from './productCatalogEnricher';
import { ProductVisualKind } from '../types/proposal';

export interface ModelLiveLookupResult {
  ok: boolean;
  modelCode: string;
  category?: string;
  imageUrl?: string;
  keySpecs: string[];
  onlineLowestPrice?: number;
  visualKind: ProductVisualKind;
  sourceNote: string;
}

function cleanLookupModelCode(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/\s+/g, '')
    .toUpperCase();
}

function extractBestImageFromHtml(html: string, baseCode: string): string {
  if (!html) return '';
  const candidates: string[] = [];
  const push = (raw?: string) => {
    const clean = sanitizeHttpsProductImageUrl(
      String(raw || '')
        .replace(/&amp;/g, '&')
        .replace(/\\u0026/g, '&')
    );
    if (clean && !candidates.includes(clean)) candidates.push(clean);
  };

  const danawaMatches = html.match(
    /(?:https?:)?\/\/img\.danawa\.com\/prod_img\/[0-9]+\/[0-9]+\/[0-9]+\/img\/[0-9]+_1\.[a-zA-Z]{3,4}(?:\?[^\s"'<>)]*)?/gi
  );
  if (danawaMatches) danawaMatches.forEach(push);

  const himartMatches = html.match(
    /https?:\/\/static[0-9]*\.e-himart\.co\.kr\/contents\/goods\/[0-9/A-Za-z._-]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>)]*)?/gi
  );
  if (himartMatches) himartMatches.forEach(push);

  const brandMatches = html.match(
    /https?:\/\/(?:images\.samsung\.com|www\.lge\.co\.kr\/kr\/images)\/[^\s"'<>)]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>)]*)?/gi
  );
  if (brandMatches) brandMatches.forEach(push);

  if (baseCode.length >= 5 && candidates.length === 0) {
    const genericRe =
      /https?:\/\/[^\s"'<>)]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>)]*)?/gi;
    let m: RegExpExecArray | null;
    while ((m = genericRe.exec(html)) !== null) {
      if (m[0].toUpperCase().includes(baseCode.slice(0, 6))) {
        push(m[0]);
      }
    }
  }

  return candidates[0] || '';
}

function extractDanawaLowestPriceFromHtml(html: string): number {
  if (!html) return 0;
  // 다나와 검색 결과의 대표 최저가 숫자 추출 (5만원 ~ 3,500만원 사이 가전 유효 가격 필터링)
  const pricePatterns = [
    /class=["'][^"']*price_sect[^"']*["'][\s\S]{0,240}?<strong>\s*([0-9,]{5,11})\s*<\/strong>/gi,
    /class=["'][^"']*rank_one[^"']*["'][\s\S]{0,300}?([0-9]{2,3}(?:,[0-9]{3}){1,2})\s*원/gi,
    /최저가[\s\S]{0,120}?([0-9]{2,3}(?:,[0-9]{3}){1,2})\s*원/gi,
  ];
  const foundPrices: number[] = [];
  for (const re of pricePatterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null) {
      const num = Number(String(m[1] || '').replace(/,/g, ''));
      if (num >= 50_000 && num <= 35_000_000) {
        foundPrices.push(num);
      }
    }
    if (foundPrices.length > 0) break;
  }
  return foundPrices[0] || 0;
}

async function fetchSearchHtmlViaProxy(
  targetUrl: string,
  timeoutMs = 4200
): Promise<string> {
  if (typeof fetch === 'undefined') return '';
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`,
  ];
  for (const pUrl of proxies) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(pUrl, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        const txt = await res.text();
        if (txt && txt.length > 150) return txt;
      }
    } catch {
      clearTimeout(timer);
    }
  }
  return '';
}

interface GeminiCatalogJson {
  category?: string;
  keySpecs?: string[];
  onlineLowestPrice?: number;
  imageUrls?: string[];
}

function parseCatalogJson(rawText: string): GeminiCatalogJson | null {
  const txt = String(rawText || '').trim();
  if (!txt) return null;
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  const s = candidate.indexOf('{');
  const e = candidate.lastIndexOf('}');
  if (s === -1 || e === -1 || e <= s) return null;
  try {
    return JSON.parse(candidate.slice(s, e + 1)) as GeminiCatalogJson;
  } catch {
    return null;
  }
}

async function queryGeminiCatalogAndPrice(
  apiKey: string,
  modelCode: string,
  categoryHint?: string
): Promise<GeminiCatalogJson | null> {
  const ai = new GoogleGenAI({ apiKey });
  const baseCode = modelCode.split('.')[0];
  const prompt = `한국 가전제품 모델명 "${modelCode}" (기본코드 "${baseCode}"${
    categoryHint ? `, 품목: ${categoryHint}` : ''
  })의 핵심 스펙 3가지, 대표 상품 이미지 URL, 그리고 현재 한국 온라인 쇼핑몰(다나와·네이버쇼핑 정품 새상품 기준, 중고/리퍼/렌탈 제외) 참고 최저가를 검색하여 아래 JSON만 출력하세요:
{
  "category": "품목명 (예: 냉장고, 워시타워, TV, 식기세척기 등)",
  "keySpecs": ["용량/크기 핵심스펙1", "에너지효율/패널 핵심스펙2", "대표기능 핵심스펙3"],
  "onlineLowestPrice": 3290000,
  "imageUrls": ["https://로 시작하는 정면 대표 상품 이미지 .jpg/.png/.webp URL 최대 3개"]
}
주의: keySpecs에는 가격 숫자를 넣지 말고 순수 제품 스펙만 짧게(각 18자 이내) 적으세요. 온라인 최저가를 확인할 수 없으면 onlineLowestPrice는 0으로 적으세요.`;

  const models = [...GEMINI_MODELS, 'gemini-2.5-flash'];
  for (const mName of models) {
    try {
      const resp = await ai.models.generateContent({
        model: mName,
        contents: prompt,
        config: {
          ...buildGeminiFastConfig(mName, { maxOutputTokens: 900 }),
          tools: [{ googleSearch: {} }],
        },
      });
      const parsed = parseCatalogJson(String(resp.text || ''));
      if (parsed) return parsed;
    } catch {
      // try next model
    }
  }
  return null;
}

export async function lookupSingleModelCatalogAndOnlinePrice(params: {
  modelName: string;
  category?: string;
  fallbackStorePrice?: number;
}): Promise<ModelLiveLookupResult> {
  const cleanCode = cleanLookupModelCode(params.modelName);
  const visualKind = inferApplianceVisualKind(cleanCode, params.category);
  const defaultSpecs = inferProductSpecsFromModelAndCategory(
    cleanCode,
    params.category,
    visualKind
  );

  if (!cleanCode || cleanCode.length < 3 || isMaskedModelString(cleanCode)) {
    return {
      ok: false,
      modelCode: cleanCode,
      category: params.category,
      keySpecs: defaultSpecs,
      visualKind,
      sourceNote: '유효한 전체 모델코드를 입력해 주세요.',
    };
  }

  const cached = loadLocalModelCatalogCache()[cleanCode];
  const baseCode = cleanCode.split('.')[0];
  const apiKey = await ensureEffectiveGeminiApiKey();

  const [danawaHtml, himartHtml, geminiJson] = await Promise.all([
    fetchSearchHtmlViaProxy(
      `https://search.danawa.com/dsearch.php?k1=${encodeURIComponent(baseCode)}`,
      4200
    ),
    fetchSearchHtmlViaProxy(
      `https://www.e-himart.co.kr/app/search/totalSearch?query=${encodeURIComponent(
        baseCode
      )}`,
      4200
    ),
    apiKey
      ? queryGeminiCatalogAndPrice(apiKey, cleanCode, params.category)
      : Promise.resolve(null),
  ]);

  const geminiImg = Array.isArray(geminiJson?.imageUrls)
    ? geminiJson!.imageUrls
        .map((u) => sanitizeHttpsProductImageUrl(u))
        .find(Boolean) || ''
    : '';
  const danawaImg = extractBestImageFromHtml(danawaHtml, baseCode);
  const himartImg = extractBestImageFromHtml(himartHtml, baseCode);

  const resolvedImageUrl =
    danawaImg ||
    himartImg ||
    geminiImg ||
    sanitizeHttpsProductImageUrl(cached?.imageUrl) ||
    undefined;

  const geminiSpecs = sanitizeProductSpecList(geminiJson?.keySpecs);
  const resolvedSpecs =
    geminiSpecs.length >= 2
      ? geminiSpecs
      : cached?.keySpecs && cached.keySpecs.length >= 2
      ? cached.keySpecs
      : defaultSpecs;

  const danawaPrice = extractDanawaLowestPriceFromHtml(danawaHtml);
  const rawGeminiPrice = Math.round(Number(geminiJson?.onlineLowestPrice) || 0);
  const geminiPrice =
    rawGeminiPrice >= 50_000 && rawGeminiPrice <= 35_000_000 ? rawGeminiPrice : 0;

  const resolvedOnlinePrice =
    danawaPrice > 0
      ? danawaPrice
      : geminiPrice > 0
      ? geminiPrice
      : cached?.onlineLowestPrice && cached.onlineLowestPrice > 0
      ? cached.onlineLowestPrice
      : undefined;

  const resolvedCategory =
    (params.category || '').trim() ||
    (geminiJson?.category || '').trim() ||
    inferCategoryFromModelCode(cleanCode);

  const resolvedKind = inferApplianceVisualKind(
    cleanCode,
    resolvedCategory,
    visualKind
  );

  saveModelToLocalCatalogCache(cleanCode, {
    visualKind: resolvedKind,
    keySpecs: resolvedSpecs,
    imageUrl: resolvedImageUrl,
    onlineLowestPrice: resolvedOnlinePrice,
  });

  return {
    ok: Boolean(resolvedImageUrl || resolvedOnlinePrice || resolvedSpecs.length > 0),
    modelCode: cleanCode,
    category: resolvedCategory !== '가전품목' ? resolvedCategory : params.category,
    imageUrl: resolvedImageUrl,
    keySpecs: resolvedSpecs,
    onlineLowestPrice: resolvedOnlinePrice,
    visualKind: resolvedKind,
    sourceNote: resolvedOnlinePrice
      ? '이미지 · 스펙 · 온라인 최저가 조회 완료'
      : '이미지 · 핵심 스펙 매칭 완료 (최저가는 직접 입력/보정 가능)',
  };
}
