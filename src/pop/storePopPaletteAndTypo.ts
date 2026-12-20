import type React from 'react';

/**
 * 4대 AI 감성 조색 무드 ('pop_trend' 포함 + 기존 'stone' | 'objet' | 'impact' 완벽 하위호환)
 */
export type PopInteriorMood = 'stone' | 'objet' | 'impact' | 'pop_trend';

export type PopTypoStyle = 'modern' | 'marker' | 'impact' | 'editorial';

/**
 * v130 디자이너 색채학 조화 규칙 (5대 플래그십 리테일 VMD 컬러 하모니)
 */
export type PopColorHarmonyRule =
  | 'split_comp'
  | 'tonal_luxe'
  | 'analogous_atelier'
  | 'triadic_vmd'
  | 'noir_jewel';

export const POP_HARMONY_RULE_META: Record<
  PopColorHarmonyRule,
  { badge: string; shortDesc: string }
> = {
  split_comp: {
    badge: '60·30·10 분할보색',
    shortDesc: '차분한 브랜드 앵커와 고주목 가격 포컬이 색채학 분할보색 각도로 선명하게 대비됩니다.',
  },
  tonal_luxe: {
    badge: '톤온톤 아틀리에',
    shortDesc: '동일 색상 계열의 명도·채도 층위만으로 백화점 갤러리급 기품을 완성합니다.',
  },
  analogous_atelier: {
    badge: '인접색 부티크',
    shortDesc: '종이 질감 바탕부터 헤더·포컬까지 35° 인접 색온도로 따뜻하고 고급스럽게 감쌉니다.',
  },
  triadic_vmd: {
    badge: '트라이어드 VMD',
    shortDesc: '네이비·크림슨·샴페인 골드 등 플래그십 리테일 표준 3각 균형으로 신뢰와 주목도를 동시에 잡습니다.',
  },
  noir_jewel: {
    badge: '느와르 쥬얼 대비',
    shortDesc: '깊이 있는 저채도 다크 무대 위에 24K 골드·시안 쥬얼 포컬을 띄워 프리미엄 가전을 부각합니다.',
  },
};

/**
 * 대한민국 인기 한글 디스플레이·본문 서체 14종 카탈로그
 */
export type PopFontFamilyId =
  | 'pretendard'
  | 'gmarket'
  | 'cafe24_surround'
  | 'bagel_fat'
  | 'gasoek'
  | 'black_han'
  | 'do_hyeon'
  | 'jua'
  | 'noto_sans'
  | 'ibm_plex'
  | 'noto_serif'
  | 'gowun_batang'
  | 'gaegu'
  | 'nanum_pen';

export interface PopFontCatalogItem {
  id: PopFontFamilyId;
  name: string;
  badge: string;
  cssFamily: string;
  singleWeight?: boolean;
}

export const POP_FONT_CATALOG: readonly PopFontCatalogItem[] = [
  {
    id: 'pretendard',
    name: '프리텐다드 (모던 표준)',
    badge: '가독성 1위 · 전 굵기',
    cssFamily: "'Pretendard Variable', 'Pretendard', -apple-system, sans-serif",
  },
  {
    id: 'gmarket',
    name: '지마켓 산스 (가전·유통 1위)',
    badge: '세련된 쇼핑몰·쇼카드',
    cssFamily: "'GmarketSans', 'Pretendard Variable', sans-serif",
  },
  {
    id: 'cafe24_surround',
    name: '카페24 써라운드 (팝아트·커팅)',
    badge: '입체 둥근 팝아트 1위',
    cssFamily: "'Cafe24Ssurround', 'Jua', 'Pretendard Variable', sans-serif",
    singleWeight: true,
  },
  {
    id: 'bagel_fat',
    name: '베이글팻 원 (벌룬 팝아트)',
    badge: '트렌디 볼륨 타이포',
    cssFamily: "'Bagel Fat One', 'Cafe24Ssurround', cursive, sans-serif",
    singleWeight: true,
  },
  {
    id: 'gasoek',
    name: '가석체 (초강력 헤비 임팩트)',
    badge: '원거리 시선 강탈',
    cssFamily: "'Gasoek One', 'Black Han Sans', sans-serif",
    singleWeight: true,
  },
  {
    id: 'black_han',
    name: '블랙한산스 (극태 포스터)',
    badge: '행사 타이틀 정석',
    cssFamily: "'Black Han Sans', 'Pretendard Variable', sans-serif",
    singleWeight: true,
  },
  {
    id: 'do_hyeon',
    name: '배민 도현체 (깔끔 간판고딕)',
    badge: '단단하고 또렷한 고딕',
    cssFamily: "'Do Hyeon', 'Pretendard Variable', sans-serif",
    singleWeight: true,
  },
  {
    id: 'jua',
    name: '배민 주아체 (친근 라운드)',
    badge: '부드러운 붓터치',
    cssFamily: "'Jua', 'Pretendard Variable', sans-serif",
    singleWeight: true,
  },
  {
    id: 'noto_sans',
    name: '본고딕 Noto Sans (정통 고딕)',
    badge: '300~900 정밀 굵기',
    cssFamily: "'Noto Sans KR', 'Pretendard Variable', sans-serif",
  },
  {
    id: 'ibm_plex',
    name: 'IBM 플렉스 (테크·스펙 비교)',
    badge: '스펙표·숫자 정밀도',
    cssFamily: "'IBM Plex Sans KR', 'Inter', 'Pretendard Variable', sans-serif",
  },
  {
    id: 'noto_serif',
    name: '본명조 Noto Serif (백화점 화보)',
    badge: '기품 있는 백화점 명조',
    cssFamily: "'Noto Serif KR', 'Gowun Batang', Georgia, serif",
  },
  {
    id: 'gowun_batang',
    name: '고운바탕 (혼수·보증 에디토리얼)',
    badge: '웨딩·입주·진열보증',
    cssFamily: "'Gowun Batang', 'Noto Serif KR', serif",
  },
  {
    id: 'gaegu',
    name: '유성매직 마카체 (손글씨 특가)',
    badge: '현장 매직 손글씨',
    cssFamily: "'Gaegu', 'Pretendard Variable', cursive, sans-serif",
  },
  {
    id: 'nanum_pen',
    name: '나눔 손글씨 펜체 (감성 필기)',
    badge: '자연스러운 수기 메모',
    cssFamily: "'Nanum Pen Script', 'Gaegu', cursive, sans-serif",
    singleWeight: true,
  },
];

export function getPopFontMetaById(fontId?: string | null): PopFontCatalogItem {
  return POP_FONT_CATALOG.find((f) => f.id === fontId) || POP_FONT_CATALOG[0];
}

/**
 * 위→아래 섹터별 개별 글꼴·크기·굵기·색상 제어 키
 */
export type PopSectorKey =
  | 'kicker'
  | 'headline'
  | 'subhead'
  | 'model'
  | 'body'
  | 'priceLabel'
  | 'finalPrice'
  | 'benefit'
  | 'footer';

export interface SectorStyleOverride {
  fontId?: PopFontFamilyId;
  /** 기본 100(%) — 한계 없이 15% ~ 600% 자유 조절 */
  sizePct?: number;
  /** 100 ~ 900 전 구간 굵기 조절 */
  weight?: number;
  /** 개별 섹터 지정 글자색 (빈 문자열이면 팔레트 색상 사용) */
  color?: string;
}

export type PopSectorStylesMap = Partial<Record<PopSectorKey, SectorStyleOverride>>;

/**
 * 빈 공간에 자유롭게 추가·드래그 이동·크기 조절 가능한 자유 텍스트 박스
 */
export interface FreePopTextBox {
  id: string;
  text: string;
  /** 아트보드 가로 대비 중심 X (0.04 ~ 0.96) */
  x: number;
  /** 아트보드 세로 대비 중심 Y (0.04 ~ 0.96) */
  y: number;
  /** 아트보드 가로 대비 최대 폭 비율 (0.12 ~ 0.96) */
  w: number;
  /** 픽셀 글자 크기 (10 ~ 280px 무제한) */
  fontSizePx: number;
  fontId: PopFontFamilyId;
  fontWeight: number;
  color: string;
  /** 배경 칩 색상 (빈 문자열이면 투명) */
  bgColor: string;
  /** 테두리 색상 (빈 문자열이면 테두리 없음) */
  borderColor: string;
  borderRadiusPx: number;
  rotateDeg: number;
  align: 'left' | 'center' | 'right';
}

export function createDefaultFreeTextBox(
  index = 1,
  defaultColor = '#111827',
  defaultBg = '#FEF08A'
): FreePopTextBox {
  return {
    id: `ftxt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    text: index === 1 ? '오늘만 추가 특별 혜택!' : `추가 안내 문구 ${index}`,
    x: 0.5,
    y: Math.min(0.82, 0.24 + (index - 1) * 0.08),
    w: 0.54,
    fontSizePx: 30,
    fontId: 'gmarket',
    fontWeight: 700,
    color: defaultColor,
    bgColor: defaultBg,
    borderColor: '',
    borderRadiusPx: 14,
    rotateDeg: 0,
    align: 'center',
  };
}

export type PopColorSlotKey =
  | 'bgColor'
  | 'cardColor'
  | 'headerColor'
  | 'titleColor'
  | 'priceColor'
  | 'accentColor';

export interface CuratedPopPalette {
  id: string;
  mood: PopInteriorMood;
  name: string;
  desc: string;
  bgColor: string;
  cardColor: string;
  headerColor: string;
  titleColor: string;
  priceColor: string;
  accentColor: string;
  dark: boolean;
  harmonyRule?: PopColorHarmonyRule;
  contextTags?: readonly string[];
}

export interface PopColorConfig {
  overrideEnabled: boolean;
  mood: PopInteriorMood;
  paletteId: string;
  paletteName: string;
  bgColor: string;
  cardColor?: string;
  headerColor: string;
  titleColor: string;
  priceColor: string;
  accentColor: string;
  autoContrast: boolean;
  /** 사용자가 수동 컬러피커로 직접 찍은 슬롯은 자동 명도 보정이 덮어쓰지 않고 100% 그대로 반영 */
  manualSlots?: Partial<Record<PopColorSlotKey, boolean>>;
  /** v130: 잠금(🔒) 지정된 슬롯은 AI 배색 변경 시에도 고정된 채 나머지 슬롯만 조화롭게 재설계 */
  lockedSlots?: Partial<Record<PopColorSlotKey, boolean>>;
  /** v130: 적용된 색채학 조화 배지 (예: '60·30·10 분할보색', '톤온톤 아틀리에') */
  harmonyBadge?: string;
  /** v130: 수석 아트디렉터 배색 의도 1줄 코멘트 */
  designerNote?: string;
}

export interface PopTypoConfig {
  style: PopTypoStyle;
  fontId?: PopFontFamilyId;
  numberFontId?: PopFontFamilyId;
  /** 제한 해제: 0.15 ~ 6.0 */
  titleScale: number;
  /** 제한 해제: 0.15 ~ 6.0 */
  priceScale: number;
  headlineWeight?: number;
  bodyWeight?: number;
}

export interface SavedUserPopPalette {
  id: string;
  name: string;
  mood: PopInteriorMood;
  bgColor: string;
  cardColor?: string;
  headerColor: string;
  titleColor: string;
  priceColor: string;
  accentColor: string;
  createdAt: number;
  harmonyBadge?: string;
  designerNote?: string;
}

export const SAVED_POP_PALETTES_STORAGE_KEY = 'himart_store_pop_saved_palettes_v1';

/**
 * 4대 디자이너 무드 채널 정의
 */
export const POP_INTERIOR_MOOD_OPTIONS: ReadonlyArray<{
  id: PopInteriorMood;
  label: string;
  shortLabel: string;
  badge: string;
  desc: string;
}> = [
  {
    id: 'stone',
    label: '럭셔리 다크 (느와르·쥬얼)',
    shortLabel: '럭셔리 느와르',
    badge: '오닉스 · 24K골드 · 시안',
    desc: '깊이 있는 저채도 다크 월 위에서 샴페인 골드·사파이어 포컬이 보석처럼 살아나는 플래그십 다크 톤',
  },
  {
    id: 'objet',
    label: '백화점 아틀리에 (오브제·비스포크)',
    shortLabel: '백화점 아틀리에',
    badge: '알라바스터 · 세이지 · 모카',
    desc: '종이 질감 언더톤 여백과 정제된 단일 브랜드 앵커로 가전 실물 색감을 살리는 에디토리얼 톤',
  },
  {
    id: 'impact',
    label: '하이임팩트 VMD (고전환 세일즈)',
    shortLabel: '하이임팩트 특가',
    badge: '시그니처 레드 · 임페리얼 네이비',
    desc: '촌스러운 난색 충돌 없이 60:30:10 고대비 색채 설계로 8m 밖 시선을 단번에 세우는 세일즈 톤',
  },
  {
    id: 'pop_trend',
    label: '시즌 에디토리얼 (팝업·트렌드)',
    shortLabel: '시즌 에디토리얼',
    badge: '성수 아틀리에 · 웨딩 · 쿨링',
    desc: '계절감과 트렌디한 팝업 스토어 감성을 색온도 균형으로 풀어낸 감각적 에디토리얼 톤',
  },
];

export const POP_TYPO_STYLE_OPTIONS: ReadonlyArray<{
  id: PopTypoStyle;
  defaultFontId: PopFontFamilyId;
  label: string;
  shortLabel: string;
  fontFamilyHeadline: string;
  fontFamilyNumber: string;
  desc: string;
}> = [
  {
    id: 'modern',
    defaultFontId: 'pretendard',
    label: '스위스 극태 모던',
    shortLabel: '모던 고딕',
    fontFamilyHeadline: "'Pretendard Variable', 'Pretendard', -apple-system, sans-serif",
    fontFamilyNumber: "'Inter', 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif",
    desc: '백화점 갤러리·애플 키아트 감성의 고밀도 산세리프',
  },
  {
    id: 'impact',
    defaultFontId: 'black_han',
    label: '임팩트 블랙 포스터',
    shortLabel: '임팩트 극태',
    fontFamilyHeadline: "'Black Han Sans', 'Gasoek One', 'Pretendard Variable', sans-serif",
    fontFamilyNumber: "'Inter', 'Black Han Sans', sans-serif",
    desc: '원거리 시인성을 극대화하는 초극태 디스플레이 서체',
  },
  {
    id: 'marker',
    defaultFontId: 'gaegu',
    label: '리얼 유성매직 마카체',
    shortLabel: '마카 손글씨',
    fontFamilyHeadline: "'Gaegu', 'Pretendard Variable', cursive, sans-serif",
    fontFamilyNumber: "'Gaegu', 'Inter', cursive, sans-serif",
    desc: '코팅 대지 위에 굵은 유성매직으로 직접 쓴 듯한 현장 특가 필기체',
  },
  {
    id: 'editorial',
    defaultFontId: 'gowun_batang',
    label: '부티크 보증 명조',
    shortLabel: '보증 에디토리얼',
    fontFamilyHeadline: "'Gowun Batang', 'Noto Serif KR', Georgia, serif",
    fontFamilyNumber: "'Inter', 'Plus Jakarta Sans', sans-serif",
    desc: '혼수·입주·진열보증서에 품격을 더하는 하이엔드 에디토리얼 서체',
  },
];

/**
 * 32종 코어 플래그십 큐레이션 배색 (전 팔레트 OKLCH 색온도·앵커 깊이·명도대비 검증 완료)
 * - headerColor(30% 구조 앵커)는 화이트 로고(#FFFFFF) 및 골드 가격 볼트(#FFE600)가 100% 또렷하게 살아나는 깊은 앵커 톤 유지
 * - bgColor(60% 대지)는 미세 종이 질감 언더톤(웜 알라바스터, 실크 포슬린, 아이스 글래시어, 벨벳 오닉스) 설계
 */
export const CURATED_POP_PALETTES: readonly CuratedPopPalette[] = [
  // ==================== 1. 럭셔리 느와르 (stone · 8종 · 60-30-10 느와르 쥬얼 아키텍처) ====================
  {
    id: 'stone_onyx_gold',
    mood: 'stone',
    name: '차콜 오닉스 × 24K 샴페인 골드',
    desc: '깊은 웜 오닉스 무대 위에 브론즈 블랙 앵커와 24K 골드 가격을 얹은 플래그십 TV·대형가전 정석',
    bgColor: '#101218',
    cardColor: '#181C25',
    headerColor: '#2B2317',
    titleColor: '#FAF8F5',
    priceColor: '#FACC15',
    accentColor: '#D4A84B',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['tv', 'oled', 'dark_stage', 'vip', 'display', 'compare', 'set'],
  },
  {
    id: 'stone_obsidian_crimson',
    mood: 'stone',
    name: '옵시디언 느와르 × 시그니처 크림슨',
    desc: '순수 다크 스톤 무대 위에서 하이마트 시그니처 딥크림슨과 골드 가격이 또렷하게 꽂히는 고대비 다크',
    bgColor: '#111217',
    cardColor: '#1A1C24',
    headerColor: '#B91C1C',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#F59E0B',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['promo', 'dark_stage', 'limited', 'tv', 'cutting', 'single'],
  },
  {
    id: 'stone_velvet_royal',
    mood: 'stone',
    name: '미드나잇 사파이어 × 크라운 골드',
    desc: '로얄 사파이어 네이비와 샴페인 골드의 클래식 보색 긴장감으로 프리미엄 대형가전의 신뢰를 높입니다',
    bgColor: '#0B1324',
    cardColor: '#13203B',
    headerColor: '#1E3A8A',
    titleColor: '#F8FAFC',
    priceColor: '#FDE047',
    accentColor: '#EAB308',
    dark: true,
    harmonyRule: 'split_comp',
    contextTags: ['tv', 'fridge', 'samsung', 'dark_stage', 'compare', 'sub', 'set'],
  },
  {
    id: 'stone_titanium_ice',
    mood: 'stone',
    name: '티타늄 슬레이트 × 글래시어 시안',
    desc: 'Micro RGB · OLED · AI 노트북의 하이테크 메탈 질감을 차갑고 세련된 아이스 블루 톤온톤으로 살립니다',
    bgColor: '#0D1522',
    cardColor: '#152235',
    headerColor: '#0369A1',
    titleColor: '#F8FAFC',
    priceColor: '#38BDF8',
    accentColor: '#7DD3FC',
    dark: true,
    harmonyRule: 'tonal_luxe',
    contextTags: ['tv', 'oled', 'it', 'gaming', 'summer', 'compare', 'explain'],
  },
  {
    id: 'stone_emerald_noir',
    mood: 'stone',
    name: '보타닉 포레스트 느와르 × 샴페인 골드',
    desc: '딥 보타닉 에메랄드와 브러시드 골드가 어우러져 워시타워·의류케어 가전에 부티크 호텔 감성을 더합니다',
    bgColor: '#0B1815',
    cardColor: '#132722',
    headerColor: '#115E59',
    titleColor: '#F2FBF9',
    priceColor: '#FDE047',
    accentColor: '#D4A84B',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['washer', 'objet', 'eco', 'sub', 'set', 'dark_stage'],
  },
  {
    id: 'stone_plum_rose',
    mood: 'stone',
    name: '벨벳 보르도 느와르 × 로즈 샴페인',
    desc: '깊은 와인 보르도와 부드러운 로즈 샴페인 골드로 김치냉장고·주방 플래그십의 품격을 완성합니다',
    bgColor: '#180F14',
    cardColor: '#25171F',
    headerColor: '#881337',
    titleColor: '#FFF5F7',
    priceColor: '#FDE68A',
    accentColor: '#F4AFAB',
    dark: true,
    harmonyRule: 'analogous_atelier',
    contextTags: ['kimchi', 'kitchen', 'wedding', 'autumn', 'vip', 'dark_stage'],
  },
  {
    id: 'stone_espresso_bronze',
    mood: 'stone',
    name: '에스프레소 월넛 × 브러시드 브론즈',
    desc: '우드 인테리어와 어우러지는 다크 에스프레소 바탕에 앰버 골드로 따뜻한 하이엔드 무게감을 줍니다',
    bgColor: '#161210',
    cardColor: '#221C19',
    headerColor: '#78350F',
    titleColor: '#FAF7F2',
    priceColor: '#FBBF24',
    accentColor: '#D97706',
    dark: true,
    harmonyRule: 'analogous_atelier',
    contextTags: ['kitchen', 'kimchi', 'bespoke', 'objet', 'autumn', 'display'],
  },
  {
    id: 'stone_graphite_crimson',
    mood: 'stone',
    name: '아키텍처 그래파이트 × 코랄 로즈',
    desc: '절제된 무채색 그래파이트 슬레이트 위에 소프트 로즈 코랄 포컬로 현대적인 갤러리 인상을 남깁니다',
    bgColor: '#12151C',
    cardColor: '#1A1F29',
    headerColor: '#334155',
    titleColor: '#F8FAFC',
    priceColor: '#FDA4AF',
    accentColor: '#FDE68A',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['editorial', 'objet', 'bespoke', 'beauty', 'it', 'explain'],
  },

  // ==================== 2. 백화점 아틀리에 (objet · 8종 · 종이 질감 여백 + 절제된 앵커·포컬 조화) ====================
  {
    id: 'objet_ivory_sage',
    mood: 'objet',
    name: '오브제 한지 아이보리 × 포레스트 세이지',
    desc: '따뜻한 한지 아이보리 여백 위에 딥 포레스트 세이지와 정제된 크림슨 포컬을 얹은 백화점 VMD 1순위 배색',
    bgColor: '#F6F4EE',
    cardColor: '#FFFFFF',
    headerColor: '#1B4332',
    titleColor: '#141A17',
    priceColor: '#C8102E',
    accentColor: '#D4A84B',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['objet', 'washer', 'fridge', 'editorial', 'set', 'sub', 'explain'],
  },
  {
    id: 'objet_sand_navy',
    mood: 'objet',
    name: '갤러리 알라바스터 × 임페리얼 네이비',
    desc: '실버·화이트 가전이 가장 깨끗하게 돋보이는 쿨 알라바스터 대지와 로얄 네이비·크림슨 3각 균형',
    bgColor: '#F4F6FA',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A8A',
    titleColor: '#0F172A',
    priceColor: '#C8102E',
    accentColor: '#C99A3B',
    dark: false,
    harmonyRule: 'triadic_vmd',
    contextTags: ['bespoke', 'samsung', 'washer', 'fridge', 'compare', 'sub', 'single'],
  },
  {
    id: 'objet_gallery_charcoal',
    mood: 'objet',
    name: '뮤지엄 퓨어화이트 × 오닉스 모노크롬',
    desc: '장식 색을 덜어낸 스위스 뮤지엄 블랙&화이트 구조 위에 단 하나의 시그니처 레드 가격만 빛납니다',
    bgColor: '#F7F7F8',
    cardColor: '#FFFFFF',
    headerColor: '#18181B',
    titleColor: '#09090B',
    priceColor: '#D90429',
    accentColor: '#D4A84B',
    dark: false,
    harmonyRule: 'tonal_luxe',
    contextTags: ['editorial', 'tv', 'display', 'compare', 'single', 'set'],
  },
  {
    id: 'objet_linen_terracotta',
    mood: 'objet',
    name: '린넨 포슬린 × 에스프레소 테라코타',
    desc: '베이지·우드 톤 거실 가전에 자연스럽게 스며드는 린넨 크림과 에스프레소·버밀리온 인접색 조화',
    bgColor: '#FAF6F0',
    cardColor: '#FFFFFF',
    headerColor: '#6C2E0E',
    titleColor: '#1F1916',
    priceColor: '#B8330A',
    accentColor: '#D99B52',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['bespoke', 'objet', 'kitchen', 'wedding', 'autumn', 'set'],
  },
  {
    id: 'objet_champagne_gold',
    mood: 'objet',
    name: '알파인 펄아이보리 × 앤틱 브론즈',
    desc: '보증서·VIP 패키지에 어울리는 진주빛 크림 대지와 깊이 있는 앤틱 브론즈·샴페인 골드 배색',
    bgColor: '#F9F6EE',
    cardColor: '#FFFFFF',
    headerColor: '#713F12',
    titleColor: '#1C1917',
    priceColor: '#B91C1C',
    accentColor: '#DFB65F',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['display', 'vip', 'wedding', 'set', 'editorial'],
  },
  {
    id: 'objet_mist_cerulean',
    mood: 'objet',
    name: '글래시어 미스트 × 세룰리안 톤온톤',
    desc: '붉은기 없이 맑은 아이스 미스트부터 딥 세룰리안·코발트까지 단일 블루 축으로 정돈한 청량 아틀리에',
    bgColor: '#F1F7FB',
    cardColor: '#FFFFFF',
    headerColor: '#0C4A6E',
    titleColor: '#0C1F33',
    priceColor: '#0369A1',
    accentColor: '#7DD3FC',
    dark: false,
    harmonyRule: 'tonal_luxe',
    contextTags: ['aircon', 'summer', 'washer', 'purifier', 'explain', 'sub'],
  },
  {
    id: 'objet_oat_burgundy',
    mood: 'objet',
    name: '실크 오트크림 × 노블 버건디',
    desc: '부드러운 실크 오트밀 여백과 격조 높은 딥 버건디·샴페인 골드가 어우러진 웨딩·주방 부티크 톤',
    bgColor: '#FAF4F5',
    cardColor: '#FFFFFF',
    headerColor: '#7F1D3A',
    titleColor: '#211217',
    priceColor: '#BE123C',
    accentColor: '#E2B86B',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['wedding', 'kimchi', 'kitchen', 'spring', 'set', 'editorial'],
  },
  {
    id: 'objet_slate_teal',
    mood: 'objet',
    name: '노르딕 스톤화이트 × 딥 피오르드 틸',
    desc: '북유럽 리빙 편집샵 감성의 차분한 딥틸 앵커와 코랄 크림슨 포컬이 세련된 분할보색을 이룹니다',
    bgColor: '#F2F6F6',
    cardColor: '#FFFFFF',
    headerColor: '#134E4A',
    titleColor: '#0F1D1D',
    priceColor: '#C8102E',
    accentColor: '#99F6E4',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['kitchen', 'dishwasher', 'purifier', 'eco', 'explain', 'compare'],
  },

  // ==================== 3. 하이임팩트 VMD (impact · 8종 · 촌스러움 없는 고대비 세일즈 설계) ====================
  {
    id: 'impact_himart_crimson',
    mood: 'impact',
    name: '시그니처 크림슨 × 퓨어 갤러리 화이트',
    desc: '롯데하이마트 공식 크림슨 레드와 순백 대지·샴페인 골드 배지로 직관성과 품격을 함께 잡은 대표 특가 톤',
    bgColor: '#FFF6F6',
    cardColor: '#FFFFFF',
    headerColor: '#C8102E',
    titleColor: '#14161A',
    priceColor: '#E60012',
    accentColor: '#FCD34D',
    dark: false,
    harmonyRule: 'tonal_luxe',
    contextTags: ['promo', 'handwriting', 'single', 'limited', 'cutting'],
  },
  {
    id: 'impact_yellow_bomber',
    mood: 'impact',
    name: '선버스트 옐로우 × 딥 크림슨 특가표',
    desc: '매대 8m 밖에서 즉시 시선을 붙잡는 정통 리테일 옐로우 대지 + 순백 카드 + 딥크림슨 압축 배색',
    bgColor: '#FEF08A',
    cardColor: '#FFFFFF',
    headerColor: '#B91C1C',
    titleColor: '#111827',
    priceColor: '#D90429',
    accentColor: '#FACC15',
    dark: false,
    harmonyRule: 'triadic_vmd',
    contextTags: ['promo', 'handwriting', 'limited', 'cutting', 'display'],
  },
  {
    id: 'impact_electric_cobalt',
    mood: 'impact',
    name: '로얄 코발트 × 시그니처 레드 VMD',
    desc: '신뢰감 있는 로얄 코발트 헤더와 강렬한 하이마트 레드 가격 포컬이 명확히 역할 분담된 고전환 배색',
    bgColor: '#F3F7FF',
    cardColor: '#FFFFFF',
    headerColor: '#1E40AF',
    titleColor: '#0F172A',
    priceColor: '#E60012',
    accentColor: '#FDE047',
    dark: false,
    harmonyRule: 'triadic_vmd',
    contextTags: ['handwriting', 'promo', 'compare', 'sub', 'cutting', 'single'],
  },
  {
    id: 'impact_mega_blackyellow',
    mood: 'impact',
    name: '카본 도어버스터 × 일렉트릭 골드',
    desc: '묵직한 카본 블랙 무대와 딥크림슨 앵커 위에 일렉트릭 골드 가격이 폭발하듯 떠오르는 총결산 다크 특가',
    bgColor: '#0B0E14',
    cardColor: '#141923',
    headerColor: '#991B1B',
    titleColor: '#FFFFFF',
    priceColor: '#FACC15',
    accentColor: '#FDE047',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['promo', 'limited', 'dark_stage', 'cutting', 'display'],
  },
  {
    id: 'impact_crimson_poster',
    mood: 'impact',
    name: '벨벳 보르도 포스터 × 루미너스 골드',
    desc: '저급한 원색 빨강 대신 깊이 있는 벨벳 크림슨 포스터 대지 위에 순백과 골드 타이포를 얹은 백화점 세일 톤',
    bgColor: '#7F1D1D',
    cardColor: '#991B1B',
    headerColor: '#450A0A',
    titleColor: '#FFFBEB',
    priceColor: '#FEF08A',
    accentColor: '#FACC15',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['promo', 'limited', 'winter', 'holiday', 'festa'],
  },
  {
    id: 'impact_sapphire_gold',
    mood: 'impact',
    name: '임페리얼 사파이어 × 썬더 골드',
    desc: '깊은 임페리얼 네이비 포스터 위에 선명한 썬더 골드 숫자가 꽂히는 대형 행잉·구독 페스타 정석',
    bgColor: '#0D1E42',
    cardColor: '#152B59',
    headerColor: '#1E3A8A',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#FBBF24',
    dark: true,
    harmonyRule: 'split_comp',
    contextTags: ['sub', 'compare', 'tv', 'summer', 'promo', 'set'],
  },
  {
    id: 'impact_vermilion_navy',
    mood: 'impact',
    name: '웜 크림 × 차콜 오닉스 & 버밀리온',
    desc: '따뜻한 웜 크림 바탕에 단단한 차콜 헤더와 다홍빛 버밀리온 가격을 매치한 세련된 주말 핫딜 톤',
    bgColor: '#FFF8F1',
    cardColor: '#FFFFFF',
    headerColor: '#1F2937',
    titleColor: '#111827',
    priceColor: '#DC2626',
    accentColor: '#FDBA74',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['promo', 'single', 'handwriting', 'kitchen', 'display'],
  },
  {
    id: 'impact_emerald_orange',
    mood: 'impact',
    name: '으뜸효율 에메랄드 × 크림슨 포컬',
    desc: '에너지 1등급 환급·고효율 가전 기획전에 최적화된 딥 에메랄드 앵커와 크림슨 가격 대비',
    bgColor: '#F2FAF6',
    cardColor: '#FFFFFF',
    headerColor: '#065F46',
    titleColor: '#0F1F18',
    priceColor: '#D90429',
    accentColor: '#A7F3D0',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['eco', 'washer', 'fridge', 'aircon', 'sub', 'explain'],
  },

  // ==================== 4. 시즌 에디토리얼 (pop_trend · 8종 · 색온도 조화 트렌드 에디션) ====================
  {
    id: 'pop_summer_ice_cobalt',
    mood: 'pop_trend',
    name: '아이스 쿨링 포슬린 × 마린 코발트',
    desc: '시원한 빙하빛 포슬린 대지와 딥 마린 코발트가 청량하게 이어지는 여름 냉방·청정 에디토리얼',
    bgColor: '#F0F8FF',
    cardColor: '#FFFFFF',
    headerColor: '#0369A1',
    titleColor: '#0C253B',
    priceColor: '#1D4ED8',
    accentColor: '#BAE6FD',
    dark: false,
    harmonyRule: 'tonal_luxe',
    contextTags: ['summer', 'aircon', 'fan', 'purifier', 'single', 'sub'],
  },
  {
    id: 'pop_wedding_rose_gold',
    mood: 'pop_trend',
    name: '웨딩 실크블러시 × 로즈 버건디',
    desc: '은은한 블러시 실크 대지와 로즈 버건디·샴페인 골드가 어우러진 봄 웨딩·혼수·입주 시그니처',
    bgColor: '#FDF6F7',
    cardColor: '#FFFFFF',
    headerColor: '#9F1239',
    titleColor: '#211216',
    priceColor: '#E11D48',
    accentColor: '#F3D088',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['wedding', 'spring', 'set', 'objet', 'bespoke'],
  },
  {
    id: 'pop_retro_red_navy',
    mood: 'pop_trend',
    name: '성수 아틀리에 크림 × 네이비 & 버밀리온',
    desc: '감각적인 빈티지 크림 종이 톤 위에 프렌치 네이비와 버밀리온 레드를 조화시킨 팝업 포스터 감성',
    bgColor: '#FAF6EC',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A8A',
    titleColor: '#141821',
    priceColor: '#DC2626',
    accentColor: '#FCD34D',
    dark: false,
    harmonyRule: 'triadic_vmd',
    contextTags: ['cutting', 'editorial', 'single', 'compare', 'handwriting'],
  },
  {
    id: 'pop_christmas_festa',
    mood: 'pop_trend',
    name: '홀리데이 벨벳 포레스트 × 샴페인 골드',
    desc: '깊은 전나무 다크 그린 위에 크림슨 헤더와 따뜻한 샴페인 골드가 빛나는 연말 홀리데이 에디션',
    bgColor: '#0E241B',
    cardColor: '#163528',
    headerColor: '#991B1B',
    titleColor: '#FFFBEB',
    priceColor: '#FDE047',
    accentColor: '#E6BE68',
    dark: true,
    harmonyRule: 'split_comp',
    contextTags: ['winter', 'holiday', 'festa', 'limited', 'set'],
  },
  {
    id: 'pop_autumn_terracotta',
    mood: 'pop_trend',
    name: '어텀 샌드린넨 × 시나몬 테라코타',
    desc: '가을 햇살을 닮은 샌드 린넨 바탕과 시나몬 브라운·테라코타가 조화된 김장·명절·주방 에디토리얼',
    bgColor: '#FAF3EC',
    cardColor: '#FFFFFF',
    headerColor: '#7C2D12',
    titleColor: '#1E1612',
    priceColor: '#C2410C',
    accentColor: '#F6C47B',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['autumn', 'kimchi', 'kitchen', 'set', 'single'],
  },
  {
    id: 'pop_tech_indigo_crimson',
    mood: 'pop_trend',
    name: '퓨처 실버미스트 × 딥 인디고 & 크림슨',
    desc: '로봇청소기·AI PC·모바일 코너에 어울리는 미래지향적 딥 인디고와 선명한 크림슨 포컬 조화',
    bgColor: '#F4F5FB',
    cardColor: '#FFFFFF',
    headerColor: '#312E81',
    titleColor: '#111322',
    priceColor: '#D90429',
    accentColor: '#C7D2FE',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['it', 'robot', 'gaming', 'compare', 'explain', 'cutting'],
  },
  {
    id: 'pop_sunny_cream_cobalt',
    mood: 'pop_trend',
    name: '버터 바닐라 × 프렌치 코발트 & 스칼렛',
    desc: '부드러운 버터 바닐라 바탕과 청량한 코발트·스칼렛 포컬로 신학기·패밀리 기프트에 생기를 더합니다',
    bgColor: '#FFFDF2',
    cardColor: '#FFFFFF',
    headerColor: '#1D4ED8',
    titleColor: '#0F172A',
    priceColor: '#DC2626',
    accentColor: '#FDE68A',
    dark: false,
    harmonyRule: 'triadic_vmd',
    contextTags: ['spring', 'it', 'family', 'cutting', 'handwriting', 'single'],
  },
  {
    id: 'pop_night_cinema_gold',
    mood: 'pop_trend',
    name: '시네마 아메시스트 느와르 × 스타라이트 골드',
    desc: '벨벳 아메시스트 다크 무대와 딥 플럼 앵커 위에 스타라이트 골드가 살아나는 홈시네마·사운드바 전용 톤',
    bgColor: '#12101B',
    cardColor: '#1B1829',
    headerColor: '#3B176E',
    titleColor: '#FAF8FF',
    priceColor: '#FDE047',
    accentColor: '#E9D5FF',
    dark: true,
    harmonyRule: 'noir_jewel',
    contextTags: ['tv', 'oled', 'audio', 'gaming', 'dark_stage'],
  },
];

/**
 * v130 확장 플래그십 아틀리에 에디션 12종 (총 44종 디자이너 풀 구성, 기존 CURATED_POP_PALETTES 32종 불변 유지)
 */
export const EXTENDED_ATELIER_PALETTES: readonly CuratedPopPalette[] = [
  {
    id: 'stone_champagne_taupe',
    mood: 'stone',
    name: '웜 토프 느와르 × 로즈 샴페인 골드',
    desc: '비스포크 다크 키친과 고급스럽게 어우러지는 웜 토프 차콜과 로즈 샴페인 골드',
    bgColor: '#151312',
    cardColor: '#201D1B',
    headerColor: '#443730',
    titleColor: '#FAF7F5',
    priceColor: '#FDE68A',
    accentColor: '#E7C582',
    dark: true,
    harmonyRule: 'analogous_atelier',
    contextTags: ['bespoke', 'objet', 'kitchen', 'vip', 'set'],
  },
  {
    id: 'stone_cobalt_platinum',
    mood: 'stone',
    name: '어비스 네이비 × 플래티넘 아이스',
    desc: '초대형 OLED · 게이밍 모니터의 압도적 몰입감을 살리는 심해 네이비 & 플래티넘 시안',
    bgColor: '#09101D',
    cardColor: '#111C30',
    headerColor: '#1E3A8A',
    titleColor: '#F8FAFC',
    priceColor: '#7DD3FC',
    accentColor: '#BAE6FD',
    dark: true,
    harmonyRule: 'tonal_luxe',
    contextTags: ['tv', 'oled', 'gaming', 'it', 'compare'],
  },
  {
    id: 'stone_jade_gold',
    mood: 'stone',
    name: '딥 제이드 느와르 × 브러시드 골드',
    desc: '하이엔드 의류관리기·세탁건조기를 돋보이게 하는 제이드 다크와 브러시드 골드 대비',
    bgColor: '#0D1718',
    cardColor: '#152426',
    headerColor: '#155E63',
    titleColor: '#F4FBFB',
    priceColor: '#FACC15',
    accentColor: '#D4A84B',
    dark: true,
    harmonyRule: 'split_comp',
    contextTags: ['washer', 'objet', 'display', 'sub'],
  },
  {
    id: 'objet_cashmere_mocha',
    mood: 'objet',
    name: '캐시미어 베이지 × 모카 에스프레소',
    desc: '새틴 베이지 가전과 완벽한 한 벌처럼 어우러지는 캐시미어 웜톤 & 모카 브라운 아틀리에',
    bgColor: '#F7F3ED',
    cardColor: '#FFFFFF',
    headerColor: '#4A3528',
    titleColor: '#1D1714',
    priceColor: '#B91C1C',
    accentColor: '#E2C290',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['bespoke', 'objet', 'fridge', 'wedding', 'set', 'editorial'],
  },
  {
    id: 'objet_botanic_olive',
    mood: 'objet',
    name: '보타닉 코튼화이트 × 올리브 카키',
    desc: '자연을 닮은 보타닉 올리브 앵커와 버밀리온 레드 포컬의 감도 높은 편집샵 배색',
    bgColor: '#F5F6F0',
    cardColor: '#FFFFFF',
    headerColor: '#364928',
    titleColor: '#171D14',
    priceColor: '#C2410C',
    accentColor: '#D9E4C7',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['objet', 'purifier', 'washer', 'eco', 'explain'],
  },
  {
    id: 'objet_platinum_prussian',
    mood: 'objet',
    name: '플래티넘 실버화이트 × 프러시안 블루',
    desc: '스테인리스·실버 메탈 가전의 정밀함을 극대화하는 프러시안 블루 & 딥 크림슨 조화',
    bgColor: '#F3F5F8',
    cardColor: '#FFFFFF',
    headerColor: '#17324D',
    titleColor: '#0F1822',
    priceColor: '#C8102E',
    accentColor: '#CBD5E1',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['fridge', 'dishwasher', 'compare', 'display', 'sub'],
  },
  {
    id: 'impact_swiss_blackred',
    mood: 'impact',
    name: '스위스 아키텍처 화이트 × 제트블랙 & 레드',
    desc: '군더더기 없는 스위스 타이포그래피 포스터 규율(화이트 60 · 블랙 30 · 시그니처 레드 10)',
    bgColor: '#F8F8F8',
    cardColor: '#FFFFFF',
    headerColor: '#111317',
    titleColor: '#090A0D',
    priceColor: '#E60012',
    accentColor: '#FACC15',
    dark: false,
    harmonyRule: 'tonal_luxe',
    contextTags: ['promo', 'editorial', 'compare', 'single', 'limited'],
  },
  {
    id: 'impact_royal_navy_gold',
    mood: 'impact',
    name: '프레스티지 크림 × 임페리얼 네이비 & 크림슨',
    desc: '백화점 정기 세일 포스터의 품격과 원거리 가격 흡인력을 겸비한 임페리얼 VMD 배색',
    bgColor: '#FAF8F3',
    cardColor: '#FFFFFF',
    headerColor: '#172554',
    titleColor: '#0F172A',
    priceColor: '#D90429',
    accentColor: '#FDE68A',
    dark: false,
    harmonyRule: 'triadic_vmd',
    contextTags: ['promo', 'vip', 'set', 'sub', 'display'],
  },
  {
    id: 'impact_obsidian_cobalt_gold',
    mood: 'impact',
    name: '메가 쇼룸 블랙 × 로얄 블루 & 네온골드',
    desc: '대형 가전 매대 멀리서도 숫자가 레이저처럼 꽂히는 다크 쇼룸 & 네온 골드 임팩트',
    bgColor: '#0A0F1A',
    cardColor: '#131C2E',
    headerColor: '#1D4ED8',
    titleColor: '#FFFFFF',
    priceColor: '#FACC15',
    accentColor: '#38BDF8',
    dark: true,
    harmonyRule: 'split_comp',
    contextTags: ['promo', 'tv', 'compare', 'cutting', 'dark_stage'],
  },
  {
    id: 'pop_seongsu_atelier',
    mood: 'pop_trend',
    name: '성수 갤러리 버터크림 × 딥코발트 & 테라코타',
    desc: '트렌디한 팝업 전시 포스터 감성의 따뜻한 버터크림 대지와 코발트·테라코타 보색 조화',
    bgColor: '#FBF7EE',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A8A',
    titleColor: '#161922',
    priceColor: '#C2410C',
    accentColor: '#FDE68A',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['editorial', 'it', 'kitchen', 'single', 'explain'],
  },
  {
    id: 'pop_lavender_berry',
    mood: 'pop_trend',
    name: '실크 라벤더 미스트 × 딥 플럼 & 로즈베리',
    desc: '뷰티·헤어케어·소형 기프트 가전을 우아하게 빛내는 플럼 & 로즈베리 부티크 톤온톤',
    bgColor: '#F8F5FB',
    cardColor: '#FFFFFF',
    headerColor: '#4C1D95',
    titleColor: '#1A1228',
    priceColor: '#BE123C',
    accentColor: '#E9D5FF',
    dark: false,
    harmonyRule: 'analogous_atelier',
    contextTags: ['beauty', 'spring', 'wedding', 'gift', 'cutting'],
  },
  {
    id: 'pop_mint_espresso',
    mood: 'pop_trend',
    name: '세이지 미스트 × 딥 에메랄드 & 코랄레드',
    desc: '산뜻한 세이지 미스트 대지 위에 딥 에메랄드와 코랄 레드로 생동감을 준 리빙 쇼룸 톤',
    bgColor: '#F2F8F5',
    cardColor: '#FFFFFF',
    headerColor: '#065F46',
    titleColor: '#0F1E17',
    priceColor: '#E11D48',
    accentColor: '#FDE68A',
    dark: false,
    harmonyRule: 'split_comp',
    contextTags: ['spring', 'summer', 'washer', 'sub', 'explain'],
  },
];

export const ALL_DESIGNER_POP_PALETTES: readonly CuratedPopPalette[] = [
  ...CURATED_POP_PALETTES,
  ...EXTENDED_ATELIER_PALETTES,
];

export function getDesignerPalettesByMood(mood: PopInteriorMood): CuratedPopPalette[] {
  return ALL_DESIGNER_POP_PALETTES.filter((p) => p.mood === mood);
}

export function createDefaultPopColorConfig(): PopColorConfig {
  const first =
    CURATED_POP_PALETTES.find((p) => p.id === 'objet_ivory_sage') || CURATED_POP_PALETTES[0];
  const ruleMeta = POP_HARMONY_RULE_META[first.harmonyRule || 'split_comp'];
  return {
    overrideEnabled: true,
    mood: first.mood,
    paletteId: first.id,
    paletteName: first.name,
    bgColor: first.bgColor,
    cardColor: first.cardColor,
    headerColor: first.headerColor,
    titleColor: first.titleColor,
    priceColor: first.priceColor,
    accentColor: first.accentColor,
    autoContrast: true,
    manualSlots: {},
    lockedSlots: {},
    harmonyBadge: ruleMeta.badge,
    designerNote: first.desc,
  };
}

export function createDefaultPopTypoConfig(): PopTypoConfig {
  return {
    style: 'modern',
    fontId: 'pretendard',
    numberFontId: 'ibm_plex',
    titleScale: 1,
    priceScale: 1,
    headlineWeight: 900,
    bodyWeight: 700,
  };
}

export function hexToRgbTuple(hex: string): [number, number, number] | null {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if ([r, g, b].some(Number.isNaN)) return null;
    return [r, g, b];
  }
  return null;
}

export function normalizeHex6(raw: string, fallback = '#111827'): string {
  const rgb = hexToRgbTuple(raw);
  if (!rgb) return fallback;
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`.toUpperCase();
}

export function hexToHslTuple(hex: string): [number, number, number] {
  const rgb = hexToRgbTuple(hex) || [255, 255, 255];
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) {
    return [0, 0, Math.round(l * 100)];
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return [Math.round(h * 60) % 360, Math.round(s * 100), Math.round(l * 100)];
}

export function hueCircularDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/* ═══════════════════════════════════════════════════════════════════════════
   v130 지각 균등 색공간 OKLCH 정밀 변환 엔진 (인간 시각 기준 명도·채도·색온도 설계)
   ═══════════════════════════════════════════════════════════════════════════ */
export interface OklchColor {
  /** 지각 명도 0.0 ~ 1.0 */
  l: number;
  /** 지각 채도 0.0 ~ 0.37 */
  c: number;
  /** 지각 색상각 0 ~ 360 */
  h: number;
}

function srgbChannelToLinear(c255: number): number {
  const s = c255 / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb255(lin: number): number {
  const clamped = Math.max(0, Math.min(1, lin));
  const s =
    clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255)));
}

function oklchToLinearRgbRaw(l: number, c: number, hDeg: number): [number, number, number] {
  const hRad = ((hDeg % 360) * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const r = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bl = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;
  return [r, g, bl];
}

export function hexToOklch(hex: string): OklchColor {
  const rgb = hexToRgbTuple(hex) || [255, 255, 255];
  const r = srgbChannelToLinear(rgb[0]);
  const g = srgbChannelToLinear(rgb[1]);
  const b = srgbChannelToLinear(rgb[2]);

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(A * A + B * B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return {
    l: Math.max(0, Math.min(1, L)),
    c: C,
    h: C < 0.0004 ? 0 : H,
  };
}

/**
 * sRGB 색역 밖으로 나가는 채도를 이진 탐색으로 부드럽게 클리핑하여 색상 왜곡 없는 순수 HEX 반환
 */
export function oklchToHex(l: number, c: number, h: number): string {
  const targetL = Math.max(0, Math.min(1, l));
  if (targetL <= 0.001) return '#000000';
  if (targetL >= 0.999) return '#FFFFFF';

  const normH = ((h % 360) + 360) % 360;
  let lowC = 0;
  let highC = Math.max(0, Math.min(0.37, c));
  const inGamut = (testC: number) => {
    const [r, g, b] = oklchToLinearRgbRaw(targetL, testC, normH);
    return r >= -0.0005 && r <= 1.0005 && g >= -0.0005 && g <= 1.0005 && b >= -0.0005 && b <= 1.0005;
  };

  let safeC = highC;
  if (!inGamut(highC)) {
    for (let i = 0; i < 14; i++) {
      const mid = (lowC + highC) * 0.5;
      if (inGamut(mid)) {
        lowC = mid;
      } else {
        highC = mid;
      }
    }
    safeC = lowC;
  }

  const [linR, linG, linB] = oklchToLinearRgbRaw(targetL, safeC, normH);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(linearChannelToSrgb255(linR))}${toHex(linearChannelToSrgb255(linG))}${toHex(
    linearChannelToSrgb255(linB)
  )}`.toUpperCase();
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgbTuple(hex);
  if (!rgb) return 0.9;
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = rgb;
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isDarkHexColor(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.24;
}

export function ensureReadableTextOnBg(
  preferredColor: string,
  bgHex: string,
  minRatio = 4.2
): string {
  if (getContrastRatio(preferredColor, bgHex) >= minRatio) {
    return preferredColor;
  }
  return isDarkHexColor(bgHex) ? '#F8FAFC' : '#141720';
}

/**
 * headerColor(theme.primary) 박스 위에서 골드/형광 강조 텍스트가 절대 증발하지 않도록 보장
 */
export function ensureHighlightOnAnchor(
  anchorBgHex: string,
  preferredHighlight = '#FFE600'
): string {
  if (getContrastRatio(preferredHighlight, anchorBgHex) >= 3.6) {
    return preferredHighlight;
  }
  return isDarkHexColor(anchorBgHex) ? '#FFFBEB' : '#0F172A';
}

export function mixHexColors(hexA: string, hexB: string, weightB = 0.5): string {
  const a = hexToRgbTuple(hexA) || [255, 255, 255];
  const b = hexToRgbTuple(hexB) || [0, 0, 0];
  const w = Math.max(0, Math.min(1, weightB));
  const r = Math.round(a[0] * (1 - w) + b[0] * w);
  const g = Math.round(a[1] * (1 - w) + b[1] * w);
  const bl = Math.round(a[2] * (1 - w) + b[2] * w);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`.toUpperCase();
}

/**
 * v130 수석 디자이너 마이크로 토큰 추출기
 * - 단순 회색(#16181D / #525866)이나 이전 달 테마 오라(aura) 잔상 대신,
 *   현재 배색의 OKLCH 색온도에 맞춘 잉크·서브카피·헤어라인 보더·서피스 틴트·동적 오라 후광을 산출합니다.
 */
export interface DesignerMicroColorTokens {
  bg: string;
  cardBg: string;
  primary: string;
  priceFocal: string;
  goldAccent: string;
  surfaceTint: string;
  auraCss: string;
  inkColor: string;
  subColor: string;
  lineColor: string;
  onPrimaryText: string;
  onPrimaryHighlight: string;
  onGoldBadgeText: string;
  isDarkBg: boolean;
  isDarkCard: boolean;
}

export function deriveDesignerMicroTokens(
  cc: PopColorConfig
): DesignerMicroColorTokens {
  const bg = normalizeHex6(cc.bgColor, '#F6F4EE');
  const isDarkBg = isDarkHexColor(bg);
  const cardBg = normalizeHex6(
    cc.cardColor || (isDarkBg ? mixHexColors(bg, '#FFFFFF', 0.07) : '#FFFFFF'),
    isDarkBg ? '#181C25' : '#FFFFFF'
  );
  const isDarkCard = isDarkHexColor(cardBg);
  const primary = normalizeHex6(cc.headerColor, '#1E3A8A');
  const priceFocal = normalizeHex6(cc.priceColor, isDarkCard ? '#FACC15' : '#C8102E');
  const goldAccent = normalizeHex6(cc.accentColor || primary, '#D4A84B');

  const anchorLch = hexToOklch(primary);
  const bgLch = hexToOklch(bg);
  const toneHue = anchorLch.c >= 0.02 ? anchorLch.h : bgLch.h;
  const hasChroma = anchorLch.c >= 0.015 || bgLch.c >= 0.015;

  // 1) 배색 색온도와 공명하는 정밀 잉크·보조카피·헤어라인 보더
  const inkColor = isDarkCard
    ? oklchToHex(0.972, hasChroma ? 0.007 : 0, toneHue)
    : oklchToHex(0.205, hasChroma ? 0.016 : 0, toneHue);

  const rawSub = isDarkCard
    ? oklchToHex(0.845, hasChroma ? 0.016 : 0, toneHue)
    : oklchToHex(0.445, hasChroma ? 0.022 : 0, toneHue);
  const subColor = ensureReadableTextOnBg(rawSub, cardBg, 4.5);

  const borderRgb = hexToRgbTuple(
    isDarkCard
      ? oklchToHex(0.9, hasChroma ? 0.02 : 0, toneHue)
      : oklchToHex(0.24, hasChroma ? 0.03 : 0, toneHue)
  ) || [22, 24, 29];
  const lineColor = isDarkCard
    ? `rgba(${borderRgb[0]},${borderRgb[1]},${borderRgb[2]},0.18)`
    : `rgba(${borderRgb[0]},${borderRgb[1]},${borderRgb[2]},0.13)`;

  // 2) OKLCH 조화 서피스 틴트 (탁해지지 않는 투명한 갤러리 틴트)
  const surfaceTint = isDarkCard
    ? oklchToHex(
        Math.min(0.32, hexToOklch(cardBg).l + 0.055),
        Math.min(0.038, anchorLch.c * 0.35),
        toneHue
      )
    : oklchToHex(0.958, Math.min(0.024, Math.max(0.008, anchorLch.c * 0.22)), toneHue);

  // 3) 월별 잔상 누수를 완벽 차단하는 팔레트 전용 제품 무대 오라(aura)
  const auraSeedHex = isDarkBg ? goldAccent : primary;
  const auraLch = hexToOklch(auraSeedHex);
  const auraSoftHex = isDarkBg
    ? oklchToHex(0.72, Math.min(0.14, Math.max(0.05, auraLch.c)), auraLch.h)
    : oklchToHex(0.62, Math.min(0.11, Math.max(0.03, auraLch.c * 0.75)), auraLch.h);
  const auraRgb = hexToRgbTuple(auraSoftHex) || [180, 145, 70];
  const auraAlpha = isDarkBg ? 0.2 : 0.13;
  const auraCss = `rgba(${auraRgb[0]},${auraRgb[1]},${auraRgb[2]},${auraAlpha})`;

  const onPrimaryText = ensureReadableTextOnBg('#FFFFFF', primary, 4.5);
  const onPrimaryHighlight = ensureHighlightOnAnchor(primary, '#FFE600');
  const onGoldBadgeText = ensureReadableTextOnBg('#0F172A', goldAccent, 4.5);

  return {
    bg,
    cardBg,
    primary,
    priceFocal,
    goldAccent,
    surfaceTint,
    auraCss,
    inkColor,
    subColor,
    lineColor,
    onPrimaryText,
    onPrimaryHighlight,
    onGoldBadgeText,
    isDarkBg,
    isDarkCard,
  };
}

/**
 * 헤더 색상(OKLCH Hue)과 가장 세련되게 어울리는 디자이너 가격 포컬 색상을 색채학으로 산출
 */
function pickHarmonizedFocalPriceForHeader(headerHex: string, cardIsDark: boolean): string {
  const hLch = hexToOklch(headerHex);
  const [hslH, hslS] = hexToHslTuple(headerHex);

  if (cardIsDark) {
    if (hslH >= 188 && hslH <= 215 && hslS >= 45) {
      return '#38BDF8';
    }
    if (hslH >= 325 || hslH <= 15) {
      return '#FDE047';
    }
    return '#FACC15';
  }

  if (hLch.c < 0.025) {
    return '#D90429';
  }
  if (hslH >= 188 && hslH <= 216) {
    return '#0369A1';
  }
  if (hslH >= 18 && hslH <= 48) {
    return '#C2410C';
  }
  if (hslH >= 315 || (hslH >= 265 && hslH < 315)) {
    return '#BE123C';
  }
  return '#C8102E';
}

/**
 * 헤더·가격과 제3색 충돌을 일으키지 않는 10% 주얼리/배지 보조색(accentColor) 산출
 */
function pickHarmonizedJewelryAccent(
  headerHex: string,
  priceHex: string,
  bgIsDark: boolean
): string {
  if (bgIsDark) {
    const [pH] = hexToHslTuple(priceHex);
    if (pH >= 185 && pH <= 225) return '#7DD3FC';
    return '#D4A84B';
  }
  const hLch = hexToOklch(headerHex);
  const [hHue] = hexToHslTuple(headerHex);
  if (hHue >= 190 && hHue <= 220) {
    return '#BAE6FD';
  }
  if (hLch.c < 0.025) {
    return '#D4A84B';
  }
  return '#E2BE6E';
}

/**
 * v130 업그레이드 60-30-10 디자이너 색채 검증·정밀 조색 게이트
 */
export function sanitizeAndValidatePopPalette(raw: PopColorConfig): PopColorConfig {
  const preserveSlot = (slot: PopColorSlotKey): boolean =>
    Boolean(raw.lockedSlots?.[slot] || raw.manualSlots?.[slot]);

  let bgColor = normalizeHex6(raw.bgColor, '#F6F4EE');
  let cardColor = normalizeHex6(raw.cardColor || '#FFFFFF', '#FFFFFF');
  let headerColor = normalizeHex6(raw.headerColor, '#1E3A8A');
  let titleColor = normalizeHex6(raw.titleColor, '#0F172A');
  let priceColor = normalizeHex6(raw.priceColor, '#C8102E');
  let accentColor = normalizeHex6(raw.accentColor || headerColor, '#D4A84B');

  const bgIsDark = isDarkHexColor(bgColor);
  const [bgH, bgS, bgL] = hexToHslTuple(bgColor);

  // 1) 60% 대지(bgColor) & 카드 무대(cardColor) 품격 정화
  if (!bgIsDark) {
    const isClassicYellowPromo = bgH >= 40 && bgH <= 62 && bgL >= 74;
    if (!preserveSlot('bgColor') && !isClassicYellowPromo && (bgS > 32 || bgL < 89)) {
      const hLch = hexToOklch(headerColor);
      bgColor = oklchToHex(0.968, Math.min(0.016, hLch.c * 0.16), hLch.h);
    }
    const [, cardS, cardL] = hexToHslTuple(cardColor);
    if (!preserveSlot('cardColor') && (cardL < 96 || cardS > 14)) {
      cardColor = '#FFFFFF';
    }
  } else {
    const [cardH, cardS, cardL] = hexToHslTuple(cardColor);
    if (
      !preserveSlot('cardColor') &&
      (cardL > 34 || (bgS > 15 && cardS > 32 && hueCircularDistance(bgH, cardH) > 45))
    ) {
      const bLch = hexToOklch(bgColor);
      cardColor = oklchToHex(Math.min(0.26, bLch.l + 0.055), Math.min(0.045, bLch.c), bLch.h);
    }
  }

  // 2) 30% 구조 앵커(headerColor) 권위감 & 화이트/골드 텍스트 가독성 보장
  if (!preserveSlot('headerColor')) {
    const whiteOnHeader = getContrastRatio('#FFFFFF', headerColor);
    const yellowOnHeader = getContrastRatio('#FFE600', headerColor);
    if (whiteOnHeader < 4.5 || yellowOnHeader < 3.5) {
      const hLch = hexToOklch(headerColor);
      if (bgIsDark && hLch.h >= 65 && hLch.h <= 110) {
        const bLch = hexToOklch(bgColor);
        headerColor = oklchToHex(
          0.27,
          Math.max(0.03, Math.min(0.08, bLch.c > 0.02 ? bLch.c : 0.04)),
          bLch.c > 0.02 ? bLch.h : hLch.h
        );
      } else {
        let targetL = Math.min(0.42, hLch.l);
        let candidate = oklchToHex(targetL, Math.min(0.17, Math.max(0.04, hLch.c)), hLch.h);
        while (getContrastRatio('#FFFFFF', candidate) < 4.6 && targetL > 0.2) {
          targetL -= 0.03;
          candidate = oklchToHex(targetL, Math.min(0.17, Math.max(0.04, hLch.c)), hLch.h);
        }
        headerColor = candidate;
      }
    }
  }

  // 3) 10% 전환 포컬(priceColor) 색채학 조화 & 명도대비 보장
  const cardIsDark = isDarkHexColor(cardColor);
  const [priceH, priceS] = hexToHslTuple(priceColor);
  const isWeirdSicklyGreenPrice = priceH >= 66 && priceH <= 155 && priceS > 25;

  if (!preserveSlot('priceColor')) {
    if (!cardIsDark) {
      if (isWeirdSicklyGreenPrice || getContrastRatio(priceColor, cardColor) < 4.5) {
        priceColor = pickHarmonizedFocalPriceForHeader(headerColor, false);
      }
    } else {
      if (isWeirdSicklyGreenPrice || getContrastRatio(priceColor, cardColor) < 6.0) {
        priceColor = pickHarmonizedFocalPriceForHeader(headerColor, true);
      }
    }
  }

  // 4) 최대 2색 유채색 + 1 주얼리 뉴트럴 규율
  if (!preserveSlot('accentColor')) {
    const chromaticHues: number[] = [];
    for (const hx of [bgColor, headerColor, priceColor, accentColor]) {
      const [h, s, l] = hexToHslTuple(hx);
      const isNeutralChampagne = h >= 34 && h <= 54 && (s <= 68 || l >= 72);
      if (!isNeutralChampagne && s >= 26 && l >= 12 && l <= 88) {
        const exists = chromaticHues.some((ch) => hueCircularDistance(ch, h) <= 38);
        if (!exists) chromaticHues.push(h);
      }
    }
    if (chromaticHues.length > 2) {
      accentColor = pickHarmonizedJewelryAccent(headerColor, priceColor, bgIsDark);
    }
  }

  // 5) 대제목(titleColor) 온도 조화 & AAA 명도대비(>= 7.0:1) 보장
  if (!preserveSlot('titleColor')) {
    const finalBgDark = isDarkHexColor(bgColor);
    if (getContrastRatio(titleColor, bgColor) < 7.0) {
      const hLch = hexToOklch(headerColor);
      titleColor = finalBgDark
        ? oklchToHex(0.975, Math.min(0.008, hLch.c * 0.1), hLch.h)
        : oklchToHex(0.185, Math.min(0.018, hLch.c * 0.2), hLch.h);
      if (getContrastRatio(titleColor, bgColor) < 7.0) {
        titleColor = finalBgDark ? '#F8FAFC' : '#0F172A';
      }
    }
  }

  return {
    ...raw,
    overrideEnabled: true,
    bgColor,
    cardColor,
    headerColor,
    titleColor,
    priceColor,
    accentColor,
    harmonyBadge: raw.harmonyBadge || inferHarmonyBadgeFromColors(bgColor, headerColor, priceColor),
  };
}

export function inferHarmonyBadgeFromColors(
  bgColor: string,
  headerColor: string,
  priceColor: string
): string {
  if (isDarkHexColor(bgColor)) {
    return POP_HARMONY_RULE_META.noir_jewel.badge;
  }
  const [h1, s1] = hexToHslTuple(headerColor);
  const [h2, s2] = hexToHslTuple(priceColor);
  if (s1 < 14 || s2 < 14) {
    return POP_HARMONY_RULE_META.tonal_luxe.badge;
  }
  const dist = hueCircularDistance(h1, h2);
  if (dist <= 28) return POP_HARMONY_RULE_META.tonal_luxe.badge;
  if (dist <= 62) return POP_HARMONY_RULE_META.analogous_atelier.badge;
  if (dist >= 128) return POP_HARMONY_RULE_META.split_comp.badge;
  return POP_HARMONY_RULE_META.triadic_vmd.badge;
}

/**
 * v130 잠금(🔒) 슬롯 중심 OKLCH 자동 조색기
 */
export function harmonizePaletteAroundLockedSlots(
  baseCandidate: PopColorConfig,
  current: PopColorConfig | undefined
): PopColorConfig {
  const locks = current?.lockedSlots;
  if (!locks || !Object.values(locks).some(Boolean) || !current) {
    return sanitizeAndValidatePopPalette(baseCandidate);
  }

  const merged: PopColorConfig = {
    ...baseCandidate,
    lockedSlots: { ...locks },
    manualSlots: { ...(baseCandidate.manualSlots || {}) },
  };

  for (const slot of [
    'bgColor',
    'cardColor',
    'headerColor',
    'titleColor',
    'priceColor',
    'accentColor',
  ] as const) {
    if (locks[slot] && current[slot]) {
      merged[slot] = current[slot];
      merged.manualSlots![slot] = true;
    }
  }

  const bgDark = isDarkHexColor(merged.bgColor);
  const anchorLch = hexToOklch(merged.headerColor);

  if (locks.headerColor && !locks.bgColor) {
    if (bgDark) {
      merged.bgColor = oklchToHex(0.175, Math.min(0.028, anchorLch.c * 0.25), anchorLch.h);
      if (!locks.cardColor) {
        merged.cardColor = oklchToHex(0.225, Math.min(0.036, anchorLch.c * 0.3), anchorLch.h);
      }
    } else {
      merged.bgColor = oklchToHex(0.968, Math.min(0.014, anchorLch.c * 0.14), anchorLch.h);
      if (!locks.cardColor) {
        merged.cardColor = '#FFFFFF';
      }
    }
  }

  if (locks.bgColor && !locks.cardColor) {
    const bLch = hexToOklch(merged.bgColor);
    merged.cardColor = bgDark
      ? oklchToHex(Math.min(0.25, bLch.l + 0.055), Math.min(0.04, bLch.c), bLch.h)
      : '#FFFFFF';
  }

  const cardDark = isDarkHexColor(merged.cardColor || '#FFFFFF');

  if (!locks.priceColor && (locks.headerColor || locks.bgColor)) {
    if (cardDark !== isDarkHexColor(baseCandidate.cardColor || '#FFFFFF')) {
      merged.priceColor = pickHarmonizedFocalPriceForHeader(merged.headerColor, cardDark);
    } else if (getContrastRatio(merged.priceColor, merged.cardColor || '#FFFFFF') < 4.5) {
      merged.priceColor = pickHarmonizedFocalPriceForHeader(merged.headerColor, cardDark);
    }
  }

  if (!locks.accentColor && (locks.headerColor || locks.priceColor || locks.bgColor)) {
    merged.accentColor = pickHarmonizedJewelryAccent(
      merged.headerColor,
      merged.priceColor,
      isDarkHexColor(merged.bgColor)
    );
  }

  if (!locks.titleColor) {
    const finalBgDark = isDarkHexColor(merged.bgColor);
    merged.titleColor = finalBgDark
      ? oklchToHex(0.975, Math.min(0.008, anchorLch.c * 0.1), anchorLch.h)
      : oklchToHex(0.185, Math.min(0.018, anchorLch.c * 0.2), anchorLch.h);
  }

  return sanitizeAndValidatePopPalette(merged);
}

/* ═══════════════════════════════════════════════════════════════════════════
   v130 시안 구조 · 카테고리 · 상품 키워드 · 계절 문맥 인지형 AI 수석 아트디렉터 추천 엔진
   ═══════════════════════════════════════════════════════════════════════════ */
export interface DesignerColorContextInput {
  category?: string;
  tpl?: string;
  variant?: string;
  productText?: string;
  month?: number;
  targetMood?: PopInteriorMood;
  current?: PopColorConfig;
}

const recentGlobalPaletteHistory: string[] = [];
const recentMoodPaletteHistory: Record<PopInteriorMood, string[]> = {
  stone: [],
  objet: [],
  impact: [],
  pop_trend: [],
};

function extractContextSignals(ctx: DesignerColorContextInput): {
  wantedTags: Set<string>;
  preferredMoods: PopInteriorMood[];
  contextLabel: string;
} {
  const tags = new Set<string>();
  const q = `${ctx.productText || ''} ${ctx.category || ''}`.toLowerCase();
  const tpl = ctx.tpl || '';
  const v = ctx.variant || 'A';
  const month = Number(ctx.month) || 5;

  let contextLabel = '매장 주력 시안';

  if ((tpl === 'limited' && v === 'E') || (tpl === 'compare_best3' && v === 'F')) {
    tags.add('dark_stage');
    tags.add('vip');
    contextLabel = '다크 스포트라이트 시안';
  } else if (tpl === 'limited' && (v === 'D' || v === 'F')) {
    tags.add('promo');
    tags.add('festa');
    tags.add('limited');
    contextLabel = '페스타 임팩트 시안';
  } else if (tpl === 'display' && v === 'C') {
    tags.add('display');
    tags.add('vip');
    tags.add('editorial');
    contextLabel = '보증 갤러리 시안';
  } else if (tpl === 'dock_hand' && ['B', 'C', 'D', 'E'].includes(v)) {
    tags.add('handwriting');
    tags.add('promo');
    contextLabel = '현장 손글씨 특가 시안';
  } else if (tpl === 'edge_cutting') {
    tags.add('cutting');
    tags.add('promo');
    contextLabel = '다이컷 엠블럼 시안';
  } else if (
    (tpl === 'everyday' && (v === 'A' || v === 'E')) ||
    (tpl === 'package' && v === 'C') ||
    tpl === 'solution_exp'
  ) {
    tags.add('editorial');
    tags.add('objet');
    contextLabel = '백화점 에디토리얼 시안';
  } else if (tpl === 'compare_best3') {
    tags.add('compare');
    contextLabel = '인기모델 비교 보드';
  } else if (tpl === 'package') {
    tags.add('set');
    contextLabel = '다품목 쇼룸 패키지';
  } else if (tpl === 'mixed_set') {
    tags.add('set');
    tags.add('sub');
    if (v === 'E') {
      tags.add('dark_stage');
      tags.add('vip');
      contextLabel = 'VIP 다크 시어터 혼합 세트';
    } else if (v === 'B' || v === 'C') {
      tags.add('editorial');
      tags.add('objet');
      contextLabel = '한 무대 혼합 에디토리얼 세트';
    } else {
      contextLabel = '일반+구독 한 무대 혼합 세트';
    }
  } else if (tpl === 'hybrid_combo') {
    if (v === 'B') {
      tags.add('dark_stage');
      tags.add('vip');
      contextLabel = '다크 듀얼 라운지 시안';
    } else if (v === 'D' || v === 'E') {
      tags.add('promo');
      tags.add('festa');
      contextLabel = '일반+구독 빅넘버 바우처';
    } else {
      tags.add('editorial');
      tags.add('objet');
      tags.add('sub');
      contextLabel = '일반+구독 듀얼 에디토리얼';
    }
  }

  if (ctx.category === 'sub_single' || ctx.category === 'sub_set') {
    tags.add('sub');
  }
  if (ctx.category === 'general_set' || ctx.category === 'sub_set' || ctx.category === 'mixed_set') {
    tags.add('set');
  }
  if (ctx.category === 'explain') {
    tags.add('explain');
    tags.add('editorial');
  }

  if (/oled|qled|네오|neo|tv|티비|사운드바|홈시네마|프로젝터|98형|85형|77형/.test(q)) {
    tags.add('tv');
    tags.add('oled');
    contextLabel = '프리미엄 TV · 홈시네마';
  }
  if (/비스포크|bespoke|새틴|코타|키친핏/.test(q)) {
    tags.add('bespoke');
    tags.add('editorial');
    contextLabel = '비스포크 인테리어 가전';
  }
  if (/오브제|objet|워시타워|워시콤보|스타일러|에어드레서/.test(q)) {
    tags.add('objet');
    tags.add('washer');
    contextLabel = '오브제 리빙 · 의류케어';
  }
  if (/세탁|건조|콤보|워시/.test(q)) {
    tags.add('washer');
  }
  if (/에어컨|무풍|휘센|냉방|제습|선풍기|서큘레이터|여름|쿨/.test(q)) {
    tags.add('aircon');
    tags.add('summer');
    contextLabel = '쿨링 냉방 · 청정 가전';
  }
  if (/김치|김장|딤채|밥솥|인덕션|식기세척기|정수기|주방|큐커|오븐/.test(q)) {
    tags.add('kitchen');
    if (/김치|김장|딤채/.test(q)) tags.add('kimchi');
    if (/식기세척기/.test(q)) tags.add('dishwasher');
    contextLabel = '프리미엄 키친 · 빌트인';
  }
  if (/혼수|웨딩|신혼|입주|이사/.test(q)) {
    tags.add('wedding');
    tags.add('set');
    contextLabel = '웨딩 · 신혼 · 입주 패키지';
  }
  if (/1등급|으뜸|효율|절전|친환경/.test(q)) {
    tags.add('eco');
  }
  if (/노트북|그램|갤럭시북|맥북|아이패드|모바일|로봇청소기|로보락|게이밍|모니터|pc/.test(q)) {
    tags.add('it');
    if (/게이밍/.test(q)) tags.add('gaming');
    contextLabel = 'AI 스마트 · IT 테크';
  }
  if (/다이슨|에어랩|뷰티|드라이어|안마/.test(q)) {
    tags.add('beauty');
  }
  if (/진열|전시|한정|선착순|총결산|폭탄|초특가|긴급/.test(q)) {
    tags.add('promo');
  }

  if (month >= 6 && month <= 8) tags.add('summer');
  else if (month >= 3 && month <= 5) tags.add('spring');
  else if (month >= 9 && month <= 11) tags.add('autumn');
  else tags.add('winter');

  let preferredMoods: PopInteriorMood[] = ['objet', 'impact', 'stone', 'pop_trend'];
  if (tags.has('dark_stage') || tags.has('oled')) {
    preferredMoods = ['stone', 'objet', 'impact', 'pop_trend'];
  } else if (tags.has('handwriting') || tags.has('festa') || tags.has('cutting')) {
    preferredMoods = ['impact', 'pop_trend', 'objet', 'stone'];
  } else if (tags.has('aircon') || tags.has('wedding')) {
    preferredMoods = ['pop_trend', 'objet', 'impact', 'stone'];
  } else if (tags.has('objet') || tags.has('bespoke') || tags.has('editorial')) {
    preferredMoods = ['objet', 'pop_trend', 'stone', 'impact'];
  }

  return { wantedTags: tags, preferredMoods, contextLabel };
}

export function pickContextAwareDesignerPalette(
  ctx: DesignerColorContextInput
): PopColorConfig {
  const { wantedTags, preferredMoods, contextLabel } = extractContextSignals(ctx);
  const pool = ctx.targetMood
    ? getDesignerPalettesByMood(ctx.targetMood)
    : [...ALL_DESIGNER_POP_PALETTES];

  const recentList = ctx.targetMood
    ? recentMoodPaletteHistory[ctx.targetMood]
    : recentGlobalPaletteHistory;

  const scored = pool.map((pal) => {
    let score = 10;
    const pTags = pal.contextTags || [];
    for (const tg of pTags) {
      if (wantedTags.has(tg)) {
        score += 14;
      }
    }
    if (!ctx.targetMood) {
      const moodRank = preferredMoods.indexOf(pal.mood);
      if (moodRank === 0) score += 16;
      else if (moodRank === 1) score += 9;
      else if (moodRank === 2) score += 4;
    }
    if (
      !ctx.targetMood &&
      pal.dark &&
      (wantedTags.has('handwriting') || (ctx.tpl === 'display' && ctx.variant === 'C'))
    ) {
      score -= 22;
    }
    if (!ctx.targetMood && wantedTags.has('dark_stage') && !pal.dark) {
      score -= 18;
    }
    return { pal, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const curId = ctx.current?.paletteId;
  const freshTop = scored.filter(
    (item) => item.pal.id !== curId && !recentList.includes(item.pal.id)
  );
  const candidateSlice =
    freshTop.length > 0
      ? freshTop.slice(0, Math.min(3, freshTop.length))
      : scored.filter((item) => item.pal.id !== curId).slice(0, 3);

  const topScore = candidateSlice[0]?.score ?? 0;
  const topTier = candidateSlice.filter((c) => c.score >= topScore - 6);
  const chosen =
    topTier[0]?.pal || candidateSlice[0]?.pal || scored[0]?.pal || CURATED_POP_PALETTES[0];

  if (ctx.targetMood) {
    recentMoodPaletteHistory[ctx.targetMood] = [
      chosen.id,
      ...recentMoodPaletteHistory[ctx.targetMood].filter((id) => id !== chosen.id),
    ].slice(0, 7);
  }
  recentGlobalPaletteHistory.splice(
    0,
    recentGlobalPaletteHistory.length,
    ...[chosen.id, ...recentGlobalPaletteHistory.filter((id) => id !== chosen.id)].slice(0, 9)
  );

  const ruleMeta = POP_HARMONY_RULE_META[chosen.harmonyRule || 'split_comp'];
  const baseCfg: PopColorConfig = {
    overrideEnabled: true,
    mood: chosen.mood,
    paletteId: chosen.id,
    paletteName: chosen.name,
    bgColor: chosen.bgColor,
    cardColor: chosen.cardColor,
    headerColor: chosen.headerColor,
    titleColor: chosen.titleColor,
    priceColor: chosen.priceColor,
    accentColor: chosen.accentColor,
    autoContrast: true,
    manualSlots: {},
    lockedSlots: ctx.current?.lockedSlots || {},
    harmonyBadge: ruleMeta.badge,
    designerNote: `${contextLabel} 맞춤 · ${chosen.desc}`,
  };

  return harmonizePaletteAroundLockedSlots(baseCfg, ctx.current);
}

export function pickAiShuffledPalette(
  current: PopColorConfig | undefined,
  targetMood?: PopInteriorMood
): PopColorConfig {
  const mood: PopInteriorMood = targetMood || current?.mood || 'objet';
  const pool = [
    ...CURATED_POP_PALETTES.filter((p) => p.mood === mood),
    ...EXTENDED_ATELIER_PALETTES.filter((p) => p.mood === mood),
  ];
  const recentIds = recentMoodPaletteHistory[mood] || [];
  const maxRemember = Math.max(1, Math.min(7, pool.length - 2));

  let candidates = pool.filter(
    (p) => p.id !== current?.paletteId && !recentIds.includes(p.id)
  );
  if (candidates.length === 0) {
    candidates = pool.filter((p) => p.id !== current?.paletteId);
  }
  if (candidates.length === 0) {
    candidates = [...pool];
  }

  const picked = candidates[0] || pool[0] || CURATED_POP_PALETTES[0];

  recentMoodPaletteHistory[mood] = [
    picked.id,
    ...recentIds.filter((id) => id !== picked.id),
  ].slice(0, maxRemember);

  const ruleMeta = POP_HARMONY_RULE_META[picked.harmonyRule || 'split_comp'];
  return harmonizePaletteAroundLockedSlots(
    {
      overrideEnabled: true,
      mood,
      paletteId: picked.id,
      paletteName: picked.name,
      bgColor: picked.bgColor,
      cardColor: picked.cardColor,
      headerColor: picked.headerColor,
      titleColor: picked.titleColor,
      priceColor: picked.priceColor,
      accentColor: picked.accentColor,
      autoContrast: true,
      manualSlots: {},
      lockedSlots: current?.lockedSlots || {},
      harmonyBadge: ruleMeta.badge,
      designerNote: picked.desc,
    },
    current
  );
}

export function synthesizePromptMoodPalette(
  promptText: string,
  current?: PopColorConfig
): PopColorConfig {
  const q = String(promptText || '').trim().toLowerCase();
  if (!q) {
    return pickAiShuffledPalette(current);
  }

  const themedPresets: Array<{
    keywords: RegExp;
    mood: PopInteriorMood;
    harmonyRule: PopColorHarmonyRule;
    name: string;
    note: string;
    bgColor: string;
    cardColor: string;
    headerColor: string;
    titleColor: string;
    priceColor: string;
    accentColor: string;
  }> = [
    {
      keywords: /여름|시원|에어컨|무풍|얼음|냉방|쿨|바다|아이스|블루|청량/,
      mood: 'pop_trend',
      harmonyRule: 'tonal_luxe',
      name: '글래시어 아이스 × 마린 코발트',
      note: '붉은기 없는 아이스 미스트 대지와 마린 코발트 톤온톤으로 시각적 체감 온도를 낮춘 쿨링 배색',
      bgColor: '#F0F8FF',
      cardColor: '#FFFFFF',
      headerColor: '#0369A1',
      titleColor: '#0C253B',
      priceColor: '#1D4ED8',
      accentColor: '#BAE6FD',
    },
    {
      keywords: /크리스마스|연말|홀리데이|산타|겨울|성탄|벨벳/,
      mood: 'pop_trend',
      harmonyRule: 'split_comp',
      name: '홀리데이 벨벳 포레스트 × 샴페인 골드',
      note: '깊은 전나무 다크 그린 위에 벨벳 크림슨과 샴페인 골드를 매치한 연말 플래그십 배색',
      bgColor: '#0E241B',
      cardColor: '#163528',
      headerColor: '#991B1B',
      titleColor: '#FFFBEB',
      priceColor: '#FDE047',
      accentColor: '#E6BE68',
    },
    {
      keywords: /혼수|웨딩|신혼|봄|벚꽃|핑크|로맨틱|블러시|화사/,
      mood: 'pop_trend',
      harmonyRule: 'analogous_atelier',
      name: '웨딩 실크블러시 × 로즈 버건디',
      note: '은은한 실크 블러시 여백과 로즈 버건디·샴페인 골드로 우아한 웨딩 부티크 감성을 연출합니다',
      bgColor: '#FDF6F7',
      cardColor: '#FFFFFF',
      headerColor: '#9F1239',
      titleColor: '#211216',
      priceColor: '#E11D48',
      accentColor: '#F3D088',
    },
    {
      keywords: /비스포크|베이지|캐시미어|모카|크림|거실|인테리어|차분|따뜻한화이트/,
      mood: 'objet',
      harmonyRule: 'analogous_atelier',
      name: '캐시미어 베이지 × 모카 에스프레소',
      note: '새틴 베이지 가전과 자연스럽게 어우러지는 캐시미어 크림과 에스프레소 브라운 인접색 조화',
      bgColor: '#F7F3ED',
      cardColor: '#FFFFFF',
      headerColor: '#4A3528',
      titleColor: '#1D1714',
      priceColor: '#B91C1C',
      accentColor: '#E2C290',
    },
    {
      keywords: /성수|팝업|감성|트렌디|편집샵|매거진|화보|에디토리얼|세련/,
      mood: 'pop_trend',
      harmonyRule: 'split_comp',
      name: '성수 아틀리에 크림 × 코발트 & 테라코타',
      note: '따뜻한 버터크림 종이 질감 위에 딥 코발트와 테라코타 포컬을 얹은 갤러리 포스터 감성',
      bgColor: '#FBF7EE',
      cardColor: '#FFFFFF',
      headerColor: '#1E3A8A',
      titleColor: '#161922',
      priceColor: '#C2410C',
      accentColor: '#FDE68A',
    },
    {
      keywords: /스위스|미니멀|모던|깔끔|심플|애플|무채색|모노/,
      mood: 'objet',
      harmonyRule: 'tonal_luxe',
      name: '스위스 뮤지엄 화이트 × 제트 오닉스',
      note: '장식 색을 덜어낸 블랙&화이트 타이포 구조 위에 단 하나의 크림슨 가격 포컬만 남긴 모던 배색',
      bgColor: '#F7F7F8',
      cardColor: '#FFFFFF',
      headerColor: '#18181B',
      titleColor: '#09090B',
      priceColor: '#D90429',
      accentColor: '#D4A84B',
    },
    {
      keywords: /가을|김장|김치|추석|명절|브라운|우드|원목|테라코타/,
      mood: 'objet',
      harmonyRule: 'analogous_atelier',
      name: '어텀 샌드린넨 × 시나몬 테라코타',
      note: '따뜻한 샌드 린넨 대지와 시나몬 브라운·테라코타가 어우러진 가을 키친 아틀리에 배색',
      bgColor: '#FAF3EC',
      cardColor: '#FFFFFF',
      headerColor: '#7C2D12',
      titleColor: '#1E1612',
      priceColor: '#C2410C',
      accentColor: '#F6C47B',
    },
    {
      keywords: /럭셔리|고급|블랙|골드|백화점|vip|프리미엄|호텔|라운지/,
      mood: 'stone',
      harmonyRule: 'noir_jewel',
      name: 'VIP 오닉스 느와르 × 24K 샴페인 골드',
      note: '깊은 웜 오닉스 무대와 브론즈 블랙 앵커 위에 24K 골드 숫자가 보석처럼 빛나는 VIP 다크 배색',
      bgColor: '#101218',
      cardColor: '#181C25',
      headerColor: '#2B2317',
      titleColor: '#FAF8F5',
      priceColor: '#FACC15',
      accentColor: '#D4A84B',
    },
    {
      keywords: /노랑|옐로|마트|폭탄|초특가|할인|세일|강렬|눈에확/,
      mood: 'impact',
      harmonyRule: 'triadic_vmd',
      name: '선버스트 옐로우 × 딥 크림슨 VMD',
      note: '원거리 시인성이 가장 뛰어난 선버스트 옐로우 대지 + 순백 카드 + 딥크림슨 압축 특가 배색',
      bgColor: '#FEF08A',
      cardColor: '#FFFFFF',
      headerColor: '#B91C1C',
      titleColor: '#111827',
      priceColor: '#D90429',
      accentColor: '#FACC15',
    },
    {
      keywords: /네이비|남색|블루골드|신뢰|정통|임페리얼/,
      mood: 'impact',
      harmonyRule: 'triadic_vmd',
      name: '프레스티지 크림 × 임페리얼 네이비',
      note: '백화점 정기 세일의 품격과 명확한 가격 대비를 동시에 갖춘 임페리얼 네이비 & 크림슨 조화',
      bgColor: '#FAF8F3',
      cardColor: '#FFFFFF',
      headerColor: '#172554',
      titleColor: '#0F172A',
      priceColor: '#D90429',
      accentColor: '#FDE68A',
    },
    {
      keywords: /게이밍|사이버|네온|테크|미래|oled|시네마/,
      mood: 'stone',
      harmonyRule: 'tonal_luxe',
      name: '하이테크 티타늄 × 글래시어 시안',
      note: '티타늄 다크 슬레이트와 아이스 시안 포컬로 하이테크 디스플레이의 선명함을 극대화합니다',
      bgColor: '#0D1522',
      cardColor: '#152235',
      headerColor: '#0369A1',
      titleColor: '#F8FAFC',
      priceColor: '#38BDF8',
      accentColor: '#7DD3FC',
    },
    {
      keywords: /보라|라벤더|퍼플|뷰티|향기|플럼/,
      mood: 'pop_trend',
      harmonyRule: 'analogous_atelier',
      name: '실크 라벤더 미스트 × 딥 플럼 & 로즈',
      note: '우아한 라벤더 미스트 여백 위에 딥 플럼과 로즈베리 포컬을 얹은 뷰티 부티크 톤',
      bgColor: '#F8F5FB',
      cardColor: '#FFFFFF',
      headerColor: '#4C1D95',
      titleColor: '#1A1228',
      priceColor: '#BE123C',
      accentColor: '#E9D5FF',
    },
    {
      keywords: /초록|그린|친환경|1등급|효율|자연|민트|세이지|보타닉|올리브/,
      mood: 'objet',
      harmonyRule: 'split_comp',
      name: '오브제 한지 아이보리 × 포레스트 세이지',
      note: '차분한 한지 아이보리 여백과 포레스트 세이지 앵커, 크림슨 포컬의 백화점 정석 분할보색',
      bgColor: '#F6F4EE',
      cardColor: '#FFFFFF',
      headerColor: '#1B4332',
      titleColor: '#141A17',
      priceColor: '#C8102E',
      accentColor: '#D4A84B',
    },
  ];

  const matched = themedPresets.find((p) => p.keywords.test(q));
  if (matched) {
    const ruleMeta = POP_HARMONY_RULE_META[matched.harmonyRule];
    return harmonizePaletteAroundLockedSlots(
      {
        overrideEnabled: true,
        mood: matched.mood,
        paletteId: 'ai_prompt_' + Date.now().toString(36),
        paletteName: matched.name,
        bgColor: matched.bgColor,
        cardColor: matched.cardColor,
        headerColor: matched.headerColor,
        titleColor: matched.titleColor,
        priceColor: matched.priceColor,
        accentColor: matched.accentColor,
        autoContrast: true,
        manualSlots: {},
        lockedSlots: current?.lockedSlots || {},
        harmonyBadge: ruleMeta.badge,
        designerNote: matched.note,
      },
      current
    );
  }

  const wantsDark = /어두|다크|밤|블랙|느와르|무드|심야/.test(q);
  const hash = Array.from(q).reduce((acc, ch) => (acc * 33 + ch.charCodeAt(0)) >>> 0, 5381);
  const designerAnchorHues = [25, 42, 158, 196, 232, 255, 282, 348];
  const baseHue = designerAnchorHues[hash % designerAnchorHues.length];

  if (wantsDark) {
    const bgHex = oklchToHex(0.175, 0.022, baseHue);
    const cardHex = oklchToHex(0.225, 0.028, baseHue);
    const headerHex = oklchToHex(0.32, 0.085, baseHue);
    const priceHex = baseHue >= 190 && baseHue <= 235 ? '#FDE047' : '#FACC15';
    return harmonizePaletteAroundLockedSlots(
      {
        overrideEnabled: true,
        mood: 'stone',
        paletteId: 'ai_oklch_' + Date.now().toString(36),
        paletteName: `AI 아틀리에 다크 (${promptText.trim().slice(0, 10)})`,
        bgColor: bgHex,
        cardColor: cardHex,
        headerColor: headerHex,
        titleColor: oklchToHex(0.975, 0.006, baseHue),
        priceColor: priceHex,
        accentColor: '#D4A84B',
        autoContrast: true,
        manualSlots: {},
        lockedSlots: current?.lockedSlots || {},
        harmonyBadge: POP_HARMONY_RULE_META.noir_jewel.badge,
        designerNote: `"${promptText.trim().slice(0, 18)}" 감성을 OKLCH 느와르 쥬얼 대비로 조색한 커스텀 다크 배색`,
      },
      current
    );
  }

  const bgHex = oklchToHex(0.968, 0.012, baseHue);
  const headerHex = oklchToHex(0.33, 0.095, baseHue);
  const priceHex = pickHarmonizedFocalPriceForHeader(headerHex, false);
  const accentHex = pickHarmonizedJewelryAccent(headerHex, priceHex, false);
  return harmonizePaletteAroundLockedSlots(
    {
      overrideEnabled: true,
      mood: 'objet',
      paletteId: 'ai_oklch_' + Date.now().toString(36),
      paletteName: `AI 아틀리에 (${promptText.trim().slice(0, 10)})`,
      bgColor: bgHex,
      cardColor: '#FFFFFF',
      headerColor: headerHex,
      titleColor: oklchToHex(0.185, 0.016, baseHue),
      priceColor: priceHex,
      accentColor: accentHex,
      autoContrast: true,
      manualSlots: {},
      lockedSlots: current?.lockedSlots || {},
      harmonyBadge: inferHarmonyBadgeFromColors(bgHex, headerHex, priceHex),
      designerNote: `"${promptText.trim().slice(0, 18)}" 무드를 OKLCH 60·30·10 색온도 균형으로 설계한 디자이너 배색`,
    },
    current
  );
}

export function applyCuratedPaletteToConfig(
  palette: CuratedPopPalette,
  autoContrast = true,
  current?: PopColorConfig
): PopColorConfig {
  const ruleMeta = POP_HARMONY_RULE_META[palette.harmonyRule || 'split_comp'];
  const base: PopColorConfig = {
    overrideEnabled: true,
    mood: palette.mood,
    paletteId: palette.id,
    paletteName: palette.name,
    bgColor: palette.bgColor,
    cardColor: palette.cardColor,
    headerColor: palette.headerColor,
    titleColor: palette.titleColor,
    priceColor: palette.priceColor,
    accentColor: palette.accentColor,
    autoContrast,
    manualSlots: {},
    lockedSlots: current?.lockedSlots || {},
    harmonyBadge: ruleMeta.badge,
    designerNote: palette.desc,
  };
  return current?.lockedSlots && Object.values(current.lockedSlots).some(Boolean)
    ? harmonizePaletteAroundLockedSlots(base, current)
    : base;
}

export function splitIntoDesignTiles(raw: string, fallback = '단독특가'): string[] {
  const cleaned = String(raw || '')
    .replace(/\s+/g, '')
    .trim();
  const target = cleaned.length >= 2 ? cleaned : fallback;
  return Array.from(target).slice(0, 8);
}

export function getTypoFontMeta(cfg?: Partial<PopTypoConfig> | null) {
  const style: PopTypoStyle = cfg?.style || 'modern';
  const found =
    POP_TYPO_STYLE_OPTIONS.find((o) => o.id === style) || POP_TYPO_STYLE_OPTIONS[0];
  const explicitFont = cfg?.fontId ? getPopFontMetaById(cfg.fontId) : null;
  const explicitNumFont = cfg?.numberFontId ? getPopFontMetaById(cfg.numberFontId) : null;

  const rawTitle = Number(cfg?.titleScale);
  const rawPrice = Number(cfg?.priceScale);
  const titleScale =
    Number.isFinite(rawTitle) && rawTitle > 0 ? Math.max(0.15, Math.min(6.0, rawTitle)) : 1;
  const priceScale =
    Number.isFinite(rawPrice) && rawPrice > 0 ? Math.max(0.15, Math.min(6.0, rawPrice)) : 1;

  return {
    style,
    fontId: explicitFont?.id || found.defaultFontId,
    headlineFamily: explicitFont ? explicitFont.cssFamily : found.fontFamilyHeadline,
    numberFamily: explicitNumFont ? explicitNumFont.cssFamily : found.fontFamilyNumber,
    titleScale,
    priceScale,
    headlineWeight: cfg?.headlineWeight || 900,
    bodyWeight: cfg?.bodyWeight || 700,
    isMarker: style === 'marker' || cfg?.fontId === 'gaegu' || cfg?.fontId === 'nanum_pen',
    isImpact:
      style === 'impact' ||
      cfg?.fontId === 'black_han' ||
      cfg?.fontId === 'gasoek' ||
      cfg?.fontId === 'bagel_fat',
    isEditorial:
      style === 'editorial' || cfg?.fontId === 'gowun_batang' || cfg?.fontId === 'noto_serif',
  };
}

export function applySectorStyleOverride(
  baseStyle: React.CSSProperties,
  override?: SectorStyleOverride
): React.CSSProperties {
  if (!override) return baseStyle;
  const next: React.CSSProperties = { ...baseStyle };

  if (override.fontId) {
    const fm = getPopFontMetaById(override.fontId);
    next.fontFamily = fm.cssFamily;
    if (fm.singleWeight && override.weight) {
      if (override.weight >= 850) {
        next.WebkitTextStroke = '0.6px currentColor';
      } else if (override.weight <= 350) {
        next.letterSpacing = '0.02em';
      }
    }
  }

  if (override.weight && Number.isFinite(override.weight)) {
    next.fontWeight = Math.max(100, Math.min(900, Math.round(override.weight)));
  }

  if (override.color && override.color.trim() !== '') {
    const trimmedCol = override.color.trim();
    next.color = trimmedCol;
    if (baseStyle.fill !== undefined) {
      next.fill = trimmedCol;
    }
  }

  if (override.sizePct && Number.isFinite(override.sizePct) && override.sizePct !== 100) {
    const ratio = Math.max(0.1, Math.min(8.0, override.sizePct / 100));
    const origFs = baseStyle.fontSize;
    if (typeof origFs === 'number') {
      next.fontSize = `${Math.max(8, Math.round(origFs * ratio * 10) / 10)}px`;
    } else if (typeof origFs === 'string') {
      const pxMatch = origFs.match(/^([0-9.]+)px$/i);
      if (pxMatch) {
        next.fontSize = `${Math.max(8, Math.round(parseFloat(pxMatch[1]) * ratio * 10) / 10)}px`;
      } else {
        next.fontSize = `calc(${origFs} * ${ratio.toFixed(3)})`;
      }
    } else {
      next.fontSize = `${Math.round(ratio * 100)}%`;
    }
  }

  return next;
}

export function isMeaningfulPopValue(raw: string | number | null | undefined): boolean {
  if (raw == null) return false;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && Math.abs(raw) > 0;
  }
  const s = String(raw).trim();
  if (!s) return false;
  const compact = s.replace(/[\s,]/g, '');
  if (
    /^[+-]?0(?:\.0+)?(?:원|만원|만|%|개|구좌|개월)?$/i.test(compact) ||
    /^(?:즉시할인|캐시백|포인트|L\.?POINT|할인|혜택|카드할인|청구할인)[:\s+-]*0(?:원|만원|만)?$/i.test(
      compact
    ) ||
    compact === '-' ||
    compact === '없음' ||
    compact === '미적용'
  ) {
    return false;
  }
  return true;
}

export function loadSavedUserPopPalettes(): SavedUserPopPalette[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_POP_PALETTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserPopPalette(
  cfg: PopColorConfig,
  customName?: string
): SavedUserPopPalette[] {
  const list = loadSavedUserPopPalettes();
  const entry: SavedUserPopPalette = {
    id: 'upal_' + Date.now().toString(36),
    name: (customName || cfg.paletteName || '내 매장 커스텀 컬러').trim(),
    mood: cfg.mood,
    bgColor: cfg.bgColor,
    cardColor: cfg.cardColor,
    headerColor: cfg.headerColor,
    titleColor: cfg.titleColor,
    priceColor: cfg.priceColor,
    accentColor: cfg.accentColor,
    createdAt: Date.now(),
    harmonyBadge: cfg.harmonyBadge,
    designerNote: cfg.designerNote,
  };
  const next = [entry, ...list].slice(0, 16);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(SAVED_POP_PALETTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }
  return next;
}

export function deleteUserPopPalette(id: string): SavedUserPopPalette[] {
  const next = loadSavedUserPopPalettes().filter((p) => p.id !== id);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(SAVED_POP_PALETTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
