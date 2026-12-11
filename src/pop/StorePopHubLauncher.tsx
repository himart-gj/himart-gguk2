import React from 'react';
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Compass,
  FolderOpen,
  Layers,
  LayoutGrid,
  Scissors,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  ISP30_12_CORNER_PRESETS,
  Isp30CornerPreset,
  STORE_POP_HUB_MENUS,
  StorePopHubMenuId,
  StorePopHubMenuMeta,
} from './storePopIspConfig';
import {
  POP_INTERIOR_MOOD_OPTIONS,
  PopInteriorMood,
} from './storePopPaletteAndTypo';

export interface StorePopHubLauncherProps {
  branchName: string;
  selectedMood: PopInteriorMood;
  queueCount: number;
  onChangeMood: (mood: PopInteriorMood) => void;
  onSelectHubMenu: (menuId: StorePopHubMenuId) => void;
  onSelectIsp12Preset: (preset: Isp30CornerPreset) => void;
  onResumeCurrentEditor: () => void;
  onSwitchPopType: () => void;
}

const HubMenuMiniSchematic: React.FC<{ id: StorePopHubMenuId; mood: PopInteriorMood }> = ({
  id,
  mood,
}) => {
  const isStone = mood === 'stone';
  const isImpact = mood === 'impact';
  const canvasBg = isStone ? '#151923' : isImpact ? '#FFF5F6' : '#FAF8F4';
  const headBg = isStone ? '#0C0E14' : isImpact ? '#D90429' : '#1E3A31';
  const cardBg = isStone ? '#212736' : '#FFFFFF';
  const acc = isStone ? '#FACC15' : isImpact ? '#D90429' : '#C81E32';
  const gold = isStone ? '#D4A84B' : '#B45309';

  if (id === 'showcase') {
    return (
      <svg viewBox="0 0 220 116" className="w-full h-28 rounded-xl border border-black/10 dark:border-white/10">
        <rect width="220" height="116" rx="10" fill={canvasBg} />
        <rect x="14" y="10" width="90" height="96" rx="7" fill={cardBg} stroke={gold} strokeWidth="1.5" />
        <rect x="20" y="16" width="78" height="18" rx="4" fill={headBg} />
        <rect x="30" y="40" width="58" height="34" rx="4" fill={isStone ? '#111827' : '#E2E8F0'} />
        <rect x="20" y="80" width="78" height="20" rx="4" fill={headBg} />
        <text x="88" y="94" textAnchor="end" fill={acc} fontSize="11" fontWeight="900">429만</text>

        <rect x="114" y="10" width="92" height="96" rx="7" fill={cardBg} stroke={gold} strokeWidth="1.5" />
        <rect x="120" y="16" width="80" height="18" rx="4" fill={headBg} />
        <rect x="124" y="42" width="32" height="32" rx="4" fill={isStone ? '#334155' : '#CBD5E1'} />
        <circle cx="180" cy="58" r="16" fill={headBg} stroke="#FACC15" strokeWidth="1.5" />
        <text x="180" y="61" textAnchor="middle" fill="#FACC15" fontSize="8.5" fontWeight="900">+0원</text>
        <rect x="120" y="80" width="80" height="20" rx="4" fill={headBg} />
        <text x="194" y="94" textAnchor="end" fill="#FACC15" fontSize="10" fontWeight="900">월 3.9만</text>
      </svg>
    );
  }

  if (id === 'dock_hand') {
    return (
      <svg viewBox="0 0 220 116" className="w-full h-28 rounded-xl border border-black/10 dark:border-white/10">
        <rect width="220" height="116" rx="10" fill={canvasBg} />
        <rect x="14" y="10" width="90" height="96" rx="7" fill={cardBg} stroke={gold} strokeWidth="1.5" />
        <rect x="20" y="16" width="78" height="14" rx="3" fill={headBg} />
        <rect x="20" y="35" width="78" height="40" rx="4" fill={isStone ? '#0F172A' : '#F8FAFC'} stroke={gold} strokeWidth="1" />
        <text x="90" y="61" textAnchor="end" fill={acc} fontSize="12" fontWeight="900">429만원</text>
        <rect x="20" y="80" width="78" height="19" rx="4" fill={gold} />
        <text x="59" y="93" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">올케어 50,000원</text>

        <rect x="114" y="10" width="92" height="96" rx="7" fill={headBg} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={122 + i * 19} y="18" width="16" height="17" rx="3" fill="#FFFFFF" />
            <text x={130 + i * 19} y="30" textAnchor="middle" fill={headBg} fontSize="9.5" fontWeight="900">
              {['단', '독', '특', '가'][i]}
            </text>
          </g>
        ))}
        <rect x="120" y="40" width="80" height="60" rx="5" fill="#FFFFFF" />
        <text x="160" y="56" textAnchor="middle" fill="#64748B" fontSize="8.5" fontWeight="700">5,400,000 ↘</text>
        <text x="160" y="82" textAnchor="middle" fill="#DC2626" fontSize="14" fontWeight="900">4,290,000</text>
      </svg>
    );
  }

  if (id === 'compare_best3') {
    return (
      <svg viewBox="0 0 220 116" className="w-full h-28 rounded-xl border border-black/10 dark:border-white/10">
        <rect width="220" height="116" rx="10" fill={canvasBg} />
        <rect x="12" y="10" width="196" height="18" rx="4" fill={headBg} />
        <text x="110" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">BEST 3 스펙 · 추천 한눈 비교</text>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect
              x={12 + i * 67}
              y="33"
              width="62"
              height="52"
              rx="5"
              fill={cardBg}
              stroke={i === 0 ? '#EAB308' : '#94A3B8'}
              strokeWidth={i === 0 ? '1.8' : '1'}
            />
            <rect x={17 + i * 67} y="38" width="28" height="11" rx="5" fill={i === 0 ? '#EAB308' : headBg} />
            <text x={31 + i * 67} y="46" textAnchor="middle" fill={i === 0 ? '#111827' : '#FFFFFF'} fontSize="7.5" fontWeight="900">
              {i + 1}위
            </text>
            <line x1={17 + i * 67} y1="57" x2={69 + i * 67} y2="57" stroke="#CBD5E1" strokeWidth="1" />
            <line x1={17 + i * 67} y1="67" x2={69 + i * 67} y2="67" stroke="#CBD5E1" strokeWidth="1" />
            <line x1={17 + i * 67} y1="77" x2={69 + i * 67} y2="77" stroke="#CBD5E1" strokeWidth="1" />
            <rect x={12 + i * 67} y="89" width="62" height="17" rx="4" fill={headBg} />
          </g>
        ))}
      </svg>
    );
  }

  if (id === 'edge_cutting') {
    return (
      <svg viewBox="0 0 220 116" className="w-full h-28 rounded-xl border border-black/10 dark:border-white/10">
        <rect width="220" height="116" rx="10" fill="#FFFFFF" />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const x = 14 + col * 66;
          const y = 11 + row * 49;
          const ring = i === 0 ? '#D4A84B' : i === 1 ? '#94A3B8' : i === 2 ? '#C27849' : headBg;
          return (
            <g key={i}>
              <rect x={x} y={y} width="60" height="44" rx="8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 2" />
              <rect x={x + 4} y={y + 4} width="52" height="27" rx="6" fill={canvasBg} stroke={ring} strokeWidth="1.8" />
              <text x={x + 30} y={y + 21} textAnchor="middle" fill={acc} fontSize="9.5" fontWeight="900">
                {i < 3 ? `판매 ${i + 1}위` : i === 3 ? '강력추천' : i === 4 ? '58cm' : '1인가구'}
              </text>
              <rect x={x + 4} y={y + 33} width="52" height="7" rx="2" fill="#E2E8F0" />
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 116" className="w-full h-28 rounded-xl border border-black/10 dark:border-white/10">
      <rect width="220" height="116" rx="10" fill={canvasBg} />
      <rect x="12" y="10" width="94" height="96" rx="7" fill={cardBg} stroke={gold} strokeWidth="1.5" />
      <rect x="18" y="16" width="82" height="15" rx="3" fill={headBg} />
      <text x="59" y="26" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900">슬림수전 · 무타공</text>
      <rect x="18" y="36" width="38" height="36" rx="4" fill="#FEE2E2" />
      <rect x="62" y="36" width="38" height="36" rx="4" fill="#DCFCE7" />
      <text x="59" y="92" textAnchor="middle" fill={acc} fontSize="11" fontWeight="900">99,000원</text>

      <rect x="114" y="10" width="94" height="96" rx="7" fill={cardBg} stroke="#10B981" strokeWidth="1.5" />
      <rect x="120" y="16" width="56" height="14" rx="7" fill="#10B981" />
      <text x="148" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="900">LIVE 체험존</text>
      <text x="161" y="54" textAnchor="middle" fill={isStone ? '#F8FAFC' : '#0F172A'} fontSize="10" fontWeight="900">직접 만져보세요</text>
      <rect x="120" y="74" width="82" height="24" rx="5" fill={headBg} />
      <text x="161" y="89" textAnchor="middle" fill="#FDE047" fontSize="8.5" fontWeight="900">1F ↔ 2F 동선</text>
    </svg>
  );
};

export const StorePopHubLauncher: React.FC<StorePopHubLauncherProps> = ({
  branchName,
  selectedMood,
  queueCount,
  onChangeMood,
  onSelectHubMenu,
  onSelectIsp12Preset,
  onResumeCurrentEditor,
  onSwitchPopType,
}) => {
  const renderMenuIcon = (id: StorePopHubMenuId) => {
    const cls = 'w-5 h-5';
    if (id === 'showcase') return <Layers className={cls} />;
    if (id === 'dock_hand') return <Tag className={cls} />;
    if (id === 'compare_best3') return <LayoutGrid className={cls} />;
    if (id === 'edge_cutting') return <Scissors className={cls} />;
    return <Compass className={cls} />;
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] dark:bg-[#0B1120] text-[#191F28] dark:text-slate-100 pb-14">
      {/* 상단 헤더 */}
      <header
        style={{ top: 'var(--app-header-h, 0px)' }}
        className="sticky z-30 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-b border-[#E5E8EB] dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-[#E60012] text-white text-[11px] font-black tracking-wider">
              SIGNATURE POP 3.0
            </span>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight">
                매장 시그니처 POP — 5대 대표 메뉴 선택
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {queueCount > 0 && (
              <button
                type="button"
                onClick={onResumeCurrentEditor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#191F28] dark:bg-blue-600 text-white text-xs font-extrabold cursor-pointer shadow-xs"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>작업 중 편집기 · 보관함 ({queueCount}건)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchPopType}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-500/15 text-[#E60012] dark:text-rose-300 border border-[#FECDD3] dark:border-rose-500/30 text-xs font-extrabold cursor-pointer"
            >
              <span>구독 POP · 매장 POP 전환</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-7">
        {/* 인테리어 무드 선택 & 매장 안내 배너 */}
        <section className="rounded-3xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#E60012] dark:text-rose-300">
              <Building2 className="w-4 h-4" />
              <span>롯데하이마트 {branchName} 맞춤 비주얼 시스템 · 총 21종 디자이너 시안</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              어떤 매장 연출물을 제작하시겠어요?
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#4E5968] dark:text-slate-400">
              아래 5가지 대표 메뉴 중 하나를 클릭하면 전용 입력칸과 실시간 디자인·계산기 편집 화면으로 바로 들어갑니다.
            </p>
          </div>

          {/* 3대 매장 벽면·집기 인테리어 무드 선선택 */}
          <div className="bg-[#F8FAFC] dark:bg-slate-900/90 p-2.5 rounded-2xl border border-[#E5E8EB] dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-1.5 px-1 mb-1.5 text-[11px] font-black text-[#6B7684] dark:text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-[#E60012]" />
              <span>부착할 코너 인테리어 기본 색감 무드</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {POP_INTERIOR_MOOD_OPTIONS.map((m) => {
                const active = selectedMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeMood(m.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-black transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#191F28] dark:bg-blue-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-[#4E5968] dark:text-slate-300 border border-[#E5E8EB] dark:border-slate-700 hover:border-[#191F28]'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5대 대표 메뉴 카드 그리드 */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STORE_POP_HUB_MENUS.map((menu: StorePopHubMenuMeta) => (
            <button
              key={menu.id}
              type="button"
              onClick={() => onSelectHubMenu(menu.id)}
              className="group rounded-3xl bg-white dark:bg-[#131C2E] border-2 border-[#E5E8EB] dark:border-slate-800 hover:border-[#E60012] dark:hover:border-rose-500 p-5 text-left flex flex-col justify-between gap-4 shadow-xs hover:shadow-xl transition-all cursor-pointer"
            >
              <div className="space-y-3.5">
                {/* 카드 상단 배지 */}
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-9 h-9 rounded-xl bg-[#191F28] dark:bg-slate-800 group-hover:bg-[#E60012] text-white flex items-center justify-center transition-colors">
                      {renderMenuIcon(menu.id)}
                    </span>
                    <span className="font-mono text-xs font-black text-[#8B95A1]">
                      MENU {menu.num}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#FFF1F2] dark:bg-rose-500/20 text-[#E60012] dark:text-rose-300 text-xs font-black">
                    {menu.variantCountLabel}
                  </span>
                </div>

                {/* 미니 스키매틱 프리뷰 */}
                <HubMenuMiniSchematic id={menu.id} mood={selectedMood} />

                {/* 타이틀 & 설명 */}
                <div>
                  <div className="text-[11px] font-extrabold text-[#1B64DA] dark:text-blue-400">
                    {menu.badge}
                  </div>
                  <h3 className="text-lg font-black tracking-tight text-[#191F28] dark:text-white mt-0.5">
                    {menu.title}
                  </h3>
                  <p className="text-xs font-bold text-[#333D4B] dark:text-slate-300 mt-1 leading-snug break-keep">
                    {menu.subtitle}
                  </p>
                  <p className="text-[11.5px] font-medium text-[#6B7684] dark:text-slate-400 mt-1.5 leading-relaxed break-keep">
                    {menu.desc}
                  </p>
                </div>

                {/* 핵심 포함 시안 체크 */}
                <div className="space-y-1 pt-1">
                  {menu.highlights.map((hl, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-1.5 text-[11.5px] font-bold text-[#4E5968] dark:text-slate-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                      <span className="break-keep">{hl}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 하단 액션 바 */}
              <div className="pt-3 border-t border-[#E5E8EB] dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#6B7684] dark:text-slate-400">
                  권장 규격: {menu.defaultFormat}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-black text-[#E60012] dark:text-rose-400 group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                  <span>선택 후 제작</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </section>

        {/* 본사 ISP 3.0 필수 촬영 12코너 원클릭 프리셋 바 */}
        <section className="rounded-3xl bg-white dark:bg-[#131C2E] border border-[#E5E8EB] dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#1B64DA] dark:text-blue-400">
                <Camera className="w-4 h-4" />
                <span>ISP 3.0 지점 제출 사진 12컷 원클릭 세팅</span>
              </div>
              <h3 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                코너를 누르면 해당 위치에 꼭 맞는 메뉴·규격·예시 문구가 즉시 세팅됩니다
              </h3>
            </div>
            <span className="text-xs font-bold text-[#6B7684] dark:text-slate-400">
              공통 촬영 원칙: 글자가 읽히는 정면 거리 + 실물 상품·가격표 동시 포함
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {ISP30_12_CORNER_PRESETS.map((pr) => (
              <button
                key={pr.no}
                type="button"
                onClick={() => onSelectIsp12Preset(pr)}
                className="rounded-2xl border border-[#E5E8EB] dark:border-slate-800 hover:border-[#1B64DA] bg-[#F8FAFC] dark:bg-slate-900/70 hover:bg-[#EFF6FF]/60 dark:hover:bg-blue-500/15 p-3 text-left transition cursor-pointer flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black text-[#1B64DA] dark:text-blue-300">
                    {pr.circleNum} {pr.cornerName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-[10px] font-extrabold text-[#4E5968] dark:text-slate-300">
                    시안 {pr.variant}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-[#191F28] dark:text-white leading-snug break-keep">
                  {pr.shotTitle}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default StorePopHubLauncher;
