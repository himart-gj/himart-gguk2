import type {
  GeneralExtraBenefitItem,
  GeneralPlanData,
  HiPlusCounts,
  HiPlusPlanSpec,
  ProductVisualKind,
  ProposalState,
} from './proposal';

export type LottePlanCardUsageMode = 'use_card' | 'no_card';
export type LottePlanInstallmentMonths = 1 | 2 | 3 | 4 | 5;

export const LOTTE_PLAN_INSTALLMENT_OPTIONS: readonly {
  months: LottePlanInstallmentMonths;
  label: string;
  shortLabel: string;
}[] = [
  { months: 1, label: '일시불', shortLabel: '일시불' },
  { months: 2, label: '2개월 할부', shortLabel: '2개월' },
  { months: 3, label: '3개월 할부', shortLabel: '3개월' },
  { months: 4, label: '4개월 할부', shortLabel: '4개월' },
  { months: 5, label: '5개월 할부', shortLabel: '5개월' },
] as const;

export function normalizeLottePlanInstallmentMonths(
  raw?: number | null
): LottePlanInstallmentMonths {
  const n = Math.round(Number(raw) || 1);
  if (n === 2 || n === 3 || n === 4 || n === 5) return n;
  return 1;
}

export const LOTTE_PLAN_TIER_MATRIX: {
  spend: 70 | 120 | 200;
  months: 12 | 24 | 36;
  discount: number;
}[] = [
  { spend: 70, months: 12, discount: 240000 },
  { spend: 70, months: 24, discount: 480000 },
  { spend: 70, months: 36, discount: 720000 },
  { spend: 120, months: 12, discount: 300000 },
  { spend: 120, months: 24, discount: 600000 },
  { spend: 120, months: 36, discount: 900000 },
  { spend: 200, months: 12, discount: 360000 },
  { spend: 200, months: 24, discount: 720000 },
  { spend: 200, months: 36, discount: 1080000 },
];

export const WOONGJIN_PLAN_FREED_PLANS: HiPlusPlanSpec[] = [
  {
    id: 'hi72',
    name: 'Hi웅진플랜 72',
    buttonLabel: 'Hi웅진플랜 72',
    planCode: '72',
    totalSupport: 720000,
    monthlySupport36: 20000,
    monthlySupport48: 15000,
    monthlySupport60: 12000,
    monthlyDeposit1to90: 40000,
    depositMonths: 90,
    deferMonths: 30,
    maturityRefund: 3600000,
  },
  {
    id: 'hi90',
    name: 'Hi웅진플랜 90',
    buttonLabel: 'Hi웅진플랜 90',
    planCode: '90',
    totalSupport: 900000,
    monthlySupport36: 25000,
    monthlySupport48: 18750,
    monthlySupport60: 15000,
    monthlyDeposit1to90: 50000,
    depositMonths: 90,
    deferMonths: 30,
    maturityRefund: 4500000,
  },
  {
    id: 'hi108',
    name: 'Hi웅진플랜 108',
    buttonLabel: 'Hi웅진플랜 108',
    planCode: '108',
    totalSupport: 1080000,
    monthlySupport36: 30000,
    monthlySupport48: 22500,
    monthlySupport60: 18000,
    monthlyDeposit1to90: 60000,
    depositMonths: 90,
    deferMonths: 30,
    maturityRefund: 5400000,
  },
];

export interface LottePlanInstallmentScheduleRow {
  monthIndex: number; // 1 ~ M
  label: string;
  baseInstallment: number; // 5% 청구할인 우선 차감 후 해당 회차 할부 원금
  planBillingDiscount: number; // 해당 회차에 차감되는 플랜 청구할인 금액
  installmentBillAfterPlanDiscount: number; // 할부금에서 플랜선할인만 차감한 금액
  noCardMonthlyCharge: number; // 프리드 미가입 + 카드 미사용 설정 시 해당 회차 미사용 청구금(예: 2만원/2.5만원/3만원)
  actualBilledAmount: number; // 해당 회차 실제 카드 청구 금액 (미사용 청구금 포함)
  isFirstMonthInstallmentZero: boolean; // 첫 달 할부금이 플랜할인으로 0원 상쇄되었는지 여부
  isFirstMonthZeroBilled: boolean; // 첫 달 최종 실청구액이 0원인지 여부
}

export interface LottePlanInstallmentScheduleBreakdown {
  installmentMonths: LottePlanInstallmentMonths;
  isInstallment: boolean;
  installmentLabel: string;
  cardPayAmount: number;
  applied5pDiscount: number;
  principalAfter5p: number;
  planPreDiscount: number;
  appliedPlanDiscountOnInstallments: number;
  carryOverPlanCredit: number; // 할부원금 총액보다 플랜할인이 더 클 때 남는 카드대금 이월 할인액
  firstMonthBaseInstallment: number;
  subsequentBaseInstallment: number;
  firstMonthPlanDiscount: number;
  remainingPlanDiscountAfterFirst: number;
  subsequentMonthlyPlanDiscount: number; // 2~M회차 대표 월 플랜 청구할인액
  firstMonthInstallmentOnlyBill: number;
  subsequentInstallmentOnlyBill: number;
  firstMonthActualBill: number;
  subsequentActualBill: number; // 2~M회차 대표 실제 월 청구액
  hasUniformSubsequentBills: boolean;
  installmentOnlyTotalBilled: number; // 할부기간 순수 할부 잔여 청구 합계 (미사용 청구금 제외)
  totalActualBilled: number; // 할부기간(1~M회차) 실제 카드 청구 합계
  isPlanServiceApplied: boolean;
  cardUsageMode: LottePlanCardUsageMode;
  hasPreedApplied: boolean;
  planTotalMonths: number; // 12 | 24 | 36 | 0
  planSpendManwon: number; // 70 | 120 | 200 | 0
  scheduledMonthlyNonUsageCharge: number; // 플랜별 미사용 시 월 청구금 (70만: 20,000 / 120만: 25,000 / 200만: 30,000)
  applyNoCardMonthlyCharge: boolean; // 카드 미사용 + 프리드 미가입 시 월 미사용 청구금 자동 합산 여부
  activeMonthlyNonUsageCharge: number; // 현재 할부 회차에 자동 합산되는 월 미사용 청구금
  totalInstallmentPeriodNoCardCharge: number; // 1~M회차 동안 합산된 미사용 청구금 소계
  hasRemainingPlanPeriodInfo: boolean; // 프리드 미가입 상태에서 할부 종료 후 남은 약정 기간이 존재하는지 여부
  remainingPlanStartMonth: number; // 예: 5개월 할부 시 6
  remainingPlanEndMonth: number; // 예: 12 / 24 / 36
  remainingPlanMonths: number; // 예: 7 / 19 / 31
  remainingPlanMonthlyChargeIfNoCard: number; // 남은 기간 실적 미충족·프리드 미가입 시 월 청구금
  remainingPlanTotalChargeIfNoCard: number; // 남은 기간 실적 미충족·프리드 미가입 시 잔여기간 총 청구금
  activeRemainingPlanTotalCharge: number; // 현재 카드 미사용 설정 시 잔여기간 확정 청구 총액
  fullPlanTermActualBilled: number; // 1~약정종료월 전체 총 실제 청구액
  rows: LottePlanInstallmentScheduleRow[];
}

/**
 * 롯데 플랜 카드 일시불 / 2~5개월 할부 결제 시 월별 청구할인 및 실제 청구금 산출:
 * 1) 당일 카드 결제원금(cardPayAmount)에서 1차 5% 청구할인(최대 5만원)이 가장 먼저 차감됨.
 * 2) 남은 원금(principalAfter5p)이 선택한 할부 개월(2~5개월, 일시불은 1개월)로 분할됨
 *    (카드 할부 규정에 따라 2~M회차는 백원 단위 절사, 자투리는 1회차 합산).
 * 3) 플랜 약정 할인금(planPreDiscount)이 1회차(첫 달) 할부 청구금에서 우선 차감:
 *    - 첫 달 할부금이 플랜 할인금보다 적으면 첫 달 할부 청구분은 0원 처리.
 *    - 남은 플랜 할인금(planPreDiscount - 1회차 차감액)은 나머지 할부 개월 수(M - 1개월)로
 *      나누어 매달 청구할인으로 균등 차감됨.
 * 4) 프리드 미가입(woongjinTotalAccounts === 0) + 카드 미사용(cardUsageMode === 'no_card') 설정 시:
 *    - 매월 플랜 미사용 청구금(70만: 2만원 / 120만: 2.5만원 / 200만: 3만원)이 1~M회차에 자동 표시·합산되며,
 *    - 할부 종료 후 남은 약정 기간(M+1 ~ 약정개월) 동안 청구되는 금액이 하단 요약으로 산출됨.
 *    - 프리드(Hi웅진플랜) 가입 시에는 상조 청구할인으로 상쇄되므로 미사용 청구금을 표시하지 않음.
 */
export function calculateLottePlanInstallmentSchedule(params: {
  cardPayAmount: number;
  installmentMonths?: number | null;
  billingDiscount5p: number;
  planPreDiscount: number;
  isPlanServiceApplied?: boolean;
  planTotalMonths?: number | null;
  planSpendManwon?: number | null;
  planMonthlyCharge?: number | null;
  cardUsageMode?: LottePlanCardUsageMode;
  woongjinTotalAccounts?: number | null;
}): LottePlanInstallmentScheduleBreakdown {
  const installmentMonths = normalizeLottePlanInstallmentMonths(
    params.installmentMonths
  );
  const isInstallment = installmentMonths >= 2;
  const installmentLabel =
    installmentMonths === 1 ? '일시불' : `${installmentMonths}개월 할부`;

  const cardPayAmount = Math.max(0, Math.round(Number(params.cardPayAmount) || 0));
  const raw5p = Math.max(0, Math.round(Number(params.billingDiscount5p) || 0));
  const applied5pDiscount = Math.min(cardPayAmount, raw5p);
  const principalAfter5p = Math.max(0, cardPayAmount - applied5pDiscount);
  const planPreDiscount = Math.max(0, Math.round(Number(params.planPreDiscount) || 0));

  const cardUsageMode: LottePlanCardUsageMode =
    params.cardUsageMode === 'no_card' ? 'no_card' : 'use_card';
  const woongjinTotalAccounts = Math.max(
    0,
    Math.floor(Number(params.woongjinTotalAccounts) || 0)
  );
  const hasPreedApplied = woongjinTotalAccounts > 0;
  const isPlanServiceApplied =
    params.isPlanServiceApplied !== undefined
      ? Boolean(params.isPlanServiceApplied)
      : planPreDiscount > 0;

  const rawPlanMonths = Number(params.planTotalMonths) || 0;
  const planTotalMonths = isPlanServiceApplied
    ? rawPlanMonths === 12
      ? 12
      : rawPlanMonths === 36
      ? 36
      : rawPlanMonths === 24
      ? 24
      : planPreDiscount > 0
      ? 24
      : 0
    : 0;

  const rawSpend = Number(params.planSpendManwon) || 0;
  const planSpendManwon = isPlanServiceApplied
    ? rawSpend >= 200
      ? 200
      : rawSpend >= 120
      ? 120
      : rawSpend > 0
      ? 70
      : planTotalMonths > 0 && Math.round(planPreDiscount / planTotalMonths) >= 30000
      ? 200
      : planTotalMonths > 0 && Math.round(planPreDiscount / planTotalMonths) >= 25000
      ? 120
      : 70
    : 0;

  const scheduledMonthlyNonUsageCharge =
    isPlanServiceApplied && planPreDiscount > 0 && planTotalMonths > 0
      ? Math.max(
          0,
          Math.round(
            Number(params.planMonthlyCharge) > 0
              ? Number(params.planMonthlyCharge)
              : planPreDiscount / planTotalMonths
          )
        )
      : 0;

  const applyNoCardMonthlyCharge =
    isPlanServiceApplied &&
    planPreDiscount > 0 &&
    cardUsageMode === 'no_card' &&
    !hasPreedApplied &&
    scheduledMonthlyNonUsageCharge > 0;

  const activeMonthlyNonUsageCharge = applyNoCardMonthlyCharge
    ? scheduledMonthlyNonUsageCharge
    : 0;

  const hasRemainingPlanPeriodInfo =
    isPlanServiceApplied &&
    planPreDiscount > 0 &&
    !hasPreedApplied &&
    scheduledMonthlyNonUsageCharge > 0 &&
    planTotalMonths > installmentMonths;

  const remainingPlanStartMonth = hasRemainingPlanPeriodInfo
    ? installmentMonths + 1
    : 0;
  const remainingPlanEndMonth = hasRemainingPlanPeriodInfo ? planTotalMonths : 0;
  const remainingPlanMonths = hasRemainingPlanPeriodInfo
    ? Math.max(0, planTotalMonths - installmentMonths)
    : 0;
  const remainingPlanMonthlyChargeIfNoCard = hasRemainingPlanPeriodInfo
    ? scheduledMonthlyNonUsageCharge
    : 0;
  const remainingPlanTotalChargeIfNoCard = hasRemainingPlanPeriodInfo
    ? scheduledMonthlyNonUsageCharge * remainingPlanMonths
    : 0;
  const activeRemainingPlanTotalCharge =
    applyNoCardMonthlyCharge && hasRemainingPlanPeriodInfo
      ? remainingPlanTotalChargeIfNoCard
      : 0;

  if (!isInstallment) {
    const firstPlanDisc = Math.min(principalAfter5p, planPreDiscount);
    const instBill = Math.max(0, principalAfter5p - firstPlanDisc);
    const actualBill = instBill + activeMonthlyNonUsageCharge;
    const carryOver = Math.max(0, planPreDiscount - firstPlanDisc);
    const isInstZero = principalAfter5p > 0 && instBill === 0;
    const row: LottePlanInstallmentScheduleRow = {
      monthIndex: 1,
      label: '일시불(익월 1회차)',
      baseInstallment: principalAfter5p,
      planBillingDiscount: firstPlanDisc,
      installmentBillAfterPlanDiscount: instBill,
      noCardMonthlyCharge: activeMonthlyNonUsageCharge,
      actualBilledAmount: actualBill,
      isFirstMonthInstallmentZero: isInstZero,
      isFirstMonthZeroBilled: principalAfter5p > 0 && actualBill === 0,
    };
    return {
      installmentMonths: 1,
      isInstallment: false,
      installmentLabel,
      cardPayAmount,
      applied5pDiscount,
      principalAfter5p,
      planPreDiscount,
      appliedPlanDiscountOnInstallments: firstPlanDisc,
      carryOverPlanCredit: carryOver,
      firstMonthBaseInstallment: principalAfter5p,
      subsequentBaseInstallment: 0,
      firstMonthPlanDiscount: firstPlanDisc,
      remainingPlanDiscountAfterFirst: 0,
      subsequentMonthlyPlanDiscount: 0,
      firstMonthInstallmentOnlyBill: instBill,
      subsequentInstallmentOnlyBill: 0,
      firstMonthActualBill: actualBill,
      subsequentActualBill: 0,
      hasUniformSubsequentBills: true,
      installmentOnlyTotalBilled: instBill,
      totalActualBilled: actualBill,
      isPlanServiceApplied,
      cardUsageMode,
      hasPreedApplied,
      planTotalMonths,
      planSpendManwon,
      scheduledMonthlyNonUsageCharge,
      applyNoCardMonthlyCharge,
      activeMonthlyNonUsageCharge,
      totalInstallmentPeriodNoCardCharge: activeMonthlyNonUsageCharge,
      hasRemainingPlanPeriodInfo,
      remainingPlanStartMonth,
      remainingPlanEndMonth,
      remainingPlanMonths,
      remainingPlanMonthlyChargeIfNoCard,
      remainingPlanTotalChargeIfNoCard,
      activeRemainingPlanTotalCharge,
      fullPlanTermActualBilled: actualBill + activeRemainingPlanTotalCharge,
      rows: [row],
    };
  }

  const remainingMonths = installmentMonths - 1;
  // 할부 분할: 원금이 할부개월로 딱 떨어지면 균등 분할, 안 떨어지면 2~M회차 백원 단위 절사 후 1회차 합산
  const exactDivisible = principalAfter5p % installmentMonths === 0;
  const subsequentBaseInstallment = exactDivisible
    ? principalAfter5p / installmentMonths
    : Math.floor(principalAfter5p / installmentMonths / 100) * 100;
  const firstMonthBaseInstallment = Math.max(
    0,
    principalAfter5p - subsequentBaseInstallment * remainingMonths
  );

  // 1회차(첫 달): 플랜 약정 할인 우선 적용 (첫 달 할부금이 플랜 할인금보다 적으면 할부분 0원 처리)
  const firstMonthPlanDiscount = Math.min(
    firstMonthBaseInstallment,
    planPreDiscount
  );
  const firstMonthInstallmentOnlyBill = Math.max(
    0,
    firstMonthBaseInstallment - firstMonthPlanDiscount
  );
  const firstMonthActualBill =
    firstMonthInstallmentOnlyBill + activeMonthlyNonUsageCharge;
  const remainingPlanDiscountAfterFirst = Math.max(
    0,
    planPreDiscount - firstMonthPlanDiscount
  );

  const maxSubsequentCapacity = subsequentBaseInstallment * remainingMonths;
  const applicableSubsequentDiscount = Math.min(
    maxSubsequentCapacity,
    remainingPlanDiscountAfterFirst
  );
  const carryOverPlanCredit = Math.max(
    0,
    remainingPlanDiscountAfterFirst - applicableSubsequentDiscount
  );

  const baseSubPlanDisc =
    remainingMonths > 0
      ? Math.floor(applicableSubsequentDiscount / remainingMonths)
      : 0;
  const subDiscRemainder =
    applicableSubsequentDiscount - baseSubPlanDisc * remainingMonths;

  const isFirstInstZero =
    firstMonthBaseInstallment > 0 && firstMonthInstallmentOnlyBill === 0;

  const rows: LottePlanInstallmentScheduleRow[] = [
    {
      monthIndex: 1,
      label: '1회차 (첫달)',
      baseInstallment: firstMonthBaseInstallment,
      planBillingDiscount: firstMonthPlanDiscount,
      installmentBillAfterPlanDiscount: firstMonthInstallmentOnlyBill,
      noCardMonthlyCharge: activeMonthlyNonUsageCharge,
      actualBilledAmount: firstMonthActualBill,
      isFirstMonthInstallmentZero: isFirstInstZero,
      isFirstMonthZeroBilled:
        firstMonthBaseInstallment > 0 && firstMonthActualBill === 0,
    },
  ];

  // 나머지 플랜 할인 금액을 나머지 개월 수(2~M회차)로 균등 배분
  for (let i = 0; i < remainingMonths; i++) {
    const monthIndex = i + 2;
    const extraOneWon = i < subDiscRemainder ? 1 : 0;
    const rawDisc = baseSubPlanDisc + extraOneWon;
    const appliedDisc = Math.min(subsequentBaseInstallment, rawDisc);
    const instBill = Math.max(0, subsequentBaseInstallment - appliedDisc);
    const actualBill = instBill + activeMonthlyNonUsageCharge;
    rows.push({
      monthIndex,
      label: `${monthIndex}회차`,
      baseInstallment: subsequentBaseInstallment,
      planBillingDiscount: appliedDisc,
      installmentBillAfterPlanDiscount: instBill,
      noCardMonthlyCharge: activeMonthlyNonUsageCharge,
      actualBilledAmount: actualBill,
      isFirstMonthInstallmentZero: false,
      isFirstMonthZeroBilled: false,
    });
  }

  const subsequentRows = rows.slice(1);
  const subsequentInstallmentOnlyBill =
    subsequentRows.length > 0
      ? subsequentRows[subsequentRows.length - 1].installmentBillAfterPlanDiscount
      : 0;
  const subsequentActualBill =
    subsequentRows.length > 0
      ? subsequentRows[subsequentRows.length - 1].actualBilledAmount
      : 0;
  const subsequentMonthlyPlanDiscount =
    subsequentRows.length > 0
      ? subsequentRows[subsequentRows.length - 1].planBillingDiscount
      : 0;
  const hasUniformSubsequentBills = subsequentRows.every(
    (r) => r.actualBilledAmount === subsequentActualBill
  );

  const installmentOnlyTotalBilled = rows.reduce(
    (acc, r) => acc + r.installmentBillAfterPlanDiscount,
    0
  );
  const totalActualBilled = rows.reduce((acc, r) => acc + r.actualBilledAmount, 0);
  const totalInstallmentPeriodNoCardCharge =
    activeMonthlyNonUsageCharge * installmentMonths;
  const appliedPlanDiscountOnInstallments =
    firstMonthPlanDiscount + applicableSubsequentDiscount;

  return {
    installmentMonths,
    isInstallment: true,
    installmentLabel,
    cardPayAmount,
    applied5pDiscount,
    principalAfter5p,
    planPreDiscount,
    appliedPlanDiscountOnInstallments,
    carryOverPlanCredit,
    firstMonthBaseInstallment,
    subsequentBaseInstallment,
    firstMonthPlanDiscount,
    remainingPlanDiscountAfterFirst,
    subsequentMonthlyPlanDiscount,
    firstMonthInstallmentOnlyBill,
    subsequentInstallmentOnlyBill,
    firstMonthActualBill,
    subsequentActualBill,
    hasUniformSubsequentBills,
    installmentOnlyTotalBilled,
    totalActualBilled,
    isPlanServiceApplied,
    cardUsageMode,
    hasPreedApplied,
    planTotalMonths,
    planSpendManwon,
    scheduledMonthlyNonUsageCharge,
    applyNoCardMonthlyCharge,
    activeMonthlyNonUsageCharge,
    totalInstallmentPeriodNoCardCharge,
    hasRemainingPlanPeriodInfo,
    remainingPlanStartMonth,
    remainingPlanEndMonth,
    remainingPlanMonths,
    remainingPlanMonthlyChargeIfNoCard,
    remainingPlanTotalChargeIfNoCard,
    activeRemainingPlanTotalCharge,
    fullPlanTermActualBilled: totalActualBilled + activeRemainingPlanTotalCharge,
    rows,
  };
}

export interface LottePlanQuoteBuildInput {
  items: {
    id?: string;
    category: string;
    modelName: string;
    quantity: number;
    unitPrice: number;
    imageUrl?: string;
    keySpecs?: string[];
    onlineLowestPrice?: number;
    visualKind?: ProductVisualKind;
  }[];
  instantDiscount: number;
  lpointUsed: number;
  extraCashback: number;
  baseCashback40k: number;
  planExtraCashback20k: number;
  billingDiscount5p: number;
  lolaMoney3p: number;
  planPreDiscount: number;
  isPlanServiceApplied: boolean;
  selectedSpend: number;
  selectedMonths: number;
  installmentMonths?: LottePlanInstallmentMonths;
  cardUsageMode?: LottePlanCardUsageMode;
  woongjinCounts?: Partial<HiPlusCounts> | null;
  hideWoongjinFreed?: boolean;
  showOnlinePriceComparison?: boolean;
}

export interface LottePlanQuoteMeta {
  isLottePlan: boolean;
  isPlanApplied: boolean;
  spendManwon: number;
  months: number;
  installmentMonths: LottePlanInstallmentMonths;
  cardUsageMode: LottePlanCardUsageMode;
  woongjinCounts: HiPlusCounts;
  woongjinTotalAccounts: number;
}

export function calculateWoongjinPlanFreedSummary(
  counts?: Partial<HiPlusCounts> | null,
  hidden = false
) {
  if (hidden) {
    return {
      totalAccounts: 0,
      monthlyHiPlusSupport: 0,
      totalHiPlusSupport: 0,
      totalMonthlyDeposit: 0,
      totalMaturityRefund: 0,
      comboLabel: '',
      shortComboLabel: '',
      comboParts: [] as string[],
      activePlans: [] as {
        plan: HiPlusPlanSpec;
        count: number;
        monthlySupport: number;
        totalSupport: number;
      }[],
    };
  }
  const safe: HiPlusCounts = {
    hi72: Math.max(0, Math.floor(Number(counts?.hi72) || 0)),
    hi90: Math.max(0, Math.floor(Number(counts?.hi90) || 0)),
    hi108: Math.max(0, Math.floor(Number(counts?.hi108) || 0)),
  };
  const totalAccounts = safe.hi72 + safe.hi90 + safe.hi108;
  let monthlyHiPlusSupport = 0;
  let totalHiPlusSupport = 0;
  let totalMonthlyDeposit = 0;
  let totalMaturityRefund = 0;
  const comboParts: string[] = [];
  const shortParts: string[] = [];
  const activePlans: {
    plan: HiPlusPlanSpec;
    count: number;
    monthlySupport: number;
    totalSupport: number;
  }[] = [];

  WOONGJIN_PLAN_FREED_PLANS.forEach((plan) => {
    const count = safe[plan.id] || 0;
    if (count > 0) {
      monthlyHiPlusSupport += count * plan.monthlySupport36;
      totalHiPlusSupport += count * plan.totalSupport;
      totalMonthlyDeposit += count * plan.monthlyDeposit1to90;
      totalMaturityRefund += count * plan.maturityRefund;
      comboParts.push(`${plan.name} × ${count}구좌`);
      shortParts.push(`${plan.name} × ${count}구좌`);
      activePlans.push({
        plan,
        count,
        monthlySupport: plan.monthlySupport36,
        totalSupport: plan.totalSupport * count,
      });
    }
  });

  return {
    totalAccounts,
    monthlyHiPlusSupport,
    totalHiPlusSupport,
    totalMonthlyDeposit,
    totalMaturityRefund,
    comboLabel: comboParts.join(' + '),
    shortComboLabel: shortParts.join(' + '),
    comboParts,
    activePlans,
  };
}

export function getRecommendedWoongjinCountsForSpend(
  spendManwon: number
): HiPlusCounts {
  if (spendManwon >= 200) return { hi72: 0, hi90: 0, hi108: 1 };
  if (spendManwon >= 120) return { hi72: 0, hi90: 1, hi108: 0 };
  return { hi72: 1, hi90: 0, hi108: 0 };
}

export function calculateLottePlanBillingBreakdown(params: {
  cardPayAmount: number;
  isPlanServiceApplied: boolean;
  selectedSpend: number;
  selectedMonths: number;
  cardUsageMode?: LottePlanCardUsageMode;
  woongjinCounts?: Partial<HiPlusCounts> | null;
}) {
  const cardUsageMode: LottePlanCardUsageMode =
    params.cardUsageMode === 'no_card' ? 'no_card' : 'use_card';
  const woongjinSummary = calculateWoongjinPlanFreedSummary(
    params.woongjinCounts,
    false
  );
  const effectiveMonths: 12 | 24 | 36 =
    woongjinSummary.totalAccounts > 0
      ? 36
      : params.selectedMonths === 12
      ? 12
      : params.selectedMonths === 36
      ? 36
      : 24;
  const effectiveSpend: 70 | 120 | 200 =
    params.selectedSpend >= 200 ? 200 : params.selectedSpend >= 120 ? 120 : 70;

  const matchedTier =
    LOTTE_PLAN_TIER_MATRIX.find(
      (t) => t.spend === effectiveSpend && t.months === effectiveMonths
    ) || LOTTE_PLAN_TIER_MATRIX[5];

  const hasPay = Math.max(0, Number(params.cardPayAmount) || 0) > 0;
  const rawPlanPreDiscount =
    params.isPlanServiceApplied && hasPay ? matchedTier.discount : 0;
  const scheduledPlanPreDiscount = params.isPlanServiceApplied
    ? matchedTier.discount
    : 0;
  const scheduledPlanMonthlyCharge =
    params.isPlanServiceApplied && effectiveMonths > 0
      ? Math.round(matchedTier.discount / effectiveMonths)
      : 0;
  const planMonthlyChargeIfNoCard =
    params.isPlanServiceApplied && hasPay && effectiveMonths > 0
      ? Math.round(rawPlanPreDiscount / effectiveMonths)
      : 0;

  const planNoCardClawbackTotal =
    cardUsageMode === 'no_card' ? rawPlanPreDiscount : 0;
  const netPlanPreDiscount = Math.max(
    0,
    rawPlanPreDiscount - planNoCardClawbackTotal
  );

  const scheduledWoongjinMonthly = woongjinSummary.monthlyHiPlusSupport;
  const scheduledWoongjinTotal = woongjinSummary.totalHiPlusSupport;
  const woongjinMonthlyDiscount = hasPay ? scheduledWoongjinMonthly : 0;
  const woongjinTotalDiscount = hasPay ? scheduledWoongjinTotal : 0;

  const offsetMonthlyInNoCard =
    cardUsageMode === 'no_card'
      ? Math.min(scheduledWoongjinMonthly, scheduledPlanMonthlyCharge)
      : 0;
  const extraMonthlyNeedBillInNoCard =
    cardUsageMode === 'no_card'
      ? Math.max(0, scheduledWoongjinMonthly - scheduledPlanMonthlyCharge)
      : 0;
  const unoffsetMonthlyChargeInNoCard =
    cardUsageMode === 'no_card'
      ? Math.max(0, scheduledPlanMonthlyCharge - scheduledWoongjinMonthly)
      : 0;

  const combinedPlanAndWoongjinBenefit =
    netPlanPreDiscount + woongjinTotalDiscount;

  return {
    cardUsageMode,
    effectiveSpend,
    effectiveMonths,
    matchedTier,
    rawPlanPreDiscount,
    scheduledPlanPreDiscount,
    scheduledPlanMonthlyCharge,
    planMonthlyChargeIfNoCard,
    planNoCardClawbackTotal,
    netPlanPreDiscount,
    woongjinSummary,
    scheduledWoongjinMonthly,
    scheduledWoongjinTotal,
    woongjinMonthlyDiscount,
    woongjinTotalDiscount,
    offsetMonthlyInNoCard,
    extraMonthlyNeedBillInNoCard,
    unoffsetMonthlyChargeInNoCard,
    combinedPlanAndWoongjinBenefit,
  };
}

export function buildLottePlanExtraBenefits(params: {
  cardPayAmount: number;
  isPlanServiceApplied: boolean;
  selectedSpend: number;
  selectedMonths: number;
  billingDiscount5p: number;
  lolaMoney3p: number;
  installmentMonths?: LottePlanInstallmentMonths;
  cardUsageMode?: LottePlanCardUsageMode;
  woongjinCounts?: Partial<HiPlusCounts> | null;
}): GeneralExtraBenefitItem[] {
  const bd = calculateLottePlanBillingBreakdown({
    cardPayAmount: params.cardPayAmount,
    isPlanServiceApplied: params.isPlanServiceApplied,
    selectedSpend: params.selectedSpend,
    selectedMonths: params.selectedMonths,
    cardUsageMode: params.cardUsageMode,
    woongjinCounts: params.woongjinCounts,
  });

  const installmentMonths = normalizeLottePlanInstallmentMonths(
    params.installmentMonths
  );
  const instTag =
    installmentMonths >= 2 ? ` · ${installmentMonths}개월 할부` : ' · 일시불';

  const extraBenefits: GeneralExtraBenefitItem[] = [];
  const usageTag = bd.cardUsageMode === 'no_card' ? '카드 미사용' : '카드 사용';
  const planDescSuffix = `(월 ${bd.effectiveSpend}만원 × ${bd.effectiveMonths}개월 약정 · ${usageTag}${instTag})`;

  if (params.isPlanServiceApplied) {
    if (bd.cardUsageMode === 'use_card' && bd.netPlanPreDiscount > 0) {
      extraBenefits.push({
        id: 'lp-plan',
        type: 'etc',
        description: `롯데 플랜 선할인 ${planDescSuffix}`,
        amount: Math.max(0, Math.round(bd.netPlanPreDiscount)),
      });
    } else {
      extraBenefits.push({
        id: 'lp-meta',
        type: 'etc',
        description: `롯데 플랜 약정 ${planDescSuffix}`,
        amount: 0,
      });
    }
  } else {
    extraBenefits.push({
      id: 'lp-meta',
      type: 'etc',
      description: `롯데 플랜 제휴카드 (플랜 미신청 · ${usageTag}${instTag})`,
      amount: 0,
    });
  }

  if (bd.woongjinSummary.totalAccounts > 0) {
    const wjCount = bd.woongjinSummary.totalAccounts;
    const wjMonthlyStr = bd.scheduledWoongjinMonthly.toLocaleString();
    const wjLabel =
      bd.cardUsageMode === 'no_card'
        ? params.isPlanServiceApplied
          ? `롯데 플랜 선할인 · Hi웅진플랜 청구할인 상쇄 (카드 미사용 · 월 ${wjMonthlyStr}원 × 36개월 · ${wjCount}구좌)`
          : `롯데 플랜 Hi웅진플랜 청구할인 (카드 미사용 · 월 ${wjMonthlyStr}원 × 36개월 · ${wjCount}구좌)`
        : `롯데 플랜 Hi웅진플랜 추가 청구할인 (카드 사용 · 월 ${wjMonthlyStr}원 × 36개월 · ${wjCount}구좌)`;

    extraBenefits.push({
      id: 'lp-wj',
      type: 'etc',
      description: wjLabel,
      amount: Math.max(0, Math.round(bd.woongjinTotalDiscount)),
    });
  }

  if (params.billingDiscount5p > 0) {
    extraBenefits.push({
      id: 'lp-b5p',
      type: 'etc',
      description: '롯데 플랜 5% 청구할인 (최대 5만원)',
      amount: Math.max(0, Math.round(params.billingDiscount5p)),
    });
  }

  if (params.lolaMoney3p > 0) {
    extraBenefits.push({
      id: 'lp-lola',
      type: 'etc',
      description: '롯데 플랜 3% 롤라머니 적립 (로카앱 현금교환)',
      amount: Math.max(0, Math.round(params.lolaMoney3p)),
    });
  }

  return extraBenefits;
}

export function getLottePlanQuoteMeta(
  state?: Partial<ProposalState> | null
): LottePlanQuoteMeta {
  const emptyCounts: HiPlusCounts = { hi72: 0, hi90: 0, hi108: 0 };
  if (!state || state.quoteMode !== 'general') {
    return {
      isLottePlan: false,
      isPlanApplied: false,
      spendManwon: 0,
      months: 0,
      installmentMonths: 1,
      cardUsageMode: 'use_card',
      woongjinCounts: emptyCounts,
      woongjinTotalAccounts: 0,
    };
  }
  const descs = (state.extraBenefits || []).map((b) =>
    (b?.description || '').trim()
  );
  const isLottePlan = descs.some((d) => /^롯데\s*플랜/.test(d));
  if (!isLottePlan) {
    return {
      isLottePlan: false,
      isPlanApplied: false,
      spendManwon: 0,
      months: 0,
      installmentMonths: 1,
      cardUsageMode: 'use_card',
      woongjinCounts: emptyCounts,
      woongjinTotalAccounts: 0,
    };
  }

  const woongjinCounts: HiPlusCounts = state.hideSubPreed
    ? emptyCounts
    : {
        hi72: Math.max(0, Math.floor(Number(state.hiPlusCounts?.hi72) || 0)),
        hi90: Math.max(0, Math.floor(Number(state.hiPlusCounts?.hi90) || 0)),
        hi108: Math.max(0, Math.floor(Number(state.hiPlusCounts?.hi108) || 0)),
      };
  const woongjinTotalAccounts =
    woongjinCounts.hi72 + woongjinCounts.hi90 + woongjinCounts.hi108;

  const isNoCard = descs.some((d) => /카드\s*미사용/.test(d));
  const cardUsageMode: LottePlanCardUsageMode = isNoCard
    ? 'no_card'
    : 'use_card';

  let installmentMonths: LottePlanInstallmentMonths = 1;
  for (const d of descs) {
    const im = d.match(/([2-5])\s*개월\s*할부/);
    if (im) {
      installmentMonths = normalizeLottePlanInstallmentMonths(Number(im[1]));
      break;
    }
  }

  for (const d of descs) {
    const m = d.match(/월\s*(\d+)\s*만원\s*[×x*]\s*(\d+)\s*개월/);
    if (m) {
      return {
        isLottePlan: true,
        isPlanApplied: true,
        spendManwon: Number(m[1]) || 0,
        months: Number(m[2]) || 0,
        installmentMonths,
        cardUsageMode,
        woongjinCounts,
        woongjinTotalAccounts,
      };
    }
  }
  return {
    isLottePlan: true,
    isPlanApplied: false,
    spendManwon: 0,
    months: woongjinTotalAccounts > 0 ? 36 : 0,
    installmentMonths,
    cardUsageMode,
    woongjinCounts,
    woongjinTotalAccounts,
  };
}

export interface LottePlanStoryLineItem {
  key: string;
  label: string;
  subLabel?: string;
  amount: number;
  badge: string;
}

export interface LottePlanStorySummary {
  meta: LottePlanQuoteMeta;
  baseSum: number;
  instantRows: LottePlanStoryLineItem[];
  totalInstantDeduct: number;
  cardPayAmount: number;
  billingDiscount5p: number;
  billingBreakdown: ReturnType<typeof calculateLottePlanBillingBreakdown>;
  installmentSchedule: LottePlanInstallmentScheduleBreakdown;
  billingRows: LottePlanStoryLineItem[];
  totalNetBillingDiscount: number; // 5% 청구할인 + 플랜 약정/상조결합 순 청구할인 합계
  purchaseInstallmentBillTotal: number; // 당일 결제분(1~M회차)에서 5%·플랜선할인 차감 후 실제 청구 합계
  netCardBillTotal: number; // 전체 약정 청구·상조할인 반영 순 카드 청구 총액
  refundAndPointsRows: LottePlanStoryLineItem[];
  totalRefundAndPoints: number;
  totalAllBenefits: number;
  finalNetPrice: number;
}

/**
 * 롯데 플랜 3단계 스토리 산출 엔진:
 * ① 당일 매장 결제가(일시불 / 2~5개월 할부)
 * ② (-) 청구할인 · 플랜 약정할인 차감 → 실제 카드 청구 금액 (할부 시 첫달 및 월별 청구금 포함)
 * ③ (-) 사후 캐시백 · 롤라머니 · 포인트 적립 차감 → 최종 혜택가
 */
export function buildLottePlanStorySummary(
  state: Partial<ProposalState> & Partial<GeneralPlanData>
): LottePlanStorySummary {
  const meta = getLottePlanQuoteMeta({
    ...(state as any),
    quoteMode: state.quoteMode || 'general',
  });

  const items = state.generalItems || [];
  const baseSum = items.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Number(it.unitPrice) || 0) *
        Math.max(1, Number(it.quantity) || 1),
    0
  );

  const baseInstant = Math.max(0, Math.round(Number(state.instantDiscount) || 0));
  const pointUsed = Math.max(0, Math.round(Number(state.pointUsed) || 0));
  const earnedPoints = Math.max(0, Math.round(Number(state.earnedPoints) || 0));
  const remainingPoints = Math.max(0, earnedPoints - pointUsed);

  const extraBenefits = state.extraBenefits || [];
  const customDiscountItems = extraBenefits.filter((b) => b.type === 'discount');
  const customDiscountSum = customDiscountItems.reduce(
    (acc, b) => acc + Math.max(0, Math.round(Number(b.amount) || 0)),
    0
  );

  const instantRows: LottePlanStoryLineItem[] = [];
  if (baseInstant > 0) {
    instantRows.push({
      key: 'inst-base',
      label: '현장 기본 즉시할인',
      amount: baseInstant,
      badge: '즉시할인',
    });
  }
  customDiscountItems.forEach((b, idx) => {
    const amt = Math.max(0, Math.round(Number(b.amount) || 0));
    if (amt > 0) {
      instantRows.push({
        key: b.id || `inst-cust-${idx}`,
        label: (b.description || '').trim() || '추가 즉시할인',
        amount: amt,
        badge: '즉시할인',
      });
    }
  });
  if (pointUsed > 0) {
    instantRows.push({
      key: 'inst-pt',
      label: 'L.POINT 즉시사용',
      amount: pointUsed,
      badge: '포인트',
    });
  }

  const totalInstantDeduct = baseInstant + customDiscountSum + pointUsed;
  const cardPayAmount = Math.max(0, baseSum - totalInstantDeduct);

  const b5pItem = extraBenefits.find((b) =>
    /5%\s*청구할인/.test(b.description || '')
  );
  const lolaItem = extraBenefits.find((b) =>
    /롤라머니/.test(b.description || '')
  );
  const billingDiscount5p = b5pItem
    ? Math.max(0, Math.round(Number(b5pItem.amount) || 0))
    : 0;
  const lolaMoney3p = lolaItem
    ? Math.max(0, Math.round(Number(lolaItem.amount) || 0))
    : 0;

  const bd = calculateLottePlanBillingBreakdown({
    cardPayAmount,
    isPlanServiceApplied: meta.isPlanApplied,
    selectedSpend: meta.spendManwon || 120,
    selectedMonths: meta.months || 24,
    cardUsageMode: meta.cardUsageMode,
    woongjinCounts: meta.woongjinCounts,
  });

  const installmentSchedule = calculateLottePlanInstallmentSchedule({
    cardPayAmount,
    installmentMonths: meta.installmentMonths,
    billingDiscount5p,
    planPreDiscount: bd.rawPlanPreDiscount,
    isPlanServiceApplied: meta.isPlanApplied,
    planTotalMonths: bd.effectiveMonths,
    planSpendManwon: bd.effectiveSpend,
    planMonthlyCharge: bd.scheduledPlanMonthlyCharge,
    cardUsageMode: meta.cardUsageMode,
    woongjinTotalAccounts: bd.woongjinSummary.totalAccounts,
  });

  const billingRows: LottePlanStoryLineItem[] = [];
  if (billingDiscount5p > 0) {
    billingRows.push({
      key: 'bill-5p',
      label: '롯데 플랜 5% 청구할인 (최대 5만원 · 1차 우선 차감)',
      subLabel:
        installmentSchedule.isInstallment
          ? `결제원금 ${cardPayAmount.toLocaleString()}원에서 먼저 차감 후 ${installmentSchedule.principalAfter5p.toLocaleString()}원을 ${installmentSchedule.installmentMonths}개월로 분할`
          : undefined,
      amount: billingDiscount5p,
      badge: '1차 청구할인',
    });
  }

  if (meta.isPlanApplied && bd.rawPlanPreDiscount > 0) {
    if (meta.cardUsageMode === 'use_card') {
      billingRows.push({
        key: 'bill-plan',
        label: `롯데 플랜 약정 할인 (월 ${bd.effectiveSpend}만원 × ${bd.effectiveMonths}개월 사용조건)`,
        subLabel: installmentSchedule.isInstallment
          ? installmentSchedule.firstMonthActualBill === 0
            ? `1회차 -${installmentSchedule.firstMonthPlanDiscount.toLocaleString()}원(첫달 0원 청구) + 잔여 ${installmentSchedule.remainingPlanDiscountAfterFirst.toLocaleString()}원을 2~${installmentSchedule.installmentMonths}회차 매월 청구할인`
            : `1회차 할부금에서 -${installmentSchedule.firstMonthPlanDiscount.toLocaleString()}원 전액 청구할인`
          : '익월 카드 청구 대금에서 일괄 차감 (약정 실적 충족 시 월 청구 면제)',
        amount: bd.netPlanPreDiscount,
        badge: '플랜 약정할인',
      });
    } else if (bd.woongjinSummary.totalAccounts > 0) {
      billingRows.push({
        key: 'bill-wj-offset',
        label: `플랜 선할인 · Hi웅진플랜 청구할인 상쇄 (${bd.woongjinSummary.shortComboLabel})`,
        subLabel: `할부원금 선할인(-${bd.rawPlanPreDiscount.toLocaleString()}원) 후 카드 미사용 월 청구금(+월 ${bd.planMonthlyChargeIfNoCard.toLocaleString()}원)을 Hi웅진플랜(월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36M)으로 상쇄`,
        amount: bd.woongjinTotalDiscount,
        badge: '상쇄 청구할인',
      });
    } else {
      billingRows.push({
        key: 'bill-plan-nocard',
        label: `롯데 플랜 선할인 · 미사용 월 청구 상계 (${bd.effectiveMonths}개월 약정 · 카드 미사용)`,
        subLabel: `선할인(-${bd.rawPlanPreDiscount.toLocaleString()}원) 적용 후 Hi웅진플랜 미가입·카드 미사용에 따라 매월 +${bd.planMonthlyChargeIfNoCard.toLocaleString()}원씩 ${bd.effectiveMonths}개월간 청구`,
        amount: 0,
        badge: '미사용 월청구',
      });
    }
  } else if (bd.woongjinSummary.totalAccounts > 0 && bd.woongjinTotalDiscount > 0) {
    billingRows.push({
      key: 'bill-wj-only',
      label: `Hi웅진플랜 36개월 청구할인 (${bd.woongjinSummary.shortComboLabel})`,
      subLabel: `매월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36개월 카드 명세서 청구할인`,
      amount: bd.woongjinTotalDiscount,
      badge: '36M 청구할인',
    });
  }

  if (
    meta.isPlanApplied &&
    meta.cardUsageMode === 'use_card' &&
    bd.woongjinSummary.totalAccounts > 0 &&
    bd.woongjinTotalDiscount > 0
  ) {
    billingRows.push({
      key: 'bill-wj-extra',
      label: `Hi웅진플랜 36개월 추가 청구할인 (${bd.woongjinSummary.shortComboLabel})`,
      subLabel: `매월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36개월 추가 카드 청구할인`,
      amount: bd.woongjinTotalDiscount,
      badge: '36M 추가할인',
    });
  }

  const totalNetBillingDiscount =
    billingDiscount5p + bd.combinedPlanAndWoongjinBenefit;
  const purchaseInstallmentBillTotal = installmentSchedule.totalActualBilled;
  const netCardBillTotal = cardPayAmount - totalNetBillingDiscount;

  // 3단계: 사후 캐시백 · 롤라머니 · 포인트 적립
  const refundAndPointsRows: LottePlanStoryLineItem[] = [];
  const tierCashback = Math.max(
    0,
    Math.round(Number(state.manualTierCashback) || 0)
  );
  const extraCashback = Math.max(
    0,
    Math.round(Number(state.extraCashback) || 0)
  );

  if (tierCashback > 0) {
    refundAndPointsRows.push({
      key: 'ref-tier-cb',
      label:
        meta.isPlanApplied && tierCashback >= 60000
          ? '롯데플랜 기본(4만) + 신청(+2만) 캐시백'
          : meta.isPlanApplied && tierCashback === 20000
          ? '롯데플랜 서비스 신청 캐시백'
          : '롯데플랜 기본 캐시백 (20만원↑ 결제)',
      subLabel: '결제일 익월 말일 계좌 입금',
      amount: tierCashback,
      badge: '캐시백',
    });
  }
  if (extraCashback > 0) {
    refundAndPointsRows.push({
      key: 'ref-extra-cb',
      label: '배송익월 추가 캐시백',
      amount: extraCashback,
      badge: '캐시백',
    });
  }
  if (lolaMoney3p > 0) {
    refundAndPointsRows.push({
      key: 'ref-lola',
      label: '3% 롤라머니 적립 (최대 3만점)',
      subLabel: '결제 1주일 내 적립 · 로카앱 현금 교환',
      amount: lolaMoney3p,
      badge: '롤라머니',
    });
  }

  // 롯데플랜 내부 자동 생성 행 제외한 사용자 추가 기타 혜택
  extraBenefits.forEach((b, idx) => {
    if (b.type !== 'etc') return;
    const id = String(b.id || '');
    const desc = String(b.description || '').trim();
    if (
      id === 'lp-plan' ||
      id === 'lp-meta' ||
      id === 'lp-wj' ||
      id === 'lp-b5p' ||
      id === 'lp-lola' ||
      /^롯데\s*플랜/.test(desc)
    ) {
      return;
    }
    const amt = Math.max(0, Math.round(Number(b.amount) || 0));
    if (amt > 0) {
      refundAndPointsRows.push({
        key: id || `ref-cust-${idx}`,
        label: desc || '추가 사은·캐시백 혜택',
        amount: amt,
        badge: '사후혜택',
      });
    }
  });

  if (remainingPoints > 0) {
    refundAndPointsRows.push({
      key: 'ref-lpoint',
      label: '잔여 L.POINT 적립',
      subLabel:
        pointUsed > 0
          ? `총 ${earnedPoints.toLocaleString()}P 중 즉시사용 제외 잔여분`
          : undefined,
      amount: remainingPoints,
      badge: '포인트',
    });
  }

  const totalRefundAndPoints = refundAndPointsRows.reduce(
    (acc, r) => acc + r.amount,
    0
  );
  const totalAllBenefits =
    totalInstantDeduct + totalNetBillingDiscount + totalRefundAndPoints;
  const finalNetPrice = netCardBillTotal - totalRefundAndPoints;

  return {
    meta,
    baseSum,
    instantRows,
    totalInstantDeduct,
    cardPayAmount,
    billingDiscount5p,
    billingBreakdown: bd,
    installmentSchedule,
    billingRows,
    totalNetBillingDiscount,
    purchaseInstallmentBillTotal,
    netCardBillTotal,
    refundAndPointsRows,
    totalRefundAndPoints,
    totalAllBenefits,
    finalNetPrice,
  };
}

export function applyLottePlanSimPatch(
  prev: ProposalState,
  patch: {
    cardUsageMode?: LottePlanCardUsageMode;
    woongjinCounts?: Partial<HiPlusCounts>;
    selectedSpend?: 70 | 120 | 200;
    selectedMonths?: 12 | 24 | 36;
    installmentMonths?: LottePlanInstallmentMonths;
    hideSubPreed?: boolean;
  },
  extractPlanFn: (s: ProposalState) => GeneralPlanData
): ProposalState {
  const meta = getLottePlanQuoteMeta(prev);
  if (!meta.isLottePlan) return prev;

  const nextCounts: HiPlusCounts = patch.woongjinCounts
    ? {
        hi72: Math.max(0, Math.floor(Number(patch.woongjinCounts.hi72) || 0)),
        hi90: Math.max(0, Math.floor(Number(patch.woongjinCounts.hi90) || 0)),
        hi108: Math.max(0, Math.floor(Number(patch.woongjinCounts.hi108) || 0)),
      }
    : meta.woongjinCounts;
  const nextTotalAcc = nextCounts.hi72 + nextCounts.hi90 + nextCounts.hi108;
  const nextUsageMode: LottePlanCardUsageMode =
    patch.cardUsageMode ?? meta.cardUsageMode;
  const nextSpend = patch.selectedSpend ?? (meta.spendManwon || 120);
  const nextMonths =
    nextTotalAcc > 0 ? 36 : patch.selectedMonths ?? (meta.months || 36);
  const nextInstallmentMonths: LottePlanInstallmentMonths =
    patch.installmentMonths !== undefined
      ? normalizeLottePlanInstallmentMonths(patch.installmentMonths)
      : meta.installmentMonths;

  const items = prev.generalItems || [];
  const totalPrice = items.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Number(it.unitPrice) || 0) *
        Math.max(1, Number(it.quantity) || 1),
    0
  );

  const prevExt = prev.extraBenefits || [];
  const customDiscountItems = prevExt.filter((b) => b.type === 'discount');
  const customDiscountSum = customDiscountItems.reduce(
    (acc, b) => acc + Math.max(0, Number(b.amount) || 0),
    0
  );
  const customEtcItems = prevExt.filter((b) => {
    if (b.type !== 'etc') return false;
    const id = String(b.id || '');
    const desc = String(b.description || '').trim();
    return (
      id !== 'lp-plan' &&
      id !== 'lp-meta' &&
      id !== 'lp-wj' &&
      id !== 'lp-b5p' &&
      id !== 'lp-lola' &&
      !/^롯데\s*플랜/.test(desc)
    );
  });

  const step1Deduction =
    Math.max(0, Number(prev.instantDiscount) || 0) +
    customDiscountSum +
    Math.max(0, Number(prev.pointUsed) || 0);
  const cardPayAmount = Math.max(0, totalPrice - step1Deduction);

  const b5pItem = prevExt.find((b) => /5%\s*청구할인/.test(b.description || ''));
  const lolaItem = prevExt.find((b) => /롤라머니/.test(b.description || ''));

  const coreLotteBenefits = buildLottePlanExtraBenefits({
    cardPayAmount,
    isPlanServiceApplied: meta.isPlanApplied,
    selectedSpend: nextSpend,
    selectedMonths: nextMonths,
    installmentMonths: nextInstallmentMonths,
    billingDiscount5p: b5pItem ? Math.max(0, Number(b5pItem.amount) || 0) : 0,
    lolaMoney3p: lolaItem ? Math.max(0, Number(lolaItem.amount) || 0) : 0,
    cardUsageMode: nextUsageMode,
    woongjinCounts: nextCounts,
  });

  const nextExtraBenefits: GeneralExtraBenefitItem[] = [
    ...customDiscountItems,
    ...coreLotteBenefits,
    ...customEtcItems,
  ];

  const activeIdx = Math.max(
    0,
    Math.floor(Number(prev.activeGeneralPlan || 1)) - 1
  );
  const updatedFields: Partial<GeneralPlanData> = {
    extraBenefits: nextExtraBenefits,
    subscriptionPeriod: 36,
    hiPlusCounts: nextCounts,
    hideSubPreed:
      patch.hideSubPreed !== undefined
        ? Boolean(patch.hideSubPreed)
        : nextTotalAcc > 0
        ? false
        : Boolean(prev.hideSubPreed),
  };

  const rawPlans = Array.isArray(prev.generalPlans)
    ? [...prev.generalPlans]
    : [extractPlanFn(prev)];
  if (rawPlans[activeIdx]) {
    rawPlans[activeIdx] = {
      ...rawPlans[activeIdx],
      ...updatedFields,
    };
  }

  return {
    ...prev,
    ...updatedFields,
    generalPlans: rawPlans,
    ...(activeIdx === 0 && rawPlans[0] ? { generalPlan1: rawPlans[0] } : {}),
    ...(activeIdx === 1 && rawPlans[1] ? { generalPlan2: rawPlans[1] } : {}),
  };
}
