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

Play in landscape. In portrait, the game shows **Rotate your screen to play** and pauses combat, cooldowns, and the run clock. Turn back to landscape to resume. Use the fullscreen button when your browser supports it. On an iPhone without game fullscreen, the game fits the available space within Safari.

On a phone, touch the left half of the arena to place the joystick under your thumb. Drag to move and lift to dismiss it. Use your other thumb to tap or hold **Attack** or tap either skill. **Shield Rush**, **Bellbreaker**, and the larger **Attack** stay together at the lower right. The buttons show key or controller hints for the input you used most recently and hide the hints during touch play. Shield Rush and Bellbreaker show a radial sweep and remaining time while cooling down. Shield Rush protects you from damage through its full animation, including recovery.

**Continue** advances after each clear on Floors 1–9. A fresh run keeps its points out of the HUD and reveals the score and personal best on defeat or victory. **Retry current floor** restores your floor-entry state for practice. **Reset to Floor 1** starts a new scored run.

## Verify changes

Run `node --test` from the repo root. The checks cover enemy data, critical damage, scoring, run transitions, the portrait pause, Shield Rush protection, the floating joystick, and input switching. For browser changes, check both direct file launch and HTTP(S), then follow the affected player paths below. Use localhost or GitHub Pages to check that the browser best survives reload. Direct file storage depends on the browser. Record the device, OS, and browser version for physical iPhone checks. Record physical controller results with the model and connection type, and report emulation separately.

| Player path | What to check | Main files |
| --- | --- | --- |
| Open, rotate, and resume | Open in portrait and check the rotate prompt. Turn to landscape and start Floor 1. Rotate mid-fight and check that enemy actions, cooldowns, and scored time pause. Rotate back to resume. Repeat on a clear and result screen and check that an action held through rotation does not select anything. | `index.html`, `style.css`, `src/input.js`, `src/game.js`, `test/run.test.js` |
| Fit the game or enter fullscreen | In both landscape orientations on a physical iPhone, check that the arena, HUD, controls, and panels fit inside the visible game frame and clear the safe areas. Enter and exit fullscreen where supported. When fullscreen is unavailable, check the fit with Safari’s controls visible. Open the hosted game from the Home Screen and check rotation, fit, and best-score persistence there. Compare storage with Safari. | `index.html`, `style.css`, `src/game.js` |
| Place the joystick and attack | Touch two different points on the left half of the arena and check that the joystick centers on each first touch, with movement starting when you drag. Keep dragging past the center of the arena and check that the joystick base stays where you first touched. Hold the joystick while tapping each skill and while holding Attack through the rise and landing. Repeat with Attack held first. Lift or cancel the movement touch and confirm that movement stops and the joystick disappears. | `index.html`, `style.css`, `src/input.js`, `test/input.test.js` |
| Switch inputs and cast | Move and attack on keyboard, touch, and a standard controller. Check that the lower-right buttons keep their order and their hints follow fresh input. Connect an idle pad, hover the mouse, and try the keyboard while the stick is held. The hints should stay with the last fresh input. Disconnect the pad during movement and check that it stops and the hints return to the last keyboard or touch mode. On each layout, check that the cooldown sweep and remaining time agree, end at Ready, and block repeat casts while cooling down. Check that damage numbers and enemy health agree. | `index.html`, `style.css`, `src/input.js`, `src/game.js`, `test/input.test.js` |
| Tap quickly and pinch to zoom | On a physical phone, tap Attack and both skills rapidly. Double-tap the text on a clear or result panel, then select an action once. Check that rapid taps do not zoom the page or select a panel action without a fresh press. Check that deliberate pinch zoom works on the panels or outside the gameplay touch zones. | `index.html`, `style.css` |
| Rush through an incoming hit | Check damage before Shield Rush, protection through the dash and recovery, and normal damage rules after the animation. Check melee, charges, projectiles, and hexes, including near a wall and across hit pause. Check normal damage after retry and reset. | `src/game.js`, `test/run.test.js` |
| Clear and ascend | The floor waits for a fresh Continue action. Healing and points settle once. Floor 10 opens victory. | `src/game.js`, `src/tower.js` |
| Fall, retry, and reset | A scored run reveals its score and best on defeat. Retry restores the floor entry and labels it Practice. Reset returns to Floor 1. Reload on the hosted page and check that the best is still there on the next scored result. | `src/game.js`, `test/run.test.js` |
| Unlock and mute sound | First input starts playback in a fresh browser session. Mute stays in effect after a reload when storage is available. | `src/audio.js`, `src/input.js`, `src/game.js` |

The combat rhythm takes inspiration from [Paladin gameplay footage](https://youtu.be/2oFe2mVspUo?t=1762). The enemies, room, artwork, and synthesized sounds are original.
