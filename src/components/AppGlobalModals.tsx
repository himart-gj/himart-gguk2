import React, { Suspense, useEffect, useState } from 'react';
import { AppStep } from '../types/proposal';
import { AsCenterModal, CardIssueModal } from './QuickCenterModal';
import { PartnerLinksModal } from './PartnerLinksModal';
import {
  OPEN_PARTNER_MANUAL_MODAL_EVENT,
  OpenPartnerManualDetail,
  PartnerManualViewerModal,
} from './PartnerManualViewerModal';
import {
  fetchPartnerManualsMap,
  hasConfiguredCloudEndpoint,
} from '../utils/partnerManualSync';
import {
  GlobalSettingsModal,
  GlobalSettingsTab,
  OPEN_GLOBAL_SETTINGS_MODAL_EVENT,
} from './GlobalSettingsModal';
import { FriendOneTimeNoticeModal } from './FriendOneTimeNoticeModal';
import { OPEN_POP_TYPE_SELECT_MODAL_EVENT } from '../pop/popModeSelector';
import {
  OPEN_STORE_POLICY_MODAL_EVENT,
  PolicyGuideTab,
  StorePolicyQuickModal,
} from './StorePolicyGuideView';
import { getCachedCustomers } from '../crm/services/gasApi';
import { PAST_DELIVERY_POPUP_DISMISSED_KEY } from '../utils/workspaceDraftPersistence';
import { ExternalLink, Smartphone, Lock } from 'lucide-react';
import { FlagshipModalShell } from './ui/FlagshipModalShell';
import { SurfaceCard } from './ui/SurfaceCard';
import {
  detectInstallEnvironment,
  launchUrlInAndroidChrome,
} from '../utils/pwaInstallManager';

const StoreAdminUploadHubModal = React.lazy(() =>
  import('./StoreAdminUploadHubModal').then((m) => ({
    default: m.StoreAdminUploadHubModal,
  }))
);
const ScheduleModal = React.lazy(() =>
  import('./ScheduleModal').then((m) => ({ default: m.ScheduleModal }))
);
const CardInstallmentModal = React.lazy(() =>
  import('./CardInstallmentModal').then((m) => ({
    default: m.CardInstallmentModal,
  }))
);
const AiCommandModal = React.lazy(() =>
  import('./AiCommandModal').then((m) => ({ default: m.AiCommandModal }))
);
const CommandOmnibarModal = React.lazy(() =>
  import('./CommandOmnibarModal').then((m) => ({
    default: m.CommandOmnibarModal,
  }))
);
const SaveToCrmModal = React.lazy(() =>
  import('../crm/components/SaveToCrmModal').then((m) => ({
    default: m.SaveToCrmModal,
  }))
);
const PopTypeSelectModal = React.lazy(() =>
  import('../pop/PopTypeSelectModal').then((m) => ({
    default: m.PopTypeSelectModal,
  }))
);
const PastDeliveryCheckModal = React.lazy(() =>
  import('../crm/components/PastDeliveryCheckModal').then((m) => ({
    default: m.PastDeliveryCheckModal,
  }))
);

export interface AppGlobalModalsProps extends Record<string, any> {
  setInitialCrmFilterTab?: (tab: 'urgent' | 'delivery' | 'gifts' | undefined) => void;
}

export const AppGlobalModals: React.FC<AppGlobalModalsProps> = ({
  activeCrmCustomers,
  activeCustomer,
  aiInitialCommand,
  applyRestoredProposalState,
  careDataset,
  currentState,
  handleConfirmAllDeliveredFromHome,
  handleConfirmDeliveredFromHome,
  handleConfirmStealthPin,
  handleEnterMode,
  handleOpenCustomerInQuoteBuilder,
  installmentDataset,
  isAiCommandModalOpen,
  isAsCenterOpen,
  isCardIssueOpen,
  isDark,
  isFriendMode = false,
  canViewSchedule: canViewScheduleProp,
  isHomePastDeliveryOpen,
  isInstallGuideOpen,
  isInstallmentModalOpen,
  isOmnibarOpen,
  isPartnerLinksOpen,
  isSaveToCrmOpen,
  isScheduleModalOpen,
  isOwnerDbUnlocked = false,
  isStealthPinOpen,
  isUploadHubOpen,
  navigateToStep,
  pastDueCustomersHome,
  setActiveCustomer,
  setActiveMode,
  setAiInitialCommand,
  setCrmCustomers,
  setGeneralState,
  setHybridState,
  setInitialCrmCustomerId,
  setInitialCrmFilterTab,
  setInitialCrmTab,
  setIsAiCommandModalOpen,
  setIsAsCenterOpen,
  setIsCardIssueOpen,
  setIsHomePastDeliveryOpen,
  setIsInstallGuideOpen,
  setIsInstallmentModalOpen,
  setIsOmnibarOpen,
  setIsPartnerLinksOpen,
  setIsSaveToCrmOpen,
  setIsScheduleModalOpen,
  setIsStealthPinOpen,
  setIsUploadHubOpen,
  setParseError,
  setParseGeneralError,
  setStealthPinError,
  setStealthPinInput,
  setSubscriptionState,
  stealthPinError,
  stealthPinInput,
  step,
  toggleUiTheme,
  uploadHubFocus,
}) => {
  const canViewSchedule = typeof canViewScheduleProp === 'boolean' ? canViewScheduleProp : !isFriendMode;
  const [policyModalTab, setPolicyModalTab] = useState<PolicyGuideTab | null>(null);
  const [globalSettingsTab, setGlobalSettingsTab] = useState<GlobalSettingsTab | null>(null);
  const [isPopTypeModalOpen, setIsPopTypeModalOpen] = useState<boolean>(false);
  const [partnerManualTarget, setPartnerManualTarget] =
    useState<OpenPartnerManualDetail | null>(null);

  useEffect(() => {
    const onOpenPolicy = (ev: Event) => {
      const customEv = ev as CustomEvent<{ tab?: PolicyGuideTab }>;
      setPolicyModalTab(customEv.detail?.tab || 'freed');
    };
    const onOpenManual = (ev: Event) => {
      const customEv = ev as CustomEvent<OpenPartnerManualDetail>;
      setPartnerManualTarget(customEv.detail || {});
    };
    if (hasConfiguredCloudEndpoint()) {
      void fetchPartnerManualsMap();
    }
    const onOpenGlobalSettings = (ev: Event) => {
      const customEv = ev as CustomEvent<{ tab?: GlobalSettingsTab }>;
      setGlobalSettingsTab(customEv.detail?.tab || 'profile');
    };
    window.addEventListener(OPEN_STORE_POLICY_MODAL_EVENT, onOpenPolicy);
    window.addEventListener(OPEN_PARTNER_MANUAL_MODAL_EVENT, onOpenManual);
    const onOpenPopType = () => setIsPopTypeModalOpen(true);
    window.addEventListener(OPEN_GLOBAL_SETTINGS_MODAL_EVENT, onOpenGlobalSettings);
    window.addEventListener(OPEN_POP_TYPE_SELECT_MODAL_EVENT, onOpenPopType);
    return () => {
      window.removeEventListener(OPEN_STORE_POLICY_MODAL_EVENT, onOpenPolicy);
      window.removeEventListener(OPEN_PARTNER_MANUAL_MODAL_EVENT, onOpenManual);
      window.removeEventListener(OPEN_GLOBAL_SETTINGS_MODAL_EVENT, onOpenGlobalSettings);
      window.removeEventListener(OPEN_POP_TYPE_SELECT_MODAL_EVENT, onOpenPopType);
    };
  }, []);

  return (
    <>
      {isFriendMode && <FriendOneTimeNoticeModal isDark={isDark} />}
      <Suspense fallback={null}>
        {isPopTypeModalOpen && (
          <PopTypeSelectModal
            isOpen={isPopTypeModalOpen}
            onClose={() => setIsPopTypeModalOpen(false)}
            onSelectKind={() => {
              if (step !== 'pop-printer') {
                navigateToStep('pop-printer');
              }
            }}
          />
        )}
      </Suspense>
      <CardIssueModal
        isOpen={isCardIssueOpen}
        onClose={() => setIsCardIssueOpen(false)}
      />
      <AsCenterModal
        isOpen={isAsCenterOpen}
        onClose={() => setIsAsCenterOpen(false)}
      />
      <PartnerLinksModal
        isOpen={isPartnerLinksOpen}
        onClose={() => setIsPartnerLinksOpen(false)}
        isDark={isDark}
      />
      {Boolean(partnerManualTarget) && (
      <PartnerManualViewerModal
        isOpen={Boolean(partnerManualTarget)}
        initialManualId={partnerManualTarget?.manualId}
        initialChapterId={partnerManualTarget?.chapterId}
        isFriendMode={Boolean(isFriendMode)}
        onOpenCloudSetup={() => {
          setIsPartnerLinksOpen(false);
          setIsUploadHubOpen?.(true);
        }}
        onClose={() => setPartnerManualTarget(null)}
      />
      )}
      {Boolean(policyModalTab) && (
        <StorePolicyQuickModal
          isOpen={Boolean(policyModalTab)}
          initialTab={policyModalTab || 'freed'}
          onClose={() => setPolicyModalTab(null)}
        />
      )}
      {Boolean(globalSettingsTab) && (
        <GlobalSettingsModal
          isOpen={Boolean(globalSettingsTab)}
          initialTab={globalSettingsTab || 'profile'}
          onClose={() => setGlobalSettingsTab(null)}
          isDark={Boolean(isDark)}
          onToggleTheme={toggleUiTheme}
          isFriendMode={Boolean(isFriendMode)}
          isOwnerDbUnlocked={Boolean(!isFriendMode && isOwnerDbUnlocked)}
          onOpenUploadHub={() => setIsUploadHubOpen?.(true)}
        />
      )}

      <Suspense fallback={null}>
        {!isFriendMode && isUploadHubOpen && (
          <StoreAdminUploadHubModal
            isOpen={Boolean(isUploadHubOpen)}
            onClose={() => setIsUploadHubOpen?.(false)}
            isDark={isDark}
            initialFocus={uploadHubFocus ?? null}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {isInstallmentModalOpen && (
          <CardInstallmentModal
            isOpen={isInstallmentModalOpen}
            onClose={() => setIsInstallmentModalOpen(false)}
          />
        )}

        {canViewSchedule && isScheduleModalOpen && (
          <ScheduleModal
            isOpen={isScheduleModalOpen}
            onClose={() => setIsScheduleModalOpen(false)}
            isDark={isDark}
            onToggleTheme={toggleUiTheme}
            customers={activeCrmCustomers}
            onOpenCrmCustomer={(customerId) => {
              setIsScheduleModalOpen(false);
              setInitialCrmTab?.(undefined);
              setInitialCrmFilterTab?.(undefined);
              setInitialCrmCustomerId?.(customerId || null);
              navigateToStep('crm');
            }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {isOmnibarOpen && (
          <CommandOmnibarModal
            isOpen={isOmnibarOpen}
            onClose={() => setIsOmnibarOpen(false)}
            isDark={isDark}
            isFriendMode={Boolean(isFriendMode)}
            canViewSchedule={canViewSchedule}
            customers={activeCrmCustomers}
            careDataset={careDataset}
            installmentDataset={installmentDataset}
            onNavigateStep={(nextStep) => {
              if (nextStep === 'crm') {
                setInitialCrmTab?.(undefined);
                setInitialCrmFilterTab?.(undefined);
              }
              navigateToStep(nextStep);
            }}
            onEnterQuoteMode={(mode) => handleEnterMode(mode)}
            onOpenCustomerQuote={(cust) =>
              handleOpenCustomerInQuoteBuilder(cust)
            }
            onOpenScheduleModal={() => {
              if (canViewSchedule) setIsScheduleModalOpen(true);
            }}
            onOpenInstallmentModal={() => setIsInstallmentModalOpen(true)}
            onOpenCardIssueModal={() => setIsCardIssueOpen(true)}
            onOpenAsCenterModal={() => setIsAsCenterOpen(true)}
            onOpenPartnerLinksModal={() => setIsPartnerLinksOpen(true)}
            onRunInAiCopilot={(cmd) => {
              setAiInitialCommand(cmd);
              setIsAiCommandModalOpen(true);
            }}
          />
        )}

        {isAiCommandModalOpen && (
        <AiCommandModal
          isOpen={isAiCommandModalOpen}
          onClose={() => setIsAiCommandModalOpen(false)}
          isFriendMode={Boolean(isFriendMode)}
          initialCommand={aiInitialCommand}
          onClearInitialCommand={() => setAiInitialCommand('')}
          currentProposalState={currentState}
          onApplyToQuote={(nextState, targetStep) => {
            if (nextState.quoteMode === 'general') {
              setGeneralState(nextState);
            } else if (nextState.quoteMode === 'subscription') {
              setSubscriptionState(nextState);
            } else {
              setHybridState(nextState);
            }
            setActiveMode(nextState.quoteMode);
            setParseError(null);
            setParseGeneralError(null);
            navigateToStep(targetStep);
          }}
          onCustomerSaved={(savedCust, nextState) => {
            setActiveCustomer({
              id: savedCust.id,
              name: savedCust.name,
              phone: savedCust.phone,
            });
            setCrmCustomers(getCachedCustomers());
            if (nextState.quoteMode === 'general') {
              setGeneralState(nextState);
            } else if (nextState.quoteMode === 'subscription') {
              setSubscriptionState(nextState);
            } else {
              setHybridState(nextState);
            }
            setActiveMode(nextState.quoteMode);
          }}
          onOpenScheduleModal={() => {
            if (canViewSchedule) setIsScheduleModalOpen(true);
          }}
          onOpenCareTable={() => navigateToStep('care-table')}
          onOpenInstallmentModal={() => setIsInstallmentModalOpen(true)}
          onOpenAsCenterModal={() => setIsAsCenterOpen(true)}
          onOpenInsuranceView={() => navigateToStep('insurance')}
          onOpenCrmScreen={() => {
            setInitialCrmTab(undefined);
            setInitialCrmFilterTab?.(undefined);
            navigateToStep('crm');
          }}
          onLoadCrmCustomerQuote={(cust) => {
            const latestQuote =
              Array.isArray(cust.quotes) && cust.quotes.length > 0
                ? cust.quotes[0]
                : undefined;
            applyRestoredProposalState(
              cust,
              latestQuote?.proposalState ?? (cust as any).proposalState,
              latestQuote?.itemSummary ?? cust.items,
              latestQuote?.paidAmount ?? Number(cust.paidAmount),
              latestQuote?.quoteMode
            );
          }}
        />
        )}

        {isSaveToCrmOpen && (
          <SaveToCrmModal
            isOpen={isSaveToCrmOpen}
            onClose={() => setIsSaveToCrmOpen(false)}
            state={currentState}
            activeCustomer={activeCustomer}
            onSavedSuccess={(savedCust) => {
              setActiveCustomer(savedCust);
              setCrmCustomers(getCachedCustomers());
            }}
          />
        )}
      </Suspense>

      {isInstallGuideOpen && (
        <div className="no-print">
          <FlagshipModalShell
            isOpen={isInstallGuideOpen}
            onClose={() => setIsInstallGuideOpen(false)}
            title="바탕화면 전용 앱 설치 안내"
            subtitle="한 번만 추가해 두면 일반 앱처럼 주소창 없이 바로 실행됩니다"
            badge="간편 설치"
            icon={<Smartphone className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />}
            maxWidthClass="max-w-md"
            bodyClassName="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1"
            footer={
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsInstallGuideOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#191F28] dark:bg-[#60A5FA] hover:opacity-90 text-white dark:text-[#0B1120] text-xs font-extrabold transition cursor-pointer"
                >
                  확인했습니다
                </button>
              </div>
            }
          >
            {(() => {
              const modalEnv = detectInstallEnvironment();
              if (
                modalEnv.isAndroid &&
                (modalEnv.isInAppBrowser || modalEnv.isSamsungBrowser)
              ) {
                return (
                  <SurfaceCard tone="benefit" padded className="space-y-2">
                    <div className="text-xs sm:text-[13px] font-extrabold text-[#1B64DA] dark:text-blue-300">
                      🌐 삼성 갤럭시 간편 설치 (크롬 자동 전환)
                    </div>
                    <p className="text-xs text-[#4E5968] dark:text-slate-300 leading-relaxed font-medium break-keep">
                      아래 버튼을 누르면 <strong>구글 크롬(Chrome)</strong>으로 바로 열리며 상단 <strong>[앱 설치]</strong> 버튼으로 한 번에 바탕화면 설치가 됩니다.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        launchUrlInAndroidChrome(window.location.href)
                      }
                      className="min-h-[42px] w-full py-2.5 px-4 rounded-xl bg-[#1B64DA] hover:bg-[#1552B5] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <ExternalLink className="w-4 h-4 shrink-0" />
                      <span>크롬(Chrome)으로 열어서 설치하기</span>
                    </button>
                  </SurfaceCard>
                );
              }
              return null;
            })()}

            <SurfaceCard tone="benefit" padded className="space-y-1.5">
              <div className="text-xs sm:text-[13px] font-extrabold text-[#191F28] dark:text-slate-100 flex items-center gap-1.5">
                <span>🤖 삼성 갤럭시 · 안드로이드 · PC (크롬 권장)</span>
              </div>
              <p className="text-xs text-[#4E5968] dark:text-slate-300 leading-relaxed font-medium break-keep">
                1) 크롬 화면 오른쪽 맨 위 <strong className="text-[#191F28] dark:text-slate-100">점 3개 [⋮]</strong> 버튼을 누릅니다.
                <br />
                2) 메뉴에서 <strong className="text-[#191F28] dark:text-slate-100">[앱 설치]</strong> 또는 <strong className="text-[#191F28] dark:text-slate-100">[홈 화면에 추가]</strong>를 누르면 바탕화면에 <strong className="text-[#1B64DA] dark:text-blue-300">하이마트 상담앱</strong> 아이콘이 생성됩니다.
                <br />
                <span className="text-[11px] opacity-85">
                  ※ 삼성 인터넷 사용 시: 오른쪽 아래 <strong>[≡]</strong> ➔ <strong>[+ 현재 페이지 추가]</strong> ➔ <strong>[홈 화면]</strong>
                </span>
              </p>
            </SurfaceCard>

            <SurfaceCard tone="sub" padded className="space-y-1.5">
              <div className="text-xs sm:text-[13px] font-extrabold text-[#191F28] dark:text-slate-100 flex items-center gap-1.5">
                <span>🍎 아이폰 · 아이패드 (Safari 브라우저 필수)</span>
              </div>
              <p className="text-xs text-[#4E5968] dark:text-slate-300 leading-relaxed font-medium break-keep">
                1) 반드시 기본 <strong>Safari(나침반 모양 앱)</strong>로 주소를 엽니다.
                <br />
                2) 화면 맨 아래 가운데 <strong className="text-[#191F28] dark:text-slate-100">[공유 버튼 (네모 위 화살표 ↑)]</strong>을 터치합니다.
                <br />
                3) 메뉴를 살짝 올려 <strong className="text-[#191F28] dark:text-slate-100">[홈 화면에 추가 (+)]</strong> ➔ 우측 상단 <strong className="text-[#191F28] dark:text-slate-100">[추가]</strong>를 누르면 바탕화면에 아이콘이 생깁니다!
              </p>
            </SurfaceCard>
          </FlagshipModalShell>
        </div>
      )}

      {!isFriendMode && isStealthPinOpen && (
        <div className="no-print">
          <FlagshipModalShell
            isOpen={isStealthPinOpen}
            onClose={() => setIsStealthPinOpen(false)}
            title="개인 보안 코드 인증"
            badge="보안"
            icon={<Lock className="w-4 h-4 text-[#E60012] dark:text-[#FF3B47]" />}
            maxWidthClass="max-w-xs"
            bodyClassName="p-4 sm:p-5 space-y-3.5"
          >
            <input
              type="password"
              inputMode="numeric"
              value={stealthPinInput}
              onChange={(e) => {
                setStealthPinInput(e.target.value);
                setStealthPinError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmStealthPin();
              }}
              placeholder="보안 코드 입력"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/70 text-[#191F28] dark:text-slate-100 placeholder:text-[#8B95A1] dark:placeholder:text-slate-500 text-center font-mono tabular-nums text-base font-extrabold focus:outline-none focus:border-[#1B64DA] dark:focus:border-blue-400 transition-colors"
            />
            {stealthPinError && (
              <p className="text-xs font-bold text-[#E60012] dark:text-[#FF3B47] text-center">
                코드가 일치하지 않습니다.
              </p>
            )}
            <button
              type="button"
              onClick={handleConfirmStealthPin}
              className="w-full py-2.5 rounded-xl bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              확인
            </button>
          </FlagshipModalShell>
        </div>
      )}

      <Suspense fallback={null}>
        {step !== 'crm' && step !== 'marketing-db' && isHomePastDeliveryOpen && (
          <PastDeliveryCheckModal
            isOpen={isHomePastDeliveryOpen}
            customers={pastDueCustomersHome}
            isDark={isDark}
            onConfirmDelivered={handleConfirmDeliveredFromHome}
            onConfirmAllDelivered={handleConfirmAllDeliveredFromHome}
            onClose={() => {
              sessionStorage.setItem(PAST_DELIVERY_POPUP_DISMISSED_KEY, '1');
              setIsHomePastDeliveryOpen(false);
            }}
          />
        )}
      </Suspense>
    </>
  );
};

interface ScreenErrorBoundaryProps {
  stepKey: string;
  onResetToHome: () => void;
  children: React.ReactNode;
}
interface ScreenErrorBoundaryState {
  error: Error | null;
}
export class ScreenErrorBoundary extends React.Component<
  ScreenErrorBoundaryProps,
  ScreenErrorBoundaryState
> {
  state: ScreenErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ScreenErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: ScreenErrorBoundaryProps) {
    if (prevProps.stepKey !== this.props.stepKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3 bg-[#F2F4F6] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100">
          <div className="text-sm font-extrabold text-[#E60012] dark:text-[#FF3B47]">
            화면을 불러오는 중 일시적인 오류가 발생했습니다.
          </div>
          <div className="text-xs text-[#4E5968] dark:text-slate-400 max-w-md break-all">
            {this.state.error.message}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="px-4 py-2 rounded-xl bg-[#1B64DA] hover:bg-[#1554B8] text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              다시 시도
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                this.props.onResetToHome();
              }}
              className="px-4 py-2 rounded-xl bg-[#191F28] dark:bg-slate-800 hover:opacity-90 text-white text-xs font-extrabold transition-colors cursor-pointer"
            >
              홈으로 이동
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function getStepShortLabel(s: AppStep): string {
  switch (s) {
    case 'home':
      return '홈';
    case 'crm':
      return '통합고객관리';
    case 'marketing-db':
      return '인스타DB';
    case 'input':
      return '견적서';
    case 'proposal':
      return '제안서';
    case 'care-table':
      return '조견표';
    case 'lotte-plan':
      return '플랜계산기';
    case 'pop-printer':
      return 'POP출력';
    case 'himobile':
      return '하이모바일';
    case 'allcare-guide':
      return '올케어';
    case 'insurance':
      return '보험안내';
    default:
      return '홈';
  }
}
