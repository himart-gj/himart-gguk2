# 스마트 통합 상담 앱 수정 가이드 & 체크포인트 원장 (`MODIFICATION_MAP.md`)

이 문서는 기능 개선·버그 수정 시 전체 코드베이스를 처음부터 탐색하지 않고 **목표 구역 파일만 1턴에 바로 열어 안전하게 수정·배포·부분 복구**하기 위한 기준 지도입니다.

## 1. 6대 구역별 핵심 수정 파일

| 구역 | 담당 기능 | 핵심 파일 경로 |
| :--- | :--- | :--- |
| **구역 1. 구독·할인 계산기 & 고객 공유 견적서** | 일반·구독·혼합 계산식, 1안~6안 다중 비교, 직원 제안서 미리보기, 고객 공유 링크(`?s=`) | `src/types/proposal.ts`, `src/components/ControlPanel.tsx`, `src/components/ControlPanelSubscriptionSection.tsx`, `src/components/ProposalPreview.tsx`, `src/components/ProposalPreviewSubAndHybrid.tsx`, `src/components/ShareQuoteLinkModal.tsx`, `src/components/CustomerProposalSheet.tsx`, `src/components/CustomerShareQuoteView.tsx`, `src/utils/shareQuoteCodec.ts` |
| **구역 2. 매장 POP · 쇼카드 인쇄물** | 구독 POP & 매장 디자이너 POP 스튜디오(1~12월 테마·한정특가 2종·세트 일반/구독 분리·전시 2종·모델코드 AI 실사 누끼), 인쇄·PDF·엑셀·AI 스캔 | `src/pop/PopTypeSelectModal.tsx`, `src/pop/PopPrinterApp.tsx`, `src/pop/StorePopStudioView.tsx`, `src/pop/StorePopLeftSidebar.tsx`, `src/pop/StorePopArtboard.tsx`, `src/pop/StorePopArtboardPkgDisp.tsx`, `src/pop/StorePopVectorParts.tsx`, `src/pop/storePopStudioConfig.ts`, `src/pop/storePopAiCutout.ts`, `src/pop/PopCard.tsx`, `src/pop/ImageScannerModal.tsx` |
| **구역 3. 예약 DB 자동 유입 & 자동 문자** | 인스타·구독·일반랜딩 3대 시트 자동 유입 폴링, 첫인사 문자 템플릿·치환어 | `src/utils/marketingDbEngine.ts`, `src/utils/ownerDbSheetLinks.ts`, `src/utils/marketingDbStaticData.ts`, `src/components/MarketingDbManagerView.tsx`, `src/components/MarketingDbTabsAndGrid.tsx`, `src/components/MarketingDbModals.tsx` |
| **구역 4. 개인 CRM · 수당 정산 · 프리드 자동메일** | 내 고객 장부, 전표·프리드 가입번호(`HI+뒷7자리`) 스캔, 프리드 계약메일(36M/60M 변경) 자동발송, 수당 정산 | `src/crm/CrmApp.tsx`, `src/crm/components/CustomerCard.tsx`, `src/crm/components/CustomerDetailModal.tsx`, `src/crm/components/PreedOrderMailModal.tsx`, `src/crm/utils/preedOrderNo.ts`, `src/crm/utils/preedContractMail.ts`, `src/crm/utils/settlementEngine.ts`, `src/crm/services/userCrmCloudSync.ts` |
| **구역 5. 매장 공유 자료 & 친구 초대 관리** | 휴무표·안심케어·무이자·수당표 공유, 1회용 8자리 초대코드·원격 프로필·공유 AI 키 | `src/components/StoreAdminUploadHubModal.tsx`, `src/components/adminHub/StoreAdminFriendInvitesPanel.tsx`, `src/components/adminHub/useStoreAdminFriendsAndAi.ts`, `src/utils/friendAccessGuard.ts`, `src/utils/storeCloudSync.ts`, `src/utils/storeCloudAppsScriptCode.ts` |
| **구역 6. 공통 껍데기 · 보안 게이트 · PWA 버전** | 부팅 분기(`staff-app` / `customer-quote` / `public-gate`), 서비스워커 캐시 갱신, PWA 자동 복구 워치독 | `index.html`, `src/main.tsx`, `public/sw.js`, `src/App.tsx` |

## 2. 전용 고객 미니 뷰어(`himart-gj/quote-view`) 동시 동기화 철칙

- 직원 앱에서 발송하는 고객 공유 링크의 기본 도메인은 보안 분리된 전용 미니 뷰어 저장소(`himart-gj/quote-view` → `https://himart-gj.github.io/quote-view`)를 바라봅니다.
- 따라서 **구역 1의 고객 화면·디코더·제안서 시트·프리드 안내서**를 수정할 때는 반드시 두 저장소를 함께 배포합니다:
  1. **본체 직원용 통합앱 (`himart-gj/himart-gguk2`)**: `CustomerProposalSheet.tsx`, `CustomerShareQuoteView.tsx`, `ProposalPreviewSubAndHybrid.tsx`, `ProposalPreviewFreedGuide.tsx`, `shareQuoteCodec.ts`, `public/sw.js`, `src/main.tsx`
  2. **고객 전용 미니 뷰어 (`himart-gj/quote-view`)**: `src/components/CustomerProposalSheet.tsx`, `src/components/CustomerViewerRoot.tsx`, `src/components/ProposalPreviewFreedGuide.tsx`, `src/utils/viewerQuoteDecoder.ts`, `public/sw.js`, `src/main.tsx`

## 3. 회귀 버그 방지 수칙 (Gotchas)

1. **본체 클라우드 시트 PIN과 마케팅 DB PIN 절대 격리**:
   - 본체 통합 클라우드 시트(`resolveBuiltInMasterCloudSheetId()`)의 8자리 관리자 PIN(`himart_cloud_master_admin_pin_v1` + IndexedDB 백업)과 로컬 4자리 `#db` 잠금번호(`himart_gj_owner_db_pin_v1`), 마케팅 예약 DB 전용 웹앱 URL을 절대 혼합하거나 덮어쓰지 않습니다.
2. **1안 / 2안 다중 견적 독립성 유지**:
   - `generalPlans`가 2개 이상일 때는 이전 `compareModes`(`일반/구독` 교차 탭)가 다중 안을 덮어쓰지 않도록 차단하며, `hideSubPreed`·`hideHiPreed` 숨김 토글은 각 안별로 독립 적용(`syncActivePlanIntoGeneralPlans`)합니다.
   - 카드 단독 안(`0구좌`)에서는 `프리드 + 제휴카드` 결합 버튼·프리드 내역·상조 약관을 노출하지 않고 제휴카드 전용 UI로 렌더링합니다.
3. **모듈 최상단(Top-Level) 이벤트 리스너 및 순환 참조(TDZ) 금지**:
   - `gasApi.ts`, `userCrmCloudSync.ts` 등 코어 데이터 계층에서는 UI·AI·코덱 모듈(`shareQuoteCodec.ts`, `aiImageParser.ts` 등)을 끌어오는 복합 유틸 대신 무의존성 리프 모듈(`preedOrderNo.ts` 등)만 import합니다.
   - 유틸리티 모듈 최상단에서 외부 상수(`CONSULTANT_PROFILE_UPDATED_EVENT` 등)를 참조하는 `window.addEventListener(...)` 실행을 절대 두지 않습니다(Rollup 단일 번들 평가 순서에 따라 TDZ `ReferenceError`로 초기 부팅이 중단될 수 있음).
4. **공개 저장소 시크릿 비노출**:
   - 평문 구글 시트 ID, Apps Script 배포 URL, 관리자 PIN, 초대코드, 고객 개인정보를 코드·문서·커밋 메시지에 기록하지 않습니다.
5. **배포 및 부분 롤백 절차**:
   - 배포 시 `public/sw.js`와 `src/main.tsx`의 버전 번호를 `+1` 동기화합니다.
   - 특정 구역 수정 후 이상 발생 시 전체 앱을 되돌리지 않고 아래 `Stable Checkpoints`의 직전 정상 커밋에서 해당 구역 파일만 복원합니다.

## 4. Stable Checkpoints (안정 시점 원장)

| 버전 | 저장소 및 커밋 SHA | 일자 | 핵심 안정화 내역 |
| :--- | :--- | :--- | :--- |
| **v81** | `himart-gguk2` `4946950` | 2026-12-03 | 마케팅 DB 예약 유입 및 기본 통합 상담 기능 기준점 |
| **v82** | `himart-gguk2` `af070df` | 2026-12-03 | 본체 클라우드 시트 8자리 관리자 PIN 저장소 분리 및 친구 목록 조회 복구 |
| **v83** | `himart-gguk2` `a7a7339` | 2026-12-03 | 월 구독료 십만원·백만원 단위 카드 글자 넘침 및 '월' 줄바꿈 깨짐 해결 |
| **v84 + quote-view v47** | `himart-gguk2` `3029cd9` / `quote-view` `520b535` | 2026-12-03 | 구독 1안(카드 단독)·2안(프리드 추가) 완전 격리, 카드 단독 시 프리드 문구·약관 제거 및 2단 적응형 UI 동기화 |
| **v86** | `himart-gguk2` `39144fc` | 2026-12-03 | 프리드 가입번호 스캔·자동메일(`v85`) 유지 + 순환 참조 TDZ 부팅 백화 현상 근본 해결(`preedOrderNo.ts` 분리) + PWA 부팅 자동 복구 워치독 탑재 |
| **v87 + quote-view v48** | `himart-gguk2` `80194b2` / `quote-view` `fefac98` | 2026-12-03 | 구독 제휴카드 혜택 구분(`롯데·신한 캐시백(현금입금)` / `우리·삼성 청구할인`) 제안서·고객뷰어 일괄 반영, 고객 견적서 URL 상단 원 월요금 제거 및 하단 상세 내역 정리 |
| **v88** | `himart-gguk2` `fd955c0` | 2026-12-04 | `구독 POP` 메뉴명을 `POP 출력`으로 개편하고 `구독 POP / 전시 POP` 선택 팝업 추가, 시안 A 전시 상품 POP 및 3대 인쇄 규격 탑재 |
| **v89 + quote-view v49** | `himart-gguk2` `4d7fefe` / `quote-view` | 2026-12-04 | 직원 구독 제안서 상단 3분할 카드 제거 후 단일 월 체감 히어로 카드 + `[프리드 + 제휴카드 / 프리드만 / 제휴카드만]` 3버튼 직관화, 고객 뷰어 상단 1·2·3안 카드 월·총 체감가 단독 표기 및 `'덤'`/`(30만원)` 표현 제거, 양쪽 히어로 카드 내 `총 계약금` 명시, 롯데카드 5%(최대 5만원 통합 1회 한도 · 60개월 포함 시 60개월 계약금 기준 / 36개월 단독 시 36개월 기준) 원 구독료 취소선 반영 표기 |
| **v90** | `himart-gguk2` `9989dfb` | 2026-12-04 | 메인 메뉴 POP 선택 팝업을 `구독 POP / 매장 POP` 2원 체계로 개편하고, 매장 POP에 1~12월 에디토리얼 테마 12종 · 한정특가 2종(스포트라이트/시그니처 바우처) · 세트판매(제품 실사 터치 드래그·크기조절 무대 + 세트 전용 구독/제휴카드/프리드 혜택 칸) · 신규 리디자인 전시상품 2종(컨디션 보증서/클리어런스) 및 지점명 자유 수정·4대 규격(A4·A5 2분할·A3·16:9 TV) 디자이너 스튜디오 탑재 |
| **v91** | `himart-gguk2` (현재 최신) | 2026-12-04 | 매장 POP 1~12월 60-30-10 색감 전면 재조율 및 7종 전용 조형 분리(월별 아치 쇼룸 / 한정특가 도어버스터·VIP바우처 / 일반 쇼룸 세트 vs 로얄 코발트 구독 세트 / 전시 정품보증서·클리어런스), 기본 탑재 더미 제품 완전 삭제 및 통합앱 Gemini API 실사 자동 검색·페더링 누끼 탑재, 구독 POP(`PopCard.tsx`) 4만원(`플러스72`) 단독 계산 및 가전지원금 하단 직원용 `4*구좌수` 숫자 표기 반영 |
