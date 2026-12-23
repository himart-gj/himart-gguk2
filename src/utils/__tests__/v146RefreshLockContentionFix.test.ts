import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAllFriendMetadataFromCareDataset,
  fetchAllFriendMetadataFromCloud,
} from '../storeCloudSync';
import { fetchFriendInviteList } from '../friendAccessGuard';

test('v146: fetchAllFriendMetadataFromCloud reads care dataset only ONCE instead of 3 duplicate bypassCache requests', async () => {
  const origFetch = globalThis.fetch;
  let careFetchCount = 0;

  const sampleCare = {
    versionTitle: '2026-12 안심케어',
    items: [{ code: 'C-01', name: '보증1' }],
    __friendProfiles: {
      'INV-01': { storeName: '경기광주점', consultantName: '김직원', phone: '010-0000-0000', updatedAt: '2026-12-23' },
    },
    __friendScheduleMap: {
      'INV-01': true,
    },
    __friendNotices: {
      'INV-01': { noticeId: 'n1', codeId: 'INV-01', message: '테스트 공지', createdAt: '2026-12-23' },
    },
  };

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const urlStr = String(input);
    if (urlStr.includes('action=getDataset') && urlStr.includes('kind=care')) {
      careFetchCount++;
      return new Response(
        JSON.stringify({ ok: true, kind: 'care', updatedAt: '2026-12-23', data: sampleCare }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ ok: false }), { status: 400 });
  }) as typeof fetch;

  try {
    const extracted = extractAllFriendMetadataFromCareDataset(sampleCare);
    assert.equal(extracted.remoteProfiles['INV-01']?.consultantName, '김직원');
    assert.equal(extracted.scheduleMap['INV-01'], true);
    assert.equal(extracted.noticesMap['INV-01']?.noticeId, 'n1');

    const cloudMeta = await fetchAllFriendMetadataFromCloud(
      'https://script.google.com/macros/s/AKfycbSingleReadMock123456/exec'
    );
    assert.equal(careFetchCount, 1, 'Should hit GAS getDataset(kind=care) strictly 1 time instead of 3 times');
    assert.equal(cloudMeta.remoteProfiles['INV-01']?.storeName, '경기광주점');
    assert.equal(cloudMeta.scheduleMap['INV-01'], true);
    assert.equal(cloudMeta.noticesMap['INV-01']?.message, '테스트 공지');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('v146: fetchFriendInviteList automatically retries once on AbortError / signal aborted lock contention and returns friendly Korean message instead of raw English "signal is aborted without reason"', async () => {
  const origFetch = globalThis.fetch;
  let attempts = 0;

  // Case A: First attempt aborts due to LockService queue contention, auto-retry succeeds cleanly!
  globalThis.fetch = (async () => {
    attempts++;
    if (attempts === 1) {
      const abortErr = new Error('signal is aborted without reason');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    return new Response(
      JSON.stringify({
        ok: true,
        items: [
          {
            codeId: 'INV-OK',
            inviteCode: '12345678',
            label: '매장',
            status: 'BOUND',
            maxDevices: 5,
            boundDeviceCount: 4,
            createdAt: '2026-12-01',
            boundAt: '2026-12-01',
            lastSeenAt: '2026-12-23',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    const res = await fetchFriendInviteList(
      'https://script.google.com/macros/s/AKfycbRetryMock123456/exec',
      '12345678',
      '1MasterSheetIdMock12345678901234567890'
    );
    assert.equal(res.ok, true, 'Should recover transparently via automatic retry on first timeout/abort');
    assert.equal(res.items.length, 1);
    assert.ok(attempts >= 2, 'Should have retried after initial AbortError');
  } finally {
    globalThis.fetch = origFetch;
  }

  // Case B: Persistent abort on all attempts -> friendly Korean message (never raw "signal is aborted without reason")
  globalThis.fetch = (async () => {
    const abortErr = new Error('signal is aborted without reason');
    abortErr.name = 'AbortError';
    throw abortErr;
  }) as typeof fetch;

  try {
    const failRes = await fetchFriendInviteList(
      'https://script.google.com/macros/s/AKfycbPersistentAbortMock123/exec',
      '12345678',
      '1MasterSheetIdMock12345678901234567890'
    );
    assert.equal(failRes.ok, false);
    assert.ok(
      !String(failRes.error || '').includes('signal is aborted without reason'),
      `Should never expose raw English abort string, got: ${failRes.error}`
    );
    assert.ok(
      String(failRes.error || '').includes('응답 지연') || String(failRes.error || '').includes('다시'),
      `Should show friendly Korean guidance, got: ${failRes.error}`
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});
