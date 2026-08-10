import { useCallback, useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';
import type { DataConnection } from 'peerjs';
import type { NetMessage } from './types';

/** Prefiks, żeby nasze pokoje nie zderzyły się z innymi aplikacjami na publicznym brokerze. */
const PEER_PREFIX = 'mentalny-odblok-memory-';

/**
 * Domyślnie korzystamy z publicznego brokera PeerJS (służy tylko do skojarzenia
 * dwóch graczy — karty lecą już bezpośrednio między telefonami).
 * Własny serwer sygnalizacyjny: ustaw VITE_PEER_HOST (i opcjonalnie PORT/PATH/SECURE).
 */
const peerOptions = import.meta.env.VITE_PEER_HOST
  ? {
      host: import.meta.env.VITE_PEER_HOST as string,
      port: Number(import.meta.env.VITE_PEER_PORT ?? 443),
      path: (import.meta.env.VITE_PEER_PATH as string) ?? '/',
      secure: import.meta.env.VITE_PEER_SECURE !== 'false',
    }
  : undefined;

/** Bez 0/O/1/I — kod czyta się z ekranu telefonu na głos. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomRoomCode(length = 4): string {
  let code = '';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export type NetStatus =
  | 'idle'
  | 'waiting'    // host czeka na drugiego gracza
  | 'connecting' // gość szuka pokoju
  | 'connected'
  | 'closed'
  | 'error';

interface UsePeerOptions {
  onMessage: (msg: NetMessage) => void;
  onConnected: () => void;
}

export function usePeer({ onMessage, onConnected }: UsePeerOptions) {
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const [status, setStatus] = useState<NetStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string>('');

  // Callbacki trzymamy w refach, żeby nie przepinać handlerów PeerJS przy każdym renderze.
  const onMessageRef = useRef(onMessage);
  const onConnectedRef = useRef(onConnected);
  onMessageRef.current = onMessage;
  onConnectedRef.current = onConnected;

  const teardown = useCallback(() => {
    connRef.current?.close();
    connRef.current = null;
    peerRef.current?.destroy();
    peerRef.current = null;
  }, []);

  useEffect(() => teardown, [teardown]);

  const bindConnection = useCallback((conn: DataConnection) => {
    connRef.current = conn;
    conn.on('data', (data) => {
      onMessageRef.current(data as NetMessage);
    });
    conn.on('open', () => {
      setStatus('connected');
      setError(null);
      onConnectedRef.current();
    });
    conn.on('close', () => {
      setStatus('closed');
      setError('Drugi gracz się rozłączył.');
    });
    conn.on('error', () => {
      setStatus('error');
      setError('Błąd połączenia z drugim graczem.');
    });
  }, []);

  /** Tworzy pokój i czeka na gościa. Zwraca kod pokoju. */
  const host = useCallback(
    (code: string) => {
      teardown();
      setRoomCode(code);
      setError(null);
      setStatus('waiting');

      const peer = new Peer(PEER_PREFIX + code, peerOptions);
      peerRef.current = peer;

      peer.on('connection', (conn) => {
        // Pokój jest dla dwóch osób — kolejnych chętnych odsyłamy.
        if (connRef.current && connRef.current.open) {
          conn.close();
          return;
        }
        bindConnection(conn);
      });

      peer.on('error', (err: unknown) => {
        const type = (err as { type?: string })?.type;
        setStatus('error');
        setError(
          type === 'unavailable-id'
            ? 'Ten kod pokoju jest już zajęty. Wylosuj nowy.'
            : 'Nie udało się otworzyć pokoju. Sprawdź internet i spróbuj ponownie.'
        );
      });
    },
    [bindConnection, teardown]
  );

  /** Dołącza do istniejącego pokoju. */
  const join = useCallback(
    (code: string) => {
      teardown();
      setRoomCode(code);
      setError(null);
      setStatus('connecting');

      // Gość dostaje losowe id od brokera — stąd wywołanie bez pierwszego argumentu.
      const peer = peerOptions ? new Peer(peerOptions) : new Peer();
      peerRef.current = peer;

      peer.on('open', () => {
        const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
        bindConnection(conn);
      });

      peer.on('error', (err: unknown) => {
        const type = (err as { type?: string })?.type;
        setStatus('error');
        setError(
          type === 'peer-unavailable'
            ? 'Nie ma pokoju o tym kodzie. Sprawdź kod u drugiego gracza.'
            : 'Nie udało się połączyć. Sprawdź internet i spróbuj ponownie.'
        );
      });
    },
    [bindConnection, teardown]
  );

  const send = useCallback((msg: NetMessage) => {
    const conn = connRef.current;
    if (conn && conn.open) conn.send(msg);
  }, []);

  const reset = useCallback(() => {
    teardown();
    setStatus('idle');
    setError(null);
    setRoomCode('');
  }, [teardown]);

  return { status, error, roomCode, host, join, send, reset };
}
