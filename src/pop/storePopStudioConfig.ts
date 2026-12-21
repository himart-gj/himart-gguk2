import {
  CompareBest3PopFields,
  CuttingApplianceIconKind,
  CuttingLayerKey,
  createDefaultCompareBest3Fields,
  createDefaultDockHandFields,
  createDefaultEdgeCuttingFields,
  createDefaultSolutionExpFields,
  SOLUTION_EXP_PRESETS,
  DockHandPopFields,
  EdgeCuttingPopFields,
  PopPrimaryCategory,
  SolutionExpPopFields,
  StorePopHubMenuId,
} from './storePopIspConfig';
import {
  createDefaultPopColorConfig,
  createDefaultPopTypoConfig,
  FreePopTextBox,
  PopColorConfig,
  PopFontFamilyId,
  PopSectorStylesMap,
  PopTypoConfig,
} from './storePopPaletteAndTypo';
import {
  applyHybridModePresetLabels,
  createDefaultHybridComboFields,
  createDefaultHybridComboItem,
  HybridComboPopFields,
} from './storePopHybridConfig';
import {
  computeAutoMixedSetStageLayout,
  createDefaultMixedSetFields,
  createDefaultMixedSetItem,
  MixedSetPopFields,
  recalculateMixedSetTotals,
} from './storePopMixedSetConfig';
import {
  createDefaultPopSalesCalcHelper,
  PopSalesCalcHelperState,
} from './storePopSalesCalcEngine';

export type StorePopMasterKind =
  | 'everyday'
  | 'limited'
  | 'package'
  | 'hybrid_combo'
  | 'mixed_set'
  | 'display'
  | 'dock_hand'
  | 'compare_best3'
  | 'edge_cutting'
  | 'solution_exp';
export type BuiltinVariantKind =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J';
export type SubVariantKind = BuiltinVariantKind | `custom_${string}`;
export type StorePopFormat =
  | 'A4'
  | 'A4_LANDSCAPE'
  | 'A5_2UP'
  | 'ESL_DOCK_4UP'
  | 'A3'
  | 'A3_LANDSCAPE'
  | 'A3_SPLIT_A4_2UP'
  | 'CUTTING_A4_1UP'
  | 'CUTTING_A4_2UP'
  | 'CUTTING_A4_4UP'
  | 'CUTTING_A4_6UP'
  | 'CUTTING_A3_1UP'
  | 'CUTTING_A3_2UP'
  | 'CUTTING_A3_SPLIT_A4_2UP'
  | 'CUTTING_A3_4UP'
  | 'CUTTING_A3_6UP'
  | 'TV_16_9';
export type PackageSaleMode = 'sale' | 'sub';
export type PackageSubPeriod = 36 | 60;
export type PackageHiPlusKey = 'hi72' | 'hi90' | 'hi108';
export type PackageHiPlusCounts = Record<PackageHiPlusKey, number>;

export interface StorePopHiPlusPlanMeta {
  id: PackageHiPlusKey;
  name: string;
  shortLabel: string;
  depositMan: number;
  monthlyDepositWon: number;
  totalSupportWon: number;
  monthlySupport36Won: number;
  monthlySupport60Won: number;
  maturityRefundWon: number;
}

export const STORE_POP_PACKAGE_SUB_PERIOD_OPTIONS = [36, 60] as const;
export const STORE_POP_MAX_HI_PLUS_ACCOUNTS = 12;

export const STORE_POP_HI_PLUS_PLANS: readonly StorePopHiPlusPlanMeta[] = [
  {
    id: 'hi72',
    name: 'Hi구독플러스 72',
    shortLabel: '월 4만원권',
    depositMan: 4,
    monthlyDepositWon: 40000,
    totalSupportWon: 720000,
    monthlySupport36Won: 20000,
    monthlySupport60Won: 12000,
    maturityRefundWon: 3600000,
  },
  {
    id: 'hi90',
    name: 'Hi구독플러스 90',
    shortLabel: '월 5만원권',
    depositMan: 5,
    monthlyDepositWon: 50000,
    totalSupportWon: 900000,
    monthlySupport36Won: 25000,
    monthlySupport60Won: 15000,
    maturityRefundWon: 4500000,
  },
  {
    id: 'hi108',
    name: 'Hi구독플러스 108',
    shortLabel: '월 6만원권',
    depositMan: 6,
    monthlyDepositWon: 60000,
    totalSupportWon: 1080000,
    monthlySupport36Won: 30000,
    monthlySupport60Won: 18000,
    maturityRefundWon: 5400000,
  },
] as const;

export type CustomFieldRole =
  | 'branchName'
  | 'kicker'
  | 'headline'
  | 'modelInfo'
  | 'productStage'
  | 'basePrice'
  | 'finalPrice'
  | 'benefit';

export interface CustomPopFieldZone {
  role: CustomFieldRole;
  /** 0.0 ~ 1.0 (포스터 가로/세로 대비 비율) */
  x: number;
  y: number;
  w: number;
  h: number;
  align: 'left' | 'center' | 'right';
  textColor: string;
  /** 업로드된 샘플 이미지에 기존 글자가 있을 경우 덮어줄 배경색 (빈 문자열이면 투명) */
  maskBgColor: string;
  fontScale?: number;
}

export type CustomPopRenderKind = 'main_poster' | 'cutting_diecut' | 'explain_canvas';

export type CustomCuttingKineticStyle =
  | 'straight_impact'
  | 'slant_dynamic'
  | 'arch_wave'
  | 'step_bounce'
  | 'editorial_clean';

export type CustomCuttingExtrudeStyle =
  | 'deep_3d'
  | 'double_retro'
  | 'flat_kisscut'
  | 'neon_outline';

export type CustomCuttingRibbonStyle =
  | 'solid_pill'
  | 'slanted_tape'
  | 'outline_tag'
  | 'minimal_underline'
  | 'none';

export type CustomCuttingMicroOrnament =
  | 'none'
  | 'underline_swoosh'
  | 'sparkle_clean'
  | 'quote_marks'
  | 'crown_tip'
  | 'thunder_sparks';

export interface CustomCuttingTypoRecipe {
  fontId: PopFontFamilyId;
  kineticStyle: CustomCuttingKineticStyle;
  extrudeStyle: CustomCuttingExtrudeStyle;
  extrudeDx: number;
  extrudeDy: number;
  stickerMarginPx: number;
  outerKeylinePx: number;
  innerHighlightStrokePx: number;
  heroFillStart: string;
  heroFillEnd: string;
  keylineColor: string;
  extrudeColor: string;
  innerStrokeColor: string;
  stickerMarginColor: string;
  ribbonStyle: CustomCuttingRibbonStyle;
  ribbonBgColor: string;
  ribbonTextColor: string;
  accentColor: string;
  microOrnament: CustomCuttingMicroOrnament;
  defaultTiltDeg: number;
  useGiantRankCrown?: boolean;
  applianceIcon?: CuttingApplianceIconKind;
  defaultLayerOrder?: CuttingLayerKey[];
}

export interface CustomCuttingDieCutMeta {
  /** viewBox "0 0 460 368" 좌표계에서 추출된 외곽 다이컷 SVG path (`✂ 오림 점선` + 흰색 스티커 코팅 여백용) */
  cutlineSvgPath: string;
  /** 'typo_only': 뒷배경 도형/방패가 전혀 없이 글자 윤곽선 자체를 따라 입체 칼선이 도는 순수 벡터 타이포 컷팅 */
  cuttingMode?: 'typo_only' | 'artwork_emblem';
  typoRecipe?: CustomCuttingTypoRecipe;
  marginStrokePx?: number;
  kickerCenterY?: number;
  heroCenterY?: number;
  subCenterY?: number;
  heroTextColor?: string;
  heroStrokeColor?: string;
  ribbonBgColor?: string;
  ribbonTextColor?: string;
}

export type CustomExplainCardStyle =
  | 'glass_light'
  | 'glass_dark'
  | 'sticker_white'
  | 'floating_clean'
  | 'pure_transparent';

export interface CustomExplainCanvasZone {
  slotIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotateDeg?: number;
  cardStyle?: CustomExplainCardStyle;
  accentColor?: string;
}

export interface CustomExplainCanvasMeta {
  blockZones: CustomExplainCanvasZone[];
  /** 자유 다이컷 보드일 때 viewBox "0 0 1000 1000" 정규화 외곽 다이컷 SVG path */
  outerCutlinePath1000?: string;
  isDieCutCanvas?: boolean;
  isDarkCanvas?: boolean;
  defaultCardStyle?: CustomExplainCardStyle;
}

export interface CustomPopTemplateDef {
  id: `custom_${string}`;
  tpl: StorePopMasterKind;
  renderKind?: CustomPopRenderKind;
  targetCategories?: PopPrimaryCategory[];
  aiPromptUsed?: string;
  aiModelUsed?: string;
  cuttingMeta?: CustomCuttingDieCutMeta;
  explainMeta?: CustomExplainCanvasMeta;
  title: string;
  badge: string;
  desc: string;
  bgImageDataUrl: string;
  aspect: number;
  zones: CustomPopFieldZone[];
  maskSampleText: boolean;
  createdAt: number;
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
}

export interface StoreBranchInfo {
  branchName: string;
  tel: string;
  addr: string;
  footerPrefix?: string;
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
  priceLabel?: string;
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
  priceLabel?: string;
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
  cx: number;
  by: number;
  scale: number;
  baseW: number;
  flip: boolean;
  z: number;
  subPeriod?: PackageSubPeriod;
  monthlyFee?: number;
}

export interface PackagePopFields {
  subKicker: string;
  period: string;
  title: string;
  saleMode: PackageSaleMode;
  subMonths: string;
  priceLabel?: string;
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
  subHiPlusCounts?: PackageHiPlusCounts;
  subCardMonthlyDiscount?: number;
  subCardMinSpendWon?: number;
  zeroAddonEnabled?: boolean;
  zeroAddonCat?: string;
  zeroAddonModel?: string;
  zeroAddonOrigFee?: string;
  zeroAddonImg?: string;
  items: PackageStageItem[];
}

export interface StorePopSpec {
  id: string;
  primaryCategory?: PopPrimaryCategory;
  singleSaleKind?: 'sale' | 'sub';
  styleLocked?: boolean;
  a5PairMode?: 'duplicate' | 'pair_queue';
  sectorStyles?: PopSectorStylesMap;
  freeTextBoxes?: FreePopTextBox[];
  hubMenu: StorePopHubMenuId;
  tpl: StorePopMasterKind;
  everydayVariant: SubVariantKind;
  limitedVariant: SubVariantKind;
  packageVariant: SubVariantKind;
  hybridVariant: SubVariantKind;
  mixedSetVariant: SubVariantKind;
  displayVariant: SubVariantKind;
  dockHandVariant: SubVariantKind;
  compareVariant: SubVariantKind;
  cuttingVariant: SubVariantKind;
  solutionVariant: SubVariantKind;
  month: number;
  fmt: StorePopFormat;
  colorConfig: PopColorConfig;
  typoConfig: PopTypoConfig;
  salesCalc: PopSalesCalcHelperState;
  store: StoreBranchInfo;
  signature: SignatureStyleOptions;
  single: SinglePopFields;
  display: DisplayPopFields;
  pkg: PackagePopFields;
  hybrid: HybridComboPopFields;
  mixedSet: MixedSetPopFields;
  dockHand: DockHandPopFields;
  compare: CompareBest3PopFields;
  cutting: EdgeCuttingPopFields;
  solution: SolutionExpPopFields;
}

export interface MasterThemeMeta {
  id: StorePopMasterKind;
  hubMenu: StorePopHubMenuId;
  tag: string;
  title: string;
  shortTitle: string;
  desc: string;
}

export interface VariantDesignMeta {
  v: SubVariantKind;
  badge: string;
  title: string;
  desc: string;
  isCustom?: boolean;
}

export interface FormatOptionMeta {
  id: StorePopFormat;
  title: string;
  shortLabel: string;
  dimLabel: string;
  sub: string;
  detail: string;
}

export const STORE_POP_FORMAT_OPTIONS: FormatOptionMeta[] = [
  {
    id: 'A4',
    title: 'A4 세로 (기본 쇼카드 · 손글씨 · 안내)',
    shortLabel: 'A4 세로',
    dimLabel: '210 × 297mm',
    sub: '아크릴 스탠드 · 제품 상단 기본 비치용',
    detail: '매장 아크릴 스탠드 및 제품 위 기본 비치에 가장 많이 쓰는 표준 세로 규격입니다.',
  },
  {
    id: 'A4_LANDSCAPE',
    title: 'A4 가로 와이드 (중형 비교표 · 카운터 보드)',
    shortLabel: 'A4 가로',
    dimLabel: '297 × 210mm',
    sub: '상담석 · 소형가전 선반 가로 아크릴용',
    detail: '일반 A4 프린터 한 장으로 가로 와이드 비교표나 쇼룸 보드를 깔끔하게 출력합니다.',
  },
  {
    id: 'A5_2UP',
    title: 'A5 2분할 (A4에 2장 인쇄 · LIVE 체험존)',
    shortLabel: 'A5 2분할',
    dimLabel: 'A4 가로 2분할',
    sub: '중소형 가전 · 스탠바이미/미라이 체험존 아크릴',
    detail: 'A4 용지 1장에 중형 쇼카드·체험 카드 2장을 나란히 인쇄합니다. 보관함에 2개 이상 담으면 짝지어 인쇄됩니다.',
  },
  {
    id: 'ESL_DOCK_4UP',
    title: '가격표 도크 4분할 (A4 1장에 4장 인쇄)',
    shortLabel: '도크 4분할',
    dimLabel: 'A4 4분할 (105 × 148mm)',
    sub: '전자가격표(ESL) 옆 · 아래 밀착 부착용 올인원 카드',
    detail: '벽면 조각 종이들을 대체하는 ESL 가격표 옆 올인원 도크 카드를 A4 1장에 4장씩 정밀 재단선과 함께 인쇄합니다.',
  },
  {
    id: 'A3',
    title: 'A3 세로 대형 포스터 · 철제 배너',
    shortLabel: 'A3 세로',
    dimLabel: '297 × 420mm',
    sub: '철제 스탠드 · 입구 A보드 · 대형 손글씨 배너',
    detail: '주력 코너 철제 배너, 입구 양면 A보드, 대형 손글씨 특가에 쓰는 A3 세로 규격입니다.',
  },
  {
    id: 'A3_LANDSCAPE',
    title: 'A3 가로 와이드 (BEST 3 비교 · 상단 배너)',
    shortLabel: 'A3 가로',
    dimLabel: '420 × 297mm',
    sub: '선반 상단 가로 홀더 · BEST 3 스펙 비교 표준',
    detail: '본사 ISP 3.0 가이드가 권장하는 BEST 3 스펙 비교표 및 냉장고·소형가전 상단 가로형 배너 전용 규격입니다.',
  },
  {
    id: 'A3_SPLIT_A4_2UP',
    title: 'A3 가로 → A4 프린터 2장 분할 인쇄',
    shortLabel: 'A3→A4 2장분할',
    dimLabel: 'A4 세로 2장 이어붙임 (420 × 297mm)',
    sub: 'A4 프린터만 있을 때 A3 가로 비교표 원사이즈 제작',
    detail: 'A3 프린터가 없어도 A4 용지 2장에 좌·우 절반을 정밀 분할 인쇄해 A3 투명 코팅지·홀더에 딱 맞게 합칠 수 있습니다.',
  },
  {
    id: 'CUTTING_A3_1UP',
    title: '커팅 POP · A3 1장 풀사이즈 초대형 (1개 · 약 39×27cm)',
    shortLabel: '커팅 A3 초대형(1개)',
    dimLabel: 'A3 가로 1장 전체 · 약 39×27cm',
    sub: '85인치 TV · 쇼룸 최상단 아일랜드 멀리서도 꽂히는 초대형 1구',
    detail: 'A3 가로 용지 한 장 전체에 팝아트 다이컷 커팅 엠블럼 1개를 초대형(약 39×27cm)으로 꽉 채워 출력합니다.',
  },
  {
    id: 'CUTTING_A3_SPLIT_A4_2UP',
    title: '커팅 POP · A4 2장 이어붙이기 초대형 (1개 · 약 39×27cm)',
    shortLabel: 'A4×2장 초대형(1개)',
    dimLabel: 'A4 세로 2장 합침 (420×297mm)',
    sub: 'A4 프린터만 있을 때 A3 초대형 커팅 1개를 2장으로 분할 인쇄',
    detail: 'A3 프린터 없이도 일반 A4 용지 2장에 좌·우 절반을 분할 인쇄해 이어붙이면 약 39×27cm 초대형 커팅 POP가 완성됩니다.',
  },
  {
    id: 'CUTTING_A4_1UP',
    title: '커팅 POP · A4 1장 풀사이즈 특대형 (1개 · 약 27×19cm)',
    shortLabel: '커팅 A4 특대형(1개)',
    dimLabel: 'A4 가로 1장 전체 · 약 27×19cm',
    sub: '일반 A4 프린터 한 장에 꽉 차게 뽑는 큼직한 특대형 주력 토퍼',
    detail: 'A4 가로 한 장 전체에 팝아트 다이컷 커팅 엠블럼 1개를 큼직한 특대형(약 27×19cm)으로 출력합니다.',
  },
  {
    id: 'CUTTING_A3_2UP',
    title: '커팅 POP · A3 2분할 특대형 (2개 · 개당 약 27×19cm)',
    shortLabel: '커팅 A3 2분할(특대)',
    dimLabel: 'A3 1장 · 상·하 2개 (약 27×19cm)',
    sub: '대형 TV·냉장고·워시타워 상단 토퍼 2개를 한 번에 특대형 출력',
    detail: 'A3 세로 한 장을 위·아래 2칸으로 나눠 A4 풀사이즈급 특대형 커팅 POP 2개를 한 번에 출력합니다.',
  },
  {
    id: 'CUTTING_A4_2UP',
    title: '커팅 POP · A4 2분할 대형 (2개 · 개당 약 19×13cm)',
    shortLabel: '커팅 A4 2분할(대형)',
    dimLabel: 'A4 1장 · 상·하 2개 (약 19×13cm)',
    sub: '세탁건조기·냉장고·에어컨 전면 부착에 가장 인기 있는 대형 2구',
    detail: 'A4 세로 한 장에 큼직한 대형 팝아트 다이컷 커팅 POP 2개(개당 약 19×13cm)를 여유 있게 출력합니다.',
  },
  {
    id: 'CUTTING_A3_4UP',
    title: '커팅 POP · A3 4분할 대형 (4개 · 개당 약 19×13cm)',
    shortLabel: '커팅 A3 4분할',
    dimLabel: 'A3 1장 · 2×2 대형 4개',
    sub: '85인치 TV · 4도어 냉장고 · 워시타워 원거리 강조용 4구',
    detail: 'A3 한 장에 멀리서도 한눈에 튀는 대형 팝아트 커팅 POP 4개를 큼직하게 출력합니다.',
  },
  {
    id: 'CUTTING_A4_4UP',
    title: '커팅 POP · A4 4분할 중형 (4개 · 개당 약 13×9.5cm)',
    shortLabel: '커팅 A4 4분할',
    dimLabel: 'A4 1장 · 2×2 중형 4개',
    sub: '일반 A4 프린터로 뽑는 실속 주력 가전 모서리 커팅',
    detail: 'A4 한 장에 팝아트 다이컷 커팅 POP 4개를 오릴 점선과 함께 출력합니다.',
  },
  {
    id: 'CUTTING_A3_6UP',
    title: '커팅 POP · A3 6분할 표준 (6개 · 본사 ISP 13cm급)',
    shortLabel: '커팅 A3 6분할',
    dimLabel: 'A3 1장 · 130×130mm급 6개',
    sub: '본사 ISP 17p 공식 표준 규격 · 오릴선+1/3 부착가이드',
    detail: '본사 가이드 표준인 A3 6분할(130×130mm급) 팝아트 다이컷 커팅 POP 6개를 한 장에 출력합니다.',
  },
  {
    id: 'CUTTING_A4_6UP',
    title: '커팅 POP · A4 6분할 소형 (6개 · 개당 약 9×8cm)',
    shortLabel: '커팅 A4 6분할',
    dimLabel: 'A4 1장 · 2×3 소형 6개',
    sub: '밥솥·주방·생활소형 코너에 딱 맞는 A4 알뜰 6분할',
    detail: 'A4 한 장에 소형·주방가전 모서리용 팝아트 다이컷 커팅 POP 6개를 알차게 모아 출력합니다.',
  },
  {
    id: 'TV_16_9',
    title: '매장 대형 TV · 사이니지 (4K 16:9)',
    shortLabel: 'TV 4K 16:9',
    dimLabel: '4K UHD (3840×2160)',
    sub: '43~85인치 대형 TV 송출 · 4K 초고화질 모션 MP4',
    detail: '43~85인치 대형 4K UHD TV에서도 메인 타이틀과 행사가가 한눈에 꽂히도록 4K UHD(3840×2160 · 36Mbps) 모션 MP4 및 네이티브 벡터 전체화면을 지원합니다.',
  },
];

export const STORE_POP_MASTER_THEMES: MasterThemeMeta[] = [
  {
    id: 'everyday',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 단품 주력',
    title: '상시 · 갤러리 단품형',
    shortTitle: '주력단품',
    desc: '매장 주력·신모델 키아트 & 매거진/브루탈 파격 쇼카드',
  },
  {
    id: 'limited',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 집중 특가',
    title: '한정특가 · 바우처형',
    shortTitle: '한정특가',
    desc: '선착순 특가·바우처·경매 핀조명·팝아트 붐 쇼카드',
  },
  {
    id: 'display',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 진열 보증',
    title: '전시상품 보증형',
    shortTitle: '진열특가',
    desc: '진열정품 골드 보증서 · 계단식 인하',
  },
  {
    id: 'package',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 다품목 세트',
    title: '세트 · 구독 · 0원결합형',
    shortTitle: '세트·패키지',
    desc: '다품목 쇼룸 · 혼합구독 · 벤토 룩북 · 시어터 갈라',
  },
  {
    id: 'hybrid_combo',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 일반 vs 구독 비교',
    title: '일반구매 vs 가전구독 양면 비교형 (6종)',
    shortTitle: '일반vs구독',
    desc: '동일 모델 일반 vs 구독 병기 · 좌우 50:50 비교 쇼카드',
  },
  {
    id: 'mixed_set',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 일반+구독 혼합세트',
    title: '일반구매 + 가전구독 혼합구매 세트형 (6종)',
    shortTitle: '혼합 세트',
    desc: '한 쇼룸 무대에 일반구매 가전과 구독 가전을 함께 세우는 통합 세트 패키지',
  },
  {
    id: 'dock_hand',
    hubMenu: 'dock_hand',
    tag: '대표메뉴 2 · 가격표·손글씨',
    title: '가격표 도크 & 손글씨 특가',
    shortTitle: '도크·손글씨',
    desc: 'ESL 도크 · 행택 리본 · 타일 · 빛살 · 네온초크 · 스플래시',
  },
  {
    id: 'compare_best3',
    hubMenu: 'compare_best3',
    tag: '대표메뉴 3 · 스펙 비교',
    title: 'BEST 3 · VS · 아레나 비교',
    shortTitle: 'BEST3 비교',
    desc: '포디움 · 1:1 VS · 3단 라인업 · 매트릭스 · 게이지 · 네온아레나',
  },
  {
    id: 'edge_cutting',
    hubMenu: 'edge_cutting',
    tag: '대표메뉴 4 · 입체 컷팅',
    title: '팝아트 다이컷 멀티시트 (10종)',
    shortTitle: '엣지 컷팅',
    desc: '크라운 · 폭발 · 월계수 · 말풍선 · 테크 · 실사 · 마키 · 그래피티 · 윙 · 웨이브',
  },
  {
    id: 'solution_exp',
    hubMenu: 'solution_exp',
    tag: '대표메뉴 5 · 설치·체험·동선',
    title: '설치솔루션 · 체험 · 동선 · Q&A',
    shortTitle: '설치·체험',
    desc: '슬림수전·무타공 도해 · LIVE 체험 · 층별 동선 · 1분 Q&A',
  },
];

export const THEME_VARIANT_OPTIONS: Record<StorePopMasterKind, VariantDesignMeta[]> = {
  everyday: [
    {
      v: 'A',
      badge: '무박스 키아트',
      title: '스위스 갤러리 무박스 포스터',
      desc: '사각 박스를 걷어내고 초대형 타이틀·실사 누끼·146px 오픈 행사가로 압도하는 포스터',
    },
    {
      v: 'D',
      badge: '곡선 아치 무대',
      title: '투톤 아틀리에 아치 쇼윈도',
      desc: '상단 컬러 벽면 위로 부드러운 아치형 무대가 올라오고 절취선 티켓에 혜택가를 담은 쇼윈도형',
    },
    {
      v: 'B',
      badge: '딥 컬러블록',
      title: '투톤 컬러블록 쇼카드',
      desc: '진한 컬러 상단 벽면에 큼직한 화이트 타이틀을 얹고 하단 화이트 데크에 행사가를 극대화한 쇼카드',
    },
    {
      v: 'C',
      badge: '중앙 대칭 배너',
      title: '센터 포커스 시그니처 배너',
      desc: '정중앙 초대형 타이틀과 하단 다크·골드 프라이스 독으로 행사가를 각인하는 배너형',
    },
    {
      v: 'E',
      badge: 'NEW · 보그 화보 표지',
      title: '보그 매거진 에디토리얼 커버',
      desc: '초대형 매거진 마스트헤드 위로 제품 실사가 입체 오버랩되고 비대칭 코너 프라이스 스탬프가 꽂히는 파격 화보형',
    },
    {
      v: 'F',
      badge: 'NEW · 네오 브루탈리즘',
      title: '사선 스플릿 네오 브루탈 그리드',
      desc: '굵은 블랙 키라인과 45도 사선 컬러 분할 무대, 하이패션 티켓 스탬프로 시선을 단번에 빼앗는 파격 그리드형',
    },
  ],
  limited: [
    {
      v: 'B',
      badge: '절취선 VIP 티켓',
      title: '타공 프라이빗 VIP 바우처',
      desc: '좌측 수직 블랙·골드 스파인과 바코드 타공 바우처에 특별 배정 행사가를 새긴 VIP 티켓형',
    },
    {
      v: 'A',
      badge: '긴급 도어버스터',
      title: '메가 도어버스터 볼트',
      desc: '상단 한정수량 긴급 바와 하단 풀블리드 다크·네온골드 가격 볼트로 8m 밖 시선을 사로잡는 특가형',
    },
    {
      v: 'C',
      badge: '사선 컬러슬래시',
      title: '자이언트 사선 슬래시',
      desc: '역동적인 대각선 컬러 슬래시와 원형 혜택 스탬프, 초대형 행사가로 주목도를 높인 슬래시형',
    },
    {
      v: 'D',
      badge: '풀컬러 페스타',
      title: '하이볼티지 풀컬러 페스타',
      desc: '비비드 컬러 배경 위 순백색 쇼케이스 카드와 네온 행사가 바로 대비를 극대화한 페스타형',
    },
    {
      v: 'E',
      badge: 'NEW · 핀조명 옥션',
      title: '더블 스포트라이트 VIP 옥션 무대',
      desc: '어두운 극장 무대 위 양쪽 핀조명 광선이 제품을 비추고 골드 경매 패들 가격표가 빛나는 초프리미엄 특가형',
    },
    {
      v: 'F',
      badge: 'NEW · 팝아트 코믹 붐',
      title: '팝아트 하프톤 코믹 붐(BOOM) 포스터',
      desc: '하프톤 망점 패턴과 기울어진 만화 액션 프레임, 폭발 스타버스트 가격표가 결합된 파격 팝아트 특가형',
    },
  ],
  display: [
    {
      v: 'C',
      badge: '골드 이중 보증프레임',
      title: '진열정품 골드 보증서 프레임',
      desc: '이중 골드 보증 프레임과 딥 네이비·골드 명판으로 전시 정품의 신뢰감과 가격 메리트를 동시에 살린 보증서형',
    },
    {
      v: 'D',
      badge: '계단식 3단 인하',
      title: '프라이스 드롭 스텝 쇼카드',
      desc: '출고가 → 즉시인하 → 최종 진열특가 3단 계단식 보드로 할인 폭을 직관적으로 보여주는 매대형',
    },
    {
      v: 'A',
      badge: '해저드 다크볼트',
      title: '클리어런스 다크볼트',
      desc: '상단 사선 해저드 바와 다크·골드 클리어런스 볼트로 현품 단 1대 파격가를 알리는 보드형',
    },
    {
      v: 'B',
      badge: '거대 할인율 워터마크',
      title: '자이언트 할인율 포스터',
      desc: '배경 대형 -XX% 할인율 워터마크와 원형 인하 스탬프로 할인율을 직관 전달하는 포스터형',
    },
  ],
  package: [
    {
      v: 'A',
      badge: '파노라마 쇼룸',
      title: '플래그십 파노라마 쇼룸',
      desc: '실제 가전 폭 비율대로 정렬된 다품목 쇼룸 무대와 하단 딥 프라이머리·골드 합산 체감가 볼트',
    },
    {
      v: 'C',
      badge: '대화형 빅카피',
      title: '노박스 빅카피 매거진',
      desc: '"세탁기+건조기 다 해도 요 금액"처럼 한 줄 대화형 빅카피와 최종 금액 숫자가 시원하게 터지는 잡지 표지형',
    },
    {
      v: 'B',
      badge: '혼합구독 · 컬러월',
      title: '컬러월 & 구간별 구독 패키지',
      desc: '36·60개월 혼합 다품목 구독의 구간별 월 체감가와 결합 혜택을 명쾌히 정리한 쇼룸형',
    },
    {
      v: 'D',
      badge: '본품 + 추가결합 강조',
      title: '본품 + 추가 결합 스포트라이트',
      desc: '주력 가전 옆 원형 스포트라이트 무대에 동시 결합 품목 혜택을 부각하는 고전환 티켓형',
    },
    {
      v: 'E',
      badge: 'NEW · 벤토 룩북 그리드',
      title: '건축 벤토 그리드 & 영수증 티켓 룩북',
      desc: '모던 건축 잡지풍 벤토 그리드 무대와 깔끔한 인보이스 영수증 스타일 합산 혜택 티켓을 결합한 파격 세트형',
    },
    {
      v: 'F',
      badge: 'NEW · 그랜드 시어터 갈라',
      title: '로얄 더블아치 커튼콜 갈라 세트',
      desc: '웅장한 골드 더블 아치 쇼룸과 중앙 리본 메달리온 가격 볼트로 혼수·입주 패키지의 격을 높인 갈라 포스터',
    },
  ],
  dock_hand: [
    {
      v: 'A',
      badge: 'ESL 가격표 밀착 도크',
      title: 'ESL 전자가격표 밀착 올인원 도크',
      desc: '가격표 옆에 딱 붙어 핵심 장점 + 일시불/구독 체감가 + 안심케어를 한 장에 깔끔히 통합',
    },
    {
      v: 'F',
      badge: 'NEW · 자이언트 행택 리본',
      title: '백화점 자이언트 행택(Hang-Tag) 프라이스 태그',
      desc: '상단 금속 아일렛 홀과 사선 코너 리본이 달린 초대형 명품 의류 행택 조형의 파격 일시불·구독 가격표',
    },
    {
      v: 'B',
      badge: '입체 낱글자 타일 손글씨',
      title: '입체 낱글자 타일 마카 손글씨',
      desc: '입력한 키워드가 [단][독][특][가] 입체 정사각 타일로 자동 쪼개지며 리얼 유성매직/수기 빈칸을 1초 전환',
    },
    {
      v: 'C',
      badge: '빛살 선버스트 손글씨',
      title: '톤온톤 선버스트 두 줄 마카 특가',
      desc: '마이크로 방사형 선버스트 헤더 위에 2줄 임팩트 타이틀과 대형 마카/수기 특가 보드를 배치한 고주목 대지',
    },
    {
      v: 'D',
      badge: 'NEW · 칠판 네온초크 손글씨',
      title: '카페 칠판 초크아트 & 형광 네온마카 보드',
      desc: '매트 다크 칠판 보드 위에 형광 옐로·시안·핑크 네온 마카 필기체와 별 스탬프가 발광하는 파격 손글씨',
    },
    {
      v: 'E',
      badge: 'NEW · 팝아트 스플래시 손글씨',
      title: '코믹 지그재그 스플래시 & 찢어진 노트 마카 보드',
      desc: '강렬한 지그재그 폭발 헤더와 살짝 기울어진 스프링 노트 대지 위에 형광 브러시 특가가 꽂히는 팝업 마카형',
    },
  ],
  compare_best3: [
    {
      v: 'A',
      badge: '스타일 1 · 골든 포디움',
      title: '인기 BEST 3 포디움 & 추천타깃 매트릭스',
      desc: '1·2·3위 크라운 메달 + 대형 제품 실사 + 추천 타깃 태그 + 우위 스펙 자동 하이라이트 표',
    },
    {
      v: 'B',
      badge: '스타일 2 · 1:1 라이벌 VS',
      title: '1 : 1 라이벌 VS 스펙 맞대결 아레나',
      desc: '매장 최다 고민 2개 모델을 좌우 대칭 히어로 무대에 올리고 중앙 VS 항목으로 정면 비교',
    },
    {
      v: 'C',
      badge: '스타일 3 · 3단계 라인업',
      title: '실속 · 주력 BEST · 최고급 3단계 라인업',
      desc: '예산·기능별 [실속 입문 → 매장 최다판매 주력 → 최고급 플래그십] 3단 카드 비교표',
    },
    {
      v: 'D',
      badge: '스타일 4 · 백화점 매트릭스',
      title: '백화점 바잉 가이드 체크리스트 (3~4모델)',
      desc: '3~4개 모델의 핵심 스펙·우위 배지·가격·추천 대상이 백화점 표처럼 정돈된 고밀도 비교 보드',
    },
    {
      v: 'E',
      badge: 'NEW · 스타일 5 · 퍼포먼스 게이지',
      title: '비주얼 스탯 게이지 & 핵심 강점 스코어보드',
      desc: '글자만 빽빽한 표 대신 시각적 퍼포먼스 게이지 바와 우위 트로피 칩으로 3초 만에 차이를 보여주는 파격 비교표',
    },
    {
      v: 'F',
      badge: 'NEW · 스타일 6 · 다크 네온 아레나',
      title: '다크 스톤월 네온 링 플래그십 쇼다운',
      desc: '어두운 TV·세탁가전 스톤월 위에서 순위별 네온 글로우 테두리와 스포트라이트 실사가 압도하는 하이테크 비교 보드',
    },
  ],
  edge_cutting: [
    {
      v: 'A',
      badge: '스타일 1 · 화려 왕관 1·2·3위',
      title: '판매 1·2·3위 화려 왕관 자이언트형',
      desc: '기울어진 3D 입체 판매 글자와 압도적 자이언트 숫자 1·2·3 정수리에 황금 왕관과 스피드선이 맞물리는 실물 스티커',
    },
    {
      v: 'B',
      badge: '스타일 2 · 초록·다크 순위형',
      title: '판매 1·2·3위 시그니처 초록·다크 순위형',
      desc: '묵직한 다크그린·블랙 블록 타이포와 자이언트 숫자 위 골드 왕관·방사 강조선이 돋보이는 본사 순정 순위 스티커',
    },
    {
      v: 'C',
      badge: '스타일 3 · 품목+판매1위',
      title: '품목 타이틀 + 판매 1위 스피드 결합형',
      desc: '전기밥솥·공기청정기·로봇청소기 등 상단 화이트 품목명과 하단 왕관 판매 1위가 사선 한 덩어리로 묶인 다이컷',
    },
    {
      v: 'D',
      badge: '스타일 4 · 숨은추천 3단태그',
      title: '숨은 추천 3단 캡슐 & 곡선 리본 태그 (w140)',
      desc: '상단 노란 알약(놓치기 아쉬운) + 중앙 레드 캡슐(숨은 추천 상품) + 하단 곡선 화이트 리본 일체형 태그',
    },
    {
      v: 'E',
      badge: '스타일 5 · BEST+가전일러스트',
      title: 'BEST 왕관 메달 + 품목 가전 일러스트 아치형',
      desc: 'BEST 1 왕관 인장과 냉장고·김치냉장고·세탁기 등 자동 매칭 입체 가전 일러스트, 아치 글자·리본이 결합된 다이컷',
    },
    {
      v: 'F',
      badge: '스타일 6 · 가전쇼케이스+말풍선',
      title: '가전 실사/일러스트 + 말풍선 블록 쇼케이스형',
      desc: '프리미엄 에어컨 감성! 좌측 입체 가전(또는 실사 누끼)과 말풍선, 2단 입체 블록 레터링이 하나로 묶인 스티커',
    },
    {
      v: 'G',
      badge: '스타일 7 · 캐릭터TV+빅레터링',
      title: '캐릭터 스크린 + 2단 팝아트 빅레터링형 (Mini LED)',
      desc: '상단 귀여운 무지개/품목 일러스트와 큼직한 2단 3D 입체 레터링, 반짝이 별이 어우러진 캐릭터 굿즈형 다이컷',
    },
    {
      v: 'H',
      badge: '스타일 8 · 썬더폭발 특가',
      title: '스트리트 썬더 & 폭발 액션 단독특가형',
      desc: '네모 판 없이 굵직한 입체 특가 글자 옆구리에서 노란 번개 날개와 슬래시 테이프가 터져 나오는 액션 다이컷',
    },
    {
      v: 'I',
      badge: '스타일 9 · 골드월계수 보증',
      title: '로얄 크라운 & 골드 월계수 VIP 점장추천형',
      desc: '답답한 배경 원판 없이 입체 글자 좌우를 황금 월계수 잎사귀와 크라운 배지가 우아하게 감싸는 기품 다이컷',
    },
    {
      v: 'J',
      badge: '스타일 10 · 아치웨이브 콜아웃',
      title: '3D 아치 커브 레터링 & 메가폰 콜아웃형',
      desc: '글자 자체가 둥근 아치 곡선을 타고 탱탱하게 부풀어 오르며 좌측 입체 확성기와 스파클이 한 덩어리로 묶인 다이컷',
    },
  ],
  solution_exp: [
    {
      v: 'A',
      badge: '골격 A · 에디토리얼 매거진',
      title: '에디토리얼 갤러리 황금비율 골격',
      desc: '여유로운 화이트 갤러리 여백과 원형 배지 스테이지 (신기술 원리·기능 해부 최적)',
    },
    {
      v: 'B',
      badge: '골격 B · 인포그래픽 배너',
      title: '인포그래픽 풀배너 임팩트 골격',
      desc: '상단 풀컬러 헤더와 빅넘버·보상 혜택 부각 (보상판매·프로모션·제도 안내 최적)',
    },
    {
      v: 'C',
      badge: '골격 C · 건축 테크 도면',
      title: '건축 그리드 & 단면 도해 골격',
      desc: '정교한 더블 키라인과 단면 도해 구획 (일반 vs 신기술·시공 전후 비교 최적)',
    },
    {
      v: 'D',
      badge: '골격 D · 고시인성 사인이지',
      title: '고대비 사인이지 액션 골격',
      desc: '원거리 시인성 극대화 외곽 프레임 (LIVE 체험 유도·층별 동선·핵심 Q&A 최적)',
    },
    {
      v: 'E',
      badge: 'NEW · 자유컷팅 E · 팝아트 폭발',
      title: '팝아트 액션 버스트 & 스티커 콜라주 컷팅형',
      desc: '네모 A4 틀을 깬 폭발 스타버스트·번개 윙 다이컷 외곽선과 기울어진 팝아트 스티커 콜라주 조형',
    },
    {
      v: 'F',
      badge: 'NEW · 자유컷팅 F · 구름 말풍선',
      title: '자이언트 입체 구름 말풍선 콜아웃 컷팅형',
      desc: '가전이 고객에게 직접 말을 거는 풍성한 구름 스칼럽 말풍선 실루엣과 입체 꼬리 포인터 다이컷',
    },
    {
      v: 'G',
      badge: 'NEW · 자유컷팅 G · 로얄 방패크레스트',
      title: '로얄 크라운 실드 & 황금 월계수 컷팅형',
      desc: '상단 크라운 아치와 좌우 황금 월계수 날개가 감싸는 화려하고 기품 있는 백화점 방패 다이컷',
    },
    {
      v: 'H',
      badge: 'NEW · 자유컷팅 H · 브로드웨이 마키',
      title: '브로드웨이 전구 마키 아치 & 쇼타임 티켓 컷팅형',
      desc: '반짝이는 극장 아치 전구 마키 간판과 좌우 티켓 노치·스타 스파클이 터지는 쇼타임 다이컷',
    },
    {
      v: 'I',
      badge: 'NEW · 골격 I · 무박스 빅타이포',
      title: '오픈 빅타이포 · 글자전용 무박스 포스터 보드',
      desc: '답답한 박스 틀 없이 초대형 타이포그래피만으로 용지 전체를 감각적으로 채우는 순수 글자 중심 포스터',
    },
    {
      v: 'J',
      badge: 'NEW · 골격 J · 비주얼 화보형',
      title: '비주얼 히어로 · 실사&AI 이미지 매거진 보드',
      desc: '제품 실사 누끼나 AI 비주얼 아트워크를 화보처럼 크게 띄우고 핵심 포인트만 세련되게 얹는 비주얼 보드',
    },
  ],
  hybrid_combo: [
    {
      v: 'A',
      badge: '듀얼 스플릿',
      title: '에디토리얼 50 : 50 듀얼 스플릿 쇼카드',
      desc: '일반구매 혜택가와 가전구독 월 체감가를 좌우 대칭으로 한눈에 대조·결합하는 대표 보드',
    },
    {
      v: 'B',
      badge: '다크 아틀리에',
      title: '다크 플래그십 라운지 & 골드 듀얼 데크',
      desc: '깊이 있는 다크 스튜디오 무대 위 골드 프레임으로 프리미엄 일반·구독 플랜을 돋보이는 시안',
    },
    {
      v: 'C',
      badge: '스위스 매트릭스',
      title: '아키텍처 2열 비교 · 결합 매트릭스',
      desc: '일반구매 존과 가전구독 존을 정갈한 상단 헤더바와 그리드로 구획해 가독성을 극대화한 보드',
    },
    {
      v: 'D',
      badge: '트윈 바우처',
      title: '절취선 트윈 바우처 영수증 티켓',
      desc: '상단 듀얼 쇼룸 무대와 하단 절취선 티켓 노치 바우처로 실구매 전환율을 높이는 티켓형',
    },
    {
      v: 'E',
      badge: '원거리 빅넘버',
      title: '5m 고시인성 풀컬러 빅넘버 더블 볼트',
      desc: '멀리서도 일반 행사가와 월 구독료 숫자가 즉시 꽂히는 상하 고대비 풀컬러 블록 포스터',
    },
    {
      v: 'F',
      badge: '미니멀 디프티크',
      title: '백화점 갤러리 디프티크(Diptych) 큐레이션',
      desc: '여유로운 화이트 여백과 세련된 언더라인 타이포로 혼수·입주 고객에게 신뢰를 주는 화보형',
    },
  ],
  mixed_set: [
    {
      v: 'A',
      badge: '혼합 파노라마 쇼룸',
      title: '플래그십 한 무대 혼합 세트 파노라마 쇼룸',
      desc: '일반구매 가전과 무상케어 구독 가전을 한 쇼룸 무대에 세우고 패키지 총액을 한눈에 제안',
    },
    {
      v: 'B',
      badge: '빅카피 혼합 매거진',
      title: '대화형 빅카피 에디토리얼 혼합 세트 커버',
      desc: '목돈 가전은 특가로, 케어 가전은 구독으로 묶는 감각적인 매거진 표지형 세트 보드',
    },
    {
      v: 'C',
      badge: '벤토 혼합 룩북',
      title: '건축 벤토 그리드 & 통합 영수증 혼합 룩북',
      desc: '모던 벤토 무대 위 품목별 [일반]/[구독] 태그와 인보이스 티켓형 통합 결제 보드',
    },
    {
      v: 'D',
      badge: '+0원 결합 스포트라이트',
      title: '주력 일반구매 + 무상케어 구독 · 0원 결합 스포트라이트',
      desc: '주력 일반구매 세트 옆에 무상케어 구독 및 +0원 추가 결합 혜택을 강렬하게 부각',
    },
    {
      v: 'E',
      badge: 'VIP 시어터 갈라',
      title: '다크 라운지 골드 아치 VIP 혼수·입주 혼합 갈라',
      desc: '품격 있는 다크 시어터 골드 프레임 무대로 프리미엄 혼수·입주 혼합 패키지를 연출',
    },
    {
      v: 'F',
      badge: '큐레이션 패키지 보드',
      title: '백화점 공간 큐레이션 & 품목별 플랜 체크 보드',
      desc: '통합 쇼룸 무대 아래 일반구매 구성과 구독 결합 구성을 깔끔한 요약 리스트로 정돈',
    },
  ],
};

export function isBuiltinVariant(v: string): v is BuiltinVariantKind {
  return (
    v === 'A' ||
    v === 'B' ||
    v === 'C' ||
    v === 'D' ||
    v === 'E' ||
    v === 'F' ||
    v === 'G' ||
    v === 'H' ||
    v === 'I' ||
    v === 'J'
  );
}

export function getHubMenuForTpl(tpl: StorePopMasterKind): StorePopHubMenuId {
  if (tpl === 'dock_hand') return 'dock_hand';
  if (tpl === 'compare_best3') return 'compare_best3';
  if (tpl === 'edge_cutting') return 'edge_cutting';
  if (tpl === 'solution_exp') return 'solution_exp';
  return 'showcase';
}

export function getActiveVariantForSpec(spec: StorePopSpec): SubVariantKind {
  if (spec.tpl === 'everyday') return spec.everydayVariant || 'A';
  if (spec.tpl === 'limited') return spec.limitedVariant || 'A';
  if (spec.tpl === 'package') return spec.packageVariant || 'A';
  if (spec.tpl === 'hybrid_combo') return spec.hybridVariant || 'A';
  if (spec.tpl === 'mixed_set') return spec.mixedSetVariant || 'A';
  if (spec.tpl === 'display') return spec.displayVariant || 'A';
  if (spec.tpl === 'dock_hand') return spec.dockHandVariant || 'A';
  if (spec.tpl === 'compare_best3') return spec.compareVariant || 'A';
  if (spec.tpl === 'edge_cutting') return spec.cuttingVariant || 'A';
  if (spec.tpl === 'solution_exp') return spec.solutionVariant || 'A';
  return 'A';
}

/** 숫자 자릿수(예: 14.9, 1,280, 1,289.9 등)에 맞춰 초대형 가격 폰트를 줄바꿈·넘침 없이 최대 스케일로 유지 */
export function calcHeroPriceFontPx(
  displayStr: string | null | undefined,
  basePx: number,
  minPx = 44
): number {
  const len = String(displayStr || '').trim().length;
  if (len <= 3) return basePx;
  if (len === 4) return Math.max(minPx, Math.round(basePx * 0.93));
  if (len === 5) return Math.max(minPx, Math.round(basePx * 0.83));
  if (len === 6) return Math.max(minPx, Math.round(basePx * 0.73));
  if (len === 7) return Math.max(minPx, Math.round(basePx * 0.62));
  return Math.max(minPx, Math.round(basePx * 0.54));
}

/** 대화형 타이틀("이 모든 걸 다 해도 요 금액" 등 16~28자)도 작아지지 않고 큼직하게 꽂히도록 스케일링 */
export function calcHeadlineFontPx(
  text: string | null | undefined,
  basePx: number,
  minPx = 32
): number {
  const len = String(text || '').trim().length;
  if (len <= 17) return basePx;
  if (len <= 22) return Math.max(minPx, Math.round(basePx * 0.9));
  if (len <= 28) return Math.max(minPx, Math.round(basePx * 0.8));
  return Math.max(minPx, Math.round(basePx * 0.7));
}

export interface MonthlyThemeToken {
  m: number;
  ko: string;
  shortSeason: string;
  en: string;
  sealSub: string;
  bg: string;
  surfaceTint: string;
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
    m: 1,
    ko: '1월 로얄 크림슨',
    shortSeason: '신년 · 설맞이',
    en: '01 · NEW YEAR ROYAL',
    sealSub: 'NEW YEAR EDITION',
    bg: '#FAF8F5',
    surfaceTint: '#F2ECE1',
    primary: '#181C24',
    accent: '#D91629',
    gold: '#C6922C',
    aura: 'rgba(198,146,44,0.22)',
    dark: false,
    kicker: '새해 첫 특별혜택',
    period: '',
    lead: '새해의 시작을 여는 프리미엄 가전 큐레이션',
    headline: '신년 · 설맞이 베스트 가전 특별전',
  },
  {
    m: 2,
    ko: '2월 사파이어 코발트',
    shortSeason: '졸업 · 신학기',
    en: '02 · SAPPHIRE START',
    sealSub: 'ACADEMY EDITION',
    bg: '#F5F8FC',
    surfaceTint: '#E6EFFB',
    primary: '#0F213E',
    accent: '#2563EB',
    gold: '#0EA5E9',
    aura: 'rgba(37,99,235,0.18)',
    dark: false,
    kicker: '신학기 · 새출발 특별혜택',
    period: '',
    lead: '새로운 출발을 응원하는 스마트 리빙 & IT 제안',
    headline: '신학기 · 새출발 인기 가전 추천전',
  },
  {
    m: 3,
    ko: '3월 웨딩 코랄로즈',
    shortSeason: '봄 웨딩 · 입주',
    en: '03 · BLOSSOM ATELIER',
    sealSub: 'WEDDING & LIVING',
    bg: '#FFF8F8',
    surfaceTint: '#FCEBED',
    primary: '#1E222B',
    accent: '#E11D48',
    gold: '#EC4899',
    aura: 'rgba(225,29,72,0.16)',
    dark: false,
    kicker: '봄 웨딩 · 입주 추천',
    period: '',
    lead: '설레는 첫 공간을 채우는 오브제 · 비스포크 라인업',
    headline: '봄 웨딩 · 이사 주력 가전 특별전',
  },
  {
    m: 4,
    ko: '4월 보타니컬 에메랄드',
    shortSeason: '클린 · 에어케어',
    en: '04 · BOTANICAL FRESH',
    sealSub: 'CLEAN AIR CARE',
    bg: '#F4FAF7',
    surfaceTint: '#E2F3EB',
    primary: '#0E2D23',
    accent: '#059669',
    gold: '#14B8A6',
    aura: 'rgba(5,150,105,0.18)',
    dark: false,
    kicker: '클린 홈 케어 추천',
    period: '',
    lead: '미세먼지 걱정 없는 쾌적한 사계절 실내 공기 설계',
    headline: '클린 · 에어 · 의류케어 추천 대전',
  },
  {
    m: 5,
    ko: '5월 카네이션 루비골드',
    shortSeason: '가정의 달 기프트',
    en: '05 · FAMILY RUBY GIFT',
    sealSub: 'FAMILY GRATITUDE',
    bg: '#FDF9F5',
    surfaceTint: '#F6EDE4',
    primary: '#1C2230',
    accent: '#DC2626',
    gold: '#D97706',
    aura: 'rgba(220,38,38,0.16)',
    dark: false,
    kicker: '가정의 달 스페셜',
    period: '',
    lead: '소중한 가족에게 전하는 가장 실속 있고 품격 있는 선물',
    headline: '가정의 달 감사 선물 · 건강가전 대전',
  },
  {
    m: 6,
    ko: '6월 아틱 세룰리안',
    shortSeason: '냉방 얼리버드',
    en: '06 · ARCTIC COOLING',
    sealSub: 'COOLING PRE-ORDER',
    bg: '#F2FAFD',
    surfaceTint: '#DFF1FA',
    primary: '#0B2942',
    accent: '#0284C7',
    gold: '#06B6D4',
    aura: 'rgba(2,132,199,0.19)',
    dark: false,
    kicker: '냉방가전 집중혜택',
    period: '',
    lead: '본격 무더위 전 빠른 설치와 시원한 혜택으로 미리 준비하세요',
    headline: '여름 대비 에어컨 · 냉방가전 특별전',
  },
  {
    m: 7,
    ko: '7월 마린 일렉트릭블루',
    shortSeason: '쿨 썸머 페스타',
    en: '07 · MARINE SUMMER',
    sealSub: 'SUMMER FESTIVAL',
    bg: '#F3F7FF',
    surfaceTint: '#E1EBFF',
    primary: '#0A1D56',
    accent: '#0055FF',
    gold: '#FF5A36',
    aura: 'rgba(0,85,255,0.18)',
    dark: false,
    kicker: '쿨 썸머 페스타',
    period: '',
    lead: '한여름 무더위를 시원하게 식혀줄 냉방 · 주방 베스트셀러',
    headline: '쿨 썸머 냉방 · 냉장가전 총결산',
  },
  {
    m: 8,
    ko: '8월 시그니처 레드&슬레이트',
    shortSeason: '고효율 1등급',
    en: '08 · SIGNATURE ENERGY',
    sealSub: 'ENERGY GRADE 01',
    bg: '#F7F9FC',
    surfaceTint: '#E8EEF5',
    primary: '#0F172A',
    accent: '#E60012',
    gold: '#10B981',
    aura: 'rgba(230,0,18,0.15)',
    dark: false,
    kicker: '고효율 1등급 추천',
    period: '',
    lead: '전기요금 부담은 낮추고 성능은 높인 에너지 1등급 주력 모델',
    headline: '으뜸 고효율 1등급 가전 특별전',
  },
  {
    m: 9,
    ko: '9월 노블 크림슨&브론즈',
    shortSeason: '추석 · 가을입주',
    en: '09 · AUTUMN PRESTIGE',
    sealSub: 'AUTUMN HARVEST',
    bg: '#FAF7F2',
    surfaceTint: '#F0E8DA',
    primary: '#1E232C',
    accent: '#C8102E',
    gold: '#B47B28',
    aura: 'rgba(180,123,40,0.20)',
    dark: false,
    kicker: '한가위 · 가을입주',
    period: '',
    lead: '풍요로운 명절 효도 선물과 가을 이사 필수 가전을 한자리에',
    headline: '한가위 감사 · 가을 입주 특별 기획전',
  },
  {
    m: 10,
    ko: '10월 트래버틴 & 버밀리온',
    shortSeason: '가을 웨딩 · 키친핏',
    en: '10 · KITCHEN ATELIER',
    sealSub: 'LIVING & KITCHEN',
    bg: '#F8F6F2',
    surfaceTint: '#EDE9DF',
    primary: '#18181B',
    accent: '#EA580C',
    gold: '#A16207',
    aura: 'rgba(234,88,12,0.17)',
    dark: false,
    kicker: '가을 리빙 · 웨딩',
    period: '',
    lead: '가구장처럼 깔끔하게 들어맞는 빌트인 · 키친핏 인테리어 가전',
    headline: '가을 웨딩 · 키친핏 인테리어 특별전',
  },
  {
    m: 11,
    ko: '11월 블랙프라이데이 골드',
    shortSeason: '블랙 메가세일',
    en: '11 · BLACK FRIDAY GOLD',
    sealSub: 'BLACK MEGA SALE',
    bg: '#F6F7F9',
    surfaceTint: '#E6E9F0',
    primary: '#0B0D13',
    accent: '#E11D48',
    gold: '#EAB308',
    aura: 'rgba(234,179,8,0.22)',
    dark: false,
    kicker: '블랙 메가 페스타',
    period: '',
    lead: '일 년 중 가장 강력한 혜택 · 김치냉장고 & 대형가전 총집결',
    headline: '블랙프라이데이 · 김장가전 메가세일',
  },
  {
    m: 12,
    ko: '12월 노블 파인 & 루비',
    shortSeason: '연말 총결산',
    en: '12 · GRAND FINALE',
    sealSub: 'YEAR-END FINALE',
    bg: '#FAF8F5',
    surfaceTint: '#EFECE3',
    primary: '#102A22',
    accent: '#D90429',
    gold: '#C89B3C',
    aura: 'rgba(200,155,60,0.22)',
    dark: false,
    kicker: '연말 총결산 특별혜택',
    period: '',
    lead: '올 한 해 가장 사랑받은 히트 가전 마지막 결산 베스트 혜택',
    headline: '연말 총결산 베스트 가전 그랜드 세일',
  },
];

/**
 * 테마 + 디자인 시안 + 판매 유형(일반/구독) 기준 기본 문구 생성기
 * - 임의 고정 날짜('08.01 — 08.31' 등)나 입력하지 않은 카드/프리드 문구를 절대 강제 주입하지 않음
 */
export function applyThemeVariantMonthPreset(
  prev: StorePopSpec,
  tpl: StorePopMasterKind,
  variant: SubVariantKind,
  month: number
): StorePopSpec {
  const th = MONTHLY_THEMES_12.find((t) => t.m === month) || MONTHLY_THEMES_12[11];
  const bv = isBuiltinVariant(variant) ? variant : 'A';
  const isSubSingle = prev.singleSaleKind === 'sub' || prev.primaryCategory === 'sub_single';

  const next: StorePopSpec = {
    ...prev,
    hubMenu: getHubMenuForTpl(tpl),
    tpl,
    month: th.m,
    everydayVariant: tpl === 'everyday' ? variant : prev.everydayVariant,
    limitedVariant: tpl === 'limited' ? variant : prev.limitedVariant,
    packageVariant: tpl === 'package' ? variant : prev.packageVariant,
    hybridVariant: tpl === 'hybrid_combo' ? variant : prev.hybridVariant,
    mixedSetVariant: tpl === 'mixed_set' ? variant : prev.mixedSetVariant,
    displayVariant: tpl === 'display' ? variant : prev.displayVariant,
    dockHandVariant: tpl === 'dock_hand' ? variant : prev.dockHandVariant,
    compareVariant: tpl === 'compare_best3' ? variant : prev.compareVariant,
    cuttingVariant: tpl === 'edge_cutting' ? variant : prev.cuttingVariant,
    solutionVariant: tpl === 'solution_exp' ? variant : prev.solutionVariant,
  };

  if (tpl === 'everyday') {
    next.single = {
      ...prev.single,
      kicker: isSubSingle
        ? `${prev.salesCalc.subPeriod}개월 무상케어 가전구독`
        : `BEST PICK · 매장 주력 추천`,
      period: prev.single.period,
      lead: isSubSingle
        ? '초기 목돈 부담 없이 무상 A/S 연장과 정기 케어를 한 번에 누리세요'
        : th.lead,
      headline: isSubSingle
        ? bv === 'E' || bv === 'F'
          ? '부담 없는 월 구독으로 프리미엄 가전 완성'
          : `${th.shortSeason} 인기 가전 구독 특별전`
        : bv === 'B'
        ? `매장 강력추천 · ${th.shortSeason} 주력가전`
        : bv === 'C'
        ? `이 스펙에 이 혜택 · 주력 추천특가`
        : bv === 'E'
        ? `${th.shortSeason} 플래그십 에디토리얼 픽`
        : bv === 'F'
        ? `지금 주목할 하이엔드 베스트 가전`
        : `${th.shortSeason} 베스트 추천 가전`,
      priceLabel: isSubSingle ? '월 체감 구독료' : '최대 혜택 행사가',
    };
  } else if (tpl === 'limited') {
    next.single = {
      ...prev.single,
      kicker: isSubSingle
        ? 'VIP SUBSCRIPTION SPECIAL'
        : bv === 'B'
        ? 'VIP SPECIAL VOUCHER'
        : bv === 'E'
        ? 'SPOTLIGHT VIP SPECIAL'
        : bv === 'F'
        ? 'POP-ART SUPER DEAL'
        : 'HOT DEAL · 집중특가',
      stockBadge: isSubSingle ? '구독 특별배정 혜택' : '특별배정 한정수량',
      period: prev.single.period,
      lead: isSubSingle
        ? '제휴카드 · Hi구독플러스 결합으로 매월 부담을 확 낮췄습니다'
        : `${th.shortSeason} 시즌 가장 강력한 체감 행사가로 준비했습니다`,
      headline: isSubSingle
        ? '가전 구독 월 체감가 집중 혜택전'
        : bv === 'B'
        ? `${th.shortSeason} VIP 바우처 특별행사가`
        : bv === 'C'
        ? `망설이면 품절! 매장 단독 집중특가`
        : bv === 'E'
        ? `핀조명 집중! 오늘의 스페셜 배정 특가`
        : bv === 'F'
        ? `초특가 폭발! 매니저 특별할인 찬스`
        : `${th.shortSeason} 선착순 도어버스터 특가`,
      priceLabel: isSubSingle ? '월 체감 구독료' : '선착순 특별 행사가',
    };
  } else if (tpl === 'package') {
    const isSubMode = prev.pkg.saleMode === 'sub' || prev.primaryCategory === 'sub_set';
    const itemCnt = prev.pkg.items.length;
    const cntLabel = itemCnt >= 2 ? `${itemCnt}품목 ` : '다품목 ';
    next.pkg = {
      ...prev.pkg,
      period: prev.pkg.period,
      subKicker: isSubMode
        ? '36·60개월 맞춤 설계 · 무상케어 다품목 구독'
        : `${th.shortSeason} 고객 최다 선택 다품목 구성`,
      title: isSubMode
        ? bv === 'D'
          ? '주력가전 구독 시 추가 결합 특별혜택'
          : `${cntLabel}구독 다 해도 매월 이 금액`
        : bv === 'C'
        ? '이 모든 걸 다 해도 요 금액'
        : `${th.shortSeason} ${cntLabel}스페셜 세트`,
      priceLabel: isSubMode ? '월 통합 체감 구독료' : '세트 최종 혜택 행사가',
    };
  } else if (tpl === 'display') {
    next.display = {
      ...prev.display,
      badgeText: bv === 'C' ? '매장보증 전시정품' : '진열현품 마지막 1대',
      conditionGrade: bv === 'C' ? '전문 매니저 검수보증' : 'S급 컨디션 정품',
      headline:
        bv === 'C'
          ? '매장 보증 전시정품 스페셜 행사가'
          : '진열 정품 단 1대, 파격 인하 특가',
      priceLabel: '전시정품 최종 행사가',
    };
  } else if (tpl === 'dock_hand') {
    next.dockHand = {
      ...prev.dockHand,
      tileKeyword: isSubSingle ? '구독특가' : prev.dockHand.tileKeyword || '단독특가',
      priceLabel: isSubSingle ? '월 체감 구독료' : '최대 혜택 구매 체감가',
      priceTopBadge: isSubSingle
        ? `${prev.salesCalc.subPeriod}개월 무상케어 구독`
        : '일시불 · 카드 · 결합 최대혜택',
    };
  } else if (tpl === 'hybrid_combo') {
    const inferredMode =
      bv === 'C' || bv === 'D'
        ? prev.hybrid?.mode === 'set_plus_set'
          ? 'set_plus_set'
          : prev.hybrid?.mode || 'single_plus_single'
        : bv === 'E' || bv === 'F'
        ? prev.hybrid?.mode || 'set_plus_set'
        : prev.hybrid?.mode || 'single_vs_sub';
    next.hybrid = applyHybridModePresetLabels(
      prev.hybrid || createDefaultHybridComboFields(th.shortSeason),
      inferredMode,
      th.shortSeason
    );
  } else if (tpl === 'mixed_set') {
    const curMs = prev.mixedSet || createDefaultMixedSetFields(th.shortSeason);
    const cnt = curMs.items.length;
    const cntPrefix = cnt >= 2 ? `${cnt}품목 ` : '혼수 · 입주 ';
    next.mixedSet = {
      ...curMs,
      period: curMs.period,
      kicker:
        bv === 'D'
          ? '일반구매 특가 + 무상케어 구독 결합 패키지'
          : bv === 'E'
          ? 'VIP PREMIUM MIXED PACKAGE'
          : `${cntPrefix}스마트 혼합구매 세트`,
      title:
        bv === 'B'
          ? '일반 특가와 무상 구독을 한 세트로 묶었습니다'
          : bv === 'D'
          ? '주력 가전 일시불 특가 + 케어 가전 구독 결합 세트'
          : `${th.shortSeason} ${cntPrefix}일반 + 구독 혼합 세트`,
    };
  }

  return next;
}

/**
 * [스마트 테마·시안·컬러 전환 규칙]
 */
export function applySmartThemeVariantTransition(
  prev: StorePopSpec,
  nextTpl: StorePopMasterKind,
  nextVariant: SubVariantKind,
  nextMonth: number
): StorePopSpec {
  const th = MONTHLY_THEMES_12.find((t) => t.m === nextMonth) || MONTHLY_THEMES_12[11];

  if (prev.tpl === nextTpl) {
    const nextSolution = prev.solution;
    const nextPkg =
      nextTpl === 'package' && nextVariant === 'D'
        ? { ...prev.pkg, zeroAddonEnabled: true }
        : prev.pkg;

    return {
      ...prev,
      hubMenu: getHubMenuForTpl(nextTpl),
      month: th.m,
      pkg: nextPkg,
      solution: nextSolution,
      everydayVariant: nextTpl === 'everyday' ? nextVariant : prev.everydayVariant,
      limitedVariant: nextTpl === 'limited' ? nextVariant : prev.limitedVariant,
      packageVariant: nextTpl === 'package' ? nextVariant : prev.packageVariant,
      hybridVariant: nextTpl === 'hybrid_combo' ? nextVariant : prev.hybridVariant,
      mixedSetVariant: nextTpl === 'mixed_set' ? nextVariant : prev.mixedSetVariant,
      displayVariant: nextTpl === 'display' ? nextVariant : prev.displayVariant,
      dockHandVariant: nextTpl === 'dock_hand' ? nextVariant : prev.dockHandVariant,
      compareVariant: nextTpl === 'compare_best3' ? nextVariant : prev.compareVariant,
      cuttingVariant: nextTpl === 'edge_cutting' ? nextVariant : prev.cuttingVariant,
      solutionVariant: nextTpl === 'solution_exp' ? nextVariant : prev.solutionVariant,
    };
  }

  let carriedModel = '';
  let carriedBrandCat = '';
  let carriedSpecs = '';
  let carriedImg = '';
  let carriedBasePrice = '';
  let carriedFinalPrice = '';

  if (prev.tpl === 'everyday' || prev.tpl === 'limited') {
    carriedModel = prev.single.modelCode;
    carriedBrandCat = prev.single.brandCat;
    carriedSpecs = prev.single.specs;
    carriedImg = prev.single.customImg;
    carriedBasePrice = prev.single.basePrice;
    carriedFinalPrice = prev.single.finalPrice;
  } else if (prev.tpl === 'display') {
    carriedModel = prev.display.modelCode;
    carriedBrandCat = prev.display.brandCat;
    carriedSpecs = prev.display.specs;
    carriedImg = prev.display.customImg;
    carriedBasePrice = prev.display.listPrice;
    carriedFinalPrice = prev.display.displayPrice;
  } else if (prev.tpl === 'dock_hand') {
    carriedModel = prev.dockHand.modelCode;
    carriedBrandCat = prev.dockHand.brandCat;
    carriedSpecs = prev.dockHand.specPills || prev.dockHand.featureOneLine;
    carriedImg = prev.dockHand.customImg;
    carriedBasePrice = prev.dockHand.listPrice;
    carriedFinalPrice = prev.dockHand.salePrice;
  } else if (prev.tpl === 'package' && prev.pkg.items.length > 0) {
    const first = prev.pkg.items[0];
    carriedModel = first.model || '';
    carriedBrandCat = first.cat || '';
    carriedImg = first.customImg || '';
  } else if (prev.tpl === 'hybrid_combo' && prev.hybrid?.items?.length > 0) {
    const first = prev.hybrid.items[0];
    carriedModel = first.model || '';
    carriedBrandCat = first.cat || '';
    carriedSpecs = first.specs || '';
    carriedImg = first.customImg || '';
    carriedBasePrice = prev.hybrid.generalBaseTotalMan || first.basePriceMan || '';
    carriedFinalPrice = prev.hybrid.generalFinalTotalMan || first.finalPriceMan || '';
  } else if (prev.tpl === 'mixed_set' && prev.mixedSet?.items?.length > 0) {
    const first = prev.mixedSet.items[0];
    carriedModel = first.model || '';
    carriedBrandCat = first.cat || '';
    carriedSpecs = first.specs || '';
    carriedImg = first.customImg || '';
    carriedBasePrice = prev.mixedSet.generalBaseTotalMan || first.basePriceMan || '';
    carriedFinalPrice = prev.mixedSet.generalFinalTotalMan || first.finalPriceMan || '';
  }

  const baseTransition = applyThemeVariantMonthPreset(prev, nextTpl, nextVariant, th.m);

  baseTransition.single = {
    ...baseTransition.single,
    modelCode: carriedModel || prev.single.modelCode,
    brandCat: carriedBrandCat || prev.single.brandCat,
    specs: carriedSpecs || prev.single.specs,
    customImg: carriedImg || prev.single.customImg,
    basePrice: carriedBasePrice || prev.single.basePrice,
    finalPrice: carriedFinalPrice || prev.single.finalPrice,
  };

  baseTransition.display = {
    ...baseTransition.display,
    modelCode: carriedModel || prev.display.modelCode,
    brandCat: carriedBrandCat || prev.display.brandCat,
    specs: carriedSpecs || prev.display.specs,
    customImg: carriedImg || prev.display.customImg,
    listPrice: carriedBasePrice || prev.display.listPrice,
    displayPrice: carriedFinalPrice || prev.display.displayPrice,
  };

  baseTransition.dockHand = {
    ...baseTransition.dockHand,
    modelCode: carriedModel || prev.dockHand.modelCode,
    brandCat: carriedBrandCat || prev.dockHand.brandCat,
    customImg: carriedImg || prev.dockHand.customImg,
    listPrice: carriedBasePrice || prev.dockHand.listPrice,
    salePrice: carriedFinalPrice || prev.dockHand.salePrice,
  };

  if (nextTpl === 'hybrid_combo') {
    const curHyb = baseTransition.hybrid || createDefaultHybridComboFields(th.shortSeason);
    const hasExistingHybData = curHyb.items.some((x) => x.model || x.cat || x.customImg);
    if (!hasExistingHybData && (carriedModel || carriedBrandCat || carriedImg)) {
      baseTransition.hybrid = {
        ...curHyb,
        generalBaseTotalMan: carriedBasePrice || curHyb.generalBaseTotalMan,
        generalFinalTotalMan: carriedFinalPrice || curHyb.generalFinalTotalMan,
        items: [
          createDefaultHybridComboItem({
            id: 'hyb_gen_1',
            purchaseType: 'general',
            cat: carriedBrandCat,
            model: carriedModel,
            specs: carriedSpecs,
            customImg: carriedImg,
            basePriceMan: carriedBasePrice,
            finalPriceMan: carriedFinalPrice,
          }),
          createDefaultHybridComboItem({
            id: 'hyb_sub_1',
            purchaseType: 'sub',
            cat: carriedBrandCat,
            model: carriedModel,
            specs: carriedSpecs,
            customImg: carriedImg,
          }),
        ],
      };
    }
  }

  if (nextTpl === 'mixed_set') {
    const curMs = baseTransition.mixedSet || createDefaultMixedSetFields(th.shortSeason);
    const hasExistingMsData = curMs.items.some((x) => x.model || x.cat || x.customImg);
    if (!hasExistingMsData) {
      if (prev.tpl === 'hybrid_combo' && prev.hybrid?.items?.some((x) => x.model || x.cat || x.customImg)) {
        const converted = computeAutoMixedSetStageLayout(
          prev.hybrid.items.slice(0, 6).map((it, idx) =>
            createDefaultMixedSetItem({
              id: `mset_from_hyb_${idx}`,
              purchaseType: it.purchaseType,
              cat: it.cat,
              model: it.model,
              brand: it.brand,
              specs: it.specs,
              customImg: it.customImg,
              basePriceMan: it.basePriceMan,
              finalPriceMan: it.finalPriceMan,
              subPeriod: it.subPeriod,
              monthlyFee: it.finalMonthlyWon || it.baseMonthlyWon || 0,
            })
          )
        );
        baseTransition.mixedSet = {
          ...curMs,
          generalBaseTotalMan: prev.hybrid.generalBaseTotalMan || curMs.generalBaseTotalMan,
          generalFinalTotalMan: prev.hybrid.generalFinalTotalMan || curMs.generalFinalTotalMan,
          subBaseMonthlyWon: prev.hybrid.subBaseMonthlyWon || curMs.subBaseMonthlyWon,
          subFinalMonthlyWon: prev.hybrid.subFinalMonthlyWon || curMs.subFinalMonthlyWon,
          items: converted,
        };
      } else if (prev.tpl === 'package' && prev.pkg.items.some((x) => x.model || x.cat || x.customImg)) {
        const converted = computeAutoMixedSetStageLayout(
          prev.pkg.items.slice(0, 6).map((it, idx) =>
            createDefaultMixedSetItem({
              id: `mset_from_pkg_${idx}`,
              purchaseType: idx === 0 ? 'general' : 'sub',
              cat: it.cat,
              model: it.model,
              customImg: it.customImg,
              subPeriod: it.subPeriod === 36 ? 36 : 60,
              monthlyFee: it.monthlyFee || 0,
            })
          )
        );
        baseTransition.mixedSet = {
          ...curMs,
          items: converted,
        };
      } else if (carriedModel || carriedBrandCat || carriedImg) {
        baseTransition.mixedSet = recalculateMixedSetTotals({
          mixedSet: {
            ...curMs,
            items: computeAutoMixedSetStageLayout([
              createDefaultMixedSetItem({
                id: 'mset_carry_g1',
                purchaseType: 'general',
                cat: carriedBrandCat,
                model: carriedModel,
                specs: carriedSpecs,
                customImg: carriedImg,
                basePriceMan: carriedBasePrice,
                finalPriceMan: carriedFinalPrice,
              }),
            ]),
          },
        });
      }
    }
  }

  if (nextTpl === 'package') {
    if (prev.pkg.items.length > 0) {
      baseTransition.pkg = {
        ...baseTransition.pkg,
        items: prev.pkg.items,
      };
    } else if (carriedModel || carriedImg) {
      baseTransition.pkg = {
        ...baseTransition.pkg,
        items: [
          {
            id: 'pk_carried_' + Date.now().toString(36),
            cat: carriedBrandCat,
            model: carriedModel,
            customImg: carriedImg,
            cx: 0.5,
            by: 0.9,
            scale: 1,
            baseW: estimateApplianceBaseWidth(`${carriedBrandCat} ${carriedModel}`),
            flip: false,
            z: 1,
          },
        ],
      };
    }
  }

  if (nextTpl === 'compare_best3' && nextVariant === 'A' && prev.fmt === 'A4') {
    baseTransition.fmt = 'A3_LANDSCAPE';
  } else if (nextTpl === 'edge_cutting' && (prev.fmt === 'A4' || prev.fmt === 'A3_LANDSCAPE')) {
    baseTransition.fmt = 'CUTTING_A3_6UP';
  }

  return baseTransition;
}

export const HIDDEN_BUILTIN_VARIANTS_KEY = 'himart_store_pop_hidden_variants_v1';
export const SAVED_DELETED_DESIGN_IDS_KEY = 'himart_store_pop_saved_deleted_designs_v1';

export type HiddenVariantsMap = Record<StorePopMasterKind, BuiltinVariantKind[]>;

export function createEmptyHiddenVariantsMap(): HiddenVariantsMap {
  return {
    everyday: [],
    limited: [],
    package: [],
    hybrid_combo: [],
    mixed_set: [],
    display: [],
    dock_hand: [],
    compare_best3: [],
    edge_cutting: [],
    solution_exp: [],
  };
}

export function loadHiddenBuiltinVariants(): HiddenVariantsMap {
  const empty = createEmptyHiddenVariantsMap();
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(HIDDEN_BUILTIN_VARIANTS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      everyday: Array.isArray(parsed?.everyday) ? parsed.everyday.filter(isBuiltinVariant) : [],
      limited: Array.isArray(parsed?.limited) ? parsed.limited.filter(isBuiltinVariant) : [],
      package: Array.isArray(parsed?.package) ? parsed.package.filter(isBuiltinVariant) : [],
      hybrid_combo: Array.isArray(parsed?.hybrid_combo)
        ? parsed.hybrid_combo.filter(isBuiltinVariant)
        : [],
      mixed_set: Array.isArray(parsed?.mixed_set)
        ? parsed.mixed_set.filter(isBuiltinVariant)
        : [],
      display: Array.isArray(parsed?.display) ? parsed.display.filter(isBuiltinVariant) : [],
      dock_hand: Array.isArray(parsed?.dock_hand) ? parsed.dock_hand.filter(isBuiltinVariant) : [],
      compare_best3: Array.isArray(parsed?.compare_best3)
        ? parsed.compare_best3.filter(isBuiltinVariant)
        : [],
      edge_cutting: Array.isArray(parsed?.edge_cutting)
        ? parsed.edge_cutting.filter(isBuiltinVariant)
        : [],
      solution_exp: Array.isArray(parsed?.solution_exp)
        ? parsed.solution_exp.filter(isBuiltinVariant)
        : [],
    };
  } catch {
    return empty;
  }
}

export function saveHiddenBuiltinVariants(map: HiddenVariantsMap): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(HIDDEN_BUILTIN_VARIANTS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/**
 * 1단계 시안 목록에서 사용자가 개별 삭제 후 [기본으로 저장]한 시안 ID 목록 로드
 * - 저장을 누르지 않고 나갔다 들어오거나 [복원]을 누르면 마지막 저장 상태(또는 초기 전체)로 돌아감
 */
export function loadSavedDeletedDesignIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SAVED_DELETED_DESIGN_IDS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) {
      return Array.from(new Set(arr.filter((x): x is string => typeof x === 'string' && x.length > 0)));
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveDeletedDesignIdsAsDefault(ids: string[]): string[] {
  const unique = Array.from(new Set(ids.filter((x) => typeof x === 'string' && x.length > 0)));
  if (typeof localStorage !== 'undefined') {
    try {
      if (unique.length === 0) {
        localStorage.removeItem(SAVED_DELETED_DESIGN_IDS_KEY);
      } else {
        localStorage.setItem(SAVED_DELETED_DESIGN_IDS_KEY, JSON.stringify(unique));
      }
    } catch {
      // ignore
    }
  }
  return unique;
}

export function areDeletedDesignListsEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  for (const x of a) {
    if (!setB.has(x)) return false;
  }
  return true;
}

export function parseManwonNumber(raw: string | number | null | undefined): number {
  if (raw == null) return NaN;
  const rawStr = String(raw).trim();
  if (!rawStr) return NaN;
  const hasExplicitWonOnly = /원/.test(rawStr) && !/만/.test(rawStr);
  const cleaned = rawStr.replace(/[,원만\s]/g, '');
  const n = parseFloat(cleaned);
  if (!Number.isFinite(n)) return NaN;
  if (hasExplicitWonOnly || (!/만/.test(rawStr) && n >= 10000)) {
    return Math.round((n / 10000) * 10) / 10;
  }
  return n;
}

export function formatManwonDisplay(raw: string | number | null | undefined): string {
  const n = parseManwonNumber(raw);
  if (!Number.isFinite(n)) return String(raw || '');
  return Number.isInteger(n) ? n.toLocaleString('ko-KR') : String(n);
}

export function computeAutoPackageStageLayout(items: PackageStageItem[]): PackageStageItem[] {
  const n = items.length;
  if (n === 0) return [];
  const weights = items.map((it) => Math.max(0.12, it.baseW || 0.22));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const usableSpan = n === 1 ? 0.42 : n === 2 ? 0.68 : n === 3 ? 0.8 : 0.86;
  const startX = (1 - usableSpan) / 2;

  let cursor = startX;
  return items.map((it, idx) => {
    const share = (weights[idx] / totalW) * usableSpan;
    const cx = Number((cursor + share / 2).toFixed(4));
    cursor += share;
    return {
      ...it,
      cx,
      by: 0.9,
      scale: 1,
      z: idx + 1,
    };
  });
}

export function estimateApplianceBaseWidth(catOrModel: string, aspect?: number): number {
  if (aspect && Number.isFinite(aspect) && aspect > 0) {
    return Number(Math.max(0.14, Math.min(0.42, 0.22 * Math.pow(aspect, 0.58))).toFixed(3));
  }
  const s = String(catOrModel || '').toUpperCase();
  if (s.includes('TV') || s.includes('OLED') || s.includes('QNED') || s.includes('QLED')) return 0.36;
  if (s.includes('노트북') || s.includes('그램') || s.includes('인덕션') || s.includes('오븐')) return 0.26;
  if (s.includes('양문') || s.includes('냉장') || s.includes('김치')) return 0.23;
  if (s.includes('워시') || s.includes('콤보') || s.includes('타워') || s.includes('세탁') || s.includes('건조')) return 0.2;
  if (s.includes('에어컨') || s.includes('스타일러') || s.includes('드레서')) return 0.16;
  return 0.22;
}

export function createDefaultStorePopSpec(): StorePopSpec {
  const curMonth = new Date().getMonth() + 1;
  const th = MONTHLY_THEMES_12.find((t) => t.m === curMonth) || MONTHLY_THEMES_12[11];

  const base: StorePopSpec = {
    id: 'spec_init',
    primaryCategory: 'general_single',
    singleSaleKind: 'sale',
    styleLocked: false,
    a5PairMode: 'duplicate',
    sectorStyles: {},
    freeTextBoxes: [],
    hubMenu: 'showcase',
    tpl: 'everyday',
    everydayVariant: 'A',
    limitedVariant: 'B',
    packageVariant: 'A',
    hybridVariant: 'A',
    mixedSetVariant: 'A',
    displayVariant: 'C',
    dockHandVariant: 'A',
    compareVariant: 'A',
    cuttingVariant: 'A',
    solutionVariant: 'A',
    month: th.m,
    fmt: 'A4',
    colorConfig: createDefaultPopColorConfig(),
    typoConfig: createDefaultPopTypoConfig(),
    salesCalc: createDefaultPopSalesCalcHelper(),
    store: {
      branchName: '경기광주점',
      tel: '031-767-1044',
      addr: '경기도 광주시 이배재로 8 (탄벌동) · 전용 무료주차 완비',
      footerPrefix: '상담 문의',
      showFooter: true,
    },
    signature: {
      atelierFrame: true,
      ticketNotch: true,
      editorialSeal: true,
    },
    single: {
      kicker: 'BEST PICK · 매장 주력 추천',
      stockBadge: '선착순 한정수량',
      period: '',
      lead: th.lead,
      headline: `${th.shortSeason} 베스트 추천 가전`,
      brandCat: '',
      modelCode: '',
      specs: '',
      priceLabel: '최대 혜택 행사가',
      basePrice: '',
      finalPrice: '',
      saveOverride: '',
      benefit: '',
      customImg: '',
    },
    display: {
      badgeText: '매장보증 전시정품',
      conditionGrade: '전문 매니저 검수보증',
      trustPills: '정품 무상 A/S 동일 보증, 전문 매니저 작동 검수 완료, 외관 컨디션 점검 완료',
      brandCat: '',
      modelCode: '',
      headline: '매장 보증 전시정품 스페셜 행사가',
      specs: '',
      priceLabel: '전시정품 최종 행사가',
      listPrice: '',
      displayPrice: '',
      showExtraCard: false,
      extraCardPrice: '',
      benefit: '',
      customImg: '',
    },
    pkg: {
      subKicker: `${th.shortSeason} 고객 최다 선택 다품목 구성`,
      period: '',
      title: `${th.shortSeason} 다품목 스페셜 세트`,
      saleMode: 'sale',
      subMonths: '60개월',
      priceLabel: '세트 최종 혜택 행사가',
      baseTotal: '',
      finalTotal: '',
      saveOverride: '',
      showCardBenefit: false,
      cardBenefitTitle: '적용 혜택 요약',
      cardBenefitDesc: '',
      showPreedBenefit: false,
      preedBenefitTitle: 'Hi구독플러스 결합 혜택',
      preedBenefitDesc: '',
      condNote: '',
      freePlaced: false,
      subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
      subCardMonthlyDiscount: 0,
      subCardMinSpendWon: 300000,
      zeroAddonEnabled: false,
      zeroAddonCat: '',
      zeroAddonModel: '',
      zeroAddonOrigFee: '',
      zeroAddonImg: '',
      items: [],
    },
    hybrid: createDefaultHybridComboFields(th.shortSeason),
    mixedSet: createDefaultMixedSetFields(th.shortSeason),
    dockHand: createDefaultDockHandFields(),
    compare: createDefaultCompareBest3Fields(),
    cutting: createDefaultEdgeCuttingFields(),
    solution: createDefaultSolutionExpFields(),
  };

  return base;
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

export function cutoutImageWithAspect(img: HTMLImageElement): CutoutResultMeta {
  const maxDim = 2048;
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
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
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
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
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

export function normalizePackageSubPeriod(
  raw: unknown,
  fallback: PackageSubPeriod = 60
): PackageSubPeriod {
  if (raw === 36 || raw === '36' || raw === '36개월') return 36;
  if (raw === 60 || raw === '60' || raw === '60개월') return 60;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('36')) return 36;
    if (trimmed.startsWith('60')) return 60;
  }
  return fallback === 36 ? 36 : 60;
}

export function normalizePackageHiPlusCounts(
  raw?: Partial<PackageHiPlusCounts> | null
): PackageHiPlusCounts {
  let rem = STORE_POP_MAX_HI_PLUS_ACCOUNTS;
  const hi72 = Math.min(rem, Math.max(0, Math.floor(Number(raw?.hi72) || 0)));
  rem -= hi72;
  const hi90 = Math.min(rem, Math.max(0, Math.floor(Number(raw?.hi90) || 0)));
  rem -= hi90;
  const hi108 = Math.min(rem, Math.max(0, Math.floor(Number(raw?.hi108) || 0)));
  return { hi72, hi90, hi108 };
}

export function adjustPackageHiPlusCount(
  counts: Partial<PackageHiPlusCounts> | undefined,
  key: PackageHiPlusKey,
  delta: number
): PackageHiPlusCounts {
  const safe = normalizePackageHiPlusCounts(counts);
  const otherTotal =
    (key === 'hi72' ? 0 : safe.hi72) +
    (key === 'hi90' ? 0 : safe.hi90) +
    (key === 'hi108' ? 0 : safe.hi108);
  const maxForKey = Math.max(0, STORE_POP_MAX_HI_PLUS_ACCOUNTS - otherTotal);
  const nextVal = Math.max(0, Math.min(maxForKey, safe[key] + Math.trunc(delta)));
  return {
    ...safe,
    [key]: nextVal,
  };
}

export function formatWonToManwonStr(won: number): string {
  const safeWon = Math.max(0, Number(won) || 0);
  const man = Math.round((safeWon / 10000) * 10) / 10;
  return Number.isInteger(man) ? String(man) : man.toFixed(1);
}

export function formatWonToManwonCommaStr(won: number): string {
  const safeWon = Math.max(0, Number(won) || 0);
  const man = Math.round((safeWon / 10000) * 10) / 10;
  if (Number.isInteger(man)) {
    return man.toLocaleString('ko-KR');
  }
  const [intPart, decPart] = man.toFixed(1).split('.');
  return `${Number(intPart).toLocaleString('ko-KR')}.${decPart}`;
}

export interface PackageSubCalculationResult {
  defaultPeriod: PackageSubPeriod;
  representativePeriod: PackageSubPeriod;
  isMixedPeriod: boolean;
  has36: boolean;
  has60: boolean;
  periodBadgeLabel: string;
  counts: PackageHiPlusCounts;
  totalHiPlusAccounts: number;
  hiPlusMonthlySupportWon: number;
  hiPlusMonthlyDepositWon: number;
  hiPlusTotalSupportWon: number;
  hiPlusMaturityRefundWon: number;
  hasItemMonthlyFees: boolean;
  baseMonthlyWon: number;
  rawCardMonthlyDiscountWon: number;
  cardMonthlyDiscountWon: number;
  cardMinSpendWon: number;
  recognizedPreedSpendWon: number;
  additionalCardSpendNeededWon: number;
  isCardSpendSatisfiedByPreed: boolean;
  cardSpendStatusText: string;
  finalMonthlyWon: number;
  phase1BaseWon: number;
  phase1FinalWon: number;
  phase1SurplusWon: number;
  phase2BaseWon: number;
  phase2FinalWon: number;
  phase2SurplusWon: number;
  totalPrincipalWon: number;
  totalNetPrincipalWon: number;
  totalNetSurplusWon: number;
  totalMonthlyBenefitWon: number;
  hiPlusSummaryText: string;
  autoPreedTitle: string;
  autoPreedDesc: string;
  autoCardTitle: string;
  autoCardDesc: string;
}

export function computePackageSubCalculation(
  pkg: PackagePopFields
): PackageSubCalculationResult {
  const defaultPeriod = normalizePackageSubPeriod(pkg.subMonths, 60);
  const itemEntries = (pkg.items || []).map((it) => ({
    subPeriod: normalizePackageSubPeriod(it.subPeriod, defaultPeriod),
    monthlyFee: Math.max(0, Math.round(Number(it.monthlyFee) || 0)),
  }));

  const has36 =
    itemEntries.length > 0
      ? itemEntries.some((x) => x.subPeriod === 36)
      : defaultPeriod === 36;
  const has60 =
    itemEntries.length > 0
      ? itemEntries.some((x) => x.subPeriod === 60)
      : defaultPeriod === 60;
  const isMixedPeriod = has36 && has60;
  const representativePeriod: PackageSubPeriod = has60 ? 60 : 36;
  const periodBadgeLabel = isMixedPeriod
    ? '36·60개월 맞춤'
    : `${representativePeriod}개월`;

  const counts = normalizePackageHiPlusCounts(pkg.subHiPlusCounts);
  const totalHiPlusAccounts = counts.hi72 + counts.hi90 + counts.hi108;

  let rawHiPlusMonthlySupportWon = 0;
  let hiPlusMonthlyDepositWon = 0;
  let rawHiPlusTotalSupportWon = 0;
  let hiPlusMaturityRefundWon = 0;
  const activePlanParts: string[] = [];

  for (const plan of STORE_POP_HI_PLUS_PLANS) {
    const c = counts[plan.id];
    if (c <= 0) continue;
    const unitMonthly =
      representativePeriod === 36
        ? plan.monthlySupport36Won
        : plan.monthlySupport60Won;
    rawHiPlusMonthlySupportWon += c * unitMonthly;
    hiPlusMonthlyDepositWon += c * plan.monthlyDepositWon;
    rawHiPlusTotalSupportWon += c * plan.totalSupportWon;
    hiPlusMaturityRefundWon += c * plan.maturityRefundWon;
    activePlanParts.push(`${plan.name}(${plan.depositMan}만)×${c}구좌`);
  }

  const hiPlusMonthlySupportWon = pkg.showPreedBenefit
    ? rawHiPlusMonthlySupportWon
    : 0;
  const hiPlusTotalSupportWon = pkg.showPreedBenefit
    ? rawHiPlusTotalSupportWon
    : 0;

  const sumItemMonthlyWon = itemEntries.reduce((acc, x) => acc + x.monthlyFee, 0);
  const hasItemMonthlyFees = sumItemMonthlyWon > 0;
  const parsedBaseMan = parseManwonNumber(pkg.baseTotal);
  const manualBaseWon = Number.isFinite(parsedBaseMan)
    ? Math.max(0, Math.round(parsedBaseMan * 10000))
    : 0;

  const baseMonthlyWon = hasItemMonthlyFees ? sumItemMonthlyWon : manualBaseWon;
  const phase1BaseWon = baseMonthlyWon;
  const phase2BaseWon = isMixedPeriod
    ? hasItemMonthlyFees
      ? itemEntries
          .filter((x) => x.subPeriod === 60)
          .reduce((acc, x) => acc + x.monthlyFee, 0)
      : baseMonthlyWon
    : baseMonthlyWon;

  const totalPrincipalWon = hasItemMonthlyFees
    ? itemEntries.reduce((acc, x) => acc + x.monthlyFee * x.subPeriod, 0)
    : baseMonthlyWon * representativePeriod;

  const rawCardMonthlyDiscountWon = pkg.showCardBenefit
    ? Math.max(0, Math.round(Number(pkg.subCardMonthlyDiscount) || 0))
    : 0;
  const cardMonthlyDiscountWon =
    baseMonthlyWon > 0 ? rawCardMonthlyDiscountWon : 0;
  const phase2CardDiscountWon =
    baseMonthlyWon > 0 ? rawCardMonthlyDiscountWon : 0;

  const rawCardMinSpend = Math.round(Number(pkg.subCardMinSpendWon) || 0);
  const resolvedMinSpend = rawCardMinSpend > 0 ? rawCardMinSpend : 300000;
  const cardMinSpendWon =
    pkg.showCardBenefit && rawCardMonthlyDiscountWon > 0 ? resolvedMinSpend : 0;
  const recognizedPreedSpendWon =
    pkg.showPreedBenefit && totalHiPlusAccounts > 0
      ? hiPlusMonthlyDepositWon
      : 0;
  const additionalCardSpendNeededWon =
    cardMinSpendWon > 0
      ? Math.max(0, cardMinSpendWon - recognizedPreedSpendWon)
      : 0;
  const isCardSpendSatisfiedByPreed =
    cardMinSpendWon > 0 && recognizedPreedSpendWon >= cardMinSpendWon;

  const cardSpendStatusText =
    cardMinSpendWon <= 0
      ? ''
      : recognizedPreedSpendWon > 0 && isCardSpendSatisfiedByPreed
      ? `프리드 월 ${formatWonToManwonStr(
          recognizedPreedSpendWon
        )}만원 납입으로 사용실적 충족 (추가 사용 0원)`
      : recognizedPreedSpendWon > 0
      ? `프리드 월 ${formatWonToManwonStr(
          recognizedPreedSpendWon
        )}만원 실적 인정 · 월 ${formatWonToManwonStr(
          additionalCardSpendNeededWon
        )}만원 추가 사용 시 충족`
      : `전월 실적 ${formatWonToManwonStr(cardMinSpendWon)}만원 이상 사용 시 적용`;

  const rawPhase1Net =
    phase1BaseWon - cardMonthlyDiscountWon - hiPlusMonthlySupportWon;
  const phase1FinalWon = Math.max(0, rawPhase1Net);
  const phase1SurplusWon = rawPhase1Net < 0 ? Math.abs(rawPhase1Net) : 0;

  const rawPhase2Net =
    phase2BaseWon - phase2CardDiscountWon - hiPlusMonthlySupportWon;
  const phase2FinalWon = Math.max(0, rawPhase2Net);
  const phase2SurplusWon = rawPhase2Net < 0 ? Math.abs(rawPhase2Net) : 0;

  const rawTotalNetPrincipalWon =
    baseMonthlyWon > 0 || totalPrincipalWon > 0
      ? isMixedPeriod
        ? rawPhase1Net * 36 + rawPhase2Net * 24
        : rawPhase1Net * representativePeriod
      : 0;
  const totalNetPrincipalWon = Math.max(0, rawTotalNetPrincipalWon);
  const totalNetSurplusWon =
    rawTotalNetPrincipalWon < 0 ? Math.abs(rawTotalNetPrincipalWon) : 0;

  const finalMonthlyWon = phase1FinalWon;
  const totalMonthlyBenefitWon = Math.max(0, baseMonthlyWon - finalMonthlyWon);

  const hiPlusSummaryText = activePlanParts.join(' + ');
  const autoPreedTitle =
    totalHiPlusAccounts > 0
      ? `Hi구독플러스 결합 (${totalHiPlusAccounts}구좌 · 만기 100% 환급)`
      : 'Hi구독플러스 결합 혜택';
  const autoPreedDesc =
    totalHiPlusAccounts > 0
      ? `${hiPlusSummaryText} · 120개월 만기 시 ${formatWonToManwonCommaStr(
          hiPlusMaturityRefundWon
        )}만원 100% 전액 환급`
      : '';

  const autoCardTitle = '제휴카드 혜택 · 실적 안내';
  const autoCardDesc =
    rawCardMonthlyDiscountWon > 0
      ? `월 -${formatWonToManwonStr(rawCardMonthlyDiscountWon)}만원 캐시백${
          cardSpendStatusText ? ` · ${cardSpendStatusText}` : ''
        }`
      : '';

  return {
    defaultPeriod,
    representativePeriod,
    isMixedPeriod,
    has36,
    has60,
    periodBadgeLabel,
    counts,
    totalHiPlusAccounts,
    hiPlusMonthlySupportWon,
    hiPlusMonthlyDepositWon,
    hiPlusTotalSupportWon,
    hiPlusMaturityRefundWon,
    hasItemMonthlyFees,
    baseMonthlyWon,
    rawCardMonthlyDiscountWon,
    cardMonthlyDiscountWon,
    cardMinSpendWon,
    recognizedPreedSpendWon,
    additionalCardSpendNeededWon,
    isCardSpendSatisfiedByPreed,
    cardSpendStatusText,
    finalMonthlyWon,
    phase1BaseWon,
    phase1FinalWon,
    phase1SurplusWon,
    phase2BaseWon,
    phase2FinalWon,
    phase2SurplusWon,
    totalPrincipalWon,
    totalNetPrincipalWon,
    totalNetSurplusWon,
    totalMonthlyBenefitWon,
    hiPlusSummaryText,
    autoPreedTitle,
    autoPreedDesc,
    autoCardTitle,
    autoCardDesc,
  };
}

export function syncPackageSubAutoFields(pkg: PackagePopFields): PackagePopFields {
  const defaultPeriod = normalizePackageSubPeriod(pkg.subMonths, 60);
  const normalizedItems = (pkg.items || []).map((it) => ({
    ...it,
    subPeriod: normalizePackageSubPeriod(it.subPeriod, defaultPeriod),
    monthlyFee:
      it.monthlyFee !== undefined && Number.isFinite(Number(it.monthlyFee))
        ? Math.max(0, Math.round(Number(it.monthlyFee)))
        : undefined,
  }));
  const normalizedCounts = normalizePackageHiPlusCounts(pkg.subHiPlusCounts);
  const normalizedCardWon = Math.max(
    0,
    Math.round(Number(pkg.subCardMonthlyDiscount) || 0)
  );
  const rawMinSpend = Math.round(Number(pkg.subCardMinSpendWon) || 0);
  const normalizedMinSpendWon = rawMinSpend > 0 ? rawMinSpend : 300000;

  const nextBase: PackagePopFields = {
    ...pkg,
    subMonths: `${defaultPeriod}개월`,
    subHiPlusCounts: normalizedCounts,
    subCardMonthlyDiscount: normalizedCardWon,
    subCardMinSpendWon: normalizedMinSpendWon,
    items: normalizedItems,
  };

  if (nextBase.saleMode !== 'sub') {
    return nextBase;
  }

  const calc = computePackageSubCalculation(nextBase);
  const updated: PackagePopFields = {
    ...nextBase,
    subMonths: `${calc.representativePeriod}개월`,
    showPreedBenefit: calc.totalHiPlusAccounts > 0 ? nextBase.showPreedBenefit : false,
    preedBenefitTitle:
      calc.totalHiPlusAccounts > 0 ? calc.autoPreedTitle : nextBase.preedBenefitTitle,
    preedBenefitDesc:
      calc.totalHiPlusAccounts > 0 ? calc.autoPreedDesc : '',
  };

  if (calc.hasItemMonthlyFees) {
    updated.baseTotal = formatWonToManwonStr(calc.baseMonthlyWon);
    updated.finalTotal = formatWonToManwonStr(calc.finalMonthlyWon);
  } else if (
    calc.baseMonthlyWon > 0 &&
    (calc.totalHiPlusAccounts > 0 || calc.rawCardMonthlyDiscountWon > 0)
  ) {
    updated.finalTotal = formatWonToManwonStr(calc.finalMonthlyWon);
  }

  if (nextBase.showCardBenefit && calc.rawCardMonthlyDiscountWon > 0) {
    updated.cardBenefitTitle = calc.autoCardTitle;
    updated.cardBenefitDesc = calc.autoCardDesc;
  } else if (calc.rawCardMonthlyDiscountWon === 0) {
    updated.showCardBenefit = false;
    updated.cardBenefitDesc = '';
  }

  return updated;
}

export function resolvePrimaryCategoryForSpec(spec: StorePopSpec): PopPrimaryCategory {
  if (spec.tpl === 'hybrid_combo') return 'hybrid_combo';
  if (spec.tpl === 'mixed_set') return 'mixed_set';
  if (spec.primaryCategory) return spec.primaryCategory;
  if (spec.tpl === 'compare_best3') return 'compare';
  if (spec.tpl === 'edge_cutting') return 'cutting';
  if (spec.tpl === 'solution_exp') return 'explain';
  if (spec.tpl === 'package') {
    return spec.pkg?.saleMode === 'sub' ? 'sub_set' : 'general_set';
  }
  return spec.singleSaleKind === 'sub' ? 'sub_single' : 'general_single';
}

/**
 * 한국 매장 POP 가격 문자열을 원(KRW) 단위 숫자로 유연하게 파싱
 * - '419만원' -> 4_190_000 / '54.9만원' -> 549_000
 * - '3,740,000원' / '64,900원' -> 3_740_000 / 64_900
 * - '374' (단품 만원 축약 입력) -> 3_740_000
 */
export function parseFlexibleKoreanPriceWon(raw?: string | null): number {
  const txt = String(raw || '').trim();
  if (!txt) return 0;

  // '억' + '만' 복합 또는 '만원'/'만' 단위 명시
  const eokMatch = txt.match(/([0-9]+(?:\.[0-9]+)?)\s*억/);
  const manMatch = txt.match(/([0-9,]+(?:\.[0-9]+)?)\s*만(?:원)?/);
  if (eokMatch || manMatch) {
    const eokVal = eokMatch ? parseFloat(eokMatch[1]) * 100_000_000 : 0;
    const manVal = manMatch ? parseFloat(manMatch[1].replace(/,/g, '')) * 10_000 : 0;
    const sum = Math.round(eokVal + manVal);
    return Number.isFinite(sum) && sum > 0 ? sum : 0;
  }

  // '천원' 명시
  const cheonMatch = txt.match(/([0-9,]+(?:\.[0-9]+)?)\s*천원/);
  if (cheonMatch) {
    const v = Math.round(parseFloat(cheonMatch[1].replace(/,/g, '')) * 1_000);
    return Number.isFinite(v) && v > 0 ? v : 0;
  }

  // 숫자만 추출
  const numMatch = txt.replace(/,/g, '').match(/[0-9]+(?:\.[0-9]+)?/);
  if (!numMatch) return 0;
  const n = parseFloat(numMatch[0]);
  if (!Number.isFinite(n) || n <= 0) return 0;

  // '원'이 명시되어 있거나 10,000 이상이면 원(KRW) 단위로 해석, 그 외(예: '374', '54.9')는 만원 축약 단위로 해석
  if (/원/.test(txt) || n >= 10_000) {
    return Math.round(n);
  }
  return Math.round(n * 10_000);
}

/**
 * 취소선 기준가(정가/출고가)가 실제 행사가보다 엄격히 높은 정상 할인 상태인지 검증
 * - 기준가가 비어 있거나, 행사가보다 싸거나 같으면(base <= sale) 절대 취소선 가격을 표시하지 않음!
 */
export function isValidHigherBasePrice(
  baseRaw?: string | null,
  saleRaw?: string | null
): boolean {
  const baseTxt = String(baseRaw || '').trim();
  const saleTxt = String(saleRaw || '').trim();
  if (!baseTxt) return false;
  if (!saleTxt) return false;

  const baseWon = parseFlexibleKoreanPriceWon(baseTxt);
  const saleWon = parseFlexibleKoreanPriceWon(saleTxt);
  if (baseWon <= 0 || saleWon <= 0) return false;
  return baseWon > saleWon;
}

/**
 * AI 제품 스펙/요약 검색 결과에 인터넷 최저가·출고가·판매가 등 가격 문구가 섞여 들어오면 완전 제거
 */
export function stripPriceTokensFromSpecText(raw?: string | null): string {
  const txt = String(raw || '').trim();
  if (!txt) return '';
  // 숫자 천단위 콤마(4,190,000원)가 먼저 지워지도록 전체 문자열에서 가격 표현을 선제 제거한 뒤 구분자(,·|)로 정리 ('/'는 25kg / 20kg 보존)
  const preCleaned = txt
    .replace(
      /(?:인터넷|온라인|다나와|네이버|쿠팡|공식)?\s*(?:최저가|출고가|판매가|정가|할인가|행사가|구독가|구독료|가격|금액|시세)\s*[:：~약]?\s*[0-9,]+(?:\.[0-9]+)?\s*(?:만원|만\s*원|천원|원)?/gi,
      ''
    )
    .replace(/(?:약|최저|월)\s*[0-9,]+(?:\.[0-9]+)?\s*(?:만원|만\s*원|원)/gi, '')
    .replace(/[1-9][0-9]{0,3}(?:,[0-9]{3})+\s*원/g, '')
    .replace(/[1-9][0-9]{1,3}(?:\.[0-9]+)?\s*만\s*원/g, '');

  const parts = preCleaned
    .split(/[,·|\n]+/)
    .map((seg) => seg.trim())
    .filter((seg) => seg.length > 0 && !/^(?:최저가|출고가|판매가|정가|가격)$/i.test(seg));
  return parts.join(', ');
}
