import {
  getGame,
  getIncompletePadClues,
  getSettings,
  resolveEyeOnClue,
  skipEyeStep,
} from '../../core/state.js';
import { playClick, playLetterWrite } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  getTeamLabel,
  renderSeancePad,
  showToast,
} from '../components.js';

export function renderEyeRevealPage() {
  const game = getGame();
  const lang = getSettings().language;
  const incomplete = getIncompletePadClues(game);

  const stage = document.createElement('div');
  stage.className = 'screen-shell';
  stage.innerHTML = `
    <div class="screen-header eye-page-head">
      <span class="eye-icon-large">${ICONS.eye}</span>
      <div>
        <p class="eyebrow">${escapeHtml(t(lang, 'roundCounter', { round: game.round }))}</p>
        <h1 class="page-title">${escapeHtml(t(lang, 'eyePageTitle'))}</h1>
      </div>
    </div>

    <div class="screen-body eye-body">
      <p class="compact-hint">${escapeHtml(t(lang, 'eyePageDesc', { team: getTeamLabel(lang, game.activeTeam) }))}</p>
      <div class="eye-pad-slot"></div>
    </div>

    <div class="screen-footer eye-footer"></div>
  `;

  const padSlot = stage.querySelector('.eye-pad-slot');
  const footer = stage.querySelector('.eye-footer');

  if (incomplete.length === 0) {
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn btn-primary btn-lg';
    skipBtn.textContent = t(lang, 'eyeSkipBtn');
    skipBtn.addEventListener('click', () => {
      playClick();
      skipEyeStep();
    });
    footer.appendChild(skipBtn);
    return stage;
  }

  const padEl = renderSeancePad({
    game,
    lang,
    selectableClues: true,
    compact: true,
    onSelectClue: (targetTeam, roundIndex) => {
      playLetterWrite();
      const { dotAdded } = resolveEyeOnClue(targetTeam, roundIndex);
      showToast(t(lang, dotAdded ? 'eyeDotAddedToast' : 'eyeRevealedToast'));
    },
  });
  padSlot.appendChild(padEl);

  return stage;
}
