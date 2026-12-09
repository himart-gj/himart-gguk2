import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  buildSubscriptionTermTotalsBreakdown,
  calculateSubscriptionSummary,
  createInitialState,
  getSubscriptionItemMonthlyFee,
} from '../../types/proposal';
import {
  decodeSharedQuoteToken,
  encodeCompactQuoteToken,
} from '../shareQuoteCodec';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('1. 36·60개월 혼합 및 약정원금 단독 품목에서도 원래의 월 구독료가 0원 누락 없이 정확히 산출·복원된다', async () => {
  const base = createInitialState('hybrid');
  base.generalItems = [
    {
      id: 'g1',
      category: 'TV',
      modelName: 'KQ85QD70AFXKR',
      quantity: 1,
      unitPrice: 3400000,
    },
  ];
  base.items = [
    {
      id: 's1',
      category: '냉장고',
      modelName: 'RF85DB9581APW',
      monthlyFee: 58000,
      period: 60,
      careService: '방문케어',
    },
    {
      id: 's2',
      category: '청소기',
      modelName: 'VS28D97045G',
      monthlyFee: 0,
      contractAmount: 1260000, // 36개월 × 월 35,000원
      period: 36,
      careService: '셀프케어',
    },
  ];
  base.hiPlusCounts = { hi72: 0, hi90: 2, hi108: 0 };
  base.selectedCardId = 'lotte';
  base.selectedCardTierId = 'lotte-30';
  base.generalPlans = [base];
  base.generalPlan1 = base;

  assert.equal(getSubscriptionItemMonthlyFee(base.items[1], 60), 35000);

  const summary = calculateSubscriptionSummary(base);
  assert.equal(summary.isMixedPeriod, true);
  assert.equal(summary.rawTotalBaseMonthly, 58000 + 35000);
  assert.equal(summary.phaseSegments.length, 2);
  assert.equal(summary.phaseSegments[0].rawBaseMonthly, 93000);
  assert.equal(summary.phaseSegments[1].rawBaseMonthly, 58000);

  const totals = buildSubscriptionTermTotalsBreakdown(summary);
  assert.equal(totals.isMixedPeriod, true);
  assert.equal(totals.preedTotalAccounts, 2);
  assert.equal(totals.phases[0].rawBaseMonthly, 93000);
  assert.equal(totals.phases[1].rawBaseMonthly, 58000);

  // 공유 링크 코덱 왕복 검증
  const token = await encodeCompactQuoteToken({
    v: 1,
    createdAt: '2026.12.09',
    customerName: '테스트',
    consultant: {
      storeName: '롯데하이마트 경기광주점',
      name: '상담사',
      roleTitle: '전문 상담사',
      phone: '010-0000-0000',
      greeting: '',
    },
    state: base,
  });
  
  const decoded = await decodeSharedQuoteToken(token);
  assert.ok(decoded, '공유 토큰 디코딩 성공');
  const decSummary = calculateSubscriptionSummary(decoded!.state);
  assert.equal(decSummary.isMixedPeriod, true);
  assert.equal(decSummary.rawTotalBaseMonthly, 93000);
  assert.equal(decSummary.phaseSegments[0].rawBaseMonthly, 93000);
  assert.equal(decSummary.phaseSegments[1].rawBaseMonthly, 58000);
});

test('2. 모든 제안서 및 고객 뷰어에서 원 구독료 비노출 가드가 제거되고 A4 원페이지·상조결합 직결 표기가 적용되어 있다', () => {
  const hybridSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/HybridProposalSection.tsx'),
    'utf-8'
  );
  const subPreviewSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ProposalPreviewSubAndHybrid.tsx'),
    'utf-8'
  );
  const customerSheetSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/CustomerProposalSheet.tsx'),
    'utf-8'
  );
  const customerViewSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/CustomerShareQuoteView.tsx'),
    'utf-8'
  );
  const complianceSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ProposalComplianceBlocks.tsx'),
    'utf-8'
  );

  for (const [name, src] of [
    ['HybridProposalSection.tsx', hybridSrc],
    ['ProposalPreviewSubAndHybrid.tsx', subPreviewSrc],
    ['CustomerProposalSheet.tsx', customerSheetSrc],
  ] as const) {
    assert.ok(
      src.includes('구간별 원래의 월 구독료'),
      `${name}에 혼합 약정 구간별 원래의 월 구독료 표시가 있어야 함`
    );
    assert.ok(
      src.includes('원래의 월 구독료'),
      `${name}에 단일 약정 원래의 월 구독료 표시가 있어야 함`
    );
    assert.ok(
      src.includes('웅진프리드 상조결합'),
      `${name}에 웅진프리드 상조결합 명시가 있어야 함`
    );
  }

  assert.ok(
    customerViewSrc.includes('id="customer-a4-paper"'),
    '고객 공유 뷰어가 단일 A4 원페이지 종이 컨테이너로 통합되어야 함'
  );
  assert.ok(
    complianceSrc.includes('[위 지원금 적용 조건] 웅진프리드라이프(상조·라이프케어)'),
    '프리드 환급 블록이 위 지원금 적용 조건임을 직결 안내해야 함'
  );
});

test('3. PWA 버전 3종(main.tsx · sw.js · MODIFICATION_MAP.md)이 v106으로 일치한다', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const swSrc = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const mapSrc = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');

  assert.ok(mainSrc.includes("APP_BUILD_VERSION = 'v106'"));
  assert.ok(mainSrc.includes('./sw.js?v=106'));
  assert.ok(swSrc.includes("himart-shell-v106"));
  assert.ok(swSrc.includes("himart-data-v106"));
  assert.ok(mapSrc.includes('v106 + quote-view v56'));
});
