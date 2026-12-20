import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Film,
  Loader2,
  Plus,
  Printer,
  Scissors,
  Sparkles,
  Trash2,
  Tv,
  Type,
  Upload,
  Zap,
} from 'lucide-react';
import {
  AFFILIATE_CARDS,
  AffiliateCardId,
  calculateAutoTierCashback,
} from '../types/proposal';
import { generateAiCopyForActivePop } from './storePopAiAssistant';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import {
  ExplainLandscapeLayoutMode,
  isFreeformExplainFrame,
} from './storePopExplainComposer';
import { StorePopExplainStep2BlockEditor } from './StorePopExplainWizardPanels';
import { StorePopHybridStep3Panel } from './StorePopHybridWizardPanels';
import { StorePopMixedSetStep3Panel } from './StorePopMixedSetWizardPanels';
import {
  CUTTING_APPLIANCE_ICON_OPTIONS,
  CuttingApplianceIconKind,
} from './StorePopCuttingApplianceIcons';
import {
  applyCuttingBadgePatchWithScope,
  buildCompanionCuttingFromCompare,
  buildCuttingSequentialPages,
  CompareToCuttingLinkMode,
  createEmptyCuttingBadge,
  CUTTING_LAYER_LABELS,
  CuttingBadgeItem,
  CuttingLayerKey,
  CuttingLayerZAction,
  CuttingPopStyleCode,
  CuttingSheetGridKind,
  estimateCuttingBadgePhysicalCm,
  isCuttingBadgeMeaningful,
  resetCuttingBadgeTransform,
  resolveCuttingBadgeMetrics,
  resolveCuttingSlotCount,
  SelectedCuttingLayerTarget,
  shiftCuttingLayerOrder,
  SOLUTION_EXP_PRESETS,
  syncCuttingBadgeStyleToAll,
} from './storePopIspConfig';
import {
  createDefaultFreeTextBox,
  FreePopTextBox,
  POP_FONT_CATALOG,
  PopFontFamilyId,
  PopSectorKey,
  SectorStyleOverride,
} from './storePopPaletteAndTypo';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
  CustomExtraDiscountRow,
  formatManwonClean,
  loadLiveQuoteBridgeSnapshot,
  normalizeStrictSubPeriod,
  smartParseToManwon,
} from './storePopSalesCalcEngine';
import {
  adjustPackageHiPlusCount,
  computeAutoPackageStageLayout,
  computePackageSubCalculation,
  cutoutUploadedFile,
  estimateApplianceBaseWidth,
  formatWonToManwonStr,
  resolvePrimaryCategoryForSpec,
  STORE_POP_HI_PLUS_PLANS,
  CustomPopTemplateDef,
  StorePopFormat,
  StorePopSpec,
  syncPackageSubAutoFields,
} from './storePopStudioConfig';
import {
  doesCustomTemplateMatchCategory,
  getAllowedFormatsForCategory,
  getCategoryMeta,
  getOrderedTextFieldsForSpec,
} from './storePopWizardConfig';

const WEIGHT_OPTIONS = [
  { w: 300, label: '얇게 300' },
  { w: 400, label: '보통 400' },
  { w: 500, label: '중간 500' },
  { w: 600, label: '세미 600' },
  { w: 700, label: '볼드 700' },
  { w: 800, label: '특태 800' },
  { w: 900, label: '초극태 900' },
];

/* ═══════════════════════════════════════════════════════════════════════════
   STEP 3: 유형별 할인 · 카드 · Hi구독플러스 혜택 자동 계산 (0원 항목 100% 숨김)
   ═══════════════════════════════════════════════════════════════════════════ */
export interface StorePopWizardStep3Props {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  notify: (msg: string) => void;
}

export const StorePopWizardStep3: React.FC<StorePopWizardStep3Props> = ({
  spec,
  setSpec,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  if (activeCat === 'mixed_set') {
    return <StorePopMixedSetStep3Panel spec={spec} setSpec={setSpec} notify={notify} />;
  }
  if (activeCat === 'hybrid_combo') {
    return <StorePopHybridStep3Panel spec={spec} setSpec={setSpec} notify={notify} />;
  }
  const sc = spec.salesCalc;
  const isSub = activeCat === 'sub_single' || activeCat === 'sub_set';
  const isSet = activeCat === 'general_set' || activeCat === 'sub_set';

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  // 일반 단품 · 일반 세트 할인 변경 시 POP 가격·혜택란 즉시 자동 동기화 (0원은 완전 제외)
  const applyGeneralCalcPatch = (patch: Partial<typeof sc>) => {
    setSpec((prev) => {
      const nextSc = { ...prev.salesCalc, ...patch };
      const isDock = prev.tpl === 'dock_hand';
      const isDisp = prev.tpl === 'display';
      const baseRaw = isSet
        ? prev.pkg.baseTotal || prev.pkg.finalTotal
        : isDock
        ? prev.dockHand.listPrice || prev.dockHand.salePrice
        : isDisp
        ? prev.display.listPrice || prev.display.displayPrice
        : prev.single.basePrice || prev.single.finalPrice;

      const calcRes = computeGeneralSingleOrSetResult({
        baseManRaw: baseRaw,
        instantDiscManRaw: nextSc.instantDiscMan,
        extraPointManRaw: nextSc.extraPointMan,
        manualCardCashbackManRaw: nextSc.manualCardCashbackMan,
        customExtraDiscounts: nextSc.customExtraDiscounts || [],
        autoTierCashback: false,
        isSetMode: isSet,
      });

      const hasAnyDiscount = calcRes.totalDiscountMan > 0;
      const nextFinalStr =
        calcRes.baseMan > 0 ? calcRes.finalManStr : '';
      const nextBaseStr =
        calcRes.baseMan > 0 && hasAnyDiscount ? calcRes.baseManStr : prev.single.basePrice;

      if (isSet) {
        return {
          ...prev,
          salesCalc: nextSc,
          pkg: {
            ...prev.pkg,
            saleMode: 'sale',
            baseTotal: calcRes.baseMan > 0 && hasAnyDiscount ? calcRes.baseManStr : prev.pkg.baseTotal,
            finalTotal: nextFinalStr || prev.pkg.finalTotal,
            saveOverride: calcRes.saveBadgeStr,
            showCardBenefit: Boolean(calcRes.autoBenefitLine),
            cardBenefitTitle: '적용 혜택 요약',
            cardBenefitDesc: calcRes.autoBenefitLine,
            showPreedBenefit: false,
            preedBenefitDesc: '',
          },
        };
      }

      return {
        ...prev,
        salesCalc: nextSc,
        single: {
          ...prev.single,
          basePrice: nextBaseStr,
          finalPrice: nextFinalStr || prev.single.finalPrice,
          saveOverride: calcRes.saveBadgeStr,
          benefit: calcRes.autoBenefitLine,
        },
        display: {
          ...prev.display,
          listPrice: calcRes.baseMan > 0 && hasAnyDiscount ? calcRes.baseManStr : prev.display.listPrice,
          displayPrice: nextFinalStr || prev.display.displayPrice,
          benefit: calcRes.autoBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          listPrice: calcRes.baseMan > 0 && hasAnyDiscount ? calcRes.baseManStr : prev.dockHand.listPrice,
          salePrice: nextFinalStr || prev.dockHand.salePrice,
          cardBenefitNote: calcRes.autoBenefitLine,
        },
      };
    });
  };

  // 구독 단품 카드·구독플러스 변경 시 즉시 반영
  const applySubSinglePatch = (patch: Partial<typeof sc>) => {
    setSpec((prev) => {
      const nextSc = {
        ...prev.salesCalc,
        ...patch,
        subPeriod: normalizeStrictSubPeriod(patch.subPeriod ?? prev.salesCalc.subPeriod, 60),
      };
      const res = computeSingleSubscriptionResult({
        monthlyFeeRaw: nextSc.subMonthlyFeeWon,
        period: nextSc.subPeriod,
        careLabel: nextSc.subCareLabel,
        cardId: nextSc.subCardId,
        cardTierId: nextSc.subCardTierId,
        hiPlusCounts: nextSc.subHiPlusCounts,
      });

      const baseDisp =
        res.baseMonthlyWon > 0 && res.finalMonthlyWon < res.baseMonthlyWon
          ? res.baseMonthlyWon.toLocaleString('ko-KR')
          : '';
      const finDisp =
        res.baseMonthlyWon > 0 ? res.finalMonthlyWon.toLocaleString('ko-KR') : '';

      return {
        ...prev,
        singleSaleKind: 'sub',
        salesCalc: nextSc,
        single: {
          ...prev.single,
          basePrice: baseDisp,
          finalPrice: finDisp,
          benefit: res.autoSubBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          subMonthlyText: res.finalMonthlyDisplayStr,
          subPeriodNote: `${res.period}개월 가전구독 · 무상케어 포함`,
          cardBenefitNote: res.autoSubBenefitLine,
        },
      };
    });
  };

  // 통합앱 현재 견적 계산기에서 1클릭 불러오기
  const handleImportLiveQuote = () => {
    const snap = loadLiveQuoteBridgeSnapshot();
    if (!snap) {
      notify('통합앱 계산기에서 먼저 품목·금액을 입력해 두면 1초 만에 불러옵니다.');
      return;
    }

    if (isSub) {
      const subItems = (snap.subscription?.items || []).filter(
        (it) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
      );
      if (subItems.length === 0) {
        notify('계산기에 입력된 구독 품목이 없습니다.');
        return;
      }
      const cardObj = AFFILIATE_CARDS.find((c) => c.id === snap.subscription.selectedCardId);
      const tierObj = cardObj?.tiers.find((t) => t.id === snap.subscription.selectedCardTierId);

      if (isSet) {
        const mapped = subItems.slice(0, 6).map((it, idx) => ({
          id: 'pk_imp_' + idx + '_' + Date.now().toString(36),
          cat: it.category || '구독 품목',
          model: it.modelName || '',
          customImg: '',
          cx: 0.5,
          by: 0.9,
          scale: 1,
          baseW: estimateApplianceBaseWidth(`${it.category} ${it.modelName}`),
          flip: false,
          z: idx + 1,
          subPeriod: normalizeStrictSubPeriod(it.period, 60),
          monthlyFee: Number(it.monthlyFee) || 0,
        }));
        setSpec((prev) => ({
          ...prev,
          pkg: syncPackageSubAutoFields({
            ...prev.pkg,
            saleMode: 'sub',
            subMonths: `${normalizeStrictSubPeriod(snap.subscription.subscriptionPeriod, 60)}개월`,
            subHiPlusCounts: {
              hi72: snap.subscription.hiPlusCounts?.hi72 || 0,
              hi90: snap.subscription.hiPlusCounts?.hi90 || 0,
              hi108: snap.subscription.hiPlusCounts?.hi108 || 0,
            },
            subCardMonthlyDiscount: tierObj ? tierObj.monthlyDiscount : 0,
            subCardMinSpendWon: tierObj ? tierObj.minSpendAmount : 300000,
            showCardBenefit: Boolean(tierObj && tierObj.monthlyDiscount > 0),
            showPreedBenefit:
              (snap.subscription.hiPlusCounts?.hi72 || 0) +
                (snap.subscription.hiPlusCounts?.hi90 || 0) +
                (snap.subscription.hiPlusCounts?.hi108 || 0) >
              0,
            items: computeAutoPackageStageLayout(mapped),
          }),
        }));
        notify(`계산기의 구독 세트(${mapped.length}품목) 혜택을 불러왔습니다.`);
      } else {
        const first = subItems[0];
        const firstCat = (first.category || '').trim();
        const firstModel = (first.modelName || first.modelCode || '').trim().toUpperCase();
        setSpec((prev) => ({
          ...prev,
          single: {
            ...prev.single,
            brandCat: firstCat || prev.single.brandCat,
            modelCode: firstModel || prev.single.modelCode,
          },
          dockHand: {
            ...prev.dockHand,
            brandCat: firstCat || prev.dockHand.brandCat,
            modelCode: firstModel || prev.dockHand.modelCode,
          },
        }));
        applySubSinglePatch({
          subPeriod: normalizeStrictSubPeriod(first.period, 60),
          subMonthlyFeeWon: String(first.monthlyFee || ''),
          subCardId: snap.subscription.selectedCardId,
          subCardTierId: snap.subscription.selectedCardTierId,
          subHiPlusCounts: {
            hi72: snap.subscription.hiPlusCounts?.hi72 || 0,
            hi90: snap.subscription.hiPlusCounts?.hi90 || 0,
            hi108: snap.subscription.hiPlusCounts?.hi108 || 0,
          },
        });
        notify('계산기의 단품 구독 혜택을 불러왔습니다.');
      }
      return;
    }

    const genItems = (snap.general?.generalItems || []).filter(
      (it) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
    );
    const totalBaseWon = genItems.reduce((acc, x) => acc + (Number(x.unitPrice) || 0), 0);
    if (totalBaseWon <= 0) {
      notify('계산기에 입력된 일반 견적 금액이 없습니다.');
      return;
    }
    const baseManStr = formatManwonClean(totalBaseWon / 10000);
    const firstGen = genItems[0];
    const mappedPkgItems = genItems.slice(0, 6).map((it, idx) => ({
      id: 'pk_gen_' + idx + '_' + Date.now().toString(36),
      cat: it.category || '행사 품목',
      model: (it.modelName || '').toUpperCase(),
      customImg: '',
      cx: 0.5,
      by: 0.9,
      scale: 1,
      baseW: estimateApplianceBaseWidth(`${it.category} ${it.modelName}`),
      flip: false,
      z: idx + 1,
    }));
    setSpec((prev) => ({
      ...prev,
      single: {
        ...prev.single,
        brandCat: firstGen?.category || prev.single.brandCat,
        modelCode: (firstGen?.modelName || prev.single.modelCode || '').toUpperCase(),
        basePrice: baseManStr,
        finalPrice: baseManStr,
      },
      display: {
        ...prev.display,
        brandCat: firstGen?.category || prev.display.brandCat,
        modelCode: (firstGen?.modelName || prev.display.modelCode || '').toUpperCase(),
        listPrice: baseManStr,
        displayPrice: baseManStr,
      },
      dockHand: {
        ...prev.dockHand,
        brandCat: firstGen?.category || prev.dockHand.brandCat,
        modelCode: (firstGen?.modelName || prev.dockHand.modelCode || '').toUpperCase(),
        listPrice: baseManStr,
        salePrice: baseManStr,
      },
      pkg: {
        ...prev.pkg,
        baseTotal: baseManStr,
        finalTotal: baseManStr,
        items:
          isSet && mappedPkgItems.length > 0
            ? computeAutoPackageStageLayout(mappedPkgItems)
            : prev.pkg.items,
      },
    }));
    applyGeneralCalcPatch({
      instantDiscMan: formatManwonClean((snap.general.instantDiscount || 0) / 10000),
      extraPointMan: formatManwonClean(((snap.general.earnedPoints || 0) + (snap.general.pointUsed || 0)) / 10000),
      manualCardCashbackMan: formatManwonClean(((snap.general.manualTierCashback || 0) + (snap.general.extraCashback || 0)) / 10000),
    });
    notify('계산기의 일반 할인 혜택을 불러왔습니다.');
  };

  /* ── 구독 단품 / 구독 세트 혜택 설정 ── */
  if (isSub) {
    const activeCardId = isSet
      ? sc.subCardId
      : sc.subCardId;
    const selectedCard = AFFILIATE_CARDS.find((c) => c.id === activeCardId);
    const curCardDiscWon = isSet
      ? spec.pkg.showCardBenefit
        ? spec.pkg.subCardMonthlyDiscount || 0
        : 0
      : sc.subCardTierId === 'none'
      ? 0
      : selectedCard?.tiers.find((t) => t.id === sc.subCardTierId)?.monthlyDiscount || 0;

    const hiCounts = isSet
      ? spec.pkg.subHiPlusCounts || { hi72: 0, hi90: 0, hi108: 0 }
      : sc.subHiPlusCounts;

    const subPreview = isSet
      ? computePackageSubCalculation(spec.pkg)
      : null;
    const singleSubPreview = !isSet
      ? computeSingleSubscriptionResult({
          monthlyFeeRaw: sc.subMonthlyFeeWon,
          period: sc.subPeriod,
          careLabel: sc.subCareLabel,
          cardId: sc.subCardId,
          cardTierId: sc.subCardTierId,
          hiPlusCounts: sc.subHiPlusCounts,
        })
      : null;

    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleImportLiveQuote}
          className="w-full py-2.5 px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#93C5FD] text-[#1B64DA] dark:text-blue-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>통합앱 현재 구독 계산기 견적 1클릭 불러오기</span>
        </button>

        {/* 1. 제휴카드 및 전월 실적 구간 선택 */}
        <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">① 제휴카드 · 전월 실적 혜택 선택</span>
            {curCardDiscWon === 0 && (
              <span className="text-[10.5px] font-bold text-slate-400">미적용 시 POP 숨김</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (isSet) {
                  setSpec((prev) => ({
                    ...prev,
                    pkg: syncPackageSubAutoFields({
                      ...prev.pkg,
                      showCardBenefit: false,
                      subCardMonthlyDiscount: 0,
                    }),
                  }));
                } else {
                  applySubSinglePatch({ subCardTierId: 'none' });
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                curCardDiscWon === 0
                  ? 'bg-[#191F28] text-white border-[#191F28]'
                  : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#4E5968] border-[#D1D6DB]'
              }`}
            >
              카드 미적용
            </button>
            {AFFILIATE_CARDS.map((card) => {
              const isAct = activeCardId === card.id && curCardDiscWon > 0;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    const firstTier = card.tiers[0];
                    if (isSet) {
                      setSpec((prev) => ({
                        ...prev,
                        salesCalc: {
                          ...prev.salesCalc,
                          subCardId: card.id,
                          subCardTierId: firstTier?.id || '',
                        },
                        pkg: syncPackageSubAutoFields({
                          ...prev.pkg,
                          showCardBenefit: Boolean(firstTier && firstTier.monthlyDiscount > 0),
                          subCardMonthlyDiscount: firstTier?.monthlyDiscount || 0,
                          subCardMinSpendWon: firstTier?.minSpendAmount || 300000,
                        }),
                      }));
                    } else {
                      applySubSinglePatch({
                        subCardId: card.id,
                        subCardTierId: firstTier?.id || 'none',
                      });
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                    isAct
                      ? 'bg-[#E60012] text-white border-[#E60012]'
                      : 'bg-white dark:bg-slate-800 text-[#191F28] dark:text-slate-200 border-[#D1D6DB]'
                  }`}
                >
                  {card.shortName}
                </button>
              );
            })}
          </div>

          {selectedCard && selectedCard.tiers.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300">
                전월 실적 구간 선택 ({selectedCard.name})
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {selectedCard.tiers.map((tier) => {
                  const selected = isSet
                    ? spec.pkg.showCardBenefit &&
                      spec.pkg.subCardMonthlyDiscount === tier.monthlyDiscount &&
                      spec.pkg.subCardMinSpendWon === tier.minSpendAmount
                    : sc.subCardTierId === tier.id;
                  const spendMan = Math.round(tier.minSpendAmount / 10000);
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        if (isSet) {
                          setSpec((prev) => ({
                            ...prev,
                            salesCalc: { ...prev.salesCalc, subCardTierId: tier.id },
                            pkg: syncPackageSubAutoFields({
                              ...prev.pkg,
                              showCardBenefit: tier.monthlyDiscount > 0,
                              subCardMonthlyDiscount: tier.monthlyDiscount,
                              subCardMinSpendWon: tier.minSpendAmount,
                            }),
                          }));
                        } else {
                          applySubSinglePatch({ subCardTierId: tier.id });
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between cursor-pointer ${
                        selected
                          ? 'bg-[#EFF6FF] dark:bg-blue-500/20 border-[#1B64DA] text-[#1B64DA] dark:text-blue-200'
                          : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#E5E8EB] dark:border-slate-700'
                      }`}
                    >
                      <span>전월 {spendMan}만원 이상 사용 시</span>
                      <span className="font-black text-[#E60012]">
                        월 -{tier.monthlyDiscount.toLocaleString('ko-KR')}원
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 2. Hi구독플러스 플랜 및 구좌 선택 */}
        <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">② Hi구독플러스 결합 구좌 선택</span>
            <span className="text-[10.5px] font-bold text-slate-400">0구좌 시 POP 자동 숨김</span>
          </div>

          <div className="space-y-1.5">
            {STORE_POP_HI_PLUS_PLANS.map((pl) => {
              const cnt = hiCounts[pl.id] || 0;
              const repPeriod = isSet
                ? subPreview?.representativePeriod || 60
                : normalizeStrictSubPeriod(sc.subPeriod, 60);
              const unitMonthly =
                repPeriod === 36 ? pl.monthlySupport36Won : pl.monthlySupport60Won;

              return (
                <div
                  key={pl.id}
                  className="px-2.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black">{pl.name}</div>
                    <div className="text-[10.5px] font-bold text-[#6B7684] dark:text-slate-400">
                      월 {pl.depositMan}만 납입 · 구독료 월 -{(unitMonthly / 10000).toFixed(1).replace(/\.0$/, '')}만 지원
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const nextCounts = adjustPackageHiPlusCount(hiCounts, pl.id, -1);
                        const sum = nextCounts.hi72 + nextCounts.hi90 + nextCounts.hi108;
                        if (isSet) {
                          setSpec((prev) => ({
                            ...prev,
                            pkg: syncPackageSubAutoFields({
                              ...prev.pkg,
                              showPreedBenefit: sum > 0,
                              subHiPlusCounts: nextCounts,
                            }),
                          }));
                        } else {
                          applySubSinglePatch({ subHiPlusCounts: nextCounts });
                        }
                      }}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-[#D1D6DB] font-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-xs font-black">{cnt}구좌</span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextCounts = adjustPackageHiPlusCount(hiCounts, pl.id, 1);
                        if (isSet) {
                          setSpec((prev) => ({
                            ...prev,
                            pkg: syncPackageSubAutoFields({
                              ...prev.pkg,
                              showPreedBenefit: true,
                              subHiPlusCounts: nextCounts,
                            }),
                          }));
                        } else {
                          applySubSinglePatch({ subHiPlusCounts: nextCounts });
                        }
                      }}
                      className="w-7 h-7 rounded-lg bg-[#191F28] text-white font-black cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 실시간 계산 요약 바 */}
        <div className="p-3 rounded-2xl bg-[#191F28] text-white flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300">자동 산출 월 체감 구독료</span>
          <span className="text-base font-black text-[#FACC15]">
            {isSet
              ? subPreview && subPreview.baseMonthlyWon > 0
                ? `월 ${subPreview.finalMonthlyWon.toLocaleString('ko-KR')}원`
                : '2단계 월요금 입력 대기'
              : singleSubPreview?.finalMonthlyDisplayStr || '2단계 월요금 입력 대기'}
          </span>
        </div>
      </div>
    );
  }

  /* ── 일반 단품 / 일반 세트 혜택 설정: 즉시할인 · L.POINT · 캐시백 3칸 + 선택형 기타할인 ── */
  const isDock = spec.tpl === 'dock_hand';
  const isDisp = spec.tpl === 'display';
  const baseRaw = isSet
    ? spec.pkg.baseTotal || spec.pkg.finalTotal
    : isDock
    ? spec.dockHand.listPrice || spec.dockHand.salePrice
    : isDisp
    ? spec.display.listPrice || spec.display.displayPrice
    : spec.single.basePrice || spec.single.finalPrice;

  const genPreview = computeGeneralSingleOrSetResult({
    baseManRaw: baseRaw,
    instantDiscManRaw: sc.instantDiscMan,
    extraPointManRaw: sc.extraPointMan,
    manualCardCashbackManRaw: sc.manualCardCashbackMan,
    customExtraDiscounts: sc.customExtraDiscounts || [],
    autoTierCashback: false,
    isSetMode: isSet,
  });

  const customRows = sc.customExtraDiscounts || [];

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleImportLiveQuote}
        className="w-full py-2.5 px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#93C5FD] text-[#1B64DA] dark:text-blue-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Zap className="w-3.5 h-3.5" />
        <span>통합앱 현재 일반 계산기 견적 1클릭 불러오기</span>
      </button>

      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black">핵심 할인 혜택 입력 (만원 단위)</span>
          <span className="text-[10.5px] font-bold text-[#1B64DA]">
            미입력(0원) 칸은 POP에서 자동 숨김
          </span>
        </div>

        <div>
          <label className={labelCls}>① 즉시할인 (만원)</label>
          <input
            type="text"
            value={sc.instantDiscMan}
            onChange={(e) => applyGeneralCalcPatch({ instantDiscMan: e.target.value })}
            placeholder="예: 30 (없으면 비워두세요)"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>② L.POINT 혜택 (만원)</label>
          <input
            type="text"
            value={sc.extraPointMan}
            onChange={(e) => applyGeneralCalcPatch({ extraPointMan: e.target.value })}
            placeholder="예: 5 (없으면 비워두세요)"
            className={inputCls}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300">
              ③ 캐시백 혜택 (만원)
            </label>
            <button
              type="button"
              onClick={() => {
                const baseMan = smartParseToManwon(baseRaw);
                const instMan = smartParseToManwon(sc.instantDiscMan);
                const payWon = Math.max(0, Math.round((baseMan - instMan) * 10000));
                const autoWon = calculateAutoTierCashback(payWon, '롯데 제휴카드');
                const autoStr = formatManwonClean(autoWon / 10000);
                applyGeneralCalcPatch({ manualCardCashbackMan: autoStr });
                notify(
                  autoWon > 0
                    ? `결제금액 기준 금액대 캐시백 ${autoStr}만원을 자동 입력했습니다.`
                    : '300만원 미만은 금액대 캐시백이 없어 비워두었습니다.'
                );
              }}
              className="text-[10.5px] font-black text-[#1B64DA] underline cursor-pointer"
            >
              금액대 캐시백 자동계산
            </button>
          </div>
          <input
            type="text"
            value={sc.manualCardCashbackMan}
            onChange={(e) => applyGeneralCalcPatch({ manualCardCashbackMan: e.target.value })}
            placeholder="예: 15 (없으면 비워두세요)"
            className={inputCls}
          />
        </div>

        {/* 선택형 [+ 기타 할인 항목 추가] */}
        {customRows.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
            {customRows.map((row) => (
              <div key={row.id} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => {
                    const next = customRows.map((r) =>
                      r.id === row.id ? { ...r, label: e.target.value } : r
                    );
                    applyGeneralCalcPatch({ customExtraDiscounts: next });
                  }}
                  placeholder="할인명 (예: 전시할인)"
                  className="w-28 h-8 px-2 rounded-lg border border-[#D1D6DB] bg-[#F8FAFC] dark:bg-slate-800 text-xs font-bold"
                />
                <input
                  type="text"
                  value={row.amountMan}
                  onChange={(e) => {
                    const next = customRows.map((r) =>
                      r.id === row.id ? { ...r, amountMan: e.target.value } : r
                    );
                    applyGeneralCalcPatch({ customExtraDiscounts: next });
                  }}
                  placeholder="금액(만원)"
                  className="flex-1 h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-xs font-bold min-w-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = customRows.filter((r) => r.id !== row.id);
                    applyGeneralCalcPatch({ customExtraDiscounts: next });
                  }}
                  className="p-1 text-slate-400 hover:text-[#E60012] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            const newRow: CustomExtraDiscountRow = {
              id: 'ex_' + Date.now().toString(36),
              label: '추가할인',
              amountMan: '',
            };
            applyGeneralCalcPatch({ customExtraDiscounts: [...customRows, newRow] });
          }}
          className="w-full py-1.5 px-2.5 rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 hover:border-[#191F28] inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>기타 할인 항목 추가 (상품권·전시할인 등 필요할 때만)</span>
        </button>
      </section>

      {/* 실시간 자동 계산 결과 요약 */}
      <div className="p-3 rounded-2xl bg-[#191F28] text-white space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-bold">
            기준가 {genPreview.baseMan > 0 ? `${genPreview.baseManStr}만원` : '-'}
            {genPreview.totalDiscountMan > 0
              ? ` (총 -${formatManwonClean(genPreview.totalDiscountMan)}만)`
              : ''}
          </span>
          <span className="text-base font-black text-[#FACC15]">
            {genPreview.baseMan > 0 ? `최종 ${genPreview.finalManStr}만원` : '2단계 기준가 입력 대기'}
          </span>
        </div>
        {genPreview.autoBenefitLine && (
          <div className="text-[10.5px] font-bold text-slate-300 truncate">
            POP 표기: {genPreview.autoBenefitLine}
          </div>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   STEP 4: AI 맞춤 문구 자동 완성 + 위→아래 섹터별 접이식 글꼴/크기/굵기/색상 + 자유 텍스트 박스
   ═══════════════════════════════════════════════════════════════════════════ */
export interface StorePopWizardStep4Props {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  customTemplates?: CustomPopTemplateDef[];
  selectedFreeTextId: string | null;
  setSelectedFreeTextId: React.Dispatch<React.SetStateAction<string | null>>;
  selectedCuttingTarget?: SelectedCuttingLayerTarget | null;
  setSelectedCuttingTarget?: React.Dispatch<
    React.SetStateAction<SelectedCuttingLayerTarget | null>
  >;
  notify: (msg: string) => void;
}

export const StorePopWizardStep4: React.FC<StorePopWizardStep4Props> = ({
  spec,
  setSpec,
  customTemplates = [],
  selectedFreeTextId,
  setSelectedFreeTextId,
  selectedCuttingTarget,
  setSelectedCuttingTarget,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  const [aiCopyBusy, setAiCopyBusy] = useState<boolean>(false);
  const [openSectorMap, setOpenSectorMap] = useState<Record<string, boolean>>({});
  const [openFreeBoxMap, setOpenFreeBoxMap] = useState<Record<string, boolean>>({});
  const [activeCutCellIdx, setActiveCutCellIdx] = useState<number>(
    selectedCuttingTarget?.badgeIndex ?? 0
  );
  const [activeCutLayer, setActiveCutLayer] = useState<CuttingLayerKey>(
    selectedCuttingTarget?.layer ?? 'main'
  );
  const [cutAiBusy, setCutAiBusy] = useState<boolean>(false);

  useEffect(() => {
    if (!selectedCuttingTarget) return;
    setActiveCutCellIdx(selectedCuttingTarget.badgeIndex);
    setActiveCutLayer(selectedCuttingTarget.layer);
  }, [selectedCuttingTarget?.badgeIndex, selectedCuttingTarget?.layer]);

  const orderedFields = getOrderedTextFieldsForSpec(spec);
  const freeBoxes = spec.freeTextBoxes || [];

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';

  const updateSectorOverride = (sector: PopSectorKey, patch: Partial<SectorStyleOverride>) => {
    setSpec((prev) => ({
      ...prev,
      sectorStyles: {
        ...(prev.sectorStyles || {}),
        [sector]: {
          ...(prev.sectorStyles?.[sector] || {}),
          ...patch,
        },
      },
    }));
  };

  const resetSectorOverride = (sector: PopSectorKey) => {
    setSpec((prev) => {
      const next = { ...(prev.sectorStyles || {}) };
      delete next[sector];
      return { ...prev, sectorStyles: next };
    });
  };

  const renderCollapsedStyleDrawer = (drawerKey: string, sector: PopSectorKey) => {
    const isOpen = Boolean(openSectorMap[drawerKey]);
    const ov = spec.sectorStyles?.[sector] || {};
    const hasCustom = Boolean(
      ov.fontId || (ov.sizePct && ov.sizePct !== 100) || ov.weight || ov.color
    );

    if (!isOpen) return null;

    const curSize = ov.sizePct ?? 100;
    const curWeight = ov.weight ?? 800;

    return (
      <div className="mt-2 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/90 border border-[#CBD5E1] dark:border-slate-700 space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="block text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
              인기 글꼴 선택 (14종)
            </label>
            <select
              value={ov.fontId || ''}
              onChange={(e) =>
                updateSectorOverride(sector, {
                  fontId: (e.target.value || undefined) as PopFontFamilyId | undefined,
                })
              }
              className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-bold"
            >
              <option value="">전체 기본 글꼴</option>
              {POP_FONT_CATALOG.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
              글자 굵기 (전 단계 해제)
            </label>
            <select
              value={curWeight}
              onChange={(e) => updateSectorOverride(sector, { weight: Number(e.target.value) })}
              className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] dark:border-slate-600 bg-white dark:bg-slate-900 text-[11px] font-bold"
            >
              {WEIGHT_OPTIONS.map((wo) => (
                <option key={wo.w} value={wo.w}>
                  {wo.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 글자 크기 무제한 슬라이더 + 직접 숫자(%) 입력 */}
        <div>
          <div className="flex items-center justify-between text-[10.5px] font-extrabold mb-1">
            <span>글자 크기 비율 (한계 없음 · 직접 입력 가능)</span>
            <div className="inline-flex items-center gap-1">
              <input
                type="number"
                min={15}
                max={600}
                step={5}
                value={curSize}
                onChange={(e) =>
                  updateSectorOverride(sector, {
                    sizePct: Math.max(15, Math.min(600, Number(e.target.value) || 100)),
                  })
                }
                className="w-14 h-6 px-1.5 rounded border border-[#D1D6DB] bg-white dark:bg-slate-900 text-right font-mono text-[11px] font-black"
              />
              <span>%</span>
            </div>
          </div>
          <input
            type="range"
            min={30}
            max={280}
            step={2}
            value={Math.min(280, Math.max(30, curSize))}
            onChange={(e) => updateSectorOverride(sector, { sizePct: Number(e.target.value) })}
            className="w-full accent-[#E60012] cursor-pointer"
          />
        </div>

        {/* 개별 색상 선택 + 초기화 */}
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-extrabold cursor-pointer">
            <input
              type="color"
              value={ov.color && ov.color.startsWith('#') ? ov.color : '#111827'}
              onChange={(e) => updateSectorOverride(sector, { color: e.target.value })}
              className="w-5 h-5 rounded border-0 p-0 cursor-pointer"
            />
            <span>이 영역 글자색 직접 지정</span>
          </label>
          {hasCustom && (
            <button
              type="button"
              onClick={() => resetSectorOverride(sector)}
              className="text-[10.5px] font-black text-[#E60012] underline cursor-pointer"
            >
              기본 스타일 복원
            </button>
          )}
        </div>
      </div>
    );
  };

  const handleRunAiCopy = async () => {
    setAiCopyBusy(true);
    try {
      const { nextSpec, summary } = await generateAiCopyForActivePop(spec);
      setSpec(nextSpec);
      notify(summary);
    } finally {
      setAiCopyBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* 최상단 AI 맞춤 문구 자동 완성 버튼 */}
      <button
        type="button"
        disabled={aiCopyBusy}
        onClick={() => void handleRunAiCopy()}
        className="w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-[#191F28] to-[#1B64DA] text-white text-xs font-black shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {aiCopyBusy ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Sparkles className="w-4 h-4 text-[#FACC15]" />
        )}
        <span>
          {activeCat === 'explain'
            ? 'AI 설명 문구 · 황금비율 블록 다시 다듬기'
            : 'AI 맞춤 문구 자동 완성 (입력한 모델·혜택에 어울리게)'}
        </span>
      </button>

      {/* 전체 기본 글꼴 1클릭 빠른 선택 */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-2.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-black shrink-0">전체 기본 글꼴</span>
        <select
          value={spec.typoConfig?.fontId || 'pretendard'}
          onChange={(e) =>
            setSpec((prev) => ({
              ...prev,
              typoConfig: {
                ...prev.typoConfig,
                fontId: e.target.value as PopFontFamilyId,
              },
            }))
          }
          className="flex-1 h-8 px-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold min-w-0"
        >
          {POP_FONT_CATALOG.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} · {f.badge}
            </option>
          ))}
        </select>
      </div>

      {/* 설명형 POP 전용: AI가 조립한 황금비율 블록별 1:1 동적 수정 · 글꼴 · 순서이동 · 추가 에디터 */}
      {activeCat === 'explain' ? (
        <StorePopExplainStep2BlockEditor spec={spec} setSpec={setSpec} notify={notify} />
      ) : activeCat === 'cutting' ? (
        <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
          {(() => {
            const curMasterPct = spec.cutting.badgeScalePct ?? 100;
            const editScope = spec.cutting.editScope || 'slot';
            const slotCount = resolveCuttingSlotCount(spec.fmt, spec.cutting.sheetGrid);
            const curGrid: CuttingSheetGridKind =
              slotCount === 1 ? '1up' : slotCount === 2 ? '2up' : slotCount === 4 ? '4up' : '6up';
            const totalBadges = Math.max(1, spec.cutting.badges.length);
            const safeBadgeIdx = Math.min(activeCutCellIdx, totalBadges - 1);
            const targetIdx =
              (spec.cutting.fillMode || 'individual') === 'duplicate_first' ? 0 : safeBadgeIdx;
            const b = spec.cutting.badges[targetIdx] || spec.cutting.badges[0];
            const bMetrics = resolveCuttingBadgeMetrics(b, spec.cutting);
            const phys = estimateCuttingBadgePhysicalCm(
              spec.fmt,
              curGrid,
              curMasterPct,
              bMetrics.scalePct
            );
            const seqPages = buildCuttingSequentialPages(spec.cutting, spec.fmt);
            const activeMeaningfulCount = spec.cutting.badges.filter(isCuttingBadgeMeaningful).length;
            const effStyle =
              b?.styleOverride || (spec.cuttingVariant as CuttingPopStyleCode) || 'A';

            const syncPreviewPageForBadge = (
              badgeIdx: number,
              nextFmt: StorePopFormat = spec.fmt,
              nextCutting = spec.cutting
            ) => {
              const pages = buildCuttingSequentialPages(nextCutting, nextFmt);
              const foundPage = pages.findIndex((pg) => pg.sourceIndices.includes(badgeIdx));
              return foundPage >= 0 ? foundPage : 0;
            };

            const applyQuickCuttingSize = (fmtId: StorePopFormat, grid: CuttingSheetGridKind) => {
              setSpec((prev) => {
                const nextCutBase = {
                  ...prev.cutting,
                  sheetGrid: grid,
                };
                const targetPage = syncPreviewPageForBadge(safeBadgeIdx, fmtId, nextCutBase);
                return {
                  ...prev,
                  fmt: fmtId,
                  cutting: {
                    ...nextCutBase,
                    previewPageIndex: targetPage,
                  },
                };
              });
            };

            const selectBadgeSlot = (idx: number, layer: CuttingLayerKey = activeCutLayer) => {
              setActiveCutCellIdx(idx);
              setActiveCutLayer(layer);
              setSelectedCuttingTarget?.({ badgeIndex: idx, layer });
              setSpec((prev) => ({
                ...prev,
                cutting: {
                  ...prev.cutting,
                  previewPageIndex: syncPreviewPageForBadge(idx, prev.fmt, prev.cutting),
                },
              }));
            };

            const selectLayerKey = (lk: CuttingLayerKey) => {
              setActiveCutLayer(lk);
              setSelectedCuttingTarget?.({ badgeIndex: targetIdx, layer: lk });
            };

            const patchBadge = (
              patch: Partial<CuttingBadgeItem>,
              scopeOverride?: 'slot' | 'all'
            ) => {
              setSpec((prev) => {
                const updatedCutting = applyCuttingBadgePatchWithScope(
                  prev.cutting,
                  targetIdx,
                  patch,
                  scopeOverride
                );
                return {
                  ...prev,
                  cutting: {
                    ...updatedCutting,
                    previewPageIndex: syncPreviewPageForBadge(targetIdx, prev.fmt, updatedCutting),
                  },
                };
              });
            };

            const handleLayerZAction = (action: CuttingLayerZAction) => {
              const nextOrder = shiftCuttingLayerOrder(
                bMetrics.layerOrder,
                activeCutLayer,
                action
              );
              patchBadge({ layerOrder: nextOrder });
            };

            const handleNudgeLayerOffset = (dx: number, dy: number, resetToZero = false) => {
              const curOff = bMetrics.offsets[activeCutLayer];
              const nextOff = resetToZero
                ? { x: 0, y: 0 }
                : {
                    x: Math.max(-180, Math.min(180, curOff.x + dx)),
                    y: Math.max(-140, Math.min(140, curOff.y + dy)),
                  };
              patchBadge({
                layerOffsets: {
                  ...(b.layerOffsets || {}),
                  [activeCutLayer]: nextOff,
                },
              });
            };

            const handleAddBadgeSlot = () => {
              if (spec.cutting.badges.length >= 12) {
                notify('커팅 배지는 한 세트에 최대 12개까지 구성할 수 있습니다.');
                return;
              }
              const nextIdx = spec.cutting.badges.length;
              const newItem = createEmptyCuttingBadge(nextIdx);
              setSpec((prev) => {
                const nextCutting = {
                  ...prev.cutting,
                  fillMode: 'individual' as const,
                  badges: [...prev.cutting.badges, newItem],
                };
                return {
                  ...prev,
                  cutting: {
                    ...nextCutting,
                    previewPageIndex: syncPreviewPageForBadge(nextIdx, prev.fmt, nextCutting),
                  },
                };
              });
              setActiveCutCellIdx(nextIdx);
              setSelectedCuttingTarget?.({ badgeIndex: nextIdx, layer: 'main' });
              notify(`${nextIdx + 1}번 커팅 배지를 추가했습니다.`);
            };

            const handleClearOrDeleteBadge = (idx: number, removeSlot: boolean) => {
              setSpec((prev) => {
                if (removeSlot && prev.cutting.badges.length > 1) {
                  const filtered = prev.cutting.badges.filter((_, i) => i !== idx);
                  const nextCutting = { ...prev.cutting, badges: filtered };
                  const nextFocus = Math.max(0, Math.min(idx, filtered.length - 1));
                  setActiveCutCellIdx(nextFocus);
                  setSelectedCuttingTarget?.({ badgeIndex: nextFocus, layer: activeCutLayer });
                  return {
                    ...prev,
                    cutting: {
                      ...nextCutting,
                      previewPageIndex: syncPreviewPageForBadge(nextFocus, prev.fmt, nextCutting),
                    },
                  };
                }
                const cleared = prev.cutting.badges.map((item, i) =>
                  i === idx
                    ? {
                        ...item,
                        topKicker: '',
                        categoryLabel: '',
                        mainTitle: '',
                        subCopy: '',
                        customImg: '',
                      }
                    : item
                );
                const nextCutting = { ...prev.cutting, badges: cleared };
                return {
                  ...prev,
                  cutting: {
                    ...nextCutting,
                    previewPageIndex: syncPreviewPageForBadge(idx, prev.fmt, nextCutting),
                  },
                };
              });
              notify(
                removeSlot
                  ? `${idx + 1}번 배지 슬롯을 삭제했습니다.`
                  : `${idx + 1}번 배지 내용을 비웠습니다 (빈 배지는 연속 출력에서 자동 제외됩니다).`
              );
            };

            const renderBadgeIsolatedTextStyleDrawer = (
              drawerKey: string,
              part: 'topSub' | 'main' | 'bottomSub'
            ) => {
              if (!openSectorMap[drawerKey]) return null;
              const fontId =
                part === 'main'
                  ? b.mainFontId || ''
                  : part === 'topSub'
                  ? b.topSubFontId || ''
                  : b.bottomSubFontId || '';
              const scaleVal =
                part === 'main'
                  ? Math.round(bMetrics.mainFontScale * 100)
                  : part === 'topSub'
                  ? Math.round(bMetrics.topSubFontScale * 100)
                  : Math.round(bMetrics.bottomSubFontScale * 100);
              const colorVal =
                part === 'main'
                  ? b.mainColor || ''
                  : part === 'topSub'
                  ? b.topSubColor || ''
                  : b.bottomSubColor || '';

              return (
                <div className="mt-2 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/90 border border-[#CBD5E1] dark:border-slate-700 space-y-2">
                  <div className="text-[10px] font-black text-[#1B64DA] flex items-center justify-between">
                    <span>
                      {editScope === 'all'
                        ? '🔗 전체 배지 동시 적용 중'
                        : `🎯 ${targetIdx + 1}번 배지에만 단독 적용 (다른 배지는 변경 안 됨)`}
                    </span>
                    {(fontId || scaleVal !== 100 || colorVal) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (part === 'main') {
                            patchBadge({
                              mainFontScale: 1,
                              mainFontId: undefined,
                              mainWeight: undefined,
                              mainColor: undefined,
                            });
                          } else if (part === 'topSub') {
                            patchBadge({
                              topSubFontScale: 1,
                              topSubFontId: undefined,
                              topSubColor: undefined,
                            });
                          } else {
                            patchBadge({
                              bottomSubFontScale: 1,
                              bottomSubFontId: undefined,
                              bottomSubColor: undefined,
                            });
                          }
                        }}
                        className="text-[#E60012] underline cursor-pointer"
                      >
                        기본 복원
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[10px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-0.5">
                        개별 서체 선택
                      </label>
                      <select
                        value={fontId}
                        onChange={(e) => {
                          const v = (e.target.value || undefined) as PopFontFamilyId | undefined;
                          if (part === 'main') patchBadge({ mainFontId: v });
                          else if (part === 'topSub') patchBadge({ topSubFontId: v });
                          else patchBadge({ bottomSubFontId: v });
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-bold"
                      >
                        <option value="">시안 기본 서체</option>
                        {POP_FONT_CATALOG.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col justify-end">
                      <label className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-extrabold cursor-pointer">
                        <input
                          type="color"
                          value={colorVal && colorVal.startsWith('#') ? colorVal : '#E60012'}
                          onChange={(e) => {
                            const c = e.target.value;
                            if (part === 'main') patchBadge({ mainColor: c });
                            else if (part === 'topSub') patchBadge({ topSubColor: c });
                            else patchBadge({ bottomSubColor: c });
                          }}
                          className="w-4 h-4 rounded border-0 p-0 cursor-pointer"
                        />
                        <span className="truncate">개별 글자색</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10.5px] font-extrabold mb-1">
                      <span>이 글자 크기 배율 ({scaleVal}%)</span>
                      <div className="flex items-center gap-1">
                        {[80, 100, 120, 145].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => {
                              const sc = Number((pct / 100).toFixed(2));
                              if (part === 'main') patchBadge({ mainFontScale: sc });
                              else if (part === 'topSub') patchBadge({ topSubFontScale: sc });
                              else patchBadge({ bottomSubFontScale: sc });
                            }}
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-black border cursor-pointer ${
                              scaleVal === pct
                                ? 'bg-[#191F28] text-white border-[#191F28]'
                                : 'bg-white text-[#4E5968] border-[#D1D6DB]'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={part === 'main' ? 220 : 200}
                      step={5}
                      value={scaleVal}
                      onChange={(e) => {
                        const sc = Number((Number(e.target.value) / 100).toFixed(2));
                        if (part === 'main') patchBadge({ mainFontScale: sc });
                        else if (part === 'topSub') patchBadge({ topSubFontScale: sc });
                        else patchBadge({ bottomSubFontScale: sc });
                      }}
                      className="w-full accent-[#E60012] cursor-pointer"
                    />
                  </div>
                </div>
              );
            };

            const curLayerOrderIdx = bMetrics.layerOrder.indexOf(activeCutLayer);
            const curLayerOff = bMetrics.offsets[activeCutLayer];

            return (
              <>
                {/* 1. 최상단: 편집할 배지 번호 선택 탭 (우측 아트보드 클릭과도 1:1 실시간 연동!) */}
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#CBD5E1] dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-[#191F28] dark:text-white">
                      ① 편집할 배지 선택 (우측 미리보기 클릭 가능)
                    </span>
                    {(spec.cutting.fillMode || 'individual') === 'individual' && (
                      <button
                        type="button"
                        onClick={handleAddBadgeSlot}
                        className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-[#EFF6FF] border border-[#93C5FD] text-[#1B64DA] text-[10px] font-black cursor-pointer shrink-0"
                      >
                        <Plus className="w-3 h-3" />
                        <span>배지 추가</span>
                      </button>
                    )}
                  </div>

                  {/* 구성 방식: 개별 연속 출력 vs 1번 동일 복사 */}
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        {
                          id: 'individual',
                          label:
                            slotCount === 1
                              ? `배지별 각각 연속 출력 (${seqPages.length}장)`
                              : '6개 각각 다른 내용·크기',
                        },
                        {
                          id: 'duplicate_first',
                          label:
                            slotCount === 1
                              ? '1번 배지 1개만 단독 출력'
                              : '1번 배지로 한 장 동일 복사',
                        },
                      ] as const
                    ).map((fm) => (
                      <button
                        key={fm.id}
                        type="button"
                        onClick={() =>
                          setSpec((prev) => ({
                            ...prev,
                            cutting: {
                              ...prev.cutting,
                              fillMode: fm.id,
                              previewPageIndex: 0,
                            },
                          }))
                        }
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-black border cursor-pointer ${
                          (spec.cutting.fillMode || 'individual') === fm.id
                            ? 'bg-[#191F28] text-white border-[#191F28]'
                            : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#D1D6DB]'
                        }`}
                      >
                        {fm.label}
                      </button>
                    ))}
                  </div>

                  {(spec.cutting.fillMode || 'individual') === 'individual' && (
                    <>
                      <div className="grid grid-cols-3 gap-1">
                        {spec.cutting.badges.map((item, idx) => {
                          const isSelected = safeBadgeIdx === idx;
                          const hasData = isCuttingBadgeMeaningful(item);
                          const itemM = resolveCuttingBadgeMetrics(item, spec.cutting);
                          const shortTag =
                            item.mainTitle?.replace(/\n+/g, ' ').trim() ||
                            item.categoryLabel?.trim() ||
                            '비어있음(출력제외)';
                          return (
                            <button
                              key={item.id || idx}
                              type="button"
                              onClick={() => selectBadgeSlot(idx)}
                              className={`p-1.5 rounded-lg text-left border transition cursor-pointer ${
                                isSelected
                                  ? 'bg-[#E60012] text-white border-[#E60012] shadow-2xs'
                                  : hasData
                                  ? 'bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-200 border-[#CBD5E1] hover:border-[#191F28]'
                                  : 'bg-white/60 dark:bg-slate-900/40 text-slate-400 border-dashed border-[#CBD5E1]'
                              }`}
                            >
                              <div className="text-[10px] font-black flex items-center justify-between gap-0.5">
                                <span>#{idx + 1}번</span>
                                <span
                                  className={`text-[9px] px-1 rounded ${
                                    isSelected
                                      ? 'bg-[#FACC15] text-[#111827]'
                                      : itemM.scalePct !== 100
                                      ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                                      : 'bg-[#F1F5F9] text-[#475569]'
                                  }`}
                                >
                                  {itemM.scalePct}%
                                </span>
                              </div>
                              <div className="text-[9.5px] font-bold truncate mt-0.5">
                                {shortTag}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        <span className="text-[10px] font-extrabold text-[#1B64DA]">
                          🎯 현재 #{targetIdx + 1}번 배지 편집 중 (약 {phys.widthCm}×{phys.heightCm}cm)
                        </span>
                        <div className="flex items-center gap-1">
                          {isCuttingBadgeMeaningful(b) && (
                            <button
                              type="button"
                              onClick={() => handleClearOrDeleteBadge(targetIdx, false)}
                              className="px-1.5 py-0.5 rounded bg-[#FFF1F2] border border-[#FECDD3] text-[#E60012] text-[9.5px] font-black cursor-pointer"
                            >
                              비우기
                            </button>
                          )}
                          {spec.cutting.badges.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleClearOrDeleteBadge(targetIdx, true)}
                              className="px-1.5 py-0.5 rounded bg-white border border-[#CBD5E1] text-[#6B7684] hover:text-[#E60012] text-[9.5px] font-black cursor-pointer"
                            >
                              삭제
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* 2. 배지별 완전 독립 크기 조절 vs 전체 일괄 조절 & 동기화 카드 */}
                <div className="p-2.5 rounded-xl bg-[#EFF6FF]/65 dark:bg-blue-950/30 border border-[#93C5FD] dark:border-blue-800 space-y-2">
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="text-[11px] font-black text-[#1E3A8A] dark:text-blue-200">
                      ② 배지 크기 조절 (1개씩 각각 또는 전체)
                    </span>
                    <div className="inline-flex rounded-lg border border-[#93C5FD] overflow-hidden text-[10px] font-black">
                      <button
                        type="button"
                        onClick={() =>
                          setSpec((p) => ({
                            ...p,
                            cutting: { ...p.cutting, editScope: 'slot' },
                          }))
                        }
                        className={`px-2 py-0.5 cursor-pointer ${
                          editScope === 'slot'
                            ? 'bg-[#1B64DA] text-white'
                            : 'bg-white text-[#475569]'
                        }`}
                      >
                        🎯 #{targetIdx + 1}번만 개별
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSpec((p) => ({
                            ...p,
                            cutting: { ...p.cutting, editScope: 'all' },
                          }))
                        }
                        className={`px-2 py-0.5 cursor-pointer ${
                          editScope === 'all'
                            ? 'bg-[#E60012] text-white'
                            : 'bg-white text-[#475569]'
                        }`}
                      >
                        🔗 전체 동시
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1 flex-wrap text-[10.5px] font-extrabold mb-1">
                      <span>
                        {editScope === 'all'
                          ? `전체 배지 크기 (${bMetrics.scalePct}%)`
                          : `#${targetIdx + 1}번 배지 단독 크기 (${bMetrics.scalePct}%)`}
                      </span>
                      <div className="flex items-center gap-1 flex-wrap">
                        {[75, 90, 100, 115, 130].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => patchBadge({ scalePct: pct })}
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-black border cursor-pointer ${
                              bMetrics.scalePct === pct
                                ? 'bg-[#191F28] text-white border-[#191F28]'
                                : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={55}
                      max={155}
                      step={2}
                      value={bMetrics.scalePct}
                      onChange={(e) => patchBadge({ scalePct: Number(e.target.value) })}
                      className="w-full accent-[#1B64DA] cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSpec((prev) => ({
                          ...prev,
                          cutting: syncCuttingBadgeStyleToAll(prev.cutting, targetIdx),
                        }));
                        notify(
                          `#${targetIdx + 1}번 배지의 크기·글자비율·위치·순서를 모든 배지에 동일하게 맞췄습니다!`
                        );
                      }}
                      className="flex-1 py-1 px-2 rounded-lg bg-white dark:bg-slate-900 border border-[#93C5FD] text-[#1D4ED8] dark:text-blue-300 text-[10px] font-black cursor-pointer hover:bg-[#DBEAFE]"
                    >
                      현재 크기·배치를 전체 배지에 동기화
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSpec((prev) => ({
                          ...prev,
                          cutting: {
                            ...prev.cutting,
                            badges: prev.cutting.badges.map((it, i) =>
                              i === targetIdx ? resetCuttingBadgeTransform(it) : it
                            ),
                          },
                        }));
                        notify(`#${targetIdx + 1}번 배지의 크기·위치·순서를 기본(100%)으로 복원했습니다.`);
                      }}
                      className="py-1 px-2 rounded-lg bg-white dark:bg-slate-900 border border-[#CBD5E1] text-[#4E5968] text-[10px] font-black cursor-pointer hover:text-[#E60012]"
                    >
                      이 배지 초기화
                    </button>
                  </div>
                </div>

                {/* 3. 메인·서브 글자 및 아이콘 위치 이동 + 맨앞/앞으로/뒤로/맨뒤 레이어 순서 제어 카드 */}
                <div className="p-2.5 rounded-xl bg-[#FFFBEB]/85 dark:bg-amber-950/25 border border-[#FCD34D] dark:border-amber-700/60 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-[#92400E] dark:text-amber-200">
                      ③ 메인·서브 글자 위치 & 맨앞·맨뒤 순서
                    </span>
                    <span className="text-[9.5px] font-extrabold text-[#B45309] dark:text-amber-300">
                      미리보기에서 직접 드래그도 가능!
                    </span>
                  </div>

                  {/* 4대 레이어 선택 탭 + 실시간 층수 표시 */}
                  <div className="grid grid-cols-2 gap-1">
                    {(['main', 'topSub', 'bottomSub', 'decor'] as CuttingLayerKey[]).map((lk) => {
                      const zRank = bMetrics.layerOrder.indexOf(lk) + 1;
                      const isSelLayer = activeCutLayer === lk;
                      const zTag =
                        zRank === 4
                          ? '맨앞(4층)'
                          : zRank === 1
                          ? '맨뒤(1층)'
                          : `${zRank}층`;
                      return (
                        <button
                          key={lk}
                          type="button"
                          onClick={() => selectLayerKey(lk)}
                          className={`py-1.5 px-2 rounded-lg border text-left flex items-center justify-between gap-1 cursor-pointer ${
                            isSelLayer
                              ? 'bg-[#191F28] text-white border-[#191F28]'
                              : 'bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-200 border-[#D1D6DB]'
                          }`}
                        >
                          <span className="text-[10.5px] font-black truncate">
                            {CUTTING_LAYER_LABELS[lk]}
                          </span>
                          <span
                            className={`text-[9px] font-black px-1 rounded shrink-0 ${
                              isSelLayer
                                ? 'bg-[#FACC15] text-[#111827]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            {zTag}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 맨앞 / 앞으로 / 뒤로 / 맨뒤 4단 Z-Order 버튼 */}
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { act: 'front' as const, label: '⇈ 맨앞', dis: curLayerOrderIdx >= 3 },
                        { act: 'forward' as const, label: '↑ 앞으로', dis: curLayerOrderIdx >= 3 },
                        { act: 'backward' as const, label: '↓ 뒤로', dis: curLayerOrderIdx <= 0 },
                        { act: 'back' as const, label: '⇊ 맨뒤', dis: curLayerOrderIdx <= 0 },
                      ]
                    ).map((zb) => (
                      <button
                        key={zb.act}
                        type="button"
                        disabled={zb.dis}
                        onClick={() => handleLayerZAction(zb.act)}
                        className="py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-[#D97706]/50 text-[#92400E] dark:text-amber-200 text-[10.5px] font-black cursor-pointer hover:bg-[#FEF3C7] disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        {zb.label}
                      </button>
                    ))}
                  </div>

                  {/* 선택 레이어 X/Y 슬라이더 + 방향키 미세 이동 */}
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-extrabold">
                        <span>좌우 위치 X ({curLayerOff.x}px)</span>
                        {curLayerOff.x !== 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              patchBadge({
                                layerOffsets: {
                                  ...(b.layerOffsets || {}),
                                  [activeCutLayer]: { x: 0, y: curLayerOff.y },
                                },
                              })
                            }
                            className="text-[#1B64DA] underline cursor-pointer"
                          >
                            0
                          </button>
                        )}
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={2}
                        value={curLayerOff.x}
                        onChange={(e) =>
                          patchBadge({
                            layerOffsets: {
                              ...(b.layerOffsets || {}),
                              [activeCutLayer]: { x: Number(e.target.value), y: curLayerOff.y },
                            },
                          })
                        }
                        className="w-full accent-[#D97706] cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[10px] font-extrabold">
                        <span>상하 위치 Y ({curLayerOff.y}px)</span>
                        {curLayerOff.y !== 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              patchBadge({
                                layerOffsets: {
                                  ...(b.layerOffsets || {}),
                                  [activeCutLayer]: { x: curLayerOff.x, y: 0 },
                                },
                              })
                            }
                            className="text-[#1B64DA] underline cursor-pointer"
                          >
                            0
                          </button>
                        )}
                      </div>
                      <input
                        type="range"
                        min={-140}
                        max={140}
                        step={2}
                        value={curLayerOff.y}
                        onChange={(e) =>
                          patchBadge({
                            layerOffsets: {
                              ...(b.layerOffsets || {}),
                              [activeCutLayer]: { x: curLayerOff.x, y: Number(e.target.value) },
                            },
                          })
                        }
                        className="w-full accent-[#D97706] cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="inline-flex items-center gap-1">
                      {(
                        [
                          { lbl: '◀ 좌', dx: -6, dy: 0 },
                          { lbl: '▲ 상', dx: 0, dy: -6 },
                          { lbl: '▼ 하', dx: 0, dy: 6 },
                          { lbl: '▶ 우', dx: 6, dy: 0 },
                        ] as const
                      ).map((nb) => (
                        <button
                          key={nb.lbl}
                          type="button"
                          onClick={(e) =>
                            handleNudgeLayerOffset(
                              nb.dx * (e.shiftKey ? 2.5 : 1),
                              nb.dy * (e.shiftKey ? 2.5 : 1)
                            )
                          }
                          className="px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-[#CBD5E1] text-[10px] font-black cursor-pointer hover:border-[#191F28]"
                        >
                          {nb.lbl}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNudgeLayerOffset(0, 0, true)}
                      className="px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-[#CBD5E1] text-[10px] font-extrabold text-[#4E5968] hover:text-[#E60012] cursor-pointer"
                    >
                      중앙 원점(0,0)
                    </button>
                  </div>

                  {activeCutLayer === 'decor' && (
                    <div className="pt-1 border-t border-[#FDE68A]">
                      <div className="flex items-center justify-between text-[10px] font-extrabold">
                        <span>왕관 · 가전 아이콘 크기 ({Math.round(bMetrics.decorScale * 100)}%)</span>
                        {bMetrics.decorScale !== 1 && (
                          <button
                            type="button"
                            onClick={() => patchBadge({ decorScale: 1 })}
                            className="text-[#1B64DA] underline cursor-pointer"
                          >
                            100%
                          </button>
                        )}
                      </div>
                      <input
                        type="range"
                        min={55}
                        max={185}
                        step={5}
                        value={Math.round(bMetrics.decorScale * 100)}
                        onChange={(e) =>
                          patchBadge({ decorScale: Number((Number(e.target.value) / 100).toFixed(2)) })
                        }
                        className="w-full accent-[#D97706] cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {/* 4. 배지별 시안 스타일 · 순위 · 기울기 · 품목 가전 일러스트 선택 */}
                <div className="space-y-2.5 pt-0.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
                        이 배지의 실물 다이컷 스타일
                      </label>
                      <select
                        value={b.styleOverride || ''}
                        onChange={(e) =>
                          patchBadge({
                            styleOverride: (e.target.value || undefined) as
                              | CuttingPopStyleCode
                              | undefined,
                          })
                        }
                        className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-bold"
                      >
                        <option value="">시트 대표 스타일 따라가기</option>
                        <option value="A">스타일 1 · 화려 왕관 1·2·3위</option>
                        <option value="B">스타일 2 · 초록·다크 순위형</option>
                        <option value="C">스타일 3 · 품목+판매1위 스피드</option>
                        <option value="D">스타일 4 · 숨은추천 3단 캡슐태그</option>
                        <option value="E">스타일 5 · BEST+가전일러스트 아치</option>
                        <option value="F">스타일 6 · 가전쇼케이스+말풍선</option>
                        <option value="G">스타일 7 · 캐릭터TV+2단 빅레터링</option>
                        <option value="H">스타일 8 · 썬더폭발 단독특가</option>
                        <option value="I">스타일 9 · 골드월계수 점장추천</option>
                        <option value="J">스타일 10 · 3D 아치웨이브 확성기</option>
                        {customTemplates.filter((ct) =>
                          doesCustomTemplateMatchCategory(ct, 'cutting')
                        ).length > 0 && (
                          <optgroup label="★ 내가 창조한 AI 투명 다이컷 시안">
                            {customTemplates
                              .filter((ct) => doesCustomTemplateMatchCategory(ct, 'cutting'))
                              .map((ct) => (
                                <option key={ct.id} value={ct.id}>
                                  ★ AI 창조 · {ct.title}
                                </option>
                              ))}
                          </optgroup>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
                        품목 가전 일러스트 아이콘
                      </label>
                      <select
                        value={b.applianceIcon || 'auto'}
                        onChange={(e) =>
                          patchBadge({
                            applianceIcon: e.target.value as CuttingApplianceIconKind,
                          })
                        }
                        className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-bold"
                      >
                        {CUTTING_APPLIANCE_ICON_OPTIONS.map((ic) => (
                          <option key={ic.id} value={ic.id}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 px-2 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] dark:border-slate-700">
                    <div>
                      <label className="block text-[10px] font-extrabold text-[#4E5968] mb-1">
                        순위 컬러 등급
                      </label>
                      <div className="flex items-center gap-1">
                        {([1, 2, 3, 0] as const).map((rk) => (
                          <button
                            key={rk}
                            type="button"
                            onClick={() => patchBadge({ rankNum: rk })}
                            className={`flex-1 h-7 rounded-lg text-[10px] font-black border cursor-pointer ${
                              b.rankNum === rk
                                ? 'bg-[#191F28] text-white border-[#191F28]'
                                : 'bg-white text-[#4E5968] border-[#D1D6DB]'
                            }`}
                          >
                            {rk === 0 ? '특가' : `${rk}위`}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-extrabold">
                        <span>기울기 각도 ({b.tiltDeg ?? -6}°)</span>
                        {(b.tiltDeg ?? -6) !== -6 && (
                          <button
                            type="button"
                            onClick={() => patchBadge({ tiltDeg: -6 })}
                            className="text-[#1B64DA] underline cursor-pointer"
                          >
                            기본
                          </button>
                        )}
                      </div>
                      <input
                        type="range"
                        min={-16}
                        max={16}
                        step={1}
                        value={b.tiltDeg ?? -6}
                        onChange={(e) => patchBadge({ tiltDeg: Number(e.target.value) })}
                        className="w-full accent-[#1B64DA] cursor-pointer mt-1"
                      />
                    </div>
                  </div>

                  {/* ① 상단 품목·서브 리본 */}
                  <div className="p-2 rounded-xl border border-[#E5E8EB] dark:border-slate-700 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black">
                        ① 상단 서브글자 · 품목명 (비우면 숨김)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSectorMap((p) => ({ ...p, cut_kicker: !p.cut_kicker }))
                        }
                        className="text-[10.5px] font-extrabold text-[#1B64DA] inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>이 배지 글꼴·크기({Math.round(bMetrics.topSubFontScale * 100)}%)</span>
                        {openSectorMap.cut_kicker ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={b.categoryLabel}
                        onChange={(e) => patchBadge({ categoryLabel: e.target.value })}
                        onFocus={() => selectLayerKey('topSub')}
                        placeholder="품목명 (예: 전기밥솥 / 에어컨)"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={b.topKicker}
                        onChange={(e) => patchBadge({ topKicker: e.target.value })}
                        onFocus={() => selectLayerKey('topSub')}
                        placeholder="보조태그 (예: 놓치기 아쉬운 / BEST 1)"
                        className={inputCls}
                      />
                    </div>
                    {renderBadgeIsolatedTextStyleDrawer('cut_kicker', 'topSub')}
                  </div>

                  {/* ② 메인 입체 타이포 */}
                  <div className="p-2 rounded-xl border border-[#E5E8EB] dark:border-slate-700 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-[#E60012]">
                        ② 메인글자 (판매 1위 · 숨은 추천 상품 · Mini LED)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSectorMap((p) => ({ ...p, cut_head: !p.cut_head }))
                        }
                        className="text-[10.5px] font-extrabold text-[#1B64DA] inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>이 배지 글꼴·크기({Math.round(bMetrics.mainFontScale * 100)}%)</span>
                        {openSectorMap.cut_head ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={b.mainTitle}
                      onChange={(e) => patchBadge({ mainTitle: e.target.value })}
                      onFocus={() => selectLayerKey('main')}
                      placeholder="예: 판매 1위 / 숨은 추천 상품 / 냉장고"
                      className={inputCls}
                    />
                    {renderBadgeIsolatedTextStyleDrawer('cut_head', 'main')}
                  </div>

                  {/* ③ 하단 리본 배너 */}
                  <div className="p-2 rounded-xl border border-[#E5E8EB] dark:border-slate-700 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black">
                        ③ 하단 서브글자 · 곡선 리본 (비우면 숨김)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSectorMap((p) => ({ ...p, cut_sub: !p.cut_sub }))
                        }
                        className="text-[10.5px] font-extrabold text-[#1B64DA] inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>이 배지 글꼴·크기({Math.round(bMetrics.bottomSubFontScale * 100)}%)</span>
                        {openSectorMap.cut_sub ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={b.subCopy}
                      onChange={(e) => patchBadge({ subCopy: e.target.value })}
                      onFocus={() => selectLayerKey('bottomSub')}
                      placeholder="예: 알아보면 더 좋은 가성비·기능·혜택"
                      className={inputCls}
                    />
                    {renderBadgeIsolatedTextStyleDrawer('cut_sub', 'bottomSub')}
                  </div>

                  {/* 실사 제품 미니 누끼 검색/업로드 (스타일 E·F 및 커스텀에서 즉시 활용) */}
                  {(effStyle === 'E' || effStyle === 'F' || String(effStyle).startsWith('custom_')) && (
                    <div className="p-2.5 rounded-xl bg-[#EFF6FF]/60 dark:bg-blue-950/30 border border-[#93C5FD] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-[#1B64DA]">
                          실사 제품 투명 누끼 결합 (미등록 시 입체 가전 일러스트 표시)
                        </span>
                        {b.customImg && (
                          <button
                            type="button"
                            onClick={() => patchBadge({ customImg: '' })}
                            className="text-[10px] font-black text-[#E60012] underline cursor-pointer"
                          >
                            일러스트로 되돌리기
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={b.modelCode || ''}
                          onChange={(e) => patchBadge({ modelCode: e.target.value.toUpperCase() })}
                          placeholder="모델코드 (예: CRP-DHP0610FD)"
                          className={inputCls}
                        />
                        <button
                          type="button"
                          disabled={cutAiBusy}
                          onClick={async () => {
                            if (!b.modelCode) {
                              notify('모델코드를 입력해 주세요.');
                              return;
                            }
                            setCutAiBusy(true);
                            try {
                              const res = await fetchModelCutoutWithAi(b.modelCode);
                              if (res.cutoutDataUrl) {
                                patchBadge({ customImg: res.cutoutDataUrl });
                                notify('커팅 스티커에 제품 실사 누끼를 결합했습니다!');
                              }
                            } finally {
                              setCutAiBusy(false);
                            }
                          }}
                          className="h-9 px-2.5 rounded-xl bg-[#1B64DA] text-white text-[11px] font-black shrink-0 cursor-pointer"
                        >
                          {cutAiBusy ? '...' : 'AI 누끼'}
                        </button>
                        <label className="h-9 px-2.5 rounded-xl bg-white border border-[#D1D6DB] text-[11px] font-extrabold inline-flex items-center cursor-pointer shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const cut = await cutoutUploadedFile(f);
                              patchBadge({ customImg: cut.dataUrl });
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {seqPages.length > 1 && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#BFDBFE] text-[10.5px] font-extrabold text-[#1E3A8A] dark:text-blue-200 flex items-center justify-between">
                      <span>연속 분할 시트 자동 구성됨</span>
                      <span>활성 {activeMeaningfulCount}개 → {seqPages.length}장 (다음 단계에서 규격 변경)</span>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </section>
      ) : (
        /* 일반·구독·비교·설명형: 위→아래 순서대로 나뉜 섹터별 문구 + 기본 접힘 글꼴·크기·굵기·색상 */
        <section className="space-y-2">
          {orderedFields.map((fld) => {
            const isOpen = Boolean(openSectorMap[fld.id]);
            const ov = spec.sectorStyles?.[fld.sector];
            const hasCustom = Boolean(
              ov?.fontId || (ov?.sizePct && ov.sizePct !== 100) || ov?.weight || ov?.color
            );

            return (
              <div
                key={fld.id}
                className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-2.5"
              >
                <div className="flex items-center justify-between gap-1.5 mb-1.5">
                  <span className="text-[11.5px] font-black text-[#191F28] dark:text-white truncate">
                    {fld.label}
                  </span>
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {Boolean(fld.getValue(spec)) && (
                      <button
                        type="button"
                        title="이 문구 칸을 비워 POP 화면에서 완전히 숨깁니다"
                        onClick={() => setSpec((prev) => fld.setValue(prev, ''))}
                        className="px-1.5 py-0.5 rounded-md bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] text-[#E60012] dark:text-rose-300 text-[10px] font-black cursor-pointer"
                      >
                        비우기
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setOpenSectorMap((prev) => ({ ...prev, [fld.id]: !prev[fld.id] }))
                      }
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold border shrink-0 cursor-pointer ${
                      hasCustom
                        ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1B64DA]'
                        : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
                    }`}
                  >
                    <Type className="w-3 h-3" />
                    <span>글꼴·크기·굵기·색</span>
                    {isOpen ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                    </button>
                  </div>
                </div>

                {fld.multiline ? (
                  <textarea
                    rows={2}
                    value={fld.getValue(spec)}
                    onChange={(e) => setSpec((prev) => fld.setValue(prev, e.target.value))}
                    placeholder={fld.placeholder}
                    className="w-full p-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold resize-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={fld.getValue(spec)}
                    onChange={(e) => setSpec((prev) => fld.setValue(prev, e.target.value))}
                    placeholder={fld.placeholder}
                    className={inputCls}
                  />
                )}

                {renderCollapsedStyleDrawer(fld.id, fld.sector)}
              </div>
            );
          })}

          {/* 최종 가격 숫자 전용 크기·글꼴·색상 접이식 조절칸 */}
          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-black text-[#E60012]">
                가격 숫자 전용 글꼴 · 크기 · 굵기 · 색상 조절
              </span>
              <button
                type="button"
                onClick={() =>
                  setOpenSectorMap((p) => ({ ...p, price_only: !p.price_only }))
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold border bg-[#F8FAFC] dark:bg-slate-800 border-[#D1D6DB] cursor-pointer"
              >
                <span>조절 열기</span>
                {openSectorMap.price_only ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            </div>
            {renderCollapsedStyleDrawer('price_only', 'finalPrice')}
          </div>
        </section>
      )}

      {/* 빈 공간 어디든 추가해서 드래그 이동·크기 조절하는 자유 텍스트 박스 섹션 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black">자유 텍스트 박스 (드래그 이동 · 크기 조절)</span>
          <button
            type="button"
            onClick={() => {
              const newBox = createDefaultFreeTextBox(
                freeBoxes.length + 1,
                '#111827',
                '#FEF08A'
              );
              setSpec((prev) => ({
                ...prev,
                freeTextBoxes: [...(prev.freeTextBoxes || []), newBox],
              }));
              setSelectedFreeTextId(newBox.id);
              notify('POP 위에 새 텍스트 박스를 추가했습니다. 마우스/손가락으로 끌어 옮기세요!');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-[11px] font-black cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>텍스트 박스 추가</span>
          </button>
        </div>

        {freeBoxes.length === 0 ? (
          <p className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400">
            빈 공간에 추가 설명이나 스탬프 문구를 직접 얹고 싶을 때 <b>[+ 텍스트 박스 추가]</b>를 눌러 원하는 위치로 끌어서 배치하세요.
          </p>
        ) : (
          <div className="space-y-2">
            {freeBoxes.map((box, idx) => {
              const isOpen = Boolean(openFreeBoxMap[box.id]);
              const isSel = selectedFreeTextId === box.id;
              const patchBox = (patch: Partial<FreePopTextBox>) => {
                setSpec((prev) => ({
                  ...prev,
                  freeTextBoxes: (prev.freeTextBoxes || []).map((b) =>
                    b.id === box.id ? { ...b, ...patch } : b
                  ),
                }));
              };

              return (
                <div
                  key={box.id}
                  onClick={() => setSelectedFreeTextId(box.id)}
                  className={`p-2 rounded-xl border space-y-1.5 ${
                    isSel
                      ? 'border-[#1B64DA] bg-[#EFF6FF]/40 dark:bg-blue-950/30'
                      : 'border-[#E5E8EB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-black">추가 텍스트 {idx + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenFreeBoxMap((p) => ({ ...p, [box.id]: !p[box.id] }));
                        }}
                        className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#D1D6DB] text-[10px] font-extrabold cursor-pointer"
                      >
                        스타일 {isOpen ? '▲' : '▾'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSpec((prev) => ({
                            ...prev,
                            freeTextBoxes: (prev.freeTextBoxes || []).filter(
                              (b) => b.id !== box.id
                            ),
                          }));
                        }}
                        className="p-1 text-slate-400 hover:text-[#E60012] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={box.text}
                    onChange={(e) => patchBox({ text: e.target.value })}
                    placeholder="추가할 문구 입력"
                    className={inputCls}
                  />

                  {isOpen && (
                    <div className="pt-1 space-y-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={box.fontId}
                          onChange={(e) =>
                            patchBox({ fontId: e.target.value as PopFontFamilyId })
                          }
                          className="h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-bold"
                        >
                          {POP_FONT_CATALOG.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={box.fontWeight}
                          onChange={(e) => patchBox({ fontWeight: Number(e.target.value) })}
                          className="h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-bold"
                        >
                          {WEIGHT_OPTIONS.map((wo) => (
                            <option key={wo.w} value={wo.w}>
                              {wo.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <span className="text-[10px] font-extrabold">
                            크기 ({box.fontSizePx}px)
                          </span>
                          <input
                            type="range"
                            min={12}
                            max={160}
                            value={box.fontSizePx}
                            onChange={(e) => patchBox({ fontSizePx: Number(e.target.value) })}
                            className="w-full accent-[#E60012]"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] font-extrabold">
                            회전 ({box.rotateDeg}°)
                          </span>
                          <input
                            type="range"
                            min={-35}
                            max={35}
                            value={box.rotateDeg}
                            onChange={(e) => patchBox({ rotateDeg: Number(e.target.value) })}
                            className="w-full accent-[#1B64DA]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <label className="inline-flex items-center gap-1 text-[10.5px] font-extrabold cursor-pointer">
                          <input
                            type="color"
                            value={box.color || '#111827'}
                            onChange={(e) => patchBox({ color: e.target.value })}
                            className="w-5 h-5 rounded border-0 p-0"
                          />
                          <span>글자색</span>
                        </label>
                        <label className="inline-flex items-center gap-1 text-[10.5px] font-extrabold cursor-pointer">
                          <input
                            type="color"
                            value={box.bgColor || '#FEF08A'}
                            onChange={(e) => patchBox({ bgColor: e.target.value })}
                            className="w-5 h-5 rounded border-0 p-0"
                          />
                          <span>배경칩</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            patchBox({ bgColor: box.bgColor ? '' : '#FEF08A' })
                          }
                          className="px-2 py-0.5 rounded bg-white border border-[#D1D6DB] text-[10px] font-black cursor-pointer"
                        >
                          {box.bgColor ? '배경 투명하게' : '배경칩 켜기'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   STEP 5: 유형별 맞춤 용지 규격 · 분할 옵션 · 비교표→커팅 세트 생성 · 인쇄/PDF/영상 출력
   ═══════════════════════════════════════════════════════════════════════════ */
export interface StorePopWizardStep5Props {
  spec: StorePopSpec;
  customTemplates?: CustomPopTemplateDef[];
  selectedCuttingTarget?: SelectedCuttingLayerTarget | null;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  queueCount: number;
  isExporting: boolean;
  onAddCurrentToQueue: () => void;
  onAddCustomSpecToQueue?: (customSpec: StorePopSpec, msg?: string) => void;
  onPrintNow: () => void;
  onPrintCurrentOnly?: () => void;
  onDownloadPdf: () => void;
  onDownloadCurrentPdfOnly?: () => void;
  onDownloadPng: () => void;
  onOpenTvFullscreen: () => void;
  onDownloadTvMp4: () => void;
  notify: (msg: string) => void;
}

export const StorePopWizardStep5: React.FC<StorePopWizardStep5Props> = ({
  spec,
  customTemplates = [],
  selectedCuttingTarget,
  setSpec,
  queueCount,
  isExporting,
  onAddCurrentToQueue,
  onAddCustomSpecToQueue,
  onPrintNow,
  onPrintCurrentOnly,
  onDownloadPdf,
  onDownloadCurrentPdfOnly,
  onDownloadPng,
  onOpenTvFullscreen,
  onDownloadTvMp4,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  const catMeta = getCategoryMeta(activeCat);
  const allowedFormats = getAllowedFormatsForCategory(activeCat, spec.tpl);

  const handleSelectFmt = (fmtId: StorePopFormat) => {
    setSpec((prev) => {
      const nextGrid: CuttingSheetGridKind =
        fmtId === 'CUTTING_A4_1UP' ||
        fmtId === 'CUTTING_A3_1UP' ||
        fmtId === 'CUTTING_A3_SPLIT_A4_2UP'
          ? '1up'
          : fmtId === 'CUTTING_A4_2UP' || fmtId === 'CUTTING_A3_2UP'
          ? '2up'
          : fmtId === 'CUTTING_A4_4UP' || fmtId === 'CUTTING_A3_4UP'
          ? '4up'
          : fmtId === 'CUTTING_A4_6UP' || fmtId === 'CUTTING_A3_6UP'
          ? '6up'
          : prev.cutting.sheetGrid;
      return {
        ...prev,
        fmt: fmtId,
        cutting: {
          ...prev.cutting,
          sheetGrid: nextGrid,
        },
      };
    });
  };

  return (
    <div className="space-y-3">
      {/* 1. 선택한 유형에 맞는 용지 크기·분할 규격 선택 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black">
            ① 출력 용지 크기 · {activeCat === 'explain' ? '세로/가로 방향 선택' : '분할 규격 선택'}
          </span>
          <span className="text-[10.5px] font-bold text-[#1B64DA]">{catMeta.shortLabel} 맞춤</span>
        </div>

        {activeCat === 'explain' && (
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#CBD5E1] dark:border-slate-700 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  handleSelectFmt(spec.fmt === 'A3_LANDSCAPE' ? 'A3' : 'A4')
                }
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                  spec.fmt !== 'A4_LANDSCAPE' &&
                  spec.fmt !== 'A3_LANDSCAPE' &&
                  spec.fmt !== 'A3_SPLIT_A4_2UP'
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-100 border-[#D1D6DB]'
                }`}
              >
                📄 세로형 (스탠드 · 벽면용)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSelectFmt(spec.fmt === 'A3' ? 'A3_LANDSCAPE' : 'A4_LANDSCAPE')
                }
                className={`py-2 px-2.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                  spec.fmt === 'A4_LANDSCAPE' ||
                  spec.fmt === 'A3_LANDSCAPE' ||
                  spec.fmt === 'A3_SPLIT_A4_2UP'
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-900 text-[#191F28] dark:text-slate-100 border-[#D1D6DB]'
                }`}
              >
                🖥 가로 와이드형 (가전 상단용)
              </button>
            </div>

            {(spec.fmt === 'A4_LANDSCAPE' ||
              spec.fmt === 'A3_LANDSCAPE' ||
              spec.fmt === 'A3_SPLIT_A4_2UP') && (
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold text-[#4E5968] dark:text-slate-300">
                  가로형 황금비율 블록 재배치 방식
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'auto', label: '자동 황금비율' },
                      { id: 'golden_split', label: '좌우 38:62 분할' },
                      { id: 'top_down', label: '상하 파노라마' },
                    ] as Array<{ id: ExplainLandscapeLayoutMode; label: string }>
                  ).map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() =>
                        setSpec((p) => ({
                          ...p,
                          solution: { ...p.solution, landscapeLayoutMode: lm.id },
                        }))
                      }
                      className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                        (spec.solution.landscapeLayoutMode || 'auto') === lm.id
                          ? 'bg-[#191F28] text-white border-[#191F28]'
                          : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#D1D6DB]'
                      }`}
                    >
                      {lm.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300">
                상단 하이마트 로고바 · 하단 푸터 숨김 (블록 여백 최대화)
              </span>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    solution: {
                      ...p.solution,
                      hideTopMasthead: !p.solution.hideTopMasthead,
                    },
                  }))
                }
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                  spec.solution.hideTopMasthead
                    ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                    : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#D1D6DB]'
                }`}
              >
                {spec.solution.hideTopMasthead ? '여백최대 ON' : '기본 표시'}
              </button>
            </div>

            {(isFreeformExplainFrame(spec.solutionVariant) || Boolean(spec.solutionVariant?.startsWith('custom_') && customTemplates.find((c) => c.id === spec.solutionVariant)?.explainMeta?.isDieCutCanvas)) && (
              <div className="pt-1.5 border-t border-[#CBD5E1] dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black text-[#E60012]">
                    ✂ 자유 다이컷 외곽 오림점선 · 크기 ({spec.solution.freeformScalePct ?? 100}%)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((p) => ({
                        ...p,
                        solution: {
                          ...p.solution,
                          showDieCutLine: p.solution.showDieCutLine === false,
                        },
                      }))
                    }
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                      spec.solution.showDieCutLine !== false
                        ? 'bg-[#191F28] text-[#FACC15] border-[#191F28]'
                        : 'bg-white text-[#6B7684] border-[#CBD5E1]'
                    }`}
                  >
                    ✂ 점선 {spec.solution.showDieCutLine !== false ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min={68}
                  max={118}
                  step={2}
                  value={spec.solution.freeformScalePct ?? 100}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      solution: {
                        ...p.solution,
                        freeformScalePct: Number(e.target.value),
                      },
                    }))
                  }
                  className="w-full accent-[#E60012] cursor-pointer"
                />
              </div>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          {allowedFormats.map((f) => {
            const selected = spec.fmt === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSelectFmt(f.id)}
                className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  selected
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-black truncate">{f.title}</div>
                  <div
                    className={`text-[10.5px] font-semibold truncate ${
                      selected ? 'text-slate-200' : 'text-[#6B7684] dark:text-slate-400'
                    }`}
                  >
                    {f.sub}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                    selected
                      ? 'bg-[#FACC15] text-[#111827]'
                      : 'bg-white dark:bg-slate-900 text-[#4E5968] border border-[#D1D6DB]'
                  }`}
                >
                  {f.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* A5 2분할 선택 시: 동일 2장 복사 vs 서로 다른 A5 POP 2개 A4 한 장 합쳐 찍기 */}
        {spec.fmt === 'A5_2UP' && (
          <div className="mt-2 p-2.5 rounded-xl bg-[#EFF6FF]/70 dark:bg-blue-950/30 border border-[#93C5FD] space-y-2">
            <div className="text-[11px] font-black text-[#1E3A8A] dark:text-blue-200">
              A5 2분할 인쇄 방식 (A4 용지 1장에 좌·우 2개 인쇄)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setSpec((p) => ({ ...p, a5PairMode: 'duplicate' }))}
                className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                  (spec.a5PairMode || 'duplicate') === 'duplicate'
                    ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                    : 'bg-white text-[#4E5968] border-[#CBD5E1]'
                }`}
              >
                현재 POP 똑같이 2장
              </button>
              <button
                type="button"
                onClick={() => setSpec((p) => ({ ...p, a5PairMode: 'pair_queue' }))}
                className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                  spec.a5PairMode === 'pair_queue'
                    ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                    : 'bg-white text-[#4E5968] border-[#CBD5E1]'
                }`}
              >
                서로 다른 2개 합쳐 찍기
              </button>
            </div>
            {spec.a5PairMode === 'pair_queue' && (
              <p className="text-[10.5px] font-bold text-[#1E40AF] dark:text-blue-200 leading-snug">
                첫 번째 A5를 만들고 아래 <b>[보관함에 담기]</b>를 누른 뒤, 두 번째 A5를 만들고 담거나 바로 인쇄하면 <b>A4 한 장에 서로 다른 2개가 나란히</b> 찍혀 나옵니다!
              </p>
            )}
          </div>
        )}

        {/* 커팅 POP 전용 배지 전체 크기 슬라이더 + 오릴 점선 · 부착선 · 상단 안내줄 여백 스위치 */}
        {activeCat === 'cutting' && (
          <div className="pt-1 space-y-2">
            {(() => {
              const curMasterPct = spec.cutting.badgeScalePct ?? 100;
              const selIdx = Math.max(
                0,
                Math.min(
                  selectedCuttingTarget?.badgeIndex ?? 0,
                  Math.max(0, spec.cutting.badges.length - 1)
                )
              );
              const selBadge = spec.cutting.badges[selIdx] || spec.cutting.badges[0];
              const selMetrics = resolveCuttingBadgeMetrics(selBadge, spec.cutting);
              const phys = estimateCuttingBadgePhysicalCm(
                spec.fmt,
                spec.cutting.sheetGrid || '6up',
                curMasterPct,
                selMetrics.scalePct
              );
              return (
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#CBD5E1] dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-black">
                    <span>🎯 #{selIdx + 1}번 배지 개별 크기 ({selMetrics.scalePct}%)</span>
                    <span className="text-[#E60012]">
                      실물 약 {phys.widthCm} × {phys.heightCm}cm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={55}
                    max={155}
                    step={2}
                    value={selMetrics.scalePct}
                    onChange={(e) =>
                      setSpec((p) => ({
                        ...p,
                        cutting: applyCuttingBadgePatchWithScope(
                          p.cutting,
                          selIdx,
                          { scalePct: Number(e.target.value) },
                          'slot'
                        ),
                      }))
                    }
                    className="w-full accent-[#1B64DA] cursor-pointer"
                  />
                  <div className="pt-1 border-t border-[#E5E8EB] dark:border-slate-700">
                    <div className="flex items-center justify-between text-[10px] font-extrabold text-[#6B7684]">
                      <span>시트 전체 마스터 출력 배율 ({curMasterPct}%)</span>
                      {curMasterPct !== 100 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSpec((p) => ({
                              ...p,
                              cutting: { ...p.cutting, badgeScalePct: 100 },
                            }))
                          }
                          className="text-[#1B64DA] underline cursor-pointer"
                        >
                          100% 복원
                        </button>
                      )}
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={145}
                      step={5}
                      value={curMasterPct}
                      onChange={(e) =>
                        setSpec((p) => ({
                          ...p,
                          cutting: { ...p.cutting, badgeScalePct: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#E60012] cursor-pointer"
                    />
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    cutting: { ...p.cutting, showCutLine: !p.cutting.showCutLine },
                  }))
                }
                className={`py-2 px-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer ${
                  spec.cutting.showCutLine
                    ? 'bg-[#EFF6FF] border-[#1B64DA] text-[#1B64DA]'
                    : 'bg-[#F8FAFC] border-[#D1D6DB] text-[#6B7684]'
                }`}
              >
                ✂ 점선 {spec.cutting.showCutLine ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    cutting: { ...p.cutting, showFoldGuide: !p.cutting.showFoldGuide },
                  }))
                }
                className={`py-2 px-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer ${
                  spec.cutting.showFoldGuide
                    ? 'bg-[#EFF6FF] border-[#1B64DA] text-[#1B64DA]'
                    : 'bg-[#F8FAFC] border-[#D1D6DB] text-[#6B7684]'
                }`}
              >
                ▲ 부착선 {spec.cutting.showFoldGuide ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    cutting: {
                      ...p.cutting,
                      hideSheetHeader: !p.cutting.hideSheetHeader,
                    },
                  }))
                }
                className={`py-2 px-1.5 rounded-xl text-[10.5px] font-black border cursor-pointer ${
                  spec.cutting.hideSheetHeader
                    ? 'bg-[#EFF6FF] border-[#1B64DA] text-[#1B64DA]'
                    : 'bg-[#F8FAFC] border-[#D1D6DB] text-[#6B7684]'
                }`}
              >
                여백최대 {spec.cutting.hideSheetHeader ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 비교표 전용: 입력된 전 모델(2~4모델 전체 · 순위+강점 풀세트 또는 특대형 1개씩 연속 출력) 커팅 완벽 연동 */}
      {activeCat === 'compare' && (
        <section className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] dark:bg-amber-950/30 p-3 space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-black text-[#92400E] dark:text-amber-200 inline-flex items-center gap-1">
              <Scissors className="w-3.5 h-3.5 text-[#E60012]" />
              <span>비교표 전 모델 → 팝아트 커팅 POP 연동</span>
            </span>
            <span className="text-[10px] font-black text-[#E60012]">
              {spec.compare.modelCount || 3}개 모델 전체 반영
            </span>
          </div>

          {(
            [
              {
                mode: 'rank_and_point' as CompareToCuttingLinkMode,
                fmt: 'CUTTING_A3_6UP' as StorePopFormat,
                grid: '6up' as CuttingSheetGridKind,
                label: `전 모델 순위 + 핵심강점 풀세트 연동 (${(spec.compare.modelCount || 3) * 2}개 배지)`,
                msg: '비교표의 모든 모델별 순위 배지와 핵심강점·혜택가 커팅 세트를 빠짐없이 연동했습니다!',
                primary: true,
              },
              {
                mode: 'rank_only' as CompareToCuttingLinkMode,
                fmt: 'CUTTING_A4_1UP' as StorePopFormat,
                grid: '1up' as CuttingSheetGridKind,
                label: `1위~${spec.compare.modelCount || 3}위 특대형 1장씩 연속 출력 연동 (${spec.compare.modelCount || 3}장 연속)`,
                msg: '1위부터 마지막 순위 모델까지 특대형(A4 1장당 1개) 연속 페이지로 모두 생성했습니다!',
                primary: false,
              },
            ] as const
          ).map((btn) => (
            <button
              key={btn.mode}
              type="button"
              onClick={() => {
                const companionCut = {
                  ...buildCompanionCuttingFromCompare(
                    spec.compare,
                    spec.store.branchName,
                    spec.cutting,
                    btn.mode
                  ),
                  sheetGrid: btn.grid,
                };
                const cutSpec: StorePopSpec = {
                  ...JSON.parse(JSON.stringify(spec)),
                  id: 'q_cut_' + Date.now().toString(36),
                  primaryCategory: 'cutting',
                  hubMenu: 'edge_cutting',
                  tpl: 'edge_cutting',
                  cuttingVariant: 'A',
                  fmt: btn.fmt,
                  cutting: companionCut,
                };
                if (onAddCustomSpecToQueue) {
                  onAddCustomSpecToQueue(cutSpec, btn.msg);
                }
                setSpec((prev) => ({
                  ...prev,
                  primaryCategory: 'cutting',
                  hubMenu: 'edge_cutting',
                  tpl: 'edge_cutting',
                  cuttingVariant: 'A',
                  fmt: btn.fmt,
                  cutting: companionCut,
                }));
              }}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                btn.primary
                  ? 'bg-gradient-to-r from-[#D97706] to-[#E60012] text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-[#F59E0B] text-[#92400E] dark:text-amber-200 hover:bg-[#FEF3C7]'
              }`}
            >
              <Scissors className="w-3.5 h-3.5 shrink-0" />
              <span>{btn.label}</span>
            </button>
          ))}
        </section>
      )}

      {/* 2. 최종 출력 액션 (커팅·설명형에서는 TV/영상 버튼 원천 미노출!) */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
        <div className="text-xs font-black">② 최종 인쇄 및 파일 저장</div>

        <button
          type="button"
          onClick={onPrintNow}
          className="w-full py-3 px-4 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-sm font-black shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>
            {queueCount > 0 ? `보관함 전체 바로 인쇄 (${queueCount}건)` : '현재 POP 바로 인쇄하기'}
          </span>
        </button>

        {queueCount > 0 && (onPrintCurrentOnly || onDownloadCurrentPdfOnly) && (
          <div className="grid grid-cols-2 gap-1.5">
            {onPrintCurrentOnly && (
              <button
                type="button"
                onClick={onPrintCurrentOnly}
                className="py-2 px-2.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] text-[#E60012] dark:text-rose-300 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>현재 화면 1장만 인쇄</span>
              </button>
            )}
            {onDownloadCurrentPdfOnly && (
              <button
                type="button"
                disabled={isExporting}
                onClick={onDownloadCurrentPdfOnly}
                className="py-2 px-2.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#93C5FD] text-[#1B64DA] dark:text-blue-300 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>현재 화면 1장만 PDF</span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isExporting}
            onClick={onDownloadPdf}
            className="py-2.5 px-3 rounded-xl bg-[#191F28] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{queueCount > 0 ? `전체 통합 PDF (${queueCount}건)` : '초고화질 PDF'}</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={onDownloadPng}
            className="py-2.5 px-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#059669]" />
            <span>고해상도 PNG</span>
          </button>
        </div>



        {catMeta.allowsTvVideoOutput && (
          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onOpenTvFullscreen}
              className="py-2 px-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5 text-[#1B64DA]" />
              <span>매장 TV 전체화면</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={onDownloadTvMp4}
              className="py-2 px-2.5 rounded-xl bg-[#F3E8FF] dark:bg-purple-500/20 border border-[#D8B4FE] text-[#6D28D9] dark:text-purple-200 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Film className="w-3.5 h-3.5" />
              <span>4K 모션 MP4 영상</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
