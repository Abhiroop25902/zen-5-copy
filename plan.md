# About this project

This project was built entirely using Skydive as a test of its capabilities. Skydive operated the Codex development session and set up the GitHub push and GitHub Pages, handling the project end to end while I watched and refined it. It watched Zenonia 5 videos and adjusted their playback speed to study the game's animation style and voices, aiming to make both similar to the original game.

# Current release and future roadmap

The Briar Stair expands the tower to 15 floors with three difficulty levels, three themed arenas, bosses on Floors 5, 10, and 15, and scored floor retries. Continue resets skill cooldowns. The earlier sections below preserve the previous milestone and session notes.

- Add a second playable class alongside the Paladin, with its role, equipment, and score treatment decided during that milestone.
- Expand to 100 floors across 20 five-floor tiers, ending in an obsidian hell arena on Floors 96–100 and a demon incarnate guarding Floor 100. Grow boss mechanics and arena hazards along the way.
- Add backend saves for run progression and recovery across sessions and devices. Design identity and save checkpoints with that work.
- Add verified online leaderboards with separate Easy, Medium, and Hard boards and scoring-rule versions.
- Design the gear and inventory milestone described below.

# Next session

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
