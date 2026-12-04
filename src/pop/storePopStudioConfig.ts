export type StorePopMasterKind = 'monthly' | 'limited' | 'package' | 'display';
export type SubVariantKind = 'A' | 'B';
export type StorePopFormat = 'A4' | 'A5_2UP' | 'A3' | 'TV_16_9';
export type PackageSaleMode = 'sale' | 'sub';

export interface StudioApplianceAsset {
  id: string;
  name: string;
  w: number;
  aspect: number;
  src: string;
}

export interface StudioCatalogItem {
  m: string;
  b: string;
  c: string;
  s: string;
  p: string;
  f: string;
  bn: string;
  pt: string;
  a: string;
  u: string;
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
  assetId: string;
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
  assetId: string;
  customImg: string;
}

export interface PackageStageItem {
  id: string;
  cat: string;
  model: string;
  assetId: string;
  customImg: string;
  /** 무대 가로 중심 비율 (0.08 ~ 0.92) */
  cx: number;
  /** 무대 바닥 기준 세로 위치 비율 (0.25 ~ 0.98, 0.90 = 바닥선 정렬) */
  by: number;
  /** 기본 비례 대비 사용자 크기 배율 (0.45 ~ 2.2) */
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
  bg: string;
  primary: string;
  accent: string;
  gold: string;
  aura: string;
  dark: boolean;
  kicker: string;
  period: string;
  lead: string;
  headline: string;
}

export const MONTHLY_THEMES_12: MonthlyThemeToken[] = [
  {
    m: 1, ko: '1월 신년·설', en: '01 · NEW YEAR PRESTIGE', sealSub: 'NEW YEAR EDITION',
    bg: '#FBF8F2', primary: '#1F1B18', accent: '#B91C1C', gold: '#B88933', aura: 'rgba(184,137,51,0.18)', dark: false,
    kicker: '1월 새해 첫 혜택', period: '01.01 — 01.31',
    lead: '새해의 시작을 여는 프리미엄 가전 큐레이션', headline: '설 명절 · 신년 감사 특별전',
  },
  {
    m: 2, ko: '2월 졸업·신학기', en: '02 · CAMPUS & START', sealSub: 'ACADEMY EDITION',
    bg: '#F4F7FC', primary: '#0F2547', accent: '#1D4ED8', gold: '#3B82F6', aura: 'rgba(29,78,216,0.15)', dark: false,
    kicker: '2월 아카데미 페스타', period: '02.01 — 02.28',
    lead: '새로운 출발을 응원하는 IT · 자취 공간 제안', headline: '신학기 노트북 · 1인가구 대전',
  },
  {
    m: 3, ko: '3월 봄 웨딩·입주', en: '03 · SPRING ATELIER', sealSub: 'WEDDING & LIVING',
    bg: '#FCF7F4', primary: '#3B2B28', accent: '#C8523B', gold: '#C88A68', aura: 'rgba(200,82,59,0.15)', dark: false,
    kicker: '3월 웨딩 · 입주 페어', period: '03.01 — 03.31',
    lead: '설레는 첫 공간을 완성하는 오브제 · 비스포크', headline: '봄 신혼 · 이사 특별 기획전',
  },
  {
    m: 4, ko: '4월 클린·에어케어', en: '04 · FRESH BREEZE', sealSub: 'CLEAN AIR CARE',
    bg: '#F3F8F5', primary: '#14362B', accent: '#0D8A62', gold: '#2BA87E', aura: 'rgba(13,138,98,0.15)', dark: false,
    kicker: '4월 클린 홈 페스타', period: '04.01 — 04.30',
    lead: '미세먼지 걱정 없는 쾌적한 봄날의 공기 설계', headline: '에어 · 의류 · 클린케어 대전',
  },
  {
    m: 5, ko: '5월 가정의 달', en: '05 · THANKS & GIFT', sealSub: 'FAMILY GRATITUDE',
    bg: '#FBF6F1', primary: '#3A1A24', accent: '#A61E4D', gold: '#C58B43', aura: 'rgba(166,30,77,0.14)', dark: false,
    kicker: '5월 가정의 달 기프트', period: '05.01 — 05.31',
    lead: '소중한 가족에게 전하는 가장 품격 있는 선물', headline: '효도 · 건강가전 감사 대축제',
  },
  {
    m: 6, ko: '6월 냉방 사전예약', en: '06 · EARLY COOLING', sealSub: 'SUMMER PRE-ORDER',
    bg: '#F2F8FB', primary: '#0C2D48', accent: '#0284C7', gold: '#38BDF8', aura: 'rgba(2,132,199,0.16)', dark: false,
    kicker: '6월 에어컨 얼리버드', period: '06.01 — 06.30',
    lead: '무더위가 시작되기 전 가장 빠른 설치와 혜택', headline: '여름 대비 에어컨 사전예약전',
  },
  {
    m: 7, ko: '7월 썸머 바캉스', en: '07 · COOL SUMMER FESTA', sealSub: 'COOLING FESTIVAL',
    bg: '#EFF7FA', primary: '#0B2545', accent: '#0077B6', gold: '#4D908E', aura: 'rgba(0,119,182,0.17)', dark: false,
    kicker: '7월 쿨 썸머 총결산', period: '07.01 — 07.31',
    lead: '시원한 여름 거실을 만드는 냉방 · 냉장 페스티벌', headline: '쿨 썸머 냉방가전 특별전',
  },
  {
    m: 8, ko: '8월 고효율·열대야', en: '08 · HIGH-EFFICIENCY', sealSub: 'ENERGY GRADE 01',
    bg: '#F5F7FA', primary: '#111827', accent: '#C8161D', gold: '#D97706', aura: 'rgba(217,119,6,0.16)', dark: false,
    kicker: '8월 으뜸 고효율 특가', period: '08.01 — 08.31',
    lead: '전기요금 부담을 덜어주는 에너지 1등급 라인업', headline: '고효율 1등급 가전 특별전',
  },
  {
    m: 9, ko: '9월 추석·가을이사', en: '09 · AUTUMN HARVEST', sealSub: 'AUTUMN PRESTIGE',
    bg: '#FAF6EF', primary: '#2E2016', accent: '#B45309', gold: '#C88D32', aura: 'rgba(180,83,9,0.16)', dark: false,
    kicker: '9월 한가위 · 가을입주', period: '09.01 — 09.30',
    lead: '풍요로운 한가위 선물과 가을 이사 가전을 한자리에', headline: '추석 명절 · 가을 입주 대전',
  },
  {
    m: 10, ko: '10월 웨딩·키친핏', en: '10 · LIVING & KITCHEN FIT', sealSub: 'ATELIER KITCHEN',
    bg: '#F6F4EE', primary: '#262924', accent: '#C2410C', gold: '#8C7A5B', aura: 'rgba(194,65,12,0.14)', dark: false,
    kicker: '10월 가을 리빙 페어', period: '10.01 — 10.31',
    lead: '주방 가구장처럼 딱 떨어지는 빌트인 · 키친핏 미학', headline: '가을 웨딩 · 키친핏 인테리어전',
  },
  {
    m: 11, ko: '11월 블랙메가·김장', en: '11 · BLACK MEGA SALE', sealSub: 'BLACK FRIDAY ARCHIVE',
    bg: '#14151A', primary: '#1E2029', accent: '#E11D48', gold: '#FACC15', aura: 'rgba(250,204,21,0.18)', dark: true,
    kicker: '11월 블랙 메가 세일', period: '11.01 — 11.30',
    lead: '일 년 중 가장 뜨거운 할인 폭 · 김치냉장고 총집결', headline: '블랙프라이데이 · 김장 대전',
  },
  {
    m: 12, ko: '12월 연말 총결산', en: '12 · YEAR-END FINALE', sealSub: 'GRAND FINALE',
    bg: '#F7F6F1', primary: '#102E24', accent: '#C8161D', gold: '#C2953C', aura: 'rgba(194,149,60,0.18)', dark: false,
    kicker: '12월 연말 총결산 세일', period: '12.04 — 12.31',
    lead: '올 한 해 사랑받은 베스트 가전 마지막 결산 혜택', headline: '연말 총결산 가전 그랜드 세일',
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
  const weights = items.map((it) => Math.max(0.11, it.baseW || 0.2));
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

export function createDefaultStorePopSpec(): StorePopSpec {
  const defaultPkgItems = computeAutoPackageStageLayout([
    { id: 'p1', cat: '77형 올레드 TV', model: 'OLED77B6XNA', assetId: 'tv', customImg: '', cx: 0.22, by: 0.9, scale: 1, baseW: 0.38, flip: false, z: 1 },
    { id: 'p2', cat: '오브제 4도어 냉장고', model: 'M876GBB231', assetId: 'fridge', customImg: '', cx: 0.48, by: 0.9, scale: 1, baseW: 0.23, flip: false, z: 2 },
    { id: 'p3', cat: '트롬 워시타워 25kg', model: 'WA2525EGHF', assetId: 'tower', customImg: '', cx: 0.68, by: 0.9, scale: 1, baseW: 0.19, flip: false, z: 3 },
    { id: 'p4', cat: '오브제 김치냉장고', model: 'Z490MEEF11', assetId: 'kimchi', customImg: '', cx: 0.85, by: 0.9, scale: 1, baseW: 0.20, flip: false, z: 4 },
  ]);

  return {
    id: 'spec_init',
    tpl: 'monthly',
    limitedVariant: 'A',
    displayVariant: 'A',
    month: 12,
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
      kicker: '12월 연말 총결산 세일',
      stockBadge: '선착순 5대 한정',
      period: '12.04 — 12.31',
      lead: '올 한 해 가장 사랑받은 1등급 대용량 키친핏',
      headline: '비스포크 AI 하이브리드 특별전',
      brandCat: '삼성 · 비스포크 4도어 냉장고',
      modelCode: 'RM80F91K1X',
      specs: '에너지 1등급, 고내메탈 정온보관, 오토오픈도어',
      basePrice: '389',
      finalPrice: '364',
      saveOverride: '',
      benefit: '즉시할인 10만 + 제휴카드 캐시백 15만(전월 실적 조건 충족 시)',
      assetId: 'fridge',
      customImg: '',
    },
    display: {
      badgeText: '전시 정품 1대 한정',
      conditionGrade: 'S급 전시 정품',
      trustPills: '정품 무상 A/S 동일 보증, 전문 매니저 작동 검수 완료, 외관 컨디션 우수',
      brandCat: '삼성 · 비스포크 무풍갤러리 에어컨',
      modelCode: 'AF90H19D24GRS',
      headline: '매장 진열 현품 특별 할인전',
      specs: '냉방면적 19평형, 서큘레이터 급속냉방, 하이패스 무풍',
      listPrice: '349',
      displayPrice: '289',
      showExtraCard: true,
      extraCardPrice: '274',
      benefit: '제휴카드 캐시백 15만(전월 실적 조건 충족 시) 추가 반영 기준',
      assetId: 'aircon',
      customImg: '',
    },
    pkg: {
      subKicker: '신혼 · 입주 고객 최다 선택 풀패키지',
      period: '12.04 — 12.31',
      title: '오브제컬렉션 베스트 4종 세트',
      saleMode: 'sub',
      subMonths: '60개월',
      baseTotal: '24.8',
      finalTotal: '14.9',
      saveOverride: '월 9.9만원 절감',
      showCardBenefit: true,
      cardBenefitTitle: '제휴카드 혜택',
      cardBenefitDesc: '롯데·신한 제휴카드 월 2.6만원 캐시백 (전월 실적 조건 충족 시)',
      showPreedBenefit: true,
      preedBenefitTitle: '프리드 결합 혜택',
      preedBenefitDesc: '하이프리드 다구좌 결합 지원금 반영 (만기 100% 환급 약정 기준)',
      condNote: '4품목 다품목 동시 구독 · 정기 케어서비스 및 무상 A/S 연장 포함 기준',
      freePlaced: false,
      items: defaultPkgItems,
    },
  };
}

export const FORBIDDEN_POP_RULES: Array<{ re: RegExp; fix: string; label: string }> = [
  { re: /청구\s*할인/g, fix: '제휴카드 캐시백(전월 실적 조건 충족 시)', label: '청구할인 → 제휴카드 캐시백' },
  { re: /판매자\s*특당|특당/g, fix: '특별 혜택', label: '내부 용어(특당) 제거' },
  { re: /337-22|밀목사거리/g, fix: '이배재로 8 (탄벌동)', label: '구 지번·무관 지명 교정' },
  { re: /A\s*[·,/]?\s*B동|A동|B동|2개\s*관/gi, fix: '매장 전용관', label: '내부 동 구분 표기 제거' },
];

export function autoCutoutCanvasFromImg(img: HTMLImageElement): string {
  const maxDim = 640;
  const sc = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * sc));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * sc));
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return img.src;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const vis = new Uint8Array(w * h);
  const stack: number[] = [];

  const isBg = (idx: number): boolean => {
    const a = d[idx * 4 + 3];
    if (a < 16) return true;
    const r = d[idx * 4];
    const g = d[idx * 4 + 1];
    const b = d[idx * 4 + 2];
    return r > 236 && g > 236 && b > 236 && Math.max(r, g, b) - Math.min(r, g, b) < 16;
  };

  for (let x = 0; x < w; x++) {
    if (isBg(x)) { vis[x] = 1; stack.push(x); }
    const bIdx = (h - 1) * w + x;
    if (!vis[bIdx] && isBg(bIdx)) { vis[bIdx] = 1; stack.push(bIdx); }
  }
  for (let y = 0; y < h; y++) {
    const l = y * w;
    const r = y * w + (w - 1);
    if (!vis[l] && isBg(l)) { vis[l] = 1; stack.push(l); }
    if (!vis[r] && isBg(r)) { vis[r] = 1; stack.push(r); }
  }

  while (stack.length > 0) {
    const cur = stack.pop()!;
    d[cur * 4 + 3] = 0;
    const cx = cur % w;
    const cy = (cur / w) | 0;
    if (cx > 0 && !vis[cur - 1] && isBg(cur - 1)) { vis[cur - 1] = 1; stack.push(cur - 1); }
    if (cx < w - 1 && !vis[cur + 1] && isBg(cur + 1)) { vis[cur + 1] = 1; stack.push(cur + 1); }
    if (cy > 0 && !vis[cur - w] && isBg(cur - w)) { vis[cur - w] = 1; stack.push(cur - w); }
    if (cy < h - 1 && !vis[cur + w] && isBg(cur + w)) { vis[cur + w] = 1; stack.push(cur + w); }
  }
  ctx.putImageData(imgData, 0, 0);

  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX > minX && maxY > minY) {
    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d');
    if (octx) {
      octx.drawImage(cv, minX, minY, cw, ch, 0, 0, cw, ch);
      return out.toDataURL('image/png');
    }
  }
  return cv.toDataURL('image/png');
}

export function cutoutUploadedFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read_error'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_error'));
      img.onload = () => resolve(autoCutoutCanvasFromImg(img));
      img.src = String(fr.result || '');
    };
    fr.readAsDataURL(file);
  });
}

export function tryFetchRemoteCutoutUrl(url: string): Promise<string> {
  if (!url) return Promise.resolve('');
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => resolve(''), 3200);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        resolve(autoCutoutCanvasFromImg(img));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve('');
    };
    img.src = url;
  });
}

export function mapCategoryToAssetId(catStr: string, subStr = '', modelStr = ''): string {
  const s = `${catStr} ${subStr} ${modelStr}`.toUpperCase();
  if (s.includes('김치')) return 'kimchi';
  if (s.includes('양문')) return 'fridge2';
  if (s.includes('냉장') || s.includes('냉동') || s.includes('키친핏')) return 'fridge';
  if (s.includes('TV') || s.includes('OLED') || s.includes('QNED') || s.includes('QLED')) return 'tv';
  if (s.includes('워시') || s.includes('콤보') || s.includes('원바디') || s.includes('건조') || s.includes('드럼')) return 'tower';
  if (s.includes('통돌이') || s.includes('일반세탁') || s.includes('세탁')) return 'washer';
  if (s.includes('의류') || s.includes('스타일러') || s.includes('드레서')) return 'styler';
  if (s.includes('에어컨') || s.includes('냉난방') || /^AF|^FQ|^SW/.test(modelStr.toUpperCase())) return 'aircon';
  if (s.includes('안마') || s.includes('마사지') || s.includes('세라젬')) return 'massage';
  if (s.includes('식기')) return 'dish';
  if (s.includes('정수')) return 'water';
  if (s.includes('로봇') || s.includes('S8')) return 'robot';
  if (s.includes('청소')) return 'vac';
  if (s.includes('공기') || s.includes('가습') || s.includes('제습')) return 'air';
  if (s.includes('밥솥') || s.startsWith('CRP')) return 'rice';
  if (s.includes('인덕션') || s.includes('전기레인지')) return 'induction';
  if (s.includes('오븐') || s.includes('전자레인지') || s.includes('에어프라이')) return 'oven';
  if (s.includes('커피')) return 'coffee';
  if (s.includes('노트북') || s.includes('그램') || s.includes('북')) return 'laptop';
  if (s.includes('태블릿') || s.includes('패드') || s.includes('탭')) return 'tablet';
  if (s.includes('폴드') || s.includes('플립') || s.includes('갤럭시') || s.includes('아이폰') || s.includes('휴대폰')) return 'fold';
  return 'fridge';
}
