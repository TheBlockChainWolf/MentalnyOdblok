<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1mUmJ6AcQt0t7xm_9vjAGqtTYnu6zu2EX

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Memory — zwierzaki (gra dla dwóch osób)

Osobna podstrona **`/gra.html`** (lokalnie: http://localhost:3000/gra.html). Landing page
zostaje bez zmian — gra to niezależny punkt wejścia w buildzie.

- 24 karty (12 par zwierzaków); w menu można też wybrać 12 albo 36 kart.
- Dwa tryby: **online** (dwa telefony) oraz **na jednym telefonie** (na zmianę).
- Gracze na zmianę odkrywają po dwie karty. Trafiona para = punkt i kolejny ruch,
  pudło = kolej przechodzi na przeciwnika. Wygrywa ten, kto ma więcej par.
- Interfejs po polsku, zaprojektowany pod ekran telefonu.

### Publikacja gry (GitHub Pages)

Workflow `.github/workflows/deploy-gra.yml` buduje i publikuje **samą grę**
(`npm run build:gra` → katalog `dist-gra`). Landing page nie trafia na Pages.

Warunek jednorazowy: **Settings → Pages → Source: GitHub Actions**.
Po włączeniu gra jest pod `https://<użytkownik>.github.io/MentalnyOdblok/`.

### Jak działa tryb online

Zakładający pokój dostaje 4-znakowy kod (i przycisk „Wyślij zaproszenie” z linkiem
`?pokoj=KOD`, który wypełnia kod za drugiego gracza). Połączenie idzie po **WebRTC
(PeerJS)** bezpośrednio między przeglądarkami — nie ma własnego backendu, więc gra
działa na zwykłym hostingu statycznym. Stan gry prowadzi zakładający pokój
i rozsyła go drugiemu graczowi, dzięki czemu obie strony zawsze widzą to samo.

Domyślnie do skojarzenia graczy używany jest publiczny broker PeerJS. Aby postawić
własny serwer sygnalizacyjny, ustaw w `.env.local`:

```
VITE_PEER_HOST=twoj-serwer.pl
VITE_PEER_PORT=443
VITE_PEER_PATH=/
```

### Pliki

| Plik | Rola |
| --- | --- |
| `gra.html` | punkt wejścia podstrony z grą |
| `game/engine.ts` | zasady gry (tasowanie, tury, punkty) — czyste funkcje |
| `game/usePeer.ts` | połączenie WebRTC, kody pokoi |
| `game/MemoryGame.tsx` | interfejs: menu, poczekalnia, plansza |
