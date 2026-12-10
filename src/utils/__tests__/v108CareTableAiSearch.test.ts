import assert from 'node:assert/strict';
import test from 'node:test';
import { CareTableItem } from '../careTableParser';
import {
  AiCareSearchInsight,
  extractQueryNumericSpecs,
  mergeLocalAndAiCareResults,
  smartSearchCareItems,
} from '../careTableAiSearch';

const SAMPLE_CARE_ITEMS: CareTableItem[] = [
  {
    id: 'c-kimchi-1',
    sheetType: '안심케어',
    folderKey: 'cleaning',
    folderLabel: '1. 가전청소 · 케어십 · 소모품',
    section: '가전청소 일회성',
    category: '김치냉장고',
    name: '스탠드형 (300L 이상)',
    code: 'CLN-KIMCHI-300',
    price: '109,000원',
    note: '파트너사: 케이크린 070-7178-8444',
  },
  {
    id: 'c-washtower-1',
    sheetType: '안심케어',
    folderKey: 'cleaning',
    folderLabel: '1. 가전청소 · 케어십 · 소모품',
    section: '가전청소 일회성',
    category: '세탁기',
    name: '워시타워 · 원바디 일체형',
    code: 'CLN-WASHTOWER-01',
    price: '219,000원',
    note: '파트너사: 케이크린 070-7178-8444',
  },
  {
    id: 'c-rice-1',
    sheetType: '안심케어',
    folderKey: 'cleaning',
    folderLabel: '1. 가전청소 · 케어십 · 소모품',
    section: '소모품 정기배송(케어십)',
    category: '밥솥패킹',
    name: '쿠쿠/쿠첸 10인용 패킹 교체',
    code: 'SUB-PACKING-10',
    price: '19,900원',
    note: '담당부서: 수리클리닝팀',
  },
  {
    id: 'w-hi-100',
    sheetType: '안심케어',
    folderKey: 'warranty',
    folderLabel: '2. 보증 · 파손 · 교체 · 수리보험',
    section: '하이워런티 단독형 [하이마트케어 대체]',
    category: '하이워런티 단독형',
    name: '제품금액 100만원~200만원 미만 (5년 연장보증)',
    code: 'HW-5Y-100',
    price: '45,000원',
    note: 'DB손해보험 1588-2355',
  },
  {
    id: 'w-hi-200',
    sheetType: '안심케어',
    folderKey: 'warranty',
    folderLabel: '2. 보증 · 파손 · 교체 · 수리보험',
    section: '하이워런티 단독형 [하이마트케어 대체]',
    category: '하이워런티 단독형',
    name: '제품금액 200만원~300만원 미만 (5년 연장보증)',
    code: 'HW-5Y-200',
    price: '69,000원',
    note: 'DB손해보험 1588-2355',
  },
  {
    id: 'w-allcare-1',
    sheetType: '안심케어',
    folderKey: 'warranty',
    folderLabel: '2. 보증 · 파손 · 교체 · 수리보험',
    section: '가전수리 올케어',
    category: '34대 가전수리 올케어',
    name: '보유 가전 34종 고장수리 보장',
    code: 'ALLCARE-34',
    price: '129,000원',
    note: '어드민랩 02-1588-2355',
  },
  {
    id: 'w-mobile-android',
    sheetType: '안심케어',
    folderKey: 'warranty',
    folderLabel: '2. 보증 · 파손 · 교체 · 수리보험',
    section: '모바일케어보험',
    category: '모바일케어보험',
    name: '신규 자급제 스마트폰 파손보장',
    code: 'MOB-CARE-01',
    price: '79,000원',
    note: '신한EZ손해보험 1544-0615 (애플 가입불가)',
  },
  {
    id: 'w-mobile-iphone',
    sheetType: '안심케어',
    folderKey: 'warranty',
    folderLabel: '2. 보증 · 파손 · 교체 · 수리보험',
    section: '중고 모바일파손보험',
    category: '중고 모바일파손보험',
    name: '액정·파손 보장형',
    code: 'MOB-USED-IP',
    price: '59,000원',
    note: '롯데손해보험 02-6320-4933 (1년 2회 / 아이폰 가입가능)',
  },
  {
    id: 'r-nodrill-75',
    sheetType: '안심케어',
    folderKey: 'reform',
    folderLabel: '3. 맞춤 수납장 · 무타공TV · 배관 · 창호',
    section: '무타공 벽걸이TV',
    category: '무타공 벽걸이TV',
    name: '65~79인치 무타공 시공 + 셋톱숨김',
    code: 'NODRILL-TV-75',
    price: '220,000원',
    note: '콘크리트/타일 벽면 무손상 시공',
  },
  {
    id: 'r-cabinet-robot',
    sheetType: '안심케어',
    folderKey: 'reform',
    folderLabel: '3. 맞춤 수납장 · 무타공TV · 배관 · 창호',
    section: '맞춤 수납장 01 (케이크린)',
    category: '냉장고장 리폼',
    name: '냉장고장 + 로봇청소기장 하부 리폼',
    code: 'CAB-ROBOT-01',
    price: '330,000원',
    note: '케이크린 1877-2242',
  },
  {
    id: 'm-grout-34',
    sheetType: '안심케어',
    folderKey: 'movein',
    folderLabel: '4. 입주청소 · 줄눈 · 사전점검 · 포장이사 · 홈케어',
    section: '줄눈시공',
    category: '욕실+현관 패키지',
    name: '30~39평 기준 줄눈시공',
    code: 'GROUT-3039',
    price: '350,000원',
    note: '퍼펙트홈',
  },
  {
    id: 'mv-ac-2in1',
    sheetType: '가전이사',
    folderKey: 'moving',
    folderLabel: '6. 가전이사 · 철거 · 재설치 · 거리코드',
    section: '에어컨 가전이사',
    category: '에어컨 (2in1)',
    name: '2in1 에어컨 철거 + 재설치',
    code: 'MV-AC-2IN1',
    price: '160,000원',
    note: '기본 배관 별도',
  },
  {
    id: 'mv-dist-30',
    sheetType: '가전이사',
    folderKey: 'moving',
    folderLabel: '6. 가전이사 · 철거 · 재설치 · 거리코드',
    section: '가전이사 거리코드',
    category: '거리추가',
    name: '30~50km 이동 거리비',
    code: 'DISTANCE-3050',
    price: '30,000원',
    note: '유형: 거리코드',
  },
];

test('1. 정확한 명칭 대신 매장 줄임말·상황 묘사로 검색해도 정확한 코드가 1순위로 매칭된다', () => {
  // "벽 안뚫고 75인치 티비 설치 뭐였지" -> 무타공 벽걸이TV 65~79인치
  const noDrill = smartSearchCareItems(SAMPLE_CARE_ITEMS, '벽 안뚫고 75인치 티비 설치 뭐였지');
  assert.ok(noDrill.results.length > 0, '무타공 TV 결과가 반환되어야 함');
  assert.equal(noDrill.results[0].item.code, 'NODRILL-TV-75');

  // "김냉 청소" -> 김치냉장고 청소
  const kimchi = smartSearchCareItems(SAMPLE_CARE_ITEMS, '김냉 청소');
  assert.equal(kimchi.results[0].item.code, 'CLN-KIMCHI-300');

  // "세탁기 건조기 붙어있는거 분해세척" -> 워시타워 일체형 청소
  const washTower = smartSearchCareItems(SAMPLE_CARE_ITEMS, '세탁기 건조기 붙어있는거 분해세척');
  assert.equal(washTower.results[0].item.code, 'CLN-WASHTOWER-01');

  // "집에 있는 가전 다 고쳐주는 수리보험" -> 34대 가전수리 올케어
  const allCare = smartSearchCareItems(SAMPLE_CARE_ITEMS, '집에 있는 가전 수리보험');
  assert.equal(allCare.results[0].item.code, 'ALLCARE-34');

  // "로청 수납장" -> 냉장고장 + 로봇청소기장 리폼
  const robotCab = smartSearchCareItems(SAMPLE_CARE_ITEMS, '로청 수납장');
  assert.equal(robotCab.results[0].item.code, 'CAB-ROBOT-01');

  // "투인원 에어컨 이전설치" -> 에어컨 가전이사 (2in1)
  const ac2in1 = smartSearchCareItems(SAMPLE_CARE_ITEMS, '투인원 에어컨 이전설치');
  assert.equal(ac2in1.results[0].item.code, 'MV-AC-2IN1');

  // "타일 사이 메꾸는거 34평" -> 줄눈시공 30~39평
  const grout = smartSearchCareItems(SAMPLE_CARE_ITEMS, '타일 사이 메꾸는거 34평');
  assert.equal(grout.results[0].item.code, 'GROUT-3039');
});

test('2. 금액·인치·평수·km 구간 자동 판별 및 아이폰 가입가능 우선 노출이 정확히 작동한다', () => {
  const specs = extractQueryNumericSpecs('250만원짜리 냉장고 5년 연장보증');
  assert.equal(specs.manwon, 250);

  // 250만원 -> 100~200만원 미만(HW-5Y-100)이 아닌 200~300만원 미만(HW-5Y-200)이 1순위
  const warranty250 = smartSearchCareItems(SAMPLE_CARE_ITEMS, '250만원짜리 냉장고 5년 연장보증');
  assert.equal(warranty250.results[0].item.code, 'HW-5Y-200');

  // 35키로 거리 -> DISTANCE-3050 1순위
  const dist35 = smartSearchCareItems(SAMPLE_CARE_ITEMS, '35키로 이동거리 코드');
  assert.equal(dist35.results[0].item.code, 'DISTANCE-3050');

  // 아이폰 파손보험 -> '애플 가입불가'보다 '아이폰 가입가능'(MOB-USED-IP)이 1순위
  const iphoneIns = smartSearchCareItems(SAMPLE_CARE_ITEMS, '아이폰 파손보험');
  assert.equal(iphoneIns.results[0].item.code, 'MOB-USED-IP');
});

test('3. 초성 검색 및 Gemini AI 의미 분석 결과 병합(mergeLocalAndAiCareResults)이 정상 작동한다', () => {
  const chosung = smartSearchCareItems(SAMPLE_CARE_ITEMS, 'ㅁㅌㄱ');
  assert.ok(chosung.results.some((r) => r.item.code === 'NODRILL-TV-75'));

  const aiMock: AiCareSearchInsight = {
    intentSummary: '압력밥솥 고무패킹 정기교체 소모품 케어십 상품입니다.',
    matchedIds: ['c-rice-1'],
    matchedSections: ['소모품 정기배송(케어십)'],
    matchedCategories: ['밥솥패킹'],
    relatedKeywords: ['밥솥패킹', '내솥'],
    modelUsed: 'gemini-3.5-flash-lite',
  };

  const merged = mergeLocalAndAiCareResults(
    SAMPLE_CARE_ITEMS,
    [],
    aiMock,
    '밥솥 김 샐 때 바꾸는 고무'
  );
  assert.equal(merged[0].item.code, 'SUB-PACKING-10');
  assert.equal(merged[0].isAiRecommended, true);
});
