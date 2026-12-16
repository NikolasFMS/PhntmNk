import { EYE_ROUNDS, MAX_ROUNDS } from '../core/state.js';
import { formatTime, getTimerSnapshot, resetTimerForNewTurn, toggleTimer } from '../core/timer.js';
import { playClick, playHoldStart, playUnlock } from '../core/feedback.js';
import { getQuestionById } from '../data/questions.js';
import { t } from '../data/i18n.js';

export const BRAND_LOGO_SVG = `<svg class="brand-logo-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <rect width="64" height="64" rx="14" fill="#14161E"/>
  <g stroke="#E3AE52" stroke-width="1.8" stroke-linecap="round" opacity="0.95">
    <line x1="25" y1="22" x2="21" y2="14"/>
    <line x1="23" y1="25" x2="15" y2="19"/>
    <line x1="22" y1="29" x2="12" y2="27"/>
    <line x1="22.5" y1="33" x2="13.5" y2="35.5"/>
    <line x1="24" y1="36.5" x2="17" y2="41.5"/>
  </g>
  <path d="M26 23.5A6.5 6.5 0 0 0 26 36.5" fill="#E3AE52" fill-opacity="0.22" stroke="#E3AE52" stroke-width="1.5"/>
  <path d="M40.5 18.5A10.5 10.5 0 1 0 51.5 31.8A8 8 0 1 1 40.5 18.5Z" fill="#9BB0F8" fill-opacity="0.92"/>
  <path d="M44.5 23.2l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8.8-1.8z" fill="#DCE4FF"/>
  <path d="M32 13L41 31L36.5 47H27.5L23 31L32 13Z" fill="#DFAA48" stroke="#F6D585" stroke-width="1.2" stroke-linejoin="round"/>
  <line x1="32" y1="13" x2="32" y2="28.5" stroke="#14161E" stroke-width="1.7"/>
  <circle cx="32" cy="32.5" r="4.2" fill="#14161E"/>
  <path d="M29.2 32.5C30.2 31 33.8 31 34.8 32.5C33.8 34 30.2 34 29.2 32.5Z" stroke="#F6D585" stroke-width="1.2" fill="none"/>
  <circle cx="32" cy="32.5" r="1.15" fill="#F6D585"/>
  <path d="M30.5 36.2L29.6 42H34.4L33.5 36.2Z" fill="#14161E"/>
  <rect x="25.5" y="47" width="13" height="3.2" rx="1.6" fill="#D59D3C"/>
  <path d="M27.2 50.2H36.8L37.8 54H26.2L27.2 50.2Z" fill="#9D6F22"/>
</svg>`;

export const ICONS = {
  sun: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>`,
  moon: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  eye: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>`,
  lock: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  book: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  sliders: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></svg>`,
  download: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  refresh: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  check: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  feather: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>`,
  close: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  trash: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  clock: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
  play: `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  pause: `<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  grid: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`,
  layers: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>`,
  chevronLeft: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`,
  arrowRight: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  trophy: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getTeamLabel(lang, team) {
  return team === 'sun' ? t(lang, 'teamSun') : t(lang, 'teamMoon');
}

export function getTeamShort(lang, team) {
  return team === 'sun' ? t(lang, 'teamSunShort') : t(lang, 'teamMoonShort');
}

export function getTeamIcon(team) {
  return team === 'sun' ? ICONS.sun : ICONS.moon;
}

/**
 * Interactive Hold-to-Unlock button preventing accidental peeks by other teams.
 * Requires holding pointer/touch/Space/Enter for `durationMs` (default 700ms).
 */
export function createHoldButton({
  label,
  holdingLabel,
  durationMs = 700,
  variant = 'primary',
  onComplete,
}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn hold-btn btn-${variant}`;
  btn.setAttribute('aria-label', label);

  const fill = document.createElement('span');
  fill.className = 'hold-btn-fill';
  fill.setAttribute('aria-hidden', 'true');

  const content = document.createElement('span');
  content.className = 'hold-btn-content';
  content.innerHTML = `${ICONS.lock}<span class="hold-btn-label">${escapeHtml(label)}</span>`;

  btn.append(fill, content);

  const labelEl = content.querySelector('.hold-btn-label');

  let rafId = null;
  let startTime = 0;
  let completed = false;
  let active = false;

  const cancelHold = () => {
    if (!active) return;
    active = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    btn.classList.remove('is-holding');
    fill.style.transform = 'scaleX(0)';
    if (!completed) {
      labelEl.textContent = label;
    }
  };

  const step = (now) => {
    if (!active || completed) return;
    const elapsed = now - startTime;
    const ratio = Math.min(1, elapsed / durationMs);
    fill.style.transform = `scaleX(${ratio})`;
    if (ratio >= 1) {
      completed = true;
      active = false;
      btn.classList.remove('is-holding');
      btn.classList.add('is-unlocked-flash');
      playUnlock();
      if (typeof onComplete === 'function') {
        onComplete();
      }
      return;
    }
    rafId = requestAnimationFrame(step);
  };

  const beginHold = (event) => {
    if (completed || active) return;
    if (event.type === 'pointerdown' && event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    active = true;
    startTime = performance.now();
    btn.classList.add('is-holding');
    labelEl.textContent = holdingLabel || label;
    playHoldStart();
    if (event.pointerId !== undefined && typeof btn.setPointerCapture === 'function') {
      try {
        btn.setPointerCapture(event.pointerId);
      } catch {
        // ignore
      }
    }
    rafId = requestAnimationFrame(step);
  };

  btn.addEventListener('pointerdown', beginHold);
  btn.addEventListener('pointerup', cancelHold);
  btn.addEventListener('pointercancel', cancelHold);
  btn.addEventListener('pointerleave', cancelHold);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());

  btn.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      beginHold(e);
    }
  });
  btn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      cancelHold();
    }
  });

  return btn;
}

/**
 * Compact, single-screen Privacy Curtain with Hold-to-Unlock in the thumb zone.
 */
export function renderPrivacyCurtain({
  lang,
  stepText = '',
  roleLabel,
  team = null,
  description,
  onUnlock,
  secondaryAction = null,
}) {
  const stage = document.createElement('div');
  stage.className = 'screen-shell curtain-shell';

  const emblemClass =
    team === 'sun' ? 'emblem-sun' : team === 'moon' ? 'emblem-moon' : 'emblem-neutral';
  const emblemIcon = team === 'sun' ? ICONS.sun : team === 'moon' ? ICONS.moon : ICONS.lock;

  stage.innerHTML = `
    <div class="screen-body curtain-body">
      <div class="curtain-emblem ${emblemClass}">${emblemIcon}</div>
      ${stepText ? `<p class="eyebrow">${escapeHtml(stepText)}</p>` : ''}
      <p class="curtain-role-name">${escapeHtml(roleLabel)}</p>
      <h1 class="page-title">${escapeHtml(t(lang, 'lockedTitle'))}</h1>
      <p class="body-copy curtain-desc">${escapeHtml(description)}</p>
      <p class="muted-note curtain-reload-note">${escapeHtml(t(lang, 'lockedReloadNote'))}</p>
    </div>
    <div class="screen-footer curtain-footer"></div>
  `;

  const footerEl = stage.querySelector('.curtain-footer');
  const holdBtn = createHoldButton({
    label: t(lang, 'holdToUnlock'),
    holdingLabel: t(lang, 'holdingHint'),
    durationMs: 700,
    variant: team === 'sun' ? 'sun' : team === 'moon' ? 'moon' : 'primary',
    onComplete: onUnlock,
  });
  footerEl.appendChild(holdBtn);

  if (secondaryAction) {
    const secBtn = document.createElement('button');
    secBtn.type = 'button';
    secBtn.className = 'btn btn-ghost';
    secBtn.textContent = secondaryAction.label;
    secBtn.addEventListener('click', () => {
      playClick();
      secondaryAction.onClick();
    });
    footerEl.appendChild(secBtn);
  }

  return stage;
}

/**
 * Compact live turn/round timer widget (zero re-render ticks).
 */
export function renderTimerBar(lang, durationSeconds) {
  if (!durationSeconds || durationSeconds <= 0) return null;
  const snap = getTimerSnapshot();
  const ratio = durationSeconds > 0 ? snap.remaining / durationSeconds : 1;

  const el = document.createElement('div');
  el.className = `timer-strip ${snap.running ? 'is-running' : ''} ${snap.isLow ? 'is-low' : ''} ${snap.isExpired ? 'is-expired' : ''}`;
  el.setAttribute('data-timer-root', '');
  el.innerHTML = `
    <div class="timer-strip-main">
      <div class="timer-readout tabular-nums">
        <span class="timer-clock-icon">${ICONS.clock}</span>
        <span class="timer-digits" data-timer-text>${escapeHtml(formatTime(snap.remaining))}</span>
      </div>
      <div class="timer-controls">
        <button type="button" class="icon-btn icon-btn-sm timer-toggle-btn" aria-label="${escapeHtml(t(lang, 'timerStartAria'))}" data-timer-toggle-icon data-state="${snap.running ? 'running' : 'paused'}">
          <span class="timer-icon-play">${ICONS.play}</span>
          <span class="timer-icon-pause">${ICONS.pause}</span>
        </button>
        <button type="button" class="icon-btn icon-btn-sm timer-reset-btn" aria-label="${escapeHtml(t(lang, 'timerResetAria'))}">
          ${ICONS.refresh}
        </button>
      </div>
    </div>
    <div class="timer-track">
      <div class="timer-progress" data-timer-progress style="transform: scaleX(${Math.max(0, Math.min(1, ratio))})"></div>
    </div>
  `;

  el.querySelector('.timer-toggle-btn').addEventListener('click', () => {
    playClick();
    toggleTimer();
  });
  el.querySelector('.timer-reset-btn').addEventListener('click', () => {
    playClick();
    resetTimerForNewTurn(durationSeconds);
  });

  return el;
}

/**
 * Renders the 8-round Digital Seance Pad (Sun vs Moon columns, Eye markers on rounds 3 & 6).
 */
export function renderSeancePad({ game, lang, selectableClues = false, onSelectClue = null, compact = false }) {
  const container = document.createElement('div');
  container.className = `seance-pad ${compact ? 'seance-pad-compact' : ''}`;

  const header = document.createElement('div');
  header.className = 'pad-header';
  header.innerHTML = `
    <div class="pad-col-head pad-col-round">${escapeHtml(t(lang, 'padRoundCol'))}</div>
    <div class="pad-col-head pad-col-sun ${game.activeTeam === 'sun' ? 'is-active-col' : ''}">
      ${ICONS.sun}<span>${escapeHtml(t(lang, 'teamSunShort'))}</span>
    </div>
    <div class="pad-col-head pad-col-moon ${game.activeTeam === 'moon' ? 'is-active-col' : ''}">
      ${ICONS.moon}<span>${escapeHtml(t(lang, 'teamMoonShort'))}</span>
    </div>
  `;
  container.appendChild(header);

  const body = document.createElement('div');
  body.className = 'pad-body';

  for (let i = 0; i < MAX_ROUNDS; i += 1) {
    const roundNum = i + 1;
    const isEyeRow = EYE_ROUNDS.includes(roundNum);
    const row = document.createElement('div');
    row.className = `pad-row ${roundNum === game.round ? 'is-current-round' : ''} ${isEyeRow ? 'is-eye-row' : ''}`;

    const roundCell = document.createElement('div');
    roundCell.className = 'pad-round-cell tabular-nums';
    roundCell.innerHTML = `
      <span class="pad-round-num">${roundNum}</span>
      ${isEyeRow ? `<span class="pad-eye-mark" title="Eye">${ICONS.eye}</span>` : ''}
    `;
    row.appendChild(roundCell);

    for (const team of ['sun', 'moon']) {
      const entry = game.pad[team][i];
      const isCurrentCell =
        roundNum === game.round && game.activeTeam === team && game.screen !== 'game-over';
      const canSelect = Boolean(selectableClues && entry && entry.type === 'clue' && !entry.completed);

      const cell = document.createElement(canSelect ? 'button' : 'div');
      if (canSelect) cell.type = 'button';
      cell.className = `pad-cell pad-cell-${team} ${isCurrentCell ? 'is-current-cell' : ''} ${canSelect ? 'is-selectable' : ''}`;

      if (!entry) {
        cell.innerHTML = `<span class="pad-empty">${isCurrentCell ? '…' : '—'}</span>`;
      } else if (entry.type === 'clue') {
        const visibleText = entry.fullText.slice(0, entry.shownLength);
        const dot = entry.completed ? '<span class="pad-dot">.</span>' : '';
        cell.innerHTML = `<span class="pad-letters">${escapeHtml(visibleText)}${dot}</span>`;
      } else if (entry.type === 'guess') {
        const rightText = entry.letters.join('');
        const wrongPart = entry.wrongLetter
          ? `<span class="pad-wrong-letter">${escapeHtml(entry.wrongLetter)}</span>`
          : '';
        const dot = entry.won ? '<span class="pad-dot">.</span>' : '';
        cell.innerHTML = `<span class="pad-letters pad-guess-letters">${escapeHtml(rightText)}${wrongPart}${dot}</span>`;
      }

      if (canSelect && typeof onSelectClue === 'function') {
        cell.addEventListener('click', () => {
          playClick();
          onSelectClue(team, i);
        });
      }

      row.appendChild(cell);
    }

    body.appendChild(row);
  }

  container.appendChild(body);
  return container;
}

/**
 * Reusable Open Face-Up Discard Pile list for modals/sheets.
 */
export function renderOpenDiscardList(game, lang) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-content-stack';

  if (!game || !game.openDiscard || game.openDiscard.length === 0) {
    wrap.innerHTML = `<p class="body-copy">${escapeHtml(t(lang, 'openDiscardEmpty'))}</p>`;
    return wrap;
  }

  const ul = document.createElement('ul');
  ul.className = 'discard-list';
  game.openDiscard.forEach((item) => {
    const q = getQuestionById(item.questionId);
    if (!q) return;
    const li = document.createElement('li');
    li.className = 'discard-item';
    li.innerHTML = `
      <span class="discard-meta tabular-nums">
        ${getTeamIcon(item.team)}
        <span>${escapeHtml(getTeamShort(lang, item.team))}</span>
        <span aria-hidden="true">·</span>
        <span>R${item.round}</span>
      </span>
      <span class="discard-text">${escapeHtml(q[lang])}</span>
    `;
    ul.appendChild(li);
  });
  wrap.appendChild(ul);
  return wrap;
}

/**
 * Reusable winner chooser modal (for Paper mode or manual resolution).
 */
export function showDeclareWinnerModal(lang, onSelectWinner) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = '';

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');

  const box = document.createElement('div');
  box.className = 'modal-box';
  box.innerHTML = `
    <h2 class="modal-title">${escapeHtml(t(lang, 'declareWinnerTitle'))}</h2>
    <div class="action-stack">
      <button type="button" class="btn btn-sun win-sun">${ICONS.sun}<span>${escapeHtml(t(lang, 'teamSun'))}</span></button>
      <button type="button" class="btn btn-moon win-moon">${ICONS.moon}<span>${escapeHtml(t(lang, 'teamMoon'))}</span></button>
      <button type="button" class="btn btn-secondary win-none">${escapeHtml(t(lang, 'bothLostBtn'))}</button>
      <button type="button" class="btn btn-ghost win-cancel">${escapeHtml(t(lang, 'cancel'))}</button>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  box.querySelector('.win-sun').addEventListener('click', () => {
    close();
    onSelectWinner('sun');
  });
  box.querySelector('.win-moon').addEventListener('click', () => {
    close();
    onSelectWinner('moon');
  });
  box.querySelector('.win-none').addEventListener('click', () => {
    close();
    onSelectWinner('none');
  });
  box.querySelector('.win-cancel').addEventListener('click', () => {
    playClick();
    close();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  backdrop.appendChild(box);
  modalRoot.appendChild(backdrop);
}

/**
 * Custom in-app confirmation modal.
 */
export function showConfirmModal({
  title,
  body,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
}) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = '';

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');

  const box = document.createElement('div');
  box.className = 'modal-box';
  box.innerHTML = `
    <h2 class="modal-title">${escapeHtml(title)}</h2>
    <p class="modal-body">${escapeHtml(body)}</p>
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary modal-cancel">${escapeHtml(cancelLabel)}</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} modal-confirm">${escapeHtml(confirmLabel)}</button>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  box.querySelector('.modal-cancel').addEventListener('click', () => {
    playClick();
    close();
  });
  box.querySelector('.modal-confirm').addEventListener('click', () => {
    playClick();
    close();
    if (typeof onConfirm === 'function') onConfirm();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  backdrop.appendChild(box);
  modalRoot.appendChild(backdrop);
}

export function showInfoModal({ title, body, closeLabel }) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = '';

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');

  const box = document.createElement('div');
  box.className = 'modal-box';
  box.innerHTML = `
    <h2 class="modal-title">${escapeHtml(title)}</h2>
    <p class="modal-body modal-preline">${escapeHtml(body)}</p>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary modal-close">${escapeHtml(closeLabel)}</button>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  box.querySelector('.modal-close').addEventListener('click', () => {
    playClick();
    close();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  backdrop.appendChild(box);
  modalRoot.appendChild(backdrop);
}

let toastTimer = null;

export function showToast(message) {
  const toastRoot = document.getElementById('toast-root');
  if (!toastRoot) return;
  toastRoot.textContent = message;
  toastRoot.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastRoot.classList.remove('is-visible');
  }, 3000);
}
