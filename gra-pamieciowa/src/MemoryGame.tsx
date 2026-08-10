import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ANIMALS, MAX_PAIRS } from './animals';
import { DEFAULT_PAIRS, canFlip, createGame, flip, resolve, winnerOf } from './engine';
import { normalizeRoomCode, randomRoomCode, usePeer } from './usePeer';
import type { GameState, NetMessage, PlayerIndex } from './types';

/** Ile czasu leżą odkryte dwie karty, zanim się rozstrzygną. */
const RESOLVE_MS = 950;

type Mode = 'local' | 'host' | 'guest';
type Screen = 'menu' | 'lobby' | 'game';

const PAIR_OPTIONS = [6, 12, 18].filter((p) => p <= MAX_PAIRS);

const PLAYER_STYLES = [
  { ring: 'ring-brand-yellow', text: 'text-brand-yellow', bg: 'bg-brand-yellow/10', dot: 'bg-brand-yellow' },
  { ring: 'ring-brand-accent', text: 'text-brand-accent', bg: 'bg-brand-accent/10', dot: 'bg-brand-accent' },
];

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* część przeglądarek blokuje wibracje — to tylko dodatek */
    }
  }
}

const MemoryGame: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<Mode>('local');
  const [pairs, setPairs] = useState<number>(DEFAULT_PAIRS);
  const [myName, setMyName] = useState<string>('');
  const [codeInput, setCodeInput] = useState<string>('');
  const [shareInfo, setShareInfo] = useState<string | null>(null);
  const [game, setGame] = useState<GameState | null>(null);

  const stateRef = useRef<GameState | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const modeRef = useRef<Mode>(mode);
  modeRef.current = mode;

  const isHost = mode === 'host';
  const isGuest = mode === 'guest';
  /** Którym graczem jestem. W trybie na jednym telefonie sterujemy obiema stronami. */
  const myIndex: PlayerIndex = isGuest ? 1 : 0;

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const sendRef = useRef<(msg: NetMessage) => void>(() => {});

  /** Zapisuje stan i — jeśli jesteśmy gospodarzem — rozsyła go drugiemu graczowi. */
  const commit = useCallback((next: GameState) => {
    stateRef.current = next;
    setGame(next);
    if (modeRef.current === 'host') sendRef.current({ type: 'state', state: next });
  }, []);

  const doFlip = useCallback(
    (index: number, player: PlayerIndex) => {
      const current = stateRef.current;
      if (!current || !canFlip(current, index, player)) return;

      const next = flip(current, index);
      commit(next);

      if (!next.resolving) return;

      clearTimer();
      timeoutRef.current = window.setTimeout(() => {
        timeoutRef.current = null;
        const beforeResolve = stateRef.current;
        if (!beforeResolve) return;
        const resolved = resolve(beforeResolve);
        const scored = resolved.scores[player] > beforeResolve.scores[player];
        vibrate(scored ? [18, 40, 18] : 12);
        commit(resolved);
      }, RESOLVE_MS);
    },
    [clearTimer, commit]
  );

  const startGame = useCallback(
    (round: number) => {
      const current = stateRef.current;
      const names: [string, string] = current
        ? current.names
        : [myName.trim() || 'Gracz 1', 'Gracz 2'];
      clearTimer();
      commit(createGame(pairs, names, round, (round % 2 === 0 ? 1 : 0) as PlayerIndex));
      setScreen('game');
    },
    [clearTimer, commit, myName, pairs]
  );

  const handleMessage = useCallback(
    (msg: NetMessage) => {
      if (modeRef.current === 'host') {
        if (msg.type === 'hello') {
          const current = stateRef.current;
          if (!current) return;
          commit({
            ...current,
            names: [current.names[0], msg.name.trim() || 'Gracz 2'],
          });
          return;
        }
        if (msg.type === 'flip') {
          doFlip(msg.index, 1);
          return;
        }
        if (msg.type === 'rematch') {
          const current = stateRef.current;
          startGame((current?.round ?? 0) + 1);
        }
        return;
      }

      // Gość tylko odtwarza stan przysłany przez gospodarza.
      if (msg.type === 'state') {
        stateRef.current = msg.state;
        setGame(msg.state);
        setScreen('game');
      }
    },
    [commit, doFlip, startGame]
  );

  const handleConnected = useCallback(() => {
    if (modeRef.current === 'host') {
      // Gospodarz rozdaje karty i wysyła pierwszy stan.
      startGame(1);
    } else {
      sendRef.current({ type: 'hello', name: myName.trim() || 'Gracz 2' });
    }
  }, [myName, startGame]);

  const net = usePeer({ onMessage: handleMessage, onConnected: handleConnected });
  sendRef.current = net.send;

  // Kod pokoju z linku — gość klika link i ma od razu wpisany kod.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('pokoj');
    if (fromUrl) {
      setCodeInput(normalizeRoomCode(fromUrl));
      setMode('guest');
    }
  }, []);

  const handleCreateRoom = () => {
    setMode('host');
    modeRef.current = 'host';
    stateRef.current = null;
    setGame(null);
    setScreen('lobby');
    net.host(randomRoomCode());
  };

  const handleJoinRoom = () => {
    const code = normalizeRoomCode(codeInput);
    if (code.length < 4) return;
    setMode('guest');
    modeRef.current = 'guest';
    stateRef.current = null;
    setGame(null);
    setScreen('lobby');
    net.join(code);
  };

  const handleLocalGame = () => {
    setMode('local');
    modeRef.current = 'local';
    stateRef.current = null;
    clearTimer();
    commit(
      createGame(pairs, [myName.trim() || 'Gracz 1', 'Gracz 2'], 1, 0)
    );
    setScreen('game');
  };

  const handleCardClick = (index: number) => {
    const current = stateRef.current;
    if (!current) return;

    if (isGuest) {
      if (canFlip(current, index, 1)) sendRef.current({ type: 'flip', index });
      return;
    }
    doFlip(index, mode === 'local' ? current.turn : 0);
  };

  const handleRematch = () => {
    if (isGuest) {
      sendRef.current({ type: 'rematch' });
      return;
    }
    startGame((stateRef.current?.round ?? 0) + 1);
  };

  const handleLeave = () => {
    clearTimer();
    net.reset();
    stateRef.current = null;
    setGame(null);
    setMode('local');
    setScreen('menu');
    setShareInfo(null);
  };

  const roomLink = `${window.location.origin}${window.location.pathname}?pokoj=${net.roomCode}`;

  const handleShare = async () => {
    const text = `Zagraj ze mną w Memory! Kod pokoju: ${net.roomCode}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Memory — Mentalny Odblok', text, url: roomLink });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${roomLink}`);
      setShareInfo('Link skopiowany do schowka.');
    } catch {
      setShareInfo(roomLink);
    }
  };

  /* ---------------------------------- MENU ---------------------------------- */

  if (screen === 'menu') {
    return (
      <Shell>
        <h1 className="text-3xl font-extrabold text-center">
          <span className="gradient-text">Memory</span> — zwierzaki
        </h1>
        <p className="text-center text-white/60 text-sm">
          Gra w pary dla dwóch osób. Zagraj online na dwóch telefonach albo na jednym, na zmianę.
        </p>

        <label className="block">
          <span className="text-xs uppercase tracking-wider text-white/50">Twoje imię</span>
          <input
            value={myName}
            onChange={(e) => setMyName(e.target.value.slice(0, 16))}
            placeholder="Gracz 1"
            className="mt-1 w-full rounded-xl bg-brand-card border border-white/10 px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-brand-yellow"
          />
        </label>

        <div>
          <span className="text-xs uppercase tracking-wider text-white/50">Liczba kart</span>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {PAIR_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPairs(option)}
                className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                  pairs === option
                    ? 'border-brand-yellow bg-brand-yellow/10 text-brand-yellow'
                    : 'border-white/10 bg-brand-card text-white/70'
                }`}
              >
                {option * 2}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreateRoom}
          className="w-full rounded-xl bg-brand-yellow px-4 py-4 font-extrabold text-black active:scale-[0.98] transition"
        >
          Załóż pokój online
        </button>

        <div className="rounded-xl border border-white/10 bg-brand-card p-3 space-y-2">
          <span className="text-xs uppercase tracking-wider text-white/50">Masz kod od znajomego?</span>
          <div className="flex gap-2">
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(normalizeRoomCode(e.target.value))}
              placeholder="KOD"
              inputMode="text"
              autoCapitalize="characters"
              className="min-w-0 flex-1 rounded-lg bg-black/40 border border-white/10 px-3 py-3 text-center text-xl font-bold tracking-[0.3em] uppercase text-white placeholder-white/25 focus:outline-none focus:border-brand-accent"
            />
            <button
              type="button"
              onClick={handleJoinRoom}
              disabled={normalizeRoomCode(codeInput).length < 4}
              className="rounded-lg bg-brand-accent px-4 py-3 font-bold text-white disabled:opacity-30"
            >
              Dołącz
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLocalGame}
          className="w-full rounded-xl border border-white/15 px-4 py-3 font-semibold text-white/80"
        >
          Gramy na jednym telefonie
        </button>
      </Shell>
    );
  }

  /* --------------------------------- POCZEKALNIA --------------------------------- */

  if (screen === 'lobby') {
    return (
      <Shell>
        <h1 className="text-2xl font-extrabold text-center">
          {isHost ? 'Twój pokój' : 'Dołączanie...'}
        </h1>

        {isHost && (
          <>
            <div className="rounded-2xl border border-brand-yellow/40 bg-brand-yellow/5 p-6 text-center">
              <div className="text-xs uppercase tracking-wider text-white/50">Kod pokoju</div>
              <div className="mt-2 text-5xl font-extrabold tracking-[0.2em] gradient-text">
                {net.roomCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleShare}
              className="w-full rounded-xl bg-brand-yellow px-4 py-4 font-extrabold text-black"
            >
              Wyślij zaproszenie
            </button>
            {shareInfo && <p className="text-center text-xs text-white/50 break-all">{shareInfo}</p>}
          </>
        )}

        <p className="text-center text-sm text-white/60">
          {net.status === 'waiting' && 'Czekam, aż drugi gracz wpisze kod...'}
          {net.status === 'connecting' && 'Szukam pokoju...'}
          {net.status === 'connected' && 'Połączono! Rozdaję karty...'}
        </p>

        {net.error && (
          <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
            {net.error}
          </p>
        )}

        <button
          type="button"
          onClick={handleLeave}
          className="w-full rounded-xl border border-white/15 px-4 py-3 font-semibold text-white/70"
        >
          Wróć
        </button>
      </Shell>
    );
  }

  /* ----------------------------------- GRA ----------------------------------- */

  if (!game) return null;

  const disconnected = mode !== 'local' && (net.status === 'closed' || net.status === 'error');
  const myTurn = mode === 'local' || game.turn === myIndex;
  const columns = game.deck.length <= 12 ? 'grid-cols-3' : 'grid-cols-4';
  const winner = winnerOf(game);

  return (
    <Shell wide>
      <div className="grid grid-cols-2 gap-2">
        {[0, 1].map((p) => {
          const player = p as PlayerIndex;
          const active = game.turn === player && !game.finished;
          const style = PLAYER_STYLES[player];
          return (
            <div
              key={player}
              className={`rounded-xl border px-3 py-2 transition ${
                active ? `${style.bg} border-transparent ring-2 ${style.ring}` : 'border-white/10 bg-brand-card'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                <span className="truncate text-xs text-white/70">
                  {game.names[player]}
                  {mode !== 'local' && player === myIndex && ' (Ty)'}
                </span>
              </div>
              <div className={`text-2xl font-extrabold ${active ? style.text : 'text-white'}`}>
                {game.scores[player]}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-center text-sm font-semibold">
        {game.finished ? (
          <span className="gradient-text text-base">
            {winner === 'draw' ? 'Remis!' : `Wygrywa ${game.names[winner]}!`}
          </span>
        ) : myTurn ? (
          <span className="text-brand-yellow">
            {mode === 'local' ? `Tura: ${game.names[game.turn]}` : 'Twoja tura — odkryj dwie karty'}
          </span>
        ) : (
          <span className="text-white/50">Tura gracza {game.names[game.turn]}...</span>
        )}
      </p>

      {disconnected && (
        <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-center text-xs text-red-300">
          {net.error ?? 'Połączenie przerwane.'}
        </p>
      )}

      <div className={`grid ${columns} gap-2 mx-auto w-full max-w-md`}>
        {game.deck.map((card, index) => {
          const isMatched = game.matched.includes(index);
          const isRevealed = game.revealed.includes(index);
          const faceUp = isMatched || isRevealed;
          const owner = game.matchedBy[index];
          const animal = ANIMALS[card.animal];

          return (
            <button
              key={`${game.round}-${index}`}
              type="button"
              onClick={() => handleCardClick(index)}
              disabled={!myTurn || game.resolving || faceUp || game.finished}
              aria-label={faceUp ? animal.name : 'Zakryta karta'}
              className={`card aspect-square ${faceUp ? 'flipped' : ''} ${
                isMatched ? 'opacity-70' : ''
              } disabled:cursor-default`}
            >
              <span className="card-inner">
                <span className="card-face card-front">
                  <span className="text-2xl opacity-70">🐾</span>
                </span>
                <span
                  className={`card-face card-back ${
                    isMatched && owner !== undefined
                      ? `ring-2 ${PLAYER_STYLES[owner].ring}`
                      : 'ring-2 ring-white/20'
                  }`}
                >
                  <span className="text-3xl sm:text-4xl">{animal.emoji}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleRematch}
          disabled={!game.finished && !disconnected && mode === 'guest'}
          className="flex-1 rounded-xl bg-brand-yellow px-4 py-3 font-extrabold text-black disabled:opacity-30"
        >
          {game.finished ? 'Rewanż' : 'Nowa gra'}
        </button>
        <button
          type="button"
          onClick={handleLeave}
          className="rounded-xl border border-white/15 px-4 py-3 font-semibold text-white/70"
        >
          Wyjdź
        </button>
      </div>
    </Shell>
  );
};

const Shell: React.FC<{ children: React.ReactNode; wide?: boolean }> = ({ children, wide }) => (
  <div className="min-h-screen px-4 py-5 flex justify-center">
    <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-sm'} flex flex-col gap-4 self-start`}>
      {children}
    </div>
  </div>
);

export default MemoryGame;
