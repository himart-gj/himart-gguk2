import type { StorePopFormat } from './storePopStudioConfig';
import { isMeaningfulPopValue, PopFontFamilyId, PopInteriorMood } from './storePopPaletteAndTypo';
import type { CuttingApplianceIconKind } from './StorePopCuttingApplianceIcons';
export type { CuttingApplianceIconKind } from './StorePopCuttingApplianceIcons';
import {
  createInitialExplainModularBlocks,
  ExplainBubbleTailDir,
  ExplainFreeformTiltLevel,
  ExplainLandscapeLayoutMode,
  ExplainModularBlock,
  ExplainReferenceMode,
} from './storePopExplainComposer';

export type StorePopHubMenuId =
  | 'showcase'
  | 'dock_hand'
  | 'compare_best3'
  | 'edge_cutting'
  | 'solution_exp';

/**
 * 1단계 최상단 7대 판매·목적 유형 (선택한 유형에 속하는 디자인 시안·입력 스텝·출력 규격만 노출)
 */
export type PopPrimaryCategory =
  | 'general_single'
  | 'sub_single'
  | 'hybrid_combo'
  | 'general_set'
  | 'sub_set'
  | 'mixed_set'
  | 'compare'
  | 'cutting'
  | 'explain';

export interface PopPrimaryCategoryMeta {
  id: PopPrimaryCategory;
  shortLabel: string;
  title: string;
  desc: string;
  hasBenefitCalcStep: boolean;
  allowsTvVideoOutput: boolean;
}

export const POP_PRIMARY_CATEGORIES: readonly PopPrimaryCategoryMeta[] = [
  {
    id: 'general_single',
    shortLabel: '일반 단품',
    title: '일반 단품 판매 (쇼카드 · 가격표 도크 · 손글씨)',
    desc: '단품 행사가·즉시할인·L.POINT·캐시백 혜택 쇼카드 및 전자가격표 옆 도크·손글씨 특가',
    hasBenefitCalcStep: true,
    allowsTvVideoOutput: true,
  },
  {
    id: 'sub_single',
    shortLabel: '구독 단품',
    title: '구독 단품 판매 (36·60개월 월 체감가)',
    desc: '36개월·60개월 가전 구독 월 기본료 + 제휴카드 + Hi구독플러스 결합 월 체감가 전용 POP',
    hasBenefitCalcStep: true,
    allowsTvVideoOutput: true,
  },
  {
    id: 'hybrid_combo',
    shortLabel: '일반vs구독',
    title: '일반구매 vs 가전구독 좌우 양면 비교 (단품 VS · 1:1 대조)',
    desc: '동일 모델 또는 1:1 구성의 일반구매 혜택가와 월 체감 구독료를 좌우 카드로 나란히 비교하는 POP',
    hasBenefitCalcStep: true,
    allowsTvVideoOutput: true,
  },
  {
    id: 'general_set',
    shortLabel: '일반 세트',
    title: '일반 다품목 세트 (혼수 · 입주 · 동시구매)',
    desc: '여러 품목 실사 누끼 무대 배치 + 세트 합산 기준가 대비 즉시할인·포인트·캐시백 패키지 POP',
    hasBenefitCalcStep: true,
    allowsTvVideoOutput: true,
  },
  {
    id: 'sub_set',
    shortLabel: '구독 세트',
    title: '구독 다품목 세트 (36·60개월 맞춤 & +0원 결합)',
    desc: '품목별 36·60개월 구독 조합 + 제휴카드 + Hi구독플러스 + 소형가전 0원 결합 패키지 POP',
    hasBenefitCalcStep: true,
    allowsTvVideoOutput: true,
  },
  {
    id: 'mixed_set',
    shortLabel: '혼합 세트',
    title: '일반구매 + 가전구독 혼합구매 세트 (한 무대 통합 패키지)',
    desc: '일반구매 가전과 36·60개월 구독 가전(+0원 결합)을 한 쇼룸 무대에 함께 세우고 세트로 제안하는 POP',
    hasBenefitCalcStep: true,
    allowsTvVideoOutput: true,
  },
  {
    id: 'compare',
    shortLabel: '비교표',
    title: '인기 모델 · 스펙 비교표 (6대 스타일)',
    desc: 'AI가 품목에 맞는 비교항목과 모델별 스펙·누끼까지 자동 채워주는 6종 비교 매트릭스',
    hasBenefitCalcStep: false,
    allowsTvVideoOutput: true,
  },
  {
    id: 'cutting',
    shortLabel: '커팅',
    title: '팝아트 · 기품 타이포 커팅 POP (10대 다이컷 스타일)',
    desc: '네모 박스 없이 글자 모양을 따라 입체 외곽선과 오릴 칼선이 살아 움직이는 10종 다이컷 스티커',
    hasBenefitCalcStep: false,
    allowsTvVideoOutput: false,
  },
  {
    id: 'explain',
    shortLabel: '설명형',
    title: 'AI 황금비율 블록 조립 · 참고사진 비전 역설계 설명형 POP',
    desc: '원하는 설명 방향이나 본사·매장 사진을 넣으면 AI가 4대 골격과 8종 황금비율 블록을 맞춤 조립',
    hasBenefitCalcStep: false,
    allowsTvVideoOutput: false,
  },
];

export interface StorePopHubMenuMeta {
  id: StorePopHubMenuId;
  num: string;
  badge: string;
  variantCountLabel: string;
  title: string;
  subtitle: string;
  desc: string;
  defaultMood: PopInteriorMood;
  defaultFormat: string;
  highlights: string[];
}

export const STORE_POP_HUB_MENUS: readonly StorePopHubMenuMeta[] = [
  {
    id: 'showcase',
    num: '01',
    badge: '메인 히어로 · 계산기 4모드 직결',
    variantCountLabel: '16종 시안',
    title: '단품 · 세트 메인 쇼카드',
    subtitle: '주력 단품 · 한정특가 · 진열보증 & 다품목 세트 · 혼합구독 · 매거진/브루탈 파격 시안',
    desc: '일반 단품·세트·구독·다품목구독 계산기와 직결되어 매장 주력 가전과 패키지를 백화점 키아트 수준으로 연출합니다.',
    defaultMood: 'stone',
    defaultFormat: 'A4 세로 · A3 · 매장 TV 4K',
    highlights: [
      '스위스 무박스 · 매거진 커버 · 브루탈 스플릿 · 스포트라이트 옥션 · 코믹 붐',
      '파노라마 쇼룸 · 빅카피 매거진 · 벤토 룩북 · 그랜드 시어터 갈라',
    ],
  },
  {
    id: 'dock_hand',
    num: '02',
    badge: '벽면 조각종이 완전 대체 · 파격 손글씨 6종',
    variantCountLabel: '6종 시안',
    title: '가격표 도크 & 손글씨 특가',
    subtitle: 'ESL 올인원 도크 · 자이언트 행택 태그 · 입체 타일 · 빛살 · 네온 칠판 초크 · 팝아트 스플래시',
    desc: '벽면 조각 종이들을 정돈된 도크·행택 카드로 압축하고, 리얼 마카·칠판 네온초크 손글씨 인쇄와 빈칸 수기를 동시 지원합니다.',
    defaultMood: 'impact',
    defaultFormat: '가격표 도크 4분할 · A4 · A3',
    highlights: [
      'ESL 밀착 올인원 도크 & 백화점 쇼퍼백 감성 자이언트 행택 프라이스 태그',
      '입체 낱글자 타일 · 네온 초크아트 칠판 · 팝아트 스플래시 마카 / 빈칸 수기 전환',
    ],
  },
  {
    id: 'compare_best3',
    num: '03',
    badge: '6대 스타일 · AI 스펙표 자동 채움',
    variantCountLabel: '6종 시안',
    title: 'BEST 3 · VS · 게이지 · 아레나 비교 보드',
    subtitle: 'TOP 3 포디움 · 1:1 VS · 3단 라인업 · 백화점 매트릭스 · 퍼포먼스 게이지 · 다크 네온 아레나',
    desc: 'AI가 품목에 맞는 비교항목과 모델별 스펙을 자동 완성하고, 1·2·3위 팝아트 커팅 POP까지 원클릭으로 세트를 맞춥니다.',
    defaultMood: 'objet',
    defaultFormat: 'A3 가로 · A3→A4 2장분할 · A3 세로',
    highlights: [
      '품목 맞춤 비교항목 5줄 + 모델별 스펙·누끼 AI 원클릭 완성',
      '비교표 작성 즉시 1·2·3위 팝아트 커팅 POP 시트 원클릭 세트 생성',
    ],
  },
  {
    id: 'edge_cutting',
    num: '04',
    badge: '네모박스 ZERO · 글자 연동 팝아트 다이컷 10종',
    variantCountLabel: '10종 시안',
    title: '팝아트 · 기품 타이포 커팅 POP',
    subtitle: '크라운 · 선버스트 · 월계수 · 말풍선 · 테크 · 실사결합 · 마키 전구 · 그래피티 · 윙 실링 · 3D 아치웨이브',
    desc: '글자가 바뀌면 입체 외곽선과 화이트 칼선 자체가 글자 모양과 곡선을 따라 움직이는 10종 다이컷 팝아트 엠블럼입니다.',
    defaultMood: 'pop_trend',
    defaultFormat: 'A4 4·6분할 · A3 4·6분할',
    highlights: [
      'A4 4분할/6분할 · A3 4분할/6분할 세분화 및 칸별 개별/동일 복사 전환',
      '글자 윤곽선·곡선 아치 추종 다이컷 칼선 + 하단 1/3 모서리 입체 부착 가이드',
    ],
  },
  {
    id: 'solution_exp',
    num: '05',
    badge: 'AI 무제약 전범위 조립 · 오픈/정형 6종 + 자유컷팅 4종',
    variantCountLabel: '10종 시안',
    title: '설치솔루션 · 체험 · 동선 · Q&A 안내',
    subtitle: '슬림수전·무타공 TV 도해 · LIVE 체험존 카드 · 1F/2F 동선 보드 · 매니저 1분 핵심 Q&A',
    desc: '설치 고민 비포·애프터 도해, 상시 작동 체험 유도, 층별 동선 안내, 고객 최다 질문 3문 3답 카드를 제공합니다.',
    defaultMood: 'objet',
    defaultFormat: 'A4 · A5 2분할 · A3 배너',
    highlights: [
      '슬림수전 9.9만 · 무타공 직공TV 29.9만 BEFORE → AFTER 벡터 도해',
      'LIVE 상시 작동 체험존 카드 · 1F/2F 동선 보드 · 매니저 1분 Q&A 체크카드',
    ],
  },
];

// ==================== 메뉴 2: 가격표 도크 & 손글씨 특가 (6대 스타일) ====================
export type HandWriteRenderMode = 'marker_print' | 'blank_sheet';

export interface DockHandPopFields {
  topTargetKicker: string;
  tileKeyword: string;
  twoLineSubHeadline: string;
  handWriteMode: HandWriteRenderMode;
  brandCat: string;
  modelCode: string;
  featureOneLine: string;
  specPills: string;
  listPrice: string;
  salePrice: string;
  priceTopBadge?: string;
  priceLabel?: string;
  subMonthlyText: string;
  subPeriodNote: string;
  subTopBadge?: string;
  subPriceLabel?: string;
  cardBenefitNote: string;
  handStampBadge?: string;
  handSubNotice?: string;
  showAllCareBar: boolean;
  allCarePrice: string;
  allCareTitle: string;
  allCareDesc: string;
  customImg: string;
}

export function createDefaultDockHandFields(): DockHandPopFields {
  return {
    topTargetKicker: '경기광주점 단독 특별배정',
    tileKeyword: '단독특가',
    twoLineSubHeadline: '매니저 추천 집중 혜택',
    handWriteMode: 'marker_print',
    brandCat: '',
    modelCode: '',
    featureOneLine: '',
    specPills: '',
    listPrice: '',
    salePrice: '',
    priceTopBadge: '일시불 · 카드 · 결합 최대혜택',
    priceLabel: '최대 혜택 구매 체감가',
    subMonthlyText: '',
    subPeriodNote: '',
    subTopBadge: '초기 목돈 부담 ZERO · 무상케어 구독',
    subPriceLabel: '제휴·결합 월 체감 구독료',
    cardBenefitNote: '',
    handStampBadge: '',
    handSubNotice: '',
    showAllCareBar: false,
    allCarePrice: '',
    allCareTitle: '',
    allCareDesc: '',
    customImg: '',
  };
}

// ==================== 메뉴 3: BEST 3 · VS · 라인업 비교 보드 (6대 스타일) ====================
export interface CompareModelColumn {
  id: string;
  rankNum: 1 | 2 | 3 | 4;
  rankBadge: string;
  tierTag?: string;
  brand: string;
  modelName: string;
  modelCode: string;
  customImg: string;
  summaryChips: string;
  specValues: [string, string, string, string, string];
  winnerRows: number[];
  basePriceText?: string;
  salePriceText: string;
  subPeriod?: 36 | 60;
  subMonthlyText: string;
  recommendTarget: string;
  recommendReason: string;
}

export interface CompareBest3PopFields {
  categoryTag: string;
  boardTitle: string;
  boardSubtitle: string;
  /** 스타일 D(체크리스트 매트릭스)에서 3개 또는 4개 모델 비교 선택 (기본 3) */
  modelCount?: 3 | 4;
  specRowLabels: [string, string, string, string, string];
  models: CompareModelColumn[];
  vsHighlightLabel: string;
  bottomNotice: string;
}

export function createDefaultFourthCompareModel(): CompareModelColumn {
  return {
    id: 'cmp_4',
    rankNum: 4,
    rankBadge: '실속 추천',
    tierTag: '합리적 가성비',
    brand: 'SAMSUNG',
    modelName: '비스포크 그랑데 AI 원바디',
    modelCode: 'WF24CB8650BW',
    customImg: '',
    summaryChips: '직렬 원바디 컨트롤, 에너지 1등급',
    specValues: [
      '세탁 24kg / 건조 20kg',
      '하이브리드 히트펌프 제습',
      '대화형 올인원 컨트롤',
      '686 × 1,890 × 860 mm',
      '합리적 예산으로 맞추는 대용량 원바디',
    ],
    winnerRows: [3],
    basePriceText: '',
    salePriceText: '279만원',
    subPeriod: 60,
    subMonthlyText: '구독 월 31,900원',
    recommendTarget: '합리적 예산으로 검증된 상하 직렬 세탁건조기를 찾는 분',
    recommendReason: '뛰어난 가성비와 에너지 소비효율 1등급 절전 설계',
  };
}

export function createDefaultCompareBest3Fields(): CompareBest3PopFields {
  return {
    categoryTag: 'LOTTE HIMART GYEONGGI-GWANGJU · CURATION',
    boardTitle: '올인원 세탁건조기 인기 라인업 한눈에 비교',
    boardSubtitle: '세탁·건조 용량부터 건조 기술, 분리세탁 여부까지 매대에서 바로 비교해 보세요',
    modelCount: 3,
    specRowLabels: [
      '세탁 / 건조 용량',
      '핵심 건조 방식',
      '디스플레이 · 조작',
      '설치 외형 치수',
      '차별화 핵심 강점',
    ],
    models: [
      {
        id: 'cmp_1',
        rankNum: 1,
        rankBadge: '판매 1위',
        tierTag: '매장 최다판매 BEST',
        brand: 'SAMSUNG',
        modelName: '비스포크 AI 콤보',
        modelCode: 'WD25DB8995BZ',
        customImg: '',
        summaryChips: '국내최대 20kg 이불건조, 7형 와이드 터치',
        specValues: [
          '세탁 25kg / 건조 20kg',
          '대용량 부스터 열교환기',
          '7형 풀터치 AI 홈 스크린',
          '686 × 1,110 × 875 mm',
          '세탁 후 세제함 자동개폐 · 69분 쾌속',
        ],
        winnerRows: [0, 2],
        basePriceText: '',
        salePriceText: '374만원',
        subPeriod: 60,
        subMonthlyText: '구독 월 42,900원',
        recommendTarget: '킹사이즈 겨울 이불까지 한 번에 끝내고 싶은 분',
        recommendReason: '20kg 최대 건조용량과 직관적인 대형 스크린 조작',
      },
      {
        id: 'cmp_2',
        rankNum: 2,
        rankBadge: '판매 2위',
        tierTag: '최고급 플래그십',
        brand: 'LG전자',
        modelName: '트롬 오브제 AI 워시콤보',
        modelCode: 'FH25EAE',
        customImg: '',
        summaryChips: '+4kg 미니워시 분리세탁, 딥러닝 AI DD',
        specValues: [
          '세탁 25kg / 건조 21kg',
          '인버터 히트펌프 저온제습',
          '다이얼 + LCD 스마트 패널',
          '700 × 1,355 × 830 mm (미니워시 포함)',
          '하단 +4kg 미니워시 동시 분리세탁',
        ],
        winnerRows: [1, 4],
        basePriceText: '',
        salePriceText: '434만원',
        subPeriod: 60,
        subMonthlyText: '구독 월 51,900원',
        recommendTarget: '아기 옷·속옷·수건을 동시 분리세탁하고 싶은 분',
        recommendReason: '올인원 편의성에 하단 4kg 미니워시 위생 분리 결합',
      },
      {
        id: 'cmp_3',
        rankNum: 3,
        rankBadge: '판매 3위',
        tierTag: '실속 베스트셀러',
        brand: 'LG전자',
        modelName: '트롬 오브제 워시타워',
        modelCode: 'WL22GEHU',
        customImg: '',
        summaryChips: '세탁·건조 동시 가동, 트루스팀 살균',
        specValues: [
          '세탁 25kg / 건조 22kg',
          '듀얼 인버터 히트펌프 + 스팀',
          '중앙 원바디 퀵 컨트롤',
          '700 × 1,890 × 830 mm',
          '세탁과 건조 동시 가동 · 트루스팀 탈취',
        ],
        winnerRows: [0, 4],
        basePriceText: '',
        salePriceText: '341만원',
        subPeriod: 60,
        subMonthlyText: '구독 월 38,900원',
        recommendTarget: '빨래량이 많아 세탁·건조를 동시에 돌려야 하는 다인 가족',
        recommendReason: '대기 시간 없는 상·하단 동시 운전과 스팀 위생 케어',
      },
      createDefaultFourthCompareModel(),
    ],
    vsHighlightLabel: '우리 매장 실제 판매 BEST 추천 비교',
    bottomNotice:
      '※ 진열된 실물 상품 상단의 1·2·3위 엠블럼 태그로 위치를 바로 확인하실 수 있습니다.',
  };
}

export interface CompareCategoryPreset {
  id: string;
  label: string;
  mood: PopInteriorMood;
  fields: CompareBest3PopFields;
}

export const COMPARE_CATEGORY_PRESETS: readonly CompareCategoryPreset[] = [
  {
    id: 'washer_combo_best3',
    label: '올인원 세탁건조기 BEST 3',
    mood: 'objet',
    fields: createDefaultCompareBest3Fields(),
  },
  {
    id: 'tv_flagship_best3',
    label: '프리미엄 대형 TV BEST 3',
    mood: 'stone',
    fields: {
      categoryTag: 'LOTTE HIMART GYEONGGI-GWANGJU · TV GALLERY',
      boardTitle: '프리미엄 대형 TV 패널별 BEST 3 비교',
      boardSubtitle: '거실 채광과 시청 환경에 꼭 맞는 최적의 화질 기술을 한눈에 비교해 보세요',
      modelCount: 3,
      specRowLabels: [
        '디스플레이 패널 기술',
        '낮 시간 빛 반사 제어',
        'AI 화질 · 사운드 엔진',
        '게이밍 · 주사율 지원',
        '핵심 체감 강점',
      ],
      models: [
        {
          id: 'tv_1',
          rankNum: 1,
          rankBadge: '판매 1위',
          tierTag: '최고급 플래그십',
          brand: 'LG전자',
          modelName: '올레드 evo 4K TV',
          modelCode: 'OLED77C5KNA',
          customImg: '',
          summaryChips: '자발광 퍼펙트 블랙, 시력보호 무깜빡임',
          specValues: [
            '4K 자발광 OLED evo 패널',
            '저반사 코팅 · 완벽한 암부 표현',
            '알파9 AI 프로세서 · 버추얼 9.1.2',
            '4K 144Hz · G-SYNC / FreeSync',
            '픽셀 단위 자발광으로 영화관급 명암비',
          ],
          winnerRows: [0, 3],
          salePriceText: '404만원',
          subPeriod: 60,
          subMonthlyText: '구독 월 48,900원',
          recommendTarget: '영화·OTT·콘솔 게임을 최고의 몰입감으로 즐기시는 분',
          recommendReason: '백라이트 번짐 없는 압도적 블랙과 초슬림 밀착 디자인',
        },
        {
          id: 'tv_2',
          rankNum: 2,
          rankBadge: '판매 2위',
          tierTag: '매장 최다판매 BEST',
          brand: 'SAMSUNG',
          modelName: 'Micro RGB · Neo QLED',
          modelCode: 'KQ75RH85AFXKR',
          customImg: '',
          summaryChips: '무반사 매트 패널, 초고휘도 컬러볼륨',
          specValues: [
            'Micro RGB · 퀀텀 Mini LED',
            '글레어프리 무반사 기술 (형광등 비침 0%)',
            '3세대 AI 4K 프로세서 · 무빙사운드',
            '4K 144Hz · AI 오토 게임모드',
            '햇빛 드는 밝은 거실에서도 선명한 고휘도',
          ],
          winnerRows: [1, 2],
          salePriceText: '359만원',
          subPeriod: 60,
          subMonthlyText: '구독 월 41,900원',
          recommendTarget: '남향 밝은 거실에서 낮 시간 TV 시청이 많으신 가족',
          recommendReason: '창문·조명 비침을 잡아주는 무반사 패널과 압도적 밝기',
        },
        {
          id: 'tv_3',
          rankNum: 3,
          rankBadge: '판매 3위',
          tierTag: '실속 대화면 추천',
          brand: 'TCL',
          modelName: 'SQD-Mini LED 초대형 TV',
          modelCode: '85C7L',
          customImg: '',
          summaryChips: '초대형 가성비 끝판왕, B&O 사운드',
          specValues: [
            'SQD-Mini LED · HVA 2.0 패널',
            '광시야각 저반사 코팅',
            'BT.2020 100% 색역 · Bang & Olufsen 음향',
            '4K 144Hz VRR 게이밍 최적화',
            '합리적 예산으로 거실을 채우는 85~98형 대화면',
          ],
          winnerRows: [4],
          salePriceText: '249만원',
          subPeriod: 60,
          subMonthlyText: '',
          recommendTarget: '합리적인 가격에 85인치 이상 초대형 화면을 원하시는 분',
          recommendReason: '동급 인치 대비 뛰어난 가격 경쟁력과 B&O 사운드 탑재',
        },
        createDefaultFourthCompareModel(),
      ],
      vsHighlightLabel: '자발광 OLED 블랙 vs 무반사 Micro RGB 고휘도 맞대결',
      bottomNotice:
        '※ 벽 타공 없는 무타공 TV 시공(일반벽 29.9만) 및 가전수리 올케어(5만원) 동시 신청 가능합니다.',
    },
  },
  {
    id: 'kitchen_disposer_best3',
    label: '음식물처리기 · 주방가전 BEST 3',
    mood: 'objet',
    fields: {
      categoryTag: 'LOTTE HIMART GYEONGGI-GWANGJU · KITCHEN BEST',
      boardTitle: '음식물처리기 인기 BEST 3 정밀 비교',
      boardSubtitle: '처리 용량부터 소음, 탈취 필터 구조까지 우리 집 주방에 맞는 모델을 골라보세요',
      modelCount: 3,
      specRowLabels: [
        '처리 방식 · 감량률',
        '1회 처리 용량',
        '탈취 · 필터 시스템',
        '작동 소음 · 소비전력',
        '핵심 편의 포인트',
      ],
      models: [
        {
          id: 'kit_1',
          rankNum: 1,
          rankBadge: '판매 1위',
          tierTag: '매장 최다판매 BEST',
          brand: 'CUCKOO',
          modelName: '쿠쿠 에코웨일 MEGA',
          modelCode: 'CFD-D301DCNW',
          customImg: '',
          summaryChips: '3L 대용량 건조분쇄, 초고온 살균',
          specValues: [
            '고온 건조 분쇄식 (최대 95% 감량)',
            '3.0L 넉넉한 대용량',
            '복합 활성탄 대용량 탈취 필터',
            '저소음 야간모드 · 고효율 히팅',
            '중간 투입 가능 · 자동 세척 모드 지원',
          ],
          winnerRows: [1, 4],
          salePriceText: '54.9만원',
          subPeriod: 36,
          subMonthlyText: '구독 월 15,900원',
          recommendTarget: '3~4인 가족이라 하루 음식물 배출량이 넉넉한 가정',
          recommendReason: '3L 대용량 건조분쇄와 구독 필터 정기 케어 지원',
        },
        {
          id: 'kit_2',
          rankNum: 2,
          rankBadge: '판매 2위',
          tierTag: '슬림 저소음 인기',
          brand: 'MINIX',
          modelName: '미닉스 더 플렌더 PRO',
          modelCode: 'MNFD-120G',
          customImg: '',
          summaryChips: '한 뼘 슬림 디자인, 자동 보관모드',
          specValues: [
            '고온 건조 분쇄 + 미생물 하이브리드',
            '2.0L 실속 용량',
            '3중 스마트 활성탄 탈취',
            '도서관급 19.8dB 초저소음',
            '가로 19.5cm 슬림핏으로 싱크대 틈새 쏙',
          ],
          winnerRows: [3, 4],
          salePriceText: '46.9만원',
          subPeriod: 36,
          subMonthlyText: '',
          recommendTarget: '조리대 공간이 좁은 신혼부부 · 1~2인 가구',
          recommendReason: '한 뼘 폭의 슬림한 미니멀 디자인과 도서관급 저소음',
        },
        {
          id: 'kit_3',
          rankNum: 3,
          rankBadge: '판매 3위',
          tierTag: '강력 분쇄 실속형',
          brand: 'CUCHEN',
          modelName: '쿠첸 제로핏 3L',
          modelCode: 'CFD-C300W',
          customImg: '',
          summaryChips: '96% 강력 감량, 3중 탈취 케어',
          specValues: [
            '고온 히팅 맷돌 분쇄식 (96% 감량)',
            '3.0L 패밀리 용량',
            '3중 스마트 탈취 + 배기 케어',
            '저진동 브러시리스 모터',
            '직관적인 원터치 작동과 분리 세척 내솥',
          ],
          winnerRows: [0],
          salePriceText: '49.9만원',
          subPeriod: 36,
          subMonthlyText: '',
          recommendTarget: '단단한 음식물까지 부피를 확실히 줄이고 싶은 분',
          recommendReason: '최대 96% 감량률의 강력한 분쇄력과 간편한 내솥 관리',
        },
        createDefaultFourthCompareModel(),
      ],
      vsHighlightLabel: '3L 패밀리 대용량 vs 19.5cm 초슬림 저소음 맞대결',
      bottomNotice: '※ 진열 상품 상단 1·2·3위 태그와 실제 내솥 크기를 직접 열어 확인해 보세요.',
    },
  },
];

// ==================== 메뉴 4: 팝아트 · 기품 타이포 커팅 POP 멀티시트 (10대 스타일 A~J) ====================
export type CuttingPopStyleCode =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | `custom_${string}`;

export type CuttingLayerKey = 'decor' | 'bottomSub' | 'topSub' | 'main';

export type CuttingLayerZAction = 'front' | 'forward' | 'backward' | 'back';

export interface CuttingLayerOffset {
  /** SVG 로컬 X 오프셋 (-180 ~ +180, 기본 0) */
  x: number;
  /** SVG 로컬 Y 오프셋 (-140 ~ +140, 기본 0) */
  y: number;
}

export type CuttingLayerOffsetsMap = Partial<Record<CuttingLayerKey, CuttingLayerOffset>>;

export interface SelectedCuttingLayerTarget {
  /** spec.cutting.badges 배열 내 원본 인덱스 (0-base) */
  badgeIndex: number;
  layer: CuttingLayerKey;
}

/** SVG DOM 전경 렌더링 순서 (index 0 = 맨뒤 배경쪽, index 3 = 맨앞 최상단; 칼선·흰여백은 항상 이 아래 최하단 고정) */
export const DEFAULT_CUTTING_LAYER_ORDER: readonly CuttingLayerKey[] = [
  'decor',
  'bottomSub',
  'topSub',
  'main',
] as const;

export const CUTTING_LAYER_LABELS: Record<CuttingLayerKey, string> = {
  main: '메인글자',
  topSub: '상단 서브글자',
  bottomSub: '하단 서브글자',
  decor: '왕관·가전 아이콘',
};

export interface CuttingBadgeItem {
  id: string;
  rankNum: 0 | 1 | 2 | 3; // 1=골드1위, 2=실버블루2위, 3=브론즈3위, 0=테마컬러 강조
  topKicker: string;
  categoryLabel: string;
  mainTitle: string;
  subCopy: string;
  metricBig: string;
  /** 칸별 개별 스타일 오버라이드 (미지정 시 시트 대표 스타일 적용) */
  styleOverride?: CuttingPopStyleCode;
  /** 실사 제품 누끼 이미지 (스타일 F 등 결합용) */
  customImg?: string;
  modelCode?: string;
  /** 품목별 벡터 가전 일러스트 아이콘 종류 ('auto'이면 문구에서 자동 매칭) */
  applianceIcon?: CuttingApplianceIconKind;
  /** 글자 기울기 각도 (-16 ~ +16도) */
  tiltDeg?: number;
  /** 칸별 개별 크기 배율 퍼센트 (50 ~ 160%, 기본 100 — 하위호환 동기화) */
  scalePct?: number;
  /** 칸별 완전 독립 전체 스케일 (0.50 ~ 1.60, 기본 1.0) */
  badgeScale?: number;
  /** 칸별 독립 메인글자 크기 배율 (0.50 ~ 2.20, 기본 1.0) */
  mainFontScale?: number;
  /** 칸별 독립 상단 서브글자·알약 크기 배율 (0.50 ~ 2.00, 기본 1.0) */
  topSubFontScale?: number;
  /** 칸별 독립 하단 서브글자·리본 크기 배율 (0.50 ~ 2.00, 기본 1.0) */
  bottomSubFontScale?: number;
  /** 칸별 독립 왕관·가전 일러스트 아이콘 크기 배율 (0.50 ~ 2.00, 기본 1.0) */
  decorScale?: number;
  /** 칸별 독립 서체·굵기·색상 오버라이드 (전역 sectorStyles 오염 원천 차단) */
  mainFontId?: PopFontFamilyId;
  mainWeight?: number;
  mainColor?: string;
  topSubFontId?: PopFontFamilyId;
  topSubColor?: string;
  bottomSubFontId?: PopFontFamilyId;
  bottomSubColor?: string;
  /** 칸별 메인·상단서브·하단서브·아이콘 개별 X/Y 위치 오프셋 */
  layerOffsets?: CuttingLayerOffsetsMap;
  /** 칸별 전경 레이어 맨앞/맨뒤 순서 배열 (index 0=맨뒤 -> index 3=맨앞) */
  layerOrder?: CuttingLayerKey[];
}

export type CuttingSheetGridKind = '1up' | '2up' | '4up' | '6up';

export interface EdgeCuttingPopFields {
  sheetGrid: CuttingSheetGridKind;
  /** 'duplicate_first': 1번 칸 내용을 시트 전체 칸에 동일 복제 / 'individual': 칸마다 다른 문구·순위 연속 출력 */
  fillMode?: 'duplicate_first' | 'individual';
  /** 시트 전체 마스터 스케일 (기본 100 — 개별 배지 크기는 각 배지의 badgeScale/scalePct로 독립 작동) */
  badgeScalePct?: number;
  /** 크기·위치·레이어 조작 범위: 'slot'(선택한 1개 배지만 독립 변경, 기본값!) | 'all'(6개 전체 배지 일괄 변경) */
  editScope?: 'slot' | 'all';
  /** 전체 배지 공통 기본 X/Y 위치 오프셋 */
  globalLayerOffsets?: CuttingLayerOffsetsMap;
  /** 전체 배지 공통 기본 레이어 순서 */
  globalLayerOrder?: CuttingLayerKey[];
  /** 인쇄 시 상단 시트 안내바를 숨겨 배지 여백을 최대로 확보할지 여부 */
  hideSheetHeader?: boolean;
  /** 큰 사이즈(1UP/2UP/4UP) 연속 페이지 분할 시 미리보기에서 현재 보고 있는 시트 번호(0-base) */
  previewPageIndex?: number;
  showCutLine: boolean;
  showFoldGuide: boolean;
  /** 최소 1개 ~ 최대 12개 가변 커팅 배지 배열 (기본 6개, 4모델 비교 연동 시 최대 8개 자동 확장) */
  badges: CuttingBadgeItem[];
}

const VALID_CUTTING_LAYER_SET = new Set<CuttingLayerKey>([
  'decor',
  'bottomSub',
  'topSub',
  'main',
]);

export function normalizeCuttingLayerOrder(
  raw?: readonly string[] | null,
  fallback: readonly CuttingLayerKey[] = DEFAULT_CUTTING_LAYER_ORDER
): CuttingLayerKey[] {
  const out: CuttingLayerKey[] = [];
  if (Array.isArray(raw)) {
    for (const k of raw) {
      if (VALID_CUTTING_LAYER_SET.has(k as CuttingLayerKey) && !out.includes(k as CuttingLayerKey)) {
        out.push(k as CuttingLayerKey);
      }
    }
  }
  for (const fb of fallback) {
    if (!out.includes(fb)) out.push(fb);
  }
  for (const def of DEFAULT_CUTTING_LAYER_ORDER) {
    if (!out.includes(def)) out.push(def);
  }
  return out;
}

export function shiftCuttingLayerOrder(
  order: readonly CuttingLayerKey[] | undefined,
  key: CuttingLayerKey,
  action: CuttingLayerZAction
): CuttingLayerKey[] {
  const cur = normalizeCuttingLayerOrder(order);
  const idx = cur.indexOf(key);
  if (idx < 0) return cur;
  if (action === 'front') {
    return [...cur.filter((k) => k !== key), key];
  }
  if (action === 'back') {
    return [key, ...cur.filter((k) => k !== key)];
  }
  if (action === 'forward' && idx < cur.length - 1) {
    const next = [...cur];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    return next;
  }
  if (action === 'backward' && idx > 0) {
    const next = [...cur];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    return next;
  }
  return cur;
}

export interface ResolvedCuttingBadgeMetrics {
  badgeScale: number;
  scalePct: number;
  mainFontScale: number;
  topSubFontScale: number;
  bottomSubFontScale: number;
  decorScale: number;
  offsets: Record<CuttingLayerKey, CuttingLayerOffset>;
  layerOrder: CuttingLayerKey[];
}

export function resolveCuttingBadgeMetrics(
  b?: CuttingBadgeItem | null,
  cutting?: EdgeCuttingPopFields | null
): ResolvedCuttingBadgeMetrics {
  const rawBadgeScale =
    b?.badgeScale != null && Number.isFinite(b.badgeScale)
      ? b.badgeScale
      : b?.scalePct != null && Number.isFinite(b.scalePct)
      ? b.scalePct / 100
      : 1.0;

  const badgeScale = Math.max(0.5, Math.min(1.6, Number(rawBadgeScale.toFixed(3))));
  const scalePct = Math.round(badgeScale * 100);
  const mainFontScale = Math.max(
    0.5,
    Math.min(2.2, Number((b?.mainFontScale ?? 1.0).toFixed(3)))
  );
  const topSubFontScale = Math.max(
    0.5,
    Math.min(2.0, Number((b?.topSubFontScale ?? 1.0).toFixed(3)))
  );
  const bottomSubFontScale = Math.max(
    0.5,
    Math.min(2.0, Number((b?.bottomSubFontScale ?? 1.0).toFixed(3)))
  );
  const decorScale = Math.max(
    0.5,
    Math.min(2.0, Number((b?.decorScale ?? 1.0).toFixed(3)))
  );

  const clampX = (v?: number) =>
    v != null && Number.isFinite(v) ? Math.max(-180, Math.min(180, Math.round(v))) : 0;
  const clampY = (v?: number) =>
    v != null && Number.isFinite(v) ? Math.max(-140, Math.min(140, Math.round(v))) : 0;

  const resolveOff = (k: CuttingLayerKey): CuttingLayerOffset => {
    const src = b?.layerOffsets?.[k] ?? cutting?.globalLayerOffsets?.[k];
    return { x: clampX(src?.x), y: clampY(src?.y) };
  };

  const fallbackOrder = normalizeCuttingLayerOrder(cutting?.globalLayerOrder);
  const layerOrder = normalizeCuttingLayerOrder(b?.layerOrder, fallbackOrder);

  return {
    badgeScale,
    scalePct,
    mainFontScale,
    topSubFontScale,
    bottomSubFontScale,
    decorScale,
    offsets: {
      decor: resolveOff('decor'),
      bottomSub: resolveOff('bottomSub'),
      topSub: resolveOff('topSub'),
      main: resolveOff('main'),
    },
    layerOrder,
  };
}

function normalizeScalePatch(patch: Partial<CuttingBadgeItem>): Partial<CuttingBadgeItem> {
  const next = { ...patch };
  if (next.badgeScale != null && Number.isFinite(next.badgeScale)) {
    const clamped = Math.max(0.5, Math.min(1.6, Number(next.badgeScale.toFixed(3))));
    next.badgeScale = clamped;
    next.scalePct = Math.round(clamped * 100);
  } else if (next.scalePct != null && Number.isFinite(next.scalePct)) {
    const clampedPct = Math.max(50, Math.min(160, Math.round(next.scalePct)));
    next.scalePct = clampedPct;
    next.badgeScale = Number((clampedPct / 100).toFixed(3));
  }
  return next;
}

/**
 * 선택한 1개 슬롯만 독립 변경('slot', 기본값)하거나 전체 배지에 동시 반영('all')
 * - 문구/순위/모델 이미지 같은 고유 데이터는 'all' 모드에서도 절대 다른 배지를 덮어쓰지 않고,
 *   크기·서체·위치·레이어 순서 등 스타일/변형 속성만 안전하게 범위 분기!
 */
export function applyCuttingBadgePatchWithScope(
  cutting: EdgeCuttingPopFields,
  targetIdx: number,
  rawPatch: Partial<CuttingBadgeItem>,
  scopeOverride?: 'slot' | 'all'
): EdgeCuttingPopFields {
  const patch = normalizeScalePatch(rawPatch);
  const scope = scopeOverride ?? cutting.editScope ?? 'slot';
  const badges = Array.isArray(cutting.badges) ? cutting.badges : [];
  if (badges.length === 0) return cutting;

  const safeIdx = Math.max(0, Math.min(targetIdx, badges.length - 1));
  const CONTENT_KEYS: Array<keyof CuttingBadgeItem> = [
    'id',
    'rankNum',
    'topKicker',
    'categoryLabel',
    'mainTitle',
    'subCopy',
    'metricBig',
    'customImg',
    'modelCode',
  ];
  const hasContentMutation = CONTENT_KEYS.some((k) => k in patch);

  if (scope === 'slot' || hasContentMutation) {
    const nextBadges = badges.map((item, idx) =>
      idx === safeIdx ? { ...item, ...patch } : item
    );
    return { ...cutting, badges: nextBadges };
  }

  // scope === 'all' on transform / scale / layerOrder / typography attributes
  const nextBadges = badges.map((item) => {
    const mergedOffsets = patch.layerOffsets
      ? { ...(item.layerOffsets || {}), ...patch.layerOffsets }
      : item.layerOffsets;
    return {
      ...item,
      ...patch,
      layerOffsets: mergedOffsets,
    };
  });

  return {
    ...cutting,
    globalLayerOrder: patch.layerOrder
      ? normalizeCuttingLayerOrder(patch.layerOrder)
      : cutting.globalLayerOrder,
    globalLayerOffsets: patch.layerOffsets
      ? { ...(cutting.globalLayerOffsets || {}), ...patch.layerOffsets }
      : cutting.globalLayerOffsets,
    badges: nextBadges,
  };
}

/**
 * 현재 선택된 배지의 크기·글자배율·기울기·레이어 위치/순서를 나머지 모든 배지 슬롯에 원클릭 동기화
 * (각 배지의 고유 문구·순위·이미지는 100% 보존!)
 */
export function syncCuttingBadgeStyleToAll(
  cutting: EdgeCuttingPopFields,
  sourceIdx: number
): EdgeCuttingPopFields {
  const badges = Array.isArray(cutting.badges) ? cutting.badges : [];
  const src = badges[sourceIdx];
  if (!src) return cutting;
  const m = resolveCuttingBadgeMetrics(src, cutting);
  const clonedOffsets: CuttingLayerOffsetsMap = {
    decor: { ...m.offsets.decor },
    bottomSub: { ...m.offsets.bottomSub },
    topSub: { ...m.offsets.topSub },
    main: { ...m.offsets.main },
  };
  const clonedOrder = [...m.layerOrder];

  return {
    ...cutting,
    globalLayerOffsets: clonedOffsets,
    globalLayerOrder: clonedOrder,
    badges: badges.map((b) => ({
      ...b,
      scalePct: m.scalePct,
      badgeScale: m.badgeScale,
      mainFontScale: m.mainFontScale,
      topSubFontScale: m.topSubFontScale,
      bottomSubFontScale: m.bottomSubFontScale,
      decorScale: m.decorScale,
      tiltDeg: src.tiltDeg,
      mainFontId: src.mainFontId,
      mainWeight: src.mainWeight,
      mainColor: src.mainColor,
      topSubFontId: src.topSubFontId,
      topSubColor: src.topSubColor,
      bottomSubFontId: src.bottomSubFontId,
      bottomSubColor: src.bottomSubColor,
      layerOffsets: {
        decor: { ...m.offsets.decor },
        bottomSub: { ...m.offsets.bottomSub },
        topSub: { ...m.offsets.topSub },
        main: { ...m.offsets.main },
      },
      layerOrder: [...clonedOrder],
    })),
  };
}

export function resetCuttingBadgeTransform(badge: CuttingBadgeItem): CuttingBadgeItem {
  return {
    ...badge,
    scalePct: 100,
    badgeScale: 1,
    mainFontScale: 1,
    topSubFontScale: 1,
    bottomSubFontScale: 1,
    decorScale: 1,
    mainFontId: undefined,
    mainWeight: undefined,
    mainColor: undefined,
    topSubFontId: undefined,
    topSubColor: undefined,
    bottomSubFontId: undefined,
    bottomSubColor: undefined,
    layerOffsets: undefined,
    layerOrder: [...DEFAULT_CUTTING_LAYER_ORDER],
  };
}

export function createEmptyCuttingBadge(index: number): CuttingBadgeItem {
  return {
    id: `cut_extra_${index + 1}_${Date.now().toString(36)}`,
    rankNum: 0,
    topKicker: '',
    categoryLabel: '추가 강조 배지',
    mainTitle: `추천 POINT ${index + 1}`,
    subCopy: '매장 단독 특별 혜택',
    metricBig: 'PICK!',
    tiltDeg: -5,
    scalePct: 100,
    badgeScale: 1,
  };
}

export function resolveCuttingSlotCount(
  fmt: StorePopFormat | string,
  sheetGrid?: CuttingSheetGridKind
): 1 | 2 | 4 | 6 {
  if (
    fmt === 'CUTTING_A4_1UP' ||
    fmt === 'CUTTING_A3_1UP' ||
    fmt === 'CUTTING_A3_SPLIT_A4_2UP'
  ) {
    return 1;
  }
  if (fmt === 'CUTTING_A4_2UP' || fmt === 'CUTTING_A3_2UP') return 2;
  if (fmt === 'CUTTING_A4_4UP' || fmt === 'CUTTING_A3_4UP') return 4;
  if (fmt === 'CUTTING_A4_6UP' || fmt === 'CUTTING_A3_6UP') return 6;
  const g = sheetGrid || '6up';
  return g === '1up' ? 1 : g === '2up' ? 2 : g === '4up' ? 4 : 6;
}

export function isCuttingBadgeMeaningful(b?: CuttingBadgeItem | null): boolean {
  if (!b) return false;
  return (
    isMeaningfulPopValue(b.mainTitle) ||
    isMeaningfulPopValue(b.categoryLabel) ||
    isMeaningfulPopValue(b.topKicker) ||
    isMeaningfulPopValue(b.subCopy) ||
    Boolean(b.customImg && String(b.customImg).trim())
  );
}

export interface CuttingSequentialPage {
  pageIndex: number;
  totalPages: number;
  slotCount: 1 | 2 | 4 | 6;
  badges: CuttingBadgeItem[];
  sourceIndices: number[];
  pageSummary: string;
}

/**
 * 큰 사이즈(1UP/2UP/4UP) 출력 시에도 2위·3위·4위 및 나머지 입력된 배지가 절대 사라지지 않고
 * 연속 시트(Page 1, Page 2, ... Page N)로 자동 분할되도록 계산
 */
export function buildCuttingSequentialPages(
  cutting: EdgeCuttingPopFields,
  fmt: StorePopFormat | string
): CuttingSequentialPage[] {
  const slotCount = resolveCuttingSlotCount(fmt, cutting.sheetGrid);
  const allBadges = Array.isArray(cutting.badges) ? cutting.badges : [];

  if (cutting.fillMode === 'duplicate_first') {
    const first = allBadges[0];
    const filled = first
      ? Array.from({ length: slotCount }, (_, idx) => ({
          ...first,
          id: `dup_${idx}`,
        }))
      : [];
    return [
      {
        pageIndex: 0,
        totalPages: 1,
        slotCount,
        badges: filled,
        sourceIndices: first ? Array.from({ length: slotCount }, () => 0) : [],
        pageSummary: first?.mainTitle?.trim() || '1번 동일 복사',
      },
    ];
  }

  const activeEntries: Array<{ badge: CuttingBadgeItem; origIdx: number }> = [];
  allBadges.forEach((b, idx) => {
    if (isCuttingBadgeMeaningful(b)) {
      activeEntries.push({ badge: b, origIdx: idx });
    }
  });

  if (activeEntries.length === 0) {
    return [
      {
        pageIndex: 0,
        totalPages: 1,
        slotCount,
        badges: [],
        sourceIndices: [],
        pageSummary: '빈 시트',
      },
    ];
  }

  const rawChunks: Array<Array<{ badge: CuttingBadgeItem; origIdx: number }>> = [];
  for (let i = 0; i < activeEntries.length; i += slotCount) {
    rawChunks.push(activeEntries.slice(i, i + slotCount));
  }

  const totalPages = rawChunks.length;
  return rawChunks.map((chunk, pIdx) => {
    const titles = chunk
      .map((c) => c.badge.mainTitle?.trim() || c.badge.categoryLabel?.trim() || `${c.origIdx + 1}번`)
      .filter(Boolean);
    const pageSummary =
      titles.length <= 2
        ? titles.join(' · ')
        : `${titles[0]} 외 ${titles.length - 1}개`;
    return {
      pageIndex: pIdx,
      totalPages,
      slotCount,
      badges: chunk.map((c) => c.badge),
      sourceIndices: chunk.map((c) => c.origIdx),
      pageSummary,
    };
  });
}

export function createDefaultEdgeCuttingFields(): EdgeCuttingPopFields {
  return {
    sheetGrid: '6up',
    fillMode: 'individual',
    badgeScalePct: 100,
    editScope: 'slot',
    hideSheetHeader: false,
    showCutLine: true,
    showFoldGuide: true,
    badges: [
      {
        id: 'cut_1',
        rankNum: 1,
        topKicker: '',
        categoryLabel: '올인원 세탁건조기',
        mainTitle: '판매 1위',
        subCopy: '후회 없는 최다 선택!',
        metricBig: 'BEST 1',
        tiltDeg: -6,
        scalePct: 100,
        badgeScale: 1,
      },
      {
        id: 'cut_2',
        rankNum: 2,
        topKicker: '',
        categoryLabel: '올인원 세탁건조기',
        mainTitle: '판매 2위',
        subCopy: '미니워시 분리세탁 인기!',
        metricBig: 'BEST 2',
        tiltDeg: -6,
        scalePct: 100,
        badgeScale: 1,
      },
      {
        id: 'cut_3',
        rankNum: 3,
        topKicker: '',
        categoryLabel: '올인원 세탁건조기',
        mainTitle: '판매 3위',
        subCopy: '동시가동 실속 베스트!',
        metricBig: 'BEST 3',
        tiltDeg: -6,
        scalePct: 100,
        badgeScale: 1,
      },
      {
        id: 'cut_4',
        rankNum: 0,
        topKicker: '놓치기 아쉬운',
        categoryLabel: '',
        mainTitle: '숨은 추천 상품',
        subCopy: '알아보면 더 좋은 가성비·기능·혜택',
        metricBig: 'PICK!',
        styleOverride: 'D',
        tiltDeg: 0,
        scalePct: 100,
        badgeScale: 1,
      },
      {
        id: 'cut_5',
        rankNum: 1,
        topKicker: 'BEST 1',
        categoryLabel: '프리미엄 냉장고',
        mainTitle: '냉장고',
        subCopy: '판매 1위!',
        metricBig: 'BEST 1',
        applianceIcon: 'fridge_4door',
        styleOverride: 'E',
        tiltDeg: 0,
        scalePct: 100,
        badgeScale: 1,
      },
      {
        id: 'cut_6',
        rankNum: 0,
        topKicker: '',
        categoryLabel: '',
        mainTitle: 'Mini\nLED',
        subCopy: '초고휘도 프리미엄 화질',
        metricBig: 'Mini LED',
        applianceIcon: 'tv_miniled',
        styleOverride: 'G',
        tiltDeg: -3,
        scalePct: 100,
        badgeScale: 1,
      },
    ],
  };
}

/**
 * 비교표의 1·2·3위 모델을 1초 만에 팝아트 다이컷 커팅 POP 시트로 복제 연동
 */
export type CompareToCuttingLinkMode = 'rank_and_point' | 'rank_only';

export function buildCompanionCuttingFromCompare(
  cmp: CompareBest3PopFields,
  branchName = '경기광주점',
  prevCutting?: EdgeCuttingPopFields,
  mode: CompareToCuttingLinkMode = 'rank_and_point'
): EdgeCuttingPopFields {
  const base = prevCutting || createDefaultEdgeCuttingFields();
  const shortCat =
    (cmp.boardTitle || '')
      .replace(/BEST\s*\d.*/i, '')
      .replace(/인기|정밀|패널별|라인업|한눈에|비교|백화점|바잉|가이드/g, '')
      .trim() || '주력가전';

  const targetCount = Math.max(2, Math.min(4, Number(cmp.modelCount) || 3));
  const fallbackModels = createDefaultCompareBest3Fields().models;
  const candidateSlice = (Array.isArray(cmp.models) ? cmp.models : fallbackModels).slice(
    0,
    targetCount
  );

  // 실제 입력된 유효 모델 추출 (비어있지 않은 모델 전부 보존, 모두 비어있으면 기본 3모델)
  const activeModels = candidateSlice.filter(
    (m) =>
      isMeaningfulPopValue(m?.brand) ||
      isMeaningfulPopValue(m?.modelName) ||
      isMeaningfulPopValue(m?.modelCode) ||
      isMeaningfulPopValue(m?.salePriceText)
  );
  const resolvedModels =
    activeModels.length > 0 ? activeModels : fallbackModels.slice(0, targetCount);

  const rankBadges: CuttingBadgeItem[] = resolvedModels.map((m, idx) => {
    const rankNum: 0 | 1 | 2 | 3 =
      idx === 0 ? 1 : idx === 1 ? 2 : idx === 2 ? 3 : 0;
    const rankTitle =
      (m.rankBadge || '').trim() ||
      (idx < 3 ? `판매 ${idx + 1}위` : `인기 ${idx + 1}위`);
    const modelLabel = [m.brand, m.modelName || m.modelCode]
      .map((x) => String(x || '').trim())
      .filter(Boolean)
      .join(' ');
    const priceTail = isMeaningfulPopValue(m.salePriceText)
      ? `혜택가 ${m.salePriceText.trim()}`
      : isMeaningfulPopValue(m.subMonthlyText)
      ? m.subMonthlyText.trim()
      : '';
    const subLine = [modelLabel, priceTail].filter(Boolean).join(' · ');

    return {
      id: `cut_rank_${idx + 1}`,
      rankNum,
      topKicker: branchName ? `${branchName} BEST` : '',
      categoryLabel: [m.brand, shortCat].filter(Boolean).join(' · ') || shortCat,
      mainTitle: rankTitle,
      subCopy: subLine || m.recommendReason || '',
      metricBig: `BEST ${idx + 1}`,
      customImg: m.customImg || '',
      modelCode: m.modelCode || '',
      styleOverride: m.customImg ? 'F' : idx === 3 ? 'C' : 'A',
      tiltDeg: idx % 2 === 0 ? -5 : -4,
    };
  });

  if (mode === 'rank_only') {
    return {
      ...base,
      fillMode: 'individual',
      previewPageIndex: 0,
      badges: rankBadges,
    };
  }

  const pointStyles: CuttingPopStyleCode[] = ['G', 'H', 'I', 'J'];
  const pointBadges: CuttingBadgeItem[] = resolvedModels.map((m, idx) => {
    const firstChip = (m.summaryChips || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)[0];
    const winSpecIdx = Array.isArray(m.winnerRows) && m.winnerRows.length > 0 ? m.winnerRows[0] : -1;
    const winSpecVal =
      winSpecIdx >= 0 && m.specValues?.[winSpecIdx]
        ? String(m.specValues[winSpecIdx]).split('·')[0].trim()
        : '';
    const killerCopy =
      firstChip ||
      winSpecVal ||
      (m.tierTag || '').trim() ||
      `${idx + 1}위 핵심강점!`;

    const subBenefit = isMeaningfulPopValue(m.salePriceText)
      ? `특별혜택가 ${m.salePriceText.trim()}`
      : isMeaningfulPopValue(m.subMonthlyText)
      ? m.subMonthlyText.trim()
      : (m.recommendReason || m.recommendTarget || '').trim();

    return {
      id: `cut_pt_${idx + 1}`,
      rankNum: 0,
      topKicker: m.brand || `${idx + 1}위 PICK`,
      categoryLabel: m.modelName || m.modelCode || shortCat,
      mainTitle: killerCopy,
      subCopy: subBenefit,
      metricBig: `PICK ${idx + 1}`,
      customImg: m.customImg || '',
      modelCode: m.modelCode || '',
      styleOverride: pointStyles[idx % pointStyles.length],
      tiltDeg: idx % 2 === 0 ? -4 : -3,
    };
  });

  return {
    ...base,
    fillMode: 'individual',
    previewPageIndex: 0,
    badges: [...rankBadges, ...pointBadges],
  };
}

// ==================== 메뉴 5: 설치솔루션 · 체험 · 동선 · Q&A 안내 (4대 스타일) ====================
export type SolutionDiagramKind =
  | 'slim_faucet'
  | 'no_drill_tv'
  | 'live_stanbyme'
  | 'live_mirai'
  | 'floor_wayfinding'
  | 'mobile_saving'
  | 'faq_checkcard';

export type WayfindingArrowDir = 'up' | 'down' | 'right' | 'left';

export interface SolutionExpPopFields {
  diagramKind: SolutionDiagramKind;
  topKicker: string;
  painQuestion: string;
  mainHeadline: string;
  subLead: string;
  liveStatusBadge?: string;
  beforeTitle: string;
  beforeDesc: string;
  afterTitle: string;
  afterDesc: string;
  priceLabel1: string;
  priceValue1: string;
  priceLabel2: string;
  priceValue2: string;
  trustChecklist: string;
  actionCallout: string;
  arrowDir: WayfindingArrowDir;
  zone1Badge: string;
  zone1Title: string;
  zone1Desc: string;
  zone2Badge: string;
  zone2Title: string;
  zone2Desc: string;
  faq1Q?: string;
  faq1A?: string;
  faq2Q?: string;
  faq2A?: string;
  faq3Q?: string;
  faq3A?: string;
  /** v122 황금비율 모듈 블록 조립 엔진 전용 필드 */
  aiPrompt?: string;
  referenceMode?: ExplainReferenceMode;
  landscapeLayoutMode?: ExplainLandscapeLayoutMode;
  hideTopMasthead?: boolean;
  /** v123 자유형 다이컷·팝아트 조형(E~H) 전용 제어 옵션 */
  showDieCutLine?: boolean;
  freeformTiltLevel?: ExplainFreeformTiltLevel;
  freeformScalePct?: number;
  bubbleTailDir?: ExplainBubbleTailDir;
  lastComposedSummary?: string;
  modularBlocks?: ExplainModularBlock[];
}

export function createDefaultSolutionExpFields(): SolutionExpPopFields {
  const modularBlocks = createInitialExplainModularBlocks();
  return {
    diagramKind: 'slim_faucet',
    topKicker: 'BESPOKE AI 콤보 · 핵심 건조 기술 가이드',
    painQuestion: '',
    mainHeadline: '대용량 건조를 완성하는 부스터 열교환기',
    subLead: '세탁물 이동 없이 한 통에서 대용량 빨래까지 빠르고 보송하게 건조하는 비결',
    liveStatusBadge: '',
    beforeTitle: '',
    beforeDesc: '',
    afterTitle: '',
    afterDesc: '',
    priceLabel1: '',
    priceValue1: '',
    priceLabel2: '',
    priceValue2: '',
    trustChecklist: '',
    actionCallout: '',
    arrowDir: 'up',
    zone1Badge: '',
    zone1Title: '',
    zone1Desc: '',
    zone2Badge: '',
    zone2Title: '',
    zone2Desc: '',
    faq1Q: '',
    faq1A: '',
    faq2Q: '',
    faq2A: '',
    faq3Q: '',
    faq3A: '',
    aiPrompt: '',
    referenceMode: 'reconstruct',
    landscapeLayoutMode: 'auto',
    hideTopMasthead: false,
    showDieCutLine: true,
    freeformTiltLevel: 'dynamic',
    freeformScalePct: 100,
    bubbleTailDir: 'bottom_left',
    lastComposedSummary: '황금비율 4블록 기본 세팅 (히어로 + 2단 도해 비교 + 3포인트 카드 + 안내바)',
    modularBlocks,
  };
}

export interface SolutionPresetOption {
  id: SolutionDiagramKind;
  label: string;
  recommendedVariant: 'A' | 'B' | 'C' | 'D';
  mood: PopInteriorMood;
  patch: Partial<SolutionExpPopFields>;
}

export const SOLUTION_EXP_PRESETS: readonly SolutionPresetOption[] = [
  {
    id: 'slim_faucet',
    label: '슬림수전 맞춤시공 (9.9만)',
    recommendedVariant: 'A',
    mood: 'objet',
    patch: createDefaultSolutionExpFields(),
  },
  {
    id: 'no_drill_tv',
    label: '무타공 직공TV 설치 (29.9만)',
    recommendedVariant: 'A',
    mood: 'stone',
    patch: {
      diagramKind: 'no_drill_tv',
      topKicker: 'NO-DRILL WALL MOUNT · 전세 · 신축 타일벽 손상 0%',
      painQuestion: '벽에 구멍 뚫기 부담스러운 아트월 · 전셋집, 벽걸이 TV 망설이셨나요?',
      mainHeadline: '구멍 ZERO! 롯데하이마트 무타공 벽걸이 TV 시공',
      subLead: '기존 콘센트 단자함 내부 골조를 활용해 타일 파손 없이 완벽 밀착하고 이사 시 100% 원상복구됩니다',
      beforeTitle: '일반 타공 벽걸이 설치',
      beforeDesc: '대리석·포세린 타일 4~8곳 드릴 타공으로 균열 위험 및 퇴거 시 원상복구 비용 발생',
      afterTitle: '하이마트 직공 무타공 설치',
      afterDesc: '벽면 타공 0개 · 선 숨김 매립 마감 · 특허 국내산 고강도 브라켓으로 흔들림 없이 고정',
      priceLabel1: '일반벽 (89형 이하 기준)',
      priceValue1: '299,000원',
      priceLabel2: '가벽 보강 시공 (89형 이하)',
      priceValue2: '379,000원',
      trustChecklist: '특허 등록 100% 국내산 자재, 전기공사업 면허 전문가 시공, 브라켓 5년·시공 A/S 3년 보장',
      actionCallout: '부스 상단에 설치된 실제 무타공 브라켓 구조를 직접 눈으로 확인해 보세요!',
    },
  },
  {
    id: 'live_stanbyme',
    label: '스탠바이미 화면회전 LIVE 체험',
    recommendedVariant: 'B',
    mood: 'objet',
    patch: {
      diagramKind: 'live_stanbyme',
      topKicker: 'LIVE EXPERIENCE ZONE · 상시 작동 체험존',
      liveStatusBadge: 'LIVE ON · 지금 바로 손으로 체험 가능',
      painQuestion: '침대 옆·식탁·아이 방 어디든 굴러가는 나만의 무빙 스크린',
      mainHeadline: '화면을 직접 돌리고 터치해 보세요!',
      subLead: '세로 직캠부터 OTT·지상파 안테나 연결까지, 지금 켜져 있는 화면을 자유롭게 조작해 보실 수 있습니다',
      priceLabel1: '제휴카드 + 구독 결합 월 체감가',
      priceValue1: '월 22,600원대~',
      priceLabel2: '안테나 연결 시 지상파 시청',
      priceValue2: '즉시 가능',
      trustChecklist: '가로·세로 회전 스와이프 테스트, 후면 버튼 원터치 화면 분리 체험, 무상보증 5년 구독 설계',
      actionCallout: '마음껏 만져보신 뒤 궁금한 점이나 우리 집 구독 체감가는 옆 매니저에게 바로 물어보세요!',
    },
  },
  {
    id: 'live_mirai',
    label: '미라이 스피커 음성명료도 LIVE 체험',
    recommendedVariant: 'B',
    mood: 'stone',
    patch: {
      diagramKind: 'live_mirai',
      topKicker: 'CLEAR VOICE EXPERIENCE · 부모님 효도 선물 1순위',
      liveStatusBadge: 'LIVE ON · 지금 바로 청음 비교 가능',
      painQuestion: 'TV 볼륨을 크게 키워도 뉴스·드라마 대사가 웅얼거려 잘 안 들리셨나요?',
      mainHeadline: '볼륨은 그대로, 또렷해진 말소리를 직접 들어보세요!',
      subLead: '특허 곡면 사운드 기술이 배경 소음은 줄이고 아나운서·배우의 음성만 또렷하게 방 안 전체로 전달합니다',
      priceLabel1: '청음 테스트 상태',
      priceValue1: '상시 ON 작동중',
      priceLabel2: '가전수리 올케어 동시 가입',
      priceValue2: '즉시 지원',
      trustChecklist: '일본 병원·은행·공항 5만 곳 이상 도입 검증, 복잡한 설정 없이 케이블 1개로 연결 끝, 시니어 맞춤 선물 추천',
      actionCallout: '지금 바로 앞에 서서 일반 TV 스피커와 말소리 선명도 차이를 직접 귀로 비교해 보세요!',
    },
  },
  {
    id: 'floor_wayfinding',
    label: '1F 모토피아 ↔ 2F 대형가전 층별 동선',
    recommendedVariant: 'C',
    mood: 'impact',
    patch: {
      diagramKind: 'floor_wayfinding',
      topKicker: 'LOTTE HIMART GYEONGGI-GWANGJU · FLOOR GUIDE',
      painQuestion: '찾으시는 가전과 전문 상담 코너 위치를 한눈에 확인하세요',
      mainHeadline: '경기광주점 층별 안내 & 이번 주 집중 혜택',
      subLead: '1층 IT·모바일 체험관부터 2층 프리미엄 혼수·입주 대형가전관까지 원스톱으로 비교하세요',
      arrowDir: 'up',
      zone1Badge: '2F · 프리미엄 대형·주방가전관',
      zone1Title: '빌트인 · 냉장고 · 김치냉장고 · 세탁건조기 · 주방소형',
      zone1Desc: '웨딩·이사 다품목 최대 혜택 & 가전 구독 · 슬림수전 전문 상담',
      zone2Badge: '1F · 모토피아 & 모바일 전문관',
      zone2Title: '휴대폰 상담존 · PC · 노트북 · 음향기기 · 타건샵',
      zone2Desc: '통신 3사 · 자급제 즉시개통 & 중고폰 최대 80만원 현금 보상',
      actionCallout: '안내된 각 코너 상담석에서 기다림 없이 바로 맞춤 견적과 체험을 도와드립니다!',
    },
  },
  {
    id: 'faq_checkcard',
    label: '구매 전 필수 Q&A 1분 체크카드',
    recommendedVariant: 'D',
    mood: 'pop_trend',
    patch: {
      diagramKind: 'faq_checkcard',
      topKicker: 'SMART BUYING Q&A · 구매 전 1분 핵심 체크',
      painQuestion: '가전 바꾸실 때 고객님들이 매장에서 가장 많이 물어보시는 3가지!',
      mainHeadline: '설치 · 구독 · 배송 궁금증 한 번에 해결!',
      subLead: '복잡한 조건 비교는 매니저에게 맡기시고 우리 집에 딱 맞는 혜택만 깔끔하게 챙기세요',
      faq1Q: '우리 집 다용도실·거실에 딱 맞게 들어갈까요?',
      faq1A: '구매 전 전문 기사 사전 무료 방문 실측으로 배관·문폭·타일벽까지 정확히 점검해 드립니다.',
      faq2Q: '일시불 구매와 36·60개월 구독 중 무엇이 유리한가요?',
      faq2A: '제휴카드 실적과 무상 A/S·정기 케어 주기를 비교해 고객님께 더 유리한 쪽만 투명하게 설계합니다.',
      faq3Q: '쓰던 가전 수거와 희망일 배송도 한 번에 되나요?',
      faq3A: '이사·입주 지정일 맞춤 배송은 물론, 기존 폐가전 무상 방문 수거까지 원스톱으로 진행됩니다.',
      actionCallout: '더 궁금하신 점은 지금 바로 옆 전문 매니저에게 편하게 말씀해 주세요!',
    },
  },
];

// ==================== 본사 ISP 3.0 필수 제출 사진 12컷 원클릭 프리셋 ====================
export interface Isp30CornerPreset {
  no: number;
  circleNum: string;
  cornerName: string;
  shotTitle: string;
  primaryCategory?: PopPrimaryCategory;
  hubMenu: StorePopHubMenuId;
  tpl:
    | 'everyday'
    | 'limited'
    | 'package'
    | 'display'
    | 'dock_hand'
    | 'compare_best3'
    | 'edge_cutting'
    | 'solution_exp';
  variant: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';
  fmt: string;
  mood: PopInteriorMood;
  vmdRule: string;
  applyHint: string;
}

export const ISP30_12_CORNER_PRESETS: readonly Isp30CornerPreset[] = [
  {
    no: 1,
    circleNum: '①',
    cornerName: '입구',
    shotTitle: '매장 입구 · 외부 A보드 안내',
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    variant: 'C',
    fmt: 'A3',
    mood: 'impact',
    vmdRule: '지나가는 고객에게 핵심 혜택(중고폰 보상·혼수세일)과 매장 층별 위치가 동시에 보일 것',
    applyHint: '입구 양면 A보드용 1F·2F 층별 & 핵심 혜택 강조 시안 자동 세팅',
  },
  {
    no: 2,
    circleNum: '②',
    cornerName: '동선',
    shotTitle: '고객 주동선 · 층별 안내',
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    variant: 'C',
    fmt: 'A3',
    mood: 'impact',
    vmdRule: '1F·2F 층별 행사·위치 안내 명확 / 바닥 부착 시 고객 정방향 가독 및 들뜸 없음',
    applyHint: '계단·엘리베이터 주동선 층별 안내 보드 자동 세팅',
  },
  {
    no: 3,
    circleNum: '③',
    cornerName: '가격표',
    shotTitle: '단독특가 손글씨 가격표',
    primaryCategory: 'general_single',
    hubMenu: 'dock_hand',
    tpl: 'dock_hand',
    variant: 'B',
    fmt: 'A4',
    mood: 'impact',
    vmdRule: '코팅 후 매직 작성(또는 리얼 마카 인쇄) / 지점명과 적힌 가격이 실제 판매가와 100% 일치',
    applyHint: '경기광주점 단독특가 입체 낱글자 타일 + 마카 특가 시안 자동 세팅',
  },
  {
    no: 4,
    circleNum: '④',
    cornerName: '밥솥',
    shotTitle: '밥솥 코너 판매 1·2·3위',
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
    variant: 'A',
    fmt: 'CUTTING_A3_6UP',
    mood: 'pop_trend',
    vmdRule: '판매 1·2·3위 밥솥 상단 모서리 / 아래 1/3만 테이프를 붙여 상품 밖으로 튀어나오게 입체 부착',
    applyHint: '전기압력밥솥 판매 1·2·3위 크라운 팝아트 커팅 시트 자동 세팅',
  },
  {
    no: 5,
    circleNum: '⑤',
    cornerName: '생활',
    shotTitle: '생활 소형가전 BEST 3 비교',
    primaryCategory: 'compare',
    hubMenu: 'compare_best3',
    tpl: 'compare_best3',
    variant: 'A',
    fmt: 'A3_LANDSCAPE',
    mood: 'objet',
    vmdRule: '비교 POP 속 3개 모델이 주변에 모두 실물 진열 / 컷팅 POP 순위와 TOP 3 순위 일치',
    applyHint: '선반 상단 가로형 BEST 3 비교 매트릭스 자동 세팅',
  },
  {
    no: 6,
    circleNum: '⑥',
    cornerName: '주방',
    shotTitle: '주방(음식물처리기) BEST 3 비교',
    primaryCategory: 'compare',
    hubMenu: 'compare_best3',
    tpl: 'compare_best3',
    variant: 'A',
    fmt: 'A3_LANDSCAPE',
    mood: 'objet',
    vmdRule: '품목별 차이 비교 POP를 비교 상품 옆 눈높이에 연출 / 비교 POP 바닥 연출 절대 금지',
    applyHint: '음식물처리기 BEST 3 스펙·추천대상 비교표 자동 세팅',
  },
  {
    no: 7,
    circleNum: '⑦',
    cornerName: 'TV',
    shotTitle: 'TV 스톤월 판매 1·2·3위 컷팅',
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
    variant: 'A',
    fmt: 'CUTTING_A3_6UP',
    mood: 'stone',
    vmdRule: 'TV 판매 1·2·3위 상단 모서리 입체 강조 / 순위 변동 시 즉시 교체',
    applyHint: '다크 스톤월 전용 메탈릭 골드·실버·브론즈 TV 1~3위 컷팅 자동 세팅',
  },
  {
    no: 8,
    circleNum: '⑧',
    cornerName: '냉장고',
    shotTitle: '냉장고 혼수 패키지 · 혜택',
    primaryCategory: 'general_set',
    hubMenu: 'showcase',
    tpl: 'package',
    variant: 'A',
    fmt: 'A3',
    mood: 'objet',
    vmdRule: '판매 순위 컷팅 + 상단/옆 혜택 POP 동시 연출 / 상품과 가격표를 가리지 않을 것',
    applyHint: '웨딩·이사 냉장고 다품목 쇼룸 패키지 보드 자동 세팅',
  },
  {
    no: 9,
    circleNum: '⑨',
    cornerName: '김치냉장고',
    shotTitle: '김치냉장고 가격표 옆 혜택·올케어',
    primaryCategory: 'general_single',
    hubMenu: 'dock_hand',
    tpl: 'dock_hand',
    variant: 'A',
    fmt: 'ESL_DOCK_4UP',
    mood: 'objet',
    vmdRule: '전자가격표 바로 옆·아래에 구독 혜택과 가전수리 올케어(34개 보장) 명확 안내',
    applyHint: 'ESL 가격표 밀착형 올인원 혜택+올케어 통합 도크 4분할 세팅',
  },
  {
    no: 10,
    circleNum: '⑩',
    cornerName: '세탁기',
    shotTitle: '세탁건조기 슬림수전 · 설치 장점',
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    variant: 'A',
    fmt: 'A4',
    mood: 'objet',
    vmdRule: '설치 공간·슬림수전 등 실용 장점 안내 / 상판·바닥 부착 시 코팅 후 고객 정방향 밀착',
    applyHint: '경기광주점 실물 슬림수전(9.9만) BEFORE→AFTER 솔루션 보드 세팅',
  },
  {
    no: 11,
    circleNum: '⑪',
    cornerName: '모바일',
    shotTitle: '1F 모바일 상담존 안내',
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    variant: 'C',
    fmt: 'A3',
    mood: 'impact',
    vmdRule: '휴대폰 매장 위치·통신비 절약 상담 안내 / 안내한 자리에서 즉시 상담 가능',
    applyHint: '1층 모바일 통신비 절약 & 중고폰 보상 안내 보드 세팅',
  },
  {
    no: 12,
    circleNum: '⑫',
    cornerName: '체험',
    shotTitle: '스탠바이미 · 미라이 LIVE 체험존',
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    variant: 'B',
    fmt: 'A5_2UP',
    mood: 'stone',
    vmdRule: '체험 상품은 항상 전원이 켜지고 작동될 것 / 체험에서 즉시 상담으로 연결',
    applyHint: '상시 전원 ON LIVE 체험존 액션 카드(A5 2분할) 자동 세팅',
  },
];

/**
 * 선택한 출력 용지 포맷과 배지 배율(%)에 따른 실제 인쇄 예상 크기(cm) 계산
 */
export function estimateCuttingBadgePhysicalCm(
  fmt: StorePopFormat,
  sheetGrid: CuttingSheetGridKind,
  badgeScalePct = 100,
  itemScalePct = 100
): { widthCm: number; heightCm: number; slotCount: 1 | 2 | 4 | 6; paperSummary: string } {
  const isA3 =
    fmt === 'CUTTING_A3_1UP' ||
    fmt === 'CUTTING_A3_2UP' ||
    fmt === 'CUTTING_A3_SPLIT_A4_2UP' ||
    fmt === 'CUTTING_A3_4UP' ||
    fmt === 'CUTTING_A3_6UP' ||
    fmt === 'A3' ||
    fmt === 'A3_LANDSCAPE' ||
    fmt === 'A3_SPLIT_A4_2UP';

  const resolvedGrid: CuttingSheetGridKind =
    fmt === 'CUTTING_A4_1UP' || fmt === 'CUTTING_A3_1UP' || fmt === 'CUTTING_A3_SPLIT_A4_2UP'
      ? '1up'
      : fmt === 'CUTTING_A4_2UP' || fmt === 'CUTTING_A3_2UP'
      ? '2up'
      : fmt === 'CUTTING_A4_4UP' || fmt === 'CUTTING_A3_4UP'
      ? '4up'
      : fmt === 'CUTTING_A4_6UP' || fmt === 'CUTTING_A3_6UP'
      ? '6up'
      : sheetGrid || '6up';

  // 기준(100%) 실물 스티커 폭·높이(cm)
  let baseW = 9.0;
  let baseH = 7.8;
  let slotCount: 1 | 2 | 4 | 6 = 6;

  if (resolvedGrid === '1up') {
    slotCount = 1;
    baseW = isA3 ? 38.2 : 27.0;
    baseH = isA3 ? 26.8 : 19.0;
  } else if (resolvedGrid === '2up') {
    slotCount = 2;
    baseW = isA3 ? 26.8 : 19.0;
    baseH = isA3 ? 18.6 : 13.2;
  } else if (resolvedGrid === '4up') {
    slotCount = 4;
    baseW = isA3 ? 13.6 : 9.6;
    baseH = isA3 ? 15.8 : 11.2;
  } else {
    slotCount = 6;
    baseW = isA3 ? 13.2 : 9.3;
    baseH = isA3 ? 11.4 : 8.1;
  }

  const ratio = Math.max(0.4, Math.min(1.8, (badgeScalePct / 100) * (itemScalePct / 100)));
  // 용지 물리적 한계 클램프
  const maxPaperW = resolvedGrid === '1up' ? (isA3 ? 41.2 : 29.1) : isA3 ? 28.8 : 20.4;
  const maxPaperH = resolvedGrid === '1up' ? (isA3 ? 29.0 : 20.4) : isA3 ? 40.8 : 28.8;

  const widthCm = Number(Math.min(maxPaperW, baseW * ratio).toFixed(1));
  const heightCm = Number(Math.min(maxPaperH, baseH * ratio).toFixed(1));
  const paperSummary =
    fmt === 'CUTTING_A3_SPLIT_A4_2UP'
      ? 'A4 2장 이어붙임(A3 초대형) · 1개'
      : `${isA3 ? 'A3' : 'A4'} · ${slotCount === 1 ? '풀사이즈 1개' : `${slotCount}분할`}`;

  return { widthCm, heightCm, slotCount, paperSummary };
}
