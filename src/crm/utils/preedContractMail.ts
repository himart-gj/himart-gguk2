import { GoogleGenAI, Type } from '@google/genai';
import {
  compressImageFile,
  ensureEffectiveGeminiApiKey,
  GEMINI_MODELS,
  generateContentWithTier1Retry,
  getStoredGeminiApiKey,
} from '../../utils/aiImageParser';
import { CustomerItem, PreedMailPlanType } from '../types/crm';
import { formatPhoneNumber } from './date';
import {
  collectCandidateAdminPins,
  isFriendRestrictedMode,
  resolveBuiltInDefaultRelayUrl,
} from '../../utils/friendAccessGuard';
import { idbMirrorSet } from '../../utils/offlineDbQueue';
import { CONSULTANT_PROFILE_UPDATED_EVENT, loadConsultantProfile } from '../../utils/shareQuoteCodec';
import {
  loadSavedSpreadsheetId,
  normalizeGasWebAppUrl,
  readRawSyncConfig,
  UNCONFIGURED_PIN_SENTINEL,
} from '../../utils/storeCloudSync';

export const DEFAULT_PREED_RECIPIENT_EMAIL = 'hipreed@preed.co.kr';
export const PREED_MAIL_BRANCH_STORAGE_KEY = 'himart_preed_mail_branch_name_v1';
export const PREED_MAIL_RECIPIENT_STORAGE_KEY = 'himart_preed_mail_recipient_v1';

/**
 * 하이프리드 전산 주문번호(예: HI0000000001043200, H10000000001043200, 1043200)를
 * 프리드 계약 요청 표준 포맷('HI' + 뒷 7자리 숫자, 예: 'HI1043200')으로 정규화합니다.
 * 일반 전표번호(예: 20261203-0028)나 전화번호(010-...)는 자동 배제합니다.
 */
export function normalizePreedOrderNo(raw?: string | null): string {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) return '';

  // 일반 HISIS 전표번호(YYYYMMDD-NNNN) 또는 전화번호(010...)는 배제
  if (/^\d{6,8}-\d{3,5}$/.test(cleaned) || /^01[016789]/.test(cleaned)) {
    return '';
  }

  // 1) 정상 HI 접두사 + 7자리 이상 숫자 (예: HI0000000001043200 -> HI1043200)
  const hiMatch = cleaned.match(/^HI0*(\d{7,})$/);
  if (hiMatch?.[1]) {
    return `HI${hiMatch[1].slice(-7)}`;
  }

  // 2) 모니터 촬영 OCR 오인식 보정: 'HI'가 'H1' 또는 'HL'로 읽히고 뒤에 0이 3개 이상 붙은 14자리+ 주문번호
  const ocrHiMatch = cleaned.match(/^H[1IL]0{3,}(\d{7,})$/);
  if (ocrHiMatch?.[1]) {
    return `HI${ocrHiMatch[1].slice(-7)}`;
  }

  // 3) 수기 입력 시 뒷 7자리 숫자만 입력한 경우 (예: 1043200 -> HI1043200)
  if (/^\d{7}$/.test(cleaned)) {
    return `HI${cleaned}`;
  }

  // 4) 0이 앞에 붙은 10자리 이상 순수 숫자 (예: 0000000001043200 -> HI1043200)
  const zeroPaddedDigits = cleaned.match(/^0{3,}(\d{7})$/);
  if (zeroPaddedDigits?.[1]) {
    return `HI${zeroPaddedDigits[1]}`;
  }

  return '';
}

/**
 * 자유 텍스트나 줄바꿈/쉼표 구분 문자열에서 유효한 프리드 주문번호만 순서대로 중복 없이 추출합니다.
 */
export function extractPreedOrderNosFromText(rawText?: string | null): string[] {
  const text = String(rawText || '');
  if (!text.trim()) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  const pushCandidate = (token: string) => {
    const norm = normalizePreedOrderNo(token);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      result.push(norm);
    }
  };

  // 본문 내 HI... 또는 H1000... 패턴 우선 스캔
  const inlineRegex = /\bH[I1L]\d{7,20}\b/gi;
  let match: RegExpExecArray | null;
  while ((match = inlineRegex.exec(text)) !== null) {
    pushCandidate(match[0]);
  }

  // 공백·쉼표·줄바꿈 토큰 단위 스캔 (7자리 수기 입력 포함)
  const tokens = text.split(/[\s,;/|]+/);
  for (const tok of tokens) {
    pushCandidate(tok);
  }

  return result;
}

/**
 * 두 주문번호 배열을 정규화하여 중복 없이 병합합니다 (다중기기 동기화·추가 촬영용).
 */
export function mergePreedOrderNos(
  primaryList?: readonly string[] | null,
  secondaryList?: readonly string[] | null
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of [primaryList || [], secondaryList || []]) {
    for (const item of list) {
      const norm = normalizePreedOrderNo(item);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        out.push(norm);
      }
    }
  }
  return out;
}

/**
 * 지점명 입력값('롯데하이마트 경기광주점', '경기광주점', '경기광주', '수원시청')에서
 * 핵심 지점명('경기광주', '수원시청')을 깔끔하게 정리합니다.
 */
export function formatPreedBranchName(rawBranch?: string | null): string {
  const raw = String(rawBranch || '').trim();
  if (!raw) return '경기광주';

  if (raw.includes('하이마트') && raw.includes('입니다')) {
    const beforeHimart = raw.split(/하이마트/)[0]?.replace(/^롯데\s*/, '').trim();
    if (beforeHimart) {
      return beforeHimart.replace(/점$/, '').trim() || beforeHimart;
    }
  }

  const stripped = raw
    .replace(/^롯데하이마트\s*/i, '')
    .replace(/^하이마트\s*/i, '')
    .replace(/\s*입니다\.?$/, '')
    .trim();

  if (!stripped || stripped === '직영점' || stripped === '공식인증전문점') {
    return '경기광주';
  }

  const withoutJeom = stripped.replace(/점$/, '').trim();
  return withoutJeom || stripped;
}

/**
 * 메일 제목 생성: 기본 포맷 "{지점명} 하이마트입니다." (예: "경기광주 하이마트입니다.")
 * 사용자가 직접 "수원시청 하이마트입니다." 형태로 입력한 경우에도 중복 없이 유지합니다.
 */
export function formatPreedEmailSubject(branchInput?: string | null): string {
  const raw = String(branchInput || '').trim();
  if (raw && /하이마트\s*입니다\.?$/.test(raw)) {
    return raw.endsWith('.') ? raw : `${raw}.`;
  }
  const cleanBranch = formatPreedBranchName(raw);
  return `${cleanBranch} 하이마트입니다.`;
}

export function loadPreedBranchLabel(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = (localStorage.getItem(PREED_MAIL_BRANCH_STORAGE_KEY) || '').trim();
      if (saved) return formatPreedBranchName(saved);
    }
  } catch {
    // ignore storage errors
  }

  try {
    const profileStore = (loadConsultantProfile().storeName || '').trim();
    if (profileStore) {
      return formatPreedBranchName(profileStore);
    }
  } catch {
    // ignore
  }

  return '경기광주';
}

export function savePreedBranchLabel(branchInput: string): string {
  const clean = formatPreedBranchName(branchInput);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREED_MAIL_BRANCH_STORAGE_KEY, clean);
    }
  } catch {
    // ignore
  }
  void idbMirrorSet(PREED_MAIL_BRANCH_STORAGE_KEY, clean).catch(() => {});
  return clean;
}

export function loadPreedRecipientEmail(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = (localStorage.getItem(PREED_MAIL_RECIPIENT_STORAGE_KEY) || '').trim();
      if (saved && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saved)) {
        return saved;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_PREED_RECIPIENT_EMAIL;
}

export function savePreedRecipientEmail(emailInput: string): string {
  const clean = String(emailInput || '').trim() || DEFAULT_PREED_RECIPIENT_EMAIL;
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
    ? clean
    : DEFAULT_PREED_RECIPIENT_EMAIL;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREED_MAIL_RECIPIENT_STORAGE_KEY, valid);
    }
  } catch {
    // ignore
  }
  void idbMirrorSet(PREED_MAIL_RECIPIENT_STORAGE_KEY, valid).catch(() => {});
  return valid;
}

/**
 * 고객카드에 저장된 구독 전표/견적 내역을 바탕으로
 * ① 기본 36개월('36m') vs ② 60개월 변경 요청('60m_from_36m')을 자동 추천합니다.
 */
export function inferDefaultPreedMailPlanType(
  customer?: Partial<CustomerItem> | null
): PreedMailPlanType {
  if (!customer) return '36m';
  if (
    customer.preedMailPlanType === '60m_from_36m' ||
    customer.preedMailPlanType === '36m'
  ) {
    return customer.preedMailPlanType;
  }

  const quotes = Array.isArray(customer.quotes) ? customer.quotes : [];
  const confirmed = quotes.filter((q) => Boolean(q?.isConfirmedSlip));
  const checkList = confirmed.length > 0 ? confirmed : quotes;

  for (const q of checkList) {
    if (!q) continue;
    const periodNum = Number(q.proposalState?.subscriptionPeriod || 0);
    if (periodNum === 60) return '60m_from_36m';
    if (periodNum === 36) return '36m';
    const text = `${q.title || ''} ${q.itemSummary || ''} ${q.benefit || ''}`;
    if (/60\s*(?:개월|M\b)/i.test(text)) return '60m_from_36m';
    if (/36\s*(?:개월|M\b)/i.test(text)) return '36m';
  }

  const topText = `${customer.items || ''} ${customer.expectedBenefit || ''} ${customer.memo || ''}`;
  if (/60\s*(?:개월|M\b)/i.test(topText)) return '60m_from_36m';

  return '36m';
}

export interface BuildPreedEmailInput {
  branchLabel: string;
  customerName: string;
  customerPhone: string;
  orderNos: readonly string[];
  planType: PreedMailPlanType;
  extraNote?: string;
}

export function buildPreedContractEmailContent(input: BuildPreedEmailInput): {
  subject: string;
  body: string;
  normalizedOrderNos: string[];
} {
  const subject = formatPreedEmailSubject(input.branchLabel);
  const cleanName = String(input.customerName || '').trim() || '고객명 확인필요';
  const cleanPhone = formatPhoneNumber(String(input.customerPhone || '').trim()) || '연락처 확인필요';
  const normalizedOrderNos = mergePreedOrderNos(input.orderNos);
  const orderLine =
    normalizedOrderNos.length > 0
      ? normalizedOrderNos.join(', ')
      : '(가입번호 미입력)';

  const lines: string[] = [
    `고객명 : ${cleanName}`,
    `연락처 : ${cleanPhone}`,
    `가입번호 : ${orderLine}`,
    '',
    '제휴카드 발급건이고 프리드 납입금은 제휴카드 자동이체, 지원금은 현금입금으로 계약 부탁드립니다.',
  ];

  if (input.planType === '60m_from_36m') {
    lines.push(
      '60개월 진행 건인데 아직 전산 개발 전이라 36개월로 신청 접수하였습니다. 60개월로 변경하여 진행 부탁드립니다.'
    );
  }

  const trimmedExtra = String(input.extraNote || '').trim();
  if (trimmedExtra) {
    lines.push('', `* 참고사항 : ${trimmedExtra}`);
  }

  return {
    subject,
    body: lines.join('\n'),
    normalizedOrderNos,
  };
}

export function buildPreedMailtoHref(
  toEmail: string,
  subject: string,
  body: string
): string {
  const cleanTo = String(toEmail || DEFAULT_PREED_RECIPIENT_EMAIL).trim();
  return `mailto:${encodeURIComponent(cleanTo)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

export function buildPreedGmailWebHref(
  toEmail: string,
  subject: string,
  body: string
): string {
  const cleanTo = String(toEmail || DEFAULT_PREED_RECIPIENT_EMAIL).trim();
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    cleanTo
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export interface SendPreedCloudEmailResult {
  ok: boolean;
  mode: 'cloud_auto' | 'fallback_needed';
  sentAt?: string;
  message: string;
}

/**
 * 관리자(본인 PIN 연결 기기)에서 클라우드 Apps Script(MailApp.sendEmail)를 통해
 * 백그라운드로 즉시 메일을 발송합니다.
 * 초대 친구 기기이거나, 아직 Apps Script가 구버전/메일 권한 미승인 상태일 경우
 * mode: 'fallback_needed'를 반환하여 휴대폰 기본 메일앱/Gmail 작성창으로 무중단 연결합니다.
 */
export async function sendPreedContractEmailViaCloud(params: {
  to: string;
  subject: string;
  body: string;
}): Promise<SendPreedCloudEmailResult> {
  if (isFriendRestrictedMode()) {
    return {
      ok: false,
      mode: 'fallback_needed',
      message: '본인 기기 메일앱으로 발송창을 엽니다.',
    };
  }

  const gasUrl = normalizeGasWebAppUrl(
    readRawSyncConfig().repo || resolveBuiltInDefaultRelayUrl()
  );
  const pin = (collectCandidateAdminPins()[0] || '').trim();
  const spreadsheetId = loadSavedSpreadsheetId();

  if (!gasUrl || !pin || pin === UNCONFIGURED_PIN_SENTINEL) {
    return {
      ok: false,
      mode: 'fallback_needed',
      message: '클라우드 PIN 미연결 상태여서 메일앱 작성창으로 바로 연결합니다.',
    };
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), 12000)
      : null;

    try {
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'sendPreedContractEmail',
          pin,
          spreadsheetId,
          to: params.to.trim(),
          subject: params.subject.trim(),
          mailBody: params.body,
        }),
        ...(controller ? { signal: controller.signal } : {}),
      });

      if (timer) clearTimeout(timer);

      if (!res.ok) {
        if (attempt === 0 && (res.status === 502 || res.status === 503 || res.status === 429)) {
          await new Promise((r) => setTimeout(r, 900));
          continue;
        }
        return {
          ok: false,
          mode: 'fallback_needed',
          message: `서버 응답(${res.status})으로 인해 메일앱 작성창으로 연결합니다.`,
        };
      }

      const json = await res.json().catch(() => null);
      if (json && json.ok === true) {
        return {
          ok: true,
          mode: 'cloud_auto',
          sentAt: String(json.sentAt || ''),
          message: `프리드(${params.to})로 자동 메일 발송이 완료되었습니다!`,
        };
      }

      const errStr = String(json?.error || '');
      return {
        ok: false,
        mode: 'fallback_needed',
        message: errStr
          ? `자동발송 전환 안내(${errStr}) — 메일앱에 내용을 채워 열었습니다.`
          : '메일앱에 제목·내용을 모두 채워 열었습니다.',
      };
    } catch {
      if (timer) clearTimeout(timer);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      return {
        ok: false,
        mode: 'fallback_needed',
        message: '네트워크 지연으로 메일앱 작성창에 내용을 채워 열었습니다.',
      };
    }
  }

  return {
    ok: false,
    mode: 'fallback_needed',
    message: '메일앱 작성창으로 연결합니다.',
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener(CONSULTANT_PROFILE_UPDATED_EVENT, () => {
    try {
      const store = (loadConsultantProfile().storeName || '').trim();
      if (store) {
        savePreedBranchLabel(store);
      }
    } catch {
      // ignore
    }
  });
}

export interface ParsedPreedOrderScreenResult {
  orderNos: string[];
  rawOrderNos: string[];
  subscriberName: string;
  customerPhone: string;
  requestDate: string;
  productNames: string[];
}

function normalizeCompleteMobilePhone(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (/^010\d{8}$/.test(digits)) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (/^01[16789]\d{7,8}$/.test(digits)) {
    return digits.length === 10
      ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
      : `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return '';
}

export async function parsePreedOrderImage(
  file: File,
  explicitApiKey?: string
): Promise<ParsedPreedOrderScreenResult> {
  const compressed = await compressImageFile(file, 1920, 0.88);
  const apiKey = await ensureEffectiveGeminiApiKey(
    explicitApiKey || getStoredGeminiApiKey()
  );
  if (!apiKey) {
    throw new Error(
      isFriendRestrictedMode()
        ? 'AI 키가 설정되어 있지 않습니다. 우측 상단 [🔑 AI 키]에서 본인 키를 등록하거나, 초대해 준 관리자에게 [AI 키 공유 ON]을 요청해 주세요.'
        : 'AI 키가 설정되어 있지 않습니다. 우측 상단 [⚙️ 설정 -> AI 키]에서 Gemini API 키를 먼저 등록해 주세요.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });

  const promptText = `당신은 롯데하이마트 전산의 '하이프리드 가입 신청 정보' 모니터 화면 사진을 판독하는 전문 OCR AI입니다.
이미지에서 아래 항목을 정확히 읽어 JSON으로 반환하세요.

[추출 규칙]
1. orderNos: 표의 '주문번호' 열에 적힌 HI로 시작하는 모든 가입/주문번호 원문 배열 (예: ["HI0000000001043200", "HI0000000001043201"]).
   - 모니터 모아레 무늬 때문에 'HI'가 'H1'이나 'Hl'처럼 보여도 실제 주문번호는 항상 'HI'로 시작합니다.
   - 여러 줄(01, 02, 03...)이 있으면 빠짐없이 위에서 아래 순서대로 모두 추출하세요.
   - 상단 판매전표 번호(예: 20261203-0028)는 프리드 주문번호가 아니므로 orderNos에 넣지 마세요.
2. subscriberName: '가입자명' 칸에 적힌 이름 (없으면 상단 고객명, 없으면 ""). 워터마크 사번/직원명은 절대 추출하지 마세요!
3. customerPhone: 화면에 고객 휴대폰 번호(010-XXXX-XXXX 총 11자리 숫자)가 끝자리까지 온전히 보일 때만 추출하세요. 화면 가장자리에서 끝자리가 잘려 10자리 이하로 보이면 절대 추측하지 말고 ""를 반환하세요.
4. requestDate: '요청일자' 칸의 날짜 (YYYY-MM-DD 형식, 없으면 "").
5. productNames: '상품명' 열에 보이는 상품명 목록 (예: ["HI구독플러스72"], 없으면 []).`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      orderNos: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      subscriberName: { type: Type.STRING },
      customerPhone: { type: Type.STRING },
      requestDate: { type: Type.STRING },
      productNames: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
    required: ['orderNos', 'subscriberName', 'customerPhone'],
  };

  const { text: responseText } = await generateContentWithTier1Retry(
    ai,
    GEMINI_MODELS,
    {
      parts: [
        {
          inlineData: {
            mimeType: compressed.mimeType,
            data: compressed.base64,
          },
        },
        { text: promptText },
      ],
    },
    {
      responseMimeType: 'application/json',
      responseSchema,
      maxOutputTokens: 2048,
    }
  );

  const parsed = JSON.parse(responseText || '{}');
  const rawOrderNos: string[] = Array.isArray(parsed.orderNos)
    ? parsed.orderNos.map((s: unknown) => String(s || '').trim()).filter(Boolean)
    : [];

  return {
    orderNos: mergePreedOrderNos(rawOrderNos),
    rawOrderNos,
    subscriberName: String(parsed.subscriberName || '').trim(),
    customerPhone: normalizeCompleteMobilePhone(parsed.customerPhone),
    requestDate: String(parsed.requestDate || '').trim(),
    productNames: Array.isArray(parsed.productNames)
      ? parsed.productNames.map((p: unknown) => String(p || '').trim()).filter(Boolean)
      : [],
  };
}
