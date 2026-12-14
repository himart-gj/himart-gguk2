import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
} from '../utils/aiImageParser';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import { generateExplainInlineVisualWithNanoBanana } from './storePopAiDesignCreator';
import {
  createDefaultExplainBlock,
  EXPLAIN_DIRECTOR_STARTER_CHIPS,
  ExplainArrowDir,
  ExplainCreativeScope,
  ExplainLandscapeLayoutMode,
  ExplainMasterFrameCode,
  ExplainModularBlock,
  ExplainReferenceMode,
  ExplainTypoAccentStyle,
  ExplainTypoPosterLayout,
  isFreeformExplainFrame,
  nextExplainUid,
  normalizeExplainIconId,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import { SolutionExpPopFields } from './storePopIspConfig';
import {
  normalizeHex6,
  pickAiShuffledPalette,
  pickContextAwareDesignerPalette,
  PopColorConfig,
  PopInteriorMood,
  sanitizeAndValidatePopPalette,
} from './storePopPaletteAndTypo';
import { StorePopFormat, StorePopSpec } from './storePopStudioConfig';

export interface ExplainReferenceImageMeta {
  dataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
  dominantAccentHex?: string;
  isDarkBoard?: boolean;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export async function processExplainReferenceImageFile(
  file: File | Blob,
  maxEdge = 1280
): Promise<ExplainReferenceImageMeta> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('참고 이미지를 읽지 못했습니다.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return {
      dataUrl: rawDataUrl,
      width: 840,
      height: 1188,
      aspectRatio: 0.71,
    };
  }

  return new Promise<ExplainReferenceImageMeta>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const natW = Math.max(1, img.naturalWidth || img.width || 800);
      const natH = Math.max(1, img.naturalHeight || img.height || 1000);
      const scale = Math.min(1, maxEdge / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      let dominantAccentHex: string | undefined;
      let isDarkBoard = false;

      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const sampleSize = 48;
          const sCanvas = document.createElement('canvas');
          sCanvas.width = sampleSize;
          sCanvas.height = sampleSize;
          const sCtx = sCanvas.getContext('2d');
          if (sCtx) {
            sCtx.drawImage(img, 0, 0, sampleSize, sampleSize);
            const pixels = sCtx.getImageData(0, 0, sampleSize, sampleSize).data;
            let lumaSum = 0;
            let bestSatScore = 0;
            let bestRgb: [number, number, number] | null = null;
            const totalPx = sampleSize * sampleSize;

            for (let i = 0; i < pixels.length; i += 4) {
              const r = pixels[i];
              const g = pixels[i + 1];
              const b = pixels[i + 2];
              const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
              lumaSum += luma;

              const mx = Math.max(r, g, b);
              const mn = Math.min(r, g, b);
              const sat = mx === 0 ? 0 : (mx - mn) / mx;
              if (sat > 0.35 && luma > 0.14 && luma < 0.84) {
                const score = sat * (1 - Math.abs(luma - 0.48));
                if (score > bestSatScore) {
                  bestSatScore = score;
                  bestRgb = [r, g, b];
                }
              }
            }
            isDarkBoard = lumaSum / Math.max(1, totalPx) < 0.28;
            if (bestRgb) {
              dominantAccentHex = rgbToHex(bestRgb[0], bestRgb[1], bestRgb[2]);
            }
          }
        } catch {
          // ignore pixel sampling error
        }
      }

      const outUrl = canvas.toDataURL('image/jpeg', 0.84);
      resolve({
        dataUrl: outUrl || rawDataUrl,
        width: w,
        height: h,
        aspectRatio: Number((w / h).toFixed(3)),
        dominantAccentHex,
        isDarkBoard,
      });
    };
    img.onerror = () =>
      resolve({
        dataUrl: rawDataUrl,
        width: 840,
        height: 1188,
        aspectRatio: 0.71,
      });
    img.src = rawDataUrl;
  });
}

function parseDataUrlParts(dataUrl?: string): { mimeType: string; data: string } | null {
  const s = String(dataUrl || '').trim();
  if (!s.startsWith('data:')) return null;
  const m = s.match(/^data:([^;]+);base64,([\s\S]+)$/);
  if (!m) return null;
  return { mimeType: m[1], data: m[2].replace(/\s+/g, '') };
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

export function syncSolutionWithModularBlocks(
  prevSolution: SolutionExpPopFields,
  blocks: ExplainModularBlock[],
  extraPatch?: Partial<SolutionExpPopFields>
): SolutionExpPopFields {
  const hero = blocks.find((b) => b.kind === 'hero_header');
  const pTypo = blocks.find((b) => b.kind === 'poster_typography');
  const vMedia = blocks.find((b) => b.kind === 'free_visual_media');
  const qa = blocks.find((b) => b.kind === 'checklist_qa');
  const foot = blocks.find((b) => b.kind === 'footer_wayfinding');

  const headlineParts = hero
    ? [hero.mainTitle, hero.highlightPill].map((x) => x.trim()).filter(Boolean)
    : pTypo
    ? [pTypo.line1, pTypo.line2, pTypo.line3].map((x) => x.trim()).filter(Boolean)
    : vMedia
    ? [vMedia.headline].map((x) => x.trim()).filter(Boolean)
    : [];
  const nextHeadline = headlineParts.join(' ');
  const nextTopKicker = hero
    ? hero.eyebrow
    : pTypo
    ? pTypo.topStamp
    : vMedia
    ? vMedia.badgeText
    : '';
  const nextSubLead = hero
    ? hero.subDesc
    : pTypo
    ? pTypo.bodyCopy
    : vMedia
    ? vMedia.caption
    : '';

  return {
    ...prevSolution,
    ...extraPatch,
    topKicker: nextTopKicker,
    mainHeadline: nextHeadline,
    subLead: nextSubLead,
    faq1Q: qa?.rows?.[0]?.titleOrQ || '',
    faq1A: qa?.rows?.[0]?.detailOrA || '',
    faq2Q: qa?.rows?.[1]?.titleOrQ || '',
    faq2A: qa?.rows?.[1]?.detailOrA || '',
    faq3Q: qa?.rows?.[2]?.titleOrQ || '',
    faq3A: qa?.rows?.[2]?.detailOrA || '',
    actionCallout: foot ? foot.calloutText : '',
    modularBlocks: blocks,
  };
}


export function detectExplainCreativeScope(
  promptText: string,
  explicitScope: ExplainCreativeScope = 'auto'
): Exclude<ExplainCreativeScope, 'auto'> {
  if (explicitScope && explicitScope !== 'auto') return explicitScope;
  const q = String(promptText || '').trim();
  if (
    /글자\s*만|글씨\s*만|텍스트\s*만|글자\s*위주|글씨\s*위주|글자\s*POP|글씨\s*POP|글자\s*중심|타이포|타포|레터링|아이콘\s*없|그림\s*없|이미지\s*없|박스\s*없|틀\s*없|틀\s*제약\s*없|공지문|공지\s*POP|안내문\s*POP|현수막/i.test(
      q
    )
  ) {
    return 'pure_typo';
  }
  if (
    /실사|누끼|사진\s*넣|사진\s*들어가|이미지\s*넣|이미지\s*들어가|그림\s*넣|일러스트|화보|비주얼\s*포스터/i.test(
      q
    ) ||
    /\b[A-Z]{2,5}[0-9]{2,}[A-Z0-9-]{2,}\b/.test(q.toUpperCase())
  ) {
    return 'visual_image';
  }
  if (resolvePreferredFreeformFrame(q)) {
    return 'freeform_diecut';
  }
  return 'infographic';
}

export function detectExplicitExplainPaperFormat(
  promptText: string,
  currentFmt: StorePopFormat
): StorePopFormat | null {
  const q = String(promptText || '').trim();
  if (!q) return null;
  if (/A3.*2장|A4.*2장\s*이어|2장\s*분할|이어\s*붙이/i.test(q)) return 'A3_SPLIT_A4_2UP';
  if (/A3\s*(?:가로|와이드)/i.test(q)) return 'A3_LANDSCAPE';
  if (/A3\s*(?:세로|포스터|배너)?/i.test(q) && !/가로|와이드/i.test(q) && /A3/i.test(q)) {
    return 'A3';
  }
  if (/A4\s*(?:가로|와이드)/i.test(q)) return 'A4_LANDSCAPE';
  if (/A5|2분할\s*카드|반절/i.test(q)) return 'A5_2UP';
  if (/A4\s*(?:세로)?/i.test(q) && /A4/i.test(q) && !/가로|와이드|2장/i.test(q)) {
    return 'A4';
  }
  if (/가로\s*(?:형|와이드|보드|방향|용지)|옆으로\s*길게/i.test(q)) {
    return currentFmt === 'A3' || currentFmt === 'A3_LANDSCAPE' ? 'A3_LANDSCAPE' : 'A4_LANDSCAPE';
  }
  if (/세로\s*(?:형|포스터|보드|방향|용지)/i.test(q)) {
    return currentFmt === 'A3' || currentFmt === 'A3_LANDSCAPE' ? 'A3' : 'A4';
  }
  return null;
}

function extractModelOrProductQueryFromExplainPrompt(raw: string): string {
  const codeMatch = String(raw || '')
    .toUpperCase()
    .match(/\b([A-Z]{2,5}[0-9]{2,}[A-Z0-9-]{1,})\b/);
  if (codeMatch && !/^(A4|A3|A5|1F|2F|3F|TV)$/i.test(codeMatch[1])) {
    return codeMatch[1];
  }
  const prodMatch = String(raw || '').match(
    /(비스포크\s*AI\s*콤보|워시타워|워시콤보|올레드\s*(?:evo\s*)?TV|스탠바이미|로보락\s*[A-Za-z0-9\s]*|다이슨\s*[A-Za-z0-9\s]*|오브제\s*냉장고|비스포크\s*냉장고|무풍\s*에어컨|휘센\s*에어컨|식기세척기|음식물\s*처리기|전기밥솥)/i
  );
  return prodMatch ? prodMatch[1].trim() : '';
}

export function resolvePreferredFreeformFrame(
  promptText: string,
  currentFrame?: ExplainMasterFrameCode
): ExplainMasterFrameCode | null {
  const q = String(promptText || '').trim();
  if (/정형\s*포스터|네모\s*포스터|사각\s*액자|아크릴\s*스탠드용\s*정형/i.test(q)) {
    return null;
  }
  if (/말풍선|구름|콜아웃|말\s*거는/i.test(q)) return 'F';
  if (/방패|월계수|왕관|크레스트|로얄\s*실드|명품\s*컷팅|기품.*컷팅/i.test(q)) return 'G';
  if (/전구|마키|브로드웨이|극장\s*간판|쇼타임|티켓\s*컷팅/i.test(q)) return 'H';
  if (/컷팅|커팅|다이컷|오려|자유분방|자유형|팝아트|폭발|화려하게|콜라주|스티커|네모\s*말고|모양/i.test(q)) {
    return isFreeformExplainFrame(currentFrame) ? (currentFrame as ExplainMasterFrameCode) : 'E';
  }
  if (isFreeformExplainFrame(currentFrame)) {
    return currentFrame as ExplainMasterFrameCode;
  }
  return null;
}

function stripStyleAndOrientationMetaFromPrompt(raw: string): string {
  return String(raw || '')
    .replace(
      /(?:네모난?\s*A4\s*(?:틀|모양)?\s*말고|컷팅\s*(?:POP|디자인)?\s*처럼|자유분방하고\s*화려하게|자유분방하게|화려하고\s*기품\s*있게|화려하게|팝아트\s*(?:폭발\s*콜라주\s*)?(?:모양|컷팅|스타일)?으로?|구름\s*말풍선\s*(?:컷팅|모양)?으로?|입체\s*말풍선\s*(?:모양)?으로?|로얄\s*(?:방패|실드)\s*(?:월계수)?\s*(?:크레스트)?\s*(?:컷팅|모양)?으로?|브로드웨이\s*전구\s*마키\s*(?:간판|티켓)?\s*(?:컷팅|모양)?으로?|전구\s*마키\s*간판으로?|가로\s*(?:와이드|보드)?로|세로\s*(?:포스터)?로)\s*/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function composeExplainPopBaseDeterministic(params: {
  spec: StorePopSpec;
  promptText: string;
  referenceMeta?: Partial<ExplainReferenceImageMeta>;
  referenceMode?: ExplainReferenceMode;
  creativeScope?: ExplainCreativeScope;
}): {
  frame: ExplainMasterFrameCode;
  blocks: ExplainModularBlock[];
  recommendedOrientation: 'portrait' | 'landscape' | null;
  landscapeLayoutMode: ExplainLandscapeLayoutMode;
  mood: PopInteriorMood;
  summary: string;
} {
  const { spec, promptText, referenceMeta } = params;
  const rawQ = String(promptText || '').trim();
  const q = stripStyleAndOrientationMetaFromPrompt(rawQ) || rawQ;
  const curFrame = ((spec.solutionVariant as ExplainMasterFrameCode) || 'A');

  const asksLandscape =
    /가로|와이드|옆으로|상단\s*보드|세탁기\s*위|냉장고\s*위/i.test(rawQ) ||
    Boolean(referenceMeta?.aspectRatio && referenceMeta.aspectRatio >= 1.15);
  const asksPortrait =
    /세로|스탠드|벽면\s*포스터/i.test(rawQ) ||
    Boolean(referenceMeta?.aspectRatio && referenceMeta.aspectRatio <= 0.88);
  const recommendedOrientation: 'portrait' | 'landscape' | null = asksLandscape
    ? 'landscape'
    : asksPortrait
    ? 'portrait'
    : null;

  const metricMatch = q.match(
    /(\d+(?:,\d+)?(?:\.\d+)?)\s*(만원|원|kg|KG|L|리터|분|시간|개|%|도|℃|인치|형|년|일|등급)/
  );
  const extractedVal = metricMatch ? metricMatch[1] : '';
  const extractedUnit = metricMatch ? metricMatch[2] : '';

  if (!q) {
    if (curFrame === 'B') {
      const chip = EXPLAIN_DIRECTOR_STARTER_CHIPS[1];
      return {
        frame: 'B',
        blocks: chip.buildBlocks(),
        recommendedOrientation,
        landscapeLayoutMode: 'auto',
        mood: chip.recommendedMood,
        summary: '인포그래픽 골격(B) 황금비율 4블록 자동 구성 완료',
      };
    }
    if (curFrame === 'C') {
      const chip = EXPLAIN_DIRECTOR_STARTER_CHIPS[2];
      return {
        frame: 'C',
        blocks: chip.buildBlocks(),
        recommendedOrientation,
        landscapeLayoutMode: 'auto',
        mood: chip.recommendedMood,
        summary: '건축 테크 그리드 골격(C) 전·후 비교 도해 구성 완료',
      };
    }
    if (curFrame === 'D') {
      const chip = EXPLAIN_DIRECTOR_STARTER_CHIPS[5];
      return {
        frame: 'D',
        blocks: chip.buildBlocks(),
        recommendedOrientation,
        landscapeLayoutMode: 'auto',
        mood: 'pop_trend',
        summary: '고대비 사인이지 골격(D) 핵심 Q&A 블록 구성 완료',
      };
    }
    const chip = EXPLAIN_DIRECTOR_STARTER_CHIPS[0];
    return {
      frame: 'A',
      blocks: chip.buildBlocks(),
      recommendedOrientation,
      landscapeLayoutMode: 'auto',
      mood: chip.recommendedMood,
      summary: '에디토리얼 갤러리 골격(A) 기술 도해 블록 구성 완료',
    };
  }

  const resolvedScope = detectExplainCreativeScope(rawQ, params.creativeScope || 'auto');

  // ★ [무제약 모드 1] 순수 글자 중심 빅타이포 POP ('pure_typo') — 박스 틀·억지 아이콘 ZERO!
  if (resolvedScope === 'pure_typo' && q) {
    const cleanText = q
      .replace(
        /글자\s*만으로\s*사용할|글자\s*만으로|글씨\s*만으로|글자\s*위주로?|글자\s*중심으로?|타이포\s*그래피로?|타포\s*그래피로?|아이콘\s*없이|그림\s*없이|박스\s*없이|틀\s*제약\s*없이|틀\s*없이|용지에\s*맞춰서?|POP를?\s*만들어\s*달라고\s*했는데|POP\s*만들어\s*줘|만들어\s*줘|짜\s*줘|작성해\s*줘/gi,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim() || '프리미엄 가전 특별 혜택 안내';

    const layout: ExplainTypoPosterLayout = /사선|역동|파격|외침|특가|폭발/i.test(rawQ)
      ? 'diagonal_shout'
      : /좌측|스위스|모던|매거진|에디토리얼/i.test(rawQ)
      ? 'swiss_left'
      : /공지|안내문|유의|운영시간/i.test(rawQ)
      ? 'notice_editorial'
      : 'impact_center';

    const accentStyle: ExplainTypoAccentStyle = /밑줄|형광펜|언더라인|브러시/i.test(rawQ)
      ? 'brush_underline'
      : /외곽선|팝아트|입체/i.test(rawQ)
      ? 'outline_pop'
      : /깔끔|미니멀|글자색/i.test(rawQ)
      ? 'color_ink'
      : 'highlight_box';

    const segs = cleanText
      .split(/[,/·!?\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let line1 = '롯데하이마트 특별 안내';
    let line2 = cleanText.slice(0, 18);
    let line3 = '매니저에게 바로 문의하세요!';

    if (segs.length >= 3) {
      line1 = segs[0].slice(0, 20);
      line2 = segs[1].slice(0, 20);
      line3 = segs.slice(2).join(' ').slice(0, 22);
    } else if (segs.length === 2) {
      line1 = segs[0].slice(0, 20);
      line2 = segs[1].slice(0, 20);
      line3 = extractedVal ? `핵심 혜택 ${extractedVal}${extractedUnit} 즉시 확인!` : '지금 매장에서 직접 확인하세요!';
    } else {
      const ws = cleanText.split(/\s+/).filter(Boolean);
      if (ws.length >= 5) {
        const third = Math.ceil(ws.length / 3);
        line1 = ws.slice(0, third).join(' ');
        line2 = ws.slice(third, third * 2).join(' ');
        line3 = ws.slice(third * 2).join(' ');
      } else if (ws.length >= 3) {
        line1 = ws.slice(0, Math.ceil(ws.length / 2)).join(' ');
        line2 = ws.slice(Math.ceil(ws.length / 2)).join(' ');
        line3 = '오늘 가장 좋은 조건으로 만나보세요';
      }
    }

    const blocks: ExplainModularBlock[] = [
      {
        id: nextExplainUid('ptypo'),
        kind: 'poster_typography',
        typoLayout: layout,
        accentStyle,
        topStamp: 'LOTTE HIMART · SPECIAL NOTICE',
        line1,
        line2,
        line3,
        pillTags: extractedVal
          ? `${extractedVal}${extractedUnit} 핵심강조, 1:1 맞춤설계, 즉시 상담가능`
          : '1:1 맞춤 비교상담, 36·60개월 구독설계, 안심 책임시공',
        bodyCopy:
          '불필요한 장식 없이 핵심만 명확하게 안내해 드립니다. 궁금하신 조건이나 모델별 혜택은 바로 옆 전문 매니저에게 편하게 말씀해 주세요.',
      },
    ];

    if (extractedVal) {
      blocks.push({
        id: nextExplainUid('metric'),
        kind: 'big_metric',
        prefixLabel: '핵심 강조',
        bigValue: extractedVal,
        unitText: extractedUnit,
        rightBadge: '현장 즉시 안내',
        caption: '세부 적용 기준 및 대상 품목을 매니저가 1분 만에 투명하게 조회해 드립니다',
        subMetricLabel: '',
        subMetricValue: '',
        iconId: 'none',
      });
    }

    return {
      frame: 'I',
      blocks,
      recommendedOrientation,
      landscapeLayoutMode: 'top_down',
      mood: /다크|블랙|네이비|명품/i.test(rawQ) ? 'stone' : 'impact',
      summary: '무박스 오픈 포스터 골격(I) · 글자 전용 빅타이포 보드 조립 완료',
    };
  }

  // ★ [무제약 모드 2] 실사 제품 누끼 · AI 비주얼 이미지 중심 화보 POP ('visual_image')
  if (resolvedScope === 'visual_image' && q) {
    const modelQ = extractModelOrProductQueryFromExplainPrompt(rawQ);
    const cleanedSubject = q
      .replace(/실사|누끼|사진\s*넣어서?|이미지\s*넣어서?|그림\s*넣어서?|화보\s*처럼|비주얼\s*포스터로?|만들어\s*줘|설명해\s*줘/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      frame: 'J',
      recommendedOrientation,
      landscapeLayoutMode: 'golden_split',
      mood: 'objet',
      summary: `비주얼 화보 골격(J) · ${modelQ || '맞춤 비주얼'} 이미지 스테이지 조립 완료`,
      blocks: [
        {
          id: nextExplainUid('vmedia'),
          kind: 'free_visual_media',
          visualLayout: asksLandscape ? 'split_showcase' : 'hero_banner',
          imageUrl: '',
          modelCode: modelQ,
          aiImagePrompt: cleanedSubject || '프리미엄 가전 쇼룸 라이프스타일 비주얼 화보',
          badgeText: modelQ ? `${modelQ} · FOCUS` : 'VISUAL HIGHLIGHT',
          headline: cleanedSubject.slice(0, 26) || '공간의 품격을 바꾸는 프리미엄 가전',
          caption: '실물 디자인과 핵심 작동 퍼포먼스를 매장에서 직접 눈으로 확인하고 비교해 보세요.',
          specPills: extractedVal
            ? `${extractedVal}${extractedUnit} 핵심스펙, 고효율 AI 설계, 하이마트 안심케어`
            : '프리미엄 오브제 디자인, AI 스마트 케어, 36·60개월 구독 가능',
        },
        {
          id: nextExplainUid('grid'),
          kind: 'feature_grid',
          sectionLabel: '놓치면 아쉬운 핵심 체크 포인트',
          cards: [
            {
              id: nextExplainUid('vc1'),
              iconId: 'sparkles',
              tag: 'DESIGN & FIT',
              title: '우리 집 공간 맞춤 밀착',
              desc: '주방·거실·다용도실 동선에 딱 맞는 깔끔한 설치 라인',
            },
            {
              id: nextExplainUid('vc2'),
              iconId: 'bolt',
              tag: 'PERFORMANCE',
              title: '압도적 체감 핵심 성능',
              desc: '매일 쓰는 메인 기능의 속도와 편의성을 한 단계 업그레이드',
            },
            {
              id: nextExplainUid('vc3'),
              iconId: 'shield_check',
              tag: 'SMART CARE',
              title: '일시불 · 구독 맞춤 혜택',
              desc: '제휴카드 혜택부터 36·60개월 무상케어 구독까지 투명 비교',
            },
          ],
        },
        {
          id: nextExplainUid('foot'),
          kind: 'footer_wayfinding',
          arrowDir: 'none',
          badgeText: '실물 · 혜택 문의',
          calloutText: '전시 실물 확인 및 우리 집 맞춤 혜택가는 바로 옆 매니저에게 문의해 주세요!',
          subNote: '',
        },
      ],
    };
  }

  if (/보상|반납|환급|지원금|캐시백|상품권|으뜸|만원\s*혜택|현금/i.test(q)) {
    const val = extractedVal || '52';
    const unit = extractedUnit || '만원';
    const subjectClean =
      q.length <= 26 ? q : '새 가전 구입 시 쓰던 가전 반납';
    return {
      frame: 'B',
      recommendedOrientation,
      landscapeLayoutMode: 'golden_split',
      mood: 'impact',
      summary: `보상·혜택 인포그래픽 골격(B) + 빅넘버(${val}${unit}) 황금비율 조립 완료`,
      blocks: [
        {
          id: nextExplainUid('hero'),
          kind: 'hero_header',
          eyebrow: 'SPECIAL BENEFIT & TRADE-IN GUIDE',
          keyMetricBadge: `${val}${unit}`,
          mainTitle: subjectClean,
          highlightPill: '특별 보상 혜택 안내',
          subDesc: '복잡한 절차 없이 매니저 상담부터 수거·혜택 지급까지 원스톱으로 챙겨 드립니다',
          iconId: 'coins',
        },
        {
          id: nextExplainUid('metric'),
          kind: 'big_metric',
          prefixLabel: '최대 혜택',
          bigValue: val,
          unitText: unit,
          rightBadge: '투명 혜택 산정',
          caption: '품목 및 행사 기준 충족 시 빠르고 투명하게 혜택을 지급해 드립니다',
          subMetricLabel: '진행 방식',
          subMetricValue: '매장 즉시 조회',
          iconId: 'award',
        },
        {
          id: nextExplainUid('chk'),
          kind: 'checklist_qa',
          mode: 'checklist',
          sectionLabel: '꼭 확인하실 핵심 안내 조건',
          rows: [
            {
              id: nextExplainUid('r'),
              titleOrQ: '구매 전 우리 집 대상 품목 · 예상 혜택 즉시 조회',
              detailOrA: '매니저 상담 태블릿에서 모델별 적용 금액을 투명하게 미리 확인합니다',
            },
            {
              id: nextExplainUid('r'),
              titleOrQ: '새 가전 희망일 배송과 기존 가전 방문 회수 동시 진행',
              detailOrA: '별도 택배 발송이나 번거로운 분리 작업 없이 배송 기사가 안전하게 처리합니다',
            },
            {
              id: nextExplainUid('r'),
              titleOrQ: '36·60개월 구독 및 제휴카드 혜택 중복 가능 여부 맞춤 설계',
              detailOrA: '고객님께 가장 체감 혜택이 큰 조합만 골라 깔끔하게 안내해 드립니다',
            },
          ],
        },
        {
          id: nextExplainUid('foot'),
          kind: 'footer_wayfinding',
          arrowDir: 'none',
          badgeText: '1분 혜택 확인',
          calloutText: '내가 받을 수 있는 정확한 보상·환급 금액을 지금 바로 옆 매니저에게 문의하세요!',
          subNote: '※ 세부 대상 모델 및 행사 기준에 따라 혜택 금액이 상이할 수 있습니다',
        },
      ],
    };
  }

  if (/층|1F|2F|1층|2층|동선|위치|엘리베이터|계단|화살표|코너\s*안내|상담존\s*안내/i.test(q)) {
    const dir: ExplainArrowDir = /아래|내려|1층으로/i.test(q)
      ? 'down'
      : /왼쪽|좌측/i.test(q)
      ? 'left'
      : /오른쪽|우측/i.test(q)
      ? 'right'
      : /대각|계단|에스컬레이터/i.test(q)
      ? 'up_right'
      : 'up';
    const preset = EXPLAIN_DIRECTOR_STARTER_CHIPS[4].buildBlocks();
    const updated = preset.map((b) =>
      b.kind === 'footer_wayfinding' ? { ...b, arrowDir: dir } : b
    );
    return {
      frame: 'D',
      blocks: updated,
      recommendedOrientation,
      landscapeLayoutMode: 'top_down',
      mood: 'impact',
      summary: '고대비 사인이지 골격(D) + 층별·코너 그리드 + 방향 화살표 조립 완료',
    };
  }

  if (/체험|만져|터치|돌려|청음|작동|테스트|스탠바이미|미라이|LIVE|라이브/i.test(q)) {
    const base = EXPLAIN_DIRECTOR_STARTER_CHIPS[3].buildBlocks();
    return {
      frame: 'D',
      blocks: base,
      recommendedOrientation,
      landscapeLayoutMode: 'auto',
      mood: 'pop_trend',
      summary: '고대비 액션 골격(D) + 3단계 LIVE 체험 프로세스 블록 조립 완료',
    };
  }

  if (/Q&A|qna|질문|문답|궁금증|자주\s*묻는/i.test(q)) {
    const base = EXPLAIN_DIRECTOR_STARTER_CHIPS[5].buildBlocks();
    return {
      frame: 'A',
      blocks: base,
      recommendedOrientation,
      landscapeLayoutMode: 'auto',
      mood: 'stone',
      summary: '에디토리얼 골격(A) + 1분 핵심 Q&A 문답 블록 조립 완료',
    };
  }

  const isNoDrill = /무타공|벽걸이|타공|아트월|브라켓/i.test(q);
  const isFaucet = /수전|슬림수전|수도꼭지|배관|다용도실/i.test(q);
  if (isNoDrill) {
    return {
      frame: 'C',
      blocks: EXPLAIN_DIRECTOR_STARTER_CHIPS[2].buildBlocks(),
      recommendedOrientation,
      landscapeLayoutMode: 'auto',
      mood: 'stone',
      summary: '건축 테크 그리드 골격(C) + 무타공 단면 비교 도해 조립 완료',
    };
  }
  if (isFaucet) {
    return {
      frame: 'C',
      recommendedOrientation,
      landscapeLayoutMode: 'auto',
      mood: 'objet',
      summary: '건축 테크 그리드 골격(C) + 슬림수전 초밀착 배관 도해 조립 완료',
      blocks: [
        {
          id: nextExplainUid('hero'),
          kind: 'hero_header',
          eyebrow: 'SLIM FAUCET SPACE SOLUTION',
          keyMetricBadge: '10cm↓',
          mainTitle: '툭 튀어나온 수도꼭지 간섭 해결',
          highlightPill: '초밀착 슬림수전 시공',
          subDesc: '좁은 다용도실에도 대용량 세탁건조기를 문 걸림 없이 반듯하게 수납합니다',
          iconId: 'wrench',
        },
        {
          id: nextExplainUid('vs'),
          kind: 'vs_compare',
          sectionLabel: '시공 전 돌출 수전 vs 시공 후 초밀착 슬림수전',
          leftTag: '시공 전 · 일반 수전',
          leftTitle: '벽에서 12~15cm 돌출 간섭',
          leftDesc: '호스 꺾임과 본체 앞 밀림으로 다용도실 도어 개폐 간섭 발생',
          leftIconId: 'diagram_faucet_out',
          centerBadge: '공간확보',
          rightTag: '시공 후 · 슬림수전',
          rightTitle: '벽면 초밀착 하향 직결 설계',
          rightDesc: '뒤쪽 여유 공간을 최대 10cm 확보해 빌트인처럼 깔끔한 라인 완성',
          rightIconId: 'diagram_faucet_slim',
        },
        {
          id: nextExplainUid('grid'),
          kind: 'feature_grid',
          sectionLabel: '안심 시공 3대 약속',
          cards: [
            {
              id: nextExplainUid('c'),
              iconId: 'shield_check',
              tag: '정품 자재',
              title: '황동·스테인리스 내구성',
              desc: '녹과 누수에 강한 검증된 국내 정품 수전 자재만 사용',
            },
            {
              id: nextExplainUid('c'),
              iconId: 'maximize',
              tag: '사전 실측',
              title: '우리 집 다용도실 맞춤 진단',
              desc: '구매 전 설치 가능 여부와 수전 높이를 꼼꼼히 체크',
            },
            {
              id: nextExplainUid('c'),
              iconId: 'check_badge',
              tag: '실물 비치',
              title: '매장 내 실물 샘플 전시',
              desc: '매대 위 슬림수전 부품을 직접 손으로 확인 가능',
            },
          ],
        },
        {
          id: nextExplainUid('foot'),
          kind: 'footer_wayfinding',
          arrowDir: 'none',
          badgeText: '설치 가능 문의',
          calloutText: '핸드폰으로 찍어오신 다용도실 수도꼭지 사진을 매니저에게 보여주시면 즉시 진단해 드립니다!',
          subNote: '',
        },
      ],
    };
  }

  const badgeVal = extractedVal ? `${extractedVal}${extractedUnit}` : 'AI TECH';
  const cleanedTopic = q
    .replace(/만들어\s*줘|설명해\s*줘|짜\s*줘|깔끔하게|보기\s*좋게|가로형으로|세로형으로|팝|POP/gi, '')
    .trim();
  const joinWholeWordsUpTo = (arr: string[], maxChars: number): string => {
    const out: string[] = [];
    for (const w of arr) {
      const next = out.length === 0 ? w : `${out.join(' ')} ${w}`;
      if (next.length > maxChars && out.length > 0) break;
      out.push(w);
    }
    return out.join(' ');
  };
  const words = cleanedTopic.split(/\s+/).filter(Boolean);
  const pillText =
    words.length >= 3
      ? joinWholeWordsUpTo(words.slice(-2), 16)
      : joinWholeWordsUpTo(words, 16) || '핵심 기술 가이드';
  const titlePrefix =
    words.length >= 3
      ? joinWholeWordsUpTo(words.slice(0, -2), 26)
      : '한눈에 이해하는 프리미엄';

  const isHeatOrDry = /열교환|부스터|건조|세탁|스팀|살균|열풍/i.test(q);

  return {
    frame: 'A',
    recommendedOrientation,
    landscapeLayoutMode: 'auto',
    mood: referenceMeta?.isDarkBoard ? 'stone' : 'objet',
    summary: `에디토리얼 골격(A) + "${pillText}" 맞춤 황금비율 4블록 조립 완료`,
    blocks: [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'CORE TECHNOLOGY & FEATURE GUIDE',
        keyMetricBadge: badgeVal,
        mainTitle: titlePrefix,
        highlightPill: pillText,
        subDesc: '매장 실물과 함께 꼭 비교해 보셔야 할 핵심 작동 원리와 차별화 포인트입니다',
        iconId: isHeatOrDry ? 'wind' : 'sparkles',
      },
      {
        id: nextExplainUid('vs'),
        kind: 'vs_compare',
        sectionLabel: '기존 일반 방식과 무엇이 달라졌나요?',
        leftTag: '기존 일반 방식',
        leftTitle: '단순 반복 작동으로 효율 한계',
        leftDesc: '사용 환경 변화를 세밀하게 반영하지 못해 시간과 에너지 소모 증가',
        leftIconId: isHeatOrDry ? 'diagram_heat_basic' : 'clock',
        centerBadge: 'UPGRADE',
        rightTag: '핵심 업그레이드',
        rightTitle: `${pillText} 정밀 설계`,
        rightDesc: '실시간 AI 센싱과 고효율 핵심 모듈이 결합되어 성능과 에너지 효율 동시 향상',
        rightIconId: isHeatOrDry ? 'diagram_heat_booster' : 'bolt',
      },
      {
        id: nextExplainUid('grid'),
        kind: 'feature_grid',
        sectionLabel: '고객 만족도를 높이는 3대 실사용 포인트',
        cards: [
          {
            id: nextExplainUid('c1'),
            iconId: 'bolt',
            tag: 'POINT 01',
            title: '압도적인 체감 성능',
            desc: '일상에서 가장 자주 쓰는 메인 코스의 속도와 완성도를 대폭 끌어올렸습니다',
          },
          {
            id: nextExplainUid('c2'),
            iconId: 'droplet',
            tag: 'POINT 02',
            title: '간편한 위생 · 자동 관리',
            desc: '손이 닿기 어려운 내부까지 스스로 깨끗하게 케어해 관리 부담을 줄입니다',
          },
          {
            id: nextExplainUid('c3'),
            iconId: 'leaf',
            tag: 'POINT 03',
            title: '고효율 알뜰 절전 설계',
            desc: '불필요한 전력 낭비를 줄이고 36·60개월 구독 케어로 초기 부담까지 낮춥니다',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'none',
        badgeText: '매니저 맞춤 비교',
        calloutText: '우리 집 생활 패턴에 딱 맞는지 지금 바로 옆 전문 매니저와 실물로 비교해 보세요!',
        subNote: '',
      },
    ],
  };
}

export function composeExplainPopDeterministic(params: {
  spec: StorePopSpec;
  promptText: string;
  referenceMeta?: Partial<ExplainReferenceImageMeta>;
  referenceMode?: ExplainReferenceMode;
  creativeScope?: ExplainCreativeScope;
}): ReturnType<typeof composeExplainPopBaseDeterministic> {
  const curFrame = (params.spec.solutionVariant as ExplainMasterFrameCode) || 'A';
  const q = String(params.promptText || '').trim();
  const preferredFreeform = resolvePreferredFreeformFrame(q, curFrame);

  if (!q && preferredFreeform) {
    const freeChip =
      preferredFreeform === 'F'
        ? EXPLAIN_DIRECTOR_STARTER_CHIPS.find((c) => c.id === 'cloud_bubble_cut') || EXPLAIN_DIRECTOR_STARTER_CHIPS[0]
        : EXPLAIN_DIRECTOR_STARTER_CHIPS.find((c) => c.id === 'popart_burst_cut') || EXPLAIN_DIRECTOR_STARTER_CHIPS[0];
    return {
      frame: preferredFreeform,
      blocks: freeChip.buildBlocks(),
      recommendedOrientation:
        params.referenceMeta?.aspectRatio && params.referenceMeta.aspectRatio >= 1.15
          ? 'landscape'
          : params.referenceMeta?.aspectRatio && params.referenceMeta.aspectRatio <= 0.88
          ? 'portrait'
          : null,
      landscapeLayoutMode: 'auto',
      mood: preferredFreeform === 'G' ? 'objet' : preferredFreeform === 'H' ? 'impact' : 'pop_trend',
      summary: `자유형 다이컷 조형(${preferredFreeform}) 황금비율 블록 구성 완료`,
    };
  }

  const baseRes = composeExplainPopBaseDeterministic(params);
  if (!preferredFreeform) return baseRes;

  const shapeLabel =
    preferredFreeform === 'E'
      ? '팝아트 폭발 콜라주 컷팅(E)'
      : preferredFreeform === 'F'
      ? '구름 말풍선 컷팅(F)'
      : preferredFreeform === 'G'
      ? '로얄 방패·월계수 컷팅(G)'
      : '브로드웨이 전구 마키 컷팅(H)';

  return {
    ...baseRes,
    frame: preferredFreeform,
    mood:
      preferredFreeform === 'G'
        ? 'objet'
        : preferredFreeform === 'H'
        ? 'impact'
        : 'pop_trend',
    summary: `${shapeLabel} · ${baseRes.blocks.length}블록 자유 조형 조립 완료`,
  };
}

export interface ComposeExplainPopResult {
  nextSpec: StorePopSpec;
  usedGemini: boolean;
  usedVision: boolean;
  summary: string;
}

async function hydrateExplainBlocksVisualAssets(params: {
  blocks: ExplainModularBlock[];
  promptText: string;
  isLandscape: boolean;
  generateAiVisualAsset?: boolean;
  hasApiKey: boolean;
}): Promise<{ blocks: ExplainModularBlock[]; loadedVisualCount: number }> {
  const { blocks, promptText, isLandscape, generateAiVisualAsset, hasApiKey } = params;
  const fallbackModelQuery = extractModelOrProductQueryFromExplainPrompt(promptText);
  const asksAiIllustration =
    Boolean(generateAiVisualAsset) ||
    /일러스트|나노\s*바나나|그림\s*그려|AI\s*이미지|배경\s*그림|만화\s*그림/i.test(promptText);

  let loadedVisualCount = 0;
  const nextBlocks = await Promise.all(
    blocks.map(async (blk) => {
      if (blk.kind === 'visual_spotlight') {
        if (blk.imageUrl) return blk;
        const q = (blk.modelCode || fallbackModelQuery).trim();
        if (!q) return blk;
        try {
          const cut = await fetchModelCutoutWithAi(q);
          if (cut.ok && cut.cutoutDataUrl) {
            loadedVisualCount++;
            return {
              ...blk,
              modelCode: cut.modelCode || blk.modelCode || q,
              imageUrl: cut.cutoutDataUrl,
              spotlightTitle: blk.spotlightTitle || cut.productName || q,
            };
          }
        } catch {
          // ignore
        }
        return blk;
      }

      if (blk.kind === 'free_visual_media') {
        if (blk.imageUrl) return blk;
        const q = (blk.modelCode || fallbackModelQuery).trim();
        if (q && !/일러스트|그림\s*그려/i.test(promptText)) {
          try {
            const cut = await fetchModelCutoutWithAi(q);
            if (cut.ok && cut.cutoutDataUrl) {
              loadedVisualCount++;
              return {
                ...blk,
                modelCode: cut.modelCode || blk.modelCode || q,
                imageUrl: cut.cutoutDataUrl,
              };
            }
          } catch {
            // fallback to AI illustration if requested
          }
        }
        if (asksAiIllustration && hasApiKey) {
          try {
            const vis = await generateExplainInlineVisualWithNanoBanana({
              visualPrompt: blk.aiImagePrompt || promptText,
              orientation: isLandscape ? 'landscape' : 'portrait',
            });
            if (vis.dataUrl) {
              loadedVisualCount++;
              return { ...blk, imageUrl: vis.dataUrl };
            }
          } catch {
            // ignore visual generation failure
          }
        }
        return blk;
      }

      return blk;
    })
  );

  return { blocks: nextBlocks, loadedVisualCount };
}

export async function composeExplainPopWithAi(params: {
  spec: StorePopSpec;
  promptText?: string;
  referenceImageDataUrl?: string;
  referenceMeta?: Partial<ExplainReferenceImageMeta>;
  referenceMode?: ExplainReferenceMode;
  creativeScope?: ExplainCreativeScope;
  generateAiVisualAsset?: boolean;
  autoAdjustOrientation?: boolean;
  autoSyncColor?: boolean;
}): Promise<ComposeExplainPopResult> {
  const {
    spec,
    promptText = spec.solution.aiPrompt || '',
    referenceImageDataUrl,
    referenceMeta,
    referenceMode = spec.solution.referenceMode || 'reconstruct',
    creativeScope = 'auto',
    generateAiVisualAsset = false,
    autoAdjustOrientation = true,
    autoSyncColor = true,
  } = params;

  const cleanPrompt = String(promptText || '').trim();
  const imgParts = parseDataUrlParts(referenceImageDataUrl);
  const apiKey = await ensureEffectiveGeminiApiKey();
  const effectiveScope = detectExplainCreativeScope(cleanPrompt, creativeScope);
  const explicitPaperFmt = detectExplicitExplainPaperFormat(cleanPrompt, spec.fmt);

  const resolveNextFmt = (
    curFmt: StorePopFormat,
    recOri: 'portrait' | 'landscape' | null
  ): StorePopFormat => {
    if (explicitPaperFmt) return explicitPaperFmt;
    if (!autoAdjustOrientation || !recOri) return curFmt;
    const isCurrentlyLand =
      curFmt === 'A4_LANDSCAPE' ||
      curFmt === 'A3_LANDSCAPE' ||
      curFmt === 'A3_SPLIT_A4_2UP';
    if (recOri === 'landscape' && !isCurrentlyLand) {
      return curFmt === 'A3' ? 'A3_LANDSCAPE' : 'A4_LANDSCAPE';
    }
    if (recOri === 'portrait' && isCurrentlyLand) {
      return curFmt === 'A3_LANDSCAPE' ? 'A3' : 'A4';
    }
    return curFmt;
  };

  const targetPreviewFmt = explicitPaperFmt || spec.fmt;
  const isTargetPaperLandscape =
    targetPreviewFmt === 'A4_LANDSCAPE' ||
    targetPreviewFmt === 'A3_LANDSCAPE' ||
    targetPreviewFmt === 'A3_SPLIT_A4_2UP';

  if (apiKey && (cleanPrompt || imgParts)) {
    try {
      const ai = new GoogleGenAI({ apiKey });

      const systemGuide = `당신은 롯데·신세계백화점 플래그십 가전 매장의 수석 VMD 아트 디렉터이자 정보 디자이너입니다.
사용자의 요청${imgParts ? '과 첨부된 참고 이미지(본사 POP 또는 매장 사진)' : ''}를 정밀 분석하여, 황금비율(1:1.618)로 설계된 [10대 마스터 골격(무박스 글자 포스터·비주얼 화보·인포그래픽·자유 다이컷)]과 [10종 자유 디자인 블록]을 틀 제약 없이 최적으로 설계해 완성도 높은 설명형 POP JSON을 출력하세요.

${
  imgParts
    ? referenceMode === 'layout_transfer' && cleanPrompt
      ? `[참고 이미지 분석 모드: 구도·비율 이식 (Layout Transfer)]
- 첨부 이미지의 시각적 골격(상단 타이틀 비중, 중앙 비교/카드/빅넘버 블록 배치 구조, 가로/세로 비례감, 색감 무드)을 정밀 추출하되,
- 안에 들어가는 모든 텍스트·수치·아이콘은 반드시 사용자의 새 주제("${cleanPrompt}")에 맞춰 새롭게 작성하세요!`
      : `[참고 이미지 분석 모드: 황금비율 블록 역설계 재조립 (Vision Reconstruct)]
- 첨부 이미지 속 POP의 구도, 상하/좌우 블록 구성, 핵심 숫자 배지(예: 20kg, 최대 52만원 등), 전·후 도해나 포인트 카드, 체크리스트 문구를 빠짐없이 읽어들여 가장 깔끔한 황금비율 블록 조합으로 재조립하세요.
${cleanPrompt ? `- 추가 반영할 사용자 수정 지시: "${cleanPrompt}"` : ''}`
    : `[텍스트 지시 분석 모드]
- 사용자 요청: "${cleanPrompt}"`
}

[현재 출력 용지 & 창조 범위 컨텍스트]
- 대상 용지 규격: "${targetPreviewFmt}" (${isTargetPaperLandscape ? '가로 와이드 비율 — 한 줄 호흡을 시원하게 쓰고 좌우 분할 또는 와이드 구성이 빛남' : '세로 포스터 비율 — 위에서 아래로 시선이 꽂히는 수직 타이포·비주얼 비례 최적'})
- 감지된 창조 스코프: "${effectiveScope}" (${
  effectiveScope === 'pure_typo'
    ? '★ 순수 글자 전용 빅타이포 모드: 억지 아이콘·도해·3단 카드를 절대 넣지 말고 masterFrame "I"(또는 다이컷 요청 시 E~H) + "poster_typography" 단독 1개(또는 핵심 숫자가 있을 때만 big_metric 추가해 1~2개 블록)로 용지를 압도하는 세련된 글자 포스터를 설계하세요!'
    : effectiveScope === 'visual_image'
    ? '★ 실사 제품 누끼 / 비주얼 이미지 화보 모드: masterFrame "J"(또는 A/E) + "free_visual_media"(또는 "visual_spotlight")에 모델코드/제품명("modelCode")과 화보 연출 프롬프트("aiImagePrompt")를 담아 이미지 중심 포스터로 설계하세요!'
    : '주제와 사용자 요청 의도에 맞춰 글자 전용 포스터(I), 비주얼 화보(J), 정형 인포그래픽(A~D), 자유 다이컷(E~H) 중 틀 제약 없이 가장 완벽한 형태를 선택하세요!'
})

[절대 준수 디자인 & 리테일 규칙]
1. 틀 제약 완전 해제 (1개 ~ 5개 자유 블록):
   - 글자만으로 강렬하게 전달할 때는 **"poster_typography" 단 1개 블록**(또는 + "big_metric" / "footer_wayfinding" 총 1~2개)만 써서 여백과 타이포 크기를 극대화하세요.
   - 이미지·실사 중심일 때는 **"free_visual_media"** 또는 **"visual_spotlight"**를 주역으로 세우세요.
   - 상세 비교·원리·절차·Q&A 설명일 때는 3~4개 블록을 황금비율로 조합하세요.
2. 가격 허위 생성 절대 금지: 사용자가 주지 않은 인터넷 판매가·할인가는 절대 지어내지 마세요. 사용자가 명시한 금액·수치·모델명·멘트는 100% 정확히 반영하고, 하이마트 구독 약정 기간은 **36개월, 60개월** 두 가지만 존재합니다.
3. 카피 호흡: 2m~5m 밖에서도 단번에 읽히도록 단단하고 감각적인 한국어 리테일 카피로 작성하세요.
4. 10대 마스터 골격("masterFrame"):
   - "I": 무박스 오픈 빅타이포 포스터 보드 (글자 전용 POP, 심플 공지, 타이포그래피 포스터 최우선 선택!)
   - "J": 비주얼 히어로 매거진 화보 보드 (실사 누끼·AI 이미지 결합 비주얼 POP 최우선 선택!)
   - "A": 에디토리얼 갤러리 / "B": 인포그래픽 풀배너 / "C": 건축 테크 도면 / "D": 고대비 사인이지
   - "E": 자유컷팅 팝아트 폭발 / "F": 자유컷팅 구름 말풍선 / "G": 자유컷팅 로얄 방패 / "H": 자유컷팅 브로드웨이 마키
5. 사용 가능한 아이콘/도해 ID ("iconId", "leftIconId", "rightIconId"):
   - 단면 도해: "diagram_heat_booster", "diagram_heat_basic", "diagram_nodrill_slim", "diagram_drill_hole", "diagram_faucet_slim", "diagram_faucet_out"
   - 아이콘: "sparkles", "bolt", "wind", "droplet", "thermometer", "cpu", "shield_check", "volume_clear", "maximize", "leaf", "coins", "gift", "truck", "wrench", "hand_touch", "award", "clock", "check_badge", "compass", "chat_qa", "none"
6. 10종 블록 스키마 ("blocks" 배열의 각 원소):
   - poster_typography (글자 전용 빅타이포 보드): { "kind": "poster_typography", "typoLayout": "impact_center|swiss_left|diagonal_shout|notice_editorial", "accentStyle": "highlight_box|brush_underline|color_ink|outline_pop", "topStamp": "상단 짧은 영문/한글 스탬프(없으면 빈문자열)", "line1": "초대형 타이틀 1줄(16자이내)", "line2": "핵심 하이라이트 2줄(16자이내)", "line3": "마무리 3줄(18자이내, 없으면 빈문자열)", "pillTags": "핵심 키워드 쉼표구분(불필요하면 빈문자열)", "bodyCopy": "하단 정돈된 안내 문장(불필요하면 빈문자열)" }
   - free_visual_media (실사 누끼 · AI 비주얼 화보 스테이지): { "kind": "free_visual_media", "visualLayout": "split_showcase|hero_banner|polaroid_collage|full_visual_card", "modelCode": "언급된 모델코드 또는 제품검색어(없으면 빈문자열)", "imageUrl": "", "aiImagePrompt": "비주얼 일러스트 생성용 장면 묘사", "badgeText": "상단 배지", "headline": "비주얼 메인 카피(22자이내)", "caption": "보조 스토리 설명(42자이내)", "specPills": "핵심 포인트 2~3개 쉼표구분" }
   - hero_header: { "kind": "hero_header", "eyebrow": "서브태그", "keyMetricBadge": "짧은배지(4자이내)", "mainTitle": "메인 대제목 앞줄", "highlightPill": "강조 캡슐(12자이내)", "subDesc": "요약 리드", "iconId": "아이콘ID" }
   - big_metric: { "kind": "big_metric", "prefixLabel": "앞라벨", "bigValue": "핵심숫자", "unitText": "단위", "rightBadge": "우측배지", "caption": "1줄 조건설명", "subMetricLabel": "보조라벨", "subMetricValue": "보조값", "iconId": "아이콘ID" }
   - vs_compare: { "kind": "vs_compare", "sectionLabel": "소제목", "leftTag": "좌측배지", "leftTitle": "좌측제목", "leftDesc": "좌측설명", "leftIconId": "도해/아이콘ID", "centerBadge": "VS/UPGRADE", "rightTag": "우측배지", "rightTitle": "우측제목", "rightDesc": "우측설명", "rightIconId": "도해/아이콘ID" }
   - feature_grid: { "kind": "feature_grid", "sectionLabel": "소제목", "cards": [ { "iconId": "아이콘ID", "tag": "POINT 01", "title": "제목", "desc": "설명" } ] }
   - step_flow: { "kind": "step_flow", "sectionLabel": "소제목", "steps": [ { "stepBadge": "STEP 1", "title": "단계명", "desc": "설명", "iconId": "아이콘ID" } ] }
   - visual_spotlight: { "kind": "visual_spotlight", "modelCode": "모델코드/제품명", "imageUrl": "", "spotlightBadge": "배지", "spotlightTitle": "제품/부품명", "spotlightDesc": "설명", "callouts": [ { "label": "항목", "value": "핵심값", "iconId": "아이콘ID" } ] }
   - checklist_qa: { "kind": "checklist_qa", "mode": "checklist|qa", "sectionLabel": "소제목", "rows": [ { "titleOrQ": "항목/질문", "detailOrA": "설명/답변" } ] }
   - footer_wayfinding: { "kind": "footer_wayfinding", "arrowDir": "none|up|down|left|right|up_right", "badgeText": "좌측배지", "calloutText": "행동 유도 한 줄", "subNote": "유의사항" }

반드시 아래 JSON 객체만 출력하세요(마크다운 부연설명 금지):
{
  "masterFrame": "A|B|C|D|E|F|G|H|I|J",
  "recommendedOrientation": "portrait|landscape",
  "landscapeLayoutMode": "auto|golden_split|top_down",
  "summary": "어떤 골격과 블록들로 조립했는지 28자 이내 한국어 요약",
  "colorPalette": {
    "paletteName": "배색 이름(14자 이내)",
    "mood": "stone|objet|impact|pop_trend",
    "bgColor": "#RRGGBB",
    "cardColor": "#FFFFFF",
    "headerColor": "#RRGGBB",
    "titleColor": "#RRGGBB",
    "priceColor": "#RRGGBB",
    "accentColor": "#RRGGBB"
  },
  "blocks": [ ... ]
}`;

      const parts: any[] = [];
      if (imgParts) {
        parts.push({
          inlineData: {
            mimeType: imgParts.mimeType,
            data: imgParts.data,
          },
        });
      }
      parts.push({ text: systemGuide });

      let parsed: {
        masterFrame?: string;
        recommendedOrientation?: string;
        landscapeLayoutMode?: string;
        summary?: string;
        colorPalette?: Partial<PopColorConfig>;
        blocks?: unknown[];
      } | null = null;

      const modelCandidates = [...GEMINI_MODELS, 'gemini-2.5-flash'];
      for (const mName of modelCandidates) {
        try {
          const resp = await ai.models.generateContent({
            model: mName,
            contents: { parts },
            config: buildGeminiFastConfig(mName, {
              responseMimeType: 'application/json',
              temperature: 0.35,
              maxOutputTokens: 3200,
            }),
          });
          const candidate = extractJsonObject<NonNullable<typeof parsed>>(
            String((resp as any)?.text || '')
          );
          if (candidate && Array.isArray(candidate.blocks) && candidate.blocks.length > 0) {
            parsed = candidate;
            break;
          }
        } catch {
          // try next model candidate
        }
      }

      if (parsed && Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
        const sanitizedBlocks = sanitizeExplainModularBlocks(parsed.blocks);
        if (sanitizedBlocks.length > 0) {
          const validFrames: ExplainMasterFrameCode[] = [
            'A',
            'B',
            'C',
            'D',
            'E',
            'F',
            'G',
            'H',
            'I',
            'J',
          ];
          const explicitFree =
            creativeScope === 'pure_typo'
              ? null
              : resolvePreferredFreeformFrame(
                  cleanPrompt,
                  (spec.solutionVariant as ExplainMasterFrameCode) || 'A'
                );
          const parsedFrame: ExplainMasterFrameCode = validFrames.includes(
            parsed.masterFrame as ExplainMasterFrameCode
          )
            ? (parsed.masterFrame as ExplainMasterFrameCode)
            : effectiveScope === 'pure_typo'
            ? 'I'
            : effectiveScope === 'visual_image'
            ? 'J'
            : 'A';
          const nextFrame: ExplainMasterFrameCode =
            creativeScope === 'pure_typo' && !explicitFree
              ? 'I'
              : explicitFree || parsedFrame;

          const recOri: 'portrait' | 'landscape' | null =
            parsed.recommendedOrientation === 'landscape'
              ? 'landscape'
              : parsed.recommendedOrientation === 'portrait'
              ? 'portrait'
              : referenceMeta?.aspectRatio && referenceMeta.aspectRatio >= 1.15
              ? 'landscape'
              : null;

          const landMode: ExplainLandscapeLayoutMode =
            parsed.landscapeLayoutMode === 'golden_split' ||
            parsed.landscapeLayoutMode === 'top_down'
              ? parsed.landscapeLayoutMode
              : 'auto';

          let nextColor = spec.colorConfig;
          if (autoSyncColor && !spec.styleLocked && parsed.colorPalette) {
            const cp = parsed.colorPalette;
            const validMood: PopInteriorMood =
              cp.mood === 'stone' ||
              cp.mood === 'objet' ||
              cp.mood === 'impact' ||
              cp.mood === 'pop_trend'
                ? cp.mood
                : 'objet';
            nextColor = sanitizeAndValidatePopPalette({
              ...spec.colorConfig,
              overrideEnabled: true,
              autoContrast: true,
              manualSlots: {},
              mood: validMood,
              paletteName: String(cp.paletteName || 'AI 맞춤 리테일 배색').slice(0, 22),
              bgColor: normalizeHex6(cp.bgColor, '#F6F7F9'),
              cardColor: normalizeHex6(cp.cardColor, '#FFFFFF'),
              headerColor: normalizeHex6(
                cp.headerColor,
                referenceMeta?.dominantAccentHex || '#1E293B'
              ),
              titleColor: normalizeHex6(cp.titleColor, '#0F172A'),
              priceColor: normalizeHex6(
                cp.priceColor,
                referenceMeta?.dominantAccentHex || '#E60012'
              ),
              accentColor: normalizeHex6(cp.accentColor, '#D97706'),
            });
          }

          const summaryText =
            String(parsed.summary || '').trim() ||
            `AI 황금비율 ${sanitizedBlocks.length}블록(골격 ${nextFrame}) 조립 완료`;

          const resolvedFmt = resolveNextFmt(spec.fmt, recOri);
          const hydrated = await hydrateExplainBlocksVisualAssets({
            blocks: sanitizedBlocks,
            promptText: cleanPrompt,
            isLandscape:
              resolvedFmt === 'A4_LANDSCAPE' ||
              resolvedFmt === 'A3_LANDSCAPE' ||
              resolvedFmt === 'A3_SPLIT_A4_2UP',
            generateAiVisualAsset,
            hasApiKey: Boolean(apiKey),
          });
          const finalSummaryText =
            hydrated.loadedVisualCount > 0
              ? `${summaryText} (+실사·비주얼 ${hydrated.loadedVisualCount}건 자동 결합)`
              : summaryText;

          const nextSolution = syncSolutionWithModularBlocks(
            spec.solution,
            hydrated.blocks,
            {
              aiPrompt: cleanPrompt,
              referenceMode,
              landscapeLayoutMode: landMode,
              lastComposedSummary: finalSummaryText,
            }
          );

          return {
            nextSpec: {
              ...spec,
              primaryCategory: 'explain',
              hubMenu: 'solution_exp',
              tpl: 'solution_exp',
              solutionVariant: nextFrame,
              fmt: resolvedFmt,
              colorConfig: nextColor,
              solution: nextSolution,
            },
            usedGemini: true,
            usedVision: Boolean(imgParts),
            summary: imgParts
              ? `참고 이미지 비전 분석 완료 · ${summaryText}`
              : `AI 디렉터 조립 완료 · ${summaryText}`,
          };
        }
      }
    } catch {
      // 네트워크/쿼터 오류 시 아래 결정론적 황금비율 컴포저로 끊김 없이 폴백
    }
  }

  const det = composeExplainPopDeterministic({
    spec,
    promptText: cleanPrompt,
    referenceMeta,
    referenceMode,
    creativeScope,
  });

  let nextColor = spec.colorConfig;
  if (autoSyncColor && !spec.styleLocked) {
    if (referenceMeta?.dominantAccentHex) {
      nextColor = sanitizeAndValidatePopPalette({
        ...spec.colorConfig,
        overrideEnabled: true,
        autoContrast: true,
        manualSlots: {},
        mood: det.mood,
        paletteName: '참고사진 추출 60·30·10 조색',
        bgColor: referenceMeta.isDarkBoard ? '#111622' : '#F6F7F9',
        cardColor: referenceMeta.isDarkBoard ? '#1A2234' : '#FFFFFF',
        headerColor: referenceMeta.dominantAccentHex,
        titleColor: referenceMeta.isDarkBoard ? '#F8FAFC' : '#0F172A',
        priceColor: referenceMeta.dominantAccentHex,
        accentColor: '#D97706',
      });
    } else if (cleanPrompt) {
      nextColor = pickContextAwareDesignerPalette({
        category: 'explain',
        tpl: 'solution_exp',
        variant: det.frame,
        productText: cleanPrompt,
        month: spec.month,
        targetMood: det.mood,
        current: spec.colorConfig,
      });
    }
  }

  const resolvedDetFmt = resolveNextFmt(spec.fmt, det.recommendedOrientation);
  const hydratedDet = await hydrateExplainBlocksVisualAssets({
    blocks: det.blocks,
    promptText: cleanPrompt,
    isLandscape:
      resolvedDetFmt === 'A4_LANDSCAPE' ||
      resolvedDetFmt === 'A3_LANDSCAPE' ||
      resolvedDetFmt === 'A3_SPLIT_A4_2UP',
    generateAiVisualAsset,
    hasApiKey: Boolean(apiKey),
  });

  const detSummary =
    hydratedDet.loadedVisualCount > 0
      ? `${det.summary} (+실사·비주얼 ${hydratedDet.loadedVisualCount}건 자동 결합)`
      : det.summary;

  const nextSolution = syncSolutionWithModularBlocks(spec.solution, hydratedDet.blocks, {
    aiPrompt: cleanPrompt,
    referenceMode,
    landscapeLayoutMode: det.landscapeLayoutMode,
    lastComposedSummary: detSummary,
  });

  return {
    nextSpec: {
      ...spec,
      primaryCategory: 'explain',
      hubMenu: 'solution_exp',
      tpl: 'solution_exp',
      solutionVariant: det.frame,
      fmt: resolvedDetFmt,
      colorConfig: nextColor,
      solution: nextSolution,
    },
    usedGemini: false,
    usedVision: false,
    summary: detSummary,
  };
}

export function appendNewExplainBlockToSpec(
  spec: StorePopSpec,
  kind: ExplainModularBlock['kind']
): StorePopSpec {
  const curBlocks = Array.isArray(spec.solution.modularBlocks)
    ? [...spec.solution.modularBlocks]
    : [];
  const newBlk = createDefaultExplainBlock(kind);
  const lastIdx = curBlocks.length - 1;
  if (
    kind !== 'footer_wayfinding' &&
    lastIdx >= 0 &&
    curBlocks[lastIdx].kind === 'footer_wayfinding'
  ) {
    curBlocks.splice(lastIdx, 0, newBlk);
  } else {
    curBlocks.push(newBlk);
  }
  return {
    ...spec,
    solution: syncSolutionWithModularBlocks(spec.solution, curBlocks),
  };
}
