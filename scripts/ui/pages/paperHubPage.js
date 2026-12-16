import {
  EYE_ROUNDS,
  MAX_ROUNDS,
  advancePaperRound,
  declareWinner,
  getGame,
  getSettings,
  goToScreen,
  openPeekModal,
  openSheetModal,
  resetPaperTeamStep,
} from '../../core/state.js';
import { playClick, playVictory } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  getTeamIcon,
  getTeamLabel,
  renderTimerBar,
  showDeclareWinnerModal,
} from '../components.js';

export function renderPaperHubPage() {
  const game = getGame();
  const lang = getSettings().language;
  const isEyeRound = EYE_ROUNDS.includes(game.round);
  const pr = game.paperRound || {
    sun: { step: 'medium', pendingPair: [] },
    moon: { step: 'medium', pendingPair: [] },
  };
  const bothDone = pr.sun.step === 'done' && pr.moon.step === 'done';

  const stage = document.createElement('div');
  stage.className = 'screen-shell paper-hub-shell';

  stage.innerHTML = `
    <div class="screen-header hub-top-bar">
      <div class="hub-round-meta">
        <span class="hub-round-label tabular-nums">${escapeHtml(t(lang, 'roundCounter', { round: game.round }))}</span>
        <span class="hub-mode-sep" aria-hidden="true">·</span>
        <span class="hub-mode-text">${escapeHtml(t(lang, 'paperModeBadge'))}</span>
      </div>
      <button type="button" class="btn btn-ghost btn-sm peek-word-btn">
        ${ICONS.eye}<span>${escapeHtml(t(lang, 'actionPeekObject'))}</span>
      </button>
    </div>

    <div class="timer-slot"></div>

    <div class="screen-body paper-hub-body">
      ${
        isEyeRound
          ? `<div class="inline-eye-banner">${ICONS.eye}<span>${escapeHtml(t(lang, 'paperEyeNote'))}</span></div>`
          : `<p class="compact-hint">${escapeHtml(t(lang, 'paperGuideHint'))}</p>`
      }

      <div class="parallel-teams-grid"></div>

      <div class="hub-utility-row">
        <button type="button" class="btn btn-secondary btn-sm open-discard-btn">
          ${ICONS.layers}<span>${escapeHtml(t(lang, 'actionOpenDiscard', { count: game.openDiscard.length }))}</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm declare-win-btn">
          ${ICONS.trophy}<span>${escapeHtml(t(lang, 'paperDeclareWinBtn'))}</span>
        </button>
      </div>
    </div>

    <div class="screen-footer">
      <button type="button" class="btn ${bothDone ? 'btn-primary' : 'btn-outline'} btn-lg next-round-btn">
        <span>${escapeHtml(
          game.round >= MAX_ROUNDS
            ? t(lang, 'paperFinish8RoundsBtn')
            : t(lang, 'paperNextRoundBtn', { next: game.round + 1 })
        )}</span>
        ${ICONS.arrowRight}
      </button>
    </div>
  `;

  const timerSlot = stage.querySelector('.timer-slot');
  const timerEl = renderTimerBar(lang, game.timerSeconds);
  if (timerEl) timerSlot.appendChild(timerEl);

  const grid = stage.querySelector('.parallel-teams-grid');

  for (const team of ['sun', 'moon']) {
    const teamState = pr[team] || { step: 'medium', pendingPair: [] };
    const step = teamState.step;

    const statusText =
      step === 'done'
        ? t(lang, 'paperTeamReady')
        : step === 'spirit'
          ? t(lang, 'paperTeamWaitingSpirit')
          : t(lang, 'paperTeamWaitingMedium');

    const card = document.createElement('section');
    card.className = `parallel-team-card team-card-${team} is-step-${step}`;
    card.innerHTML = `
      <div class="parallel-team-head">
        <div class="parallel-team-id">
          <span class="team-icon-wrap team-icon-sm team-${team}">${getTeamIcon(team)}</span>
          <span class="parallel-team-name">${escapeHtml(getTeamLabel(lang, team))}</span>
        </div>
        <span class="parallel-step-status ${step === 'done' ? 'is-done' : ''}">
          ${step === 'done' ? ICONS.check : ''}
          <span>${escapeHtml(statusText)}</span>
        </span>
      </div>
      <div class="parallel-team-action"></div>
    `;

    const actionSlot = card.querySelector('.parallel-team-action');

    if (step === 'medium') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-${team} parallel-cta-btn`;
      btn.innerHTML = `${ICONS.lock}<span>${escapeHtml(t(lang, 'paperStepMedium'))}</span>`;
      btn.addEventListener('click', () => {
        playClick();
        goToScreen('medium-hand', { direction: 'forward', team });
      });
      actionSlot.appendChild(btn);
    } else if (step === 'spirit') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn btn-${team} parallel-cta-btn`;
      btn.innerHTML = `${ICONS.lock}<span>${escapeHtml(t(lang, 'paperStepSpirit'))}</span>`;
      btn.addEventListener('click', () => {
        playClick();
        goToScreen('spirit-choose', { direction: 'forward', team });
      });
      actionSlot.appendChild(btn);
    } else {
      const doneRow = document.createElement('div');
      doneRow.className = 'parallel-done-row';
      doneRow.innerHTML = `
        <span class="parallel-done-note">${escapeHtml(t(lang, 'paperStepDone'))}</span>
        <button type="button" class="btn btn-ghost btn-sm another-q-btn">${escapeHtml(t(lang, 'paperAnotherQuestion'))}</button>
      `;
      doneRow.querySelector('.another-q-btn').addEventListener('click', () => {
        playClick();
        resetPaperTeamStep(team);
        goToScreen('medium-hand', { direction: 'forward', team });
      });
      actionSlot.appendChild(doneRow);
    }

    grid.appendChild(card);
  }

  stage.querySelector('.peek-word-btn').addEventListener('click', () => {
    playClick();
    openPeekModal();
  });

  stage.querySelector('.open-discard-btn').addEventListener('click', () => {
    playClick();
    openSheetModal('discard');
  });

  stage.querySelector('.declare-win-btn').addEventListener('click', () => {
    playClick();
    showDeclareWinnerModal(lang, (winner) => {
      if (winner === 'sun' || winner === 'moon') playVictory();
      else playClick();
      declareWinner(winner);
    });
  });

  stage.querySelector('.next-round-btn').addEventListener('click', () => {
    playClick();
    advancePaperRound();
  });

  return stage;
}
