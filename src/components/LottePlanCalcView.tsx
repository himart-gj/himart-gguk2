import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Columns2,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Info,
  Link2,
  ListOrdered,
  Loader2,
  Lock,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import {
  exportNodeToHighDpiA4Pdf,
  HIGH_DPI_PIXEL_RATIO,
  waitForPrintFontsAndPaint,
} from '../utils/highDpiPrintExport';
import {
  buildProposalStateFromLottePlan,
  calculateGeneralPurchaseSummary,
  calculateLottePlanBillingBreakdown,
  calculateLottePlanInstallmentSchedule,
  calculateWoongjinPlanFreedSummary,
  GeneralExtraBenefitItem,
  GeneralExtraBenefitType,
  GeneralPlanData,
  getRecommendedWoongjinCountsForSpend,
  HiPlusCounts,
  HiPlusKey,
  LOTTE_PLAN_INSTALLMENT_OPTIONS,
  LOTTE_PLAN_TIER_MATRIX,
  LottePlanCardUsageMode,
  LottePlanInstallmentMonths,
  MAX_FREED_ACCOUNTS,
  normalizeLottePlanInstallmentMonths,
  MAX_QUOTE_PLANS,
  ProposalState,
  WOONGJIN_PLAN_FREED_PLANS,
} from '../types/proposal';
import { scrollToTopInstant } from '../utils/mobileQaRuntime';
import {
  maskEmbeddedModelInCategory,
  maskModelCodeAfter3,
} from '../utils/modelMasker';
import {
  CONSULTANT_PROFILE_UPDATED_EVENT,
  getEffectiveStoreDisplayName,
  getShortBranchLabel,
} from '../utils/shareQuoteCodec';
import {
  getStoredGeminiApiKey,
  hasSharedFriendGeminiKey,
  inferCategoryFromModelCode,
  parseGeneralImageWithFallback,
  SHARED_GEMINI_KEY_UPDATED_EVENT,
  syncEphemeralSharedGeminiKey,
} from '../utils/aiImageParser';
import { ViewportSafePopover } from './ui/ViewportSafePopover';
import { FormattedMoneyInput } from './FormattedMoneyInput';
import {
  StaffItemCatalogQuickRow,
  StaffOnlineComparisonControlBar,
} from './StaffOnlinePriceAndSpecControls';
import { ShareQuoteLinkModal } from './ShareQuoteLinkModal';
import { ProposalPreviewFreedGuide } from './ProposalPreviewFreedGuide';
import { ProposalGeneralItemsPopupCard } from './ProposalItemsPopupModal';
import { PreedPromotionTriggerBanner } from './PreedPromotionPopupModal';
import { PreedSafetyGuideBox } from './ProposalComplianceBlocks';
import {
  LottePlanInstallmentPopupModal,
  LottePlanMonthlyFlowSheetBox,
  LottePlanStoryWaterfallCard,
  LottePlanTopThreeStageBanner,
} from './LottePlanWoongjinBlocks';
import { SaveToCrmModal } from '../crm/components/SaveToCrmModal';

interface LottePlanCalcViewProps {
  onBackToHome: () => void;
  backLabel?: string;
}

export interface LotteItem {
  id: string;
  category: string;
  modelName: string;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
  keySpecs?: string[];
  onlineLowestPrice?: number;
  visualKind?: import('../types/proposal').ProductVisualKind;
}

type PlanSpendTarget = 70 | 120 | 200;
type PlanMonths = 12 | 24 | 36;
type StageMode = 'input' | 'preview' | 'split';

export interface LottePlanDraft {
  id: string;
  items: LotteItem[];
  instantDiscount: number;
  earnedPoints: number;
  lpointUsed: number;
  extraCashback: number;
  customBenefits: GeneralExtraBenefitItem[];
  useBaseCashback40k: boolean;
  useBillingDiscount5p: boolean;
  useLolaMoney3p: boolean;
  installmentMonths: LottePlanInstallmentMonths;
  isPlanServiceApplied: boolean;
  selectedSpend: PlanSpendTarget;
  selectedMonths: PlanMonths;
  cardUsageMode: LottePlanCardUsageMode;
  woongjinCounts: HiPlusCounts;
  hideWoongjinFreed: boolean;
  showOnlinePriceComparison?: boolean;
}

const QUOTE_SPLIT_PCT_KEY = 'himart_quote_split_pct_v1';
const LOTTE_PLAN_DRAFTS_SESSION_KEY = 'himart_lotte_plan_drafts_v109';
const DEFAULT_QUOTE_SPLIT_PCT = 44;
const SHEET_WIDTH = 920;

const EMPTY_WOONGJIN_COUNTS: HiPlusCounts = {
  hi72: 0,
  hi90: 0,
  hi108: 0,
};

function createEmptyLotteItem(): LotteItem {
  return {
    id: `lotte-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: '',
    modelName: '',
    quantity: 1,
    unitPrice: 0,
  };
}

export function createDefaultLottePlanDraft(): LottePlanDraft {
  return {
    id: `lotte-draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    items: [createEmptyLotteItem()],
    instantDiscount: 0,
    earnedPoints: 0,
    lpointUsed: 0,
    extraCashback: 0,
    customBenefits: [],
    useBaseCashback40k: true,
    useBillingDiscount5p: true,
    useLolaMoney3p: true,
    installmentMonths: 1,
    isPlanServiceApplied: true,
    selectedSpend: 120,
    selectedMonths: 24,
    cardUsageMode: 'use_card',
    woongjinCounts: { ...EMPTY_WOONGJIN_COUNTS },
    hideWoongjinFreed: false,
  };
}

function loadSavedQuoteSplitPct(): number {
  if (typeof window === 'undefined') return DEFAULT_QUOTE_SPLIT_PCT;
  try {
    const raw = Number(localStorage.getItem(QUOTE_SPLIT_PCT_KEY));
    if (Number.isFinite(raw) && raw >= 24 && raw <= 68) {
      return Math.round(raw * 10) / 10;
    }
  } catch {
    // ignore
  }
  return DEFAULT_QUOTE_SPLIT_PCT;
}

function loadInitialLotteDrafts(): {
  plans: LottePlanDraft[];
  activeIdx: number;
} {
  if (typeof window === 'undefined') {
    return { plans: [createDefaultLottePlanDraft()], activeIdx: 0 };
  }
  try {
    const raw = sessionStorage.getItem(LOTTE_PLAN_DRAFTS_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.plans) && parsed.plans.length > 0) {
        const safePlans: LottePlanDraft[] = parsed.plans
          .slice(0, MAX_QUOTE_PLANS)
          .map((p: any) => ({
            ...createDefaultLottePlanDraft(),
            ...p,
            items:
              Array.isArray(p?.items) && p.items.length > 0
                ? p.items
                : [createEmptyLotteItem()],
            installmentMonths: normalizeLottePlanInstallmentMonths(
              p?.installmentMonths
            ),
            customBenefits: Array.isArray(p?.customBenefits)
              ? p.customBenefits
              : [],
            woongjinCounts: {
              hi72: Math.max(0, Number(p?.woongjinCounts?.hi72) || 0),
              hi90: Math.max(0, Number(p?.woongjinCounts?.hi90) || 0),
              hi108: Math.max(0, Number(p?.woongjinCounts?.hi108) || 0),
            },
          }));
        const idx = Math.min(
          safePlans.length - 1,
          Math.max(0, Number(parsed.activeIdx) || 0)
        );
        return { plans: safePlans, activeIdx: idx };
      }
    }
  } catch {
    // ignore
  }
  return { plans: [createDefaultLottePlanDraft()], activeIdx: 0 };
}

export function evaluateLottePlanDraft(draft: LottePlanDraft) {
  const totalPrice = draft.items.reduce(
    (acc, it) =>
      acc +
      Math.max(0, Number(it.unitPrice) || 0) *
        Math.max(1, Number(it.quantity) || 1),
    0
  );

  const customInstantItems = (draft.customBenefits || []).filter(
    (b) =>
      b.type === 'discount' &&
      (Number(b.amount) > 0 || (b.description || '').trim() !== '')
  );
  const customEtcItems = (draft.customBenefits || []).filter(
    (b) =>
      b.type === 'etc' &&
      (Number(b.amount) > 0 || (b.description || '').trim() !== '')
  );

  const customInstantSum = customInstantItems.reduce(
    (acc, b) => acc + Math.max(0, Number(b.amount) || 0),
    0
  );
  const customEtcSum = customEtcItems.reduce(
    (acc, b) => acc + Math.max(0, Number(b.amount) || 0),
    0
  );

  const earnedPoints = Math.max(0, Number(draft.earnedPoints) || 0);
  const lpointUsed = Math.max(0, Number(draft.lpointUsed) || 0);
  const remainingPoints = Math.max(0, earnedPoints - lpointUsed);

  const step1Deduction =
    Math.max(0, Number(draft.instantDiscount) || 0) +
    customInstantSum +
    lpointUsed;
  const cardPayAmount = Math.max(0, totalPrice - step1Deduction);

  const eligibleBase40k = cardPayAmount >= 200000 ? 40000 : 0;
  const baseCashback40k = draft.useBaseCashback40k ? eligibleBase40k : 0;

  const rawBilling5p = Math.min(Math.floor(cardPayAmount * 0.05), 50000);
  const billingDiscount5p = draft.useBillingDiscount5p ? rawBilling5p : 0;

  const rawLola3p = Math.min(Math.floor(cardPayAmount * 0.03), 30000);
  const lolaMoney3p = draft.useLolaMoney3p ? rawLola3p : 0;

  const planExtraCashback20k =
    draft.isPlanServiceApplied && cardPayAmount > 0 ? 20000 : 0;

  const effectiveWoongjinCounts = draft.hideWoongjinFreed
    ? EMPTY_WOONGJIN_COUNTS
    : draft.woongjinCounts;

  const billingBreakdown = calculateLottePlanBillingBreakdown({
    cardPayAmount,
    isPlanServiceApplied: draft.isPlanServiceApplied,
    selectedSpend: draft.selectedSpend,
    selectedMonths: draft.selectedMonths,
    cardUsageMode: draft.cardUsageMode,
    woongjinCounts: effectiveWoongjinCounts,
  });

  const planPreDiscount = billingBreakdown.rawPlanPreDiscount;
  const extraCashback = Math.max(0, Number(draft.extraCashback) || 0);

  const installmentMonths = normalizeLottePlanInstallmentMonths(
    draft.installmentMonths
  );
  const installmentSchedule = calculateLottePlanInstallmentSchedule({
    cardPayAmount,
    installmentMonths,
    billingDiscount5p,
    planPreDiscount,
    isPlanServiceApplied: draft.isPlanServiceApplied,
    planTotalMonths: billingBreakdown.effectiveMonths,
    planSpendManwon: billingBreakdown.effectiveSpend,
    planMonthlyCharge: billingBreakdown.scheduledPlanMonthlyCharge,
    cardUsageMode: draft.cardUsageMode,
    woongjinTotalAccounts: billingBreakdown.woongjinSummary.totalAccounts,
  });

  const totalCashbackBenefit =
    baseCashback40k + planExtraCashback20k + extraCashback;
  const totalBillingBenefit =
    billingDiscount5p + billingBreakdown.combinedPlanAndWoongjinBenefit;
  const netCardBillTotal = cardPayAmount - totalBillingBenefit;
  const totalRefundAndPoints =
    totalCashbackBenefit + lolaMoney3p + customEtcSum + remainingPoints;
  const totalPostBenefit = totalBillingBenefit + totalRefundAndPoints;
  const totalAllBenefit = step1Deduction + totalPostBenefit;
  const finalNetPrice = cardPayAmount - totalPostBenefit;

  // 단일 안의 ProposalState 생성 후 customBenefits / earnedPoints 병합
  const baseState = buildProposalStateFromLottePlan({
    items: draft.items,
    instantDiscount: Math.max(0, Number(draft.instantDiscount) || 0),
    lpointUsed,
    extraCashback,
    baseCashback40k,
    planExtraCashback20k,
    billingDiscount5p,
    lolaMoney3p,
    planPreDiscount,
    isPlanServiceApplied: draft.isPlanServiceApplied,
    selectedSpend: draft.selectedSpend,
    selectedMonths: billingBreakdown.effectiveMonths,
    installmentMonths,
    cardUsageMode: draft.cardUsageMode,
    woongjinCounts: effectiveWoongjinCounts,
    hideWoongjinFreed: Boolean(draft.hideWoongjinFreed),
    showOnlinePriceComparison: Boolean(draft.showOnlinePriceComparison),
  });

  const mergedExtraBenefits: GeneralExtraBenefitItem[] = [
    ...customInstantItems,
    ...(baseState.generalPlan1.extraBenefits || []),
    ...customEtcItems,
  ];

  const planData: GeneralPlanData = {
    ...baseState.generalPlan1,
    earnedPoints,
    extraBenefits: mergedExtraBenefits,
    hideSubPreed: Boolean(draft.hideWoongjinFreed),
  };

  return {
    totalPrice,
    step1Deduction,
    cardPayAmount,
    earnedPoints,
    lpointUsed,
    remainingPoints,
    customInstantSum,
    customEtcSum,
    baseCashback40k,
    billingDiscount5p,
    lolaMoney3p,
    planExtraCashback20k,
    matchedTier: billingBreakdown.matchedTier,
    effectiveMonths: billingBreakdown.effectiveMonths,
    planPreDiscount,
    billingBreakdown,
    installmentMonths,
    installmentSchedule,
    netCardBillTotal,
    totalRefundAndPoints,
    totalCashbackBenefit,
    totalBillingBenefit,
    totalPostBenefit,
    totalAllBenefit,
    finalNetPrice,
    planData,
  };
}

function detectDocumentDark(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  return (
    root.classList.contains('dark') ||
    root.getAttribute('data-theme') === 'dark'
  );
}

export const LottePlanCalcView: React.FC<LottePlanCalcViewProps> = ({
  onBackToHome: _onBackToHome,
  backLabel: _backLabel,
}) => {
  const [isDark, setIsDark] = useState<boolean>(() => detectDocumentDark());
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncTheme = () => setIsDark(detectDocumentDark());
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => obs.disconnect();
  }, []);

  // 폴드8 / 태블릿 / PC 3-모드 스테이지 ('input' | 'preview' | 'split')
  const [stageMode, setStageMode] = useState<StageMode>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1180
      ? 'split'
      : 'input'
  );
  const [quoteSplitPct, setQuoteSplitPct] = useState<number>(() =>
    loadSavedQuoteSplitPct()
  );
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const splitGridRef = useRef<HTMLDivElement | null>(null);
  const splitDragRef = useRef<{ startX: number; origPct: number } | null>(null);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 680) {
        setStageMode((prev) => (prev === 'split' ? 'input' : prev));
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const updateQuoteSplitPct = useCallback((nextRaw: number) => {
    const clamped = Math.max(24, Math.min(68, Math.round(nextRaw * 10) / 10));
    setQuoteSplitPct(clamped);
    try {
      localStorage.setItem(QUOTE_SPLIT_PCT_KEY, String(clamped));
    } catch {
      // ignore
    }
  }, []);

  const handleSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    splitDragRef.current = {
      startX: e.clientX,
      origPct: quoteSplitPct,
    };
    setIsDraggingSplit(true);
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = splitDragRef.current;
    const container = splitGridRef.current;
    if (!ds || !container) return;
    const totalW = container.getBoundingClientRect().width;
    if (totalW <= 0) return;
    const deltaPct = ((e.clientX - ds.startX) / totalW) * 100;
    updateQuoteSplitPct(ds.origPct + deltaPct);
  };

  const handleSplitPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!splitDragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    splitDragRef.current = null;
    setIsDraggingSplit(false);
  };

  // 다중 비교안(1안 ~ 최대 6안) 상태
  const initialDraftState = useMemo(() => loadInitialLotteDrafts(), []);
  const [plans, setPlans] = useState<LottePlanDraft[]>(initialDraftState.plans);
  const [activePlanIdx, setActivePlanIdx] = useState<number>(
    initialDraftState.activeIdx
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(
        LOTTE_PLAN_DRAFTS_SESSION_KEY,
        JSON.stringify({ plans, activeIdx: activePlanIdx })
      );
    } catch {
      // ignore
    }
  }, [plans, activePlanIdx]);

  const safeActiveIdx = Math.min(
    plans.length - 1,
    Math.max(0, activePlanIdx)
  );
  const activeDraft = plans[safeActiveIdx] || plans[0];

  const updateActiveDraft = useCallback(
    (updater: (prev: LottePlanDraft) => LottePlanDraft) => {
      setPlans((prevPlans) =>
        prevPlans.map((p, idx) => (idx === safeActiveIdx ? updater(p) : p))
      );
    },
    [safeActiveIdx]
  );

  // CRM 연결 고객 & 저장 모달
  const [activeCustomer, setActiveCustomer] = useState<{
    id: string;
    name: string;
    phone?: string;
    activeQuoteId?: string;
  } | null>(null);
  const [isSaveToCrmOpen, setIsSaveToCrmOpen] = useState<boolean>(false);

  // AI 전산 사진 스캔 상태
  const generalFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isParsingImage, setIsParsingImage] = useState<boolean>(false);
  const [parseImageError, setParseImageError] = useState<string | null>(null);
  const [sharedAiActive, setSharedAiActive] = useState<boolean>(() =>
    hasSharedFriendGeminiKey()
  );
  const [, setStoreProfileTick] = useState<number>(0);

  useEffect(() => {
    void syncEphemeralSharedGeminiKey(false);
    const onSharedChange = () => setSharedAiActive(hasSharedFriendGeminiKey());
    const onProf = () => setStoreProfileTick((v) => v + 1);
    window.addEventListener(SHARED_GEMINI_KEY_UPDATED_EVENT, onSharedChange);
    window.addEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, onProf);
    return () => {
      window.removeEventListener(SHARED_GEMINI_KEY_UPDATED_EVENT, onSharedChange);
      window.removeEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, onProf);
    };
  }, []);

  const hasCustomApiKey = Boolean(getStoredGeminiApiKey()) || sharedAiActive;

  const handleParseLottePosImage = useCallback(
    async (file: File) => {
      setIsParsingImage(true);
      setParseImageError(null);
      try {
        const result = await parseGeneralImageWithFallback(file);
        const extractedItems = Array.isArray(result.items) ? result.items : [];
        if (extractedItems.length === 0) {
          throw new Error(
            '전산 이미지에서 구매 품목을 찾지 못했습니다. 사진을 다시 확인해 주세요.'
          );
        }

        const nextItems: LotteItem[] = extractedItems.map((it, idx) => ({
          id: `lotte-ai-${Date.now()}-${idx}`,
          category: it.category || it.name || `품목 ${idx + 1}`,
          modelName: it.modelName || it.code || '',
          quantity: Math.max(1, Number(it.quantity ?? it.qty) || 1),
          unitPrice: Math.max(0, Number(it.unitPrice ?? it.price) || 0),
        }));

        const nextInstant = Math.max(0, Number(result.instantDiscount) || 0);
        const nextEarnedPoints = Math.max(0, Number(result.lpointTotal) || 0);
        const nextExtraCashback = Math.max(0, Number(result.extraCashback) || 0);

        updateActiveDraft((prev) => ({
          ...prev,
          items: nextItems,
          instantDiscount: nextInstant,
          earnedPoints: nextEarnedPoints,
          extraCashback: nextExtraCashback,
        }));
      } catch (err: any) {
        setParseImageError(
          err?.message || '전산 이미지 분석 중 오류가 발생했습니다.'
        );
      } finally {
        setIsParsingImage(false);
      }
    },
    [updateActiveDraft]
  );

  // 클립보드 이미지 붙여넣기(Ctrl+V) 자동 판독
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [isInstallmentPopupOpen, setIsInstallmentPopupOpen] =
    useState<boolean>(false);
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isSaveToCrmOpen || isShareModalOpen) return;
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      for (let i = 0; i < clipItems.length; i++) {
        if (clipItems[i].type.startsWith('image/')) {
          const file = clipItems[i].getAsFile();
          if (file) {
            e.preventDefault();
            void handleParseLottePosImage(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleParseLottePosImage, isSaveToCrmOpen, isShareModalOpen]);

  // 미리보기 탭 ('proposal' | 'freed-guide')
  const [previewDocTab, setPreviewDocTab] = useState<'proposal' | 'freed-guide'>(
    'proposal'
  );
  const [planActionNotice, setPlanActionNotice] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  const triggerPlanNotice = (msg: string) => {
    setPlanActionNotice(msg);
    setTimeout(() => {
      setPlanActionNotice((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  // 다중 안 조작 (ControlPanel.tsx 1:1 패리티)
  const canAddMorePlans = plans.length < MAX_QUOTE_PLANS;

  const handleAddEmptyPlan = () => {
    if (!canAddMorePlans) return;
    const nextNum = plans.length + 1;
    setPlans((prev) => [...prev, createDefaultLottePlanDraft()]);
    setActivePlanIdx(plans.length);
    triggerPlanNotice(`✓ 새 롯데 플랜 견적 ${nextNum}안이 추가되었습니다`);
  };

  const handleDuplicateCurrentPlan = () => {
    if (!canAddMorePlans) return;
    const srcNum = safeActiveIdx + 1;
    const nextNum = plans.length + 1;
    const cloned: LottePlanDraft = {
      ...JSON.parse(JSON.stringify(activeDraft)),
      id: `lotte-draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      items: activeDraft.items.map((it, i) => ({
        ...it,
        id: `lotte-item-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      })),
    };
    setPlans((prev) => [...prev, cloned]);
    setActivePlanIdx(plans.length);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2000);
    triggerPlanNotice(`✓ ${srcNum}안 구성을 ${nextNum}안으로 복제했습니다`);
  };

  const handleDeletePlan = (targetIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (plans.length <= 1) return;
    const nextPlans = plans.filter((_, idx) => idx !== targetIdx);
    setPlans(nextPlans);
    setActivePlanIdx((prevIdx) => {
      if (prevIdx === targetIdx) return Math.max(0, targetIdx - 1);
      if (prevIdx > targetIdx) return prevIdx - 1;
      return prevIdx;
    });
    triggerPlanNotice(
      plans.length === 2
        ? '✓ 남은 견적안이 단독 1안으로 자동 정렬되었습니다'
        : `✓ ${targetIdx + 1}안 삭제 후 번호가 자동 정렬되었습니다`
    );
  };

  const handleConfirmCurrentPlan = () => {
    if (plans.length <= 1) return;
    const chosenNum = safeActiveIdx + 1;
    setPlans([activeDraft]);
    setActivePlanIdx(0);
    triggerPlanNotice(
      `✓ 선택하신 ${chosenNum}안이 단독 1안으로 확정되었습니다 (나머지 비교안 정리 완료)`
    );
  };

  // 전체 안 평가 & ProposalState 합성
  const allEvaluatedPlans = useMemo(
    () => plans.map((p) => evaluateLottePlanDraft(p)),
    [plans]
  );
  const calc = allEvaluatedPlans[safeActiveIdx] || allEvaluatedPlans[0];
  const bd = calc.billingBreakdown;

  const woongjinRawTotalAccounts =
    (activeDraft.woongjinCounts.hi72 || 0) +
    (activeDraft.woongjinCounts.hi90 || 0) +
    (activeDraft.woongjinCounts.hi108 || 0);
  const woongjinTotalAccounts = activeDraft.hideWoongjinFreed
    ? 0
    : woongjinRawTotalAccounts;
  const canAddMoreWoongjin = woongjinRawTotalAccounts < MAX_FREED_ACCOUNTS;

  useEffect(() => {
    if (activeDraft.hideWoongjinFreed && previewDocTab === 'freed-guide') {
      setPreviewDocTab('proposal');
    }
  }, [activeDraft.hideWoongjinFreed, previewDocTab]);

  // 다중 안 통합 ProposalState (고객 공유 링크 & CRM 저장 & GeneralPriceWaterfallCard 완벽 호환)
  const lotteProposalState: ProposalState = useMemo(() => {
    const base = buildProposalStateFromLottePlan({
      items: activeDraft.items,
      instantDiscount: activeDraft.instantDiscount,
      lpointUsed: activeDraft.lpointUsed,
      extraCashback: activeDraft.extraCashback,
      baseCashback40k: calc.baseCashback40k,
      planExtraCashback20k: calc.planExtraCashback20k,
      billingDiscount5p: calc.billingDiscount5p,
      lolaMoney3p: calc.lolaMoney3p,
      planPreDiscount: calc.planPreDiscount,
      isPlanServiceApplied: activeDraft.isPlanServiceApplied,
      selectedSpend: activeDraft.selectedSpend,
      selectedMonths: calc.effectiveMonths,
      installmentMonths: normalizeLottePlanInstallmentMonths(
        activeDraft.installmentMonths
      ),
      cardUsageMode: activeDraft.cardUsageMode,
      woongjinCounts: activeDraft.hideWoongjinFreed
        ? EMPTY_WOONGJIN_COUNTS
        : activeDraft.woongjinCounts,
      hideWoongjinFreed: Boolean(activeDraft.hideWoongjinFreed),
      showOnlinePriceComparison: Boolean(activeDraft.showOnlinePriceComparison),
    });

    const allPlanDatas = allEvaluatedPlans.map((ev) => ev.planData);
    const activePlanData = calc.planData;

    return {
      ...base,
      ...activePlanData,
      quoteMode: 'general',
      activeGeneralPlan: safeActiveIdx + 1,
      generalPlans: allPlanDatas,
      generalPlan1: allPlanDatas[0] || activePlanData,
      generalPlan2: allPlanDatas[1] || base.generalPlan2,
    };
  }, [activeDraft, allEvaluatedPlans, calc, safeActiveIdx]);

  const activeGenSummary = useMemo(
    () => calculateGeneralPurchaseSummary(calc.planData),
    [calc.planData]
  );

  const guideWoongjinSummary = useMemo(
    () =>
      woongjinTotalAccounts > 0
        ? bd.woongjinSummary
        : calculateWoongjinPlanFreedSummary(
            { hi72: 0, hi90: 0, hi108: 1 },
            false
          ),
    [woongjinTotalAccounts, bd.woongjinSummary]
  );

  // 제안서 뷰포트 2D Auto-Fit 스케일링 & 벡터 A4 인쇄(isPrinting) 제어
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const proposalRef = useRef<HTMLDivElement | null>(null);
  const freedGuideRef = useRef<HTMLDivElement | null>(null);
  const savePrintBtnRef = useRef<HTMLButtonElement | null>(null);
  const shareLinkBtnRef = useRef<HTMLButtonElement | null>(null);

  const [scale, setScale] = useState<number>(1);
  const [sheetH, setSheetH] = useState<number>(860);
  const [isMobilePhone, setIsMobilePhone] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 880 : false
  );
  const [isCompactStage, setIsCompactStage] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 920 || stageMode === 'split'
      : false
  );
  const [mobileReadableMode, setMobileReadableMode] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportingMode, setExportingMode] = useState<'full' | 'masked' | null>(
    null
  );
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [isModelMasked, setIsModelMasked] = useState<boolean>(false);
  const [tempMaskOverride, setTempMaskOverride] = useState<boolean | null>(null);
  const [isSavePrintOpen, setIsSavePrintOpen] = useState<boolean>(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState<boolean>(false);
  const [shareInitialMasked, setShareInitialMasked] = useState<boolean>(false);
  const [shareInitialLock, setShareInitialLock] = useState<boolean>(false);
  const [copiedKakao, setCopiedKakao] = useState<boolean>(false);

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

  const isGuideTab = previewDocTab === 'freed-guide';
  const isEmbeddedSplit = stageMode === 'split';
  const useMobileFluid =
    (isMobilePhone || isCompactStage) &&
    mobileReadableMode &&
    !isExporting &&
    !isPrinting;

  useLayoutEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
  }, [previewDocTab, safeActiveIdx]);

  useEffect(() => {
    if (stageMode === 'input') return;
    const updateScale = () => {
      if (!viewportRef.current) return;
      const activeEl = isGuideTab ? freedGuideRef.current : proposalRef.current;
      if (!activeEl) return;

      const availW = viewportRef.current.clientWidth;
      const nextSheetH = Math.max(
        720,
        activeEl.scrollHeight || activeEl.offsetHeight || 960
      );
      setSheetH(nextSheetH);

      const vpW = window.innerWidth || availW;
      setIsMobilePhone(vpW < 880);
      setIsCompactStage(vpW < 960 || (availW > 0 && availW < 920));
      const nextScale = Math.min(1, Math.max(0.32, (availW - 24) / SHEET_WIDTH));
      setScale(Math.max(0.25, nextScale));
    };

    updateScale();
    const rafId = requestAnimationFrame(updateScale);
    const observer = new ResizeObserver(updateScale);
    if (viewportRef.current) observer.observe(viewportRef.current);
    if (proposalRef.current) observer.observe(proposalRef.current);
    if (freedGuideRef.current) observer.observe(freedGuideRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [stageMode, isGuideTab, lotteProposalState, quoteSplitPct]);

  // 스마트폰 물리 뒤로가기 연동
  useEffect(() => {
    if (
      stageMode === 'preview' ||
      isGuideTab ||
      isInstallmentPopupOpen ||
      isShareModalOpen ||
      isShareMenuOpen ||
      isSavePrintOpen ||
      isSaveToCrmOpen
    ) {
      try {
        window.history.pushState({ appGuard: true, tag: 'lotte-stage' }, '');
      } catch {
        // ignore
      }
    }
    (window as any).__subViewBackHandler = (): boolean => {
      if (isInstallmentPopupOpen) {
        setIsInstallmentPopupOpen(false);
        return true;
      }
      if (isSaveToCrmOpen) {
        setIsSaveToCrmOpen(false);
        return true;
      }
      if (isShareModalOpen) {
        setIsShareModalOpen(false);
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
      if (previewDocTab === 'freed-guide') {
        setPreviewDocTab('proposal');
        return true;
      }
      if (stageMode === 'preview') {
        setStageMode(
          typeof window !== 'undefined' && window.innerWidth >= 1180
            ? 'split'
            : 'input'
        );
        scrollToTopInstant();
        return true;
      }
      return false;
    };
    return () => {
      delete (window as any).__subViewBackHandler;
    };
  }, [
    stageMode,
    isGuideTab,
    previewDocTab,
    isShareModalOpen,
    isShareMenuOpen,
    isInstallmentPopupOpen,
    isSavePrintOpen,
    isSaveToCrmOpen,
  ]);

  const storeDisplayName = getEffectiveStoreDisplayName();
  const shortBranch = getShortBranchLabel(storeDisplayName);
  const effectiveMaskModels =
    tempMaskOverride !== null ? tempMaskOverride : isModelMasked;

  const fmtModel = (raw?: string | null) =>
    effectiveMaskModels ? maskModelCodeAfter3(raw) : (raw || '').trim();
  const fmtCat = (raw?: string | null) =>
    effectiveMaskModels ? maskEmbeddedModelInCategory(raw) : (raw || '').trim();

  const openShareModal = (masked: boolean, lockMod = false) => {
    setIsShareMenuOpen(false);
    setShareInitialMasked(masked);
    setShareInitialLock(lockMod);
    setIsShareModalOpen(true);
  };

  // 현재 안 초기화 핸들러
  const handleResetCurrentPlan = () => {
    const fresh = createDefaultLottePlanDraft();
    updateActiveDraft(() => fresh);
    setPreviewDocTab('proposal');
  };

  // 품목 및 혜택 입력 핸들러
  const handleAddEmptyItem = () => {
    updateActiveDraft((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyLotteItem()],
    }));
  };

  const handleRemoveItem = (id: string) => {
    updateActiveDraft((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((it) => it.id !== id),
      };
    });
  };

  const handleUpdateItem = (id: string, patch: Partial<LotteItem>) => {
    updateActiveDraft((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const handleAddCustomBenefit = () => {
    const newB: GeneralExtraBenefitItem = {
      id: `lp-cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'etc',
      description: '',
      amount: 0,
    };
    updateActiveDraft((prev) => ({
      ...prev,
      customBenefits: [...(prev.customBenefits || []), newB],
    }));
  };

  const handleUpdateCustomBenefit = (
    id: string,
    patch: Partial<GeneralExtraBenefitItem>
  ) => {
    updateActiveDraft((prev) => ({
      ...prev,
      customBenefits: (prev.customBenefits || []).map((b) =>
        b.id === id ? { ...b, ...patch } : b
      ),
    }));
  };

  const handleRemoveCustomBenefit = (id: string) => {
    updateActiveDraft((prev) => ({
      ...prev,
      customBenefits: (prev.customBenefits || []).filter((b) => b.id !== id),
    }));
  };

  // 웅진플랜프리드 구좌 조작
  const handleAdjustWoongjin = (key: HiPlusKey, delta: number) => {
    updateActiveDraft((prev) => {
      const curTotal =
        (prev.woongjinCounts.hi72 || 0) +
        (prev.woongjinCounts.hi90 || 0) +
        (prev.woongjinCounts.hi108 || 0);
      const curVal = prev.woongjinCounts[key] || 0;
      const nextVal = curVal + delta;
      if (nextVal < 0) return prev;
      if (delta > 0 && curTotal >= MAX_FREED_ACCOUNTS) return prev;
      const nextCounts = { ...prev.woongjinCounts, [key]: nextVal };
      const nextTotal =
        (nextCounts.hi72 || 0) +
        (nextCounts.hi90 || 0) +
        (nextCounts.hi108 || 0);
      return {
        ...prev,
        woongjinCounts: nextCounts,
        selectedMonths: nextTotal > 0 ? 36 : prev.selectedMonths,
      };
    });
  };

  const handleSelectCardUsageMode = (nextMode: LottePlanCardUsageMode) => {
    updateActiveDraft((prev) => ({
      ...prev,
      cardUsageMode: nextMode,
    }));
  };

  const handleApplyOneToOneMatchPreset = () => {
    updateActiveDraft((prev) => ({
      ...prev,
      isPlanServiceApplied: true,
      selectedMonths: 36,
      hideWoongjinFreed: false,
      woongjinCounts: getRecommendedWoongjinCountsForSpend(prev.selectedSpend),
    }));
  };

  const handleApplyNoCardMax108Preset = () => {
    updateActiveDraft((prev) => ({
      ...prev,
      isPlanServiceApplied: true,
      selectedSpend: 200,
      selectedMonths: 36,
      cardUsageMode: 'no_card',
      hideWoongjinFreed: false,
      woongjinCounts: { hi72: 0, hi90: 0, hi108: 1 },
    }));
  };

  const handleToggleHideWoongjinFreed = () => {
    updateActiveDraft((prev) => ({
      ...prev,
      hideWoongjinFreed: !prev.hideWoongjinFreed,
    }));
  };

  const handleApplyWoongjinPromo = (
    nextCounts: HiPlusCounts,
    options?: { cardUsageMode?: LottePlanCardUsageMode }
  ) => {
    updateActiveDraft((prev) => {
      const nextTotal =
        (nextCounts.hi72 || 0) +
        (nextCounts.hi90 || 0) +
        (nextCounts.hi108 || 0);
      return {
        ...prev,
        hideWoongjinFreed: false,
        woongjinCounts: { ...nextCounts },
        ...(options?.cardUsageMode
          ? { cardUsageMode: options.cardUsageMode }
          : {}),
        selectedMonths: nextTotal > 0 ? 36 : prev.selectedMonths,
      };
    });
  };

  // 제안서 제목 및 워터폴 커스텀 행 (CustomerProposalSheet.tsx 1:1 대칭)
  const validItemNames = activeDraft.items
    .map((it) => fmtCat(it.category))
    .filter(Boolean);
  const proposalTitle =
    validItemNames.length === 0
      ? '롯데 플랜 제휴카드 맞춤 구매 제안서'
      : validItemNames.length === 1
      ? `${validItemNames[0]} 롯데 플랜 맞춤 제안서`
      : `${validItemNames[0]} 외 ${validItemNames.length - 1}건 롯데 플랜 제안서`;

  const todayText = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  // 다중 안 비교 요약
  const validPricedPlans = allEvaluatedPlans
    .map((ev, idx) => ({ planNum: idx + 1, ev }))
    .filter((x) => x.ev.totalPrice > 0);
  const bothPlansHavePrice = validPricedPlans.length >= 2;

  // 카카오톡 안내문 복사
  const buildKakaoText = () => {
    const itemLines = activeDraft.items
      .filter((it) => it.category.trim() || it.unitPrice > 0)
      .map((it, idx) => {
        const lineAmt =
          (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1);
        const dispMod = isModelMasked
          ? maskModelCodeAfter3(it.modelName)
          : it.modelName;
        const dispCat = isModelMasked
          ? maskEmbeddedModelInCategory(it.category)
          : it.category;
        const modelStr = dispMod ? ` (${dispMod})` : '';
        const qtyStr = it.quantity > 1 ? ` × ${it.quantity}개` : '';
        return `  ${idx + 1}. ${dispCat || '가전품목'}${modelStr}${qtyStr}: ${lineAmt.toLocaleString()}원`;
      });

    const lines: string[] = [
      '==============================',
      `[${storeDisplayName}]`,
      `💳 롯데 플랜 제휴카드 맞춤 제안서${plans.length >= 2 ? ` (${safeActiveIdx + 1}안)` : ''}`,
      '==============================',
      '',
      '■ 구매 품목 및 결제 금액',
      ...(itemLines.length > 0
        ? itemLines
        : [`  • 총 행사가 합계: ${calc.totalPrice.toLocaleString()}원`]),
    ];

    if (activeDraft.instantDiscount > 0) {
      lines.push(
        `  • 즉시할인: -${activeDraft.instantDiscount.toLocaleString()}원`
      );
    }
    if (calc.customInstantSum > 0) {
      lines.push(
        `  • 추가 즉시할인: -${calc.customInstantSum.toLocaleString()}원`
      );
    }
    if (activeDraft.lpointUsed > 0) {
      lines.push(
        `  • L.Point 즉시사용: -${activeDraft.lpointUsed.toLocaleString()}원`
      );
    }
    const sch = calc.installmentSchedule;
    lines.push(
      `▶ ① 당일 카드 결제가 (${sch.installmentLabel}): ${calc.cardPayAmount.toLocaleString()}원`
    );
    lines.push('');
    lines.push('■ [2단계] 청구할인 · 약정할인 차감 내역');
    if (calc.billingDiscount5p > 0) {
      lines.push(
        `  • 1차 5% 청구할인 (최대 5만원 우선 차감): -${calc.billingDiscount5p.toLocaleString()}원`
      );
    }
    if (activeDraft.isPlanServiceApplied && calc.planPreDiscount > 0) {
      if (activeDraft.cardUsageMode === 'use_card') {
        lines.push(
          `  • 플랜 약정 할인 (월 ${activeDraft.selectedSpend}만원 × ${calc.effectiveMonths}개월): -${calc.planPreDiscount.toLocaleString()}원`
        );
      } else {
        lines.push(
          `  • 플랜 선할인 (월 ${activeDraft.selectedSpend}만원 × ${calc.effectiveMonths}개월 · 카드 미사용): 결제 시 -${calc.planPreDiscount.toLocaleString()}원 선할인 후 매월 +${bd.planMonthlyChargeIfNoCard.toLocaleString()}원 청구`
        );
      }
    }
    if (bd.woongjinSummary.totalAccounts > 0) {
      if (activeDraft.cardUsageMode === 'no_card') {
        lines.push(
          `  • Hi웅진플랜 청구할인 상쇄 (${bd.woongjinSummary.shortComboLabel} · 카드 미사용): 매월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36개월 (총 -${bd.woongjinTotalDiscount.toLocaleString()}원)`
        );
      } else {
        lines.push(
          `  • Hi웅진플랜 추가 청구할인 (${bd.woongjinSummary.shortComboLabel} · 카드 사용): 매월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36개월 (총 -${bd.woongjinTotalDiscount.toLocaleString()}원)`
        );
      }
    }
    lines.push(
      `▶ ② 실제 카드 청구 금액: ${calc.netCardBillTotal.toLocaleString()}원`
    );
    if (sch.isInstallment) {
      lines.push(
        `  ↳ [월별 청구] 첫달(1회차) ${sch.firstMonthActualBill.toLocaleString()}원${
          sch.firstMonthActualBill === 0 && sch.firstMonthBaseInstallment > 0
            ? '(0원 청구)'
            : ''
        } / 2~${sch.installmentMonths}회차 월 ${sch.subsequentActualBill.toLocaleString()}원${
          sch.subsequentMonthlyPlanDiscount > 0
            ? ` (매월 플랜할인 -${sch.subsequentMonthlyPlanDiscount.toLocaleString()}원 자동 차감)`
            : ''
        }`
      );
    }

    lines.push('');
    lines.push('■ [3단계] 사후 캐시백 · 적립 혜택');
    if (calc.baseCashback40k > 0) {
      lines.push(
        `  • 기본 캐시백 (20만원 이상 결제): -${calc.baseCashback40k.toLocaleString()}원`
      );
    }
    if (activeDraft.isPlanServiceApplied && calc.planExtraCashback20k > 0) {
      lines.push(
        `  • 플랜 서비스 신청 추가 캐시백: -${calc.planExtraCashback20k.toLocaleString()}원`
      );
    }
    if (activeDraft.extraCashback > 0) {
      lines.push(
        `  • 배송익월 추가 캐시백: -${activeDraft.extraCashback.toLocaleString()}원`
      );
    }
    if (calc.lolaMoney3p > 0) {
      lines.push(
        `  • 3% 롤라머니 적립 (최대 3만점 · 현금교환): -${calc.lolaMoney3p.toLocaleString()}원`
      );
    }
    if (calc.customEtcSum > 0) {
      lines.push(`  • 기타 추가 혜택: -${calc.customEtcSum.toLocaleString()}원`);
    }
    if (calc.remainingPoints > 0) {
      lines.push(
        `  • 잔여 L.Point 적립: -${calc.remainingPoints.toLocaleString()}원`
      );
    }

    lines.push('');
    lines.push('==============================');
    lines.push(
      `🎁 총 할인·혜택 합계: -${calc.totalAllBenefit.toLocaleString()}원`
    );
    lines.push(
      `🎯 ③ 최종 혜택가: ${calc.finalNetPrice.toLocaleString()}원`
    );
    lines.push('==============================');

    if (bd.woongjinSummary.totalAccounts > 0) {
      lines.push('');
      lines.push('[📘 Hi웅진플랜 혜택 및 만기 환급 안내]');
      lines.push(
        `• 가입 구성: ${bd.woongjinSummary.shortComboLabel} (36개월 청구할인 전용 · 현금 캐시백 불가)`
      );
      lines.push(
        `• 별도 납입 및 환급: 1~90회 월 ${bd.woongjinSummary.totalMonthlyDeposit.toLocaleString()}원 납입 + 91~120회(30개월) 0원 거치 후 120개월 만기 시 원금 ${bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 100% 환급 (전환 서비스 미이용 시)`
      );
    }

    lines.push('');
    lines.push('[📌 정산 안내]');
    lines.push('• 캐시백: 결제일 다음 달 말일 입금');
    lines.push('• 롤라머니: 결제 후 1주일 이내 적립 (로카앱 현금 교환)');
    lines.push(
      activeDraft.cardUsageMode === 'no_card'
        ? '• 카드 미사용 상쇄: 월 약정실적 미사용 청구금을 Hi웅진플랜 월 청구할인으로 상쇄 (초과분은 월 청구액 한도 내 차감)'
        : `• 플랜 카드 사용기간: 약정 월 사용금액(${activeDraft.selectedSpend}만원)은 결제 다음 달부터 매월 1일 ~ 말일까지 기준`
    );

    return lines.join('\n');
  };

  const handleCopyKakao = async () => {
    try {
      await navigator.clipboard.writeText(buildKakaoText());
      setCopiedKakao(true);
      setTimeout(() => setCopiedKakao(false), 2200);
    } catch {
      // ignore
    }
  };

  // 고해상도 PNG / A4 PDF / 벡터 A4 인쇄
  const handleDownloadImage = async (maskModels = false) => {
    setIsSavePrintOpen(false);
    const targetNode = isGuideTab ? freedGuideRef.current : proposalRef.current;
    if (!targetNode || isExporting) return;

    setIsExporting(true);
    setExportingMode(maskModels ? 'masked' : 'full');
    setTempMaskOverride(maskModels);
    try {
      await waitForPrintFontsAndPaint();
      const exportH = Math.max(
        720,
        targetNode.scrollHeight || targetNode.offsetHeight || 960
      );
      const dataUrl = await toPng(targetNode, {
        quality: 1,
        pixelRatio: 3.2,
        backgroundColor: '#ffffff',
        width: SHEET_WIDTH,
        height: exportH,
        cacheBust: true,
        style: {
          transform: 'none',
          boxShadow: 'none',
        },
      });
      const link = document.createElement('a');
      const suffix = isGuideTab
        ? 'Hi웅진플랜_안내서'
        : maskModels
        ? '롯데플랜_맞춤제안서_모델가림'
        : '롯데플랜_맞춤제안서';
      link.download = `고객_${suffix}_${new Date()
        .toISOString()
        .slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('롯데플랜 이미지 저장 실패:', err);
    } finally {
      setTempMaskOverride(null);
      setExportingMode(null);
      setIsExporting(false);
    }
  };

  const handleDownloadPdf = async (maskModels = false) => {
    setIsSavePrintOpen(false);
    const targetNode = isGuideTab ? freedGuideRef.current : proposalRef.current;
    if (!targetNode || isExporting) return;

    setIsExporting(true);
    setExportingMode(maskModels ? 'masked' : 'full');
    setTempMaskOverride(maskModels);
    try {
      await waitForPrintFontsAndPaint();
      const suffix = isGuideTab
        ? 'Hi웅진플랜_안내서_A4고화질'
        : maskModels
        ? '롯데플랜_맞춤제안서_모델가림_A4고화질'
        : '롯데플랜_맞춤제안서_A4고화질';
      await exportNodeToHighDpiA4Pdf(
        targetNode,
        `고객_${suffix}_${new Date().toISOString().slice(0, 10)}.pdf`,
        { fixedWidth: SHEET_WIDTH, pixelRatio: HIGH_DPI_PIXEL_RATIO }
      );
    } catch (err) {
      console.error('롯데플랜 PDF 저장 실패:', err);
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

  const formatPlanTabBadge = (planIdx: number) => {
    const ev = allEvaluatedPlans[planIdx];
    if (!ev || ev.totalPrice <= 0) return `${planIdx + 1}안`;
    return `${planIdx + 1}안 · ${Math.round(ev.finalNetPrice / 10000).toLocaleString()}만`;
  };

  const isLockedStageHeight = stageMode === 'split';

  // ==================== 좌측/단독 입력 스튜디오 렌더러 ====================
  const renderInputStudio = (embedded: boolean) => {
    const maxContainerCls = embedded
      ? 'max-w-3xl'
      : 'max-w-2xl min-[680px]:max-w-3xl';

    return (
      <div
        className={`w-full bg-[#F2F4F6] dark:bg-[#0B1120] flex flex-col items-center p-3 sm:p-5 ${
          embedded ? 'pb-10' : 'pb-24 md:pb-10'
        }`}
      >
        <input
          ref={generalFileInputRef}
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              await handleParseLottePosImage(file);
              e.target.value = '';
            }
          }}
          className="hidden"
        />

        {/* ==================== 1. 통합 견적 스튜디오 컨트롤 바 (ControlPanel 1:1 패리티) ==================== */}
        <div
          className={`@container w-full ${maxContainerCls} mb-3.5 bg-white dark:bg-[#131C2E] rounded-[20px] border border-[#E5E8EB] dark:border-slate-800 shadow-[0_2px_12px_rgba(25,31,40,0.04)] dark:shadow-none p-3.5 sm:p-4 space-y-3`}
        >
          {/* 상단: 공식 타이틀 + 연결 고객 배지 + AI 스캔 상태 + CRM 고객저장 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E5E8EB] dark:border-slate-800">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-tight text-[#191F28] dark:text-slate-100">
                <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                <span>롯데 플랜 견적 설계</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#F2F4F6] dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 text-[11px] font-bold">
                선할인 · 캐시백 · Hi웅진플랜
              </span>
              {activeCustomer && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 text-xs font-bold">
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[160px]">
                    {activeCustomer.name} 고객님
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCustomer(null)}
                    className="ml-0.5 px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-[#F8FAFC] text-[#1B64DA] dark:text-blue-300 text-[11px] font-bold transition cursor-pointer"
                  >
                    해제
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              {hasCustomApiKey && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-slate-800 text-[#111827] dark:text-slate-200 border border-[#D1D5DB] dark:border-slate-700 text-[11px] font-extrabold">
                  <Check className="w-3 h-3 text-[#1D4ED8] dark:text-blue-400 stroke-[3]" />
                  <span>
                    {sharedAiActive && !getStoredGeminiApiKey()
                      ? '공유 AI 활성'
                      : 'AI 스캔 활성'}
                  </span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setIsSaveToCrmOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#191F28] dark:bg-blue-600 hover:bg-[#262F3D] dark:hover:bg-blue-500 text-white text-xs font-extrabold transition cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>CRM 고객저장</span>
              </button>
            </div>
          </div>

          {/* 하단: 다중 비교안 스위처 (1안 ~ 최대 6안) + 추가 / 복제 / 단독 확정 */}
          <div className="space-y-2">
            <div
              className={`flex ${
                plans.length === 1
                  ? 'flex-row items-center'
                  : 'flex-col @lg:flex-row @lg:items-center'
              } justify-between gap-2`}
            >
              <div
                className={`flex flex-wrap items-center gap-1 bg-[#F2F4F6] dark:bg-slate-900 p-1 rounded-xl border border-[#E5E8EB] dark:border-slate-800 ${
                  plans.length === 1 ? 'w-auto shrink-0' : 'w-full @lg:w-auto'
                }`}
              >
                {plans.map((p, idx) => {
                  const isAct = safeActiveIdx === idx;
                  const ev = allEvaluatedPlans[idx];
                  return (
                    <div
                      key={p.id}
                      className={`inline-flex items-center rounded-lg transition max-w-full ${
                        isAct
                          ? 'bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-slate-50 shadow-xs border border-[#E5E8EB] dark:border-slate-700'
                          : 'text-[#8B95A1] dark:text-slate-400 hover:text-[#191F28] dark:hover:text-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePlanIdx(idx)}
                        className="px-2.5 py-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap flex items-center gap-1.5 min-w-0"
                      >
                        <span>{idx + 1}안</span>
                        {ev && ev.totalPrice > 0 && (
                          <span className="font-mono text-[11px] text-[#E60012] dark:text-[#FF4D5A] tabular-nums">
                            {Math.round(ev.finalNetPrice / 10000).toLocaleString()}만
                          </span>
                        )}
                      </button>
                      {plans.length >= 2 && (
                        <button
                          type="button"
                          onClick={(e) => handleDeletePlan(idx, e)}
                          title={`${idx + 1}안 삭제`}
                          className="mr-1 p-1 rounded-md text-[#8B95A1] hover:text-[#111827] dark:hover:text-white hover:bg-[#F2F4F6] dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                className={`flex flex-wrap items-center gap-1.5 ${
                  plans.length === 1 ? 'flex-1 justify-end' : 'w-full @lg:w-auto'
                }`}
              >
                <button
                  type="button"
                  disabled={!canAddMorePlans}
                  onClick={handleAddEmptyPlan}
                  className="flex-1 @sm:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] dark:hover:bg-blue-500/25 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 font-extrabold text-xs transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {canAddMorePlans
                      ? `안 추가 (${plans.length + 1}안)`
                      : `최대 ${MAX_QUOTE_PLANS}안`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!canAddMorePlans}
                  onClick={handleDuplicateCurrentPlan}
                  className="flex-1 @sm:flex-initial inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border border-[#E5E8EB] dark:border-slate-700 font-bold text-xs transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {copiedNotice
                      ? '✓ 복제 완료'
                      : `${safeActiveIdx + 1}안 복제 추가`}
                  </span>
                </button>

                {plans.length >= 2 && (
                  <button
                    type="button"
                    onClick={handleConfirmCurrentPlan}
                    className="w-full @sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-blue-600 hover:bg-[#1F2937] text-white font-extrabold text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>이 안({safeActiveIdx + 1}안)만 남기고 확정</span>
                  </button>
                )}
              </div>
            </div>

            {planActionNotice && (
              <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[11.5px] font-extrabold break-keep">
                {planActionNotice}
              </div>
            )}
          </div>
        </div>

        {/* ==================== 2. 메인 입력 카드 (STEP 1 ~ STEP 4 · 모노크롬+블루 잉크 규율) ==================== */}
        <div
          className={`@container w-full ${maxContainerCls} bg-white dark:bg-[#131C2E] rounded-[20px] border border-[#E5E8EB] dark:border-slate-800 shadow-[0_2px_12px_rgba(25,31,40,0.04)] dark:shadow-none p-4 sm:p-6 space-y-5`}
        >
          {/* STEP 1. 구매 품목 및 행사가 */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11.5px] font-extrabold px-2.5 py-0.5 rounded-md bg-[#111827] dark:bg-slate-700 text-white whitespace-nowrap shrink-0">
                  STEP 1
                </span>
                <h3 className="text-sm font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                  <span>구매 품목 및 행사가 ({safeActiveIdx + 1}안)</span>
                </h3>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => generalFileInputRef.current?.click()}
                  disabled={isParsingImage}
                  title="전산 캡처 이미지 AI 자동 판독 (Ctrl+V 붙여넣기 지원)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] dark:hover:bg-blue-500/25 text-[#1B64DA] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-500/30 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isParsingImage ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>판독 중...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5" />
                      <span>전산 사진 스캔</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleAddEmptyItem}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#191F28] dark:bg-slate-700 hover:bg-[#262F3D] dark:hover:bg-slate-600 text-white font-bold text-xs transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> 품목 추가
                </button>
                <button
                  type="button"
                  onClick={handleResetCurrentPlan}
                  title="현재 안 초기화"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#8B95A1] dark:text-slate-400 border border-[#E5E8EB] dark:border-slate-700 font-bold text-xs transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> 초기화
                </button>
              </div>
            </div>

            {parseImageError && (
              <p className="text-xs font-semibold text-[#111827] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 rounded-xl py-2 px-3">
                ⚠️ {parseImageError}
              </p>
            )}

            {/* 2줄 품목 카드 */}
            <div className="space-y-2">
              {activeDraft.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-[#F8FAFC] dark:bg-slate-900/70 p-2.5 sm:p-3 rounded-xl border border-[#E5E8EB] dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[11.5px] font-mono font-bold text-[#8B95A1] dark:text-slate-400 w-5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <input
                      type="text"
                      value={item.category}
                      onChange={(e) =>
                        handleUpdateItem(item.id, { category: e.target.value })
                      }
                      placeholder={`품목명 ${idx + 1}`}
                      className="w-[38%] sm:w-[36%] px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-xs font-bold placeholder:text-xs placeholder:font-medium placeholder:text-[#8B95A1] text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={item.modelName}
                      onChange={(e) => {
                        const nextModel = e.target.value;
                        const inferred =
                          !(item.category || '').trim() &&
                          nextModel.trim().length >= 3
                            ? inferCategoryFromModelCode(nextModel)
                            : '';
                        handleUpdateItem(item.id, {
                          modelName: nextModel,
                          ...(inferred && inferred !== '가전품목'
                            ? { category: inferred }
                            : {}),
                        });
                      }}
                      placeholder="모델명·품번 (예: RF85DB9581APW)"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-xs font-mono font-medium placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-[#8B95A1] text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                    />
                    {activeDraft.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1.5 text-[#8B95A1] hover:text-[#111827] dark:hover:text-white rounded-lg hover:bg-[#E5E8EB] dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pl-0 min-[380px]:pl-7">
                    <div className="w-24 sm:w-28 relative shrink-0">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-medium text-[#8B95A1] dark:text-slate-400">
                        수량
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={item.quantity || 1}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => {
                          const q = Math.max(1, Number(e.target.value) || 1);
                          handleUpdateItem(item.id, { quantity: q });
                        }}
                        className="w-full pl-9 pr-5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-xs font-mono tabular-nums font-bold text-right text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11.5px] font-medium text-[#8B95A1] dark:text-slate-400 pointer-events-none">
                        개
                      </span>
                    </div>
                    <div className="flex-1 relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-semibold text-[#8B95A1] dark:text-slate-400">
                        행사가
                      </span>
                      <FormattedMoneyInput
                        stepAmount={10000}
                        value={item.unitPrice || ''}
                        onValueChange={(numericValue) =>
                          handleUpdateItem(item.id, {
                            unitPrice: Math.max(0, numericValue),
                          })
                        }
                        placeholder="0"
                        className="w-full pl-12 pr-6 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 sm:text-xs font-bold text-[#191F28] dark:text-slate-100 text-right focus:border-[#1B64DA] focus:outline-none"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-medium text-[#8B95A1] dark:text-slate-400 pointer-events-none">
                        원
                      </span>
                    </div>
                  </div>

                  <StaffItemCatalogQuickRow
                    item={item}
                    showOnlineInput={Boolean(activeDraft.showOnlinePriceComparison)}
                    onPatchItem={(patch) => handleUpdateItem(item.id, patch)}
                  />
                </div>
              ))}
            </div>

            <StaffOnlineComparisonControlBar
              enabled={Boolean(activeDraft.showOnlinePriceComparison)}
              onToggleEnabled={(next) =>
                updateActiveDraft((prev) => ({
                  ...prev,
                  showOnlinePriceComparison: next,
                }))
              }
              items={activeDraft.items}
              himartFinalNetTotal={calc.finalNetPrice}
              onBatchPatchItems={(patchMap) =>
                updateActiveDraft((prev) => ({
                  ...prev,
                  items: prev.items.map((it) =>
                    patchMap[it.id] ? { ...it, ...patchMap[it.id] } : it
                  ),
                }))
              }
            />

            {/* 모델명 · 행사가 입력칸 바로 아래: 일시불 · 2개월 · 3개월 · 4개월 · 5개월 할부 결제 버튼 */}
            <div className="bg-[#F8FAFC] dark:bg-slate-900/70 p-3 rounded-xl border border-[#E5E8EB] dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-[#191F28] dark:text-slate-100 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                  <span>할부 결제 개월 선택 (1차 5% 청구할인 우선 적용)</span>
                </span>
                {(calc.installmentSchedule.isInstallment ||
                  calc.installmentSchedule.applyNoCardMonthlyCharge) &&
                  calc.cardPayAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsInstallmentPopupOpen(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 hover:bg-[#EFF6FF] cursor-pointer"
                    >
                      <ListOrdered className="w-3 h-3 shrink-0" />
                      <span>월별 청구내역 팝업</span>
                    </button>
                  )}
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {LOTTE_PLAN_INSTALLMENT_OPTIONS.map((opt) => {
                  const active =
                    normalizeLottePlanInstallmentMonths(
                      activeDraft.installmentMonths
                    ) === opt.months;
                  return (
                    <button
                      key={opt.months}
                      type="button"
                      onClick={() =>
                        updateActiveDraft((prev) => ({
                          ...prev,
                          installmentMonths: opt.months,
                        }))
                      }
                      className={`py-2 px-0.5 sm:px-1 rounded-lg border text-[11px] sm:text-xs font-extrabold transition cursor-pointer break-keep ${
                        active
                          ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500 shadow-2xs'
                          : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-200 border-[#D1D6DB] dark:border-slate-700 hover:border-[#111827]'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              {(calc.installmentSchedule.isInstallment ||
                calc.installmentSchedule.applyNoCardMonthlyCharge) &&
                calc.cardPayAmount > 0 && (
                  <div className="rounded-lg bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 px-3 py-2 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#374151] dark:text-slate-200 font-mono tabular-nums break-keep">
                        첫달 청구금{' '}
                        <strong className="font-black text-[#1D4ED8] dark:text-blue-300">
                          {calc.installmentSchedule.firstMonthActualBill.toLocaleString()}원
                        </strong>
                        {calc.installmentSchedule.firstMonthActualBill === 0 &&
                          calc.installmentSchedule.firstMonthBaseInstallment >
                            0 && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-950 text-[#1D4ED8] dark:text-blue-300 text-[10px] font-extrabold">
                              0원 청구
                            </span>
                          )}
                        {calc.installmentSchedule.applyNoCardMonthlyCharge &&
                          calc.installmentSchedule.firstMonthInstallmentOnlyBill === 0 &&
                          calc.installmentSchedule.firstMonthBaseInstallment > 0 && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-[#FEE2E2] dark:bg-red-950 text-[#DC2626] dark:text-red-300 text-[10px] font-extrabold">
                              할부 0원 + 미사용 {calc.installmentSchedule.activeMonthlyNonUsageCharge.toLocaleString()}원
                            </span>
                          )}
                        {calc.installmentSchedule.isInstallment && (
                          <>
                            {' · '}2~{calc.installmentSchedule.installmentMonths}회차{' '}
                            <strong className="font-black text-[#111827] dark:text-white">
                              월{' '}
                              {calc.installmentSchedule.subsequentActualBill.toLocaleString()}
                              원
                            </strong>
                          </>
                        )}
                      </span>
                      {calc.installmentSchedule.applyNoCardMonthlyCharge ? (
                        <span className="text-[11px] font-bold text-[#DC2626] dark:text-red-400 font-mono tabular-nums break-keep">
                          카드 미사용 월 +
                          {calc.installmentSchedule.activeMonthlyNonUsageCharge.toLocaleString()}
                          원 자동 반영
                        </span>
                      ) : (
                        calc.installmentSchedule.subsequentMonthlyPlanDiscount >
                          0 && (
                          <span className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                            잔여 플랜할인 매월 -
                            {calc.installmentSchedule.subsequentMonthlyPlanDiscount.toLocaleString()}
                            원 차감
                          </span>
                        )
                      )}
                    </div>
                    {calc.installmentSchedule.applyNoCardMonthlyCharge &&
                      calc.installmentSchedule.hasRemainingPlanPeriodInfo && (
                        <div className="text-[11px] font-semibold text-[#B91C1C] dark:text-red-300 font-mono tabular-nums break-keep">
                          ↳ 남은 {calc.installmentSchedule.remainingPlanStartMonth}~
                          {calc.installmentSchedule.remainingPlanEndMonth}회차(잔여{' '}
                          {calc.installmentSchedule.remainingPlanMonths}개월): 월 +
                          {calc.installmentSchedule.remainingPlanMonthlyChargeIfNoCard.toLocaleString()}
                          원씩 총 +
                          {calc.installmentSchedule.remainingPlanTotalChargeIfNoCard.toLocaleString()}
                          원 청구
                        </div>
                      )}
                  </div>
                )}
            </div>
          </div>

          {/* STEP 2. 선차감 할인 · 기본 혜택 3종 · 추가 캐시백 */}
          <div className="space-y-3 pt-4 border-t border-[#E5E8EB] dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] font-extrabold px-2.5 py-0.5 rounded-md bg-[#111827] dark:bg-slate-700 text-white">
                  STEP 2
                </span>
                <h3 className="text-sm font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300" />
                  <span>선차감 할인 · 롯데 플랜 기본 혜택 3종</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddCustomBenefit}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#191F28] dark:text-slate-100 border border-[#E5E8EB] dark:border-slate-700 font-bold text-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> 추가 혜택 항목
              </button>
            </div>

            {/* 할인 · 포인트 · 추가 캐시백 입력 */}
            <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4 gap-2">
              <div className="bg-[#F8FAFC] dark:bg-slate-900/60 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                <label className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 block mb-1 break-keep">
                  (-) 즉시할인 합계 (원)
                </label>
                <FormattedMoneyInput
                  stepAmount={10000}
                  value={activeDraft.instantDiscount || ''}
                  onValueChange={(v) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      instantDiscount: Math.max(0, v),
                    }))
                  }
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 sm:text-xs font-bold text-right text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                />
              </div>

              <div className="bg-[#F8FAFC] dark:bg-slate-900/60 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                <label className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 block mb-1 break-keep">
                  L.Point 적립 합계 (P)
                </label>
                <FormattedMoneyInput
                  stepAmount={10000}
                  value={activeDraft.earnedPoints || ''}
                  onValueChange={(v) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      earnedPoints: Math.max(0, v),
                    }))
                  }
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 sm:text-xs font-bold text-right text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                />
              </div>

              <div className="bg-[#F8FAFC] dark:bg-slate-900/60 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 break-keep">
                    (-) 포인트 즉시사용
                  </label>
                  {calc.remainingPoints > 0 && (
                    <span className="text-[10.5px] font-mono font-bold text-[#1D4ED8] dark:text-blue-300">
                      잔여 {calc.remainingPoints.toLocaleString()}P
                    </span>
                  )}
                </div>
                <FormattedMoneyInput
                  stepAmount={1000}
                  value={activeDraft.lpointUsed || ''}
                  onValueChange={(v) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      lpointUsed: Math.max(0, v),
                    }))
                  }
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 sm:text-xs font-bold text-right text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                />
              </div>

              <div className="bg-[#F8FAFC] dark:bg-slate-900/60 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                <label className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 block mb-1 break-keep">
                  (-) 배송익월 추가 캐시백
                </label>
                <FormattedMoneyInput
                  stepAmount={10000}
                  value={activeDraft.extraCashback || ''}
                  onValueChange={(v) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      extraCashback: Math.max(0, v),
                    }))
                  }
                  placeholder="0"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 sm:text-xs font-bold text-right text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                />
              </div>
            </div>

            {/* 커스텀 추가 혜택 행 */}
            {(activeDraft.customBenefits || []).length > 0 && (
              <div className="space-y-2">
                {activeDraft.customBenefits.map((benefit) => (
                  <div
                    key={benefit.id}
                    className="grid grid-cols-12 gap-1.5 items-center bg-[#F8FAFC] dark:bg-slate-900/60 p-2 rounded-xl border border-[#E5E8EB] dark:border-slate-800"
                  >
                    <select
                      value={benefit.type}
                      onChange={(e) =>
                        handleUpdateCustomBenefit(benefit.id, {
                          type: e.target.value as GeneralExtraBenefitType,
                        })
                      }
                      className="col-span-5 sm:col-span-4 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-xs font-semibold text-[#191F28] dark:text-slate-100 focus:outline-none"
                    >
                      <option value="discount">즉시할인</option>
                      <option value="etc">기타혜택(캐시백 등)</option>
                    </select>
                    <input
                      type="text"
                      value={benefit.description}
                      onChange={(e) =>
                        handleUpdateCustomBenefit(benefit.id, {
                          description: e.target.value,
                        })
                      }
                      placeholder="항목명 (예: 다품목할인)"
                      className="col-span-6 sm:col-span-4 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-base sm:text-xs font-medium text-[#191F28] dark:text-slate-100 focus:outline-none"
                    />
                    <div className="col-span-11 sm:col-span-3 order-4 sm:order-3 relative">
                      <FormattedMoneyInput
                        stepAmount={10000}
                        value={benefit.amount || ''}
                        onValueChange={(val) =>
                          handleUpdateCustomBenefit(benefit.id, { amount: val })
                        }
                        placeholder="0"
                        className="w-full pl-2 pr-6 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 sm:text-xs font-bold text-right text-[#191F28] dark:text-slate-100 focus:outline-none"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11.5px] font-medium text-[#8B95A1] dark:text-slate-400">
                        원
                      </span>
                    </div>
                    <div className="col-span-1 order-3 sm:order-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomBenefit(benefit.id)}
                        className="p-1.5 text-[#8B95A1] hover:text-[#111827] dark:hover:text-white rounded-lg cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 롯데 플랜 기본 혜택 3종 카드 (모노크롬 + 선택 시 단정한 보더) */}
            <div className="grid grid-cols-1 @sm:grid-cols-3 gap-2">
              {[
                {
                  key: 'base40k',
                  title: '4만원 기본 캐시백',
                  sub: '20만원 이상 결제 시',
                  checked: activeDraft.useBaseCashback40k,
                  amount: calc.baseCashback40k,
                  onToggle: (v: boolean) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      useBaseCashback40k: v,
                    })),
                },
                {
                  key: 'b5p',
                  title: '5% 청구할인',
                  sub: '최대 5만원 한도',
                  checked: activeDraft.useBillingDiscount5p,
                  amount: calc.billingDiscount5p,
                  onToggle: (v: boolean) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      useBillingDiscount5p: v,
                    })),
                },
                {
                  key: 'lola3p',
                  title: '3% 롤라머니 적립',
                  sub: '최대 3만점 (현금교환)',
                  checked: activeDraft.useLolaMoney3p,
                  amount: calc.lolaMoney3p,
                  onToggle: (v: boolean) =>
                    updateActiveDraft((prev) => ({
                      ...prev,
                      useLolaMoney3p: v,
                    })),
                },
              ].map((bItem) => (
                <label
                  key={bItem.key}
                  className={`flex flex-col justify-between p-3 rounded-xl border transition cursor-pointer ${
                    bItem.checked
                      ? 'bg-white dark:bg-slate-800/90 border-[#111827] dark:border-blue-400 shadow-2xs'
                      : 'bg-[#F8FAFC] dark:bg-slate-900/50 border-[#E5E8EB] dark:border-slate-800 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 mb-0.5">
                    <span className="text-xs font-extrabold text-[#111827] dark:text-slate-100">
                      {bItem.title}
                    </span>
                    <input
                      type="checkbox"
                      checked={bItem.checked}
                      onChange={(e) => bItem.onToggle(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#111827] dark:accent-[#1B64DA] cursor-pointer"
                    />
                  </div>
                  <div className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400">
                    {bItem.sub}
                  </div>
                  <div className="text-sm font-extrabold font-mono tabular-nums text-[#111827] dark:text-white text-right mt-1.5">
                    -{bItem.amount.toLocaleString()}원
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* STEP 3. 플랜 서비스 신청 (ON/OFF) 및 3×3 약정 구간 */}
          <div className="space-y-3 pt-4 border-t border-[#E5E8EB] dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] font-extrabold px-2.5 py-0.5 rounded-md bg-[#111827] dark:bg-slate-700 text-white">
                  STEP 3
                </span>
                <h3 className="text-sm font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300" />
                  <span>플랜 서비스 약정 (신청 시 +2만원 캐시백 자동 합산)</span>
                </h3>
              </div>
              {woongjinTotalAccounts > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6] dark:bg-slate-800 border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[11px] font-bold">
                  상조결합 적용 중 · 36개월 약정 고정
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  updateActiveDraft((prev) => ({
                    ...prev,
                    isPlanServiceApplied: true,
                  }))
                }
                className={`py-2.5 px-3 rounded-xl font-extrabold text-xs border transition cursor-pointer ${
                  activeDraft.isPlanServiceApplied
                    ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500 shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700 hover:bg-[#F8FAFC]'
                }`}
              >
                플랜 서비스 신청 (ON · +2만 캐시백)
              </button>
              <button
                type="button"
                onClick={() =>
                  updateActiveDraft((prev) => ({
                    ...prev,
                    isPlanServiceApplied: false,
                  }))
                }
                className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition cursor-pointer ${
                  !activeDraft.isPlanServiceApplied
                    ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500 shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700 hover:bg-[#F8FAFC]'
                }`}
              >
                플랜 서비스 미신청 (OFF)
              </button>
            </div>

            {activeDraft.isPlanServiceApplied && (
              <div className="space-y-2">
                {([70, 120, 200] as PlanSpendTarget[]).map((spend) => {
                  const rowTiers = LOTTE_PLAN_TIER_MATRIX.filter(
                    (t) => t.spend === spend
                  );
                  const isRowActive = activeDraft.selectedSpend === spend;
                  return (
                    <div
                      key={spend}
                      className={`p-2.5 rounded-xl border transition ${
                        isRowActive
                          ? 'bg-[#F8FAFC] dark:bg-slate-800/80 border-[#111827] dark:border-blue-400'
                          : 'bg-[#F8FAFC]/70 dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 px-1 gap-2 flex-wrap">
                        <span className="text-xs font-extrabold text-[#111827] dark:text-slate-100">
                          월 {spend}만원 사용조건
                        </span>
                        {isRowActive && (
                          <span className="text-[11px] font-bold font-mono tabular-nums text-[#1D4ED8] dark:text-blue-300">
                            선택됨 · {calc.effectiveMonths}개월 (선할인{' '}
                            {(calc.matchedTier.discount / 10000).toLocaleString()}
                            만원)
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {rowTiers.map((tier) => {
                          const lockedTo36 =
                            woongjinTotalAccounts > 0 && tier.months !== 36;
                          const active =
                            activeDraft.selectedSpend === tier.spend &&
                            calc.effectiveMonths === tier.months;
                          return (
                            <button
                              key={`${tier.spend}-${tier.months}`}
                              type="button"
                              disabled={lockedTo36}
                              onClick={() =>
                                updateActiveDraft((prev) => ({
                                  ...prev,
                                  selectedSpend: tier.spend,
                                  selectedMonths:
                                    woongjinTotalAccounts > 0 ? 36 : tier.months,
                                }))
                              }
                              className={`py-2 px-2 rounded-lg border text-center transition ${
                                lockedTo36
                                  ? 'bg-[#F2F4F6] dark:bg-slate-900/40 text-[#9CA3AF] dark:text-slate-600 border-[#E5E8EB] dark:border-slate-800 opacity-50 cursor-not-allowed'
                                  : active
                                  ? 'bg-[#111827] dark:bg-blue-600 text-white border-[#111827] dark:border-blue-500 shadow-2xs cursor-pointer'
                                  : 'bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#111827] dark:hover:border-blue-400 cursor-pointer'
                              }`}
                            >
                              <div
                                className={`text-[11px] font-bold font-mono tabular-nums ${
                                  active
                                    ? 'text-slate-300 dark:text-blue-100'
                                    : 'text-[#8B95A1] dark:text-slate-400'
                                }`}
                              >
                                {tier.months}개월
                              </div>
                              <div className="text-xs sm:text-sm font-black font-mono tabular-nums">
                                {(tier.discount / 10000).toLocaleString()}만원
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* STEP 4. Hi웅진플랜 (간소화) */}
          <div className="space-y-3 pt-4 border-t border-[#E5E8EB] dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11.5px] font-extrabold px-2.5 py-0.5 rounded-md bg-[#111827] dark:bg-slate-700 text-white shrink-0">
                  STEP 4
                </span>
                <h3 className="text-sm font-extrabold text-[#191F28] dark:text-slate-100 tracking-tight flex items-center gap-1.5 break-keep">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                  <span>Hi웅진플랜</span>
                </h3>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap ml-auto">
                {!activeDraft.hideWoongjinFreed && (
                  <span className="text-[11.5px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-slate-800 text-[#111827] dark:text-slate-200 border border-[#D1D5DB] dark:border-slate-700 whitespace-nowrap">
                    {woongjinTotalAccounts}/{MAX_FREED_ACCOUNTS}구좌 · -
                    {bd.scheduledWoongjinTotal.toLocaleString()}원
                  </span>
                )}
                {!activeDraft.hideWoongjinFreed && woongjinRawTotalAccounts > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveDraft((prev) => ({
                        ...prev,
                        woongjinCounts: { ...EMPTY_WOONGJIN_COUNTS },
                      }))
                    }
                    className="text-[11.5px] font-bold text-[#8B95A1] hover:text-[#111827] dark:hover:text-white px-2 py-0.5 rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 cursor-pointer"
                  >
                    초기화
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleHideWoongjinFreed}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold border transition cursor-pointer ${
                    activeDraft.hideWoongjinFreed
                      ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500'
                      : 'bg-white dark:bg-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
                  }`}
                >
                  {activeDraft.hideWoongjinFreed ? (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>숨김중 (보이기)</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>숨기기</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 카드 사용하는 경우 vs 카드 사용 안 하는 경우 */}
            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectCardUsageMode('use_card')}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  activeDraft.cardUsageMode === 'use_card'
                    ? 'bg-white dark:bg-slate-800 border-2 border-[#111827] dark:border-blue-400 shadow-2xs'
                    : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800 hover:border-[#9CA3AF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111827] dark:text-white flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                    <span>카드 사용하는 경우</span>
                  </span>
                  {activeDraft.cardUsageMode === 'use_card' && (
                    <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 stroke-[3]" />
                  )}
                </div>
                <p className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 mt-1 leading-snug break-keep">
                  월 {activeDraft.selectedSpend}만원 사용으로{' '}
                  <strong className="font-bold text-[#111827] dark:text-white">
                    {woongjinTotalAccounts > 0
                      ? '플랜 선할인 유지 + 매월 추가 할인'
                      : '플랜 선할인 전액 유지 (미사용 청구 0원)'}
                  </strong>
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectCardUsageMode('no_card')}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  activeDraft.cardUsageMode === 'no_card'
                    ? 'bg-white dark:bg-slate-800 border-2 border-[#111827] dark:border-blue-400 shadow-2xs'
                    : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800 hover:border-[#9CA3AF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111827] dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#374151] dark:text-slate-300 shrink-0" />
                    <span>카드 사용 안 하는 경우</span>
                  </span>
                  {activeDraft.cardUsageMode === 'no_card' && (
                    <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400 stroke-[3]" />
                  )}
                </div>
                <p className="text-[11px] font-medium text-[#4B5563] dark:text-slate-300 mt-1 leading-snug break-keep">
                  {woongjinTotalAccounts > 0 ? (
                    <>
                      실적 미사용 월 청구금을{' '}
                      <strong className="font-bold text-[#111827] dark:text-white">
                        월 할인으로 0원 상쇄
                      </strong>
                    </>
                  ) : (
                    <>
                      프리드 미가입 시{' '}
                      <strong className="font-bold text-[#DC2626] dark:text-red-400">
                        월 +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원 미사용 청구 자동 반영
                      </strong>
                    </>
                  )}
                </p>
              </button>
            </div>

            {activeDraft.hideWoongjinFreed ? (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E5E8EB] dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[#4E5968] dark:text-slate-300">
                  <span>
                    현재 안({safeActiveIdx + 1}안)에서 Hi웅진플랜 영역이 숨김 처리되어 있습니다.
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleHideWoongjinFreed}
                    className="px-2.5 py-1 rounded-lg bg-[#191F28] dark:bg-blue-600 text-white text-[11.5px] font-bold shrink-0 cursor-pointer"
                  >
                    다시 표시
                  </button>
                </div>
                {activeDraft.cardUsageMode === 'no_card' && (
                  <LottePlanMonthlyFlowSheetBox
                    simState={lotteProposalState}
                    payPrice={calc.cardPayAmount}
                  />
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* 원탭 추천 프리셋 */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeDraft.isPlanServiceApplied && (
                    <button
                      type="button"
                      onClick={handleApplyOneToOneMatchPreset}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#EFF6FF] border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[11.5px] font-bold cursor-pointer transition"
                    >
                      ⚡ 플랜({activeDraft.selectedSpend}만) 1:1 맞춤
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleApplyNoCardMax108Preset}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#EFF6FF] border border-[#D1D5DB] dark:border-slate-700 text-[#111827] dark:text-slate-200 text-[11.5px] font-bold cursor-pointer transition"
                  >
                    카드 미사용 최대 (200만 · 108 상쇄)
                  </button>
                </div>

                {/* Hi웅진플랜 72 / 90 / 108 간소화 카드 (상조납입금 얼마 · 월 할인 얼마) */}
                <div className="grid grid-cols-1 @sm:grid-cols-3 gap-2">
                  {WOONGJIN_PLAN_FREED_PLANS.map((plan) => {
                    const count = activeDraft.woongjinCounts[plan.id] || 0;
                    const active = count > 0;
                    return (
                      <div
                        key={plan.id}
                        className={`p-3 rounded-xl border flex flex-row @sm:flex-col items-center @sm:items-stretch justify-between gap-2 transition ${
                          active
                            ? 'bg-[#EFF6FF]/65 dark:bg-blue-500/15 border-[#1D4ED8] dark:border-blue-400'
                            : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800'
                        }`}
                      >
                        <div className="text-left @sm:mb-1 min-w-0 space-y-0.5">
                          <div className="text-xs font-extrabold text-[#191F28] dark:text-slate-100 whitespace-nowrap">
                            {plan.buttonLabel}
                          </div>
                          <div className="text-[11.5px] font-semibold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
                            상조납입금 월 {plan.monthlyDeposit1to90.toLocaleString()}원
                          </div>
                          <div className="text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300 font-mono tabular-nums whitespace-nowrap">
                            월 할인 -{plan.monthlySupport36.toLocaleString()}원
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-800 rounded-lg p-1 border border-[#E5E8EB] dark:border-slate-700 shrink-0">
                          <button
                            type="button"
                            disabled={count === 0}
                            onClick={() => handleAdjustWoongjin(plan.id, -1)}
                            aria-label={`${plan.buttonLabel} 감소`}
                            className="w-8 h-8 @sm:w-9 @sm:h-9 rounded-md hover:bg-[#F2F4F6] dark:hover:bg-slate-700 text-[#191F28] dark:text-slate-100 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-mono tabular-nums font-bold min-w-[2.2rem] text-center text-[#191F28] dark:text-slate-100">
                            {count}구좌
                          </span>
                          <button
                            type="button"
                            disabled={!canAddMoreWoongjin}
                            onClick={() => handleAdjustWoongjin(plan.id, 1)}
                            aria-label={`${plan.buttonLabel} 추가`}
                            className="w-8 h-8 @sm:w-9 @sm:h-9 rounded-md bg-[#191F28] dark:bg-blue-600 text-white flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 36개월 명세서 흐름 & 상조결합 100% 만기 환급 직결 박스 (제안서와 동일 컴포넌트) */}
                {(woongjinTotalAccounts > 0 ||
                  activeDraft.cardUsageMode === 'no_card') && (
                  <LottePlanMonthlyFlowSheetBox
                    simState={lotteProposalState}
                    payPrice={calc.cardPayAmount}
                  />
                )}
              </div>
            )}
          </div>

          {/* ==================== 하단 실시간 3단계 스토리 원장 요약 박스 ==================== */}
          <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#E5E8EB] dark:border-slate-800 p-4 space-y-3">
            <div className="ledger-row text-xs text-[#4E5968] dark:text-slate-300">
              <span className="ledger-row-label font-bold">
                롯데 플랜 ({safeActiveIdx + 1}안) 기준 행사가 합계
              </span>
              <span className="ledger-row-value font-mono font-bold text-[#191F28] dark:text-slate-100">
                {calc.totalPrice.toLocaleString()}원
                {calc.step1Deduction > 0
                  ? ` (선차감 -${calc.step1Deduction.toLocaleString()}원)`
                  : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 @md:grid-cols-3 gap-2.5">
              {/* 1단계: 얼마 결제 */}
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-[#D1D5DB] dark:border-slate-700 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-bold text-[#374151] dark:text-slate-300">
                    ① 당일 카드 결제가
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#F3F4F6] dark:bg-slate-900 text-[10px] font-extrabold text-[#111827] dark:text-slate-200">
                    {calc.installmentSchedule.installmentLabel}
                  </span>
                </div>
                <div className="text-base font-extrabold text-[#0F172A] dark:text-slate-50 font-mono tabular-nums">
                  {calc.cardPayAmount.toLocaleString()}원
                </div>
              </div>

              {/* 2단계: 청구·약정할인 후 실제 청구액 */}
              <div className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-[#D1D5DB] dark:border-slate-700 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-bold text-[#374151] dark:text-slate-300">
                    ② 청구할인 후 실청구액
                  </span>
                  {calc.totalBillingBenefit > 0 && (
                    <span className="text-[10.5px] font-bold text-[#4B5563] dark:text-slate-400 font-mono tabular-nums">
                      -{calc.totalBillingBenefit.toLocaleString()}원
                    </span>
                  )}
                </div>
                <div className="text-base font-extrabold text-[#111827] dark:text-slate-100 font-mono tabular-nums">
                  {calc.netCardBillTotal.toLocaleString()}원
                </div>
                {(calc.installmentSchedule.isInstallment ||
                  calc.installmentSchedule.applyNoCardMonthlyCharge) && (
                  <div className="flex items-center justify-between gap-1 pt-0.5 text-[10.5px]">
                    <span className="font-mono tabular-nums font-semibold text-[#374151] dark:text-slate-300 break-keep leading-tight">
                      {calc.installmentSchedule.isInstallment
                        ? `첫달 ${calc.installmentSchedule.firstMonthActualBill.toLocaleString()}원 · 이후 월 ${calc.installmentSchedule.subsequentActualBill.toLocaleString()}원`
                        : `첫달 ${calc.installmentSchedule.firstMonthActualBill.toLocaleString()}원`}
                      {calc.installmentSchedule.applyNoCardMonthlyCharge
                        ? ` (미사용 +${calc.installmentSchedule.activeMonthlyNonUsageCharge.toLocaleString()}원)`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsInstallmentPopupOpen(true)}
                      className="text-[#1D4ED8] dark:text-blue-300 font-extrabold underline cursor-pointer shrink-0"
                    >
                      상세표
                    </button>
                  </div>
                )}
              </div>

              {/* 3단계: 캐시백·적립 후 최종 혜택가 */}
              <div className="bg-[#FFF1F2]/70 dark:bg-rose-950/30 rounded-xl p-3 border-2 border-[#E60012] dark:border-rose-500 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-black text-[#111827] dark:text-white">
                    ③ 최종 혜택가
                  </span>
                  {calc.totalRefundAndPoints > 0 && (
                    <span className="text-[10.5px] font-bold text-[#4B5563] dark:text-slate-300 font-mono tabular-nums">
                      캐시백·적립 -{calc.totalRefundAndPoints.toLocaleString()}원
                    </span>
                  )}
                </div>
                <div className="text-lg font-black text-[#E60012] dark:text-[#FF4D5A] font-mono tabular-nums">
                  {calc.finalNetPrice.toLocaleString()}원
                </div>
              </div>
            </div>

            {bothPlansHavePrice && (
              <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="font-mono text-[#4E5968] dark:text-slate-300 break-keep">
                  {validPricedPlans
                    .map(
                      (p) =>
                        `${p.planNum}안 ${p.ev.finalNetPrice.toLocaleString()}원`
                    )
                    .join(' vs ')}
                </span>
                <span className="font-mono font-extrabold text-[#E60012] dark:text-[#FF4D5A] whitespace-nowrap ml-auto">
                  {(() => {
                    const nets = validPricedPlans.map((p) => p.ev.finalNetPrice);
                    if (validPricedPlans.length === 2) {
                      const diff = nets[1] - nets[0];
                      return `차액 ${diff > 0 ? `+${diff.toLocaleString()}` : diff.toLocaleString()}원`;
                    }
                    const maxDiff = Math.max(...nets) - Math.min(...nets);
                    return `최대차액 ${maxDiff.toLocaleString()}원`;
                  })()}
                </span>
              </div>
            )}
          </div>

          {!embedded && (
            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openShareModal(isModelMasked)}
                className="w-full min-h-[42px] py-3.5 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Link2 className="w-4 h-4 shrink-0" />
                <span>고객 견적 링크 발송</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewDocTab('proposal');
                  setStageMode('preview');
                  scrollToTopInstant();
                }}
                className="w-full min-h-[42px] py-3.5 px-5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer schedule-tactile"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>A4 제안서 완성 · 인쇄/공유 →</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==================== 우측/전체 A4 원페이지 공식 제안서 프리뷰 렌더러 ====================
  const renderProposalPreviewPane = (embedded: boolean) => {
    return (
      <div
        className={`${
          embedded
            ? 'flex-1 h-full min-h-0 overflow-hidden'
            : 'min-h-[calc(100dvh-var(--app-header-h,54px))]'
        } w-full flex flex-col ${
          isDark ? 'bg-[#0B1120]' : 'bg-[#E9EDF2]'
        }`}
      >
        {/* 상단 엔터프라이즈 액션바 (ProposalPreview 1:1 패리티) */}
        <header
          className={`no-print sticky ${
            embedded ? 'top-0' : 'top-[var(--app-header-h,54px)]'
          } z-30 shrink-0 w-full backdrop-blur-md border-b px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 ${
            isDark
              ? 'bg-[#131C2E]/95 border-white/10 text-slate-100'
              : 'bg-white/95 border-[#E5E8EB] text-[#191F28]'
          }`}
        >
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {!embedded && (
              <button
                type="button"
                onClick={() => {
                  setStageMode('input');
                  scrollToTopInstant();
                }}
                className={`min-[680px]:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-100'
                    : 'bg-[#F8FAFC] border-[#D1D6DB] text-[#191F28]'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400" />
                <span>조건 수정</span>
              </button>
            )}

            {/* 제안서 / Hi웅진플랜 안내서 탭 전환 */}
            <div
              className={`inline-flex items-center p-0.5 rounded-lg border shrink-0 ${
                isDark
                  ? 'bg-[#0B1120] border-white/10'
                  : 'bg-[#F2F4F6] border-[#E5E8EB]'
              }`}
            >
              <button
                type="button"
                onClick={() => setPreviewDocTab('proposal')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                  previewDocTab === 'proposal'
                    ? isDark
                      ? 'bg-[#60A5FA] text-[#0B1120] shadow-xs'
                      : 'bg-[#191F28] text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>롯데 플랜 제안서</span>
              </button>

              {!activeDraft.hideWoongjinFreed && (
                <button
                  type="button"
                  onClick={() => setPreviewDocTab('freed-guide')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-extrabold text-xs transition cursor-pointer whitespace-nowrap ${
                    previewDocTab === 'freed-guide'
                      ? 'bg-[#1B64DA] text-white shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-[#4E5968] hover:text-[#191F28]'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Hi웅진플랜</span>
                  {woongjinTotalAccounts > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[11px]">
                      {woongjinTotalAccounts}
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* 다중 안 빠른 전환 탭 */}
            {plans.length >= 2 && (
              <>
                <div
                  className={`inline-flex flex-wrap items-center p-0.5 rounded-lg border shrink-0 ${
                    isDark
                      ? 'bg-[#0B1120] border-white/10'
                      : 'bg-[#F2F4F6] border-[#E5E8EB]'
                  }`}
                >
                  {plans.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePlanIdx(idx)}
                      className={`px-2.5 py-1 rounded-md font-extrabold text-xs tabular-nums transition cursor-pointer whitespace-nowrap ${
                        safeActiveIdx === idx
                          ? 'bg-[#1B64DA] text-white shadow-xs'
                          : isDark
                          ? 'text-slate-400 hover:text-white'
                          : 'text-[#4E5968] hover:text-[#191F28]'
                      }`}
                    >
                      {formatPlanTabBadge(idx)}
                    </button>
                  ))}
                </div>

                {!embedded && (
                  <button
                    type="button"
                    onClick={handleConfirmCurrentPlan}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111827] dark:bg-blue-600 text-white text-[11.5px] font-extrabold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3 h-3" />
                    <span>{safeActiveIdx + 1}안 확정</span>
                  </button>
                )}
              </>
            )}

            {!embedded && (
              <button
                type="button"
                onClick={handleToggleHideWoongjinFreed}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeDraft.hideWoongjinFreed
                    ? 'bg-[#191F28] border-[#191F28] text-white dark:bg-blue-600 dark:border-blue-500'
                    : isDark
                    ? 'bg-[#1E293B] border-white/10 text-slate-300 hover:text-white'
                    : 'bg-white border-[#E5E8EB] text-[#4E5968] hover:text-[#191F28]'
                }`}
              >
                {activeDraft.hideWoongjinFreed ? (
                  <EyeOff className="w-3 h-3 text-white" />
                ) : (
                  <Eye className="w-3 h-3 text-[#1B64DA]" />
                )}
                <span>
                  {activeDraft.hideWoongjinFreed ? '프리드 숨김중' : '프리드 표시'}
                </span>
              </button>
            )}

            {isMobilePhone && !embedded && (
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
                <span>
                  {mobileReadableMode ? '모바일 스토리뷰' : 'A4 인쇄비율'}
                </span>
              </button>
            )}
          </div>

          {/* 우측 발송 · 카톡 · 고객저장 · 저장/인쇄 액션 그룹 */}
          <div className="flex items-center gap-1.5 flex-wrap shrink-0 ml-auto">
            <div className="relative">
              <button
                ref={shareLinkBtnRef}
                type="button"
                onClick={() => {
                  setIsSavePrintOpen(false);
                  setIsShareMenuOpen((v) => !v);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-extrabold text-xs shadow-xs transition cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>고객 공유 링크</span>
                <ChevronDown className="w-3 h-3 opacity-85" />
              </button>

              <ViewportSafePopover
                isOpen={isShareMenuOpen}
                onClose={() => setIsShareMenuOpen(false)}
                anchorRef={shareLinkBtnRef}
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
                  <span className="text-xs font-black">
                    롯데 플랜 고객 스토리 뷰어 링크 발송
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
                  onClick={() => openShareModal(true)}
                  className="w-full text-left px-3.5 py-3 rounded-xl bg-[#191F28] dark:bg-[#1E293B] hover:bg-[#262F3D] text-white transition flex items-start gap-2.5 cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-black flex items-center gap-1.5">
                      <span>모델가림 보안 링크 발송</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8] text-white text-[10.5px] font-extrabold">
                        타점 비교방지
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 font-medium mt-0.5">
                      모델명 앞 3자리만 공개하고 뒷자리 *** 마스킹 전송
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openShareModal(false)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-start gap-2.5 cursor-pointer ${
                    isDark
                      ? 'bg-[#0B1120] hover:bg-slate-800 border-white/10 text-slate-100'
                      : 'bg-[#F8FAFC] hover:bg-[#EFF6FF] border-[#E5E8EB] text-[#191F28]'
                  }`}
                >
                  <FileText className="w-4 h-4 text-[#1B64DA] dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-black">
                      전체 모델명 공개 링크 발송
                    </div>
                    <div
                      className={`text-[11px] font-medium mt-0.5 ${
                        isDark ? 'text-slate-400' : 'text-[#4E5968]'
                      }`}
                    >
                      원본 모델코드 전체를 그대로 포함해 전송
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openShareModal(false, true)}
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
                      className={`text-[11px] font-medium mt-0.5 ${
                        isDark ? 'text-slate-300' : 'text-[#374151]'
                      }`}
                    >
                      고객 뷰어에서 카드 사용금액·프리드 갯수 변경 차단
                    </div>
                  </div>
                </button>
              </ViewportSafePopover>
            </div>

            {!embedded && (
              <button
                type="button"
                onClick={() => setIsSaveToCrmOpen(true)}
                className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg font-extrabold text-xs border transition cursor-pointer whitespace-nowrap ${
                  isDark
                    ? 'bg-[#1E293B] border-white/10 text-slate-100 hover:bg-[#273549]'
                    : 'bg-white border-[#D1D6DB] text-[#191F28] hover:bg-[#F2F4F6]'
                }`}
              >
                <Save className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>고객저장</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyKakao}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold border transition cursor-pointer whitespace-nowrap ${
                copiedKakao
                  ? 'bg-[#111827] text-white border-[#111827] dark:bg-blue-600 dark:border-blue-500'
                  : isDark
                  ? 'bg-[#1E293B] border-white/10 text-slate-100 hover:bg-[#273549]'
                  : 'bg-white border-[#D1D6DB] text-[#191F28] hover:bg-[#F2F4F6]'
              }`}
            >
              {copiedKakao ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400" />
                  <span>카톡 문구</span>
                </>
              )}
            </button>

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
                className={`inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg font-extrabold text-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap ${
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
                      : '저장중...'
                    : '저장 · 인쇄'}
                </span>
                {!isGuideTab && isModelMasked && (
                  <span className="px-1.5 py-0.2 rounded bg-[#1D4ED8] text-white text-[10.5px] font-black">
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
                  <span className="text-xs font-black">
                    롯데 플랜 A4 제안서 저장 · 인쇄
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
                      onClick={() => handleDownloadImage(true)}
                      className="w-full text-left px-3 py-2.5 rounded-xl bg-[#191F28] dark:bg-[#1E293B] hover:bg-[#262F3D] text-white transition flex items-start gap-2.5 cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-black flex items-center gap-1.5">
                          <span>모델가림 이미지 저장</span>
                          <span className="px-1.5 py-0.2 rounded bg-[#1D4ED8] text-white text-[10.5px] font-extrabold">
                            비교방지
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 font-medium mt-0.5">
                          앞 3자리만 표시하고 뒷자리 *** 마스킹 저장
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadImage(false)}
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
                            : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] border-[#CBD5E1] text-[#111827]'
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
                          : 'bg-[#F8FAFC] hover:bg-[#F2F4F6] border-[#E5E8EB] text-[#191F28]'
                      }`}
                    >
                      <Printer className="w-3.5 h-3.5 text-[#1D4ED8]" />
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
                          ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#BFDBFE] text-[#1D4ED8] dark:text-blue-300'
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
                        <span>화면 · 카톡 모델가림</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                          isModelMasked
                            ? 'bg-[#1D4ED8] text-white'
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
                      onClick={() => handleDownloadImage(false)}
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
                      <Printer className="w-4 h-4 text-[#1D4ED8]" />
                      <span>안내서 A4 인쇄</span>
                    </button>
                  </>
                )}
              </ViewportSafePopover>
            </div>
          </div>
        </header>

        {/* 중앙 2D Auto-Fit A4 원페이지 종이 뷰포트 (ProposalPreview 1:1 패리티) */}
        <div
          ref={viewportRef}
          data-scroll-container={embedded ? 'true' : undefined}
          className={`print-stage w-full flex items-start justify-center overflow-x-hidden p-2 sm:p-4 pb-16 ${
            embedded
              ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]'
              : 'flex-1'
          }`}
        >
          <div
            style={
              useMobileFluid || isPrinting
                ? { width: '100%', height: 'auto' }
                : {
                    width: `${Math.round(SHEET_WIDTH * scale)}px`,
                    height: `${Math.round(sheetH * scale)}px`,
                  }
            }
            className={`sheet-scale-wrapper relative shrink-0 ${
              useMobileFluid || isPrinting
                ? 'w-full overflow-visible'
                : 'overflow-hidden'
            }`}
          >
            {previewDocTab === 'proposal' && (
              <div
                id="sheet-proposal"
                ref={proposalRef}
                style={
                  useMobileFluid || isPrinting
                    ? {
                        width: '100%',
                        minWidth: 0,
                        height: 'auto',
                        transform: 'none',
                      }
                    : {
                        width: `${SHEET_WIDTH}px`,
                        minWidth: `${SHEET_WIDTH}px`,
                        height: 'auto',
                        transform: `scale(${scale})`,
                        transformOrigin: 'top left',
                      }
                }
                className={`@container print-sheet shrink-0 bg-white rounded-[3px] shadow-[0_6px_28px_rgba(15,23,42,0.08)] border border-[#CBD5E1] overflow-hidden p-4 sm:p-6 lg:p-8 space-y-5 text-[#111827] ${
                  useMobileFluid ? 'mobile-fluid-sheet' : ''
                }`}
              >
                {/* 1) 공식 A4 원페이지 문서 헤더 */}
                <div className="border-b-2 border-[#111827] pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-black tracking-widest text-[#111827] uppercase whitespace-nowrap">
                        LOTTE HIMART
                      </span>
                      <span className="text-xs font-bold text-[#4B5563] break-keep">
                        {shortBranch
                          ? `${shortBranch} 롯데 플랜 공식 견적 제안서`
                          : '롯데 플랜 공식 견적 제안서'}
                      </span>
                      {plans.length >= 2 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] bg-[#111827] text-white text-[10.5px] font-bold whitespace-nowrap">
                          제안 {safeActiveIdx + 1}안
                        </span>
                      )}
                      {activeCustomer && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#F3F4F6] border border-[#D1D5DB] text-[#111827] text-[11px] font-bold whitespace-nowrap">
                          <User className="w-3 h-3 shrink-0" />
                          {activeCustomer.name} 고객님 귀하
                        </span>
                      )}
                    </div>
                    <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] break-keep leading-tight">
                      {proposalTitle}
                    </h1>
                  </div>

                  <div className="flex flex-col @min-[580px]:items-end gap-1 max-w-full @min-[580px]:text-right">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] text-xs font-bold text-[#111827] break-keep max-w-full self-start @min-[580px]:self-end">
                      <CreditCard className="w-3.5 h-3.5 text-[#374151] shrink-0" />
                      {activeDraft.isPlanServiceApplied
                        ? `롯데 플랜 (월 ${activeDraft.selectedSpend}만 × ${calc.effectiveMonths}M · ${
                            activeDraft.cardUsageMode === 'no_card'
                              ? '미사용'
                              : '사용'
                          }${
                            calc.installmentSchedule.isInstallment
                              ? ` · ${calc.installmentSchedule.installmentLabel}`
                              : ''
                          })`
                        : `롯데 플랜 카드 (${calc.installmentSchedule.installmentLabel})`}
                    </span>
                    <span className="text-[11px] font-medium text-[#6B7280] tabular-nums">
                      발행일 {todayText}
                    </span>
                  </div>
                </div>

                {/* 2) A4 원페이지 3단 스토리 요약표 (① 결제가 → ② 청구할인 후 실청구액 → ③ 최종 혜택가) */}
                <LottePlanTopThreeStageBanner
                  state={calc.planData}
                  useMobileFluid={useMobileFluid}
                />

                {!activeDraft.hideWoongjinFreed && (
                  <PreedPromotionTriggerBanner
                    variant="woongjin"
                    currentCounts={
                      activeDraft.hideWoongjinFreed
                        ? EMPTY_WOONGJIN_COUNTS
                        : activeDraft.woongjinCounts
                    }
                    supportPeriodMonths={36}
                    maxSelectableCount={MAX_FREED_ACCOUNTS}
                    onSelectCounts={handleApplyWoongjinPromo}
                    lottePlanContext={{
                      isPlanApplied: activeDraft.isPlanServiceApplied,
                      spendManwon: activeDraft.selectedSpend,
                      cardUsageMode: activeDraft.cardUsageMode,
                    }}
                  />
                )}

                {/* 3) STEP 1: 품목 요약 카드 (모델명 기본 숨김 + 팝업 확인 버튼) */}
                <ProposalGeneralItemsPopupCard
                  items={activeGenSummary.displayItems}
                  totalSum={calc.totalPrice}
                  finalNetTotal={calc.finalNetPrice}
                  showOnlinePriceComparison={Boolean(
                    activeDraft.showOnlinePriceComparison
                  )}
                  fmtCat={fmtCat}
                  fmtModel={fmtModel}
                  stepBadge="STEP 1"
                  hideFooterSumRow
                />

                {/* 4) STEP 2: 3단계 스토리형 할인 · 청구할인(할부 월별 청구 + 팝업) · 최종 혜택가 산출 원장 */}
                <LottePlanStoryWaterfallCard
                  planData={calc.planData}
                  stepBadge="STEP 2"
                />

                {/* 5) 36개월 명세서 흐름 & 웅진프리드 상조결합 100% 환급 직결 블록 (고객 뷰어와 1:1 동일) */}
                <LottePlanMonthlyFlowSheetBox
                  simState={lotteProposalState}
                  payPrice={calc.cardPayAmount}
                />

                {/* 6) 롯데 플랜 카드 정산 안내 (단정한 2열 요약) */}
                <div className="rounded-[4px] bg-[#F9FAFB] border border-[#D1D5DB] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="flex items-center gap-1.5 font-extrabold text-[#111827]">
                      <Info className="w-4 h-4 text-[#374151]" />
                      <span>롯데 플랜 카드 정산 및 실적 산정 기준</span>
                    </span>
                    <span className="text-[11px] font-medium text-[#6B7280]">
                      {activeDraft.cardUsageMode === 'no_card'
                        ? woongjinTotalAccounts > 0
                          ? '카드 미사용 · Hi웅진플랜 청구할인 상쇄형'
                          : '카드 미사용 · 월 미사용 청구 반영'
                        : activeDraft.isPlanServiceApplied
                        ? `결제 익월부터 매월 1일~말일 월 ${activeDraft.selectedSpend}만원 사용 기준`
                        : '기본 혜택 적용 기준'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 @min-[520px]:grid-cols-2 gap-2">
                    <div className="p-2 rounded-[4px] bg-white border border-[#E5E7EB] break-keep text-[#374151]">
                      <CheckCircle2 className="w-3.5 h-3.5 inline text-[#374151] mr-1" />
                      캐시백 입금: <strong className="text-[#111827]">결제일 익월 말일</strong> 입금
                    </div>
                    <div className="p-2 rounded-[4px] bg-white border border-[#E5E7EB] break-keep text-[#374151]">
                      <CheckCircle2 className="w-3.5 h-3.5 inline text-[#374151] mr-1" />
                      롤라머니 적립: <strong className="text-[#111827]">결제 후 1주일 내</strong> 적립 (로카앱 현금교환)
                    </div>
                  </div>
                </div>

                {/* 7) 웅진프리드라이프 상조결합 법적 필수 고지 */}
                <PreedSafetyGuideBox
                  hasHiPlus={false}
                  hasGeneralHiPreed={false}
                  hasWoongjinPlanFreed={woongjinTotalAccounts > 0}
                />

                {/* 8) 문서 하단 푸터 */}
                <div className="pt-2 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#6B7280]">
                  <span>{storeDisplayName} 롯데 플랜 공식 견적 제안서</span>
                  <span>상담일 기준 프로모션 · 카드사 정책에 따라 변동 가능</span>
                </div>
              </div>
            )}

            <ProposalPreviewFreedGuide
              activeTab={isGuideTab ? 'guide-sub' : 'proposal'}
              guideHiSummary={guideWoongjinSummary}
              guideSheetRef={freedGuideRef}
              isGuideTab={isGuideTab}
              isPrinting={isPrinting}
              isWoongjinPlanMode={true}
              representativePeriod={36}
              scale={scale}
              useMobileFluid={useMobileFluid}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`w-full flex-1 flex flex-col bg-[#F2F4F6] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100 transition-colors ${
        isLockedStageHeight
          ? 'min-[680px]:h-[calc(100dvh-var(--app-header-h,54px))] min-[680px]:max-h-[calc(100dvh-var(--app-header-h,54px))] min-[680px]:overflow-hidden print:h-auto print:max-h-none print:overflow-visible'
          : ''
      }`}
    >
      {/* ==================== 폴드8 / 태블릿 / PC 3-모드 스테이지 컨트롤 바 (AppMainShellView 1:1 패리티) ==================== */}
      <div
        className={`hidden min-[680px]:flex shrink-0 items-center justify-between gap-2 px-4 sm:px-5 py-2 border-b no-print flex-wrap ${
          isDark
            ? 'bg-[#131C2E] border-white/10 text-slate-300'
            : 'bg-white border-[#E5E8EB] text-[#4E5968]'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
          <Columns2 className="w-3.5 h-3.5 text-[#1B64DA] dark:text-[#60A5FA] shrink-0" />
          <span className="truncate">
            화면 모드 ·{' '}
            <strong className={isDark ? 'text-white' : 'text-[#191F28]'}>
              {stageMode === 'split'
                ? '좌우 동시 비교 상담'
                : stageMode === 'preview'
                ? '제안서 실시간 미리보기'
                : '플랜 견적 입력 집중'}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap ml-auto">
          {stageMode === 'split' && (
            <div
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${
                isDark
                  ? 'bg-[#0B1120] border-white/10 text-slate-300'
                  : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#4E5968]'
              }`}
              title="중앙 구분선을 드래그하거나 비율 버튼을 눌러 입력칸·미리보기 폭을 조절하세요"
            >
              <span className="text-[10.5px] opacity-80 whitespace-nowrap">
                비율 {Math.round(quoteSplitPct)}:{100 - Math.round(quoteSplitPct)}
              </span>
              {[
                { pct: 32, label: '3:7' },
                { pct: 44, label: '기본' },
                { pct: 50, label: '5:5' },
                { pct: 58, label: '6:4' },
              ].map((preset) => {
                const isActivePreset =
                  Math.abs(quoteSplitPct - preset.pct) <= 2;
                return (
                  <button
                    key={preset.pct}
                    type="button"
                    onClick={() => updateQuoteSplitPct(preset.pct)}
                    className={`px-1.5 py-0.5 rounded text-[10.5px] font-black transition cursor-pointer whitespace-nowrap ${
                      isActivePreset
                        ? 'bg-[#1B64DA] text-white'
                        : isDark
                        ? 'hover:bg-slate-800 text-slate-300'
                        : 'hover:bg-[#E5E8EB] text-[#4E5968]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}

          <div
            className={`inline-flex items-center p-0.5 rounded-lg border ${
              isDark
                ? 'bg-[#0B1120] border-white/10'
                : 'bg-[#F2F4F6] border-[#E5E8EB]'
            }`}
          >
            {(
              [
                { id: 'input', label: '입력 집중' },
                { id: 'preview', label: '제안서 미리보기' },
                { id: 'split', label: '좌우 동시 보기' },
              ] as const
            ).map((opt) => {
              const active = stageMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (stageMode !== opt.id) {
                      setStageMode(opt.id);
                      scrollToTopInstant();
                    }
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer schedule-tactile whitespace-nowrap ${
                    active
                      ? isDark
                        ? 'bg-[#60A5FA] text-[#0B1120] shadow-xs'
                        : 'bg-white text-[#191F28] shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-[#4E5968] hover:text-[#191F28]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {stageMode === 'input' && (
            <button
              type="button"
              onClick={() => {
                setPreviewDocTab('proposal');
                setStageMode('preview');
                scrollToTopInstant();
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#111827] dark:bg-blue-600 hover:bg-[#1F2937] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap transition shadow-xs"
            >
              제안서 완성 · 공유하기 →
            </button>
          )}
        </div>
      </div>

      {/* ==================== 3-모드 스테이지 본문 ==================== */}
      {isEmbeddedSplit ? (
        <div
          ref={splitGridRef}
          style={{ ['--quote-left-pct' as any]: `${quoteSplitPct}%` }}
          className="flex-1 min-h-0 w-full flex flex-col min-[680px]:grid min-[680px]:grid-cols-[minmax(220px,var(--quote-left-pct))_10px_minmax(250px,1fr)] min-[680px]:grid-rows-[minmax(0,1fr)] min-[680px]:overflow-hidden print:block print:h-auto print:overflow-visible"
        >
          {/* 좌측 입력 스튜디오: 독립 스크롤 */}
          <div
            data-scroll-container="true"
            className="min-[680px]:h-full min-[680px]:min-h-0 min-[680px]:overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] min-w-0 no-print"
          >
            {renderInputStudio(true)}
          </div>

          {/* 중앙 드래그 비율 구분선 */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="입력창과 미리보기 비율 조절"
            title="좌우로 끌어 비율 조절 (더블클릭 시 기본 비율 복원)"
            onPointerDown={handleSplitPointerDown}
            onPointerMove={handleSplitPointerMove}
            onPointerUp={handleSplitPointerUp}
            onPointerCancel={handleSplitPointerUp}
            onDoubleClick={() => updateQuoteSplitPct(DEFAULT_QUOTE_SPLIT_PCT)}
            className={`hidden min-[680px]:flex h-full min-h-0 items-center justify-center cursor-col-resize touch-none select-none border-x transition-colors no-print ${
              isDraggingSplit
                ? 'bg-[#EFF6FF] dark:bg-blue-500/20 border-[#1B64DA]'
                : 'bg-[#F2F4F6] dark:bg-slate-900/80 border-[#E5E8EB] dark:border-white/10 hover:bg-[#EFF6FF] dark:hover:bg-blue-500/15'
            }`}
          >
            <span
              className={`w-1 h-12 rounded-full transition-colors ${
                isDraggingSplit
                  ? 'bg-[#1B64DA]'
                  : 'bg-[#9CA3AF] dark:bg-slate-600'
              }`}
            />
          </div>

          {/* 우측 제안서 미리보기: 상단 액션바 고정 + 내부 독립 스크롤 */}
          <div className="hidden min-[680px]:flex min-[680px]:flex-col min-[680px]:h-full min-[680px]:min-h-0 min-[680px]:overflow-hidden min-w-0 print:block print:h-auto print:overflow-visible">
            {renderProposalPreviewPane(true)}
          </div>
        </div>
      ) : stageMode === 'preview' ? (
        <div className="flex-1 w-full print:h-auto print:overflow-visible">
          {renderProposalPreviewPane(false)}
        </div>
      ) : (
        <div className="flex-1 w-full">{renderInputStudio(false)}</div>
      )}

      {/* 할부 월별 청구 내역 상세 팝업 모달 */}
      <LottePlanInstallmentPopupModal
        isOpen={isInstallmentPopupOpen}
        onClose={() => setIsInstallmentPopupOpen(false)}
        schedule={calc.installmentSchedule}
        cardUsageMode={activeDraft.cardUsageMode}
      />

      {/* 고객 공유 링크 발송 모달 (다중 안 1~6안 전체 포함) */}
      <ShareQuoteLinkModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        state={lotteProposalState}
        customerName={activeCustomer?.name || ''}
        customerPhone={activeCustomer?.phone || ''}
        initialMaskModels={shareInitialMasked}
        initialLockModification={shareInitialLock}
        isDark={isDark}
      />

      {/* CRM 고객 장부 저장 모달 */}
      <SaveToCrmModal
        isOpen={isSaveToCrmOpen}
        onClose={() => setIsSaveToCrmOpen(false)}
        state={lotteProposalState}
        activeCustomer={activeCustomer}
        onSavedSuccess={(savedCust) => {
          setActiveCustomer(savedCust);
          setIsSaveToCrmOpen(false);
        }}
      />
    </div>
  );
};
