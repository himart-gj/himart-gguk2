import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CreditCard,
  Eye,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Lock,
  Moon,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { FlagshipModalShell } from './ui/FlagshipModalShell';
import {
  CONSULTANT_PROFILE_UPDATED_EVENT,
  DEFAULT_DEDICATED_VIEWER_URL,
  loadConsultantProfile,
  loadCustomViewerBaseUrl,
  normalizeConsultantRoleTitle,
  saveConsultantProfile,
  saveCustomStaffPin,
  saveCustomViewerBaseUrl,
} from '../utils/shareQuoteCodec';
import {
  clearConsultantBusinessCardDataUri,
  CONSULTANT_CARD_UPDATED_EVENT,
  loadConsultantBusinessCardDataUri,
  loadConsultantCardAutoInclude,
  saveConsultantBusinessCardDataUri,
  saveConsultantCardAutoInclude,
} from '../utils/consultantBusinessCard';
import {
  getStoredGeminiApiKey,
  hasSharedFriendGeminiKey,
  setStoredGeminiApiKey,
  SHARED_GEMINI_KEY_UPDATED_EVENT,
} from '../utils/aiImageParser';
import {
  getCrmIncentiveBarHiddenPref,
  getDefaultHidePreedPref,
  getHideIncentiveAmountsPref,
  getHomeBannerExpandedPref,
  setCrmIncentiveBarHiddenPref,
  setDefaultHidePreedPref,
  setHideIncentiveAmountsPref,
  setHomeBannerExpandedPref,
  UI_VISIBILITY_UPDATED_EVENT,
} from '../utils/uiVisibilityPrefs';

export type GlobalSettingsTab = 'profile' | 'ai' | 'display';

export const OPEN_GLOBAL_SETTINGS_MODAL_EVENT =
  'himart_open_global_settings_modal';
export const POP_GEMINI_MODEL_STORAGE_KEY = 'geminiAiModel';

export function openGlobalSettingsModal(
  tab: GlobalSettingsTab = 'profile'
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ tab: GlobalSettingsTab }>(
      OPEN_GLOBAL_SETTINGS_MODAL_EVENT,
      { detail: { tab } }
    )
  );
}

export interface GlobalSettingsModalProps {
  isOpen: boolean;
  initialTab?: GlobalSettingsTab;
  onClose: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isFriendMode?: boolean;
  isOwnerDbUnlocked?: boolean;
  onOpenUploadHub?: () => void;
}

export const GlobalSettingsModal: React.FC<GlobalSettingsModalProps> = ({
  isOpen,
  initialTab = 'profile',
  onClose,
  isDark,
  onToggleTheme,
  isFriendMode = false,
  isOwnerDbUnlocked = false,
  onOpenUploadHub,
}) => {
  const [activeTab, setActiveTab] = useState<GlobalSettingsTab>(initialTab);
  const [toastMsg, setToastMsg] = useState<string>('');
  const cardInputRef = useRef<HTMLInputElement | null>(null);

  // 1) Profile & Business Card state
  const [storeName, setStoreName] = useState('');
  const [consultantName, setConsultantName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [greeting, setGreeting] = useState('');
  const [hideStoreMap, setHideStoreMap] = useState(false);
  const [cardDataUri, setCardDataUri] = useState('');
  const [cardAutoInclude, setCardAutoInclude] = useState(false);

  // 2) AI & Viewer URL state
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [sharedAiActive, setSharedAiActive] = useState(false);
  const [popAiModel, setPopAiModel] = useState('gemini-3.8-flash');
  const [viewerBaseUrl, setViewerBaseUrl] = useState('');

  // 3) Display & Security state
  const [homeBannerExpanded, setHomeBannerExpanded] = useState(true);
  const [hideHomeIncentive, setHideHomeIncentive] = useState(false);
  const [hideCrmIncentiveBar, setHideCrmIncentiveBar] = useState(false);
  const [defaultHideGenPreed, setDefaultHideGenPreed] = useState(false);
  const [defaultHideSubPreed, setDefaultHideSubPreed] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');

  const showSavedToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 2200);
  };

  const syncStateFromStorage = () => {
    const prof = loadConsultantProfile();
    setStoreName(prof.storeName || '');
    setConsultantName(prof.name || '');
    setRoleTitle(normalizeConsultantRoleTitle(prof.roleTitle));
    setPhone(prof.phone || '');
    setGreeting(prof.greeting || '');
    setHideStoreMap(Boolean(prof.hideStoreMap));

    setCardDataUri(loadConsultantBusinessCardDataUri());
    setCardAutoInclude(loadConsultantCardAutoInclude());

    setApiKeyInput(getStoredGeminiApiKey());
    setSharedAiActive(hasSharedFriendGeminiKey());
    try {
      setPopAiModel(
        localStorage.getItem(POP_GEMINI_MODEL_STORAGE_KEY) || 'gemini-3.8-flash'
      );
    } catch {
      setPopAiModel('gemini-3.8-flash');
    }
    setViewerBaseUrl(loadCustomViewerBaseUrl());

    setHomeBannerExpanded(getHomeBannerExpandedPref());
    setHideHomeIncentive(getHideIncentiveAmountsPref());
    setHideCrmIncentiveBar(getCrmIncentiveBarHiddenPref());
    setDefaultHideGenPreed(getDefaultHidePreedPref('general'));
    setDefaultHideSubPreed(getDefaultHidePreedPref('subscription'));
  };

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    syncStateFromStorage();
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onExternalSync = () => syncStateFromStorage();
    window.addEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, onExternalSync);
    window.addEventListener(CONSULTANT_CARD_UPDATED_EVENT, onExternalSync);
    window.addEventListener(SHARED_GEMINI_KEY_UPDATED_EVENT, onExternalSync);
    window.addEventListener(UI_VISIBILITY_UPDATED_EVENT, onExternalSync);
    return () => {
      window.removeEventListener(
        CONSULTANT_PROFILE_UPDATED_EVENT,
        onExternalSync
      );
      window.removeEventListener(CONSULTANT_CARD_UPDATED_EVENT, onExternalSync);
      window.removeEventListener(
        SHARED_GEMINI_KEY_UPDATED_EVENT,
        onExternalSync
      );
      window.removeEventListener(UI_VISIBILITY_UPDATED_EVENT, onExternalSync);
    };
  }, [isOpen]);

  const handleSaveProfile = () => {
    const prev = loadConsultantProfile();
    saveConsultantProfile({
      ...prev,
      storeName: storeName.trim() || prev.storeName,
      name: consultantName.trim() || '전문 상담사',
      roleTitle: normalizeConsultantRoleTitle(roleTitle),
      phone: phone.trim(),
      greeting: greeting.trim(),
      hideStoreMap: isFriendMode ? true : hideStoreMap,
      storeCustomized: true,
    });
    showSavedToast('담당자 프로필 및 명함 설정이 저장되었습니다.');
  };

  const handleUploadCardFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw.startsWith('data:image/')) return;
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 1280;
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            const ratio = Math.min(maxSide / w, maxSide / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx2d = canvas.getContext('2d');
          if (ctx2d) {
            ctx2d.drawImage(img, 0, 0, w, h);
            const compressed = canvas.toDataURL('image/jpeg', 0.86);
            saveConsultantBusinessCardDataUri(compressed);
            setCardDataUri(compressed);
            setCardAutoInclude(true);
            showSavedToast('명함 이미지가 등록되었습니다.');
            return;
          }
        } catch {
          // fallback to raw
        }
        saveConsultantBusinessCardDataUri(raw);
        setCardDataUri(raw);
        setCardAutoInclude(true);
        showSavedToast('명함 이미지가 등록되었습니다.');
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAiAndViewer = () => {
    setStoredGeminiApiKey(apiKeyInput);
    try {
      localStorage.setItem(POP_GEMINI_MODEL_STORAGE_KEY, popAiModel);
      window.dispatchEvent(new CustomEvent(SHARED_GEMINI_KEY_UPDATED_EVENT));
    } catch {
      // ignore
    }
    const normalizedUrl = saveCustomViewerBaseUrl(viewerBaseUrl);
    setViewerBaseUrl(normalizedUrl);
    showSavedToast('AI 인식 키 및 고객 뷰어 연동 설정이 저장되었습니다.');
  };

  const handleSavePin = () => {
    if (newPinInput.trim().length < 4) {
      showSavedToast('보안 코드는 4자리 이상 입력해 주세요.');
      return;
    }
    if (saveCustomStaffPin(newPinInput)) {
      setNewPinInput('');
      showSavedToast('개인 보안 코드가 변경되었습니다.');
    }
  };

  const hasPersonalKey = Boolean(getStoredGeminiApiKey());

  return (
    <FlagshipModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="통합 환경설정"
      subtitle="담당자 프로필 · AI 스캔 키 · 화면 표시 기본값을 한곳에서 관리합니다"
      badge="통합 관리"
      icon={<Settings className="w-4 h-4 text-[#191F28] dark:text-slate-200" />}
      maxWidthClass="max-w-xl"
      bodyClassName="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
      footer={
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#059669] dark:text-emerald-300 truncate">
            {toastMsg ? `✓ ${toastMsg}` : ''}
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              닫기
            </button>
            {activeTab === 'profile' && (
              <button
                type="button"
                onClick={handleSaveProfile}
                className="px-4 py-2 rounded-xl bg-[#191F28] dark:bg-[#60A5FA] hover:opacity-90 text-white dark:text-[#0B1120] text-xs font-extrabold transition cursor-pointer"
              >
                프로필 저장
              </button>
            )}
            {activeTab === 'ai' && (
              <button
                type="button"
                onClick={handleSaveAiAndViewer}
                className="px-4 py-2 rounded-xl bg-[#191F28] dark:bg-[#60A5FA] hover:opacity-90 text-white dark:text-[#0B1120] text-xs font-extrabold transition cursor-pointer"
              >
                AI · 연동 저장
              </button>
            )}
          </div>
        </div>
      }
    >
      {/* 상단 3분할 세그먼트 탭 */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F2F4F6] dark:bg-slate-900 border border-[#E5E8EB] dark:border-slate-800">
        {(
          [
            { id: 'profile', label: '프로필 · 명함', icon: User },
            { id: 'ai', label: 'AI · 뷰어 연동', icon: Sparkles },
            { id: 'display', label: '화면 · 테마', icon: Eye },
          ] as const
        ).map((tab) => {
          const IconComp = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-2 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#1E293B] text-[#191F28] dark:text-white shadow-2xs border border-[#E5E8EB] dark:border-slate-700'
                  : 'text-[#4E5968] dark:text-slate-400 hover:text-[#191F28] dark:hover:text-white'
              }`}
            >
              <IconComp className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 담당자 프로필 & 명함 */}
      {activeTab === 'profile' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                견적서 발신 담당자 기본 정보
              </span>
              <span className="text-[11px] font-semibold text-[#8B95A1] dark:text-slate-400">
                공유 링크 · 문자 발송 시 자동 반영
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-300 mb-1">
                  소속 지점명
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="예: 롯데하이마트 경기광주점"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-bold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-300 mb-1">
                  담당 컨설턴트 성함
                </label>
                <input
                  type="text"
                  value={consultantName}
                  onChange={(e) => setConsultantName(e.target.value)}
                  placeholder="성함 입력"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-bold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-300 mb-1">
                  직함 · 소개 타이틀
                </label>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="고객 맞춤 가전 컨설턴트"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-semibold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-300 mb-1">
                  상담 연락처 (고객 뷰어 통화·문자 연결)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010-0000-0000"
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-mono font-bold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-300 mb-1">
                고객 뷰어 상단 인사말
              </label>
              <input
                type="text"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="고객님 가계에 가장 유리한 플랜을 직접 비교해 보시고 편하게 연락 주세요!"
                className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-medium text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
              />
            </div>

            {!isFriendMode && (
              <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
                <span className="text-xs font-semibold text-[#4E5968] dark:text-slate-300">
                  고객 뷰어 하단 매장 지도 버튼 숨기기
                </span>
                <input
                  type="checkbox"
                  checked={hideStoreMap}
                  onChange={(e) => setHideStoreMap(e.target.checked)}
                  className="w-4 h-4 accent-[#191F28] dark:accent-[#60A5FA] rounded cursor-pointer"
                />
              </label>
            )}
          </div>

          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#4E5968] dark:text-slate-300" />
                <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                  내 명함 이미지 자동 첨부
                </span>
              </div>
              <input
                ref={cardInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadCardFile}
                className="hidden"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cardInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold text-[#191F28] dark:text-slate-100 inline-flex items-center gap-1 cursor-pointer hover:bg-[#F2F4F6]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{cardDataUri ? '명함 변경' : '명함 등록'}</span>
                </button>
                {cardDataUri && (
                  <button
                    type="button"
                    onClick={() => {
                      clearConsultantBusinessCardDataUri();
                      setCardDataUri('');
                      setCardAutoInclude(false);
                      showSavedToast('등록된 명함 이미지가 삭제되었습니다.');
                    }}
                    className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[#4E5968] hover:text-[#E60012] cursor-pointer"
                    title="명함 삭제"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {cardDataUri ? (
              <div className="flex items-center justify-between gap-3 bg-white dark:bg-[#131C2E] p-2.5 rounded-xl border border-[#E5E8EB] dark:border-slate-800">
                <img
                  src={cardDataUri}
                  alt="등록된 담당자 명함"
                  className="w-20 h-12 object-cover rounded-lg border border-[#E5E8EB] dark:border-slate-700 shrink-0"
                />
                <label className="flex items-center justify-between gap-2 flex-1 cursor-pointer">
                  <span className="text-xs font-bold text-[#191F28] dark:text-slate-200 break-keep">
                    문자 · 카톡 발송 시 명함 이미지 기본 동봉
                  </span>
                  <input
                    type="checkbox"
                    checked={cardAutoInclude}
                    onChange={(e) => {
                      saveConsultantCardAutoInclude(e.target.checked);
                      setCardAutoInclude(e.target.checked);
                    }}
                    className="w-4 h-4 accent-[#191F28] dark:accent-[#60A5FA] rounded cursor-pointer shrink-0"
                  />
                </label>
              </div>
            ) : (
              <p className="text-[11.5px] text-[#8B95A1] dark:text-slate-400">
                명함 사진을 한 번 등록해 두면 견적서 발송 화면에서 매번 다시 올릴 필요 없이 자동으로 첨부됩니다.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI 인식 & 고객 뷰어 연동 */}
      {activeTab === 'ai' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                  Gemini AI 통합 API 키
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                  hasPersonalKey || sharedAiActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-white dark:bg-slate-800 text-[#8B95A1] border-[#E5E8EB] dark:border-slate-700'
                }`}
              >
                {hasPersonalKey
                  ? '개인 키 활성'
                  : sharedAiActive
                  ? '공유 AI 활성'
                  : '미설정'}
              </span>
            </div>

            <p className="text-[11.5px] text-[#4E5968] dark:text-slate-300 leading-relaxed break-keep">
              한 번 등록하면 <strong>견적 전산스캔 · AI 비서 · CRM 전표 일괄인식 · 구독 POP 스캔 · 휴무표 인식</strong>에 모두 자동 적용됩니다.
            </p>

            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy... 로 시작하는 Gemini API 키 입력"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-mono font-semibold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
              />
              {apiKeyInput && (
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyInput('');
                    setStoredGeminiApiKey('');
                    showSavedToast('저장된 개인 API 키를 초기화했습니다.');
                  }}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold text-[#4E5968] dark:text-slate-300 cursor-pointer shrink-0"
                >
                  초기화
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-300 mb-1">
                  POP 스캔 기본 AI 모델
                </label>
                <select
                  value={popAiModel}
                  onChange={(e) => setPopAiModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-bold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
                >
                  <option value="gemini-3.8-flash">gemini-3.8-flash (권장)</option>
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                  <option value="gemini-3.6-flash">gemini-3.6-flash</option>
                </select>
              </div>
              <div className="flex items-end">
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold text-[#1B64DA] dark:text-blue-300 text-center hover:bg-[#F2F4F6]"
                >
                  Google AI Studio 키 발급 →
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#4E5968] dark:text-slate-300" />
                <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                  고객 전용 공유 뷰어 주소
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewerBaseUrl(DEFAULT_DEDICATED_VIEWER_URL)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B64DA] dark:text-blue-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>공식 주소 복원</span>
              </button>
            </div>
            <input
              type="url"
              value={viewerBaseUrl}
              onChange={(e) => setViewerBaseUrl(e.target.value)}
              placeholder={DEFAULT_DEDICATED_VIEWER_URL}
              className="w-full px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-mono text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
            />
          </div>

          {!isFriendMode && isOwnerDbUnlocked && onOpenUploadHub && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenUploadHub();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#191F28] dark:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-between cursor-pointer hover:opacity-95"
            >
              <span>매장 자료 통합 업로드 허브 열기 (휴무·수당·조견표·무이자)</span>
              <span>→</span>
            </button>
          )}
        </div>
      )}

      {/* TAB 3: 화면 표시 기본값 & 테마 */}
      {activeTab === 'display' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                화면 컬러 테마
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-xs font-extrabold text-[#191F28] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isDark ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-amber-300" />
                    <span>다크 모드 사용 중 (전환)</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#4E5968]" />
                    <span>라이트 모드 사용 중 (전환)</span>
                  </>
                )}
              </button>
            </div>

            <div className="divide-y divide-[#E5E8EB] dark:divide-slate-800 pt-1">
              {[
                {
                  label: '홈 상단 오늘의 근무 · 브리핑 배너 기본 펼침',
                  desc: '해제 시 홈 화면 진입 때 한 줄 요약 형태로 간결하게 표시합니다',
                  checked: homeBannerExpanded,
                  onChange: (next: boolean) => {
                    setHomeBannerExpandedPref(next);
                    setHomeBannerExpanded(next);
                  },
                },
                {
                  label: '홈 화면 예상 수당 금액 숨김 (프라이버시 보호)',
                  desc: '매장 상담 중 고객에게 수당 금액이 보이지 않도록 마스킹합니다',
                  checked: hideHomeIncentive,
                  onChange: (next: boolean) => {
                    setHideIncentiveAmountsPref(next);
                    setHideHomeIncentive(next);
                  },
                },
                {
                  label: 'CRM 고객관리 상단 수당 요약바 기본 숨김',
                  desc: '고객관리 화면 상단의 정산·수당 집계 영역을 접어둡니다',
                  checked: hideCrmIncentiveBar,
                  onChange: (next: boolean) => {
                    setCrmIncentiveBarHiddenPref(next);
                    setHideCrmIncentiveBar(next);
                  },
                },
                {
                  label: '일반구매 견적 설계 시 하이프리드 기본 숨김',
                  desc: '새 일반 견적을 열 때 하이프리드 섹션을 기본적으로 제외합니다',
                  checked: defaultHideGenPreed,
                  onChange: (next: boolean) => {
                    setDefaultHidePreedPref('general', next);
                    setDefaultHideGenPreed(next);
                  },
                },
                {
                  label: '구독구매 견적 설계 시 Hi구독플러스 기본 숨김',
                  desc: '새 구독 견적을 열 때 Hi구독플러스 섹션을 기본적으로 제외합니다',
                  checked: defaultHideSubPreed,
                  onChange: (next: boolean) => {
                    setDefaultHidePreedPref('subscription', next);
                    setDefaultHideSubPreed(next);
                  },
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#191F28] dark:text-slate-100 break-keep">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#8B95A1] dark:text-slate-400 mt-0.5 break-keep">
                      {item.desc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => {
                      item.onChange(e.target.checked);
                      showSavedToast('화면 표시 설정이 즉시 반영되었습니다.');
                    }}
                    className="w-4 h-4 accent-[#191F28] dark:accent-[#60A5FA] rounded cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          {!isFriendMode && isOwnerDbUnlocked && (
            <div className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 sm:p-4 space-y-2.5">
              <div className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#4E5968] dark:text-slate-300" />
                <span className="text-xs font-extrabold text-[#191F28] dark:text-white">
                  개인 보안 PIN 변경 (4자리 이상)
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="새 보안 코드 입력"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-[#131C2E] text-base sm:text-xs font-mono font-bold text-[#191F28] dark:text-white focus:outline-none focus:border-[#1B64DA]"
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  className="px-3.5 py-2 rounded-xl bg-[#191F28] dark:bg-slate-800 text-white text-xs font-extrabold cursor-pointer shrink-0"
                >
                  변경 저장
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </FlagshipModalShell>
  );
};
