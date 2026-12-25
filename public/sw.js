const CACHE_NAME = 'himart-shell-v149';
const DATA_CACHE_NAME = 'himart-data-v149';
const APP_SHELL = ['./', './index.html', './app-manifest.json'];

self.addEventListener('install', (event) => {
  // 견적 작성·카메라 스캔 도중 강제 제어권 탈취(controllerchange -> reload)를 막기 위해
  // install 단계에서는 skipWaiting()을 자동 호출하지 않고 클라이언트 유휴 신호(SKIP_WAITING)만 대기합니다.
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        APP_SHELL.map((u) =>
          fetch(u, { cache: 'no-store' })
            .then((res) => (res && res.ok ? cache.put(u, res) : null))
            .catch(() => {})
        )
      )
    )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        // 직전 1개 셸 캐시는 유지하여 이미 열려 있는 상담 화면의 지연 로딩 청크(ChunkLoadError)를 방지
        const priorShellCaches = keys
          .filter((k) => k.startsWith('himart-shell-v') && k !== CACHE_NAME)
          .sort((a, b) => {
            const na = Number(a.replace('himart-shell-v', '')) || 0;
            const nb = Number(b.replace('himart-shell-v', '')) || 0;
            return nb - na;
          });
        const keepPrevShell = priorShellCaches[0] || null;

        return Promise.all(
          keys
            .filter(
              (k) =>
                k !== CACHE_NAME &&
                k !== DATA_CACHE_NAME &&
                k !== keepPrevShell
            )
            .map((k) => caches.delete(k))
        );
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Data JSON files: Network-First, fallback to cache
  if (url.pathname.endsWith('-data.json')) {
    event.respondWith(
      fetch(request.url, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(DATA_CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // HTML navigation requests always fetch fresh from network (no-store)
  const isHtmlNav =
    request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html');

  if (isHtmlNav) {
    event.respondWith(
      fetch(request.url, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((res) => res || caches.match('./index.html'))
        )
    );
    return;
  }

  // Subresources (.js, .css, images, fonts): never fall back to index.html (prevents MIME module errors)
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
