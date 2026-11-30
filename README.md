# screeps-ts

Bot do Screeps: World w TypeScript (strict) + Rollup. Projekt do nauki programowania i przygotowania do rozmów kwalifikacyjnych.

## Komendy

- `npm run build` – kompilacja do `dist/main.js`
- `npm run push-local` – build + kopia do lokalnego folderu gry (serwer prywatny)
- `npm run push-main` – build + upload na screeps.com przez token (`screeps.json`, poza gitem)

## Poziom 0: setup

**Problem:** gra uruchamia jeden plik JS, a ja chcę pisać typowany, modułowy kod i mieć powtarzalny deploy.
**Rozwiązanie:** starter `screepers/screeps-typescript-starter`; Rollup bundluje moduły TS do jednego `main.js`, a skrypt kopiuje wynik do folderu gry albo wysyła przez API z tokenem.
**Kompromis:** bundle i sourcemapy to dodatkowy krok builda, ale zyskuję typy, `strict` i testowalność; sekrety trzymam w `screeps.json` (w `.gitignore`).
