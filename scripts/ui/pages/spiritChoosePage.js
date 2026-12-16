import {
  getGame,
  getHomeHubScreen,
  getSecretWordObj,
  getSettings,
  goToScreen,
  isScreenUnlocked,
  lockAllScreens,
  spiritFinalizeChoice,
  unlockScreen,
  validateClueText,
} from '../../core/state.js';
import { getQuestionById } from '../../data/questions.js';
import { playClick, playError } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  getTeamLabel,
  getTeamShort,
  renderPrivacyCurtain,
  showToast,
} from '../components.js';

let chosenId = null;
let clueDraft = '';
let lastSpiritKey = '';

export function renderSpiritChoosePage() {
  const game = getGame();
  const lang = getSettings().language;
  const team = game.activeTeam;
  const hubScreen = getHomeHubScreen(game);

  const pair = game.digitalPad
    ? game.pendingPair || []
    : game.paperRound?.[team]?.pendingPair || [];

  const lockKey = `spirit-choose-${team}-r${game.round}-${pair.join('-')}`;

  if (lastSpiritKey !== lockKey) {
    chosenId = null;
    clueDraft = '';
    lastSpiritKey = lockKey;
  }

  if (!isScreenUnlocked(lockKey)) {
    return renderPrivacyCurtain({
      lang,
      stepText: t(lang, 'roundCounter', { round: game.round }),
      roleLabel: t(lang, 'roleSpiritOf', { team: getTeamLabel(lang, team) }),
      team,
      description: t(lang, 'holdSpiritDesc', { team: getTeamLabel(lang, team) }),
      onUnlock: () => unlockScreen(lockKey),
      secondaryAction: {
        label: t(lang, 'backToTableBtn'),
        onClick: () => goToScreen(hubScreen, { direction: 'back' }),
      },
    });
  }

  if (pair.length !== 2) {
    goToScreen(hubScreen, { direction: 'back' });
    return document.createElement('div');
  }

  const secretWordObj = getSecretWordObj(game);
  const secretWordText = secretWordObj ? secretWordObj[lang] : '—';

  const stage = document.createElement('div');
  stage.className = 'screen-shell';
  stage.innerHTML = `
    <div class="screen-header screen-header-row">
      <div class="header-title-block">
        <p class="eyebrow">${escapeHtml(t(lang, 'roleSpiritOf', { team: getTeamShort(lang, team) }))}</p>
        <h1 class="page-title">${escapeHtml(t(lang, 'spiritChooseTitle'))}</h1>
      </div>
      <button type="button" class="icon-btn icon-btn-sm lock-now-btn" aria-label="${escapeHtml(t(lang, 'lockNowBtn'))}" title="${escapeHtml(t(lang, 'lockNowBtn'))}">
        ${ICONS.lock}
      </button>
    </div>

    <div class="screen-body spirit-choose-body">
      <div class="secret-reminder">
        <span class="secret-reminder-label">${escapeHtml(t(lang, 'secretObjectLabel'))}</span>
        <strong class="secret-reminder-word">${escapeHtml(secretWordText)}</strong>
      </div>

      <p class="compact-hint">${escapeHtml(t(lang, 'spiritChooseSubtitle'))}</p>
      <div class="spirit-pair-list"></div>
      <div class="spirit-clue-area"></div>
    </div>

    <div class="screen-footer spirit-submit-area"></div>
  `;

  const pairListEl = stage.querySelector('.spirit-pair-list');
  const clueAreaEl = stage.querySelector('.spirit-clue-area');
  const submitAreaEl = stage.querySelector('.spirit-submit-area');

  const renderPairButtons = () => {
    pairListEl.innerHTML = '';
    pair.forEach((qid) => {
      const q = getQuestionById(qid);
      if (!q) return;
      const isChosen = chosenId === qid;
      const isOther = chosenId !== null && chosenId !== qid;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `question-card-btn spirit-choice-card ${isChosen ? 'is-selected' : ''} ${isOther ? 'is-discarded-preview' : ''}`;
      btn.innerHTML = `
        <span class="q-text">${escapeHtml(q[lang])}</span>
        <span class="choice-intent">
          ${
            isChosen
              ? escapeHtml(t(lang, 'willAnswerTag'))
              : isOther
                ? escapeHtml(t(lang, 'willDiscardTag'))
                : ''
          }
        </span>
      `;
      btn.addEventListener('click', () => {
        playClick();
        chosenId = qid;
        renderPairButtons();
        updateSubmitState();
      });
      pairListEl.appendChild(btn);
    });
  };

  let inputEl = null;
  let errorEl = null;

  if (game.digitalPad) {
    clueAreaEl.innerHTML = `
      <div class="form-field">
        <label class="field-label" for="spirit-clue-input">${escapeHtml(t(lang, 'clueInputLabel'))}</label>
        <input
          id="spirit-clue-input"
          class="text-input"
          type="text"
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          placeholder="${escapeHtml(t(lang, 'clueInputPlaceholder'))}"
          value="${escapeHtml(clueDraft)}"
        />
        <p class="field-error" role="alert"></p>
      </div>
    `;
    inputEl = clueAreaEl.querySelector('#spirit-clue-input');
    errorEl = clueAreaEl.querySelector('.field-error');
    inputEl.addEventListener('input', () => {
      clueDraft = inputEl.value;
      errorEl.textContent = '';
      updateSubmitState();
    });
  }

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.className = `btn btn-lg btn-${team}`;
  submitBtn.textContent = game.digitalPad
    ? t(lang, 'startClueRevealBtn')
    : t(lang, 'confirmPaperChoiceBtn');

  submitAreaEl.appendChild(submitBtn);

  const updateSubmitState = () => {
    if (game.digitalPad) {
      submitBtn.disabled = !chosenId || clueDraft.trim().length === 0;
    } else {
      submitBtn.disabled = !chosenId;
    }
  };

  submitBtn.addEventListener('click', () => {
    if (!chosenId) return;
    const discardedId = pair.find((id) => id !== chosenId);

    if (game.digitalPad) {
      const validation = validateClueText(clueDraft, secretWordText);
      if (!validation.ok) {
        playError();
        if (errorEl) errorEl.textContent = t(lang, validation.errorKey);
        return;
      }
      playClick();
      const { reshuffled } = spiritFinalizeChoice({
        chosenQuestionId: chosenId,
        discardedQuestionId: discardedId,
        clueText: validation.cleaned,
      });
      chosenId = null;
      clueDraft = '';
      if (reshuffled) showToast(t(lang, 'deckReshuffledQuestions'));
    } else {
      playClick();
      const { reshuffled } = spiritFinalizeChoice({
        chosenQuestionId: chosenId,
        discardedQuestionId: discardedId,
        clueText: '',
      });
      chosenId = null;
      clueDraft = '';
      showToast(
        reshuffled
          ? t(lang, 'deckReshuffledQuestions')
          : t(lang, 'paperSpiritDoneToast', { team: getTeamShort(lang, team) })
      );
    }
  });

  stage.querySelector('.lock-now-btn').addEventListener('click', () => {
    playClick();
    lockAllScreens();
  });

  renderPairButtons();
  updateSubmitState();

  return stage;
}
