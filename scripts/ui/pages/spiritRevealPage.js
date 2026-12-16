import {
  beginMatchAfterReveal,
  getGame,
  getSecretWordObj,
  getSettings,
  isScreenUnlocked,
  lockAllScreens,
  unlockScreen,
} from '../../core/state.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import { ICONS, escapeHtml, renderPrivacyCurtain } from '../components.js';

const LOCK_KEY = 'spirit-reveal-moon';

export function renderSpiritRevealPage() {
  const game = getGame();
  const lang = getSettings().language;

  if (!isScreenUnlocked(LOCK_KEY)) {
    return renderPrivacyCurtain({
      lang,
      stepText: t(lang, 'spiritRevealEyebrow'),
      roleLabel: t(lang, 'roleSpiritMoon'),
      team: 'moon',
      description: t(lang, 'holdSpiritMoonDesc'),
      onUnlock: () => unlockScreen(LOCK_KEY),
      secondaryAction: {
        label: t(lang, 'spiritRevealSkipBtn'),
        onClick: () => beginMatchAfterReveal(),
      },
    });
  }

  const wordObj = getSecretWordObj(game);
  const wordText = wordObj ? wordObj[lang] : '—';

  const stage = document.createElement('div');
  stage.className = 'screen-shell';

  stage.innerHTML = `
    <div class="screen-header screen-header-row">
      <div class="header-title-block">
        <p class="eyebrow">${escapeHtml(t(lang, 'spiritRevealEyebrow'))}</p>
        <h1 class="page-title">${escapeHtml(t(lang, 'spiritRevealTitle'))}</h1>
      </div>
      <button type="button" class="icon-btn icon-btn-sm lock-now-btn" aria-label="${escapeHtml(t(lang, 'lockNowBtn'))}" title="${escapeHtml(t(lang, 'lockNowBtn'))}">
        ${ICONS.lock}
      </button>
    </div>

    <div class="screen-body reveal-center-body">
      <div class="secret-reveal-plaque">
        <p class="eyebrow tabular-nums">${escapeHtml(t(lang, 'cardShort', { num: game.objectCardNumber }))} · ${escapeHtml(t(lang, 'wordShort', { num: game.secretWordNumber }))}</p>
        <div class="revealed-secret-word reveal-animate">${escapeHtml(wordText)}</div>
      </div>
      <p class="body-copy reveal-hint-copy">${escapeHtml(t(lang, 'spiritRevealHint'))}</p>
    </div>

    <div class="screen-footer">
      <button type="button" class="btn btn-moon btn-lg begin-match-btn">
        ${ICONS.check}<span>${escapeHtml(t(lang, 'spiritRevealStartBtn'))}</span>
      </button>
    </div>
  `;

  stage.querySelector('.lock-now-btn').addEventListener('click', () => {
    playClick();
    lockAllScreens();
  });

  stage.querySelector('.begin-match-btn').addEventListener('click', () => {
    playClick();
    beginMatchAfterReveal();
  });

  return stage;
}
