import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FlipHorizontal,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  Zap,
} from 'lucide-react';
import { AFFILIATE_CARDS } from '../types/proposal';
import {
  generateAiColorPaletteForSpec,
  fetchCompareModelsSpecsWithAi,
} from './storePopAiAssistant';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import { StorePopExplainStep1Director } from './StorePopExplainWizardPanels';
import { StorePopHybridStep2Panel } from './StorePopHybridWizardPanels';
import { StorePopMixedSetStep2Panel } from './StorePopMixedSetWizardPanels';
import {
  COMPARE_CATEGORY_PRESETS,
  POP_PRIMARY_CATEGORIES,
  PopPrimaryCategory,
} from './storePopIspConfig';
import {
  applyCuratedPaletteToConfig,
  CURATED_POP_PALETTES,
  deleteUserPopPalette,
  getDesignerPalettesByMood,
  harmonizePaletteAroundLockedSlots,
  isDarkHexColor,
  loadSavedUserPopPalettes,
  POP_INTERIOR_MOOD_OPTIONS,
  PopColorConfig,
  PopColorSlotKey,
  PopInteriorMood,
  SavedUserPopPalette,
  saveUserPopPalette,
} from './storePopPaletteAndTypo';
import {
  computeGeneralSingleOrSetResult,
  computeSingleSubscriptionResult,
  formatManwonClean,
  loadLiveQuoteBridgeSnapshot,
  normalizeStrictSubPeriod,
  resetGeneralSalesCalcDiscounts,
  smartParseToManwon,
} from './storePopSalesCalcEngine';
import { recalculateMixedSetTotals } from './storePopMixedSetConfig';
import {
  applySmartThemeVariantTransition,
  applyThemeVariantMonthPreset,
  areDeletedDesignListsEqual,
  computeAutoPackageStageLayout,
  CustomExplainCardStyle,
  CustomPopTemplateDef,
  cutoutUploadedFile,
  estimateApplianceBaseWidth,
  getActiveVariantForSpec,
  isValidHigherBasePrice,
  normalizePackageSubPeriod,
  stripPriceTokensFromSpecText,
  resolvePrimaryCategoryForSpec,
  StorePopFormat,
  StorePopSpec,
  StudioCatalogItem,
  syncPackageSubAutoFields,
} from './storePopStudioConfig';
import {
  CategoryDesignOption,
  getAllowedFormatsForCategory,
  getDesignsForPrimaryCategory,
  getManualColorSlotsForSpec,
  getMergedDesignsForPrimaryCategory,
  isHandwritingDockVariant,
} from './storePopWizardConfig';

const QUICK_COLOR_SWATCHES = [
  '#12151E',
  '#FAF8F4',
  '#FFFFFF',
  '#E60012',
  '#1428A0',
  '#1B4332',
  '#FACC15',
  '#D4A84B',
  '#0284C7',
  '#7C3AED',
  '#EC4899',
  '#EA580C',
];

export interface StorePopWizardStep1Props {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  customTemplates?: CustomPopTemplateDef[];
  onToggleCustomMask?: (tplId: string, nextMask: boolean) => void;
  onOpenAiDesignCreator?: () => void;
  onUpdateCustomExplainCardStyle?: (
    templateId: string,
    cardStyle: CustomExplainCardStyle
  ) => void;
  workingDeletedDesignIds?: string[];
  savedDeletedDesignIds?: string[];
  onDeleteDesignOption?: (designId: string) => void;
  onSaveDesignListAsDefault?: () => void;
  onRevertUnsavedDesignList?: () => void;
  onFactoryRestoreDesigns?: (onlyCurrentCategory?: boolean) => void;
  notify: (msg: string) => void;
}

export const StorePopWizardStep1: React.FC<StorePopWizardStep1Props> = ({
  spec,
  setSpec,
  customTemplates = [],
  onToggleCustomMask,
  onOpenAiDesignCreator,
  onUpdateCustomExplainCardStyle,
  workingDeletedDesignIds = [],
  savedDeletedDesignIds = [],
  onDeleteDesignOption,
  onSaveDesignListAsDefault,
  onRevertUnsavedDesignList,
  onFactoryRestoreDesigns,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  const allCatDesigns = getMergedDesignsForPrimaryCategory(activeCat, customTemplates);
  const filteredDesigns = allCatDesigns.filter((d) => !workingDeletedDesignIds.includes(d.id));
  const designs = filteredDesigns.length > 0 ? filteredDesigns : [allCatDesigns[0]];
  const deletedInCurCatCount = allCatDesigns.length - designs.length;
  const hasUnsavedDesignDeletes = !areDeletedDesignListsEqual(
    workingDeletedDesignIds,
    savedDeletedDesignIds
  );
  const activeVar = getActiveVariantForSpec(spec);

  const [colorHistory, setColorHistory] = useState<PopColorConfig[]>([]);
  const [aiMoodPrompt, setAiMoodPrompt] = useState<string>('');
  const [aiColorBusy, setAiColorBusy] = useState<boolean>(false);
  const [showManualColors, setShowManualColors] = useState<boolean>(false);
  const [savedPalettes, setSavedPalettes] = useState<SavedUserPopPalette[]>(() =>
    loadSavedUserPopPalettes()
  );

  const manualSlotsMeta = getManualColorSlotsForSpec(spec);
  const cc = spec.colorConfig;

  const pushColorUndo = (cur: PopColorConfig) => {
    setColorHistory((prev) => [cur, ...prev].slice(0, 15));
  };

  const handleSelectPrimaryCategory = (nextCat: PopPrimaryCategory) => {
    const rawCatDesigns = getMergedDesignsForPrimaryCategory(nextCat, customTemplates);
    const visCatDesigns = rawCatDesigns.filter((d) => !workingDeletedDesignIds.includes(d.id));
    const catDesigns = visCatDesigns.length > 0 ? visCatDesigns : rawCatDesigns;
    const currentStillValid = catDesigns.find(
      (d) => d.tpl === spec.tpl && d.variant === activeVar
    );
    const chosen = currentStillValid || catDesigns[0];

    setSpec((prev) => {
      const lockedColor = prev.colorConfig;
      const lockedTypo = prev.typoConfig;
      const lockedSectors = prev.sectorStyles;

      const nextSingleKind: 'sale' | 'sub' =
        nextCat === 'sub_single' ? 'sub' : 'sale';
      const nextPkgMode: 'sale' | 'sub' =
        nextCat === 'sub_set' ? 'sub' : 'sale';
      const singleModeFlipped =
        (nextCat === 'general_single' || nextCat === 'sub_single') &&
        prev.singleSaleKind !== nextSingleKind;
      const pkgModeFlipped =
        (nextCat === 'general_set' || nextCat === 'sub_set') &&
        prev.pkg.saleMode !== nextPkgMode;

      const preUpdatedPrev: StorePopSpec = {
        ...prev,
        primaryCategory: nextCat,
        singleSaleKind: nextSingleKind,
        pkg: {
          ...prev.pkg,
          saleMode:
            nextCat === 'general_set' || nextCat === 'sub_set'
              ? nextPkgMode
              : prev.pkg.saleMode,
        },
      };

      let transitioned =
        singleModeFlipped || pkgModeFlipped
          ? applyThemeVariantMonthPreset(
              preUpdatedPrev,
              chosen.tpl,
              chosen.variant,
              prev.month
            )
          : applySmartThemeVariantTransition(
              preUpdatedPrev,
              chosen.tpl,
              chosen.variant,
              prev.month
            );

      if (singleModeFlipped && nextSingleKind === 'sale') {
        transitioned.dockHand = {
          ...transitioned.dockHand,
          subMonthlyText: '',
          subPeriodNote: '',
        };
      }

      const allowedFmts = getAllowedFormatsForCategory(nextCat, chosen.tpl);
      let nextFmt: StorePopFormat = transitioned.fmt;
      if (!allowedFmts.some((f) => f.id === nextFmt)) {
        nextFmt = allowedFmts[0]?.id || 'A4';
      }

      transitioned = {
        ...transitioned,
        primaryCategory: nextCat,
        singleSaleKind: nextSingleKind,
        fmt: nextFmt,
        pkg: syncPackageSubAutoFields({
          ...transitioned.pkg,
          saleMode:
            nextCat === 'general_set' || nextCat === 'sub_set'
              ? nextPkgMode
              : transitioned.pkg.saleMode,
        }),
        salesCalc:
          nextCat === 'mixed_set' && activeCat !== 'mixed_set'
            ? resetGeneralSalesCalcDiscounts(transitioned.salesCalc, 'mixed_set')
            : {
                ...transitioned.salesCalc,
                calcMode:
                  nextCat === 'sub_single'
                    ? 'sub_single'
                    : nextCat === 'general_set'
                    ? 'general_set'
                    : nextCat === 'sub_set'
                    ? 'sub_multi'
                    : nextCat === 'hybrid_combo'
                    ? 'hybrid_combo'
                    : nextCat === 'mixed_set'
                    ? 'mixed_set'
                    : 'general_single',
              },
      };

      if (nextCat === 'mixed_set') {
        transitioned.mixedSet = recalculateMixedSetTotals({
          mixedSet: transitioned.mixedSet,
          instantDiscMan: transitioned.salesCalc.instantDiscMan,
          multiSetDiscMan: transitioned.salesCalc.multiSetDiscMan,
          extraPointMan: transitioned.salesCalc.extraPointMan,
          autoTierCashback: transitioned.salesCalc.autoTierCashback,
          manualCardCashbackMan: transitioned.salesCalc.manualCardCashbackMan,
          customExtraDiscounts: transitioned.salesCalc.customExtraDiscounts,
          generalCardType: transitioned.salesCalc.generalCardType,
          hiPreedCounts: transitioned.salesCalc.hiPreedCounts,
          includeAllCare50k: transitioned.salesCalc.includeAllCare50k,
        });
      }

      if (prev.styleLocked) {
        transitioned.colorConfig = lockedColor;
        transitioned.typoConfig = lockedTypo;
        transitioned.sectorStyles = lockedSectors;
      }

      return transitioned;
    });
  };

  const handleSelectDesign = (opt: CategoryDesignOption) => {
    setSpec((prev) => {
      const lockedColor = prev.colorConfig;
      const lockedTypo = prev.typoConfig;
      const lockedSectors = prev.sectorStyles;

      const transitioned = applySmartThemeVariantTransition(
        prev,
        opt.tpl,
        opt.variant,
        prev.month
      );

      const allowedFmts = getAllowedFormatsForCategory(activeCat, opt.tpl);
      const nextFmt = allowedFmts.some((f) => f.id === transitioned.fmt)
        ? transitioned.fmt
        : allowedFmts[0]?.id || 'A4';

      const nextCutting =
        opt.tpl === 'edge_cutting'
          ? {
              ...transitioned.cutting,
              badges: transitioned.cutting.badges.map((b) => ({
                ...b,
                styleOverride: undefined,
              })) as typeof transitioned.cutting.badges,
            }
          : transitioned.cutting;

      return {
        ...transitioned,
        cutting: nextCutting,
        primaryCategory: activeCat,
        fmt: nextFmt,
        colorConfig: prev.styleLocked ? lockedColor : transitioned.colorConfig,
        typoConfig: prev.styleLocked ? lockedTypo : transitioned.typoConfig,
        sectorStyles: prev.styleLocked ? lockedSectors : transitioned.sectorStyles,
      };
    });
  };

  const lockedSlotKeys = Object.entries(cc.lockedSlots || {})
    .filter(([, isLocked]) => Boolean(isLocked))
    .map(([k]) => k as PopColorSlotKey);

  const handleAutoArtDirectorRecommend = async () => {
    pushColorUndo(cc);
    const { colorConfig } = await generateAiColorPaletteForSpec({
      spec,
      autoArtDirect: true,
    });
    setSpec((prev) => ({ ...prev, colorConfig }));
    notify(`AI 아트디렉터 추천 배색: ${colorConfig.paletteName}`);
  };

  const handleClickAiFeeling = async (mood: PopInteriorMood) => {
    pushColorUndo(cc);
    const { colorConfig } = await generateAiColorPaletteForSpec({
      spec,
      mood,
    });
    setSpec((prev) => ({ ...prev, colorConfig }));
    notify(`디자이너 배색 적용: ${colorConfig.paletteName}`);
  };

  const handleRunCustomAiPromptColor = async (presetPrompt?: string) => {
    const targetPrompt = (presetPrompt ?? aiMoodPrompt).trim();
    if (!targetPrompt) {
      void handleAutoArtDirectorRecommend();
      return;
    }
    if (presetPrompt) {
      setAiMoodPrompt(presetPrompt);
    }
    setAiColorBusy(true);
    try {
      pushColorUndo(cc);
      const { colorConfig, usedGemini } = await generateAiColorPaletteForSpec({
        spec,
        customPrompt: targetPrompt,
      });
      setSpec((prev) => ({ ...prev, colorConfig }));
      notify(
        usedGemini
          ? `Gemini 아트디렉터 조색: ${colorConfig.paletteName}`
          : `디자이너 색채학 조색: ${colorConfig.paletteName}`
      );
    } finally {
      setAiColorBusy(false);
    }
  };

  const handleManualSlotChange = (slot: PopColorSlotKey, hex: string) => {
    setSpec((prev) => ({
      ...prev,
      colorConfig: {
        ...prev.colorConfig,
        overrideEnabled: true,
        paletteName: '수동 세밀 조색',
        harmonyBadge: '수동 커스텀 + 잠금 보호',
        [slot]: hex,
        manualSlots: {
          ...(prev.colorConfig.manualSlots || {}),
          [slot]: true,
        },
      },
    }));
  };

  const handleToggleSlotLock = (slot: PopColorSlotKey) => {
    setSpec((prev) => {
      const prevLocks = prev.colorConfig.lockedSlots || {};
      const nextVal = !prevLocks[slot];
      return {
        ...prev,
        colorConfig: {
          ...prev.colorConfig,
          lockedSlots: {
            ...prevLocks,
            [slot]: nextVal,
          },
        },
      };
    });
  };

  const handleHarmonizeUnlockedAroundManual = () => {
    pushColorUndo(cc);
    const tempLocks: Partial<Record<PopColorSlotKey, boolean>> = {
      ...(cc.lockedSlots || {}),
      ...(cc.manualSlots || {}),
    };
    if (!Object.values(tempLocks).some(Boolean)) {
      tempLocks.headerColor = true;
    }
    const baseSeed: PopColorConfig = {
      ...cc,
      lockedSlots: tempLocks,
      designerNote: '고정한 기준 색상을 중심축으로 나머지 바탕·타이틀·포컬의 색온도와 명도 대비를 재조율했습니다.',
    };
    const harmonized = harmonizePaletteAroundLockedSlots(baseSeed, baseSeed);
    setSpec((prev) => ({
      ...prev,
      colorConfig: {
        ...harmonized,
        paletteName: '기준색 맞춤 디자이너 조화',
      },
    }));
    notify('선택하신 색상을 기준으로 나머지 부위를 색채학 비율로 조화시켰습니다.');
  };

  // 디자인 그룹별로 묶어 한눈에 깔끔히 표시
  const designGroups = Array.from(new Set(designs.map((d) => d.groupLabel)));

  return (
    <div className="space-y-3.5">
      {/* 1. 최상단 7대 유형 선택 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#191F28] dark:text-white">
            ① 만들 POP 유형 선택
          </span>
          <span className="text-[10.5px] font-bold text-[#1B64DA] dark:text-blue-400">
            유형별 맞춤 메뉴 자동 전환
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {POP_PRIMARY_CATEGORIES.map((cat) => {
            const isAct = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectPrimaryCategory(cat.id)}
                className={`py-2 px-1 rounded-xl text-[11.5px] font-black border transition cursor-pointer text-center break-keep leading-tight ${
                  isAct
                    ? 'bg-[#E60012] text-white border-[#E60012] shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-[#191F28] dark:text-slate-200 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 설명형일 때는 AI 황금비율 블록 조립 + 참고사진 비전 역설계 패널 발동 / 그 외 유형은 디자인 시안 선택 */}
      {activeCat === 'explain' ? (
        <StorePopExplainStep1Director
          spec={spec}
          setSpec={setSpec}
          customTemplates={customTemplates}
          workingDeletedDesignIds={workingDeletedDesignIds}
          savedDeletedDesignIds={savedDeletedDesignIds}
          onDeleteDesignOption={onDeleteDesignOption}
          onSaveDesignListAsDefault={onSaveDesignListAsDefault}
          onRevertUnsavedDesignList={onRevertUnsavedDesignList}
          onFactoryRestoreDesigns={onFactoryRestoreDesigns}
          onOpenAiDesignCreator={onOpenAiDesignCreator}
          onUpdateCustomExplainCardStyle={onUpdateCustomExplainCardStyle}
          notify={notify}
        />
      ) : (
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <span className="text-xs font-black text-[#191F28] dark:text-white">
            ② POP 디자인 시안 ({designs.length}종)
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            {hasUnsavedDesignDeletes && (
              <>
                <button
                  type="button"
                  onClick={() => onSaveDesignListAsDefault?.()}
                  className="px-2 py-1 rounded-lg bg-[#1B64DA] text-white text-[10.5px] font-black cursor-pointer shadow-2xs"
                >
                  기본으로 저장
                </button>
                <button
                  type="button"
                  onClick={() => onRevertUnsavedDesignList?.()}
                  className="px-2 py-1 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 border border-[#CBD5E1] text-[#191F28] dark:text-slate-200 text-[10.5px] font-black cursor-pointer"
                >
                  복원
                </button>
              </>
            )}
            {(deletedInCurCatCount > 0 || savedDeletedDesignIds.length > 0) && (
              <button
                type="button"
                onClick={() => onFactoryRestoreDesigns?.(false)}
                title="삭제·숨김 처리했던 모든 기본 시안을 처음 상태로 되살립니다"
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] text-[#E60012] dark:text-rose-300 text-[10.5px] font-black cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>기본 복원{deletedInCurCatCount > 0 ? ` (+${deletedInCurCatCount})` : ''}</span>
              </button>
            )}
          </div>
        </div>

        {hasUnsavedDesignDeletes && (
          <div className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#93C5FD] text-[10.5px] font-extrabold text-[#1E3A8A] dark:text-blue-200 leading-snug">
            시안 구성을 변경했습니다. <b>[기본으로 저장]</b>을 누르면 이 목록이 기본이 되며, 저장 전 <b>[복원]</b>을 누르면 즉시 되돌아갑니다.
          </div>
        )}

        {designGroups.map((grp) => {
          const items = designs.filter((d) => d.groupLabel === grp);
          return (
            <div key={grp} className="space-y-1.5">
              {designGroups.length > 1 && (
                <div className="text-[11px] font-extrabold text-[#6B7684] dark:text-slate-400 px-0.5">
                  • {grp}
                </div>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((opt) => {
                  const selected = spec.tpl === opt.tpl && activeVar === opt.variant;
                  return (
                    <div key={opt.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => handleSelectDesign(opt)}
                        className={`w-full h-full p-2.5 pr-6 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500 shadow-xs'
                            : 'bg-[#F8FAFC] dark:bg-slate-800/80 text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                        }`}
                      >
                        <div
                          className={`text-[10px] font-black mb-0.5 truncate ${
                            selected ? 'text-[#FACC15]' : 'text-[#E60012] dark:text-rose-400'
                          }`}
                        >
                          {opt.badge}
                        </div>
                        <div className="text-xs font-black leading-snug line-clamp-1">
                          {opt.title}
                        </div>
                        <div
                          className={`text-[10.5px] font-medium leading-tight mt-0.5 line-clamp-2 ${
                            selected ? 'text-slate-200' : 'text-[#6B7684] dark:text-slate-400'
                          }`}
                        >
                          {opt.desc}
                        </div>
                      </button>

                      {designs.length > 1 && onDeleteDesignOption && (
                        <button
                          type="button"
                          title="이 시안을 목록에서 개별 삭제"
                          aria-label={`${opt.title} 시안 삭제`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteDesignOption(opt.id);
                          }}
                          className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-black transition cursor-pointer ${
                            selected
                              ? 'text-white/70 hover:text-white hover:bg-white/20'
                              : 'text-slate-400 hover:text-[#E60012] hover:bg-rose-50 dark:hover:bg-slate-700'
                          }`}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* 1단계 시안 목록 하단 상시 [+ AI로 새 시안 창조] 직관 카드 */}
        {onOpenAiDesignCreator && (
          <button
            type="button"
            onClick={onOpenAiDesignCreator}
            className="w-full p-2.5 rounded-xl border-2 border-dashed border-[#A855F7] dark:border-purple-500 bg-gradient-to-r from-[#FAF5FF] via-[#FFF1F2] to-[#EFF6FF] dark:from-purple-950/40 dark:to-blue-950/30 hover:border-[#E60012] text-left transition cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10.5px] font-black text-[#E60012] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>나노 바나나 AI 시안 창조 · 보관함</span>
              </div>
              <div className="text-xs font-black text-[#191F28] dark:text-white mt-0.5 truncate">
                + AI로 새 시안 창조 (내 시안 목록에 영구 추가·삭제·$0 재사용)
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#191F28] text-[#FACC15] text-[10.5px] font-black shrink-0">
              시안 창조 →
            </span>
          </button>
        )}

        {/* AI·커스텀 메인 포스터 시안 적용 중일 때: 드래그 안내 및 배경 샘플글자 마스킹 토글 */}
        {activeVar.startsWith('custom_') &&
          activeCat !== 'cutting' &&
          (() => {
            const curCt = customTemplates.find((c) => c.id === activeVar);
            if (!curCt) return null;
            return (
              <div className="p-2 rounded-xl bg-[#FAF5FF] dark:bg-purple-950/30 border border-[#D8B4FE] dark:border-purple-700/60 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10.5px] font-extrabold text-[#581C87] dark:text-purple-200">
                  ★ <b>{curCt.title}</b> 적용 중 · 우측 미리보기에서 <b>[✥ 이동]</b>으로 영역 위치 조절 가능
                </span>
                {onToggleCustomMask && (
                  <button
                    type="button"
                    onClick={() => onToggleCustomMask(curCt.id, !curCt.maskSampleText)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                      curCt.maskSampleText
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                    }`}
                  >
                    배경 샘플글자 가림 {curCt.maskSampleText ? 'ON' : 'OFF'}
                  </button>
                )}
              </div>
            );
          })()}

        {/* 손글씨 특가 선택 시 인쇄 마카 / 코팅 수기용 빈칸 1초 전환 (B, C, D, E 전원 지원) */}
        {spec.tpl === 'dock_hand' && isHandwritingDockVariant(spec.dockHandVariant) && (
          <div className="pt-1 flex items-center gap-1.5">
            {(
              [
                { id: 'marker_print', label: '🖊 유성매직 인쇄 모드' },
                { id: 'blank_sheet', label: '📋 코팅 후 수기용 빈칸' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setSpec((prev) => ({
                    ...prev,
                    dockHand: { ...prev.dockHand, handWriteMode: m.id },
                  }))
                }
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-black border cursor-pointer ${
                  spec.dockHand.handWriteMode === m.id
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </section>
      )}

      {/* 3. v130 AI 수석 디자이너 배색 스튜디오 (OKLCH 색온도·60:30:10 조화 + 시안·상품 맞춤 추천 + 슬롯 잠금) */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#191F28] dark:text-white">
            <Palette className="w-3.5 h-3.5 text-[#E60012]" />
            <span>③ AI 수석 디자이너 배색 스튜디오</span>
            <span className="px-1.5 py-0.5 rounded-md bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 text-[9.5px] font-black">
              OKLCH 60·30·10
            </span>
          </span>
          <div className="flex items-center gap-1">
            {colorHistory.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const [last, ...rest] = colorHistory;
                  setColorHistory(rest);
                  setSpec((prev) => ({ ...prev, colorConfig: last }));
                }}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 text-[10.5px] font-extrabold cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                <span>이전색</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const next = saveUserPopPalette({ ...cc, overrideEnabled: true });
                setSavedPalettes(next);
                notify('현재 색조합을 저장했습니다.');
              }}
              className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-[#FFFBEB] dark:bg-amber-500/20 border border-[#FDE68A] text-[#B45309] dark:text-amber-300 text-[10.5px] font-extrabold cursor-pointer"
            >
              <Star className="w-3 h-3" />
              <span>색저장</span>
            </button>
          </div>
        </div>

        {/* 시안 조형·상품·계절을 분석해 가장 어울리는 배색을 찾아주는 1클릭 아트디렉터 추천 버튼 */}
        <button
          type="button"
          onClick={() => void handleAutoArtDirectorRecommend()}
          className="w-full p-2.5 rounded-xl bg-gradient-to-r from-[#191F28] via-[#1E293B] to-[#0F172A] dark:from-blue-600 dark:to-indigo-600 text-white text-left transition cursor-pointer hover:opacity-95 shadow-2xs flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="text-[11.5px] font-black flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span className="truncate">현재 시안 · 상품 맞춤 AI 아트디렉터 추천</span>
            </div>
            <div className="text-[10px] font-medium text-slate-300 dark:text-blue-100 mt-0.5 truncate">
              주사위 랜덤 없이 레이아웃 구조·가전 품목·색온도에 딱 맞는 디자이너 배색을 설계합니다
            </div>
          </div>
          <span className="px-2 py-1 rounded-lg bg-[#FACC15] text-[#0F172A] text-[10.5px] font-black shrink-0">
            맞춤 추천 ↻
          </span>
        </button>

        {/* 4대 디자이너 무드 채널 (클릭 시 해당 무드 내 시안 적합도 순으로 품격 있게 전환) */}
        <div className="grid grid-cols-2 gap-1.5">
          {POP_INTERIOR_MOOD_OPTIONS.map((m) => {
            const isCurMood = cc.mood === m.id;
            const moodSample = getDesignerPalettesByMood(m.id)[0];
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => void handleClickAiFeeling(m.id)}
                className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                  isCurMood
                    ? 'bg-[#EFF6FF] dark:bg-blue-500/20 border-[#1B64DA] dark:border-blue-400'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black text-[#191F28] dark:text-white truncate">
                    {m.shortLabel}
                  </span>
                  {moodSample && (
                    <span className="inline-flex items-center h-2.5 w-8 rounded-full overflow-hidden border border-black/15 shrink-0">
                      <span style={{ background: moodSample.bgColor, width: '52%' }} className="h-full" />
                      <span style={{ background: moodSample.headerColor, width: '30%' }} className="h-full" />
                      <span style={{ background: moodSample.priceColor, width: '18%' }} className="h-full" />
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <span className="text-[10px] font-bold text-[#6B7684] dark:text-slate-400 truncate">
                    {m.badge}
                  </span>
                  <span className="text-[9.5px] font-extrabold text-[#1B64DA] dark:text-blue-300 shrink-0">
                    추천↻
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 현재 무드의 11종 디자이너 큐레이션 팔레트 1초 시각 선택 스트립 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-extrabold text-[#6B7684] dark:text-slate-400 px-0.5">
            <span>
              {POP_INTERIOR_MOOD_OPTIONS.find((m) => m.id === cc.mood)?.shortLabel || '디자이너'} 큐레이션 컬렉션 ({getDesignerPalettesByMood(cc.mood).length}종)
            </span>
            <span>클릭 즉시 적용</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {getDesignerPalettesByMood(cc.mood).map((pal) => {
              const isSelectedPal = cc.paletteId === pal.id;
              const shortTitle = pal.name.split('×')[0]?.trim() || pal.name;
              return (
                <button
                  key={pal.id}
                  type="button"
                  title={`${pal.name} — ${pal.desc}`}
                  onClick={() => {
                    pushColorUndo(cc);
                    const nextCfg = applyCuratedPaletteToConfig(pal, true, cc);
                    setSpec((prev) => ({ ...prev, colorConfig: nextCfg }));
                  }}
                  className={`shrink-0 px-2 py-1.5 rounded-xl border text-left transition cursor-pointer min-w-[96px] ${
                    isSelectedPal
                      ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-400 shadow-2xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-800/90 text-[#191F28] dark:text-slate-200 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                  }`}
                >
                  <div className="flex items-center h-2.5 w-full rounded-full overflow-hidden border border-black/15 mb-1">
                    <span style={{ background: pal.bgColor, width: '54%' }} className="h-full" />
                    <span style={{ background: pal.headerColor, width: '28%' }} className="h-full" />
                    <span style={{ background: pal.priceColor, width: '18%' }} className="h-full" />
                  </div>
                  <div className="text-[10px] font-black truncate max-w-[92px]">{shortTitle}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 현재 적용된 60:30:10 실제 면적 비율 프리뷰 & 수석 디자이너 해설 카드 */}
        <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <span className="text-[11px] font-black text-[#191F28] dark:text-white truncate">
              {cc.paletteName}
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#D1D6DB] dark:border-slate-600 text-[9.5px] font-black text-[#1B64DA] dark:text-blue-300 shrink-0">
              {cc.harmonyBadge || '60·30·10 밸런스'}
            </span>
          </div>

          {/* 60 : 30 : 10 실제 비례 컬러 바 */}
          <div className="h-5 w-full rounded-lg overflow-hidden border border-black/15 flex text-[9px] font-black">
            <div
              style={{
                width: '56%',
                background: cc.bgColor,
                color: isDarkHexColor(cc.bgColor) ? '#F8FAFC' : '#1E293B',
              }}
              className="h-full px-1.5 flex items-center justify-between"
              title={`60% 바탕 대지 (${cc.bgColor})`}
            >
              <span>바탕 60%</span>
              <span
                style={{ background: cc.cardColor || '#FFFFFF' }}
                className="w-3 h-3 rounded-xs border border-black/15"
                title={`카드 무대 (${cc.cardColor || '#FFFFFF'})`}
              />
            </div>
            <div
              style={{
                width: '26%',
                background: cc.headerColor,
                color: isDarkHexColor(cc.headerColor) ? '#FFFFFF' : '#0F172A',
              }}
              className="h-full px-1.5 flex items-center justify-center truncate"
              title={`30% 브랜드 앵커 (${cc.headerColor})`}
            >
              앵커 30%
            </div>
            <div
              style={{
                width: '18%',
                background: cc.priceColor,
                color: isDarkHexColor(cc.priceColor) ? '#FFFFFF' : '#0F172A',
              }}
              className="h-full px-1 flex items-center justify-center gap-0.5"
              title={`10% 가격 포컬 (${cc.priceColor}) & 배지 (${cc.accentColor})`}
            >
              <span>10%</span>
              <span
                style={{ background: cc.accentColor }}
                className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
              />
            </div>
          </div>

          {cc.designerNote && (
            <div className="text-[10px] font-semibold text-[#4E5968] dark:text-slate-300 leading-snug">
              💡 {cc.designerNote}
            </div>
          )}

          {lockedSlotKeys.length > 0 && (
            <div className="flex items-center justify-between pt-0.5 text-[10px] font-extrabold text-[#B45309] dark:text-amber-300">
              <span>🔒 {lockedSlotKeys.length}개 색상 슬롯 잠금 유지 중</span>
              <button
                type="button"
                onClick={() =>
                  setSpec((prev) => ({
                    ...prev,
                    colorConfig: { ...prev.colorConfig, lockedSlots: {} },
                  }))
                }
                className="underline cursor-pointer"
              >
                잠금 모두 해제
              </button>
            </div>
          )}
        </div>

        {/* 내 저장 컬러셋 목록 */}
        {savedPalettes.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {savedPalettes.map((sp) => (
              <div
                key={sp.id}
                className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[#F8FAFC] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10.5px] font-bold"
              >
                <span
                  style={{ background: sp.headerColor }}
                  className="w-2.5 h-2.5 rounded-full inline-block"
                />
                <button
                  type="button"
                  onClick={() => {
                    pushColorUndo(cc);
                    setSpec((prev) => ({
                      ...prev,
                      colorConfig: {
                        overrideEnabled: true,
                        mood: sp.mood,
                        paletteId: sp.id,
                        paletteName: sp.name,
                        bgColor: sp.bgColor,
                        cardColor: sp.cardColor || '#FFFFFF',
                        headerColor: sp.headerColor,
                        titleColor: sp.titleColor,
                        priceColor: sp.priceColor,
                        accentColor: sp.accentColor,
                        autoContrast: false,
                        harmonyBadge: sp.harmonyBadge || '내 저장 배색',
                        designerNote: sp.designerNote,
                        lockedSlots: prev.colorConfig.lockedSlots || {},
                        manualSlots: {
                          bgColor: true,
                          cardColor: true,
                          headerColor: true,
                          titleColor: true,
                          priceColor: true,
                          accentColor: true,
                        },
                      },
                    }));
                  }}
                  className="truncate max-w-[96px] cursor-pointer"
                >
                  {sp.name}
                </button>
                <button
                  type="button"
                  onClick={() => setSavedPalettes(deleteUserPopPalette(sp.id))}
                  className="text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* POP 시안별 1:1 맞춤 세밀 수동 색상 조절 & 슬롯 잠금(🔒) 아코디언 */}
        <div className="pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowManualColors((v) => !v)}
            className="w-full py-1.5 flex items-center justify-between text-xs font-extrabold text-[#191F28] dark:text-slate-200 cursor-pointer"
          >
            <span>
              🎨 AI 감성 조색 · 부위별 세밀 색상/잠금 ({manualSlotsMeta.length}곳)
            </span>
            {showManualColors ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showManualColors && (
            <div className="mt-2 space-y-2.5">
              {/* 한 줄 분위기 요청 AI 아트디렉터 조색 + 감성 퀵 태그 */}
              <div className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={aiMoodPrompt}
                    onChange={(e) => setAiMoodPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleRunCustomAiPromptColor();
                      }
                    }}
                    placeholder="감성 입력 (예: 성수 팝업 화보, 비스포크 베이지)"
                    className="flex-1 h-8 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11.5px] font-bold min-w-0"
                  />
                  <button
                    type="button"
                    disabled={aiColorBusy}
                    onClick={() => void handleRunCustomAiPromptColor()}
                    className="h-8 px-2.5 rounded-lg bg-[#1B64DA] hover:bg-[#1552B5] text-white text-[11px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {aiColorBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>AI 조색</span>
                  </button>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    '성수 팝업 에디토리얼',
                    '비스포크 캐시미어 베이지',
                    '백화점 VIP 오닉스 골드',
                    '스위스 미니멀 포스터',
                    '청량한 아이스 쿨링',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void handleRunCustomAiPromptColor(chip)}
                      className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 hover:bg-[#E5E8EB] border border-[#E5E8EB] dark:border-slate-700 text-[10px] font-bold text-[#4E5968] dark:text-slate-300 cursor-pointer"
                    >
                      #{chip}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={handleHarmonizeUnlockedAroundManual}
                className="w-full py-1.5 px-2.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#93C5FD] text-[#1E3A8A] dark:text-blue-200 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#DBEAFE]"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>잠금·수동 지정 색을 기준으로 나머지 부위 자동 조화 맞추기</span>
              </button>

              {manualSlotsMeta.map((item) => {
                const curHex =
                  (cc[item.slot] as string | undefined) ||
                  (item.slot === 'cardColor' ? '#FFFFFF' : '#111827');
                const isSlotLocked = Boolean(cc.lockedSlots?.[item.slot]);
                return (
                  <div
                    key={item.slot}
                    className={`p-2 rounded-xl border space-y-1.5 ${
                      isSlotLocked
                        ? 'bg-[#FFFBEB] dark:bg-amber-950/20 border-[#F59E0B]'
                        : 'bg-[#F8FAFC] dark:bg-slate-800/80 border-[#E5E8EB] dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-black text-[#191F28] dark:text-white truncate flex items-center gap-1">
                          <span>{item.label}</span>
                          {isSlotLocked && (
                            <span className="text-[9.5px] font-black text-[#B45309] dark:text-amber-300">
                              (고정됨)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-semibold text-[#6B7684] dark:text-slate-400 truncate">
                          {item.hint}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleSlotLock(item.slot)}
                          title={
                            isSlotLocked
                              ? '잠금 해제 (AI 배색 시 함께 변경)'
                              : '이 색상 잠그기 (AI 배색 시 이 색을 유지하고 나머지만 조화)'
                          }
                          className={`h-7 px-1.5 rounded-lg border text-[10px] font-black inline-flex items-center gap-0.5 cursor-pointer ${
                            isSlotLocked
                              ? 'bg-[#F59E0B] text-white border-[#D97706]'
                              : 'bg-white dark:bg-slate-900 text-[#6B7684] border-[#D1D6DB] dark:border-slate-600'
                          }`}
                        >
                          {isSlotLocked ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Unlock className="w-3 h-3" />
                          )}
                          <span>{isSlotLocked ? '고정' : '잠금'}</span>
                        </button>
                        <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#D1D6DB] dark:border-slate-600 cursor-pointer shrink-0">
                          <input
                            type="color"
                            value={curHex.startsWith('#') && curHex.length === 7 ? curHex : '#111827'}
                            onChange={(e) => handleManualSlotChange(item.slot, e.target.value)}
                            className="w-5 h-5 rounded border-0 p-0 cursor-pointer bg-transparent"
                          />
                          <span className="font-mono text-[10.5px] font-black">{curHex}</span>
                        </label>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {QUICK_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          title={sw}
                          onClick={() => handleManualSlotChange(item.slot, sw)}
                          style={{ background: sw }}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            curHex.toUpperCase() === sw.toUpperCase()
                              ? 'ring-2 ring-[#E60012] border-white'
                              : 'border-black/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* 큐레이션 프리셋 빠른 선택 */}
              <div className="pt-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const matched =
                      CURATED_POP_PALETTES.find((p) => p.mood === cc.mood) ||
                      CURATED_POP_PALETTES[0];
                    setSpec((prev) => ({
                      ...prev,
                      colorConfig: applyCuratedPaletteToConfig(matched, true),
                    }));
                    notify('가독성 안전 표준 배색으로 초기화했습니다.');
                  }}
                  className="text-[11px] font-extrabold text-[#1B64DA] underline cursor-pointer"
                >
                  가독성 표준 배색으로 초기화
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   STEP 2: 유형별 AI 모델 검색 · 누끼 · 스펙 · 기본가 입력 (필요한 칸만 정확히 노출!)
   ═══════════════════════════════════════════════════════════════════════════ */
export interface StorePopWizardStep2Props {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  modelQuery: string;
  setModelQuery: React.Dispatch<React.SetStateAction<string>>;
  searchHits: StudioCatalogItem[];
  applyCatalogToActiveMode: (item: StudioCatalogItem) => Promise<void> | void;
  pkgModelInput: string;
  setPkgModelInput: React.Dispatch<React.SetStateAction<string>>;
  handleAddPkgByModelAi: (rawModel?: string, presetCat?: string) => Promise<void> | void;
  handleFetchSingleOrDisplayAiCutout: (
    target: 'single' | 'display',
    overrideCode?: string
  ) => Promise<void> | void;
  handleFetchPkgItemAiCutout: (itemId: string, modelCode: string) => Promise<void> | void;
  aiCutoutBusyKey: string | null;
  selectedPkgItemId: string | null;
  adjustSelectedPkgItem: (
    action: 'bigger' | 'smaller' | 'front' | 'back' | 'flip' | 'auto'
  ) => void;
  setSelectedPkgItemId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notify: (msg: string) => void;
}

export const StorePopWizardStep2: React.FC<StorePopWizardStep2Props> = ({
  spec,
  setSpec,
  modelQuery,
  setModelQuery,
  searchHits,
  applyCatalogToActiveMode,
  pkgModelInput,
  setPkgModelInput,
  handleAddPkgByModelAi,
  handleFetchSingleOrDisplayAiCutout,
  handleFetchPkgItemAiCutout,
  aiCutoutBusyKey,
  selectedPkgItemId,
  adjustSelectedPkgItem,
  setSelectedPkgItemId,
  setIsExcelModalOpen,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  const [compareAiBusy, setCompareAiBusy] = useState<boolean>(false);
  const [singleCompareCutBusyIdx, setSingleCompareCutBusyIdx] = useState<number | null>(null);
  const [pkgItemPricesMan, setPkgItemPricesMan] = useState<Record<string, string>>({});

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  /* ── [0] 일반+구독 혼합구매 세트(한 무대 통합) & 일반vs구독 비교 전용 Step 2 ── */
  if (activeCat === 'mixed_set') {
    return (
      <StorePopMixedSetStep2Panel
        spec={spec}
        setSpec={setSpec}
        setIsExcelModalOpen={setIsExcelModalOpen}
        notify={notify}
      />
    );
  }

  if (activeCat === 'hybrid_combo') {
    return (
      <StorePopHybridStep2Panel
        spec={spec}
        setSpec={setSpec}
        setIsExcelModalOpen={setIsExcelModalOpen}
        notify={notify}
      />
    );
  }

  const handleQuickImportMainQuoteStep2 = () => {
    const snap = loadLiveQuoteBridgeSnapshot();
    if (!snap) {
      notify('메인 견적 계산기에서 먼저 품목과 금액을 입력해 두면 1초 만에 불러옵니다.');
      return;
    }
    const isSubMode = activeCat === 'sub_single' || activeCat === 'sub_set';
    const isSetMode = activeCat === 'general_set' || activeCat === 'sub_set';

    if (isSubMode) {
      const subItems = (snap.subscription?.items || snap.hybrid?.items || []).filter(
        (it: any) => (it.modelName || it.category || '').trim() !== '' || (it.monthlyFee || 0) > 0
      );
      if (subItems.length === 0) {
        notify('메인 계산기에 입력된 구독 품목이 없습니다.');
        return;
      }
      const subSrc = snap.subscription?.items?.length ? snap.subscription : snap.hybrid;
      const cardObj = AFFILIATE_CARDS.find((c) => c.id === subSrc?.selectedCardId);
      const tierObj = cardObj?.tiers.find((t) => t.id === subSrc?.selectedCardTierId);

      if (isSetMode) {
        const mapped = subItems.slice(0, 6).map((it: any, idx: number) => ({
          id: 'pk_imp_' + idx + '_' + Date.now().toString(36),
          cat: it.category || '구독 품목',
          model: (it.modelName || it.modelCode || '').toUpperCase(),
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
            subMonths: `${normalizeStrictSubPeriod(subSrc?.subscriptionPeriod, 60)}개월`,
            subHiPlusCounts: {
              hi72: subSrc?.hiPlusCounts?.hi72 || 0,
              hi90: subSrc?.hiPlusCounts?.hi90 || 0,
              hi108: subSrc?.hiPlusCounts?.hi108 || 0,
            },
            subCardMonthlyDiscount: tierObj ? tierObj.monthlyDiscount : 0,
            subCardMinSpendWon: tierObj ? tierObj.minSpendAmount : 300000,
            showCardBenefit: Boolean(tierObj && tierObj.monthlyDiscount > 0),
            showPreedBenefit:
              (subSrc?.hiPlusCounts?.hi72 || 0) +
                (subSrc?.hiPlusCounts?.hi90 || 0) +
                (subSrc?.hiPlusCounts?.hi108 || 0) >
              0,
            items: computeAutoPackageStageLayout(mapped),
          }),
        }));
        notify(`메인 계산기의 구독 품목 ${mapped.length}개와 혜택을 한 번에 불러왔습니다.`);
      } else {
        const first = subItems[0];
        const per = normalizeStrictSubPeriod(first.period, 60);
        const nextCalc = {
          ...spec.salesCalc,
          calcMode: 'sub_single' as const,
          subPeriod: per,
          subMonthlyFeeWon: String(first.monthlyFee || ''),
          subCardId: subSrc?.selectedCardId || spec.salesCalc.subCardId,
          subCardTierId: subSrc?.selectedCardTierId || spec.salesCalc.subCardTierId,
          subHiPlusCounts: {
            hi72: subSrc?.hiPlusCounts?.hi72 || 0,
            hi90: subSrc?.hiPlusCounts?.hi90 || 0,
            hi108: subSrc?.hiPlusCounts?.hi108 || 0,
          },
        };
        const res = computeSingleSubscriptionResult({
          monthlyFeeRaw: nextCalc.subMonthlyFeeWon,
          period: per,
          careLabel: nextCalc.subCareLabel,
          cardId: nextCalc.subCardId,
          cardTierId: nextCalc.subCardTierId,
          hiPlusCounts: nextCalc.subHiPlusCounts,
        });
        setSpec((prev) => ({
          ...prev,
          singleSaleKind: 'sub',
          salesCalc: nextCalc,
          single: {
            ...prev.single,
            brandCat: first.category || prev.single.brandCat,
            modelCode: (first.modelName || first.modelCode || prev.single.modelCode || '').toUpperCase(),
            basePrice: res.finalMonthlyWon < res.baseMonthlyWon ? res.baseMonthlyWon.toLocaleString('ko-KR') : '',
            finalPrice: res.baseMonthlyWon > 0 ? res.finalMonthlyWon.toLocaleString('ko-KR') : '',
            benefit: res.autoSubBenefitLine,
          },
          dockHand: {
            ...prev.dockHand,
            brandCat: first.category || prev.dockHand.brandCat,
            modelCode: (first.modelName || first.modelCode || prev.dockHand.modelCode || '').toUpperCase(),
            subMonthlyText: res.finalMonthlyDisplayStr,
            subPeriodNote: `${per}개월 가전구독 · 무상케어 포함`,
            cardBenefitNote: res.autoSubBenefitLine,
          },
        }));
        notify('메인 계산기의 구독 모델명·월구독료·혜택을 불러왔습니다.');
      }
      return;
    }

    const genSrc = snap.general?.generalItems?.length ? snap.general : snap.hybrid;
    const genItems = (genSrc?.generalItems || []).filter(
      (it: any) => (it.modelName || it.category || '').trim() !== '' || (it.unitPrice || 0) > 0
    );
    const totalBaseWon = genItems.reduce((acc: number, x: any) => acc + (Number(x.unitPrice) || 0), 0);
    if (genItems.length === 0 && totalBaseWon <= 0) {
      notify('메인 계산기에 입력된 일반 견적 품목이 없습니다.');
      return;
    }
    const baseManStr = formatManwonClean(totalBaseWon / 10000);
    const instStr = formatManwonClean((genSrc?.instantDiscount || 0) / 10000);
    const ptStr = formatManwonClean(((genSrc?.earnedPoints || 0) + (genSrc?.pointUsed || 0)) / 10000);
    const cbStr = formatManwonClean(((genSrc?.manualTierCashback || 0) + (genSrc?.extraCashback || 0)) / 10000);
    const calcRes = computeGeneralSingleOrSetResult({
      baseManRaw: baseManStr,
      instantDiscManRaw: instStr,
      extraPointManRaw: ptStr,
      manualCardCashbackManRaw: cbStr,
      customExtraDiscounts: [],
      autoTierCashback: false,
      isSetMode,
    });
    const firstGen = genItems[0];
    const mappedPkg = genItems.slice(0, 6).map((it: any, idx: number) => ({
      id: 'pk_gen_' + idx + '_' + Date.now().toString(36),
      cat: it.category || '행사 품목',
      model: (it.modelName || it.modelCode || '').toUpperCase(),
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
      salesCalc: {
        ...prev.salesCalc,
        instantDiscMan: instStr,
        extraPointMan: ptStr,
        manualCardCashbackMan: cbStr,
      },
      single: {
        ...prev.single,
        brandCat: firstGen?.category || prev.single.brandCat,
        modelCode: (firstGen?.modelName || prev.single.modelCode || '').toUpperCase(),
        basePrice: calcRes.totalDiscountMan > 0 ? calcRes.baseManStr : '',
        finalPrice: calcRes.finalManStr || baseManStr,
        saveOverride: calcRes.saveBadgeStr,
        benefit: calcRes.autoBenefitLine,
      },
      display: {
        ...prev.display,
        brandCat: firstGen?.category || prev.display.brandCat,
        modelCode: (firstGen?.modelName || prev.display.modelCode || '').toUpperCase(),
        listPrice: calcRes.totalDiscountMan > 0 ? calcRes.baseManStr : '',
        displayPrice: calcRes.finalManStr || baseManStr,
        benefit: calcRes.autoBenefitLine,
      },
      dockHand: {
        ...prev.dockHand,
        brandCat: firstGen?.category || prev.dockHand.brandCat,
        modelCode: (firstGen?.modelName || prev.dockHand.modelCode || '').toUpperCase(),
        listPrice: calcRes.totalDiscountMan > 0 ? calcRes.baseManStr : '',
        salePrice: calcRes.finalManStr || baseManStr,
        cardBenefitNote: calcRes.autoBenefitLine,
      },
      pkg: {
        ...prev.pkg,
        saleMode: 'sale',
        baseTotal: calcRes.totalDiscountMan > 0 ? calcRes.baseManStr : '',
        finalTotal: calcRes.finalManStr || baseManStr,
        saveOverride: calcRes.saveBadgeStr,
        showCardBenefit: Boolean(calcRes.autoBenefitLine),
        cardBenefitTitle: '적용 혜택 요약',
        cardBenefitDesc: calcRes.autoBenefitLine,
        items: isSetMode && mappedPkg.length > 0 ? computeAutoPackageStageLayout(mappedPkg) : prev.pkg.items,
      },
    }));
    notify(`메인 계산기의 일반 품목·금액·할인 혜택을 한 번에 불러왔습니다.`);
  };

  /* ── [A] 비교표 전용 Step 2: 순위별 모델 입력 + AI 비교항목표·스펙·누끼 원클릭 자동 채움 ── */
  if (activeCat === 'compare') {
    const cmp = spec.compare;
    const isVsMode = spec.compareVariant === 'B';
    const isMatrixD = spec.compareVariant === 'D';
    const visibleCount = isVsMode ? 2 : isMatrixD && cmp.modelCount === 4 ? 4 : 3;
    const visibleModels = cmp.models.slice(0, visibleCount);

    const handleRunCompareFullAi = async () => {
      setCompareAiBusy(true);
      try {
        const res = await fetchCompareModelsSpecsWithAi({
          compare: cmp,
          targetCount: visibleCount,
        });
        setSpec((prev) => ({
          ...prev,
          compare: res.updatedCompare,
        }));
        notify(res.message);
      } catch {
        notify('AI 비교 스펙 검색 중 오류가 발생했습니다.');
      } finally {
        setCompareAiBusy(false);
      }
    };

    const handleFetchSingleCompareCutout = async (mIdx: number) => {
      const targetM = cmp.models[mIdx];
      const q = (targetM?.modelCode || targetM?.modelName || '').trim();
      if (!q) {
        notify('모델코드 또는 모델명을 먼저 입력해 주세요.');
        return;
      }
      setSingleCompareCutBusyIdx(mIdx);
      try {
        const res = await fetchModelCutoutWithAi(q);
        setSpec((prev) => {
          const nextModels = prev.compare.models.map((m, i) => {
            if (i !== mIdx) return m;
            const prevCode = (m.modelCode || '').trim().toUpperCase();
            const nextCode = (res.modelCode || m.modelCode || '').trim().toUpperCase();
            const modelChanged = Boolean(prevCode && nextCode && prevCode !== nextCode);
            const keepBase =
              !modelChanged && isValidHigherBasePrice(m.basePriceText, m.salePriceText)
                ? m.basePriceText
                : '';
            return {
              ...m,
              brand: res.brandCat ? res.brandCat.split(' ')[0] : m.brand,
              modelName:
                stripPriceTokensFromSpecText(res.productName) || m.modelName || q,
              modelCode: res.modelCode || m.modelCode,
              customImg: res.cutoutDataUrl || m.customImg,
              summaryChips:
                stripPriceTokensFromSpecText(res.specs) || m.summaryChips,
              basePriceText: keepBase,
            };
          });
          return {
            ...prev,
            compare: { ...prev.compare, models: nextModels },
          };
        });
        notify(
          res.cutoutDataUrl
            ? `${mIdx + 1}번 모델 실사 누끼와 제품명을 불러왔습니다.`
            : `${mIdx + 1}번 모델 정보를 반영했습니다.`
        );
      } finally {
        setSingleCompareCutBusyIdx(null);
      }
    };

    const handleComparePhotoUpload = async (
      e: React.ChangeEvent<HTMLInputElement>,
      mIdx: number
    ) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const cut = await cutoutUploadedFile(f);
        setSpec((prev) => ({
          ...prev,
          compare: {
            ...prev.compare,
            models: prev.compare.models.map((m, i) =>
              i === mIdx ? { ...m, customImg: cut.dataUrl } : m
            ),
          },
        }));
        notify(`${mIdx + 1}번 모델 사진을 자동 누끼로 적용했습니다.`);
      } finally {
        e.target.value = '';
      }
    };

    return (
      <div className="space-y-3">
        {/* 빠른 품목 샘플 & 스타일 D 3/4모델 선택 */}
        <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black">품목 빠른 시작 프리셋</span>
            {isMatrixD && (
              <div className="inline-flex rounded-lg border border-[#D1D6DB] overflow-hidden">
                {([3, 4] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        compare: { ...prev.compare, modelCount: cnt },
                      }))
                    }
                    className={`px-2 py-0.5 text-[10.5px] font-black cursor-pointer ${
                      (cmp.modelCount || 3) === cnt
                        ? 'bg-[#191F28] text-white'
                        : 'bg-white text-[#4E5968]'
                    }`}
                  >
                    {cnt}모델
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {COMPARE_CATEGORY_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => {
                  setSpec((prev) => ({
                    ...prev,
                    compare: JSON.parse(JSON.stringify(pr.fields)),
                  }));
                  notify(`${pr.label} 예시를 불러왔습니다.`);
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold hover:border-[#191F28] cursor-pointer"
              >
                {pr.label}
              </button>
            ))}
          </div>
        </div>

        {/* 각 순위별 모델 & 가격 입력 카드 */}
        {visibleModels.map((m, idx) => (
          <div
            key={m.id || idx}
            className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black">
                <span className="px-2 py-0.5 rounded-md bg-[#E60012] text-white text-[10.5px]">
                  {isVsMode ? `모델 ${idx + 1}` : `${idx + 1}위`}
                </span>
                <span>{m.modelName || `비교 모델 ${idx + 1}`}</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={singleCompareCutBusyIdx === idx}
                  onClick={() => void handleFetchSingleCompareCutout(idx)}
                  className="px-2 py-1 rounded-lg bg-[#EFF6FF] text-[#1B64DA] text-[10.5px] font-black cursor-pointer inline-flex items-center gap-1"
                >
                  {singleCompareCutBusyIdx === idx ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  <span>개별 누끼</span>
                </button>
                <label className="px-2 py-1 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 text-[10.5px] font-extrabold cursor-pointer">
                  사진
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleComparePhotoUpload(e, idx)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className={labelCls}>브랜드</label>
                <input
                  type="text"
                  value={m.brand}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === idx ? { ...it, brand: e.target.value } : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: 삼성 / LG"
                  className={inputCls}
                />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>모델코드 (AI 검색 기준)</label>
                <input
                  type="text"
                  value={m.modelCode}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === idx ? { ...it, modelCode: e.target.value.toUpperCase() } : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: WD25DB8995BZ"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>표시 모델명</label>
                <input
                  type="text"
                  value={m.modelName}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === idx ? { ...it, modelName: e.target.value } : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: 비스포크 AI 콤보"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>순위/등급 배지</label>
                <input
                  type="text"
                  value={spec.compareVariant === 'C' ? m.tierTag || m.rankBadge : m.rankBadge}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === idx
                            ? spec.compareVariant === 'C'
                              ? { ...it, tierTag: e.target.value, rankBadge: e.target.value }
                              : { ...it, rankBadge: e.target.value }
                            : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: 판매 1위 / 주력 BEST"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>혜택 행사가 (비워두면 숨김)</label>
                <input
                  type="text"
                  value={m.salePriceText}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === idx ? { ...it, salePriceText: e.target.value } : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: 374만원"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>구독 월체감가 (선택 · 36/60개월)</label>
                <input
                  type="text"
                  value={m.subMonthlyText}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === idx ? { ...it, subMonthlyText: e.target.value } : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: 60개월 월 42,900원 (없으면 비움)"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10.5px] font-extrabold text-[#6B7684] dark:text-slate-400">
                  취소선 정가/기준가 (선택 · 비우면 행사가만 깔끔하게 표시)
                </label>
                {Boolean(m.basePriceText && m.basePriceText.trim()) && (
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        compare: {
                          ...prev.compare,
                          models: prev.compare.models.map((it, i) =>
                            i === idx ? { ...it, basePriceText: '' } : it
                          ),
                        },
                      }))
                    }
                    className="text-[10px] font-black text-[#E60012] underline cursor-pointer"
                  >
                    기준가 지우기 ×
                  </button>
                )}
              </div>
              <input
                type="text"
                value={m.basePriceText || ''}
                onChange={(e) =>
                  setSpec((prev) => ({
                    ...prev,
                    compare: {
                      ...prev.compare,
                      models: prev.compare.models.map((it, i) =>
                        i === idx ? { ...it, basePriceText: e.target.value } : it
                      ),
                    },
                  }))
                }
                placeholder="비워두면 미표시 (행사가보다 높을 때만 취소선 노출)"
                className={inputCls}
              />
              {Boolean(
                m.basePriceText &&
                  m.basePriceText.trim() &&
                  m.salePriceText &&
                  !isValidHigherBasePrice(m.basePriceText, m.salePriceText)
              ) && (
                <p className="mt-1 text-[10px] font-extrabold text-[#D97706]">
                  ※ 행사가보다 낮거나 같은 기준가는 POP에 노출되지 않도록 자동 차단됩니다.
                </p>
              )}
            </div>
          </div>
        ))}

        {/* 핵심 AI 원클릭 버튼: 모델 사진·이름뿐 아니라 품목 맞춤 비교항목 5줄 + 스펙 표 자동 채우기 */}
        <button
          type="button"
          disabled={compareAiBusy}
          onClick={() => void handleRunCompareFullAi()}
          className="w-full py-3 px-3.5 rounded-2xl bg-gradient-to-r from-[#1B64DA] to-[#7C3AED] hover:opacity-95 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {compareAiBusy ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4 text-[#FDE047]" />
          )}
          <span>AI로 품목 맞춤 비교항목표 + 스펙 + 실사누끼 한 번에 채우기</span>
        </button>

        {/* 비교항목 5줄 & 모델별 스펙 직접 확인/수정 + 우위(★) 토글 */}
        <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
          <div className="text-xs font-black">
            비교항목 5줄 & 스펙 세부 수정 (★ 클릭 시 우위 하이라이트)
          </div>
          {cmp.specRowLabels.map((rowLbl, rIdx) => (
            <div
              key={rIdx}
              className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5"
            >
              <input
                type="text"
                value={rowLbl}
                onChange={(e) =>
                  setSpec((prev) => {
                    const nextLabels = [...prev.compare.specRowLabels] as [
                      string,
                      string,
                      string,
                      string,
                      string,
                    ];
                    nextLabels[rIdx] = e.target.value;
                    return {
                      ...prev,
                      compare: { ...prev.compare, specRowLabels: nextLabels },
                    };
                  })
                }
                placeholder={`비교항목 ${rIdx + 1}`}
                className="w-full h-8 px-2 rounded-lg border border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-slate-900 text-[11.5px] font-black text-[#1B64DA] dark:text-blue-300"
              />
              <div className="space-y-1">
                {visibleModels.map((m, mIdx) => {
                  const isWin = m.winnerRows?.includes(rIdx);
                  return (
                    <div key={mIdx} className="flex items-center gap-1">
                      <button
                        type="button"
                        title="우위 스펙 하이라이트 토글"
                        onClick={() =>
                          setSpec((prev) => ({
                            ...prev,
                            compare: {
                              ...prev.compare,
                              models: prev.compare.models.map((it, i) => {
                                if (i !== mIdx) return it;
                                const cur = it.winnerRows || [];
                                const nextW = cur.includes(rIdx)
                                  ? cur.filter((x) => x !== rIdx)
                                  : [...cur, rIdx];
                                return { ...it, winnerRows: nextW };
                              }),
                            },
                          }))
                        }
                        className={`h-7 px-1.5 rounded-md text-[10px] font-black border shrink-0 cursor-pointer ${
                          isWin
                            ? 'bg-[#FACC15] text-[#111827] border-[#EAB308]'
                            : 'bg-white dark:bg-slate-900 text-slate-400 border-[#D1D6DB] dark:border-slate-700'
                        }`}
                      >
                        ★{mIdx + 1}위
                      </button>
                      <input
                        type="text"
                        value={m.specValues[rIdx] || ''}
                        onChange={(e) =>
                          setSpec((prev) => ({
                            ...prev,
                            compare: {
                              ...prev.compare,
                              models: prev.compare.models.map((it, i) => {
                                if (i !== mIdx) return it;
                                const nextSv = [...it.specValues] as [
                                  string,
                                  string,
                                  string,
                                  string,
                                  string,
                                ];
                                nextSv[rIdx] = e.target.value;
                                return { ...it, specValues: nextSv };
                              }),
                            },
                          }))
                        }
                        placeholder={`${mIdx + 1}위 ${rowLbl} 스펙`}
                        className="flex-1 h-7 px-2 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold min-w-0"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* 모델별 추천 대상 한 줄 */}
          <div className="pt-1 space-y-1.5">
            <div className="text-[11px] font-black text-[#4E5968] dark:text-slate-300">
              💡 모델별 &ldquo;이런 분께 추천!&rdquo; 한 줄 멘트
            </div>
            {visibleModels.map((m, mIdx) => (
              <div key={mIdx} className="flex items-center gap-1.5">
                <span className="text-[10.5px] font-black text-[#E60012] w-8 shrink-0">
                  {mIdx + 1}위
                </span>
                <input
                  type="text"
                  value={m.recommendTarget}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      compare: {
                        ...prev.compare,
                        models: prev.compare.models.map((it, i) =>
                          i === mIdx ? { ...it, recommendTarget: e.target.value } : it
                        ),
                      },
                    }))
                  }
                  placeholder="예: 킹사이즈 겨울 이불까지 한 번에 끝내고 싶은 분"
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ── [B] 일반 세트 / 구독 세트 전용 Step 2: 다품목 AI 누끼 추가 + 품목별 가격/36·60개월 구독료 입력 ── */
  if (activeCat === 'general_set' || activeCat === 'sub_set') {
    const isSubSet = activeCat === 'sub_set';
    const items = spec.pkg.items;

    const handleNewSetPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const cut = await cutoutUploadedFile(file);
        const newId = 'pk_' + Date.now().toString(36);
        setSpec((prev) => {
          const defP = normalizePackageSubPeriod(prev.pkg.subMonths, 60);
          const nextItems = [
            ...prev.pkg.items,
            {
              id: newId,
              cat: '세트 품목',
              model: '',
              customImg: cut.dataUrl,
              cx: 0.5,
              by: 0.9,
              scale: 1,
              baseW: estimateApplianceBaseWidth('', cut.aspect),
              flip: false,
              z: prev.pkg.items.length + 1,
              subPeriod: defP,
              monthlyFee: 0,
            },
          ];
          return {
            ...prev,
            pkg: syncPackageSubAutoFields({
              ...prev.pkg,
              saleMode: isSubSet ? 'sub' : 'sale',
              items: prev.pkg.freePlaced ? nextItems : computeAutoPackageStageLayout(nextItems),
            }),
          };
        });
        setSelectedPkgItemId(newId);
        notify('세트 품목 사진을 무대에 추가했습니다.');
      } finally {
        e.target.value = '';
      }
    };

    const handleUpdateGeneralItemPrice = (itemId: string, rawVal: string) => {
      const nextMap = { ...pkgItemPricesMan, [itemId]: rawVal };
      setPkgItemPricesMan(nextMap);
      let sumMan = 0;
      for (const it of items) {
        sumMan += smartParseToManwon(nextMap[it.id]);
      }
      if (sumMan > 0) {
        const sumStr = formatManwonClean(sumMan);
        setSpec((prev) => ({
          ...prev,
          pkg: {
            ...prev.pkg,
            baseTotal: sumStr,
            finalTotal: prev.pkg.finalTotal || sumStr,
          },
        }));
      }
    };

    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleQuickImportMainQuoteStep2}
          className="w-full py-2.5 px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#93C5FD] text-[#1B64DA] dark:text-blue-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>메인 견적 계산기 품목 · 금액 1클릭 불러오기</span>
        </button>

        {/* 세트 품목 AI 추가 */}
        <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">
              {isSubSet ? '구독 세트 품목 추가 (최대 6품목)' : '일반 세트 품목 추가 (최대 6품목)'}
            </span>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1B64DA] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>엑셀 검색</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={pkgModelInput}
              onChange={(e) => setPkgModelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddPkgByModelAi();
                }
              }}
              placeholder="모델코드 입력 (예: KQ75RH85, WD25DB8995)"
              className={inputCls}
            />
            <button
              type="button"
              disabled={Boolean(aiCutoutBusyKey)}
              onClick={() => void handleAddPkgByModelAi()}
              className="h-9 px-3 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {aiCutoutBusyKey ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>AI 품목추가</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-0.5">
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#1B64DA]" />
              <span>직접 사진으로 품목 추가</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleNewSetPhoto(e)}
                className="hidden"
              />
            </label>
            {items.length > 0 && (
              <span className="text-[10.5px] font-bold text-[#6B7684] dark:text-slate-400">
                미리보기 상단 바에서 크기·정렬 조절
              </span>
            )}
          </div>
        </section>

        {/* 추가된 각 품목별 스펙 & 가격(또는 36/60개월 월구독료) 입력 리스트 */}
        <section className="space-y-2">
          {items.length === 0 ? (
            <div className="p-4 rounded-2xl border border-dashed border-[#CBD5E1] text-center text-xs font-bold text-[#6B7684]">
              위 입력칸에 모델코드를 넣고 <b>[AI 품목추가]</b>를 누르면 투명 누끼와 함께 품목이 추가됩니다.
            </div>
          ) : (
            items.map((it, idx) => {
              const itemPeriod: 36 | 60 = normalizePackageSubPeriod(it.subPeriod, 60);
              const isSelected = selectedPkgItemId === it.id;
              return (
                <div
                  key={it.id}
                  onClick={() => setSelectedPkgItemId(it.id)}
                  className={`rounded-2xl border p-2.5 space-y-2 transition ${
                    isSelected
                      ? 'border-[#1B64DA] bg-[#EFF6FF]/40 dark:bg-blue-950/30'
                      : 'border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black">
                      품목 {idx + 1} · {it.cat || '가전'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleFetchPkgItemAiCutout(it.id, it.model);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#EFF6FF] text-[#1B64DA] text-[10.5px] font-black cursor-pointer"
                      >
                        AI 누끼
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSpec((prev) => ({
                            ...prev,
                            pkg: syncPackageSubAutoFields({
                              ...prev.pkg,
                              items: prev.pkg.items.filter((x) => x.id !== it.id),
                            }),
                          }));
                        }}
                        className="p-1 text-slate-400 hover:text-[#E60012] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className={labelCls}>품목명</label>
                      <input
                        type="text"
                        value={it.cat}
                        onChange={(e) =>
                          setSpec((prev) => ({
                            ...prev,
                            pkg: {
                              ...prev.pkg,
                              items: prev.pkg.items.map((x) =>
                                x.id === it.id ? { ...x, cat: e.target.value } : x
                              ),
                            },
                          }))
                        }
                        placeholder="예: 75형 TV"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>모델코드</label>
                      <input
                        type="text"
                        value={it.model}
                        onChange={(e) =>
                          setSpec((prev) => ({
                            ...prev,
                            pkg: {
                              ...prev.pkg,
                              items: prev.pkg.items.map((x) =>
                                x.id === it.id ? { ...x, model: e.target.value.toUpperCase() } : x
                              ),
                            },
                          }))
                        }
                        placeholder="예: KQ75RH85"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {isSubSet ? (
                    <div className="grid grid-cols-2 gap-1.5 items-end">
                      <div>
                        <label className={labelCls}>구독 기간 (36·60개월 고정)</label>
                        <div className="grid grid-cols-2 gap-1">
                          {([36, 60] as const).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() =>
                                setSpec((prev) => ({
                                  ...prev,
                                  pkg: syncPackageSubAutoFields({
                                    ...prev.pkg,
                                    saleMode: 'sub',
                                    items: prev.pkg.items.map((x) =>
                                      x.id === it.id ? { ...x, subPeriod: p } : x
                                    ),
                                  }),
                                }))
                              }
                              className={`h-9 rounded-xl text-xs font-black border cursor-pointer ${
                                itemPeriod === p
                                  ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28]'
                                  : 'bg-white dark:bg-slate-800 text-[#4E5968] border-[#D1D6DB]'
                              }`}
                            >
                              {p}개월
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className={labelCls}>월 기본 구독료 (원)</label>
                        <input
                          type="text"
                          value={it.monthlyFee ? it.monthlyFee.toLocaleString('ko-KR') : ''}
                          onChange={(e) => {
                            const won = Number(e.target.value.replace(/[^0-9]/g, '')) || 0;
                            setSpec((prev) => ({
                              ...prev,
                              pkg: syncPackageSubAutoFields({
                                ...prev.pkg,
                                saleMode: 'sub',
                                items: prev.pkg.items.map((x) =>
                                  x.id === it.id ? { ...x, monthlyFee: won } : x
                                ),
                              }),
                            }));
                          }}
                          placeholder="예: 54,900"
                          className={inputCls}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className={labelCls}>이 품목 단품 기준가 (만원, 입력 시 세트 합산)</label>
                      <input
                        type="text"
                        value={pkgItemPricesMan[it.id] || ''}
                        onChange={(e) => handleUpdateGeneralItemPrice(it.id, e.target.value)}
                        placeholder="예: 320 (만원)"
                        className={inputCls}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        {/* 세트 합산 기본가 확인 또는 직접 입력 */}
        <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
          {isSubSet ? (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className={labelCls}>월 기본 구독료 합계 (만원 단위 자동)</label>
                  <input
                    type="text"
                    value={spec.pkg.baseTotal}
                    onChange={(e) =>
                      setSpec((prev) => ({
                        ...prev,
                        pkg: syncPackageSubAutoFields({
                          ...prev.pkg,
                          saleMode: 'sub',
                          baseTotal: e.target.value,
                        }),
                      }))
                    }
                    placeholder="품목 월요금 입력 시 자동 합산"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>+0원 소형가전 결합 강조</label>
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        pkg: { ...prev.pkg, zeroAddonEnabled: !prev.pkg.zeroAddonEnabled },
                      }))
                    }
                    className={`w-full h-9 rounded-xl text-xs font-black border cursor-pointer ${
                      spec.pkg.zeroAddonEnabled
                        ? 'bg-[#E60012] text-white border-[#E60012]'
                        : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
                    }`}
                  >
                    {spec.pkg.zeroAddonEnabled ? '✓ +0원 결합 스포트라이트 켜짐' : '+0원 소형 결합 켜기'}
                  </button>
                </div>
              </div>
              {spec.pkg.zeroAddonEnabled && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <div>
                    <label className={labelCls}>결합 소형 모델명</label>
                    <input
                      type="text"
                      value={spec.pkg.zeroAddonModel || ''}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          pkg: { ...prev.pkg, zeroAddonModel: e.target.value },
                        }))
                      }
                      placeholder="예: 쿠쿠 6인용 IH밥솥"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>원래 월 구독료 안내</label>
                    <input
                      type="text"
                      value={spec.pkg.zeroAddonOrigFee || ''}
                      onChange={(e) =>
                        setSpec((prev) => ({
                          ...prev,
                          pkg: { ...prev.pkg, zeroAddonOrigFee: e.target.value },
                        }))
                      }
                      placeholder="예: 월 1.8만원 상당"
                      className={inputCls}
                    />
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>세트 합산 정상 기준가 (만원)</label>
                <input
                  type="text"
                  value={spec.pkg.baseTotal}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSpec((prev) => ({
                      ...prev,
                      pkg: {
                        ...prev.pkg,
                        saleMode: 'sale',
                        baseTotal: val,
                        finalTotal: prev.pkg.finalTotal || val,
                      },
                    }));
                  }}
                  placeholder="예: 890"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>세트 판매 행사가 (할인 전/직접입력)</label>
                <input
                  type="text"
                  value={spec.pkg.finalTotal}
                  onChange={(e) =>
                    setSpec((prev) => ({
                      ...prev,
                      pkg: { ...prev.pkg, saleMode: 'sale', finalTotal: e.target.value },
                    }))
                  }
                  placeholder="3단계에서 할인 자동 차감"
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  /* ── [C] 일반 단품 / 구독 단품 전용 Step 2: AI 모델 검색·누끼·스펙 + 단품가 또는 36·60개월 월구독료 ── */
  const isSubSingle = activeCat === 'sub_single';
  const isDisplayTpl = spec.tpl === 'display';
  const isDockHandTpl = spec.tpl === 'dock_hand';

  const curBrandCat = isDockHandTpl
    ? spec.dockHand.brandCat
    : isDisplayTpl
    ? spec.display.brandCat
    : spec.single.brandCat;
  const curModelCode = isDockHandTpl
    ? spec.dockHand.modelCode
    : isDisplayTpl
    ? spec.display.modelCode
    : spec.single.modelCode;
  const curSpecs = isDockHandTpl
    ? spec.dockHand.specPills
    : isDisplayTpl
    ? spec.display.specs
    : spec.single.specs;

  const handleUploadSingleCutout = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cut = await cutoutUploadedFile(file);
      setSpec((prev) => ({
        ...prev,
        single: { ...prev.single, customImg: cut.dataUrl },
        display: { ...prev.display, customImg: cut.dataUrl },
        dockHand: { ...prev.dockHand, customImg: cut.dataUrl },
      }));
      notify('제품 사진을 자동 투명 누끼로 적용했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const syncSubSingleMonthlyToPop = (
    nextMonthlyRaw: string,
    nextPeriod: 36 | 60
  ) => {
    setSpec((prev) => {
      const nextCalc = {
        ...prev.salesCalc,
        calcMode: 'sub_single' as const,
        subPeriod: nextPeriod,
        subMonthlyFeeWon: nextMonthlyRaw,
      };
      const res = computeSingleSubscriptionResult({
        monthlyFeeRaw: nextMonthlyRaw,
        period: nextPeriod,
        careLabel: nextCalc.subCareLabel,
        cardId: nextCalc.subCardId,
        cardTierId: nextCalc.subCardTierId,
        hiPlusCounts: nextCalc.subHiPlusCounts,
      });
      const baseDisp = res.baseMonthlyWon > 0 ? res.baseMonthlyWon.toLocaleString('ko-KR') : '';
      const finDisp = res.baseMonthlyWon > 0 ? res.finalMonthlyWon.toLocaleString('ko-KR') : '';
      return {
        ...prev,
        singleSaleKind: 'sub',
        salesCalc: nextCalc,
        single: {
          ...prev.single,
          basePrice: res.finalMonthlyWon < res.baseMonthlyWon ? baseDisp : '',
          finalPrice: finDisp,
          benefit: res.autoSubBenefitLine,
        },
        dockHand: {
          ...prev.dockHand,
          subMonthlyText: res.finalMonthlyDisplayStr,
          subPeriodNote: `${nextPeriod}개월 가전구독 · 무상케어 포함`,
        },
      };
    });
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleQuickImportMainQuoteStep2}
        className="w-full py-2.5 px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#93C5FD] text-[#1B64DA] dark:text-blue-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Zap className="w-3.5 h-3.5" />
        <span>메인 견적 계산기 품목 · 금액 1클릭 불러오기</span>
      </button>

      {/* AI 모델 검색 & 실사 투명 누끼 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black">AI 모델 검색 (투명 누끼 + 스펙 자동 완성)</span>
          <button
            type="button"
            onClick={() => setIsExcelModalOpen(true)}
            className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1B64DA] cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>엑셀 목록</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={modelQuery || curModelCode}
            onChange={(e) => {
              const v = e.target.value;
              setModelQuery(v);
              setSpec((prev) => ({
                ...prev,
                single: { ...prev.single, modelCode: v.toUpperCase() },
                display: { ...prev.display, modelCode: v.toUpperCase() },
                dockHand: { ...prev.dockHand, modelCode: v.toUpperCase() },
              }));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleFetchSingleOrDisplayAiCutout(
                  isDisplayTpl ? 'display' : 'single',
                  modelQuery || curModelCode
                );
              }
            }}
            placeholder="모델코드 입력 (예: WD25DB8995BZ, OLED77C5)"
            className={inputCls}
          />
          <button
            type="button"
            disabled={Boolean(aiCutoutBusyKey)}
            onClick={() =>
              void handleFetchSingleOrDisplayAiCutout(
                isDisplayTpl ? 'display' : 'single',
                modelQuery || curModelCode
              )
            }
            className="h-9 px-3 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] text-white text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {aiCutoutBusyKey ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>AI 검색</span>
          </button>
        </div>

        {searchHits.length > 0 && (
          <div className="max-h-36 overflow-y-auto rounded-xl border border-[#D1D6DB] bg-white dark:bg-slate-900 divide-y divide-[#E5E8EB]">
            {searchHits.slice(0, 6).map((hit, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void applyCatalogToActiveMode(hit)}
                className="w-full px-2.5 py-1.5 text-left text-xs font-bold hover:bg-[#EFF6FF] flex items-center justify-between cursor-pointer"
              >
                <span className="truncate">
                  {hit.b} {hit.c} · <b className="text-[#1B64DA]">{hit.m}</b>
                </span>
                {hit.f && <span className="text-[#E60012] font-black shrink-0">{hit.f}만</span>}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#1B64DA]" />
            <span>제품 사진 직접 올리기 (자동 누끼)</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleUploadSingleCutout(e)}
              className="hidden"
            />
          </label>
          {(spec.single.customImg || spec.display.customImg || spec.dockHand.customImg) && (
            <button
              type="button"
              onClick={() =>
                setSpec((prev) => ({
                  ...prev,
                  single: { ...prev.single, customImg: '' },
                  display: { ...prev.display, customImg: '' },
                  dockHand: { ...prev.dockHand, customImg: '' },
                }))
              }
              className="px-2.5 py-1.5 rounded-xl border border-[#FECDD3] text-[#E60012] text-[11px] font-extrabold cursor-pointer"
            >
              사진 지우기
            </button>
          )}
        </div>
      </section>

      {/* 품목명 · 스펙 확인/수정 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
        <div>
          <label className={labelCls}>브랜드 · 품목명</label>
          <input
            type="text"
            value={curBrandCat}
            onChange={(e) => {
              const v = e.target.value;
              setSpec((prev) => ({
                ...prev,
                single: { ...prev.single, brandCat: v },
                display: { ...prev.display, brandCat: v },
                dockHand: { ...prev.dockHand, brandCat: v },
              }));
            }}
            placeholder="예: 삼성 비스포크 AI 콤보 25/20kg"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>핵심 스펙 3가지 (쉼표로 구분 · 비워두면 숨김)</label>
          <input
            type="text"
            value={curSpecs}
            onChange={(e) => {
              const v = e.target.value;
              setSpec((prev) => ({
                ...prev,
                single: { ...prev.single, specs: v },
                display: { ...prev.display, specs: v },
                dockHand: { ...prev.dockHand, specPills: v },
              }));
            }}
            placeholder="예: 에너지 1등급, 부스터 열교환 건조, 7형 풀터치"
            className={inputCls}
          />
        </div>
      </section>

      {/* 기본 가격 또는 구독 기간(36/60개월) + 월 기본 구독료 입력 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
        {isSubSingle ? (
          <>
            <div>
              <label className={labelCls}>하이마트 구독 약정 기간 (36개월 · 60개월 2종 전용)</label>
              <div className="grid grid-cols-2 gap-1.5">
                {([36, 60] as const).map((p) => {
                  const curP = normalizeStrictSubPeriod(spec.salesCalc.subPeriod, 60);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        syncSubSingleMonthlyToPop(spec.salesCalc.subMonthlyFeeWon, p)
                      }
                      className={`h-9 rounded-xl text-xs font-black border cursor-pointer ${
                        curP === p
                          ? 'bg-[#E60012] text-white border-[#E60012]'
                          : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#191F28] dark:text-slate-200 border-[#D1D6DB]'
                      }`}
                    >
                      {p}개월 구독
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className={labelCls}>월 기본 구독료 (할인 전 원 구독료, 원 단위)</label>
              <input
                type="text"
                value={spec.salesCalc.subMonthlyFeeWon}
                onChange={(e) =>
                  syncSubSingleMonthlyToPop(
                    e.target.value,
                    normalizeStrictSubPeriod(spec.salesCalc.subPeriod, 60)
                  )
                }
                placeholder="예: 64,900 (다음 단계에서 카드·구독플러스 차감)"
                className={inputCls}
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>제품 기준가/출고가 (만원, 선택)</label>
              <input
                type="text"
                value={
                  isDockHandTpl
                    ? spec.dockHand.listPrice
                    : isDisplayTpl
                    ? spec.display.listPrice
                    : spec.single.basePrice
                }
                onChange={(e) => {
                  const v = e.target.value;
                  setSpec((prev) => ({
                    ...prev,
                    single: {
                      ...prev.single,
                      basePrice: v,
                      finalPrice: prev.single.finalPrice || v,
                    },
                    display: {
                      ...prev.display,
                      listPrice: v,
                      displayPrice: prev.display.displayPrice || v,
                    },
                    dockHand: {
                      ...prev.dockHand,
                      listPrice: v,
                      salePrice: prev.dockHand.salePrice || v,
                    },
                  }));
                }}
                placeholder="예: 419 (미입력 시 숨김)"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>판매 행사가 (만원 · 3단계 할인 전/후)</label>
              <input
                type="text"
                value={
                  isDockHandTpl
                    ? spec.dockHand.salePrice
                    : isDisplayTpl
                    ? spec.display.displayPrice
                    : spec.single.finalPrice
                }
                onChange={(e) => {
                  const v = e.target.value;
                  setSpec((prev) => ({
                    ...prev,
                    single: { ...prev.single, finalPrice: v },
                    display: { ...prev.display, displayPrice: v },
                    dockHand: { ...prev.dockHand, salePrice: v },
                  }));
                }}
                placeholder="예: 374"
                className={inputCls}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
