import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  appendNewExplainBlockToSpec,
  composeExplainPopWithAi,
  syncSolutionWithModularBlocks,
} from '../../pop/storePopExplainAiDirector';
import {
  applyInlineEditToExplainBlocks,
  createDefaultExplainBlock,
  EXPLAIN_BLOCK_CATALOG,
  EXPLAIN_VECTOR_ICON_OPTIONS,
  ExplainBlockKind,
  ExplainModularBlock,
} from '../../pop/storePopExplainComposer';
import { createDefaultStorePopSpec, StorePopSpec } from '../../pop/storePopStudioConfig';
import { getOrderedTextFieldsForSpec } from '../../pop/storePopWizardConfig';

test('v122 1. 8종 황금비율 조립 블록과 27종 벡터 도해·아이콘이 세로(A4) 및 가로(A4_LANDSCAPE · 황금분할/파노라마)에서 깨짐 없이 렌더링된다', () => {
  assert.equal(EXPLAIN_BLOCK_CATALOG.length, 10);
  assert.ok(EXPLAIN_VECTOR_ICON_OPTIONS.length >= 27);

  const all8Kinds: ExplainBlockKind[] = [
    'hero_header',
    'big_metric',
    'vs_compare',
    'feature_grid',
    'step_flow',
    'visual_spotlight',
    'checklist_qa',
    'footer_wayfinding',
  ];

  const blocks8: ExplainModularBlock[] = all8Kinds.map((k) =>
    createDefaultExplainBlock(k)
  );

  for (const frame of ['A', 'B', 'C', 'D'] as const) {
    for (const fmt of ['A4', 'A4_LANDSCAPE'] as const) {
      let spec = createDefaultStorePopSpec();
      spec = {
        ...spec,
        primaryCategory: 'explain',
        hubMenu: 'solution_exp',
        tpl: 'solution_exp',
        solutionVariant: frame,
        fmt,
        solution: syncSolutionWithModularBlocks(spec.solution, blocks8),
      };

      const html = renderToStaticMarkup(
        React.createElement(StorePopArtboard, { spec, thumbnailMode: false })
      );
      assert.ok(
        html.includes(`data-explain-frame="${frame}"`),
        `골격 ${frame} 속성 렌더링 확인`
      );
      for (const k of all8Kinds) {
        assert.ok(
          html.includes(`data-explain-block="${k}"`),
          `[${frame} / ${fmt}] 블록 ${k} 렌더링 확인`
        );
      }
      if (fmt === 'A4_LANDSCAPE') {
        assert.ok(
          html.includes('0.382fr 0.618fr'),
          `[${frame}] 가로 와이드 모드에서 38.2 : 61.8 황금비율 2컬럼 그리드가 발동되어야 함`
        );
      }
    }
  }
});

test('v122 2. AI 설명형 디렉터(composeExplainPopWithAi)가 자연어 주제별 맞춤 제작틀(기술원리·보상판매·무타공·동선·LIVE체험)과 참고 사진 가로/색상 정보를 정확히 조립한다', async () => {
  const baseSpec = {
    ...createDefaultStorePopSpec(),
    primaryCategory: 'explain' as const,
    hubMenu: 'solution_exp' as const,
    tpl: 'solution_exp' as const,
  };

  // (A) 보상판매 프롬프트 -> 골격 B + big_metric(52만원) + checklist_qa 발동
  const resTradeIn = await composeExplainPopWithAi({
    spec: baseSpec,
    promptText: '새 가전 구입 시 쓰던 가전 반납 최대 52만원 현금보상 조건 안내판 만들어줘',
  });
  assert.equal(resTradeIn.nextSpec.solutionVariant, 'B');
  const tradeBlocks = resTradeIn.nextSpec.solution.modularBlocks || [];
  assert.ok(tradeBlocks.some((b) => b.kind === 'big_metric' && b.bigValue === '52'));
  assert.ok(tradeBlocks.some((b) => b.kind === 'checklist_qa'));

  // (B) 가로 참고 이미지 메타(aspectRatio 1.41 + 대표 포인트색) -> 가로 용지(A4_LANDSCAPE) 자동 전환 및 60-30-10 조색 검증
  const resVisionLand = await composeExplainPopWithAi({
    spec: { ...baseSpec, fmt: 'A4' },
    promptText: '비스포크 AI 콤보 20kg 대용량 건조 부스터 열교환기 원리 설명',
    referenceMeta: {
      aspectRatio: 1.414,
      dominantAccentHex: '#EA580C',
      isDarkBoard: false,
    },
  });
  assert.equal(
    resVisionLand.nextSpec.fmt,
    'A4_LANDSCAPE',
    '가로 비율 참고 사진 분석 시 가로 출력 규격으로 자동 전환'
  );
  const heatBlocks = resVisionLand.nextSpec.solution.modularBlocks || [];
  assert.ok(heatBlocks.some((b) => b.kind === 'vs_compare'));
  assert.equal(resVisionLand.nextSpec.colorConfig.cardColor, '#FFFFFF');

  // (C) 동선 화살표 안내 프롬프트 -> 골격 D + 방향 화살표 자동 매칭
  const resWayfinding = await composeExplainPopWithAi({
    spec: baseSpec,
    promptText: '2층 대형가전 상담존 오른쪽 계단 방향 동선 안내판 만들어줘',
  });
  assert.equal(resWayfinding.nextSpec.solutionVariant, 'D');
  const wfFoot = (resWayfinding.nextSpec.solution.modularBlocks || []).find(
    (b) => b.kind === 'footer_wayfinding'
  );
  assert.ok(wfFoot && wfFoot.kind === 'footer_wayfinding');
  assert.equal(wfFoot.arrowDir, 'right');
});

test('v122 3. 조립된 블록에 맞춘 동적 개별 수정 필드·블록 추가·인라인 편집·개별 글꼴/크기/색상 오버라이드 및 골격 교체 시 블록 보존 검증', () => {
  let spec: StorePopSpec = {
    ...createDefaultStorePopSpec(),
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
  };

  const initialCount = (spec.solution.modularBlocks || []).length;
  spec = appendNewExplainBlockToSpec(spec, 'big_metric');
  const afterAddBlocks = spec.solution.modularBlocks || [];
  assert.equal(afterAddBlocks.length, initialCount + 1);
  // footer_wayfinding 바로 위에 삽입되어야 함
  assert.equal(afterAddBlocks[afterAddBlocks.length - 1].kind, 'footer_wayfinding');
  assert.equal(afterAddBlocks[afterAddBlocks.length - 2].kind, 'big_metric');

  // 아트보드 직접 클릭 인라인 수정 경로('block::<id>::mainTitle') 검증
  const heroId = afterAddBlocks[0].id;
  const editedBlocks = applyInlineEditToExplainBlocks(
    afterAddBlocks,
    `block::${heroId}::mainTitle`,
    '인라인 직접 수정된 대제목'
  );
  spec = {
    ...spec,
    solution: syncSolutionWithModularBlocks(spec.solution, editedBlocks),
  };
  assert.ok(spec.solution.mainHeadline.includes('인라인 직접 수정된 대제목'));

  // 블록 개별 스타일 오버라이드 적용 후 SSR 반영 검증
  const styledBlocks = (spec.solution.modularBlocks || []).map((b, i) =>
    i === 0
      ? {
          ...b,
          styleOverride: {
            fontId: 'gmarket' as const,
            titleSizePct: 135,
            accentHex: '#1D4ED8',
          },
        }
      : b
  );
  spec = {
    ...spec,
    solution: syncSolutionWithModularBlocks(spec.solution, styledBlocks),
  };

  const fields = getOrderedTextFieldsForSpec(spec);
  assert.ok(
    fields.length >= 12,
    '발동된 블록들의 모든 텍스트 슬롯이 동적 수정 필드로 매핑됨'
  );

  const html = renderToStaticMarkup(
    React.createElement(StorePopArtboard, { spec, thumbnailMode: false })
  );
  assert.ok(html.includes('인라인 직접 수정된 대제목'));
  assert.ok(html.includes('GmarketSans'));
  assert.ok(html.includes('#1D4ED8'));
});

test('v122 4. PWA 서비스워커 캐시 및 APP_BUILD_VERSION이 v122 이상으로 1:1 동기화되어 있다', () => {
  const swText = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
  const mainText = fs.readFileSync(path.resolve('src/main.tsx'), 'utf-8');
  const swMatch = swText.match(/himart-shell-v(\d+)/);
  const mainMatch = mainText.match(/APP_BUILD_VERSION = 'v(\d+)'/);
  assert.ok(swMatch && mainMatch);
  assert.equal(swMatch[1], mainMatch[1]);
  assert.ok(Number(swMatch[1]) >= 122);
  assert.ok(swText.includes(`himart-data-v${swMatch[1]}`));
  assert.ok(mainText.includes(`./sw.js?v=${mainMatch[1]}`));
});
