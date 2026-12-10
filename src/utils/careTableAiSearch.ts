import { GoogleGenAI } from '@google/genai';
import {
  ensureEffectiveGeminiApiKey,
  GEMINI_FAST_TEXT_MODELS,
  generateContentWithTier1Retry,
  shouldTryLocalBackendApi,
} from './aiImageParser';
import { CareFolderKey, CareTableDataset, CareTableItem } from './careTableParser';

// ============================================================================
// 안심케어 · 가전이사 조견표 전용 하이브리드 AI 의미(Semantic) 검색 엔진
// 1단계 (0ms 즉시): 매장 실무 줄임말·별칭·증상·초성·오타 + 금액/인치/평수/거리 구간 자동 매칭
// 2단계 (Gemini AI): 모호하거나 서술형인 질문을 실제 조견표 분류·코드와 의미적으로 매칭 + 주의사항 요약
// ============================================================================

export interface CareConceptCluster {
  id: string;
  label: string;
  triggers: string[];
  targets: string[];
  preferredFolders?: CareFolderKey[];
}

export const CARE_CONCEPT_CLUSTERS: readonly CareConceptCluster[] = [
  // --- 품목 별칭 · 줄임말 · 브랜드 모델명 ---
  {
    id: 'kimchi-fridge',
    label: '김치냉장고',
    triggers: ['김냉', '김치냉장고', '뚜껑형', '스탠드김치', '스탠드형김치', '딤채', '김치통'],
    targets: ['김치냉장고', '김냉', '스탠드형', '뚜껑형'],
  },
  {
    id: 'fridge',
    label: '냉장고',
    triggers: ['냉장고', '양문형', '4도어', '포도어', '원도어', '비스포크냉장고', '오브제냉장고', '얼음정수기냉장고'],
    targets: ['냉장고', '양문형', '4도어', '일반냉장고'],
  },
  {
    id: 'washtower-combo',
    label: '워시타워·일체형 세탁건조',
    triggers: [
      '워시타워',
      '원바디',
      '워시콤보',
      '올인원세탁',
      '일체형세탁',
      '세탁건조기',
      '세탁기건조기합쳐진',
      '세탁기건조기붙어있는',
      '세탁기랑건조기붙은',
      '위아래붙은세탁기',
      '직렬설치',
      '타워형세탁',
    ],
    targets: ['워시타워', '원바디', '일체형', '올인원', '드럼세탁기', '세탁기', '건조기'],
  },
  {
    id: 'top-load-washer',
    label: '통돌이·일반세탁기',
    triggers: ['통돌이', '전자동', '일반세탁기', '아기사랑', '꼬망스', '미니세탁기'],
    targets: ['일반세탁기', '통돌이', '전자동', '세탁기'],
  },
  {
    id: 'drum-washer',
    label: '드럼세탁기',
    triggers: ['드럼', '드럼세탁기', '트윈워시'],
    targets: ['드럼세탁기', '드럼', '세탁기'],
  },
  {
    id: 'dryer',
    label: '의류건조기',
    triggers: ['건조기', '의류건조기', '빨래건조기'],
    targets: ['건조기', '의류건조기'],
  },
  {
    id: 'styler',
    label: '의류관리기(스타일러·에어드레서)',
    triggers: ['스타일러', '에어드레서', '의류관리기', '옷관리기', '스팀옷장'],
    targets: ['의류관리기', '스타일러', '에어드레서'],
  },
  {
    id: 'dishwasher',
    label: '식기세척기',
    triggers: ['식세기', '식기세척기', '설거지기', '빌트인식세기'],
    targets: ['식기세척기', '식세기'],
  },
  {
    id: 'range-induction',
    label: '전기레인지·인덕션',
    triggers: ['인덕션', '하이라이트', '전기렌지', '전기레인지', '가스렌지', '가스레인지', '쿡탑'],
    targets: ['전기레인지', '인덕션', '가스레인지', '레인지'],
  },
  {
    id: 'ac-2in1',
    label: '2in1·멀티 에어컨',
    triggers: ['투인원', '2in1', '2인1', '멀티에어컨', '멀티형', '스탠드벽걸이', '홈멀티'],
    targets: ['2in1', '멀티', '스탠드', '벽걸이', '에어컨'],
  },
  {
    id: 'ac-system',
    label: '시스템·천장형 에어컨',
    triggers: ['시스템에어컨', '천장형', '천정형', '원웨이', '포웨이', '1way', '4way', '천장에어컨', '빌트인에어컨'],
    targets: ['시스템', '천정형', '천장형', '1way', '4way', '에어컨'],
  },
  {
    id: 'ac-general',
    label: '에어컨(벽걸이·스탠드·창문형)',
    triggers: ['에어컨', '벽걸이에어컨', '스탠드에어컨', '창문형에어컨', '창문형', '이동식에어컨', '냉방기'],
    targets: ['에어컨', '벽걸이', '스탠드', '창문형'],
  },
  {
    id: 'tv-display',
    label: 'TV(벽걸이·스탠드)',
    triggers: ['티비', 'tv', '텔레비전', '티비이', '올레드', 'oled', 'qled', '네오큐엘이디', '더프레임'],
    targets: ['tv', '벽걸이', '스탠드'],
  },
  {
    id: 'robot-vacuum',
    label: '로봇·무선청소기',
    triggers: ['로청', '로봇청소기', '로보락', '드리미', '에코백스', '물걸레로봇', '무선청소기', '다이슨', '코드제로', '비스포크제트'],
    targets: ['로봇청소기', '청소기', '수납장'],
  },
  {
    id: 'laptop-pc',
    label: '노트북·태블릿PC',
    triggers: ['노트북', '랩탑', '맥북', '그램', '갤북', '갤럭시북', '노트북보험', '노트북파손', '배터리교체'],
    targets: ['노트북', '노트북 케어보험', 'pc'],
    preferredFolders: ['warranty'],
  },
  {
    id: 'mobile-phone',
    label: '휴대폰·모바일 보험',
    triggers: ['휴대폰', '핸드폰', '스마트폰', '모바일', '자급제', '갤럭시', '폴드', '플립', '폰보험', '액정파손', '액정깨짐'],
    targets: ['모바일케어보험', '중고 모바일파손보험', '모바일', '파손'],
    preferredFolders: ['warranty'],
  },
  {
    id: 'iphone-used-mobile',
    label: '아이폰·중고폰 파손보험',
    triggers: ['아이폰', '애플폰', '아이폰보험', '아이폰파손', '중고폰', '중고모바일', '중고휴대폰'],
    targets: ['중고 모바일파손보험', '아이폰', '모바일케어보험'],
    preferredFolders: ['warranty'],
  },
  {
    id: 'rice-cooker-parts',
    label: '밥솥 패킹·내솥 정기배송',
    triggers: ['밥솥', '압력밥솥', '쿠쿠', '쿠첸', '고무패킹', '패킹', '밥솥고무', '내솥', '밥솥내솥', '김새는'],
    targets: ['밥솥', '패킹', '내솥', '소모품 정기배송'],
    preferredFolders: ['cleaning'],
  },
  {
    id: 'air-purifier-hood-bidet-mattress',
    label: '공청기·후드·비데·매트리스',
    triggers: ['공청기', '공기청정기', '주방후드', '렌지후드', '환풍기', '비데', '매트리스', '메트리스', '침대청소', '진드기'],
    targets: ['공기청정기', '후드', '비데', '매트리스', '소모품'],
  },

  // --- 서비스 유형 · 상황 · 증상 기반 매핑 ---
  {
    id: 'appliance-cleaning',
    label: '가전 분해세척·클리닝',
    triggers: [
      '분해세척', '완전분해', '분해청소', '클리닝', '크리닝', '세척', '가전청소',
      '에어컨청소', '세탁기청소', '냉장고청소', '김냉청소', '김치냉장고청소', '건조기청소',
      '식세기청소', '스타일러청소', '비데청소', '후드청소', '매트리스청소', '공청기청소',
      '곰팡이냄새', '내부청소', '살균세척',
    ],
    targets: ['가전청소 일회성', '가전청소 다회성(케어십)', '가전청소', '케어십'],
    preferredFolders: ['cleaning'],
  },
  {
    id: 'careship-multi',
    label: '다회성 정기케어(케어십)',
    triggers: ['케어십', '캐어십', '다회성', '정기케어', '정기관리', '정기배송', '방문관리'],
    targets: ['다회성(케어십)', '정기배송(케어십)', '케어십'],
    preferredFolders: ['cleaning'],
  },
  {
    id: 'hi-warranty',
    label: '하이워런티 연장보증',
    triggers: [
      '하이워런티',
      '워런티',
      '워런트',
      '연장보증',
      '보증연장',
      '무상보증',
      '5년보증',
      '3년보증',
      '4년보증',
      '하트케어',
      '하이마트케어',
      '무상as',
      '무상수리보증',
    ],
    targets: ['하이워런티 단독형', '하이워런티', '하이마트케어'],
    preferredFolders: ['warranty'],
  },
  {
    id: 'all-care-34',
    label: '34대 가전수리 올케어',
    triggers: [
      '올케어',
      '34대',
      '34종',
      '34개',
      '가전수리',
      '수리보험',
      '집에있는가전',
      '쓰던가전',
      '기존가전',
      '여러대수리',
      '고장수리보험',
      '어드민랩',
    ],
    targets: ['가전수리 올케어', '올케어'],
    preferredFolders: ['warranty', 'package'],
  },
  {
    id: 'damage-insurance',
    label: '가전 파손보장보험',
    triggers: ['파손보험', '파손보장', '깨졌을때', '깨짐보험', '패널깨짐', '충격파손', '떨어뜨림', '자기부담금'],
    targets: ['가전 파손보장보험', '파손보장', '파손보험'],
    preferredFolders: ['warranty'],
  },
  {
    id: 'replacement-service',
    label: '가전교체서비스',
    triggers: ['가전교체', '교체서비스', '새제품교체', '새거교체', '교체보험', '볼트테크'],
    targets: ['가전교체서비스', '가전교체'],
    preferredFolders: ['warranty'],
  },
  {
    id: 'no-drill-tv',
    label: '무타공 벽걸이TV 시공',
    triggers: [
      '무타공',
      '벽안뚫고',
      '벽을안뚫고',
      '안뚫고',
      '타공안하고',
      '타공없이',
      '못안박고',
      '구멍안뚫고',
      '콘크리트안뚫고',
      '타일안뚫고',
      '선매립',
      '선숨김',
      '선정리',
      '셋톱숨김',
      '셋탑숨김',
      '벽걸이시공',
    ],
    targets: ['무타공 벽걸이TV', '무타공', '벽걸이TV'],
    preferredFolders: ['reform', 'package'],
  },
  {
    id: 'custom-cabinet',
    label: '맞춤 수납장·냉장고장 리폼',
    triggers: [
      '수납장',
      '맞춤장',
      '냉장고장',
      '김냉장',
      '식세기장',
      '로청장',
      '로봇청소기장',
      '오븐장',
      '틈새장',
      '홈바장',
      '주방장리폼',
      '싱크대리폼',
      '가구장',
      '장짜기',
      '케이크린장',
      '닥터매직',
    ],
    targets: ['맞춤 수납장', '수납장', '케이크린', '닥터매직'],
    preferredFolders: ['reform', 'package'],
  },
  {
    id: 'home-repair',
    label: '집수리·복원 서비스',
    triggers: ['집수리', '마루복원', '상판연마', '인조대리석', '찍힘복원', '문짝수리', '경첩'],
    targets: ['집수리 서비스', '집수리'],
    preferredFolders: ['reform'],
  },
  {
    id: 'pipe-cleaning',
    label: '보일러·수도 배관청소',
    triggers: ['배관', '배관청소', '보일러배관', '수도배관', '수도관', '난방배관', '녹물', '수압약함', '난방불량'],
    targets: ['보일러', '수도', '배관'],
    preferredFolders: ['reform', 'package'],
  },
  {
    id: 'window-screen-film',
    label: '방충망·유리난간·열차단필름',
    triggers: [
      '방충망',
      '미세방충망',
      '창문벌레',
      '벌레차단',
      '안전방충망',
      '추락방지',
      '유리난간',
      '열차단필름',
      '단열필름',
      '창문썬팅',
      '자외선차단',
      '윈도우케어',
      '코끼리시스템',
    ],
    targets: ['윈도우 CARE', '방충망', '유리난간', '열차단필름', '윈도우'],
    preferredFolders: ['reform'],
  },
  {
    id: 'movein-cleaning',
    label: '입주·이사청소',
    triggers: ['입주청소', '이사청소', '거주청소', '신축청소', '새집청소', '한샘청소', '크린토피아'],
    targets: ['입주청소', '한샘', '크린토피아'],
    preferredFolders: ['movein', 'package'],
  },
  {
    id: 'grout-inspection',
    label: '줄눈시공·신축 사전점검',
    triggers: [
      '줄눈',
      '줄눈시공',
      '타일줄눈',
      '타일사이',
      '타일틈',
      '메꾸는',
      '백시멘트',
      '화장실줄눈',
      '욕실곰팡이',
      '사전점검',
      '하자점검',
      '신축하자',
      '입주전점검',
      '퍼펙트홈',
    ],
    targets: ['줄눈', '사전점검', '퍼펙트홈'],
    preferredFolders: ['movein'],
  },
  {
    id: 'packing-moving-homecare',
    label: '포장이사·층간소음매트·새집증후군·보안',
    triggers: [
      '포장이사',
      '이삿짐',
      '통인이사',
      '통인',
      '층간소음',
      '소음매트',
      '아기매트',
      '유아매트',
      '새집증후군',
      '피톤치드',
      '캡스',
      'adt',
      '씨씨티비',
      'cctv',
      '도어캠',
    ],
    targets: ['포장이사', '통인', '층간소음', '새집증후군', 'ADT', '캡스'],
    preferredFolders: ['movein'],
  },
  {
    id: 'discount-pack',
    label: '서비스할인 패키지(PACK)',
    triggers: ['패키지', '팩코드', 'pack', '묶음할인', '결합할인', '세트할인', '올케어패키지'],
    targets: ['서비스할인 패키지', 'PACK-'],
    preferredFolders: ['package'],
  },
  {
    id: 'appliance-moving',
    label: '가전이사·철거·재설치',
    triggers: [
      '가전이사',
      '이전설치',
      '이사설치',
      '이동설치',
      '가전옮기기',
      '철거',
      '재설치',
      '분리설치',
      '집안이동',
      '층간이동',
      '가정이동',
      '위치이동',
    ],
    targets: ['가전이사', '철거', '재설치', '설치', '층간', '이전'],
    preferredFolders: ['moving'],
  },
  {
    id: 'ac-extra-install',
    label: '에어컨 추가설치비(배관·앵글·냉매)',
    triggers: ['추가설치비', '배관연장', '앵글', '실외기앵글', '냉매충전', '가스충전', '진공작업', '타공비', '위험수당', '사다리차'],
    targets: ['에어컨 추가설치비', '추가설치', '배관', '앵글', '냉매'],
    preferredFolders: ['moving'],
  },
  {
    id: 'moving-distance',
    label: '가전이사 거리코드(DISTANCE)',
    triggers: ['거리코드', 'distance', '이동거리', '거리비', '거리추가', '키로수', '킬로수', '시외이동', '장거리이사'],
    targets: ['가전이사 거리코드', 'DISTANCE', '거리'],
    preferredFolders: ['moving'],
  },
];

// 대화형 불용어 (검색 의도를 해치지 않도록 토큰 매칭에서 제외)
const CONVERSATIONAL_STOPWORDS = new Set([
  '뭐였지',
  '뭐더라',
  '뭐지',
  '뭐야',
  '뭔가',
  '뭔지',
  '그거',
  '이거',
  '저거',
  '있잖아',
  '있나요',
  '있나',
  '있어',
  '있는거',
  '하는거',
  '해주는거',
  '되는거',
  '같은거',
  '관련',
  '관련된',
  '관련된거',
  '대한',
  '관한',
  '코드',
  '모델코드',
  '상품코드',
  '단품코드',
  '조견표',
  '안심케어',
  '단가',
  '가격',
  '금액',
  '요금',
  '비용',
  '얼마',
  '얼마야',
  '얼마지',
  '얼마인가요',
  '알려줘',
  '찾아줘',
  '보여줘',
  '검색',
  '좀',
  '혹시',
  '그냥',
  '약간',
  '짜리',
  '정도',
  '기준',
]);

// 한글 초성 추출 (예: '김치냉장고' -> 'ㄱㅊㄴㅈㄱ')
const CHOSUNG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

export function extractChosung(str: string): string {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i) - 0xac00;
    if (code >= 0 && code < 11172) {
      out += CHOSUNG_LIST[Math.floor(code / 588)];
    } else if (/[ㄱ-ㅎ]/.test(str[i])) {
      out += str[i];
    }
  }
  return out;
}

function isPureChosungToken(token: string): boolean {
  return token.length >= 2 && /^[ㄱ-ㅎ]+$/.test(token);
}

// 한국어 조사 제거 (명사 끝 글자 훼손 방지)
const PROTECTED_NOUN_ENDINGS = [
  '세탁기', '건조기', '청소기', '식세기', '공청기', '관리기', '정수기', '제습기', '가습기',
  '비데', '보일러', '에어컨', '냉장고', '노트북', '모바일', '유리', '수리', '거리', '타워',
];

function stripKoreanJosa(token: string): string {
  if (token.length <= 2) return token;
  for (const noun of PROTECTED_NOUN_ENDINGS) {
    if (token === noun) return token;
  }
  return token.replace(
    /(?:이랑|으로|에서|부터|까지|처럼|같은|짜리|정도|하고|이나|은|는|이|가|을|를|에|로|도|만)$/,
    ''
  );
}

// 2-gram 유사도 (가벼운 오타 허용: '캐어십' <-> '케어십', '메트리스' <-> '매트리스', '워런트' <-> '워런티')
function normalizeKoreanVowelConfusions(s: string): string {
  return s
    .replace(/ㅐ/g, 'ㅔ')
    .replace(/캐/g, '케')
    .replace(/매/g, '메')
    .replace(/렌/g, '레인')
    .replace(/천장/g, '천정')
    .replace(/크리닝/g, '클리닝')
    .replace(/워런트/g, '워런티');
}

function bigrams(s: string): Set<string> {
  const res = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) {
    res.add(s.slice(i, i + 2));
  }
  return res;
}

function fuzzyTokenHit(token: string, hayCompact: string): boolean {
  if (token.length < 3) return false;
  const normTok = normalizeKoreanVowelConfusions(token);
  const normHay = normalizeKoreanVowelConfusions(hayCompact);
  if (normHay.includes(normTok)) return true;
  if (token.length >= 4) {
    const bgs = Array.from(bigrams(normTok));
    if (bgs.length === 0) return false;
    const hitCount = bgs.filter((bg) => normHay.includes(bg)).length;
    return hitCount / bgs.length >= 0.66;
  }
  return false;
}

// ============================================================================
// 숫자 + 단위(만원/원, 인치/형, 평, km/키로) 구간 판별기
// ============================================================================

export interface QueryNumericSpecs {
  manwon?: number; // 예: "250만원" -> 250
  inch?: number;   // 예: "75인치" -> 75
  pyeong?: number; // 예: "34평" -> 34
  km?: number;     // 예: "35km" -> 35
}

export function extractQueryNumericSpecs(rawQuery: string): QueryNumericSpecs {
  const q = rawQuery.replace(/,/g, '');
  const specs: QueryNumericSpecs = {};

  // 1) 금액: 250만원, 250만, 2500000원
  const manMatch = q.match(/(\d+(?:\.\d+)?)\s*만\s*원?/);
  if (manMatch) {
    specs.manwon = parseFloat(manMatch[1]);
  } else {
    const wonMatch = q.match(/(\d{5,9})\s*원/);
    if (wonMatch) {
      specs.manwon = parseFloat(wonMatch[1]) / 10000;
    }
  }

  // 2) 화면 크기: 75인치, 75형
  const inchMatch = q.match(/(\d{2,3})\s*(?:인치|형|inch)/i);
  if (inchMatch) {
    specs.inch = parseInt(inchMatch[1], 10);
  }

  // 3) 면적: 34평, 34평형
  const pyeongMatch = q.match(/(\d{1,3})\s*평(?:형)?/);
  if (pyeongMatch) {
    specs.pyeong = parseInt(pyeongMatch[1], 10);
  }

  // 4) 거리: 35km, 35키로, 35킬로
  const kmMatch = q.match(/(\d{1,4})\s*(?:km|키로|킬로)/i);
  if (kmMatch) {
    specs.km = parseInt(kmMatch[1], 10);
  }

  return specs;
}

function parseManwonValue(numStr: string, unitStr?: string): number {
  const n = parseFloat(numStr.replace(/,/g, ''));
  if (!Number.isFinite(n)) return NaN;
  if (unitStr && unitStr.includes('만')) return n;
  if (n >= 10000) return n / 10000;
  return n;
}

function matchManwonInText(text: string, targetManwon: number): 'exact' | 'mismatch' | 'none' {
  const clean = text.replace(/,/g, '');

  // 패턴 1: "100만~200만", "100만원 ~ 200만원 미만", "1000000~2000000", "100~200만원"
  const rangeRe = /(\d+(?:\.\d+)?)\s*(만원|만|원)?\s*(?:이상)?\s*[~\-∼]\s*(\d+(?:\.\d+)?)\s*(만원|만|원)\s*(미만|이하)?/g;
  let foundRange = false;
  let m: RegExpExecArray | null;
  while ((m = rangeRe.exec(clean)) !== null) {
    const u2 = m[4] || '';
    const u1 = m[2] || u2;
    const minVal = parseManwonValue(m[1], u1);
    const maxVal = parseManwonValue(m[3], u2);
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) continue;
    foundRange = true;
    const isExclusiveUpper = m[5] === '미만';
    if (
      targetManwon >= minVal &&
      (isExclusiveUpper ? targetManwon < maxVal : targetManwon <= maxVal)
    ) {
      return 'exact';
    }
  }

  // 패턴 2: 원 단위 순수 숫자 범위 (예: "2000000 ~ 3000000")
  const rawWonRangeRe = /(\d{6,9})\s*[~\-∼]\s*(\d{6,9})/g;
  while ((m = rawWonRangeRe.exec(clean)) !== null) {
    const minVal = parseFloat(m[1]) / 10000;
    const maxVal = parseFloat(m[2]) / 10000;
    foundRange = true;
    if (targetManwon >= minVal && targetManwon <= maxVal) {
      return 'exact';
    }
  }

  // 패턴 3: 단방향 상/하한 ("50만원 미만", "500만원 이상", "300만원 이하")
  const lowerOnly = clean.match(/(\d+(?:\.\d+)?)\s*(만원|만|원)\s*(이상|초과)/);
  const upperOnly = clean.match(/(\d+(?:\.\d+)?)\s*(만원|만|원)\s*(미만|이하)/);
  if (lowerOnly && !upperOnly && !foundRange) {
    const minVal = parseManwonValue(lowerOnly[1], lowerOnly[2]);
    foundRange = true;
    const ok = lowerOnly[3] === '초과' ? targetManwon > minVal : targetManwon >= minVal;
    if (ok) return 'exact';
  }
  if (upperOnly && !lowerOnly && !foundRange) {
    const maxVal = parseManwonValue(upperOnly[1], upperOnly[2]);
    foundRange = true;
    const ok = upperOnly[3] === '미만' ? targetManwon < maxVal : targetManwon <= maxVal;
    if (ok) return 'exact';
  }

  // 패턴 4: 단일 한도/기준 금액 ("보장한도 300만원")
  const singleCap = clean.match(/(?:한도|금액)\s*(\d+(?:\.\d+)?)\s*(만원|만)/);
  if (singleCap && !foundRange) {
    const capVal = parseManwonValue(singleCap[1], singleCap[2]);
    foundRange = true;
    if (Math.abs(capVal - targetManwon) <= 30) return 'exact';
  }

  return foundRange ? 'mismatch' : 'none';
}

function matchUnitRangeInText(
  text: string,
  targetVal: number,
  unitPattern: string
): 'exact' | 'mismatch' | 'none' {
  const clean = text.replace(/,/g, '');
  let found = false;

  const rangeRe = new RegExp(
    `(\\d+)\\s*(?:${unitPattern})?\\s*(?:이상)?\\s*[~\\-∼]\\s*(\\d+)\\s*(?:${unitPattern})\\s*(미만|이하)?`,
    'gi'
  );
  let m: RegExpExecArray | null;
  while ((m = rangeRe.exec(clean)) !== null) {
    const minV = parseInt(m[1], 10);
    const maxV = parseInt(m[2], 10);
    found = true;
    const exclusive = m[3] === '미만';
    if (targetVal >= minV && (exclusive ? targetVal < maxV : targetVal <= maxV)) {
      return 'exact';
    }
  }

  const lowerRe = new RegExp(`(\\d+)\\s*(?:${unitPattern})\\s*(이상|초과|~)`, 'i');
  const upperRe = new RegExp(`(\\d+)\\s*(?:${unitPattern})\\s*(미만|이하)`, 'i');
  const lm = clean.match(lowerRe);
  const um = clean.match(upperRe);
  if (lm && !um && !found) {
    const minV = parseInt(lm[1], 10);
    found = true;
    if (lm[2] === '초과' ? targetVal > minV : targetVal >= minV) return 'exact';
  }
  if (um && !lm && !found) {
    const maxV = parseInt(um[1], 10);
    found = true;
    if (um[2] === '미만' ? targetVal < maxV : targetVal <= maxV) return 'exact';
  }

  const exactSingleRe = new RegExp(`(?:^|[^\\d])(\\d+)\\s*(?:${unitPattern})(?![~\\-∼\\d])`, 'i');
  const sm = clean.match(exactSingleRe);
  if (sm && !found) {
    const v = parseInt(sm[1], 10);
    found = true;
    if (v === targetVal) return 'exact';
  }

  return found ? 'mismatch' : 'none';
}

// ============================================================================
// 로컬 하이브리드 시맨틱 스코어링 (0ms 즉시 응답)
// ============================================================================

export interface ScoredCareSearchItem {
  item: CareTableItem;
  score: number;
  matchReason?: string;
  isAiRecommended?: boolean;
}

export interface LocalSemanticSearchSummary {
  results: ScoredCareSearchItem[];
  detectedConcepts: string[];
  numericBadges: string[];
  shouldAutoInvokeAi: boolean;
}

export function smartSearchCareItems(
  items: CareTableItem[],
  rawQuery: string,
  options?: {
    restrictFolder?: CareFolderKey | null;
    maxResults?: number;
  }
): LocalSemanticSearchSummary {
  const qTrim = (rawQuery || '').trim();
  if (!qTrim || items.length === 0) {
    return {
      results: [],
      detectedConcepts: [],
      numericBadges: [],
      shouldAutoInvokeAi: false,
    };
  }

  const qLower = qTrim.toLowerCase();
  const qCompact = qLower.replace(/\s+/g, '');
  const numericSpecs = extractQueryNumericSpecs(qTrim);

  const numericBadges: string[] = [];
  if (numericSpecs.manwon !== undefined) numericBadges.push(`${numericSpecs.manwon}만원 구간`);
  if (numericSpecs.inch !== undefined) numericBadges.push(`${numericSpecs.inch}인치 구간`);
  if (numericSpecs.pyeong !== undefined) numericBadges.push(`${numericSpecs.pyeong}평 구간`);
  if (numericSpecs.km !== undefined) numericBadges.push(`${numericSpecs.km}km 구간`);

  // 1) 활성 도메인 개념 클러스터 감지
  const activeClusters = CARE_CONCEPT_CLUSTERS.filter((cluster) =>
    cluster.triggers.some((trig) => {
      const tLow = trig.toLowerCase();
      const tCompact = tLow.replace(/\s+/g, '');
      return qLower.includes(tLow) || qCompact.includes(tCompact);
    })
  );

  const detectedConcepts = Array.from(new Set(activeClusters.map((c) => c.label)));

  // 2) 의미 있는 핵심 토큰 분리 (조사·불용어·단위 숫자 토큰 정제)
  const rawTokens = qLower
    .split(/[\s,/·()+]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const meaningfulTokens: string[] = [];
  for (const tok of rawTokens) {
    if (CONVERSATIONAL_STOPWORDS.has(tok)) continue;
    // 이미 숫자 스펙으로 추출된 순수 단위 토큰(예: '250만원', '75인치')은 범위 매처가 전담
    if (/^\d+(?:\.\d+)?(?:만원|만|원|인치|형|평|평형|km|키로|킬로)(?:짜리)?$/i.test(tok)) {
      continue;
    }
    const stripped = stripKoreanJosa(tok);
    if (!stripped || CONVERSATIONAL_STOPWORDS.has(stripped)) continue;
    meaningfulTokens.push(stripped);
  }

  const scored: ScoredCareSearchItem[] = [];
  let literalAllTokensHitCount = 0;

  for (const item of items) {
    if (options?.restrictFolder && item.folderKey !== options.restrictFolder) {
      continue;
    }

    const codeLow = (item.code || '').toLowerCase();
    const nameLow = (item.name || '').toLowerCase();
    const catLow = (item.category || '').toLowerCase();
    const secLow = (item.section || '').toLowerCase();
    const noteLow = (item.note || '').toLowerCase();
    const folderLow = (item.folderLabel || '').toLowerCase();

    const coreText = `${secLow} ${catLow} ${nameLow} ${codeLow}`;
    const fullText = `${coreText} ${noteLow} ${(item.price || '').toLowerCase()} ${folderLow}`;
    const coreCompact = coreText.replace(/\s+/g, '');
    const fullCompact = fullText.replace(/\s+/g, '');
    const coreChosung = extractChosung(`${item.section}${item.category}${item.name}`);

    let score = 0;
    const reasons: string[] = [];

    // (A) POS 모델코드 직접 매칭 최우선
    if (codeLow === qLower || codeLow === qCompact) {
      score += 320;
      reasons.push('모델코드 일치');
    } else if (qCompact.length >= 2 && codeLow.includes(qCompact)) {
      score += 180;
      reasons.push('코드 포함');
    }

    // (B) 원문 구절 직접 일치
    if (qCompact.length >= 2 && coreCompact.includes(qCompact)) {
      score += 130;
      literalAllTokensHitCount++;
    } else if (
      rawTokens.length > 0 &&
      rawTokens.every((t) => fullText.includes(t))
    ) {
      score += 105;
      literalAllTokensHitCount++;
    }

    // (C) 개별 핵심 토큰 매칭 (초성 · 오타 퍼지 포함)
    let matchedTokenCount = 0;
    for (const tok of meaningfulTokens) {
      if (isPureChosungToken(tok)) {
        if (coreChosung.includes(tok)) {
          score += 55;
          matchedTokenCount++;
          reasons.push('초성 일치');
        }
        continue;
      }

      if (codeLow.includes(tok)) {
        score += 75;
        matchedTokenCount++;
      } else if (catLow.includes(tok) || nameLow.includes(tok)) {
        score += 52;
        matchedTokenCount++;
      } else if (secLow.includes(tok)) {
        score += 42;
        matchedTokenCount++;
      } else if (noteLow.includes(tok)) {
        score += 24;
        matchedTokenCount++;
      } else if (fuzzyTokenHit(tok, coreCompact)) {
        score += 34;
        matchedTokenCount++;
        reasons.push('유사어 매칭');
      }
    }

    if (meaningfulTokens.length >= 2 && matchedTokenCount === meaningfulTokens.length) {
      score += 45;
    }

    // (D) 도메인 개념·별칭 클러스터 매칭 ("김냉" -> "김치냉장고", "벽 안뚫고" -> "무타공 벽걸이TV")
    let matchedClusterCount = 0;
    for (const cluster of activeClusters) {
      let clusterHit = false;
      for (const target of cluster.targets) {
        const tLow = target.toLowerCase();
        const tComp = tLow.replace(/\s+/g, '');
        if (catLow.includes(tLow) || nameLow.includes(tLow) || coreCompact.includes(tComp)) {
          score += 64;
          clusterHit = true;
          break;
        }
        if (secLow.includes(tLow) || noteLow.includes(tLow) || fullCompact.includes(tComp)) {
          score += 46;
          clusterHit = true;
          break;
        }
      }
      if (clusterHit) {
        matchedClusterCount++;
        if (
          cluster.preferredFolders &&
          cluster.preferredFolders.includes(item.folderKey)
        ) {
          score += 22;
        }
        if (!reasons.includes(`연관: ${cluster.label}`)) {
          reasons.push(`연관: ${cluster.label}`);
        }
      }
    }

    // 복수 개념 교집합 보너스 (예: "김냉" + "이사" -> 김치냉장고 & 가전이사가 동시에 맞을 때 최상단!)
    if (activeClusters.length >= 2 && matchedClusterCount >= 2) {
      score += 75;
    }

    // 아이폰·애플 검색 시 '가입가능' 우선 노출, '애플 가입불가' 후순위 조정
    if (/(?:아이폰|애플|iphone|apple)/i.test(qLower)) {
      if (noteLow.includes('아이폰 가입가능') || noteLow.includes('애플 가입가능')) {
        score += 60;
        reasons.unshift('✅ 아이폰 가입가능');
      } else if (noteLow.includes('애플 가입불가') || noteLow.includes('아이폰 가입불가')) {
        score = Math.max(25, score - 45);
        reasons.unshift('⚠️ 애플 가입불가 참고');
      }
    }

    // (E) 금액 / 인치 / 평수 / km 숫자 구간 정밀 매칭
    const specTargetText = `${item.category} ${item.name} ${item.note}`;
    let hasNumericConstraint = false;
    let numericMatched = false;

    if (numericSpecs.manwon !== undefined) {
      hasNumericConstraint = true;
      const mRes = matchManwonInText(specTargetText, numericSpecs.manwon);
      if (mRes === 'exact') {
        score += 95;
        numericMatched = true;
        reasons.unshift(`🎯 ${numericSpecs.manwon}만원 구간 일치`);
      } else if (mRes === 'mismatch') {
        score -= 38;
      }
    }

    if (numericSpecs.inch !== undefined) {
      hasNumericConstraint = true;
      const iRes = matchUnitRangeInText(specTargetText, numericSpecs.inch, '인치|형|inch');
      if (iRes === 'exact') {
        score += 95;
        numericMatched = true;
        reasons.unshift(`🎯 ${numericSpecs.inch}인치 구간 일치`);
      } else if (iRes === 'mismatch') {
        score -= 38;
      }
    }

    if (numericSpecs.pyeong !== undefined) {
      hasNumericConstraint = true;
      const pRes = matchUnitRangeInText(specTargetText, numericSpecs.pyeong, '평형|평');
      if (pRes === 'exact') {
        score += 88;
        numericMatched = true;
        reasons.unshift(`🎯 ${numericSpecs.pyeong}평 구간 일치`);
      } else if (pRes === 'mismatch') {
        score -= 32;
      }
    }

    if (numericSpecs.km !== undefined) {
      hasNumericConstraint = true;
      const kRes = matchUnitRangeInText(specTargetText, numericSpecs.km, 'km|키로|킬로');
      if (kRes === 'exact') {
        score += 90;
        numericMatched = true;
        reasons.unshift(`🎯 ${numericSpecs.km}km 구간 일치`);
      } else if (kRes === 'mismatch') {
        score -= 35;
      }
    }

    // 숫자 조건만 단독 입력된 게 아니라면 최소 텍스트/개념 매칭이 동반되어야 노출
    const hasTextualOrConceptMatch =
      matchedTokenCount > 0 ||
      matchedClusterCount > 0 ||
      codeLow.includes(qCompact) ||
      coreCompact.includes(qCompact);

    if (hasNumericConstraint && numericMatched && !hasTextualOrConceptMatch && meaningfulTokens.length === 0) {
      // 예: "250만원"만 단독 검색 시에도 해당 구간 보증/파손 코드 노출 허용
      score = Math.max(score, 80);
    } else if (!hasTextualOrConceptMatch) {
      score = 0;
    }

    if (score >= 24) {
      scored.push({
        item,
        score,
        matchReason: reasons[0] || undefined,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const maxResults = options?.maxResults ?? 200;
  const trimmedResults = scored.slice(0, maxResults);

  // 자연어/서술형/기억 안 나는 표현이거나 정확 문자열 일치가 적을 때 Gemini AI 자동 출동
  const looksConversational =
    qTrim.length >= 3 &&
    !/^[A-Z0-9\-_]+$/i.test(qTrim) &&
    (rawTokens.length >= 2 ||
      literalAllTokensHitCount < 3 ||
      /(?:뭐|거|안\s*뚫|붙어|합쳐|깨졌|고장|없는|되는|불가|가능|얼마|보험|보증|리폼)/.test(qTrim));

  return {
    results: trimmedResults,
    detectedConcepts,
    numericBadges,
    shouldAutoInvokeAi: looksConversational,
  };
}

// ============================================================================
// 2단계: Gemini AI 의미 기반 조견표 해석 & 재랭킹 엔진
// ============================================================================

export interface AiCareSearchInsight {
  intentSummary: string;
  cautionTip?: string;
  matchedIds: string[];
  matchedSections: string[];
  matchedCategories: string[];
  relatedKeywords: string[];
  modelUsed: string;
}

const aiCareSearchCache = new Map<string, AiCareSearchInsight>();

function buildCompactCatalogDigest(
  dataset: CareTableDataset,
  localTopCandidates: ScoredCareSearchItem[]
): { taxonomyText: string; candidatesText: string } {
  // 1) 전체 조견표의 (상위폴더 | 중분류 section | 세부품목 category) 지도를 압축 생성
  const secMap = new Map<string, Set<string>>();
  for (const it of dataset.items) {
    const key = `[${it.folderKey}] ${it.section}`;
    if (!secMap.has(key)) secMap.set(key, new Set());
    const set = secMap.get(key)!;
    if (set.size < 10) set.add(it.category);
  }
  const taxonomyLines: string[] = [];
  for (const [secKey, cats] of secMap.entries()) {
    taxonomyLines.push(`${secKey} => ${Array.from(cats).join(', ')}`);
  }

  // 2) 후보 아이템 풀 (로컬 상위 45개 + 부족 시 각 섹션 대표 샘플 보충)
  const picked = new Map<string, CareTableItem>();
  for (const s of localTopCandidates.slice(0, 45)) {
    picked.set(s.item.id, s.item.id ? s.item : s.item);
  }
  if (picked.size < 36) {
    const seenSecCat = new Set<string>();
    for (const it of dataset.items) {
      const sc = `${it.section}::${it.category}`;
      if (!seenSecCat.has(sc) && !picked.has(it.id)) {
        seenSecCat.add(sc);
        picked.set(it.id, it);
        if (picked.size >= 55) break;
      }
    }
  }

  const candidateLines = Array.from(picked.values()).map(
    (it) =>
      `${it.id} | ${it.section} | ${it.category} | ${it.name} | ${it.code} | ${it.price}${
        it.note ? ` | ${it.note}` : ''
      }`
  );

  return {
    taxonomyText: taxonomyLines.join('\n'),
    candidatesText: candidateLines.join('\n'),
  };
}

export async function runGeminiCareSemanticSearch(
  rawQuery: string,
  dataset: CareTableDataset,
  localCandidates: ScoredCareSearchItem[]
): Promise<AiCareSearchInsight | null> {
  const q = (rawQuery || '').trim();
  if (!q || !dataset || dataset.items.length === 0) return null;

  const cacheKey = `${dataset.updatedAt || dataset.fileName}::${q.toLowerCase()}`;
  const cached = aiCareSearchCache.get(cacheKey);
  if (cached) return cached;

  const apiKey = await ensureEffectiveGeminiApiKey();
  const { taxonomyText, candidatesText } = buildCompactCatalogDigest(dataset, localCandidates);

  const prompt = `당신은 롯데하이마트 매장 직원이 상담 중 정확한 상품명이 기억나지 않을 때 안심케어·가전이사 조견표에서 가장 알맞은 항목과 POS 모델코드를 찾아주는 AI 검색 어시스턴트입니다.

[전체 조견표 분류 지도 (section => category)]
${taxonomyText}

[후보 코드 목록 (id | section | category | name | code | price | note)]
${candidatesText}

[직원 검색어]
"${q}"

직원의 검색 의도(줄임말, 증상, 설치방식, 금액/인치 구간, 가입 가능 여부 등)를 파악하여 반드시 아래 JSON 형식으로만 답하세요:
{
  "intentSummary": "직원이 찾는 서비스가 조견표의 어떤 항목인지 1문장(65자 이내)으로 명확히 안내",
  "cautionTip": "비고(note)에 애플 가입불가, 자기부담금, 동시구매할인가 등 상담 시 꼭 주의할 조건이 있을 때만 1문장 요약 (없으면 빈 문자열)",
  "matchedIds": ["후보 코드 목록 중 가장 정확히 부합하는 id 최대 12개를 적합도 순으로 배열"],
  "matchedSections": ["전체 조견표 분류 지도에 존재하는 정확한 section 명칭 중 연관된 것 최대 3개"],
  "matchedCategories": ["전체 조견표 분류 지도에 존재하는 정확한 category 명칭 중 연관된 것 최대 4개"],
  "relatedKeywords": ["직원이 추가로 눌러볼 만한 연관 핵심 키워드 3~5개"]
}`;

  let rawJson = '';
  let modelUsed = '';

  if (shouldTryLocalBackendApi()) {
    try {
      const srvRes = await fetch('/api/ai/parse-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptText: prompt, apiKey }),
      });
      if (srvRes.ok) {
        const srvData = await srvRes.json();
        if (srvData?.rawJson) {
          rawJson = String(srvData.rawJson).trim();
          modelUsed = String(srvData.model || 'server-gemini');
        }
      }
    } catch {
      // 정적 호스팅에서는 클라이언트 SDK로 즉시 폴백
    }
  }

  if (!rawJson && apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const res = await generateContentWithTier1Retry(
      ai,
      GEMINI_FAST_TEXT_MODELS,
      [{ role: 'user', parts: [{ text: prompt }] }],
      {
        responseMimeType: 'application/json',
        maxOutputTokens: 1024,
      }
    );
    rawJson = res.text;
    modelUsed = res.modelName;
  }

  if (!rawJson) return null;

  const cleaned = rawJson
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned);
  const insight: AiCareSearchInsight = {
    intentSummary: String(parsed.intentSummary || '').trim(),
    cautionTip: String(parsed.cautionTip || '').trim() || undefined,
    matchedIds: Array.isArray(parsed.matchedIds)
      ? parsed.matchedIds.map((x: any) => String(x)).filter(Boolean)
      : [],
    matchedSections: Array.isArray(parsed.matchedSections)
      ? parsed.matchedSections.map((x: any) => String(x).trim()).filter(Boolean)
      : [],
    matchedCategories: Array.isArray(parsed.matchedCategories)
      ? parsed.matchedCategories.map((x: any) => String(x).trim()).filter(Boolean)
      : [],
    relatedKeywords: Array.isArray(parsed.relatedKeywords)
      ? parsed.relatedKeywords
          .map((x: any) => String(x).trim())
          .filter((x: string) => x.length > 0 && x.length <= 18)
          .slice(0, 5)
      : [],
    modelUsed: modelUsed || 'gemini-ai',
  };

  if (aiCareSearchCache.size > 80) {
    const firstKey = aiCareSearchCache.keys().next().value;
    if (firstKey) aiCareSearchCache.delete(firstKey);
  }
  aiCareSearchCache.set(cacheKey, insight);
  return insight;
}

/**
 * 로컬 즉시 검색 결과와 Gemini AI 의미 분석 결과를 결합해 최종 순위를 산출합니다.
 * AI가 전체 조견표 분류 지도에서 선택한 section/category 항목들도 누락 없이 실제 데이터셋에서 끌어옵니다.
 */
export function mergeLocalAndAiCareResults(
  allItems: CareTableItem[],
  localResults: ScoredCareSearchItem[],
  aiInsight: AiCareSearchInsight | null,
  rawQuery: string,
  restrictFolder?: CareFolderKey | null
): ScoredCareSearchItem[] {
  if (!aiInsight) return localResults;

  const scoreMap = new Map<string, ScoredCareSearchItem>();
  for (const entry of localResults) {
    scoreMap.set(entry.item.id, { ...entry });
  }

  const idRankMap = new Map<string, number>();
  aiInsight.matchedIds.forEach((id, idx) => {
    idRankMap.set(id, idx);
  });

  const secSet = new Set(aiInsight.matchedSections.map((s) => s.toLowerCase()));
  const catSet = new Set(aiInsight.matchedCategories.map((c) => c.toLowerCase()));
  const numericSpecs = extractQueryNumericSpecs(rawQuery);

  for (const item of allItems) {
    if (restrictFolder && item.folderKey !== restrictFolder) continue;

    const idRank = idRankMap.get(item.id);
    const secHit = secSet.has(item.section.toLowerCase());
    const catHit = catSet.has(item.category.toLowerCase());

    if (idRank === undefined && !secHit && !catHit) continue;

    let aiBonus = 0;
    let isAiRecommended = false;

    if (idRank !== undefined) {
      aiBonus += Math.max(120, 260 - idRank * 14);
      isAiRecommended = true;
    }
    if (catHit) {
      aiBonus += 95;
    }
    if (secHit) {
      aiBonus += 65;
    }

    // 검색어에 금액/인치 등 숫자 조건이 있었다면 AI가 찾아준 섹션 내에서도 해당 구간이 최상단에 오도록 보정
    const specText = `${item.category} ${item.name} ${item.note}`;
    let numericReason: string | undefined;
    if (numericSpecs.manwon !== undefined) {
      const mRes = matchManwonInText(specText, numericSpecs.manwon);
      if (mRes === 'exact') {
        aiBonus += 90;
        numericReason = `🎯 ${numericSpecs.manwon}만원 구간 일치`;
      } else if (mRes === 'mismatch') {
        aiBonus -= 40;
      }
    }
    if (numericSpecs.inch !== undefined) {
      const iRes = matchUnitRangeInText(specText, numericSpecs.inch, '인치|형|inch');
      if (iRes === 'exact') {
        aiBonus += 90;
        numericReason = `🎯 ${numericSpecs.inch}인치 구간 일치`;
      } else if (iRes === 'mismatch') {
        aiBonus -= 40;
      }
    }

    const existing = scoreMap.get(item.id);
    if (existing) {
      existing.score += aiBonus;
      existing.isAiRecommended = existing.isAiRecommended || isAiRecommended;
      if (isAiRecommended) {
        existing.matchReason = numericReason || '✨ AI 맞춤 추천';
      } else if (numericReason) {
        existing.matchReason = numericReason;
      }
    } else {
      scoreMap.set(item.id, {
        item,
        score: aiBonus,
        isAiRecommended,
        matchReason: isAiRecommended
          ? numericReason || '✨ AI 맞춤 추천'
          : numericReason || '✨ AI 연관 분류',
      });
    }
  }

  return Array.from(scoreMap.values()).sort((a, b) => b.score - a.score);
}

export const CARE_AI_SEARCH_EXAMPLES: readonly string[] = [
  '벽 안뚫고 TV 설치',
  '250만원 냉장고 5년보증',
  '워시타워 분해청소',
  '집에 쓰던 가전 수리보험',
  '아이폰 파손보험',
  '로봇청소기 수납장 리폼',
  '투인원 에어컨 이전설치',
  '밥솥 고무패킹',
];
