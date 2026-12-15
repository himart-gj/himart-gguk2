import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { fetchModelCutoutWithAi } from './storePopAiCutout';
import { generateExplainInlineVisualWithNanoBanana } from './storePopAiDesignCreator';
import {
  appendNewExplainBlockToSpec,
  composeExplainPopWithAi,
  detectExplainCreativeScope,
  ExplainReferenceImageMeta,
  processExplainReferenceImageFile,
  syncSolutionWithModularBlocks,
} from './storePopExplainAiDirector';
import {
  createInitialExplainModularBlocks,
  EXPLAIN_BLOCK_CATALOG,
  EXPLAIN_DIRECTOR_STARTER_CHIPS,
  EXPLAIN_VECTOR_ICON_OPTIONS,
  ExplainArrowDir,
  ExplainBlockKind,
  ExplainBlockStyleOverride,
  ExplainBubbleTailDir,
  ExplainCreativeScope,
  ExplainFreeformTiltLevel,
  ExplainMasterFrameCode,
  ExplainModularBlock,
  ExplainReferenceMode,
  ExplainTypoAccentStyle,
  ExplainTypoPosterLayout,
  ExplainVectorIconId,
  ExplainVisualMediaLayout,
  isFreeformExplainFrame,
  nextExplainUid,
  sanitizeExplainModularBlocks,
} from './storePopExplainComposer';
import {
  pickAiShuffledPalette,
  POP_FONT_CATALOG,
  PopFontFamilyId,
} from './storePopPaletteAndTypo';
import {
  CustomExplainCardStyle,
  CustomPopTemplateDef,
  cutoutUploadedFile,
  StorePopFormat,
  StorePopSpec,
} from './storePopStudioConfig';
import { doesCustomTemplateMatchCategory } from './storePopWizardConfig';

const EXPLAIN_MASTER_FRAMES: ReadonlyArray<{
  code: ExplainMasterFrameCode;
  group: 'standard' | 'freeform';
  badge: string;
  title: string;
  desc: string;
}> = [
  {
    code: 'I',
    group: 'standard',
    badge: '골격 I · 글자전용 오픈',
    title: '무박스 빅타이포 포스터 보드',
    desc: '박스 칸막이 없이 초대형 글자와 하이라이트만으로 용지를 채우는 순수 타이포 보드',
  },
  {
    code: 'J',
    group: 'standard',
    badge: '골격 J · 실사·이미지 화보',
    title: '비주얼 히어로 매거진 보드',
    desc: '제품 실사 투명 누끼나 AI 비주얼 아트워크를 화보처럼 크게 띄우는 이미지 중심 보드',
  },
  {
    code: 'A',
    group: 'standard',
    badge: '골격 A · 매거진',
    title: '에디토리얼 갤러리 골격',
    desc: '여유로운 화이트 갤러리 여백과 원형 수치 배지 (기술 원리·신기능 소개 최적)',
  },
  {
    code: 'B',
    group: 'standard',
    badge: '골격 B · 배너형',
    title: '인포그래픽 풀배너 골격',
    desc: '상단 풀컬러 임팩트 헤더와 핵심 금액·수치 부각 (보상판매·혜택 안내 최적)',
  },
  {
    code: 'C',
    group: 'standard',
    badge: '골격 C · 테크도면',
    title: '건축 그리드 & 도해 골격',
    desc: '정교한 더블 키라인과 건축 그리드 구획 (전·후 비교 도해·시공 해결 최적)',
  },
  {
    code: 'D',
    group: 'standard',
    badge: '골격 D · 고대비',
    title: '고시인성 사인이지 골격',
    desc: '5m 밖에서도 꽂히는 굵은 프레임과 액션 배지 (LIVE 체험·층별 동선 최적)',
  },
  {
    code: 'E',
    group: 'freeform',
    badge: '자유컷팅 E · 팝아트 폭발',
    title: '팝아트 액션 버스트 & 콜라주',
    desc: '네모 틀 탈피! 폭발 스타버스트·번개 윙 다이컷과 기울어진 스티커 콜라주',
  },
  {
    code: 'F',
    group: 'freeform',
    badge: '자유컷팅 F · 구름 말풍선',
    title: '자이언트 구름 말풍선 콜아웃',
    desc: '가전이 직접 말을 거는 스칼럽 구름 말풍선 실루엣과 입체 꼬리 포인터',
  },
  {
    code: 'G',
    group: 'freeform',
    badge: '자유컷팅 G · 로얄 방패',
    title: '로얄 크라운 실드 & 월계수',
    desc: '상단 황금 왕관과 좌우 월계수 날개가 감싸는 기품 있는 방패 크레스트',
  },
  {
    code: 'H',
    group: 'freeform',
    badge: '자유컷팅 H · 전구 마키',
    title: '브로드웨이 전구 마키 & 티켓',
    desc: '반짝이는 극장 아치 전구 마키 간판과 좌우 티켓 노치·스타 스파클 컷팅',
  },
];

const ICON_GROUPS = Array.from(
  new Set(EXPLAIN_VECTOR_ICON_OPTIONS.map((o) => o.group))
);

const IconSelectDropdown: React.FC<{
  value: ExplainVectorIconId;
  onChange: (next: ExplainVectorIconId) => void;
  label?: string;
}> = ({ value, onChange, label }) => (
  <div className="min-w-0">
    {label && (
      <label className="block text-[10px] font-extrabold text-[#6B7684] dark:text-slate-400 mb-0.5">
        {label}
      </label>
    )}
    <select
      value={value || 'none'}
      onChange={(e) => onChange(e.target.value as ExplainVectorIconId)}
      className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold"
    >
      {ICON_GROUPS.map((grp) => (
        <optgroup key={grp} label={grp}>
          {EXPLAIN_VECTOR_ICON_OPTIONS.filter((o) => o.group === grp).map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   1단계 전용: AI 프롬프트 + 본사 POP·매장 사진 참고 비전 역설계 + 4대 황금비율 골격 선택
   ═══════════════════════════════════════════════════════════════════════════ */
export const StorePopExplainStep1Director: React.FC<{
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  customTemplates?: CustomPopTemplateDef[];
  workingDeletedDesignIds?: string[];
  savedDeletedDesignIds?: string[];
  onDeleteDesignOption?: (designId: string) => void;
  onSaveDesignListAsDefault?: () => void;
  onRevertUnsavedDesignList?: () => void;
  onFactoryRestoreDesigns?: (onlyCurrentCategory?: boolean) => void;
  onOpenAiDesignCreator?: () => void;
  onUpdateCustomExplainCardStyle?: (
    templateId: string,
    cardStyle: CustomExplainCardStyle
  ) => void;
  notify: (msg: string) => void;
}> = ({
  spec,
  setSpec,
  customTemplates = [],
  workingDeletedDesignIds = [],
  savedDeletedDesignIds = [],
  onDeleteDesignOption,
  onSaveDesignListAsDefault,
  onRevertUnsavedDesignList,
  onFactoryRestoreDesigns,
  onOpenAiDesignCreator,
  onUpdateCustomExplainCardStyle,
  notify,
}) => {
  const [promptInput, setPromptInput] = useState<string>(
    spec.solution.aiPrompt || ''
  );
  const [creativeScope, setCreativeScope] = useState<ExplainCreativeScope>('auto');
  const [generateAiVisualAsset, setGenerateAiVisualAsset] = useState<boolean>(false);
  const [refMeta, setRefMeta] = useState<ExplainReferenceImageMeta | null>(null);
  const [isComposing, setIsComposing] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPromptInput(spec.solution.aiPrompt || '');
  }, [spec.solution.aiPrompt]);

  const rawSolutionVar = spec.solutionVariant || 'A';
  const isCustomExplainActive = rawSolutionVar.startsWith('custom_');
  const curFrame: ExplainMasterFrameCode =
    rawSolutionVar === 'B' ||
    rawSolutionVar === 'C' ||
    rawSolutionVar === 'D' ||
    rawSolutionVar === 'E' ||
    rawSolutionVar === 'F' ||
    rawSolutionVar === 'G' ||
    rawSolutionVar === 'H' ||
    rawSolutionVar === 'I' ||
    rawSolutionVar === 'J'
      ? rawSolutionVar
      : 'A';
  const isCurFreeform = !isCustomExplainActive && isFreeformExplainFrame(curFrame);
  const explainCustomAll = customTemplates.filter((ct) =>
    doesCustomTemplateMatchCategory(ct, 'explain')
  );
  const explainCustomVisible = explainCustomAll.filter(
    (ct) =>
      !workingDeletedDesignIds.includes(ct.id) &&
      !workingDeletedDesignIds.includes(`custom::${ct.id}`)
  );
  const hiddenExplainCustomCount = explainCustomAll.length - explainCustomVisible.length;
  const activeCustomExplainTpl = isCustomExplainActive
    ? explainCustomAll.find((ct) => ct.id === rawSolutionVar) || null
    : null;
  const hasUnsavedExplainDeletes =
    workingDeletedDesignIds.length !== savedDeletedDesignIds.length ||
    workingDeletedDesignIds.some((id) => !savedDeletedDesignIds.includes(id));

  const curRefMode: ExplainReferenceMode =
    spec.solution.referenceMode || 'reconstruct';

  const activeBlocks = Array.isArray(spec.solution.modularBlocks)
    ? sanitizeExplainModularBlocks(spec.solution.modularBlocks)
    : createInitialExplainModularBlocks();

  const handleAttachReferenceFile = async (file: File | Blob) => {
    try {
      const processed = await processExplainReferenceImageFile(file, 1280);
      setRefMeta(processed);
      notify(
        processed.aspectRatio >= 1.15
          ? '참고 이미지(가로 와이드형)를 불러왔습니다. [AI 황금비율 조립]을 눌러 분석하세요!'
          : '참고 이미지를 불러왔습니다. [AI 황금비율 조립]을 눌러 구도와 내용을 재조립하세요!'
      );
    } catch {
      notify('참고 이미지를 불러오지 못했습니다.');
    }
  };

  // Step 1 화면에서 Ctrl+V로 캡처한 본사 POP나 매장 사진을 바로 붙여넣어 분석 가능
  useEffect(() => {
    const onWindowPaste = (e: ClipboardEvent) => {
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
            e.stopPropagation();
            void handleAttachReferenceFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onWindowPaste, true);
    return () => window.removeEventListener('paste', onWindowPaste, true);
  }, []);

  const handleRunAiCompose = async () => {
    if (!promptInput.trim() && !refMeta) {
      notify('원하시는 설명 방향을 입력하거나 본사·매장 참고 사진을 올려주세요.');
      return;
    }
    setIsComposing(true);
    try {
      const res = await composeExplainPopWithAi({
        spec,
        promptText: promptInput,
        referenceImageDataUrl: refMeta?.dataUrl,
        referenceMeta: refMeta || undefined,
        referenceMode: curRefMode,
        creativeScope,
        generateAiVisualAsset,
        autoAdjustOrientation: true,
        autoSyncColor: true,
      });
      setSpec(res.nextSpec);
      notify(res.summary);
    } finally {
      setIsComposing(false);
    }
  };

  const handleApplyStarterChip = (
    chip: (typeof EXPLAIN_DIRECTOR_STARTER_CHIPS)[number]
  ) => {
    setPromptInput(chip.promptSample);
    setSpec((prev) => {
      const nextBlocks = chip.buildBlocks();
      const nextColor = prev.styleLocked
        ? prev.colorConfig
        : pickAiShuffledPalette(prev.colorConfig, chip.recommendedMood);
      return {
        ...prev,
        primaryCategory: 'explain',
        hubMenu: 'solution_exp',
        tpl: 'solution_exp',
        solutionVariant: chip.recommendedFrame,
        colorConfig: nextColor,
        solution: syncSolutionWithModularBlocks(prev.solution, nextBlocks, {
          aiPrompt: chip.promptSample,
          lastComposedSummary: `${chip.label} (${nextBlocks.length}블록 황금비율 조립)`,
        }),
      };
    });
    notify(`"${chip.label}" 황금비율 블록 조합을 세팅했습니다. 프롬프트를 고쳐 AI로 새로 조립할 수도 있습니다!`);
  };

  return (
    <section className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 space-y-3">
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#191F28] dark:text-white">
          <Sparkles className="w-3.5 h-3.5 text-[#E60012]" />
          <span>② AI 황금비율 조립 & 자유 시안 창조</span>
        </span>
      </div>

      {/* 1-A. 무제약 전 범위 스타일 & 용지 즉시 선택 바 */}
      <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/75 border border-[#E5E8EB] dark:border-slate-700 space-y-2">
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <span className="text-[11px] font-black text-[#191F28] dark:text-white">
            창조 범위 (틀 제약 ZERO · 모든 스타일 제작 가능)
          </span>
          <span className="text-[10px] font-extrabold text-[#1B64DA] dark:text-blue-300">
            {detectExplainCreativeScope(promptInput, creativeScope) === 'pure_typo'
              ? '작동 모드: 글자 전용 빅타이포 포스터'
              : detectExplainCreativeScope(promptInput, creativeScope) === 'visual_image'
              ? '작동 모드: 실사 누끼 · 이미지 화보'
              : detectExplainCreativeScope(promptInput, creativeScope) === 'freeform_diecut'
              ? '작동 모드: 자유 다이컷 ✂ 조형'
              : '작동 모드: 황금비율 인포그래픽'}
          </span>
        </div>
        <div className="grid grid-cols-3 min-[430px]:grid-cols-5 gap-1">
          {(
            [
              { id: 'auto', label: '✨ 자율최적' },
              { id: 'pure_typo', label: '🔤 글자전용' },
              { id: 'visual_image', label: '🖼 이미지형' },
              { id: 'infographic', label: '📐 비교·도해' },
              { id: 'freeform_diecut', label: '✂ 자유컷팅' },
            ] as Array<{ id: ExplainCreativeScope; label: string }>
          ).map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setCreativeScope(sc.id)}
              className={`py-1.5 px-1 rounded-lg text-[10px] font-black border truncate cursor-pointer ${
                creativeScope === sc.id
                  ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                  : 'bg-white dark:bg-slate-900 text-[#4E5968] dark:text-slate-300 border-[#CBD5E1] dark:border-slate-700'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#E5E8EB] dark:border-slate-700 flex-wrap">
          <span className="text-[10px] font-extrabold text-[#6B7684] dark:text-slate-400">
            화면 방향 (세부 규격은 3단계):
          </span>
          <div className="inline-flex items-center gap-1">
            {(() => {
              const isLandscapeNow =
                spec.fmt === 'A4_LANDSCAPE' ||
                spec.fmt === 'A3_LANDSCAPE' ||
                spec.fmt === 'A3_SPLIT_A4_2UP' ||
                spec.fmt === 'A5_2UP';
              return (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        fmt: prev.fmt === 'A3_LANDSCAPE' ? 'A3' : 'A4',
                      }))
                    }
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer ${
                      !isLandscapeNow
                        ? 'bg-[#E60012] text-white border-[#E60012]'
                        : 'bg-white dark:bg-slate-900 text-[#4E5968] dark:text-slate-300 border-[#CBD5E1] dark:border-slate-700'
                    }`}
                  >
                    세로형 (A4·A3)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        fmt: prev.fmt === 'A3' ? 'A3_LANDSCAPE' : 'A4_LANDSCAPE',
                      }))
                    }
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer ${
                      isLandscapeNow
                        ? 'bg-[#E60012] text-white border-[#E60012]'
                        : 'bg-white dark:bg-slate-900 text-[#4E5968] dark:text-slate-300 border-[#CBD5E1] dark:border-slate-700'
                    }`}
                  >
                    가로 와이드형
                  </button>
                </>
              );
            })()}
          </div>
        </div>

        {detectExplainCreativeScope(promptInput, creativeScope) === 'visual_image' && (
          <label className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-[#1B64DA] dark:text-blue-300 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={generateAiVisualAsset}
              onChange={(e) => setGenerateAiVisualAsset(e.target.checked)}
              className="accent-[#E60012]"
            />
            <span>모델 실사 누끼가 없을 때 나노 바나나로 비주얼 일러스트 이미지 자동 생성</span>
          </label>
        )}
      </div>

      {/* 1-B. 자연어 지시어 입력창 */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300">
          원하는 내용 · 스타일 자유 입력 (글자만 쓰는 공지부터 실사·도해·다이컷까지 모두 가능)
        </label>
        <textarea
          rows={3}
          value={promptInput}
          onChange={(e) => {
            const val = e.target.value;
            setPromptInput(val);
            setSpec((prev) => ({
              ...prev,
              solution: { ...prev.solution, aiPrompt: val },
            }));
          }}
          placeholder="예: 글자만으로 A4 가로에 꽉 차게 '이사·혼수 다품목 동시구매 특별혜택 주간' 임팩트 공지 만들어줘 / WD25DB8995BZ 실사 이미지 넣고 건조 핵심 장점 3가지 화보형으로 만들어줘"
          className="w-full p-2.5 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-bold leading-relaxed resize-none focus:border-[#1B64DA] focus:outline-none"
        />
      </div>

      {/* 2. 본사 POP / 매장 사진 참고 이미지 업로드 & 비전 분석 존 */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f && f.type.startsWith('image/')) {
            void handleAttachReferenceFile(f);
          }
        }}
        className={`rounded-xl border-2 border-dashed p-2.5 transition ${
          isDragOver
            ? 'border-[#1B64DA] bg-[#EFF6FF] dark:bg-blue-950/40'
            : refMeta
            ? 'border-[#93C5FD] bg-[#F8FAFC] dark:bg-slate-800/80'
            : 'border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC]/70 dark:bg-slate-900/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleAttachReferenceFile(f);
            e.target.value = '';
          }}
          className="hidden"
        />

        {!refMeta ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-black text-[#191F28] dark:text-white flex items-center gap-1">
                <ImagePlus className="w-3.5 h-3.5 text-[#1B64DA] shrink-0" />
                <span className="truncate">본사 POP · 매장 사진 참고 업로드 (선택)</span>
              </div>
              <div className="text-[10px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5">
                사진을 올리거나 화면에 <b>Ctrl+V</b> 붙여넣으면 AI가 구도·설명을 분석해 재조립합니다
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-600 text-[11px] font-black text-[#191F28] dark:text-white shrink-0 cursor-pointer hover:border-[#191F28]"
            >
              사진 선택
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <img
                src={refMeta.dataUrl}
                alt="참고 POP 미리보기"
                className="w-14 h-14 rounded-lg object-cover border border-[#CBD5E1] shrink-0 bg-white"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-black text-[#1B64DA] dark:text-blue-300">
                    참고 이미지 준비 완료
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#191F28] text-white text-[9.5px] font-black">
                    {refMeta.aspectRatio >= 1.15 ? '가로 와이드 구도' : '세로 포스터 구도'}
                  </span>
                  {refMeta.dominantAccentHex && (
                    <span className="inline-flex items-center gap-1 text-[9.5px] font-extrabold text-[#4E5968]">
                      <span
                        style={{ background: refMeta.dominantAccentHex }}
                        className="w-2.5 h-2.5 rounded-full border border-black/20"
                      />
                      색상감지
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5">
                  아래 분석 방식을 고른 뒤 <b>[AI 황금비율 블록 자동 조립하기]</b>를 누르세요
                </div>
              </div>
              <button
                type="button"
                title="참고 사진 제거"
                onClick={() => setRefMeta(null)}
                className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-[#CBD5E1] flex items-center justify-center text-[#E60012] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  {
                    id: 'reconstruct',
                    label: '구도 + 설명내용 그대로 재조립',
                  },
                  {
                    id: 'layout_transfer',
                    label: '사진 구도만 빌려 위 주제로 제작',
                  },
                ] as const
              ).map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      solution: { ...prev.solution, referenceMode: rm.id },
                    }))
                  }
                  className={`py-1.5 px-2 rounded-lg text-[10px] font-black border cursor-pointer ${
                    curRefMode === rm.id
                      ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                      : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                  }`}
                >
                  {rm.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. AI 황금비율 조립 실행 메인 버튼 */}
      <button
        type="button"
        disabled={isComposing}
        onClick={() => void handleRunAiCompose()}
        className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-[#E60012] via-[#C8102E] to-[#1B64DA] text-white text-xs font-black shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {isComposing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {refMeta
                ? '참고 이미지 구도·설명을 황금비율 블록으로 분석 조립 중...'
                : 'AI 수석 디자이너가 황금비율 블록을 맞춤 조립 중...'}
            </span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 text-[#FACC15]" />
            <span>
              {refMeta
                ? '참고 사진 + 지시어로 AI 황금비율 블록 재조립하기'
                : 'AI 황금비율 블록 자동 조립하기'}
            </span>
          </>
        )}
      </button>

      {/* 현재 발동·조립된 블록 레시피 상태 표시줄 */}
      <div className="px-2.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-700 space-y-1">
        <div className="flex items-center justify-between gap-1.5 text-[10.5px] font-black text-[#191F28] dark:text-white">
          <span className="inline-flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-[#1B64DA]" />
            <span>현재 발동된 내부 블록 ({activeBlocks.length}개 · 다음 단계에서 개별 수정)</span>
          </span>
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {activeBlocks.map((b, i) => {
            const meta = EXPLAIN_BLOCK_CATALOG.find((c) => c.kind === b.kind);
            return (
              <span
                key={b.id}
                className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 text-[10px] font-extrabold text-[#334155] dark:text-slate-200"
              >
                {i + 1}. {meta?.shortLabel || b.kind}
              </span>
            );
          })}
        </div>
      </div>

      {/* 4. 현장 다빈도 6대 주제 1초 예시 발동 칩 */}
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-extrabold text-[#6B7684] dark:text-slate-400">
          빠른 예시 발동 (클릭 즉시 해당 제작틀 조합 확인 후 자유 변형 가능)
        </div>
        <div className="grid grid-cols-2 gap-1">
          {EXPLAIN_DIRECTOR_STARTER_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => handleApplyStarterChip(chip)}
              className="py-1.5 px-2 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 hover:border-[#191F28] text-left transition cursor-pointer flex items-center justify-between gap-1"
            >
              <span className="text-[10.5px] font-extrabold text-[#191F28] dark:text-slate-100 truncate">
                {chip.label}
              </span>
              <span className="text-[9px] font-black text-[#E60012] shrink-0">
                {chip.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 5. 정형 포스터 골격(4종) & 네모 틀 탈피 자유형 다이컷·팝아트 조형(4종) 선택 */}
      <div className="pt-1 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-[#191F28] dark:text-white">
              ① 무박스 글자전용 · 비주얼 화보 & 정형 골격 (6종)
            </span>
            <span className="text-[9.5px] font-bold text-[#6B7684]">블록 내용 100% 유지</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {EXPLAIN_MASTER_FRAMES.filter((f) => f.group === 'standard').map((fr) => {
              const selected = !isCustomExplainActive && curFrame === fr.code;
              return (
                <button
                  key={fr.code}
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      tpl: 'solution_exp',
                      solutionVariant: fr.code,
                    }))
                  }
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    selected
                      ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                      : 'bg-[#F8FAFC] dark:bg-slate-800/80 text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                  }`}
                >
                  <div
                    className={`text-[9.5px] font-black mb-0.5 ${
                      selected ? 'text-[#FACC15]' : 'text-[#E60012]'
                    }`}
                  >
                    {fr.badge}
                  </div>
                  <div className="text-[11.5px] font-black leading-tight truncate">
                    {fr.title}
                  </div>
                  <div
                    className={`text-[10px] font-medium leading-tight mt-0.5 line-clamp-2 ${
                      selected ? 'text-slate-200' : 'text-[#6B7684] dark:text-slate-400'
                    }`}
                  >
                    {fr.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-black text-[#E60012] dark:text-rose-400">
              ② 네모 틀 탈피! 자유형 다이컷 · 팝아트 조형 (4종)
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-[9.5px] font-black">
              ✂ 외곽 모양 컷팅 지원
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {EXPLAIN_MASTER_FRAMES.filter((f) => f.group === 'freeform').map((fr) => {
              const selected = !isCustomExplainActive && curFrame === fr.code;
              return (
                <button
                  key={fr.code}
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      tpl: 'solution_exp',
                      solutionVariant: fr.code,
                    }))
                  }
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    selected
                      ? 'bg-gradient-to-br from-[#E60012] to-[#191F28] text-white border-[#E60012] shadow-xs'
                      : 'bg-[#FFFDF5] dark:bg-slate-800/90 text-[#191F28] dark:text-slate-100 border-[#FDE68A] dark:border-amber-500/40 hover:border-[#E60012]'
                  }`}
                >
                  <div
                    className={`text-[9.5px] font-black mb-0.5 ${
                      selected ? 'text-[#FACC15]' : 'text-[#D97706]'
                    }`}
                  >
                    {fr.badge}
                  </div>
                  <div className="text-[11.5px] font-black leading-tight truncate">
                    {fr.title}
                  </div>
                  <div
                    className={`text-[10px] font-medium leading-tight mt-0.5 line-clamp-2 ${
                      selected ? 'text-amber-50' : 'text-[#6B7684] dark:text-slate-400'
                    }`}
                  >
                    {fr.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 자유형 다이컷 조형(E~H) 선택 시 전용 역동감·칼선·꼬리·배율 즉시 조절 바 */}
        {isCurFreeform && (
          <div className="p-2.5 rounded-xl bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FCD34D] dark:border-amber-700/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-[#92400E] dark:text-amber-200">
                ✂ 자유 조형 컷팅 · 콜라주 연출 설정
              </span>
              <button
                type="button"
                onClick={() =>
                  setSpec((prev) => ({
                    ...prev,
                    solution: {
                      ...prev.solution,
                      showDieCutLine: prev.solution.showDieCutLine === false,
                    },
                  }))
                }
                className={`px-2 py-0.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                  spec.solution.showDieCutLine !== false
                    ? 'bg-[#191F28] text-[#FACC15] border-[#191F28]'
                    : 'bg-white text-[#6B7684] border-[#CBD5E1]'
                }`}
              >
                ✂ 외곽 오림점선 {spec.solution.showDieCutLine !== false ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'subtle', label: '기품 정돈형' },
                  { id: 'dynamic', label: '자유분방 콜라주' },
                  { id: 'extreme', label: '파격 팝아트' },
                ] as Array<{ id: ExplainFreeformTiltLevel; label: string }>
              ).map((tl) => {
                const act = (spec.solution.freeformTiltLevel || 'dynamic') === tl.id;
                return (
                  <button
                    key={tl.id}
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        solution: { ...prev.solution, freeformTiltLevel: tl.id },
                      }))
                    }
                    className={`py-1.5 px-1.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                      act
                        ? 'bg-[#E60012] text-white border-[#E60012]'
                        : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                    }`}
                  >
                    {tl.label}
                  </button>
                );
              })}
            </div>

            {curFrame === 'F' && (
              <div className="space-y-1">
                <span className="block text-[10px] font-extrabold text-[#92400E] dark:text-amber-200">
                  💬 말풍선 포인터 꼬리 방향 (제품 위치에 맞춰 선택)
                </span>
                <div className="grid grid-cols-2 min-[420px]:grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'bottom_left', label: '↙ 좌하단' },
                      { id: 'bottom_center', label: '↓ 중앙' },
                      { id: 'bottom_right', label: '↘ 우하단' },
                      { id: 'none', label: '구름(꼬리X)' },
                    ] as Array<{ id: ExplainBubbleTailDir; label: string }>
                  ).map((td) => {
                    const act = (spec.solution.bubbleTailDir || 'bottom_left') === td.id;
                    return (
                      <button
                        key={td.id}
                        type="button"
                        onClick={() =>
                          setSpec((prev) => ({
                            ...prev,
                            solution: { ...prev.solution, bubbleTailDir: td.id },
                          }))
                        }
                        className={`py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          act
                            ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                            : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                        }`}
                      >
                        {td.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-[10px] font-extrabold text-[#92400E] dark:text-amber-200">
                <span>조형 전체 출력 크기 배율 ({spec.solution.freeformScalePct ?? 100}%)</span>
                {(spec.solution.freeformScalePct ?? 100) !== 100 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        solution: { ...prev.solution, freeformScalePct: 100 },
                      }))
                    }
                    className="underline cursor-pointer"
                  >
                    100% 복원
                  </button>
                )}
              </div>
              <input
                type="range"
                min={68}
                max={118}
                step={2}
                value={spec.solution.freeformScalePct ?? 100}
                onChange={(e) =>
                  setSpec((prev) => ({
                    ...prev,
                    solution: {
                      ...prev.solution,
                      freeformScalePct: Number(e.target.value),
                    },
                  }))
                }
                className="w-full accent-[#E60012] cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* ③ 나노 바나나 AI 완전 자유 캔버스 · 다이컷 시안 목록 + [+ AI로 새 시안 창조] */}
        <div className="space-y-1.5 pt-1.5 border-t border-dashed border-[#CBD5E1] dark:border-slate-700">
          <div className="flex items-center justify-between gap-1 flex-wrap">
            <span className="text-[11px] font-black text-[#6D28D9] dark:text-purple-300">
              ③ 내가 창조한 AI 자유 캔버스 시안 ({explainCustomVisible.length}종)
            </span>
            <div className="flex items-center gap-1">
              {hasUnsavedExplainDeletes && (
                <>
                  <button
                    type="button"
                    onClick={() => onSaveDesignListAsDefault?.()}
                    className="px-2 py-0.5 rounded bg-[#1B64DA] text-white text-[10px] font-black cursor-pointer"
                  >
                    기본으로 저장
                  </button>
                  <button
                    type="button"
                    onClick={() => onRevertUnsavedDesignList?.()}
                    className="px-2 py-0.5 rounded bg-[#F2F4F6] dark:bg-slate-800 border border-[#CBD5E1] text-[10px] font-black cursor-pointer"
                  >
                    복원
                  </button>
                </>
              )}
              {hiddenExplainCustomCount > 0 && onFactoryRestoreDesigns && (
                <button
                  type="button"
                  onClick={() => onFactoryRestoreDesigns(true)}
                  className="px-2 py-0.5 rounded bg-[#FFF1F2] border border-[#FECDD3] text-[#E60012] text-[10px] font-black cursor-pointer"
                >
                  숨김 복원 (+{hiddenExplainCustomCount})
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {explainCustomVisible.map((ct) => {
              const selected = rawSolutionVar === ct.id;
              const isDie = Boolean(ct.explainMeta?.isDieCutCanvas);
              return (
                <div key={ct.id} className="relative group">
                  <button
                    type="button"
                    onClick={() =>
                      setSpec((prev) => ({
                        ...prev,
                        tpl: 'solution_exp',
                        solutionVariant: ct.id,
                      }))
                    }
                    className={`w-full h-full p-2 pr-6 rounded-xl border text-left transition cursor-pointer ${
                      selected
                        ? 'bg-gradient-to-br from-[#6D28D9] to-[#191F28] text-white border-[#6D28D9] shadow-xs'
                        : 'bg-[#FAF5FF] dark:bg-purple-950/30 text-[#191F28] dark:text-slate-100 border-[#D8B4FE] dark:border-purple-700/60 hover:border-[#6D28D9]'
                    }`}
                  >
                    <div
                      className={`text-[9.5px] font-black mb-0.5 truncate ${
                        selected ? 'text-[#FACC15]' : 'text-[#6D28D9] dark:text-purple-300'
                      }`}
                    >
                      {isDie ? '★ AI 자유다이컷 ✂' : '★ AI 자유캔버스'}
                    </div>
                    <div className="text-[11.5px] font-black leading-tight truncate">
                      {ct.title}
                    </div>
                    <div
                      className={`text-[10px] font-medium leading-tight mt-0.5 line-clamp-2 ${
                        selected ? 'text-purple-100' : 'text-[#6B7684] dark:text-slate-400'
                      }`}
                    >
                      {isDie
                        ? '투명 조형 보드 + 자동 ✂ 오림점선 + 자유 이동 블록'
                        : '나노 바나나 전면 아트워크 + 자유 이동·편집 블록'}
                    </div>
                  </button>
                  {onDeleteDesignOption && (
                    <button
                      type="button"
                      title="이 시안을 목록에서 숨김/삭제 (보관함에서 언제든 복원·영구삭제 가능)"
                      aria-label={`${ct.title} 시안 삭제`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDesignOption(ct.id);
                      }}
                      className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-black transition cursor-pointer ${
                        selected
                          ? 'text-white/75 hover:text-white hover:bg-white/20'
                          : 'text-slate-400 hover:text-[#E60012] hover:bg-rose-50'
                      }`}
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}

            {onOpenAiDesignCreator && (
              <button
                type="button"
                onClick={onOpenAiDesignCreator}
                className="p-2.5 rounded-xl border-2 border-dashed border-[#A855F7] dark:border-purple-500 bg-gradient-to-br from-[#FAF5FF] to-[#FFF1F2] dark:from-purple-950/40 dark:to-rose-950/30 hover:border-[#E60012] text-left transition cursor-pointer flex flex-col justify-center"
              >
                <div className="inline-flex items-center gap-1 text-[10px] font-black text-[#E60012]">
                  <Plus className="w-3.5 h-3.5" />
                  <span>나노 바나나 AI 스튜디오</span>
                </div>
                <div className="text-xs font-black text-[#191F28] dark:text-white mt-0.5">
                  + AI로 새 시안 창조
                </div>
                <div className="text-[10px] font-semibold text-[#6B7684] dark:text-slate-300 leading-tight mt-0.5">
                  기존 틀 없는 완전 자유 캔버스·다이컷 창조 및 보관함 관리
                </div>
              </button>
            )}
          </div>
        </div>

        {/* AI 자유 캔버스 시안 선택 시: 블록 카드 표면 스타일 4종 + 외곽 칼선 즉시 제어 */}
        {activeCustomExplainTpl && (
          <div className="p-2.5 rounded-xl bg-[#FAF5FF] dark:bg-purple-950/35 border border-[#D8B4FE] dark:border-purple-700/60 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-black text-[#581C87] dark:text-purple-200">
                ✨ AI 자유 캔버스 블록 질감 · 배치 설정
              </span>
              {activeCustomExplainTpl.explainMeta?.isDieCutCanvas && (
                <button
                  type="button"
                  onClick={() =>
                    setSpec((prev) => ({
                      ...prev,
                      solution: {
                        ...prev.solution,
                        showDieCutLine: prev.solution.showDieCutLine === false,
                      },
                    }))
                  }
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                    spec.solution.showDieCutLine !== false
                      ? 'bg-[#191F28] text-[#FACC15] border-[#191F28]'
                      : 'bg-white text-[#6B7684] border-[#CBD5E1]'
                  }`}
                >
                  ✂ 외곽 오림점선 {spec.solution.showDieCutLine !== false ? 'ON' : 'OFF'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'pure_transparent', label: '무박스 순수타이포' },
                  { id: 'glass_light', label: '투명 화이트글래스' },
                  { id: 'sticker_white', label: '입체 팝아트스티커' },
                  { id: 'glass_dark', label: '다크 홀로그램' },
                  { id: 'floating_clean', label: '미니멀 플로팅' },
                ] as Array<{ id: CustomExplainCardStyle; label: string }>
              ).map((cs) => {
                const curCs = activeCustomExplainTpl.explainMeta?.defaultCardStyle || 'glass_light';
                const act = curCs === cs.id;
                return (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() =>
                      onUpdateCustomExplainCardStyle?.(activeCustomExplainTpl.id, cs.id)
                    }
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-black border cursor-pointer ${
                      act
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white dark:bg-slate-900 text-[#4E5968] border-[#CBD5E1]'
                    }`}
                  >
                    {cs.label}
                  </button>
                );
              })}
            </div>

            <div className="text-[10px] font-bold text-[#6B21A8] dark:text-purple-200 leading-snug">
              우측 미리보기에서 각 블록 상단 <b>[✥ 블록 이동]</b>이나 우측 하단 <b>[↘]</b> 핸들을 끌어 위치·크기를 자유롭게 배치할 수 있습니다.
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   2단계 전용: AI가 조립한 블록별 1:1 맞춤 수정 + 개별 글꼴·크기·색상 + 순서이동·삭제·추가
   ═══════════════════════════════════════════════════════════════════════════ */
export const StorePopExplainStep2BlockEditor: React.FC<{
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  notify: (msg: string) => void;
}> = ({ spec, setSpec, notify }) => {
  const [openStyleBlockMap, setOpenStyleBlockMap] = useState<Record<string, boolean>>({});
  const [showAddBlockDrawer, setShowAddBlockDrawer] = useState<boolean>(false);
  const [spotCutoutBusyId, setSpotCutoutBusyId] = useState<string | null>(null);

  const blocks = Array.isArray(spec.solution.modularBlocks)
    ? sanitizeExplainModularBlocks(spec.solution.modularBlocks)
    : createInitialExplainModularBlocks();

  const commitBlocks = (nextBlocks: ExplainModularBlock[]) => {
    setSpec((prev) => ({
      ...prev,
      solution: syncSolutionWithModularBlocks(prev.solution, nextBlocks),
    }));
  };

  const updateBlockById = (
    blockId: string,
    updater: (blk: ExplainModularBlock) => ExplainModularBlock
  ) => {
    commitBlocks(blocks.map((b) => (b.id === blockId ? updater(b) : b)));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [picked] = next.splice(idx, 1);
    next.splice(target, 0, picked);
    commitBlocks(next);
  };

  const removeBlock = (blockId: string) => {
    commitBlocks(blocks.filter((b) => b.id !== blockId));
    notify('선택한 블록을 제거했습니다.');
  };

  const patchBlockStyle = (
    blockId: string,
    patch: Partial<ExplainBlockStyleOverride> | null
  ) => {
    updateBlockById(blockId, (blk) => ({
      ...blk,
      styleOverride: patch ? { ...(blk.styleOverride || {}), ...patch } : undefined,
    }));
  };

  const inputCls =
    'w-full h-8 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold min-w-0';

  const renderFieldWithClear = (
    label: string,
    val: string,
    onChange: (v: string) => void,
    placeholder: string,
    multiline = false
  ) => (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between gap-1">
        <label className="text-[10.5px] font-extrabold text-[#4E5968] dark:text-slate-300">
          {label}
        </label>
        {Boolean(val) && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[9.5px] font-black text-[#E60012] hover:underline cursor-pointer"
          >
            비우기
          </button>
        )}
      </div>
      {multiline ? (
        <textarea
          rows={2}
          value={val}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-2 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold resize-none"
        />
      ) : (
        <input
          type="text"
          value={val}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputCls}
        />
      )}
    </div>
  );

  const renderBlockStyleDrawer = (blk: ExplainModularBlock) => {
    if (!openStyleBlockMap[blk.id]) return null;
    const ov = blk.styleOverride || {};
    const titlePct = ov.titleSizePct ?? 100;
    const bodyPct = ov.bodySizePct ?? 100;

    return (
      <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/90 border border-[#93C5FD] dark:border-blue-700 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-black text-[#1B64DA] dark:text-blue-300">
            이 블록 전용 글꼴 · 크기 · 굵기 · 색상 개별 설정
          </span>
          {blk.styleOverride && (
            <button
              type="button"
              onClick={() => patchBlockStyle(blk.id, null)}
              className="text-[10px] font-black text-[#E60012] underline cursor-pointer"
            >
              스타일 초기화
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="block text-[10px] font-extrabold text-[#6B7684] mb-0.5">
              블록 전용 글꼴
            </label>
            <select
              value={ov.fontId || ''}
              onChange={(e) =>
                patchBlockStyle(blk.id, {
                  fontId: (e.target.value || undefined) as PopFontFamilyId | undefined,
                })
              }
              className="w-full h-8 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-900 text-[11px] font-bold"
            >
              <option value="">전체 기본 글꼴 따름</option>
              {POP_FONT_CATALOG.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-extrabold text-[#6B7684] mb-0.5">
              글자 굵기
            </label>
            <div className="grid grid-cols-4 gap-1">
              {[500, 700, 800, 900].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => patchBlockStyle(blk.id, { weight: w })}
                  className={`h-8 rounded-lg text-[10px] font-black border cursor-pointer ${
                    (ov.weight || 900) === w
                      ? 'bg-[#191F28] text-white border-[#191F28]'
                      : 'bg-white dark:bg-slate-900 border-[#D1D6DB]'
                  }`}
                >
                  {w === 500 ? '보통' : w === 700 ? '굵게' : w === 800 ? '특태' : '최대'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="flex justify-between text-[10px] font-extrabold">
              <span>제목 글자 크기</span>
              <span className="text-[#1B64DA]">{titlePct}%</span>
            </div>
            <input
              type="range"
              min={55}
              max={210}
              step={5}
              value={titlePct}
              onChange={(e) =>
                patchBlockStyle(blk.id, { titleSizePct: Number(e.target.value) })
              }
              className="w-full accent-[#E60012] cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] font-extrabold">
              <span>설명 본문 크기</span>
              <span className="text-[#1B64DA]">{bodyPct}%</span>
            </div>
            <input
              type="range"
              min={55}
              max={190}
              step={5}
              value={bodyPct}
              onChange={(e) =>
                patchBlockStyle(blk.id, { bodySizePct: Number(e.target.value) })
              }
              className="w-full accent-[#1B64DA] cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
          <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#D1D6DB] text-[10px] font-extrabold cursor-pointer">
            <input
              type="color"
              value={ov.accentHex || spec.colorConfig.priceColor || '#E60012'}
              onChange={(e) => patchBlockStyle(blk.id, { accentHex: e.target.value })}
              className="w-4 h-4 rounded border-0 p-0 cursor-pointer shrink-0"
            />
            <span className="truncate">포인트색</span>
          </label>
          <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#D1D6DB] text-[10px] font-extrabold cursor-pointer">
            <input
              type="color"
              value={ov.textHex || spec.colorConfig.titleColor || '#0F172A'}
              onChange={(e) => patchBlockStyle(blk.id, { textHex: e.target.value })}
              className="w-4 h-4 rounded border-0 p-0 cursor-pointer shrink-0"
            />
            <span className="truncate">글자색</span>
          </label>
          <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#D1D6DB] text-[10px] font-extrabold cursor-pointer">
            <input
              type="color"
              value={ov.cardBgHex || spec.colorConfig.cardColor || '#FFFFFF'}
              onChange={(e) => patchBlockStyle(blk.id, { cardBgHex: e.target.value })}
              className="w-4 h-4 rounded border-0 p-0 cursor-pointer shrink-0"
            />
            <span className="truncate">카드바탕</span>
          </label>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="px-2.5 py-2 rounded-xl bg-[#EFF6FF]/80 dark:bg-blue-950/40 border border-[#93C5FD] text-[11px] font-bold text-[#1E3A8A] dark:text-blue-200 leading-snug">
        AI가 조립한 <b>{blocks.length}개 황금비율 블록</b>이 위→아래 순서대로 세팅되었습니다. 각 칸을 자유롭게 고치거나 비울 수 있고, 블록 순서를 바꾸거나 새 블록을 추가할 수도 있습니다.
      </div>

      {blocks.map((blk, bIdx) => {
        const meta = EXPLAIN_BLOCK_CATALOG.find((c) => c.kind === blk.kind);
        const styleOpen = Boolean(openStyleBlockMap[blk.id]);
        const hasCustomStyle = Boolean(blk.styleOverride);

        return (
          <section
            key={blk.id}
            className="rounded-2xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900/70 p-2.5 space-y-2 shadow-2xs"
          >
            {/* 블록 카드 상단 컨트롤 헤더 */}
            <div className="flex items-center justify-between gap-1.5 pb-1.5 border-b border-[#E5E8EB] dark:border-slate-800">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded-md bg-[#191F28] text-[#FACC15] text-[10px] font-black shrink-0">
                  블록 {bIdx + 1}
                </span>
                <span className="text-xs font-black text-[#191F28] dark:text-white truncate">
                  {meta?.shortLabel || blk.kind}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={bIdx === 0}
                  title="블록 위로 이동"
                  onClick={() => moveBlock(bIdx, -1)}
                  className="w-6 h-6 rounded-md border border-[#D1D6DB] bg-[#F8FAFC] dark:bg-slate-800 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={bIdx === blocks.length - 1}
                  title="블록 아래로 이동"
                  onClick={() => moveBlock(bIdx, 1)}
                  className="w-6 h-6 rounded-md border border-[#D1D6DB] bg-[#F8FAFC] dark:bg-slate-800 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOpenStyleBlockMap((p) => ({ ...p, [blk.id]: !p[blk.id] }))
                  }
                  className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-[10px] font-black border cursor-pointer ${
                    hasCustomStyle || styleOpen
                      ? 'bg-[#EFF6FF] border-[#1B64DA] text-[#1B64DA]'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#D1D6DB] text-[#4E5968]'
                  }`}
                >
                  <Type className="w-3 h-3" />
                  <span>글꼴·색</span>
                  {styleOpen ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  title="이 블록 삭제"
                  onClick={() => removeBlock(blk.id)}
                  className="w-6 h-6 rounded-md border border-[#FECDD3] bg-[#FFF1F2] text-[#E60012] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {renderBlockStyleDrawer(blk)}

            {/* 블록 종류별 1:1 맞춤 입력 폼 */}
            {blk.kind === 'hero_header' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-2">
                    {renderFieldWithClear(
                      '상단 서브 태그 (비우면 숨김)',
                      blk.eyebrow,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          eyebrow: v,
                        })),
                      '예: BESPOKE AI 콤보 · 핵심 기술'
                    )}
                  </div>
                  <div>
                    {renderFieldWithClear(
                      '원형 배지 (선택)',
                      blk.keyMetricBadge,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          keyMetricBadge: v,
                        })),
                      '예: 20kg'
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {renderFieldWithClear(
                    '메인 대제목 앞문구',
                    blk.mainTitle,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        mainTitle: v,
                      })),
                    '예: 대용량 건조를 완성하는'
                  )}
                  {renderFieldWithClear(
                    '강조 캡슐 키워드 (비우면 숨김)',
                    blk.highlightPill,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        highlightPill: v,
                      })),
                    '예: 부스터 열교환기'
                  )}
                </div>
                {renderFieldWithClear(
                  '하단 한 줄 요약 리드 (비우면 숨김)',
                  blk.subDesc,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      subDesc: v,
                    })),
                  '예: 세탁물 이동 없이 한 통에서 빠르게 건조합니다'
                )}
                <IconSelectDropdown
                  label="타이틀 보조 아이콘 (원형 배지가 비어있을 때 우측 표시)"
                  value={blk.iconId}
                  onChange={(ic) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      iconId: ic,
                    }))
                  }
                />
              </div>
            )}

            {blk.kind === 'big_metric' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {renderFieldWithClear(
                    '앞 라벨',
                    blk.prefixLabel,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        prefixLabel: v,
                      })),
                    '예: 최대'
                  )}
                  {renderFieldWithClear(
                    '초대형 핵심 수치',
                    blk.bigValue,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        bigValue: v,
                      })),
                    '예: 52'
                  )}
                  {renderFieldWithClear(
                    '단위',
                    blk.unitText,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        unitText: v,
                      })),
                    '예: 만원 / 분 / 개'
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {renderFieldWithClear(
                    '우측 강조 배지',
                    blk.rightBadge,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        rightBadge: v,
                      })),
                    '예: 빠른 현금 보상'
                  )}
                  <IconSelectDropdown
                    label="수치 옆 아이콘"
                    value={blk.iconId}
                    onChange={(ic) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        iconId: ic,
                      }))
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {renderFieldWithClear(
                    '우측 보조 항목명 (비우면 1칸 확장)',
                    blk.subMetricLabel,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        subMetricLabel: v,
                      })),
                    '예: 지급 소요기간'
                  )}
                  {renderFieldWithClear(
                    '우측 보조 항목값',
                    blk.subMetricValue,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        subMetricValue: v,
                      })),
                    '예: 7일 이내'
                  )}
                </div>
                {renderFieldWithClear(
                  '하단 부연 설명 한 줄 (비우면 숨김)',
                  blk.caption,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      caption: v,
                    })),
                  '예: 품목·연식 기준 충족 시 계좌로 현금 지급'
                )}
              </div>
            )}

            {blk.kind === 'vs_compare' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-2">
                    {renderFieldWithClear(
                      '비교 섹션 소제목 (비우면 숨김)',
                      blk.sectionLabel,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          sectionLabel: v,
                        })),
                      '예: 일반 방식과 무엇이 다른가요?'
                    )}
                  </div>
                  {renderFieldWithClear(
                    '중앙 연결 배지',
                    blk.centerBadge,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        centerBadge: v,
                      })),
                    '예: UPGRADE / VS'
                  )}
                </div>

                {/* 좌측 카드 */}
                <div className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5">
                  <div className="text-[10.5px] font-black text-[#64748B]">
                    좌측 카드 (기존 일반 방식 · 시공 전)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {renderFieldWithClear(
                      '좌측 태그',
                      blk.leftTag,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          leftTag: v,
                        })),
                      '예: 기존 일반 구조'
                    )}
                    <IconSelectDropdown
                      label="좌측 단면 도해 · 아이콘"
                      value={blk.leftIconId}
                      onChange={(ic) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          leftIconId: ic,
                        }))
                      }
                    />
                  </div>
                  {renderFieldWithClear(
                    '좌측 핵심 제목',
                    blk.leftTitle,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        leftTitle: v,
                      })),
                    '예: 단일 열교환기 건조'
                  )}
                  {renderFieldWithClear(
                    '좌측 상세 설명',
                    blk.leftDesc,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        leftDesc: v,
                      })),
                    '예: 대용량 건조 시 예열 지연',
                    true
                  )}
                </div>

                {/* 우측 강조 카드 */}
                <div className="p-2 rounded-xl bg-[#FFF1F2]/50 dark:bg-rose-950/20 border border-[#FECDD3] dark:border-rose-800 space-y-1.5">
                  <div className="text-[10.5px] font-black text-[#E60012]">
                    우측 강조 카드 (핵심 신기술 · 해결 SOLUTION)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {renderFieldWithClear(
                      '우측 강조 태그',
                      blk.rightTag,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          rightTag: v,
                        })),
                      '예: 핵심 신기술'
                    )}
                    <IconSelectDropdown
                      label="우측 단면 도해 · 아이콘"
                      value={blk.rightIconId}
                      onChange={(ic) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          rightIconId: ic,
                        }))
                      }
                    />
                  </div>
                  {renderFieldWithClear(
                    '우측 강조 제목',
                    blk.rightTitle,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        rightTitle: v,
                      })),
                    '예: 부스터 열교환기 탑재'
                  )}
                  {renderFieldWithClear(
                    '우측 상세 설명',
                    blk.rightDesc,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        rightDesc: v,
                      })),
                    '예: 예열 부스터로 더 강력해진 건조 성능',
                    true
                  )}
                </div>
              </div>
            )}

            {blk.kind === 'feature_grid' && (
              <div className="space-y-2">
                {renderFieldWithClear(
                  '포인트 그리드 소제목 (비우면 숨김)',
                  blk.sectionLabel,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      sectionLabel: v,
                    })),
                  '예: 한눈에 보는 핵심 특장점'
                )}

                <div className="space-y-1.5">
                  {blk.cards.map((card, cIdx) => (
                    <div
                      key={card.id}
                      className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-black text-[#191F28] dark:text-white">
                          카드 {cIdx + 1}
                        </span>
                        {blk.cards.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockById(blk.id, (b) => ({
                                ...(b as typeof blk),
                                cards: (b as typeof blk).cards.filter(
                                  (_, i) => i !== cIdx
                                ),
                              }))
                            }
                            className="text-[10px] font-black text-[#E60012] cursor-pointer"
                          >
                            카드 삭제 ×
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {renderFieldWithClear(
                          '상단 태그',
                          card.tag,
                          (v) =>
                            updateBlockById(blk.id, (b) => ({
                              ...(b as typeof blk),
                              cards: (b as typeof blk).cards.map((c, i) =>
                                i === cIdx ? { ...c, tag: v } : c
                              ),
                            })),
                          '예: POINT 01'
                        )}
                        <IconSelectDropdown
                          label="카드 아이콘"
                          value={card.iconId}
                          onChange={(ic) =>
                            updateBlockById(blk.id, (b) => ({
                              ...(b as typeof blk),
                              cards: (b as typeof blk).cards.map((c, i) =>
                                i === cIdx ? { ...c, iconId: ic } : c
                              ),
                            }))
                          }
                        />
                      </div>
                      {renderFieldWithClear(
                        '카드 제목',
                        card.title,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            cards: (b as typeof blk).cards.map((c, i) =>
                              i === cIdx ? { ...c, title: v } : c
                            ),
                          })),
                        '예: 초고속 올인원 완성'
                      )}
                      {renderFieldWithClear(
                        '카드 설명',
                        card.desc,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            cards: (b as typeof blk).cards.map((c, i) =>
                              i === cIdx ? { ...c, desc: v } : c
                            ),
                          })),
                        '예: 세탁 후 옮길 필요 없이 자동 건조'
                      )}
                    </div>
                  ))}
                </div>

                {blk.cards.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        cards: [
                          ...(b as typeof blk).cards,
                          {
                            id: nextExplainUid('fcard'),
                            iconId: 'sparkles',
                            tag: `POINT 0${(b as typeof blk).cards.length + 1}`,
                            title: '추가 핵심 강점',
                            desc: '원하시는 설명을 입력해 주세요',
                          },
                        ],
                      }))
                    }
                    className="w-full py-1.5 rounded-lg border border-dashed border-[#93C5FD] text-[#1B64DA] text-[11px] font-black cursor-pointer"
                  >
                    + 포인트 카드 추가 ({blk.cards.length}/4칸)
                  </button>
                )}
              </div>
            )}

            {blk.kind === 'step_flow' && (
              <div className="space-y-2">
                {renderFieldWithClear(
                  '진행 순서 소제목 (비우면 숨김)',
                  blk.sectionLabel,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      sectionLabel: v,
                    })),
                  '예: 간편 진행 순서'
                )}
                <div className="space-y-1.5">
                  {blk.steps.map((st, sIdx) => (
                    <div
                      key={st.id}
                      className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-black">단계 {sIdx + 1}</span>
                        {blk.steps.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockById(blk.id, (b) => ({
                                ...(b as typeof blk),
                                steps: (b as typeof blk).steps.filter(
                                  (_, i) => i !== sIdx
                                ),
                              }))
                            }
                            className="text-[10px] font-black text-[#E60012] cursor-pointer"
                          >
                            단계 삭제 ×
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {renderFieldWithClear(
                          '단계 배지',
                          st.stepBadge,
                          (v) =>
                            updateBlockById(blk.id, (b) => ({
                              ...(b as typeof blk),
                              steps: (b as typeof blk).steps.map((item, i) =>
                                i === sIdx ? { ...item, stepBadge: v } : item
                              ),
                            })),
                          `STEP ${sIdx + 1}`
                        )}
                        <IconSelectDropdown
                          label="단계 아이콘"
                          value={st.iconId}
                          onChange={(ic) =>
                            updateBlockById(blk.id, (b) => ({
                              ...(b as typeof blk),
                              steps: (b as typeof blk).steps.map((item, i) =>
                                i === sIdx ? { ...item, iconId: ic } : item
                              ),
                            }))
                          }
                        />
                      </div>
                      {renderFieldWithClear(
                        '단계 제목',
                        st.title,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            steps: (b as typeof blk).steps.map((item, i) =>
                              i === sIdx ? { ...item, title: v } : item
                            ),
                          })),
                        '예: 매장 모델 상담 & 신청'
                      )}
                      {renderFieldWithClear(
                        '단계 설명',
                        st.desc,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            steps: (b as typeof blk).steps.map((item, i) =>
                              i === sIdx ? { ...item, desc: v } : item
                            ),
                          })),
                        '예: 대상 품목과 혜택을 1분 만에 확인'
                      )}
                    </div>
                  ))}
                </div>
                {blk.steps.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        steps: [
                          ...(b as typeof blk).steps,
                          {
                            id: nextExplainUid('step'),
                            stepBadge: `STEP ${(b as typeof blk).steps.length + 1}`,
                            title: '다음 진행 단계',
                            desc: '단계 설명을 입력해 주세요',
                            iconId: 'check_badge',
                          },
                        ],
                      }))
                    }
                    className="w-full py-1.5 rounded-lg border border-dashed border-[#93C5FD] text-[#1B64DA] text-[11px] font-black cursor-pointer"
                  >
                    + 단계 추가 ({blk.steps.length}/4단계)
                  </button>
                )}
              </div>
            )}

            {blk.kind === 'visual_spotlight' && (
              <div className="space-y-2">
                <div className="p-2 rounded-xl bg-[#EFF6FF]/60 dark:bg-blue-950/30 border border-[#93C5FD] space-y-1.5">
                  <div className="text-[10.5px] font-black text-[#1B64DA]">
                    제품 AI 투명 누끼 검색 또는 사진 직접 업로드
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={blk.modelCode}
                      onChange={(e) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          modelCode: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="모델코드 (예: WD90F25CHW)"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      disabled={spotCutoutBusyId === blk.id}
                      onClick={async () => {
                        if (!blk.modelCode.trim()) {
                          notify('모델코드를 입력해 주세요.');
                          return;
                        }
                        setSpotCutoutBusyId(blk.id);
                        try {
                          const res = await fetchModelCutoutWithAi(blk.modelCode);
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            imageUrl: res.cutoutDataUrl || (b as typeof blk).imageUrl,
                            spotlightTitle:
                              res.brandCat || (b as typeof blk).spotlightTitle,
                          }));
                          notify('제품 투명 누끼를 스포트라이트 블록에 적용했습니다!');
                        } finally {
                          setSpotCutoutBusyId(null);
                        }
                      }}
                      className="h-8 px-2.5 rounded-lg bg-[#1B64DA] text-white text-[10.5px] font-black shrink-0 cursor-pointer"
                    >
                      {spotCutoutBusyId === blk.id ? '...' : 'AI 누끼'}
                    </button>
                    <label className="h-8 px-2 rounded-lg bg-white border border-[#D1D6DB] inline-flex items-center cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const cut = await cutoutUploadedFile(f);
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            imageUrl: cut.dataUrl,
                          }));
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                    {blk.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            imageUrl: '',
                          }))
                        }
                        className="h-8 px-2 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-[#E60012] text-[10px] font-black shrink-0 cursor-pointer"
                      >
                        사진제거
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {renderFieldWithClear(
                    '상단 배지',
                    blk.spotlightBadge,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        spotlightBadge: v,
                      })),
                    '예: CORE TECH'
                  )}
                  {renderFieldWithClear(
                    '제품·기술 타이틀',
                    blk.spotlightTitle,
                    (v) =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        spotlightTitle: v,
                      })),
                    '예: 삼성 Bespoke AI 콤보'
                  )}
                </div>
                {renderFieldWithClear(
                  '보조 설명',
                  blk.spotlightDesc,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      spotlightDesc: v,
                    })),
                  '예: 공간과 시간을 아껴주는 올인원 솔루션'
                )}

                <div className="space-y-1.5">
                  {blk.callouts.map((pin, pIdx) => (
                    <div
                      key={pin.id}
                      className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] grid grid-cols-3 gap-1.5 items-end"
                    >
                      {renderFieldWithClear(
                        `핀 ${pIdx + 1} 항목`,
                        pin.label,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            callouts: (b as typeof blk).callouts.map((c, i) =>
                              i === pIdx ? { ...c, label: v } : c
                            ),
                          })),
                        '예: 핵심 설계'
                      )}
                      {renderFieldWithClear(
                        '강조 값',
                        pin.value,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            callouts: (b as typeof blk).callouts.map((c, i) =>
                              i === pIdx ? { ...c, value: v } : c
                            ),
                          })),
                        '예: 초슬림 빌트인'
                      )}
                      <IconSelectDropdown
                        label="아이콘"
                        value={pin.iconId}
                        onChange={(ic) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            callouts: (b as typeof blk).callouts.map((c, i) =>
                              i === pIdx ? { ...c, iconId: ic } : c
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {blk.kind === 'checklist_qa' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'checklist', label: '✓ 조건 체크리스트형' },
                      { id: 'qa', label: 'Q&A 문답 말풍선형' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          mode: m.id,
                        }))
                      }
                      className={`py-1.5 rounded-lg text-[10.5px] font-black border cursor-pointer ${
                        blk.mode === m.id
                          ? 'bg-[#191F28] text-white border-[#191F28]'
                          : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {renderFieldWithClear(
                  '소제목 (비우면 숨김)',
                  blk.sectionLabel,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      sectionLabel: v,
                    })),
                  '예: 꼭 확인하실 핵심 안내'
                )}

                <div className="space-y-1.5">
                  {blk.rows.map((row, rIdx) => (
                    <div
                      key={row.id}
                      className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E8EB] dark:border-slate-700 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-black">
                          {blk.mode === 'qa' ? `질문 Q${rIdx + 1}` : `체크 ${rIdx + 1}`}
                        </span>
                        {blk.rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockById(blk.id, (b) => ({
                                ...(b as typeof blk),
                                rows: (b as typeof blk).rows.filter(
                                  (_, i) => i !== rIdx
                                ),
                              }))
                            }
                            className="text-[10px] font-black text-[#E60012] cursor-pointer"
                          >
                            항목 삭제 ×
                          </button>
                        )}
                      </div>
                      {renderFieldWithClear(
                        blk.mode === 'qa' ? '질문 (Q)' : '체크 핵심 문구',
                        row.titleOrQ,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            rows: (b as typeof blk).rows.map((r, i) =>
                              i === rIdx ? { ...r, titleOrQ: v } : r
                            ),
                          })),
                        blk.mode === 'qa'
                          ? '예: 우리 집 공간에 딱 맞게 들어갈까요?'
                          : '예: 7일 이내 빠른 현금 보상 입금'
                      )}
                      {renderFieldWithClear(
                        blk.mode === 'qa' ? '답변 (A)' : '보조 상세 설명 (비우면 숨김)',
                        row.detailOrA,
                        (v) =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            rows: (b as typeof blk).rows.map((r, i) =>
                              i === rIdx ? { ...r, detailOrA: v } : r
                            ),
                          })),
                        '상세 안내 문구를 입력하세요',
                        true
                      )}
                    </div>
                  ))}
                </div>

                {blk.rows.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateBlockById(blk.id, (b) => ({
                        ...(b as typeof blk),
                        rows: [
                          ...(b as typeof blk).rows,
                          {
                            id: nextExplainUid('chk'),
                            titleOrQ:
                              blk.mode === 'qa'
                                ? '추가 질문을 입력해 주세요'
                                : '추가 확인 항목을 입력해 주세요',
                            detailOrA: '상세 안내 내용을 입력해 주세요',
                          },
                        ],
                      }))
                    }
                    className="w-full py-1.5 rounded-lg border border-dashed border-[#93C5FD] text-[#1B64DA] text-[11px] font-black cursor-pointer"
                  >
                    + 항목 추가 ({blk.rows.length}/4개)
                  </button>
                )}
              </div>
            )}

            {blk.kind === 'poster_typography' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
                    글자 포스터 구도 스타일
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'impact_center', label: '정중앙 임팩트' },
                        { id: 'swiss_left', label: '스위스 좌측정렬' },
                        { id: 'diagonal_shout', label: '역동 사선외침' },
                        { id: 'notice_editorial', label: '품격 공지프레임' },
                      ] as Array<{ id: ExplainTypoPosterLayout; label: string }>
                    ).map((ly) => (
                      <button
                        key={ly.id}
                        type="button"
                        onClick={() =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            typoLayout: ly.id,
                          }))
                        }
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          blk.typoLayout === ly.id
                            ? 'bg-[#191F28] text-white border-[#191F28]'
                            : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
                        }`}
                      >
                        {ly.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
                    2번째 강조 줄 포인트 효과
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'highlight_box', label: '컬러 반전박스' },
                        { id: 'brush_underline', label: '형광펜 밑줄' },
                        { id: 'color_ink', label: '포인트 컬러글씨' },
                        { id: 'outline_pop', label: '입체 팝쉐도우' },
                      ] as Array<{ id: ExplainTypoAccentStyle; label: string }>
                    ).map((ac) => (
                      <button
                        key={ac.id}
                        type="button"
                        onClick={() =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            accentStyle: ac.id,
                          }))
                        }
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          blk.accentStyle === ac.id
                            ? 'bg-[#E60012] text-white border-[#E60012]'
                            : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
                        }`}
                      >
                        {ac.label}
                      </button>
                    ))}
                  </div>
                </div>

                {renderFieldWithClear(
                  '상단 스탬프 배지 (비우면 숨김)',
                  blk.topStamp,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      topStamp: v,
                    })),
                  '예: SPECIAL NOTICE · LOTTE HIMART'
                )}
                {renderFieldWithClear(
                  '빅타이포 1번째 줄',
                  blk.line1,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      line1: v,
                    })),
                  '예: 이사 · 혼수 가전 준비'
                )}
                {renderFieldWithClear(
                  '빅타이포 2번째 핵심 강조 줄',
                  blk.line2,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      line2: v,
                    })),
                  '예: 품목이 늘어날수록 커지는 혜택'
                )}
                {renderFieldWithClear(
                  '빅타이포 3번째 줄 (비우면 숨김)',
                  blk.line3,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      line3: v,
                    })),
                  '예: 한 자리에서 끝내세요!'
                )}
                {renderFieldWithClear(
                  '핵심 키워드 칩 (쉼표로 구분 · 비우면 숨김)',
                  blk.pillTags,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      pillTags: v,
                    })),
                  '예: 무료 사전실측, 36·60개월 구독비교, 지정일 배송'
                )}
                {renderFieldWithClear(
                  '하단 안내 본문 (비우면 큰 글자만 깔끔하게 표시)',
                  blk.bodyCopy,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      bodyCopy: v,
                    })),
                  '예: 전문 매니저가 1:1로 맞춤 혜택을 투명하게 안내해 드립니다.',
                  true
                )}
              </div>
            )}

            {blk.kind === 'free_visual_media' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
                    비주얼 이미지 배치 스타일
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'split_showcase', label: '좌우 스플릿' },
                        { id: 'hero_banner', label: '상단 대형배너' },
                        { id: 'polaroid_collage', label: '폴라로이드' },
                        { id: 'full_visual_card', label: '풀비주얼 화보' },
                      ] as Array<{ id: ExplainVisualMediaLayout; label: string }>
                    ).map((vl) => (
                      <button
                        key={vl.id}
                        type="button"
                        onClick={() =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            visualLayout: vl.id,
                          }))
                        }
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                          blk.visualLayout === vl.id
                            ? 'bg-[#191F28] text-white border-[#191F28]'
                            : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
                        }`}
                      >
                        {vl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 items-end">
                  <div className="col-span-2">
                    {renderFieldWithClear(
                      '모델코드 (AI 실사 누끼 검색용)',
                      blk.modelCode,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          modelCode: v.toUpperCase(),
                        })),
                      '예: WD25DB8995BZ'
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={spotCutoutBusyId === blk.id}
                    onClick={async () => {
                      const q = (blk.modelCode || blk.headline || '').trim();
                      if (!q) {
                        notify('모델코드 또는 제품명을 먼저 입력해 주세요.');
                        return;
                      }
                      setSpotCutoutBusyId(blk.id);
                      try {
                        const res = await fetchModelCutoutWithAi(q);
                        if (res.cutoutDataUrl) {
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            imageUrl: res.cutoutDataUrl,
                            modelCode: res.modelCode || blk.modelCode,
                          }));
                          notify('실사 투명 누끼 이미지를 적용했습니다!');
                        } else {
                          notify('모델 이미지를 찾지 못했습니다. 직접 사진을 올리거나 AI 비주얼 생성을 눌러보세요.');
                        }
                      } finally {
                        setSpotCutoutBusyId(null);
                      }
                    }}
                    className="h-8 px-2 rounded-lg bg-[#1B64DA] text-white text-[10.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {spotCutoutBusyId === blk.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>AI 실사누끼</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 items-end">
                  <div className="col-span-2">
                    {renderFieldWithClear(
                      '나노 바나나 AI 일러스트·화보 생성 프롬프트',
                      blk.aiImagePrompt,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          aiImagePrompt: v,
                        })),
                      '예: 시원한 얼음 결정이 빛나는 여름 거실 에어컨 일러스트'
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={spotCutoutBusyId === `${blk.id}_vis`}
                    onClick={async () => {
                      setSpotCutoutBusyId(`${blk.id}_vis`);
                      try {
                        const isLand =
                          spec.fmt === 'A4_LANDSCAPE' ||
                          spec.fmt === 'A3_LANDSCAPE' ||
                          spec.fmt === 'A3_SPLIT_A4_2UP';
                        const vis = await generateExplainInlineVisualWithNanoBanana({
                          visualPrompt: blk.aiImagePrompt || blk.headline || '프리미엄 가전 쇼룸 화보',
                          orientation: isLand ? 'landscape' : 'portrait',
                        });
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          imageUrl: vis.dataUrl,
                        }));
                        notify('나노 바나나 AI 비주얼 이미지를 생성해 삽입했습니다!');
                      } catch (err: any) {
                        notify(err?.message || 'AI 이미지 생성에 실패했습니다.');
                      } finally {
                        setSpotCutoutBusyId(null);
                      }
                    }}
                    className="h-8 px-2 rounded-lg bg-gradient-to-r from-[#E60012] to-[#7C3AED] text-white text-[10.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {spotCutoutBusyId === `${blk.id}_vis` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>AI 그림생성</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-[10.5px] font-extrabold cursor-pointer">
                    <Upload className="w-3 h-3 text-[#1B64DA]" />
                    <span>내 사진 업로드 (자동 누끼)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const cut = await cutoutUploadedFile(f);
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            imageUrl: cut.dataUrl,
                          }));
                          notify('업로드한 사진을 비주얼 영역에 적용했습니다.');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                  {blk.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          imageUrl: '',
                        }))
                      }
                      className="px-2 py-1 rounded-lg border border-[#FECDD3] text-[#E60012] text-[10.5px] font-extrabold cursor-pointer"
                    >
                      이미지 비우기
                    </button>
                  )}
                </div>

                {renderFieldWithClear(
                  '상단 배지',
                  blk.badgeText,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      badgeText: v,
                    })),
                  '예: VISUAL SHOWCASE'
                )}
                {renderFieldWithClear(
                  '비주얼 메인 카피',
                  blk.headline,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      headline: v,
                    })),
                  '예: 공간의 품격을 바꾸는 프리미엄 오브제'
                )}
                {renderFieldWithClear(
                  '보조 스토리 설명',
                  blk.caption,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      caption: v,
                    })),
                  '예: 실물 디자인과 핵심 작동 퍼포먼스를 매장에서 직접 확인해 보세요.',
                  true
                )}
                {renderFieldWithClear(
                  '핵심 포인트 칩 (쉼표 구분 · 비우면 숨김)',
                  blk.specPills,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      specPills: v,
                    })),
                  '예: 초슬림 빌트인, AI 절전 1등급, 하이마트 안심케어'
                )}
              </div>
            )}

            {blk.kind === 'footer_wayfinding' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[10.5px] font-extrabold text-[#4E5968] mb-1">
                    동선 방향 화살표 아이콘
                  </label>
                  <div className="grid grid-cols-6 gap-1">
                    {(
                      [
                        { dir: 'none', label: '없음' },
                        { dir: 'up', label: '↑ 위' },
                        { dir: 'down', label: '↓ 아래' },
                        { dir: 'left', label: '← 좌' },
                        { dir: 'right', label: '→ 우' },
                        { dir: 'up_right', label: '↗ 대각' },
                      ] as Array<{ dir: ExplainArrowDir; label: string }>
                    ).map((ar) => (
                      <button
                        key={ar.dir}
                        type="button"
                        onClick={() =>
                          updateBlockById(blk.id, (b) => ({
                            ...(b as typeof blk),
                            arrowDir: ar.dir,
                          }))
                        }
                        className={`py-1.5 rounded-lg text-[10px] font-black border cursor-pointer ${
                          blk.arrowDir === ar.dir
                            ? 'bg-[#191F28] text-white border-[#191F28]'
                            : 'bg-[#F8FAFC] text-[#4E5968] border-[#D1D6DB]'
                        }`}
                      >
                        {ar.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    {renderFieldWithClear(
                      '좌측 배지',
                      blk.badgeText,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          badgeText: v,
                        })),
                      '예: 상담 안내'
                    )}
                  </div>
                  <div className="col-span-2">
                    {renderFieldWithClear(
                      '메인 콜아웃 안내 문구',
                      blk.calloutText,
                      (v) =>
                        updateBlockById(blk.id, (b) => ({
                          ...(b as typeof blk),
                          calloutText: v,
                        })),
                      '예: 지금 바로 옆 매니저에게 편하게 문의해 주세요!'
                    )}
                  </div>
                </div>
                {renderFieldWithClear(
                  '하단 작은 유의사항 고지 (비우면 숨김)',
                  blk.subNote,
                  (v) =>
                    updateBlockById(blk.id, (b) => ({
                      ...(b as typeof blk),
                      subNote: v,
                    })),
                  '예: ※ 세부 기준 및 행사 기간에 따라 상이할 수 있습니다'
                )}
              </div>
            )}
          </section>
        );
      })}

      {/* + 새 황금비율 블록 추가 팔레트 */}
      <section className="rounded-2xl border-2 border-dashed border-[#93C5FD] dark:border-blue-700 bg-[#EFF6FF]/40 dark:bg-blue-950/20 p-2.5 space-y-2">
        <button
          type="button"
          onClick={() => setShowAddBlockDrawer((p) => !p)}
          className="w-full flex items-center justify-between text-xs font-black text-[#1B64DA] dark:text-blue-300 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            <span>원하는 블록 직접 추가하기 (글자전용·비주얼 등 10종)</span>
          </span>
          {showAddBlockDrawer ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {showAddBlockDrawer && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {EXPLAIN_BLOCK_CATALOG.map((item) => (
              <button
                key={item.kind}
                type="button"
                onClick={() => {
                  setSpec((prev) => appendNewExplainBlockToSpec(prev, item.kind));
                  notify(`"${item.shortLabel}" 블록을 추가했습니다!`);
                }}
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 hover:border-[#1B64DA] text-left transition cursor-pointer"
              >
                <div className="text-[9.5px] font-black text-[#E60012]">
                  + {item.badge}
                </div>
                <div className="text-[11px] font-black text-[#191F28] dark:text-white truncate">
                  {item.shortLabel}
                </div>
                <div className="text-[9.5px] font-medium text-[#6B7684] line-clamp-1">
                  {item.desc}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
