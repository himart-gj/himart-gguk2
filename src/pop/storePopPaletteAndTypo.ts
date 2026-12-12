import type React from 'react';

/**
 * 4대 AI 감성 조색 무드 ('pop_trend' 신설 + 기존 'stone' | 'objet' | 'impact' 완벽 하위호환)
 */
export type PopInteriorMood = 'stone' | 'objet' | 'impact' | 'pop_trend';

export type PopTypoStyle = 'modern' | 'marker' | 'impact' | 'editorial';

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
}

export const SAVED_POP_PALETTES_STORAGE_KEY = 'himart_store_pop_saved_palettes_v1';

/**
 * 4가지 확실한 AI 감성 느낌 버튼 정의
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
    label: '럭셔리 다크 (스톤월·프리미엄관)',
    shortLabel: '럭셔리 다크',
    badge: '갤러리 골드·시안',
    desc: '어두운 스톤월과 블랙 가전 위에서 골드·네온 포인트가 강렬하게 살아나는 하이엔드 다크 톤',
  },
  {
    id: 'objet',
    label: '백화점 클린 (오브제·비스포크)',
    shortLabel: '백화점 클린',
    badge: '아이보리·세이지',
    desc: '밝고 기품 있는 백화점 쇼룸 감성으로 제품 본연의 색감을 돋보이게 하는 클린 에디토리얼 톤',
  },
  {
    id: 'impact',
    label: '하이임팩트 특가 (초강력 세일즈)',
    shortLabel: '하이임팩트 특가',
    badge: '크림슨·코발트·옐로',
    desc: '8m 밖에서도 단번에 발길을 세우는 초고대비 레드·코발트·선버스트 옐로우 행사 폭격 톤',
  },
  {
    id: 'pop_trend',
    label: '팝아트 · 시즌 보색 (트렌디 컬러)',
    shortLabel: '팝아트·보색',
    badge: '비비드 투톤·팝아트',
    desc: '민트×코랄, 퍼플×레몬, 스카이×탠저린 등 확연하고 감각적으로 분위기를 바꾸는 트렌디 보색 톤',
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

export const CURATED_POP_PALETTES: readonly CuratedPopPalette[] = [
  // ==================== 1. 럭셔리 다크 (stone · 8종) ====================
  {
    id: 'stone_onyx_gold',
    mood: 'stone',
    name: '차콜 오닉스 × 샴페인 골드',
    desc: 'TV 스톤월 1순위 시그니처 다크 골드',
    bgColor: '#12151E',
    cardColor: '#1C2230',
    headerColor: '#D4A84B',
    titleColor: '#F8FAFC',
    priceColor: '#FACC15',
    accentColor: '#F59E0B',
    dark: true,
  },
  {
    id: 'stone_titanium_ice',
    mood: 'stone',
    name: '티타늄 네이비 × 일렉트릭 시안',
    desc: 'Micro RGB · Mini LED 테크니컬 다크',
    bgColor: '#0C1626',
    cardColor: '#15253D',
    headerColor: '#0284C7',
    titleColor: '#F1F5F9',
    priceColor: '#38BDF8',
    accentColor: '#22D3EE',
    dark: true,
  },
  {
    id: 'stone_obsidian_crimson',
    mood: 'stone',
    name: '옵시디언 블랙 × 루비 크림슨',
    desc: '다크 월 위에서 가격과 헤더가 강렬히 꽂히는 고대비',
    bgColor: '#141318',
    cardColor: '#211F28',
    headerColor: '#E60012',
    titleColor: '#FFFFFF',
    priceColor: '#FF4D5E',
    accentColor: '#FB7185',
    dark: true,
  },
  {
    id: 'stone_emerald_noir',
    mood: 'stone',
    name: '에메랄드 느와르 × 민트 골드',
    desc: '고효율 1등급·워시타워 다크 그린 럭셔리',
    bgColor: '#0D1D1A',
    cardColor: '#152E29',
    headerColor: '#10B981',
    titleColor: '#ECFDF5',
    priceColor: '#FDE047',
    accentColor: '#34D399',
    dark: true,
  },
  {
    id: 'stone_velvet_royal',
    mood: 'stone',
    name: '벨벳 로얄네이비 × 크라운 골드',
    desc: '삼성 플래그십 라인업 맞춤 노블 네이비',
    bgColor: '#0E1730',
    cardColor: '#17254A',
    headerColor: '#2563EB',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#FBBF24',
    dark: true,
  },
  {
    id: 'stone_plum_rose',
    mood: 'stone',
    name: '딥 플럼 버건디 × 로즈 샴페인',
    desc: 'OLED·김치냉장고 VIP 부티크 와인 다크',
    bgColor: '#1F1019',
    cardColor: '#311928',
    headerColor: '#BE123C',
    titleColor: '#FFF1F2',
    priceColor: '#FDBA74',
    accentColor: '#F43F5E',
    dark: true,
  },
  {
    id: 'stone_cyber_violet',
    mood: 'stone',
    name: '코스믹 바이올렛 × 네온 라임',
    desc: '게이밍·IT·모토피아 하이테크 다크',
    bgColor: '#151129',
    cardColor: '#221C42',
    headerColor: '#7C3AED',
    titleColor: '#F5F3FF',
    priceColor: '#BEF264',
    accentColor: '#A855F7',
    dark: true,
  },
  {
    id: 'stone_espresso_bronze',
    mood: 'stone',
    name: '에스프레소 월넛 × 앰버 브론즈',
    desc: '우드 상담 테이블·주방 빌트인 브라운 다크',
    bgColor: '#1D1714',
    cardColor: '#2C231E',
    headerColor: '#D97706',
    titleColor: '#FEF3C7',
    priceColor: '#FBBF24',
    accentColor: '#F59E0B',
    dark: true,
  },

  // ==================== 2. 백화점 클린 (objet · 8종) ====================
  {
    id: 'objet_ivory_sage',
    mood: 'objet',
    name: '오브제 웜아이보리 × 포레스트 세이지',
    desc: '워시타워·오브제 세탁가전 1순위 조화 톤',
    bgColor: '#F4F1EA',
    cardColor: '#FFFFFF',
    headerColor: '#1B4332',
    titleColor: '#14211B',
    priceColor: '#C81E32',
    accentColor: '#2D6A4F',
    dark: false,
  },
  {
    id: 'objet_sand_navy',
    mood: 'objet',
    name: '비스포크 샌드 × 로얄 코발트',
    desc: '비스포크 AI 콤보 실버·화이트 완벽 매칭',
    bgColor: '#EEF3FA',
    cardColor: '#FFFFFF',
    headerColor: '#1428A0',
    titleColor: '#0F172A',
    priceColor: '#DC2626',
    accentColor: '#2563EB',
    dark: false,
  },
  {
    id: 'objet_linen_terracotta',
    mood: 'objet',
    name: '린넨 크림 × 테라코타 브론즈',
    desc: '웨딩·혼수·키친핏 따뜻한 부티크 쇼룸 톤',
    bgColor: '#FAF2E8',
    cardColor: '#FFFDFB',
    headerColor: '#7C2D12',
    titleColor: '#291811',
    priceColor: '#C2410C',
    accentColor: '#D97706',
    dark: false,
  },
  {
    id: 'objet_mist_cerulean',
    mood: 'objet',
    name: '아쿠아 워터미스트 × 세룰리안 블루',
    desc: '에어컨·세탁·청정·설치솔루션 상쾌한 클린 톤',
    bgColor: '#E6F4FA',
    cardColor: '#FFFFFF',
    headerColor: '#0369A1',
    titleColor: '#0C2D48',
    priceColor: '#0284C7',
    accentColor: '#0EA5E9',
    dark: false,
  },
  {
    id: 'objet_oat_burgundy',
    mood: 'objet',
    name: '로즈 오트밀 × 노블 버건디',
    desc: '김치냉장고·밥솥·주방 프리미엄 클래식 톤',
    bgColor: '#F9EEF0',
    cardColor: '#FFFFFF',
    headerColor: '#881337',
    titleColor: '#2A1019',
    priceColor: '#E11D48',
    accentColor: '#BE123C',
    dark: false,
  },
  {
    id: 'objet_champagne_gold',
    mood: 'objet',
    name: '알파인 펄화이트 × 샴페인 골드',
    desc: '진열정품 보증·VIP 패키지 화이트 골드',
    bgColor: '#F7F4EB',
    cardColor: '#FFFFFF',
    headerColor: '#854D0E',
    titleColor: '#1C1917',
    priceColor: '#B45309',
    accentColor: '#CA8A04',
    dark: false,
  },
  {
    id: 'objet_lavender_slate',
    mood: 'objet',
    name: '소프트 라벤더 × 딥 인디고',
    desc: '뷰티·청소기·소형가전 세련된 라벤더 클린',
    bgColor: '#F1EFFB',
    cardColor: '#FFFFFF',
    headerColor: '#3730A3',
    titleColor: '#1E1B4B',
    priceColor: '#DB2777',
    accentColor: '#4F46E5',
    dark: false,
  },
  {
    id: 'objet_pistachio_olive',
    mood: 'objet',
    name: '피스타치오 민트 × 올리브 우드',
    desc: '1인가구·주방소형 산뜻한 보태니컬 톤',
    bgColor: '#ECF6EE',
    cardColor: '#FFFFFF',
    headerColor: '#166534',
    titleColor: '#14291A',
    priceColor: '#EA580C',
    accentColor: '#15803D',
    dark: false,
  },

  // ==================== 3. 하이임팩트 특가 (impact · 8종) ====================
  {
    id: 'impact_himart_crimson',
    mood: 'impact',
    name: '하이마트 시그니처 레드 × 선버스트 옐로',
    desc: '단독특가·손글씨·긴급할인 최고 주목도',
    bgColor: '#FEE2E2',
    cardColor: '#FFFFFF',
    headerColor: '#E60012',
    titleColor: '#111827',
    priceColor: '#E60012',
    accentColor: '#F59E0B',
    dark: false,
  },
  {
    id: 'impact_yellow_bomber',
    mood: 'impact',
    name: '선버스트 옐로우 × 크림슨 폭격',
    desc: '매대 앞 발길을 멈추게 하는 노란 바탕 특가표',
    bgColor: '#FEF08A',
    cardColor: '#FFFBEB',
    headerColor: '#DC2626',
    titleColor: '#111827',
    priceColor: '#DC2626',
    accentColor: '#1D4ED8',
    dark: false,
  },
  {
    id: 'impact_electric_cobalt',
    mood: 'impact',
    name: '일렉트릭 코발트 × 레드 타일',
    desc: '본사 남색 타일 손글씨 공식 진화형',
    bgColor: '#DBEAFE',
    cardColor: '#FFFFFF',
    headerColor: '#1D4ED8',
    titleColor: '#0F172A',
    priceColor: '#E60012',
    accentColor: '#F59E0B',
    dark: false,
  },
  {
    id: 'impact_mega_blackyellow',
    mood: 'impact',
    name: '블랙 프라이데이 × 네온 옐로우',
    desc: '입구 A보드·한정수량 도어버스터 최강 대비',
    bgColor: '#090D16',
    cardColor: '#161E2E',
    headerColor: '#FACC15',
    titleColor: '#FFFFFF',
    priceColor: '#FACC15',
    accentColor: '#EF4444',
    dark: true,
  },
  {
    id: 'impact_crimson_poster',
    mood: 'impact',
    name: '올레드 크림슨 × 순백 화이트',
    desc: '바탕 자체가 강렬한 레드로 시선을 장악하는 포스터',
    bgColor: '#BE123C',
    cardColor: '#881337',
    headerColor: '#FACC15',
    titleColor: '#FFFFFF',
    priceColor: '#FEF08A',
    accentColor: '#FDE047',
    dark: true,
  },
  {
    id: 'impact_vermilion_navy',
    mood: 'impact',
    name: '버밀리온 오렌지 × 딥 네이비',
    desc: '주말 총결산·선착순 핫딜 에너지',
    bgColor: '#FFEDD5',
    cardColor: '#FFFFFF',
    headerColor: '#EA580C',
    titleColor: '#0F172A',
    priceColor: '#D90429',
    accentColor: '#1E3A8A',
    dark: false,
  },
  {
    id: 'impact_sapphire_gold',
    mood: 'impact',
    name: '딥 사파이어 × 썬더 골드',
    desc: '대형 행잉·비교표·구독 특별전 블루&골드',
    bgColor: '#1E3A8A',
    cardColor: '#172554',
    headerColor: '#FACC15',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#38BDF8',
    dark: true,
  },
  {
    id: 'impact_emerald_orange',
    mood: 'impact',
    name: '비비드 에메랄드 × 핫 오렌지',
    desc: '으뜸효율 환급·보상판매 특별전',
    bgColor: '#D1FAE5',
    cardColor: '#FFFFFF',
    headerColor: '#047857',
    titleColor: '#064E3B',
    priceColor: '#EA580C',
    accentColor: '#D97706',
    dark: false,
  },

  // ==================== 4. 팝아트 · 시즌 보색 (pop_trend · 10종) ====================
  {
    id: 'pop_mint_coral',
    mood: 'pop_trend',
    name: '네온 민트 × 핫 코랄 팝아트',
    desc: '젊고 경쾌한 보색 대비로 시선을 사로잡는 팝아트',
    bgColor: '#CCFBF1',
    cardColor: '#FFFFFF',
    headerColor: '#F43F5E',
    titleColor: '#0F172A',
    priceColor: '#E11D48',
    accentColor: '#0D9488',
    dark: false,
  },
  {
    id: 'pop_violet_lemon',
    mood: 'pop_trend',
    name: '일렉트릭 퍼플 × 레몬 옐로우',
    desc: '컷팅·Z세대·소형가전 최고의 팝아트 보색',
    bgColor: '#EDE9FE',
    cardColor: '#FFFFFF',
    headerColor: '#6D28D9',
    titleColor: '#1E1B4B',
    priceColor: '#DB2777',
    accentColor: '#EAB308',
    dark: false,
  },
  {
    id: 'pop_sky_tangerine',
    mood: 'pop_trend',
    name: '스카이 블루 × 탠저린 오렌지',
    desc: '여름 냉방·청량감과 특가 포인트를 동시에 잡는 보색',
    bgColor: '#E0F2FE',
    cardColor: '#FFFFFF',
    headerColor: '#0284C7',
    titleColor: '#0C4A6E',
    priceColor: '#EA580C',
    accentColor: '#F97316',
    dark: false,
  },
  {
    id: 'pop_pink_royal',
    mood: 'pop_trend',
    name: '버블검 핑크 × 로얄 네이비',
    desc: '신학기·혼수·선물 시즌 화사한 팝 쇼룸',
    bgColor: '#FCE7F3',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A8A',
    titleColor: '#1E1B4B',
    priceColor: '#DB2777',
    accentColor: '#EC4899',
    dark: false,
  },
  {
    id: 'pop_comic_popart',
    mood: 'pop_trend',
    name: '아메리칸 코믹 옐로 × 시안 × 마젠타',
    desc: '정통 팝아트 포스터·커팅 엠블럼 시그니처',
    bgColor: '#FEF9C3',
    cardColor: '#FFFFFF',
    headerColor: '#0369A1',
    titleColor: '#111827',
    priceColor: '#E11D48',
    accentColor: '#7C3AED',
    dark: false,
  },
  {
    id: 'pop_christmas_festa',
    mood: 'pop_trend',
    name: '윈터 홀리데이 그린 × 크림슨 골드',
    desc: '연말 총결산·크리스마스 시즌 스페셜',
    bgColor: '#143326',
    cardColor: '#1D4735',
    headerColor: '#E11D48',
    titleColor: '#FFFBEB',
    priceColor: '#FDE047',
    accentColor: '#F59E0B',
    dark: true,
  },
  {
    id: 'pop_peach_teal',
    mood: 'pop_trend',
    name: '피치 살몬 × 딥 오션틸',
    desc: '주방·다이닝 코너 감각적인 북유럽 보색',
    bgColor: '#FFEDD5',
    cardColor: '#FFFDF9',
    headerColor: '#0F766E',
    titleColor: '#134E4A',
    priceColor: '#E11D48',
    accentColor: '#EA580C',
    dark: false,
  },
  {
    id: 'pop_lime_indigo',
    mood: 'pop_trend',
    name: '애시드 라임 × 딥 인디고',
    desc: '모바일·IT·청소기 에너제틱 하이테크 팝',
    bgColor: '#ECFCCB',
    cardColor: '#FFFFFF',
    headerColor: '#312E81',
    titleColor: '#1E1B4B',
    priceColor: '#DC2626',
    accentColor: '#65A30D',
    dark: false,
  },
  {
    id: 'pop_cherry_cream',
    mood: 'pop_trend',
    name: '체리 블라썸 × 크림 버건디',
    desc: '봄 웨딩·이사철 화사하고 기품 있는 시즌 톤',
    bgColor: '#FFF1F2',
    cardColor: '#FFFFFF',
    headerColor: '#BE123C',
    titleColor: '#3F101E',
    priceColor: '#E11D48',
    accentColor: '#0D9488',
    dark: false,
  },
  {
    id: 'pop_cobalt_magenta',
    mood: 'pop_trend',
    name: '울트라 코발트 × 네온 마젠타',
    desc: '다크 팝아트·스탠바이미 체험존 트렌드 톤',
    bgColor: '#17153B',
    cardColor: '#26235C',
    headerColor: '#EC4899',
    titleColor: '#FFFFFF',
    priceColor: '#38BDF8',
    accentColor: '#FACC15',
    dark: true,
  },
];

export function createDefaultPopColorConfig(): PopColorConfig {
  const first = CURATED_POP_PALETTES.find((p) => p.id === 'objet_ivory_sage') || CURATED_POP_PALETTES[0];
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
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`.toUpperCase();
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

export function pickAiShuffledPalette(
  current: PopColorConfig | undefined,
  targetMood?: PopInteriorMood
): PopColorConfig {
  const mood: PopInteriorMood = targetMood || current?.mood || 'stone';
  const pool = CURATED_POP_PALETTES.filter((p) => p.mood === mood);
  const candidates =
    pool.length > 1 && current?.paletteId
      ? pool.filter((p) => p.id !== current.paletteId)
      : pool;
  const picked =
    candidates[Math.floor(Math.random() * candidates.length)] ||
    pool[0] ||
    CURATED_POP_PALETTES[0];

  return {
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
  };
}

/**
 * 한 줄 분위기 요청(예: "시원한 여름 에어컨 느낌", "연말 크리스마스 골드 레드")을 즉시 해석하는 시맨틱 조색 폴백 엔진
 */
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
    name: string;
    bgColor: string;
    cardColor: string;
    headerColor: string;
    titleColor: string;
    priceColor: string;
    accentColor: string;
  }> = [
    {
      keywords: /여름|시원|에어컨|얼음|냉방|쿨|바다|아이스|블루|청량/,
      mood: 'pop_trend',
      name: 'AI 아이스 쿨링 시안 × 딥코발트',
      bgColor: '#DCF4FF',
      cardColor: '#FFFFFF',
      headerColor: '#0369A1',
      titleColor: '#082F49',
      priceColor: '#0284C7',
      accentColor: '#06B6D4',
    },
    {
      keywords: /크리스마스|연말|홀리데이|산타|겨울|성탄/,
      mood: 'pop_trend',
      name: 'AI 홀리데이 딥그린 × 크림슨 골드',
      bgColor: '#123524',
      cardColor: '#1B4932',
      headerColor: '#DC2626',
      titleColor: '#FFFBEB',
      priceColor: '#FDE047',
      accentColor: '#F59E0B',
    },
    {
      keywords: /혼수|웨딩|신혼|봄|벚꽃|핑크|로맨틱|사랑|화사/,
      mood: 'pop_trend',
      name: 'AI 웨딩 블러쉬 핑크 × 로즈 버건디',
      bgColor: '#FCE7F3',
      cardColor: '#FFFDFD',
      headerColor: '#BE185D',
      titleColor: '#3B0722',
      priceColor: '#E11D48',
      accentColor: '#EC4899',
    },
    {
      keywords: /가을|김장|김치|추석|명절|따뜻|브라운|우드|원목/,
      mood: 'objet',
      name: 'AI 어텀 테라코타 × 앰버 골드',
      bgColor: '#FDECD8',
      cardColor: '#FFFDF9',
      headerColor: '#9A3412',
      titleColor: '#29150B',
      priceColor: '#C2410C',
      accentColor: '#D97706',
    },
    {
      keywords: /럭셔리|고급|블랙|골드|백화점|vip|프리미엄|호텔/,
      mood: 'stone',
      name: 'AI VIP 로얄 오닉스 × 24K 골드',
      bgColor: '#0F1117',
      cardColor: '#1A1E29',
      headerColor: '#CA8A04',
      titleColor: '#F8FAFC',
      priceColor: '#FACC15',
      accentColor: '#EAB308',
    },
    {
      keywords: /노랑|옐로|형광|마트|폭탄|초특가|할인|세일|강렬|눈에확/,
      mood: 'impact',
      name: 'AI 네온 옐로우 × 하이임팩트 레드',
      bgColor: '#FEF08A',
      cardColor: '#FFFFFF',
      headerColor: '#E60012',
      titleColor: '#111827',
      priceColor: '#DC2626',
      accentColor: '#1D4ED8',
    },
    {
      keywords: /게이밍|사이버|네온|보라|퍼플|모바일|제트|테크/,
      mood: 'stone',
      name: 'AI 사이버 네온 퍼플 × 일렉트릭 라임',
      bgColor: '#130F26',
      cardColor: '#211A40',
      headerColor: '#7C3AED',
      titleColor: '#F5F3FF',
      priceColor: '#A3E635',
      accentColor: '#22D3EE',
    },
    {
      keywords: /초록|그린|친환경|1등급|효율|자연|민트|세이지/,
      mood: 'objet',
      name: 'AI 에코 포레스트 × 산뜻 민트',
      bgColor: '#DCFCE7',
      cardColor: '#FFFFFF',
      headerColor: '#15803D',
      titleColor: '#052E16',
      priceColor: '#EA580C',
      accentColor: '#10B981',
    },
  ];

  const matched = themedPresets.find((p) => p.keywords.test(q));
  if (matched) {
    return {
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
    };
  }

  // 키워드 미매칭 시 팝아트/다크/임팩트 전체 풀에서 현재와 확연히 다른 고채도 팔레트 추출
  const vividPool = CURATED_POP_PALETTES.filter((p) => p.id !== current?.paletteId);
  const hash = Array.from(q).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const picked = vividPool[Math.abs(hash) % vividPool.length] || CURATED_POP_PALETTES[0];
  return {
    overrideEnabled: true,
    mood: picked.mood,
    paletteId: 'ai_prompt_' + Date.now().toString(36),
    paletteName: `AI 맞춤(${promptText.slice(0, 10)}) · ${picked.name}`,
    bgColor: picked.bgColor,
    cardColor: picked.cardColor,
    headerColor: picked.headerColor,
    titleColor: picked.titleColor,
    priceColor: picked.priceColor,
    accentColor: picked.accentColor,
    autoContrast: true,
    manualSlots: {},
  };
}

export function applyCuratedPaletteToConfig(
  palette: CuratedPopPalette,
  autoContrast = true
): PopColorConfig {
  return {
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
  };
}

export function splitIntoDesignTiles(raw: string, fallback = '단독특가'): string[] {
  const cleaned = String(raw || '')
    .replace(/\s+/g, '')
    .trim();
  const target = cleaned.length >= 2 ? cleaned : fallback;
  return Array.from(target).slice(0, 8);
}

/**
 * 상·하한 한계를 대폭 해제한 글로벌 타이포 메타 해석기
 */
export function getTypoFontMeta(cfg?: Partial<PopTypoConfig> | null) {
  const style: PopTypoStyle = cfg?.style || 'modern';
  const found =
    POP_TYPO_STYLE_OPTIONS.find((o) => o.id === style) || POP_TYPO_STYLE_OPTIONS[0];
  const explicitFont = cfg?.fontId ? getPopFontMetaById(cfg.fontId) : null;
  const explicitNumFont = cfg?.numberFontId ? getPopFontMetaById(cfg.numberFontId) : null;

  // 기존 0.72~1.35 제한 해제 -> 0.15 ~ 6.0 (15% ~ 600%) 무제한급 허용
  const rawTitle = Number(cfg?.titleScale);
  const rawPrice = Number(cfg?.priceScale);
  const titleScale = Number.isFinite(rawTitle) && rawTitle > 0 ? Math.max(0.15, Math.min(6.0, rawTitle)) : 1;
  const priceScale = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.max(0.15, Math.min(6.0, rawPrice)) : 1;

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

/**
 * 섹터별 개별 글꼴·크기(%)·굵기(100~900)·글자색 오버라이드를 React inline style에 즉시 합성
 */
export function applySectorStyleOverride(
  baseStyle: React.CSSProperties,
  override?: SectorStyleOverride
): React.CSSProperties {
  if (!override) return baseStyle;
  const next: React.CSSProperties = { ...baseStyle };

  if (override.fontId) {
    const fm = getPopFontMetaById(override.fontId);
    next.fontFamily = fm.cssFamily;
    // 단일 웨이트 폰트에서도 800~900 초극태 또는 300 세경량 체감이 확실히 나도록 보조 처리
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
    next.color = override.color.trim();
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

/**
 * 미입력 또는 '0원' / '0만원' / '-0원' 값을 감지하여 POP 화면에서 불필요한 0원 줄을 완전히 숨김
 */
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
