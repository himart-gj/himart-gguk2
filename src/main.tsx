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
import StaffApp from './App';
import {
  CustomerShareStandaloneRoot,
  PublicZeroTrustGateRoot,
} from './components/CustomerShareQuoteView';
import './index.css';

installGlobalPwaInstallListeners();

// 엔트리 최상단에서 동기 판별:
// 1) 'customer-quote': 고객 견적 링크(?s=, ?q=, /q/) -> 오직 고객 견적서만 렌더링
// 2) 'public-gate': 주소 뒤쪽(?s=...)을 지우고 루트 주소로 접속한 비인증 기기/시크릿모드 -> 직원용 App 렌더링 차단
// 3) 'staff-app': 인증된 직원 단말기(또는 1기기 귀속 완료 친구 단말기)만 본 업무용 앱(App.tsx) 렌더링
const INITIAL_BOOT_MODE: BootEntryMode = resolveBootEntryMode();
if (INITIAL_BOOT_MODE === 'staff-app' && isFriendRestrictedMode()) {
  purgeLocalScheduleAndOwnerState();
}

export const APP_BUILD_VERSION = 'v80';

export async function forceRefreshAppNow(): Promise<void> {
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

const RootDispatcher: React.FC = () => {
  const [mode, setMode] = useState<BootEntryMode>(INITIAL_BOOT_MODE);

  useEffect(() => {
    const cleanupViewportGuard = installMobileViewportAndKeyboardGuard();
    // 개발 서버(Vite Dev) 환경에서 이전 세션의 서비스워커가 모듈 요청(/src/*)을 가로채지 않도록 해제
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

  // 친구 기기 원격 차단(FRIEND_ROLE_CHANGED_EVENT / storage) 감지 시 새로고침 없이 즉시 잠금 게이트 전환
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

  // 친구 세션일 때 마운트 직후 1회 및 포그라운드 복귀 시(60초 쿨다운) 원격 차단 여부 검증 + 오너 원격 지정 프로필(지점명·이름·연락처) 동기화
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

  // 프로덕션 빌드에서 PWA 서비스워커 등록 및 포그라운드·주기적 자동 업데이트 점검 (v77 즉시 반영)
  useEffect(() => {
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      let refreshing = false;
      let activeReg: ServiceWorkerRegistration | null = null;
      const hadController = Boolean(navigator.serviceWorker.controller);
      const onControllerChange = () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      const attachAndActivate = (reg: ServiceWorkerRegistration) => {
        activeReg = reg;
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
        reg.update().catch(() => {});
      };

      if (mode !== 'customer-quote') {
        navigator.serviceWorker
          .register('./sw.js?v=80', { updateViaCache: 'none' })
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
        if (document.visibilityState === 'visible' && activeReg) {
          activeReg.update().catch(() => {});
          if (activeReg.waiting) {
            activeReg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        }
      };
      const pollTimer = window.setInterval(checkSwUpdate, 45_000);
      document.addEventListener('visibilitychange', checkSwUpdate);
      window.addEventListener('focus', checkSwUpdate);
      window.addEventListener('pageshow', checkSwUpdate);

      return () => {
        window.clearInterval(pollTimer);
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
        document.removeEventListener('visibilitychange', checkSwUpdate);
        document.removeEventListener('visibilitychange', checkSwUpdate);
        window.removeEventListener('focus', checkSwUpdate);
        window.removeEventListener('pageshow', checkSwUpdate);
      };
    }
  }, [mode]);

  if (mode === 'customer-quote') {
    return <CustomerShareStandaloneRoot />;
  }
  if (mode === 'public-gate') {
    return (
      <PublicZeroTrustGateRoot
        onStaffVerified={() => {
          setMode('staff-app');
        }}
      />
    );
  }
  return <StaffApp />;
};

createRoot(document.getElementById('root')!).render(<RootDispatcher />);
