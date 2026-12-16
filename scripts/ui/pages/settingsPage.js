import { getDeckStats, resetDeckHistory } from '../../core/deckHistory.js';
import {
  abandonGame,
  closeSheetModal,
  getGame,
  getSessionUi,
  getSettings,
  setSettingsTab,
  updateSettings,
} from '../../core/state.js';
import {
  applyFeedbackSettings,
  isWakeLockSupported,
  playClick,
} from '../../core/feedback.js';
import {
  getPwaStatus,
  reinstallAppPreservingSaves,
  triggerInstallPrompt,
} from '../../core/pwa.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  showConfirmModal,
  showInfoModal,
  showToast,
} from '../components.js';
import { renderRulesPage } from './rulesPage.js';

export function renderSettingsPage() {
  const settings = getSettings();
  const ui = getSessionUi();
  const lang = settings.language;
  const game = getGame();
  const stats = getDeckStats();
  const wakeSupported = isWakeLockSupported();
  const pwa = getPwaStatus();
  const activeTab = ui.settingsTab === 'rules' ? 'rules' : 'settings';
  const pageTitle = activeTab === 'rules' ? t(lang, 'rulesTitle') : t(lang, 'settingsTitle');

  const shell = document.createElement('section');
  shell.className = 'screen-shell settings-fullscreen-shell';

  // Pinned Full-Screen Header with Visible Title, Close button, and Settings | Rules Tabs
  const header = document.createElement('div');
  header.className = 'screen-header settings-screen-header';
  header.innerHTML = `
    <div class="screen-header-row settings-header-row">
      <div class="header-title-block">
        <h2 class="page-title settings-page-title">${escapeHtml(pageTitle)}</h2>
      </div>
      <button
        type="button"
        class="icon-btn icon-btn-sm settings-close-btn"
        aria-label="${escapeHtml(t(lang, 'close'))}"
        title="${escapeHtml(t(lang, 'close'))}"
      >
        ${ICONS.close}
      </button>
    </div>

    <div class="segmented settings-tabs" role="tablist">
      <button type="button" class="seg-btn tab-settings-btn ${activeTab === 'settings' ? 'is-active' : ''}" role="tab" aria-selected="${activeTab === 'settings'}">
        ${ICONS.sliders}<span>${escapeHtml(t(lang, 'tabSettings'))}</span>
      </button>
      <button type="button" class="seg-btn tab-rules-btn ${activeTab === 'rules' ? 'is-active' : ''}" role="tab" aria-selected="${activeTab === 'rules'}">
        ${ICONS.book}<span>${escapeHtml(t(lang, 'tabRules'))}</span>
      </button>
    </div>
  `;

  header.querySelector('.settings-close-btn').addEventListener('click', () => {
    playClick();
    closeSheetModal();
  });

  header.querySelector('.tab-settings-btn').addEventListener('click', () => {
    playClick();
    setSettingsTab('settings');
  });

  header.querySelector('.tab-rules-btn').addEventListener('click', () => {
    playClick();
    setSettingsTab('rules');
  });

  shell.appendChild(header);

  const body = document.createElement('div');
  body.className = 'screen-body settings-screen-body';

  if (activeTab === 'rules') {
    body.appendChild(renderRulesPage());
    shell.appendChild(body);
    return shell;
  }

  const grid = document.createElement('div');
  grid.className = 'settings-cards-grid';

  // 1. Compact Preferences Card (Theme + 2-col Sound/Haptics + Wake Lock)
  const prefsCard = document.createElement('section');
  prefsCard.className = 'settings-card';
  prefsCard.innerHTML = `
    <div class="setting-row setting-row-compact-theme">
      <span class="field-label">${escapeHtml(t(lang, 'settingTheme'))}</span>
      <div class="segmented segmented-compact" role="group" aria-label="${escapeHtml(t(lang, 'settingTheme'))}">
        <button type="button" class="seg-btn theme-light-btn ${settings.theme === 'light' ? 'is-active' : ''}">${escapeHtml(t(lang, 'themeLight'))}</button>
        <button type="button" class="seg-btn theme-dark-btn ${settings.theme === 'dark' ? 'is-active' : ''}">${escapeHtml(t(lang, 'themeDark'))}</button>
      </div>
    </div>

    <div class="settings-toggles-pair">
      <div class="toggle-tile">
        <span class="field-label">${escapeHtml(t(lang, 'settingSound'))}</span>
        <button type="button" class="switch sound-switch ${settings.sound ? 'is-on' : ''}" role="switch" aria-checked="${settings.sound}">
          <span class="switch-thumb"></span>
        </button>
      </div>

      <div class="toggle-tile">
        <span class="field-label">${escapeHtml(t(lang, 'settingVibration'))}</span>
        <button type="button" class="switch vib-switch ${settings.vibration ? 'is-on' : ''}" role="switch" aria-checked="${settings.vibration}">
          <span class="switch-thumb"></span>
        </button>
      </div>
    </div>

    <div class="setting-row setting-row-inline setting-row-compact">
      <div class="setting-copy">
        <span class="field-label">${escapeHtml(t(lang, 'settingWakeLock'))}</span>
        <p class="field-desc">${escapeHtml(wakeSupported ? t(lang, 'wakeLockActiveNote') : t(lang, 'wakeLockUnsupported'))}</p>
      </div>
      <button type="button" class="switch wake-switch ${settings.wakeLock ? 'is-on' : ''}" role="switch" aria-checked="${settings.wakeLock}" ${wakeSupported ? '' : 'disabled'}>
        <span class="switch-thumb"></span>
      </button>
    </div>
  `;

  const applyAndSave = (patch) => {
    updateSettings(patch);
    applyFeedbackSettings(getSettings());
  };

  prefsCard.querySelector('.theme-light-btn').addEventListener('click', () => {
    playClick();
    applyAndSave({ theme: 'light' });
  });
  prefsCard.querySelector('.theme-dark-btn').addEventListener('click', () => {
    playClick();
    applyAndSave({ theme: 'dark' });
  });
  prefsCard.querySelector('.sound-switch').addEventListener('click', () => {
    const next = !settings.sound;
    applyAndSave({ sound: next });
    if (next) playClick();
  });
  prefsCard.querySelector('.vib-switch').addEventListener('click', () => {
    const next = !settings.vibration;
    applyAndSave({ vibration: next });
    playClick();
  });
  prefsCard.querySelector('.wake-switch').addEventListener('click', () => {
    playClick();
    applyAndSave({ wakeLock: !settings.wakeLock });
  });

  grid.appendChild(prefsCard);

  // 2. Compact Deck History Card (side-by-side meters + inline reshuffle button)
  const deckCard = document.createElement('section');
  deckCard.className = 'settings-card';
  const objPct = Math.round((stats.objectsUsed / stats.objectsTotal) * 100);
  const qPct = Math.round((stats.questionsUsed / stats.questionsTotal) * 100);
  deckCard.innerHTML = `
    <div class="settings-card-head">
      <h3 class="section-title">${escapeHtml(t(lang, 'settingDeckSection'))}</h3>
      <button type="button" class="btn btn-secondary btn-sm reset-decks-btn">
        ${ICONS.refresh}<span>${escapeHtml(t(lang, 'resetDeckHistoryBtn'))}</span>
      </button>
    </div>
    <p class="compact-hint">${escapeHtml(t(lang, 'settingDeckDesc'))}</p>
    <div class="deck-meters deck-meters-pair">
      <div class="deck-meter">
        <div class="deck-meter-head tabular-nums">
          <span>${escapeHtml(t(lang, 'objectDeckStat', { used: stats.objectsUsed, total: stats.objectsTotal }))}</span>
          <span>${objPct}%</span>
        </div>
        <div class="meter-track"><div class="meter-bar" style="transform: scaleX(${objPct / 100})"></div></div>
      </div>
      <div class="deck-meter">
        <div class="deck-meter-head tabular-nums">
          <span>${escapeHtml(t(lang, 'questionDeckStat', { used: stats.questionsUsed, total: stats.questionsTotal }))}</span>
          <span>${qPct}%</span>
        </div>
        <div class="meter-track"><div class="meter-bar" style="transform: scaleX(${qPct / 100})"></div></div>
      </div>
    </div>
  `;

  deckCard.querySelector('.reset-decks-btn').addEventListener('click', () => {
    playClick();
    showConfirmModal({
      title: t(lang, 'resetDeckConfirmTitle'),
      body: t(lang, 'resetDeckConfirmBody'),
      confirmLabel: t(lang, 'confirm'),
      cancelLabel: t(lang, 'cancel'),
      onConfirm: () => {
        resetDeckHistory();
        showToast(t(lang, 'deckReshuffledObjects'));
        updateSettings({});
      },
    });
  });
  grid.appendChild(deckCard);

  // 3. Offline PWA Install, Save-Preserving Reinstall & Active Match Delete Card
  const appCard = document.createElement('section');
  appCard.className = 'settings-card settings-card-full';
  appCard.innerHTML = `
    <h3 class="section-title">${escapeHtml(t(lang, 'settingAppSection'))}</h3>
    <p class="compact-hint">${escapeHtml(t(lang, 'settingAppDesc'))}</p>
    <div class="settings-maint-actions"></div>
  `;

  const maintActions = appCard.querySelector('.settings-maint-actions');

  if (!pwa.isInstalled) {
    if (pwa.canInstallPrompt) {
      const installBtn = document.createElement('button');
      installBtn.type = 'button';
      installBtn.className = 'btn btn-primary';
      installBtn.innerHTML = `${ICONS.download}<span>${escapeHtml(t(lang, 'installAppBtn'))}</span>`;
      installBtn.addEventListener('click', async () => {
        playClick();
        await triggerInstallPrompt();
      });
      maintActions.appendChild(installBtn);
    } else if (pwa.isIos) {
      const iosBtn = document.createElement('button');
      iosBtn.type = 'button';
      iosBtn.className = 'btn btn-primary';
      iosBtn.innerHTML = `${ICONS.download}<span>${escapeHtml(t(lang, 'installIosBtn'))}</span>`;
      iosBtn.addEventListener('click', () => {
        playClick();
        showInfoModal({
          title: t(lang, 'installIosBtn'),
          body: t(lang, 'installIosSteps'),
          closeLabel: t(lang, 'close'),
        });
      });
      maintActions.appendChild(iosBtn);
    }
  }

  const reinstallBtn = document.createElement('button');
  reinstallBtn.type = 'button';
  reinstallBtn.className = 'btn btn-secondary';
  reinstallBtn.innerHTML = `${ICONS.refresh}<span>${escapeHtml(t(lang, 'reinstallAppBtn'))}</span>`;
  reinstallBtn.addEventListener('click', () => {
    playClick();
    showConfirmModal({
      title: t(lang, 'reinstallConfirmTitle'),
      body: t(lang, 'reinstallConfirmBody'),
      confirmLabel: t(lang, 'confirm'),
      cancelLabel: t(lang, 'cancel'),
      onConfirm: async () => {
        showToast(t(lang, 'reinstallStartingMsg'));
        await reinstallAppPreservingSaves();
      },
    });
  });
  maintActions.appendChild(reinstallBtn);

  if (game) {
    const deleteGameBtn = document.createElement('button');
    deleteGameBtn.type = 'button';
    deleteGameBtn.className = 'btn btn-danger-outline';
    deleteGameBtn.innerHTML = `${ICONS.trash}<span>${escapeHtml(t(lang, 'deleteSavedConfirm'))}</span>`;
    deleteGameBtn.addEventListener('click', () => {
      playClick();
      showConfirmModal({
        title: t(lang, 'deleteSavedTitle'),
        body: t(lang, 'deleteSavedBody'),
        confirmLabel: t(lang, 'deleteSavedConfirm'),
        cancelLabel: t(lang, 'cancel'),
        danger: true,
        onConfirm: () => {
          abandonGame();
        },
      });
    });
    maintActions.appendChild(deleteGameBtn);
  }

  grid.appendChild(appCard);
  body.appendChild(grid);
  shell.appendChild(body);
  return shell;
}
