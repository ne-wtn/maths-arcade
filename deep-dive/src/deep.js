// Deep Dive Sonar: negative numbers (depth, temperature) and coordinates. Pure logic.
import { makeRng } from '../../shared/rng.js';

export const MAX_DEPTH = 12;          // dive mode: 0 (surface) to −12 m
export const GRID_W = 10, GRID_H = 8; // sonar grid: x 0–10, y 0–8

export const LEVELS = [
  { id: 1, name: 'Shallow Reef', intro: 'Find the depth below sea level.', mode: 'dive', tasks: 5, jellies: 2, air: 0, music: 'music-1' },
  { id: 2, name: 'Cold Layers', intro: 'Down here it gets below zero.', mode: 'temp', tasks: 5, jellies: 3, air: 0, music: 'music-1' },
  { id: 3, name: 'Sonar Grid', intro: 'Across first, then up.', mode: 'grid', tasks: 6, sharks: 0, air: 0, music: 'music-2' },
  { id: 4, name: 'Mirror Reef', intro: 'Every wreck has a reflected twin.', mode: 'grid', tasks: 6, sharks: 1, air: 0, music: 'music-2' },
  { id: 5, name: 'Shark Hunt', intro: 'Sharks patrol. Your air runs low.', mode: 'grid', tasks: 7, sharks: 2, air: 30, music: 'music-boss' },
];

export const fmtInt = (n) => (n < 0 ? `−${-n}` : String(n)); // proper minus sign
export const fmtDeg = (n) => `${fmtInt(n)}°C`;

// ---------- level 1: depths ----------
function depthTasks(rng, count) {
  const tasks = [];
  let at = null;
  for (let i = 0; i < count; i++) {
    let target, text, wrongDir = null;
    if (at === null || rng.next() < 0.25) {
      target = -rng.int(2, MAX_DEPTH - 1);
      text = `Grab the pearl at ${fmtInt(target)} m`;
    } else {
      for (;;) {
        const n = rng.int(2, 7);
        const down = rng.next() < 0.5;
        target = down ? at - n : at + n;
        if (target <= -1 && target >= -(MAX_DEPTH - 1)) {
          text = down ? `Dive ${n} m deeper. Grab that pearl.` : `Rise ${n} m. Grab that pearl.`;
          wrongDir = down ? at + n : at - n;
          break;
        }
      }
    }
    const decoys = new Set();
    if (wrongDir !== null && wrongDir <= -1 && wrongDir >= -(MAX_DEPTH - 1)) decoys.add(wrongDir);
    if (target > 0 || -target > MAX_DEPTH) throw new Error('bad target');
    const near = [target + 1, target - 1, -target > 6 ? target + 3 : target - 3];
    for (const d of rng.shuffle(near)) if (decoys.size < 3 && d <= -1 && d >= -(MAX_DEPTH - 1) && d !== target) decoys.add(d);
    while (decoys.size < 3) {
      const d = -rng.int(1, MAX_DEPTH - 1);
      if (d !== target) decoys.add(d);
    }
    tasks.push({ kind: 'depth', text, target, from: at, choices: rng.shuffle([target, ...decoys]) });
    at = target;
  }
  return tasks;
}

// ---------- level 2: temperature layers ----------
// Six 2-metre layers; the top one is warm and each one down is `step` colder.
export function makeLayers(rng) {
  const step = rng.pick([2, 3]);
  const top = rng.pick(step === 2 ? [4, 6] : [6, 9]);
  return Array.from({ length: 6 }, (_, i) => top - i * step);
}

function tempTasks(rng, count, layers) {
  const tasks = [];
  for (let i = 0; i < count; i++) {
    const kind = i === 0 ? 'abs' : rng.pick(['abs', 'colder', 'colder', 'warmer']);
    let target, text;
    if (kind === 'abs') {
      target = rng.pick(layers.filter((t) => t <= 0 || rng.next() < 0.3));
      text = `Find water at ${fmtDeg(target)}`;
    } else {
      for (;;) {
        const a = rng.int(0, 5), b = rng.int(0, 5);
        if (a === b) continue;
        const from = layers[a], to = layers[b];
        const colder = to < from;
        if ((kind === 'colder') !== colder) continue;
        if (from > 0 && to > 0 && rng.next() < 0.7) continue; // prefer crossing zero
        target = to;
        text = `Probe reads ${fmtDeg(from)}. Find water ${Math.abs(from - to)} degrees ${colder ? 'colder' : 'warmer'}.`;
        break;
      }
    }
    tasks.push({ kind: 'temp', text, target, layer: layers.indexOf(target) });
  }
  return tasks;
}

// ---------- levels 3–5: grid ----------
const inGrid = ([x, y]) => x >= 0 && x <= GRID_W && y >= 0 && y <= GRID_H;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const fmtPt = ([x, y]) => `(${x}, ${y})`;

function point(rng, edge = 1) {
  return [rng.int(edge, GRID_W - edge), rng.int(edge, GRID_H - edge)];
}

function readOptions(rng, p) {
  const opts = [p];
  const swap = [p[1], p[0]];
  if (inGrid(swap) && !same(swap, p)) opts.push(swap);
  const cands = rng.shuffle([[p[0] + 1, p[1]], [p[0], p[1] + 1], [p[0] - 1, p[1]], [p[0], p[1] - 1]]);
  for (const c of cands) if (opts.length < 3 && inGrid(c) && !opts.some((o) => same(o, c))) opts.push(c);
  return rng.shuffle(opts);
}

function gotoTask(rng) {
  let p;
  do p = point(rng); while (p[0] === p[1]);
  return { kind: 'goto', target: p, text: `Go to ${fmtPt(p)}. Drop a beacon.` };
}
function readTask(rng) {
  let p;
  do p = point(rng); while (p[0] === p[1] || !inGrid([p[1], p[0]]));
  return { kind: 'read', target: p, options: readOptions(rng, p), text: 'A wreck on sonar! Where is it?' };
}
export function reflect(p, line) {
  return line.axis === 'x' ? [2 * line.at - p[0], p[1]] : [p[0], 2 * line.at - p[1]];
}
function mirrorTask(rng) {
  for (;;) {
    const axis = rng.pick(['x', 'y']);
    const at = axis === 'x' ? rng.int(3, 7) : rng.int(2, 6);
    const p = point(rng, 0);
    const q = reflect(p, { axis, at });
    if (!inGrid(q) || same(p, q)) continue;
    if (Math.abs((axis === 'x' ? p[0] : p[1]) - at) < 1) continue;
    return { kind: 'mirror', line: { axis, at }, known: p, target: q, text: `Wreck at ${fmtPt(p)}. Its twin is reflected in the line. Go there.` };
  }
}

export function buildLevel(id, seed = Date.now()) {
  const rng = makeRng(seed * 19 + id * 5);
  const L = LEVELS[id - 1];
  let tasks = [], layers = null;
  if (id === 1) tasks = depthTasks(rng, L.tasks);
  if (id === 2) { layers = makeLayers(rng); tasks = tempTasks(rng, L.tasks, layers); }
  if (id === 3) tasks = Array.from({ length: L.tasks }, (_, i) => (i % 2 ? readTask(rng) : gotoTask(rng)));
  if (id === 4) tasks = Array.from({ length: L.tasks }, (_, i) => (i % 3 === 2 ? readTask(rng) : mirrorTask(rng)));
  if (id === 5) tasks = Array.from({ length: L.tasks }, (_, i) => [gotoTask, mirrorTask, readTask][i % 3](rng));
  return { ...L, tasks, layers };
}

// Shark patrol: moves along a row or column, bouncing at the edges.
export function sharkStep(s) {
  const lim = s.axis === 'x' ? GRID_W : GRID_H;
  let v = s.pos + s.dir;
  let dir = s.dir;
  if (v < 0 || v > lim) { dir = -dir; v = s.pos + dir; }
  return { ...s, pos: v, dir };
}
export const sharkPoint = (s) => (s.axis === 'x' ? [s.pos, s.line] : [s.line, s.pos]);
