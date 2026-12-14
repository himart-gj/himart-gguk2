import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  AI_DESIGN_CREATOR_PRESETS,
  buildDefaultExplainCanvasZones,
  buildNanoBananaDesignPrompt,
  NANO_BANANA_IMAGE_MODELS,
  purifyExteriorBackgroundAlpha,
  resolveCreatorRenderKindForCategory,
  resolveMasterTplForCreator,
  sampleCentralContrastPalette,
  traceAlphaSilhouetteToSvgPath,
} from '../../pop/storePopAiDesignCreator';
import {
  createDefaultStorePopSpec,
  CustomPopTemplateDef,
} from '../../pop/storePopStudioConfig';
import {
  doesCustomTemplateMatchCategory,
  getDesignsForPrimaryCategory,
  getMergedDesignsForPrimaryCategory,
} from '../../pop/storePopWizardConfig';

test('v128-1: 월 $40 Google AI Ultra 크레딧 보호를 위해 저단가 gemini-nano-banana-3를 1순위로 사용하고 고비용 pro 이미지 모델을 배제한다', () => {
  assert.equal(NANO_BANANA_IMAGE_MODELS[0], 'gemini-nano-banana-3');
  assert.equal(NANO_BANANA_IMAGE_MODELS[1], 'gemini-nano-banana-2.1');
  assert.equal(
    (NANO_BANANA_IMAGE_MODELS as readonly string[]).includes('gemini-3-pro-image'),
    false
  );
  assert.equal(
    (NANO_BANANA_IMAGE_MODELS as readonly string[]).includes('gemini-3-pro-image-preview'),
    false
  );

  assert.ok(
    AI_DESIGN_CREATOR_PRESETS.filter((p) => p.renderKind === 'main_poster').length >= 4
  );
  assert.ok(
    AI_DESIGN_CREATOR_PRESETS.filter((p) => p.renderKind === 'cutting_diecut').length >= 4
  );
  assert.ok(
    AI_DESIGN_CREATOR_PRESETS.filter((p) => p.renderKind === 'explain_canvas').length >= 4
  );
});

test('v128-2: 카테고리별 기본 창조 모드 매핑 및 한글 깨짐 원천 차단(ZERO text) 프롬프트 규율 검증', () => {
  assert.equal(resolveCreatorRenderKindForCategory('general_single'), 'main_poster');
  assert.equal(resolveCreatorRenderKindForCategory('sub_single'), 'main_poster');
  assert.equal(resolveCreatorRenderKindForCategory('general_set'), 'main_poster');
  assert.equal(resolveCreatorRenderKindForCategory('sub_set'), 'main_poster');
  assert.equal(resolveCreatorRenderKindForCategory('cutting'), 'cutting_diecut');
  assert.equal(resolveCreatorRenderKindForCategory('explain'), 'explain_canvas');

  assert.equal(resolveMasterTplForCreator('main_poster', 'sub_single'), 'everyday');
  assert.equal(resolveMasterTplForCreator('main_poster', 'sub_set'), 'package');
  assert.equal(resolveMasterTplForCreator('cutting_diecut', 'cutting'), 'edge_cutting');
  assert.equal(resolveMasterTplForCreator('explain_canvas', 'explain'), 'solution_exp');

  const cutPrompt = buildNanoBananaDesignPrompt({
    renderKind: 'cutting_diecut',
    category: 'cutting',
    userPrompt: '황금 왕관과 불꽃 날개 챔피언 배지',
  });
  assert.ok(cutPrompt.includes('DO NOT write any text'));
  assert.ok(cutPrompt.includes('transparent background'));

  const expDiePrompt = buildNanoBananaDesignPrompt({
    renderKind: 'explain_canvas',
    category: 'explain',
    userPrompt: '구름 말풍선 팝업 보드',
    isDieCutCanvas: true,
  });
  assert.ok(expDiePrompt.includes('ZERO text'));
  assert.ok(expDiePrompt.includes('die-cut contour'));
});

test('v128-3: purifyExteriorBackgroundAlpha가 네이티브 알파를 보존하고, 흰색·체커보드 외곽만 제거하며 내부 순백색 하이라이트는 100% 보호한다', () => {
  const w = 24;
  const h = 24;

  // 1) 네이티브 투명 배경
  const nativeRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 6; y < 18; y++) {
    for (let x = 6; x < 18; x++) {
      const idx = (y * w + x) * 4;
      nativeRgba[idx] = 230;
      nativeRgba[idx + 1] = 0;
      nativeRgba[idx + 2] = 18;
      nativeRgba[idx + 3] = 255;
    }
  }
  const resNative = purifyExteriorBackgroundAlpha(nativeRgba, w, h);
  assert.equal(resNative.hadNativeAlpha, true);
  assert.equal(resNative.cleanedRgba[(12 * w + 12) * 4 + 3], 255);
  assert.equal(resNative.cleanedRgba[3], 0);

  // 2) 외곽이 2색 체커보드이고 안쪽이 네이비 링 + 정중앙 순백색(#FFFFFF) 코어인 배지
  const checkerRgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isGrayCell = ((x >> 1) + (y >> 1)) % 2 === 1;
      const bgVal = isGrayCell ? 204 : 255;
      checkerRgba[idx] = bgVal;
      checkerRgba[idx + 1] = bgVal;
      checkerRgba[idx + 2] = bgVal;
      checkerRgba[idx + 3] = 255;

      if (x >= 5 && x <= 18 && y >= 5 && y <= 18) {
        checkerRgba[idx] = 15;
        checkerRgba[idx + 1] = 23;
        checkerRgba[idx + 2] = 42;
        checkerRgba[idx + 3] = 255;
      }
      if (x >= 9 && x <= 14 && y >= 9 && y <= 14) {
        checkerRgba[idx] = 255;
        checkerRgba[idx + 1] = 255;
        checkerRgba[idx + 2] = 255;
        checkerRgba[idx + 3] = 255;
      }
    }
  }

  const resChecker = purifyExteriorBackgroundAlpha(checkerRgba, w, h);
  assert.equal(resChecker.hadNativeAlpha, false);
  assert.equal(resChecker.cleanedRgba[3], 0);
  assert.equal(resChecker.cleanedRgba[((h - 1) * w + (w - 1)) * 4 + 3], 0);
  // 내부 네이비 링과 정중앙 순백색 코어는 절대 지워지지 않고 불투명(255) 유지
  assert.equal(resChecker.cleanedRgba[(6 * w + 6) * 4 + 3], 255);
  assert.equal(resChecker.cleanedRgba[(12 * w + 12) * 4 + 3], 255);
});

test('v128-4: traceAlphaSilhouetteToSvgPath가 비정형 왕관·날개 실루엣을 매끄러운 닫힌 2차 베지어(M ... Q ... Z) 가위 칼선으로 변환한다', () => {
  const gw = 64;
  const gh = 64;
  const alpha = new Uint8Array(gw * gh);

  for (let y = 18; y <= 48; y++) {
    for (let x = 18; x <= 46; x++) alpha[y * gw + x] = 255;
  }
  for (let y = 24; y <= 36; y++) {
    for (let x = 8; x < 18; x++) alpha[y * gw + x] = 255;
    for (let x = 47; x <= 56; x++) alpha[y * gw + x] = 255;
  }
  for (let y = 9; y < 18; y++) {
    for (let x = 27; x <= 37; x++) alpha[y * gw + x] = 255;
  }

  const traced = traceAlphaSilhouetteToSvgPath(alpha, gw, gh, 460, 368, 3);
  assert.ok(traced.cutlineSvgPath.startsWith('M '));
  assert.ok(traced.cutlineSvgPath.includes(' Q '));
  assert.ok(traced.cutlineSvgPath.endsWith(' Z'));
  assert.ok(traced.bounds.minX >= 0 && traced.bounds.maxX <= 460);
  assert.ok(traced.bounds.minY >= 0 && traced.bounds.maxY <= 368);
  assert.ok(traced.bounds.maxX - traced.bounds.minX > 280);

  const darkCenter = new Uint8ClampedArray(20 * 20 * 4);
  const lightCenter = new Uint8ClampedArray(20 * 20 * 4);
  for (let i = 0; i < 400; i++) {
    darkCenter[i * 4] = 18;
    darkCenter[i * 4 + 1] = 24;
    darkCenter[i * 4 + 2] = 48;
    darkCenter[i * 4 + 3] = 255;
    lightCenter[i * 4] = 250;
    lightCenter[i * 4 + 1] = 248;
    lightCenter[i * 4 + 2] = 242;
    lightCenter[i * 4 + 3] = 255;
  }
  assert.equal(sampleCentralContrastPalette(darkCenter, 20, 20).heroTextColor, '#FFE600');
  assert.equal(sampleCentralContrastPalette(lightCenter, 20, 20).heroTextColor, '#E60012');
});

test('v128-5: 1단계 시안 카탈로그 병합 및 3대 아트보드 렌더러(구독 메인 POP / 투명 다이컷 커팅 / 자유 캔버스 설명형) SSR 렌더링 검증', () => {
  const mockMainShared: CustomPopTemplateDef = {
    id: 'custom_ai_main_1',
    tpl: 'everyday',
    renderKind: 'main_poster',
    targetCategories: ['general_single', 'sub_single'],
    title: '블랙마블 골드아치 쇼룸',
    badge: '★ AI 창조',
    desc: '나노 바나나 AI 메인 시안',
    bgImageDataUrl: 'data:image/jpeg;base64,AA==',
    aspect: 0.707,
    zones: [
      { role: 'branchName', x: 0.08, y: 0.04, w: 0.84, h: 0.04, align: 'center', textColor: '#FACC15', maskBgColor: '' },
      { role: 'kicker', x: 0.15, y: 0.09, w: 0.7, h: 0.05, align: 'center', textColor: '#FFFFFF', maskBgColor: '' },
      { role: 'headline', x: 0.08, y: 0.15, w: 0.84, h: 0.12, align: 'center', textColor: '#FFFFFF', maskBgColor: '' },
      { role: 'modelInfo', x: 0.1, y: 0.28, w: 0.8, h: 0.06, align: 'center', textColor: '#E2E8F0', maskBgColor: '' },
      { role: 'productStage', x: 0.14, y: 0.35, w: 0.72, h: 0.36, align: 'center', textColor: '#FFFFFF', maskBgColor: '' },
      { role: 'basePrice', x: 0.15, y: 0.73, w: 0.7, h: 0.04, align: 'center', textColor: '#CBD5E1', maskBgColor: '' },
      { role: 'finalPrice', x: 0.1, y: 0.78, w: 0.8, h: 0.11, align: 'center', textColor: '#FACC15', maskBgColor: '' },
      { role: 'benefit', x: 0.08, y: 0.9, w: 0.84, h: 0.06, align: 'center', textColor: '#FFFFFF', maskBgColor: '' },
    ],
    maskSampleText: false,
    createdAt: 100,
  };
  const mockCutting: CustomPopTemplateDef = {
    id: 'custom_ai_cut_1',
    tpl: 'edge_cutting',
    renderKind: 'cutting_diecut',
    targetCategories: ['cutting'],
    title: '플레임 골드크라운 방패',
    badge: '★ AI 다이컷 ✂',
    desc: '투명 다이컷 + 자동 칼선',
    bgImageDataUrl: 'data:image/png;base64,AA==',
    aspect: 1.25,
    zones: [],
    cuttingMeta: {
      cutlineSvgPath: 'M 40 40 Q 230 10 420 40 Q 430 184 420 328 Q 230 355 40 328 Z',
      heroTextColor: '#FFE600',
      heroStrokeColor: '#0F172A',
    },
    maskSampleText: false,
    createdAt: 102,
  };
  const mockExplain: CustomPopTemplateDef = {
    id: 'custom_ai_exp_1',
    tpl: 'solution_exp',
    renderKind: 'explain_canvas',
    targetCategories: ['explain'],
    title: '팝업 윙 구름 다이컷 보드',
    badge: '★ AI 자유다이컷 ✂',
    desc: '자유 캔버스 다이컷 설명형',
    bgImageDataUrl: 'data:image/png;base64,AA==',
    aspect: 0.707,
    zones: [],
    explainMeta: {
      blockZones: buildDefaultExplainCanvasZones(4, true, 'sticker_white'),
      isDieCutCanvas: true,
      outerCutlinePath1000: 'M 80 80 Q 500 20 920 80 Q 960 500 920 920 Q 500 970 80 920 Z',
      defaultCardStyle: 'sticker_white',
    },
    maskSampleText: false,
    createdAt: 103,
  };

  const allCustom = [mockMainShared, mockCutting, mockExplain];

  // 내장 짝수 시안 규율 보존 + 커스텀 최상단 노출 검증
  const baseGen = getDesignsForPrimaryCategory('general_single');
  assert.equal(baseGen.length % 2, 0);
  const mergedSub = getMergedDesignsForPrimaryCategory('sub_single', allCustom);
  assert.equal(mergedSub[0].variant, 'custom_ai_main_1');
  assert.equal(doesCustomTemplateMatchCategory(mockExplain, 'explain'), true);

  // 1) 구독 단품 AI 메인 시안 렌더링 검증 (월 42,900원 & 60개월 표기)
  const subSpec = createDefaultStorePopSpec();
  subSpec.primaryCategory = 'sub_single';
  subSpec.singleSaleKind = 'sub';
  subSpec.tpl = 'everyday';
  subSpec.everydayVariant = 'custom_ai_main_1';
  subSpec.salesCalc.subPeriod = 60;
  subSpec.single.headline = '비스포크 AI 콤보 구독 특별전';
  subSpec.single.finalPrice = '42,900';
  const subHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: subSpec,
      customTemplates: allCustom,
    })
  );
  assert.ok(subHtml.includes('비스포크 AI 콤보 구독 특별전'));
  assert.ok(subHtml.includes('42,900'));

  // 2) 커팅 POP AI 투명 다이컷 + 자동 칼선 렌더링 검증
  const cutSpec = createDefaultStorePopSpec();
  cutSpec.primaryCategory = 'cutting';
  cutSpec.tpl = 'edge_cutting';
  cutSpec.cuttingVariant = 'custom_ai_cut_1';
  cutSpec.cutting.showCutLine = true;
  cutSpec.cutting.badges[0].mainTitle = '판매 1위 챔피언!';
  const cutHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: cutSpec,
      customTemplates: allCustom,
    })
  );
  assert.ok(cutHtml.includes('판매 1위') && cutHtml.includes('챔피언!'));
  assert.ok(cutHtml.includes('M 40 40 Q 230 10 420 40'));

  // 3) 설명형 POP AI 완전 자유 캔버스 다이컷 보드 렌더링 검증
  const expSpec = createDefaultStorePopSpec();
  expSpec.primaryCategory = 'explain';
  expSpec.tpl = 'solution_exp';
  expSpec.solutionVariant = 'custom_ai_exp_1';
  expSpec.solution.showDieCutLine = true;
  const expHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: expSpec,
      customTemplates: allCustom,
    })
  );
  assert.ok(expHtml.includes('M 80 80 Q 500 20 920 80'));
});
