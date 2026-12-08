import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  CheckCircle2,
  Coins,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Link2,
  Lock,
  Info,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { FileText } from 'lucide-react';
import {
  exportNodeToHighDpiA4Pdf,
  HIGH_DPI_PIXEL_RATIO,
  waitForPrintFontsAndPaint,
} from '../utils/highDpiPrintExport';
import {
  buildProposalStateFromLottePlan,
  calculateLottePlanBillingBreakdown,
  getRecommendedWoongjinCountsForSpend,
  HiPlusCounts,
  HiPlusKey,
  LOTTE_PLAN_TIER_MATRIX,
  LottePlanCardUsageMode,
  MAX_FREED_ACCOUNTS,
  WOONGJIN_PLAN_FREED_PLANS,
} from '../types/proposal';
import { scrollToTopInstant } from '../utils/mobileQaRuntime';
import {
  maskEmbeddedModelInCategory,
  maskModelCodeAfter3,
} from '../utils/modelMasker';
import { getEffectiveStoreDisplayName } from '../utils/shareQuoteCodec';
import { inferCategoryFromModelCode } from '../utils/aiImageParser';
import { SurfaceCard } from './ui/SurfaceCard';
import { LedgerRow } from './ui/LedgerRow';
import { ViewportSafePopover } from './ui/ViewportSafePopover';
import { FormattedMoneyInput } from './FormattedMoneyInput';
import { ShareQuoteLinkModal } from './ShareQuoteLinkModal';
import { ProposalPreviewFreedGuide } from './ProposalPreviewFreedGuide';
import { PreedSafetyGuideBox } from './ProposalComplianceBlocks';

interface LottePlanCalcViewProps {
  onBackToHome: () => void;
  backLabel?: string;
}

interface LotteItem {
  id: string;
  category: string;
  modelName: string;
  quantity: number;
  unitPrice: number;
}

type PlanSpendTarget = 70 | 120 | 200;
type PlanMonths = 12 | 24 | 36;

const GENERAL_CATEGORY_PRESETS = [
  'TV',
  '냉장고',
  '김치냉장고',
  '세탁기',
  '건조기',
  '워시타워',
  '에어컨',
  '의류관리기',
  '청소기',
  '로봇청소기',
  '공기청정기',
  '식기세척기',
  '전기레인지',
  '정수기',
  '안마의자',
  '노트북',
  '컴퓨터',
  '모바일',
];

const EMPTY_WOONGJIN_COUNTS: HiPlusCounts = {
  hi72: 0,
  hi90: 0,
  hi108: 0,
};

export const LottePlanCalcView: React.FC<LottePlanCalcViewProps> = ({
  onBackToHome: _onBackToHome,
  backLabel: _backLabel,
}) => {
  // 단계 전환 상태 ('input' | 'preview', 기본값 'input')
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [previewDocTab, setPreviewDocTab] = useState<'proposal' | 'freed-guide'>(
    'proposal'
  );

  // 스마트폰 물리 뒤로가기 연동: 제안서 화면('preview')일 때 뒤로가기를 누르면 조건 입력('input')으로 복귀
  useEffect(() => {
    if (step === 'preview') {
      try {
        window.history.pushState({ appGuard: true, tag: 'lotte-preview' }, '');
      } catch {
        // ignore
      }
    }
    (window as any).__subViewBackHandler = () => {
      if (step === 'preview') {
        if (previewDocTab === 'freed-guide') {
          setPreviewDocTab('proposal');
          scrollToTopInstant();
          return true;
        }
        setStep('input');
        scrollToTopInstant();
        return true;
      }
      return false;
    };
    return () => {
      delete (window as any).__subViewBackHandler;
    };
  }, [step, previewDocTab]);

  // 1) 품목 및 할인 상태
  const [items, setItems] = useState<LotteItem[]>([
    {
      id: `lotte-item-1`,
      category: '',
      modelName: '',
      quantity: 1,
      unitPrice: 0,
    },
  ]);
  const [instantDiscount, setInstantDiscount] = useState<number>(0);
  const [lpointUsed, setLpointUsed] = useState<number>(0);
  const [extraCashback, setExtraCashback] = useState<number>(0);

  // 2) 롯데 플랜 제휴카드 기본 혜택 3종 ON/OFF
  const [useBaseCashback40k, setUseBaseCashback40k] = useState<boolean>(true);
  const [useBillingDiscount5p, setUseBillingDiscount5p] = useState<boolean>(true);
  const [useLolaMoney3p, setUseLolaMoney3p] = useState<boolean>(true);

  // 3) 플랜 서비스 신청 (ON/OFF 선택) 및 3×3 약정 구간
  const [isPlanServiceApplied, setIsPlanServiceApplied] = useState<boolean>(true);
  const [selectedSpend, setSelectedSpend] = useState<PlanSpendTarget>(120);
  const [selectedMonths, setSelectedMonths] = useState<PlanMonths>(24);

  // 4) 웅진플랜프리드 (Hi웅진플랜 · 36개월 청구할인 전용 · 최대 12구좌) 및 카드 사용 여부
  const [cardUsageMode, setCardUsageMode] =
    useState<LottePlanCardUsageMode>('use_card');
  const [woongjinCounts, setWoongjinCounts] = useState<HiPlusCounts>({
    ...EMPTY_WOONGJIN_COUNTS,
  });

  const woongjinTotalAccounts =
    (woongjinCounts.hi72 || 0) +
    (woongjinCounts.hi90 || 0) +
    (woongjinCounts.hi108 || 0);
  const canAddMoreWoongjin = woongjinTotalAccounts < MAX_FREED_ACCOUNTS;

  // 웅진플랜프리드 구좌가 없어지면 프리드 가이드 탭 자동 복귀
  useEffect(() => {
    if (woongjinTotalAccounts === 0 && previewDocTab === 'freed-guide') {
      setPreviewDocTab('proposal');
    }
  }, [woongjinTotalAccounts, previewDocTab]);

  // 내보내기 / 복사 / 고객 견적 링크 공유 상태
  const proposalRef = useRef<HTMLDivElement>(null);
  const freedGuideRef = useRef<HTMLDivElement>(null);
  const savePrintBtnRef = useRef<HTMLButtonElement>(null);
  const shareLinkBtnRef = useRef<HTMLButtonElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [, setExportingMode] = useState<'full' | 'masked' | null>(null);
  const [isModelMasked, setIsModelMasked] = useState(false);
  const [tempMaskOverride, setTempMaskOverride] = useState<boolean | null>(null);
  const [isSavePrintOpen, setIsSavePrintOpen] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareInitialMasked, setShareInitialMasked] = useState(false);
  const storeDisplayName = getEffectiveStoreDisplayName();
  const effectiveMaskModels =
    tempMaskOverride !== null ? tempMaskOverride : isModelMasked;

  const openShareModal = (masked: boolean) => {
    setIsShareMenuOpen(false);
    setShareInitialMasked(masked);
    setIsShareModalOpen(true);
  };

  const fmtModel = (raw?: string | null) =>
    effectiveMaskModels ? maskModelCodeAfter3(raw) : (raw || '').trim();
  const fmtCat = (raw?: string | null) =>
    effectiveMaskModels ? maskEmbeddedModelInCategory(raw) : (raw || '').trim();
  const [copiedKakao, setCopiedKakao] = useState<boolean>(false);

  // 초기화 핸들러
  const handleResetAll = () => {
    setItems([
      {
        id: `lotte-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: '',
        modelName: '',
        quantity: 1,
        unitPrice: 0,
      },
    ]);
    setInstantDiscount(0);
    setLpointUsed(0);
    setExtraCashback(0);
    setUseBaseCashback40k(true);
    setUseBillingDiscount5p(true);
    setUseLolaMoney3p(true);
    setIsPlanServiceApplied(true);
    setSelectedSpend(120);
    setSelectedMonths(24);
    setCardUsageMode('use_card');
    setWoongjinCounts({ ...EMPTY_WOONGJIN_COUNTS });
    setPreviewDocTab('proposal');
  };

  // 웅진플랜프리드 구좌 증감 (1구좌 이상 시 플랜 기간 36개월 자동 고정)
  const handleAdjustWoongjin = (key: HiPlusKey, delta: number) => {
    setWoongjinCounts((prev) => {
      const curTotal =
        (prev.hi72 || 0) + (prev.hi90 || 0) + (prev.hi108 || 0);
      const curVal = prev[key] || 0;
      const nextVal = curVal + delta;
      if (nextVal < 0) return prev;
      if (delta > 0 && curTotal >= MAX_FREED_ACCOUNTS) return prev;
      const nextCounts = { ...prev, [key]: nextVal };
      const nextTotal =
        (nextCounts.hi72 || 0) +
        (nextCounts.hi90 || 0) +
        (nextCounts.hi108 || 0);
      if (nextTotal > 0) {
        setSelectedMonths(36);
      }
      return nextCounts;
    });
  };

  const handleSelectCardUsageMode = (nextMode: LottePlanCardUsageMode) => {
    setCardUsageMode(nextMode);
    if (nextMode === 'no_card') {
      setSelectedMonths(36);
      // 아직 구좌가 0개일 때 '카드 사용 안 하는 경우'를 누르면 현재 플랜 구간과 1:1 상쇄되는 기본 1구좌를 자동 세팅해 편의성 극대화
      if (woongjinTotalAccounts === 0 && isPlanServiceApplied) {
        setWoongjinCounts(getRecommendedWoongjinCountsForSpend(selectedSpend));
      }
    }
  };

  const handleApplyOneToOneMatchPreset = () => {
    setIsPlanServiceApplied(true);
    setSelectedMonths(36);
    setWoongjinCounts(getRecommendedWoongjinCountsForSpend(selectedSpend));
  };

  const handleApplyNoCardMax108Preset = () => {
    setIsPlanServiceApplied(true);
    setSelectedSpend(200);
    setSelectedMonths(36);
    setCardUsageMode('no_card');
    setWoongjinCounts({ hi72: 0, hi90: 0, hi108: 1 });
  };

  // 품목 조작 (ControlPanel.tsx의 일반구매 품목 조작과 동일)
  const handleAddEmptyItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `lotte-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: '',
        modelName: '',
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const handleAddCategoryPreset = (presetCategory: string) => {
    setItems((prev) => {
      if (
        prev.length === 1 &&
        !prev[0].category.trim() &&
        !prev[0].modelName.trim() &&
        prev[0].unitPrice === 0
      ) {
        return [{ ...prev[0], category: presetCategory }];
      }
      return [
        ...prev,
        {
          id: `lotte-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          category: presetCategory,
          modelName: '',
          quantity: 1,
          unitPrice: 0,
        },
      ];
    });
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((it) => it.id !== id);
    });
  };

  const handleUpdateItem = (id: string, patch: Partial<LotteItem>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch } : it))
    );
  };

  // ==================== 실시간 계산 ====================
  const calc = useMemo(() => {
    const totalPrice = items.reduce(
      (acc, it) =>
        acc + (Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1),
      0
    );

    const step1Deduction =
      Math.max(0, instantDiscount) + Math.max(0, lpointUsed);
    const cardPayAmount = Math.max(0, totalPrice - step1Deduction);

    // 기본 혜택 1: 20만원 이상 결제 시 4만원 캐시백
    const eligibleBase40k = cardPayAmount >= 200000 ? 40000 : 0;
    const baseCashback40k = useBaseCashback40k ? eligibleBase40k : 0;

    // 기본 혜택 2: 5% 청구할인 (최대 5만원)
    const rawBilling5p = Math.min(Math.floor(cardPayAmount * 0.05), 50000);
    const billingDiscount5p = useBillingDiscount5p ? rawBilling5p : 0;

    // 기본 혜택 3: 3% 롤라머니 적립 (최대 3만점, 현금 교환 가능)
    const rawLola3p = Math.min(Math.floor(cardPayAmount * 0.03), 30000);
    const lolaMoney3p = useLolaMoney3p ? rawLola3p : 0;

    // 플랜 서비스 신청 시: 추가 2만원 캐시백 자동 합산
    const planExtraCashback20k =
      isPlanServiceApplied && cardPayAmount > 0 ? 20000 : 0;

    // 플랜 선할인 + 웅진플랜프리드(36개월 청구할인 · 카드 사용/미사용 2모드) 정밀 계산
    const billingBreakdown = calculateLottePlanBillingBreakdown({
      cardPayAmount,
      isPlanServiceApplied,
      selectedSpend,
      selectedMonths,
      cardUsageMode,
      woongjinCounts,
    });

    const planPreDiscount = billingBreakdown.rawPlanPreDiscount;

    // 혜택 합산
    const totalCashbackBenefit =
      baseCashback40k + planExtraCashback20k + Math.max(0, extraCashback);
    const totalBillingBenefit =
      billingDiscount5p + billingBreakdown.combinedPlanAndWoongjinBenefit;
    const totalLotteCardBenefit =
      baseCashback40k +
      billingDiscount5p +
      lolaMoney3p +
      planExtraCashback20k +
      billingBreakdown.combinedPlanAndWoongjinBenefit +
      Math.max(0, extraCashback);

    const finalNetPrice = cardPayAmount - totalLotteCardBenefit;

    return {
      totalPrice,
      step1Deduction,
      cardPayAmount,
      baseCashback40k,
      billingDiscount5p,
      lolaMoney3p,
      planExtraCashback20k,
      matchedTier: billingBreakdown.matchedTier,
      effectiveMonths: billingBreakdown.effectiveMonths,
      planPreDiscount,
      billingBreakdown,
      totalCashbackBenefit,
      totalBillingBenefit,
      totalLotteCardBenefit,
      finalNetPrice,
    };
  }, [
    items,
    instantDiscount,
    lpointUsed,
    extraCashback,
    useBaseCashback40k,
    useBillingDiscount5p,
    useLolaMoney3p,
    isPlanServiceApplied,
    selectedSpend,
    selectedMonths,
    cardUsageMode,
    woongjinCounts,
  ]);

  const lotteProposalState = useMemo(
    () =>
      buildProposalStateFromLottePlan({
        items,
        instantDiscount,
        lpointUsed,
        extraCashback,
        baseCashback40k: calc.baseCashback40k,
        planExtraCashback20k: calc.planExtraCashback20k,
        billingDiscount5p: calc.billingDiscount5p,
        lolaMoney3p: calc.lolaMoney3p,
        planPreDiscount: calc.planPreDiscount,
        isPlanServiceApplied,
        selectedSpend,
        selectedMonths: calc.effectiveMonths,
        cardUsageMode,
        woongjinCounts,
      }),
    [
      items,
      instantDiscount,
      lpointUsed,
      extraCashback,
      calc.baseCashback40k,
      calc.planExtraCashback20k,
      calc.billingDiscount5p,
      calc.lolaMoney3p,
      calc.planPreDiscount,
      isPlanServiceApplied,
      selectedSpend,
      calc.effectiveMonths,
      cardUsageMode,
      woongjinCounts,
    ]
  );

  // 제안서 제목
  const validItemNames = items
    .map((it) => fmtCat(it.category))
    .filter(Boolean);
  const proposalTitle =
    validItemNames.length === 0
      ? '롯데 플랜 제휴카드 맞춤 구매 제안서'
      : validItemNames.length === 1
      ? `${validItemNames[0]} 롯데 플랜 맞춤 제안서`
      : `${validItemNames[0]} 외 ${validItemNames.length - 1}건 롯데 플랜 제안서`;

  // 카카오톡 안내문 생성
  const buildKakaoText = () => {
    const bd = calc.billingBreakdown;
    const itemLines = items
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
      '💳 롯데 플랜 제휴카드 맞춤 제안서',
      '==============================',
      '',
      '■ 구매 품목 및 결제 금액',
      ...(itemLines.length > 0
        ? itemLines
        : [`  • 총 행사가 합계: ${calc.totalPrice.toLocaleString()}원`]),
    ];

    if (instantDiscount > 0) {
      lines.push(`  • 즉시할인: -${instantDiscount.toLocaleString()}원`);
    }
    if (lpointUsed > 0) {
      lines.push(`  • L.Point 사용: -${lpointUsed.toLocaleString()}원`);
    }
    lines.push(`▶ 카드 실결제 금액: ${calc.cardPayAmount.toLocaleString()}원`);
    lines.push('');
    lines.push('■ 롯데 플랜 · Hi웅진플랜 혜택 상세');
    if (calc.baseCashback40k > 0) {
      lines.push(
        `  • 기본 캐시백 (20만원 이상 결제): -${calc.baseCashback40k.toLocaleString()}원`
      );
    }
    if (calc.billingDiscount5p > 0) {
      lines.push(
        `  • 5% 청구할인 (최대 5만원): -${calc.billingDiscount5p.toLocaleString()}원`
      );
    }
    if (calc.lolaMoney3p > 0) {
      lines.push(
        `  • 3% 롤라머니 적립 (최대 3만점, 현금 교환 가능): -${calc.lolaMoney3p.toLocaleString()}원`
      );
    }
    if (isPlanServiceApplied) {
      if (calc.planExtraCashback20k > 0) {
        lines.push(
          `  • 플랜 서비스 신청 추가 캐시백: -${calc.planExtraCashback20k.toLocaleString()}원`
        );
      }
      if (cardUsageMode === 'use_card' && calc.planPreDiscount > 0) {
        lines.push(
          `  • 플랜 서비스 선할인 (${selectedSpend}만원 사용조건 / ${calc.effectiveMonths}개월 · 월 청구 면제): -${calc.planPreDiscount.toLocaleString()}원`
        );
      } else if (cardUsageMode === 'no_card' && calc.planPreDiscount > 0) {
        lines.push(
          `  • 플랜 서비스 선할인 (${selectedSpend}만원 / ${calc.effectiveMonths}개월 · 카드 미사용): 결제 시 -${calc.planPreDiscount.toLocaleString()}원 선할인 후 매월 +${bd.planMonthlyChargeIfNoCard.toLocaleString()}원 청구`
        );
      }
    }
    if (bd.woongjinSummary.totalAccounts > 0) {
      if (cardUsageMode === 'no_card') {
        lines.push(
          `  • Hi웅진플랜 청구할인 상쇄 (${bd.woongjinSummary.shortComboLabel} · 카드 미사용): 매월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36개월 (총 -${bd.woongjinTotalDiscount.toLocaleString()}원 청구할인)`
        );
      } else {
        lines.push(
          `  • Hi웅진플랜 추가 청구할인 (${bd.woongjinSummary.shortComboLabel} · 카드 사용): 매월 -${bd.scheduledWoongjinMonthly.toLocaleString()}원 × 36개월 (총 -${bd.woongjinTotalDiscount.toLocaleString()}원 추가 청구할인)`
        );
      }
    }
    if (extraCashback > 0) {
      lines.push(`  • 추가 캐시백: -${extraCashback.toLocaleString()}원`);
    }

    lines.push('');
    lines.push('==============================');
    lines.push(
      `🎁 총 카드·프리드 혜택 합계: -${calc.totalLotteCardBenefit.toLocaleString()}원`
    );
    lines.push(
      `🎯 고객 최종 체감가: ${calc.finalNetPrice.toLocaleString()}원`
    );
    lines.push('==============================');

    if (bd.woongjinSummary.totalAccounts > 0) {
      lines.push('');
      lines.push('[📘 웅진프리드라이프 Hi웅진플랜 안내]');
      lines.push(
        `• 가입 구성: ${bd.woongjinSummary.shortComboLabel} (청구할인 전용 · 현금 캐시백 불가)`
      );
      lines.push(
        `• 납입 및 환급: 1~90회 월 ${bd.woongjinSummary.totalMonthlyDeposit.toLocaleString()}원 납입 + 91~120회(30개월) 0원 거치 후 120개월 만기 시 납입 원금 ${bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 100% 전액 환급 (미이용 시)`
      );
    }

    lines.push('');
    lines.push('[📌 필수 고객 안내사항]');
    lines.push('• 캐시백 입금: 결제일 다음 달 말일 입금');
    lines.push('• 롤라머니 적립: 결제 후 일주일 이내 적립');
    lines.push(
      '• 롤라머니 현금교환 방법: 로카앱 > 포인트·캐시백 메뉴 > 롤라머니 캐시백'
    );
    lines.push(
      cardUsageMode === 'no_card'
        ? '• 카드 미사용 상쇄 안내: 월 약정실적을 사용하지 않아 청구되는 플랜 금액을 Hi웅진플랜 월 청구할인으로 상쇄합니다 (초과 청구할인분은 매월 카드 청구액 한도 내에서만 차감)'
        : `• 플랜 카드 사용기간: 약정 월 사용금액(${selectedSpend}만원)은 결제 다음 달부터 매월 1일 ~ 말일까지 사용 기준`
    );

    return lines.join('\n');
  };

  const handleCopyKakao = async () => {
    try {
      await navigator.clipboard.writeText(buildKakaoText());
      setCopiedKakao(true);
      setTimeout(() => setCopiedKakao(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadImage = async (maskModels = false) => {
    setIsSavePrintOpen(false);
    const targetNode =
      previewDocTab === 'freed-guide' && freedGuideRef.current
        ? freedGuideRef.current
        : proposalRef.current;
    if (!targetNode || isExporting) return;
    setIsExporting(true);
    setExportingMode(maskModels ? 'masked' : 'full');
    setTempMaskOverride(maskModels);
    const prevCss = targetNode.style.cssText;
    try {
      targetNode.style.width = '920px';
      targetNode.style.minWidth = '920px';
      targetNode.style.maxWidth = '920px';
      targetNode.style.transform = 'none';
      await waitForPrintFontsAndPaint();

      const exportH = Math.max(
        640,
        targetNode.scrollHeight || targetNode.offsetHeight || 900
      );
      const dataUrl = await toPng(targetNode, {
        quality: 1,
        pixelRatio: HIGH_DPI_PIXEL_RATIO,
        backgroundColor: '#ffffff',
        width: 920,
        height: exportH,
        cacheBust: true,
        style: {
          transform: 'none',
          boxShadow: 'none',
        },
      });
      const link = document.createElement('a');
      const suffix =
        previewDocTab === 'freed-guide'
          ? 'Hi웅진플랜_핵심가이드'
          : maskModels
          ? '롯데플랜_맞춤제안서_모델가림'
          : '롯데플랜_맞춤제안서';
      link.download = `${suffix}_${new Date()
        .toISOString()
        .slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('제안서 이미지 저장 실패:', err);
    } finally {
      targetNode.style.cssText = prevCss;
      setTempMaskOverride(null);
      setExportingMode(null);
      setIsExporting(false);
    }
  };

  const handleDownloadPdf = async (maskModels = false) => {
    setIsSavePrintOpen(false);
    const targetNode =
      previewDocTab === 'freed-guide' && freedGuideRef.current
        ? freedGuideRef.current
        : proposalRef.current;
    if (!targetNode || isExporting) return;
    setIsExporting(true);
    setExportingMode(maskModels ? 'masked' : 'full');
    setTempMaskOverride(maskModels);
    try {
      await waitForPrintFontsAndPaint();
      const suffix =
        previewDocTab === 'freed-guide'
          ? 'Hi웅진플랜_핵심가이드_A4고화질'
          : maskModels
          ? '롯데플랜_맞춤제안서_모델가림_A4고화질'
          : '롯데플랜_맞춤제안서_A4고화질';
      await exportNodeToHighDpiA4Pdf(
        targetNode,
        `${suffix}_${new Date().toISOString().slice(0, 10)}.pdf`,
        { fixedWidth: 920, pixelRatio: HIGH_DPI_PIXEL_RATIO }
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
    if (typeof maskOverride === 'boolean') {
      setTempMaskOverride(maskOverride);
    }
    try {
      await waitForPrintFontsAndPaint();
      window.print();
    } finally {
      setTempMaskOverride(null);
    }
  };

  const bd = calc.billingBreakdown;

  return (
    <div className="min-h-[calc(100dvh-54px)] w-full bg-[#F2F4F6] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100 flex flex-col items-stretch justify-start pb-12 transition-colors">
      {step === 'preview' && (
        <header
          style={{ top: 'var(--app-header-h, 54px)' }}
          className="no-print sticky z-30 w-full bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#E5E8EB] dark:border-white/10 px-3 sm:px-5 py-2"
        >
          <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setStep('input');
                scrollToTopInstant();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#F2F4F6] text-[#191F28] dark:text-slate-100 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400" />
              <span>조건 수정</span>
            </button>

            <div className="flex items-center gap-1.5 ml-auto">
              <div className="relative">
                <button
                  ref={shareLinkBtnRef}
                  type="button"
                  onClick={() => {
                    setIsSavePrintOpen(false);
                    setIsShareMenuOpen((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-extrabold shadow-xs transition cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>고객 공유 링크</span>
                  <ChevronDown className="w-3 h-3 opacity-85" />
                </button>

                <ViewportSafePopover
                  isOpen={isShareMenuOpen}
                  onClose={() => setIsShareMenuOpen(false)}
                  anchorRef={shareLinkBtnRef}
                  preferredWidth={304}
                  align="end"
                  mobileFullWidth
                  className="rounded-2xl bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-slate-100 border border-[#D1D6DB] dark:border-white/15 shadow-2xl p-3 space-y-2"
                >
                  <div className="px-1 pb-2 flex items-center justify-between border-b border-[#E5E8EB] dark:border-white/10">
                    <span className="text-xs font-black">
                      롯데 플랜 고객 견적 링크 발송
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
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#191F28] dark:bg-slate-800 hover:bg-[#262F3D] text-white transition flex items-start gap-2.5 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-[#FF6B78] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <span>모델가림 보안 링크 발송</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#E60012] text-white text-[10.5px] font-extrabold">
                          비교방지
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 font-medium mt-0.5">
                        모델명 앞 3자리만 공개하고 뒷자리 *** 마스킹
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openShareModal(false)}
                    className="w-full text-left px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#EFF6FF] border border-[#E5E8EB] dark:border-white/10 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400" />
                    <span>전체 모델명 공개 링크 발송</span>
                  </button>
                </ViewportSafePopover>
              </div>

              <button
                type="button"
                onClick={handleCopyKakao}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold border transition cursor-pointer whitespace-nowrap ${
                  copiedKakao
                    ? 'bg-[#059669] text-white border-[#059669]'
                    : 'bg-white dark:bg-slate-800 hover:bg-[#F2F4F6] text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700'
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

              <div className="relative">
                <button
                  ref={savePrintBtnRef}
                  type="button"
                  onClick={() => {
                    setIsShareMenuOpen(false);
                    setIsSavePrintOpen((v) => !v);
                  }}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#191F28] dark:bg-white text-white dark:text-[#191F28] text-xs font-extrabold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting ? '저장중...' : '저장 · 인쇄'}</span>
                  {isModelMasked && (
                    <span className="px-1 py-0.2 rounded bg-[#E60012] text-white text-[10.5px] font-black">
                      가림
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 opacity-80" />
                </button>

                <ViewportSafePopover
                  isOpen={isSavePrintOpen}
                  onClose={() => setIsSavePrintOpen(false)}
                  anchorRef={savePrintBtnRef}
                  preferredWidth={304}
                  align="end"
                  mobileFullWidth
                  className="rounded-2xl bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-slate-100 border border-[#D1D6DB] dark:border-white/15 shadow-2xl p-3 space-y-1.5"
                >
                  <div className="px-1 pb-2 flex items-center justify-between border-b border-[#E5E8EB] dark:border-white/10">
                    <span className="text-xs font-black">
                      롯데 플랜 제안서 이미지 저장 · 인쇄
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSavePrintOpen(false)}
                      className="text-[#8B95A1] hover:text-[#191F28] dark:hover:text-white text-xs font-bold px-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadImage(true)}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-[#191F28] dark:bg-slate-800 hover:bg-[#262F3D] text-white transition flex items-start gap-2.5 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-[#FF6B78] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-black">
                        모델가림 이미지 저장 (앞 3자리만)
                      </div>
                      <div className="text-[11px] text-slate-300 font-medium mt-0.5">
                        비교견적 방지용 *** 마스킹 이미지 저장
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadImage(false)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#EFF6FF] border border-[#E5E8EB] dark:border-white/10 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1B64DA]" />
                    <span>원본 초고화질 이미지 저장 (350DPI)</span>
                  </button>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(true)}
                      className="px-2.5 py-2 rounded-xl bg-[#FFF1F2] dark:bg-slate-800 hover:bg-[#FFE4E6] border border-[#FECDD3] dark:border-white/10 text-[#E60012] dark:text-rose-300 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>모델가림 A4 PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(false)}
                      className="px-2.5 py-2 rounded-xl bg-[#EFF6FF] dark:bg-slate-800 hover:bg-[#DBEAFE] border border-[#BFDBFE] dark:border-white/10 text-[#1D4ED8] dark:text-blue-300 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>원본 A4 PDF</span>
                    </button>
                  </div>

                  <div className="border-t border-[#E5E8EB] dark:border-white/10 my-1" />

                  <button
                    type="button"
                    onClick={() => handlePrint(true)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#FFF1F2] border border-[#E5E8EB] dark:border-white/10 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#E60012]" />
                    <span>모델가림 상태로 인쇄 (앞 3자리만)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrint(false)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] hover:bg-[#F2F4F6] border border-[#E5E8EB] dark:border-white/10 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>원본 제안서 인쇄 (전체 모델명)</span>
                  </button>

                  <div className="border-t border-[#E5E8EB] dark:border-white/10 my-1" />

                  <button
                    type="button"
                    onClick={() => setIsModelMasked((v) => !v)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${
                      isModelMasked
                        ? 'bg-[#FFF1F2] dark:bg-rose-500/15 border-[#FECDD3] text-[#E60012] dark:text-rose-300'
                        : 'bg-white dark:bg-[#0B1120] border-[#E5E8EB] dark:border-white/10 text-[#4E5968] dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {isModelMasked ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>화면·카톡 모델가림</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-[#F2F4F6] dark:bg-slate-800 text-[#191F28] dark:text-white">
                      {isModelMasked ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </ViewportSafePopover>
              </div>
            </div>
          </div>
        </header>
      )}

      <div className="w-full px-3 sm:px-5 pt-4 sm:pt-5">
        {/* ==================== STEP 1: 조건 입력 화면 ==================== */}
        {step === 'input' && (
          <div className="w-full max-w-3xl mx-auto space-y-3">
            {/* 단일 입력 카드 */}
            <SurfaceCard className="p-4 sm:p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E8EB] dark:border-slate-800">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="w-2 h-2 rounded-full bg-[#E60012]" />
                  <h2 className="text-sm sm:text-base font-black text-[#191F28] dark:text-white tracking-tight">
                    롯데 플랜 제휴카드 계산기
                  </h2>
                  <span className="px-2 py-0.5 rounded-md bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300 text-[11px] font-extrabold">
                    선할인 · 캐시백 · 웅진플랜프리드
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#8B95A1] dark:text-slate-400">
                  카드 사용 · 미사용 및 최대 12구좌 실시간 산출
                </span>
              </div>

              {/* 1. 구매 품목 및 행사가 */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs sm:text-sm font-black text-[#191F28] dark:text-slate-50 flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-[#E60012] dark:text-[#FF3B47]" />
                    1. 구매 품목 및 행사가
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleAddEmptyItem}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#1B64DA] hover:bg-[#1554B8] text-white font-extrabold text-xs transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> 품목 추가
                    </button>
                    <button
                      type="button"
                      onClick={handleResetAll}
                      title="전체 초기화"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border border-[#E5E8EB] dark:border-slate-700 font-extrabold text-xs transition cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> 초기화
                    </button>
                  </div>
                </div>

                {/* 빠른 품목명 버튼 */}
                <div className="flex flex-wrap gap-1">
                  {GENERAL_CATEGORY_PRESETS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleAddCategoryPreset(cat)}
                      className="px-2 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/90 hover:bg-[#EFF6FF] dark:hover:bg-blue-500/15 hover:text-[#1B64DA] dark:hover:text-blue-300 text-[#4E5968] dark:text-slate-300 font-extrabold text-[11.5px] border border-[#E5E8EB] dark:border-slate-700 transition cursor-pointer"
                    >
                      +{cat}
                    </button>
                  ))}
                </div>

                {/* 품목 입력 행 */}
                <div className="space-y-2">
                  {items.map((item, idx) => (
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
                            handleUpdateItem(item.id, {
                              category: e.target.value,
                            })
                          }
                          placeholder={`품목명 ${idx + 1}`}
                          className="w-[38%] sm:w-[36%] px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-base sm:text-xs font-bold placeholder:text-xs placeholder:font-medium placeholder:text-[#8B95A1] text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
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
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-base sm:text-xs font-semibold font-mono placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-[#8B95A1] text-[#191F28] dark:text-slate-200 focus:border-[#1B64DA] focus:outline-none"
                        />
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1.5 text-[#8B95A1] hover:text-[#E60012] rounded-lg hover:bg-[#FFF1F2] dark:hover:bg-rose-500/15 transition cursor-pointer shrink-0"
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
                            className="w-full pl-9 pr-5 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-base sm:text-xs font-mono tabular-nums font-extrabold text-right text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-[#8B95A1] dark:text-slate-400 pointer-events-none">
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
                            onValueChange={(numericValue) => {
                              handleUpdateItem(item.id, {
                                unitPrice: Math.max(0, numericValue),
                              });
                            }}
                            placeholder="0"
                            className="w-full pl-12 pr-6 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 sm:text-xs font-black text-[#191F28] dark:text-slate-100 text-right focus:border-[#1B64DA] focus:outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-[#8B95A1] dark:text-slate-400 pointer-events-none">
                            원
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 즉시할인, L.Point 사용, 추가 캐시백 반응형 배치 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <div className="bg-[#F8FAFC] dark:bg-slate-900/70 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                    <label className="text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 block mb-1">
                      (-) 즉시할인 (원)
                    </label>
                    <FormattedMoneyInput
                      stepAmount={10000}
                      value={instantDiscount || ''}
                      onValueChange={(numericValue) =>
                        setInstantDiscount(Math.max(0, numericValue))
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 sm:text-xs font-black text-[#191F28] dark:text-slate-100 text-right focus:border-[#1B64DA] focus:outline-none"
                    />
                  </div>

                  <div className="bg-[#F8FAFC] dark:bg-slate-900/70 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                    <label className="text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 block mb-1">
                      (-) L.Point 사용 (원)
                    </label>
                    <FormattedMoneyInput
                      stepAmount={1000}
                      value={lpointUsed || ''}
                      onValueChange={(numericValue) =>
                        setLpointUsed(Math.max(0, numericValue))
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 sm:text-xs font-black text-[#191F28] dark:text-slate-100 text-right focus:border-[#1B64DA] focus:outline-none"
                    />
                  </div>

                  <div className="bg-[#F8FAFC] dark:bg-slate-900/70 p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                    <label className="text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 block mb-1">
                      (-) 추가 캐시백 (원)
                    </label>
                    <FormattedMoneyInput
                      stepAmount={10000}
                      value={extraCashback || ''}
                      onValueChange={(numericValue) =>
                        setExtraCashback(Math.max(0, numericValue))
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 sm:text-xs font-black text-[#191F28] dark:text-slate-100 text-right focus:border-[#1B64DA] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* 2. 롯데 플랜 제휴카드 기본 혜택 3종 */}
              <div className="space-y-2.5 pt-3 border-t border-[#E5E8EB] dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs sm:text-sm font-black text-[#191F28] dark:text-slate-50 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                    2. 롯데 플랜 제휴카드 기본 혜택 3종
                  </label>
                  <span className="text-[11.5px] font-extrabold font-mono tabular-nums text-[#4E5968] dark:text-slate-300">
                    카드 실결제가: {calc.cardPayAmount.toLocaleString()}원
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* ① 20만원 이상 결제 시 4만원 캐시백 */}
                  <label
                    className={`flex flex-col justify-between p-3 rounded-2xl border transition cursor-pointer ${
                      useBaseCashback40k
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#BFDBFE] dark:border-blue-500/30'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-black text-[#191F28] dark:text-slate-100">
                        4만원 캐시백
                      </span>
                      <input
                        type="checkbox"
                        checked={useBaseCashback40k}
                        onChange={(e) => setUseBaseCashback40k(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#1B64DA] cursor-pointer"
                      />
                    </div>
                    <div className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-400">
                      20만원 이상 결제 시
                    </div>
                    <div className="text-sm font-black font-mono tabular-nums text-[#1B64DA] dark:text-blue-400 text-right mt-1.5">
                      -{calc.baseCashback40k.toLocaleString()}원
                    </div>
                  </label>

                  {/* ② 5% 청구할인 (최대 5만원) */}
                  <label
                    className={`flex flex-col justify-between p-3 rounded-2xl border transition cursor-pointer ${
                      useBillingDiscount5p
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#BFDBFE] dark:border-blue-500/30'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-black text-[#191F28] dark:text-slate-100">
                        5% 청구할인
                      </span>
                      <input
                        type="checkbox"
                        checked={useBillingDiscount5p}
                        onChange={(e) =>
                          setUseBillingDiscount5p(e.target.checked)
                        }
                        className="w-4 h-4 rounded accent-[#1B64DA] cursor-pointer"
                      />
                    </div>
                    <div className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-400">
                      최대 5만원 한도
                    </div>
                    <div className="text-sm font-black font-mono tabular-nums text-[#1B64DA] dark:text-blue-400 text-right mt-1.5">
                      -{calc.billingDiscount5p.toLocaleString()}원
                    </div>
                  </label>

                  {/* ③ 3% 롤라머니 적립 (최대 3만점, 현금 교환 가능) */}
                  <label
                    className={`flex flex-col justify-between p-3 rounded-2xl border transition cursor-pointer ${
                      useLolaMoney3p
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#BFDBFE] dark:border-blue-500/30'
                        : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-xs font-black text-[#191F28] dark:text-slate-100">
                        3% 롤라머니 적립
                      </span>
                      <input
                        type="checkbox"
                        checked={useLolaMoney3p}
                        onChange={(e) => setUseLolaMoney3p(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#1B64DA] cursor-pointer"
                      />
                    </div>
                    <div className="text-[11.5px] font-bold text-[#4E5968] dark:text-slate-400">
                      최대 3만점 (현금 교환 가능)
                    </div>
                    <div className="text-sm font-black font-mono tabular-nums text-[#1B64DA] dark:text-blue-400 text-right mt-1.5">
                      -{calc.lolaMoney3p.toLocaleString()}원
                    </div>
                  </label>
                </div>
              </div>

              {/* 3. 플랜 서비스 신청 (ON/OFF 선택) */}
              <div className="space-y-3 pt-3 border-t border-[#E5E8EB] dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs sm:text-sm font-black text-[#191F28] dark:text-slate-50 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                    3. 플랜 서비스 신청 (ON/OFF 선택)
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {woongjinTotalAccounts > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-rose-500/15 border border-[#FECDD3] dark:border-rose-500/30 text-[#E60012] dark:text-rose-300 text-[11px] font-black">
                        웅진플랜프리드 적용 · 36개월 전용
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-[#059669] dark:text-emerald-300 text-[11.5px] font-black">
                      신청 시 추가 2만원 캐시백 자동 합산!
                    </span>
                  </div>
                </div>

                {/* ON/OFF 버튼 */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlanServiceApplied(true)}
                    className={`py-2.5 px-3 rounded-xl font-black text-xs sm:text-sm border transition cursor-pointer ${
                      isPlanServiceApplied
                        ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] dark:border-[#60A5FA] shadow-xs'
                        : 'bg-white dark:bg-[#131C2E] text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                    }`}
                  >
                    플랜 서비스 신청 (ON · +2만원 캐시백)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlanServiceApplied(false)}
                    className={`py-2.5 px-3 rounded-xl font-black text-xs sm:text-sm border transition cursor-pointer ${
                      !isPlanServiceApplied
                        ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] dark:border-[#60A5FA] shadow-xs'
                        : 'bg-white dark:bg-[#131C2E] text-[#4E5968] dark:text-slate-300 border-[#D1D6DB] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                    }`}
                  >
                    플랜 서비스 미신청 (OFF)
                  </button>
                </div>

                {/* 월 사용조건 및 약정기간 3×3 버튼 선택 */}
                {isPlanServiceApplied && (
                  <div className="space-y-2 pt-1">
                    {([70, 120, 200] as PlanSpendTarget[]).map((spend) => {
                      const rowTiers = LOTTE_PLAN_TIER_MATRIX.filter(
                        (t) => t.spend === spend
                      );
                      const isRowActive = selectedSpend === spend;
                      return (
                        <div
                          key={spend}
                          className={`p-2.5 rounded-2xl border transition ${
                            isRowActive
                              ? 'bg-[#EFF6FF] dark:bg-blue-500/10 border-[#BFDBFE] dark:border-blue-500/30'
                              : 'bg-[#F8FAFC] dark:bg-slate-900/70 border-[#E5E8EB] dark:border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5 px-1 gap-2 flex-wrap">
                            <span className="text-xs font-black text-[#191F28] dark:text-slate-100">
                              • {spend}만원 사용조건
                            </span>
                            {isRowActive && (
                              <span className="text-[11.5px] font-black font-mono tabular-nums text-[#1B64DA] dark:text-blue-400">
                                선택됨 ({calc.effectiveMonths}개월 · 선할인{' '}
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
                                selectedSpend === tier.spend &&
                                calc.effectiveMonths === tier.months;
                              return (
                                <button
                                  key={`${tier.spend}-${tier.months}`}
                                  type="button"
                                  disabled={lockedTo36}
                                  onClick={() => {
                                    setSelectedSpend(tier.spend);
                                    setSelectedMonths(
                                      woongjinTotalAccounts > 0 ? 36 : tier.months
                                    );
                                  }}
                                  className={`py-2 px-2 rounded-xl border text-center transition ${
                                    lockedTo36
                                      ? 'bg-[#F2F4F6] dark:bg-slate-900/40 text-[#9CA3AF] dark:text-slate-600 border-[#E5E8EB] dark:border-slate-800 opacity-50 cursor-not-allowed'
                                      : active
                                      ? 'bg-[#1B64DA] text-white border-[#1B64DA] shadow-xs cursor-pointer'
                                      : 'bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-slate-100 border-[#D1D6DB] dark:border-slate-700 hover:border-[#1B64DA] cursor-pointer'
                                  }`}
                                >
                                  <div
                                    className={`text-[11.5px] font-extrabold font-mono tabular-nums ${
                                      active
                                        ? 'text-blue-100'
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

              {/* 4. 웅진플랜프리드 서비스 (Hi웅진플랜 · 36개월 청구할인 전용 · 최대 12구좌) */}
              <div className="space-y-3 pt-3 border-t border-[#E5E8EB] dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <label className="text-xs sm:text-sm font-black text-[#191F28] dark:text-slate-50 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#E60012] dark:text-[#FF3B47]" />
                      4. 웅진플랜프리드 서비스 (Hi웅진플랜 · 36개월 청구할인 전용)
                    </label>
                    <p className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400 mt-0.5 break-keep">
                      구독프리드와 동일한 월 납입금·할인율로 36개월간 매월 카드 청구할인이 적용됩니다 (현금 캐시백 불가 · 최대 {MAX_FREED_ACCOUNTS}구좌)
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-xs font-black font-mono tabular-nums ${
                      woongjinTotalAccounts >= MAX_FREED_ACCOUNTS
                        ? 'bg-[#FFF1F2] dark:bg-rose-500/20 border-[#FECDD3] text-[#E60012] dark:text-rose-300'
                        : woongjinTotalAccounts > 0
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/20 border-[#BFDBFE] text-[#1B64DA] dark:text-blue-300'
                        : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#E5E8EB] dark:border-slate-700 text-[#6B7684] dark:text-slate-300'
                    }`}
                  >
                    합산 {woongjinTotalAccounts} / {MAX_FREED_ACCOUNTS}구좌
                  </span>
                </div>

                {/* 카드 사용하는 경우 vs 카드 사용 안 하는 경우 2가지 선택 버튼 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectCardUsageMode('use_card')}
                    className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                      cardUsageMode === 'use_card'
                        ? 'bg-[#EFF6FF] dark:bg-blue-500/15 border-[#1B64DA] dark:border-[#60A5FA] shadow-2xs'
                        : 'bg-white dark:bg-[#131C2E] border-[#E5E8EB] dark:border-slate-800 hover:border-[#1B64DA]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-black text-[#191F28] dark:text-white flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-[#1B64DA] dark:text-blue-400 shrink-0" />
                        <span>카드 사용하는 경우</span>
                      </span>
                      {cardUsageMode === 'use_card' && (
                        <span className="px-2 py-0.5 rounded-full bg-[#1B64DA] text-white text-[10.5px] font-black">
                          선택됨
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-[#4E5968] dark:text-slate-300 mt-1 leading-snug break-keep">
                      약정 실적(월 {selectedSpend}만) 충족으로{' '}
                      <strong className="text-[#1B64DA] dark:text-blue-300">
                        플랜 선할인 유지 + 매월 프리드 추가 청구할인
                      </strong>{' '}
                      더블 적용
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectCardUsageMode('no_card')}
                    className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                      cardUsageMode === 'no_card'
                        ? 'bg-[#FFF1F2] dark:bg-rose-500/15 border-[#E60012] dark:border-rose-400 shadow-2xs'
                        : 'bg-white dark:bg-[#131C2E] border-[#E5E8EB] dark:border-slate-800 hover:border-[#E60012]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-black text-[#191F28] dark:text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#E60012] dark:text-rose-400 shrink-0" />
                        <span>카드 사용 안 하는 경우</span>
                      </span>
                      {cardUsageMode === 'no_card' && (
                        <span className="px-2 py-0.5 rounded-full bg-[#E60012] text-white text-[10.5px] font-black">
                          선택됨
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-[#4E5968] dark:text-slate-300 mt-1 leading-snug break-keep">
                      실적 미사용으로 매월 청구되는 금액을{' '}
                      <strong className="text-[#E60012] dark:text-rose-300">
                        프리드 월 청구할인으로 0원 상쇄
                      </strong>{' '}
                      (실적 부담 없이 혜택 수령)
                    </p>
                  </button>
                </div>

                {/* 원터치 추천 프리셋 버튼 바 */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {isPlanServiceApplied && (
                    <button
                      type="button"
                      onClick={handleApplyOneToOneMatchPreset}
                      className="px-2.5 py-1.5 rounded-xl bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-[#DBEAFE] border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300 text-[11.5px] font-extrabold cursor-pointer"
                    >
                      ⚡ 현재 플랜({selectedSpend}만) 1:1 구좌 맞춤
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleApplyNoCardMax108Preset}
                    className="px-2.5 py-1.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 hover:bg-[#FFE4E6] border border-[#FECDD3] dark:border-rose-500/30 text-[#E60012] dark:text-rose-300 text-[11.5px] font-extrabold cursor-pointer"
                  >
                    💎 카드 미사용 최대혜택 (200만·108만 상쇄)
                  </button>
                  {woongjinTotalAccounts > 0 && (
                    <button
                      type="button"
                      onClick={() => setWoongjinCounts({ ...EMPTY_WOONGJIN_COUNTS })}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] border border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 text-[11.5px] font-bold cursor-pointer ml-auto"
                    >
                      프리드 해제 (0구좌)
                    </button>
                  )}
                </div>

                {/* Hi웅진플랜 72 / 90 / 108 구좌 조절 카드 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {WOONGJIN_PLAN_FREED_PLANS.map((plan) => {
                    const count = woongjinCounts[plan.id] || 0;
                    const active = count > 0;
                    return (
                      <div
                        key={plan.id}
                        className={`rounded-2xl border p-3 flex flex-col justify-between gap-2.5 transition ${
                          active
                            ? 'bg-white dark:bg-[#131C2E] border-2 border-[#1B64DA] dark:border-[#60A5FA] shadow-2xs'
                            : 'bg-[#F8FAFC] dark:bg-slate-900/60 border-[#E5E8EB] dark:border-slate-800'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs sm:text-sm font-black text-[#191F28] dark:text-white">
                              {plan.buttonLabel}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] dark:bg-blue-500/20 text-[#1B64DA] dark:text-blue-300 text-[10.5px] font-black font-mono tabular-nums">
                              총 {plan.totalSupport / 10000}만 할인
                            </span>
                          </div>
                          <div className="text-xs font-black text-[#E60012] dark:text-[#FF3B47] font-mono tabular-nums">
                            월 -{plan.monthlySupport36.toLocaleString()}원 청구할인 (36M)
                          </div>
                          <div className="text-[11px] font-semibold text-[#6B7684] dark:text-slate-400 font-mono tabular-nums">
                            프리드 월 {plan.monthlyDeposit1to90.toLocaleString()}원 · 만기{' '}
                            {(plan.maturityRefund / 10000).toLocaleString()}만 환급
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E5E8EB] dark:border-slate-800">
                          <button
                            type="button"
                            disabled={count === 0}
                            onClick={() => handleAdjustWoongjin(plan.id, -1)}
                            aria-label={`${plan.buttonLabel} 감소`}
                            className="w-9 h-9 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 font-black text-base flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            −
                          </button>
                          <span className="text-sm font-black font-mono tabular-nums text-[#191F28] dark:text-white">
                            {count}구좌
                          </span>
                          <button
                            type="button"
                            disabled={!canAddMoreWoongjin}
                            onClick={() => handleAdjustWoongjin(plan.id, 1)}
                            aria-label={`${plan.buttonLabel} 추가`}
                            className="w-9 h-9 rounded-xl bg-[#191F28] dark:bg-[#1B64DA] text-white font-black text-base flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 실시간 36개월 매월 카드 명세서 시뮬레이션 & 만기 100% 환급 브리핑 박스 */}
                {(woongjinTotalAccounts > 0 || cardUsageMode === 'no_card') && (
                  <div className="rounded-2xl bg-[#F8FAFC] dark:bg-slate-900/80 border border-[#D1D6DB] dark:border-slate-700 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-black text-[#191F28] dark:text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400 shrink-0" />
                        <span>
                          {cardUsageMode === 'no_card'
                            ? '카드 사용 안 하는 경우 · 36개월 월별 청구 상쇄 구조'
                            : '카드 사용하는 경우 · 36개월 더블 할인 구조'}
                        </span>
                      </span>
                      {woongjinTotalAccounts > 0 && (
                        <span className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-300 font-mono tabular-nums">
                          {bd.woongjinSummary.shortComboLabel}
                        </span>
                      )}
                    </div>

                    {cardUsageMode === 'no_card' ? (
                      <div className="rounded-xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 p-3 space-y-1.5">
                        {isPlanServiceApplied && (
                          <>
                            <div className="flex items-center justify-between gap-2 font-bold text-[#4E5968] dark:text-slate-300">
                              <span>① 결제 시 먼저 받는 플랜 선할인 ({selectedSpend}만/36개월)</span>
                              <span className="font-mono tabular-nums font-extrabold text-[#191F28] dark:text-white">
                                -{bd.scheduledPlanPreDiscount.toLocaleString()}원
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 font-bold text-[#DC2626] dark:text-rose-400">
                              <span>② 카드 미사용 시 매월 나오는 플랜 청구금 (×36개월)</span>
                              <span className="font-mono tabular-nums font-extrabold">
                                월 +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원 (총 +
                                {bd.scheduledPlanPreDiscount.toLocaleString()}원)
                              </span>
                            </div>
                          </>
                        )}
                        <div className="flex items-center justify-between gap-2 font-bold text-[#1B64DA] dark:text-blue-300">
                          <span>③ 웅진플랜프리드 매월 카드 청구할인 (×36개월)</span>
                          <span className="font-mono tabular-nums font-extrabold">
                            월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원 (총 -
                            {bd.scheduledWoongjinTotal.toLocaleString()}원)
                          </span>
                        </div>

                        <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 text-[11.5px] font-bold leading-relaxed break-keep">
                          {woongjinTotalAccounts === 0 ? (
                            <span className="text-[#DC2626] dark:text-rose-400">
                              ⚠️ 프리드 구좌 없이 카드를 안 쓰면 선할인받은{' '}
                              {bd.scheduledPlanPreDiscount.toLocaleString()}원이 매월 +
                              {bd.scheduledPlanMonthlyCharge.toLocaleString()}원씩 다시 청구되어 선할인 혜택이 0원이 됩니다. 위 웅진플랜 구좌를 선택해 주세요.
                            </span>
                          ) : bd.extraMonthlyNeedBillInNoCard > 0 ? (
                            <span className="text-[#191F28] dark:text-slate-200">
                              ✅ 플랜 미사용 청구금(월 +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원)을{' '}
                              <strong className="text-[#059669] dark:text-emerald-400">0원으로 전액 상쇄</strong>하고도 매월{' '}
                              <strong className="text-[#1B64DA] dark:text-blue-300">
                                -{bd.extraMonthlyNeedBillInNoCard.toLocaleString()}원
                              </strong>{' '}
                              추가 청구할인이 적용됩니다.{' '}
                              <span className="text-[#6B7684] dark:text-slate-400">
                                (※ 청구할인 전용·캐시백 불가이므로 초과분은 할부금 등 월 카드 청구액 한도 내에서 차감)
                              </span>
                            </span>
                          ) : bd.unoffsetMonthlyChargeInNoCard === 0 ? (
                            <span className="text-[#059669] dark:text-emerald-400">
                              ✅ 완벽 1:1 상쇄! 카드를 전혀 쓰지 않아도 매월 +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원 청구되고 다시 -{bd.scheduledWoongjinMonthly.toLocaleString()}원 청구할인되어 월 실청구 0원, 선할인 -{bd.scheduledPlanPreDiscount.toLocaleString()}원 혜택을 그대로 다 받습니다.
                            </span>
                          ) : (
                            <span className="text-[#191F28] dark:text-slate-200">
                              ℹ️ 매월 청구금(+{bd.scheduledPlanMonthlyCharge.toLocaleString()}원) 중 -{bd.scheduledWoongjinMonthly.toLocaleString()}원이 청구할인되어 매월 차액{' '}
                              <strong>{bd.unoffsetMonthlyChargeInNoCard.toLocaleString()}원</strong>만 청구되며, 36개월 순할인 혜택은{' '}
                              <strong className="text-[#1B64DA] dark:text-blue-300">
                                -{bd.scheduledWoongjinTotal.toLocaleString()}원
                              </strong>
                              입니다.
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 p-3 space-y-1.5">
                        {isPlanServiceApplied && (
                          <div className="flex items-center justify-between gap-2 font-bold text-[#059669] dark:text-emerald-400">
                            <span>
                              ① 월 {selectedSpend}만원 사용 시 플랜 선할인 그대로 유지 (월 청구 0원 면제)
                            </span>
                            <span className="font-mono tabular-nums font-extrabold">
                              -{bd.scheduledPlanPreDiscount.toLocaleString()}원
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 font-bold text-[#1B64DA] dark:text-blue-300">
                          <span>② 매월 카드 결제대금에서 웅진플랜 추가 청구할인 (×36개월)</span>
                          <span className="font-mono tabular-nums font-extrabold">
                            월 -{bd.scheduledWoongjinMonthly.toLocaleString()}원 (총 -
                            {bd.scheduledWoongjinTotal.toLocaleString()}원)
                          </span>
                        </div>
                        <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between font-black text-[#191F28] dark:text-white">
                          <span>▶ 플랜 선할인 + 웅진플랜 추가 청구할인 합산</span>
                          <span className="text-sm font-mono tabular-nums text-[#E60012] dark:text-[#FF3B47]">
                            -{(bd.scheduledPlanPreDiscount + bd.scheduledWoongjinTotal).toLocaleString()}원
                          </span>
                        </div>
                      </div>
                    )}

                    {woongjinTotalAccounts > 0 && (
                      <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border border-[#0F766E]/35 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                        <span className="font-bold text-[#115E59] dark:text-teal-200 break-keep">
                          프리드 별도 납입 (1~90회):{' '}
                          <strong className="font-mono tabular-nums">
                            월 {bd.woongjinSummary.totalMonthlyDeposit.toLocaleString()}원
                          </strong>{' '}
                          · 91~120회 0원 거치
                        </span>
                        <span className="font-black text-[#0F766E] dark:text-teal-300 font-mono tabular-nums whitespace-nowrap">
                          120개월 만기 {bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 100% 환급
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 하단 원장 요약 및 [맞춤 제안서 보기 ➔] 대형 버튼 */}
              <div className="pt-3 border-t border-[#E5E8EB] dark:border-slate-800 space-y-3">
                <SurfaceCard tone="sub" padded={false} className="px-4 py-3 space-y-0.5">
                  <LedgerRow
                    label="품목 행사가 합계"
                    value={`${calc.totalPrice.toLocaleString()}원`}
                    bold
                  />
                  {calc.step1Deduction > 0 && (
                    <LedgerRow
                      label="선차감 할인 (즉시할인 · L.Point)"
                      value={`-${calc.step1Deduction.toLocaleString()}원`}
                      tone="benefit"
                    />
                  )}
                  <LedgerRow
                    label="카드 실결제 금액"
                    value={`${calc.cardPayAmount.toLocaleString()}원`}
                    bold
                  />
                  {woongjinTotalAccounts > 0 ? (
                    <>
                      <LedgerRow
                        label="기본·신청 캐시백 · 5%할인 · 롤라머니"
                        value={`-${(
                          calc.totalCashbackBenefit +
                          calc.billingDiscount5p +
                          calc.lolaMoney3p
                        ).toLocaleString()}원`}
                        tone="benefit"
                      />
                      <LedgerRow
                        label={
                          cardUsageMode === 'no_card'
                            ? `플랜 선할인 · 웅진플랜 상쇄 (${woongjinTotalAccounts}구좌 · 카드 미사용)`
                            : `플랜 선할인 + 웅진플랜 추가할인 (${woongjinTotalAccounts}구좌 · 카드 사용)`
                        }
                        value={`-${bd.combinedPlanAndWoongjinBenefit.toLocaleString()}원`}
                        tone="benefit"
                        bold
                      />
                    </>
                  ) : (
                    <LedgerRow
                      label={`롯데 플랜 총 카드 혜택 (${
                        cardUsageMode === 'no_card' ? '카드 미사용 기준' : '청구할인 · 캐시백 · 적립'
                      })`}
                      value={`-${calc.totalLotteCardBenefit.toLocaleString()}원`}
                      tone="benefit"
                      bold
                    />
                  )}
                  <div className="pt-2 mt-1.5 border-t border-[#E5E8EB] dark:border-slate-700 flex items-baseline justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-[#191F28] dark:text-slate-50">
                      고객 최종 체감가
                    </span>
                    <span className="text-lg sm:text-xl font-black font-mono tabular-nums text-[#E60012] dark:text-[#FF3B47]">
                      {calc.finalNetPrice.toLocaleString()}원
                    </span>
                  </div>
                </SurfaceCard>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openShareModal(isModelMasked)}
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#1B64DA] hover:bg-[#1554B8] text-white font-black text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Link2 className="w-4 h-4 shrink-0" />
                    <span>고객 견적 URL 전달</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDocTab('proposal');
                      setStep('preview');
                      scrollToTopInstant();
                    }}
                    className="w-full py-3.5 px-5 rounded-2xl bg-[#E60012] hover:bg-[#C8000F] text-white font-black text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <span>맞춤 제안서 보기</span>
                    <ArrowRight className="w-5 h-5 shrink-0" />
                  </button>
                </div>
              </div>
            </SurfaceCard>
          </div>
        )}

        {/* ==================== STEP 2: 제안서 미리보기 화면 ==================== */}
        {step === 'preview' && (
          <div className="w-full max-w-4xl mx-auto space-y-3">
            {woongjinTotalAccounts > 0 && (
              <div className="no-print grid grid-cols-2 gap-1 bg-[#E5E7EB]/85 dark:bg-slate-800 p-1 rounded-xl border border-[#D1D5DB] dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setPreviewDocTab('proposal')}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer ${
                    previewDocTab === 'proposal'
                      ? 'font-black bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-white shadow-xs'
                      : 'font-bold text-[#6B7280] dark:text-slate-400 hover:text-[#191F28]'
                  }`}
                >
                  롯데 플랜 맞춤 제안서
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDocTab('freed-guide')}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    previewDocTab === 'freed-guide'
                      ? 'font-black bg-white dark:bg-[#131C2E] text-[#191F28] dark:text-white shadow-xs'
                      : 'font-bold text-[#6B7280] dark:text-slate-400 hover:text-[#191F28]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400 shrink-0" />
                  <span>Hi웅진플랜 100% 환급 안내서</span>
                </button>
              </div>
            )}

            {woongjinTotalAccounts > 0 && previewDocTab === 'freed-guide' ? (
              <ProposalPreviewFreedGuide
                activeTab="guide-sub"
                guideHiSummary={bd.woongjinSummary}
                guideSheetRef={freedGuideRef}
                isGuideTab={true}
                isWoongjinPlanMode={true}
                representativePeriod={36}
                scale={1}
                useMobileFluid={true}
              />
            ) : (
              /* 제안서 본문 시트 (인쇄·PNG 내보내기 고정 라이트 페이퍼 규격) */
              <div
                ref={proposalRef}
                className="print-sheet bg-white rounded-3xl border border-[#E5E8EB] border-t-[4px] border-t-[#E60012] shadow-lg p-5 sm:p-7 space-y-5 text-[#191F28]"
              >
                {/* 1) 상단 헤더 */}
                <div className="bg-[#191F28] text-white rounded-2xl px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E60012] text-white text-[11.5px] font-extrabold">
                        <CreditCard className="w-3.5 h-3.5" />
                        {storeDisplayName}
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-[11.5px] font-extrabold">
                        롯데 플랜 제휴카드 맞춤 혜택안
                      </span>
                      {woongjinTotalAccounts > 0 && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-[11.5px] font-extrabold">
                          Hi웅진플랜 {woongjinTotalAccounts}구좌 결합
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                      {proposalTitle}
                    </h2>
                  </div>

                  <div className="text-right">
                    <div className="inline-flex flex-col items-end px-4 py-2 rounded-xl bg-slate-800 border border-slate-700">
                      <span className="text-[11.5px] font-bold text-slate-300">
                        {cardUsageMode === 'no_card'
                          ? '카드 미사용 · 무실적 상쇄 조건'
                          : '플랜 서비스 약정 조건'}
                      </span>
                      <span className="text-xs sm:text-sm font-black font-mono tabular-nums text-blue-300">
                        {isPlanServiceApplied
                          ? cardUsageMode === 'no_card'
                            ? `실적 미사용 (${selectedSpend}만 구간 × ${calc.effectiveMonths}개월 상쇄)`
                            : `월 ${selectedSpend}만원 사용조건 × ${calc.effectiveMonths}개월`
                          : '플랜 서비스 미신청 (기본 혜택형)'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2) 구매 품목 내역 및 카드 실결제가 요약 */}
                <div className="bg-[#F8FAFC] rounded-2xl border border-[#E5E8EB] p-4 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-[#4E5968] flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-[#E60012]" />
                      구매 품목 및 카드 결제 금액
                    </span>
                    <span className="text-xs font-bold font-mono tabular-nums text-[#8B95A1]">
                      총 {items.length}개 품목
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {items.map((item, idx) => {
                      const lineTotal =
                        (Number(item.unitPrice) || 0) *
                        Math.max(1, Number(item.quantity) || 1);
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-[#E5E8EB]"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="w-5 h-5 rounded-full bg-[#191F28] text-white text-[11.5px] font-black font-mono flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-black text-[#191F28]">
                              {fmtCat(item.category) || `품목 ${idx + 1}`}
                            </span>
                            {item.modelName && (
                              <span className="text-xs font-bold text-[#4E5968] bg-[#F2F4F6] px-2 py-0.5 rounded-md font-mono">
                                {fmtModel(item.modelName)}
                              </span>
                            )}
                            {item.quantity > 1 && (
                              <span className="text-xs font-extrabold font-mono tabular-nums text-[#1B64DA]">
                                × {item.quantity}개
                              </span>
                            )}
                          </div>
                          <span className="text-base font-black font-mono tabular-nums text-[#191F28] whitespace-nowrap shrink-0">
                            {lineTotal.toLocaleString()}원
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {calc.step1Deduction > 0 && (
                    <div className="ledger-row px-4 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-bold text-[#1B64DA]">
                      <span className="ledger-row-label">
                        선차감 할인 (
                        {[
                          instantDiscount > 0
                            ? `즉시할인 -${instantDiscount.toLocaleString()}원`
                            : '',
                          lpointUsed > 0
                            ? `L.Point -${lpointUsed.toLocaleString()}원`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                        )
                      </span>
                      <span className="ledger-row-value font-mono font-black text-[#1B64DA]">
                        -{calc.step1Deduction.toLocaleString()}원
                      </span>
                    </div>
                  )}

                  <div className="bg-[#191F28] text-white rounded-xl px-5 py-3 flex items-center justify-between">
                    <span className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-blue-300 shrink-0" />
                      <span>롯데 플랜 제휴카드 실결제 금액</span>
                    </span>
                    <span className="text-xl sm:text-2xl font-black font-mono tabular-nums text-white whitespace-nowrap shrink-0">
                      {calc.cardPayAmount.toLocaleString()}원
                    </span>
                  </div>
                </div>

                {/* 3) 롯데 플랜 제휴카드 혜택 3단 요약 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* 캐시백 혜택 */}
                  <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 flex flex-col justify-between space-y-2">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#1B64DA]">
                        <CreditCard className="w-4 h-4" />
                        캐시백 혜택
                      </div>
                      <div className="text-xs font-bold text-[#4E5968] leading-relaxed font-mono tabular-nums">
                        • 기본 캐시백 (20만원 이상):{' '}
                        {calc.baseCashback40k.toLocaleString()}원
                        {isPlanServiceApplied && (
                          <>
                            <br />• 플랜 신청 추가 캐시백:{' '}
                            {calc.planExtraCashback20k.toLocaleString()}원
                          </>
                        )}
                        {extraCashback > 0 && (
                          <>
                            <br />• 추가 캐시백: {extraCashback.toLocaleString()}원
                          </>
                        )}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#BFDBFE] flex items-baseline justify-between">
                      <span className="text-[11.5px] font-extrabold text-[#1B64DA]">
                        결제일 다음 달 말일 입금
                      </span>
                      <span className="text-lg font-black font-mono tabular-nums text-[#1B64DA]">
                        -{calc.totalCashbackBenefit.toLocaleString()}원
                      </span>
                    </div>
                  </div>

                  {/* 청구할인 혜택 */}
                  <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 flex flex-col justify-between space-y-2">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#1B64DA]">
                        <Sparkles className="w-4 h-4" />
                        청구할인 혜택
                      </div>
                      <div className="text-xs font-bold text-[#4E5968] leading-relaxed font-mono tabular-nums">
                        • 5% 청구할인 (최대 5만원):{' '}
                        {calc.billingDiscount5p.toLocaleString()}원
                        {isPlanServiceApplied && cardUsageMode === 'use_card' && (
                          <>
                            <br />• 플랜 선할인 ({selectedSpend}만/
                            {calc.effectiveMonths}개월):{' '}
                            {calc.planPreDiscount.toLocaleString()}원
                          </>
                        )}
                        {isPlanServiceApplied && cardUsageMode === 'no_card' && (
                          <>
                            <br />• 플랜 선할인 (-
                            {(calc.planPreDiscount / 10000).toLocaleString()}만) ↔ 미사용 청구 (+
                            {(calc.planPreDiscount / 10000).toLocaleString()}만)
                          </>
                        )}
                        {woongjinTotalAccounts > 0 && (
                          <>
                            <br />• Hi웅진플랜{' '}
                            {cardUsageMode === 'no_card' ? '상쇄·청구할인' : '추가 청구할인'}{' '}
                            (36M): {bd.woongjinTotalDiscount.toLocaleString()}원
                          </>
                        )}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#BFDBFE] flex items-baseline justify-between">
                      <span className="text-[11.5px] font-extrabold text-[#1B64DA]">
                        순 청구할인 합계
                      </span>
                      <span className="text-lg font-black font-mono tabular-nums text-[#1B64DA]">
                        -{calc.totalBillingBenefit.toLocaleString()}원
                      </span>
                    </div>
                  </div>

                  {/* 3% 롤라머니 적립 */}
                  <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 flex flex-col justify-between space-y-2">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#1B64DA]">
                        <Coins className="w-4 h-4" />
                        3% 롤라머니 적립
                      </div>
                      <div className="text-xs font-bold text-[#4E5968] leading-relaxed">
                        • 최대 3만점 적립 (현금 교환 가능)
                        <br />• 결제 후 일주일 이내 적립
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#BFDBFE] flex items-baseline justify-between">
                      <span className="text-[11.5px] font-extrabold text-[#1B64DA]">
                        로카앱 현금 교환
                      </span>
                      <span className="text-lg font-black font-mono tabular-nums text-[#1B64DA]">
                        -{calc.lolaMoney3p.toLocaleString()}원
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3-B) 웅진플랜프리드 (Hi웅진플랜) 청구할인 & 100% 만기 환급 요약 박스 */}
                {(woongjinTotalAccounts > 0 || cardUsageMode === 'no_card') && (
                  <div className="rounded-2xl bg-[#F8FAFC] border border-[#BFDBFE] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E5E8EB]">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[#1B64DA] shrink-0" />
                        <h3 className="text-xs sm:text-sm font-black text-[#191F28]">
                          웅진플랜프리드 (Hi웅진플랜) 36개월 청구할인 &amp; 만기 100% 환급 안내
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1B64DA] text-[11px] font-black">
                        {cardUsageMode === 'no_card'
                          ? '카드 사용 안 함 · 무실적 상쇄형'
                          : `월 ${selectedSpend}만원 카드 사용 · 추가할인형`}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-white border border-[#E5E8EB] p-3.5 space-y-1.5">
                        <div className="font-black text-[#191F28]">
                          A. 36개월 매월 롯데 플랜 카드 청구 구조
                        </div>
                        {cardUsageMode === 'no_card' ? (
                          <div className="space-y-1 text-[#4E5968] font-semibold leading-relaxed">
                            {isPlanServiceApplied && (
                              <p>
                                • 결제 시 플랜 선할인(-
                                {bd.scheduledPlanPreDiscount.toLocaleString()}원) 적용 후, 카드를 사용하지 않아 매월{' '}
                                <strong className="text-[#DC2626] font-mono">
                                  +{bd.scheduledPlanMonthlyCharge.toLocaleString()}원
                                </strong>
                                씩 청구됩니다.
                              </p>
                            )}
                            <p>
                              • Hi웅진플랜({bd.woongjinSummary.shortComboLabel || '미선택'})이 매월{' '}
                              <strong className="text-[#1B64DA] font-mono">
                                -{bd.scheduledWoongjinMonthly.toLocaleString()}원
                              </strong>
                              을 청구할인해 주어{' '}
                              {bd.extraMonthlyNeedBillInNoCard > 0
                                ? `플랜 청구금을 0원으로 상쇄하고도 월 -${bd.extraMonthlyNeedBillInNoCard.toLocaleString()}원 추가 청구할인이 적용됩니다 (초과분은 월 카드 청구액 한도 내 차감 · 캐시백 불가).`
                                : '실적 부담 없이 선할인 혜택을 온전히 유지합니다.'}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1 text-[#4E5968] font-semibold leading-relaxed">
                            {isPlanServiceApplied && (
                              <p>
                                • 월 {selectedSpend}만원 이상 사용 시 플랜 선할인{' '}
                                <strong className="text-[#059669] font-mono">
                                  -{bd.scheduledPlanPreDiscount.toLocaleString()}원
                                </strong>
                                에 대한 월 청구금이 면제됩니다.
                              </p>
                            )}
                            <p>
                              • 여기에 Hi웅진플랜({bd.woongjinSummary.shortComboLabel})으로 매월 카드 사용대금에서{' '}
                              <strong className="text-[#1B64DA] font-mono">
                                -{bd.scheduledWoongjinMonthly.toLocaleString()}원
                              </strong>
                              씩 36개월간 총{' '}
                              <strong className="text-[#1B64DA] font-mono">
                                -{bd.scheduledWoongjinTotal.toLocaleString()}원
                              </strong>{' '}
                              추가 청구할인을 더 받으십니다.
                            </p>
                          </div>
                        )}
                      </div>

                      {woongjinTotalAccounts > 0 && (
                        <div className="rounded-xl bg-[#F0FDFA] border border-[#0F766E]/35 p-3.5 space-y-1.5">
                          <div className="font-black text-[#115E59]">
                            B. 프리드 납입 원금 120개월 만기 100% 환급
                          </div>
                          <div className="space-y-1 text-[#134E4A] font-semibold leading-relaxed">
                            <p>
                              • 1~90회(7년 6개월):{' '}
                              <strong className="font-mono">
                                월 {bd.woongjinSummary.totalMonthlyDeposit.toLocaleString()}원
                              </strong>{' '}
                              정기 납입 ({bd.woongjinSummary.shortComboLabel})
                            </p>
                            <p>• 91~120회(30개월): 추가 납입 0원 무납입 거치</p>
                            <p>
                              • 120개월 만기 시: 상조·전환 미이용 구좌는 납입 원금{' '}
                              <strong className="text-[#0F766E] font-black font-mono">
                                {bd.woongjinSummary.totalMaturityRefund.toLocaleString()}원 100% 전액 환급
                              </strong>
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4) 최종 체감가 히어로 박스 */}
                <div className="bg-[#FFF8F8] border-2 border-[#E60012] rounded-3xl p-6 text-center space-y-2 shadow-2xs">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#E60012] text-white text-xs font-black">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      고객 최종 체감가 (총 혜택 -
                      {calc.totalLotteCardBenefit.toLocaleString()}원)
                    </span>
                  </div>

                  <div className="text-4xl sm:text-5xl font-black font-mono tabular-nums text-[#E60012] tracking-tight py-1">
                    {calc.finalNetPrice.toLocaleString()}원
                  </div>

                  <div className="text-xs font-bold font-mono tabular-nums text-[#4E5968]">
                    카드 실결제가 {calc.cardPayAmount.toLocaleString()}원 - 총 카드·프리드 혜택{' '}
                    {calc.totalLotteCardBenefit.toLocaleString()}원 차감 기준
                  </div>
                </div>

                {/* 5) 필수 고객 안내사항 */}
                <div className="bg-[#F8FAFC] border border-[#E5E8EB] rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2 border-b border-[#E5E8EB] pb-2">
                    <Info className="w-4 h-4 text-[#1B64DA] shrink-0" />
                    <h3 className="text-xs sm:text-sm font-black text-[#191F28]">
                      롯데 플랜 제휴카드 필수 안내사항
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs leading-relaxed">
                    <div className="p-3 rounded-xl bg-white border border-[#E5E8EB] space-y-0.5">
                      <div className="font-black text-[#1B64DA] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>캐시백 입금 시기</span>
                      </div>
                      <p className="text-[#4E5968] font-semibold">
                        <strong className="text-[#191F28] font-extrabold">
                          결제일 다음 달 말일
                        </strong>{' '}
                        입금
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#E5E8EB] space-y-0.5">
                      <div className="font-black text-[#1B64DA] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>롤라머니 적립 시기</span>
                      </div>
                      <p className="text-[#4E5968] font-semibold">
                        <strong className="text-[#191F28] font-extrabold">
                          결제 후 일주일 이내
                        </strong>{' '}
                        적립
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#E5E8EB] space-y-0.5">
                      <div className="font-black text-[#1B64DA] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>롤라머니 현금교환 방법</span>
                      </div>
                      <p className="text-[#191F28] font-extrabold">
                        로카앱 &gt; 포인트·캐시백 메뉴 &gt; 롤라머니 캐시백
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#E5E8EB] space-y-0.5">
                      <div className="font-black text-[#1B64DA] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>플랜 월 사용금액 산정 기준</span>
                      </div>
                      {cardUsageMode === 'no_card' ? (
                        <p className="text-[#4E5968] font-semibold">
                          카드 미사용 선택 시 약정 월 실적 없이 매월 청구되는 플랜 금액을{' '}
                          <strong className="text-[#191F28] font-extrabold">
                            Hi웅진플랜 월 청구할인
                          </strong>
                          으로 상쇄합니다.
                        </p>
                      ) : isPlanServiceApplied ? (
                        <p className="text-[#4E5968] font-semibold">
                          약정 월 사용금액(월 {selectedSpend}만원 이상)은{' '}
                          <strong className="text-[#191F28] font-extrabold">
                            결제 다음 달부터 매월 1일 ~ 말일까지
                          </strong>{' '}
                          기준으로 산정됩니다.
                        </p>
                      ) : (
                        <p className="text-[#4E5968] font-semibold">
                          플랜 서비스 신청 시 약정 월 사용금액은{' '}
                          <strong className="text-[#191F28] font-extrabold">
                            결제 다음 달부터 매월 1일 ~ 말일까지
                          </strong>{' '}
                          기준으로 산정됩니다.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {woongjinTotalAccounts > 0 && (
                  <PreedSafetyGuideBox
                    hasHiPlus={false}
                    hasGeneralHiPreed={false}
                    hasWoongjinPlanFreed={true}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <ShareQuoteLinkModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        state={lotteProposalState}
        initialMaskModels={shareInitialMasked}
        isDark={
          typeof document !== 'undefined' &&
          document.documentElement.classList.contains('dark')
        }
      />
    </div>
  );
};
