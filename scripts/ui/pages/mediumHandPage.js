import {
  getGame,
  getHomeHubScreen,
  getSettings,
  goToScreen,
  isScreenUnlocked,
  lockAllScreens,
  performTeamMulligan,
  submitTwoQuestionsToSpirit,
  unlockScreen,
} from '../../core/state.js';
import { getQuestionById } from '../../data/questions.js';
import { playClick } from '../../core/feedback.js';
import { t } from '../../data/i18n.js';
import {
  ICONS,
  escapeHtml,
  getTeamLabel,
  getTeamShort,
  renderPrivacyCurtain,
  showConfirmModal,
  showInfoModal,
  showToast,
} from '../components.js';

let localSelectedIds = [];
let lastRenderKey = '';

export function renderMediumHandPage() {
  const game = getGame();
  const lang = getSettings().language;
  const team = game.activeTeam;
  const hubScreen = getHomeHubScreen(game);
  const lockKey = `medium-hand-${team}-r${game.round}`;

  if (lastRenderKey !== lockKey) {
    localSelectedIds = [];
    lastRenderKey = lockKey;
  }

  if (!isScreenUnlocked(lockKey)) {
    return renderPrivacyCurtain({
      lang,
      stepText: t(lang, 'roundCounter', { round: game.round }),
      roleLabel: t(lang, 'roleMediumOf', { team: getTeamLabel(lang, team) }),
      team,
      description: t(lang, 'holdMediumDesc', { team: getTeamLabel(lang, team) }),
      onUnlock: () => unlockScreen(lockKey),
      secondaryAction: {
        label: t(lang, 'backToTableBtn'),
        onClick: () => goToScreen(hubScreen, { direction: 'back' }),
      },
    });
  }

  const hand = game.hands[team] || [];
  localSelectedIds = localSelectedIds.filter((id) => hand.includes(id));
  const history = game.answeredQuestions[team] || [];

  const stage = document.createElement('div');
  stage.className = 'screen-shell hand-shell';

  stage.innerHTML = `
    <div class="screen-header screen-header-row">
      <div>
        <p class="eyebrow">${escapeHtml(t(lang, 'roleMediumOf', { team: getTeamShort(lang, team) }))} · ${escapeHtml(t(lang, 'roundShort', { round: game.round }))}</p>
        <h1 class="page-title">${escapeHtml(t(lang, 'mediumHandTitle'))}</h1>
      </div>
      <div class="header-compact-actions">
        <span class="selection-counter tabular-nums">${escapeHtml(t(lang, 'selectedCounter', { count: localSelectedIds.length }))}</span>
        <button type="button" class="icon-btn icon-btn-sm lock-now-btn" aria-label="${escapeHtml(t(lang, 'lockNowBtn'))}" title="${escapeHtml(t(lang, 'lockNowBtn'))}">
          ${ICONS.lock}
        </button>
      </div>
    </div>

    <div class="screen-body hand-body">
      <div class="question-cards-list"></div>
    </div>

    <div class="screen-footer hand-footer">
      <div class="hand-subtools">
        <button type="button" class="icon-btn icon-btn-sm back-table-btn" aria-label="${escapeHtml(t(lang, 'backToTableBtn'))}" title="${escapeHtml(t(lang, 'backToTableBtn'))}">
          ${ICONS.chevronLeft}
        </button>
        <button type="button" class="btn btn-secondary btn-sm history-btn">
          ${ICONS.book}<span>${escapeHtml(t(lang, 'answeredHistoryBtn', { count: history.length }))}</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm mulligan-btn" ${game.mulliganUsed[team] ? 'disabled' : ''}>
          ${ICONS.refresh}<span>${escapeHtml(game.mulliganUsed[team] ? t(lang, 'mulliganUsed') : t(lang, 'mulliganBtn'))}</span>
        </button>
      </div>
      <button type="button" class="btn btn-lg btn-${team} send-pair-btn" ${localSelectedIds.length === 2 ? '' : 'disabled'}>
        <span>${escapeHtml(t(lang, 'sendTwoQuestionsBtn'))}</span>${ICONS.arrowRight}
      </button>
    </div>
  `;

  const listEl = stage.querySelector('.question-cards-list');
  const counterEl = stage.querySelector('.selection-counter');
  const sendBtn = stage.querySelector('.send-pair-btn');

  const syncSelectionUi = () => {
    counterEl.textContent = t(lang, 'selectedCounter', { count: localSelectedIds.length });
    sendBtn.disabled = localSelectedIds.length !== 2;
    listEl.querySelectorAll('.question-card-btn').forEach((btnEl) => {
      const id = Number(btnEl.dataset.qid);
      const selected = localSelectedIds.includes(id);
      btnEl.classList.toggle('is-selected', selected);
      btnEl.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  };

  hand.forEach((qid, idx) => {
    const q = getQuestionById(qid);
    if (!q) return;
    const isSelected = localSelectedIds.includes(qid);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `question-card-btn ${isSelected ? 'is-selected' : ''}`;
    btn.dataset.qid = String(qid);
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    btn.innerHTML = `
      <span class="q-index tabular-nums">${idx + 1}</span>
      <span class="q-text">${escapeHtml(q[lang])}</span>
      <span class="q-check" aria-hidden="true">${ICONS.check}</span>
    `;
    btn.addEventListener('click', () => {
      playClick();
      if (localSelectedIds.includes(qid)) {
        localSelectedIds = localSelectedIds.filter((id) => id !== qid);
      } else {
        if (localSelectedIds.length >= 2) {
          localSelectedIds.shift();
        }
        localSelectedIds.push(qid);
      }
      syncSelectionUi();
    });
    listEl.appendChild(btn);
  });

  sendBtn.addEventListener('click', () => {
    if (localSelectedIds.length !== 2) return;
    playClick();
    const pair = [...localSelectedIds];
    localSelectedIds = [];
    const wasPaper = !game.digitalPad;
    submitTwoQuestionsToSpirit(pair);
    if (wasPaper) {
      showToast(t(lang, 'paperMediumSavedToast', { team: getTeamShort(lang, team) }));
    }
  });

  stage.querySelector('.history-btn').addEventListener('click', () => {
    playClick();
    const body =
      history.length === 0
        ? t(lang, 'answeredHistoryEmpty')
        : history
            .map((item) => {
              const q = getQuestionById(item.questionId);
              return q ? `R${item.round}: ${q[lang]}` : '';
            })
            .filter(Boolean)
            .join('\n\n');
    showInfoModal({
      title: t(lang, 'answeredHistoryTitle'),
      body,
      closeLabel: t(lang, 'close'),
    });
  });

  stage.querySelector('.mulligan-btn').addEventListener('click', () => {
    if (game.mulliganUsed[team]) return;
    playClick();
    showConfirmModal({
      title: t(lang, 'mulliganConfirmTitle'),
      body: t(lang, 'mulliganConfirmBody'),
      confirmLabel: t(lang, 'confirm'),
      cancelLabel: t(lang, 'cancel'),
      onConfirm: () => {
        localSelectedIds = [];
        const { reshuffled } = performTeamMulligan(team);
        if (reshuffled) {
          showToast(t(lang, 'deckReshuffledQuestions'));
        }
      },
    });
  });

  stage.querySelector('.lock-now-btn').addEventListener('click', () => {
    playClick();
    lockAllScreens();
  });

  stage.querySelector('.back-table-btn').addEventListener('click', () => {
    playClick();
    goToScreen(hubScreen, { direction: 'back' });
  });

  return stage;
}
