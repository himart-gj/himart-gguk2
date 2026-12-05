import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  ArrowLeftRight,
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
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import { parseDisplayCatalogFile } from './displayExcel';
import { DisplayCatalogEntry } from './displayTypes';
import { openPopTypeSelectModal } from './popModeSelector';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import StorePopArtboard from './StorePopArtboard';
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
  HiddenVariantsMap,
  loadHiddenBuiltinVariants,
  PackageStageItem,
  saveHiddenBuiltinVariants,
  STORE_POP_FORMAT_OPTIONS,
  STORE_POP_MASTER_THEMES,
  StorePopMasterKind,
  StorePopSpec,
  StudioCatalogItem,
  SubVariantKind,
} from './storePopStudioConfig';
import {
  exportStorePopTvMotionMp4,
  TvVideoExportProgress,
} from './storePopTvVideoExporter';

const STUDIO_STATE_STORAGE_KEY = 'himart_store_pop_studio_state_v4';
const STUDIO_QUEUE_STORAGE_KEY = 'himart_store_pop_studio_queue_v4';
const STUDIO_EXCEL_CATALOG_KEY = 'himart_display_pop_catalog_v1';

export interface StorePopStudioViewProps {
  backLabel?: string;
  onBackToHome?: () => void;
}

function normalizeVariant(raw: unknown): SubVariantKind {
  if (raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D') return raw;
  if (typeof raw === 'string' && raw.startsWith('custom_')) return raw as `custom_${string}`;
  return 'A';
}

function normalizeTpl(raw: unknown): StorePopMasterKind {
  if (raw === 'everyday' || raw === 'limited' || raw === 'package' || raw === 'display') {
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
      return {
        ...fallback,
        ...parsed,
        tpl: normalizeTpl(parsed.tpl),
        everydayVariant: normalizeVariant(parsed.everydayVariant),
        limitedVariant: normalizeVariant(parsed.limitedVariant),
        packageVariant: normalizeVariant(parsed.packageVariant),
        displayVariant: normalizeVariant(parsed.displayVariant),
        store: { ...fallback.store, ...(parsed.store || {}) },
        signature: { ...fallback.signature, ...(parsed.signature || {}) },
        single: { ...fallback.single, ...(parsed.single || {}) },
        display: { ...fallback.display, ...(parsed.display || {}) },
        pkg: {
          ...fallback.pkg,
          ...(parsed.pkg || {}),
          items: Array.isArray(parsed.pkg?.items) ? parsed.pkg.items : [],
        },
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

export const StorePopStudioView: React.FC<StorePopStudioViewProps> = ({ backLabel }) => {
  const [spec, setSpec] = useState<StorePopSpec>(() => loadSavedSpec());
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

  // 팝업 모달 상태 (테마·디자인·컬러 마법사 + 출력규격 팝업)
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
  const [mp4StageSpec, setMp4StageSpec] = useState<StorePopSpec | null>(null);

  const [previewScale, setPreviewScale] = useState<number>(0.54);
  const [printTargets, setPrintTargets] = useState<StorePopSpec[]>([]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mp4StageWrapRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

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
    const availW = Math.max(240, vp.clientWidth - 28);
    const availH = Math.max(360, window.innerHeight - 195);
    const natW = spec.fmt === 'TV_16_9' ? 1280 : 840;
    const natH = spec.fmt === 'TV_16_9' ? 720 : 1188;
    const sc = Math.min(0.86, availW / natW, availH / natH);
    setPreviewScale(Number(Math.max(0.24, sc).toFixed(4)));
  }, [spec.fmt]);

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
  }, [recalcScale]);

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
    (section: 'store' | 'single' | 'display' | 'pkg', field: string, value: string) => {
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
      pkg: {
        ...clean.pkg,
        saleMode: prev.pkg.saleMode,
        subMonths: prev.pkg.subMonths,
        period: prev.pkg.period,
        subKicker: prev.pkg.subKicker,
        title: prev.pkg.title,
      },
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
    if (useQueue && queue.length > 0) return queue;
    return [spec];
  };

  const triggerNativePrint = (useQueue = false) => {
    const list = buildPrintTargetSpecs(useQueue);
    setPrintTargets(list);
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  const exportStudioPdf = async (useQueue = false) => {
    const list = buildPrintTargetSpecs(useQueue);
    setPrintTargets(list);
    setIsExporting(true);

    await new Promise((r) => window.setTimeout(r, 180));
    try {
      const mount = document.getElementById('store-pop-print-mount');
      if (!mount) return;
      const origCss = mount.style.cssText;
      mount.style.cssText =
        'display:block !important; position:fixed; left:-99999px; top:0; z-index:-1;';

      const sheets = Array.from(
        mount.querySelectorAll('.studio-print-sheet')
      ) as HTMLElement[];
      if (sheets.length === 0) {
        mount.style.cssText = origCss;
        return;
      }

      const isLandscape = spec.fmt === 'A5_2UP' || spec.fmt === 'TV_16_9';
      const pdfFormat = spec.fmt === 'A3' ? 'a3' : 'a4';
      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: pdfFormat,
      });

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();

      for (let i = 0; i < sheets.length; i++) {
        if (i > 0) pdf.addPage();
        const dataUrl = await toPng(sheets[i], {
          pixelRatio: 2,
          cacheBust: true,
        });
        pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH);
      }

      const label =
        useQueue && queue.length > 1
          ? `일괄출력_${queue.length}건`
          : (spec.tpl === 'package'
              ? spec.pkg.title
              : spec.tpl === 'display'
              ? spec.display.modelCode
              : spec.single.modelCode) || '양식';
      pdf.save(`[매장POP]_${spec.store.branchName}_${spec.fmt}_${label}.pdf`);

      mount.style.cssText = origCss;
      notify(
        useQueue && queue.length > 1
          ? `보관함 ${queue.length}건(${sheets.length}페이지) 일괄 PDF 저장이 완료되었습니다.`
          : '고해상도 PDF 저장이 완료되었습니다.'
      );
    } catch {
      notify('PDF 생성 중 오류가 발생했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportSinglePng = async () => {
    const liveBoard = document.querySelector(
      '#live-artboard-capture .store-pop-artboard'
    ) as HTMLElement | null;
    if (!liveBoard) return;
    setIsExporting(true);
    try {
      const dataUrl = await toPng(liveBoard, {
        pixelRatio: spec.fmt === 'TV_16_9' ? 1.5 : 2,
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
      a.href = dataUrl;
      a.download = `[매장POP]_${spec.store.branchName}_${spec.month}월_${label}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      notify('고해상도 PNG 이미지가 다운로드되었습니다.');
    } catch {
      notify('PNG 이미지 저장에 실패했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportTvMotionMp4 = async (useQueue = true) => {
    const targetList = useQueue && queue.length > 0 ? queue : [spec];
    setIsExporting(true);
    setMp4Progress({
      phase: 'capturing',
      percent: 5,
      label: 'TV 16:9 와이드 시안 모션 레이어 준비 중...',
    });

    try {
      const mountSlideAndGetBoard = async (slideSpec: StorePopSpec): Promise<HTMLElement> => {
        setMp4StageSpec(slideSpec);
        await new Promise((r) => window.setTimeout(r, 140));
        const board = mp4StageWrapRef.current?.querySelector(
          '.store-pop-artboard'
        ) as HTMLElement | null;
        if (!board) {
          throw new Error('아트보드 마운트에 실패했습니다.');
        }
        return board;
      };

      const { blob, filename } = await exportStorePopTvMotionMp4({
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
        `랜덤 모션 효과(타이틀 등장·실사 무빙·가격 강조·장면 전환)가 적용된 MP4 영상(${targetList.length}편)이 다운로드되었습니다!`
      );
    } catch {
      notify('MP4 동영상 생성 중 오류가 발생했습니다.');
    } finally {
      setMp4StageSpec(null);
      setMp4Progress(null);
      setIsExporting(false);
    }
  };

  const isWideMode = spec.fmt === 'TV_16_9';
  const natW = isWideMode ? 1280 : 840;
  const natH = isWideMode ? 720 : 1188;
  const activeFmtShort =
    STORE_POP_FORMAT_OPTIONS.find((f) => f.id === spec.fmt)?.shortLabel || spec.fmt;

  const renderPrintSheets = (targets: StorePopSpec[]) => {
    if (targets.length === 0) return null;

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
            <div style={{ transform: `scale(${cellScale.toFixed(5)})`, transformOrigin: 'top left' }}>
              <StorePopArtboard
                spec={leftSp}
                customTemplates={customTemplates}
                forceWide={false}
              />
            </div>
          </div>
          <div style={{ overflow: 'hidden', position: 'relative', borderLeft: '0.3mm dashed #9A9A9A' }}>
            <div style={{ transform: `scale(${cellScale.toFixed(5)})`, transformOrigin: 'top left' }}>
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

    if (spec.fmt === 'A3') {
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
          <div style={{ transform: `scale(${a3Scale.toFixed(5)})`, transformOrigin: 'top left' }}>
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
            <div style={{ transform: `scale(${tvScale.toFixed(5)})`, transformOrigin: 'top left' }}>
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
        <div style={{ transform: `scale(${a4Scale.toFixed(5)})`, transformOrigin: 'top left' }}>
          <StorePopArtboard spec={sp} customTemplates={customTemplates} forceWide={false} />
        </div>
      </div>
    ));
  };

  // 다중 페이지(보관함 일괄 출력)에서 2페이지 이후가 절대 잘리지 않도록 static flow 기반 print 규칙 적용
  const pageCssRule = `@media print {
    @page { size: ${
      spec.fmt === 'A3'
        ? 'A3 portrait'
        : spec.fmt === 'A5_2UP' || spec.fmt === 'TV_16_9'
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

  return (
    <div className="min-h-screen bg-[#EDECE8] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100">
      <style>{pageCssRule}</style>

      {/* 상단 고정 인쇄·TV·MP4 메뉴바 (불필요한 설정 버튼 삭제 완료) */}
      <div className="no-print">
        <header
          style={{ top: 'var(--app-header-h, 0px)' }}
          className="sticky z-30 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#D1D6DB] dark:border-slate-800 shadow-2xs"
        >
          <div className="max-w-[1680px] mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              {backLabel ? <span className="sr-only">{backLabel}</span> : null}
              <span className="px-2 py-0.5 rounded-md bg-[#E60012] text-white text-[10.5px] font-black tracking-wide">
                POP STUDIO
              </span>
              <h1 className="text-sm font-black tracking-tight">매장 POP</h1>
              <button
                type="button"
                onClick={() => openPopTypeSelectModal()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 text-[11px] font-extrabold hover:bg-rose-100 transition cursor-pointer"
              >
                <ArrowLeftRight className="w-3 h-3 shrink-0" />
                <span>구독·매장 전환</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap ml-auto">
              <button
                type="button"
                onClick={handleClearProductInputs}
                title="디자인 틀은 유지하고 입력된 제품·가격만 초기화"
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">비우기</span>
              </button>

              <button
                type="button"
                onClick={() => setIsExcelModalOpen(true)}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-extrabold cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>엑셀</span>
                {excelCatalog.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded bg-[#1B64DA] text-white text-[10px] font-black">
                    {excelCatalog.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsTvOpen(true)}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-[#191F28] text-white text-xs font-extrabold cursor-pointer"
              >
                <Tv className="w-3.5 h-3.5" />
                <span>TV 화면</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleExportTvMotionMp4(true)}
                title="보관함(또는 현재 시안)에 랜덤 모션 효과를 자동 적용하여 MP4 동영상으로 저장"
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {mp4Progress ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Film className="w-3.5 h-3.5" />
                )}
                <span>MP4 영상{queue.length > 0 ? `(${queue.length})` : ''}</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={exportSinglePng}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => void exportStudioPdf(false)}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>

              <button
                type="button"
                onClick={() => triggerNativePrint(false)}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-black shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>인쇄 ({activeFmtShort})</span>
              </button>
            </div>
          </div>
        </header>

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

        {/* 폴드8 울트라 최적화 세로 4등분 (좌 1/4 순서형 입력바 : 우 3/4 Sticky 동반 스크롤 미리보기) */}
        <div className="max-w-[1680px] mx-auto grid grid-cols-1 min-[600px]:grid-cols-[minmax(215px,25%)_minmax(0,75%)] items-start">
          <StorePopLeftSidebar
            spec={spec}
            setSpec={setSpec}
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
            setIsExcelModalOpen={setIsExcelModalOpen}
            onOpenDesignWizard={(kind) => setWizardTheme(kind)}
            onOpenFormatModal={() => setIsFormatModalOpen(true)}
            notify={notify}
          />

          {/* 우측 3/4 디자인 미리보기 & 직접 수정 패널 — 좌측 입력 스크롤 시 상단 고정바와 함께 따라 내려옴 */}
          <div
            style={{ top: 'calc(var(--app-header-h, 0px) + 49px)' }}
            className="min-[600px]:sticky flex flex-col min-w-0"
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
                    forceWide={isWideMode}
                    interactive
                    selectedPkgItemId={selectedPkgItemId}
                    onSelectPkgItem={setSelectedPkgItemId}
                    onUpdatePkgItemTransform={handleUpdatePkgTransform}
                    onUpdateCustomZoneRect={handleUpdateCustomZoneRect}
                    onInlineEdit={handleInlineEdit}
                  />
                </div>
              </div>
            </div>

            {/* 하단 보관함(일괄 인쇄 · 일괄 PDF · TV 랜덤모션 MP4 영상 다운로드) 트레이 */}
            <div className="bg-white dark:bg-[#131C2E] border-t border-[#D1D6DB] dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const clone: StorePopSpec = JSON.parse(JSON.stringify(spec));
                  clone.id = 'q_' + Date.now().toString(36);
                  setQueue((prev) => [...prev, clone]);
                  notify('현재 시안을 보관함에 담았습니다.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#191F28] text-white text-xs font-extrabold cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>보관함 시안 담기 ({queue.length})</span>
              </button>

              <div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
                {queue.length === 0 ? (
                  <span className="text-[11.5px] font-medium text-[#6B7684]">
                    여러 모델을 한 번에 일괄 인쇄하거나 랜덤 모션 TV MP4 영상으로 받으려면 시안을 보관함에 담아주세요.
                  </span>
                ) : (
                  queue.map((qItem, idx) => {
                    const vCode = getActiveVariantForSpec(qItem);
                    const vShort = vCode.startsWith('custom_') ? '커스텀' : vCode;
                    const title =
                      qItem.tpl === 'package'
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
                          className="truncate max-w-[150px] cursor-pointer"
                        >
                          {idx + 1}. {title}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQueue((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[#6B7684] hover:text-[#E60012] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {queue.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleExportTvMotionMp4(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#7C3AED] text-white text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>랜덤모션 MP4 저장 ({queue.length}편)</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void exportStudioPdf(true)}
                    className="px-2.5 py-1.5 rounded-xl border border-[#191F28] dark:border-slate-600 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    일괄 PDF ({queue.length}건)
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerNativePrint(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#1B64DA] text-white text-xs font-extrabold cursor-pointer"
                  >
                    일괄 인쇄 ({queue.length}건)
                  </button>
                </div>
              )}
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
              TV 와이드 랜덤 모션 MP4 영상 제작 중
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

      {/* 오프스크린 1280x720 MP4 프레임 캡처 스테이지 */}
      {mp4StageSpec && (
        <div
          ref={mp4StageWrapRef}
          aria-hidden="true"
          className="no-print"
          style={{
            position: 'fixed',
            left: '-19999px',
            top: 0,
            width: '1280px',
            height: '720px',
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: -10,
          }}
        >
          <StorePopArtboard
            spec={mp4StageSpec}
            customTemplates={customTemplates}
            forceWide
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
          <div className="fixed top-4 right-5 z-60 flex items-center gap-2 opacity-40 hover:opacity-100 transition">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleExportTvMotionMp4(true)}
              className="px-3.5 py-2 rounded-full bg-[#7C3AED] text-white text-xs font-black cursor-pointer"
            >
              랜덤모션 MP4 다운로드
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
              onClick={() => setIsTvOpen(false)}
              className="px-4 py-2 rounded-full bg-black/75 text-white border border-white/25 text-xs font-bold cursor-pointer"
            >
              ✕ 화면 닫기
            </button>
          </div>
          {(() => {
            const sc = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
            return (
              <div
                style={{
                  width: `${Math.round(1280 * sc)}px`,
                  height: `${Math.round(720 * sc)}px`,
                  overflow: 'hidden',
                }}
              >
                <div style={{ transform: `scale(${sc.toFixed(4)})`, transformOrigin: 'top left' }}>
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
