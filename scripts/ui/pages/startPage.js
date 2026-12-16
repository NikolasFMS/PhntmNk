import { getDeckStats } from '../../core/deckHistory.js';
import { abandonGame, getGame, getSettings } from '../../core/state.js';
import { getPwaStatus, triggerInstallPrompt } from '../../core/pwa.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  BRAND_LOGO_SVG,
  ICONS,
  escapeHtml,
  getTeamShort,
  showConfirmModal,
  showInfoModal,
} from '../components.js';

export function renderStartPage() {
  const settings = getSettings();
  const lang = settings.language;
  const savedGame = getGame();
  const hasActiveSave = Boolean(savedGame && savedGame.screen !== 'game-over');
  const deckStats = getDeckStats();
  const pwa = getPwaStatus();

  const stage = document.createElement('div');
  stage.className = 'screen-shell start-shell';

  let resumeMetaText = '';
  if (hasActiveSave) {
    if (savedGame.screen === 'word-select' || savedGame.screen === 'spirit-reveal') {
      resumeMetaText = t(lang, 'resumeMetaSetup');
    } else if (savedGame.digitalPad) {
      resumeMetaText = t(lang, 'resumeMetaDigital', {
        round: savedGame.round,
        team: getTeamShort(lang, savedGame.activeTeam),
      });
    } else {
      resumeMetaText = t(lang, 'resumeMetaPaper', { round: savedGame.round });
    }
  }

  stage.innerHTML = `
    <div class="screen-body start-hero-body">
      <div class="start-seal-stage">
        <span class="start-seal-halo" aria-hidden="true"></span>
        <div class="start-seal-wrap">
          <img
            src="./ico/icon_x192.png"
            alt="${escapeHtml(t(lang, 'appTitle'))}"
            class="start-seal-img"
            width="96"
            height="96"
            referrerpolicy="no-referrer"
          />
          <span class="start-seal-fallback" hidden>${BRAND_LOGO_SVG}</span>
        </div>
      </div>
      <h1 class="hero-title">${escapeHtml(t(lang, 'startHeading'))}</h1>
      <div class="celestial-divider" aria-hidden="true">
        <span class="divider-sun">${ICONS.sun}</span>
        <span class="divider-line"></span>
        <span class="divider-eye">${ICONS.eye}</span>
        <span class="divider-line"></span>
        <span class="divider-moon">${ICONS.moon}</span>
      </div>
      <p class="body-copy hero-lead">${escapeHtml(t(lang, 'startLead'))}</p>
      <p class="deck-inline-meta tabular-nums">
        ${escapeHtml(
          t(lang, 'deckProgressShort', {
            objUsed: deckStats.objectsUsed,
            objTotal: deckStats.objectsTotal,
            qUsed: deckStats.questionsUsed,
            qTotal: deckStats.questionsTotal,
          })
        )}
      </p>
    </div>
    <div class="screen-footer start-footer"></div>
  `;

  // Graceful fallback to vector emblem if image fails
  const sealImg = stage.querySelector('.start-seal-img');
  const sealFallback = stage.querySelector('.start-seal-fallback');
  sealImg.addEventListener('error', () => {
    sealImg.hidden = true;
    sealFallback.hidden = false;
  });

  const footer = stage.querySelector('.start-footer');

  if (hasActiveSave) {
    const resumeRow = document.createElement('div');
    resumeRow.className = 'resume-action-row';

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'btn btn-primary btn-lg resume-main-btn';
    resumeBtn.innerHTML = `
      <span>${escapeHtml(t(lang, 'resumeGame'))}</span>
      <span class="btn-submeta tabular-nums">${escapeHtml(resumeMetaText)}</span>
    `;
    resumeBtn.addEventListener('click', () => {
      playClick();
      window.dispatchEvent(new CustomEvent('phantom:resume-game'));
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger-outline delete-save-btn';
    deleteBtn.setAttribute('aria-label', t(lang, 'deleteSavedAria'));
    deleteBtn.title = t(lang, 'deleteSavedAria');
    deleteBtn.innerHTML = ICONS.trash;
    deleteBtn.addEventListener('click', () => {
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

    resumeRow.append(resumeBtn, deleteBtn);
    footer.appendChild(resumeRow);
  }

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = hasActiveSave ? 'btn btn-secondary btn-lg' : 'btn btn-primary btn-lg';
  startBtn.innerHTML = `<span>${escapeHtml(t(lang, 'newGameBtn'))}</span>${ICONS.arrowRight}`;
  startBtn.addEventListener('click', () => {
    playClick();
    window.dispatchEvent(new CustomEvent('phantom:open-setup'));
  });
  footer.appendChild(startBtn);

  // In-app PWA Install button (auto-hidden when already running as standalone PWA)
  if (!pwa.isInstalled) {
    if (pwa.canInstallPrompt) {
      const installBtn = document.createElement('button');
      installBtn.type = 'button';
      installBtn.className = 'btn btn-ghost btn-sm install-cta-btn';
      installBtn.innerHTML = `${ICONS.download}<span>${escapeHtml(t(lang, 'installAppBtn'))}</span>`;
      installBtn.addEventListener('click', async () => {
        playClick();
        await triggerInstallPrompt();
      });
      footer.appendChild(installBtn);
    } else if (pwa.isIos) {
      const iosBtn = document.createElement('button');
      iosBtn.type = 'button';
      iosBtn.className = 'btn btn-ghost btn-sm install-cta-btn';
      iosBtn.innerHTML = `${ICONS.download}<span>${escapeHtml(t(lang, 'installIosBtn'))}</span>`;
      iosBtn.addEventListener('click', () => {
        playClick();
        showInfoModal({
          title: t(lang, 'installIosBtn'),
          body: t(lang, 'installIosSteps'),
          closeLabel: t(lang, 'close'),
        });
      });
      footer.appendChild(iosBtn);
    }
  }

  return stage;
}
