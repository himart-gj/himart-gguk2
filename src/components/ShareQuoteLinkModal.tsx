import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { openGlobalSettingsModal } from './GlobalSettingsModal';
import {
  AFFILIATE_CARDS,
  calculateGeneralHiPreedSummary,
  calculateGeneralPurchaseSummary,
  calculateHiPlusSummary,
  calculateSubscriptionSummary,
  confirmActiveGeneralPlanInState,
  createEmptyGeneralPlanData,
  GeneralPlanData,
  getActiveCompareModes,
  getAllGeneralPlanSummaries,
  getLottePlanQuoteMeta,
  getModePlanSummaries,
  getPlanVisualTheme,
  getSubscriptionSurplusMeta,
  hasMeaningfulGeneralItems,
  hasMeaningfulSubItems,
  hasPlanMeaningfulContentForMode,
  isAffiliateGeneralCardType,
  ProposalState,
  QuoteMode,
  resolveComparisonModePlanData,
  resolveShareableModePlansFromState,
  switchGeneralPlanInState,
  switchQuoteModeInState,
} from '../types/proposal';
import {
  CONSULTANT_PROFILE_UPDATED_EVENT,
  ConsultantProfile,
  createShortenedQuoteLinks,
  EncodedQuoteLinks,
  FRIEND_NEUTRAL_STORE_NAME,
  getEffectiveStaffPin,
  loadConsultantProfile,
  loadCustomViewerBaseUrl,
  normalizeConsultantRoleTitle,
  saveConsultantProfile,
  saveCustomStaffPin,
  saveCustomViewerBaseUrl,
  SharedQuotePayload,
  syncFriendRemoteProfileFromCloud,
  syncViewerBaseUrlFromServer,
} from '../utils/shareQuoteCodec';
import {
  buildNativeSmsHref,
  clearConsultantBusinessCardDataUri,
  compressBusinessCardFileToDataUri,
  CONSULTANT_CARD_UPDATED_EVENT,
  copyConsultantCardToClipboard,
  hydrateConsultantBusinessCardFromIdb,
  loadConsultantBusinessCardDataUri,
  loadConsultantCardAutoInclude,
  saveConsultantBusinessCardDataUri,
  saveConsultantCardAutoInclude,
  shareConsultantBusinessCardWithText,
} from '../utils/consultantBusinessCard';
import { isFriendRestrictedMode } from '../utils/friendAccessGuard';
import { maskModelCodeAfter3, maskProposalStateModels } from '../utils/modelMasker';
import { safeCopyText } from '../utils/mobileQaRuntime';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface SecurityDomainConfigBoxProps {
  isDark: boolean;
  onDomainChanged: () => void;
}

const SecurityDomainConfigBox: React.FC<SecurityDomainConfigBoxProps> = ({
  isDark,
  onDomainChanged,
}) => {
  const [savedUrl, setSavedUrl] = useState(() => loadCustomViewerBaseUrl());
  const [viewerUrl, setViewerUrl] = useState(() => loadCustomViewerBaseUrl());
  const [expanded, setExpanded] = useState(() => !loadCustomViewerBaseUrl());
  const [pinInput, setPinInput] = useState('');
  const [showPinConfig, setShowPinConfig] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    syncViewerBaseUrlFromServer().then((remoteOrLocal) => {
      if (!mounted) return;
      if (remoteOrLocal && remoteOrLocal !== savedUrl) {
        setSavedUrl(remoteOrLocal);
        setViewerUrl(remoteOrLocal);
        setExpanded(false);
        onDomainChanged();
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveDomain = () => {
    const normalized = saveCustomViewerBaseUrl(viewerUrl);
    setSavedUrl(normalized);
    setViewerUrl(normalized);
    onDomainChanged();
    if (normalized) {
      setExpanded(false);
      setSavedNotice('고객 전용 미니 뷰어 주소가 저장되었습니다.');
      setTimeout(() => setSavedNotice(null), 3200);
    } else {
      setSavedNotice('별도 뷰어 주소가 해제되어 기본 주소로 발송됩니다.');
      setTimeout(() => setSavedNotice(null), 3200);
    }
  };

  const handleSavePin = () => {
    if (saveCustomStaffPin(pinInput)) {
      setPinInput('');
      setSavedNotice('새 기기 등록용 보안 코드가 변경되었습니다.');
      setTimeout(() => setSavedNotice(null), 2500);
    } else {
      setSavedNotice('보안 코드는 4자리 이상 입력해 주세요.');
    }
  };

  const isSeparated = Boolean(savedUrl);

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 text-xs transition ${
        isSeparated
          ? isDark
            ? 'bg-[#131C2E] border-white/10 text-slate-200'
            : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]'
          : isDark
          ? 'bg-amber-950/30 border-amber-500/40 text-amber-100'
          : 'bg-amber-50/80 border-amber-300 text-[#191F28]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-extrabold min-w-0 leading-snug">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              isSeparated ? 'text-[#1B64DA]' : 'text-amber-600'
            }`}
          />
          <span className="break-keep">
            {isSeparated
              ? '고객 전용 미니 뷰어 분리 발송 활성 (내부 앱 주소 비노출)'
              : '고객 전용 미니 뷰어 주소를 연결해 주세요 (최초 1회)'}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 underline hover:opacity-100 shrink-0 cursor-pointer whitespace-nowrap"
        >
          {expanded ? '접기' : isSeparated ? '설정' : '주소 입력'}
        </button>
      </div>

      {isSeparated && !expanded && (
        <div className="mt-1 text-[11.5px] font-mono text-[#8B95A1] break-all leading-snug">
          연결 뷰어: {savedUrl}
        </div>
      )}

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-current/10 space-y-2.5">
          <p className="text-[11.5px] opacity-80 leading-relaxed font-medium break-keep">
            별도 배포된 고객 전용 미니 뷰어(`quote-view`) 주소를 등록하면 모든 발송 링크가 전용 뷰어 도메인으로만 생성됩니다.
          </p>

          <div className="flex items-center gap-1.5">
            <input
              type="url"
              value={viewerUrl}
              onChange={(e) => setViewerUrl(e.target.value)}
              placeholder="예: https://himart-gj.github.io/quote-view"
              className={`flex-1 px-2.5 py-2 rounded-lg border text-base sm:text-xs font-mono ${
                isDark
                  ? 'bg-[#0B1120] border-white/10 text-white'
                  : 'bg-white border-[#D1D6DB] text-[#191F28]'
              }`}
            />
            <button
              type="button"
              onClick={handleSaveDomain}
              className="min-h-[42px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#191F28] hover:bg-[#262F3D] text-white text-xs font-extrabold shrink-0 cursor-pointer"
            >
              저장
            </button>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowPinConfig((v) => !v)}
              className="text-[11.5px] font-bold opacity-75 hover:opacity-100 underline cursor-pointer"
            >
              {showPinConfig ? '기기 인증 코드 설정 닫기' : '새 기기 스텔스 등록 코드 변경'}
            </button>
          </div>

          {showPinConfig && (
            <div className="space-y-1">
              <label className="block text-[11.5px] font-extrabold break-keep">
                스텔스 인증 코드 (현재: {getEffectiveStaffPin()})
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="숫자 4~8자리"
                  className={`flex-1 px-2.5 py-1.5 rounded-lg border text-base sm:text-xs font-mono ${
                    isDark
                      ? 'bg-[#0B1120] border-white/10 text-white'
                      : 'bg-white border-[#D1D6DB] text-[#191F28]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  className="min-h-[42px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[#1B64DA] text-white text-xs font-extrabold shrink-0 cursor-pointer"
                >
                  변경
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {savedNotice && (
        <div className="mt-1.5 text-[11.5px] font-extrabold text-[#1B64DA] break-keep">
          ✓ {savedNotice}
        </div>
      )}
    </div>
  );
};

export interface ShareQuoteLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: ProposalState;
  onUpdateState?: React.Dispatch<React.SetStateAction<ProposalState>>;
  customerName?: string;
  customerPhone?: string;
  initialMaskModels?: boolean;
  initialLockModification?: boolean;
  isDark?: boolean;
}

export interface SharedQuotePreedMeta {
  hasGenPreed: boolean;
  hasSubPreed: boolean;
  hasAnyPreed: boolean;
  genAccounts: number;
  subAccounts: number;
  guideLabel: string;
  smsGuideLine: string;
  kakaoGuideLine: string;
}

function resolveInitialShareModes(st: ProposalState): QuoteMode[] {
  return getActiveCompareModes(st);
}

function describePlanBenefitShort(plan: GeneralPlanData, mode: QuoteMode): string {
  if (mode === 'subscription') {
    const sCnt = !plan.hideSubPreed
      ? (plan.hiPlusCounts?.hi72 || 0) +
        (plan.hiPlusCounts?.hi90 || 0) +
        (plan.hiPlusCounts?.hi108 || 0)
      : 0;
    const cardObj =
      plan.selectedCardId && plan.selectedCardId !== 'none'
        ? AFFILIATE_CARDS.find((c) => c.id === plan.selectedCardId) || null
        : null;
    if (sCnt > 0 && cardObj) return `Hi구독플러스 ${sCnt}구좌 + ${cardObj.shortName}`;
    if (sCnt > 0) return `Hi구독플러스 ${sCnt}구좌`;
    if (cardObj) return `${cardObj.shortName} 단독`;
    return '기본 구독';
  }
  if (mode === 'general') {
    const gCnt = !plan.hideHiPreed
      ? (plan.generalHiPreedCounts?.hf75 || 0) +
        (plan.generalHiPreedCounts?.hf150 || 0) +
        (plan.generalHiPreedCounts?.hf225 || 0) +
        (plan.generalHiPreedCounts?.hf300 || 0)
      : 0;
    const hasCard = isAffiliateGeneralCardType(plan.generalCardType);
    if (gCnt > 0 && hasCard) return `Hi프리드 ${gCnt}건 + ${plan.generalCardType}`;
    if (gCnt > 0) return `Hi프리드 ${gCnt}건`;
    if (hasCard) return plan.generalCardType;
  }
  return '';
}

export function detectSharedQuotePreedMeta(
  state: ProposalState,
  compareModes?: QuoteMode[]
): SharedQuotePreedMeta {
  const modes =
    compareModes && compareModes.length > 0
      ? compareModes
      : getActiveCompareModes(state);
  let hasGenPreed = false;
  let hasSubPreed = false;
  let hasWoongjinPlanPreed = false;
  let genAccounts = 0;
  let subAccounts = 0;

  const inspectPlan = (plan: GeneralPlanData, mode: QuoteMode) => {
    const lpMeta = getLottePlanQuoteMeta({ ...plan, quoteMode: mode });
    if (lpMeta.isLottePlan) {
      if (lpMeta.woongjinTotalAccounts > 0) {
        hasWoongjinPlanPreed = true;
        subAccounts = Math.max(subAccounts, lpMeta.woongjinTotalAccounts);
      }
      return;
    }
    if ((mode === 'general' || mode === 'hybrid') && !plan.hideHiPreed) {
      const gCnt = calculateGeneralHiPreedSummary(
        plan.generalHiPreedCounts,
        Boolean(plan.hideHiPreed)
      ).totalAccounts;
      if (gCnt > 0) {
        hasGenPreed = true;
        genAccounts = Math.max(genAccounts, gCnt);
      }
    }
    if ((mode === 'subscription' || mode === 'hybrid') && !plan.hideSubPreed) {
      const sCnt = calculateHiPlusSummary(
        plan.hiPlusCounts,
        plan.subscriptionPeriod || 60,
        Boolean(plan.hideSubPreed)
      ).totalAccounts;
      if (sCnt > 0) {
        hasSubPreed = true;
        subAccounts = Math.max(subAccounts, sCnt);
      }
    }
  };

  if (modes.length >= 2) {
    modes.forEach((m) => {
      const mPlans = resolveShareableModePlansFromState(state, m);
      mPlans.forEach((pData) => inspectPlan(pData, m));
    });
  } else {
    const m = modes[0] || state.quoteMode;
    const validPlans = getAllGeneralPlanSummaries(state).filter((p) => p.hasData);
    if (validPlans.length > 0) {
      validPlans.forEach((p) => {
        inspectPlan(p.data, m);
      });
    } else {
      inspectPlan(state, m);
    }
  }

  const hasAnyPreed = hasGenPreed || hasSubPreed || hasWoongjinPlanPreed;
  const guideLabel = hasWoongjinPlanPreed
    ? 'Hi웅진플랜 안내서'
    : hasGenPreed && hasSubPreed
    ? 'Hi프리드 · Hi구독플러스 안내서'
    : hasSubPreed
    ? 'Hi구독플러스 안내서'
    : hasGenPreed
    ? 'Hi프리드 안내서'
    : '';

  return {
    hasGenPreed,
    hasSubPreed,
    hasAnyPreed,
    genAccounts,
    subAccounts,
    guideLabel,
    smsGuideLine: hasAnyPreed
      ? `📘 링크 내 [${guideLabel}(만기 100% 환급·멤버십 혜택)] 함께 동봉`
      : '',
    kakaoGuideLine: hasAnyPreed
      ? `📘 전용 링크에 [${guideLabel}(지원·납입·만기 100% 환급·멤버십 우대)]가 함께 동봉되어 있습니다.`
      : '',
  };
}

export function composeCustomerShareMessages(params: {
  profile: ConsultantProfile;
  customerName?: string;
  effectiveShareState: ProposalState;
  activeCompareList: QuoteMode[];
  activeUrl: string;
  includeIphoneLinkTip?: boolean;
  lockModification?: boolean;
}): { sms: string; kakao: string; preedMeta: SharedQuotePreedMeta } {
  const {
    profile,
    customerName = '',
    effectiveShareState,
    activeCompareList,
    activeUrl,
    includeIphoneLinkTip = false,
    lockModification = false,
  } = params;
  const preedMeta = detectSharedQuotePreedMeta(
    effectiveShareState,
    activeCompareList
  );
  const genSummary = calculateGeneralPurchaseSummary(effectiveShareState);
  const subSummary = calculateSubscriptionSummary(effectiveShareState);

  const formatSubMonthlyShort = (
    sSum: ReturnType<typeof calculateSubscriptionSummary>
  ) => {
    const sSurplus = getSubscriptionSurplusMeta(
      sSum.finalMonthlyFee,
      sSum.hiPlusPayoutMethod
    );
    if (sSurplus.isSurplusZone) {
      return sSurplus.monthlySurplus > 0
        ? `월 0원(${sSurplus.surplusStickyText})`
        : '월 0원';
    }
    return `월 ${sSum.finalMonthlyFee.toLocaleString()}원`;
  };

  const formatSubTotalShort = (
    sSum: ReturnType<typeof calculateSubscriptionSummary>
  ) => {
    const sSurplus = getSubscriptionSurplusMeta(
      sSum.finalMonthlyFee,
      sSum.hiPlusPayoutMethod
    );
    if (sSurplus.isSurplusZone || sSum.finalTotalFee <= 0) {
      return sSum.totalTermSurplus > 0
        ? `0원(누적 +${sSum.totalTermSurplus.toLocaleString()}원 초과입금)`
        : '0원';
    }
    return `${sSum.finalTotalFee.toLocaleString()}원`;
  };

  const cleanCustName = String(customerName || '')
    .trim()
    .replace(/\s*고객님$/, '')
    .trim();
  const honorific = cleanCustName ? `${cleanCustName} 고객님` : '고객님';
  const cleanUrl = String(activeUrl || '').trim();

  // 문자(SMS)는 요청 사양에 맞춰 초간결 2줄 + 독립 줄 URL(아이폰 자동링크 인식 최적화)로 고정
  const sms = [
    `${honorific} 견적제안서 입니다.`,
    `아래 링크 클릭시 확인가능 합니다.`,
    ...(cleanUrl ? ['', cleanUrl] : []),
    ...(includeIphoneLinkTip
      ? ['', `※ 아이폰은 보안상 '확인' 답장 후 링크 터치가 활성화됩니다.`]
      : []),
  ]
    .join('\n')
    .trim();

  const isMultiModeShare = activeCompareList.length >= 2;
  const anyModeHasMultiPlans = activeCompareList.some(
    (m) => getModePlanSummaries(effectiveShareState, m).filter((p) => p.hasData).length >= 2
  );
  const multiModeTabLabels = activeCompareList
    .map((m) => {
      const mLabel = m === 'general' ? '일반구매' : m === 'subscription' ? '구독구매' : '혼합구매';
      const cnt = Math.max(
        1,
        getModePlanSummaries(effectiveShareState, m).filter((p) => p.hasData).length
      );
      return cnt >= 2 ? `${mLabel}(1~${cnt}안)` : mLabel;
    })
    .join(' · ');

  const multiModeSummaries = activeCompareList.flatMap((m, idx) => {
    const rawSummaries = getModePlanSummaries(effectiveShareState, m);
    const validEntries = rawSummaries.filter((p) => p.hasData);
    const entries = validEntries.length > 0 ? validEntries : rawSummaries.slice(0, 1);
    const hasSubPlansInMode = entries.length >= 2;
    const modeTitle =
      m === 'general' ? '일반구매' : m === 'subscription' ? '구독구매' : '혼합구매';

    return entries.map((entry) => {
      const gSum = entry.genSummary;
      const sSum = entry.subSummary;
      const prefix = hasSubPlansInMode
        ? `[${modeTitle} ${entry.planNum}안]`
        : anyModeHasMultiPlans
        ? `[${modeTitle}]`
        : `[${idx + 1}안 ${modeTitle}]`;

      if (m === 'general') {
        return {
          mode: m,
          planLabel: `${entry.planNum}안`,
          modeTitle,
          line: `${prefix} 최종 체감가 ${gSum.rawNet.toLocaleString()}원`,
          itemNames: gSum.displayItems
            .map((it) => `${it.category}${it.modelName ? `(${it.modelName})` : ''}`)
            .filter(Boolean),
        };
      }
      if (m === 'subscription') {
        return {
          mode: m,
          planLabel: `${entry.planNum}안`,
          modeTitle,
          line: `${prefix} 최종 체감가 ${formatSubTotalShort(sSum)} (구독 ${formatSubMonthlyShort(sSum)} · ${sSum.periodLabel})`,
          itemNames: sSum.validSubNames,
        };
      }
      return {
        mode: m,
        planLabel: `${entry.planNum}안`,
        modeTitle,
        line: `${prefix} 최종 체감가 ${(gSum.rawNet + sSum.finalTotalFee).toLocaleString()}원 (일반 일시불 ${gSum.rawNet.toLocaleString()}원 + 구독 ${formatSubMonthlyShort(sSum)})`,
        itemNames: [
          ...gSum.displayItems
            .map((it) => `${it.category}${it.modelName ? `(${it.modelName})` : ''}`)
            .filter(Boolean),
          ...sSum.validSubNames,
        ],
      };
    });
  });

  const singleModeAllSummaries = getAllGeneralPlanSummaries(effectiveShareState).filter(
    (p) => p.hasData
  );
  const singleModeItems =
    singleModeAllSummaries.length >= 2
      ? Array.from(
          new Set(
            singleModeAllSummaries.flatMap((p) =>
              effectiveShareState.quoteMode === 'subscription'
                ? p.subSummary.validSubNames
                : effectiveShareState.quoteMode === 'hybrid'
                ? [
                    ...p.genSummary.displayItems
                      .map((it) => `${it.category}${it.modelName ? `(${it.modelName})` : ''}`)
                      .filter(Boolean),
                    ...p.subSummary.validSubNames,
                  ]
                : p.genSummary.displayItems
                    .map((it) => `${it.category}${it.modelName ? `(${it.modelName})` : ''}`)
                    .filter(Boolean)
            )
          )
        ).join(', ')
      : '';

  const itemLine = isMultiModeShare
    ? Array.from(new Set(multiModeSummaries.flatMap((s) => s.itemNames))).join(', ') ||
      '맞춤 가전 비교 패키지'
    : singleModeItems
    ? singleModeItems
    : effectiveShareState.quoteMode === 'subscription'
    ? subSummary.validSubNames.join(', ') || '맞춤 가전 구독 패키지'
    : effectiveShareState.generalItems
        .map((it) => `${it.category}${it.modelName ? `(${it.modelName})` : ''}`)
        .filter(Boolean)
        .join(', ') || '맞춤 가전 패키지';

  const subOneTimeExtra =
    subSummary.totalSubCashback +
    (subSummary.subInstantDiscount || 0) +
    subSummary.subLotteBillingDiscount;
  const subOneTimeLabel =
    subSummary.subLotteBillingDiscount > 0 && subSummary.totalSubCashback > 0
      ? `5% 청구할인·캐시백 -${subOneTimeExtra.toLocaleString()}원 반영`
      : subSummary.subLotteBillingDiscount > 0
      ? `롯데카드 5% 청구할인 -${subSummary.subLotteBillingDiscount.toLocaleString()}원 반영`
      : subSummary.totalSubCashback > 0
      ? `1회 캐시백 -${subSummary.totalSubCashback.toLocaleString()}원 반영`
      : '';

  const mainSubSurplus = getSubscriptionSurplusMeta(
    subSummary.finalMonthlyFee,
    subSummary.hiPlusPayoutMethod
  );
  const mainSubMonthlyHighlight = mainSubSurplus.isSurplusZone
    ? mainSubSurplus.monthlySurplus > 0
      ? `월 체감 0원 (${mainSubSurplus.surplusStickyText})`
      : '월 체감 0원'
    : `월 체감 ${subSummary.finalMonthlyFee.toLocaleString()}원`;

  const priceHighlight =
    effectiveShareState.quoteMode === 'subscription'
      ? `${mainSubMonthlyHighlight} (최종 ${
          subSummary.periodLabel
        } 체감가 ${formatSubTotalShort(subSummary)}${
          subOneTimeLabel ? ` · ${subOneTimeLabel}` : ''
        })`
      : effectiveShareState.quoteMode === 'hybrid'
      ? `일시불 체감 ${genSummary.rawNet.toLocaleString()}원 + 구독 ${formatSubMonthlyShort(
          subSummary
        )} (통합 최종 체감가 ${(
          genSummary.rawNet + subSummary.finalTotalFee
        ).toLocaleString()}원${subOneTimeLabel ? ` · ${subOneTimeLabel}` : ''})`
      : `최종 혜택 체감가 ${genSummary.rawNet.toLocaleString()}원`;

  const validSharePlans = getAllGeneralPlanSummaries(effectiveShareState).filter(
    (p) => p.hasData
  );
  const hasMultipleGeneralPlans = validSharePlans.length >= 2;
  const planRangeText = hasMultipleGeneralPlans
    ? validSharePlans.map((p) => `${p.planNum}안`).join('·')
    : '';

  const kakao = isMultiModeShare
    ? [
        `[${profile.storeName}] ${honorific} 맞춤 비교 견적서`,
        `상담 품목: ${itemLine}`,
        ...multiModeSummaries.map((s) => `• ${s.line}`),
        ...(preedMeta.hasAnyPreed ? [preedMeta.kakaoGuideLine] : []),
        ``,
        `아래 전용 링크에서 [${multiModeTabLabels}] 탭${
          preedMeta.hasAnyPreed ? '과 함께 동봉된 프리드 안내서' : ''
        }를 직접 확인해 보세요.`,
        ``,
        cleanUrl,
        ``,
        `담당: ${profile.name} (${normalizeConsultantRoleTitle(profile.roleTitle)})${
          profile.phone ? ` / ${profile.phone}` : ''
        }`,
        profile.greeting ? `"${profile.greeting}"` : '',
      ]
        .filter((line) => line !== undefined && line !== '')
        .join('\n')
    : [
        `[${profile.storeName}] ${honorific} ${
          hasMultipleGeneralPlans ? '맞춤 비교 견적서' : '공식 맞춤 견적서'
        }`,
        `상담 품목: ${itemLine}`,
        ...(hasMultipleGeneralPlans ? [] : [`핵심 혜택: ${priceHighlight}`]),
        ...(hasMultipleGeneralPlans
          ? validSharePlans.map((p) => {
              const bTag = describePlanBenefitShort(
                p.data,
                effectiveShareState.quoteMode
              );
              const tagPrefix = bTag ? `${bTag} · ` : '';
              if (effectiveShareState.quoteMode === 'subscription') {
                return `• [${p.planNum}안] ${tagPrefix}${formatSubMonthlyShort(p.subSummary)} (${p.subSummary.periodLabel} 총 ${formatSubTotalShort(p.subSummary)})`;
              }
              if (effectiveShareState.quoteMode === 'hybrid') {
                return `• [${p.planNum}안] 일시불 ${p.genSummary.rawNet.toLocaleString()}원 + 구독 ${formatSubMonthlyShort(p.subSummary)}`;
              }
              return `• [${p.planNum}안] ${tagPrefix}실결제 ${p.genSummary.payPrice.toLocaleString()}원 / 최종 체감 ${p.genSummary.rawNet.toLocaleString()}원`;
            })
          : []),
        ...(preedMeta.hasAnyPreed ? [preedMeta.kakaoGuideLine] : []),
        ``,
        lockModification
          ? `아래 전용 링크에서 상담 확정하신 최종 견적 내역을 확인하실 수 있습니다. (확정 조건 보호 적용)`
          : hasMultipleGeneralPlans
          ? `아래 전용 링크에서 [${planRangeText}] 조건별 체감가를 직접 전환 비교하실 수 있습니다.`
          : `아래 전용 링크에서 상세 혜택과 제휴카드·구좌별 조건을 확인하실 수 있습니다.`,
        ``,
        cleanUrl,
        ``,
        `담당: ${profile.name} (${normalizeConsultantRoleTitle(profile.roleTitle)})${
          profile.phone ? ` / ${profile.phone}` : ''
        }`,
        profile.greeting ? `"${profile.greeting}"` : '',
      ]
        .filter((line) => line !== undefined && line !== '')
        .join('\n');

  return { sms, kakao, preedMeta };
}

const MODE_ORDER: QuoteMode[] = ['general', 'subscription', 'hybrid'];

export const ShareQuoteLinkModal: React.FC<ShareQuoteLinkModalProps> = ({
  isOpen,
  onClose,
  state,
  onUpdateState,
  customerName = '',
  customerPhone = '',
  initialMaskModels = false,
  initialLockModification = false,
  isDark = false,
}) => {
  const [profile, setProfile] = useState<ConsultantProfile>(() =>
    loadConsultantProfile()
  );
  const [custInput, setCustInput] = useState<string>(customerName);
  const [custPhoneInput, setCustPhoneInput] = useState<string>(customerPhone);
  const [channelTab, setChannelTab] = useState<'sms' | 'kakao'>('sms');
  const [linkBundle, setLinkBundle] = useState<EncodedQuoteLinks | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [copiedType, setCopiedType] = useState<'sms' | 'kakao' | 'url' | null>(
    null
  );
  const [maskSharedModels, setMaskSharedModels] = useState<boolean>(
    initialMaskModels
  );
  const [lockModification, setLockModification] = useState<boolean>(
    Boolean(initialLockModification)
  );
  const [lockedTargetPlanNum, setLockedTargetPlanNum] = useState<number>(
    () => state.activeGeneralPlan || 1
  );
  const [selectedCompareModes, setSelectedCompareModes] = useState<QuoteMode[]>(
    () => resolveInitialShareModes(state)
  );
  const [includeIphoneTip, setIncludeIphoneTip] = useState<boolean>(false);

  const [cardDataUri, setCardDataUri] = useState<string>(() =>
    loadConsultantBusinessCardDataUri()
  );
  const [includeBusinessCard, setIncludeBusinessCard] = useState<boolean>(() =>
    loadConsultantCardAutoInclude()
  );
  const [cardActionNotice, setCardActionNotice] = useState<string | null>(null);
  const cardInputRef = useRef<HTMLInputElement | null>(null);

  const isFriendMode = isFriendRestrictedMode();
  const [showSenderConfig, setShowSenderConfig] = useState<boolean>(() => {
    const initProf = loadConsultantProfile();
    return Boolean(
      !initProf.name.trim() ||
        (isFriendMode && initProf.storeName.trim() === FRIEND_NEUTRAL_STORE_NAME)
    );
  });

  useEffect(() => {
    if (!isOpen) return;
    const curProf = loadConsultantProfile();
    setProfile(curProf);
    setShowSenderConfig(
      Boolean(
        !curProf.name.trim() ||
          (isFriendRestrictedMode() &&
            curProf.storeName.trim() === FRIEND_NEUTRAL_STORE_NAME)
      )
    );
    setCustInput(customerName || '');
    setCustPhoneInput(customerPhone || '');
    setMaskSharedModels(Boolean(initialMaskModels));
    setLockModification(Boolean(initialLockModification));
    setLockedTargetPlanNum(state.activeGeneralPlan || 1);
    setSelectedCompareModes(resolveInitialShareModes(state));
    setCopiedType(null);
    setCardActionNotice(null);

    setCardDataUri(loadConsultantBusinessCardDataUri());
    setIncludeBusinessCard(loadConsultantCardAutoInclude());
    void hydrateConsultantBusinessCardFromIdb().then((restored) => {
      if (restored) {
        setCardDataUri(restored);
        setIncludeBusinessCard(loadConsultantCardAutoInclude());
      }
    });

    if (isFriendRestrictedMode()) {
      void syncFriendRemoteProfileFromCloud().then((updated) => {
        if (updated) {
          setProfile(loadConsultantProfile());
        }
      });
    }

    const onProfileUpdated = () => {
      setProfile(loadConsultantProfile());
    };
    const onCardUpdated = () => {
      setCardDataUri(loadConsultantBusinessCardDataUri());
      setIncludeBusinessCard(loadConsultantCardAutoInclude());
    };
    window.addEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, onProfileUpdated);
    window.addEventListener(CONSULTANT_CARD_UPDATED_EVENT, onCardUpdated);
    return () => {
      window.removeEventListener(
        CONSULTANT_PROFILE_UPDATED_EVENT,
        onProfileUpdated
      );
      window.removeEventListener(CONSULTANT_CARD_UPDATED_EVENT, onCardUpdated);
    };
  }, [isOpen, customerName, customerPhone, initialMaskModels, initialLockModification]);

  const handleUploadBusinessCard = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressBusinessCardFileToDataUri(file);
      saveConsultantBusinessCardDataUri(compressed);
      setCardDataUri(compressed);
      setIncludeBusinessCard(true);
      setCardActionNotice(
        '✅ 본인 명함 사진이 저장되었습니다! 앞으로 제안서 발송 시 함께 보낼 수 있습니다.'
      );
    } catch {
      setCardActionNotice(
        '⚠️ 명함 사진을 불러오지 못했습니다. 다른 이미지로 다시 시도해 주세요.'
      );
    }
  };

  const handleRemoveBusinessCard = () => {
    clearConsultantBusinessCardDataUri();
    setCardDataUri('');
    setIncludeBusinessCard(false);
    setCardActionNotice('등록된 명함 사진이 삭제되었습니다.');
  };

  const handleToggleIncludeCard = () => {
    const next = !includeBusinessCard;
    setIncludeBusinessCard(next);
    saveConsultantCardAutoInclude(next);
  };

  const validMultiPlans = useMemo(
    () => getAllGeneralPlanSummaries(state).filter((p) => p.hasData),
    [state]
  );
  const isMultiPlanQuote = validMultiPlans.length >= 2;

  const isModeDataValid = (targetState: ProposalState, m: QuoteMode): boolean => {
    const summaries = getModePlanSummaries(targetState, m);
    if (summaries.some((s) => s.hasData)) {
      if (m === 'hybrid') {
        return summaries.some((s) => s.hasGen && s.hasSub);
      }
      return true;
    }
    const planData = resolveComparisonModePlanData(targetState, m);
    if (m === 'general') return hasMeaningfulGeneralItems(planData);
    if (m === 'subscription') return hasMeaningfulSubItems(planData);
    return hasMeaningfulGeneralItems(planData) && hasMeaningfulSubItems(planData);
  };

  const handleToggleShareMode = (modeId: QuoteMode) => {
    if (lockModification) return;
    setCopiedType(null);
    setSelectedCompareModes((prev) => {
      const exists = prev.includes(modeId);
      let nextList: QuoteMode[];
      if (exists) {
        if (prev.length <= 1) return prev;
        nextList = prev.filter((x) => x !== modeId);
      } else {
        nextList = MODE_ORDER.filter((x) => prev.includes(x) || x === modeId);
      }
      if (onUpdateState) {
        onUpdateState((prevState) => {
          const validNext = nextList.filter((m) => isModeDataValid(prevState, m));
          return {
            ...prevState,
            compareModes: validNext.length >= 2 ? validNext : undefined,
          };
        });
      }
      return nextList;
    });
  };

  const activeCompareList = useMemo<QuoteMode[]>(() => {
    if (lockModification) {
      return [state.quoteMode];
    }
    const ordered = MODE_ORDER.filter((m) => selectedCompareModes.includes(m));
    return ordered.length > 0 ? ordered : [state.quoteMode];
  }, [lockModification, selectedCompareModes, state.quoteMode]);

  const modePlanSummaryMap = useMemo(() => {
    const buildFor = (m: QuoteMode) => {
      const all = getModePlanSummaries(state, m);
      const valid = all.filter((s) => s.hasData);
      const rawAuthored = Array.isArray(state.modePlans?.[m])
        ? state.modePlans![m]!.filter((p) => hasPlanMeaningfulContentForMode(p, m))
        : [];
      return {
        all,
        valid,
        authoredCount:
          m === state.quoteMode ? valid.length : rawAuthored.length,
      };
    };
    return {
      general: buildFor('general'),
      subscription: buildFor('subscription'),
      hybrid: buildFor('hybrid'),
    };
  }, [state]);

  const unselectedAuthoredModes = useMemo<QuoteMode[]>(() => {
    if (lockModification) return [];
    return MODE_ORDER.filter(
      (m) =>
        !activeCompareList.includes(m) &&
        modePlanSummaryMap[m].authoredCount > 0 &&
        isModeDataValid(state, m)
    );
  }, [lockModification, activeCompareList, modePlanSummaryMap, state]);

  const handleIncludeAllAuthoredModes = () => {
    if (lockModification || unselectedAuthoredModes.length === 0) return;
    setCopiedType(null);
    const merged = MODE_ORDER.filter(
      (m) => activeCompareList.includes(m) || unselectedAuthoredModes.includes(m)
    );
    setSelectedCompareModes(merged);
    if (onUpdateState) {
      onUpdateState((prevState) => ({
        ...prevState,
        compareModes: merged.length >= 2 ? merged : undefined,
      }));
    }
  };

  const emptyModeWarnings = useMemo<string[]>(() => {
    const warnings: string[] = [];
    activeCompareList.forEach((m) => {
      const validEntries = modePlanSummaryMap[m].valid;
      if (m === 'general' && validEntries.length === 0) {
        warnings.push(
          '일반견적에 입력된 품목이 없습니다. 먼저 일반구매 탭에서 품목을 확인해 주세요.'
        );
      } else if (m === 'subscription' && validEntries.length === 0) {
        warnings.push(
          '구독견적에 입력된 품목이 없습니다. 먼저 구독구매 탭에서 품목을 확인해 주세요.'
        );
      } else if (
        m === 'hybrid' &&
        !validEntries.some((e) => e.hasGen && e.hasSub)
      ) {
        warnings.push(
          '혼합견적에 일반+구독 품목이 모두 입력되지 않았습니다. 혼합구매 탭을 확인해 주세요.'
        );
      }
    });
    return warnings;
  }, [activeCompareList, modePlanSummaryMap]);

  const hasEmptyModeWarning = emptyModeWarnings.length > 0;

  const composedShareBaseState = useMemo<ProposalState>(() => {
    const firstMode = activeCompareList[0];
    const switched =
      state.quoteMode !== firstMode
        ? switchQuoteModeInState(state, firstMode)
        : { ...state };
    if (activeCompareList.length < 2) {
      const sharePlans = resolveShareableModePlansFromState(switched, firstMode);
      const validPlans = getAllGeneralPlanSummaries({
        ...switched,
        generalPlans: sharePlans,
        generalPlan1: sharePlans[0],
        activeGeneralPlan: 1,
        ...sharePlans[0],
      }).filter((p) => p.hasData);

      if (lockModification && validPlans.length >= 2) {
        const chosenPlan = validPlans.some(
          (p) => p.planNum === lockedTargetPlanNum
        )
          ? lockedTargetPlanNum
          : validPlans[0].planNum;
        const singleConfirmed = confirmActiveGeneralPlanInState(
          switched,
          chosenPlan
        );
        return {
          ...singleConfirmed,
          compareModes: undefined,
        };
      }
      const primaryFirst = sharePlans[0];
      return {
        ...switched,
        ...primaryFirst,
        quoteMode: firstMode,
        compareModes: undefined,
        activeGeneralPlan: 1,
        generalPlans: sharePlans,
        generalPlan1: primaryFirst,
        generalPlan2: sharePlans[1] ?? createEmptyGeneralPlanData(firstMode, 2),
        modeConfigs: {
          ...(switched.modeConfigs || {}),
          [firstMode]: primaryFirst,
        },
        modePlans: {
          ...(switched.modePlans || {}),
          [firstMode]: sharePlans,
        },
      };
    }

    const genSharePlans = activeCompareList.includes('general')
      ? resolveShareableModePlansFromState(state, 'general')
      : undefined;
    const subSharePlans = activeCompareList.includes('subscription')
      ? resolveShareableModePlansFromState(state, 'subscription')
      : undefined;
    const hybSharePlans = activeCompareList.includes('hybrid')
      ? resolveShareableModePlansFromState(state, 'hybrid')
      : undefined;

    const nextModePlans = {
      ...(genSharePlans ? { general: genSharePlans } : {}),
      ...(subSharePlans ? { subscription: subSharePlans } : {}),
      ...(hybSharePlans ? { hybrid: hybSharePlans } : {}),
    };
    const nextModeConfigs = {
      ...(genSharePlans ? { general: genSharePlans[0] } : {}),
      ...(subSharePlans ? { subscription: subSharePlans[0] } : {}),
      ...(hybSharePlans ? { hybrid: hybSharePlans[0] } : {}),
    };
    const firstModePlans =
      nextModePlans[firstMode] || resolveShareableModePlansFromState(state, firstMode);
    const firstPrimary = firstModePlans[0];

    return {
      ...switched,
      ...firstPrimary,
      quoteMode: firstMode,
      compareModes: activeCompareList,
      activeGeneralPlan: 1,
      generalPlans: firstModePlans,
      generalPlan1: firstPrimary,
      generalPlan2: firstModePlans[1] ?? createEmptyGeneralPlanData(firstMode, 2),
      modeConfigs: nextModeConfigs,
      modePlans: nextModePlans,
    };
  }, [activeCompareList, state, lockModification, lockedTargetPlanNum]);

  const sampleRawModel = useMemo(() => {
    const genMod = (composedShareBaseState.generalItems || [])
      .map((it) => (it.modelName || '').trim())
      .find(Boolean);
    if (genMod) return genMod;
    const subMod = (composedShareBaseState.items || [])
      .map((it) => (it.modelName || '').trim())
      .find(Boolean);
    return subMod || 'RF85DB9581APW';
  }, [composedShareBaseState]);

  const effectiveShareState = useMemo(
    () =>
      maskSharedModels
        ? maskProposalStateModels(composedShareBaseState)
        : composedShareBaseState,
    [maskSharedModels, composedShareBaseState]
  );

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsGenerating(true);
    saveConsultantProfile(profile);

    const payload: SharedQuotePayload = {
      v: 1,
      createdAt: new Date().toISOString().slice(0, 10),
      customerName: custInput.trim() || undefined,
      consultant: profile,
      state: effectiveShareState,
      ...(lockModification ? { lockModification: true } : {}),
    };

    const delayMs = linkBundle ? 300 : 0;
    const timer = window.setTimeout(() => {
      createShortenedQuoteLinks(payload)
        .then((bundle) => {
          if (!cancelled) {
            setLinkBundle(bundle);
            setIsGenerating(false);
          }
        })
        .catch(() => {
          if (!cancelled) setIsGenerating(false);
        });
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, profile, custInput, effectiveShareState, lockModification]);

  if (!isOpen) return null;

  const activeUrl = linkBundle?.shortUrl || '';
  const isMultiModeShare = activeCompareList.length >= 2;
  const composedMessages = composeCustomerShareMessages({
    profile,
    customerName: custInput,
    effectiveShareState,
    activeCompareList,
    activeUrl,
    includeIphoneLinkTip: includeIphoneTip,
    lockModification,
  });
  const preedMeta = composedMessages.preedMeta;
  const buildSmsShareMessage = () => composedMessages.sms;
  const buildKakaoShareMessage = () => composedMessages.kakao;

  const previewText =
    channelTab === 'sms' ? buildSmsShareMessage() : buildKakaoShareMessage();

  const hasActiveCard = Boolean(cardDataUri && includeBusinessCard);

  const handleCopy = async (mode: 'sms' | 'kakao' | 'url') => {
    if (isGenerating || !activeUrl || hasEmptyModeWarning) return;
    const text =
      mode === 'sms'
        ? buildSmsShareMessage()
        : mode === 'kakao'
        ? buildKakaoShareMessage()
        : activeUrl;
    const ok = await safeCopyText(text);
    if (ok) {
      setCopiedType(mode);
      setTimeout(() => setCopiedType(null), 3000);
    }
  };

  const handleOpenNativeSmsApp = async () => {
    if (isGenerating || !activeUrl || hasEmptyModeWarning) return;
    const smsText = buildSmsShareMessage();
    if (hasActiveCard) {
      const copiedImg = await copyConsultantCardToClipboard(cardDataUri);
      if (copiedImg) {
        setCardActionNotice(
          '🪪 명함 이미지가 클립보드에 복사되었습니다! 열린 문자창(PC 휴대폰과 연결 Ctrl+V / 모바일 키보드 클립보드)에서 붙여넣기 하시면 명함도 함께 전송됩니다.'
        );
        await new Promise((r) => setTimeout(r, 260));
      }
    }
    window.location.href = buildNativeSmsHref(custPhoneInput, smsText);
  };

  const handleShareCardAndMessageTogether = () => {
    if (isGenerating || !activeUrl || hasEmptyModeWarning || !cardDataUri) return;
    const bodyText =
      channelTab === 'kakao' ? buildKakaoShareMessage() : buildSmsShareMessage();
    shareConsultantBusinessCardWithText({
      dataUri: cardDataUri,
      bodyText,
      customerPhone: custPhoneInput,
      storeName: profile.storeName,
      consultantName: profile.name,
    }).then(async (res) => {
      if (res === 'shared') {
        setCardActionNotice(
          custPhoneInput.trim()
            ? `✅ 명함 사진 + 제안서 공유창 전달 완료! (고객 번호 ${custPhoneInput.trim()} 자동 복사됨)`
            : '✅ 명함 사진 + 제안서 문구가 함께 첨부되었습니다!'
        );
      } else if (res === 'unsupported') {
        if (channelTab === 'kakao') {
          await safeCopyText(bodyText);
          setCopiedType('kakao');
          setTimeout(() => setCopiedType(null), 3000);
          setCardActionNotice(
            '✅ 카톡 안내문이 복사되었습니다! PC에서는 카카오톡 창에 붙여넣어 전송해 주세요.'
          );
        } else {
          void handleOpenNativeSmsApp();
        }
      }
    });
  };

  const handlePreviewCustomerScreen = () => {
    if (isGenerating || !activeUrl || hasEmptyModeWarning) return;
    const target = linkBundle?.compactUrl || activeUrl;
    window.open(target, '_blank', 'noopener,noreferrer');
  };

  const modeBadgeLabel =
    linkBundle?.mode === 'server'
      ? `단축 완료 (${activeUrl.length}자)`
      : linkBundle?.mode === 'external'
      ? `URL 단축 (${activeUrl.length}자)`
      : `경량 토큰 (${activeUrl.length}자)`;

  const shellCls = isDark
    ? 'bg-[#131C2E] text-slate-100 border-white/10'
    : 'bg-white text-[#191F28] border-[#D1D6DB]';
  const inputCls = isDark
    ? 'bg-[#0B1120] text-white border-white/10 placeholder:text-slate-500 focus:border-[#60A5FA]'
    : 'bg-[#F8FAFC] text-[#191F28] border-[#D1D6DB] placeholder:text-[#8B95A1] focus:border-[#1B64DA]';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-t-[4px] border-t-[#E60012] shadow-2xl overflow-hidden schedule-sheet-enter ${shellCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={cardInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadBusinessCard}
          className="hidden"
        />

        {/* 모달 상단 헤더 */}
        <div
          className={`px-5 py-4 border-b shrink-0 flex items-center justify-between gap-3 ${
            isDark ? 'bg-[#0B1120] border-white/10' : 'bg-[#F8FAFC] border-[#E5E8EB]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E60012] text-white flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-[#E60012] text-white text-[11.5px] font-black tracking-wider">
                  LOTTE HIMART
                </span>
                <span className="text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300">
                  고객 전용 미니 뷰어 발송
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black break-keep leading-snug mt-0.5">
                맞춤 견적 공유 링크 생성 · 전송
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 모달 본문 */}
        <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {/* STEP 1: 모델명 표시 보안 모드 선택 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#E60012]" />
                <span>STEP 1 · 모델코드 공개 방식 선택</span>
              </span>
              <span className="text-[11.5px] font-semibold text-[#8B95A1]">
                선택 즉시 링크 실시간 갱신
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMaskSharedModels(false);
                  setCopiedType(null);
                }}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  !maskSharedModels
                    ? isDark
                      ? 'bg-[#1E293B] border-[#60A5FA] text-white'
                      : 'bg-[#EFF6FF] border-[#1B64DA] text-[#191F28] shadow-2xs'
                    : isDark
                    ? 'bg-[#0B1120] border-white/10 text-slate-400 hover:text-slate-200'
                    : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#4E5968] hover:border-[#D1D6DB]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] sm:text-xs font-black flex items-center gap-1 min-w-0">
                    <Eye className="w-3.5 h-3.5 text-[#1B64DA] shrink-0" />
                    <span className="truncate">전체 모델명 공개</span>
                  </span>
                  {!maskSharedModels && (
                    <span className="px-1.5 py-0.5 rounded bg-[#1B64DA] text-white text-[11px] font-black whitespace-nowrap shrink-0">
                      선택됨
                    </span>
                  )}
                </div>
                <div className="mt-1.5 px-2 py-1 rounded bg-white dark:bg-black/40 border border-[#E5E8EB] dark:border-white/10 font-mono text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300 break-all">
                  예: {sampleRawModel}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMaskSharedModels(true);
                  setCopiedType(null);
                }}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  maskSharedModels
                    ? 'bg-[#FFF1F2] dark:bg-[#2A1519] border-[#E60012] text-[#191F28] dark:text-white shadow-2xs'
                    : isDark
                    ? 'bg-[#0B1120] border-white/10 text-slate-400 hover:text-slate-200'
                    : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#4E5968] hover:border-[#D1D6DB]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] sm:text-xs font-black flex items-center gap-1 min-w-0">
                    <EyeOff className="w-3.5 h-3.5 text-[#E60012] shrink-0" />
                    <span className="truncate">앞 3자리 외 ***</span>
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-black whitespace-nowrap shrink-0 ${
                      maskSharedModels
                        ? 'bg-[#E60012] text-white'
                        : 'bg-[#FFF1F2] text-[#E60012]'
                    }`}
                  >
                    {maskSharedModels ? '선택됨' : '비교방지'}
                  </span>
                </div>
                <div className="mt-1.5 px-2 py-1 rounded bg-white dark:bg-black/40 border border-[#FECDD3] dark:border-white/10 font-mono text-[11.5px] font-bold text-[#E60012] break-all">
                  예: {maskModelCodeAfter3(sampleRawModel)}
                </div>
                <div className="mt-1 text-[10.5px] font-semibold text-[#64748B] dark:text-slate-400 break-keep">
                  ※ 모델코드를 가려도 팝업의 제품 사진 · 핵심 스펙은 정상 노출됩니다
                </div>
              </button>
            </div>
          </div>

          {/* STEP 1-2: 확정 견적 고객 조건 변경 블럭 (카드 사용금액 · 프리드 갯수 잠금) */}
          <div
            className={`rounded-xl border p-3.5 space-y-2.5 ${
              lockModification
                ? isDark
                  ? 'bg-blue-950/35 border-blue-500/50'
                  : 'bg-[#EFF6FF] border-[#1D4ED8]'
                : isDark
                ? 'bg-[#0B1120] border-white/10'
                : 'bg-[#F8FAFC] border-[#E5E8EB]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-black flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-400" />
                <span>STEP 1-2 · 고객 뷰어 조건 변경 블럭 (확정 견적 잠금)</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10.5px] font-extrabold ${
                  lockModification
                    ? 'bg-[#1D4ED8] text-white'
                    : isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-white border border-[#D1D5DB] text-[#4E5968]'
                }`}
              >
                {lockModification ? '🔒 변경 차단 활성' : '비교 시뮬레이션 허용'}
              </span>
            </div>

            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLockModification(false);
                  setCopiedType(null);
                }}
                className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  !lockModification
                    ? isDark
                      ? 'bg-[#1E293B] border-[#60A5FA] text-white'
                      : 'bg-white border-2 border-[#111827] text-[#191F28]'
                    : isDark
                    ? 'bg-[#0B1120] border-white/10 text-slate-400'
                    : 'bg-white/70 border-[#D1D6DB] text-[#4E5968]'
                }`}
              >
                <div className="text-xs font-black">조건 비교 허용 (기본)</div>
                <div className="text-[11px] opacity-80 mt-0.5 break-keep leading-tight">
                  고객이 프로모션·카드 구간 비교 가능 (새로고침 시 초기 셋팅 복귀)
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLockModification(true);
                  setCopiedType(null);
                }}
                className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  lockModification
                    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-xs'
                    : isDark
                    ? 'bg-[#0B1120] border-white/10 text-slate-300 hover:text-white'
                    : 'bg-white border-[#D1D6DB] text-[#191F28] hover:border-[#1D4ED8]'
                }`}
              >
                <div className="text-xs font-black flex items-center gap-1">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>확정 견적 조건 변경 블럭</span>
                </div>
                <div
                  className={`text-[11px] mt-0.5 break-keep leading-tight ${
                    lockModification ? 'text-blue-100' : 'opacity-80'
                  }`}
                >
                  확정 건 · 카드 사용금액 및 프리드 갯수 변경을 완전 차단
                </div>
              </button>
            </div>

            {lockModification && isMultiPlanQuote && (
              <div className="pt-1.5 border-t border-current/10 space-y-1.5">
                <div className="text-[11px] font-extrabold break-keep">
                  확정하여 단독 발송할 설계안을 선택해 주세요:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {validMultiPlans.map((p) => {
                    const isPicked = lockedTargetPlanNum === p.planNum;
                    const desc = describePlanBenefitShort(p.data, state.quoteMode);
                    return (
                      <button
                        key={p.planNum}
                        type="button"
                        onClick={() => {
                          setLockedTargetPlanNum(p.planNum);
                          setCopiedType(null);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition ${
                          isPicked
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-white text-[#191F28] border-[#CBD5E1]'
                        }`}
                      >
                        {isPicked ? '✓ ' : ''}
                        {p.planNum}안{desc ? ` (${desc})` : ''} 확정
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: 함께 보낼 견적탭 구성 */}
          <div
            className={`rounded-xl border p-3.5 space-y-2.5 ${
              isDark ? 'bg-[#0B1120] border-white/10' : 'bg-[#F8FAFC] border-[#E5E8EB]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-black flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#1B64DA]" />
                <span>
                  STEP 2 · 함께 보낼 구매방식 및 다중 설계안(1~6안) 구성
                </span>
              </span>
              {unselectedAuthoredModes.length > 0 && (
                <button
                  type="button"
                  onClick={handleIncludeAllAuthoredModes}
                  className="px-2 py-0.5 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap"
                >
                  + 작성된 타 방식({unselectedAuthoredModes
                    .map((m) =>
                      m === 'general' ? '일반' : m === 'subscription' ? '구독' : '혼합'
                    )
                    .join('·')}) 함께 동봉
                </button>
              )}
            </div>

            {!lockModification && (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {(
                  [
                    { id: 'general' as QuoteMode, label: '일반구매' },
                    { id: 'subscription' as QuoteMode, label: '구독구매' },
                    { id: 'hybrid' as QuoteMode, label: '혼합구매' },
                  ]
                ).map((m) => {
                  const checked = activeCompareList.includes(m.id);
                  const planCnt = Math.max(
                    checked ? 1 : 0,
                    modePlanSummaryMap[m.id].valid.length
                  );
                  const hasAuthored = modePlanSummaryMap[m.id].authoredCount > 0;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleToggleShareMode(m.id)}
                      className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-xs font-extrabold flex items-center justify-between gap-1 transition cursor-pointer ${
                        checked
                          ? isDark
                            ? 'bg-[#60A5FA] text-[#0B1120] border-[#60A5FA]'
                            : 'bg-[#191F28] text-white border-[#191F28]'
                          : hasAuthored
                          ? isDark
                            ? 'bg-blue-950/35 text-blue-200 border-blue-500/50 hover:border-blue-400'
                            : 'bg-[#EFF6FF]/70 text-[#1E40AF] border-[#93C5FD] hover:border-[#1D4ED8]'
                          : isDark
                          ? 'bg-[#131C2E] text-slate-400 border-white/10 hover:text-white'
                          : 'bg-white text-[#4E5968] border-[#D1D6DB] hover:text-[#191F28]'
                      }`}
                    >
                      <span className="whitespace-nowrap">
                        {checked ? '✓ ' : '+ '}
                        {m.label}
                      </span>
                      {planCnt >= 1 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10.5px] font-black whitespace-nowrap ${
                            checked
                              ? planCnt >= 2
                                ? 'bg-[#E60012] text-white'
                                : 'bg-white/20 text-current'
                              : 'bg-[#DBEAFE] dark:bg-blue-500/25 text-[#1D4ED8] dark:text-blue-200'
                          }`}
                        >
                          {planCnt}안
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#BFDBFE] dark:border-blue-800 px-3 py-2.5 text-xs font-bold text-[#1E3A8A] dark:text-blue-200 space-y-2">
              <div className="flex items-center gap-1.5 font-extrabold text-[#1B64DA] dark:text-blue-300 break-keep">
                <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />
                <span>
                  {lockModification
                    ? '확정 선택하신 단일 설계안이 조건 변경 잠금 상태로 발송됩니다'
                    : '선택된 구매방식의 모든 설계안(1~6안)이 하나의 링크에 컬러 비교 탭으로 동봉됩니다'}
                </span>
              </div>
              <div className="space-y-1.5">
                {activeCompareList.map((m) => {
                  const mTitle =
                    m === 'general'
                      ? '일반구매'
                      : m === 'subscription'
                      ? '구독구매'
                      : '혼합구매';
                  const mPlans = getModePlanSummaries(composedShareBaseState, m);
                  const validList = mPlans.filter((p) => p.hasData);
                  const showList = validList.length > 0 ? validList : mPlans.slice(0, 1);
                  return (
                    <div
                      key={`share-bundle-${m}`}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <span className="px-2 py-0.5 rounded bg-[#191F28] dark:bg-slate-800 text-white text-[11px] font-black whitespace-nowrap">
                        {mTitle} ({showList.length}개 안)
                      </span>
                      {showList.map((p) => {
                        const desc = describePlanBenefitShort(p.data, m);
                        const pTheme = getPlanVisualTheme(p.planNum);
                        return (
                          <span
                            key={`${m}-p-${p.planNum}`}
                            style={{
                              backgroundColor: pTheme.softBgHex,
                              borderColor: pTheme.softBorderHex,
                              color: pTheme.textHex,
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-extrabold"
                          >
                            <span
                              style={{ backgroundColor: pTheme.accentHex }}
                              className="px-1.2 py-0.1 rounded text-[10px] font-black text-white"
                            >
                              {p.planNum}안
                            </span>
                            {desc && <span>{desc}</span>}
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {emptyModeWarnings.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {emptyModeWarnings.map((warn, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-amber-300 bg-amber-50 text-amber-950 px-3 py-2 text-xs font-bold flex items-start gap-1.5 leading-snug"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span className="break-keep">{warn}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* STEP 3: 고객 · 소속 지점 · 담당 컨설턴트 정보 */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                  고객 성함 (견적서 상단 표기)
                </label>
                <input
                  type="text"
                  value={custInput}
                  onChange={(e) => setCustInput(e.target.value)}
                  placeholder="예: 김민수"
                  className={`w-full px-3 py-2 rounded-lg border text-base sm:text-xs font-bold focus:outline-none ${inputCls}`}
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                  고객 연락처 (문자앱 수신번호)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={custPhoneInput}
                  onChange={(e) => setCustPhoneInput(e.target.value)}
                  placeholder="010-0000-0000"
                  className={`w-full px-3 py-2 rounded-lg border text-base sm:text-xs font-bold font-mono focus:outline-none ${inputCls}`}
                />
              </div>
            </div>

            {/* 발신 담당자 · 명함 · 뷰어 설정 접이식 요약 바 */}
            <div
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 flex-wrap ${
                isDark
                  ? 'bg-[#0B1120] border-white/10 text-slate-200'
                  : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]'
              }`}
            >
              <div className="min-w-0 flex-1 text-xs font-bold truncate">
                <span className="text-[#8B95A1] dark:text-slate-400 mr-1.5">발신자</span>
                <span>{profile.storeName || '롯데하이마트'}</span>
                <span className="mx-1 text-[#8B95A1]">·</span>
                <span>{profile.name || '담당자 미입력'}</span>
                <span className="mx-1 text-[#8B95A1]">·</span>
                <span className={cardDataUri && includeBusinessCard ? 'text-[#1B64DA] dark:text-blue-300' : 'text-[#8B95A1]'}>
                  {cardDataUri && includeBusinessCard ? '명함 동봉 ON' : '명함 미동봉'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSenderConfig((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                    isDark
                      ? 'bg-[#1E293B] border-white/15 text-slate-200'
                      : 'bg-white border-[#D1D6DB] text-[#191F28]'
                  }`}
                >
                  {showSenderConfig ? '발신 설정 접기 ▴' : '발신 프로필 편집 ▾'}
                </button>
                <button
                  type="button"
                  onClick={() => openGlobalSettingsModal('profile')}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold text-[#1B64DA] dark:text-blue-300 cursor-pointer"
                >
                  통합설정
                </button>
              </div>
            </div>

            {showSenderConfig && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                      소속 지점명 (자동저장 · 고객 견적서 및 카톡 상단 표기)
                    </label>
                    <input
                      type="text"
                      value={profile.storeName}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          storeName: e.target.value,
                          storeCustomized: true,
                        }))
                      }
                      placeholder="예: 롯데하이마트 수원점"
                      className={`w-full px-3 py-2 rounded-lg border text-base sm:text-xs font-bold focus:outline-none ${inputCls}`}
                    />
                    {isFriendMode &&
                      profile.storeName.trim() === FRIEND_NEUTRAL_STORE_NAME && (
                        <p className="mt-1 text-[11px] font-bold text-[#1B64DA] dark:text-blue-300 break-keep">
                          💡 본인 소속 지점명(예: 롯데하이마트 OO점)을 한 번 입력해 두면 다음부터 자동 저장됩니다.
                        </p>
                      )}
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                      담당 컨설턴트 (자동저장)
                    </label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="예: 홍길동"
                      className={`w-full px-3 py-2 rounded-lg border text-base sm:text-xs font-bold focus:outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-extrabold text-[#4E5968] dark:text-slate-300 mb-1">
                      담당자 직통 번호 (통화·문자 연동)
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={profile.phone}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, phone: e.target.value }))
                      }
                      placeholder="010-0000-0000"
                      className={`w-full px-3 py-2 rounded-lg border text-base sm:text-xs font-bold font-mono focus:outline-none ${inputCls}`}
                    />
                  </div>
                </div>

                {/* STEP 4: 본인 명함 사진 업로드 & 자동 동봉 설정 */}
                <div
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    cardDataUri && includeBusinessCard
                      ? isDark
                        ? 'bg-blue-950/35 border-blue-500/40'
                        : 'bg-[#EFF6FF] border-[#BFDBFE]'
                      : isDark
                      ? 'bg-[#0B1120] border-white/10'
                      : 'bg-[#F8FAFC] border-[#E5E8EB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ImageIcon className="w-4 h-4 text-[#1B64DA] dark:text-blue-400 shrink-0" />
                      <span className="text-xs font-black break-keep">
                        내 명함 사진 함께 보내기 (1회 등록 시 자동 유지)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => cardInputRef.current?.click()}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer border ${
                          isDark
                            ? 'bg-[#1E293B] border-white/15 text-slate-100 hover:bg-slate-700'
                            : 'bg-white border-[#D1D6DB] text-[#191F28] hover:bg-[#F2F4F6]'
                        }`}
                      >
                        <Upload className="w-3 h-3" />
                        <span>{cardDataUri ? '명함 교체' : '명함 등록'}</span>
                      </button>
                      {cardDataUri && (
                        <>
                          <button
                            type="button"
                            onClick={handleToggleIncludeCard}
                            className={`px-2.5 py-1 rounded-lg text-[11.5px] font-black cursor-pointer transition ${
                              includeBusinessCard
                                ? 'bg-[#1B64DA] text-white'
                                : isDark
                                ? 'bg-slate-800 text-slate-300 border border-white/10'
                                : 'bg-white text-[#4E5968] border border-[#D1D6DB]'
                            }`}
                          >
                            {includeBusinessCard ? '동봉 ON' : '동봉 OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveBusinessCard}
                            title="등록된 명함 사진 삭제"
                            className="p-1.5 rounded-lg text-[#8B95A1] hover:text-[#E60012] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {cardDataUri ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={cardDataUri}
                        alt="등록된 내 명함"
                        className="w-20 max-h-14 object-contain rounded-lg border border-[#BFDBFE] dark:border-white/15 bg-white shrink-0"
                      />
                      <p className="text-[11.5px] font-semibold text-[#4E5968] dark:text-slate-300 leading-snug break-keep">
                        하단 파란색 <strong>[명함사진 함께 보내기]</strong> 버튼을 누르면 명함 이미지와 제안서 문구가 함께 전송됩니다.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11.5px] font-medium text-[#8B95A1] leading-snug break-keep">
                      본인 명함 사진을 한 번 등록해 두면 앞으로 고객 제안서 문자·카톡 발송 시 명함을 함께 보낼 수 있습니다.
                    </p>
                  )}

                  {cardActionNotice && (
                    <div className="rounded-lg bg-white/90 dark:bg-[#0B1120] border border-[#BFDBFE] dark:border-blue-500/35 px-3 py-2 text-[11.5px] font-extrabold text-[#1B64DA] dark:text-blue-300 leading-snug break-keep">
                      {cardActionNotice}
                    </div>
                  )}
                </div>

                {!isFriendMode && (
                  <SecurityDomainConfigBox
                    isDark={isDark}
                    onDomainChanged={() => {
                      setProfile((p) => ({ ...p }));
                    }}
                  />
                )}
              </div>
            )}
          </div>

          {preedMeta.hasAnyPreed && (
            <div
              className={`rounded-xl border px-3 py-2 flex items-center gap-2 ${
                isDark
                  ? 'bg-[#0B1120] border-white/10 text-slate-200'
                  : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400 shrink-0" />
              <span className="text-[11.5px] font-semibold text-[#4E5968] dark:text-slate-300 break-keep">
                프리드가 적용된 안을 선택할 때만 고객 뷰어에 <strong>[프리드 100% 환급 안내]</strong> 탭이 노출됩니다.
              </span>
            </div>
          )}

          {/* 생성된 단축 URL 바 */}
          <div
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2.5 ${
              maskSharedModels
                ? 'bg-[#FFF1F2] dark:bg-[#2A1519] border-[#FECDD3] dark:border-[#E60012]/50'
                : isDark
                ? 'bg-[#0B1120] border-white/10'
                : 'bg-[#EFF6FF] border-[#BFDBFE]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div
                className={`text-[11.5px] font-black ${
                  maskSharedModels ? 'text-[#E60012]' : 'text-[#1B64DA]'
                }`}
              >
                {isGenerating
                  ? '전용 링크 생성 중...'
                  : maskSharedModels
                  ? `[모델가림 보안 링크] ${modeBadgeLabel}`
                  : `[전체 모델명 공개 링크] ${modeBadgeLabel}`}
              </div>
              <div className="text-xs font-mono font-bold break-all leading-snug mt-0.5">
                {activeUrl || '생성 중...'}
              </div>
            </div>
            <button
              type="button"
              disabled={isGenerating || !activeUrl || hasEmptyModeWarning}
              onClick={() => handleCopy('url')}
              className={`min-h-[36px] shrink-0 px-3 py-1.5 rounded-lg text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 whitespace-nowrap ${
                maskSharedModels
                  ? 'bg-[#E60012] hover:bg-[#C8000F]'
                  : 'bg-[#1B64DA] hover:bg-[#1552B5]'
              }`}
            >
              {copiedType === 'url' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>복사됨</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{isGenerating ? '생성중...' : '링크 복사'}</span>
                </>
              )}
            </button>
          </div>

          {/* 채널 탭 + 메시지 미리보기 */}
          <div className="space-y-2">
            <div
              className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${
                isDark ? 'bg-[#0B1120] border-white/10' : 'bg-[#F2F4F6] border-[#E5E8EB]'
              }`}
            >
              <button
                type="button"
                onClick={() => setChannelTab('sms')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  channelTab === 'sms'
                    ? isDark
                      ? 'bg-[#60A5FA] text-[#0B1120]'
                      : 'bg-[#191F28] text-white'
                    : 'text-[#4E5968] dark:text-slate-400 hover:text-[#191F28]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>문자(SMS) 발송용</span>
              </button>
              <button
                type="button"
                onClick={() => setChannelTab('kakao')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  channelTab === 'kakao'
                    ? 'bg-[#FEE500] text-[#191919]'
                    : 'text-[#4E5968] dark:text-slate-400 hover:text-[#191F28]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>카카오톡 발송용</span>
              </button>
            </div>

            <div
              className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                isDark
                  ? 'bg-[#0B1120] border-white/10 text-slate-300'
                  : 'bg-[#F8FAFC] border-[#E5E8EB] text-[#191F28]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap text-[11.5px] font-extrabold text-[#8B95A1]">
                <span>발송 문구 미리보기</span>
                <div className="flex items-center gap-2">
                  {channelTab === 'sms' && (
                    <button
                      type="button"
                      onClick={() => setIncludeIphoneTip((v) => !v)}
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold cursor-pointer transition ${
                        includeIphoneTip
                          ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                          : isDark
                          ? 'bg-[#131C2E] border-white/10 text-slate-300'
                          : 'bg-white border-[#D1D6DB] text-[#4E5968]'
                      }`}
                      title="미등록 번호 문자 링크가 비활성화되는 아이폰 고객을 위한 답장 안내 1줄 추가"
                    >
                      {includeIphoneTip ? '🍎 아이폰 링크안내 포함됨' : '+ 아이폰 링크안내 1줄'}
                    </button>
                  )}
                  <span className="tabular-nums">{previewText.length}자</span>
                </div>
              </div>
              <pre className="whitespace-pre-wrap break-all font-sans text-xs leading-relaxed max-h-28 overflow-y-auto">
                {previewText}
              </pre>
            </div>
          </div>

          {/* 하단 발송 실행 버튼 */}
          {hasActiveCard ? (
            <button
              type="button"
              disabled={isGenerating || !activeUrl || hasEmptyModeWarning}
              onClick={handleShareCardAndMessageTogether}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 shadow-xs"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>
                {isGenerating
                  ? '링크 갱신 중...'
                  : channelTab === 'kakao'
                  ? '🪪 명함사진 + 카톡 함께 보내기'
                  : '🪪 명함사진 + 문자 함께 보내기'}
              </span>
            </button>
          ) : channelTab === 'sms' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isGenerating || !activeUrl || hasEmptyModeWarning}
                onClick={() => void handleOpenNativeSmsApp()}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>
                  {isGenerating ? '링크 갱신 중...' : '문자앱 바로 열기 (폰·PC)'}
                </span>
              </button>

              <button
                type="button"
                disabled={isGenerating || !activeUrl || hasEmptyModeWarning}
                onClick={() => handleCopy('sms')}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#191F28] hover:bg-[#262F3D] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
              >
                {copiedType === 'sms' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>문자 안내문+링크 복사됨</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>{isGenerating ? '링크 갱신 중...' : '문자 안내문 + 링크 복사'}</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isGenerating || !activeUrl || hasEmptyModeWarning}
              onClick={() => handleCopy('kakao')}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#FEE500] hover:bg-[#FDD835] text-[#191919] text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              {copiedType === 'kakao' ? (
                <>
                  <Check className="w-4 h-4 text-[#1B64DA] shrink-0" />
                  <span>카톡 안내문+링크 복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>{isGenerating ? '링크 갱신 중...' : '카톡 안내문 + 링크 복사'}</span>
                </>
              )}
            </button>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11.5px] text-[#8B95A1] font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1B64DA] shrink-0" />
              <span>고객 전용 격리 뷰어로 안전하게 연결됩니다</span>
            </span>
            <button
              type="button"
              disabled={!activeUrl || hasEmptyModeWarning}
              onClick={handlePreviewCustomerScreen}
              className="text-xs font-extrabold text-[#1B64DA] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>고객 화면 미리보기</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
