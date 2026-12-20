import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  fetchCompareModelsSpecsWithAi,
  generateAiCopyForActivePop,
} from '../../pop/storePopAiAssistant';
import {
  buildCompanionCuttingFromCompare,
  CuttingBadgeItem,
  POP_PRIMARY_CATEGORIES,
} from '../../pop/storePopIspConfig';
import {
  createDefaultFreeTextBox,
  CURATED_POP_PALETTES,
  isMeaningfulPopValue,
  pickAiShuffledPalette,
  POP_FONT_CATALOG,
  synthesizePromptMoodPalette,
} from '../../pop/storePopPaletteAndTypo';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
} from '../../pop/storePopSalesCalcEngine';
import {
  createDefaultStorePopSpec,
  THEME_VARIANT_OPTIONS,
} from '../../pop/storePopStudioConfig';
import {
  getAllowedFormatsForCategory,
  getCategoryMeta,
  getManualColorSlotsForSpec,
  getOrderedTextFieldsForSpec,
  getWizardStepsForCategory,
} from '../../pop/storePopWizardConfig';

type CuttingTuple = [
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
];

test('1. 7대 대표 유형(일반·구독·세트·구독세트·비교표·커팅·설명형) 맞춤 단계 라우팅 및 TV 영상 출력 제외 검증', () => {
  assert.equal(POP_PRIMARY_CATEGORIES.length, 9, '9대 상단 대표 유형(3x3 대칭 그리드: 일반vs구독 비교 + 혼합 세트 모두 포함)이 정확히 구성되어야 함');

  for (const cat of ['general_single', 'sub_single', 'general_set', 'sub_set', 'hybrid_combo', 'mixed_set'] as const) {
    const steps = getWizardStepsForCategory(cat);
    assert.equal(steps.length, 5, `${cat}은 5단계(디자인→모델/가격→혜택→문구/글꼴→크기/출력)여야 함`);
    assert.equal(getCategoryMeta(cat).allowsTvVideoOutput, true);
  }

  // 비교표는 4단계(혜택 계산 단계 생략), TV 영상 출력 지원
  assert.equal(getWizardStepsForCategory('compare').length, 4);
  assert.equal(getCategoryMeta('compare').allowsTvVideoOutput, true);

  // 커팅 & 설명형(explain)은 3단계(모델·혜택 생략 -> 바로 문구/글꼴 입력), TV 영상 버튼 완전 미노출!
  assert.equal(getWizardStepsForCategory('cutting').length, 3);
  assert.equal(getCategoryMeta('cutting').allowsTvVideoOutput, false);
  const cutFmts = getAllowedFormatsForCategory('cutting', 'edge_cutting').map((f) => f.id);
  assert.deepEqual(cutFmts, [
    'CUTTING_A4_1UP',
    'CUTTING_A4_2UP',
    'CUTTING_A4_4UP',
    'CUTTING_A4_6UP',
    'CUTTING_A3_1UP',
    'CUTTING_A3_SPLIT_A4_2UP',
    'CUTTING_A3_2UP',
    'CUTTING_A3_4UP',
    'CUTTING_A3_6UP',
  ]);
  assert.ok(!cutFmts.includes('TV_16_9'));

  assert.equal(getWizardStepsForCategory('explain').length, 3);
  assert.equal(getCategoryMeta('explain').allowsTvVideoOutput, false);
  const expFmts = getAllowedFormatsForCategory('explain', 'solution_exp').map((f) => f.id);
  assert.ok(!expFmts.includes('TV_16_9'), '설명형 출력 크기에서 TV_16_9가 제외되어야 함');
});

test('2. AI 4대 감성 무드 + 한 줄 프롬프트 조색 & POP별 6슬롯 수동 색상 직결(무반응/강제 덮어쓰기 0%) 검증', () => {
  assert.ok(CURATED_POP_PALETTES.length >= 30, '4대 감성 무드 팔레트 풀(30종+)이 탑재되어야 함');
  const base = createDefaultStorePopSpec().colorConfig;

  for (const mood of ['stone', 'objet', 'impact', 'pop_trend'] as const) {
    const p1 = pickAiShuffledPalette(base, mood);
    assert.equal(p1.mood, mood);
    assert.equal(p1.overrideEnabled, true);
    assert.ok(p1.cardColor && p1.cardColor.startsWith('#'));
  }

  const promptPal = synthesizePromptMoodPalette('봄 벚꽃 웨딩 화사한 파스텔', base);
  assert.equal(promptPal.overrideEnabled, true);
  assert.deepEqual(promptPal.manualSlots || {}, {});

  // 수동으로 surfaceBg(cardColor)를 변경하고 manualSlots에 등록 시 POP 아트보드에 그대로 반영되는지 검증
  let spec = createDefaultStorePopSpec();
  spec = {
    ...spec,
    primaryCategory: 'general_single',
    tpl: 'everyday',
    colorConfig: {
      ...spec.colorConfig,
      overrideEnabled: true,
      bgColor: '#123456',
      cardColor: '#ABCDEF',
      titleColor: '#FEDCBA',
      priceColor: '#FF1155',
      manualSlots: {
        bgColor: true,
        cardColor: true,
        titleColor: true,
        priceColor: true,
      },
    },
  };
  const slots = getManualColorSlotsForSpec(spec);
  assert.equal(slots.length, 6, '모든 POP에 시안 맞춤형 6대 수동 색상 슬롯이 제공되어야 함');

  const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(html.toLowerCase().includes('#123456'), '수동 배경색 직결');
  assert.ok(html.toLowerCase().includes('#ff1155') || html.toLowerCase().includes('#fedcba'), '수동 텍스트/가격색 직결');
});

test('3. 하이마트 구독 36·60개월 전용 잠금 & 미입력/0원 항목 POP 미출력("즉시할인 0원" 완전 차단) 검증', () => {
  assert.equal(isMeaningfulPopValue(''), false);
  assert.equal(isMeaningfulPopValue('0'), false);
  assert.equal(isMeaningfulPopValue('0원'), false);
  assert.equal(isMeaningfulPopValue('즉시할인 0원'), false);
  assert.equal(isMeaningfulPopValue('L.POINT 0만'), false);
  assert.equal(isMeaningfulPopValue('0구좌'), false);
  assert.equal(isMeaningfulPopValue('249'), true);
  assert.equal(isMeaningfulPopValue('즉시할인 15만원'), true);

  const genRes = computeGeneralSingleOrSetResult({
    baseManRaw: '320',
    instantDiscManRaw: '0',
    multiSetDiscManRaw: '',
    extraPointManRaw: '0',
    manualCardCashbackManRaw: '0',
    autoTierCashback: false,
    customExtraDiscounts: [{ id: 'x1', label: '특별쿠폰', amountMan: '0' }],
  });
  assert.equal(genRes.autoBenefitLine, '', '모든 할인이 0원이면 혜택 문구가 빈 문자열이어야 함(0원 노출 금지)');

  const genResWithCustom = computeGeneralSingleOrSetResult({
    baseManRaw: '320',
    instantDiscManRaw: '20',
    extraPointManRaw: '0',
    manualCardCashbackManRaw: '15',
    autoTierCashback: false,
    customExtraDiscounts: [{ id: 'x1', label: '웨딩쿠폰', amountMan: '10' }],
  });
  assert.ok(genResWithCustom.autoBenefitLine.includes('즉시할인 -20만'));
  assert.ok(genResWithCustom.autoBenefitLine.includes('웨딩쿠폰 -10만'));
  assert.ok(!genResWithCustom.autoBenefitLine.includes('-0만') && !genResWithCustom.autoBenefitLine.includes(' 0만'));
  assert.ok(!genResWithCustom.autoBenefitLine.includes('0원'));

  // 구독은 36 / 60개월만 허용 (48을 넣더라도 60 또는 36으로 정규화됨)
  for (const period of [36, 60] as const) {
    const subRes = computeSingleSubscriptionResult({
      monthlyFeeRaw: '65000',
      period,
      cardId: 'lotte-special',
      cardTierId: 'none',
    });
    assert.equal(subRes.period, period);
    assert.ok(subRes.autoSubBenefitLine.includes(`${period}개월 구독`));
  }
  const normalized48 = computeSingleSubscriptionResult({
    monthlyFeeRaw: '65000',
    period: 48,
    cardId: 'none',
    cardTierId: 'none',
  });
  assert.ok(normalized48.period === 36 || normalized48.period === 60, '48개월 입력 시 36/60개월로 자동 잠금되어야 함');

  // 단품 POP에 0원 혜택 입력 시 SSR 마크업에 '0원' 미노출 검증
  let singleSpec = createDefaultStorePopSpec();
  singleSpec = {
    ...singleSpec,
    primaryCategory: 'general_single',
    tpl: 'everyday',
    single: {
      ...singleSpec.single,
      basePrice: '0',
      finalPrice: '249',
      benefit: '즉시할인 0원',
      saveOverride: '0원',
    },
  };
  const singleHtml = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: singleSpec }));
  assert.ok(!singleHtml.includes('즉시할인 0원'), 'POP 화면에 즉시할인 0원이 절대 찍히면 안 됨');
});

test('4. 비교표 6대 플래그십 시안(A~F) + AI 품목별 비교항목·스펙 자동 채움 + 커팅 1클릭 세트 복제 검증', async () => {
  assert.equal(THEME_VARIANT_OPTIONS.compare_best3.length, 6, '비교표 6대 시안(A~F)이 존재해야 함');

  let cmpSpec = createDefaultStorePopSpec();
  cmpSpec = {
    ...cmpSpec,
    primaryCategory: 'compare',
    tpl: 'compare_best3',
    compare: {
      ...cmpSpec.compare,
      models: cmpSpec.compare.models.map((m, idx) =>
        idx === 0
          ? { ...m, modelCode: 'KQ85QND85AFXKR' }
          : idx === 1
          ? { ...m, modelCode: 'OLED77C4KNA' }
          : { ...m, modelCode: '75C755' }
      ),
    },
  };

  const autoFilled = await fetchCompareModelsSpecsWithAi({
    compare: cmpSpec.compare,
    targetCount: 3,
  });
  assert.equal(autoFilled.ok, true);
  assert.equal(autoFilled.updatedCompare.specRowLabels.length, 5, '품목에 맞는 5대 핵심 비교항목 라벨이 자동 채워져야 함');
  assert.ok(autoFilled.updatedCompare.models.length >= 3);
  assert.equal(autoFilled.updatedCompare.models[0].specValues.length, 5, '각 모델별 5개 비교 스펙 값이 자동 채워져야 함');

  // 6가지 비교표 시안 모두 정상 렌더링 확인
  for (const v of ['A', 'B', 'C', 'D', 'E', 'F'] as const) {
    const next = {
      ...cmpSpec,
      compareVariant: v,
      compare: autoFilled.updatedCompare,
    };
    const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: next }));
    assert.ok(html.length > 1000, `비교표 시안 ${v} 렌더링 성공`);
  }

  // 비교표 1·2·3위 → 팝아트 커팅 POP 1클릭 복제 검증
  const syncedCutting = buildCompanionCuttingFromCompare(cmpSpec.compare);
  assert.ok(syncedCutting.badges.length >= 3);
  assert.equal(syncedCutting.badges[0].rankNum, 1);
});

test('5. 커팅 POP 10대 팝아트·기품 타이포 다이컷 컨투어 시안(네모 박스 폐기 · 글자 외곽선 변형 · 칸별 개별/1번 복사) 검증', () => {
  assert.equal(THEME_VARIANT_OPTIONS.edge_cutting.length, 10, '커팅 POP 10종 스타일(A~J)이 탑재되어야 함');

  let cutSpec = createDefaultStorePopSpec();
  cutSpec = {
    ...cutSpec,
    primaryCategory: 'cutting',
    tpl: 'edge_cutting',
    fmt: 'CUTTING_A4_4UP',
  };

  for (const v of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const) {
    const shortSpec = {
      ...cutSpec,
      cuttingVariant: v,
      cutting: {
        ...cutSpec.cutting,
        badges: cutSpec.cutting.badges.map((b, i) =>
          i === 0 ? { ...b, styleOverride: v, mainTitle: '특가!', subCopy: 'BEST' } : { ...b, styleOverride: v }
        ) as CuttingTuple,
      },
    };
    const longSpec = {
      ...cutSpec,
      cuttingVariant: v,
      cutting: {
        ...cutSpec.cutting,
        badges: cutSpec.cutting.badges.map((b, i) =>
          i === 0
            ? { ...b, styleOverride: v, mainTitle: '초특가 폭탄세일 대방출!', subCopy: '경기광주점 단독 한정수량' }
            : { ...b, styleOverride: v }
        ) as CuttingTuple,
      },
    };
    const shortHtml = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: shortSpec }));
    const longHtml = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: longSpec }));
    assert.ok(shortHtml.includes('<svg'), `커팅 시안 ${v} 순수 벡터 다이컷 SVG 포함`);
    assert.ok(shortHtml.includes('stroke-dasharray'), `커팅 시안 ${v} 외곽 가위 커팅 점선 컨투어 포함`);
    assert.notEqual(shortHtml, longHtml, `커팅 시안 ${v} 입력 글자 길이에 따라 컨투어 디자인 자체가 동적 변형되어야 함`);
  }

  // 1번 칸 전체 동일 복사(duplicate_first) 모드 검증
  const dupSpec = {
    ...cutSpec,
    fmt: 'CUTTING_A4_6UP' as const,
    cutting: {
      ...cutSpec.cutting,
      fillMode: 'duplicate_first' as const,
      badges: cutSpec.cutting.badges.map((b, i) =>
        i === 0 ? { ...b, mainTitle: '유일1번특가' } : b
      ) as CuttingTuple,
    },
  };
  const dupHtml = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: dupSpec }));
  const occurrences = dupHtml.split('유일1번특가').length - 1;
  assert.ok(occurrences >= 6, '1번 칸 동일 복사 모드 시 6칸 모두 1번 칸 타이틀로 채워져야 함');
});

test('6. 인기 글꼴 14종 · 섹터별 무제한 크기/굵기 해제 · AI 맞춤 문구 · 드래그 자유 텍스트 박스 · 구독 POP 무간섭 검증', async () => {
  assert.equal(POP_FONT_CATALOG.length, 14, '인기 한글·영문 서체 14종이 탑재되어야 함');

  let spec = createDefaultStorePopSpec();
  const baseFreeBox = createDefaultFreeTextBox(0);
  spec = {
    ...spec,
    primaryCategory: 'general_single',
    tpl: 'everyday',
    single: { ...spec.single, brandCat: '삼성 Neo QLED TV', modelCode: 'KQ85QND85', finalPrice: '389' },
    sectorStyles: {
      headline: {
        fontId: 'bagel_fat',
        sizePct: 240, // 기존 135% 상한 돌파 검증!
        weight: 900,
        color: '#E11D48',
      },
    },
    freeTextBoxes: [
      {
        ...baseFreeBox,
        text: '사은품 사운드바 증정!',
        fontId: 'gmarket',
        fontSizePx: 26,
        fontWeight: 800,
        color: '#FFFFFF',
        bgColor: '#E11D48',
        rotateDeg: -4,
      },
    ],
  };

  assert.ok(getOrderedTextFieldsForSpec(spec).length >= 5);
  const copyRes = await generateAiCopyForActivePop(spec);
  spec = copyRes.nextSpec;

  const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(html.includes('사은품 사운드바 증정!'), '자유 텍스트 박스가 POP 캔버스 위에 렌더링되어야 함');
  assert.ok(html.includes('Bagel Fat One'), '선택한 섹터 인기 글꼴이 적용되어야 함');

  // 기존 구독 POP 파일 0줄 변경(100% 무간섭) 검증
  const diffOut = execSync(
    'git diff HEAD -- src/pop/PopPrinterApp.tsx src/pop/PopCard.tsx src/pop/ImageScannerModal.tsx src/pop/excel.ts src/pop/types.ts',
    { encoding: 'utf-8' }
  );
  assert.equal(diffOut.trim(), '', '기존 구독 POP 파일은 단 1줄도 수정되지 않아야 함');
});
