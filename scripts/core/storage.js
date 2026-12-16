/**
 * Strictly namespaced localStorage wrapper so this app NEVER reads, overwrites,
 * or clears data belonging to any other application hosted on the same
 * GitHub Pages origin (e.g. username.github.io/other-app).
 */

export const APP_STORAGE_PREFIX = 'phantom_ink_assistant_v2:';

export const STORAGE_KEYS = {
  SETTINGS: `${APP_STORAGE_PREFIX}settings`,
  GAME: `${APP_STORAGE_PREFIX}game`,
  DECK_HISTORY: `${APP_STORAGE_PREFIX}deck_history`,
};

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[Storage] Failed to read key:', key, err);
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('[Storage] Failed to write key:', key, err);
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (err) {
    console.warn('[Storage] Failed to remove key:', key, err);
  }
}
