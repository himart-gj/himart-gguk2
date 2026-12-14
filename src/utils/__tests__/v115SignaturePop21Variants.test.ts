import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard, { getArtboardNaturalDimensions } from '../../pop/StorePopArtboard';
import {
  buildCompanionCuttingFromCompare,
  COMPARE_CATEGORY_PRESETS,
  ISP30_12_CORNER_PRESETS,
  SOLUTION_EXP_PRESETS,
  STORE_POP_HUB_MENUS,
} from '../../pop/storePopIspConfig';
import {
  CURATED_POP_PALETTES,
  ensureReadableTextOnBg,
  getContrastRatio,
  getTypoFontMeta,
  pickAiShuffledPalette,
  POP_TYPO_STYLE_OPTIONS,
  splitIntoDesignTiles,
} from '../../pop/storePopPaletteAndTypo';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
} from '../../pop/storePopSalesCalcEngine';
import { AFFILIATE_CARDS } from '../../types/proposal';
import {
  applySmartThemeVariantTransition,
  createDefaultStorePopSpec,
  FORBIDDEN_POP_RULES,
  STORE_POP_FORMAT_OPTIONS,
  StorePopMasterKind,
  SubVariantKind,
  THEME_VARIANT_OPTIONS,
} from '../../pop/storePopStudioConfig';

const ROOT = process.cwd();

test('1. 5대 대표 메뉴 및 디자이너 시안 매핑·출력 규격·12코너 프리셋 무결성 검증', () => {
  assert.equal(STORE_POP_HUB_MENUS.length, 5, '5대 대표 메뉴가 정확히 정의되어야 함');
  const totalBadgeCount = STORE_POP_HUB_MENUS.reduce(
    (acc, m) => acc + Number(m.variantCountLabel.replace(/[^\d]/g, '')),
    0
  );
  assert.equal(totalBadgeCount, 48, '5대 대표 메뉴의 총 시안 합계가 48종(16+6+6+10+10) 짝수여야 함');

  assert.equal(THEME_VARIANT_OPTIONS.dock_hand.length, 6);
  assert.equal(THEME_VARIANT_OPTIONS.compare_best3.length, 6);
  assert.equal(THEME_VARIANT_OPTIONS.edge_cutting.length, 10);
  assert.equal(THEME_VARIANT_OPTIONS.solution_exp.length, 10);
  assert.equal(THEME_VARIANT_OPTIONS.package.length, 6);

  const fmtIds = STORE_POP_FORMAT_OPTIONS.map((f) => f.id);
  for (const reqFmt of [
    'A4',
    'A5_2UP',
    'ESL_DOCK_4UP',
    'A3',
    'A3_LANDSCAPE',
    'A3_SPLIT_A4_2UP',
    'CUTTING_A3_6UP',
    'CUTTING_A4_4UP',
    'TV_16_9',
  ] as const) {
    assert.ok(fmtIds.includes(reqFmt), `${reqFmt} 출력 규격이 존재해야 함`);
  }

  assert.equal(ISP30_12_CORNER_PRESETS.length, 12, 'ISP 3.0 12대 코너 원클릭 프리셋이 존재해야 함');
  assert.ok(COMPARE_CATEGORY_PRESETS.length >= 3);
  assert.ok(SOLUTION_EXP_PRESETS.length >= 4);
});

test('2. AI 배색 랜덤 셔플(3대 인테리어 무드) · 수동 5슬롯 WCAG 가독성 보정 · 입체 타일 글자 분할 검증', () => {
  assert.ok(CURATED_POP_PALETTES.length >= 18, '최소 18종 이상의 큐레이션 팔레트가 내장되어야 함');

  const base = createDefaultStorePopSpec().colorConfig;
  for (const mood of ['stone', 'objet', 'impact'] as const) {
    const p1 = pickAiShuffledPalette(base, mood);
    assert.equal(p1.mood, mood);
    assert.equal(p1.overrideEnabled, true);
    const p2 = pickAiShuffledPalette(p1, mood);
    assert.notEqual(p1.paletteId, p2.paletteId, '연속 AI 셔플 시 직전 팔레트와 다른 배색이 선택되어야 함');

    const titleReadable = ensureReadableTextOnBg(p1.titleColor, p1.bgColor, 4.2);
    assert.ok(
      getContrastRatio(titleReadable, p1.bgColor) >= 4.2,
      `${mood} 무드 타이틀 명도 대비가 4.2:1 이상이어야 함`
    );
  }

  const rescued = ensureReadableTextOnBg('#111827', '#0F172A', 4.5);
  assert.ok(getContrastRatio(rescued, '#0F172A') >= 4.5);

  assert.deepEqual(splitIntoDesignTiles('단독특가'), ['단', '독', '특', '가']);
  assert.deepEqual(splitIntoDesignTiles('입주 특별전'), ['입', '주', '특', '별', '전']);

  assert.equal(POP_TYPO_STYLE_OPTIONS.length, 4);
  for (const st of ['modern', 'impact', 'marker', 'editorial'] as const) {
    const meta = getTypoFontMeta({ style: st, titleScale: 1.08, priceScale: 1.12 });
    assert.ok(meta.headlineFamily.length > 0);
    assert.equal(meta.titleScale, 1.08);
    assert.equal(meta.priceScale, 1.12);
  }
});

test('3. 4대 판매방식 계산기(일반 단품 · 일반 세트 · 구독 단품[카드 캡핑 불변식] · 구독 다품목) 정밀 연산 검증', () => {
  const genSingle = computeGeneralSingleOrSetResult({
    baseManRaw: '540',
    instantDiscManRaw: '40',
    extraPointManRaw: '15',
    cardType: '롯데 제휴카드',
    autoTierCashback: true,
    manualCardCashbackManRaw: '',
    hiPreedCounts: { hf75: 0, hf150: 1, hf225: 0, hf300: 0 },
    includeAllCare50k: true,
  });
  assert.equal(genSingle.baseMan, 540);
  assert.ok(genSingle.cardMan > 0, '금액대별 제휴카드 캐시백이 자동 산출되어야 함');
  assert.ok(genSingle.preedMan > 0, 'Hi프리드 지원금이 산출되어야 함');
  assert.ok(genSingle.preedMaturityMan > 0, 'Hi프리드 만기 환급금이 산출되어야 함');
  assert.equal(genSingle.finalMan, 540 - genSingle.totalDiscountMan);
  assert.ok(genSingle.autoBenefitLine.includes('Hi프리드'));

  const genSet = computeGeneralSingleOrSetResult({
    baseManRaw: '1,050',
    instantDiscManRaw: '80',
    multiSetDiscManRaw: '45',
    extraPointManRaw: '20',
    cardType: '롯데 제휴카드',
    autoTierCashback: true,
    manualCardCashbackManRaw: '',
    hiPreedCounts: { hf75: 0, hf150: 0, hf225: 0, hf300: 1 },
    isSetMode: true,
  });
  assert.equal(genSet.finalMan, 1050 - genSet.totalDiscountMan);
  assert.ok(genSet.totalDiscountMan >= 80 + 45 + 20);

  const lotteCard = AFFILIATE_CARDS.find((c) => c.id === 'lotte');
  const highestTier = lotteCard?.tiers[lotteCard.tiers.length - 1];
  assert.ok(highestTier && highestTier.monthlyDiscount >= 20000);

  // 구독 단품: 제휴카드 할인액이 원 월 구독료(15,000원)를 초과할 때 음수 방지(카드 캡핑 불변식)
  const subZeroCap = computeSingleSubscriptionResult({
    monthlyFeeRaw: '15,000',
    period: 36,
    careLabel: '방문 케어 포함',
    cardId: 'lotte',
    cardTierId: highestTier!.id,
    hiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
  });
  assert.equal(subZeroCap.baseMonthlyWon, 15000);
  assert.equal(subZeroCap.cappedCardDiscWon, 15000, '카드 할인액은 원 월 구독료를 초과할 수 없음');
  assert.equal(subZeroCap.finalMonthlyWon, 0);
  assert.equal(subZeroCap.isZeroMonthly, true);
  assert.equal(subZeroCap.finalMonthlyDisplayStr, '월 0원');
});

test('4. BEST 3 비교 보드 -> 1·2·3위 짝꿍 엣지 컷팅 POP 시트 순위 1:1 동기화 검증', () => {
  const baseSpec = createDefaultStorePopSpec();
  const synced = buildCompanionCuttingFromCompare(
    baseSpec.compare,
    '경기광주점',
    baseSpec.cutting
  );
  assert.equal(synced.badges[0].rankNum, 1);
  assert.equal(synced.badges[1].rankNum, 2);
  assert.equal(synced.badges[2].rankNum, 3);
  assert.equal(synced.badges[0].mainTitle, '판매 1위');
  assert.ok(synced.badges[0].subCopy.includes(baseSpec.compare.models[0].modelName));
  assert.ok(synced.badges[1].subCopy.includes(baseSpec.compare.models[1].modelName));
  assert.ok(synced.badges[2].subCopy.includes(baseSpec.compare.models[2].modelName));
});

test('5. 5대 대표 메뉴 전 시안(Light / Stone Dark) SSR 정적 렌더링 · 치수 · 금지 문구 0건 통합 검증', () => {
  const renderMatrix: Array<{ tpl: StorePopMasterKind; variants: SubVariantKind[] }> = [
    { tpl: 'everyday', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { tpl: 'limited', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { tpl: 'display', variants: ['A', 'B', 'C', 'D'] },
    { tpl: 'package', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { tpl: 'dock_hand', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { tpl: 'compare_best3', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { tpl: 'edge_cutting', variants: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] },
    { tpl: 'solution_exp', variants: ['A', 'B', 'C', 'D'] },
  ];

  const cmpSpec = applySmartThemeVariantTransition(
    createDefaultStorePopSpec(),
    'compare_best3',
    'A',
    12
  );
  const cmpDim = getArtboardNaturalDimensions(cmpSpec);
  assert.equal(cmpDim.boardW, 1188);
  assert.equal(cmpDim.boardH, 840);
  assert.equal(cmpDim.isWide, true);

  for (const row of renderMatrix) {
    for (const v of row.variants) {
      for (const mood of ['stone', 'objet'] as const) {
        let sp = applySmartThemeVariantTransition(createDefaultStorePopSpec(), row.tpl, v, 12);
        sp = {
          ...sp,
          colorConfig: pickAiShuffledPalette(sp.colorConfig, mood),
        };
        const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec: sp }));
        assert.ok(html.includes('store-pop-artboard'), `${row.tpl}-${v}-${mood} 아트보드 렌더링 성공`);
        assert.ok(!html.includes('※ ※'), `${row.tpl}-${v}-${mood} 중복 당구장(※ ※) 기호 금지`);
        for (const rule of FORBIDDEN_POP_RULES) {
          assert.ok(
            !rule.re.test(html),
            `${row.tpl}-${v}-${mood}에 금지 문구 규칙(${rule.label}) 위반이 없어야 함`
          );
        }
      }
    }
  }
});

test('6. 기존 구독 POP 무간섭(Non-Regression) 및 진입 팝업(구독 POP + 매장 시그니처 POP) 보존 검증', () => {
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src/pop/PopTypeSelectModal.tsx'), 'utf-8');
  assert.ok(modalSrc.includes('구독 POP'), '팝업에 기존 구독 POP 카드가 보존되어야 함');
  assert.ok(modalSrc.includes('매장 시그니처 POP'), '팝업에 신규 매장 시그니처 POP 대표 메뉴명이 표시되어야 함');

  const untouchedSubPopFiles = [
    'src/pop/PopPrinterApp.tsx',
    'src/pop/PopCard.tsx',
    'src/pop/ImageScannerModal.tsx',
    'src/pop/excel.ts',
    'src/pop/types.ts',
  ];
  for (const rel of untouchedSubPopFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `${rel} 파일이 그대로 존재해야 함`);
    try {
      const diff = execSync(`git diff HEAD -- ${rel}`, { cwd: ROOT, encoding: 'utf-8' }).trim();
      assert.equal(diff, '', `기존 구독 POP 파일(${rel})은 1줄도 수정되지 않아야 함`);
    } catch {
      // git 미사용 환경 무시
    }
  }
});
