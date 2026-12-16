import {
  abandonGame,
  getGame,
  getSecretWordObj,
  getSettings,
  openSheetModal,
} from '../../core/state.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import { ICONS, escapeHtml, getTeamIcon, getTeamLabel } from '../components.js';

export function renderGameOverPage() {
  const game = getGame();
  const lang = getSettings().language;
  const wordObj = getSecretWordObj(game);
  const secretText = wordObj ? wordObj[lang] : '—';
  const isWin = game.winner === 'sun' || game.winner === 'moon';

  const stage = document.createElement('div');
  stage.className = 'screen-shell gameover-shell';
  stage.innerHTML = `
    <div class="screen-body gameover-body">
      <div class="curtain-emblem ${isWin ? `emblem-${game.winner}` : 'emblem-neutral'} victory-pop">
        ${isWin ? getTeamIcon(game.winner) : ICONS.eye}
      </div>
      <h1 class="hero-title">${escapeHtml(
        isWin
          ? t(lang, 'gameOverWinTitle', { team: getTeamLabel(lang, game.winner) })
          : t(lang, 'gameOverDrawTitle')
      )}</h1>
      <p class="body-copy hero-lead">${escapeHtml(
        isWin ? t(lang, 'gameOverWinDesc') : t(lang, 'gameOverDrawDesc')
      )}</p>

      <div class="secret-reveal-plaque">
        <span class="secret-reminder-label">${escapeHtml(t(lang, 'revealedSecretLabel'))}</span>
        <strong class="revealed-secret-word reveal-animate">${escapeHtml(secretText)}</strong>
      </div>

      ${
        game.digitalPad
          ? `<button type="button" class="btn btn-ghost btn-sm view-final-pad-btn">${ICONS.grid}<span>${escapeHtml(t(lang, 'seancePadTitle'))}</span></button>`
          : ''
      }
    </div>

    <div class="screen-footer">
      <div class="footer-split-equal">
        <button type="button" class="btn btn-secondary to-lobby-btn">${escapeHtml(t(lang, 'navGame'))}</button>
        <button type="button" class="btn btn-primary play-again-btn">${escapeHtml(t(lang, 'playAgainBtn'))}</button>
      </div>
    </div>
  `;

  const padBtn = stage.querySelector('.view-final-pad-btn');
  if (padBtn) {
    padBtn.addEventListener('click', () => {
      playClick();
      openSheetModal('pad');
    });
  }

  stage.querySelector('.play-again-btn').addEventListener('click', () => {
    playClick();
    abandonGame();
    window.dispatchEvent(new CustomEvent('phantom:open-setup'));
  });

  stage.querySelector('.to-lobby-btn').addEventListener('click', () => {
    playClick();
    abandonGame();
  });

  return stage;
}
