export type DisplayPopPaperSize = 'a3-portrait' | 'a4-portrait' | 'a4-2up';

export interface DisplayPopItem {
  id: string;
  brand: string;
  category: string;
  modelName: string;
  specLine: string;
  listPrice: number;
  salePrice: number;
  showExtraBenefit: boolean;
  extraBenefitLabel: string;
  finalBenefitPrice: number;
  badgeText: string;
  showTrustPills: boolean;
  showStoreFooter: boolean;
  rawRowText?: string;
}

export interface DisplayCatalogEntry {
  id: string;
  brand: string;
  category: string;
  modelName: string;
  specLine: string;
  listPrice: number;
  salePrice: number;
  finalBenefitPrice: number;
  sheetName?: string;
  rawRowText: string;
}

export const DEFAULT_EXTRA_BENEFIT_LABEL = '제휴카드 캐시백(전월 실적 조건 충족 시)';

export const DISPLAY_BADGE_OPTIONS = [
  '전시 1대 한정',
  '진열상품 특별할인',
  '선착순 마지막 1대',
  '전시 현품 초특가',
] as const;
