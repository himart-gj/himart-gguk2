import React from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  FileSpreadsheet,
  FlipHorizontal,
  Layers,
  LayoutGrid,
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
import StorePopIspMenuForms from './StorePopIspMenuForms';
import StorePopStyleAndCalcDeck from './StorePopStyleAndCalcDeck';
import {
  adjustPackageHiPlusCount,
  applyThemeVariantMonthPreset,
  computeAutoPackageStageLayout,
  computePackageSubCalculation,
  CustomPopTemplateDef,
  cutoutUploadedFile,
  estimateApplianceBaseWidth,
  formatWonToManwonStr,
  getActiveVariantForSpec,
  isBuiltinVariant,
  MONTHLY_THEMES_12,
  normalizePackageSubPeriod,
  PackageSubPeriod,
  STORE_POP_FORMAT_OPTIONS,
  STORE_POP_HI_PLUS_PLANS,
  STORE_POP_MASTER_THEMES,
  STORE_POP_MAX_HI_PLUS_ACCOUNTS,
  STORE_POP_PACKAGE_SUB_PERIOD_OPTIONS,
  StorePopMasterKind,
  StorePopSpec,
  StudioCatalogItem,
  syncPackageSubAutoFields,
  THEME_VARIANT_OPTIONS,
} from './storePopStudioConfig';

export interface StorePopLeftSidebarProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  customTemplates: CustomPopTemplateDef[];
  onToggleCustomMask: (tplId: string, nextMask: boolean) => void;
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
  onOpenFormatModal: () => void;
  onOpenHubLauncher: () => void;
  onAddSpecToQueue?: (customSpec: StorePopSpec, msg?: string) => void;
  notify: (msg: string) => void;
}

export const StorePopLeftSidebar: React.FC<StorePopLeftSidebarProps> = ({
  spec,
  setSpec,
  customTemplates,
  onToggleCustomMask,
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
  onOpenFormatModal,
  onOpenHubLauncher,
  onAddSpecToQueue,
  notify,
}) => {
  const activeVar = getActiveVariantForSpec(spec);
  const activeThemeMeta =
    STORE_POP_MASTER_THEMES.find((t) => t.id === spec.tpl) || STORE_POP_MASTER_THEMES[0];
  const variantOptions = THEME_VARIANT_OPTIONS[spec.tpl] || THEME_VARIANT_OPTIONS.everyday;
  const activeCustomTpl = !isBuiltinVariant(activeVar)
    ? customTemplates.find((c) => c.id === activeVar) || null
    : null;
  const activeVarLabel = activeCustomTpl
    ? activeCustomTpl.title
    : (variantOptions.find((v) => v.v === activeVar)?.v ? `시안 ${activeVar}` : '시안 A');
  const activeMonthMeta =
    MONTHLY_THEMES_12.find((m) => m.m === spec.month) || MONTHLY_THEMES_12[0];
  const activeFmtMeta =
    STORE_POP_FORMAT_OPTIONS.find((f) => f.id === spec.fmt) || STORE_POP_FORMAT_OPTIONS[0];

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
        const defP = normalizePackageSubPeriod(prev.pkg.subMonths, 60);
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
            subPeriod: defP,
          },
        ];
        return {
          ...prev,
          pkg: syncPackageSubAutoFields({
            ...prev.pkg,
            items: prev.pkg.freePlaced ? nextItems : computeAutoPackageStageLayout(nextItems),
          }),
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
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] dark:focus:border-blue-400 min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1 truncate';

  return (
    <aside className="bg-white dark:bg-[#111827] border-b min-[600px]:border-b-0 min-[600px]:border-r border-[#D1D6DB] dark:border-slate-800 p-3 sm:p-3.5 space-y-3 min-w-0">
      {/* 1순위 최상단: 지점명 · 연락처 · 디자인 인장 버튼 */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowStoreCfg((v) => !v)}
          className="w-full px-3 py-2.5 flex items-center justify-between gap-1.5 text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-black min-w-0">
            <Building2 className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
            <span className="truncate">지점명 · 연락처 · 디자인 인장</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10px] font-extrabold text-[#191F28] dark:text-slate-200 max-w-[74px] truncate">
              {spec.store.branchName}
            </span>
            {showStoreCfg ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#6B7684]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#6B7684]" />
            )}
          </span>
        </button>

        {showStoreCfg && (
          <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-[#E5E8EB] dark:border-slate-800">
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

            <div className="flex flex-col gap-1.5 pt-0.5 text-[11px] font-bold">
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
                <span>하단 주소·연락처 푸터 표시</span>
              </label>
              <div className="flex items-center gap-3 flex-wrap">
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
                  <span>원형 인장</span>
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
                  <span>타공 노치</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 5대 대표 메뉴 · 시안 칩 · AI/수동 색감 · 디자인 글자체 · 4대 계산기 덱 */}
      <StorePopStyleAndCalcDeck
        spec={spec}
        setSpec={setSpec}
        onOpenHubLauncher={onOpenHubLauncher}
        notify={notify}
      />

      {/* 2순위: [테마 선택] 과 [출력 규격] 가로 나란히 배치 (클릭 시 팝업 오픈) */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onOpenDesignWizard(spec.tpl)}
          className="rounded-2xl border-2 border-[#E60012]/80 bg-[#FFF1F2]/75 dark:bg-rose-500/15 hover:border-[#E60012] p-2.5 text-left transition cursor-pointer min-w-0"
        >
          <div className="flex items-center gap-1 text-[11px] font-black text-[#E60012] dark:text-rose-300">
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">테마 선택</span>
          </div>
          <div className="text-xs font-black text-[#191F28] dark:text-white mt-1 truncate">
            {activeThemeMeta.shortTitle} · {activeVarLabel}
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
              style={{ background: activeMonthMeta.accent }}
            />
            <span className="text-[10px] font-bold text-[#6B7684] dark:text-slate-400 truncate">
              {spec.month}월 컬러
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenFormatModal}
          className="rounded-2xl border-2 border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 hover:border-[#191F28] p-2.5 text-left transition cursor-pointer min-w-0"
        >
          <div className="flex items-center gap-1 text-[11px] font-black text-[#1B64DA] dark:text-blue-300">
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">출력 규격</span>
          </div>
          <div className="text-xs font-black text-[#191F28] dark:text-white mt-1 truncate">
            {activeFmtMeta.shortLabel}
          </div>
          <div className="text-[10px] font-bold text-[#6B7684] dark:text-slate-400 mt-0.5 truncate">
            {activeFmtMeta.dimLabel}
          </div>
        </button>
      </div>

      {/* 커스텀 디자인 사용 중일 때 샘플글자 가림막 토글 + 기본문구 리셋 */}
      <div className="flex items-center justify-between gap-1.5 flex-wrap px-0.5">
        {activeCustomTpl ? (
          <button
            type="button"
            onClick={() =>
              onToggleCustomMask(activeCustomTpl.id, !activeCustomTpl.maskSampleText)
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${
              activeCustomTpl.maskSampleText
                ? 'bg-[#191F28] text-white border-[#191F28]'
                : 'bg-white dark:bg-slate-800 border-[#D1D6DB] text-[#4E5968]'
            }`}
          >
            <EyeOff className="w-3 h-3" />
            <span>원본 글자 가림막 {activeCustomTpl.maskSampleText ? 'ON' : 'OFF'}</span>
          </button>
        ) : (
          <span className="text-[10.5px] font-bold text-[#6B7684] dark:text-slate-400">
            우측 포스터 글자 직접 클릭 수정 가능
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            setSpec((prev) =>
              applyThemeVariantMonthPreset(prev, prev.tpl, activeVar, prev.month)
            );
            notify('현재 시즌에 어울리는 기본 타이틀·문구로 재세팅했습니다.');
          }}
          className="inline-flex items-center gap-1 text-[10.5px] font-black text-[#1B64DA] dark:text-blue-300 hover:underline cursor-pointer ml-auto"
        >
          <Wand2 className="w-3 h-3" />
          <span>시즌 기본문구 세팅</span>
        </button>
      </div>

      {/* 3-A. 상시사용형 & 한정특가형 순서형 입력칸 */}
      {(spec.tpl === 'everyday' || spec.tpl === 'limited') && (
        <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-black truncate">
              {spec.tpl === 'everyday' ? '상시사용형' : '한정특가형'} 입력
            </span>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#1B64DA] shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3 h-3" />
              <span>엑셀 검색</span>
            </button>
          </div>

          {excelCatalog.length > 0 && (
            <div className="relative">
              <input
                type="text"
                value={modelQuery}
                onChange={(e) => setModelQuery(e.target.value)}
                placeholder="엑셀 모델명 빠른 검색..."
                className={inputCls}
              />
              {searchHits.length > 0 && (
                <div className="absolute left-0 right-0 top-10 z-30 rounded-xl border border-[#D1D6DB] bg-white dark:bg-slate-900 shadow-xl max-h-52 overflow-y-auto divide-y divide-[#E5E8EB]">
                  {searchHits.map((hit, idx) => (
                    <button
                      key={`${hit.m}_${idx}`}
                      type="button"
                      onClick={() => void applyCatalogToActiveMode(hit)}
                      className="w-full px-2.5 py-2 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-xs cursor-pointer flex items-center justify-between gap-1.5"
                    >
                      <span className="font-extrabold truncate">
                        {hit.b} · <b className="text-[#1B64DA]">{hit.m}</b>
                      </span>
                      {hit.f && (
                        <span className="text-[10.5px] font-black text-[#E60012] shrink-0">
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
          <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/60 dark:bg-blue-950/20 p-2.5 space-y-2">
            <label className={labelCls}>모델코드 → AI 실사 누끼</label>
            <div className="flex flex-col min-[920px]:flex-row gap-1.5">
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
                placeholder="모델명 (예: RM80F91K1X)"
                className={inputCls}
              />
              <button
                type="button"
                disabled={aiCutoutBusyKey === 'single'}
                onClick={() => void handleFetchSingleOrDisplayAiCutout('single')}
                className="h-9 px-2.5 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] disabled:opacity-60 text-white text-xs font-black inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer"
              >
                {aiCutoutBusyKey === 'single' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI 누끼</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[10.5px] font-extrabold cursor-pointer">
                <Upload className="w-3 h-3 text-[#1B64DA]" />
                <span>내 사진 올리기</span>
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
                  className="px-2 py-1 rounded-lg border border-[#FECDD3] text-[#E60012] text-[10.5px] font-extrabold cursor-pointer"
                >
                  실사 비우기
                </button>
              )}
            </div>
          </div>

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

          <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-2">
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
                {spec.tpl === 'limited' ? '한정수량 배지' : '행사 기간'}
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

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className={labelCls}>기준가 (만원)</label>
              <input
                type="text"
                value={spec.single.basePrice}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, basePrice: e.target.value } }))
                }
                placeholder="289"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>최종 혜택가 (만원)</label>
              <input
                type="text"
                value={spec.single.finalPrice}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, single: { ...p.single, finalPrice: e.target.value } }))
                }
                placeholder="249"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>혜택 강조 배지 (비우면 자동계산)</label>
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
      )}

      {/* 3-B. 세트판매형 순서형 입력칸 */}
      {spec.tpl === 'package' && (
        <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="text-xs font-black">세트판매형 모드 · 품목 · 가격 입력</div>

          <div className="rounded-2xl border border-[#D1D6DB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-2.5 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, saleMode: 'sale' } }))
                }
                className={`py-1.5 rounded-xl text-[11px] font-black border cursor-pointer transition ${
                  spec.pkg.saleMode === 'sale'
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968]'
                }`}
              >
                일반 판매
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    pkg: syncPackageSubAutoFields({ ...p.pkg, saleMode: 'sub' }),
                  }))
                }
                className={`py-1.5 rounded-xl text-[11px] font-black border cursor-pointer transition ${
                  spec.pkg.saleMode === 'sub'
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968]'
                }`}
              >
                다품목 구독
              </button>
            </div>

            {spec.pkg.saleMode === 'sub' && (() => {
              const pkgSubCalc = computePackageSubCalculation(spec.pkg);
              return (
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300">
                      기본 약정기간 (품목별 36·60개월 개별 지정 가능)
                    </span>
                    {pkgSubCalc.isMixedPeriod && (
                      <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-black">
                        36·60개월 맞춤
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {STORE_POP_PACKAGE_SUB_PERIOD_OPTIONS.map((pNum) => {
                      const mStr = `${pNum}개월`;
                      const isActive =
                        !pkgSubCalc.isMixedPeriod &&
                        pkgSubCalc.representativePeriod === pNum;
                      return (
                        <button
                          key={mStr}
                          type="button"
                          onClick={() =>
                            setSpec((p) => ({
                              ...p,
                              pkg: syncPackageSubAutoFields({
                                ...p.pkg,
                                subMonths: mStr,
                                items: p.pkg.items.map((x) => ({
                                  ...x,
                                  subPeriod: pNum as PackageSubPeriod,
                                })),
                              }),
                            }))
                          }
                          className={`py-1.5 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                            isActive
                              ? 'bg-[#191F28] text-white border-[#191F28]'
                              : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-200'
                          }`}
                        >
                          전체 {mStr} 일괄적용
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* 세트 구성품 추가 */}
          <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/60 dark:bg-blue-950/20 p-2.5 space-y-2">
            <label className={labelCls}>세트 품목 추가 ({spec.pkg.items.length}/6)</label>
            <div className="relative flex flex-col min-[920px]:flex-row gap-1.5">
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
                placeholder="모델코드 입력"
                className={inputCls}
              />
              <button
                type="button"
                disabled={aiCutoutBusyKey === 'pkg_add'}
                onClick={() => void handleAddPkgByModelAi()}
                className="h-9 px-2.5 rounded-xl bg-[#1B64DA] text-white text-xs font-black inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
              >
                {aiCutoutBusyKey === 'pkg_add' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>실사 추가</span>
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
                      className="w-full px-2.5 py-2 text-left hover:bg-[#F8FAFC] text-xs font-extrabold cursor-pointer truncate"
                    >
                      {hit.b} · <span className="text-[#1B64DA]">{hit.m}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[10.5px] font-extrabold cursor-pointer">
                <Upload className="w-3 h-3 text-[#1B64DA]" />
                <span>사진 추가</span>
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
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[10.5px] font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>자동 정렬</span>
                </button>
              )}
            </div>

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
                      <div className="flex items-center gap-1">
                        <span className="w-4 h-4 rounded-full bg-[#191F28] text-white text-[10px] font-black inline-flex items-center justify-center shrink-0">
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
                          placeholder="품목명"
                          className="flex-1 min-w-0 h-7 px-1.5 rounded-lg border border-[#E5E8EB] text-[11px] font-extrabold"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSpec((p) => ({
                              ...p,
                              pkg: syncPackageSubAutoFields({
                                ...p.pkg,
                                items: p.pkg.items.filter((x) => x.id !== it.id),
                              }),
                            }));
                            if (isSel) setSelectedPkgItemId(null);
                          }}
                          className="p-1 text-[#E60012] cursor-pointer shrink-0"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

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
                        className="w-full h-7 px-2 rounded-lg border border-[#E5E8EB] font-mono text-[11px] font-bold"
                      />

                      {spec.pkg.saleMode === 'sub' && (() => {
                        const itemPeriod = normalizePackageSubPeriod(
                          it.subPeriod,
                          normalizePackageSubPeriod(spec.pkg.subMonths, 60)
                        );
                        return (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="grid grid-cols-12 gap-1 items-center pt-0.5"
                          >
                            <div className="col-span-5 grid grid-cols-2 gap-0.5 bg-[#F2F4F6] dark:bg-slate-800 p-0.5 rounded-lg">
                              {STORE_POP_PACKAGE_SUB_PERIOD_OPTIONS.map((pOpt) => (
                                <button
                                  key={pOpt}
                                  type="button"
                                  onClick={() =>
                                    setSpec((p) => ({
                                      ...p,
                                      pkg: syncPackageSubAutoFields({
                                        ...p.pkg,
                                        items: p.pkg.items.map((x) =>
                                          x.id === it.id
                                            ? { ...x, subPeriod: pOpt as PackageSubPeriod }
                                            : x
                                        ),
                                      }),
                                    }))
                                  }
                                  className={`py-1 rounded-md text-[10px] font-black cursor-pointer transition ${
                                    itemPeriod === pOpt
                                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                                      : 'text-[#4E5968] dark:text-slate-300'
                                  }`}
                                >
                                  {pOpt}개월
                                </button>
                              ))}
                            </div>
                            <div className="col-span-7 relative">
                              <input
                                type="text"
                                inputMode="numeric"
                                value={
                                  it.monthlyFee && it.monthlyFee > 0
                                    ? it.monthlyFee.toLocaleString('ko-KR')
                                    : ''
                                }
                                onChange={(e) => {
                                  const rawDigits = e.target.value.replace(/[^0-9]/g, '');
                                  const nextFee = rawDigits ? parseInt(rawDigits, 10) : 0;
                                  setSpec((p) => ({
                                    ...p,
                                    pkg: syncPackageSubAutoFields({
                                      ...p.pkg,
                                      items: p.pkg.items.map((x) =>
                                        x.id === it.id ? { ...x, monthlyFee: nextFee } : x
                                      ),
                                    }),
                                  }));
                                }}
                                placeholder="월 구독료(원)"
                                className="w-full h-7 pl-2 pr-5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 font-mono text-[11px] font-extrabold text-right"
                              />
                              <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#6B7280] pointer-events-none">
                                원
                              </span>
                            </div>
                          </div>
                        );
                      })()}

                      <div className="flex items-center justify-between gap-1 flex-wrap text-[10px] font-extrabold">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={aiCutoutBusyKey === `pkg_${it.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleFetchPkgItemAiCutout(it.id, it.model);
                            }}
                            className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1B64DA] cursor-pointer"
                          >
                            {aiCutoutBusyKey === `pkg_${it.id}` ? '추출중' : 'AI누끼'}
                          </button>
                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="px-1.5 py-0.5 rounded bg-[#F2F4F6] text-[#4E5968] cursor-pointer"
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
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                adjustSelectedPkgItem('bigger');
                              }}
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
                              className="p-1 rounded bg-slate-100 cursor-pointer"
                            >
                              <Layers className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {spec.pkg.saleMode === 'sub' && (() => {
            const subCalc = computePackageSubCalculation(spec.pkg);
            return (
              <div className="rounded-2xl border border-[#99F6E4] dark:border-teal-500/30 bg-[#F0FDFA]/80 dark:bg-teal-950/20 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black text-[#0F766E] dark:text-teal-300">
                    Hi구독플러스 결합 (도합 최대 {STORE_POP_MAX_HI_PLUS_ACCOUNTS}구좌)
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#0F766E] text-white text-[10px] font-black font-mono">
                    {subCalc.totalHiPlusAccounts} / {STORE_POP_MAX_HI_PLUS_ACCOUNTS}구좌
                  </span>
                </div>

                <div className="space-y-1.5">
                  {STORE_POP_HI_PLUS_PLANS.map((plan) => {
                    const count = subCalc.counts[plan.id];
                    const activeUnitWon =
                      subCalc.representativePeriod === 36
                        ? plan.monthlySupport36Won
                        : plan.monthlySupport60Won;
                    const canAdd =
                      subCalc.totalHiPlusAccounts < STORE_POP_MAX_HI_PLUS_ACCOUNTS;
                    return (
                      <div
                        key={plan.id}
                        className={`rounded-xl border px-2 py-1.5 bg-white dark:bg-slate-900 flex items-center justify-between gap-1.5 ${
                          count > 0
                            ? 'border-[#0D9488] ring-1 ring-[#0D9488]/30'
                            : 'border-[#E5E8EB] dark:border-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-[11px] font-black text-[#191F28] dark:text-white">
                              {plan.name}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-[#F0FDFA] dark:bg-teal-900/40 text-[#0F766E] dark:text-teal-300 text-[10px] font-extrabold">
                              월 {plan.depositMan}만원
                            </span>
                          </div>
                          <div className="text-[10px] font-bold text-[#6B7280] dark:text-slate-400 font-mono">
                            {subCalc.representativePeriod}개월 기준 월 -
                            {activeUnitWon.toLocaleString('ko-KR')}원 지원
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={count <= 0}
                            onClick={() =>
                              setSpec((p) => ({
                                ...p,
                                pkg: syncPackageSubAutoFields({
                                  ...p.pkg,
                                  showPreedBenefit: true,
                                  subHiPlusCounts: adjustPackageHiPlusCount(
                                    p.pkg.subHiPlusCounts,
                                    plan.id,
                                    -1
                                  ),
                                }),
                              }))
                            }
                            className="w-6 h-6 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs font-black cursor-pointer disabled:opacity-35"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-black text-[#191F28] dark:text-white">
                            {count}
                          </span>
                          <button
                            type="button"
                            disabled={!canAdd}
                            onClick={() =>
                              setSpec((p) => ({
                                ...p,
                                pkg: syncPackageSubAutoFields({
                                  ...p.pkg,
                                  showPreedBenefit: true,
                                  subHiPlusCounts: adjustPackageHiPlusCount(
                                    p.pkg.subHiPlusCounts,
                                    plan.id,
                                    1
                                  ),
                                }),
                              }))
                            }
                            className="w-6 h-6 rounded-lg border border-[#0F766E] bg-[#0F766E] text-white text-xs font-black cursor-pointer disabled:opacity-35"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-1 border-t border-[#99F6E4]/70 dark:border-teal-800/50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-extrabold text-[#1E3A8A] dark:text-blue-300">
                      제휴카드 월 캐시백 차감
                    </span>
                    <span className="text-[10.5px] font-black font-mono text-[#1D4ED8] dark:text-blue-300">
                      {(spec.pkg.subCardMonthlyDiscount || 0) > 0
                        ? `월 -${(spec.pkg.subCardMonthlyDiscount || 0).toLocaleString('ko-KR')}원`
                        : '미적용'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[
                      { label: '없음', won: 0, minSpend: 300000 },
                      { label: '1.3만(삼성)', won: 13000, minSpend: 300000 },
                      { label: '1.8만(롯데)', won: 18000, minSpend: 300000 },
                      { label: '2.0만', won: 20000, minSpend: 700000 },
                      { label: '2.5만', won: 25000, minSpend: 1200000 },
                    ].map((preset) => {
                      const active =
                        (spec.pkg.subCardMonthlyDiscount || 0) === preset.won;
                      return (
                        <button
                          key={preset.won}
                          type="button"
                          onClick={() =>
                            setSpec((p) => ({
                              ...p,
                              pkg: syncPackageSubAutoFields({
                                ...p.pkg,
                                showCardBenefit: preset.won > 0 ? true : p.pkg.showCardBenefit,
                                subCardMonthlyDiscount: preset.won,
                                subCardMinSpendWon:
                                  preset.won > 0
                                    ? preset.minSpend
                                    : p.pkg.subCardMinSpendWon || 300000,
                              }),
                            }))
                          }
                          className={`py-1 rounded-lg text-[9.5px] font-black border cursor-pointer ${
                            active
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-white dark:bg-slate-900 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {(spec.pkg.subCardMonthlyDiscount || 0) > 0 && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-[#4E5968] dark:text-slate-300">
                        <span>카드 전월 기준실적 (프리드 납입액 자동 인정)</span>
                        <span className="font-mono font-black text-[#1D4ED8] dark:text-blue-300">
                          {formatWonToManwonStr(spec.pkg.subCardMinSpendWon || 300000)}만원
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[300000, 500000, 700000, 800000, 1000000].map((minWon) => {
                          const activeMin =
                            (spec.pkg.subCardMinSpendWon || 300000) === minWon;
                          return (
                            <button
                              key={minWon}
                              type="button"
                              onClick={() =>
                                setSpec((p) => ({
                                  ...p,
                                  pkg: syncPackageSubAutoFields({
                                    ...p.pkg,
                                    subCardMinSpendWon: minWon,
                                  }),
                                }))
                              }
                              className={`py-0.5 rounded-md text-[9.5px] font-extrabold border cursor-pointer ${
                                activeMin
                                  ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-blue-600 dark:border-blue-600'
                                  : 'bg-white dark:bg-slate-900 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
                              }`}
                            >
                              {minWon / 10000}만
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {(subCalc.baseMonthlyWon > 0 || subCalc.totalHiPlusAccounts > 0) && (
                  <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-[#CCFBF1] dark:border-teal-800/60 p-2 space-y-1 text-[10.5px]">
                    <div className="flex items-center justify-between font-bold text-[#4E5968] dark:text-slate-300">
                      <span>월 기본합산 ({subCalc.periodBadgeLabel})</span>
                      <span className="font-mono font-black text-[#191F28] dark:text-white">
                        월 {subCalc.baseMonthlyWon.toLocaleString('ko-KR')}원
                      </span>
                    </div>
                    {subCalc.cardMonthlyDiscountWon > 0 && (
                      <div className="flex items-center justify-between font-bold text-[#1D4ED8] dark:text-blue-300">
                        <span>(-) 제휴카드 혜택</span>
                        <span className="font-mono font-black">
                          -월 {subCalc.cardMonthlyDiscountWon.toLocaleString('ko-KR')}원
                        </span>
                      </div>
                    )}
                    {subCalc.hiPlusMonthlySupportWon > 0 && (
                      <div className="flex items-center justify-between font-bold text-[#0F766E] dark:text-teal-300">
                        <span>(-) 프리드지원금 혜택 ({subCalc.representativePeriod}M)</span>
                        <span className="font-mono font-black">
                          -월 {subCalc.hiPlusMonthlySupportWon.toLocaleString('ko-KR')}원
                        </span>
                      </div>
                    )}
                    {subCalc.totalHiPlusAccounts > 0 && (
                      <div className="flex items-center justify-between font-bold text-[#0F766E] dark:text-teal-300">
                        <span>120개월 만기 환급금 (100%)</span>
                        <span className="font-mono font-black">
                          {Math.round(subCalc.hiPlusMaturityRefundWon / 10000).toLocaleString('ko-KR')}만원 환급
                        </span>
                      </div>
                    )}
                    {subCalc.cardSpendStatusText && (
                      <div
                        className={`rounded-lg px-2 py-1 text-[10px] font-extrabold leading-snug ${
                          subCalc.isCardSpendSatisfiedByPreed
                            ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                            : 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]'
                        }`}
                      >
                        ✓ {subCalc.cardSpendStatusText}
                      </div>
                    )}
                    <div className="pt-1 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between font-black text-[#E60012]">
                      <span>
                        {subCalc.isMixedPeriod ? '1~36개월 월 체감가' : '최종 월 체감가'}
                      </span>
                      <span className="font-mono">
                        {subCalc.phase1SurplusWon > 0
                          ? `월 0원 (+월 ${subCalc.phase1SurplusWon.toLocaleString('ko-KR')}원 입금)`
                          : `월 ${subCalc.phase1FinalWon.toLocaleString('ko-KR')}원 (${formatWonToManwonStr(
                              subCalc.phase1FinalWon
                            )}만)`}
                      </span>
                    </div>
                    {subCalc.isMixedPeriod && (
                      <div className="flex items-center justify-between font-extrabold text-[#0F766E] dark:text-teal-300">
                        <span>37~60개월 월 체감가</span>
                        <span className="font-mono">
                          {subCalc.phase2SurplusWon > 0
                            ? `월 0원 (+월 ${subCalc.phase2SurplusWon.toLocaleString('ko-KR')}원 입금)`
                            : `월 ${subCalc.phase2FinalWon.toLocaleString('ko-KR')}원 (${formatWonToManwonStr(
                                subCalc.phase2FinalWon
                              )}만)`}
                        </span>
                      </div>
                    )}
                    {subCalc.totalPrincipalWon > 0 && (
                      <div className="pt-1 border-t border-dashed border-[#E5E8EB] dark:border-slate-800 space-y-0.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-[#4E5968] dark:text-slate-300">
                          <span>계약금 (약정 원금 합계)</span>
                          <span className="font-mono">
                            {subCalc.totalPrincipalWon.toLocaleString('ko-KR')}원
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-black text-[#1D4ED8] dark:text-blue-300">
                          <span>총 체감가 원금</span>
                          <span className="font-mono">
                            {subCalc.totalNetSurplusWon > 0
                              ? `0원 (+${subCalc.totalNetSurplusWon.toLocaleString('ko-KR')}원 혜택)`
                              : `${subCalc.totalNetPrincipalWon.toLocaleString('ko-KR')}원`}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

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

          <div>
            <label className={labelCls}>서브 카피</label>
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

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className={labelCls}>
                {spec.pkg.saleMode === 'sub' ? '월 기본합산' : '합산 기준가'}
              </label>
              <input
                type="text"
                value={spec.pkg.baseTotal}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    pkg: syncPackageSubAutoFields({ ...p.pkg, baseTotal: e.target.value }),
                  }))
                }
                placeholder={spec.pkg.saleMode === 'sub' ? '23.8' : '815'}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                {spec.pkg.saleMode === 'sub' ? '월 체감가' : '최종 체감가'}
              </label>
              <input
                type="text"
                value={spec.pkg.finalTotal}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, finalTotal: e.target.value } }))
                }
                placeholder={spec.pkg.saleMode === 'sub' ? '14.9' : '689'}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>혜택 강조 문구 (자동계산)</label>
            <input
              type="text"
              value={spec.pkg.saveOverride}
              onChange={(e) =>
                setSpec((p) => ({ ...p, pkg: { ...p.pkg, saveOverride: e.target.value } }))
              }
              placeholder="비우면 차액 자동 표기"
              className={inputCls}
            />
          </div>

          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 p-2.5 space-y-2 bg-[#F8FAFC] dark:bg-slate-900/60">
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
              <span>제휴카드 혜택칸</span>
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
              <span>프리드 결합 혜택칸</span>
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

      {/* 3-C. 전시상품형 순서형 입력칸 */}
      {spec.tpl === 'display' && (
        <div className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between gap-1">
            <span className="text-xs font-black truncate">전시상품형 입력</span>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#1B64DA] shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3 h-3" />
              <span>엑셀 검색</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/60 dark:bg-blue-950/20 p-2.5 space-y-2">
            <label className={labelCls}>진열 모델코드 → AI 실사 누끼</label>
            <div className="flex flex-col min-[920px]:flex-row gap-1.5">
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
                placeholder="모델명 (예: AF90H19D24GRS)"
                className={inputCls}
              />
              <button
                type="button"
                disabled={aiCutoutBusyKey === 'display'}
                onClick={() => void handleFetchSingleOrDisplayAiCutout('display')}
                className="h-9 px-2.5 rounded-xl bg-[#1B64DA] text-white text-xs font-black inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
              >
                {aiCutoutBusyKey === 'display' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>AI 누끼</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] text-[10.5px] font-extrabold cursor-pointer">
                <Upload className="w-3 h-3 text-[#1B64DA]" />
                <span>실물사진 올리기</span>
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
                  className="px-2 py-1 rounded-lg border border-[#FECDD3] text-[#E60012] text-[10.5px] font-extrabold cursor-pointer"
                >
                  실사 비우기
                </button>
              )}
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

          <div className="grid grid-cols-1 min-[900px]:grid-cols-2 gap-1.5">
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
              <label className={labelCls}>컨디션 등급</label>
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
            <label className={labelCls}>브랜드 · 품목명</label>
            <input
              type="text"
              value={spec.display.brandCat}
              onChange={(e) =>
                setSpec((p) => ({ ...p, display: { ...p.display, brandCat: e.target.value } }))
              }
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

          <div>
            <label className={labelCls}>안심 보증 문구 (쉼표 구분)</label>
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

          <div className="grid grid-cols-2 gap-1.5">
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
                placeholder="289"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>진열할인가 (만원)</label>
              <input
                type="text"
                value={spec.display.displayPrice}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, displayPrice: e.target.value },
                  }))
                }
                placeholder="204"
                className={inputCls}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E8EB] dark:border-slate-800 p-2 space-y-1.5 bg-[#F8FAFC] dark:bg-slate-900/60">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-black cursor-pointer">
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
              <span>제휴카드 추가 진열특가 표시</span>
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
                placeholder="최종 진열특가 (예: 189)"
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
      {/* 신규 ISP 3.0 4대 메뉴(도크·손글씨 / BEST 3 비교 / 엣지 컷팅 / 설치·체험) 및 0원 결합 전용 폼 */}
      <StorePopIspMenuForms
        spec={spec}
        setSpec={setSpec}
        onAddSpecToQueue={onAddSpecToQueue}
        notify={notify}
      />
    </aside>
  );
};

export default StorePopLeftSidebar;
