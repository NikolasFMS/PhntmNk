import {
  closePeekModal,
  closeSheetModal,
  getGame,
  getSecretWordObj,
  getSessionUi,
  getSettings,
  lockAllScreens,
  openSheetModal,
  setNavDirection,
  subscribeState,
  unlockPeekModal,
  updateSettings,
} from './core/state.js';
import { initFeedback, playClick } from './core/feedback.js';
import {
  getPwaStatus,
  initPwa,
  isReinstallingApp,
  subscribePwaStatus,
} from './core/pwa.js';
import { stopTimer, syncTimerConfig } from './core/timer.js';
import { t } from './data/i18n.js';
import {
  BRAND_LOGO_SVG,
  ICONS,
  createHoldButton,
  escapeHtml,
  renderOpenDiscardList,
  renderSeancePad,
  showConfirmModal,
  showToast,
} from './ui/components.js';
import { renderStartPage } from './ui/pages/startPage.js';
import { renderSetupPage } from './ui/pages/setupPage.js';
import { renderWordSelectPage } from './ui/pages/wordSelectPage.js';
import { renderSpiritRevealPage } from './ui/pages/spiritRevealPage.js';
import { renderTurnHubPage } from './ui/pages/turnHubPage.js';
import { renderPaperHubPage } from './ui/pages/paperHubPage.js';
import { renderMediumHandPage } from './ui/pages/mediumHandPage.js';
import { renderSpiritChoosePage } from './ui/pages/spiritChoosePage.js';
import { renderClueRevealPage } from './ui/pages/clueRevealPage.js';
import { renderEyeRevealPage } from './ui/pages/eyeRevealPage.js';
import { renderGuessPage } from './ui/pages/guessPage.js';
import { renderGameOverPage } from './ui/pages/gameOverPage.js';
import { renderSettingsPage } from './ui/pages/settingsPage.js';

// 'lobby' | 'setup' | 'game'
let viewMode = 'lobby';
let lastScreenRenderKey = '';

function syncDocumentMeta() {
  const settings = getSettings();
  const lang = settings.language;
  document.documentElement.lang = lang;
  document.documentElement.setAttribute('data-theme', settings.theme);
  document.title = t(lang, 'appTitle');

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', settings.theme === 'dark' ? '#121318' : '#f4eee2');
  }
}

function handleBrandExitClick() {
  playClick();
  const game = getGame();
  const lang = getSettings().language;
  const inActiveMatch = Boolean(viewMode === 'game' && game && game.screen !== 'game-over');

  if (inActiveMatch) {
    showConfirmModal({
      title: t(lang, 'exitGameConfirmTitle'),
      body: t(lang, 'exitGameConfirmBody'),
      confirmLabel: t(lang, 'exitGameConfirmBtn'),
      cancelLabel: t(lang, 'cancel'),
      onConfirm: () => {
        viewMode = 'lobby';
        setNavDirection('back');
        stopTimer();
        closeSheetModal();
        lockAllScreens();
      },
    });
    return;
  }

  viewMode = 'lobby';
  setNavDirection('back');
  stopTimer();
  closeSheetModal();
  renderApp();
}

/**
 * Minimal top bar per user specification:
 * - Left: Program logo & brand (opens exit confirmation modal during a match)
 * - Right: ONLY Language toggle + Settings button (Rules & all other controls live inside Settings)
 */
function renderTopBar() {
  const header = document.getElementById('app-header');
  if (!header) return;
  const settings = getSettings();
  const lang = settings.language;
  const ui = getSessionUi();
  const langCode = lang === 'ru' ? 'RU' : 'EN';

  header.innerHTML = `
    <div class="topbar-inner">
      <button
        type="button"
        class="brand-btn"
        aria-label="${escapeHtml(t(lang, 'appTitle'))}"
        title="${escapeHtml(t(lang, 'appTitle'))}"
      >
        <span class="brand-emblem" aria-hidden="true">${BRAND_LOGO_SVG}</span>
        <span class="brand-text">${escapeHtml(t(lang, 'brandShort'))}</span>
      </button>

      <div class="topbar-actions">
        <button
          type="button"
          class="icon-btn lang-toggle-btn"
          aria-label="${escapeHtml(t(lang, 'langSwitchAria'))}"
          title="${escapeHtml(t(lang, 'langSwitchAria'))}"
        >
          <span>${langCode}</span>
        </button>

        <button
          type="button"
          class="icon-btn ${ui.activeSheet === 'settings' ? 'is-active' : ''}"
          data-sheet="settings"
          aria-label="${escapeHtml(t(lang, 'navSettings'))}"
          title="${escapeHtml(t(lang, 'navSettings'))}"
        >
          ${ICONS.sliders}
        </button>
      </div>
    </div>
  `;

  header.querySelector('.brand-btn').addEventListener('click', handleBrandExitClick);

  header.querySelector('.lang-toggle-btn').addEventListener('click', () => {
    playClick();
    updateSettings({ language: lang === 'ru' ? 'en' : 'ru' });
  });

  header.querySelector('[data-sheet="settings"]').addEventListener('click', () => {
    playClick();
    openSheetModal('settings');
  });
}

function renderOfflineBar() {
  const bar = document.getElementById('offline-bar');
  if (!bar) return;
  const { isOnline } = getPwaStatus();
  const lang = getSettings().language;
  if (isOnline) {
    bar.hidden = true;
    bar.textContent = '';
  } else {
    bar.hidden = false;
    bar.textContent = t(lang, 'offlineBanner');
  }
}

function renderSheetModal() {
  const root = document.getElementById('sheet-modal-root');
  if (!root) return;
  const ui = getSessionUi();
  const game = getGame();
  const lang = getSettings().language;

  // Settings & Rules now render full-screen inside #app-main (not as a modal sheet).
  if (!ui.activeSheet || ui.activeSheet === 'settings') {
    root.innerHTML = '';
    root.dataset.sheet = '';
    return;
  }

  let title = '';
  let contentNode = null;

  if (ui.activeSheet === 'pad' && game) {
    title = t(lang, 'seancePadTitle');
    contentNode = renderSeancePad({ game, lang });
  } else if (ui.activeSheet === 'discard' && game) {
    title = t(lang, 'openDiscardTitle');
    contentNode = renderOpenDiscardList(game, lang);
  } else {
    root.innerHTML = '';
    root.dataset.sheet = '';
    return;
  }

  const prevScrollEl = root.querySelector('.sheet-modal-body');
  const prevSheet = root.dataset.sheet || '';
  const isSameSheet = prevSheet === ui.activeSheet;
  const savedScrollTop = prevScrollEl && isSameSheet ? prevScrollEl.scrollTop : 0;

  root.innerHTML = '';
  root.dataset.sheet = ui.activeSheet;

  const backdrop = document.createElement('div');
  backdrop.className = `modal-backdrop sheet-backdrop ${isSameSheet ? 'no-enter-anim' : ''}`;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', title);

  const box = document.createElement('div');
  box.className = `sheet-modal-box ${isSameSheet ? 'no-enter-anim' : ''}`;
  box.innerHTML = `
    <div class="sheet-grab-bar" aria-hidden="true"></div>
    <div class="sheet-modal-header">
      <h2 class="sheet-modal-title">${escapeHtml(title)}</h2>
      <button type="button" class="icon-btn icon-btn-sm sheet-close-btn" aria-label="${escapeHtml(t(lang, 'close'))}" title="${escapeHtml(t(lang, 'close'))}">
        ${ICONS.close}
      </button>
    </div>
    <div class="sheet-modal-body"></div>
  `;

  const bodyEl = box.querySelector('.sheet-modal-body');
  bodyEl.appendChild(contentNode);
  box.querySelector('.sheet-close-btn').addEventListener('click', () => {
    playClick();
    closeSheetModal();
  });

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      playClick();
      closeSheetModal();
    }
  });

  backdrop.appendChild(box);
  root.appendChild(backdrop);
  if (savedScrollTop > 0) {
    bodyEl.scrollTop = savedScrollTop;
  }
}

function renderPeekModal() {
  const root = document.getElementById('peek-modal-root');
  if (!root) return;
  const ui = getSessionUi();
  const game = getGame();
  const lang = getSettings().language;

  if (!ui.peekModalOpen || !game) {
    root.innerHTML = '';
    return;
  }

  root.innerHTML = '';
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop peek-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');

  const box = document.createElement('div');
  box.className = 'modal-box peek-modal-box';

  if (!ui.peekUnlocked) {
    box.innerHTML = `
      <div class="curtain-emblem emblem-neutral">${ICONS.eye}</div>
      <h2 class="modal-title">${escapeHtml(t(lang, 'roleSpirits'))}</h2>
      <p class="modal-body">${escapeHtml(t(lang, 'holdPeekDesc'))}</p>
      <div class="action-stack peek-actions"></div>
    `;
    const actionsEl = box.querySelector('.peek-actions');
    actionsEl.appendChild(
      createHoldButton({
        label: t(lang, 'holdToUnlock'),
        holdingLabel: t(lang, 'holdingHint'),
        durationMs: 700,
        variant: 'primary',
        onComplete: () => unlockPeekModal(),
      })
    );
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-ghost';
    closeBtn.textContent = t(lang, 'close');
    closeBtn.addEventListener('click', () => {
      playClick();
      closePeekModal();
    });
    actionsEl.appendChild(closeBtn);
  } else {
    const wordObj = getSecretWordObj(game);
    const wordText = wordObj ? wordObj[lang] : '—';
    box.innerHTML = `
      <p class="eyebrow tabular-nums">${escapeHtml(t(lang, 'secretObjectLabel'))} · ${escapeHtml(t(lang, 'cardShort', { num: game.objectCardNumber }))}</p>
      <div class="revealed-secret-word peek-word reveal-animate">${escapeHtml(wordText)}</div>
      <div class="action-stack peek-actions">
        <button type="button" class="btn btn-primary peek-close-btn">${ICONS.lock}<span>${escapeHtml(t(lang, 'lockNowBtn'))}</span></button>
      </div>
    `;
    box.querySelector('.peek-close-btn').addEventListener('click', () => {
      playClick();
      closePeekModal();
    });
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closePeekModal();
  });

  backdrop.appendChild(box);
  root.appendChild(backdrop);
}

function getCurrentScreenRenderKey(game, ui) {
  if (ui.activeSheet === 'settings') return 'settings';
  if (viewMode === 'lobby') return 'lobby';
  if (viewMode === 'setup') return 'setup';
  if (!game) return 'lobby';
  const lockFlag = ui.unlockedScreenKey || 'locked';
  return `game:${game.screen}:r${game.round}:${game.activeTeam}:${lockFlag}`;
}

function renderActivePage() {
  const main = document.getElementById('app-main');
  if (!main) return;
  const game = getGame();
  const ui = getSessionUi();

  if (viewMode === 'game' && !game) {
    viewMode = 'lobby';
  }

  const isFullscreenSettings = ui.activeSheet === 'settings';
  main.classList.toggle('is-fullscreen-view', isFullscreenSettings);

  const nextKey = getCurrentScreenRenderKey(game, ui);
  const changedScreen = nextKey !== lastScreenRenderKey;
  const prevScrollEl = !changedScreen ? main.querySelector('.screen-body') : null;
  const savedScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;

  let pageNode;
  if (isFullscreenSettings) {
    pageNode = renderSettingsPage();
  } else if (viewMode === 'lobby') {
    pageNode = renderStartPage();
  } else if (viewMode === 'setup') {
    pageNode = renderSetupPage();
  } else {
    switch (game.screen) {
      case 'word-select':
        pageNode = renderWordSelectPage();
        break;
      case 'spirit-reveal':
        pageNode = renderSpiritRevealPage();
        break;
      case 'turn-hub':
        pageNode = renderTurnHubPage();
        break;
      case 'paper-hub':
        pageNode = renderPaperHubPage();
        break;
      case 'medium-hand':
        pageNode = renderMediumHandPage();
        break;
      case 'spirit-choose':
        pageNode = renderSpiritChoosePage();
        break;
      case 'clue-reveal':
        pageNode = renderClueRevealPage();
        break;
      case 'eye-reveal':
        pageNode = renderEyeRevealPage();
        break;
      case 'guess':
        pageNode = renderGuessPage();
        break;
      case 'game-over':
        pageNode = renderGameOverPage();
        break;
      default:
        viewMode = 'lobby';
        pageNode = renderStartPage();
        break;
    }
  }

  lastScreenRenderKey = nextKey;

  if (changedScreen) {
    pageNode.classList.add(
      ui.navDirection === 'back' ? 'screen-enter-back' : 'screen-enter-forward'
    );
  }

  main.innerHTML = '';
  main.appendChild(pageNode);

  if (savedScrollTop > 0) {
    const nextScrollEl = main.querySelector('.screen-body');
    if (nextScrollEl) nextScrollEl.scrollTop = savedScrollTop;
  }
}

function syncBodyScrollLock() {
  const ui = getSessionUi();
  const hasOverlay = Boolean(
    (ui.activeSheet && ui.activeSheet !== 'settings') || ui.peekModalOpen
  );
  document.body.classList.toggle('modal-open', hasOverlay);
}

function renderApp() {
  syncDocumentMeta();
  renderTopBar();
  renderOfflineBar();
  renderActivePage();
  renderSheetModal();
  renderPeekModal();
  syncBodyScrollLock();
}

function handlePostReinstallBanner() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('reinstalled')) {
      url.searchParams.delete('reinstalled');
      window.history.replaceState({}, '', url.toString());
      const lang = getSettings().language;
      setTimeout(() => {
        showToast(t(lang, 'reinstallDoneMsg'));
      }, 280);
    }
  } catch {
    // ignore
  }
}

function installAccidentalReloadGuard() {
  window.addEventListener('beforeunload', (event) => {
    if (isReinstallingApp()) return;
    const game = getGame();
    if (viewMode === 'game' && game && game.screen !== 'game-over') {
      event.preventDefault();
      event.returnValue = '';
    }
  });
}

function bootstrap() {
  initPwa();
  initFeedback(getSettings());
  installAccidentalReloadGuard();

  const initialGame = getGame();
  if (initialGame && initialGame.screen !== 'game-over') {
    syncTimerConfig(initialGame.timerSeconds || 0, { reset: true });
    // Stay on lobby after fresh launch/reload so user chooses Continue or New Game,
    // while keeping sensitive screens locked behind Hold-to-Unlock!
    viewMode = 'lobby';
  }

  window.addEventListener('phantom:resume-game', () => {
    const g = getGame();
    if (g) {
      syncTimerConfig(g.timerSeconds || 0);
      viewMode = 'game';
      setNavDirection('forward');
      renderApp();
    }
  });

  window.addEventListener('phantom:open-setup', () => {
    viewMode = 'setup';
    setNavDirection('forward');
    renderApp();
  });

  window.addEventListener('phantom:back-lobby', () => {
    viewMode = 'lobby';
    setNavDirection('back');
    renderApp();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const ui = getSessionUi();
      if (ui.peekModalOpen) {
        closePeekModal();
      } else if (ui.activeSheet) {
        closeSheetModal();
      }
    }
  });

  subscribeState(() => {
    const g = getGame();
    if (g && g.screen === 'word-select' && viewMode === 'setup') {
      viewMode = 'game';
    }
    if (!g && viewMode === 'game') {
      viewMode = 'lobby';
    }
    renderApp();
  });

  subscribePwaStatus(() => {
    renderOfflineBar();
    renderSheetModal();
    if (viewMode === 'lobby' || getSessionUi().activeSheet === 'settings') {
      renderActivePage();
    }
  });

  renderApp();
  handlePostReinstallBanner();
}

bootstrap();
