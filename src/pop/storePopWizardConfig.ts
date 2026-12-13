import {
  POP_PRIMARY_CATEGORIES,
  PopPrimaryCategory,
  PopPrimaryCategoryMeta,
} from './storePopIspConfig';
import { PopColorSlotKey, PopSectorKey } from './storePopPaletteAndTypo';
import {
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
      { key: 'type_design_color', stepNum: 1, shortTitle: '디자인·색상', fullTitle: '1단계 · 설명형 4스타일 및 색상 선택' },
      { key: 'copy_font_freetext', stepNum: 2, shortTitle: '안내문구·글꼴', fullTitle: '2단계 · 설명 문구 · 인기 글꼴 · 자유 텍스트' },
      { key: 'paper_output', stepNum: 3, shortTitle: '크기·인쇄', fullTitle: '3단계 · 용지 크기 및 인쇄' },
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
      { id: 'cut_a', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'A', badge: '스타일 1 · 왕관순위', title: '크라운 3D 팝아트 순위형 (판매 1·2·3위)', desc: '입체 글자 위 메탈 왕관 + 별 리본 + 글자 윤곽선 화이트 칼선' },
      { id: 'cut_b', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'B', badge: '스타일 2 · 폭발특가', title: '선버스트 액션 폭발 특가형 (단독특가!)', desc: '방사형 폭발 스파이크와 번개가 글자 크기에 맞춰 터지는 팝아트' },
      { id: 'cut_c', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'C', badge: '스타일 3 · 월계수보증', title: '로얄 골드 월계수 기품 보증형 (점장추천)', desc: '좌우 황금 월계수 리스와 크레스트가 감싸는 기품 있는 다이컷' },
      { id: 'cut_d', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'D', badge: '스타일 4 · 말풍선', title: '샤우팅 입체 말풍선 콜아웃형 (장점 한방)', desc: '"말만하면 온도조절!"처럼 제품이 말을 거는 입체 포인터 타이포' },
      { id: 'cut_e', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'E', badge: '스타일 5 · 테크스펙', title: '네온 아케이드 스펙 빅넘버형 (Mini LED)', desc: '테크 오빗 링과 스파클로 기술명·용량·등급을 각인하는 스티커' },
      { id: 'cut_f', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'F', badge: '스타일 6 · 실사결합', title: '실사 제품 누끼 + 입체 타이포 일체형', desc: '제품 투명 누끼와 입체 글씨를 하나의 화이트 칼선으로 감싼 커팅' },
      { id: 'cut_g', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'G', badge: 'NEW · 스타일 7 · 마키전구', title: '브로드웨이 아치 전구 마키 & 페넌트형', desc: '레트로 극장 아치 간판과 반짝이는 전구 도트가 글자 폭만큼 확장' },
      { id: 'cut_h', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'H', badge: 'NEW · 스타일 8 · 그래피티', title: '스트리트 대각 테이프 & 썬더 윙 팝아트형', desc: '대각선 아티스트 테이프 슬래시와 좌우 번개 날개가 터지는 파격 커팅' },
      { id: 'cut_i', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'I', badge: 'NEW · 스타일 9 · 윙왁스실링', title: '로얄 골드 윙(Wing) & 왁스 실링 인장형', desc: '16각 로얄 왁스 실링 로제트와 좌우 황금 날개가 펼쳐지는 VIP 인장' },
      { id: 'cut_j', groupLabel: '팝아트 · 기품 다이컷 10스타일', tpl: 'edge_cutting', variant: 'J', badge: 'NEW · 스타일 10 · 아치웨이브', title: '3D 무지개 곡선 아치 웨이브 & 메가폰형', desc: '글자 자체가 둥근 무지개 아치 곡선을 타고 휘어지는 파격 곡선 커팅' },
    ];
  }

  return [
    { id: 'exp_a', groupLabel: '설치 · 체험 · 동선 · Q&A 4스타일', tpl: 'solution_exp', variant: 'A', badge: '스타일 1 · 시공 도해', title: '설치 고민 해결 도해 보드 (슬림수전·무타공)', desc: '시공 전·후 단면 벡터 도해와 확정 시공비를 명쾌히 안내' },
    { id: 'exp_b', groupLabel: '설치 · 체험 · 동선 · Q&A 4스타일', tpl: 'solution_exp', variant: 'B', badge: '스타일 2 · LIVE 체험', title: 'LIVE ON 상시 작동 체험존 액션 카드', desc: '스탠바이미·미라이 스피커 등 직접 작동 체험 유도 스탠드 카드' },
    { id: 'exp_c', groupLabel: '설치 · 체험 · 동선 · Q&A 4스타일', tpl: 'solution_exp', variant: 'C', badge: '스타일 3 · 층별 동선', title: '1F·2F 층별 매장 동선 & 상담존 안내 보드', desc: '입구·계단·엘리베이터·모바일 상담존 방향 화살표 안내 보드' },
    { id: 'exp_d', groupLabel: '설치 · 체험 · 동선 · Q&A 4스타일', tpl: 'solution_exp', variant: 'D', badge: 'NEW · 스타일 4 · Q&A', title: '매니저 1분 핵심 Q&A 체크카드 (3문 3답)', desc: '설치·구독·폐가전 수거 등 최다 질문 3가지를 말풍선 카드로 해결' },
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
      { slot: 'bgColor', label: '① 안내 보드 전체 바탕 배경색', hint: '포스터 전체 배경 색상' },
      { slot: 'cardColor', label: '② 도해 · Q&A · 구역 카드 배경색', hint: '시공 전·후 박스 및 Q&A·층별 카드 안쪽 배경' },
      { slot: 'headerColor', label: '③ 상단 헤더 · 질문 배너 색상', hint: '상단 강조 박스 및 메인 구조 테두리색' },
      { slot: 'titleColor', label: '④ 메인 헤드라인 글씨색', hint: '핵심 안내 대제목 텍스트 색상' },
      { slot: 'priceColor', label: '⑤ 시공비 · 핵심 수치 강조색', hint: '99,000원 / 299,000원 등 핵심 금액·Q번호 강조색' },
      { slot: 'accentColor', label: '⑥ SOLUTION 해결 · LIVE 배지 포인트', hint: '시공 후 해결 도해 및 답변(A) 강조색' },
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
    const sv = spec.solutionVariant || 'A';
    const base: OrderedTextFieldDescriptor[] = [
      {
        id: 'sol_kick',
        sector: 'kicker',
        label: '① 상단 카테고리 배지 (비우면 숨김)',
        placeholder: '예: SPACE & INSTALL SOLUTION',
        getValue: (s) => s.solution.topKicker,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, topKicker: v } }),
      },
    ];
    if (sv === 'B') {
      base.push({
        id: 'sol_live_badge',
        sector: 'kicker',
        label: '①-2 LIVE 작동 상태 배지 (비우면 숨김)',
        placeholder: '예: LIVE ON · 지금 바로 손으로 체험 가능',
        getValue: (s) => s.solution.liveStatusBadge || '',
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, liveStatusBadge: v } }),
      });
    }
    base.push(
      {
        id: 'sol_q',
        sector: 'subhead',
        label: '② 고객 공감 질문 / 상단 리드 (비우면 숨김)',
        placeholder: '예: 좁은 다용도실 수도꼭지 때문에 설치 포기하셨나요?',
        getValue: (s) => s.solution.painQuestion,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, painQuestion: v } }),
      },
      {
        id: 'sol_head',
        sector: 'headline',
        label: '③ 메인 핵심 헤드라인 (비우면 숨김)',
        placeholder: '예: 슬림수전 맞춤 시공으로 깔끔 설치!',
        getValue: (s) => s.solution.mainHeadline,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, mainHeadline: v } }),
      },
      {
        id: 'sol_lead',
        sector: 'body',
        label: '④ 상세 보조 설명 (비우면 숨김)',
        placeholder: '벽면 돌출 폭을 확 줄여 빌트인처럼 맞춰 드립니다',
        multiline: true,
        getValue: (s) => s.solution.subLead,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, subLead: v } }),
      }
    );

    if (sv === 'A') {
      base.push(
        {
          id: 'sol_bf_t',
          sector: 'body',
          label: '⑤-1 시공 전(BEFORE) 제목 (비우면 숨김)',
          placeholder: '예: 시공 전 · 일반 돌출 수전',
          getValue: (s) => s.solution.beforeTitle,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, beforeTitle: v } }),
        },
        {
          id: 'sol_bf',
          sector: 'body',
          label: '⑤-2 시공 전(BEFORE) 설명 (비우면 숨김)',
          placeholder: '일반 돌출 수전 문제점',
          getValue: (s) => s.solution.beforeDesc,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, beforeDesc: v } }),
        },
        {
          id: 'sol_af_t',
          sector: 'body',
          label: '⑥-1 시공 후(SOLUTION) 제목 (비우면 숨김)',
          placeholder: '예: 시공 후 · 경기광주점 슬림수전',
          getValue: (s) => s.solution.afterTitle,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, afterTitle: v } }),
        },
        {
          id: 'sol_af',
          sector: 'body',
          label: '⑥-2 시공 후(SOLUTION) 설명 (비우면 숨김)',
          placeholder: '슬림수전 교체 후 해결점',
          getValue: (s) => s.solution.afterDesc,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, afterDesc: v } }),
        },
        {
          id: 'sol_pl1',
          sector: 'priceLabel',
          label: '⑦-1 안내 금액 1 항목명 (비우면 숨김)',
          placeholder: '예: 슬림수전 맞춤제작 · 전문시공',
          getValue: (s) => s.solution.priceLabel1,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceLabel1: v } }),
        },
        {
          id: 'sol_p1',
          sector: 'finalPrice',
          label: '⑦-2 핵심 시공비 / 안내 금액 1 (비우면 숨김)',
          placeholder: '예: 99,000원',
          getValue: (s) => s.solution.priceValue1,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceValue1: v } }),
        },
        {
          id: 'sol_pl2',
          sector: 'priceLabel',
          label: '⑦-3 안내 금액 2 항목명 (비우면 숨김)',
          placeholder: '예: 사전 방문 공간 실측 상담',
          getValue: (s) => s.solution.priceLabel2,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceLabel2: v } }),
        },
        {
          id: 'sol_p2',
          sector: 'finalPrice',
          label: '⑦-4 안내 금액 2 값 (비우면 숨김)',
          placeholder: '예: 무료 지원',
          getValue: (s) => s.solution.priceValue2,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceValue2: v } }),
        },
        {
          id: 'sol_chk',
          sector: 'benefit',
          label: '⑦-5 안심 체크 포인트 (쉼표 구분 · 비우면 숨김)',
          placeholder: '예: 정품 자재 사용, 누수 방지 시공',
          getValue: (s) => s.solution.trustChecklist,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, trustChecklist: v } }),
        }
      );
    } else if (sv === 'B') {
      base.push(
        {
          id: 'sol_b_chk',
          sector: 'body',
          label: '⑤ 체험 가이드 포인트 (쉼표 구분 · 비우면 숨김)',
          placeholder: '예: 가로·세로 회전 테스트, 터치 조작 체험',
          getValue: (s) => s.solution.trustChecklist,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, trustChecklist: v } }),
        },
        {
          id: 'sol_b_pl1',
          sector: 'priceLabel',
          label: '⑥-1 하단 혜택/상태 라벨 (비우면 숨김)',
          placeholder: '예: 제휴카드 + 구독 결합 월 체감가',
          getValue: (s) => s.solution.priceLabel1,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceLabel1: v } }),
        },
        {
          id: 'sol_b_pv1',
          sector: 'finalPrice',
          label: '⑥-2 하단 혜택/상태 강조값 (비우면 숨김)',
          placeholder: '예: 월 22,600원대~',
          getValue: (s) => s.solution.priceValue1,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceValue1: v } }),
        }
      );
    } else if (sv === 'C') {
      base.push(
        {
          id: 'sol_z1b',
          sector: 'kicker',
          label: '⑤-1 1번 층/구역 배지 (비우면 숨김)',
          placeholder: '예: 2F · 프리미엄 대형가전관',
          getValue: (s) => s.solution.zone1Badge,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone1Badge: v } }),
        },
        {
          id: 'sol_z1',
          sector: 'body',
          label: '⑤-2 1번 층/구역 제목 (비우면 숨김)',
          placeholder: '빌트인 · 냉장고 · 세탁건조기',
          getValue: (s) => s.solution.zone1Title,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone1Title: v } }),
        },
        {
          id: 'sol_z1d',
          sector: 'body',
          label: '⑤-3 1번 층/구역 상세 설명 (비우면 숨김)',
          placeholder: '웨딩·입주 다품목 패키지 상담',
          getValue: (s) => s.solution.zone1Desc,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone1Desc: v } }),
        },
        {
          id: 'sol_z2b',
          sector: 'kicker',
          label: '⑥-1 2번 층/구역 배지 (비우면 숨김)',
          placeholder: '예: 1F · 모토피아 & IT 체험관',
          getValue: (s) => s.solution.zone2Badge,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone2Badge: v } }),
        },
        {
          id: 'sol_z2',
          sector: 'body',
          label: '⑥-2 2번 층/구역 제목 (비우면 숨김)',
          placeholder: '모바일 휴대폰 상담존 · PC · 타건샵',
          getValue: (s) => s.solution.zone2Title,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone2Title: v } }),
        },
        {
          id: 'sol_z2d',
          sector: 'body',
          label: '⑥-3 2번 층/구역 상세 설명 (비우면 숨김)',
          placeholder: '통신 3사 즉시개통 · 중고폰 보상',
          getValue: (s) => s.solution.zone2Desc,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone2Desc: v } }),
        }
      );
    } else if (sv === 'D') {
      base.push(
        {
          id: 'sol_fq1',
          sector: 'subhead',
          label: '⑤-1 Q1 질문 (비우면 카드 숨김)',
          placeholder: '예: 우리 집 다용도실에 딱 맞게 들어갈까요?',
          getValue: (s) => s.solution.faq1Q || '',
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, faq1Q: v } }),
        },
        {
          id: 'sol_fa1',
          sector: 'body',
          label: '⑤-2 A1 답변',
          placeholder: '전문 기사 사전 무료 방문 실측으로 점검해 드립니다.',
          multiline: true,
          getValue: (s) => s.solution.faq1A || '',
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, faq1A: v } }),
        },
        {
          id: 'sol_fq2',
          sector: 'subhead',
          label: '⑥-1 Q2 질문 (비우면 카드 숨김)',
          placeholder: '예: 일시불과 36·60개월 구독 중 무엇이 유리한가요?',
          getValue: (s) => s.solution.faq2Q || '',
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, faq2Q: v } }),
        },
        {
          id: 'sol_fa2',
          sector: 'body',
          label: '⑥-2 A2 답변',
          placeholder: '카드 실적과 무상케어 혜택을 비교해 더 유리한 쪽으로 설계합니다.',
          multiline: true,
          getValue: (s) => s.solution.faq2A || '',
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, faq2A: v } }),
        },
        {
          id: 'sol_fq3',
          sector: 'subhead',
          label: '⑦-1 Q3 질문 (비우면 카드 숨김)',
          placeholder: '예: 쓰던 가전 수거와 희망일 배송도 되나요?',
          getValue: (s) => s.solution.faq3Q || '',
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, faq3Q: v } }),
        },
        {
          id: 'sol_fa3',
          sector: 'body',
          label: '⑦-2 A3 답변',
          placeholder: '지정일 맞춤 배송과 기존 폐가전 무상 수거까지 원스톱 지원합니다.',
          multiline: true,
          getValue: (s) => s.solution.faq3A || '',
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, faq3A: v } }),
        }
      );
    }

    base.push({
      id: 'sol_act',
      sector: 'footer',
      label: '⑧ 하단 행동 유도 멘트 (비우면 숨김)',
      placeholder: '예: 지금 매니저에게 우리 집 설치 가능 여부를 문의하세요!',
      getValue: (s) => s.solution.actionCallout,
      setValue: (s, v) => ({ ...s, solution: { ...s.solution, actionCallout: v } }),
    });
    return base;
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
