# 통합 상담 앱 수정 가이드 & 안정 체크포인트 (MODIFICATION_MAP)

이 문서는 `himart-gj/himart-gguk2` 저장소의 기능을 **6대 독립 구역**으로 나누어, 업그레이드·버그 수정 시 전체 파일을 뒤지지 않고 목표 파일만 즉시 수정하고 필요시 특정 구역만 안전하게 부분 복구하기 위한 기준 지도입니다.

## 1. 6대 구역 핵심 파일 바로가기

| 구역 | 담당 기능 | 핵심 수정 파일 |
| :--- | :--- | :--- |
| **구역 1. 구독·할인 계산기 & 고객 공유 뷰어** | 일반·구독·혼합 수식, 프리드 구좌 계산, 직원용 제안서, 고객 공유 링크(`?s=`, `?q=`) | `src/types/proposal.ts`<br>`src/components/ProposalPreviewSubAndHybrid.tsx`<br>`src/components/ProposalPreview.tsx`<br>`src/components/ProposalPreviewFreedGuide.tsx`<br>`src/components/MultiModeComparisonSection.tsx`<br>`src/components/ControlPanel.tsx`<br>`src/components/ControlPanelSubscriptionSection.tsx`<br>`src/components/CustomerShareQuoteView.tsx`<br>`src/components/CustomerProposalSheet.tsx`<br>`src/utils/shareQuoteCodec.ts` |
| **구역 2. 매장 POP · 쇼카드 인쇄물** | A4·분할 쇼카드 레이아웃, 가격표 AI 스캔, 인쇄 여백·배율 제어 | `src/pop/PopCard.tsx`<br>`src/pop/PopPrinterApp.tsx`<br>`src/pop/ImageScannerModal.tsx` |
| **구역 3. 예약 DB 자동 유입 & 자동 문자** | 인스타·구독·일반랜딩 3대 시트 폴링, 플랫폼·목적별 첫인사 문자 자동 치환 | `src/utils/marketingDbEngine.ts`<br>`src/utils/ownerDbSheetLinks.ts`<br>`src/utils/marketingDbStaticData.ts`<br>`src/components/MarketingDbManagerView.tsx`<br>`src/components/MarketingDbTabsAndGrid.tsx`<br>`src/components/MarketingDbModals.tsx` |
| **구역 4. 개인 CRM · 수당 정산** | 개인 고객 장부, 전표 스캔, 모델 수당·상품권 정산, 개인 시트 백업 | `src/crm/CrmApp.tsx`<br>`src/crm/components/CrmSalesAndIncentivePanel.tsx`<br>`src/crm/components/CustomerCard.tsx`<br>`src/crm/utils/settlementEngine.ts`<br>`src/crm/services/userCrmCloudSync.ts` |
| **구역 5. 매장 공유 자료 & 친구 초대 관리** | 4대 공유 자료(휴무표·안심케어·무이자·수당표), 8자리 초대코드·기기 권한, 통합 클라우드 브릿지 | `src/components/StoreAdminUploadHubModal.tsx`<br>`src/components/adminHub/StoreAdminFriendInvitesPanel.tsx`<br>`src/components/adminHub/useStoreAdminFriendsAndAi.ts`<br>`src/utils/friendAccessGuard.ts`<br>`src/utils/storeCloudSync.ts`<br>`src/utils/storeCloudAppsScriptCode.ts` |
| **구역 6. 공통 껍데기 · 보안 게이트 · PWA 버전** | 앱 부팅 분기, 비인증 접근 차단 게이트, 서비스워커 캐시 갱신 | `src/main.tsx`<br>`public/sw.js`<br>`src/App.tsx`<br>`src/index.css` |

## 2. 회귀 버그 방지 불변 원칙 (Gotchas)

1. **클라우드 시트 및 PIN 저장소 절대 격리**
   - 본체 통합 클라우드 시트(`resolveBuiltInMasterCloudSheetId()`)의 8자리 관리자 PIN(`himart_cloud_master_admin_pin_v1` + IndexedDB 백업)과 로컬 4자리 `#db` 잠금번호(`himart_gj_owner_db_pin_v1`), 마케팅 DB 전용 웹앱 URL(`himart_gj_marketing_db_state_v1`)은 절대 서로 덮어쓰지 않습니다.
2. **직원용 제안서와 고객 공유 뷰어 대칭 반영**
   - 체감가 수식·단계별 카드·줄바꿈·단위 표기를 수정할 때는 직원용 미리보기(`ProposalPreviewSubAndHybrid.tsx`, `ProposalPreview.tsx`)와 고객 모바일 뷰어(`CustomerProposalSheet.tsx`, `CustomerShareQuoteView.tsx`) 양쪽을 항상 함께 검증합니다.
3. **십만원·백만원 단위 금액 넘침 및 줄쪼개짐 방어**
   - 3단·4단 카드 격자에서는 고정 큰 폰트 대신 자릿수(`>= 100,000`, `>= 1,000,000`) 및 컨테이너 쿼리(`@container`) 반응형 크기를 사용하고, `'월 + 숫자 + 원'`과 `'(30만원 구간)'`, `'약정 원금 0,000,000원'` 같은 의미 단위는 `whitespace-nowrap` 또는 `\u00A0`로 묶어 중간 줄쪼개짐을 차단합니다.
4. **공개 저장소 민감정보 평문 기재 금지**
   - 평문 구글 시트 ID, Apps Script 배포 URL, 관리자 PIN, 초대코드, 고객 실명·연락처는 코드나 문서에 직접 기록하지 않습니다.
5. **배포 시 3종 동기화 & 부분 롤백 우선**
   - 배포마다 `public/sw.js`(`CACHE_NAME`, `DATA_CACHE_NAME`)와 `src/main.tsx`(`APP_BUILD_VERSION`, `./sw.js?v=XX`) 버전을 동일하게 `+1` 올립니다.
   - 특정 구역에서 문제가 생기면 전체를 되돌리지 말고 아래 체크포인트 커밋에서 해당 구역 파일만 복원해 새 버전으로 배포합니다.

## 3. 안정 체크포인트 원장 (Stable Checkpoints)

| 빌드 버전 | 기준 커밋 SHA | 대상 구역 | 핵심 안정화 내역 (복구 기준점) |
| :--- | :--- | :--- | :--- |
| **v83** | `10e5add65d25ca858ee0caa27b551b60bf4e726f` | 구역 1 · 6 | 직원용 제안서·고객 공유 뷰어 십만원·백만원대 월요금 우측 테두리 넘침 차단(화살표 열 압축 + 자릿수·컨테이너 반응형 타이포), `(30만원 구간)`·`약정 원금`·`'월'` 단독 줄쪼개짐 방지 및 모바일 하단 고정 바 2줄 정렬 |
| **v82** | `af070dfb76c741c02044f321adc948567069642e` | 구역 5 · 6 | 본체 통합 클라우드 시트 8자리 관리자 PIN 전용 저장소(IndexedDB 이중 백업) 분리, 공식 중계 웹앱 URL 최우선 연결 및 친구 관리 탭 인라인 즉시 복구 배너 |
| **v81** | `515bef7933b62884d8664191add44915e07bb852` | 구역 3 · 5 | 본체 통합 클라우드 시트 ID 하드락 고정(`spreadsheetId` 명시 전달) 및 마케팅 DB 시트 URL과의 교차 오염 영구 차단 |
| **v79** | `5c4cdebeddd1f84f228e36b1ba93ba54b008d953` | 구역 3 | 인스타·구독·일반랜딩 예약 DB 유입 채널·상담목적 자동 감지 첫인사 문자 변환 및 기본 저장 템플릿 간결화 |
