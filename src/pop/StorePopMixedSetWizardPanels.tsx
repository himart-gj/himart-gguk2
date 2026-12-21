import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { AFFILIATE_CARDS } from '../types/proposal';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import { parseHybridMonthlyInputToWon } from './storePopHybridConfig';
import {
  computeAutoMixedSetStageLayout,
  createDefaultMixedSetItem,
  formatWonToManwonClean,
  mapLiveQuoteSnapshotToMixedSetPop,
  MIXED_SET_QUICK_PRESETS,
  MixedSetPopFields,
  MixedSetQuickStarterPreset,
  MixedSetStageItem,
  recalculateMixedSetTotals,
} from './storePopMixedSetConfig';
import {
  adjustGeneralHiPreedCount,
  CustomExtraDiscountRow,
  formatManwonClean,
  loadLiveQuoteBridgeSnapshot,
  normalizeStrictSubPeriod,
  resetGeneralSalesCalcDiscounts,
  smartParseToManwon,
} from './storePopSalesCalcEngine';
import {
  adjustPackageHiPlusCount,
  cutoutUploadedFile,
  STORE_POP_HI_PLUS_PLANS,
  StorePopSpec,
  stripPriceTokensFromSpecText,
} from './storePopStudioConfig';

export interface StorePopMixedSetStep2PanelProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notify: (msg: string) => void;
}

export const StorePopMixedSetStep2Panel: React.FC<StorePopMixedSetStep2PanelProps> = ({
  spec,
  setSpec,
  setIsExcelModalOpen,
  notify,
}) => {
  const ms = spec.mixedSet;
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [quickModelQuery, setQuickModelQuery] = useState<string>('');
  const hasAnyManualOverride = Boolean(
    (ms.generalSaleOverrideMan || '').trim() ||
      (ms.generalManualFinalMan || '').trim() ||
      ms.subManualFinalLocked ||
      (ms.subManualFinalMonthlyWon || 0) > 0 ||
      (ms.combinedManualFinalMan || '').trim()
  );
  const [showOverrideDrawer, setShowOverrideDrawer] = useState<boolean>(hasAnyManualOverride);

  const liveSnap = loadLiveQuoteBridgeSnapshot();
  const hasLiveBridge = Boolean(
    liveSnap &&
      ((liveSnap.hybrid?.generalItems?.length || 0) + (liveSnap.hybrid?.items?.length || 0) > 0 ||
        (liveSnap.general?.generalItems?.length || 0) > 0 ||
        (liveSnap.subscription?.items?.length || 0) > 0)
  );

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';

  const syncWithRecalc = (
    prev: StorePopSpec,
    nextItems: MixedSetStageItem[],
    autoRelayout = false,
    extraPatch?: Partial<MixedSetPopFields>,
    cleanSalesCalc = false
  ): StorePopSpec => {
    const laidOut =
      autoRelayout && !(extraPatch?.freePlaced ?? prev.mixedSet.freePlaced)
        ? computeAutoMixedSetStageLayout(nextItems)
        : nextItems;
    const effSc = cleanSalesCalc
      ? resetGeneralSalesCalcDiscounts(prev.salesCalc, 'mixed_set')
      : prev.salesCalc;
    return {
      ...prev,
      salesCalc: effSc,
      mixedSet: recalculateMixedSetTotals({
        mixedSet: {
          ...prev.mixedSet,
          ...extraPatch,
          items: laidOut,
        },
        instantDiscMan: effSc.instantDiscMan,
        multiSetDiscMan: effSc.multiSetDiscMan,
        extraPointMan: effSc.extraPointMan,
        autoTierCashback: effSc.autoTierCashback,
        manualCardCashbackMan: effSc.manualCardCashbackMan,
        customExtraDiscounts: effSc.customExtraDiscounts,
        generalCardType: effSc.generalCardType,
        hiPreedCounts: effSc.hiPreedCounts,
        includeAllCare50k: effSc.includeAllCare50k,
      }),
    };
  };

  const patchMixedSetFields = (patch: Partial<MixedSetPopFields>) => {
    setSpec((prev) => syncWithRecalc(prev, prev.mixedSet.items, false, patch));
  };

  const handleResetStep3GeneralDiscounts = () => {
    setSpec((prev) => syncWithRecalc(prev, prev.mixedSet.items, false, undefined, true));
    notify('3단계에 남아 있던 일반 추가 할인을 0원으로 초기화했습니다.');
  };

  const handleImportFromMainQuote = () => {
    const snap = loadLiveQuoteBridgeSnapshot();
    if (!snap) {
      notify('메인 계산기에 입력된 견적이 없습니다. 아래에서 바로 추가하거나 스타터 구성을 눌러보세요.');
      return;
    }
    const res = mapLiveQuoteSnapshotToMixedSetPop({
      hybridPlan: snap.hybrid,
      generalPlan: snap.general,
      subPlan: snap.subscription,
      activeQuoteMode: snap.activeMode,
      prevMixedSet: spec.mixedSet,
    });
    if (res.importedGenCount === 0 && res.importedSubCount === 0) {
      notify('메인 계산기에 입력된 일반·구독 품목이 없습니다.');
      return;
    }
    setSpec((prev) => ({
      ...prev,
      salesCalc: {
        ...prev.salesCalc,
        ...res.syncedSalesCalcPatch,
      },
      mixedSet: res.nextMixedSet,
    }));
    notify(
      `메인 계산기에서 일반 ${res.importedGenCount}품목 + 구독 ${res.importedSubCount}품목 혼합 세트를 오차 없이 불러왔습니다!`
    );
  };

  const handleApplyQuickPreset = (preset: MixedSetQuickStarterPreset) => {
    const built = preset.build();
    setSpec((prev) =>
      syncWithRecalc(
        prev,
        built.items,
        true,
        {
          ...built,
          freePlaced: false,
        },
        true
      )
    );
    notify(`[${preset.label}] 예시 구성을 적용했습니다. 모델명·기준가·행사가를 자유롭게 수정하세요.`);
  };

  const updateItemById = (itemId: string, patch: Partial<MixedSetStageItem>, relayout = false) => {
    setSpec((prev) => {
      const nextItems = prev.mixedSet.items.map((it) =>
        it.id === itemId ? { ...it, ...patch } : it
      );
      return syncWithRecalc(prev, nextItems, relayout);
    });
  };

  const handleFetchItemAiCutout = async (item: MixedSetStageItem, overrideQuery?: string) => {
    const q = (overrideQuery || item.model || item.cat || '').trim();
    if (!q) {
      notify('모델명 또는 품목명을 먼저 입력해 주세요.');
      return;
    }
    setBusyItemId(item.id);
    try {
      const res = await fetchModelCutoutWithAi(q);
      updateItemById(
        item.id,
        {
          cat: stripPriceTokensFromSpecText(res.productName || res.brandCat) || item.cat || q,
          model: res.modelCode || item.model,
          brand: res.brandCat ? res.brandCat.split(' ')[0] : item.brand,
          specs: stripPriceTokensFromSpecText(res.specs) || item.specs,
          customImg: res.cutoutDataUrl || item.customImg,
        },
        true
      );
      notify(
        res.cutoutDataUrl
          ? `[${res.modelCode || q}] 실사 투명 누끼를 혼합 세트 무대에 올렸습니다!`
          : `[${q}] 품목 정보를 반영했습니다.`
      );
    } catch {
      notify('AI 제품 누끼 검색 중 오류가 발생했습니다.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleAddMixedItem = async (
    purchaseType: 'general' | 'sub',
    isZeroAddon = false
  ) => {
    if (ms.items.length >= 6) {
      notify('혼합 세트는 한 장에 최대 6품목까지 가장 보기 좋게 배치됩니다.');
      return;
    }
    const cleanQ = quickModelQuery.trim();
    const newItem = createDefaultMixedSetItem({
      purchaseType,
      cat: cleanQ
        ? ''
        : isZeroAddon
        ? '0원 결합 소형가전'
        : purchaseType === 'general'
        ? '일반구매 품목'
        : '무상케어 구독 품목',
      model: cleanQ,
      isZeroAddon: purchaseType === 'sub' ? isZeroAddon : false,
    });
    setSpec((prev) =>
      syncWithRecalc(
        prev,
        [...prev.mixedSet.items, newItem],
        true,
        { freePlaced: false }
      )
    );
    setQuickModelQuery('');
    if (cleanQ) {
      await handleFetchItemAiCutout(newItem, cleanQ);
    }
  };

  const handleRemoveItem = (itemId: string) => {
    setSpec((prev) => {
      const nextItems = prev.mixedSet.items.filter((it) => it.id !== itemId);
      return syncWithRecalc(prev, nextItems, true, { freePlaced: false });
    });
  };

  const handleSwitchItemMode = (
    item: MixedSetStageItem,
    mode: 'general' | 'sub36' | 'sub60' | 'zero'
  ) => {
    if (mode === 'general') {
      updateItemById(item.id, {
        purchaseType: 'general',
        isZeroAddon: false,
      });
    } else if (mode === 'sub36') {
      updateItemById(item.id, {
        purchaseType: 'sub',
        subPeriod: 36,
        isZeroAddon: false,
      });
    } else if (mode === 'sub60') {
      updateItemById(item.id, {
        purchaseType: 'sub',
        subPeriod: 60,
        isZeroAddon: false,
      });
    } else {
      updateItemById(item.id, {
        purchaseType: 'sub',
        subPeriod: normalizeStrictSubPeriod(item.subPeriod, 60),
        isZeroAddon: true,
        zeroOrigNote:
          item.zeroOrigNote ||
          (item.monthlyFee > 0
            ? `월 ${item.monthlyFee.toLocaleString('ko-KR')}원 상당`
            : '월 구독료 0원 결합'),
      });
    }
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    itemId: string
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyItemId(itemId);
    try {
      const cut = await cutoutUploadedFile(file);
      updateItemById(itemId, { customImg: cut.dataUrl });
      notify('제품 사진을 투명 누끼로 혼합 세트 무대에 반영했습니다.');
    } catch {
      notify('이미지 처리 중 오류가 발생했습니다.');
    } finally {
      setBusyItemId(null);
    }
  };

  const genCount = ms.items.filter((i) => i.purchaseType === 'general').length;
  const subCount = ms.items.filter((i) => i.purchaseType === 'sub').length;
  const selectedSubCard =
    AFFILIATE_CARDS.find((c) => c.id === ms.subCardId) || AFFILIATE_CARDS[0];

  return (
    <div className="space-y-3.5">
      {/* 1. 메인 계산기 [혼합] 견적 1클릭 동기화 + 단가표 검색 */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#312E81] text-white space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-block px-2 py-0.5 rounded-full bg-[#38BDF8]/20 text-[#7DD3FC] text-[10px] font-black mb-0.5">
              일반 행사 최종가 + 구독 월 금액/체감가 = 최종 통합 구매가
            </span>
            <p className="text-xs font-black">
              일반구매와 구독결합을 한 무대에 묶고 최종 실구매 총액까지 한눈에 제안합니다
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsExcelModalOpen(true)}
            className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-extrabold text-white flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
            단가표
          </button>
        </div>

        <button
          type="button"
          onClick={handleImportFromMainQuote}
          className={`w-full h-10 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
            hasLiveBridge
              ? 'bg-[#38BDF8] hover:bg-[#0284C7] text-[#0F172A] hover:text-white shadow-sm'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          <Zap className="w-4 h-4" />
          {hasLiveBridge
            ? '메인 계산기 [혼합/일반+구독] 견적 품목·혜택 1초 불러오기'
            : '메인 계산기 견적 불러오기 (계산기 입력 시 즉시 연동)'}
        </button>
      </div>

      {/* 2. 매장 최다 판매 혼합 세트 1초 스타터 프리셋 */}
      <div className="p-3 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black text-[#191F28] dark:text-white">
            ⚡ 자주 쓰는 혼합구매 세트 1클릭 예시 구성
          </span>
          <span className="text-[10px] font-bold text-[#6B7684]">
            클릭 후 모델·가격 자유 변경
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {MIXED_SET_QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyQuickPreset(preset)}
              className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E8EB] dark:border-slate-700 hover:border-[#1428A0] text-left transition cursor-pointer"
            >
              <div className="text-[11.5px] font-black text-[#191F28] dark:text-white">
                {preset.label}
              </div>
              <div className="text-[10px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5">
                {preset.desc}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3. 신규 품목 AI 추가 바 */}
      <div className="p-3.5 rounded-2xl border-2 border-[#191F28]/15 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#191F28] dark:text-white">
            ➕ 세트 구성 품목 추가 ({ms.items.length}/6품목 · 일반 {genCount} + 구독 {subCount})
          </span>
          {ms.items.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setSpec((prev) =>
                  syncWithRecalc(
                    prev,
                    computeAutoMixedSetStageLayout(prev.mixedSet.items),
                    false,
                    { freePlaced: false }
                  )
                )
              }
              className="text-[10.5px] font-extrabold text-[#1428A0] dark:text-sky-400 hover:underline cursor-pointer"
            >
              무대 자동 정렬
            </button>
          )}
        </div>

        <input
          type="text"
          value={quickModelQuery}
          onChange={(e) => setQuickModelQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleAddMixedItem('general', false);
            }
          }}
          placeholder="모델명 또는 품목명 입력 (예: KQ75QD70, 워시타워, 얼음정수기)"
          className={inputCls}
        />

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => void handleAddMixedItem('general', false)}
            className="h-9 px-2 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            일반구매 추가
          </button>
          <button
            type="button"
            onClick={() => void handleAddMixedItem('sub', false)}
            className="h-9 px-2 rounded-xl bg-[#1428A0] hover:bg-[#0F1E7A] text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            구독품목 추가
          </button>
          <button
            type="button"
            onClick={() => void handleAddMixedItem('sub', true)}
            className="h-9 px-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            +0원 결합 추가
          </button>
        </div>
      </div>

      {/* 4. 등록된 혼합 세트 품목 카드 리스트 */}
      {ms.items.length === 0 ? (
        <div className="p-5 rounded-2xl border border-dashed border-[#CBD5E1] dark:border-slate-700 text-center text-xs font-bold text-[#6B7684]">
          위 입력창에서 일반구매 품목과 구독 품목을 추가하거나 예시 구성을 선택해 주세요.
        </div>
      ) : (
        <div className="space-y-2.5">
          {ms.items.map((item, idx) => {
            const isGen = item.purchaseType === 'general';
            const isZero = !isGen && Boolean(item.isZeroAddon);
            const activeModeKey: 'general' | 'sub36' | 'sub60' | 'zero' = isGen
              ? 'general'
              : isZero
              ? 'zero'
              : item.subPeriod === 36
              ? 'sub36'
              : 'sub60';

            const bMan = smartParseToManwon(item.basePriceMan);
            const fMan = smartParseToManwon(item.finalPriceMan);
            const itemDiscMan =
              isGen && bMan > 0 && fMan > 0 && bMan > fMan
                ? Math.round((bMan - fMan) * 10) / 10
                : 0;

            return (
              <div
                key={item.id}
                className={`p-3 rounded-2xl border-2 space-y-2.5 transition ${
                  isGen
                    ? 'border-[#FECACA] dark:border-rose-800/70 bg-[#FFF5F5]/60 dark:bg-rose-950/15'
                    : isZero
                    ? 'border-[#FDE68A] dark:border-amber-700/70 bg-[#FFFBEB]/80 dark:bg-amber-950/15'
                    : 'border-[#BFDBFE] dark:border-blue-800/70 bg-[#EFF6FF]/60 dark:bg-blue-950/15'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <span className="text-[11px] font-black text-[#191F28] dark:text-white">
                    품목 {idx + 1}
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {(
                      [
                        { key: 'general', label: '일반구매', activeCls: 'bg-[#E60012] text-white' },
                        { key: 'sub60', label: '60M 구독', activeCls: 'bg-[#1428A0] text-white' },
                        { key: 'sub36', label: '36M 구독', activeCls: 'bg-[#1E40AF] text-white' },
                        { key: 'zero', label: '+0원 결합', activeCls: 'bg-[#B45309] text-white' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleSwitchItemMode(item, opt.key)}
                        className={`h-6 px-2 rounded-lg text-[10px] font-black transition cursor-pointer ${
                          activeModeKey === opt.key
                            ? opt.activeCls
                            : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border border-[#D1D6DB] dark:border-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1 text-[#8B95A1] hover:text-rose-600 cursor-pointer"
                      title="품목 삭제"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="w-12 h-12 rounded-xl border border-dashed border-[#CBD5E1] bg-white dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer relative">
                    {item.customImg ? (
                      <img
                        src={item.customImg}
                        alt=""
                        className="w-full h-full object-contain p-0.5"
                      />
                    ) : (
                      <Upload className="w-4 h-4 text-[#8B95A1]" />
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload(e, item.id)}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 flex-1 min-w-0">
                    <input
                      type="text"
                      value={item.cat}
                      onChange={(e) => updateItemById(item.id, { cat: e.target.value })}
                      placeholder="품목명 (예: 75형 TV)"
                      className={inputCls}
                    />
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={item.model}
                        onChange={(e) =>
                          updateItemById(item.id, { model: e.target.value.toUpperCase() })
                        }
                        placeholder="모델명"
                        className={inputCls}
                      />
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => void handleFetchItemAiCutout(item)}
                        className={`h-9 px-2 rounded-xl text-white text-[10px] font-black shrink-0 cursor-pointer ${
                          isGen
                            ? 'bg-[#E60012] hover:bg-[#C8000F]'
                            : 'bg-[#1428A0] hover:bg-[#0F1E7A]'
                        }`}
                        title="AI 실사 누끼 검색"
                      >
                        {busyItemId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          '누끼'
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {isGen ? (
                  <div className="space-y-1">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <span className="text-[10px] font-bold text-[#6B7684]">
                          ① 기준 정상가(만원, 선택)
                        </span>
                        <input
                          type="text"
                          value={item.basePriceMan}
                          onChange={(e) =>
                            updateItemById(item.id, { basePriceMan: e.target.value })
                          }
                          placeholder="예: 300"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-extrabold text-[#E60012]">
                          ② 전사 등록 행사가(만원)
                        </span>
                        <input
                          type="text"
                          value={item.finalPriceMan}
                          onChange={(e) =>
                            updateItemById(item.id, { finalPriceMan: e.target.value })
                          }
                          placeholder={bMan > 0 ? `미입력 시 ${formatManwonClean(bMan)}만 적용` : '예: 250'}
                          className={inputCls}
                        />
                      </div>
                    </div>
                    {itemDiscMan > 0 && (
                      <div className="text-[10.5px] font-extrabold text-[#E60012]">
                        ↳ 기준가 {formatManwonClean(bMan)}만 → 전사 행사가 {formatManwonClean(fMan)}만 (-{formatManwonClean(itemDiscMan)}만원 할인)
                      </div>
                    )}
                  </div>
                ) : isZero ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <span className="text-[10px] font-extrabold text-[#B45309]">
                        +0원 결합 혜택 안내문구
                      </span>
                      <input
                        type="text"
                        value={item.zeroOrigNote || ''}
                        onChange={(e) =>
                          updateItemById(item.id, { zeroOrigNote: e.target.value })
                        }
                        placeholder="예: 월 15,900원 상당 → 0원"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[#6B7684]">
                        원래 월 구독료(원, 취소선 합산용)
                      </span>
                      <input
                        type="text"
                        value={item.monthlyFee > 0 ? item.monthlyFee.toLocaleString('ko-KR') : ''}
                        onChange={(e) =>
                          updateItemById(item.id, {
                            monthlyFee: parseHybridMonthlyInputToWon(e.target.value),
                          })
                        }
                        placeholder="예: 15,900"
                        className={inputCls}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <span className="text-[10px] font-extrabold text-[#1428A0]">
                          월 기본 구독료(원 또는 만원)
                        </span>
                        <input
                          type="text"
                          value={item.monthlyFee > 0 ? item.monthlyFee.toLocaleString('ko-KR') : ''}
                          onChange={(e) =>
                            updateItemById(item.id, {
                              monthlyFee: parseHybridMonthlyInputToWon(e.target.value),
                            })
                          }
                          placeholder="예: 64,900 또는 6.49"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-[#6B7684]">
                          케어/스펙 한 줄 메모(선택)
                        </span>
                        <input
                          type="text"
                          value={item.specs}
                          onChange={(e) => updateItemById(item.id, { specs: e.target.value })}
                          placeholder="예: 60개월 방문케어 포함"
                          className={inputCls}
                        />
                      </div>
                    </div>
                    {item.monthlyFee > 0 && (
                      <div className="text-[10.5px] font-extrabold text-[#1428A0] dark:text-sky-300">
                        ↳ {item.subPeriod}개월 약정 원금 총 {formatWonToManwonClean(item.monthlyFee * item.subPeriod)}만원
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 5. 구독 품목이 있을 때 2단계에서 바로 고르는 제휴카드 월 체감가 빠른 적용 */}
      {subCount > 0 && (
        <div className="p-3 rounded-2xl border border-[#BFDBFE] dark:border-blue-800/70 bg-[#EFF6FF]/60 dark:bg-blue-950/20 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-[#1428A0] dark:text-sky-300">
              💳 구독 월 체감가 제휴카드 빠른 선택 (월 구독료 → 월 체감가 즉시 반영)
            </span>
            {ms.subCardMonthlyDiscountWon > 0 && (
              <span className="text-[10.5px] font-black text-[#E60012]">
                월 -{ms.subCardMonthlyDiscountWon.toLocaleString('ko-KR')}원 적용 중
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={ms.subCardId}
              onChange={(e) => {
                const nextCard = AFFILIATE_CARDS.find((c) => c.id === e.target.value);
                const firstTier = nextCard?.tiers?.[0]?.id || 'none';
                patchMixedSetFields({
                  subCardId: e.target.value,
                  subCardTierId: e.target.value === 'none' ? 'none' : firstTier,
                });
              }}
              className={inputCls}
            >
              <option value="none">제휴카드 미적용</option>
              {AFFILIATE_CARDS.filter((c) => c.id !== 'none').map((card) => (
                <option key={card.id} value={card.id}>
                  {card.shortName || card.name}
                </option>
              ))}
            </select>
            <select
              value={ms.subCardTierId}
              onChange={(e) => patchMixedSetFields({ subCardTierId: e.target.value })}
              disabled={ms.subCardId === 'none'}
              className={inputCls}
            >
              <option value="none">실적 미적용 (월 -0원)</option>
              {(selectedSubCard?.tiers || []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.minSpendLabel} (월 -{(t.monthlyDiscount / 10000).toFixed(1).replace(/\.0$/, '')}만)
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* 6. 실시간 3단 합산 검산표 (POP에 찍히는 숫자와 100% 동일 · 불일치 원천 차단) */}
      <div className="p-3.5 rounded-2xl bg-[#0F172A] text-white space-y-2 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black text-sky-300">
            📊 실시간 3단 가격 합산 검산표 (POP 1:1 자동 반영)
          </span>
          <label className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-amber-300 cursor-pointer">
            <input
              type="checkbox"
              checked={ms.showGrandTotalBar !== false}
              onChange={(e) => patchMixedSetFields({ showGrandTotalBar: e.target.checked })}
              className="rounded accent-amber-400"
            />
            POP 최종 통합총액 표시
          </label>
        </div>

        {/* ① 일반구매 검산 줄 */}
        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1 text-xs">
          <div className="flex items-center justify-between text-[11px] text-slate-300 font-bold">
            <span>① 기준 총 합산가 / 전사 행사가 합계</span>
            <span>
              기준 {ms.generalRawBaseSumMan ? `${ms.generalRawBaseSumMan}만` : '-'} → 행사가{' '}
              <b className="text-white">
                {ms.generalSaleSumMan ? `${ms.generalSaleSumMan}만원` : '-'}
              </b>
              {ms.generalSaleOverrideMan ? ' (세트직접입력)' : ''}
            </span>
          </div>
          {ms.generalExtraDiscMan && (
            <div className="flex items-center justify-between text-[11px] text-amber-300 font-extrabold">
              <span>↳ 3단계 추가할인·캐시백 차감</span>
              <div className="flex items-center gap-1.5">
                <span>-{ms.generalExtraDiscMan}만원</span>
                <button
                  type="button"
                  onClick={handleResetStep3GeneralDiscounts}
                  className="px-1.5 py-0.5 rounded bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 text-[10px] font-black cursor-pointer"
                >
                  초기화
                </button>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between font-black pt-0.5 border-t border-white/10">
            <span className="text-rose-300">일반구매 행사 최종가</span>
            <span className="text-sm text-white">
              {ms.generalBaseTotalMan ? (
                <s className="text-slate-400 text-xs mr-1.5">{ms.generalBaseTotalMan}만</s>
              ) : null}
              {ms.generalFinalTotalMan ? `${ms.generalFinalTotalMan}만원` : '-'}
            </span>
          </div>
        </div>

        {/* ② 구독구매 검산 줄 */}
        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1 text-xs">
          <div className="flex items-center justify-between font-black">
            <span className="text-sky-300">② 구독 월 금액 → 월 체감가</span>
            <span className="text-sm text-white">
              {ms.subOrigMonthlyWithZeroWon > ms.subFinalMonthlyWon && ms.subOrigMonthlyWithZeroWon > 0 ? (
                <s className="text-slate-400 text-xs mr-1.5">
                  월 {ms.subOrigMonthlyWithZeroWon.toLocaleString('ko-KR')}원
                </s>
              ) : null}
              {ms.subBaseMonthlyWon > 0 || ms.subFinalMonthlyWon > 0 || ms.items.some((x) => x.isZeroAddon)
                ? `월 ${ms.subFinalMonthlyWon.toLocaleString('ko-KR')}원`
                : '-'}
            </span>
          </div>
          {(ms.subFinalTermTotalWon > 0 || ms.subBaseTermTotalWon > 0) && (
            <div className="flex items-center justify-between text-[11px] text-slate-300 font-bold">
              <span>↳ {ms.subPeriodLabel} 약정 체감 총액</span>
              <span className="text-sky-200 font-extrabold">
                {ms.subBaseTermTotalWon > ms.subFinalTermTotalWon ? (
                  <s className="text-slate-400 mr-1">
                    {formatWonToManwonClean(ms.subBaseTermTotalWon)}만
                  </s>
                ) : null}
                {ms.subFinalTermTotalWon > 0
                  ? `${formatWonToManwonClean(ms.subFinalTermTotalWon)}만원`
                  : '0원'}
              </span>
            </div>
          )}
        </div>

        {/* ③ 최종 통합 실구매 총액 */}
        <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-rose-500/20 border border-amber-400/40 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black text-amber-300">
              = ③ 최종 통합 실구매 총액 (일반 최종 + 구독 총 체감)
            </div>
            {ms.combinedFormulaText && (
              <div className="text-[10.5px] font-bold text-slate-200 mt-0.5">
                {ms.combinedFormulaText}
              </div>
            )}
          </div>
          <div className="text-right shrink-0">
            <div className="text-base font-black text-[#FFE600]">
              {ms.combinedFinalTotalWon > 0
                ? `총 ${formatWonToManwonClean(ms.combinedFinalTotalWon)}만원`
                : '-'}
            </div>
            {ms.combinedTotalSaveWon > 0 && (
              <div className="text-[10px] font-extrabold text-rose-300">
                총 -{formatWonToManwonClean(ms.combinedTotalSaveWon)}만원 혜택
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 7. 전사 세트 합산 행사가 / 최종 금액 직접 덮어쓰기 (선택형 접이식) */}
      <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] dark:border-slate-700 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowOverrideDrawer((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-[11px] font-extrabold text-[#333D4B] dark:text-slate-200">
            전사 세트 행사가 · 최종 금액 직접 지정 {hasAnyManualOverride ? '(직접 지정 적용 중)' : '(선택)'}
          </span>
          {showOverrideDrawer ? (
            <ChevronUp className="w-4 h-4 text-[#6B7684]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6B7684]" />
          )}
        </button>

        {showOverrideDrawer && (
          <div className="px-3.5 pb-3.5 pt-1 border-t border-[#E5E8EB] dark:border-slate-700 space-y-2.5">
            <p className="text-[10.5px] font-semibold text-[#6B7684] dark:text-slate-400 leading-snug">
              품목별 기준가는 그대로 합산(예: 300+400=700만)하면서 전사에 별도 등록된 <b>세트 묶음 행사가</b>가 있을 때 아래 칸에 입력하면 3단계 할인도 그 금액에서 정확히 차감됩니다.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] font-extrabold text-[#E60012]">
                  전사 세트 합산 행사가(만원)
                </span>
                <input
                  type="text"
                  value={ms.generalSaleOverrideMan || ''}
                  onChange={(e) =>
                    patchMixedSetFields({ generalSaleOverrideMan: e.target.value })
                  }
                  placeholder="비우면 품목 행사가 자동합산"
                  className={inputCls}
                />
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-[#991B1B] dark:text-rose-300">
                  일반 최종 혜택가 직접 고정(만원)
                </span>
                <input
                  type="text"
                  value={ms.generalManualFinalMan || ''}
                  onChange={(e) =>
                    patchMixedSetFields({ generalManualFinalMan: e.target.value })
                  }
                  placeholder="비우면 자동 계산"
                  className={inputCls}
                />
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-[#1428A0] dark:text-sky-300">
                  구독 월 체감가 직접 고정(원)
                </span>
                <input
                  type="text"
                  value={
                    ms.subManualFinalLocked || (ms.subManualFinalMonthlyWon || 0) > 0
                      ? (ms.subManualFinalMonthlyWon || 0).toLocaleString('ko-KR')
                      : ''
                  }
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) {
                      patchMixedSetFields({
                        subManualFinalMonthlyWon: 0,
                        subManualFinalLocked: false,
                      });
                    } else {
                      patchMixedSetFields({
                        subManualFinalMonthlyWon: parseHybridMonthlyInputToWon(raw),
                        subManualFinalLocked: true,
                      });
                    }
                  }}
                  placeholder="비우면 카드·구독플러스 자동계산"
                  className={inputCls}
                />
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-[#B45309] dark:text-amber-300">
                  통합 최종 실구매가 고정(만원)
                </span>
                <input
                  type="text"
                  value={ms.combinedManualFinalMan || ''}
                  onChange={(e) =>
                    patchMixedSetFields({ combinedManualFinalMan: e.target.value })
                  }
                  placeholder="비우면 일반+구독 자동합산"
                  className={inputCls}
                />
              </div>
            </div>

            {hasAnyManualOverride && (
              <button
                type="button"
                onClick={() => {
                  patchMixedSetFields({
                    generalSaleOverrideMan: '',
                    generalManualFinalMan: '',
                    subManualFinalMonthlyWon: 0,
                    subManualFinalLocked: false,
                    combinedManualFinalMan: '',
                  });
                  notify('수동 덮어쓰기를 모두 해제하고 품목별 정밀 자동 합산으로 복원했습니다.');
                }}
                className="w-full h-8 rounded-xl bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-black text-[#191F28] dark:text-white flex items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                수동 덮어쓰기 모두 해제 (품목 기준 자동 합산으로 복원)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   STEP 3: 혼합구매 세트 (일반구매 세트 추가할인 + 가전구독 제휴카드·Hi구독플러스 + 통합 최종 실구매가)
   ═══════════════════════════════════════════════════════════════════════════ */
export interface StorePopMixedSetStep3PanelProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  notify: (msg: string) => void;
}

export const StorePopMixedSetStep3Panel: React.FC<StorePopMixedSetStep3PanelProps> = ({
  spec,
  setSpec,
  notify,
}) => {
  const ms = spec.mixedSet;
  const sc = spec.salesCalc;

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  const applyMixedCalcPatch = (
    scPatch: Partial<typeof sc>,
    msPatch?: Partial<typeof ms>
  ) => {
    setSpec((prev) => {
      const nextSc = { ...prev.salesCalc, ...scPatch };
      const nextMsRaw = { ...prev.mixedSet, ...msPatch };
      const recalculated = recalculateMixedSetTotals({
        mixedSet: nextMsRaw,
        instantDiscMan: nextSc.instantDiscMan,
        multiSetDiscMan: nextSc.multiSetDiscMan,
        extraPointMan: nextSc.extraPointMan,
        autoTierCashback: nextSc.autoTierCashback,
        manualCardCashbackMan: nextSc.manualCardCashbackMan,
        customExtraDiscounts: nextSc.customExtraDiscounts,
        generalCardType: nextSc.generalCardType,
        hiPreedCounts: nextSc.hiPreedCounts,
        includeAllCare50k: nextSc.includeAllCare50k,
      });
      return {
        ...prev,
        salesCalc: nextSc,
        mixedSet: recalculated,
      };
    });
  };

  const selectedSubCard =
    AFFILIATE_CARDS.find((c) => c.id === ms.subCardId) || AFFILIATE_CARDS[0];
  const customRows = sc.customExtraDiscounts || [];

  return (
    <div className="space-y-4">
      {/* 1. 일반구매 품목군 세트 추가 할인 */}
      <div className="p-3.5 rounded-2xl border-2 border-[#FECACA] dark:border-rose-800/70 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-black text-[#E60012] dark:text-rose-300">
            ① 일반구매 품목군 추가 할인 · 캐시백
          </span>
          {ms.generalExtraDiscMan && (
            <button
              type="button"
              onClick={() => {
                setSpec((prev) => {
                  const cleanSc = resetGeneralSalesCalcDiscounts(prev.salesCalc, 'mixed_set');
                  return {
                    ...prev,
                    salesCalc: cleanSc,
                    mixedSet: recalculateMixedSetTotals({
                      mixedSet: prev.mixedSet,
                    }),
                  };
                });
                notify('일반구매 추가 할인을 모두 비웠습니다.');
              }}
              className="text-[10.5px] font-black text-[#E60012] underline cursor-pointer"
            >
              추가할인 비우기
            </button>
          )}
        </div>

        <div className="p-2.5 rounded-xl bg-[#FFF5F5] dark:bg-rose-950/25 border border-[#FECDD3] dark:border-rose-800/50 text-[11px] font-bold text-[#333D4B] dark:text-slate-200 space-y-0.5">
          <div className="flex items-center justify-between">
            <span>품목 기준 총 합산가</span>
            <span className="font-extrabold">{ms.generalRawBaseSumMan ? `${ms.generalRawBaseSumMan}만원` : '-'}</span>
          </div>
          <div className="flex items-center justify-between text-[#E60012] dark:text-rose-300">
            <span>전사 행사가 합계 (아래 할인이 차감되는 기준)</span>
            <span className="font-black">{ms.generalSaleSumMan ? `${ms.generalSaleSumMan}만원` : '-'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>즉시할인 (만원)</label>
            <input
              type="text"
              value={sc.instantDiscMan}
              onChange={(e) => applyMixedCalcPatch({ instantDiscMan: e.target.value })}
              placeholder="0이면 숨김 (예: 20)"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>다품목 세트할인 (만원)</label>
            <input
              type="text"
              value={sc.multiSetDiscMan}
              onChange={(e) => applyMixedCalcPatch({ multiSetDiscMan: e.target.value })}
              placeholder="예: 15"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>L.POINT 혜택 (만원)</label>
            <input
              type="text"
              value={sc.extraPointMan}
              onChange={(e) => applyMixedCalcPatch({ extraPointMan: e.target.value })}
              placeholder="예: 10"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>카드 캐시백 (만원)</label>
            <input
              type="text"
              value={sc.manualCardCashbackMan}
              onChange={(e) =>
                applyMixedCalcPatch({
                  manualCardCashbackMan: e.target.value,
                  autoTierCashback: false,
                })
              }
              placeholder="예: 20"
              className={inputCls}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-[11px] font-bold text-[#333D4B] dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(sc.autoTierCashback)}
            onChange={(e) =>
              applyMixedCalcPatch({
                autoTierCashback: e.target.checked,
                generalCardType:
                  sc.generalCardType === '미정' || sc.generalCardType === '일반카드'
                    ? '롯데 제휴카드'
                    : sc.generalCardType,
                manualCardCashbackMan: e.target.checked ? '' : sc.manualCardCashbackMan,
              })
            }
            className="rounded accent-[#E60012]"
          />
          전사 행사가 결제액 기준 금액대별 카드 캐시백 자동 계산
        </label>

        {customRows.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
            {customRows.map((row) => (
              <div key={row.id} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => {
                    const next = customRows.map((r) =>
                      r.id === row.id ? { ...r, label: e.target.value } : r
                    );
                    applyMixedCalcPatch({ customExtraDiscounts: next });
                  }}
                  placeholder="할인명 (예: 상품권)"
                  className="w-28 h-8 px-2 rounded-lg border border-[#D1D6DB] bg-[#F8FAFC] dark:bg-slate-800 text-xs font-bold"
                />
                <input
                  type="text"
                  value={row.amountMan}
                  onChange={(e) => {
                    const next = customRows.map((r) =>
                      r.id === row.id ? { ...r, amountMan: e.target.value } : r
                    );
                    applyMixedCalcPatch({ customExtraDiscounts: next });
                  }}
                  placeholder="금액(만원)"
                  className="flex-1 h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-xs font-bold min-w-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = customRows.filter((r) => r.id !== row.id);
                    applyMixedCalcPatch({ customExtraDiscounts: next });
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
              id: 'mex_' + Date.now().toString(36),
              label: '추가할인',
              amountMan: '',
            };
            applyMixedCalcPatch({ customExtraDiscounts: [...customRows, newRow] });
          }}
          className="w-full py-1.5 px-2.5 rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 hover:border-[#191F28] inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>기타 할인 항목 추가 (상품권·으뜸효율·전시할인 등)</span>
        </button>

        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
          <span className="font-extrabold text-[#4E5968] dark:text-slate-300">
            하이프리드 결합 지원 (선택)
          </span>
          <div className="flex items-center gap-1">
            {(['hf75', 'hf150', 'hf300'] as const).map((k) => {
              const cnt = sc.hiPreedCounts[k] || 0;
              const label = k === 'hf75' ? '75만' : k === 'hf150' ? '150만' : '300만';
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() =>
                    applyMixedCalcPatch({
                      hiPreedCounts: adjustGeneralHiPreedCount(
                        sc.hiPreedCounts,
                        k,
                        cnt > 0 ? -cnt : 1
                      ),
                    })
                  }
                  className={`h-7 px-2 rounded-lg text-[10.5px] font-black cursor-pointer ${
                    cnt > 0
                      ? 'bg-[#E60012] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label} {cnt > 0 ? `×${cnt}` : '+'}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. 가전구독 품목군 제휴카드 · Hi구독플러스 월 혜택 */}
      <div className="p-3.5 rounded-2xl border-2 border-[#BFDBFE] dark:border-blue-800/70 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#1428A0] dark:text-blue-300">
            ② 구독 품목군 제휴카드 · Hi구독플러스
          </span>
          <span className="text-[11px] font-black text-[#1428A0] dark:text-sky-300">
            {ms.subBaseMonthlyWon > 0
              ? `월 ${ms.subBaseMonthlyWon.toLocaleString('ko-KR')}원 → 체감 월 ${ms.subFinalMonthlyWon.toLocaleString('ko-KR')}원`
              : '미입력'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>구독 제휴카드</label>
            <select
              value={ms.subCardId}
              onChange={(e) => {
                const nextCard = AFFILIATE_CARDS.find((c) => c.id === e.target.value);
                const firstTier = nextCard?.tiers?.[0]?.id || 'none';
                applyMixedCalcPatch(
                  {},
                  {
                    subCardId: e.target.value,
                    subCardTierId: e.target.value === 'none' ? 'none' : firstTier,
                  }
                );
              }}
              className={inputCls}
            >
              <option value="none">제휴카드 미적용</option>
              {AFFILIATE_CARDS.filter((c) => c.id !== 'none').map((card) => (
                <option key={card.id} value={card.id}>
                  {card.shortName || card.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>전월 실적 구간 (캐시백)</label>
            <select
              value={ms.subCardTierId}
              onChange={(e) => applyMixedCalcPatch({}, { subCardTierId: e.target.value })}
              className={inputCls}
              disabled={ms.subCardId === 'none'}
            >
              <option value="none">카드 혜택 미적용 (0원)</option>
              {(selectedSubCard?.tiers || []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.minSpendLabel} (-{(t.monthlyDiscount / 10000).toFixed(1).replace(/\.0$/, '')}만)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className={labelCls}>Hi구독플러스 다구좌 월 추가 지원 (최대 4구좌)</span>
          <div className="grid grid-cols-3 gap-1.5">
            {STORE_POP_HI_PLUS_PLANS.map((plan) => {
              const cnt = ms.subHiPlusCounts[plan.id] || 0;
              const supWon = ms.subPeriod === 36 ? plan.monthlySupport36Won : plan.monthlySupport60Won;
              return (
                <div
                  key={plan.id}
                  className="p-2 rounded-xl border border-[#E5E8EB] dark:border-slate-700 bg-[#F9FAFB] dark:bg-slate-800/70 flex flex-col items-center gap-1"
                >
                  <span className="text-[10.5px] font-black text-[#191F28] dark:text-white">
                    {plan.name.replace('Hi구독플러스 ', 'Hi플러스 ')}
                  </span>
                  <span className="text-[10px] font-bold text-[#1428A0] dark:text-sky-300">
                    월 -{(supWon / 10000).toFixed(1).replace(/\.0$/, '')}만
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        applyMixedCalcPatch(
                          {},
                          {
                            subHiPlusCounts: adjustPackageHiPlusCount(
                              ms.subHiPlusCounts,
                              plan.id,
                              -1
                            ),
                          }
                        )
                      }
                      className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs font-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs font-black w-4 text-center">{cnt}</span>
                    <button
                      type="button"
                      onClick={() =>
                        applyMixedCalcPatch(
                          {},
                          {
                            subHiPlusCounts: adjustPackageHiPlusCount(
                              ms.subHiPlusCounts,
                              plan.id,
                              1
                            ),
                          }
                        )
                      }
                      className="w-6 h-6 rounded-lg bg-[#1428A0] text-white text-xs font-black cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. 혼합구매 세트 3단 실시간 통합 정산 결과 */}
      <div className="p-3.5 rounded-2xl bg-[#0F172A] text-white space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-extrabold text-sky-300">
            혼합구매 세트 3단 통합 정산 결과 (POP 실시간 반영)
          </span>
          <label className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-amber-300 cursor-pointer">
            <input
              type="checkbox"
              checked={ms.showGrandTotalBar !== false}
              onChange={(e) =>
                applyMixedCalcPatch({}, { showGrandTotalBar: e.target.checked })
              }
              className="rounded accent-amber-400"
            />
            최종 통합 총액 표시
          </label>
        </div>

        <div className="flex items-center justify-between text-xs font-black">
          <span className="text-slate-300">① 일반구매 행사 최종가</span>
          <span className="text-rose-300">
            {ms.generalBaseTotalMan ? (
              <s className="text-slate-500 mr-1.5 font-bold">기준 {ms.generalBaseTotalMan}만</s>
            ) : null}
            {ms.generalFinalTotalMan ? `${ms.generalFinalTotalMan}만원` : '-'}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs font-black">
          <span className="text-slate-300">② 구독 월 금액 → 월 체감가</span>
          <span className="text-sky-300">
            {ms.subOrigMonthlyWithZeroWon > ms.subFinalMonthlyWon && ms.subOrigMonthlyWithZeroWon > 0 ? (
              <s className="text-slate-500 mr-1.5 font-bold">
                월 {ms.subOrigMonthlyWithZeroWon.toLocaleString('ko-KR')}원
              </s>
            ) : null}
            {ms.subFinalMonthlyWon > 0 || ms.subBaseMonthlyWon > 0
              ? `월 ${ms.subFinalMonthlyWon.toLocaleString('ko-KR')}원 (${ms.subPeriodLabel} 총 ${formatWonToManwonClean(ms.subFinalTermTotalWon) || '0'}만)`
              : '-'}
          </span>
        </div>

        <div className="pt-2 border-t border-white/15 flex items-center justify-between">
          <div>
            <div className="text-xs font-black text-amber-300">
              = ③ 최종 통합 실구매 총액
            </div>
            {ms.combinedFormulaText && (
              <div className="text-[10px] text-slate-300">{ms.combinedFormulaText}</div>
            )}
          </div>
          <div className="text-right">
            <div className="text-base font-black text-[#FFE600]">
              {ms.combinedFinalTotalWon > 0
                ? `총 ${formatWonToManwonClean(ms.combinedFinalTotalWon)}만원`
                : '-'}
            </div>
            {ms.combinedTotalSaveWon > 0 && (
              <div className="text-[10px] font-bold text-rose-300">
                기준 총합 대비 -{formatWonToManwonClean(ms.combinedTotalSaveWon)}만원 혜택
              </div>
            )}
          </div>
        </div>

        <div className="text-[10px] text-slate-400 pt-1 border-t border-white/10">
          공정위 준수: ‘청구할인’ 표현을 배제하고 전월 실적 조건 충족 기준 제휴카드 캐시백으로 자동 표기합니다.
        </div>
      </div>
    </div>
  );
};
