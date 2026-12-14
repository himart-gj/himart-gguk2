import React from 'react';
import {
  ensureReadableTextOnBg,
  getPopFontMetaById,
  isDarkHexColor,
  isMeaningfulPopValue,
  PopFontFamilyId,
  PopInteriorMood,
} from './storePopPaletteAndTypo';

export type ExplainMasterFrameCode =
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

export type ExplainCreativeScope =
  | 'auto'
  | 'pure_typo'
  | 'visual_image'
  | 'infographic'
  | 'freeform_diecut';

export type ExplainFreeformTiltLevel = 'subtle' | 'dynamic' | 'extreme';

export type ExplainBubbleTailDir = 'bottom_left' | 'bottom_center' | 'bottom_right' | 'none';

export function isFreeformExplainFrame(frame?: string | null): boolean {
  return frame === 'E' || frame === 'F' || frame === 'G' || frame === 'H';
}

export function isOpenPosterExplainFrame(frame?: string | null): boolean {
  return frame === 'I' || frame === 'J';
}

export type ExplainLandscapeLayoutMode = 'auto' | 'golden_split' | 'top_down';

export type ExplainReferenceMode = 'reconstruct' | 'layout_transfer';

export type ExplainArrowDir = 'none' | 'up' | 'down' | 'left' | 'right' | 'up_right';

export type ExplainVectorIconId =
  | 'none'
  | 'diagram_heat_booster'
  | 'diagram_heat_basic'
  | 'diagram_nodrill_slim'
  | 'diagram_drill_hole'
  | 'diagram_faucet_slim'
  | 'diagram_faucet_out'
  | 'sparkles'
  | 'bolt'
  | 'wind'
  | 'droplet'
  | 'thermometer'
  | 'shield_check'
  | 'cpu'
  | 'volume_clear'
  | 'maximize'
  | 'leaf'
  | 'coins'
  | 'gift'
  | 'truck'
  | 'wrench'
  | 'hand_touch'
  | 'award'
  | 'clock'
  | 'check_badge'
  | 'compass'
  | 'chat_qa';

export interface ExplainVectorIconOption {
  id: ExplainVectorIconId;
  group: string;
  label: string;
  isDiagram?: boolean;
}

export const EXPLAIN_VECTOR_ICON_OPTIONS: readonly ExplainVectorIconOption[] = [
  { id: 'none', group: '기본', label: '아이콘 없음' },
  // 6종 정밀 기술 단면 도해
  { id: 'diagram_heat_booster', group: '기술·시공 단면 도해', label: '도해 · 듀얼 부스터 열교환기', isDiagram: true },
  { id: 'diagram_heat_basic', group: '기술·시공 단면 도해', label: '도해 · 일반 단일 열교환기', isDiagram: true },
  { id: 'diagram_nodrill_slim', group: '기술·시공 단면 도해', label: '도해 · 무타공 초밀착 브라켓', isDiagram: true },
  { id: 'diagram_drill_hole', group: '기술·시공 단면 도해', label: '도해 · 일반 타공 벽면 손상', isDiagram: true },
  { id: 'diagram_faucet_slim', group: '기술·시공 단면 도해', label: '도해 · 초밀착 슬림수전 배관', isDiagram: true },
  { id: 'diagram_faucet_out', group: '기술·시공 단면 도해', label: '도해 · 일반 돌출 수전 간섭', isDiagram: true },
  // 10종 가전 성능·특장점 아이콘
  { id: 'sparkles', group: '가전 성능·특장점', label: '✨ AI 스마트 · 프리미엄' },
  { id: 'bolt', group: '가전 성능·특장점', label: '⚡ 초고속 · 파워 성능' },
  { id: 'wind', group: '가전 성능·특장점', label: '🌬 에어 · 제습 · 고속건조' },
  { id: 'droplet', group: '가전 성능·특장점', label: '💧 워터샷 · 살균 · 스팀' },
  { id: 'thermometer', group: '가전 성능·특장점', label: '🌡 저온제습 · 정밀 온도제어' },
  { id: 'cpu', group: '가전 성능·특장점', label: '🧠 AI 칩셋 · 맞춤 센서' },
  { id: 'shield_check', group: '가전 성능·특장점', label: '🛡 무상보증 · 안심 올케어' },
  { id: 'volume_clear', group: '가전 성능·특장점', label: '🔊 또렷한 사운드 · 저소음' },
  { id: 'maximize', group: '가전 성능·특장점', label: '📐 초대용량 · 빌트인 슬림핏' },
  { id: 'leaf', group: '가전 성능·특장점', label: '🌿 에너지 1등급 · 소비전력 절감' },
  // 10종 혜택·보상·서비스·동선 아이콘
  { id: 'coins', group: '혜택·보상·동선', label: '💰 현금 보상 · 특별 캐시백' },
  { id: 'gift', group: '혜택·보상·동선', label: '🎁 사은 혜택 · 패키지 증정' },
  { id: 'truck', group: '혜택·보상·동선', label: '🚚 지정일 배송 · 폐가전 수거' },
  { id: 'wrench', group: '혜택·보상·동선', label: '🔧 전문 기사 시공 · 사전 실측' },
  { id: 'hand_touch', group: '혜택·보상·동선', label: '👆 직접 터치 · LIVE 작동 체험' },
  { id: 'award', group: '혜택·보상·동선', label: '🏆 베스트 추천 · 공식 인증' },
  { id: 'clock', group: '혜택·보상·동선', label: '⏱ 빠른 처리 · 시간 단축' },
  { id: 'check_badge', group: '혜택·보상·동선', label: '✅ 핵심 조건 · 투명 공개' },
  { id: 'compass', group: '혜택·보상·동선', label: '🧭 층별 동선 · 코너 위치 안내' },
  { id: 'chat_qa', group: '혜택·보상·동선', label: '💬 매니저 1분 Q&A · 상담 안내' },
];

const VALID_ICON_ID_SET = new Set<string>(EXPLAIN_VECTOR_ICON_OPTIONS.map((o) => o.id));

export function normalizeExplainIconId(
  raw: unknown,
  fallback: ExplainVectorIconId = 'sparkles'
): ExplainVectorIconId {
  const s = String(raw || '').trim();
  if (VALID_ICON_ID_SET.has(s)) return s as ExplainVectorIconId;
  return fallback;
}

export interface ExplainBlockStyleOverride {
  fontId?: PopFontFamilyId;
  titleSizePct?: number; // 50 ~ 220 (기본 100)
  bodySizePct?: number; // 50 ~ 200 (기본 100)
  weight?: number; // 500 ~ 900
  accentHex?: string;
  cardBgHex?: string;
  textHex?: string;
}

export type ExplainBlockKind =
  | 'hero_header'
  | 'big_metric'
  | 'vs_compare'
  | 'feature_grid'
  | 'step_flow'
  | 'visual_spotlight'
  | 'checklist_qa'
  | 'footer_wayfinding'
  | 'poster_typography'
  | 'free_visual_media';

export type ExplainTypoPosterLayout =
  | 'impact_center'
  | 'swiss_left'
  | 'diagonal_shout'
  | 'notice_editorial';

export type ExplainTypoAccentStyle =
  | 'highlight_box'
  | 'brush_underline'
  | 'color_ink'
  | 'outline_pop';

export type ExplainVisualMediaLayout =
  | 'split_showcase'
  | 'hero_banner'
  | 'polaroid_collage'
  | 'full_visual_card';

interface ExplainBlockBase {
  id: string;
  kind: ExplainBlockKind;
  styleOverride?: ExplainBlockStyleOverride;
}

export interface ExplainHeroHeaderBlock extends ExplainBlockBase {
  kind: 'hero_header';
  eyebrow: string;
  keyMetricBadge: string;
  mainTitle: string;
  highlightPill: string;
  subDesc: string;
  iconId: ExplainVectorIconId;
}

export interface ExplainBigMetricBlock extends ExplainBlockBase {
  kind: 'big_metric';
  prefixLabel: string;
  bigValue: string;
  unitText: string;
  rightBadge: string;
  caption: string;
  subMetricLabel: string;
  subMetricValue: string;
  iconId: ExplainVectorIconId;
}

export interface ExplainVsCompareBlock extends ExplainBlockBase {
  kind: 'vs_compare';
  sectionLabel: string;
  leftTag: string;
  leftTitle: string;
  leftDesc: string;
  leftIconId: ExplainVectorIconId;
  centerBadge: string;
  rightTag: string;
  rightTitle: string;
  rightDesc: string;
  rightIconId: ExplainVectorIconId;
}

export interface ExplainFeatureCardItem {
  id: string;
  iconId: ExplainVectorIconId;
  tag: string;
  title: string;
  desc: string;
}

export interface ExplainFeatureGridBlock extends ExplainBlockBase {
  kind: 'feature_grid';
  sectionLabel: string;
  cards: ExplainFeatureCardItem[];
}

export interface ExplainStepFlowItem {
  id: string;
  stepBadge: string;
  title: string;
  desc: string;
  iconId: ExplainVectorIconId;
}

export interface ExplainStepFlowBlock extends ExplainBlockBase {
  kind: 'step_flow';
  sectionLabel: string;
  steps: ExplainStepFlowItem[];
}

export interface ExplainSpotlightCalloutItem {
  id: string;
  label: string;
  value: string;
  iconId: ExplainVectorIconId;
}

export interface ExplainVisualSpotlightBlock extends ExplainBlockBase {
  kind: 'visual_spotlight';
  modelCode: string;
  imageUrl: string;
  spotlightBadge: string;
  spotlightTitle: string;
  spotlightDesc: string;
  callouts: ExplainSpotlightCalloutItem[];
}

export interface ExplainChecklistQaRow {
  id: string;
  titleOrQ: string;
  detailOrA: string;
}

export interface ExplainChecklistQaBlock extends ExplainBlockBase {
  kind: 'checklist_qa';
  mode: 'checklist' | 'qa';
  sectionLabel: string;
  rows: ExplainChecklistQaRow[];
}

export interface ExplainFooterWayfindingBlock extends ExplainBlockBase {
  kind: 'footer_wayfinding';
  arrowDir: ExplainArrowDir;
  badgeText: string;
  calloutText: string;
  subNote: string;
}

export interface ExplainPosterTypographyBlock extends ExplainBlockBase {
  kind: 'poster_typography';
  typoLayout: ExplainTypoPosterLayout;
  accentStyle: ExplainTypoAccentStyle;
  topStamp: string;
  line1: string;
  line2: string;
  line3: string;
  pillTags: string;
  bodyCopy: string;
}

export interface ExplainFreeVisualMediaBlock extends ExplainBlockBase {
  kind: 'free_visual_media';
  visualLayout: ExplainVisualMediaLayout;
  imageUrl: string;
  modelCode: string;
  aiImagePrompt: string;
  badgeText: string;
  headline: string;
  caption: string;
  specPills: string;
}

export type ExplainModularBlock =
  | ExplainHeroHeaderBlock
  | ExplainBigMetricBlock
  | ExplainVsCompareBlock
  | ExplainFeatureGridBlock
  | ExplainStepFlowBlock
  | ExplainVisualSpotlightBlock
  | ExplainChecklistQaBlock
  | ExplainFooterWayfindingBlock
  | ExplainPosterTypographyBlock
  | ExplainFreeVisualMediaBlock;

export interface ExplainBlockCatalogMeta {
  kind: ExplainBlockKind;
  shortLabel: string;
  title: string;
  desc: string;
  badge: string;
}

export const EXPLAIN_BLOCK_CATALOG: readonly ExplainBlockCatalogMeta[] = [
  {
    kind: 'hero_header',
    shortLabel: '히어로 타이틀',
    title: '① 히어로 타이틀 & 키워드 캡슐',
    badge: '상단 필수',
    desc: '원형 수치 배지(20kg 등) + 메인 대제목 + 강조 캡슐 키워드 조합',
  },
  {
    kind: 'big_metric',
    shortLabel: '빅넘버 임팩트',
    title: '② 빅넘버 · 핵심 금액/수치 강조',
    badge: '임팩트 숫자',
    desc: '최대 52만원 · 69분 건조 · 타공 0개 등 핵심 숫자를 초대형으로 각인',
  },
  {
    kind: 'vs_compare',
    shortLabel: '2단 비교 도해',
    title: '③ 일반 vs 신기술 / 전·후 비교 도해',
    badge: '단면 도해',
    desc: '기존 방식과 신기술·시공 후 해결 원리를 벡터 도해와 함께 1:1 대조',
  },
  {
    kind: 'feature_grid',
    shortLabel: '포인트 카드(2~4칸)',
    title: '④ 핵심 포인트 카드 그리드 (2~4칸)',
    badge: '특장점 요약',
    desc: '2~4개 핵심 장점·기능·층별 코너를 황금비율 카드로 균등 정렬',
  },
  {
    kind: 'step_flow',
    shortLabel: '1→2→3 순서도',
    title: '⑤ 단계별 진행 프로세스 (1→2→3)',
    badge: '절차·체험법',
    desc: '보상 신청 순서, 체험 조작 순서, 케어 절차를 화살표 흐름으로 안내',
  },
  {
    kind: 'visual_spotlight',
    shortLabel: '실사+스펙 핀',
    title: '⑥ 제품 실사 누끼 & 스펙 콜아웃',
    badge: 'AI 누끼 연동',
    desc: 'AI 제품 투명 누끼 또는 사진과 핵심 스펙 핀 2~3개를 황금비율 결합',
  },
  {
    kind: 'checklist_qa',
    shortLabel: '체크리스트·Q&A',
    title: '⑦ 필수 조건 체크리스트 & 1분 Q&A',
    badge: '조건·문답',
    desc: '투명 혜택 조건 체크리스트 또는 고객 최다 질문 Q&A 말풍선 보드',
  },
  {
    kind: 'poster_typography',
    shortLabel: '글자전용 빅타이포',
    title: '⑨ 무박스 빅타이포 · 글자전용 포스터 보드',
    badge: '글자 POP 특화',
    desc: '아이콘·박스 틀 없이 초대형 타이포그래피와 하이라이트만으로 용지를 압도하는 글자 보드',
  },
  {
    kind: 'free_visual_media',
    shortLabel: '실사·AI이미지 화보',
    title: '⑩ 자유 비주얼 · 실사누끼 & AI 이미지 화보',
    badge: '이미지 결합',
    desc: '제품 실사 투명 누끼 또는 나노 바나나 생성 비주얼 이미지를 크게 띄우는 매거진 화보 블록',
  },
  {
    kind: 'footer_wayfinding',
    shortLabel: '화살표·안내바',
    title: '⑧ 방향 화살표 & 하단 액션 콜아웃',
    badge: '하단 마감',
    desc: '동선 화살표(↑↓←→↗)와 상담·체험 유도 한 줄 마감 배너',
  },
];

let blockSeqCounter = 1;
export function nextExplainUid(prefix = 'eblk'): string {
  blockSeqCounter = (blockSeqCounter + 1) % 999999;
  return `${prefix}_${Date.now().toString(36)}_${blockSeqCounter.toString(36)}`;
}

export function createDefaultExplainBlock(kind: ExplainBlockKind): ExplainModularBlock {
  const id = nextExplainUid(kind);
  switch (kind) {
    case 'hero_header':
      return {
        id,
        kind: 'hero_header',
        eyebrow: 'ALL-IN-ONE DRYING TECHNOLOGY',
        keyMetricBadge: '20kg',
        mainTitle: '대용량 건조를 완성하는',
        highlightPill: '부스터 열교환기',
        subDesc: '세탁부터 대용량 저온 제습 건조까지 한 대에서 막힘없이 끝냅니다',
        iconId: 'wind',
      };
    case 'big_metric':
      return {
        id,
        kind: 'big_metric',
        prefixLabel: '최대',
        bigValue: '52',
        unitText: '만원',
        rightBadge: '현금 보상',
        caption: '새 가전 구입 시 쓰던 가전 반납 혜택 · 7일 이내 빠른 현금 지급',
        subMetricLabel: '대상 기준',
        subMetricValue: '제조 8년 이내',
        iconId: 'coins',
      };
    case 'vs_compare':
      return {
        id,
        kind: 'vs_compare',
        sectionLabel: '건조 효율을 결정하는 내부 열교환 구조 차이',
        leftTag: '기존 일반 구조',
        leftTitle: '단일 열교환기 건조',
        leftDesc: '대용량 세탁물 건조 시 예열 시간이 길어지고 습기 응축 효율 저하',
        leftIconId: 'diagram_heat_basic',
        centerBadge: 'UPGRADE',
        rightTag: '핵심 신기술',
        rightTitle: '부스터 열교환기 탑재',
        rightDesc: '전용 예열 부스터가 공기 온도를 빠르게 높여 대용량도 초고속 보송 건조',
        rightIconId: 'diagram_heat_booster',
      };
    case 'feature_grid':
      return {
        id,
        kind: 'feature_grid',
        sectionLabel: '한눈에 보는 핵심 특장점',
        cards: [
          {
            id: nextExplainUid('fcard'),
            iconId: 'bolt',
            tag: 'POINT 01',
            title: '초고속 올인원 완성',
            desc: '세탁 후 건조기로 빨래를 옮길 필요 없이 한 번에 자동 전환',
          },
          {
            id: nextExplainUid('fcard'),
            iconId: 'thermometer',
            tag: 'POINT 02',
            title: '옷감 보호 저온 제습',
            desc: '섬유 수축과 손상을 줄이는 정밀 온도·습도 AI 센싱 제어',
          },
          {
            id: nextExplainUid('fcard'),
            iconId: 'droplet',
            tag: 'POINT 03',
            title: '직수 자동 열교환 세척',
            desc: '강력한 직수 분사로 먼지를 자동 세척해 처음 성능 그대로 유지',
          },
        ],
      };
    case 'step_flow':
      return {
        id,
        kind: 'step_flow',
        sectionLabel: '간편 이용 · 진행 순서',
        steps: [
          {
            id: nextExplainUid('step'),
            stepBadge: 'STEP 1',
            title: '매장 모델 상담 & 신청',
            desc: '전문 매니저와 대상 품목 및 혜택 조건을 1분 만에 확인',
            iconId: 'chat_qa',
          },
          {
            id: nextExplainUid('step'),
            stepBadge: 'STEP 2',
            title: '새 가전 배송 · 기존 수거',
            desc: '희망일 맞춤 배송과 동시에 쓰던 가전을 안전하게 회수',
            iconId: 'truck',
          },
          {
            id: nextExplainUid('step'),
            stepBadge: 'STEP 3',
            title: '검수 후 빠른 혜택 지급',
            desc: '투명한 기준 검수 완료 후 약정 혜택을 신속하게 지급',
            iconId: 'coins',
          },
        ],
      };
    case 'visual_spotlight':
      return {
        id,
        kind: 'visual_spotlight',
        modelCode: '',
        imageUrl: '',
        spotlightBadge: 'CORE TECH',
        spotlightTitle: '프리미엄 주력 추천 모델',
        spotlightDesc: '모델코드를 검색하거나 제품·부품 사진을 넣으면 핵심 스펙 핀과 결합됩니다',
        callouts: [
          {
            id: nextExplainUid('pin'),
            label: '핵심 설계',
            value: '초슬림 빌트인 공간 밀착',
            iconId: 'maximize',
          },
          {
            id: nextExplainUid('pin'),
            label: '에너지 효율',
            value: 'AI 절전 모드로 전기료 절감',
            iconId: 'leaf',
          },
          {
            id: nextExplainUid('pin'),
            label: '안심 사후관리',
            value: '하이마트 연장보증 · 전문 케어',
            iconId: 'shield_check',
          },
        ],
      };
    case 'checklist_qa':
      return {
        id,
        kind: 'checklist_qa',
        mode: 'checklist',
        sectionLabel: '꼭 확인해 보세요',
        rows: [
          {
            id: nextExplainUid('chk'),
            titleOrQ: '구매 전 우리 집 설치 공간 무료 사전 실측 지원',
            detailOrA: '다용도실 문폭·수전 위치·타일 벽면을 전문 기사가 미리 점검합니다',
          },
          {
            id: nextExplainUid('chk'),
            titleOrQ: '일시불 혜택 vs 36·60개월 구독 체감가 1:1 투명 비교',
            detailOrA: '고객님 카드 사용 패턴에 맞춰 가장 유리한 구매 방식만 안내합니다',
          },
          {
            id: nextExplainUid('chk'),
            titleOrQ: '이사·입주 희망일 지정 배송 및 기존 폐가전 무상 수거',
            detailOrA: '복잡한 일정 조율과 폐가전 처리 부담을 한 번에 해결해 드립니다',
          },
        ],
      };
    case 'poster_typography':
      return {
        id,
        kind: 'poster_typography',
        typoLayout: 'impact_center',
        accentStyle: 'highlight_box',
        topStamp: 'LOTTE HIMART SPECIAL NOTICE',
        line1: '망설이던 프리미엄 가전',
        line2: '오늘 가장 좋은 조건으로',
        line3: '직접 비교하고 결정하세요!',
        pillTags: '무료 사전실측, 36·60개월 구독비교, 지정일 안심배송',
        bodyCopy: '복잡한 카드·결합 혜택부터 우리 집 설치 치수까지 전문 매니저가 1:1로 투명하게 안내해 드립니다.',
      };
    case 'free_visual_media':
      return {
        id,
        kind: 'free_visual_media',
        visualLayout: 'split_showcase',
        imageUrl: '',
        modelCode: '',
        aiImagePrompt: '깔끔하고 모던한 프리미엄 아파트 거실·주방 가전 쇼룸 화보',
        badgeText: 'VISUAL SHOWCASE',
        headline: '공간의 격을 높이는 프리미엄 오브제 디자인',
        caption: '모델코드를 입력해 실사 투명 누끼를 불러오거나 AI 비주얼 이미지를 생성해 결합할 수 있습니다.',
        specPills: '빌트인 슬림핏, 고효율 AI 절전, 하이마트 안심케어',
      };
    case 'footer_wayfinding':
      return {
        id,
        kind: 'footer_wayfinding',
        arrowDir: 'none',
        badgeText: '전문 상담 안내',
        calloutText: '지금 바로 옆 매니저에게 우리 집 설치 환경과 맞춤 혜택을 편하게 문의해 주세요!',
        subNote: '',
      };
  }
}

/**
 * 초기 기본 설명형 블록 세트 (매장 세탁건조기 코너 부스터 열교환기 원리 도해 구성)
 */
export function createInitialExplainModularBlocks(): ExplainModularBlock[] {
  return [
    {
      id: 'exp_init_hero',
      kind: 'hero_header',
      eyebrow: 'BESPOKE AI 콤보 · 핵심 건조 기술 가이드',
      keyMetricBadge: '20kg',
      mainTitle: '대용량 건조를 완성하는',
      highlightPill: '부스터 열교환기',
      subDesc: '세탁물 이동 없이 한 통에서 대용량 빨래까지 빠르고 보송하게 건조하는 비결',
      iconId: 'wind',
    },
    {
      id: 'exp_init_vs',
      kind: 'vs_compare',
      sectionLabel: '일반 일체형 건조와 무엇이 다른가요?',
      leftTag: '기존 일반 구조',
      leftTitle: '단일 열교환기 방식',
      leftDesc: '대용량 건조 시 초기 예열이 느리고 수분 응축 속도가 떨어져 건조 시간 증가',
      leftIconId: 'diagram_heat_basic',
      centerBadge: '핵심차이',
      rightTag: 'Bespoke AI 콤보',
      rightTitle: '전용 부스터 열교환기 추가',
      rightDesc: '보조 열교환기가 내부 공기 온도를 빠르게 끌어올려 더 강력해진 대용량 건조 성능 구현',
      rightIconId: 'diagram_heat_booster',
    },
    {
      id: 'exp_init_grid',
      kind: 'feature_grid',
      sectionLabel: '매니저가 꼽은 실사용 3대 강점',
      cards: [
        {
          id: 'exp_init_c1',
          iconId: 'clock',
          tag: '쾌속 올인원',
          title: '빨래 옮길 필요 ZERO',
          desc: '세탁 종료 즉시 건조 코스로 자동 연결되어 가사 노동 시간 단축',
        },
        {
          id: 'exp_init_c2',
          iconId: 'droplet',
          tag: '위생 자동세척',
          title: '직수 오토 클린 시스템',
          desc: '열교환기에 쌓이기 쉬운 보풀과 먼지를 강력한 직수로 자동 세척',
        },
        {
          id: 'exp_init_c3',
          iconId: 'leaf',
          tag: '고효율 인버터',
          title: '옷감 수축·전기료 절감',
          desc: 'AI 맞춤 온·습도 감지 센서로 과건조 없이 알뜰하고 보송하게 마무리',
        },
      ],
    },
    {
      id: 'exp_init_footer',
      kind: 'footer_wayfinding',
      arrowDir: 'none',
      badgeText: '현장 실물 확인',
      calloutText: '지금 아래 전시된 실물 도어를 열어 드럼 크기와 36·60개월 구독 혜택을 함께 비교해 보세요!',
      subNote: '',
    },
  ];
}

export interface ExplainDirectorStarterChip {
  id: string;
  label: string;
  badge: string;
  recommendedFrame: ExplainMasterFrameCode;
  recommendedMood: PopInteriorMood;
  recommendedLandscape?: boolean;
  promptSample: string;
  buildBlocks: () => ExplainModularBlock[];
}

export const EXPLAIN_DIRECTOR_STARTER_CHIPS: readonly ExplainDirectorStarterChip[] = [
  {
    id: 'booster_heat',
    label: '부스터 열교환기 기술원리',
    badge: '기술 도해',
    recommendedFrame: 'A',
    recommendedMood: 'objet',
    recommendedLandscape: true,
    promptSample:
      '비스포크 AI 콤보 20kg 대용량 건조를 완성하는 부스터 열교환기 원리와 3대 강점을 가로 보드에도 잘 어울리게 설명해줘',
    buildBlocks: () => createInitialExplainModularBlocks(),
  },
  {
    id: 'tradein_52',
    label: '쓰던 가전 최대 52만원 현금보상',
    badge: '정책·보상',
    recommendedFrame: 'B',
    recommendedMood: 'impact',
    recommendedLandscape: false,
    promptSample:
      '새 가전 구입 시 쓰던 가전 반납하면 최대 52만원 현금 보상해주는 제도 조건과 신청 순서를 한눈에 보이게 만들어줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'TRADE-IN CASHBACK PROGRAM',
        keyMetricBadge: '혜택',
        mainTitle: '새 가전 구입 시 쓰던 가전',
        highlightPill: '현금 보상 안내',
        subDesc: '브랜드 상관없이 사용하시던 기존 가전을 반납하시면 현금으로 돌려드립니다',
        iconId: 'coins',
      },
      {
        id: nextExplainUid('metric'),
        kind: 'big_metric',
        prefixLabel: '최대',
        bigValue: '52',
        unitText: '만원',
        rightBadge: '빠른 현금 지급',
        caption: '품목·연식·상태 등급에 따라 투명하게 산정된 보상금을 계좌로 지급',
        subMetricLabel: '지급 소요기간',
        subMetricValue: '7일 이내',
        iconId: 'award',
      },
      {
        id: nextExplainUid('chk'),
        kind: 'checklist_qa',
        mode: 'checklist',
        sectionLabel: '보상 대상 및 핵심 체크 포인트',
        rows: [
          {
            id: nextExplainUid('r'),
            titleOrQ: '7일 이내 빠른 현금 보상 입금',
            detailOrA: '기존 가전 회수 및 검수 완료 후 최대 7일 이내 지정 계좌로 빠르게 입금됩니다',
          },
          {
            id: nextExplainUid('r'),
            titleOrQ: '제조 8년 이내 가전 보상 혜택 적용',
            detailOrA: '정상 작동 및 제조 연식 8년 이내 주요 대형·생활가전 반납 시 적용됩니다',
          },
          {
            id: nextExplainUid('r'),
            titleOrQ: '보상 산정 기준 100% 투명 공개',
            detailOrA: '매니저 상담 화면에서 품목별 예상 보상 금액을 구매 전 미리 확인하실 수 있습니다',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'none',
        badgeText: '1분 보상 조회',
        calloutText: '우리 집 쓰던 가전이 얼마까지 보상되는지 지금 바로 매니저에게 조회 요청하세요!',
        subNote: '※ 대상 품목 및 모델 연식에 따라 실제 보상 금액이 달라질 수 있습니다',
      },
    ],
  },
  {
    id: 'nodrill_install',
    label: '무타공 벽걸이·슬림수전 시공해결',
    badge: '전·후 비교',
    recommendedFrame: 'C',
    recommendedMood: 'stone',
    recommendedLandscape: false,
    promptSample:
      '타일 벽 구멍 걱정 없는 무타공 벽걸이 TV 시공 전·후 차이와 시공 보증 포인트를 건축 도해 스타일로 정리해줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'NO-DRILL WALL MOUNT SOLUTION',
        keyMetricBadge: '0개',
        mainTitle: '타일·대리석 벽 구멍 걱정 끝!',
        highlightPill: '무타공 초밀착 시공',
        subDesc: '전셋집·신축 아트월 손상 없이 갤러리처럼 깔끔하게 벽걸이 TV를 완성합니다',
        iconId: 'wrench',
      },
      {
        id: nextExplainUid('vs'),
        kind: 'vs_compare',
        sectionLabel: '일반 타공 설치 vs 하이마트 전문 무타공 시공',
        leftTag: '일반 드릴 타공',
        leftTitle: '타일 4~8곳 구멍 · 균열 위험',
        leftDesc: '고가 포세린 타일 파손 우려 및 전세·이사 퇴거 시 원상복구 비용 부담 발생',
        leftIconId: 'diagram_drill_hole',
        centerBadge: '해결!',
        rightTag: '특허 무타공 공법',
        rightTitle: '벽 구멍 0개 · 완벽 밀착 고정',
        rightDesc: '중앙 콘센트 단자함 내부 콘크리트 골조에 특수 브라켓을 체결해 흔들림 없이 고정',
        rightIconId: 'diagram_nodrill_slim',
      },
      {
        id: nextExplainUid('step'),
        kind: 'step_flow',
        sectionLabel: '시공부터 원상복구까지 안심 프로세스',
        steps: [
          {
            id: nextExplainUid('st'),
            stepBadge: '01',
            title: '벽면 구조 정밀 진단',
            desc: '콘크리트·가벽 여부 확인 후 최적 보강 설계',
            iconId: 'check_badge',
          },
          {
            id: nextExplainUid('st'),
            stepBadge: '02',
            title: '셋톱·전선 숨김 매립',
            desc: '아래로 늘어지는 선 없이 깔끔한 거실 완성',
            iconId: 'maximize',
          },
          {
            id: nextExplainUid('st'),
            stepBadge: '03',
            title: '이사 시 100% 원상복구',
            desc: '타일 흔적 없이 처음 상태 그대로 깔끔 분리',
            iconId: 'shield_check',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'up',
        badgeText: '샘플 전시 중',
        calloutText: '코너 벽면에 실제 시공된 무타공 브라켓 밀착 구조를 직접 눈으로 확인해 보세요!',
        subNote: '',
      },
    ],
  },
  {
    id: 'live_touch_zone',
    label: '상시 작동 LIVE 체험존 유도',
    badge: '체험 액션',
    recommendedFrame: 'D',
    recommendedMood: 'pop_trend',
    recommendedLandscape: false,
    promptSample:
      '전시된 가전을 눈으로만 보지 말고 직접 화면도 돌려보고 버튼도 눌러보라는 생동감 있는 LIVE 체험 안내 카드를 만들어줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'LIVE EXPERIENCE ZONE · 상시 전원 ON',
        keyMetricBadge: 'LIVE',
        mainTitle: '눈으로만 보지 마시고',
        highlightPill: '직접 만져보고 체험하세요!',
        subDesc: '지금 앞에 전시된 제품은 고객님께서 자유롭게 조작해 보실 수 있도록 켜져 있습니다',
        iconId: 'hand_touch',
      },
      {
        id: nextExplainUid('step'),
        kind: 'step_flow',
        sectionLabel: '30초 만에 해보는 추천 체험 포인트',
        steps: [
          {
            id: nextExplainUid('st'),
            stepBadge: '체험 1',
            title: '직접 터치 & 도어 개폐',
            desc: '부드러운 힌지 감각과 내부 수납·화면 반응 속도를 직접 느껴보세요',
            iconId: 'hand_touch',
          },
          {
            id: nextExplainUid('st'),
            stepBadge: '체험 2',
            title: 'AI 모드 · 사운드 비교',
            desc: '실제 작동 소음과 화질·음성 선명도를 매장 현장에서 바로 테스트하세요',
            iconId: 'volume_clear',
          },
          {
            id: nextExplainUid('st'),
            stepBadge: '체험 3',
            title: '우리 집 체감가 즉시 계산',
            desc: '일시불 혜택가와 36·60개월 구독 월 체감가를 1분 만에 비교해 드립니다',
            iconId: 'sparkles',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'down',
        badgeText: '자유 체험 가능',
        calloutText: '부담 없이 마음껏 조작해 보신 뒤 궁금한 점은 언제든 매니저를 불러주세요!',
        subNote: '',
      },
    ],
  },
  {
    id: 'store_wayfinding',
    label: '매장 층별·전문 상담존 동선 안내',
    badge: '동선 사인이지',
    recommendedFrame: 'D',
    recommendedMood: 'impact',
    recommendedLandscape: false,
    promptSample:
      '매장 1층 모바일·IT 전문관과 2층 프리미엄 대형·주방가전 상담존 위치를 화살표와 함께 멀리서도 잘 보이게 안내해줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'STORE FLOOR & CORNER GUIDE',
        keyMetricBadge: '1F·2F',
        mainTitle: '찾으시는 가전 · 전문 상담 코너',
        highlightPill: '매장 동선 한눈에 보기',
        subDesc: '원하시는 품목 코너로 이동하시면 대기 없이 맞춤 비교 상담을 도와드립니다',
        iconId: 'compass',
      },
      {
        id: nextExplainUid('grid'),
        kind: 'feature_grid',
        sectionLabel: '층별 · 구역별 주력 전시 품목',
        cards: [
          {
            id: nextExplainUid('c'),
            iconId: 'sparkles',
            tag: '2F 대형가전관',
            title: 'TV · 냉장고 · 세탁건조기 · 에어컨',
            desc: '혼수·입주 다품목 특별 패키지 및 36·60개월 가전 구독 집중 설계존',
          },
          {
            id: nextExplainUid('c'),
            iconId: 'droplet',
            tag: '2F 주방·빌트인관',
            title: '식기세척기 · 인덕션 · 밥솥 · 정수기',
            desc: '우리 집 주방 치수 맞춤 빌트인 설계 및 사전 무료 실측 접수처',
          },
          {
            id: nextExplainUid('c'),
            iconId: 'cpu',
            tag: '1F 모바일·IT관',
            title: '휴대폰 개통 · 노트북 · 음향 · 소형가전',
            desc: '통신 3사·자급제 즉시 개통 및 IT 기기 타건·청음 라이브 체험존',
          },
          {
            id: nextExplainUid('c'),
            iconId: 'shield_check',
            tag: '전 층 통합 케어',
            title: '가전 클리닝 · 연장보증 · 이전설치',
            desc: '구매 후 분해 세척부터 무상수리 연장까지 원스톱 안심케어 상담',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'up_right',
        badgeText: '엘리베이터 · 계단 연결',
        calloutText: '위쪽 방향 안내를 따라 이동하시면 프리미엄 대형가전 전문 상담석으로 바로 연결됩니다!',
        subNote: '',
      },
    ],
  },
  {
    id: 'manager_qa_3',
    label: '고객 최다 질문 1분 Q&A 보드',
    badge: 'Q&A 문답',
    recommendedFrame: 'A',
    recommendedMood: 'stone',
    recommendedLandscape: false,
    promptSample:
      '매장에서 고객들이 제일 많이 묻는 설치 실측, 36·60개월 구독 비교, 폐가전 무상수거 Q&A 3가지를 깔끔한 문답 카드로 만들어줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'SMART BUYING Q&A',
        keyMetricBadge: 'Q&A',
        mainTitle: '구매 전 가장 많이 물어보시는',
        highlightPill: '핵심 궁금증 1분 해결',
        subDesc: '복잡한 설치·결제·배송 고민을 하이마트 전문 매니저가 명쾌하게 해결해 드립니다',
        iconId: 'chat_qa',
      },
      {
        id: nextExplainUid('qa'),
        kind: 'checklist_qa',
        mode: 'qa',
        sectionLabel: '매장 최다 질문 TOP 3',
        rows: [
          {
            id: nextExplainUid('q'),
            titleOrQ: '우리 집 다용도실이나 주방 공간에 딱 맞게 들어갈까요?',
            detailOrA: '결제 전·후 전문 설치기사가 무료 사전 방문 실측으로 문폭·배관·수전 간섭까지 정확히 확인해 드립니다.',
          },
          {
            id: nextExplainUid('q'),
            titleOrQ: '일시불 구매와 36·60개월 가전 구독 중 어떤 게 더 이득인가요?',
            detailOrA: '무상 A/S·정기 케어 포함 여부와 제휴카드 할인 폭을 나란히 계산해 더 유리한 조건만 추천해 드립니다.',
          },
          {
            id: nextExplainUid('q'),
            titleOrQ: '이사 날짜에 맞춘 지정일 배송과 쓰던 가전 수거가 되나요?',
            detailOrA: '입주·이사 희망일 맞춤 배송은 물론, 배송 당일 기존 폐가전 무상 수거까지 원스톱으로 진행됩니다.',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'none',
        badgeText: '맞춤 설계 상담',
        calloutText: '더 궁금하신 점은 언제든 옆 매니저에게 편하게 말씀해 주세요!',
        subNote: '',
      },
    ],
  },
  {
    id: 'popart_burst_cut',
    label: '💥 팝아트 폭발 컷팅 설명형',
    badge: '자유 컷팅 E',
    recommendedFrame: 'E',
    recommendedMood: 'pop_trend',
    recommendedLandscape: false,
    promptSample:
      '네모난 A4 틀 말고 컷팅 POP처럼 화려하고 자유분방한 팝아트 폭발 콜라주 모양으로 AI 가전 전기세 1등급 절약 3대 비결을 설명해줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'POP-ART DIE-CUT GUIDE',
        keyMetricBadge: '1등급',
        mainTitle: '365일 켜놔도 전기세 걱정 끝!',
        highlightPill: 'AI 절전 3대 비결',
        subDesc: '오려서 제품 옆에 착! 한눈에 꽂히는 팝아트 콜라주 기술 가이드',
        iconId: 'bolt',
      },
      {
        id: nextExplainUid('metric'),
        kind: 'big_metric',
        prefixLabel: '최대',
        bigValue: '60',
        unitText: '% 절감',
        rightBadge: 'AI 절약모드',
        caption: '사용 패턴을 스스로 학습해 불필요한 전력 낭비를 실시간 차단',
        subMetricLabel: '으뜸효율 등급',
        subMetricValue: '에너지 1등급',
        iconId: 'leaf',
      },
      {
        id: nextExplainUid('grid'),
        kind: 'feature_grid',
        sectionLabel: '알아서 아껴주는 핵심 포인트',
        cards: [
          {
            id: nextExplainUid('c'),
            iconId: 'cpu',
            tag: 'AI 맞춤센서',
            title: '실시간 부하 자동 감지',
            desc: '양과 온도에 맞춰 필요한 만큼만 정밀 운전',
          },
          {
            id: nextExplainUid('c'),
            iconId: 'shield_check',
            tag: '고효율 컴프레서',
            title: '초저소음 · 초절전 설계',
            desc: '밤에도 조용하고 핵심 부품 무상보증까지 안심',
          },
          {
            id: nextExplainUid('c'),
            iconId: 'coins',
            tag: '매장 추가혜택',
            title: '1등급 캐시백 · 구독 결합',
            desc: '제휴카드와 36·60개월 구독 결합으로 초기 부담 ZERO',
          },
        ],
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'down',
        badgeText: '실물 확인!',
        calloutText: '바로 아래 에너지 소비효율 1등급 라벨과 체감 혜택을 직접 확인하세요!',
        subNote: '',
      },
    ],
  },
  {
    id: 'cloud_bubble_cut',
    label: '💬 구름 말풍선 컷팅 설명형',
    badge: '말풍선 컷팅 F',
    recommendedFrame: 'F',
    recommendedMood: 'impact',
    recommendedLandscape: false,
    promptSample:
      '가전이 직접 말을 거는 입체 구름 말풍선 컷팅 모양으로 정수기 타공 없는 슬림수전 설치 원리와 장점을 자유분방하게 만들어줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('hero'),
        kind: 'hero_header',
        eyebrow: 'APPLIANCE VOICE CALLOUT',
        keyMetricBadge: '구멍 0개',
        mainTitle: '"싱크대 구멍 뚫지 마세요!"',
        highlightPill: '무타공 슬림수전 해결',
        subDesc: '전셋집·신축 대리석 상판도 손상 없이 깔끔하게 직수 연결됩니다',
        iconId: 'droplet',
      },
      {
        id: nextExplainUid('vs'),
        kind: 'vs_compare',
        sectionLabel: '상판 손상 없는 깔끔한 배관 차이',
        leftTag: '기존 일반 설치',
        leftTitle: '상판 3cm 타공 필요',
        leftDesc: '인조대리석 타공 흔적 발생으로 전세 퇴거 시 복구 부담',
        leftIconId: 'diagram_drill_hole',
        centerBadge: '해결!',
        rightTag: '하이마트 맞춤시공',
        rightTitle: '수전 일체형 슬림 분기',
        rightDesc: '타공 ZERO · 퇴거 시 100% 원상복구 가능한 깔끔 마감',
        rightIconId: 'diagram_faucet_slim',
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'left',
        badgeText: '즉시 상담',
        calloutText: '우리 집 싱크대 사진만 보여주시면 설치 가능 여부를 1분 만에 안내해 드립니다!',
        subNote: '',
      },
    ],
  },
  {
    id: 'pure_typo_impact_board',
    label: '🔤 글자 전용 빅타이포 임팩트 공지',
    badge: '글자POP I',
    recommendedFrame: 'I',
    recommendedMood: 'impact',
    recommendedLandscape: false,
    promptSample:
      '아이콘이나 박스 틀 없이 오직 글자만으로 멀리서도 한눈에 꽂히게 이사·혼수 다품목 동시구매 특별 상담주간 공지 POP 만들어줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('ptypo'),
        kind: 'poster_typography',
        typoLayout: 'impact_center',
        accentStyle: 'highlight_box',
        topStamp: 'SPECIAL EVENT · LOTTE HIMART',
        line1: '이사 · 혼수 가전 준비',
        line2: '품목이 늘어날수록 커지는 혜택',
        line3: '한 자리에서 끝내세요!',
        pillTags: '브랜드 교차 비교, 일시불 vs 36·60개월 구독, 입주 지정일 배송',
        bodyCopy:
          '삼성·LG부터 인기 주방·생활가전까지 따로 발품 팔 필요 없이 우리 집 예산에 딱 맞는 최적 조합을 설계해 드립니다.',
      },
    ],
  },
  {
    id: 'visual_magazine_showcase',
    label: '🖼 실사·이미지 결합 매거진 포스터',
    badge: '비주얼POP J',
    recommendedFrame: 'J',
    recommendedMood: 'objet',
    recommendedLandscape: false,
    promptSample:
      '삼성 비스포크 AI 콤보 WD25DB8995BZ 실사 이미지를 크게 넣고 세탁부터 건조까지 한 통으로 끝나는 핵심 장점 3가지를 화보 포스터처럼 만들어줘',
    buildBlocks: () => [
      {
        id: nextExplainUid('vmedia'),
        kind: 'free_visual_media',
        visualLayout: 'split_showcase',
        imageUrl: '',
        modelCode: 'WD25DB8995BZ',
        aiImagePrompt: '햇살이 들어오는 모던한 세탁실 공간 화보',
        badgeText: 'ALL-IN-ONE LAUNDRY',
        headline: '세탁부터 건조까지 빨래 옮김 ZERO!',
        caption: '한 통에서 대용량 세탁과 부스터 열교환 저온 제습 건조까지 알아서 완성하는 올인원 라이프',
        specPills: '25/20kg 초대용량, 부스터 열교환기, 직수 자동세척',
      },
      {
        id: nextExplainUid('foot'),
        kind: 'footer_wayfinding',
        arrowDir: 'down',
        badgeText: '실물 전시 중',
        calloutText: '전시된 실물 도어를 직접 열어 내부 드럼 크기와 풀터치 스크린을 확인해 보세요!',
        subNote: '',
      },
    ],
  },
];

/**
 * 블록 내부에 실제 표시할 의미 있는 텍스트/이미지가 하나라도 있는지 검사
 * (모든 칸을 비웠을 때 블록 전체가 흔적 없이 사라지도록 보장)
 */
export function isExplainBlockMeaningful(block: ExplainModularBlock): boolean {
  switch (block.kind) {
    case 'hero_header':
      return (
        isMeaningfulPopValue(block.eyebrow) ||
        isMeaningfulPopValue(block.keyMetricBadge) ||
        isMeaningfulPopValue(block.mainTitle) ||
        isMeaningfulPopValue(block.highlightPill) ||
        isMeaningfulPopValue(block.subDesc)
      );
    case 'big_metric':
      return (
        isMeaningfulPopValue(block.bigValue) ||
        isMeaningfulPopValue(block.prefixLabel) ||
        isMeaningfulPopValue(block.caption) ||
        isMeaningfulPopValue(block.subMetricValue)
      );
    case 'vs_compare':
      return (
        isMeaningfulPopValue(block.sectionLabel) ||
        isMeaningfulPopValue(block.leftTitle) ||
        isMeaningfulPopValue(block.leftDesc) ||
        isMeaningfulPopValue(block.rightTitle) ||
        isMeaningfulPopValue(block.rightDesc)
      );
    case 'feature_grid':
      return (
        isMeaningfulPopValue(block.sectionLabel) ||
        (Array.isArray(block.cards) &&
          block.cards.some(
            (c) =>
              isMeaningfulPopValue(c.tag) ||
              isMeaningfulPopValue(c.title) ||
              isMeaningfulPopValue(c.desc)
          ))
      );
    case 'step_flow':
      return (
        isMeaningfulPopValue(block.sectionLabel) ||
        (Array.isArray(block.steps) &&
          block.steps.some(
            (st) =>
              isMeaningfulPopValue(st.stepBadge) ||
              isMeaningfulPopValue(st.title) ||
              isMeaningfulPopValue(st.desc)
          ))
      );
    case 'visual_spotlight':
      return (
        Boolean(block.imageUrl) ||
        isMeaningfulPopValue(block.spotlightTitle) ||
        isMeaningfulPopValue(block.spotlightDesc) ||
        isMeaningfulPopValue(block.modelCode) ||
        (Array.isArray(block.callouts) &&
          block.callouts.some(
            (c) => isMeaningfulPopValue(c.label) || isMeaningfulPopValue(c.value)
          ))
      );
    case 'checklist_qa':
      return (
        isMeaningfulPopValue(block.sectionLabel) ||
        (Array.isArray(block.rows) &&
          block.rows.some(
            (r) => isMeaningfulPopValue(r.titleOrQ) || isMeaningfulPopValue(r.detailOrA)
          ))
      );
    case 'poster_typography':
      return (
        isMeaningfulPopValue(block.topStamp) ||
        isMeaningfulPopValue(block.line1) ||
        isMeaningfulPopValue(block.line2) ||
        isMeaningfulPopValue(block.line3) ||
        isMeaningfulPopValue(block.pillTags) ||
        isMeaningfulPopValue(block.bodyCopy)
      );
    case 'free_visual_media':
      return (
        Boolean(block.imageUrl) ||
        isMeaningfulPopValue(block.modelCode) ||
        isMeaningfulPopValue(block.badgeText) ||
        isMeaningfulPopValue(block.headline) ||
        isMeaningfulPopValue(block.caption) ||
        isMeaningfulPopValue(block.specPills)
      );
    case 'footer_wayfinding':
      return (
        isMeaningfulPopValue(block.badgeText) ||
        isMeaningfulPopValue(block.calloutText) ||
        isMeaningfulPopValue(block.subNote)
      );
  }
}

/**
 * 저장소/AI 응답에서 넘어온 modularBlocks 배열을 안전하게 정규화
 */
export function sanitizeExplainModularBlocks(raw: unknown): ExplainModularBlock[] {
  if (!Array.isArray(raw)) return createInitialExplainModularBlocks();
  const out: ExplainModularBlock[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, any>;
    const kind = String(rec.kind || '').trim() as ExplainBlockKind;
    const id = String(rec.id || nextExplainUid(kind || 'blk'));
    const styleOverride: ExplainBlockStyleOverride | undefined =
      rec.styleOverride && typeof rec.styleOverride === 'object'
        ? {
            fontId: rec.styleOverride.fontId,
            titleSizePct: Number.isFinite(Number(rec.styleOverride.titleSizePct))
              ? Math.max(50, Math.min(240, Number(rec.styleOverride.titleSizePct)))
              : undefined,
            bodySizePct: Number.isFinite(Number(rec.styleOverride.bodySizePct))
              ? Math.max(50, Math.min(220, Number(rec.styleOverride.bodySizePct)))
              : undefined,
            weight: Number.isFinite(Number(rec.styleOverride.weight))
              ? Math.max(400, Math.min(900, Number(rec.styleOverride.weight)))
              : undefined,
            accentHex: rec.styleOverride.accentHex || undefined,
            cardBgHex: rec.styleOverride.cardBgHex || undefined,
            textHex: rec.styleOverride.textHex || undefined,
          }
        : undefined;

    if (kind === 'hero_header') {
      out.push({
        id,
        kind: 'hero_header',
        styleOverride,
        eyebrow: String(rec.eyebrow ?? ''),
        keyMetricBadge: String(rec.keyMetricBadge ?? ''),
        mainTitle: String(rec.mainTitle ?? ''),
        highlightPill: String(rec.highlightPill ?? ''),
        subDesc: String(rec.subDesc ?? ''),
        iconId: normalizeExplainIconId(rec.iconId, 'sparkles'),
      });
    } else if (kind === 'big_metric') {
      out.push({
        id,
        kind: 'big_metric',
        styleOverride,
        prefixLabel: String(rec.prefixLabel ?? ''),
        bigValue: String(rec.bigValue ?? ''),
        unitText: String(rec.unitText ?? ''),
        rightBadge: String(rec.rightBadge ?? ''),
        caption: String(rec.caption ?? ''),
        subMetricLabel: String(rec.subMetricLabel ?? ''),
        subMetricValue: String(rec.subMetricValue ?? ''),
        iconId: normalizeExplainIconId(rec.iconId, 'coins'),
      });
    } else if (kind === 'vs_compare') {
      out.push({
        id,
        kind: 'vs_compare',
        styleOverride,
        sectionLabel: String(rec.sectionLabel ?? ''),
        leftTag: String(rec.leftTag ?? ''),
        leftTitle: String(rec.leftTitle ?? ''),
        leftDesc: String(rec.leftDesc ?? ''),
        leftIconId: normalizeExplainIconId(rec.leftIconId, 'diagram_heat_basic'),
        centerBadge: String(rec.centerBadge ?? ''),
        rightTag: String(rec.rightTag ?? ''),
        rightTitle: String(rec.rightTitle ?? ''),
        rightDesc: String(rec.rightDesc ?? ''),
        rightIconId: normalizeExplainIconId(rec.rightIconId, 'diagram_heat_booster'),
      });
    } else if (kind === 'feature_grid') {
      const rawCards = Array.isArray(rec.cards) ? rec.cards : [];
      out.push({
        id,
        kind: 'feature_grid',
        styleOverride,
        sectionLabel: String(rec.sectionLabel ?? ''),
        cards: rawCards.slice(0, 4).map((c: any, idx: number) => ({
          id: String(c?.id || `${id}_c_${idx}`),
          iconId: normalizeExplainIconId(c?.iconId, 'sparkles'),
          tag: String(c?.tag ?? ''),
          title: String(c?.title ?? ''),
          desc: String(c?.desc ?? ''),
        })),
      });
    } else if (kind === 'step_flow') {
      const rawSteps = Array.isArray(rec.steps) ? rec.steps : [];
      out.push({
        id,
        kind: 'step_flow',
        styleOverride,
        sectionLabel: String(rec.sectionLabel ?? ''),
        steps: rawSteps.slice(0, 4).map((st: any, idx: number) => ({
          id: String(st?.id || `${id}_st_${idx}`),
          stepBadge: String(st?.stepBadge ?? ''),
          title: String(st?.title ?? ''),
          desc: String(st?.desc ?? ''),
          iconId: normalizeExplainIconId(st?.iconId, 'check_badge'),
        })),
      });
    } else if (kind === 'visual_spotlight') {
      const rawPins = Array.isArray(rec.callouts) ? rec.callouts : [];
      out.push({
        id,
        kind: 'visual_spotlight',
        styleOverride,
        modelCode: String(rec.modelCode ?? ''),
        imageUrl: String(rec.imageUrl ?? ''),
        spotlightBadge: String(rec.spotlightBadge ?? ''),
        spotlightTitle: String(rec.spotlightTitle ?? ''),
        spotlightDesc: String(rec.spotlightDesc ?? ''),
        callouts: rawPins.slice(0, 3).map((p: any, idx: number) => ({
          id: String(p?.id || `${id}_p_${idx}`),
          label: String(p?.label ?? ''),
          value: String(p?.value ?? ''),
          iconId: normalizeExplainIconId(p?.iconId, 'sparkles'),
        })),
      });
    } else if (kind === 'checklist_qa') {
      const rawRows = Array.isArray(rec.rows) ? rec.rows : [];
      out.push({
        id,
        kind: 'checklist_qa',
        styleOverride,
        mode: rec.mode === 'qa' ? 'qa' : 'checklist',
        sectionLabel: String(rec.sectionLabel ?? ''),
        rows: rawRows.slice(0, 4).map((r: any, idx: number) => ({
          id: String(r?.id || `${id}_r_${idx}`),
          titleOrQ: String(r?.titleOrQ ?? ''),
          detailOrA: String(r?.detailOrA ?? ''),
        })),
      });
    } else if (kind === 'poster_typography') {
      const validLayouts: ExplainTypoPosterLayout[] = [
        'impact_center',
        'swiss_left',
        'diagonal_shout',
        'notice_editorial',
      ];
      const validAccents: ExplainTypoAccentStyle[] = [
        'highlight_box',
        'brush_underline',
        'color_ink',
        'outline_pop',
      ];
      out.push({
        id,
        kind: 'poster_typography',
        styleOverride,
        typoLayout: validLayouts.includes(rec.typoLayout) ? rec.typoLayout : 'impact_center',
        accentStyle: validAccents.includes(rec.accentStyle) ? rec.accentStyle : 'highlight_box',
        topStamp: String(rec.topStamp ?? ''),
        line1: String(rec.line1 ?? ''),
        line2: String(rec.line2 ?? ''),
        line3: String(rec.line3 ?? ''),
        pillTags: Array.isArray(rec.pillTags)
          ? rec.pillTags.map(String).join(', ')
          : String(rec.pillTags ?? ''),
        bodyCopy: String(rec.bodyCopy ?? ''),
      });
    } else if (kind === 'free_visual_media') {
      const validVisLayouts: ExplainVisualMediaLayout[] = [
        'split_showcase',
        'hero_banner',
        'polaroid_collage',
        'full_visual_card',
      ];
      out.push({
        id,
        kind: 'free_visual_media',
        styleOverride,
        visualLayout: validVisLayouts.includes(rec.visualLayout)
          ? rec.visualLayout
          : 'split_showcase',
        imageUrl: String(rec.imageUrl ?? ''),
        modelCode: String(rec.modelCode ?? ''),
        aiImagePrompt: String(rec.aiImagePrompt ?? ''),
        badgeText: String(rec.badgeText ?? ''),
        headline: String(rec.headline ?? ''),
        caption: String(rec.caption ?? ''),
        specPills: Array.isArray(rec.specPills)
          ? rec.specPills.map(String).join(', ')
          : String(rec.specPills ?? ''),
      });
    } else if (kind === 'footer_wayfinding') {
      const ad = String(rec.arrowDir || 'none');
      const validArrows: ExplainArrowDir[] = ['none', 'up', 'down', 'left', 'right', 'up_right'];
      out.push({
        id,
        kind: 'footer_wayfinding',
        styleOverride,
        arrowDir: validArrows.includes(ad as ExplainArrowDir) ? (ad as ExplainArrowDir) : 'none',
        badgeText: String(rec.badgeText ?? ''),
        calloutText: String(rec.calloutText ?? ''),
        subNote: String(rec.subNote ?? ''),
      });
    }
  }

  return out;
}

/**
 * 아트보드 위에서 직접 텍스트 클릭 인라인 수정 시('block::<id>::<field>[::<idx>::<subField>]') 해당 블록만 정밀 갱신
 */
export function applyInlineEditToExplainBlocks(
  blocks: ExplainModularBlock[],
  encodedPath: string,
  nextVal: string
): ExplainModularBlock[] {
  if (!encodedPath.startsWith('block::')) return blocks;
  const parts = encodedPath.split('::');
  // ['block', blockId, prop, maybeIdx, maybeSubProp]
  const blockId = parts[1];
  const prop = parts[2];
  if (!blockId || !prop) return blocks;

  return blocks.map((blk) => {
    if (blk.id !== blockId) return blk;
    if (parts.length === 3) {
      return { ...blk, [prop]: nextVal } as ExplainModularBlock;
    }
    if (parts.length === 5) {
      const arrIdx = Number(parts[3]);
      const subProp = parts[4];
      const curArr = (blk as any)[prop];
      if (Array.isArray(curArr) && Number.isInteger(arrIdx) && curArr[arrIdx]) {
        const nextArr = curArr.map((el: any, i: number) =>
          i === arrIdx ? { ...el, [subProp]: nextVal } : el
        );
        return { ...blk, [prop]: nextArr } as ExplainModularBlock;
      }
    }
    return blk;
  });
}

/**
 * 블록별 개별 서체·크기·굵기·색상 오버라이드를 CSS 스타일 객체로 변환
 */
export function resolveBlockTextStyle(
  ov: ExplainBlockStyleOverride | undefined,
  role: 'title' | 'body',
  baseSizePx: number,
  fallbackColor: string,
  defaultFontFamily?: string,
  defaultWeight = 900
): React.CSSProperties {
  const pct =
    role === 'title' ? (ov?.titleSizePct ?? 100) : (ov?.bodySizePct ?? 100);
  const finalPx = Math.max(10, Math.round((baseSizePx * pct) / 100));
  const fm = ov?.fontId ? getPopFontMetaById(ov.fontId) : null;
  const weight = ov?.weight ?? defaultWeight;
  return {
    fontFamily: fm ? fm.cssFamily : defaultFontFamily,
    fontSize: `${finalPx}px`,
    fontWeight: weight,
    color: ov?.textHex || fallbackColor,
    WebkitTextStroke:
      fm?.singleWeight && weight >= 850 ? '0.55px currentColor' : undefined,
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   스마트 벡터 도해 & 가전·혜택·동선 아이콘 렌더러 (고정 텍스트 0% · 100% 순수 조형 SVG)
   ═══════════════════════════════════════════════════════════════════════════ */
export const ExplainDirectionArrowSvg: React.FC<{
  dir: ExplainArrowDir;
  accent: string;
  sizePx?: number;
}> = ({ dir, accent, sizePx = 46 }) => {
  if (!dir || dir === 'none') return null;
  const deg =
    dir === 'up'
      ? 0
      : dir === 'up_right'
      ? 45
      : dir === 'right'
      ? 90
      : dir === 'down'
      ? 180
      : -90;
  const fg = ensureReadableTextOnBg('#FFFFFF', accent, 4.2);
  return (
    <div
      aria-hidden="true"
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        borderRadius: '14px',
        background: accent,
        color: fg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 6px 16px rgba(15,23,42,0.18)',
      }}
    >
      <svg
        viewBox="0 0 36 36"
        style={{
          width: `${Math.round(sizePx * 0.62)}px`,
          height: `${Math.round(sizePx * 0.62)}px`,
          transform: `rotate(${deg}deg)`,
        }}
      >
        <path
          d="M 18 5 L 30 17 L 23 17 L 23 31 L 13 31 L 13 17 L 6 17 Z"
          fill={fg}
        />
      </svg>
    </div>
  );
};

export const ExplainVectorGraphic: React.FC<{
  iconId: ExplainVectorIconId;
  accent: string;
  ink?: string;
  dark?: boolean;
  sizePx?: number;
}> = ({ iconId, accent, ink = '#0F172A', dark = false, sizePx = 44 }) => {
  if (!iconId || iconId === 'none') return null;

  const safeAccent = accent || '#E60012';
  const mutedStroke = dark ? '#64748B' : '#94A3B8';
  const softFill = dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)';

  // 1) 6종 와이드 단면 기술 도해 (SVG 텍스트 0% — 순수 엔지니어링 벡터 일러스트)
  if (iconId.startsWith('diagram_')) {
    const h = Math.max(88, Math.round(sizePx * 2.35));
    const w = Math.round(h * 1.88);

    if (iconId === 'diagram_heat_booster') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 96"
          style={{ width: `${w}px`, height: `${h}px`, flexShrink: 0 }}
        >
          <rect x="4" y="6" width="172" height="84" rx="14" fill={softFill} stroke={safeAccent} strokeOpacity="0.35" strokeWidth="1.6" />
          {/* 메인 열교환 핀 코일 */}
          <rect x="26" y="18" width="48" height="60" rx="8" fill={dark ? '#1E293B' : '#FFFFFF'} stroke={ink} strokeWidth="2" />
          {[26, 34, 42, 50, 58, 66].map((yy) => (
            <line key={yy} x1="32" y1={yy} x2="68" y2={yy} stroke={mutedStroke} strokeWidth="2.2" strokeLinecap="round" />
          ))}
          {/* 우측 부스터 예열 열교환 코일 (핵심 강조!) */}
          <rect x="92" y="16" width="44" height="64" rx="9" fill={safeAccent} fillOpacity="0.16" stroke={safeAccent} strokeWidth="2.6" />
          {[25, 34, 43, 52, 61, 70].map((yy) => (
            <line key={yy} x1="99" y1={yy} x2="129" y2={yy} stroke={safeAccent} strokeWidth="2.8" strokeLinecap="round" />
          ))}
          {/* 고속 듀얼 열풍 화살표 */}
          <path d="M 10 34 L 164 34" stroke={safeAccent} strokeWidth="3" strokeDasharray="5 3" strokeLinecap="round" />
          <path d="M 156 27 L 167 34 L 156 41" fill="none" stroke={safeAccent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 10 62 L 164 62" stroke={safeAccent} strokeWidth="3" strokeDasharray="5 3" strokeLinecap="round" />
          <path d="M 156 55 L 167 62 L 156 69" fill="none" stroke={safeAccent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="83" cy="48" r="7" fill={safeAccent} />
          <path d="M 80 48 L 86 48 M 83 45 L 83 51" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    }

    if (iconId === 'diagram_heat_basic') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 96"
          style={{ width: `${w}px`, height: `${h}px`, flexShrink: 0 }}
        >
          <rect x="4" y="6" width="172" height="84" rx="14" fill={softFill} stroke={mutedStroke} strokeOpacity="0.4" strokeWidth="1.5" />
          {/* 단일 코일만 존재 + 우측 빈 슬롯 점선 */}
          <rect x="30" y="20" width="48" height="56" rx="8" fill={dark ? '#1E293B' : '#FFFFFF'} stroke={mutedStroke} strokeWidth="2" />
          {[28, 37, 46, 55, 64].map((yy) => (
            <line key={yy} x1="36" y1={yy} x2="72" y2={yy} stroke={mutedStroke} strokeWidth="2.2" strokeLinecap="round" />
          ))}
          <rect x="96" y="22" width="42" height="52" rx="8" fill="none" stroke={mutedStroke} strokeDasharray="4 4" strokeWidth="1.8" />
          <path d="M 14 48 L 154 48" stroke={mutedStroke} strokeWidth="2.2" strokeDasharray="3 5" strokeLinecap="round" />
          <path d="M 147 42 L 156 48 L 147 54" fill="none" stroke={mutedStroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    if (iconId === 'diagram_nodrill_slim') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 96"
          style={{ width: `${w}px`, height: `${h}px`, flexShrink: 0 }}
        >
          <rect x="4" y="6" width="172" height="84" rx="14" fill={softFill} stroke={safeAccent} strokeOpacity="0.35" strokeWidth="1.6" />
          {/* 무손상 아트월 벽면 + 중앙 매립 박스 체결 + 초밀착 TV */}
          <rect x="28" y="14" width="24" height="68" rx="4" fill={mutedStroke} fillOpacity="0.35" />
          <rect x="34" y="36" width="18" height="24" rx="3" fill={safeAccent} />
          <rect x="53" y="24" width="9" height="48" rx="3" fill={safeAccent} />
          <rect x="64" y="16" width="11" height="64" rx="3" fill={ink} />
          {/* 초밀착 체크 서클 */}
          <circle cx="126" cy="48" r="20" fill={safeAccent} fillOpacity="0.15" stroke={safeAccent} strokeWidth="2.5" />
          <path d="M 117 48 L 124 55 L 136 41" fill="none" stroke={safeAccent} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    if (iconId === 'diagram_drill_hole') {
      const danger = '#EF4444';
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 96"
          style={{ width: `${w}px`, height: `${h}px`, flexShrink: 0 }}
        >
          <rect x="4" y="6" width="172" height="84" rx="14" fill={softFill} stroke={danger} strokeOpacity="0.35" strokeWidth="1.6" />
          <rect x="26" y="14" width="24" height="68" rx="4" fill={mutedStroke} fillOpacity="0.35" />
          {/* 타공 구멍 & 크랙 */}
          <circle cx="50" cy="28" r="5.5" fill={danger} />
          <circle cx="50" cy="68" r="5.5" fill={danger} />
          <path d="M 50 28 L 38 19 M 50 28 L 41 37 M 50 68 L 39 77" stroke={danger} strokeWidth="2" />
          {/* 앞으로 들뜬 브라켓 + TV */}
          <rect x="62" y="26" width="18" height="44" rx="3" fill={mutedStroke} />
          <rect x="85" y="16" width="11" height="64" rx="3" fill={ink} opacity="0.7" />
          <circle cx="134" cy="48" r="18" fill={danger} fillOpacity="0.14" stroke={danger} strokeWidth="2.4" />
          <path d="M 127 41 L 141 55 M 141 41 L 127 55" stroke={danger} strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    }

    if (iconId === 'diagram_faucet_slim') {
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 96"
          style={{ width: `${w}px`, height: `${h}px`, flexShrink: 0 }}
        >
          <rect x="4" y="6" width="172" height="84" rx="14" fill={softFill} stroke={safeAccent} strokeOpacity="0.35" strokeWidth="1.6" />
          <rect x="22" y="14" width="18" height="68" rx="3" fill={mutedStroke} fillOpacity="0.38" />
          {/* 초밀착 하향 슬림수전 + 바싹 붙은 세탁건조기 */}
          <rect x="40" y="28" width="12" height="24" rx="4" fill={safeAccent} />
          <rect x="56" y="16" width="68" height="66" rx="10" fill={dark ? '#1E293B' : '#FFFFFF'} stroke={safeAccent} strokeWidth="2.6" />
          <circle cx="90" cy="52" r="18" fill="none" stroke={safeAccent} strokeWidth="2.4" />
          <path d="M 140 48 L 150 56 L 164 38" fill="none" stroke={safeAccent} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    // diagram_faucet_out
    const danger = '#EF4444';
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 180 96"
        style={{ width: `${w}px`, height: `${h}px`, flexShrink: 0 }}
      >
        <rect x="4" y="6" width="172" height="84" rx="14" fill={softFill} stroke={danger} strokeOpacity="0.35" strokeWidth="1.6" />
        <rect x="18" y="14" width="18" height="68" rx="3" fill={mutedStroke} fillOpacity="0.38" />
        {/* 길게 튀어나온 수전 + 앞으로 밀려난 세탁기 */}
        <rect x="36" y="28" width="38" height="10" rx="3" fill={danger} />
        <rect x="64" y="36" width="10" height="14" rx="3" fill={danger} />
        <path d="M 38 60 L 76 60" stroke={danger} strokeWidth="2.2" strokeDasharray="3 3" />
        <rect x="82" y="16" width="66" height="66" rx="10" fill={dark ? '#1E293B' : '#FFFFFF'} stroke={danger} strokeDasharray="5 3" strokeWidth="2.4" />
        <circle cx="115" cy="52" r="17" fill="none" stroke={mutedStroke} strokeWidth="2.2" />
      </svg>
    );
  }

  // 2) 20종 정밀 듀오톤 벡터 아이콘 배지
  const boxBg = dark ? 'rgba(255,255,255,0.09)' : `${safeAccent}16`;
  const strokeCol = ensureReadableTextOnBg(
    safeAccent,
    dark ? '#182030' : '#FFFFFF',
    3.2
  );

  const renderGlyph = () => {
    switch (iconId) {
      case 'bolt':
        return <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" fill={strokeCol} />;
      case 'wind':
        return (
          <path
            d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8a2.5 2.5 0 1 0-2.5 2.5"
            fill="none"
            stroke={strokeCol}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        );
      case 'droplet':
        return (
          <path
            d="M12 2.5C12 2.5 5 10 5 14.8a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5z"
            fill={strokeCol}
            fillOpacity="0.22"
            stroke={strokeCol}
            strokeWidth="2.2"
          />
        );
      case 'thermometer':
        return (
          <>
            <path
              d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0z"
              fill="none"
              stroke={strokeCol}
              strokeWidth="2.2"
            />
            <circle cx="12" cy="17.5" r="2" fill={strokeCol} />
          </>
        );
      case 'shield_check':
        return (
          <>
            <path
              d="M12 2.5l8 3.5v5.5c0 5-3.4 9.3-8 10.5-4.6-1.2-8-5.5-8-10.5V6l8-3.5z"
              fill={strokeCol}
              fillOpacity="0.16"
              stroke={strokeCol}
              strokeWidth="2.1"
            />
            <path
              d="M8.5 12.2l2.4 2.4 4.8-4.8"
              fill="none"
              stroke={strokeCol}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );
      case 'cpu':
        return (
          <>
            <rect x="6" y="6" width="12" height="12" rx="2.5" fill={strokeCol} fillOpacity="0.18" stroke={strokeCol} strokeWidth="2.1" />
            <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill={strokeCol} />
            <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" stroke={strokeCol} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'volume_clear':
        return (
          <path
            d="M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.8a9 9 0 0 1 0 12.4"
            fill="none"
            stroke={strokeCol}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'maximize':
        return (
          <path
            d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5M15 9l6-6M9 15l-6 6"
            fill="none"
            stroke={strokeCol}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'leaf':
        return (
          <path
            d="M19 4c-7 0-13 4-13 11 0 2 1 4 3 5 7 0 12-5 12-13V4h-2zM6 19l8-8"
            fill={strokeCol}
            fillOpacity="0.16"
            stroke={strokeCol}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'coins':
        return (
          <>
            <ellipse cx="11" cy="7" rx="6.5" ry="3" fill={strokeCol} fillOpacity="0.22" stroke={strokeCol} strokeWidth="2.1" />
            <path d="M4.5 7v5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3V7M4.5 12v5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3v-5" fill="none" stroke={strokeCol} strokeWidth="2.1" />
          </>
        );
      case 'gift':
        return (
          <path
            d="M20 12v8H4v-8M2 7h20v5H2V7zM12 20V7M12 7H8.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h3.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"
            fill="none"
            stroke={strokeCol}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'truck':
        return (
          <>
            <path d="M2 6h12v10H2zM14 9h4l3 3v4h-7V9z" fill={strokeCol} fillOpacity="0.15" stroke={strokeCol} strokeWidth="2.1" strokeLinejoin="round" />
            <circle cx="6.5" cy="17.5" r="2.2" fill={strokeCol} />
            <circle cx="17.5" cy="17.5" r="2.2" fill={strokeCol} />
          </>
        );
      case 'wrench':
        return (
          <path
            d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L4 17l3 3 4.9-4.9a4.5 4.5 0 0 0 5.8-5.8l-2.5 2.5-2.5-2.5 2-3z"
            fill={strokeCol}
            fillOpacity="0.18"
            stroke={strokeCol}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        );
      case 'hand_touch':
        return (
          <path
            d="M11 11V5.5a1.5 1.5 0 0 1 3 0V11m0-2.5a1.5 1.5 0 0 1 3 0V12m0-1.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7l-2.3-3.3a1.5 1.5 0 0 1 2.3-1.9L9 14.5V11"
            fill="none"
            stroke={strokeCol}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'award':
        return (
          <>
            <circle cx="12" cy="9" r="6" fill={strokeCol} fillOpacity="0.2" stroke={strokeCol} strokeWidth="2.2" />
            <path d="M8.5 14.2L7 22l5-2.6L17 22l-1.5-7.8" fill="none" stroke={strokeCol} strokeWidth="2.2" strokeLinejoin="round" />
          </>
        );
      case 'clock':
        return (
          <>
            <circle cx="12" cy="12" r="9" fill={strokeCol} fillOpacity="0.14" stroke={strokeCol} strokeWidth="2.2" />
            <path d="M12 7v5l3.5 2" fill="none" stroke={strokeCol} strokeWidth="2.3" strokeLinecap="round" />
          </>
        );
      case 'check_badge':
        return (
          <>
            <circle cx="12" cy="12" r="9" fill={strokeCol} fillOpacity="0.16" stroke={strokeCol} strokeWidth="2.2" />
            <path d="M8.2 12.3l2.5 2.6 5.2-5.4" fill="none" stroke={strokeCol} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'compass':
        return (
          <>
            <circle cx="12" cy="12" r="9" fill="none" stroke={strokeCol} strokeWidth="2.1" />
            <polygon points="16.2,7.8 13.8,13.8 7.8,16.2 10.2,10.2" fill={strokeCol} />
          </>
        );
      case 'chat_qa':
        return (
          <path
            d="M20 14a3 3 0 0 1-3 3H8l-4 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8z"
            fill={strokeCol}
            fillOpacity="0.18"
            stroke={strokeCol}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        );
      case 'sparkles':
      default:
        return (
          <path
            d="M12 2l2.1 5.9L20 10l-5.9 2.1L12 18l-2.1-5.9L4 10l5.9-2.1L12 2zM19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z"
            fill={strokeCol}
          />
        );
    }
  };

  return (
    <div
      aria-hidden="true"
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        borderRadius: `${Math.round(sizePx * 0.32)}px`,
        background: boxBg,
        border: `1.5px solid ${isDarkHexColor(safeAccent) ? safeAccent : `${safeAccent}44`}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg
        viewBox="0 0 24 24"
        style={{
          width: `${Math.round(sizePx * 0.56)}px`,
          height: `${Math.round(sizePx * 0.56)}px`,
        }}
      >
        {renderGlyph()}
      </svg>
    </div>
  );
};
