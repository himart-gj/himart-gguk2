import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { installGlobalPwaInstallListeners } from './utils/pwaInstallManager';
import {
  BootEntryMode,
  resolveBootEntryMode,
  syncFriendRemoteProfileFromCloud,
} from './utils/shareQuoteCodec';
import {
  FRIEND_DEVICE_REVOKED_KEY,
  FRIEND_ROLE_CHANGED_EVENT,
  isFriendRestrictedMode,
  purgeLocalScheduleAndOwnerState,
  verifyFriendSessionHeartbeat,
} from './utils/friendAccessGuard';
import { installMobileViewportAndKeyboardGuard } from './utils/mobileQaRuntime';
import {
  canSafelyAutoReloadForSwUpdate,
  flushRegisteredWorkspaceDraftNow,
  installGlobalCameraAndLifecycleDraftLocks,
  isRecentCameraOrOcrActivity,
  subscribeSafeIdleForSwUpdate,
} from './utils/workspaceDraftPersistence';
import StaffApp from './App';
import {
  CustomerShareStandaloneRoot,
  PublicZeroTrustGateRoot,
} from './components/CustomerShareQuoteView';
import './index.css';

declare global {
  interface Window {
    __HIMART_BOOT_OK__?: boolean;
  }
}

installGlobalPwaInstallListeners();
installGlobalCameraAndLifecycleDraftLocks();

const INITIAL_BOOT_MODE: BootEntryMode = resolveBootEntryMode();
if (INITIAL_BOOT_MODE === 'staff-app' && isFriendRestrictedMode()) {
  purgeLocalScheduleAndOwnerState();
}

export const APP_BUILD_VERSION = 'v150';

export async function forceRefreshAppNow(): Promise<void> {
  flushRegisteredWorkspaceDraftNow();
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => {})));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => {})));
    }
  } catch {
    // ignore
  }
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('_v', String(Date.now()));
  window.location.replace(nextUrl.toString());
}

const HEARTBEAT_COOLDOWN_MS = 60_000;
const SW_UPDATE_POLL_MS = 300_000;

const RootDispatcher: React.FC = () => {
  const [mode, setMode] = useState<BootEntryMode>(INITIAL_BOOT_MODE);

  useEffect(() => {
    window.__HIMART_BOOT_OK__ = true;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_boot')) {
        url.searchParams.delete('_boot');
        window.history.replaceState(window.history.state, '', url.toString());
      }
    } catch {
      // ignore
    }
    const cleanupViewportGuard = installMobileViewportAndKeyboardGuard();
    if (!import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((r) => r.unregister().catch(() => {}));
        })
        .catch(() => {});
    }
    return cleanupViewportGuard;
  }, []);

  useEffect(() => {
    const syncEntryGate = () => {
      try {
        if (localStorage.getItem(FRIEND_DEVICE_REVOKED_KEY) === '1') {
          setMode((prev) => (prev === 'customer-quote' ? prev : 'public-gate'));
          return;
        }
      } catch {
        // ignore
      }
      const next = resolveBootEntryMode();
      setMode((prev) => {
        if (prev === 'customer-quote') return prev;
        return next;
      });
    };

    window.addEventListener(FRIEND_ROLE_CHANGED_EVENT, syncEntryGate);
    window.addEventListener('storage', syncEntryGate);
    return () => {
      window.removeEventListener(FRIEND_ROLE_CHANGED_EVENT, syncEntryGate);
      window.removeEventListener('storage', syncEntryGate);
    };
  }, []);

  useEffect(() => {
    if (mode !== 'staff-app' || !isFriendRestrictedMode()) return;

    purgeLocalScheduleAndOwnerState();
    let lastCheckedAt = Date.now();
    const runHeartbeatAndProfileSync = async () => {
      const status = await verifyFriendSessionHeartbeat();
      if (status === 'valid' || status === 'offline') {
        await syncFriendRemoteProfileFromCloud();
      }
    };
    void runHeartbeatAndProfileSync();

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (!isFriendRestrictedMode()) return;
      if (isRecentCameraOrOcrActivity()) return;
      const now = Date.now();
      if (now - lastCheckedAt < HEARTBEAT_COOLDOWN_MS) return;
      lastCheckedAt = now;
      void runHeartbeatAndProfileSync();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [mode]);

  useEffect(() => {
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      let refreshing = false;
      let pendingReloadOnIdle = false;
      let activeReg: ServiceWorkerRegistration | null = null;
      const hadController = Boolean(navigator.serviceWorker.controller);

      const performSafeReload = () => {
        if (refreshing) return;
        flushRegisteredWorkspaceDraftNow();
        refreshing = true;
        window.location.reload();
      };

      const tryActivateWaitingWorker = (worker?: ServiceWorker | null) => {
        const target = worker || activeReg?.waiting;
        if (!target) return;
        if (mode !== 'customer-quote' && !canSafelyAutoReloadForSwUpdate()) {
          // 견적 작성·제안서 확인·카메라 스캔 중에는 절대 강제 활성화/리로드하지 않고 홈 복귀 시점까지 보류
          return;
        }
        flushRegisteredWorkspaceDraftNow();
        target.postMessage({ type: 'SKIP_WAITING' });
      };

      const onControllerChange = () => {
        if (!hadController || refreshing) return;
        flushRegisteredWorkspaceDraftNow();
        if (mode !== 'customer-quote' && !canSafelyAutoReloadForSwUpdate()) {
          pendingReloadOnIdle = true;
          return;
        }
        performSafeReload();
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      const unsubscribeIdle = subscribeSafeIdleForSwUpdate(() => {
        if (pendingReloadOnIdle) {
          pendingReloadOnIdle = false;
          performSafeReload();
          return;
        }
        if (activeReg?.waiting) {
          tryActivateWaitingWorker(activeReg.waiting);
        }
      });

      const attachAndActivate = (reg: ServiceWorkerRegistration) => {
        activeReg = reg;
        if (reg.waiting) {
          tryActivateWaitingWorker(reg.waiting);
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              tryActivateWaitingWorker(nw);
            }
          });
        });
        if (!isRecentCameraOrOcrActivity() && canSafelyAutoReloadForSwUpdate()) {
          reg.update().catch(() => {});
        }
      };

      if (mode !== 'customer-quote') {
        navigator.serviceWorker
          .register('./sw.js?v=150', { updateViaCache: 'none' })
          .then(attachAndActivate)
          .catch(() => {});
      } else {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => {
            if (reg) attachAndActivate(reg);
          })
          .catch(() => {});
      }

      const checkSwUpdate = () => {
        if (document.visibilityState !== 'visible' || !activeReg) return;
        // 카메라 촬영·갤러리 복귀 직후 또는 견적 작성 중에는 SW 업데이트 체크/강제 교체를 수행하지 않음
        if (isRecentCameraOrOcrActivity() || !canSafelyAutoReloadForSwUpdate()) {
          return;
        }
        activeReg.update().catch(() => {});
        if (activeReg.waiting) {
          tryActivateWaitingWorker(activeReg.waiting);
        }
      };
      const pollTimer = window.setInterval(checkSwUpdate, SW_UPDATE_POLL_MS);
      document.addEventListener('visibilitychange', checkSwUpdate);

      return () => {
        window.clearInterval(pollTimer);
        unsubscribeIdle();
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
        document.removeEventListener('visibilitychange', checkSwUpdate);
      };
    }
  }, [mode]);

  if (mode === 'customer-quote') {
    return <CustomerShareStandaloneRoot />;
  }
  if (mode === 'public-gate') {
    return (
      <PublicZeroTrustGateRoot
        onStaffVerified={() => setMode('staff-app')}
      />
    );
  }
  return <StaffApp />;
};

const rootContainer = document.getElementById('root')!;
createRoot(rootContainer).render(<RootDispatcher />);
window.__HIMART_BOOT_OK__ = true;
