/**
 * Sensory feedback & device hardware helpers:
 * - Click sound (./audio/click.mp3) + Web Audio API synthesized tabletop FX
 * - Tactile Vibration API patterns
 * - Screen Wake Lock API (keeps display awake during game sessions)
 */

let audioCtx = null;
let clickEl = null;
let wakeLockSentinel = null;
let wakeLockDesired = true;
let soundEnabled = true;
let vibrationEnabled = true;

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, durationMs, type = 'sine', volume = 0.08, delayMs = 0) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  } catch {
    // Audio playback blocked before interaction
  }
}

export function initFeedback(settings) {
  clickEl = document.getElementById('clickSound');
  applyFeedbackSettings(settings);

  // Re-acquire wake lock whenever tab returns to foreground
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wakeLockDesired) {
      requestWakeLock();
    }
  });

  // Also ensure wake lock activates on first user gesture (required by some mobile browsers)
  const activateOnGesture = () => {
    if (wakeLockDesired && !wakeLockSentinel) {
      requestWakeLock();
    }
  };
  window.addEventListener('pointerdown', activateOnGesture, { passive: true });
}

export function applyFeedbackSettings({ sound, vibration, wakeLock }) {
  soundEnabled = Boolean(sound);
  vibrationEnabled = Boolean(vibration);
  wakeLockDesired = Boolean(wakeLock);

  if (wakeLockDesired) {
    requestWakeLock();
  } else {
    releaseWakeLock();
  }
}

export function isWakeLockSupported() {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

export function isWakeLockActive() {
  return Boolean(wakeLockSentinel && !wakeLockSentinel.released);
}

export async function requestWakeLock() {
  if (!wakeLockDesired || !isWakeLockSupported()) return false;
  if (document.visibilityState !== 'visible') return false;
  try {
    if (wakeLockSentinel && !wakeLockSentinel.released) return true;
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
    });
    return true;
  } catch {
    return false;
  }
}

export async function releaseWakeLock() {
  if (wakeLockSentinel) {
    try {
      await wakeLockSentinel.release();
    } catch {
      // ignore
    }
    wakeLockSentinel = null;
  }
}

export function vibrate(pattern) {
  if (!vibrationEnabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

export function playClick() {
  vibrate(12);
  if (!soundEnabled) return;
  if (clickEl) {
    try {
      clickEl.currentTime = 0;
      const p = clickEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => playTone(520, 45, 'triangle', 0.05));
      }
      return;
    } catch {
      // fallback below
    }
  }
  playTone(520, 45, 'triangle', 0.05);
}

export function playHoldStart() {
  vibrate(18);
  playTone(320, 60, 'sine', 0.04);
}

export function playUnlock() {
  vibrate([25, 35, 45]);
  playTone(523.25, 110, 'triangle', 0.08, 0);
  playTone(659.25, 140, 'triangle', 0.08, 70);
}

export function playLetterWrite() {
  vibrate(20);
  playTone(440, 75, 'triangle', 0.07);
}

export function playSilence() {
  vibrate([60, 40, 60]);
  playTone(392, 130, 'sine', 0.09, 0);
  playTone(293.66, 220, 'sine', 0.09, 90);
}

export function playKnock() {
  vibrate(30);
  playTone(170, 70, 'triangle', 0.14, 0);
  playTone(130, 55, 'sine', 0.1, 45);
}

export function playError() {
  vibrate([50, 50, 90]);
  playTone(220, 140, 'sawtooth', 0.06, 0);
  playTone(175, 220, 'sawtooth', 0.06, 110);
}

export function playVictory() {
  vibrate([40, 40, 40, 40, 140]);
  playTone(523.25, 130, 'triangle', 0.09, 0);
  playTone(659.25, 130, 'triangle', 0.09, 110);
  playTone(783.99, 150, 'triangle', 0.1, 220);
  playTone(1046.5, 320, 'triangle', 0.11, 340);
}

export function playTimerEnd() {
  vibrate([90, 70, 90, 70, 150]);
  playTone(587.33, 150, 'sine', 0.1, 0);
  playTone(440, 180, 'sine', 0.1, 170);
  playTone(587.33, 260, 'sine', 0.11, 360);
}

