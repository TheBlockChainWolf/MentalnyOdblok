/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Własny serwer sygnalizacyjny PeerJS. Puste = publiczny broker PeerJS. */
  readonly VITE_PEER_HOST?: string;
  readonly VITE_PEER_PORT?: string;
  readonly VITE_PEER_PATH?: string;
  /** 'false' wyłącza HTTPS/WSS (tylko do testów lokalnych). */
  readonly VITE_PEER_SECURE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
