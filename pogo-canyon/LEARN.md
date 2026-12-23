# Pogo Canyon · how it works

**Topic:** Cambridge Stage 4 multiplication and division: times tables to 10 × 10, multiples, division with remainders, multiplying multiples of 10.

**Play:** a kid on a pogo stick crosses a lava canyon drawn as a number line from 0 to the flag. You pick a spring (the jump size). Every bounce adds that much, and a stone rises wherever you land, labelled with the running total (skip counting). The equation builds live at the bottom: 7 × 3 = 21.

**Levels**
1. Warm Springs: springs 2, 5, 10. Bounce by hand with Space, one bounce at a time. Stop on a stone too long and it crumbles.
2. Hot Rocks: springs 3, 4, 6. Set the number of bounces before you go (flag ÷ spring).
3. Geyser Gully: springs from 6–9. Often two springs both reach the flag, but a geyser sits on a multiple of one of them, so check which multiples it hits.
4. Leftovers: one fixed spring. Set bounces and a small final hop (45 = 7 × 6 + 3).
5. Summit Run: giant ×10 springs (20–60) and two-leg crossings via an island, while the lava rises (40 s per crossing).

Wrong plan → too short (the stone crumbles), too far (lava), or geyser: −1 heart, then try the same crossing again. Two misses on a crossing (levels 1–4) → glowing marks show one way across.

**Code:** `src/canyon.js` (crossings + simulate/solve, tested) · `src/play.js` · `src/art.js` · `src/main.js`. `?level=4` jumps to a level; debug `window.pc.play`.
