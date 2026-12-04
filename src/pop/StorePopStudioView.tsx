import { StorePopLeftSidebar } from './StorePopLeftSidebar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  ArrowLeftRight,
  Download,
  FileSpreadsheet,
  FileText,
  FlipHorizontal,
  Layers,
  Maximize2,
  Plus,
  Printer,
  RotateCcw,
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
import StorePopArtboard from './StorePopArtboard';
import { EMBEDDED_STUDIO_ASSETS, EMBEDDED_STUDIO_CATALOG } from './storePopCatalogData';
import {
  computeAutoPackageStageLayout,
  createDefaultStorePopSpec,
  FORBIDDEN_POP_RULES,
  mapCategoryToAssetId,
  PackageStageItem,
  StorePopSpec,
  StudioApplianceAsset,
  StudioCatalogItem,
  tryFetchRemoteCutoutUrl,
} from './storePopStudioConfig';

const STUDIO_STATE_STORAGE_KEY = 'himart_store_pop_studio_state_v2';
const STUDIO_QUEUE_STORAGE_KEY = 'himart_store_pop_studio_queue_v2';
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
          items:
            Array.isArray(parsed.pkg?.items) && parsed.pkg.items.length >= 2
              ? parsed.pkg.items
              : fallback.pkg.items,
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
  const [assets] = useState<StudioApplianceAsset[]>(() => EMBEDDED_STUDIO_ASSETS);
  const [catalog] = useState<StudioCatalogItem[]>(() => EMBEDDED_STUDIO_CATALOG);
  const [excelCatalog, setExcelCatalog] = useState<DisplayCatalogEntry[]>(() =>
    loadSavedExcelCatalog()
  );

  const [selectedPkgItemId, setSelectedPkgItemId] = useState<string | null>(null);
  const [modelQuery, setModelQuery] = useState<string>('');
  const [pkgSearchQuery, setPkgSearchQuery] = useState<string>('');
  const [showStoreCfg, setShowStoreCfg] = useState<boolean>(false);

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
    }, 2800);
  }, []);

  const assetMap = useMemo(() => {
    const map: Record<string, StudioApplianceAsset> = {};
    assets.forEach((a) => {
      map[a.id] = a;
    });
    return map;
  }, [assets]);

  // 상태 자동 저장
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

  // 뷰포트 리사이즈 자동 스케일 계산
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

  // TV 키오스크 자동 순환
  useEffect(() => {
    if (!isTvOpen || !tvPlaying) return;
    const t = window.setInterval(() => {
      setTvIdx((prev) => prev + 1);
    }, 6000);
    return () => window.clearInterval(t);
  }, [isTvOpen, tvPlaying]);

  // 공정위 · 지점 금칙어 감지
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

  // 통합 모델 자동완성 검색 (내장 카탈로그 + 업로드 엑셀 통합)
  const searchHits = useMemo(() => {
    const q = modelQuery.trim().toUpperCase();
    if (q.length < 2) return [];
    const results: StudioCatalogItem[] = [];

    for (const ex of excelCatalog) {
      if (
        ex.modelName.toUpperCase().includes(q) ||
        ex.category.toUpperCase().includes(q) ||
        ex.brand.toUpperCase().includes(q)
      ) {
        results.push({
          m: ex.modelName,
          b: ex.brand || '하이마트',
          c: ex.category,
          s: ex.specLine,
          p: ex.listPrice > 0 ? String(Math.round((ex.listPrice / 10000) * 10) / 10) : '',
          f:
            ex.salePrice > 0
              ? String(Math.round((ex.salePrice / 10000) * 10) / 10)
              : ex.finalBenefitPrice > 0
              ? String(Math.round((ex.finalBenefitPrice / 10000) * 10) / 10)
              : '',
          bn: '제휴카드 캐시백(전월 실적 조건 충족 시)',
          pt: ex.specLine,
          a: mapCategoryToAssetId(ex.category, ex.specLine, ex.modelName),
          u: '',
        });
        if (results.length >= 6) break;
      }
    }

    for (let i = 0; i < catalog.length && results.length < 10; i++) {
      const c = catalog[i];
      const hay = `${c.m} ${c.b} ${c.c} ${c.s}`.toUpperCase();
      if (hay.includes(q)) results.push(c);
    }
    return results.slice(0, 10);
  }, [modelQuery, catalog, excelCatalog]);

  const pkgSearchHits = useMemo(() => {
    const q = pkgSearchQuery.trim().toUpperCase();
    if (q.length < 2) return [];
    const out: StudioCatalogItem[] = [];
    for (let i = 0; i < catalog.length && out.length < 8; i++) {
      const c = catalog[i];
      if (`${c.m} ${c.b} ${c.c}`.toUpperCase().includes(q)) out.push(c);
    }
    return out;
  }, [pkgSearchQuery, catalog]);

  const applyCatalogToActiveMode = async (item: StudioCatalogItem) => {
    setModelQuery('');
    const aid = item.a || mapCategoryToAssetId(item.c, item.s, item.m);

    if (spec.tpl === 'display') {
      setSpec((prev) => ({
        ...prev,
        display: {
          ...prev.display,
          modelCode: item.m,
          brandCat: [item.b, item.c, item.s].filter(Boolean).join(' · '),
          headline: `${item.b} ${item.c} 전시 특별전`.trim(),
          specs: item.pt ? item.pt.replace(/·/g, ',') : prev.display.specs,
          listPrice: item.p || prev.display.listPrice,
          displayPrice: item.f || item.p || prev.display.displayPrice,
          assetId: aid,
          customImg: '',
        },
      }));
    } else {
      setSpec((prev) => ({
        ...prev,
        single: {
          ...prev.single,
          modelCode: item.m,
          brandCat: [item.b, item.c, item.s].filter(Boolean).join(' · '),
          headline: `${item.b} ${item.c} 특별 기획전`.trim(),
          specs: item.pt ? item.pt.replace(/·/g, ',') : prev.single.specs,
          basePrice: item.p || prev.single.basePrice,
          finalPrice: item.f || item.p || prev.single.finalPrice,
          benefit: item.bn || prev.single.benefit,
          assetId: aid,
          customImg: '',
        },
      }));
    }
    notify(`「${item.m}」 스펙과 스튜디오 실사를 매칭했습니다.`);

    if (item.u) {
      const cut = await tryFetchRemoteCutoutUrl(item.u);
      if (cut) {
        setSpec((prev) =>
          prev.tpl === 'display'
            ? { ...prev, display: { ...prev.display, customImg: cut } }
            : { ...prev, single: { ...prev.single, customImg: cut } }
        );
      }
    }
  };

  const handleAddPkgCatalogItem = async (item: StudioCatalogItem) => {
    setPkgSearchQuery('');
    if (spec.pkg.items.length >= 6) {
      notify('세트 무대에는 최대 6품목까지 배치할 수 있습니다.');
      return;
    }
    const aid = item.a || mapCategoryToAssetId(item.c, item.s, item.m);
    const baseW = assetMap[aid]?.w || 0.2;
    const newId = 'pk_' + Date.now().toString(36);
    const newEntry: PackageStageItem = {
      id: newId,
      cat: `${item.b} ${item.c}`.trim(),
      model: item.m,
      assetId: aid,
      customImg: '',
      cx: 0.5,
      by: 0.9,
      scale: 1,
      baseW,
      flip: false,
      z: spec.pkg.items.length + 1,
    };

    setSpec((prev) => {
      const nextItems = [...prev.pkg.items, newEntry];
      return {
        ...prev,
        pkg: {
          ...prev.pkg,
          items: prev.pkg.freePlaced ? nextItems : computeAutoPackageStageLayout(nextItems),
        },
      };
    });
    setSelectedPkgItemId(newId);
    notify(`세트에 「${item.m}」 품목을 추가했습니다.`);

    if (item.u) {
      const cut = await tryFetchRemoteCutoutUrl(item.u);
      if (cut) {
        setSpec((prev) => ({
          ...prev,
          pkg: {
            ...prev.pkg,
            items: prev.pkg.items.map((x) => (x.id === newId ? { ...x, customImg: cut } : x)),
          },
        }));
      }
    }
  };

  // 세트 무대 자유 터치 이동 / 리사이즈 콜백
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
      notify('세트 품목들을 실제 치수 비례대로 가지런히 자동 정렬했습니다.');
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
            if (action === 'bigger') return { ...it, scale: Math.min(2.35, Number(((it.scale || 1) * 1.12).toFixed(3))) };
            if (action === 'smaller') return { ...it, scale: Math.max(0.42, Number(((it.scale || 1) * 0.89).toFixed(3))) };
            if (action === 'front') return { ...it, z: maxZ + 1 };
            if (action === 'back') return { ...it, z: minZ - 1 };
            if (action === 'flip') return { ...it, flip: !it.flip };
            return it;
          }),
        },
      };
    });
  };

  // 포스터 위 인라인 편집 콜백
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

  // 디자이너 추천 프리셋 6종
  const applyDesignerPreset = (key: string) => {
    setSelectedPkgItemId(null);
    if (key === 'monthly_dec') {
      setSpec((prev) => ({
        ...prev,
        tpl: 'monthly',
        month: 12,
        single: {
          ...prev.single,
          kicker: '12월 연말 총결산 세일',
          period: '12.04 — 12.31',
          lead: '올 한 해 가장 사랑받은 1등급 대용량 키친핏',
          headline: '비스포크 AI 하이브리드 특별전',
          brandCat: '삼성 · 비스포크 4도어 냉장고',
          modelCode: 'RM80F91K1X',
          specs: '에너지 1등급, 고내메탈 정온보관, 오토오픈도어',
          basePrice: '389',
          finalPrice: '364',
          saveOverride: '',
          benefit: '즉시할인 10만 + 제휴카드 캐시백 15만(전월 실적 조건 충족 시)',
          assetId: 'fridge',
          customImg: '',
        },
      }));
    } else if (key === 'limited_a') {
      setSpec((prev) => ({
        ...prev,
        tpl: 'limited',
        limitedVariant: 'A',
        month: 11,
        single: {
          ...prev.single,
          kicker: '금주 도어버스터',
          stockBadge: '한정 3대',
          period: '소진 시 조기마감',
          lead: '거실을 영화관으로 바꾸는 압도적 화질',
          headline: '77형 올레드 끝판왕 단독특가',
          brandCat: 'LG · 올레드 오브제 77형 TV',
          modelCode: 'OLED77B6XNA.AKRG',
          specs: '알파8 AI 화질칩, 돌비 비전·애트모스, 연장보증 포함',
          basePrice: '436',
          finalPrice: '381',
          saveOverride: '55만원 파격 인하',
          benefit: '모델별 10만 + 금액대별 15만 + 제휴카드 캐시백 30만(조건 충족 시)',
          assetId: 'tv',
          customImg: '',
        },
      }));
    } else if (key === 'limited_b') {
      setSpec((prev) => ({
        ...prev,
        tpl: 'limited',
        limitedVariant: 'B',
        month: 1,
        single: {
          ...prev.single,
          kicker: 'NEW YEAR VIP VOUCHER',
          stockBadge: '선착순 5대 한정',
          period: '01.01 — 01.31',
          lead: '세탁부터 건조까지 한 대에서 끝내는 올인원',
          headline: '비스포크 AI 콤보 신년 한정특가',
          brandCat: '삼성 · 비스포크 AI 세탁건조기',
          modelCode: 'WD90H25AHS',
          specs: '세탁·건조 올인원, 스마트 스크린, 오토 오픈 도어',
          basePrice: '419.9',
          finalPrice: '384.9',
          saveOverride: '35만원 바우처 혜택',
          benefit: '즉시할인 20만 + 제휴카드 캐시백 15만(전월 실적 조건 충족 시)',
          assetId: 'tower',
          customImg: '',
        },
      }));
    } else if (key === 'pkg_sub') {
      setSpec((prev) => ({
        ...prev,
        tpl: 'package',
        month: 3,
        pkg: {
          ...prev.pkg,
          subKicker: '신혼 · 입주 부담 확 낮춘 다품목 구독 플랜',
          period: '03.01 — 03.31',
          title: '오브제 신혼 · 입주 4종 구독 풀패키지',
          saleMode: 'sub',
          subMonths: '60개월',
          baseTotal: '24.8',
          finalTotal: '14.9',
          saveOverride: '월 9.9만원 절감',
          showCardBenefit: true,
          cardBenefitTitle: '제휴카드 혜택',
          cardBenefitDesc: '롯데·신한 제휴카드 월 2.6만원 캐시백 (전월 실적 조건 충족 시)',
          showPreedBenefit: true,
          preedBenefitTitle: '프리드 결합 혜택',
          preedBenefitDesc: '하이프리드 2구좌 결합 지원금 반영 (만기 100% 환급 약정 기준)',
          condNote: '60개월 약정 · 전문 케어서비스 및 무상 A/S 연장 포함 기준',
          freePlaced: false,
          items: computeAutoPackageStageLayout([
            { id: 'p1', cat: '77형 올레드 TV', model: 'OLED77B6XNA', assetId: 'tv', customImg: '', cx: 0.22, by: 0.9, scale: 1, baseW: 0.38, flip: false, z: 1 },
            { id: 'p2', cat: '오브제 4도어 냉장고', model: 'M876GBB231', assetId: 'fridge', customImg: '', cx: 0.48, by: 0.9, scale: 1, baseW: 0.23, flip: false, z: 2 },
            { id: 'p3', cat: '트롬 워시타워 25kg', model: 'WA2525EGHF', assetId: 'tower', customImg: '', cx: 0.68, by: 0.9, scale: 1, baseW: 0.19, flip: false, z: 3 },
            { id: 'p4', cat: '오브제 김치냉장고', model: 'Z490MEEF11', assetId: 'kimchi', customImg: '', cx: 0.85, by: 0.9, scale: 1, baseW: 0.20, flip: false, z: 4 },
          ]),
        },
      }));
    } else if (key === 'disp_a') {
      setSpec((prev) => ({
        ...prev,
        tpl: 'display',
        displayVariant: 'A',
        month: 6,
        display: {
          ...prev.display,
          badgeText: '전시 정품 1대 한정',
          conditionGrade: 'S급 전시 정품',
          trustPills: '정품 무상 A/S 동일 보증, 전문 매니저 작동 검수 완료, 외관 컨디션 우수',
          brandCat: '삼성 · 비스포크 무풍갤러리 에어컨',
          modelCode: 'AF90H19D24GRS',
          headline: '매장 진열 정품 보증 특별할인',
          specs: '냉방면적 19평형, 서큘레이터 급속냉방, 하이패스 무풍',
          listPrice: '349',
          displayPrice: '289',
          showExtraCard: true,
          extraCardPrice: '274',
          benefit: '제휴카드 캐시백 15만(전월 실적 조건 충족 시) 추가 반영 기준',
          assetId: 'aircon',
          customImg: '',
        },
      }));
    } else if (key === 'disp_b') {
      setSpec((prev) => ({
        ...prev,
        tpl: 'display',
        displayVariant: 'B',
        month: 8,
        display: {
          ...prev.display,
          badgeText: '선착순 마지막 1대',
          conditionGrade: 'DISPLAY ONLY 01',
          trustPills: '정품 동일 보증, 즉시 배송 가능, 전문가 클리닝 완료',
          brandCat: 'LG · 디오스 오브제 김치톡톡 4도어',
          modelCode: 'Z490MEEF11.AKOR',
          headline: '진열 현품 클리어런스 고별가',
          specs: '유산균 김치+, 다용도 분리벽, 에너지 1등급',
          listPrice: '289',
          displayPrice: '219',
          showExtraCard: false,
          extraCardPrice: '209',
          benefit: '매장 진열 현품 1대 한정 · 재고 소진 시 즉시 종료',
          assetId: 'kimchi',
          customImg: '',
        },
      }));
    }
  };

  // 엑셀 파일 업로드 파싱 (기존 전시 POP 기능 100% 계승)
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

  // 인쇄 대상 리스트 (보관함이 있으면 보관함 우선 옵션 또는 현재 시안)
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

  // PDF 및 PNG 고해상도 추출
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
        spec.tpl === 'package'
          ? spec.pkg.title
          : spec.tpl === 'display'
          ? spec.display.modelCode
          : spec.single.modelCode;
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
    const liveBoard = document.querySelector('#live-artboard-capture .store-pop-artboard') as HTMLElement | null;
    if (!liveBoard) return;
    setIsExporting(true);
    try {
      const dataUrl = await toPng(liveBoard, {
        pixelRatio: spec.fmt === 'TV_16_9' ? 1.5 : 2,
        cacheBust: true,
      });
      const a = document.createElement('a');
      const label =
        spec.tpl === 'package'
          ? spec.pkg.title
          : spec.tpl === 'display'
          ? spec.display.modelCode
          : spec.single.modelCode;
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

  // 인쇄용 시트 배열 생성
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
              <StorePopArtboard spec={leftSp} assetMap={assetMap} forceWide={false} />
            </div>
          </div>
          <div style={{ overflow: 'hidden', position: 'relative', borderLeft: '0.3mm dashed #9A9A9A' }}>
            <div style={{ transform: `scale(${cellScale.toFixed(5)})`, transformOrigin: 'top left' }}>
              <StorePopArtboard spec={rightSp} assetMap={assetMap} forceWide={false} />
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
            <StorePopArtboard spec={sp} assetMap={assetMap} forceWide={false} />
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
          <div style={{ width: `${Math.round(1280 * tvScale)}px`, height: `${Math.round(720 * tvScale)}px`, overflow: 'hidden' }}>
            <div style={{ transform: `scale(${tvScale.toFixed(5)})`, transformOrigin: 'top left' }}>
              <StorePopArtboard spec={sp} assetMap={assetMap} forceWide />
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
          <StorePopArtboard spec={sp} assetMap={assetMap} forceWide={false} />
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
      .filter((r) => `${r.modelName} ${r.brand} ${r.category} ${r.specLine}`.toUpperCase().includes(q))
      .slice(0, 80);
  }, [excelCatalog, excelSearch]);

  const tvList = queue.length > 0 ? queue : [spec];
  const activeTvSpec = tvList[((tvIdx % tvList.length) + tvList.length) % tvList.length];

  return (
    <div className="min-h-screen bg-[#EDECE8] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100">
      <style>{pageCssRule}</style>

      {/* 상단 통합 컨트롤 헤더 (.no-print) */}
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
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-extrabold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>엑셀 검색·업로드</span>
              {excelCatalog.length > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-[#1B64DA] text-white text-[10px] font-black">
                  {excelCatalog.length}
                </span>
              )}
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

      {/* 금칙어 실시간 교정 알림 */}
      {complianceHits.length > 0 && (
        <div className="no-print bg-[#FFF6E5] border-b-2 border-[#D97706] px-4 py-2 flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-[#78350F]">
          <span>표기 점검 알림: 매장 외부 노출 금지 표현이 감지되었습니다 ({complianceHits.join(', ')})</span>
          <button
            type="button"
            onClick={handleAutoFixCompliance}
            className="px-3 py-1 rounded-lg bg-[#B45309] text-white font-extrabold cursor-pointer"
          >
            표준 문구로 일괄 교정
          </button>
        </div>
      )}

      {/* 메인 2단 스튜디오 */}
      <div className="no-print max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[430px_minmax(0,1fr)]">
        {/* 좌측 컨트롤 패널 */}
        <StorePopLeftSidebar
          spec={spec}
          setSpec={setSpec}
          assets={assets}
          assetMap={assetMap}
          excelCatalog={excelCatalog}
          showStoreCfg={showStoreCfg}
          setShowStoreCfg={setShowStoreCfg}
          modelQuery={modelQuery}
          setModelQuery={setModelQuery}
          searchHits={searchHits}
          applyCatalogToActiveMode={applyCatalogToActiveMode}
          pkgSearchQuery={pkgSearchQuery}
          setPkgSearchQuery={setPkgSearchQuery}
          pkgSearchHits={pkgSearchHits}
          handleAddPkgCatalogItem={handleAddPkgCatalogItem}
          selectedPkgItemId={selectedPkgItemId}
          adjustSelectedPkgItem={adjustSelectedPkgItem}
          setSelectedPkgItemId={setSelectedPkgItemId}
          setIsExcelModalOpen={setIsExcelModalOpen}
          notify={notify}
        />

        {/* 우측 라이브 스테이지 */}
        <div className="flex flex-col min-w-0">
          {/* 원클릭 디자이너 샘플 바 */}
          <div className="bg-white dark:bg-[#131C2E] border-b border-[#E5E8EB] dark:border-slate-800 px-4 py-2 flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-black text-[#4E5968] dark:text-slate-300 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-[#E60012]" />
              <span>디자이너 샘플:</span>
            </span>
            {[
              { k: 'monthly_dec', l: '12월 연말결산' },
              { k: 'limited_a', l: '한정특가 A (스포트라이트)' },
              { k: 'limited_b', l: '한정특가 B (VIP 바우처)' },
              { k: 'pkg_sub', l: '세트 구독·프리드 4종' },
              { k: 'disp_a', l: '전시 A (컨디션 보증서)' },
              { k: 'disp_b', l: '전시 B (클리어런스)' },
            ].map((p) => (
              <button
                key={p.k}
                type="button"
                onClick={() => applyDesignerPreset(p.k)}
                className="px-2.5 py-1 rounded-full border border-[#D1D6DB] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 hover:border-[#191F28] text-[11.5px] font-extrabold cursor-pointer"
              >
                {p.l}
              </button>
            ))}
          </div>

          {/* 세트 판매형 터치 드래그·크기조절 플로팅 컨트롤러 */}
          {spec.tpl === 'package' && (
            <div className="bg-[#191F28] text-white px-4 py-2 flex items-center justify-between gap-2 flex-wrap text-xs">
              <span className="font-bold text-slate-200">
                무대 위 제품 사진을 <b>터치(마우스)로 직접 끌어서 위치 이동</b>하거나 우측 하단 <b>↘ 핸들</b>로 크기를 조절하세요.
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

          {/* 중앙 아트보드 캔버스 */}
          <div
            ref={viewportRef}
            className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 overflow-x-hidden"
          >
            <p className="text-xs font-bold text-[#4E5968] dark:text-slate-400 mb-3 text-center">
              포스터 위의 <b>지점명 · 제목 · 모델명 · 금액</b>을 직접 클릭해 바로 수정할 수 있습니다.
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
                  assetMap={assetMap}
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

          {/* 하단 시안 보관함 (A5 2분할 조합 인쇄 · 일괄 PDF · TV 슬라이드쇼) */}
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
                      ? `[전시] ${qItem.display.modelCode}`
                      : `[${qItem.month}월] ${qItem.single.modelCode}`;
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

      {/* 엑셀 카탈로그 업로드·검색 모달 */}
      <FlagshipModalShell
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        title="엑셀 재고·행사표 검색 및 업로드"
        subtitle="엑셀(.xlsx, .xls, .csv) 파일을 올리고 모델을 클릭하면 현재 POP에 즉시 입력됩니다."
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
                    void applyCatalogToActiveMode({
                      m: row.modelName,
                      b: row.brand || '하이마트',
                      c: row.category,
                      s: row.specLine,
                      p: row.listPrice > 0 ? String(Math.round((row.listPrice / 10000) * 10) / 10) : '',
                      f:
                        row.salePrice > 0
                          ? String(Math.round((row.salePrice / 10000) * 10) / 10)
                          : row.finalBenefitPrice > 0
                          ? String(Math.round((row.finalBenefitPrice / 10000) * 10) / 10)
                          : '',
                      bn: '제휴카드 캐시백(전월 실적 조건 충족 시)',
                      pt: row.specLine,
                      a: mapCategoryToAssetId(row.category, row.specLine, row.modelName),
                      u: '',
                    });
                    setIsExcelModalOpen(false);
                  }}
                  className="w-full p-3 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black truncate">
                      {row.brand} · {row.category} · <span className="text-[#1B64DA]">{row.modelName}</span>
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

      {/* 매장 TV · 태블릿 16:9 전체화면 키오스크 플레이어 */}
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
                  <StorePopArtboard spec={activeTvSpec} assetMap={assetMap} forceWide />
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 토스트 알림 */}
      {toast && (
        <div className="no-print fixed left-1/2 bottom-6 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#191F28] text-white border border-white/30 shadow-xl text-xs font-extrabold">
          {toast}
        </div>
      )}

      {/* 인쇄 및 PDF 캡처 전용 마운트 */}
      <div id="store-pop-print-mount" className="hidden print:block">
        {renderPrintSheets(printTargets)}
      </div>
    </div>
  );
};

export default StorePopStudioView;
