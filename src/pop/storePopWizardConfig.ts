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
 * - 일반/구독 단품·세트: 1.디자인·색상 -> 2.AI모델·가격 -> 3.할인·혜택 -> 4.문구·글꼴 -> 5.크기·출력
 * - 비교표: 1.디자인·색상 -> 2.AI모델·스펙표·가격 -> 3.문구·글꼴 -> 4.크기·출력
 * - 커팅 / 설명형: 1.디자인·색상 -> 2.문구·글꼴 -> 3.분할크기·출력
 */
export function getWizardStepsForCategory(cat: PopPrimaryCategory): PopWizardStepMeta[] {
  if (cat === 'cutting') {
    return [
      { key: 'type_design_color', stepNum: 1, shortTitle: '디자인·색상', fullTitle: '1단계 · 커팅 스타일 및 색상 선택' },
      { key: 'copy_font_freetext', stepNum: 2, shortTitle: '문구·글꼴', fullTitle: '2단계 · 커팅 문구 · 인기 글꼴 · 칸별 구성' },
      { key: 'paper_output', stepNum: 3, shortTitle: '분할·인쇄', fullTitle: '3단계 · A4/A3 4·6분할 규격 및 인쇄' },
    ];
  }
  if (cat === 'explain') {
    return [
      { key: 'type_design_color', stepNum: 1, shortTitle: '디자인·색상', fullTitle: '1단계 · 설명형 디자인 및 색상 선택' },
      { key: 'copy_font_freetext', stepNum: 2, shortTitle: '안내문구·글꼴', fullTitle: '2단계 · 설명 문구 · 인기 글꼴 · 자유 텍스트' },
      { key: 'paper_output', stepNum: 3, shortTitle: '크기·인쇄', fullTitle: '3단계 · 용지 크기 및 인쇄' },
    ];
  }
  if (cat === 'compare') {
    return [
      { key: 'type_design_color', stepNum: 1, shortTitle: '스타일·색상', fullTitle: '1단계 · 비교표 4스타일 및 색상 선택' },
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
 * 7대 유형별로 해당 유형에 속하는 POP 디자인 시안만 필터링하여 반환
 */
export function getDesignsForPrimaryCategory(cat: PopPrimaryCategory): CategoryDesignOption[] {
  if (cat === 'general_single') {
    return [
      { id: 'gs_ev_a', groupLabel: '주력 쇼카드', tpl: 'everyday', variant: 'A', badge: '무박스 키아트', title: '스위스 갤러리 포스터', desc: '초대형 타이틀 + 실사 누끼 + 오픈 행사가' },
      { id: 'gs_ev_d', groupLabel: '주력 쇼카드', tpl: 'everyday', variant: 'D', badge: '아치 쇼윈도', title: '투톤 아치 쇼윈도', desc: '부드러운 아치 무대와 절취선 가격 티켓' },
      { id: 'gs_ev_b', groupLabel: '주력 쇼카드', tpl: 'everyday', variant: 'B', badge: '컬러블록', title: '투톤 컬러블록 쇼카드', desc: '진한 상단 헤더와 하단 행사가 데크' },
      { id: 'gs_ev_c', groupLabel: '주력 쇼카드', tpl: 'everyday', variant: 'C', badge: '센터 배너', title: '센터 포커스 시그니처', desc: '중앙 집중 타이틀과 하단 프라이스 독' },
      { id: 'gs_lm_b', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'B', badge: 'VIP 바우처', title: '타공 VIP 바우처 티켓', desc: '좌측 수직 스파인과 바코드 특가 티켓' },
      { id: 'gs_lm_a', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'A', badge: '도어버스터', title: '메가 도어버스터 특가', desc: '상단 한정수량 바와 하단 강렬한 가격 볼트' },
      { id: 'gs_lm_c', groupLabel: '특가 · 진열보증', tpl: 'limited', variant: 'C', badge: '사선 슬래시', title: '자이언트 사선 슬래시', desc: '역동적 대각선 슬래시와 원형 혜택 스탬프' },
      { id: 'gs_dp_c', groupLabel: '특가 · 진열보증', tpl: 'display', variant: 'C', badge: '진열 보증서', title: '진열정품 골드 보증서', desc: '전시 정품 신뢰감과 특별 인하가 동시 강조' },
      { id: 'gs_dp_d', groupLabel: '특가 · 진열보증', tpl: 'display', variant: 'D', badge: '3단 인하', title: '계단식 프라이스 드롭', desc: '출고가 → 인하 → 최종가 계단식 비교' },
      { id: 'gs_dh_a', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'A', badge: 'ESL 밀착 도크', title: '전자가격표 옆 올인원 도크', desc: '가격표 옆 1장으로 핵심장점+체감가+올케어 통합' },
      { id: 'gs_dh_b', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'B', badge: '입체 타일 마카', title: '입체 낱글자 타일 손글씨', desc: '[단][독][특][가] 타일 + 유성매직/수기 빈칸 전환' },
      { id: 'gs_dh_c', groupLabel: '가격표 도크 · 손글씨', tpl: 'dock_hand', variant: 'C', badge: '선버스트 손글씨', title: '선버스트 두 줄 단독특가', desc: '방사형 선버스트 헤더와 대형 마카 특가 보드' },
    ];
  }

  if (cat === 'sub_single') {
    return [
      { id: 'ss_ev_a', groupLabel: '구독 메인 쇼카드', tpl: 'everyday', variant: 'A', badge: '구독 키아트', title: '무박스 구독 갤러리 쇼카드', desc: '36·60개월 월 체감 구독료가 시원하게 꽂히는 포스터' },
      { id: 'ss_ev_d', groupLabel: '구독 메인 쇼카드', tpl: 'everyday', variant: 'D', badge: '구독 쇼윈도', title: '아치 쇼윈도 구독 티켓', desc: '무상케어 스펙과 월 체감가를 담은 아치형 쇼카드' },
      { id: 'ss_ev_b', groupLabel: '구독 메인 쇼카드', tpl: 'everyday', variant: 'B', badge: '구독 컬러블록', title: '투톤 구독 임팩트 쇼카드', desc: '상단 구독 핵심 카피와 하단 월 체감가 강조' },
      { id: 'ss_lm_b', groupLabel: '구독 특가 · 도크', tpl: 'limited', variant: 'B', badge: '구독 바우처', title: 'VIP 구독 혜택 바우처', desc: '제휴카드·구독플러스 결합 월 체감가 바우처' },
      { id: 'ss_lm_a', groupLabel: '구독 특가 · 도크', tpl: 'limited', variant: 'A', badge: '구독 도어버스터', title: '구독 월체감가 볼트', desc: '멀리서도 월 구독료가 한눈에 읽히는 고대비 보드' },
      { id: 'ss_dh_a', groupLabel: '구독 특가 · 도크', tpl: 'dock_hand', variant: 'A', badge: 'ESL 구독 도크', title: '전자가격표 옆 구독·일시불 도크', desc: '전자가격표 옆에 월 구독 체감가를 직관적으로 매칭' },
    ];
  }

  if (cat === 'general_set') {
    return [
      { id: 'gset_a', groupLabel: '다품목 일시불 세트', tpl: 'package', variant: 'A', badge: '파노라마 쇼룸', title: '플래그십 다품목 쇼룸 세트', desc: '실제 가전 비율대로 정렬된 다품목 무대와 세트 혜택가' },
      { id: 'gset_c', groupLabel: '다품목 일시불 세트', tpl: 'package', variant: 'C', badge: '빅카피 매거진', title: '대화형 빅카피 세트 포스터', desc: '"이 모든 걸 다 해도 요 금액" 잡지 표지형 세트 보드' },
      { id: 'gset_b', groupLabel: '다품목 일시불 세트', tpl: 'package', variant: 'B', badge: '컬러월 쇼룸', title: '혼수 · 입주 공간맞춤 세트', desc: '품목 구성 칩과 합산 할인 폭을 깔끔하게 정리한 보드' },
      { id: 'gset_d', groupLabel: '다품목 일시불 세트', tpl: 'package', variant: 'D', badge: '결합 스포트라이트', title: '주력 세트 + 추가 결합 강조형', desc: '메인 세트 옆 추가 결합 혜택을 원형 스포트라이트로 부각' },
    ];
  }

  if (cat === 'sub_set') {
    return [
      { id: 'sset_a', groupLabel: '다품목 구독 세트', tpl: 'package', variant: 'A', badge: '구독 파노라마', title: '다품목 구독 파노라마 쇼룸', desc: '품목별 36·60개월 구독 무대와 월 통합 체감가 볼트' },
      { id: 'sset_b', groupLabel: '다품목 구독 세트', tpl: 'package', variant: 'B', badge: '구간별 혼합구독', title: '36·60개월 구간 체감 구독 보드', desc: '1~36개월 / 37~60개월 구간별 월 체감가와 구독플러스 상세' },
      { id: 'sset_c', groupLabel: '다품목 구독 세트', tpl: 'package', variant: 'C', badge: '구독 빅카피', title: '구독 다 해도 매월 이 금액!', desc: '초기 목돈 ZERO 대화형 카피와 월 체감가 대형 숫자 강조' },
      { id: 'sset_d', groupLabel: '다품목 구독 세트', tpl: 'package', variant: 'D', badge: '+0원 소형 결합', title: '본품 구독 + 소형가전 월 0원 결합', desc: '주력 가전 구독 시 인기 소형가전 체감 월 0원 스포트라이트' },
    ];
  }

  if (cat === 'compare') {
    return [
      { id: 'cmp_a', groupLabel: '비교표 4대 스타일', tpl: 'compare_best3', variant: 'A', badge: '스타일 1 · 표준', title: '인기 BEST 3 골든 포디움 매트릭스', desc: '1·2·3위 왕관 메달 + 제품 누끼 + 추천 고객 태그 + 5행 스펙표' },
      { id: 'cmp_b', groupLabel: '비교표 4대 스타일', tpl: 'compare_best3', variant: 'B', badge: '스타일 2 · 맞대결', title: '1 : 1 라이벌 VS 스펙 맞대결 아레나', desc: '양대 라이벌 모델을 좌우 히어로 무대와 중앙 VS 바로 정면 비교' },
      { id: 'cmp_c', groupLabel: '비교표 4대 스타일', tpl: 'compare_best3', variant: 'C', badge: '스타일 3 · 라인업', title: '실속 · 주력 BEST · 최고급 3단계 카드', desc: '예산·등급별 3단 카드 구성으로 상위 모델 업셀링에 최적' },
      { id: 'cmp_d', groupLabel: '비교표 4대 스타일', tpl: 'compare_best3', variant: 'D', badge: '스타일 4 · 매거진', title: '백화점 바잉 가이드 체크리스트 (3~4모델)', desc: '3~4개 모델 핵심 스펙과 추천 대상을 백화점 표처럼 고밀도 대조' },
    ];
  }

  if (cat === 'cutting') {
    return [
      { id: 'cut_a', groupLabel: '팝아트 · 기품 다이컷 6스타일', tpl: 'edge_cutting', variant: 'A', badge: '스타일 1 · 왕관순위', title: '크라운 3D 팝아트 순위형 (판매 1·2·3위)', desc: '입체 글자 위 메탈 왕관 + 별 리본 + 글자 윤곽선 화이트 칼선' },
      { id: 'cut_b', groupLabel: '팝아트 · 기품 다이컷 6스타일', tpl: 'edge_cutting', variant: 'B', badge: '스타일 2 · 폭발특가', title: '선버스트 액션 폭발 특가형 (단독특가!)', desc: '방사형 폭발 스파이크와 번개가 글자 크기에 맞춰 터지는 팝아트' },
      { id: 'cut_c', groupLabel: '팝아트 · 기품 다이컷 6스타일', tpl: 'edge_cutting', variant: 'C', badge: '스타일 3 · 월계수보증', title: '로얄 골드 월계수 기품 보증형 (점장추천)', desc: '좌우 황금 월계수 리스와 크레스트가 감싸는 기품 있는 다이컷' },
      { id: 'cut_d', groupLabel: '팝아트 · 기품 다이컷 6스타일', tpl: 'edge_cutting', variant: 'D', badge: '스타일 4 · 말풍선', title: '샤우팅 입체 말풍선 콜아웃형 (장점 한방)', desc: '"말만하면 온도조절!"처럼 제품이 말을 거는 입체 포인터 타이포' },
      { id: 'cut_e', groupLabel: '팝아트 · 기품 다이컷 6스타일', tpl: 'edge_cutting', variant: 'E', badge: '스타일 5 · 테크스펙', title: '네온 아케이드 스펙 빅넘버형 (Mini LED)', desc: '테크 오빗 링과 스파클로 기술명·용량·등급을 각인하는 스티커' },
      { id: 'cut_f', groupLabel: '팝아트 · 기품 다이컷 6스타일', tpl: 'edge_cutting', variant: 'F', badge: '스타일 6 · 실사결합', title: '실사 제품 누끼 + 입체 타이포 일체형', desc: '제품 투명 누끼와 입체 글씨를 하나의 화이트 칼선으로 감싼 커팅' },
    ];
  }

  return [
    { id: 'exp_a', groupLabel: '설치 · 체험 · 동선 3스타일', tpl: 'solution_exp', variant: 'A', badge: '시공 전·후 도해', title: '설치 고민 해결 도해 보드 (슬림수전·무타공)', desc: '시공 전·후 단면 벡터 도해와 확정 시공비를 명쾌히 안내' },
    { id: 'exp_b', groupLabel: '설치 · 체험 · 동선 3스타일', tpl: 'solution_exp', variant: 'B', badge: 'LIVE 체험 유도', title: 'LIVE ON 상시 작동 체험존 액션 카드', desc: '스탠바이미·미라이 스피커 등 직접 작동 체험 유도 스탠드 카드' },
    { id: 'exp_c', groupLabel: '설치 · 체험 · 동선 3스타일', tpl: 'solution_exp', variant: 'C', badge: '층별 동선 안내', title: '1F·2F 층별 매장 동선 & 상담존 안내 보드', desc: '입구·계단·엘리베이터·모바일 상담존 방향 화살표 안내 보드' },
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
      { slot: 'accentColor', label: '③ 왕관 · 광선 · 월계수 · 별 장식색', hint: '크라운·선버스트 스파이크·월계수·스파클 포인트 색상' },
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
      { slot: 'accentColor', label: '⑥ 우위 스펙(★) 하이라이트 포인트색', hint: '우위 스펙 셀 배경 틴트 및 추천 태그 강조색' },
    ];
  }

  if (spec.tpl === 'dock_hand' && (spec.dockHandVariant === 'B' || spec.dockHandVariant === 'C')) {
    return [
      { slot: 'bgColor', label: '① 손글씨 대지 전체 배경색', hint: '포스터 외곽 프레임 및 바탕 색상' },
      { slot: 'cardColor', label: '② 마카 가격 기입 보드 바탕색', hint: '손글씨 숫자가 적히는 중앙 종이 보드 색상' },
      { slot: 'headerColor', label: '③ 입체 낱글자 타일 · 상단 헤더색', hint: '[단][독][특][가] 입체 타일 및 상단 헤더 채움색' },
      { slot: 'titleColor', label: '④ 상단 타깃 · 모델명 글씨색', hint: '보조 카피 및 품목·모델명 글자색' },
      { slot: 'priceColor', label: '⑤ 손글씨 특가 숫자 · 취소선 강조색', hint: '최종 손글씨 특가 숫자와 이중 취소선·스탬프 색상' },
      { slot: 'accentColor', label: '⑥ 형광펜 밑줄 · 타일 테두리 포인트', hint: '가격 아래 형광 하이라이트 및 포인트 장식색' },
    ];
  }

  if (cat === 'explain') {
    return [
      { slot: 'bgColor', label: '① 안내 보드 전체 바탕 배경색', hint: '포스터 전체 배경 색상' },
      { slot: 'cardColor', label: '② 도해 · 구역 안내 카드 배경색', hint: '시공 전·후 박스 및 층별 안내 카드 안쪽 배경' },
      { slot: 'headerColor', label: '③ 상단 헤더 · 질문 배너 색상', hint: '상단 강조 박스 및 메인 구조 테두리색' },
      { slot: 'titleColor', label: '④ 메인 헤드라인 글씨색', hint: '핵심 안내 대제목 텍스트 색상' },
      { slot: 'priceColor', label: '⑤ 시공비 · 핵심 수치 강조색', hint: '99,000원 / 299,000원 등 핵심 금액·상태 강조색' },
      { slot: 'accentColor', label: '⑥ SOLUTION 해결 · LIVE 배지 포인트', hint: '시공 후 해결 도해 및 방향 화살표 강조색' },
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

  if (cat === 'cutting') {
    ids = ['CUTTING_A4_4UP', 'CUTTING_A4_6UP', 'CUTTING_A3_4UP', 'CUTTING_A3_6UP'];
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
 * 4단계(문구·글꼴 스텝)에서 현재 POP의 위→아래 순서대로 실제 존재하는 문구 입력칸만 반환
 */
export function getOrderedTextFieldsForSpec(spec: StorePopSpec): OrderedTextFieldDescriptor[] {
  const cat = resolvePrimaryCategoryForSpec(spec);

  if (cat === 'compare') {
    const list: OrderedTextFieldDescriptor[] = [
      {
        id: 'cmp_kicker',
        sector: 'kicker',
        label: '① 상단 에디션 배지 문구',
        placeholder: '예: LOTTE HIMART 경기광주점 · CURATION',
        getValue: (s) => s.compare.categoryTag,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, categoryTag: v } }),
      },
      {
        id: 'cmp_head',
        sector: 'headline',
        label: '② 비교표 메인 대제목',
        placeholder: '예: 올인원 세탁건조기 인기 BEST 3 한눈에 비교',
        getValue: (s) => s.compare.boardTitle,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, boardTitle: v } }),
      },
      {
        id: 'cmp_sub',
        sector: 'subhead',
        label: '③ 보조 설명 (비워두면 숨김)',
        placeholder: '예: 용량부터 건조 방식, 체감 혜택가까지 매대에서 바로 비교하세요',
        getValue: (s) => s.compare.boardSubtitle,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, boardSubtitle: v } }),
      },
    ];
    if (spec.compareVariant === 'B') {
      list.push({
        id: 'cmp_vs',
        sector: 'kicker',
        label: '③-2 VS 맞대결 상단 포인트 배지',
        placeholder: '예: 경기광주점 최다 고민 양대 플래그십 맞대결',
        getValue: (s) => s.compare.vsHighlightLabel,
        setValue: (s, v) => ({ ...s, compare: { ...s.compare, vsHighlightLabel: v } }),
      });
    }
    list.push({
      id: 'cmp_foot',
      sector: 'footer',
      label: '④ 하단 안내 멘트 (비워두면 숨김)',
      placeholder: '예: ※ 진열 상품 상단 1·2·3위 태그로 위치를 바로 확인하실 수 있습니다.',
      getValue: (s) => s.compare.bottomNotice,
      setValue: (s, v) => ({ ...s, compare: { ...s.compare, bottomNotice: v } }),
    });
    return list;
  }

  if (cat === 'explain') {
    const sv = spec.solutionVariant || 'A';
    const base: OrderedTextFieldDescriptor[] = [
      {
        id: 'sol_kick',
        sector: 'kicker',
        label: '① 상단 카테고리 배지',
        placeholder: '예: SPACE & INSTALL SOLUTION',
        getValue: (s) => s.solution.topKicker,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, topKicker: v } }),
      },
      {
        id: 'sol_q',
        sector: 'subhead',
        label: '② 고객 공감 질문 / 상단 리드',
        placeholder: '예: 좁은 다용도실 수도꼭지 때문에 설치 포기하셨나요?',
        getValue: (s) => s.solution.painQuestion,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, painQuestion: v } }),
      },
      {
        id: 'sol_head',
        sector: 'headline',
        label: '③ 메인 핵심 헤드라인',
        placeholder: '예: 슬림수전 맞춤 시공으로 깔끔 설치!',
        getValue: (s) => s.solution.mainHeadline,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, mainHeadline: v } }),
      },
      {
        id: 'sol_lead',
        sector: 'body',
        label: '④ 상세 보조 설명',
        placeholder: '벽면 돌출 폭을 확 줄여 빌트인처럼 맞춰 드립니다',
        multiline: true,
        getValue: (s) => s.solution.subLead,
        setValue: (s, v) => ({ ...s, solution: { ...s.solution, subLead: v } }),
      },
    ];
    if (sv === 'A') {
      base.push(
        {
          id: 'sol_bf',
          sector: 'body',
          label: '⑤ 시공 전(BEFORE) 설명',
          placeholder: '일반 돌출 수전 문제점',
          getValue: (s) => s.solution.beforeDesc,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, beforeDesc: v } }),
        },
        {
          id: 'sol_af',
          sector: 'body',
          label: '⑥ 시공 후(SOLUTION) 설명',
          placeholder: '슬림수전 교체 후 해결점',
          getValue: (s) => s.solution.afterDesc,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, afterDesc: v } }),
        },
        {
          id: 'sol_p1',
          sector: 'finalPrice',
          label: '⑦ 핵심 시공비 / 안내 금액 1',
          placeholder: '예: 99,000원',
          getValue: (s) => s.solution.priceValue1,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, priceValue1: v } }),
        }
      );
    } else if (sv === 'C') {
      base.push(
        {
          id: 'sol_z1',
          sector: 'body',
          label: '⑤ 1번 층/구역 안내 제목 & 설명',
          placeholder: '빌트인 · 냉장고 · 세탁건조기',
          getValue: (s) => s.solution.zone1Title,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone1Title: v } }),
        },
        {
          id: 'sol_z2',
          sector: 'body',
          label: '⑥ 2번 층/구역 안내 제목 & 설명',
          placeholder: '모바일 휴대폰 상담존 · PC · 타건샵',
          getValue: (s) => s.solution.zone2Title,
          setValue: (s, v) => ({ ...s, solution: { ...s.solution, zone2Title: v } }),
        }
      );
    }
    base.push({
      id: 'sol_act',
      sector: 'footer',
      label: '⑧ 하단 행동 유도 멘트',
      placeholder: '예: 지금 매니저에게 우리 집 설치 가능 여부를 문의하세요!',
      getValue: (s) => s.solution.actionCallout,
      setValue: (s, v) => ({ ...s, solution: { ...s.solution, actionCallout: v } }),
    });
    return base;
  }

  if (cat === 'general_set' || cat === 'sub_set') {
    return [
      {
        id: 'pkg_kick',
        sector: 'kicker',
        label: '① 상단 시즌·타깃 배지',
        placeholder: '예: 웨딩 · 입주 고객 최다 선택 다품목 구성',
        getValue: (s) => s.pkg.subKicker,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, subKicker: v } }),
      },
      {
        id: 'pkg_period',
        sector: 'kicker',
        label: '② 행사 기간 표기',
        placeholder: '예: 12.01 — 12.31',
        getValue: (s) => s.pkg.period,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, period: v } }),
      },
      {
        id: 'pkg_head',
        sector: 'headline',
        label: '③ 세트 메인 대제목',
        placeholder: '예: 세탁기 + 건조기 다 해도 요 금액!',
        getValue: (s) => s.pkg.title,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, title: v } }),
      },
      {
        id: 'pkg_save',
        sector: 'benefit',
        label: '④ 할인 강조 스탬프 문구 (비워두면 자동계산/숨김)',
        placeholder: '예: 총 -110만원 특별혜택',
        getValue: (s) => s.pkg.saveOverride,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, saveOverride: v } }),
      },
      {
        id: 'pkg_foot',
        sector: 'footer',
        label: '⑤ 하단 안내 멘트',
        placeholder: '예: 다품목 동시 구매 및 매장 상담 기준 혜택 안내',
        getValue: (s) => s.pkg.condNote,
        setValue: (s, v) => ({ ...s, pkg: { ...s.pkg, condNote: v } }),
      },
    ];
  }

  if (spec.tpl === 'dock_hand') {
    const isHand = spec.dockHandVariant === 'B' || spec.dockHandVariant === 'C';
    return isHand
      ? [
          {
            id: 'dh_kick',
            sector: 'kicker',
            label: '① 상단 지점·타깃 문구',
            placeholder: '예: 경기광주 입주민 · 경기광주점만의',
            getValue: (s) => s.dockHand.topTargetKicker,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, topTargetKicker: v } }),
          },
          {
            id: 'dh_tile',
            sector: 'headline',
            label: '② 입체 낱글자 빅타일 키워드 (2~6자)',
            placeholder: '예: 단독특가, 긴급할인, 초특가',
            getValue: (s) => s.dockHand.tileKeyword,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, tileKeyword: v } }),
          },
          {
            id: 'dh_sub',
            sector: 'subhead',
            label: '③ 보조 타이틀 문구',
            placeholder: '예: 매니저 특별배정 한정 혜택',
            getValue: (s) => s.dockHand.twoLineSubHeadline,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, twoLineSubHeadline: v } }),
          },
          {
            id: 'dh_model',
            sector: 'model',
            label: '④ 브랜드 · 품목명 표기',
            placeholder: '예: 삼성 Micro RGB 75형 4K AI TV',
            getValue: (s) => s.dockHand.brandCat,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, brandCat: v } }),
          },
          {
            id: 'dh_note',
            sector: 'benefit',
            label: '⑤ 하단 조건·혜택 메모 (비워두면 숨김)',
            placeholder: '예: 제휴카드 전월 실적 충족 기준',
            getValue: (s) => s.dockHand.cardBenefitNote,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, cardBenefitNote: v } }),
          },
        ]
      : [
          {
            id: 'dh_a_model',
            sector: 'model',
            label: '① 브랜드 · 품목명',
            placeholder: '예: 삼성 Micro RGB 75형 4K AI TV',
            getValue: (s) => s.dockHand.brandCat,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, brandCat: v } }),
          },
          {
            id: 'dh_a_feat',
            sector: 'headline',
            label: '② 핵심 셀링포인트 한 줄 제목',
            placeholder: '예: 낮에도 형광등 비침 없는 압도적 컬러볼륨!',
            getValue: (s) => s.dockHand.featureOneLine,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, featureOneLine: v } }),
          },
          {
            id: 'dh_a_pills',
            sector: 'body',
            label: '③ 핵심 스펙 칩 (쉼표로 구분)',
            placeholder: '예: 2026 NEW, 무반사 글레어프리, AI 4K',
            getValue: (s) => s.dockHand.specPills,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, specPills: v } }),
          },
          {
            id: 'dh_a_note',
            sector: 'benefit',
            label: '④ 혜택 안내 줄 (비워두면 숨김)',
            placeholder: '예: 즉시할인 · 캐시백 적용 기준',
            getValue: (s) => s.dockHand.cardBenefitNote,
            setValue: (s, v) => ({ ...s, dockHand: { ...s.dockHand, cardBenefitNote: v } }),
          },
        ];
  }

  if (spec.tpl === 'display') {
    return [
      {
        id: 'dp_badge',
        sector: 'kicker',
        label: '① 상단 진열 배지 문구',
        placeholder: '예: 매장보증 전시정품 · 단 1대',
        getValue: (s) => s.display.badgeText,
        setValue: (s, v) => ({ ...s, display: { ...s.display, badgeText: v } }),
      },
      {
        id: 'dp_head',
        sector: 'headline',
        label: '② 메인 대제목',
        placeholder: '예: 매장 보증 전시정품 스페셜 행사가',
        getValue: (s) => s.display.headline,
        setValue: (s, v) => ({ ...s, display: { ...s.display, headline: v } }),
      },
      {
        id: 'dp_model',
        sector: 'model',
        label: '③ 브랜드 · 제품명',
        placeholder: '예: LG 올레드 evo 77형 TV',
        getValue: (s) => s.display.brandCat,
        setValue: (s, v) => ({ ...s, display: { ...s.display, brandCat: v } }),
      },
      {
        id: 'dp_trust',
        sector: 'body',
        label: '④ 보증 체크 포인트 (쉼표 구분)',
        placeholder: '예: 정품 무상 A/S 동일, 매니저 검수 완료',
        getValue: (s) => s.display.trustPills,
        setValue: (s, v) => ({ ...s, display: { ...s.display, trustPills: v } }),
      },
      {
        id: 'dp_ben',
        sector: 'benefit',
        label: '⑤ 하단 혜택·안내 줄 (비워두면 숨김)',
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
      label: '① 상단 포인트 배지',
      placeholder: '예: BEST PICK · 경기광주점 단독',
      getValue: (s) => s.single.kicker,
      setValue: (s, v) => ({ ...s, single: { ...s.single, kicker: v } }),
    },
    ...(spec.tpl === 'limited'
      ? [
          {
            id: 'sg_stock',
            sector: 'kicker' as PopSectorKey,
            label: '①-2 한정수량 배지',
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
      id: 'sg_head',
      sector: 'headline',
      label: '② 메인 대제목',
      placeholder: '예: 거실의 격을 높이는 압도적 화질 특별전',
      getValue: (s) => s.single.headline,
      setValue: (s, v) => ({ ...s, single: { ...s.single, headline: v } }),
    },
    {
      id: 'sg_lead',
      sector: 'subhead',
      label: '③ 보조 설명 리드 문구',
      placeholder: '예: 오직 우리 매장에서만 만나는 집중 혜택을 확인하세요',
      getValue: (s) => s.single.lead,
      setValue: (s, v) => ({ ...s, single: { ...s.single, lead: v } }),
    },
    {
      id: 'sg_model',
      sector: 'model',
      label: '④ 브랜드 · 품목명',
      placeholder: '예: 삼성 비스포크 AI 콤보 25/20kg',
      getValue: (s) => s.single.brandCat,
      setValue: (s, v) => ({ ...s, single: { ...s.single, brandCat: v } }),
    },
    {
      id: 'sg_specs',
      sector: 'body',
      label: '⑤ 핵심 스펙 태그 (쉼표로 구분)',
      placeholder: '예: 에너지 1등급, AI 맞춤건조, 자동세제투입',
      getValue: (s) => s.single.specs,
      setValue: (s, v) => ({ ...s, single: { ...s.single, specs: v } }),
    },
    {
      id: 'sg_save',
      sector: 'finalPrice',
      label: '⑥ 가격 강조 스탬프 (비워두면 자동계산/숨김)',
      placeholder: '예: -50만원 파격혜택',
      getValue: (s) => s.single.saveOverride,
      setValue: (s, v) => ({ ...s, single: { ...s.single, saveOverride: v } }),
    },
    {
      id: 'sg_ben',
      sector: 'benefit',
      label: '⑦ 하단 할인·혜택 요약 줄 (비워두면 숨김)',
      placeholder: '예: 즉시할인 -30만 · 캐시백 -15만 적용 기준',
      getValue: (s) => s.single.benefit,
      setValue: (s, v) => ({ ...s, single: { ...s.single, benefit: v } }),
    },
  ];
}
