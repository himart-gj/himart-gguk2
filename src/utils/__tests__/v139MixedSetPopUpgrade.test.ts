import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import { generateAiCopyForActivePop } from '../../pop/storePopAiAssistant';
import { POP_PRIMARY_CATEGORIES } from '../../pop/storePopIspConfig';
import {
  computeAutoMixedSetStageLayout,
  createDefaultMixedSetFields,
  createDefaultMixedSetItem,
  mapLiveQuoteSnapshotToMixedSetPop,
  MIXED_SET_QUICK_PRESETS,
  recalculateMixedSetTotals,
} from '../../pop/storePopMixedSetConfig';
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
  getManualColorSlotsForSpec,
  getOrderedTextFieldsForSpec,
  getWizardStepsForCategory,
} from '../../pop/storePopWizardConfig';

const ROOT = process.cwd();

test('1. [v139] 1단계 3×3 대칭 9대 카테고리 구성: 기존 비교형(일반vs구독) 100% 보존 + 신규 혼합구매 세트(혼합 세트) 신설', () => {
  assert.equal(POP_PRIMARY_CATEGORIES.length, 9);
  assert.deepEqual(
    POP_PRIMARY_CATEGORIES.map((c) => c.id),
    [
      'general_single',
      'sub_single',
      'hybrid_combo',
      'general_set',
      'sub_set',
      'mixed_set',
      'compare',
      'cutting',
      'explain',
    ]
  );

  const vsCat = POP_PRIMARY_CATEGORIES.find((c) => c.id === 'hybrid_combo');
  const mixedCat = POP_PRIMARY_CATEGORIES.find((c) => c.id === 'mixed_set');
  assert.ok(vsCat && mixedCat);
  assert.equal(vsCat!.shortLabel, '일반vs구독');
  assert.equal(mixedCat!.shortLabel, '혼합 세트');
  assert.equal(mixedCat!.hasBenefitCalcStep, true);
  assert.equal(mixedCat!.allowsTvVideoOutput, true);

  assert.equal(getWizardStepsForCategory('mixed_set').length, 5);

  const designs = getDesignsForPrimaryCategory('mixed_set');
  assert.equal(designs.length, 6, '혼합 세트 시안은 3서브그룹 × 2종 = 6종(짝수)이어야 함');
  assert.deepEqual(
    THEME_VARIANT_OPTIONS.mixed_set.map((o) => o.v),
    ['A', 'B', 'C', 'D', 'E', 'F']
  );

  const fmts = getAllowedFormatsForCategory('mixed_set', 'mixed_set').map((f) => f.id);
  for (const f of ['A4', 'A4_LANDSCAPE', 'A3', 'A3_LANDSCAPE', 'A3_SPLIT_A4_2UP', 'A5_2UP', 'TV_16_9'] as const) {
    assert.ok(fmts.includes(f), `혼합 세트는 ${f} 규격을 지원해야 함`);
  }
});

test('2. [v139] 혼합구매 세트(일반 품목군 + 구독 품목군 + 0원 결합) 통합 수리 연산 · 카드 캡핑 · 취소선 역전 차단 검증', () => {
  const items = computeAutoMixedSetStageLayout([
    createDefaultMixedSetItem({
      id: 'g1',
      purchaseType: 'general',
      cat: '75형 QLED TV',
      model: 'KQ75QD70AFXKR',
      basePriceMan: '289',
      finalPriceMan: '239',
    }),
    createDefaultMixedSetItem({
      id: 'g2',
      purchaseType: 'general',
      cat: '비스포크 냉장고',
      model: 'RF85C9001AP',
      basePriceMan: '279',
      finalPriceMan: '235',
    }),
    createDefaultMixedSetItem({
      id: 's1',
      purchaseType: 'sub',
      cat: '비스포크 AI 콤보',
      model: 'WD25DB8995BZ',
      subPeriod: 60,
      monthlyFee: 64900,
    }),
    createDefaultMixedSetItem({
      id: 's2',
      purchaseType: 'sub',
      cat: '6인용 IH 전기밥솥',
      model: 'CRP-DHP0610FD',
      subPeriod: 60,
      monthlyFee: 15900,
      isZeroAddon: true,
      zeroOrigNote: '월 15,900원 상당',
    }),
  ]);

  // 4품목 모두 한 무대에 자동 정렬 좌표(0 < cx < 1)를 부여받아야 함
  assert.equal(items.length, 4);
  for (let i = 0; i < items.length; i++) {
    assert.ok(items[i].cx > 0.05 && items[i].cx < 0.95);
    if (i > 0) assert.ok(items[i].cx > items[i - 1].cx, '무대 좌→우 순서로 나란히 정렬되어야 함');
  }

  let ms = recalculateMixedSetTotals({
    mixedSet: {
      ...createDefaultMixedSetFields(),
      subCardId: 'lotte',
      subCardTierId: 'lotte-30',
      subHiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 },
      items,
    },
  });

  // 일반 합산: 기준가 289+279=568만, 행사가 239+235=474만
  assert.equal(ms.generalBaseTotalMan, '568');
  assert.equal(ms.generalFinalTotalMan, '474');
  assert.ok(ms.generalSaveBadge.includes('94'));

  // 구독 합산: +0원 결합(15,900원)은 월 청구 합산에서 제외되어 기본 64,900원만 합산 후 카드+Hi구독플러스 차감
  assert.equal(ms.subBaseMonthlyWon, 64900);
  assert.ok(ms.subFinalMonthlyWon < 64900 && ms.subFinalMonthlyWon >= 0);
  assert.ok(ms.subBenefitDesc.includes('+0원 결합'));
  assert.ok(!ms.subBenefitDesc.includes('청구할인'));

  // 원 구독료 초과 할인 시 0원 캡핑 검증
  const capped = recalculateMixedSetTotals({
    mixedSet: {
      ...ms,
      items: items.map((it) => (it.id === 's1' ? { ...it, monthlyFee: 11000 } : it)),
      subCardId: 'lotte',
      subCardTierId: 'lotte-150',
      subHiPlusCounts: { hi72: 2, hi90: 0, hi108: 0 },
    },
  });
  assert.equal(capped.subFinalMonthlyWon, 0, '할인액이 원 구독료를 넘어도 음수가 아닌 0원으로 캡핑되어야 함');

  // 역전 기준가 취소선 렌더링 차단 검증
  let spec = applySmartThemeVariantTransition(createDefaultStorePopSpec(), 'mixed_set', 'A', 12);
  spec = {
    ...spec,
    primaryCategory: 'mixed_set',
    tpl: 'mixed_set',
    mixedSet: {
      ...ms,
      generalBaseTotalMan: '400', // 최종가 474보다 낮은 역전 기준가
      generalFinalTotalMan: '474',
    },
  };
  const html = renderToStaticMarkup(React.createElement(StorePopArtboard, { spec }));
  assert.ok(!html.includes('400만'), '최종가보다 낮은 역전 기준가는 절대 노출되면 안 됨');
  assert.ok(html.includes('474'), '최종 일반구매 세트 가격 474는 정상 노출되어야 함');
});

test('3. [v139] 혼합 세트 6종 디자인(A~F) × 3종 스타터 프리셋 × 세로/가로/4K TV 렌더링 및 공정위 금칙어 0건 검증', () => {
  const variants = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
  assert.equal(MIXED_SET_QUICK_PRESETS.length, 3);

  for (const preset of MIXED_SET_QUICK_PRESETS) {
    const built = preset.build();
    const ms = recalculateMixedSetTotals({
      mixedSet: {
        ...createDefaultMixedSetFields(),
        ...built,
        subCardId: 'lotte',
        subCardTierId: 'lotte-30',
      },
    });

    for (const v of variants) {
      for (const fmt of ['A4', 'A3_LANDSCAPE', 'TV_16_9'] as const) {
        let spec = applySmartThemeVariantTransition(createDefaultStorePopSpec(), 'mixed_set', v, 12);
        spec = {
          ...spec,
          primaryCategory: 'mixed_set',
          tpl: 'mixed_set',
          mixedSetVariant: v,
          fmt,
          mixedSet: ms,
        };
        assert.equal(resolvePrimaryCategoryForSpec(spec), 'mixed_set');
        assert.equal(getManualColorSlotsForSpec(spec).length, 6);
        assert.ok(getOrderedTextFieldsForSpec(spec).length >= 12);

        const html = renderToStaticMarkup(
          React.createElement(StorePopArtboard, {
            spec,
            forceWide: fmt === 'TV_16_9' ? true : undefined,
          })
        );
        assert.ok(html.includes('store-pop-artboard'));
        assert.ok(html.includes('일반구매'), `[${v}/${fmt}] 무대 품목 일반구매 태그가 렌더링되어야 함`);
        assert.ok(
          html.includes('구독') || html.includes('0원'),
          `[${v}/${fmt}] 무대 품목 구독/0원결합 태그가 렌더링되어야 함`
        );
        for (const rule of FORBIDDEN_POP_RULES) {
          assert.ok(!rule.re.test(html), `[${preset.id}/${v}/${fmt}] 금칙어(${rule.label}) 노출 금지`);
        }
      }
    }
  }
});

test('4. [v139] 메인 계산기 혼합 견적 브릿지 & 만능 AI 한 번에 채우기(혼합세트 vs 일반vs구독 비교 정확 분기) 검증', async () => {
  const mapped = mapLiveQuoteSnapshotToMixedSetPop({
    activeQuoteMode: 'hybrid',
    hybridPlan: {
      generalItems: [
        { id: '1', category: '75형 TV', modelName: 'KQ75QD70', quantity: 1, unitPrice: 2390000 },
        { id: '2', category: '4도어 냉장고', modelName: 'RF85C90', quantity: 1, unitPrice: 2350000 },
      ],
      instantDiscount: 300000,
      items: [
        { id: '3', category: '세탁건조기', modelName: 'WD25DB8995BZ', period: 60, monthlyFee: 64900 },
      ],
      selectedCardId: 'lotte',
      selectedCardTierId: 'lotte-30',
      hiPlusCounts: { hi72: 1, hi90: 0, hi108: 0 },
    } as any,
    prevMixedSet: createDefaultMixedSetFields(),
  });

  assert.equal(mapped.importedGenCount, 2);
  assert.equal(mapped.importedSubCount, 1);
  assert.equal(mapped.nextMixedSet.items.length, 3);
  assert.equal(mapped.nextMixedSet.generalBaseTotalMan, '474');
  assert.equal(mapped.nextMixedSet.generalFinalTotalMan, '444');
  assert.equal(mapped.nextMixedSet.subBaseMonthlyWon, 64900);
  assert.ok(mapped.nextMixedSet.subFinalMonthlyWon < 64900);

  // (A) 혼합구매 세트 자연어 프롬프트 → mixed_set 자동 라우팅
  const baseSpec = createDefaultStorePopSpec();
  const mixedRes = await autofillPopSpecFromFreeformPrompt({
    spec: baseSpec,
    promptText:
      '75형 TV KQ75QD70 일반구매 239만원 + 냉장고 RF85C90 일반구매 235만원 + 워시콤보 WD25DB8995BZ 60개월 구독 월 49,900원 + 밥솥 CRP-DHP0610FD 0원 결합 혼수 혼합세트 만들어줘',
    allowCategorySwitch: true,
  });
  assert.equal(mixedRes.targetCategory, 'mixed_set');
  assert.equal(mixedRes.nextSpec.tpl, 'mixed_set');
  assert.ok(mixedRes.nextSpec.mixedSet.items.some((x) => x.purchaseType === 'general'));
  assert.ok(mixedRes.nextSpec.mixedSet.items.some((x) => x.purchaseType === 'sub'));

  // (B) 비교형 자연어 프롬프트 → hybrid_combo(일반vs구독) 유지 검증
  const vsRes = await autofillPopSpecFromFreeformPrompt({
    spec: baseSpec,
    promptText: 'WD25DB8995BZ 일반구매 374만원 vs 60개월 구독 월 42,900원 양면 비교 POP',
    allowCategorySwitch: true,
  });
  assert.equal(vsRes.targetCategory, 'hybrid_combo');

  // (C) 혼합 세트 AI 맞춤 문구 생성 검증
  const copyRes = await generateAiCopyForActivePop(mixedRes.nextSpec);
  assert.ok(copyRes.nextSpec.mixedSet.title.length > 0);
  assert.ok(copyRes.nextSpec.mixedSet.generalPriceLabel.length > 0);
  assert.ok(copyRes.nextSpec.mixedSet.subPriceLabel.length > 0);
});

test('5. [v139] 기존 구독 POP 및 비-POP 코드 0줄 수정(Zero Non-POP Diff) 무침범 검증', () => {
  const step12Src = fs.readFileSync(path.join(ROOT, 'src/pop/StorePopWizardStep1And2.tsx'), 'utf-8');
  assert.ok(step12Src.includes('grid-cols-3'), '1단계 9대 카테고리가 3x3 대칭 그리드로 배치되어야 함');

  const diffFiles = execSync('git status --porcelain', { cwd: ROOT, encoding: 'utf-8' })
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.slice(3).trim());

  const forbiddenProtectedPaths = [
    'src/App.tsx',
    'src/types/proposal.ts',
    'src/pop/PopPrinterApp.tsx',
    'src/pop/PopCard.tsx',
    'src/pop/ImageScannerModal.tsx',
    'src/pop/PopTypeSelectModal.tsx',
  ];
  for (const fp of forbiddenProtectedPaths) {
    assert.ok(!diffFiles.includes(fp), `보호 대상 파일(${fp})은 절대 수정되면 안 됨`);
  }
});
