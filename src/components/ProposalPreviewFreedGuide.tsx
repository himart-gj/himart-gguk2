import React from 'react';

// 매장 정책에 따라 한화리조트 연간 우대 박수를 간편 전환 (20 | 10)
const HANWHA_RESORT_ANNUAL_NIGHTS: 10 | 20 = 20;

const LIFE_CARE_SERVICES = [
  {
    title: '홈인테리어 (현대리바트)',
    desc: '주방·욕실·중문 맞춤 시공',
  },
  {
    title: '크루즈 · 해외여행',
    desc: '인솔자 동행 럭셔리 크루즈',
  },
  {
    title: '웨딩 · 허니문 패키지',
    desc: '스·드·메 원스톱 웨딩 설계',
  },
  {
    title: '골프 투어 패키지',
    desc: '국내외 명문 라운딩·숙박',
  },
  {
    title: '수연 (칠순·리마인드)',
    desc: '부모님 생신연·가족 화보',
  },
  {
    title: '어학연수 · 돌잔치',
    desc: '해외 영어캠프·돌파티',
  },
  {
    title: '결혼정보 (노블레스 수현)',
    desc: '1:1 전담 성혼 매칭',
  },
  {
    title: '프리미엄 상조 · 장지',
    desc: '국가공인 의전·봉안당 설계',
  },
];

const MEMBERSHIP_BENEFITS = [
  {
    title: '한화리조트 무기명 회원가:',
    desc: `5년간 연 ${HANWHA_RESORT_ANNUAL_NIGHTS}박 회원가(일~목 선착순·금/성수기 추첨) + 워터피아·아쿠아빌리지 40% 할인`,
  },
  {
    title: '종합 건강검진 우대:',
    desc: 'KMI · 한국건강관리협회(메디체크) · 하나로의료재단 본인·직계가족 우대가 (연 1회)',
  },
  {
    title: '직영 쉴낙원 장례식장 우대:',
    desc: '전국 웅진프리드라이프 직영 쉴낙원(15개소↑) 빈소 사용료 30% 할인',
  },
  {
    title: '생활 밀착 멤버십:',
    desc: 'KTX·공항 무브(MOVV) 프라이빗 이동, 입주·가전 홈케어 청소, 반려동물 돌봄 우대',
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
          className={`@container print-sheet shrink-0 bg-white dark:bg-[#131C2E] rounded-2xl shadow-sm border border-[#D1D5DB] dark:border-slate-700 overflow-hidden flex flex-col p-4 sm:p-8 space-y-5 sm:space-y-6 text-[#111827] dark:text-slate-100 ${
            useMobileFluid ? 'mobile-fluid-sheet' : ''
          }`}
        >
          {/* 헤더 (미리보기 VIEW 4 동일 구조) */}
          <div className="border-b-2 border-[#111827] dark:border-slate-600 pb-4 flex flex-col @min-[580px]:flex-row @min-[580px]:items-end justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-black tracking-wider shrink-0">
                  LOTTE HIMART
                </span>
                <span className="text-xs font-extrabold text-[#1D4ED8] dark:text-blue-300 break-keep">
                  {isWoongjinPlanMode
                    ? '웅진프리드라이프 × 롯데하이마트 롯데플랜카드 전용 결합상품 (36개월)'
                    : isSubGuide
                    ? '웅진프리드라이프 × 롯데하이마트 구독 전용 결합상품'
                    : '웅진프리드라이프 × 롯데하이마트 가전 구매 전용 결합상품'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#111827] dark:text-white tracking-tight break-keep">
                {isWoongjinPlanMode
                  ? '웅진프리드라이프 Hi웅진플랜 핵심 가이드'
                  : isSubGuide
                  ? '웅진프리드라이프 Hi구독플러스 핵심 가이드'
                  : '웅진프리드라이프 하이프리드 핵심 가이드'}
              </h1>
            </div>
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#111827] dark:bg-slate-800 text-white text-xs font-extrabold font-mono tabular-nums break-keep shrink-0 self-start @min-[580px]:self-auto">
              {isSubGuide
                ? `${subComboLabel} (총 ${guideHiSummary?.totalAccounts || 1}구좌 기준)`
                : `${genComboLabel} (총 ${guideGeneralSummary?.totalAccounts || 1}건 기준)`}
            </span>
          </div>

          {/* 1층: 핵심 숫자 4칸 요약 (폴드·태블릿 4열 시 천만원 단위 넘침 방지) */}
          {isSubGuide ? (
            <div className="grid mobile-keep-grid grid-cols-1 min-[420px]:grid-cols-2 @min-[700px]:grid-cols-4 gap-3 shrink-0">
              <div className="min-w-0 overflow-hidden rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/40 border border-[#93C5FD] dark:border-blue-800 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#1E40AF] dark:text-blue-300 break-keep">
                  {isWoongjinPlanMode ? '① 36개월 총 청구할인 혜택' : '① 가전 구독 총 지원금'}
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#1D4ED8] dark:text-blue-300 mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  {(guideHiSummary?.totalHiPlusSupport || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs text-[#4B5563] dark:text-slate-300 mt-1 font-mono tabular-nums break-keep">
                  <span className="whitespace-nowrap">
                    월 -{(guideHiSummary?.monthlyHiPlusSupport || 0).toLocaleString()}원
                  </span>{' '}
                  <span className="whitespace-nowrap">
                    {isWoongjinPlanMode ? '× 36개월 청구할인' : `× ${safePeriod}개월 별도 입금`}
                  </span>
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ② 프리드 월 납입 (1~90회)
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#111827] dark:text-white mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  월 {(guideHiSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#1D4ED8] dark:text-blue-300 mt-1 break-keep">
                  {isWoongjinPlanMode ? '청구할인 전용 (현금 캐시백 불가)' : '제휴카드 전월실적 자동 포함'}
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ③ 무납입 거치 (91~120회)
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#111827] dark:text-white mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  30개월 0원
                </div>
                <span className="text-[11px] sm:text-xs text-[#4B5563] dark:text-slate-400 mt-1 break-keep">
                  7년 6개월 납입 후 자동 종료
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F0FDFA]/75 dark:bg-teal-950/40 border border-[#0F766E]/40 dark:border-teal-700 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#115E59] dark:text-teal-300 break-keep">
                  ④ 120개월 만기 환급금
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#0F766E] dark:text-teal-300 mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  {(guideHiSummary?.totalMaturityRefund || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#115E59] dark:text-teal-300 mt-1 break-keep">
                  미이용 시 납입 원금 100% 환급
                </span>
              </div>
            </div>
          ) : (
            <div className="grid mobile-keep-grid grid-cols-1 min-[420px]:grid-cols-2 @min-[700px]:grid-cols-4 gap-3 shrink-0">
              <div className="min-w-0 overflow-hidden rounded-xl bg-[#EFF6FF]/75 dark:bg-blue-950/40 border border-[#93C5FD] dark:border-blue-800 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#1E40AF] dark:text-blue-300 break-keep">
                  ① 가전 구매 총 지원금
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#1D4ED8] dark:text-blue-300 mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  {(guideGeneralSummary?.totalSupport || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs text-[#4B5563] dark:text-slate-300 mt-1 break-keep">
                  제휴카드 35개월 할부 선결제분 지원
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ② 35개월 할부 상쇄액
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#1D4ED8] dark:text-blue-300 mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  월 {(guideGeneralSummary?.monthlyInstallment35 || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs text-[#4B5563] dark:text-slate-400 mt-1 break-keep">
                  할부 이자 포함 매월 100% 상쇄
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#374151] dark:text-slate-200 break-keep">
                  ③ 프리드 월 납입 (1~150회)
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#111827] dark:text-white mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  월 {(guideGeneralSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs text-[#4B5563] dark:text-slate-400 mt-1 break-keep">
                  거치 기간 없이 150회 정액 납입
                </span>
              </div>

              <div className="min-w-0 overflow-hidden rounded-xl bg-[#F0FDFA]/75 dark:bg-teal-950/40 border border-[#0F766E]/40 dark:border-teal-700 p-3.5 flex flex-col justify-between">
                <span className="text-xs font-extrabold text-[#115E59] dark:text-teal-300 break-keep">
                  ④ 150회 만기 환급금
                </span>
                <div className="text-lg @min-[700px]:text-[1.08rem] @min-[820px]:text-[1.35rem] font-black text-[#0F766E] dark:text-teal-300 mt-1.5 font-mono tabular-nums whitespace-nowrap tracking-tight">
                  {(guideGeneralSummary?.totalMaturityRefund || 0).toLocaleString()}원
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-[#115E59] dark:text-teal-300 mt-1 break-keep">
                  미이용 시 납입 원금 100% 환급
                </span>
              </div>
            </div>
          )}

          {/* 2층: 한눈에 보는 120개월 4구간 타임라인 막대 (가전 지원금 별도 입금 vs 프리드 정액 납입 명확 분리) */}
          <div className="rounded-2xl bg-[#F9FAFB] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 p-4 sm:p-5 space-y-3 shrink-0">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#111827] dark:text-white break-keep">
                시간 순서대로 보는 납입 · 지원 · 100% 환급 흐름
              </h2>
              <span className="text-xs font-semibold text-[#6B7280] dark:text-slate-400 break-keep">
                {isSubGuide
                  ? '15년 장기 상조와 달리 딱 90회(7년 6개월)만 납입합니다'
                  : '가전 선결제 할부 지원 혜택과 상조 납입 원금이 투명하게 분리 운영됩니다'}
              </span>
            </div>

            {isSubGuide ? (
              <div className="grid mobile-keep-grid grid-cols-1 min-[520px]:grid-cols-2 @min-[680px]:grid-cols-4 gap-2">
                <div className="rounded-xl bg-[#1D4ED8] text-white p-3.5 space-y-1">
                  <div className="text-[11px] font-bold opacity-90 font-mono tabular-nums">
                    {isWoongjinPlanMode ? '1 ~ 36개월차 (청구할인 기간)' : `1 ~ ${safePeriod}개월차 (구독기간)`}
                  </div>
                  <div className="text-sm font-extrabold break-keep">
                    {isWoongjinPlanMode ? '롯데 플랜 카드 매월 청구할인' : '가전 구독 지원금 별도 수령'}
                  </div>
                  <p className="text-xs opacity-95 leading-snug break-keep">
                    {isWoongjinPlanMode ? (
                      <>
                        매월 롯데 플랜 카드 명세서에서{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.monthlyHiPlusSupport || 0).toLocaleString()}원
                        </strong>
                        (36개월 총 {(guideHiSummary?.totalHiPlusSupport || 0).toLocaleString()}원)이 자동 청구할인되며, 프리드 부금{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                        </strong>
                        은 정액 납입됩니다
                      </>
                    ) : (
                      <>
                        하이마트 가전 구독료를 덜어주는 지원금{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.monthlyHiPlusSupport || 0).toLocaleString()}원
                        </strong>
                        (총 {(guideHiSummary?.totalHiPlusSupport || 0).toLocaleString()}원)이 고객 계좌로 별도 입금되며, 프리드 부금{' '}
                        <strong className="font-mono tabular-nums whitespace-nowrap">
                          월 {(guideHiSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                        </strong>
                        은 정액 납입됩니다
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                    {safePeriod + 1} ~ 90개월차
                  </div>
                  <div className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    잔여 회차 정기 납입
                  </div>
                  <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                    {isWoongjinPlanMode
                      ? '36개월 청구할인 완료 후 프리드 잔여 회차만 정기 납입 (90회 도달 시 납입 완전 종료)'
                      : '가전 구독 완납 후 프리드 잔여 회차만 정기 납입 (90회 도달 시 납입 완전 종료)'}
                  </p>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#6B7280] dark:text-slate-400">
                    91 ~ 120개월차 (30개월)
                  </div>
                  <div className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    월 0원 무납입 거치
                  </div>
                  <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                    추가 납입금 0원으로 멤버십 우대와 전환 서비스 권리만 그대로 유지
                  </p>
                </div>

                <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border-2 border-[#0F766E] p-3.5 space-y-1">
                  <div className="text-[11px] font-extrabold text-[#115E59] dark:text-teal-300">
                    120개월 만기 시점
                  </div>
                  <div className="text-sm font-black text-[#115E59] dark:text-teal-200 break-keep">
                    납입 원금 100% 전액 환급
                  </div>
                  <p className="text-xs text-[#134E4A] dark:text-teal-200/90 leading-snug break-keep">
                    상조·전환 미이용 구좌는 내셨던 원금{' '}
                    <strong className="font-mono tabular-nums whitespace-nowrap">
                      {(guideHiSummary?.totalMaturityRefund || 0).toLocaleString()}원
                    </strong>{' '}
                    전액을 그대로 돌려받음
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid mobile-keep-grid grid-cols-1 @min-[620px]:grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#1D4ED8] text-white p-3.5 space-y-1">
                  <div className="text-[11px] font-bold opacity-90">
                    1 ~ 35개월차 (할부 지원기)
                  </div>
                  <div className="text-sm font-extrabold break-keep">
                    가전 할부 원리금 매월 상쇄
                  </div>
                  <p className="text-xs opacity-95 leading-snug break-keep">
                    지원금 총 {(guideGeneralSummary?.totalSupport || 0).toLocaleString()}원(할부이자 포함{' '}
                    <span className="whitespace-nowrap">
                      월 {(guideGeneralSummary?.monthlyInstallment35 || 0).toLocaleString()}원
                    </span>
                    )을 매월 상쇄하며, 프리드 부금{' '}
                    <span className="whitespace-nowrap">
                      월 {(guideGeneralSummary?.totalMonthlyDeposit || 0).toLocaleString()}원
                    </span>
                    은 별도 정액 납입됩니다
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#D1D5DB] dark:border-slate-700 p-3.5 space-y-1">
                  <div className="text-[11px] font-bold text-[#6B7280] dark:text-slate-400">
                    36 ~ 150개월차
                  </div>
                  <div className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                    잔여 회차 정기 납입 (거치 없음)
                  </div>
                  <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-snug break-keep">
                    가전 할부 종료 후 프리드 잔여 회차만 정기 납입하며 멤버십·전환 권리를 유지합니다
                  </p>
                </div>
                <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/40 border-2 border-[#0F766E] p-3.5 space-y-1">
                  <div className="text-[11px] font-extrabold text-[#115E59] dark:text-teal-300">
                    150개월 만기 시점
                  </div>
                  <div className="text-sm font-black text-[#115E59] dark:text-teal-200 break-keep">
                    납입 원금 100% 전액 환급
                  </div>
                  <p className="text-xs text-[#134E4A] dark:text-teal-200/90 leading-snug break-keep">
                    상조·전환 미이용 건은 납입 원금{' '}
                    <span className="whitespace-nowrap font-mono tabular-nums font-bold">
                      {(guideGeneralSummary?.totalMaturityRefund || 0).toLocaleString()}원
                    </span>{' '}
                    전액을 그대로 돌려받음
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 3층: 왜 여러 구좌(다구좌)로 나누면 유리한가? + 전환 8종 & 멤버십 우대 + 8개 제1금융권 지급보증 */}
          <div className="space-y-3 shrink-0">
            <div className="rounded-xl bg-[#EFF6FF]/70 dark:bg-blue-950/35 border border-[#BFDBFE] dark:border-blue-800 px-4 py-3 text-xs sm:text-sm text-[#111827] dark:text-slate-100 leading-relaxed break-keep">
              <strong className="text-[#1E40AF] dark:text-blue-300">
                다구좌 가입이 유리한 이유 (통장 쪼개기 원리):
              </strong>{' '}
              인당 최대 12구좌까지 나누어 가입해 두시면 가족 행사 때마다{' '}
              <strong>
                필요한 만큼 1구좌씩 쿠폰처럼 꺼내 쓰고, 사용하지 않은 나머지 구좌는 모두 만기 100% 원금으로 환급
              </strong>
              받을 수 있습니다.
            </div>

            <div className="grid mobile-keep-grid grid-cols-1 @min-[680px]:grid-cols-2 gap-4 items-stretch">
              {/* 좌: 8대 라이프케어 전환 */}
              <div className="rounded-xl border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-2 flex-wrap">
                    <h3 className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                      구좌별로 골라 쓰는 8대 라이프케어 전환
                    </h3>
                    <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400">
                      장례 대신 자유 전환
                    </span>
                  </div>
                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 text-xs">
                    {LIFE_CARE_SERVICES.map((svc) => (
                      <div
                        key={svc.title}
                        className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-lg p-2.5 border border-[#E5E7EB] dark:border-slate-700"
                      >
                        <strong className="block text-[#111827] dark:text-white font-extrabold break-keep">
                          {svc.title}
                        </strong>
                        <span className="text-[#4B5563] dark:text-slate-300 text-[11px] break-keep">
                          {svc.desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[10.5px] text-[#6B7280] dark:text-slate-400 leading-snug break-keep pt-1">
                  ※ 상조 미이용 시 전환 가능하며 이용 시점에 따라 품목·정산 기준이 적용됩니다.
                </p>
              </div>

              {/* 우: 가입 즉시 누리는 멤버십 우대 + 제1금융권 8개 은행 지급보증 */}
              <div className="rounded-xl border border-[#D1D5DB] dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4 flex flex-col justify-between space-y-2.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-700 pb-2 flex-wrap">
                    <h3 className="text-sm font-extrabold text-[#111827] dark:text-white break-keep">
                      가입 즉시 누리는 멤버십 우대
                    </h3>
                    <span className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400">
                      만기 환급과 별개로 즉시 이용
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#374151] dark:text-slate-300">
                    {MEMBERSHIP_BENEFITS.map((bf) => (
                      <li
                        key={bf.title}
                        className="bg-[#F9FAFB] dark:bg-slate-800/80 rounded-lg px-3 py-2 border border-[#E5E7EB] dark:border-slate-700 leading-snug break-keep"
                      >
                        <strong className="text-[#111827] dark:text-white font-extrabold">
                          {bf.title}
                        </strong>{' '}
                        {bf.desc}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg bg-[#F0FDFA]/80 dark:bg-teal-950/40 border border-[#0F766E]/35 px-3 py-2.5 text-xs text-[#134E4A] dark:text-teal-200 leading-snug break-keep">
                  <strong>소비자피해보상 제1금융권 8개 은행 지급보증:</strong> 할부거래법 제27조에 따라 고객 선수금 50%를 우리·신한·하나·KB국민·IBK기업·수협·아이엠뱅크·BNK부산은행과 지급보증·예치 계약을 체결해 안전하게 보호합니다.
                </div>
              </div>
            </div>
          </div>

          {/* 4층: 차분한 표준 유의사항 표 (공정위 필수 고지 100% 보존) */}
          <div className="rounded-xl bg-[#F9FAFB] dark:bg-slate-800/80 border border-[#D1D5DB] dark:border-slate-700 p-4 text-[11.5px] text-[#374151] dark:text-slate-300 space-y-1.5 leading-relaxed break-keep shrink-0">
            <div className="font-extrabold text-[#111827] dark:text-white text-xs pb-1.5 border-b border-[#E5E7EB] dark:border-slate-700">
              중요정보 고시 및 만기 환급 · 중도 해지 필수 안내
            </div>
            <div>
              1. <strong className="text-[#111827] dark:text-white">만기 100% 환급 조건:</strong>{' '}
              {isSubGuide
                ? '1~90회 정기 납입 완료 및 91~120회(30개월) 무납입 거치 후 총 120개월 만기 시점 해약 신청 시(상조·전환 서비스 미이용 시) 납입 원금 100% 전액을 환급합니다.'
                : '별도 거치기간 없이 1~150회(150개월) 정기 납입 완료 후 만기 해약 신청 시(상조·전환 서비스 미이용 시) 납입 원금 100% 전액을 환급합니다.'}
            </div>
            <div>
              2. <strong className="text-[#111827] dark:text-white">중도 해지 시 유의사항:</strong> 만기 전 중도 해지 또는 월 부금 3회 이상 연체 시 가전 지원금 지급이 중단·환수되며 잔여 구독료·할부금은 고객 본인 부담으로 전환됩니다. 중도 해약환급금은 공정거래위원회 &apos;선불식 할부계약의 해제에 따른 해약환급금 산정기준 고시&apos;에 따라 납입금보다 적거나 없을 수 있습니다.
              {!isSubGuide && ' (하이마트 제휴카드 결제 및 1~35회차 자동이체 유지 필수)'}
            </div>
            <div>
              3. <strong className="text-[#111827] dark:text-white">상품 성격 및 청약철회:</strong> 본 상품은 예·적금이나 보험 등 금융상품이 아닌 웅진프리드라이프 선불식 할부거래(상조·라이프케어 결합) 상품입니다 (할부거래법 제24조에 의거 계약서 수령일로부터 14일 이내 청약철회 가능).
            </div>
          </div>
        </div>
      )}
    </>
  );
};
