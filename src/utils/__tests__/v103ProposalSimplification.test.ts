import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildSubscriptionTermTotalsBreakdown,
  calculateSubscriptionSummary,
  createInitialState,
  extractGeneralPlanData,
} from '../../types/proposal';

test('1. 36·60개월 혼합 구독(30985 실사 시나리오): 구간별 체감가·구독지원금 총액·제휴카드 총 혜택·최종 혜택가가 1원 단위로 정확히 산출된다', () => {
  const basePlan = createInitialState('hybrid').generalPlan1;
  const mixedPlan = extractGeneralPlanData({
    ...basePlan,
    items: [
      {
        id: 's1',
        category: '인덕션',
        modelName: 'NZ63DB607CF',
        monthlyFee: 27042,
        period: 36, // 원금 973,512원
        careService: '셀프케어',
      },
      {
        id: 's2',
        category: '비스포크 AI 콤보',
        modelName: 'WD25DB8995BZ',
        monthlyFee: 78171,
        period: 60, // 원금 4,690,260원
        careService: '방문케어',
      },
    ],
    selectedCardId: 'lotte',
    selectedCardTierId: 'lotte-30', // 월 -18,000원 * 60 = -1,080,000원
    subLotteBilling5p: true, // -50,000원
    subInstantDiscount: 100000, // -100,000원
    hiPlusCounts: { hi72: 0, hi90: 0, hi108: 4 }, // 월 -72,000원 * 60 = -4,320,000원
  } as any);

  const subSum = calculateSubscriptionSummary(mixedPlan);
  const totals = buildSubscriptionTermTotalsBreakdown(subSum);

  assert.equal(totals.isMixedPeriod, true);
  assert.equal(totals.totalPrincipal, 5663772);
  assert.equal(totals.subInstantDiscount, 100000);
  assert.equal(totals.subLotteBillingDiscount, 50000);
  assert.equal(totals.preedTermSupport, 4320000);
  assert.equal(totals.cardTermDiscount, 1080000);
  assert.equal(totals.finalTermNetTotal, 113772);

  // 1~36개월(월 12,713원 · 총 457,668원) 및 37~60개월(월 0원 +14,329원 입금 · 누적 +343,896원)
  assert.equal(totals.phases.length, 2);
  assert.equal(totals.phases[0].effectiveFinalMonthly, 12713);
  assert.equal(totals.phases[0].phasePaidTotal, 457668);
  assert.equal(totals.phases[1].effectiveFinalMonthly, 0);
  assert.equal(totals.phases[1].surplusFinalMonthly, 14329);
  assert.equal(totals.phases[1].phaseSurplusTotal, 343896);
});

test('2. UI 구조 검증: 36·60개월 구간 양옆 2열 배치, 원금~구독지원금~최종혜택가 단순화, 전 제안서 모델명 숨김 팝업 버튼 및 프리드 법적 고지 보존', () => {
  const complianceSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ProposalComplianceBlocks.tsx'),
    'utf8'
  );
  // 양옆 2열 고정 배치(grid-cols-2 mobile-keep-grid) 및 불필요 중복 문구 제거 확인
  assert.ok(complianceSrc.includes('grid-cols-2 mobile-keep-grid'));
  assert.ok(complianceSrc.includes('(-) 구독지원금 총액'));
  assert.ok(complianceSrc.includes('최종 혜택가'));
  assert.equal(
    complianceSrc.includes('구간별 총액 합산'),
    false,
    '불필요한 중간 합산 중복 행이 제거되어야 함'
  );

  // 프리드 필수 법적 고지(할부거래법 제24조 14일 청약철회, 제27조 50% 지급보증, 공정위 해약환급금 고시, 100% 환급) 보존 확인
  assert.ok(complianceSrc.includes('14일 이내 청약철회'));
  assert.ok(complianceSrc.includes('선수금 50%'));
  assert.ok(complianceSrc.includes('해약환급금'));
  assert.ok(complianceSrc.includes('100% 환급'));

  const freedGuideSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ProposalPreviewFreedGuide.tsx'),
    'utf8'
  );
  assert.ok(freedGuideSrc.includes('할부거래법 제27조'));
  assert.ok(freedGuideSrc.includes('14일 이내 청약철회'));

  // 전 제안서(일반, 구독, 혼합, 고객시트, 롯데플랜)에 모델명 숨김 팝업 컴포넌트가 연결되어 있는지 확인
  for (const relPath of [
    'src/components/ProposalPreview.tsx',
    'src/components/ProposalPreviewSubAndHybrid.tsx',
    'src/components/HybridProposalSection.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/LottePlanCalcView.tsx',
  ]) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.ok(
      content.includes('ProposalItemsPopupModal'),
      `${relPath}에 모델명 팝업 모달 컴포넌트가 연동되어야 함`
    );
  }
});
