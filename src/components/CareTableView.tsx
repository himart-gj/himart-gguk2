import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CloudUpload,
  Copy,
  Download,
  FileSpreadsheet,
  Folder,
  FolderOpen,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ADMIN_MODE_CHANGED_EVENT,
  ADMIN_PIN_CODE,
  CARE_FOLDERS,
  CARE_TABLE_UPDATED_EVENT,
  CareFolderKey,
  CareTableDataset,
  CareTableItem,
  fetchRemoteCareDataset,
  formatPriceDisplay,
  GitHubSyncConfig,
  isAdminDevice,
  loadGitHubSyncConfig,
  loadLocalCareDataset,
  parseCareExcelBuffer,
  publishCareDatasetToGitHub,
  saveGitHubSyncConfig,
  saveLocalCareDataset,
  setAdminDeviceUnlocked,
} from '../utils/careTableParser';
import {
  AiCareSearchInsight,
  CARE_AI_SEARCH_EXAMPLES,
  mergeLocalAndAiCareResults,
  runGeminiCareSemanticSearch,
  ScoredCareSearchItem,
  smartSearchCareItems,
} from '../utils/careTableAiSearch';
import { isFriendRestrictedMode } from '../utils/friendAccessGuard';
import {
  getCurrentYearMonth,
  parseModelIncentiveExcelWithMeta,
  upsertMonthlyIncentiveSheet,
} from '../crm/utils/settlementEngine';
import { AppSubViewHeader } from './ui/AppSubViewHeader';
import { FlagshipModalShell } from './ui/FlagshipModalShell';
import { SurfaceCard } from './ui/SurfaceCard';

interface CareTableViewProps {
  onBackToHome: () => void;
  backLabel?: string;
}

export const CareTableView: React.FC<CareTableViewProps> = ({ onBackToHome, backLabel }) => {
  const [dataset, setDataset] = useState<CareTableDataset | null>(() => loadLocalCareDataset());
  const [isAdmin, setIsAdmin] = useState<boolean>(() => isAdminDevice());
  const [isAdminPinOpen, setIsAdminPinOpen] = useState<boolean>(false);
  const [adminPinInput, setAdminPinInput] = useState<string>('');
  const adminTapCountRef = useRef<number>(0);
  const adminTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const syncAdmin = () => setIsAdmin(isAdminDevice());
    const syncCare = () => {
      const fresh = loadLocalCareDataset();
      if (fresh) setDataset(fresh);
    };
    window.addEventListener(ADMIN_MODE_CHANGED_EVENT, syncAdmin);
    window.addEventListener(CARE_TABLE_UPDATED_EVENT, syncCare);
    window.addEventListener('storage', syncAdmin);
    return () => {
      window.removeEventListener(ADMIN_MODE_CHANGED_EVENT, syncAdmin);
      window.removeEventListener(CARE_TABLE_UPDATED_EVENT, syncCare);
      window.removeEventListener('storage', syncAdmin);
    };
  }, []);

  // 3단계 폴더 탐색 상태:
  // 1단계: selectedFolder === null (6대 상위 폴더 화면)
  // 2단계: selectedFolder !== null && selectedSection === null (하위 중분류 폴더 선택 화면)
  // 3단계: selectedSection !== null (세부 품목 필터 + 모델코드·금액 표 화면)
  const [selectedFolder, setSelectedFolder] = useState<CareFolderKey | null>(null);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchScopeAllFolders, setSearchScopeAllFolders] = useState<boolean>(true);
  const [searchSectionFilter, setSearchSectionFilter] = useState<string>('ALL');
  const [visibleLimit, setVisibleLimit] = useState<number>(80);

  // AI 의미(Semantic) 검색 상태
  const [aiInsight, setAiInsight] = useState<AiCareSearchInsight | null>(null);
  const [isAiSearching, setIsAiSearching] = useState<boolean>(false);
  const aiReqSeqRef = useRef<number>(0);

  useEffect(() => {
    setVisibleLimit(80);
  }, [selectedFolder, selectedSection, selectedCategory, searchQuery, searchSectionFilter, searchScopeAllFolders]);

  useEffect(() => {
    setSearchSectionFilter('ALL');
    if (!searchQuery.trim()) {
      aiReqSeqRef.current += 1;
      setAiInsight(null);
      setIsAiSearching(false);
    }
  }, [searchQuery]);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [isSyncModalOpen, setIsSyncModalOpen] = useState<boolean>(false);
  const [ghConfig, setGhConfig] = useState<GitHubSyncConfig>(() => loadGitHubSyncConfig());
  const [isPublishingGh, setIsPublishingGh] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 폴더 단계 이동 헬퍼 (하위 폴더로 들어갈 때 히스토리 가드 추가)
  const navigateCareFolder = (
    nextFolder: CareFolderKey | null,
    nextSection: string | null,
    nextCategory = 'ALL'
  ) => {
    setSelectedFolder(nextFolder);
    setSelectedSection(nextSection);
    setSelectedCategory(nextCategory);
    setSearchQuery('');
    setSearchSectionFilter('ALL');
    window.history.pushState({ appGuard: true }, '');
  };

  // 조견표 내부에서 한 단계씩 뒤로 가는 공통 함수 (화면 버튼 & 휴대폰 뒤로가기 버튼 공용)
  const careStateRef = useRef({
    isAdminPinOpen,
    isSyncModalOpen,
    searchQuery,
    selectedCategory,
    selectedSection,
    selectedFolder,
  });

  useEffect(() => {
    careStateRef.current = {
      isAdminPinOpen,
      isSyncModalOpen,
      searchQuery,
      selectedCategory,
      selectedSection,
      selectedFolder,
    };
  }, [isAdminPinOpen, isSyncModalOpen, searchQuery, selectedCategory, selectedSection, selectedFolder]);

  const stepBackInsideCareTable = (): boolean => {
    const cur = careStateRef.current;
    if (cur.isAdminPinOpen) {
      setIsAdminPinOpen(false);
      setAdminPinInput('');
      return true;
    }
    if (cur.isSyncModalOpen) {
      setIsSyncModalOpen(false);
      return true;
    }
    if (cur.searchQuery.trim() !== '') {
      setSearchQuery('');
      return true;
    }
    if (cur.selectedCategory !== 'ALL') {
      setSelectedCategory('ALL');
      return true;
    }
    if (cur.selectedSection !== null) {
      // 3단계(코드·금액 표) ➔ 2단계(하위 폴더 목록)로 이동
      setSelectedSection(null);
      setSelectedCategory('ALL');
      return true;
    }
    if (cur.selectedFolder !== null) {
      // 2단계(하위 폴더 목록) ➔ 1단계(6대 상위 폴더 목록)로 이동
      setSelectedFolder(null);
      setSelectedSection(null);
      setSelectedCategory('ALL');
      return true;
    }
    // 이미 1단계(6대 상위 폴더 목록)이면 false를 반환하여 App.tsx가 메인 홈으로 이동하게 함
    return false;
  };

  useEffect(() => {
    (window as any).__subViewBackHandler = stepBackInsideCareTable;
    return () => {
      (window as any).__subViewBackHandler = undefined;
    };
  }, []);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 5000);
  };

  // 앱 실행 시 깃허브 배포 서버(./care-table-data.json 또는 클라우드 시트)에서 자동 동기화
  const syncFromRemote = async (silent = false) => {
    setIsSyncing(true);
    try {
      const remote = await fetchRemoteCareDataset();
      if (remote && remote.items.length > 0) {
        setDataset(remote);
        if (!silent) {
          showToast(`✅ 서버에서 최신 조견표(${remote.versionTitle}, ${remote.items.length}개 코드)를 불러왔습니다!`);
        }
      } else if (!silent) {
        showToast('현재 기기에 저장된 조견표가 최신 상태입니다.');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    syncFromRemote(true);
  }, []);

  // 월간 엑셀 파일 업로드 처리
  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buf = await file.arrayBuffer();
      const parsed = parseCareExcelBuffer(buf, file.name);
      if (!parsed.items.length) {
        try {
          const incMeta = await parseModelIncentiveExcelWithMeta(file);
          if (incMeta.rules.length > 0) {
            const targetYm = incMeta.detectedYearMonth || getCurrentYearMonth();
            const savedSheet = upsertMonthlyIncentiveSheet(targetYm, incMeta.rules, file.name, incMeta.rules.length >= 200);
            showToast(
              `✅ [${targetYm} 모델 수당 단가표] 자동 인식 완료! 총 ${savedSheet.rules.length}개 모델이 [통합 고객관리 > 모델수당]에 반영되었습니다.`
            );
            return;
          }
        } catch {
          // Not a model incentive sheet either
        }
        showToast('⚠️ 엑셀에서 모델코드와 금액을 찾지 못했습니다. 안심케어 조견표 파일인지 확인해 주세요.');
        return;
      }

      saveLocalCareDataset(parsed);
      setDataset(parsed);
      setSelectedFolder(null);
      setSelectedSection(null);
      setSelectedCategory('ALL');

      // 깃허브 토큰이 등록되어 있으면 자동으로 전 직원 동기화까지 실행
      const savedGh = loadGitHubSyncConfig();
      if (savedGh.repo && savedGh.token) {
        setIsPublishingGh(true);
        const ghRes = await publishCareDatasetToGitHub(parsed, savedGh);
        setIsPublishingGh(false);
        showToast(
          ghRes.ok
            ? `🎉 [${parsed.versionTitle}] ${parsed.items.length}개 코드 저장 + 전 직원 깃허브 자동 업데이트 완료!`
            : `✅ 내 기기에 ${parsed.items.length}개 코드 저장 완료 (${ghRes.message})`
        );
      } else {
        showToast(`✅ [${parsed.versionTitle}] 총 ${parsed.items.length}개 코드가 저장되었습니다! (앱을 껐다 켜도 계속 유지됩니다)`);
      }
    } catch (err: any) {
      showToast(`⚠️ 파일 처리 오류: ${err?.message || '엑셀 파일을 확인해 주세요.'}`);
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleDownloadDeployJson = () => {
    if (!dataset) return;
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'care-table-data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('📥 care-table-data.json 파일이 다운로드되었습니다. 깃허브 public 폴더에 넣으면 전 직원에게 반영됩니다.');
  };

  const handlePublishToGitHub = async () => {
    if (!dataset) return;
    saveGitHubSyncConfig(ghConfig);
    setIsPublishingGh(true);
    const res = await publishCareDatasetToGitHub(dataset, ghConfig);
    setIsPublishingGh(false);
    showToast(res.message);
    if (res.ok) setIsSyncModalOpen(false);
  };

  // 상위 폴더별 하위 폴더수 & 코드수 집계
  const folderStats = useMemo(() => {
    const map: Record<string, { itemCount: number; sections: Map<string, number> }> = {};
    CARE_FOLDERS.forEach((f) => {
      map[f.key] = { itemCount: 0, sections: new Map() };
    });
    if (!dataset) return map;
    for (const item of dataset.items) {
      const entry = map[item.folderKey];
      if (entry) {
        entry.itemCount += 1;
        entry.sections.set(item.section, (entry.sections.get(item.section) || 0) + 1);
      }
    }
    return map;
  }, [dataset]);

  // 선택한 상위 폴더 안의 중분류(하위 폴더) 목록
  const currentSections = useMemo(() => {
    if (!dataset || !selectedFolder) return [];
    const secMap = new Map<string, { count: number; sampleCategories: Set<string> }>();
    for (const item of dataset.items) {
      if (item.folderKey !== selectedFolder) continue;
      if (!secMap.has(item.section)) {
        secMap.set(item.section, { count: 0, sampleCategories: new Set() });
      }
      const entry = secMap.get(item.section)!;
      entry.count += 1;
      if (entry.sampleCategories.size < 6) {
        entry.sampleCategories.add(item.category);
      }
    }
    return Array.from(secMap.entries()).map(([section, info]) => ({
      section,
      count: info.count,
      previewText: Array.from(info.sampleCategories).join(', '),
    }));
  }, [dataset, selectedFolder]);

  // 선택한 하위 폴더(selectedSection) 안의 세부 품목(category) 목록
  const currentCategories = useMemo(() => {
    if (!dataset || !selectedFolder || !selectedSection) return [];
    const catMap = new Map<string, number>();
    for (const item of dataset.items) {
      if (item.folderKey === selectedFolder && item.section === selectedSection) {
        catMap.set(item.category, (catMap.get(item.category) || 0) + 1);
      }
    }
    return Array.from(catMap.entries()).map(([cat, count]) => ({ cat, count }));
  }, [dataset, selectedFolder, selectedSection]);

  // 1단계(0ms 즉시): 로컬 시맨틱 · 별칭 · 초성 · 숫자구간 검색
  const activeRestrictFolder = searchScopeAllFolders ? null : selectedFolder;

  const localSearchSummary = useMemo(() => {
    if (!dataset || !searchQuery.trim()) {
      return {
        results: [] as ScoredCareSearchItem[],
        detectedConcepts: [] as string[],
        numericBadges: [] as string[],
        shouldAutoInvokeAi: false,
      };
    }
    return smartSearchCareItems(dataset.items, searchQuery, {
      restrictFolder: activeRestrictFolder,
      maxResults: 300,
    });
  }, [dataset, searchQuery, activeRestrictFolder]);

  // 2단계(Gemini AI): 서술형·모호한 검색어 입력 시 자동 디바운스 호출 + [AI 찾기] 수동 즉시 호출
  const invokeAiSemanticSearch = async (manual = false) => {
    const q = searchQuery.trim();
    if (!q || !dataset || dataset.items.length === 0) return;

    const seq = ++aiReqSeqRef.current;
    setIsAiSearching(true);
    try {
      const insight = await runGeminiCareSemanticSearch(
        q,
        dataset,
        localSearchSummary.results
      );
      if (aiReqSeqRef.current !== seq) return;
      if (insight) {
        setAiInsight(insight);
      } else if (manual) {
        showToast(
          '💡 내장 AI 연관어·금액구간 엔진으로 검색 중입니다. (상단 AI 설정에 Gemini API 키를 등록하면 심층 문맥 분석까지 작동합니다)'
        );
      }
    } catch {
      if (aiReqSeqRef.current === seq && manual) {
        showToast('💡 일시적인 네트워크 지연으로 내장 스마트 연관 검색 결과를 우선 표시합니다.');
      }
    } finally {
      if (aiReqSeqRef.current === seq) {
        setIsAiSearching(false);
      }
    }
  };

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || !dataset || dataset.items.length === 0 || !localSearchSummary.shouldAutoInvokeAi) {
      return;
    }
    const timer = window.setTimeout(() => {
      invokeAiSemanticSearch(false);
    }, 520);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, dataset, localSearchSummary.shouldAutoInvokeAi]);

  // 로컬 시맨틱 결과 + Gemini AI 재랭킹 통합
  const mergedSearchScored = useMemo(() => {
    if (!dataset || !searchQuery.trim()) return [] as ScoredCareSearchItem[];
    return mergeLocalAndAiCareResults(
      dataset.items,
      localSearchSummary.results,
      aiInsight,
      searchQuery,
      activeRestrictFolder
    );
  }, [dataset, searchQuery, localSearchSummary.results, aiInsight, activeRestrictFolder]);

  // 검색 결과 내 연관 중분류(section) 빠른 필터 탭
  const searchMatchedSections = useMemo(() => {
    if (!searchQuery.trim() || mergedSearchScored.length === 0) return [];
    const counts = new Map<string, number>();
    for (const entry of mergedSearchScored) {
      counts.set(entry.item.section, (counts.get(entry.item.section) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([sec, count]) => ({ sec, count }))
      .slice(0, 8);
  }, [searchQuery, mergedSearchScored]);

  // 표시할 최종 코드 리스트 (검색 중이면 AI+시맨틱 랭킹 결과, 아니면 선택된 하위 폴더 안의 항목)
  const displayedEntries = useMemo((): ScoredCareSearchItem[] => {
    if (!dataset) return [];
    if (searchQuery.trim()) {
      if (searchSectionFilter === 'ALL') return mergedSearchScored;
      return mergedSearchScored.filter((e) => e.item.section === searchSectionFilter);
    }
    if (!selectedFolder || !selectedSection) return [];
    return dataset.items
      .filter(
        (item) =>
          item.folderKey === selectedFolder &&
          item.section === selectedSection &&
          (selectedCategory === 'ALL' || item.category === selectedCategory)
      )
      .map((item) => ({ item, score: 100 }));
  }, [
    dataset,
    selectedFolder,
    selectedSection,
    selectedCategory,
    searchQuery,
    mergedSearchScored,
    searchSectionFilter,
  ]);

  const handleCopyCode = async (item: CareTableItem) => {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopiedId(`code-${item.id}`);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleCopyGuide = async (item: CareTableItem) => {
    const text = [
      `[롯데하이마트 안심케어/가전이사 안내]`,
      `• 분류: ${item.section} (${item.category})`,
      `• 상품명: ${item.name}`,
      `• 모델코드: ${item.code}`,
      `• 판매가: ${formatPriceDisplay(item.price)}`,
      ...(item.note ? [`• 비고: ${item.note}`] : []),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(`guide-${item.id}`);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const activeFolderObj = CARE_FOLDERS.find((f) => f.key === selectedFolder) || null;

  const handleSecretAdminTap = () => {
    if (isAdmin || isFriendRestrictedMode()) return;
    adminTapCountRef.current += 1;
    if (adminTapTimerRef.current) {
      window.clearTimeout(adminTapTimerRef.current);
    }
    if (adminTapCountRef.current >= 5) {
      adminTapCountRef.current = 0;
      setAdminPinInput('');
      setIsAdminPinOpen(true);
      return;
    }
    adminTapTimerRef.current = window.setTimeout(() => {
      adminTapCountRef.current = 0;
    }, 1800);
  };

  const handleConfirmAdminPin = () => {
    if (adminPinInput.trim() === ADMIN_PIN_CODE) {
      setAdminDeviceUnlocked(true);
      setIsAdminPinOpen(false);
      setAdminPinInput('');
      showToast('🔓 관리자 모드가 활성화되었습니다. (업로드 및 전 직원 동기화 버튼 표시)');
    } else {
      showToast('⚠️ 관리자 비밀번호가 일치하지 않습니다.');
    }
  };

  return (
    <div className="flex-1 w-full min-h-[calc(100dvh-54px)] bg-[#F2F4F6] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100 pb-14 transition-colors">
      {/* 숨김 파일 입력 & 관리자 시크릿 언락 유지 */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleExcelUpload}
        className="hidden"
      />

      {/* 상단 고정 헤더 (순수 안심케어·가전이사 조견표 조회 화면) */}
      <div onClick={handleSecretAdminTap}>
        <AppSubViewHeader
          title={dataset ? dataset.versionTitle : '8. 안심케어 · 가전이사 조견표'}
          badge={
            dataset
              ? `총 ${dataset.items.length.toLocaleString()}개 코드`
              : '안심케어 · 가전이사'
          }
          subtitle={
            dataset
              ? `적용 파일: ${dataset.fileName}`
              : '6대 상위 폴더 ▸ 중분류 ▸ 세부 품목별 모델코드 및 판매가 조회'
          }
          icon={<FileSpreadsheet className="w-4 h-4 text-[#E60012] dark:text-[#FF3B47]" />}
          onBack={onBackToHome}
          backLabel={backLabel || '홈으로'}
          maxWidthClass="max-w-5xl"
          className="top-[54px] select-none"
          rightSlot={
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                syncFromRemote(false);
              }}
              disabled={isSyncing}
              title="비공개 구글 시트에서 최신 조견표 다시 불러오기"
              className="w-9 h-9 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 border border-[#E5E8EB] dark:border-slate-700 text-[#191F28] dark:text-slate-100 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  isSyncing ? 'animate-spin text-[#1B64DA] dark:text-blue-400' : ''
                }`}
              />
            </button>
          }
        />
      </div>

      <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {notice && (
          <div className="p-3 rounded-2xl bg-[#191F28] dark:bg-[#131C2E] border border-slate-700 text-white text-xs sm:text-sm font-black flex items-center justify-between gap-2 shadow-md">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 아직 조견표가 로드되지 않은 초기 화면 */}
        {!dataset || dataset.items.length === 0 ? (
          <SurfaceCard className="border-2 border-dashed border-[#D1D6DB] dark:border-slate-700 p-8 sm:p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-400 flex items-center justify-center mx-auto">
              <FileSpreadsheet className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-black text-[#191F28] dark:text-slate-50">
                등록된 안심케어 조견표를 불러오고 있습니다
              </h2>
              <p className="text-xs sm:text-sm text-[#4E5968] dark:text-slate-300 font-medium max-w-lg mx-auto leading-relaxed">
                최신 안심케어 · 가전이사 조견표 데이터를 불러오려면 아래 새로고침 버튼을 눌러주세요.
              </p>
            </div>
            <button
              type="button"
              onClick={() => syncFromRemote(false)}
              className="px-6 py-3.5 rounded-2xl bg-[#191F28] hover:bg-slate-800 dark:bg-[#60A5FA] dark:text-[#0B1120] text-white text-sm font-black inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  isSyncing ? 'animate-spin text-blue-300 dark:text-[#0B1120]' : ''
                }`}
              />
              <span>🔄 최신 조견표 불러오기</span>
            </button>
          </SurfaceCard>
        ) : (
          <>
            {/* 상단 현재 폴더 위치 경로(Breadcrumb) + AI 스마트 연관 검색창 */}
            <SurfaceCard padded={false} className="p-3.5 space-y-3">
              {/* 폴더 경로 표시줄 */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black flex-wrap">
                  <button
                    type="button"
                    onClick={() => navigateCareFolder(null, null, 'ALL')}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1 border transition cursor-pointer ${
                      !selectedFolder
                        ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] dark:border-[#60A5FA]'
                        : 'bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
                    }`}
                  >
                    <Folder className="w-3.5 h-3.5 text-[#1B64DA] dark:text-current" />
                    <span>전체 상위폴더 (6개)</span>
                  </button>

                  {activeFolderObj && (
                    <>
                      <ChevronRight className="w-4 h-4 text-[#8B95A1] dark:text-slate-500" />
                      <button
                        type="button"
                        onClick={() => navigateCareFolder(selectedFolder, null, 'ALL')}
                        className={`px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                          selectedFolder && !selectedSection
                            ? 'bg-[#1B64DA] text-white border-[#1B64DA]'
                            : 'bg-[#EFF6FF] dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[#1B64DA] dark:text-blue-300 border-[#BFDBFE] dark:border-blue-500/30'
                        }`}
                      >
                        {activeFolderObj.iconEmoji} {activeFolderObj.title}
                      </button>
                    </>
                  )}

                  {selectedSection && (
                    <>
                      <ChevronRight className="w-4 h-4 text-[#8B95A1] dark:text-slate-500" />
                      <span className="px-2.5 py-1 rounded-lg bg-[#191F28] text-white dark:bg-[#60A5FA] dark:text-[#0B1120]">
                        📂 {selectedSection}
                      </span>
                    </>
                  )}
                </div>

                {(selectedFolder || selectedSection || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => stepBackInsideCareTable()}
                    className="px-3 py-1 rounded-lg bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 border border-[#E5E8EB] dark:border-slate-700 text-[#191F28] dark:text-slate-200 text-xs font-black flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{searchQuery ? '검색 닫기' : '이전 폴더로'}</span>
                  </button>
                )}
              </div>

              {/* AI 의미·연관어 통합 검색창 */}
              <div className="space-y-2">
                <div className="relative flex items-center">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    {isAiSearching ? (
                      <Loader2 className="w-4 h-4 text-[#1B64DA] dark:text-blue-400 animate-spin" />
                    ) : searchQuery.trim() ? (
                      <Sparkles className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                    ) : (
                      <Search className="w-4 h-4 text-[#8B95A1] dark:text-slate-400" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim()) {
                        e.preventDefault();
                        invokeAiSemanticSearch(true);
                      }
                    }}
                    placeholder="정확한 명칭이 기억 안 나도 편하게 입력 (예: 벽 안뚫고 티비, 250만원 냉장고 보증, 김냉 청소, 아이폰 파손...)"
                    className="w-full pl-10 pr-36 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900/70 border border-[#D1D6DB] dark:border-slate-700 focus:border-[#1B64DA] focus:bg-white dark:focus:bg-[#131C2E] text-base sm:text-sm font-bold text-[#191F28] dark:text-slate-100 outline-none transition-colors"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-2 py-1 rounded-lg bg-[#E5E8EB] hover:bg-[#D1D6DB] dark:bg-slate-700 dark:hover:bg-slate-600 text-[#191F28] dark:text-slate-200 text-xs font-black cursor-pointer transition-colors"
                      >
                        지우기
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!searchQuery.trim() || isAiSearching}
                      onClick={() => invokeAiSemanticSearch(true)}
                      title="정확한 상품명이 기억나지 않을 때 AI가 의미와 조건을 해석해 연관 코드를 찾아줍니다"
                      className="px-2.5 py-1 rounded-lg bg-[#1B64DA] hover:bg-[#1554B8] disabled:bg-[#E5E8EB] dark:disabled:bg-slate-800 text-white disabled:text-[#8B95A1] dark:disabled:text-slate-500 text-xs font-black inline-flex items-center gap-1 cursor-pointer disabled:cursor-default transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isAiSearching ? 'AI 분석중' : 'AI 찾기'}</span>
                    </button>
                  </div>
                </div>

                {/* 검색 전: 자연어·별칭 빠른 예시 칩 (1단계 또는 2단계 폴더 화면에서 노출) */}
                {!searchQuery.trim() && !selectedSection && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[11.5px] font-black text-[#1B64DA] dark:text-blue-400 inline-flex items-center gap-1 mr-0.5">
                      <Sparkles className="w-3 h-3" />
                      <span>AI 연관검색 예시:</span>
                    </span>
                    {CARE_AI_SEARCH_EXAMPLES.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => setSearchQuery(ex)}
                        className="px-2.5 py-1 rounded-lg bg-[#F2F4F6] hover:bg-[#EFF6FF] dark:bg-slate-800/80 dark:hover:bg-blue-500/20 border border-[#E5E8EB] hover:border-[#BFDBFE] dark:border-slate-700 dark:hover:border-blue-500/40 text-[11.5px] font-bold text-[#4E5968] hover:text-[#1B64DA] dark:text-slate-300 dark:hover:text-blue-300 transition cursor-pointer"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                )}

                {/* 검색 중: AI 의미 해석 배너 + 감지된 별칭/금액구간 배지 + 폴더 범위 스위치 */}
                {searchQuery.trim() !== '' && (
                  <div className="rounded-xl bg-[#EFF6FF]/80 dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-500/30 p-2.5 space-y-2">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="space-y-1 min-w-0 flex-1">
                        {aiInsight?.intentSummary ? (
                          <div className="text-xs sm:text-[13px] font-black text-[#191F28] dark:text-slate-100 flex items-start gap-1.5 leading-snug">
                            <Sparkles className="w-3.5 h-3.5 text-[#1B64DA] dark:text-blue-400 shrink-0 mt-0.5" />
                            <span>{aiInsight.intentSummary}</span>
                          </div>
                        ) : isAiSearching ? (
                          <div className="text-xs font-bold text-[#1B64DA] dark:text-blue-300 flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>AI가 조견표 전체에서 연관 품목·금액구간·가입조건을 분석 중입니다...</span>
                          </div>
                        ) : (
                          <div className="text-xs font-bold text-[#1B64DA] dark:text-blue-300 flex items-center gap-1.5 flex-wrap">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              스마트 연관 검색 적용 중 (줄임말·초성·금액/인치 구간 자동 매칭) — 더 깊은 문맥 해석은 우측 <b>[AI 찾기]</b>를 누르세요
                            </span>
                          </div>
                        )}

                        {aiInsight?.cautionTip && (
                          <div className="text-[11.5px] font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/30 px-2.5 py-1 rounded-lg">
                            ⚠️ 상담 체크: {aiInsight.cautionTip}
                          </div>
                        )}
                      </div>

                      {/* 하위 폴더 진입 상태에서 검색 시 전체 폴더 / 현재 폴더 전환 버튼 */}
                      {selectedFolder && (
                        <button
                          type="button"
                          onClick={() => setSearchScopeAllFolders((prev) => !prev)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-black border shrink-0 cursor-pointer transition ${
                            searchScopeAllFolders
                              ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-blue-500 dark:text-slate-950 dark:border-blue-400'
                              : 'bg-white dark:bg-slate-800 text-[#1B64DA] dark:text-blue-300 border-[#BFDBFE] dark:border-slate-700'
                          }`}
                        >
                          {searchScopeAllFolders
                            ? '🌐 전체 6대 폴더 통합검색 중'
                            : `📂 현재 폴더(${activeFolderObj?.iconEmoji || ''})만 검색 중`}
                        </button>
                      )}
                    </div>

                    {/* 인식된 연관 개념 · 숫자 구간 · AI 추천 연관 키워드 칩 */}
                    {(localSearchSummary.numericBadges.length > 0 ||
                      localSearchSummary.detectedConcepts.length > 0 ||
                      (aiInsight?.relatedKeywords && aiInsight.relatedKeywords.length > 0)) && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {localSearchSummary.numericBadges.map((nb) => (
                          <span
                            key={nb}
                            className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-black"
                          >
                            🎯 {nb}
                          </span>
                        ))}
                        {localSearchSummary.detectedConcepts.map((concept) => (
                          <span
                            key={concept}
                            className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300 text-[11px] font-black"
                          >
                            연관 인식: {concept}
                          </span>
                        ))}
                        {(aiInsight?.relatedKeywords || [])
                          .filter((kw) => kw.toLowerCase() !== searchQuery.trim().toLowerCase())
                          .map((kw) => (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => setSearchQuery(kw)}
                              className="px-2 py-0.5 rounded-md bg-[#1B64DA]/10 hover:bg-[#1B64DA]/20 dark:bg-blue-400/15 dark:hover:bg-blue-400/25 text-[#1B64DA] dark:text-blue-200 text-[11px] font-extrabold cursor-pointer transition"
                            >
                              🔍 #{kw}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </SurfaceCard>

            {/* ==================== [1단계 화면] 6대 상위 폴더 선택 그리드 ==================== */}
            {!searchQuery.trim() && !selectedFolder && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CARE_FOLDERS.map((folder) => {
                  const stat = folderStats[folder.key];
                  const subFolderCount = stat ? stat.sections.size : 0;
                  const codeCount = stat ? stat.itemCount : 0;

                  return (
                    <button
                      key={folder.key}
                      type="button"
                      onClick={() => navigateCareFolder(folder.key, null, 'ALL')}
                      className="p-5 rounded-2xl bg-white dark:bg-[#131C2E] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-800 hover:border-[#1B64DA] dark:hover:border-blue-400 shadow-2xs hover:shadow-sm transition-all text-left flex items-start justify-between gap-3 group cursor-pointer"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 group-hover:bg-[#EFF6FF] dark:group-hover:bg-blue-500/20 group-hover:border-[#BFDBFE] text-2xl flex items-center justify-center shrink-0 transition">
                          {folder.iconEmoji}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base sm:text-lg font-black text-[#191F28] dark:text-slate-50 group-hover:text-[#1B64DA] dark:group-hover:text-blue-400 transition">
                              {folder.title}
                            </h3>
                          </div>
                          <p className="text-xs text-[#4E5968] dark:text-slate-400 font-medium leading-relaxed">
                            {folder.subtitle}
                          </p>
                          <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-[#F2F4F6] dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 text-[11.5px] font-black font-mono tabular-nums">
                              하위 폴더 {subFolderCount}개
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300 text-[11.5px] font-black font-mono tabular-nums">
                              총 {codeCount.toLocaleString()}개 코드
                            </span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[#8B95A1] dark:text-slate-500 group-hover:text-[#1B64DA] dark:group-hover:text-blue-400 shrink-0 mt-1" />
                    </button>
                  );
                })}
              </div>
            )}

            {/* ==================== [2단계 화면] 선택한 상위 폴더 안의 하위(중분류) 폴더 목록 ==================== */}
            {!searchQuery.trim() && selectedFolder && !selectedSection && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm sm:text-base font-black text-[#191F28] dark:text-slate-50 flex items-center gap-1.5">
                    <FolderOpen className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />
                    <span>{activeFolderObj?.title} ▸ 하위 폴더를 선택해 주세요</span>
                  </h2>
                  <span className="text-xs font-bold font-mono tabular-nums text-[#4E5968] dark:text-slate-400">
                    총 {currentSections.length}개 하위 폴더
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {currentSections.map((secInfo) => (
                    <button
                      key={secInfo.section}
                      type="button"
                      onClick={() => navigateCareFolder(selectedFolder, secInfo.section, 'ALL')}
                      className="p-4 rounded-2xl bg-white dark:bg-[#131C2E] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80 border border-[#E5E8EB] dark:border-slate-800 hover:border-[#1B64DA] dark:hover:border-blue-400 text-left transition flex flex-col justify-between gap-2 shadow-2xs group cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Folder className="w-5 h-5 text-[#1B64DA] dark:text-blue-400 shrink-0" />
                          <span className="text-sm sm:text-base font-black text-[#191F28] dark:text-slate-100 truncate">
                            {secInfo.section}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-500/15 border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300 text-[11.5px] font-black font-mono tabular-nums shrink-0">
                          {secInfo.count.toLocaleString()}개 코드
                        </span>
                      </div>
                      <p className="text-xs text-[#4E5968] dark:text-slate-400 font-medium truncate">
                        포함 품목: {secInfo.previewText}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== [3단계 화면 또는 AI 검색 결과] 세부 품목 탭 + 코드·금액 리스트 ==================== */}
            {(searchQuery.trim() !== '' || (selectedFolder && selectedSection)) && (
              <div className="space-y-3">
                {/* 검색 중일 때: 연관 중분류(Section) 빠른 좁히기 필터 칩 */}
                {searchQuery.trim() !== '' && searchMatchedSections.length > 1 && (
                  <SurfaceCard padded={false} className="p-3 space-y-2">
                    <div className="text-[11.5px] font-black text-[#4E5968] dark:text-slate-400">
                      📂 연관 분류별로 빠르게 좁혀보기
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSearchSectionFilter('ALL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black font-mono tabular-nums border transition cursor-pointer ${
                          searchSectionFilter === 'ALL'
                            ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] dark:border-[#60A5FA]'
                            : 'bg-[#F8FAFC] dark:bg-slate-800/80 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
                        }`}
                      >
                        전체 연관 ({mergedSearchScored.length})
                      </button>
                      {searchMatchedSections.map(({ sec, count }) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setSearchSectionFilter(sec)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                            searchSectionFilter === sec
                              ? 'bg-[#1B64DA] text-white border-[#1B64DA] shadow-2xs'
                              : 'bg-white dark:bg-[#131C2E] hover:bg-[#EFF6FF] dark:hover:bg-blue-500/15 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
                          }`}
                        >
                          {sec} <span className="font-mono tabular-nums">({count})</span>
                        </button>
                      ))}
                    </div>
                  </SurfaceCard>
                )}

                {/* 하위 폴더 내 세부 품목(Category) 필터 버튼 */}
                {!searchQuery.trim() && currentCategories.length > 1 && (
                  <SurfaceCard padded={false} className="p-3 space-y-2">
                    <div className="text-[11.5px] font-black text-[#4E5968] dark:text-slate-400">
                      📌 세부 품목 선택 ({selectedSection})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('ALL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black font-mono tabular-nums border transition cursor-pointer ${
                          selectedCategory === 'ALL'
                            ? 'bg-[#191F28] text-white border-[#191F28] dark:bg-[#60A5FA] dark:text-[#0B1120] dark:border-[#60A5FA]'
                            : 'bg-[#F8FAFC] dark:bg-slate-800/80 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
                        }`}
                      >
                        전체 보기 ({currentCategories.reduce((a, b) => a + b.count, 0)})
                      </button>
                      {currentCategories.map(({ cat, count }) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                            selectedCategory === cat
                              ? 'bg-[#1B64DA] text-white border-[#1B64DA] shadow-2xs'
                              : 'bg-white dark:bg-[#131C2E] hover:bg-[#EFF6FF] dark:hover:bg-blue-500/15 text-[#4E5968] dark:text-slate-300 border-[#E5E8EB] dark:border-slate-700'
                          }`}
                        >
                          {cat} <span className="font-mono tabular-nums">({count})</span>
                        </button>
                      ))}
                    </div>
                  </SurfaceCard>
                )}

                {/* 모델코드 · 판매가 테이블 카드 */}
                <SurfaceCard padded={false} className="overflow-hidden">
                  <div className="bg-[#191F28] dark:bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      {searchQuery.trim() ? (
                        <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                      ) : (
                        <FolderOpen className="w-4 h-4 text-blue-400 shrink-0" />
                      )}
                      <span className="text-xs sm:text-sm font-black truncate">
                        {searchQuery.trim()
                          ? `"${searchQuery}" AI 연관 검색 결과${
                              searchSectionFilter !== 'ALL' ? ` ▸ ${searchSectionFilter}` : ''
                            }`
                          : `${selectedSection} ${
                              selectedCategory !== 'ALL' ? `▸ ${selectedCategory}` : ''
                            }`}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-blue-300 text-xs font-black font-mono tabular-nums shrink-0">
                      총 {displayedEntries.length.toLocaleString()}건
                    </span>
                  </div>

                  {displayedEntries.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <div className="text-xs sm:text-sm font-bold text-[#8B95A1] dark:text-slate-400">
                        직접 일치하는 코드가 없습니다. 아래 버튼으로 AI 의미 검색을 실행하거나 품목 특징을 조금 다르게 적어보세요.
                      </div>
                      {searchQuery.trim() && (
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          {selectedFolder && !searchScopeAllFolders && (
                            <button
                              type="button"
                              onClick={() => setSearchScopeAllFolders(true)}
                              className="px-4 py-2 rounded-xl bg-[#191F28] text-white text-xs font-black cursor-pointer"
                            >
                              🌐 전체 6대 폴더에서 다시 찾기
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isAiSearching}
                            onClick={() => invokeAiSemanticSearch(true)}
                            className="px-4 py-2 rounded-xl bg-[#1B64DA] hover:bg-[#1554B8] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{isAiSearching ? 'AI가 연관 항목 찾는 중...' : 'AI로 유사 품목·코드 찾아보기'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E5E8EB] dark:divide-slate-800">
                      {displayedEntries.slice(0, visibleLimit).map((entry) => {
                        const { item, matchReason, isAiRecommended } = entry;
                        const isCodeCopied = copiedId === `code-${item.id}`;
                        const isGuideCopied = copiedId === `guide-${item.id}`;

                        return (
                          <div
                            key={item.id}
                            className={`p-3 sm:px-4 sm:py-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              isAiRecommended
                                ? 'bg-[#EFF6FF]/45 dark:bg-blue-950/20'
                                : ''
                            }`}
                          >
                            <div className="space-y-1 min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {searchQuery.trim() && matchReason && (
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                                      isAiRecommended
                                        ? 'bg-[#1B64DA] text-white'
                                        : matchReason.startsWith('🎯') || matchReason.startsWith('✅')
                                        ? 'bg-emerald-600 text-white'
                                        : matchReason.startsWith('⚠️')
                                        ? 'bg-amber-500 text-slate-950'
                                        : 'bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-200 dark:border-indigo-400/30 text-indigo-700 dark:text-indigo-300'
                                    }`}
                                  >
                                    {matchReason}
                                  </span>
                                )}
                                {searchQuery.trim() && (
                                  <button
                                    type="button"
                                    onClick={() => navigateCareFolder(item.folderKey, item.section, 'ALL')}
                                    title={`${item.section} 전체 표로 이동`}
                                    className="px-2 py-0.5 rounded-md bg-[#EFF6FF] hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 border border-[#BFDBFE] dark:border-blue-500/30 text-[#1B64DA] dark:text-blue-300 text-[11.5px] font-black cursor-pointer transition"
                                  >
                                    📂 {item.section}
                                  </button>
                                )}
                                <span className="px-2 py-0.5 rounded-md bg-[#F2F4F6] dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 text-[#4E5968] dark:text-slate-300 text-[11.5px] font-black">
                                  {item.category}
                                </span>
                                <span className="text-xs sm:text-sm font-black text-[#191F28] dark:text-slate-100">
                                  {item.name}
                                </span>
                              </div>
                              {item.note && (
                                <p className="text-[11.5px] text-[#4E5968] dark:text-slate-400 font-bold">
                                  ※ {item.note}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-[#E5E8EB] dark:border-slate-800">
                              <div className="text-left sm:text-right">
                                <div className="text-xs sm:text-sm font-black font-mono tabular-nums text-[#E60012] dark:text-[#FF3B47]">
                                  {item.price}
                                </div>
                                <div className="text-[11.5px] font-mono tabular-nums font-black text-[#191F28] dark:text-slate-100 bg-[#F2F4F6] dark:bg-slate-800 border border-[#E5E8EB] dark:border-slate-700 px-2 py-0.5 rounded-md inline-block mt-0.5">
                                  {item.code}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(item)}
                                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 border transition cursor-pointer ${
                                    isCodeCopied
                                      ? 'bg-[#059669] text-white border-[#059669]'
                                      : 'bg-[#191F28] hover:bg-slate-800 text-white border-[#191F28] dark:bg-[#1B64DA] dark:hover:bg-[#1554B8] dark:border-[#1B64DA]'
                                  }`}
                                >
                                  {isCodeCopied ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isCodeCopied ? '복사됨' : '코드복사'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleCopyGuide(item)}
                                  className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 border transition cursor-pointer ${
                                    isGuideCopied
                                      ? 'bg-[#059669] text-white border-[#059669]'
                                      : 'bg-white dark:bg-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#191F28] dark:text-slate-200 border-[#D1D6DB] dark:border-slate-700'
                                  }`}
                                >
                                  {isGuideCopied ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isGuideCopied ? '복사됨' : '안내복사'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {displayedEntries.length > visibleLimit && (
                        <div className="p-4 text-center">
                          <button
                            type="button"
                            onClick={() => setVisibleLimit((prev) => prev + 120)}
                            className="px-5 py-2.5 rounded-2xl bg-[#191F28] hover:bg-slate-800 dark:bg-[#60A5FA] dark:text-[#0B1120] text-white text-xs font-black font-mono tabular-nums cursor-pointer shadow-xs transition-colors"
                          >
                            더 보기 ({visibleLimit.toLocaleString()} /{' '}
                            {displayedEntries.length.toLocaleString()}건)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </SurfaceCard>
              </div>
            )}
          </>
        )}
      </div>

      {/* 관리자 비밀번호 모달 (시크릿 5회 탭 언락 유지) */}
      <FlagshipModalShell
        isOpen={isAdminPinOpen}
        onClose={() => {
          setIsAdminPinOpen(false);
          setAdminPinInput('');
        }}
        title="관리자 모드 잠금 해제"
        maxWidthClass="max-w-sm"
        bodyClassName="p-4 sm:p-5 space-y-3"
      >
        <input
          type="password"
          value={adminPinInput}
          onChange={(e) => setAdminPinInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleConfirmAdminPin();
          }}
          placeholder="관리자 PIN 번호 입력"
          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-sm font-bold text-[#191F28] dark:text-slate-100 outline-none focus:border-[#1B64DA]"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setIsAdminPinOpen(false);
              setAdminPinInput('');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 text-xs font-black"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleConfirmAdminPin}
            className="px-4 py-2 rounded-xl bg-[#1B64DA] text-white text-xs font-black"
          >
            확인
          </button>
        </div>
      </FlagshipModalShell>

      {/* 전 직원 깃허브 자동 동기화 모달 */}
      <FlagshipModalShell
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        title="매달 엑셀 업데이트 & 전 직원 동시 반영 설정"
        icon={<CloudUpload className="w-4 h-4 text-[#1B64DA] dark:text-blue-400" />}
        maxWidthClass="max-w-lg"
        bodyClassName="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs sm:text-sm"
      >
        <SurfaceCard tone="sub" padded={false} className="p-4 space-y-2.5">
          <div className="font-black text-[#191F28] dark:text-slate-100">
            방법 1️⃣ 앱 안에서 엑셀만 올리면 전 직원 자동 업데이트 (최초 1회 설정)
          </div>
          <p className="text-xs text-[#4E5968] dark:text-slate-300 leading-relaxed">
            배포하신 깃허브 저장소 이름(예:{' '}
            <code className="font-mono font-bold text-[#1B64DA] dark:text-blue-400">
              아이디/저장소명
            </code>
            )과 토큰(Token)을 한 번만 저장해 두면, 매달 앱에서 엑셀을 업로드할 때 깃허브 서버까지 자동으로 업데이트되어 다른 직원들 폰에도 즉시 반영됩니다.
          </p>
          <input
            type="text"
            value={ghConfig.repo}
            onChange={(e) => setGhConfig({ ...ghConfig, repo: e.target.value })}
            placeholder="깃허브 저장소 (예: honggildong/himart-app)"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-base sm:text-xs font-bold text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={ghConfig.branch}
              onChange={(e) => setGhConfig({ ...ghConfig, branch: e.target.value })}
              placeholder="브랜치 (main)"
              className="col-span-1 px-3 py-2 rounded-xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-base sm:text-xs font-bold text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
            />
            <input
              type="password"
              value={ghConfig.token}
              onChange={(e) => setGhConfig({ ...ghConfig, token: e.target.value })}
              placeholder="GitHub Token (ghp_...)"
              className="col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-[#131C2E] border border-[#D1D6DB] dark:border-slate-700 text-base sm:text-xs font-bold font-mono text-[#191F28] dark:text-slate-100 focus:border-[#1B64DA] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                saveGitHubSyncConfig(ghConfig);
                showToast('깃허브 연동 설정이 저장되었습니다.');
              }}
              className="px-3 py-2 rounded-xl bg-[#F2F4F6] dark:bg-slate-800 hover:bg-[#E5E8EB] dark:hover:bg-slate-700 border border-[#D1D6DB] dark:border-slate-700 text-[#191F28] dark:text-slate-200 text-xs font-black transition-colors cursor-pointer"
            >
              설정 저장
            </button>
            <button
              type="button"
              disabled={isPublishingGh || !dataset}
              onClick={handlePublishToGitHub}
              className="px-4 py-2 rounded-xl bg-[#059669] hover:bg-emerald-700 text-white text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
            >
              {isPublishingGh ? '반영 중...' : '지금 전 직원에게 배포하기'}
            </button>
          </div>
        </SurfaceCard>

        <SurfaceCard tone="benefit" padded={false} className="p-4 space-y-2">
          <div className="font-black text-[#1B64DA] dark:text-blue-300">
            방법 2️⃣ 토큰 없이 배포파일 1개만 깃허브 public 폴더에 넣기
          </div>
          <p className="text-xs text-[#4E5968] dark:text-slate-300 leading-relaxed">
            엑셀 업로드 후 아래 버튼을 눌러{' '}
            <code className="font-mono font-bold text-[#1B64DA] dark:text-blue-300">
              care-table-data.json
            </code>{' '}
            파일을 다운받아 깃허브 저장소{' '}
            <code className="font-mono font-bold text-[#1B64DA] dark:text-blue-300">
              public/
            </code>{' '}
            폴더에 넣으면 전 직원 앱에 자동 반영됩니다.
          </p>
          {dataset && (
            <button
              type="button"
              onClick={handleDownloadDeployJson}
              className="w-full py-2.5 rounded-xl bg-[#1B64DA] hover:bg-[#1554B8] text-white text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>📥 전 직원 배포파일 (care-table-data.json) 저장</span>
            </button>
          )}
        </SurfaceCard>
      </FlagshipModalShell>
    </div>
  );
};
