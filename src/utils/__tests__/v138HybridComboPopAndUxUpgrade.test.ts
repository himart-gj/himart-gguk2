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
  applyHybridModePresetLabels,
  createDefaultHybridComboFields,
  createDefaultHybridComboItem,
  HybridComboMode,
  mapLiveQuoteSnapshotToHybridPop,
  recalculateHybridComboTotals,
} from '../../pop/storePopHybridConfig';
import { POP_PRIMARY_CATEGORIES } from '../../pop/storePopIspConfig';
import {
  applySmartThemeVariantTransition,
  createDefaultStorePopSpec,
  FORBIDDEN_POP_RULES,
  resolvePrimaryCategoryForSpec,
  THEME_VARIANT_OPTIONS,
} from '../../pop/storePopStudioConfig';
import { autofillPopSpecFromFreeformPrompt } from '../../pop/storePopUniversalAiBuilder';
import {
  getAllowedFormatsForCategory,
  getDesignsForPrimaryCategory,
  getOrderedTextFieldsForSpec,
} from '../../pop/storePopWizardConfig';

const ROOT = process.cwd();

test('1. [v138] 8대 카테고리(4x2) 일반+구독(hybrid_combo) 등록 및 3서브그룹×2종=6종 짝수 시안 카탈로그 무결성 검증', () => {
  assert.equal(POP_PRIMARY_CATEGORIES.length, 9);
  const hybCat = POP_PRIMARY_CATEGORIES.find((c) => c.id === 'hybrid_combo');
  assert.ok(hybCat, 'hybrid_combo 대표 카테고리가 존재해야 함');
  assert.equal(hybCat!.shortLabel, '일반vs구독');
  assert.equal(hybCat!.allowsTvVideoOutput, true);

  const designs = getDesignsForPrimaryCategory('hybrid_combo');
  assert.equal(designs.length, 6, '일반+구독 시안은 총 6종(짝수)이어야 함');
  assert.deepEqual(
    THEME_VARIANT_OPTIONS.hybrid_combo.map((o) => o.v),
    ['A', 'B', 'C', 'D', 'E', 'F']
  );

  const fmts = getAllowedFormatsForCategory('hybrid_combo', 'hybrid_combo').map((f) => f.id);
  for (const requiredFmt of ['A4', 'A4_LANDSCAPE', 'A3', 'A3_LANDSCAPE', 'A5_2UP', 'TV_16_9'] as const) {
    assert.ok(fmts.includes(requiredFmt), `${requiredFmt} 규격이 지원되어야 함`);
  }
});

test('2. [v138] 일반+구독 3대 동시 연출 방식(single_vs_sub / single_plus_single / set_plus_set) 정밀 수리 연산 · 카드 할인 캡핑 · 가격 역전 차단 검증', () => {
  // (A) 한 모델 일반 vs 구독 비교형
  let fields = applyHybridModePresetLabels(createDefaultHybridComboFields(), 'single_vs_sub');
  fields.items = [
    createDefaultHybridComboItem({
      id: 'hyb_gen_1',
      purchaseType: 'general',
      cat: '삼성 비스포크 AI 콤보',
      model: 'WD25DB8995BZ',
      brand: '삼성',
      basePriceMan: '419',
      finalPriceMan: '419',
    }),
    createDefaultHybridComboItem({
      id: 'hyb_sub_1',
      purchaseType: 'sub',
      cat: '삼성 비스포크 AI 콤보',
      model: 'WD25DB8995BZ',
      brand: '삼성',
      subPeriod: 60,
      baseMonthlyWon: 64900,
      finalMonthlyWon: 64900,
    }),
  ];
  fields = recalculateHybridComboTotals({
    hybrid: {
      ...fields,
      subPeriod: 60,
      subCardId: 'lotte',
      subCardTierId: 'lotte-30',
      subHiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 },
    },
    instantDiscMan: '25',
    extraPointMan: '5',
    manualCardCashbackMan: '15',
  });

  assert.equal(fields.generalBaseTotalMan, '419');
  assert.equal(fields.generalFinalTotalMan, '374');
  assert.ok(fields.generalBenefitLine.includes('즉시할인'));
  assert.ok(!fields.generalBenefitLine.includes('청구할인'), '청구할인 금칙어가 포함되면 안 됨');
  assert.equal(fields.subBaseMonthlyWon, 64900);
  assert.ok(fields.subFinalMonthlyWon < 64900, '카드+Hi구독플러스 차감 후 월 체감가가 낮아져야 함');

  // (B) 원 구독료가 카드+구독플러스 할인액보다 작을 때 음수 방지(0원 하한 캡핑)
  const capped = recalculateHybridComboTotals({
    hybrid: {
      ...fields,
      items: [
        fields.items[0],
        {
          ...fields.items[1],
          baseMonthlyWon: 9900,
        },
      ],
      subCardId: 'lotte',
      subCardTierId: 'lotte-150',
      subHiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
    },
  });
  assert.equal(capped.subFinalMonthlyWon, 0, '카드+구독지원금이 원 구독료를 초과해도 음수가 아닌 0원으로 캡핑되어야 함');

  // (C) 기준가가 최종가보다 낮거나 같을 때 취소선 역전 원천 차단
  let spec = applySmartThemeVariantTransition(createDefaultStorePopSpec(), 'hybrid_combo', 'A', 12);
  spec = {
    ...spec,
    primaryCategory: 'hybrid_combo',
    tpl: 'hybrid_combo',
    hybrid: {
      ...fields,
      generalBaseTotalMan: '350', // 최종가 374보다 낮은 역전 기준가 주입
      generalFinalTotalMan: '374',
    },
  };
  const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(!html.includes('기준가 350만원'), '최종가보다 낮은 역전 기준가 취소선은 절대 렌더링되면 안 됨');
  assert.ok(html.includes('374'), '최종 혜택가 374만원은 정상 렌더링되어야 함');
});

test('3. [v138] 6종 시안(A~F) × 3대 연출 모드 × 세로/가로/4K 와이드 렌더링 및 금칙어 0건 검증', () => {
  const modes: HybridComboMode[] = ['single_vs_sub', 'single_plus_single', 'set_plus_set'];
  const variants = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

  for (const mode of modes) {
    let hyb = applyHybridModePresetLabels(createDefaultHybridComboFields(), mode);
    if (mode === 'single_vs_sub') {
      hyb.items = [
        createDefaultHybridComboItem({
          id: 'h_gen',
          purchaseType: 'general',
          cat: 'LG 트롬 오브제 워시콤보',
          model: 'FH25EAE',
          brand: 'LG전자',
          specs: '25/15kg 올인원, 인버터 히트펌프',
          basePriceMan: '469',
          finalPriceMan: '469',
        }),
        createDefaultHybridComboItem({
          id: 'h_sub',
          purchaseType: 'sub',
          cat: 'LG 트롬 오브제 워시콤보',
          model: 'FH25EAE',
          brand: 'LG전자',
          specs: '25/15kg 올인원, 인버터 히트펌프',
          subPeriod: 60,
          baseMonthlyWon: 74900,
          finalMonthlyWon: 52900,
        }),
      ];
      hyb = recalculateHybridComboTotals({ hybrid: hyb, instantDiscMan: '35' });
    } else if (mode === 'single_plus_single') {
      hyb.items = [
        createDefaultHybridComboItem({
          id: 'g1',
          purchaseType: 'general',
          cat: '삼성 QLED 75형 TV',
          model: 'KQ75QD70AFXKR',
          brand: '삼성',
          specs: '퀀텀닷 4K, 스마트 캘리브레이션',
          basePriceMan: '289',
          finalPriceMan: '239',
        }),
        createDefaultHybridComboItem({
          id: 's1',
          purchaseType: 'sub',
          cat: '비스포크 정수기',
          model: 'RWP71411AAP',
          brand: '삼성',
          specs: '4단계 정수, 방문 필터케어',
          subPeriod: 60,
          baseMonthlyWon: 29900,
          finalMonthlyWon: 14900,
        }),
      ];
      hyb = recalculateHybridComboTotals({ hybrid: hyb });
    } else {
      hyb.items = [
        createDefaultHybridComboItem({
          id: 'g1',
          purchaseType: 'general',
          cat: '75형 QLED TV',
          model: 'KQ75QD70',
          brand: '삼성',
          basePriceMan: '289',
          finalPriceMan: '239',
        }),
        createDefaultHybridComboItem({
          id: 'g2',
          purchaseType: 'general',
          cat: '4도어 냉장고',
          model: 'RF85C90',
          brand: '삼성',
          basePriceMan: '310',
          finalPriceMan: '259',
        }),
        createDefaultHybridComboItem({
          id: 's1',
          purchaseType: 'sub',
          cat: '올인원 세탁건조기',
          model: 'WD25DB8995BZ',
          brand: '삼성',
          subPeriod: 60,
          baseMonthlyWon: 64900,
          finalMonthlyWon: 42900,
        }),
        createDefaultHybridComboItem({
          id: 's2',
          purchaseType: 'sub',
          cat: 'IH 전기밥솥',
          model: 'CRP-DHP0610FD',
          brand: '쿠쿠',
          subPeriod: 60,
          baseMonthlyWon: 15900,
          finalMonthlyWon: 0,
          isZeroAddon: true,
        }),
      ];
      hyb = recalculateHybridComboTotals({ hybrid: hyb });
    }

    for (const v of variants) {
      for (const fmt of ['A4', 'A4_LANDSCAPE', 'TV_16_9'] as const) {
        let spec = applySmartThemeVariantTransition(createDefaultStorePopSpec(), 'hybrid_combo', v, 12);
        spec = {
          ...spec,
          primaryCategory: 'hybrid_combo',
          tpl: 'hybrid_combo',
          hybridVariant: v,
          fmt,
          hybrid: hyb,
        };
        assert.equal(resolvePrimaryCategoryForSpec(spec), 'hybrid_combo');
        const fields = getOrderedTextFieldsForSpec(spec);
        assert.ok(fields.length >= 10, 'Step 4 문구 편집 필드가 빠짐없이 연결되어야 함');

        const html = renderToStaticMarkup(
          React.createElement(StorePopArtboard, {
            spec,
            forceWide: fmt === 'TV_16_9' ? true : undefined,
          })
        );
        assert.ok(html.includes('store-pop-artboard'));
        for (const rule of FORBIDDEN_POP_RULES) {
          assert.ok(!rule.re.test(html), `[${mode}/${v}/${fmt}] 금칙어(${rule.label}) 노출 금지`);
        }
      }
    }
  }
});

test('4. [v138] 메인 혼합·일반·구독 견적기 → 일반+구독 POP 1초 브릿지 및 만능 AI 한 줄 자동 완성 검증', async () => {
  // 메인 혼합 견적 스냅샷 매핑 검증
  const mapped = mapLiveQuoteSnapshotToHybridPop({
    activeQuoteMode: 'hybrid',
    hybridPlan: {
      generalItems: [
        { id: '1', category: '85형 TV', modelName: 'KQ85QD80', quantity: 1, unitPrice: 3890000 },
        { id: '2', category: '사운드바', modelName: 'HW-Q990D', quantity: 1, unitPrice: 1290000 },
      ],
      instantDiscount: 400000,
      earnedPoints: 100000,
      manualTierCashback: 200000,
      items: [
        { id: '3', category: '세탁건조기', modelName: 'WD25DB8995BZ', period: 60, monthlyFee: 64900 },
        { id: '4', category: '정수기', modelName: 'RWP71411', period: 60, monthlyFee: 24900 },
      ],
      subscriptionPeriod: 60,
      selectedCardId: 'lotte',
      selectedCardTierId: 'lotte-30',
      hiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 },
    } as any,
    prevHybrid: createDefaultHybridComboFields(),
  });

  assert.equal(mapped.importedGenCount, 2);
  assert.equal(mapped.importedSubCount, 2);
  assert.equal(mapped.detectedMode, 'set_plus_set');
  assert.equal(mapped.nextHybrid.items.length, 4);
  assert.equal(mapped.nextHybrid.generalBaseTotalMan, '518');
  assert.equal(mapped.nextHybrid.generalFinalTotalMan, '448');
  assert.equal(mapped.nextHybrid.subBaseMonthlyWon, 89800);
  assert.ok(mapped.nextHybrid.subFinalMonthlyWon < 89800);

  // AI 한 번에 다 채우기 (vs 비교 및 1+1 결합 자동 판별)
  const baseSpec = createDefaultStorePopSpec();
  const vsRes = await autofillPopSpecFromFreeformPrompt({
    spec: baseSpec,
    promptText: 'WD25DB8995BZ 일반 혜택가 374만원 vs 60개월 가전구독 월 42,900원 한눈 비교 POP',
    allowCategorySwitch: true,
  });
  assert.equal(vsRes.targetCategory, 'hybrid_combo');
  assert.equal(vsRes.nextSpec.tpl, 'hybrid_combo');
  assert.equal(vsRes.nextSpec.hybrid.mode, 'single_vs_sub');
  assert.equal(vsRes.nextSpec.hybrid.generalFinalTotalMan, '374');
  assert.equal(vsRes.nextSpec.hybrid.subBaseMonthlyWon, 42900);

  // AI 맞춤 문구 자동 완성 검증
  const aiCopyRes = await generateAiCopyForActivePop(vsRes.nextSpec);
  assert.ok(aiCopyRes.nextSpec.hybrid.headline.length > 0);
  assert.ok(aiCopyRes.nextSpec.hybrid.generalPriceLabel.length > 0);
  assert.ok(aiCopyRes.nextSpec.hybrid.subPriceLabel.length > 0);
});

test('5. [v138] 기존 UI 개선(현재 1장 단독 인쇄/PDF · 보관함 덮어쓰기 · 실시간 규격 바) 및 타 구역 0줄 수정 무침범 검증', () => {
  const studioSrc = fs.readFileSync(path.join(ROOT, 'src/pop/StorePopStudioView.tsx'), 'utf-8');
  const step35Src = fs.readFileSync(path.join(ROOT, 'src/pop/StorePopWizardStep3To5.tsx'), 'utf-8');
  const swText = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const mainText = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const mapText = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');

  assert.ok(studioSrc.includes('현재 1장 ('), '상단 헤더에 보관함과 분리된 현재 1장 단독 인쇄 버튼이 있어야 함');
  assert.ok(studioSrc.includes('선택 시안 덮어쓰기'), '하단 보관함에 선택 시안 덮어쓰기 버튼이 있어야 함');
  assert.ok(studioSrc.includes('출력 규격:'), '미리보기 상단 실시간 출력 규격 전환 바가 있어야 함');
  assert.ok(step35Src.includes('현재 화면 1장만 인쇄'), 'Step 5에서도 현재 화면 1장만 인쇄 버튼이 제공되어야 함');

  const swMatch = swText.match(/himart-shell-v(\d+)/);
  assert.ok(swMatch && Number(swMatch[1]) >= 138);
  const ver = swMatch[1];
  assert.ok(swText.includes(`himart-data-v${ver}`));
  assert.ok(mainText.includes(`APP_BUILD_VERSION = 'v${ver}'`) && mainText.includes(`./sw.js?v=${ver}`));
  assert.ok(mapText.includes('**v138**'));

  const untouchedFiles = [
    'src/pop/PopPrinterApp.tsx',
    'src/pop/PopCard.tsx',
    'src/pop/ImageScannerModal.tsx',
    'src/pop/excel.ts',
    'src/pop/types.ts',
    'src/pop/PopTypeSelectModal.tsx',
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
