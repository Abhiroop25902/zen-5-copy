# The Briar Stair

The Briar Stair is an original top-down arena game for the browser. Play a Paladin through fifteen floors, with a boss on each fifth floor.

## Play

Open [index.html](index.html) directly in Chrome, or serve the folder with `python3 -m http.server --bind 127.0.0.1` and visit `http://127.0.0.1:8000`. Choose Easy, Medium, or Hard on the title screen, then select **Start Game**. GitHub Pages serves the same files over HTTPS. Sound starts enabled and plays once the browser accepts a key press or tap. A controller-only session may show a **Tap to enable sound** button.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move | WASD or arrows | Left stick or D-pad |
| Attack and hold to combo | J or Space | South face button |
| Shield Rush | Q | West face button |
| Bellbreaker | E | North face button |
| Pause or resume | P | Menu / Options |
| Choose a result action | Tab, then Enter | D-pad or left stick, then south face button or Start |
| Reset to Floor 1 | R | Select the reset action on the result screen |
| Toggle sound | M or sound button | Sound button in the HUD |

Play in landscape. In portrait, the game shows **Rotate your screen to play** and pauses combat, cooldowns, and the run clock. Turn back to landscape to resume. Use the fullscreen button when your browser supports it. On an iPhone without game fullscreen, the game fits the available space within Safari.

On a phone, touch the left half of the arena to place the joystick under your thumb. Drag to move and lift to dismiss it. Flick twice in the same direction, returning to the center between flicks, to Dodge. Use your other thumb to tap or hold **Attack** or tap either skill. The skills sit around the larger **Attack** button and show cooldowns. Shield Rush pushes enemies ahead of the shield and protects you through recovery. Dodge protects you during its movement.

Bosses appear on Floors 5, 10, and 15. Their health bars show phase thresholds. Interrupt a boss's heavy charge to stagger it and deal extra damage, or move out of the marked area before the attack lands. **Continue** advances after each clear on Floors 1–14 and resets both skill cooldowns. A scored run reveals its score and difficulty-specific best on defeat or victory. **Retry current floor** restores the floor-entry state and continues the scored run. **Reset to Floor 1** starts a new scored run at the same difficulty.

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
| Clear and ascend | Each of Floors 1–14 waits for a fresh Continue action. Healing and points settle once. Check the background changes on Floors 6 and 11. Floor 15 opens victory. | `src/game.js`, `src/tower.js`, `src/terrain.js` |
| Choose difficulty and pause | Select each difficulty by touch, keyboard, and controller without starting the run. Start, pause during an enemy attack, and check that combat and score time freeze. Rotate while paused, then resume without a held input triggering an attack. | `index.html`, `src/input.js`, `src/game.js` |
| Dodge and fight bosses | Double-flick in the same direction, return through neutral between flicks, and check protection during travel. At Floors 5, 10, and 15 check the boss bar and phase changes. Interrupt a heavy charge with basic attacks, then check the stagger and bonus damage. Let a charge finish and escape its warning. Check a boss with a healer and confirm summons retreat when it falls. | `src/input.js`, `src/game.js`, `src/tower.js` |
| Compare difficulty and scores | Clear floors on each difficulty and confirm the multiplier and separate bests on scored results. Reload over HTTP(S) and verify each best and the separately labeled legacy record. | `src/game.js`, `src/tower.js` |
| Fall, retry, and reset | A scored run reveals its score and best on defeat. Retry restores the floor-entry state and score, then remains scored. Reset returns to Floor 1 at the same difficulty. Reload on the hosted page and check that the best is still there on the next scored result. | `src/game.js`, `test/run.test.js` |
| Unlock and mute sound | First input starts playback in a fresh browser session. Mute stays in effect after a reload when storage is available. | `src/audio.js`, `src/input.js`, `src/game.js` |

The combat rhythm takes inspiration from [Paladin gameplay footage](https://youtu.be/2oFe2mVspUo?t=1762). The enemies, room, artwork, and synthesized sounds are original.
