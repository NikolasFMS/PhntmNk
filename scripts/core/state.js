import { STORAGE_KEYS, readStorage, writeStorage, removeStorage } from './storage.js';
import { drawNextObjectCard, drawQuestionCards } from './deckHistory.js';
import { getWordByCardAndNumber } from '../data/words.js';
import { resetTimerForNewTurn, stopTimer } from './timer.js';

export const MAX_ROUNDS = 8;
export const EYE_ROUNDS = [3, 6];
export const TIMER_PRESETS = [0, 60, 90, 120, 180];

export const DEFAULT_SETTINGS = {
  language: 'ru',
  theme: 'light', // 'light' | 'dark'
  sound: true,
  vibration: true,
  wakeLock: true,
  digitalPadDefault: true,
  turnTimerSeconds: 0, // 0 = off
};

function createEmptyPad() {
  return {
    sun: Array.from({ length: MAX_ROUNDS }, () => null),
    moon: Array.from({ length: MAX_ROUNDS }, () => null),
  };
}

function createEmptyPaperRound() {
  return {
    sun: { step: 'medium', pendingPair: [], chosenQuestionId: null },
    moon: { step: 'medium', pendingPair: [], chosenQuestionId: null },
  };
}

let settings = loadSettings();
let game = loadGame();

/**
 * In-memory ONLY UI state (NEVER persisted to localStorage!).
 * Because `unlockedScreenKey` is strictly in-memory, reloading the page
 * ALWAYS re-engages the Hold-to-Unlock privacy screen on sensitive views.
 */
const sessionUi = {
  activeSheet: null, // null | 'settings' | 'pad' | 'discard'
  settingsTab: 'settings', // 'settings' | 'rules'
  unlockedScreenKey: null,
  peekModalOpen: false,
  peekUnlocked: false,
  navDirection: 'forward', // 'forward' | 'back'
};

const listeners = new Set();

function loadSettings() {
  const saved = readStorage(STORAGE_KEYS.SETTINGS, null);
  return { ...DEFAULT_SETTINGS, ...(saved && typeof saved === 'object' ? saved : {}) };
}

function normalizeGame(saved) {
  if (!saved || typeof saved !== 'object' || !saved.screen) return null;
  if (!saved.paperRound) {
    saved.paperRound = createEmptyPaperRound();
  }
  if (typeof saved.timerSeconds !== 'number') {
    saved.timerSeconds = settings.turnTimerSeconds || 0;
  }
  // Migrate legacy paper mode saved on 'turn-hub' into 'paper-hub'
  if (!saved.digitalPad && saved.screen === 'turn-hub') {
    saved.screen = 'paper-hub';
  }
  return saved;
}

function loadGame() {
  const saved = readStorage(STORAGE_KEYS.GAME, null);
  return normalizeGame(saved);
}

function saveSettings() {
  writeStorage(STORAGE_KEYS.SETTINGS, settings);
}

function saveGame() {
  if (game) {
    writeStorage(STORAGE_KEYS.GAME, game);
  } else {
    removeStorage(STORAGE_KEYS.GAME);
  }
}

export function subscribeState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emitChange() {
  listeners.forEach((fn) => fn());
}

export function getSettings() {
  return settings;
}

export function updateSettings(patch) {
  settings = { ...settings, ...patch };
  saveSettings();
  emitChange();
}

export function getGame() {
  return game;
}

export function getSessionUi() {
  return sessionUi;
}

export function setNavDirection(dir) {
  sessionUi.navDirection = dir === 'back' ? 'back' : 'forward';
}

export function openSheetModal(sheet, { settingsTab = null } = {}) {
  if (settingsTab) {
    sessionUi.settingsTab = settingsTab;
  }
  const willClose = sessionUi.activeSheet === sheet && !settingsTab;
  if (sheet === 'settings') {
    sessionUi.navDirection = willClose ? 'back' : 'forward';
  }
  sessionUi.activeSheet = willClose ? null : sheet;
  emitChange();
}

export function setSettingsTab(tab) {
  sessionUi.settingsTab = tab === 'rules' ? 'rules' : 'settings';
  emitChange();
}

export function closeSheetModal() {
  if (sessionUi.activeSheet !== null) {
    if (sessionUi.activeSheet === 'settings') {
      sessionUi.navDirection = 'back';
    }
    sessionUi.activeSheet = null;
    emitChange();
  }
}

export function isScreenUnlocked(key) {
  return sessionUi.unlockedScreenKey === key;
}

export function unlockScreen(key) {
  sessionUi.unlockedScreenKey = key;
  emitChange();
}

export function lockAllScreens() {
  sessionUi.unlockedScreenKey = null;
  sessionUi.peekUnlocked = false;
  emitChange();
}

export function openPeekModal() {
  sessionUi.peekModalOpen = true;
  sessionUi.peekUnlocked = false;
  emitChange();
}

export function unlockPeekModal() {
  sessionUi.peekUnlocked = true;
  emitChange();
}

export function closePeekModal() {
  sessionUi.peekModalOpen = false;
  sessionUi.peekUnlocked = false;
  emitChange();
}

export function getOtherTeam(team) {
  return team === 'sun' ? 'moon' : 'sun';
}

export function getSecretWordObj(g = game) {
  if (!g || !g.objectCardNumber || !g.secretWordNumber) return null;
  return getWordByCardAndNumber(g.objectCardNumber, g.secretWordNumber);
}

export function getAllHeldQuestionIds(g = game) {
  if (!g) return [];
  return [...(g.hands?.sun || []), ...(g.hands?.moon || [])];
}

export function startNewGame({ digitalPad, timerSeconds = 0 } = {}) {
  const useDigitalPad = typeof digitalPad === 'boolean' ? digitalPad : settings.digitalPadDefault;
  const turnTimer = Math.max(0, Number(timerSeconds) || 0);

  const notices = [];
  const objDraw = drawNextObjectCard();
  if (objDraw.reshuffled) notices.push('deckReshuffledObjects');

  const sunDraw = drawQuestionCards(7, []);
  if (sunDraw.reshuffled) notices.push('deckReshuffledQuestions');

  const moonDraw = drawQuestionCards(7, sunDraw.cardNumbers);
  if (moonDraw.reshuffled && !notices.includes('deckReshuffledQuestions')) {
    notices.push('deckReshuffledQuestions');
  }

  game = {
    version: 3,
    // 'word-select' | 'spirit-reveal' | 'turn-hub' | 'paper-hub' | 'medium-hand' | 'spirit-choose' | 'clue-reveal' | 'eye-reveal' | 'guess' | 'game-over'
    screen: 'word-select',
    digitalPad: useDigitalPad,
    timerSeconds: turnTimer,
    objectCardNumber: objDraw.cardNumber,
    secretWordNumber: null,
    round: 1, // 1..8
    activeTeam: 'sun', // Sun always goes first (or currently active sub-screen team in paper mode)
    eyeResolvedForTurn: false,
    hands: {
      sun: sunDraw.cardNumbers,
      moon: moonDraw.cardNumbers,
    },
    mulliganUsed: {
      sun: false,
      moon: false,
    },
    answeredQuestions: {
      sun: [], // array of { round, questionId }
      moon: [],
    },
    openDiscard: [], // array of { questionId, team, round }
    pendingPair: [], // 2 questionIds handed from Medium to Spirit (digital mode)
    paperRound: createEmptyPaperRound(), // Parallel team progress for Paper Mode
    activeClue: null, // { team, round, questionId, fullText, shownLength, completed, silenced }
    activeGuess: null, // { team, round, letters: string[], wrongLetter: string | null, won: boolean }
    pad: createEmptyPad(),
    winner: null, // 'sun' | 'moon' | 'none'
  };

  sessionUi.activeSheet = null;
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = 'forward';
  resetTimerForNewTurn(turnTimer);
  saveGame();
  emitChange();
  return { notices };
}

export function drawAnotherObjectCard() {
  if (!game) return { reshuffled: false };
  const draw = drawNextObjectCard([game.objectCardNumber]);
  game.objectCardNumber = draw.cardNumber;
  game.secretWordNumber = null;
  saveGame();
  emitChange();
  return { reshuffled: draw.reshuffled };
}

export function selectSecretWordNumber(wordNumber) {
  if (!game) return;
  game.secretWordNumber = wordNumber;
  saveGame();
  emitChange();
}

/**
 * Step 3A -> Step 3B: After first Spirit chooses the secret word, lock and pass
 * to the second team's Spirit (Moon) so each team confirms the secret word privately.
 */
export function confirmWordAndRevealToMoon() {
  if (!game || !game.secretWordNumber) return false;
  game.screen = 'spirit-reveal';
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = 'forward';
  saveGame();
  emitChange();
  return true;
}

/**
 * Step 3B -> Step 4: Begin active gameplay (Digital Turn Hub or Parallel Paper Hub).
 */
export function beginMatchAfterReveal() {
  if (!game || !game.secretWordNumber) return false;
  game.screen = game.digitalPad ? 'turn-hub' : 'paper-hub';
  game.activeTeam = 'sun';
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = 'forward';
  resetTimerForNewTurn(game.timerSeconds || 0);
  saveGame();
  emitChange();
  return true;
}

export function abandonGame() {
  game = null;
  sessionUi.unlockedScreenKey = null;
  sessionUi.activeSheet = null;
  sessionUi.peekModalOpen = false;
  sessionUi.peekUnlocked = false;
  stopTimer();
  saveGame();
  emitChange();
}

export function goToScreen(screenName, { direction = 'forward', team = null } = {}) {
  if (!game) return;
  if (team === 'sun' || team === 'moon') {
    game.activeTeam = team;
  }
  game.screen = screenName;
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = direction;
  saveGame();
  emitChange();
}

export function getHomeHubScreen(g = game) {
  if (!g) return 'turn-hub';
  return g.digitalPad ? 'turn-hub' : 'paper-hub';
}

export function getIncompletePadClues(g = game) {
  if (!g || !g.pad) return [];
  const list = [];
  for (const team of ['sun', 'moon']) {
    g.pad[team].forEach((entry, idx) => {
      if (entry && entry.type === 'clue' && !entry.completed) {
        list.push({ team, roundIndex: idx, round: idx + 1, entry });
      }
    });
  }
  return list;
}

export function isEyePendingForCurrentTurn(g = game) {
  if (!g || !g.digitalPad) return false;
  if (!EYE_ROUNDS.includes(g.round)) return false;
  if (g.eyeResolvedForTurn) return false;
  return true;
}

export function resolveEyeOnClue(targetTeam, roundIndex) {
  if (!game) return { dotAdded: false };
  const entry = game.pad[targetTeam]?.[roundIndex];
  if (!entry || entry.type !== 'clue') return { dotAdded: false };

  let dotAdded = false;
  if (entry.shownLength < entry.fullText.length) {
    entry.shownLength += 1;
    while (
      entry.shownLength < entry.fullText.length &&
      entry.fullText[entry.shownLength - 1] === ' '
    ) {
      entry.shownLength += 1;
    }
    if (entry.shownLength >= entry.fullText.length) {
      entry.completed = true;
      dotAdded = true;
    }
  } else {
    entry.completed = true;
    dotAdded = true;
  }

  game.eyeResolvedForTurn = true;
  game.screen = 'turn-hub';
  sessionUi.navDirection = 'back';
  saveGame();
  emitChange();
  return { dotAdded };
}

export function skipEyeStep() {
  if (!game) return;
  game.eyeResolvedForTurn = true;
  game.screen = 'turn-hub';
  sessionUi.navDirection = 'back';
  saveGame();
  emitChange();
}

export function performTeamMulligan(team) {
  if (!game || game.mulliganUsed[team]) return { reshuffled: false };
  const oldHand = [...game.hands[team]];
  oldHand.forEach((qid) => {
    game.openDiscard.unshift({ questionId: qid, team, round: game.round });
  });

  const otherHand = game.hands[getOtherTeam(team)];
  const draw = drawQuestionCards(7, otherHand);
  game.hands[team] = draw.cardNumbers;
  game.mulliganUsed[team] = true;
  saveGame();
  emitChange();
  return { reshuffled: draw.reshuffled };
}

export function submitTwoQuestionsToSpirit(questionIds) {
  if (!game || questionIds.length !== 2) return;
  const team = game.activeTeam;

  if (game.digitalPad) {
    game.pendingPair = [...questionIds];
    game.screen = 'spirit-choose';
    sessionUi.navDirection = 'forward';
  } else {
    // Paper Parallel Mode: save this team's 2 questions and return cleanly to Parallel Hub
    // so either their Spirit OR the other team's Medium can act immediately in parallel!
    if (!game.paperRound) game.paperRound = createEmptyPaperRound();
    game.paperRound[team] = {
      step: 'spirit',
      pendingPair: [...questionIds],
      chosenQuestionId: null,
    };
    game.screen = 'paper-hub';
    sessionUi.navDirection = 'back';
  }

  sessionUi.unlockedScreenKey = null;
  saveGame();
  emitChange();
}

export function normalizeWordForCompare(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/\s+/g, ' ');
}

export function validateClueText(clueRaw, secretWordText) {
  const trimmed = clueRaw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return { ok: false, errorKey: 'clueValidationEmpty' };
  if (!/^[\p{L}\s]+$/u.test(trimmed)) {
    return { ok: false, errorKey: 'clueValidationChars' };
  }
  const normClue = normalizeWordForCompare(trimmed);
  const normSecret = normalizeWordForCompare(secretWordText);
  if (
    normSecret &&
    (normClue === normSecret || normClue.includes(normSecret) || normSecret.includes(normClue))
  ) {
    return { ok: false, errorKey: 'clueValidationSameWord' };
  }
  return { ok: true, cleaned: trimmed };
}

export function spiritFinalizeChoice({ chosenQuestionId, discardedQuestionId, clueText }) {
  if (!game) return { reshuffled: false };
  const team = game.activeTeam;

  // Remove the 2 used cards from team's hand
  game.hands[team] = game.hands[team].filter(
    (id) => id !== chosenQuestionId && id !== discardedQuestionId
  );

  // Save answered question face-down for this team, discard other face-up
  game.answeredQuestions[team].unshift({
    round: game.round,
    questionId: chosenQuestionId,
  });
  game.openDiscard.unshift({
    questionId: discardedQuestionId,
    team,
    round: game.round,
  });

  // Refill 2 cards into the team's hand
  const draw = drawQuestionCards(2, getAllHeldQuestionIds(game));
  game.hands[team].push(...draw.cardNumbers);

  if (game.digitalPad) {
    game.pendingPair = [];
    game.activeClue = {
      team,
      round: game.round,
      questionId: chosenQuestionId,
      fullText: clueText.toUpperCase(),
      shownLength: 0,
      completed: false,
      silenced: false,
    };
    game.screen = 'clue-reveal';
    sessionUi.navDirection = 'forward';
  } else {
    // Paper Parallel Mode: mark this team done for the current round and return to parallel hub
    if (!game.paperRound) game.paperRound = createEmptyPaperRound();
    game.paperRound[team] = {
      step: 'done',
      pendingPair: [],
      chosenQuestionId,
    };
    game.screen = 'paper-hub';
    sessionUi.navDirection = 'back';
  }

  sessionUi.unlockedScreenKey = null;
  saveGame();
  emitChange();
  return { reshuffled: draw.reshuffled };
}

/**
 * Paper Parallel Mode: advance BOTH teams together to the next round (or finish after Round 8).
 */
export function advancePaperRound() {
  if (!game || game.digitalPad) return;
  if (game.round >= MAX_ROUNDS) {
    game.winner = 'none';
    game.screen = 'game-over';
    stopTimer();
  } else {
    game.round += 1;
    game.paperRound = createEmptyPaperRound();
    game.screen = 'paper-hub';
    resetTimerForNewTurn(game.timerSeconds || 0);
  }
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = 'forward';
  saveGame();
  emitChange();
}

export function resetPaperTeamStep(team) {
  if (!game || game.digitalPad) return;
  if (!game.paperRound) game.paperRound = createEmptyPaperRound();
  game.paperRound[team] = { step: 'medium', pendingPair: [], chosenQuestionId: null };
  saveGame();
  emitChange();
}

export function revealNextClueLetter() {
  if (!game || !game.activeClue) return null;
  const clue = game.activeClue;
  if (clue.completed || clue.silenced) return clue;

  if (clue.shownLength < clue.fullText.length) {
    clue.shownLength += 1;
    while (
      clue.shownLength < clue.fullText.length &&
      clue.fullText[clue.shownLength - 1] === ' '
    ) {
      clue.shownLength += 1;
    }
  } else {
    clue.completed = true;
  }

  saveGame();
  emitChange();
  return clue;
}

export function finishClueWithDot() {
  if (!game || !game.activeClue) return;
  game.activeClue.shownLength = game.activeClue.fullText.length;
  game.activeClue.completed = true;
  saveGame();
  emitChange();
}

export function callSilenceOnClue() {
  if (!game || !game.activeClue) return;
  if (game.activeClue.shownLength === 0) {
    game.activeClue.shownLength = 1;
  }
  game.activeClue.silenced = true;
  saveGame();
  emitChange();
}

export function commitActiveClueAndEndTurn() {
  if (!game || !game.activeClue) return;
  const clue = game.activeClue;
  const roundIdx = clue.round - 1;
  game.pad[clue.team][roundIdx] = {
    type: 'clue',
    questionId: clue.questionId,
    fullText: clue.fullText,
    shownLength: clue.shownLength,
    completed: clue.completed,
  };
  game.activeClue = null;
  advanceTurnInternal();
  saveGame();
  emitChange();
}

export function startObjectGuess() {
  if (!game) return;
  game.activeGuess = {
    team: game.activeTeam,
    round: game.round,
    letters: [],
    wrongLetter: null,
    won: false,
  };
  game.screen = 'guess';
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = 'forward';
  saveGame();
  emitChange();
}

export function submitGuessLetter(letter, lang) {
  if (!game || !game.activeGuess) return { status: 'ignored' };
  const guess = game.activeGuess;
  if (guess.wrongLetter || guess.won) return { status: 'ignored' };

  const wordObj = getSecretWordObj(game);
  const targetRaw = (wordObj ? wordObj[lang] : '').trim();
  const targetChars = Array.from(targetRaw.toUpperCase());
  const nextIndex = guess.letters.length;
  const expectedChar = targetChars[nextIndex];

  const normInput = normalizeWordForCompare(letter);
  const normExpected = normalizeWordForCompare(expectedChar);

  if (normInput === normExpected) {
    guess.letters.push(expectedChar);
    if (guess.letters.length >= targetChars.length) {
      guess.won = true;
      game.pad[guess.team][guess.round - 1] = {
        type: 'guess',
        letters: [...guess.letters],
        wrongLetter: null,
        won: true,
      };
      game.winner = guess.team;
      game.activeGuess = null;
      game.screen = 'game-over';
      stopTimer();
      saveGame();
      emitChange();
      return { status: 'won' };
    }
    saveGame();
    emitChange();
    return { status: 'correct' };
  }

  guess.wrongLetter = letter.toUpperCase();
  saveGame();
  emitChange();
  return { status: 'wrong' };
}

export function commitFailedGuessAndEndTurn() {
  if (!game || !game.activeGuess) return;
  const guess = game.activeGuess;
  game.pad[guess.team][guess.round - 1] = {
    type: 'guess',
    letters: [...guess.letters],
    wrongLetter: guess.wrongLetter,
    won: false,
  };
  game.activeGuess = null;
  advanceTurnInternal();
  saveGame();
  emitChange();
}

export function declareWinner(winnerTeam) {
  if (!game) return;
  game.winner = winnerTeam; // 'sun' | 'moon' | 'none'
  game.activeGuess = null;
  game.activeClue = null;
  game.screen = 'game-over';
  sessionUi.unlockedScreenKey = null;
  sessionUi.navDirection = 'forward';
  stopTimer();
  saveGame();
  emitChange();
}

function advanceTurnInternal() {
  if (!game) return;
  if (game.activeTeam === 'sun') {
    game.activeTeam = 'moon';
    game.eyeResolvedForTurn = false;
    game.screen = 'turn-hub';
    resetTimerForNewTurn(game.timerSeconds || 0);
  } else {
    if (game.round >= MAX_ROUNDS && game.digitalPad) {
      game.winner = 'none';
      game.screen = 'game-over';
      stopTimer();
    } else {
      game.round = Math.min(game.round + 1, MAX_ROUNDS);
      game.activeTeam = 'sun';
      game.eyeResolvedForTurn = false;
      game.screen = 'turn-hub';
      resetTimerForNewTurn(game.timerSeconds || 0);
    }
  }
  sessionUi.navDirection = 'forward';
}
