// Pogo Canyon: multiples, division and remainders. Pure logic, no Phaser.
//
// A crossing is a number line from 0 to a flag at T over lava. A leg is one
// run of equal bounces. You pick the jump size (from springs), and from level 2
// you also set how many bounces before launching (T ÷ size). Level 4 adds a
// small final hop (the remainder). Level 5 has two legs and giant ×10 springs.
import { makeRng } from '../../shared/rng.js';

export const LEVELS = [
  { id: 1, name: 'Warm Springs', intro: 'Pick a spring that lands on the flag.', crossings: 4, manual: true, timer: 0, music: 'music-1' },
  { id: 2, name: 'Hot Rocks', intro: 'Set your bounces before you go.', crossings: 5, manual: false, timer: 0, music: 'music-1' },
  { id: 3, name: 'Geyser Gully', intro: 'Two springs work. One hits a geyser.', crossings: 5, manual: false, timer: 0, music: 'music-2' },
  { id: 4, name: 'Leftovers', intro: 'Bounces, then a little hop.', crossings: 5, manual: false, timer: 0, music: 'music-2' },
  { id: 5, name: 'Summit Run', intro: 'Giant springs. Rising lava.', crossings: 5, manual: false, timer: 40, music: 'music-boss' },
];

const divides = (s, n) => n % s === 0;

// One leg from `start` to `end` with spring options.
const leg = (start, end, options, extra = {}) => ({ start, end, options, ...extra });

function plainCrossing(rng, sizes, lo, hi, mustFail = true) {
  for (;;) {
    const T = rng.int(lo, hi);
    const ok = sizes.filter((s) => divides(s, T));
    if (!ok.length) continue;
    if (mustFail && ok.length === sizes.length) continue;
    if (ok.every((s) => T / s > 12)) continue; // keep bounce counts sensible
    if (ok.some((s) => T / s < 3)) continue;
    return { T, legs: [leg(0, T, sizes)], geyser: null };
  }
}

// Two sizes divide T; a geyser sits on a multiple of one of them only.
function geyserCrossing(rng, sizes) {
  for (;;) {
    const T = rng.int(30, 90);
    const ok = sizes.filter((s) => divides(s, T) && T / s >= 3 && T / s <= 12);
    if (ok.length < 2) continue;
    const [blocked, safe] = rng.shuffle(ok);
    const spots = [];
    for (let m = blocked; m < T; m += blocked) if (m % safe !== 0) spots.push(m);
    if (!spots.length) continue;
    return { T, legs: [leg(0, T, sizes)], geyser: rng.pick(spots) };
  }
}

function remainderCrossing(rng) {
  const size = rng.int(3, 9);
  const count = rng.int(3, 8);
  const hop = rng.int(1, size - 1);
  const T = size * count + hop;
  return { T, legs: [leg(0, T, [size], { hop: true })], geyser: null };
}

function giantCrossing(rng) {
  const sizes = rng.shuffle([20, 30, 40, 50, 60]).slice(0, 3);
  for (;;) {
    const s = rng.pick(sizes);
    const T = s * rng.int(3, 8);
    if (sizes.every((x) => divides(x, T))) continue;
    return { T, legs: [leg(0, T, sizes)], geyser: null };
  }
}

function twoLegCrossing(rng) {
  const a = rng.int(6, 9), b = rng.int(6, 9);
  const M = a * rng.int(3, 6);
  const T = M + b * rng.int(3, 6);
  const opts = (want) => rng.shuffle([want, ...rng.shuffle([6, 7, 8, 9].filter((x) => x !== want)).slice(0, 2)]);
  return { T, mid: M, legs: [leg(0, M, opts(a)), leg(M, T, opts(b))], geyser: null };
}

export function buildLevel(id, seed = Date.now()) {
  const rng = makeRng(seed * 13 + id * 7);
  const L = LEVELS[id - 1];
  const crossings = [];
  for (let i = 0; i < L.crossings; i++) {
    if (id === 1) crossings.push(plainCrossing(rng, [2, 5, 10], 12, 60));
    if (id === 2) crossings.push(plainCrossing(rng, [3, 4, 6], 12, 60));
    if (id === 3) crossings.push(i % 2 === 0 ? geyserCrossing(rng, rng.shuffle([6, 7, 8, 9]).slice(0, 3)) : plainCrossing(rng, [7, 8, 9], 21, 81));
    if (id === 4) crossings.push(remainderCrossing(rng));
    if (id === 5) crossings.push(i % 2 === 0 ? giantCrossing(rng) : twoLegCrossing(rng));
  }
  return { ...L, crossings };
}

/**
 * Where does a plan land? plan = { size, count, hop }.
 * Returns the list of landing spots and how it ends:
 *   'flag'  – last landing is exactly on the leg's end
 *   'short' – stopped before the end
 *   'over'  – a landing went past the end
 *   'geyser'– a landing hit the geyser
 */
export function simulate(legDef, plan, geyser = null) {
  const spots = [];
  let pos = legDef.start;
  for (let k = 0; k < plan.count; k++) {
    pos += plan.size;
    spots.push(pos);
    if (pos > legDef.end) return { spots, result: 'over' };
    if (pos === geyser) return { spots, result: 'geyser' };
  }
  if (plan.hop) {
    pos += plan.hop;
    spots.push(pos);
    if (pos > legDef.end) return { spots, result: 'over' };
  }
  return { spots, result: pos === legDef.end ? 'flag' : 'short' };
}

// A correct plan for a leg (for hints and tests).
export function solveLeg(legDef, geyser = null) {
  const d = legDef.end - legDef.start;
  for (const size of legDef.options) {
    if (legDef.hop) return { size, count: Math.floor(d / size), hop: d % size };
    if (d % size === 0) {
      const plan = { size, count: d / size, hop: 0 };
      if (simulate(legDef, plan, geyser).result === 'flag') return plan;
    }
  }
  return null;
}
