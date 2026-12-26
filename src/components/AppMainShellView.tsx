import React, { Suspense, useCallback, useRef, useState } from 'react';
import { ControlPanel } from './ControlPanel';
import { ProposalPreview } from './ProposalPreview';
import { scrollToTopInstant } from '../utils/mobileQaRuntime';
import { isOwnerMarketingDbUnlocked } from '../utils/marketingDbEngine';
import { getCachedCustomers } from '../crm/services/gasApi';
import { Columns2 } from 'lucide-react';
import { AppHeaderAndHome } from './AppHeaderAndHome';
import { AppGlobalModals, ScreenErrorBoundary } from './AppGlobalModals';
import {
  canAccessStoreSchedule,
  isFriendRestrictedMode,
} from '../utils/friendAccessGuard';

const PopPrinterApp = React.lazy(() =>
  import('../pop/PopPrinterApp').then((m) => ({ default: m.PopPrinterApp }))
);
const CrmApp = React.lazy(() =>
  import('../crm/CrmApp').then((m) => ({ default: m.CrmApp }))
);
const HiMobileView = React.lazy(() =>
  import('./HiMobileView').then((m) => ({ default: m.HiMobileView }))
);
const InsuranceGuideView = React.lazy(() =>
  import('./InsuranceGuideView').then((m) => ({
    default: m.InsuranceGuideView,
  }))
);
const CareTableView = React.lazy(() =>
  import('./CareTableView').then((m) => ({ default: m.CareTableView }))
);
const LottePlanCalcView = React.lazy(() =>
  import('./LottePlanCalcView').then((m) => ({ default: m.LottePlanCalcView }))
);
const AllCareGuideView = React.lazy(() =>
  import('./AllCareGuideView').then((m) => ({ default: m.AllCareGuideView }))
);
const MarketingDbManagerView = React.lazy(
  () => import('./MarketingDbManagerView')
);

const QUOTE_SPLIT_PCT_KEY = 'himart_quote_split_pct_v1';
const DEFAULT_QUOTE_SPLIT_PCT = 44;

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

export const AppMainShellView: React.FC<{ ctx: Record<string, any> }> = ({ ctx }) => {
  const {
    activeCrmCustomers,
    activeCustomer,
    activeMode,
    aiInitialCommand,
    applyRestoredProposalState,
    backButtonLabel,
    canViewSchedule,
    careDataset,
    careUpdateMonthBadge,
    currentScreenBadgeLabel,
    currentState,
    foldStageMode,
    handleConfirmAllDeliveredFromHome,
    handleConfirmDeliveredFromHome,
    handleConfirmStealthPin,
    handleEnterMode,
    handleHomeButtonClick,
    handleInstallAppClick,
    handleNavigateBack,
    handleOpenCustomerInQuoteBuilder,
    handleOpenQuoteRecordInQuoteBuilder,
    handleParseGeneralImage,
    handleParseImage,
    handleSwitchQuoteModeInPlace,
    initialCrmCustomerId,
    initialCrmFilterTab,
    initialCrmTab,
    installmentDataset,
    isAiCommandModalOpen,
    isAsCenterOpen,
    isCardIssueOpen,
    isDark,
    isFriendMode,
    isHomePastDeliveryOpen,
    isInstallGuideOpen,
    isInstallmentModalOpen,
    isMenuOpen,
    isOmnibarOpen,
    isOnline,
    isOwnerDbUnlocked,
    isParsing,
    isParsingGeneral,
    isPartnerLinksOpen,
    isSaveToCrmOpen,
    isScheduleModalOpen,
    isStandalone,
    isStealthPinOpen,
    isUploadHubOpen,
    menuContainerRef,
    metricsCrmCustomers,
    navigateToStep,
    ownerDbQuickSummary,
    parseError,
    parseGeneralError,
    pastDueCustomersHome,
    pendingCount,
    pushAppHistoryGuard,
    setActiveCustomer,
    setActiveMode,
    setAiInitialCommand,
    setCrmCustomers,
    setCurrentState,
    setFoldStageMode,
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
    setIsMenuOpen,
    setIsOmnibarOpen,
    setIsOwnerDbUnlocked,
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
    setUploadHubFocus,
    stealthPinError,
    stealthPinInput,
    step,
    subScanNotice,
    toggleUiTheme,
    unconfirmedLogisticsCountHome,
    unpaidGiftCountHome,
    uploadHubFocus,
    urgentCount,
  } = ctx;

  const [quoteSplitPct, setQuoteSplitPct] = useState<number>(() =>
    loadSavedQuoteSplitPct()
  );
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const splitGridRef = useRef<HTMLDivElement | null>(null);
  const splitDragRef = useRef<{ startX: number; origPct: number } | null>(null);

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

  const isLockedSplitStage =
    step === 'input' && (foldStageMode === 'split' || foldStageMode === 'preview');

  return (
    <div
      className={`app-shell-bg min-h-[100dvh] w-full flex flex-col transition-colors duration-200 ${
        isLockedSplitStage
          ? 'min-[680px]:h-[100dvh] min-[680px]:max-h-[100dvh] min-[680px]:overflow-hidden print:h-auto print:max-h-none print:overflow-visible'
          : ''
      } ${
        isDark ? 'bg-[#0B1120] text-[#F8FAFC]' : 'bg-[#F2F4F6] text-[#191F28]'
      }`}
    >
      <AppHeaderAndHome
        activeCrmCustomers={activeCrmCustomers}
        metricsCrmCustomers={metricsCrmCustomers}
        canViewSchedule={canViewSchedule}
        activeMode={activeMode}
        backButtonLabel={backButtonLabel}
        careUpdateMonthBadge={careUpdateMonthBadge}
        currentScreenBadgeLabel={currentScreenBadgeLabel}
        handleEnterMode={handleEnterMode}
        handleHomeButtonClick={handleHomeButtonClick}
        handleInstallAppClick={handleInstallAppClick}
        handleNavigateBack={handleNavigateBack}
        isDark={isDark}
        isFriendMode={isFriendMode}
        isMenuOpen={isMenuOpen}
        isOnline={isOnline}
        isOwnerDbUnlocked={!isFriendMode && isOwnerDbUnlocked}
        isStandalone={isStandalone}
        menuContainerRef={menuContainerRef}
        navigateToStep={navigateToStep}
        ownerDbQuickSummary={ownerDbQuickSummary}
        pendingCount={pendingCount}
        pushAppHistoryGuard={pushAppHistoryGuard}
        setInitialCrmCustomerId={setInitialCrmCustomerId}
        setInitialCrmFilterTab={setInitialCrmFilterTab}
        setInitialCrmTab={setInitialCrmTab}
        setIsAiCommandModalOpen={setIsAiCommandModalOpen}
        setIsAsCenterOpen={setIsAsCenterOpen}
        setIsCardIssueOpen={setIsCardIssueOpen}
        setIsInstallmentModalOpen={setIsInstallmentModalOpen}
        setIsMenuOpen={setIsMenuOpen}
        setIsOmnibarOpen={setIsOmnibarOpen}
        setIsPartnerLinksOpen={setIsPartnerLinksOpen}
        setIsScheduleModalOpen={(open: boolean) => {
          if (!canAccessStoreSchedule()) return;
          setIsScheduleModalOpen(open);
        }}
        setIsUploadHubOpen={(open: boolean) => {
          if (isFriendRestrictedMode()) return;
          if (open) setUploadHubFocus(null);
          setIsUploadHubOpen(open);
        }}
        step={step}
        toggleUiTheme={toggleUiTheme}
        unconfirmedLogisticsCountHome={unconfirmedLogisticsCountHome}
        unpaidGiftCountHome={unpaidGiftCountHome}
        urgentCount={urgentCount}
      />

      <ScreenErrorBoundary
        stepKey={`${step}-${activeMode}`}
        onResetToHome={() => navigateToStep('home', { reset: true })}
      >
      {/* ==================== STEP 1: 조건 입력 & 폴드/PC 3-모드 실시간 상담 스테이지 ==================== */}
      {step === 'input' && (
        <div
          className={`flex-1 min-h-0 w-full flex flex-col ${
            isLockedSplitStage
              ? 'min-[680px]:overflow-hidden print:overflow-visible'
              : ''
          }`}
        >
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
                  {foldStageMode === 'split'
                    ? '좌우 동시 비교 상담'
                    : foldStageMode === 'preview'
                    ? '제안서 실시간 미리보기'
                    : '견적 입력 집중'}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap ml-auto">
              {/* 좌우 동시 보기일 때 입력칸 : 미리보기 비율 조절 바 */}
              {foldStageMode === 'split' && (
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
                    const isActivePreset = Math.abs(quoteSplitPct - preset.pct) <= 2;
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
                  const active = foldStageMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        if (foldStageMode !== opt.id) {
                          setFoldStageMode(opt.id);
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
              {foldStageMode === 'input' && (
                <button
                  type="button"
                  onClick={() => navigateToStep('proposal')}
                  className="px-3.5 py-1.5 rounded-lg bg-[#E60012] hover:bg-[#C8000F] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap transition shadow-xs"
                >
                  제안서 완성 · 공유하기 →
                </button>
              )}
            </div>
          </div>

          {foldStageMode === 'split' ? (
            <div
              ref={splitGridRef}
              style={{ ['--quote-left-pct' as any]: `${quoteSplitPct}%` }}
              className="flex-1 min-h-0 w-full flex flex-col min-[680px]:grid min-[680px]:grid-cols-[minmax(220px,var(--quote-left-pct))_10px_minmax(250px,1fr)] min-[680px]:grid-rows-[minmax(0,1fr)] min-[680px]:overflow-hidden print:block print:h-auto print:overflow-visible"
            >
              {/* 좌측 입력칸: 우측 미리보기는 화면에 고정된 채 입력칸만 단독으로 끝까지 부드럽게 스크롤 */}
              <div
                id="quote-split-input-scroll"
                data-scroll-container="true"
                className="min-[680px]:h-full min-[680px]:min-h-0 min-[680px]:overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] min-w-0 pb-10 no-print"
              >
                <ControlPanel
                  state={currentState}
                  onChange={setCurrentState}
                  onParseImage={handleParseImage}
                  isParsing={isParsing}
                  parseError={parseError}
                  subScanNotice={subScanNotice}
                  onParseGeneralImage={handleParseGeneralImage}
                  isParsingGeneral={isParsingGeneral}
                  parseGeneralError={parseGeneralError}
                  onShowProposal={() => navigateToStep('proposal')}
                  onBackToHome={handleNavigateBack}
                  backLabel={backButtonLabel}
                  activeCustomer={activeCustomer}
                  onClearActiveCustomer={() => setActiveCustomer(null)}
                  onOpenSaveToCrm={() => setIsSaveToCrmOpen(true)}
                  onSwitchMode={handleSwitchQuoteModeInPlace}
                  embeddedSplitMode
                />
              </div>

              {/* 중앙 터치·마우스 비율 조절 드래그 구분선 (더블탭/더블클릭 시 기본 44:56 복원) */}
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

              {/* 우측 제안서 미리보기: 상단 액션바 고정 + 내부 시트 독립 스크롤 */}
              <div
                id="quote-split-preview-pane"
                className="hidden min-[680px]:block min-[680px]:h-full min-[680px]:min-h-0 min-[680px]:overflow-hidden min-w-0 print:block print:h-auto print:overflow-visible"
              >
                <ProposalPreview
                  state={currentState}
                  onChange={setCurrentState}
                  onBackToInput={() => setFoldStageMode('input')}
                  activeCustomer={activeCustomer}
                  onOpenSaveToCrm={() => setIsSaveToCrmOpen(true)}
                  onSwitchMode={handleSwitchQuoteModeInPlace}
                  embeddedSplitMode
                  isDark={isDark}
                />
              </div>
            </div>
          ) : foldStageMode === 'preview' ? (
            <div className="flex-1 min-h-0 w-full min-[680px]:overflow-hidden print:h-auto print:overflow-visible">
              <ProposalPreview
                state={currentState}
                onChange={setCurrentState}
                onBackToInput={() => setFoldStageMode('input')}
                activeCustomer={activeCustomer}
                onOpenSaveToCrm={() => setIsSaveToCrmOpen(true)}
                onSwitchMode={handleSwitchQuoteModeInPlace}
                embeddedSplitMode
                isDark={isDark}
              />
            </div>
          ) : (
            <ControlPanel
              state={currentState}
              onChange={setCurrentState}
              onParseImage={handleParseImage}
              isParsing={isParsing}
              parseError={parseError}
              subScanNotice={subScanNotice}
              onParseGeneralImage={handleParseGeneralImage}
              isParsingGeneral={isParsingGeneral}
              parseGeneralError={parseGeneralError}
              onShowProposal={() => navigateToStep('proposal')}
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
              activeCustomer={activeCustomer}
              onClearActiveCustomer={() => setActiveCustomer(null)}
              onOpenSaveToCrm={() => setIsSaveToCrmOpen(true)}
              onSwitchMode={handleSwitchQuoteModeInPlace}
            />
          )}
        </div>
      )}

      {/* ==================== STEP 2: 제안서 / 프리드 안내서 미리보기 화면 ==================== */}
      {step === 'proposal' && (
        <ProposalPreview
          state={currentState}
          onChange={setCurrentState}
          onBackToInput={handleNavigateBack}
          activeCustomer={activeCustomer}
          onOpenSaveToCrm={() => setIsSaveToCrmOpen(true)}
          onSwitchMode={handleSwitchQuoteModeInPlace}
          isDark={isDark}
        />
      )}

      {/* ==================== 지연 로딩(React.lazy) 서브 뷰 영역 ==================== */}
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center py-20 text-xs sm:text-sm font-black opacity-70">
              화면을 준비하고 있습니다...
            </div>
          }
        >
          {step === 'lotte-plan' && (
            <LottePlanCalcView
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
            />
          )}
          {step === 'pop-printer' && (
            <PopPrinterApp
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
            />
          )}
          {step === 'crm' && (
            <CrmApp
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
              onOpenCustomerInQuoteBuilder={handleOpenCustomerInQuoteBuilder}
              onOpenQuoteRecordInQuoteBuilder={handleOpenQuoteRecordInQuoteBuilder}
              onCustomersChange={(list) => setCrmCustomers(list)}
              initialSettlementTab={initialCrmTab}
              initialFilterTab={initialCrmFilterTab}
              initialSelectedCustomerId={initialCrmCustomerId}
            />
          )}
          {!isFriendMode && step === 'marketing-db' && (isOwnerDbUnlocked || isOwnerMarketingDbUnlocked()) && (
            <MarketingDbManagerView
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
              onLockAndHideMenu={() => {
                setIsOwnerDbUnlocked(false);
                navigateToStep('home', { reset: true });
              }}
              onOpenCustomerInCrm={(custId) => {
                setInitialCrmTab(undefined);
                setInitialCrmFilterTab(undefined);
                setInitialCrmCustomerId(custId || null);
                setCrmCustomers(getCachedCustomers());
                navigateToStep('crm');
              }}
              onOpenCustomerInQuoteBuilder={(cust) => {
                setCrmCustomers(getCachedCustomers());
                handleOpenCustomerInQuoteBuilder(cust);
              }}
              onOpenQuoteRecordInQuoteBuilder={(cust, quote) => {
                setCrmCustomers(getCachedCustomers());
                handleOpenQuoteRecordInQuoteBuilder(cust, quote);
              }}
              isDark={isDark}
            />
          )}
          {step === 'himobile' && (
            <HiMobileView
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
            />
          )}
          {step === 'insurance' && (
            <InsuranceGuideView
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
            />
          )}
          {step === 'allcare-guide' && (
            <AllCareGuideView
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
            />
          )}
          {!isFriendMode && step === 'marketing-db' && !isOwnerDbUnlocked && !isOwnerMarketingDbUnlocked() && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3">
              <p className="text-sm font-extrabold">개인 보안 코드 인증이 필요합니다.</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStealthPinInput('');
                    setStealthPinError(false);
                    setIsStealthPinOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  보안 코드 입력
                </button>
                <button
                  type="button"
                  onClick={handleNavigateBack}
                  className="px-4 py-2 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 text-[#191F28] dark:text-slate-100 border border-[#E5E8EB] dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  {backButtonLabel}
                </button>
              </div>
            </div>
          )}
          {step === 'care-table' && (
            <CareTableView
              onBackToHome={handleNavigateBack}
              backLabel={backButtonLabel}
            />
          )}
        </Suspense>
      </ScreenErrorBoundary>

      <AppGlobalModals
        activeCrmCustomers={activeCrmCustomers}
        activeCustomer={activeCustomer}
        aiInitialCommand={aiInitialCommand}
        applyRestoredProposalState={applyRestoredProposalState}
        careDataset={careDataset}
        currentState={currentState}
        handleConfirmAllDeliveredFromHome={handleConfirmAllDeliveredFromHome}
        handleConfirmDeliveredFromHome={handleConfirmDeliveredFromHome}
        handleConfirmStealthPin={handleConfirmStealthPin}
        handleEnterMode={handleEnterMode}
        handleOpenCustomerInQuoteBuilder={handleOpenCustomerInQuoteBuilder}
        installmentDataset={installmentDataset}
        isAiCommandModalOpen={isAiCommandModalOpen}
        isAsCenterOpen={isAsCenterOpen}
        isCardIssueOpen={isCardIssueOpen}
        isDark={isDark}
        isFriendMode={isFriendMode}
        canViewSchedule={canViewSchedule}
        isHomePastDeliveryOpen={isHomePastDeliveryOpen}
        isInstallGuideOpen={isInstallGuideOpen}
        isInstallmentModalOpen={isInstallmentModalOpen}
        isOmnibarOpen={isOmnibarOpen}
        isPartnerLinksOpen={isPartnerLinksOpen}
        isSaveToCrmOpen={isSaveToCrmOpen}
        isScheduleModalOpen={canViewSchedule && isScheduleModalOpen}
        isOwnerDbUnlocked={!isFriendMode && isOwnerDbUnlocked}
        isStealthPinOpen={!isFriendMode && isStealthPinOpen}
        isUploadHubOpen={!isFriendMode && isUploadHubOpen}
        navigateToStep={navigateToStep}
        pastDueCustomersHome={pastDueCustomersHome}
        setActiveCustomer={setActiveCustomer}
        setActiveMode={setActiveMode}
        setAiInitialCommand={setAiInitialCommand}
        setCrmCustomers={setCrmCustomers}
        setGeneralState={setGeneralState}
        setHybridState={setHybridState}
        setInitialCrmCustomerId={setInitialCrmCustomerId}
        setInitialCrmFilterTab={setInitialCrmFilterTab}
        setInitialCrmTab={setInitialCrmTab}
        setIsAiCommandModalOpen={setIsAiCommandModalOpen}
        setIsAsCenterOpen={setIsAsCenterOpen}
        setIsCardIssueOpen={setIsCardIssueOpen}
        setIsHomePastDeliveryOpen={setIsHomePastDeliveryOpen}
        setIsInstallGuideOpen={setIsInstallGuideOpen}
        setIsInstallmentModalOpen={setIsInstallmentModalOpen}
        setIsOmnibarOpen={setIsOmnibarOpen}
        setIsPartnerLinksOpen={setIsPartnerLinksOpen}
        setIsSaveToCrmOpen={setIsSaveToCrmOpen}
        setIsScheduleModalOpen={(open: boolean) => {
          if (!canAccessStoreSchedule()) return;
          setIsScheduleModalOpen(open);
        }}
        setIsStealthPinOpen={(open: boolean) => {
          if (isFriendRestrictedMode()) return;
          setIsStealthPinOpen(open);
        }}
        setIsUploadHubOpen={(open: boolean) => {
          if (isFriendRestrictedMode()) return;
          setIsUploadHubOpen(open);
        }}
        setParseError={setParseError}
        setParseGeneralError={setParseGeneralError}
        setStealthPinError={setStealthPinError}
        setStealthPinInput={setStealthPinInput}
        setSubscriptionState={setSubscriptionState}
        stealthPinError={stealthPinError}
        stealthPinInput={stealthPinInput}
        step={step}
        subScanNotice={subScanNotice}
        toggleUiTheme={toggleUiTheme}
        uploadHubFocus={uploadHubFocus}
      />
    </div>
  );
};
