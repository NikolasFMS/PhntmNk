/**
 * Lightweight, DOM-friendly turn/round timer for Phantom Ink.
 * Updates live timer elements in-place via data attributes so countdown ticks
 * never cause full-page re-renders or interrupt Hold-to-Unlock gestures.
 */

import { playTimerEnd } from './feedback.js';

let configuredDuration = 0; // seconds (0 = disabled)
let remainingSeconds = 0;
let running = false;
let intervalId = null;
let alertedZero = false;

export function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function syncDom() {
  const timeStr = formatTime(remainingSeconds);
  const ratio = configuredDuration > 0 ? remainingSeconds / configuredDuration : 0;
  const isLow = configuredDuration > 0 && remainingSeconds > 0 && remainingSeconds <= 15;
  const isExpired = configuredDuration > 0 && remainingSeconds === 0;

  document.querySelectorAll('[data-timer-text]').forEach((el) => {
    el.textContent = timeStr;
  });

  document.querySelectorAll('[data-timer-progress]').forEach((el) => {
    el.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
  });

  document.querySelectorAll('[data-timer-root]').forEach((el) => {
    el.classList.toggle('is-running', running);
    el.classList.toggle('is-low', isLow);
    el.classList.toggle('is-expired', isExpired);
  });

  document.querySelectorAll('[data-timer-toggle-icon]').forEach((el) => {
    el.dataset.state = running ? 'running' : 'paused';
  });
}

function clearTick() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function tick() {
  if (!running) return;
  if (remainingSeconds > 0) {
    remainingSeconds -= 1;
    if (remainingSeconds === 0 && !alertedZero) {
      alertedZero = true;
      running = false;
      clearTick();
      playTimerEnd();
    }
    syncDom();
  } else {
    running = false;
    clearTick();
    syncDom();
  }
}

export function getTimerSnapshot() {
  return {
    duration: configuredDuration,
    remaining: remainingSeconds,
    running,
    isLow: configuredDuration > 0 && remainingSeconds > 0 && remainingSeconds <= 15,
    isExpired: configuredDuration > 0 && remainingSeconds === 0,
  };
}

export function syncTimerConfig(durationSeconds, { reset = false } = {}) {
  const nextDur = Math.max(0, Number(durationSeconds) || 0);
  if (nextDur !== configuredDuration || reset) {
    configuredDuration = nextDur;
    remainingSeconds = nextDur;
    running = false;
    alertedZero = false;
    clearTick();
  }
  syncDom();
}

export function resetTimerForNewTurn(durationSeconds) {
  configuredDuration = Math.max(0, Number(durationSeconds) || 0);
  remainingSeconds = configuredDuration;
  running = false;
  alertedZero = false;
  clearTick();
  syncDom();
}

export function toggleTimer() {
  if (configuredDuration <= 0) return false;
  if (remainingSeconds <= 0) {
    remainingSeconds = configuredDuration;
    alertedZero = false;
  }
  running = !running;
  if (running) {
    clearTick();
    intervalId = setInterval(tick, 1000);
  } else {
    clearTick();
  }
  syncDom();
  return running;
}

export function stopTimer() {
  running = false;
  clearTick();
  syncDom();
}
