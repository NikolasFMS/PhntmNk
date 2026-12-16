import { OBJECT_CARDS_COUNT } from '../data/words.js';
import { QUESTIONS_COUNT } from '../data/questions.js';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';

function defaultHistory() {
  return {
    usedObjectCards: [],
    usedQuestionCards: [],
  };
}

let history = loadHistory();

function loadHistory() {
  const saved = readStorage(STORAGE_KEYS.DECK_HISTORY, null);
  if (!saved || typeof saved !== 'object') return defaultHistory();
  return {
    usedObjectCards: Array.isArray(saved.usedObjectCards)
      ? [...new Set(saved.usedObjectCards.filter((n) => Number.isInteger(n) && n >= 1 && n <= OBJECT_CARDS_COUNT))]
      : [],
    usedQuestionCards: Array.isArray(saved.usedQuestionCards)
      ? [...new Set(saved.usedQuestionCards.filter((n) => Number.isInteger(n) && n >= 1 && n <= QUESTIONS_COUNT))]
      : [],
  };
}

function saveHistory() {
  writeStorage(STORAGE_KEYS.DECK_HISTORY, history);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getDeckStats() {
  return {
    objectsUsed: history.usedObjectCards.length,
    objectsTotal: OBJECT_CARDS_COUNT,
    questionsUsed: history.usedQuestionCards.length,
    questionsTotal: QUESTIONS_COUNT,
  };
}

/**
 * Draws 1 object card that has not been used yet across sessions.
 * Automatically reshuffles once all 52 cards are exhausted.
 */
export function drawNextObjectCard(excludeIds = []) {
  const excludeSet = new Set(excludeIds);
  const usedSet = new Set(history.usedObjectCards);
  let available = [];
  for (let i = 1; i <= OBJECT_CARDS_COUNT; i += 1) {
    if (!usedSet.has(i) && !excludeSet.has(i)) {
      available.push(i);
    }
  }

  let reshuffled = false;
  if (available.length === 0) {
    history.usedObjectCards = [];
    reshuffled = true;
    for (let i = 1; i <= OBJECT_CARDS_COUNT; i += 1) {
      if (!excludeSet.has(i)) {
        available.push(i);
      }
    }
    if (available.length === 0) {
      for (let i = 1; i <= OBJECT_CARDS_COUNT; i += 1) available.push(i);
    }
  }

  const chosen = pickRandom(available);
  if (!history.usedObjectCards.includes(chosen)) {
    history.usedObjectCards.push(chosen);
  }
  saveHistory();
  return { cardNumber: chosen, reshuffled };
}

/**
 * Draws `count` unique question card IDs that haven't been used across games
 * and aren't currently held in active hands (`protectedIds`).
 * Automatically reshuffles when the remaining deck runs dry.
 */
export function drawQuestionCards(count, protectedIds = []) {
  const protectedSet = new Set(protectedIds);
  const drawn = [];
  let reshuffled = false;

  for (let n = 0; n < count; n += 1) {
    const usedSet = new Set(history.usedQuestionCards);
    let pool = [];
    for (let id = 1; id <= QUESTIONS_COUNT; id += 1) {
      if (!usedSet.has(id) && !protectedSet.has(id) && !drawn.includes(id)) {
        pool.push(id);
      }
    }

    if (pool.length === 0) {
      // Deck exhausted: reshuffle while preserving cards currently in hands
      history.usedQuestionCards = [...protectedSet, ...drawn];
      reshuffled = true;
      for (let id = 1; id <= QUESTIONS_COUNT; id += 1) {
        if (!protectedSet.has(id) && !drawn.includes(id)) {
          pool.push(id);
        }
      }
    }

    if (pool.length === 0) break;

    const chosen = pickRandom(pool);
    drawn.push(chosen);
    if (!history.usedQuestionCards.includes(chosen)) {
      history.usedQuestionCards.push(chosen);
    }
  }

  saveHistory();
  return { cardNumbers: drawn, reshuffled };
}

export function resetDeckHistory() {
  history = defaultHistory();
  saveHistory();
}
