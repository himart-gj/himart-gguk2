import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { AFFILIATE_CARDS } from '../types/proposal';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import {
  applyHybridModePresetLabels,
  createDefaultHybridComboItem,
  HYBRID_COMBO_MODE_OPTIONS,
  HybridComboItem,
  HybridComboMode,
  mapLiveQuoteSnapshotToHybridPop,
  parseHybridMonthlyInputToWon,
  recalculateHybridComboTotals,
} from './storePopHybridConfig';
import {
  adjustGeneralHiPreedCount,
  loadLiveQuoteBridgeSnapshot,
  normalizeStrictSubPeriod,
  smartParseToManwon,
} from './storePopSalesCalcEngine';
import {
  adjustPackageHiPlusCount,
  cutoutUploadedFile,
  STORE_POP_HI_PLUS_PLANS,
  StorePopSpec,
  stripPriceTokensFromSpecText,
} from './storePopStudioConfig';

export interface StorePopHybridStep2PanelProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notify: (msg: string) => void;
}

export const StorePopHybridStep2Panel: React.FC<StorePopHybridStep2PanelProps> = ({
  spec,
  setSpec,
  setIsExcelModalOpen,
  notify,
}) => {
  const hyb = spec.hybrid;
  const mode = hyb.mode || 'single_vs_sub';
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [quickGenQuery, setQuickGenQuery] = useState<string>('');
  const [quickSubQuery, setQuickSubQuery] = useState<string>('');

  const liveSnap = loadLiveQuoteBridgeSnapshot();
  const hasLiveBridge = Boolean(
    liveSnap &&
      ((liveSnap.hybrid?.generalItems?.length || 0) + (liveSnap.hybrid?.items?.length || 0) > 0 ||
        (liveSnap.general?.generalItems?.length || 0) > 0 ||
        (liveSnap.subscription?.items?.length || 0) > 0)
  );

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  const handleSwitchHybridMode = (nextMode: HybridComboMode) => {
    setSpec((prev) => {
      const updated = applyHybridModePresetLabels(prev.hybrid, nextMode);
      const nextVar =
        nextMode === 'single_vs_sub'
          ? 'A'
          : nextMode === 'single_plus_single'
          ? 'C'
          : 'E';
      return {
        ...prev,
        hybridVariant:
          prev.hybridVariant && prev.hybridVariant.startsWith('custom_')
            ? prev.hybridVariant
            : nextVar,
        hybrid: recalculateHybridComboTotals({
          hybrid: updated,
          instantDiscMan: prev.salesCalc.instantDiscMan,
          multiSetDiscMan: prev.salesCalc.multiSetDiscMan,
          extraPointMan: prev.salesCalc.extraPointMan,
          autoTierCashback: prev.salesCalc.autoTierCashback,
          manualCardCashbackMan: prev.salesCalc.manualCardCashbackMan,
          generalCardType: prev.salesCalc.generalCardType,
          hiPreedCounts: prev.salesCalc.hiPreedCounts,
          includeAllCare50k: prev.salesCalc.includeAllCare50k,
        }),
      };
    });
  };

  const handleImportFromMainQuote = () => {
    const snap = loadLiveQuoteBridgeSnapshot();
    if (!snap) {
      notify('메인 계산기에 입력된 견적이 없습니다. 계산기에서 입력하거나 아래 칸에 직접 입력해 주세요.');
      return;
    }
    const res = mapLiveQuoteSnapshotToHybridPop({
      hybridPlan: snap.hybrid,
      generalPlan: snap.general,
      subPlan: snap.subscription,
      activeQuoteMode: snap.activeMode,
      prevHybrid: spec.hybrid,
    });
    if (res.importedGenCount === 0 && res.importedSubCount === 0) {
      notify('메인 계산기에 입력된 일반·구독 품목이 없습니다.');
      return;
    }
    setSpec((prev) => ({
      ...prev,
      hybrid: res.nextHybrid,
    }));
    notify(
      `메인 견적기에서 일반 ${res.importedGenCount}품목 + 구독 ${res.importedSubCount}품목 구성을 1초 만에 불러왔습니다!`
    );
  };

  const updateItemById = (
    itemId: string,
    patch: Partial<HybridComboItem>,
    alsoSyncTotals = true
  ) => {
    setSpec((prev) => {
      const nextItems = prev.hybrid.items.map((it) =>
        it.id === itemId ? { ...it, ...patch } : it
      );
      const nextHybBase = {
        ...prev.hybrid,
        items: nextItems,
      };
      return {
        ...prev,
        hybrid: alsoSyncTotals
          ? recalculateHybridComboTotals({
              hybrid: nextHybBase,
              instantDiscMan: prev.salesCalc.instantDiscMan,
              multiSetDiscMan: prev.salesCalc.multiSetDiscMan,
              extraPointMan: prev.salesCalc.extraPointMan,
              autoTierCashback: prev.salesCalc.autoTierCashback,
              manualCardCashbackMan: prev.salesCalc.manualCardCashbackMan,
              generalCardType: prev.salesCalc.generalCardType,
              hiPreedCounts: prev.salesCalc.hiPreedCounts,
              includeAllCare50k: prev.salesCalc.includeAllCare50k,
            })
          : nextHybBase,
      };
    });
  };

  const handleFetchItemAiCutout = async (item: HybridComboItem, overrideQuery?: string) => {
    const q = (overrideQuery || item.model || item.cat || '').trim();
    if (!q) {
      notify('모델명 또는 품목명을 먼저 입력해 주세요.');
      return;
    }
    setBusyItemId(item.id);
    try {
      const res = await fetchModelCutoutWithAi(q);
      updateItemById(item.id, {
        cat: stripPriceTokensFromSpecText(res.productName || res.brandCat) || item.cat || q,
        model: res.modelCode || item.model,
        brand: res.brandCat ? res.brandCat.split(' ')[0] : item.brand,
        specs: stripPriceTokensFromSpecText(res.specs) || item.specs,
        customImg: res.cutoutDataUrl || item.customImg,
      });
      notify(
        res.cutoutDataUrl
          ? `[${res.modelCode || q}] 실사 투명 누끼와 스펙을 불러왔습니다!`
          : `[${q}] 품목 정보를 반영했습니다.`
      );
    } catch {
      notify('AI 제품 누끼 검색 중 오류가 발생했습니다.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleAddAndFetchItem = async (purchaseType: 'general' | 'sub', query: string) => {
    const cleanQ = query.trim();
    const newItem = createDefaultHybridComboItem({
      purchaseType,
      cat: cleanQ ? '' : purchaseType === 'general' ? '일반 품목' : '구독 품목',
      model: cleanQ,
    });
    setSpec((prev) => ({
      ...prev,
      hybrid: {
        ...prev.hybrid,
        items: [...prev.hybrid.items, newItem],
      },
    }));
    if (purchaseType === 'general') setQuickGenQuery('');
    else setQuickSubQuery('');
    if (cleanQ) {
      await handleFetchItemAiCutout(newItem, cleanQ);
    }
  };

  const handleRemoveItem = (itemId: string, purchaseType: 'general' | 'sub') => {
    setSpec((prev) => {
      const sameType = prev.hybrid.items.filter((i) => i.purchaseType === purchaseType);
      if (sameType.length <= 1) {
        // 최소 1개 슬롯은 값만 초기화
        const cleared = prev.hybrid.items.map((it) =>
          it.id === itemId
            ? createDefaultHybridComboItem({ id: it.id, purchaseType })
            : it
        );
        return {
          ...prev,
          hybrid: recalculateHybridComboTotals({
            hybrid: { ...prev.hybrid, items: cleared },
            instantDiscMan: prev.salesCalc.instantDiscMan,
            multiSetDiscMan: prev.salesCalc.multiSetDiscMan,
            extraPointMan: prev.salesCalc.extraPointMan,
            autoTierCashback: prev.salesCalc.autoTierCashback,
            manualCardCashbackMan: prev.salesCalc.manualCardCashbackMan,
            generalCardType: prev.salesCalc.generalCardType,
            hiPreedCounts: prev.salesCalc.hiPreedCounts,
            includeAllCare50k: prev.salesCalc.includeAllCare50k,
          }),
        };
      }
      const nextItems = prev.hybrid.items.filter((it) => it.id !== itemId);
      return {
        ...prev,
        hybrid: recalculateHybridComboTotals({
          hybrid: { ...prev.hybrid, items: nextItems },
          instantDiscMan: prev.salesCalc.instantDiscMan,
          multiSetDiscMan: prev.salesCalc.multiSetDiscMan,
          extraPointMan: prev.salesCalc.extraPointMan,
          autoTierCashback: prev.salesCalc.autoTierCashback,
          manualCardCashbackMan: prev.salesCalc.manualCardCashbackMan,
          generalCardType: prev.salesCalc.generalCardType,
          hiPreedCounts: prev.salesCalc.hiPreedCounts,
          includeAllCare50k: prev.salesCalc.includeAllCare50k,
        }),
      };
    });
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    itemId: string
  ) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const cut = await cutoutUploadedFile(f);
      updateItemById(itemId, { customImg: cut.dataUrl }, false);
      notify('업로드한 제품 사진을 투명 누끼 처리했습니다.');
    } catch {
      notify('사진 누끼 처리에 실패했습니다.');
    }
  };

  const genItems = hyb.items.filter((i) => i.purchaseType === 'general');
  const subItems = hyb.items.filter((i) => i.purchaseType === 'sub');

  const renderItemCard = (item: HybridComboItem, idx: number, isSubItem: boolean) => {
    const isBusy = busyItemId === item.id;
    return (
      <div
        key={item.id}
        className={`p-2.5 rounded-xl border space-y-2 ${
          isSubItem
            ? 'bg-[#FFF1F2]/45 dark:bg-rose-950/20 border-[#FECDD3] dark:border-rose-800/60'
            : 'bg-[#F8FAFC] dark:bg-slate-800/70 border-[#CBD5E1] dark:border-slate-700'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-md text-[10.5px] font-black ${
              isSubItem
                ? 'bg-[#E60012] text-white'
                : 'bg-[#191F28] dark:bg-blue-600 text-white'
            }`}
          >
            {mode === 'single_vs_sub'
              ? '비교 대상 대표 가전'
              : isSubItem
              ? `구독 품목 #${idx + 1}`
              : `일반 품목 #${idx + 1}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleFetchItemAiCutout(item)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1B64DA] text-white text-[10.5px] font-black cursor-pointer disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>AI 누끼·스펙</span>
            </button>
            <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 text-[10.5px] font-extrabold cursor-pointer">
              <Upload className="w-3 h-3" />
              <span>사진</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoUpload(e, item.id)}
                className="hidden"
              />
            </label>
            {mode !== 'single_vs_sub' && (
              <button
                type="button"
                onClick={() => handleRemoveItem(item.id, item.purchaseType)}
                title="품목 비우기/삭제"
                className="p-1 rounded-lg text-[#6B7684] hover:text-[#E60012] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className={labelCls}>품목 · 제품명</label>
            <input
              type="text"
              value={item.cat}
              onChange={(e) => updateItemById(item.id, { cat: e.target.value }, false)}
              placeholder="예: 비스포크 AI 콤보"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>모델코드</label>
            <input
              type="text"
              value={item.model}
              onChange={(e) => updateItemById(item.id, { model: e.target.value }, false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleFetchItemAiCutout(item);
                }
              }}
              placeholder="예: WD25DB8995BZ"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>핵심 스펙 요약 (비우면 숨김)</label>
          <input
            type="text"
            value={item.specs}
            onChange={(e) => updateItemById(item.id, { specs: e.target.value }, false)}
            placeholder="예: 세탁25kg·건조15kg, 에너지 1등급"
            className={inputCls}
          />
        </div>

        {mode === 'single_vs_sub' ? (
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E5E8EB] dark:border-slate-700">
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-black text-[#191F28] dark:text-slate-200">
                ① 일반구매 가격 (만원)
              </div>
              <input
                type="text"
                value={hyb.generalBaseTotalMan}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    hybrid: { ...p.hybrid, generalBaseTotalMan: e.target.value },
                  }))
                }
                placeholder="기준가 (선택, 예: 419)"
                className={inputCls}
              />
              <input
                type="text"
                value={hyb.generalFinalTotalMan}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    hybrid: { ...p.hybrid, generalFinalTotalMan: e.target.value },
                  }))
                }
                placeholder="최종 혜택가 (예: 374)"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black text-[#E60012]">② 가전구독 (원)</span>
                <div className="inline-flex rounded-md border border-[#FECDD3] overflow-hidden text-[10px] font-black">
                  {([36, 60] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setSpec((p) => ({
                          ...p,
                          hybrid: recalculateHybridComboTotals({
                            hybrid: { ...p.hybrid, subPeriod: m },
                            instantDiscMan: p.salesCalc.instantDiscMan,
                            multiSetDiscMan: p.salesCalc.multiSetDiscMan,
                            extraPointMan: p.salesCalc.extraPointMan,
                            autoTierCashback: p.salesCalc.autoTierCashback,
                            manualCardCashbackMan: p.salesCalc.manualCardCashbackMan,
                            generalCardType: p.salesCalc.generalCardType,
                            hiPreedCounts: p.salesCalc.hiPreedCounts,
                            includeAllCare50k: p.salesCalc.includeAllCare50k,
                          }),
                        }))
                      }
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        hyb.subPeriod === m
                          ? 'bg-[#E60012] text-white'
                          : 'bg-white text-[#4E5968]'
                      }`}
                    >
                      {m}M
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={hyb.subBaseMonthlyWon > 0 ? String(hyb.subBaseMonthlyWon) : ''}
                onChange={(e) => {
                  const won = parseHybridMonthlyInputToWon(e.target.value);
                  const firstSub = subItems[0];
                  setSpec((p) => {
                    const nextItems = firstSub
                      ? p.hybrid.items.map((x) =>
                          x.id === firstSub.id ? { ...x, baseMonthlyWon: won } : x
                        )
                      : p.hybrid.items;
                    return {
                      ...p,
                      hybrid: recalculateHybridComboTotals({
                        hybrid: {
                          ...p.hybrid,
                          items: nextItems,
                          subBaseMonthlyWon: won,
                          subFinalMonthlyWon: won,
                        },
                        instantDiscMan: p.salesCalc.instantDiscMan,
                        multiSetDiscMan: p.salesCalc.multiSetDiscMan,
                        extraPointMan: p.salesCalc.extraPointMan,
                        autoTierCashback: p.salesCalc.autoTierCashback,
                        manualCardCashbackMan: p.salesCalc.manualCardCashbackMan,
                        generalCardType: p.salesCalc.generalCardType,
                        hiPreedCounts: p.salesCalc.hiPreedCounts,
                        includeAllCare50k: p.salesCalc.includeAllCare50k,
                      }),
                    };
                  });
                }}
                placeholder="월 기본 구독료 (예: 69900)"
                className={inputCls}
              />
              <input
                type="text"
                value={hyb.subFinalMonthlyWon > 0 ? String(hyb.subFinalMonthlyWon) : ''}
                onChange={(e) => {
                  const won = parseHybridMonthlyInputToWon(e.target.value);
                  setSpec((p) => ({
                    ...p,
                    hybrid: { ...p.hybrid, subFinalMonthlyWon: won },
                  }));
                }}
                placeholder="월 체감 구독료 (예: 42900)"
                className={inputCls}
              />
            </div>
          </div>
        ) : !isSubItem ? (
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className={labelCls}>기준가 (만원 · 선택)</label>
              <input
                type="text"
                value={item.basePriceMan}
                onChange={(e) => updateItemById(item.id, { basePriceMan: e.target.value })}
                placeholder="예: 310"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>일반 혜택가 (만원)</label>
              <input
                type="text"
                value={item.finalPriceMan}
                onChange={(e) => updateItemById(item.id, { finalPriceMan: e.target.value })}
                placeholder="예: 239"
                className={inputCls}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 items-end">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300">
                  월 기본 구독료(원)
                </span>
                <div className="inline-flex rounded border border-[#FECDD3] overflow-hidden text-[9.5px] font-black">
                  {([36, 60] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateItemById(item.id, { subPeriod: m })}
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        item.subPeriod === m
                          ? 'bg-[#E60012] text-white'
                          : 'bg-white text-[#4E5968]'
                      }`}
                    >
                      {m}M
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={item.baseMonthlyWon > 0 ? String(item.baseMonthlyWon) : ''}
                onChange={(e) =>
                  updateItemById(item.id, {
                    baseMonthlyWon: parseHybridMonthlyInputToWon(e.target.value),
                  })
                }
                placeholder="예: 39900"
                className={inputCls}
              />
            </div>
            <label className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-[#FECDD3] bg-white dark:bg-slate-900 text-[11px] font-black text-[#E60012] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(item.isZeroAddon)}
                onChange={(e) => updateItemById(item.id, { isZeroAddon: e.target.checked }, false)}
                className="accent-[#E60012]"
              />
              <span>결합 체감 0원 배지</span>
            </label>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* 메인 견적기(혼합/일반/구독) 1클릭 연동 */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleImportFromMainQuote}
          className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
            hasLiveBridge
              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#E60012]'
              : 'bg-[#EFF6FF] border-[#93C5FD] text-[#1B64DA]'
          }`}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>통합앱 메인 계산기(혼합 · 일반+구독) 1클릭 불러오기</span>
        </button>
        <button
          type="button"
          onClick={() => setIsExcelModalOpen(true)}
          title="엑셀 재고·행사표에서 모델 찾기"
          className="h-10 px-2.5 rounded-xl border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-extrabold cursor-pointer shrink-0 inline-flex items-center gap-1"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#1B64DA]" />
          <span>엑셀</span>
        </button>
      </div>

      {/* 1. 연출 방식 3대 모드 선택 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2">
        <div className="text-xs font-black">① 일반 + 구독 동시 연출 구성 방식</div>
        <div className="grid grid-cols-1 gap-1.5">
          {HYBRID_COMBO_MODE_OPTIONS.map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSwitchHybridMode(opt.id)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-black">{opt.shortLabel}</div>
                  <div
                    className={`text-[10.5px] font-semibold truncate mt-0.5 ${
                      active ? 'text-slate-200' : 'text-[#6B7684] dark:text-slate-400'
                    }`}
                  >
                    {opt.desc}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                    active
                      ? 'bg-[#FACC15] text-[#111827]'
                      : 'bg-white dark:bg-slate-900 text-[#E60012] border border-[#FECDD3]'
                  }`}
                >
                  {opt.badge}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. 모드별 품목 · 실사 누끼 · 금액 입력 */}
      {mode === 'single_vs_sub' ? (
        <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
          <div className="text-xs font-black">② 비교할 가전 모델 & 일반/구독 금액</div>
          {renderItemCard(
            genItems[0] || createDefaultHybridComboItem({ purchaseType: 'general' }),
            0,
            false
          )}
        </section>
      ) : (
        <>
          {/* 일반구매 품목군 */}
          <section className="rounded-2xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#191F28] dark:text-white">
                ②-A 일반구매 품목 ({mode === 'single_plus_single' ? '단품 1종' : `${genItems.length}품목`})
              </span>
              {mode === 'set_plus_set' && (
                <button
                  type="button"
                  onClick={() => void handleAddAndFetchItem('general', '')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#191F28] text-white text-[10.5px] font-black cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>일반 품목 추가</span>
                </button>
              )}
            </div>

            {mode === 'set_plus_set' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={quickGenQuery}
                  onChange={(e) => setQuickGenQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && quickGenQuery.trim()) {
                      e.preventDefault();
                      void handleAddAndFetchItem('general', quickGenQuery);
                    }
                  }}
                  placeholder="모델코드 입력 후 Enter → AI 누끼 자동 추가"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => void handleAddAndFetchItem('general', quickGenQuery)}
                  className="h-9 px-3 rounded-xl bg-[#1B64DA] text-white text-xs font-black shrink-0 cursor-pointer"
                >
                  추가
                </button>
              </div>
            )}

            <div className="space-y-2">
              {(mode === 'single_plus_single' ? genItems.slice(0, 1) : genItems).map((it, i) =>
                renderItemCard(it, i, false)
              )}
            </div>

            {mode === 'set_plus_set' && (
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
                <div>
                  <label className={labelCls}>일반세트 기준 총액(만원)</label>
                  <input
                    type="text"
                    value={hyb.generalBaseTotalMan}
                    onChange={(e) =>
                      setSpec((p) => ({
                        ...p,
                        hybrid: { ...p.hybrid, generalBaseTotalMan: e.target.value },
                      }))
                    }
                    placeholder="비우면 품목 자동합산"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>일반세트 최종 혜택가(만원)</label>
                  <input
                    type="text"
                    value={hyb.generalFinalTotalMan}
                    onChange={(e) =>
                      setSpec((p) => ({
                        ...p,
                        hybrid: { ...p.hybrid, generalFinalTotalMan: e.target.value },
                      }))
                    }
                    placeholder="예: 549"
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 구독구매 품목군 */}
          <section className="rounded-2xl border border-[#FECDD3] dark:border-rose-800/70 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#E60012]">
                ②-B 가전구독 품목 ({mode === 'single_plus_single' ? '단품 1종' : `${subItems.length}품목`})
              </span>
              {mode === 'set_plus_set' && (
                <button
                  type="button"
                  onClick={() => void handleAddAndFetchItem('sub', '')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E60012] text-white text-[10.5px] font-black cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>구독 품목 추가</span>
                </button>
              )}
            </div>

            {mode === 'set_plus_set' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={quickSubQuery}
                  onChange={(e) => setQuickSubQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && quickSubQuery.trim()) {
                      e.preventDefault();
                      void handleAddAndFetchItem('sub', quickSubQuery);
                    }
                  }}
                  placeholder="구독 모델코드 입력 후 Enter → AI 누끼 추가"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => void handleAddAndFetchItem('sub', quickSubQuery)}
                  className="h-9 px-3 rounded-xl bg-[#E60012] text-white text-xs font-black shrink-0 cursor-pointer"
                >
                  추가
                </button>
              </div>
            )}

            <div className="space-y-2">
              {(mode === 'single_plus_single' ? subItems.slice(0, 1) : subItems).map((it, i) =>
                renderItemCard(it, i, true)
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export interface StorePopHybridStep3PanelProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  notify: (msg: string) => void;
}

export const StorePopHybridStep3Panel: React.FC<StorePopHybridStep3PanelProps> = ({
  spec,
  setSpec,
  notify,
}) => {
  const hyb = spec.hybrid;
  const sc = spec.salesCalc;
  const selectedSubCard = AFFILIATE_CARDS.find((c) => c.id === hyb.subCardId);

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';

  const applyHybridCalcPatch = (
    scPatch: Partial<typeof sc>,
    hybPatch?: Partial<typeof hyb>
  ) => {
    setSpec((prev) => {
      const nextSc = { ...prev.salesCalc, ...scPatch };
      const mergedHyb = { ...prev.hybrid, ...(hybPatch || {}) };
      return {
        ...prev,
        salesCalc: nextSc,
        hybrid: recalculateHybridComboTotals({
          hybrid: mergedHyb,
          instantDiscMan: nextSc.instantDiscMan,
          multiSetDiscMan: nextSc.multiSetDiscMan,
          extraPointMan: nextSc.extraPointMan,
          autoTierCashback: nextSc.autoTierCashback,
          manualCardCashbackMan: nextSc.manualCardCashbackMan,
          generalCardType: nextSc.generalCardType,
          hiPreedCounts: nextSc.hiPreedCounts,
          includeAllCare50k: nextSc.includeAllCare50k,
        }),
      };
    });
  };

  const handleImportLiveHybrid = () => {
    const snap = loadLiveQuoteBridgeSnapshot();
    if (!snap) {
      notify('통합앱 계산기에서 먼저 품목·금액을 입력해 두면 1초 만에 불러옵니다.');
      return;
    }
    const res = mapLiveQuoteSnapshotToHybridPop({
      hybridPlan: snap.hybrid,
      generalPlan: snap.general,
      subPlan: snap.subscription,
      activeQuoteMode: snap.activeMode,
      prevHybrid: spec.hybrid,
    });
    if (res.importedGenCount === 0 && res.importedSubCount === 0) {
      notify('계산기에 입력된 일반·구독 견적이 없습니다.');
      return;
    }
    setSpec((prev) => ({
      ...prev,
      hybrid: res.nextHybrid,
    }));
    notify(
      `메인 계산기 혜택(일반 ${res.importedGenCount}종 + 구독 ${res.importedSubCount}종)을 반영했습니다!`
    );
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleImportLiveHybrid}
        className="w-full py-2.5 px-3 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] text-[#E60012] dark:text-rose-300 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Zap className="w-3.5 h-3.5" />
        <span>통합앱 메인 계산기(혼합 · 일반+구독) 혜택 1클릭 불러오기</span>
      </button>

      {/* 1. 일반구매 측 할인 · 캐시백 · Hi프리드 계산 */}
      <section className="rounded-2xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black">① 일반구매 할인 · 캐시백 · 포인트</span>
          <span className="text-[11px] font-black text-[#191F28] dark:text-blue-300">
            최종 {hyb.generalFinalTotalMan || '0'}만원
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <div>
            <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
              즉시할인(만)
            </label>
            <input
              type="text"
              value={sc.instantDiscMan}
              onChange={(e) => applyHybridCalcPatch({ instantDiscMan: e.target.value })}
              placeholder="0"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
              L.POINT(만)
            </label>
            <input
              type="text"
              value={sc.extraPointMan}
              onChange={(e) => applyHybridCalcPatch({ extraPointMan: e.target.value })}
              placeholder="0"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
              카드캐시백(만)
            </label>
            <input
              type="text"
              value={sc.manualCardCashbackMan}
              onChange={(e) =>
                applyHybridCalcPatch({
                  autoTierCashback: false,
                  manualCardCashbackMan: e.target.value,
                })
              }
              placeholder="0"
              className={inputCls}
            />
          </div>
        </div>

        {hyb.mode === 'set_plus_set' && (
          <div>
            <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
              다품목 동시구매 세트할인(만원)
            </label>
            <input
              type="text"
              value={sc.multiSetDiscMan}
              onChange={(e) => applyHybridCalcPatch({ multiSetDiscMan: e.target.value })}
              placeholder="예: 25"
              className={inputCls}
            />
          </div>
        )}

        <div className="pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#4E5968] mb-1">
            <span>일반구매 Hi프리드 결합 (선택)</span>
            {(sc.hiPreedCounts.hf75 +
              sc.hiPreedCounts.hf150 +
              sc.hiPreedCounts.hf225 +
              sc.hiPreedCounts.hf300) >
              0 && (
              <button
                type="button"
                onClick={() =>
                  applyHybridCalcPatch({
                    hiPreedCounts: { hf75: 0, hf150: 0, hf225: 0, hf300: 0 },
                  })
                }
                className="text-[#E60012] underline cursor-pointer"
              >
                초기화
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { k: 'hf75', label: 'Hi프리드 75 (-75만)' },
                { k: 'hf150', label: 'Hi프리드 150 (-150만)' },
              ] as const
            ).map((pl) => {
              const cnt = sc.hiPreedCounts[pl.k] || 0;
              return (
                <div
                  key={pl.k}
                  className="px-2 py-1.5 rounded-lg border border-[#E5E8EB] dark:border-slate-700 flex items-center justify-between text-[10.5px] font-extrabold"
                >
                  <span className="truncate">{pl.label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        applyHybridCalcPatch({
                          hiPreedCounts: adjustGeneralHiPreedCount(sc.hiPreedCounts, pl.k, -1),
                        })
                      }
                      className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 font-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-4 text-center font-black">{cnt}</span>
                    <button
                      type="button"
                      onClick={() =>
                        applyHybridCalcPatch({
                          hiPreedCounts: adjustGeneralHiPreedCount(sc.hiPreedCounts, pl.k, 1),
                        })
                      }
                      className="w-5 h-5 rounded bg-[#191F28] text-white font-black cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. 가전구독 측 제휴카드 · Hi구독플러스 월 체감가 계산 */}
      <section className="rounded-2xl border border-[#FECDD3] dark:border-rose-800/70 bg-white dark:bg-slate-900/60 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#E60012]">
            ② 가전구독 제휴카드 · Hi구독플러스 혜택
          </span>
          <span className="text-[11px] font-black text-[#E60012]">
            월 {(hyb.subFinalMonthlyWon || 0).toLocaleString('ko-KR')}원
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() =>
              applyHybridCalcPatch({}, { subCardId: 'none', subCardTierId: 'none' })
            }
            className={`py-1.5 rounded-lg text-[10.5px] font-black border cursor-pointer ${
              hyb.subCardId === 'none'
                ? 'bg-[#191F28] text-white border-[#191F28]'
                : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
            }`}
          >
            카드없음
          </button>
          {AFFILIATE_CARDS.map((card) => {
            const act = hyb.subCardId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  applyHybridCalcPatch(
                    {},
                    {
                      subCardId: card.id,
                      subCardTierId: card.tiers[0]?.id || 'none',
                    }
                  )
                }
                className={`py-1.5 rounded-lg text-[10.5px] font-black border cursor-pointer truncate px-1 ${
                  act
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-[#F8FAFC] text-[#191F28] border-[#D1D6DB]'
                }`}
              >
                {card.shortName.replace('카드', '')}
              </button>
            );
          })}
        </div>

        {selectedSubCard && hyb.subCardId !== 'none' && (
          <div className="grid grid-cols-3 gap-1">
            {selectedSubCard.tiers.map((t) => {
              const isTier = hyb.subCardTierId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyHybridCalcPatch({}, { subCardTierId: t.id })}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                    isTier
                      ? 'bg-[#191F28] text-[#FACC15] border-[#191F28]'
                      : 'bg-white text-[#4E5968] border-[#D1D6DB]'
                  }`}
                >
                  <div>{Math.round(t.minSpendAmount / 10000)}만 실적</div>
                  <div className="text-[#E60012]">
                    -{(t.monthlyDiscount / 10000).toFixed(1).replace(/\.0$/, '')}만
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-1 pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="text-[10.5px] font-extrabold text-[#4E5968]">
            Hi구독플러스 결합 ({hyb.subPeriod}개월 기준 월 지원 · 만기 100% 환급)
          </div>
          {STORE_POP_HI_PLUS_PLANS.map((pl) => {
            const cnt = hyb.subHiPlusCounts?.[pl.id] || 0;
            const monthlySup =
              hyb.subPeriod === 36 ? pl.monthlySupport36Won : pl.monthlySupport60Won;
            return (
              <div
                key={pl.id}
                className="px-2.5 py-1.5 rounded-xl border border-[#E5E8EB] dark:border-slate-700 flex items-center justify-between text-xs font-extrabold"
              >
                <div>
                  <span>{pl.name}</span>
                  <span className="ml-1.5 text-[10.5px] text-[#E60012] font-black">
                    월 -{(monthlySup / 10000).toFixed(1).replace(/\.0$/, '')}만
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      applyHybridCalcPatch(
                        {},
                        {
                          subHiPlusCounts: adjustPackageHiPlusCount(
                            hyb.subHiPlusCounts,
                            pl.id,
                            -1
                          ),
                        }
                      )
                    }
                    className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 font-black cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-5 text-center font-black">{cnt}</span>
                  <button
                    type="button"
                    onClick={() =>
                      applyHybridCalcPatch(
                        {},
                        {
                          subHiPlusCounts: adjustPackageHiPlusCount(
                            hyb.subHiPlusCounts,
                            pl.id,
                            1
                          ),
                        }
                      )
                    }
                    className="w-6 h-6 rounded-lg bg-[#E60012] text-white font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. 하단 통합 요약 한 줄 직접 입력 */}
      <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-1.5">
        <label className="block text-xs font-black">
          ③ 하단 결합 요약 콜아웃 (선택 · 비우면 숨김)
        </label>
        <input
          type="text"
          value={hyb.combinedSummaryNote}
          onChange={(e) =>
            setSpec((p) => ({
              ...p,
              hybrid: { ...p.hybrid, combinedSummaryNote: e.target.value },
            }))
          }
          placeholder={
            smartParseToManwon(hyb.generalFinalTotalMan) > 0 && hyb.subFinalMonthlyWon > 0
              ? `예: 일시불 ${hyb.generalFinalTotalMan}만원 + 월 ${hyb.subFinalMonthlyWon.toLocaleString('ko-KR')}원으로 풀세트 완성!`
              : '예: 고객님 예산과 카드 실적에 맞춰 더 유리한 플랜으로 즉시 비교 설계해 드립니다'
          }
          className={inputCls}
        />
      </section>
    </div>
  );
};
