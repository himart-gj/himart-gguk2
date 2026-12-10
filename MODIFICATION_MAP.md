# 롯데하이마트 경기광주점 통합앱 수정 지도 (MODIFICATION_MAP)

## 1. 6대 기능 구역 및 핵심 파일 경로

| 구역 | 담당 기능 | 핵심 파일 경로 |
| :--- | :--- | :--- |
| **구역 1. 구독·할인 계산기 & 고객 공유 견적서** | 일반·구독·혼합 계산식, 1안~6안 다중 비교, 직원 제안서 미리보기, 고객 공유 링크(`?s=`) | `src/types/proposal.ts`, `src/components/ControlPanel.tsx`, `src/components/ControlPanelSubscriptionSection.tsx`, `src/components/ProposalPreview.tsx`, `src/components/ProposalPreviewSubAndHybrid.tsx`, `src/components/ShareQuoteLinkModal.tsx`, `src/components/CustomerProposalSheet.tsx`, `src/components/CustomerShareQuoteView.tsx`, `src/utils/shareQuoteCodec.ts` |
| **구역 2. 매장 POP · 쇼카드 인쇄물** | 구독 POP(4만원 기준·`4*구좌수`) & 매장 디자이너 POP 스튜디오(4대 테마×4시안 총 16종·2단계 시안/12개월 컬러 팝업·자동 문구 세팅·AI 실사 누끼), 인쇄·PDF·엑셀·AI 스캔 | `src/pop/PopTypeSelectModal.tsx`, `src/pop/PopPrinterApp.tsx`, `src/pop/StorePopStudioView.tsx`, `src/pop/StorePopDesignWizardModal.tsx`, `src/pop/StorePopLeftSidebar.tsx`, `src/pop/StorePopArtboard.tsx`, `src/pop/StorePopArtboardEveryday.tsx`, `src/pop/StorePopArtboardLimited.tsx`, `src/pop/StorePopArtboardPackage.tsx`, `src/pop/StorePopArtboardDisplay.tsx`, `src/pop/StorePopArtboardCustom.tsx`, `src/pop/StorePopVectorParts.tsx`, `src/pop/storePopStudioConfig.ts`, `src/pop/storePopAiCutout.ts`, `src/pop/PopCard.tsx`, `src/pop/ImageScannerModal.tsx` |
| **구역 3. 예약 DB 자동 유입 & 자동 문자** | 인스타·구독·일반랜딩 3대 시트 자동 유입 폴링, 첫인사 문자 템플릿·치환어 | `src/utils/marketingDbEngine.ts`, `src/utils/ownerDbSheetLinks.ts`, `src/utils/marketingDbStaticData.ts`, `src/components/MarketingDbManagerView.tsx`, `src/components/MarketingDbTabsAndGrid.tsx`, `src/components/MarketingDbModals.tsx` |
| **구역 4. 개인 CRM · 수당 정산 · 프리드 자동메일** | 내 고객 장부, 전표·프리드 가입번호(`HI+뒷7자리`) 스캔, 프리드 계약메일(36M/60M 변경) 자동발송, 수당 정산 | `src/crm/CrmApp.tsx`, `src/crm/components/CustomerCard.tsx`, `src/crm/components/CustomerDetailModal.tsx`, `src/crm/components/PreedOrderMailModal.tsx`, `src/crm/utils/preedOrderNo.ts`, `src/crm/utils/preedContractMail.ts`, `src/crm/utils/settlementEngine.ts`, `src/crm/services/userCrmCloudSync.ts` |
| **구역 5. 매장 공유 자료 & 친구 초대 관리** | 휴무표·안심케어·무이자·수당표 공유, 1회용 8자리 초대코드·원격 프로필·공유 AI 키 | `src/components/StoreAdminUploadHubModal.tsx`, `src/components/adminHub/StoreAdminFriendInvitesPanel.tsx`, `src/components/adminHub/useStoreAdminFriendsAndAi.ts`, `src/utils/friendAccessGuard.ts`, `src/utils/storeCloudSync.ts`, `src/utils/storeCloudAppsScriptCode.ts` |
| **구역 6. 공통 껍데기 · 보안 게이트 · PWA 버전** | 부팅 분기(`staff-app` / `customer-quote` / `public-gate`), 서비스워커 캐시 갱신, PWA 자동 복구 워치독 | `index.html`, `src/main.tsx`, `public/sw.js`, `src/App.tsx` |

## 2. 전용 고객 미니 뷰어(`himart-gj/quote-view`) 동시 동기화 철칙

- `CustomerShareQuoteView.tsx`, `CustomerProposalSheet.tsx`, `ProposalComplianceBlocks.tsx`, `types/proposal.ts`, `utils/shareQuoteCodec.ts` 수정 시 고객 공유 링크 뷰어 저장소(`himart-gj/quote-view`)도 동일 계산식·동일 카드 UI로 함께 동기화합니다.

## 3. 회귀 방지 체크리스트 (Gotchas)

1. **구독·프리드 정밀 연산 불변식**:
   - 제휴카드 할인액은 반드시 원 월 구독료를 상한으로 캡핑합니다 (`Math.min(cardDiscount, monthlyFee)`).
   - 1안 / 2안 다중 견적 독립성 유지 (`generalPlans` 2개 이상일 때 `compareModes` 덮어쓰기 차단).
2. **모듈 최상단(Top-Level) 이벤트 리스너 및 순환 참조(TDZ) 금지**:
   - 코어 데이터·설정 모듈에서는 무의존성 리프 구조(`storePopStudioConfig` → `StorePopVectorParts` → 테마 아트보드 → `StorePopArtboard`)를 유지합니다.
3. **공개 저장소 시크릿 비노출**:
   - 평문 구글 시트 ID, Apps Script 배포 URL, 관리자 PIN, 초대코드, 고객 개인정보를 코드·문서·커밋 메시지에 기록하지 않습니다.
4. **배포 및 부분 롤백 절차**:
   - 배포 시 `public/sw.js`와 `src/main.tsx`의 버전 번호를 `+1` 동기화합니다.

## 4. 안정 복구 지점 (Stable Checkpoints)

| 버전 | 커밋 SHA | 배포일 | 핵심 변경 요약 |
| :--- | :--- | :--- | :--- |
| **v86** | `himart-gguk2` `39144fc` | 2026-12-03 | 순환 참조 TDZ 부팅 백화 현상 근본 해결(`preedOrderNo.ts` 분리) + PWA 부팅 자동 복구 워치독 탑재 |
| **v87 + quote-view v48** | `himart-gguk2` `80194b2` / `quote-view` `fefac98` | 2026-12-03 | 구독 제휴카드 혜택 구분(`롯데·신한 캐시백` / `우리·삼성 청구할인`) 및 고객 뷰어 동기화 |
| **v88** | `himart-gguk2` `fd955c0` | 2026-12-04 | `구독 POP / 전시 POP` 선택 팝업 및 시안 A 전시 상품 POP 탑재 |
| **v89 + quote-view v49** | `himart-gguk2` `4d7fefe` / `quote-view` | 2026-12-04 | 직원 구독 제안서 단일 월 체감 히어로 카드 + 3모드 버튼 직관화, 롯데카드 5% 기준 표기 정비 |
| **v90** | `himart-gguk2` `9989dfb` | 2026-12-04 | `구독 POP / 매장 POP` 2원 체계 개편, 세트 터치 드래그·크기조절 무대 및 4대 규격 스튜디오 탑재 |
| **v91** | `himart-gguk2` `e405a9e` | 2026-12-04 | 기본 더미 제품 완전 삭제·통합앱 Gemini API 실사 자동 누끼 탑재, 구독 POP 4만원(`플러스72`) 단독 계산 및 `4*구좌수` 표기 |
| **v93** | `himart-gguk2` `f4b8e1c` | 2026-12-05 | 매장 POP 4대 테마(`상시사용형`·`한정특가형`·`세트판매형`·`전시상품형`) × 각 4종 시안(총 16종 디자인) 개편, 테마 클릭 시 `[4종 디자인 시안 → 12개월 리마스터 시즌 컬러]` 2단계 팝업 선택 마법사(`StorePopDesignWizardModal`) 및 자동 타이틀·문구 세팅 엔진 탑재 |
| **v94** | `himart-gguk2` `9f71975` | 2026-12-05 | 폴드8 울트라 최적화 매장 POP 1:3 Sticky 동반 스크롤 레이아웃, AI 설정 버튼 및 상단 중복 바 삭제, `[이대로 진행]` 컬러 확정·입력값/누끼 보존 전환, 시안 삭제·내 디자인 사진 자동인식 추가, TV 16:9 랜덤모션 `.mp4` 다운로드 탑재 |
| **v95** | `himart-gguk2` `a7e6a97` | 2026-12-05 | 매장 POP 및 견적서(좌우 동시 보기) 입력칸·미리보기 비율 자유 조절(드래그 구분선+프리셋), 매장 POP 상단 버튼 `도구 메뉴` 소메뉴 정돈, 하단 보관함 중복 버튼 제거 및 상단 `인쇄`·`PDF` 버튼 보관함 자동 일괄 출력/통합 PDF 다운로드 연동 |
| **v96** | `himart-gguk2` `9819b5f` | 2026-12-05 | 견적서 `좌우 동시 보기` 시 우측 제안서는 고정된 채 좌측 입력칸만 독립 스크롤되도록 보정, 제휴카드 간편 발급 센터에 `하이마트앱` QR 버튼·카드 및 QR 코드 추가/삭제/복원 기능 탑재 |
| **v97 + quote-view v50** | `himart-gguk2` `30cc576` / `quote-view` `2c6a60d` | 2026-12-05 | 롯데 플랜 계산기 및 고객 공유 뷰어에 웅진플랜프리드(`Hi웅진플랜 72/90/108` · 36개월 청구할인 전용 · 최대 12구좌) 및 `카드 사용하는 경우` / `카드 사용 안 하는 경우` 2종 선택 버튼·실시간 명세서 상쇄 계산 탑재 |
| **v98 + quote-view v51** | `himart-gguk2` `e476665` / `quote-view` | 2026-12-07 | 혼합견적(`hybrid`) 공통 모듈(`HybridProposalSection.tsx`) 분리·통합: 구독 명세를 `원 구독료 − 프리드 월 입금액 − 제휴카드 월 사용혜택 = 최종 월 체감가` 직관 차감식으로 개편, 직원 제안서·고객 공유 뷰어 일반구매 중간 할인 내역 1:1 완전 대칭화 및 세로 스마트폰 일반·구독 시각 분리 강화 |
| **v99** | `himart-gguk2` `6ec60e1` | 2026-12-08 | 인스타·구독·랜딩 예약 DB 시트 자동 유입 파이프라인 복구: 본체 공식 v2 릴레이 최우선 호출 및 구버전 `getDisplayValues` 조기 루프 중단 제거·고장 URL 자가 치유, 부팅 즉시 IndexedDB 마스터 PIN 선행 복구, 과거 삭제 번호 고객의 이후 날짜 신규 재문의 차단 해제(`consolidateIncomingLeadsAcrossTabs` 일자 분리), 신규 유입 시 `신규` 탭 자동 포커싱 및 시트 원본 열기 링크 보정 |
| **v100 + quote-view v52** | `himart-gguk2` `c02dcc8` / `quote-view` `94b3805` | 2026-12-08 | 백업 탭(`_앱DB관리백업`) 통합 클라우드 DB 분리 및 인스타 시트 무간섭 읽기 전용 보호(GAS v3 + 클라이언트 즉시 차단), 일반구매 단계별 워터폴(`GeneralPriceWaterfallCard`: 할인소계→실결제가→사후환급소계→최종체감가), 구독·혼합 다중약정(36+60개월) 기간별 총액 및 전체 총액(`SubscriptionTermTotalsBox`), 전 구간 카드실적 시각 프로그레스 바(`CardSpendProgressBarBox`) 통일, 폴드8 울트라 펼친 모드 혼합견적 좌우 2단 분할 및 통합앱↔고객뷰어 1:1 화면 일치 |
| **v101 + quote-view v53** | `himart-gguk2` `337fd05` / `quote-view` `3d3a52c` | 2026-12-08 | 매장 POP 세트판매형(`package`) 다품목 구독 개편(`Hi구독플러스 72/90/108` 월 4·5·6만원권 도합 최대 12구좌 + 품목별 `36개월`·`60개월` 개별 약정 및 자동 차등 계산, `48개월`·`72개월` 삭제), 전 제안서 A4 초고화질 벡터 인쇄(`isPrinting` 스케일 해제·래스터화 그림자/필터 제거) 및 350+ DPI PNG/A4 PDF 저장 탑재, 혼합·구독 제안서 중복 부연 문구 정돈(통합앱↔고객뷰어 동시 반영) |
| **v102 + quote-view v54** | `himart-gguk2` `bf62a51` / `quote-view` `6a3bc16` | 2026-12-08 | 매장 POP 세트판매형 다품목 구독 5대 고도화(`1~36개월`·`37~60개월` 구간별 월 체감가 2단 분리, 프리드 월 납입금 카드 전월실적 인정 및 충족/추가사용액 자동 안내, 프리드 칸 120개월 만기 100% 환급금 표기 전환, 하단 가운데 `제휴카드 혜택` / `프리드지원금 혜택` 2단 분리, `계약금` 및 `총 체감가 원금` 표시) + 구독·혼합 견적기 3대 개선(삼성 제휴카드 1구간 전월실적 `30만원` 정정 및 `samsung-40` 하위 호환, 금액대별 캐시백 `삼성·신한` 선택 시에만 조건부 노출·산출, `추가 즉시할인(subInstantDiscount)` 입력칸 및 원금 차감·공유 코덱 1:1 동기화) |
| **v103 + quote-view v55** | `himart-gguk2` `d561ace` / `quote-view` `9b591f3` | 2026-12-08 | 전 제안서(일반·구독·혼합·롯데플랜·고객뷰어) 심플화 및 반응형 개편: ① 36·60개월 혼합 구독 시 월 합산 요금 제거 및 `1~36개월`·`37~60개월` 구간 요금 좌우 2열(`양옆`) 배치, ② 약정 원금 박스를 `약정 원금 합계 → 추가 즉시할인 → 5% 청구할인 → 구독지원금 총액 / 제휴카드 총 혜택 → 최종 혜택가` 직관 구조로 단순화, ③ 전 제안서 일시불·구독 모델명 인라인 숨김 및 개별 모델·금액 확인 팝업(`ProposalItemsPopupModal`) 탑재, ④ 폴드8 울트라 펼친 세로모드(712px)·스마트폰(360px)·PC 전 뷰포트 줄바꿈·글넘침 보정 및 프리드 법적 필수 안내 보존 정돈 |
| **v104** | `himart-gguk2` `150a7d3` | 2026-12-08 | 43~85인치 대형 TV 및 인쇄소급 POP 초고화질 업그레이드: ① TV 모션 MP4를 기존 720p(1280×720 · 4.5Mbps Baseline)에서 **True 4K UHD(3840×2160 · 36Mbps H.264 High Profile · 3x 네이티브 벡터 래스터 · 바이큐빅 보간)**로 9배 고해상도화, ② 실시간 TV 전체화면(`isTvOpen`) CSS `transform: scale` 텍스처 업스케일 블러 제거 및 네이티브 4K 벡터 `zoom` 적용, ③ 매장 POP PNG/PDF를 무변형 1:1 오프스크린 캡처(TV 4K `3840×2160`, A4/A3 `384~426 DPI`) 및 직접 인쇄(`@media print`) 96DPI 강등 방지 벡터 출력으로 격상, ④ 제품 실사 누끼(`820px → 2048px`), AI 실사 프록시(`920px → 2048px`), 커스텀 배경(`1080px → 2400px`) 및 구독·전시 POP PDF(손실 JPEG → 무손실 315~365+ DPI PNG) 전면 고화질화 |
| **v105** | `himart-gguk2` `2edf40d` | 2026-12-08 | 관리자 전용 예약 DB 딥링크(`?entry=db`) 직행 라우팅 지원: 인증된 관리자 기기(`!isFriendRestrictedMode() && isOwnerMarketingDbUnlocked()`, 부팅 시 IndexedDB 마스터 PIN 자동 복구 연동)에서만 `마케팅 DB관리` 탭(`marketing-db`)으로 즉시 진입하고 URL 쿼리를 자동 정리하며, 친구·비관리자 기기에서는 완전 무시 |
| **v106 + quote-view v56** | `himart-gguk2` `8c9e1c2` / `quote-view` | 2026-12-09 | ① 혼합·구독 제안서 및 고객 뷰어에서 36·60개월 혼합 약정 및 약정원금 단독 품목 시 누락되던 `원래의 월 구독료` 상시 노출·복원, ② 통합앱 제안서 및 고객 공유 뷰어를 단일 A4 원페이지 종이 문서 레이아웃으로 통합 정돈, ③ 전 제안서·직원 입력칸·고객 시뮬레이터 다중 색상 제거(기준가·중간할인 검정 잉크, 실결제가 진한 슬레이트, 최종 혜택가 `#1D4ED8` 단일 강조), ④ 구독·일반 프리드 혜택을 `웅진프리드 상조·라이프케어 결합 조건(별도 납입 · 만기 100% 환급)`과 상하 직결 표기 |
| **v107** | `himart-gguk2` `c2ccc2c` | 2026-12-10 | 매장 디자이너 POP 스튜디오 4대 테마(상시·한정·세트·전시) × 4종 시안(총 16종) 및 커스텀 POP 전면 리디자인: 메인 타이틀(`64~82px`)·최종 행사가/체감가(`108~150px`)·혜택 금액 초대형 시각 계층 확립(대화형 장문 타이틀 가독성 보장·세부 스펙 컴팩트화), 중복 올다크 시안 폐기 및 항목별 4가지 고유 색감·구도 완성, 4K 16:9 TV 송출 레이아웃 동시 최적화 |
| **v108** | `himart-gguk2` `0f9fad7` | 2026-12-10 | 안심케어·가전이사 조견표 하이브리드 AI 의미(Semantic) 연관 검색 엔진(`careTableAiSearch.ts`, `CareTableView.tsx`) 탑재: ① 정확한 명칭이 기억나지 않아도 매장 줄임말·상황 묘사(`벽 안뚫고 티비`, `김냉 청소`, `워시타워 분해`, `집에 쓰던 가전 수리보험`, `로청 수납장`, `아이폰 파손` 등)·초성·유사어로 0ms 즉시 매칭, ② 금액·인치·평수·거리(`250만원`, `75인치`, `34평`, `35km`) 구간 자동 판별 및 가입가능 조건 우선 랭킹, ③ Gemini AI 실시간 의미 해석·상담 주의사항 요약 및 연관 중분류 빠른 필터 칩 연동 |
| **v109** | `himart-gguk2` `81dde45` | 2026-12-10 | 롯데 플랜 계산기(`LottePlanCalcView.tsx`) 전면 고도화(일반·구독·혼합 계산기 1:1 최적화 패리티 달성): ① `입력 집중` · `제안서 미리보기` · `좌우 동시 보기` 3모드 반응형 스테이지 + 드래그 비율 구분선(`3:7`·`기본 44:56`·`5:5`·`6:4`) 및 좌우 독립 스크롤 탑재, ② 통합 스튜디오 컨트롤 바(`1안~최대 6안` 다중 비교·복제·삭제·단독 확정·실시간 안별 차액 비교 + `CRM 고객저장` 연동), ③ 전산 캡처 AI 스캔(`전산 사진 스캔` + `Ctrl+V` 클립보드 붙여넣기)·`L.Point 적립 합계`·`추가 혜택 항목(즉시할인/기타혜택)`·안별 `프리드 숨기기` 탑재, ④ 구형 다중 색상 레이아웃을 `v106` A4 원페이지 공식 종이 제안서(모노크롬+단일 `#1D4ED8` 블루 강조·`STEP 1` 품목 팝업·`STEP 2` 워터폴·36개월 명세서 흐름·고화질 PNG/A4 PDF/벡터 인쇄)로 통합 |
| **v110 + quote-view v57** | `himart-gguk2` `1377fc4` / `quote-view` `d2b2797` | 2026-12-10 | 5대 견적·플랜·시뮬레이터 업그레이드: ① 구독 제안서·혼합 제안서·고객 시뮬레이터 `월 구독 요금 및 할인 산출 내역` 내 제휴카드 혜택과 최종 월 체감 구독료 사이에 빨간 별표(`*`)로 `첫달 청구금(십원단위 일괄 합산)` 및 `이후 청구금(십원단위 제외 백원단위)` 안내(`SubscriptionFirstMonthBillingNotice`) 추가, ② 롯데 플랜 계산기(`LottePlanCalcView.tsx`) `STEP 1` 모델명·행사가 아래 `[일시불 · 2개월 · 3개월 · 4개월 · 5개월]` 할부 결제 버튼 추가, ③ 플랜 할부 결제 시 `1차 5% 청구할인 우선 차감 → 할부 분할 → 첫달 0원 청구(할부금 < 플랜할인 시) 및 잔여 플랜할인 나머지 회차 균등 청구할인` 엔진(`calculateLottePlanInstallmentSchedule`) 및 고객 시뮬레이터 연동, ④ 롯데 플랜 제안서·원장·카톡 문구를 `① 당일 결제가 → ② 청구·약정할인 후 실제 청구액(할부 시 첫달·월별 요약 + 별도 상세표 팝업 모달) → ③ 캐시백·적립 후 최종 혜택가` 3단계 스토리(`LottePlanTopThreeStageBanner` · `LottePlanStoryWaterfallCard` · `LottePlanInstallmentPopupModal`)로 개편, ⑤ 직원 구독 계산기 전용 `프리드 지원금 수령 기간(36개월 / 60개월)` 선택 버튼(고객 제안서·시뮬레이터 버튼 미노출) 및 60개월 구독 + 36개월 프리드 선택 시 `1~36개월 / 37~60개월` 2구간 월 체감가 자동 분리 산출 |
| **v111 + quote-view v58** | `himart-gguk2` / `quote-view` (현재 최신) | 2026-12-10 | 통합앱 전 제안서(일반·롯데플랜·구독·혼합·프리드 안내서) === 고객 시뮬레이터(`CustomerShareQuoteView` · `quote-view`) 100% 1:1 화면·반응형 구도 통일 및 전 사이즈 휴대폰(`320px~1440px`) 글넘침 제로화: ① 고객 시뮬레이터 `max-w-3xl`(`768px`) 병목 제거 및 `max-w-[920px]` A4 종이 폭 + `@min-[580px]` 다단 브레이크포인트 전 컴포넌트 통일(갤럭시 폴드8 울트라 펼침 가로·세로 모두 통합앱과 동일한 2단·3단 A4 구도 렌더링, 바형 휴대폰·폴드 접힘 `320~480px`은 1단 세로 자동 전환), ② 고객 시뮬레이터 구독 섹션 1 내부 `[상조결합+카드 · 상조결합만 · 제휴카드만]` 실시간 전환 바·마스트헤드(`LOTTE HIMART`·지점명·고객명·발행일)·`1~60개월` 배지·프리드 상세 안내 링크·인라인 유의사항 1:1 통합, ③ `.ledger-row` 스마트 플렉스 래핑 및 3단 미니 스탯·2단 구간 합계·상단 3단 요약·할부 팝업 테이블 등 전 뷰포트(`320px`~`1280px`) DOM 글넘침 0건 실증 완료 |
