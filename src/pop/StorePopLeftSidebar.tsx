import React from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FlipHorizontal,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { DisplayCatalogEntry } from './displayTypes';
import {
  applyThemeVariantMonthPreset,
  computeAutoPackageStageLayout,
  cutoutUploadedFile,
  estimateApplianceBaseWidth,
  getActiveVariantForSpec,
  MONTHLY_THEMES_12,
  STORE_POP_MASTER_THEMES,
  StorePopFormat,
  StorePopMasterKind,
  StorePopSpec,
  StudioCatalogItem,
  SubVariantKind,
  THEME_VARIANT_OPTIONS,
} from './storePopStudioConfig';

export interface StorePopLeftSidebarProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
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
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenDesignWizard: (kind: StorePopMasterKind) => void;
  notify: (msg: string) => void;
}

const FORMAT_OPTIONS: Array<{ id: StorePopFormat; title: string; sub: string }> = [
  { id: 'A4', title: 'A4 세로', sub: '아크릴 · 기본 쇼카드' },
  { id: 'A5_2UP', title: 'A5 2분할', sub: 'A4에 중형 2장 인쇄' },
  { id: 'A3', title: 'A3 대형', sub: '입구 이젤 · 매대 포스터' },
  { id: 'TV_16_9', title: 'TV · 태블릿', sub: '16:9 와이드 화면' },
];

export const StorePopLeftSidebar: React.FC<StorePopLeftSidebarProps> = ({
  spec,
  setSpec,
  excelCatalog,
  showStoreCfg,
  setShowStoreCfg,
  modelQuery,
  setModelQuery,
  searchHits,
  applyCatalogToActiveMode,
  pkgModelInput,
  setPkgModelInput,
  pkgSearchHits,
  handleAddPkgByModelAi,
  handleFetchSingleOrDisplayAiCutout,
  handleFetchPkgItemAiCutout,
  aiCutoutBusyKey,
  selectedPkgItemId,
  adjustSelectedPkgItem,
  setSelectedPkgItemId,
  setIsExcelModalOpen,
  onOpenDesignWizard,
  notify,
}) => {
  const activeVar = getActiveVariantForSpec(spec);
  const activeThemeMeta =
    STORE_POP_MASTER_THEMES.find((t) => t.id === spec.tpl) || STORE_POP_MASTER_THEMES[0];
  const variantOptions = THEME_VARIANT_OPTIONS[spec.tpl] || THEME_VARIANT_OPTIONS.everyday;
  const activeVarMeta = variantOptions.find((v) => v.v === activeVar) || variantOptions[0];
  const activeMonthMeta =
    MONTHLY_THEMES_12.find((m) => m.m === spec.month) || MONTHLY_THEMES_12[0];

  const handleSetVariantDirect = (v: SubVariantKind) => {
    setSpec((prev) => ({
      ...prev,
      everydayVariant: prev.tpl === 'everyday' ? v : prev.everydayVariant,
      limitedVariant: prev.tpl === 'limited' ? v : prev.limitedVariant,
      packageVariant: prev.tpl === 'package' ? v : prev.packageVariant,
      displayVariant: prev.tpl === 'display' ? v : prev.displayVariant,
    }));
  };

  const handleSingleOrDisplayFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'single' | 'display'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cut = await cutoutUploadedFile(file);
      setSpec((prev) =>
        target === 'display'
          ? { ...prev, display: { ...prev.display, customImg: cut.dataUrl } }
          : { ...prev, single: { ...prev.single, customImg: cut.dataUrl } }
      );
      notify('업로드한 제품 사진을 자동 누끼 처리하여 적용했습니다.');
    } catch {
      notify('사진을 처리하지 못했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePkgNewPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (spec.pkg.items.length >= 6) {
      notify('세트 무대에는 최대 6품목까지 배치할 수 있습니다.');
      e.target.value = '';
      return;
    }
    try {
      const cut = await cutoutUploadedFile(file);
      const newId = 'pk_' + Date.now().toString(36);
      const baseW = estimateApplianceBaseWidth('', cut.aspect);
      setSpec((prev) => {
        const nextItems = [
          ...prev.pkg.items,
          {
            id: newId,
            cat: '세트 품목',
            model: '',
            customImg: cut.dataUrl,
            cx: 0.5,
            by: 0.9,
            scale: 1,
            baseW,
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
      });
      setSelectedPkgItemId(newId);
      notify('세트 품목 사진을 자동 누끼로 무대에 추가했습니다.');
    } catch {
      notify('사진 업로드에 실패했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePkgReplacePhoto = async (
    e: React.ChangeEvent<HTMLInputElement>,
    itemId: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cut = await cutoutUploadedFile(file);
      setSpec((prev) => ({
        ...prev,
        pkg: {
          ...prev.pkg,
          items: prev.pkg.items.map((it) =>
            it.id === itemId
              ? {
                  ...it,
                  customImg: cut.dataUrl,
                  baseW: estimateApplianceBaseWidth(it.cat || it.model, cut.aspect),
                }
              : it
          ),
        },
      }));
      notify('선택한 품목 사진을 교체했습니다.');
    } catch {
      notify('사진 교체에 실패했습니다.');
    } finally {
      e.target.value = '';
    }
  };

  const inputCls =
    'w-full h-9 px-3 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] dark:focus:border-blue-400';
  const labelCls = 'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  return (
    <aside className="bg-white dark:bg-[#111827] border-r border-[#D1D6DB] dark:border-slate-800 p-4 space-y-4 lg:max-h-[calc(100vh-56px)] lg:overflow-y-auto">
      {/* 0. 지점명 & 하단 표기 설정 */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowStoreCfg((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-black">
            <Building2 className="w-3.5 h-3.5 text-[#E60012]" />
            <span>지점명 · 연락처 · 디자이너 인장 설정</span>
            <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10.5px] font-extrabold text-[#191F28] dark:text-slate-200">
              {spec.store.branchName}
            </span>
          </span>
          {showStoreCfg ? (
            <ChevronUp className="w-4 h-4 text-[#6B7684]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#6B7684]" />
          )}
        </button>

        {showStoreCfg && (
          <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-[#E5E8EB] dark:border-slate-800">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>지점명 (자유 수정)</label>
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
                <label className={labelCls}>상담 연락처</label>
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

            <div>
              <label className={labelCls}>하단 매장 주소 · 위치 안내</label>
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

            <div className="flex items-center gap-3 flex-wrap pt-0.5 text-[11.5px] font-bold">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.store.showFooter}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, showFooter: e.target.checked },
                    }))
                  }
                />
                <span>지점 주소·전화 푸터 표시</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.signature.editorialSeal}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      signature: { ...p.signature, editorialSeal: e.target.checked },
                    }))
                  }
                />
                <span>원형 인증 씰</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.signature.ticketNotch}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      signature: { ...p.signature, ticketNotch: e.target.checked },
                    }))
                  }
                />
                <span>티켓 타공 노치</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* 1. 4대 메인 테마 선택 -> 팝업에서 4종 시안 -> 월별 시즌 컬러 */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#191F28] dark:text-white">
            1. 테마 선택 (클릭 시 4종 시안 · 컬러 팝업)
          </span>
          <span className="text-[11px] font-extrabold text-[#E60012]">총 16종 디자인</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {STORE_POP_MASTER_THEMES.map((tm) => {
            const isSelected = spec.tpl === tm.id;
            return (
              <button
                key={tm.id}
                type="button"
                onClick={() => onOpenDesignWizard(tm.id)}
                className={`rounded-2xl border-2 p-2.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#E60012] bg-[#FFF1F2]/70 dark:bg-rose-500/15 shadow-2xs'
                    : 'border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 hover:border-[#191F28]'
                }`}
              >
                <div className="text-[10px] font-extrabold text-[#E60012] dark:text-rose-300">
                  {tm.tag}
                </div>
                <div className="text-[13px] font-black text-[#191F28] dark:text-white mt-0.5">
                  {tm.title}
                </div>
                <div className="text-[10.5px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5 truncate">
                  {tm.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* 현재 선택된 디자인 시안 & 시즌 컬러 요약 + 즉시 변경 바 */}
        <div className="rounded-2xl border border-[#D1D6DB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/80 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] font-extrabold text-[#6B7684] dark:text-slate-400">
                현재 적용 테마 · 디자인 · 컬러
              </div>
              <div className="text-xs font-black text-[#191F28] dark:text-white truncate mt-0.5">
                {activeThemeMeta.title} · {activeVarMeta.title}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenDesignWizard(spec.tpl)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-[11px] font-extrabold cursor-pointer shrink-0"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>시안·컬러 팝업</span>
            </button>
          </div>

          {/* 시안 A / B / C / D 빠른 전환 */}
          <div className="grid grid-cols-4 gap-1.5">
            {variantOptions.map((vo) => (
              <button
                key={vo.v}
                type="button"
                onClick={() => handleSetVariantDirect(vo.v)}
                title={vo.title}
                className={`py-1.5 rounded-lg border text-[11px] font-black cursor-pointer transition ${
                  activeVar === vo.v
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
                }`}
              >
                시안 {vo.v}
              </button>
            ))}
          </div>

          {/* 1~12월 컬러 스와치 빠른 전환 + 문구 자동재세팅 */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300">
                시즌 컬러: <b>{activeMonthMeta.ko}</b> ({activeMonthMeta.shortSeason})
              </span>
              <button
                type="button"
                onClick={() => {
                  setSpec((prev) =>
                    applyThemeVariantMonthPreset(prev, prev.tpl, activeVar, prev.month)
                  );
                  notify('현재 테마·시안·컬러에 어울리는 기본 타이틀과 문구로 자동 세팅했습니다.');
                }}
                className="inline-flex items-center gap-1 text-[10.5px] font-black text-[#1B64DA] dark:text-blue-300 hover:underline cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                <span>어울리는 기본문구 자동세팅</span>
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {MONTHLY_THEMES_12.map((m) => {
                const isCurM = spec.month === m.m;
                return (
                  <button
                    key={m.m}
                    type="button"
                    onClick={() => setSpec((p) => ({ ...p, month: m.m }))}
                    title={`${m.ko} (${m.shortSeason})`}
                    className={`rounded-lg p-1 border text-center cursor-pointer transition ${
                      isCurM
                        ? 'border-[#191F28] dark:border-white bg-white dark:bg-slate-800 ring-1 ring-[#191F28]'
                        : 'border-[#E5E8EB] dark:border-slate-800 bg-white/70 dark:bg-slate-900'
                    }`}
                  >
                    <span className="flex h-2.5 rounded-xs overflow-hidden mb-0.5">
                      <span style={{ width: '50%', background: m.primary }} />
                      <span style={{ width: '50%', background: m.accent }} />
                    </span>
                    <span className="block text-[10px] font-black">{m.m}월</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 출력 용지 · 화면 규격 */}
      <div className="space-y-2">
        <div className="text-xs font-black text-[#191F28] dark:text-white">
          2. 출력 규격 선택
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FORMAT_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSpec((p) => ({ ...p, fmt: f.id }))}
              className={`rounded-xl border px-2.5 py-2 text-left cursor-pointer transition ${
                spec.fmt === f.id
                  ? 'border-[#191F28] dark:border-blue-500 bg-[#191F28] dark:bg-blue-600 text-white'
                  : 'border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="text-xs font-black">{f.title}</div>
              <div
                className={`text-[10px] font-semibold ${
                  spec.fmt === f.id ? 'text-slate-300' : 'text-[#6B7684]'
                }`}
              >
                {f.sub}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 3-A. 상시사용형 & 한정특가형 상세 편집 */}
      {(spec.tpl === 'everyday' || spec.tpl === 'limited') && (
        <div className="space-y-3 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">
              3. {spec.tpl === 'everyday' ? '상시사용형' : '한정특가형'} 제품 · 가격 세팅
            </span>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1B64DA] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>엑셀 불러오기</span>
            </button>
          </div>

          {excelCatalog.length > 0 && (
            <div className="relative">
              <input
                type="text"
                value={modelQuery}
                onChange={(e) => setModelQuery(e.target.value)}
                placeholder="업로드된 엑셀에서 모델명 빠른 검색..."
                className={inputCls}
              />
              {searchHits.length > 0 && (
                <div className="absolute left-0 right-0 top-10 z-30 rounded-xl border border-[#D1D6DB] bg-white dark:bg-slate-900 shadow-xl max-h-52 overflow-y-auto divide-y divide-[#E5E8EB]">
                  {searchHits.map((hit, idx) => (
                    <button
                      key={`${hit.m}_${idx}`}
                      type="button"
                      onClick={() => void applyCatalogToActiveMode(hit)}
                      className="w-full px-3 py-2 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-xs cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="font-extrabold truncate">
                        {hit.b} {hit.c} · <b className="text-[#1B64DA]">{hit.m}</b>
                      </span>
                      {hit.f && (
                        <span className="text-[11px] font-black text-[#E60012] shrink-0">
                          {hit.f}만
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 모델코드 입력 + AI 실사 자동 누끼 */}
          <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/60 dark:bg-blue-950/20 p-3 space-y-2">
            <label className={labelCls}>모델코드 입력 → 통합앱 AI 실사 자동 누끼</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={spec.single.modelCode}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    single: { ...p.single, modelCode: e.target.value.toUpperCase() },
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleFetchSingleOrDisplayAiCutout('single');
                  }
                }}
                placeholder="예: RM80F91K1X / OLED77B6XNA"
                className={inputCls}
              />
              <button
                type="button"
                disabled={aiCutoutBusyKey === 'single'}
                onClick={() => void handleFetchSingleOrDisplayAiCutout('single')}
                className="h-9 px-3 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] disabled:opacity-60 text-white text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {aiCutoutBusyKey === 'single' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI 실사 누끼</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>내 사진 올리기 (자동 누끼)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleSingleOrDisplayFileUpload(e, 'single')}
                  className="hidden"
                />
              </label>
              {spec.single.customImg && (
                <button
                  type="button"
                  onClick={() =>
                    setSpec((p) => ({ ...p, single: { ...p.single, customImg: '' } }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#FECDD3] text-[#E60012] text-[11px] font-extrabold cursor-pointer"
                >
                  실사 비우기
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>상단 포인트 배지</label>
              <input
                type="text"
                value={spec.single.kicker}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, kicker: e.target.value } }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                {spec.tpl === 'limited' ? '한정수량 배지' : '행사기간'}
              </label>
              {spec.tpl === 'limited' ? (
                <input
                  type="text"
                  value={spec.single.stockBadge}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      single: { ...p.single, stockBadge: e.target.value },
                    }))
                  }
                  className={inputCls}
                />
              ) : (
                <input
                  type="text"
                  value={spec.single.period}
                  onChange={(e) =>
                    setSpec((p) => ({ ...p, single: { ...p.single, period: e.target.value } }))
                  }
                  className={inputCls}
                />
              )}
            </div>
          </div>

          {spec.tpl === 'limited' && (
            <div>
              <label className={labelCls}>행사 기간 안내</label>
              <input
                type="text"
                value={spec.single.period}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, period: e.target.value } }))
                }
                className={inputCls}
              />
            </div>
          )}

          <div>
            <label className={labelCls}>메인 타이틀 (포스터 제목)</label>
            <input
              type="text"
              value={spec.single.headline}
              onChange={(e) =>
                setSpec((p) => ({ ...p, single: { ...p.single, headline: e.target.value } }))
              }
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>보조 카피 (서브 문구)</label>
            <input
              type="text"
              value={spec.single.lead}
              onChange={(e) =>
                setSpec((p) => ({ ...p, single: { ...p.single, lead: e.target.value } }))
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>브랜드 · 품목명</label>
              <input
                type="text"
                value={spec.single.brandCat}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, brandCat: e.target.value } }))
                }
                placeholder="예: 삼성 · 4도어 냉장고"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>핵심 스펙 (쉼표 구분)</label>
              <input
                type="text"
                value={spec.single.specs}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, specs: e.target.value } }))
                }
                placeholder="에너지 1등급, AI 맞춤제어"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>기준가 (만원 단위)</label>
              <input
                type="text"
                value={spec.single.basePrice}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, basePrice: e.target.value } }))
                }
                placeholder="예: 289"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>최종 최대혜택가 (만원 단위)</label>
              <input
                type="text"
                value={spec.single.finalPrice}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, finalPrice: e.target.value } }))
                }
                placeholder="예: 249"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>혜택 강조 문구 (미입력 시 자동계산)</label>
              <input
                type="text"
                value={spec.single.saveOverride}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    single: { ...p.single, saveOverride: e.target.value },
                  }))
                }
                placeholder="자동 (-40만원 혜택)"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>하단 혜택 상세 조건</label>
              <input
                type="text"
                value={spec.single.benefit}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, benefit: e.target.value } }))
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3-B. 세트판매형 (일반·구독 동일 디자인 공유 + 터치 배치 + 카드·프리드 혜택) */}
      {spec.tpl === 'package' && (
        <div className="space-y-3 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="text-xs font-black">
            3. 세트판매형 모드 · 품목 실사 · 혜택 세팅
          </div>

          {/* 일반 vs 구독 모드 전환 (디자인은 100% 동일하게 유지) */}
          <div className="rounded-2xl border border-[#D1D6DB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-3 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, saleMode: 'sale' } }))
                }
                className={`py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                  spec.pkg.saleMode === 'sale'
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968]'
                }`}
              >
                일반 세트 판매
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, saleMode: 'sub' } }))
                }
                className={`py-2 rounded-xl text-xs font-black border cursor-pointer transition ${
                  spec.pkg.saleMode === 'sub'
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968]'
                }`}
              >
                다품목 구독 모드
              </button>
            </div>
            <p className="text-[10.5px] font-bold text-[#6B7684] dark:text-slate-400">
              일반과 구독 모두 동일한 디자인 시안(A~D)과 시즌 컬러를 사용하며 가격 표기만 전환됩니다.
            </p>

            {spec.pkg.saleMode === 'sub' && (
              <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                <span className="text-[11px] font-extrabold text-[#4E5968] mr-1">구독 약정:</span>
                {['36개월', '48개월', '60개월', '72개월'].map((mStr) => (
                  <button
                    key={mStr}
                    type="button"
                    onClick={() =>
                      setSpec((p) => ({ ...p, pkg: { ...p.pkg, subMonths: mStr } }))
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                      spec.pkg.subMonths === mStr
                        ? 'bg-[#191F28] text-white border-[#191F28]'
                        : 'bg-white dark:bg-slate-800 border-[#D1D6DB]'
                    }`}
                  >
                    {mStr}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 세트 구성품 추가 (모델명 AI 누끼 + 사진 업로드) */}
          <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/60 dark:bg-blue-950/20 p-3 space-y-2">
            <label className={labelCls}>
              세트 품목 추가 ({spec.pkg.items.length}/6) — 무대에서 터치 드래그·크기조절
            </label>
            <div className="relative flex items-center gap-1.5">
              <input
                type="text"
                value={pkgModelInput}
                onChange={(e) => setPkgModelInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddPkgByModelAi();
                  }
                }}
                placeholder="모델코드 입력 (예: OLED77B6XNA)"
                className={inputCls}
              />
              <button
                type="button"
                disabled={aiCutoutBusyKey === 'pkg_add'}
                onClick={() => void handleAddPkgByModelAi()}
                className="h-9 px-3 rounded-xl bg-[#1B64DA] text-white text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
              >
                {aiCutoutBusyKey === 'pkg_add' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>AI 실사 추가</span>
              </button>

              {pkgSearchHits.length > 0 && (
                <div className="absolute left-0 right-0 top-10 z-30 rounded-xl border border-[#D1D6DB] bg-white dark:bg-slate-900 shadow-xl max-h-44 overflow-y-auto divide-y divide-[#E5E8EB]">
                  {pkgSearchHits.map((hit, idx) => (
                    <button
                      key={`${hit.m}_${idx}`}
                      type="button"
                      onClick={() =>
                        void handleAddPkgByModelAi(hit.m, `${hit.b} ${hit.c}`.trim())
                      }
                      className="w-full px-3 py-2 text-left hover:bg-[#F8FAFC] text-xs font-extrabold cursor-pointer"
                    >
                      {hit.b} {hit.c} · <span className="text-[#1B64DA]">{hit.m}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[11px] font-extrabold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>사진으로 품목 추가 (자동 누끼)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handlePkgNewPhotoUpload(e)}
                  className="hidden"
                />
              </label>

              {spec.pkg.items.length > 0 && (
                <button
                  type="button"
                  onClick={() => adjustSelectedPkgItem('auto')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[11px] font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>자동 비례 정렬</span>
                </button>
              )}
            </div>

            {/* 등록된 세트 품목 리스트 */}
            {spec.pkg.items.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {spec.pkg.items.map((it, idx) => {
                  const isSel = selectedPkgItemId === it.id;
                  return (
                    <div
                      key={it.id}
                      onClick={() => setSelectedPkgItemId(it.id)}
                      className={`rounded-xl border p-2 bg-white dark:bg-slate-900 space-y-1.5 cursor-pointer ${
                        isSel ? 'border-[#2563EB] ring-1 ring-[#2563EB]' : 'border-[#E5E8EB]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-[#191F28] text-white text-[10.5px] font-black inline-flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={it.cat}
                          onChange={(e) =>
                            setSpec((p) => ({
                              ...p,
                              pkg: {
                                ...p.pkg,
                                items: p.pkg.items.map((x) =>
                                  x.id === it.id ? { ...x, cat: e.target.value } : x
                                ),
                              },
                            }))
                          }
                          placeholder="품목명 (예: 77형 TV)"
                          className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-[#E5E8EB] text-[11.5px] font-extrabold"
                        />
                        <input
                          type="text"
                          value={it.model}
                          onChange={(e) =>
                            setSpec((p) => ({
                              ...p,
                              pkg: {
                                ...p.pkg,
                                items: p.pkg.items.map((x) =>
                                  x.id === it.id
                                    ? { ...x, model: e.target.value.toUpperCase() }
                                    : x
                                ),
                              },
                            }))
                          }
                          placeholder="모델코드"
                          className="w-28 h-7 px-2 rounded-lg border border-[#E5E8EB] font-mono text-[11px] font-bold"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-1 text-[10.5px] font-extrabold">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={aiCutoutBusyKey === `pkg_${it.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleFetchPkgItemAiCutout(it.id, it.model);
                            }}
                            className="px-2 py-1 rounded bg-[#EFF6FF] text-[#1B64DA] cursor-pointer"
                          >
                            {aiCutoutBusyKey === `pkg_${it.id}` ? '추출중...' : 'AI 누끼'}
                          </button>
                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="px-2 py-1 rounded bg-[#F2F4F6] text-[#4E5968] cursor-pointer"
                          >
                            사진교체
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => void handlePkgReplacePhoto(e, it.id)}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {isSel && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                adjustSelectedPkgItem('bigger');
                              }}
                              title="크게"
                              className="p-1 rounded bg-slate-100 cursor-pointer"
                            >
                              <Maximize2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                adjustSelectedPkgItem('smaller');
                              }}
                              title="작게"
                              className="p-1 rounded bg-slate-100 cursor-pointer"
                            >
                              <Minimize2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                adjustSelectedPkgItem('flip');
                              }}
                              title="좌우반전"
                              className="p-1 rounded bg-slate-100 cursor-pointer"
                            >
                              <FlipHorizontal className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                adjustSelectedPkgItem('front');
                              }}
                              title="맨앞으로"
                              className="p-1 rounded bg-slate-100 cursor-pointer"
                            >
                              <Layers className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSpec((p) => ({
                              ...p,
                              pkg: {
                                ...p.pkg,
                                items: p.pkg.items.filter((x) => x.id !== it.id),
                              },
                            }));
                            if (isSel) setSelectedPkgItemId(null);
                          }}
                          className="p-1 text-[#E60012] cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>서브 리드 카피</label>
              <input
                type="text"
                value={spec.pkg.subKicker}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, subKicker: e.target.value } }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>행사 기간</label>
              <input
                type="text"
                value={spec.pkg.period}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, period: e.target.value } }))
                }
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>세트 메인 타이틀</label>
            <input
              type="text"
              value={spec.pkg.title}
              onChange={(e) =>
                setSpec((p) => ({ ...p, pkg: { ...p.pkg, title: e.target.value } }))
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>
                {spec.pkg.saleMode === 'sub'
                  ? '월 기본 구독료 합산 (만원)'
                  : '단품 합산 기준가 (만원)'}
              </label>
              <input
                type="text"
                value={spec.pkg.baseTotal}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, baseTotal: e.target.value } }))
                }
                placeholder={spec.pkg.saleMode === 'sub' ? '예: 23.8' : '예: 815'}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                {spec.pkg.saleMode === 'sub'
                  ? '월 통합 체감가 (만원)'
                  : '세트 최종 체감가 (만원)'}
              </label>
              <input
                type="text"
                value={spec.pkg.finalTotal}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, finalTotal: e.target.value } }))
                }
                placeholder={spec.pkg.saleMode === 'sub' ? '예: 14.9' : '예: 689'}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>혜택 강조 문구 (미입력 시 자동계산)</label>
            <input
              type="text"
              value={spec.pkg.saveOverride}
              onChange={(e) =>
                setSpec((p) => ({ ...p, pkg: { ...p.pkg, saveOverride: e.target.value } }))
              }
              placeholder="미입력 시 차액 자동 표기"
              className={inputCls}
            />
          </div>

          {/* 세트 전용 제휴카드 혜택칸 & 프리드 결합 혜택칸 */}
          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 p-3 space-y-2.5 bg-[#F8FAFC] dark:bg-slate-900/60">
            <label className="inline-flex items-center gap-1.5 text-xs font-black cursor-pointer">
              <input
                type="checkbox"
                checked={spec.pkg.showCardBenefit}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    pkg: { ...p.pkg, showCardBenefit: e.target.checked },
                  }))
                }
              />
              <span>제휴카드 혜택칸 노출</span>
            </label>
            {spec.pkg.showCardBenefit && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={spec.pkg.cardBenefitTitle}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      pkg: { ...p.pkg, cardBenefitTitle: e.target.value },
                    }))
                  }
                  placeholder="제휴카드 혜택 제목"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={spec.pkg.cardBenefitDesc}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      pkg: { ...p.pkg, cardBenefitDesc: e.target.value },
                    }))
                  }
                  placeholder="예: 롯데·신한 제휴카드 캐시백 30만 반영"
                  className={inputCls}
                />
              </div>
            )}

            <label className="inline-flex items-center gap-1.5 text-xs font-black cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={spec.pkg.showPreedBenefit}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    pkg: { ...p.pkg, showPreedBenefit: e.target.checked },
                  }))
                }
              />
              <span>프리드 결합 혜택칸 노출</span>
            </label>
            {spec.pkg.showPreedBenefit && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={spec.pkg.preedBenefitTitle}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      pkg: { ...p.pkg, preedBenefitTitle: e.target.value },
                    }))
                  }
                  placeholder="프리드 혜택 제목"
                  className={inputCls}
                />
                <input
                  type="text"
                  value={spec.pkg.preedBenefitDesc}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      pkg: { ...p.pkg, preedBenefitDesc: e.target.value },
                    }))
                  }
                  placeholder="예: 하이프리드 결합 지원금 반영 (만기 환급 약정)"
                  className={inputCls}
                />
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>하단 안내 문구</label>
            <input
              type="text"
              value={spec.pkg.condNote}
              onChange={(e) =>
                setSpec((p) => ({ ...p, pkg: { ...p.pkg, condNote: e.target.value } }))
              }
              className={inputCls}
            />
          </div>
        </div>
      )}

      {/* 3-C. 전시상품형 상세 편집 */}
      {spec.tpl === 'display' && (
        <div className="space-y-3 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">3. 전시상품형 제품 · 진열할인가 세팅</span>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1B64DA] cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>엑셀 재고 검색</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/60 dark:bg-blue-950/20 p-3 space-y-2">
            <label className={labelCls}>진열 모델코드 입력 → AI 실사 자동 누끼</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={spec.display.modelCode}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, modelCode: e.target.value.toUpperCase() },
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleFetchSingleOrDisplayAiCutout('display');
                  }
                }}
                placeholder="예: AF90H19D24GRS"
                className={inputCls}
              />
              <button
                type="button"
                disabled={aiCutoutBusyKey === 'display'}
                onClick={() => void handleFetchSingleOrDisplayAiCutout('display')}
                className="h-9 px-3 rounded-xl bg-[#1B64DA] text-white text-xs font-black inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
              >
                {aiCutoutBusyKey === 'display' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI 실사 누끼</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[11px] font-extrabold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>실물 진열사진 업로드 (자동 누끼)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleSingleOrDisplayFileUpload(e, 'display')}
                  className="hidden"
                />
              </label>
              {spec.display.customImg && (
                <button
                  type="button"
                  onClick={() =>
                    setSpec((p) => ({ ...p, display: { ...p.display, customImg: '' } }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#FECDD3] text-[#E60012] text-[11px] font-extrabold cursor-pointer"
                >
                  실사 비우기
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>진열 한정도 배지</label>
              <input
                type="text"
                value={spec.display.badgeText}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, badgeText: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>컨디션 등급 표기</label>
              <input
                type="text"
                value={spec.display.conditionGrade}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, conditionGrade: e.target.value },
                  }))
                }
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>전시 메인 타이틀</label>
            <input
              type="text"
              value={spec.display.headline}
              onChange={(e) =>
                setSpec((p) => ({ ...p, display: { ...p.display, headline: e.target.value } }))
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>브랜드 · 품목명</label>
              <input
                type="text"
                value={spec.display.brandCat}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, display: { ...p.display, brandCat: e.target.value } }))
                }
                placeholder="예: LG · 오브제 김치냉장고"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>핵심 스펙 (쉼표 구분)</label>
              <input
                type="text"
                value={spec.display.specs}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, display: { ...p.display, specs: e.target.value } }))
                }
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>안심 보증 체크 문구 (쉼표 구분)</label>
            <input
              type="text"
              value={spec.display.trustPills}
              onChange={(e) =>
                setSpec((p) => ({
                  ...p,
                  display: { ...p.display, trustPills: e.target.value },
                }))
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>정상 출고가 (만원)</label>
              <input
                type="text"
                value={spec.display.listPrice}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, listPrice: e.target.value },
                  }))
                }
                placeholder="예: 289"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>기본 진열할인가 (만원)</label>
              <input
                type="text"
                value={spec.display.displayPrice}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, displayPrice: e.target.value },
                  }))
                }
                placeholder="예: 204"
                className={inputCls}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E8EB] dark:border-slate-800 p-2.5 space-y-2 bg-[#F8FAFC] dark:bg-slate-900/60">
            <label className="inline-flex items-center gap-1.5 text-xs font-black cursor-pointer">
              <input
                type="checkbox"
                checked={spec.display.showExtraCard}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, showExtraCard: e.target.checked },
                  }))
                }
              />
              <span>제휴카드 추가 반영 최종 진열특가 표시</span>
            </label>
            {spec.display.showExtraCard && (
              <input
                type="text"
                value={spec.display.extraCardPrice}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, extraCardPrice: e.target.value },
                  }))
                }
                placeholder="제휴 최종 진열특가 (예: 189)"
                className={inputCls}
              />
            )}
          </div>

          <div>
            <label className={labelCls}>하단 안내 문구</label>
            <input
              type="text"
              value={spec.display.benefit}
              onChange={(e) =>
                setSpec((p) => ({ ...p, display: { ...p.display, benefit: e.target.value } }))
              }
              className={inputCls}
            />
          </div>
        </div>
      )}
    </aside>
  );
};

export default StorePopLeftSidebar;
