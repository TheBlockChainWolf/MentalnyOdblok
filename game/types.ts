export type PlayerIndex = 0 | 1;

export interface Card {
  /** Indeks zwierzaka w tablicy ANIMALS. */
  animal: number;
  /** Unikalny identyfikator karty (dwie karty tej samej pary mają różne id). */
  id: number;
}

export interface GameState {
  deck: Card[];
  /** Indeksy kart aktualnie odkrytych w tej turze (0, 1 lub 2). */
  revealed: number[];
  /** Indeksy kart zdobytych na stałe. */
  matched: number[];
  /** Indeks karty -> gracz, który ją zdobył. */
  matchedBy: Record<number, PlayerIndex>;
  turn: PlayerIndex;
  scores: [number, number];
  names: [string, string];
  /** true, gdy leżą dwie odkryte karty i czekamy na ich rozstrzygnięcie. */
  resolving: boolean;
  finished: boolean;
  /** Rośnie przy każdej nowej partii — pozwala zresetować animacje. */
  round: number;
}

/** Wiadomości wysyłane po WebRTC. */
export type NetMessage =
  | { type: 'hello'; name: string }
  | { type: 'state'; state: GameState }
  | { type: 'flip'; index: number }
  | { type: 'rematch' };
