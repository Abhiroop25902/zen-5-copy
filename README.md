# The Briar Stair

The Briar Stair is an original top-down arena game for the browser. Play a Paladin through twenty floors, with a boss on each fifth floor.

## Play

Open [index.html](index.html) directly in Chrome, or serve the folder with `python3 -m http.server --bind 127.0.0.1` and visit `http://127.0.0.1:8000`. Choose Easy, Medium, or Hard on the title screen, then select **Start Game**. GitHub Pages serves the same files over HTTPS. Sound starts enabled and plays once the browser accepts a key press or tap. A controller-only session may show a **Tap to enable sound** button.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move | WASD or arrows | Left stick or D-pad |
| Attack and hold to combo | J or Space | South face button |
| Aim and cast Shield Rush | Hold Q, then release | Hold west face button, then release |
| Bellbreaker | E | North face button |
| Dodge | — | Press left stick (L3) |
| Pause or resume | P | Menu / Options |
| Choose a result action | Tab, then Enter | D-pad or left stick, then south face button or Start |
| Return to difficulty selection | R | Select **Reset to Floor 1** on defeat or **Play Again** on victory |
| Toggle sound | M or sound button | Sound button in the HUD |

Play in landscape. In portrait, the game shows **Rotate your screen to play** and pauses combat, cooldowns, and the run clock. Turn back to landscape to resume. Use the fullscreen button when your browser supports it. On an iPhone without game fullscreen, the game fits the available space within Safari.

On a phone, touch the left half of the arena to place the joystick under your thumb. Drag to move and lift to dismiss it. Double-tap the left half to Dodge in the direction the Paladin faces. Use your other thumb to tap or hold **Attack**, tap **Bellbreaker**, or hold **Shield Rush** to preview its path. Drag the Shield Rush thumb to aim independently of movement, then lift it to cast. A quick tap casts in your movement direction or facing. With keyboard or controller, aim with the movement controls and release the skill to cast. The preview shows the maximum path. Walls and enemies can stop the dash early. Shield Rush pushes enemies ahead of the shield and protects you through recovery. Dodge protects you during its movement. On a controller, press L3 while moving to Dodge in that direction, or press it at rest to Dodge in the direction you face.

Shield Rush and Bellbreaker each have a ten-second cooldown that starts when you cast that skill. The skill buttons show their remaining time.

Bosses appear on Floors 5, 10, 15, and 20. Their health bars show phase thresholds. Interrupt a boss's heavy charge to stagger it and deal extra damage, or move out of the marked area before the attack lands. Enemy health scales with difficulty and floor tier. Later boss phases take less damage per hit, even while staggered. **Continue** advances after each clear on Floors 1–19 and resets both skill cooldowns. The Glass Conservatory begins on Floor 16. Defeat or victory shows the run score and personal best for the current difficulty. Farther progress earns more points at that difficulty, with speed and health rewarding runs that clear the same number of floors. Previous 15-floor and 10-floor records appear separately when available. **Retry current floor** restores the floor entry at the same difficulty. **Reset to Floor 1** returns to difficulty selection and waits for **Start Game**.

## Develop

Install dependencies with `npm ci` using Node.js 22.18 or later. Run `npm run typecheck`, `npm run build`, and `node --test` after changes. The build writes the checked-in `dist/game.js` bundle used by `index.html`, so rebuild it when source changes. The game remains playable by opening `index.html` directly or serving the repository over HTTP(S).

The game and input state live in `src/game.ts` and `src/input.ts`; encounters and balance live in `src/tower.ts`. `src/main.ts` hosts the game in Phaser, `src/ui.tsx` renders the React interface, and the existing terrain, sprite, and audio code remains in JavaScript.

## Verify changes

Run the development checks above from the repo root. The executable checks cover enemy data, critical damage, scoring, run transitions, the portrait pause, Shield Rush protection, the floating joystick, and input switching. For browser changes, check both direct file launch and HTTP(S), then follow the affected player paths below. Use localhost or GitHub Pages to check that the browser best survives reload. Direct file storage depends on the browser. Record the device, OS, and browser version for physical iPhone checks. Record physical controller results with the model and connection type, and report emulation separately.

| Player path | What to check | Main files |
| --- | --- | --- |
| Open, rotate, and resume | Open in portrait and check the rotate prompt. Turn to landscape and start Floor 1. Rotate mid-fight and check that enemy actions, cooldowns, and scored time pause. Rotate back to resume. Repeat on a clear and result screen and check that an action held through rotation does not select anything. | `index.html`, `style.css`, `src/input.ts`, `src/game.ts`, `test/run.test.js` |
| Fit the game or enter fullscreen | In both landscape orientations on a physical iPhone, check that the arena, HUD, controls, and panels fit inside the visible game frame and clear the safe areas. Enter and exit fullscreen where supported. When fullscreen is unavailable, check the fit with Safari’s controls visible. Open the hosted game from the Home Screen and check rotation, fit, and best-score persistence there. Compare storage with Safari. | `index.html`, `style.css`, `src/game.ts` |
| Place the joystick and attack | Touch two different points on the left half of the arena and check that the joystick centers on each first touch, with movement starting when you drag. Keep dragging past the center of the arena and check that the joystick base stays where you first touched. Move east with one thumb while dragging Shield Rush north with the other. Release outside the button and check that the cast goes north. Repeat while tapping Bellbreaker and holding Attack through the rise and landing. Lift or cancel the movement touch and confirm that movement stops and the joystick disappears. | `index.html`, `style.css`, `src/input.ts`, `test/input.test.js` |
| Switch inputs and cast | Move and attack on keyboard, touch, and a standard controller. Check that the buttons keep their order and their hints follow the last fresh input, including when the mouse hovers or a controller is idle. Disconnect the active controller and check that movement stops and the hints return to keyboard or touch. Check that a quick Shield Rush tap casts, and that release after cancellation by pause, rotation, or controller disconnect cannot cast. Rush a group into Bellbreaker range and use the pair again when ready. Check each cooldown starts on its own cast, agrees with its sweep, and blocks repeat casts until Ready. | `src/ui.tsx`, `style.css`, `src/input.ts`, `src/game.ts`, `test/input.test.js` |
| Tap quickly and pinch to zoom | On a physical phone, double-tap the movement area and rapidly tap Attack and both skills. Check the page does not focus another element or zoom while dodging. Double-tap the text on a clear or result panel, then select an action once. Check that rapid taps do not zoom the page or select a panel action without a fresh press. Check that deliberate pinch zoom works on the panels or outside the gameplay touch zones. | `index.html`, `style.css` |
| Rush through an incoming hit | Check that the preview matches the cast direction and hit lane, including its edges, enemies behind the player, and a wall. Check damage before Shield Rush, protection through the dash and recovery, and normal damage rules after the animation. Check melee, charges, projectiles, and hexes, including near a wall and across hit pause. Check normal damage after retry and reset. | `src/game.ts`, `test/run.test.js` |
| Fight around the arena | Check that boundaries match the visible floor and enemies remain readable against the scenery. Hold movement and Attack into a close target, including a boss and a target against a wall. Check that consecutive hits connect, forward and diagonal targets inside a swing are hit, and targets behind the swing are out of reach. Check that Bellbreaker's ring matches which targets are hit and crits use a larger damage number. | `src/game.ts`, `src/terrain.js`, `src/sprites.js`, `test/run.test.js` |
| Clear and ascend | Each of Floors 1–19 waits for a fresh Continue action. Healing and points settle once. Check the background changes on Floors 6, 11, and 16. Verify both cooldowns reset and Floor 16 begins only after Continue on Floor 15. Floor 20 opens victory. | `src/game.ts`, `src/tower.ts`, `src/terrain.js` |
| Choose difficulty and pause | Select each difficulty by touch, keyboard, and controller without starting the run. Start, pause during an enemy attack, and check that combat and score time freeze. Rotate while paused, then resume without a held input triggering an attack. | `index.html`, `src/input.ts`, `src/game.ts` |
| Dodge and fight bosses | Face a direction, lift the movement thumb, and double-tap the left side. Check that the Paladin Dodges in that direction and is protected during travel. Ordinary repositioning, a drag, or one tap should leave Dodge idle. On a controller, press L3 while moving and while stationary. On Floors 5, 10, 15, and 20, check the boss name, health bar, floor position, hidden enemy count, and phases. Interrupt a heavy charge with basic attacks and compare stagger damage on Hard across phases. Let a charge finish and escape its warning. Check a boss with a healer and confirm summons retreat when it falls. | `src/input.ts`, `src/game.ts`, `src/tower.ts` |
| Compare difficulty and scores | Clear floors on each difficulty and confirm the multiplier and separate 20-floor bests on scored results. Reload over HTTP(S) and verify the best and the separately labeled 15-floor and 10-floor records. | `src/game.ts`, `src/tower.ts` |
| Fall, retry, and reset | Retry restores the floor-entry state, difficulty, and score, including on the new tier. Reset from the toolbar, R, or defeat returns to difficulty selection with the current difficulty selected. Confirm no combat begins until a fresh Start Game action, then verify Floor 1 uses the chosen difficulty. Reload over HTTP(S) and check the best on the next scored result. | `src/game.ts`, `test/run.test.js` |
| Unlock and mute sound | First input starts playback in a fresh browser session. Mute stays in effect after a reload when storage is available. | `src/audio.js`, `src/input.ts`, `src/game.ts` |

The combat rhythm takes inspiration from [Paladin gameplay footage](https://youtu.be/2oFe2mVspUo?t=1762). The enemies, room, artwork, and synthesized sounds are original.
