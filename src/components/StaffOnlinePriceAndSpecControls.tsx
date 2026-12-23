import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  Search,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { FormattedMoneyInput } from './FormattedMoneyInput';
import { ProductVisualKind } from '../types/proposal';
import {
  calculateOnlinePriceComparison,
  inferApplianceVisualKind,
  inferProductSpecsFromModelAndCategory,
  sanitizeHttpsProductImageUrl,
  sanitizeProductSpecList,
  saveModelToLocalCatalogCache,
} from '../utils/productCatalogEnricher';
import { lookupSingleModelCatalogAndOnlinePrice } from '../utils/productCatalogAiLookup';

export interface ItemCatalogPatch {
  category?: string;
  imageUrl?: string;
  keySpecs?: string[];
  onlineLowestPrice?: number;
  visualKind?: ProductVisualKind;
}

export const StaffItemCatalogQuickRow: React.FC<{
  item: {
    id: string;
    category?: string;
    modelName?: string;
    quantity?: number;
    unitPrice?: number;
    monthlyFee?: number;
    imageUrl?: string;
    keySpecs?: string[];
    onlineLowestPrice?: number;
    visualKind?: ProductVisualKind;
  };
  showOnlineInput: boolean;
  onPatchItem: (patch: ItemCatalogPatch) => void;
}> = ({ item, showOnlineInput, onPatchItem }) => {
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isSpecEditOpen, setIsSpecEditOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const hasModel = String(item.modelName || '').trim().length >= 3;
  const hasImage = Boolean(sanitizeHttpsProductImageUrl(item.imageUrl));
  const currentSpecs = sanitizeProductSpecList(item.keySpecs);
  const resolvedSpecs =
    currentSpecs.length > 0
      ? currentSpecs
      : hasModel || (item.category || '').trim()
      ? inferProductSpecsFromModelAndCategory(
          item.modelName,
          item.category,
          item.visualKind
        )
      : [];

  const handleLookupSingle = async () => {
    const mod = String(item.modelName || '').trim();
    if (mod.length < 3) {
      setStatusMsg('모델명을 3자 이상 먼저 입력해 주세요');
      setTimeout(() => setStatusMsg(null), 2200);
      return;
    }
    setIsLookingUp(true);
    setStatusMsg(null);
    try {
      const res = await lookupSingleModelCatalogAndOnlinePrice({
        modelName: mod,
        category: item.category,
        fallbackStorePrice: item.unitPrice,
      });
      onPatchItem({
        ...(res.category && !(item.category || '').trim()
          ? { category: res.category }
          : {}),
        ...(res.imageUrl ? { imageUrl: res.imageUrl } : {}),
        ...(res.keySpecs.length > 0 ? { keySpecs: res.keySpecs } : {}),
        ...(res.onlineLowestPrice && res.onlineLowestPrice > 0
          ? { onlineLowestPrice: res.onlineLowestPrice }
          : {}),
        visualKind: res.visualKind,
      });
      setStatusMsg(res.sourceNote);
      setTimeout(() => setStatusMsg(null), 2600);
    } catch {
      setStatusMsg('자동 조회 지연 — 직접 입력/보정 가능합니다');
      setTimeout(() => setStatusMsg(null), 2400);
    } finally {
      setIsLookingUp(false);
    }
  };

  return (
    <div className="pt-1.5 border-t border-[#E5E8EB]/80 dark:border-slate-800 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleLookupSingle}
            disabled={isLookingUp || !hasModel}
            title="모델코드로 대표 이미지·핵심 스펙·온라인 최저가를 한 번에 불러옵니다"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-bold text-[#1E293B] dark:text-slate-200 transition cursor-pointer disabled:opacity-45"
          >
            {isLookingUp ? (
              <Loader2 className="w-3 h-3 animate-spin text-[#1B64DA]" />
            ) : (
              <Search className="w-3 h-3 text-[#1B64DA] dark:text-blue-400" />
            )}
            <span>이미지·스펙·최저가 조회</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSpecEditOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold transition cursor-pointer ${
              isSpecEditOpen
                ? 'bg-[#191F28] dark:bg-slate-700 text-white border-[#191F28]'
                : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700 hover:bg-[#F8FAFC]'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>
              스펙·사진 {hasImage ? '✓' : `(${resolvedSpecs.length})`}
            </span>
            {isSpecEditOpen ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {statusMsg && (
            <span className="text-[10.5px] font-bold text-[#1B64DA] dark:text-blue-300 break-keep">
              {statusMsg}
            </span>
          )}
        </div>

        {showOnlineInput && (
          <div className="flex items-center gap-1.5 min-w-[175px] flex-1 sm:flex-initial sm:w-52 ml-auto">
            <span className="text-[11px] font-bold text-[#64748B] dark:text-slate-400 whitespace-nowrap">
              인터넷 최저가
            </span>
            <div className="relative flex-1 min-w-0">
              <FormattedMoneyInput
                stepAmount={10000}
                value={item.onlineLowestPrice || ''}
                onValueChange={(val) => {
                  const nextKind = inferApplianceVisualKind(
                    item.modelName,
                    item.category,
                    item.visualKind
                  );
                  onPatchItem({
                    onlineLowestPrice: val,
                    visualKind: nextKind,
                  });
                  if (item.modelName && val > 0) {
                    saveModelToLocalCatalogCache(item.modelName, {
                      onlineLowestPrice: val,
                      visualKind: nextKind,
                    });
                  }
                }}
                placeholder="단품 최저가 보정"
                className="w-full pl-2 pr-6 py-1 rounded-md bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-right text-base sm:text-xs font-mono tabular-nums font-bold text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10.5px] font-medium text-[#8B95A1]">
                원
              </span>
            </div>
          </div>
        )}
      </div>

      {isSpecEditOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
          <div className="relative">
            <span className="block text-[10.5px] font-bold text-[#64748B] dark:text-slate-400 mb-0.5">
              핵심 스펙 태그 (쉼표 구분 · 마스킹 시에도 노출)
            </span>
            <input
              type="text"
              value={
                currentSpecs.length > 0
                  ? currentSpecs.join(', ')
                  : resolvedSpecs.join(', ')
              }
              onChange={(e) => {
                const parsed = e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 4);
                const nextKind = inferApplianceVisualKind(
                  item.modelName,
                  item.category,
                  item.visualKind
                );
                onPatchItem({
                  keySpecs: parsed,
                  visualKind: nextKind,
                });
                if (item.modelName && parsed.length > 0) {
                  saveModelToLocalCatalogCache(item.modelName, {
                    keySpecs: parsed,
                    visualKind: nextKind,
                  });
                }
              }}
              placeholder="예: 875L 4도어, 에너지 1등급, 오토오픈도어"
              className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-base sm:text-xs font-medium text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
            />
          </div>

          <div className="relative">
            <span className="text-[10.5px] font-bold text-[#64748B] dark:text-slate-400 mb-0.5 flex items-center gap-1">
              <ImageIcon className="w-3 h-3" />
              <span>제품 사진 URL (미입력 시 품목 스튜디오 아이콘 자동 표시)</span>
            </span>
            <input
              type="url"
              value={item.imageUrl || ''}
              onChange={(e) => {
                const rawUrl = e.target.value.trim();
                const nextKind = inferApplianceVisualKind(
                  item.modelName,
                  item.category,
                  item.visualKind
                );
                onPatchItem({
                  imageUrl: rawUrl,
                  visualKind: nextKind,
                });
                const cleanUrl = sanitizeHttpsProductImageUrl(rawUrl);
                if (item.modelName && cleanUrl) {
                  saveModelToLocalCatalogCache(item.modelName, {
                    imageUrl: cleanUrl,
                    visualKind: nextKind,
                  });
                }
              }}
              placeholder="https://... (자동 조회 또는 이미지 주소 붙여넣기)"
              className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-base sm:text-xs font-mono text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export const StaffOnlineComparisonControlBar: React.FC<{
  enabled: boolean;
  onToggleEnabled: (next: boolean) => void;
  items: Array<{
    id: string;
    category?: string;
    modelName?: string;
    quantity?: number;
    unitPrice?: number;
    monthlyFee?: number;
    onlineLowestPrice?: number;
    imageUrl?: string;
    keySpecs?: string[];
    visualKind?: ProductVisualKind;
  }>;
  himartFinalNetTotal: number;
  onBatchPatchItems: (patchesById: Record<string, ItemCatalogPatch>) => void;
  isSubscription?: boolean;
}> = ({
  enabled,
  onToggleEnabled,
  items,
  himartFinalNetTotal,
  onBatchPatchItems,
  isSubscription = false,
}) => {
  const [isBatchLoading, setIsBatchLoading] = useState(false);
  const [batchNotice, setBatchNotice] = useState<string | null>(null);

  const cmp = calculateOnlinePriceComparison({
    items,
    himartFinalNetTotal,
    enabled: true,
  });

  const validModelsCount = items.filter(
    (it) => String(it.modelName || '').trim().length >= 3
  ).length;

  const handleBatchLookupAll = async () => {
    const targets = items.filter(
      (it) => String(it.modelName || '').trim().length >= 3
    );
    if (targets.length === 0) {
      setBatchNotice('조회할 모델명을 먼저 입력해 주세요.');
      setTimeout(() => setBatchNotice(null), 2400);
      return;
    }
    setIsBatchLoading(true);
    setBatchNotice(null);
    try {
      const results = await Promise.all(
        targets.map(async (it) => {
          const res = await lookupSingleModelCatalogAndOnlinePrice({
            modelName: String(it.modelName || ''),
            category: it.category,
            fallbackStorePrice: it.unitPrice,
          });
          return { id: it.id, prev: it, res };
        })
      );

      const patchMap: Record<string, ItemCatalogPatch> = {};
      let priceFound = 0;
      for (const { id, prev, res } of results) {
        if (res.onlineLowestPrice && res.onlineLowestPrice > 0) {
          priceFound += 1;
        }
        patchMap[id] = {
          ...(res.category && !(prev.category || '').trim()
            ? { category: res.category }
            : {}),
          ...(res.imageUrl ? { imageUrl: res.imageUrl } : {}),
          ...(res.keySpecs.length > 0 ? { keySpecs: res.keySpecs } : {}),
          ...(res.onlineLowestPrice && res.onlineLowestPrice > 0
            ? { onlineLowestPrice: res.onlineLowestPrice }
            : {}),
          visualKind: res.visualKind,
        };
      }
      onBatchPatchItems(patchMap);
      setBatchNotice(
        priceFound > 0
          ? `✓ ${results.length}개 품목 이미지·스펙·최저가(${priceFound}건) 일괄 반영 완료`
          : `✓ ${results.length}개 품목 이미지·핵심 스펙 매칭 완료 (최저가는 각 품목에 직접 보정 가능)`
      );
      setTimeout(() => setBatchNotice(null), 3200);
    } catch {
      setBatchNotice('일괄 조회 중 일부 지연이 발생했습니다. 개별 금액 보정이 가능합니다.');
      setTimeout(() => setBatchNotice(null), 2800);
    } finally {
      setIsBatchLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#F4F6F9] dark:bg-slate-900/80 border border-[#CBD5E1] dark:border-slate-700 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <TrendingDown className="w-4 h-4 text-[#E60012] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#131924] dark:text-white break-keep">
              모델 팝업 인터넷 최저가 합산 비교 표시
            </div>
            <div className="text-[10.5px] font-medium text-[#64748B] dark:text-slate-400 break-keep">
              ON 설정 시 고객 견적서 모델 팝업 하단에 온라인 합산가 vs 매장 세트 혜택가를 비교 표시합니다
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleBatchLookupAll}
            disabled={isBatchLoading || validModelsCount === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#EFF6FF] border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-300 transition cursor-pointer disabled:opacity-45 whitespace-nowrap"
          >
            {isBatchLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span>전체 이미지·스펙·최저가 자동채움</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleEnabled(!enabled)}
            aria-pressed={enabled}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black border transition cursor-pointer whitespace-nowrap ${
              enabled
                ? 'bg-[#E60012] text-white border-[#E60012] shadow-2xs'
                : 'bg-white dark:bg-slate-800 text-[#475569] dark:text-slate-300 border-[#CBD5E1] dark:border-slate-600'
            }`}
          >
            <span>{enabled ? '비교 표시 ON' : '비교 표시 OFF'}</span>
          </button>
        </div>
      </div>

      {batchNotice && (
        <div className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-300 break-keep">
          {batchNotice}
        </div>
      )}

      {enabled && (
        <div className="rounded-lg bg-white dark:bg-slate-800/90 border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          {cmp.onlineLowestSum > 0 ? (
            <>
              <div className="space-x-1.5 break-keep">
                <span className="font-semibold text-[#64748B] dark:text-slate-400">
                  온라인 최저 합산({cmp.pricedItemCount}품목):
                </span>
                <span className="font-mono tabular-nums font-bold text-[#475569] dark:text-slate-300 line-through">
                  {cmp.onlineLowestSum.toLocaleString()}원
                </span>
                <span className="text-[#94A3B8]">→</span>
                <span className="font-extrabold text-[#131924] dark:text-white">
                  {isSubscription ? '구독 최종 체감 총액' : '매장 세트 최종 혜택가'}
                </span>
                <span className="font-mono tabular-nums font-black text-[#E60012] dark:text-[#FF4D5A]">
                  {cmp.himartFinalNetTotal.toLocaleString()}원
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono tabular-nums text-[11px] font-black whitespace-nowrap ${
                  cmp.isHimartAdvantage
                    ? 'bg-[#FFF1F2] text-[#E60012] border border-[#FECDD3]'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {cmp.isHimartAdvantage ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    <span>매장 세트가 {cmp.advantageAmount.toLocaleString()}원 더 유리</span>
                  </>
                ) : (
                  <span>온라인 대비 +{Math.abs(cmp.advantageAmount).toLocaleString()}원 (금액 확인 권장)</span>
                )}
              </span>
            </>
          ) : (
            <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400 break-keep">
              각 품목의 [인터넷 최저가] 칸에 단품 최저가를 입력하거나 위 [자동채움] 버튼을 누르면 세트 합산 우위가 자동 계산됩니다.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
