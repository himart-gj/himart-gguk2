import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  ImagePlus,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import StorePopArtboard from './StorePopArtboard';
import {
  analyzeUploadedPopDesignImage,
  deleteCustomPopTemplate,
} from './storePopCustomTemplateEngine';
import {
  applySmartThemeVariantTransition,
  BuiltinVariantKind,
  CustomPopTemplateDef,
  getActiveVariantForSpec,
  HiddenVariantsMap,
  isBuiltinVariant,
  MONTHLY_THEMES_12,
  STORE_POP_MASTER_THEMES,
  StorePopMasterKind,
  StorePopSpec,
  SubVariantKind,
  THEME_VARIANT_OPTIONS,
  VariantDesignMeta,
} from './storePopStudioConfig';

export interface StorePopDesignWizardModalProps {
  isOpen: boolean;
  themeKind: StorePopMasterKind | null;
  currentSpec: StorePopSpec;
  customTemplates: CustomPopTemplateDef[];
  hiddenVariants: HiddenVariantsMap;
  onHideBuiltinVariant: (kind: StorePopMasterKind, v: BuiltinVariantKind) => void;
  onRestoreBuiltinVariants: (kind: StorePopMasterKind) => void;
  onClose: () => void;
  onChangeThemeKind: (kind: StorePopMasterKind) => void;
  onApplyComplete: (
    tpl: StorePopMasterKind,
    variant: SubVariantKind,
    month: number
  ) => void;
  notify: (msg: string) => void;
}

export const StorePopDesignWizardModal: React.FC<StorePopDesignWizardModalProps> = ({
  isOpen,
  themeKind,
  currentSpec,
  customTemplates,
  hiddenVariants,
  onHideBuiltinVariant,
  onRestoreBuiltinVariants,
  onClose,
  onChangeThemeKind,
  onApplyComplete,
  notify,
}) => {
  const activeKind: StorePopMasterKind = themeKind || currentSpec.tpl || 'everyday';

  const getSavedVariantForKind = (k: StorePopMasterKind): SubVariantKind => {
    if (k === 'everyday') return currentSpec.everydayVariant || 'A';
    if (k === 'limited') return currentSpec.limitedVariant || 'B';
    if (k === 'package') return currentSpec.packageVariant || 'A';
    if (k === 'display') return currentSpec.displayVariant || 'C';
    if (k === 'dock_hand') return currentSpec.dockHandVariant || 'A';
    if (k === 'compare_best3') return currentSpec.compareVariant || 'A';
    if (k === 'edge_cutting') return currentSpec.cuttingVariant || 'A';
    if (k === 'solution_exp') return currentSpec.solutionVariant || 'A';
    return 'A';
  };

  const [step, setStep] = useState<1 | 2>(1);
  const [draftVariant, setDraftVariant] = useState<SubVariantKind>(() =>
    getSavedVariantForKind(activeKind)
  );
  const [selectedMonth, setSelectedMonth] = useState<number>(() => currentSpec.month || 1);
  const [isAnalyzingUpload, setIsAnalyzingUpload] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && themeKind) {
      setStep(1);
      setDraftVariant(getSavedVariantForKind(themeKind));
      setSelectedMonth(currentSpec.month || 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, themeKind]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const themeMeta = useMemo(
    () => STORE_POP_MASTER_THEMES.find((t) => t.id === activeKind) || STORE_POP_MASTER_THEMES[0],
    [activeKind]
  );

  const hiddenForActive = hiddenVariants[activeKind] || [];

  const variantList: VariantDesignMeta[] = useMemo(() => {
    const builtins = (THEME_VARIANT_OPTIONS[activeKind] || THEME_VARIANT_OPTIONS.everyday).filter(
      (opt) => !isBuiltinVariant(opt.v) || !hiddenForActive.includes(opt.v)
    );
    const customs: VariantDesignMeta[] = customTemplates
      .filter((ct) => ct.tpl === activeKind)
      .map((ct) => ({
        v: ct.id,
        badge: ct.badge,
        title: ct.title,
        desc: ct.desc,
        isCustom: true,
      }));
    return [...customs, ...builtins];
  }, [activeKind, hiddenForActive, customTemplates]);

  useEffect(() => {
    if (variantList.length > 0 && !variantList.some((x) => x.v === draftVariant)) {
      setDraftVariant(variantList[0].v);
    }
  }, [variantList, draftVariant]);

  const selectedVariantMeta = useMemo(
    () =>
      variantList.find((v) => v.v === draftVariant) ||
      variantList[0] || {
        v: 'A' as SubVariantKind,
        badge: '기본 시안',
        title: '시안 A',
        desc: '',
      },
    [variantList, draftVariant]
  );

  const selectedMonthMeta = useMemo(
    () => MONTHLY_THEMES_12.find((m) => m.m === selectedMonth) || MONTHLY_THEMES_12[0],
    [selectedMonth]
  );

  const step2PreviewSpec = useMemo(
    () =>
      applySmartThemeVariantTransition(
        currentSpec,
        activeKind,
        draftVariant,
        selectedMonth
      ),
    [currentSpec, activeKind, draftVariant, selectedMonth]
  );

  const handleUploadCustomDesign = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAnalyzingUpload(true);
    try {
      const { template, usedAiVision } = await analyzeUploadedPopDesignImage(file, activeKind);
      setDraftVariant(template.id);
      setStep(2);
      notify(
        usedAiVision
          ? `「${template.title}」 디자인의 제목·제품·가격 입력칸을 AI가 자동 인식해 추가했습니다!`
          : `「${template.title}」 디자인에 입력칸을 자동 배치해 추가했습니다!`
      );
    } catch {
      notify('디자인 이미지를 불러오지 못했습니다. 다른 이미지 파일로 다시 시도해 주세요.');
    } finally {
      setIsAnalyzingUpload(false);
      e.target.value = '';
    }
  };

  const handleDeleteVariant = async (
    e: React.MouseEvent,
    opt: VariantDesignMeta
  ) => {
    e.stopPropagation();
    if (variantList.length <= 1) {
      notify('최소 1개 이상의 디자인 시안은 남겨두어야 합니다.');
      return;
    }
    if (opt.isCustom) {
      await deleteCustomPopTemplate(opt.v);
      notify(`커스텀 디자인 「${opt.title}」을 삭제했습니다.`);
      return;
    }
    if (isBuiltinVariant(opt.v)) {
      onHideBuiltinVariant(activeKind, opt.v);
      notify(`「${opt.title}」을 목록에서 삭제했습니다. 상단 [기본 시안 복원]으로 언제든 되살릴 수 있습니다.`);
    }
  };

  if (!isOpen || !themeKind) return null;

  const currentActiveVar = getActiveVariantForSpec(currentSpec);
  const isSameTheme = currentSpec.tpl === activeKind;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-3xl bg-white dark:bg-[#0F172A] text-[#191F28] dark:text-slate-100 border border-[#E5E8EB] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[93vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 마법사 헤더 + 4대 테마 탭 */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900/90 border-b border-[#E5E8EB] dark:border-slate-800 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[11px] font-black">
                  <Sparkles className="w-3 h-3" />
                  테마 · 디자인 · 시즌 컬러 선택
                </span>
                <span className="text-xs font-extrabold text-[#6B7684] dark:text-slate-400">
                  {step === 1
                    ? '1단계: 레이아웃 시안을 고르거나 내 디자인 사진을 업로드하세요'
                    : '2단계: 월별 컬러를 눌러 미리 본 뒤 하단 [이대로 진행]을 누르세요'}
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-black tracking-tight mt-1">
                {themeMeta.title} ·{' '}
                <span className="text-[#E60012] dark:text-rose-400">
                  {step === 1
                    ? `디자인 시안 선택 (${variantList.length}종)`
                    : '1월~12월 시즌 컬러 미리보기'}
                </span>
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 flex items-center justify-center text-[#4E5968] hover:text-[#191F28] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4대 테마 전환 탭 + 우측 단계/복원 바 */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {STORE_POP_MASTER_THEMES.map((tm) => {
                const isCur = tm.id === activeKind;
                return (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => {
                      onChangeThemeKind(tm.id);
                      setStep(1);
                      setDraftVariant(getSavedVariantForKind(tm.id));
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                      isCur
                        ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                    }`}
                  >
                    {tm.title}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap text-xs font-extrabold">
              {hiddenForActive.length > 0 && step === 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onRestoreBuiltinVariants(activeKind);
                    notify('삭제했던 기본 디자인 시안을 모두 복원했습니다.');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>기본 시안 복원 ({hiddenForActive.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStep(1)}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  step === 1
                    ? 'bg-[#E60012] text-white'
                    : 'bg-[#E5E8EB] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
                }`}
              >
                ① 디자인 시안
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#8B95A1]" />
              <button
                type="button"
                onClick={() => setStep(2)}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  step === 2
                    ? 'bg-[#E60012] text-white'
                    : 'bg-[#E5E8EB] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
                }`}
              >
                ② 시즌 컬러 조합
              </button>
            </div>
          </div>
        </div>

        {/* 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {step === 1 ? (
            <div className="space-y-4">
              {/* 상단 안내 + 내 디자인 사진 업로드(입력칸 자동인식) 바 */}
              <div className="rounded-2xl border-2 border-dashed border-[#93C5FD] dark:border-blue-500/40 bg-[#EFF6FF]/70 dark:bg-blue-950/25 p-3.5 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-[#1E3A8A] dark:text-blue-200 flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-[#1B64DA] shrink-0" />
                    <span>내가 만든 POP 디자인 이미지 추가 (입력칸 자동 인식)</span>
                  </div>
                  <p className="text-[11.5px] font-semibold text-[#475569] dark:text-slate-300 mt-0.5 break-keep">
                    직접 작업한 POP 배경이나 샘플 포스터 사진(.png, .jpg)을 올리면 제목 · 모델명 · 제품무대 · 가격 입력칸을 자동으로 인식해 바로 편집할 수 있게 만들어 드립니다.
                  </p>
                </div>

                <label
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] text-white text-xs font-black shadow-xs shrink-0 cursor-pointer ${
                    isAnalyzingUpload ? 'opacity-70 pointer-events-none' : ''
                  }`}
                >
                  {isAnalyzingUpload ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>입력칸 자동 인식 중...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-4 h-4" />
                      <span>+ 내 디자인 사진 업로드</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isAnalyzingUpload}
                    onChange={(e) => void handleUploadCustomDesign(e)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {variantList.map((opt) => {
                  const previewSpec = applySmartThemeVariantTransition(
                    currentSpec,
                    activeKind,
                    opt.v,
                    selectedMonth
                  );
                  const isCurrentlyUsed =
                    currentSpec.tpl === activeKind && currentActiveVar === opt.v;

                  return (
                    <div
                      key={opt.v}
                      onClick={() => {
                        setDraftVariant(opt.v);
                        setStep(2);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDraftVariant(opt.v);
                          setStep(2);
                        }
                      }}
                      className={`group relative rounded-2xl border-2 p-3.5 text-left flex items-center gap-3.5 transition-all cursor-pointer bg-white dark:bg-slate-900 hover:border-[#E60012] hover:shadow-lg ${
                        isCurrentlyUsed
                          ? 'border-[#191F28] dark:border-blue-500 ring-2 ring-[#191F28]/10'
                          : 'border-[#E5E8EB] dark:border-slate-800'
                      }`}
                    >
                      {/* 우측 상단 시안 삭제 버튼 */}
                      <button
                        type="button"
                        onClick={(e) => void handleDeleteVariant(e, opt)}
                        title="이 디자인 시안 삭제"
                        className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-lg bg-white/95 dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 flex items-center justify-center text-[#8B95A1] hover:text-[#E60012] hover:border-[#FECDD3] transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      {/* 라이브 축소 아트보드 썸네일 (840x1188 * 0.178 = 150x212) */}
                      <div
                        className="shrink-0 rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-slate-700 shadow-md bg-[#F1F5F9] relative"
                        style={{ width: '150px', height: '212px' }}
                      >
                        <div
                          style={{
                            width: '840px',
                            height: '1188px',
                            transform: 'scale(0.1785)',
                            transformOrigin: 'top left',
                            pointerEvents: 'none',
                          }}
                        >
                          <StorePopArtboard
                            spec={previewSpec}
                            customTemplates={customTemplates}
                            forceWide={false}
                            thumbnailMode
                          />
                        </div>
                      </div>

                      {/* 우측 디자인 설명 */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-0.5 pr-6">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-black ${
                                opt.isCustom
                                  ? 'bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300'
                                  : 'bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300'
                              }`}
                            >
                              {opt.badge}
                            </span>
                            {isCurrentlyUsed && (
                              <span className="px-2 py-0.5 rounded-md bg-[#191F28] text-white text-[10.5px] font-extrabold">
                                현재 적용중
                              </span>
                            )}
                          </div>

                          <div className="text-[15px] font-black text-[#191F28] dark:text-white mt-2 group-hover:text-[#E60012] transition-colors break-keep">
                            {opt.title}
                          </div>

                          <p className="text-xs font-semibold text-[#4E5968] dark:text-slate-400 mt-1.5 leading-relaxed break-keep">
                            {opt.desc}
                          </p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-[#F2F4F6] dark:border-slate-800 flex items-center justify-between text-xs font-black text-[#191F28] dark:text-blue-300 group-hover:text-[#E60012]">
                          <span>이 시안으로 컬러 비교하기</span>
                          <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* STEP 2: 1~12월 시즌 컬러 조합을 자유롭게 눌러서 미리 본 뒤 [이대로 진행]으로 확정 */
            <div className="grid grid-cols-1 min-[720px]:grid-cols-[minmax(0,1fr)_250px] gap-4 sm:gap-5 items-start">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F4F6] dark:bg-slate-800 text-xs font-black">
                    <Palette className="w-3.5 h-3.5 text-[#E60012]" />
                    <span>선택 디자인: {selectedVariantMeta.title}</span>
                  </div>
                  <span className="text-[11.5px] font-extrabold text-[#1B64DA] dark:text-blue-300">
                    {isSameTheme
                      ? '✓ 같은 주제 변경 — 입력된 문구·금액·모델이 100% 유지됩니다'
                      : '✓ 다른 주제 변경 — 입력된 모델명과 제품 누끼가 그대로 유지됩니다'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {MONTHLY_THEMES_12.map((m) => {
                    const isPicked = selectedMonth === m.m;
                    return (
                      <button
                        key={m.m}
                        type="button"
                        onClick={() => setSelectedMonth(m.m)}
                        className={`group rounded-2xl border-2 p-2.5 sm:p-3 text-left transition-all cursor-pointer bg-white dark:bg-slate-900 hover:border-[#E60012] ${
                          isPicked
                            ? 'border-[#E60012] bg-[#FFF1F2]/50 dark:bg-rose-500/15 ring-2 ring-[#E60012]/20 shadow-md'
                            : 'border-[#E5E8EB] dark:border-slate-800'
                        }`}
                      >
                        <div
                          className="h-6 rounded-lg overflow-hidden flex border border-black/10 mb-2"
                          style={{ background: m.bg }}
                        >
                          <span style={{ width: '44%', background: m.primary }} />
                          <span style={{ width: '34%', background: m.accent }} />
                          <span style={{ width: '22%', background: m.gold }} />
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs sm:text-[13px] font-black text-[#191F28] dark:text-white truncate">
                            {m.ko}
                          </span>
                          {isPicked && (
                            <span className="w-4 h-4 rounded-full bg-[#E60012] text-white inline-flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-bold text-[#6B7684] dark:text-slate-400 mt-0.5">
                          {m.shortSeason}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 우측 실시간 컬러 조합 미리보기 */}
              <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 p-3.5 flex flex-col items-center">
                <div className="text-[11.5px] font-black text-[#191F28] dark:text-slate-200 mb-2 text-center">
                  {selectedMonthMeta.ko} 미리보기
                </div>
                <div
                  className="rounded-xl overflow-hidden border border-[#CBD5E1] shadow-lg bg-white"
                  style={{ width: '210px', height: '297px' }}
                >
                  <div
                    style={{
                      width: '840px',
                      height: '1188px',
                      transform: 'scale(0.25)',
                      transformOrigin: 'top left',
                      pointerEvents: 'none',
                    }}
                  >
                    <StorePopArtboard
                      spec={step2PreviewSpec}
                      customTemplates={customTemplates}
                      forceWide={false}
                      thumbnailMode
                    />
                  </div>
                </div>
                <p className="text-[11px] font-bold text-[#6B7684] dark:text-slate-400 mt-2.5 text-center leading-snug break-keep">
                  여러 달의 색상 조합을 눌러 비교해 보신 뒤 아래 <b>[이대로 진행]</b>을 누르세요.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* STEP 2 하단 고정 확정 액션 바 ([이대로 진행] 버튼) */}
        {step === 2 && (
          <div className="px-4 sm:px-5 py-3.5 bg-[#F8FAFC] dark:bg-slate-900 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-extrabold hover:border-[#191F28] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>디자인 시안 다시 선택</span>
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-3.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-extrabold text-[#4E5968] dark:text-slate-300 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyComplete(activeKind, draftVariant, selectedMonth);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs sm:text-sm font-black shadow-md cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  이대로 진행 ({themeMeta.shortTitle} · {selectedMonth}월 컬러 적용)
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StorePopDesignWizardModal;
