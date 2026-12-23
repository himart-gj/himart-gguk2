import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getStoreCloudAppsScriptCode } from '../storeCloudAppsScriptCode';
import {
  cleanupFriendMetadataInCareDataset,
  saveCloudSharedGeminiConfigBatch,
} from '../storeCloudSync';
import {
  FriendInviteItem,
  purgeRevokedFriendInvites,
} from '../friendAccessGuard';
import { StoreAdminFriendInvitesPanel } from '../../components/adminHub/StoreAdminFriendInvitesPanel';

test('v145: Apps Script Code.gs purges _개인별_CRM클라우드, SHARED_GEMINI_FRIEND_MAP, and care metadata on delete / purge_revoked, and revokes permissions on revoke', () => {
  const script = getStoreCloudAppsScriptCode('TEST_SHEET_ID_12345678901234567890');

  assert.match(
    script,
    /function deleteUserCrmKeysFromSheet\(ss,\s*userKeys\)/,
    'Code.gs should define deleteUserCrmKeysFromSheet for _개인별_CRM클라우드 cleanup'
  );
  assert.match(
    script,
    /function cleanupFriendMetadataInSheet\(ss,\s*codeIds,\s*removeProfiles\)/,
    'Code.gs should define cleanupFriendMetadataInSheet for _매장공유_안심케어 & SHARED_GEMINI_FRIEND_MAP cleanup'
  );
  assert.match(
    script,
    /mode === 'purge_revoked'/,
    'Code.gs updateFriendInviteStatus should support batch purge_revoked mode'
  );
  assert.match(
    script,
    /'FRIEND_' \+ cid/,
    'Code.gs should delete FRIEND_<codeId> rows from _개인별_CRM클라우드'
  );
});

test('v145: cleanupFriendMetadataInCareDataset cleans schedule/notices on revoke (preserving profile) and removes all 3 maps on delete for multiple codeIds while forwarding spreadsheetId', async () => {
  const origFetch = globalThis.fetch;
  const postedBodies: any[] = [];

  let storedCare: Record<string, any> = {
    versionTitle: '2026-12 안심케어',
    items: [{ code: 'CARE-01', name: '냉장고 연장보증' }],
    __friendProfiles: {
      'INV-BLOCKED1': { storeName: '수원점', consultantName: '김친구', phone: '010-0000-0001', updatedAt: '2026-12-01' },
      'INV-ACTIVE1': { storeName: '용인점', consultantName: '박현역', phone: '010-0000-0002', updatedAt: '2026-12-02' },
    },
    __friendScheduleMap: {
      'INV-BLOCKED1': true,
      'INV-ACTIVE1': true,
    },
    __friendNotices: {
      'INV-BLOCKED1': { noticeId: 'n1', codeId: 'INV-BLOCKED1', message: '공지1', createdAt: '2026-12-01' },
      'INV-ACTIVE1': { noticeId: 'n2', codeId: 'INV-ACTIVE1', message: '공지2', createdAt: '2026-12-02' },
    },
  };

  const fakeGasUrl = 'https://script.google.com/macros/s/AKfycbTestV144MockEndpoint123456/exec';
  const fakePin = '12345678';
  const fakeSid = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789ABCDEF';

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = String(input);
    if (!init?.method || init.method.toUpperCase() === 'GET') {
      if (urlStr.includes('action=getDataset') && urlStr.includes('kind=care')) {
        return new Response(
          JSON.stringify({ ok: true, kind: 'care', updatedAt: '2026-12-23', data: storedCare }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
    const rawBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    postedBodies.push({ url: urlStr, body: rawBody });
    if (rawBody.action === 'saveDataset' && rawBody.kind === 'care') {
      storedCare = JSON.parse(rawBody.payload);
      return new Response(JSON.stringify({ ok: true, kind: 'care', updatedAt: '2026-12-23T10:00:00Z' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (rawBody.action === 'saveSharedGeminiConfig') {
      return new Response(
        JSON.stringify({
          ok: true,
          sharedAi: {
            hasSharedKey: true,
            maskedSharedKey: 'AIza...test',
            globalEnabled: true,
            friendAiMap: { 'INV-ACTIVE1': true },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ ok: false, error: 'unexpected request' }), { status: 400 });
  }) as typeof fetch;

  try {
    // 1) Revoke mode: keeps __friendProfiles (for future unblock) but clears schedule & oneTimeNotices
    const revokeRes = await cleanupFriendMetadataInCareDataset(
      fakeGasUrl,
      fakePin,
      ['INV-BLOCKED1'],
      { removeProfiles: false, spreadsheetId: fakeSid }
    );
    assert.equal(revokeRes.ok, true);
    assert.equal(Boolean(storedCare.__friendProfiles['INV-BLOCKED1']), true, 'Profile kept on temporary revoke');
    assert.equal(storedCare.__friendScheduleMap['INV-BLOCKED1'], undefined, 'Schedule permission removed on revoke');
    assert.equal(storedCare.__friendNotices['INV-BLOCKED1'], undefined, 'One-time notice removed on revoke');
    assert.equal(storedCare.__friendNotices['INV-ACTIVE1']?.noticeId, 'n2', 'Active friend notice preserved');
    assert.equal(storedCare.__friendScheduleMap['INV-ACTIVE1'], true, 'Active friend untouched');
    assert.equal(postedBodies[0]?.body?.spreadsheetId, fakeSid, 'Forwards explicit spreadsheetId');

    // 2) Delete/Purge mode: deletes __friendProfiles as well
    const deleteRes = await cleanupFriendMetadataInCareDataset(
      fakeGasUrl,
      fakePin,
      ['INV-BLOCKED1'],
      { removeProfiles: true, spreadsheetId: fakeSid }
    );
    assert.equal(deleteRes.ok, true);
    assert.equal(storedCare.__friendProfiles['INV-BLOCKED1'], undefined, 'Profile completely deleted from sheet care JSON');
    assert.equal(Boolean(storedCare.__friendProfiles['INV-ACTIVE1']), true, 'Active friend profile preserved');

    // 3) Batch shared AI cleanup
    const aiBatchRes = await saveCloudSharedGeminiConfigBatch(fakeGasUrl, fakePin, {
      revokeCodeIds: ['INV-BLOCKED1'],
      spreadsheetId: fakeSid,
    });
    assert.equal(aiBatchRes.ok, true);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('v145: purgeRevokedFriendInvites falls back seamlessly to per-item mode=delete when legacy Code.gs does not yet support purge_revoked', async () => {
  const origFetch = globalThis.fetch;
  const calls: any[] = [];
  const fakeGasUrl = 'https://script.google.com/macros/s/AKfycbLegacyFallbackEndpoint123456/exec';
  const fakePin = '12345678';
  const fakeSid = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789ABCDEF';

  let rows: FriendInviteItem[] = [
    {
      codeId: 'INV-REV1',
      inviteCode: '11112222',
      label: '안쓰는친구1',
      status: 'REVOKED',
      maxDevices: 2,
      boundDeviceCount: 1,
      aiAllowed: false,
      scheduleAllowed: false,
      createdAt: '2026-12-01',
      boundAt: '2026-12-01',
      lastSeenAt: '2026-12-02',
    },
    {
      codeId: 'INV-REV2',
      inviteCode: '33334444',
      label: '안쓰는친구2',
      status: 'REVOKED',
      maxDevices: 1,
      boundDeviceCount: 0,
      aiAllowed: false,
      scheduleAllowed: false,
      createdAt: '2026-12-01',
      boundAt: '',
      lastSeenAt: '',
    },
    {
      codeId: 'INV-ACT1',
      inviteCode: '55556666',
      label: '쓰는친구',
      status: 'BOUND',
      maxDevices: 2,
      boundDeviceCount: 1,
      aiAllowed: true,
      scheduleAllowed: true,
      createdAt: '2026-12-05',
      boundAt: '2026-12-05',
      lastSeenAt: '2026-12-23',
    },
  ];

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
    calls.push(body);
    if (body.action === 'updateFriendInviteStatus' && body.mode === 'purge_revoked') {
      // Simulate legacy deployed Code.gs rejecting unknown mode 'purge_revoked'
      return new Response(
        JSON.stringify({ ok: false, error: '지원하지 않는 상태 변경 모드입니다: purge_revoked' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (body.action === 'updateFriendInviteStatus' && body.mode === 'delete') {
      rows = rows.filter((r) => r.codeId !== body.codeId);
      return new Response(
        JSON.stringify({ ok: true, items: rows }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ ok: false, error: 'unexpected' }), { status: 400 });
  }) as typeof fetch;

  try {
    const res = await purgeRevokedFriendInvites(
      fakeGasUrl,
      fakePin,
      ['INV-REV1', 'INV-REV2'],
      { spreadsheetId: fakeSid }
    );
    assert.equal(res.ok, true);
    assert.equal(res.deletedCount, 2);
    assert.equal(res.items?.length, 1);
    assert.equal(res.items?.[0]?.codeId, 'INV-ACT1');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('v145: StoreAdminFriendInvitesPanel surfaces prominent sheet purge actions for REVOKED invites and batch cleanup button', () => {
  const sampleInvites: FriendInviteItem[] = [
    {
      codeId: 'INV-REV1',
      inviteCode: '11112222',
      label: '차단한친구A',
      status: 'REVOKED',
      maxDevices: 2,
      boundDeviceCount: 1,
      aiAllowed: false,
      scheduleAllowed: false,
      createdAt: '2026-12-01',
      boundAt: '2026-12-01',
      lastSeenAt: '2026-12-02',
    },
    {
      codeId: 'INV-ACT1',
      inviteCode: '55556666',
      label: '사용중친구B',
      status: 'BOUND',
      maxDevices: 2,
      boundDeviceCount: 1,
      aiAllowed: true,
      scheduleAllowed: true,
      createdAt: '2026-12-05',
      boundAt: '2026-12-05',
      lastSeenAt: '2026-12-23',
    },
  ];

  const noop = () => {};
  const html = renderToStaticMarkup(
    React.createElement(StoreAdminFriendInvitesPanel, {
      ctx: {
        busyInviteCodeId: null,
        cardBg: 'bg-white',
        copiedInviteCodeId: null,
        editProfileDraft: { storeName: '', consultantName: '', phone: '' },
        editingNoticeCodeId: null,
        editingProfileCodeId: null,
        friendInvites: sampleInvites,
        friendNoticesMap: {},
        friendLabelInput: '',
        friendPanelError: null,
        friendRemoteProfiles: {},
        friendScheduleMap: {},
        handleClearSharedAiKey: noop,
        handleCopyFriendInviteGuide: noop,
        handleCycleMaxDevices: noop,
        handleIssueFriendInvite: noop,
        handleMutateFriendInvite: noop,
        handlePurgeRevokedFriendInvites: noop,
        handleClearFriendNotice: noop,
        handleOpenFriendNoticeEditor: noop,
        handleOpenRemoteProfileEditor: noop,
        handleSaveFriendNotice: noop,
        handleRefreshFriendInvites: noop,
        handleSaveRemoteProfileForFriend: noop,
        handleSaveSharedAiKey: noop,
        handleToggleFriendAiAllowed: noop,
        handleToggleFriendScheduleAllowed: noop,
        handleToggleGlobalSharedAi: noop,
        inputCls: 'border-slate-200',
        isIssuingInvite: false,
        isLoadingInvites: false,
        isPurgingRevokedInvites: false,
        isSavingFriendNotice: false,
        isSavingRemoteProfile: false,
        isSavingSharedAi: false,
        masterSheetUrl: 'https://docs.google.com/spreadsheets/d/TEST_MASTER/edit',
        mutedText: 'text-slate-500',
        newFriendMaxDevices: 3,
        newFriendNameInput: '',
        newFriendPhoneInput: '',
        newFriendStoreInput: '',
        noticeDraftText: '',
        setEditProfileDraft: noop,
        setEditingNoticeCodeId: noop,
        setEditingProfileCodeId: noop,
        setNoticeDraftText: noop,
        setFriendLabelInput: noop,
        setNewFriendMaxDevices: noop,
        setNewFriendNameInput: noop,
        setNewFriendPhoneInput: noop,
        setNewFriendStoreInput: noop,
        setSharedKeyDraft: noop,
        sharedAiState: {
          hasSharedKey: false,
          maskedSharedKey: '',
          globalEnabled: false,
          friendAiMap: {},
        },
        sharedKeyDraft: '',
        subBoxBg: 'bg-slate-50',
      },
    })
  );

  assert.ok(
    html.includes('차단 계정 1명 시트 일괄 삭제'),
    'Should render top batch sheet purge button when revoked invites exist'
  );
  assert.ok(
    html.includes('시트 완전 삭제'),
    'Should surface direct [시트 완전 삭제] button on REVOKED card without opening hidden menu'
  );
  assert.ok(
    html.includes('연동 시트 열기'),
    'Should provide direct link to open the connected Google Sheet'
  );
});
