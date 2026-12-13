import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import {
  composeExplainPopWithAi,
  resolvePreferredFreeformFrame,
  syncSolutionWithModularBlocks,
} from '../../pop/storePopExplainAiDirector';
import {
  createInitialExplainModularBlocks,
  isFreeformExplainFrame,
} from '../../pop/storePopExplainComposer';
import {
  buildCompanionCuttingFromCompare,
  buildCuttingSequentialPages,
} from '../../pop/storePopIspConfig';
import { createDefaultStorePopSpec } from '../../pop/storePopStudioConfig';

test('v123 1. 비교표 3모델 및 4모델 입력 시 모든 모델(1위·2위·3위·4위 및 각 모델 핵심강점)이 빠짐없이 커팅 배지로 연동된다', () => {
  const baseSpec = createDefaultStorePopSpec();

  // (A) 3모델 비교표 -> 순위 3개 + 모델별 강점 3개 = 총 6개 배지 전원 연동
  const cmp3 = {
    ...baseSpec.compare,
    modelCount: 3 as const,
  };
  const cut3Full = buildCompanionCuttingFromCompare(cmp3, '경기광주점', baseSpec.cutting, 'rank_and_point');
  assert.equal(cut3Full.badges.length, 6);
  assert.ok(cut3Full.badges[0].mainTitle.includes('1위'));
  assert.ok(cut3Full.badges[1].mainTitle.includes('2위'));
  assert.ok(cut3Full.badges[2].mainTitle.includes('3위'));
  // 4, 5, 6번 배지가 각각 1위, 2위, 3위 모델의 브랜드·모델 정보를 모두 반영하는지 확인
  assert.ok(cut3Full.badges[3].categoryLabel.includes(cmp3.models[0].modelName));
  assert.ok(cut3Full.badges[4].categoryLabel.includes(cmp3.models[1].modelName));
  assert.ok(cut3Full.badges[5].categoryLabel.includes(cmp3.models[2].modelName));

  // (B) 4모델 비교표 -> 순위 4개 + 모델별 강점 4개 = 총 8개 배지 전원 연동 (4위 모델 누락 제로!)
  const cmp4 = {
    ...baseSpec.compare,
    modelCount: 4 as const,
    models: baseSpec.compare.models.map((m, idx) =>
      idx === 3
        ? {
            ...m,
            rankBadge: '인기 4위',
            brand: 'DYSON',
            modelName: '다이슨 빅앤콰이어트 포름알데히드',
            modelCode: 'BP04',
            summaryChips: '10m 장거리 정화, 초저소음 설계',
            salePriceText: '119만원',
          }
        : m
    ),
  };
  const cut4Full = buildCompanionCuttingFromCompare(cmp4, '경기광주점', baseSpec.cutting, 'rank_and_point');
  assert.equal(cut4Full.badges.length, 8);
  assert.equal(cut4Full.badges[3].mainTitle, '인기 4위');
  assert.ok(cut4Full.badges[3].subCopy.includes('다이슨 빅앤콰이어트'));
  assert.ok(cut4Full.badges[7].categoryLabel.includes('다이슨 빅앤콰이어트'));

  // (C) 순위 전용 모드(rank_only) -> 입력 모델 수(4개)만큼 정확히 생성되어 빈 여분 페이지 제로
  const cut4RankOnly = buildCompanionCuttingFromCompare(cmp4, '경기광주점', baseSpec.cutting, 'rank_only');
  assert.equal(cut4RankOnly.badges.length, 4);
});

test('v123 2. 커팅 POP 큰 사이즈(1UP/2UP/4UP/A4×2 합침) 출력 시 2위·3위·4위 및 나머지 배지가 사라지지 않고 연속 시트(Page 1..N)로 분할 렌더링된다', () => {
  const baseSpec = createDefaultStorePopSpec();
  const cmp4 = {
    ...baseSpec.compare,
    modelCount: 4 as const,
    models: baseSpec.compare.models.map((m, idx) =>
      idx === 3
        ? {
            ...m,
            rankBadge: '인기 4위',
            brand: 'MIELE',
            modelName: '밀레 오토도스 식기세척기',
            salePriceText: '229만원',
          }
        : m
    ),
  };
  const linkedRank4 = buildCompanionCuttingFromCompare(cmp4, '경기광주점', baseSpec.cutting, 'rank_only');

  // 1UP (특대형 A4 1개씩 / 초대형 A3 1개씩 / A4×2 이어붙임) -> 4장 연속 페이지 생성!
  for (const fmt1Up of ['CUTTING_A4_1UP', 'CUTTING_A3_1UP', 'CUTTING_A3_SPLIT_A4_2UP'] as const) {
    const pages = buildCuttingSequentialPages(linkedRank4, fmt1Up);
    assert.equal(pages.length, 4, `${fmt1Up}에서 4개 순위 배지가 4장 연속 시트로 분할되어야 함`);

    const renderedTitles = pages.map((pg) => {
      const pageSpec = {
        ...baseSpec,
        primaryCategory: 'cutting' as const,
        tpl: 'edge_cutting' as const,
        fmt: fmt1Up,
        cutting: {
          ...linkedRank4,
          previewPageIndex: pg.pageIndex,
        },
      };
      return renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: pageSpec }));
    });

    assert.ok(renderedTitles[0].includes('판매 1위'));
    assert.ok(renderedTitles[1].includes('판매 2위'));
    assert.ok(renderedTitles[2].includes('판매 3위'));
    assert.ok(renderedTitles[3].includes('인기 4위'));
    assert.ok(renderedTitles[3].includes('밀레 오토도스'));
  }

  // 2UP (대형 2개씩) + 6개 기본 커팅 배지 -> 3장 연속 페이지 생성!
  const pages2Up = buildCuttingSequentialPages(baseSpec.cutting, 'CUTTING_A4_2UP');
  assert.equal(pages2Up.length, 3);
  assert.equal(pages2Up[0].badges.length, 2);
  assert.equal(pages2Up[1].badges.length, 2);
  assert.equal(pages2Up[2].badges.length, 2);

  // 일부 배지를 비우면(clear) 빈 배지는 연속 페이지에서 자동 제외되어 불필요한 빈 종이가 출력되지 않음
  const trimmedCutting = {
    ...baseSpec.cutting,
    badges: baseSpec.cutting.badges.map((b, idx) =>
      idx >= 3
        ? { ...b, topKicker: '', categoryLabel: '', mainTitle: '', subCopy: '', customImg: '' }
        : b
    ),
  };
  const pagesTrimmed1Up = buildCuttingSequentialPages(trimmedCutting, 'CUTTING_A4_1UP');
  assert.equal(pagesTrimmed1Up.length, 3);
});

test('v123 3. 설명형 POP 네모 틀을 깬 4대 자유형 다이컷·팝아트 조형(E·F·G·H)이 세로/가로 및 AI 프롬프트에서 완벽히 작동한다', async () => {
  assert.equal(isFreeformExplainFrame('A'), false);
  assert.equal(isFreeformExplainFrame('E'), true);
  assert.equal(isFreeformExplainFrame('F'), true);
  assert.equal(isFreeformExplainFrame('G'), true);
  assert.equal(isFreeformExplainFrame('H'), true);

  assert.equal(resolvePreferredFreeformFrame('컷팅 디자인처럼 자유분방하고 화려하게 팝아트로 만들어줘'), 'E');
  assert.equal(resolvePreferredFreeformFrame('제품이 직접 말 거는 구름 말풍선 모양으로 설명해줘'), 'F');
  assert.equal(resolvePreferredFreeformFrame('기품 있는 황금 월계수 방패 크레스트 컷팅으로 만들어줘'), 'G');
  assert.equal(resolvePreferredFreeformFrame('브로드웨이 전구 마키 간판 티켓 컷팅으로 만들어줘'), 'H');

  const baseSpec = {
    ...createDefaultStorePopSpec(),
    primaryCategory: 'explain' as const,
    hubMenu: 'solution_exp' as const,
    tpl: 'solution_exp' as const,
  };

  // AI 디렉터에 자유분방 컷팅 프롬프트 전달 시 자동으로 자유형 다이컷 조형 발동 확인
  const aiFreeRes = await composeExplainPopWithAi({
    spec: baseSpec,
    promptText: '네모난 A4 말고 컷팅 디자인처럼 화려하고 자유분방한 팝아트로 올인원 세탁건조기 열풍건조 원리 설명해줘',
  });
  assert.equal(aiFreeRes.nextSpec.solutionVariant, 'E');

  // E, F, G, H 4종 자유 조형이 세로(A4) 및 가로(A4_LANDSCAPE) 모두에서 5패스 벡터 실루엣 + 오림점선과 함께 렌더링되는지 확인
  const blocks = createInitialExplainModularBlocks();
  for (const freeFrame of ['E', 'F', 'G', 'H'] as const) {
    for (const fmt of ['A4', 'A4_LANDSCAPE'] as const) {
      const spec = {
        ...baseSpec,
        solutionVariant: freeFrame,
        fmt,
        solution: syncSolutionWithModularBlocks(baseSpec.solution, blocks, {
          showDieCutLine: true,
          freeformTiltLevel: 'dynamic',
          freeformScalePct: 96,
          bubbleTailDir: 'bottom_right',
        }),
      };
      const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
      assert.ok(html.includes(`data-explain-frame="${freeFrame}"`));
      assert.ok(html.includes('data-explain-freeform="true"'));
      assert.ok(html.includes('stroke-dasharray="14 10"'), `[${freeFrame}] 외곽 다이컷 오림 점선 포함`);
    }
  }
});

test('v123 4. PWA 서비스워커 캐시 및 APP_BUILD_VERSION이 v123 이상으로 1:1 동기화되어 있다', () => {
  const swText = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');
  const mainText = fs.readFileSync(path.resolve('src/main.tsx'), 'utf-8');
  const swMatch = swText.match(/himart-shell-v(\d+)/);
  const mainMatch = mainText.match(/APP_BUILD_VERSION = 'v(\d+)'/);
  assert.ok(swMatch && mainMatch);
  assert.equal(swMatch[1], mainMatch[1]);
  assert.ok(Number(swMatch[1]) >= 123);
  assert.ok(swText.includes(`himart-data-v${swMatch[1]}`));
  assert.ok(mainText.includes(`./sw.js?v=${mainMatch[1]}`));
});
