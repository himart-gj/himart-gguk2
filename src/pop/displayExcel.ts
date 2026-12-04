import * as XLSX from 'xlsx';
import { DisplayCatalogEntry } from './displayTypes';
import { inferCategoryFromModelCode } from '../utils/aiImageParser';

const DISPLAY_HEADER_ALIASES = {
  modelName: [
    '모델명',
    '모델코드',
    '모델번호',
    '모델',
    '품번',
    '상품코드',
    '제품코드',
    '자재코드',
    '자재명',
    'model',
    '상품명',
    '제품명',
    '품명',
  ],
  brand: ['브랜드', '제조사', '메이커', '업체명', 'brand', 'maker'],
  category: [
    '품목명',
    '품목',
    '카테고리',
    '대분류',
    '중분류',
    '소분류',
    '분류',
    '제품군',
    '상품군',
    '종류',
  ],
  specLine: ['스펙', '사양', '특징', '설명', '요약', '규격', '용량', '비고', '메모'],
  listPrice: [
    '정상가',
    '기준가',
    '출고가',
    '소비자가',
    '정가',
    '권장소비자가',
    '표준가',
    '원가',
    '일반가',
  ],
  salePrice: [
    '전시가',
    '전시특가',
    '진열가',
    '진열특가',
    '할인가',
    '특별할인가',
    '행사가',
    '특가',
    '판매가',
    '판매금액',
    '제안가',
    '제품금액',
    '금액',
    '가격',
    '단가',
  ],
  finalBenefitPrice: [
    '최종혜택가',
    '최종체감가',
    '최종가',
    '체감가',
    '카드혜택가',
    '제휴카드가',
    '혜택가',
  ],
};

export function inferBrandFromModelOrText(modelName: string, rawBrand?: string): string {
  const cleanBrand = (rawBrand || '').trim();
  if (cleanBrand) return cleanBrand;

  const code = (modelName || '').trim().toUpperCase();
  if (!code) return '';

  if (
    /^(RF|RQ|RB|RT|RS|RW|WF|WD|DV|DF|KQ|KU|UN|LH|VR|VS|BESPOKE|AF|AR|AC|AX|NZ|DW|SM-|NT|DM)/.test(
      code
    )
  ) {
    return '삼성전자';
  }
  if (
    /^(OLED|QNED|M8|S8|W2|WL|FX|FQ|T2|F2|RD|RH|UHD|65|75|86|55|S9|A9|AS|WH|DIOS|OBJET|16Z|17Z|15Z|14Z)/.test(
      code
    )
  ) {
    return 'LG전자';
  }
  if (/^(CRP-|CHP-|CRP|CBT|CF-|AC-)/.test(code)) {
    return '쿠쿠전자';
  }
  if (/^(CJH-|CHR-|CJR-)/.test(code)) {
    return '쿠첸';
  }
  if (/^(HD|HS|PH|SV|TP|HP|BP|V12|V15|GEN5)/.test(code)) {
    return '다이슨';
  }
  if (/^(S8|S7|QREVO|SAROS)/.test(code)) {
    return '로보락';
  }
  return '';
}

export function parseNumericPrice(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw));
  }
  if (raw == null) return 0;
  const str = String(raw).trim();
  if (!str) return 0;

  // '239만', '239.5만원' 형태 지원
  const manMatch = str.replace(/,/g, '').match(/^(\d+(?:\.\d+)?)\s*만\s*원?$/);
  if (manMatch) {
    return Math.max(0, Math.round(parseFloat(manMatch[1]) * 10000));
  }

  const cleaned = str.replace(/,/g, '').replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed);
}

function findDisplayColIndex(
  headers: string[],
  aliases: string[],
  excludeIndices: number[] = [],
  excludeWords: string[] = []
): number {
  const normHeaders = headers.map((h) =>
    (h || '').toString().replace(/[\s_()[\]/·.-]+/g, '').toLowerCase()
  );
  const normAliases = aliases.map((a) =>
    a.replace(/[\s_()[\]/·.-]+/g, '').toLowerCase()
  );

  for (let i = 0; i < normHeaders.length; i++) {
    if (excludeIndices.includes(i)) continue;
    const h = normHeaders[i];
    if (!h) continue;
    if (excludeWords.some((w) => h.includes(w))) continue;
    if (normAliases.includes(h)) return i;
  }

  for (let i = 0; i < normHeaders.length; i++) {
    if (excludeIndices.includes(i)) continue;
    const h = normHeaders[i];
    if (!h) continue;
    if (excludeWords.some((w) => h.includes(w))) continue;
    if (normAliases.some((a) => h.includes(a))) return i;
  }

  return -1;
}

export function parseDisplayCatalogFile(file: File): Promise<DisplayCatalogEntry[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result;
        if (!buffer) {
          resolve([]);
          return;
        }
        const workbook = XLSX.read(buffer, { type: 'array' });
        const entries: DisplayCatalogEntry[] = [];

        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          if (!sheet) continue;
          const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as unknown[][];
          if (!rows || rows.length === 0) continue;

          let headerRowIdx = -1;
          let modelIdx = -1;
          let brandIdx = -1;
          let catIdx = -1;
          let specIdx = -1;
          let listPriceIdx = -1;
          let salePriceIdx = -1;
          let finalPriceIdx = -1;

          for (let r = 0; r < Math.min(rows.length, 25); r++) {
            const row = rows[r] || [];
            const headers = row.map((c) => (c != null ? String(c).trim() : ''));
            const nonEmptyCount = headers.filter(Boolean).length;
            if (nonEmptyCount < 2) continue;

            const mIdx = findDisplayColIndex(headers, DISPLAY_HEADER_ALIASES.modelName, [], [
              '수량',
              '재고',
              '일자',
              '날짜',
            ]);
            if (mIdx !== -1) {
              headerRowIdx = r;
              modelIdx = mIdx;
              brandIdx = findDisplayColIndex(headers, DISPLAY_HEADER_ALIASES.brand, [modelIdx]);
              catIdx = findDisplayColIndex(headers, DISPLAY_HEADER_ALIASES.category, [
                modelIdx,
                brandIdx,
              ]);
              listPriceIdx = findDisplayColIndex(
                headers,
                DISPLAY_HEADER_ALIASES.listPrice,
                [modelIdx],
                ['할인율', '수량', '개월']
              );
              finalPriceIdx = findDisplayColIndex(
                headers,
                DISPLAY_HEADER_ALIASES.finalBenefitPrice,
                [modelIdx, listPriceIdx],
                ['할인율', '수량', '개월']
              );
              salePriceIdx = findDisplayColIndex(
                headers,
                DISPLAY_HEADER_ALIASES.salePrice,
                [modelIdx, listPriceIdx, finalPriceIdx],
                ['할인율', '수량', '개월']
              );
              specIdx = findDisplayColIndex(headers, DISPLAY_HEADER_ALIASES.specLine, [
                modelIdx,
                brandIdx,
                catIdx,
                listPriceIdx,
                salePriceIdx,
                finalPriceIdx,
              ]);
              break;
            }
          }

          // 헤더가 없는 단순 목록 파일일 경우 첫 줄부터 휴리스틱 추출
          const startRow = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;

          for (let r = startRow; r < rows.length; r++) {
            const row = rows[r];
            if (!row || row.length === 0) continue;

            const cells = row.map((c) => (c != null ? String(c).trim() : ''));
            const rawRowText = cells.filter(Boolean).join(' · ');
            if (!rawRowText) continue;

            let modelName = modelIdx !== -1 ? cells[modelIdx] || '' : '';
            if (!modelName && headerRowIdx === -1) {
              const codeCandidate = cells.find((c) =>
                /^[A-Za-z0-9][A-Za-z0-9\-_./()]{4,}$/.test(c) && /[A-Za-z]/.test(c)
              );
              modelName = codeCandidate || cells[0] || '';
            }
            if (!modelName) continue;
            // 합계/소계 행 제외
            if (/^(합계|소계|총계|total|구분|비고)$/i.test(modelName.replace(/\s+/g, ''))) {
              continue;
            }

            const rawCat = catIdx !== -1 ? cells[catIdx] || '' : '';
            const inferredCat = inferCategoryFromModelCode(modelName, rawCat);
            const category =
              rawCat || (inferredCat !== '가전품목' ? inferredCat : '매장 전시 가전');

            const rawBrand = brandIdx !== -1 ? cells[brandIdx] || '' : '';
            const brand = inferBrandFromModelOrText(modelName, rawBrand);
            const specLine = specIdx !== -1 ? cells[specIdx] || '' : '';

            let listPrice = listPriceIdx !== -1 ? parseNumericPrice(row[listPriceIdx]) : 0;
            let salePrice = salePriceIdx !== -1 ? parseNumericPrice(row[salePriceIdx]) : 0;
            let finalBenefitPrice =
              finalPriceIdx !== -1 ? parseNumericPrice(row[finalPriceIdx]) : 0;

            // 가격 열을 헤더로 못 찾았을 경우 행 내 금액 숫자(10,000원 이상) 자동 탐색
            if (listPrice === 0 && salePrice === 0) {
              const numericCandidates = row
                .map((cell, idx) => (idx === modelIdx ? 0 : parseNumericPrice(cell)))
                .filter((n) => n >= 10000 && n <= 99000000)
                .sort((a, b) => b - a);

              if (numericCandidates.length >= 2) {
                listPrice = numericCandidates[0];
                salePrice = numericCandidates[1];
                if (numericCandidates.length >= 3) {
                  finalBenefitPrice = numericCandidates[2];
                }
              } else if (numericCandidates.length === 1) {
                salePrice = numericCandidates[0];
              }
            } else if (salePrice === 0 && listPrice > 0) {
              salePrice = listPrice;
              listPrice = 0;
            } else if (listPrice > 0 && salePrice > listPrice) {
              // 열 순서가 반대로 적힌 경우 자동 교정
              const tmp = listPrice;
              listPrice = salePrice;
              salePrice = tmp;
            }

            entries.push({
              id: `${sheetName}-${r}-${modelName}-${entries.length}`,
              brand,
              category,
              modelName,
              specLine,
              listPrice,
              salePrice,
              finalBenefitPrice,
              sheetName,
              rawRowText,
            });
          }
        }

        resolve(entries);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}
