# Moss & Mace

An offline Paladin combat prototype inspired by the overhead melee in *Zenonia 5*. The Paladin starts on the court ready to move. Clear three waves of Shades, dark creatures that may approach directly or circle before a quick bite or a longer lunge. Both attacks mark their reach on the floor as they wind up.

## Run in Chrome

Open [index.html](index.html) in Chrome. On a Mac, press **⌘O** in Chrome and select `index.html` in the `zenonia_5` folder, or drag the file into a Chrome tab. The page runs directly from the folder. HTML, CSS, JavaScript, Canvas 2D, and Web Audio provide the entire runtime.

| Action | Control |
| --- | --- |
| Move | **W A S D** or **arrow keys** |
| Attack | **J** or **Space** |
| Restart | **R** or **Restart trial** |
| Toggle sound | **M** or the sound button |
| Fullscreen | Fullscreen button. Press **Esc** or use the in-game exit button to return. |

Touch layouts also show a movement pad and attack button. Tap in rhythm or hold attack to chain three grounded swings into a rising strike and a stronger landing strike. Once the rise starts, the landing follows in the same direction even if you release attack. Getting hit can interrupt the sequence and triggers a shield brace, skid, and recovery.

## Gameplay reference and approximations

- **Character style and movement.** The guide shows a smoothly shaded, rounded Paladin. In the early playthrough, the Paladin uses short alternating steps, a subtle body bob, and a shield held close while moving diagonally. The prototype uses original gradient-shaded 2D Canvas art, articulated poses, eight keyboard directions, and a fixed overhead court. The footage establishes the visible style, while the original rendering technique remains unclear. [Paladin guide at 0:10](https://youtu.be/NFnUk_dHpB0?t=10) · [Early movement at 9:57](https://youtu.be/2oFe2mVspUo?t=597)
- **Attack order and timing.** Three grounded strikes lead into a rising blow and a separate descending impact. Fresh contacts appear around 10:04.70, 10:04.99, 10:05.37, 10:05.75, and 10:05.94. A single-target repeat around 10:17.84–10:19.11 shows the same order. The Tania fight gives a second view of the rise and landing. The footage leaves the internal damage checks and reset rules uncertain. [Stairs sequence](https://youtu.be/2oFe2mVspUo?t=604) · [Single-target repeat](https://youtu.be/2oFe2mVspUo?t=617) · [Tania fight](https://youtu.be/EzRFwN2oSSM?t=93)
- **Prototype combat.** Three swings deal 8, 9, and 10 damage, followed by 16 on the rise and 22 on the landing. The fourth attack input commits to both finisher phases, each with its own hit check. Simulated contact-to-contact timing from the first hit to the fifth was about 1.25 seconds. Input buffering, hit areas, damage, and recovery are tuned for this arena.
- **Sound.** The mixed soundtrack around 10:17.7–10:19.5 shows short mid- and high-frequency accents, with a stronger, longer final tail. The prototype generates original airy swishes, a bright strike tick over a short thump, and stronger rising and landing cues. Hurt, Shade windups, bites, lunges, and defeats have distinct generated effects. The music and enemy sounds overlap in the reference, so the exact individual effects and levels remain approximate. [Audio reference](https://youtu.be/2oFe2mVspUo?t=617)

The Shades, court, and all artwork and audio are original. Turn on sound with the in-game button to hear the effects.
