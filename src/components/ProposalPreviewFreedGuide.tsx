import React from 'react';
import { Award, Gift, HeartHandshake, Info, Layers, ShieldCheck } from 'lucide-react';

// 매장 정책에 따라 한화리조트 연간 우대 박수를 간편 전환 (20 | 10)
const HANWHA_RESORT_ANNUAL_NIGHTS: 10 | 20 = 20;

const LIFE_CARE_SERVICES = [
  {
    title: '홈인테리어 (현대리바트)',
    desc: '주방·욕실·중문 등 현대리바트 맞춤형 공간 리모델링 패키지',
  },
  {
    title: '크루즈 · 해외여행',
    desc: '전문 인솔자 동행 해외 크루즈 및 프리미엄 여행 패키지',
  },
  {
    title: '웨딩 · 허니문 패키지',
    desc: '스튜디오·드레스·메이크업 맞춤 웨딩 및 허니문 지원',
  },
  {
    title: '결혼정보 (노블레스 수현)',
    desc: '노블레스 수현 제휴 1:1 전담 매칭 성혼 프로그램',
  },
  {
    title: '수연 서비스 (칠순 · 리마인드)',
    desc: '부모님 환갑·칠순·팔순 상차림 및 리마인드 웨딩·가족사진',
  },
  {
    title: '골프 패키지',
    desc: '국내외 명문 골프장 라운딩·숙박 올인원 투어 패키지',
  },
  {
    title: '해외 어학연수 · 돌잔치',
    desc: '해외 명문 영어캠프·연수 또는 베이비파스텔 돌상·성장앨범',
  },
  {
    title: '장지 · 프리미엄 상조 의전',
    desc: '국가공인 장례지도사 의전 또는 봉안당·수목장 안심 설계',
  },
];

const MEMBERSHIP_BENEFITS = [
  {
    title: '한화리조트 무기명 회원가 우대',
    desc: `전국 한화리조트 비성수기 평일(일~목) 회원가 선착순 · 금요일/성수기 추첨(+1만원, 토요일 제외 / 5년간 연 ${HANWHA_RESORT_ANNUAL_NIGHTS}박)`,
  },
  {
    title: '리조트 워터파크 · 사우나 · 스키 할인',
    desc: '설악 워터피아·경주 뽀로로 아쿠아빌리지 40%, 직영 사우나 50%(최대 5인), 한화 평창 투숙 시 휘닉스 스키 30%(4인)',
  },
  {
    title: '종합 건강검진 우대 서비스',
    desc: 'KMI한국의학연구소 · 한국건강관리협회(메디체크) · 하나로의료재단 회원 우대가 (본인·직계가족 연 1회, 개인 한정)',
  },
  {
    title: '직영 쉴낙원 장례식장 빈소 할인',
    desc: '전국 웅진프리드라이프 직영 쉴낙원 장례식장(경기·오산동탄·인천·김포 등 15개소↑) 빈소 사용료 30% 할인',
  },
  {
    title: 'KTX · 공항 프라이빗 무브(MOVV) 우대',
    desc: '모빌리티 플랫폼 무브 제휴 KTX 할인 및 공항·병원·웨딩·골프 전용 쇼퍼 이동 서비스 회원 특별 할인',
  },
  {
    title: '홈케어 · 반려동물 라이프케어 우대',
    desc: '입주·이사청소 및 가전 크리닝 1:1 홈케어 우대, 프리미엄 반려동물 돌봄·장례 서비스 회원 우대',
  },
];

export const ProposalPreviewFreedGuide: React.FC<Record<string, any>> = ({
  activeTab,
  guideGeneralSummary,
  guideHiSummary,
  guideSheetRef,
  isGuideTab,
  representativePeriod,
  scale,
  useMobileFluid = false,
  sheetId = 'sheet-freed-guide',
}) => {
  const isSubGuide = activeTab === 'guide-sub';
  const totalAccounts = isSubGuide
    ? guideHiSummary?.totalAccounts || 0
    : guideGeneralSummary?.totalAccounts || 0;

  return (
    <>
      {isGuideTab && (
        <div
          id={sheetId}
          ref={guideSheetRef}
          style={
            useMobileFluid
              ? { width: '100%', minWidth: 0, height: 'auto', transform: 'none' }
              : {
                  width: '920px',
                  minWidth: '920px',
                  height: 'auto',
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }
          }
          className={`print-sheet shrink-0 bg-white dark:bg-[#131C2E] rounded-2xl shadow-[0_2px_12px_rgba(17,24,39,0.06)] border border-[#D1D5DB] dark:border-slate-700/80 border-t-[4px] border-t-[#111827] dark:border-t-blue-500 overflow-hidden flex flex-col p-3.5 sm:p-6 space-y-3.5 sm:space-y-4 text-[#111827] dark:text-slate-100 ${
            useMobileFluid ? 'mobile-fluid-sheet' : ''
          }`}
        >
          {/* 1층: 공식 마스트헤드 + 4칸 핵심 수치 요약 (폴드 커버 320px~PC 완벽 대응) */}
          <div className="space-y-3 shrink-0">
            <div className="border-b-2 border-[#111827] dark:border-slate-700 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span className="px-2 py-0.5 rounded bg-[#111827] text-white text-[10.5px] font-black tracking-wider shrink-0">
                    LOTTE HIMART
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>웅진프리드라이프 제휴 결합 공식 안내서</span>
                  </span>
                </div>
                <h1 className="text-lg sm:text-2xl font-black tracking-tight text-[#111827] dark:text-white break-keep leading-tight">
                  {isSubGuide
                    ? '웅진프리드라이프 Hi구독 플러스 안내서'
                    : '웅진프리드라이프 하이프리드 안내서'}
                </h1>
              </div>
              <div className="sm:text-right shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-slate-800 text-white text-[11.5px] sm:text-xs font-extrabold tracking-tight break-keep">
                  {isSubGuide
                    ? `${
                        guideHiSummary.activePlans
                          .map((p: any) => `${p.plan.name} (${p.count}구좌)`)
                          .join(' + ') || 'Hi구독 플러스 108 (1구좌 기준)'
                      } · 총 ${guideHiSummary.totalAccounts}구좌`
                    : `${
                        guideGeneralSummary.activePlans
                          .map((p: any) => `${p.name} (${p.count}건)`)
                          .join(' + ') || '하이프리드 150 (1건 기준)'
                      } · 총 ${guideGeneralSummary.totalAccounts}건`}
                </span>
              </div>
            </div>

            {isSubGuide ? (
              <div
                className={`grid mobile-keep-grid ${
                  useMobileFluid
                    ? 'grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4'
                    : 'grid-cols-4'
                } gap-2.5 items-stretch`}
              >
                <div className="min-w-0 bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#BFDBFE] dark:border-blue-800 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 tracking-tight break-keep">
                    ① 가전 구독 총 지원금 (별도 입금)
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                    {guideHiSummary.totalHiPlusSupport.toLocaleString()}원
                  </div>
                  <div className="text-[11px] font-semibold text-[#374151] dark:text-slate-300 mt-1 leading-snug tracking-tight break-keep tabular-nums">
                    가전 구독료 지원 월 -{guideHiSummary.monthlyHiPlusSupport.toLocaleString()}원 × {representativePeriod}개월
                  </div>
                </div>

                <div className="min-w-0 bg-[#F8FAFC] dark:bg-slate-800/80 border-2 border-[#111827] dark:border-slate-500 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#111827] dark:text-white tracking-tight break-keep">
                    ② 프리드 정액 납입금 (1~90회)
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.35rem)] font-black text-[#111827] dark:text-white mt-1 font-mono tabular-nums break-keep tracking-tight">
                    월 {guideHiSummary.totalMonthlyDeposit.toLocaleString()}원
                  </div>
                  <div className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 mt-1 leading-snug tracking-tight break-keep">
                    별도 정액 납입 · 카드 전월실적 자동 포함
                  </div>
                </div>

                <div className="min-w-0 bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#374151] dark:text-slate-300 tracking-tight break-keep">
                    ③ 무납입 거치 기간 (91~120회)
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#111827] dark:text-white mt-1 font-mono tabular-nums break-keep tracking-tight">
                    30개월 월 0원
                  </div>
                  <div className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 mt-1 leading-snug tracking-tight break-keep">
                    90회(7년 6개월) 납입 완료 후 추가 납입 없음
                  </div>
                </div>

                <div className="min-w-0 bg-[#F0FDFA] dark:bg-teal-950/40 border border-[#99F6E4] dark:border-teal-700 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#0F766E] dark:text-teal-300 tracking-tight break-keep">
                    ④ 120개월 만기 100% 환급 원금
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#0F766E] dark:text-teal-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                    {guideHiSummary.totalMaturityRefund.toLocaleString()}원
                  </div>
                  <div className="text-[11px] font-bold text-[#0F766E] dark:text-teal-400 mt-1 leading-snug tracking-tight break-keep">
                    미이용 시 납입하신 원금 100% 전액 환급
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={`grid mobile-keep-grid ${
                  useMobileFluid
                    ? 'grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4'
                    : 'grid-cols-4'
                } gap-2.5 items-stretch`}
              >
                <div className="min-w-0 bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#BFDBFE] dark:border-blue-800 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#1D4ED8] dark:text-blue-300 tracking-tight break-keep">
                    ① 가전 구매 총 지원금
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                    {guideGeneralSummary.totalSupport.toLocaleString()}원
                  </div>
                  <div className="text-[11px] font-semibold text-[#374151] dark:text-slate-300 mt-1 leading-snug tracking-tight break-keep">
                    제휴카드 35개월 할부 선결제분 지원
                  </div>
                </div>

                <div className="min-w-0 bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#374151] dark:text-slate-300 tracking-tight break-keep">
                    ② 35개월 할부 매월 상쇄액
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                    월 {guideGeneralSummary.monthlyInstallment35.toLocaleString()}원
                  </div>
                  <div className="text-[11px] font-semibold text-[#4B5563] dark:text-slate-400 mt-1 leading-snug tracking-tight break-keep">
                    할부 이자 포함 매월 100% 청구 상쇄
                  </div>
                </div>

                <div className="min-w-0 bg-[#F8FAFC] dark:bg-slate-800/80 border-2 border-[#111827] dark:border-slate-500 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#111827] dark:text-white tracking-tight break-keep">
                    ③ 상조 정액 납입금 (1~150회)
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#111827] dark:text-white mt-1 font-mono tabular-nums break-keep tracking-tight">
                    월 {guideGeneralSummary.totalMonthlyDeposit.toLocaleString()}원
                  </div>
                  <div className="text-[10.5px] font-semibold text-[#4B5563] dark:text-slate-400 mt-1 leading-snug tracking-tight break-keep">
                    1~150회 별도 정기 납입 (거치 없음 · 150회 만기)
                  </div>
                </div>

                <div className="min-w-0 bg-[#F0FDFA] dark:bg-teal-950/40 border border-[#99F6E4] dark:border-teal-700 rounded-xl p-3 flex flex-col justify-between">
                  <div className="text-[11px] font-extrabold text-[#0F766E] dark:text-teal-300 tracking-tight break-keep">
                    ④ 150회 만기 100% 환급 원금
                  </div>
                  <div className="text-[clamp(1.05rem,4vw,1.3rem)] font-black text-[#0F766E] dark:text-teal-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                    {guideGeneralSummary.totalMaturityRefund.toLocaleString()}원
                  </div>
                  <div className="text-[11px] font-bold text-[#0F766E] dark:text-teal-400 mt-1 leading-snug tracking-tight break-keep">
                    미이용 시 납입하신 원금 100% 전액 환급
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2층: 가전 지원금과 프리드 정액 납입금을 혼동 없이 분리한 진행 구조 */}
          <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#D1D5DB] dark:border-slate-700 rounded-2xl p-3.5 sm:p-4 space-y-2.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between border-b border-[#E5E7EB] dark:border-slate-700 pb-2 gap-2">
              <span className="text-xs sm:text-[13px] font-black text-[#111827] dark:text-white flex items-center gap-1.5 tracking-tight break-keep">
                <Award className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                <span>
                  {isSubGuide
                    ? '가전 구독 지원금 수령 & 프리드 원금 100% 환급 구조'
                    : '가전 할부 선지원 & 프리드 원금 100% 환급 구조'}
                </span>
              </span>
              <span className="text-[11px] font-bold text-[#4B5563] dark:text-slate-400">
                가전 지원 혜택과 상조 납입 원금이 각각 투명하게 운영됩니다
              </span>
            </div>

            {isSubGuide ? (
              <div
                className={`grid mobile-keep-grid ${
                  useMobileFluid ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-3'
                } gap-2.5 items-stretch`}
              >
                <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-[#BFDBFE] dark:border-blue-800 space-y-1">
                  <div className="text-xs font-black text-[#1D4ED8] dark:text-blue-300 tracking-tight">
                    가전 혜택 · 구독기간 매월 현금지원
                  </div>
                  <p className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug tracking-tight break-keep">
                    가전 구독 기간(<strong className="text-[#111827] dark:text-white">{representativePeriod}개월</strong>) 동안 하이마트 구독료 부담을 덜어드리는 가전 지원금{' '}
                    <strong className="text-[#1D4ED8] dark:text-blue-300 font-black font-mono tabular-nums">
                      월 {guideHiSummary.monthlyHiPlusSupport.toLocaleString()}원
                    </strong>
                    (총 {guideHiSummary.totalHiPlusSupport.toLocaleString()}원)이 고객 계좌로 별도 입금됩니다.
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-[#D1D5DB] dark:border-slate-700 space-y-1">
                  <div className="text-xs font-black text-[#111827] dark:text-white tracking-tight">
                    프리드 납입 · 90회 정액 납입 후 30개월 0원
                  </div>
                  <p className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug tracking-tight break-keep">
                    상조·라이프케어 부금은 1~90회차까지 정액{' '}
                    <strong className="text-[#111827] dark:text-white font-black font-mono tabular-nums">
                      월 {guideHiSummary.totalMonthlyDeposit.toLocaleString()}원
                    </strong>
                    씩 별도 납입하며, 90회 완납 후 91~120개월차(30개월)는 추가 납입 없이 <strong className="text-[#111827] dark:text-white">월 0원</strong>으로 거치됩니다.
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-[#99F6E4] dark:border-teal-700 space-y-1">
                  <div className="text-xs font-black text-[#0F766E] dark:text-teal-300 tracking-tight">
                    만기 보장 · 120개월 만기 원금 100% 환급
                  </div>
                  <p className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug tracking-tight break-keep">
                    상조나 전환 서비스를 이용하지 않고 120개월 만기 도래 후 해약 신청 시, 90회 동안 납입하신 원금{' '}
                    <strong className="text-[#0F766E] dark:text-teal-300 font-black font-mono tabular-nums">
                      {guideHiSummary.totalMaturityRefund.toLocaleString()}원 전액(100%)
                    </strong>
                    을 그대로 돌려받습니다.
                  </p>
                </div>
              </div>
            ) : (
              <div
                className={`grid mobile-keep-grid ${
                  useMobileFluid ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-3'
                } gap-2.5 items-stretch`}
              >
                <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-[#BFDBFE] dark:border-blue-800 space-y-1">
                  <div className="text-xs font-black text-[#1D4ED8] dark:text-blue-300 tracking-tight">
                    가전 혜택 · 35개월 할부 원리금 100% 상쇄
                  </div>
                  <p className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug tracking-tight break-keep">
                    가전 결제 금액 중 지원금{' '}
                    <strong className="text-[#1D4ED8] dark:text-blue-300 font-black font-mono tabular-nums">
                      {guideGeneralSummary.totalSupport.toLocaleString()}원
                    </strong>
                    (할부이자 포함 월 {guideGeneralSummary.monthlyInstallment35.toLocaleString()}원)을 35개월간 매월 상쇄해 매장 실결제 부담을 낮춥니다.
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-[#D1D5DB] dark:border-slate-700 space-y-1">
                  <div className="text-xs font-black text-[#111827] dark:text-white tracking-tight">
                    프리드 납입 · 1~150회 정액 부금 납입
                  </div>
                  <p className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug tracking-tight break-keep">
                    상조·라이프케어 부금은 거치기간 없이 1~150회(150개월) 동안 정액{' '}
                    <strong className="text-[#111827] dark:text-white font-black font-mono tabular-nums">
                      월 {guideGeneralSummary.totalMonthlyDeposit.toLocaleString()}원
                    </strong>
                    씩 별도로 투명하게 납입합니다.
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-[#99F6E4] dark:border-teal-700 space-y-1">
                  <div className="text-xs font-black text-[#0F766E] dark:text-teal-300 tracking-tight">
                    만기 보장 · 150회 만기 원금 100% 환급
                  </div>
                  <p className="text-[11.5px] font-medium text-[#374151] dark:text-slate-300 leading-snug tracking-tight break-keep">
                    상조나 전환 서비스를 이용하지 않고 150회 만기 완납 후 해약 신청 시, 납입하신 원금{' '}
                    <strong className="text-[#0F766E] dark:text-teal-300 font-black font-mono tabular-nums">
                      {guideGeneralSummary.totalMaturityRefund.toLocaleString()}원 전액(100%)
                    </strong>
                    을 그대로 환급받습니다.
                  </p>
                </div>
              </div>
            )}

            {/* 다구좌 쪼개 쓰기 안내 배너 */}
            {totalAccounts >= 2 && (
              <div className="rounded-xl bg-[#EFF6FF]/80 dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#111827] dark:text-slate-100 leading-snug break-keep">
                <Layers className="w-4 h-4 text-[#1D4ED8] dark:text-blue-300 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-extrabold text-[#1D4ED8] dark:text-blue-300">
                    다구좌({totalAccounts}구좌) 분리 가입의 장점:
                  </strong>{' '}
                  큰 통장 1개와 달리 여러 구좌로 나누어 두시면 웨딩·크루즈·인테리어·골프 등 가족 행사가 생길 때{' '}
                  <strong>필요한 만큼 1구좌씩 꺼내 전환해 쓰시고, 사용하지 않은 나머지 구좌는 만기 시 원금 100%로 각각 환급</strong>받으실 수 있습니다.
                </div>
              </div>
            )}
          </div>

          {/* 3층: 8대 라이프케어 전환 서비스 & 가입 즉시 멤버십 우대 6종 */}
          <div
            className={`grid mobile-keep-grid ${
              useMobileFluid ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-2'
            } gap-3.5 items-stretch shrink-0`}
          >
            <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#D1D5DB] dark:border-slate-700 rounded-2xl p-3.5 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#E5E7EB] dark:border-slate-700 pb-2 mb-2.5">
                <span className="text-xs font-black text-[#111827] dark:text-white flex items-center gap-1.5 tracking-tight">
                  <HeartHandshake className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                  <span>구좌별 자유 전환 · 8대 라이프케어 서비스</span>
                </span>
                <span className="text-[10.5px] font-semibold text-[#4B5563] dark:text-slate-400 tracking-tight">
                  장례 대신 원하는 시점에 전환 가능
                </span>
              </div>

              <div
                className={`grid mobile-keep-grid ${
                  useMobileFluid ? 'grid-cols-1 min-[420px]:grid-cols-2' : 'grid-cols-2'
                } gap-2 flex-1 content-between`}
              >
                {LIFE_CARE_SERVICES.map((svc) => (
                  <div
                    key={svc.title}
                    className="bg-white dark:bg-slate-900 rounded-xl px-2.5 py-2 border border-[#E5E7EB] dark:border-slate-700 flex flex-col justify-center"
                  >
                    <div className="text-[11.5px] font-extrabold text-[#111827] dark:text-white leading-tight tracking-tight break-keep">
                      {svc.title}
                    </div>
                    <div className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-300 mt-0.5 leading-snug tracking-tight break-keep">
                      {svc.desc}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[10px] font-medium text-[#4B5563] dark:text-slate-400 leading-snug tracking-tight break-keep mt-2.5 pt-2 border-t border-[#E5E7EB] dark:border-slate-700">
                ※ 기본 상조 미이용 시 전환 가능하며, 가입 상품 및 이용 시점에 따라 전환 품목이 일부 상이할 수 있습니다(이용 시 잔여 부금 정산 기준 적용).
              </p>
            </div>

            <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#D1D5DB] dark:border-slate-700 rounded-2xl p-3.5 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#E5E7EB] dark:border-slate-700 pb-2 mb-2.5">
                <span className="text-xs font-black text-[#111827] dark:text-white flex items-center gap-1.5 tracking-tight">
                  <Gift className="w-4 h-4 text-[#0F766E] dark:text-teal-400 shrink-0" />
                  <span>가입 즉시 누리는 멤버십 우대 6종</span>
                </span>
                <span className="text-[10px] font-semibold text-[#4B5563] dark:text-slate-400 tracking-tight">
                  만기 원금 환급과 별개로 유지 기간 중 이용
                </span>
              </div>

              <div className="space-y-1.5 flex-1 flex flex-col justify-between">
                {MEMBERSHIP_BENEFITS.map((bf) => (
                  <div
                    key={bf.title}
                    className="bg-white dark:bg-slate-900 rounded-xl px-2.5 py-1.5 border border-[#E5E7EB] dark:border-slate-700"
                  >
                    <div className="text-[11.5px] font-extrabold text-[#111827] dark:text-white leading-tight tracking-tight break-keep">
                      {bf.title}
                    </div>
                    <p className="text-[10.5px] font-medium text-[#4B5563] dark:text-slate-300 mt-0.5 leading-snug tracking-tight break-keep">
                      {bf.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4층: 차분하고 명확한 표준 약관·보증 고지 (과도한 검정·적색 경고 배색 제거, 법적 문구 100% 보존) */}
          <div className="bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 rounded-2xl px-3.5 sm:px-5 py-3.5 text-[10.5px] sm:text-[11px] space-y-1.5 shrink-0 tracking-tight break-keep text-[#374151] dark:text-slate-300">
            <div className="font-black text-[#111827] dark:text-white flex items-center justify-between gap-2 flex-wrap text-xs pb-1.5 border-b border-[#E5E7EB] dark:border-slate-700">
              <span className="flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                <span>만기 100% 환급 조건 · 중도 해지 유의사항 · 제1금융권 지급보증 안내</span>
              </span>
              <span className="text-[10.5px] font-bold text-[#0F766E] dark:text-teal-300">
                제1금융권 8개 은행 선수금 지급보증 체결
              </span>
            </div>
            <div className="leading-relaxed">
              1. <strong className="text-[#111827] dark:text-white">만기 시 100% 환급 조건:</strong> 지정된 만기 시점(Hi구독 플러스: 1~90회 납입 + 30개월 무납입 거치 후 총 120개월 만기 / 일반 하이프리드: 거치기간 없이 1~150회[150개월] 납입 완료 시 만기) 도래 후 해약 신청 시 납입 원금 전액(100%)을 환급합니다. (단, 상조·전환 서비스 미이용 시 환급 대상이며, 서비스 이용 시 환급 대상 제외)
            </div>
            <div className="leading-relaxed">
              2. <strong className="text-[#111827] dark:text-white">중도 해지 시 유의사항:</strong> 만기 전 중도 해지하거나 월 부금이 3회 이상 연체될 경우 가전 지원금 지급이 즉시 중단·환수되며 잔여 할부금 및 구독료는 고객 본인 부담으로 전환됩니다. 만기 전 해지 시 해약환급금은 공정거래위원회 &apos;선불식 할부계약의 해제에 따른 해약환급금 산정기준 고시&apos;에 따라 납입 원금보다 적거나 없을 수 있습니다.
              {!isSubGuide && (
                <span className="font-semibold text-[#111827] dark:text-slate-200">
                  {' '}
                  (하이마트 제휴카드 결제 및 1~35회차 자동이체 유지 필수)
                </span>
              )}
            </div>
            <div className="leading-relaxed">
              3. <strong className="text-[#0F766E] dark:text-teal-300">상품 성격 및 소비자피해보상 지급보증:</strong> 본 상품은 예·적금이나 보험 등 금융상품이 아닌 웅진프리드라이프의 선불식 할부거래(상조·라이프케어) 상품이며, 할부거래에 관한 법률 제27조에 의거해 고객 납입금(선수금)의 50%에 대하여 제1금융권(우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행) 지급보증·예치 계약을 체결해 안전하게 보전합니다.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
