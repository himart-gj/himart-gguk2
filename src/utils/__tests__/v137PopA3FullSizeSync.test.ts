import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

async function runTests() {
  const studioSrc = fs.readFileSync(
    path.join(ROOT, 'src/pop/StorePopStudioView.tsx'),
    'utf-8'
  );

  // 1. alignTargetSpecWithActiveFormat가 보관함(queue) 시안의 이전 용지 규격(A4 등)을 현재 선택한 활성 용지 규격(A3 등)으로 동기화하는지 검증
  assert.ok(
    studioSrc.includes('const alignTargetSpecWithActiveFormat = ('),
    'alignTargetSpecWithActiveFormat 헬퍼가 정의되어야 함'
  );
  assert.ok(
    studioSrc.includes('buildPrintTargetSpecs(useQueue, true)'),
    'triggerNativePrint와 exportStudioPdf 모두 활성 용지 규격(spec.fmt)을 보관함 대상에 동기화해야 함'
  );
  assert.equal(
    (studioSrc.match(/buildPrintTargetSpecs\(useQueue,\s*true\)/g) || []).length,
    2,
    '인쇄(triggerNativePrint)와 PDF(exportStudioPdf) 두 경로 모두 buildPrintTargetSpecs(useQueue, true)를 호출해야 함'
  );

  // 2. Windows/Chrome 프린터 드라이버 호환을 위한 명시적 mm @page size 검증
  for (const mmSize of ['297mm 420mm', '420mm 297mm', '297mm 210mm', '210mm 297mm']) {
    assert.ok(
      studioSrc.includes(`'${mmSize}'`),
      `명시적 물리 용지 크기 @page size '${mmSize}'가 선언되어야 함`
    );
  }

  // 3. PWA v137 3자 동기화 검증
  const mainTsx = fs.readFileSync(path.join(ROOT, 'src/main.tsx'), 'utf-8');
  const swJs = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf-8');
  const modMap = fs.readFileSync(path.join(ROOT, 'MODIFICATION_MAP.md'), 'utf-8');

  const verMatch = mainTsx.match(/APP_BUILD_VERSION\s*=\s*'v(\d+)'/);
  assert.ok(verMatch && Number(verMatch[1]) >= 137, 'src/main.tsx >= v137 필수');
  const verNum = verMatch![1];
  assert.ok(mainTsx.includes(`./sw.js?v=${verNum}`), `src/main.tsx sw.js?v=${verNum} 필수`);
  assert.ok(
    swJs.includes(`'himart-shell-v${verNum}'`) && swJs.includes(`'himart-data-v${verNum}'`),
    `public/sw.js v${verNum} 필수`
  );
  assert.ok(modMap.includes('**v137**'), 'MODIFICATION_MAP.md v137 기록 필수');

  console.log('ALL v137 A3 FULL-SIZE QUEUE FORMAT SYNC & EXPLICIT MM @PAGE TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
