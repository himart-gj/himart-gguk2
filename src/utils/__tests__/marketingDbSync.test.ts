import assert from 'node:assert/strict';
import test from 'node:test';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

// Minimal Fake IndexedDB for testing master PIN hydration
function createFakeIndexedDb() {
  const stores = new Map<string, Map<string, unknown>>();
  return {
    open(_name: string, _version?: number) {
      const req: any = {
        result: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
      };
      queueMicrotask(() => {
        const db = {
          objectStoreNames: {
            contains: (n: string) => stores.has(n),
          },
          createObjectStore: (n: string) => {
            if (!stores.has(n)) stores.set(n, new Map());
            return {};
          },
          transaction: (n: string, _mode?: string) => {
            if (!stores.has(n)) stores.set(n, new Map());
            const bucket = stores.get(n)!;
            const tx: any = {
              oncomplete: null,
              onerror: null,
              objectStore: () => ({
                put: (val: unknown, key: string) => {
                  bucket.set(key, val);
                  queueMicrotask(() => tx.oncomplete?.());
                },
                get: (key: string) => {
                  const getReq: any = { result: undefined, onsuccess: null, onerror: null };
                  queueMicrotask(() => {
                    getReq.result = bucket.get(key);
                    getReq.onsuccess?.();
                  });
                  return getReq;
                },
              }),
            };
            return tx;
          },
          close: () => {},
        };
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    },
  };
}

const localStorageMock = new MemoryStorage();
const sessionStorageMock = new MemoryStorage();
const eventTarget = new EventTarget();

Object.assign(globalThis, {
  localStorage: localStorageMock,
  sessionStorage: sessionStorageMock,
  indexedDB: createFakeIndexedDb(),
  CustomEvent: class CustomEvent<T = unknown> extends Event {
    detail: T;
    constructor(type: string, init?: CustomEventInit<T>) {
      super(type);
      this.detail = init?.detail as T;
    }
  },
  window: {
    location: {
      href: 'https://himart-gj.github.io/himart-gguk2/',
      origin: 'https://himart-gj.github.io',
      pathname: '/himart-gguk2/',
      search: '',
      hash: '',
    },
    history: {
      replaceState: () => {},
      pushState: () => {},
    },
    addEventListener: eventTarget.addEventListener.bind(eventTarget),
    removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
    dispatchEvent: eventTarget.dispatchEvent.bind(eventTarget),
  },
});

Object.defineProperty(globalThis, 'navigator', {
  value: { onLine: true, userAgent: 'NodeTest/1.0' },
  configurable: true,
});

const {
  CLOUD_MASTER_ADMIN_PIN_KEY,
  FRIEND_SESSION_STORAGE_KEY,
  persistCloudMasterPinToIdb,
  resolveBuiltInDefaultRelayUrl,
} = await import('../friendAccessGuard.ts');

const {
  OWNER_DB_UNLOCKED_KEY,
  isOwnerMarketingDbUnlocked,
  loadMarketingDbStore,
  pushMarketingStateToGasBackup,
  saveMarketingDbStore,
  syncLeadsFromGoogleSheet,
} = await import('../marketingDbEngine.ts');

const { resolveOwnerDefaultLeadSheetIds } = await import('../marketingDbStaticData.ts');

function resetTestEnv() {
  localStorageMock.clear();
  sessionStorageMock.clear();
  const empty = loadMarketingDbStore();
  saveMarketingDbStore(
    {
      ...empty,
      leads: [],
      deletedFingerprints: [],
      config: {
        ...empty.config,
        gasWebAppUrl: '',
        sheetCsvOrShareUrl: '',
        needsGasScriptUpgrade: false,
      },
    },
    { preserveTimestamp: true }
  );
}

test('1. 구버전 gasWebAppUrl(getDisplayValues 오류)이 저장되어 있어도 공식 v2 릴레이 서버로 폴백해 신규 인스타 고객을 유입하고 고장 난 URL을 자가 치유한다', async () => {
  resetTestEnv();
  const officialRelayUrl = resolveBuiltInDefaultRelayUrl();
  const brokenLegacyUrl = 'https://script.google.com/macros/s/TEST_BROKEN_LEGACY_CONTAINER/exec';
  const dummyMasterPin = '99998888';

  localStorageMock.setItem(OWNER_DB_UNLOCKED_KEY, '1');
  localStorageMock.setItem('himart_gj_admin_unlocked', 'true');
  localStorageMock.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, dummyMasterPin);
  localStorageMock.setItem(
    'himart_care_gh_sync_config_v1',
    JSON.stringify({ repo: officialRelayUrl, branch: 'main', token: dummyMasterPin })
  );

  const pollutedStore = saveMarketingDbStore({
    ...loadMarketingDbStore(),
    leads: [],
    deletedFingerprints: [],
    config: {
      ...loadMarketingDbStore().config,
      gasWebAppUrl: brokenLegacyUrl,
      needsGasScriptUpgrade: true,
    },
  });

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : {};

    if (url === brokenLegacyUrl) {
      return new Response(
        JSON.stringify({ ok: false, error: 'TypeError: sh.getDisplayValues is not a function' }),
        { status: 200 }
      );
    }
    if (url === officialRelayUrl && body.action === 'syncLeads') {
      assert.equal(body.pin, dummyMasterPin);
      assert.ok(body.instaSpreadsheetId, '인스타 시트 ID가 자동 전달되어야 함');
      return new Response(
        JSON.stringify({
          ok: true,
          scriptSyncVersion: 2,
          sheets: [
            {
              name: '⭐한글_고객명부',
              sourceKind: 'insta',
              rows: [
                ['접수일시', '고객명', '연락처', '관심 혜택', '안내 방식', '플랫폼', '상담 상태'],
                [
                  '2026-12-08 09:35',
                  '테스트신규A',
                  '010-0000-1111',
                  '이사,혼수 세트가전',
                  '비대면 견적',
                  '인스타그램',
                  '신규 접수',
                ],
              ],
            },
          ],
          backupState: { leads: [], deletedFingerprints: [] },
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const res = await syncLeadsFromGoogleSheet(pollutedStore);
  assert.equal(res.ok, true);
  assert.equal(res.addedCount, 1);
  assert.equal(res.nextStore.leads.length, 1);
  assert.equal(res.nextStore.leads[0].customerName, '테스트신규A');
  assert.equal(res.nextStore.leads[0].status, '신규');
  assert.equal(res.nextStore.config.needsGasScriptUpgrade, false);
  assert.equal(
    res.nextStore.config.gasWebAppUrl,
    '',
    '고장 난 마케팅 DB 전용 gasWebAppUrl은 빈 값(공식 서버 기본값)으로 자가 치유되어야 함'
  );
  const rawCloudCfg = JSON.parse(localStorageMock.getItem('himart_care_gh_sync_config_v1') || '{}');
  assert.equal(
    rawCloudCfg.repo,
    officialRelayUrl,
    '본체 통합 클라우드 설정(himart_care_gh_sync_config_v1)은 절대 오염되지 않아야 함'
  );
});

test('2. localStorage에 4자리 로컬 #db 잠금번호만 있고 IndexedDB에 8자리 마스터 PIN이 있을 때 IDB에서 PIN을 복구하여 동기화에 성공한다', async () => {
  resetTestEnv();
  const officialRelayUrl = resolveBuiltInDefaultRelayUrl();
  const idbMasterPin = '87654321';

  await persistCloudMasterPinToIdb(idbMasterPin);
  localStorageMock.removeItem(CLOUD_MASTER_ADMIN_PIN_KEY);
  localStorageMock.setItem(OWNER_DB_UNLOCKED_KEY, '1');
  localStorageMock.setItem('himart_gj_owner_db_pin_v1', '1234');
  localStorageMock.setItem(
    'himart_care_gh_sync_config_v1',
    JSON.stringify({ repo: officialRelayUrl, branch: 'main', token: '' })
  );

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (body.action === 'syncLeads') {
      if (body.pin !== idbMasterPin) {
        return new Response(
          JSON.stringify({ ok: false, error: '관리자 비밀번호(PIN)가 일치하지 않습니다.' }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          ok: true,
          scriptSyncVersion: 2,
          sheets: [
            {
              name: '[상시공통]맞춤견적,방문예약',
              sourceKind: 'insta',
              rows: [
                ['id', 'created_time', 'platform', 'full_name', 'phone_number', '관심_품목'],
                ['l:7770001', '2026-12-08T00:20:00Z', 'ig', '테스트신규B', 'p:+821000002222', '입주가전'],
              ],
            },
          ],
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const res = await syncLeadsFromGoogleSheet(loadMarketingDbStore());
  assert.equal(res.ok, true);
  assert.equal(res.addedCount, 1);
  assert.equal(res.nextStore.leads[0].customerName, '테스트신규B');
  assert.equal(localStorageMock.getItem(CLOUD_MASTER_ADMIN_PIN_KEY), idbMasterPin);
});

test('3. 과거 삭제 이력(ph_any_ 레거시 차단키)이 있는 전화번호라도 이후 날짜에 새로운 메타 ID로 재문의한 고객은 정상 유입되고 동일 과거 행은 차단된다', async () => {
  resetTestEnv();
  const dummyMasterPin = '99998888';

  localStorageMock.setItem(OWNER_DB_UNLOCKED_KEY, '1');
  localStorageMock.setItem('himart_gj_admin_unlocked', 'true');
  localStorageMock.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, dummyMasterPin);

  const storeWithOldTombstone = saveMarketingDbStore({
    ...loadMarketingDbStore(),
    leads: [],
    deletedFingerprints: [
      'meta_l:OLD100',
      'ph_any_01000003333',
      'ph_01000003333',
      'ph_01000003333_2026-11-10',
    ],
  });

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (body.action === 'syncLeads') {
      return new Response(
        JSON.stringify({
          ok: true,
          scriptSyncVersion: 2,
          sheets: [
            {
              name: '[상시공통]맞춤견적,방문예약',
              sourceKind: 'insta',
              rows: [
                ['id', 'created_time', 'platform', 'full_name', 'phone_number', '관심_품목'],
                ['l:OLD100', '2026-11-10T01:00:00Z', 'ig', '재문의고객', '010-0000-3333', '단품교체'],
                ['l:NEW200', '2026-12-08T00:35:00Z', 'ig', '재문의고객', '010-0000-3333', '혼수풀패키지'],
              ],
            },
            {
              name: '⭐한글_고객명부',
              sourceKind: 'insta',
              rows: [
                ['접수일시', '고객명', '연락처', '관심 혜택', '안내 방식', '플랫폼', '상담 상태'],
                ['2026-11-10 10:00', '재문의고객', '010-0000-3333', '단품교체', '비대면', '인스타그램', '신규 접수'],
                ['2026-12-08 09:35', '재문의고객', '010-0000-3333', '혼수풀패키지', '비대면', '인스타그램', '신규 접수'],
              ],
            },
          ],
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const res = await syncLeadsFromGoogleSheet(storeWithOldTombstone);
  assert.equal(res.ok, true);
  assert.equal(res.addedCount, 1, '새로운 날짜·새 meta_l:NEW200 재문의 건은 차단되지 않고 1건 추가되어야 함');
  const activeLeads = res.nextStore.leads.filter((l) => !l.deletedAt);
  assert.equal(activeLeads.length, 1);
  assert.equal(activeLeads[0].fingerprint, 'meta_l:NEW200');
  assert.equal(activeLeads[0].status, '신규');
});

test('4. pushMarketingStateToGasBackup 호출 시 구버전 gasWebAppUrl이 실패해도 공식 릴레이 서버로 폴백 저장한다', async () => {
  resetTestEnv();
  const officialRelayUrl = resolveBuiltInDefaultRelayUrl();
  const deadBackupUrl = 'https://script.google.com/macros/s/TEST_DEAD_BACKUP_ENDPOINT/exec';
  const dummyMasterPin = '99998888';

  localStorageMock.setItem(OWNER_DB_UNLOCKED_KEY, '1');
  localStorageMock.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, dummyMasterPin);

  const store = saveMarketingDbStore({
    ...loadMarketingDbStore(),
    config: {
      ...loadMarketingDbStore().config,
      gasWebAppUrl: deadBackupUrl,
    },
  });

  let savedToOfficial = false;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url === deadBackupUrl) {
      return new Response(JSON.stringify({ ok: false, error: 'legacy script error' }), { status: 200 });
    }
    if (url === officialRelayUrl && body.action === 'saveBackupState') {
      savedToOfficial = true;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  await pushMarketingStateToGasBackup(store);
  assert.equal(savedToOfficial, true, '공식 릴레이 서버로 saveBackupState 폴백 저장이 수행되어야 함');
});

test('5. 신뢰된 직원 오너 기기(8자리 마스터 PIN 보유)는 OWNER_DB_UNLOCKED_KEY 유실 시에도 자동 잠금해제·시트ID 복원이 되며 친구 세션에서는 차단된다', () => {
  resetTestEnv();
  localStorageMock.setItem('himart_staff_trusted_device_v1', '1');
  localStorageMock.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, '99998888');

  assert.equal(isOwnerMarketingDbUnlocked(), true);
  const ownerIds = resolveOwnerDefaultLeadSheetIds();
  assert.ok(ownerIds.instaId.length > 20);

  // 친구 제한 세션일 때는 즉시 차단
  localStorageMock.setItem(
    FRIEND_SESSION_STORAGE_KEY,
    JSON.stringify({
      role: 'friend',
      deviceToken: 'a'.repeat(48),
      codeId: 'F01',
      label: '외부지인',
      verifiedAt: '2026-12-08T00:00:00Z',
    })
  );
  assert.equal(isOwnerMarketingDbUnlocked(), false);
  assert.equal(resolveOwnerDefaultLeadSheetIds().instaId, '');
});

test('6. 1순위 서버에서 getDisplayValues 오류가 발생해도 루프를 조기 중단하지 않고 다음 후보 v2 웹앱 URL로 폴백하며 유효 보조 URL은 보존한다', async () => {
  resetTestEnv();
  const officialRelayUrl = resolveBuiltInDefaultRelayUrl();
  const customHealthyV2Url = 'https://script.google.com/macros/s/TEST_CUSTOM_HEALTHY_V2/exec';
  const dummyMasterPin = '99998888';

  localStorageMock.setItem(OWNER_DB_UNLOCKED_KEY, '1');
  localStorageMock.setItem('himart_gj_admin_unlocked', 'true');
  localStorageMock.setItem(CLOUD_MASTER_ADMIN_PIN_KEY, dummyMasterPin);

  const store = saveMarketingDbStore({
    ...loadMarketingDbStore(),
    config: {
      ...loadMarketingDbStore().config,
      gasWebAppUrl: customHealthyV2Url,
    },
  });

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url === officialRelayUrl && body.action === 'syncLeads') {
      return new Response(
        JSON.stringify({ ok: false, error: 'TypeError: sh.getDisplayValues is not a function' }),
        { status: 200 }
      );
    }
    if (url === customHealthyV2Url && body.action === 'syncLeads') {
      return new Response(
        JSON.stringify({
          ok: true,
          scriptSyncVersion: 2,
          sheets: [
            {
              name: '⭐한글_고객명부',
              sourceKind: 'insta',
              rows: [
                ['접수일시', '고객명', '연락처', '관심 혜택', '안내 방식', '플랫폼', '상담 상태'],
                ['2026-12-08 10:15', '테스트신규C', '010-0000-4444', '구독상담', '전화 상담', '인스타그램', '신규 접수'],
              ],
            },
          ],
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const res = await syncLeadsFromGoogleSheet(store);
  assert.equal(res.ok, true);
  assert.equal(res.addedCount, 1);
  assert.equal(res.nextStore.leads[0].customerName, '테스트신규C');
  assert.equal(res.nextStore.config.gasWebAppUrl, customHealthyV2Url);
});
