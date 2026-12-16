import {
  getGame,
  getIncompletePadClues,
  getSettings,
  goToScreen,
  isEyePendingForCurrentTurn,
  openPeekModal,
  openSheetModal,
  skipEyeStep,
  startObjectGuess,
} from '../../core/state.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  getTeamIcon,
  getTeamLabel,
  getTeamShort,
  renderSeancePad,
  renderTimerBar,
} from '../components.js';

function getRecentClueRows(game) {
  const rows = [];
  for (let i = game.round - 1; i >= 0; i -= 1) {
    const sunEntry = game.pad.sun[i];
    const moonEntry = game.pad.moon[i];
    if (sunEntry || moonEntry) {
      rows.push({ round: i + 1, sun: sunEntry, moon: moonEntry });
    }
    if (rows.length >= 3) break;
  }
  return rows.reverse();
}

function formatPadEntryHtml(entry) {
  if (!entry) return '<span class="pad-empty">—</span>';
  if (entry.type === 'clue') {
    const visible = entry.fullText.slice(0, entry.shownLength);
    const dot = entry.completed ? '<span class="pad-dot">.</span>' : '';
    return `<span class="pad-letters">${escapeHtml(visible)}${dot}</span>`;
  }
  const right = entry.letters.join('');
  const wrong = entry.wrongLetter
    ? `<span class="pad-wrong-letter">${escapeHtml(entry.wrongLetter)}</span>`
    : '';
  const dot = entry.won ? '<span class="pad-dot">.</span>' : '';
  return `<span class="pad-letters">${escapeHtml(right)}${wrong}${dot}</span>`;
}

export function renderTurnHubPage() {
  const game = getGame();
  const lang = getSettings().language;
  const activeTeam = game.activeTeam;
  const eyePending = isEyePendingForCurrentTurn(game);
  const incompleteClues = getIncompletePadClues(game);
  const recentRows = getRecentClueRows(game);

  const outer = document.createElement('div');
  outer.className = 'hub-responsive-shell';

  const stage = document.createElement('div');
  stage.className = 'screen-shell hub-primary-shell';

  stage.innerHTML = `
    <div class="screen-header hub-top-bar">
      <div class="hub-round-meta">
        <span class="hub-round-label tabular-nums">${escapeHtml(t(lang, 'roundCounter', { round: game.round }))}</span>
      </div>
      <button type="button" class="btn btn-ghost btn-sm peek-word-btn">
        ${ICONS.eye}<span>${escapeHtml(t(lang, 'actionPeekObject'))}</span>
      </button>
    </div>

    <div class="timer-slot"></div>

    <div class="screen-body hub-main-body">
      <div class="turn-hero-card team-accent-${activeTeam}">
        <span class="team-icon-wrap team-${activeTeam}">${getTeamIcon(activeTeam)}</span>
        <div class="turn-hero-text">
          <p class="eyebrow">${escapeHtml(t(lang, 'activeTurn', { team: '' }).replace(/:\s*$/, ''))}</p>
          <h1 class="turn-team-heading">${escapeHtml(getTeamLabel(lang, activeTeam))}</h1>
        </div>
      </div>

      ${
        eyePending
          ? `
        <div class="eye-callout">
          <div class="eye-callout-head">${ICONS.eye}<strong>${escapeHtml(t(lang, 'eyeAlertTitle'))}</strong></div>
          <p class="body-copy">${escapeHtml(t(lang, 'eyeAlertDesc', { team: getTeamLabel(lang, activeTeam) }))}</p>
        </div>
      `
          : `
        <div class="mini-pad-preview">
          <div class="mini-pad-head">
            <span class="mini-pad-title">${escapeHtml(t(lang, 'latestCluesTitle'))}</span>
            <span class="mini-pad-legend">
              <span class="legend-sun">${escapeHtml(getTeamShort(lang, 'sun'))}</span>
              <span aria-hidden="true">/</span>
              <span class="legend-moon">${escapeHtml(getTeamShort(lang, 'moon'))}</span>
            </span>
          </div>
          ${
            recentRows.length === 0
              ? `<p class="muted-note mini-pad-empty">${escapeHtml(t(lang, 'latestCluesEmpty'))}</p>`
              : `<div class="mini-pad-rows">
                  ${recentRows
                    .map(
                      (r) => `
                    <div class="mini-pad-row">
                      <span class="mini-pad-rnum tabular-nums">R${r.round}</span>
                      <span class="mini-pad-val">${formatPadEntryHtml(r.sun)}</span>
                      <span class="mini-pad-val">${formatPadEntryHtml(r.moon)}</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      `
      }

      <div class="hub-utility-row">
        <button type="button" class="btn btn-secondary btn-sm open-pad-btn">
          ${ICONS.grid}<span>${escapeHtml(t(lang, 'actionOpenPad'))}</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm open-discard-btn">
          ${ICONS.layers}<span>${escapeHtml(t(lang, 'actionOpenDiscard', { count: game.openDiscard.length }))}</span>
        </button>
      </div>
    </div>

    <div class="screen-footer hub-footer"></div>
  `;

  const timerSlot = stage.querySelector('.timer-slot');
  const timerEl = renderTimerBar(lang, game.timerSeconds);
  if (timerEl) timerSlot.appendChild(timerEl);

  const footer = stage.querySelector('.hub-footer');

  if (eyePending) {
    if (incompleteClues.length > 0) {
      const eyeBtn = document.createElement('button');
      eyeBtn.type = 'button';
      eyeBtn.className = 'btn btn-primary btn-lg';
      eyeBtn.innerHTML = `${ICONS.eye}<span>${escapeHtml(t(lang, 'eyeActionBtn'))}</span>`;
      eyeBtn.addEventListener('click', () => {
        playClick();
        goToScreen('eye-reveal', { direction: 'forward' });
      });
      footer.appendChild(eyeBtn);
    } else {
      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'btn btn-secondary btn-lg';
      skipBtn.textContent = t(lang, 'eyeSkipBtn');
      skipBtn.addEventListener('click', () => {
        playClick();
        skipEyeStep();
      });
      footer.appendChild(skipBtn);
    }
  } else {
    const askBtn = document.createElement('button');
    askBtn.type = 'button';
    askBtn.className = `btn btn-lg btn-${activeTeam}`;
    askBtn.innerHTML = `
      <span class="btn-inline-row">${ICONS.lock}<span>${escapeHtml(t(lang, 'actionAskQuestion'))}</span></span>
      <span class="btn-submeta">${escapeHtml(t(lang, 'actionAskQuestionSub'))}</span>
    `;
    askBtn.addEventListener('click', () => {
      playClick();
      goToScreen('medium-hand', { direction: 'forward' });
    });

    const guessBtn = document.createElement('button');
    guessBtn.type = 'button';
    guessBtn.className = 'btn btn-secondary';
    guessBtn.innerHTML = `${ICONS.feather}<span>${escapeHtml(t(lang, 'actionGuessObject'))}</span>`;
    guessBtn.addEventListener('click', () => {
      playClick();
      startObjectGuess();
    });

    footer.append(askBtn, guessBtn);
  }

  stage.querySelector('.peek-word-btn').addEventListener('click', () => {
    playClick();
    openPeekModal();
  });

  stage.querySelector('.open-pad-btn').addEventListener('click', () => {
    playClick();
    openSheetModal('pad');
  });

  stage.querySelector('.open-discard-btn').addEventListener('click', () => {
    playClick();
    openSheetModal('discard');
  });

  outer.appendChild(stage);

  // Desktop companion column: live 8-round Seance Pad visible alongside on wide screens
  const desktopPad = document.createElement('aside');
  desktopPad.className = 'desktop-pad-aside card';
  desktopPad.innerHTML = `<h2 class="section-title pad-card-title">${escapeHtml(t(lang, 'seancePadTitle'))}</h2>`;
  desktopPad.appendChild(renderSeancePad({ game, lang, compact: true }));
  outer.appendChild(desktopPad);

  return outer;
}
