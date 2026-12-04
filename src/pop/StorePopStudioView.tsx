import { StorePopLeftSidebar } from './StorePopLeftSidebar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  ArrowLeftRight,
  Download,
  Eraser,
  FileSpreadsheet,
  FileText,
  FlipHorizontal,
  Layers,
  Maximize2,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  Sparkles,
  Tv,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import { parseDisplayCatalogFile } from './displayExcel';
import { DisplayCatalogEntry } from './displayTypes';
import { openPopTypeSelectModal } from './popModeSelector';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import StorePopArtboard from './StorePopArtboard';
import {
  computeAutoPackageStageLayout,
  createDefaultStorePopSpec,
  cutoutUploadedFile,
  estimateApplianceBaseWidth,
  FORBIDDEN_POP_RULES,
  PackageStageItem,
  StorePopSpec,
  StudioCatalogItem,
} from './storePopStudioConfig';

function triggerOpenAiSettingsModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('himart_open_global_settings_modal', { detail: { tab: 'ai' } })
    );
  }
}

// v3로 격상하여 v90 이하의 기본 탑재 샘플 제품 캐시 완전 초기화
const STUDIO_STATE_STORAGE_KEY = 'himart_store_pop_studio_state_v3';
const STUDIO_QUEUE_STORAGE_KEY = 'himart_store_pop_studio_queue_v3';
const STUDIO_EXCEL_CATALOG_KEY = 'himart_display_pop_catalog_v1';

export interface StorePopStudioViewProps {
  backLabel?: string;
  onBackToHome?: () => void;
}

function loadSavedSpec(): StorePopSpec {
  const fallback = createDefaultStorePopSpec();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STUDIO_STATE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.tpl) {
      return {
        ...fallback,
        ...parsed,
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
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STUDIO_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedExcelCatalog(): DisplayCatalogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STUDIO_EXCEL_CATALOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const StorePopStudioView: React.FC<StorePopStudioViewProps> = ({ backLabel }) => {
  const [spec, setSpec] = useState<StorePopSpec>(() => loadSavedSpec());
  const [queue, setQueue] = useState<StorePopSpec[]>(() => loadSavedQueue());
  const [excelCatalog, setExcelCatalog] = useState<DisplayCatalogEntry[]>(() =>
    loadSavedExcelCatalog()
  );

  const [selectedPkgItemId, setSelectedPkgItemId] = useState<string | null>(null);
  const [modelQuery, setModelQuery] = useState<string>('');
  const [pkgModelInput, setPkgModelInput] = useState<string>('');
  const [showStoreCfg, setShowStoreCfg] = useState<boolean>(false);
  const [aiCutoutBusyKey, setAiCutoutBusyKey] = useState<string | null>(null);

  const [isExcelModalOpen, setIsExcelModalOpen] = useState<boolean>(false);
  const [excelSearch, setExcelSearch] = useState<string>('');
  const [excelLoading, setExcelLoading] = useState<boolean>(false);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const [isTvOpen, setIsTvOpen] = useState<boolean>(false);
  const [tvIdx, setTvIdx] = useState<number>(0);
  const [tvPlaying, setTvPlaying] = useState<boolean>(true);

  const viewportRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState<number>(0.62);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_STATE_STORAGE_KEY, JSON.stringify(spec));
    } catch {
      // quota ignore
    }
  }, [spec]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_QUEUE_STORAGE_KEY, JSON.stringify(queue.slice(0, 24)));
    } catch {
      // quota ignore
    }
  }, [queue]);

  const recalcScale = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const isWide = spec.fmt === 'TV_16_9';
    const natW = isWide ? 1280 : 840;
    const natH = isWide ? 720 : 1188;
    const availW = Math.max(270, vp.clientWidth - 28);
    const availH = Math.max(360, window.innerHeight - 230);
    const next = Math.min(0.95, availW / natW, availH / natH);
    setPreviewScale(Number(next.toFixed(4)));
  }, [spec.fmt]);

  useEffect(() => {
    recalcScale();
    window.addEventListener('resize', recalcScale);
    return () => window.removeEventListener('resize', recalcScale);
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
                    items: prev.pkg.freePlaced ? nextItems : computeAutoPackageStageLayout(nextItems),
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
      setTvIdx((prev) => prev + 1);
    }, 6000);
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
      spec.pkg.subKicker,
      spec.pkg.title,
      spec.pkg.cardBenefitDesc,
      spec.pkg.preedBenefitDesc,
      spec.pkg.condNote,
      spec.store.addr,
    ];
    pool.forEach((txt) => {
      FORBIDDEN_POP_RULES.forEach((r) => {
        if (r.re.test(String(txt || ''))) found.add(r.label);
        r.re.lastIndex = 0;
      });
    });
    return Array.from(found);
  }, [spec]);

  const handleAutoFixCompliance = () => {
    const cleanStr = (v: string) => {
      let out = String(v || '');
      FORBIDDEN_POP_RULES.forEach((r) => {
        out = out.replace(r.re, r.fix);
        r.re.lastIndex = 0;
      });
      return out;
    };
    setSpec((prev) => ({
      ...prev,
      store: { ...prev.store, addr: cleanStr(prev.store.addr) },
      single: {
        ...prev.single,
        kicker: cleanStr(prev.single.kicker),
        lead: cleanStr(prev.single.lead),
        headline: cleanStr(prev.single.headline),
        benefit: cleanStr(prev.single.benefit),
        specs: cleanStr(prev.single.specs),
      },
      display: {
        ...prev.display,
        badgeText: cleanStr(prev.display.badgeText),
        headline: cleanStr(prev.display.headline),
        benefit: cleanStr(prev.display.benefit),
      },
      pkg: {
        ...prev.pkg,
        subKicker: cleanStr(prev.pkg.subKicker),
        title: cleanStr(prev.pkg.title),
        cardBenefitDesc: cleanStr(prev.pkg.cardBenefitDesc),
        preedBenefitDesc: cleanStr(prev.pkg.preedBenefitDesc),
        condNote: cleanStr(prev.pkg.condNote),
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
        ex.modelName.toUpperCase().includes(q) ||
        ex.category.toUpperCase().includes(q) ||
        ex.brand.toUpperCase().includes(q)
      ) {
        results.push({
          m: ex.modelName,
          b: ex.brand || '',
          c: ex.category,
          s: ex.specLine,
          p: ex.listPrice > 0 ? String(Math.round((ex.listPrice / 10000) * 10) / 10) : '',
          f:
            ex.salePrice > 0
              ? String(Math.round((ex.salePrice / 10000) * 10) / 10)
              : ex.finalBenefitPrice > 0
              ? String(Math.round((ex.finalBenefitPrice / 10000) * 10) / 10)
              : '',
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
          if (res.needsApiKey) {
            triggerOpenAiSettingsModal();
          }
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
          notify(res.errorMessage || `「${code}」 품목을 추가했습니다. 사진을 올리거나 Ctrl+V로 붙여넣을 수 있습니다.`);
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
                    cat: it.cat && it.cat !== '품목명 입력' ? it.cat : res.brandCat || it.cat,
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
      const maxZ = Math.max(1, ...prev.pkg.items.map((i) => i.z || 1));
      const minZ = Math.min(1, ...prev.pkg.items.map((i) => i.z || 1));
      return {
        ...prev,
        pkg: {
          ...prev.pkg,
          freePlaced: true,
          items: prev.pkg.items.map((it) => {
            if (it.id !== selectedPkgItemId) return it;
            if (action === 'bigger')
              return { ...it, scale: Math.min(2.35, Number(((it.scale || 1) * 1.12).toFixed(3))) };
            if (action === 'smaller')
              return { ...it, scale: Math.max(0.42, Number(((it.scale || 1) * 0.89).toFixed(3))) };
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
          ...(prev[section] as any),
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
      },
      pkg: {
        ...clean.pkg,
        saleMode: prev.pkg.saleMode,
        subMonths: prev.pkg.subMonths,
        period: prev.pkg.period,
      },
    }));
    notify('제품·가격 입력란을 깨끗하게 비웠습니다.');
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelLoading(true);
    try {
      const parsed = await parseDisplayCatalogFile(file);
      if (!parsed.length) {
        notify('파일에서 유효한 모델·가격 행을 찾지 못했습니다.');
      } else {
        setExcelCatalog(parsed);
        try {
          localStorage.setItem(STUDIO_EXCEL_CATALOG_KEY, JSON.stringify(parsed.slice(0, 1500)));
        } catch {
          // ignore
        }
        notify(`엑셀 파일에서 ${parsed.length}개 모델을 불러왔습니다.`);
      }
    } catch {
      notify('엑셀 파일을 읽는 중 오류가 발생했습니다.');
    } finally {
      setExcelLoading(false);
      e.target.value = '';
    }
  };

  const buildPrintTargetSpecs = (useQueue: boolean): StorePopSpec[] => {
    if (useQueue && queue.length > 0) return queue;
    return [spec];
  };

  const [printTargets, setPrintTargets] = useState<StorePopSpec[]>(() => [spec]);
  useEffect(() => {
    setPrintTargets([spec]);
  }, [spec]);

  const triggerBrowserPrint = (useQueue = false) => {
    const list = buildPrintTargetSpecs(useQueue);
    setPrintTargets(list);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const exportStudioPdf = async (useQueue = false) => {
    const list = buildPrintTargetSpecs(useQueue);
    setPrintTargets(list);
    setIsExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 140));
      const mount = document.getElementById('store-pop-print-mount');
      if (!mount) return;
      const origCss = mount.style.cssText;
      mount.classList.remove('hidden');
      mount.style.cssText =
        'display:block;position:fixed;left:-20000px;top:0;background:#ffffff;z-index:-1;pointer-events:none;';

      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      const sheets = mount.querySelectorAll('.store-print-sheet');
      if (!sheets.length) {
        mount.style.cssText = origCss;
        mount.classList.add('hidden');
        return;
      }

      const isA3 = spec.fmt === 'A3';
      const isLand = spec.fmt === 'A5_2UP' || spec.fmt === 'TV_16_9';
      const pdf = new jsPDF({
        orientation: isLand ? 'landscape' : 'portrait',
        unit: 'mm',
        format: isA3 ? 'a3' : 'a4',
      });
      const wMm = isA3 ? 297 : isLand ? 297 : 210;
      const hMm = isA3 ? 420 : isLand ? 210 : 297;

      for (let i = 0; i < sheets.length; i++) {
        const el = sheets[i] as HTMLElement;
        const dataUrl = await toJpeg(el, {
          quality: 0.96,
          backgroundColor: '#ffffff',
          pixelRatio: 2.4,
        });
        if (i > 0) pdf.addPage();
        pdf.addImage(dataUrl, 'JPEG', 0, 0, wMm, hMm);
      }

      const label =
        (spec.tpl === 'package'
          ? spec.pkg.title
          : spec.tpl === 'display'
          ? spec.display.modelCode
          : spec.single.modelCode) || '양식';
      pdf.save(`[매장POP]_${spec.store.branchName}_${spec.tpl}_${spec.fmt}_${label}.pdf`);

      mount.style.cssText = origCss;
      mount.classList.add('hidden');
      notify('고해상도 PDF 다운로드가 완료되었습니다.');
    } catch {
      notify('PDF 생성 중 오류가 발생해 브라우저 인쇄 창을 엽니다.');
      window.print();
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
      a.remove();
      notify('고해상도 PNG 이미지를 저장했습니다.');
    } catch {
      notify('PNG 저장 중 오류가 발생했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const pxPerMm = 96 / 25.4;
  const isWideMode = spec.fmt === 'TV_16_9';
  const natW = isWideMode ? 1280 : 840;
  const natH = isWideMode ? 720 : 1188;

  const renderPrintSheets = (targets: StorePopSpec[]) => {
    if (spec.fmt === 'A5_2UP') {
      const padded = targets.length >= 2 ? targets : [targets[0], targets[0]];
      const pairs: Array<[StorePopSpec, StorePopSpec]> = [];
      for (let i = 0; i < padded.length; i += 2) {
        pairs.push([padded[i], padded[i + 1] || padded[i]]);
      }
      const cellScale = (148.5 * pxPerMm) / 840;
      return pairs.map(([leftSp, rightSp], idx) => (
        <div
          key={idx}
          className="store-print-sheet"
          style={{
            width: '297mm',
            height: '209.6mm',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            overflow: 'hidden',
            background: '#ffffff',
            pageBreakAfter: idx < pairs.length - 1 ? 'always' : 'auto',
          }}
        >
          <div style={{ overflow: 'hidden', position: 'relative' }}>
            <div style={{ transform: `scale(${cellScale.toFixed(5)})`, transformOrigin: 'top left' }}>
              <StorePopArtboard spec={leftSp} forceWide={false} />
            </div>
          </div>
          <div style={{ overflow: 'hidden', position: 'relative', borderLeft: '0.3mm dashed #9A9A9A' }}>
            <div style={{ transform: `scale(${cellScale.toFixed(5)})`, transformOrigin: 'top left' }}>
              <StorePopArtboard spec={rightSp} forceWide={false} />
            </div>
          </div>
        </div>
      ));
    }

    if (spec.fmt === 'A3') {
      const a3Scale = (297 * pxPerMm) / 840;
      return targets.map((sp, idx) => (
        <div
          key={idx}
          className="store-print-sheet"
          style={{
            width: '297mm',
            height: '419.6mm',
            overflow: 'hidden',
            background: '#ffffff',
            pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
          }}
        >
          <div style={{ transform: `scale(${a3Scale.toFixed(5)})`, transformOrigin: 'top left' }}>
            <StorePopArtboard spec={sp} forceWide={false} />
          </div>
        </div>
      ));
    }

    if (spec.fmt === 'TV_16_9') {
      const tvScale = (297 * pxPerMm) / 1280;
      return targets.map((sp, idx) => (
        <div
          key={idx}
          className="store-print-sheet"
          style={{
            width: '297mm',
            height: '209.6mm',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#111113',
            overflow: 'hidden',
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
              <StorePopArtboard spec={sp} forceWide />
            </div>
          </div>
        </div>
      ));
    }

    const a4Scale = (210 * pxPerMm) / 840;
    return targets.map((sp, idx) => (
      <div
        key={idx}
        className="store-print-sheet"
        style={{
          width: '210mm',
          height: '296.6mm',
          overflow: 'hidden',
          background: '#ffffff',
          pageBreakAfter: idx < targets.length - 1 ? 'always' : 'auto',
        }}
      >
        <div style={{ transform: `scale(${a4Scale.toFixed(5)})`, transformOrigin: 'top left' }}>
          <StorePopArtboard spec={sp} forceWide={false} />
        </div>
      </div>
    ));
  };

  const pageCssRule =
    spec.fmt === 'A3'
      ? '@media print { @page { size: A3 portrait !important; margin: 0 !important; } }'
      : spec.fmt === 'A5_2UP' || spec.fmt === 'TV_16_9'
      ? '@media print { @page { size: A4 landscape !important; margin: 0 !important; } }'
      : '@media print { @page { size: A4 portrait !important; margin: 0 !important; } }';

  const filteredExcelRows = useMemo(() => {
    const q = excelSearch.trim().toUpperCase();
    if (!q) return excelCatalog.slice(0, 60);
    return excelCatalog
      .filter((r) =>
        `${r.modelName} ${r.brand} ${r.category} ${r.specLine}`.toUpperCase().includes(q)
      )
      .slice(0, 80);
  }, [excelCatalog, excelSearch]);

  const tvList = queue.length > 0 ? queue : [spec];
  const activeTvSpec = tvList[((tvIdx % tvList.length) + tvList.length) % tvList.length];

  return (
    <div className="min-h-screen bg-[#EDECE8] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100">
      <style>{pageCssRule}</style>

      <header
        style={{ top: 'var(--app-header-h, 0px)' }}
        className="no-print sticky z-20 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#D1D6DB] dark:border-slate-800 shadow-2xs"
      >
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0" data-back-label={backLabel || '홈'}>
            <h1 className="text-[15px] sm:text-[16.5px] font-black tracking-tight text-[#191F28] dark:text-white whitespace-nowrap">
              매장 디자이너 POP 스튜디오
            </h1>
            <button
              type="button"
              onClick={() => openPopTypeSelectModal()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 text-[11px] font-extrabold hover:bg-rose-100 transition cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3 h-3 shrink-0" />
              <span>구독·매장 POP 전환</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            <button
              type="button"
              onClick={handleClearProductInputs}
              title="지점명과 디자인 틀은 유지하고 입력된 제품·가격만 초기화"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">입력 비우기</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-extrabold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>엑셀 연동</span>
              {excelCatalog.length > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-[#1B64DA] text-white text-[10px] font-black">
                  {excelCatalog.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => triggerOpenAiSettingsModal()}
              title="통합앱 Gemini AI 키 확인 및 설정"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI 설정</span>
            </button>

            <button
              type="button"
              onClick={() => setIsTvOpen(true)}
              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5" />
              <span>TV 재생</span>
            </button>

            <button
              type="button"
              onClick={() => void exportSinglePng()}
              disabled={isExporting}
              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>

            <button
              type="button"
              onClick={() => triggerBrowserPrint(false)}
              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-[#191F28] dark:bg-slate-700 text-white text-xs font-extrabold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>인쇄</span>
            </button>

            <button
              type="button"
              onClick={() => void exportStudioPdf(false)}
              disabled={isExporting}
              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-extrabold cursor-pointer disabled:opacity-40"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isExporting ? '생성중' : 'PDF'}</span>
            </button>
          </div>
        </div>
      </header>

      {complianceHits.length > 0 && (
        <div className="no-print bg-[#FFF6E5] border-b-2 border-[#D97706] px-4 py-2 flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-[#78350F]">
          <span>
            표기 점검 알림: 매장 외부 노출 금지 표현이 감지되었습니다 ({complianceHits.join(', ')})
          </span>
          <button
            type="button"
            onClick={handleAutoFixCompliance}
            className="px-3 py-1 rounded-lg bg-[#B45309] text-white font-extrabold cursor-pointer"
          >
            표준 문구로 일괄 교정
          </button>
        </div>
      )}

      <div className="no-print max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[430px_minmax(0,1fr)]">
        <StorePopLeftSidebar
          spec={spec}
          setSpec={setSpec}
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
          notify={notify}
        />

        <div className="flex flex-col min-w-0">
          <div className="bg-white dark:bg-[#131C2E] border-b border-[#E5E8EB] dark:border-slate-800 px-4 py-2 flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-black text-[#4E5968] dark:text-slate-300 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-[#E60012]" />
              <span>디자인 틀 빠른 전환:</span>
            </span>
            {[
              {
                id: 'm',
                label: '월별 갤러리형',
                active: spec.tpl === 'monthly',
                apply: () => setSpec((p) => ({ ...p, tpl: 'monthly' })),
              },
              {
                id: 'la',
                label: '한정특가 A (도어버스터)',
                active: spec.tpl === 'limited' && spec.limitedVariant === 'A',
                apply: () => setSpec((p) => ({ ...p, tpl: 'limited', limitedVariant: 'A' })),
              },
              {
                id: 'lb',
                label: '한정특가 B (VIP 바우처)',
                active: spec.tpl === 'limited' && spec.limitedVariant === 'B',
                apply: () => setSpec((p) => ({ ...p, tpl: 'limited', limitedVariant: 'B' })),
              },
              {
                id: 'ps',
                label: '세트 · 일반 쇼룸',
                active: spec.tpl === 'package' && spec.pkg.saleMode === 'sale',
                apply: () =>
                  setSpec((p) => ({ ...p, tpl: 'package', pkg: { ...p.pkg, saleMode: 'sale' } })),
              },
              {
                id: 'pb',
                label: '세트 · 다품목 구독',
                active: spec.tpl === 'package' && spec.pkg.saleMode === 'sub',
                apply: () =>
                  setSpec((p) => ({ ...p, tpl: 'package', pkg: { ...p.pkg, saleMode: 'sub' } })),
              },
              {
                id: 'da',
                label: '전시 A (정품 보증서)',
                active: spec.tpl === 'display' && spec.displayVariant === 'A',
                apply: () => setSpec((p) => ({ ...p, tpl: 'display', displayVariant: 'A' })),
              },
              {
                id: 'db',
                label: '전시 B (클리어런스)',
                active: spec.tpl === 'display' && spec.displayVariant === 'B',
                apply: () => setSpec((p) => ({ ...p, tpl: 'display', displayVariant: 'B' })),
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSelectedPkgItemId(null);
                  tab.apply();
                }}
                className={`px-2.5 py-1 rounded-full border text-[11.5px] font-extrabold transition cursor-pointer ${
                  tab.active
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                    : 'border-[#D1D6DB] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 hover:border-[#191F28]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {spec.tpl === 'package' && (
            <div className="bg-[#191F28] text-white px-4 py-2 flex items-center justify-between gap-2 flex-wrap text-xs">
              <span className="font-bold text-slate-200">
                무대 위 제품 실사를 <b>터치(마우스)로 끌어서 위치 이동</b>하거나 우측 하단 <b>↘ 핸들</b>로 크기를 조절하세요.
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={!selectedPkgItemId}
                  onClick={() => adjustSelectedPkgItem('bigger')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 disabled:opacity-35 font-extrabold cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>크게</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedPkgItemId}
                  onClick={() => adjustSelectedPkgItem('smaller')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 disabled:opacity-35 font-extrabold cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                  <span>작게</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedPkgItemId}
                  onClick={() => adjustSelectedPkgItem('front')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 disabled:opacity-35 font-extrabold cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>맨앞으로</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedPkgItemId}
                  onClick={() => adjustSelectedPkgItem('flip')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 disabled:opacity-35 font-extrabold cursor-pointer"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>좌우반전</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustSelectedPkgItem('auto')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1B64DA] hover:bg-blue-500 font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>자동정렬</span>
                </button>
              </div>
            </div>
          )}

          <div
            ref={viewportRef}
            className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 overflow-x-hidden"
          >
            <p className="text-xs font-bold text-[#4E5968] dark:text-slate-400 mb-3 text-center">
              포스터 위의 <b>지점명 · 제목 · 모델명 · 금액</b>을 직접 클릭해 수정하거나, 제품 캡처 이미지를 <b>Ctrl+V</b>로 바로 붙여넣을 수 있습니다.
            </p>
            <div
              style={{
                width: `${Math.ceil(natW * previewScale)}px`,
                height: `${Math.ceil(natH * previewScale)}px`,
                position: 'relative',
              }}
            >
              <div
                id="live-artboard-capture"
                style={{
                  transform: `scale(${previewScale})`,
                  transformOrigin: 'top left',
                  boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
                }}
              >
                <StorePopArtboard
                  spec={spec}
                  forceWide={isWideMode}
                  interactive
                  selectedPkgItemId={selectedPkgItemId}
                  onSelectPkgItem={setSelectedPkgItemId}
                  onUpdatePkgItemTransform={handleUpdatePkgTransform}
                  onInlineEdit={handleInlineEdit}
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#131C2E] border-t border-[#D1D6DB] dark:border-slate-800 px-4 py-3 flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                const copy: StorePopSpec = JSON.parse(
                  JSON.stringify({ ...spec, id: 'q_' + Date.now().toString(36) })
                );
                setQueue((prev) => [...prev, copy]);
                notify('현재 POP를 출력·TV 보관함에 담았습니다.');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>보관함에 담기 ({queue.length})</span>
            </button>

            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto py-0.5">
              {queue.length === 0 ? (
                <span className="text-xs text-[#6B7684]">
                  여러 장을 담아두면 A5 2분할 나란히 인쇄 · 다중 PDF · TV 자동 슬라이드쇼로 활용할 수 있습니다.
                </span>
              ) : (
                queue.map((qItem, idx) => {
                  const title =
                    qItem.tpl === 'package'
                      ? `[세트] ${qItem.pkg.title}`
                      : qItem.tpl === 'display'
                      ? `[전시] ${qItem.display.modelCode || '진열특가'}`
                      : `[${qItem.month}월] ${qItem.single.modelCode || qItem.single.headline}`;
                  return (
                    <div
                      key={qItem.id || idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 text-xs font-bold whitespace-nowrap"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSpec(JSON.parse(JSON.stringify(qItem)));
                          notify('보관함 시안을 불러왔습니다.');
                        }}
                        className="cursor-pointer hover:underline"
                      >
                        {title}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQueue((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#8B95A1] hover:text-[#E60012] font-black cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {queue.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerBrowserPrint(true)}
                  className="h-8 px-3 rounded-lg border border-[#191F28] text-xs font-extrabold cursor-pointer"
                >
                  보관함 일괄 인쇄
                </button>
                <button
                  type="button"
                  onClick={() => void exportStudioPdf(true)}
                  className="h-8 px-3 rounded-lg bg-[#E60012] text-white text-xs font-extrabold cursor-pointer"
                >
                  보관함 PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <FlagshipModalShell
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        title="엑셀 재고·행사표 검색 및 업로드"
        subtitle="엑셀(.xlsx, .xls, .csv) 파일을 올리고 모델을 클릭하면 가격 입력과 동시에 AI 실사 누끼가 실행됩니다."
        icon={<FileSpreadsheet className="w-5 h-5 text-[#1B64DA]" />}
        maxWidthClass="max-w-2xl"
        zIndexClass="z-50 no-print"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#1B64DA] text-white text-xs font-extrabold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{excelLoading ? '분석 중...' : '엑셀·CSV 파일 업로드'}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                hidden
                onChange={(e) => void handleExcelUpload(e)}
              />
            </label>
            <input
              type="search"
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
              <div className="p-8 text-center text-xs text-[#6B7684]">
                업로드된 엑셀 모델이 없습니다. 상단 버튼으로 진열장부나 행사 엑셀 파일을 업로드해 주세요.
              </div>
            ) : (
              filteredExcelRows.map((row) => (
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
                      p: row.listPrice > 0 ? String(Math.round((row.listPrice / 10000) * 10) / 10) : '',
                      f:
                        row.salePrice > 0
                          ? String(Math.round((row.salePrice / 10000) * 10) / 10)
                          : row.finalBenefitPrice > 0
                          ? String(Math.round((row.finalBenefitPrice / 10000) * 10) / 10)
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
                      <div className="text-[11px] text-[#6B7684] truncate mt-0.5">{row.specLine}</div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    {row.listPrice > 0 && (
                      <div className="text-[10.5px] text-[#8B95A1] line-through">
                        {row.listPrice.toLocaleString()}원
                      </div>
                    )}
                    <div className="text-xs font-black text-[#E60012]">
                      {(row.salePrice || row.finalBenefitPrice).toLocaleString()}원
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </FlagshipModalShell>

      {isTvOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black flex items-center justify-center">
          <div className="fixed top-4 right-5 z-60 flex items-center gap-2 opacity-30 hover:opacity-100 transition">
            <button
              type="button"
              onClick={() => setTvIdx((p) => p - 1)}
              className="px-3 py-1.5 rounded-full bg-black/80 text-white border border-white/30 text-xs font-extrabold cursor-pointer"
            >
              ◀ 이전
            </button>
            <button
              type="button"
              onClick={() => setTvPlaying((p) => !p)}
              className="px-3 py-1.5 rounded-full bg-black/80 text-white border border-white/30 text-xs font-extrabold cursor-pointer"
            >
              {tvPlaying ? '자동순환 일시정지' : '자동순환 재생'}
            </button>
            <button
              type="button"
              onClick={() => setTvIdx((p) => p + 1)}
              className="px-3 py-1.5 rounded-full bg-black/80 text-white border border-white/30 text-xs font-extrabold cursor-pointer"
            >
              다음 ▶
            </button>
            <button
              type="button"
              onClick={() => setIsTvOpen(false)}
              className="px-3 py-1.5 rounded-full bg-[#E60012] text-white text-xs font-extrabold cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 inline mr-1" />
              닫기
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
                  <StorePopArtboard spec={activeTvSpec} forceWide />
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {toast && (
        <div className="no-print fixed left-1/2 bottom-6 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#191F28] text-white border border-white/30 shadow-xl text-xs font-extrabold">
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
