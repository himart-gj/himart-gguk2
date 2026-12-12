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
  COMPARE_CATEGORY_PRESETS,
  createDefaultFourthCompareModel,
  Isp30CornerPreset,
  SOLUTION_EXP_PRESETS,
  StorePopHubMenuId,
} from './storePopIspConfig';
import {
  FreePopTextBox,
  pickAiShuffledPalette,
  PopInteriorMood,
} from './storePopPaletteAndTypo';
import {
  getCategoryMeta,
  getWizardStepsForCategory,
  PopWizardStepKey,
} from './storePopWizardConfig';
import StorePopHubLauncher from './StorePopHubLauncher';
import { EditableSpecSection } from './StorePopVectorParts';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import StorePopArtboard, { getArtboardNaturalDimensions } from './StorePopArtboard';
import {
  CUSTOM_TEMPLATES_CHANGED_EVENT,
  getCachedCustomTemplates,
  hydrateCustomTemplates,
  updateCustomPopTemplate,
} from './storePopCustomTemplateEngine';
import StorePopDesignWizardModal from './StorePopDesignWizardModal';
import StorePopFormatModal from './StorePopFormatModal';
import StorePopLeftSidebar from './StorePopLeftSidebar';
import {
  applySmartThemeVariantTransition,
  BuiltinVariantKind,
  computeAutoPackageStageLayout,
  createDefaultStorePopSpec,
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
  PackageStageItem,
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
      return Math.round(raw * 10) / 10;
    }
  } catch {
    // ignore
  }
  return DEFAULT_POP_SPLIT_PCT;
}

function normalizeVariant(raw: unknown): SubVariantKind {
  if (raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D' || raw === 'E' || raw === 'F') return raw;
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
    raw === 'solution_exp'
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
          models:
            Array.isArray(parsed.compare?.models) && parsed.compare.models.length >= 3
              ? parsed.compare.models.length >= 4
                ? parsed.compare.models.slice(0, 4)
                : [...parsed.compare.models, createDefaultFourthCompareModel()]
              : fallback.compare.models,
        },
        cutting: {
          ...fallback.cutting,
          ...(parsed.cutting || {}),
          badges:
            Array.isArray(parsed.cutting?.badges) && parsed.cutting.badges.length === 6
              ? parsed.cutting.badges
              : fallback.cutting.badges,
        },
        solution: { ...fallback.solution, ...(parsed.solution || {}) },
        pkg: syncPackageSubAutoFields({
          ...fallback.pkg,
          ...(parsed.pkg || {}),
          subMonths: `${normalizePackageSubPeriod(parsed.pkg?.subMonths, 60)}개월`,
          items: Array.isArray(parsed.pkg?.items) ? parsed.pkg.items : [],
        }),
      };
    }
  } catch {
    // ignore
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
    // ignore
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
    // ignore
  }
  return [];
}

export const StorePopStudioView: React.FC<StorePopStudioViewProps> = ({ backLabel, onBackToHome }) => {
  const [spec, rawSetSpec] = useState<StorePopSpec>(() => loadSavedSpec());
  const [undoStack, setUndoStack] = useState<StorePopSpec[]>([]);
  const [redoStack, setRedoStack] = useState<StorePopSpec[]>([]);
  const lastHistoryPushTsRef = useRef<number>(0);

  const setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>> = useCallback((updater) => {
    rawSetSpec((prev) => {
      const next = typeof updater === 'function' ? (updater as (p: StorePopSpec) => StorePopSpec)(prev) : updater;
      if (next === prev) return prev;
      const now = Date.now();
      if (now - lastHistoryPushTsRef.current > 550) {
        setUndoStack((st) => [prev, ...st].slice(0, 35));
        lastHistoryPushTsRef.current = now;
      }
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const [target, ...rest] = prevUndo;
      rawSetSpec((cur) => {
        setRedoStack((r) => [cur, ...r].slice(0, 35));
        return target;
      });
      lastHistoryPushTsRef.current = 0;
      return rest;
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const [target, ...rest] = prevRedo;
      rawSetSpec((cur) => {
        setUndoStack((u) => [cur, ...u].slice(0, 35));
        return target;
      });
      lastHistoryPushTsRef.current = 0;
      return rest;
    });
  }, []);

  const [activeStepKey, setActiveStepKey] = useState<PopWizardStepKey>('type_design_color');
  const [selectedFreeTextId, setSelectedFreeTextId] = useState<string | null>(null);
  const [queue, setQueue] = useState<StorePopSpec[]>(() => loadSavedQueue());
  const [excelCatalog, setExcelCatalog] = useState<DisplayCatalogEntry[]>(() =>
    loadSavedExcelCatalog()
  );

  const [customTemplates, setCustomTemplates] = useState<CustomPopTemplateDef[]>(() =>
    getCachedCustomTemplates()
  );
  const [hiddenVariants, setHiddenVariants] = useState<HiddenVariantsMap>(() =>
    loadHiddenBuiltinVariants()
  );

  // 좌측 입력칸 : 우측 미리보기 폭 비율 상태 (18%~55%) + 상단 소메뉴 팝오버 상태
  const [popSplitPct, setPopSplitPct] = useState<number>(() => loadSavedPopSplitPct());
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [isSubMenuOpen, setIsSubMenuOpen] = useState<boolean>(false);

  // 팝업 모달 상태 (테마·디자인·컬러 마법사 + 출력규격 팝업)
  const [isHubOpen, setIsHubOpen] = useState<boolean>(() => {
    consumeOpenStorePopHubRequest();
    return false;
  });
  const [hubMood, setHubMood] = useState<PopInteriorMood>(() => spec.colorConfig?.mood || 'stone');
  const [activeCornerRule, setActiveCornerRule] = useState<string | null>(null);
  const [wizardTheme, setWizardTheme] = useState<StorePopMasterKind | null>(null);
  const [isFormatModalOpen, setIsFormatModalOpen] = useState<boolean>(false);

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

  // 전역 Ctrl+Z / Ctrl+Y 단축키 및 뒤로가기(이전 단계 우선 복귀, 메인 홈 튕김 원천 차단!)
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

  const updatePopSplitPct = useCallback((nextRaw: number) => {
    const clamped = Math.max(18, Math.min(55, Math.round(nextRaw * 10) / 10));
    setPopSplitPct(clamped);
    try {
      localStorage.setItem(POP_SPLIT_PCT_KEY, String(clamped));
    } catch {
      // ignore
    }
  }, []);

  const handlePopSplitDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    splitDragRef.current = {
      startX: e.clientX,
      origPct: popSplitPct,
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
      // ignore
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
      // ignore
    }
  }, [spec]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch {
      // ignore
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
  }, [spec.fmt, spec.tpl, spec.compareVariant, isHubOpen]);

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

  // 클립보드(Ctrl+V) 제품 사진 붙여넣기 즉시 자동 누끼 지원
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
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
              if (prev.tpl === 'display') {
                return { ...prev, display: { ...prev.display, customImg: cut.dataUrl } };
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
                    id: newId,
                    cat: '품목명 입력',
                    model: '',
                    customImg: cut.dataUrl,
                    cx: 0.5,
                    by: 0.9,
                    scale: 1,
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
  }, [selectedPkgItemId, notify]);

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
      spec.pkg.title,
      spec.pkg.subKicker,
      spec.pkg.cardBenefitDesc,
      spec.pkg.preedBenefitDesc,
      spec.pkg.condNote,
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
      pkg: {
        ...prev.pkg,
        title: sanitize(prev.pkg.title),
        subKicker: sanitize(prev.pkg.subKicker),
        cardBenefitDesc: sanitize(prev.pkg.cardBenefitDesc),
        preedBenefitDesc: sanitize(prev.pkg.preedBenefitDesc),
        condNote: sanitize(prev.pkg.condNote),
      },
    }));
    notify('금지 표현을 표준 문구로 일괄 교정했습니다.');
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
          c: ex.category,
          s: ex.specLine,
          p: ex.listPrice > 0 ? String(Math.round((ex.listPrice / 10000) * 10) / 10) : '',
          f: effSale > 0 ? String(Math.round((effSale / 10000) * 10) / 10) : '',
          bn: '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)',
          pt: ex.specLine,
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
          c: ex.category,
          s: ex.specLine,
          p: '',
          f: '',
          bn: '',
          pt: ex.specLine,
        });
        if (out.length >= 8) break;
      }
    }
    return out;
  }, [pkgModelInput, excelCatalog]);

  const handleFetchSingleOrDisplayAiCutout = useCallback(
    async (target: 'single' | 'display', overrideCode?: string) => {
      const code = String(
        overrideCode ?? (target === 'display' ? spec.display.modelCode : spec.single.modelCode)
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
          if (target === 'display') {
            return {
              ...prev,
              display: {
                ...prev.display,
                modelCode: res.modelCode || prev.display.modelCode,
                brandCat: res.brandCat || prev.display.brandCat,
                specs: prev.display.specs || res.specs,
                customImg: res.cutoutDataUrl || prev.display.customImg,
              },
            };
          }
          return {
            ...prev,
            single: {
              ...prev.single,
              modelCode: res.modelCode || prev.single.modelCode,
              brandCat: res.brandCat || prev.single.brandCat,
              specs: prev.single.specs || res.specs,
              customImg: res.cutoutDataUrl || prev.single.customImg,
            },
            dockHand: {
              ...prev.dockHand,
              modelCode: res.modelCode || prev.dockHand.modelCode,
              brandCat: res.brandCat || prev.dockHand.brandCat,
              specPills: prev.dockHand.specPills || res.specs,
              customImg: res.cutoutDataUrl || prev.dockHand.customImg,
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
    [spec.display.modelCode, spec.single.modelCode, notify]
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
        model: code,
        customImg: '',
        cx: 0.5,
        by: 0.9,
        scale: 1,
        baseW: initBaseW,
        flip: false,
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
      setSpec((prev) => ({
        ...prev,
        single: {
          ...prev.single,
          modelCode: item.m,
          brandCat: [item.b, item.c, item.s].filter(Boolean).join(' · '),
          specs: item.pt ? item.pt.replace(/·/g, ',') : prev.single.specs,
          basePrice: item.p || prev.single.basePrice,
          finalPrice: item.f || item.p || prev.single.finalPrice,
          benefit: item.bn || prev.single.benefit,
        },
      }));
      await handleFetchSingleOrDisplayAiCutout('single', item.m);
    }
  };

  const handleUpdatePkgTransform = useCallback(
    (id: string, patch: Partial<PackageStageItem>) => {
      setSpec((prev) => ({
        ...prev,
        pkg: {
          ...prev.pkg,
          freePlaced: true,
          items: prev.pkg.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
        },
      }));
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
      setSpec((prev) => ({
        ...prev,
        pkg: {
          ...prev.pkg,
          freePlaced: false,
          items: computeAutoPackageStageLayout(prev.pkg.items),
        },
      }));
      notify('세트 품목들을 실제 치수 비례대로 자동 정렬했습니다.');
      return;
    }
    if (!selectedPkgItemId) return;
    setSpec((prev) => {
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
      setSpec((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value,
        },
      }));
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
            prev.tpl === 'package'
              ? prev.tpl
              : 'everyday';
          return {
            ...applySmartThemeVariantTransition(
              prev,
              keepTpl,
              getActiveVariantForSpec({ ...prev, tpl: keepTpl }),
              prev.month
            ),
            hubMenu: 'showcase',
            colorConfig: nextColor,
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
          hubMenu: menuId,
          colorConfig: nextColor,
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
      single: {
        ...clean.single,
        kicker: prev.single.kicker,
        period: prev.single.period,
        lead: prev.single.lead,
        headline: prev.single.headline,
      },
      display: {
        ...clean.display,
        badgeText: prev.display.badgeText,
        conditionGrade: prev.display.conditionGrade,
        headline: prev.display.headline,
      },
      pkg: syncPackageSubAutoFields({
        ...clean.pkg,
        saleMode: prev.pkg.saleMode,
        subMonths: `${normalizePackageSubPeriod(prev.pkg.subMonths, 60)}개월`,
        period: prev.pkg.period,
        subKicker: prev.pkg.subKicker,
        title: prev.pkg.title,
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
        // ignore
      }
      notify(`엑셀 재고·행사표 ${parsed.length}건을 불러왔습니다.`);
    } catch {
      notify('엑셀 파일을 읽는 중 오류가 발생했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const buildPrintTargetSpecs = (useQueue: boolean): StorePopSpec[] => {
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
    if (useQueue && queue.length > 0) return queue;
    return [spec];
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
    const list = buildPrintTargetSpecs(useQueue);
    setPrintTargets(list);
    await new Promise((r) => window.setTimeout(r, 140));
    const mount = document.getElementById('store-pop-print-mount');
    await waitForPrintFontsAndPaint(mount);
    window.print();
  };

  const exportStudioPdf = async (useQueue = false) => {
    const list = buildPrintTargetSpecs(useQueue);
    setIsExporting(true);

    try {
      const label =
        useQueue && queue.length >= 1
          ? `보관함통합_${queue.length}건`
          : (spec.tpl === 'package'
              ? spec.pkg.title
              : spec.tpl === 'display'
              ? spec.display.modelCode
              : spec.single.modelCode) || '양식';

      // TV 16:9 규격은 위아래 레터박스 축소 없이 정밀 16:9 와이드 4K UHD(3840×2160) 무손실 페이지로 직결 생성
      if (spec.fmt === 'TV_16_9') {
        const tvPageW = 338.67;
        const tvPageH = 190.5;
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'mm',
          format: [tvPageW, tvPageH],
          compress: true,
        });

        for (let i = 0; i < list.length; i++) {
          if (i > 0) pdf.addPage([tvPageW, tvPageH], 'landscape');
          const board = await mountOffscreenBoard(list[i], true);
          const dataUrl = await toPng(board, {
            width: 1280,
            height: 720,
            pixelRatio: 3, // 3840 × 2160 (True 4K UHD)
            quality: 1,
            cacheBust: true,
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

        const isLandscape =
          spec.fmt === 'A5_2UP' ||
          spec.fmt === 'A3_LANDSCAPE' ||
          spec.fmt === 'A4_LANDSCAPE';
        const pdfFormat =
          spec.fmt === 'A3' ||
          spec.fmt === 'A3_LANDSCAPE' ||
          spec.fmt === 'CUTTING_A3_4UP' ||
          spec.fmt === 'CUTTING_A3_6UP'
            ? 'a3'
            : 'a4';
        const pdf = new jsPDF({
          orientation: isLandscape ? 'landscape' : 'portrait',
          unit: 'mm',
          format: pdfFormat,
          compress: true,
        });

        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        // A3 대형 포스터 ~384 DPI(4490×6350px), A4/A5 2분할 ~422 DPI(3492×4939px) 인쇄소 마스터급 해상도
        const sheetPixelRatio = spec.fmt === 'A3' ? 4.0 : 4.4;

        for (let i = 0; i < sheets.length; i++) {
          if (i > 0) pdf.addPage();
          const dataUrl = await toPng(sheets[i], {
            quality: 1,
            pixelRatio: sheetPixelRatio,
            cacheBust: true,
          });
          pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH, undefined, 'FAST');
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
      const { boardW, boardH } = getArtboardNaturalDimensions(
        spec,
        targetWide ? true : undefined
      );
      const board = await mountOffscreenBoard(spec, targetWide);
      // TV 16:9 -> 3840×2160 (True 4K UHD) / 인쇄 포스터 -> 3528×4990 (A4 426DPI · A3 302DPI)
      const ratio = targetWide ? 3 : 4.2;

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
      const a = document.createElement('a');
      const label =
        (spec.tpl === 'package'
          ? spec.pkg.title
          : spec.tpl === 'display'
          ? spec.display.modelCode
          : spec.single.modelCode) || '양식';
      const resSuffix = targetWide ? '4K_UHD' : '420DPI';
      a.href = dataUrl;
      a.download = `[매장POP_${resSuffix}]_${spec.store.branchName}_${spec.month}월_${label}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      notify(
        targetWide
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
      phase: 'capturing',
      percent: 5,
      label: '85인치 대형 TV용 4K UHD(3840×2160) 모션 레이어 준비 중...',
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

  const renderPrintSheets = (targets: StorePopSpec[]) => {
    if (targets.length === 0) return null;

    if (spec.fmt === 'ESL_DOCK_4UP') {
      const padded = [...targets];
      while (padded.length % 4 !== 0) {
        padded.push(padded[padded.length - 1]);
      }
      const quads: StorePopSpec[][] = [];
      for (let i = 0; i < padded.length; i += 4) {
        quads.push(padded.slice(i, i + 4));
      }
      const cellScale = 396.85 / 840;
      return quads.map((qGroup, idx) => (
        <div
          key={idx}
          className="studio-print-sheet"
          style={{
            width: '210mm',
            height: '297mm',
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
                borderRight: cIdx % 2 === 0 ? '0.3mm dashed #94A3B8' : 'none',
                borderBottom: cIdx < 2 ? '0.3mm dashed #94A3B8' : 'none',
              }}
            >
              <div
                className="studio-print-scale-box"
                style={{
                  ['--print-scale' as any]: cellScale.toFixed(5),
                  transform: `scale(${cellScale.toFixed(5)})`,
                  transformOrigin: 'top left',
                }}
              >
                <StorePopArtboard
                  spec={cellSpec}
                  customTemplates={customTemplates}
                  forceWide={false}
                />
              </div>
            </div>
          ))}
        </div>
      ));
    }

    if (spec.fmt === 'A4_LANDSCAPE') {
      const a4LandScale = 1122.5 / 1188;
      return targets.map((sp, idx) => {
        const landSpec: StorePopSpec = { ...sp, fmt: 'A4_LANDSCAPE' };
        return (
          <div
            key={idx}
            className="studio-print-sheet"
            style={{
              width: '297mm',
              height: '210mm',
              background: '#FFFFFF',
              overflow: 'hidden',
              breakInside: 'avoid',
              pageBreakInside: 'avoid',
              breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
              pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
            }}
          >
            <div
              className="studio-print-scale-box"
              style={{
                ['--print-scale' as any]: a4LandScale.toFixed(5),
                transform: `scale(${a4LandScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard spec={landSpec} customTemplates={customTemplates} />
            </div>
          </div>
        );
      });
    }

    if (spec.fmt === 'A3_LANDSCAPE') {
      const a3LandScale = 1587.4 / 1188;
      return targets.map((sp, idx) => {
        const landSpec: StorePopSpec = { ...sp, fmt: 'A3_LANDSCAPE' };
        return (
          <div
            key={idx}
            className="studio-print-sheet"
            style={{
              width: '420mm',
              height: '297mm',
              background: '#FFFFFF',
              overflow: 'hidden',
              breakInside: 'avoid',
              pageBreakInside: 'avoid',
              breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
              pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
            }}
          >
            <div
              className="studio-print-scale-box"
              style={{
                ['--print-scale' as any]: a3LandScale.toFixed(5),
                transform: `scale(${a3LandScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard
                spec={landSpec}
                customTemplates={customTemplates}
              />
            </div>
          </div>
        );
      });
    }

    if (spec.fmt === 'A3_SPLIT_A4_2UP') {
      // A3 가로(1188×840) 보드를 좌·우 절반(594×840)씩 A4 세로 2장으로 무손실 원사이즈 분할 인쇄!
      const halfScale = 793.7 / 594;
      const splitPages: Array<{ sp: StorePopSpec; half: 'left' | 'right' }> = [];
      for (const sp of targets) {
        splitPages.push({ sp: { ...sp, fmt: 'A3_LANDSCAPE' }, half: 'left' });
        splitPages.push({ sp: { ...sp, fmt: 'A3_LANDSCAPE' }, half: 'right' });
      }
      return splitPages.map((pg, idx) => (
        <div
          key={idx}
          className="studio-print-sheet"
          style={{
            width: '210mm',
            height: '297mm',
            background: '#FFFFFF',
            overflow: 'hidden',
            position: 'relative',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < splitPages.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < splitPages.length - 1 ? 'always' : 'auto',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: pg.half === 'right' ? '-210mm' : '0',
              width: '420mm',
              height: '297mm',
            }}
          >
            <div
              className="studio-print-scale-box"
              style={{
                ['--print-scale' as any]: halfScale.toFixed(5),
                transform: `scale(${halfScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard
                spec={pg.sp}
                customTemplates={customTemplates}
              />
            </div>
          </div>
        </div>
      ));
    }

    if (spec.fmt === 'A5_2UP') {
      const padded = targets.length >= 2 ? targets : [targets[0], targets[0]];
      const pairs: Array<[StorePopSpec, StorePopSpec]> = [];
      for (let i = 0; i < padded.length; i += 2) {
        pairs.push([padded[i], padded[i + 1] || padded[0]]);
      }
      const cellScale = 560.7 / 840;
      return pairs.map(([leftSp, rightSp], idx) => (
        <div
          key={idx}
          className="studio-print-sheet"
          style={{
            width: '297mm',
            height: '210mm',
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
          <div style={{ overflow: 'hidden', position: 'relative' }}>
            <div
              className="studio-print-scale-box"
              style={{
                ['--print-scale' as any]: cellScale.toFixed(5),
                transform: `scale(${cellScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard
                spec={leftSp}
                customTemplates={customTemplates}
                forceWide={false}
              />
            </div>
          </div>
          <div style={{ overflow: 'hidden', position: 'relative', borderLeft: '0.3mm dashed #9A9A9A' }}>
            <div
              className="studio-print-scale-box"
              style={{
                ['--print-scale' as any]: cellScale.toFixed(5),
                transform: `scale(${cellScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard
                spec={rightSp}
                customTemplates={customTemplates}
                forceWide={false}
              />
            </div>
          </div>
        </div>
      ));
    }

    if (spec.fmt === 'A3' || spec.fmt === 'CUTTING_A3_4UP' || spec.fmt === 'CUTTING_A3_6UP') {
      const a3Scale = 1122.5 / 840;
      return targets.map((sp, idx) => (
        <div
          key={idx}
          className="studio-print-sheet"
          style={{
            width: '297mm',
            height: '420mm',
            background: '#FFFFFF',
            overflow: 'hidden',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
          }}
        >
          <div
            className="studio-print-scale-box"
            style={{
              ['--print-scale' as any]: a3Scale.toFixed(5),
              transform: `scale(${a3Scale.toFixed(5)})`,
              transformOrigin: 'top left',
            }}
          >
            <StorePopArtboard
              spec={sp}
              customTemplates={customTemplates}
              forceWide={false}
            />
          </div>
        </div>
      ));
    }

    if (spec.fmt === 'TV_16_9') {
      const tvScale = 1122.5 / 1280;
      return targets.map((sp, idx) => (
        <div
          key={idx}
          className="studio-print-sheet"
          style={{
            width: '297mm',
            height: '210mm',
            background: '#0F172A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
            pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
          }}
        >
          <div
            style={{
              width: `${Math.round(1280 * tvScale)}px`,
              height: `${Math.round(720 * tvScale)}px`,
              overflow: 'hidden',
            }}
          >
            <div
              className="studio-print-scale-box"
              style={{
                ['--print-scale' as any]: tvScale.toFixed(5),
                transform: `scale(${tvScale.toFixed(5)})`,
                transformOrigin: 'top left',
              }}
            >
              <StorePopArtboard spec={sp} customTemplates={customTemplates} forceWide />
            </div>
          </div>
        </div>
      ));
    }

    const a4Scale = 793.7 / 840;
    return targets.map((sp, idx) => (
      <div
        key={idx}
        className="studio-print-sheet"
        style={{
          width: '210mm',
          height: '297mm',
          background: '#FFFFFF',
          overflow: 'hidden',
          breakInside: 'avoid',
          pageBreakInside: 'avoid',
          breakAfter: idx < targets.length - 1 ? 'page' : 'auto',
          pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
        }}
      >
        <div
          className="studio-print-scale-box"
          style={{
            ['--print-scale' as any]: a4Scale.toFixed(5),
            transform: `scale(${a4Scale.toFixed(5)})`,
            transformOrigin: 'top left',
          }}
        >
          <StorePopArtboard spec={sp} customTemplates={customTemplates} forceWide={false} />
        </div>
      </div>
    ));
  };

  // 다중 페이지 잘림 방지 + 브라우저 직접 인쇄 시 CSS transform/drop-shadow로 인한 96DPI 저화질 비트맵 강등 원천 차단
  const pageCssRule = `@media print {
    @page { size: ${
      spec.fmt === 'A3' || spec.fmt === 'CUTTING_A3_4UP' || spec.fmt === 'CUTTING_A3_6UP'
        ? 'A3 portrait'
        : spec.fmt === 'A3_LANDSCAPE'
        ? 'A3 landscape'
        : spec.fmt === 'A5_2UP' || spec.fmt === 'A4_LANDSCAPE' || spec.fmt === 'TV_16_9'
        ? 'A4 landscape'
        : 'A4 portrait'
    }; margin: 0; }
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
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .studio-print-scale-box {
      transform: none !important;
      zoom: var(--print-scale, 1) !important;
    }
    .store-pop-artboard img {
      filter: none !important;
      image-rendering: -webkit-optimize-contrast;
    }
  }`;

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

  const wizardStepsForHeader = getWizardStepsForCategory(resolvePrimaryCategoryForSpec(spec));
  const currentStepIndex = Math.max(0, wizardStepsForHeader.findIndex((st) => st.key === activeStepKey));

  return (
    <div className="min-h-screen bg-[#EDECE8] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100">
      <style>{pageCssRule}</style>

      {/* 상단 고정 메뉴바: 모든 화면 비율에서 깔끔하게 1줄 유지되도록 [도구 메뉴 ▾] + [PDF] + [인쇄] 3버튼으로 정돈 */}
      <div className="no-print">
        <header
          style={{ top: 'var(--app-header-h, 0px)' }}
          className="sticky z-30 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#D1D6DB] dark:border-slate-800 shadow-2xs"
        >
          <div className="max-w-[1680px] mx-auto px-2.5 sm:px-4 py-2 flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {onBackToHome && (
                <button
                  type="button"
                  onClick={onBackToHome}
                  title={
                    currentStepIndex > 0
                      ? '이전 입력 단계로 돌아가기'
                      : backLabel || '이전 화면으로 돌아가기'
                  }
                  className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 text-[#191F28] dark:text-slate-100 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0 text-[#1B64DA] dark:text-blue-400" />
                  <span>{currentStepIndex > 0 ? '이전 단계' : '이전'}</span>
                </button>
              )}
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
              {/* 1. 소메뉴 버튼 (비율 조절 · TV 화면 · MP4 영상 · PNG · 엑셀 · 비우기 통합 정돈) */}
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

              {/* 2. 통합 PDF 버튼 (보관함에 여러 개가 있으면 한 방에 통합 PDF 다운로드) */}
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

              {/* 3. 통합 인쇄 버튼 (보관함에 저장된 시안이 있으면 전체 일괄 인쇄로 즉시 작동) */}
              <button
                type="button"
                onClick={() => void triggerNativePrint(hasSavedQueue)}
                title={
                  hasSavedQueue
                    ? `보관함에 저장된 ${queue.length}건 전체를 ${activeFmtShort} 규격으로 한 번에 인쇄합니다`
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

        {/* 정돈된 상단 도구 소메뉴 (ViewportSafePopover) */}
        <ViewportSafePopover
          isOpen={isSubMenuOpen}
          onClose={() => setIsSubMenuOpen(false)}
          anchorRef={subMenuBtnRef}
          preferredWidth={312}
          align="end"
          className="rounded-2xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 shadow-2xl p-3 space-y-3 text-[#191F28] dark:text-slate-100"
        >
          {/* 섹션 1: 입력칸 : 미리보기 화면 비율 조절 */}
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
              min={18}
              max={55}
              step={1}
              value={Math.round(popSplitPct)}
              onChange={(e) => updatePopSplitPct(Number(e.target.value))}
              className="w-full accent-[#E60012] cursor-pointer"
            />

            <div className="grid grid-cols-4 gap-1">
              {[
                { pct: 22, label: '22:78' },
                { pct: 28, label: '기본' },
                { pct: 36, label: '36:64' },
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

          {/* 섹션 2: TV 송출 · 모션 MP4 · 이미지 저장 */}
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

          {/* 섹션 3: 엑셀 연동 · 입력 비우기 */}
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

        {/* 사용자 비율 조절 지원 (기본 28:72 · 드래그 및 소메뉴로 18%~55% 자유 조절 + Sticky 동반 스크롤 유지) */}
        <div
          ref={studioGridRef}
          style={{ ['--pop-left-pct' as any]: `${popSplitPct}%` }}
          className="max-w-[1680px] mx-auto grid grid-cols-1 min-[600px]:grid-cols-[minmax(195px,var(--pop-left-pct))_10px_minmax(0,1fr)] items-start"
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
            onDownloadPdf={() => void exportStudioPdf(hasSavedQueue)}
            onDownloadPng={() => void exportSinglePng()}
            onOpenTvFullscreen={() => setIsTvOpen(true)}
            onDownloadTvMp4={() => void handleExportTvMotionMp4(true)}
            notify={notify}
          />

          {/* 중앙 세로 경계선 터치·마우스 드래그 바 (더블클릭 시 기본 비율 복원) */}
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

          {/* 우측 디자인 미리보기 & 직접 수정 패널 — 좌측 입력 스크롤 시 상단 고정바와 함께 따라 내려옴 */}
          <div
            style={{ top: 'calc(var(--app-header-h, 0px) + 49px)' }}
            className="min-[600px]:sticky self-start flex flex-col min-w-0"
          >
            {spec.tpl === 'package' && (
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

            <div
              ref={viewportRef}
              className="flex-1 flex flex-col items-center justify-center p-3 sm:p-5 overflow-x-hidden"
            >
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
                    onSelectPkgItem={setSelectedPkgItemId}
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
                    onInlineEdit={handleInlineEdit}
                  />
                </div>
              </div>
            </div>

            {/* 하단 보관함 트레이 (상단과 중복되던 MP4·PDF·일괄인쇄 버튼 완전 제거, 깔끔한 시안 목록만 유지) */}
            <div className="bg-white dark:bg-[#131C2E] border-t border-[#D1D6DB] dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const clone: StorePopSpec = JSON.parse(JSON.stringify(spec));
                  clone.id = 'q_' + Date.now().toString(36);
                  setQueue((prev) => [...prev, clone]);
                  notify(
                    '보관함에 시안을 담았습니다. 상단 [인쇄] · [PDF] 클릭 시 보관함 전체가 한 번에 출력됩니다.'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#191F28] text-white text-xs font-extrabold cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>보관함 시안 담기 ({queue.length})</span>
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
                      const title =
                        qItem.tpl === 'dock_hand'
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
                          className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-[#F2F4F6] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11.5px] font-bold"
                        >
                          <button
                            type="button"
                            onClick={() => setSpec(JSON.parse(JSON.stringify(qItem)))}
                            className="truncate max-w-[160px] cursor-pointer"
                          >
                            {idx + 1}. {title}
                          </button>
                          <button
                            type="button"
                            onClick={() => setQueue((prev) => prev.filter((_, i) => i !== idx))}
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

      {/* MP4 인코딩 진행 오버레이 */}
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

      {/* 오프스크린 1:1 무변형 마스터 캡처 스테이지 (4K UHD 3840×2160 MP4/PNG 및 420DPI 포스터 캡처용) */}
      {offscreenStageJob && (
        <div
          ref={mp4StageWrapRef}
          aria-hidden="true"
          className="no-print"
          style={{
            position: 'fixed',
            left: '-19999px',
            top: 0,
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
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: -10,
          }}
        >
          <StorePopArtboard
            spec={offscreenStageJob.spec}
            customTemplates={customTemplates}
            forceWide={offscreenStageJob.forceWide ? true : undefined}
          />
        </div>
      )}

      {/* 테마 · 디자인 시안 · 월별 시즌 컬러 선택 팝업 ([이대로 진행] 확정 + 입력 보존 규칙 적용) */}
      <StorePopDesignWizardModal
        isOpen={wizardTheme !== null}
        themeKind={wizardTheme}
        currentSpec={spec}
        customTemplates={customTemplates}
        hiddenVariants={hiddenVariants}
        onHideBuiltinVariant={handleHideBuiltinVariant}
        onRestoreBuiltinVariants={handleRestoreBuiltinVariants}
        onClose={() => setWizardTheme(null)}
        onChangeThemeKind={(nextKind) => setWizardTheme(nextKind)}
        onApplyComplete={(tpl, variant, month) => {
          setSelectedPkgItemId(null);
          setSpec((prev) => {
            const wasSameTheme = prev.tpl === tpl;
            const transitioned = applySmartThemeVariantTransition(prev, tpl, variant, month);
            const tmTitle = STORE_POP_MASTER_THEMES.find((t) => t.id === tpl)?.title || tpl;
            const vDisp = variant.startsWith('custom_') ? '커스텀 디자인' : `시안 ${variant}`;
            notify(
              wasSameTheme
                ? `${tmTitle} · ${vDisp} · ${month}월 컬러로 변경했습니다 (입력 내용 전체 유지).`
                : `${tmTitle} · ${vDisp} · ${month}월 컬러로 변경했습니다 (모델명·제품 누끼 유지).`
            );
            return transitioned;
          });
        }}
        notify={notify}
      />

      {/* 출력 규격 선택 팝업 */}
      <StorePopFormatModal
        isOpen={isFormatModalOpen}
        currentFormat={spec.fmt}
        queueCount={queue.length}
        onSelectFormat={(fmt) => {
          setSpec((prev) => ({ ...prev, fmt }));
          const meta = STORE_POP_FORMAT_OPTIONS.find((f) => f.id === fmt);
          notify(`출력 규격이 「${meta?.title || fmt}」으로 변경되었습니다.`);
        }}
        onClose={() => setIsFormatModalOpen(false)}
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
                    // ignore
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
                        c: row.category,
                        s: row.specLine,
                        p:
                          row.listPrice > 0
                            ? String(Math.round((row.listPrice / 10000) * 10) / 10)
                            : '',
                        f:
                          effSale > 0
                            ? String(Math.round((effSale / 10000) * 10) / 10)
                            : '',
                        bn: '제휴카드 캐시백 및 매장 특별 혜택 적용 기준 (전월 실적 조건 충족 시)',
                        pt: row.specLine,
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
                          {Math.round((effSale / 10000) * 10) / 10}만원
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
                {/* transform: scale() 대신 네이티브 벡터 zoom을 사용해 43~85인치 4K TV에서도 폰트·로고가 칼핀으로 렌더링됨 */}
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

      {/* 인쇄·일괄 출력 전용 마운트 (.no-print 외부에 위치하여 다중 페이지 잘림 원천 차단) */}
      <div id="store-pop-print-mount" className="hidden print:block">
        {renderPrintSheets(printTargets)}
      </div>
    </div>
  );
};

export default StorePopStudioView;
