import { GoogleGenAI } from '@google/genai';
import {
  buildGeminiFastConfig,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
} from '../utils/aiImageParser';
import { saveCustomPopTemplate } from './storePopCustomTemplateEngine';
import { PopPrimaryCategory } from './storePopIspConfig';
import {
  ensureReadableTextOnBg,
  getContrastRatio,
  getPopFontMetaById,
  mixHexColors,
  normalizeHex6,
  POP_FONT_CATALOG,
  PopFontFamilyId,
} from './storePopPaletteAndTypo';
import {
  CustomCuttingDieCutMeta,
  CustomCuttingExtrudeStyle,
  CustomCuttingKineticStyle,
  CustomCuttingMicroOrnament,
  CustomCuttingRibbonStyle,
  CustomCuttingTypoRecipe,
  CustomExplainCanvasMeta,
  CustomExplainCanvasZone,
  CustomExplainCardStyle,
  CustomFieldRole,
  CustomPopFieldZone,
  CustomPopRenderKind,
  CustomPopTemplateDef,
  StorePopMasterKind,
} from './storePopStudioConfig';

export type CuttingAiSubMode = 'auto' | 'typo_only' | 'artwork_emblem';

/* ═══════════════════════════════════════════════════════════════════════════
   [Google AI Ultra 월 $40 크레딧 보호 · Nano Banana 공식 저단가 우선 체인]
   - 1순위: gemini-nano-banana-3 ($0.0336/1K, $0.0504/2K · 네이티브 투명 RGBA PNG 지원)
   - 2순위: gemini-nano-banana-2.1 ($0.0336/1K, $0.0504/2K)
   - 3순위: gemini-3.1-flash-lite-image ($0.0336/1K)
   - 4순위: gemini-3.1-flash-image-preview / gemini-3.1-flash-image
   - 5순위: gemini-2.5-flash-image ($0.039/1K 호환 백업)
   ═══════════════════════════════════════════════════════════════════════════ */
export const NANO_BANANA_IMAGE_MODELS = [
  'gemini-nano-banana-3',
  'gemini-nano-banana-2.1',
  'gemini-3.1-flash-lite-image',
  'gemini-3.1-flash-image-preview',
  'gemini-3.1-flash-image',
  'gemini-2.5-flash-image',
] as const;

export type NanoBananaResolution = '1K' | '2K';

export interface AiDesignCreatorPresetChip {
  id: string;
  renderKind: CustomPopRenderKind;
  label: string;
  badge: string;
  titleSuggestion: string;
  prompt: string;
  cuttingSubMode?: 'typo_only' | 'artwork_emblem';
  isDieCutCanvas?: boolean;
  cardStyle?: CustomExplainCardStyle;
}

export const AI_DESIGN_CREATOR_PRESETS: readonly AiDesignCreatorPresetChip[] = [
  // 1. 일반 · 구독(단품/세트) 메인 POP 새 시안 프리셋 (4종)
  {
    id: 'main_luxury_marble_arch',
    renderKind: 'main_poster',
    label: '블랙 대리석 아치 & 골드 핀조명 쇼룸',
    badge: '명품관 VIP',
    titleSuggestion: '블랙마블 골드아치 쇼룸',
    prompt:
      '신세계·롯데백화점 하이엔드 가전 플래그십 쇼룸 포스터 배경. 깊이 있는 차콜 블랙 대리석 아치 프레임과 은은한 샴페인 골드 더블 핀조명, 중앙에는 제품 실사가 올라갈 고급 원형 대리석 포디움 단상, 하단에는 선명한 다크 벨벳&골드 테두리 가격 티켓 박스가 정돈된 구도.',
  },
  {
    id: 'main_glacier_crystal',
    renderKind: 'main_poster',
    label: '시원한 빙하 크리스탈 & 아이스 블루 무대',
    badge: '쿨링·계절특가',
    titleSuggestion: '아이스 크리스탈 쇼윈도',
    prompt:
      '투명한 빙하 얼음 결정과 청량한 아쿠아 스카이 블루 빛이 감도는 프리미엄 가전 쇼카드 배경. 상단은 깔끔한 화이트-아이스블루 헤더 영역, 중앙은 유리 얼음 단상 무대, 하단은 코발트 네이비 프라이스 데크가 분리된 상쾌한 스튜디오 구도.',
  },
  {
    id: 'main_wedding_silk_ribbon',
    renderKind: 'main_poster',
    label: '웨딩·입주 로즈골드 실크 리본 & 화이트 갤러리',
    badge: '혼수·구독인기',
    titleSuggestion: '웨딩 실크리본 갤러리',
    prompt:
      '따뜻한 갤러리 크림 화이트 벽면에 우아한 로즈골드 실크 리본 곡선이 외곽 모서리를 감싸고, 중앙에 밝은 화이트 원형 스튜디오 단상이 놓인 혼수·입주 프리미엄 가전 포스터 배경. 하단에는 깨끗한 버건디 레드 포인트 티켓 프레임 배치.',
  },
  {
    id: 'main_neo_brutal_sale',
    renderKind: 'main_poster',
    label: '네오 브루탈 형광 옐로우 테이프 & 메탈 스튜디오',
    badge: '파격 도어버스터',
    titleSuggestion: '브루탈 스트리트 특가보드',
    prompt:
      '트렌디한 팝업스토어 감성의 네오 브루탈리즘 특가 포스터 배경. 밝은 쿨그레이 메탈 질감 바탕에 강렬한 블랙 기하학 프레임과 비비드 옐로우·크림슨 레드 대각선 그래픽 액센트, 중앙 와이드 제품 스포트라이트 무대와 하단 고대비 가격 스탬프 데크.',
  },

  // 2. 커팅 POP 투명 다이컷 + 자동 칼선 시안 프리셋 (순수 글자 타이포 + 입체 오브제 6종)
  {
    id: 'cut_pure_kinetic_typo',
    renderKind: 'cutting_diecut',
    cuttingSubMode: 'typo_only',
    label: '뒷배경 ZERO! 3D 입체 키네틱 순수 글자 컷팅',
    badge: '순수글자·$0',
    titleSuggestion: '3D 키네틱 빅타이포 컷팅',
    prompt:
      '뒷배경 도형이나 방패가 전혀 없이 오직 굵고 강렬한 한글 입체 글자 모양 자체를 따라 화이트 칼선과 크림슨 레드·딥네이비 3D 블록 그림자가 살아 움직이는 순수 타이포그래피 컷팅 스타일.',
  },
  {
    id: 'cut_pure_arch_balloon_typo',
    renderKind: 'cutting_diecut',
    cuttingSubMode: 'typo_only',
    label: '뒷배경 없는 둥근 아치 벌룬 팝아트 레터링 컷팅',
    badge: '순수글자·아치',
    titleSuggestion: '벌룬 아치 레터링 컷팅',
    prompt:
      '바탕 판 없이 통통하고 귀여운 벌룬 서체가 부드러운 아치 곡선을 타고 휘어지며, 비비드 옐로우·코발트 블루 2중 레트로 입체 외곽선이 글자 윤곽만 감싸는 순수 레터링 컷팅.',
  },
  {
    id: 'cut_flame_gold_crown',
    renderKind: 'cutting_diecut',
    cuttingSubMode: 'artwork_emblem',
    label: '불꽃 타오르는 황금 챔피언 왕관 방패',
    badge: '입체엠블럼',
    titleSuggestion: '플레임 골드크라운 방패',
    prompt:
      '상단에 화려한 입체 황금 왕관이 얹혀 있고 좌우에 역동적인 불꽃 날개와 황금 월계수가 뻗어 나오는 밝고 선명한 팝아트 챔피언 방패 엠블럼 스티커 프레임. 중앙 얼굴 면은 한글이 또렷이 읽히는 깔끔한 로얄 네이비 판으로 비워둘 것.',
  },
  {
    id: 'cut_retro_arcade_neon',
    renderKind: 'cutting_diecut',
    label: '레트로 오락실 네온 번개 & 스타버스트',
    badge: '파격 시선강탈',
    titleSuggestion: '아케이드 네온 썬더버스트',
    prompt:
      '사방으로 번개 날개와 별 스파이크가 뻗어 나가는 레트로 아케이드 네온 팝아트 폭발 배지 프레임. 시안 블루와 마젠타 핑크 3D 외곽 테두리 안쪽에 한글 빅타이포가 또렷이 들어갈 딥 퍼플-블랙 중앙 코어 보드가 확보된 입체 다이컷 스티커.',
  },
  {
    id: 'cut_royal_velvet_medal',
    renderKind: 'cutting_diecut',
    label: '로얄 골드 윙 & 크림슨 벨벳 VIP 인장',
    badge: '기품·점장추천',
    titleSuggestion: '로얄 골드윙 벨벳인장',
    prompt:
      '양옆으로 정교한 입체 황금 독수리 날개가 펼쳐지고 하단에 골드 태슬 리본이 감긴 크림슨 레드 벨벳 로제트 메달 엠블럼 프레임. 정중앙은 깔끔하고 품격 있는 딥 버건디 원형/타원 인장 면으로 비워 한글 타이포 가독성을 극대화할 것.',
  },
  {
    id: 'cut_3d_cloud_megaphone',
    renderKind: 'cutting_diecut',
    label: '3D 입체 구름 말풍선 & 확성기 팝아트',
    badge: '강점 한방어필',
    titleSuggestion: '입체 구름 확성기 콜아웃',
    prompt:
      '좌측에 귀여운 3D 입체 레드-골드 확성기가 달리고 본체는 통통한 순백색 3D 뭉게구름 말풍선에 옐로우·블랙 코믹 팝아트 외곽선과 반짝이는 별 장식이 붙은 다이컷 스티커 프레임. 구름 말풍선 한가운데는 넓고 깨끗한 순백색 면으로 비워둘 것.',
  },

  // 3. 설명형 POP 완전 자유 캔버스 스타일 창조 프리셋 (4종)
  {
    id: 'exp_home_cutaway_infographic',
    renderKind: 'explain_canvas',
    label: '거실·주방 입체 단면도 인포그래픽 자유 보드',
    badge: '공간·설치원리',
    titleSuggestion: '홈 인테리어 단면도 보드',
    prompt:
      '따뜻하고 세련된 현대 아파트 거실과 주방 빌트인 공간이 아이소메트릭 건축 일러스트로 은은하게 펼쳐진 에디토리얼 인포그래픽 배경 보드. 상단과 중앙·하단에 설명 카드들이 자연스럽게 얹힐 수 있도록 여백과 밝은 톤 조명이 조화롭게 설계된 디자인.',
    isDieCutCanvas: false,
    cardStyle: 'glass_light',
  },
  {
    id: 'exp_magazine_scrap_collage',
    renderKind: 'explain_canvas',
    label: '찢어진 종이 & 마스킹테이프 잡지 콜라주 보드',
    badge: '자유분방 매거진',
    titleSuggestion: '매거진 스크랩 콜라주',
    prompt:
      '감각적인 패션·라이프스타일 매거진 스크랩북 콜라주 포스터 배경. 크라프트지와 도트 그리드 종이 질감, 찢어진 종이 레이어, 코발트 블루와 옐로우 마스킹 테이프 장식, 하프톤 그래픽 포인트가 어우러진 자유분방하고 힙한 아트보드.',
    isDieCutCanvas: false,
    cardStyle: 'sticker_white',
  },
  {
    id: 'exp_cyber_holo_blueprint',
    renderKind: 'explain_canvas',
    label: '홀로그램 테크 설계도 & 다크 글래스 보드',
    badge: 'AI 신기술 설명',
    titleSuggestion: '홀로그램 테크 블루프린트',
    prompt:
      '깊이 있는 미드나잇 네이비 바탕 위에 정밀한 시안 블루 엔지니어링 원형 궤도선과 빛나는 마이크로 회로 그리드, 은은한 볼류메트릭 라이트가 깔린 미래형 가전 핵심기술 브리핑 아트보드.',
    isDieCutCanvas: false,
    cardStyle: 'glass_dark',
  },
  {
    id: 'exp_diecut_popup_shield',
    renderKind: 'explain_canvas',
    label: '네모 틀 탈피! 구름·번개 날개 팝업 다이컷 보드',
    badge: '✂ 외곽칼선 보드',
    titleSuggestion: '팝업 윙 구름 다이컷 보드',
    prompt:
      '사각 포스터 틀을 완전히 벗어난 거대한 입체 팝업북 실루엣 보드. 상단에는 골드 스타 크라운 아치, 좌우 옆면에는 팝아트 번개와 구름 날개가 튀어나오고 안쪽은 밝은 아이보리 화이트 보드 면이 넓게 확보된 비정형 다이컷 안내판 프레임.',
    isDieCutCanvas: true,
    cardStyle: 'sticker_white',
  },
  {
    id: 'exp_swiss_pure_typo_poster',
    renderKind: 'explain_canvas',
    label: '틀 제약 없는 스위스 에디토리얼 종이 질감 오픈 보드',
    badge: '글자·자유포스터',
    titleSuggestion: '스위스 오픈 타이포 보드',
    prompt:
      '박스 칸막이가 전혀 없는 고급 코튼 판화지 질감의 미니멀 에디토리얼 포스터 대지. 모서리에 절제된 기하학 컬러 포인트만 들어가 글자 전용 빅타이포나 자유 이미지가 시원하게 돋보이는 오픈 캔버스.',
    isDieCutCanvas: false,
    cardStyle: 'pure_transparent',
  },
];

export function resolveCreatorRenderKindForCategory(
  cat: PopPrimaryCategory
): CustomPopRenderKind {
  if (cat === 'cutting') return 'cutting_diecut';
  if (cat === 'explain') return 'explain_canvas';
  return 'main_poster';
}

export function resolveMasterTplForCreator(
  renderKind: CustomPopRenderKind,
  cat: PopPrimaryCategory
): StorePopMasterKind {
  if (renderKind === 'cutting_diecut') return 'edge_cutting';
  if (renderKind === 'explain_canvas') return 'solution_exp';
  if (cat === 'general_set' || cat === 'sub_set') return 'package';
  return 'everyday';
}

/**
 * 커팅 POP 시안 창조 시 사용자의 의도가
 * ① 뒷배경 없는 순수 글자 중심 벡터 타이포그래피 컷팅('typo_only')인지
 * ② 말풍선·방패·왕관·오브제 같은 그래픽 배경 프레임('artwork_emblem')인지 정밀 판별
 */
export function detectCuttingCreationIntent(
  userPrompt: string,
  explicitSubMode: CuttingAiSubMode = 'auto'
): 'typo_only' | 'artwork_emblem' {
  if (explicitSubMode === 'typo_only') return 'typo_only';
  if (explicitSubMode === 'artwork_emblem') return 'artwork_emblem';

  const q = String(userPrompt || '').trim();
  if (!q) return 'typo_only';

  const asksNoBgOrPureText =
    /배경\s*없|뒷배경\s*없|바탕\s*없|프레임\s*없|틀\s*없|박스\s*없|글자\s*만|글씨\s*만|텍스트\s*만|글자\s*위주|글씨\s*위주|글자\s*중심|타이포|타포|레터링|폰트\s*위주|서체\s*위주|문자\s*컷팅/i.test(
      q
    );
  const asksExplicitGraphicEmblem =
    /방패|엠블럼|구름\s*말풍선|말풍선\s*모양|실드|메달|인장|트로피|선물\s*상자|캐릭터|마스코트|리본\s*액자/i.test(
      q
    );

  if (asksNoBgOrPureText && !/방패\s*모양|구름\s*말풍선\s*프레임/i.test(q)) {
    return 'typo_only';
  }
  if (asksExplicitGraphicEmblem) {
    return 'artwork_emblem';
  }
  if (/글자|글씨|폰트|서체|텍스트/i.test(q)) {
    return 'typo_only';
  }
  return 'artwork_emblem';
}

const VALID_FONT_IDS = new Set<string>(POP_FONT_CATALOG.map((f) => f.id));

export function synthesizeDeterministicTypoCuttingRecipe(
  userPrompt: string
): { recipe: CustomCuttingTypoRecipe; suggestedTitle: string } {
  const q = String(userPrompt || '').trim();

  // 1) 서체 매칭
  let fontId: PopFontFamilyId = 'gmarket';
  if (/벌룬|둥근|통통|귀여|버블|키즈|말랑/i.test(q)) {
    fontId = 'bagel_fat';
  } else if (/팝아트|써라운드|스티커/i.test(q) && !/모던|심플|세리프/i.test(q)) {
    fontId = 'cafe24_surround';
  } else if (/극태|초강력|두꺼운|굵은|헤비|임팩트|스트리트|그래피티|파격/i.test(q)) {
    fontId = /그래피티|스트리트|힙/i.test(q) ? 'gasoek' : 'black_han';
  } else if (/명품|세리프|명조|백화점|기품|클래식|우아/i.test(q)) {
    fontId = 'noto_serif';
  } else if (/손글씨|마카|붓|캘리|필기/i.test(q)) {
    fontId = 'gaegu';
  } else if (/간판|단단|각진|도현/i.test(q)) {
    fontId = 'do_hyeon';
  } else if (/모던|깔끔|심플|고딕|미니멀|타이포|타포/i.test(q)) {
    fontId = 'gmarket';
  }

  // 2) 키네틱 구도 매칭
  let kineticStyle: CustomCuttingKineticStyle = 'slant_dynamic';
  let defaultTiltDeg = -4;
  if (/아치|곡선|웨이브|둥글게|무지개|휘어/i.test(q)) {
    kineticStyle = 'arch_wave';
    defaultTiltDeg = 0;
  } else if (/계단|바운스|엇갈|리듬|단차|자유분방/i.test(q)) {
    kineticStyle = 'step_bounce';
    defaultTiltDeg = -3;
  } else if (/수평|반듯|정돈|정갈|모던|미니멀|백화점|명품/i.test(q)) {
    kineticStyle = 'editorial_clean';
    defaultTiltDeg = 0;
  } else if (/정면|직선|임팩트/i.test(q)) {
    kineticStyle = 'straight_impact';
    defaultTiltDeg = -2;
  }

  // 3) 입체/외곽선 스타일
  let extrudeStyle: CustomCuttingExtrudeStyle = 'deep_3d';
  let extrudeDx = 5;
  let extrudeDy = 8;
  if (/플랫|납작|평면|2D|그림자\s*없|깔끔한?\s*스티커|미니멀/i.test(q)) {
    extrudeStyle = 'flat_kisscut';
    extrudeDx = 0;
    extrudeDy = 0;
  } else if (/네온|발광|사이버|아케이드/i.test(q)) {
    extrudeStyle = 'neon_outline';
    extrudeDx = 3;
    extrudeDy = 5;
  } else if (/레트로|복고|2중|이중|삼중|팝아트/i.test(q)) {
    extrudeStyle = 'double_retro';
    extrudeDx = 6;
    extrudeDy = 9;
  }

  // 4) 마이크로 포인트 장식 (뒷배경 없음/글자만 요청 시 철저히 'none' 유지!)
  const strictPureLetters =
    /배경\s*없|뒷배경\s*없|바탕\s*없|장식\s*없|글자\s*만|글씨\s*만|심플|미니멀/i.test(q);
  let microOrnament: CustomCuttingMicroOrnament = 'none';
  if (/밑줄|언더라인|형광펜|브러시/i.test(q)) {
    microOrnament = 'underline_swoosh';
  } else if (!strictPureLetters) {
    if (/왕관|크라운|1위|챔피언/i.test(q)) microOrnament = 'crown_tip';
    else if (/번개|썬더|전격|폭발/i.test(q)) microOrnament = 'thunder_sparks';
    else if (/따옴표|말하|외치/i.test(q)) microOrnament = 'quote_marks';
    else if (/별|스파클|반짝/i.test(q)) microOrnament = 'sparkle_clean';
  }

  // 5) 보조 리본 스타일
  let ribbonStyle: CustomCuttingRibbonStyle = strictPureLetters
    ? 'minimal_underline'
    : 'solid_pill';
  if (/테이프|사선\s*띠|스트리트/i.test(q)) ribbonStyle = 'slanted_tape';
  else if (/라인\s*태그|테두리\s*캡슐|아웃라인/i.test(q)) ribbonStyle = 'outline_tag';
  else if (/보조\s*없|메인\s*글자만/i.test(q)) ribbonStyle = 'none';

  // 6) 색채학 팔레트 결정
  let heroFillStart = '#E60012';
  let heroFillEnd = '#FF4D5E';
  let keylineColor = '#0F172A';
  let extrudeColor = '#090D16';
  let innerStrokeColor = '#FFFFFF';
  let ribbonBgColor = '#0F172A';
  let ribbonTextColor = '#FFFFFF';
  let accentColor = '#FACC15';

  if (/네온|형광\s*옐로|오락실|사이버/i.test(q)) {
    heroFillStart = '#FFE600';
    heroFillEnd = '#FEF08A';
    keylineColor = '#0F172A';
    extrudeColor = '#EC4899';
    innerStrokeColor = '#38BDF8';
    ribbonBgColor = '#0F172A';
    ribbonTextColor = '#FFE600';
    accentColor = '#38BDF8';
  } else if (/블루|파랑|네이비|코발트|시원|아이스|빙하/i.test(q)) {
    heroFillStart = '#1D4ED8';
    heroFillEnd = '#38BDF8';
    keylineColor = '#0B1324';
    extrudeColor = '#08101E';
    innerStrokeColor = '#FFFFFF';
    ribbonBgColor = '#0F172A';
    ribbonTextColor = '#F8FAFC';
    accentColor = '#38BDF8';
  } else if (/골드|황금|명품|럭셔리|블랙.*골드/i.test(q)) {
    heroFillStart = '#FACC15';
    heroFillEnd = '#FEF08A';
    keylineColor = '#111827';
    extrudeColor = '#451A03';
    innerStrokeColor = '#FFFFFF';
    ribbonBgColor = '#111827';
    ribbonTextColor = '#FDE047';
    accentColor = '#D97706';
  } else if (/그린|민트|에메랄드|초록|보타니컬|절전|1등급/i.test(q)) {
    heroFillStart = '#059669';
    heroFillEnd = '#34D399';
    keylineColor = '#062C1E';
    extrudeColor = '#031A11';
    innerStrokeColor = '#FFFFFF';
    ribbonBgColor = '#064E3B';
    ribbonTextColor = '#ECFDF5';
    accentColor = '#FACC15';
  } else if (/핑크|코랄|마젠타|웨딩|로즈/i.test(q)) {
    heroFillStart = '#E11D48';
    heroFillEnd = '#FB7185';
    keylineColor = '#1F1224';
    extrudeColor = '#881337';
    innerStrokeColor = '#FFFFFF';
    ribbonBgColor = '#881337';
    ribbonTextColor = '#FFF1F2';
    accentColor = '#FDE047';
  } else if (/블랙|검정|모노|무채색|화이트&블랙/i.test(q)) {
    heroFillStart = '#111827';
    heroFillEnd = '#334155';
    keylineColor = '#FFFFFF';
    extrudeColor = '#E60012';
    innerStrokeColor = '#E60012';
    ribbonBgColor = '#E60012';
    ribbonTextColor = '#FFFFFF';
    accentColor = '#E60012';
  }

  const titlePrefix =
    kineticStyle === 'arch_wave'
      ? '아치 커브'
      : kineticStyle === 'step_bounce'
      ? '바운스 키네틱'
      : kineticStyle === 'editorial_clean'
      ? '클린 에디토리얼'
      : '3D 입체';

  return {
    suggestedTitle: `${titlePrefix} 순수 타이포 컷팅`,
    recipe: {
      fontId,
      kineticStyle,
      extrudeStyle,
      extrudeDx,
      extrudeDy,
      stickerMarginPx: 36,
      outerKeylinePx: extrudeStyle === 'flat_kisscut' ? 11 : 16,
      innerHighlightStrokePx: extrudeStyle === 'double_retro' || extrudeStyle === 'neon_outline' ? 4 : 0,
      heroFillStart,
      heroFillEnd,
      keylineColor,
      extrudeColor,
      innerStrokeColor,
      stickerMarginColor: '#FFFFFF',
      ribbonStyle,
      ribbonBgColor,
      ribbonTextColor,
      accentColor,
      microOrnament,
      defaultTiltDeg,
      useGiantRankCrown: !strictPureLetters && /판매\s*\d|순위|1위|2위|3위|왕관|크라운/i.test(q),
      applianceIcon:
        !strictPureLetters &&
        /에어컨|냉장고|김치|mini\s*led|tv|올레드|밥솥|청정기|로봇청소|청소기|세탁|건조|정수기|음식물/i.test(q)
          ? 'auto'
          : 'none',
    },
  };
}

function escapeXmlText(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * 보관함(Vault) 및 시안 썸네일에서 어두운 빈 구멍이 아닌
 * 실제 초선명 한글 타이포그래피 다이컷 스티커 모습이 그대로 보이도록 SVG Data URL 생성
 */
export function buildTypoCuttingPreviewSvgDataUrl(
  recipe: CustomCuttingTypoRecipe,
  sampleMain = '타이포 컷팅',
  sampleTop = 'PURE TYPO DIE-CUT'
): string {
  const fm = getPopFontMetaById(recipe.fontId);
  const tilt = recipe.defaultTiltDeg || 0;
  const dx = recipe.extrudeDx || 0;
  const dy = recipe.extrudeDy || 0;
  const cleanMain = escapeXmlText(sampleMain.slice(0, 8) || '판매 1위');
  const cleanTop = escapeXmlText(sampleTop.slice(0, 18));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 368" width="460" height="368">
  <defs>
    <linearGradient id="tg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${recipe.heroFillEnd}" />
      <stop offset="65%" stop-color="${recipe.heroFillStart}" />
      <stop offset="100%" stop-color="${mixHexColors(recipe.heroFillStart, '#000000', 0.16)}" />
    </linearGradient>
  </defs>
  <g transform="rotate(${tilt}, 230, 188)">
    ${
      recipe.ribbonStyle !== 'none'
        ? `<rect x="115" y="68" width="230" height="38" rx="19" fill="none" stroke="#64748B" stroke-width="20" stroke-dasharray="9 7" stroke-linejoin="round"/>`
        : ''
    }
    <text x="230" y="218" text-anchor="middle" font-family="${escapeXmlText(fm.cssFamily)}" font-size="68" font-weight="900" fill="none" stroke="#64748B" stroke-width="46" stroke-linejoin="round" stroke-dasharray="10 8">${cleanMain}</text>
    ${
      recipe.ribbonStyle !== 'none'
        ? `<line x1="230" y1="88" x2="230" y2="196" stroke="${recipe.stickerMarginColor}" stroke-width="96" stroke-linecap="round"/>
           <rect x="115" y="68" width="230" height="38" rx="19" fill="${recipe.stickerMarginColor}" stroke="${recipe.stickerMarginColor}" stroke-width="15" stroke-linejoin="round"/>`
        : ''
    }
    <text x="230" y="218" text-anchor="middle" font-family="${escapeXmlText(fm.cssFamily)}" font-size="68" font-weight="900" fill="${recipe.stickerMarginColor}" stroke="${recipe.stickerMarginColor}" stroke-width="38" stroke-linejoin="round">${cleanMain}</text>
    ${
      dx !== 0 || dy !== 0
        ? `<text x="${230 + dx}" y="${218 + dy}" text-anchor="middle" font-family="${escapeXmlText(fm.cssFamily)}" font-size="68" font-weight="900" fill="${recipe.extrudeColor}" stroke="${recipe.extrudeColor}" stroke-width="${recipe.outerKeylinePx + 2}" stroke-linejoin="round">${cleanMain}</text>`
        : ''
    }
    <text x="230" y="218" text-anchor="middle" font-family="${escapeXmlText(fm.cssFamily)}" font-size="68" font-weight="900" fill="url(#tg)" stroke="${recipe.keylineColor}" stroke-width="${recipe.outerKeylinePx}" paint-order="stroke fill" stroke-linejoin="round">${cleanMain}</text>
    ${
      recipe.innerHighlightStrokePx > 0
        ? `<text x="230" y="218" text-anchor="middle" font-family="${escapeXmlText(fm.cssFamily)}" font-size="68" font-weight="900" fill="url(#tg)" stroke="${recipe.innerStrokeColor}" stroke-width="${recipe.innerHighlightStrokePx}" paint-order="stroke fill" stroke-linejoin="round">${cleanMain}</text>`
        : ''
    }
    ${
      recipe.microOrnament === 'underline_swoosh'
        ? `<path d="M 92 248 Q 230 232 368 246" fill="none" stroke="${recipe.accentColor}" stroke-width="12" stroke-linecap="round"/>`
        : ''
    }
    ${
      recipe.ribbonStyle !== 'none'
        ? `<rect x="122" y="72" width="216" height="32" rx="16" fill="${recipe.ribbonBgColor}" stroke="${recipe.keylineColor}" stroke-width="2.5"/>
           <text x="230" y="93" text-anchor="middle" font-family="'Pretendard Variable', sans-serif" font-size="14.5" font-weight="900" fill="${recipe.ribbonTextColor}">${cleanTop}</text>`
        : ''
    }
  </g>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function designVectorTypoCuttingTemplateWithAi(params: {
  apiKey: string | null;
  userPrompt: string;
  customTitle?: string;
}): Promise<{
  recipe: CustomCuttingTypoRecipe;
  resolvedTitle: string;
  sampleWord: string;
  modelUsed: string;
}> {
  const { apiKey, userPrompt, customTitle } = params;
  const det = synthesizeDeterministicTypoCuttingRecipe(userPrompt);
  let recipe = det.recipe;
  let suggestedTitle = det.suggestedTitle;
  let sampleWord = '판매 1위';
  let modelUsed = 'deterministic-vector-typo-v131';

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `당신은 대한민국 백화점 플래그십 리테일 POP 수석 타이포그래피 디자이너입니다.
사용자가 뒷배경 방패/박스 없이 오직 글자 윤곽선 자체를 따라 입체 외곽선과 가위 칼선(✂)이 살아 움직이는 [순수 벡터 타이포그래피 커팅 POP] 스타일 창조를 요청했습니다.
사용자 요청: "${userPrompt}"

다음 옵션 중 요청 분위기에 가장 완벽히 부합하는 벡터 타이포그래피 레시피를 JSON으로만 설계하세요:
- fontId: "pretendard" | "gmarket" | "cafe24_surround" | "bagel_fat" | "gasoek" | "black_han" | "do_hyeon" | "jua" | "noto_sans" | "ibm_plex" | "noto_serif" | "gowun_batang" | "gaegu" | "nanum_pen"
- kineticStyle: "straight_impact"(정면 초강력) | "slant_dynamic"(역동 사선 틸트) | "arch_wave"(둥근 아치 곡선 커브) | "step_bounce"(위아래 바운스 리듬) | "editorial_clean"(수평 모던 백화점)
- extrudeStyle: "deep_3d"(입체 블록 그림자) | "double_retro"(레트로 이중 외곽선) | "flat_kisscut"(그림자 없는 깔끔 미니멀 스티커) | "neon_outline"(네온 더블 하이라이트)
- extrudeDx: 0~10 정수, extrudeDy: 0~12 정수 (flat_kisscut이면 0, 0)
- stickerMarginPx: 26~44 정수 (글자 바깥 흰색 스티커 코팅 여백 두께)
- outerKeylinePx: 10~20 정수 (글자를 감싸는 아웃라인 두께)
- innerHighlightStrokePx: 0~6 정수
- ribbonStyle: "solid_pill" | "slanted_tape" | "outline_tag" | "minimal_underline" | "none"
- microOrnament: "none"(뒷배경 없음/글자만/심플 요청 시 반드시 "none" 선택!) | "underline_swoosh"(글자 아래 브러시 밑줄) | "sparkle_clean" | "quote_marks" | "crown_tip" | "thunder_sparks"
- defaultTiltDeg: -9 ~ 9 정수
- 색상(#RRGGBB): heroFillStart(메인 글자색), heroFillEnd(그라데이션 상단 밝은색), keylineColor(글자와 명도대비 4.5:1 이상인 외곽선색), extrudeColor(3D 입체 그림자색), innerStrokeColor, ribbonBgColor, ribbonTextColor, accentColor
- suggestedTitle: 14자 이내 감각적인 한국어 시안명
- sampleWord: 6자 이내 대표 미리보기 단어 (예: "판매 1위", "단독특가!", "BEST PICK")

JSON만 출력:
{"suggestedTitle":"...","sampleWord":"...","fontId":"...","kineticStyle":"...","extrudeStyle":"...","extrudeDx":5,"extrudeDy":8,"stickerMarginPx":36,"outerKeylinePx":15,"innerHighlightStrokePx":0,"heroFillStart":"#E60012","heroFillEnd":"#FF4D5E","keylineColor":"#0F172A","extrudeColor":"#090D16","innerStrokeColor":"#FFFFFF","ribbonStyle":"minimal_underline","ribbonBgColor":"#0F172A","ribbonTextColor":"#FFFFFF","accentColor":"#FACC15","microOrnament":"none","defaultTiltDeg":-4}`;

      for (const mName of GEMINI_MODELS) {
        try {
          const res = await ai.models.generateContent({
            model: mName,
            contents: prompt,
            config: buildGeminiFastConfig(mName, {
              responseMimeType: 'application/json',
              maxOutputTokens: 800,
            }),
          });
          const raw = String(res.text || '');
          const s = raw.indexOf('{');
          const e = raw.lastIndexOf('}');
          if (s < 0 || e <= s) continue;
          const p = JSON.parse(raw.slice(s, e + 1));

          const validKinetics: CustomCuttingKineticStyle[] = [
            'straight_impact',
            'slant_dynamic',
            'arch_wave',
            'step_bounce',
            'editorial_clean',
          ];
          const validExtrudes: CustomCuttingExtrudeStyle[] = [
            'deep_3d',
            'double_retro',
            'flat_kisscut',
            'neon_outline',
          ];
          const validRibbons: CustomCuttingRibbonStyle[] = [
            'solid_pill',
            'slanted_tape',
            'outline_tag',
            'minimal_underline',
            'none',
          ];
          const validOrnaments: CustomCuttingMicroOrnament[] = [
            'none',
            'underline_swoosh',
            'sparkle_clean',
            'quote_marks',
            'crown_tip',
            'thunder_sparks',
          ];

          const strictNoOrnament =
            /배경\s*없|뒷배경\s*없|바탕\s*없|장식\s*없|글자\s*만|글씨\s*만/i.test(userPrompt);

          const heroStart = normalizeHex6(p.heroFillStart, det.recipe.heroFillStart);
          let keyCol = normalizeHex6(p.keylineColor, det.recipe.keylineColor);
          if (getContrastRatio(heroStart, keyCol) < 3.0) {
            keyCol = ensureReadableTextOnBg(keyCol, heroStart, 4.5);
          }
          const ribBg = normalizeHex6(p.ribbonBgColor, det.recipe.ribbonBgColor);
          const ribFg = ensureReadableTextOnBg(
            normalizeHex6(p.ribbonTextColor, det.recipe.ribbonTextColor),
            ribBg,
            4.5
          );

          recipe = {
            fontId: VALID_FONT_IDS.has(String(p.fontId))
              ? (p.fontId as PopFontFamilyId)
              : det.recipe.fontId,
            kineticStyle: validKinetics.includes(p.kineticStyle)
              ? p.kineticStyle
              : det.recipe.kineticStyle,
            extrudeStyle: validExtrudes.includes(p.extrudeStyle)
              ? p.extrudeStyle
              : det.recipe.extrudeStyle,
            extrudeDx: Math.max(0, Math.min(12, Math.round(Number(p.extrudeDx ?? det.recipe.extrudeDx)))),
            extrudeDy: Math.max(0, Math.min(14, Math.round(Number(p.extrudeDy ?? det.recipe.extrudeDy)))),
            stickerMarginPx: Math.max(
              24,
              Math.min(46, Math.round(Number(p.stickerMarginPx ?? det.recipe.stickerMarginPx)))
            ),
            outerKeylinePx: Math.max(
              8,
              Math.min(22, Math.round(Number(p.outerKeylinePx ?? det.recipe.outerKeylinePx)))
            ),
            innerHighlightStrokePx: Math.max(
              0,
              Math.min(7, Math.round(Number(p.innerHighlightStrokePx ?? det.recipe.innerHighlightStrokePx)))
            ),
            heroFillStart: heroStart,
            heroFillEnd: normalizeHex6(p.heroFillEnd, mixHexColors(heroStart, '#FFFFFF', 0.25)),
            keylineColor: keyCol,
            extrudeColor: normalizeHex6(p.extrudeColor, mixHexColors(keyCol, '#000000', 0.4)),
            innerStrokeColor: normalizeHex6(p.innerStrokeColor, '#FFFFFF'),
            stickerMarginColor: '#FFFFFF',
            ribbonStyle: validRibbons.includes(p.ribbonStyle)
              ? p.ribbonStyle
              : det.recipe.ribbonStyle,
            ribbonBgColor: ribBg,
            ribbonTextColor: ribFg,
            accentColor: normalizeHex6(p.accentColor, det.recipe.accentColor),
            microOrnament:
              strictNoOrnament && p.microOrnament !== 'underline_swoosh'
                ? 'none'
                : validOrnaments.includes(p.microOrnament)
                ? p.microOrnament
                : det.recipe.microOrnament,
            defaultTiltDeg: Math.max(
              -10,
              Math.min(10, Math.round(Number(p.defaultTiltDeg ?? det.recipe.defaultTiltDeg)))
            ),
          };
          if (typeof p.suggestedTitle === 'string' && p.suggestedTitle.trim()) {
            suggestedTitle = p.suggestedTitle.trim().slice(0, 18);
          }
          if (typeof p.sampleWord === 'string' && p.sampleWord.trim()) {
            sampleWord = p.sampleWord.trim().slice(0, 8);
          }
          modelUsed = `${mName} (순수 벡터 타이포 설계 · 이미지 크레딧 $0)`;
          break;
        } catch {
          // try next model
        }
      }
    } catch {
      // use deterministic recipe
    }
  }

  return {
    recipe,
    resolvedTitle: customTitle?.trim() || suggestedTitle || 'AI 순수 타이포 컷팅',
    sampleWord,
    modelUsed,
  };
}

export function buildNanoBananaDesignPrompt(params: {
  renderKind: CustomPopRenderKind;
  category: PopPrimaryCategory;
  userPrompt: string;
  isDieCutCanvas?: boolean;
}): string {
  const { renderKind, category, userPrompt, isDieCutCanvas } = params;
  const cleanUser = String(userPrompt || '').trim();

  if (renderKind === 'cutting_diecut') {
    const wantsBrightFace =
      /화이트|밝은|흰색|구름|말풍선|파스텔|노랑|옐로|민트|아이보리|심플/i.test(cleanUser) ||
      !/다크|블랙|네이비|어두운|버건디/i.test(cleanUser);
    return [
      'Create a crisp, modern print-grade vector-3D retail die-cut sticker shape isolated in the center on a 100% pure solid #FFFFFF white exterior margin (or 100% transparent background, ZERO checkerboard pattern).',
      `USER'S EXACT DESIGN REQUEST (HIGHEST PRIORITY — OBEY SHAPE, COLOR, AND MOOD STRICTLY): "${cleanUser}".`,
      'CRITICAL ART DIRECTION RULES:',
      '1. DO NOT write any text, letters, Korean/English characters, or numbers anywhere inside the graphic.',
      '2. NEVER draw dark muddy baroque crests or dark empty oval holes unless explicitly asked. Use vibrant, clean, modern flagship retail graphic illustration (crisp edges, bright studio lighting, clean flat-3D vinyl sticker aesthetic).',
      `3. Keep the central text-placement face wide, flat, smooth, and uniform (${
        wantsBrightFace
          ? 'clean bright white / warm cream interior face with bold colorful outer frame'
          : 'rich solid deep navy / charcoal interior face with luminous border accents'
      }) occupying 60% width x 50% height so overlaid Korean vector typography has 100% razor-sharp legibility.`,
      '4. Distinct sculpted outer die-cut contour suitable for 300 DPI retail scissor/plotter cutting.',
    ].join('\n');
  }

  if (renderKind === 'explain_canvas') {
    if (isDieCutCanvas) {
      return [
        'Create a giant non-rectangular shaped retail display board isolated on a 100% pure solid #FFFFFF exterior margin (or pure transparent background, NO checkerboard pattern).',
        `USER'S EXACT VISUAL CONCEPT (HIGHEST PRIORITY): "${cleanUser}".`,
        'CRITICAL RULES:',
        '1. ZERO text, ZERO letters, ZERO numbers, ZERO fake icons with text anywhere in the image.',
        '2. Sculpt a clean, bold outer die-cut contour silhouette matching the user request with an 8% exterior margin for scissor cutting.',
        '3. Keep the interior board surface clean, bright, and spacious (at least 72% uncluttered interior area) so live Korean typography or visual cards read effortlessly.',
      ].join('\n');
    }
    return [
      'Create a full-bleed master poster canvas / editorial artboard for a flagship Korean home-appliance store POP.',
      `USER'S EXACT VISUAL & MATERIAL CONCEPT (HIGHEST PRIORITY): "${cleanUser}".`,
      'CRITICAL RULES:',
      '1. ZERO text, ZERO letters, ZERO Korean/English words, ZERO numbers, ZERO watermarks anywhere in the image.',
      '2. Strictly honor the user requested style — whether ultra-minimal fine paper texture for pure typography, Swiss brutalist geometric grid, architectural home cutaway, or vibrant seasonal artwork.',
      '3. Keep generous, clean negative space across the canvas so overlaid Korean display typography and product visuals stand out with 300 DPI print clarity.',
    ].join('\n');
  }

  const isSet = category === 'general_set' || category === 'sub_set';
  const isSub = category === 'sub_single' || category === 'sub_set';
  const wantsMinimalOrFlat =
    /글자|타이포|심플|미니멀|화이트|종이|플랫|매거진|그리드|브루탈|네오/i.test(cleanUser);
  return [
    `Create a flagship department-store home-appliance POP poster master background (${
      isSet ? 'multi-appliance wide showcase composition' : 'single-appliance showcase composition'
    }, ${isSub ? 'refined subscription care mood' : 'high-converting retail showcase mood'}).`,
    `USER'S EXACT DESIGN CONCEPT (HIGHEST PRIORITY — OBEY COLORS, TEXTURE, AND LAYOUT MOOD): "${cleanUser}".`,
    'CRITICAL RULES:',
    '1. DO NOT render ANY text, letters, numbers, price digits, brand logos, or appliances inside the image.',
    wantsMinimalOrFlat
      ? '2. Compose a clean modern graphic/editorial poster layout with crisp geometric zones (upper headline zone, clean open central studio zone without cluttered dark 3D pedestals, and distinct lower price ticket zone).'
      : `2. Compose 3 harmonious visual zones: upper 24% clean headline backdrop, middle 44% ${
          isSet ? 'wide panoramic studio stage' : 'clean spotlight product stage'
        }, and lower 26% distinct price deck.`,
    '3. Print-grade 300 DPI clarity, refined 60-30-10 color harmony, zero visual clutter behind text areas.',
  ].join('\n');
}

/* ═══════════════════════════════════════════════════════════════════════════
   순수 픽셀 알파 정화 엔진 (Node 단위 테스트 & 브라우저 Canvas 겸용)
   - 네이티브 투명 배경(gemini-nano-banana-3)은 그대로 100% 보존
   - 불투명 배경(단색 흰색/스튜디오색 또는 회색·흰색 체커보드 패턴)은 외곽 테두리에서만
     안쪽으로 연결된 배경 픽셀만 Flood-Fill 제거 → 배지 내부 흰색 하이라이트 완벽 보호!
   ═══════════════════════════════════════════════════════════════════════════ */
export function purifyExteriorBackgroundAlpha(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): {
  cleanedRgba: Uint8ClampedArray;
  hadNativeAlpha: boolean;
  opaqueRatio: number;
} {
  const out = new Uint8ClampedArray(rgba);
  const total = width * height;
  if (total <= 0) {
    return { cleanedRgba: out, hadNativeAlpha: true, opaqueRatio: 0 };
  }

  // 1. 외곽 테두리 2px 링의 투명 픽셀 비율 및 대표 배경색(최대 2색: 체커보드 대비) 샘플링
  let transparentBorderCount = 0;
  let borderTotal = 0;
  const bucketCounts = new Map<number, { count: number; rSum: number; gSum: number; bSum: number }>();

  const inspectBorderPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    borderTotal++;
    if (out[idx + 3] < 45) {
      transparentBorderCount++;
      return;
    }
    const r = out[idx];
    const g = out[idx + 1];
    const b = out[idx + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const prev = bucketCounts.get(key);
    if (prev) {
      prev.count++;
      prev.rSum += r;
      prev.gSum += g;
      prev.bSum += b;
    } else {
      bucketCounts.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  };

  for (let x = 0; x < width; x++) {
    inspectBorderPixel(x, 0);
    inspectBorderPixel(x, height - 1);
    if (height > 3) {
      inspectBorderPixel(x, 1);
      inspectBorderPixel(x, height - 2);
    }
  }
  for (let y = 2; y < height - 2; y++) {
    inspectBorderPixel(0, y);
    inspectBorderPixel(width - 1, y);
    if (width > 3) {
      inspectBorderPixel(1, y);
      inspectBorderPixel(width - 2, y);
    }
  }

  const hadNativeAlpha = borderTotal > 0 && transparentBorderCount / borderTotal >= 0.25;

  if (!hadNativeAlpha && bucketCounts.size > 0) {
    const sortedBuckets = Array.from(bucketCounts.values()).sort((a, b) => b.count - a.count);
    const topPalettes = sortedBuckets
      .slice(0, 2)
      .filter((bk) => bk.count >= Math.max(3, Math.floor(borderTotal * 0.08)))
      .map((bk) => ({
        r: Math.round(bk.rSum / bk.count),
        g: Math.round(bk.gSum / bk.count),
        b: Math.round(bk.bSum / bk.count),
      }));

    if (topPalettes.length > 0) {
      const minDistToBg = (pIdx: number): number => {
        const r = out[pIdx * 4];
        const g = out[pIdx * 4 + 1];
        const b = out[pIdx * 4 + 2];
        let best = 999;
        for (const pal of topPalettes) {
          const dr = r - pal.r;
          const dg = g - pal.g;
          const db = b - pal.b;
          const d = Math.sqrt(dr * dr + dg * dg + db * db);
          if (d < best) best = d;
        }
        return best;
      };

      const tol = 38;
      const visited = new Uint8Array(total);
      const removed = new Uint8Array(total);
      const queue = new Int32Array(total);
      let qHead = 0;
      let qTail = 0;

      const trySeed = (pIdx: number) => {
        if (visited[pIdx]) return;
        if (out[pIdx * 4 + 3] < 32 || minDistToBg(pIdx) <= tol) {
          visited[pIdx] = 1;
          queue[qTail++] = pIdx;
        }
      };

      for (let x = 0; x < width; x++) {
        trySeed(x);
        trySeed((height - 1) * width + x);
      }
      for (let y = 1; y < height - 1; y++) {
        trySeed(y * width);
        trySeed(y * width + (width - 1));
      }

      while (qHead < qTail) {
        const cur = queue[qHead++];
        removed[cur] = 1;
        out[cur * 4 + 3] = 0;

        const cx = cur % width;
        const cy = (cur / width) | 0;
        if (cx > 0) trySeed(cur - 1);
        if (cx < width - 1) trySeed(cur + 1);
        if (cy > 0) trySeed(cur - width);
        if (cy < height - 1) trySeed(cur + width);
      }

      // 경계선 1px 소프트 페더링으로 계단 현상 제거
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          if (removed[idx]) continue;
          const touchesRemoved =
            removed[idx - 1] ||
            removed[idx + 1] ||
            removed[idx - width] ||
            removed[idx + width];
          if (!touchesRemoved) continue;
          const d = minDistToBg(idx);
          if (d < 62) {
            const alphaScale = Math.max(0.18, Math.min(1, (d - 16) / 46));
            out[idx * 4 + 3] = Math.round(out[idx * 4 + 3] * alphaScale);
          }
        }
      }
    }
  }

  let opaqueCount = 0;
  for (let i = 0; i < total; i++) {
    if (out[i * 4 + 3] >= 32) opaqueCount++;
  }

  return {
    cleanedRgba: out,
    hadNativeAlpha,
    opaqueRatio: total > 0 ? opaqueCount / total : 0,
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   투명 알파 실루엣 → 부드러운 가위 오림 칼선(`✂`) SVG Path 자동 추적기
   - 스파이크·왕관·날개·말풍선 꼬리 등 비정형 외곽을 72방위(5° 간격) 외곽 포락선 +
     원형 팽창(스티커 흰 여백) + 순환 가우시안 스무딩 + 닫힌 2차 베지어 곡선으로 추출
   ═══════════════════════════════════════════════════════════════════════════ */
export function traceAlphaSilhouetteToSvgPath(
  alphaGrid: Uint8Array,
  gridW: number,
  gridH: number,
  targetViewW: number,
  targetViewH: number,
  marginCells = 4
): {
  cutlineSvgPath: string;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
} {
  // 1. 불투명 셀 탐색 및 원형 디스크 팽창(스티커 외곽 코팅 여백 확보)
  const dilated = new Uint8Array(gridW * gridH);
  const r = Math.max(1, Math.round(marginCells));
  const rSq = r * r;

  let opaqueFound = 0;
  let sumX = 0;
  let sumY = 0;

  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      if (alphaGrid[y * gridW + x] > 24) {
        opaqueFound++;
        sumX += x;
        sumY += y;
        const y0 = Math.max(0, y - r);
        const y1 = Math.min(gridH - 1, y + r);
        const x0 = Math.max(0, x - r);
        const x1 = Math.min(gridW - 1, x + r);
        for (let dy = y0; dy <= y1; dy++) {
          const ddy = dy - y;
          for (let dx = x0; dx <= x1; dx++) {
            const ddx = dx - x;
            if (ddx * ddx + ddy * ddy <= rSq) {
              dilated[dy * gridW + dx] = 1;
            }
          }
        }
      }
    }
  }

  // 비어 있을 경우 안전한 둥근 캡슐 폴백 반환
  if (opaqueFound < 4) {
    const padX = Math.round(targetViewW * 0.08);
    const padY = Math.round(targetViewH * 0.1);
    const x1 = targetViewW - padX;
    const y1 = targetViewH - padY;
    const rx = Math.round(Math.min(targetViewW, targetViewH) * 0.16);
    const fallbackPath = `M ${padX + rx} ${padY} L ${x1 - rx} ${padY} Q ${x1} ${padY} ${x1} ${padY + rx} L ${x1} ${y1 - rx} Q ${x1} ${y1} ${x1 - rx} ${y1} L ${padX + rx} ${y1} Q ${padX} ${y1} ${padX} ${y1 - rx} L ${padX} ${padY + rx} Q ${padX} ${padY} ${padX + rx} ${padY} Z`;
    return {
      cutlineSvgPath: fallbackPath,
      bounds: { minX: padX, minY: padY, maxX: x1, maxY: y1 },
    };
  }

  const cx = sumX / opaqueFound;
  const cy = sumY / opaqueFound;
  const NUM_BINS = 72; // 5도 간격 정밀 실루엣 샘플링
  const maxRadii = new Float64Array(NUM_BINS);

  let minGX = gridW;
  let minGY = gridH;
  let maxGX = 0;
  let maxGY = 0;

  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      if (!dilated[y * gridW + x]) continue;
      if (x < minGX) minGX = x;
      if (x > maxGX) maxGX = x;
      if (y < minGY) minGY = y;
      if (y > maxGY) maxGY = y;

      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let ang = Math.atan2(dy, dx);
      if (ang < 0) ang += Math.PI * 2;
      const bin = Math.floor((ang / (Math.PI * 2)) * NUM_BINS) % NUM_BINS;
      if (dist > maxRadii[bin]) {
        maxRadii[bin] = dist;
      }
    }
  }

  // 빈 각도 웨지가 있으면 인접 웨지에서 보간하여 끊김 없는 단일 폐곡선 보장
  const fallbackR = Math.max(4, Math.min(maxGX - minGX, maxGY - minGY) * 0.35);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < NUM_BINS; i++) {
      if (maxRadii[i] <= 0.5) {
        const prev = maxRadii[(i - 1 + NUM_BINS) % NUM_BINS];
        const next = maxRadii[(i + 1) % NUM_BINS];
        if (prev > 0.5 && next > 0.5) {
          maxRadii[i] = (prev + next) * 0.5;
        } else if (prev > 0.5 || next > 0.5) {
          maxRadii[i] = Math.max(prev, next);
        }
      }
    }
  }
  for (let i = 0; i < NUM_BINS; i++) {
    if (maxRadii[i] <= 0.5) maxRadii[i] = fallbackR;
  }

  // 2회 순환 스무딩(왕관·날개·말풍선 꼬리 봉우리는 살리고 픽셀 계단만 매끄럽게 정돈)
  let smoothed = new Float64Array(maxRadii);
  for (let pass = 0; pass < 2; pass++) {
    const nextArr = new Float64Array(NUM_BINS);
    for (let i = 0; i < NUM_BINS; i++) {
      const rPrev = smoothed[(i - 1 + NUM_BINS) % NUM_BINS];
      const rCur = smoothed[i];
      const rNext = smoothed[(i + 1) % NUM_BINS];
      nextArr[i] = rPrev * 0.22 + rCur * 0.56 + rNext * 0.22;
    }
    smoothed = nextArr;
  }

  const scaleX = targetViewW / gridW;
  const scaleY = targetViewH / gridH;
  const padEdge = 6;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < NUM_BINS; i++) {
    const ang = ((i + 0.5) / NUM_BINS) * Math.PI * 2;
    const rad = smoothed[i];
    const px = Math.max(
      padEdge,
      Math.min(targetViewW - padEdge, (cx + Math.cos(ang) * rad) * scaleX)
    );
    const py = Math.max(
      padEdge,
      Math.min(targetViewH - padEdge, (cy + Math.sin(ang) * rad) * scaleY)
    );
    pts.push({
      x: Number(px.toFixed(1)),
      y: Number(py.toFixed(1)),
    });
  }

  // 중점 2차 베지어 폐곡선(Quadratic Midpoint Spline)으로 100% 매끄러운 가위 칼선 생성
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: Number(((a.x + b.x) / 2).toFixed(1)),
    y: Number(((a.y + b.y) / 2).toFixed(1)),
  });

  const startMid = mid(pts[NUM_BINS - 1], pts[0]);
  const cmds: string[] = [`M ${startMid.x} ${startMid.y}`];
  for (let i = 0; i < NUM_BINS; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % NUM_BINS];
    const m = mid(curr, next);
    cmds.push(`Q ${curr.x} ${curr.y} ${m.x} ${m.y}`);
  }
  cmds.push('Z');

  return {
    cutlineSvgPath: cmds.join(' '),
    bounds: {
      minX: Number((minGX * scaleX).toFixed(1)),
      minY: Number((minGY * scaleY).toFixed(1)),
      maxX: Number((maxGX * scaleX).toFixed(1)),
      maxY: Number((maxGY * scaleY).toFixed(1)),
    },
  };
}

export function sampleCentralContrastPalette(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): {
  heroTextColor: string;
  heroStrokeColor: string;
  ribbonBgColor: string;
  ribbonTextColor: string;
} {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return {
      heroTextColor: '#FFE600',
      heroStrokeColor: '#0F172A',
      ribbonBgColor: '#0F172A',
      ribbonTextColor: '#FFFFFF',
    };
  }

  const x0 = Math.floor(width * 0.3);
  const x1 = Math.ceil(width * 0.7);
  const y0 = Math.floor(height * 0.33);
  const y1 = Math.ceil(height * 0.67);

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let cnt = 0;

  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const idx = (y * width + x) * 4;
      if (rgba[idx + 3] >= 40) {
        rSum += rgba[idx];
        gSum += rgba[idx + 1];
        bSum += rgba[idx + 2];
        cnt++;
      }
    }
  }

  if (cnt === 0) {
    return {
      heroTextColor: '#E60012',
      heroStrokeColor: '#0F172A',
      ribbonBgColor: '#0F172A',
      ribbonTextColor: '#FFFFFF',
    };
  }

  const avgR = rSum / cnt;
  const avgG = gSum / cnt;
  const avgB = bSum / cnt;
  const lum = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;

  if (lum < 0.46) {
    // 중앙 바탕이 어두운 톤(네이비/블랙/버건디 등)일 때: 골드옐로우 메인 글씨 + 딥네이비 3D 외곽선
    return {
      heroTextColor: '#FFE600',
      heroStrokeColor: '#0B1120',
      ribbonBgColor: '#FFFFFF',
      ribbonTextColor: '#0F172A',
    };
  }
  // 중앙 바탕이 밝은 톤(화이트 구름/골드/크림 등)일 때: 하이마트 레드 메인 글씨 + 화이트/네이비 입체 테두리
  return {
    heroTextColor: '#E60012',
    heroStrokeColor: '#111827',
    ribbonBgColor: '#111827',
    ribbonTextColor: '#FFFFFF',
  };
}

export function buildDefaultExplainCanvasZones(
  blockCount: number,
  isDieCut = false,
  cardStyle: CustomExplainCardStyle = 'glass_light'
): CustomExplainCanvasZone[] {
  const n = Math.max(1, Math.min(8, Math.round(blockCount) || 4));
  const padX = isDieCut ? 0.11 : 0.055;
  const padTop = isDieCut ? 0.1 : 0.06;
  const padBottom = isDieCut ? 0.1 : 0.055;
  const usableW = 1 - padX * 2;
  const usableH = 1 - padTop - padBottom;

  const tilts =
    cardStyle === 'sticker_white'
      ? [-1.4, 1.2, -0.9, 1.3, -0.8, 0, 0.9, -0.7]
      : [0, 0, 0, 0, 0, 0, 0, 0];

  if (n === 1) {
    return [
      {
        slotIndex: 0,
        x: padX,
        y: padTop + usableH * 0.18,
        w: usableW,
        h: usableH * 0.64,
        rotateDeg: 0,
        cardStyle,
      },
    ];
  }

  // 슬롯 0: 상단 히어로 타이틀 배너 영역, 마지막 슬롯(n >= 4): 하단 콜아웃, 중간 슬롯: 콜라주/황금 분할 배치
  const zones: CustomExplainCanvasZone[] = [];
  const gapY = 0.022;

  if (n === 4 && !isDieCut) {
    // 매거진/인포그래픽 비대칭 리듬 배치 (상단 히어로 + 좌/우 어긋난 스토리 카드 + 하단 콜아웃)
    return [
      { slotIndex: 0, x: 0.055, y: 0.05, w: 0.89, h: 0.175, rotateDeg: tilts[0], cardStyle },
      { slotIndex: 1, x: 0.055, y: 0.248, w: 0.865, h: 0.265, rotateDeg: tilts[1], cardStyle },
      { slotIndex: 2, x: 0.08, y: 0.54, w: 0.865, h: 0.275, rotateDeg: tilts[2], cardStyle },
      { slotIndex: 3, x: 0.055, y: 0.842, w: 0.89, h: 0.098, rotateDeg: 0, cardStyle },
    ];
  }
  if (n === 4 && isDieCut) {
    return [
      { slotIndex: 0, x: 0.11, y: 0.095, w: 0.78, h: 0.16, rotateDeg: tilts[0], cardStyle },
      { slotIndex: 1, x: 0.105, y: 0.28, w: 0.785, h: 0.245, rotateDeg: tilts[1], cardStyle },
      { slotIndex: 2, x: 0.115, y: 0.552, w: 0.775, h: 0.245, rotateDeg: tilts[2], cardStyle },
      { slotIndex: 3, x: 0.11, y: 0.822, w: 0.78, h: 0.085, rotateDeg: 0, cardStyle },
    ];
  }

  const weights = Array.from({ length: n }, (_, i) =>
    i === 0 ? 1.05 : i === n - 1 && n >= 3 ? 0.62 : 1.28
  );
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const availForBoxes = Math.max(0.35, usableH - gapY * (n - 1));

  let curY = padTop;
  for (let i = 0; i < n; i++) {
    const boxH = Number(((weights[i] / weightSum) * availForBoxes).toFixed(4));
    const staggerX =
      cardStyle === 'sticker_white' && i > 0 && i < n - 1
        ? i % 2 === 1
          ? -0.014
          : 0.014
        : 0;
    zones.push({
      slotIndex: i,
      x: Number(Math.max(0.03, Math.min(0.95 - usableW, padX + staggerX)).toFixed(4)),
      y: Number(curY.toFixed(4)),
      w: Number(usableW.toFixed(4)),
      h: boxH,
      rotateDeg: i === n - 1 ? 0 : tilts[i % tilts.length],
      cardStyle,
    });
    curY += boxH + gapY;
  }
  return zones;
}

/* ═══════════════════════════════════════════════════════════════════════════
   브라우저 이미지 디코딩 · 레티나 리사이즈 · 레퍼런스 파일 인코딩
   ═══════════════════════════════════════════════════════════════════════════ */
interface DecodedBrowserCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dataUrl: string;
  mimeType: string;
  base64: string;
}

function loadFileAsBase64(file: File): Promise<{ mimeType: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('참고 이미지를 읽지 못했습니다.'));
    fr.onload = () => {
      const str = String(fr.result || '');
      const comma = str.indexOf(',');
      const meta = comma >= 0 ? str.slice(0, comma) : '';
      const base64 = comma >= 0 ? str.slice(comma + 1) : str;
      const m = meta.match(/data:([^;]+);base64/i);
      resolve({
        mimeType: m ? m[1] : file.type || 'image/png',
        base64,
      });
    };
    fr.readAsDataURL(file);
  });
}

function decodeDataUrlToCanvas(
  rawDataUrl: string,
  maxDim = 2048,
  preserveAlpha = false
): Promise<DecodedBrowserCanvas> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('AI가 생성한 이미지 데이터를 해석하지 못했습니다.'));
    img.onload = () => {
      const rawW = img.naturalWidth || img.width || 1024;
      const rawH = img.naturalHeight || img.height || 1024;
      const sc = Math.min(1, maxDim / Math.max(rawW, rawH));
      const w = Math.max(120, Math.round(rawW * sc));
      const h = Math.max(120, Math.round(rawH * sc));

      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');
      if (!ctx) {
        reject(new Error('브라우저 그래픽 캔버스를 열지 못했습니다.'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (!preserveAlpha) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);

      const mimeType = preserveAlpha ? 'image/png' : 'image/jpeg';
      const dataUrl = preserveAlpha ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.94);
      const base64 = dataUrl.split(',')[1] || '';
      resolve({ canvas: cv, ctx, width: w, height: h, dataUrl, mimeType, base64 });
    };
    img.src = rawDataUrl;
  });
}

/* ═══════════════════════════════════════════════════════════════════════════
   Nano Banana v1beta 이미지 생성 API 호출 (멀티 모델 · 옵션 자동 폴백)
   ═══════════════════════════════════════════════════════════════════════════ */
async function callNanoBananaImageApi(params: {
  apiKey: string;
  prompt: string;
  aspectRatio: '3:4' | '4:3' | '1:1';
  resolution: NanoBananaResolution;
  requireTransparent: boolean;
  referenceImage?: { mimeType: string; base64: string } | null;
}): Promise<{ dataUrl: string; modelUsed: string }> {
  const { apiKey, prompt, aspectRatio, resolution, requireTransparent, referenceImage } = params;

  const parts: Array<Record<string, unknown>> = [];
  if (referenceImage && referenceImage.base64) {
    parts.push({
      inlineData: {
        mimeType: referenceImage.mimeType || 'image/png',
        data: referenceImage.base64,
      },
    });
  }
  parts.push({ text: prompt });

  let lastErrMsg = '';

  for (const modelId of NANO_BANANA_IMAGE_MODELS) {
    const supportsNativeBg = modelId === 'gemini-nano-banana-3';
    const supportsImageSize = modelId !== 'gemini-2.5-flash-image';

    const configCandidates: Array<Record<string, unknown>> = [];
    if (supportsNativeBg && requireTransparent) {
      configCandidates.push({
        responseModalities: ['IMAGE'],
        imageConfig: {
          aspectRatio,
          imageSize: resolution,
          background: 'transparent',
        },
      });
    }
    if (supportsImageSize) {
      configCandidates.push({
        responseModalities: ['IMAGE'],
        imageConfig: {
          aspectRatio,
          imageSize: resolution,
        },
      });
    }
    configCandidates.push({
      responseModalities: ['IMAGE'],
      imageConfig: {
        aspectRatio,
      },
    });

    for (const generationConfig of configCandidates) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelId
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig,
          }),
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => null);
          const msg = String(errJson?.error?.message || `HTTP ${res.status}`);
          lastErrMsg = msg;
          // API 키 권한 자체 오류(401/403 API key invalid)는 즉시 중단
          if (res.status === 401 || /API key not valid/i.test(msg)) {
            throw new Error('입력된 Gemini API 키가 유효하지 않습니다. API 키 설정을 확인해 주세요.');
          }
          // 해당 모델 미지원(404) 시 즉시 다음 모델로 이동
          if (res.status === 404 || /not found|not supported for generateContent/i.test(msg)) {
            break;
          }
          continue;
        }

        const data = await res.json();
        const candParts: Array<any> = data?.candidates?.[0]?.content?.parts || [];
        for (const p of candParts) {
          const inline = p?.inlineData || p?.inline_data;
          if (inline && typeof inline.data === 'string' && inline.data.length > 100) {
            const mime = inline.mimeType || inline.mime_type || 'image/png';
            return {
              dataUrl: `data:${mime};base64,${inline.data}`,
              modelUsed: modelId,
            };
          }
        }
      } catch (err: any) {
        if (err?.message?.includes('API 키가 유효하지 않습니다')) {
          throw err;
        }
        lastErrMsg = err?.message || String(err);
      }
    }
  }

  throw new Error(
    lastErrMsg
      ? `나노 바나나 이미지 생성 호출 실패: ${lastErrMsg}`
      : '나노 바나나 모델을 호출하지 못했습니다. 유료(Tier 1) 결제 연결 여부를 확인해 주세요.'
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   메인 POP (일반·구독 단품/세트) Vision 8대 입력칸 자동 배치 분석기
   ═══════════════════════════════════════════════════════════════════════════ */
const MAIN_ROLES: CustomFieldRole[] = [
  'branchName',
  'kicker',
  'headline',
  'modelInfo',
  'productStage',
  'basePrice',
  'finalPrice',
  'benefit',
];

function clamp01(n: number, min = 0.02, max = 0.95): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sampleRegionTextContrast(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rect: { x: number; y: number; w: number; h: number },
  role: CustomFieldRole
): { textColor: string; maskBgColor: string } {
  const px = Math.max(0, Math.min(w - 2, Math.round(rect.x * w)));
  const py = Math.max(0, Math.min(h - 2, Math.round(rect.y * h)));
  const pw = Math.max(2, Math.min(w - px, Math.round(rect.w * w)));
  const ph = Math.max(2, Math.min(h - py, Math.round(rect.h * h)));
  const data = ctx.getImageData(px, py, pw, ph).data;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const step = Math.max(4, Math.floor((pw * ph) / 140) * 4);
  for (let i = 0; i < data.length; i += step) {
    rSum += data[i];
    gSum += data[i + 1];
    bSum += data[i + 2];
    count++;
  }
  const avgR = count > 0 ? Math.round(rSum / count) : 255;
  const avgG = count > 0 ? Math.round(gSum / count) : 255;
  const avgB = count > 0 ? Math.round(bSum / count) : 255;
  const toHex = (v: number) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  const maskBgColor = `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`.toUpperCase();
  const lum = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;

  const textColor =
    role === 'finalPrice'
      ? lum < 0.48
        ? '#FDE047'
        : '#E60012'
      : lum < 0.48
      ? '#FFFFFF'
      : '#111827';
  return { textColor, maskBgColor };
}

function buildFallbackMainPosterZones(
  decoded: DecodedBrowserCanvas
): CustomPopFieldZone[] {
  const isWide = decoded.width / decoded.height > 1.18;
  const rawRects: Array<{
    role: CustomFieldRole;
    x: number;
    y: number;
    w: number;
    h: number;
    align: 'left' | 'center' | 'right';
  }> = isWide
    ? [
        { role: 'branchName', x: 0.05, y: 0.04, w: 0.34, h: 0.055, align: 'left' },
        { role: 'kicker', x: 0.05, y: 0.12, w: 0.42, h: 0.06, align: 'left' },
        { role: 'headline', x: 0.05, y: 0.2, w: 0.47, h: 0.19, align: 'left' },
        { role: 'modelInfo', x: 0.05, y: 0.42, w: 0.45, h: 0.085, align: 'left' },
        { role: 'productStage', x: 0.53, y: 0.1, w: 0.42, h: 0.8, align: 'center' },
        { role: 'basePrice', x: 0.05, y: 0.62, w: 0.36, h: 0.065, align: 'left' },
        { role: 'finalPrice', x: 0.05, y: 0.7, w: 0.46, h: 0.165, align: 'left' },
        { role: 'benefit', x: 0.05, y: 0.885, w: 0.47, h: 0.06, align: 'left' },
      ]
    : [
        { role: 'branchName', x: 0.07, y: 0.032, w: 0.46, h: 0.038, align: 'left' },
        { role: 'kicker', x: 0.08, y: 0.082, w: 0.84, h: 0.044, align: 'center' },
        { role: 'headline', x: 0.07, y: 0.138, w: 0.86, h: 0.12, align: 'center' },
        { role: 'modelInfo', x: 0.09, y: 0.27, w: 0.82, h: 0.052, align: 'center' },
        { role: 'productStage', x: 0.11, y: 0.335, w: 0.78, h: 0.385, align: 'center' },
        { role: 'basePrice', x: 0.08, y: 0.745, w: 0.84, h: 0.048, align: 'center' },
        { role: 'finalPrice', x: 0.08, y: 0.798, w: 0.84, h: 0.1, align: 'center' },
        { role: 'benefit', x: 0.08, y: 0.908, w: 0.84, h: 0.048, align: 'center' },
      ];

  return rawRects.map((r) => {
    const sampled = sampleRegionTextContrast(decoded.ctx, decoded.width, decoded.height, r, r.role);
    return {
      ...r,
      textColor: sampled.textColor,
      maskBgColor: sampled.maskBgColor,
      fontScale: 1,
    };
  });
}

async function detectMainPosterZonesWithVision(
  apiKey: string,
  decoded: DecodedBrowserCanvas
): Promise<{ zones: CustomPopFieldZone[]; suggestedTitle?: string }> {
  const fallback = buildFallbackMainPosterZones(decoded);
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      '방금 생성된 가전 매장 POP 배경 아트워크 이미지를 분석하여 8개 텍스트·제품 레이어가 올라갈 가장 조화로운 위치(0.0~1.0 비율)와 가독성 높은 HEX 글자색을 JSON으로만 반환하세요.',
      'role 목록: branchName, kicker, headline, modelInfo, productStage(중앙 단상·무대), basePrice, finalPrice(하단 가격 티켓·박스 안), benefit.',
      '{"suggestedTitle":"10자 이내 한국어 시안명","zones":[{"role":"headline","x":0.07,"y":0.13,"w":0.86,"h":0.12,"align":"center","textColor":"#FFFFFF"}]}',
    ].join('\n');

    for (const mName of GEMINI_MODELS) {
      try {
        const res = await ai.models.generateContent({
          model: mName,
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: decoded.mimeType, data: decoded.base64 } },
                { text: prompt },
              ],
            },
          ],
          config: buildGeminiFastConfig(mName, { maxOutputTokens: 1200 }),
        });
        const raw = String(res.text || '');
        const s = raw.indexOf('{');
        const e = raw.lastIndexOf('}');
        if (s < 0 || e <= s) continue;
        const parsed = JSON.parse(raw.slice(s, e + 1));
        if (!Array.isArray(parsed?.zones) || parsed.zones.length < 4) continue;

        const map = new Map<CustomFieldRole, CustomPopFieldZone>();
        for (const fz of fallback) map.set(fz.role, fz);

        for (const z of parsed.zones) {
          const role = z?.role as CustomFieldRole;
          if (!MAIN_ROLES.includes(role)) continue;
          const fb = map.get(role)!;
          const rect = {
            x: clamp01(Number(z.x ?? fb.x), 0.02, 0.9),
            y: clamp01(Number(z.y ?? fb.y), 0.02, 0.93),
            w: clamp01(Number(z.w ?? fb.w), 0.16, 0.94),
            h: clamp01(Number(z.h ?? fb.h), 0.035, 0.72),
          };
          if (rect.x + rect.w > 0.98) rect.w = Math.max(0.16, 0.98 - rect.x);
          if (rect.y + rect.h > 0.98) rect.h = Math.max(0.035, 0.98 - rect.y);

          const sampled = sampleRegionTextContrast(
            decoded.ctx,
            decoded.width,
            decoded.height,
            rect,
            role
          );
          const validAlign =
            z.align === 'left' || z.align === 'center' || z.align === 'right'
              ? z.align
              : fb.align;
          map.set(role, {
            role,
            ...rect,
            align: validAlign,
            textColor: sampled.textColor,
            maskBgColor: sampled.maskBgColor,
            fontScale: 1,
          });
        }
        return {
          zones: MAIN_ROLES.map((r) => map.get(r)!),
          suggestedTitle:
            typeof parsed.suggestedTitle === 'string' ? parsed.suggestedTitle.trim() : undefined,
        };
      } catch {
        // try next model
      }
    }
  } catch {
    // fallback below
  }
  return { zones: fallback };
}

/* ═══════════════════════════════════════════════════════════════════════════
   설명형 자유 캔버스 Vision 구획 자동 매핑기
   ═══════════════════════════════════════════════════════════════════════════ */
async function detectExplainFreeCanvasZonesWithVision(params: {
  apiKey: string;
  decoded: DecodedBrowserCanvas;
  blockCount: number;
  isDieCut: boolean;
  preferredCardStyle: CustomExplainCardStyle;
}): Promise<{
  blockZones: CustomExplainCanvasZone[];
  suggestedTitle?: string;
}> {
  const { apiKey, decoded, blockCount, isDieCut, preferredCardStyle } = params;
  const fallback = buildDefaultExplainCanvasZones(blockCount, isDieCut, preferredCardStyle);
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      `이 설명형 POP 배경 아트보드 위에 ${blockCount}개의 설명 블록 카드(slotIndex 0 ~ ${
        blockCount - 1
      })를 겹치지 않고 가장 감각적으로 배치할 영역 좌표(x, y, w, h: 0.0~1.0 비율, rotateDeg: -2.5~2.5)를 JSON으로만 출력하세요.`,
      'slotIndex 0은 메인 헤드라인 배너이며, 배경의 핵심 장식물을 가리지 않으면서 시각적 균형이 맞도록 배치하세요.',
      '{"suggestedTitle":"10자 이내 한국어 스타일명","blockZones":[{"slotIndex":0,"x":0.06,"y":0.06,"w":0.88,"h":0.19,"rotateDeg":0}]}',
    ].join('\n');

    for (const mName of GEMINI_MODELS) {
      try {
        const res = await ai.models.generateContent({
          model: mName,
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: decoded.mimeType, data: decoded.base64 } },
                { text: prompt },
              ],
            },
          ],
          config: buildGeminiFastConfig(mName, { maxOutputTokens: 1000 }),
        });
        const raw = String(res.text || '');
        const s = raw.indexOf('{');
        const e = raw.lastIndexOf('}');
        if (s < 0 || e <= s) continue;
        const parsed = JSON.parse(raw.slice(s, e + 1));
        if (!Array.isArray(parsed?.blockZones) || parsed.blockZones.length < 1) continue;

        const merged = fallback.map((fb) => {
          const hit = parsed.blockZones.find((z: any) => Number(z?.slotIndex) === fb.slotIndex);
          if (!hit) return fb;
          const x = clamp01(Number(hit.x ?? fb.x), isDieCut ? 0.09 : 0.03, 0.65);
          const y = clamp01(Number(hit.y ?? fb.y), isDieCut ? 0.07 : 0.03, 0.88);
          let w = clamp01(Number(hit.w ?? fb.w), 0.34, isDieCut ? 0.84 : 0.94);
          let h = clamp01(Number(hit.h ?? fb.h), 0.08, 0.55);
          if (x + w > 0.97) w = Math.max(0.32, 0.97 - x);
          if (y + h > 0.97) h = Math.max(0.08, 0.97 - y);
          const rot = Number.isFinite(Number(hit.rotateDeg))
            ? Math.max(-4, Math.min(4, Number(hit.rotateDeg)))
            : fb.rotateDeg || 0;
          return {
            slotIndex: fb.slotIndex,
            x: Number(x.toFixed(4)),
            y: Number(y.toFixed(4)),
            w: Number(w.toFixed(4)),
            h: Number(h.toFixed(4)),
            rotateDeg: Number(rot.toFixed(2)),
            cardStyle: preferredCardStyle,
          };
        });

        return {
          blockZones: merged,
          suggestedTitle:
            typeof parsed.suggestedTitle === 'string' ? parsed.suggestedTitle.trim() : undefined,
        };
      } catch {
        // try next model
      }
    }
  } catch {
    // fallback below
  }
  return { blockZones: fallback };
}

/* ═══════════════════════════════════════════════════════════════════════════
   통합 메인 엔트리: 나노 바나나 새 POP 디자인 시안 창조 & IndexedDB 영구 등록
   ═══════════════════════════════════════════════════════════════════════════ */
export interface GenerateNewAiPopDesignParams {
  renderKind: CustomPopRenderKind;
  activeCategory: PopPrimaryCategory;
  userPrompt: string;
  customTitle?: string;
  resolution?: NanoBananaResolution;
  orientation?: 'portrait' | 'landscape';
  referenceFile?: File | null;
  /** 일반·구독 형제 카테고리 시안 목록에 동시 등록 여부 (기본 true) */
  shareAcrossSaleAndSub?: boolean;
  /** 설명형 자유 캔버스 전용: 네모 틀 없는 외곽 다이컷 칼선 보드 여부 */
  isDieCutCanvas?: boolean;
  /** 설명형 자유 캔버스 전용: 블록 카드 표면 스타일 */
  explainCardStyle?: CustomExplainCardStyle;
  /** 설명형 현재 블록 수 (좌표 매핑 기준) */
  explainBlockCount?: number;
  /** 커팅 POP 창조 세부 모드: 'auto'(프롬프트 자동 감지) | 'typo_only'(뒷배경 ZERO 순수 글자 벡터 컷팅) | 'artwork_emblem'(나노 바나나 입체 오브제 컷팅) */
  cuttingSubMode?: CuttingAiSubMode;
}

export async function generateNewAiPopDesignTemplate(
  params: GenerateNewAiPopDesignParams
): Promise<{
  template: CustomPopTemplateDef;
  modelUsed: string;
  summary: string;
}> {
  const {
    renderKind,
    activeCategory,
    userPrompt,
    customTitle,
    resolution = '1K',
    orientation = 'portrait',
    referenceFile,
    shareAcrossSaleAndSub = true,
    isDieCutCanvas = false,
    explainCardStyle = 'glass_light',
    explainBlockCount = 4,
    cuttingSubMode = 'auto',
  } = params;

  const trimmedPrompt = String(userPrompt || '').trim();
  if (!trimmedPrompt && !referenceFile) {
    throw new Error('창조할 시안의 디자인 분위기나 모양 설명을 한 줄 이상 입력해 주세요.');
  }

  const apiKey = await ensureEffectiveGeminiApiKey();

  // ★ [핵심 혁신] 커팅 POP에서 "뒷배경 없이 글자 위주 타이포그래피 컷팅" 의도일 때는
  // 어두운 엠블럼 배경 이미지를 억지로 그리지 않고, 100% 배경 없는 초선명 3D 벡터 타이포 다이컷 레시피를 설계!
  const resolvedCuttingMode =
    renderKind === 'cutting_diecut' && !referenceFile
      ? detectCuttingCreationIntent(trimmedPrompt, cuttingSubMode)
      : 'artwork_emblem';

  if (renderKind === 'cutting_diecut' && resolvedCuttingMode === 'typo_only') {
    const newTypoId: `custom_${string}` = `custom_ai_typo_${Date.now().toString(36)}`;
    const { recipe, resolvedTitle, sampleWord, modelUsed } =
      await designVectorTypoCuttingTemplateWithAi({
        apiKey: apiKey || null,
        userPrompt: trimmedPrompt || '뒷배경 없는 입체 타이포그래피 컷팅 스타일',
        customTitle,
      });

    const previewSvgUrl = buildTypoCuttingPreviewSvgDataUrl(
      recipe,
      sampleWord,
      resolvedTitle.toUpperCase()
    );

    const cuttingMeta: CustomCuttingDieCutMeta = {
      cutlineSvgPath: '',
      cuttingMode: 'typo_only',
      typoRecipe: recipe,
      marginStrokePx: recipe.stickerMarginPx,
      heroTextColor: recipe.heroFillStart,
      heroStrokeColor: recipe.keylineColor,
      ribbonBgColor: recipe.ribbonBgColor,
      ribbonTextColor: recipe.ribbonTextColor,
    };

    const template: CustomPopTemplateDef = {
      id: newTypoId,
      tpl: 'edge_cutting',
      renderKind: 'cutting_diecut',
      targetCategories: ['cutting'],
      aiPromptUsed: trimmedPrompt,
      aiModelUsed: modelUsed,
      cuttingMeta,
      title: resolvedTitle,
      badge: '★ AI 순수타이포 · 배경ZERO',
      desc: `뒷배경 없이 글자 윤곽선을 따라 ✂ 칼선이 살아 움직이는 초선명 벡터 타이포 시안 (${trimmedPrompt.slice(0, 24)})`,
      bgImageDataUrl: previewSvgUrl,
      aspect: Number((460 / 368).toFixed(4)),
      zones: [],
      maskSampleText: false,
      createdAt: Date.now(),
    };

    await saveCustomPopTemplate(template);
    return {
      template,
      modelUsed,
      summary: `뒷배경 ZERO 순수 글자 컷팅 시안 「${template.title}」을 시안 목록에 추가했습니다! 입력하시는 모든 글자 모양대로 ✂ 칼선이 자동 생성됩니다.`,
    };
  }

  if (!apiKey) {
    throw new Error(
      'Gemini API 키가 설정되어 있지 않습니다. 상단 관리자/AI 키 설정에서 유료(Tier 1) API 키를 먼저 등록해 주세요.'
    );
  }

  const refPayload = referenceFile ? await loadFileAsBase64(referenceFile) : null;
  const fullPrompt = buildNanoBananaDesignPrompt({
    renderKind,
    category: activeCategory,
    userPrompt: trimmedPrompt || '백화점 플래그십 프리미엄 가전 매장 시그니처 아트워크',
    isDieCutCanvas,
  });

  const aspectRatio: '3:4' | '4:3' =
    renderKind === 'cutting_diecut'
      ? '4:3'
      : orientation === 'landscape'
      ? '4:3'
      : '3:4';

  const requireTransparent =
    renderKind === 'cutting_diecut' || (renderKind === 'explain_canvas' && isDieCutCanvas);

  const { dataUrl: rawAiDataUrl, modelUsed } = await callNanoBananaImageApi({
    apiKey,
    prompt: fullPrompt,
    aspectRatio,
    resolution,
    requireTransparent,
    referenceImage: refPayload,
  });

  const newId: `custom_${string}` = `custom_ai_${Date.now().toString(36)}`;
  const tpl = resolveMasterTplForCreator(renderKind, activeCategory);

  /* ── 1) 커팅 POP 투명 다이컷 + 자동 칼선 시안 빌드 ── */
  if (renderKind === 'cutting_diecut') {
    const decoded = await decodeDataUrlToCanvas(rawAiDataUrl, 1100, true);
    const rawImgData = decoded.ctx.getImageData(0, 0, decoded.width, decoded.height);
    const { cleanedRgba } = purifyExteriorBackgroundAlpha(
      rawImgData.data,
      decoded.width,
      decoded.height
    );

    // 920 x 736 (viewBox 460 x 368 의 2x Retina) 정규화 투명 캔버스에 여백 맞춰 중앙 정렬
    let minX = decoded.width;
    let minY = decoded.height;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < decoded.height; y++) {
      for (let x = 0; x < decoded.width; x++) {
        if (cleanedRgba[(y * decoded.width + x) * 4 + 3] >= 28) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    const cleanImgData = new ImageData(new Uint8ClampedArray(cleanedRgba), decoded.width, decoded.height);
    decoded.ctx.putImageData(cleanImgData, 0, 0);

    const normW = 920;
    const normH = 736;
    const normCv = document.createElement('canvas');
    normCv.width = normW;
    normCv.height = normH;
    const normCtx = normCv.getContext('2d')!;
    normCtx.clearRect(0, 0, normW, normH);

    const cropW = maxX > minX + 16 ? maxX - minX + 1 : decoded.width;
    const cropH = maxY > minY + 16 ? maxY - minY + 1 : decoded.height;
    const sx = maxX > minX + 16 ? minX : 0;
    const sy = maxY > minY + 16 ? minY : 0;

    // 바깥 칼선과 흰 코팅 테두리가 잘리지 않도록 84% 안전 영역 안에 배치
    const fitScale = Math.min((normW * 0.84) / cropW, (normH * 0.84) / cropH);
    const drawW = Math.round(cropW * fitScale);
    const drawH = Math.round(cropH * fitScale);
    const drawX = Math.round((normW - drawW) / 2);
    const drawY = Math.round((normH - drawH) / 2);
    normCtx.imageSmoothingEnabled = true;
    normCtx.imageSmoothingQuality = 'high';
    normCtx.drawImage(decoded.canvas, sx, sy, cropW, cropH, drawX, drawY, drawW, drawH);

    const normRgba = normCtx.getImageData(0, 0, normW, normH).data;

    // 115 x 92 다운샘플 알파 그리드로 viewBox(460 x 368) 외곽 오림 칼선 SVG Path 추출
    const gridW = 115;
    const gridH = 92;
    const alphaGrid = new Uint8Array(gridW * gridH);
    for (let gy = 0; gy < gridH; gy++) {
      const py = Math.min(normH - 1, Math.floor(((gy + 0.5) / gridH) * normH));
      for (let gx = 0; gx < gridW; gx++) {
        const px = Math.min(normW - 1, Math.floor(((gx + 0.5) / gridW) * normW));
        alphaGrid[gy * gridW + gx] = normRgba[(py * normW + px) * 4 + 3];
      }
    }

    const { cutlineSvgPath } = traceAlphaSilhouetteToSvgPath(alphaGrid, gridW, gridH, 460, 368, 4);
    const contrast = sampleCentralContrastPalette(normRgba, normW, normH);

    const cuttingMeta: CustomCuttingDieCutMeta = {
      cutlineSvgPath,
      marginStrokePx: 14,
      kickerCenterY: 0.21,
      heroCenterY: 0.54,
      subCenterY: 0.85,
      ...contrast,
    };

    const resolvedTitle =
      customTitle?.trim() ||
      trimmedPrompt.slice(0, 16) ||
      'AI 투명 다이컷 시안';

    const template: CustomPopTemplateDef = {
      id: newId,
      tpl: 'edge_cutting',
      renderKind: 'cutting_diecut',
      targetCategories: ['cutting'],
      aiPromptUsed: trimmedPrompt,
      aiModelUsed: modelUsed,
      cuttingMeta,
      title: resolvedTitle,
      badge: '★ AI 창조 · 투명다이컷',
      desc: `나노 바나나 투명 다이컷 + 자동 ✂ 칼선 시안 (${trimmedPrompt.slice(0, 26)})`,
      bgImageDataUrl: normCv.toDataURL('image/png'),
      aspect: Number((460 / 368).toFixed(4)),
      zones: [],
      maskSampleText: false,
      createdAt: Date.now(),
    };

    await saveCustomPopTemplate(template);
    return {
      template,
      modelUsed,
      summary: `새 커팅 다이컷 시안 「${template.title}」(투명 배경 + 자동 ✂ 오림칼선)을 시안 목록에 추가했습니다!`,
    };
  }

  /* ── 2) 설명형 POP 완전 자유 캔버스 스타일 빌드 ── */
  if (renderKind === 'explain_canvas') {
    const decoded = await decodeDataUrlToCanvas(
      rawAiDataUrl,
      resolution === '2K' ? 2048 : 1440,
      isDieCutCanvas
    );

    let finalBgDataUrl = decoded.dataUrl;
    let outerCutlinePath1000: string | undefined;

    if (isDieCutCanvas) {
      const rawData = decoded.ctx.getImageData(0, 0, decoded.width, decoded.height);
      const { cleanedRgba } = purifyExteriorBackgroundAlpha(
        rawData.data,
        decoded.width,
        decoded.height
      );
      decoded.ctx.putImageData(
        new ImageData(new Uint8ClampedArray(cleanedRgba), decoded.width, decoded.height),
        0,
        0
      );
      finalBgDataUrl = decoded.canvas.toDataURL('image/png');

      const gW = 100;
      const gH = 130;
      const aGrid = new Uint8Array(gW * gH);
      for (let gy = 0; gy < gH; gy++) {
        const py = Math.min(decoded.height - 1, Math.floor(((gy + 0.5) / gH) * decoded.height));
        for (let gx = 0; gx < gW; gx++) {
          const px = Math.min(decoded.width - 1, Math.floor(((gx + 0.5) / gW) * decoded.width));
          aGrid[gy * gW + gx] = cleanedRgba[(py * decoded.width + px) * 4 + 3];
        }
      }
      outerCutlinePath1000 = traceAlphaSilhouetteToSvgPath(aGrid, gW, gH, 1000, 1000, 3)
        .cutlineSvgPath;
    }

    const resolvedExplainCardStyle: CustomExplainCardStyle =
      explainCardStyle === 'glass_light' &&
      /글자\s*만|글자\s*위주|타이포|타포|무박스|박스\s*없|틀\s*없/i.test(trimmedPrompt)
        ? 'pure_transparent'
        : explainCardStyle;

    // 캔버스 평균 밝기 샘플링 (무박스 순수타이포 모드에서도 다크/라이트 배경 대비 100% 보장)
    const centerSample = sampleRegionTextContrast(
      decoded.ctx,
      decoded.width,
      decoded.height,
      { x: 0.15, y: 0.15, w: 0.7, h: 0.7 },
      'headline'
    );
    const isDarkCanvas = centerSample.textColor === '#FFFFFF';

    const { blockZones, suggestedTitle } = await detectExplainFreeCanvasZonesWithVision({
      apiKey,
      decoded,
      blockCount: Math.max(1, Math.min(8, explainBlockCount)),
      isDieCut: isDieCutCanvas,
      preferredCardStyle: resolvedExplainCardStyle,
    });

    const explainMeta: CustomExplainCanvasMeta = {
      blockZones,
      outerCutlinePath1000,
      isDieCutCanvas,
      isDarkCanvas,
      defaultCardStyle: resolvedExplainCardStyle,
    };

    const resolvedTitle =
      customTitle?.trim() ||
      suggestedTitle?.slice(0, 18) ||
      trimmedPrompt.slice(0, 16) ||
      'AI 자유 캔버스 시안';

    const template: CustomPopTemplateDef = {
      id: newId,
      tpl: 'solution_exp',
      renderKind: 'explain_canvas',
      targetCategories: ['explain'],
      aiPromptUsed: trimmedPrompt,
      aiModelUsed: modelUsed,
      explainMeta,
      title: resolvedTitle,
      badge: isDieCutCanvas ? '★ AI 자유다이컷 캔버스' : '★ AI 자유창조 캔버스',
      desc: `나노 바나나 자유 스타일 아트보드 (${trimmedPrompt.slice(0, 28)})`,
      bgImageDataUrl: finalBgDataUrl,
      aspect: Number((decoded.width / decoded.height).toFixed(4)),
      zones: [],
      maskSampleText: false,
      createdAt: Date.now(),
    };

    await saveCustomPopTemplate(template);
    return {
      template,
      modelUsed,
      summary: `설명형 새 자유 스타일 「${template.title}」을 창조해 시안 목록에 추가했습니다! 블록을 드래그해 위치를 옮길 수도 있습니다.`,
    };
  }

  /* ── 3) 일반 · 구독(단품/세트) 메인 POP 새 시안 빌드 ── */
  const decoded = await decodeDataUrlToCanvas(
    rawAiDataUrl,
    resolution === '2K' ? 2048 : 1440,
    false
  );
  const { zones, suggestedTitle } = await detectMainPosterZonesWithVision(apiKey, decoded);

  const isSetCat = activeCategory === 'general_set' || activeCategory === 'sub_set';
  const targetCategories: PopPrimaryCategory[] = shareAcrossSaleAndSub
    ? isSetCat
      ? ['general_set', 'sub_set']
      : ['general_single', 'sub_single']
    : [
        activeCategory === 'compare' ||
        activeCategory === 'cutting' ||
        activeCategory === 'explain'
          ? 'general_single'
          : activeCategory,
      ];

  const resolvedTitle =
    customTitle?.trim() ||
    suggestedTitle?.slice(0, 18) ||
    trimmedPrompt.slice(0, 16) ||
    'AI 창조 메인 시안';

  const template: CustomPopTemplateDef = {
    id: newId,
    tpl,
    renderKind: 'main_poster',
    targetCategories,
    aiPromptUsed: trimmedPrompt,
    aiModelUsed: modelUsed,
    title: resolvedTitle,
    badge: isSetCat ? '★ AI 창조 · 세트시안' : '★ AI 창조 · 메인시안',
    desc: `나노 바나나 창조 배경 + 8대 입력칸 자동 매핑 (${trimmedPrompt.slice(0, 26)})`,
    bgImageDataUrl: decoded.dataUrl,
    aspect: Number((decoded.width / decoded.height).toFixed(4)),
    zones,
    maskSampleText: false,
    createdAt: Date.now(),
  };

  await saveCustomPopTemplate(template);
  return {
    template,
    modelUsed,
    summary: `새 메인 POP 시안 「${template.title}」을 창조해 1단계 시안 목록에 등록했습니다!`,
  };
}


/**
 * 설명형 POP 내부 비주얼 블록(free_visual_media)용 나노 바나나 일러스트·화보 에셋 생성기
 */
export async function generateExplainInlineVisualWithNanoBanana(params: {
  visualPrompt: string;
  orientation?: 'portrait' | 'landscape';
}): Promise<{ dataUrl: string; modelUsed: string }> {
  const apiKey = await ensureEffectiveGeminiApiKey();
  if (!apiKey) {
    throw new Error('Gemini API 키가 설정되어 있지 않습니다.');
  }
  const clean = String(params.visualPrompt || '').trim() || '프리미엄 가전 라이프스타일 쇼룸 일러스트';
  const prompt = [
    'Create a high-end editorial visual illustration or studio product-scene photograph for a Korean flagship home-appliance retail poster.',
    `Visual subject requested: "${clean}".`,
    'CRITICAL RULES: ZERO text, ZERO Korean/English letters, ZERO numbers, ZERO watermarks anywhere in the image. Crisp 300 DPI lighting, clean modern composition.',
  ].join('\n');
  return callNanoBananaImageApi({
    apiKey,
    prompt,
    aspectRatio: params.orientation === 'landscape' ? '4:3' : '3:4',
    resolution: '1K',
    requireTransparent: false,
  });
}
