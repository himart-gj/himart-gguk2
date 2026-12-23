import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { getStoreCloudAppsScriptCode } from '../storeCloudAppsScriptCode';
import {
  fetchFriendInviteList,
  issueNewFriendInvite,
  mutateFriendInviteStatus,
} from '../friendAccessGuard';

function createMockGasEnvironment(options?: {
  legacyNineColHeader?: boolean;
  strayEmptyRowAt?: number;
}) {
  const propsStore: Record<string, string> = {
    ADMIN_PIN: '36864872',
    SHARED_GEMINI_API_KEY: 'AIzaTestDummyKeyForUnitSimulationOnly12345',
    SHARED_GEMINI_ENABLED: 'true',
    SHARED_GEMINI_FRIEND_MAP: JSON.stringify({ 'INV-OLD': true }),
  };

  interface MockSheet {
    name: string;
    gid: number;
    hidden: boolean;
    grid: any[][];
    fontColors: Record<string, string>;
    bgColors: Record<string, string>;
    strayLastRow: number;
  }

  const sheets: Record<string, MockSheet> = {};
  let nextGid = 1001;

  function makeSheetApi(sh: MockSheet) {
    return {
      getName: () => sh.name,
      getSheetId: () => sh.gid,
      hideSheet: () => {
        sh.hidden = true;
      },
      getLastRow: () => Math.max(sh.grid.length, sh.strayLastRow),
      getLastColumn: () => {
        let maxC = 0;
        for (const r of sh.grid) {
          for (let c = r.length - 1; c >= 0; c--) {
            if (r[c] !== '' && r[c] !== null && r[c] !== undefined) {
              if (c + 1 > maxC) maxC = c + 1;
              break;
            }
          }
        }
        return maxC;
      },
      clearContents: () => {
        sh.grid = [];
      },
      appendRow: (rowVals: any[]) => {
        const targetIdx = Math.max(sh.grid.length, sh.strayLastRow);
        while (sh.grid.length < targetIdx) {
          sh.grid.push([]);
        }
        sh.grid.push(rowVals.slice());
      },
      deleteRow: (row1Based: number) => {
        sh.grid.splice(row1Based - 1, 1);
      },
      getDataRange: () => {
        const rows = Math.max(1, sh.grid.length);
        const cols = Math.max(1, ...sh.grid.map((r) => r.length));
        return makeSheetApi(sh).getRange(1, 1, rows, cols);
      },
      getRange: (r1: number | string, c1?: number, numRows = 1, numCols = 1) => {
        if (typeof r1 === 'string') {
          const m = r1.match(/^([A-Z]+)(\d+)$/);
          const col = m ? m[1].charCodeAt(0) - 64 : 1;
          const row = m ? Number(m[2]) : 1;
          return makeSheetApi(sh).getRange(row, col, 1, 1);
        }
        const rowStart = r1 - 1;
        const colStart = (c1 || 1) - 1;
        const rangeObj = {
          getValue: () => sh.grid[rowStart]?.[colStart] ?? '',
          setValue: (v: any) => {
            while (sh.grid.length <= rowStart) sh.grid.push([]);
            sh.grid[rowStart][colStart] = v;
            return rangeObj;
          },
          getValues: () => {
            const out: any[][] = [];
            for (let r = 0; r < numRows; r++) {
              const srcRow = sh.grid[rowStart + r] || [];
              const rowArr: any[] = [];
              for (let c = 0; c < numCols; c++) {
                const raw = srcRow[colStart + c];
                rowArr.push(typeof raw === 'string' && raw.startsWith("'") ? raw.slice(1) : (raw ?? ''));
              }
              out.push(rowArr);
            }
            return out;
          },
          getDisplayValues: () => {
            return rangeObj.getValues().map((row) => row.map((v) => String(v ?? '')));
          },
          setValues: (matrix: any[][]) => {
            for (let r = 0; r < matrix.length; r++) {
              while (sh.grid.length <= rowStart + r) sh.grid.push([]);
              for (let c = 0; c < matrix[r].length; c++) {
                sh.grid[rowStart + r][colStart + c] = matrix[r][c];
              }
            }
            return rangeObj;
          },
          clearContent: () => {
            for (let r = 0; r < numRows; r++) {
              if (!sh.grid[rowStart + r]) continue;
              for (let c = 0; c < numCols; c++) {
                sh.grid[rowStart + r][colStart + c] = '';
              }
            }
            return rangeObj;
          },
          setFontColor: (color: string) => {
            sh.fontColors[`${r1}:${c1}:${numRows}x${numCols}`] = color;
            return rangeObj;
          },
          setBackground: (color: string) => {
            sh.bgColors[`${r1}:${c1}:${numRows}x${numCols}`] = color;
            return rangeObj;
          },
        };
        return rangeObj;
      },
    };
  }

  sheets['00_연동가이드_및_AppsScript코드'] = {
    name: '00_연동가이드_및_AppsScript코드',
    gid: 0,
    hidden: false,
    grid: [
      ['항목', '설정값', '설명'],
      ['연동 대상 웹앱', 'https://himart-gj.github.io/himart-gguk2/', ''],
      ['업로드 관리자 비밀번호(PIN)', 36864872, ''],
    ],
    fontColors: {},
    bgColors: {},
    strayLastRow: 0,
  };

  sheets['_친구기기_접근관리'] = {
    name: '_친구기기_접근관리',
    gid: 184920312,
    hidden: false,
    grid: [
      options?.legacyNineColHeader
        ? [
            '코드ID',
            '1회용초대코드(8자리)',
            '메모/별칭',
            '상태(ACTIVE/BOUND/REVOKED)',
            '허용기기수',
            '귀속된_deviceToken',
            '최초등록일시',
            '최근접속일시',
            '등록기기정보',
          ]
        : [
            '코드ID',
            '8자리초대코드',
            '별칭',
            '상태(ACTIVE/BOUND/REVOKED)',
            '최대기기수',
            '귀속기기토큰',
            '기기정보(UA)',
            '발급일시',
            '최초귀속일시',
            '최근접속일시',
          ],
      [
        'INV-5CD2569B',
        "'33059148",
        '여보',
        'BOUND',
        1,
        '2acbff6845d4f7043629565266476b38c27961b28597c42a',
        'Mozilla/5.0 Android',
        "'2026-11-26 18:15:25",
        "'2026-11-26 09:39:45",
        "'2026-12-21 14:36:50",
      ],
      [
        'INV-F5CCDD89',
        "'50040811",
        '매장',
        'BOUND',
        5,
        '4ef9661596db03d97e2d9fa17ce9e769f3e9230963b784ae',
        'Mozilla/5.0 Windows',
        "'2026-12-03 09:55:01",
        "'2026-12-08 19:33:22",
        "'2026-12-23 14:17:53",
      ],
    ],
    fontColors: {},
    bgColors: {},
    strayLastRow: options?.strayEmptyRowAt || 0,
  };

  const ssObj = {
    getId: () => '1MasterSheetMockId12345678901234567890',
    getName: () => '[롯데하이마트 경기광주점] 스마트상담 통합 클라우드 DB (휴무·수당·조견표)',
    getSheetByName: (name: string) => (sheets[name] ? makeSheetApi(sheets[name]) : null),
    insertSheet: (name: string) => {
      sheets[name] = {
        name,
        gid: nextGid++,
        hidden: false,
        grid: [],
        fontColors: {},
        bgColors: {},
        strayLastRow: 0,
      };
      return makeSheetApi(sheets[name]);
    },
    getSheets: () => Object.values(sheets).map((s) => makeSheetApi(s)),
  };

  let uuidCounter = 1;
  const sandbox: Record<string, any> = {
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (txt: string) => ({
        _txt: txt,
        setMimeType: function () {
          return this;
        },
        getContent: function () {
          return this._txt;
        },
      }),
    },
    Utilities: {
      formatDate: () => '2026-12-24 01:30:00',
      sleep: () => {},
      getUuid: () => {
        const hex = (uuidCounter++).toString(16).padStart(8, '0');
        return `${hex}-0000-4000-8000-000000000000`;
      },
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => propsStore[k] ?? null,
        setProperty: (k: string, v: string) => {
          propsStore[k] = String(v);
        },
        deleteProperty: (k: string) => {
          delete propsStore[k];
        },
      }),
    },
    SpreadsheetApp: {
      openById: (id: string) => (id === '1MasterSheetMockId12345678901234567890' ? ssObj : null),
      getActiveSpreadsheet: () => null,
      flush: () => {},
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {},
        releaseLock: () => {},
      }),
    },
    MailApp: {
      sendEmail: () => {},
    },
  };

  const code = getStoreCloudAppsScriptCode('1MasterSheetMockId12345678901234567890');
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  const callPost = (payload: Record<string, any>) => {
    const out = sandbox.doPost({
      postData: { contents: JSON.stringify(payload) },
    });
    return JSON.parse(out.getContent());
  };

  const callGet = (params: Record<string, string>) => {
    const out = sandbox.doGet({ parameter: params });
    return JSON.parse(out.getContent());
  };

  return { sheets, propsStore, callPost, callGet };
}

test('v147 GAS audit: legacy 9-column header is auto-upgraded to 10 columns, stray empty rows do not push invites off-screen, and delete -> re-add updates exact rows cleanly without regressions', () => {
  const env = createMockGasEnvironment({
    legacyNineColHeader: true,
    strayEmptyRowAt: 85,
  });

  const issued1 = env.callPost({
    action: 'issueFriendInvite',
    pin: '36864872',
    label: '오진훈',
    maxDevices: 1,
    spreadsheetId: '1MasterSheetMockId12345678901234567890',
  });
  assert.equal(issued1.ok, true);
  assert.equal(issued1.spreadsheetId, '1MasterSheetMockId12345678901234567890');
  assert.equal(issued1.friendSheetGid, 184920312);
  assert.equal(issued1.item.label, '오진훈');
  assert.equal(issued1.item.rowNumber, 4, `Expected rowNumber 4, got ${issued1.item.rowNumber}`);

  const friendSheet = env.sheets['_친구기기_접근관리'];
  assert.equal(friendSheet.grid[0].length, 10);
  assert.equal(friendSheet.grid[0][7], '발급일시');
  assert.equal(friendSheet.grid[0][9], '최근접속일시');
  assert.equal(friendSheet.fontColors['4:1:1x10'], '#191F28');
  assert.equal(friendSheet.bgColors['4:1:1x10'], '#FFFFFF');

  const deleted = env.callPost({
    action: 'updateFriendInviteStatus',
    pin: '36864872',
    codeId: issued1.item.codeId,
    mode: 'delete',
    spreadsheetId: '1MasterSheetMockId12345678901234567890',
  });
  assert.equal(deleted.ok, true);
  assert.equal(deleted.metadataCleaned, true);
  assert.equal(deleted.items.length, 2);
  assert.ok(!deleted.items.some((it: any) => it.codeId === issued1.item.codeId));
  assert.equal(friendSheet.grid.length, 3);

  const issued2 = env.callPost({
    action: 'issueFriendInvite',
    pin: '36864872',
    label: '오진훈',
    maxDevices: 2,
    spreadsheetId: '1MasterSheetMockId12345678901234567890',
  });
  assert.equal(issued2.ok, true);
  assert.notEqual(issued2.item.codeId, issued1.item.codeId);
  assert.equal(issued2.item.rowNumber, 4);
  assert.equal(issued2.items.length, 3);
  assert.equal(issued2.items[0].label, '오진훈');
  assert.equal(issued2.items[0].maxDevices, 2);
  assert.equal(friendSheet.grid[3][2], '오진훈');

  const ping = env.callGet({ action: 'ping' });
  assert.equal(ping.ok, true);

  const saveSched = env.callPost({
    action: 'saveDataset',
    pin: '36864872',
    kind: 'schedule',
    data: { '2026-12': { employees: [{ name: '강석원' }] } },
  });
  assert.equal(saveSched.ok, true);

  const getSched = env.callGet({ action: 'getDataset', kind: 'schedule' });
  assert.equal(getSched.ok, true);
  assert.equal(getSched.data['2026-12'].employees[0].name, '강석원');

  const diag = env.callPost({
    action: 'diagnoseCloudSync',
    pin: '36864872',
  });
  assert.equal(diag.ok, true);
  assert.equal(diag.friendSheetGid, 184920312);
  assert.equal(diag.inviteCount, 3);
});

test('v147 client audit: issueNewFriendInvite & mutateFriendInviteStatus auto-retry on Apps Script JSON LockService timeout and deterministically infer sheet rowNumber even on older Code.gs', async () => {
  const origFetch = globalThis.fetch;
  let issueCalls = 0;
  let deleteCalls = 0;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body || '{}'));
    if (body.action === 'updateFriendInviteStatus' && body.mode === 'delete') {
      deleteCalls++;
      if (deleteCalls === 1) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Exception: Lock timeout: another process was holding the lock for too long.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          ok: true,
          items: [
            { codeId: 'INV-F5CCDD89', inviteCode: '50040811', label: '매장', status: 'BOUND', maxDevices: 5 },
            { codeId: 'INV-5CD2569B', inviteCode: '33059148', label: '여보', status: 'BOUND', maxDevices: 1 },
          ],
          sharedAi: { hasSharedKey: true, maskedSharedKey: 'AIza•••', globalEnabled: true, friendAiMap: {} },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (body.action === 'issueFriendInvite') {
      issueCalls++;
      if (issueCalls === 1) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: 'Exception: Lock timeout: another process was holding the lock for too long.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          ok: true,
          item: { codeId: 'INV-NEW12345', inviteCode: '88776655', label: '오진훈', status: 'ACTIVE', maxDevices: 2 },
          items: [
            { codeId: 'INV-NEW12345', inviteCode: '88776655', label: '오진훈', status: 'ACTIVE', maxDevices: 2 },
            { codeId: 'INV-F5CCDD89', inviteCode: '50040811', label: '매장', status: 'BOUND', maxDevices: 5 },
            { codeId: 'INV-5CD2569B', inviteCode: '33059148', label: '여보', status: 'BOUND', maxDevices: 1 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (body.action === 'listFriendInvites') {
      return new Response(
        JSON.stringify({
          ok: true,
          spreadsheetId: '1MasterSheetMockId12345678901234567890',
          spreadsheetTitle: '본체 시트',
          friendSheetGid: 184920312,
          items: [
            { codeId: 'INV-NEW12345', inviteCode: '88776655', label: '오진훈', status: 'ACTIVE', maxDevices: 2 },
            { codeId: 'INV-F5CCDD89', inviteCode: '50040811', label: '매장', status: 'BOUND', maxDevices: 5 },
            { codeId: 'INV-5CD2569B', inviteCode: '33059148', label: '여보', status: 'BOUND', maxDevices: 1 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ ok: false }), { status: 400 });
  }) as typeof fetch;

  try {
    const delRes = await mutateFriendInviteStatus(
      'https://script.google.com/macros/s/AKfycbLockRetryTest123/exec',
      '36864872',
      'INV-OLD',
      'delete',
      { spreadsheetId: '1MasterSheetMockId12345678901234567890' }
    );
    assert.equal(delRes.ok, true);
    assert.equal(deleteCalls, 2);
    assert.equal(delRes.items?.length, 2);
    assert.equal(delRes.items?.[0].rowNumber, 3);
    assert.equal(delRes.items?.[1].rowNumber, 2);

    const addRes = await issueNewFriendInvite(
      'https://script.google.com/macros/s/AKfycbLockRetryTest123/exec',
      '36864872',
      '오진훈',
      2,
      '1MasterSheetMockId12345678901234567890'
    );
    assert.equal(addRes.ok, true);
    assert.equal(issueCalls, 2);
    assert.equal(addRes.items?.[0].rowNumber, 4);
    assert.equal(addRes.item?.rowNumber, 4);

    const listRes = await fetchFriendInviteList(
      'https://script.google.com/macros/s/AKfycbLockRetryTest123/exec',
      '36864872',
      '1MasterSheetMockId12345678901234567890'
    );
    assert.equal(listRes.ok, true);
    assert.equal(listRes.friendSheetGid, 184920312);
    assert.equal(listRes.spreadsheetTitle, '본체 시트');
    assert.equal(listRes.items[0].rowNumber, 4);
  } finally {
    globalThis.fetch = origFetch;
  }
});
