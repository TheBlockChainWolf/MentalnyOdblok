# 🥔 Gorący Ziemniak

## Wersja na jeden telefon (bez serwera)

Otwórz `telefon/index.html` w przeglądarce. Nic nie trzeba instalować.

Gra z pytaniami: jedna osoba czyta pytanie i kręci bączkiem, a gracze po kolei odpowiadają na to samo
pytanie i podają telefon dalej. Kto trzyma go, gdy bączek stanie, przesuwa pionek o 1 pole w stronę grilla.

## Wersja na wiele telefonów (z serwerem)

Inne zasady: wyścig z kostką, bez pytań.

Gra planszowa na telefony (2–8 graczy, każdy na swoim). Komputer jest serwerem.

1. Zainstaluj [Node.js](https://nodejs.org) (18 lub nowszy).
2. Windows: kliknij dwukrotnie `start.bat`. Inne systemy: `node server.mjs`.
3. Jeśli zapora Windows zapyta, zezwól na sieci prywatne.
4. Na telefonach w tym samym Wi-Fi otwórz adres wypisany w oknie, np. `http://192.168.1.20:3000`.

Inny port: zmienna środowiskowa `PORT`.
