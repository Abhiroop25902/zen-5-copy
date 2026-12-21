# Moss & Mace development

- Launch `index.html` directly in Chrome, or use `python3 -m http.server --bind 127.0.0.1` for a localhost check. Keep direct file launch and GitHub Pages working. Browser score persistence should be checked over HTTP(S).
- Run `node --test`. Use the player paths in [README.md](README.md) to exercise changed features in a running browser. Record physical phone and controller checks separately from emulation.
- `src/game.js` owns the run and combat state. `src/input.js` translates devices into shared actions. Terrain, sprites, and audio present the resulting state. Keep floor encounters and balance values in `src/tower.js`.
- A floor clear settles once. Floors 1–9 require a fresh Continue action. A practice retry restores floor entry and leaves the personal best intact. Keep scores on scored-run result screens.
- When a behavior changes, update its player path and extend the executable check if a regression can be made repeatable.
