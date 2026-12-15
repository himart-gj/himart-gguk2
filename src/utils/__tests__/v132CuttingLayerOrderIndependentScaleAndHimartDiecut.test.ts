import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  parseRankGiantTokens,
  resolveApplianceIconKind,
} from '../../pop/StorePopCuttingApplianceIcons';
import {
  applyCuttingBadgePatchWithScope,
  DEFAULT_CUTTING_LAYER_ORDER,
  normalizeCuttingLayerOrder,
  resetCuttingBadgeTransform,
  resolveCuttingBadgeMetrics,
  shiftCuttingLayerOrder,
  syncCuttingBadgeStyleToAll,
} from '../../pop/storePopIspConfig';
import {
  createDefaultStorePopSpec,
  CustomPopTemplateDef,
  StorePopSpec,
} from '../../pop/storePopStudioConfig';

test('v132 요구사항 1: 커팅 POP 메인·서브글자·아이콘 레이어 순서(맨앞/앞으로/뒤로/맨뒤) 변경 및 칼선 최하단 무결성 검증', () => {
  // 1) 레이어 순서 순열 연산 검증
  const baseOrder = normalizeCuttingLayerOrder(undefined);
  assert.deepEqual(baseOrder, [...DEFAULT_CUTTING_LAYER_ORDER]); // ['decor', 'bottomSub', 'topSub', 'main']

  const mainToBack = shiftCuttingLayerOrder(baseOrder, 'main', 'back');
  assert.deepEqual(mainToBack, ['main', 'decor', 'bottomSub', 'topSub']);

  const mainForward = shiftCuttingLayerOrder(mainToBack, 'main', 'forward');
  assert.deepEqual(mainForward, ['decor', 'main', 'bottomSub', 'topSub']);

  const topToFront = shiftCuttingLayerOrder(mainForward, 'topSub', 'front');
  assert.deepEqual(topToFront, ['decor', 'main', 'bottomSub', 'topSub']);

  const topBackward = shiftCuttingLayerOrder(topToFront, 'topSub', 'backward');
  assert.deepEqual(topBackward, ['decor', 'main', 'topSub', 'bottomSub']);

  const mainToFront = shiftCuttingLayerOrder(topBackward, 'main', 'front');
  assert.deepEqual(mainToFront, ['decor', 'topSub', 'bottomSub', 'main']);

  // 2) 실제 SVG DOM 렌더링 시 전경 레이어(<g data-cut-layer="...">) 순서 역전 및 칼선 최하단 보호 검증
  const base = createDefaultStorePopSpec();
  const makeOrderSpec = (order: typeof mainToBack, styleCode: 'A' | 'E' = 'E'): StorePopSpec => ({
    ...base,
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
    cuttingVariant: styleCode,
    fmt: 'CUTTING_A4_1UP',
    cutting: {
      ...base.cutting,
      sheetGrid: '1up',
      fillMode: 'individual',
      showCutLine: true,
      badges: [
        {
          id: 'b_z_test',
          rankNum: 1,
          topKicker: 'BEST 1',
          categoryLabel: '프리미엄 냉장고',
          mainTitle: '냉장고',
          subCopy: '판매 1위!',
          metricBig: 'BEST 1',
          applianceIcon: 'fridge_4door',
          layerOrder: order,
          layerOffsets: {
            main: { x: 24, y: -12 },
            topSub: { x: -18, y: 10 },
            bottomSub: { x: 8, y: 14 },
            decor: { x: -14, y: -8 },
          },
        },
      ],
    },
  });

  const htmlDefault = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: makeOrderSpec(['decor', 'bottomSub', 'topSub', 'main']),
    })
  );
  const htmlReversed = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: makeOrderSpec(['main', 'topSub', 'bottomSub', 'decor']),
    })
  );

  // 기본 순서에서는 decor < bottomSub < topSub < main 순으로 마운트됨 (main이 맨앞)
  assert.ok(
    htmlDefault.indexOf('data-cut-layer="decor"') < htmlDefault.indexOf('data-cut-layer="bottomSub"') &&
      htmlDefault.indexOf('data-cut-layer="bottomSub"') < htmlDefault.indexOf('data-cut-layer="topSub"') &&
      htmlDefault.indexOf('data-cut-layer="topSub"') < htmlDefault.indexOf('data-cut-layer="main"'),
    '기본 Z-Order에서는 main 레이어가 SVG 최상단(맨앞)에 위치해야 함'
  );

  // 역전 순서에서는 main < topSub < bottomSub < decor 순으로 마운트됨 (main이 맨뒤, decor가 맨앞)
  assert.ok(
    htmlReversed.indexOf('data-cut-layer="main"') < htmlReversed.indexOf('data-cut-layer="topSub"') &&
      htmlReversed.indexOf('data-cut-layer="topSub"') < htmlReversed.indexOf('data-cut-layer="bottomSub"') &&
      htmlReversed.indexOf('data-cut-layer="bottomSub"') < htmlReversed.indexOf('data-cut-layer="decor"'),
    '맨뒤/맨앞 변경 시 SVG DOM 전경 레이어 순서가 즉시 역전되어야 함'
  );

  // 어떤 레이어를 맨뒤로 보내더라도 가위 점선(stroke-dasharray="10 8")과 흰색 스티커 여백은 전경 레이어보다 반드시 먼저(최하단) 렌더링됨
  const firstCutlineIdx = htmlReversed.indexOf('stroke-dasharray="10 8"');
  const firstFgLayerIdx = htmlReversed.indexOf('data-cut-layer="main"');
  assert.ok(
    firstCutlineIdx > 0 && firstCutlineIdx < firstFgLayerIdx,
    '칼선(cutline)은 어떤 Z-Order 변경에도 전경 글자 레이어보다 항상 아래(최하단)에 고정되어야 함'
  );

  // 개별 레이어 X/Y 오프셋이 SVG translate에 정확히 반영됨
  assert.ok(htmlReversed.includes('translate(24, -12)'), '메인글자 위치 오프셋 반영');
  assert.ok(htmlReversed.includes('translate(-18, 10)'), '상단 서브글자 위치 오프셋 반영');
  assert.ok(htmlReversed.includes('translate(8, 14)'), '하단 서브글자 위치 오프셋 반영');
});

test('v132 요구사항 2: 6개 1세트 배지 중 1개의 크기·글자배율을 조절해도 나머지 5개는 절대 같이 바뀌지 않고 독립 유지됨', () => {
  const spec = createDefaultStorePopSpec();
  spec.primaryCategory = 'cutting';
  spec.hubMenu = 'edge_cutting';
  spec.tpl = 'edge_cutting';
  spec.fmt = 'CUTTING_A3_6UP';
  spec.cutting.sheetGrid = '6up';

  // 다른 카테고리에서 만졌던 전역 sectorStyles 잔재가 있어도 커팅 6배지를 오염시키지 않는지 동시 검증
  spec.sectorStyles = {
    headline: { sizePct: 240, color: '#00FF00' },
    kicker: { sizePct: 210 },
    subhead: { sizePct: 190 },
  };

  // 2번 배지(index 1)만 138% 확대 + 메인글자 150% + 상단서브 130% 개별 패치 (기본 editScope='slot')
  spec.cutting = applyCuttingBadgePatchWithScope(spec.cutting, 1, {
    scalePct: 138,
    mainFontScale: 1.5,
    topSubFontScale: 1.3,
  });

  // 데이터 레벨 검증: 2번만 138%, 나머지 0·2·3·4·5번은 모두 100% 유지!
  spec.cutting.badges.forEach((b, idx) => {
    const m = resolveCuttingBadgeMetrics(b, spec.cutting);
    if (idx === 1) {
      assert.equal(m.scalePct, 138);
      assert.equal(m.badgeScale, 1.38);
      assert.equal(m.mainFontScale, 1.5);
      assert.equal(m.topSubFontScale, 1.3);
    } else {
      assert.equal(m.scalePct, 100, `${idx + 1}번 배지는 100% 그대로 유지되어야 함`);
      assert.equal(m.badgeScale, 1, `${idx + 1}번 배지 스케일은 1.0 그대로 유지되어야 함`);
      assert.equal(m.mainFontScale, 1, `${idx + 1}번 배지 메인글자 배율은 1.0 유지`);
    }
  });

  // SSR 렌더링 검증: data-cutting-slot="1" 에만 scale(1.38)이 걸리고 나머지 5개 슬롯에는 scale(1.38)이 없어야 함
  const html6Up = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  const scaleMatches = html6Up.match(/scale\(1\.38\)/g) || [];
  assert.equal(
    scaleMatches.length,
    1,
    '6개 세트 중 오직 선택한 2번 배지 1개에만 scale(1.38)이 적용되어야 함'
  );
  assert.ok(
    !html6Up.includes('#00FF00'),
    '전역 sectorStyles 색상이 커팅 배지들을 일괄 오염시키면 안 됨'
  );

  // 원클릭 전체 동기화(syncCuttingBadgeStyleToAll) 시: 크기·배율만 전체 동기화되고 각 배지의 고유 문구·순위는 100% 보존됨
  const origTitles = spec.cutting.badges.map((b) => b.mainTitle);
  const origRanks = spec.cutting.badges.map((b) => b.rankNum);
  const synced = syncCuttingBadgeStyleToAll(spec.cutting, 1);
  synced.badges.forEach((b, idx) => {
    assert.equal(b.scalePct, 138);
    assert.equal(b.mainFontScale, 1.5);
    assert.equal(b.mainTitle, origTitles[idx], `${idx + 1}번 고유 메인 문구가 덮어써지면 안 됨`);
    assert.equal(b.rankNum, origRanks[idx], `${idx + 1}번 고유 순위가 덮어써지면 안 됨`);
  });

  // 개별 초기화(resetCuttingBadgeTransform) 검증
  const resetItem = resetCuttingBadgeTransform(synced.badges[1]);
  assert.equal(resetItem.scalePct, 100);
  assert.equal(resetItem.mainFontScale, 1);
  assert.equal(resetItem.mainTitle, origTitles[1]);
});

test('v132 요구사항 3: 참고 이미지(하이마트 본사 실물 커팅 갤러리) 스타일 자이언트 순위·가전 일러스트·숨은추천 태그·AI 커스텀 레이어 호환 검증', () => {
  // 1) 비대칭 자이언트 순위 파서 검증 ('판매 1위', '판매2위', '인기 3위')
  const r1 = parseRankGiantTokens('판매 1위');
  assert.equal(r1.isRankPattern, true);
  assert.equal(r1.prefix, '판매');
  assert.equal(r1.giantNum, '1');
  assert.equal(r1.suffix, '위');

  const r2 = parseRankGiantTokens('인기3위!');
  assert.equal(r2.isRankPattern, true);
  assert.equal(r2.prefix, '인기');
  assert.equal(r2.giantNum, '3');
  assert.equal(r2.suffix, '위!');

  const nonRank = parseRankGiantTokens('숨은 추천 상품');
  assert.equal(nonRank.isRankPattern, false);

  // 2) 품목별 가전 일러스트 자동 매칭 검증
  assert.equal(resolveApplianceIconKind('auto', '프리미엄 에어컨', '무풍특가'), 'aircon_tower');
  assert.equal(resolveApplianceIconKind('auto', '', 'Mini LED'), 'tv_miniled');
  assert.equal(resolveApplianceIconKind('auto', '김치냉장고', '꾸준한 인기'), 'kimchi_fridge');
  assert.equal(resolveApplianceIconKind('auto', '양문형 냉장고', '판매 1위'), 'fridge_4door');
  assert.equal(resolveApplianceIconKind('auto', '전기밥솥', '판매 1위'), 'rice_cooker');
  assert.equal(resolveApplianceIconKind('auto', '공기청정기', '판매 1위'), 'air_purifier');
  assert.equal(resolveApplianceIconKind('auto', '로봇청소기', '판매 1위'), 'robot_vac');
  assert.equal(resolveApplianceIconKind('auto', '올인원 세탁건조기', '판매 1위'), 'washer_dryer');

  // 3) 10종 리마스터 스타일(A~J) 및 AI typo_only 시안에서 모두 Z-Order 레이어 태그와 SVG ID 무결성 유지 확인
  const base = createDefaultStorePopSpec();
  for (const v of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const) {
    const sp: StorePopSpec = {
      ...base,
      primaryCategory: 'cutting',
      hubMenu: 'edge_cutting',
      tpl: 'edge_cutting',
      cuttingVariant: v,
      fmt: 'CUTTING_A4_1UP',
      cutting: {
        ...base.cutting,
        sheetGrid: '1up',
        badges: [
          {
            id: `v132_${v}`,
            rankNum: 1,
            topKicker: '놓치기 아쉬운',
            categoryLabel: '전기밥솥',
            mainTitle: v === 'D' ? '숨은 추천 상품' : '판매 1위',
            subCopy: '알아보면 더 좋은 가성비·기능·혜택',
            metricBig: 'BEST 1',
            styleOverride: v,
          },
        ],
      },
    };
    const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: sp }));
    assert.ok(html.includes('data-cut-layer="main"'), `스타일 ${v} main 레이어 존재`);
    assert.ok(html.includes('stroke-dasharray="10 8"'), `스타일 ${v} 외곽 오림 칼선 존재`);
  }

  // AI typo_only 커스텀 시안에서도 레이어 순서 변경 정상 작동 확인
  const typoTpl: CustomPopTemplateDef = {
    id: 'custom_v132_typo',
    tpl: 'edge_cutting',
    renderKind: 'cutting_diecut',
    targetCategories: ['cutting'],
    title: '순수 타이포 컷팅',
    badge: '순수글자',
    desc: '배경 없는 순수 글자 컷팅',
    bgImageDataUrl: '',
    aspect: 1,
    zones: [],
    maskSampleText: false,
    createdAt: 1700000000000,
    cuttingMeta: {
      cutlineSvgPath: '',
      cuttingMode: 'typo_only',
      typoRecipe: {
        fontId: 'cafe24_surround',
        kineticStyle: 'slant_dynamic',
        extrudeStyle: 'deep_3d',
        extrudeDx: 5,
        extrudeDy: 8,
        stickerMarginPx: 38,
        outerKeylinePx: 15,
        innerHighlightStrokePx: 3,
        heroFillStart: '#E60012',
        heroFillEnd: '#FF4D5E',
        keylineColor: '#0F172A',
        extrudeColor: '#090D16',
        innerStrokeColor: '#FFFFFF',
        stickerMarginColor: '#FFFFFF',
        ribbonStyle: 'solid_pill',
        ribbonBgColor: '#0F172A',
        ribbonTextColor: '#FFFFFF',
        accentColor: '#FACC15',
        microOrnament: 'crown_tip',
        defaultTiltDeg: -4,
      },
    },
  };
  const customSpec: StorePopSpec = {
    ...base,
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
    cuttingVariant: 'custom_v132_typo',
    fmt: 'CUTTING_A4_1UP',
    cutting: {
      ...base.cutting,
      sheetGrid: '1up',
      badges: [
        {
          ...base.cutting.badges[0],
          styleOverride: 'custom_v132_typo',
          layerOrder: ['main', 'decor', 'bottomSub', 'topSub'],
        },
      ],
    },
  };
  const customHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, { spec: customSpec, customTemplates: [typoTpl] })
  );
  assert.ok(
    customHtml.indexOf('data-cut-layer="main"') < customHtml.indexOf('data-cut-layer="topSub"'),
    'AI 순수 글자 컷팅(typo_only)에서도 Z-Order 변경이 그대로 반영되어야 함'
  );
});

test('v132 PWA 3종 버전 동기화(v132) 확인', () => {
  const swText = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
  const mainText = fs.readFileSync(path.resolve('src/main.tsx'), 'utf-8');
  const mapText = fs.readFileSync(path.resolve('MODIFICATION_MAP.md'), 'utf-8');

  const verMatch = mainText.match(/APP_BUILD_VERSION\s*=\s*'v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 132, 'APP_BUILD_VERSION >= v132');
  const verNum = verMatch![1];
  assert.ok(swText.includes(`CACHE_NAME = 'himart-shell-v${verNum}'`));
  assert.ok(swText.includes(`DATA_CACHE_NAME = 'himart-data-v${verNum}'`));
  assert.ok(mainText.includes(`./sw.js?v=${verNum}`));
  assert.ok(mapText.includes('| **v132** |'));
});
