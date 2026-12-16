/**
 * GitHub Pages safe PWA lifecycle controller:
 * - Registers ./service-worker.js strictly scoped to THIS app directory (./)
 * - Captures beforeinstallprompt & detects standalone / iOS Safari
 * - Provides safe "Reinstall App" that ONLY removes caches with THIS app's
 *   unique prefix and unregisters ONLY THIS app's scoped Service Worker,
 *   never touching localStorage or other apps on username.github.io.
 */

export const APP_CACHE_PREFIX = 'phantom-ink-assistant-cache-';

let deferredInstallPrompt = null;
let listeners = [];

function notifyListeners() {
  const snapshot = getPwaStatus();
  listeners.forEach((fn) => fn(snapshot));
}

export function getAppScopeUrl() {
  return new URL('./', window.location.href).href;
}

export function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

export function isIosDevice() {
  const ua = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua);
}

export function getPwaStatus() {
  return {
    isInstalled: isStandaloneMode(),
    canInstallPrompt: Boolean(deferredInstallPrompt),
    isIos: isIosDevice(),
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  };
}

export function subscribePwaStatus(fn) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((item) => item !== fn);
  };
}

export function initPwa() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./service-worker.js', { scope: './' })
        .catch((err) => {
          console.warn('[PWA] Service Worker registration skipped/failed:', err);
        });
    });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyListeners();
  });

  window.addEventListener('online', notifyListeners);
  window.addEventListener('offline', notifyListeners);
}

export async function triggerInstallPrompt() {
  if (!deferredInstallPrompt) return false;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === 'accepted') {
    deferredInstallPrompt = null;
    notifyListeners();
    return true;
  }
  return false;
}

let reinstallingNow = false;

export function isReinstallingApp() {
  return reinstallingNow;
}

/**
 * Safely reinstalls/refreshes ONLY this app's Service Worker & CacheStorage.
 * - NEVER clears localStorage (all saves, deck history & settings stay intact)
 * - NEVER unregisters Service Workers belonging to sibling GitHub Pages repos
 * - NEVER deletes CacheStorage entries belonging to other apps
 */
export async function reinstallAppPreservingSaves() {
  reinstallingNow = true;
  const myScope = getAppScopeUrl();

  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations
          .filter((reg) => reg.scope === myScope)
          .map((reg) => reg.unregister())
      );
    } catch (err) {
      console.warn('[PWA] Scoped SW unregister failed:', err);
    }
  }

  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith(APP_CACHE_PREFIX))
          .map((name) => caches.delete(name))
      );
    } catch (err) {
      console.warn('[PWA] Scoped cache delete failed:', err);
    }
  }

  // Reload clean URL with cache-bust parameter stripped after boot
  const url = new URL(window.location.href);
  url.searchParams.set('reinstalled', String(Date.now()));
  window.location.replace(url.toString());
}

