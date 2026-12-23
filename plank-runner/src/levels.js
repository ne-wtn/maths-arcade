// Level generation for Plank Runner. Pure: no Phaser, so it runs under node --test.
// A level is a list of steps: plank gaps to bridge and toll gates to pay.
import { makeRng } from '../../shared/rng.js';
import { frac, sub, value, eq, simplify, sum } from './fractions.js';

export const UNIT = 300;        // pixels in one whole plank
export const MIN_HOLE = 0.3;    // smallest open hole (as a fraction of a plank) — too small to fall through otherwise
export const BAG_SIZE = 5;

export const LEVELS = [
  { id: 1, name: 'Quarter Mile', intro: 'Fill each gap exactly.', ruler: 'numbers', collapse: 0, high: 0, hearts: 3 },
  { id: 2, name: 'Odd Slices', intro: 'Thirds, sixths, eighths.', ruler: 'ticks', collapse: 0, high: 0.3, hearts: 3 },
  { id: 3, name: 'Same Size', intro: '2/4 fits a 1/2 gap.', ruler: 'none', collapse: 0, high: 0.4, hearts: 3 },
  { id: 4, name: 'Toll Bots', intro: 'Pay the bots their share.', ruler: 'none', collapse: 0, high: 0.5, hearts: 3 },
  { id: 5, name: 'Meltdown', intro: 'The roofs are falling. Run!', ruler: 'none', collapse: 30, high: 0.5, hearts: 3 },
];

// Split n into `parts` positive whole numbers (random), each no bigger than max.
function split(rng, n, parts, max = n) {
  parts = Math.max(1, Math.min(parts, n));
  for (let tries = 0; tries < 50; tries++) {
    const cuts = new Set();
    while (cuts.size < parts - 1) cuts.add(rng.int(1, n - 1));
    const pts = [0, ...[...cuts].sort((a, b) => a - b), n];
    const out = pts.slice(1).map((p, i) => p - pts[i]);
    if (out.every((x) => x <= max)) return out;
  }
  return Array.from({ length: n }, () => 1);
}

const notIn = (list, f) => !list.some((x) => x.n === f.n && x.d === f.d);

// Same denominator: "5/8 gap, planks 2/8 + 3/8". Optional stub already in place.
function sameDenGap(rng, dens, { stub = false, decoys = 1 } = {}) {
  for (;;) {
    const d = rng.pick(dens);
    const n = rng.int(Math.max(2, Math.ceil(MIN_HOLE * d)), d === 4 ? 4 : d - 1);
    let s = 0;
    if (stub) s = rng.int(1, n - 1);
    const need = n - s;
    if (need / d < MIN_HOLE) continue;
    const parts = split(rng, need, need >= 3 ? rng.int(2, 3) : need, d === 4 ? 3 : d);
    const planks = parts.map((p) => frac(p, d));
    const dec = [];
    while (dec.length < decoys) {
      const f = frac(rng.int(1, Math.max(1, Math.min(d - 1, need))), d);
      if (notIn(dec, f)) dec.push(f);
      else if (d < 4) dec.push(frac(rng.int(1, d - 1), d));
    }
    return makeGap(frac(n, d), s ? frac(s, d) : null, planks, dec, `${n}/${d}`);
  }
}

// Equivalence: gap written in simplest form, planks in a bigger denominator.
const EQUIV = [
  { t: frac(1, 2), dens: [4, 6, 8] },
  { t: frac(1, 3), dens: [6] },
  { t: frac(2, 3), dens: [6] },
  { t: frac(3, 4), dens: [8] },
  { t: frac(1, 1), dens: [2, 3, 4] },
  { t: frac(1, 2), dens: [4, 8] },
];
function equivGap(rng, { decoys = 2 } = {}) {
  const { t, dens } = rng.pick(EQUIV);
  const D = rng.pick(dens);
  const m = (t.n * D) / t.d;
  const parts = m >= 2 && rng.next() < 0.6 ? split(rng, m, 2) : [m];
  // Sometimes write one part more simply (2/8 → 1/4), so mixed names still add up.
  const planks = parts.map((p) => (rng.next() < 0.35 ? simplify(frac(p, D)) : frac(p, D)));
  const dec = [];
  const tryAdd = (f) => {
    if (f.n > 0 && f.n < f.d * 1 + 1 && !eq(f, t) && notIn(dec, f) && dec.length < decoys) dec.push(f);
  };
  tryAdd(frac(t.n, D));              // same top, wrong bottom: the classic slip
  tryAdd(frac(Math.max(1, m - 1), D)); // one slice short
  tryAdd(frac(m + 1, D));
  tryAdd(frac(1, D));
  const text = t.n === t.d ? '1' : `${t.n}/${t.d}`;
  return makeGap(t, null, planks, dec, text);
}

function makeGap(total, stub, planks, decoys, text) {
  const needed = stub ? sub(total, stub) : simplify(total);
  return { kind: 'gap', total, stub, needed, planks, decoys, text };
}

// Toll gate: "Pay 3/4 of 12".
function gate(rng, hard = false) {
  const d = rng.pick(hard ? [3, 4, 5, 10] : [2, 3, 4, 5]);
  const n = rng.int(1, d - 1);
  const k = rng.int(hard ? 3 : 2, hard ? 8 : 6);
  return { kind: 'gate', n, d, whole: d * k, answer: n * k };
}

export function buildLevel(id, seed = Date.now()) {
  const rng = makeRng(seed * 31 + id);
  const L = LEVELS[id - 1];
  let steps = [];
  if (id === 1) steps = [0, 1, 2].map(() => sameDenGap(rng, [4], { decoys: 1 }));
  if (id === 2) steps = [0, 1, 2, 3].map(() => sameDenGap(rng, [3, 6, 8], { decoys: 2 }));
  if (id === 3) steps = [0, 1, 2, 3].map(() => equivGap(rng));
  if (id === 4) steps = [equivGap(rng), gate(rng), sameDenGap(rng, [6, 8], { decoys: 2 }), gate(rng, true), equivGap(rng)];
  if (id === 5)
    steps = [
      sameDenGap(rng, [6, 8], { stub: true, decoys: 2 }),
      equivGap(rng),
      gate(rng, true),
      sameDenGap(rng, [3, 6, 8], { stub: true, decoys: 2 }),
      equivGap(rng),
      sameDenGap(rng, [8], { stub: true, decoys: 2 }),
    ];
  return { ...L, steps };
}

// Checks used by tests and by the game when a plank is laid.
export const bridgeState = (gap, laid) => {
  const c = sum(laid);
  const diff = value(c) - value(gap.needed);
  if (Math.abs(diff) < 1e-9) return 'exact';
  return diff > 0 ? 'over' : 'short';
};
