import {
  callSilenceOnClue,
  commitActiveClueAndEndTurn,
  finishClueWithDot,
  getGame,
  getSettings,
  revealNextClueLetter,
} from '../../core/state.js';
import { playClick, playLetterWrite, playSilence } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import { ICONS, escapeHtml, getTeamIcon, getTeamLabel } from '../components.js';

export function renderClueRevealPage() {
  const game = getGame();
  const lang = getSettings().language;
  const clue = game.activeClue;

  if (!clue) {
    return document.createElement('div');
  }

  const visibleChars = Array.from(clue.fullText.slice(0, clue.shownLength));
  const allLettersShown = clue.shownLength >= clue.fullText.length;
  const isFinished = clue.completed || clue.silenced;

  const lettersHtml =
    visibleChars.length > 0
      ? visibleChars
          .map((ch, idx) => {
            const isNewest = idx === visibleChars.length - 1 && !isFinished;
            const safe = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
            return `<span class="ink-char ${isNewest ? 'is-newest' : ''}">${safe}</span>`;
          })
          .join('') + (clue.completed ? '<span class="pad-dot ink-char is-newest">.</span>' : '')
      : '<span class="live-clue-cursor">_</span>';

  const stage = document.createElement('div');
  stage.className = 'screen-shell';
  stage.innerHTML = `
    <div class="screen-header">
      <div class="turn-meta-line tabular-nums">
        ${getTeamIcon(clue.team)}
        <span>${escapeHtml(getTeamLabel(lang, clue.team))}</span>
        <span aria-hidden="true">·</span>
        <span>${escapeHtml(t(lang, 'roundShort', { round: clue.round }))}</span>
      </div>
      <h1 class="page-title">${escapeHtml(t(lang, 'clueRevealTitle'))}</h1>
    </div>

    <div class="screen-body clue-reveal-body">
      <p class="compact-hint">${escapeHtml(t(lang, 'clueRevealSub', { team: getTeamLabel(lang, clue.team) }))}</p>

      <div class="live-clue-board" aria-live="polite">
        <div class="live-clue-letters">${lettersHtml}</div>
        <div class="muted-meta tabular-nums">${escapeHtml(t(lang, 'lettersProgress', { shown: clue.shownLength }))}</div>
      </div>

      ${
        isFinished
          ? `<p class="status-note">${escapeHtml(clue.completed ? t(lang, 'clueCompleteMsg') : t(lang, 'clueSilencedMsg'))}</p>`
          : ''
      }
    </div>

    <div class="screen-footer clue-controls"></div>
  `;

  const controlsEl = stage.querySelector('.clue-controls');

  if (!isFinished) {
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = `btn btn-lg btn-${clue.team}`;
    nextBtn.innerHTML = `${ICONS.feather}<span>${escapeHtml(
      allLettersShown ? t(lang, 'finishWithDotBtn') : t(lang, 'revealNextLetterBtn')
    )}</span>`;
    nextBtn.addEventListener('click', () => {
      playLetterWrite();
      if (allLettersShown) {
        finishClueWithDot();
      } else {
        revealNextClueLetter();
      }
    });
    controlsEl.appendChild(nextBtn);

    if (clue.shownLength > 0) {
      const silenceBtn = document.createElement('button');
      silenceBtn.type = 'button';
      silenceBtn.className = 'btn btn-silence btn-lg';
      silenceBtn.innerHTML = `
        <span class="silence-title">${escapeHtml(t(lang, 'silenceBtn'))}</span>
        <span class="btn-submeta">${escapeHtml(t(lang, 'silenceSub'))}</span>
      `;
      silenceBtn.addEventListener('click', () => {
        playSilence();
        callSilenceOnClue();
      });
      controlsEl.appendChild(silenceBtn);
    }
  } else {
    const endBtn = document.createElement('button');
    endBtn.type = 'button';
    endBtn.className = 'btn btn-primary btn-lg';
    endBtn.innerHTML = `${ICONS.check}<span>${escapeHtml(t(lang, 'finishTurnBtn'))}</span>`;
    endBtn.addEventListener('click', () => {
      playClick();
      commitActiveClueAndEndTurn();
    });
    controlsEl.appendChild(endBtn);
  }

  return stage;
}
