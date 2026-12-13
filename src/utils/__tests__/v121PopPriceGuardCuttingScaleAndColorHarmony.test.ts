import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPARE_CATEGORY_PRESETS,
  createDefaultCompareBest3Fields,
  createDefaultEdgeCuttingFields,
  estimateCuttingBadgePhysicalCm,
} from '../../pop/storePopIspConfig';
import {
  CURATED_POP_PALETTES,
  getContrastRatio,
  hexToHslTuple,
  isDarkHexColor,
  pickAiShuffledPalette,
  PopColorConfig,
  sanitizeAndValidatePopPalette,
  synthesizePromptMoodPalette,
} from '../../pop/storePopPaletteAndTypo';
import {
  isValidHigherBasePrice,
  parseFlexibleKoreanPriceWon,
  STORE_POP_FORMAT_OPTIONS,
  stripPriceTokensFromSpecText,
} from '../../pop/storePopStudioConfig';
import { getAllowedFormatsForCategory } from '../../pop/storePopWizardConfig';
import { getArtboardNaturalDimensions } from '../../pop/StorePopArtboard';
import { createDefaultStorePopSpec } from '../../pop/storePopStudioConfig';

test('v121 Issue 1: 비교표 기본값·프리셋에 숨은 기준가(419/469/379만원)가 완전히 제거되어야 한다', () => {
  const defCmp = createDefaultCompareBest3Fields();
  for (const m of defCmp.models) {
    assert.equal(m.basePriceText || '', '', `${m.modelName} should have empty basePriceText`);
  }
  for (const preset of COMPARE_CATEGORY_PRESETS) {
    for (const m of preset.fields.models) {
      assert.equal(
        m.basePriceText || '',
        '',
        `Preset ${preset.id} model ${m.modelName} should have empty basePriceText`
      );
    }
  }
});

test('v121 Issue 1: 가격 파서 및 행사가 역전 차단 가드(isValidHigherBasePrice) 검증', () => {
  assert.equal(parseFlexibleKoreanPriceWon('419만원'), 4_190_000);
  assert.equal(parseFlexibleKoreanPriceWon('54.9만원'), 549_000);
  assert.equal(parseFlexibleKoreanPriceWon('3,740,000원'), 3_740_000);
  assert.equal(parseFlexibleKoreanPriceWon('374'), 3_740_000);
  assert.equal(parseFlexibleKoreanPriceWon('월 42,900원'), 42_900);

  // 기준가가 행사가보다 쌀 때(역전!) 반드시 false 반환
  assert.equal(isValidHigherBasePrice('419만원', '520만원'), false);
  assert.equal(isValidHigherBasePrice('374만원', '374만원'), false);
  assert.equal(isValidHigherBasePrice('289', '340'), false);
  assert.equal(isValidHigherBasePrice('', '374만원'), false);
  assert.equal(isValidHigherBasePrice('419만원', ''), false);

  // 기준가가 행사가보다 엄격히 높을 때만 true
  assert.equal(isValidHigherBasePrice('459만원', '374만원'), true);
  assert.equal(isValidHigherBasePrice('459', '374'), true);
  assert.equal(isValidHigherBasePrice('64,900원', '42,900원'), true);
});

test('v121 Issue 1: AI 스펙 텍스트에서 인터넷 최저가·출고가·가격 문구가 깨끗이 제거되고 용량/스펙은 보존되어야 한다', () => {
  const dirty =
    '세탁 25kg / 건조 20kg, 인터넷 최저가 289만원, 에너지 1등급, 출고가: 4,190,000원, 2100W 히트펌프';
  const cleaned = stripPriceTokensFromSpecText(dirty);
  assert.ok(!cleaned.includes('289'), `Price 289 should be stripped: ${cleaned}`);
  assert.ok(!cleaned.includes('4,190,000'), `Price 4,190,000 should be stripped: ${cleaned}`);
  assert.ok(!cleaned.includes('최저가'), `최저가 should be stripped: ${cleaned}`);
  assert.ok(cleaned.includes('세탁 25kg / 건조 20kg'));
  assert.ok(cleaned.includes('에너지 1등급'));
  assert.ok(cleaned.includes('2100W 히트펌프'));
});

test('v121 Issue 2: 커팅 POP 9종 출력 규격(초대형 1구·A4 2장분할·특대형 1구·대형 2구 포함) 및 실물 cm 배율 계산 검증', () => {
  const cutFormats = getAllowedFormatsForCategory('cutting', 'edge_cutting');
  const cutIds = cutFormats.map((f) => f.id);
  assert.deepEqual(cutIds, [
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

  for (const id of cutIds) {
    assert.ok(STORE_POP_FORMAT_OPTIONS.some((o) => o.id === id));
  }

  const defCut = createDefaultEdgeCuttingFields();
  assert.equal(defCut.badgeScalePct, 100);

  // 1-up 규격은 가로형(1188x840) 아트보드를 사용해 한 장 전체를 활용해야 한다
  const baseSpec = createDefaultStorePopSpec();
  const dimA41 = getArtboardNaturalDimensions({ ...baseSpec, fmt: 'CUTTING_A4_1UP' });
  assert.equal(dimA41.boardW, 1188);
  assert.equal(dimA41.boardH, 840);

  const dimA3Split = getArtboardNaturalDimensions({ ...baseSpec, fmt: 'CUTTING_A3_SPLIT_A4_2UP' });
  assert.equal(dimA3Split.boardW, 1188);
  assert.equal(dimA3Split.boardH, 840);

  const dimA42 = getArtboardNaturalDimensions({ ...baseSpec, fmt: 'CUTTING_A4_2UP' });
  assert.equal(dimA42.boardW, 840);
  assert.equal(dimA42.boardH, 1188);

  // 실물 cm 계산: 6분할 < 2분할 < A4 1구 < A3 1구 순으로 커지고, 배율(125%) 반영
  const cm6 = estimateCuttingBadgePhysicalCm('CUTTING_A4_6UP', '6up', 100, 100);
  const cm2 = estimateCuttingBadgePhysicalCm('CUTTING_A4_2UP', '2up', 100, 100);
  const cm1A4 = estimateCuttingBadgePhysicalCm('CUTTING_A4_1UP', '1up', 100, 100);
  const cm1A3 = estimateCuttingBadgePhysicalCm('CUTTING_A3_1UP', '1up', 100, 100);
  const cmScaled = estimateCuttingBadgePhysicalCm('CUTTING_A4_2UP', '2up', 125, 100);

  assert.ok(cm6.widthCm < cm2.widthCm);
  assert.ok(cm2.widthCm < cm1A4.widthCm);
  assert.ok(cm1A4.widthCm < cm1A3.widthCm);
  assert.ok(cmScaled.widthCm > cm2.widthCm);
});

test('v121 Issue 3: 32종 큐레이션 배색 전체가 60-30-10 리테일 조색 규율 및 명도대비 게이트를 통과해야 한다', () => {
  assert.equal(CURATED_POP_PALETTES.length, 32);

  for (const pal of CURATED_POP_PALETTES) {
    // 1) 대제목 AAA 가독성 (>= 7.0:1)
    const titleRatio = getContrastRatio(pal.titleColor, pal.bgColor);
    assert.ok(
      titleRatio >= 7.0,
      `${pal.id} title contrast ${titleRatio.toFixed(2)} should be >= 7.0`
    );

    // 2) 가격 포컬 명도대비 (라이트 >= 4.5:1, 다크 >= 6.0:1) & 형광연두 금지
    const cardDark = isDarkHexColor(pal.cardColor);
    const priceRatio = getContrastRatio(pal.priceColor, pal.cardColor);
    const minPriceRatio = cardDark ? 6.0 : 4.5;
    assert.ok(
      priceRatio >= minPriceRatio,
      `${pal.id} price contrast ${priceRatio.toFixed(2)} should be >= ${minPriceRatio}`
    );
    const [pH, pS] = hexToHslTuple(pal.priceColor);
    assert.ok(
      !(pH >= 66 && pH <= 155 && pS > 25),
      `${pal.id} priceColor ${pal.priceColor} should not be sickly green`
    );
  }

  // 기괴한 4색 충돌 + 형광연두 가격 + 고채도 민트 바탕이 들어와도 sanitizeAndValidatePopPalette가 즉시 정돈
  const uglyInput: PopColorConfig = {
    overrideEnabled: true,
    mood: 'pop_trend',
    paletteId: 'ugly_test',
    paletteName: '기괴한 조합 테스트',
    bgColor: '#67E8F9', // 과채도 형광 시안 바탕
    cardColor: '#EDE9FE', // 보라 카드
    headerColor: '#7C3AED', // 보라 헤더
    titleColor: '#94A3B8', // 안 보이는 회색 제목
    priceColor: '#BEF264', // 형광 연두 가격
    accentColor: '#10B981', // 제3색 에메랄드
    autoContrast: true,
    manualSlots: {},
  };
  const fixed = sanitizeAndValidatePopPalette(uglyInput);
  assert.equal(fixed.cardColor, '#FFFFFF');
  assert.ok(getContrastRatio(fixed.titleColor, fixed.bgColor) >= 7.0);
  assert.ok(getContrastRatio(fixed.priceColor, fixed.cardColor) >= 4.5);
  const [fixedPh] = hexToHslTuple(fixed.priceColor);
  assert.ok(!(fixedPh >= 66 && fixedPh <= 155));

  // 연속 셔플 시 직전 팔레트 중복 없이 순환
  let cur: PopColorConfig | undefined = undefined;
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    cur = pickAiShuffledPalette(cur, 'objet');
    seen.add(cur.paletteId);
  }
  assert.equal(seen.size, 6, '6 consecutive shuffles in 8-palette mood should yield 6 distinct palettes');

  // 프롬프트 시맨틱 조색도 게이트 통과
  const summer = synthesizePromptMoodPalette('시원한 여름 에어컨 느낌');
  assert.equal(summer.cardColor, '#FFFFFF');
  assert.ok(getContrastRatio(summer.priceColor, summer.cardColor) >= 4.5);
});

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import StorePopArtboard from '../../pop/StorePopArtboard';

test('v121 SSR Artboard: 비교표 행사가보다 낮은 기준가(419만원 vs 520만원)는 렌더링 HTML에 절대 노출되지 않아야 한다', () => {
  const spec = createDefaultStorePopSpec();
  spec.primaryCategory = 'compare';
  spec.tpl = 'compare_best3';
  spec.compareVariant = 'A';
  spec.compare.models[0].basePriceText = '419만원';
  spec.compare.models[0].salePriceText = '520만원';

  const htmlA = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(htmlA.includes('520만원'));
  assert.ok(!htmlA.includes('419만원'), 'Inverted basePrice 419만원 must NOT render in Variant A');

  spec.compareVariant = 'B';
  const htmlB = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(htmlB.includes('520만원'));
  assert.ok(!htmlB.includes('419만원'), 'Inverted basePrice 419만원 must NOT render in Variant B');

  // 반대로 기준가가 행사가보다 높을 때(590만원 > 520만원)만 정상 표시
  spec.compare.models[0].basePriceText = '590만원';
  const htmlValid = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(htmlValid.includes('590만원') && htmlValid.includes('520만원'));
});

test('v121 SSR Artboard: 커팅 POP 특대형 1구(CUTTING_A4_1UP)·대형 2구(CUTTING_A4_2UP) 및 130% 배율 렌더링 검증', () => {
  const spec = createDefaultStorePopSpec();
  spec.primaryCategory = 'cutting';
  spec.tpl = 'edge_cutting';
  spec.fmt = 'CUTTING_A4_1UP';
  spec.cutting.sheetGrid = '1up';
  spec.cutting.badgeScalePct = 130;

  const html1Up = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(html1Up.includes('scale(1.3)'), '130% scale transform must be applied');
  assert.ok(!html1Up.includes('cutting-sheet-guide-bar'), '1up mode should omit header guide bar for maximum sheet space');

  spec.fmt = 'CUTTING_A4_2UP';
  spec.cutting.sheetGrid = '2up';
  const html2Up = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(html2Up.includes('2분할'));

  const swText = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
  const mainText = fs.readFileSync(path.resolve('src/main.tsx'), 'utf-8');
  const swMatch = swText.match(/himart-shell-v(\d+)/);
  assert.ok(swMatch && Number(swMatch[1]) >= 121);
  const verNum = swMatch[1];
  assert.ok(swText.includes(`himart-data-v${verNum}`));
  assert.ok(mainText.includes(`APP_BUILD_VERSION = 'v${verNum}'`) && mainText.includes(`./sw.js?v=${verNum}`));
});
