# The Briar Stair development

- Launch `index.html` directly in Chrome, or use `python3 -m http.server --bind 127.0.0.1` for a localhost check. Keep direct file launch and GitHub Pages working. Browser score persistence should be checked over HTTP(S).
- Install dependencies with `npm ci`. Run `npm run typecheck`, `npm run build`, and `node --test`. Keep the checked-in `dist/game.js` bundle in sync with source changes. Use the player paths in [README.md](README.md) to exercise changed features in a running browser. Record physical phone and controller checks separately from emulation.
- `src/game.ts` owns the run and combat state. `src/input.ts` translates devices into shared actions. `src/main.ts` hosts the game with Phaser, and `src/ui.tsx` renders the interface with React. Terrain, sprites, and audio present the resulting state. Keep floor encounters and balance values in `src/tower.ts`.
- A floor clear settles once. Each clear before the final floor requires a fresh Continue action and resets skill cooldowns. A retry restores the floor entry and continues the scored run while preserving the personal best. Keep scores on scored-run result screens.
- When a behavior changes, update its player path and extend the executable check if a regression can be made repeatable.
