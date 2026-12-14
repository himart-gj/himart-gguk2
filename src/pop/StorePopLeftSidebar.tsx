import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronUp,
  Lock,
  Redo2,
  Undo2,
  Unlock,
} from 'lucide-react';
import { DisplayCatalogEntry } from './displayTypes';
import {
  CustomExplainCardStyle,
  CustomPopTemplateDef,
  resolvePrimaryCategoryForSpec,
  StorePopMasterKind,
  StorePopSpec,
  StudioCatalogItem,
} from './storePopStudioConfig';
import {
  getWizardStepsForCategory,
  PopWizardStepKey,
} from './storePopWizardConfig';
import {
  StorePopWizardStep1,
  StorePopWizardStep2,
} from './StorePopWizardStep1And2';
import {
  StorePopWizardStep3,
  StorePopWizardStep4,
  StorePopWizardStep5,
} from './StorePopWizardStep3To5';

export interface StorePopLeftSidebarProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  activeStepKey: PopWizardStepKey;
  setActiveStepKey: React.Dispatch<React.SetStateAction<PopWizardStepKey>>;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  customTemplates: CustomPopTemplateDef[];
  onToggleCustomMask: (tplId: string, nextMask: boolean) => void;
  onOpenAiDesignCreator?: () => void;
  onUpdateCustomExplainCardStyle?: (
    templateId: string,
    cardStyle: CustomExplainCardStyle
  ) => void;
  excelCatalog: DisplayCatalogEntry[];
  showStoreCfg: boolean;
  setShowStoreCfg: React.Dispatch<React.SetStateAction<boolean>>;
  modelQuery: string;
  setModelQuery: React.Dispatch<React.SetStateAction<string>>;
  searchHits: StudioCatalogItem[];
  applyCatalogToActiveMode: (item: StudioCatalogItem) => Promise<void> | void;
  pkgModelInput: string;
  setPkgModelInput: React.Dispatch<React.SetStateAction<string>>;
  pkgSearchHits: StudioCatalogItem[];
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
  selectedFreeTextId: string | null;
  setSelectedFreeTextId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenDesignWizard: (kind: StorePopMasterKind) => void;
  onOpenFormatModal: () => void;
  queueCount: number;
  isExporting: boolean;
  onAddCurrentToQueue: () => void;
  onAddSpecToQueue?: (customSpec: StorePopSpec, msg?: string) => void;
  onPrintNow: () => void;
  onDownloadPdf: () => void;
  onDownloadPng: () => void;
  onOpenTvFullscreen: () => void;
  onDownloadTvMp4: () => void;
  workingDeletedDesignIds?: string[];
  savedDeletedDesignIds?: string[];
  onDeleteDesignOption?: (designId: string) => void;
  onSaveDesignListAsDefault?: () => void;
  onRevertUnsavedDesignList?: () => void;
  onFactoryRestoreDesigns?: (onlyCurrentCategory?: boolean) => void;
  notify: (msg: string) => void;
}

export const StorePopLeftSidebar: React.FC<StorePopLeftSidebarProps> = ({
  spec,
  setSpec,
  activeStepKey,
  setActiveStepKey,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  customTemplates,
  onToggleCustomMask,
  onOpenAiDesignCreator,
  onUpdateCustomExplainCardStyle,
  showStoreCfg,
  setShowStoreCfg,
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
  selectedFreeTextId,
  setSelectedFreeTextId,
  setIsExcelModalOpen,
  queueCount,
  isExporting,
  onAddCurrentToQueue,
  onAddSpecToQueue,
  onPrintNow,
  onDownloadPdf,
  onDownloadPng,
  onOpenTvFullscreen,
  onDownloadTvMp4,
  workingDeletedDesignIds,
  savedDeletedDesignIds,
  onDeleteDesignOption,
  onSaveDesignListAsDefault,
  onRevertUnsavedDesignList,
  onFactoryRestoreDesigns,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  const steps = getWizardStepsForCategory(activeCat);
  const foundIdx = steps.findIndex((s) => s.key === activeStepKey);
  const curIdx = foundIdx >= 0 ? foundIdx : 0;
  const currentStep = steps[curIdx] || steps[0];

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  return (
    <aside className="bg-white dark:bg-[#111827] border-b min-[600px]:border-b-0 min-[600px]:border-r border-[#D1D6DB] dark:border-slate-800 p-3 sm:p-3.5 space-y-3 min-w-0">
      {/* 1. 최상단 지점명 · 연락처 · 인장 (직접 눌러 수정할 때 외에는 항상 깔끔하게 접힘 유지) */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowStoreCfg((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between gap-1.5 text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-black min-w-0">
            <Building2 className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
            <span className="truncate">지점명 · 연락처 · 하단 표시</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10px] font-extrabold text-[#191F28] dark:text-slate-200 max-w-[90px] truncate">
              {spec.store.branchName || '비움'}
            </span>
            {showStoreCfg ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#6B7684]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#6B7684]" />
            )}
          </span>
        </button>

        {showStoreCfg && (
          <div className="px-3 pb-3 pt-1 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>지점명 (비우면 숨김)</label>
                <input
                  type="text"
                  value={spec.store.branchName}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, branchName: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>매장 전화번호 (비우면 숨김)</label>
                <input
                  type="text"
                  value={spec.store.tel}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, tel: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>주소 · 주차 안내 (비우면 숨김)</label>
                <input
                  type="text"
                  value={spec.store.addr}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, addr: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>전화번호 앞 문구 (비우면 번호만)</label>
                <input
                  type="text"
                  value={spec.store.footerPrefix ?? ''}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, footerPrefix: e.target.value },
                    }))
                  }
                  placeholder="예: 상담 문의"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-0.5 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    store: { ...p.store, showFooter: !p.store.showFooter },
                  }))
                }
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                  spec.store.showFooter
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white text-[#6B7684] border-[#D1D6DB]'
                }`}
              >
                하단 지점 안내바 {spec.store.showFooter ? '표시 중' : '숨김'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    signature: {
                      ...p.signature,
                      editorialSeal: !p.signature.editorialSeal,
                    },
                  }))
                }
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                  spec.signature.editorialSeal
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white text-[#6B7684] border-[#D1D6DB]'
                }`}
              >
                보증 직인 {spec.signature.editorialSeal ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. 편의 컨트롤 바: 되돌리기 / 다시하기 / 스타일 잠금 */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="실행 취소 (Ctrl+Z)"
            className="h-8 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>되돌리기</span>
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="다시 하기 (Ctrl+Y)"
            className="h-8 px-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextLocked = !spec.styleLocked;
            setSpec((p) => ({ ...p, styleLocked: nextLocked }));
            notify(
              nextLocked
                ? '🔒 스타일 잠금 켜짐: 다른 상품·유형으로 바꿔도 현재 색감과 글꼴이 유지됩니다.'
                : '스타일 잠금을 해제했습니다.'
            );
          }}
          className={`h-8 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition ${
            spec.styleLocked
              ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
              : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
          }`}
        >
          {spec.styleLocked ? (
            <Lock className="w-3.5 h-3.5 text-[#D97706]" />
          ) : (
            <Unlock className="w-3.5 h-3.5" />
          )}
          <span>{spec.styleLocked ? '스타일 잠금중' : '스타일 잠금'}</span>
        </button>
      </div>

      {/* 3. 단계 진행 인디케이터 (클릭 이동 가능) */}
      <div className="rounded-2xl bg-[#191F28] dark:bg-slate-900 text-white p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-black text-[#FACC15]">{currentStep.fullTitle}</span>
          <span className="font-mono font-bold text-slate-300">
            {curIdx + 1} / {steps.length}
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
            gap: '4px',
          }}
        >
          {steps.map((st, idx) => {
            const isCur = idx === curIdx;
            const isPast = idx < curIdx;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setActiveStepKey(st.key)}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-black truncate transition cursor-pointer ${
                  isCur
                    ? 'bg-[#E60012] text-white'
                    : isPast
                    ? 'bg-white/20 text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {idx + 1}.{st.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 현재 단계 본문 */}
      <div className="min-h-[320px]">
        {currentStep.key === 'type_design_color' && (
          <StorePopWizardStep1
            spec={spec}
            setSpec={setSpec}
            customTemplates={customTemplates}
            onToggleCustomMask={onToggleCustomMask}
            onOpenAiDesignCreator={onOpenAiDesignCreator}
            onUpdateCustomExplainCardStyle={onUpdateCustomExplainCardStyle}
            workingDeletedDesignIds={workingDeletedDesignIds}
            savedDeletedDesignIds={savedDeletedDesignIds}
            onDeleteDesignOption={onDeleteDesignOption}
            onSaveDesignListAsDefault={onSaveDesignListAsDefault}
            onRevertUnsavedDesignList={onRevertUnsavedDesignList}
            onFactoryRestoreDesigns={onFactoryRestoreDesigns}
            notify={notify}
          />
        )}

        {currentStep.key === 'model_spec_price' && (
          <StorePopWizardStep2
            spec={spec}
            setSpec={setSpec}
            modelQuery={modelQuery}
            setModelQuery={setModelQuery}
            searchHits={searchHits}
            applyCatalogToActiveMode={applyCatalogToActiveMode}
            pkgModelInput={pkgModelInput}
            setPkgModelInput={setPkgModelInput}
            handleAddPkgByModelAi={handleAddPkgByModelAi}
            handleFetchSingleOrDisplayAiCutout={handleFetchSingleOrDisplayAiCutout}
            handleFetchPkgItemAiCutout={handleFetchPkgItemAiCutout}
            aiCutoutBusyKey={aiCutoutBusyKey}
            selectedPkgItemId={selectedPkgItemId}
            adjustSelectedPkgItem={adjustSelectedPkgItem}
            setSelectedPkgItemId={setSelectedPkgItemId}
            setIsExcelModalOpen={setIsExcelModalOpen}
            notify={notify}
          />
        )}

        {currentStep.key === 'benefit_calc' && (
          <StorePopWizardStep3 spec={spec} setSpec={setSpec} notify={notify} />
        )}

        {currentStep.key === 'copy_font_freetext' && (
          <StorePopWizardStep4
            spec={spec}
            setSpec={setSpec}
            customTemplates={customTemplates}
            selectedFreeTextId={selectedFreeTextId}
            setSelectedFreeTextId={setSelectedFreeTextId}
            notify={notify}
          />
        )}

        {currentStep.key === 'paper_output' && (
          <StorePopWizardStep5
            spec={spec}
            setSpec={setSpec}
            customTemplates={customTemplates}
            queueCount={queueCount}
            isExporting={isExporting}
            onAddCurrentToQueue={onAddCurrentToQueue}
            onAddCustomSpecToQueue={onAddSpecToQueue}
            onPrintNow={onPrintNow}
            onDownloadPdf={onDownloadPdf}
            onDownloadPng={onDownloadPng}
            onOpenTvFullscreen={onOpenTvFullscreen}
            onDownloadTvMp4={onDownloadTvMp4}
            notify={notify}
          />
        )}
      </div>

      {/* 5. 하단 고정 단계 이동 버튼 ([← 이전 단계] / [다음 단계 →]) */}
      <div className="sticky bottom-0 z-20 pt-2 pb-1 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xs border-t border-[#E5E8EB] dark:border-slate-800 flex items-center gap-2">
        {curIdx > 0 && (
          <button
            type="button"
            onClick={() => setActiveStepKey(steps[curIdx - 1].key)}
            className="h-10 px-3.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>이전</span>
          </button>
        )}

        {curIdx < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setActiveStepKey(steps[curIdx + 1].key)}
            className="flex-1 h-10 px-4 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-black shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>
              다음 ({steps[curIdx + 1].shortTitle})
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveStepKey(steps[0].key)}
            className="flex-1 h-10 px-4 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>처음 1단계(유형·색상)로 이동</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default StorePopLeftSidebar;
