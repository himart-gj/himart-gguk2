import React from 'react';
import {
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DisplayCatalogEntry } from './displayTypes';
import {
  computeAutoPackageStageLayout,
  cutoutUploadedFile,
  estimateApplianceBaseWidth,
  MONTHLY_THEMES_12,
  StorePopFormat,
  StorePopMasterKind,
  StorePopSpec,
  StudioCatalogItem,
  SubVariantKind,
} from './storePopStudioConfig';

export interface StorePopLeftSidebarProps {
  spec: StorePopSpec;
  setSpec: React.Dispatch<React.SetStateAction<StorePopSpec>>;
  excelCatalog: DisplayCatalogEntry[];
  showStoreCfg: boolean;
  setShowStoreCfg: React.Dispatch<React.SetStateAction<boolean>>;
  modelQuery: string;
  setModelQuery: React.Dispatch<React.SetStateAction<string>>;
  searchHits: StudioCatalogItem[];
  applyCatalogToActiveMode: (item: StudioCatalogItem) => void;
  pkgModelInput: string;
  setPkgModelInput: React.Dispatch<React.SetStateAction<string>>;
  pkgSearchHits: StudioCatalogItem[];
  handleAddPkgByModelAi: (rawModel?: string, presetCat?: string) => Promise<void>;
  handleFetchSingleOrDisplayAiCutout: (target: 'single' | 'display', overrideCode?: string) => Promise<void>;
  handleFetchPkgItemAiCutout: (itemId: string, modelCode: string) => Promise<void>;
  aiCutoutBusyKey: string | null;
  selectedPkgItemId: string | null;
  adjustSelectedPkgItem: (action: 'bigger' | 'smaller' | 'front' | 'back' | 'flip' | 'auto') => void;
  setSelectedPkgItemId: React.Dispatch<React.SetStateAction<string | null>>;
  setIsExcelModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  notify: (msg: string) => void;
}

export const StorePopLeftSidebar: React.FC<StorePopLeftSidebarProps> = ({
  spec,
  setSpec,
  excelCatalog,
  showStoreCfg,
  setShowStoreCfg,
  modelQuery,
  setModelQuery,
  searchHits,
  applyCatalogToActiveMode,
  pkgModelInput,
  setPkgModelInput,
  pkgSearchHits,
  handleAddPkgByModelAi,
  handleFetchSingleOrDisplayAiCutout,
  handleFetchPkgItemAiCutout,
  aiCutoutBusyKey,
  selectedPkgItemId,
  adjustSelectedPkgItem,
  setSelectedPkgItemId,
  setIsExcelModalOpen,
  notify,
}) => {
  const isSingleAiBusy = aiCutoutBusyKey === 'single';
  const isDisplayAiBusy = aiCutoutBusyKey === 'display';
  const isPkgAddAiBusy = aiCutoutBusyKey === 'pkg_add';

  return (
    <aside className="bg-white dark:bg-[#131C2E] border-b lg:border-b-0 lg:border-r border-[#D1D6DB] dark:border-slate-800 p-4 space-y-5">
      <div className="rounded-xl border border-[#E5E8EB] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-900/70 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-black">
            <Store className="w-3.5 h-3.5 text-[#E60012]" />
            <span>지점 정보 · 프레임 옵션</span>
          </div>
          <button
            type="button"
            onClick={() => setShowStoreCfg((p) => !p)}
            className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-400 cursor-pointer"
          >
            {showStoreCfg ? '접기' : '주소·디테일 열기'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-400 mb-1">
              지점 표기명 (자유 수정)
            </label>
            <input
              type="text"
              value={spec.store.branchName}
              onChange={(e) =>
                setSpec((p) => ({ ...p, store: { ...p.store, branchName: e.target.value } }))
              }
              placeholder="예: 경기광주점"
              className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-extrabold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-400 mb-1">
              상담 직통번호
            </label>
            <input
              type="text"
              value={spec.store.tel}
              onChange={(e) =>
                setSpec((p) => ({ ...p, store: { ...p.store, tel: e.target.value } }))
              }
              placeholder="031-767-1044"
              className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-extrabold"
            />
          </div>
        </div>

        {showStoreCfg && (
          <div className="pt-2 border-t border-[#E5E8EB] dark:border-slate-800 space-y-2.5">
            <div>
              <label className="block text-[11px] font-bold text-[#4E5968] dark:text-slate-400 mb-1">
                하단 주소 · 안내 문구
              </label>
              <input
                type="text"
                value={spec.store.addr}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, store: { ...p.store, addr: e.target.value } }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div className="flex flex-wrap gap-2.5 text-[11.5px] font-extrabold">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.signature.ticketNotch}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      signature: { ...p.signature, ticketNotch: e.target.checked },
                    }))
                  }
                  className="accent-[#E60012]"
                />
                <span>타공 티켓홈</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.signature.editorialSeal}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      signature: { ...p.signature, editorialSeal: e.target.checked },
                    }))
                  }
                  className="accent-[#E60012]"
                />
                <span>원형 인증 인장</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.store.showFooter}
                  onChange={(e) =>
                    setSpec((p) => ({
                      ...p,
                      store: { ...p.store, showFooter: e.target.checked },
                    }))
                  }
                  className="accent-[#E60012]"
                />
                <span>하단 지점 안내바</span>
              </label>
            </div>
          </div>
        )}
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black">1. POP 유형 선택 (전용 조형 분리)</span>
          <span className="text-[11px] font-bold text-[#6B7684]">총 7가지 전용 디자인</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'monthly', tag: '1~12월 갤러리', title: '월별 시즌형', desc: '아치 쇼룸 · 매거진형' },
              { id: 'limited', tag: '2가지 전용틀', title: '한정특가형', desc: '도어버스터 · VIP바우처' },
              { id: 'package', tag: '일반 / 구독 분리', title: '세트 판매형', desc: '터치배치 · 카드 · 프리드' },
              { id: 'display', tag: '2가지 전용틀', title: '전시상품형', desc: '정품보증서 · 클리어런스' },
            ] as Array<{ id: StorePopMasterKind; tag: string; title: string; desc: string }>
          ).map((item) => {
            const on = spec.tpl === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedPkgItemId(null);
                  setSpec((p) => ({ ...p, tpl: item.id }));
                }}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  on
                    ? 'bg-[#191F28] dark:bg-blue-600 text-white border-[#191F28] dark:border-blue-500 shadow-xs'
                    : 'bg-[#F8F9FA] dark:bg-slate-900 border-[#D1D6DB] dark:border-slate-700 hover:border-[#191F28]'
                }`}
              >
                <span className={`text-[10px] font-extrabold ${on ? 'text-[#FFD84A]' : 'text-[#E60012]'}`}>
                  {item.tag}
                </span>
                <div className="text-[13px] font-black leading-tight mt-0.5">{item.title}</div>
                <div className={`text-[11px] mt-0.5 ${on ? 'text-slate-300' : 'text-[#6B7684]'}`}>
                  {item.desc}
                </div>
              </button>
            );
          })}
        </div>

        {spec.tpl === 'limited' && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {(
              [
                { v: 'A', t: '형태 A · 도어버스터형', d: '듀얼 링 헤일로 + 볼트' },
                { v: 'B', t: '형태 B · VIP 바우처형', d: '좌측 스파인 + 바코드 티켓' },
              ] as Array<{ v: SubVariantKind; t: string; d: string }>
            ).map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setSpec((p) => ({ ...p, limitedVariant: opt.v }))}
                className={`p-2 rounded-lg border text-left cursor-pointer ${
                  spec.limitedVariant === opt.v
                    ? 'border-2 border-[#E60012] bg-[#FFF1F2] dark:bg-rose-500/15'
                    : 'border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800'
                }`}
              >
                <div className="text-xs font-black">{opt.t}</div>
                <div className="text-[10.5px] text-[#6B7684] dark:text-slate-400">{opt.d}</div>
              </button>
            ))}
          </div>
        )}

        {spec.tpl === 'display' && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {(
              [
                { v: 'A', t: '형태 A · 컨디션 보증서형', d: '이중 골드테 + 3대 검수보증' },
                { v: 'B', t: '형태 B · 메가 클리어런스형', d: '사선 스트라이프 + 다크볼트' },
              ] as Array<{ v: SubVariantKind; t: string; d: string }>
            ).map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setSpec((p) => ({ ...p, displayVariant: opt.v }))}
                className={`p-2 rounded-lg border text-left cursor-pointer ${
                  spec.displayVariant === opt.v
                    ? 'border-2 border-[#E60012] bg-[#FFF1F2] dark:bg-rose-500/15'
                    : 'border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800'
                }`}
              >
                <div className="text-xs font-black">{opt.t}</div>
                <div className="text-[10.5px] text-[#6B7684] dark:text-slate-400">{opt.d}</div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black">2. 1월 ~ 12월 시즌 컬러 팔레트</span>
          <button
            type="button"
            onClick={() => {
              const th = MONTHLY_THEMES_12.find((t) => t.m === spec.month);
              if (!th) return;
              setSpec((p) => ({
                ...p,
                single: {
                  ...p.single,
                  kicker: th.kicker,
                  period: th.period,
                  lead: th.lead,
                  headline: th.headline,
                },
                pkg: { ...p.pkg, period: th.period, subKicker: th.lead },
              }));
              notify(`${th.m}월 추천 시즌 헤드라인과 기간을 적용했습니다.`);
            }}
            className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-400 hover:underline cursor-pointer"
          >
            이달의 시즌 문구 적용
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {MONTHLY_THEMES_12.map((th) => {
            const on = spec.month === th.m;
            return (
              <button
                key={th.m}
                type="button"
                onClick={() => setSpec((p) => ({ ...p, month: th.m }))}
                className={`p-1.5 rounded-lg border text-left transition cursor-pointer ${
                  on
                    ? 'border-2 border-[#191F28] dark:border-white shadow-xs bg-white dark:bg-slate-800'
                    : 'border-[#E5E8EB] dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex gap-0.5 mb-1">
                  <span className="h-1.5 flex-1 rounded-xs border border-black/10" style={{ background: th.bg }} />
                  <span className="h-1.5 flex-1 rounded-xs" style={{ background: th.primary }} />
                  <span className="h-1.5 flex-1 rounded-xs" style={{ background: th.accent }} />
                </div>
                <div className="text-[11.5px] font-black">{th.m}월</div>
                <div className="text-[9.5px] text-[#6B7684] truncate">{th.ko.replace(/^\d+월\s*/, '')}</div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2">
        <span className="block text-xs font-black">3. 출력 용지 · 비치 규격</span>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'A4', t: 'A4 세로 스탠드', d: '210×297mm 아크릴' },
              { id: 'A5_2UP', t: 'A5 쇼카드 (2분할)', d: 'A4 가로 2장 + 재단선' },
              { id: 'A3', t: 'A3 대형 포스터', d: '297×420mm 이젤용' },
              { id: 'TV_16_9', t: '매장 TV · 태블릿', d: '16:9 와이드 사이니지' },
            ] as Array<{ id: StorePopFormat; t: string; d: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSpec((p) => ({ ...p, fmt: f.id }))}
              className={`p-2 rounded-lg border text-left cursor-pointer ${
                spec.fmt === f.id
                  ? 'border-2 border-[#E60012] bg-[#FFF1F2] dark:bg-rose-500/15'
                  : 'border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="text-xs font-black">{f.t}</div>
              <div className="text-[10.5px] text-[#6B7684]">{f.d}</div>
            </button>
          ))}
        </div>
      </section>

      {(spec.tpl === 'monthly' || spec.tpl === 'limited') && (
        <section className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">4. 모델코드 AI 실사 누끼 · 가격 입력</span>
            {excelCatalog.length > 0 && (
              <button
                type="button"
                onClick={() => setIsExcelModalOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1B64DA] hover:underline cursor-pointer"
              >
                <FileSpreadsheet className="w-3 h-3" />
                <span>업로드 엑셀({excelCatalog.length})</span>
              </button>
            )}
          </div>

          <div className="rounded-xl border-2 border-[#191F28] dark:border-blue-500/60 bg-[#F8FAFC] dark:bg-slate-900 p-2.5 space-y-2">
            <label className="block text-[11px] font-extrabold text-[#191F28] dark:text-slate-200">
              모델코드 입력 → 통합앱 AI 실사 검색 & 자동 누끼
            </label>
            <div className="flex gap-1.5 relative">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#8B95A1] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={spec.single.modelCode}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSpec((p) => ({ ...p, single: { ...p.single, modelCode: v } }));
                    setModelQuery(v);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setModelQuery('');
                      void handleFetchSingleOrDisplayAiCutout('single');
                    }
                  }}
                  placeholder="예: RF85DB9581APW, OLED77B6XNA"
                  className="w-full h-9 pl-8 pr-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-black uppercase"
                />
              </div>
              <button
                type="button"
                disabled={isSingleAiBusy}
                onClick={() => {
                  setModelQuery('');
                  void handleFetchSingleOrDisplayAiCutout('single');
                }}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#1B64DA] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black shrink-0 cursor-pointer"
              >
                {isSingleAiBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{isSingleAiBusy ? '누끼중...' : 'AI 실사 누끼'}</span>
              </button>

              {searchHits.length > 0 && (
                <div className="absolute inset-x-0 top-10 z-40 rounded-xl border-2 border-[#191F28] bg-white dark:bg-slate-900 shadow-xl max-h-52 overflow-y-auto">
                  {searchHits.map((hit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void applyCatalogToActiveMode(hit)}
                      className="w-full px-3 py-2 text-left border-b border-[#E5E8EB] dark:border-slate-800 hover:bg-[#F2F4F6] dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black truncate">{hit.m}</div>
                        <div className="text-[11px] text-[#6B7684] truncate">
                          {hit.b} · {hit.c} {hit.s}
                        </div>
                      </div>
                      <span className="text-xs font-black text-[#E60012] shrink-0">
                        {hit.f ? `${hit.f}만` : '선택'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold cursor-pointer">
                <Upload className="w-3 h-3 text-[#1B64DA]" />
                <span>직접 사진 올리기(자동 누끼)</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const cut = await cutoutUploadedFile(f);
                      setSpec((p) => ({ ...p, single: { ...p.single, customImg: cut.dataUrl } }));
                      notify('업로드한 사진의 배경을 투명하게 제거했습니다.');
                    } catch {
                      notify('사진을 읽지 못했습니다.');
                    }
                    e.target.value = '';
                  }}
                />
              </label>

              {spec.single.customImg ? (
                <button
                  type="button"
                  onClick={() =>
                    setSpec((p) => ({ ...p, single: { ...p.single, customImg: '' } }))
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8B95A1] hover:text-[#E60012] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>실사 지우기</span>
                </button>
              ) : (
                <span className="text-[10.5px] font-semibold text-[#6B7684]">
                  화면 캡처 후 Ctrl+V 붙여넣기도 지원
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">브랜드 · 품목명</label>
              <input
                type="text"
                value={spec.single.brandCat}
                onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, brandCat: e.target.value } }))}
                placeholder="예: 삼성 · 비스포크 4도어 냉장고"
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
              />
            </div>
            {spec.tpl === 'limited' ? (
              <div>
                <label className="block text-[11px] font-bold text-[#E60012] mb-1">한정 수량 배지</label>
                <input
                  type="text"
                  value={spec.single.stockBadge}
                  onChange={(e) =>
                    setSpec((p) => ({ ...p, single: { ...p.single, stockBadge: e.target.value } }))
                  }
                  placeholder="예: 선착순 5대 한정"
                  className="w-full h-9 px-2.5 rounded-lg border border-[#FECDD3] text-xs font-black bg-[#FFF1F2]/40 dark:bg-slate-800"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-bold text-[#6B7684] mb-1">행사 기간</label>
                <input
                  type="text"
                  value={spec.single.period}
                  onChange={(e) =>
                    setSpec((p) => ({ ...p, single: { ...p.single, period: e.target.value } }))
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">상단 강조 배지</label>
              <input
                type="text"
                value={spec.single.kicker}
                onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, kicker: e.target.value } }))}
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">서브 리드 카피</label>
              <input
                type="text"
                value={spec.single.lead}
                onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, lead: e.target.value } }))}
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B7684] mb-1">메인 포스터 헤드라인</label>
            <input
              type="text"
              value={spec.single.headline}
              onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, headline: e.target.value } }))}
              className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-black bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B7684] mb-1">핵심 스펙 (쉼표로 구분)</label>
            <input
              type="text"
              value={spec.single.specs}
              onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, specs: e.target.value } }))}
              placeholder="예: 에너지 1등급, AI 정온보관, 오토오픈도어"
              className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">기준가/정상가 (만원)</label>
              <input
                type="text"
                inputMode="decimal"
                value={spec.single.basePrice}
                onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, basePrice: e.target.value } }))}
                placeholder="예: 389"
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#E60012] mb-1">최대혜택가 (만원)</label>
              <input
                type="text"
                inputMode="decimal"
                value={spec.single.finalPrice}
                onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, finalPrice: e.target.value } }))}
                placeholder="예: 349"
                className="w-full h-9 px-2.5 rounded-lg border border-[#E60012] text-sm font-black text-[#E60012] bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B7684] mb-1">혜택 적용 조건 문구</label>
            <input
              type="text"
              value={spec.single.benefit}
              onChange={(e) => setSpec((p) => ({ ...p, single: { ...p.single, benefit: e.target.value } }))}
              className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-bold bg-white dark:bg-slate-800"
            />
          </div>
        </section>
      )}

      {spec.tpl === 'package' && (
        <section className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">4. 세트 유형(일반/구독) · 품목 배치</span>
            {spec.pkg.items.length > 0 && (
              <button
                type="button"
                onClick={() => adjustSelectedPkgItem('auto')}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#1B64DA] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>무대 자동정렬</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F2F4F6] dark:bg-slate-900">
            <button
              type="button"
              onClick={() =>
                setSpec((p) => ({
                  ...p,
                  pkg: {
                    ...p.pkg,
                    saleMode: 'sale',
                    condNote:
                      p.pkg.saleMode === 'sub'
                        ? '다품목 동시 구매 및 매장 상담 기준 혜택 안내'
                        : p.pkg.condNote,
                  },
                }))
              }
              className={`py-2 rounded-lg text-xs font-black transition cursor-pointer ${
                spec.pkg.saleMode === 'sale'
                  ? 'bg-[#191F28] text-white shadow-xs'
                  : 'text-[#6B7684]'
              }`}
            >
              일반(일시불) 세트 디자인
            </button>
            <button
              type="button"
              onClick={() =>
                setSpec((p) => ({
                  ...p,
                  pkg: {
                    ...p.pkg,
                    saleMode: 'sub',
                    condNote:
                      p.pkg.saleMode === 'sale'
                        ? `${p.pkg.subMonths} 약정 · 전문 케어서비스 및 무상 A/S 연장 포함 기준`
                        : p.pkg.condNote,
                  },
                }))
              }
              className={`py-2 rounded-lg text-xs font-black transition cursor-pointer ${
                spec.pkg.saleMode === 'sub'
                  ? 'bg-[#1447E6] text-white shadow-xs'
                  : 'text-[#6B7684]'
              }`}
            >
              다품목 구독 세트 디자인
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B7684] mb-1">세트 메인 타이틀</label>
            <input
              type="text"
              value={spec.pkg.title}
              onChange={(e) => setSpec((p) => ({ ...p, pkg: { ...p.pkg, title: e.target.value } }))}
              className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 text-xs font-black bg-white dark:bg-slate-800"
            />
          </div>

          <div className="rounded-xl border-2 border-[#191F28] dark:border-blue-500/60 bg-[#F8FAFC] dark:bg-slate-900 p-2.5 space-y-2 relative">
            <label className="block text-[11px] font-extrabold text-[#191F28] dark:text-slate-200">
              세트 구성품 모델코드 입력 → AI 실사 누끼 추가 (최대 6종)
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={pkgModelInput}
                onChange={(e) => setPkgModelInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddPkgByModelAi();
                  }
                }}
                placeholder="모델코드 입력 (예: OLED77B6XNA)"
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-black uppercase"
              />
              <button
                type="button"
                disabled={isPkgAddAiBusy}
                onClick={() => void handleAddPkgByModelAi()}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#1B64DA] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black shrink-0 cursor-pointer"
              >
                {isPkgAddAiBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>{isPkgAddAiBusy ? '추가중...' : 'AI 실사 추가'}</span>
              </button>
            </div>

            {pkgSearchHits.length > 0 && (
              <div className="absolute inset-x-2.5 top-[72px] z-40 rounded-xl border-2 border-[#191F28] bg-white dark:bg-slate-900 shadow-xl max-h-48 overflow-y-auto">
                {pkgSearchHits.map((hit, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void handleAddPkgByModelAi(hit.m, `${hit.b} ${hit.c}`.trim())}
                    className="w-full px-3 py-2 text-left border-b border-[#E5E8EB] dark:border-slate-800 hover:bg-[#F2F4F6] flex justify-between items-center text-xs cursor-pointer"
                  >
                    <span className="font-black truncate">
                      {hit.m} <small className="font-normal text-[#6B7684]">({hit.b} {hit.c})</small>
                    </span>
                    <span className="font-extrabold text-[#1B64DA]">+ AI 누끼 추가</span>
                  </button>
                ))}
              </div>
            )}

            <label className="w-full h-8 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center gap-1 text-[11.5px] font-extrabold cursor-pointer">
              <ImageIcon className="w-3.5 h-3.5 text-[#1B64DA]" />
              <span>+ 내 사진 파일로 세트 품목 추가(자동 누끼)</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (spec.pkg.items.length >= 6) {
                    notify('세트 무대에는 최대 6품목까지 배치할 수 있습니다.');
                    return;
                  }
                  try {
                    const cut = await cutoutUploadedFile(f);
                    const newId = 'pk_' + Date.now().toString(36);
                    setSpec((p) => {
                      const next = [
                        ...p.pkg.items,
                        {
                          id: newId,
                          cat: '품목명 입력',
                          model: '',
                          customImg: cut.dataUrl,
                          cx: 0.5,
                          by: 0.9,
                          scale: 1,
                          baseW: estimateApplianceBaseWidth('', cut.aspect),
                          flip: false,
                          z: p.pkg.items.length + 1,
                        },
                      ];
                      return {
                        ...p,
                        pkg: {
                          ...p.pkg,
                          items: p.pkg.freePlaced ? next : computeAutoPackageStageLayout(next),
                        },
                      };
                    });
                    setSelectedPkgItemId(newId);
                    notify('사진을 자동 누끼 처리해 세트 무대에 추가했습니다.');
                  } catch {
                    notify('사진을 읽지 못했습니다.');
                  }
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {spec.pkg.items.length > 0 && (
            <div className="space-y-1.5">
              {spec.pkg.items.map((it, idx) => {
                const isSel = selectedPkgItemId === it.id;
                const rowBusy = aiCutoutBusyKey === `pkg_${it.id}`;
                return (
                  <div
                    key={it.id}
                    onClick={() => setSelectedPkgItemId(it.id)}
                    className={`p-2 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                      isSel
                        ? 'border-[#1B64DA] bg-[#EFF6FF]/70 dark:bg-blue-500/15'
                        : 'border-[#E5E8EB] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-900'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-[#191F28] text-white text-[11px] font-black flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    {it.customImg && (
                      <img src={it.customImg} alt="" className="w-8 h-8 object-contain shrink-0" />
                    )}
                    <div className="flex-1 min-w-0 grid grid-cols-2 gap-1">
                      <input
                        type="text"
                        value={it.cat}
                        placeholder="품목명"
                        onChange={(e) =>
                          setSpec((p) => ({
                            ...p,
                            pkg: {
                              ...p.pkg,
                              items: p.pkg.items.map((x) =>
                                x.id === it.id ? { ...x, cat: e.target.value } : x
                              ),
                            },
                          }))
                        }
                        className="h-7 px-1.5 rounded border border-[#D1D6DB] bg-white dark:bg-slate-800 text-[11px] font-bold"
                      />
                      <input
                        type="text"
                        value={it.model}
                        placeholder="모델코드"
                        onChange={(e) =>
                          setSpec((p) => ({
                            ...p,
                            pkg: {
                              ...p.pkg,
                              items: p.pkg.items.map((x) =>
                                x.id === it.id ? { ...x, model: e.target.value } : x
                              ),
                            },
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && it.model.trim()) {
                            e.preventDefault();
                            void handleFetchPkgItemAiCutout(it.id, it.model);
                          }
                        }}
                        className="h-7 px-1.5 rounded border border-[#D1D6DB] bg-white dark:bg-slate-800 text-[11px] font-black uppercase"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={rowBusy || !it.model.trim()}
                      title="이 모델코드로 AI 실사 다시 따기"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        void handleFetchPkgItemAiCutout(it.id, it.model);
                      }}
                      className="h-7 px-1.5 rounded bg-[#EFF6FF] text-[#1B64DA] text-[10.5px] font-black shrink-0 disabled:opacity-40 cursor-pointer"
                    >
                      {rowBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : 'AI누끼'}
                    </button>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSpec((p) => {
                          const next = p.pkg.items.filter((x) => x.id !== it.id);
                          return {
                            ...p,
                            pkg: {
                              ...p.pkg,
                              items: p.pkg.freePlaced ? next : computeAutoPackageStageLayout(next),
                            },
                          };
                        });
                        if (selectedPkgItemId === it.id) setSelectedPkgItemId(null);
                      }}
                      className="text-[#8B95A1] hover:text-[#E60012] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-xl border border-[#BFDBFE] dark:border-blue-500/30 bg-[#EFF6FF]/40 dark:bg-slate-900 p-2.5 space-y-2">
            <label className="flex items-center justify-between text-xs font-black text-[#1B64DA] cursor-pointer">
              <span>제휴카드 혜택 칸 표시</span>
              <input
                type="checkbox"
                checked={spec.pkg.showCardBenefit}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, showCardBenefit: e.target.checked } }))
                }
                className="accent-[#1B64DA]"
              />
            </label>
            {spec.pkg.showCardBenefit && (
              <input
                type="text"
                value={spec.pkg.cardBenefitDesc}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, cardBenefitDesc: e.target.value } }))
                }
                placeholder="예: 롯데·신한 제휴카드 캐시백 혜택 반영(전월 실적 조건 충족 시)"
                className="w-full h-8 px-2 rounded border border-[#BFDBFE] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            )}

            <label className="flex items-center justify-between text-xs font-black text-[#92400E] dark:text-amber-300 pt-1 border-t border-[#DBEAFE] dark:border-slate-800 cursor-pointer">
              <span>프리드(하이프리드) 결합 혜택 칸 표시</span>
              <input
                type="checkbox"
                checked={spec.pkg.showPreedBenefit}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, showPreedBenefit: e.target.checked } }))
                }
                className="accent-[#B45309]"
              />
            </label>
            {spec.pkg.showPreedBenefit && (
              <input
                type="text"
                value={spec.pkg.preedBenefitDesc}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, preedBenefitDesc: e.target.value } }))
                }
                placeholder="예: 하이프리드 다구좌 결합 지원금 반영(만기 100% 환급 약정 기준)"
                className="w-full h-8 px-2 rounded border border-[#FDE68A] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {spec.pkg.saleMode === 'sub' && (
              <div>
                <label className="block text-[10.5px] font-bold text-[#6B7684] mb-1">약정 기간</label>
                <select
                  value={spec.pkg.subMonths}
                  onChange={(e) =>
                    setSpec((p) => ({ ...p, pkg: { ...p.pkg, subMonths: e.target.value } }))
                  }
                  className="w-full h-9 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="36개월">36개월</option>
                  <option value="48개월">48개월</option>
                  <option value="60개월">60개월</option>
                  <option value="72개월">72개월</option>
                </select>
              </div>
            )}
            <div className={spec.pkg.saleMode === 'sub' ? '' : 'col-span-1'}>
              <label className="block text-[10.5px] font-bold text-[#6B7684] mb-1">
                {spec.pkg.saleMode === 'sub' ? '월 기본합산(만)' : '단품 합산가(만)'}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={spec.pkg.baseTotal}
                placeholder={spec.pkg.saleMode === 'sub' ? '예: 24.8' : '예: 1490'}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, baseTotal: e.target.value } }))
                }
                className="w-full h-9 px-2 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div className={spec.pkg.saleMode === 'sub' ? '' : 'col-span-2'}>
              <label className="block text-[10.5px] font-bold text-[#E60012] mb-1">
                {spec.pkg.saleMode === 'sub' ? '월 통합체감가(만)' : '세트 최종가(만원)'}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={spec.pkg.finalTotal}
                placeholder={spec.pkg.saleMode === 'sub' ? '예: 14.9' : '예: 1245'}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, pkg: { ...p.pkg, finalTotal: e.target.value } }))
                }
                className="w-full h-9 px-2 rounded-lg border border-[#E60012] bg-white dark:bg-slate-800 text-sm font-black text-[#E60012]"
              />
            </div>
          </div>
        </section>
      )}

      {spec.tpl === 'display' && (
        <section className="space-y-2.5 pt-2 border-t border-[#E5E8EB] dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black">4. 전시 모델 AI 실사 누끼 · 진열가 설정</span>
            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="text-[11px] font-extrabold text-[#1B64DA] hover:underline cursor-pointer"
            >
              엑셀 목록에서 고르기
            </button>
          </div>

          <div className="rounded-xl border-2 border-[#191F28] dark:border-blue-500/60 bg-[#F8FAFC] dark:bg-slate-900 p-2.5 space-y-2">
            <label className="block text-[11px] font-extrabold text-[#191F28] dark:text-slate-200">
              전시 모델코드 입력 → 통합앱 AI 실사 검색 & 자동 누끼
            </label>
            <div className="flex gap-1.5 relative">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#8B95A1] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={spec.display.modelCode}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSpec((p) => ({ ...p, display: { ...p.display, modelCode: v } }));
                    setModelQuery(v);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setModelQuery('');
                      void handleFetchSingleOrDisplayAiCutout('display');
                    }
                  }}
                  placeholder="예: AF90H19D24GRS, Z490MEEF11"
                  className="w-full h-9 pl-8 pr-2.5 rounded-lg border border-[#D1D6DB] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-black uppercase"
                />
              </div>
              <button
                type="button"
                disabled={isDisplayAiBusy}
                onClick={() => {
                  setModelQuery('');
                  void handleFetchSingleOrDisplayAiCutout('display');
                }}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#1B64DA] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black shrink-0 cursor-pointer"
              >
                {isDisplayAiBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{isDisplayAiBusy ? '누끼중...' : 'AI 실사 누끼'}</span>
              </button>

              {searchHits.length > 0 && (
                <div className="absolute inset-x-0 top-10 z-40 rounded-xl border-2 border-[#191F28] bg-white dark:bg-slate-900 shadow-xl max-h-52 overflow-y-auto">
                  {searchHits.map((hit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void applyCatalogToActiveMode(hit)}
                      className="w-full px-3 py-2 text-left border-b border-[#E5E8EB] hover:bg-[#F2F4F6] flex justify-between items-center text-xs cursor-pointer"
                    >
                      <span className="font-black truncate">
                        {hit.m} <small className="font-normal text-[#6B7684]">({hit.b} {hit.c})</small>
                      </span>
                      <span className="font-black text-[#E60012]">{hit.f ? `${hit.f}만` : '선택'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-[#D1D6DB] dark:border-slate-700 text-[11px] font-extrabold cursor-pointer">
                <Upload className="w-3 h-3 text-[#1B64DA]" />
                <span>전시 사진 올리기(자동 누끼)</span>
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const cut = await cutoutUploadedFile(f);
                      setSpec((p) => ({ ...p, display: { ...p.display, customImg: cut.dataUrl } }));
                      notify('전시 사진의 배경을 투명하게 제거했습니다.');
                    } catch {
                      notify('사진을 불러오지 못했습니다.');
                    }
                    e.target.value = '';
                  }}
                />
              </label>

              {spec.display.customImg ? (
                <button
                  type="button"
                  onClick={() =>
                    setSpec((p) => ({ ...p, display: { ...p.display, customImg: '' } }))
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8B95A1] hover:text-[#E60012] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>실사 지우기</span>
                </button>
              ) : (
                <span className="text-[10.5px] font-semibold text-[#6B7684]">Ctrl+V 붙여넣기 지원</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">브랜드 · 품목명</label>
              <input
                type="text"
                value={spec.display.brandCat}
                placeholder="예: 삼성 · 무풍갤러리 에어컨"
                onChange={(e) =>
                  setSpec((p) => ({ ...p, display: { ...p.display, brandCat: e.target.value } }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">컨디션 등급 표기</label>
              <input
                type="text"
                value={spec.display.conditionGrade}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, conditionGrade: e.target.value },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">전시 배지 문구</label>
              <input
                type="text"
                value={spec.display.badgeText}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, display: { ...p.display, badgeText: e.target.value } }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">전시 타이틀</label>
              <input
                type="text"
                value={spec.display.headline}
                onChange={(e) =>
                  setSpec((p) => ({ ...p, display: { ...p.display, headline: e.target.value } }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#6B7684] mb-1">정상출고가 (만원)</label>
              <input
                type="text"
                inputMode="decimal"
                value={spec.display.listPrice}
                placeholder="예: 349"
                onChange={(e) =>
                  setSpec((p) => ({ ...p, display: { ...p.display, listPrice: e.target.value } }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#E60012] mb-1">진열특별가 (만원)</label>
              <input
                type="text"
                inputMode="decimal"
                value={spec.display.displayPrice}
                placeholder="예: 289"
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, displayPrice: e.target.value },
                  }))
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#E60012] bg-white dark:bg-slate-800 text-sm font-black text-[#E60012]"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E8EB] dark:border-slate-700 p-2.5 space-y-2">
            <label className="flex items-center justify-between text-xs font-extrabold cursor-pointer">
              <span>제휴카드 추가 적용 최종가 함께 표시</span>
              <input
                type="checkbox"
                checked={spec.display.showExtraCard}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, showExtraCard: e.target.checked },
                  }))
                }
                className="accent-[#E60012]"
              />
            </label>
            {spec.display.showExtraCard && (
              <input
                type="text"
                inputMode="decimal"
                value={spec.display.extraCardPrice}
                onChange={(e) =>
                  setSpec((p) => ({
                    ...p,
                    display: { ...p.display, extraCardPrice: e.target.value },
                  }))
                }
                placeholder="제휴혜택 최종가 (만원)"
                className="w-full h-8 px-2.5 rounded border border-[#D1D6DB] bg-white dark:bg-slate-800 text-xs font-black text-[#E60012]"
              />
            )}
          </div>
        </section>
      )}
    </aside>
  );
};
