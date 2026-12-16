import {
  TIMER_PRESETS,
  getGame,
  getSettings,
  startNewGame,
  updateSettings,
} from '../../core/state.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import { ICONS, escapeHtml, showConfirmModal, showToast } from '../components.js';

function formatPresetLabel(lang, seconds) {
  if (seconds === 0) return t(lang, 'timerOff');
  if (seconds % 60 === 0 && seconds >= 120) {
    return t(lang, 'timerMinutesShort', { min: seconds / 60 });
  }
  return t(lang, 'timerSecondsShort', { sec: seconds });
}

export function renderSetupPage() {
  const settings = getSettings();
  const lang = settings.language;
  const savedGame = getGame();
  const hasActiveSave = Boolean(savedGame && savedGame.screen !== 'game-over');
  const isDigital = Boolean(settings.digitalPadDefault);
  const currentTimer = Number(settings.turnTimerSeconds) || 0;

  const stage = document.createElement('div');
  stage.className = 'screen-shell setup-shell';

  stage.innerHTML = `
    <div class="screen-header">
      <p class="eyebrow">${escapeHtml(t(lang, 'setupEyebrow'))}</p>
      <h1 class="page-title">${escapeHtml(t(lang, 'setupTitle'))}</h1>
    </div>

    <div class="screen-body setup-body">
      <div class="setup-block">
        <span class="field-label">${escapeHtml(t(lang, 'setupModeLabel'))}</span>
        <div class="mode-cards-grid" role="radiogroup" aria-label="${escapeHtml(t(lang, 'setupModeLabel'))}">
          <button
            type="button"
            class="mode-card ${isDigital ? 'is-selected' : ''}"
            data-mode="digital"
            role="radio"
            aria-checked="${isDigital ? 'true' : 'false'}"
          >
            <div class="mode-card-head">
              <span class="mode-card-icon">${ICONS.grid}</span>
              <span class="mode-card-title">${escapeHtml(t(lang, 'modeDigitalTitle'))}</span>
              <span class="mode-card-check" aria-hidden="true">${ICONS.check}</span>
            </div>
            <p class="mode-card-desc">${escapeHtml(t(lang, 'modeDigitalDesc'))}</p>
          </button>

          <button
            type="button"
            class="mode-card ${!isDigital ? 'is-selected' : ''}"
            data-mode="paper"
            role="radio"
            aria-checked="${!isDigital ? 'true' : 'false'}"
          >
            <div class="mode-card-head">
              <span class="mode-card-icon">${ICONS.layers}</span>
              <span class="mode-card-title">${escapeHtml(t(lang, 'modePaperTitle'))}</span>
              <span class="mode-card-check" aria-hidden="true">${ICONS.check}</span>
            </div>
            <p class="mode-card-desc">${escapeHtml(t(lang, 'modePaperDesc'))}</p>
          </button>
        </div>
      </div>

      <div class="setup-block">
        <span class="field-label">${escapeHtml(t(lang, 'setupTimerLabel'))}</span>
        <div class="timer-preset-bar" role="radiogroup" aria-label="${escapeHtml(t(lang, 'setupTimerLabel'))}">
          ${TIMER_PRESETS.map(
            (sec) => `
            <button
              type="button"
              class="seg-btn timer-preset-btn tabular-nums ${currentTimer === sec ? 'is-active' : ''}"
              data-timer="${sec}"
              role="radio"
              aria-checked="${currentTimer === sec ? 'true' : 'false'}"
            >
              ${escapeHtml(formatPresetLabel(lang, sec))}
            </button>
          `
          ).join('')}
        </div>
      </div>
    </div>

    <div class="screen-footer">
      <div class="footer-split-back">
        <button type="button" class="btn btn-secondary btn-icon-sq setup-back-btn" aria-label="${escapeHtml(t(lang, 'backBtn'))}" title="${escapeHtml(t(lang, 'backBtn'))}">
          ${ICONS.chevronLeft}
        </button>
        <button type="button" class="btn btn-primary btn-lg setup-go-btn">
          <span>${escapeHtml(t(lang, 'setupProceedBtn'))}</span>${ICONS.arrowRight}
        </button>
      </div>
    </div>
  `;

  stage.querySelectorAll('.mode-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      updateSettings({ digitalPadDefault: btn.dataset.mode === 'digital' });
    });
  });

  stage.querySelectorAll('.timer-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      playClick();
      updateSettings({ turnTimerSeconds: Number(btn.dataset.timer) || 0 });
    });
  });

  stage.querySelector('.setup-back-btn').addEventListener('click', () => {
    playClick();
    window.dispatchEvent(new CustomEvent('phantom:back-lobby'));
  });

  const launchMatch = () => {
    const fresh = getSettings();
    const { notices } = startNewGame({
      digitalPad: fresh.digitalPadDefault,
      timerSeconds: fresh.turnTimerSeconds,
    });
    if (notices.length > 0) {
      showToast(t(lang, notices[0]));
    }
  };

  stage.querySelector('.setup-go-btn').addEventListener('click', () => {
    playClick();
    if (hasActiveSave) {
      showConfirmModal({
        title: t(lang, 'overwriteGameTitle'),
        body: t(lang, 'overwriteGameBody'),
        confirmLabel: t(lang, 'confirm'),
        cancelLabel: t(lang, 'cancel'),
        onConfirm: launchMatch,
      });
    } else {
      launchMatch();
    }
  });

  return stage;
}
