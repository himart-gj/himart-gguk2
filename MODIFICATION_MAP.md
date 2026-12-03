# 롯데하이마트 경기광주점 스마트 통합 상담 앱 수정 구역 지도 & 복구 체크포인트

본 문서는 통합 상담 앱(`himart-gj/himart-gguk2`) 기능 업그레이드 및 버그 수정 시 전체 코드베이스를 탐색하지 않고 **대상 파일 1~3개를 즉시 열람하여 수정·배포**하기 위한 공식 내비게이션 원장입니다.

## 1. 요청 키워드별 즉시 열람 파일 (Quick Jump)

| 요청 주제 / 키워드 | 1순위 열람 파일 | 함께 확인할 연관 파일 |
| :--- | :--- | :--- |
| 구독 36·60개월 체감가, 프리드 구좌, 총 구매가 수식 | `src/types/proposal.ts` | `src/components/ProposalPreviewSubAndHybrid.tsx`, `src/components/CustomerShareQuoteView.tsx` |
| 일반 할인 견적서, 카드 캐시백·상품권 조건 입력 | `src/components/ControlPanel.tsx` | `src/components/ProposalPreview.tsx`, `src/components/LottePlanCalcView.tsx` |
| 고객 공유 링크 화면 (`?s=`, `?q=`), 모바일 견적서 | `src/components/CustomerShareQuoteView.tsx` | `src/components/CustomerProposalSheet.tsx`, `src/utils/shareQuoteCodec.ts` |
| 매장 POP, 쇼카드, A4 가격표 인쇄 | `src/pop/PopCard.tsx` | `src/pop/PopPrinterApp.tsx`, `src/pop/ImageScannerModal.tsx` |
| 인스타·구독·일반랜딩 예약 DB 자동 유입 | `src/utils/marketingDbEngine.ts` | `src/components/MarketingDbManagerView.tsx`, `src/utils/ownerDbSheetLinks.ts` |
| 예약 고객 자동 첫인사 문자(SMS) 문구·치환어 | `src/utils/marketingDbStaticData.ts` | `src/components/MarketingDbModals.tsx`, `src/components/MarketingDbTabsAndGrid.tsx` |
| 개인 CRM 고객 장부, 전표 업로드, 모델 수당 정산 | `src/crm/CrmApp.tsx` | `src/crm/components/CrmSalesAndIncentivePanel.tsx`, `src/crm/utils/settlementEngine.ts` |
| 친구 초대 관리, 허용 기기수, 공유 API 키, 본체 시트 PIN | `src/components/StoreAdminUploadHubModal.tsx` | `src/utils/friendAccessGuard.ts`, `src/components/adminHub/useStoreAdminFriendsAndAi.ts` |
| 매장 4대 공유 자료 (휴무표·안심케어·무이자·수당표) 동기화 | `src/utils/storeCloudSync.ts` | `src/utils/storeCloudAppsScriptCode.ts`, `src/components/adminHub/StoreAdminDatasetCardsGrid.tsx` |
| 휴무표 달력·배너·AI 일정 명령 | `src/components/ScheduleModal.tsx` | `src/components/ScheduleModalBody.tsx`, `src/components/scheduleEngine.ts` |
| 앱 초기 보안 게이트, PWA 캐시 버전 강제 갱신 | `src/main.tsx` | `public/sw.js`, `src/App.tsx` |

## 2. 6대 핵심 구역 상세 코드 지도

### 구역 1. 구독 · 혜택 계산기 & 고객 공유 견적 뷰어

- **수식·데이터 모델 본체**: `src/types/proposal.ts` (약정 구간별 월 체감 구독료, 1~36개월 합계, 37~60개월 초과입금/월요금 합계, 최종 체감 구매가 연산)
- **직원용 제안서 화면**:
  - `src/components/ProposalPreviewSubAndHybrid.tsx`: 구독 단독 및 혼합 제안서 카드 UI
  - `src/components/ProposalPreview.tsx`: 일반 구매 제안서 UI
  - `src/components/ProposalPreviewFreedGuide.tsx`: 구독프리드 100% 만기 환급 안내 탭
  - `src/components/ProposalComplianceBlocks.tsx`: 제안서 하단 약정·유의사항 블록
- **좌측/상단 조건 입력 패널**:
  - `src/components/ControlPanel.tsx`, `src/components/ControlPanelSubscriptionSection.tsx`
  - `src/components/LottePlanCalcView.tsx`, `src/components/MultiModeComparisonSection.tsx`
- **고객 공유 링크 전용 뷰어**:
  - `src/components/CustomerShareQuoteView.tsx`: 고객 스마트폰 공유 링크(`?s=`, `?q=`) 전용 독립 화면 및 비인증 루트 차단 게이트(`PublicZeroTrustGateRoot`)
  - `src/components/CustomerProposalSheet.tsx`, `src/components/ShareQuoteLinkModal.tsx`, `src/utils/shareQuoteCodec.ts`

### 구역 2. 매장 POP · 쇼카드 인쇄물 (`src/pop/`)

- `src/pop/PopPrinterApp.tsx`: POP 목록 관리, A4 인쇄 레이아웃 컨테이너 및 일괄 출력 제어
- `src/pop/PopCard.tsx`: 개별 쇼카드·포스터 타이포그래피, 배색, 가격 티켓 렌더링
- `src/pop/ImageScannerModal.tsx`: 실물 가격표/전표 사진 AI 인식 모달
- `src/pop/excel.ts`, `src/pop/types.ts`: 엑셀 일괄 업로드 파서 및 POP 데이터 타입

### 구역 3. 예약 DB 자동 유입 & 문자(SMS) 템플릿

- `src/utils/marketingDbEngine.ts`: 3대 예약 고객 시트(인스타 광고 DB, 구독 상담 DB, 일반 매장 랜딩 DB) 60초 자동 폴링, 중복 제거, 유입 배지 매핑 엔진
- `src/utils/marketingDbStaticData.ts`: 플랫폼·상담목적별 자동 변환 첫인사 문자 템플릿 기본값 및 로컬 저장 템플릿 자동 마이그레이션
- `src/components/MarketingDbManagerView.tsx`, `src/components/MarketingDbTabsAndGrid.tsx`, `src/components/MarketingDbModals.tsx`: 인스타 DB 관리 메뉴 UI, 필터 그리드, 고정문자 편집 모달
- `src/utils/ownerDbSheetLinks.ts`: 예약 DB 3종 시트 및 본체 통합 클라우드 시트 식별자 XOR 난독화 헬퍼 (`isReservedLeadDbSheetId`, `resolveBuiltInMasterCloudSheetId`)

### 구역 4. 개인 CRM · 판매 장부 · 수당 정산 (`src/crm/`)

- `src/crm/CrmApp.tsx`, `src/crm/components/CrmMainBodyView.tsx`, `src/crm/components/CrmKanbanAndAnalytics.tsx`: 개인 CRM 메인 대시보드 및 칸반 보드
- `src/crm/components/CustomerCard.tsx`, `src/crm/components/CompactCustomerCard.tsx`, `src/crm/components/CustomerDetailModal.tsx`, `src/crm/components/NewCustomerModal.tsx`, `src/crm/components/SaveToCrmModal.tsx`, `src/crm/components/SMSModal.tsx`: 고객별 상담·배송 관리 및 CRM 문자 발송
- `src/crm/components/CrmSalesAndIncentivePanel.tsx`, `src/crm/components/CrmModelIncentiveTabSection.tsx`, `src/crm/components/SlipBatchUploadModal.tsx`, `src/crm/components/GiftCardRewardDetailModal.tsx`: 판매 전표 일괄 스캔, 모델별 수당, 상품권 리워드 정산
- `src/crm/utils/settlementEngine.ts`, `src/crm/utils/settlementSheetParser.ts`, `src/crm/utils/giftCardRewardEngine.ts`, `src/crm/services/userCrmCloudSync.ts`: 정산 연산 및 개인 CRM 암호화 볼트 백업

### 구역 5. 매장 4대 공유 자료 & 친구 초대 · 권한 관리

- `src/components/StoreAdminUploadHubModal.tsx`: `매장 자료 · 초대 관리` 통합 모달 (초대 관리 탭 기본 진입, 본체 시트 8자리 마스터 PIN 원탭 재연결 배너 포함)
- `src/components/adminHub/`:
  - `StoreAdminFriendInvitesPanel.tsx`, `useStoreAdminFriendsAndAi.ts`: 초대코드 발급, 기기수 변경, 휴무표 열람 ON/OFF, Gemini API 키 공유, 1회성 공지 멘트
  - `StoreAdminDatasetCardsGrid.tsx`, `useStoreAdminDatasetHandlers.ts`: 휴무표·모델수당·안심케어·무이자할부 4종 업로드/재전송
  - `StoreAdminCloudBridgeBox.tsx`: 클라우드 설정 및 Apps Script 코드 복사
- `src/utils/friendAccessGuard.ts`: 기기 고유 토큰(IndexedDB), 친구 세션 하트비트, 본체 8자리 마스터 PIN 영구 분리(`CLOUD_MASTER_ADMIN_PIN_KEY` + IndexedDB), 공식 릴레이 URL 1순위 라우팅
- `src/utils/storeCloudSync.ts`, `src/utils/storeCloudAppsScriptCode.ts`: 본체 통합 클라우드 시트 통신 브릿지 및 독립형 Apps Script(`Code.gs`) 원본 템플릿
- `src/components/ScheduleModal.tsx`, `src/components/CareTableView.tsx`, `src/components/CardInstallmentModal.tsx`, `src/components/PartnerManualViewerModal.tsx`, `src/components/AiCommandModal.tsx`: 매장 공유 자료 조회 화면

### 구역 6. 앱 공통 껍데기 · 보안 게이트 · PWA 배포

- `src/main.tsx`: 부트 모드 분기(`customer-quote` / `public-gate` / `staff-app`), `APP_BUILD_VERSION`, 서비스워커 등록(`sw.js?v=XX`) 및 강제 캐시 초기화(`forceRefreshAppNow`)
- `public/sw.js`: PWA 서비스워커 캐시 이름(`CACHE_NAME`, `DATA_CACHE_NAME`)
- `src/App.tsx`, `src/components/AppHeaderAndHome.tsx`, `src/components/AppMainShellView.tsx`, `src/components/AppGlobalModals.tsx`: 상단 네비게이션, 홈 퀵메뉴, 전역 모달 연결
- `.github/workflows/deploy.yml`: `main` 브랜치 푸시 시 Vite 프로덕션 빌드 및 GitHub Pages 자동 배포

## 3. 수정 · 배포 시 필수 안전 수칙 (Regression Guardrails)

1. **본체 클라우드 시트와 마케팅 예약 DB 완전 격리**:
   - 본체 통합 클라우드 DB(`resolveBuiltInMasterCloudSheetId()`)에는 매장 4대 공유 자료와 `_친구기기_접근관리`가 저장되며 **8자리 관리자 PIN**(`himart_cloud_master_admin_pin_v1` / IndexedDB)으로 인증합니다.
   - 인스타·구독·일반랜딩 예약 DB 동기화(`marketingDbEngine.ts`)나 로컬 4자리 `#db` 잠금 해제가 `himart_care_gh_sync_config_v1` 또는 `himart_cloud_master_admin_pin_v1`을 절대 덮어쓰지 않도록 격리를 유지합니다.
2. **직원용 제안서와 고객 공유 뷰어 동시 점검**:
   - 구독/할인 금액 표시나 문구를 바꿀 때는 직원 화면(`ProposalPreviewSubAndHybrid.tsx` 또는 `ProposalPreview.tsx`)과 고객 공유 화면(`CustomerShareQuoteView.tsx`) 양쪽에 누락 없이 반영되었는지 확인합니다.
3. **배포 시 버전 번호 3종 동기화**:
   - 코드 수정 후 배포할 때는 태블릿/휴대폰 PWA 캐시가 즉시 교체되도록 아래 3곳을 같은 버전 번호(`v83`, `v84`...)로 함께 올립니다:
     1) `public/sw.js` 상단 `CACHE_NAME` / `DATA_CACHE_NAME`
     2) `src/main.tsx` 상단 `APP_BUILD_VERSION` 및 `./sw.js?v=XX`
     3) 본 문서 하단 **버전별 정상 작동 복구 시점 원장**
4. **공개 저장소 보안 준수**:
   - 평문 구글 시트 ID, Apps Script URL, 관리자 PIN, 초대코드, 고객 실명·연락처를 소스 코드나 문서에 직접 기록하지 않습니다.

## 4. 버전별 정상 작동 복구 시점 원장 (Stable Checkpoints)

특정 구역 수정 후 이상이 생기면 전체 앱을 되돌리지 않고 아래 검증된 기준 커밋에서 해당 구역 파일만 복원하여 10초 안에 롤백할 수 있습니다.

| 버전 | 검증 완료일 (KST) | 커밋 SHA | 핵심 정상 작동 내용 (복구 기준점) |
| :--- | :--- | :--- | :--- |
| **`v82`** | 2026-12-02 | `af070dfb76c741c02044f321adc948567069642e` | **[현재 안정 기준점]** 본체 클라우드 시트 8자리 마스터 PIN 영구 분리(IndexedDB 이중 백업), 초대 관리 탭 즉시 재연결 바, 공식 릴레이 URL 1순위 고정 |
| **`v81`** | 2026-12-02 | `515bef7933b62884d8664191add44915e07bb852` | 본체 통합 클라우드 DB 시트 고정 및 마케팅 예약 DB 백그라운드 동기화 덮어쓰기 원천 차단 |
| **`v79`** | 2026-12-02 | `5c4cdebeddd1f84f228e36b1ba93ba54b008d953` | 구독 제안서·고객 공유 뷰어 36·60개월 합계/최종 체감 구매가 개편, 3대 예약 DB 자동 유입 및 자동 첫인사 문자 템플릿 v3 적용 |
