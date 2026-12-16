import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProposalPreviewSubAndHybrid } from '../../components/ProposalPreviewSubAndHybrid';
import { CustomerProposalSheet } from '../../components/CustomerProposalSheet';
import { HybridProposalSection } from '../../components/HybridProposalSection';
import {
  AFFILIATE_CARDS,
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateHiPlusSummary,
  calculateSubscriptionSummary,
  createInitialState,
} from '../../types/proposal';

const ROOT = process.cwd();

async function runTests() {
  // 테스트용 구독 + 일반(혼합) 샘플 상태 생성
  const subState = createInitialState('subscription');
  subState.items = [
    {
      id: 'sub1',
      category: '비스포크 AI 콤보 세탁건조기',
      modelName: 'WD25DB8995BZ',
      monthlyFee: 78_900,
      period: 60,
      careService: '방문케어',
    },
    {
      id: 'sub2',
      category: '비스포크 인덕션',
      modelName: 'NZ63DB607CF',
      monthlyFee: 26_500,
      period: 60,
      careService: '셀프케어',
    },
  ];
  subState.hiPlusCounts = { hi72: 0, hi90: 4, hi108: 0 };
  subState.selectedCardId = 'lotte';
  subState.selectedCardTierId = 'lotte-30';

  const genSummary = calculateGeneralPurchaseSummary(subState);
  const subSummary = calculateSubscriptionSummary(subState);
  const hiPlusSummary = calculateHiPlusSummary(subState.hiPlusCounts, 60);
  const lotteCard = AFFILIATE_CARDS.find((c) => c.id === 'lotte') || null;
  const lotteTier = lotteCard?.tiers?.[0] || null;

  // 1) 앱 내 직원 구독 제안서 (ProposalPreviewSubAndHybrid):
  //    프로모션 레드 버튼("Hi구독플러스 프로모션") 바로 하단, 할인 산출 내역("A. 월 구독 요금 및 할인 산출 내역")보다 위에
  //    "구독 모델·요금 보기" 버튼 카드가 위치하고 중복이 없어야 한다.
  const staffSubHtml = renderToStaticMarkup(
    React.createElement(ProposalPreviewSubAndHybrid as any, {
      state: subState,
      activePlan: 1,
      hasBothPlans: false,
      activeCustomer: null,
      generalSummary: genSummary,
      generalHiPreedSummary: calculateGeneralHiPreedSummary(subState.generalHiPreedCounts),
      subSummary,
      totalBaseMonthly: subSummary.totalBaseMonthly,
      totalPrincipal: subSummary.totalPrincipal,
      cardMonthlyDiscount: subSummary.cardDiscount,
      hiPlusMonthlySupport: subSummary.hiPlusMonthly,
      finalMonthlyFee: subSummary.finalMonthlyFee,
      finalTotal60Fee: subSummary.finalTotalFee,
      currentCard: lotteCard,
      currentCardTier: lotteTier,
      subCardBenefitLabel: '캐시백',
      subCashbackDetailParts: [],
      subFormulaText: '월 구독료 − Hi구독플러스 − 제휴카드',
      subHeaderTitle: '비스포크 AI 콤보 세탁건조기 외 1건 구독 제안서 (60개월)',
      periodLabel: subSummary.periodLabel,
      representativePeriod: 60,
      hybridCombinedNetTotal: subSummary.finalTotalFee,
      hybridTotalDiscountAndSupport: subSummary.totalSubBenefit,
      fmtCat: (v?: string) => (v || '').trim(),
      fmtModel: (v?: string) => (v || '').trim(),
      onApplyHiPlusPromo: () => {},
      useMobileFluid: false,
    })
  );

  const staffPromoIdx = staffSubHtml.indexOf('Hi구독플러스 프로모션');
  const staffModelCardIdx = staffSubHtml.indexOf('구독 모델·요금 보기');
  const staffDiscountBoxIdx = staffSubHtml.indexOf('A. 월 구독 요금 및 할인 산출 내역');
  const staffFooterIdx = staffSubHtml.indexOf('Hi구독플러스 필수 확인사항');

  assert.ok(staffPromoIdx > 0, '직원 구독 제안서에 Hi구독플러스 프로모션 버튼이 존재해야 함');
  assert.ok(staffModelCardIdx > 0, '직원 구독 제안서에 구독 모델·요금 보기 버튼이 존재해야 함');
  assert.ok(
    staffPromoIdx < staffModelCardIdx && staffModelCardIdx < staffDiscountBoxIdx,
    '직원 구독 제안서에서 [구독 모델·요금 보기] 카드는 프로모션 버튼 바로 아래, 할인 산출 박스(A/B)보다 상단에 위치해야 함'
  );
  assert.ok(staffDiscountBoxIdx < staffFooterIdx, '할인 산출 박스 아래에 필수 확인사항이 위치해야 함');
  assert.equal(
    (staffSubHtml.match(/구독 모델·요금 보기/g) || []).length,
    1,
    '직원 구독 제안서에 [구독 모델·요금 보기] 버튼이 중복 없이 정확히 1개만 렌더링되어야 함'
  );

  // 2) 고객 공유 URL 뷰어 구독 제안서 (CustomerProposalSheet):
  //    프로모션 레드 버튼("클릭하여 프로모션 직접체험") 바로 하단, 할인 산출 내역보다 위에
  //    "구독 모델·요금 보기" 버튼 카드가 위치하고 중복이 없어야 한다.
  const custSubHtml = renderToStaticMarkup(
    React.createElement(CustomerProposalSheet as any, {
      simState: subState,
      activePlan: 1,
      hasBothPlans: false,
      generalHeaderTitle: '맞춤 제안서',
      subHeaderTitle: '비스포크 AI 콤보 세탁건조기 외 1건 구독 제안서 (60개월)',
      generalSummary: genSummary,
      generalHiPreed: calculateGeneralHiPreedSummary(subState.generalHiPreedCounts),
      subSummary,
      hiPlusSummary,
      currentCard: lotteCard,
      currentCardTier: lotteTier,
      hybridTotalDiscountAndSupport: subSummary.totalSubBenefit,
      hybridCombinedNetTotal: subSummary.finalTotalFee,
      onApplyHiPlusPromo: () => {},
    })
  );

  const custPromoIdx = custSubHtml.indexOf('클릭하여 프로모션 직접체험');
  const custModelCardIdx = custSubHtml.indexOf('구독 모델·요금 보기');
  const custDiscountBoxIdx = custSubHtml.indexOf('A. 월 구독 요금 및 할인 산출 내역');

  assert.ok(custPromoIdx > 0, '고객 구독 뷰어에 클릭하여 프로모션 직접체험 버튼이 존재해야 함');
  assert.ok(custModelCardIdx > 0, '고객 구독 뷰어에 구독 모델·요금 보기 버튼이 존재해야 함');
  assert.ok(
    custPromoIdx < custModelCardIdx && custModelCardIdx < custDiscountBoxIdx,
    '고객 구독 뷰어에서 [구독 모델·요금 보기] 카드는 프로모션 버튼 바로 아래, 할인 산출 박스(A/B)보다 상단에 위치해야 함'
  );
  assert.equal(
    (custSubHtml.match(/구독 모델·요금 보기/g) || []).length,
    1,
    '고객 구독 뷰어에 [구독 모델·요금 보기] 버튼이 중복 없이 정확히 1개만 렌더링되어야 함'
  );

  // 3) 혼합 견적기 (HybridProposalSection - 직원 제안서 & 고객 뷰어 모두):
  //    프로모션 버튼 바로 하단, 상세 원장("① 일반구매 상세 내역" / "② 구독구매 상세 내역")보다 상단에
  //    [① 일반 구성 -> 모델·금액 보기]와 [② 구독 구성 -> 구독 모델·요금 보기]가 나란히 먼저 배치되어
  //    모바일에서도 구독 모델을 스크롤 없이 상단에서 즉시 확인할 수 있어야 한다.
  const hybridState = createInitialState('hybrid');
  hybridState.generalItems = [
    { id: 'hg1', category: 'OLED TV', modelName: 'OLED77C4ENA', quantity: 1, unitPrice: 4_200_000 },
  ];
  hybridState.items = subState.items;
  hybridState.hiPlusCounts = { hi72: 0, hi90: 4, hi108: 0 };
  const hGenSum = calculateGeneralPurchaseSummary(hybridState);
  const hSubSum = calculateSubscriptionSummary(hybridState);
  const hHiSum = calculateHiPlusSummary(hybridState.hiPlusCounts, 60);

  for (const variant of ['staff', 'customer'] as const) {
    const hybridHtml = renderToStaticMarkup(
      React.createElement(HybridProposalSection as any, {
        variant,
        planState: hybridState,
        activePlan: 1,
        hasBothPlans: false,
        generalSummary: hGenSum,
        generalHiPreedSummary: calculateGeneralHiPreedSummary(hybridState.generalHiPreedCounts),
        subSummary: hSubSum,
        hiPlusSummary: hHiSum,
        currentCard: lotteCard,
        currentCardTier: lotteTier,
        hybridTotalDiscountAndSupport: hGenSum.totalDiscountAndBenefit + hSubSum.totalSubBenefit,
        hybridCombinedNetTotal: hGenSum.rawNet + hSubSum.finalTotalFee,
        onApplyHiPlusPromo: () => {},
      })
    );

    const promoLabel =
      variant === 'customer' ? '클릭하여 프로모션 직접체험' : 'Hi구독플러스 프로모션';
    const hPromoIdx = hybridHtml.indexOf(promoLabel);
    const hGenModelIdx = hybridHtml.indexOf('모델·금액 보기');
    const hSubModelIdx = hybridHtml.indexOf('구독 모델·요금 보기');
    const hGenLedgerIdx = hybridHtml.indexOf('① 일반구매 상세 내역');
    const hSubLedgerIdx = hybridHtml.indexOf('② 구독구매 상세 내역');

    assert.ok(hPromoIdx > 0, `혼합(${variant}) 프로모션 버튼 존재 필수`);
    assert.ok(
      hPromoIdx < hGenModelIdx &&
        hGenModelIdx < hSubModelIdx &&
        hSubModelIdx < hGenLedgerIdx &&
        hGenLedgerIdx < hSubLedgerIdx,
      `혼합(${variant})에서 일반·구독 모델 확인 카드가 모두 프로모션 버튼 바로 아래 & 상세 원장보다 상단에 배치되어야 함`
    );
    assert.equal(
      (hybridHtml.match(/모델·금액 보기/g) || []).length,
      1,
      `혼합(${variant}) 일반 모델 확인 버튼 중복 0건`
    );
    assert.equal(
      (hybridHtml.match(/구독 모델·요금 보기/g) || []).length,
      1,
      `혼합(${variant}) 구독 모델 확인 버튼 중복 0건`
    );
  }

  // 4) quote-view 공통 컴포넌트 바이트 동기화 및 PWA v135 / v71 버전 검증
  for (const rel of [
    'src/components/ProposalItemsPopupModal.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/HybridProposalSection.tsx',
  ]) {
    const a = fs.readFileSync(path.join(ROOT, rel), 'utf-8');
    const b = fs.readFileSync(path.join(ROOT, '../quote-view', rel), 'utf-8');
    assert.equal(a, b, `quote-view ${rel} 1:1 바이트 동기화 필수`);
  }

  const mainTsx = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const swJs = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const modMap = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');
  const verMatch = mainTsx.match(/APP_BUILD_VERSION\s*=\s*'v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 135, 'APP_BUILD_VERSION >= v135 필수');
  const verNum = verMatch![1];
  assert.ok(mainTsx.includes(`./sw.js?v=${verNum}`), `sw.js?v=${verNum} 일치 필수`);
  assert.ok(
    swJs.includes(`'himart-shell-v${verNum}'`) && swJs.includes(`'himart-data-v${verNum}'`),
    `public/sw.js v${verNum} 일치 필수`
  );
  assert.ok(modMap.includes('**v135 + quote-view v71**'), 'MODIFICATION_MAP v135 기록 필수');

  console.log('ALL v135 SUBSCRIPTION & HYBRID TOP MODEL/PRICE CARD PLACEMENT TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
