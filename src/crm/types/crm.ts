export type CustomerStatus =
  | '신규/미발송'
  | '발송완료'
  | '상담진행중'
  | '미구매/고민중'
  | '계약완료'
  | '배송완료'
  | '취소/보류';

export type SortOrder = 'regDesc' | 'deliveryAsc' | 'amountDesc' | 'urgentFirst';

export type CrmPrimaryTab =
  | '전체'
  | '🔥 할일·긴급'
  | '💬 상담중'
  | '🚚 배송'
  | '✅ 배송완료'
  | '취소/보류';

export type FilterTab =
  | CrmPrimaryTab
  | '🔥긴급/오늘할일'
  | '🚚물류/배송대기'
  | '🎁사은품미지급'
  | CustomerStatus;

export type SlipDeliveryStatus = '배송대기' | '배송완료';

export const MAX_QUOTES_PER_CUSTOMER = 30;

export type CustomerSaleType = 'general' | 'subscription' | 'hybrid';

export type PreedMailPlanType = '36m' | '60m_from_36m';

export interface CustomerFreedCounts {
  // 플러스 구독 (종류 무관 건당 90,000원 수당)
  hi72: number;
  hi90: number;
  hi108: number;
  // 일반 하이프리드 (75: 6만 / 150: 12만 / 225: 18만 / 300: 24만)
  hf75: number;
  hf150: number;
  hf225: number;
  hf300: number;
}

export interface PurchasedModelEntry {
  id: string;
  category: string;
  modelName: string;
  quantity: number;
  saleType: 'general' | 'subscription';
  /** 일반: 제품 행사가/실구매가 합계(단가×수량), 구독: 구독원금 */
  principalAmount: number;
}

export interface ModelIncentiveRule {
  id: string;
  category: string;
  modelCode: string;
  productName?: string;
  incentiveAmount: number;
  saleTypeFilter?: 'all' | 'general' | 'subscription';
  note?: string;
  /** true이면 직원 본인 폰(로컬)에만 추가/수정한 개인 단가 항목 (공식 시트 동기화 시 보존, 시트 업로드 시 제외) */
  isPersonalLocal?: boolean;
}

export interface MonthlyModelIncentiveSheet {
  yearMonth: string; // 'YYYY-MM'
  updatedAt: string;
  sourceLabel: string;
  rules: ModelIncentiveRule[];
}

export type ModelIncentivesMap = Record<string, MonthlyModelIncentiveSheet>;

export type SettlementTabId = 'sales' | 'freed' | 'models';

export interface QuotePlan2Summary {
  itemSummary: string;
  paidAmount: number;
  netAmount: number;
  benefit?: string;
  performanceAmount?: number;
}

export interface QuoteRecord {
  id: string;
  title: string;
  createdAt: string;
  itemSummary: string;
  paidAmount: number;
  netAmount: number;
  benefit: string;
  // 신규 통합 견적기 완벽 호환용 스냅샷
  proposalState?: any;
  quoteMode?: 'general' | 'subscription' | 'hybrid';
  plan2Summary?: QuotePlan2Summary;
  planSummaries?: QuotePlan2Summary[];
  // 실적 정산 기준 (일반: 제품 합계 금액 / 구독: 구독원금 / 혼합: 합산)
  performanceAmount?: number;
  generalProductTotal?: number;
  subscriptionPrincipal?: number;
  freedCounts?: CustomerFreedCounts;
  purchasedModels?: PurchasedModelEntry[];
  // HISIS 판매접수등록 확정 전표 전용 메타데이터
  orderNo?: string; // 전표번호 (예: 20261125-0011)
  isConfirmedSlip?: boolean; // HISIS 확정 전표 여부
  contractDate?: string; // 전표별 계약/접수일 (YYYY-MM-DD, 총판 기준월)
  deliveryDate?: string; // 전표별 배달일자 (YYYY-MM-DD, 실판 기준월)
  deliveryStatus?: SlipDeliveryStatus; // '배송대기' | '배송완료'
  deliveredAtMs?: number; // 해당 전표가 배송완료로 확정된 시각(ms)
  outboundType?: string; // 출고지/직배 요약 (예: '자송', '타사물류 / 타사직배')
  deliveryTimeSlot?: string; // 배달 시간대 (예: '오후FT')
}

export interface CustomerItem {
  id: string;
  regDate: string; // 등록일시 (YYYY-MM-DD HH:mm)
  contractDate?: string; // 계약/매출일 (YYYY-MM-DD, 총판 기준월 · 미지정 시 regDate 기준)
  name: string;
  phone: string;
  items: string;
  paidAmount: number; // 결제금액 (고객 안내용 실결제가 또는 월 구독료)
  netAmount: number; // 체감가 (고객 안내용 최종 혜택가 또는 월 체감가)
  expectedBenefit: string;
  deliveryDate: string; // YYYY-MM-DD (실판 기준월)
  status: CustomerStatus;
  memo: string;

  // 실적/수당 정산 전용 필드 (총판·실판 및 프리드·모델 수당 자동 계산용)
  saleType?: CustomerSaleType;
  performanceAmount?: number; // 실적기준액 (구독: 구독원금, 일반: 제품합계금액, 혼합: 합산)
  generalProductTotal?: number; // 일반 제품 합계 금액
  subscriptionPrincipal?: number; // 구독원금 합계
  freedCounts?: CustomerFreedCounts; // 프리드 가입 구좌 내역
  purchasedModels?: PurchasedModelEntry[]; // 구매 확정 모델 상세 목록

  // 매장 실전 추가 항목
  orderNo?: string; // 대표/최신 전표번호
  giftItems?: string; // 약속 사은품 내역
  giftSent?: boolean; // 사은품 지급 완료 여부
  giftSentAtMs?: number; // 사은품 지급 완료 처리 시각(ms)
  logisticsConfirmed?: boolean; // 물류/기사 배정 확인 여부

  // 하이프리드 / 구독프리드 주문번호 영구 보관 및 자동 메일 발송 이력
  preedOrderNos?: string[]; // 정규화된 가입번호 배열 (예: ['HI1043200', 'HI1043201'])
  preedMailPlanType?: PreedMailPlanType; // '36m' | '60m_from_36m'
  preedMailSentAt?: string; // 최근 발송/요청 시각 (YYYY-MM-DD HH:mm)
  preedSubscriberName?: string; // 상조 실가입자명 (고객명과 다를 때 보존)

  // 미결/고민 고객 재연락 예정일 (YYYY-MM-DD)
  followUpDate?: string;

  // 고객별 다중 전표·견적 보관함 (최대 30개)
  quotes?: QuoteRecord[];

  // 배송완료 및 모든 전표·사은품 처리 완료 시각 추적 (14일 경과 자동정리 기산 기준)
  deliveredCompletedAtMs?: number;
  allSettledAtMs?: number;
  /** 배송·사은품·다중전표가 모두 완료된 뒤 14일이 경과하여 고객목록에서만 자동 정리된 시각(ms). 월간 실적·수당 지표는 100% 영구 보존됨! */
  autoArchivedAt?: number;

  // 휴지통 (소프트 삭제: 삭제된 시각 타임스탬프 ms)
  deletedAt?: number;
  // 최종 상태 변경 시각 (중복 병합 시 최신 삭제/복원 우선 적용)
  updatedAtMs?: number;
}

export interface SMSTemplate {
  id: string;
  label: string;
  icon: string;
  badgeColor: string;
  generate: (customer: CustomerItem) => string;
}
