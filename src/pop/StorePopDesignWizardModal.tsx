import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Palette, Sparkles, X } from 'lucide-react';
import StorePopArtboard from './StorePopArtboard';
import {
  applyThemeVariantMonthPreset,
  getActiveVariantForSpec,
  MONTHLY_THEMES_12,
  STORE_POP_MASTER_THEMES,
  StorePopMasterKind,
  StorePopSpec,
  SubVariantKind,
  THEME_VARIANT_OPTIONS,
} from './storePopStudioConfig';

export interface StorePopDesignWizardModalProps {
  isOpen: boolean;
  themeKind: StorePopMasterKind | null;
  currentSpec: StorePopSpec;
  onClose: () => void;
  onChangeThemeKind: (kind: StorePopMasterKind) => void;
  onApplyComplete: (
    tpl: StorePopMasterKind,
    variant: SubVariantKind,
    month: number
  ) => void;
}

export const StorePopDesignWizardModal: React.FC<StorePopDesignWizardModalProps> = ({
  isOpen,
  themeKind,
  currentSpec,
  onClose,
  onChangeThemeKind,
  onApplyComplete,
}) => {
  const activeKind: StorePopMasterKind = themeKind || currentSpec.tpl || 'everyday';

  const getSavedVariantForKind = (k: StorePopMasterKind): SubVariantKind => {
    if (k === 'everyday') return currentSpec.everydayVariant || 'A';
    if (k === 'limited') return currentSpec.limitedVariant || 'A';
    if (k === 'package') return currentSpec.packageVariant || 'A';
    return currentSpec.displayVariant || 'A';
  };

  const [step, setStep] = useState<1 | 2>(1);
  const [draftVariant, setDraftVariant] = useState<SubVariantKind>(() =>
    getSavedVariantForKind(activeKind)
  );
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen && themeKind) {
      setStep(1);
      setDraftVariant(getSavedVariantForKind(themeKind));
      setHoveredMonth(null);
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

  const variantList = useMemo(
    () => THEME_VARIANT_OPTIONS[activeKind] || THEME_VARIANT_OPTIONS.everyday,
    [activeKind]
  );

  const selectedVariantMeta = useMemo(
    () => variantList.find((v) => v.v === draftVariant) || variantList[0],
    [variantList, draftVariant]
  );

  const previewMonth = hoveredMonth || currentSpec.month || 1;

  const step2PreviewSpec = useMemo(
    () => applyThemeVariantMonthPreset(currentSpec, activeKind, draftVariant, previewMonth),
    [currentSpec, activeKind, draftVariant, previewMonth]
  );

  if (!isOpen || !themeKind) return null;

  const currentActiveVar = getActiveVariantForSpec(currentSpec);

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-3xl bg-white dark:bg-[#0F172A] text-[#191F28] dark:text-slate-100 border border-[#E5E8EB] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 마법사 헤더 + 4대 테마 탭 */}
        <div className="px-5 py-4 bg-[#F8FAFC] dark:bg-slate-900/90 border-b border-[#E5E8EB] dark:border-slate-800 flex flex-col gap-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[11px] font-black">
                  <Sparkles className="w-3 h-3" />
                  매장 디자이너 POP 셋업
                </span>
                <span className="text-xs font-extrabold text-[#6B7684] dark:text-slate-400">
                  {step === 1
                    ? '1단계: 원하는 레이아웃 시안(4종)을 선택하세요'
                    : '2단계: 월별 시즌 컬러를 클릭하면 문구가 자동 세팅되며 바로 닫힙니다'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight mt-1">
                {themeMeta.title} ·{' '}
                <span className="text-[#E60012] dark:text-rose-400">
                  {step === 1 ? '4가지 디자인 시안 선택' : '1월~12월 시즌 컬러 선택'}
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

          {/* 4대 테마 전환 탭 + 우측 단계 배지 */}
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

            <div className="flex items-center gap-1.5 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  step === 1
                    ? 'bg-[#E60012] text-white'
                    : 'bg-[#E5E8EB] dark:bg-slate-800 text-[#4E5968] dark:text-slate-300'
                }`}
              >
                ① 디자인 시안 (4종)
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
                ② 월별 시즌 컬러 (12색)
              </button>
            </div>
          </div>
        </div>

        {/* 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {step === 1 ? (
            <div>
              {activeKind === 'package' && (
                <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-extrabold text-[#1E40AF] dark:text-blue-200 flex items-center justify-between gap-2 flex-wrap">
                  <span>
                    세트판매형 4가지 시안은 <b>일반 판매</b>와 <b>다품목 구독</b> 모두 동일한 디자인으로 사용되며, 세팅 화면에서 일반/구독 모드만 원클릭 전환할 수 있습니다.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {variantList.map((opt) => {
                  const previewSpec = applyThemeVariantMonthPreset(
                    currentSpec,
                    activeKind,
                    opt.v,
                    currentSpec.month || 1
                  );
                  const isCurrentlyUsed =
                    currentSpec.tpl === activeKind && currentActiveVar === opt.v;

                  return (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => {
                        setDraftVariant(opt.v);
                        setStep(2);
                      }}
                      className={`group rounded-2xl border-2 p-3.5 sm:p-4 text-left flex items-center gap-4 transition-all cursor-pointer bg-white dark:bg-slate-900 hover:border-[#E60012] hover:shadow-lg ${
                        isCurrentlyUsed
                          ? 'border-[#191F28] dark:border-blue-500 ring-2 ring-[#191F28]/10'
                          : 'border-[#E5E8EB] dark:border-slate-800'
                      }`}
                    >
                      {/* 라이브 축소 아트보드 썸네일 (840x1188 * 0.19 = 160x226) */}
                      <div
                        className="shrink-0 rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-slate-700 shadow-md bg-[#F1F5F9] relative"
                        style={{ width: '160px', height: '226px' }}
                      >
                        <div
                          style={{
                            width: '840px',
                            height: '1188px',
                            transform: 'scale(0.1904)',
                            transformOrigin: 'top left',
                            pointerEvents: 'none',
                          }}
                        >
                          <StorePopArtboard
                            spec={previewSpec}
                            forceWide={false}
                            thumbnailMode
                          />
                        </div>
                      </div>

                      {/* 우측 디자인 설명 */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-1">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[11px] font-black">
                              {opt.badge}
                            </span>
                            {isCurrentlyUsed && (
                              <span className="px-2 py-0.5 rounded-md bg-[#191F28] text-white text-[10.5px] font-extrabold">
                                현재 사용중
                              </span>
                            )}
                          </div>

                          <div className="text-base font-black text-[#191F28] dark:text-white mt-2 group-hover:text-[#E60012] transition-colors">
                            {opt.title}
                          </div>

                          <p className="text-xs font-semibold text-[#4E5968] dark:text-slate-400 mt-1.5 leading-relaxed break-keep">
                            {opt.desc}
                          </p>
                        </div>

                        <div className="mt-4 pt-2.5 border-t border-[#F2F4F6] dark:border-slate-800 flex items-center justify-between text-xs font-black text-[#191F28] dark:text-blue-300 group-hover:text-[#E60012]">
                          <span>이 시안으로 컬러 고르기</span>
                          <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* STEP 2: 1~12월 리마스터 시즌 컬러 선택 (클릭 시 즉시 적용 후 팝업 종료) */
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_250px] gap-5 items-start">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-extrabold hover:border-[#191F28] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>디자인 시안 다시 선택</span>
                  </button>

                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F4F6] dark:bg-slate-800 text-xs font-black">
                    <Palette className="w-3.5 h-3.5 text-[#E60012]" />
                    <span>선택된 디자인: {selectedVariantMeta.title}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {MONTHLY_THEMES_12.map((m) => {
                    const isSelectedMonth = currentSpec.month === m.m;
                    return (
                      <button
                        key={m.m}
                        type="button"
                        onMouseEnter={() => setHoveredMonth(m.m)}
                        onFocus={() => setHoveredMonth(m.m)}
                        onClick={() => {
                          onApplyComplete(activeKind, draftVariant, m.m);
                          onClose();
                        }}
                        className={`group rounded-2xl border-2 p-3 text-left transition-all cursor-pointer bg-white dark:bg-slate-900 hover:border-[#E60012] hover:shadow-md ${
                          isSelectedMonth
                            ? 'border-[#191F28] dark:border-blue-500'
                            : 'border-[#E5E8EB] dark:border-slate-800'
                        }`}
                      >
                        {/* 60-30-10 리마스터 컬러칩 바 */}
                        <div
                          className="h-7 rounded-lg overflow-hidden flex border border-black/10 mb-2.5"
                          style={{ background: m.bg }}
                        >
                          <span style={{ width: '44%', background: m.primary }} />
                          <span style={{ width: '34%', background: m.accent }} />
                          <span style={{ width: '22%', background: m.gold }} />
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[13px] font-black text-[#191F28] dark:text-white truncate">
                            {m.ko}
                          </span>
                          {isSelectedMonth && (
                            <Check className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
                          )}
                        </div>

                        <div className="text-[11px] font-bold text-[#6B7684] dark:text-slate-400 mt-0.5 flex items-center justify-between">
                          <span>{m.shortSeason}</span>
                          <span className="text-[10.5px] font-extrabold text-[#E60012] opacity-0 group-hover:opacity-100 transition-opacity">
                            즉시 세팅 →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 우측 실시간 컬러+자동문구 조합 미리보기 */}
              <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 p-3.5 flex flex-col items-center">
                <div className="text-[11px] font-black text-[#4E5968] dark:text-slate-300 mb-2 text-center">
                  실시간 조합 미리보기 ({previewMonth}월 컬러 · 자동 문구)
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
                      forceWide={false}
                      thumbnailMode
                    />
                  </div>
                </div>
                <p className="text-[11px] font-bold text-[#6B7684] dark:text-slate-400 mt-2.5 text-center leading-snug break-keep">
                  원하는 달의 컬러를 누르면 이 창이 닫히고 위 타이틀·문구로 자동 세팅됩니다.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StorePopDesignWizardModal;
