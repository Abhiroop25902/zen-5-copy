# Moss & Mace

Moss & Mace is an original top-down arena game for the browser. Play a Paladin and climb ten floors, from the first Shades to the Tower Keeper.

## Play

Open [index.html](index.html) directly in Chrome, or serve the folder with `python3 -m http.server --bind 127.0.0.1` and visit `http://127.0.0.1:8000`. The game opens on Floor 1. GitHub Pages serves the same files over HTTPS. Sound starts enabled and plays once the browser accepts a key press or tap. A controller-only session may show a **Tap to enable sound** button.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move | WASD or arrows | Left stick or D-pad |
| Attack and hold to combo | J or Space | South face button |
| Shield Rush | Q | West face button |
| Bellbreaker | E | North face button |
| Choose a result action | Tab, then Enter | D-pad or left stick, then south face button or Start |
| Reset to Floor 1 | R | Select the reset action on the result screen |
| Toggle sound | M or sound button | Sound button in the HUD |

On a phone, drag the joystick with one thumb and use **Attack**, **Shield Rush**, or **Bellbreaker** with the other. **Continue** advances after each clear on Floors 1–9. A fresh run keeps its points out of the HUD and reveals the score and personal best on defeat or victory. **Retry current floor** restores your floor-entry state for practice. **Reset to Floor 1** starts a new scored run.

## Verify changes

Run `node --test` from the repo root. The checks cover enemy data, critical damage, scoring, and the run transitions. For browser changes, launch the game and follow the affected player path below. Use localhost or GitHub Pages to check that the browser best survives reload. Direct file storage depends on the browser.

| Player path | What to check | Main files |
| --- | --- | --- |
| Open and play | Floor 1 is immediately playable. Move diagonally and combine movement with an attack on keyboard, phone, and a standard controller. Release the joystick or disconnect the pad to check that movement stops. | `index.html`, `style.css`, `src/input.js`, `src/game.js` |
| Attack and cast | Hold attack through the rise and landing. Use both specials and watch their cooldowns. Damage numbers and enemy health agree, including on crits. | `src/game.js`, `src/tower.js`, `src/sprites.js` |
| Clear and ascend | The floor waits for a fresh Continue action. Healing and points settle once. Floor 10 opens victory. | `src/game.js`, `src/tower.js` |
| Fall, retry, and reset | A scored run reveals its score and best on defeat. Retry restores the floor entry and labels it Practice. Reset returns to Floor 1. Reload on the hosted page and check that the best is still there on the next scored result. | `src/game.js`, `test/run.test.js` |
| Unlock and mute sound | First input starts playback in a fresh browser session. Mute stays in effect after a reload when storage is available. | `src/audio.js`, `src/input.js`, `src/game.js` |

The combat rhythm takes inspiration from [Paladin gameplay footage](https://youtu.be/2oFe2mVspUo?t=1762). The enemies, room, artwork, and synthesized sounds are original.
