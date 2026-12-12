import {
  CompareBest3PopFields,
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
  PopSectorStylesMap,
  PopTypoConfig,
} from './storePopPaletteAndTypo';
import {
  createDefaultPopSalesCalcHelper,
  PopSalesCalcHelperState,
} from './storePopSalesCalcEngine';

export type StorePopMasterKind =
  | 'everyday'
  | 'limited'
  | 'package'
  | 'display'
  | 'dock_hand'
  | 'compare_best3'
  | 'edge_cutting'
  | 'solution_exp';
export type BuiltinVariantKind = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type SubVariantKind = BuiltinVariantKind | `custom_${string}`;
export type StorePopFormat =
  | 'A4'
  | 'A4_LANDSCAPE'
  | 'A5_2UP'
  | 'ESL_DOCK_4UP'
  | 'A3'
  | 'A3_LANDSCAPE'
  | 'A3_SPLIT_A4_2UP'
  | 'CUTTING_A4_4UP'
  | 'CUTTING_A4_6UP'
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

export interface CustomPopTemplateDef {
  id: `custom_${string}`;
  tpl: StorePopMasterKind;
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
    id: 'CUTTING_A4_4UP',
    title: '커팅 POP · A4 4분할 (큼직한 중대형 4개)',
    shortLabel: '커팅 A4 4분할',
    dimLabel: 'A4 1장 · 2×2 대형 4개',
    sub: '일반 A4 프린터로 뽑는 큼직한 주력 가전 커팅',
    detail: 'A4 한 장에 큼직한 팝아트 다이컷 커팅 POP 4개를 오릴 점선과 함께 출력합니다.',
  },
  {
    id: 'CUTTING_A4_6UP',
    title: '커팅 POP · A4 6분할 (소형·다품목 알뜰 6개)',
    shortLabel: '커팅 A4 6분할',
    dimLabel: 'A4 1장 · 2×3 실속 6개',
    sub: '밥솥·주방·생활소형 코너에 딱 맞는 A4 6분할',
    detail: 'A4 한 장에 소형·주방가전 모서리용 팝아트 다이컷 커팅 POP 6개를 알차게 모아 출력합니다.',
  },
  {
    id: 'CUTTING_A3_4UP',
    title: '커팅 POP · A3 4분할 (특대형 대형가전 4개)',
    shortLabel: '커팅 A3 4분할',
    dimLabel: 'A3 1장 · 2×2 특대형 4개',
    sub: '85인치 TV · 4도어 냉장고 · 워시타워 원거리 강조용',
    detail: 'A3 한 장에 멀리서도 한눈에 튀는 특대형 팝아트 커팅 POP 4개를 큼직하게 출력합니다.',
  },
  {
    id: 'CUTTING_A3_6UP',
    title: '커팅 POP · A3 6분할 (본사 ISP 130mm 표준 6개)',
    shortLabel: '커팅 A3 6분할',
    dimLabel: 'A3 1장 · 130×130mm 6개',
    sub: '본사 ISP 17p 공식 표준 규격 · 오릴선+1/3 부착가이드',
    detail: '본사 가이드 표준인 A3 6분할(130×130mm급) 팝아트 다이컷 커팅 POP 6개를 한 장에 출력합니다.',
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
    desc: '매장 주력·신모델 키아트 쇼카드',
  },
  {
    id: 'limited',
    hubMenu: 'showcase',
    tag: '대표메뉴 1 · 집중 특가',
    title: '한정특가 · 바우처형',
    shortTitle: '한정특가',
    desc: '선착순 특가·타공 VIP 바우처 티켓',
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
    desc: '다품목 쇼룸 · 혼합구독 · 소형 0원 스포트라이트',
  },
  {
    id: 'dock_hand',
    hubMenu: 'dock_hand',
    tag: '대표메뉴 2 · 가격표·손글씨',
    title: '가격표 도크 & 손글씨 특가',
    shortTitle: '도크·손글씨',
    desc: 'ESL 옆 올인원 도크 · 입체 타일 마카/수기 특가',
  },
  {
    id: 'compare_best3',
    hubMenu: 'compare_best3',
    tag: '대표메뉴 3 · 스펙 비교',
    title: 'BEST 3 · VS 비교 보드',
    shortTitle: 'BEST3 비교',
    desc: 'A3 가로/세로 3열 비교표 · 1:1 VS 맞대결',
  },
  {
    id: 'edge_cutting',
    hubMenu: 'edge_cutting',
    tag: '대표메뉴 4 · 입체 컷팅',
    title: '엣지 컷팅 멀티시트',
    shortTitle: '엣지 컷팅',
    desc: '메탈릭 1~3위 · 실드 · 말풍선 · 치수 배지 시트',
  },
  {
    id: 'solution_exp',
    hubMenu: 'solution_exp',
    tag: '대표메뉴 5 · 설치·체험·동선',
    title: '설치솔루션 · 체험 · 동선',
    shortTitle: '설치·체험',
    desc: '슬림수전·무타공 도해 · LIVE 체험 · 층별 동선',
  },
];

export const THEME_VARIANT_OPTIONS: Record<StorePopMasterKind, VariantDesignMeta[]> = {
  everyday: [
    {
      v: 'A',
      badge: '시안 1-A · 무박스 키아트',
      title: '스위스 갤러리 무박스 포스터',
      desc: '군더더기 사각 박스를 걷어내고 초대형 타이틀·실사 누끼·146px 오픈 행사가로 압도하는 갤러리 포스터',
    },
    {
      v: 'D',
      badge: '시안 1-B · 곡선 아치 무대',
      title: '투톤 아틀리에 아치 쇼윈도',
      desc: '상단 컬러 벽면 위로 부드러운 아치형 무대가 올라오고 절취선 티켓에 혜택가를 담은 쇼윈도형',
    },
    {
      v: 'B',
      badge: '딥 컬러벽면 · 오버랩 데크',
      title: '투톤 컬러블록 쇼카드',
      desc: '진한 컬러 상단 벽면에 큼직한 화이트 타이틀을 얹고 하단 화이트 데크에 행사가를 극대화한 쇼카드',
    },
    {
      v: 'C',
      badge: '중앙 대칭 타이틀 · 다크골드 독',
      title: '센터 포커스 시그니처 배너',
      desc: '정중앙 초대형 타이틀과 하단 다크·골드 프라이스 독으로 행사가를 각인하는 배너형',
    },
  ],
  limited: [
    {
      v: 'B',
      badge: '시안 1-C · 절취선 VIP 티켓',
      title: '타공 프라이빗 VIP 바우처',
      desc: '좌측 수직 블랙·골드 스파인과 바코드 타공 바우처에 특별 배정 행사가를 새긴 VIP 티켓형',
    },
    {
      v: 'A',
      badge: '긴급 헤더 · 네온골드 볼트',
      title: '메가 도어버스터 볼트',
      desc: '상단 한정수량 긴급 바와 하단 풀블리드 다크·네온골드 가격 볼트로 8m 밖 시선을 사로잡는 특가형',
    },
    {
      v: 'C',
      badge: '사선 컬러슬래시 · 150px 가격',
      title: '자이언트 사선 슬래시',
      desc: '역동적인 대각선 컬러 슬래시와 원형 혜택 스탬프, 초대형 행사가로 주목도를 높인 슬래시형',
    },
    {
      v: 'D',
      badge: '풀컬러 그라데이션 · 화이트 무대',
      title: '하이볼티지 풀컬러 페스타',
      desc: '비비드 컬러 배경 위 순백색 쇼케이스 카드와 네온 행사가 바로 대비를 극대화한 페스타형',
    },
  ],
  display: [
    {
      v: 'C',
      badge: '시안 1-D · 골드 이중 보증프레임',
      title: '진열정품 골드 보증서 프레임',
      desc: '이중 골드 보증 프레임과 딥 네이비·골드 명판으로 전시 정품의 신뢰감과 가격 메리트를 동시에 살린 보증서형',
    },
    {
      v: 'D',
      badge: '계단식 3단 인하 쇼카드',
      title: '프라이스 드롭 스텝 쇼카드',
      desc: '출고가 → 즉시인하 → 최종 진열특가 3단 계단식 보드로 할인 폭을 직관적으로 보여주는 매대형',
    },
    {
      v: 'A',
      badge: '해저드 스트라이프 · 다크볼트',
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
      badge: '시안 2-A · 파노라마 쇼룸',
      title: '플래그십 파노라마 쇼룸',
      desc: '실제 가전 폭 비율대로 정렬된 다품목 쇼룸 무대와 하단 딥 프라이머리·골드 합산 체감가 볼트',
    },
    {
      v: 'C',
      badge: '시안 2-B · 대화형 빅카피 매거진',
      title: '노박스 빅카피 매거진',
      desc: '"세탁기+건조기 다 해도 요 금액"처럼 한 줄 대화형 빅카피와 최종 금액 숫자가 시원하게 터지는 잡지 표지형',
    },
    {
      v: 'B',
      badge: '시안 2-C · 다품목 혼합구독 특화',
      title: '컬러월 & 구간별 구독 패키지',
      desc: '36·60개월 혼합 다품목 구독의 구간별 월 체감가와 Hi구독플러스 만기 100% 환급 혜택을 명쾌히 정리한 쇼룸형',
    },
    {
      v: 'D',
      badge: '시안 2-D · 본품 + 소형 체감 0원',
      title: '본품 + 소형가전 0원 스포트라이트',
      desc: '주력 가전 옆 원형 스포트라이트 무대에 "+ 결합 시 월 체감 0원" 소형 품목을 부각하는 고전환 티켓형',
    },
  ],
  dock_hand: [
    {
      v: 'A',
      badge: '시안 3-A · 조각 종이 5장 → 1장 통합',
      title: 'ESL 전자가격표 밀착 올인원 도크',
      desc: '가격표 옆에 딱 붙어 ① 핵심 장점 1줄 + ② 일반가·구독 월체감가 비교 + ③ 가전수리 올케어 5만원 바를 한 장에 통합',
    },
    {
      v: 'B',
      badge: '시안 3-B · 본사 ISP 타일형 진화',
      title: '입체 낱글자 타일 손글씨 특가',
      desc: '입력한 키워드가 [단][독][특][가] 입체 정사각 타일로 자동 쪼개지며, 리얼 유성매직 인쇄와 수기용 빈칸을 1초 전환',
    },
    {
      v: 'C',
      badge: '시안 3-C · 본사 ISP 빛살형 진화',
      title: '톤온톤 선버스트 두 줄 단독특가',
      desc: '세련된 마이크로 방사형 선버스트 헤더 위에 2줄 임팩트 타이틀과 대형 마카/수기 특가 보드를 배치한 고주목 대지',
    },
  ],
  compare_best3: [
    {
      v: 'A',
      badge: '비교 스타일 1 · TOP 3 골든 포디움',
      title: '인기 BEST 3 포디움 & 추천타깃 매트릭스',
      desc: '1·2·3위 크라운 메달 + 대형 제품 실사 + "이런 분께 딱!" 타깃 태그 + 우위 스펙 자동 하이라이트 표',
    },
    {
      v: 'B',
      badge: '비교 스타일 2 · 1:1 양대 라이벌 승부',
      title: '1 : 1 라이벌 VS 스펙 맞대결 아레나',
      desc: '삼성 vs LG 등 매장 최다 고민 2개 모델을 좌우 대칭 히어로 무대에 올리고 중앙 VS 항목으로 정면 비교',
    },
    {
      v: 'C',
      badge: '비교 스타일 3 · 등급별 업셀링 가이드',
      title: '실속 · 주력 BEST · 최고급 3단계 라인업',
      desc: '예산·기능별 [실속 입문 → 매장 최다판매 주력(중앙 스포트라이트) → 최고급 플래그십] 3단 카드 비교표',
    },
    {
      v: 'D',
      badge: '비교 스타일 4 · 백화점 에디토리얼 표',
      title: '백화점 바잉 가이드 체크리스트 매트릭스',
      desc: '3~4개 모델의 핵심 스펙·우위 배지·가격·매니저 한줄 총평이 매거진 표처럼 정돈된 고밀도 비교 보드',
    },
  ],
  edge_cutting: [
    {
      v: 'A',
      badge: '커팅 스타일 1 · 크라운 3D 팝아트 순위',
      title: '크라운 3D 입체 타이포 순위형 (BEST 1·2·3)',
      desc: '기울어진 3D 입체 글씨 위에 메탈 왕관과 별 리본이 얹히고 글자 모양을 따라 화이트 칼선이 살아 움직이는 순위 엠블럼',
    },
    {
      v: 'B',
      badge: '커팅 스타일 2 · 선버스트 폭발 팝아트',
      title: '팝아트 액션 선버스트 특가형 (단독특가!)',
      desc: '방사형 폭발 광선·번개·하프톤 도트가 글자 길이에 맞춰 터져 나오는 시선 강탈 팝아트 다이컷 스티커',
    },
    {
      v: 'C',
      badge: '커팅 스타일 3 · 로얄 골드 월계수 기품',
      title: '로얄 월계수 & 리본 보증형 (점장추천)',
      desc: '화려하면서도 기품 있는 백화점 월계수 크레스트와 입체 타이포 윤곽선이 어우러진 VIP 추천 엠블럼',
    },
    {
      v: 'D',
      badge: '커팅 스타일 4 · 샤우팅 입체 말풍선',
      title: '샤우팅 콜아웃 말풍선형 (핵심 장점 어필)',
      desc: '"말만하면 온도조절!", "전기세 걱정 끝!"처럼 제품이 직접 말을 거는 역동적 입체 포인터 타이포 스티커',
    },
    {
      v: 'E',
      badge: '커팅 스타일 5 · 하이테크 스펙 빅넘버',
      title: '네온 아케이드 스펙 빅넘버형 (Mini LED / 1등급)',
      desc: '별빛 스파클과 굵은 다중 아웃라인 타이포로 핵심 기술명·용량·등급을 강렬하게 각인하는 테크 스티커',
    },
    {
      v: 'F',
      badge: '커팅 스타일 6 · 실사 제품 + 타이포 일체형',
      title: '제품 미니 누끼 + 입체 타이포 결합형',
      desc: 'AI 제품 투명 누끼가 입체 타이포 위로 올라오고 제품+글자 전체 실루엣을 하나의 다이컷 칼선이 감싸는 프리미엄 커팅',
    },
  ],
  solution_exp: [
    {
      v: 'A',
      badge: '시안 6-A · BEFORE → AFTER 도해',
      title: '설치 고민 해결 솔루션 보드 (슬림수전·무타공)',
      desc: '좁은 세탁실 슬림수전(9.9만)과 벽 타공 0% 무타공 TV(29.9만)의 시공 전·후 구조 도해와 확정 시공가를 명쾌히 안내',
    },
    {
      v: 'B',
      badge: '시안 6-B · 액정 가림 없는 스탠드형',
      title: 'LIVE 상시 작동 체험존 액션 카드',
      desc: '상시 전원 ON 인디케이터와 "화면을 직접 돌려보세요 / 말소리를 직접 들어보세요" 행동 유도 카피로 체험→상담을 연결',
    },
    {
      v: 'C',
      badge: '시안 6-C · 입구·계단·모니터 후면 겸용',
      title: '1F·2F 층별 동선 & 모바일 상담존 안내 보드',
      desc: '1F 모토피아·통신비 절약 상담존과 2F 대형가전관 동선을 큼직한 방향 화살표로 안내하며 모니터 뒷면 가림판으로도 활용',
    },
  ],
};

export function isBuiltinVariant(v: string): v is BuiltinVariantKind {
  return v === 'A' || v === 'B' || v === 'C' || v === 'D' || v === 'E' || v === 'F';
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
  return Math.max(minPx, Math.round(basePx * 0.63));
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
    kicker: '1월 새해 첫 혜택',
    period: '01.01 — 01.31',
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
    kicker: '2월 신학기 · 새출발',
    period: '02.01 — 02.28',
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
    kicker: '3월 봄 웨딩 · 입주',
    period: '03.01 — 03.31',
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
    kicker: '4월 클린 홈 케어',
    period: '04.01 — 04.30',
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
    kicker: '5월 가정의 달 스페셜',
    period: '05.01 — 05.31',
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
    kicker: '6월 냉방가전 집중혜택',
    period: '06.01 — 06.30',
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
    kicker: '7월 쿨 썸머 페스타',
    period: '07.01 — 07.31',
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
    kicker: '8월 고효율 1등급 추천',
    period: '08.01 — 08.31',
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
    kicker: '9월 한가위 · 가을입주',
    period: '09.01 — 09.30',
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
    kicker: '10월 가을 리빙 · 웨딩',
    period: '10.01 — 10.31',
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
    kicker: '11월 블랙 메가 페스타',
    period: '11.01 — 11.30',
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
    kicker: '12월 연말 총결산 혜택',
    period: '12.01 — 12.31',
    lead: '올 한 해 가장 사랑받은 히트 가전 마지막 결산 베스트 혜택',
    headline: '연말 총결산 베스트 가전 그랜드 세일',
  },
];

/**
 * 테마 + 디자인 시안 + 월별 컬러 기준 기본 문구 생성기 (미리보기 및 신규 주제 전환용)
 */
/**
 * 테마 + 디자인 시안 + 월별 컬러 기준 기본 문구 생성기 (미리보기 및 신규 주제 전환용)
 */
export function applyThemeVariantMonthPreset(
  prev: StorePopSpec,
  tpl: StorePopMasterKind,
  variant: SubVariantKind,
  month: number
): StorePopSpec {
  const th = MONTHLY_THEMES_12.find((t) => t.m === month) || MONTHLY_THEMES_12[0];
  const bv: 'A' | 'B' | 'C' | 'D' = (variant === 'A' || variant === 'B' || variant === 'C' || variant === 'D') ? variant : 'A';

  const next: StorePopSpec = {
    ...prev,
    hubMenu: getHubMenuForTpl(tpl),
    tpl,
    month: th.m,
    everydayVariant: tpl === 'everyday' ? variant : prev.everydayVariant,
    limitedVariant: tpl === 'limited' ? variant : prev.limitedVariant,
    packageVariant: tpl === 'package' ? variant : prev.packageVariant,
    displayVariant: tpl === 'display' ? variant : prev.displayVariant,
    dockHandVariant: tpl === 'dock_hand' ? variant : prev.dockHandVariant,
    compareVariant: tpl === 'compare_best3' ? variant : prev.compareVariant,
    cuttingVariant: tpl === 'edge_cutting' ? variant : prev.cuttingVariant,
    solutionVariant: tpl === 'solution_exp' ? variant : prev.solutionVariant,
  };

  if (tpl === 'everyday') {
    const headlineByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: `${th.shortSeason} 베스트 추천 가전`,
      B: `매장 강력추천 · ${th.shortSeason} 주력가전`,
      C: `이 스펙에 이 금액 · ${th.m}월 추천특가`,
      D: th.headline,
    };
    const kickerByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: `BEST PICK · ${th.m}월 주력`,
      B: `STORE CHOICE · ${th.kicker}`,
      C: `추천 주력 모델 특별혜택`,
      D: th.kicker,
    };
    next.single = {
      ...prev.single,
      kicker: kickerByVar[bv],
      period: th.period,
      lead: th.lead,
      headline: headlineByVar[bv],
      benefit:
        prev.single.benefit ||
        '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)',
    };
  } else if (tpl === 'limited') {
    const headlineByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: `${th.shortSeason} 선착순 도어버스터 특가`,
      B: `${th.shortSeason} VIP 바우처 특별행사가`,
      C: `망설이면 품절! ${th.m}월 단독 집중특가`,
      D: `오늘만 이 혜택가! ${th.m}월 페스타 특가`,
    };
    const kickerByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: `${th.m}월 긴급 도어버스터`,
      B: 'VIP SPECIAL VOUCHER',
      C: 'HOT DEAL · 집중특가',
      D: 'FESTA SPECIAL · 파격혜택',
    };
    const stockByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: '선착순 5대 한정',
      B: '특별배정 한정수량',
      C: '선착순 긴급물량',
      D: '페스타 단독 한정수량',
    };
    next.single = {
      ...prev.single,
      kicker: kickerByVar[bv],
      stockBadge: stockByVar[bv],
      period: `${th.period} (소진 시 조기마감)`,
      lead: `${th.shortSeason} 시즌 가장 강력한 체감 행사가로 준비했습니다`,
      headline: headlineByVar[bv],
      benefit:
        prev.single.benefit ||
        '한정수량 특별가 · 제휴카드 캐시백 반영 기준 (전월 실적 조건 충족 시)',
    };
  } else if (tpl === 'package') {
    const isSubMode = prev.pkg.saleMode === 'sub';
    const itemCnt = prev.pkg.items.length;
    const cntLabel = itemCnt >= 2 ? `${itemCnt}품목 ` : '다품목 ';
    const titleByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: isSubMode
        ? `${cntLabel}구독 다 해도 매월 이 금액`
        : `${th.shortSeason} ${cntLabel}스페셜 세트`,
      B: isSubMode
        ? `${th.shortSeason} ${cntLabel}통합 구독 패키지`
        : `${th.shortSeason} 공간맞춤 쇼룸 세트`,
      C: `이 모든 걸 다 해도 요 금액`,
      D: prev.pkg.zeroAddonEnabled
        ? `주력가전 구독하면 인기 소형가전 월 체감 0원`
        : `${cntLabel}동시 혜택으로 이 금액에`,
    };
    next.pkg = {
      ...prev.pkg,
      period: th.period,
      subKicker: `${th.shortSeason} 고객 최다 선택 다품목 구성`,
      title: titleByVar[bv],
    };
  } else if (tpl === 'display') {
    const headlineByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: `${th.m}월 진열 현품 메가 클리어런스`,
      B: `진열 정품 단 1대, 파격 인하 특가`,
      C: `매장 보증 전시정품 스페셜 행사가`,
      D: `출고가 대비 확 낮춘 진열 1대 특가`,
    };
    const badgeByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: '진열현품 마지막 1대',
      B: '현품 파격 인하',
      C: '매장보증 전시정품',
      D: '선착순 1대 즉시할인',
    };
    const gradeByVar: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: 'DISPLAY LAST 01',
      B: 'S급 컨디션 정품',
      C: '전문 매니저 검수보증',
      D: '정품 동일 무상보증',
    };
    next.display = {
      ...prev.display,
      badgeText: badgeByVar[bv],
      conditionGrade: gradeByVar[bv],
      headline: headlineByVar[bv],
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
  const th = MONTHLY_THEMES_12.find((t) => t.m === nextMonth) || MONTHLY_THEMES_12[0];

  if (prev.tpl === nextTpl) {
    let nextSolution = prev.solution;
    if (nextTpl === 'solution_exp' && nextVariant !== prev.solutionVariant) {
      const presetHeadlines = new Set(SOLUTION_EXP_PRESETS.map((p) => p.patch.mainHeadline));
      if (!prev.solution.mainHeadline || presetHeadlines.has(prev.solution.mainHeadline)) {
        const defaultMatch = SOLUTION_EXP_PRESETS.find((p) => p.recommendedVariant === nextVariant);
        if (defaultMatch) {
          nextSolution = { ...prev.solution, ...defaultMatch.patch };
        }
      }
    }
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

  if (prev.tpl === 'everyday' || prev.tpl === 'limited') {
    carriedModel = prev.single.modelCode;
    carriedBrandCat = prev.single.brandCat;
    carriedSpecs = prev.single.specs;
    carriedImg = prev.single.customImg;
  } else if (prev.tpl === 'display') {
    carriedModel = prev.display.modelCode;
    carriedBrandCat = prev.display.brandCat;
    carriedSpecs = prev.display.specs;
    carriedImg = prev.display.customImg;
  } else if (prev.tpl === 'dock_hand') {
    carriedModel = prev.dockHand.modelCode;
    carriedBrandCat = prev.dockHand.brandCat;
    carriedSpecs = prev.dockHand.featureOneLine;
    carriedImg = prev.dockHand.customImg;
  } else if (prev.tpl === 'package' && prev.pkg.items.length > 0) {
    const first = prev.pkg.items[0];
    carriedModel = first.model || '';
    carriedBrandCat = first.cat || '';
    carriedImg = first.customImg || '';
  }

  const baseTransition = applyThemeVariantMonthPreset(prev, nextTpl, nextVariant, th.m);

  baseTransition.single = {
    ...baseTransition.single,
    modelCode: carriedModel || prev.single.modelCode,
    brandCat: carriedBrandCat || prev.single.brandCat,
    specs: carriedSpecs || prev.single.specs,
    customImg: carriedImg || prev.single.customImg,
  };

  baseTransition.display = {
    ...baseTransition.display,
    modelCode: carriedModel || prev.display.modelCode,
    brandCat: carriedBrandCat || prev.display.brandCat,
    specs: carriedSpecs || prev.display.specs,
    customImg: carriedImg || prev.display.customImg,
  };

  if (carriedModel || carriedBrandCat) {
    baseTransition.dockHand = {
      ...baseTransition.dockHand,
      modelCode: carriedModel || prev.dockHand.modelCode,
      brandCat: carriedBrandCat || prev.dockHand.brandCat,
      customImg: carriedImg || prev.dockHand.customImg,
    };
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
            cat: carriedBrandCat || '세트 주력 품목',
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

  // 메뉴별 최적 기본 출력 규격 자동 추천 전환
  if (nextTpl === 'compare_best3' && nextVariant === 'A' && prev.fmt === 'A4') {
    baseTransition.fmt = 'A3_LANDSCAPE';
  } else if (nextTpl === 'edge_cutting' && (prev.fmt === 'A4' || prev.fmt === 'A3_LANDSCAPE')) {
    baseTransition.fmt = 'CUTTING_A3_6UP';
  }

  return baseTransition;
}

export const HIDDEN_BUILTIN_VARIANTS_KEY = 'himart_store_pop_hidden_variants_v1';

export type HiddenVariantsMap = Record<StorePopMasterKind, BuiltinVariantKind[]>;

export function createEmptyHiddenVariantsMap(): HiddenVariantsMap {
  return {
    everyday: [],
    limited: [],
    package: [],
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
      showFooter: true,
    },
    signature: {
      atelierFrame: true,
      ticketNotch: true,
      editorialSeal: true,
    },
    single: {
      kicker: `BEST PICK · ${th.m}월 주력`,
      stockBadge: '선착순 한정수량',
      period: th.period,
      lead: th.lead,
      headline: `${th.shortSeason} 베스트 추천 가전`,
      brandCat: '',
      modelCode: '',
      specs: '',
      basePrice: '',
      finalPrice: '',
      saveOverride: '',
      benefit: '',
      customImg: '',
    },
    display: {
      badgeText: '진열현품 마지막 1대',
      conditionGrade: 'DISPLAY LAST 01',
      trustPills: '정품 무상 A/S 동일 보증, 전문 매니저 작동 검수 완료, 외관 컨디션 점검 완료',
      brandCat: '',
      modelCode: '',
      headline: `${th.m}월 진열 현품 메가 클리어런스`,
      specs: '',
      listPrice: '',
      displayPrice: '',
      showExtraCard: false,
      extraCardPrice: '',
      benefit: '매장 진열 현품 한정 특가 · 재고 소진 시 조기 마감',
      customImg: '',
    },
    pkg: {
      subKicker: `${th.shortSeason} 고객 최다 선택 다품목 구성`,
      period: th.period,
      title: `${th.shortSeason} 다품목 스페셜 세트`,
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
      subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
      subCardMonthlyDiscount: 0,
      subCardMinSpendWon: 300000,
      zeroAddonEnabled: false,
      zeroAddonCat: '인기 소형가전 결합 혜택',
      zeroAddonModel: '필립스 면도기 / 플럭스 IH밥솥',
      zeroAddonOrigFee: '월 1.8만원 상당',
      zeroAddonImg: '',
      items: [],
    },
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
  // 85인치 4K UHD TV 및 A3 350+ DPI 대형 인쇄에서도 제품 실사가 깨지지 않도록 2048px 초고해상도 유지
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
      : 'Hi구독플러스(4만·5만·6만) 결합 시 120개월 만기 납입원금 100% 전액 환급 (도합 최대 12구좌)';

  const autoCardTitle = '제휴카드 혜택 · 실적 안내';
  const autoCardDesc =
    rawCardMonthlyDiscountWon > 0
      ? `월 -${formatWonToManwonStr(rawCardMonthlyDiscountWon)}만원 캐시백${
          cardSpendStatusText ? ` · ${cardSpendStatusText}` : ''
        }`
      : '제휴카드 전월 실적 조건 충족 시 매월 캐시백 혜택';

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
    preedBenefitTitle:
      calc.totalHiPlusAccounts > 0 ||
      !nextBase.preedBenefitTitle ||
      nextBase.preedBenefitTitle === '프리드 결합 혜택' ||
      nextBase.preedBenefitTitle.startsWith('Hi구독플러스')
        ? calc.autoPreedTitle
        : nextBase.preedBenefitTitle,
    preedBenefitDesc:
      calc.totalHiPlusAccounts > 0 ||
      !nextBase.preedBenefitDesc ||
      nextBase.preedBenefitDesc.includes('하이프리드') ||
      nextBase.preedBenefitDesc.includes('Hi구독플러스')
        ? calc.autoPreedDesc
        : nextBase.preedBenefitDesc,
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
  }

  return updated;
}


export function resolvePrimaryCategoryForSpec(spec: StorePopSpec): PopPrimaryCategory {
  if (spec.primaryCategory) return spec.primaryCategory;
  if (spec.tpl === 'compare_best3') return 'compare';
  if (spec.tpl === 'edge_cutting') return 'cutting';
  if (spec.tpl === 'solution_exp') return 'explain';
  if (spec.tpl === 'package') {
    return spec.pkg?.saleMode === 'sub' ? 'sub_set' : 'general_set';
  }
  return spec.singleSaleKind === 'sub' ? 'sub_single' : 'general_single';
}
