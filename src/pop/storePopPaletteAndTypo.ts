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
  // ==================== 1. 럭셔리 다크 (stone · 8종 · 60-30-10 아키텍처 다크 규율) ====================
  {
    id: 'stone_onyx_gold',
    mood: 'stone',
    name: '차콜 오닉스 × 24K 샴페인 골드',
    desc: 'TV 스톤월 1순위 시그니처 다크 골드',
    bgColor: '#11141C',
    cardColor: '#191E2B',
    headerColor: '#C89B3C',
    titleColor: '#F8FAFC',
    priceColor: '#FACC15',
    accentColor: '#EAB308',
    dark: true,
  },
  {
    id: 'stone_obsidian_crimson',
    mood: 'stone',
    name: '옵시디언 블랙 × 하이마트 크림슨',
    desc: '다크 월 위에서 헤더와 가격이 선명히 꽂히는 정통 고대비',
    bgColor: '#121318',
    cardColor: '#1B1D25',
    headerColor: '#E60012',
    titleColor: '#FFFFFF',
    priceColor: '#FACC15',
    accentColor: '#EF4444',
    dark: true,
  },
  {
    id: 'stone_velvet_royal',
    mood: 'stone',
    name: '미드나잇 네이비 × 크라운 골드',
    desc: '플래그십 TV·냉장고 맞춤 로얄 네이비 & 골드',
    bgColor: '#0B1324',
    cardColor: '#13203B',
    headerColor: '#1D4ED8',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#F59E0B',
    dark: true,
  },
  {
    id: 'stone_titanium_ice',
    mood: 'stone',
    name: '티타늄 슬레이트 × 아이스 블루',
    desc: 'Micro RGB · Mini LED 하이테크 톤온톤 다크',
    bgColor: '#0E1624',
    cardColor: '#162235',
    headerColor: '#0284C7',
    titleColor: '#F8FAFC',
    priceColor: '#38BDF8',
    accentColor: '#7DD3FC',
    dark: true,
  },
  {
    id: 'stone_emerald_noir',
    mood: 'stone',
    name: '포레스트 느와르 × 골드 샴페인',
    desc: '고효율 1등급·워시타워 기품 있는 딥그린 다크',
    bgColor: '#0C1916',
    cardColor: '#142823',
    headerColor: '#0F766E',
    titleColor: '#F0FDFA',
    priceColor: '#FDE047',
    accentColor: '#D4A84B',
    dark: true,
  },
  {
    id: 'stone_plum_rose',
    mood: 'stone',
    name: '노블 버건디 느와르 × 로즈 골드',
    desc: 'OLED·김치냉장고 VIP 부티크 와인 다크',
    bgColor: '#1A1015',
    cardColor: '#271820',
    headerColor: '#9F1239',
    titleColor: '#FFF1F2',
    priceColor: '#FDE68A',
    accentColor: '#E11D48',
    dark: true,
  },
  {
    id: 'stone_espresso_bronze',
    mood: 'stone',
    name: '에스프레소 월넛 × 브러시드 브론즈',
    desc: '우드 상담 테이블·주방 빌트인 브라운 다크',
    bgColor: '#171311',
    cardColor: '#231D1A',
    headerColor: '#B45309',
    titleColor: '#FAF7F2',
    priceColor: '#FBBF24',
    accentColor: '#D97706',
    dark: true,
  },
  {
    id: 'stone_graphite_crimson',
    mood: 'stone',
    name: '그래파이트 모노 × 샴페인 로즈',
    desc: '무채색 메탈 가전이 돋보이는 모던 아키텍처 다크',
    bgColor: '#12151C',
    cardColor: '#1A1E28',
    headerColor: '#334155',
    titleColor: '#F8FAFC',
    priceColor: '#FDA4AF',
    accentColor: '#E11D48',
    dark: true,
  },

  // ==================== 2. 백화점 클린 (objet · 8종 · 무채색 갤러리 배경 + 단일 브랜드색) ====================
  {
    id: 'objet_ivory_sage',
    mood: 'objet',
    name: '오브제 웜아이보리 × 포레스트 세이지',
    desc: '워시타워·오브제 세탁가전 1순위 조화 톤',
    bgColor: '#F6F4EE',
    cardColor: '#FFFFFF',
    headerColor: '#1B4332',
    titleColor: '#111827',
    priceColor: '#C8102E',
    accentColor: '#2D6A4F',
    dark: false,
  },
  {
    id: 'objet_sand_navy',
    mood: 'objet',
    name: '갤러리 알라바스터 × 로얄 네이비',
    desc: '비스포크 AI 콤보 실버·화이트 완벽 매칭',
    bgColor: '#F4F6FA',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A8A',
    titleColor: '#0F172A',
    priceColor: '#D90429',
    accentColor: '#1D4ED8',
    dark: false,
  },
  {
    id: 'objet_gallery_charcoal',
    mood: 'objet',
    name: '백화점 퓨어화이트 × 오닉스 블랙',
    desc: '제품 실사 색감을 100% 살리는 미니멀 에디토리얼',
    bgColor: '#F7F7F8',
    cardColor: '#FFFFFF',
    headerColor: '#18181B',
    titleColor: '#09090B',
    priceColor: '#E60012',
    accentColor: '#3F3F46',
    dark: false,
  },
  {
    id: 'objet_linen_terracotta',
    mood: 'objet',
    name: '린넨 포슬린 × 에스프레소 브론즈',
    desc: '웨딩·혼수·키친핏 따뜻한 부티크 쇼룸 톤',
    bgColor: '#FAF7F2',
    cardColor: '#FFFFFF',
    headerColor: '#78350F',
    titleColor: '#1C1917',
    priceColor: '#C2410C',
    accentColor: '#B45309',
    dark: false,
  },
  {
    id: 'objet_champagne_gold',
    mood: 'objet',
    name: '알파인 펄화이트 × 앤틱 골드',
    desc: '진열정품 보증·VIP 패키지 화이트 골드',
    bgColor: '#F9F7F1',
    cardColor: '#FFFFFF',
    headerColor: '#854D0E',
    titleColor: '#1C1917',
    priceColor: '#C8102E',
    accentColor: '#CA8A04',
    dark: false,
  },
  {
    id: 'objet_mist_cerulean',
    mood: 'objet',
    name: '클린 아이스화이트 × 세룰리안 네이비',
    desc: '에어컨·세탁·청정·설치솔루션 상쾌한 클린 톤',
    bgColor: '#F2F7FB',
    cardColor: '#FFFFFF',
    headerColor: '#075985',
    titleColor: '#0F172A',
    priceColor: '#0369A1',
    accentColor: '#0284C7',
    dark: false,
  },
  {
    id: 'objet_oat_burgundy',
    mood: 'objet',
    name: '실크 포슬린 × 노블 버건디',
    desc: '김치냉장고·밥솥·주방 프리미엄 클래식 톤',
    bgColor: '#FAF5F6',
    cardColor: '#FFFFFF',
    headerColor: '#881337',
    titleColor: '#1F1216',
    priceColor: '#BE123C',
    accentColor: '#9F1239',
    dark: false,
  },
  {
    id: 'objet_slate_teal',
    mood: 'objet',
    name: '쿨 스톤화이트 × 노르딕 딥틸',
    desc: '빌트인 식기세척기·정수기 정돈된 북유럽 쇼룸 톤',
    bgColor: '#F3F6F6',
    cardColor: '#FFFFFF',
    headerColor: '#115E59',
    titleColor: '#0F172A',
    priceColor: '#C8102E',
    accentColor: '#0F766E',
    dark: false,
  },

  // ==================== 3. 하이임팩트 특가 (impact · 8종 · 2색 압축 고주목 리테일 규율) ====================
  {
    id: 'impact_himart_crimson',
    mood: 'impact',
    name: '하이마트 시그니처 레드 × 클린 화이트',
    desc: '단독특가·손글씨·긴급할인 최고 주목도 공식 톤',
    bgColor: '#FFF5F5',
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
    name: '선버스트 옐로우 × 크림슨 특가표',
    desc: '매대 앞 발길을 멈추게 하는 정통 노랑·빨강·검정 특가표',
    bgColor: '#FEF08A',
    cardColor: '#FFFFFF',
    headerColor: '#D90429',
    titleColor: '#111827',
    priceColor: '#D90429',
    accentColor: '#111827',
    dark: false,
  },
  {
    id: 'impact_electric_cobalt',
    mood: 'impact',
    name: '로얄 코발트 × 하이마트 레드',
    desc: '본사 남색 타일 손글씨 공식 진화형 2색 고대비',
    bgColor: '#F2F6FF',
    cardColor: '#FFFFFF',
    headerColor: '#1D4ED8',
    titleColor: '#0F172A',
    priceColor: '#E60012',
    accentColor: '#1E40AF',
    dark: false,
  },
  {
    id: 'impact_mega_blackyellow',
    mood: 'impact',
    name: '블랙 도어버스터 × 네온 골드',
    desc: '입구 A보드·한정수량 총결산 최강 블랙&골드 대비',
    bgColor: '#0B0F17',
    cardColor: '#151C2C',
    headerColor: '#FACC15',
    titleColor: '#FFFFFF',
    priceColor: '#FACC15',
    accentColor: '#E60012',
    dark: true,
  },
  {
    id: 'impact_crimson_poster',
    mood: 'impact',
    name: '풀바디 크림슨 × 순백 골드 포스터',
    desc: '바탕 자체가 기품 있는 딥크림슨으로 시선을 장악하는 포스터',
    bgColor: '#9F1239',
    cardColor: '#881337',
    headerColor: '#FACC15',
    titleColor: '#FFFFFF',
    priceColor: '#FEF08A',
    accentColor: '#FDE047',
    dark: true,
  },
  {
    id: 'impact_sapphire_gold',
    mood: 'impact',
    name: '로얄 사파이어 × 썬더 골드',
    desc: '대형 행잉·비교표·구독 특별전 블루&골드 정석',
    bgColor: '#0F2147',
    cardColor: '#172E5F',
    headerColor: '#FACC15',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#F59E0B',
    dark: true,
  },
  {
    id: 'impact_vermilion_navy',
    mood: 'impact',
    name: '딥 버밀리온 × 오닉스 차콜',
    desc: '주말 총결산·선착순 핫딜 깔끔하고 강렬한 웜특가',
    bgColor: '#FFF7ED',
    cardColor: '#FFFFFF',
    headerColor: '#C2410C',
    titleColor: '#111827',
    priceColor: '#DC2626',
    accentColor: '#18181B',
    dark: false,
  },
  {
    id: 'impact_emerald_orange',
    mood: 'impact',
    name: '으뜸효율 에메랄드 × 크림슨 포컬',
    desc: '으뜸효율 환급·절전가전 특별전 깔끔한 화이트&그린',
    bgColor: '#F2FBF6',
    cardColor: '#FFFFFF',
    headerColor: '#047857',
    titleColor: '#0F172A',
    priceColor: '#D90429',
    accentColor: '#059669',
    dark: false,
  },

  // ==================== 4. 시즌 · 트렌드 조화 (pop_trend · 8종 · 무충돌 2색 에디토리얼 규율) ====================
  {
    id: 'pop_summer_ice_cobalt',
    mood: 'pop_trend',
    name: '아이스 쿨링 화이트 × 딥 코발트',
    desc: '여름 에어컨·냉방가전 시원하고 깨끗한 블루 톤온톤',
    bgColor: '#F0F8FF',
    cardColor: '#FFFFFF',
    headerColor: '#0284C7',
    titleColor: '#0C2D48',
    priceColor: '#1D4ED8',
    accentColor: '#0EA5E9',
    dark: false,
  },
  {
    id: 'pop_wedding_rose_gold',
    mood: 'pop_trend',
    name: '웨딩 실크크림 × 로즈 버건디',
    desc: '혼수·이사·신혼 시즌 우아하고 화사한 부티크 톤',
    bgColor: '#FDF6F7',
    cardColor: '#FFFFFF',
    headerColor: '#BE123C',
    titleColor: '#1F1216',
    priceColor: '#E11D48',
    accentColor: '#D4A84B',
    dark: false,
  },
  {
    id: 'pop_retro_red_navy',
    mood: 'pop_trend',
    name: '클래식 크림 × 네이비 & 크림슨',
    desc: '정통 아메리칸 팝아트·커팅 엠블럼 시그니처 2색 조화',
    bgColor: '#FAF6EC',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A8A',
    titleColor: '#111827',
    priceColor: '#E60012',
    accentColor: '#D97706',
    dark: false,
  },
  {
    id: 'pop_christmas_festa',
    mood: 'pop_trend',
    name: '홀리데이 딥포레스트 × 크림슨 골드',
    desc: '연말 총결산·홀리데이 시즌 기품 있는 다크그린 & 골드',
    bgColor: '#0F291E',
    cardColor: '#173B2C',
    headerColor: '#DC2626',
    titleColor: '#FFFBEB',
    priceColor: '#FDE047',
    accentColor: '#D4A84B',
    dark: true,
  },
  {
    id: 'pop_autumn_terracotta',
    mood: 'pop_trend',
    name: '어텀 샌드크림 × 테라코타 앰버',
    desc: '김장·명절·주방 코너 따뜻하고 정갈한 어텀 에디토리얼',
    bgColor: '#FAF4EE',
    cardColor: '#FFFFFF',
    headerColor: '#9A3412',
    titleColor: '#1C1917',
    priceColor: '#C2410C',
    accentColor: '#D97706',
    dark: false,
  },
  {
    id: 'pop_tech_indigo_crimson',
    mood: 'pop_trend',
    name: '퓨처 슬레이트 × 인디고 & 크림슨',
    desc: 'IT·모바일·로봇청소기 세련된 하이테크 인디고',
    bgColor: '#F4F5FA',
    cardColor: '#FFFFFF',
    headerColor: '#312E81',
    titleColor: '#111827',
    priceColor: '#E60012',
    accentColor: '#4338CA',
    dark: false,
  },
  {
    id: 'pop_sunny_cream_cobalt',
    mood: 'pop_trend',
    name: '바닐라 크림 × 로얄블루 & 버밀리온',
    desc: '신학기·선물·패밀리 페스타 밝고 경쾌한 클린 팝',
    bgColor: '#FFFBEB',
    cardColor: '#FFFFFF',
    headerColor: '#1D4ED8',
    titleColor: '#0F172A',
    priceColor: '#DC2626',
    accentColor: '#F59E0B',
    dark: false,
  },
  {
    id: 'pop_night_cinema_gold',
    mood: 'pop_trend',
    name: '시네마 벨벳 다크 × 시그니처 골드',
    desc: '대형 TV·사운드바·게이밍 코너 프리미엄 나이트 쇼룸',
    bgColor: '#13111C',
    cardColor: '#1D1A2B',
    headerColor: '#D4A84B',
    titleColor: '#F8FAFC',
    priceColor: '#FDE047',
    accentColor: '#E11D48',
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

function hueCircularDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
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

/**
 * 60-30-10 리테일 VMD 조색 기준 검증·교정 게이트
 * 1) 60% 배경(bgColor/cardColor): 라이트 모드는 채도 과잉 파스텔 바탕을 깨끗한 갤러리 틴트로 정화하고 카드 무대는 순백 고정(단, 정통 노란 특가표는 허용하되 카드 순백 유지)
 * 2) 최대 2색 유채색 규율: 서로 충돌하는 3~4가지 유채색이 동시에 섞이면 accentColor를 headerColor 톤온톤 또는 샴페인 골드(#D4A84B)로 정돈
 * 3) 가격(priceColor) 주목도 & 명도대비: 라이트 카드 위 >= 4.5:1 (기괴한 형광연두/흐린하늘색 차단), 다크 카드 위 >= 6.2:1 보장
 * 4) 대제목(titleColor) AAA 가독성: 바탕 대비 >= 7.0:1 보장
 */
export function sanitizeAndValidatePopPalette(raw: PopColorConfig): PopColorConfig {
  let bgColor = normalizeHex6(raw.bgColor, '#F6F4EE');
  let cardColor = normalizeHex6(raw.cardColor || '#FFFFFF', '#FFFFFF');
  let headerColor = normalizeHex6(raw.headerColor, '#1E3A8A');
  let titleColor = normalizeHex6(raw.titleColor, '#0F172A');
  let priceColor = normalizeHex6(raw.priceColor, '#E60012');
  let accentColor = normalizeHex6(raw.accentColor || headerColor, '#D97706');

  const bgIsDark = isDarkHexColor(bgColor);
  const [bgH, bgS, bgL] = hexToHslTuple(bgColor);

  // 1) 60% 배경 & 카드 무대 정화
  if (!bgIsDark) {
    // 정통 옐로우 특가표(Hue 42~62, 고명도)는 허용하되 내부 카드는 순백(#FFFFFF)으로 고정
    const isClassicYellowPromo = bgH >= 42 && bgH <= 62 && bgL >= 74;
    if (!isClassicYellowPromo && (bgS > 28 || bgL < 91)) {
      // 탁하거나 촌스러운 유채색 파스텔 바탕을 헤더 톤의 은은한 백화점 갤러리 틴트(93% 화이트 믹스)로 순화
      bgColor = mixHexColors(headerColor, '#FFFFFF', 0.93);
    }
    const [, cardS, cardL] = hexToHslTuple(cardColor);
    if (cardL < 96 || cardS > 14) {
      cardColor = '#FFFFFF';
    }
  } else {
    // 다크 모드: 카드 무대가 너무 밝거나 바탕과 전혀 다른 보색으로 튀지 않도록 바탕 톤 기반 정돈
    const [cardH, cardS, cardL] = hexToHslTuple(cardColor);
    if (cardL > 32 || (bgS > 15 && cardS > 30 && hueCircularDistance(bgH, cardH) > 45)) {
      cardColor = mixHexColors(bgColor, '#FFFFFF', 0.07);
    }
  }

  // 2) 헤더 컬러 권위감 검증 (라이트 모드에서 너무 허옇게 뜬 파스텔 헤더 방지)
  const [, headS, headL] = hexToHslTuple(headerColor);
  if (!bgIsDark && headL > 62 && getContrastRatio('#FFFFFF', headerColor) < 3.4) {
    headerColor = mixHexColors(headerColor, '#0F172A', 0.42);
  }
  void headS;

  // 3) 가격 숫자(priceColor) 리테일 전환율 규율 (이상한 형광연두/탁한 보라/저대비 파스텔 원천 차단)
  const cardIsDark = isDarkHexColor(cardColor);
  const [priceH, priceS] = hexToHslTuple(priceColor);
  const isWeirdSicklyGreenPrice = priceH >= 66 && priceH <= 155 && priceS > 25;

  if (!cardIsDark) {
    if (isWeirdSicklyGreenPrice || getContrastRatio(priceColor, cardColor) < 4.5) {
      // 라이트 카드에서는 하이마트 시그니처 크림슨 또는 딥 코발트로 즉시 교정
      const [headHue] = hexToHslTuple(headerColor);
      priceColor = headHue >= 190 && headHue <= 255 ? '#D90429' : '#C8102E';
    }
  } else {
    if (isWeirdSicklyGreenPrice || getContrastRatio(priceColor, cardColor) < 6.0) {
      priceColor = '#FACC15';
    }
  }

  // 4) 최대 2색 유채색 조화 규율 (3~4개 유채색 무지개 충돌 제거)
  const chromaticHues: number[] = [];
  for (const hx of [bgColor, headerColor, priceColor, accentColor]) {
    const [h, s, l] = hexToHslTuple(hx);
    if (s >= 25 && l >= 12 && l <= 88) {
      const exists = chromaticHues.some((ch) => hueCircularDistance(ch, h) <= 38);
      if (!exists) chromaticHues.push(h);
    }
  }
  if (chromaticHues.length > 2) {
    // 보조 포인트(accentColor)가 제3·제4의 이질적 색상이면 다크모드는 골드, 라이트모드는 헤더 톤온톤으로 조화 통일
    accentColor = bgIsDark ? '#D4A84B' : mixHexColors(headerColor, '#FFFFFF', 0.14);
  }

  // 5) 대제목(titleColor) AAA 명도대비(>= 7.0:1) 강제
  if (getContrastRatio(titleColor, bgColor) < 7.0) {
    titleColor = bgIsDark ? '#F8FAFC' : '#0F172A';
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
  };
}

const recentMoodPaletteHistory: Record<PopInteriorMood, string[]> = {
  stone: [],
  objet: [],
  impact: [],
  pop_trend: [],
};

export function pickAiShuffledPalette(
  current: PopColorConfig | undefined,
  targetMood?: PopInteriorMood
): PopColorConfig {
  const mood: PopInteriorMood = targetMood || current?.mood || 'stone';
  const pool = CURATED_POP_PALETTES.filter((p) => p.mood === mood);
  const recentIds = recentMoodPaletteHistory[mood] || [];
  const maxRemember = Math.max(1, Math.min(5, pool.length - 2));

  // 최근 선택한 5개 팔레트와 현재 팔레트를 모두 제외해 연속 클릭 시 매번 새롭고 검증된 조합이 순환되도록 보장
  let candidates = pool.filter(
    (p) => p.id !== current?.paletteId && !recentIds.includes(p.id)
  );
  if (candidates.length === 0) {
    candidates = pool.filter((p) => p.id !== current?.paletteId);
  }
  if (candidates.length === 0) {
    candidates = [...pool];
  }

  const picked =
    candidates[Math.floor(Math.random() * candidates.length)] ||
    pool[0] ||
    CURATED_POP_PALETTES[0];

  recentMoodPaletteHistory[mood] = [
    picked.id,
    ...recentIds.filter((id) => id !== picked.id),
  ].slice(0, maxRemember);

  return sanitizeAndValidatePopPalette({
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
  });
}

/**
 * 한 줄 분위기 요청(예: "시원한 여름 에어컨 느낌", "연말 크리스마스 골드 레드")을 60-30-10 조색 기준으로 해석하는 시맨틱 조색 엔진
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
      name: 'AI 아이스 쿨링 화이트 × 딥코발트',
      bgColor: '#F0F8FF',
      cardColor: '#FFFFFF',
      headerColor: '#0284C7',
      titleColor: '#0C2D48',
      priceColor: '#1D4ED8',
      accentColor: '#0EA5E9',
    },
    {
      keywords: /크리스마스|연말|홀리데이|산타|겨울|성탄/,
      mood: 'pop_trend',
      name: 'AI 홀리데이 딥그린 × 크림슨 골드',
      bgColor: '#0F291E',
      cardColor: '#173B2C',
      headerColor: '#DC2626',
      titleColor: '#FFFBEB',
      priceColor: '#FDE047',
      accentColor: '#D4A84B',
    },
    {
      keywords: /혼수|웨딩|신혼|봄|벚꽃|핑크|로맨틱|사랑|화사/,
      mood: 'pop_trend',
      name: 'AI 웨딩 실크크림 × 로즈 버건디',
      bgColor: '#FDF6F7',
      cardColor: '#FFFFFF',
      headerColor: '#BE123C',
      titleColor: '#1F1216',
      priceColor: '#E11D48',
      accentColor: '#D4A84B',
    },
    {
      keywords: /가을|김장|김치|추석|명절|따뜻|브라운|우드|원목/,
      mood: 'objet',
      name: 'AI 어텀 샌드크림 × 테라코타 브론즈',
      bgColor: '#FAF4EE',
      cardColor: '#FFFFFF',
      headerColor: '#9A3412',
      titleColor: '#1C1917',
      priceColor: '#C2410C',
      accentColor: '#D97706',
    },
    {
      keywords: /럭셔리|고급|블랙|골드|백화점|vip|프리미엄|호텔/,
      mood: 'stone',
      name: 'AI VIP 로얄 오닉스 × 24K 골드',
      bgColor: '#11141C',
      cardColor: '#191E2B',
      headerColor: '#C89B3C',
      titleColor: '#F8FAFC',
      priceColor: '#FACC15',
      accentColor: '#EAB308',
    },
    {
      keywords: /노랑|옐로|형광|마트|폭탄|초특가|할인|세일|강렬|눈에확/,
      mood: 'impact',
      name: 'AI 선버스트 옐로우 × 크림슨 특가표',
      bgColor: '#FEF08A',
      cardColor: '#FFFFFF',
      headerColor: '#D90429',
      titleColor: '#111827',
      priceColor: '#D90429',
      accentColor: '#111827',
    },
    {
      keywords: /게이밍|사이버|네온|보라|퍼플|모바일|제트|테크/,
      mood: 'stone',
      name: 'AI 하이테크 티타늄 × 아이스 블루',
      bgColor: '#0E1624',
      cardColor: '#162235',
      headerColor: '#1D4ED8',
      titleColor: '#F8FAFC',
      priceColor: '#38BDF8',
      accentColor: '#60A5FA',
    },
    {
      keywords: /초록|그린|친환경|1등급|효율|자연|민트|세이지/,
      mood: 'objet',
      name: 'AI 오브제 아이보리 × 포레스트 세이지',
      bgColor: '#F4F7F4',
      cardColor: '#FFFFFF',
      headerColor: '#1B4332',
      titleColor: '#111827',
      priceColor: '#C8102E',
      accentColor: '#2D6A4F',
    },
  ];

  const matched = themedPresets.find((p) => p.keywords.test(q));
  if (matched) {
    return sanitizeAndValidatePopPalette({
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
    });
  }

  const vividPool = CURATED_POP_PALETTES.filter((p) => p.id !== current?.paletteId);
  const hash = Array.from(q).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  const picked = vividPool[Math.abs(hash) % vividPool.length] || CURATED_POP_PALETTES[0];
  return sanitizeAndValidatePopPalette({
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
  });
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
