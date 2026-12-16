import {
  confirmWordAndRevealToMoon,
  drawAnotherObjectCard,
  getGame,
  getSettings,
  isScreenUnlocked,
  lockAllScreens,
  selectSecretWordNumber,
  unlockScreen,
} from '../../core/state.js';
import { getWordsForCard } from '../../data/words.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  renderPrivacyCurtain,
  showToast,
} from '../components.js';

const LOCK_KEY = 'word-select';

export function renderWordSelectPage() {
  const game = getGame();
  const lang = getSettings().language;

  if (!isScreenUnlocked(LOCK_KEY)) {
    return renderPrivacyCurtain({
      lang,
      stepText: t(lang, 'wordSelectEyebrow'),
      roleLabel: t(lang, 'roleSpiritSun'),
      team: 'sun',
      description: t(lang, 'holdWordSelectDesc'),
      onUnlock: () => unlockScreen(LOCK_KEY),
    });
  }

  const cardWords = getWordsForCard(game.objectCardNumber);

  const stage = document.createElement('div');
  stage.className = 'screen-shell';

  stage.innerHTML = `
    <div class="screen-header screen-header-row">
      <div class="header-title-block">
        <p class="eyebrow">${escapeHtml(t(lang, 'wordSelectEyebrow'))} · ${escapeHtml(t(lang, 'wordSelectCardNum', { num: game.objectCardNumber }))}</p>
        <h1 class="page-title">${escapeHtml(t(lang, 'wordSelectTitle'))}</h1>
      </div>
      <button type="button" class="icon-btn icon-btn-sm lock-now-btn" aria-label="${escapeHtml(t(lang, 'lockNowBtn'))}" title="${escapeHtml(t(lang, 'lockNowBtn'))}">
        ${ICONS.lock}
      </button>
    </div>

    <div class="screen-body word-select-body">
      <p class="compact-hint">${escapeHtml(t(lang, 'wordSelectHint'))}</p>
      <div class="word-choice-list" role="radiogroup" aria-label="${escapeHtml(t(lang, 'wordSelectTitle'))}"></div>
    </div>

    <div class="screen-footer">
      <div class="footer-split-weighted">
        <button type="button" class="btn btn-secondary change-card-btn">${ICONS.refresh}<span>${escapeHtml(t(lang, 'changeCardBtn'))}</span></button>
        <button type="button" class="btn btn-primary confirm-word-btn" ${game.secretWordNumber ? '' : 'disabled'}>${ICONS.check}<span>${escapeHtml(t(lang, 'confirmWordBtn'))}</span></button>
      </div>
    </div>
  `;

  stage.querySelector('.lock-now-btn').addEventListener('click', () => {
    playClick();
    lockAllScreens();
  });

  const listEl = stage.querySelector('.word-choice-list');
  cardWords.forEach((word) => {
    const isSelected = game.secretWordNumber === word.wordNumber;
    const itemBtn = document.createElement('button');
    itemBtn.type = 'button';
    itemBtn.className = `word-option ${isSelected ? 'is-selected' : ''}`;
    itemBtn.setAttribute('role', 'radio');
    itemBtn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    itemBtn.innerHTML = `
      <span class="word-num tabular-nums">${word.wordNumber}</span>
      <span class="word-text">${escapeHtml(word[lang])}</span>
      <span class="word-check" aria-hidden="true">${isSelected ? ICONS.check : ''}</span>
    `;
    itemBtn.addEventListener('click', () => {
      playClick();
      selectSecretWordNumber(word.wordNumber);
    });
    listEl.appendChild(itemBtn);
  });

  stage.querySelector('.change-card-btn').addEventListener('click', () => {
    playClick();
    const { reshuffled } = drawAnotherObjectCard();
    if (reshuffled) {
      showToast(t(lang, 'deckReshuffledObjects'));
    }
  });

  stage.querySelector('.confirm-word-btn').addEventListener('click', () => {
    if (!game.secretWordNumber) {
      showToast(t(lang, 'selectWordFirst'));
      return;
    }
    playClick();
    confirmWordAndRevealToMoon();
  });

  return stage;
}
