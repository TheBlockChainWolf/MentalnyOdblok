import { MAX_PAIRS } from './animals';
import type { Card, GameState, PlayerIndex } from './types';

export const DEFAULT_PAIRS = 12; // 24 karty

function shuffle<T>(items: T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildDeck(pairs: number): Card[] {
  const cards: Card[] = [];
  for (let animal = 0; animal < pairs; animal++) {
    cards.push({ animal, id: animal * 2 });
    cards.push({ animal, id: animal * 2 + 1 });
  }
  return shuffle(cards);
}

export function createGame(
  pairs: number,
  names: [string, string],
  round = 1,
  startingPlayer: PlayerIndex = 0
): GameState {
  const safePairs = Math.max(2, Math.min(MAX_PAIRS, Math.round(pairs)));
  return {
    deck: buildDeck(safePairs),
    revealed: [],
    matched: [],
    matchedBy: {},
    turn: startingPlayer,
    scores: [0, 0],
    names,
    resolving: false,
    finished: false,
    round,
  };
}

/** Czy dany gracz może teraz kliknąć w kartę o tym indeksie. */
export function canFlip(state: GameState, index: number, player: PlayerIndex): boolean {
  if (state.finished || state.resolving) return false;
  if (state.turn !== player) return false;
  if (index < 0 || index >= state.deck.length) return false;
  if (state.matched.includes(index)) return false;
  if (state.revealed.includes(index)) return false;
  return true;
}

/** Odkrywa kartę. Zakłada, że canFlip() już przeszło. */
export function flip(state: GameState, index: number): GameState {
  const revealed = [...state.revealed, index];
  return { ...state, revealed, resolving: revealed.length === 2 };
}

/**
 * Rozstrzyga parę leżącą na stole: przy trafieniu punkt i tura zostaje,
 * przy pudle karty wracają na awers i tura przechodzi dalej.
 */
export function resolve(state: GameState): GameState {
  if (state.revealed.length !== 2) return { ...state, resolving: false };

  const [a, b] = state.revealed;
  const hit = state.deck[a].animal === state.deck[b].animal;

  if (!hit) {
    return {
      ...state,
      revealed: [],
      resolving: false,
      turn: state.turn === 0 ? 1 : 0,
    };
  }

  const scores: [number, number] = [...state.scores] as [number, number];
  scores[state.turn] += 1;
  const matched = [...state.matched, a, b];

  return {
    ...state,
    revealed: [],
    resolving: false,
    matched,
    matchedBy: { ...state.matchedBy, [a]: state.turn, [b]: state.turn },
    scores,
    finished: matched.length === state.deck.length,
  };
}

export function winnerOf(state: GameState): PlayerIndex | 'draw' {
  if (state.scores[0] === state.scores[1]) return 'draw';
  return state.scores[0] > state.scores[1] ? 0 : 1;
}
