# Plank Runner · how it works

**Topic:** Cambridge Primary Maths Stage 4 fractions: adding fractions with the same denominator, equivalent fractions, subtraction from a whole, fractions of an amount.

**Play:** run across rooftops. Each gap has a sign (its length as a fraction of one whole plank). Collect planks, then lay them (E) until they fill the gap **exactly**. Every plank and gap is drawn to scale (1 whole = 300 px), so the size you see is the size you add.
- Too long → the plank snaps (−1 heart, plank comes back).
- Too short → you fall through the hole when you walk on (−1 heart).
- R takes the last plank back for free, so you can experiment.
- You can't jump a gap: a girder hangs over every one.
- Two mistakes on a gap → the drone shows a measuring tape over it.

**Levels**
1. Quarter Mile — quarters, tape with numbers, planks show their slices.
2. Odd Slices — thirds, sixths, eighths; tape ticks only; some planks on crates.
3. Same Size — gap in simplest form (1/2), planks in other names (2/4, 3/6, 2/8 + 1/4). No tape.
4. Toll Bots — gaps plus toll gates: "2/5 of 10" with ↑/↓ and Space. The coin groups show at first.
5. Meltdown — a collapsing wall chases you; gaps with a metal stub already in place (7/8 gap, 3/8 stub → need 4/8); harder tolls with groups only as a hint.

**Code**
- `src/fractions.js` exact fraction maths · `src/levels.js` level generator (pure, tested) · `src/play.js` the game scene · `src/art.js` drawn textures · `src/main.js` boot, title, level select.
- Tests: `npm test` (every level × 300 seeds is solvable, wide enough to fall through, fits the 5-slot bag).
- Debug: `?level=3` in the URL jumps to a level; `window.pr.play.state()` / `.solve()` / `.lay()`.
