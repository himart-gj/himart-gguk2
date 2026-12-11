export type PopInteriorMood = 'stone' | 'objet' | 'impact';

export type PopTypoStyle = 'modern' | 'marker' | 'impact' | 'editorial';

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
  headerColor: string;
  titleColor: string;
  priceColor: string;
  accentColor: string;
  autoContrast: boolean;
}

export interface PopTypoConfig {
  style: PopTypoStyle;
  titleScale: number;
  priceScale: number;
}

export interface SavedUserPopPalette {
  id: string;
  name: string;
  mood: PopInteriorMood;
  bgColor: string;
  headerColor: string;
  titleColor: string;
  priceColor: string;
  accentColor: string;
  createdAt: number;
}

export const SAVED_POP_PALETTES_STORAGE_KEY = 'himart_store_pop_saved_palettes_v1';

export const POP_INTERIOR_MOOD_OPTIONS: ReadonlyArray<{
  id: PopInteriorMood;
  label: string;
  shortLabel: string;
  desc: string;
}> = [
  {
    id: 'stone',
    label: '스톤월 다크 (TV·프리미엄관)',
    shortLabel: '스톤월 다크',
    desc: '다크 그레이 스톤월과 블랙 베젤에 동화되는 갤러리 다크·메탈릭 톤',
  },
  {
    id: 'objet',
    label: '오브제 클린 (세탁·냉장·빌트인)',
    shortLabel: '오브제 클린',
    desc: '토너 뭉침 없이 비스포크·오브제 가전 컬러를 살리는 웜 아이보리·세이지 톤',
  },
  {
    id: 'impact',
    label: '하이임팩트 행사 (입구·특가·손글씨)',
    shortLabel: '행사 강조',
    desc: '8m 밖에서도 단번에 시선을 끄는 고대비 크림슨·코발트 행사 톤',
  },
];

export const POP_TYPO_STYLE_OPTIONS: ReadonlyArray<{
  id: PopTypoStyle;
  label: string;
  shortLabel: string;
  fontFamilyHeadline: string;
  fontFamilyNumber: string;
  desc: string;
}> = [
  {
    id: 'modern',
    label: '스위스 극태 모던',
    shortLabel: '모던 고딕',
    fontFamilyHeadline: "'Pretendard Variable', 'Pretendard', -apple-system, sans-serif",
    fontFamilyNumber: "'Inter', 'Plus Jakarta Sans', 'Pretendard Variable', sans-serif",
    desc: '백화점 갤러리·애플 키아트 감성의 고밀도 산세리프',
  },
  {
    id: 'impact',
    label: '임팩트 블랙 포스터',
    shortLabel: '임팩트 극태',
    fontFamilyHeadline: "'Black Han Sans', 'Pretendard Variable', sans-serif",
    fontFamilyNumber: "'Inter', 'Black Han Sans', sans-serif",
    desc: '원거리 시인성을 극대화하는 초극태 디스플레이 서체',
  },
  {
    id: 'marker',
    label: '리얼 유성매직 마카체',
    shortLabel: '마카 손글씨',
    fontFamilyHeadline: "'Gaegu', 'Pretendard Variable', cursive, sans-serif",
    fontFamilyNumber: "'Gaegu', 'Inter', cursive, sans-serif",
    desc: '코팅 대지 위에 굵은 유성매직으로 직접 쓴 듯한 현장 특가 필기체',
  },
  {
    id: 'editorial',
    label: '부티크 보증 명조',
    shortLabel: '보증 에디토리얼',
    fontFamilyHeadline: "'Gowun Batang', 'Pretendard Variable', Georgia, serif",
    fontFamilyNumber: "'Inter', 'Plus Jakarta Sans', sans-serif",
    desc: '혼수·입주·진열보증서에 품격을 더하는 하이엔드 에디토리얼 서체',
  },
];

export const CURATED_POP_PALETTES: readonly CuratedPopPalette[] = [
  // 1. 스톤월 다크 (TV 코너 · 블랙 베젤 특화 8종)
  {
    id: 'stone_onyx_gold',
    mood: 'stone',
    name: '차콜 오닉스 × 샴페인 골드',
    desc: 'TV 스톤월 1순위 시그니처 다크 골드',
    bgColor: '#141720',
    cardColor: '#1E2330',
    headerColor: '#0D0F16',
    titleColor: '#F8FAFC',
    priceColor: '#FACC15',
    accentColor: '#D4A84B',
    dark: true,
  },
  {
    id: 'stone_titanium_ice',
    mood: 'stone',
    name: '티타늄 슬레이트 × 아이스 시안',
    desc: 'Micro RGB · Mini LED 테크니컬 다크',
    bgColor: '#131B26',
    cardColor: '#1C2838',
    headerColor: '#0B111A',
    titleColor: '#F1F5F9',
    priceColor: '#38BDF8',
    accentColor: '#0EA5E9',
    dark: true,
  },
  {
    id: 'stone_obsidian_rose',
    mood: 'stone',
    name: '옵시디언 블랙 × 로즈 브론즈',
    desc: 'OLED 완벽한 블랙을 살리는 로즈골드',
    bgColor: '#181517',
    cardColor: '#241F22',
    headerColor: '#100D0F',
    titleColor: '#FAF7F5',
    priceColor: '#FDBA74',
    accentColor: '#E09F67',
    dark: true,
  },
  {
    id: 'stone_midnight_crimson',
    mood: 'stone',
    name: '미드나잇 차콜 × 시그니처 레드',
    desc: '다크 월 위에서 가격만 강렬히 꽂히는 고대비',
    bgColor: '#151821',
    cardColor: '#1F2432',
    headerColor: '#E60012',
    titleColor: '#FFFFFF',
    priceColor: '#FF4D5E',
    accentColor: '#E60012',
    dark: true,
  },
  {
    id: 'stone_graphite_emerald',
    mood: 'stone',
    name: '그래파이트 × 에메랄드 민트',
    desc: '고효율 1등급·프리미엄 사운드바 매칭',
    bgColor: '#131C1A',
    cardColor: '#1B2825',
    headerColor: '#0C1312',
    titleColor: '#ECFDF5',
    priceColor: '#34D399',
    accentColor: '#10B981',
    dark: true,
  },
  {
    id: 'stone_velvet_navy',
    mood: 'stone',
    name: '벨벳 딥네이비 × 로얄 골드',
    desc: '삼성 플래그십 라인업 맞춤 노블 네이비',
    bgColor: '#101829',
    cardColor: '#18243D',
    headerColor: '#0A101D',
    titleColor: '#F8FAFC',
    priceColor: '#FDE047',
    accentColor: '#EAB308',
    dark: true,
  },
  {
    id: 'stone_espresso_amber',
    mood: 'stone',
    name: '에스프레소 스톤 × 웜 앰버',
    desc: '우드 상담 테이블 주변 따뜻한 다크 브라운',
    bgColor: '#1C1917',
    cardColor: '#292524',
    headerColor: '#12100E',
    titleColor: '#FAFAF9',
    priceColor: '#FBBF24',
    accentColor: '#D97706',
    dark: true,
  },
  {
    id: 'stone_carbon_platinum',
    mood: 'stone',
    name: '카본 모노크롬 × 플래티넘 라임',
    desc: 'PLUX · 게이밍 · 체험존 모던 하이테크',
    bgColor: '#16181D',
    cardColor: '#22252D',
    headerColor: '#0E1014',
    titleColor: '#FFFFFF',
    priceColor: '#BEF264',
    accentColor: '#84CC16',
    dark: true,
  },

  // 2. 오브제 클린 (세탁건조기 · 냉장고 · 빌트인 특화 8종)
  {
    id: 'objet_ivory_sage',
    mood: 'objet',
    name: '오브제 웜아이보리 × 세이지 그린',
    desc: '워시타워·오브제 세탁가전 1순위 조화 톤',
    bgColor: '#FAF8F4',
    cardColor: '#FFFFFF',
    headerColor: '#1E3A31',
    titleColor: '#161B22',
    priceColor: '#C81E32',
    accentColor: '#1E3A31',
    dark: false,
  },
  {
    id: 'objet_sand_navy',
    mood: 'objet',
    name: '비스포크 샌드 × 로얄 네이비',
    desc: '비스포크 AI 콤보 실버·다크스틸 완벽 매칭',
    bgColor: '#F6F8FC',
    cardColor: '#FFFFFF',
    headerColor: '#14244B',
    titleColor: '#141B2D',
    priceColor: '#D91629',
    accentColor: '#1D4ED8',
    dark: false,
  },
  {
    id: 'objet_linen_terracotta',
    mood: 'objet',
    name: '린넨 크림 × 테라코타 브론즈',
    desc: '웨딩·혼수·키친핏 따뜻한 부티크 쇼룸 톤',
    bgColor: '#FBF7F2',
    cardColor: '#FFFFFF',
    headerColor: '#432818',
    titleColor: '#1F1A17',
    priceColor: '#C2410C',
    accentColor: '#B45309',
    dark: false,
  },
  {
    id: 'objet_porcelain_charcoal',
    mood: 'objet',
    name: '포슬린 화이트 × 스틸 차콜',
    desc: '군더더기 없는 무채색 미니멀 갤러리',
    bgColor: '#F7F7F8',
    cardColor: '#FFFFFF',
    headerColor: '#181C24',
    titleColor: '#111318',
    priceColor: '#E11D48',
    accentColor: '#334155',
    dark: false,
  },
  {
    id: 'objet_mist_cerulean',
    mood: 'objet',
    name: '클린 워터미스트 × 세룰리안 블루',
    desc: '세탁·청정·설치솔루션 상쾌한 클린 톤',
    bgColor: '#F2F9FC',
    cardColor: '#FFFFFF',
    headerColor: '#0B3B5B',
    titleColor: '#0F2537',
    priceColor: '#0284C7',
    accentColor: '#0369A1',
    dark: false,
  },
  {
    id: 'objet_oat_burgundy',
    mood: 'objet',
    name: '오트밀 베이지 × 노블 버건디',
    desc: '김치냉장고·주방 프리미엄 클래식 톤',
    bgColor: '#FAF6F3',
    cardColor: '#FFFFFF',
    headerColor: '#581526',
    titleColor: '#1E1518',
    priceColor: '#BE123C',
    accentColor: '#881337',
    dark: false,
  },
  {
    id: 'objet_birch_olive',
    mood: 'objet',
    name: '노르딕 버치 × 올리브 포레스트',
    desc: '1인가구·미니가전 내추럴 감성 톤',
    bgColor: '#F6F8F3',
    cardColor: '#FFFFFF',
    headerColor: '#2D4228',
    titleColor: '#1A2418',
    priceColor: '#C2410C',
    accentColor: '#3F6212',
    dark: false,
  },
  {
    id: 'objet_pearl_slate',
    mood: 'objet',
    name: '알파인 펄 × 샴페인 골드',
    desc: '진열정품 보증·VIP 패키지 화이트 골드',
    bgColor: '#FAF9F5',
    cardColor: '#FFFFFF',
    headerColor: '#1F2430',
    titleColor: '#181C24',
    priceColor: '#B45309',
    accentColor: '#B8860B',
    dark: false,
  },

  // 3. 하이임팩트 행사 (입구 · 손글씨 특가 · 도어버스터 특화 8종)
  {
    id: 'impact_himart_crimson',
    mood: 'impact',
    name: '하이마트 크림슨 × 골드 임팩트',
    desc: '단독특가·손글씨 대표 고주목 시그니처',
    bgColor: '#FFF7F8',
    cardColor: '#FFFFFF',
    headerColor: '#D90429',
    titleColor: '#18181B',
    priceColor: '#D90429',
    accentColor: '#B91C1C',
    dark: false,
  },
  {
    id: 'impact_electric_cobalt',
    mood: 'impact',
    name: '일렉트릭 코발트 × 크림슨 특가',
    desc: '본사 손글씨 남색 타일 공식 진화형',
    bgColor: '#F4F7FF',
    cardColor: '#FFFFFF',
    headerColor: '#1428A0',
    titleColor: '#0F172A',
    priceColor: '#DC2626',
    accentColor: '#1D4ED8',
    dark: false,
  },
  {
    id: 'impact_mega_blackred',
    mood: 'impact',
    name: '블랙 메가세일 × 네온 옐로우',
    desc: '입구 A보드·도어버스터 최강 대비',
    bgColor: '#111319',
    cardColor: '#1C202B',
    headerColor: '#E60012',
    titleColor: '#FFFFFF',
    priceColor: '#FACC15',
    accentColor: '#F59E0B',
    dark: true,
  },
  {
    id: 'impact_festa_emerald',
    mood: 'impact',
    name: '에메랄드 페스타 × 버밀리온',
    desc: '으뜸효율·보상판매·슬림수전 강조 톤',
    bgColor: '#F2FBF7',
    cardColor: '#FFFFFF',
    headerColor: '#047857',
    titleColor: '#0F172A',
    priceColor: '#EA580C',
    accentColor: '#059669',
    dark: false,
  },
  {
    id: 'impact_vermilion_navy',
    mood: 'impact',
    name: '버밀리온 핫딜 × 딥 네이비',
    desc: '선착순 한정수량·주말 총결산 핫딜',
    bgColor: '#FFF8F3',
    cardColor: '#FFFFFF',
    headerColor: '#EA580C',
    titleColor: '#0F172A',
    priceColor: '#D90429',
    accentColor: '#1E3A8A',
    dark: false,
  },
  {
    id: 'impact_royal_violet',
    mood: 'impact',
    name: '로얄 인디고 × 골드 바우처',
    desc: '모바일 통신비 절약·구독 특별전 톤',
    bgColor: '#F6F5FF',
    cardColor: '#FFFFFF',
    headerColor: '#3730A3',
    titleColor: '#1E1B4B',
    priceColor: '#DC2626',
    accentColor: '#4F46E5',
    dark: false,
  },
  {
    id: 'impact_sapphire_yellow',
    mood: 'impact',
    name: '사파이어 블루 × 썬더 골드',
    desc: '1F·2F 층별 동선 안내·대형 행잉 톤',
    bgColor: '#0F2350',
    cardColor: '#17316E',
    headerColor: '#091636',
    titleColor: '#FFFFFF',
    priceColor: '#FDE047',
    accentColor: '#38BDF8',
    dark: true,
  },
  {
    id: 'impact_ruby_charcoal',
    mood: 'impact',
    name: '루비 레드 × 다크 차콜 티켓',
    desc: '김장·연말 총결산 VIP 특별 배정가',
    bgColor: '#FFF5F6',
    cardColor: '#FFFFFF',
    headerColor: '#18181B',
    titleColor: '#18181B',
    priceColor: '#E11D48',
    accentColor: '#E11D48',
    dark: false,
  },
];

export function createDefaultPopColorConfig(): PopColorConfig {
  const first = CURATED_POP_PALETTES[0];
  return {
    overrideEnabled: false,
    mood: 'stone',
    paletteId: first.id,
    paletteName: first.name,
    bgColor: first.bgColor,
    headerColor: first.headerColor,
    titleColor: first.titleColor,
    priceColor: first.priceColor,
    accentColor: first.accentColor,
    autoContrast: true,
  };
}

export function createDefaultPopTypoConfig(): PopTypoConfig {
  return {
    style: 'modern',
    titleScale: 1,
    priceScale: 1,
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
    headerColor: picked.headerColor,
    titleColor: picked.titleColor,
    priceColor: picked.priceColor,
    accentColor: picked.accentColor,
    autoContrast: current?.autoContrast ?? true,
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
    headerColor: palette.headerColor,
    titleColor: palette.titleColor,
    priceColor: palette.priceColor,
    accentColor: palette.accentColor,
    autoContrast,
  };
}

export function splitIntoDesignTiles(raw: string, fallback = '단독특가'): string[] {
  const cleaned = String(raw || '')
    .replace(/\s+/g, '')
    .trim();
  const target = cleaned.length >= 2 ? cleaned : fallback;
  return Array.from(target).slice(0, 7);
}

export function getTypoFontMeta(cfg?: Partial<PopTypoConfig> | null) {
  const style: PopTypoStyle = cfg?.style || 'modern';
  const found =
    POP_TYPO_STYLE_OPTIONS.find((o) => o.id === style) || POP_TYPO_STYLE_OPTIONS[0];
  const titleScale = Math.max(0.72, Math.min(1.35, Number(cfg?.titleScale) || 1));
  const priceScale = Math.max(0.72, Math.min(1.35, Number(cfg?.priceScale) || 1));
  return {
    style,
    headlineFamily: found.fontFamilyHeadline,
    numberFamily: found.fontFamilyNumber,
    titleScale,
    priceScale,
    isMarker: style === 'marker',
    isImpact: style === 'impact',
    isEditorial: style === 'editorial',
  };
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
