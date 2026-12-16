import {
  commitFailedGuessAndEndTurn,
  declareWinner,
  getGame,
  getSecretWordObj,
  getSettings,
  goToScreen,
  submitGuessLetter,
} from '../../core/state.js';
import { playClick, playError, playKnock, playVictory } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  getTeamIcon,
  getTeamLabel,
  showConfirmModal,
} from '../components.js';

const RU_ROWS = [
  ['Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ'],
  ['Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э'],
  ['Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю'],
];

const EN_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

export function renderGuessPage() {
  const game = getGame();
  const lang = getSettings().language;
  const guess = game.activeGuess;

  if (!guess) {
    return document.createElement('div');
  }

  const secretWordObj = getSecretWordObj(game);
  const targetStr = secretWordObj ? secretWordObj[lang] : '';
  const hasSpaces = targetStr.includes(' ');
  const isRuTarget = /[а-яё]/i.test(targetStr);
  const rows = isRuTarget ? RU_ROWS : EN_ROWS;

  const hasMistake = Boolean(guess.wrongLetter);
  const lettersHtml =
    guess.letters.length > 0 || hasMistake
      ? guess.letters
          .map((ch, idx) => {
            const isNewest = idx === guess.letters.length - 1 && !hasMistake;
            const safe = ch === ' ' ? '&nbsp;' : escapeHtml(ch);
            return `<span class="ink-char ${isNewest ? 'is-newest' : ''}">${safe}</span>`;
          })
          .join('') +
        (hasMistake
          ? `<span class="pad-wrong-letter ink-char is-newest">${escapeHtml(guess.wrongLetter)}</span>`
          : '')
      : '<span class="live-clue-cursor">_</span>';

  const stage = document.createElement('div');
  stage.className = 'screen-shell';
  stage.innerHTML = `
    <div class="screen-header">
      <div class="turn-meta-line tabular-nums">
        ${getTeamIcon(guess.team)}
        <span>${escapeHtml(getTeamLabel(lang, guess.team))}</span>
        <span aria-hidden="true">·</span>
        <span>${escapeHtml(t(lang, 'roundShort', { round: guess.round }))}</span>
      </div>
      <h1 class="page-title">${escapeHtml(t(lang, 'guessPageTitle'))}</h1>
    </div>

    <div class="screen-body guess-body">
      <div class="live-clue-board guess-board ${hasMistake ? 'is-mistake' : ''}" aria-live="polite">
        <div class="live-clue-letters">${lettersHtml}</div>
        <div class="guess-feedback-line">
          ${
            hasMistake
              ? escapeHtml(t(lang, 'guessWrongMsg', { letter: guess.wrongLetter }))
              : guess.letters.length > 0
                ? escapeHtml(t(lang, 'guessCorrectMsg'))
                : escapeHtml(t(lang, 'guessPageDesc', { team: getTeamLabel(lang, guess.team) }))
          }
        </div>
      </div>

      <div class="guess-kbd-slot"></div>
    </div>

    <div class="screen-footer guess-footer"></div>
  `;

  const kbdSlot = stage.querySelector('.guess-kbd-slot');
  const footer = stage.querySelector('.guess-footer');

  if (!hasMistake) {
    const kbd = document.createElement('div');
    kbd.className = 'guess-keyboard';

    rows.forEach((rowLetters) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kbd-row';
      rowLetters.forEach((ch) => {
        const keyBtn = document.createElement('button');
        keyBtn.type = 'button';
        keyBtn.className = 'kbd-key';
        keyBtn.textContent = ch;
        keyBtn.addEventListener('click', () => {
          const result = submitGuessLetter(ch, lang);
          if (result.status === 'correct') playKnock();
          else if (result.status === 'wrong') playError();
          else if (result.status === 'won') playVictory();
        });
        rowEl.appendChild(keyBtn);
      });
      kbd.appendChild(rowEl);
    });

    if (hasSpaces) {
      const spaceRow = document.createElement('div');
      spaceRow.className = 'kbd-row';
      const spaceBtn = document.createElement('button');
      spaceBtn.type = 'button';
      spaceBtn.className = 'kbd-key kbd-space';
      spaceBtn.textContent = t(lang, 'guessSpaceBtn');
      spaceBtn.addEventListener('click', () => {
        const result = submitGuessLetter(' ', lang);
        if (result.status === 'correct') playKnock();
        else if (result.status === 'wrong') playError();
        else if (result.status === 'won') playVictory();
      });
      spaceRow.appendChild(spaceBtn);
      kbd.appendChild(spaceRow);
    }

    kbdSlot.appendChild(kbd);

    const row = document.createElement('div');
    row.className = guess.letters.length === 0 ? 'footer-split-back' : 'action-stack';

    if (guess.letters.length === 0) {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'btn btn-secondary btn-icon-sq';
      backBtn.setAttribute('aria-label', t(lang, 'guessBackBtn'));
      backBtn.title = t(lang, 'guessBackBtn');
      backBtn.innerHTML = ICONS.chevronLeft;
      backBtn.addEventListener('click', () => {
        playClick();
        goToScreen('turn-hub', { direction: 'back' });
      });
      row.appendChild(backBtn);
    }

    const manualWinBtn = document.createElement('button');
    manualWinBtn.type = 'button';
    manualWinBtn.className = 'btn btn-outline';
    manualWinBtn.innerHTML = `${ICONS.check}<span>${escapeHtml(t(lang, 'guessManualWinBtn'))}</span>`;
    manualWinBtn.addEventListener('click', () => {
      playClick();
      showConfirmModal({
        title: t(lang, 'guessManualWinBtn'),
        body: t(lang, 'gameOverWinTitle', { team: getTeamLabel(lang, guess.team) }),
        confirmLabel: t(lang, 'confirm'),
        cancelLabel: t(lang, 'cancel'),
        onConfirm: () => {
          playVictory();
          declareWinner(guess.team);
        },
      });
    });
    row.appendChild(manualWinBtn);
    footer.appendChild(row);
  } else {
    const endBtn = document.createElement('button');
    endBtn.type = 'button';
    endBtn.className = 'btn btn-primary btn-lg';
    endBtn.textContent = t(lang, 'guessEndTurnBtn');
    endBtn.addEventListener('click', () => {
      playClick();
      commitFailedGuessAndEndTurn();
    });
    footer.appendChild(endBtn);
  }

  return stage;
}
