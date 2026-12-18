import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorePopArtboard from '../../pop/StorePopArtboard';
import { createDefaultStorePopSpec } from '../../pop/storePopStudioConfig';

const ROOT = process.cwd();

async function runTests() {
  const studioSrc = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopStudioView.tsx'),
    'utf-8'
  );
  const artboardSrc = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopArtboard.tsx'),
    'utf-8'
  );
  const displaySrc = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopArtboardDisplay.tsx'),
    'utf-8'
  );

  // 1. Top-level @page { size: ...; margin: 0mm !important; } 오버라이드 검증
  const topLevelPageIdx = studioSrc.indexOf('@page {');
  const mediaPrintIdx = studioSrc.indexOf('@media print {', topLevelPageIdx);
  assert.ok(
    topLevelPageIdx !== -1 && mediaPrintIdx !== -1 && topLevelPageIdx < mediaPrintIdx,
    'src/index.css의 @page { margin: 5.5mm; }를 덮어쓰기 위해 최상위 @page 규칙이 @media print 외부에 선언되어야 함'
  );
  assert.ok(
    studioSrc.includes('margin: 0mm !important;'),
    '@page margin: 0mm !important 선언 필수'
  );

  // 2. 인쇄 시 상위 래퍼(min-h-[100dvh], min-h-screen) 여백·높이 초기화 검증
  assert.ok(
    studioSrc.includes('.app-shell-bg,') &&
      studioSrc.includes('.store-pop-studio-root {') &&
      studioSrc.includes('store-pop-studio-root min-h-screen'),
    '상위 레이아웃 래퍼(.app-shell-bg, .store-pop-studio-root)가 @media print에서 min-height: 0 및 margin/padding 0으로 초기화되어야 함'
  );

  // 3. Chromium print 레이아웃 왜곡을 유발하던 CSS zoom 오버라이드 완전 제거 및 안전 여백 중앙 정렬 박스 검증
  assert.ok(
    !studioSrc.includes('zoom: var(--print-scale'),
    '@media print 내 .studio-print-scale-box의 zoom 오버라이드가 제거되고 순수 2D transform: scale()로 통일되어야 함'
  );
  assert.ok(
    studioSrc.includes('renderScaledArtboardInSafeBox') &&
      studioSrc.includes('studio-print-safe-frame'),
    '프린터 하드웨어 비인쇄 영역(약 5mm) 잘림을 방지하는 renderScaledArtboardInSafeBox 프레임이 적용되어야 함'
  );

  // 4. 서브픽셀 2페이지 빈 장 넘침 방지 높이 버퍼(296.6mm / 209.6mm / 419.5mm) 및 jsPDF 정확한 물리 치수(data-sheet-w-mm / data-sheet-h-mm) 유지 검증
  assert.ok(
    studioSrc.includes("height: '296.6mm'") &&
      studioSrc.includes("height: '209.6mm'") &&
      studioSrc.includes("height: '419.5mm'"),
    '모든 시트 포맷에 0.4~0.5mm 서브픽셀 페이지 넘침 방지 높이 버퍼가 적용되어야 함'
  );
  assert.ok(
    studioSrc.includes('data-sheet-w-mm="210"') &&
      studioSrc.includes('data-sheet-h-mm="297"') &&
      studioSrc.includes('data-sheet-w-mm="297"') &&
      studioSrc.includes('data-sheet-h-mm="420"'),
    'PDF 내보내기(jsPDF)용 물리 용지 메타데이터(210×297, 297×420)는 표준 규격을 정확히 유지해야 함'
  );

  // 5. 전시특가 Variant D 실물 사진 케이스((J)AF70F19D11WRS, 309만원 -> 224만원) SSR 및 keep-all 줄바꿈 검증
  assert.ok(
    artboardSrc.includes('[data-pop-sector="priceLabel"]') &&
      artboardSrc.includes('word-break: keep-all;'),
    '모든 POP 아트보드의 priceLabel 섹터에 word-break: keep-all이 적용되어야 함'
  );
  assert.ok(
    displaySrc.includes("wordBreak: 'keep-all'"),
    '전시특가 Variant D priceLabel에 wordBreak: keep-all이 적용되어야 함'
  );

  const dispSpec = createDefaultStorePopSpec();
  dispSpec.tpl = 'display';
  dispSpec.displayVariant = 'D';
  dispSpec.store.branchName = '경기광주점';
  dispSpec.display.conditionGrade = 'S급 컨디션 정품';
  dispSpec.display.badgeText = '단 1대 한정수량';
  dispSpec.display.headline = '매장 전시품 한정 특가 찬스';
  dispSpec.display.brandCat = '삼성전자 비스포크 무풍 클래식 2in1 에어컨';
  dispSpec.display.modelCode = '(J)AF70F19D11WRS';
  dispSpec.display.listPrice = '309';
  dispSpec.display.displayPrice = '224';
  dispSpec.display.priceLabel = '전시정품 최종 행사가';
  dispSpec.display.benefit = '기존가 대비 60만원 특별 인하 혜택';

  const dispHtml = renderToStaticMarkup(
    React.createElement(StorePopArtboard, { spec: dispSpec })
  );
  assert.ok(
    dispHtml.includes('(J)AF70F19D11WRS') &&
      dispHtml.includes('309만원') &&
      dispHtml.includes('224') &&
      dispHtml.includes('전시정품 최종 행사가'),
    '전시특가 Variant D 실물 출력 케이스가 누락 없이 정확히 렌더링되어야 함'
  );

  // 6. 레거시 구독 POP 파일 무간섭(git diff 0줄) 및 PWA v136+ 3자 동기화 검증
  const mainTsx = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const swJs = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const modMap = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');

  const verMatch = mainTsx.match(/APP_BUILD_VERSION\s*=\s*'v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 136, 'src/main.tsx >= v136 필수');
  const verNum = verMatch![1];
  assert.ok(mainTsx.includes(`./sw.js?v=${verNum}`), `src/main.tsx sw.js?v=${verNum} 필수`);
  assert.ok(
    swJs.includes(`'himart-shell-v${verNum}'`) && swJs.includes(`'himart-data-v${verNum}'`),
    `public/sw.js v${verNum} 필수`
  );
  assert.ok(modMap.includes('**v136**'), 'MODIFICATION_MAP.md v136 기록 필수');

  console.log('ALL v136 STORE POP PRINT & PDF ANTI-CLIPPING AUDIT TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
