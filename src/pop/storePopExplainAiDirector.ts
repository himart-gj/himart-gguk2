import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
} from '../utils/aiImageParser';
import {
  createDefaultExplainBlock,
  EXPLAIN_DIRECTOR_STARTER_CHIPS,
  ExplainArrowDir,
  ExplainLandscapeLayoutMode,
  ExplainMasterFrameCode,
  ExplainModularBlock,
  ExplainReferenceMode,
  isFreeformExplainFrame,
  nextExplainUid,
  normalizeExplainIconId,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import { SolutionExpPopFields } from './storePopIspConfig';
import {
  normalizeHex6,
  pickAiShuffledPalette,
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

/**
 * 업로드/붙여넣기한 본사 POP·매장 참고 사진을 Gemini 비전 최적 크기(최대 1280px)로 경량화하고
 * 가로/세로 비율 및 대표 포인트 색상을 즉시 추출
 */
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

/**
 * modularBlocks의 핵심 타이틀과 Q&A 항목을 기존 solution 필드에도 자동 미러링하여
 * 보관함 라벨·파일명·하위호환 테스트와 100% 일관성 유지
 */
export function syncSolutionWithModularBlocks(
  prevSolution: SolutionExpPopFields,
  blocks: ExplainModularBlock[],
  extraPatch?: Partial<SolutionExpPopFields>
): SolutionExpPopFields {
  const hero = blocks.find((b) => b.kind === 'hero_header');
  const qa = blocks.find((b) => b.kind === 'checklist_qa');
  const foot = blocks.find((b) => b.kind === 'footer_wayfinding');

  const headlineParts = hero
    ? [hero.mainTitle, hero.highlightPill].map((x) => x.trim()).filter(Boolean)
    : [];
  const nextHeadline = headlineParts.join(' ');

  return {
    ...prevSolution,
    ...extraPatch,
    topKicker: hero ? hero.eyebrow : '',
    mainHeadline: nextHeadline,
    subLead: hero ? hero.subDesc : '',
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

/**
 * 오프라인 또는 API 키 미설정 환경에서도 사용자의 한국어 지시어와 참고 사진 비율·색상을 정밀 분석하여
 * 4대 골격 + 8종 황금비율 블록을 디자이너 기준으로 즉시 조립하는 결정론적 컴포저
 */
/**
 * 프롬프트 내 '컷팅/자유분방/팝아트/말풍선/방패/전구마키' 키워드 또는 현재 선택된 자유 조형(E~H) 감지
 */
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

  // 참고 이미지 비율이나 텍스트 내 방향 지시 감지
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

  // 문장 내 핵심 수치+단위 추출 (예: 20kg, 52만원, 69분, 100도, 0개, 1등급)
  const metricMatch = q.match(
    /(\d+(?:,\d+)?(?:\.\d+)?)\s*(만원|원|kg|KG|L|리터|분|시간|개|%|도|℃|인치|형|년|일|등급)/
  );
  const extractedVal = metricMatch ? metricMatch[1] : '';
  const extractedUnit = metricMatch ? metricMatch[2] : '';

  // 프롬프트가 비어있고 참고 사진도 없을 때는 현재 골격(A/B/C/D)에 가장 어울리는 대표 구성 반환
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

  // 1) 보상판매 / 캐시백 / 환급 / 지원금 정책 안내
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

  // 2) 동선 / 층별 / 위치 / 코너 화살표 안내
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

  // 3) LIVE 체험존 / 직접 만져보기 / 작동 유도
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

  // 4) Q&A / 자주 묻는 질문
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

  // 5) 시공 전·후 (무타공 / 슬림수전) 또는 기술 원리 비교 (열교환기 / 건조 / 세척 / AI 원리 등)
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

  // 6) 범용 맞춤형 가전 핵심 기술·특장점 원리 보드 (사용자 입력 주제어를 자연스럽게 주인공으로 배치!)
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

/**
 * [멀티모달 AI 황금비율 설명형 디렉터]
 * - 자연어 프롬프트 + (선택) 본사 POP / 매장 참고 사진 비전 분석을 결합하여
 *   4대 마스터 골격(A/B/C/D) + 8종 황금비율 블록 조합 + 아이콘/도해 + 60-30-10 배색 + 세로/가로 방향을 한 번에 생성
 */
export async function composeExplainPopWithAi(params: {
  spec: StorePopSpec;
  promptText?: string;
  referenceImageDataUrl?: string;
  referenceMeta?: Partial<ExplainReferenceImageMeta>;
  referenceMode?: ExplainReferenceMode;
  autoAdjustOrientation?: boolean;
  autoSyncColor?: boolean;
}): Promise<ComposeExplainPopResult> {
  const {
    spec,
    promptText = spec.solution.aiPrompt || '',
    referenceImageDataUrl,
    referenceMeta,
    referenceMode = spec.solution.referenceMode || 'reconstruct',
    autoAdjustOrientation = true,
    autoSyncColor = true,
  } = params;

  const cleanPrompt = String(promptText || '').trim();
  const imgParts = parseDataUrlParts(referenceImageDataUrl);
  const apiKey = await ensureEffectiveGeminiApiKey();

  const resolveNextFmt = (
    curFmt: StorePopFormat,
    recOri: 'portrait' | 'landscape' | null
  ): StorePopFormat => {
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

  if (apiKey && (cleanPrompt || imgParts)) {
    try {
      const ai = new GoogleGenAI({ apiKey });

      const systemGuide = `당신은 롯데·신세계백화점 플래그십 가전 매장의 수석 VMD 아트 디렉터이자 정보 디자이너입니다.
사용자의 요청${imgParts ? '과 첨부된 참고 이미지(본사 POP 또는 매장 사진)' : ''}를 정밀 분석하여, 황금비율(1:1.618)로 설계된 [4대 마스터 골격]과 [8종 레고 디자인 블록]을 최적으로 조합해 완성도 높은 설명형 POP JSON을 출력하세요.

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

[절대 준수 디자인 & 리테일 규칙]
1. 블록 개수: 한 장의 POP가 가장 아름답고 여유로운 황금비율을 유지하도록 **3개 ~ 4개 블록**(최대 5개 이내)만 엄선해 위에서 아래 순서로 조립하세요. 보통 맨 위는 "hero_header", 맨 아래는 "footer_wayfinding"을 배치하면 안정감이 뛰어납니다.
2. 가격 허위 생성 절대 금지: 설명형 POP이므로 인터넷 판매가나 임의 할인가를 절대 지어내지 마세요. 단, 사용자 요청이나 참고 이미지에 명시된 보상금(예: 최대 52만원), 시공비(예: 99,000원), 용량·시간·개수(예: 20kg, 69분, 타공 0개) 등 사실적 수치는 적극 강조하세요. 하이마트 가전 구독 기간 언급 시에는 **36개월, 60개월** 두 가지만 존재합니다.
3. 카피 호흡: 2m 밖에서도 2초 만에 읽히도록 모든 제목은 18자 이내, 설명은 38자 이내의 단단하고 세련된 한국어 구어·리테일 카피로 다듬으세요.
4. 8대 마스터 골격("masterFrame" — 정형 포스터 A~D 및 네모 틀을 깬 자유형 다이컷·팝아트 조형 E~H):
   - "A": 에디토리얼 갤러리 (기술 원리·신기능·깔끔한 화이트 여백 카드)
   - "B": 인포그래픽 배너 (보상판매·프로모션·상단 풀컬러 배너+빅넘버 강조)
   - "C": 건축 테크 그리드 (전·후 비교 도해, 무타공·슬림수전·구조 해부)
   - "D": 고대비 사인이지 (LIVE 체험 유도, 층별·코너 동선 화살표, 1분 체크)
   - "E": 자유컷팅 · 팝아트 폭발 스타버스트 & 기울어진 스티커 콜라주 (화려하고 자유분방한 팝아트·컷팅 요청 시 최우선 선택)
   - "F": 자유컷팅 · 자이언트 구름 스칼럽 말풍선 콜아웃 (제품이 말을 거는 말풍선·친근한 원리 설명 요청 시 선택)
   - "G": 자유컷팅 · 로얄 크라운 방패 & 황금 월계수 크레스트 (화려하면서도 기품 있는 명품·보증 컷팅 요청 시 선택)
   - "H": 자유컷팅 · 브로드웨이 전구 마키 아치 & 쇼타임 티켓 (극장 간판·전구·화려한 이벤트 컷팅 요청 시 선택)
5. 사용 가능한 아이콘/도해 ID ("iconId", "leftIconId", "rightIconId"):
   - 단면 도해: "diagram_heat_booster"(듀얼 부스터 열교환기), "diagram_heat_basic"(일반 단일 열교환기), "diagram_nodrill_slim"(무타공 밀착), "diagram_drill_hole"(일반 타공 손상), "diagram_faucet_slim"(슬림수전 밀착), "diagram_faucet_out"(돌출 수전 간섭)
   - 아이콘: "sparkles", "bolt", "wind", "droplet", "thermometer", "cpu", "shield_check", "volume_clear", "maximize", "leaf", "coins", "gift", "truck", "wrench", "hand_touch", "award", "clock", "check_badge", "compass", "chat_qa", "none"
6. 8종 블록 스키마 ("blocks" 배열의 각 원소):
   - hero_header: { "kind": "hero_header", "eyebrow": "영문/한글 서브태그", "keyMetricBadge": "20kg 또는 핵심짧은배지(4자이내, 없으면 빈문자열)", "mainTitle": "메인 대제목 앞줄", "highlightPill": "강조 캡슐 키워드(12자이내)", "subDesc": "한 줄 요약 리드", "iconId": "아이콘ID" }
   - big_metric: { "kind": "big_metric", "prefixLabel": "최대 등 앞라벨", "bigValue": "52 등 핵심숫자", "unitText": "만원/분/개 등 단위", "rightBadge": "우측 보증배지", "caption": "하단 1줄 조건설명", "subMetricLabel": "보조라벨(선택)", "subMetricValue": "보조값(선택)", "iconId": "아이콘ID" }
   - vs_compare: { "kind": "vs_compare", "sectionLabel": "비교 소제목", "leftTag": "기존/전 배지", "leftTitle": "좌측 제목", "leftDesc": "좌측 설명", "leftIconId": "도해/아이콘ID", "centerBadge": "VS 또는 UPGRADE", "rightTag": "신기술/해결 배지", "rightTitle": "우측 강조제목", "rightDesc": "우측 설명", "rightIconId": "도해/아이콘ID" }
   - feature_grid: { "kind": "feature_grid", "sectionLabel": "그리드 소제목", "cards": [ { "iconId": "아이콘ID", "tag": "POINT 01", "title": "카드 제목", "desc": "카드 1~2줄 설명" } ] } (2~4개 카드)
   - step_flow: { "kind": "step_flow", "sectionLabel": "순서 소제목", "steps": [ { "stepBadge": "STEP 1", "title": "단계명", "desc": "단계 설명", "iconId": "아이콘ID" } ] } (2~4단계)
   - visual_spotlight: { "kind": "visual_spotlight", "modelCode": "", "imageUrl": "", "spotlightBadge": "배지", "spotlightTitle": "제품/부품명", "spotlightDesc": "핵심 설명", "callouts": [ { "label": "항목", "value": "핵심값", "iconId": "아이콘ID" } ] } (콜아웃 2~3개)
   - checklist_qa: { "kind": "checklist_qa", "mode": "checklist 또는 qa", "sectionLabel": "소제목", "rows": [ { "titleOrQ": "체크항목 또는 질문", "detailOrA": "상세설명 또는 답변" } ] } (2~4행)
   - footer_wayfinding: { "kind": "footer_wayfinding", "arrowDir": "none|up|down|left|right|up_right", "badgeText": "좌측 배지", "calloutText": "고객 행동 유도 한 줄", "subNote": "유의사항(없으면 빈문자열)" }

반드시 아래 JSON 객체만 출력하세요(마크다운 부연설명 금지):
{
  "masterFrame": "A|B|C|D|E|F|G|H",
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
          const validFrames: ExplainMasterFrameCode[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
          const explicitFree = resolvePreferredFreeformFrame(
            cleanPrompt,
            (spec.solutionVariant as ExplainMasterFrameCode) || 'A'
          );
          const parsedFrame: ExplainMasterFrameCode = validFrames.includes(
            parsed.masterFrame as ExplainMasterFrameCode
          )
            ? (parsed.masterFrame as ExplainMasterFrameCode)
            : 'A';
          const nextFrame: ExplainMasterFrameCode = explicitFree || parsedFrame;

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

          const nextSolution = syncSolutionWithModularBlocks(
            spec.solution,
            sanitizedBlocks,
            {
              aiPrompt: cleanPrompt,
              referenceMode,
              landscapeLayoutMode: landMode,
              lastComposedSummary: summaryText,
            }
          );

          return {
            nextSpec: {
              ...spec,
              primaryCategory: 'explain',
              hubMenu: 'solution_exp',
              tpl: 'solution_exp',
              solutionVariant: nextFrame,
              fmt: resolveNextFmt(spec.fmt, recOri),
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

  // 결정론적 오프라인/즉시 황금비율 컴포저 실행
  const det = composeExplainPopDeterministic({
    spec,
    promptText: cleanPrompt,
    referenceMeta,
    referenceMode,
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
      nextColor = pickAiShuffledPalette(spec.colorConfig, det.mood);
    }
  }

  const nextSolution = syncSolutionWithModularBlocks(spec.solution, det.blocks, {
    aiPrompt: cleanPrompt,
    referenceMode,
    landscapeLayoutMode: det.landscapeLayoutMode,
    lastComposedSummary: det.summary,
  });

  return {
    nextSpec: {
      ...spec,
      primaryCategory: 'explain',
      hubMenu: 'solution_exp',
      tpl: 'solution_exp',
      solutionVariant: det.frame,
      fmt: resolveNextFmt(spec.fmt, det.recommendedOrientation),
      colorConfig: nextColor,
      solution: nextSolution,
    },
    usedGemini: false,
    usedVision: false,
    summary: det.summary,
  };
}

/**
 * Step 2에서 새 블록을 추가할 때 현재 주제와 자연스럽게 어우러지는 블록 생성
 */
export function appendNewExplainBlockToSpec(
  spec: StorePopSpec,
  kind: ExplainModularBlock['kind']
): StorePopSpec {
  const curBlocks = Array.isArray(spec.solution.modularBlocks)
    ? [...spec.solution.modularBlocks]
    : [];
  const newBlk = createDefaultExplainBlock(kind);
  // footer_wayfinding이 이미 맨 아래에 있으면 그 바로 위에 삽입해 황금비율 상하 구조 유지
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
