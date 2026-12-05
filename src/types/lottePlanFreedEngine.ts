import type {
  GeneralExtraBenefitItem,
  GeneralPlanData,
  HiPlusCounts,
  HiPlusPlanSpec,
  ProposalState,
} from './proposal';

export type LottePlanCardUsageMode = 'use_card' | 'no_card';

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
    buttonLabel: '웅진플랜 72',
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
    buttonLabel: '웅진플랜 90',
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
    buttonLabel: '웅진플랜 108',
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

export interface LottePlanQuoteBuildInput {
  items: {
    id?: string;
    category: string;
    modelName: string;
    quantity: number;
    unitPrice: number;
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
  cardUsageMode?: LottePlanCardUsageMode;
  woongjinCounts?: Partial<HiPlusCounts> | null;
}

export interface LottePlanQuoteMeta {
  isLottePlan: boolean;
  isPlanApplied: boolean;
  spendManwon: number;
  months: number;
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
      comboParts.push(`웅진프리드라이프 ${plan.name} × ${count}구좌`);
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

  const extraBenefits: GeneralExtraBenefitItem[] = [];
  const usageTag = bd.cardUsageMode === 'no_card' ? '카드 미사용' : '카드 사용';
  const planDescSuffix = `(월 ${bd.effectiveSpend}만원 × ${bd.effectiveMonths}개월 약정 · ${usageTag})`;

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
      description: `롯데 플랜 제휴카드 (플랜 미신청 · ${usageTag})`,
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

  for (const d of descs) {
    const m = d.match(/월\s*(\d+)\s*만원\s*[×x*]\s*(\d+)\s*개월/);
    if (m) {
      return {
        isLottePlan: true,
        isPlanApplied: true,
        spendManwon: Number(m[1]) || 0,
        months: Number(m[2]) || 0,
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
    cardUsageMode,
    woongjinCounts,
    woongjinTotalAccounts,
  };
}

export function applyLottePlanSimPatch(
  prev: ProposalState,
  patch: {
    cardUsageMode?: LottePlanCardUsageMode;
    woongjinCounts?: Partial<HiPlusCounts>;
    selectedSpend?: 70 | 120 | 200;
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
  const nextMonths = nextTotalAcc > 0 ? 36 : meta.months || 36;

  const items = prev.generalItems || [];
  const totalPrice = items.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Number(it.unitPrice) || 0) *
        Math.max(1, Number(it.quantity) || 1),
    0
  );
  const step1Deduction =
    Math.max(0, Number(prev.instantDiscount) || 0) +
    Math.max(0, Number(prev.pointUsed) || 0);
  const cardPayAmount = Math.max(0, totalPrice - step1Deduction);

  const prevExt = prev.extraBenefits || [];
  const b5pItem = prevExt.find((b) => /5%\s*청구할인/.test(b.description || ''));
  const lolaItem = prevExt.find((b) => /롤라머니/.test(b.description || ''));

  const nextExtraBenefits = buildLottePlanExtraBenefits({
    cardPayAmount,
    isPlanServiceApplied: meta.isPlanApplied,
    selectedSpend: nextSpend,
    selectedMonths: nextMonths,
    billingDiscount5p: b5pItem ? Math.max(0, Number(b5pItem.amount) || 0) : 0,
    lolaMoney3p: lolaItem ? Math.max(0, Number(lolaItem.amount) || 0) : 0,
    cardUsageMode: nextUsageMode,
    woongjinCounts: nextCounts,
  });

  const activeIdx = Math.max(
    0,
    Math.floor(Number(prev.activeGeneralPlan || 1)) - 1
  );
  const updatedFields: Partial<GeneralPlanData> = {
    extraBenefits: nextExtraBenefits,
    subscriptionPeriod: 36,
    hiPlusCounts: nextCounts,
    hideSubPreed: nextTotalAcc === 0,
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
