import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
} from '../utils/aiImageParser';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import { composeExplainPopWithAi } from './storePopExplainAiDirector';
import {
  CompareBest3PopFields,
  CompareModelColumn,
  PopPrimaryCategory,
} from './storePopIspConfig';
import {
  harmonizePaletteAroundLockedSlots,
  inferHarmonyBadgeFromColors,
  normalizeHex6,
  pickContextAwareDesignerPalette,
  POP_HARMONY_RULE_META,
  PopColorConfig,
  PopColorHarmonyRule,
  PopInteriorMood,
  synthesizePromptMoodPalette,
} from './storePopPaletteAndTypo';
import {
  getActiveVariantForSpec,
  isValidHigherBasePrice,
  resolvePrimaryCategoryForSpec,
  StorePopSpec,
  stripPriceTokensFromSpecText,
} from './storePopStudioConfig';

function extractJsonFromText<T>(raw: string): T | null {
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

function collectProductContextFromSpec(spec: StorePopSpec, cat: PopPrimaryCategory): string {
  if (cat === 'compare') {
    return `${spec.compare.boardTitle} ${spec.compare.models
      .slice(0, 4)
      .map((m) => `${m.brand} ${m.modelName} ${m.modelCode}`)
      .join(' ')}`.trim();
  }
  if (cat === 'cutting') {
    return spec.cutting.badges
      .slice(0, 3)
      .map((b) => `${b.categoryLabel} ${b.mainTitle} ${b.subCopy}`)
      .join(' ')
      .trim();
  }
  if (cat === 'mixed_set') {
    return `${spec.mixedSet.title} ${spec.mixedSet.kicker} ${spec.mixedSet.items
      .map((i) => `${i.cat} ${i.model}`)
      .join(' ')}`.trim();
  }
  if (cat === 'hybrid_combo') {
    return `${spec.hybrid.headline} ${spec.hybrid.kicker} ${spec.hybrid.items
      .map((i) => `${i.cat} ${i.model}`)
      .join(' ')}`.trim();
  }

  if (cat === 'general_set' || cat === 'sub_set') {
    return `${spec.pkg.title} ${spec.pkg.subKicker} ${spec.pkg.items
      .map((i) => `${i.cat} ${i.model}`)
      .join(' ')}`.trim();
  }
  if (cat === 'explain') {
    return `${spec.solution.mainHeadline} ${spec.solution.subLead} ${spec.solution.aiPrompt || ''}`.trim();
  }
  if (spec.tpl === 'dock_hand') {
    return `${spec.dockHand.brandCat} ${spec.dockHand.modelCode} ${spec.dockHand.featureOneLine} ${spec.dockHand.tileKeyword}`.trim();
  }
  if (spec.tpl === 'display') {
    return `${spec.display.brandCat} ${spec.display.modelCode} ${spec.display.headline} ${spec.display.badgeText}`.trim();
  }
  return `${spec.single.brandCat} ${spec.single.modelCode} ${spec.single.headline} ${spec.single.kicker} ${spec.single.specs}`.trim();
}

/* ═══════════════════════════════════════════════════════════════════════════
   1. v130 AI 수석 아트디렉터 배색 엔진 (시안·상품 문맥 인지 + OKLCH 색채학 조화)
   ═══════════════════════════════════════════════════════════════════════════ */
export async function generateAiColorPaletteForSpec(params: {
  spec: StorePopSpec;
  mood?: PopInteriorMood;
  customPrompt?: string;
  /** true이면 무드 고정 없이 현재 시안 조형·상품·계절에 가장 어울리는 디자이너 배색을 AI가 직접 선정 */
  autoArtDirect?: boolean;
}): Promise<{ colorConfig: PopColorConfig; usedGemini: boolean }> {
  const { spec, mood, customPrompt, autoArtDirect } = params;
  const trimmedPrompt = String(customPrompt || '').trim();
  const cat = resolvePrimaryCategoryForSpec(spec);
  const activeVariant = getActiveVariantForSpec(spec);
  const productText = collectProductContextFromSpec(spec, cat);

  if (!trimmedPrompt) {
    return {
      colorConfig: pickContextAwareDesignerPalette({
        category: cat,
        tpl: spec.tpl,
        variant: activeVariant,
        productText,
        month: spec.month,
        targetMood: autoArtDirect ? undefined : mood || spec.colorConfig.mood,
        current: spec.colorConfig,
      }),
      usedGemini: false,
    };
  }

  const apiKey = await ensureEffectiveGeminiApiKey();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const locks = spec.colorConfig?.lockedSlots || {};
      const lockedSummary = Object.entries(locks)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => `${k}=${(spec.colorConfig as any)[k]}`)
        .join(', ');

      const prompt = `당신은 신세계·롯데백화점 플래그십 가전 매장 수석 VMD 아트디렉터이자 편집 디자이너입니다.
사용자 분위기 요청: "${trimmedPrompt}"
현재 POP 유형: "${cat}", 레이아웃 템플릿: "${spec.tpl}" (시안 코드: "${activeVariant}")
상품·카피 문맥: "${productText || '프리미엄 가전 매장 POP'}"
${lockedSummary ? `고정 잠금된 슬롯(절대 변경하지 말고 이 색상과 조화시킬 것): ${lockedSummary}` : ''}

단순 랜덤 배색이나 원색 나열을 절대 피하고, 실제 수석 그래픽 디자이너의 [60-30-10 색온도·조화 4대 원칙]으로 정교하게 조색하세요:
1. 60% 바탕(bgColor) & 카드 무대(cardColor):
   - 라이트 모드는 차가운 순백 대신 품격 있는 종이 질감 언더톤(한지 아이보리 #F6F4EE, 캐시미어 베이지 #F7F3ED, 실크 블러시 #FDF6F7, 글래시어 미스트 #F1F7FB 등 명도 91~98%, 저채도)을 쓰고 cardColor는 "#FFFFFF"로 층위를 만드세요.
   - 다크 모드는 깊이 있는 건축적 저채도 다크(오닉스 #101218, 미드나잇 #0B1324, 벨벳 포레스트 #0E241B 등 명도 7~16%)에 5~7% 밝은 다크 카드 무대를 설계하세요.
2. 30% 구조 앵커(headerColor):
   - 상단 헤더·가격 볼트 바탕에 쓰이므로 흰색 글자(#FFFFFF)와 골드 숫자(#FFE600)가 100% 선명하게 읽히는 깊고 권위 있는 딥 컬러(딥 세이지 #1B4332, 임페리얼 네이비 #1E3A8A, 모카 에스프레소 #4A3528, 시그니처 딥크림슨 #B91C1C, 벨벳 버건디 #881337 등 명도 15~38%)만 사용하세요. 밝은 노랑/연한 파스텔을 headerColor에 넣지 마세요.
3. 10% 전환 포컬(priceColor) & 주얼리 보조색(accentColor):
   - headerColor와 색채학 관계(split_comp 분할보색, tonal_luxe 톤온톤, analogous_atelier 인접색, triadic_vmd 트라이어드, noir_jewel 느와르 쥬얼)를 이루도록 설계하고, 제3·제4의 이질적인 무지개색 충돌을 절대 금지합니다.
   - 라이트 카드 위 priceColor는 명도대비 4.8:1 이상(크림슨 #C8102E, 버밀리온 #C2410C, 로얄코발트 #1D4ED8, 로즈버건디 #BE123C 등), 다크 카드 위 priceColor는 6.5:1 이상(24K 골드 #FACC15, 샴페인 #FDE047, 아이스시안 #38BDF8 등)을 확보하세요.
4. 대제목(titleColor): bgColor와 같은 색온도를 머금은 초고대비 잉크(명도대비 8.0:1 이상)로 지정하세요.

반드시 아래 JSON만 출력하세요:
{
  "paletteName": "감각적인 한국어 디자이너 배색 이름 (18자 이내)",
  "mood": "stone 또는 objet 또는 impact 또는 pop_trend",
  "harmonyRule": "split_comp 또는 tonal_luxe 또는 analogous_atelier 또는 triadic_vmd 또는 noir_jewel",
  "designerNote": "이 배색이 어울리는 색채학적 이유 한 줄 해설 (42자 이내)",
  "bgColor": "#RRGGBB",
  "cardColor": "#RRGGBB",
  "headerColor": "#RRGGBB",
  "titleColor": "#RRGGBB",
  "priceColor": "#RRGGBB",
  "accentColor": "#RRGGBB"
}`;

      const models = [...GEMINI_MODELS, 'gemini-2.5-flash'];
      for (const mName of models) {
        try {
          const resp = await ai.models.generateContent({
            model: mName,
            contents: prompt,
            config: buildGeminiFastConfig(mName, { maxOutputTokens: 600 }),
          });
          const parsed = extractJsonFromText<{
            paletteName?: string;
            mood?: PopInteriorMood;
            harmonyRule?: PopColorHarmonyRule;
            designerNote?: string;
            bgColor?: string;
            cardColor?: string;
            headerColor?: string;
            titleColor?: string;
            priceColor?: string;
            accentColor?: string;
          }>(String((resp as any)?.text || ''));
          if (parsed && parsed.bgColor && parsed.headerColor && parsed.priceColor) {
            const validMood: PopInteriorMood =
              parsed.mood === 'stone' ||
              parsed.mood === 'objet' ||
              parsed.mood === 'impact' ||
              parsed.mood === 'pop_trend'
                ? parsed.mood
                : mood || 'objet';
            const normBg = normalizeHex6(parsed.bgColor, '#F6F4EE');
            const normHead = normalizeHex6(parsed.headerColor, '#1E3A8A');
            const normPrice = normalizeHex6(parsed.priceColor, '#C8102E');
            const validRule =
              parsed.harmonyRule && POP_HARMONY_RULE_META[parsed.harmonyRule]
                ? POP_HARMONY_RULE_META[parsed.harmonyRule].badge
                : inferHarmonyBadgeFromColors(normBg, normHead, normPrice);

            return {
              colorConfig: harmonizePaletteAroundLockedSlots(
                {
                  overrideEnabled: true,
                  mood: validMood,
                  paletteId: 'ai_gemini_' + Date.now().toString(36),
                  paletteName: parsed.paletteName || `AI 아틀리에 (${trimmedPrompt.slice(0, 12)})`,
                  bgColor: normBg,
                  cardColor: normalizeHex6(parsed.cardColor || '#FFFFFF', '#FFFFFF'),
                  headerColor: normHead,
                  titleColor: normalizeHex6(parsed.titleColor || '#111827', '#111827'),
                  priceColor: normPrice,
                  accentColor: normalizeHex6(parsed.accentColor || parsed.headerColor, '#D4A84B'),
                  autoContrast: true,
                  manualSlots: {},
                  lockedSlots: spec.colorConfig?.lockedSlots || {},
                  harmonyBadge: validRule,
                  designerNote:
                    parsed.designerNote ||
                    `"${trimmedPrompt.slice(0, 18)}" 요청에 맞춰 60·30·10 색온도 균형으로 설계한 맞춤 배색`,
                },
                spec.colorConfig
              ),
              usedGemini: true,
            };
          }
        } catch {
          // try next model
        }
      }
    } catch {
      // fallback below
    }
  }

  return {
    colorConfig: synthesizePromptMoodPalette(trimmedPrompt, spec.colorConfig),
    usedGemini: false,
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   2. 비교표 전용 AI 품목 판별 + 비교항목 5줄 + 모델별 스펙·추천대상·누끼 일괄 완성 엔진
   ═══════════════════════════════════════════════════════════════════════════ */
interface ApplianceCategorySpecBlueprint {
  keywords: RegExp;
  categoryLabel: string;
  boardTitle: string;
  boardSubtitle: string;
  specRowLabels: [string, string, string, string, string];
  buildFallbackModelSpecs: (query: string, rankIdx: number) => {
    brand: string;
    modelName: string;
    summaryChips: string;
    specValues: [string, string, string, string, string];
    recommendTarget: string;
  };
}

function detectBrandName(q: string): string {
  const u = q.toUpperCase();
  if (/삼성|SAMSUNG|BESPOKE|비스포크|^(KQ|KU|UN|WD|WF|WA|DV|RF|RB|RQ|RW|AF|AR|AX|DF|DW|NZ|NT)/.test(u)) {
    return 'SAMSUNG';
  }
  if (/LG|엘지|올레드|트롬|오브제|디오스|휘센|코드제로|그램|^(OLED|QNED|FH|FX|WL|WR|F2|M8|W8|Z3|S8|FQ|AS|A9|CD|16Z|17Z)/.test(u)) {
    return 'LG전자';
  }
  if (/쿠쿠|CUCKOO|^CRP|^CJH|^CFD/.test(u)) return '쿠쿠';
  if (/쿠첸|CUCHEN|^CRT|^CRH/.test(u)) return '쿠첸';
  if (/로보락|ROBOROCK|^S8|^QREVO/.test(u)) return '로보락';
  if (/다이슨|DYSON|^SV|^HD|^TP/.test(u)) return '다이슨';
  if (/TCL|\d{2}C\d/.test(u)) return 'TCL';
  if (/미닉스|MINIX|^MN/.test(u)) return '미닉스';
  return '프리미엄';
}

const APPLIANCE_COMPARE_BLUEPRINTS: readonly ApplianceCategorySpecBlueprint[] = [
  {
    keywords: /TV|올레드|OLED|QLED|QNED|MINI\s*LED|^(KQ|KU|UN|\d{2}C)/i,
    categoryLabel: '프리미엄 TV',
    boardTitle: '프리미엄 대형 TV 인기 모델 한눈에 비교',
    boardSubtitle: '거실 채광과 시청 거리에 꼭 맞는 패널 화질·주사율·사운드를 바로 비교해 보세요',
    specRowLabels: [
      '화면 크기 · 패널 기술',
      '빛 반사 · 밝기 제어',
      'AI 화질 · 사운드 엔진',
      '주사율 · 게이밍 성능',
      '핵심 차별화 강점',
    ],
    buildFallbackModelSpecs: (q, idx) => {
      const brand = detectBrandName(q);
      const inchMatch = q.match(/(43|50|55|65|75|77|83|85|86|98)/);
      const inch = inchMatch ? `${inchMatch[1]}형` : idx === 0 ? '77형' : idx === 1 ? '75형' : '85형';
      const isOled = /OLED|올레드/i.test(q);
      return {
        brand,
        modelName: isOled ? `${inch} 자발광 OLED 4K TV` : `${inch} Mini LED 4K AI TV`,
        summaryChips: isOled ? '자발광 퍼펙트 블랙, 144Hz 초슬림' : '초고휘도 무반사, AI 업스케일링',
        specValues: [
          isOled ? `${inch} 4K 자발광 OLED evo` : `${inch} 4K 퀀텀 Mini LED`,
          isOled ? '저반사 코팅 · 완벽한 암부 디테일' : '무반사 매트 코팅 · 밝은 거실 최적화',
          `${brand} 최신 AI 4K 프로세서 · 입체 음향`,
          '4K 120~144Hz VRR 게이밍 지원',
          idx === 0
            ? '압도적 명암비와 벽면 초밀착 갤러리 디자인'
            : idx === 1
            ? '낮 시간 햇빛 비침 걱정 없는 선명한 고휘도'
            : '동급 인치 대비 최고의 대화면 가성비',
        ],
        recommendTarget:
          idx === 0
            ? '영화·OTT·게임을 최상급 화질로 즐기시는 분'
            : idx === 1
            ? '채광 좋은 밝은 거실에서 낮 시청이 많으신 가족'
            : '합리적 예산으로 거실을 가득 채울 대화면을 찾는 분',
      };
    },
  },
  {
    keywords: /세탁|건조|워시|콤보|타워|통돌이|^(WD|WF|WA|DV|FH|FX|WL|WR)/i,
    categoryLabel: '세탁건조기',
    boardTitle: '인기 세탁건조기 핵심 스펙 한눈에 비교',
    boardSubtitle: '세탁·건조 용량부터 히트펌프 건조 방식, 설치 치수까지 매대에서 바로 비교하세요',
    specRowLabels: [
      '세탁 / 건조 용량',
      '건조 기술 · 옷감 보호',
      '조작부 · 스마트 기능',
      '설치 외형 치수',
      '핵심 살림 편의성',
    ],
    buildFallbackModelSpecs: (q, idx) => {
      const brand = detectBrandName(q);
      const kgMatch = q.match(/(19|20|21|22|23|24|25)/);
      const kg = kgMatch ? `${kgMatch[1]}kg` : '25kg';
      const isTower = /타워|WL|WF24/i.test(q);
      return {
        brand,
        modelName: isTower ? `오브제 원바디 워시타워 ${kg}` : `올인원 AI 세탁건조 콤보 ${kg}`,
        summaryChips: isTower ? '세탁·건조 동시 가동, 눈높이 조작' : '세탁물 이동 ZERO, 올인원 자동건조',
        specValues: [
          `세탁 ${kg} / 대용량 이불 건조`,
          '초절전 인버터 히트펌프 저온 제습',
          idx === 0 ? '대형 풀터치 AI 스크린 · 자동세제투입' : '원바디 스마트 다이얼 · 앱 원격제어',
          isTower ? '700 × 1,890 × 830 mm (직렬형)' : '686 × 1,110 × 875 mm (단독 올인원)',
          isTower
            ? '세탁과 건조를 동시에 돌려 대량 빨래 시간 단축'
            : '세탁 끝난 뒤 세탁물 옮길 필요 없이 건조까지 완료',
        ],
        recommendTarget:
          idx === 0
            ? '빨래 옮기는 번거로움 없이 한 번에 끝내고 싶은 분'
            : idx === 1
            ? '위생 분리세탁과 섬세한 옷감 케어를 중시하는 가정'
            : '빨래량이 많아 세탁·건조 동시 가동이 필요한 다인 가족',
      };
    },
  },
  {
    keywords: /냉장|김치|키친핏|노크온|푸드쇼케이스|^(RF|RB|RQ|RW|M8|W8|Z3|S8)/i,
    categoryLabel: '냉장고 · 김치냉장고',
    boardTitle: '프리미엄 냉장고 · 김치냉장고 인기 비교',
    boardSubtitle: '전체 용량부터 키친핏 빌트인 깊이, 정온 신선 보관 기술까지 꼼꼼히 비교하세요',
    specRowLabels: [
      '전체 용량 · 도어 구조',
      '설치 깊이 (프리스탠딩/키친핏)',
      '정온 냉각 · 신선 기술',
      '에너지 소비효율 등급',
      '편의 기능 · 수납 강점',
    ],
    buildFallbackModelSpecs: (q, idx) => {
      const brand = detectBrandName(q);
      const isKimchi = /김치|RQ|Z3|Z4/i.test(q);
      return {
        brand,
        modelName: isKimchi ? `${brand} 프리미엄 스탠드 김치냉장고` : `${brand} 4도어 오브제/비스포크 냉장고`,
        summaryChips: isKimchi ? '맞춤 숙성·정온 냉각, 다용도 변온실' : '대용량 정온 수납, 오토오픈 도어',
        specValues: [
          isKimchi ? '400~500L급 4룸 독립 맞춤보관' : idx === 1 ? '615L 키친핏 빌트인 4도어' : '870L급 대용량 4도어',
          idx === 1 ? '깊이 700mm 싱크대 라인 완벽 일체' : '넉넉한 깊이 대용량 패밀리 수납',
          '미세 정온 독립 냉각 · 메탈 쿨링 커버',
          '에너지 소비효율 1~2등급 고효율 인버터',
          idx === 0 ? '오토오픈 도어 · 스마트 맞춤 변온실' : '깔끔한 주방 라인과 넉넉한 식재료 정리',
        ],
        recommendTarget:
          idx === 0
            ? '식재료 보관이 많은 3~4인 이상 패밀리 가정'
            : idx === 1
            ? '주방 장식장과 튀어나옴 없이 딱 맞는 키친핏을 원하시는 분'
            : '합리적인 가격에 실속 수납력을 챙기고 싶은 분',
      };
    },
  },
  {
    keywords: /밥솥|트윈프레셔|압력|IH|^(CRP|CJH|CRT|CRH)/i,
    categoryLabel: '전기압력밥솥',
    boardTitle: '인기 IH 전기압력밥솥 BEST 모델 비교',
    boardSubtitle: '인원수별 용량부터 초고압/무압 밥맛 모드, 스테인리스 내솥 관리까지 한눈에 비교하세요',
    specRowLabels: [
      '취사 용량 (인용)',
      '압력 방식 · 밥맛 모드',
      '내솥 코팅 · 스테인리스',
      '저소음 · 세척 편의성',
      '핵심 추천 포인트',
    ],
    buildFallbackModelSpecs: (q, idx) => {
      const brand = detectBrandName(q);
      const pMatch = q.match(/(3|6|10)인용/) || q.match(/[A-Z](06|10|03)/);
      const cap = pMatch ? `${Number(pMatch[1])}인용` : idx === 1 ? '6인용' : '10인용';
      return {
        brand,
        modelName: `${brand} 초고압 IH 트윈/마스터 밥솥 (${cap})`,
        summaryChips: `${cap} IH 초고압, 풀스테인리스 분리커버`,
        specValues: [
          `${cap} 패밀리/실속 맞춤 용량`,
          idx === 0 ? '2기압 초고압(찰진밥) + 무압(고슬밥) 듀얼' : '2.1기압 초고압 잡곡 쾌속 취사',
          '고내열 에코 스테인리스 · X월 코팅 내솥',
          '사일런트 스팀 배출 · 원터치 분리세척 커버',
          idx === 0 ? '찰진 잡곡밥부터 나물밥까지 취향별 완벽 취사' : '빠른 쾌속 취사와 간편한 패킹 위생 관리',
        ],
        recommendTarget:
          idx === 0
            ? '찰진 잡곡밥과 고슬한 백미를 모두 즐기시는 가정'
            : idx === 1
            ? '신혼부부 · 2~3인 가구 깔끔한 주방 인테리어 추천'
            : '검증된 내구성과 실속 가격을 원하시는 분',
      };
    },
  },
  {
    keywords: /청소기|로보락|로봇|제트|코드제로|다이슨|^(S8|QREVO|SV|A9)/i,
    categoryLabel: '프리미엄 청소기',
    boardTitle: '인기 로봇 · 무선청소기 핵심 스펙 비교',
    boardSubtitle: '흡입력·물걸레 온수세척부터 스테이션 자동 비움까지 관리 편의성을 바로 비교하세요',
    specRowLabels: [
      '최대 흡입력 · 모터',
      '물걸레 세척 · 열풍건조',
      '올인원 스테이션 기능',
      '장애물 회피 · 센서',
      '핵심 차별화 강점',
    ],
    buildFallbackModelSpecs: (q, idx) => {
      const brand = detectBrandName(q);
      return {
        brand,
        modelName: `${brand} 올인원 AI 클린 청소기`,
        summaryChips: '초강력 흡입, 고온 세척·열풍 건조 스테이션',
        specValues: [
          '초강력 하이퍼 흡입력 · 머리카락 엉킴 방지 브러시',
          '고온 스팀/온수 물걸레 자동 세척 & 열풍 건조',
          '자동 먼지비움 · 자동 급수 올인원 도크',
          '3D AI 사물 인식 · 문턱 등반 주행',
          idx === 0 ? '손댈 일 없는 풀오토 물걸레 살균·건조 완성형' : '구석 모서리 밀착 청소와 콤팩트 스테이션',
        ],
        recommendTarget:
          idx === 0
            ? '맞벌이·육아로 바닥 물걸레질까지 완전 자동화를 원하시는 분'
            : idx === 1
            ? '반려동물 털과 모서리 먼지 흡입력을 최우선으로 보시는 분'
            : '합리적 가격에 검증된 자동 먼지비움 모델을 찾는 분',
      };
    },
  },
  {
    keywords: /에어컨|휘센|무풍|냉방|^(AF|AR|FQ|SQ)/i,
    categoryLabel: '시스템 · 스탠드 에어컨',
    boardTitle: '인기 에어컨 냉방 · 절전 스펙 한눈에 비교',
    boardSubtitle: '평형별 냉방 면적부터 직바람 없는 쾌적 냉방, AI 절전·자동건조까지 비교하세요',
    specRowLabels: [
      '권장 냉방 면적 (2in1/단독)',
      '쾌적 바람 · 기류 제어',
      'AI 절전 · 에너지 효율',
      '내부 위생 · 자동 건조',
      '핵심 추천 포인트',
    ],
    buildFallbackModelSpecs: (q, idx) => {
      const brand = detectBrandName(q);
      return {
        brand,
        modelName: `${brand} AI 2in1 멀티 에어컨`,
        summaryChips: '쾌속 폭포 냉방, AI 절전 & 열교환기 자동건조',
        specValues: [
          '거실 스탠드(18~19평) + 안방 벽걸이(6평) 2in1',
          brand === 'SAMSUNG' ? '직바람 없는 와이드 무풍 쾌적 냉방' : '레이더 센서 맞춤 간접풍 · 아이스쿨파워',
          'AI 인버터 초절전 운전 (전기료 절감 모드)',
          'AI 열교환기 세척 · 송풍 자동 건조 살균',
          idx === 0 ? '한여름 쾌속 냉방과 열대야 무풍 수면케어' : '깔끔한 슬림 오브제 디자인과 자동 필터 위생관리',
        ],
        recommendTarget:
          idx === 0
            ? '직바람 추위 없이 하루 종일 쾌적한 거실을 원하시는 가족'
            : idx === 1
            ? '거실 인테리어와 조화되는 슬림 디자인과 위생 관리를 보시는 분'
            : '실속 예산으로 거실+안방 2in1 세트를 준비하시는 분',
      };
    },
  },
];

export interface AiCompareAutoFillResult {
  ok: boolean;
  usedGemini: boolean;
  updatedCompare: CompareBest3PopFields;
  cutoutLoadedCount: number;
  message: string;
}

export async function fetchCompareModelsSpecsWithAi(params: {
  compare: CompareBest3PopFields;
  targetCount: number;
}): Promise<AiCompareAutoFillResult> {
  const { compare, targetCount } = params;
  const activeModels = compare.models.slice(0, Math.max(2, Math.min(4, targetCount)));
  const queries = activeModels.map((m, i) =>
    (m.modelCode || m.modelName || `${m.brand} 모델${i + 1}`).trim()
  );

  const combinedText = `${compare.boardTitle} ${queries.join(' ')}`;
  const matchedBlueprint =
    APPLIANCE_COMPARE_BLUEPRINTS.find((bp) => bp.keywords.test(combinedText)) || null;

  let usedGemini = false;
  let nextTitle = compare.boardTitle;
  let nextSubtitle = compare.boardSubtitle;
  let nextRowLabels: [string, string, string, string, string] = [...compare.specRowLabels];
  const nextModels: CompareModelColumn[] = compare.models.map((m) => ({
    ...m,
    basePriceText: isValidHigherBasePrice(m.basePriceText, m.salePriceText)
      ? m.basePriceText
      : '',
  }));

  const apiKey = await ensureEffectiveGeminiApiKey();
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const modelListPrompt = activeModels
        .map(
          (m, i) =>
            `${i + 1}번 모델: 브랜드="${m.brand}", 모델명="${m.modelName}", 모델코드="${m.modelCode}"`
        )
        .join('\n');

      const prompt = `당신은 롯데하이마트 가전 매장의 수석 상품 비교 큐레이터입니다.
다음 ${activeModels.length}개 비교 대상 모델을 분석하여, 해당 품목에 딱 맞는 비교항목 5줄과 각 모델별 실제 핵심 스펙·추천 대상을 한국어 JSON으로만 작성하세요.
절대 금지 규칙: 인터넷 최저가·출고가·판매가·할인가 등 가격(원/만원) 숫자는 절대 검색하거나 스펙·칩·제목 어디에도 포함하지 마세요(매장 행사가만 별도 입력함).

${modelListPrompt}

반드시 아래 JSON 스키마만 출력하세요(설명 금지):
{
  "boardTitle": "품목 맞춤 비교표 메인 제목 (24자 이내, 예: 올인원 세탁건조기 BEST 3 한눈에 비교)",
  "boardSubtitle": "고객이 매대에서 바로 차이를 이해하는 한 줄 부제 (44자 이내)",
  "specRowLabels": ["비교항목1", "비교항목2", "비교항목3", "비교항목4", "비교항목5"],
  "models": [
    {
      "brand": "정확한 브랜드명",
      "modelName": "고객이 읽기 쉬운 대표 제품명 (18자 이내)",
      "modelCode": "모델코드 대문자",
      "summaryChips": "핵심장점1, 핵심장점2",
      "specValues": ["항목1 스펙(20자이내)", "항목2 스펙", "항목3 스펙", "항목4 스펙", "항목5 스펙"],
      "winnerRows": [0, 2],
      "recommendTarget": "이런 고객님께 딱! 한 줄 추천 대상 (28자 이내)",
      "recommendReason": "핵심 추천 이유 한 줄 (28자 이내)"
    }
  ]
}`;

      const searchModels = [...GEMINI_MODELS, 'gemini-2.5-flash'];
      for (const mName of searchModels) {
        try {
          const resp = await ai.models.generateContent({
            model: mName,
            contents: prompt,
            config: {
              ...buildGeminiFastConfig(mName, { maxOutputTokens: 1800 }),
              tools: [{ googleSearch: {} }],
            },
          });
          const parsed = extractJsonFromText<{
            boardTitle?: string;
            boardSubtitle?: string;
            specRowLabels?: string[];
            models?: Array<{
              brand?: string;
              modelName?: string;
              modelCode?: string;
              summaryChips?: string;
              specValues?: string[];
              winnerRows?: number[];
              recommendTarget?: string;
              recommendReason?: string;
            }>;
          }>(String((resp as any)?.text || ''));

          if (
            parsed &&
            Array.isArray(parsed.specRowLabels) &&
            parsed.specRowLabels.length >= 5 &&
            Array.isArray(parsed.models) &&
            parsed.models.length >= activeModels.length
          ) {
            usedGemini = true;
            if (parsed.boardTitle) nextTitle = parsed.boardTitle;
            if (parsed.boardSubtitle) nextSubtitle = parsed.boardSubtitle;
            nextRowLabels = parsed.specRowLabels.slice(0, 5) as [
              string,
              string,
              string,
              string,
              string,
            ];
            for (let i = 0; i < activeModels.length; i++) {
              const pm = parsed.models[i];
              if (!pm) continue;
              const sv = Array.isArray(pm.specValues) ? pm.specValues : [];
              nextModels[i] = {
                ...nextModels[i],
                brand: pm.brand || nextModels[i].brand,
                modelName: stripPriceTokensFromSpecText(pm.modelName) || nextModels[i].modelName,
                modelCode: pm.modelCode || nextModels[i].modelCode,
                summaryChips:
                  stripPriceTokensFromSpecText(pm.summaryChips) || nextModels[i].summaryChips,
                specValues: [
                  stripPriceTokensFromSpecText(sv[0]) || nextModels[i].specValues[0] || '',
                  stripPriceTokensFromSpecText(sv[1]) || nextModels[i].specValues[1] || '',
                  stripPriceTokensFromSpecText(sv[2]) || nextModels[i].specValues[2] || '',
                  stripPriceTokensFromSpecText(sv[3]) || nextModels[i].specValues[3] || '',
                  stripPriceTokensFromSpecText(sv[4]) || nextModels[i].specValues[4] || '',
                ],
                winnerRows: Array.isArray(pm.winnerRows)
                  ? pm.winnerRows.filter((n) => n >= 0 && n <= 4)
                  : nextModels[i].winnerRows,
                recommendTarget: pm.recommendTarget || nextModels[i].recommendTarget,
                recommendReason: pm.recommendReason || nextModels[i].recommendReason,
              };
            }
            break;
          }
        } catch {
          // try next model
        }
      }
    } catch {
      // fallback below
    }
  }

  if (!usedGemini && matchedBlueprint) {
    nextTitle = matchedBlueprint.boardTitle;
    nextSubtitle = matchedBlueprint.boardSubtitle;
    nextRowLabels = [...matchedBlueprint.specRowLabels];
    for (let i = 0; i < activeModels.length; i++) {
      const q = `${nextModels[i].brand} ${nextModels[i].modelName} ${nextModels[i].modelCode}`.trim();
      const fb = matchedBlueprint.buildFallbackModelSpecs(q, i);
      nextModels[i] = {
        ...nextModels[i],
        brand: nextModels[i].brand || fb.brand,
        modelName: nextModels[i].modelName || fb.modelName,
        summaryChips: fb.summaryChips,
        specValues: fb.specValues,
        winnerRows: i === 0 ? [0, 2] : i === 1 ? [1, 4] : [3],
        recommendTarget: fb.recommendTarget,
      };
    }
  }

  let cutoutLoadedCount = 0;
  await Promise.all(
    activeModels.map(async (_, idx) => {
      const m = nextModels[idx];
      const codeOrName = (m.modelCode || m.modelName || '').trim();
      if (!codeOrName || codeOrName.length < 3) return;
      try {
        const cutRes = await fetchModelCutoutWithAi(codeOrName);
        if (cutRes.ok && cutRes.cutoutDataUrl) {
          nextModels[idx] = {
            ...nextModels[idx],
            customImg: cutRes.cutoutDataUrl,
            brand: nextModels[idx].brand || cutRes.brandCat.split(' ')[0] || '프리미엄',
            modelName: nextModels[idx].modelName || cutRes.productName || codeOrName,
          };
          cutoutLoadedCount++;
        }
      } catch {
        // ignore single cutout failure
      }
    })
  );

  return {
    ok: true,
    usedGemini,
    cutoutLoadedCount,
    updatedCompare: {
      ...compare,
      boardTitle: nextTitle,
      boardSubtitle: nextSubtitle,
      specRowLabels: nextRowLabels,
      models: nextModels,
    },
    message: usedGemini
      ? `AI가 품목 맞춤 비교항목 5줄과 모델별 스펙${cutoutLoadedCount > 0 ? ` · 실사 누끼 ${cutoutLoadedCount}건` : ''}을 자동 완성했습니다!`
      : `품목 맞춤 비교항목 5줄과 스펙${cutoutLoadedCount > 0 ? ` · 실사 누끼 ${cutoutLoadedCount}건` : ''}을 자동 채웠습니다!`,
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   3. 4단계 상단 [✨ AI 맞춤 문구 자동 완성] 카피라이팅 엔진 (전 POP·전 칸 100% 커버)
   ═══════════════════════════════════════════════════════════════════════════ */
interface GeneratedPopCopyBundle {
  kicker?: string;
  stockBadge?: string;
  headline?: string;
  subhead?: string;
  priceLabel?: string;
  tileKeyword?: string;
  footerNote?: string;
  specChips?: string;
}

export async function generateAiCopyForActivePop(
  spec: StorePopSpec
): Promise<{ nextSpec: StorePopSpec; usedGemini: boolean; summary: string }> {
  const cat: PopPrimaryCategory = resolvePrimaryCategoryForSpec(spec);
  if (cat === 'explain') {
    const res = await composeExplainPopWithAi({
      spec,
      promptText: spec.solution.aiPrompt || '',
      autoAdjustOrientation: false,
      autoSyncColor: false,
    });
    return {
      nextSpec: {
        ...res.nextSpec,
        solutionVariant: spec.solutionVariant || res.nextSpec.solutionVariant,
      },
      usedGemini: res.usedGemini,
      summary: res.summary,
    };
  }
  const branch = spec.store.branchName || '경기광주점';
  const apiKey = await ensureEffectiveGeminiApiKey();

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const contextInfo =
        cat === 'compare'
          ? `비교표 모델: ${spec.compare.models
              .slice(0, 3)
              .map((m) => `${m.brand} ${m.modelName}(${m.salePriceText})`)
              .join(', ')}`
          : cat === 'cutting'
          ? `커팅 POP 품목: ${spec.cutting.badges[0]?.categoryLabel || '인기가전'}, 문구: ${spec.cutting.badges[0]?.mainTitle || '판매 1위'}`
          : cat === 'mixed_set'
          ? `일반+구독 혼합구매 세트(한 무대 통합 패키지): ${spec.mixedSet.items
              .map((it) => `${it.purchaseType === 'sub' ? (it.isZeroAddon ? '[+0원결합]' : `[${it.subPeriod}M구독]`) : '[일반구매]'} ${it.cat} ${it.model}`)
              .join(' + ')}, 일반행사최종가: ${spec.mixedSet.generalFinalTotalMan}만원, 구독원월금액: ${spec.mixedSet.subBaseMonthlyWon}원, 구독월체감가: ${spec.mixedSet.subFinalMonthlyWon}원, 최종통합실구매총액: ${Math.round((spec.mixedSet.combinedFinalTotalWon || 0) / 10000)}만원`
          : cat === 'hybrid_combo'
          ? `일반+구독 동시 연출(${spec.hybrid.mode}): ${spec.hybrid.items
              .map((it) => `${it.purchaseType === 'sub' ? '[구독]' : '[일반]'} ${it.cat} ${it.model}`)
              .join(' + ')}, 일반가: ${spec.hybrid.generalFinalTotalMan}만원, 구독월체감가: ${spec.hybrid.subFinalMonthlyWon}원`
          : cat === 'general_set' || cat === 'sub_set'
          ? `세트 구성(${cat === 'sub_set' ? `${spec.pkg.subMonths} 구독` : '일시불 세트'}): ${spec.pkg.items
              .map((it) => `${it.cat} ${it.model}`)
              .join(' + ')}, 최종가: ${spec.pkg.finalTotal}`
          : spec.tpl === 'dock_hand'
          ? `품목/모델: ${spec.dockHand.brandCat || spec.single.brandCat} (${spec.dockHand.modelCode || spec.single.modelCode}), 행사가: ${spec.dockHand.salePrice || spec.single.finalPrice}, 구독가: ${spec.dockHand.subMonthlyText}`
          : `품목/모델: ${spec.single.brandCat || spec.display.brandCat} (${spec.single.modelCode || spec.display.modelCode}), 스펙: ${spec.single.specs || spec.display.specs}, 최종가: ${spec.single.finalPrice || spec.display.displayPrice}`;

      const prompt = `당신은 롯데하이마트 ${branch}의 백화점급 세일즈 POP 카피라이터입니다.
현재 POP 유형: "${cat}" (템플릿: "${spec.tpl}")
입력된 상품·가격 정보: ${contextInfo}

주의사항:
- "청구할인", "특당", "A동/B동" 같은 내부/금지 표현 절대 사용 금지
- 일반 판매("general_single", "general_set")일 때는 구독 문구를 섞지 말고, 구독 판매("sub_single", "sub_set")일 때는 36·60개월 구독·무상케어 장점에 집중할 것
- 고객이 3m 밖에서 보자마자 끌리고 이해되는 간결하고 임팩트 있는 한국어 카피 작성
아래 JSON 스키마만 출력하세요:
{
  "kicker": "상단 짧은 배지 문구 (16자 이내)",
  "stockBadge": "한정수량/특별배정 짧은 배지 (12자 이내)",
  "headline": "메인 대제목 (20자 이내)",
  "subhead": "보조 리드/핵심 장점 한 줄 (34자 이내)",
  "priceLabel": "가격 상단 라벨 (12자 이내, 예: 최대 혜택 행사가 / 월 체감 구독료)",
  "tileKeyword": "손글씨 타일용 4글자 키워드 (예: 단독특가, 긴급할인, 구독특가)",
  "specChips": "핵심 장점 키워드 3개 쉼표 구분 (예: 고효율 1등급, AI 맞춤케어, 정품 무상보증)",
  "footerNote": "하단 안내 멘트 (38자 이내)"
}`;

      const models = [...GEMINI_MODELS, 'gemini-2.5-flash'];
      for (const mName of models) {
        try {
          const resp = await ai.models.generateContent({
            model: mName,
            contents: prompt,
            config: buildGeminiFastConfig(mName, { maxOutputTokens: 650 }),
          });
          const parsed = extractJsonFromText<GeneratedPopCopyBundle>(
            String((resp as any)?.text || '')
          );

          if (parsed && parsed.headline) {
            const next = applyGeneratedCopyPatch(spec, cat, parsed);
            return {
              nextSpec: next,
              usedGemini: true,
              summary: 'AI가 현재 POP의 모든 문구 칸을 상품·유형에 딱 맞게 채웠습니다! 불필요한 칸은 지우시면 사라집니다.',
            };
          }
        } catch {
          // try next model
        }
      }
    } catch {
      // fallback below
    }
  }

  const productTitle =
    (cat === 'mixed_set'
      ? spec.mixedSet.items.map((i) => i.cat).filter(Boolean).slice(0, 3).join(' + ')
      : cat === 'hybrid_combo'
      ? spec.hybrid.items.map((i) => i.cat).filter(Boolean).slice(0, 2).join(' + ')
      : cat === 'general_set' || cat === 'sub_set'
      ? spec.pkg.items.map((i) => i.cat).filter(Boolean).slice(0, 2).join(' + ')
      : spec.tpl === 'dock_hand'
      ? spec.dockHand.brandCat || spec.single.brandCat
      : spec.single.brandCat || spec.display.brandCat) || '인기 주력 가전';

  const fallbackPatch: GeneratedPopCopyBundle =
    cat === 'sub_single'
      ? {
          kicker: `${branch} ${spec.salesCalc.subPeriod}개월 가전구독`,
          stockBadge: '무상 A/S · 정기케어 포함',
          headline: `${productTitle} 부담 없는 월 구독!`,
          subhead: `초기 목돈 부담 없이 ${spec.salesCalc.subPeriod}개월 무상케어까지 한 번에 누리세요`,
          priceLabel: '월 체감 구독료',
          tileKeyword: '구독특가',
          specChips: `${spec.salesCalc.subPeriod}개월 약정, 무상 A/S 연장, 전문 케어 포함`,
          footerNote: '제휴카드 전월 실적 및 구독 약정 조건 충족 기준 안내',
        }
      : cat === 'mixed_set'
      ? {
          kicker: `${branch} 혼수 · 입주 스마트 혼합구매 세트`,
          stockBadge: '일시불 특가 + 무상케어 구독 결합',
          headline: `${productTitle} 스마트 혼합 세트!`,
          subhead: '목돈 가전은 일시불 최대 혜택으로, 케어 가전은 60개월 무상구독으로 한 번에 묶었습니다',
          priceLabel: '일반구매 행사 최종가',
          tileKeyword: '혼합세트',
          specChips: '다품목 일시불 우대, 36·60개월 무상케어, 제휴카드 추가혜택',
          footerNote: '제휴카드 전월 실적 조건 충족 및 동시 구매·구독 기준 매장 상담 안내',
        }
      : cat === 'hybrid_combo'
      ? {
          kicker:
            spec.hybrid.mode === 'single_vs_sub'
              ? `${branch} 일반구매 vs 가전구독 한눈 비교`
              : `${branch} 일반구매 + 가전구독 스마트 결합`,
          stockBadge: '유리한 구매방식 맞춤 설계',
          headline:
            spec.hybrid.mode === 'single_vs_sub'
              ? `${productTitle} 일반 vs 구독 한눈에 비교!`
              : `${productTitle} 일반특가 + 월 구독 동시 결합`,
          subhead: '일시불 최대 할인과 초기 부담 없는 무상케어 구독을 한 번에 비교·설계하세요',
          priceLabel: '최대 혜택 구매가',
          tileKeyword: '맞춤설계',
          specChips: '일시불 최대할인, 36·60개월 구독, 무상 A/S 케어',
          footerNote: '제휴카드 전월 실적 및 구매·구독 조건 충족 기준 매장 상담 안내',
        }
      : cat === 'sub_set'
      ? {
          kicker: `${branch} 다품목 구독 스페셜`,
          stockBadge: '36·60개월 맞춤 설계',
          headline: `${productTitle} 구독 다 해도 매월 이 금액!`,
          subhead: '무상 A/S 연장 · 정기 케어 · 제휴 혜택 올인원 패키지',
          priceLabel: '월 통합 체감 구독료',
          tileKeyword: '구독세트',
          specChips: '초기 목돈 ZERO, 품목별 맞춤 약정, 무상케어 포함',
          footerNote: '다품목 동시 구독 및 매장 맞춤 설계 기준 안내',
        }
      : cat === 'general_set'
      ? {
          kicker: `${branch} 혼수 · 입주 특별배정`,
          stockBadge: '다품목 동시구매 우대',
          headline: `${productTitle} 세트로 맞추면 혜택이 커집니다`,
          subhead: '다품목 동시구매 특별 할인과 캐시백을 한 번에 챙기세요',
          priceLabel: '세트 최종 혜택 행사가',
          tileKeyword: '세트특가',
          specChips: '혼수·입주 추천, 지정일 안심배송, 다품목 추가우대',
          footerNote: '다품목 동시 구매 및 매장 상담 기준 혜택 안내',
        }
      : cat === 'compare'
      ? {
          kicker: `LOTTE HIMART ${branch} · BEST CURATION`,
          stockBadge: '우리 매장 실제 판매 BEST 비교',
          headline: spec.compare.models[0]?.modelName
            ? '우리 매장 최다 판매 인기 모델 한눈 비교'
            : spec.compare.boardTitle || '인기 주력 라인업 핵심 스펙 한눈 비교',
          subhead: '용량·핵심 기술·체감 혜택가를 매대에서 3초 만에 비교해 보세요',
          priceLabel: '최종 혜택가',
          tileKeyword: '인기비교',
          footerNote: '※ 진열 실물 상단의 1·2·3위 태그로 위치를 바로 확인하실 수 있습니다.',
        }
      : cat === 'cutting'
      ? {
          kicker: `${branch} 공식 추천`,
          headline: '판매 1위',
          subhead: '후회 없는 매장 최다 선택!',
          tileKeyword: '판매1위',
          footerNote: '',
        }
      : {
          kicker: `${branch} 매니저 추천 특가`,
          stockBadge: '특별배정 한정수량',
          headline: `${productTitle} 특별 기획전`,
          subhead: '오직 우리 매장에서만 만나는 집중 할인 혜택을 확인하세요',
          priceLabel: spec.tpl === 'display' ? '전시정품 최종 행사가' : '최대 혜택 행사가',
          tileKeyword: '단독특가',
          specChips: '정품 무상 A/S 보증, 스마트 고효율 설계, 희망일 안심배송',
          footerNote: '매장 한정 수량 소진 시 조기 마감될 수 있습니다',
        };

  return {
    nextSpec: applyGeneratedCopyPatch(spec, cat, fallbackPatch),
    usedGemini: false,
    summary: '모든 문구 칸에 상품·유형 맞춤 카피를 채웠습니다! 필요 없는 칸은 지우시면 바로 숨겨집니다.',
  };
}

function applyGeneratedCopyPatch(
  spec: StorePopSpec,
  cat: PopPrimaryCategory,
  patch: GeneratedPopCopyBundle
): StorePopSpec {
  const branch = spec.store.branchName || '경기광주점';

  if (cat === 'mixed_set') {
    return {
      ...spec,
      mixedSet: {
        ...spec.mixedSet,
        kicker: patch.kicker || spec.mixedSet.kicker,
        title: patch.headline || spec.mixedSet.title,
        subLead: patch.subhead || spec.mixedSet.subLead,
        generalPriceLabel: patch.priceLabel || spec.mixedSet.generalPriceLabel || '일반구매 행사 최종가',
        subPriceLabel: spec.mixedSet.subPriceLabel || '구독 결합 월 체감가',
        synergyBannerText: patch.specChips
          ? patch.specChips.split(',').map((t) => t.trim()).filter(Boolean).join(' · ')
          : spec.mixedSet.synergyBannerText,
        condNote: patch.footerNote ?? spec.mixedSet.condNote,
      },
    };
  }

  if (cat === 'hybrid_combo') {
    return {
      ...spec,
      hybrid: {
        ...spec.hybrid,
        kicker: patch.kicker || spec.hybrid.kicker,
        headline: patch.headline || spec.hybrid.headline,
        subLead: patch.subhead || spec.hybrid.subLead,
        generalPriceLabel: patch.priceLabel || spec.hybrid.generalPriceLabel || '최대 혜택 구매가',
        subPriceLabel: spec.hybrid.subPriceLabel || '월 체감 구독료',
        condNote: patch.footerNote ?? spec.hybrid.condNote,
      },
    };
  }

  if (cat === 'compare') {
    return {
      ...spec,
      compare: {
        ...spec.compare,
        categoryTag: patch.kicker || spec.compare.categoryTag || `LOTTE HIMART ${branch} · CURATION`,
        vsHighlightLabel: patch.stockBadge || spec.compare.vsHighlightLabel || `${branch} 최다 판매 핵심 비교`,
        boardTitle: patch.headline || spec.compare.boardTitle,
        boardSubtitle: patch.subhead || spec.compare.boardSubtitle,
        bottomNotice: patch.footerNote ?? spec.compare.bottomNotice,
      },
    };
  }

  if (cat === 'cutting') {
    const baseCatLabel =
      spec.cutting.badges[0]?.categoryLabel ||
      spec.single.brandCat ||
      '인기 주력가전';
    const curBadges = [...spec.cutting.badges] as typeof spec.cutting.badges;
    const preset6 = [
      { rankNum: 1 as const, categoryLabel: baseCatLabel, mainTitle: patch.headline || '판매 1위', subCopy: patch.subhead || '후회 없는 최다 선택!' },
      { rankNum: 2 as const, categoryLabel: baseCatLabel, mainTitle: '판매 2위', subCopy: '만족도 검증 베스트셀러' },
      { rankNum: 3 as const, categoryLabel: baseCatLabel, mainTitle: '판매 3위', subCopy: '가성비 · 실속 강력 추천' },
      { rankNum: 0 as const, categoryLabel: `${branch} 공식 보증`, mainTitle: '점장추천!', subCopy: '매니저 엄선 1등 모델' },
      { rankNum: 0 as const, categoryLabel: '오늘만 집중 혜택', mainTitle: '단독특가!', subCopy: '최대 할인 혜택 적용 모델' },
      { rankNum: 0 as const, categoryLabel: '전기료 부담 절감', mainTitle: '초고효율!', subCopy: '365일 안심 절전 설계' },
    ];
    for (let i = 0; i < 6; i++) {
      curBadges[i] = {
        ...curBadges[i],
        rankNum: curBadges[i].rankNum ?? preset6[i].rankNum,
        topKicker: patch.kicker || `${branch} BEST`,
        categoryLabel: curBadges[i].categoryLabel || preset6[i].categoryLabel,
        mainTitle: i === 0 ? patch.headline || preset6[0].mainTitle : curBadges[i].mainTitle || preset6[i].mainTitle,
        subCopy: i === 0 ? patch.subhead || preset6[0].subCopy : curBadges[i].subCopy || preset6[i].subCopy,
      };
    }
    return {
      ...spec,
      cutting: {
        ...spec.cutting,
        badges: curBadges,
      },
    };
  }

  if (cat === 'explain') {
    return {
      ...spec,
      solution: {
        ...spec.solution,
        topKicker: patch.kicker || spec.solution.topKicker || `LOTTE HIMART ${branch} · GUIDE`,
        liveStatusBadge: spec.solution.liveStatusBadge || 'LIVE ON · 지금 바로 직접 체험 가능',
        painQuestion: spec.solution.painQuestion || '가전 구매·설치 전 가장 궁금하셨던 핵심 포인트!',
        mainHeadline: patch.headline || spec.solution.mainHeadline,
        subLead: patch.subhead || spec.solution.subLead,
        faq1Q: spec.solution.faq1Q || '우리 집 설치 공간에 딱 맞게 들어갈까요?',
        faq1A: spec.solution.faq1A || '구매 전 전문 기사 사전 무료 방문 실측으로 배관·문폭·타일벽까지 정확히 점검해 드립니다.',
        faq2Q: spec.solution.faq2Q || '일시불 구매와 36·60개월 구독 중 무엇이 유리한가요?',
        faq2A: spec.solution.faq2A || '제휴카드 실적과 무상 A/S·정기 케어 혜택을 비교해 고객님께 더 유리한 쪽으로 투명하게 설계합니다.',
        faq3Q: spec.solution.faq3Q || '쓰던 가전 수거와 희망일 배송도 한 번에 되나요?',
        faq3A: spec.solution.faq3A || '이사·입주 지정일 맞춤 배송은 물론, 기존 폐가전 무상 방문 수거까지 원스톱으로 지원합니다.',
        actionCallout: patch.footerNote || spec.solution.actionCallout || '지금 바로 옆 전문 매니저에게 편하게 문의해 주세요!',
      },
    };
  }

  if (cat === 'general_set' || cat === 'sub_set') {
    const isSub = cat === 'sub_set';
    return {
      ...spec,
      pkg: {
        ...spec.pkg,
        subKicker: patch.kicker || spec.pkg.subKicker,
        title: patch.headline || spec.pkg.title,
        priceLabel: patch.priceLabel || (isSub ? '월 통합 체감 구독료' : '세트 최종 혜택 행사가'),
        condNote: patch.footerNote || spec.pkg.condNote,
        ...(spec.packageVariant === 'D'
          ? {
              zeroAddonEnabled: true,
              zeroAddonCat: spec.pkg.zeroAddonCat || '인기 소형가전 동시 결합',
              zeroAddonModel: spec.pkg.zeroAddonModel || '주방·생활 인기 소형가전',
              zeroAddonOrigFee: spec.pkg.zeroAddonOrigFee || (isSub ? '결합 체감 월 0원 설계' : '동시구매 특별 우대'),
            }
          : {}),
      },
    };
  }

  const isSubSingle = cat === 'sub_single';
  return {
    ...spec,
    single: {
      ...spec.single,
      kicker: patch.kicker || spec.single.kicker,
      stockBadge: patch.stockBadge || spec.single.stockBadge || (isSubSingle ? '구독 특별배정' : '특별배정 한정수량'),
      headline: patch.headline || spec.single.headline,
      lead: patch.subhead || spec.single.lead,
      specs: spec.single.specs || patch.specChips || '',
      priceLabel: patch.priceLabel || (isSubSingle ? '월 체감 구독료' : '최대 혜택 행사가'),
      benefit: spec.single.benefit || patch.footerNote || '',
    },
    display: {
      ...spec.display,
      badgeText: patch.kicker || spec.display.badgeText || '매장보증 전시정품',
      conditionGrade: patch.stockBadge || spec.display.conditionGrade || '전문 매니저 검수보증',
      headline: patch.headline || spec.display.headline,
      specs: spec.display.specs || patch.specChips || '',
      trustPills:
        spec.display.trustPills ||
        '정품 무상 A/S 동일 보증, 전문 매니저 작동 검수 완료, 외관 컨디션 점검 완료',
      priceLabel: patch.priceLabel || '전시정품 최종 행사가',
      benefit: spec.display.benefit || patch.footerNote || '',
    },
    dockHand: {
      ...spec.dockHand,
      topTargetKicker: patch.kicker || spec.dockHand.topTargetKicker,
      tileKeyword:
        patch.tileKeyword ||
        spec.dockHand.tileKeyword ||
        (isSubSingle ? '구독특가' : '단독특가'),
      twoLineSubHeadline: patch.subhead || spec.dockHand.twoLineSubHeadline,
      featureOneLine: patch.headline || spec.dockHand.featureOneLine,
      specPills: spec.dockHand.specPills || patch.specChips || '',
      priceTopBadge: isSubSingle
        ? `${spec.salesCalc.subPeriod}개월 무상케어 구독`
        : '일시불 · 카드 · 결합 최대혜택',
      priceLabel: patch.priceLabel || (isSubSingle ? '월 체감 구독료' : '최대 혜택 구매 체감가'),
      cardBenefitNote: spec.dockHand.cardBenefitNote || patch.footerNote || '',
      handStampBadge: `롯데하이마트 ${branch} 단독 보증`,
      ...(isSubSingle
        ? {
            subPeriodNote:
              spec.dockHand.subPeriodNote ||
              `${spec.salesCalc.subPeriod}개월 가전구독 · 무상 A/S 케어 포함`,
          }
        : {}),
    },
  };
}
