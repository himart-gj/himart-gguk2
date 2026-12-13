import { stripPriceTokensFromSpecText } from './storePopStudioConfig';
import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
  inferCategoryFromModelCode,
} from '../utils/aiImageParser';
import {
  cutoutImageWithAspect,
  estimateApplianceBaseWidth,
} from './storePopStudioConfig';

export interface AiModelCutoutResult {
  ok: boolean;
  modelCode: string;
  brandCat: string;
  productName: string;
  specs: string;
  cutoutDataUrl: string;
  suggestedBaseW: number;
  sourceNote: string;
  needsApiKey?: boolean;
  errorMessage?: string;
}

interface GeminiProductLookupJson {
  brand?: string;
  category?: string;
  productName?: string;
  keySpecs?: string[];
  imageUrls?: string[];
  productPageUrls?: string[];
}

function cleanModelCodeQuery(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
}

function inferBrandFromModelCode(code: string): string {
  const m = code.toUpperCase();
  if (
    /^(RF|RB|RT|RS|RM|RQ|RP|RW|DW|WA|WD|WF|WH|DV|DF|AF|AJ|AR|AC|AX|AY|KQ|KU|UN|LH|NZ|NK|BESPOKE|NT|NP|SM-)/.test(
      m
    )
  ) {
    return '삼성';
  }
  if (
    /^(M\d{3}|T\d{3}|S\d{3}|Z\d{3}|K\d{3}|R\d{3}|F\d{2}|FX|W\d{2}|RD|RH|U\d{2}|OLED|QNED|\d{2}U|\d{2}Q|\d{2}N|\d{2}L|FQ|SQ|SW|AS|DQ|A9|AX|CD|DIOS|OBJET|\d{2}Z9)/.test(
      m
    )
  ) {
    return 'LG';
  }
  if (/^CRP|^CJH|^CBT/.test(m)) return '쿠쿠';
  if (/^CUCHEN|^CRT|^CRH/.test(m)) return '쿠첸';
  if (/^S8|^S7|^QREVO|^ROBOROCK/.test(m)) return '로보락';
  if (/^HD\d|^SV\d|^TP\d|^PH\d/.test(m)) return '다이슨';
  return '';
}

function normalizeCandidateImageUrl(rawUrl: string): string {
  let u = String(rawUrl || '').trim();
  if (!u || u.startsWith('data:')) return u;
  u = u.replace(/&amp;/g, '&').replace(/\\u0026/g, '&');
  if (u.startsWith('//')) u = 'https:' + u;
  if (!/^https?:\/\//i.test(u)) return '';
  if (/\.(svg|gif|ico)(\?|$)/i.test(u)) return '';
  if (/logo|icon|banner|btn_|button|sprite|avatar|badge|blank|noimg|no_image/i.test(u)) {
    return '';
  }
  if (u.includes('img.danawa.com/prod_img/')) {
    const base = u.split('?')[0];
    return `${base}?shrink=1500:1500`;
  }
  return u;
}

function extractImageUrlsFromHtml(html: string, modelBase: string): string[] {
  const found: string[] = [];
  const pushUnique = (raw: string) => {
    const norm = normalizeCandidateImageUrl(raw);
    if (norm && !found.includes(norm)) found.push(norm);
  };

  const danawaMatches = html.match(
    /(?:https?:)?\/\/img\.danawa\.com\/prod_img\/[0-9]+\/[0-9]+\/[0-9]+\/img\/[0-9]+_1\.[a-zA-Z]{3,4}(?:\?[^\s"'<>)]*)?/gi
  );
  if (danawaMatches) danawaMatches.forEach(pushUnique);

  const himartMatches = html.match(
    /https?:\/\/static[0-9]*\.e-himart\.co\.kr\/contents\/goods\/[0-9/A-Za-z._-]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>)]*)?/gi
  );
  if (himartMatches) himartMatches.forEach(pushUnique);

  const brandMatches = html.match(
    /https?:\/\/(?:images\.samsung\.com|www\.lge\.co\.kr\/kr\/images)\/[^\s"'<>)]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>)]*)?/gi
  );
  if (brandMatches) brandMatches.forEach(pushUnique);

  const metaRe =
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = metaRe.exec(html)) !== null) {
    pushUnique(m[1]);
  }
  const metaRevRe =
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/gi;
  while ((m = metaRevRe.exec(html)) !== null) {
    pushUnique(m[1]);
  }

  if (modelBase.length >= 5) {
    const genericImgRe = /https?:\/\/[^\s"'<>)]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>)]*)?/gi;
    while ((m = genericImgRe.exec(html)) !== null) {
      if (m[0].toUpperCase().includes(modelBase.slice(0, 7))) {
        pushUnique(m[0]);
      }
    }
  }

  return found.slice(0, 12);
}

async function fetchTextViaCorsProxy(targetUrl: string, timeoutMs = 4500): Promise<string> {
  const proxies = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`,
  ];

  for (const pUrl of proxies) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(pUrl, { signal: ctrl.signal });
      window.clearTimeout(timer);
      if (res.ok) {
        const txt = await res.text();
        if (txt && txt.length > 150) return txt;
      }
    } catch {
      window.clearTimeout(timer);
    }
  }
  return '';
}

function loadCorsSafeImage(rawUrl: string, timeoutMs = 5800): Promise<HTMLImageElement | null> {
  const norm = normalizeCandidateImageUrl(rawUrl);
  if (!norm) return Promise.resolve(null);

  const proxyCandidates = [
    `https://wsrv.nl/?url=${encodeURIComponent(norm)}&w=2048&we&output=png`,
    `https://images.weserv.nl/?url=${encodeURIComponent(norm)}&w=2048&we&output=png`,
    norm,
  ];

  return new Promise((resolve) => {
    let idx = 0;
    const tryNext = () => {
      if (idx >= proxyCandidates.length) {
        resolve(null);
        return;
      }
      const currentSrc = proxyCandidates[idx++];
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';

      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        tryNext();
      }, timeoutMs);

      img.onload = () => {
        if (settled) return;
        window.clearTimeout(timer);
        if ((img.naturalWidth || 0) < 130 || (img.naturalHeight || 0) < 130) {
          settled = true;
          tryNext();
          return;
        }
        settled = true;
        resolve(img);
      };

      img.onerror = () => {
        if (settled) return;
        window.clearTimeout(timer);
        settled = true;
        tryNext();
      };

      img.src = currentSrc;
    };

    tryNext();
  });
}

function parseFirstJsonObject(raw: string): GeminiProductLookupJson | null {
  const txt = String(raw || '').trim();
  if (!txt) return null;
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as GeminiProductLookupJson;
  } catch {
    return null;
  }
}

async function queryGeminiModelGrounding(
  apiKey: string,
  modelCode: string
): Promise<{
  parsed: GeminiProductLookupJson | null;
  groundedUrls: string[];
}> {
  const ai = new GoogleGenAI({ apiKey });
  const baseCode = modelCode.split('.')[0];
  const prompt = `한국 가전제품 모델코드 "${modelCode}" (기본코드 "${baseCode}")의 공식 제품 스펙 정보와 흰 배경 정면 대표 상품 이미지 URL을 검색해 JSON으로만 답하세요.
절대 금지 규칙: 인터넷 최저가·출고가·판매가·할인가·구독료 등 어떠한 가격(원/만원) 정보도 검색 결과나 productName·keySpecs에 절대 넣지 마세요(가격은 매장에서 직접 입력함).
반드시 아래 JSON 스키마만 출력하세요(설명 문장 금지):
{
  "brand": "브랜드명 (예: 삼성, LG, 쿠쿠, 다이슨, 로보락 등)",
  "category": "품목명 (예: 비스포크 AI 4도어 냉장고, 올레드 77형 TV, 오브제 워시타워 등)",
  "productName": "가격이 제외된 공식 제품명 요약",
  "keySpecs": ["가격이 제외된 기술/용량/효율 핵심스펙1", "핵심스펙2", "핵심스펙3"],
  "imageUrls": ["직접 열리는 고해상도 .jpg/.png/.webp 대표 상품 이미지 URL 최대 5개 (다나와 img.danawa.com/prod_img, 하이마트 static1.e-himart.co.kr/contents/goods, 삼성 images.samsung.com, LG www.lge.co.kr/kr/images 우선)"],
  "productPageUrls": ["해당 모델의 다나와/하이마트/삼성/LG 상세페이지 URL 최대 4개"]
}`;

  const searchModels = [...GEMINI_MODELS, 'gemini-2.5-flash'];
  for (const mName of searchModels) {
    try {
      const response = await ai.models.generateContent({
        model: mName,
        contents: prompt,
        config: {
          ...buildGeminiFastConfig(mName, { maxOutputTokens: 1500 }),
          tools: [{ googleSearch: {} }],
        },
      });

      const groundedUrls: string[] = [];
      const chunks =
        (response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      for (const ch of chunks) {
        const uri = ch?.web?.uri;
        if (uri && typeof uri === 'string' && !groundedUrls.includes(uri)) {
          groundedUrls.push(uri);
        }
      }

      const parsed = parseFirstJsonObject(String(response.text || ''));
      if (parsed || groundedUrls.length > 0) {
        return { parsed, groundedUrls };
      }
    } catch {
      // try next model in chain
    }
  }

  return { parsed: null, groundedUrls: [] };
}

export async function fetchModelCutoutWithAi(rawModelCode: string): Promise<AiModelCutoutResult> {
  const modelCode = cleanModelCodeQuery(rawModelCode);
  if (modelCode.length < 3) {
    return {
      ok: false,
      modelCode,
      brandCat: '',
      productName: '',
      specs: '',
      cutoutDataUrl: '',
      suggestedBaseW: 0.22,
      sourceNote: '',
      errorMessage: '모델코드를 3자리 이상 입력해 주세요.',
    };
  }

  const baseCode = modelCode.split('.')[0];
  const apiKey = await ensureEffectiveGeminiApiKey();

  const danawaSearchPromise = fetchTextViaCorsProxy(
    `https://search.danawa.com/dsearch.php?k1=${encodeURIComponent(baseCode)}`,
    4800
  );
  const himartSearchPromise = fetchTextViaCorsProxy(
    `https://www.e-himart.co.kr/app/search/totalSearch?query=${encodeURIComponent(baseCode)}`,
    4800
  );
  const geminiPromise = apiKey
    ? queryGeminiModelGrounding(apiKey, modelCode)
    : Promise.resolve({ parsed: null, groundedUrls: [] as string[] });

  const [danawaHtml, himartHtml, geminiOut] = await Promise.all([
    danawaSearchPromise,
    himartSearchPromise,
    geminiPromise,
  ]);

  const parsed = geminiOut.parsed;
  const fallbackBrand = inferBrandFromModelCode(baseCode);
  const fallbackCat = inferCategoryFromModelCode(baseCode);
  const resolvedBrand = (parsed?.brand || fallbackBrand || '').trim();
  const resolvedCat = (
    parsed?.category ||
    (fallbackCat !== '가전품목' ? fallbackCat : '') ||
    ''
  ).trim();
  const brandCat = [resolvedBrand, resolvedCat].filter(Boolean).join(' · ');
  const specs = Array.isArray(parsed?.keySpecs)
    ? stripPriceTokensFromSpecText(
        parsed!.keySpecs.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 3).join(', ')
      )
    : '';

  const candidateImages: string[] = [];
  const pushImg = (u?: string) => {
    if (!u) return;
    const norm = normalizeCandidateImageUrl(u);
    if (norm && !candidateImages.includes(norm)) candidateImages.push(norm);
  };

  if (danawaHtml) {
    extractImageUrlsFromHtml(danawaHtml, baseCode).forEach(pushImg);
  }
  if (himartHtml) {
    extractImageUrlsFromHtml(himartHtml, baseCode).forEach(pushImg);
  }
  if (Array.isArray(parsed?.imageUrls)) {
    parsed!.imageUrls.forEach(pushImg);
  }

  if (candidateImages.length < 2) {
    const pagePool = [
      ...(parsed?.productPageUrls || []),
      ...geminiOut.groundedUrls,
    ].slice(0, 4);
    const pageHtmls = await Promise.all(
      pagePool.map((u) => fetchTextViaCorsProxy(u, 3800))
    );
    for (const html of pageHtmls) {
      if (html) extractImageUrlsFromHtml(html, baseCode).forEach(pushImg);
    }
  }

  for (const imgUrl of candidateImages.slice(0, 8)) {
    const loadedImg = await loadCorsSafeImage(imgUrl);
    if (loadedImg) {
      try {
        const cut = cutoutImageWithAspect(loadedImg);
        return {
          ok: true,
          modelCode,
          brandCat,
          productName: String(parsed?.productName || resolvedCat || modelCode).trim(),
          specs,
          cutoutDataUrl: cut.dataUrl,
          suggestedBaseW: estimateApplianceBaseWidth(`${brandCat} ${modelCode}`, cut.aspect),
          sourceNote: apiKey ? '통합앱 AI 검색 + 2K 초고화질 배경제거 완료' : '실사 검색 + 2K 초고화질 배경제거 완료',
        };
      } catch {
        // try next image candidate
      }
    }
  }

  if (!apiKey) {
    return {
      ok: false,
      modelCode,
      brandCat,
      productName: '',
      specs,
      cutoutDataUrl: '',
      suggestedBaseW: estimateApplianceBaseWidth(modelCode),
      sourceNote: '',
      needsApiKey: true,
      errorMessage:
        '통합앱 AI 키가 아직 설정되지 않았습니다. 통합앱 우측 상단 메뉴의 설정에서 AI 키를 확인하거나 제품 사진을 직접 붙여넣어 주세요(Ctrl+V).',
    };
  }

  return {
    ok: false,
    modelCode,
    brandCat,
    productName: String(parsed?.productName || '').trim(),
    specs,
    cutoutDataUrl: '',
    suggestedBaseW: estimateApplianceBaseWidth(`${brandCat} ${modelCode}`),
    sourceNote: '',
    errorMessage:
      '공식 실사 이미지를 자동 확보하지 못했습니다. 제품 스펙은 반영되었으며, 화면 캡처(Ctrl+V)나 [사진 올리기]로 즉시 누끼 적용이 가능합니다.',
  };
}
