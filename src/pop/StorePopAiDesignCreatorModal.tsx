import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Loader2,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { FlagshipModalShell } from '../components/ui/FlagshipModalShell';
import {
  AI_DESIGN_CREATOR_PRESETS,
  AiDesignCreatorPresetChip,
  CuttingAiSubMode,
  detectCuttingCreationIntent,
  generateNewAiPopDesignTemplate,
  NanoBananaResolution,
  resolveCreatorRenderKindForCategory,
} from './storePopAiDesignCreator';
import {
  analyzeUploadedPopDesignImage,
  deleteCustomPopTemplate,
} from './storePopCustomTemplateEngine';
import { composeExplainPopWithAi } from './storePopExplainAiDirector';
import {
  createInitialExplainModularBlocks,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import { PopPrimaryCategory } from './storePopIspConfig';
import {
  applySmartThemeVariantTransition,
  CustomExplainCardStyle,
  CustomPopRenderKind,
  CustomPopTemplateDef,
  resolvePrimaryCategoryForSpec,
  StorePopFormat,
  StorePopSpec,
} from './storePopStudioConfig';
import { getAllowedFormatsForCategory } from './storePopWizardConfig';

export interface StorePopAiDesignCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  customTemplates: CustomPopTemplateDef[];
  workingDeletedDesignIds?: string[];
  onUnhideDesignId?: (designId: string) => void;
  notify: (msg: string) => void;
}

const MODE_TABS: ReadonlyArray<{
  id: CustomPopRenderKind;
  shortLabel: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'main_poster',
    shortLabel: '메인 POP (일반·구독)',
    title: '일반·구독(단품/세트) 메인 POP 새 시안 창조',
    desc: '나노 바나나가 글자 없는 고화질 쇼룸·특가 포스터 틀을 창조하고, 제목·제품무대·최대혜택가(월구독료) 8개 입력칸을 자동 매핑합니다.',
  },
  {
    id: 'cutting_diecut',
    shortLabel: '커팅 POP (투명+칼선)',
    title: '커팅 POP 투명 다이컷 + 자동 ✂ 칼선 시안 창조',
    desc: '뒷배경 없이 글자 윤곽선만 따내는 [순수 벡터 타이포 컷팅($0)]부터 말풍선·왕관·오브제 [입체 그래픽 다이컷]까지 요청대로 정확히 창조합니다.',
  },
  {
    id: 'explain_canvas',
    shortLabel: '설명형 자유 캔버스',
    title: '설명형 POP 완전 자유 캔버스 스타일 창조',
    desc: '틀 제약 ZERO! 글자 전용 빅타이포 포스터부터 실사·AI 비주얼 화보, 잡지 콜라주, 외곽 ✂ 다이컷 보드까지 선택 용지에 맞춰 자유 창조합니다.',
  },
];

export const StorePopAiDesignCreatorModal: React.FC<StorePopAiDesignCreatorModalProps> = ({
  isOpen,
  onClose,
  spec,
  setSpec,
  customTemplates,
  workingDeletedDesignIds = [],
  onUnhideDesignId,
  notify,
}) => {
  const activeCat = resolvePrimaryCategoryForSpec(spec);

  const [renderKind, setRenderKind] = useState<CustomPopRenderKind>(() =>
    resolveCreatorRenderKindForCategory(activeCat)
  );
  const [mainTargetScope, setMainTargetScope] = useState<'single' | 'set'>(() =>
    activeCat === 'general_set' || activeCat === 'sub_set' ? 'set' : 'single'
  );
  const [shareAcrossSaleAndSub, setShareAcrossSaleAndSub] = useState<boolean>(true);
  const [promptText, setPromptText] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [resolution, setResolution] = useState<NanoBananaResolution>('1K');
  const [cuttingSubMode, setCuttingSubMode] = useState<CuttingAiSubMode>('auto');
  const [isDieCutCanvas, setIsDieCutCanvas] = useState<boolean>(false);
  const [explainCardStyle, setExplainCardStyle] =
    useState<CustomExplainCardStyle>('glass_light');
  const [alsoComposeExplainBlocks, setAlsoComposeExplainBlocks] = useState<boolean>(false);
  const [explainTopicPrompt, setExplainTopicPrompt] = useState<string>('');
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreviewUrl, setReferencePreviewUrl] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [busyStatus, setBusyStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refInputRef = useRef<HTMLInputElement | null>(null);
  const directUploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      const nextKind = resolveCreatorRenderKindForCategory(activeCat);
      setRenderKind(nextKind);
      setMainTargetScope(
        activeCat === 'general_set' || activeCat === 'sub_set' ? 'set' : 'single'
      );
      setErrorMsg(null);
    }
  }, [isOpen, activeCat]);

  useEffect(() => {
    if (!referenceFile) {
      setReferencePreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(referenceFile);
    setReferencePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [referenceFile]);

  // 모달 열려 있을 때 Ctrl+V 참고 이미지 붙여넣기 지원
  useEffect(() => {
    if (!isOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') &&
        e.clipboardData?.getData('text/plain')
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) {
            e.preventDefault();
            setReferenceFile(f);
            notify('참고 스타일 이미지를 붙여넣었습니다.');
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen, notify]);

  const modePresets = useMemo(
    () => AI_DESIGN_CREATOR_PRESETS.filter((p) => p.renderKind === renderKind),
    [renderKind]
  );

  const activeModeMeta =
    MODE_TABS.find((t) => t.id === renderKind) || MODE_TABS[0];

  const applyTemplateToSpec = (tplDef: CustomPopTemplateDef, nextSpecBase?: StorePopSpec) => {
    onUnhideDesignId?.(tplDef.id);
    setSpec((prev) => {
      const src = nextSpecBase || prev;
      let targetCat: PopPrimaryCategory = resolvePrimaryCategoryForSpec(src);
      if (tplDef.renderKind === 'cutting_diecut' || tplDef.tpl === 'edge_cutting') {
        targetCat = 'cutting';
      } else if (tplDef.renderKind === 'explain_canvas' || tplDef.tpl === 'solution_exp') {
        targetCat = 'explain';
      } else if (tplDef.tpl === 'hybrid_combo') {
        targetCat = 'hybrid_combo';
      } else if (tplDef.tpl === 'mixed_set') {
        targetCat = 'mixed_set';
      } else if (tplDef.tpl === 'package') {
        targetCat =
          targetCat === 'sub_set' || targetCat === 'sub_single'
            ? 'sub_set'
            : 'general_set';
      } else {
        targetCat =
          targetCat === 'sub_single' || targetCat === 'sub_set'
            ? 'sub_single'
            : 'general_single';
      }

      const transitioned = applySmartThemeVariantTransition(
        {
          ...src,
          primaryCategory: targetCat,
          singleSaleKind: targetCat === 'sub_single' ? 'sub' : src.singleSaleKind,
          pkg: {
            ...src.pkg,
            saleMode:
              targetCat === 'sub_set'
                ? 'sub'
                : targetCat === 'general_set'
                ? 'sale'
                : src.pkg.saleMode,
          },
        },
        tplDef.tpl,
        tplDef.id,
        src.month
      );

      const allowedFmts = getAllowedFormatsForCategory(targetCat, tplDef.tpl);
      const nextFmt: StorePopFormat = allowedFmts.some((f) => f.id === transitioned.fmt)
        ? transitioned.fmt
        : allowedFmts[0]?.id || 'A4';

      const nextCutting =
        tplDef.tpl === 'edge_cutting'
          ? {
              ...transitioned.cutting,
              badges: transitioned.cutting.badges.map((b) => ({
                ...b,
                styleOverride: undefined,
              })),
            }
          : transitioned.cutting;

      return {
        ...transitioned,
        primaryCategory: targetCat,
        fmt: nextFmt,
        cutting: nextCutting,
      };
    });
  };

  const handleApplyPreset = (chip: AiDesignCreatorPresetChip) => {
    setPromptText(chip.prompt);
    if (!customTitle.trim()) {
      setCustomTitle(chip.titleSuggestion);
    }
    if (chip.renderKind === 'cutting_diecut' && chip.cuttingSubMode) {
      setCuttingSubMode(chip.cuttingSubMode);
    }
    if (chip.renderKind === 'explain_canvas') {
      setIsDieCutCanvas(Boolean(chip.isDieCutCanvas));
      if (chip.cardStyle) setExplainCardStyle(chip.cardStyle);
    }
    setErrorMsg(null);
  };

  const handleCreateWithNanoBanana = async () => {
    if (!promptText.trim() && !referenceFile) {
      setErrorMsg('원하시는 시안 디자인 컨셉을 한 줄 입력하거나 위 예시 칩을 눌러주세요.');
      return;
    }
    setIsBusy(true);
    setErrorMsg(null);
    const previewCuttingIntent =
      renderKind === 'cutting_diecut' && !referenceFile
        ? detectCuttingCreationIntent(promptText, cuttingSubMode)
        : 'artwork_emblem';
    setBusyStatus(
      renderKind === 'cutting_diecut'
        ? previewCuttingIntent === 'typo_only'
          ? 'AI 타이포 디렉터가 뒷배경 ZERO 순수 글자 3D 다이컷 레시피와 ✂ 칼선을 설계하는 중...'
          : '나노 바나나가 투명 다이컷 아트워크를 그리고 외곽 ✂ 오림 칼선을 추적하는 중...'
        : renderKind === 'explain_canvas'
        ? '나노 바나나가 자유 캔버스 아트보드를 창조하고 설명 블록 좌표를 설계하는 중...'
        : '나노 바나나가 고화질 메인 POP 시안을 창조하고 8대 입력칸을 매핑하는 중...'
    );

    try {
      const effectiveCategory: PopPrimaryCategory =
        renderKind === 'cutting_diecut'
          ? 'cutting'
          : renderKind === 'explain_canvas'
          ? 'explain'
          : mainTargetScope === 'set'
          ? activeCat === 'sub_set' || activeCat === 'sub_single'
            ? 'sub_set'
            : 'general_set'
          : activeCat === 'sub_single' || activeCat === 'sub_set'
          ? 'sub_single'
          : 'general_single';

      let workingSpec = spec;
      if (
        renderKind === 'explain_canvas' &&
        alsoComposeExplainBlocks &&
        explainTopicPrompt.trim()
      ) {
        setBusyStatus('설명 주제에 맞춰 황금비율 설명 문구 블록을 먼저 조립하는 중...');
        const composed = await composeExplainPopWithAi({
          spec,
          promptText: explainTopicPrompt.trim(),
          autoAdjustOrientation: false,
          autoSyncColor: false,
        });
        workingSpec = composed.nextSpec;
      }

      const explainBlocks = Array.isArray(workingSpec.solution.modularBlocks)
        ? sanitizeExplainModularBlocks(workingSpec.solution.modularBlocks)
        : createInitialExplainModularBlocks();

      const isLandscapeNow =
        workingSpec.fmt === 'A4_LANDSCAPE' ||
        workingSpec.fmt === 'A3_LANDSCAPE' ||
        workingSpec.fmt === 'A3_SPLIT_A4_2UP' ||
        workingSpec.fmt === 'TV_16_9';

      setBusyStatus('나노 바나나 이미지 엔진으로 새 디자인 시안을 렌더링하는 중...');
      const { template, summary } = await generateNewAiPopDesignTemplate({
        renderKind,
        activeCategory: effectiveCategory,
        userPrompt: promptText,
        customTitle,
        resolution,
        orientation: isLandscapeNow ? 'landscape' : 'portrait',
        referenceFile,
        shareAcrossSaleAndSub,
        isDieCutCanvas,
        explainCardStyle,
        explainBlockCount: explainBlocks.length,
        cuttingSubMode,
      });

      applyTemplateToSpec(template, workingSpec);
      notify(summary);
      onClose();
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'AI 시안 창조 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
      );
    } finally {
      setIsBusy(false);
      setBusyStatus('');
    }
  };

  const handleDirectUploadAsTemplate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setIsBusy(true);
    setErrorMsg(null);
    setBusyStatus('업로드한 디자인 이미지 위에 입력칸 8곳을 AI 비전으로 매핑하는 중...');
    try {
      const targetTpl =
        mainTargetScope === 'set' ? 'package' : 'everyday';
      const { template } = await analyzeUploadedPopDesignImage(
        f,
        targetTpl,
        customTitle.trim() || undefined
      );
      applyTemplateToSpec(template);
      notify(`업로드한 「${template.title}」 시안을 내 시안 목록에 등록했습니다!`);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || '이미지 파일을 시안으로 등록하지 못했습니다.');
    } finally {
      setIsBusy(false);
      setBusyStatus('');
      e.target.value = '';
    }
  };

  return (
    <FlagshipModalShell
      isOpen={isOpen}
      onClose={() => {
        if (!isBusy) onClose();
      }}
      title="나노 바나나 AI 새 POP 시안 창조 스튜디오"
      subtitle="한 번 창조한 시안은 1단계 내 시안 목록에 영구 추가되어 모델·문구만 바꿔 무제한($0) 재사용할 수 있습니다."
      icon={<Wand2 className="w-5 h-5 text-[#E60012]" />}
      maxWidthClass="max-w-2xl"
      zIndexClass="z-50 no-print"
    >
      <div className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto">
        {/* 1. 창조할 시안 종류 3대 탭 */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-3 gap-1.5">
            {MODE_TABS.map((tb) => {
              const active = renderKind === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setRenderKind(tb.id);
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-black transition cursor-pointer ${
                    active
                      ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500 shadow-xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#4E5968] dark:text-slate-200 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                  }`}
                >
                  {tb.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5E8EB] dark:border-slate-800">
            <div className="text-xs font-black text-[#191F28] dark:text-white">
              {activeModeMeta.title}
            </div>
            <p className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5 leading-snug">
              {activeModeMeta.desc}
            </p>
          </div>
        </div>

        {/* 2. 모드별 세부 옵션 (단품/세트 · 자유다이컷/카드스타일) */}
        {renderKind === 'main_poster' && (
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E5E8EB] dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11.5px] font-black">적용 대상 메인 POP 구조</span>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#1B64DA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareAcrossSaleAndSub}
                  onChange={(e) => setShareAcrossSaleAndSub(e.target.checked)}
                  className="accent-[#1B64DA]"
                />
                <span>일반 구매 · 구독 구매 시안 목록에 함께 등록</span>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'single', label: '단품 메인 POP 시안 (일반·구독 단품)' },
                  { id: 'set', label: '다품목 세트 메인 POP 시안 (일반·구독 세트)' },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setMainTargetScope(sc.id)}
                  className={`py-2 px-2.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                    mainTargetScope === sc.id
                      ? 'bg-[#E60012] text-white border-[#E60012]'
                      : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {renderKind === 'cutting_diecut' && (
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E5E8EB] dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11.5px] font-black text-[#191F28] dark:text-white">
                커팅 POP 창조 방식 (프롬프트 의도 자동 인식)
              </span>
              <span className="text-[10.5px] font-extrabold text-[#1B64DA] dark:text-blue-300">
                {detectCuttingCreationIntent(promptText, cuttingSubMode) === 'typo_only'
                  ? '현재 작동: 뒷배경 ZERO 순수 글자 벡터 컷팅 ($0)'
                  : '현재 작동: 입체 도형·말풍선·엠블럼 다이컷'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'auto', label: '✨ AI 자동 판별', sub: '글자/도형 의도 감지' },
                  { id: 'typo_only', label: '🔤 순수 글자 컷팅', sub: '뒷배경 ZERO · 초선명' },
                  { id: 'artwork_emblem', label: '🛡 입체 도형·말풍선', sub: '나노바나나 오브제' },
                ] as Array<{ id: CuttingAiSubMode; label: string; sub: string }>
              ).map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => setCuttingSubMode(cm.id)}
                  className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                    cuttingSubMode === cm.id
                      ? 'bg-[#E60012] text-white border-[#E60012]'
                      : 'bg-white dark:bg-slate-900 text-[#4E5968] dark:text-slate-200 border-[#CBD5E1] dark:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-black truncate">{cm.label}</div>
                  <div
                    className={`text-[9.5px] font-bold truncate ${
                      cuttingSubMode === cm.id ? 'text-rose-100' : 'text-[#6B7684]'
                    }`}
                  >
                    {cm.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {renderKind === 'explain_canvas' && (
          <div className="p-3 rounded-xl bg-[#FFFBEB] dark:bg-amber-950/25 border border-[#FDE68A] dark:border-amber-700/50 space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setIsDieCutCanvas(false)}
                className={`py-2 px-2.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                  !isDieCutCanvas
                    ? 'bg-[#191F28] text-white border-[#191F28]'
                    : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                }`}
              >
                풀블리드 자유 캔버스 보드
              </button>
              <button
                type="button"
                onClick={() => setIsDieCutCanvas(true)}
                className={`py-2 px-2.5 rounded-lg text-[11px] font-black border cursor-pointer inline-flex items-center justify-center gap-1 ${
                  isDieCutCanvas
                    ? 'bg-[#E60012] text-white border-[#E60012]'
                    : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>외곽 모양 다이컷 보드 (+자동 칼선)</span>
              </button>
            </div>

            <div>
              <div className="text-[11px] font-black text-[#92400E] dark:text-amber-200 mb-1">
                자유 캔버스 위 설명 블록 카드 스타일
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'pure_transparent', label: '무박스 순수타이포' },
                    { id: 'glass_light', label: '투명 화이트글래스' },
                    { id: 'sticker_white', label: '입체 팝아트스티커' },
                    { id: 'glass_dark', label: '다크 홀로그램' },
                    { id: 'floating_clean', label: '미니멀 플로팅' },
                  ] as Array<{ id: CustomExplainCardStyle; label: string }>
                ).map((cs) => (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => setExplainCardStyle(cs.id)}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-black border break-keep leading-tight cursor-pointer ${
                      explainCardStyle === cs.id
                        ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                        : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1 border-t border-[#FDE68A]/70 space-y-1.5">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#92400E] dark:text-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoComposeExplainBlocks}
                  onChange={(e) => setAlsoComposeExplainBlocks(e.target.checked)}
                  className="accent-[#E60012]"
                />
                <span>새 설명 주제에 맞춰 내부 설명 문구 블록도 AI로 함께 새로 조립하기</span>
              </label>
              {alsoComposeExplainBlocks && (
                <input
                  type="text"
                  value={explainTopicPrompt}
                  onChange={(e) => setExplainTopicPrompt(e.target.value)}
                  placeholder="예: 정수기 직수관 1년마다 무상 교체 케어 3단계 원리 설명"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#F59E0B] bg-white dark:bg-slate-900 text-xs font-bold"
                />
              )}
            </div>
          </div>
        )}

        {/* 3. 원클릭 영감 프리셋 칩 4종 */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-black text-[#4E5968] dark:text-slate-300">
            1초 컨셉 예시 칩 (클릭 후 내 마음대로 수정해서 창조할 수 있습니다)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {modePresets.map((chip) => (
              <button
                key={chip.id}
                type="button"
                disabled={isBusy}
                onClick={() => handleApplyPreset(chip)}
                className="p-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 hover:border-[#191F28] text-left transition cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="text-[11px] font-extrabold text-[#191F28] dark:text-slate-100 truncate">
                  {chip.label}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[9.5px] font-black shrink-0">
                  {chip.badge}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. 시안 이름 & 나노 바나나 디자인 창조 프롬프트 */}
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                내 시안 이름 (선택)
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="비워두면 AI가 자동 작명"
                className="w-full h-9 px-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                화질 · 월 $40 크레딧 효율 선택
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: '1K', label: '1K 표준 ($0.034 · 월 ~1,119개)' },
                    { id: '2K', label: '2K 인쇄급 ($0.050 · 월 ~761개)' },
                  ] as Array<{ id: NanoBananaResolution; label: string }>
                ).map((rs) => (
                  <button
                    key={rs.id}
                    type="button"
                    onClick={() => setResolution(rs.id)}
                    className={`h-9 px-2.5 rounded-xl text-[11px] font-black border cursor-pointer ${
                      resolution === rs.id
                        ? 'bg-[#191F28] text-[#FACC15] border-[#191F28]'
                        : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#4E5968] border-[#D1D6DB]'
                    }`}
                  >
                    {rs.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
              원하는 디자인 · 조형 · 색감 · 질감 설명
            </label>
            <textarea
              rows={3}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder={
                renderKind === 'cutting_diecut'
                  ? '예: 뒷배경 없이 글자 위주의 굵고 역동적인 3D 타이포그래피 컷팅 스타일 / 또는 입체 구름 말풍선 모양 다이컷'
                  : renderKind === 'explain_canvas'
                  ? '예: 잡지 스크랩북처럼 찢어진 종이 질감과 형광 마스킹 테이프, 폴라로이드 장식이 어우러진 자유분방한 콜라주 보드'
                  : '예: 백화점 명품관 차콜 대리석 아치 쇼룸에 샴페인 골드 핀조명이 비추는 고급 구독 메인 POP 배경'
              }
              className="w-full p-2.5 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-bold leading-relaxed resize-none focus:border-[#E60012] focus:outline-none"
            />
          </div>
        </div>

        {/* 5. 참고 디자인 이미지 첨부(선택) 또는 기존 포스터 파일 무료($0) 직접 등록 */}
        <div className="p-2.5 rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC]/80 dark:bg-slate-900/50 flex items-center justify-between gap-2 flex-wrap">
          <input
            ref={refInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setReferenceFile(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={directUploadInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleDirectUploadAsTemplate(e)}
            className="hidden"
          />

          {referenceFile ? (
            <div className="flex items-center gap-2 min-w-0">
              {referencePreviewUrl && (
                <img
                  src={referencePreviewUrl}
                  alt="참고 이미지"
                  className="w-10 h-10 rounded-lg object-cover border border-[#CBD5E1]"
                />
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-black text-[#1B64DA] truncate">
                  참고 스타일 사진 첨부됨 ({referenceFile.name})
                </div>
                <div className="text-[10px] font-semibold text-[#6B7684]">
                  이 사진의 분위기·구도를 참고해 나노 바나나가 새 시안을 창조합니다
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReferenceFile(null)}
                className="p-1 rounded-md text-[#E60012] hover:bg-rose-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="text-[11px] font-bold text-[#6B7684] dark:text-slate-400">
              참고할 샘플 사진이 있다면 첨부하거나 <b>Ctrl+V</b>로 붙여넣어 스타일을 전수할 수 있습니다.
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => refInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-black cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#1B64DA]" />
              <span>참고 사진 첨부</span>
            </button>
            {renderKind === 'main_poster' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => directUploadInputRef.current?.click()}
                title="이미 완성된 배경 이미지 파일을 크레딧 차감 없이 그대로 시안으로 등록합니다"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#93C5FD] text-[#1B64DA] dark:text-blue-300 text-[11px] font-black cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>내 이미지 바로 등록($0)</span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-950/50 border border-[#FECDD3] text-xs font-extrabold text-[#E60012] dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* 6. 창조 실행 메인 CTA 버튼 */}
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void handleCreateWithNanoBanana()}
          className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#E60012] via-[#C8102E] to-[#1B64DA] hover:opacity-95 text-white text-sm font-black shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isBusy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{busyStatus || '나노 바나나 AI가 새 시안을 창조하는 중...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#FACC15]" />
              <span>나노 바나나로 새 시안 창조 & 내 시안 목록에 추가하기</span>
            </>
          )}
        </button>

        {/* 7. 내가 창조한 AI · 커스텀 시안 보관함 (즉시 재사용 · 숨김 복원 · 영구 삭제) */}
        {customTemplates.length > 0 && (
          <div className="pt-3 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#191F28] dark:text-white">
                내가 창조·등록한 시안 보관함 ({customTemplates.length}개 · 재사용 시 크레딧 $0)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {customTemplates
                .slice()
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
                .map((ct) => {
                  const isHiddenInStep1 = workingDeletedDesignIds.includes(ct.id);
                  const kindLabel =
                    ct.renderKind === 'cutting_diecut' || ct.tpl === 'edge_cutting'
                      ? ct.cuttingMeta?.cuttingMode === 'typo_only'
                        ? '커팅 순수타이포 · 배경ZERO'
                        : '커팅 투명다이컷'
                      : ct.renderKind === 'explain_canvas' || ct.tpl === 'solution_exp'
                      ? '설명형 자유캔버스'
                      : ct.tpl === 'package'
                      ? '세트 메인 POP'
                      : '단품 메인 POP';
                  return (
                    <div
                      key={ct.id}
                      className="p-2 rounded-xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/70 flex items-center gap-2.5"
                    >
                      <img
                        src={ct.bgImageDataUrl}
                        alt={ct.title}
                        className="w-12 h-14 rounded-lg object-contain bg-white border border-[#CBD5E1] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-black text-[#E60012] truncate">
                          {kindLabel}
                          {isHiddenInStep1 ? ' · (목록 숨김됨)' : ''}
                        </div>
                        <div className="text-xs font-black truncate">{ct.title}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              applyTemplateToSpec(ct);
                              notify(`「${ct.title}」 시안을 즉시 불러와 적용했습니다 ($0 재사용).`);
                              onClose();
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#191F28] text-white text-[10px] font-black cursor-pointer"
                          >
                            <Check className="w-3 h-3 text-[#FACC15]" />
                            <span>{isHiddenInStep1 ? '복원·적용' : '즉시 적용'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              await deleteCustomPopTemplate(ct.id);
                              notify(`「${ct.title}」 시안을 보관함에서 영구 삭제했습니다.`);
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#FECDD3] text-[#E60012] text-[10px] font-black cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>영구 삭제</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </FlagshipModalShell>
  );
};

export default StorePopAiDesignCreatorModal;
