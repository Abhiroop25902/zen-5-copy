# Next session

1. **Make Dodge look and feel like a Zenonia 5 dash (not a jump).** Directional Dodge on the fixed joystick is now live (`1170455`), but Dodge currently freezes the character in an upright standing pose (`src/game.ts`, `src/sprites.js`) and translates linearly with no VFX/SFX, making it read like a jump or pop. Study *Zenonia 5* dash footage ([Paladin gameplay reference](https://youtu.be/2oFe2mVspUo?t=1762)) so Dodge reads as a grounded, high-speed dash:
   - **Grounded dash pose**: Pass Dodge state/progress into `drawPlayer()` (`src/sprites.js`) so the character leans low into the dash direction with trailing shield/weapon posture and a stretched ground shadow (no vertical jump lift).
   - **Afterimages & ground VFX**: Spawn 2–3 fading translucent afterimage silhouettes along the dash path, a brief ground dust puff on takeoff, and crisp directional speed streaks (`src/game.ts`, respecting `prefers-reduced-motion`).
   - **Burst-to-settle motion curve**: Use an eased velocity curve (snappy launch, quick deceleration into landing) while preserving total distance, wall collision, and the exact protected i-frame window (`src/game.ts`, `src/tower.ts`).
   - **Dash audio cue**: Add a short, crisp dash whoosh sound cue (`src/audio.js`).
2. **Add dash attacks at Dodge landing.** A fresh Attack press as Dodge starts or during travel queues one hit in the Dodge direction. The hit comes out at the end of Dodge, after its protected movement. Paladin uses a short melee sweep and Wizard fires a quick bolt. [Hades dash-strike gameplay tutorial](https://www.youtube.com/watch?v=cpnOOhSftGc&t=353s)
3. **Show the shield that pushes during Shield Rush.** Add a large forward shield aura that moves with the Paladin and shows the same contact width as the push. Foes it catches stay ahead of the shield through the charge. Check walls, armored charges, and enemies near the edge. [Hades Aegis gameplay](https://www.youtube.com/watch?v=xzs2P22S7wQ&t=26s)
4. **Add the Wizard as the next playable class.** The proposed pair is **Frost Seal**, a ground burst that briefly slows ordinary enemies, and **Cinder Thread**, an aimed series of ranged hits. The roles draw on Mental Break and Mana Drain. Make both classes available for playtesting and keep a separate personal best for each class and difficulty. [Zenonia 5 boss guide](https://gamelytic.com/zenonia-5-complete-boss-walkthrough/)
5. **Extend the tower to Floor 25 in the same phase.** Plan four encounters and a phased boss in a fifth arena. Floor 20 becomes a clear with Continue and Floor 25 becomes the new victory. Keep the previous 20-floor Paladin records and balance the new floors for both classes.
6. **Add more enemy visual variety.** Many of the 15 enemy types currently reuse the same base silhouettes (`drawSpitter`, `drawHexer`, `drawArmoredFoe`, and `shade`/`runner` in `src/sprites.js`, `src/tower.ts`), making them look too similar during combat. Give enemy types and bosses distinct silhouettes, proportions, animations, and color accents so each creature reads clearly at a glance.
7. **Overhaul sound design so effects feel less mechanical.** The current Web Audio effects (`src/audio.js`) sound mechanical/synthetic. Rework the synthesis for combat hits, swings, dashes, skills, enemy tells, and floor cues so they feel more organic, textured, and weighty (richer harmonic layering, per-hit pitch/timbre variation, fuller transient shaping, and less sterile pure sine sweeps).
8. **Auto-target closest foe or reshape close-range Paladin attack hitbox.** Basic attacks currently use a conical hitbox (`inCone` in `src/game.ts`, with only a `distance < 8` point-blank fallback) and `startAttack()` snaps swings to 4 cardinal directions, which still causes misses when combo forward-advance puts the Paladin very close to or slightly past an enemy. Evaluate either auto-turning attacks toward the closest in-range enemy or switching the melee hitbox to a forward rectangle/capsule with generous close-body overlap (or combining soft closest-target facing with a forgiving close-range sweep), while preserving intentional turn-away behavior.

# 20-floor update playtest notes

Phone playtest follow-ups for the [deployed migration and combat update](https://github.com/Abhiroop25902/zen-5-copy/commit/e8829861f651c70f66ce70e8699a175f57b6ab55).

1. **Aim Shield Rush from its button.** On touch, press and hold Shield Rush, drag that same thumb to aim the lane, then release to cast in the indicated direction. Keep the movement joystick independent. For example, walking east with the left thumb while aiming north with the right thumb should cast north. Check two-thumb play and release outside the button on a phone. [Mobile Legends gameplay reference at 1:38](https://www.youtube.com/watch?v=whyCcAcdnCk&t=98s)
2. **Match the skill cooldowns.** Give Shield Rush and Bellbreaker the same cooldown length so they can be used together on a repeatable cadence. Choose the shared duration during playtesting and try rushing enemies into Bellbreaker range, then chaining the two skills again when they are ready.
3. **Keep basic combos on the enemy.** Reproduce the case where the first hit deals damage, then the Paladin passes the enemy and the follow-up hits miss. Fix the interaction between player advance and enemy displacement so a close target that stays within reach can take successive hits. Check while holding movement and Attack together, including against bosses and at a wall.
4. **Check the forward attack cone.** Reproduce misses against enemies that appear to be directly in front of the Paladin. Compare the visible swing with the hit area and try a wider cone. Check close and diagonal targets as well as the edges of the cone.
5. **Ask for difficulty after Reset.** Return to the difficulty selector when the player chooses Reset to Floor 1, and wait for Start Game before beginning a new run on the chosen difficulty. Retry Current Floor continues the existing run at its current difficulty.

# Earlier next-session notes

1. **Shield Rush area of effect.** Update the area covered by Shield Rush so its hits feel right.
2. **Skill cooldowns.** Increase the cooldowns for both skills to make skill combinations more valuable. Decide the timings during the next session.
3. **Boss health.** Increase boss health. On Hard, staggering a boss currently makes it too easy to defeat quickly.
4. **Boss status text.** Stop explicitly displaying the “Desperate” state during boss fights.
5. **Joystick Dodge.** Fix double-tapping the joystick to dash sometimes focusing a page element and zooming the page.
6. **Attack combo and knockback.** The character moves forward after the first hit while the enemy stays in place, causing the next attack to miss. Consider basic-attack knockback as a fix, with a little more knockback on the final attack.
7. **Player health bar.** Consider integrating the health bar into the game window, inspired by its placement in Zenonia 5.
8. **Boss fight HUD.** Show the boss name and health bar at the top, move the floor number to the top right, and hide the remaining-enemies count during boss fights.
9. **Floors 16–20.** Plan the next five floors and their encounters.
10. controller -> how to dash -> maybe my pressing LT?
11. also chrome has lag why?
12. plan bigger arena, and less bg sprites
13. no need to explicitly mention "CRIT", maybe bigger number? check zenonia
14. attacks are too focused on atk direction, maybe increasing width?
15. aoe skill does not match the aoe attack radius
16. maybe consider phaser, ts, react tech stack future sessions will have easier time developing stuffs
17. with phaser, ts, react -> consider using learnigs from https://ai.engineer/code/2026/talks/lauren-tan into the mix as well



- double tap dash is confusing and does not work sometimes, maybe simplify it to double tap to dash in player direction rather than double tap with direction

# Current release and future roadmap

The Briar Stair expands the tower to 15 floors with three difficulty levels, three themed arenas, bosses on Floors 5, 10, and 15, and scored floor retries. Continue resets skill cooldowns. The earlier sections below preserve the previous milestone and session notes.

- Add a second playable class alongside the Paladin, with its role, equipment, and score treatment decided during that milestone.
- Expand to 100 floors across 20 five-floor tiers, ending in an obsidian hell arena on Floors 96–100 and a demon incarnate guarding Floor 100. Grow boss mechanics and arena hazards along the way.
- Add backend saves for run progression and recovery across sessions and devices. Design identity and save checkpoints with that work.
- Add verified online leaderboards with separate Easy, Medium, and Hard boards and scoring-rule versions.
- Design the gear and inventory milestone described below.

# Previous session notes

1. **Fix zoom during two-thumb combat.** Page zoom still occurs on a touchscreen when the player holds the floating joystick to move and repeatedly taps Attack with the other thumb. Reproduce that sequence on a physical phone and verify the viewport scale stays steady while movement and attacks register.
2. **Swap the touch skill buttons.** Exchange the positions of Shield Rush (dash) and Bellbreaker (area attack) in the touch layout so Shield Rush sits next to Attack. Each button should display its own cooldown after the swap.
3. **Show Xbox and PS5 button prompts.** Use Xbox button letters for Xbox controllers and PlayStation button symbols for PS5 controllers. Match each hint to the actual button for Attack, Shield Rush, and Bellbreaker, and verify the prompts with both controller types.

# Future plans

1. Add random gear choices before Continue on eligible floor clears. Let the player compare, equip, or store the chosen item in an inventory. Decide how equipment persists across runs when that feature is designed.
2. Add backend storage for verified personal bests and a leaderboard. Rank runs by scoring rules version so changes such as gear balance can be introduced without mixing different run rules.
3. Fix the iPhone fullscreen experience. Check support on a physical iPhone and use the Fullscreen API where available. When fullscreen is unavailable, fit the landscape game within the available viewport and safe areas. Test the rotate prompt in portrait, gameplay in landscape, and whether the Home Screen app shares the browser's saved best score. [WebKit fullscreen issue](https://bugs.webkit.org/show_bug.cgi?id=206854) · [WebKit Home Screen web apps](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/#every-site-can-be-a-web-app-on-ios-and-ipados)
4. Replace the mobile attack button with a large circular button near the lower right. Use an original design inspired by the familiar action-button placement in Zenonia 5. Keep its touch target usable while moving the joystick with another finger, and preserve keyboard and controller attack controls. [Zenonia 5 review](https://www.hardcoredroid.com/zenonia-5-review/)
5. Place two smaller circular skill buttons along the bottom near Attack. Show each skill's cooldown as a clock-like radial sweep, driven by the actual cooldown, with clear ready and unavailable states and accessible remaining-time text. Preserve independent taps, keyboard controls, and controller bindings. Zenonia 5 references show a large attack button and smaller skill shortcuts; the exact direction of its cooldown sweep still needs verification. [Zenonia 5 review](https://www.droidgamers.com/reviews/zenonia-5-review-pretty-cute-but-pretty-challenging-as-well/)
6. Give Shield Rush invincibility from activation through the full animation, including recovery and its final simulation update. Route melee attacks, charges, projectiles, and ground effects through the same damage rule. Check damage before, during, and after Rush, including at a wall and across hit pauses, retry, and reset. Keep the existing post-hit immunity behavior separate.
7. Make play landscape-only. Show “Rotate your screen to play” in portrait. In landscape, put all game UI inside the visible game area, including health, floor progress, tools, joystick, attack and skill controls, notices, and clear and result panels. Keep the arena, touch targets, and safe areas usable within that frame.

## Architecture and verification

The existing JavaScript, Canvas, and Web Audio architecture can support these changes. Keep the game loop responsible for combat and cooldown state, have the UI display that state, and use the existing shared player damage handling for dash invincibility. A Home Screen web app may require a manifest and related metadata; check the current browser behavior before choosing its setup.

When implementing, run `node --test` and verify the affected paths in a browser. Check circular cooldown progress and readiness, simultaneous joystick and attack input, dash immunity against every attack type, and clear/retry/reset. On a physical iPhone, check the portrait prompt, landscape layout, rotation during a run, and fullscreen fallback. Record which device and browser were tested.

## First milestone — mobile play and Shield Rush

Implement items 3–7 together. Players can use the landscape layout and touch controls, rotate out of a run and resume it, and rely on Shield Rush protection through recovery.

1. **Shield Rush.** Protect the player for the full skill animation, including recovery. Use the shared damage gate in [game.js](src/game.js), which already covers melee, charges, projectiles, and hexes. Clear the Rush attack after enemies and projectiles resolve on its last simulation update. Normal damage rules resume on the next update. Extend the [run tests](test/run.test.js) to check all damage sources, hits during recovery and on the final update, damage before and after Rush, wall contact, hit pause, retry, and reset.
2. **Landscape game frame and touch controls.** In [index.html](index.html) and [style.css](style.css), use one landscape frame for the arena, HUD, tools, controls, notices, and clear and result panels. Place controls at the frame edges where they leave room to see enemies and attack cues. Use a large original circular Attack button and two smaller skill buttons, keeping the existing [input bindings](src/input.js) and independent pointer capture. Draw each cooldown sweep from the game's remaining time divided by the configured cooldown. Show Ready or remaining time in accessible text.
3. **Rotate prompt.** In portrait, show the prompt in place of the interactive game and suspend keyboard, touch, and controller actions. Pause [game.js](src/game.js) before it reads input or advances combat, cooldowns, or scored time. Clear held inputs and the frame timestamp both ways. Returning to landscape restores the same fight, clear screen, or result screen and returns focus to the game. Test opening in portrait, keeping the phone in portrait during a scored run, and rotating back while holding Continue or a result action. The score clock must exclude the pause, and each action must require a fresh press.
4. **iPhone display and browser checks.** Fit the frame to the available viewport and safe areas, and offer native fullscreen where the game element supports it. Test the existing hosted link as a Home Screen web app before adding install metadata. Safari 26 supports opening ordinary sites as Home Screen web apps. Check best-score storage separately in the browser and the installed app. [WebKit fullscreen issue](https://bugs.webkit.org/show_bug.cgi?id=206854) · [Safari 26 web apps](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/#every-site-can-be-a-web-app-on-ios-and-ipados) · [Web app storage](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/#login-cookies)

### Verification

- Run `node --test` with repeatable coverage for Rush immunity and orientation pause. Update the affected [README player paths](README.md#verify-changes).
- Check Attack taps and holds, both skills while holding the joystick, cooldown readiness, pointer cancellation, and keyboard and controller bindings. Play through clear, Continue, defeat or victory, Practice retry where available, and reset. Clear should settle once and require a fresh Continue. Practice retry should restore floor entry and preserve the best score.
- Launch `index.html` directly and over HTTP(S). Check score persistence over HTTP(S) and the supported fullscreen enter and exit path. On a physical iPhone, check the portrait prompt, rotation during play and on menus, landscape safe areas, two-finger input, and the Home Screen layout and score storage. Record device and browser versions and report physical phone and controller results separately from emulation.

## Later milestones

- **Gear.** Propose run-only gear for the first version. Offer one set of choices on an eligible clear after healing and points settle. Let the player compare items and equip or store their pick, then require a fresh Continue. Save the loadout and inventory at the next floor's entry so Practice retry can restore them. Test that the reward settles once and that reset starts a fresh run. Revisit eligible floors, whether players can skip, and whether gear carries across runs when this milestone starts.
- **Verified scores.** Keep GitHub Pages as the client and use a separate service to verify runs and store personal bests and leaderboard entries by rules version. The current score is local and uses frame timing. Revisit the verification model, run clock, player identity, and first ranked ruleset when this milestone starts. Require repeatable results for the same run and rules. Cover Practice exclusion and separate rankings when Shield Rush or gear rules change.
