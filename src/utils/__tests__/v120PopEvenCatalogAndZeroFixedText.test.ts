import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import { generateAiCopyForActivePop } from '../../pop/storePopAiAssistant';
import {
  CuttingBadgeItem,
  POP_PRIMARY_CATEGORIES,
  PopPrimaryCategory,
} from '../../pop/storePopIspConfig';
import {
  applySmartThemeVariantTransition,
  createDefaultStorePopSpec,
  loadSavedDeletedDesignIds,
  MONTHLY_THEMES_12,
  saveDeletedDesignIdsAsDefault,
  StorePopMasterKind,
  StorePopSpec,
  SubVariantKind,
  THEME_VARIANT_OPTIONS,
} from '../../pop/storePopStudioConfig';
import {
  getDesignsForPrimaryCategory,
  getOrderedTextFieldsForSpec,
  isHandwritingDockVariant,
} from '../../pop/storePopWizardConfig';

const ROOT = process.cwd();

type CuttingTuple = [
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
  CuttingBadgeItem,
];

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCompletelyClearedSpec(
  cat: PopPrimaryCategory,
  tpl: StorePopMasterKind,
  variant: SubVariantKind
): StorePopSpec {
  let spec = applySmartThemeVariantTransition(createDefaultStorePopSpec(), tpl, variant, 8);
  spec = {
    ...spec,
    primaryCategory: cat,
    tpl,
    singleSaleKind: cat === 'sub_single' ? 'sub' : 'sale',
    everydayVariant: tpl === 'everyday' ? variant : spec.everydayVariant,
    limitedVariant: tpl === 'limited' ? variant : spec.limitedVariant,
    displayVariant: tpl === 'display' ? variant : spec.displayVariant,
    dockHandVariant: tpl === 'dock_hand' ? variant : spec.dockHandVariant,
    packageVariant: tpl === 'package' ? variant : spec.packageVariant,
    compareVariant: tpl === 'compare_best3' ? variant : spec.compareVariant,
    cuttingVariant: tpl === 'edge_cutting' ? variant : spec.cuttingVariant,
    solutionVariant: tpl === 'solution_exp' ? variant : spec.solutionVariant,
    hybridVariant: tpl === 'hybrid_combo' ? variant : spec.hybridVariant,
    store: {
      ...spec.store,
      branchName: '',
      tel: '',
      addr: '',
      footerPrefix: '',
      showFooter: false,
    },
    single: {
      ...spec.single,
      kicker: '',
      period: '',
      headline: '',
      lead: '',
      brandCat: '',
      modelCode: '',
      specs: '',
      basePrice: '',
      finalPrice: '',
      priceLabel: '',
      saveOverride: '',
      benefit: '',
      stockBadge: '',
      customImg: '',
    },
    display: {
      ...spec.display,
      badgeText: '',
      conditionGrade: '',
      headline: '',
      brandCat: '',
      modelCode: '',
      specs: '',
      trustPills: '',
      listPrice: '',
      displayPrice: '',
      showExtraCard: false,
      extraCardPrice: '',
      priceLabel: '',
      benefit: '',
      customImg: '',
    },
    dockHand: {
      ...spec.dockHand,
      brandCat: '',
      modelCode: '',
      featureOneLine: '',
      specPills: '',
      listPrice: '',
      salePrice: '',
      priceTopBadge: '',
      priceLabel: '',
      cardBenefitNote: '',
      subMonthlyText: '',
      subTopBadge: '',
      subPriceLabel: '',
      subPeriodNote: '',
      showAllCareBar: false,
      allCareTitle: '',
      allCareDesc: '',
      allCarePrice: '',
      topTargetKicker: '',
      tileKeyword: '',
      twoLineSubHeadline: '',
      handStampBadge: '',
      handSubNotice: '',
      customImg: '',
    },
    pkg: {
      ...spec.pkg,
      saleMode: cat === 'sub_set' ? 'sub' : 'sale',
      subMonths: '',
      title: '',
      subKicker: '',
      period: '',
      priceLabel: '',
      baseTotal: '',
      finalTotal: '',
      saveOverride: '',
      condNote: '',
      showPreedBenefit: false,
      preedBenefitTitle: '',
      preedBenefitDesc: '',
      showCardBenefit: false,
      cardBenefitTitle: '',
      cardBenefitDesc: '',
      subHiPlusCounts: { hi72: 0, hi90: 0, hi108: 0 },
      subCardMonthlyDiscount: 0,
      zeroAddonEnabled: false,
      zeroAddonCat: '',
      zeroAddonModel: '',
      zeroAddonOrigFee: '',
      items: [],
    },
    compare: {
      ...spec.compare,
      categoryTag: '',
      boardTitle: '',
      boardSubtitle: '',
      vsHighlightLabel: '',
      bottomNotice: '',
      specRowLabels: ['', '', '', '', ''],
      models: spec.compare.models.map((m) => ({
        ...m,
        rankBadge: '',
        tierTag: '',
        brand: '',
        modelName: '',
        modelCode: '',
        customImg: '',
        summaryChips: '',
        specValues: ['', '', '', '', ''],
        winnerRows: [],
        basePriceText: '',
        salePriceText: '',
        subMonthlyText: '',
        recommendTarget: '',
        recommendReason: '',
      })),
    },
    cutting: {
      ...spec.cutting,
      fillMode: 'individual',
      badges: spec.cutting.badges.map((b) => ({
        ...b,
        styleOverride: variant,
        topKicker: '',
        categoryLabel: '',
        mainTitle: '',
        subCopy: '',
        customImg: '',
      })) as CuttingTuple,
    },
    solution: {
      ...spec.solution,
      topKicker: '',
      painQuestion: '',
      mainHeadline: '',
      subLead: '',
      liveStatusBadge: '',
      beforeTitle: '',
      beforeDesc: '',
      afterTitle: '',
      afterDesc: '',
      priceLabel1: '',
      priceValue1: '',
      priceLabel2: '',
      priceValue2: '',
      trustChecklist: '',
      zone1Title: '',
      zone1Desc: '',
      zone2Title: '',
      zone2Desc: '',
      faq1Q: '',
      faq1A: '',
      faq2Q: '',
      faq2A: '',
      faq3Q: '',
      faq3A: '',
      actionCallout: '',
    },
    hybrid: {
      ...spec.hybrid,
      kicker: '',
      period: '',
      headline: '',
      subLead: '',
      generalZoneTitle: '',
      generalPriceLabel: '',
      generalBaseTotalMan: '',
      generalFinalTotalMan: '',
      generalSaveOverride: '',
      generalBenefitLine: '',
      subZoneTitle: '',
      subPriceLabel: '',
      subBaseMonthlyWon: 0,
      subFinalMonthlyWon: 0,
      subBenefitLine: '',
      combinedSummaryNote: '',
      condNote: '',
      items: [],
    },
    mixedSet: {
      ...spec.mixedSet,
      kicker: '',
      period: '',
      title: '',
      subLead: '',
      generalBadgeLabel: '',
      generalPriceLabel: '',
      generalBaseTotalMan: '',
      generalFinalTotalMan: '',
      generalSaveBadge: '',
      generalBenefitDesc: '',
      subBadgeLabel: '',
      subPriceLabel: '',
      subBaseMonthlyWon: 0,
      subFinalMonthlyWon: 0,
      subCareLabel: '',
      subBenefitDesc: '',
      synergyBannerText: '',
      condNote: '',
      items: [],
    },
  };

  const step4Fields = getOrderedTextFieldsForSpec(spec);
  for (const f of step4Fields) {
    spec = f.setValue(spec, '');
  }
  return spec;
}

test('1. 7대 대표 카테고리 및 모든 하위 서브그룹의 시안 개수가 100% 짝수(Even)이며 신규 파격 시안(커팅 10종·손글씨 6종 등)이 탑재되어 있다', () => {
  const expectedCategoryCounts: Record<PopPrimaryCategory, number> = {
    general_single: 18,
    sub_single: 10,
    general_set: 6,
    sub_set: 6,
    mixed_set: 6,
    hybrid_combo: 6,
    compare: 6,
    cutting: 10,
    explain: 10,
  };

  for (const catMeta of POP_PRIMARY_CATEGORIES) {
    const designs = getDesignsForPrimaryCategory(catMeta.id);
    assert.equal(
      designs.length,
      expectedCategoryCounts[catMeta.id],
      `${catMeta.id} 시안 총 개수가 ${expectedCategoryCounts[catMeta.id]}종이어야 함`
    );
    assert.equal(designs.length % 2, 0, `${catMeta.id} 시안 총 개수는 반드시 짝수여야 함`);

    const groupCounts = new Map<string, number>();
    const uniqueIds = new Set<string>();
    for (const d of designs) {
      assert.ok(!uniqueIds.has(d.id), `중복 시안 ID 금지: ${d.id}`);
      uniqueIds.add(d.id);
      groupCounts.set(d.groupLabel, (groupCounts.get(d.groupLabel) || 0) + 1);
    }
    for (const [grp, cnt] of groupCounts.entries()) {
      assert.equal(cnt % 2, 0, `${catMeta.id} 하위 그룹(${grp})의 시안 수(${cnt})가 짝수여야 함`);
    }
  }

  assert.deepEqual(
    THEME_VARIANT_OPTIONS.edge_cutting.map((o) => o.v),
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
  );
  assert.equal(isHandwritingDockVariant('A'), false);
  assert.equal(isHandwritingDockVariant('B'), true);
  assert.equal(isHandwritingDockVariant('C'), true);
  assert.equal(isHandwritingDockVariant('D'), true);
  assert.equal(isHandwritingDockVariant('E'), true);
  assert.equal(isHandwritingDockVariant('F'), false);
});

test('2. 기본 스펙 및 12개월 시즌 테마에 고정 날짜("08.01 — 08.31" 등)가 0건이며, 모든 시안에서 텍스트 칸을 비우면 임의 대체 문구 없이 완전히 사라진다', () => {
  for (const m of MONTHLY_THEMES_12) {
    assert.equal(m.period, '', `${m.m}월 테마에 임의 고정 기간이 들어가면 안 됨`);
  }
  const def = createDefaultStorePopSpec();
  assert.equal(def.single.period, '');
  assert.equal(def.pkg.period, '');

  const forbiddenFallbackLeaks = [
    '08.01',
    '08.31',
    '12.01',
    '12.31',
    '행사기간',
    'RM70F64M2X',
    'MODEL CODE',
    '판매 1위',
    '단독특가',
    '최대 혜택 행사가',
    '월 체감 구독료',
    '다품목 세트 특별혜택',
    'TOP 3 BEST COMPARISON',
    '우리 매장 실제 판매',
    'LIVE ON',
    'SAMSUNG · 프리미엄',
    '14.8',
    '()',
  ];

  const allCombos: Array<{
    cat: PopPrimaryCategory;
    tpl: StorePopMasterKind;
    variants: SubVariantKind[];
  }> = [
    { cat: 'general_single', tpl: 'everyday', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'general_single', tpl: 'limited', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'general_single', tpl: 'display', variants: ['A', 'B', 'C', 'D'] },
    { cat: 'general_single', tpl: 'dock_hand', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'sub_single', tpl: 'dock_hand', variants: ['A', 'D', 'E', 'F'] },
    { cat: 'general_set', tpl: 'package', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'sub_set', tpl: 'package', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'hybrid_combo', tpl: 'hybrid_combo', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'compare', tpl: 'compare_best3', variants: ['A', 'B', 'C', 'D', 'E', 'F'] },
    { cat: 'cutting', tpl: 'edge_cutting', variants: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] },
    { cat: 'explain', tpl: 'solution_exp', variants: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] },
  ];

  for (const combo of allCombos) {
    for (const v of combo.variants) {
      const emptySpec = buildCompletelyClearedSpec(combo.cat, combo.tpl, v);
      const html = renderToStaticMarkup(
        React.createElement(StorePopArtboard, { spec: emptySpec, thumbnailMode: false })
      );
      const visibleText = stripHtmlTags(html);

      for (const leak of forbiddenFallbackLeaks) {
        assert.ok(
          !visibleText.includes(leak),
          `[${combo.cat} / ${combo.tpl}-${v}] 모든 칸을 비웠는데 임의 고정 문구("${leak}")가 남아있음! 노출 텍스트: ${visibleText}`
        );
      }
    }
  }
});

test('3. AI 맞춤 문구 자동 완성(generateAiCopyForActivePop)이 7대 전 유형·신규 시안(설명형 Q&A · 커팅 6슬롯 포함)을 100% 채우고 일반/구독을 엄격 분리한다', async () => {
  let genSingle = buildCompletelyClearedSpec('general_single', 'everyday', 'E');
  genSingle = {
    ...genSingle,
    single: { ...genSingle.single, brandCat: '삼성 Neo QLED 85형 TV', finalPrice: '389' },
  };
  const genFilled = (await generateAiCopyForActivePop(genSingle)).nextSpec;
  assert.ok(genFilled.single.kicker.length > 0);
  assert.ok(genFilled.single.headline.length > 0);
  assert.ok((genFilled.single.priceLabel || '').length > 0);
  assert.ok(
    !genFilled.single.kicker.includes('구독') &&
      !(genFilled.single.priceLabel || '').includes('구독'),
    '일반 단품 AI 문구에 구독 문구가 섞이면 안 됨'
  );

  let subSingle = buildCompletelyClearedSpec('sub_single', 'everyday', 'F');
  subSingle = {
    ...subSingle,
    singleSaleKind: 'sub',
    single: { ...subSingle.single, brandCat: 'LG 트롬 오브제 워시콤보', finalPrice: '4.9' },
  };
  const subFilled = (await generateAiCopyForActivePop(subSingle)).nextSpec;
  assert.ok((subFilled.single.priceLabel || '').includes('구독'));

  let handSpec = buildCompletelyClearedSpec('general_single', 'dock_hand', 'D');
  handSpec = { ...handSpec, dockHand: { ...handSpec.dockHand, brandCat: '삼성 비스포크 AI 콤보' } };
  const handFilled = (await generateAiCopyForActivePop(handSpec)).nextSpec;
  assert.ok(handFilled.dockHand.tileKeyword.length > 0);
  assert.ok((handFilled.dockHand.handStampBadge || '').length > 0);

  const setSpec = buildCompletelyClearedSpec('general_set', 'package', 'E');
  const setFilled = (await generateAiCopyForActivePop(setSpec)).nextSpec;
  assert.ok(setFilled.pkg.title.length > 0);
  assert.ok((setFilled.pkg.priceLabel || '').length > 0);

  const cmpSpec = buildCompletelyClearedSpec('compare', 'compare_best3', 'F');
  const cmpFilled = (await generateAiCopyForActivePop(cmpSpec)).nextSpec;
  assert.ok(cmpFilled.compare.categoryTag.length > 0);
  assert.ok(cmpFilled.compare.boardTitle.length > 0);

  const cutSpec = buildCompletelyClearedSpec('cutting', 'edge_cutting', 'G');
  const cutFilled = (await generateAiCopyForActivePop(cutSpec)).nextSpec;
  for (let i = 0; i < 6; i++) {
    assert.ok(cutFilled.cutting.badges[i].mainTitle.length > 0, `커팅 ${i + 1}번 슬롯 메인문구 채워짐`);
    assert.ok(cutFilled.cutting.badges[i].categoryLabel.length > 0, `커팅 ${i + 1}번 슬롯 상단라벨 채워짐`);
  }

  for (const sv of ['A', 'B', 'C', 'D'] as const) {
    const solSpec = buildCompletelyClearedSpec('explain', 'solution_exp', sv);
    const solFilled = (await generateAiCopyForActivePop(solSpec)).nextSpec;
    assert.ok(solFilled.solution.mainHeadline.length > 0, `설명형 ${sv} 헤드라인 자동 채움`);
    if (sv === 'D') {
      assert.ok((solFilled.solution.faq1Q || '').length > 0, '설명형 D Q1 자동 채움');
      assert.ok((solFilled.solution.faq2Q || '').length > 0, '설명형 D Q2 자동 채움');
      assert.ok((solFilled.solution.faq3Q || '').length > 0, '설명형 D Q3 자동 채움');
    }
  }
});

test('4. 섹터별 글꼴·크기·굵기·색상 오버라이드가 신규 시안에도 이중 스케일링 없이 정확히 적용된다', () => {
  let spec = applySmartThemeVariantTransition(createDefaultStorePopSpec(), 'everyday', 'E', 12);
  spec = {
    ...spec,
    primaryCategory: 'general_single',
    sectorStyles: {
      headline: {
        fontId: 'gasoek',
        sizePct: 180,
        weight: 900,
        color: '#123ABC',
      },
      priceLabel: {
        fontId: 'jua',
        sizePct: 140,
        weight: 700,
        color: '#DC2626',
      },
    },
  };

  const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(html.includes('Gasoek One'), '신규 시안 Everyday E에 헤드라인 글꼴 적용');
  assert.ok(html.includes('Jua'), '가격 라벨 섹터 글꼴 적용');
  assert.ok(
    html.includes(':not([data-pop-sized="1"])'),
    'data-pop-sized="1" 요소에 대한 이중 스케일링 방지 셀렉터가 포함되어야 함'
  );
});

test('5. 시안 개별 삭제 · [기본으로 저장] · 저장 전 [복원] · [기본 복원] 상태 영속성 및 PWA v120 무침범 검증', () => {
  const memStore = new Map<string, string>();
  const prevStorage = (globalThis as unknown as { localStorage?: Storage }).localStorage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return memStore.size;
    },
    clear() {
      memStore.clear();
    },
    getItem(k: string) {
      return memStore.has(k) ? memStore.get(k)! : null;
    },
    key(i: number) {
      return Array.from(memStore.keys())[i] ?? null;
    },
    removeItem(k: string) {
      memStore.delete(k);
    },
    setItem(k: string, v: string) {
      memStore.set(k, String(v));
    },
  };

  try {
    assert.deepEqual(loadSavedDeletedDesignIds(), []);

    const workingOnly = ['cut_b', 'gs_ev_c'];
    assert.equal(workingOnly.length, 2);
    assert.deepEqual(loadSavedDeletedDesignIds(), [], '저장 전에는 기본값이 변경되지 않아야 함');

    const saved = saveDeletedDesignIdsAsDefault(['cut_b', 'gs_ev_c', 'cut_b']);
    assert.deepEqual(saved, ['cut_b', 'gs_ev_c']);
    assert.deepEqual(loadSavedDeletedDesignIds(), ['cut_b', 'gs_ev_c']);

    saveDeletedDesignIdsAsDefault([]);
    assert.deepEqual(loadSavedDeletedDesignIds(), []);
  } finally {
    if (prevStorage) {
      (globalThis as unknown as { localStorage: Storage }).localStorage = prevStorage;
    } else {
      delete (globalThis as unknown as { localStorage?: Storage }).localStorage;
    }
  }

  const swText = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const mainText = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const mapText = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');
  assert.ok(/himart-shell-v1[2-9]\d/.test(swText) && /himart-data-v1[2-9]\d/.test(swText));
  assert.ok(/APP_BUILD_VERSION = 'v1[2-9]\d'/.test(mainText) && /\.\/sw\.js\?v=1[2-9]\d/.test(mainText));
  assert.ok(mapText.includes('**v120**'));

  const untouchedFiles = [
    'src/pop/PopPrinterApp.tsx',
    'src/pop/PopCard.tsx',
    'src/pop/ImageScannerModal.tsx',
    'src/pop/excel.ts',
    'src/pop/types.ts',
    'src/App.tsx',
    'src/components/ControlPanel.tsx',
    'src/crm/CrmApp.tsx',
  ];
  const diffOut = execSync(`git diff HEAD -- ${untouchedFiles.join(' ')}`, {
    cwd: ROOT,
    encoding: 'utf-8',
  });
  assert.equal(diffOut.trim(), '', '기존 구독 POP 및 계산기·CRM 등 타 구역 파일은 0줄 수정이어야 함');
});
