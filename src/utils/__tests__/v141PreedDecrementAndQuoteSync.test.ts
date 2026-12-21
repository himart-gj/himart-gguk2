import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCustomerFieldPatchWithSlipSync,
  toggleSlipDeliveryStatusAndSyncCustomer,
  updateQuoteSlipAndSyncCustomer,
  markAllConfirmedSlipsDelivered,
  adjustCustomerFreedCountSmart,
  syncProposalStateWithFreedCounts,
} from '../../crm/services/gasApi';
import { saveCustomerQuote, setCachedCustomers } from '../../crm/services/gasApiPersistence';
import { resolveCustomerPerformanceProfile } from '../../crm/utils/settlementEngine';
import { extractQuotePayloadFromProposalState } from '../../crm/components/SaveToCrmModal';
import { reconcileRestoredProposalStateWithCustomerFreed } from '../useAppQuoteRestoreAndOcr';
import {
  createInitialState,
  extractGeneralPlanData,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  ProposalState,
} from '../../types/proposal';
import { CustomerFreedCounts, CustomerItem, QuoteRecord } from '../../crm/types/crm';

// In-memory localStorage polyfill for node:test environment
function ensureLocalStorageMock() {
  const g = globalThis as any;
  if (!g.localStorage) {
    const store = new Map<string, string>();
    g.localStorage = {
      getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    };
  } else {
    g.localStorage.clear();
  }
}

function buildSubscriptionProposalWithHiPlus(counts: {
  hi72: number;
  hi90: number;
  hi108: number;
}): ProposalState {
  const base = createInitialState('subscription');
  base.items = [
    {
      id: 'sub-1',
      category: '냉장고',
      modelName: 'RF85C9001AP',
      monthlyFee: 65000,
      period: 60,
      careService: '방문케어 (4개월 주기)',
    },
  ];
  base.subscriptionPeriod = 60;
  base.hiPlusCounts = { ...counts };
  base.hideSubPreed = false;
  const plan1 = extractGeneralPlanData(base);
  base.generalPlan1 = plan1;
  base.generalPlans = [plan1];
  base.modeConfigs = { subscription: plan1 };
  base.modePlans = { subscription: [plan1] };
  base.modeActivePlans = { subscription: 1 };
  return base;
}

function buildGeneralProposalWithHiPreed(counts: {
  hf75: number;
  hf150: number;
  hf225: number;
  hf300: number;
}): ProposalState {
  const base = createInitialState('general');
  base.generalItems = [
    {
      id: 'gen-1',
      category: 'TV',
      modelName: 'KQ85QD70AFXKR',
      quantity: 1,
      unitPrice: 5_000_000,
    },
  ];
  base.generalHiPreedCounts = { ...counts };
  base.hideHiPreed = false;
  const plan1 = extractGeneralPlanData(base);
  base.generalPlan1 = plan1;
  base.generalPlans = [plan1];
  base.modeConfigs = { general: plan1 };
  base.modePlans = { general: [plan1] };
  base.modeActivePlans = { general: 1 };
  return base;
}

test('1. 구독 프리드(hi72 / hi108) 가입 건에서 각 등급별 차감 및 통합 차감 폴백이 0까지 정확히 내려간다', () => {
  const initial: CustomerFreedCounts = {
    hi72: 2,
    hi90: 0,
    hi108: 3,
    hf75: 0,
    hf150: 1,
    hf225: 0,
    hf300: 0,
  };

  // hi108 직접 차감
  const step1 = adjustCustomerFreedCountSmart(initial, 'hi108', -1);
  assert.equal(step1.hi108, 2);
  assert.equal(step1.hi72, 2);

  // 만약 통합 hiPlus 폴백('hiPlus' 또는 hi90===0일 때)으로 차감하더라도 멈추지 않고 차감되어야 함
  let cur: CustomerFreedCounts = {
    hi72: 1,
    hi90: 0,
    hi108: 2,
    hf75: 0,
    hf150: 0,
    hf225: 0,
    hf300: 0,
  };
  cur = adjustCustomerFreedCountSmart(cur, 'hiPlus', -1);
  assert.equal(cur.hi72 + cur.hi90 + cur.hi108, 2);
  cur = adjustCustomerFreedCountSmart(cur, 'hiPlus', -1);
  assert.equal(cur.hi72 + cur.hi90 + cur.hi108, 1);
  cur = adjustCustomerFreedCountSmart(cur, 'hiPlus', -1);
  assert.equal(cur.hi72 + cur.hi90 + cur.hi108, 0);
  // 0 아래로는 음수가 되지 않음
  cur = adjustCustomerFreedCountSmart(cur, 'hiPlus', -1);
  assert.equal(cur.hi72 + cur.hi90 + cur.hi108, 0);
});

test('2. 확정전표 판매건에서 프리드 수량을 줄여 저장한 뒤 전표 수정·배송완료 토글·재집계를 해도 이전 수량으로 되돌아가지 않는다', () => {
  const proposal = buildGeneralProposalWithHiPreed({
    hf75: 0,
    hf150: 3,
    hf225: 0,
    hf300: 0,
  });
  const extracted = extractQuotePayloadFromProposalState(proposal);

  const slipQuote: QuoteRecord = {
    id: 'Q-SLIP-1',
    createdAt: '2026-12-20 14:00',
    title: '[전표 261220-01] TV(KQ85QD70AFXKR)',
    itemSummary: extracted.itemsSummary,
    paidAmount: extracted.paidAmount,
    netAmount: extracted.netAmount,
    benefit: extracted.expectedBenefit,
    quoteMode: 'general',
    performanceAmount: extracted.performanceAmount,
    generalProductTotal: extracted.generalProductTotal,
    subscriptionPrincipal: 0,
    freedCounts: { ...extracted.freedCounts },
    purchasedModels: extracted.purchasedModels,
    proposalState: proposal,
    isConfirmedSlip: true,
    orderNo: '261220-01',
    contractDate: '2026-12-20',
    deliveryDate: '2026-12-25',
    deliveryStatus: '배송대기',
  };

  const customer: CustomerItem = {
    id: 'CUST-1',
    regDate: '2026-12-20 14:00',
    contractDate: '2026-12-20',
    name: '김광주',
    phone: '010-1234-5678',
    saleType: 'general',
    items: extracted.itemsSummary,
    performanceAmount: extracted.performanceAmount,
    generalProductTotal: extracted.generalProductTotal,
    subscriptionPrincipal: 0,
    freedCounts: { ...extracted.freedCounts }, // hf150: 3
    purchasedModels: extracted.purchasedModels,
    paidAmount: extracted.paidAmount,
    netAmount: extracted.netAmount,
    expectedBenefit: extracted.expectedBenefit,
    deliveryDate: '2026-12-25',
    followUpDate: '',
    status: '계약완료',
    memo: '',
    orderNo: '261220-01',
    quotes: [slipQuote],
  };

  // 고객 카드에서 프리드 150형을 3구좌 -> 1구좌로 줄여서 저장
  const reducedFreed: CustomerFreedCounts = {
    hi72: 0,
    hi90: 0,
    hi108: 0,
    hf75: 0,
    hf150: 1,
    hf225: 0,
    hf300: 0,
  };
  const afterFieldSave = applyCustomerFieldPatchWithSlipSync(customer, {
    freedCounts: reducedFreed,
  });

  assert.equal(afterFieldSave.freedCounts?.hf150, 1);
  assert.equal(
    resolveCustomerPerformanceProfile(afterFieldSave).freedCounts.hf150,
    1
  );

  // 전표 내부의 freedCounts 및 proposalState도 1구좌로 동기화되어야 함
  const updatedSlip = afterFieldSave.quotes![0];
  assert.equal(updatedSlip.freedCounts?.hf150, 1);
  assert.equal(
    updatedSlip.proposalState.generalHiPreedCounts.hf150,
    1,
    '전표 내 견적서(proposalState)의 프리드 수량도 1구좌로 동기화되어야 함'
  );
  assert.equal(
    updatedSlip.proposalState.generalPlan1?.generalHiPreedCounts.hf150,
    1
  );

  // 이후 전표번호/배달일을 인라인 수정(updateQuoteSlipAndSyncCustomer)해도 3구좌로 되살아나면 절대 안 됨!
  const afterSlipEdit = updateQuoteSlipAndSyncCustomer(
    afterFieldSave,
    'Q-SLIP-1',
    {
      deliveryDate: '2026-12-28',
    }
  );
  assert.equal(
    afterSlipEdit.freedCounts?.hf150,
    1,
    '전표 배달일 수정 후에도 줄여둔 프리드 1구좌가 유지되어야 함'
  );

  // 배송완료 토글 후에도 1구좌 유지
  const afterToggle = toggleSlipDeliveryStatusAndSyncCustomer(
    afterSlipEdit,
    'Q-SLIP-1'
  );
  assert.equal(afterToggle.freedCounts?.hf150, 1);

  // 전체 배송완료 처리 후에도 1구좌 유지
  const afterDelivered = markAllConfirmedSlipsDelivered(afterToggle);
  assert.equal(afterDelivered.freedCounts?.hf150, 1);
});

test('3. 다중 확정전표(2건 이상) 판매건에서 프리드 수량을 줄이거나 0으로 낮춰도 추가 전표 수정 시 되돌아가지 않는다', () => {
  const subProp = buildSubscriptionProposalWithHiPlus({
    hi72: 0,
    hi90: 0,
    hi108: 4,
  });
  const genProp = buildGeneralProposalWithHiPreed({
    hf75: 0,
    hf150: 2,
    hf225: 0,
    hf300: 0,
  });

  const slip1: QuoteRecord = {
    id: 'Q-MULTI-1',
    createdAt: '2026-12-19 11:00',
    title: '[전표 S-101] 구독 냉장고',
    itemSummary: '냉장고(RF85C9001AP)',
    paidAmount: 65000,
    netAmount: 0,
    benefit: '구독플러스 4구좌',
    quoteMode: 'subscription',
    subscriptionPrincipal: 3_900_000,
    performanceAmount: 3_900_000,
    freedCounts: {
      hi72: 0,
      hi90: 0,
      hi108: 4,
      hf75: 0,
      hf150: 0,
      hf225: 0,
      hf300: 0,
    },
    proposalState: subProp,
    isConfirmedSlip: true,
    orderNo: 'S-101',
    contractDate: '2026-12-19',
    deliveryStatus: '배송대기',
  };

  const slip2: QuoteRecord = {
    id: 'Q-MULTI-2',
    createdAt: '2026-12-20 15:00',
    title: '[전표 G-202] 일반 TV',
    itemSummary: 'TV(KQ85QD70AFXKR)',
    paidAmount: 2_000_000,
    netAmount: 2_000_000,
    benefit: '하이프리드 2구좌',
    quoteMode: 'general',
    generalProductTotal: 5_000_000,
    performanceAmount: 5_000_000,
    freedCounts: {
      hi72: 0,
      hi90: 0,
      hi108: 0,
      hf75: 0,
      hf150: 2,
      hf225: 0,
      hf300: 0,
    },
    proposalState: genProp,
    isConfirmedSlip: true,
    orderNo: 'G-202',
    contractDate: '2026-12-20',
    deliveryStatus: '배송대기',
  };

  const multiCustomer: CustomerItem = {
    id: 'CUST-MULTI',
    regDate: '2026-12-19 11:00',
    contractDate: '2026-12-20',
    name: '이복수',
    phone: '010-9999-8888',
    saleType: 'hybrid',
    items: '냉장고 + TV',
    performanceAmount: 8_900_000,
    generalProductTotal: 5_000_000,
    subscriptionPrincipal: 3_900_000,
    freedCounts: {
      hi72: 0,
      hi90: 0,
      hi108: 4,
      hf75: 0,
      hf150: 2,
      hf225: 0,
      hf300: 0,
    },
    paidAmount: 2_000_000,
    netAmount: 2_000_000,
    expectedBenefit: '',
    deliveryDate: '',
    followUpDate: '',
    status: '계약완료',
    memo: '',
    quotes: [slip2, slip1],
  };

  // hi108: 4 -> 2, hf150: 2 -> 0 으로 차감
  const afterReduce = applyCustomerFieldPatchWithSlipSync(multiCustomer, {
    freedCounts: {
      hi72: 0,
      hi90: 0,
      hi108: 2,
      hf75: 0,
      hf150: 0,
      hf225: 0,
      hf300: 0,
    },
  });

  assert.equal(afterReduce.freedCounts?.hi108, 2);
  assert.equal(afterReduce.freedCounts?.hf150, 0);

  // 이후 전표 수정 시에도 절대 이전 값(4, 2)으로 복귀하지 않음
  const afterSlipUpdate = updateQuoteSlipAndSyncCustomer(
    afterReduce,
    'Q-MULTI-1',
    { deliveryDate: '2026-12-29' }
  );
  assert.equal(afterSlipUpdate.freedCounts?.hi108, 2);
  assert.equal(afterSlipUpdate.freedCounts?.hf150, 0);
});

test('4. 견적서(Quote Builder)에서 프리드 수량을 낮춰 CRM에 덮어쓰기 저장할 때 상담고객 및 확정전표 고객 모두 낮아진 수량이 즉시 반영된다', async () => {
  ensureLocalStorageMock();
  setCachedCustomers([]);

  // 4-A. 상담진행중 고객: 처음에 hi108 4구좌로 저장 -> 이후 견적서에서 hi108 1구좌로 줄여서 덮어쓰기 저장
  const prop4 = buildSubscriptionProposalWithHiPlus({
    hi72: 0,
    hi90: 0,
    hi108: 4,
  });
  const ext4 = extractQuotePayloadFromProposalState(prop4);

  const firstSave = await saveCustomerQuote({
    name: '박상담',
    phone: '010-2222-3333',
    items: ext4.itemsSummary,
    paidAmount: ext4.paidAmount,
    netAmount: ext4.netAmount,
    expectedBenefit: ext4.expectedBenefit,
    deliveryDate: '',
    status: '상담진행중',
    memo: '',
    quoteTitle: ext4.defaultQuoteTitle,
    proposalState: prop4,
    quoteMode: 'subscription',
    saleType: 'subscription',
    performanceAmount: ext4.performanceAmount,
    generalProductTotal: 0,
    subscriptionPrincipal: ext4.subscriptionPrincipal,
    freedCounts: ext4.freedCounts,
    purchasedModels: ext4.purchasedModels,
    saveMode: 'overwrite',
  });

  assert.equal(firstSave.savedCustomer.freedCounts?.hi108, 4);

  // 이제 견적서에서 hi108을 1구좌(또는 0구좌)로 줄여 덮어쓰기
  const prop1 = buildSubscriptionProposalWithHiPlus({
    hi72: 0,
    hi90: 0,
    hi108: 1,
  });
  const ext1 = extractQuotePayloadFromProposalState(prop1);

  const secondSave = await saveCustomerQuote({
    targetCustomerId: firstSave.savedCustomer.id,
    name: '박상담',
    phone: '010-2222-3333',
    items: ext1.itemsSummary,
    paidAmount: ext1.paidAmount,
    netAmount: ext1.netAmount,
    expectedBenefit: ext1.expectedBenefit,
    deliveryDate: '',
    status: '상담진행중',
    memo: '',
    quoteTitle: ext1.defaultQuoteTitle,
    proposalState: prop1,
    quoteMode: 'subscription',
    saleType: 'subscription',
    performanceAmount: ext1.performanceAmount,
    generalProductTotal: 0,
    subscriptionPrincipal: ext1.subscriptionPrincipal,
    freedCounts: ext1.freedCounts,
    purchasedModels: ext1.purchasedModels,
    saveMode: 'overwrite',
    overwriteQuoteId: firstSave.savedQuoteId,
  });

  assert.equal(
    secondSave.savedCustomer.freedCounts?.hi108,
    1,
    '상담진행중 고객의 견적서에서 프리드 수량을 4 -> 1로 줄여 저장하면 CRM freedCounts도 1로 낮아져야 함'
  );

  // 0구좌로 완전히 내렸을 때도 0으로 저장되어야 함
  const prop0 = buildSubscriptionProposalWithHiPlus({
    hi72: 0,
    hi90: 0,
    hi108: 0,
  });
  const ext0 = extractQuotePayloadFromProposalState(prop0);

  const thirdSave = await saveCustomerQuote({
    targetCustomerId: firstSave.savedCustomer.id,
    name: '박상담',
    phone: '010-2222-3333',
    items: ext0.itemsSummary,
    paidAmount: ext0.paidAmount,
    netAmount: ext0.netAmount,
    expectedBenefit: ext0.expectedBenefit,
    deliveryDate: '',
    status: '상담진행중',
    memo: '',
    quoteTitle: ext0.defaultQuoteTitle,
    proposalState: prop0,
    quoteMode: 'subscription',
    saleType: 'subscription',
    performanceAmount: ext0.performanceAmount,
    generalProductTotal: 0,
    subscriptionPrincipal: ext0.subscriptionPrincipal,
    freedCounts: ext0.freedCounts,
    purchasedModels: ext0.purchasedModels,
    saveMode: 'overwrite',
    overwriteQuoteId: secondSave.savedQuoteId,
  });

  assert.equal(
    thirdSave.savedCustomer.freedCounts?.hi108,
    0,
    '프리드 수량을 0으로 완전히 제거해 저장하면 CRM freedCounts도 0이어야 함'
  );
});

test('5. CRM에서 프리드 수량을 수정한 뒤 견적서(제안서)로 열면 수정된 프리드 수량과 할인 금액이 견적서에 1:1 반영된다', () => {
  const initialGen = buildGeneralProposalWithHiPreed({
    hf75: 0,
    hf150: 3, // 450만원 지원 -> 실결제 50만원
    hf225: 0,
    hf300: 0,
  });
  const sumBefore = calculateGeneralPurchaseSummary(initialGen.generalPlan1!);
  assert.equal(sumBefore.hiFreedAccounts, 3);
  assert.equal(sumBefore.hiFreedSupport, 4_500_000);
  assert.equal(sumBefore.payPrice, 500_000);

  // CRM에서 hf150을 1구좌(150만원 지원 -> 실결제 350만원)로 수정했을 때 proposalState 동기화 검증
  const syncedState = syncProposalStateWithFreedCounts(initialGen, {
    hi72: 0,
    hi90: 0,
    hi108: 0,
    hf75: 0,
    hf150: 1,
    hf225: 0,
    hf300: 0,
  });

  assert.equal(syncedState.generalHiPreedCounts.hf150, 1);
  assert.equal(syncedState.generalPlan1?.generalHiPreedCounts.hf150, 1);
  assert.equal(syncedState.generalPlans?.[0]?.generalHiPreedCounts.hf150, 1);
  assert.equal(
    syncedState.modeConfigs?.general?.generalHiPreedCounts.hf150,
    1
  );
  assert.equal(
    syncedState.modePlans?.general?.[0]?.generalHiPreedCounts.hf150,
    1
  );

  const sumAfter = calculateGeneralPurchaseSummary(syncedState.generalPlan1!);
  assert.equal(sumAfter.hiFreedAccounts, 1);
  assert.equal(sumAfter.hiFreedSupport, 1_500_000);
  assert.equal(sumAfter.payPrice, 3_500_000);

  // 수기 등록 고객(proposalState 없음) 또는 레거시 불일치 고객을 견적서로 열 때도 customer.freedCounts가 견적서에 연결됨
  const subFresh = createInitialState('subscription');
  subFresh.items = [
    {
      id: 'sub-legacy',
      category: '세탁건조기',
      modelName: 'WH25',
      monthlyFee: 50000,
      period: 60,
      careService: '방문케어',
    },
  ];
  const subReconciled = reconcileRestoredProposalStateWithCustomerFreed(
    subFresh,
    {
      hi72: 1,
      hi90: 0,
      hi108: 2,
      hf75: 0,
      hf150: 0,
      hf225: 0,
      hf300: 0,
    }
  );
  assert.equal(subReconciled.hiPlusCounts.hi72, 1);
  assert.equal(subReconciled.hiPlusCounts.hi108, 2);
  const subCalc = calculateSubscriptionSummary(subReconciled.generalPlan1!);
  assert.equal(subCalc.hiSummary.totalAccounts, 3);
});

test('6. 확정전표(계약완료/배송완료) 판매건을 견적서에서 열어 프리드 수량을 줄이고 덮어쓰기 저장해도 이전 수량으로 튀지 않고 정확히 차감된다', async () => {
  ensureLocalStorageMock();
  setCachedCustomers([]);

  // 1) 확정전표(구독 플러스108 5구좌)로 최초 저장
  const slipProp5 = buildSubscriptionProposalWithHiPlus({
    hi72: 0,
    hi90: 0,
    hi108: 5,
  });
  const ext5 = extractQuotePayloadFromProposalState(slipProp5);

  const created = await saveCustomerQuote({
    name: '최확정',
    phone: '010-7777-6666',
    items: ext5.itemsSummary,
    paidAmount: ext5.paidAmount,
    netAmount: ext5.netAmount,
    expectedBenefit: ext5.expectedBenefit,
    deliveryDate: '',
    status: '계약완료',
    orderNo: '261221-88',
    memo: '',
    quoteTitle: ext5.defaultQuoteTitle,
    proposalState: slipProp5,
    quoteMode: 'subscription',
    saleType: 'subscription',
    performanceAmount: ext5.performanceAmount,
    generalProductTotal: 0,
    subscriptionPrincipal: ext5.subscriptionPrincipal,
    freedCounts: ext5.freedCounts,
    purchasedModels: ext5.purchasedModels,
    isConfirmedSlip: true,
  });

  assert.equal(created.savedCustomer.freedCounts?.hi108, 5);

  // 2) 확정전표를 견적서로 열어 hi108을 2구좌로 낮춘 뒤 allowOverwriteConfirmedSlip으로 저장
  const slipProp2 = buildSubscriptionProposalWithHiPlus({
    hi72: 0,
    hi90: 0,
    hi108: 2,
  });
  const ext2 = extractQuotePayloadFromProposalState(slipProp2);

  const updated = await saveCustomerQuote({
    targetCustomerId: created.savedCustomer.id,
    name: '최확정',
    phone: '010-7777-6666',
    items: ext2.itemsSummary,
    paidAmount: ext2.paidAmount,
    netAmount: ext2.netAmount,
    expectedBenefit: ext2.expectedBenefit,
    deliveryDate: '',
    status: '계약완료',
    orderNo: '261221-88',
    memo: '',
    quoteTitle: ext2.defaultQuoteTitle,
    proposalState: slipProp2,
    quoteMode: 'subscription',
    saleType: 'subscription',
    performanceAmount: ext2.performanceAmount,
    generalProductTotal: 0,
    subscriptionPrincipal: ext2.subscriptionPrincipal,
    freedCounts: ext2.freedCounts,
    purchasedModels: ext2.purchasedModels,
    saveMode: 'overwrite',
    overwriteQuoteId: created.savedQuoteId,
    allowOverwriteConfirmedSlip: true,
    isConfirmedSlip: true,
  });

  assert.equal(
    updated.savedCustomer.freedCounts?.hi108,
    2,
    '확정전표를 견적서에서 5 -> 2구좌로 낮춰 저장하면 CRM 구좌도 정확히 2구좌여야 함'
  );
  assert.equal(
    resolveCustomerPerformanceProfile(updated.savedCustomer).freedDetail
      .totalIncentive,
    2 * 90_000,
    '월간 정산 수당도 즉시 18만원(2구좌)으로 재계산되어야 함'
  );
});

test('7. 혼합견적(Hybrid: 일반+구독 동시)에서 일반 프리드와 구독 프리드를 각각 줄였을 때 양쪽 모두 정확히 동기화된다', () => {
  const hyb = createInitialState('hybrid');
  hyb.generalItems = [
    {
      id: 'hg-1',
      category: 'TV',
      modelName: 'KQ85',
      quantity: 1,
      unitPrice: 4_500_000,
    },
  ];
  hyb.items = [
    {
      id: 'hs-1',
      category: '세탁건조기',
      modelName: 'WH25',
      monthlyFee: 58000,
      period: 60,
      careService: '방문케어',
    },
  ];
  hyb.generalHiPreedCounts = { hf75: 0, hf150: 2, hf225: 0, hf300: 0 };
  hyb.hiPlusCounts = { hi72: 2, hi90: 0, hi108: 2 };
  const p1 = extractGeneralPlanData(hyb);
  hyb.generalPlan1 = p1;
  hyb.generalPlans = [p1];
  hyb.modeConfigs = { hybrid: p1 };
  hyb.modePlans = { hybrid: [p1] };

  const syncedHyb = syncProposalStateWithFreedCounts(hyb, {
    hi72: 1,
    hi90: 0,
    hi108: 0,
    hf75: 0,
    hf150: 1,
    hf225: 0,
    hf300: 0,
  });

  assert.equal(syncedHyb.hiPlusCounts.hi72, 1);
  assert.equal(syncedHyb.hiPlusCounts.hi108, 0);
  assert.equal(syncedHyb.generalHiPreedCounts.hf150, 1);
  assert.equal(syncedHyb.generalPlan1?.hiPlusCounts.hi72, 1);
  assert.equal(syncedHyb.generalPlan1?.hiPlusCounts.hi108, 0);
  assert.equal(syncedHyb.generalPlan1?.generalHiPreedCounts.hf150, 1);
});
