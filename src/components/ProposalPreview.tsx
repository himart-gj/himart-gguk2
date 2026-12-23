import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateHiPlusSummary,
  calculateSubscriptionSummary,
  confirmActiveGeneralPlanInState,
  getActiveCompareModes,
  getGeneralPlan1And2Summaries,
  getLottePlanQuoteMeta,
  getPlanVisualTheme,
  getSubCardBenefitLabel,
  getValidDisplayModelName,
  HiPlusCounts,
  MAX_FREED_ACCOUNTS,
  ProposalState,
  QuoteMode,
  rebuildLottePlanSimState,
  switchGeneralPlanInState,
  switchQuoteModeInState,
  syncActivePlanIntoGeneralPlans,
} from '../types/proposal';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Printer,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import {
  exportNodeToHighDpiA4Pdf,
  HIGH_DPI_PIXEL_RATIO,
  waitForPrintFontsAndPaint,
} from '../utils/highDpiPrintExport';
import { SpringNumberFlow } from './SpringNumberFlow';
import { ShareQuoteLinkModal } from './CustomerShareQuoteView';
import { maskEmbeddedModelInCategory, maskModelCodeAfter3 } from '../utils/modelMasker';
import { ProposalPreviewSubAndHybrid } from './ProposalPreviewSubAndHybrid';
import { MultiModeTabSwitcherBanner, PreviewModeComparisonBar } from './MultiModeComparisonSection';
import { ProposalPreviewFreedGuide } from './ProposalPreviewFreedGuide';
import { GeneralPriceWaterfallCard, PreedSafetyGuideBox } from './ProposalComplianceBlocks';
import {
  LottePlanMonthlyFlowSheetBox,
  LottePlanStoryWaterfallCard,
  LottePlanTopThreeStageBanner,
} from './LottePlanWoongjinBlocks';
import { ProposalGeneralItemsPopupCard } from './ProposalItemsPopupModal';
import {
  applyHiPlusPromoWithCardRule,
  PreedPromoSelectOptions,
  PreedPromotionTriggerBanner,
} from './PreedPromotionPopupModal';
import { ViewportSafePopover } from './ui/ViewportSafePopover';
import { scrollToTopInstant } from '../utils/mobileQaRuntime';
import {
  CONSULTANT_PROFILE_UPDATED_EVENT,
  getEffectiveStoreDisplayName,
  getShortBranchLabel,
} from '../utils/shareQuoteCodec';

interface ProposalPreviewProps {
  state: ProposalState;
  onChange: React.Dispatch<React.SetStateAction<ProposalState>>;
  onBackToInput: () => void;
  activeCustomer?: { id: string; name: string; phone?: string; activeQuoteId?: string } | null;
  onOpenSaveToCrm?: () => void;
  onSwitchMode?: (mode: QuoteMode) => void;
  embeddedSplitMode?: boolean;
  isDark?: boolean;
}

const SHEET_WIDTH = 920;

export const ProposalPreview: React.FC<ProposalPreviewProps> = ({
  state,
  onChange,
  activeCustomer,
  onOpenSaveToCrm,
  onSwitchMode,
  embeddedSplitMode = false,
  isDark = false,
}) => {
  const [isShareLinkOpen, setIsShareLinkOpen] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [shareInitialMasked, setShareInitialMasked] = useState(false);
  const [shareInitialLock, setShareInitialLock] = useState(false);
  const [, setStoreProfileTick] = useState(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const proposalSheetRef = useRef<HTMLDivElement>(null);
  const guideSheetRef = useRef<HTMLDivElement>(null);
  const shareMenuBtnRef = useRef<HTMLButtonElement>(null);
  const savePrintBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onProf = () => setStoreProfileTick((v) => v + 1);
    window.addEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, onProf);
    return () =>
      window.removeEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, onProf);
  }, []);
  const previewFullStoreName = getEffectiveStoreDisplayName();
  const previewShortBranch = getShortBranchLabel(previewFullStoreName);

  const [scale, setScale] = useState(1);
  const [sheetH, setSheetH] = useState(860);
  const [isMobilePhone, setIsMobilePhone] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 880 : false
  );
  const [isCompactStage, setIsCompactStage] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 960 || embeddedSplitMode : embeddedSplitMode
  );
  const [mobileReadableMode, setMobileReadableMode] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const useMobileFluid =
    (isMobilePhone || isCompactStage) &&
    mobileReadableMode &&
    !isExporting &&
    !isPrinting;

  useEffect(() => {
    const onBeforePrint = () => setIsPrinting(true);
    const onAfterPrint = () => setIsPrinting(false);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);
  const [exportingMode, setExportingMode] = useState<'full' | 'masked' | null>(null);
  const [isModelMasked, setIsModelMasked] = useState(false);
  const [tempMaskOverride, setTempMaskOverride] = useState<boolean | null>(null);
  const [isSavePrintOpen, setIsSavePrintOpen] = useState(false);
  const effectiveMaskModels =
    tempMaskOverride !== null ? tempMaskOverride : isModelMasked;

  const fmtModel = (raw?: string | null) =>
    effectiveMaskModels ? maskModelCodeAfter3(raw) : (raw || '').trim();
  const fmtCat = (raw?: string | null) =>
    effectiveMaskModels ? maskEmbeddedModelInCategory(raw) : (raw || '').trim();
  const [activeTab, setActiveTab] = useState<
    'proposal' | 'guide-general' | 'guide-sub'
  >('proposal');

  useEffect(() => {
    const applyAction = (action?: string | null) => {
      if (!action) return;
      if (action === 'guide-sub' && !state.hideSubPreed) {
        setActiveTab('guide-sub');
      } else if (action === 'share') {
        setActiveTab('proposal');
        setShareInitialMasked(false);
        setShareInitialLock(false);
        setIsShareLinkOpen(true);
      } else if (action === 'proposal') {
        setActiveTab('proposal');
      }
    };
    try {
      const pending = sessionStorage.getItem('himart_pending_preview_action');
      if (pending) {
        sessionStorage.removeItem('himart_pending_preview_action');
        applyAction(pending);
      }
    } catch {
      // ignore
    }
    const onShortcut = (e: Event) => {
      const ce = e as CustomEvent<{ action?: string }>;
      try {
        sessionStorage.removeItem('himart_pending_preview_action');
      } catch {
        // ignore
      }
      applyAction(ce.detail?.action);
    };
    window.addEventListener('himart:preview-action', onShortcut);
    return () => window.removeEventListener('himart:preview-action', onShortcut);
  }, [state.hideSubPreed]);

  useLayoutEffect(() => {
    if (embeddedSplitMode) {
      if (viewportRef.current) viewportRef.current.scrollTop = 0;
      return;
    }
    scrollToTopInstant([viewportRef.current]);
  }, [activeTab, embeddedSplitMode]);

  const activePlan = state.activeGeneralPlan || 1;
  const {
    allPlans,
    hasMultiplePlans,
  } = getGeneralPlan1And2Summaries(state);
  const hasBothPlans = hasMultiplePlans;

  // ==================== 데이터 계산 ====================
  const generalSummary = calculateGeneralPurchaseSummary(state);
  const generalHiPreedSummary = calculateGeneralHiPreedSummary(
    state.generalHiPreedCounts,
    Boolean(state.hideHiPreed)
  );

  const subSummary = calculateSubscriptionSummary(state);
  const representativePeriod = subSummary.representativePeriod;
  const periodLabel = subSummary.periodLabel;

  const currentCard = subSummary.currentCard;
  const currentCardTier = subSummary.currentCardTier;
  const hiSummary = subSummary.hiSummary;

  const totalBaseMonthly = subSummary.totalBaseMonthly;
  const totalPrincipal = subSummary.totalPrincipal;

  const cardMonthlyDiscount = subSummary.cardDiscount;
  const hiPlusMonthlySupport = subSummary.hiPlusMonthly;

  const finalMonthlyFee = subSummary.finalMonthlyFee;
  const finalTotal60Fee = subSummary.finalTotalFee;

  // 안내서 표시용: 프리드 선택이 0건이면 대표 1구좌 기준으로 안내 수치 표시
  const guideGeneralSummary =
    generalHiPreedSummary.totalAccounts > 0
      ? generalHiPreedSummary
      : calculateGeneralHiPreedSummary({
          hf75: 0,
          hf150: 1,
          hf225: 0,
          hf300: 0,
        });

  const guideHiSummary =
    hiSummary.totalAccounts > 0
      ? hiSummary
      : calculateHiPlusSummary(
          { hi72: 0, hi90: 0, hi108: 1 },
          subSummary.effectiveHiPlusPeriod || representativePeriod
        );

  const isGuideTab =
    activeTab === 'guide-general' || activeTab === 'guide-sub';

  const handleToggleHideHiPreed = () => {
    const nextHidden = !state.hideHiPreed;
    if (nextHidden && activeTab === 'guide-general') {
      setActiveTab('proposal');
    }
    onChange((prev) =>
      syncActivePlanIntoGeneralPlans({
        ...prev,
        hideHiPreed: nextHidden,
      })
    );
  };

  const handleToggleHideSubPreed = () => {
    const nextHidden = !state.hideSubPreed;
    if (nextHidden && activeTab === 'guide-sub') {
      setActiveTab('proposal');
    }
    onChange((prev) =>
      syncActivePlanIntoGeneralPlans({
        ...prev,
        hideSubPreed: nextHidden,
      })
    );
  };

  const handleApplyHiPlusPromo = (
    nextCounts: HiPlusCounts,
    options?: PreedPromoSelectOptions
  ) => {
    onChange((prev) =>
      syncActivePlanIntoGeneralPlans(
        applyHiPlusPromoWithCardRule(prev, nextCounts, options)
      )
    );
  };

  const handleApplyWoongjinPromo = (
    nextCounts: HiPlusCounts,
    options?: { cardUsageMode?: 'use_card' | 'no_card' }
  ) => {
    onChange((prev) =>
      rebuildLottePlanSimState(prev, {
        woongjinCounts: nextCounts,
        ...(options?.cardUsageMode
          ? { cardUsageMode: options.cardUsageMode }
          : {}),
        hideSubPreed: false,
      })
    );
  };

  useEffect(() => {
    if (isGuideTab || isShareLinkOpen || isShareMenuOpen || isSavePrintOpen) {
      try {
        window.history.pushState({ appGuard: true, tag: 'preview-sub' }, '');
      } catch {
        // ignore
      }
    }
    const handler = (): boolean => {
      if (isShareLinkOpen) {
        setIsShareLinkOpen(false);
        return true;
      }
      if (isShareMenuOpen) {
        setIsShareMenuOpen(false);
        return true;
      }
      if (isSavePrintOpen) {
        setIsSavePrintOpen(false);
        return true;
      }
      if (activeTab === 'guide-general' || activeTab === 'guide-sub') {
        setActiveTab('proposal');
        return true;
      }
      return false;
    };
    if (embeddedSplitMode) {
      (window as any).__proposalPreviewSplitBackHandler = handler;
      return () => {
        delete (window as any).__proposalPreviewSplitBackHandler;
      };
    }
    (window as any).__subViewBackHandler = handler;
    return () => {
      delete (window as any).__subViewBackHandler;
    };
  }, [
    activeTab,
    isGuideTab,
    embeddedSplitMode,
    isShareLinkOpen,
    isShareMenuOpen,
    isSavePrintOpen,
  ]);

  // 2D Auto-Fit 스케일링: 가로폭은 무조건 상수 920 고정
  useEffect(() => {
    const updateScale = () => {
      if (!viewportRef.current) return;
      const activeEl = isGuideTab
        ? guideSheetRef.current
        : proposalSheetRef.current;
      if (!activeEl) return;

      const availW = viewportRef.current.clientWidth;
      const availH = viewportRef.current.clientHeight;
      const sheetW = 920;
      const nextSheetH = Math.max(
        720,
        activeEl.scrollHeight || activeEl.offsetHeight || 960
      );

      setSheetH(nextSheetH);

      const viewportWidth = window.innerWidth || availW;
      setIsMobilePhone(viewportWidth < 880);
      setIsCompactStage(viewportWidth < 960 || (availW > 0 && availW < 920));
      const nextScale = Math.min(1, Math.max(0.32, (availW - 24) / sheetW));
      void availH;

      setScale(Math.max(0.25, nextScale));
    };

    updateScale();
    const rafId = requestAnimationFrame(updateScale);

    const observer = new ResizeObserver(updateScale);
    if (viewportRef.current) observer.observe(viewportRef.current);
    if (proposalSheetRef.current) observer.observe(proposalSheetRef.current);
    if (guideSheetRef.current) observer.observe(guideSheetRef.current);

    window.addEventListener('resize', updateScale);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [activeTab, isGuideTab, state]);

  const handleSwitchGeneralPlan = (targetPlan: number) => {
    onChange((prev) => switchGeneralPlanInState(prev, targetPlan));
  };

  const handleConfirmSinglePlanInPreview = () => {
    onChange((prev) => confirmActiveGeneralPlanInState(prev, activePlan));
  };

  const handleDownloadPng = async (maskModels = false) => {
    setIsSavePrintOpen(false);
    const targetNode = isGuideTab
      ? guideSheetRef.current
      : proposalSheetRef.current;
    if (!targetNode || isExporting) return;

    setIsExporting(true);
    setExportingMode(maskModels ? 'masked' : 'full');
    setTempMaskOverride(maskModels);

    try {
      await waitForPrintFontsAndPaint();

      const exportW = SHEET_WIDTH;
      const exportH = Math.max(
        720,
        targetNode.scrollHeight || targetNode.offsetHeight || 960
      );

      const dataUrl = await toPng(targetNode, {
        quality: 1,
        pixelRatio: 3.2,
        backgroundColor: '#ffffff',
        width: exportW,
        height: exportH,
        cacheBust: true,
        style: {
          transform: 'none',
          boxShadow: 'none',
        },
      });
      const link = document.createElement('a');
      const suffix =
        activeTab === 'guide-general'
          ? 'Hi프리드_안내서'
          : activeTab === 'guide-sub'
          ? 'Hi구독플러스_안내서'
          : maskModels
          ? '맞춤제안서_모델가림'
          : '맞춤제안서';
      link.download = `고객_${suffix}_${new Date()
        .toISOString()
        .slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('이미지 저장 실패:', error);
    } finally {
      setTempMaskOverride(null);
      setExportingMode(null);
      setIsExporting(false);
    }
  };

  const handleDownloadPdf = async (maskModels = false) => {
    setIsSavePrintOpen(false);
    const targetNode = isGuideTab
      ? guideSheetRef.current
      : proposalSheetRef.current;
    if (!targetNode || isExporting) return;

    setIsExporting(true);
    setExportingMode(maskModels ? 'masked' : 'full');
    setTempMaskOverride(maskModels);

    try {
      await waitForPrintFontsAndPaint();
      const suffix =
        activeTab === 'guide-general'
          ? 'Hi프리드_안내서_A4고화질'
          : activeTab === 'guide-sub'
          ? 'Hi구독플러스_안내서_A4고화질'
          : maskModels
          ? '맞춤제안서_모델가림_A4고화질'
          : '맞춤제안서_A4고화질';
      await exportNodeToHighDpiA4Pdf(
        targetNode,
        `고객_${suffix}_${new Date().toISOString().slice(0, 10)}.pdf`,
        { fixedWidth: SHEET_WIDTH, pixelRatio: HIGH_DPI_PIXEL_RATIO }
      );
    } catch (error) {
      console.error('A4 PDF 저장 실패:', error);
    } finally {
      setTempMaskOverride(null);
      setExportingMode(null);
      setIsExporting(false);
    }
  };

  const handlePrint = async (maskOverride?: boolean) => {
    setIsSavePrintOpen(false);
    setIsPrinting(true);
    if (typeof maskOverride === 'boolean' && !isGuideTab) {
      setTempMaskOverride(maskOverride);
    }
    try {
      await waitForPrintFontsAndPaint();
      window.print();
    } finally {
      setTempMaskOverride(null);
      setIsPrinting(false);
    }
  };

  const validGeneralNames = state.generalItems
    .map((it) => fmtCat(it.category))
    .filter(Boolean);
  const generalHeaderTitle =
    validGeneralNames.length === 0
      ? '맞춤 가전 패키지 구매 제안서'
      : validGeneralNames.length === 1
      ? `${validGeneralNames[0]} 맞춤 구매 제안서`
      : `${validGeneralNames[0]} 외 ${validGeneralNames.length - 1}건 맞춤 구매 제안서`;

  const validSubNames = state.items
    .map((it) => fmtCat(it.category))
    .filter(Boolean);
  const subHeaderTitle =
    validSubNames.length === 0
      ? `맞춤 가전 구독 제안서 (${periodLabel})`
      : validSubNames.length === 1
      ? `${validSubNames[0]} 구독 제안서 (${periodLabel})`
      : `${validSubNames[0]} 외 ${validSubNames.length - 1}건 구독 제안서 (${periodLabel})`;

  const step1DiscountRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.instantDiscount > 0
      ? [
          {
            key: 'instant-base',
            label: '기본 즉시할인',
            amount: generalSummary.instantDiscount,
          },
        ]
      : []),
    ...(generalSummary.extraDiscountItems || []).map((it, idx) => ({
      key: it.id || `extra-disc-${idx}`,
      label: (it.description || '').trim() || '추가 즉시할인',
      amount: Math.max(0, Number(it.amount) || 0),
    })),
    ...(generalSummary.pointUsed > 0
      ? [
          {
            key: 'point-used',
            label: '포인트 즉시사용',
            amount: generalSummary.pointUsed,
          },
        ]
      : []),
  ];

  const step2CashbackRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.tierCashback > 0
      ? [
          {
            key: 'tier-cashback',
            label: '금액대별 캐시백',
            amount: generalSummary.tierCashback,
          },
        ]
      : []),
    ...(generalSummary.extraCashback > 0
      ? [
          {
            key: 'extra-cashback',
            label: '배송익월 추가 캐시백',
            amount: generalSummary.extraCashback,
          },
        ]
      : []),
  ];

  const step2ExtraRows: { key: string; label: string; amount: number }[] = [
    ...(generalSummary.extraEtcItems || []).map((it, idx) => ({
      key: it.id || `extra-etc-${idx}`,
      label: (it.description || '').trim() || '추가 혜택',
      amount: Math.max(0, Number(it.amount) || 0),
    })),
    ...(generalSummary.remainingPoints > 0
      ? [
          {
            key: 'remaining-points',
            label: '잔여 포인트 차감',
            amount: generalSummary.remainingPoints,
          },
        ]
      : []),
  ];

  const subCardBenefitLabel = getSubCardBenefitLabel(currentCard);

  const subCashbackDetailParts: string[] = [];
  if (subSummary.subTierCashback > 0) {
    subCashbackDetailParts.push(
      `${currentCard?.shortName || '제휴카드'} 금액대별 캐시백(원금 ${Math.floor(
        totalPrincipal / 10000
      ).toLocaleString()}만원 구간) -${subSummary.subTierCashback.toLocaleString()}원`
    );
  }
  if ((subSummary.subInstantDiscount || 0) > 0) {
    subCashbackDetailParts.push(
      `추가 즉시할인 -${(subSummary.subInstantDiscount || 0).toLocaleString()}원`
    );
  }
  if (subSummary.subExtraCashback > 0) {
    subCashbackDetailParts.push(
      `추가 캐시백 -${subSummary.subExtraCashback.toLocaleString()}원`
    );
  }

  const subFormulaParts = ['월 구독료'];
  if (cardMonthlyDiscount > 0) subFormulaParts.push(`제휴카드${subCardBenefitLabel}`);
  if (hiPlusMonthlySupport > 0) subFormulaParts.push('Hi구독플러스');
  const subFormulaText = subFormulaParts.join(' − ');

  const hybridTotalDiscountAndSupport =
    generalSummary.totalDiscountAndBenefit + subSummary.totalSubBenefit;
  const hybridCombinedNetTotal = generalSummary.rawNet + finalTotal60Fee;
  const activeCompareModes = getActiveCompareModes(state);
  const todayText = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  const formatPlanBadgePrice = (planNum: number) => {
    const pEntry = allPlans[planNum - 1];
    if (!pEntry) return `${planNum}안`;
    const gSum = pEntry.genSummary;
    const sSum = pEntry.subSummary;
    if (state.quoteMode === 'subscription') {
      if (sSum.totalBaseMonthly <= 0) return `${planNum}안`;
      const totalMan = Math.round(Math.max(0, sSum.finalTotalFee) / 10000).toLocaleString();
      return sSum.hasMultiPhaseFeel || sSum.isMixedPeriod
        ? `${planNum}안 · 최종 ${totalMan}만`
        : `${planNum}안 · 최종 ${totalMan}만 (월 ${Math.max(0, sSum.finalMonthlyFee).toLocaleString()})`;
    }
    if (state.quoteMode === 'hybrid') {
      if (gSum.sum <= 0 && sSum.totalBaseMonthly <= 0) return `${planNum}안`;
      const totalMan = Math.round((gSum.rawNet + sSum.finalTotalFee) / 10000).toLocaleString();
      return sSum.hasMultiPhaseFeel || sSum.isMixedPeriod
        ? `${planNum}안 · 최종 ${totalMan}만`
        : `${planNum}안 · 최종 ${totalMan}만 (${Math.round(gSum.rawNet / 10000).toLocaleString()}만+월${Math.round(Math.max(0, sSum.finalMonthlyFee) / 1000).toLocaleString()}천)`;
    }
    return gSum.sum > 0
      ? `${planNum}안 · 최종 ${Math.round(gSum.rawNet / 10000).toLocaleString()}만`
      : `${planNum}안`;
  };

  const lottePlanMeta = getLottePlanQuoteMeta(state);
  const isLottePlanQuote = lottePlanMeta.isLottePlan;
  const step2RefundAmount =
    generalSummary.totalStep2Cashback + generalSummary.totalStep2ExtraBenefit;

  return (
    <div
      className={`${
        embeddedSplitMode ? 'h-full' : 'min-h-[calc(100dvh-54px)]'
      } w-full flex flex-col ${
        isDark ? 'bg-[#0B1120]' : 'bg-[#E9EDF2]'
      } select-none`}
    >
      {/* ==================== 상단 엔터프라이즈 액션바 ==================== */}
      <header
        style={embeddedSplitMode ? { top: 0 } : { top: 'var(--app-header-h, 54px)' }}
        className={`no-print sticky z-30 shrink-0 w-full backdrop-blur-md border-b px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 ${
          isDark
            ? 'bg-[#131C2E]/95 border-white/10 text-slate-100'
            : 'bg-white/95 border-[#E5E8EB] text-[#191F28]'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {/* 시트 전환 세그먼트 (제안서 / 프리드 안내서) */}
          <div
            className={`inline-flex items-center p-0.5 rounded-lg border shrink-0 ${
              isDark
                ? 'bg-[#0B1120] border-white/10'
                : 'bg-[#F2F4F6] border-[#E5E8EB]'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('proposal')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                activeTab === 'proposal'
                  ? isDark
                    ? 'bg-[#60A5FA] text-[#0B1120] shadow-xs'
                    : 'bg-[#191F28] text-white shadow-xs'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-[#4E5968] hover:text-[#191F28]'
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>
                {state.quoteMode === 'hybrid'
                  ? '통합 제안서'
                  : state.quoteMode === 'subscription'
                  ? '구독 제안서'
                  : '구매 제안서'}
              </span>
            </button>

            {state.quoteMode === 'general' && !state.hideHiPreed && (
              <button
                type="button"
                onClick={() => setActiveTab('guide-general')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'guide-general'
                    ? 'bg-[#1B64DA] text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                <BookOpen className="w-3 h-3" />
                <span>Hi프리드</span>
                {generalHiPreedSummary.totalAccounts > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[11.5px]">
                    {generalHiPreedSummary.totalAccounts}
                  </span>
                )}
              </button>
            )}

            {state.quoteMode === 'subscription' && !state.hideSubPreed && (
              <button
                type="button"
                onClick={() => setActiveTab('guide-sub')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'guide-sub'
                    ? 'bg-[#1B64DA] text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                <BookOpen className="w-3 h-3" />
                <span>Hi구독플러스</span>
                {hiSummary.totalAccounts > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[11.5px]">
                    {hiSummary.totalAccounts}
                  </span>
                )}
              </button>
            )}

            {state.quoteMode === 'hybrid' && (
              <>
                {!state.hideHiPreed && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('guide-general')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                      activeTab === 'guide-general'
                        ? 'bg-[#1B64DA] text-white shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-white'
                        : 'text-[#4E5968] hover:text-[#191F28]'
                    }`}
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Hi프리드</span>
                  </button>
                )}
                {!state.hideSubPreed && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('guide-sub')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                      activeTab === 'guide-sub'
                        ? 'bg-[#1B64DA] text-white shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-white'
                        : 'text-[#4E5968] hover:text-[#191F28]'
                    }`}
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Hi구독플러스</span>
                  </button>
                )}
              </>
            )}
          </div>

          {!embeddedSplitMode && (
            <>
              {allPlans.length >= 2 && (
                <>
                  <div
                    className={`inline-flex flex-wrap items-center p-0.5 rounded-lg border shrink-0 ${
                      isDark
                        ? 'bg-[#0B1120] border-white/10'
                        : 'bg-[#F2F4F6] border-[#E5E8EB]'
                    }`}
                  >
                    {allPlans.map((pEntry) => {
                      const pTheme = getPlanVisualTheme(pEntry.planNum);
                      const isSel = activePlan === pEntry.planNum;
                      return (
                        <button
                          key={pEntry.planNum}
                          type="button"
                          onClick={() => handleSwitchGeneralPlan(pEntry.planNum)}
                          style={
                            isSel
                              ? { backgroundColor: pTheme.accentHex, color: '#FFFFFF' }
                              : undefined
                          }
                          className={`px-2.5 py-1 rounded-md font-extrabold text-xs tabular-nums transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                            isSel
                              ? 'shadow-xs'
                              : isDark
                              ? 'text-slate-300 hover:text-white'
                              : 'text-[#4E5968] hover:text-[#191F28]'
                          }`}
                        >
                          {!isSel && (
                            <span
                              style={{ backgroundColor: pTheme.accentHex }}
                              className="w-2 h-2 rounded-full shrink-0"
                            />
                          )}
                          <span>{formatPlanBadgePrice(pEntry.planNum)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleConfirmSinglePlanInPreview}
                    title="현재 보고 있는 안만 남기고 나머지 비교안을 정리해 단독 1안으로 확정합니다"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white text-[11.5px] font-extrabold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3 h-3" />
                    <span>{activePlan}안 확정</span>
                  </button>
                </>
              )}

              {(state.quoteMode === 'general' || state.quoteMode === 'hybrid') && (
                <button
                  type="button"
                  onClick={handleToggleHideHiPreed}
                  title="현재 보고 있는 안의 일반 하이프리드 영역 표시/숨김"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                    state.hideHiPreed
                      ? 'bg-[#191F28] border-[#191F28] text-white dark:bg-blue-600 dark:border-blue-500'
                      : isDark
                      ? 'bg-[#1E293B] border-white/10 text-slate-300 hover:text-white'
                      : 'bg-white border-[#E5E8EB] text-[#4E5968] hover:text-[#191F28]'
                  }`}
                >
                  {state.hideHiPreed ? (
                    <EyeOff className="w-3 h-3 text-white" />
                  ) : (
                    <Eye className="w-3 h-3 text-[#1B64DA]" />
                  )}
                  <span>{state.hideHiPreed ? '프리드 숨김중' : '프리드 표시'}</span>
                </button>
              )}

              {(state.quoteMode === 'subscription' || state.quoteMode === 'hybrid') && (
                <button
                  type="button"
                  onClick={handleToggleHideSubPreed}
                  title="현재 보고 있는 안의 구독프리드 영역 표시/숨김"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                    state.hideSubPreed
                      ? 'bg-[#191F28] border-[#191F28] text-white dark:bg-blue-600 dark:border-blue-500'
                      : isDark
                      ? 'bg-[#1E293B] border-white/10 text-slate-300 hover:text-white'
                      : 'bg-white border-[#E5E8EB] text-[#4E5968] hover:text-[#191F28]'
                  }`}
                >
                  {state.hideSubPreed ? (
                    <EyeOff className="w-3 h-3 text-white" />
                  ) : (
                    <Eye className="w-3 h-3 text-[#1B64DA]" />
                  )}
                  <span>{state.hideSubPreed ? '구독프리드 숨김중' : '구독프리드 표시'}</span>
                </button>
              )}

              <PreviewModeComparisonBar
                state={state}
                onChange={onChange}
                onSwitchMode={onSwitchMode}
                onEnsureProposalTab={() => setActiveTab('proposal')}
              />
            </>
          )}

          {isMobilePhone && !embeddedSplitMode && (
            <button
              type="button"
              onClick={() => setMobileReadableMode((v) => !v)}
              className={`sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg font-extrabold text-[11.5px] border transition cursor-pointer whitespace-nowrap shrink-0 ${
                mobileReadableMode
                  ? 'bg-[#EFF6FF] text-[#1B64DA] border-[#BFDBFE]'
                  : isDark
                  ? 'bg-[#1E293B] text-slate-300 border-white/10'
                  : 'bg-white text-[#4E5968] border-[#E5E8EB]'
              }`}
            >
              <span>{mobileReadableMode ? '모바일 스토리뷰' : 'A4 인쇄비율'}</span>
            </button>
          )}
        </div>

        {/* 우측 발송 · 저장 · 인쇄 액션 그룹 */}
        <div
          className={`grid ${
            onOpenSaveToCrm && !embeddedSplitMode ? 'grid-cols-3' : 'grid-cols-2'
          } sm:flex items-center gap-1.5 shrink-0 w-full sm:w-auto`}
        >
          {/* 고객 공유 링크 CTA */}
          <div className="relative">
            <button
              ref={shareMenuBtnRef}
              type="button"
              onClick={() => {
                setIsSavePrintOpen(false);
                setIsShareMenuOpen((v) => !v);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-extrabold text-xs shadow-xs transition cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>고객 공유 링크</span>
              <ChevronDown className="w-3 h-3 opacity-85" />
            </button>

            <ViewportSafePopover
              isOpen={isShareMenuOpen}
              onClose={() => setIsShareMenuOpen(false)}
              anchorRef={shareMenuBtnRef}
              preferredWidth={320}
              align="end"
              mobileFullWidth
              className={`rounded-2xl border shadow-2xl p-3 space-y-2 ${
                isDark
                  ? 'bg-[#131C2E] text-slate-100 border-white/15'
                  : 'bg-white text-[#191F28] border-[#D1D6DB]'
              }`}
            >
              <div
                className={`px-1 pb-2 flex items-center justify-between border-b ${
                  isDark ? 'border-white/10' : 'border-[#E5E8EB]'
                }`}
              >
                <span
                  className={`text-xs font-black ${
                    isDark ? 'text-slate-100' : 'text-[#191F28]'
                  }`}
                >
                  고객 전용 스토리 뷰어 링크 발송
                </span>
                <button
                  type="button"
                  onClick={() => setIsShareMenuOpen(false)}
                  className="text-[#8B95A1] hover:text-[#191F28] dark:hover:text-white text-xs font-bold px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsShareMenuOpen(false);
                  setShareInitialMasked(true);
                  setShareInitialLock(false);
                  setIsShareLinkOpen(true);
                }}
                className="w-full text-left px-3.5 py-3 rounded-xl bg-[#191F28] dark:bg-[#1E293B] hover:bg-[#262F3D] dark:hover:bg-[#273549] text-white transition flex items-start gap-2.5 cursor-pointer"
              >
                <Lock className="w-4 h-4 text-[#FF6B78] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black flex items-center gap-1.5 flex-wrap">
                    <span>모델가림 보안 링크 발송</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#E60012] text-white text-[11.5px] font-extrabold">
                      타점 비교방지
                    </span>
                  </div>
                  <div className="text-[11.5px] text-slate-300 font-medium mt-0.5 break-keep leading-snug">
                    모델코드 앞 3자리만 공개하고 뒷자리는 *** 처리해 전송
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsShareMenuOpen(false);
                  setShareInitialMasked(false);
                  setShareInitialLock(false);
                  setIsShareLinkOpen(true);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-start gap-2.5 cursor-pointer ${
                  isDark
                    ? 'bg-[#0B1120] hover:bg-slate-800 border-white/10 text-slate-100'
                    : 'bg-[#F8FAFC] hover:bg-[#EFF6FF] border-[#E5E8EB] text-[#191F28]'
                }`}
              >
                <FileText className="w-4 h-4 text-[#1B64DA] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black break-keep">
                    전체 모델명 공개 링크 발송
                  </div>
                  <div
                    className={`text-[11.5px] font-medium mt-0.5 break-keep leading-snug ${
                      isDark ? 'text-slate-400' : 'text-[#4E5968]'
                    }`}
                  >
                    원본 모델코드 전체를 그대로 포함해 전송
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsShareMenuOpen(false);
                  setShareInitialMasked(false);
                  setShareInitialLock(true);
                  setIsShareLinkOpen(true);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border-2 transition flex items-start gap-2.5 cursor-pointer ${
                  isDark
                    ? 'bg-blue-950/40 hover:bg-blue-950/60 border-blue-500/50 text-slate-100'
                    : 'bg-[#EFF6FF] hover:bg-[#DBEAFE] border-[#1D4ED8] text-[#191F28]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-black flex items-center gap-1.5 flex-wrap">
                    <span>확정 견적 조건잠금 링크 발송</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[10.5px] font-extrabold">
                      변경블럭
                    </span>
                  </div>
                  <div
                    className={`text-[11px] font-medium mt-0.5 break-keep leading-snug ${
                      isDark ? 'text-slate-300' : 'text-[#374151]'
                    }`}
                  >
                    고객 뷰어에서 카드 사용금액·프리드 갯수 변경 차단
                  </div>
                </div>
              </button>
            </ViewportSafePopover>
          </div>

          {onOpenSaveToCrm && !embeddedSplitMode && (
            <button
              type="button"
              onClick={onOpenSaveToCrm}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg font-extrabold text-xs border transition cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'bg-[#1E293B] border-white/10 text-slate-100 hover:bg-[#273549]'
                  : 'bg-white border-[#D1D6DB] text-[#191F28] hover:bg-[#F2F4F6]'
              }`}
            >
              <Save className="w-3.5 h-3.5 text-[#1B64DA]" />
              <span>고객저장</span>
            </button>
          )}

          {/* 저장 · 인쇄 드롭다운 */}
          <div className="relative">
            <button
              ref={savePrintBtnRef}
              type="button"
              onClick={() => {
                setIsShareMenuOpen(false);
                setIsSavePrintOpen((v) => !v);
              }}
              disabled={isExporting}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg font-extrabold text-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                isDark
                  ? 'bg-white text-[#191F28] hover:bg-slate-200'
                  : 'bg-[#191F28] text-white hover:bg-[#262F3D]'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isExporting
                  ? exportingMode === 'masked'
                    ? '가림 저장중...'
                    : '이미지 저장중...'
                  : '저장 · 인쇄'}
              </span>
              {!isGuideTab && isModelMasked && (
                <span className="px-1.5 py-0.2 rounded bg-[#E60012] text-white text-[11.5px] font-black">
                  가림ON
                </span>
              )}
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>

            <ViewportSafePopover
              isOpen={isSavePrintOpen}
              onClose={() => setIsSavePrintOpen(false)}
              anchorRef={savePrintBtnRef}
              preferredWidth={320}
              align="end"
              mobileFullWidth
              className={`rounded-2xl border shadow-2xl p-3 space-y-1.5 ${
                isDark
                  ? 'bg-[#131C2E] text-slate-100 border-white/15'
                  : 'bg-white text-[#191F28] border-[#D1D6DB]'
              }`}
            >
              <div
                className={`px-1 pb-2 flex items-center justify-between border-b ${
                  isDark ? 'border-white/10' : 'border-[#E5E8EB]'
                }`}
              >
                <span
                  className={`text-xs font-black ${
                    isDark ? 'text-slate-100' : 'text-[#191F28]'
                  }`}
                >
                  제안서 이미지 저장 · A4 인쇄
                </span>
                <button
                  type="button"
                  onClick={() => setIsSavePrintOpen(false)}
                  className="text-[#8B95A1] hover:text-[#191F28] dark:hover:text-white text-xs font-bold px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {!isGuideTab ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(true)}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-[#191F28] dark:bg-[#1E293B] hover:bg-[#262F3D] dark:hover:bg-[#273549] text-white transition flex items-start gap-2.5 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-[#FF6B78] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <span>모델가림 이미지 저장</span>
                        <span className="px-1.5 py-0.2 rounded bg-[#E60012] text-white text-[11.5px] font-extrabold">
                          비교방지
                        </span>
                      </div>
                      <div className="text-[11.5px] text-slate-300 font-medium mt-0.5 break-keep">
                        앞 3자리만 표시하고 뒷자리 *** 마스킹 저장
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadPng(false)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition flex items-center gap-2 text-xs font-extrabold cursor-pointer ${
                      isDark
                        ? 'bg-[#0B1120] hover:bg-slate-800 border-white/10 text-slate-100'
                        : 'bg-[#F8FAFC] hover:bg-[#EFF6FF] border-[#E5E8EB] text-[#191F28]'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5 text-[#1B64DA] dark:text-[#60A5FA]" />
                    <span>원본 초고화질 이미지 저장 (350DPI)</span>
                  </button>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(true)}
                      className={`px-2.5 py-2 rounded-xl border transition flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer ${
                        isDark
                          ? 'bg-[#1E293B] hover:bg-slate-700 border-white/10 text-slate-100'
                          : 'bg-[#FFF1F2] hover:bg-[#FFE4E6] border-[#FECDD3] text-[#E60012]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>모델가림 A4 PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(false)}
                      className={`px-2.5 py-2 rounded-xl border transition flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer ${
                        isDark
                          ? 'bg-[#1E293B] hover:bg-slate-700 border-white/10 text-slate-100'
                          : 'bg-[#EFF6FF] hover:bg-[#DBEAFE] border-[#BFDBFE] text-[#1D4ED8]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>원본 A4 PDF</span>
                    </button>
                  </div>

                  <div
                    className={`border-t my-1 ${
                      isDark ? 'border-white/10' : 'border-[#E5E8EB]'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => handlePrint(true)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition flex items-center gap-2 text-xs font-extrabold cursor-pointer ${
                      isDark
                        ? 'bg-[#0B1120] hover:bg-slate-800 border-white/10 text-slate-100'
                        : 'bg-[#F8FAFC] hover:bg-[#FFF1F2] border-[#E5E8EB] text-[#191F28]'
                    }`}
                  >
                    <Printer className="w-3.5 h-3.5 text-[#E60012] dark:text-[#FF3B47]" />
                    <span>모델가림 상태로 인쇄 (앞 3자리만)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrint(false)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition flex items-center gap-2 text-xs font-extrabold cursor-pointer ${
                      isDark
                        ? 'bg-[#0B1120] hover:bg-slate-800 border-white/10 text-slate-100'
                        : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] border-[#E5E8EB] text-[#191F28]'
                    }`}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>원본 제안서 인쇄 (전체 모델명)</span>
                  </button>

                  <div
                    className={`border-t my-1 ${
                      isDark ? 'border-white/10' : 'border-[#E5E8EB]'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => setIsModelMasked((v) => !v)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${
                      isModelMasked
                        ? 'bg-[#FFF1F2] dark:bg-rose-500/15 border-[#FECDD3] dark:border-rose-500/30 text-[#E60012] dark:text-rose-300'
                        : isDark
                        ? 'bg-[#0B1120] border-white/10 text-slate-300 hover:bg-slate-800'
                        : 'bg-white border-[#E5E8EB] text-[#4E5968] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {isModelMasked ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>화면 미리보기 모델가림</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11.5px] font-black ${
                        isModelMasked
                          ? 'bg-[#E60012] text-white'
                          : isDark
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-[#E5E8EB] text-[#4E5968]'
                      }`}
                    >
                      {isModelMasked ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(false)}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-[#191F28] hover:bg-[#262F3D] text-white text-xs font-black flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>안내서 초고화질 이미지 저장 (350DPI)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(false)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-black flex items-center gap-2 cursor-pointer ${
                      isDark
                        ? 'bg-[#1E293B] hover:bg-slate-700 border-white/10 text-slate-100'
                        : 'bg-[#EFF6FF] hover:bg-[#DBEAFE] border-[#BFDBFE] text-[#1D4ED8]'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>안내서 고화질 A4 PDF 저장</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrint()}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-black flex items-center gap-2 cursor-pointer ${
                      isDark
                        ? 'bg-[#0B1120] hover:bg-slate-800 border-white/10 text-slate-100'
                        : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] border-[#E5E8EB] text-[#191F28]'
                    }`}
                  >
                    <Printer className="w-4 h-4 text-[#E60012]" />
                    <span>안내서 A4 인쇄</span>
                  </button>
                </>
              )}
            </ViewportSafePopover>
          </div>
        </div>
      </header>

      {/* ==================== 복수 구매방식 × 다중 설계안 비교 탭 전환 바 ==================== */}
      {activeCompareModes.length >= 2 && activeTab === 'proposal' && (
        <div className="no-print w-full max-w-[920px] mx-auto px-2.5 sm:px-4 pt-3">
          <MultiModeTabSwitcherBanner
            state={state}
            onSelectMode={(m) => {
              if (onSwitchMode) {
                onSwitchMode(m);
              } else {
                onChange((prev) => switchQuoteModeInState(prev, m));
              }
            }}
            onSelectModeAndPlan={(m, pNum) => {
              if (state.quoteMode === m) {
                handleSwitchGeneralPlan(pNum);
              } else if (onSwitchMode) {
                onSwitchMode(m);
                setTimeout(() => {
                  onChange((prev) => switchGeneralPlanInState(prev, pNum));
                }, 0);
              } else {
                onChange((prev) =>
                  switchGeneralPlanInState(switchQuoteModeInState(prev, m), pNum)
                );
              }
            }}
            compact
          />
        </div>
      )}

      {/* ==================== 중앙 2D Auto-Fit 뷰포트 ==================== */}
      <div
        ref={viewportRef}
        data-scroll-container="true"
        className="print-stage flex-1 min-h-0 w-full flex items-start justify-center overflow-x-hidden overflow-y-auto p-2 sm:p-4"
      >
        <div
          style={
            useMobileFluid || isPrinting
              ? { width: '100%', height: 'auto' }
              : {
                  width: `${Math.round(920 * scale)}px`,
                  height: `${Math.round(sheetH * scale)}px`,
                }
          }
          className={`sheet-scale-wrapper relative shrink-0 ${
            useMobileFluid || isPrinting ? 'w-full overflow-visible' : 'overflow-hidden'
          }`}
        >
          {/* ===================================================================== */}
          {/* TAB 1: 고객 맞춤 스토리 제안서 (#sheet-proposal) */}
          {/* ===================================================================== */}
          {activeTab === 'proposal' && (
            <div
              id="sheet-proposal"
              ref={proposalSheetRef}
              style={
                useMobileFluid || isPrinting
                  ? { width: '100%', minWidth: 0, height: 'auto', transform: 'none' }
                  : {
                      width: '920px',
                      minWidth: '920px',
                      height: 'auto',
                      transform: `scale(${scale})`,
                      transformOrigin: 'top left',
                    }
              }
              className={`@container print-sheet shrink-0 bg-white rounded-[3px] shadow-[0_6px_28px_rgba(15,23,42,0.08)] border border-[#CBD5E1] overflow-hidden p-4 sm:p-6 lg:p-8 space-y-5 text-[#111827] ${
                useMobileFluid ? 'mobile-fluid-sheet' : ''
              }`}
            >
              {/* -------------------- CASE A: 일반구매 단독 A4 공식 견적서 -------------------- */}
              {state.quoteMode === 'general' && (
                <div className="space-y-5">
                  <div className="border-b-2 border-[#111827] pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-black tracking-widest text-[#111827] uppercase whitespace-nowrap">
                          LOTTE HIMART
                        </span>
                        <span className="text-xs font-bold text-[#4B5563] break-keep">
                          {isLottePlanQuote
                            ? previewShortBranch
                              ? `${previewShortBranch} 롯데 플랜 공식 견적 제안서`
                              : '롯데 플랜 공식 견적 제안서'
                            : previewShortBranch
                            ? `${previewShortBranch} 공식 견적 제안서`
                            : '공식 맞춤 견적 제안서'}
                        </span>
                        {hasBothPlans && (
                          <span
                            style={{ backgroundColor: getPlanVisualTheme(activePlan).accentHex }}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] text-white text-[11px] font-black tracking-tight shadow-2xs whitespace-nowrap"
                          >
                            제안 {activePlan}안
                          </span>
                        )}
                        {activeCustomer && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] border border-[#D1D5DB] text-[#111827] text-[11px] font-bold break-keep max-w-full">
                            <User className="w-3 h-3 shrink-0" />
                            <span>{activeCustomer.name} 고객님 귀하</span>
                          </span>
                        )}
                      </div>
                      <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] break-keep leading-tight">
                        {generalHeaderTitle}
                      </h1>
                    </div>
                    <div className="flex flex-col @min-[580px]:items-end gap-1 max-w-full @min-[580px]:text-right">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] text-xs font-bold text-[#111827] break-keep max-w-full self-start @min-[580px]:self-end">
                        <CreditCard className="w-3.5 h-3.5 text-[#374151] shrink-0" />
                        <span>
                          {isLottePlanQuote
                            ? lottePlanMeta.isPlanApplied
                              ? `롯데 플랜 (월 ${lottePlanMeta.spendManwon}만 × ${lottePlanMeta.months}M · ${
                                  lottePlanMeta.cardUsageMode === 'no_card' ? '미사용' : '사용'
                                }${
                                  lottePlanMeta.installmentMonths >= 2
                                    ? ` · ${lottePlanMeta.installmentMonths}개월 할부`
                                    : ''
                                })`
                              : `롯데 플랜 카드${
                                  lottePlanMeta.installmentMonths >= 2
                                    ? ` (${lottePlanMeta.installmentMonths}개월 할부)`
                                    : ''
                                }`
                            : state.generalCardType === '미정' || state.generalCardType === '일반카드'
                            ? '제휴카드 미적용'
                            : state.generalCardType}
                        </span>
                      </span>
                      <span className="text-[11px] font-medium text-[#6B7280] font-mono tabular-nums">
                        발행일 {todayText}
                      </span>
                    </div>
                  </div>

                  {/* A4 원페이지 상단 요약표 */}
                  {isLottePlanQuote ? (
                    <>
                      <LottePlanTopThreeStageBanner state={state} useMobileFluid={useMobileFluid} />
                      {!state.hideSubPreed && (
                        <PreedPromotionTriggerBanner
                          variant="woongjin"
                          currentCounts={lottePlanMeta.woongjinCounts}
                          supportPeriodMonths={36}
                          maxSelectableCount={MAX_FREED_ACCOUNTS}
                          onSelectCounts={handleApplyWoongjinPromo}
                          lottePlanContext={{
                            isPlanApplied: lottePlanMeta.isPlanApplied,
                            spendManwon: lottePlanMeta.spendManwon,
                            cardUsageMode: lottePlanMeta.cardUsageMode,
                          }}
                        />
                      )}
                    </>
                  ) : (
                  <section className="border-y-2 border-[#111827] bg-white">
                    <div
                      className={`grid ${
                        useMobileFluid
                          ? 'grid-cols-1 @min-[580px]:grid-cols-3 mobile-keep-grid'
                          : 'grid-cols-3 mobile-keep-grid'
                      } divide-y @min-[580px]:divide-y-0 @min-[580px]:divide-x divide-[#E5E7EB]`}
                    >
                      <div className="p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden bg-white">
                        <span className="text-[11.5px] font-bold text-[#4B5563] break-keep">
                          ① 당일 카드 실결제가
                        </span>
                        <div className="mt-1.5">
                          <div
                            className={`${
                              Math.abs(generalSummary.payPrice) >= 10_000_000
                                ? 'text-lg @min-[740px]:text-[1.32rem] tracking-tighter'
                                : 'text-lg @min-[740px]:text-2xl tracking-tight'
                            } font-extrabold text-[#0F172A] font-mono tabular-nums break-keep leading-tight`}
                          >
                            <SpringNumberFlow value={generalSummary.payPrice} suffix="원" />
                          </div>
                          <div className="text-[11px] font-medium text-[#6B7280] mt-1 font-mono tabular-nums break-keep leading-snug">
                            {generalSummary.totalStep1InstantDiscount + generalSummary.hiFreedSupport > 0
                              ? `기준가 ${generalSummary.sum.toLocaleString()}원 − 할인 ${(generalSummary.totalStep1InstantDiscount + generalSummary.hiFreedSupport).toLocaleString()}원`
                              : `제품 합계 ${generalSummary.sum.toLocaleString()}원`}
                          </div>
                        </div>
                      </div>

                      <div className="p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden bg-white">
                        <span className="text-[11.5px] font-bold text-[#4B5563] break-keep">
                          ② 사후 캐시백 · 적립
                        </span>
                        <div className="mt-1.5">
                          <div
                            className={`${
                              step2RefundAmount >= 10_000_000
                                ? 'text-lg @min-[740px]:text-[1.32rem] tracking-tighter'
                                : 'text-lg @min-[740px]:text-2xl tracking-tight'
                            } font-extrabold text-[#111827] font-mono tabular-nums break-keep leading-tight`}
                          >
                            {step2RefundAmount > 0
                              ? `-${step2RefundAmount.toLocaleString()}원`
                              : '0원'}
                          </div>
                          <div className="text-[11px] font-medium text-[#6B7280] mt-1 break-keep leading-snug">
                            {step2RefundAmount > 0
                              ? '결제 후 캐시백 · 포인트 환급'
                              : '현장 즉시 차감 적용'}
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#F8FAFC] p-3 sm:p-3.5 flex flex-col justify-between min-w-0 overflow-hidden">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="text-[11.5px] font-black text-[#111827] break-keep">
                            ③ 최종 혜택가
                          </span>
                          {generalSummary.totalDiscountAndBenefit > 0 && (
                            <span className="text-[10.5px] font-bold text-[#4B5563] font-mono tabular-nums break-keep">
                              총 -{generalSummary.totalDiscountAndBenefit.toLocaleString()}원 혜택
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5">
                          <div
                            className={`${
                              Math.abs(generalSummary.rawNet) >= 10_000_000
                                ? 'text-xl @min-[740px]:text-[1.5rem] tracking-tighter'
                                : 'text-xl @min-[740px]:text-[26px] tracking-tight'
                            } font-black text-[#E60012] font-mono tabular-nums break-keep leading-tight`}
                          >
                            <SpringNumberFlow value={generalSummary.rawNet} suffix="원" />
                          </div>
                          <div className="text-[11px] font-medium text-[#4B5563] mt-1 break-keep leading-snug">
                            당일 실결제가 − 사후 환급 반영
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                  )}

                  {/* STEP 1: 품목 모델명 기본 숨김 + 팝업 버튼 */}
                  <ProposalGeneralItemsPopupCard
                    items={generalSummary.displayItems}
                    totalSum={generalSummary.sum}
                    finalNetTotal={generalSummary.rawNet}
                    showOnlinePriceComparison={Boolean(state.showOnlinePriceComparison)}
                    fmtCat={fmtCat}
                    fmtModel={fmtModel}
                    stepBadge="STEP 1"
                    hideFooterSumRow
                  />

                  {isLottePlanQuote ? (
                    <>
                      <LottePlanStoryWaterfallCard planData={state} stepBadge="STEP 2" />
                      <LottePlanMonthlyFlowSheetBox simState={state} payPrice={generalSummary.payPrice} />
                      <div className="rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] p-3 space-y-2 text-xs">
                        <div className="flex items-center gap-1.5 font-extrabold text-[#111827]">
                          <Info className="w-4 h-4 text-[#374151] shrink-0" />
                          <span>롯데 플랜 카드 정산 안내</span>
                        </div>
                        <div className="grid grid-cols-1 @min-[580px]:grid-cols-2 gap-2">
                          <div className="p-2 rounded-[4px] bg-white border border-[#E5E7EB] break-keep">
                            <CheckCircle2 className="w-3.5 h-3.5 inline text-[#374151] mr-1" />
                            캐시백: <strong>결제일 익월 말일</strong> 입금
                          </div>
                          <div className="p-2 rounded-[4px] bg-white border border-[#E5E7EB] break-keep">
                            <CheckCircle2 className="w-3.5 h-3.5 inline text-[#374151] mr-1" />
                            롤라머니: <strong>결제 1주 내</strong> 적립 (현금교환)
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <GeneralPriceWaterfallCard planData={state} stepBadge="STEP 2" accentTone="crimson" />
                  )}

                  {!state.hideHiPreed && generalHiPreedSummary.totalAccounts > 0 && (
                    <div className="rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-[#111827] break-keep">
                        <ShieldCheck className="w-4 h-4 text-[#374151] shrink-0" />
                        <span>
                          ↳ [위 선지원금 조건] {generalHiPreedSummary.comboLabel || 'Hi프리드'} · 1~150회 별도 납입 후 만기 시 원금{' '}
                          <strong className="font-black text-[#E60012] font-mono tabular-nums whitespace-nowrap">
                            {generalHiPreedSummary.totalMaturityRefund.toLocaleString()}원 100% 환급
                          </strong>{' '}
                          (미이용 시)
                        </span>
                      </span>
                      <span className="text-[11.5px] font-bold text-[#111827] font-mono tabular-nums break-keep">
                        별도 납입 월 {generalHiPreedSummary.totalMonthlyDeposit.toLocaleString()}원
                      </span>
                    </div>
                  )}

                  <PreedSafetyGuideBox
                    hasHiPlus={false}
                    hasGeneralHiPreed={!state.hideHiPreed && generalHiPreedSummary.totalAccounts > 0}
                    hasWoongjinPlanFreed={isLottePlanQuote && lottePlanMeta.woongjinTotalAccounts > 0}
                  />

                  <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#6B7280]">
                    <span>{previewFullStoreName} 공식 견적 제안서</span>
                    <span>상담일 기준 프로모션 · 카드사 정책에 따라 변동 가능</span>
                  </div>
                </div>
              )}

              <ProposalPreviewSubAndHybrid
                onApplyHiPlusPromo={handleApplyHiPlusPromo}
                onOpenSubGuide={() => setActiveTab('guide-sub')}
                activeCustomer={activeCustomer}
                generalHiPreedSummary={generalHiPreedSummary}
                activePlan={activePlan}
                cardMonthlyDiscount={cardMonthlyDiscount}
                currentCard={currentCard}
                currentCardTier={currentCardTier}
                finalMonthlyFee={finalMonthlyFee}
                finalTotal60Fee={finalTotal60Fee}
                fmtCat={fmtCat}
                fmtModel={fmtModel}
                generalSummary={generalSummary}
                hasBothPlans={hasBothPlans}
                hiPlusMonthlySupport={hiPlusMonthlySupport}
                hybridCombinedNetTotal={hybridCombinedNetTotal}
                hybridTotalDiscountAndSupport={hybridTotalDiscountAndSupport}
                periodLabel={periodLabel}
                representativePeriod={representativePeriod}
                state={state}
                subCardBenefitLabel={subCardBenefitLabel}
                subCashbackDetailParts={subCashbackDetailParts}
                subFormulaText={subFormulaText}
                subHeaderTitle={subHeaderTitle}
                subSummary={subSummary}
                totalBaseMonthly={totalBaseMonthly}
                totalPrincipal={totalPrincipal}
                useMobileFluid={useMobileFluid}
              />
            </div>
          )}

          <ProposalPreviewFreedGuide
            activeTab={activeTab}
            guideGeneralSummary={guideGeneralSummary}
            guideHiSummary={guideHiSummary}
            guideSheetRef={guideSheetRef}
            isGuideTab={isGuideTab}
            isPrinting={isPrinting}
            representativePeriod={subSummary.effectiveHiPlusPeriod || representativePeriod}
            scale={scale}
            useMobileFluid={useMobileFluid}
          />
        </div>
      </div>

      <ShareQuoteLinkModal
        isOpen={isShareLinkOpen}
        onClose={() => setIsShareLinkOpen(false)}
        state={state}
        onUpdateState={onChange}
        customerName={activeCustomer?.name || ''}
        customerPhone={activeCustomer?.phone || ''}
        initialMaskModels={shareInitialMasked}
        initialLockModification={shareInitialLock}
        isDark={isDark}
      />
    </div>
  );
};
