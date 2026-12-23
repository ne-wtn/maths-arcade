# Maths Arcade · Cambridge Stage 4

Five 2D maths games (Phaser 3 + Vite). One folder per game; `shared/` holds UI, save and random helpers; `public/` holds baked sprites, sounds and music.

| Game | Topic | Run |
|---|---|---|
| Plank Runner | Fractions | `npm run plank` |
| Rounding Rails | Place value, rounding | `npm run rails` |
| Pogo Canyon | Multiplication, division | `npm run pogo` |
| Deep Dive Sonar | Negatives, coordinates | `npm run dive` |
| Garden Blocks | Area, perimeter | `npm run garden` |

`npm run dev` opens the launcher · `npm test` · `npm run build` · `npm run bake` (needs a dev server on port 5199 and playwright-core) turns the 3D models in `tools/bake/models` into sprite strips.

Play online: https://ne-wtn.github.io/maths-arcade/ (published from `main` by GitHub Actions).

Plank Runner's sprites are baked from 3D models by [Polyfork](https://polyfork.dev) (CC BY 4.0). Sounds and music are CC0; see each game's `CREDITS.md`.
