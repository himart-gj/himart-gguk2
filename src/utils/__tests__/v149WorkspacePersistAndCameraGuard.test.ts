import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createInitialState } from '../../types/proposal';
import { computeSafeCanvasDimensions } from '../aiImageParser';
import {
  ACTIVE_STEP_RESUME_TTL_MS,
  canSafelyAutoReloadForSwUpdate,
  flushRegisteredWorkspaceDraftNow,
  HIMART_WORKSPACE_DRAFT_STORAGE_KEY,
  isRecentCameraOrOcrActivity,
  loadWorkspaceDraftSnapshot,
  markCameraOrFilePickerOpened,
  registerWorkspaceDraftFlusher,
  saveWorkspaceDraftSnapshot,
  setOcrParsingActive,
  setWorkspaceActiveStepState,
} from '../workspaceDraftPersistence';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
}

function withMockBrowserStorage<T>(
  fn: (ctx: { local: MemoryStorage; session: MemoryStorage }) => T
): T {
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLocal = g.localStorage;
  const prevSession = g.sessionStorage;

  const local = new MemoryStorage();
  const session = new MemoryStorage();
  g.window = { localStorage: local, sessionStorage: session };
  g.localStorage = local;
  g.sessionStorage = session;

  try {
    return fn({ local, session });
  } finally {
    g.window = prevWin;
    g.localStorage = prevLocal;
    g.sessionStorage = prevSession;
  }
}

test('1. [카메라 백그라운드 탭 강제종료 복원] sessionStorage가 초기화되어도 localStorage 이중 백업에서 작업 화면(step=input)과 작성 중이던 견적 금액·고객 정보가 100% 복원된다', () => {
  withMockBrowserStorage(({ local, session }) => {
    const gen = createInitialState('general');
    gen.generalItems = [
      {
        id: 'g-1',
        category: '냉장고',
        modelName: 'RF85DB9581APW',
        quantity: 1,
        unitPrice: 3_800_000,
      },
    ];
    gen.instantDiscount = 780_000;
    gen.generalPlan1 = { ...gen.generalPlan1, generalItems: gen.generalItems, instantDiscount: 780_000 };
    gen.generalPlans = [gen.generalPlan1];

    const sub = createInitialState('subscription');
    sub.items = [
      {
        id: 's-1',
        category: '김치냉장고',
        modelName: 'RQ49DB94A1',
        monthlyFee: 52_181,
        period: 60,
        careService: '전문케어',
      },
    ];
    sub.hiPlusCounts = { hi72: 2, hi90: 0, hi108: 0 };
    sub.generalPlan1 = { ...sub.generalPlan1, items: sub.items, hiPlusCounts: sub.hiPlusCounts };
    sub.generalPlans = [sub.generalPlan1];

    const hyb = createInitialState('hybrid');

    const now = 1_750_000_000_000;
    saveWorkspaceDraftSnapshot({
      savedAt: now,
      step: 'input',
      stepHistory: ['home'],
      activeMode: 'subscription',
      foldStageMode: 'split',
      generalState: gen,
      subscriptionState: sub,
      hybridState: hyb,
      activeCustomer: { id: 'cust-1', name: '테스트고객', phone: '010-1234-5678' },
    });

    // 모바일 OS가 카메라 실행 중 PWA 프로세스를 종료하여 sessionStorage가 통째로 날아간 상황 재현
    session.clear();
    assert.equal(session.getItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY), null);
    assert.ok(local.getItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY));

    const restored = loadWorkspaceDraftSnapshot(now + 15_000);
    assert.ok(restored, 'localStorage 백업에서 스냅샷이 복원되어야 함');
    assert.equal(restored!.step, 'input', '초기화면(home)으로 튕기지 않고 input 화면을 그대로 유지해야 함');
    assert.deepEqual(restored!.stepHistory, ['home']);
    assert.equal(restored!.activeMode, 'subscription');
    assert.equal(restored!.foldStageMode, 'split');
    assert.equal(restored!.subscriptionState.items[0].monthlyFee, 52_181);
    assert.equal(restored!.subscriptionState.hiPlusCounts.hi72, 2);
    assert.equal(restored!.generalState.generalItems[0].unitPrice, 3_800_000);
    assert.equal(restored!.activeCustomer?.name, '테스트고객');
  });
});

test('2. [익일 앱 재실행 TTL 및 카메라 호출 동기 플러시] 12시간 경과 후에는 홈으로 진입하되 작성 중이던 견적 데이터는 보존하며, 카메라 호출 시 즉시 동기 플러시된다', () => {
  withMockBrowserStorage(({ local }) => {
    const gen = createInitialState('general');
    gen.generalItems = [
      { id: 'g-2', category: 'TV', modelName: 'KQ85QD80', quantity: 1, unitPrice: 4_200_000 },
    ];
    gen.generalPlan1 = { ...gen.generalPlan1, generalItems: gen.generalItems };
    gen.generalPlans = [gen.generalPlan1];

    const baseTs = 1_750_000_000_000;
    const unregister = registerWorkspaceDraftFlusher(() => ({
      v: 1,
      savedAt: baseTs,
      step: 'proposal',
      stepHistory: ['home', 'input'],
      activeMode: 'general',
      foldStageMode: 'preview',
      generalState: gen,
      subscriptionState: createInitialState('subscription'),
      hybridState: createInitialState('hybrid'),
      activeCustomer: null,
    }));

    markCameraOrFilePickerOpened(baseTs);
    assert.equal(isRecentCameraOrOcrActivity(baseTs + 10_000), true);
    assert.ok(local.getItem(HIMART_WORKSPACE_DRAFT_STORAGE_KEY), '카메라 호출 즉시 동기 저장되어야 함');

    // 13시간 뒤 앱 오픈 시: 화면은 home으로 시작하되 견적 데이터(4,200,000원)는 증발하지 않고 보존
    const nextDay = loadWorkspaceDraftSnapshot(baseTs + ACTIVE_STEP_RESUME_TTL_MS + 3600_000);
    assert.ok(nextDay);
    assert.equal(nextDay!.step, 'home');
    assert.deepEqual(nextDay!.stepHistory, []);
    assert.equal(nextDay!.generalState.generalItems[0].unitPrice, 4_200_000);

    unregister();
    flushRegisteredWorkspaceDraftNow();
  });
});

test('3. [서비스워커 강제 리로드 차단 게이트] 견적 작성 화면(step !== home) 및 카메라/OCR 스캔 중에는 자동 리로드가 원천 차단된다', () => {
  const baseTs = Date.now() - 500_000;
  markCameraOrFilePickerOpened(baseTs);
  setWorkspaceActiveStepState({ step: 'input', isBusy: false });
  assert.equal(
    canSafelyAutoReloadForSwUpdate(Date.now()),
    false,
    '견적 입력 화면에서는 절대 자동 리로드되면 안 됨'
  );

  setWorkspaceActiveStepState({ step: 'home', isBusy: false });
  assert.equal(
    canSafelyAutoReloadForSwUpdate(Date.now()),
    true,
    '메인 홈 유휴 상태에서만 안전 업데이트 허용'
  );

  setOcrParsingActive(true);
  assert.equal(
    canSafelyAutoReloadForSwUpdate(Date.now()),
    false,
    'AI 스캔(OCR) 중에는 절대 자동 리로드되면 안 됨'
  );
  setOcrParsingActive(false);

  const swJs = fs.readFileSync(path.join(process.cwd(), 'public/sw.js'), 'utf8');
  const installBlock = swJs.slice(
    swJs.indexOf("addEventListener('install'"),
    swJs.indexOf("addEventListener('message'")
  );
  assert.equal(
    installBlock.includes('self.skipWaiting()'),
    false,
    'public/sw.js install 단계에서 무조건 self.skipWaiting()을 호출하면 안 됨'
  );
  assert.ok(
    swJs.includes('keepPrevShell'),
    'public/sw.js activate 단계에서 직전 1세대 셸 캐시를 보존해 ChunkLoadError를 방지해야 함'
  );
});

test('4. [고해상도 세로 카메라 사진 OOM 방어] 세로 장축 및 총 픽셀 면적이 안전 상한 이내로 축소된다', () => {
  // 50MP 세로 촬영 (6120 x 8160)
  const portrait50Mp = computeSafeCanvasDimensions(6120, 8160, 1920);
  assert.ok(portrait50Mp.width <= 1920);
  assert.ok(portrait50Mp.height <= 3456);
  assert.ok(portrait50Mp.width * portrait50Mp.height <= 5_000_000);

  // 긴 세로 스크롤 캡처 (1440 x 9600)
  const tallCapture = computeSafeCanvasDimensions(1440, 9600, 1920);
  assert.ok(tallCapture.height <= 3456, '가로가 1920 이하여도 세로 9600px 캔버스 폭증을 반드시 막아야 함');
});
