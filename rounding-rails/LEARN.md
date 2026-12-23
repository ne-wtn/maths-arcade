# Rounding Rails · how it works

**Topic:** Cambridge Stage 4 place value: rounding to the nearest 10, 100 and 1,000; the value of each digit; multiplying and dividing by 10 and 100.

**Play:** you drive a train across three tracks (↑ ↓, or 1 2 3, or click above/below the train). The card at the top shows your cargo number and the question. Each gate has a number on each track; drive through the right one. Wrong gate or a rock = crash (−1 heart), and the right sign lights up green so you see the answer. A streak of right gates pays more coins and speeds the train up a little.

**Levels**
1. Tens Town: nearest 10, with a number line (two tens, the halfway mark and your number).
2. Hundred Hills: nearest 100, number line, first rocks.
3. Thousand Pass: nearest 1,000. The number line only appears after a miss (for the next two gates).
4. Switchback: mixed 10/100/1,000 plus "What is the 7 worth?" gates (place-value labels Th H T O on the first ones).
5. Night Express: at night, faster. Tunnels change the cargo (×10, ÷10, ×100) right before the gate, and there are no hints.

Wrong lanes are always sensible mistakes: the multiple on the other side, or rounding to the wrong place.

**Code:** `src/rails.js` (rounding + level generator, tested) · `src/play.js` (game) · `src/art.js` · `src/main.js`. `?level=3` jumps to a level. Debug: `window.rr.play`.
