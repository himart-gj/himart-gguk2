import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
} from '../utils/aiImageParser';
import {
  CustomFieldRole,
  CustomPopFieldZone,
  CustomPopTemplateDef,
  StorePopMasterKind,
} from './storePopStudioConfig';

const IDB_NAME = 'himart_store_pop_custom_db_v1';
const IDB_STORE = 'custom_templates';
const LS_FALLBACK_KEY = 'himart_store_pop_custom_tpls_fallback_v1';
export const CUSTOM_TEMPLATES_CHANGED_EVENT = 'himart_custom_pop_templates_changed';

let memoryCache: CustomPopTemplateDef[] = [];
let hydrated = false;
let hydratePromise: Promise<CustomPopTemplateDef[]> | null = null;

function emitChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CUSTOM_TEMPLATES_CHANGED_EVENT));
  }
}

function readLsFallback(): CustomPopTemplateDef[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLsFallback(list: CustomPopTemplateDef[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(list));
  } catch {
    // Quota exceeded on large images — IndexedDB still persists full data
  }
}

function openCustomTplDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function getCachedCustomTemplates(): CustomPopTemplateDef[] {
  if (!hydrated && memoryCache.length === 0) {
    const ls = readLsFallback();
    if (ls.length > 0) memoryCache = ls;
  }
  return memoryCache;
}

export function hydrateCustomTemplates(): Promise<CustomPopTemplateDef[]> {
  if (hydrated) return Promise.resolve(memoryCache);
  if (hydratePromise) return hydratePromise;

  hydratePromise = (async () => {
    const lsItems = readLsFallback();
    const db = await openCustomTplDb();
    if (!db) {
      memoryCache = lsItems;
      hydrated = true;
      hydratePromise = null;
      return memoryCache;
    }

    const dbItems = await new Promise<CustomPopTemplateDef[]>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const st = tx.objectStore(IDB_STORE);
        const getAllReq = st.getAll();
        getAllReq.onsuccess = () => {
          resolve(Array.isArray(getAllReq.result) ? getAllReq.result : []);
        };
        getAllReq.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    db.close();

    const mergedMap = new Map<string, CustomPopTemplateDef>();
    for (const item of lsItems) {
      if (item && item.id) mergedMap.set(item.id, item);
    }
    for (const item of dbItems) {
      if (item && item.id) mergedMap.set(item.id, item);
    }

    memoryCache = Array.from(mergedMap.values()).sort((a, b) => a.createdAt - b.createdAt);
    hydrated = true;
    hydratePromise = null;
    emitChanged();
    return memoryCache;
  })();

  return hydratePromise;
}

export async function saveCustomPopTemplate(def: CustomPopTemplateDef): Promise<void> {
  await hydrateCustomTemplates();
  const idx = memoryCache.findIndex((x) => x.id === def.id);
  if (idx >= 0) {
    memoryCache = memoryCache.map((x) => (x.id === def.id ? def : x));
  } else {
    memoryCache = [...memoryCache, def];
  }
  writeLsFallback(memoryCache);

  const db = await openCustomTplDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(def);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }
  emitChanged();
}

export async function deleteCustomPopTemplate(id: string): Promise<void> {
  await hydrateCustomTemplates();
  memoryCache = memoryCache.filter((x) => x.id !== id);
  writeLsFallback(memoryCache);

  const db = await openCustomTplDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }
  emitChanged();
}

export async function updateCustomPopTemplate(
  id: string,
  updater: (prev: CustomPopTemplateDef) => CustomPopTemplateDef
): Promise<void> {
  await hydrateCustomTemplates();
  const target = memoryCache.find((x) => x.id === id);
  if (!target) return;
  const updated = updater(target);
  await saveCustomPopTemplate(updated);
}

interface LoadedCanvasImage {
  dataUrl: string;
  mimeType: string;
  base64: string;
  width: number;
  height: number;
  aspect: number;
  ctx: CanvasRenderingContext2D;
}

function loadAndNormalizeDesignImage(file: File): Promise<LoadedCanvasImage> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 형식을 해석하지 못했습니다.'));
      img.onload = () => {
        const maxDim = 2400;
        const rawW = img.naturalWidth || img.width || 840;
        const rawH = img.naturalHeight || img.height || 1188;
        const sc = Math.min(1, maxDim / Math.max(rawW, rawH));
        const w = Math.max(120, Math.round(rawW * sc));
        const h = Math.max(120, Math.round(rawH * sc));

        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        if (!ctx) {
          reject(new Error('캔버스 초기화에 실패했습니다.'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const mimeType = 'image/jpeg';
        const dataUrl = cv.toDataURL(mimeType, 0.95);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({
          dataUrl,
          mimeType,
          base64,
          width: w,
          height: h,
          aspect: w / h,
          ctx,
        });
      };
      img.src = String(fr.result || '');
    };
    fr.readAsDataURL(file);
  });
}

function clamp01(n: number, min = 0.02, max = 0.96): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function sampleZoneColors(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rect: { x: number; y: number; w: number; h: number }
): { maskBgColor: string; textColor: string; hasHighContrastDetail: boolean } {
  const px = Math.max(0, Math.min(w - 2, Math.round(rect.x * w)));
  const py = Math.max(0, Math.min(h - 2, Math.round(rect.y * h)));
  const pw = Math.max(2, Math.min(w - px, Math.round(rect.w * w)));
  const ph = Math.max(2, Math.min(h - py, Math.round(rect.h * h)));

  const data = ctx.getImageData(px, py, pw, ph).data;

  // 테두리 픽셀들의 중앙값(평균)을 구해 배경색을 추정
  const borderR: number[] = [];
  const borderG: number[] = [];
  const borderB: number[] = [];
  const stepX = Math.max(1, Math.floor(pw / 24));
  const stepY = Math.max(1, Math.floor(ph / 16));

  const pushPix = (ix: number, iy: number) => {
    const idx = (iy * pw + ix) * 4;
    borderR.push(data[idx]);
    borderG.push(data[idx + 1]);
    borderB.push(data[idx + 2]);
  };

  for (let x = 0; x < pw; x += stepX) {
    pushPix(x, 0);
    pushPix(x, ph - 1);
  }
  for (let y = 0; y < ph; y += stepY) {
    pushPix(0, y);
    pushPix(pw - 1, y);
  }

  const median = (arr: number[]) => {
    if (arr.length === 0) return 255;
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  };

  const bgR = median(borderR);
  const bgG = median(borderG);
  const bgB = median(borderB);
  const maskBgColor = rgbToHex(bgR, bgG, bgB);

  const lum = (0.299 * bgR + 0.587 * bgG + 0.114 * bgB) / 255;
  const textColor = lum < 0.48 ? '#FFFFFF' : '#111827';

  // 내부 픽셀 중 배경과 색상 차이가 큰 픽셀(기존 샘플 텍스트/숫자) 비율 측정
  let diffPixels = 0;
  let totalSampled = 0;
  const innerStepX = Math.max(1, Math.floor(pw / 32));
  const innerStepY = Math.max(1, Math.floor(ph / 18));
  for (let y = Math.floor(ph * 0.15); y < Math.floor(ph * 0.85); y += innerStepY) {
    for (let x = Math.floor(pw * 0.06); x < Math.floor(pw * 0.94); x += innerStepX) {
      totalSampled++;
      const idx = (y * pw + x) * 4;
      const dist =
        Math.abs(data[idx] - bgR) +
        Math.abs(data[idx + 1] - bgG) +
        Math.abs(data[idx + 2] - bgB);
      if (dist > 95) diffPixels++;
    }
  }

  const ratio = totalSampled > 0 ? diffPixels / totalSampled : 0;
  const hasHighContrastDetail = ratio >= 0.045 && ratio <= 0.68;

  return { maskBgColor, textColor, hasHighContrastDetail };
}

function buildHeuristicZones(
  loaded: LoadedCanvasImage
): { zones: CustomPopFieldZone[]; hasExistingSampleText: boolean } {
  const { ctx, width: w, height: h } = loaded;
  const isWide = w / h > 1.25;

  // 상단 10%와 하단 24%의 명도 차이를 스캔하여 정렬·배치 최적화
  const rawRects: Array<{
    role: CustomFieldRole;
    x: number;
    y: number;
    w: number;
    h: number;
    align: 'left' | 'center' | 'right';
  }> = isWide
    ? [
        { role: 'branchName', x: 0.05, y: 0.04, w: 0.32, h: 0.06, align: 'left' },
        { role: 'kicker', x: 0.05, y: 0.13, w: 0.42, h: 0.06, align: 'left' },
        { role: 'headline', x: 0.05, y: 0.21, w: 0.48, h: 0.18, align: 'left' },
        { role: 'modelInfo', x: 0.05, y: 0.42, w: 0.46, h: 0.09, align: 'left' },
        { role: 'productStage', x: 0.54, y: 0.12, w: 0.41, h: 0.78, align: 'center' },
        { role: 'basePrice', x: 0.05, y: 0.63, w: 0.22, h: 0.07, align: 'left' },
        { role: 'finalPrice', x: 0.05, y: 0.71, w: 0.46, h: 0.16, align: 'left' },
        { role: 'benefit', x: 0.05, y: 0.89, w: 0.48, h: 0.06, align: 'left' },
      ]
    : [
        { role: 'branchName', x: 0.07, y: 0.032, w: 0.42, h: 0.038, align: 'left' },
        { role: 'kicker', x: 0.08, y: 0.088, w: 0.84, h: 0.042, align: 'center' },
        { role: 'headline', x: 0.07, y: 0.142, w: 0.86, h: 0.115, align: 'center' },
        { role: 'modelInfo', x: 0.1, y: 0.27, w: 0.8, h: 0.055, align: 'center' },
        { role: 'productStage', x: 0.12, y: 0.34, w: 0.76, h: 0.38, align: 'center' },
        { role: 'basePrice', x: 0.08, y: 0.755, w: 0.36, h: 0.048, align: 'left' },
        { role: 'finalPrice', x: 0.38, y: 0.75, w: 0.54, h: 0.115, align: 'right' },
        { role: 'benefit', x: 0.08, y: 0.885, w: 0.84, h: 0.05, align: 'center' },
      ];

  let textDetectedCount = 0;
  const zones: CustomPopFieldZone[] = rawRects.map((r) => {
    const sampled = sampleZoneColors(ctx, w, h, r);
    if (r.role !== 'productStage' && sampled.hasHighContrastDetail) {
      textDetectedCount++;
    }
    return {
      role: r.role,
      x: r.x,
      y: r.y,
      w: r.w,
      h: r.h,
      align: r.align,
      textColor:
        r.role === 'finalPrice' && sampled.textColor === '#111827'
          ? '#E60012'
          : r.role === 'finalPrice' && sampled.textColor === '#FFFFFF'
          ? '#FDE047'
          : sampled.textColor,
      maskBgColor: sampled.maskBgColor,
      fontScale: 1,
    };
  });

  return {
    zones,
    hasExistingSampleText: textDetectedCount >= 3,
  };
}

interface AiVisionLayoutResponse {
  suggestedTitle?: string;
  hasExistingSampleText?: boolean;
  zones?: Array<{
    role?: string;
    x?: number;
    y?: number;
    w?: number;
    h?: number;
    align?: 'left' | 'center' | 'right';
    textColor?: string;
  }>;
}

function extractJsonObject(raw: string): AiVisionLayoutResponse | null {
  const text = String(raw || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as AiVisionLayoutResponse;
  } catch {
    return null;
  }
}

const VALID_ROLES: CustomFieldRole[] = [
  'branchName',
  'kicker',
  'headline',
  'modelInfo',
  'productStage',
  'basePrice',
  'finalPrice',
  'benefit',
];

export async function analyzeUploadedPopDesignImage(
  file: File,
  tpl: StorePopMasterKind,
  customTitle?: string
): Promise<{ template: CustomPopTemplateDef; usedAiVision: boolean }> {
  const loaded = await loadAndNormalizeDesignImage(file);
  const heuristic = buildHeuristicZones(loaded);

  let finalZones = heuristic.zones;
  let maskSampleText = heuristic.hasExistingSampleText;
  let detectedTitle =
    customTitle?.trim() ||
    file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 22) ||
    '내 커스텀 디자인';
  let usedAiVision = false;

  const apiKey = await ensureEffectiveGeminiApiKey();
  if (apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      '당신은 리테일 가전 매장 POP 포스터 레이아웃 분석 전문가입니다.',
      '업로드된 POP 포스터 디자인 이미지(빈 배경 템플릿이거나 샘플 글자가 적힌 시안)를 보고 아래 8개 입력칸이 들어가야 할 최적의 위치(0.0~1.0 비율 좌표)를 정확히 찾아 JSON으로만 응답하세요.',
      '필수 role 목록: branchName(지점명), kicker(상단 배지/소제목), headline(메인 큰 제목), modelInfo(브랜드·모델명·스펙), productStage(제품 실사 누끼 이미지가 놓일 중앙/우측 무대), basePrice(정상가/기준가), finalPrice(최종 최대혜택가 큰 숫자), benefit(하단 혜택 조건 문구).',
      '이미지에 이미 샘플 글자나 가격이 적혀 있다면 그 글자 영역을 정확히 감싸도록 x,y,w,h를 잡고 hasExistingSampleText를 true로 설정하세요. 빈 배경 디자인이면 여백과 박스 구획에 맞춰 가장 보기 좋은 위치로 잡으세요.',
      '응답 형식(JSON만 출력):',
      '{"suggestedTitle":"디자인 특징 요약 이름(10자 이내)","hasExistingSampleText":true,"zones":[{"role":"headline","x":0.08,"y":0.14,"w":0.84,"h":0.12,"align":"center","textColor":"#111827"}]}',
    ].join('\n');

    for (const modelName of GEMINI_MODELS) {
      try {
        const res = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: loaded.mimeType,
                    data: loaded.base64,
                  },
                },
                { text: prompt },
              ],
            },
          ],
          config: buildGeminiFastConfig(modelName, {
            maxOutputTokens: 1600,
          }),
        });

        const parsed = extractJsonObject(res.text || '');
        if (parsed && Array.isArray(parsed.zones) && parsed.zones.length >= 4) {
          const byRole = new Map<CustomFieldRole, CustomPopFieldZone>();
          for (const hz of heuristic.zones) {
            byRole.set(hz.role, hz);
          }

          for (const z of parsed.zones) {
            const role = z.role as CustomFieldRole;
            if (!VALID_ROLES.includes(role)) continue;
            const fallbackZ = byRole.get(role)!;
            const rect = {
              x: clamp01(Number(z.x ?? fallbackZ.x), 0.01, 0.92),
              y: clamp01(Number(z.y ?? fallbackZ.y), 0.01, 0.94),
              w: clamp01(Number(z.w ?? fallbackZ.w), 0.12, 0.96),
              h: clamp01(Number(z.h ?? fallbackZ.h), 0.03, 0.78),
            };
            if (rect.x + rect.w > 0.98) rect.w = Math.max(0.12, 0.98 - rect.x);
            if (rect.y + rect.h > 0.98) rect.h = Math.max(0.03, 0.98 - rect.y);

            const sampled = sampleZoneColors(loaded.ctx, loaded.width, loaded.height, rect);
            const align: 'left' | 'center' | 'right' =
              z.align === 'left' || z.align === 'center' || z.align === 'right'
                ? z.align
                : fallbackZ.align;
            const aiColor =
              typeof z.textColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(z.textColor.trim())
                ? z.textColor.trim()
                : sampled.textColor;

            byRole.set(role, {
              role,
              ...rect,
              align,
              textColor: aiColor,
              maskBgColor: sampled.maskBgColor,
              fontScale: 1,
            });
          }

          finalZones = VALID_ROLES.map((r) => byRole.get(r)!);
          if (typeof parsed.hasExistingSampleText === 'boolean') {
            maskSampleText = parsed.hasExistingSampleText;
          }
          if (!customTitle?.trim() && parsed.suggestedTitle?.trim()) {
            detectedTitle = parsed.suggestedTitle.trim().slice(0, 22);
          }
          usedAiVision = true;
          break;
        }
      } catch {
        // try next fallback model
      }
    }
  }

  const newId: `custom_${string}` = `custom_${Date.now().toString(36)}`;
  const template: CustomPopTemplateDef = {
    id: newId,
    tpl,
    title: detectedTitle,
    badge: usedAiVision ? '내 디자인 · AI 자동인식' : '내 디자인 · 자동배치',
    desc: '업로드한 디자인 배경 위에 제목·모델·실사·혜택가 입력칸이 자동 매핑된 커스텀 시안입니다.',
    bgImageDataUrl: loaded.dataUrl,
    aspect: Number(loaded.aspect.toFixed(4)),
    zones: finalZones,
    maskSampleText,
    createdAt: Date.now(),
  };

  await saveCustomPopTemplate(template);
  return { template, usedAiVision };
}
