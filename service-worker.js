/**
 * Strictly Scoped Service Worker for Phantom Ink Assistant.
 * - Uses a unique cache prefix (`phantom-ink-assistant-cache-`)
 * - Uses strictly relative asset URLs for zero-config GitHub Pages (Deploy from a branch)
 * - NEVER modifies caches, storage, or Service Workers of sibling apps on username.github.io
 */

const CACHE_PREFIX = 'phantom-ink-assistant-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v3.2.0`;
const FONTS_CACHE = `${CACHE_PREFIX}fonts-v1`;

const ASSETS_TO_PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './audio/click.mp3',
  './ico/favicon.ico',
  './ico/icon.svg',
  './ico/apple-touch-icon.png',
  './ico/icon_maskable_512.png',
  './ico/icon_x48.png',
  './ico/icon_x72.png',
  './ico/icon_x96.png',
  './ico/icon_x128.png',
  './ico/icon_x192.png',
  './ico/icon_x384.png',
  './ico/icon_x512.png',
  './ico/icon_x1024.png',
  './scripts/app.js',
  './scripts/data/words.js',
  './scripts/data/questions.js',
  './scripts/data/i18n.js',
  './scripts/core/storage.js',
  './scripts/core/deckHistory.js',
  './scripts/core/feedback.js',
  './scripts/core/timer.js',
  './scripts/core/pwa.js',
  './scripts/core/state.js',
  './scripts/ui/components.js',
  './scripts/ui/pages/startPage.js',
  './scripts/ui/pages/setupPage.js',
  './scripts/ui/pages/wordSelectPage.js',
  './scripts/ui/pages/spiritRevealPage.js',
  './scripts/ui/pages/turnHubPage.js',
  './scripts/ui/pages/paperHubPage.js',
  './scripts/ui/pages/mediumHandPage.js',
  './scripts/ui/pages/spiritChoosePage.js',
  './scripts/ui/pages/clueRevealPage.js',
  './scripts/ui/pages/eyeRevealPage.js',
  './scripts/ui/pages/guessPage.js',
  './scripts/ui/pages/gameOverPage.js',
  './scripts/ui/pages/rulesPage.js',
  './scripts/ui/pages/settingsPage.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([CACHE_NAME, FONTS_CACHE]);
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && !keep.has(name))
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache Google Fonts inside this app's isolated font cache for crisp offline typography
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((response) => {
              if (response && (response.ok || response.type === 'opaque')) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached);
        })
      )
    );
    return;
  }

  // Strictly ignore requests outside this Service Worker's own registration scope
  const scopeUrl = new URL(self.registration.scope);
  if (url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) {
    return;
  }

  // Network-first for HTML navigations (picks up updates cleanly while staying 100% offline-safe)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Stale-while-revalidate for app modules & static assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
