import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  createDefaultStorePopSpec,
  THEME_VARIANT_OPTIONS,
  CustomPopTemplateDef,
  StorePopSpec,
  isValidHigherBasePrice,
} from '../../pop/storePopStudioConfig';
import {
  detectCuttingCreationIntent,
  buildNanoBananaDesignPrompt,
  generateNewAiPopDesignTemplate,
} from '../../pop/storePopAiDesignCreator';
import {
  EXPLAIN_BLOCK_CATALOG,
  isOpenPosterExplainFrame,
  isFreeformExplainFrame,
} from '../../pop/storePopExplainComposer';
import {
  detectExplainCreativeScope,
  detectExplicitExplainPaperFormat,
  composeExplainPopWithAi,
} from '../../pop/storePopExplainAiDirector';
import {
  autofillPopSpecFromFreeformPrompt,
  detectTargetCategoryFromUniversalPrompt,
} from '../../pop/storePopUniversalAiBuilder';
import { StorePopArtboard } from '../../pop/StorePopArtboard';

function cloneDefaultSpec(overrides?: Partial<StorePopSpec>): StorePopSpec {
  const base = createDefaultStorePopSpec();
  return { ...base, ...(overrides || {}) };
}

function assertNoDuplicateSvgIds(markup: string, label: string): void {
  const idMatches = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const counts = new Map<string, number>();
  for (const id of idMatches) {
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  const dupes = [...counts.entries()].filter(([, c]) => c > 1);
  assert.deepEqual(
    dupes,
    [],
    `[${label}] 중복 SVG/DOM id 발견: ${JSON.stringify(dupes)}`
  );
}

test('v131 Pillar A-1: 커팅 POP [+ AI로 새 시안 창조] — "뒷배경 없이 글자위주의 타포그래피 컷팅 스타일" 의도 정밀 판별 및 배경 ZERO 벡터 다이컷 생성', async () => {
  // 1) 사용자 실제 스크린샷(31696.jpg) 프롬프트 및 유사 글자 전용 요청 판별
  assert.equal(
    detectCuttingCreationIntent('뒷배경 없이 글자위주의 타포그래피 컷팅 스타일', 'auto'),
    'typo_only'
  );
  assert.equal(
    detectCuttingCreationIntent('글자만으로 사용할 POP 깔끔하게 만들어줘', 'auto'),
    'typo_only'
  );
  assert.equal(
    detectCuttingCreationIntent('배경 없는 입체 곡선 글씨 스티커 디자인', 'auto'),
    'typo_only'
  );
  // 입체 오브제/말풍선 요청은 artwork_emblem으로 정확히 분기
  assert.equal(
    detectCuttingCreationIntent('귀여운 노란 구름 말풍선과 번개 아이콘 방패 스티커', 'auto'),
    'artwork_emblem'
  );
  // 수동 서브모드 강제 지정 시 100% 존중
  assert.equal(
    detectCuttingCreationIntent('아무 프롬프트', 'typo_only'),
    'typo_only'
  );

  // 2) 실제 시안 창조 호출 시 어두운 바로크 엠블럼 이미지 대신 100% 배경 ZERO 순수 벡터 타이포 다이컷 시안 생성
  const created = await generateNewAiPopDesignTemplate({
    renderKind: 'cutting_diecut',
    activeCategory: 'cutting',
    userPrompt: '뒷배경 없이 글자위주의 타포그래피 컷팅 스타일',
    cuttingSubMode: 'auto',
  });

  assert.equal(created.template.renderKind, 'cutting_diecut');
  assert.equal(created.template.cuttingMeta?.cuttingMode, 'typo_only');
  assert.ok(created.template.cuttingMeta?.typoRecipe, 'typoRecipe 레시피가 생성되어야 합니다');
  assert.ok(
    created.template.bgImageDataUrl.startsWith('data:image/svg+xml'),
    '보관함 썸네일은 배경 없는 초선명 한글 벡터 SVG 데이터 URL이어야 합니다'
  );
  assert.ok(
    !created.modelUsed.includes('nano-banana'),
    `순수 글자 벡터 다이컷은 이미지 크레딧 $0이어야 합니다: ${created.modelUsed}`
  );

  // 3) StorePopArtboard 다중 배지(4분할) SSR 렌더링 검증: 배경 이미지(<image>) 0개 + 5패스 글자 외곽 다이컷 + SVG ID 중복 0건
  const defaultSpec = createDefaultStorePopSpec();
  const spec = cloneDefaultSpec({
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
    cuttingVariant: created.template.id,
    fmt: 'CUTTING_A4_4UP',
    cutting: {
      ...defaultSpec.cutting,
      sheetGrid: '4up',
      fillMode: 'individual',
      badges: [
        {
          id: 'b1',
          rankNum: 1,
          topKicker: 'BEST',
          categoryLabel: '냉장고 특별전',
          mainTitle: '판매 1위',
          subCopy: '매니저 강력추천',
          metricBig: 'BEST 1',
          tiltDeg: -3,
        },
        {
          id: 'b2',
          rankNum: 0,
          topKicker: 'HOT',
          categoryLabel: '세탁·건조기',
          mainTitle: '단독특가!',
          subCopy: '한정수량 즉시출고',
          metricBig: 'PICK',
          tiltDeg: 2,
        },
        {
          id: 'b3',
          rankNum: 2,
          topKicker: 'WEDDING',
          categoryLabel: '신혼·입주',
          mainTitle: '인기폭발',
          subCopy: '다품목 추가혜택',
          metricBig: 'BEST 2',
          tiltDeg: -2,
        },
        {
          id: 'b4',
          rankNum: 0,
          topKicker: 'CARE',
          categoryLabel: '가전구독',
          mainTitle: '케어포함',
          subCopy: '36·60개월 무상케어',
          metricBig: 'SUB',
          tiltDeg: 0,
        },
      ],
    },
  });

  const html = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec,
      customTemplates: [created.template],
    })
  );

  assert.ok(
    html.includes('data-cutting-mode="typo_only"'),
    '순수 글자 다이컷 벡터 렌더러(data-cutting-mode="typo_only")가 작동해야 합니다'
  );
  assert.ok(
    !html.includes('<image '),
    '글자 전용 다이컷 시안에는 뒷배경 래스터 <image> 태그가 절대 렌더링되면 안 됩니다'
  );
  assert.ok(html.includes('판매 1위') && html.includes('단독특가!'));
  assert.ok(
    html.includes('cutting-print-grad-text'),
    '인쇄 시 글자 색상이 검게 죽지 않도록 단색 베이스 + 그라데이션 오버레이 클래스가 적용되어야 합니다'
  );
  assertNoDuplicateSvgIds(html, 'cutting-typo-only-4up');
});

test('v131 Pillar A-2: 나노 바나나 그래픽 프롬프트 — 어두운 바로크 엠블럼/빈 구멍 금지 및 사용자 조형·색상 최우선 반영', () => {
  const cuttingPrompt = buildNanoBananaDesignPrompt({
    renderKind: 'cutting_diecut',
    category: 'cutting',
    userPrompt: '밝은 화이트 구름 말풍선과 민트 테두리 스티커',
  });
  assert.ok(cuttingPrompt.includes('밝은 화이트 구름 말풍선과 민트 테두리 스티커'));
  assert.ok(cuttingPrompt.includes('NEVER draw dark muddy baroque crests'));
  assert.ok(cuttingPrompt.includes('clean bright white / warm cream interior face'));

  const minimalMainPrompt = buildNanoBananaDesignPrompt({
    renderKind: 'main_poster',
    category: 'general_single',
    userPrompt: '화이트 종이 질감의 심플한 스위스 타이포 매거진 포스터',
  });
  assert.ok(minimalMainPrompt.includes('without cluttered dark 3D pedestals'));
});

test('v131 Pillar B: 설명형 POP 무제약 전 범위(Full-Spectrum) AI 창조 — 순수 글자 포스터(I), 실사·비주얼 화보(J), 용지 규격 자동 맞춤, 무박스 순수타이포 캔버스', async () => {
  // 카탈로그 짝수 10종 골격 + 10종 모듈 블록 검증
  assert.equal(THEME_VARIANT_OPTIONS.solution_exp.length, 10);
  assert.equal(EXPLAIN_BLOCK_CATALOG.length, 10);
  assert.equal(isOpenPosterExplainFrame('I'), true);
  assert.equal(isOpenPosterExplainFrame('J'), true);
  assert.equal(isFreeformExplainFrame('E'), true);

  // 1) 순수 글자 전용 + A4 가로 요청 -> 골격 I + poster_typography + A4_LANDSCAPE 전환 (억지 도해/3단 카드 없음)
  const baseExplainSpec = cloneDefaultSpec({
    primaryCategory: 'explain',
    hubMenu: 'solution_exp',
    tpl: 'solution_exp',
    solutionVariant: 'A',
    fmt: 'A4',
  });

  const pureTypoRes = await composeExplainPopWithAi({
    spec: baseExplainSpec,
    promptText:
      '글자만으로 A4 가로에 꽉 차게 오늘 단 하루 진열상품 최대 45% 특별전 강렬한 타이포 포스터로 만들어줘',
    creativeScope: 'auto',
  });

  assert.equal(pureTypoRes.nextSpec.fmt, 'A4_LANDSCAPE');
  assert.equal(pureTypoRes.nextSpec.solutionVariant, 'I');
  const pureKinds = (pureTypoRes.nextSpec.solution.modularBlocks || []).map((b) => b.kind);
  assert.ok(
    pureKinds.includes('poster_typography'),
    `순수 글자 요청 시 poster_typography 블록이 생성되어야 합니다: ${JSON.stringify(pureKinds)}`
  );
  assert.ok(
    !pureKinds.includes('vs_compare') && !pureKinds.includes('feature_grid'),
    '순수 글자 포스터에 억지 비교 도해나 3단 피처 박스가 강제 삽입되면 안 됩니다'
  );

  const pureHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, { spec: pureTypoRes.nextSpec })
  );
  assert.ok(pureHtml.includes('45') || pureHtml.includes('진열상품'));
  assertNoDuplicateSvgIds(pureHtml, 'explain-frame-I-pure-typo');

  // 2) 실사·비주얼 화보 요청 -> 골격 J + free_visual_media + 모델코드 추출
  const visualRes = await composeExplainPopWithAi({
    spec: baseExplainSpec,
    promptText:
      '삼성 비스포크 AI 콤보 WD25DB8995BZ 실사 이미지 넣어서 세탁부터 건조까지 한 번에 끝나는 화보 포스터로 만들어줘',
    creativeScope: 'auto',
  });

  assert.equal(visualRes.nextSpec.solutionVariant, 'J');
  const visualBlock = (visualRes.nextSpec.solution.modularBlocks || []).find(
    (b) => b.kind === 'free_visual_media'
  );
  assert.ok(visualBlock && visualBlock.kind === 'free_visual_media');
  assert.equal(visualBlock.modelCode, 'WD25DB8995BZ');

  const visualHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, { spec: visualRes.nextSpec })
  );
  assert.ok(visualHtml.includes('WD25DB8995BZ') || visualHtml.includes('세탁'));
  assertNoDuplicateSvgIds(visualHtml, 'explain-frame-J-visual');

  // 3) 명시적 용지 규격 감지 검증 (A3 가로, A3 2장 분할, A5 2개)
  assert.equal(
    detectExplicitExplainPaperFormat('A3 가로 와이드로 크게 뽑을 안내문', 'A4'),
    'A3_LANDSCAPE'
  );
  assert.equal(
    detectExplicitExplainPaperFormat('A3 2장 분할 이어붙이기 대형 안내판', 'A4'),
    'A3_SPLIT_A4_2UP'
  );
  assert.equal(
    detectExplicitExplainPaperFormat('A5 소형 2개 합본 쇼카드로 만들어줘', 'A4'),
    'A5_2UP'
  );
  assert.equal(
    detectExplainCreativeScope('박스와 그림 없이 글자만으로 심플하게 공지 포스터', 'auto'),
    'pure_typo'
  );

  // 4) 커스텀 자유 캔버스(explain_canvas) + 무박스 순수타이포(pure_transparent) 다크 배경 명도 반전 렌더링 검증
  const darkPureCanvasTpl: CustomPopTemplateDef = {
    id: 'custom_test_dark_pure_explain',
    tpl: 'solution_exp',
    title: '다크 무박스 순수타이포 보드',
    badge: 'AI 자유 캔버스',
    desc: '다크 배경 무박스 순수타이포 검증',
    bgImageDataUrl:
      'data:image/svg+xml;base64,' +
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1131"><rect width="800" height="1131" fill="#0F172A"/></svg>'
      ).toString('base64'),
    aspect: 800 / 1131,
    zones: [],
    maskSampleText: false,
    createdAt: Date.now(),
    renderKind: 'explain_canvas',
    targetCategories: ['explain'],
    explainMeta: {
      isDieCutCanvas: false,
      defaultCardStyle: 'pure_transparent',
      isDarkCanvas: true,
      blockZones: [
        {
          slotIndex: 0,
          x: 0.06,
          y: 0.08,
          w: 0.88,
          h: 0.78,
          rotateDeg: 0,
          cardStyle: 'pure_transparent',
        },
      ],
    },
  };

  const darkCanvasSpec: StorePopSpec = {
    ...pureTypoRes.nextSpec,
    solutionVariant: darkPureCanvasTpl.id,
  };
  const darkCanvasHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, {
      spec: darkCanvasSpec,
      customTemplates: [darkPureCanvasTpl],
    })
  );
  assert.ok(
    darkCanvasHtml.includes('#F8FAFC'),
    '어두운 캔버스 위의 pure_transparent는 밝은 잉크(#F8FAFC)로 자동 반전되어야 합니다'
  );
});

test('v131 Pillar C-1: 전 유형 만능 AI 한 번에 다 채우기 — 비교표(compare) & 구독 세트(sub_set) & 일반 세트(general_set)', async () => {
  const defaultSpec = createDefaultStorePopSpec();

  // 1) 비교표: 3개 모델 + 가격 + 월구독료 + 순위/타깃 멘트 원클릭 완성
  const compareBase = cloneDefaultSpec({
    primaryCategory: 'compare',
    hubMenu: 'compare_best3',
    tpl: 'compare_best3',
    compareVariant: 'A',
  });

  const cmpRes = await autofillPopSpecFromFreeformPrompt({
    spec: compareBase,
    promptText:
      '75인치 TV 비교표 1위 LG OLED77C4ENA 374만원 월 64,900원, 2위 삼성 KQ75QD80AFXKR 259만원 월 46,900원, 3위 TCL 75C655 139만원 가성비 추천으로 다 채워줘',
    allowCategorySwitch: false,
  });

  assert.equal(cmpRes.targetCategory, 'compare');
  assert.equal(cmpRes.nextSpec.compare.modelCount, 3);
  assert.equal(cmpRes.nextSpec.compare.models[0].modelCode, 'OLED77C4ENA');
  assert.equal(cmpRes.nextSpec.compare.models[0].salePriceText, '374만원');
  assert.ok(cmpRes.nextSpec.compare.models[0].subMonthlyText.includes('64,900'));
  assert.equal(cmpRes.nextSpec.compare.models[1].modelCode, 'KQ75QD80AFXKR');
  assert.equal(cmpRes.nextSpec.compare.models[1].salePriceText, '259만원');
  assert.equal(cmpRes.nextSpec.compare.models[2].modelCode, '75C655');
  assert.equal(cmpRes.nextSpec.compare.models[2].salePriceText, '139만원');
  // 3위 모델에는 월 구독료를 주지 않았으므로 허위 구독료를 지어내지 않아야 함
  assert.equal(cmpRes.nextSpec.compare.models[2].subMonthlyText, '');

  const cmpHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, { spec: cmpRes.nextSpec })
  );
  assert.ok(cmpHtml.includes('OLED77C4ENA') && cmpHtml.includes('KQ75QD80AFXKR'));

  // 2) 구독 세트(sub_set): 모델명들 + 각 월구독료 + +0원 결합(시안 D 자동 매칭) + 60개월 약정 + 월 합계 자동 계산
  const subSetBase = cloneDefaultSpec({
    primaryCategory: 'sub_set',
    hubMenu: 'showcase',
    tpl: 'package',
    pkg: { ...defaultSpec.pkg, saleMode: 'sub' },
  });

  const subSetRes = await autofillPopSpecFromFreeformPrompt({
    spec: subSetBase,
    promptText:
      '구독 세트로 삼성 75인치 TV KQ75QD70 월 39,900원, 비스포크 냉장고 RF85C9001AP 월 42,900원, 스틱청소기 VS20B956AX +0원 결합 60개월 신혼 구독 패키지로 채워줘',
    allowCategorySwitch: false,
  });

  assert.equal(subSetRes.targetCategory, 'sub_set');
  assert.equal(subSetRes.nextSpec.pkg.saleMode, 'sub');
  assert.equal(subSetRes.nextSpec.pkg.items.length, 2);
  assert.equal(subSetRes.nextSpec.pkg.items[0].model, 'KQ75QD70');
  assert.equal(subSetRes.nextSpec.pkg.items[0].monthlyFee, 39900);
  assert.equal(subSetRes.nextSpec.pkg.items[0].subPeriod, 60);
  assert.equal(subSetRes.nextSpec.pkg.items[1].model, 'RF85C9001AP');
  assert.equal(subSetRes.nextSpec.pkg.items[1].monthlyFee, 42900);
  assert.equal(subSetRes.nextSpec.pkg.zeroAddonEnabled, true);
  assert.equal(subSetRes.nextSpec.pkg.zeroAddonModel, 'VS20B956AX');
  assert.equal(subSetRes.nextSpec.packageVariant, 'D');
  // 39,900 + 42,900 = 82,800원 -> 약 8.3만원 자동 합계 동기화
  assert.equal(subSetRes.nextSpec.pkg.finalTotal, '8.3');

  // 3) 일반 세트(general_set): 다품목 + 기준가 합계 vs 최종 혜택가 검증
  const genSetBase = cloneDefaultSpec({
    primaryCategory: 'general_set',
    hubMenu: 'showcase',
    tpl: 'package',
    pkg: { ...defaultSpec.pkg, saleMode: 'sale' },
  });

  const genSetRes = await autofillPopSpecFromFreeformPrompt({
    spec: genSetBase,
    promptText:
      '신혼 일반 세트로 OLED65C4 259만원, 워시타워 W20WAN 210만원 기준가 540만원 최종 혜택가 439만원 입주 풀패키지',
    allowCategorySwitch: false,
  });

  assert.equal(genSetRes.nextSpec.pkg.saleMode, 'sale');
  assert.equal(genSetRes.nextSpec.pkg.items.length, 2);
  assert.equal(genSetRes.nextSpec.pkg.finalTotal, '439');
  assert.equal(genSetRes.nextSpec.pkg.baseTotal, '540');
  assert.equal(
    isValidHigherBasePrice(genSetRes.nextSpec.pkg.baseTotal, genSetRes.nextSpec.pkg.finalTotal),
    true
  );
});

test('v131 Pillar C-2: 전 유형 만능 AI 한 번에 다 채우기 — 구독 단품(sub_single), 일반 단품(general_single 가격역전/금칙어 방어), 커팅(cutting) & 카테고리 자동 라우팅', async () => {
  const defaultSpec = createDefaultStorePopSpec();

  // 1) 구독 단품(sub_single): 36/60개월 하이마트 규격 엄수 및 기존/체감 월 구독료 원 단위 포맷
  const subSingleBase = cloneDefaultSpec({
    primaryCategory: 'sub_single',
    singleSaleKind: 'sub',
    hubMenu: 'showcase',
    tpl: 'everyday',
  });

  const subSingleRes = await autofillPopSpecFromFreeformPrompt({
    spec: subSingleBase,
    promptText:
      'LG 퓨리케어 얼음정수기 WD523ACB 36개월 구독 월 21,900원 기존 월 28,900원 무상케어 포함',
    allowCategorySwitch: false,
  });

  assert.equal(subSingleRes.nextSpec.singleSaleKind, 'sub');
  assert.equal(subSingleRes.nextSpec.salesCalc.subPeriod, 36);
  assert.equal(subSingleRes.nextSpec.single.modelCode, 'WD523ACB');
  assert.equal(subSingleRes.nextSpec.single.finalPrice, '21,900');
  assert.equal(subSingleRes.nextSpec.single.basePrice, '28,900');
  assert.ok(subSingleRes.nextSpec.dockHand.subMonthlyText.includes('21,900'));

  // 2) 일반 단품(general_single): 공정위 금칙어("청구할인", "특당") 자동 정화 + single/display/dockHand 동시 동기화
  const genSingleBase = cloneDefaultSpec({
    primaryCategory: 'general_single',
    singleSaleKind: 'sale',
    hubMenu: 'showcase',
    tpl: 'everyday',
  });

  const genSingleRes = await autofillPopSpecFromFreeformPrompt({
    spec: genSingleBase,
    promptText:
      '삼성 비스포크 AI 콤보 WD25DB8995BZ 기준가 449만원 최종 체감가 369만원 청구할인 특당 혜택 멘트 채워줘',
    allowCategorySwitch: false,
  });

  assert.equal(genSingleRes.nextSpec.single.modelCode, 'WD25DB8995BZ');
  assert.equal(genSingleRes.nextSpec.single.finalPrice, '369');
  assert.equal(genSingleRes.nextSpec.single.basePrice, '449');
  assert.equal(genSingleRes.nextSpec.display.displayPrice, '369');
  assert.ok(!genSingleRes.nextSpec.single.benefit.includes('청구할인'));
  assert.ok(!genSingleRes.nextSpec.single.headline.includes('특당'));

  // 가격 미입력 프롬프트 시 허위 가격 생성 0% 검증
  const noPriceRes = await autofillPopSpecFromFreeformPrompt({
    spec: cloneDefaultSpec({
      primaryCategory: 'general_single',
      singleSaleKind: 'sale',
      single: { ...defaultSpec.single, finalPrice: '', basePrice: '' },
    }),
    promptText: 'LG 오브제 워시타워 W20WHN 신혼부부 인기 멘트만 깔끔하게 채워줘',
    allowCategorySwitch: false,
  });
  assert.equal(noPriceRes.nextSpec.single.modelCode, 'W20WHN');
  assert.equal(noPriceRes.nextSpec.single.finalPrice, '');
  assert.equal(noPriceRes.nextSpec.single.basePrice, '');

  // 3) 커팅 POP: 다중 배지 멘트 일괄 세팅
  const cuttingBase = cloneDefaultSpec({
    primaryCategory: 'cutting',
    hubMenu: 'edge_cutting',
    tpl: 'edge_cutting',
  });
  const cutRes = await autofillPopSpecFromFreeformPrompt({
    spec: cuttingBase,
    promptText: '판매 1위, 진열특가, 혼수추천, 즉시출고 4개 배지 힘있게 채워줘',
    allowCategorySwitch: false,
  });
  assert.equal(cutRes.nextSpec.cutting.badges.length, 4);
  assert.equal(cutRes.nextSpec.cutting.badges[0].mainTitle, '판매 1위');
  assert.equal(cutRes.nextSpec.cutting.badges[1].mainTitle, '진열특가');
  assert.equal(cutRes.nextSpec.cutting.fillMode, 'individual');

  // 4) 카테고리 자동 감지 정확도 검증
  assert.equal(
    detectTargetCategoryFromUniversalPrompt(
      'OLED77C4 374만 vs KQ75QD80 259만 비교표로 채워줘',
      'general_single'
    ),
    'compare'
  );
  assert.equal(
    detectTargetCategoryFromUniversalPrompt(
      'KQ75QD70 월 39,900원, RF85C9001AP 월 42,900원 구독 세트로 만들어줘',
      'general_single'
    ),
    'sub_set'
  );
});

test('v131 Pass 3 격리 & PWA 버전 동기화 감사: POP 외 계산기·공유견적·CRM·DB·구독POP 무간섭 검증', () => {
  const repoRoot = process.cwd();

  // 1) 버전 번호 v131 3대 파일 1:1 일치 검증
  const mainTsx = fs.readFileSync(path.join(repoRoot, 'src/main.tsx'), 'utf8');
  const swJs = fs.readFileSync(path.join(repoRoot, 'public/sw.js'), 'utf8');
  const modMap = fs.readFileSync(path.join(repoRoot, 'MODIFICATION_MAP.md'), 'utf8');

  const verMatch = mainTsx.match(/APP_BUILD_VERSION\s*=\s*'v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 131, 'src/main.tsx APP_BUILD_VERSION >= v131');
  const verNum = verMatch![1];
  assert.ok(mainTsx.includes(`./sw.js?v=${verNum}`), `src/main.tsx sw.js?v=${verNum}`);
  assert.ok(
    swJs.includes(`'himart-shell-v${verNum}'`) && swJs.includes(`'himart-data-v${verNum}'`),
    `public/sw.js v${verNum} 1:1 동기화`
  );
  assert.ok(modMap.includes('| **v131** |'), 'MODIFICATION_MAP.md v131 기록');

  // 2) Git 변경 파일 범위 감사: 계산기/공유뷰어/CRM/DB/관리자/구독POP(PopPrinterApp, PopCard) 0줄 수정 확인
  const statusOut = execSync('git status --porcelain', { cwd: repoRoot, encoding: 'utf8' })
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const forbiddenPatterns = [
    /^src\/components\//,
    /^src\/crm\//,
    /^src\/types\/proposal\.ts$/,
    /^src\/utils\/(?!__tests__\/)/,
    /^src\/pop\/PopPrinterApp\.tsx$/,
    /^src\/pop\/PopCard\.tsx$/,
    /^src\/pop\/PopTypeSelectModal\.tsx$/,
  ];

  for (const line of statusOut) {
    const filePath = line.replace(/^[A-Z?]+\s+/, '').trim();
    for (const pat of forbiddenPatterns) {
      assert.equal(
        pat.test(filePath),
        false,
        `POP 외 금지 구역 파일이 수정되었습니다: ${filePath}`
      );
    }
  }
});
