# Plank Runner · credits

## Sounds (all CC0, public domain)
From **The Essential Retro Video Game Sound Effects Collection [512 sounds]** by Juhani Junkala (SubspaceAudio)
https://opengameart.org/content/512-sound-effects-8-bit-style

| In game | File in `public/sfx` | Original file |
|---|---|---|
| Jump | jump.wav | Movement/Jumping and Landing/sfx_movement_jump9.wav |
| Land | land.wav | Movement/Jumping and Landing/sfx_movement_jump9_landing.wav |
| Pick up a plank | pickup.wav | General Sounds/Interactions/sfx_sounds_interaction5.wav |
| Lay a plank | place.wav | General Sounds/Impacts/sfx_sounds_impact3.wav |
| Gap bridged / toll paid | correct.wav | General Sounds/Positive Sounds/sfx_sounds_powerup4.wav |
| Plank too long, snaps | snap.wav | Explosions/Shortest/sfx_exp_shortest_soft2.wav |
| Wrong toll | error.wav | General Sounds/Negative Sounds/sfx_sounds_error5.wav |
| Fall | fall.wav | Movement/Falling Sounds/sfx_sounds_falling3.wav |
| Coin | coin.wav | General Sounds/Coins/sfx_coin_double1.wav |
| Level complete | fanfare.wav | General Sounds/Fanfares/sfx_sounds_fanfare1.wav |

From **UI SFX Set** by Kenney (www.kenney.nl): https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks
- click.wav ← click3.wav (buttons, switching planks, the toll dial)

## Music (CC0)
**Chiptune Adventures** by Juhani Junkala: https://opengameart.org/content/4-chiptunes-adventure
- menu.ogg ← "4. Stage Select" (title and level select)
- stage1.ogg ← "1. Stage 1" (levels 1–3)
- stage2.ogg ← "2. Stage 2" (levels 4–5)

## Art
- Hero, drone, crate and cone: the user's own 3D models (polyfork catalogue, from maths-worlds), baked into 2D sprite strips by `npm run bake`.
- Everything else (city, planks, coins, signs, girders) is drawn in code (`src/art.js`).
- Fonts: Titan One and Nunito (SIL OFL) via @fontsource.
