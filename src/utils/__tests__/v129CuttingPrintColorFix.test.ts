import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import { applySectorStyleOverride } from '../../pop/storePopPaletteAndTypo';
import {
  createDefaultStorePopSpec,
  CustomPopTemplateDef,
  StorePopSpec,
} from '../../pop/storePopStudioConfig';

function extractSvgIdsAndUrlRefs(html: string): {
  allIds: string[];
  duplicateIds: string[];
  unresolvedRefs: string[];
} {
  const idMatches = Array.from(html.matchAll(/\bid="([^"]+)"/g)).map((m) => m[1]);
  const counts = new Map<string, number>();
  for (const id of idMatches) {
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  const duplicateIds = Array.from(counts.entries())
    .filter(([, cnt]) => cnt > 1)
    .map(([id]) => id);

  const idSet = new Set(idMatches);
  const urlRefs = Array.from(html.matchAll(/url\(#([^)"']+)\)/g)).map((m) => m[1]);
  const hrefRefs = Array.from(html.matchAll(/\bhref="#([^"]+)"/g)).map((m) => m[1]);
  const unresolvedRefs = [...urlRefs, ...hrefRefs].filter((ref) => !idSet.has(ref));

  return {
    allIds: idMatches,
    duplicateIds,
    unresolvedRefs,
  };
}

test('v129: 커팅 POP 화면 미리보기(.no-print) + 다중 인쇄 시트 동시 렌더링 시 SVG defs ID 중복이 0건이어야 한다', () => {
  const base = createDefaultStorePopSpec();
  const makeCutSpec = (rank: 1 | 2 | 3, styleCode: 'A' | 'C' | 'I' | 'J', title: string): StorePopSpec => ({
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
      showFoldGuide: true,
      badges: [
        {
          id: `b_${rank}_${styleCode}`,
          rankNum: rank,
          topKicker: `BEST ${rank}`,
          categoryLabel: '올인원 세탁건조기',
          mainTitle: title,
          subCopy: '후회 없는 선택',
          metricBig: '',
        },
      ],
    },
  });

  const liveSpec = makeCutSpec(1, 'A', '판매 1위');
  const printSheet1 = makeCutSpec(1, 'A', '판매 1위');
  const printSheet2 = makeCutSpec(2, 'A', '인기 2위');
  const printSheet3 = makeCutSpec(3, 'J', '강력 추천');

  const combinedHtml = renderToStaticMarkup(
    React.createElement(
      'div',
      null,
      React.createElement('div', { className: 'no-print' }, React.createElement(StorePopArtboard, { spec: liveSpec })),
      React.createElement(
        'div',
        { id: 'store-pop-print-mount' },
        React.createElement(StorePopArtboard, { spec: printSheet1 }),
        React.createElement(StorePopArtboard, { spec: printSheet2 }),
        React.createElement(StorePopArtboard, { spec: printSheet3 })
      )
    )
  );

  const { duplicateIds, unresolvedRefs } = extractSvgIdsAndUrlRefs(combinedHtml);
  assert.deepEqual(
    duplicateIds,
    [],
    `화면 미리보기와 인쇄 시트 간 중복된 SVG ID가 없어야 합니다: ${duplicateIds.join(', ')}`
  );
  assert.deepEqual(
    unresolvedRefs,
    [],
    `모든 url(#...) 및 href="#..." 참조가 유효한 defs ID와 매칭되어야 합니다: ${unresolvedRefs.join(', ')}`
  );

  // 2위 스카이블루(#38BDF8 / #2563EB) 및 3위 오렌지(#FB923C / #EA580C) 그라데이션 색상이 각각 독립 보존되는지 확인
  assert.ok(
    /#38BDF8|#2563EB/i.test(combinedHtml),
    '2위 배지의 블루 계열 그라데이션 색상이 보존되어야 합니다'
  );
  assert.ok(
    /#FB923C|#EA580C/i.test(combinedHtml),
    '3위 배지의 오렌지 계열 그라데이션 색상이 보존되어야 합니다'
  );
});

test('v129: AI 창조 투명 다이컷 커팅 시안(custom_*) 및 자유 다이컷 설명형(E~H) 동시 인쇄 시에도 SVG ID 중복이 0건이어야 한다', () => {
  const base = createDefaultStorePopSpec();
  const customCutTpl: CustomPopTemplateDef = {
    id: 'custom_ai_cut_v129',
    tpl: 'edge_cutting',
    title: 'AI 네온 썬더 배지',
    badge: 'AI 투명 다이컷',
    desc: 'AI 창조 커팅 배지',
    renderKind: 'cutting_diecut',
    targetCategories: ['cutting'],
    createdAt: 1700000000000,
    bgImageDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    aspect: 1,
    maskSampleText: false,
    zones: [],
    cuttingMeta: {
      cutlineSvgPath: 'M 40 40 L 420 40 L 420 320 L 40 320 Z',
      heroTextColor: '#FFE600',
      heroStrokeColor: '#0F172A',
      ribbonBgColor: '#0F172A',
      ribbonTextColor: '#FFFFFF',
    },
  };

  const customCutSpec: StorePopSpec = {
    ...base,
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
    cuttingVariant: 'custom_ai_cut_v129',
    fmt: 'CUTTING_A4_2UP',
    cutting: {
      ...base.cutting,
      sheetGrid: '2up',
      fillMode: 'individual',
    },
  };

  const diecutExplainSpec: StorePopSpec = {
    ...base,
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    solutionVariant: 'G',
    fmt: 'A4',
  };

  const combinedHtml = renderToStaticMarkup(
    React.createElement(
      'div',
      null,
      React.createElement(StorePopArtboard, {
        spec: customCutSpec,
        customTemplates: [customCutTpl],
      }),
      React.createElement(StorePopArtboard, {
        spec: customCutSpec,
        customTemplates: [customCutTpl],
      }),
      React.createElement(StorePopArtboard, { spec: diecutExplainSpec }),
      React.createElement(StorePopArtboard, { spec: diecutExplainSpec })
    )
  );

  const { duplicateIds, unresolvedRefs } = extractSvgIdsAndUrlRefs(combinedHtml);
  assert.deepEqual(duplicateIds, []);
  assert.deepEqual(unresolvedRefs, []);
});

test('v129: applySectorStyleOverride가 SVG text(fill 속성 보유)에서도 지정 글자색을 fill과 color에 동시 반영한다', () => {
  const styled = applySectorStyleOverride(
    { fontSize: '19px', fontWeight: 800, fill: '#FFFFFF' },
    { color: '#FFE600', fontId: 'cafe24_surround', weight: 900 }
  );
  assert.equal(styled.color, '#FFE600');
  assert.equal(styled.fill, '#FFE600');
});
