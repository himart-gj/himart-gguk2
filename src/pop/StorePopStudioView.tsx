import React from 'react';
import {
ArrowLeft,
ArrowLeftRight,
ChevronDown,
Download,
Eraser,
FileSpreadsheet,
FileText,
Film,
FlipHorizontal,
Layers,
Loader2,
Maximize2,
Minimize2,
Plus,
Printer,
RotateCcw,
SlidersHorizontal,
Tv,
Upload,
X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import { waitForPrintFontsAndPaint } from '../utils/highDpiPrintExport';
import { ViewportSafePopover } from '../components/ui/ViewportSafePopover';
import { parseDisplayCatalogFile } from './displayExcel';
import { DisplayCatalogEntry } from './displayTypes';
import {
consumeOpenStorePopHubRequest,
OPEN_STORE_POP_HUB_EVENT,
openPopTypeSelectModal,
} from './popModeSelector';
import {
applyCuttingBadgePatchWithScope,
buildCuttingSequentialPages,
COMPARE_CATEGORY_PRESETS,
createDefaultFourthCompareModel,
CUTTING_LAYER_LABELS,
CuttingLayerKey,
CuttingLayerOffset,
CuttingLayerZAction,
CuttingSheetGridKind,
Isp30CornerPreset,
resetCuttingBadgeTransform,
resolveCuttingBadgeMetrics,
SelectedCuttingLayerTarget,
shiftCuttingLayerOrder,
SOLUTION_EXP_PRESETS,
StorePopHubMenuId,
} from './storePopIspConfig';
import {
FreePopTextBox,
pickAiShuffledPalette,
PopInteriorMood,
sanitizeAndValidatePopPalette,
} from './storePopPaletteAndTypo';
import {
getAllowedFormatsForCategory,
getCategoryMeta,
getDesignsForPrimaryCategory,
getMergedDesignsForPrimaryCategory,
getWizardStepsForCategory,
PopWizardStepKey,
} from './storePopWizardConfig';
import StorePopHubLauncher from './StorePopHubLauncher';
import { EditableSpecSection } from './StorePopVectorParts';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import StorePopArtboard, { getArtboardNaturalDimensions } from './StorePopArtboard';
import { recalculateHybridComboTotals } from './storePopHybridConfig';
import {
  computeAutoMixedSetStageLayout,
  createDefaultMixedSetItem,
  recalculateMixedSetTotals,
} from './storePopMixedSetConfig';
import {
  formatManwonClean,
  resetGeneralSalesCalcDiscounts,
  smartParseToManwon,
} from './storePopSalesCalcEngine';
import {
  applyInlineEditToExplainBlocks,
  createInitialExplainModularBlocks,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import { syncSolutionWithModularBlocks } from './storePopExplainAiDirector';
import {
CUSTOM_TEMPLATES_CHANGED_EVENT,
getCachedCustomTemplates,
hydrateCustomTemplates,
updateCustomPopTemplate,
} from './storePopCustomTemplateEngine';
import StorePopAiDesignCreatorModal from './StorePopAiDesignCreatorModal';

import StorePopLeftSidebar from './StorePopLeftSidebar';
import {
applySmartThemeVariantTransition,
BuiltinVariantKind,
computeAutoPackageStageLayout,
createDefaultStorePopSpec,
  StorePopFormat,
  isValidHigherBasePrice,
  stripPriceTokensFromSpecText,
CustomExplainCanvasZone,
CustomExplainCardStyle,
CustomFieldRole,
CustomPopFieldZone,
CustomPopTemplateDef,
cutoutUploadedFile,
estimateApplianceBaseWidth,
FORBIDDEN_POP_RULES,
getActiveVariantForSpec,
getHubMenuForTpl,
HiddenVariantsMap,
loadHiddenBuiltinVariants,
loadSavedDeletedDesignIds,
PackageStageItem,
saveDeletedDesignIdsAsDefault,
saveHiddenBuiltinVariants,
STORE_POP_FORMAT_OPTIONS,
STORE_POP_MASTER_THEMES,
normalizePackageSubPeriod,
resolvePrimaryCategoryForSpec,
StorePopMasterKind,
StorePopSpec,
StudioCatalogItem,
SubVariantKind,
syncPackageSubAutoFields,
} from './storePopStudioConfig';
import {
exportStorePopTvMotionMp4,
TvVideoExportProgress,
} from './storePopTvVideoExporter';
const STUDIO_STATE_STORAGE_KEY = 'himart_store_pop_studio_state_v4';
const STUDIO_QUEUE_STORAGE_KEY = 'himart_store_pop_studio_queue_v4';
const STUDIO_EXCEL_CATALOG_KEY = 'himart_display_pop_catalog_v1';
const POP_SPLIT_PCT_KEY = 'himart_pop_split_pct_v1';
const DEFAULT_POP_SPLIT_PCT = 32;
export interface StorePopStudioViewProps {
backLabel?: string;
onBackToHome?: () => void;
}
function loadSavedPopSplitPct(): number {
if (typeof window === 'undefined') return DEFAULT_POP_SPLIT_PCT;
try {
const raw = Number(localStorage.getItem(POP_SPLIT_PCT_KEY));
if (Number.isFinite(raw) && raw >= 18 && raw <= 55) {
return Math.max(24, Math.round(raw * 10) / 10);
}
} catch {
}
return DEFAULT_POP_SPLIT_PCT;
}
const V120_CLEAN_PERIOD_MIGRATED_KEY = 'himart_store_pop_v120_clean_migrated';
const LEGACY_AUTO_PERIOD_PATTERN = /^\d{2}\.01\s*[—~-]\s*\d{2}\.(?:28|29|30|31)$/;
function normalizeVariant(raw: unknown): SubVariantKind {
if (
raw === 'A' ||
raw === 'B' ||
raw === 'C' ||
raw === 'D' ||
raw === 'E' ||
raw === 'F' ||
raw === 'G' ||
raw === 'H' ||
raw === 'I' ||
raw === 'J'
) {
return raw;
}
  if (typeof raw === 'string' && raw.startsWith('custom_')) return raw as `custom_${string}`;
return 'A';
}
function normalizeTpl(raw: unknown): StorePopMasterKind {
if (
raw === 'everyday' ||
raw === 'limited' ||
raw === 'package' ||
raw === 'display' ||
raw === 'dock_hand' ||
raw === 'compare_best3' ||
raw === 'edge_cutting' ||
raw === 'solution_exp' ||
raw === 'hybrid_combo' ||
raw === 'mixed_set'
) {
return raw;
}
return 'everyday';
}
function loadSavedSpec(): StorePopSpec {
const fallback = createDefaultStorePopSpec();
try {
const raw = localStorage.getItem(STUDIO_STATE_STORAGE_KEY);
if (raw) {
const parsed = JSON.parse(raw);
const nextTpl = normalizeTpl(parsed.tpl);
const alreadyMigrated = localStorage.getItem(V120_CLEAN_PERIOD_MIGRATED_KEY) === '1';
if (!alreadyMigrated) {
if (
parsed.single &&
typeof parsed.single.period === 'string' &&
LEGACY_AUTO_PERIOD_PATTERN.test(parsed.single.period.trim())
) {
parsed.single.period = '';
}
if (
parsed.pkg &&
typeof parsed.pkg.period === 'string' &&
LEGACY_AUTO_PERIOD_PATTERN.test(parsed.pkg.period.trim())
) {
parsed.pkg.period = '';
}
localStorage.setItem(V120_CLEAN_PERIOD_MIGRATED_KEY, '1');
}
const v121Key = 'himart_pop_v121_clean_compare_baseprice_v1';
const alreadyV121 = localStorage.getItem(v121Key) === '1';
if (!alreadyV121) {
if (Array.isArray(parsed.compare?.models)) {
parsed.compare.models = parsed.compare.models.map((m: any) => {
const bp = String(m?.basePriceText || '').trim();
const sp = String(m?.salePriceText || '').trim();
const isLegacyDefault = bp === '419만원' || bp === '469만원' || bp === '379만원';
return {
...m,
basePriceText: !isLegacyDefault && isValidHigherBasePrice(bp, sp) ? bp : '',
};
});
}
if (parsed.colorConfig && !(parsed.colorConfig.manualSlots && Object.keys(parsed.colorConfig.manualSlots).length > 0)) {
parsed.colorConfig = sanitizeAndValidatePopPalette({ ...fallback.colorConfig, ...parsed.colorConfig });
}
localStorage.setItem(v121Key, '1');
}
const v122Key = 'himart_pop_v122_modular_explain_v1';
if (!localStorage.getItem(v122Key)) {
parsed.solution = fallback.solution;
localStorage.setItem(v122Key, '1');
}
return {
...fallback,
...parsed,
hubMenu: parsed.hubMenu || getHubMenuForTpl(nextTpl),
tpl: nextTpl,
everydayVariant: normalizeVariant(parsed.everydayVariant),
limitedVariant: normalizeVariant(parsed.limitedVariant || 'B'),
packageVariant: normalizeVariant(parsed.packageVariant),
displayVariant: normalizeVariant(parsed.displayVariant || 'C'),
dockHandVariant: normalizeVariant(parsed.dockHandVariant),
compareVariant: normalizeVariant(parsed.compareVariant),
cuttingVariant: normalizeVariant(parsed.cuttingVariant),
solutionVariant: normalizeVariant(parsed.solutionVariant),
hybridVariant: normalizeVariant(parsed.hybridVariant),
mixedSetVariant: normalizeVariant(parsed.mixedSetVariant),
colorConfig: { ...fallback.colorConfig, ...(parsed.colorConfig || {}) },
typoConfig: { ...fallback.typoConfig, ...(parsed.typoConfig || {}) },
salesCalc: { ...fallback.salesCalc, ...(parsed.salesCalc || {}) },
store: { ...fallback.store, ...(parsed.store || {}) },
signature: { ...fallback.signature, ...(parsed.signature || {}) },
single: { ...fallback.single, ...(parsed.single || {}) },
display: { ...fallback.display, ...(parsed.display || {}) },
dockHand: { ...fallback.dockHand, ...(parsed.dockHand || {}) },
compare: {
...fallback.compare,
...(parsed.compare || {}),
specRowLabels:
Array.isArray(parsed.compare?.specRowLabels) &&
parsed.compare.specRowLabels.length === 5
? parsed.compare.specRowLabels
: fallback.compare.specRowLabels,
models: (
Array.isArray(parsed.compare?.models) && parsed.compare.models.length >= 3
? parsed.compare.models.length >= 4
? parsed.compare.models.slice(0, 4)
: [...parsed.compare.models, createDefaultFourthCompareModel()]
: fallback.compare.models
).map((m: any) => ({
...m,
basePriceText: isValidHigherBasePrice(m?.basePriceText, m?.salePriceText)
? m.basePriceText
: '',
})),
},
cutting: {
...fallback.cutting,
...(parsed.cutting || {}),
badges:
Array.isArray(parsed.cutting?.badges) && parsed.cutting.badges.length >= 1
? parsed.cutting.badges
: fallback.cutting.badges,
},
solution: {
...fallback.solution,
...(parsed.solution || {}),
modularBlocks: Array.isArray(parsed.solution?.modularBlocks)
? sanitizeExplainModularBlocks(parsed.solution.modularBlocks)
: fallback.solution.modularBlocks,
},
hybrid: recalculateHybridComboTotals({
hybrid: {
...fallback.hybrid,
...(parsed.hybrid || {}),
items: Array.isArray(parsed.hybrid?.items) ? parsed.hybrid.items : fallback.hybrid.items,
},
instantDiscMan: parsed.salesCalc?.instantDiscMan,
multiSetDiscMan: parsed.salesCalc?.multiSetDiscMan,
extraPointMan: parsed.salesCalc?.extraPointMan,
autoTierCashback: parsed.salesCalc?.autoTierCashback,
manualCardCashbackMan: parsed.salesCalc?.manualCardCashbackMan,
generalCardType: parsed.salesCalc?.generalCardType,
hiPreedCounts: parsed.salesCalc?.hiPreedCounts,
includeAllCare50k: parsed.salesCalc?.includeAllCare50k,
}),
mixedSet: recalculateMixedSetTotals({
mixedSet: {
...fallback.mixedSet,
...(parsed.mixedSet || {}),
items: Array.isArray(parsed.mixedSet?.items) ? parsed.mixedSet.items : fallback.mixedSet.items,
},
instantDiscMan: parsed.salesCalc?.instantDiscMan,
multiSetDiscMan: parsed.salesCalc?.multiSetDiscMan,
extraPointMan: parsed.salesCalc?.extraPointMan,
autoTierCashback: parsed.salesCalc?.autoTierCashback,
manualCardCashbackMan: parsed.salesCalc?.manualCardCashbackMan,
customExtraDiscounts: parsed.salesCalc?.customExtraDiscounts,
generalCardType: parsed.salesCalc?.generalCardType,
hiPreedCounts: parsed.salesCalc?.hiPreedCounts,
includeAllCare50k: parsed.salesCalc?.includeAllCare50k,
preserveCustomCopy: true,
}),
pkg: syncPackageSubAutoFields({
...fallback.pkg,
...(parsed.pkg || {}),
          subMonths: `${normalizePackageSubPeriod(parsed.pkg?.subMonths, 60)}개월`,
items: Array.isArray(parsed.pkg?.items) ? parsed.pkg.items : [],
}),
};
}
} catch {
}
return fallback;
}
function loadSavedQueue(): StorePopSpec[] {
try {
const raw = localStorage.getItem(STUDIO_QUEUE_STORAGE_KEY);
if (raw) {
const arr = JSON.parse(raw);
if (Array.isArray(arr)) return arr;
}
} catch {
}
return [];
}
function loadSavedExcelCatalog(): DisplayCatalogEntry[] {
try {
const raw = localStorage.getItem(STUDIO_EXCEL_CATALOG_KEY);
if (raw) {
const arr = JSON.parse(raw);
if (Array.isArray(arr)) return arr;
}
} catch {
}
return [];
}
export const StorePopStudioView: React.FC<StorePopStudioViewProps> = () => {
const [spec, rawSetSpec] = useState<StorePopSpec>(() => loadSavedSpec());
const specRef = useRef<StorePopSpec>(spec);
specRef.current = spec;
const [undoStack, setUndoStack] = useState<StorePopSpec[]>([]);
const [redoStack, setRedoStack] = useState<StorePopSpec[]>([]);
const lastHistoryPushTsRef = useRef<number>(0);
const setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>> = useCallback((updater) => {
const prev = specRef.current;
const next = typeof updater === 'function' ? (updater as (p: StorePopSpec) => StorePopSpec)(prev) : updater;
if (next === prev) return;
specRef.current = next;
const now = Date.now();
if (now - lastHistoryPushTsRef.current > 550) {
setUndoStack((st) => [prev, ...st].slice(0, 35));
lastHistoryPushTsRef.current = now;
}
setRedoStack([]);
rawSetSpec(next);
}, []);
const handleUndo = useCallback(() => {
setUndoStack((prevUndo) => {
if (prevUndo.length === 0) return prevUndo;
const [target, ...rest] = prevUndo;
const cur = specRef.current;
specRef.current = target;
setRedoStack((r) => [cur, ...r].slice(0, 35));
rawSetSpec(target);
lastHistoryPushTsRef.current = 0;
return rest;
});
}, []);
const handleRedo = useCallback(() => {
setRedoStack((prevRedo) => {
if (prevRedo.length === 0) return prevRedo;
const [target, ...rest] = prevRedo;
const cur = specRef.current;
specRef.current = target;
setUndoStack((u) => [cur, ...u].slice(0, 35));
rawSetSpec(target);
lastHistoryPushTsRef.current = 0;
return rest;
});
}, []);
const [activeStepKey, setActiveStepKey] = useState<PopWizardStepKey>('type_design_color');
const [selectedFreeTextId, setSelectedFreeTextId] = useState<string | null>(null);
const [selectedCuttingTarget, setSelectedCuttingTarget] =
  useState<SelectedCuttingLayerTarget | null>({ badgeIndex: 0, layer: 'main' });
const [queue, setQueue] = useState<StorePopSpec[]>(() => loadSavedQueue());
const [editingQueueId, setEditingQueueId] = useState<string | null>(null);
const [excelCatalog, setExcelCatalog] = useState<DisplayCatalogEntry[]>(() =>
loadSavedExcelCatalog()
);
const [customTemplates, setCustomTemplates] = useState<CustomPopTemplateDef[]>(() =>
getCachedCustomTemplates()
);
const [hiddenVariants, setHiddenVariants] = useState<HiddenVariantsMap>(() =>
loadHiddenBuiltinVariants()
);
const [savedDeletedDesignIds, setSavedDeletedDesignIds] = useState<string[]>(() =>
loadSavedDeletedDesignIds()
);
const [workingDeletedDesignIds, setWorkingDeletedDesignIds] = useState<string[]>(() =>
loadSavedDeletedDesignIds()
);
const [popSplitPct, setPopSplitPct] = useState<number>(() => loadSavedPopSplitPct());
const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
const [isSubMenuOpen, setIsSubMenuOpen] = useState<boolean>(false);
const [isHubOpen, setIsHubOpen] = useState<boolean>(() => {
consumeOpenStorePopHubRequest();
return false;
});
const [hubMood, setHubMood] = useState<PopInteriorMood>(() => spec.colorConfig?.mood || 'stone');
const [activeCornerRule, setActiveCornerRule] = useState<string | null>(null);
const [wizardTheme, setWizardTheme] = useState<StorePopMasterKind | null>(null);
const [isFormatModalOpen, setIsFormatModalOpen] = useState<boolean>(false);
const [isAiCreatorOpen, setIsAiCreatorOpen] = useState<boolean>(false);
const [selectedPkgItemId, setSelectedPkgItemId] = useState<string | null>(null);
const [modelQuery, setModelQuery] = useState<string>('');
const [pkgModelInput, setPkgModelInput] = useState<string>('');
const [showStoreCfg, setShowStoreCfg] = useState<boolean>(false);
const [aiCutoutBusyKey, setAiCutoutBusyKey] = useState<string | null>(null);
const [isExcelModalOpen, setIsExcelModalOpen] = useState<boolean>(false);
const [excelSearch, setExcelSearch] = useState<string>('');
const [isTvOpen, setIsTvOpen] = useState<boolean>(false);
const [tvPlaying, setTvPlaying] = useState<boolean>(true);
const [tvSlideIdx, setTvSlideIdx] = useState<number>(0);
const [toast, setToast] = useState<string | null>(null);
const [isExporting, setIsExporting] = useState<boolean>(false);
const [mp4Progress, setMp4Progress] = useState<TvVideoExportProgress | null>(null);
const [offscreenStageJob, setOffscreenStageJob] = useState<{
spec: StorePopSpec;
forceWide: boolean;
} | null>(null);
const [tvViewport, setTvViewport] = useState<{ w: number; h: number }>(() => ({
w: typeof window !== 'undefined' ? window.innerWidth : 1920,
h: typeof window !== 'undefined' ? window.innerHeight : 1080,
}));
const [previewScale, setPreviewScale] = useState<number>(0.54);
const [printTargets, setPrintTargets] = useState<StorePopSpec[]>([]);
const [showAllCuttingPagesGrid, setShowAllCuttingPagesGrid] = useState<boolean>(false);
const viewportRef = useRef<HTMLDivElement | null>(null);
const mp4StageWrapRef = useRef<HTMLDivElement | null>(null);
const studioGridRef = useRef<HTMLDivElement | null>(null);
const subMenuBtnRef = useRef<HTMLButtonElement | null>(null);
const splitDragRef = useRef<{ startX: number; origPct: number } | null>(null);
useEffect(() => {
const onOpenHub = () => {
consumeOpenStorePopHubRequest();
setIsHubOpen(false);
setActiveStepKey('type_design_color');
};
window.addEventListener(OPEN_STORE_POP_HUB_EVENT, onOpenHub);
return () => window.removeEventListener(OPEN_STORE_POP_HUB_EVENT, onOpenHub);
}, []);
useEffect(() => {
const onKeyDown = (e: KeyboardEvent) => {
const tag = (e.target as HTMLElement | null)?.tagName;
if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) {
return;
}
if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
e.preventDefault();
if (e.shiftKey) {
handleRedo();
} else {
handleUndo();
}
} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
e.preventDefault();
handleRedo();
}
};
window.addEventListener('keydown', onKeyDown);
return () => window.removeEventListener('keydown', onKeyDown);
}, [handleUndo, handleRedo]);
const activePrimaryCat = resolvePrimaryCategoryForSpec(spec);
const activeCatMeta = getCategoryMeta(activePrimaryCat);
useEffect(() => {
const myBackHandler = (): boolean => {
if (isTvOpen) {
setIsTvOpen(false);
return true;
}
if (isExcelModalOpen) {
setIsExcelModalOpen(false);
return true;
}
if (isFormatModalOpen) {
setIsFormatModalOpen(false);
return true;
}
if (wizardTheme !== null) {
setWizardTheme(null);
return true;
}
if (isSubMenuOpen) {
setIsSubMenuOpen(false);
return true;
}
if (isHubOpen) {
setIsHubOpen(false);
return true;
}
const steps = getWizardStepsForCategory(resolvePrimaryCategoryForSpec(spec));
const idx = steps.findIndex((s) => s.key === activeStepKey);
if (idx > 0) {
setActiveStepKey(steps[idx - 1].key);
return true;
}
return false;
};
(window as any).__subViewBackHandler = myBackHandler;
return () => {
if ((window as any).__subViewBackHandler === myBackHandler) {
(window as any).__subViewBackHandler = undefined;
}
};
}, [
isTvOpen,
isExcelModalOpen,
isFormatModalOpen,
wizardTheme,
isSubMenuOpen,
isHubOpen,
spec,
activeStepKey,
]);
const notify = useCallback((msg: string) => {
setToast(msg);
window.setTimeout(() => {
setToast((prev) => (prev === msg ? null : prev));
}, 3200);
}, []);
const handleDeleteDesignOption = useCallback(
(designId: string) => {
const cat = resolvePrimaryCategoryForSpec(spec);
const catDesigns = getMergedDesignsForPrimaryCategory(cat, customTemplates);
const visibleNow = catDesigns.filter((d) => !workingDeletedDesignIds.includes(d.id));
if (visibleNow.length <= 1) {
notify('이 유형에서 최소 1개의 시안은 남겨두어야 합니다.');
return;
}
const nextWorking = Array.from(new Set([...workingDeletedDesignIds, designId]));
setWorkingDeletedDesignIds(nextWorking);
const deletedTarget = catDesigns.find((d) => d.id === designId);
const curActiveVar = getActiveVariantForSpec(spec);
if (deletedTarget && spec.tpl === deletedTarget.tpl && curActiveVar === deletedTarget.variant) {
const remaining = catDesigns.filter((d) => !nextWorking.includes(d.id));
const fallbackOpt = remaining[0];
if (fallbackOpt) {
setSpec((prev) => {
const transitioned = applySmartThemeVariantTransition(
prev,
fallbackOpt.tpl,
fallbackOpt.variant,
prev.month
);
const allowedFmts = getAllowedFormatsForCategory(cat, fallbackOpt.tpl);
const nextFmt = allowedFmts.some((f) => f.id === transitioned.fmt)
? transitioned.fmt
: allowedFmts[0]?.id || 'A4';
return {
...transitioned,
primaryCategory: cat, fmt: nextFmt,
};
});
}
}
notify('시안을 목록에서 제외했습니다. [기본으로 저장] 시 고정되며, [AI로 새 시안 창조 → 보관함]에서 영구 삭제·재적용할 수 있습니다.');
},
[spec, customTemplates, workingDeletedDesignIds, notify, setSpec]
);
const handleUnhideDesignId = useCallback((designId: string) => {
const cleanId = designId.replace(/^custom::/, '');
const aliasId = `custom::${cleanId}`;
const keepFn = (x: string) => x !== designId && x !== cleanId && x !== aliasId;
setWorkingDeletedDesignIds((prev) => prev.filter(keepFn));
setSavedDeletedDesignIds((prev) => {
const next = prev.filter(keepFn);
saveDeletedDesignIdsAsDefault(next);
return next;
});
}, []);
const handleSaveDesignListAsDefault = useCallback(() => {
const persisted = saveDeletedDesignIdsAsDefault(workingDeletedDesignIds);
setSavedDeletedDesignIds(persisted);
setWorkingDeletedDesignIds(persisted);
notify('현재 시안 목록을 내 기본 구성으로 저장했습니다.');
}, [workingDeletedDesignIds, notify]);
const handleRevertUnsavedDesignList = useCallback(() => {
setWorkingDeletedDesignIds(savedDeletedDesignIds);
notify('저장 전 삭제한 시안을 이전 저장 상태로 복원했습니다.');
}, [savedDeletedDesignIds, notify]);
const handleFactoryRestoreDesigns = useCallback(
(onlyCurrentCategory = false) => {
if (onlyCurrentCategory) {
const catIds = new Set(
getMergedDesignsForPrimaryCategory(resolvePrimaryCategoryForSpec(spec), customTemplates).map((d) => d.id)
);
const nextList = savedDeletedDesignIds.filter((id) => !catIds.has(id));
const persisted = saveDeletedDesignIdsAsDefault(nextList);
setSavedDeletedDesignIds(persisted);
setWorkingDeletedDesignIds(persisted);
notify('현재 유형의 모든 기본·신규 시안을 초기 상태로 복원했습니다.');
return;
}
saveDeletedDesignIdsAsDefault([]);
setSavedDeletedDesignIds([]);
setWorkingDeletedDesignIds([]);
const emptyHidden: HiddenVariantsMap = {
everyday: [],
limited: [],
package: [],
display: [],
dock_hand: [],
compare_best3: [],
edge_cutting: [],
solution_exp: [],
hybrid_combo: [],
mixed_set: [],
};
saveHiddenBuiltinVariants(emptyHidden);
setHiddenVariants(emptyHidden);
notify('모든 기본 시안과 신규 파격 시안 전체를 초기 상태로 되살렸습니다.');
},
[spec, customTemplates, savedDeletedDesignIds, notify]
);
const updatePopSplitPct = useCallback((nextRaw: number) => {
const clamped = Math.max(24, Math.min(55, Math.round(nextRaw * 10) / 10));
setPopSplitPct(clamped);
try {
localStorage.setItem(POP_SPLIT_PCT_KEY, String(clamped));
} catch {
}
}, []);
const handlePopSplitDown = (e: React.PointerEvent<HTMLDivElement>) => {
e.preventDefault();
try {
e.currentTarget.setPointerCapture(e.pointerId);
} catch {
}
splitDragRef.current = {
startX: e.clientX, origPct: popSplitPct,
};
setIsDraggingSplit(true);
};
const handlePopSplitMove = (e: React.PointerEvent<HTMLDivElement>) => {
const ds = splitDragRef.current;
const gridEl = studioGridRef.current;
if (!ds || !gridEl) return;
const totalW = gridEl.getBoundingClientRect().width;
if (totalW <= 0) return;
const deltaPct = ((e.clientX - ds.startX) / totalW) * 100;
updatePopSplitPct(ds.origPct + deltaPct);
};
const handlePopSplitUp = (e: React.PointerEvent<HTMLDivElement>) => {
if (!splitDragRef.current) return;
try {
e.currentTarget.releasePointerCapture(e.pointerId);
} catch {
}
splitDragRef.current = null;
setIsDraggingSplit(false);
};
useEffect(() => {
void hydrateCustomTemplates().then((list) => setCustomTemplates([...list]));
const syncCustom = () => {
setCustomTemplates([...getCachedCustomTemplates()]);
};
window.addEventListener(CUSTOM_TEMPLATES_CHANGED_EVENT, syncCustom);
return () => window.removeEventListener(CUSTOM_TEMPLATES_CHANGED_EVENT, syncCustom);
}, []);
useEffect(() => {
try {
localStorage.setItem(STUDIO_STATE_STORAGE_KEY, JSON.stringify(spec));
} catch {
}
}, [spec]);
useEffect(() => {
try {
localStorage.setItem(STUDIO_QUEUE_STORAGE_KEY, JSON.stringify(queue));
} catch {
}
}, [queue]);
const recalcScale = useCallback(() => {
const vp = viewportRef.current;
if (!vp) return;
const availW = Math.max(220, vp.clientWidth - 28);
const availH = Math.max(360, window.innerHeight - 195);
const { boardW: natW, boardH: natH } = getArtboardNaturalDimensions(spec);
const sc = Math.min(0.86, availW / natW, availH / natH);
setPreviewScale(Number(Math.max(0.22, sc).toFixed(4)));
}, [spec.fmt, spec.tpl, spec.compareVariant, spec.hybridVariant, spec.mixedSetVariant, isHubOpen]);
useEffect(() => {
recalcScale();
const ro =
typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => recalcScale()) : null;
if (ro && viewportRef.current) ro.observe(viewportRef.current);
window.addEventListener('resize', recalcScale);
return () => {
ro?.disconnect();
window.removeEventListener('resize', recalcScale);
};
}, [recalcScale, popSplitPct]);
useEffect(() => {
const onPaste = async (e: ClipboardEvent) => {
if (isAiCreatorOpen || isExcelModalOpen || isTvOpen) return;
const items = e.clipboardData?.items;
if (!items) return;
for (let i = 0; i < items.length; i++) {
if (items[i].type.startsWith('image/')) {
const file = items[i].getAsFile();
if (!file) continue;
e.preventDefault();
try {
const cut = await cutoutUploadedFile(file);
setSpec((prev) => {
if (prev.tpl === 'mixed_set') {
if (selectedPkgItemId && prev.mixedSet.items.some((it) => it.id === selectedPkgItemId)) {
return {
...prev,
mixedSet: {
...prev.mixedSet,
items: prev.mixedSet.items.map((it) =>
it.id === selectedPkgItemId
? {
...it,
customImg: cut.dataUrl,
baseW: estimateApplianceBaseWidth(it.cat || it.model, cut.aspect),
}
: it
),
},
};
}
const emptyIdx = prev.mixedSet.items.findIndex((it) => !it.customImg);
if (emptyIdx >= 0) {
return {
...prev,
mixedSet: {
...prev.mixedSet,
items: prev.mixedSet.items.map((it, idx) =>
idx === emptyIdx
? {
...it,
customImg: cut.dataUrl,
baseW: estimateApplianceBaseWidth(it.cat || it.model, cut.aspect),
}
: it
),
},
};
}
if (prev.mixedSet.items.length >= 6) return prev;
const nextType = prev.mixedSet.items.some((x) => x.purchaseType === 'general') ? 'sub' : 'general';
const added = [
...prev.mixedSet.items,
createDefaultMixedSetItem({
purchaseType: nextType,
cat: nextType === 'general' ? '일반구매 품목' : '구독 품목',
customImg: cut.dataUrl,
baseW: estimateApplianceBaseWidth('', cut.aspect),
z: prev.mixedSet.items.length + 1,
}),
];
return {
...prev,
mixedSet: {
...prev.mixedSet,
items: prev.mixedSet.freePlaced ? added : computeAutoMixedSetStageLayout(added),
},
};
}
if (prev.tpl === 'hybrid_combo') {
const firstIdx = prev.hybrid.items.findIndex((it) => !it.customImg);
const targetIdx = firstIdx >= 0 ? firstIdx : 0;
return {
...prev,
hybrid: {
...prev.hybrid,
items: prev.hybrid.items.map((it, idx) =>
idx === targetIdx ? { ...it, customImg: cut.dataUrl } : it
),
},
};
}
if (prev.tpl === 'display') {
return { ...prev, display: { ...prev.display, customImg: cut.dataUrl } };
}
if (prev.tpl === 'dock_hand') {
return {
...prev,
dockHand: { ...prev.dockHand, customImg: cut.dataUrl },
single: { ...prev.single, customImg: cut.dataUrl },
};
}
if (prev.tpl === 'package') {
if (selectedPkgItemId) {
return {
...prev,
pkg: {
...prev.pkg,
items: prev.pkg.items.map((it) =>
it.id === selectedPkgItemId
? {
...it,
customImg: cut.dataUrl,
baseW: estimateApplianceBaseWidth(it.cat || it.model, cut.aspect),
}
: it
),
},
};
}
if (prev.pkg.items.length >= 6) return prev;
const newId = 'pk_' + Date.now().toString(36);
const nextItems = [
...prev.pkg.items,
{
id: newId, cat: '품목명 입력', model: '', customImg: cut.dataUrl, cx: 0.5, by: 0.9, scale: 1,
baseW: estimateApplianceBaseWidth('', cut.aspect),
flip: false,
z: prev.pkg.items.length + 1,
subPeriod: normalizePackageSubPeriod(prev.pkg.subMonths, 60),
},
];
return {
...prev,
pkg: {
...prev.pkg,
items: prev.pkg.freePlaced
? nextItems
: computeAutoPackageStageLayout(nextItems),
},
};
}
return { ...prev, single: { ...prev.single, customImg: cut.dataUrl } };
});
notify('붙여넣은 사진(Ctrl+V)을 자동 누끼 처리하여 배치했습니다.');
} catch {
notify('붙여넣은 이미지를 처리하지 못했습니다.');
}
break;
}
}
};
window.addEventListener('paste', onPaste);
return () => window.removeEventListener('paste', onPaste);
}, [selectedPkgItemId, isAiCreatorOpen, isExcelModalOpen, isTvOpen, notify, setSpec]);
useEffect(() => {
if (!isTvOpen) return;
const onResize = () => {
setTvViewport({ w: window.innerWidth, h: window.innerHeight });
};
onResize();
window.addEventListener('resize', onResize);
return () => window.removeEventListener('resize', onResize);
}, [isTvOpen]);
useEffect(() => {
if (!isTvOpen || !tvPlaying) return;
const t = window.setInterval(() => {
setTvSlideIdx((prev) => prev + 1);
}, 6500);
return () => window.clearInterval(t);
}, [isTvOpen, tvPlaying]);
const complianceHits = useMemo(() => {
const found = new Set<string>();
const pool = [
spec.single.kicker,
spec.single.lead,
spec.single.headline,
spec.single.benefit,
spec.single.specs,
spec.display.badgeText,
spec.display.headline,
spec.display.benefit,
spec.dockHand.featureOneLine,
spec.dockHand.cardBenefitNote,
spec.dockHand.subPeriodNote,
spec.dockHand.topTargetKicker,
spec.dockHand.tileKeyword,
spec.dockHand.twoLineSubHeadline,
spec.dockHand.handSubNotice,
spec.pkg.title,
spec.pkg.subKicker,
spec.pkg.cardBenefitDesc,
spec.pkg.preedBenefitDesc,
spec.pkg.condNote,
spec.hybrid.kicker,
spec.hybrid.headline,
spec.hybrid.subLead,
spec.hybrid.generalBenefitLine,
spec.hybrid.subBenefitLine,
spec.hybrid.combinedSummaryNote,
spec.hybrid.condNote,
spec.mixedSet.kicker,
spec.mixedSet.title,
spec.mixedSet.subLead,
spec.mixedSet.generalBenefitDesc,
spec.mixedSet.subBenefitDesc,
spec.mixedSet.grandTotalBadgeLabel,
spec.mixedSet.grandTotalLabel,
spec.mixedSet.synergyBannerText,
spec.mixedSet.condNote,
spec.compare.boardTitle,
spec.compare.boardSubtitle,
spec.compare.bottomNotice,
...(spec.compare.models || []).flatMap((m) => [m.recommendTarget, m.recommendReason, m.summaryChips]),
...(spec.cutting.badges || []).flatMap((b) => [b.topKicker, b.categoryLabel, b.mainTitle, b.subCopy]),
spec.solution.topKicker,
spec.solution.mainHeadline,
spec.solution.subLead,
spec.solution.actionCallout,
...(spec.freeTextBoxes || []).map((b) => b.text),
];
for (const txt of pool) {
for (const rule of FORBIDDEN_POP_RULES) {
if (rule.re.test(String(txt || ''))) {
found.add(rule.label);
}
}
}
return Array.from(found);
}, [spec]);
const handleAutoFixCompliance = () => {
const sanitize = (s: string) => {
let out = String(s || '');
for (const r of FORBIDDEN_POP_RULES) {
out = out.replace(new RegExp(r.re.source, 'gi'), r.fix);
}
return out;
};
setSpec((prev) => ({
...prev,
single: {
...prev.single,
kicker: sanitize(prev.single.kicker),
lead: sanitize(prev.single.lead),
headline: sanitize(prev.single.headline),
benefit: sanitize(prev.single.benefit),
specs: sanitize(prev.single.specs),
},
display: {
...prev.display,
badgeText: sanitize(prev.display.badgeText),
headline: sanitize(prev.display.headline),
benefit: sanitize(prev.display.benefit),
},
dockHand: {
...prev.dockHand,
featureOneLine: sanitize(prev.dockHand.featureOneLine),
cardBenefitNote: sanitize(prev.dockHand.cardBenefitNote),
subPeriodNote: sanitize(prev.dockHand.subPeriodNote),
topTargetKicker: sanitize(prev.dockHand.topTargetKicker),
tileKeyword: sanitize(prev.dockHand.tileKeyword),
twoLineSubHeadline: sanitize(prev.dockHand.twoLineSubHeadline),
handSubNotice: sanitize(prev.dockHand.handSubNotice),
},
pkg: {
...prev.pkg,
title: sanitize(prev.pkg.title),
subKicker: sanitize(prev.pkg.subKicker),
cardBenefitDesc: sanitize(prev.pkg.cardBenefitDesc),
preedBenefitDesc: sanitize(prev.pkg.preedBenefitDesc),
condNote: sanitize(prev.pkg.condNote),
},
hybrid: {
...prev.hybrid,
kicker: sanitize(prev.hybrid.kicker),
headline: sanitize(prev.hybrid.headline),
subLead: sanitize(prev.hybrid.subLead),
generalBenefitLine: sanitize(prev.hybrid.generalBenefitLine),
subBenefitLine: sanitize(prev.hybrid.subBenefitLine),
combinedSummaryNote: sanitize(prev.hybrid.combinedSummaryNote),
condNote: sanitize(prev.hybrid.condNote),
},
mixedSet: {
...prev.mixedSet,
kicker: sanitize(prev.mixedSet.kicker),
title: sanitize(prev.mixedSet.title),
subLead: sanitize(prev.mixedSet.subLead),
generalBenefitDesc: sanitize(prev.mixedSet.generalBenefitDesc),
subBenefitDesc: sanitize(prev.mixedSet.subBenefitDesc),
grandTotalBadgeLabel: sanitize(prev.mixedSet.grandTotalBadgeLabel),
grandTotalLabel: sanitize(prev.mixedSet.grandTotalLabel),
synergyBannerText: sanitize(prev.mixedSet.synergyBannerText),
condNote: sanitize(prev.mixedSet.condNote),
},
compare: {
...prev.compare,
boardTitle: sanitize(prev.compare.boardTitle),
boardSubtitle: sanitize(prev.compare.boardSubtitle),
bottomNotice: sanitize(prev.compare.bottomNotice),
models: prev.compare.models.map((m) => ({
...m,
recommendTarget: sanitize(m.recommendTarget),
recommendReason: sanitize(m.recommendReason),
summaryChips: sanitize(m.summaryChips),
})),
},
cutting: {
...prev.cutting,
badges: prev.cutting.badges.map((b) => ({
...b,
topKicker: sanitize(b.topKicker),
categoryLabel: sanitize(b.categoryLabel),
mainTitle: sanitize(b.mainTitle),
subCopy: sanitize(b.subCopy),
})) as typeof prev.cutting.badges,
},
solution: {
...prev.solution,
topKicker: sanitize(prev.solution.topKicker),
mainHeadline: sanitize(prev.solution.mainHeadline),
subLead: sanitize(prev.solution.subLead),
actionCallout: sanitize(prev.solution.actionCallout),
},
freeTextBoxes: (prev.freeTextBoxes || []).map((b) => ({
...b,
text: sanitize(b.text),
})),
}));
notify('모든 POP 템플릿과 자유 텍스트의 금지 표현을 표준 문구로 일괄 교정했습니다.');
};
const searchHits = useMemo(() => {
const q = modelQuery.trim().toUpperCase();
if (q.length < 2 || excelCatalog.length === 0) return [];
const results: StudioCatalogItem[] = [];
for (const ex of excelCatalog) {
if (
        `${ex.modelName} ${ex.brand} ${ex.category} ${ex.specLine}`
.toUpperCase()
.includes(q)
) {
const effSale = ex.salePrice || ex.finalBenefitPrice || 0;
results.push({
m: ex.modelName,
b: ex.brand || '',
c: ex.category, s: ex.specLine,
p: ex.listPrice > 0 ? String(Math.round((ex.listPrice / 10000) * 10) / 10) : '',
f: effSale > 0 ? String(Math.round((effSale / 10000) * 10) / 10) : '',
bn: '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)', pt: ex.specLine,
});
if (results.length >= 8) break;
}
}
return results;
}, [modelQuery, excelCatalog]);
const pkgSearchHits = useMemo(() => {
const q = pkgModelInput.trim().toUpperCase();
if (q.length < 2 || excelCatalog.length === 0) return [];
const out: StudioCatalogItem[] = [];
for (const ex of excelCatalog) {
      if (`${ex.modelName} ${ex.brand} ${ex.category}`.toUpperCase().includes(q)) {
out.push({
m: ex.modelName,
b: ex.brand || '',
c: ex.category, s: ex.specLine, p: '', f: '', bn: '', pt: ex.specLine,
});
if (out.length >= 8) break;
}
}
return out;
}, [pkgModelInput, excelCatalog]);
const handleFetchSingleOrDisplayAiCutout = useCallback(
async (target: 'single' | 'display', overrideCode?: string) => {
const code = String(
overrideCode ??
(target === 'display'
? spec.display.modelCode
: spec.tpl === 'dock_hand'
? spec.dockHand.modelCode || spec.single.modelCode
: spec.single.modelCode)
).trim();
if (code.length < 3) {
notify('모델코드를 3자리 이상 입력해 주세요.');
return;
}
setAiCutoutBusyKey(target);
      notify(`「${code.toUpperCase()}」 공식 실사 검색 및 배경 누끼 중...`);
try {
const res = await fetchModelCutoutWithAi(code);
setSpec((prev) => {
const cleanSpecs = stripPriceTokensFromSpecText(res.specs);
if (target === 'display') {
const prevDispCode = (prev.display.modelCode || '').trim().toUpperCase();
const nextDispCode = (res.modelCode || prev.display.modelCode || '').trim().toUpperCase();
const dispChanged = Boolean(prevDispCode && nextDispCode && prevDispCode !== nextDispCode);
return {
...prev,
display: {
...prev.display,
modelCode: res.modelCode || prev.display.modelCode,
brandCat: stripPriceTokensFromSpecText(res.brandCat) || prev.display.brandCat,
specs: cleanSpecs || stripPriceTokensFromSpecText(prev.display.specs),
customImg: res.cutoutDataUrl || prev.display.customImg,
listPrice:
!dispChanged && isValidHigherBasePrice(prev.display.listPrice, prev.display.displayPrice)
? prev.display.listPrice
: '',
},
};
}
const prevSCode = (prev.single.modelCode || '').trim().toUpperCase();
const nextSCode = (res.modelCode || prev.single.modelCode || '').trim().toUpperCase();
const singleChanged = Boolean(prevSCode && nextSCode && prevSCode !== nextSCode);
return {
...prev,
single: {
...prev.single,
modelCode: res.modelCode || prev.single.modelCode,
brandCat: stripPriceTokensFromSpecText(res.brandCat) || prev.single.brandCat,
specs: cleanSpecs || stripPriceTokensFromSpecText(prev.single.specs),
customImg: res.cutoutDataUrl || prev.single.customImg,
basePrice:
!singleChanged && isValidHigherBasePrice(prev.single.basePrice, prev.single.finalPrice)
? prev.single.basePrice
: '',
},
dockHand: {
...prev.dockHand,
modelCode: res.modelCode || prev.dockHand.modelCode,
brandCat: stripPriceTokensFromSpecText(res.brandCat) || prev.dockHand.brandCat,
specPills: cleanSpecs || stripPriceTokensFromSpecText(prev.dockHand.specPills),
customImg: res.cutoutDataUrl || prev.dockHand.customImg,
listPrice:
!singleChanged && isValidHigherBasePrice(prev.dockHand.listPrice, prev.dockHand.salePrice)
? prev.dockHand.listPrice
: '',
},
};
});
if (res.ok && res.cutoutDataUrl) {
          notify(`「${res.modelCode}」 실사 누끼 적용 완료!`);
} else {
notify(res.errorMessage || '실사 이미지를 찾지 못했습니다.');
}
} finally {
setAiCutoutBusyKey(null);
}
},
[spec.tpl, spec.display.modelCode, spec.dockHand.modelCode, spec.single.modelCode, notify, setSpec]
);
const handleAddPkgByModelAi = useCallback(
async (rawModel?: string, presetCat?: string) => {
const code = String(rawModel ?? pkgModelInput).trim().toUpperCase();
if (code.length < 2) {
notify('추가할 세트 모델코드를 입력해 주세요.');
return;
}
if (spec.pkg.items.length >= 6) {
notify('세트 무대에는 최대 6품목까지 배치할 수 있습니다.');
return;
}
setPkgModelInput('');
const newId = 'pk_' + Date.now().toString(36);
      const initBaseW = estimateApplianceBaseWidth(`${presetCat || ''} ${code}`);
const placeholderEntry: PackageStageItem = {
id: newId,
cat: presetCat || '품목 조회중...',
model: code, customImg: '', cx: 0.5, by: 0.9, scale: 1, baseW: initBaseW, flip: false,
z: spec.pkg.items.length + 1,
subPeriod: normalizePackageSubPeriod(spec.pkg.subMonths, 60),
};
setSpec((prev) => {
const nextItems = [...prev.pkg.items, placeholderEntry];
return {
...prev,
pkg: {
...prev.pkg,
items: prev.pkg.freePlaced ? nextItems : computeAutoPackageStageLayout(nextItems),
},
};
});
setSelectedPkgItemId(newId);
setAiCutoutBusyKey('pkg_add');
      notify(`「${code}」 세트 품목 실사 검색 및 누끼 중...`);
try {
const res = await fetchModelCutoutWithAi(code);
setSpec((prev) => {
const updated = prev.pkg.items.map((it) => {
if (it.id !== newId) return it;
return {
...it,
cat: presetCat || res.brandCat || res.productName || '세트 구성품',
model: res.modelCode || code,
customImg: res.cutoutDataUrl || it.customImg,
baseW: res.suggestedBaseW || it.baseW,
};
});
return {
...prev,
pkg: {
...prev.pkg,
items: prev.pkg.freePlaced ? updated : computeAutoPackageStageLayout(updated),
},
};
});
if (res.ok && res.cutoutDataUrl) {
          notify(`세트에 「${code}」 투명 누끼 실사를 배치했습니다.`);
} else {
notify(
res.errorMessage ||
              `「${code}」 품목을 추가했습니다. 사진을 올리거나 Ctrl+V로 붙여넣을 수 있습니다.`
);
}
} finally {
setAiCutoutBusyKey(null);
}
},
[pkgModelInput, spec.pkg.items.length, notify]
);
const handleFetchPkgItemAiCutout = useCallback(
async (itemId: string, modelCode: string) => {
const code = String(modelCode || '').trim().toUpperCase();
if (code.length < 3) {
notify('모델코드를 3자리 이상 입력해 주세요.');
return;
}
      setAiCutoutBusyKey(`pkg_${itemId}`);
      notify(`「${code}」 실사 누끼 추출 중...`);
try {
const res = await fetchModelCutoutWithAi(code);
setSpec((prev) => ({
...prev,
pkg: {
...prev.pkg,
items: prev.pkg.items.map((it) =>
it.id === itemId
? {
...it,
cat:
it.cat && it.cat !== '품목명 입력'
? it.cat
: res.brandCat || it.cat,
model: res.modelCode || code,
customImg: res.cutoutDataUrl || it.customImg,
baseW: res.suggestedBaseW || it.baseW,
}
: it
),
},
}));
if (res.ok && res.cutoutDataUrl) {
          notify(`「${code}」 실사 누끼가 업데이트되었습니다.`);
} else {
notify(res.errorMessage || '실사를 찾지 못했습니다.');
}
} finally {
setAiCutoutBusyKey(null);
}
},
[notify]
);
const applyCatalogToActiveMode = async (item: StudioCatalogItem) => {
setModelQuery('');
if (spec.tpl === 'mixed_set') {
setSpec((prev) => {
if (prev.mixedSet.items.length >= 6) return prev;
const newItem = createDefaultMixedSetItem({
purchaseType: 'general',
cat: [item.b, item.c].filter(Boolean).join(' ') || '추천 가전',
model: item.m,
brand: item.b || '',
specs: item.pt ? item.pt.replace(/·/g, ',') : '',
basePriceMan: item.p || '',
finalPriceMan: item.f || item.p || '',
});
const nextItems = computeAutoMixedSetStageLayout([...prev.mixedSet.items, newItem]);
return {
...prev,
mixedSet: recalculateMixedSetTotals({
mixedSet: {
...prev.mixedSet,
freePlaced: false,
items: nextItems,
},
instantDiscMan: prev.salesCalc.instantDiscMan,
multiSetDiscMan: prev.salesCalc.multiSetDiscMan,
extraPointMan: prev.salesCalc.extraPointMan,
autoTierCashback: prev.salesCalc.autoTierCashback,
manualCardCashbackMan: prev.salesCalc.manualCardCashbackMan,
customExtraDiscounts: prev.salesCalc.customExtraDiscounts,
generalCardType: prev.salesCalc.generalCardType,
hiPreedCounts: prev.salesCalc.hiPreedCounts,
includeAllCare50k: prev.salesCalc.includeAllCare50k,
}),
};
});
return;
}
if (spec.tpl === 'display') {
setSpec((prev) => ({
...prev,
display: {
...prev.display,
modelCode: item.m,
brandCat: [item.b, item.c, item.s].filter(Boolean).join(' · '),
specs: item.pt ? item.pt.replace(/·/g, ',') : prev.display.specs,
listPrice: item.p || prev.display.listPrice,
displayPrice: item.f || item.p || prev.display.displayPrice,
},
}));
await handleFetchSingleOrDisplayAiCutout('display', item.m);
} else {
setSpec((prev) => {
const mergedBrandCat = [item.b, item.c, item.s].filter(Boolean).join(' · ');
const mergedSpecs = item.pt ? item.pt.replace(/·/g, ',') : '';
return {
...prev,
single: {
...prev.single,
modelCode: item.m,
brandCat: mergedBrandCat,
specs: mergedSpecs || prev.single.specs,
basePrice: item.p || prev.single.basePrice,
finalPrice: item.f || item.p || prev.single.finalPrice,
benefit: item.bn || prev.single.benefit,
},
dockHand: {
...prev.dockHand,
modelCode: item.m,
brandCat: mergedBrandCat,
specPills: mergedSpecs || prev.dockHand.specPills,
listPrice: item.p || prev.dockHand.listPrice,
salePrice: item.f || item.p || prev.dockHand.salePrice,
cardBenefitNote: item.bn || prev.dockHand.cardBenefitNote,
},
};
});
await handleFetchSingleOrDisplayAiCutout('single', item.m);
}
};
const handleUpdatePkgTransform = useCallback(
(id: string, patch: Partial<PackageStageItem>) => {
setSpec((prev) => {
if (prev.tpl === 'mixed_set') {
return {
...prev,
mixedSet: {
...prev.mixedSet,
freePlaced: true,
items: prev.mixedSet.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
},
};
}
return {
...prev,
pkg: {
...prev.pkg,
freePlaced: true,
items: prev.pkg.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
},
};
});
},
[]
);
const handleUpdateCustomZoneRect = useCallback(
(tplId: string, role: CustomFieldRole, patch: Partial<CustomPopFieldZone>) => {
void updateCustomPopTemplate(tplId, (prev) => ({
...prev,
zones: prev.zones.map((z) => (z.role === role ? { ...z, ...patch } : z)),
}));
},
[]
);
const handleToggleCustomMask = useCallback((tplId: string, nextMask: boolean) => {
void updateCustomPopTemplate(tplId, (prev) => ({
...prev,
maskSampleText: nextMask,
}));
}, []);
const handleUpdateCustomExplainZone = useCallback(
(tplId: string, slotIndex: number, patch: Partial<CustomExplainCanvasZone>) => {
void updateCustomPopTemplate(tplId, (prev) => {
if (!prev.explainMeta) return prev;
const existing = prev.explainMeta.blockZones || [];
const hasSlot = existing.some((z) => z.slotIndex === slotIndex);
const nextZones: CustomExplainCanvasZone[] = hasSlot
? existing.map((z) => (z.slotIndex === slotIndex ? { ...z, ...patch } : z))
: [
...existing,
{
slotIndex,
x: 0.08,
y: 0.18,
w: 0.84,
h: 0.16,
rotateDeg: 0,
...patch,
},
];
return {
...prev,
explainMeta: {
...prev.explainMeta,
blockZones: nextZones,
},
};
});
},
[]
);
const handleUpdateCustomExplainCardStyle = useCallback(
(tplId: string, cardStyle: CustomExplainCardStyle) => {
void updateCustomPopTemplate(tplId, (prev) => {
if (!prev.explainMeta) return prev;
return {
...prev,
explainMeta: {
...prev.explainMeta,
defaultCardStyle: cardStyle,
blockZones: (prev.explainMeta.blockZones || []).map((z) => ({
...z,
cardStyle,
})),
},
};
});
},
[]
);
const handleHideBuiltinVariant = useCallback(
(kind: StorePopMasterKind, v: BuiltinVariantKind) => {
setHiddenVariants((prev) => {
const cur = prev[kind] || [];
if (cur.includes(v)) return prev;
const next: HiddenVariantsMap = {
...prev,
[kind]: [...cur, v],
};
saveHiddenBuiltinVariants(next);
return next;
});
},
[]
);
const handleRestoreBuiltinVariants = useCallback((kind: StorePopMasterKind) => {
setHiddenVariants((prev) => {
const next: HiddenVariantsMap = {
...prev,
[kind]: [],
};
saveHiddenBuiltinVariants(next);
return next;
});
}, []);
const adjustSelectedPkgItem = (
action: 'bigger' | 'smaller' | 'front' | 'back' | 'flip' | 'auto'
) => {
if (action === 'auto') {
setSpec((prev) =>
prev.tpl === 'mixed_set'
? {
...prev,
mixedSet: {
...prev.mixedSet,
freePlaced: false,
items: computeAutoMixedSetStageLayout(prev.mixedSet.items),
},
}
: {
...prev,
pkg: {
...prev.pkg,
freePlaced: false,
items: computeAutoPackageStageLayout(prev.pkg.items),
},
}
);
notify('세트 품목들을 실제 치수 비례대로 자동 정렬했습니다.');
return;
}
if (!selectedPkgItemId) return;
setSpec((prev) => {
if (prev.tpl === 'mixed_set') {
const maxZ = prev.mixedSet.items.reduce((acc, x) => Math.max(acc, x.z || 1), 1);
const minZ = prev.mixedSet.items.reduce((acc, x) => Math.min(acc, x.z || 1), 1);
return {
...prev,
mixedSet: {
...prev.mixedSet,
freePlaced: true,
items: prev.mixedSet.items.map((it) => {
if (it.id !== selectedPkgItemId) return it;
if (action === 'bigger') {
return {
...it,
scale: Math.min(2.35, Number(((it.scale || 1) * 1.12).toFixed(3))),
};
}
if (action === 'smaller') {
return {
...it,
scale: Math.max(0.42, Number(((it.scale || 1) * 0.89).toFixed(3))),
};
}
if (action === 'front') return { ...it, z: maxZ + 1 };
if (action === 'back') return { ...it, z: minZ - 1 };
if (action === 'flip') return { ...it, flip: !it.flip };
return it;
}),
},
};
}
const maxZ = prev.pkg.items.reduce((acc, x) => Math.max(acc, x.z || 1), 1);
const minZ = prev.pkg.items.reduce((acc, x) => Math.min(acc, x.z || 1), 1);
return {
...prev,
pkg: {
...prev.pkg,
freePlaced: true,
items: prev.pkg.items.map((it) => {
if (it.id !== selectedPkgItemId) return it;
if (action === 'bigger') {
return {
...it,
scale: Math.min(2.35, Number(((it.scale || 1) * 1.12).toFixed(3))),
};
}
if (action === 'smaller') {
return {
...it,
scale: Math.max(0.42, Number(((it.scale || 1) * 0.89).toFixed(3))),
};
}
if (action === 'front') return { ...it, z: maxZ + 1 };
if (action === 'back') return { ...it, z: minZ - 1 };
if (action === 'flip') return { ...it, flip: !it.flip };
return it;
}),
},
};
});
};
const handleInlineEdit = useCallback(
(section: EditableSpecSection, field: string, value: string) => {
setSpec((prev) => {
if (section === 'solution' && field.startsWith('block::')) {
const curBlocks = Array.isArray(prev.solution.modularBlocks)
? sanitizeExplainModularBlocks(prev.solution.modularBlocks)
: createInitialExplainModularBlocks();
const nextBlocks = applyInlineEditToExplainBlocks(curBlocks, field, value);
return {
...prev,
solution: syncSolutionWithModularBlocks(prev.solution, nextBlocks),
};
}
return {
...prev,
[section]: {
...prev[section],
[field]: value,
},
};
});
},
[]
);
const handleAddCustomSpecToQueue = useCallback(
(customSpec: StorePopSpec, msg?: string) => {
const clone: StorePopSpec = JSON.parse(JSON.stringify(customSpec));
clone.id = 'q_' + Date.now().toString(36);
setQueue((prev) => [...prev, clone]);
notify(msg || '인쇄 보관함에 시안을 추가했습니다.');
},
[notify]
);
const handleSelectHubMenu = useCallback(
(menuId: StorePopHubMenuId) => {
setActiveCornerRule(null);
setSpec((prev) => {
const nextColor = pickAiShuffledPalette(prev.colorConfig, hubMood);
if (menuId === 'showcase') {
const keepTpl =
prev.tpl === 'everyday' ||
prev.tpl === 'limited' ||
prev.tpl === 'display' ||
prev.tpl === 'package' ||
prev.tpl === 'mixed_set' ||
prev.tpl === 'hybrid_combo'
? prev.tpl
: 'everyday';
return {
...applySmartThemeVariantTransition(
prev,
keepTpl,
getActiveVariantForSpec({ ...prev, tpl: keepTpl }),
prev.month
),
hubMenu: 'showcase', colorConfig: nextColor,
};
}
const nextTpl: StorePopMasterKind = menuId;
const transitioned = applySmartThemeVariantTransition(
prev,
nextTpl,
getActiveVariantForSpec({ ...prev, tpl: nextTpl }),
prev.month
);
return {
...transitioned,
hubMenu: menuId, colorConfig: nextColor,
};
});
setIsHubOpen(false);
},
[hubMood]
);
const handleSelectIsp12Preset = useCallback(
(pr: Isp30CornerPreset) => {
setHubMood(pr.mood);
      setActiveCornerRule(`${pr.circleNum} ${pr.cornerName} 코너 합격 기준: ${pr.vmdRule}`);
setSpec((prev) => {
const transitioned = applySmartThemeVariantTransition(
prev,
pr.tpl,
pr.variant,
prev.month
);
const next: StorePopSpec = {
...transitioned,
hubMenu: pr.hubMenu,
fmt: pr.fmt as any,
colorConfig: pickAiShuffledPalette(prev.colorConfig, pr.mood),
};
if (pr.no === 1 || pr.no === 2) {
const fp = SOLUTION_EXP_PRESETS.find((x) => x.id === 'floor_wayfinding');
if (fp) next.solution = { ...next.solution, ...fp.patch };
} else if (pr.no === 10) {
const sp = SOLUTION_EXP_PRESETS.find((x) => x.id === 'slim_faucet');
if (sp) next.solution = { ...next.solution, ...sp.patch };
} else if (pr.no === 11) {
const mp = SOLUTION_EXP_PRESETS.find((x) => x.id === 'mobile_saving');
if (mp) next.solution = { ...next.solution, ...mp.patch };
} else if (pr.no === 12) {
const ep = SOLUTION_EXP_PRESETS.find((x) => x.id === 'live_stanbyme');
if (ep) next.solution = { ...next.solution, ...ep.patch };
} else if (pr.no === 6) {
const kp = COMPARE_CATEGORY_PRESETS.find((x) => x.id === 'kitchen_disposer_best3');
if (kp) next.compare = JSON.parse(JSON.stringify(kp.fields));
} else if (pr.no === 4) {
next.cutting = {
...next.cutting,
badges: next.cutting.badges.map((b, i) =>
i < 3
? {
...b,
rankNum: (i + 1) as 1 | 2 | 3,
categoryLabel: '전기압력밥솥',
                    mainTitle: `판매 ${i + 1}위`,
}
: b
) as any,
};
}
return next;
});
setIsHubOpen(false);
      notify(`${pr.circleNum} ${pr.cornerName} 코너 프리셋이 적용되었습니다!`);
},
[notify]
);
const handleClearProductInputs = () => {
const clean = createDefaultStorePopSpec();
setSelectedPkgItemId(null);
setSpec((prev) => ({
...prev,
salesCalc: resetGeneralSalesCalcDiscounts(
  {
    ...clean.salesCalc,
    calcMode: prev.salesCalc.calcMode,
  },
  prev.salesCalc.calcMode
),
single: {
...clean.single,
kicker: prev.single.kicker, period: prev.single.period, lead: prev.single.lead, headline: prev.single.headline,
},
display: {
...clean.display,
badgeText: prev.display.badgeText, conditionGrade: prev.display.conditionGrade, headline: prev.display.headline,
},
dockHand: {
...prev.dockHand,
modelCode: '',
brandCat: '',
specPills: '',
listPrice: '',
salePrice: '',
subMonthlyText: '',
customImg: '',
},
compare: {
...prev.compare,
models: prev.compare.models.map((m) => ({
...m,
modelCode: '',
basePriceText: '',
salePriceText: '',
subMonthlyText: '',
customImg: '',
})),
},
hybrid: recalculateHybridComboTotals({
hybrid: {
...clean.hybrid,
mode: prev.hybrid.mode,
kicker: prev.hybrid.kicker,
period: prev.hybrid.period,
headline: prev.hybrid.headline,
subLead: prev.hybrid.subLead,
generalZoneTitle: prev.hybrid.generalZoneTitle,
subZoneTitle: prev.hybrid.subZoneTitle,
items: prev.hybrid.items.map((it) => ({
...it,
cat: '',
model: '',
specs: '',
customImg: '',
basePriceMan: '',
finalPriceMan: '',
baseMonthlyWon: 0,
finalMonthlyWon: 0,
})),
},
}),
mixedSet: {
...clean.mixedSet,
kicker: prev.mixedSet.kicker,
period: prev.mixedSet.period,
title: prev.mixedSet.title,
subLead: prev.mixedSet.subLead,
items: [],
},
pkg: syncPackageSubAutoFields({
...clean.pkg,
saleMode: prev.pkg.saleMode,
        subMonths: `${normalizePackageSubPeriod(prev.pkg.subMonths, 60)}개월`,
period: prev.pkg.period, subKicker: prev.pkg.subKicker, title: prev.pkg.title,
}),
}));
notify('테마·디자인·문구는 유지하고 제품·가격 입력란만 깨끗하게 비웠습니다.');
};
const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
const file = e.target.files?.[0];
if (!file) return;
try {
const parsed = await parseDisplayCatalogFile(file);
setExcelCatalog(parsed);
try {
localStorage.setItem(STUDIO_EXCEL_CATALOG_KEY, JSON.stringify(parsed));
} catch {
}
      notify(`엑셀 재고·행사표 ${parsed.length}건을 불러왔습니다.`);
} catch {
notify('엑셀 파일을 읽는 중 오류가 발생했습니다.');
} finally {
e.target.value = '';
}
};
const alignTargetSpecWithActiveFormat = (
  item: StorePopSpec,
  activeFmt: StorePopFormat
): StorePopSpec => {
  if (item.fmt === activeFmt) return item;
  const itemIsCutting = item.tpl === 'edge_cutting';
  const activeIsCuttingFmt = activeFmt.startsWith('CUTTING_');
  let resolvedFmt: StorePopFormat = activeFmt;

  if (itemIsCutting && !activeIsCuttingFmt) {
    // 일반 포스터 규격(A3/A4 등)이 선택된 상태에서 커팅 아이템을 인쇄할 때 용지 크기(A3/A4)만 맞춤 동기화
    const grid = item.cutting?.sheetGrid || '6up';
    if (activeFmt === 'A3' || activeFmt === 'A3_LANDSCAPE') {
      resolvedFmt =
        grid === '1up'
          ? 'CUTTING_A3_1UP'
          : grid === '2up'
          ? 'CUTTING_A3_2UP'
          : grid === '4up'
          ? 'CUTTING_A3_4UP'
          : 'CUTTING_A3_6UP';
    } else if (activeFmt === 'A3_SPLIT_A4_2UP') {
      resolvedFmt = 'CUTTING_A3_SPLIT_A4_2UP';
    } else {
      resolvedFmt =
        grid === '1up'
          ? 'CUTTING_A4_1UP'
          : grid === '2up'
          ? 'CUTTING_A4_2UP'
          : grid === '4up'
          ? 'CUTTING_A4_4UP'
          : 'A4';
    }
  } else if (!itemIsCutting && activeIsCuttingFmt) {
    // 커팅 규격이 선택된 상태에서 일반 포스터 아이템을 인쇄할 때 대응하는 A3/A4 용지로 맞춤 동기화
    resolvedFmt =
      activeFmt === 'CUTTING_A3_1UP'
        ? 'A3_LANDSCAPE'
        : activeFmt === 'CUTTING_A3_SPLIT_A4_2UP'
        ? 'A3_SPLIT_A4_2UP'
        : activeFmt.startsWith('CUTTING_A3_')
        ? 'A3'
        : activeFmt === 'CUTTING_A4_1UP'
        ? 'A4_LANDSCAPE'
        : 'A4';
  }

  return {
    ...item,
    fmt: resolvedFmt,
  };
};

const expandSingleSpecForSequentialPrint = (item: StorePopSpec): StorePopSpec[] => {
  if (item.tpl !== 'edge_cutting') return [item];
  const pages = buildCuttingSequentialPages(item.cutting, item.fmt);
  if (pages.length <= 1) return [item];
  return pages.map((pg) => ({
    ...item,
    id: `${item.id || 'cut'}_seq_${pg.pageIndex + 1}`,
    cutting: {
      ...item.cutting,
      fillMode: 'individual',
      previewPageIndex: 0,
      badges: pg.badges,
    },
  }));
};

const buildPrintTargetSpecs = (
  useQueue: boolean,
  forceActiveFmtForNativePrint = false
): StorePopSpec[] => {
  if (spec.fmt === 'A5_2UP') {
    if (spec.a5PairMode === 'pair_queue') {
      if (queue.length === 1) {
        return [queue[0], spec];
      }
      if (queue.length >= 2) {
        return queue;
      }
    } else if (useQueue && queue.length > 0) {
      const duped: StorePopSpec[] = [];
      for (const q of queue) {
        duped.push(q, q);
      }
      return duped;
    }
    return [spec, spec];
  }
  const rawTargets = useQueue && queue.length > 0 ? queue : [spec];
  const baseTargets = forceActiveFmtForNativePrint
    ? rawTargets.map((t) => alignTargetSpecWithActiveFormat(t, spec.fmt))
    : rawTargets;
  return baseTargets.flatMap((t) => expandSingleSpecForSequentialPrint(t));
};
const mountOffscreenBoard = async (
targetSpec: StorePopSpec,
forceWide: boolean
): Promise<HTMLElement> => {
setOffscreenStageJob({ spec: targetSpec, forceWide });
await new Promise((r) => window.setTimeout(r, 130));
const board = mp4StageWrapRef.current?.querySelector(
'.store-pop-artboard'
) as HTMLElement | null;
if (!board) {
throw new Error('오프스크린 아트보드 마운트에 실패했습니다.');
}
await waitForPrintFontsAndPaint(board);
return board;
};
const triggerNativePrint = async (useQueue = false) => {
const list = buildPrintTargetSpecs(useQueue, true);
setPrintTargets(list);
await new Promise((r) => window.setTimeout(r, 140));
const mount = document.getElementById('store-pop-print-mount');
await waitForPrintFontsAndPaint(mount);
window.print();
};
const exportStudioPdf = async (useQueue = false) => {
const list = buildPrintTargetSpecs(useQueue, true);
setIsExporting(true);
try {
const resolveExportSpecLabel = (s: StorePopSpec): string =>
(s.tpl === 'mixed_set'
? s.mixedSet.title || s.mixedSet.items?.[0]?.model
: s.tpl === 'hybrid_combo'
? s.hybrid.items?.[0]?.model || s.hybrid.headline
: s.tpl === 'package'
? s.pkg.title
: s.tpl === 'compare_best3'
? s.compare.boardTitle
: s.tpl === 'edge_cutting'
? s.cutting.badges?.[0]?.mainTitle || '커팅시트'
: s.tpl === 'solution_exp'
? s.solution.mainHeadline
: s.tpl === 'dock_hand'
? s.dockHand.modelCode || s.dockHand.tileKeyword
: s.tpl === 'display'
? s.display.modelCode
: s.single.modelCode || s.single.headline) || '양식';
const label =
useQueue && queue.length >= 1
? `보관함통합_${queue.length}건`
: resolveExportSpecLabel(spec);
if (spec.fmt === 'TV_16_9') {
const tvPageW = 338.67;
const tvPageH = 190.5;
const pdf = new jsPDF({
orientation: 'landscape', unit: 'mm',
format: [tvPageW, tvPageH],
compress: true,
});
for (let i = 0; i < list.length; i++) {
if (i > 0) pdf.addPage([tvPageW, tvPageH], 'landscape');
const board = await mountOffscreenBoard(list[i], true);
const dataUrl = await toPng(board, {
width: 1280, height: 720,
pixelRatio: 3, // 3840 × 2160 (True 4K UHD)
quality: 1, cacheBust: true,
filter: (node) =>
!(node instanceof HTMLElement && node.classList.contains('no-print')),
});
pdf.addImage(dataUrl, 'PNG', 0, 0, tvPageW, tvPageH, undefined, 'FAST');
}
        pdf.save(`[매장POP_4K]_${spec.store.branchName}_TV16x9_${label}.pdf`);
notify(
useQueue && queue.length >= 1
            ? `보관함 ${list.length}건 4K UHD(3840×2160) 와이드 통합 PDF 저장이 완료되었습니다.`
: '4K UHD(3840×2160) 초고화질 와이드 PDF 저장이 완료되었습니다.'
);
return;
}
setPrintTargets(list);
await new Promise((r) => window.setTimeout(r, 180));
const mount = document.getElementById('store-pop-print-mount');
if (!mount) return;
const origCss = mount.style.cssText;
mount.style.cssText =
'display:block !important; position:fixed; left:-99999px; top:0; z-index:-1;';
try {
await waitForPrintFontsAndPaint(mount);
const sheets = Array.from(
mount.querySelectorAll('.studio-print-sheet')
) as HTMLElement[];
if (sheets.length === 0) {
return;
}
const readSheetGeometry = (el: HTMLElement) => {
const wMm = Number(el.dataset.sheetWMm) || 210;
const hMm = Number(el.dataset.sheetHMm) || 297;
const orient: 'landscape' | 'portrait' = wMm > hMm ? 'landscape' : 'portrait';
const isA3Sheet = Math.max(wMm, hMm) >= 380;
return { wMm, hMm, orient, pixelRatio: isA3Sheet ? 3.2 : 4.0 };
};
const firstGeo = readSheetGeometry(sheets[0]);
const pdf = new jsPDF({
orientation: firstGeo.orient,
unit: 'mm',
format: [firstGeo.wMm, firstGeo.hMm],
compress: true,
});
for (let i = 0; i < sheets.length; i++) {
const geo = readSheetGeometry(sheets[i]);
if (i > 0) pdf.addPage([geo.wMm, geo.hMm], geo.orient);
const curW = pdf.internal.pageSize.getWidth();
const curH = pdf.internal.pageSize.getHeight();
const dataUrl = await toPng(sheets[i], {
quality: 1, pixelRatio: geo.pixelRatio, cacheBust: true,
});
pdf.addImage(dataUrl, 'PNG', 0, 0, curW, curH, undefined, 'FAST');
}
        pdf.save(`[매장POP]_${spec.store.branchName}_${spec.fmt}_${label}.pdf`);
notify(
useQueue && queue.length >= 1
            ? `보관함 ${queue.length}건(${sheets.length}페이지) 초고해상도(400DPI급) 통합 PDF 저장이 완료되었습니다.`
: '초고해상도(400DPI급) 인쇄용 PDF 저장이 완료되었습니다.'
);
} finally {
mount.style.cssText = origCss;
}
} catch {
notify('PDF 생성 중 오류가 발생했습니다.');
} finally {
setOffscreenStageJob(null);
setIsExporting(false);
}
};
const exportSinglePng = async () => {
  setIsExporting(true);
  try {
    const targetWide = spec.fmt === 'TV_16_9';
    const expanded = expandSingleSpecForSequentialPrint(spec);
    const ratio = targetWide ? 3 : 4.2;
    const resSuffix = targetWide ? '4K_UHD' : '420DPI';

    for (let i = 0; i < expanded.length; i++) {
      const pageSpec = expanded[i];
      const { boardW, boardH } = getArtboardNaturalDimensions(
        pageSpec,
        targetWide ? true : undefined
      );
      const board = await mountOffscreenBoard(pageSpec, targetWide);
      const dataUrl = await toPng(board, {
        width: boardW,
        height: boardH,
        pixelRatio: ratio,
        quality: 1,
        cacheBust: true,
        filter: (node) => {
          if (node instanceof HTMLElement && node.classList.contains('no-print')) {
            return false;
          }
          return true;
        },
      });
      const label =
        (pageSpec.tpl === 'mixed_set'
          ? pageSpec.mixedSet.title || pageSpec.mixedSet.items?.[0]?.model
          : pageSpec.tpl === 'hybrid_combo'
          ? pageSpec.hybrid.items?.[0]?.model || pageSpec.hybrid.headline
          : pageSpec.tpl === 'package'
          ? pageSpec.pkg.title
          : pageSpec.tpl === 'compare_best3'
          ? pageSpec.compare.boardTitle
          : pageSpec.tpl === 'solution_exp'
          ? pageSpec.solution.mainHeadline
          : pageSpec.tpl === 'edge_cutting'
          ? pageSpec.cutting.badges?.[0]?.mainTitle || '커팅시트'
          : pageSpec.tpl === 'dock_hand'
          ? pageSpec.dockHand.modelCode || pageSpec.dockHand.tileKeyword
          : pageSpec.tpl === 'display'
          ? pageSpec.display.modelCode
          : pageSpec.single.modelCode) || '양식';
      const pageSuffix = expanded.length > 1 ? `_${i + 1}of${expanded.length}` : '';
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `[매장POP_${resSuffix}]_${spec.store.branchName}_${spec.month}월_${label}${pageSuffix}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (expanded.length > 1 && i < expanded.length - 1) {
        await new Promise((r) => window.setTimeout(r, 160));
      }
    }

    notify(
      expanded.length > 1
        ? `연속 커팅 ${expanded.length}장 초고해상도 PNG 이미지를 모두 저장했습니다!`
        : targetWide
        ? '85인치 대형 TV용 4K UHD(3840×2160) 무손실 PNG 이미지가 다운로드되었습니다.'
        : '초고해상도(3528×4990 · 420DPI급) PNG 이미지가 다운로드되었습니다.'
    );
  } catch {
    notify('PNG 이미지 저장에 실패했습니다.');
  } finally {
    setOffscreenStageJob(null);
    setIsExporting(false);
  }
};
const handleExportTvMotionMp4 = async (useQueue = true) => {
const targetList = useQueue && queue.length > 0 ? queue : [spec];
setIsExporting(true);
setMp4Progress({
phase: 'capturing', percent: 5, label: '85인치 대형 TV용 4K UHD(3840×2160) 모션 레이어 준비 중...',
});
try {
const mountSlideAndGetBoard = async (slideSpec: StorePopSpec): Promise<HTMLElement> => {
return mountOffscreenBoard(slideSpec, true);
};
const { blob, filename, resolutionLabel } = await exportStorePopTvMotionMp4({
specs: targetList,
mountSlideAndGetBoard,
onProgress: (p) => setMp4Progress(p),
});
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
document.body.removeChild(a);
window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
notify(
        `${resolutionLabel} 초고화질 모션 MP4 영상(${targetList.length}편)이 다운로드되었습니다!`
);
} catch {
notify('MP4 동영상 생성 중 오류가 발생했습니다.');
} finally {
setOffscreenStageJob(null);
setMp4Progress(null);
setIsExporting(false);
}
};
const isWideMode = spec.fmt === 'TV_16_9';
const { boardW: natW, boardH: natH } = getArtboardNaturalDimensions(spec);
const activeFmtShort =
STORE_POP_FORMAT_OPTIONS.find((f) => f.id === spec.fmt)?.shortLabel || spec.fmt;
const hasSavedQueue = queue.length > 0;
const MM_TO_CSS_PX = 96 / 25.4;

  const renderScaledArtboardInSafeBox = (
    boardW: number,
    boardH: number,
    innerWMm: number,
    innerHMm: number,
    artboardNode: React.ReactNode
  ) => {
    const innerWPx = innerWMm * MM_TO_CSS_PX;
    const innerHPx = innerHMm * MM_TO_CSS_PX;
    const fitScale = Math.min(innerWPx / boardW, innerHPx / boardH);
    const scaledWPx = boardW * fitScale;
    const scaledHPx = boardH * fitScale;
    return (
      <div
        className="studio-print-safe-frame"
        style={{
          width: `${scaledWPx.toFixed(2)}px`,
          height: `${scaledHPx.toFixed(2)}px`,
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <div
          className="studio-print-scale-box"
          style={{
            width: `${boardW}px`,
            height: `${boardH}px`,
            transform: `scale(${fitScale.toFixed(5)})`,
            transformOrigin: 'top left',
          }}
        >
          {artboardNode}
        </div>
      </div>
    );
  };

  const renderPrintSheetsForFormat = (
    targets: StorePopSpec[],
    fmt: StorePopFormat,
    keyPrefix = 'sh'
  ): React.ReactNode[] => {
    if (targets.length === 0) return [];

    // 1. ESL 도킹·손글씨 4-UP (A4 세로 210×297mm 내 외곽 5mm 프린터 하드웨어 안전여백 적용)
    if (fmt === 'ESL_DOCK_4UP') {
      const padded = [...targets];
      while (padded.length % 4 !== 0) {
        padded.push(padded[padded.length - 1]);
      }
      const quads: StorePopSpec[][] = [];
      for (let i = 0; i < padded.length; i += 4) {
        quads.push(padded.slice(i, i + 4));
      }
      const safePadMm = 5;
      const cellWMm = (210 - safePadMm * 2) / 2; // 100mm
      const cellHMm = (297 - safePadMm * 2) / 2; // 143.5mm
      return quads.map((qGroup, idx) => (
        <div
          key={`${keyPrefix}_esl_${idx}`}
          className="studio-print-sheet"
          data-sheet-w-mm="210"
          data-sheet-h-mm="297"
          style={{
            width: '210mm',
            height: '296.6mm',
            padding: `${safePadMm}mm`,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: '1fr 1fr',
            background: '#FFFFFF',
            overflow: 'hidden',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < quads.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < quads.length - 1 ? 'always' : 'auto',
          }}
        >
          {qGroup.map((cellSpec, cIdx) => (
            <div
              key={cIdx}
              style={{
                overflow: 'hidden',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRight: cIdx % 2 === 0 ? '0.3mm dashed #94A3B8' : 'none',
                borderBottom: cIdx < 2 ? '0.3mm dashed #94A3B8' : 'none',
              }}
            >
              {renderScaledArtboardInSafeBox(
                840,
                1188,
                cellWMm - 1.2,
                cellHMm - 1.2,
                <StorePopArtboard
                  spec={cellSpec}
                  customTemplates={customTemplates}
                  forceWide={false}
                />
              )}
            </div>
          ))}
        </div>
      ));
    }

    // 2. A4 가로형 / 커팅 A4 1-UP (297×210mm 내 상하좌우 5.5mm 프린터 하드웨어 안전여백 적용)
    if (fmt === 'A4_LANDSCAPE' || fmt === 'CUTTING_A4_1UP') {
      const safePadMm = 5.5;
      return targets.map((sp, idx) => {
        const landSpec: StorePopSpec = {
          ...sp,
          fmt: fmt === 'CUTTING_A4_1UP' ? 'CUTTING_A4_1UP' : 'A4_LANDSCAPE',
        };
        return (
          <div
            key={`${keyPrefix}_a4l_${idx}`}
            className="studio-print-sheet"
            data-sheet-w-mm="297"
            data-sheet-h-mm="210"
            style={{
              width: '297mm',
              height: '209.6mm',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxSizing: 'border-box',
              overflow: 'hidden',
              breakInside: 'avoid',
              pageBreakInside: 'avoid',
              breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
              pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
            }}
          >
            {renderScaledArtboardInSafeBox(
              1188,
              840,
              297 - safePadMm * 2,
              210 - safePadMm * 2,
              <StorePopArtboard spec={landSpec} customTemplates={customTemplates} />
            )}
          </div>
        );
      });
    }

    // 3. A3 가로형 / 커팅 A3 1-UP (420×297mm 내 상하좌우 5mm 프린터 하드웨어 안전여백 적용)
    if (fmt === 'A3_LANDSCAPE' || fmt === 'CUTTING_A3_1UP') {
      const safePadMm = 5;
      return targets.map((sp, idx) => {
        const landSpec: StorePopSpec = {
          ...sp,
          fmt: fmt === 'CUTTING_A3_1UP' ? 'CUTTING_A3_1UP' : 'A3_LANDSCAPE',
        };
        return (
          <div
            key={`${keyPrefix}_a3l_${idx}`}
            className="studio-print-sheet"
            data-sheet-w-mm="420"
            data-sheet-h-mm="297"
            style={{
              width: '420mm',
              height: '296.6mm',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxSizing: 'border-box',
              overflow: 'hidden',
              breakInside: 'avoid',
              pageBreakInside: 'avoid',
              breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
              pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
            }}
          >
            {renderScaledArtboardInSafeBox(
              1188,
              840,
              420 - safePadMm * 2,
              297 - safePadMm * 2,
              <StorePopArtboard spec={landSpec} customTemplates={customTemplates} />
            )}
          </div>
        );
      });
    }

    // 4. A3 가로 포스터 → A4 세로 2장 이어붙이기 분할 출력 (상하·외곽 5.5mm 안전여백 적용)
    if (fmt === 'A3_SPLIT_A4_2UP' || fmt === 'CUTTING_A3_SPLIT_A4_2UP') {
      const safePadMm = 5.5;
      const safeHalfWMm = 210 - safePadMm; // 외곽 5.5mm 확보, 중앙 접합부 정밀 맞물림
      const safeFullWMm = safeHalfWMm * 2;
      const safeFullHMm = 297 - safePadMm * 2;
      const fitScale = Math.min(
        (safeFullWMm * MM_TO_CSS_PX) / 1188,
        (safeFullHMm * MM_TO_CSS_PX) / 840
      );
      const scaledFullW = 1188 * fitScale;
      const scaledFullH = 840 * fitScale;
      const halfViewportW = scaledFullW / 2;

      const innerFmt: StorePopFormat =
        fmt === 'CUTTING_A3_SPLIT_A4_2UP' ? 'CUTTING_A3_1UP' : 'A3_LANDSCAPE';
      const splitPages: Array<{ sp: StorePopSpec; half: 'left' | 'right' }> = [];
      for (const sp of targets) {
        splitPages.push({ sp: { ...sp, fmt: innerFmt }, half: 'left' });
        splitPages.push({ sp: { ...sp, fmt: innerFmt }, half: 'right' });
      }
      return splitPages.map((pg, idx) => (
        <div
          key={`${keyPrefix}_a3sp_${idx}`}
          className="studio-print-sheet"
          data-sheet-w-mm="210"
          data-sheet-h-mm="297"
          style={{
            width: '210mm',
            height: '296.6mm',
            background: '#FFFFFF',
            overflow: 'hidden',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: pg.half === 'left' ? 'flex-end' : 'flex-start',
            paddingLeft: pg.half === 'left' ? `${safePadMm}mm` : '0mm',
            paddingRight: pg.half === 'right' ? `${safePadMm}mm` : '0mm',
            boxSizing: 'border-box',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < splitPages.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < splitPages.length - 1 ? 'always' : 'auto',
          }}
        >
          <div
            style={{
              width: `${halfViewportW.toFixed(2)}px`,
              height: `${scaledFullH.toFixed(2)}px`,
              overflow: 'hidden',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <div
              className="studio-print-scale-box"
              style={{
                position: 'absolute',
                top: 0,
                left: pg.half === 'right' ? `-${halfViewportW.toFixed(2)}px` : '0px',
                width: '1188px',
                height: '840px',
                transform: `scale(${fitScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard spec={pg.sp} customTemplates={customTemplates} />
            </div>
          </div>
        </div>
      ));
    }

    // 5. A5 쇼카드 2-UP (A4 가로 297×210mm 내 상하좌우 5mm 프린터 하드웨어 안전여백 적용)
    if (fmt === 'A5_2UP') {
      const padded = targets.length >= 2 ? targets : [targets[0], targets[0]];
      const pairs: Array<[StorePopSpec, StorePopSpec]> = [];
      for (let i = 0; i < padded.length; i += 2) {
        pairs.push([padded[i], padded[i + 1] || padded[0]]);
      }
      const safePadMm = 5;
      const cellWMm = (297 - safePadMm * 2) / 2; // 143.5mm
      const cellHMm = 210 - safePadMm * 2; // 200mm
      return pairs.map(([leftSp, rightSp], idx) => (
        <div
          key={`${keyPrefix}_a5_${idx}`}
          className="studio-print-sheet"
          data-sheet-w-mm="297"
          data-sheet-h-mm="210"
          style={{
            width: '297mm',
            height: '209.6mm',
            padding: `${safePadMm}mm`,
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: '#FFFFFF',
            overflow: 'hidden',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < pairs.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < pairs.length - 1 ? 'always' : 'auto',
          }}
        >
          <div
            style={{
              overflow: 'hidden',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {renderScaledArtboardInSafeBox(
              840,
              1188,
              cellWMm - 1.5,
              cellHMm,
              <StorePopArtboard
                spec={leftSp}
                customTemplates={customTemplates}
                forceWide={false}
              />
            )}
          </div>
          <div
            style={{
              overflow: 'hidden',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderLeft: '0.3mm dashed #9A9A9A',
            }}
          >
            {renderScaledArtboardInSafeBox(
              840,
              1188,
              cellWMm - 1.5,
              cellHMm,
              <StorePopArtboard
                spec={rightSp}
                customTemplates={customTemplates}
                forceWide={false}
              />
            )}
          </div>
        </div>
      ));
    }

    // 6. A3 세로형 / 커팅 A3 다분할 (297×420mm 내 상하좌우 5mm 프린터 하드웨어 안전여백 적용)
    if (
      fmt === 'A3' ||
      fmt === 'CUTTING_A3_2UP' ||
      fmt === 'CUTTING_A3_4UP' ||
      fmt === 'CUTTING_A3_6UP'
    ) {
      const safePadMm = 5;
      return targets.map((sp, idx) => (
        <div
          key={`${keyPrefix}_a3p_${idx}`}
          className="studio-print-sheet"
          data-sheet-w-mm="297"
          data-sheet-h-mm="420"
          style={{
            width: '297mm',
            height: '419.5mm',
            background: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            overflow: 'hidden',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
          }}
        >
          {renderScaledArtboardInSafeBox(
            840,
            1188,
            297 - safePadMm * 2,
            420 - safePadMm * 2,
            <StorePopArtboard
              spec={sp}
              customTemplates={customTemplates}
              forceWide={false}
            />
          )}
        </div>
      ));
    }

    // 7. 16:9 와이드 TV 슬라이드 인쇄 시 (A4 가로 중앙 정렬 + 안전여백)
    if (fmt === 'TV_16_9') {
      const safePadMm = 5.5;
      return targets.map((sp, idx) => (
        <div
          key={`${keyPrefix}_tv_${idx}`}
          className="studio-print-sheet"
          data-sheet-w-mm="297"
          data-sheet-h-mm="210"
          style={{
            width: '297mm',
            height: '209.6mm',
            background: '#0F172A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            overflow: 'hidden',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
          }}
        >
          {renderScaledArtboardInSafeBox(
            1280,
            720,
            297 - safePadMm * 2,
            210 - safePadMm * 2,
            <StorePopArtboard spec={sp} customTemplates={customTemplates} forceWide />
          )}
        </div>
      ));
    }

    // 8. 기본 A4 세로형 / 커팅 A4 다분할 (210×297mm 내 상하좌우 5.5mm 프린터 하드웨어 안전여백 적용)
    const safePadMm = 5.5;
    return targets.map((sp, idx) => (
      <div
        key={`${keyPrefix}_a4p_${idx}`}
        className="studio-print-sheet"
        data-sheet-w-mm="210"
        data-sheet-h-mm="297"
        style={{
          width: '210mm',
          height: '296.6mm',
          background: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          overflow: 'hidden',
          breakInside: 'avoid',
          pageBreakInside: 'avoid',
          breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
          pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
        }}
      >
        {renderScaledArtboardInSafeBox(
          840,
          1188,
          210 - safePadMm * 2,
          297 - safePadMm * 2,
          <StorePopArtboard spec={sp} customTemplates={customTemplates} forceWide={false} />
        )}
      </div>
    ));
  };

  const renderPrintSheets = (targets: StorePopSpec[]) => {
    if (targets.length === 0) return null;
    if (spec.fmt === 'A5_2UP' || spec.fmt === 'ESL_DOCK_4UP') {
      return renderPrintSheetsForFormat(targets, spec.fmt, 'batch');
    }
    const groups: Array<{ fmt: StorePopFormat; items: StorePopSpec[] }> = [];
    for (const sp of targets) {
      const itemFmt: StorePopFormat = sp.fmt || spec.fmt || 'A4';
      const prev = groups[groups.length - 1];
      if (prev && prev.fmt === itemFmt) {
        prev.items.push(sp);
      } else {
        groups.push({ fmt: itemFmt, items: [sp] });
      }
    }
    return groups.flatMap((grp, gIdx) =>
      renderPrintSheetsForFormat(grp.items, grp.fmt, `g${gIdx}`)
    );
  };

  const resolvedPrintPageSize =
    spec.fmt === 'A3' ||
    spec.fmt === 'CUTTING_A3_2UP' ||
    spec.fmt === 'CUTTING_A3_4UP' ||
    spec.fmt === 'CUTTING_A3_6UP'
      ? '297mm 420mm'
      : spec.fmt === 'A3_LANDSCAPE' || spec.fmt === 'CUTTING_A3_1UP'
      ? '420mm 297mm'
      : spec.fmt === 'A5_2UP' ||
        spec.fmt === 'A4_LANDSCAPE' ||
        spec.fmt === 'CUTTING_A4_1UP' ||
        spec.fmt === 'TV_16_9'
      ? '297mm 210mm'
      : '210mm 297mm';

  const pageCssRule = `
    @page {
      size: ${resolvedPrintPageSize};
      margin: 0mm !important;
    }
    @media print {
      @page {
        size: ${resolvedPrintPageSize};
        margin: 0mm !important;
      }
      html,
      body,
      #root,
      .app-shell-bg,
      .store-pop-studio-root {
        width: 100% !important;
        min-height: 0 !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        display: block !important;
        background: #FFFFFF !important;
        overflow: visible !important;
      }
      .no-print { display: none !important; }
      #store-pop-print-mount {
        display: block !important;
        position: static !important;
        width: 100% !important;
        height: auto !important;
        overflow: visible !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .studio-print-sheet {
        margin: 0 auto !important;
        box-sizing: border-box !important;
        break-inside: avoid !important;
        page-break-inside: avoid !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .store-pop-artboard img {
        filter: none !important;
        image-rendering: -webkit-optimize-contrast;
      }
      #store-pop-print-mount .cutting-print-no-filter {
        filter: none !important;
      }
      #store-pop-print-mount .cutting-print-grad-text {
        display: none !important;
      }
      #store-pop-print-mount svg,
      #store-pop-print-mount svg * {
        color-interpolation: sRGB !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }
  `;
const filteredExcelRows = useMemo(() => {
const q = excelSearch.trim().toUpperCase();
if (!q) return excelCatalog.slice(0, 60);
return excelCatalog
.filter((r) =>
        `${r.modelName} ${r.brand} ${r.category} ${r.specLine}`.toUpperCase().includes(q)
)
.slice(0, 80);
}, [excelCatalog, excelSearch]);
const tvSlides = queue.length > 0 ? queue : [spec];
const activeTvSpec = tvSlides[tvSlideIdx % tvSlides.length] || spec;
if (isHubOpen) {
return (
<>
<StorePopHubLauncher
branchName={spec.store.branchName}
selectedMood={hubMood}
queueCount={queue.length}
onChangeMood={(m) => setHubMood(m)}
onSelectHubMenu={handleSelectHubMenu}
onSelectIsp12Preset={handleSelectIsp12Preset}
onResumeCurrentEditor={() => setIsHubOpen(false)}
onSwitchPopType={() => openPopTypeSelectModal()}
/>
{toast && (
<div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#191F28] text-white text-xs font-extrabold shadow-2xl">
{toast}
</div>
)}
</>
);
}
return (
<div className="store-pop-studio-root min-h-screen bg-[#EDECE8] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100">
<style>{pageCssRule}</style>
<div className="no-print">
<header
style={{ top: 'var(--app-header-h, 0px)' }}
className="sticky z-30 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#D1D6DB] dark:border-slate-800 shadow-2xs"
>
<div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 py-2 flex items-center justify-between gap-1.5 sm:gap-2">
<div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
<span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-[#E60012] text-white text-[10.5px] font-black tracking-wide shrink-0">
POP STUDIO
</span>
<h1 className="text-xs sm:text-sm font-black tracking-tight whitespace-nowrap">
매장 시그니처 POP
</h1>
<button
type="button"
onClick={() => openPopTypeSelectModal()}
className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 text-[10.5px] sm:text-[11px] font-extrabold hover:bg-rose-100 transition cursor-pointer whitespace-nowrap shrink-0"
>
<ArrowLeftRight className="w-3 h-3 shrink-0" />
<span className="hidden min-[400px]:inline">구독·매장 전환</span>
<span className="min-[400px]:hidden">전환</span>
</button>
</div>
<div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
<button
ref={subMenuBtnRef}
type="button"
onClick={() => setIsSubMenuOpen((v) => !v)}
                className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${
                  isSubMenuOpen
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
>
{mp4Progress ? (
<Loader2 className="w-3.5 h-3.5 animate-spin text-[#7C3AED]" />
) : (
<SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
)}
<span>도구 메뉴</span>
<ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    isSubMenuOpen ? 'rotate-180' : ''
                  }`}
/>
</button>
<button
type="button"
disabled={isExporting}
onClick={() => void exportStudioPdf(hasSavedQueue)}
title={
hasSavedQueue
                    ? `보관함에 저장된 ${queue.length}건을 한 번에 PDF로 저장합니다`
: '현재 화면의 POP 시안을 PDF로 저장합니다'
}
className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold hover:border-[#191F28] cursor-pointer disabled:opacity-50 whitespace-nowrap"
>
<FileText className="w-3.5 h-3.5 shrink-0 text-[#1B64DA] dark:text-blue-400" />
                <span>{hasSavedQueue ? `PDF (${queue.length})` : 'PDF'}</span>
</button>
{hasSavedQueue && (
<button
type="button"
onClick={() => void triggerNativePrint(false)}
title={`보관함과 별개로 현재 화면의 시안 1장만 ${activeFmtShort} 규격으로 즉시 인쇄합니다`}
className="hidden md:inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] dark:border-rose-500/40 text-[#E60012] dark:text-rose-300 text-xs font-black hover:bg-rose-100 cursor-pointer whitespace-nowrap"
>
<Printer className="w-3.5 h-3.5 shrink-0" />
<span>현재 1장 ({activeFmtShort})</span>
</button>
)}
<button
type="button"
onClick={() => void triggerNativePrint(hasSavedQueue)}
title={
hasSavedQueue
                    ? `보관함에 저장된 ${queue.length}건 전체를 각 용지 규격대로 한 번에 인쇄합니다`
                    : `현재 시안을 ${activeFmtShort} 규격으로 인쇄합니다`
}
className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-black shadow-xs cursor-pointer whitespace-nowrap"
>
<Printer className="w-3.5 h-3.5 shrink-0" />
{hasSavedQueue ? (
<>
<span className="hidden sm:inline">
전체 인쇄 ({queue.length}건 · {activeFmtShort})
</span>
<span className="sm:hidden">인쇄({queue.length})</span>
</>
) : (
<>
<span className="hidden sm:inline">인쇄 ({activeFmtShort})</span>
<span className="sm:hidden">인쇄</span>
</>
)}
</button>
</div>
</div>
</header>
<ViewportSafePopover
isOpen={isSubMenuOpen}
onClose={() => setIsSubMenuOpen(false)}
anchorRef={subMenuBtnRef}
preferredWidth={312}
align="end"
className="rounded-2xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 shadow-2xl p-3 space-y-3 text-[#191F28] dark:text-slate-100"
>
<div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/80 border border-[#E5E8EB] dark:border-slate-800 p-2.5 space-y-2">
<div className="flex items-center justify-between gap-2 text-xs">
<span className="font-black text-[#191F28] dark:text-white">
입력칸 : 미리보기 비율
</span>
<span className="font-mono text-[11px] font-black text-[#1B64DA] dark:text-blue-400">
{Math.round(popSplitPct)} : {100 - Math.round(popSplitPct)}
</span>
</div>
<input
type="range"
min={24}
max={55}
step={1}
value={Math.round(popSplitPct)}
onChange={(e) => updatePopSplitPct(Number(e.target.value))}
className="w-full accent-[#E60012] cursor-pointer"
/>
<div className="grid grid-cols-4 gap-1">
{[
{ pct: 25, label: '25:75' },
{ pct: 32, label: '기본' },
{ pct: 38, label: '38:62' },
{ pct: 45, label: '45:55' },
].map((pr) => {
const active = Math.abs(popSplitPct - pr.pct) <= 1.5;
return (
<button
key={pr.pct}
type="button"
onClick={() => updatePopSplitPct(pr.pct)}
                    className={`py-1 rounded-lg text-[10.5px] font-black border cursor-pointer transition ${
                      active
                        ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                        : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700'
                    }`}
>
{pr.label}
</button>
);
})}
</div>
<p className="text-[10.5px] font-semibold text-[#6B7684] dark:text-slate-400 leading-snug">
화면 가운데 세로 구분선을 손가락·마우스로 직접 끌어서도 조절할 수 있습니다.
</p>
</div>
<div className="space-y-1">
<div className="px-1 text-[10.5px] font-black text-[#8B95A1] uppercase tracking-wider">
화면 송출 · 미디어 저장
</div>
{activeCatMeta.allowsTvVideoOutput && (
<>
<button
type="button"
onClick={() => {
setIsSubMenuOpen(false);
setIsTvOpen(true);
}}
className="w-full px-2.5 py-2 rounded-xl hover:bg-[#F2F4F6] dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer text-left"
>
<span className="inline-flex items-center gap-2">
<Tv className="w-4 h-4 text-[#191F28] dark:text-slate-200 shrink-0" />
<span>TV · 태블릿 전체화면 띄우기</span>
</span>
{hasSavedQueue && (
<span className="px-1.5 py-0.5 rounded bg-[#191F28] text-white text-[10px] font-black">
{queue.length}장 순환
</span>
)}
</button>
<button
type="button"
disabled={isExporting}
onClick={() => {
setIsSubMenuOpen(false);
void handleExportTvMotionMp4(true);
}}
className="w-full px-2.5 py-2 rounded-xl hover:bg-[#F3E8FF]/70 dark:hover:bg-purple-500/15 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer text-left disabled:opacity-50"
>
<span className="inline-flex items-center gap-2 text-[#6D28D9] dark:text-purple-300">
<Film className="w-4 h-4 shrink-0" />
<span>4K 초고화질 모션 MP4 저장</span>
</span>
<span className="px-1.5 py-0.5 rounded bg-[#7C3AED] text-white text-[10px] font-black">
                {hasSavedQueue ? `전체 ${queue.length}편` : '현재 1편'}
</span>
</button>
</>
)}
<button
type="button"
disabled={isExporting}
onClick={() => {
setIsSubMenuOpen(false);
void exportSinglePng();
}}
className="w-full px-2.5 py-2 rounded-xl hover:bg-[#F2F4F6] dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer text-left disabled:opacity-50"
>
<span className="inline-flex items-center gap-2">
<Download className="w-4 h-4 text-[#059669] shrink-0" />
<span>초고화질 PNG 저장 (4K·420DPI)</span>
</span>
</button>
</div>
<div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 space-y-1">
<button
type="button"
onClick={() => {
setIsSubMenuOpen(false);
setIsExcelModalOpen(true);
}}
className="w-full px-2.5 py-2 rounded-xl hover:bg-[#EFF6FF] dark:hover:bg-blue-500/15 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer text-left"
>
<span className="inline-flex items-center gap-2 text-[#1B64DA] dark:text-blue-300">
<FileSpreadsheet className="w-4 h-4 shrink-0" />
<span>엑셀 재고·행사표 업로드/검색</span>
</span>
{excelCatalog.length > 0 && (
<span className="px-1.5 py-0.5 rounded bg-[#1B64DA] text-white text-[10px] font-black">
{excelCatalog.length}건
</span>
)}
</button>
<button
type="button"
onClick={() => {
setIsSubMenuOpen(false);
handleClearProductInputs();
}}
className="w-full px-2.5 py-2 rounded-xl hover:bg-[#FFF1F2] dark:hover:bg-rose-500/15 flex items-center justify-between gap-2 text-xs font-extrabold text-[#E60012] dark:text-rose-300 cursor-pointer text-left"
>
<span className="inline-flex items-center gap-2">
<Eraser className="w-4 h-4 shrink-0" />
<span>제품·가격 입력칸 비우기</span>
</span>
</button>
{(workingDeletedDesignIds.length > 0 || savedDeletedDesignIds.length > 0) && (
<button
type="button"
onClick={() => {
setIsSubMenuOpen(false);
handleFactoryRestoreDesigns(false);
}}
className="w-full px-2.5 py-2 rounded-xl hover:bg-[#F2F4F6] dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-xs font-extrabold text-[#191F28] dark:text-slate-200 cursor-pointer text-left"
>
<span className="inline-flex items-center gap-2">
<RotateCcw className="w-4 h-4 text-[#1B64DA] shrink-0" />
<span>삭제·숨김 시안 되살리기</span>
</span>
<span className="px-1.5 py-0.5 rounded bg-[#E60012] text-white text-[10px] font-black">
{Math.max(workingDeletedDesignIds.length, savedDeletedDesignIds.length)}개 복원
</span>
</button>
)}
</div>
</ViewportSafePopover>
{activeCornerRule && (
<div className="bg-[#EFF6FF] dark:bg-blue-950/50 border-b border-[#93C5FD] dark:border-blue-800 px-4 py-1.5 flex items-center justify-between gap-2 text-xs font-extrabold text-[#1E3A8A] dark:text-blue-200">
<span>✓ {activeCornerRule}</span>
<button
type="button"
onClick={() => setActiveCornerRule(null)}
className="text-[11px] underline cursor-pointer shrink-0"
>
닫기
</button>
</div>
)}
{complianceHits.length > 0 && (
<div className="bg-[#FFF6E5] border-b-2 border-[#D97706] px-4 py-2 flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-[#78350F]">
<span>
표기 점검 알림: 매장 외부 노출 금지 표현이 감지되었습니다 ({complianceHits.join(', ')})
</span>
<button
type="button"
onClick={handleAutoFixCompliance}
className="px-2.5 py-1 rounded-lg bg-[#D97706] text-white font-extrabold cursor-pointer"
>
표준 문구로 즉시 교정
</button>
</div>
)}
<div
ref={studioGridRef}
          style={{ ['--pop-left-pct' as any]: `${popSplitPct}%` }}
className="max-w-[1680px] mx-auto grid grid-cols-1 min-[600px]:grid-cols-[minmax(285px,var(--pop-left-pct))_10px_minmax(0,1fr)] items-start"
>
<StorePopLeftSidebar
spec={spec}
setSpec={setSpec}
activeStepKey={activeStepKey}
setActiveStepKey={setActiveStepKey}
canUndo={undoStack.length > 0}
canRedo={redoStack.length > 0}
onUndo={handleUndo}
onRedo={handleRedo}
customTemplates={customTemplates}
onToggleCustomMask={handleToggleCustomMask}
onOpenAiDesignCreator={() => setIsAiCreatorOpen(true)}
onUpdateCustomExplainCardStyle={handleUpdateCustomExplainCardStyle}
excelCatalog={excelCatalog}
showStoreCfg={showStoreCfg}
setShowStoreCfg={setShowStoreCfg}
modelQuery={modelQuery}
setModelQuery={setModelQuery}
searchHits={searchHits}
applyCatalogToActiveMode={applyCatalogToActiveMode}
pkgModelInput={pkgModelInput}
setPkgModelInput={setPkgModelInput}
pkgSearchHits={pkgSearchHits}
handleAddPkgByModelAi={handleAddPkgByModelAi}
handleFetchSingleOrDisplayAiCutout={handleFetchSingleOrDisplayAiCutout}
handleFetchPkgItemAiCutout={handleFetchPkgItemAiCutout}
aiCutoutBusyKey={aiCutoutBusyKey}
selectedPkgItemId={selectedPkgItemId}
adjustSelectedPkgItem={adjustSelectedPkgItem}
setSelectedPkgItemId={setSelectedPkgItemId}
selectedFreeTextId={selectedFreeTextId}
setSelectedFreeTextId={setSelectedFreeTextId}
selectedCuttingTarget={selectedCuttingTarget}
setSelectedCuttingTarget={setSelectedCuttingTarget}
setIsExcelModalOpen={setIsExcelModalOpen}
onOpenDesignWizard={(kind) => setWizardTheme(kind)}
onOpenFormatModal={() => setIsFormatModalOpen(true)}
queueCount={queue.length}
isExporting={isExporting}
onAddCurrentToQueue={() => {
const clone: StorePopSpec = JSON.parse(JSON.stringify(spec));
clone.id = 'q_' + Date.now().toString(36);
setQueue((prev) => [...prev, clone]);
notify('보관함에 현재 POP를 담았습니다.');
}}
onAddSpecToQueue={handleAddCustomSpecToQueue}
onPrintNow={() => void triggerNativePrint(hasSavedQueue)}
onPrintCurrentOnly={() => void triggerNativePrint(false)}
onDownloadPdf={() => void exportStudioPdf(hasSavedQueue)}
onDownloadCurrentPdfOnly={() => void exportStudioPdf(false)}
onDownloadPng={() => void exportSinglePng()}
onOpenTvFullscreen={() => setIsTvOpen(true)}
onDownloadTvMp4={() => void handleExportTvMotionMp4(true)}
workingDeletedDesignIds={workingDeletedDesignIds}
savedDeletedDesignIds={savedDeletedDesignIds}
onDeleteDesignOption={handleDeleteDesignOption}
onSaveDesignListAsDefault={handleSaveDesignListAsDefault}
onRevertUnsavedDesignList={handleRevertUnsavedDesignList}
onFactoryRestoreDesigns={handleFactoryRestoreDesigns}
notify={notify}
/>
<div
role="separator"
aria-orientation="vertical"
aria-label="입력창과 미리보기 비율 조절"
title="좌우로 끌어 입력칸·미리보기 폭 조절 (더블클릭 시 기본 비율 복원)"
onPointerDown={handlePopSplitDown}
onPointerMove={handlePopSplitMove}
onPointerUp={handlePopSplitUp}
onPointerCancel={handlePopSplitUp}
onDoubleClick={() => updatePopSplitPct(DEFAULT_POP_SPLIT_PCT)}
            className={`hidden min-[600px]:flex self-stretch justify-center cursor-col-resize touch-none select-none border-r transition-colors ${
              isDraggingSplit
                ? 'bg-[#FFF1F2] dark:bg-rose-500/25 border-[#E60012]'
                : 'bg-[#E5E8EB]/65 dark:bg-slate-800/80 border-[#D1D6DB] dark:border-slate-800 hover:bg-[#EFF6FF] dark:hover:bg-blue-500/20'
            }`}
>
<div
style={{ top: 'calc(var(--app-header-h, 0px) + 230px)' }}
className="sticky h-14 flex items-center justify-center"
>
<span
                className={`w-1 h-11 rounded-full transition-colors ${
                  isDraggingSplit
                    ? 'bg-[#E60012]'
                    : 'bg-[#8B95A1] dark:bg-slate-500'
                }`}
/>
</div>
</div>
<div
style={{ top: 'calc(var(--app-header-h, 0px) + 49px)' }}
className="min-[600px]:sticky self-start flex flex-col min-w-0"
>
{(() => {
const allowedQuickFmts = getAllowedFormatsForCategory(activePrimaryCat, spec.tpl);
return (
<div className="bg-white/90 dark:bg-[#131C2E]/90 backdrop-blur-xs border-b border-[#D1D6DB] dark:border-slate-800 px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px]">
<div className="flex items-center gap-1.5 min-w-0">
<span className="px-2 py-0.5 rounded-md bg-[#191F28] dark:bg-blue-600 text-white font-black shrink-0">
{activeCatMeta.shortLabel}
</span>
<span className="font-extrabold text-[#4E5968] dark:text-slate-300 truncate">
출력 규격: <b className="text-[#E60012] dark:text-amber-300">{activeFmtShort}</b> ({natW}×{natH})
</span>
</div>
<div className="flex items-center gap-1 flex-wrap">
{allowedQuickFmts.map((f) => {
const isCurFmt = spec.fmt === f.id;
return (
<button
key={f.id}
type="button"
onClick={() => {
setSpec((prev) => {
const nextGrid: CuttingSheetGridKind =
f.id === 'CUTTING_A4_1UP' || f.id === 'CUTTING_A3_1UP' || f.id === 'CUTTING_A3_SPLIT_A4_2UP'
? '1up'
: f.id === 'CUTTING_A4_2UP' || f.id === 'CUTTING_A3_2UP'
? '2up'
: f.id === 'CUTTING_A4_4UP' || f.id === 'CUTTING_A3_4UP'
? '4up'
: f.id === 'CUTTING_A4_6UP' || f.id === 'CUTTING_A3_6UP'
? '6up'
: prev.cutting.sheetGrid;
return {
...prev,
fmt: f.id,
cutting: { ...prev.cutting, sheetGrid: nextGrid },
};
});
}}
className={`px-2 py-0.5 rounded-lg text-[10.5px] font-black border transition cursor-pointer ${
isCurFmt
? 'bg-[#E60012] text-white border-[#E60012]'
: 'bg-[#F8FAFC] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
}`}
>
{f.shortLabel}
</button>
);
})}
</div>
</div>
);
})()}
{(spec.tpl === 'package' || spec.tpl === 'mixed_set') && (
<div className="bg-[#191F28] text-white px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap text-xs">
<span className="font-bold text-slate-200">
제품 실사를 <b>터치로 끌어 위치 이동</b>하거나 우측 하단 <b>↘ 핸들</b>로 크기를 조절하세요.
</span>
<div className="flex items-center gap-1 flex-wrap">
<button
type="button"
onClick={() => adjustSelectedPkgItem('auto')}
className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-extrabold cursor-pointer"
>
<RotateCcw className="w-3 h-3" />
<span>자동 정렬</span>
</button>
<button
type="button"
disabled={!selectedPkgItemId}
onClick={() => adjustSelectedPkgItem('bigger')}
className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 font-bold cursor-pointer"
>
<Maximize2 className="w-3 h-3" />
<span>크게</span>
</button>
<button
type="button"
disabled={!selectedPkgItemId}
onClick={() => adjustSelectedPkgItem('smaller')}
className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 font-bold cursor-pointer"
>
<Minimize2 className="w-3 h-3" />
<span>작게</span>
</button>
<button
type="button"
disabled={!selectedPkgItemId}
onClick={() => adjustSelectedPkgItem('front')}
className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 font-bold cursor-pointer"
>
<Layers className="w-3 h-3" />
<span>맨앞</span>
</button>
<button
type="button"
disabled={!selectedPkgItemId}
onClick={() => adjustSelectedPkgItem('flip')}
className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 font-bold cursor-pointer"
>
<FlipHorizontal className="w-3 h-3" />
<span>반전</span>
</button>
</div>
</div>
)}
{spec.tpl === 'edge_cutting' && (() => {
  const cBadges = spec.cutting.badges || [];
  const selBIdx = Math.max(0, Math.min(selectedCuttingTarget?.badgeIndex ?? 0, Math.max(0, cBadges.length - 1)));
  const selLayer: CuttingLayerKey = selectedCuttingTarget?.layer ?? 'main';
  const curB = cBadges[selBIdx] || cBadges[0];
  const curM = resolveCuttingBadgeMetrics(curB, spec.cutting);
  const zIdx = curM.layerOrder.indexOf(selLayer);
  const isAllScope = spec.cutting.editScope === 'all';
  const runZ = (act: CuttingLayerZAction) => {
    const nextOrder = shiftCuttingLayerOrder(curM.layerOrder, selLayer, act);
    setSpec((prev) => ({
      ...prev,
      cutting: applyCuttingBadgePatchWithScope(prev.cutting, selBIdx, { layerOrder: nextOrder }),
    }));
  };
  const stepBadgeScale = (deltaPct: number) => {
    setSpec((prev) => ({
      ...prev,
      cutting: applyCuttingBadgePatchWithScope(prev.cutting, selBIdx, {
        scalePct: Math.max(55, Math.min(155, curM.scalePct + deltaPct)),
      }),
    }));
  };
  return (
    <div className="bg-[#191F28] text-white px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-xs border-b border-slate-800">
      <div className="flex items-center gap-1 flex-wrap">
        <span className="px-2 py-0.5 rounded-md bg-[#E60012] text-white text-[10.5px] font-black">
          #{selBIdx + 1}번 배지 ({curM.scalePct}%)
        </span>
        {(['main', 'topSub', 'bottomSub', 'decor'] as CuttingLayerKey[]).map((lk) => (
          <button
            key={lk}
            type="button"
            onClick={() => setSelectedCuttingTarget({ badgeIndex: selBIdx, layer: lk })}
            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${
              selLayer === lk
                ? 'bg-[#FACC15] text-[#111827]'
                : 'bg-white/10 hover:bg-white/20 text-slate-200'
            }`}
          >
            {CUTTING_LAYER_LABELS[lk]}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          disabled={zIdx >= 3}
          onClick={() => runZ('front')}
          className="px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-35 text-[10.5px] font-black cursor-pointer"
        >
          ⇈ 맨앞
        </button>
        <button
          type="button"
          disabled={zIdx >= 3}
          onClick={() => runZ('forward')}
          className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-[10.5px] font-bold cursor-pointer"
        >
          ↑ 앞
        </button>
        <button
          type="button"
          disabled={zIdx <= 0}
          onClick={() => runZ('backward')}
          className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-[10.5px] font-bold cursor-pointer"
        >
          ↓ 뒤
        </button>
        <button
          type="button"
          disabled={zIdx <= 0}
          onClick={() => runZ('back')}
          className="px-2 py-0.5 rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-35 text-[10.5px] font-black cursor-pointer"
        >
          ⇊ 맨뒤
        </button>
        <span className="mx-0.5 text-slate-600">|</span>
        <button
          type="button"
          onClick={() => stepBadgeScale(-8)}
          className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-black cursor-pointer"
          title="이 배지 작게"
        >
          작게 -
        </button>
        <button
          type="button"
          onClick={() => stepBadgeScale(8)}
          className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-black cursor-pointer"
          title="이 배지 크게"
        >
          크게 +
        </button>
        <button
          type="button"
          onClick={() =>
            setSpec((p) => ({
              ...p,
              cutting: { ...p.cutting, editScope: isAllScope ? 'slot' : 'all' },
            }))
          }
          className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
            isAllScope ? 'bg-[#E60012] text-white' : 'bg-[#1B64DA] text-white'
          }`}
        >
          {isAllScope ? '🔗 전체동시' : '🎯 개별조절'}
        </button>
        <button
          type="button"
          onClick={() => {
            setSpec((prev) => ({
              ...prev,
              cutting: {
                ...prev.cutting,
                badges: prev.cutting.badges.map((it, i) =>
                  i === selBIdx ? resetCuttingBadgeTransform(it) : it
                ),
              },
            }));
            notify(`#${selBIdx + 1}번 배지 위치·크기·순서를 초기화했습니다.`);
          }}
          className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer"
        >
          초기화
        </button>
      </div>
    </div>
  );
})()}
{(() => {
  const cutSeqPages =
    spec.tpl === 'edge_cutting'
      ? buildCuttingSequentialPages(spec.cutting, spec.fmt)
      : [];
  const hasMultiCutPages = cutSeqPages.length > 1;
  const curCutPageIdx = Math.min(
    Math.max(0, Number(spec.cutting.previewPageIndex) || 0),
    Math.max(0, cutSeqPages.length - 1)
  );

  return (
    <>
      {hasMultiCutPages && (
        <div className="bg-[#191F28] text-white px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap text-xs border-b border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-md bg-[#E60012] text-white text-[10.5px] font-black">
              ✂ 연속 {cutSeqPages.length}장 출력
            </span>
            {cutSeqPages.map((pg) => {
              const isCur = !showAllCuttingPagesGrid && curCutPageIdx === pg.pageIndex;
              return (
                <button
                  key={pg.pageIndex}
                  type="button"
                  onClick={() => {
                    setShowAllCuttingPagesGrid(false);
                    setSpec((prev) => ({
                      ...prev,
                      cutting: {
                        ...prev.cutting,
                        previewPageIndex: pg.pageIndex,
                      },
                    }));
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    isCur
                      ? 'bg-[#FACC15] text-[#111827]'
                      : 'bg-white/10 hover:bg-white/20 text-slate-200'
                  }`}
                >
                  {pg.pageIndex + 1}장 · {pg.pageSummary}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowAllCuttingPagesGrid((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer shrink-0 ${
              showAllCuttingPagesGrid
                ? 'bg-[#1B64DA] text-white border-[#60A5FA]'
                : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
            }`}
          >
            {showAllCuttingPagesGrid
              ? '1장씩 크게 보기'
              : `전체 ${cutSeqPages.length}장 한눈에 모아보기`}
          </button>
        </div>
      )}

      <div
        ref={viewportRef}
        className="flex-1 flex flex-col items-center justify-center p-3 sm:p-5 overflow-x-hidden"
      >
        {hasMultiCutPages && showAllCuttingPagesGrid ? (
          <div className="w-full grid grid-cols-1 xl:grid-cols-2 gap-4 place-items-center">
            {cutSeqPages.map((pg) => {
              const miniScale = Number((previewScale * 0.62).toFixed(4));
              const pageSpec: StorePopSpec = {
                ...spec,
                cutting: {
                  ...spec.cutting,
                  fillMode: 'individual',
                  previewPageIndex: 0,
                  badges: pg.badges,
                },
              };
              return (
                <div
                  key={pg.pageIndex}
                  onClick={() => {
                    setShowAllCuttingPagesGrid(false);
                    setSpec((prev) => ({
                      ...prev,
                      cutting: { ...prev.cutting, previewPageIndex: pg.pageIndex },
                    }));
                  }}
                  className="flex flex-col items-center gap-1.5 cursor-pointer group"
                >
                  <span className="px-2.5 py-0.5 rounded-full bg-[#191F28] text-[#FACC15] text-[11px] font-black">
                    {pg.pageIndex + 1} / {cutSeqPages.length}장 · {pg.pageSummary} (클릭해 크게 편집)
                  </span>
                  <div
                    style={{
                      width: `${Math.round(natW * miniScale)}px`,
                      height: `${Math.round(natH * miniScale)}px`,
                      position: 'relative',
                      boxShadow: '0 16px 40px rgba(0,0,0,0.20)',
                    }}
                  >
                    <div
                      style={{
                        transform: `scale(${miniScale})`,
                        transformOrigin: 'top left',
                        width: `${natW}px`,
                        height: `${natH}px`,
                      }}
                    >
                      <StorePopArtboard
                        spec={pageSpec}
                        customTemplates={customTemplates}
                        forceWide={isWideMode ? true : undefined}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              width: `${Math.round(natW * previewScale)}px`,
              height: `${Math.round(natH * previewScale)}px`,
              position: 'relative',
              boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
            }}
          >
            <div
              id="live-artboard-capture"
              style={{
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
                width: `${natW}px`,
                height: `${natH}px`,
              }}
            >
              <StorePopArtboard
                spec={spec}
                customTemplates={customTemplates}
                forceWide={isWideMode ? true : undefined}
                interactive
                selectedPkgItemId={selectedPkgItemId}
                selectedFreeTextId={selectedFreeTextId}
                selectedCuttingTarget={selectedCuttingTarget}
                onSelectPkgItem={setSelectedPkgItemId}
                onSelectCuttingTarget={setSelectedCuttingTarget}
                onUpdateCuttingLayerOffset={(
                  badgeIndex: number,
                  layer: CuttingLayerKey,
                  offset: CuttingLayerOffset
                ) => {
                  setSpec((prev) => {
                    const curItem = prev.cutting.badges[badgeIndex];
                    return {
                      ...prev,
                      cutting: applyCuttingBadgePatchWithScope(prev.cutting, badgeIndex, {
                        layerOffsets: {
                          ...(curItem?.layerOffsets || {}),
                          [layer]: offset,
                        },
                      }),
                    };
                  });
                }}
                onUpdateCuttingBadgeScale={(badgeIndex: number, nextBadgeScale: number) => {
                  setSpec((prev) => ({
                    ...prev,
                    cutting: applyCuttingBadgePatchWithScope(prev.cutting, badgeIndex, {
                      badgeScale: nextBadgeScale,
                    }),
                  }));
                }}
                onUpdatePkgItemTransform={handleUpdatePkgTransform}
                onSelectFreeText={setSelectedFreeTextId}
                onUpdateFreeTextBox={(boxId, patch: Partial<FreePopTextBox>) => {
                  setSpec((prev) => ({
                    ...prev,
                    freeTextBoxes: (prev.freeTextBoxes || []).map((b) =>
                      b.id === boxId ? { ...b, ...patch } : b
                    ),
                  }));
                }}
                onUpdateCustomZoneRect={handleUpdateCustomZoneRect}
                onUpdateCustomExplainZone={handleUpdateCustomExplainZone}
                onInlineEdit={handleInlineEdit}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
})()}
<div className="bg-white dark:bg-[#131C2E] border-t border-[#D1D6DB] dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-2 flex-wrap">
{editingQueueId && queue.some((q) => q.id === editingQueueId) && (
<button
type="button"
onClick={() => {
const updated: StorePopSpec = JSON.parse(JSON.stringify(spec));
updated.id = editingQueueId;
setQueue((prev) => prev.map((q) => (q.id === editingQueueId ? updated : q)));
notify('선택된 보관함 시안에 수정 내용을 덮어써서 업데이트했습니다.');
}}
className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] text-white text-xs font-black cursor-pointer shrink-0 shadow-2xs"
>
<span>✓ 선택 시안 덮어쓰기</span>
</button>
)}
<button
type="button"
onClick={() => {
const clone: StorePopSpec = JSON.parse(JSON.stringify(spec));
clone.id = 'q_' + Date.now().toString(36);
setQueue((prev) => [...prev, clone]);
setEditingQueueId(clone.id);
notify(
'보관함에 새 시안을 담았습니다. 상단 [전체 인쇄] · [PDF] 클릭 시 보관함 전체가 출력되며, [현재 1장]으로 단독 출력도 가능합니다.'
);
}}
className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#191F28] text-white text-xs font-extrabold cursor-pointer shrink-0"
>
<Plus className="w-3.5 h-3.5" />
<span>{editingQueueId && queue.some((q) => q.id === editingQueueId) ? `새로 추가 (${queue.length})` : `보관함 시안 담기 (${queue.length})`}</span>
</button>
<div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
{queue.length === 0 ? (
<span className="text-[11.5px] font-medium text-[#6B7684] dark:text-slate-400">
여러 시안을 담아두면 상단 <b>인쇄</b> · <b>PDF</b>{activeCatMeta.allowsTvVideoOutput ? <> · <b>도구 메뉴(MP4)</b></> : null} 클릭 시 전체 시안이 한 번에 처리됩니다.
</span>
) : (
<>
{queue.map((qItem, idx) => {
const vCode = getActiveVariantForSpec(qItem);
const vShort = vCode.startsWith('custom_') ? '커스텀' : vCode;
const qFmtLabel = STORE_POP_FORMAT_OPTIONS.find((f) => f.id === qItem.fmt)?.shortLabel || qItem.fmt;
const isEditingThis = Boolean(qItem.id && qItem.id === editingQueueId);
const title =
qItem.tpl === 'mixed_set'
                          ? `[혼합세트·${vShort}] ${qItem.mixedSet?.title || qItem.mixedSet?.items?.[0]?.cat || '세트'}`
: qItem.tpl === 'hybrid_combo'
                          ? `[일반vs구독·${vShort}] ${qItem.hybrid?.items?.[0]?.model || qItem.hybrid?.headline || '비교'}`
: qItem.tpl === 'dock_hand'
                          ? `[도크·${vShort}] ${qItem.dockHand?.modelCode || qItem.dockHand?.tileKeyword || '특가'}`
: qItem.tpl === 'compare_best3'
                          ? `[비교·${vShort}] ${qItem.compare?.boardTitle || 'BEST 3'}`
: qItem.tpl === 'edge_cutting'
                          ? `[컷팅·${vShort}] ${qItem.cutting?.badges?.[0]?.categoryLabel || '멀티시트'}`
: qItem.tpl === 'solution_exp'
                          ? `[솔루션·${vShort}] ${qItem.solution?.mainHeadline || '안내'}`
: qItem.tpl === 'package'
                          ? `[세트·${vShort}] ${qItem.pkg.title}`
: qItem.tpl === 'display'
                          ? `[전시·${vShort}] ${qItem.display.modelCode || '진열특가'}`
: qItem.tpl === 'limited'
                          ? `[특가·${vShort}] ${qItem.single.modelCode || qItem.single.headline}`
                          : `[상시·${vShort}] ${qItem.single.modelCode || qItem.single.headline}`;
return (
<div
key={qItem.id || idx}
className={`inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full border text-[11.5px] font-bold transition ${
isEditingThis
? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#1B64DA] text-[#1E3A8A] dark:text-blue-200 ring-1 ring-[#1B64DA]'
: 'bg-[#F2F4F6] dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700'
}`}
>
<button
type="button"
onClick={() => {
setSpec(JSON.parse(JSON.stringify(qItem)));
setEditingQueueId(qItem.id || null);
}}
className="truncate max-w-[165px] cursor-pointer inline-flex items-center gap-1"
>
<span>{idx + 1}. {title}</span>
</button>
<span className="px-1.5 py-0.2 rounded bg-white/90 dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 text-[9.5px] font-black text-[#4E5968] dark:text-slate-300 shrink-0">
{qFmtLabel}
</span>
<button
type="button"
onClick={() => {
if (qItem.id && qItem.id === editingQueueId) setEditingQueueId(null);
setQueue((prev) => prev.filter((_, i) => i !== idx));
}}
aria-label="보관함에서 제거"
className="text-[#6B7684] hover:text-[#E60012] cursor-pointer"
>
<X className="w-3.5 h-3.5" />
</button>
</div>
);
})}
{queue.length >= 2 && (
<button
type="button"
onClick={() => {
setQueue([]);
setEditingQueueId(null);
notify('보관함 목록을 모두 비웠습니다.');
}}
className="px-2 py-1 rounded-full text-[11px] font-extrabold text-[#6B7684] hover:text-[#E60012] cursor-pointer"
>
목록 비우기
</button>
)}
</>
)}
</div>
</div>
</div>
</div>
</div>
{mp4Progress && (
<div className="no-print fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
<div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-[#E5E8EB] dark:border-slate-800 p-6 shadow-2xl text-center space-y-3">
<div className="w-12 h-12 rounded-2xl bg-[#F3E8FF] dark:bg-purple-500/20 text-[#7C3AED] mx-auto flex items-center justify-center">
<Film className="w-6 h-6 animate-pulse" />
</div>
<div className="text-base font-black">
85인치 대형 TV용 4K UHD 모션 MP4 제작 중
</div>
<p className="text-xs font-bold text-[#4E5968] dark:text-slate-400">
{mp4Progress.label}
</p>
<div className="w-full h-3 rounded-full bg-[#E5E8EB] dark:bg-slate-800 overflow-hidden">
<div
className="h-full bg-gradient-to-r from-[#7C3AED] to-[#E60012] transition-all duration-200"
                style={{ width: `${mp4Progress.percent}%` }}
/>
</div>
<div className="text-xs font-black text-[#7C3AED]">{mp4Progress.percent}%</div>
</div>
</div>
)}
{offscreenStageJob && (
<div
ref={mp4StageWrapRef}
aria-hidden="true"
className="no-print"
style={{
position: 'fixed', left: '-19999px', top: 0,
            width: `${
              getArtboardNaturalDimensions(
                offscreenStageJob.spec,
                offscreenStageJob.forceWide ? true : undefined
              ).boardW
            }px`,
            height: `${
              getArtboardNaturalDimensions(
                offscreenStageJob.spec,
                offscreenStageJob.forceWide ? true : undefined
              ).boardH
            }px`,
overflow: 'hidden', pointerEvents: 'none', zIndex: -10,
}}
>
<StorePopArtboard
spec={offscreenStageJob.spec}
customTemplates={customTemplates}
forceWide={offscreenStageJob.forceWide ? true : undefined}
/>
</div>
)}
<StorePopAiDesignCreatorModal
isOpen={isAiCreatorOpen}
onClose={() => setIsAiCreatorOpen(false)}
spec={spec}
setSpec={setSpec}
customTemplates={customTemplates}
workingDeletedDesignIds={workingDeletedDesignIds}
onUnhideDesignId={handleUnhideDesignId}
notify={notify}
/>

<FlagshipModalShell
isOpen={isExcelModalOpen}
onClose={() => setIsExcelModalOpen(false)}
title="엑셀 재고·행사표 검색 및 업로드"
subtitle="엑셀(.xlsx, .xls, .csv) 파일을 올리고 모델을 클릭하면 가격 입력과 동시에 AI 실사 누끼가 실행됩니다."
icon={<FileSpreadsheet className="w-5 h-5 text-[#1B64DA]" />}
maxWidthClass="max-w-2xl"
zIndexClass="z-50 no-print"
>
<div className="p-5 space-y-4">
<div className="flex items-center justify-between gap-2 flex-wrap">
<label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B64DA] text-white text-xs font-extrabold cursor-pointer">
<Upload className="w-4 h-4" />
<span>엑셀 / CSV 파일 올리기</span>
<input
type="file"
accept=".xlsx,.xls,.csv"
onChange={handleExcelUpload}
className="hidden"
/>
</label>
<input
type="text"
value={excelSearch}
onChange={(e) => setExcelSearch(e.target.value)}
placeholder="업로드된 목록에서 모델명·품목 검색"
className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold"
/>
{excelCatalog.length > 0 && (
<button
type="button"
onClick={() => {
setExcelCatalog([]);
try {
localStorage.removeItem(STUDIO_EXCEL_CATALOG_KEY);
} catch {
}
notify('업로드된 엑셀 목록을 비웠습니다.');
}}
className="h-10 px-3 rounded-xl border border-[#D1D6DB] text-xs font-extrabold text-[#6B7684] hover:text-[#E60012] cursor-pointer"
>
목록 비우기
</button>
)}
</div>
<div className="max-h-80 overflow-y-auto rounded-xl border border-[#E5E8EB] dark:border-slate-800 divide-y divide-[#E5E8EB] dark:divide-slate-800">
{filteredExcelRows.length === 0 ? (
<div className="p-8 text-center text-xs font-bold text-[#6B7684]">
업로드된 엑셀 항목이 없습니다. 상단 버튼으로 행사·진열 재고 엑셀 파일을 올려주세요.
</div>
) : (
filteredExcelRows.map((row) => {
const effSale = row.salePrice || row.finalBenefitPrice || 0;
return (
<button
key={row.id}
type="button"
onClick={() => {
setIsExcelModalOpen(false);
void applyCatalogToActiveMode({
m: row.modelName,
b: row.brand || '',
c: row.category, s: row.specLine,
p: row.listPrice > 0 ? formatManwonClean(smartParseToManwon(row.listPrice)) : '',
f: effSale > 0 ? formatManwonClean(smartParseToManwon(effSale)) : '',
bn: '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)', pt: row.specLine,
});
}}
className="w-full p-3 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 flex items-center justify-between gap-3 cursor-pointer"
>
<div className="min-w-0">
<div className="text-xs font-black truncate">
{row.brand} · {row.category} ·{' '}
<span className="text-[#1B64DA]">{row.modelName}</span>
</div>
{row.specLine && (
<div className="text-[11px] text-[#6B7684] truncate mt-0.5">
{row.specLine}
</div>
)}
</div>
<div className="text-right shrink-0">
{effSale > 0 && (
<span className="text-xs font-black text-[#E60012]">
{formatManwonClean(smartParseToManwon(effSale))}만원
</span>
)}
</div>
</button>
);
})
)}
</div>
</div>
</FlagshipModalShell>
{isTvOpen && (
<div className="no-print fixed inset-0 z-50 bg-black flex items-center justify-center">
<div className="fixed top-4 right-5 z-60 flex items-center gap-2 opacity-40 hover:opacity-100 transition flex-wrap justify-end">
<button
type="button"
disabled={isExporting}
onClick={() => void handleExportTvMotionMp4(true)}
className="px-3.5 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-black cursor-pointer"
>
4K 초고화질 MP4 다운로드
</button>
<button
type="button"
onClick={() => {
if (typeof document !== 'undefined') {
if (document.fullscreenElement) {
void document.exitFullscreen?.().catch(() => {});
} else {
void document.documentElement.requestFullscreen?.().catch(() => {});
}
}
}}
className="px-3.5 py-2 rounded-full bg-black/75 text-white border border-white/25 text-xs font-bold cursor-pointer"
>
4K 전체화면 전환
</button>
{tvSlides.length > 1 && (
<button
type="button"
onClick={() => setTvPlaying((p) => !p)}
className="px-3.5 py-2 rounded-full bg-black/75 text-white border border-white/25 text-xs font-bold cursor-pointer"
>
{tvPlaying ? '슬라이드 일시정지' : '자동재생 시작'} (
{(tvSlideIdx % tvSlides.length) + 1}/{tvSlides.length})
</button>
)}
<button
type="button"
onClick={() => {
if (typeof document !== 'undefined' && document.fullscreenElement) {
void document.exitFullscreen?.().catch(() => {});
}
setIsTvOpen(false);
}}
className="px-4 py-2 rounded-full bg-black/75 text-white border border-white/25 text-xs font-bold cursor-pointer"
>
✕ 화면 닫기
</button>
</div>
{(() => {
const sc = Math.min(tvViewport.w / 1280, tvViewport.h / 720);
return (
<div
style={{
                  width: `${Math.round(1280 * sc)}px`,
                  height: `${Math.round(720 * sc)}px`,
overflow: 'hidden',
}}
>
<div style={{ zoom: Number(sc.toFixed(4)) } as React.CSSProperties}>
<StorePopArtboard
spec={activeTvSpec}
customTemplates={customTemplates}
forceWide
/>
</div>
</div>
);
})()}
</div>
)}
{toast && (
<div className="no-print fixed left-1/2 bottom-6 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#191F28] text-white border border-white/30 shadow-xl text-xs font-extrabold max-w-[92vw] text-center">
{toast}
</div>
)}
<div id="store-pop-print-mount" className="hidden print:block">
{renderPrintSheets(printTargets)}
</div>
</div>
);
};
export default StorePopStudioView;
