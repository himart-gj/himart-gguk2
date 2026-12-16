import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PreedPromotionTriggerBanner } from '../../components/PreedPromotionPopupModal';
import { GeneralPriceWaterfallCard } from '../../components/ProposalComplianceBlocks';
import {
  LottePlanTopThreeStageBanner,
  LottePlanStoryWaterfallCard,
} from '../../components/LottePlanWoongjinBlocks';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  calcHeroPriceFontPx,
  createDefaultStorePopSpec,
  CustomPopTemplateDef,
  StorePopMasterKind,
} from '../../pop/storePopStudioConfig';

const ROOT = process.cwd();

async function runTests() {
  // 1. PreedPromotionTriggerBanner: 빨간 배경(#E60012) + 직원 제안서 vs 고객 URL 문구 분기 검증
  const subStaffHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'hiplus',
      onSelectCounts: () => {},
    })
  );
  assert.ok(subStaffHtml.includes('bg-[#E60012]'), '직원 구독 제안서 프로모션 버튼 빨간색 배경 필수');
  assert.ok(
    subStaffHtml.includes('Hi구독플러스 프로모션'),
    '앱 내 직원 구독 제안서에서는 기존 문구(Hi구독플러스 프로모션) 유지 필수'
  );
  assert.ok(
    !subStaffHtml.includes('클릭하여 프로모션 직접체험'),
    '앱 내 직원 구독 제안서에서는 고객 URL 전용 문구가 노출되면 안 됨'
  );

  const lotteStaffHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'woongjin',
      onSelectCounts: () => {},
      isCustomerViewer: false,
    })
  );
  assert.ok(lotteStaffHtml.includes('bg-[#E60012]'), '직원 플랜 제안서 프로모션 버튼 빨간색 배경 필수');
  assert.ok(
    lotteStaffHtml.includes('Hi웅진플랜 프로모션'),
    '앱 내 직원 플랜 제안서에서는 기존 문구(Hi웅진플랜 프로모션) 유지 필수'
  );

  const subCustomerUrlHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'hiplus',
      onSelectCounts: () => {},
      isCustomerViewer: true,
    })
  );
  assert.ok(subCustomerUrlHtml.includes('bg-[#E60012]'), '고객 URL 구독 프로모션 버튼 빨간색 배경 필수');
  assert.ok(
    subCustomerUrlHtml.includes('클릭하여 프로모션 직접체험'),
    '고객 URL 뷰어에서는 "클릭하여 프로모션 직접체험" 문구 노출 필수'
  );

  const lotteCustomerUrlHtml = renderToStaticMarkup(
    React.createElement(PreedPromotionTriggerBanner, {
      variant: 'woongjin',
      onSelectCounts: () => {},
      isCustomerViewer: true,
    })
  );
  assert.ok(lotteCustomerUrlHtml.includes('bg-[#E60012]'), '고객 URL 플랜 프로모션 버튼 빨간색 배경 필수');
  assert.ok(
    lotteCustomerUrlHtml.includes('클릭하여 프로모션 직접체험'),
    '고객 URL 플랜 뷰어에서도 "클릭하여 프로모션 직접체험" 문구 노출 필수'
  );

  // 2. 체감가 · 최종 혜택가 레드(#E60012) 강조 SSR 검증 (일반 워터폴 / 롯데플랜 3단 배너 & 스토리 워터폴)
  const sampleGeneralPlan = {
    generalItems: [{ id: 'g1', category: 'TV', modelName: 'KQ75QD80', quantity: 1, unitPrice: 5_000_000 }],
    instantDiscount: 300_000,
    autoTierCashback: false,
    manualTierCashback: 500_000,
    extraCashback: 0,
    earnedPoints: 100_000,
    pointUsed: 0,
    extraBenefits: [],
    generalHiPreedCounts: { gp72: 0, gp90: 0, gp108: 0 },
  };
  const generalWfHtml = renderToStaticMarkup(
    React.createElement(GeneralPriceWaterfallCard, {
      planData: sampleGeneralPlan,
    })
  );
  assert.ok(
    generalWfHtml.includes('text-[#E60012]') && generalWfHtml.includes('4,100,000'),
    '일반 제안서 최종 혜택가 기본 accentTone이 크림슨 레드(#E60012)로 렌더링되어야 함'
  );

  const sampleLotteState: any = {
    isLottePlanProposal: true,
    generalItems: [{ id: 'lp1', category: '비스포크 냉장고', modelName: 'RF85C9001AP', quantity: 1, unitPrice: 4_500_000 }],
    instantDiscounts: [{ id: 'lpd1', label: '즉시할인', amount: 300_000 }],
    cashbacks: [{ id: 'lpc1', label: '플랜 캐시백', amount: 550_000 }],
    pointBenefits: [],
    giftBenefits: [],
  };
  const lotteBannerHtml = renderToStaticMarkup(
    React.createElement(LottePlanTopThreeStageBanner, {
      state: sampleLotteState,
    })
  );
  assert.ok(
    lotteBannerHtml.includes('text-[#E60012]'),
    '롯데 플랜 상단 ③ 최종 혜택가 배너가 레드(#E60012)로 강조되어야 함'
  );

  const lotteWfHtml = renderToStaticMarkup(
    React.createElement(LottePlanStoryWaterfallCard, {
      planData: sampleLotteState,
    })
  );
  assert.ok(
    lotteWfHtml.includes('text-[#E60012]'),
    '롯데 플랜 워터폴 ③ 최종 혜택가 행이 레드(#E60012)로 강조되어야 함'
  );

  // 입력기 · 제안서 · 고객 뷰어 소스 코드 정적 검증
  const checkRedFiles = [
    'src/components/ControlPanel.tsx',
    'src/components/ControlPanelSubscriptionSection.tsx',
    'src/components/LottePlanCalcView.tsx',
    'src/components/ProposalPreview.tsx',
    'src/components/ProposalPreviewSubAndHybrid.tsx',
    'src/components/HybridProposalSection.tsx',
    'src/components/CustomerProposalSheet.tsx',
    'src/components/CustomerShareQuoteView.tsx',
  ];
  for (const rel of checkRedFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf-8');
    assert.ok(src.includes('#E60012'), `${rel} 내 체감가/최종혜택가 레드(#E60012) 강조 포함 필수`);
  }

  // 3. 매장 POP 전수 정밀 점검 수정 검증
  // 3-A. calcHeroPriceFontPx 7자리 이상 긴 가격 줄넘침 방어 스케일링 검증
  const px6 = calcHeroPriceFontPx('42,900', 120, 32);
  const px7 = calcHeroPriceFontPx('148,900', 120, 32);
  const px9 = calcHeroPriceFontPx('1,249,000', 120, 32);
  assert.ok(px7 < px6, '7자리 가격 문자열은 6자리보다 추가 축소되어야 함');
  assert.ok(px9 < px7, '8자리 이상 가격 문자열은 7자리보다 추가 축소되어 줄넘침을 방지해야 함');

  // 3-B. StorePopArtboardCustom에서 dock_hand(도킹·손글씨) AI 커스텀 시안 데이터 바인딩 검증
  const customDockTpl: CustomPopTemplateDef = {
    id: 'custom_dock_qa_test',
    title: '도킹 커스텀 시안 테스트',
    createdAt: Date.now(),
    tpl: 'dock_hand',
    badge: '★ AI 창조',
    desc: '도킹 커스텀 검증',
    renderKind: 'main_poster',
    aspect: 0.707,
    bgImageDataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
    maskSampleText: false,
    zones: [
      { role: 'kicker', x: 0.08, y: 0.08, w: 0.84, h: 0.06, align: 'center', textColor: '#111827', maskBgColor: '#FFFFFF' },
      { role: 'headline', x: 0.08, y: 0.16, w: 0.84, h: 0.14, align: 'center', textColor: '#111827', maskBgColor: '#FFFFFF' },
      { role: 'modelInfo', x: 0.08, y: 0.32, w: 0.84, h: 0.07, align: 'center', textColor: '#334155', maskBgColor: '#FFFFFF' },
      { role: 'productStage', x: 0.12, y: 0.4, w: 0.76, h: 0.28, align: 'center', textColor: '#111827', maskBgColor: '#FFFFFF' },
      { role: 'basePrice', x: 0.1, y: 0.7, w: 0.8, h: 0.06, align: 'center', textColor: '#64748B', maskBgColor: '#FFFFFF' },
      { role: 'finalPrice', x: 0.1, y: 0.77, w: 0.8, h: 0.12, align: 'center', textColor: '#E60012', maskBgColor: '#FFFFFF' },
      { role: 'benefit', x: 0.1, y: 0.9, w: 0.8, h: 0.06, align: 'center', textColor: '#334155', maskBgColor: '#FFFFFF' },
    ],
  };
  const dockSpec = createDefaultStorePopSpec();
  dockSpec.tpl = 'dock_hand';
  dockSpec.dockHandVariant = 'custom_dock_qa_test';
  dockSpec.single.headline = '';
  dockSpec.single.finalPrice = '';
  dockSpec.single.modelCode = '';
  dockSpec.dockHand.topTargetKicker = '전자가격표 밀착 특가';
  dockSpec.dockHand.featureOneLine = '비스포크 키친핏 도킹 혜택';
  dockSpec.dockHand.modelCode = 'RF85C9001AP';
  dockSpec.dockHand.listPrice = '349';
  dockSpec.dockHand.salePrice = '269';
  dockSpec.dockHand.cardBenefitNote = '제휴카드 즉시 캐시백 포함';

  const dockCustomHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: dockSpec,
      customTemplates: [customDockTpl],
    })
  );
  assert.ok(
    dockCustomHtml.includes('비스포크 키친핏 도킹 혜택') &&
      dockCustomHtml.includes('RF85C9001AP') &&
      dockCustomHtml.includes('269'),
    '도킹·손글씨(dock_hand) 모드에서 AI 커스텀 시안 선택 시 dockHand 입력값이 정확히 렌더링되어야 함'
  );

  // 3-C. 전 8대 POP 마스터 테마 SSR 무오류 렌더링 확인
  const allTpls: StorePopMasterKind[] = [
    'everyday',
    'limited',
    'package',
    'display',
    'dock_hand',
    'compare_best3',
    'edge_cutting',
    'solution_exp',
  ];
  for (const tpl of allTpls) {
    const sp = createDefaultStorePopSpec();
    sp.tpl = tpl;
    const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: sp }));
    assert.ok(html.length > 200, `${tpl} 아트보드 SSR 정상 렌더링 필수`);
  }

  // 3-D. 설명형 AI 커스텀 시안 숨김 ID 통일 및 중복 버튼 제거 정적 감사
  const explainPanelsSrc = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopExplainWizardPanels.tsx'),
    'utf-8'
  );
  assert.ok(
    explainPanelsSrc.includes('onDeleteDesignOption(ct.id)'),
    '설명형 커스텀 시안 삭제 ID가 ct.id로 통일되어야 함'
  );
  assert.equal(
    (explainPanelsSrc.match(/onClick=\{onOpenAiDesignCreator\}/g) || []).length,
    1,
    '설명형 1단계 패널 내 [AI로 새 시안 창조] 중복 버튼이 1개로 통합되어야 함'
  );

  const step12Src = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopWizardStep1And2.tsx'),
    'utf-8'
  );
  assert.equal(
    (step12Src.match(/onClick=\{onOpenAiDesignCreator\}/g) || []).length,
    1,
    '일반/구독/비교/커팅 1단계 패널 내 [AI로 새 시안 창조] 중복 버튼이 1개로 통합되어야 함'
  );

  const step35Src = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopWizardStep3To5.tsx'),
    'utf-8'
  );
  assert.ok(
    !step35Src.includes('출력 보관함에 담기 (현재'),
    '최종 단계 내 하단 스티키 바와 중복되던 [출력 보관함에 담기] 버튼 제거 확인'
  );
  assert.ok(
    !step35Src.includes('📐 시트 용지 분할 빠른 전환'),
    '커팅 2단계 하단의 3단계 중복 용지 분할 박스 제거 확인'
  );

  // 4. PWA v134+ 3자 동기화 검증
  const mainTsx = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const swJs = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const modMap = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');
  const verMatch = mainTsx.match(/APP_BUILD_VERSION\s*=\s*'v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 134, 'src/main.tsx >= v134 필수');
  const verNum = verMatch![1];
  assert.ok(mainTsx.includes(`./sw.js?v=${verNum}`), `src/main.tsx sw.js?v=${verNum} 필수`);
  assert.ok(
    swJs.includes(`'himart-shell-v${verNum}'`) && swJs.includes(`'himart-data-v${verNum}'`),
    `public/sw.js v${verNum} 필수`
  );
  assert.ok(modMap.includes('**v134 + quote-view v70**'), 'MODIFICATION_MAP.md v134 기록 필수');

  console.log('ALL v134 RED FEEL-PRICE, PROMO BANNER & STORE POP QA AUDIT TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
