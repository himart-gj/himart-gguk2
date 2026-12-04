import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { toJpeg } from 'html-to-image';
import jsPDF from 'jspdf';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import { inferCategoryFromModelCode } from '../utils/aiImageParser';
import DisplayPopCard, {
  DISPLAY_A3_PRINT_SCALE,
  DISPLAY_BASE_H_PX,
  DISPLAY_BASE_W_PX,
} from './DisplayPopCard';
import {
  inferBrandFromModelOrText,
  parseDisplayCatalogFile,
  parseNumericPrice,
} from './displayExcel';
import {
  DEFAULT_EXTRA_BENEFIT_LABEL,
  DISPLAY_BADGE_OPTIONS,
  DisplayCatalogEntry,
  DisplayPopItem,
  DisplayPopPaperSize,
} from './displayTypes';
import { openPopTypeSelectModal } from './popModeSelector';

const DISPLAY_ITEMS_STORAGE_KEY = 'himart_display_pop_items_v1';
const DISPLAY_CATALOG_STORAGE_KEY = 'himart_display_pop_catalog_v1';

// A4 세로 인쇄 안전 배율 (148.5×210mm 기준 × 1.34 = 199×281.4mm, 사방 약 5.5mm 여백 확보로 2페이지 넘침·테두리 잘림 원천 차단)
const DISPLAY_A4_SAFE_PRINT_SCALE = 1.34;

function loadStoredDisplayItems(): DisplayPopItem[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DISPLAY_ITEMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredDisplayCatalog(): DisplayCatalogEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DISPLAY_CATALOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatInputMoney(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  return new Intl.NumberFormat('ko-KR').format(Math.round(num));
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dpop-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// A4 2분할 인쇄뷰 화면 반응형 래퍼
const ResponsiveTwoUpSheetPreview: React.FC<{
  leftItem: DisplayPopItem;
  rightItem: DisplayPopItem | null;
  sheetIndex: number;
  onEdit: (item: DisplayPopItem) => void;
  onDelete: (id: string) => void;
}> = ({ leftItem, rightItem, sheetIndex, onEdit, onDelete }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const baseSheetW = DISPLAY_BASE_W_PX * 2 + 2; // 1124.5px (297mm @ 96DPI)
  const baseSheetH = DISPLAY_BASE_H_PX; // 793.7px (210mm @ 96DPI)
  const [scale, setScale] = useState(0.82);

  useEffect(() => {
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) {
          setScale(Math.min(0.95, w / baseSheetW));
        }
      }
    });
    if (wrapRef.current) obs.observe(wrapRef.current);
    return () => obs.disconnect();
  }, [baseSheetW]);

  const scaledW = Math.round(baseSheetW * scale);
  const scaledH = Math.round(baseSheetH * scale);

  return (
    <div ref={wrapRef} className="w-full flex flex-col items-center">
      {/* 시트 상단 빠른 편집 툴바 */}
      <div
        className="w-full mb-2 rounded-xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs"
        style={{ maxWidth: `${Math.max(320, scaledW)}px` }}
      >
        <span className="font-extrabold text-[#191F28] dark:text-slate-100">
          📄 A4 2분할 시트 #{sheetIndex + 1} (가로 A4 1장 → A5 가격표 2장 재단)
        </span>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg">
            <span className="font-bold text-slate-600 dark:text-slate-300 max-w-[130px] truncate">
              좌: {leftItem.modelName}
            </span>
            <button
              type="button"
              onClick={() => onEdit(leftItem)}
              className="text-[#1B64DA] dark:text-blue-400 font-extrabold hover:underline ml-1 cursor-pointer"
            >
              수정
            </button>
            <button
              type="button"
              onClick={() => onDelete(leftItem.id)}
              className="text-[#E60012] dark:text-rose-400 font-extrabold hover:underline ml-1 cursor-pointer"
            >
              삭제
            </button>
          </div>
          {rightItem && rightItem.id !== leftItem.id && (
            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg">
              <span className="font-bold text-slate-600 dark:text-slate-300 max-w-[130px] truncate">
                우: {rightItem.modelName}
              </span>
              <button
                type="button"
                onClick={() => onEdit(rightItem)}
                className="text-[#1B64DA] dark:text-blue-400 font-extrabold hover:underline ml-1 cursor-pointer"
              >
                수정
            </button>
              <button
                type="button"
                onClick={() => onDelete(rightItem.id)}
                className="text-[#E60012] dark:text-rose-400 font-extrabold hover:underline ml-1 cursor-pointer"
              >
                삭제
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 실제 A4 가로 용지 2분할 인쇄뷰 */}
      <div
        className="relative overflow-hidden shadow-xl border border-slate-300 bg-white"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        <div
          className="pop-card-print bg-white flex items-center relative origin-top-left"
          style={{
            width: `${baseSheetW}px`,
            height: `${baseSheetH}px`,
            transform: `scale(${scale})`,
          }}
        >
          <div className="w-[148.5mm] h-[210mm] shrink-0 flex items-center justify-center">
            <DisplayPopCard item={leftItem} paperSize="a4-2up" isPrintSheet={true} />
          </div>

          {/* 중앙 재단 점선 */}
          <div className="h-full w-[2px] relative flex flex-col items-center justify-between py-3 z-20 pointer-events-none">
            <span className="text-[11px] font-black text-slate-400 bg-white px-0.5">✂</span>
            <div className="flex-1 border-l-2 border-dashed border-slate-400/80" />
            <span className="text-[11px] font-black text-slate-400 bg-white px-0.5">✂</span>
          </div>

          <div className="w-[148.5mm] h-[210mm] shrink-0 flex items-center justify-center">
            {rightItem ? (
              <DisplayPopCard item={rightItem} paperSize="a4-2up" isPrintSheet={true} />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-200 m-3 rounded-2xl text-slate-400">
                <span className="text-sm font-extrabold">우측 비움 (A5 1장만 인쇄)</span>
                <span className="text-xs font-medium mt-1">
                  상단 &lsquo;홀수 장 2매 복제&rsquo;를 켜면 같은 모델이 2장 인쇄됩니다
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export interface DisplayPopPrinterViewProps {
  backLabel?: string;
}

export const DisplayPopPrinterView: React.FC<DisplayPopPrinterViewProps> = ({ backLabel }) => {
  const [items, setItems] = useState<DisplayPopItem[]>(() => loadStoredDisplayItems());
  const [catalog, setCatalog] = useState<DisplayCatalogEntry[]>(() =>
    loadStoredDisplayCatalog()
  );

  const [paperSize, setPaperSize] = useState<DisplayPopPaperSize>('a4-portrait');
  const [duplicateOddIn2Up, setDuplicateOddIn2Up] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [onlySelectedPrint, setOnlySelectedPrint] = useState<boolean>(false);

  // 직접 입력 / 수정 폼 상태
  const [isFormExpanded, setIsFormExpanded] = useState<boolean>(() => {
    return loadStoredDisplayItems().length === 0;
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [brand, setBrand] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [modelName, setModelName] = useState<string>('');
  const [specLine, setSpecLine] = useState<string>('');
  const [listPrice, setListPrice] = useState<number>(0);
  const [salePrice, setSalePrice] = useState<number>(0);
  const [showExtraBenefit, setShowExtraBenefit] = useState<boolean>(false);
  const [extraBenefitLabel, setExtraBenefitLabel] = useState<string>(
    DEFAULT_EXTRA_BENEFIT_LABEL
  );
  const [finalBenefitPrice, setFinalBenefitPrice] = useState<number>(0);
  const [badgeText, setBadgeText] = useState<string>(DISPLAY_BADGE_OPTIONS[0]);
  const [showTrustPills, setShowTrustPills] = useState<boolean>(true);
  const [showStoreFooter, setShowStoreFooter] = useState<boolean>(true);

  // 파일 업로드 및 검색 모달 상태
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState<boolean>(false);
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [selectedCatalogIds, setSelectedCatalogIds] = useState<string[]>([]);
  const [fileLoading, setFileLoading] = useState<boolean>(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // 개별 카드 단독 인쇄/PDF 작업 큐
  const [singleJob, setSingleJob] = useState<{
    item: DisplayPopItem;
    action: 'print' | 'pdf';
  } | null>(null);

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isCatalogModalOpen) {
      try {
        window.history.pushState({ appGuard: true, tag: 'display-pop-catalog' }, '');
      } catch {
        // ignore
      }
    }
    (window as any).__subViewBackHandler = (): boolean => {
      if (isCatalogModalOpen) {
        setIsCatalogModalOpen(false);
        return true;
      }
      return false;
    };
    return () => {
      delete (window as any).__subViewBackHandler;
    };
  }, [isCatalogModalOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(DISPLAY_ITEMS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota error
    }
  }, [items]);

  useEffect(() => {
    try {
      // 최대 1,500행까지 로컬 캐시 보관 (용량 초과 방지)
      localStorage.setItem(
        DISPLAY_CATALOG_STORAGE_KEY,
        JSON.stringify(catalog.slice(0, 1500))
      );
    } catch {
      // ignore quota error
    }
  }, [catalog]);

  const notify = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const resetForm = () => {
    setEditingId(null);
    setBrand('');
    setCategory('');
    setModelName('');
    setSpecLine('');
    setListPrice(0);
    setSalePrice(0);
    setShowExtraBenefit(false);
    setExtraBenefitLabel(DEFAULT_EXTRA_BENEFIT_LABEL);
    setFinalBenefitPrice(0);
    setBadgeText(DISPLAY_BADGE_OPTIONS[0]);
  };

  const handleModelInputChange = (val: string) => {
    setModelName(val);
    const trimmed = val.trim();
    if (trimmed.length >= 3) {
      if (!brand.trim()) {
        const inferredB = inferBrandFromModelOrText(trimmed);
        if (inferredB) setBrand(inferredB);
      }
      if (!category.trim()) {
        const inferredC = inferCategoryFromModelCode(trimmed, '');
        if (inferredC && inferredC !== '가전품목') {
          setCategory(inferredC);
        }
      }
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanModel = modelName.trim();
    if (!cleanModel) {
      notify('모델명을 입력해 주세요.');
      return;
    }
    if (salePrice <= 0) {
      notify('전시 특가 금액(제품 금액)을 입력해 주세요.');
      return;
    }

    const inferredCat = inferCategoryFromModelCode(cleanModel, category.trim());
    const finalCat =
      category.trim() || (inferredCat !== '가전품목' ? inferredCat : '매장 전시 가전');
    const finalBrand = inferBrandFromModelOrText(cleanModel, brand.trim());

    const payload: DisplayPopItem = {
      id: editingId || createId(),
      brand: finalBrand,
      category: finalCat,
      modelName: cleanModel,
      specLine: specLine.trim(),
      listPrice: Math.max(0, listPrice),
      salePrice: Math.max(0, salePrice),
      showExtraBenefit,
      extraBenefitLabel: extraBenefitLabel.trim() || DEFAULT_EXTRA_BENEFIT_LABEL,
      finalBenefitPrice: showExtraBenefit ? Math.max(0, finalBenefitPrice) : 0,
      badgeText,
      showTrustPills,
      showStoreFooter,
    };

    if (editingId) {
      setItems((prev) => prev.map((it) => (it.id === editingId ? payload : it)));
      notify(`[${cleanModel}] 전시 POP 정보가 수정되었습니다.`);
      resetForm();
    } else {
      setItems((prev) => [payload, ...prev]);
      notify(`[${cleanModel}] 전시 POP 목록에 추가되었습니다.`);
      resetForm();
    }
  };

  const handleEditItem = (item: DisplayPopItem) => {
    setEditingId(item.id);
    setBrand(item.brand);
    setCategory(item.category);
    setModelName(item.modelName);
    setSpecLine(item.specLine);
    setListPrice(item.listPrice);
    setSalePrice(item.salePrice);
    setShowExtraBenefit(item.showExtraBenefit);
    setExtraBenefitLabel(item.extraBenefitLabel || DEFAULT_EXTRA_BENEFIT_LABEL);
    setFinalBenefitPrice(item.finalBenefitPrice);
    setBadgeText(item.badgeText || DISPLAY_BADGE_OPTIONS[0]);
    setShowTrustPills(item.showTrustPills);
    setShowStoreFooter(item.showStoreFooter);
    setIsFormExpanded(true);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (editingId === id) resetForm();
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      setOnlySelectedPrint(next.length > 0);
      return next;
    });
  };

  const handleCatalogFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileLoading(true);
    setFileError(null);
    try {
      const parsed = await parseDisplayCatalogFile(file);
      if (parsed.length === 0) {
        setFileError('파일에서 모델명이나 상품 행을 찾지 못했습니다. 내용을 확인해 주세요.');
      } else {
        setCatalog(parsed);
        setSelectedCatalogIds([]);
        setCatalogSearch('');
        notify(`📂 [${file.name}] 총 ${parsed.length}개 모델을 검색 목록에 불러왔습니다.`);
      }
    } catch (err: any) {
      setFileError(err?.message || '파일을 읽는 중 오류가 발생했습니다.');
    } finally {
      setFileLoading(false);
      if (e.target) e.target.value = '';
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return catalog.slice(0, 120);
    const tokens = q.split(/\s+/).filter(Boolean);
    return catalog
      .filter((entry) => {
        const hay = `${entry.brand} ${entry.category} ${entry.modelName} ${entry.specLine} ${entry.rawRowText}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 150);
  }, [catalog, catalogSearch]);

  const loadCatalogEntryIntoForm = (entry: DisplayCatalogEntry) => {
    setEditingId(null);
    setBrand(entry.brand);
    setCategory(entry.category);
    setModelName(entry.modelName);
    setSpecLine(entry.specLine);
    setListPrice(entry.listPrice);
    setSalePrice(entry.salePrice);
    if (entry.finalBenefitPrice > 0) {
      setShowExtraBenefit(true);
      setFinalBenefitPrice(entry.finalBenefitPrice);
    } else {
      setShowExtraBenefit(false);
      setFinalBenefitPrice(0);
    }
    setIsCatalogModalOpen(false);
    setIsFormExpanded(true);
    notify(`[${entry.modelName}] 정보를 입력칸에 불러왔습니다. 금액 확인 후 추가해 주세요.`);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const addCatalogEntryDirectly = (entry: DisplayCatalogEntry) => {
    if (entry.salePrice <= 0) {
      loadCatalogEntryIntoForm(entry);
      return;
    }
    const newItem: DisplayPopItem = {
      id: createId(),
      brand: entry.brand,
      category: entry.category || '매장 전시 가전',
      modelName: entry.modelName,
      specLine: entry.specLine,
      listPrice: entry.listPrice,
      salePrice: entry.salePrice,
      showExtraBenefit: entry.finalBenefitPrice > 0,
      extraBenefitLabel: DEFAULT_EXTRA_BENEFIT_LABEL,
      finalBenefitPrice: entry.finalBenefitPrice,
      badgeText,
      showTrustPills,
      showStoreFooter,
      rawRowText: entry.rawRowText,
    };
    setItems((prev) => [newItem, ...prev]);
    notify(`[${entry.modelName}] 전시 POP 목록에 바로 추가되었습니다.`);
  };

  const handleBulkAddSelectedCatalog = () => {
    const picked = catalog.filter((c) => selectedCatalogIds.includes(c.id));
    if (picked.length === 0) return;
    const valid = picked.filter((c) => c.salePrice > 0);
    if (valid.length === 0) {
      loadCatalogEntryIntoForm(picked[0]);
      return;
    }
    const created: DisplayPopItem[] = valid.map((entry) => ({
      id: createId(),
      brand: entry.brand,
      category: entry.category || '매장 전시 가전',
      modelName: entry.modelName,
      specLine: entry.specLine,
      listPrice: entry.listPrice,
      salePrice: entry.salePrice,
      showExtraBenefit: entry.finalBenefitPrice > 0,
      extraBenefitLabel: DEFAULT_EXTRA_BENEFIT_LABEL,
      finalBenefitPrice: entry.finalBenefitPrice,
      badgeText,
      showTrustPills,
      showStoreFooter,
      rawRowText: entry.rawRowText,
    }));
    setItems((prev) => [...created, ...prev]);
    setSelectedCatalogIds([]);
    setIsCatalogModalOpen(false);
    notify(`총 ${created.length}개 모델이 전시 POP 목록에 추가되었습니다.`);
  };

  // 출력 대상 필터링
  const selectedItems = useMemo(
    () => items.filter((it) => selectedIds.includes(it.id)),
    [items, selectedIds]
  );

  const activePrintItems: DisplayPopItem[] = singleJob
    ? [singleJob.item]
    : onlySelectedPrint && selectedItems.length > 0
    ? selectedItems
    : items;

  const effectivePaperSize: DisplayPopPaperSize = singleJob
    ? paperSize === 'a4-2up'
      ? 'a4-portrait'
      : paperSize
    : paperSize;

  // A4 2분할 시트 페어 구성
  const twoUpPairs = useMemo(() => {
    const source = onlySelectedPrint && selectedItems.length > 0 ? selectedItems : items;
    const pairs: Array<[DisplayPopItem, DisplayPopItem | null]> = [];
    for (let i = 0; i < source.length; i += 2) {
      const first = source[i];
      const second = source[i + 1] || (duplicateOddIn2Up ? first : null);
      pairs.push([first, second]);
    }
    return pairs;
  }, [items, selectedItems, onlySelectedPrint, duplicateOddIn2Up]);

  const exportDisplayPopToPDF = async (
    targetSize: DisplayPopPaperSize,
    customFileName?: string
  ) => {
    const printArea = document.getElementById('display-print-area');
    if (!printArea) return;

    setIsDownloading(true);
    const originalCssText = printArea.style.cssText;
    try {
      printArea.classList.remove('hidden', 'print:block');
      printArea.style.cssText =
        'display: block; position: fixed; left: -20000px; top: 0; width: 1300px; min-width: 1300px; background: #ffffff; z-index: -1; pointer-events: none;';

      if (typeof document !== 'undefined' && (document as any).fonts?.ready) {
        try {
          await (document as any).fonts.ready;
        } catch {
          // ignore
        }
      }
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      await new Promise((resolve) => setTimeout(resolve, 220));

      const selector =
        targetSize === 'a3-portrait' || targetSize === 'a4-portrait'
          ? '.display-pdf-single-card'
          : '.display-print-a4-2up';
      const pages = printArea.querySelectorAll(selector);
      if (pages.length === 0) return;

      const isA3 = targetSize === 'a3-portrait';
      const isA4Portrait = targetSize === 'a4-portrait';

      const pdf = new jsPDF({
        orientation: isA3 || isA4Portrait ? 'portrait' : 'landscape',
        unit: 'mm',
        format: isA3 ? 'a3' : 'a4',
      });

      const pageWidthMm = isA3 ? 297 : isA4Portrait ? 210 : 297;
      const pageHeightMm = isA3 ? 420 : isA4Portrait ? 297 : 210;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i] as HTMLElement;
        const captureW = page.offsetWidth;
        const captureH = page.offsetHeight;
        const pageDataUrl = await toJpeg(page, {
          quality: 0.97,
          backgroundColor: '#ffffff',
          width: captureW,
          height: captureH,
          pixelRatio: isA3 ? 3.4 : isA4Portrait ? 3.0 : 2.6,
          style: {
            transform: 'none',
            margin: '0',
          },
        });

        if (i > 0) pdf.addPage();
        pdf.addImage(pageDataUrl, 'JPEG', 0, 0, pageWidthMm, pageHeightMm);
      }

      const defaultName = isA3
        ? '전시POP_A3세로.pdf'
        : isA4Portrait
        ? '전시POP_A4세로.pdf'
        : '전시POP_A4_2분할.pdf';
      pdf.save(customFileName || defaultName);
    } catch (err: any) {
      notify('PDF 생성 중 오류가 발생했습니다: ' + (err?.message || ''));
    } finally {
      printArea.style.cssText = originalCssText;
      printArea.classList.add('hidden', 'print:block');
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    if (!singleJob) return;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const targetSingleSize: DisplayPopPaperSize =
        paperSize === 'a3-portrait' ? 'a3-portrait' : 'a4-portrait';
      if (singleJob.action === 'print') {
        const cleanup = () => {
          window.removeEventListener('afterprint', cleanup);
          setSingleJob(null);
        };
        window.addEventListener('afterprint', cleanup);
        window.print();
        window.setTimeout(cleanup, 600);
      } else {
        const safeModel = (singleJob.item.modelName || '전시모델').replace(
          /[\/:*?"<>|]/g,
          '_'
        );
        const prefix = targetSingleSize === 'a3-portrait' ? 'A3세로' : 'A4세로';
        await exportDisplayPopToPDF(
          targetSingleSize,
          `전시POP_${prefix}_${safeModel}.pdf`
        );
        if (!cancelled) setSingleJob(null);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [singleJob, paperSize]);

  // 실시간 폼 미리보기용 아이템 (목록이 비어 있거나 입력 중일 때 예시/실시간 확인용)
  const liveFormPreviewItem: DisplayPopItem = {
    id: 'live-preview',
    brand: brand.trim() || (modelName.trim() ? '' : '삼성전자'),
    category: category.trim() || (modelName.trim() ? '매장 전시 가전' : '비스포크 4도어 냉장고'),
    modelName: modelName.trim() || 'RF85DB9581APW',
    specLine:
      modelName.trim() || salePrice > 0
        ? specLine.trim()
        : '875L · 에너지소비효율 1등급 · 오토오픈도어',
    listPrice: modelName.trim() || salePrice > 0 ? listPrice : 3490000,
    salePrice: salePrice > 0 ? salePrice : 2390000,
    showExtraBenefit: modelName.trim() || salePrice > 0 ? showExtraBenefit : true,
    extraBenefitLabel: extraBenefitLabel.trim() || DEFAULT_EXTRA_BENEFIT_LABEL,
    finalBenefitPrice:
      modelName.trim() || salePrice > 0
        ? finalBenefitPrice
        : 2190000,
    badgeText,
    showTrustPills,
    showStoreFooter,
  };

  const formDiscountRate =
    listPrice > salePrice && salePrice > 0
      ? Math.round(((listPrice - salePrice) / listPrice) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#F2F4F6] dark:bg-[#0B1120] print:bg-white text-[#191F28] dark:text-slate-100 print:text-slate-900 font-sans flex flex-col">
      {/* 용지 규격별 전용 @page 및 1페이지 고정 스타일 */}
      <style>{
        effectivePaperSize === 'a3-portrait'
          ? `@media print {
              @page { size: A3 portrait !important; margin: 0 !important; }
              .display-pdf-single-card { display: none !important; }
              .print-page.display-print-a3 {
                display: flex !important;
                width: 297mm !important;
                height: 418mm !important;
                transform: none !important;
                break-inside: avoid !important;
                page-break-inside: avoid !important;
              }
            }`
          : effectivePaperSize === 'a4-portrait'
          ? `@media print {
              @page { size: A4 portrait !important; margin: 0 !important; }
              .display-pdf-single-card { display: none !important; }
              .print-page.display-print-a4-portrait {
                display: flex !important;
                width: 210mm !important;
                height: 296mm !important;
                transform: none !important;
                break-inside: avoid !important;
                page-break-inside: avoid !important;
              }
            }`
          : `@media print {
              @page { size: A4 landscape !important; margin: 0 !important; }
            }`
      }</style>

      {/* ==================== 상단 통합 컨트롤 헤더 ==================== */}
      <header
        style={{ top: 'var(--app-header-h, 54px)' }}
        className="bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#E5E8EB] dark:border-slate-800 sticky z-20 shadow-2xs no-print"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 space-y-2">
          {/* 1열: 타이틀 + POP 전환 버튼 + 액션 버튼 */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div
              className="flex items-center gap-2 min-w-0"
              data-back-label={backLabel || '홈'}
            >
              <h1 className="text-[15px] sm:text-[16.5px] font-extrabold tracking-tight text-[#191F28] dark:text-slate-50 whitespace-nowrap">
                전시 POP 출력
              </h1>
              <button
                type="button"
                onClick={() => openPopTypeSelectModal()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 text-[11px] font-extrabold hover:bg-rose-100 transition cursor-pointer whitespace-nowrap"
                title="구독 POP 또는 전시 POP로 유형 변경"
              >
                <ArrowLeftRight className="w-3 h-3 shrink-0" />
                <span>구독·전시 전환</span>
              </button>
              {items.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 text-xs font-extrabold tabular-nums">
                  {items.length}건
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap ml-auto">
              <button
                type="button"
                onClick={() => {
                  setIsFormExpanded((prev) => !prev);
                  if (!isFormExpanded) {
                    window.setTimeout(() => {
                      formRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }, 50);
                  }
                }}
                className={`inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl text-[11.5px] sm:text-xs font-extrabold border transition cursor-pointer whitespace-nowrap ${
                  isFormExpanded
                    ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-blue-600 dark:border-blue-500'
                    : 'bg-white dark:bg-slate-800 text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700'
                }`}
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>직접 입력</span>
                {isFormExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsCatalogModalOpen(true)}
                className="inline-flex items-center gap-1 bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 h-8 px-2.5 sm:px-3 rounded-xl text-[11.5px] sm:text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>파일 검색·업로드</span>
                {catalog.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-md bg-[#1B64DA] text-white text-[10px] font-black tabular-nums">
                    {catalog.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                disabled={activePrintItems.length === 0}
                className="inline-flex items-center gap-1 bg-[#191F28] dark:bg-slate-700 hover:bg-slate-800 text-white h-8 px-2.5 sm:px-3 rounded-xl text-[11.5px] sm:text-xs font-extrabold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>인쇄</span>
              </button>

              <button
                type="button"
                onClick={() => void exportDisplayPopToPDF(paperSize)}
                disabled={activePrintItems.length === 0 || isDownloading}
                className="inline-flex items-center gap-1 bg-[#E60012] hover:bg-[#C8000F] text-white h-8 px-2.5 sm:px-3 rounded-xl text-[11.5px] sm:text-xs font-extrabold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>{isDownloading ? '생성중' : 'PDF'}</span>
              </button>
            </div>
          </div>

          {/* 2열: 용지 규격 3종 (A3 세로형 · A4 세로 · A4 2분할 인쇄뷰) */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
            <div className="inline-flex items-center bg-[#F2F4F6] dark:bg-slate-900 p-0.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPaperSize('a3-portrait')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                  paperSize === 'a3-portrait'
                    ? 'bg-white dark:bg-[#1E293B] text-[#191F28] dark:text-white shadow-2xs border border-[#E5E8EB] dark:border-slate-700'
                    : 'text-[#4E5968] dark:text-slate-400 hover:text-[#191F28] dark:hover:text-white'
                }`}
              >
                A3 세로형
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('a4-portrait')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                  paperSize === 'a4-portrait'
                    ? 'bg-white dark:bg-[#1E293B] text-[#191F28] dark:text-white shadow-2xs border border-[#E5E8EB] dark:border-slate-700'
                    : 'text-[#4E5968] dark:text-slate-400 hover:text-[#191F28] dark:hover:text-white'
                }`}
              >
                A4 세로
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('a4-2up')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                  paperSize === 'a4-2up'
                    ? 'bg-white dark:bg-[#1E293B] text-[#191F28] dark:text-white shadow-2xs border border-[#E5E8EB] dark:border-slate-700'
                    : 'text-[#4E5968] dark:text-slate-400 hover:text-[#191F28] dark:hover:text-white'
                }`}
              >
                A4 2분할 인쇄뷰
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap ml-auto">
              {paperSize === 'a4-2up' && items.length % 2 === 1 && (
                <button
                  type="button"
                  onClick={() => setDuplicateOddIn2Up((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-extrabold border transition cursor-pointer whitespace-nowrap ${
                    duplicateOddIn2Up
                      ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-amber-400 dark:text-slate-950'
                      : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700'
                  }`}
                  title="모델이 홀수 개일 때 마지막 A4 용지의 오른쪽 칸에도 같은 모델을 1장 더 채워 인쇄합니다"
                >
                  홀수 장 2매 복제: {duplicateOddIn2Up ? 'ON' : 'OFF'}
                </button>
              )}

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlySelectedPrint((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap ${
                    onlySelectedPrint
                      ? 'bg-[#E60012] text-white border-[#E60012]'
                      : 'bg-white text-[#4E5968] border-[#D1D6DB]'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>선택만 인쇄 ({selectedIds.length}건)</span>
                </button>
              )}

              {items.length > 0 &&
                (confirmClearAll ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setItems([]);
                        setSelectedIds([]);
                        setOnlySelectedPrint(false);
                        setConfirmClearAll(false);
                        setIsFormExpanded(true);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-[#E60012] text-white text-xs font-extrabold cursor-pointer"
                    >
                      전체 삭제 확인
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="px-2 py-1 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      취소
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 hover:bg-rose-50 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>비우기</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </header>

      {/* 알림 배너 */}
      {toastMessage && (
        <div className="bg-[#191F28] dark:bg-slate-800 text-white text-center py-2 px-4 text-xs sm:text-sm font-bold no-print flex items-center justify-center gap-2 border-b border-slate-700">
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-slate-300 hover:text-white text-xs bg-white/10 px-2 py-0.5 rounded cursor-pointer"
          >
            닫기 ✕
          </button>
        </div>
      )}

      {/* ==================== 메인 본문 ==================== */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 print:p-0 print:max-w-none space-y-6">
        {/* 1. 모델명·제품 금액 직접 입력 / 수정 패널 */}
        {isFormExpanded && (
          <section
            ref={formRef}
            className="no-print print:hidden rounded-2xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 border-t-[3px] border-t-[#E60012] shadow-sm p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-[#E5E8EB] dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#E60012] text-white text-xs font-black">
                  {editingId ? '항목 수정' : '직접 입력'}
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#191F28] dark:text-white">
                  {editingId
                    ? '선택한 전시 상품 POP 내용 수정'
                    : '모델명 · 전시 특가 금액 입력하여 POP 추가'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCatalogModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] text-[#1B64DA] dark:text-blue-300 text-xs font-extrabold border border-[#BFDBFE] dark:border-blue-500/30 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                <span>엑셀·파일 올려서 모델 검색하기</span>
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-extrabold text-[#191F28] dark:text-slate-200 mb-1">
                    제품 모델명 <span className="text-[#E60012]">*</span>
                  </label>
                  <input
                    type="text"
                    value={modelName}
                    onChange={(e) => handleModelInputChange(e.target.value)}
                    placeholder="예: RF85DB9581APW"
                    className="w-full rounded-xl border-2 border-slate-800 dark:border-slate-500 bg-[#F8FAFC] dark:bg-slate-900 px-3 py-2 text-sm font-black text-[#191F28] dark:text-white focus:outline-none focus:border-[#E60012]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                    브랜드
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="예: 삼성전자, LG전자"
                    className="w-full rounded-xl border border-[#D1D6DB] dark:border-slate-700 px-3 py-2 text-sm font-bold focus:outline-none focus:border-[#E60012]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                    품목명
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="예: 비스포크 4도어 냉장고"
                    className="w-full rounded-xl border border-[#D1D6DB] dark:border-slate-700 px-3 py-2 text-sm font-bold focus:outline-none focus:border-[#E60012]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                    정상가 / 기준가 (선택 · 원)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputMoney(listPrice)}
                    onChange={(e) => setListPrice(parseNumericPrice(e.target.value))}
                    placeholder="예: 3,490,000"
                    className="w-full rounded-xl border border-[#D1D6DB] dark:border-slate-700 px-3 py-2 text-sm font-extrabold tabular-nums focus:outline-none focus:border-[#E60012]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-extrabold text-[#E60012] dark:text-rose-400">
                      전시 특가 금액 (필수 · 원) *
                    </label>
                    {formDiscountRate > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-amber-300 text-slate-950 text-[11px] font-black tabular-nums">
                        자동 {formDiscountRate}% 할인
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputMoney(salePrice)}
                    onChange={(e) => setSalePrice(parseNumericPrice(e.target.value))}
                    placeholder="예: 2,390,000"
                    className="w-full rounded-xl border-2 border-[#E60012] bg-[#FFF1F2]/40 dark:bg-rose-950/20 px-3 py-2 text-sm font-black text-[#E60012] dark:text-rose-300 tabular-nums focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                    핵심 스펙 / 한줄 설명 (선택)
                  </label>
                  <input
                    type="text"
                    value={specLine}
                    onChange={(e) => setSpecLine(e.target.value)}
                    placeholder="예: 875L · 에너지소비효율 1등급"
                    className="w-full rounded-xl border border-[#D1D6DB] dark:border-slate-700 px-3 py-2 text-sm font-bold focus:outline-none focus:border-[#E60012]"
                  />
                </div>
              </div>

              {/* 하단 세부 옵션 줄 */}
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E8EB] dark:border-slate-800 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showExtraBenefit}
                      onChange={(e) => setShowExtraBenefit(e.target.checked)}
                      className="w-4 h-4 accent-[#E60012] cursor-pointer"
                    />
                    <span>하단 제휴카드 등 추가 체감 혜택 줄 함께 표시</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="text-[#4E5968] dark:text-slate-400">상단 배지:</span>
                      <select
                        value={badgeText}
                        onChange={(e) => setBadgeText(e.target.value)}
                        className="rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-extrabold"
                      >
                        {DISPLAY_BADGE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showTrustPills}
                        onChange={(e) => setShowTrustPills(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#E60012]"
                      />
                      <span>안심칩 2종</span>
                    </label>

                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showStoreFooter}
                        onChange={(e) => setShowStoreFooter(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#E60012]"
                      />
                      <span>지점명 표기</span>
                    </label>
                  </div>
                </div>

                {showExtraBenefit && (
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-2.5 pt-1">
                    <input
                      type="text"
                      value={extraBenefitLabel}
                      onChange={(e) => setExtraBenefitLabel(e.target.value)}
                      placeholder="제휴카드 캐시백(전월 실적 조건 충족 시)"
                      className="w-full rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatInputMoney(finalBenefitPrice)}
                      onChange={(e) =>
                        setFinalBenefitPrice(parseNumericPrice(e.target.value))
                      }
                      placeholder="최종 체감가 (예: 2,190,000)"
                      className="w-full rounded-lg border border-[#1B64DA] bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-black text-[#1B64DA] dark:text-blue-300 tabular-nums"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2.5 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    수정 취소
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs sm:text-sm font-extrabold shadow-xs transition cursor-pointer"
                >
                  {editingId ? (
                    <>
                      <Pencil className="w-4 h-4" />
                      <span>수정 내용 저장하기</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>전시 POP 출력 목록에 추가</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* 2. 목록이 비어 있을 때: 실시간 시안 A 미리보기 가이드 노출 */}
        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center no-print py-4">
            <span className="text-xs font-extrabold text-[#8B95A1] dark:text-slate-400 mb-3">
              실시간 가격표 틀 미리보기 (위 입력칸에 모델명·금액을 입력 후 추가하면 바로 인쇄할 수 있습니다)
            </span>
            <div className="opacity-95 pointer-events-none w-full max-w-[580px] flex justify-center">
              <DisplayPopCard item={liveFormPreviewItem} paperSize={paperSize} />
            </div>
          </div>
        )}

        {/* 3. 등록된 전시 POP 화면 프리뷰 */}
        {items.length > 0 && (
          <div className="w-full print:hidden">
            {paperSize === 'a4-2up' ? (
              <div className="space-y-6">
                {twoUpPairs.map(([left, right], idx) => (
                  <ResponsiveTwoUpSheetPreview
                    key={`preview-2up-${left.id}-${idx}`}
                    leftItem={left}
                    rightItem={right}
                    sheetIndex={idx}
                    onEdit={handleEditItem}
                    onDelete={handleDeleteItem}
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {items.map((item) => (
                  <DisplayPopCard
                    key={item.id}
                    item={item}
                    paperSize={paperSize}
                    isSelected={selectedIds.includes(item.id)}
                    onToggleSelect={handleToggleSelect}
                    onEdit={handleEditItem}
                    onDelete={handleDeleteItem}
                    onQuickPrint={(target) => setSingleJob({ item: target, action: 'print' })}
                    onQuickDownloadPdf={(target) => {
                      if (!isDownloading) {
                        setSingleJob({ item: target, action: 'pdf' });
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. 실제 인쇄 및 고화질 PDF 캡처 전용 영역 (#display-print-area) */}
        {activePrintItems.length > 0 && (
          <div id="display-print-area" className="hidden print:block w-full">
            {effectivePaperSize === 'a3-portrait'
              ? activePrintItems.map((item, idx) => (
                  <React.Fragment key={`disp-a3-${item.id}-${idx}`}>
                    {/* PDF 캡처용 1:1.4142 정밀 시트 */}
                    <div className="display-pdf-single-card w-[156mm] h-[220.62mm] mx-auto flex items-center justify-center relative overflow-hidden bg-white print:hidden">
                      <DisplayPopCard
                        item={item}
                        paperSize="a3-portrait"
                        isPrintSheet={true}
                        printScaleOverride={1}
                      />
                    </div>

                    {/* 브라우저 A3 직접 인쇄용 시트 */}
                    <div
                      className="print-page display-print-a3 hidden print:flex w-[297mm] h-[418mm] mx-auto items-center justify-center relative overflow-hidden bg-white"
                      style={
                        idx < activePrintItems.length - 1
                          ? { pageBreakAfter: 'always', breakAfter: 'page' }
                          : { pageBreakAfter: 'auto', breakAfter: 'auto' }
                      }
                    >
                      <DisplayPopCard
                        item={item}
                        paperSize="a3-portrait"
                        isPrintSheet={true}
                        printScaleOverride={DISPLAY_A3_PRINT_SCALE}
                      />
                    </div>
                  </React.Fragment>
                ))
              : effectivePaperSize === 'a4-portrait'
              ? activePrintItems.map((item, idx) => (
                  <React.Fragment key={`disp-a4p-${item.id}-${idx}`}>
                    {/* PDF 캡처용 A4 비율 시트 (사방 균등 여백 포함) */}
                    <div className="display-pdf-single-card w-[156mm] h-[220.62mm] mx-auto flex items-center justify-center relative overflow-hidden bg-white print:hidden">
                      <DisplayPopCard
                        item={item}
                        paperSize="a4-portrait"
                        isPrintSheet={true}
                        printScaleOverride={1}
                      />
                    </div>

                    {/* 브라우저 A4 세로 직접 인쇄용 시트 */}
                    <div
                      className="print-page display-print-a4-portrait hidden print:flex w-[210mm] h-[296mm] mx-auto items-center justify-center relative overflow-hidden bg-white"
                      style={
                        idx < activePrintItems.length - 1
                          ? { pageBreakAfter: 'always', breakAfter: 'page' }
                          : { pageBreakAfter: 'auto', breakAfter: 'auto' }
                      }
                    >
                      <DisplayPopCard
                        item={item}
                        paperSize="a4-portrait"
                        isPrintSheet={true}
                        printScaleOverride={DISPLAY_A4_SAFE_PRINT_SCALE}
                      />
                    </div>
                  </React.Fragment>
                ))
              : twoUpPairs.map(([left, right], idx) => (
                  <div
                    key={`disp-a4-2up-${idx}`}
                    className="print-page display-print-a4-2up w-[297mm] h-[210mm] mx-auto flex relative overflow-hidden bg-white"
                    style={
                      idx < twoUpPairs.length - 1
                        ? { pageBreakAfter: 'always', breakAfter: 'page' }
                        : { pageBreakAfter: 'auto', breakAfter: 'auto' }
                    }
                  >
                    <div className="absolute left-1/2 top-0 bottom-0 border-l border-dashed border-slate-400 z-50" />
                    <div className="w-[148.5mm] h-[210mm] flex items-center justify-center box-border shrink-0">
                      <DisplayPopCard item={left} paperSize="a4-2up" isPrintSheet={true} />
                    </div>
                    <div className="w-[148.5mm] h-[210mm] flex items-center justify-center box-border shrink-0">
                      {right ? (
                        <DisplayPopCard
                          item={right}
                          paperSize="a4-2up"
                          isPrintSheet={true}
                        />
                      ) : null}
                    </div>
                  </div>
                ))}
          </div>
        )}
      </main>

      {/* ==================== 엑셀 · 파일 업로드 및 검색 모달 ==================== */}
      <FlagshipModalShell
        isOpen={isCatalogModalOpen}
        onClose={() => setIsCatalogModalOpen(false)}
        title="엑셀 · 파일 업로드 및 모델 검색"
        subtitle="전시 재고표·단가표(.xlsx, .xls, .csv)를 올리고 모델명으로 검색해 바로 가격표를 만듭니다."
        icon={<FileSpreadsheet className="w-5 h-5 text-[#1B64DA] dark:text-blue-400" />}
        maxWidthClass="max-w-2xl"
        zIndexClass="z-50 no-print"
        footer={
          selectedCatalogIds.length > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#1B64DA] dark:text-blue-300">
                {selectedCatalogIds.length}개 항목 선택됨
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCatalogIds([])}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  선택 해제
                </button>
                <button
                  type="button"
                  onClick={handleBulkAddSelectedCatalog}
                  className="px-4 py-2 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-extrabold cursor-pointer"
                >
                  선택 항목 POP 일괄 추가
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {/* 파일 업로드 박스 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#BFDBFE] dark:border-blue-500/35 bg-[#EFF6FF]/60 dark:bg-blue-500/10 p-4">
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-[#191F28] dark:text-white">
                {catalog.length > 0
                  ? `현재 검색 가능한 파일 데이터: ${catalog.length}개 모델`
                  : '전시 재고 엑셀 또는 CSV 파일을 업로드해 주세요'}
              </div>
              <div className="text-xs text-[#4E5968] dark:text-slate-400 mt-0.5">
                모델명·정상가·할인가(전시가) 열을 자동으로 인식하며, 금액이 없는 재고표도 불러온 뒤 금액만 입력할 수 있습니다.
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B64DA] hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer transition">
                <Upload className="w-3.5 h-3.5" />
                <span>{fileLoading ? '분석 중...' : '파일 선택 (.xlsx / .csv)'}</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.tsv,.txt"
                  onChange={handleCatalogFileUpload}
                  disabled={fileLoading}
                  className="hidden"
                />
              </label>
              {catalog.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCatalog([]);
                    setSelectedCatalogIds([]);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold text-[#E60012] cursor-pointer"
                >
                  초기화
                </button>
              )}
            </div>
          </div>

          {fileError && (
            <div className="p-3 rounded-xl bg-[#FFF1F2] text-[#E60012] border border-[#FECDD3] text-xs font-bold">
              {fileError}
            </div>
          )}

          {/* 실시간 검색창 */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="모델명 일부, 품목명, 브랜드로 즉시 검색 (예: RF85, 올레드, 워시타워)"
              className="w-full rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-sm font-bold focus:outline-none focus:border-[#1B64DA]"
            />
          </div>

          {/* 검색 결과 리스트 */}
          {catalog.length === 0 ? (
            <div className="py-10 text-center text-xs sm:text-sm text-[#8B95A1] font-bold">
              파일을 한 번 업로드해 두면 이곳에서 언제든 모델명으로 검색해 POP를 생성할 수 있습니다.
            </div>
          ) : filteredCatalog.length === 0 ? (
            <div className="py-10 text-center text-xs sm:text-sm text-[#8B95A1] font-bold">
              검색어와 일치하는 모델이 없습니다.
            </div>
          ) : (
            <div className="max-h-[360px] overflow-y-auto space-y-2 pr-1">
              {filteredCatalog.map((entry) => {
                const checked = selectedCatalogIds.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 transition ${
                      checked
                        ? 'border-[#1B64DA] bg-[#EFF6FF]/60 dark:bg-blue-500/15'
                        : 'border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedCatalogIds((prev) =>
                            prev.includes(entry.id)
                              ? prev.filter((x) => x !== entry.id)
                              : [...prev, entry.id]
                          )
                        }
                        className="mt-1 w-4 h-4 accent-[#1B64DA] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {entry.brand && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px] font-black">
                              {entry.brand}
                            </span>
                          )}
                          <span className="text-sm font-black text-[#191F28] dark:text-white break-all">
                            {entry.modelName}
                          </span>
                          {entry.category && (
                            <span className="text-xs font-bold text-[#4E5968] dark:text-slate-400">
                              · {entry.category}
                            </span>
                          )}
                        </div>
                        {entry.specLine && (
                          <div className="text-[11px] text-[#8B95A1] truncate mt-0.5">
                            {entry.specLine}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-auto shrink-0">
                      <div className="text-right mr-1 tabular-nums">
                        {entry.listPrice > 0 && (
                          <div className="text-[11px] font-bold text-slate-400 line-through">
                            {formatInputMoney(entry.listPrice)}원
                          </div>
                        )}
                        <div className="text-xs sm:text-sm font-black text-[#E60012] dark:text-rose-400">
                          {entry.salePrice > 0
                            ? `${formatInputMoney(entry.salePrice)}원`
                            : '금액 직접입력'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => loadCatalogEntryIntoForm(entry)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] text-[#191F28] dark:text-slate-200 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        금액 수정·입력
                      </button>

                      {entry.salePrice > 0 && (
                        <button
                          type="button"
                          onClick={() => addCatalogEntryDirectly(entry)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          바로 추가
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </FlagshipModalShell>
    </div>
  );
};

export default DisplayPopPrinterView;
