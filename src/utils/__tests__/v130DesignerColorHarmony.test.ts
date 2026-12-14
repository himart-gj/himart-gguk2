import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  ALL_DESIGNER_POP_PALETTES,
  CURATED_POP_PALETTES,
  deriveDesignerMicroTokens,
  ensureHighlightOnAnchor,
  EXTENDED_ATELIER_PALETTES,
  getContrastRatio,
  harmonizePaletteAroundLockedSlots,
  hexToOklch,
  isDarkHexColor,
  oklchToHex,
  pickContextAwareDesignerPalette,
  PopColorConfig,
  sanitizeAndValidatePopPalette,
  synthesizePromptMoodPalette,
} from '../../pop/storePopPaletteAndTypo';
import { createDefaultStorePopSpec } from '../../pop/storePopStudioConfig';

test('v130 1: OKLCH 지각 색공간 왕복 변환 정밀도 및 sRGB 색역 안전 클리핑 검증', () => {
  const samples = ['#F6F4EE', '#1B4332', '#C8102E', '#1E3A8A', '#FACC15', '#101218', '#FFFFFF'];
  for (const hex of samples) {
    const lch = hexToOklch(hex);
    assert.ok(lch.l >= 0 && lch.l <= 1);
    const roundtrip = oklchToHex(lch.l, lch.c, lch.h);
    const rtLch = hexToOklch(roundtrip);
    assert.ok(
      Math.abs(lch.l - rtLch.l) < 0.015,
      `OKLCH lightness roundtrip drift too large for ${hex} -> ${roundtrip}`
    );
  }

  const clipped = oklchToHex(0.65, 0.36, 29);
  assert.match(clipped, /^#[0-9A-F]{6}$/);
});

test('v130 2: 44종 전체 디자이너 배색이 30% 구조 앵커(headerColor) 화이트·골드 가독성 및 60-30-10 기준을 통과해야 한다', () => {
  assert.equal(CURATED_POP_PALETTES.length, 32);
  assert.equal(EXTENDED_ATELIER_PALETTES.length, 12);
  assert.equal(ALL_DESIGNER_POP_PALETTES.length, 44);

  for (const pal of ALL_DESIGNER_POP_PALETTES) {
    const whiteOnHeader = getContrastRatio('#FFFFFF', pal.headerColor);
    const goldOnHeader = getContrastRatio('#FFE600', pal.headerColor);
    assert.ok(
      whiteOnHeader >= 4.5,
      `${pal.id} headerColor (${pal.headerColor}) must keep >= 4.5 contrast vs #FFFFFF (got ${whiteOnHeader.toFixed(2)})`
    );
    assert.ok(
      goldOnHeader >= 3.5,
      `${pal.id} headerColor (${pal.headerColor}) must keep >= 3.5 contrast vs #FFE600 (got ${goldOnHeader.toFixed(2)})`
    );

    const titleContrast = getContrastRatio(pal.titleColor, pal.bgColor);
    assert.ok(
      titleContrast >= 7.0,
      `${pal.id} titleColor contrast (${titleContrast.toFixed(2)}) must be >= 7.0`
    );

    const minPrice = isDarkHexColor(pal.cardColor) ? 6.0 : 4.5;
    const priceContrast = getContrastRatio(pal.priceColor, pal.cardColor);
    assert.ok(
      priceContrast >= minPrice,
      `${pal.id} priceColor contrast (${priceContrast.toFixed(2)}) must be >= ${minPrice}`
    );
  }
});

test('v130 3: 밝은 노랑 headerColor가 입력되어도 sanitizeAndValidatePopPalette와 ensureHighlightOnAnchor가 텍스트 증발을 차단해야 한다', () => {
  const brokenYellowHeader: PopColorConfig = {
    overrideEnabled: true,
    mood: 'stone',
    paletteId: 'broken_gold_head',
    paletteName: '밝은 노랑 헤더 오류 재현',
    bgColor: '#11141C',
    cardColor: '#191E2B',
    headerColor: '#FACC15',
    titleColor: '#F8FAFC',
    priceColor: '#FACC15',
    accentColor: '#EAB308',
    autoContrast: true,
    manualSlots: {},
  };

  const sanitized = sanitizeAndValidatePopPalette(brokenYellowHeader);
  assert.ok(
    getContrastRatio('#FFFFFF', sanitized.headerColor) >= 4.5,
    `Sanitized headerColor ${sanitized.headerColor} must have >= 4.5 contrast with white`
  );
  assert.ok(
    getContrastRatio('#FFE600', sanitized.headerColor) >= 3.5,
    `Sanitized headerColor ${sanitized.headerColor} must have >= 3.5 contrast with #FFE600`
  );

  const safeHighlight = ensureHighlightOnAnchor('#FACC15', '#FFE600');
  assert.ok(getContrastRatio(safeHighlight, '#FACC15') >= 7.0);
});

test('v130 4: 시안 조형·상품 문맥 인지형 AI 아트디렉터 추천(pickContextAwareDesignerPalette) 및 슬롯 잠금(🔒) 조화 검증', () => {
  const oledDarkPick = pickContextAwareDesignerPalette({
    category: 'general_single',
    tpl: 'limited',
    variant: 'E',
    productText: 'LG 올레드 evo 77형 OLED77C5 홈시네마',
    month: 11,
  });
  assert.equal(isDarkHexColor(oledDarkPick.bgColor), true, 'OLED dark spotlight stage should receive dark luxury palette');
  assert.ok(oledDarkPick.harmonyBadge && oledDarkPick.designerNote);

  const bespokeGalleryPick = pickContextAwareDesignerPalette({
    category: 'general_single',
    tpl: 'display',
    variant: 'C',
    productText: '삼성 비스포크 키친핏 새틴 베이지 냉장고',
    month: 4,
  });
  assert.equal(isDarkHexColor(bespokeGalleryPick.bgColor), false, 'Warranty frame Bespoke POP should receive light editorial palette');

  const lockedCurrent: PopColorConfig = {
    ...bespokeGalleryPick,
    headerColor: '#1428A0',
    lockedSlots: { headerColor: true },
  };
  const nextWithLock = pickContextAwareDesignerPalette({
    category: 'sub_single',
    tpl: 'everyday',
    variant: 'A',
    productText: '비스포크 AI 콤보 세탁건조기',
    current: lockedCurrent,
  });
  assert.equal(nextWithLock.headerColor, '#1428A0', 'Locked headerColor must stay 100% preserved');
  assert.ok(getContrastRatio(nextWithLock.titleColor, nextWithLock.bgColor) >= 7.0);
  assert.ok(getContrastRatio(nextWithLock.priceColor, nextWithLock.cardColor || '#FFFFFF') >= 4.5);

  const seongsu = synthesizePromptMoodPalette('성수 팝업 에디토리얼');
  assert.ok(seongsu.harmonyBadge);
  const customFree = synthesizePromptMoodPalette('차분한 북유럽 미술관 전시 포스터 분위기', lockedCurrent);
  assert.equal(customFree.headerColor, '#1428A0');
  assert.ok(getContrastRatio(customFree.priceColor, customFree.cardColor || '#FFFFFF') >= 4.5);

  const directHarmonized = harmonizePaletteAroundLockedSlots(seongsu, lockedCurrent);
  assert.equal(directHarmonized.headerColor, '#1428A0');
});

test('v130 5: StorePopArtboard 렌더링 시 월별 고정 오라(12월 황토색 잔상) 누수가 완전히 차단되고 팔레트 동적 오라가 적용되어야 한다', () => {
  const spec = createDefaultStorePopSpec();
  spec.month = 12;
  spec.primaryCategory = 'general_single';
  spec.tpl = 'everyday';
  spec.everydayVariant = 'A';
  spec.colorConfig = synthesizePromptMoodPalette('시원한 여름 아이스 블루 에어컨');

  const micro = deriveDesignerMicroTokens(spec.colorConfig);
  assert.notEqual(micro.auraCss, 'rgba(200,155,60,0.22)');

  const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(
    !html.includes('rgba(200,155,60,0.22)'),
    'Stale December yellow-brown aura must NOT leak into Cool Ice Cobalt palette!'
  );
  assert.ok(html.includes(micro.auraCss), 'Palette-derived dynamic aura must be rendered');
});
