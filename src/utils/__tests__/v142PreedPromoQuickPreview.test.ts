import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as PromoPopupMod from '../../components/PreedPromotionPopupModal';
import {
  applyHiPlusPromoWithCardRule,
  PreedPromotionPopupModal,
} from '../../components/PreedPromotionPopupModal';
import {
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateSubscriptionSummary,
  createInitialState,
} from '../../types/proposal';

test('1. [구독 단독] 프로모션 미리보기 시뮬레이션이 최종 월 체감가 · 월 할인 내역 · 내 돈 입금해 모이는 만기 환급금을 제안서 본체와 1원 오차 없이 산출한다', () => {
  const simulatePreedPromoPreview = (PromoPopupMod as any)
    .simulatePreedPromoPreview;
  assert.equal(
    typeof simulatePreedPromoPreview,
    'function',
    'simulatePreedPromoPreview 함수가 export 되어야 함'
  );

  const subState = {
    ...createInitialState('subscription'),
    items: [
      {
        id: 's1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        monthlyFee: 65_000,
        period: 60 as const,
        careService: '방문케어 (전문가 점검·교체)',
        warrantyYears: 5 as const,
      },
    ],
    selectedCardId: 'lotte_class' as const,
    selectedCardTierId: 'lotte-30',
    subLotteBilling5p: false,
    hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    hideSubPreed: false,
  };

  // (A) 72 × 3개 미리보기: 월 지원 36,000원 + 롯데카드 18,000원 = 월 54,000원 할인 -> 최종 월 11,000원, 만기 모이는 돈 1,080만원
  const preview72x3 = simulatePreedPromoPreview({
    quoteState: subState,
    tierKey: 'hi72',
    count: 3,
  });
  const expectedAppliedState = applyHiPlusPromoWithCardRule(subState, {
    hi72: 3,
    hi90: 0,
    hi108: 0,
  });
  const expectedSubSummary = calculateSubscriptionSummary(expectedAppliedState);

  assert.equal(preview72x3.quoteMode, 'subscription');
  assert.equal(preview72x3.rawBaseMonthly, 65_000);
  assert.equal(preview72x3.monthlyPreedSupport, 36_000);
  assert.equal(preview72x3.monthlyCardDiscount, expectedSubSummary.cardDiscount);
  assert.equal(preview72x3.finalMonthlyFee, expectedSubSummary.finalMonthlyFee);
  assert.equal(preview72x3.finalSubTotalFee, expectedSubSummary.finalTotalFee);
  assert.equal(preview72x3.monthlyDeposit, 120_000);
  assert.equal(preview72x3.subMaturityRefund, 10_800_000);

  // (B) 초과 입금 구간 (108 × 6개: 월 지원 108,000원 + 카드 -> 월 0원 + 매월 초과 입금)
  const preview108x6 = simulatePreedPromoPreview({
    quoteState: subState,
    tierKey: 'hi108',
    count: 6,
  });
  assert.equal(preview108x6.isSurplusZone, true);
  assert.ok(preview108x6.monthlySurplus > 0);
  assert.equal(preview108x6.monthlyDeposit, 360_000);
  assert.equal(preview108x6.subMaturityRefund, 32_400_000);

  // (C) 카드 미선택 상태에서 카드 실적 충족 추천구간(72 × 8개 = 월 32만 납입) 미리보기 시 카드 자동 활성화 일치
  const noCardSubState = {
    ...subState,
    selectedCardId: 'none' as const,
    selectedCardTierId: '',
  };
  const previewAutoCard = simulatePreedPromoPreview({
    quoteState: noCardSubState,
    tierKey: 'hi72',
    count: 8,
  });
  const expectedAutoCardState = applyHiPlusPromoWithCardRule(noCardSubState, {
    hi72: 8,
    hi90: 0,
    hi108: 0,
  });
  const expectedAutoCardSum =
    calculateSubscriptionSummary(expectedAutoCardState);
  assert.equal(previewAutoCard.autoActivatedCard, true);
  assert.equal(previewAutoCard.hasActiveCard, true);
  assert.equal(
    previewAutoCard.monthlyCardDiscount,
    expectedAutoCardSum.cardDiscount
  );
  assert.equal(
    previewAutoCard.finalMonthlyFee,
    expectedAutoCardSum.finalMonthlyFee
  );
});

test('2. [혼합 구매] 일반구매 + 구독구매 혼합 견적 미리보기 시 구독 월 체감가 · 일반 최종 혜택가 · 통합 최종 합계 및 총 만기 적립금이 정확히 일치한다', () => {
  const simulatePreedPromoPreview = (PromoPopupMod as any)
    .simulatePreedPromoPreview;
  assert.equal(typeof simulatePreedPromoPreview, 'function');

  const hybridState = {
    ...createInitialState('hybrid'),
    quoteMode: 'hybrid' as const,
    generalItems: [
      {
        id: 'g1',
        category: 'TV',
        modelName: 'KQ85QD80AFXKR',
        code: 'KQ85QD80AFXKR',
        name: 'TV',
        quantity: 1,
        qty: 1,
        unitPrice: 3_000_000,
        price: 3_000_000,
        discount1: 0,
        discount2: 0,
        cashback: 0,
      },
    ],
    instantDiscount: 200_000,
    autoTierCashback: false,
    manualTierCashback: 100_000,
    generalHiPreedCounts: { hf75: 0, hf150: 1, hf225: 0, hf300: 0 },
    hideHiPreed: false,
    items: [
      {
        id: 's1',
        category: '식기세척기',
        modelName: 'DW60BB837UAP',
        monthlyFee: 45_000,
        period: 60 as const,
        careService: '셀프케어 (필터·소모품 정기배송)',
        warrantyYears: 5 as const,
      },
    ],
    selectedCardId: 'lotte_class' as const,
    selectedCardTierId: 'lotte-30',
    subLotteBilling5p: false,
    hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
    hideSubPreed: false,
  };

  const previewHyb90x4 = simulatePreedPromoPreview({
    quoteState: hybridState,
    tierKey: 'hi90',
    count: 4,
  });

  const expectedGenSum = calculateGeneralPurchaseSummary(hybridState);
  const expectedGenPreed = calculateGeneralHiPreedSummary(
    hybridState.generalHiPreedCounts,
    false
  );
  const expectedSubSum = calculateSubscriptionSummary(
    applyHiPlusPromoWithCardRule(hybridState, { hi72: 0, hi90: 4, hi108: 0 })
  );

  assert.equal(previewHyb90x4.quoteMode, 'hybrid');
  assert.equal(previewHyb90x4.generalNetPrice, expectedGenSum.rawNet);
  assert.equal(
    previewHyb90x4.hybridCombinedNetTotal,
    expectedGenSum.rawNet + expectedSubSum.finalTotalFee
  );
  assert.equal(previewHyb90x4.subMaturityRefund, 18_000_000);
  assert.equal(
    previewHyb90x4.generalPreedMaturityRefund,
    expectedGenPreed.totalMaturityRefund
  );
  assert.equal(
    previewHyb90x4.combinedMaturityRefund,
    18_000_000 + expectedGenPreed.totalMaturityRefund
  );
});

test('3. 프로모션 표 내부 간결 [보기] 버튼 노출 및 미리보기 팝업 3단 요약(최종 금액 · 월 할인 · 내 돈 모이는 만기 환급금) SSR 검증', () => {
  const PreedPromoQuickPreviewModal = (PromoPopupMod as any)
    .PreedPromoQuickPreviewModal;
  const simulatePreedPromoPreview = (PromoPopupMod as any)
    .simulatePreedPromoPreview;
  assert.equal(
    typeof PreedPromoQuickPreviewModal,
    'function',
    'PreedPromoQuickPreviewModal 컴포넌트가 export 되어야 함'
  );

  const subState = {
    ...createInitialState('subscription'),
    items: [
      {
        id: 's1',
        category: '세탁건조기',
        modelName: 'WD25DB8995BZ',
        monthlyFee: 79_000,
        period: 60 as const,
        careService: '방문케어 (전문가 점검·교체)',
        warrantyYears: 5 as const,
      },
    ],
    selectedCardId: 'lotte_class' as const,
    selectedCardTierId: 'lotte-30',
    hiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
    hideSubPreed: false,
  };

  // 메인 프로모션 팝업에 previewQuoteState 전달 시 각 행에 간결한 '보기' 버튼 노출 & 한도초과 행 비노출 검증
  const tableHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionPopupModal as any, {
      isOpen: true,
      onClose: () => {},
      variant: 'hiplus',
      currentCounts: { hi72: 2, hi90: 0, hi108: 0 },
      supportPeriodMonths: 60,
      maxSelectableCount: 10,
      onSelectCounts: () => {},
      previewQuoteState: subState,
    })
  );

  assert.ok(
    tableHtml.includes('data-testid="promo-preview-hi72-4"'),
    '선택 가능 행에 미리보기 버튼이 렌더링되어야 함'
  );
  assert.ok(
    tableHtml.includes('>보기<'),
    '간결한 "보기" 버튼명이 표시되어야 함'
  );
  assert.ok(
    !tableHtml.includes('data-testid="promo-preview-hi72-11"'),
    '한도초과(11개) 행에는 미리보기 버튼이 노출되지 않아야 함'
  );
  // v114 / v125 불변식 보존
  assert.ok(!tableHtml.includes('상조'));
  assert.ok(!tableHtml.includes('웅진프리드'));
  assert.ok(!tableHtml.includes('하이프리드'));
  assert.ok(!tableHtml.includes('총지원금'));
  assert.ok(!tableHtml.includes('총 납부액'));

  // 미리보기 팝업 본문 SSR 검증 (① 최종 금액, ② 월 할인 내역, ③ 내 돈 모이는 만기 환급금 + 선택/닫기 버튼)
  const previewData = simulatePreedPromoPreview({
    quoteState: subState,
    tierKey: 'hi72',
    count: 4,
  });
  const previewModalHtml = renderToStaticMarkup(
    React.createElement(PreedPromoQuickPreviewModal, {
      summary: previewData,
      isCurrentActive: false,
      onClose: () => {},
      onApply: () => {},
    })
  );

  assert.ok(previewModalHtml.includes('Hi구독플러스 72'));
  assert.ok(previewModalHtml.includes('4개'));
  assert.ok(previewModalHtml.includes('48,000원')); // 월 프리드 지원금
  assert.ok(previewModalHtml.includes('160,000원')); // 월 내 돈 입금액
  assert.ok(previewModalHtml.includes('1,440만원')); // 120회 만기 모이는 돈
  assert.ok(previewModalHtml.includes('이 조건 선택'));
  assert.ok(previewModalHtml.includes('닫기'));
  assert.ok(!previewModalHtml.includes('상조'));
  assert.ok(!previewModalHtml.includes('웅진프리드'));
  assert.ok(!previewModalHtml.includes('하이프리드'));
});

test('4. himart-gguk2 ↔ quote-view 공유 컴포넌트 바이트 1:1 동기화 검증', () => {
  const root = process.cwd();
  const quoteViewRoot = path.resolve(root, '../quote-view');
  if (!fs.existsSync(quoteViewRoot)) return;

  for (const rel of [
    'src/components/PreedPromotionPopupModal.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/HybridProposalSection.tsx',
  ]) {
    const a = fs.readFileSync(path.join(root, rel), 'utf8');
    const b = fs.readFileSync(path.join(quoteViewRoot, rel), 'utf8');
    assert.equal(a, b, `${rel} 파일이 quote-view와 1:1 동일해야 함`);
  }
});
