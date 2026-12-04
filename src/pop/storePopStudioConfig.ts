export type StorePopMasterKind = 'monthly' | 'limited' | 'package' | 'display';
export type SubVariantKind = 'A' | 'B';
export type StorePopFormat = 'A4' | 'A5_2UP' | 'A3' | 'TV_16_9';
export type PackageSaleMode = 'sale' | 'sub';

export interface StudioCatalogItem {
  m: string;
  b: string;
  c: string;
  s: string;
  p: string;
  f: string;
  bn: string;
  pt: string;
}

export interface StoreBranchInfo {
  branchName: string;
  tel: string;
  addr: string;
  showFooter: boolean;
}

export interface SignatureStyleOptions {
  atelierFrame: boolean;
  ticketNotch: boolean;
  editorialSeal: boolean;
}

export interface SinglePopFields {
  kicker: string;
  stockBadge: string;
  period: string;
  lead: string;
  headline: string;
  brandCat: string;
  modelCode: string;
  specs: string;
  basePrice: string;
  finalPrice: string;
  saveOverride: string;
  benefit: string;
  customImg: string;
}

export interface DisplayPopFields {
  badgeText: string;
  conditionGrade: string;
  trustPills: string;
  brandCat: string;
  modelCode: string;
  headline: string;
  specs: string;
  listPrice: string;
  displayPrice: string;
  showExtraCard: boolean;
  extraCardPrice: string;
  benefit: string;
  customImg: string;
}

export interface PackageStageItem {
  id: string;
  cat: string;
  model: string;
  customImg: string;
  /** 무대 가로 중심 비율 (0.08 ~ 0.92) */
  cx: number;
  /** 무대 바닥 기준 세로 위치 비율 (0.25 ~ 0.98, 0.90 = 바닥선 정렬) */
  by: number;
  /** 기본 비례 대비 사용자 크기 배율 (0.42 ~ 2.35) */
  scale: number;
  /** 기본 물리 폭 가중치 */
  baseW: number;
  flip: boolean;
  z: number;
}

export interface PackagePopFields {
  subKicker: string;
  period: string;
  title: string;
  saleMode: PackageSaleMode;
  subMonths: string;
  baseTotal: string;
  finalTotal: string;
  saveOverride: string;
  showCardBenefit: boolean;
  cardBenefitTitle: string;
  cardBenefitDesc: string;
  showPreedBenefit: boolean;
  preedBenefitTitle: string;
  preedBenefitDesc: string;
  condNote: string;
  freePlaced: boolean;
  items: PackageStageItem[];
}

export interface StorePopSpec {
  id: string;
  tpl: StorePopMasterKind;
  limitedVariant: SubVariantKind;
  displayVariant: SubVariantKind;
  month: number;
  fmt: StorePopFormat;
  store: StoreBranchInfo;
  signature: SignatureStyleOptions;
  single: SinglePopFields;
  display: DisplayPopFields;
  pkg: PackagePopFields;
}

export interface MonthlyThemeToken {
  m: number;
  ko: string;
  en: string;
  sealSub: string;
  /** 60% 베이스 지류 배경 */
  bg: string;
  /** 무대·서브카드 톤온톤 틴트 */
  surfaceTint: string;
  /** 30% 딥 앵커 컬러 */
  primary: string;
  /** 10% 핵심 시선 포인트 컬러 */
  accent: string;
  /** 메탈릭·서브 포인트 컬러 */
  gold: string;
  /** 스포트라이트 오라 */
  aura: string;
  dark: boolean;
  kicker: string;
  period: string;
  lead: string;
  headline: string;
}

/**
 * 1월~12월 60-30-10 디자이너 조화 팔레트 (인쇄 CMYK·TV RGB 동시 최적화)
 */
export const MONTHLY_THEMES_12: MonthlyThemeToken[] = [
  {
    m: 1,
    ko: '1월 신년·설',
    en: '01 · NEW YEAR PRESTIGE',
    sealSub: 'NEW YEAR EDITION',
    bg: '#FAF7F0',
    surfaceTint: '#F2ECE0',
    primary: '#18181B',
    accent: '#C8102E',
    gold: '#B78628',
    aura: 'rgba(183,134,40,0.20)',
    dark: false,
    kicker: '1월 새해 첫 혜택',
    period: '01.01 — 01.31',
    lead: '새해의 시작을 여는 프리미엄 가전 큐레이션',
    headline: '설 명절 · 신년 감사 특별전',
  },
  {
    m: 2,
    ko: '2월 졸업·신학기',
    en: '02 · CAMPUS & START',
    sealSub: 'ACADEMY EDITION',
    bg: '#F4F7FD',
    surfaceTint: '#E6EEFC',
    primary: '#0F1E3A',
    accent: '#1D4ED8',
    gold: '#3B82F6',
    aura: 'rgba(29,78,216,0.16)',
    dark: false,
    kicker: '2월 아카데미 페스타',
    period: '02.01 — 02.28',
    lead: '새로운 출발을 응원하는 IT · 리빙 공간 제안',
    headline: '신학기 · 새출발 가전 대전',
  },
  {
    m: 3,
    ko: '3월 봄 웨딩·입주',
    en: '03 · SPRING ATELIER',
    sealSub: 'WEDDING & LIVING',
    bg: '#FDF8F6',
    surfaceTint: '#F7ECE7',
    primary: '#291D20',
    accent: '#D9385A',
    gold: '#C5856B',
    aura: 'rgba(217,56,90,0.14)',
    dark: false,
    kicker: '3월 웨딩 · 입주 페어',
    period: '03.01 — 03.31',
    lead: '설레는 첫 공간을 완성하는 하이엔드 오브제',
    headline: '봄 웨딩 · 입주 특별 기획전',
  },
  {
    m: 4,
    ko: '4월 클린·에어케어',
    en: '04 · FRESH BREEZE',
    sealSub: 'CLEAN AIR CARE',
    bg: '#F3FAF7',
    surfaceTint: '#E2F3EB',
    primary: '#0D2B22',
    accent: '#059669',
    gold: '#10B981',
    aura: 'rgba(5,150,105,0.16)',
    dark: false,
    kicker: '4월 클린 홈 페스타',
    period: '04.01 — 04.30',
    lead: '미세먼지 걱정 없는 쾌적한 봄날의 공기 설계',
    headline: '에어 · 의류 · 클린케어 대전',
  },
  {
    m: 5,
    ko: '5월 가정의 달',
    en: '05 · FAMILY GRATITUDE',
    sealSub: 'FAMILY GIFT',
    bg: '#FCF7F4',
    surfaceTint: '#F5EAE4',
    primary: '#2A141D',
    accent: '#BE123C',
    gold: '#C68B3A',
    aura: 'rgba(190,18,60,0.15)',
    dark: false,
    kicker: '5월 가정의 달 기프트',
    period: '05.01 — 05.31',
    lead: '소중한 가족에게 전하는 가장 품격 있는 선물',
    headline: '가정의 달 효도 · 건강가전 대전',
  },
  {
    m: 6,
    ko: '6월 냉방 사전예약',
    en: '06 · EARLY COOLING',
    sealSub: 'SUMMER PRE-ORDER',
    bg: '#F2F9FD',
    surfaceTint: '#E0F1FA',
    primary: '#0A2540',
    accent: '#0284C7',
    gold: '#38BDF8',
    aura: 'rgba(2,132,199,0.17)',
    dark: false,
    kicker: '6월 에어컨 얼리버드',
    period: '06.01 — 06.30',
    lead: '무더위가 시작되기 전 가장 빠른 설치와 혜택',
    headline: '여름 대비 에어컨 사전예약전',
  },
  {
    m: 7,
    ko: '7월 썸머 페스타',
    en: '07 · COOL SUMMER FESTA',
    sealSub: 'COOLING FESTIVAL',
    bg: '#F0F7FF',
    surfaceTint: '#DCEBFF',
    primary: '#0B1F3A',
    accent: '#0066CC',
    gold: '#00A8C6',
    aura: 'rgba(0,102,204,0.18)',
    dark: false,
    kicker: '7월 쿨 썸머 총결산',
    period: '07.01 — 07.31',
    lead: '시원한 여름 거실을 만드는 냉방 · 냉장 페스티벌',
    headline: '쿨 썸머 냉방가전 특별전',
  },
  {
    m: 8,
    ko: '8월 고효율·열대야',
    en: '08 · HIGH-EFFICIENCY',
    sealSub: 'ENERGY GRADE 01',
    bg: '#F6F8FB',
    surfaceTint: '#E8EEF5',
    primary: '#0F172A',
    accent: '#DC2626',
    gold: '#0D9488',
    aura: 'rgba(13,148,136,0.16)',
    dark: false,
    kicker: '8월 으뜸 고효율 특가',
    period: '08.01 — 08.31',
    lead: '전기요금 부담을 덜어주는 에너지 1등급 라인업',
    headline: '고효율 1등급 가전 특별전',
  },
  {
    m: 9,
    ko: '9월 추석·가을이사',
    en: '09 · AUTUMN HARVEST',
    sealSub: 'AUTUMN PRESTIGE',
    bg: '#FAF6EE',
    surfaceTint: '#F1E8D6',
    primary: '#231810',
    accent: '#B45309',
    gold: '#CA8A04',
    aura: 'rgba(180,83,9,0.17)',
    dark: false,
    kicker: '9월 한가위 · 가을입주',
    period: '09.01 — 09.30',
    lead: '풍요로운 한가위 선물과 가을 이사 가전을 한자리에',
    headline: '추석 명절 · 가을 입주 대전',
  },
  {
    m: 10,
    ko: '10월 웨딩·키친핏',
    en: '10 · LIVING & KITCHEN FIT',
    sealSub: 'ATELIER KITCHEN',
    bg: '#F7F5F0',
    surfaceTint: '#ECE8DE',
    primary: '#1C1E1B',
    accent: '#C2410C',
    gold: '#9A7B4F',
    aura: 'rgba(194,65,12,0.15)',
    dark: false,
    kicker: '10월 가을 리빙 페어',
    period: '10.01 — 10.31',
    lead: '주방 가구장처럼 딱 떨어지는 빌트인 · 키친핏 미학',
    headline: '가을 웨딩 · 키친핏 인테리어전',
  },
  {
    m: 11,
    ko: '11월 블랙메가·김장',
    en: '11 · BLACK MEGA SALE',
    sealSub: 'BLACK FRIDAY ARCHIVE',
    bg: '#0F1117',
    surfaceTint: '#191D28',
    primary: '#181B24',
    accent: '#F43F5E',
    gold: '#FACC15',
    aura: 'rgba(250,204,21,0.20)',
    dark: true,
    kicker: '11월 블랙 메가 세일',
    period: '11.01 — 11.30',
    lead: '일 년 중 가장 압도적인 할인 폭 · 김치냉장고 총집결',
    headline: '블랙프라이데이 · 김장 대전',
  },
  {
    m: 12,
    ko: '12월 연말 총결산',
    en: '12 · YEAR-END FINALE',
    sealSub: 'GRAND FINALE',
    bg: '#F9F7F2',
    surfaceTint: '#EFECE3',
    primary: '#0F2920',
    accent: '#D90429',
    gold: '#C59B27',
    aura: 'rgba(197,155,39,0.20)',
    dark: false,
    kicker: '12월 연말 총결산 세일',
    period: '12.01 — 12.31',
    lead: '올 한 해 사랑받은 베스트 가전 마지막 결산 혜택',
    headline: '연말 총결산 가전 그랜드 세일',
  },
];

export function parseManwonNumber(raw: string | number | null | undefined): number {
  if (raw == null) return NaN;
  const cleaned = String(raw).replace(/[,원만\s]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function formatManwonDisplay(raw: string | number | null | undefined): string {
  const n = parseManwonNumber(raw);
  if (!Number.isFinite(n)) return String(raw || '');
  return Number.isInteger(n) ? n.toLocaleString('ko-KR') : String(n);
}

/** 세트 품목들을 실제 물리 폭 비례에 맞춰 쇼룸 무대 좌우 균등 배치 */
export function computeAutoPackageStageLayout(items: PackageStageItem[]): PackageStageItem[] {
  const n = items.length;
  if (n === 0) return [];
  const weights = items.map((it) => Math.max(0.12, it.baseW || 0.22));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const usableSpan = n === 1 ? 0.42 : n === 2 ? 0.68 : n === 3 ? 0.80 : 0.86;
  const startX = (1 - usableSpan) / 2;

  let cursor = startX;
  return items.map((it, idx) => {
    const share = (weights[idx] / totalW) * usableSpan;
    const cx = Number((cursor + share / 2).toFixed(4));
    cursor += share;
    return {
      ...it,
      cx,
      by: 0.90,
      scale: 1,
      z: idx + 1,
    };
  });
}

/** 모델명·품목 문자열로부터 기본 물리 가로폭 비례 추정 */
export function estimateApplianceBaseWidth(catOrModel: string, aspect?: number): number {
  if (aspect && Number.isFinite(aspect) && aspect > 0) {
    return Number(Math.max(0.14, Math.min(0.42, 0.22 * Math.pow(aspect, 0.58))).toFixed(3));
  }
  const s = String(catOrModel || '').toUpperCase();
  if (s.includes('TV') || s.includes('OLED') || s.includes('QNED') || s.includes('QLED')) return 0.36;
  if (s.includes('노트북') || s.includes('그램') || s.includes('인덕션') || s.includes('오븐')) return 0.26;
  if (s.includes('양문') || s.includes('냉장') || s.includes('김치')) return 0.23;
  if (s.includes('워시') || s.includes('콤보') || s.includes('타워') || s.includes('세탁') || s.includes('건조')) return 0.20;
  if (s.includes('에어컨') || s.includes('스타일러') || s.includes('드레서')) return 0.16;
  return 0.22;
}

/**
 * 초기 실행 스펙 — 기본 탑재 더미 제품 데이터 없이 지점명과 테마 프레임만 깨끗하게 유지
 */
export function createDefaultStorePopSpec(): StorePopSpec {
  const curMonth = new Date().getMonth() + 1;
  const th = MONTHLY_THEMES_12.find((t) => t.m === curMonth) || MONTHLY_THEMES_12[11];

  return {
    id: 'spec_init',
    tpl: 'monthly',
    limitedVariant: 'A',
    displayVariant: 'A',
    month: th.m,
    fmt: 'A4',
    store: {
      branchName: '경기광주점',
      tel: '031-767-1044',
      addr: '경기도 광주시 이배재로 8 (탄벌동) · 전용 무료주차 완비',
      showFooter: true,
    },
    signature: {
      atelierFrame: true,
      ticketNotch: true,
      editorialSeal: true,
    },
    single: {
      kicker: th.kicker,
      stockBadge: '선착순 한정수량',
      period: th.period,
      lead: th.lead,
      headline: th.headline,
      brandCat: '',
      modelCode: '',
      specs: '',
      basePrice: '',
      finalPrice: '',
      saveOverride: '',
      benefit: '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)',
      customImg: '',
    },
    display: {
      badgeText: '전시 정품 1대 한정',
      conditionGrade: 'S급 전시 정품',
      trustPills: '정품 무상 A/S 동일 보증, 전문 매니저 작동 검수 완료, 외관 컨디션 점검 완료',
      brandCat: '',
      modelCode: '',
      headline: '매장 진열 현품 특별 할인전',
      specs: '',
      listPrice: '',
      displayPrice: '',
      showExtraCard: false,
      extraCardPrice: '',
      benefit: '매장 진열 현품 한정 특가 · 재고 소진 시 조기 마감',
      customImg: '',
    },
    pkg: {
      subKicker: '신혼 · 입주 · 다품목 맞춤 큐레이션',
      period: th.period,
      title: '프리미엄 다품목 스페셜 패키지',
      saleMode: 'sale',
      subMonths: '60개월',
      baseTotal: '',
      finalTotal: '',
      saveOverride: '',
      showCardBenefit: true,
      cardBenefitTitle: '제휴카드 혜택',
      cardBenefitDesc: '제휴카드 결제 · 캐시백 혜택 반영 (전월 실적 조건 충족 시)',
      showPreedBenefit: true,
      preedBenefitTitle: '프리드 결합 혜택',
      preedBenefitDesc: '하이프리드 결합 가전지원금 반영 (만기 100% 환급 약정 기준)',
      condNote: '다품목 동시 구매 및 매장 상담 기준 혜택 안내',
      freePlaced: false,
      items: [],
    },
  };
}

export const FORBIDDEN_POP_RULES: Array<{ re: RegExp; fix: string; label: string }> = [
  { re: /청구\s*할인/g, fix: '제휴카드 캐시백(전월 실적 조건 충족 시)', label: '청구할인 → 제휴카드 캐시백' },
  { re: /판매자\s*특당|특당/g, fix: '특별 혜택', label: '내부 용어(특당) 제거' },
  { re: /337-22|밀목사거리/g, fix: '이배재로 8 (탄벌동)', label: '구 지번·무관 지명 교정' },
  { re: /A\s*[·,/]?\s*B동|A동|B동|2개\s*관/gi, fix: '매장 전용관', label: '내부 동 구분 표기 제거' },
];

export interface CutoutResultMeta {
  dataUrl: string;
  width: number;
  height: number;
  aspect: number;
}

/**
 * 스튜디오급 외곽 배경 자동 감지 + 안티앨리어싱 소프트 페더링 누끼 엔진
 */
export function cutoutImageWithAspect(img: HTMLImageElement): CutoutResultMeta {
  const maxDim = 820;
  const rawW = img.naturalWidth || img.width || 1;
  const rawH = img.naturalHeight || img.height || 1;
  const sc = Math.min(1, maxDim / Math.max(rawW, rawH));
  const w = Math.max(1, Math.round(rawW * sc));
  const h = Math.max(1, Math.round(rawH * sc));

  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) {
    return { dataUrl: img.src, width: w, height: h, aspect: w / h };
  }
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  let transparentBorderCount = 0;
  let borderSamples = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let lightBorderCount = 0;

  const sampleStep = Math.max(1, Math.floor(Math.min(w, h) / 40));
  const recordSample = (idx: number) => {
    borderSamples++;
    const a = d[idx * 4 + 3];
    if (a < 30) {
      transparentBorderCount++;
      return;
    }
    const r = d[idx * 4];
    const g = d[idx * 4 + 1];
    const b = d[idx * 4 + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    if (maxC >= 218 && maxC - minC <= 26) {
      sumR += r;
      sumG += g;
      sumB += b;
      lightBorderCount++;
    }
  };

  for (let x = 0; x < w; x += sampleStep) {
    recordSample(x);
    recordSample((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += sampleStep) {
    recordSample(y * w);
    recordSample(y * w + (w - 1));
  }

  const alreadyTransparent = transparentBorderCount > borderSamples * 0.45;

  if (!alreadyTransparent && lightBorderCount > 0) {
    const bgR = sumR / lightBorderCount;
    const bgG = sumG / lightBorderCount;
    const bgB = sumB / lightBorderCount;

    const bgDist = (idx: number): number => {
      const dr = d[idx * 4] - bgR;
      const dg = d[idx * 4 + 1] - bgG;
      const db = d[idx * 4 + 2] - bgB;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    };

    const isBgCandidate = (idx: number): boolean => {
      const a = d[idx * 4 + 3];
      if (a < 20) return true;
      const r = d[idx * 4];
      const g = d[idx * 4 + 1];
      const b = d[idx * 4 + 2];
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (chroma > 24) return false;
      if (r < 214 || g < 214 || b < 214) return false;
      return bgDist(idx) <= 30;
    };

    const removed = new Uint8Array(w * h);
    const vis = new Uint8Array(w * h);
    const stack: number[] = [];

    for (let x = 0; x < w; x++) {
      const topIdx = x;
      const botIdx = (h - 1) * w + x;
      if (!vis[topIdx] && isBgCandidate(topIdx)) {
        vis[topIdx] = 1;
        stack.push(topIdx);
      }
      if (!vis[botIdx] && isBgCandidate(botIdx)) {
        vis[botIdx] = 1;
        stack.push(botIdx);
      }
    }
    for (let y = 0; y < h; y++) {
      const lIdx = y * w;
      const rIdx = y * w + (w - 1);
      if (!vis[lIdx] && isBgCandidate(lIdx)) {
        vis[lIdx] = 1;
        stack.push(lIdx);
      }
      if (!vis[rIdx] && isBgCandidate(rIdx)) {
        vis[rIdx] = 1;
        stack.push(rIdx);
      }
    }

    while (stack.length > 0) {
      const cur = stack.pop()!;
      removed[cur] = 1;
      d[cur * 4 + 3] = 0;
      const cx = cur % w;
      const cy = (cur / w) | 0;
      if (cx > 0 && !vis[cur - 1] && isBgCandidate(cur - 1)) {
        vis[cur - 1] = 1;
        stack.push(cur - 1);
      }
      if (cx < w - 1 && !vis[cur + 1] && isBgCandidate(cur + 1)) {
        vis[cur + 1] = 1;
        stack.push(cur + 1);
      }
      if (cy > 0 && !vis[cur - w] && isBgCandidate(cur - w)) {
        vis[cur - w] = 1;
        stack.push(cur - w);
      }
      if (cy < h - 1 && !vis[cur + w] && isBgCandidate(cur + w)) {
        vis[cur + w] = 1;
        stack.push(cur + w);
      }
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (removed[idx]) continue;
        const touchesBg =
          removed[idx - 1] ||
          removed[idx + 1] ||
          removed[idx - w] ||
          removed[idx + w] ||
          removed[idx - w - 1] ||
          removed[idx - w + 1] ||
          removed[idx + w - 1] ||
          removed[idx + w + 1];
        if (!touchesBg) continue;

        const dist = bgDist(idx);
        if (dist < 54) {
          const ratio = Math.max(0.08, Math.min(1, (dist - 12) / 42));
          d[idx * 4 + 3] = Math.round(d[idx * 4 + 3] * ratio);
          d[idx * 4] = Math.max(0, Math.round(d[idx * 4] * 0.96));
          d[idx * 4 + 1] = Math.max(0, Math.round(d[idx * 4 + 1] * 0.96));
          d[idx * 4 + 2] = Math.max(0, Math.round(d[idx * 4 + 2] * 0.96));
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 22) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX > minX + 8 && maxY > minY + 8) {
    const pad = Math.max(2, Math.round(Math.max(maxX - minX, maxY - minY) * 0.015));
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const cw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(h - sy, maxY - minY + 1 + pad * 2);
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d');
    if (octx) {
      octx.drawImage(cv, sx, sy, cw, ch, 0, 0, cw, ch);
      return {
        dataUrl: out.toDataURL('image/png'),
        width: cw,
        height: ch,
        aspect: cw / ch,
      };
    }
  }

  return {
    dataUrl: cv.toDataURL('image/png'),
    width: w,
    height: h,
    aspect: w / h,
  };
}

export function autoCutoutCanvasFromImg(img: HTMLImageElement): string {
  return cutoutImageWithAspect(img).dataUrl;
}

export function cutoutUploadedFile(file: File): Promise<CutoutResultMeta> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read_error'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_error'));
      img.onload = () => resolve(cutoutImageWithAspect(img));
      img.src = String(fr.result || '');
    };
    fr.readAsDataURL(file);
  });
}
