# Gra pamięciowa — zwierzaki

Gra w pary dla dwóch osób. Online przez przeglądarkę na telefonie albo na jednym
urządzeniu, na zmianę.

To **samodzielny projekt** — ma własne zależności, własną konfigurację i własny
build. Nie korzysta z niczego z katalogu nadrzędnego i nic tam nie zmienia.

## Uruchomienie

```bash
cd gra-pamieciowa
npm install
npm run dev        # http://localhost:3000
npm run build      # produkcyjny build do dist/
```

## Zasady

- 24 karty = 12 par zwierzaków (w menu do wyboru też 12 albo 36 kart).
- Gracze na zmianę odkrywają po dwie karty.
- Trafiona para = punkt i kolejny ruch. Pudło = kolej przechodzi na przeciwnika.
- Zdobyte karty są obramowane kolorem gracza, który je wziął.
- Wygrywa ten, kto zbierze więcej par.

## Tryb online

Jedna osoba zakłada pokój i dostaje 4-znakowy kod oraz przycisk „Wyślij
zaproszenie" z linkiem `?pokoj=KOD`, który wypełnia kod za drugiego gracza.

Połączenie idzie po **WebRTC (PeerJS)** bezpośrednio między przeglądarkami —
projekt nie ma własnego backendu, więc działa na zwykłym hostingu statycznym.
Stan gry prowadzi osoba zakładająca pokój i rozsyła go drugiemu graczowi,
dzięki czemu obie strony zawsze widzą to samo i wyniki nie mogą się rozjechać.

Do skojarzenia dwóch graczy używany jest domyślnie publiczny broker PeerJS
(same karty lecą już bezpośrednio między telefonami). Własny serwer
sygnalizacyjny ustawisz w `.env.local`:

```
VITE_PEER_HOST=twoj-serwer.pl
VITE_PEER_PORT=443
VITE_PEER_PATH=/
```

## Struktura

| Plik | Rola |
| --- | --- |
| `index.html` | punkt wejścia |
| `src/engine.ts` | zasady gry (tasowanie, tury, punkty) — czyste funkcje |
| `src/usePeer.ts` | połączenie WebRTC, kody pokoi |
| `src/MemoryGame.tsx` | interfejs: menu, poczekalnia, plansza |
| `src/animals.ts` | lista zwierzaków |

## Publikacja

Workflow `.github/workflows/deploy-gra.yml` (w katalogu głównym repozytorium —
GitHub nie czyta workflowów z podkatalogów) buduje ten projekt i publikuje
katalog `dist` na GitHub Pages. Landing page nie jest budowana ani kopiowana.
