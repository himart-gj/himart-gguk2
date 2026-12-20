import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  Redo2,
  Sparkles,
  Undo2,
  Unlock,
} from 'lucide-react';
import { PopPrimaryCategory, SelectedCuttingLayerTarget } from './storePopIspConfig';
import { autofillPopSpecFromFreeformPrompt } from './storePopUniversalAiBuilder';
import { DisplayCatalogEntry } from './displayTypes';
import {
  CustomExplainCardStyle,
  CustomPopTemplateDef,
  resolvePrimaryCategoryForSpec,
  StorePopMasterKind,
  StorePopSpec,
  StudioCatalogItem,
} from './storePopStudioConfig';
import {
  getWizardStepsForCategory,
  PopWizardStepKey,
} from './storePopWizardConfig';
import {
  StorePopWizardStep1,
  StorePopWizardStep2,
} from './StorePopWizardStep1And2';
import {
  StorePopWizardStep3,
  StorePopWizardStep4,
  StorePopWizardStep5,
} from './StorePopWizardStep3To5';

const UNIVERSAL_AI_PLACEHOLDERS: Record<
  PopPrimaryCategory,
  { placeholder: string; chips: ReadonlyArray<{ label: string; sample: string }> }
> = {
  general_single: {
    placeholder:
      '예: 비스포크 AI 콤보 WD25DB8995BZ 기준가 419만 최대혜택가 374만원 주말 한정 특별배정 멘트로 다 채워줘',
    chips: [
      {
        label: '단품+누끼+멘트',
        sample:
          '삼성 비스포크 AI 콤보 WD25DB8995BZ 기준가 419만 최대혜택가 374만원 주말 특별배정 세일즈 멘트로 완성해줘',
      },
      {
        label: '진열특가 1대',
        sample:
          '진열특가 LG 오브제 4도어 냉장고 M874AAA031 정상가 310만 진열가 199만원 현품 단 1대 보증 멘트',
      },
    ],
  },
  sub_single: {
    placeholder:
      '예: LG 올레드 77형 OLED77C5KNA 60개월 기본 월 74,900원 체감 월 48,900원 무상케어 강조해서 다 채워줘',
    chips: [
      {
        label: '60개월 구독단품',
        sample:
          'LG 올레드 77형 TV OLED77C5KNA 60개월 기본 월 74,900원 체감 월 48,900원 5년 무상보증 멘트',
      },
      {
        label: '36개월 케어구독',
        sample:
          '쿠쿠 음식물처리기 CFD-D301DCNW 36개월 월 15,900원 필터 정기케어 구독 멘트',
      },
    ],
  },
  general_set: {
    placeholder:
      '예: KQ75QD70 + RF85C90 + WD25DB8995BZ 정상합산 960만 세트혜택가 749만원 신혼·입주 패키지로 누끼부터 다 채워줘',
    chips: [
      {
        label: '혼수·입주 3종세트',
        sample:
          '75형 TV KQ75QD70 + 4도어 냉장고 RF85C90 + 세탁건조기 WD25DB8995BZ 정상합산 960만 최대혜택가 749만원 혼수입주 특별전',
      },
      {
        label: '세탁+건조 2종세트',
        sample:
          '드럼세탁기 WF24CB + 건조기 DV20CB 정상합산 310만 세트행사가 239만원 이사 동시구매 특가',
      },
    ],
  },
  sub_set: {
    placeholder:
      '예: KQ75QD70 월 36,900원, RF85C90 월 39,900원, WD25DB8995BZ 월 42,900원 60개월 구독세트, 밥솥 0원 결합으로 누끼·멘트 다 채워줘',
    chips: [
      {
        label: '3품목 구독세트',
        sample:
          '75형 TV KQ75QD70 월 36,900원, 냉장고 RF85C90 월 39,900원, 세탁건조기 WD25DB8995BZ 월 42,900원 60개월 신혼 구독세트',
      },
      {
        label: '구독 + 0원결합',
        sample:
          'OLED77C5KNA 월 48,900원 + WL22GEHU 월 38,900원 60개월 구독세트, 전기밥솥 CRP-DHP0610FD 0원 결합',
      },
    ],
  },
  mixed_set: {
    placeholder:
      '예: 75형 TV KQ75QD70 일반 239만 + 냉장고 RF85C90 일반 235만 + 워시콤보 WD25DB8995BZ 구독 월 42,900원 + 밥솥 0원결합 혼합세트로 다 채워줘',
    chips: [
      {
        label: '일반2 + 구독2 혼합세트',
        sample:
          '75형 TV KQ75QD70 일반구매 239만원 + 냉장고 RF85C90 일반구매 235만원 + 세탁건조기 WD25DB8995BZ 60개월 구독 월 49,900원 + 정수기 RWP71411AAA 구독 월 19,900원 혼수 혼합세트 POP 만들어줘',
      },
      {
        label: '일반 + 구독 + 0원결합',
        sample:
          '오브제 냉장고 M874AAA031 일반구매 219만원 + 식기세척기 DUE6BGE 60개월 구독 월 31,900원 + 전기밥솥 CRP-DHP0610FD 0원 결합 주방 혼합세트 만들어줘',
      },
    ],
  },
  hybrid_combo: {
    placeholder:
      '예: WD25DB8995BZ 일반 혜택가 374만원 vs 60개월 구독 월 42,900원 한눈 비교 / 또는 KQ75QD70 일반 239만원 + 정수기 구독 월 19,900원 결합',
    chips: [
      {
        label: '한 모델 일반vs구독',
        sample:
          '삼성 비스포크 AI 콤보 WD25DB8995BZ 일반구매 최대혜택가 374만원 vs 60개월 가전구독 월 42,900원 한눈에 비교 POP 만들어줘',
      },
      {
        label: '단품(일반)+단품(구독)',
        sample:
          '75형 TV KQ75QD70 일반구매 239만원 + 세탁건조기 WD25DB8995BZ 60개월 구독 월 42,900원 1+1 동시 연출 POP 만들어줘',
      },
    ],
  },
  compare: {
    placeholder:
      '예: WD25DB8995BZ 374만 월 42,900원, FH25EAE 434만 월 51,900원, WL22GEHU 341만 월 38,900원 세탁건조기 비교표 한 번에 채워줘',
    chips: [
      {
        label: 'BEST 3 일괄완성',
        sample:
          'WD25DB8995BZ 374만원 월 42,900원, FH25EAE 434만원 월 51,900원, WL22GEHU 341만원 월 38,900원 세탁건조기 인기 3종 비교',
      },
      {
        label: '1:1 라이벌 VS',
        sample:
          'OLED77C5KNA 404만원 vs KQ75RH85AFXKR 359만원 거실 대형 TV 1:1 맞대결 비교',
      },
    ],
  },
  cutting: {
    placeholder:
      '예: 판매1위 비스포크 AI 콤보, 판매2위 오브제 워시콤보, 판매3위 워시타워, 점장추천 무상케어, 단독특가 오늘만, 에너지 1등급',
    chips: [
      {
        label: '순위+강점 6배지',
        sample:
          '판매 1위 WD25DB8995BZ, 판매 2위 FH25EAE, 판매 3위 WL22GEHU, 점장추천!, 단독특가!, 초고효율 1등급',
      },
      {
        label: '행사 강조 4분할',
        sample:
          '이사혼수 특별전, 당일무료 실측, 60개월 무상케어, 카드캐시백 총동원 4분할',
      },
    ],
  },
  explain: {
    placeholder:
      '예: 글자만으로 A4 가로에 꽉 차게 이사·혼수 동시구매 특별 상담주간 임팩트 공지 만들어줘 / 또는 모델 실사 넣고 핵심 장점 3가지 설명',
    chips: [
      {
        label: '글자전용 빅타이포',
        sample:
          '아이콘이나 박스 틀 없이 글자만으로 멀리서도 한눈에 꽂히게 이사·혼수 다품목 동시구매 특별 상담주간 공지 POP 만들어줘',
      },
      {
        label: '실사+핵심원리 화보',
        sample:
          'WD25DB8995BZ 실사 이미지 넣고 20kg 대용량 부스터 열교환 건조 핵심 장점 3가지를 화보형으로 만들어줘',
      },
    ],
  },
};

export interface StorePopLeftSidebarProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  activeStepKey: PopWizardStepKey;
  setActiveStepKey: React.Dispatch<React.SetStateAction<PopWizardStepKey>>;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  customTemplates: CustomPopTemplateDef[];
  onToggleCustomMask: (tplId: string, nextMask: boolean) => void;
  onOpenAiDesignCreator?: () => void;
  onUpdateCustomExplainCardStyle?: (
    templateId: string,
    cardStyle: CustomExplainCardStyle
  ) => void;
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
  selectedFreeTextId: string | null;
  setSelectedFreeTextId: React.Dispatch<React.SetStateAction<string | null>>;
  selectedCuttingTarget?: SelectedCuttingLayerTarget | null;
  setSelectedCuttingTarget?: React.Dispatch<React.SetStateAction<SelectedCuttingLayerTarget | null>>;
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenDesignWizard: (kind: StorePopMasterKind) => void;
  onOpenFormatModal: () => void;
  queueCount: number;
  isExporting: boolean;
  onAddCurrentToQueue: () => void;
  onAddSpecToQueue?: (customSpec: StorePopSpec, msg?: string) => void;
  onPrintNow: () => void;
  onPrintCurrentOnly?: () => void;
  onDownloadPdf: () => void;
  onDownloadCurrentPdfOnly?: () => void;
  onDownloadPng: () => void;
  onOpenTvFullscreen: () => void;
  onDownloadTvMp4: () => void;
  workingDeletedDesignIds?: string[];
  savedDeletedDesignIds?: string[];
  onDeleteDesignOption?: (designId: string) => void;
  onSaveDesignListAsDefault?: () => void;
  onRevertUnsavedDesignList?: () => void;
  onFactoryRestoreDesigns?: (onlyCurrentCategory?: boolean) => void;
  notify: (msg: string) => void;
}

export const StorePopLeftSidebar: React.FC<StorePopLeftSidebarProps> = ({
  spec,
  setSpec,
  activeStepKey,
  setActiveStepKey,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  customTemplates,
  onToggleCustomMask,
  onOpenAiDesignCreator,
  onUpdateCustomExplainCardStyle,
  showStoreCfg,
  setShowStoreCfg,
  modelQuery,
  setModelQuery,
  searchHits,
  applyCatalogToActiveMode,
  pkgModelInput,
  setPkgModelInput,
  handleAddPkgByModelAi,
  handleFetchSingleOrDisplayAiCutout,
  handleFetchPkgItemAiCutout,
  aiCutoutBusyKey,
  selectedPkgItemId,
  adjustSelectedPkgItem,
  setSelectedPkgItemId,
  selectedFreeTextId,
  setSelectedFreeTextId,
  selectedCuttingTarget,
  setSelectedCuttingTarget,
  setIsExcelModalOpen,
  queueCount,
  isExporting,
  onAddCurrentToQueue,
  onAddSpecToQueue,
  onPrintNow,
  onPrintCurrentOnly,
  onDownloadPdf,
  onDownloadCurrentPdfOnly,
  onDownloadPng,
  onOpenTvFullscreen,
  onDownloadTvMp4,
  workingDeletedDesignIds,
  savedDeletedDesignIds,
  onDeleteDesignOption,
  onSaveDesignListAsDefault,
  onRevertUnsavedDesignList,
  onFactoryRestoreDesigns,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);
  const steps = getWizardStepsForCategory(activeCat);
  const [showUniversalAiBar, setShowUniversalAiBar] = useState<boolean>(true);
  const [universalPrompt, setUniversalPrompt] = useState<string>('');
  const [universalBusy, setUniversalBusy] = useState<boolean>(false);
  const [universalStatus, setUniversalStatus] = useState<string>('');
  const uniMeta = UNIVERSAL_AI_PLACEHOLDERS[activeCat] || UNIVERSAL_AI_PLACEHOLDERS.general_single;

  const handleRunUniversalAutofill = async (overrideText?: string) => {
    const targetText = (overrideText ?? universalPrompt).trim();
    if (!targetText) {
      notify('모델명, 가격, 월 구독료 또는 멘트를 한 줄 입력해 주세요.');
      return;
    }
    if (overrideText) setUniversalPrompt(overrideText);
    setUniversalBusy(true);
    setUniversalStatus('AI 디렉터가 입력 정보를 분석하는 중...');
    try {
      const res = await autofillPopSpecFromFreeformPrompt({
        spec,
        promptText: targetText,
        allowCategorySwitch: true,
        onProgress: (msg) => setUniversalStatus(msg),
      });
      setSpec(res.nextSpec);
      notify(res.summary);
    } catch (err: any) {
      notify(err?.message || 'AI 자동 채움 중 오류가 발생했습니다.');
    } finally {
      setUniversalBusy(false);
      setUniversalStatus('');
    }
  };
  const foundIdx = steps.findIndex((s) => s.key === activeStepKey);
  const curIdx = foundIdx >= 0 ? foundIdx : 0;
  const currentStep = steps[curIdx] || steps[0];

  React.useEffect(() => {
    if (curIdx >= 2) {
      setShowUniversalAiBar(false);
    } else if (curIdx === 0) {
      setShowUniversalAiBar(true);
    }
  }, [curIdx]);

  const inputCls =
    'w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-[#191F28] dark:text-slate-100 focus:outline-none focus:border-[#191F28] min-w-0';
  const labelCls =
    'block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1';

  return (
    <aside className="bg-white dark:bg-[#111827] border-b min-[600px]:border-b-0 min-[600px]:border-r border-[#D1D6DB] dark:border-slate-800 p-3 sm:p-3.5 space-y-3 min-w-0">
      {/* 1. 최상단 통합 컴팩트 컨트롤 스트립: 지점명 설정 + 되돌리기/다시하기 + 스타일 잠금 */}
      <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 overflow-hidden">
        <div className="px-2.5 py-1.5 flex items-center justify-between gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowStoreCfg((v) => !v)}
            className="inline-flex items-center gap-1.5 h-7 px-2 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-black cursor-pointer min-w-0"
            title="지점명 · 연락처 · 하단 안내바 설정 열기"
          >
            <Building2 className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
            <span className="truncate max-w-[92px]">{spec.store.branchName || '지점 설정'}</span>
            {showStoreCfg ? (
              <ChevronUp className="w-3 h-3 text-[#6B7684] shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 text-[#6B7684] shrink-0" />
            )}
          </button>

          <div className="inline-flex items-center gap-1 ml-auto shrink-0">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="실행 취소 (Ctrl+Z)"
              className="h-7 px-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-extrabold inline-flex items-center gap-0.5 disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title="다시 하기 (Ctrl+Y)"
              className="h-7 px-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-extrabold inline-flex items-center gap-0.5 disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const nextLocked = !spec.styleLocked;
                setSpec((p) => ({ ...p, styleLocked: nextLocked }));
                notify(
                  nextLocked
                    ? '🔒 스타일 잠금 켜짐: 다른 상품·유형으로 바꿔도 현재 색감과 글꼴이 유지됩니다.'
                    : '스타일 잠금을 해제했습니다.'
                );
              }}
              className={`h-7 px-2 rounded-xl border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition ${
                spec.styleLocked
                  ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                  : 'bg-white dark:bg-slate-800 border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300'
              }`}
            >
              {spec.styleLocked ? (
                <Lock className="w-3 h-3 text-[#D97706]" />
              ) : (
                <Unlock className="w-3 h-3" />
              )}
              <span>{spec.styleLocked ? '잠금중' : '잠금'}</span>
            </button>
          </div>
        </div>

        {showStoreCfg && (
          <div className="px-3 pb-3 pt-1 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>지점명 (비우면 숨김)</label>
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
                <label className={labelCls}>매장 전화번호 (비우면 숨김)</label>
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
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>주소 · 주차 안내 (비우면 숨김)</label>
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
              <div>
                <label className={labelCls}>전화번호 앞 문구 (비우면 번호만)</label>
                <input
                  type="text"
                  value={spec.store.footerPrefix ?? ''}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, footerPrefix: e.target.value },
                    }))
                  }
                  placeholder="예: 상담 문의"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-0.5 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    store: { ...p.store, showFooter: !p.store.showFooter },
                  }))
                }
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                  spec.store.showFooter
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white text-[#6B7684] border-[#D1D6DB]'
                }`}
              >
                하단 지점 안내바 {spec.store.showFooter ? '표시 중' : '숨김'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSpec((p) => ({
                    ...p,
                    signature: {
                      ...p.signature,
                      editorialSeal: !p.signature.editorialSeal,
                    },
                  }))
                }
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                  spec.signature.editorialSeal
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white text-[#6B7684] border-[#D1D6DB]'
                }`}
              >
                보증 직인 {spec.signature.editorialSeal ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. 만능 AI 원클릭 자동 완성 바 (설명형은 하단 전용 AI 조립기가 있으므로 중복 미노출) */}
      {activeCat !== 'explain' && (
      <div className="rounded-2xl border border-[#C7D2FE] dark:border-indigo-500/50 bg-gradient-to-br from-[#EEF2FF] via-[#FFF1F2] to-[#F8FAFC] dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setShowUniversalAiBar((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between gap-1.5 text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#191F28] dark:text-white min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
            <span className="truncate">AI 한 번에 다 채우기</span>
            <span className="px-1.5 py-0.5 rounded-md bg-[#191F28] text-[#FACC15] text-[9.5px] font-black shrink-0">
              누끼+가격+멘트
            </span>
          </span>
          {showUniversalAiBar ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#4E5968] shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#4E5968] shrink-0" />
          )}
        </button>

        {showUniversalAiBar && (
          <div className="px-3 pb-2.5 pt-0.5 space-y-1.5">
            <textarea
              rows={2}
              value={universalPrompt}
              disabled={universalBusy}
              onChange={(e) => setUniversalPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleRunUniversalAutofill();
                }
              }}
              placeholder={uniMeta.placeholder}
              className="w-full p-2 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11.5px] font-bold leading-snug resize-none focus:border-[#E60012] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex items-center gap-1 flex-wrap">
                {uniMeta.chips.map((ch) => (
                  <button
                    key={ch.label}
                    type="button"
                    disabled={universalBusy}
                    onClick={() => setUniversalPrompt(ch.sample)}
                    className="px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[10px] font-extrabold text-[#334155] dark:text-slate-200 hover:border-[#191F28] cursor-pointer"
                  >
                    예시: {ch.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={universalBusy}
                onClick={() => void handleRunUniversalAutofill()}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#E60012] to-[#1B64DA] hover:opacity-95 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-2xs cursor-pointer disabled:opacity-60 ml-auto"
              >
                {universalBusy ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span className="truncate max-w-[165px]">
                      {universalStatus || '자동 완성 중...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>한 번에 채우기</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* 3. 단계 진행 인디케이터 (클릭 이동 가능) */}
      <div className="rounded-2xl bg-[#191F28] dark:bg-slate-900 text-white p-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-black text-[#FACC15]">{currentStep.fullTitle}</span>
          <span className="font-mono font-bold text-slate-300">
            {curIdx + 1} / {steps.length}
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`,
            gap: '4px',
          }}
        >
          {steps.map((st, idx) => {
            const isCur = idx === curIdx;
            const isPast = idx < curIdx;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setActiveStepKey(st.key)}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-black truncate transition cursor-pointer ${
                  isCur
                    ? 'bg-[#E60012] text-white'
                    : isPast
                    ? 'bg-white/20 text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                {idx + 1}.{st.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 현재 단계 본문 */}
      <div className="min-h-[320px]">
        {currentStep.key === 'type_design_color' && (
          <StorePopWizardStep1
            spec={spec}
            setSpec={setSpec}
            customTemplates={customTemplates}
            onToggleCustomMask={onToggleCustomMask}
            onOpenAiDesignCreator={onOpenAiDesignCreator}
            onUpdateCustomExplainCardStyle={onUpdateCustomExplainCardStyle}
            workingDeletedDesignIds={workingDeletedDesignIds}
            savedDeletedDesignIds={savedDeletedDesignIds}
            onDeleteDesignOption={onDeleteDesignOption}
            onSaveDesignListAsDefault={onSaveDesignListAsDefault}
            onRevertUnsavedDesignList={onRevertUnsavedDesignList}
            onFactoryRestoreDesigns={onFactoryRestoreDesigns}
            notify={notify}
          />
        )}

        {currentStep.key === 'model_spec_price' && (
          <StorePopWizardStep2
            spec={spec}
            setSpec={setSpec}
            modelQuery={modelQuery}
            setModelQuery={setModelQuery}
            searchHits={searchHits}
            applyCatalogToActiveMode={applyCatalogToActiveMode}
            pkgModelInput={pkgModelInput}
            setPkgModelInput={setPkgModelInput}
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
        )}

        {currentStep.key === 'benefit_calc' && (
          <StorePopWizardStep3 spec={spec} setSpec={setSpec} notify={notify} />
        )}

        {currentStep.key === 'copy_font_freetext' && (
          <StorePopWizardStep4
            spec={spec}
            setSpec={setSpec}
            customTemplates={customTemplates}
            selectedFreeTextId={selectedFreeTextId}
            setSelectedFreeTextId={setSelectedFreeTextId}
            selectedCuttingTarget={selectedCuttingTarget}
            setSelectedCuttingTarget={setSelectedCuttingTarget}
            notify={notify}
          />
        )}

        {currentStep.key === 'paper_output' && (
          <StorePopWizardStep5
            spec={spec}
            setSpec={setSpec}
            customTemplates={customTemplates}
            selectedCuttingTarget={selectedCuttingTarget}
            queueCount={queueCount}
            isExporting={isExporting}
            onAddCurrentToQueue={onAddCurrentToQueue}
            onAddCustomSpecToQueue={onAddSpecToQueue}
            onPrintNow={onPrintNow}
            onPrintCurrentOnly={onPrintCurrentOnly}
            onDownloadPdf={onDownloadPdf}
            onDownloadCurrentPdfOnly={onDownloadCurrentPdfOnly}
            onDownloadPng={onDownloadPng}
            onOpenTvFullscreen={onOpenTvFullscreen}
            onDownloadTvMp4={onDownloadTvMp4}
            notify={notify}
          />
        )}
      </div>

      {/* 5. 하단 고정 단계 이동 버튼 ([← 이전 단계] / [다음 단계 →]) */}
      <div className="sticky bottom-0 z-20 pt-2 pb-1 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xs border-t border-[#E5E8EB] dark:border-slate-800 flex items-center gap-2">
        {curIdx > 0 && (
          <button
            type="button"
            onClick={() => setActiveStepKey(steps[curIdx - 1].key)}
            className="h-10 px-3.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>이전</span>
          </button>
        )}

        {curIdx < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => setActiveStepKey(steps[curIdx + 1].key)}
            className="flex-1 h-10 px-4 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-black shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>
              다음 ({steps[curIdx + 1].shortTitle})
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveStepKey(steps[0].key)}
            className="flex-1 h-10 px-4 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>처음 1단계(유형·색상)로 이동</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default StorePopLeftSidebar;
