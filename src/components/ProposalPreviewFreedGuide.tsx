import React from 'react';

const HANWHA_RESORT_ANNUAL_NIGHTS: 10 | 20 = 20;

const LIFE_CARE_SERVICES = [
  { title: '홈인테리어 (현대리바트)', desc: '주방·욕실·중문 맞춤 시공' },
  { title: '크루즈 · 해외여행', desc: '인솔자 동행 럭셔리 크루즈' },
  { title: '웨딩 · 허니문', desc: '스·드·메 원스톱 웨딩 설계' },
  { title: '골프 투어', desc: '국내외 명문 라운딩·숙박' },
  { title: '수연 (칠순·리마인드)', desc: '생신연·가족 기념 화보' },
  { title: '어학연수 · 돌잔치', desc: '해외 영어캠프·돌파티' },
  { title: '결혼정보 (노블레스 수현)', desc: '1:1 전담 성혼 매칭' },
  { title: '프리미엄 상조 · 장지', desc: '국가공인 의전·봉안당 설계' },
];

const MEMBERSHIP_BENEFITS = [
  {
    title: '한화리조트 회원가:',
    desc: `5년간 연 ${HANWHA_RESORT_ANNUAL_NIGHTS}박 회원가 + 워터피아·아쿠아빌리지 40% 할인`,
  },
  {
    title: '종합 건강검진 우대:',
    desc: 'KMI · 한국건강관리협회 · 하나로의료재단 본인·직계가족 우대 (연 1회)',
  },
  {
    title: '직영 쉴낙원 우대:',
    desc: '전국 웅진프리드라이프 직영 쉴낙원(15개소↑) 빈소 사용료 30% 할인',
  },
  {
    title: '생활 밀착 멤버십:',
    desc: 'KTX·공항 무브(MOVV) 이동, 입주·가전 홈케어 청소, 펫 돌봄 우대',
  },
];

export const ProposalPreviewFreedGuide: React.FC<Record<string, any>> = ({
  activeTab,
  guideGeneralSummary,
  guideHiSummary,
  guideSheetRef,
  isGuideTab,
  isPrinting = false,
  isWoongjinPlanMode = false,
  representativePeriod,
  scale,
  useMobileFluid = false,
  sheetId = 'sheet-freed-guide',
}) => {
  const isSubGuide = activeTab === 'guide-sub' || isWoongjinPlanMode;
  const safePeriod = isWoongjinPlanMode
    ? 36
    : Number(representativePeriod) === 36
    ? 36
    : 60;
  const subComboLabel =
    guideHiSummary?.activePlans
      ?.map((p: any) => {
        const dispName = isWoongjinPlanMode
          ? String(p.plan.name || '').replace(/Hi구독\s*플러스/g, 'Hi웅진플랜')
          : p.plan.name;
        return `${dispName} × ${p.count}구좌`;
      })
      .join(' + ') ||
    (isWoongjinPlanMode ? 'Hi웅진플랜 108 × 1구좌' : 'Hi구독 플러스 108 × 1구좌');
  const genComboLabel =
    guideGeneralSummary?.activePlans
      ?.map((p: any) => `${p.name} × ${p.count}건`)
      .join(' + ') || '하이프리드 150 × 1건';

  return (
    <>
      {isGuideTab && (
        <div
          id={sheetId}
          ref={guideSheetRef}
          style={
            useMobileFluid || isPrinting
              ? { width: '100%', minWidth: 0, height: 'auto', transform: 'none' }
              : {
                  width: '920px',
                  minWidth: '920px',
                  height: 'auto',
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }
          }
          className={`@container print-sheet shrink-0 bg-white dark:bg-[#131C2E] rounded-2xl shadow-sm border border-[#D1D5DB] dark:border-slate-700 overflow-hidden flex flex-col p-3.5 sm:p-5 lg:p-7 space-y-4 sm:space-y-5 text-[#111827] dark:text-slate-100 ${
            useMobileFluid ? 'mobile-fluid-sheet' : ''
          }`}
        >
          {/* 헤더 */}
          <div className="border-b-2 border-[#111827] dark:border-slate-600 pb-3.5 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-2.5 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-black tracking-wider shrink-0">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300 break-keep">
                  {isWoongjinPlanMode
                    ? '웅진프리드라이프 × 롯데플랜 결합상품 (36개월)'
                    : isSubGuide
                    ? '웅진프리드라이프 × 하이마트 구독 결합상품'
                    : '웅진프리드라이프 × 하이마트 구매 결합상품'}
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-black text-[#111827] dark:text-white tracking-tight break-keep">
                {isWoongjinPlanMode
                  ? 'Hi웅진플랜 핵심 가이드'
                  : isSubGuide
                  ? 'Hi구독플러스 핵심 가이드'
                  : '하이프리드 핵심 가이드'}
              </h1>
            </div>
            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-slate-800 text-white text-xs font-extrabold font-mono tabular-nums break-keep max-w-full self-start @min-[580px]:self-auto">
              {isSubGuide
                ? `${subComboLabel} (총 ${guideHiSummary?.totalAccounts || 1}구좌)`
                : `${genComboLabel} (총 ${guideGeneralSummary?.totalAccounts || 1}건)`}
            </span>
          </div>

          {/* 1층: 핵심 숫자 4칸 요약 (폴드8 세로모드 2×2 · 가로/PC 1×4) */}
          {isSubGuide ? (
            <div className="grid mobile-keep-grid grid-cols-1 min-[360px]:grid-cols-2 @min-[580px]:grid-cols-4 gap-2.5 shrink-0">
              <div className="min-w-0 overflow-hidden rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/40 border border-[#93C5FD] dark:border-blue-800 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#1E40AF] dark:text-blue-300 break-keep">
                  {isWoongjinPlanMode ? '① 36개월 청구할인 총액' : '① 구독지원금 총액'}
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                  {(guideHiSummary?.totalHiPlusSupport || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] text-[#4B5563] dark:text-slate-300 mt-0.5 font-mono tabular-nums break-keep">
                  월 -{(guideHiSummary?.monthlyHiPlusSupport || 0).toLocaleString()}원 ×{' '}
                  {isWoongjinPlanMode ? '36개월' : `${safePeriod}개월`}
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ② 월 납입금 (1~90회)
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#111827] dark:text-white mt-1 font-mono tabular-nums break-keep tracking-tight">
                  월 {(guideHiSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] font-bold text-[#1D4ED8] dark:text-blue-300 mt-0.5 break-keep">
                  {isWoongjinPlanMode ? '청구할인 전용' : '전월실적 자동 포함'}
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ③ 무납입 거치 (91~120회)
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#111827] dark:text-white mt-1 font-mono tabular-nums break-keep tracking-tight">
                  30개월 0원
                </div>
                <span className="text-[11px] text-[#4B5563] dark:text-slate-400 mt-0.5 break-keep">
                  90회 납입 후 자동 종료
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F0FDFA]/75 dark:bg-teal-950/40 border border-[#0F766E]/40 dark:border-teal-700 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#115E59] dark:text-teal-300 break-keep">
                  ④ 120개월 만기 환급금
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#0F766E] dark:text-teal-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                  {(guideHiSummary?.totalMaturityRefund || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] font-bold text-[#115E59] dark:text-teal-300 mt-0.5 break-keep">
                  미이용 시 원금 100% 환급
                </span>
              </div>
            </div>
          ) : (
            <div className="grid mobile-keep-grid grid-cols-1 min-[360px]:grid-cols-2 @min-[580px]:grid-cols-4 gap-2.5 shrink-0">
              <div className="min-w-0 overflow-hidden rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/40 border border-[#93C5FD] dark:border-blue-800 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#1E40AF] dark:text-blue-300 break-keep">
                  ① 가전 총 지원금
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                  {(guideGeneralSummary?.totalSupport || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] text-[#4B5563] dark:text-slate-300 mt-0.5 break-keep">
                  35개월 할부 선결제 지원
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ② 35개월 할부 상쇄액
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#1D4ED8] dark:text-blue-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                  월 {(guideGeneralSummary?.monthlyInstallment35 || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] text-[#4B5563] dark:text-slate-400 mt-0.5 break-keep">
                  할부이자 포함 매월 상쇄
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ③ 월 납입금 (1~150회)
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#111827] dark:text-white mt-1 font-mono tabular-nums break-keep tracking-tight">
                  월 {(guideGeneralSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] text-[#4B5563] dark:text-slate-400 mt-0.5 break-keep">
                  거치 없이 150회 정액 납입
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F0FDFA]/75 dark:bg-teal-950/40 border border-[#0F766E]/40 dark:border-teal-700 p-3 flex flex-col justify-between">
                <span className="text-[11.5px] font-extrabold text-[#115E59] dark:text-teal-300 break-keep">
                  ④ 150회 만기 환급금
                </span>
                <div className="text-sm min-[380px]:text-base @min-[740px]:text-xl font-black text-[#0F766E] dark:text-teal-300 mt-1 font-mono tabular-nums break-keep tracking-tight">
                  {(guideGeneralSummary?.totalMaturityRefund || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] font-bold text-[#115E59] dark:text-teal-300 mt-0.5 break-keep">
                  미이용 시 원금 100% 환급
                </span>
              </div>
            </div>
          )}

          {/* 2층: 타임라인 흐름 */}
          <div className="rounded-2xl bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 p-3.5 sm:p-4 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                구간별 납입 · 지원 · 만기 100% 환급 흐름
              </h2>
              <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 break-keep">
                {isSubGuide
                  ? '90회(7년 6개월)만 납입 후 30개월 무납입 거치'
                  : '가전 지원 혜택과 납입 원금 분리 운영'}
              </span>
            </div>

            {isSubGuide ? (
              <div className="grid mobile-keep-grid grid-cols-1 min-[460px]:grid-cols-2 @min-[580px]:grid-cols-4 gap-2">
                <div className="rounded-xl bg-[#1D4ED8] text-white p-3 space-y-1">
                  <div className="text-[10.5px] font-bold opacity-90 font-mono tabular-nums">
                    {isWoongjinPlanMode ? '1~36개월차 (청구할인)' : `1~${safePeriod}개월차 (구독기간)`}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold break-keep">
                    {isWoongjinPlanMode ? '매월 카드 청구할인' : '구독 지원금 매월 입금'}
                  </div>
                  <p className="text-[11.5px] opacity-95 leading-snug break-keep">
                    {isWoongjinPlanMode ? (
                      <>
                        명세서에서{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.monthlyHiPlusSupport || 0).toLocaleString()}원
                        </strong>{' '}
                        청구할인 · 프리드{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                        </strong>{' '}
                        정액 납입
                      </>
                    ) : (
                      <>
                        계좌로{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.monthlyHiPlusSupport || 0).toLocaleString()}원
                        </strong>{' '}
                        지원금 입금 · 프리드{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                        </strong>{' '}
                        정액 납입
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 p-3 space-y-1">
                  <div className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                    {safePeriod + 1}~90개월차
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    잔여 회차 정기 납입
                  </div>
                  <p className="text-[11.5px] text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                    지원 기간 종료 후 잔여 부금만 정기 납입 (90회 도달 시 납입 종료)
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 p-3 space-y-1">
                  <div className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400">
                    91~120개월차 (30개월)
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    월 0원 무납입 거치
                  </div>
                  <p className="text-[11.5px] text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                    추가 납입 0원으로 멤버십 우대와 전환 서비스 권리 유지
                  </p>
                </div>

                <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border-2 border-[#0F766E] p-3 space-y-1">
                  <div className="text-[10.5px] font-extrabold text-[#115E59] dark:text-teal-300">
                    120개월 만기 시점
                  </div>
                  <div className="text-xs sm:text-sm font-black text-[#115E59] dark:text-teal-200 break-keep">
                    납입 원금 100% 환급
                  </div>
                  <p className="text-[11.5px] text-[#134E4A] dark:text-teal-200/90 leading-snug break-keep">
                    미이용 구좌는 납입 원금{' '}
                    <strong className="font-mono tabular-nums whitespace-nowrap">
                      {(guideHiSummary?.totalMaturityRefund || 0).toLocaleString()}원
                    </strong>{' '}
                    전액 환급
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid mobile-keep-grid grid-cols-1 @min-[580px]:grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#1D4ED8] text-white p-3 space-y-1">
                  <div className="text-[10.5px] font-bold opacity-90">
                    1~35개월차 (할부 지원기)
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold break-keep">
                    가전 할부 원리금 상쇄
                  </div>
                  <p className="text-[11.5px] opacity-95 leading-snug break-keep">
                    할부이자 포함{' '}
                    <span className="whitespace-nowrap font-mono tabular-nums font-bold">
                      월 {(guideGeneralSummary?.monthlyInstallment35 || 0).toLocaleString()}원
                    </span>{' '}
                    상쇄 · 프리드{' '}
                    <span className="whitespace-nowrap font-mono tabular-nums font-bold">
                      월 {(guideGeneralSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                    </span>{' '}
                    별도 납입
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 p-3 space-y-1">
                  <div className="text-[10.5px] font-bold text-[#6B7280] dark:text-slate-400">
                    36~150개월차
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    잔여 회차 정기 납입
                  </div>
                  <p className="text-[11.5px] text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                    할부 종료 후 거치 없이 잔여 회차 납입 및 멤버십·전환 권리 유지
                  </p>
                </div>
                <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border-2 border-[#0F766E] p-3 space-y-1">
                  <div className="text-[10.5px] font-extrabold text-[#115E59] dark:text-teal-300">
                    150개월 만기 시점
                  </div>
                  <div className="text-xs sm:text-sm font-black text-[#115E59] dark:text-teal-200 break-keep">
                    납입 원금 100% 환급
                  </div>
                  <p className="text-[11.5px] text-[#134E4A] dark:text-teal-200/90 leading-snug break-keep">
                    미이용 건은 납입 원금{' '}
                    <span className="whitespace-nowrap font-mono tabular-nums font-bold">
                      {(guideGeneralSummary?.totalMaturityRefund || 0).toLocaleString()}원
                    </span>{' '}
                    전액 환급
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 3층: 다구좌 가입 안내 + 8대 라이프케어 전환 & 멤버십 우대 */}
          <div className="space-y-3 shrink-0">
            <div className="rounded-xl bg-[#EFF6FF]/70 dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800 px-3.5 py-2.5 text-xs text-[#111827] dark:text-slate-100 leading-relaxed break-keep">
              <strong className="text-[#1E40AF] dark:text-blue-300">
                다구좌 분리 가입 혜택:
              </strong>{' '}
              최대 12구좌까지 나누어 가입하면 필요할 때{' '}
              <strong>1구좌씩 전환 사용</strong>하고, 미사용 잔여 구좌는 모두{' '}
              <strong>만기 100% 원금 환급</strong>받습니다.
            </div>

            <div className="grid mobile-keep-grid grid-cols-1 @min-[580px]:grid-cols-2 gap-3.5 items-stretch">
              <div className="rounded-xl border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-slate-900/50 p-3.5 space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white">
                      8대 라이프케어 전환 서비스
                    </h3>
                    <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
                      상조 대신 자유 전환
                    </span>
                  </div>
                  <div className="grid grid-cols-1 min-[350px]:grid-cols-2 mobile-keep-grid gap-1.5 text-xs">
                    {LIFE_CARE_SERVICES.map((svc) => (
                      <div
                        key={svc.title}
                        className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-lg p-2 border border-[#E5E7EB] dark:border-slate-700 min-w-0"
                      >
                        <strong className="block text-[#111827] dark:text-white text-[11.5px] font-extrabold break-keep">
                          {svc.title}
                        </strong>
                        <span className="text-[#4B5563] dark:text-slate-300 text-[10.5px] break-keep">
                          {svc.desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[10.5px] text-[#6B7280] dark:text-slate-400 leading-snug break-keep">
                  ※ 상조 미이용 시 전환 가능하며 이용 시점별 품목·정산 기준이 적용됩니다.
                </p>
              </div>

              <div className="rounded-xl border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-slate-900/50 p-3.5 flex flex-col justify-between space-y-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-1.5 flex-wrap">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white">
                      가입 즉시 누리는 멤버십 우대
                    </h3>
                    <span className="text-[10.5px] font-semibold text-[#6B7280] dark:text-slate-400">
                      만기 환급과 별개 이용
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-[11.5px] text-[#374151] dark:text-slate-300">
                    {MEMBERSHIP_BENEFITS.map((bf) => (
                      <li
                        key={bf.title}
                        className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-lg px-2.5 py-2 border border-[#E5E7EB] dark:border-slate-700 leading-snug break-keep"
                      >
                        <strong className="text-[#111827] dark:text-white font-extrabold">
                          {bf.title}
                        </strong>{' '}
                        {bf.desc}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg bg-[#F0FDFA]/80 dark:bg-teal-950/40 border border-[#0F766E]/35 px-3 py-2 text-[11px] text-[#134E4A] dark:text-teal-200 leading-snug break-keep">
                  <strong>제1금융권 8개 은행 지급보증:</strong> 할부거래법 제27조에 따라 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행 지급보증·예치 계약으로 안전하게 보전합니다.
                </div>
              </div>
            </div>
          </div>

          {/* 4층: 공정위 필수 중요정보 고시 (법적 필수 요건 100% 보존) */}
          <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3.5 text-[11px] text-[#374151] dark:text-slate-300 space-y-1.5 leading-relaxed break-keep shrink-0">
            <div className="font-extrabold text-[#111827] dark:text-white text-xs pb-1 border-b border-[#E5E7EB] dark:border-slate-700">
              중요정보 고시 · 만기 환급 및 중도 해지 필수 안내
            </div>
            <div>
              1. <strong className="text-[#111827] dark:text-white">만기 100% 환급 조건:</strong>{' '}
              {isSubGuide
                ? '1~90회 정기 납입 완료 및 91~120회(30개월) 무납입 거치 후 총 120개월 만기 해약 신청 시(상조·전환 미이용 시) 납입 원금 100%를 환급합니다.'
                : '거치기간 없이 1~150회(150개월) 정기 납입 완료 후 만기 해약 신청 시(상조·전환 미이용 시) 납입 원금 100%를 환급합니다.'}
            </div>
            <div>
              2. <strong className="text-[#111827] dark:text-white">중도 해지 유의사항:</strong> 만기 전 중도 해지 또는 월 부금 3회 이상 연체 시 가전 지원금 지급 중단·환수 및 잔여 구독료·할부금 본인 부담 전환이 적용되며, 해약환급금은 공정거래위원회 &apos;선불식 할부계약의 해제에 따른 해약환급금 산정기준 고시&apos;에 따라 납입 원금보다 적거나 없을 수 있습니다.
              {!isSubGuide && ' (제휴카드 35개월 할부 결제 및 1~35회 자동이체 유지 필수)'}
            </div>
            <div>
              3. <strong className="text-[#111827] dark:text-white">상품 성격 및 청약철회:</strong> 예·적금·보험 등 금융상품이 아닌 웅진프리드라이프 선불식 할부거래 상품이며, 할부거래법 제24조에 의거 계약서 수령일(미수령 시 계약일)로부터 14일 이내 청약철회가 가능합니다.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
