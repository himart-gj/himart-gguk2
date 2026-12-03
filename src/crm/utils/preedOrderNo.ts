/**
 * 순수 무의존성(Zero-Dependency) 하이프리드 가입/주문번호 정규화 유틸리티
 * 순환 참조(TDZ) 방지를 위해 외부 모듈을 절대 import하지 않습니다.
 */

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
