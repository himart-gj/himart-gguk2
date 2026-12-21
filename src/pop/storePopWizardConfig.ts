import {
  POP_PRIMARY_CATEGORIES,
  PopPrimaryCategory,
  PopPrimaryCategoryMeta,
} from './storePopIspConfig';
import {
  applyInlineEditToExplainBlocks,
  createInitialExplainModularBlocks,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import { syncSolutionWithModularBlocks } from './storePopExplainAiDirector';
import { PopColorSlotKey, PopSectorKey } from './storePopPaletteAndTypo';
import {
  CustomPopRenderKind,
  CustomPopTemplateDef,
  resolvePrimaryCategoryForSpec,
  STORE_POP_FORMAT_OPTIONS,
  StorePopFormat,
  StorePopMasterKind,
  StorePopSpec,
  SubVariantKind,
} from './storePopStudioConfig';

export type PopWizardStepKey =
  | 'type_design_color'
  | 'model_spec_price'
  | 'benefit_calc'
  | 'copy_font_freetext'
  | 'paper_output';

export interface PopWizardStepMeta {
  key: PopWizardStepKey;
  stepNum: number;
  shortTitle: string;
  fullTitle: string;
}

export function getCategoryMeta(cat: PopPrimaryCategory): PopPrimaryCategoryMeta {
  return POP_PRIMARY_CATEGORIES.find((c) => c.id === cat) || POP_PRIMARY_CATEGORIES[0];
}

/**
 * 선택한 7대 유형에 따라 꼭 필요한 단계만 순서대로 구성
 */
export function getWizardStepsForCategory(cat: PopPrimaryCategory): PopWizardStepMeta[] {
  if (cat === 'cutting') {
    return [
      { key: 'type_design_color', stepNum: 1, shortTitle: '디자인·색상', fullTitle: '1단계 · 커팅 10스타일 및 색상 선택' },
      { key: 'copy_font_freetext', stepNum: 2, shortTitle: '문구·글꼴', fullTitle: '2단계 · 커팅 문구 · 인기 글꼴 · 칸별 구성' },
      { key: 'paper_output', stepNum: 3, shortTitle: '분할·인쇄', fullTitle: '3단계 · A4/A3 4·6분할 규격 및 인쇄' },
    ];
  }

  if (cat === 'explain') {
    return [
      { key: 'type_design_color', stepNum: 1, shortTitle: 'AI조립·색상', fullTitle: '1단계 · AI 황금비율 조립 · 참고사진 분석 · 색상' },
      { key: 'copy_font_freetext', stepNum: 2, shortTitle: '블록수정·글꼴', fullTitle: '2단계 · 조립 블록별 개별 수정 · 글꼴 · 자유 텍스트' },
      { key: 'paper_output', stepNum: 3, shortTitle: '크기·방향·인쇄', fullTitle: '3단계 · 용지 크기 · 세로/가로 방향 및 인쇄' },
    ];
  }
  if (cat === 'compare') {
    return [
      { key: 'type_design_color', stepNum: 1, shortTitle: '스타일·색상', fullTitle: '1단계 · 비교표 6스타일 및 색상 선택' },
      { key: 'model_spec_price', stepNum: 2, shortTitle: 'AI모델·스펙표', fullTitle: '2단계 · 순위별 AI 스펙표 자동 완성 및 가격' },
      { key: 'copy_font_freetext', stepNum: 3, shortTitle: '문구·글꼴', fullTitle: '3단계 · 제목·추천문구 · 글꼴 · 자유 텍스트' },
      { key: 'paper_output', stepNum: 4, shortTitle: '크기·출력', fullTitle: '4단계 · 용지 크기 · 커팅 세트 연동 · 출력' },
    ];
  }
  return [
    { key: 'type_design_color', stepNum: 1, shortTitle: '디자인·색상', fullTitle: '1단계 · 유형 · 디자인 시안 · AI 색상' },
    { key: 'model_spec_price', stepNum: 2, shortTitle: 'AI모델·가격', fullTitle: '2단계 · AI 모델 누끼 · 스펙 · 기본가 입력' },
    { key: 'benefit_calc', stepNum: 3, shortTitle: '혜택 자동계산', fullTitle: '3단계 · 할인 · 카드 · 구독플러스 혜택 계산' },
    { key: 'copy_font_freetext', stepNum: 4, shortTitle: '문구·글꼴', fullTitle: '4단계 · AI 맞춤 문구 · 인기 글꼴 · 자유 텍스트' },
    { key: 'paper_output', stepNum: 5, shortTitle: '크기·출력', fullTitle: '5단계 · 용지 크기 및 인쇄 · 영상 출력' },
  ];
}

export interface CategoryDesignOption {
  id: string;
  groupLabel: string;
  tpl: StorePopMasterKind;
  variant: SubVariantKind;
  title: string;
  badge: string;
  desc: string;
  isCustom?: boolean;
  customRenderKind?: CustomPopRenderKind;
}

export function doesCustomTemplateMatchCategory(
  ct: CustomPopTemplateDef,
  cat: PopPrimaryCategory
): boolean {
  if (!ct || !ct.id) return false;
  if (Array.isArray(ct.targetCategories) && ct.targetCategories.length > 0) {
    return ct.targetCategories.includes(cat);
  }
  if (cat === 'cutting') {
    return ct.tpl === 'edge_cutting' || ct.renderKind === 'cutting_diecut';
  }
  if (cat === 'explain') {
    return ct.tpl === 'solution_exp' || ct.renderKind === 'explain_canvas';
  }
  if (cat === 'compare') {
    return ct.tpl === 'compare_best3';
  }
  if (cat === 'hybrid_combo') {
    return ct.tpl === 'hybrid_combo';
  }
  if (cat === 'mixed_set') {
    return ct.tpl === 'mixed_set';
  }

  if (cat === 'general_set' || cat === 'sub_set') {
    return ct.tpl === 'package';
  }
  return (
    ct.tpl === 'everyday' ||
    ct.tpl === 'limited' ||
    ct.tpl === 'display' ||
    ct.tpl === 'dock_hand'
  );
}

export function getMergedDesignsForPrimaryCategory(
  cat: PopPrimaryCategory,
  customTemplates: readonly CustomPopTemplateDef[] = []
): CategoryDesignOption[] {
  const builtins = getDesignsForPrimaryCategory(cat);
  if (!customTemplates || customTemplates.length === 0) return builtins;
  const matched = customTemplates
    .filter((ct) => doesCustomTemplateMatchCategory(ct, cat))
    .slice()
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .map<CategoryDesignOption>((ct) => ({
      id: ct.id,
      groupLabel: '★ 내가 창조한 AI · 커스텀 시안',
      tpl: ct.tpl,
      variant: ct.id,
      title: ct.title,
      badge: ct.badge || 'AI 창조 시안',
      desc: ct.desc || '나노 바나나 AI로 직접 창조한 매장 전용 시안',
      isCustom: true,
      customRenderKind: ct.renderKind,
    }));
  return [...matched, ...builtins];
}

/**
 * 손글씨(마카 인쇄 / 코팅 수기 빈칸 전환) 지원 시안인지 판별
 */
export function isHandwritingDockVariant(v?: SubVariantKind | null): boolean {
  return v === 'B' || v === 'C' || v === 'D' || v === 'E';
}

/**
 * 7대 유형별로 모든 카테고리 & 서브그룹이 완벽한 짝수(Even)로 구성된 디자인 카탈로그
 * - 일반 단품: 18종 (6 + 6 + 6)
 * - 구독 단품: 10종 (4 + 6)
 * - 일반 세트: 6종
 * - 구독 세트: 6종
 * - 비교표: 6종
 * - 커팅: 10종 (+4 파격 추가)
 * - 설명형: 4종
 */
export function getDesignsForPrimaryCategory(cat: PopPrimaryCategory): CategoryDesignOption[] {
  if (cat === 'general_single') {
    return [
      // 그룹 1: 주력 · 파격 쇼카드 (6종 짝수)
      { id: 'gs_ev_a', groupLabel: '주력 · 파격 쇼카드', tpl: 'everyday', variant: 'A', badge: '무박스 키아트', title: '스위스 갤러리 포스터', desc: '초대형 타이틀 + 실사 누끼 + 오픈 행사가' },
      { id: 'gs_ev_d', groupLabel: '주력 · 파격 쇼카드', tpl: 'everyday', variant: 'D', badge: '아치 쇼윈도', title: '투톤 아치 쇼윈도', desc: '부드러운 아치 무대와 절취선 가격 티켓' },
      { id: 'gs_ev_e', groupLabel: '주력 · 파격 쇼카드', tpl: 'everyday', variant: 'E', badge: 'NEW · 보그 화보', title: '보그 매거진 에디토리얼 커버', desc: '마스트헤드 위 실사 오버랩 & 코너 가격 스탬프' },
      { id: 'gs_ev_f', groupLabel: '주력 · 파격 쇼카드', tpl: 'everyday', variant: 'F', badge: 'NEW · 브루탈리즘', title: '사선 스플릿 네오 브루탈 그리드', desc: '굵은 키라인 + 45도 사선 무대 + 하이패션 티켓' },
      { id: 'gs_ev_b', groupLabel: '주력 · 파격 쇼카드', tpl: 'everyday', variant: 'B', badge: '컬러블록', title: '투톤 컬러블록 쇼카드', desc: '진한 상단 헤더와 하단 행사가 데크' },
      { id: 'gs_ev_c', groupLabel: '주력 · 파격 쇼카드', tpl: 'everyday', variant: 'C', badge: '센터 배너', title: '센터 포커스 시그니처', desc: '중앙 집중 타이틀과 하단 프라이스 독' },

      // 그룹 2: 특가 · 진열보증 (6종 짝수)
      { id: 'gs_lm_b', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'B', badge: 'VIP 바우처', title: '타공 VIP 바우처 티켓', desc: '좌측 수직 스파인과 바코드 특가 티켓' },
      { id: 'gs_lm_a', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'A', badge: '도어버스터', title: '메가 도어버스터 특가', desc: '상단 한정수량 바와 하단 강렬한 가격 볼트' },
      { id: 'gs_lm_e', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'E', badge: 'NEW · 핀조명 옥션', title: '더블 스포트라이트 VIP 옥션', desc: '양측 극장 핀조명 무대와 골드 경매 패들 가격표' },
      { id: 'gs_lm_f', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'F', badge: 'NEW · 코믹 붐', title: '팝아트 하프톤 코믹 붐 포스터', desc: '하프톤 망점 + 만화 액션 프레임 + 폭발 스타 가격' },
      { id: 'gs_dp_c', groupLabel: '특가 · 진열보증', tpl: 'display', variant: 'C', badge: '진열 보증서', title: '진열정품 골드 보증서', desc: '전시 정품 신뢰감과 특별 인하가 동시 강조' },
      { id: 'gs_dp_d', groupLabel: '특가 · 진열보증', tpl: 'display', variant: 'D', badge: '3단 인하', title: '계단식 프라이스 드롭', desc: '출고가 → 인하 → 최종가 계단식 비교' },

      // 그룹 3: 가격표 도크 · 파격 손글씨 (6종 짝수)
      { id: 'gs_dh_a', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'A', badge: 'ESL 밀착 도크', title: '전자가격표 옆 올인원 도크', desc: '가격표 옆 1장으로 핵심장점+체감가 통합' },
      { id: 'gs_dh_f', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'F', badge: 'NEW · 자이언트 행택', title: '백화점 자이언트 행택 프라이스 태그', desc: '금속 아일렛 홀과 사선 코너 리본이 달린 명품 행택' },
      { id: 'gs_dh_b', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'B', badge: '입체 타일 마카', title: '입체 낱글자 타일 손글씨', desc: '[단][독][특][가] 타일 + 유성매직/수기 빈칸 전환' },
      { id: 'gs_dh_c', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'C', badge: '선버스트 손글씨', title: '선버스트 두 줄 단독특가', desc: '방사형 선버스트 헤더와 대형 마카 특가 보드' },
      { id: 'gs_dh_d', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'D', badge: 'NEW · 칠판 네온초크', title: '칠판 초크아트 & 형광 네온마카', desc: '다크 칠판 보드 위 형광 네온 마카와 별 스탬프 발광' },
      { id: 'gs_dh_e', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'E', badge: 'NEW · 팝아트 스플래시', title: '코믹 스플래시 & 노트 마카 보드', desc: '지그재그 폭발 헤더와 기울어진 스프링 노트 형광 특가' },
    ];
  }

  if (cat === 'sub_single') {
    return [
      // 그룹 1: 구독 메인 · 파격 쇼카드 (4종 짝수)
      { id: 'ss_ev_a', groupLabel: '구독 메인 · 파격 쇼카드', tpl: 'everyday', variant: 'A', badge: '구독 키아트', title: '무박스 구독 갤러리 쇼카드', desc: '36·60개월 월 체감 구독료가 시원하게 꽂히는 포스터' },
      { id: 'ss_ev_d', groupLabel: '구독 메인 · 파격 쇼카드', tpl: 'everyday', variant: 'D', badge: '구독 쇼윈도', title: '아치 쇼윈도 구독 티켓', desc: '무상케어 스펙과 월 체감가를 담은 아치형 쇼카드' },
      { id: 'ss_ev_e', groupLabel: '구독 메인 · 파격 쇼카드', tpl: 'everyday', variant: 'E', badge: 'NEW · 구독 매거진', title: '보그 에디토리얼 구독 커버', desc: '잡지 표지형 실사 오버랩과 감각적인 월 구독 스탬프' },
      { id: 'ss_ev_f', groupLabel: '구독 메인 · 파격 쇼카드', tpl: 'everyday', variant: 'F', badge: 'NEW · 브루탈 구독', title: '사선 스플릿 브루탈 구독 그리드', desc: '45도 사선 무대와 고대비 월 구독료 티켓 블록' },

      // 그룹 2: 구독 특가 · 도크 · 손글씨 (6종 짝수)
      { id: 'ss_lm_b', groupLabel: '구독 특가 · 도크 · 손글씨', tpl: 'limited', variant: 'B', badge: '구독 바우처', title: 'VIP 구독 혜택 바우처', desc: '제휴카드·구독플러스 결합 월 체감가 바우처' },
      { id: 'ss_lm_e', groupLabel: '구독 특가 · 도크 · 손글씨', tpl: 'limited', variant: 'E', badge: 'NEW · 핀조명 구독', title: '더블 스포트라이트 구독 스테이지', desc: '극장 핀조명 아래 월 체감 구독료가 빛나는 무대' },
      { id: 'ss_dh_a', groupLabel: '구독 특가 · 도크 · 손글씨', tpl: 'dock_hand', variant: 'A', badge: 'ESL 구독 도크', title: '전자가격표 옆 구독 밀착 도크', desc: '전자가격표 옆에 월 구독 체감가를 직관적으로 매칭' },
      { id: 'ss_dh_f', groupLabel: '구독 특가 · 도크 · 손글씨', tpl: 'dock_hand', variant: 'F', badge: 'NEW · 행택 구독태그', title: '자이언트 행택 리본 구독 태그', desc: '아일렛 홀과 사선 코너 리본이 돋보이는 구독 행택' },
      { id: 'ss_dh_d', groupLabel: '구독 특가 · 도크 · 손글씨', tpl: 'dock_hand', variant: 'D', badge: 'NEW · 칠판 네온구독', title: '칠판 네온마카 월 구독 보드', desc: '다크 칠판 위 형광 네온 펜으로 적힌 월 체감 구독가' },
      { id: 'ss_dh_e', groupLabel: '구독 특가 · 도크 · 손글씨', tpl: 'dock_hand', variant: 'E', badge: 'NEW · 스플래시 구독', title: '팝아트 노트 마카 구독 보드', desc: '지그재그 팝업 헤더와 형광 하이라이트 구독 체감가' },
    ];
  }

  if (cat === 'general_set') {
    return [
      { id: 'gset_a', groupLabel: '다품목 일시불 세트 (6종)', tpl: 'package', variant: 'A', badge: '파노라마 쇼룸', title: '플래그십 다품목 쇼룸 세트', desc: '실제 가전 비율대로 정렬된 다품목 무대와 세트 혜택가' },
      { id: 'gset_c', groupLabel: '다품목 일시불 세트 (6종)', tpl: 'package', variant: 'C', badge: '빅카피 매거진', title: '대화형 빅카피 세트 포스터', desc: '"이 모든 걸 다 해도 요 금액" 잡지 표지형 세트 보드' },
      { id: 'gset_b', groupLabel: '다품목 일시불 세트 (6종)', tpl: 'package', variant: 'B', badge: '컬러월 쇼룸', title: '혼수 · 입주 공간맞춤 세트', desc: '품목 구성 칩과 합산 할인 폭을 깔끔하게 정리한 보드' },
      { id: 'gset_d', groupLabel: '다품목 일시불 세트 (6종)', tpl: 'package', variant: 'D', badge: '결합 스포트라이트', title: '주력 세트 + 추가 결합 강조형', desc: '메인 세트 옆 추가 결합 혜택을 원형 스포트라이트로 부각' },
      { id: 'gset_e', groupLabel: '다품목 일시불 세트 (6종)', tpl: 'package', variant: 'E', badge: 'NEW · 벤토 룩북', title: '건축 벤토 그리드 & 영수증 룩북', desc: '모던 벤토 그리드 무대와 인보이스 티켓형 합산 혜택가' },
      { id: 'gset_f', groupLabel: '다품목 일시불 세트 (6종)', tpl: 'package', variant: 'F', badge: 'NEW · 시어터 갈라', title: '로얄 더블아치 커튼콜 갈라 세트', desc: '골드 더블 아치 쇼룸과 리본 메달리온 혼수·입주 갈라 보드' },
    ];
  }

  if (cat === 'sub_set') {
    return [
      { id: 'sset_a', groupLabel: '다품목 구독 세트 (6종)', tpl: 'package', variant: 'A', badge: '구독 파노라마', title: '다품목 구독 파노라마 쇼룸', desc: '품목별 36·60개월 구독 무대와 월 통합 체감가 볼트' },
      { id: 'sset_b', groupLabel: '다품목 구독 세트 (6종)', tpl: 'package', variant: 'B', badge: '구간별 혼합구독', title: '36·60개월 구간 체감 구독 보드', desc: '1~36개월 / 37~60개월 구간별 월 체감가와 구독플러스 상세' },
      { id: 'sset_c', groupLabel: '다품목 구독 세트 (6종)', tpl: 'package', variant: 'C', badge: '구독 빅카피', title: '구독 다 해도 매월 이 금액!', desc: '초기 목돈 ZERO 대화형 카피와 월 체감가 대형 숫자 강조' },
      { id: 'sset_d', groupLabel: '다품목 구독 세트 (6종)', tpl: 'package', variant: 'D', badge: '+0원 소형 결합', title: '본품 구독 + 추가 품목 스포트라이트', desc: '주력 가전 구독 시 인기 추가 가전 결합 스포트라이트' },
      { id: 'sset_e', groupLabel: '다품목 구독 세트 (6종)', tpl: 'package', variant: 'E', badge: 'NEW · 벤토 구독룩북', title: '벤토 그리드 & 인보이스 구독 패키지', desc: '모던 벤토 쇼룸과 영수증 요약형 월 체감 구독 티켓' },
      { id: 'sset_f', groupLabel: '다품목 구독 세트 (6종)', tpl: 'package', variant: 'F', badge: 'NEW · 갈라 구독세트', title: '더블아치 커튼콜 VIP 구독 갈라', desc: '골드 더블 아치 무대와 리본 메달리온 월 통합 구독 보드' },
    ];
  }

  if (cat === 'mixed_set') {
    return [
      // 그룹 1: 한 무대 통합 혼합 세트 쇼룸 (2종 짝수)
      { id: 'mset_a', groupLabel: '한 무대 통합 혼합 세트 쇼룸', tpl: 'mixed_set', variant: 'A', badge: '혼합 파노라마', title: '플래그십 한 무대 혼합 파노라마 쇼룸', desc: '일반구매 가전과 무상케어 구독 가전을 한 쇼룸 무대에 나란히 세우고 패키지 통합 혜택가로 제안' },
      { id: 'mset_b', groupLabel: '한 무대 통합 혼합 세트 쇼룸', tpl: 'mixed_set', variant: 'B', badge: '빅카피 매거진', title: '대화형 빅카피 에디토리얼 혼합 세트', desc: '"목돈 가전은 특가로, 케어 가전은 구독으로!" 한눈에 꽂히는 잡지 커버형 혼합 세트 포스터' },

      // 그룹 2: 벤토 영수증 & +0원 결합 패키지 (2종 짝수)
      { id: 'mset_c', groupLabel: '벤토 영수증 & +0원 결합 패키지', tpl: 'mixed_set', variant: 'C', badge: '벤토 혼합 룩북', title: '건축 벤토 그리드 & 통합 영수증 룩북', desc: '모던 벤토 쇼룸 위 품목별 [일반]/[구독] 배지와 인보이스 티켓형 통합 결제 요약 보드' },
      { id: 'mset_d', groupLabel: '벤토 영수증 & +0원 결합 패키지', tpl: 'mixed_set', variant: 'D', badge: '+0원 결합 강조', title: '주력 일반구매 + 무상구독 · 0원 결합 스포트라이트', desc: '주력 일반구매 세트와 함께 구독 결합 · 소형가전 +0원 혜택을 스포트라이트로 부각' },

      // 그룹 3: VIP 시어터 갈라 & 백화점 큐레이션 (2종 짝수)
      { id: 'mset_e', groupLabel: 'VIP 시어터 갈라 & 백화점 큐레이션', tpl: 'mixed_set', variant: 'E', badge: 'VIP 시어터 갈라', title: '다크 라운지 골드 아치 VIP 혼합 갈라', desc: '깊이 있는 다크 시어터 골드 프레임 무대로 프리미엄 혼수·입주 혼합 세트를 품격 있게 연출' },
      { id: 'mset_f', groupLabel: 'VIP 시어터 갈라 & 백화점 큐레이션', tpl: 'mixed_set', variant: 'F', badge: '공간 큐레이션 보드', title: '백화점 공간 큐레이션 & 구성 체크 보드', desc: '통합 쇼룸 무대 아래 일반구매 품목군과 구독 결합 품목군을 정갈한 체크 보드로 한눈 정리' },
    ];
  }

  if (cat === 'hybrid_combo') {
    return [
      // 그룹 1: 동일 모델 일반 vs 구독 양면 비교 (2종 짝수)
      { id: 'hyb_a', groupLabel: '동일 모델 일반 vs 구독 양면 비교', tpl: 'hybrid_combo', variant: 'A', badge: '듀얼 스플릿 VS', title: '에디토리얼 50 : 50 듀얼 스플릿 쇼카드', desc: '같은 가전의 일시불 최대 혜택가와 월 체감 구독료를 좌우 대칭으로 한눈 비교' },
      { id: 'hyb_b', groupLabel: '동일 모델 일반 vs 구독 양면 비교', tpl: 'hybrid_combo', variant: 'B', badge: '다크 라운지 골드', title: '다크 플래그십 아틀리에 듀얼 데크', desc: '깊이 있는 다크 스튜디오 무대 위 골드 프레임으로 두 가지 구매 방식을 고급스럽게 제안' },

      // 그룹 2: 단품(일반) + 단품(구독) 1+1 맞춤 결합 (2종 짝수)
      { id: 'hyb_c', groupLabel: '단품(일반) + 단품(구독) 1+1 결합', tpl: 'hybrid_combo', variant: 'C', badge: '스위스 2열 매트릭스', title: '아키텍처 1+1 페어링 매트릭스 보드', desc: '일반구매 주력 가전과 무상케어 구독 가전을 좌우 독립 헤더와 그리드로 정갈하게 매칭' },
      { id: 'hyb_d', groupLabel: '단품(일반) + 단품(구독) 1+1 결합', tpl: 'hybrid_combo', variant: 'D', badge: '절취선 트윈 바우처', title: '시그니처 트윈 바우처 영수증 티켓', desc: '상단 1+1 듀얼 쇼룸과 하단 절취선 노치 바우처 티켓으로 결합 혜택을 직관적으로 각인' },

      // 그룹 3: 다품목 일반세트 + 구독세트 혼합 패키지 (2종 짝수)
      { id: 'hyb_e', groupLabel: '다품목 일반세트 + 구독세트 혼합', tpl: 'hybrid_combo', variant: 'E', badge: '5m 고시인성 빅넘버', title: '원거리 풀컬러 빅넘버 더블 볼트', desc: '멀리서도 일반세트 총액과 구독세트 월 체감가가 즉시 꽂히는 고대비 2단 컬러블록 포스터' },
      { id: 'hyb_f', groupLabel: '다품목 일반세트 + 구독세트 혼합', tpl: 'hybrid_combo', variant: 'F', badge: '백화점 디프티크 화보', title: '미니멀 갤러리 디프티크 혼합 패키지', desc: '여유로운 여백과 정돈된 품목 리스트로 혼수·입주 하이브리드 풀세트를 품격 있게 연출' },
    ];
  }

  if (cat === 'compare') {
    return [
      { id: 'cmp_a', groupLabel: '비교표 6대 스타일', tpl: 'compare_best3', variant: 'A', badge: '스타일 1 · 표준', title: '인기 BEST 3 골든 포디움 매트릭스', desc: '1·2·3위 왕관 메달 + 제품 누끼 + 추천 고객 태그 + 5행 스펙표' },
      { id: 'cmp_b', groupLabel: '비교표 6대 스타일', tpl: 'compare_best3', variant: 'B', badge: '스타일 2 · 맞대결', title: '1 : 1 라이벌 VS 스펙 맞대결 아레나', desc: '양대 라이벌 모델을 좌우 히어로 무대와 중앙 VS 바로 정면 비교' },
      { id: 'cmp_c', groupLabel: '비교표 6대 스타일', tpl: 'compare_best3', variant: 'C', badge: '스타일 3 · 라인업', title: '실속 · 주력 BEST · 최고급 3단계 카드', desc: '예산·등급별 3단 카드 구성으로 상위 모델 업셀링에 최적' },
      { id: 'cmp_d', groupLabel: '비교표 6대 스타일', tpl: 'compare_best3', variant: 'D', badge: '스타일 4 · 매거진', title: '백화점 바잉 가이드 체크리스트 (3~4모델)', desc: '3~4개 모델 핵심 스펙과 추천 대상을 백화점 표처럼 고밀도 대조' },
      { id: 'cmp_e', groupLabel: '비교표 6대 스타일', tpl: 'compare_best3', variant: 'E', badge: 'NEW · 스타일 5 · 게이지', title: '비주얼 스탯 게이지 & 강점 스코어보드', desc: '시각적 퍼포먼스 게이지 바와 우위 트로피로 3초 만에 차이 전달' },
      { id: 'cmp_f', groupLabel: '비교표 6대 스타일', tpl: 'compare_best3', variant: 'F', badge: 'NEW · 스타일 6 · 아레나', title: '다크 스톤월 네온 링 플래그십 쇼다운', desc: '어두운 스톤월 위에서 순위별 네온 테두리와 실사가 빛나는 보드' },
    ];
  }

  if (cat === 'cutting') {
    return [
      { id: 'cut_a', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'A', badge: '스타일 1 · 화려 왕관순위', title: '판매 1·2·3위 화려 왕관 자이언트형', desc: '기울어진 판매 + 압도적 입체 숫자 1·2·3 위 황금 왕관 & 스피드선 일체형' },
      { id: 'cut_b', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'B', badge: '스타일 2 · 초록·다크 순위', title: '판매 1·2·3위 시그니처 초록·다크 순위형', desc: '본사 순정 다크그린·차콜 블록 타이포 + 숫자 위 골드 왕관 & 강조선' },
      { id: 'cut_c', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'C', badge: '스타일 3 · 품목+판매1위', title: '품목 타이틀 + 판매 1위 스피드 결합형', desc: '전기밥솥·공기청정기·로봇청소기 등 상단 품목명 + 사선 판매 1위 일체형' },
      { id: 'cut_d', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'D', badge: '스타일 4 · 숨은추천 태그', title: '숨은 추천 3단 캡슐 & 곡선 리본 태그', desc: '놓치기 아쉬운 노란 알약 + 숨은 추천 레드 캡슐 + 하단 곡선 화이트 리본' },
      { id: 'cut_e', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'E', badge: '스타일 5 · BEST+가전아이콘', title: 'BEST 왕관 메달 + 가전 일러스트 아치형', desc: 'BEST 1 왕관 인장 + 냉장고·김치냉장고 등 입체 가전 일러스트 + 아치 레터링' },
      { id: 'cut_f', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'F', badge: '스타일 6 · 가전+말풍선', title: '가전 실사/일러스트 + 말풍선 블록 쇼케이스형', desc: '프리미엄 에어컨 스타일! 좌측 가전(실사/일러스트) + 말풍선 + 2단 입체 글씨' },
      { id: 'cut_g', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'G', badge: '스타일 7 · 캐릭터+빅레터링', title: '캐릭터 스크린 + 2단 팝아트 빅레터링형', desc: 'Mini LED 스타일! 상단 무지개/품목 캐릭터 + 2단 3D 블록 타이포 & 별 장식' },
      { id: 'cut_h', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'H', badge: '스타일 8 · 썬더폭발 특가', title: '스트리트 썬더 & 폭발 액션 단독특가형', desc: '네모 판 없이 입체 특가 글자 옆구리에서 노란 번개 날개가 터지는 다이컷' },
      { id: 'cut_i', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'I', badge: '스타일 9 · 골드월계수 보증', title: '로얄 크라운 & 골드 월계수 VIP 보증형', desc: '배경 원판 없이 입체 글자 좌우를 황금 월계수와 크라운이 감싸는 점장추천' },
      { id: 'cut_j', groupLabel: '하이마트 실물 다이컷 10스타일', tpl: 'edge_cutting', variant: 'J', badge: '스타일 10 · 아치웨이브', title: '3D 아치 커브 레터링 & 메가폰 콜아웃형', desc: '글자 자체가 아치 곡선을 타고 휘어지며 입체 확성기와 스파클이 묶인 다이컷' },
    ];
  }

  return [
    // 그룹 1: 오픈 포스터 & 황금비율 골격 (6종 짝수)
    { id: 'exp_i', groupLabel: '오픈 타이포 · 화보 & 정형 골격 (6종)', tpl: 'solution_exp', variant: 'I', badge: 'NEW · 골격 I · 글자전용', title: '무박스 오픈 빅타이포 포스터', desc: '틀 제약 없이 초대형 글자와 여백만으로 용지를 압도하는 글자 전용 보드' },
    { id: 'exp_j', groupLabel: '오픈 타이포 · 화보 & 정형 골격 (6종)', tpl: 'solution_exp', variant: 'J', badge: 'NEW · 골격 J · 비주얼화보', title: '비주얼 히어로 · 실사&이미지 보드', desc: '제품 실사 누끼나 AI 비주얼 이미지를 화보처럼 크게 띄우는 포스터 보드' },
    { id: 'exp_a', groupLabel: '오픈 타이포 · 화보 & 정형 골격 (6종)', tpl: 'solution_exp', variant: 'A', badge: '골격 A · 매거진', title: '에디토리얼 갤러리 골격', desc: '여유로운 화이트 갤러리 여백과 원형 배지 (기술 원리·신기능 소개 최적)' },
    { id: 'exp_b', groupLabel: '오픈 타이포 · 화보 & 정형 골격 (6종)', tpl: 'solution_exp', variant: 'B', badge: '골격 B · 배너형', title: '인포그래픽 풀배너 골격', desc: '상단 풀컬러 임팩트 헤더와 빅넘버 강조 (보상판매·프로모션 안내 최적)' },
    { id: 'exp_c', groupLabel: '오픈 타이포 · 화보 & 정형 골격 (6종)', tpl: 'solution_exp', variant: 'C', badge: '골격 C · 테크도면', title: '건축 그리드 & 도해 골격', desc: '정교한 더블 키라인과 단면 도해 구획 (일반 vs 신기술·전후 비교 최적)' },
    { id: 'exp_d', groupLabel: '오픈 타이포 · 화보 & 정형 골격 (6종)', tpl: 'solution_exp', variant: 'D', badge: '골격 D · 고대비', title: '고시인성 사인이지 골격', desc: '원거리 시인성 극대화 외곽 프레임 (LIVE 체험 유도·층별 동선 최적)' },

    // 그룹 2: 자유형 다이컷 · 팝아트 조형 (4종 짝수 — 네모 틀 탈피 외곽 오림 칼선 지원!)
    { id: 'exp_e', groupLabel: '자유형 다이컷 · 팝아트 조형 (4종)', tpl: 'solution_exp', variant: 'E', badge: 'NEW · 자유컷팅 E', title: '팝아트 액션 버스트 & 스티커 콜라주', desc: '사각 틀 탈피! 폭발 스타버스트·번개 윙 다이컷과 기울어진 팝아트 스티커 콜라주' },
    { id: 'exp_f', groupLabel: '자유형 다이컷 · 팝아트 조형 (4종)', tpl: 'solution_exp', variant: 'F', badge: 'NEW · 자유컷팅 F', title: '자이언트 입체 구름 말풍선 콜아웃', desc: '가전이 직접 말을 거는 구름 스칼럽 말풍선 외곽 모양과 입체 꼬리 포인터 컷팅' },
    { id: 'exp_g', groupLabel: '자유형 다이컷 · 팝아트 조형 (4종)', tpl: 'solution_exp', variant: 'G', badge: 'NEW · 자유컷팅 G', title: '로얄 크라운 실드 & 황금 월계수 컷팅', desc: '상단 왕관 돔 아치와 좌우 황금 월계수 날개가 감싸는 기품 있는 방패 다이컷' },
    { id: 'exp_h', groupLabel: '자유형 다이컷 · 팝아트 조형 (4종)', tpl: 'solution_exp', variant: 'H', badge: 'NEW · 자유컷팅 H', title: '브로드웨이 전구 마키 & 쇼타임 티켓 컷팅', desc: '극장 아치 전구 마키 간판과 좌우 티켓 노치·스파클 별이 터지는 쇼타임 다이컷' },
  ];
}

export interface ManualColorSlotMeta {
  slot: PopColorSlotKey;
  label: string;
  hint: string;
}

/**
 * 선택된 POP 디자인마다 실제 바뀌는 부위 이름과 1:1로 매칭되는 수동 색상 슬롯 반환
 */
export function getManualColorSlotsForSpec(spec: StorePopSpec): ManualColorSlotMeta[] {
  const cat = resolvePrimaryCategoryForSpec(spec);

  if (cat === 'mixed_set') {
    return [
      { slot: 'bgColor', label: '① 포스터 전체 바탕 배경색', hint: '혼합 세트 포스터 전체 베이스 벽면·여백 색상' },
      { slot: 'cardColor', label: '② 통합 쇼룸 무대 · 결제 카드 배경색', hint: '일반+구독 제품이 함께 서는 쇼룸 무대 및 하단 카드 면 색상' },
      { slot: 'headerColor', label: '③ 일반구매 배지 & 상단 마스터 포인트색', hint: '무대 위 [일반구매] 태그·상단 헤더·프라이스 볼트 앵커 색상' },
      { slot: 'titleColor', label: '④ 혼합 세트 메인 대제목 글씨색', hint: '최상단 세트 메인 타이틀 텍스트 색상' },
      { slot: 'priceColor', label: '⑤ 일반구매 세트 총액 빅넘버 강조색', hint: '일반구매 세트 혜택가 숫자 및 할인 스탬프 강조색' },
      { slot: 'accentColor', label: '⑥ [60M 구독] 배지 & 월 체감가 강조색', hint: '무대 위 [구독] 품목 태그 및 월 체감 구독료 포인트 색상' },
    ];
  }

  if (cat === 'hybrid_combo') {
    return [
      { slot: 'bgColor', label: '① 포스터 전체 바탕 배경색', hint: '쇼카드 전체 베이스 벽면·여백 색상' },
      { slot: 'cardColor', label: '② 일반 · 구독 카드 무대 배경색', hint: '좌우 비교/결합 카드 안쪽 스테이지 면 색상' },
      { slot: 'headerColor', label: '③ 일반구매 존 프레임 · 헤더색', hint: '일반구매 존 상단 배너·테두리 및 마스터 앵커 색상' },
      { slot: 'titleColor', label: '④ 메인 대제목 글씨색', hint: '최상단 핵심 타이틀 텍스트 색상' },
      { slot: 'priceColor', label: '⑤ 일반구매 최종 혜택가 숫자색', hint: '일반구매 최종 행사가 빅넘버 강조색' },
      { slot: 'accentColor', label: '⑥ 가전구독 존 & 월 체감가 강조색', hint: '가전구독 존 프레임·배지 및 월 구독료 포인트 색상' },
    ];
  }

  if (cat === 'cutting') {
    return [
      { slot: 'priceColor', label: '① 메인 입체 타이포 글씨색', hint: '판매 1위·단독특가 등 가장 큰 중심 글자 채움색' },
      { slot: 'headerColor', label: '② 팝아트 3D 외곽 테두리·배너색', hint: '글자를 감싸는 굵은 입체 테두리 및 상·하단 리본 바탕색' },
      { slot: 'accentColor', label: '③ 왕관 · 광선 · 날개 · 전구 장식색', hint: '크라운·선버스트·마키전구·황금날개·스파클 포인트 색상' },
      { slot: 'cardColor', label: '④ 다이컷 스티커 여백(칼선 안쪽)색', hint: '기본 순백색(#FFFFFF) 코팅 여백 또는 컬러 스티커 바탕' },
      { slot: 'titleColor', label: '⑤ 리본 내부 보조 글씨색', hint: '상단 품목명 및 하단 리본 배너 안의 글자색' },
      { slot: 'bgColor', label: '⑥ 보조 배너 · 서브 배경 톤', hint: '보조 캡슐 리본의 배경 베이스 컬러' },
    ];
  }

  if (cat === 'compare') {
    return [
      { slot: 'bgColor', label: '① 비교표 전체 바탕 배경색', hint: '포스터 가장 바깥 바탕 배경 색상' },
      { slot: 'cardColor', label: '② 스펙 표 · 모델 카드 내부 배경색', hint: '비교 테이블과 모델 카드 안쪽 면 색상' },
      { slot: 'headerColor', label: '③ 상단 헤더바 · 항목 구분선색', hint: '표 상단 헤더바 및 비교항목 강조 박스 색상' },
      { slot: 'titleColor', label: '④ 비교표 메인 대제목 글씨색', hint: '최상단 비교 보드 타이틀 텍스트 색상' },
      { slot: 'priceColor', label: '⑤ 모델별 혜택가 숫자 · 1위 테두리색', hint: '각 모델 행사가 숫자와 핵심 우위 배지 강조색' },
      { slot: 'accentColor', label: '⑥ 우위 스펙(★) · 게이지 포인트색', hint: '우위 스펙 셀 및 퍼포먼스 게이지 바 강조색' },
    ];
  }

  if (spec.tpl === 'dock_hand' && isHandwritingDockVariant(spec.dockHandVariant)) {
    return [
      { slot: 'bgColor', label: '① 손글씨 대지 전체 외곽 배경색', hint: '포스터 외곽 프레임 및 상단 헤더 바탕 색상' },
      { slot: 'cardColor', label: '② 마카 가격 기입 보드 바탕색', hint: '손글씨 숫자가 적히는 중앙 종이/칠판 보드 색상' },
      { slot: 'headerColor', label: '③ 입체 타일 · 상단 배너 강조색', hint: '[단][독][특][가] 타일 및 상단 포인트 채움색' },
      { slot: 'titleColor', label: '④ 상단 타깃 · 모델명 글씨색', hint: '보조 카피 및 품목·모델명 글자색' },
      { slot: 'priceColor', label: '⑤ 손글씨 특가 숫자 · 취소선 강조색', hint: '최종 손글씨 특가 숫자와 이중 취소선·스탬프 색상' },
      { slot: 'accentColor', label: '⑥ 형광펜 밑줄 · 네온 장식 포인트', hint: '가격 아래 형광 하이라이트 및 별/스플래시 장식색' },
    ];
  }

  if (cat === 'explain') {
    return [
      { slot: 'bgColor', label: '① 설명 보드 전체 바탕 배경색', hint: '포스터 전체 베이스 벽면·여백 색상' },
      { slot: 'cardColor', label: '② 조립 블록 카드 내부 배경색', hint: '도해·포인트 카드·체크리스트 안쪽 스테이지 색상' },
      { slot: 'headerColor', label: '③ 마스터 골격 헤더 · 하단 안내바색', hint: '상단 배너·외곽 프레임 및 하단 액션 콜아웃 바 색상' },
      { slot: 'titleColor', label: '④ 히어로 메인 대제목 글씨색', hint: '상단 핵심 대제목 및 섹션 소제목 글자색' },
      { slot: 'priceColor', label: '⑤ 핵심 캡슐 · 빅넘버 · 우위 도해 강조색', hint: '원형 수치 배지·강조 캡슐·빅넘버·신기술 카드 테두리색' },
      { slot: 'accentColor', label: '⑥ 보조 배지 · 골드 키라인 포인트색', hint: '하단 콜아웃 좌측 배지 및 골격 구분선 포인트색' },
    ];
  }

  return [
    { slot: 'bgColor', label: '① 포스터 전체 바탕 배경색', hint: '쇼카드 전체 베이스 벽면·바탕 색상' },
    { slot: 'cardColor', label: '② 상품 무대 · 가격 카드 배경색', hint: '제품 실사 무대 및 가격 티켓 안쪽 면 색상' },
    { slot: 'headerColor', label: '③ 상단 헤더 · 프라이스 볼트 박스색', hint: '상단 배너·좌측 스파인·하단 다크 볼트 박스 색상' },
    { slot: 'titleColor', label: '④ 메인 대제목 글씨색', hint: '가장 큰 메인 타이틀 텍스트 색상' },
    { slot: 'priceColor', label: '⑤ 최종 혜택가 · 월 체감가 숫자색', hint: '초대형 가격 숫자와 할인 스탬프 강조색' },
    { slot: 'accentColor', label: '⑥ 서브 배지 · 골드 테두리 포인트색', hint: '상단 배지·절취선 티켓 테두리·보조 포인트 색상' },
  ];
}

/**
 * 선택한 7대 유형에 맞는 출력 용지 규격만 반환 (커팅·설명형에서는 TV_16_9 원천 제외)
 */
export function getAllowedFormatsForCategory(
  cat: PopPrimaryCategory,
  tpl: StorePopMasterKind
) {
  let ids: StorePopFormat[];

  if (cat === 'cutting' || tpl === 'edge_cutting') {
    ids = [
      'CUTTING_A4_1UP',
      'CUTTING_A4_2UP',
      'CUTTING_A4_4UP',
      'CUTTING_A4_6UP',
      'CUTTING_A3_1UP',
      'CUTTING_A3_SPLIT_A4_2UP',
      'CUTTING_A3_2UP',
      'CUTTING_A3_4UP',
      'CUTTING_A3_6UP',
    ];
  } else if (cat === 'explain') {
    ids = ['A4', 'A5_2UP', 'A3', 'A4_LANDSCAPE', 'A3_LANDSCAPE', 'A3_SPLIT_A4_2UP'];
  } else if (cat === 'hybrid_combo' || cat === 'mixed_set') {
    ids = ['A4', 'A4_LANDSCAPE', 'A3', 'A3_LANDSCAPE', 'A3_SPLIT_A4_2UP', 'A5_2UP', 'TV_16_9'];
  } else if (cat === 'compare') {
    ids = ['A3_LANDSCAPE', 'A3_SPLIT_A4_2UP', 'A3', 'A4_LANDSCAPE', 'A4', 'TV_16_9'];
  } else if (tpl === 'dock_hand') {
    ids = ['ESL_DOCK_4UP', 'A5_2UP', 'A4', 'A3', 'TV_16_9'];
  } else {
    ids = ['A4', 'A5_2UP', 'A3', 'A4_LANDSCAPE', 'A3_LANDSCAPE', 'A3_SPLIT_A4_2UP', 'TV_16_9'];
  }

  return ids
    .map((id) => STORE_POP_FORMAT_OPTIONS.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));
}

export interface OrderedTextFieldDescriptor {
  id: string;
  sector: PopSectorKey;
  label: string;
  placeholder: string;
  multiline?: boolean;
  getValue: (spec: StorePopSpec) => string;
  setValue: (spec: StorePopSpec, val: string) => StorePopSpec;
}

/**
 * 4단계(문구·글꼴 스텝)에서 현재 POP의 위→아래 순서대로 실제 존재하는 모든 문구 입력칸 반환
 * - 어떤 칸이든 텍스트를 지워 비워두면("") 임의 대체 문구 없이 POP 화면에서 해당 요소가 깔끔하게 사라짐
 */
export function getOrderedTextFieldsForSpec(spec: StorePopSpec): OrderedTextFieldDescriptor[] {
  const cat = resolvePrimaryCategoryForSpec(spec);

  if (cat === 'mixed_set') {
    return [
      {
        id: 'mset_kick',
        sector: 'kicker',
        label: '① 상단 포인트 배지 (비우면 숨김)',
        placeholder: '예: 혼수 · 입주 스마트 혼합구매 세트',
        getValue: (s) => s.mixedSet.kicker,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, kicker: v } }),
      },
      {
        id: 'mset_period',
        sector: 'kicker',
        label: '② 행사 기간 표기 (비우면 숨김)',
        placeholder: '예: 12.20 — 12.31 (비워두면 날짜 미표시)',
        getValue: (s) => s.mixedSet.period,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, period: v } }),
      },
      {
        id: 'mset_title',
        sector: 'headline',
        label: '③ 혼합 세트 메인 대제목 (비우면 숨김)',
        placeholder: '예: 대형가전 일시불 특가 + 케어가전 무상 구독 세트',
        getValue: (s) => s.mixedSet.title,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, title: v } }),
      },
      {
        id: 'mset_lead',
        sector: 'subhead',
        label: '④ 보조 설명 리드 카피 (비우면 숨김)',
        placeholder: '예: 목돈 주력 가전은 일시불 특가로, 케어 필수 가전은 무상케어 구독으로 한 번에 묶었습니다',
        getValue: (s) => s.mixedSet.subLead,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, subLead: v } }),
      },
      {
        id: 'mset_gen_badge',
        sector: 'kicker',
        label: '⑤-1 일반구매 파트 배지명 (비우면 숨김)',
        placeholder: '예: 일반구매 구성',
        getValue: (s) => s.mixedSet.generalBadgeLabel,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, generalBadgeLabel: v } }),
      },
      {
        id: 'mset_gen_plabel',
        sector: 'priceLabel',
        label: '⑤-2 일반구매 합산 가격 라벨 (비우면 숨김)',
        placeholder: '예: 일반구매 행사 최종가',
        getValue: (s) => s.mixedSet.generalPriceLabel,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, generalPriceLabel: v } }),
      },
      {
        id: 'mset_gen_save',
        sector: 'benefit',
        label: '⑤-3 일반구매 할인 스탬프 (비우면 숨김)',
        placeholder: '예: 일반 -94만원 혜택',
        getValue: (s) => s.mixedSet.generalSaveBadge,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, generalSaveBadge: v } }),
      },
      {
        id: 'mset_gen_ben',
        sector: 'benefit',
        label: '⑤-4 일반구매 적용 혜택 문구 (비우면 숨김)',
        placeholder: '예: 즉시할인 · 다품목 우대 · 캐시백 적용가',
        getValue: (s) => s.mixedSet.generalBenefitDesc,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, generalBenefitDesc: v } }),
      },
      {
        id: 'mset_sub_badge',
        sector: 'kicker',
        label: '⑥-1 구독 결합 파트 배지명 (비우면 숨김)',
        placeholder: '예: 무상케어 구독 결합',
        getValue: (s) => s.mixedSet.subBadgeLabel,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, subBadgeLabel: v } }),
      },
      {
        id: 'mset_sub_plabel',
        sector: 'priceLabel',
        label: '⑥-2 구독 결합 월 가격 라벨 (비우면 숨김)',
        placeholder: '예: 구독 결합 월 체감가',
        getValue: (s) => s.mixedSet.subPriceLabel,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, subPriceLabel: v } }),
      },
      {
        id: 'mset_sub_ben',
        sector: 'benefit',
        label: '⑥-3 구독 케어 · 제휴카드 혜택 문구 (비우면 숨김)',
        placeholder: '예: 60개월 구독 · 무상 A/S 연장 · 전문 케어 포함',
        getValue: (s) => s.mixedSet.subBenefitDesc,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, subBenefitDesc: v } }),
      },
      {
        id: 'mset_grand_badge',
        sector: 'kicker',
        label: '⑦-1 최종 통합 구매가 배지명 (비우면 기본값)',
        placeholder: '예: 최종 통합 구매가',
        getValue: (s) => s.mixedSet.grandTotalBadgeLabel,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, grandTotalBadgeLabel: v } }),
      },
      {
        id: 'mset_grand_label',
        sector: 'priceLabel',
        label: '⑦-2 최종 통합 실구매 총액 라벨',
        placeholder: '예: 일반 + 구독 최종 통합 실구매 총액',
        getValue: (s) => s.mixedSet.grandTotalLabel,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, grandTotalLabel: v } }),
      },
      {
        id: 'mset_synergy',
        sector: 'benefit',
        label: '⑧ 혼합구매 시너지 한 줄 배너 (비우면 숨김)',
        placeholder: '예: 일시불 동시구매 특별 우대 + 60개월 방문케어 · 무상 A/S 연장 동시 적용',
        getValue: (s) => s.mixedSet.synergyBannerText,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, synergyBannerText: v } }),
      },
      {
        id: 'mset_cond',
        sector: 'footer',
        label: '⑨ 하단 안내 · 유의사항 (비우면 숨김)',
        placeholder: '예: 제휴카드 전월 실적 조건 충족 기준 매장 상세 안내',
        getValue: (s) => s.mixedSet.condNote,
        setValue: (s, v) => ({ ...s, mixedSet: { ...s.mixedSet, condNote: v } }),
      },
    ];
  }

  if (cat === 'hybrid_combo') {
    return [
      {
        id: 'hyb_kick',
        sector: 'kicker',
        label: '① 상단 포인트 배지 (비우면 숨김)',
        placeholder: '예: 일반구매 vs 가전구독 · 내게 맞는 구매방식 비교',
        getValue: (s) => s.hybrid.kicker,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, kicker: v } }),
      },
      {
        id: 'hyb_period',
        sector: 'kicker',
        label: '② 행사 기간 표기 (비우면 숨김)',
        placeholder: '예: 12.20 — 12.31 (비워두면 날짜 미표시)',
        getValue: (s) => s.hybrid.period,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, period: v } }),
      },
      {
        id: 'hyb_head',
        sector: 'headline',
        label: '③ 메인 대제목 (비우면 숨김)',
        placeholder: '예: 일반구매 최대혜택 vs 무상케어 가전구독 한눈 비교',
        getValue: (s) => s.hybrid.headline,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, headline: v } }),
      },
      {
        id: 'hyb_sub',
        sector: 'subhead',
        label: '④ 보조 리드 문구 (비우면 숨김)',
        placeholder: '예: 일시불 할인과 초기 부담 없는 월 구독 혜택을 동시에 비교해 보세요',
        getValue: (s) => s.hybrid.subLead,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, subLead: v } }),
      },
      {
        id: 'hyb_gen_zone',
        sector: 'kicker',
        label: '⑤-1 일반구매 존 타이틀 배지 (비우면 숨김)',
        placeholder: '예: OPTION 1 · 일반구매',
        getValue: (s) => s.hybrid.generalZoneTitle,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, generalZoneTitle: v } }),
      },
      {
        id: 'hyb_gen_plabel',
        sector: 'priceLabel',
        label: '⑤-2 일반구매 가격 라벨 (비우면 숨김)',
        placeholder: '예: 일시불 최대 혜택가',
        getValue: (s) => s.hybrid.generalPriceLabel,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, generalPriceLabel: v } }),
      },
      {
        id: 'hyb_gen_save',
        sector: 'benefit',
        label: '⑤-3 일반구매 할인 스탬프 (비우면 숨김)',
        placeholder: '예: 총 -45만원 혜택',
        getValue: (s) => s.hybrid.generalSaveOverride,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, generalSaveOverride: v } }),
      },
      {
        id: 'hyb_gen_ben',
        sector: 'benefit',
        label: '⑤-4 일반구매 혜택 요약 줄 (비우면 숨김)',
        placeholder: '예: 즉시할인 · 캐시백 · L.POINT 적용 기준',
        getValue: (s) => s.hybrid.generalBenefitLine,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, generalBenefitLine: v } }),
      },
      {
        id: 'hyb_sub_zone',
        sector: 'kicker',
        label: '⑥-1 가전구독 존 타이틀 배지 (비우면 숨김)',
        placeholder: '예: OPTION 2 · 가전구독',
        getValue: (s) => s.hybrid.subZoneTitle,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, subZoneTitle: v } }),
      },
      {
        id: 'hyb_sub_plabel',
        sector: 'priceLabel',
        label: '⑥-2 가전구독 가격 라벨 (비우면 숨김)',
        placeholder: '예: 월 체감 구독료',
        getValue: (s) => s.hybrid.subPriceLabel,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, subPriceLabel: v } }),
      },
      {
        id: 'hyb_sub_ben',
        sector: 'benefit',
        label: '⑥-3 가전구독 혜택 요약 줄 (비우면 숨김)',
        placeholder: '예: 60개월 구독 · 무상 A/S · 정기케어 포함',
        getValue: (s) => s.hybrid.subBenefitLine,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, subBenefitLine: v } }),
      },
      {
        id: 'hyb_comb_note',
        sector: 'benefit',
        label: '⑦ 하단 통합 결합 콜아웃 (비우면 숨김)',
        placeholder: '예: 일시불 혜택과 월 구독을 결합해 초기 목돈 부담을 절반으로 낮추세요!',
        getValue: (s) => s.hybrid.combinedSummaryNote,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, combinedSummaryNote: v } }),
      },
      {
        id: 'hyb_cond',
        sector: 'footer',
        label: '⑧ 하단 유의·안내 멘트 (비우면 숨김)',
        placeholder: '예: 제휴카드 전월 실적 및 약정 조건 충족 기준 매장 상담 안내',
        getValue: (s) => s.hybrid.condNote,
        setValue: (s, v) => ({ ...s, hybrid: { ...s.hybrid, condNote: v } }),
      },
    ];
  }

  if (cat === 'compare') {
    return [
      {
        id: 'cmp_kicker',
        sector: 'kicker',
        label: '① 상단 에디션 배지 문구 (비우면 숨김)',
        placeholder: '예: LOTTE HIMART 경기광주점 · CURATION',
        getValue: (s) => s.compare.categoryTag,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, categoryTag: v } }),
      },
      {
        id: 'cmp_vs',
        sector: 'kicker',
        label: '② 우측 · VS 서브 포인트 배지 (비우면 숨김)',
        placeholder: '예: 우리 매장 실제 판매 BEST 추천 비교',
        getValue: (s) => s.compare.vsHighlightLabel,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, vsHighlightLabel: v } }),
      },
      {
        id: 'cmp_head',
        sector: 'headline',
        label: '③ 비교표 메인 대제목 (비우면 숨김)',
        placeholder: '예: 올인원 세탁건조기 인기 BEST 3 한눈에 비교',
        getValue: (s) => s.compare.boardTitle,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, boardTitle: v } }),
      },
      {
        id: 'cmp_sub',
        sector: 'subhead',
        label: '④ 보조 설명 (비우면 숨김)',
        placeholder: '예: 용량부터 건조 방식, 체감 혜택가까지 매대에서 바로 비교하세요',
        getValue: (s) => s.compare.boardSubtitle,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, boardSubtitle: v } }),
      },
      {
        id: 'cmp_foot',
        sector: 'footer',
        label: '⑤ 하단 안내 멘트 (비우면 숨김)',
        placeholder: '예: ※ 진열 상품 상단 1·2·3위 태그로 위치를 바로 확인하실 수 있습니다.',
        getValue: (s) => s.compare.bottomNotice,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, bottomNotice: v } }),
      },
    ];
  }

  if (cat === 'explain') {
    const blocks = Array.isArray(spec.solution.modularBlocks)
      ? sanitizeExplainModularBlocks(spec.solution.modularBlocks)
      : createInitialExplainModularBlocks();
    const fields: OrderedTextFieldDescriptor[] = [];

    const pushBlkField = (
      blockId: string,
      pathSuffix: string,
      sector: PopSectorKey,
      label: string,
      placeholder: string,
      getVal: (blk: any) => string,
      multiline = false
    ) => {
      const encoded = `block::${blockId}::${pathSuffix}`;
      fields.push({
        id: `exp_${blockId}_${pathSuffix.replace(/::/g, '_')}`,
        sector,
        label,
        placeholder,
        multiline,
        getValue: (s) => {
          const list = Array.isArray(s.solution.modularBlocks)
            ? s.solution.modularBlocks
            : blocks;
          const found = list.find((x) => x.id === blockId);
          return found ? getVal(found) : '';
        },
        setValue: (s, v) => {
          const list = Array.isArray(s.solution.modularBlocks)
            ? sanitizeExplainModularBlocks(s.solution.modularBlocks)
            : createInitialExplainModularBlocks();
          const updated = applyInlineEditToExplainBlocks(list, encoded, v);
          return {
            ...s,
            solution: syncSolutionWithModularBlocks(s.solution, updated),
          };
        },
      });
    };

    blocks.forEach((blk, idx) => {
      const pfx = `[블록 ${idx + 1}]`;
      if (blk.kind === 'hero_header') {
        pushBlkField(blk.id, 'eyebrow', 'kicker', `${pfx} 상단 서브 태그`, '예: CORE TECHNOLOGY', (b) => b.eyebrow);
        pushBlkField(blk.id, 'keyMetricBadge', 'kicker', `${pfx} 원형 수치 배지`, '예: 20kg', (b) => b.keyMetricBadge);
        pushBlkField(blk.id, 'mainTitle', 'headline', `${pfx} 메인 대제목`, '예: 대용량 건조를 완성하는', (b) => b.mainTitle);
        pushBlkField(blk.id, 'highlightPill', 'headline', `${pfx} 강조 캡슐 키워드`, '예: 부스터 열교환기', (b) => b.highlightPill);
        pushBlkField(blk.id, 'subDesc', 'subhead', `${pfx} 요약 리드`, '한 줄 보조 설명', (b) => b.subDesc);
      } else if (blk.kind === 'big_metric') {
        pushBlkField(blk.id, 'prefixLabel', 'priceLabel', `${pfx} 앞 라벨`, '예: 최대', (b) => b.prefixLabel);
        pushBlkField(blk.id, 'bigValue', 'finalPrice', `${pfx} 핵심 수치`, '예: 52', (b) => b.bigValue);
        pushBlkField(blk.id, 'unitText', 'priceLabel', `${pfx} 단위`, '예: 만원', (b) => b.unitText);
        pushBlkField(blk.id, 'rightBadge', 'kicker', `${pfx} 우측 배지`, '예: 빠른 현금 지급', (b) => b.rightBadge);
        pushBlkField(blk.id, 'subMetricLabel', 'body', `${pfx} 보조 항목명`, '예: 소요기간', (b) => b.subMetricLabel);
        pushBlkField(blk.id, 'subMetricValue', 'body', `${pfx} 보조 항목값`, '예: 7일 이내', (b) => b.subMetricValue);
        pushBlkField(blk.id, 'caption', 'body', `${pfx} 하단 부연 설명`, '조건 설명', (b) => b.caption);
      } else if (blk.kind === 'vs_compare') {
        pushBlkField(blk.id, 'sectionLabel', 'subhead', `${pfx} 비교 소제목`, '비교 소제목', (b) => b.sectionLabel);
        pushBlkField(blk.id, 'leftTag', 'kicker', `${pfx} 좌측 태그`, '기존 일반 구조', (b) => b.leftTag);
        pushBlkField(blk.id, 'leftTitle', 'body', `${pfx} 좌측 제목`, '단일 열교환기', (b) => b.leftTitle);
        pushBlkField(blk.id, 'leftDesc', 'body', `${pfx} 좌측 설명`, '좌측 설명', (b) => b.leftDesc, true);
        pushBlkField(blk.id, 'centerBadge', 'kicker', `${pfx} 중앙 배지`, 'UPGRADE', (b) => b.centerBadge);
        pushBlkField(blk.id, 'rightTag', 'kicker', `${pfx} 우측 태그`, '핵심 신기술', (b) => b.rightTag);
        pushBlkField(blk.id, 'rightTitle', 'headline', `${pfx} 우측 강조 제목`, '부스터 열교환기 탑재', (b) => b.rightTitle);
        pushBlkField(blk.id, 'rightDesc', 'body', `${pfx} 우측 설명`, '우측 설명', (b) => b.rightDesc, true);
      } else if (blk.kind === 'feature_grid') {
        pushBlkField(blk.id, 'sectionLabel', 'subhead', `${pfx} 그리드 소제목`, '핵심 특장점', (b) => b.sectionLabel);
        blk.cards.forEach((_, cIdx) => {
          pushBlkField(blk.id, `cards::${cIdx}::tag`, 'kicker', `${pfx} 카드${cIdx + 1} 태그`, 'POINT', (b) => b.cards?.[cIdx]?.tag || '');
          pushBlkField(blk.id, `cards::${cIdx}::title`, 'body', `${pfx} 카드${cIdx + 1} 제목`, '제목', (b) => b.cards?.[cIdx]?.title || '');
          pushBlkField(blk.id, `cards::${cIdx}::desc`, 'body', `${pfx} 카드${cIdx + 1} 설명`, '설명', (b) => b.cards?.[cIdx]?.desc || '');
        });
      } else if (blk.kind === 'step_flow') {
        pushBlkField(blk.id, 'sectionLabel', 'subhead', `${pfx} 순서도 소제목`, '진행 순서', (b) => b.sectionLabel);
        blk.steps.forEach((_, sIdx) => {
          pushBlkField(blk.id, `steps::${sIdx}::stepBadge`, 'kicker', `${pfx} 단계${sIdx + 1} 배지`, 'STEP', (b) => b.steps?.[sIdx]?.stepBadge || '');
          pushBlkField(blk.id, `steps::${sIdx}::title`, 'body', `${pfx} 단계${sIdx + 1} 제목`, '제목', (b) => b.steps?.[sIdx]?.title || '');
          pushBlkField(blk.id, `steps::${sIdx}::desc`, 'body', `${pfx} 단계${sIdx + 1} 설명`, '설명', (b) => b.steps?.[sIdx]?.desc || '');
        });
      } else if (blk.kind === 'visual_spotlight') {
        pushBlkField(blk.id, 'spotlightBadge', 'kicker', `${pfx} 상단 배지`, 'CORE TECH', (b) => b.spotlightBadge);
        pushBlkField(blk.id, 'modelCode', 'model', `${pfx} 모델코드`, '모델코드', (b) => b.modelCode);
        pushBlkField(blk.id, 'spotlightTitle', 'headline', `${pfx} 타이틀`, '제품 타이틀', (b) => b.spotlightTitle);
        pushBlkField(blk.id, 'spotlightDesc', 'body', `${pfx} 설명`, '보조 설명', (b) => b.spotlightDesc);
        blk.callouts.forEach((_, pIdx) => {
          pushBlkField(blk.id, `callouts::${pIdx}::label`, 'body', `${pfx} 핀${pIdx + 1} 항목`, '항목', (b) => b.callouts?.[pIdx]?.label || '');
          pushBlkField(blk.id, `callouts::${pIdx}::value`, 'body', `${pfx} 핀${pIdx + 1} 값`, '강조 값', (b) => b.callouts?.[pIdx]?.value || '');
        });
      } else if (blk.kind === 'checklist_qa') {
        pushBlkField(blk.id, 'sectionLabel', 'subhead', `${pfx} 소제목`, '핵심 체크', (b) => b.sectionLabel);
        blk.rows.forEach((_, rIdx) => {
          pushBlkField(blk.id, `rows::${rIdx}::titleOrQ`, 'subhead', `${pfx} 항목${rIdx + 1} 제목/질문`, '질문/항목', (b) => b.rows?.[rIdx]?.titleOrQ || '');
          pushBlkField(blk.id, `rows::${rIdx}::detailOrA`, 'body', `${pfx} 항목${rIdx + 1} 설명/답변`, '답변/설명', (b) => b.rows?.[rIdx]?.detailOrA || '', true);
        });
      } else if (blk.kind === 'poster_typography') {
        pushBlkField(blk.id, 'topStamp', 'kicker', `${pfx} 상단 스탬프`, 'SPECIAL NOTICE', (b) => b.topStamp);
        pushBlkField(blk.id, 'line1', 'headline', `${pfx} 빅타이포 1줄`, '첫째 줄 대제목', (b) => b.line1);
        pushBlkField(blk.id, 'line2', 'headline', `${pfx} 빅타이포 강조 2줄`, '강조 둘째 줄', (b) => b.line2);
        pushBlkField(blk.id, 'line3', 'headline', `${pfx} 빅타이포 3줄`, '셋째 줄', (b) => b.line3);
        pushBlkField(blk.id, 'pillTags', 'subhead', `${pfx} 핵심 키워드 칩`, '쉼표로 구분', (b) => b.pillTags);
        pushBlkField(blk.id, 'bodyCopy', 'body', `${pfx} 하단 본문 안내`, '안내 문장', (b) => b.bodyCopy, true);
      } else if (blk.kind === 'free_visual_media') {
        pushBlkField(blk.id, 'badgeText', 'kicker', `${pfx} 상단 배지`, 'VISUAL FOCUS', (b) => b.badgeText);
        pushBlkField(blk.id, 'modelCode', 'model', `${pfx} 모델코드`, 'WD25DB8995BZ', (b) => b.modelCode);
        pushBlkField(blk.id, 'headline', 'headline', `${pfx} 비주얼 메인 제목`, '메인 제목', (b) => b.headline);
        pushBlkField(blk.id, 'caption', 'body', `${pfx} 비주얼 설명`, '보조 설명', (b) => b.caption, true);
        pushBlkField(blk.id, 'specPills', 'subhead', `${pfx} 핵심 스펙 칩`, '쉼표로 구분', (b) => b.specPills);
      } else if (blk.kind === 'footer_wayfinding') {
        pushBlkField(blk.id, 'badgeText', 'kicker', `${pfx} 안내 배지`, '상담 안내', (b) => b.badgeText);
        pushBlkField(blk.id, 'calloutText', 'footer', `${pfx} 행동 유도 멘트`, '안내 문구', (b) => b.calloutText);
        pushBlkField(blk.id, 'subNote', 'footer', `${pfx} 하단 유의사항`, '유의사항', (b) => b.subNote);
      }
    });

    return fields;
  }

  if (cat === 'general_set' || cat === 'sub_set') {
    const fields: OrderedTextFieldDescriptor[] = [
      {
        id: 'pkg_kick',
        sector: 'kicker',
        label: '① 상단 시즌·타깃 배지 (비우면 숨김)',
        placeholder:
          cat === 'sub_set'
            ? '예: 36·60개월 맞춤 설계 · 무상케어 다품목 구독'
            : '예: 웨딩 · 입주 고객 최다 선택 다품목 구성',
        getValue: (s) => s.pkg.subKicker,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, subKicker: v } }),
      },
      {
        id: 'pkg_period',
        sector: 'kicker',
        label: '② 행사 기간 표기 (비우면 숨김)',
        placeholder: '예: 12.12 — 12.31 (비워두면 날짜 미표시)',
        getValue: (s) => s.pkg.period,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, period: v } }),
      },
      {
        id: 'pkg_head',
        sector: 'headline',
        label: '③ 세트 메인 대제목 (비우면 숨김)',
        placeholder:
          cat === 'sub_set'
            ? '예: 다품목 구독 다 해도 매월 이 금액!'
            : '예: 세탁기 + 건조기 다 해도 요 금액!',
        getValue: (s) => s.pkg.title,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, title: v } }),
      },
      {
        id: 'pkg_pricelabel',
        sector: 'priceLabel',
        label: '④ 가격 상단 라벨 (비우면 숨김)',
        placeholder: cat === 'sub_set' ? '예: 월 통합 체감 구독료' : '예: 세트 최종 혜택 행사가',
        getValue: (s) => s.pkg.priceLabel ?? '',
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, priceLabel: v } }),
      },
      {
        id: 'pkg_save',
        sector: 'benefit',
        label: '⑤ 할인 강조 스탬프 문구 (비우면 자동계산/숨김)',
        placeholder: '예: 총 -110만원 특별혜택',
        getValue: (s) => s.pkg.saveOverride,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, saveOverride: v } }),
      },
      {
        id: 'pkg_card_desc',
        sector: 'benefit',
        label: '⑥ 혜택 상세 요약 줄 (비우면 숨김)',
        placeholder: '예: 즉시할인 · L.POINT · 캐시백 적용 기준',
        getValue: (s) => s.pkg.cardBenefitDesc,
        setValue: (s, v) => ({
          ...s,
          pkg: { ...s.pkg, showCardBenefit: Boolean(v.trim()), cardBenefitDesc: v },
        }),
      },
    ];

    if (spec.packageVariant === 'D') {
      fields.push(
        {
          id: 'pkg_zcat',
          sector: 'kicker',
          label: '⑥-2 스포트라이트 결합 품목 라벨 (비우면 숨김)',
          placeholder: '예: 인기 소형가전 동시 결합',
          getValue: (s) => s.pkg.zeroAddonCat || '',
          setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, zeroAddonCat: v } }),
        },
        {
          id: 'pkg_zmod',
          sector: 'model',
          label: '⑥-3 스포트라이트 결합 모델명 (비우면 원형 박스 숨김)',
          placeholder: '예: 쿠쿠 IH 전기밥솥 6인용',
          getValue: (s) => s.pkg.zeroAddonModel || '',
          setValue: (s, v) => ({
            ...s,
            pkg: { ...s.pkg, zeroAddonEnabled: Boolean(v.trim()), zeroAddonModel: v },
          }),
        },
        {
          id: 'pkg_zfee',
          sector: 'benefit',
          label: '⑥-4 스포트라이트 결합 혜택 문구 (비우면 숨김)',
          placeholder: '예: 체감 월 0원 결합 혜택',
          getValue: (s) => s.pkg.zeroAddonOrigFee || '',
          setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, zeroAddonOrigFee: v } }),
        }
      );
    }

    fields.push({
      id: 'pkg_foot',
      sector: 'footer',
      label: '⑦ 하단 안내 멘트 (비우면 숨김)',
      placeholder: '예: 다품목 동시 구매 및 매장 상담 기준 혜택 안내',
      getValue: (s) => s.pkg.condNote,
      setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, condNote: v } }),
    });
    return fields;
  }

  if (spec.tpl === 'dock_hand') {
    const isHand = isHandwritingDockVariant(spec.dockHandVariant);
    if (isHand) {
      return [
        {
          id: 'dh_kick',
          sector: 'kicker',
          label: '① 상단 지점·타깃 문구 (비우면 숨김)',
          placeholder: '예: 경기광주점 단독 특별배정',
          getValue: (s) => s.dockHand.topTargetKicker,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, topTargetKicker: v } }),
        },
        {
          id: 'dh_tile',
          sector: 'headline',
          label: '② 메인 빅타일·헤더 키워드 (비우면 숨김)',
          placeholder: cat === 'sub_single' ? '예: 구독특가, 무상케어' : '예: 단독특가, 긴급할인',
          getValue: (s) => s.dockHand.tileKeyword,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, tileKeyword: v } }),
        },
        {
          id: 'dh_sub',
          sector: 'subhead',
          label: '③ 보조 타이틀 문구 (비우면 숨김)',
          placeholder: '예: 매니저 특별배정 한정 혜택',
          getValue: (s) => s.dockHand.twoLineSubHeadline,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, twoLineSubHeadline: v } }),
        },
        {
          id: 'dh_model',
          sector: 'model',
          label: '④ 브랜드 · 품목명 표기 (비우면 숨김)',
          placeholder: '예: 삼성 Micro RGB 75형 4K AI TV',
          getValue: (s) => s.dockHand.brandCat,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, brandCat: v } }),
        },
        {
          id: 'dh_feat',
          sector: 'body',
          label: '⑤ 핵심 장점 형광 캡슐 (비우면 숨김)',
          placeholder: '예: 낮에도 형광등 비침 없는 무반사 패널',
          getValue: (s) => s.dockHand.featureOneLine,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, featureOneLine: v } }),
        },
        {
          id: 'dh_note',
          sector: 'benefit',
          label: '⑥ 하단 조건·혜택 메모 (비우면 숨김)',
          placeholder: '예: 즉시할인 · 캐시백 적용 기준',
          getValue: (s) => s.dockHand.cardBenefitNote,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, cardBenefitNote: v } }),
        },
        {
          id: 'dh_stamp',
          sector: 'footer',
          label: '⑦ 우하단 보증 스탬프 배지 (비우면 숨김)',
          placeholder: '예: 롯데하이마트 경기광주점 단독 보증',
          getValue: (s) => s.dockHand.handStampBadge || '',
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, handStampBadge: v } }),
        },
      ];
    }

    const dockFields: OrderedTextFieldDescriptor[] = [
      {
        id: 'dh_a_model',
        sector: 'model',
        label: '① 브랜드 · 품목명 (비우면 숨김)',
        placeholder: '예: 삼성 Micro RGB 75형 4K AI TV',
        getValue: (s) => s.dockHand.brandCat,
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, brandCat: v } }),
      },
      {
        id: 'dh_a_feat',
        sector: 'headline',
        label: '② 핵심 셀링포인트 한 줄 제목 (비우면 숨김)',
        placeholder: '예: 낮에도 형광등 비침 없는 압도적 컬러볼륨!',
        getValue: (s) => s.dockHand.featureOneLine,
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, featureOneLine: v } }),
      },
      {
        id: 'dh_a_pills',
        sector: 'body',
        label: '③ 핵심 스펙 칩 (쉼표 구분 · 비우면 숨김)',
        placeholder: '예: 2026 NEW, 무반사 글레어프리, AI 4K',
        getValue: (s) => s.dockHand.specPills,
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, specPills: v } }),
      },
      {
        id: 'dh_a_topbadge',
        sector: 'kicker',
        label: '④ 가격 박스 상단 배지 (비우면 숨김)',
        placeholder: cat === 'sub_single' ? '예: 60개월 무상케어 구독' : '예: 일시불 · 카드 · 결합 최대혜택',
        getValue: (s) => s.dockHand.priceTopBadge ?? '',
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, priceTopBadge: v } }),
      },
      {
        id: 'dh_a_pricelabel',
        sector: 'priceLabel',
        label: '⑤ 가격 라벨 문구 (비우면 숨김)',
        placeholder: cat === 'sub_single' ? '예: 월 체감 구독료' : '예: 최대 혜택 구매 체감가',
        getValue: (s) => s.dockHand.priceLabel ?? '',
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, priceLabel: v } }),
      },
      {
        id: 'dh_a_note',
        sector: 'benefit',
        label: '⑥ 혜택 안내 줄 (비우면 숨김)',
        placeholder: '예: 즉시할인 · 캐시백 적용 기준',
        getValue: (s) => s.dockHand.cardBenefitNote,
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, cardBenefitNote: v } }),
      },
    ];

    if (cat === 'sub_single' || Boolean(spec.dockHand.subMonthlyText?.trim())) {
      dockFields.push({
        id: 'dh_a_subnote',
        sector: 'benefit',
        label: '⑥-2 구독 약정·무상케어 안내 (비우면 숨김)',
        placeholder: '예: 60개월 가전구독 · 무상케어 포함',
        getValue: (s) => s.dockHand.subPeriodNote,
        setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, subPeriodNote: v } }),
      });
    }

    dockFields.push(
      {
        id: 'dh_a_caret',
        sector: 'footer',
        label: '⑦ 하단 안심케어 바 제목 (비우면 안심케어 바 전체 숨김)',
        placeholder: '예: 가전수리 올케어 동시 가입 가능 (비우면 숨김)',
        getValue: (s) => (s.dockHand.showAllCareBar ? s.dockHand.allCareTitle : ''),
        setValue: (s, v) => ({
          ...s,
          dockHand: {
            ...s.dockHand,
            showAllCareBar: Boolean(v.trim()),
            allCareTitle: v,
            allCareDesc: v.trim()
              ? s.dockHand.allCareDesc || '집에 쓰던 가전 포함 34개 품목 고장 수리비 안심 보장'
              : '',
            allCarePrice: v.trim() ? s.dockHand.allCarePrice || '50,000원' : '',
          },
        }),
      }
    );

    if (spec.dockHand.showAllCareBar) {
      dockFields.push(
        {
          id: 'dh_a_cared',
          sector: 'footer',
          label: '⑦-2 안심케어 바 보조 설명 (비우면 숨김)',
          placeholder: '예: 집에 쓰던 가전 포함 34개 품목 수리비 보장',
          getValue: (s) => s.dockHand.allCareDesc,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, allCareDesc: v } }),
        },
        {
          id: 'dh_a_carep',
          sector: 'footer',
          label: '⑦-3 안심케어 금액 표기 (비우면 숨김)',
          placeholder: '예: 50,000원',
          getValue: (s) => s.dockHand.allCarePrice,
          setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, allCarePrice: v } }),
        }
      );
    }

    return dockFields;
  }

  if (spec.tpl === 'display') {
    return [
      {
        id: 'dp_badge',
        sector: 'kicker',
        label: '① 상단 진열 배지 문구 (비우면 숨김)',
        placeholder: '예: 매장보증 전시정품 · 단 1대',
        getValue: (s) => s.display.badgeText,
        setValue: (s, v) => ({ ...s, display: { ...s.display, badgeText: v } }),
      },
      {
        id: 'dp_grade',
        sector: 'kicker',
        label: '①-2 검수 등급 배지 (비우면 숨김)',
        placeholder: '예: 전문 매니저 검수보증',
        getValue: (s) => s.display.conditionGrade,
        setValue: (s, v) => ({ ...s, display: { ...s.display, conditionGrade: v } }),
      },
      {
        id: 'dp_head',
        sector: 'headline',
        label: '② 메인 대제목 (비우면 숨김)',
        placeholder: '예: 매장 보증 전시정품 스페셜 행사가',
        getValue: (s) => s.display.headline,
        setValue: (s, v) => ({ ...s, display: { ...s.display, headline: v } }),
      },
      {
        id: 'dp_model',
        sector: 'model',
        label: '③ 브랜드 · 제품명 (비우면 숨김)',
        placeholder: '예: LG 올레드 evo 77형 TV',
        getValue: (s) => s.display.brandCat,
        setValue: (s, v) => ({ ...s, display: { ...s.display, brandCat: v } }),
      },
      {
        id: 'dp_specs',
        sector: 'body',
        label: '④ 핵심 스펙 태그 (쉼표 구분 · 비우면 숨김)',
        placeholder: '예: 자발광 OLED, 144Hz, 초슬림 갤러리',
        getValue: (s) => s.display.specs,
        setValue: (s, v) => ({ ...s, display: { ...s.display, specs: v } }),
      },
      {
        id: 'dp_trust',
        sector: 'body',
        label: '⑤ 보증 체크 포인트 (쉼표 구분 · 비우면 숨김)',
        placeholder: '예: 정품 무상 A/S 동일, 매니저 검수 완료',
        getValue: (s) => s.display.trustPills,
        setValue: (s, v) => ({ ...s, display: { ...s.display, trustPills: v } }),
      },
      {
        id: 'dp_pricelabel',
        sector: 'priceLabel',
        label: '⑥ 가격 상단 라벨 (비우면 숨김)',
        placeholder: '예: 전시정품 최종 행사가',
        getValue: (s) => s.display.priceLabel ?? '',
        setValue: (s, v) => ({ ...s, display: { ...s.display, priceLabel: v } }),
      },
      {
        id: 'dp_ben',
        sector: 'benefit',
        label: '⑦ 하단 혜택·안내 줄 (비우면 숨김)',
        placeholder: '예: 진열 1대 한정 소진 시 조기 마감',
        getValue: (s) => s.display.benefit,
        setValue: (s, v) => ({ ...s, display: { ...s.display, benefit: v } }),
      },
    ];
  }

  // 기본 단품 (일반 단품 / 구독 단품: everyday, limited)
  return [
    {
      id: 'sg_kick',
      sector: 'kicker',
      label: '① 상단 포인트 배지 (비우면 숨김)',
      placeholder:
        cat === 'sub_single'
          ? '예: 60개월 무상케어 가전구독'
          : '예: BEST PICK · 경기광주점 단독',
      getValue: (s) => s.single.kicker,
      setValue: (s, v) => ({ ...s, single: { ...s.single, kicker: v } }),
    },
    ...(spec.tpl === 'limited'
      ? [
          {
            id: 'sg_stock',
            sector: 'kicker' as PopSectorKey,
            label: '①-2 한정수량 · 특별배정 배지 (비우면 숨김)',
            placeholder: '예: 선착순 5대 한정',
            getValue: (s: StorePopSpec) => s.single.stockBadge,
            setValue: (s: StorePopSpec, v: string) => ({
              ...s,
              single: { ...s.single, stockBadge: v },
            }),
          },
        ]
      : []),
    {
      id: 'sg_period',
      sector: 'kicker',
      label: '② 행사 기간 표기 (비워두면 날짜 완전히 숨김)',
      placeholder: '예: 12.12 — 12.31 (비우면 미표시)',
      getValue: (s) => s.single.period,
      setValue: (s, v) => ({ ...s, single: { ...s.single, period: v } }),
    },
    {
      id: 'sg_head',
      sector: 'headline',
      label: '③ 메인 대제목 (비우면 숨김)',
      placeholder: '예: 거실의 격을 높이는 압도적 화질 특별전',
      getValue: (s) => s.single.headline,
      setValue: (s, v) => ({ ...s, single: { ...s.single, headline: v } }),
    },
    {
      id: 'sg_lead',
      sector: 'subhead',
      label: '④ 보조 설명 리드 문구 (비우면 숨김)',
      placeholder: '예: 오직 우리 매장에서만 만나는 집중 혜택을 확인하세요',
      getValue: (s) => s.single.lead,
      setValue: (s, v) => ({ ...s, single: { ...s.single, lead: v } }),
    },
    {
      id: 'sg_model',
      sector: 'model',
      label: '⑤ 브랜드 · 품목명 (비우면 숨김)',
      placeholder: '예: 삼성 비스포크 AI 콤보 25/20kg',
      getValue: (s) => s.single.brandCat,
      setValue: (s, v) => ({ ...s, single: { ...s.single, brandCat: v } }),
    },
    {
      id: 'sg_specs',
      sector: 'body',
      label: '⑥ 핵심 스펙 태그 (쉼표 구분 · 비우면 숨김)',
      placeholder: '예: 에너지 1등급, AI 맞춤건조, 자동세제투입',
      getValue: (s) => s.single.specs,
      setValue: (s, v) => ({ ...s, single: { ...s.single, specs: v } }),
    },
    {
      id: 'sg_pricelabel',
      sector: 'priceLabel',
      label: '⑦ 가격 상단 라벨 (비우면 숨김)',
      placeholder: cat === 'sub_single' ? '예: 월 체감 구독료' : '예: 최대 혜택 행사가',
      getValue: (s) => s.single.priceLabel ?? '',
      setValue: (s, v) => ({ ...s, single: { ...s.single, priceLabel: v } }),
    },
    {
      id: 'sg_save',
      sector: 'benefit',
      label: '⑧ 가격 강조 스탬프 (비우면 자동계산/숨김)',
      placeholder: '예: -50만원 파격혜택',
      getValue: (s) => s.single.saveOverride,
      setValue: (s, v) => ({ ...s, single: { ...s.single, saveOverride: v } }),
    },
    {
      id: 'sg_ben',
      sector: 'benefit',
      label: '⑨ 하단 할인·혜택 요약 줄 (비우면 숨김)',
      placeholder: '예: 즉시할인 -30만 · 캐시백 -15만 적용 기준',
      getValue: (s) => s.single.benefit,
      setValue: (s, v) => ({ ...s, single: { ...s.single, benefit: v } }),
    },
  ];
}
