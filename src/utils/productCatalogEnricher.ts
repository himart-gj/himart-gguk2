import {
  extractGeneralPlanData,
  GeneralPlanData,
  GeneralPurchaseItem,
  normalizeProductVisualKind,
  ProductVisualKind,
  ProposalState,
  SubscriptionItem,
} from '../types/proposal';

export interface OnlinePriceComparisonSummary {
  enabled: boolean;
  shouldDisplay: boolean;
  totalItemCount: number;
  pricedItemCount: number;
  onlineLowestSum: number;
  himartFinalNetTotal: number;
  advantageAmount: number; // onlineLowestSum - himartFinalNetTotal (>0 이면 하이마트 세트가 더 저렴)
  isHimartAdvantage: boolean;
}

export interface ProductCatalogMetadata {
  visualKind: ProductVisualKind;
  keySpecs: string[];
  imageUrl?: string;
  onlineLowestPrice?: number;
}

const LOCAL_MODEL_CATALOG_CACHE_KEY = 'himart_product_catalog_cache_v144';

function cleanUpperModel(rawModel?: string | null): string {
  const s = String(rawModel || '')
    .trim()
    .replace(/^\[[^\]]+\]\s*/, '')
    .trim();
  return s.toUpperCase();
}

export function isMaskedModelString(rawModel?: string | null): boolean {
  return /\*{2,}/.test(String(rawModel || ''));
}

export function sanitizeHttpsProductImageUrl(rawUrl?: string | null): string {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (u.startsWith('//')) u = `https:${u}`;
  if (!/^https:\/\//i.test(u)) return '';
  if (u.length > 360) return '';
  if (/\.(svg|gif|ico)(\?|$)/i.test(u)) return '';
  if (/logo|icon|banner|btn_|sprite|avatar|blank|noimg|no_image/i.test(u)) {
    return '';
  }
  if (u.includes('img.danawa.com/prod_img/')) {
    return u.split('?')[0];
  }
  return u;
}

export function sanitizeProductSpecList(rawSpecs?: unknown): string[] {
  const arr = Array.isArray(rawSpecs)
    ? rawSpecs
    : typeof rawSpecs === 'string'
    ? rawSpecs.split(/[·,|/\n]+/)
    : [];
  const out: string[] = [];
  for (const entry of arr) {
    const cleaned = String(entry || '')
      .replace(/\s+/g, ' ')
      .replace(/(?:정상가|기존가)/g, '기준가')
      .trim();
    if (!cleaned || cleaned.length < 2) continue;
    // 가격 숫자만 적힌 스펙 오염 방지
    if (/^[0-9,]+(\s*원|\s*만원)?$/.test(cleaned)) continue;
    const clipped = cleaned.length > 26 ? `${cleaned.slice(0, 25)}…` : cleaned;
    if (!out.includes(clipped)) {
      out.push(clipped);
    }
    if (out.length >= 4) break;
  }
  return out;
}

export function inferBrandLabelFromModel(
  rawModel?: string | null,
  rawCategory?: string | null
): string {
  const m = cleanUpperModel(rawModel);
  const c = String(rawCategory || '').toUpperCase();
  if (
    /^(RF|RB|RT|RS|RM|RQ|RP|RW|DW6|WA|WD|WF|WH|DV|DF|AF|AJ|AR|AC|AX|AY|KQ|KU|UN|LH|NZ|NK|BESPOKE|NT|NP|VR|VS)/.test(
      m
    ) ||
    c.includes('비스포크') ||
    c.includes('갤럭시') ||
    c.includes('삼성')
  ) {
    return '삼성전자';
  }
  if (
    /^(M\d{3}|T\d{3}|S\d{3}|Z\d{3}|K\d{3}|R\d{3}|F\d{2}|FX|W\d{2}|WL|WR|WT|RD|RH|U\d{2}|OLED|QNED|\d{2}U|\d{2}Q|\d{2}N|\d{2}L|FQ|SQ|SW|AS|DQ|A9|CD|DU|DIOS|OBJET|\d{2}Z9|SC5|WD5|WU)/.test(
      m
    ) ||
    c.includes('오브제') ||
    c.includes('디오스') ||
    c.includes('트롬') ||
    c.includes('워시타워') ||
    c.includes('올레드') ||
    c.includes('LG')
  ) {
    return 'LG전자';
  }
  if (/^(CRP|CJH|CBT|CP-|CHP-)/.test(m) || c.includes('쿠쿠')) return '쿠쿠';
  if (/^(CRT|CRH|CUCHEN)/.test(m) || c.includes('쿠첸')) return '쿠첸';
  if (/^(S8|S7|QREVO|ROBOROCK)/.test(m) || c.includes('로보락')) return '로보락';
  if (/^(HD\d|SV\d|TP\d|PH\d|V1\d)/.test(m) || c.includes('다이슨')) return '다이슨';
  return '';
}

export function inferApplianceVisualKind(
  rawModel?: string | null,
  rawCategory?: string | null,
  existingKind?: ProductVisualKind
): ProductVisualKind {
  const validExisting = normalizeProductVisualKind(existingKind);
  if (validExisting && validExisting !== 'generic') return validExisting;

  const m = cleanUpperModel(rawModel);
  const c = String(rawCategory || '').trim().toUpperCase();

  if (
    c.includes('김치') ||
    /^(DDLP|DDL|EDL|WDL|GDL|LDL|CDL|RK|RQ|Z3|Z4|Z5|K3|K4|K5)/.test(m)
  ) {
    return 'kimchi_fridge';
  }
  if (
    c.includes('시스템에어컨') ||
    c.includes('천장형') ||
    /^(AJ0|AC0|RNW|RPUW|MUQ)/.test(m)
  ) {
    return 'system_aircon';
  }
  if (
    c.includes('에어컨') ||
    c.includes('무풍') ||
    c.includes('휘센') ||
    /^(FQ|AF|SQ|AR\d)/.test(m)
  ) {
    return 'aircon';
  }
  if (
    c.includes('워시타워') ||
    c.includes('세탁') ||
    c.includes('건조') ||
    /^(WL|W2|WT|FG|WF|WD|FX|TR|DV|RD|RH)/.test(m)
  ) {
    return 'washer_dryer';
  }
  if (
    c.includes('냉장') ||
    c.includes('냉동') ||
    /^(RF|RM|RS|RB|RT|M8|S83|J8|T8)/.test(m)
  ) {
    return 'refrigerator';
  }
  if (
    c.includes('TV') ||
    c.includes('올레드') ||
    c.includes('QLED') ||
    c.includes('QNED') ||
    c.includes('모니터') ||
    /^(KQ|KU|UN|OLED|QNED|\d{2}OLED|\d{2}QNED|\d{2}U|\d{2}Q)/.test(m)
  ) {
    return 'tv';
  }
  if (
    c.includes('식기세척') ||
    /^(DW6|DUB|DWA|DFB)/.test(m)
  ) {
    return 'dishwasher';
  }
  if (
    c.includes('의류관리') ||
    c.includes('스타일러') ||
    c.includes('에어드레서') ||
    /^(DF\d|SC5|S5M|S3M)/.test(m)
  ) {
    return 'styler';
  }
  if (
    c.includes('로봇청소') ||
    c.includes('로보락') ||
    /^(VR\d|B20|QREVO|S8\s*MAX)/.test(m)
  ) {
    return 'robot_vacuum';
  }
  if (
    c.includes('청소기') ||
    /^(VS\d|A9|AX9|SV\d|V12|V15)/.test(m)
  ) {
    return 'vacuum';
  }
  if (
    c.includes('공기청정') ||
    c.includes('에어케어') ||
    /^(AS\d|AX\d|AP-)/.test(m)
  ) {
    return 'air_purifier';
  }
  if (
    c.includes('정수기') ||
    c.includes('얼음정수') ||
    /^(WD5|WD3|WU\d|CP-|CHP-|CHPI-|WPU|RWP)/.test(m)
  ) {
    return 'water_purifier';
  }
  if (
    c.includes('인덕션') ||
    c.includes('전기레인지') ||
    c.includes('밥솥') ||
    c.includes('오븐') ||
    c.includes('전자레인지') ||
    /^(NZ6|BEI|BER|CRP|CRT|ML\d|NQ5)/.test(m)
  ) {
    return 'cooker';
  }
  if (
    c.includes('안마') ||
    c.includes('마사지') ||
    /^(BFR|CMC|MX\d)/.test(m)
  ) {
    return 'massage_chair';
  }
  if (
    c.includes('노트북') ||
    c.includes('그램') ||
    c.includes('갤럭시북') ||
    c.includes('PC') ||
    c.includes('태블릿') ||
    /^(NT9|16Z9|17Z9|15Z9|14Z9|SM-X)/.test(m)
  ) {
    return 'laptop';
  }

  return validExisting || 'generic';
}

export function inferProductSpecsFromModelAndCategory(
  rawModel?: string | null,
  rawCategory?: string | null,
  existingKind?: ProductVisualKind
): string[] {
  const m = cleanUpperModel(rawModel);
  const c = String(rawCategory || '').trim();
  const kind = inferApplianceVisualKind(rawModel, rawCategory, existingKind);
  const brand = inferBrandLabelFromModel(rawModel, rawCategory);
  const specs: string[] = [];

  const pushSpec = (s?: string) => {
    const clean = String(s || '').trim();
    if (clean && !specs.includes(clean) && specs.length < 4) {
      specs.push(clean);
    }
  };

  if (kind === 'refrigerator') {
    if (!isMaskedModelString(m)) {
      const capMatch = m.match(/^(?:RF|RM|RS)(\d{2})/) || m.match(/^([MTJS])(\d{3})/);
      if (capMatch) {
        if (capMatch[1] && /^\d{2}$/.test(capMatch[1])) {
          const approx = Number(capMatch[1]) * 10;
          if (approx >= 500 && approx <= 950) pushSpec(`${approx}L급 대용량`);
        } else if (capMatch[2] && /^\d{3}$/.test(capMatch[2])) {
          pushSpec(`${capMatch[2]}L 대용량`);
        }
      }
    }
    pushSpec(m.startsWith('RS') ? '양문형 쇼케이스' : '4도어 프리스탠딩/키친핏');
    pushSpec('정온 독립냉각 · 스마트 절전');
    pushSpec(brand ? `${brand} 정품 설치` : '전문기사 무료 배송·설치');
  } else if (kind === 'kimchi_fridge') {
    if (!isMaskedModelString(m)) {
      const kCap = m.match(/^(?:Z|K)(\d{2})/) || m.match(/^RQ(\d{2})/);
      if (kCap && kCap[1]) {
        const approx = Number(kCap[1]) * 10;
        if (approx >= 300 && approx <= 580) pushSpec(`${approx}L급 김치보관`);
      }
    }
    pushSpec('맞춤 숙성 · 정온 냉각');
    pushSpec('칸별 다용도 냉장/냉동 전환');
    pushSpec(brand ? `${brand} 정품 설치` : '전문기사 안심 설치');
  } else if (kind === 'washer_dryer') {
    if (!isMaskedModelString(m)) {
      const wCap = m.match(/^(?:WD|WF|WL|W2|DV)(\d{2})/);
      if (wCap && wCap[1]) {
        const kg = Number(wCap[1]);
        if (kg >= 15 && kg <= 29) pushSpec(`${kg}kg 대용량 클래스`);
      }
    }
    pushSpec(
      c.includes('워시타워') || c.includes('세탁건조') || /^(WL|W2|WD25)/.test(m)
        ? '세탁·건조 원바디 올인원'
        : 'AI 맞춤 세탁·저온 제습 건조'
    );
    pushSpec('살균 스팀 · 진동 저감 설계');
    pushSpec('에너지 고효율 인버터 모터');
  } else if (kind === 'tv') {
    if (!isMaskedModelString(m)) {
      const inchMatch =
        m.match(/^(?:KQ|KU|UN|OLED|QNED)(\d{2})/) || m.match(/^(\d{2})(?:OLED|QNED|U|Q)/);
      if (inchMatch && inchMatch[1]) {
        const inch = Number(inchMatch[1]);
        if (inch >= 42 && inch <= 98) {
          const cm = Math.round(inch * 2.54);
          pushSpec(`${inch}형(${cm}cm) 대화면`);
        }
      }
    }
    if (m.includes('OLED') || c.includes('올레드') || /^KQ\d{2}SD/.test(m)) {
      pushSpec('4K 자발광 OLED 패널');
    } else if (m.includes('QNED') || m.startsWith('KQ') || c.includes('QLED')) {
      pushSpec('4K 퀀텀 QLED 화질');
    } else {
      pushSpec('4K UHD 초고화질 업스케일링');
    }
    pushSpec('AI 사운드 · 스마트 OTT 내장');
  } else if (kind === 'aircon' || kind === 'system_aircon') {
    if (!isMaskedModelString(m)) {
      const pyMatch = m.match(/^(?:FQ|AF|SQ)(\d{2})/);
      if (pyMatch && pyMatch[1]) {
        const py = Number(pyMatch[1]);
        if (py >= 15 && py <= 30) pushSpec(`${py}형 거실·멀티 냉방`);
      }
    }
    pushSpec(
      kind === 'system_aircon'
        ? '천장 매립 무풍·와이드 기류'
        : '초절전 인버터 급속 냉방'
    );
    pushSpec('AI 자동청정 건조 · 제습');
    pushSpec('스마트폰 원격 온도 제어');
  } else if (kind === 'dishwasher') {
    pushSpec('12~14인용 대용량 식기 수납');
    pushSpec('고온 살균 세척 · 자동 문열림 건조');
    pushSpec('저소음 빌트인/프리스탠딩 겸용');
  } else if (kind === 'styler') {
    pushSpec('트루스팀 살균 · 구김 제거');
    pushSpec('저온 제습 옷감 손상 보호');
    pushSpec('실내 공간 제습 · 바지 칼주름');
  } else if (kind === 'robot_vacuum') {
    pushSpec('진공 흡입 + 물걸레 올인원');
    pushSpec('자동 먼지비움 · 온수 세척/건조');
    pushSpec('AI 사물회피 3D 라이다 맵핑');
  } else if (kind === 'vacuum') {
    pushSpec('초경량 고출력 무선 흡입');
    pushSpec('다중 미세먼지 차단 필터 시스템');
    pushSpec('올인원 거치 · 간편 먼지비움');
  } else if (kind === 'air_purifier') {
    pushSpec('360도 전방향 초미세먼지 청정');
    pushSpec('유해가스·생활악취 탈취 필터');
    pushSpec('저소음 취침 · 실시간 공기질 센서');
  } else if (kind === 'water_purifier') {
    pushSpec('직수형 스테인리스 유로 위생 설계');
    pushSpec('자동 고온·UV 코크 살균');
    pushSpec('맞춤 정량 출수 · 정기 필터 케어');
  } else if (kind === 'cooker') {
    pushSpec(
      c.includes('밥솥') || /^(CRP|CRT)/.test(m)
        ? '초고압 IH 화력 · 스테인리스 내솥'
        : '3,400W급 초고화력 인덕션 히팅'
    );
    pushSpec('안전 잠금 · 간편 세라믹 세척');
  } else if (kind === 'massage_chair') {
    pushSpec('체형 자동 스캔 입체 마사지');
    pushSpec('온열 테라피 · 무중력 리클라이닝');
    pushSpec('저소음 설계 · 부위별 집중 코스');
  } else if (kind === 'laptop') {
    pushSpec('초경량 대화면 고해상도 디스플레이');
    pushSpec('최신 AI 프로세서 · 고속 SSD');
    pushSpec('올데이 대용량 배터리');
  } else {
    if (c) pushSpec(`${c} 정품 라인업`);
    pushSpec('에너지 고효율 스마트 설계');
    pushSpec('롯데하이마트 정품 배송 · A/S 보장');
  }

  return sanitizeProductSpecList(specs);
}

export function loadLocalModelCatalogCache(): Record<string, ProductCatalogMetadata> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_MODEL_CATALOG_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveModelToLocalCatalogCache(
  rawModelCode: string,
  meta: Partial<ProductCatalogMetadata>
): void {
  if (typeof window === 'undefined') return;
  const key = cleanUpperModel(rawModelCode);
  if (!key || key.length < 3 || isMaskedModelString(key)) return;
  try {
    const current = loadLocalModelCatalogCache();
    const prev = current[key] || {
      visualKind: inferApplianceVisualKind(key),
      keySpecs: [],
    };
    const nextImg = sanitizeHttpsProductImageUrl(meta.imageUrl) || prev.imageUrl;
    const nextSpecs = sanitizeProductSpecList(meta.keySpecs);
    current[key] = {
      visualKind:
        normalizeProductVisualKind(meta.visualKind) ||
        prev.visualKind ||
        inferApplianceVisualKind(key),
      keySpecs: nextSpecs.length > 0 ? nextSpecs : prev.keySpecs,
      ...(nextImg ? { imageUrl: nextImg } : {}),
      ...(Number(meta.onlineLowestPrice) > 0
        ? { onlineLowestPrice: Math.round(Number(meta.onlineLowestPrice)) }
        : prev.onlineLowestPrice
        ? { onlineLowestPrice: prev.onlineLowestPrice }
        : {}),
    };
    localStorage.setItem(LOCAL_MODEL_CATALOG_CACHE_KEY, JSON.stringify(current));
  } catch {
    // ignore quota errors
  }
}

export function enrichSingleProductItem<
  T extends Partial<GeneralPurchaseItem & SubscriptionItem>
>(item: T): T {
  const model = String(item.modelName || item.code || item.modelCode || '').trim();
  const category = String(item.category || item.name || '').trim();
  if (!model && !category) return item;

  const cache = loadLocalModelCatalogCache();
  const cached =
    model && !isMaskedModelString(model) ? cache[cleanUpperModel(model)] : undefined;

  const resolvedVisualKind = inferApplianceVisualKind(
    model,
    category,
    normalizeProductVisualKind(item.visualKind) || cached?.visualKind
  );
  const existingSpecs = sanitizeProductSpecList(item.keySpecs);
  const resolvedSpecs =
    existingSpecs.length > 0
      ? existingSpecs
      : cached?.keySpecs && cached.keySpecs.length > 0
      ? cached.keySpecs
      : inferProductSpecsFromModelAndCategory(model, category, resolvedVisualKind);

  const resolvedImageUrl =
    sanitizeHttpsProductImageUrl(item.imageUrl) ||
    sanitizeHttpsProductImageUrl(cached?.imageUrl) ||
    undefined;

  const explicitOnline = Math.max(0, Math.round(Number(item.onlineLowestPrice) || 0));

  return {
    ...item,
    visualKind: resolvedVisualKind,
    ...(resolvedSpecs.length > 0 ? { keySpecs: resolvedSpecs } : {}),
    ...(resolvedImageUrl ? { imageUrl: resolvedImageUrl } : {}),
    ...(explicitOnline > 0 ? { onlineLowestPrice: explicitOnline } : {}),
  };
}

export function enrichGeneralPlanProductCatalog(
  plan: GeneralPlanData
): GeneralPlanData {
  return extractGeneralPlanData({
    ...plan,
    generalItems: (plan.generalItems || []).map((it) => enrichSingleProductItem(it)),
    items: (plan.items || []).map((it) => enrichSingleProductItem(it)),
  });
}

export function enrichProposalStateProductCatalog(
  state: ProposalState
): ProposalState {
  const cloned: ProposalState = JSON.parse(JSON.stringify(state));
  cloned.generalItems = (cloned.generalItems || []).map((it) =>
    enrichSingleProductItem(it)
  );
  cloned.items = (cloned.items || []).map((it) => enrichSingleProductItem(it));

  if (cloned.generalPlan1) {
    cloned.generalPlan1 = enrichGeneralPlanProductCatalog(cloned.generalPlan1);
  }
  if (cloned.generalPlan2) {
    cloned.generalPlan2 = enrichGeneralPlanProductCatalog(cloned.generalPlan2);
  }
  if (Array.isArray(cloned.generalPlans)) {
    cloned.generalPlans = cloned.generalPlans.map((p) =>
      enrichGeneralPlanProductCatalog(p)
    );
  }
  if (cloned.modeConfigs) {
    if (cloned.modeConfigs.general) {
      cloned.modeConfigs.general = enrichGeneralPlanProductCatalog(
        cloned.modeConfigs.general
      );
    }
    if (cloned.modeConfigs.subscription) {
      cloned.modeConfigs.subscription = enrichGeneralPlanProductCatalog(
        cloned.modeConfigs.subscription
      );
    }
    if (cloned.modeConfigs.hybrid) {
      cloned.modeConfigs.hybrid = enrichGeneralPlanProductCatalog(
        cloned.modeConfigs.hybrid
      );
    }
  }
  if (cloned.modePlans) {
    if (Array.isArray(cloned.modePlans.general)) {
      cloned.modePlans.general = cloned.modePlans.general.map((p) =>
        enrichGeneralPlanProductCatalog(p)
      );
    }
    if (Array.isArray(cloned.modePlans.subscription)) {
      cloned.modePlans.subscription = cloned.modePlans.subscription.map((p) =>
        enrichGeneralPlanProductCatalog(p)
      );
    }
    if (Array.isArray(cloned.modePlans.hybrid)) {
      cloned.modePlans.hybrid = cloned.modePlans.hybrid.map((p) =>
        enrichGeneralPlanProductCatalog(p)
      );
    }
  }
  return cloned;
}

export function calculateOnlinePriceComparison(params: {
  items: Array<{
    quantity?: number;
    onlineLowestPrice?: number;
    category?: string;
    modelName?: string;
    unitPrice?: number;
    monthlyFee?: number;
  }>;
  himartFinalNetTotal?: number;
  enabled?: boolean;
}): OnlinePriceComparisonSummary {
  const safeList = Array.isArray(params.items) ? params.items : [];
  let onlineLowestSum = 0;
  let pricedItemCount = 0;

  for (const it of safeList) {
    const qty = Math.max(1, Math.round(Number(it?.quantity) || 1));
    const unitOnline = Math.max(0, Math.round(Number(it?.onlineLowestPrice) || 0));
    if (unitOnline > 0) {
      pricedItemCount += 1;
      onlineLowestSum += unitOnline * qty;
    }
  }

  const himartFinalNetTotal = Math.round(Number(params.himartFinalNetTotal) || 0);
  const enabled = Boolean(params.enabled);
  const shouldDisplay = enabled && onlineLowestSum > 0 && pricedItemCount > 0;
  const advantageAmount = onlineLowestSum - himartFinalNetTotal;

  return {
    enabled,
    shouldDisplay,
    totalItemCount: safeList.length,
    pricedItemCount,
    onlineLowestSum,
    himartFinalNetTotal,
    advantageAmount,
    isHimartAdvantage: advantageAmount > 0,
  };
}
