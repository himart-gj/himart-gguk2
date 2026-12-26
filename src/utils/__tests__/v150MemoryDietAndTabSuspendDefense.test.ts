import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('1. [초기 메모리 다이어트 · 정적 결합 제거] App.tsx 및 useAppQuoteRestoreAndOcr.ts가 무거운 서브앱(POP·CRM·롯데플랜·마케팅DB·관리자허브)을 정적 임포트하지 않는다', () => {
  const appTsx = readRepoFile('src/App.tsx');
  const ocrHookTs = readRepoFile('src/utils/useAppQuoteRestoreAndOcr.ts');

  const forbiddenInApp = [
    /import\s+\{\s*PopPrinterApp\s*\}\s+from/,
    /import\s+\{\s*CrmApp\s*\}\s+from/,
    /import\s+\{\s*LottePlanCalcView\s*\}\s+from/,
    /import\s+MarketingDbManagerView\s+from/,
    /from\s+['"]\.\/crm\/CrmApp['"]/,
    /from\s+['"]\.\/components\/StoreAdminUploadHubModal['"]/,
    /from\s+['"]\.\/components\/ScheduleModal['"]/,
  ];

  for (const pat of forbiddenInApp) {
    assert.ok(
      !pat.test(appTsx),
      `src/App.tsx에 초기 번들 비대화를 유발하는 정적 임포트(${pat})가 남아 있으면 안 됨`
    );
  }

  const forbiddenInOcrHook = [
    /PopPrinterApp/,
    /CrmApp/,
    /LottePlanCalcView/,
    /MarketingDbManagerView/,
    /StoreAdminUploadHubModal/,
    /ScheduleModal/,
    /AppMainShellView/,
  ];

  for (const pat of forbiddenInOcrHook) {
    assert.ok(
      !pat.test(ocrHookTs),
      `src/utils/useAppQuoteRestoreAndOcr.ts에 불필요한 순환·정적 임포트(${pat})가 남아 있으면 안 됨`
    );
  }
});

test('2. [실제 React.lazy 지연 로딩 & 비활성 모달 마운트 해제] AppMainShellView 및 AppGlobalModals가 서브 뷰와 대형 모달을 React.lazy로 분리하고 열릴 때만 마운트한다', () => {
  const shellTsx = readRepoFile('src/components/AppMainShellView.tsx');
  const modalsTsx = readRepoFile('src/components/AppGlobalModals.tsx');

  // 서브 뷰 8종 모두 React.lazy 동적 import 적용 확인
  for (const target of [
    '../pop/PopPrinterApp',
    '../crm/CrmApp',
    './LottePlanCalcView',
    './MarketingDbManagerView',
    './HiMobileView',
    './InsuranceGuideView',
    './CareTableView',
    './AllCareGuideView',
  ]) {
    assert.ok(
      shellTsx.includes(`import('${target}')`),
      `AppMainShellView.tsx에서 ${target}이(가) 동적 import()로 지연 로딩되어야 함`
    );
  }

  // 대형 모달 동적 import 및 닫힘 상태 언마운트 확인
  for (const modalTarget of [
    './StoreAdminUploadHubModal',
    './ScheduleModal',
    './CardInstallmentModal',
    './AiCommandModal',
    './CommandOmnibarModal',
  ]) {
    assert.ok(
      modalsTsx.includes(`import('${modalTarget}')`),
      `AppGlobalModals.tsx에서 ${modalTarget}이(가) 동적 import()로 지연 로딩되어야 함`
    );
  }

  assert.ok(
    modalsTsx.includes('isUploadHubOpen && ('),
    'StoreAdminUploadHubModal은 isUploadHubOpen일 때만 DOM/Hook에 마운트되어야 함'
  );
  assert.ok(
    modalsTsx.includes('isAiCommandModalOpen && ('),
    'AiCommandModal은 isAiCommandModalOpen일 때만 DOM/Hook에 마운트되어야 함'
  );
});

test('3. [삼성 인터넷 백그라운드 탭 중지 방어] 화면 숨김(document.visibilityState !== visible) 상태에서 백그라운드 주기 타이머가 네트워크·리렌더링을 멈춘다', async () => {
  const { isForegroundPageVisible } = await import(
    '../workspaceDraftPersistence'
  );

  const g = globalThis as any;
  const prevDoc = g.document;
  try {
    g.document = { visibilityState: 'hidden', hidden: true };
    assert.equal(
      isForegroundPageVisible(),
      false,
      '탭이 백그라운드(hidden)일 때는 false를 반환해 폴링과 시계 리렌더를 즉시 일시정지해야 함'
    );

    g.document = { visibilityState: 'visible', hidden: false };
    assert.equal(
      isForegroundPageVisible(),
      true,
      '탭이 전면(visible)으로 돌아오면 true를 반환해 즉시 정상 동작해야 함'
    );
  } finally {
    g.document = prevDoc;
  }

  const appTsx = readRepoFile('src/App.tsx');
  const mktViewTsx = readRepoFile('src/components/MarketingDbManagerView.tsx');
  const bannerTsx = readRepoFile('src/components/ScheduleCharacterBanner.tsx');

  assert.ok(
    appTsx.includes('isForegroundPageVisible()'),
    'App.tsx 60초 백그라운드 시트 폴링에 전면 화면 가시성 가드가 적용되어야 함'
  );
  assert.ok(
    mktViewTsx.includes('isForegroundPageVisible()'),
    'MarketingDbManagerView.tsx 45초 폴링에 전면 화면 가시성 가드가 적용되어야 함'
  );
  assert.ok(
    bannerTsx.includes('isForegroundPageVisible()'),
    'ScheduleCharacterBanner.tsx 주기적 시간 갱신에 전면 화면 가시성 가드가 적용되어야 함'
  );
});

test('4. [PWA v150 3종 세트 동기화] main.tsx · public/sw.js · MODIFICATION_MAP.md가 v150으로 일치한다', () => {
  const mainTsx = readRepoFile('src/main.tsx');
  const swJs = readRepoFile('public/sw.js');
  const modMap = readRepoFile('MODIFICATION_MAP.md');

  assert.ok(mainTsx.includes("APP_BUILD_VERSION = 'v150'"));
  assert.ok(mainTsx.includes('./sw.js?v=150'));
  assert.ok(swJs.includes("'himart-shell-v150'"));
  assert.ok(swJs.includes("'himart-data-v150'"));
  assert.ok(modMap.includes('**v150**'));
});
