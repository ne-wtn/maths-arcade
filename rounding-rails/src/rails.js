// Rounding Rails: pure maths and level generation (no Phaser).
import { makeRng } from '../../shared/rng.js';

export const roundTo = (n, p) => Math.floor(n / p + 0.5) * p; // halves round up, as taught
export const fmt = (n) => n.toLocaleString('en-GB');
export const PLACE_NAME = { 10: 'ten', 100: 'hundred', 1000: 'thousand' };

export const LEVELS = [
  { id: 1, name: 'Tens Town', intro: 'Steer to the nearest 10.', speed: 150, gates: 7, rocks: 0, hint: 'always', music: 'music-1' },
  { id: 2, name: 'Hundred Hills', intro: 'Nearest 100 now.', speed: 175, gates: 8, rocks: 1, hint: 'always', music: 'music-1' },
  { id: 3, name: 'Thousand Pass', intro: 'Big numbers. Nearest 1,000.', speed: 195, gates: 9, rocks: 1, hint: 'miss', music: 'music-2' },
  { id: 4, name: 'Switchback', intro: 'Every sign asks something new.', speed: 215, gates: 10, rocks: 2, hint: 'miss', music: 'music-2' },
  { id: 5, name: 'Night Express', intro: 'Tunnels change your cargo!', speed: 235, gates: 10, rocks: 2, hint: 'never', music: 'music-boss' },
];

// Three distinct lane answers for "round n to the nearest p".
export function roundOptions(rng, n, p) {
  const ans = roundTo(n, p);
  const other = ans >= n ? ans - p : ans + p; // the multiple on the other side
  const opts = new Set([ans]);
  if (other >= 0) opts.add(other);
  const wrongPlace = [roundTo(n, p * 10), p > 10 ? roundTo(n, p / 10) : null].filter((v) => v !== null && v !== ans && v > 0);
  for (const v of rng.shuffle(wrongPlace)) if (opts.size < 3) opts.add(v);
  let k = 2;
  while (opts.size < 3) { opts.add(ans + k * p); k++; }
  return { answer: ans, options: rng.shuffle([...opts]) };
}

function roundGate(rng, p, range, { halfway = 0.15 } = {}) {
  let n;
  do {
    n = rng.int(range[0], range[1]);
    if (rng.next() < halfway) n = Math.floor(n / p) * p + p / 2; // exactly halfway: rounds up
  } while (n % p === 0 || n < range[0]);
  const { answer, options } = roundOptions(rng, n, p);
  return { kind: 'round', n, place: p, answer, options };
}

// "What is the 7 worth?" in 4,738 → 700. Only digits that appear once.
function digitGate(rng) {
  for (;;) {
    const n = rng.int(1023, 9876);
    const s = String(n);
    const idx = rng.int(0, 3);
    const d = +s[idx];
    if (d === 0 || s.indexOf(s[idx]) !== s.lastIndexOf(s[idx])) continue;
    const place = 10 ** (3 - idx);
    const answer = d * place;
    const pool = [d, d * 10, d * 100, d * 1000].filter((v) => v !== answer);
    const options = rng.shuffle([answer, ...rng.shuffle(pool).slice(0, 2)]);
    return { kind: 'digit', n, digit: d, digitIndex: idx, answer, options };
  }
}

// Level 5: a tunnel ×10 / ÷10 / ×100 changes the cargo before the gate.
function tunnelGate(rng) {
  const op = rng.pick(['×10', '÷10', '×100', '×10']);
  let base, n;
  if (op === '×10') { base = rng.int(101, 999); n = base * 10; }
  if (op === '×100') { base = rng.int(11, 99); n = base * 100; }
  if (op === '÷10') { base = rng.int(101, 999) * 10; n = base / 10; }
  const choices = op === '÷10' ? [10, 100] : [100, 1000];
  let p = rng.pick(choices);
  if (n % p === 0) p = choices.find((c) => n % c !== 0) || p;
  if (n % p === 0) return tunnelGate(rng);
  const { answer, options } = roundOptions(rng, n, p);
  return { kind: 'round', n, place: p, answer, options, tunnel: { op, base } };
}

export function buildLevel(id, seed = Date.now()) {
  const rng = makeRng(seed * 17 + id * 3);
  const L = LEVELS[id - 1];
  const gates = [];
  for (let i = 0; i < L.gates; i++) {
    if (id === 1) gates.push(roundGate(rng, 10, i < 3 ? [11, 99] : [101, 999]));
    if (id === 2) gates.push(roundGate(rng, 100, i < 3 ? [101, 999] : [1001, 9999]));
    if (id === 3) gates.push(roundGate(rng, 1000, [1001, 9999], { halfway: 0.2 }));
    if (id === 4) {
      const t = i % 3;
      if (t === 2) gates.push(digitGate(rng));
      else gates.push(roundGate(rng, rng.pick([10, 100, 1000]), [1001, 9999]));
    }
    if (id === 5) {
      if (i % 2 === 1) gates.push(tunnelGate(rng));
      else if (i % 4 === 2) gates.push(digitGate(rng));
      else gates.push(roundGate(rng, rng.pick([100, 1000]), [1001, 9999]));
    }
  }
  return { ...L, gates };
}

// The two multiples either side, for the number-line hint.
export const bracket = (n, p) => [Math.floor(n / p) * p, Math.floor(n / p) * p + p];
