// Garden Blocks: area and perimeter on a square grid. Pure logic, no Phaser.
import { makeRng } from '../../shared/rng.js';

export const COLS = 12, ROWS = 8;

export const LEVELS = [
  { id: 1, name: 'Seed Plot', intro: 'Count the squares. That’s the area.', tasks: 4, rocks: 0, timer: 0, music: 'music-1' },
  { id: 2, name: 'Neat Rows', intro: 'Rectangles: rows × columns.', tasks: 4, rocks: 0, timer: 0, music: 'music-1' },
  { id: 3, name: 'Fence It', intro: 'Perimeter is the fence around it.', tasks: 4, rocks: 0, timer: 0, music: 'music-2' },
  { id: 4, name: 'Odd Shapes', intro: 'Any shape. Hit both numbers.', tasks: 4, rocks: 4, timer: 0, music: 'music-2' },
  { id: 5, name: 'Rush Hour', intro: 'Rocks, odd pieces, and the clock.', tasks: 5, rocks: 7, timer: 50, music: 'music-boss' },
];

export const key = (x, y) => `${x},${y}`;
export const parse = (k) => k.split(',').map(Number);

export function area(cells) { return cells.size; }

export function perimeter(cells) {
  let p = 0;
  for (const k of cells) {
    const [x, y] = parse(k);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(key(x + dx, y + dy))) p++;
  }
  return p;
}

export function isConnected(cells) {
  if (cells.size === 0) return false;
  const start = cells.values().next().value;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const [x, y] = parse(stack.pop());
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(x + dx, y + dy);
      if (cells.has(k) && !seen.has(k)) { seen.add(k); stack.push(k); }
    }
  }
  return seen.size === cells.size;
}

export function bbox(cells) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of cells) {
    const [x, y] = parse(k);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export const isRectangle = (cells) => cells.size > 0 && (() => { const b = bbox(cells); return b.w * b.h === cells.size; })();

// Smallest fence any shape of area a can have (near-square), and the largest (a line).
export const minPerimeter = (a) => {
  let best = Infinity;
  for (let w = 1; w <= a; w++) { const h = Math.ceil(a / w); best = Math.min(best, 2 * (w + h)); }
  return best;
};
export const maxPerimeter = (a) => 2 * a + 2;

// Rectangles that fit the garden
export function rectsWithArea(a) {
  const out = [];
  for (let w = 1; w <= COLS; w++) if (a % w === 0 && a / w <= ROWS) out.push([w, a / w]);
  return out;
}

// What the bee checks when you press Plant
export function check(task, cells) {
  const a = area(cells), p = perimeter(cells);
  const connected = isConnected(cells), rect = isRectangle(cells);
  const res = { a, p, connected, rect, ok: false, why: '' };
  if (!connected) { res.why = cells.size ? 'Keep it in one piece' : 'Plant some turf first'; return res; }
  if (task.rect && !rect) { res.why = 'That’s not a rectangle'; return res; }
  if (task.area != null && a !== task.area) { res.why = `Area is ${a}, not ${task.area}`; return res; }
  if (task.perim != null && p !== task.perim) { res.why = `Fence is ${p}, not ${task.perim}`; return res; }
  res.ok = true;
  return res;
}

function rocks(rng, n) {
  const set = new Set();
  while (set.size < n) set.add(key(rng.int(1, COLS - 2), rng.int(1, ROWS - 2)));
  return set;
}

// Can the task be built on this garden with these rocks? (used to keep rocks fair)
export function feasible(task, rockSet) {
  // try every rectangle position for rectangle tasks; for free shapes try an L/line search
  const fits = (cells) => [...cells].every((k) => !rockSet.has(k));
  const rectCells = (x0, y0, w, h) => {
    const s = new Set();
    for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + h; y++) s.add(key(x, y));
    return s;
  };
  for (let w = 1; w <= COLS; w++) for (let h = 1; h <= ROWS; h++) {
    for (let x0 = 0; x0 + w <= COLS; x0++) for (let y0 = 0; y0 + h <= ROWS; y0++) {
      const base = rectCells(x0, y0, w, h);
      if (!fits(base)) continue;
      if (check(task, base).ok) return base;
      if (task.rect) continue;
      // free shape: rectangle plus a tail along the top row → raises perimeter by 2 per square
      if (task.area != null && base.size < task.area) {
        const extra = task.area - base.size;
        const tail = new Set(base);
        let ok = true;
        for (let i = 0; i < extra; i++) {
          const k = key(x0 + w + i, y0);
          if (x0 + w + i >= COLS || rockSet.has(k)) { ok = false; break; }
          tail.add(k);
        }
        if (ok && check(task, tail).ok) return tail;
      }
    }
  }
  return null;
}

function taskFor(rng, id) {
  if (id === 1) {
    const a = rng.int(6, 14);
    return { area: a, text: `Plant a flower bed with an area of ${a} squares.` };
  }
  if (id === 2) {
    let a;
    do a = rng.int(6, 24); while (rectsWithArea(a).filter(([w, h]) => w > 1 && h > 1).length === 0);
    return { area: a, rect: true, text: `Make a rectangle with an area of ${a} squares.` };
  }
  if (id === 3) {
    if (rng.next() < 0.5) {
      const w = rng.int(2, 6), h = rng.int(2, 5);
      const p = 2 * (w + h);
      return { perim: p, rect: true, text: `Make a rectangle with a fence of ${p}.` };
    }
    // same area, choose the right fence
    for (;;) {
      const a = rng.pick([8, 12, 16, 18, 20, 24]);
      const opts = rectsWithArea(a);
      if (opts.length < 2) continue;
      const [w, h] = rng.pick(opts);
      return { area: a, perim: 2 * (w + h), rect: true, text: `Make a rectangle: area ${a}, fence ${2 * (w + h)}.` };
    }
  }
  // 4 and 5: any shape with both targets
  const a = rng.int(6, 14);
  const lo = minPerimeter(a), hi = Math.min(maxPerimeter(a), lo + 8);
  const choices = [];
  for (let p = lo; p <= hi; p += 2) choices.push(p);
  const p = rng.pick(choices.filter((x) => x > lo) .concat(choices.length === 1 ? [lo] : []));
  return { area: a, perim: p, text: `Any shape: area ${a}, fence ${p}.` };
}

export function buildLevel(id, seed = Date.now()) {
  const rng = makeRng(seed * 23 + id * 11);
  const L = LEVELS[id - 1];
  const tasks = [];
  for (let i = 0; i < L.tasks; i++) {
    for (;;) {
      const t = taskFor(rng, id);
      if (id === 5 && i % 2 === 1) { // mix in rectangle-fence tasks
        const w = rng.int(2, 5), h = rng.int(2, 4);
        Object.assign(t, { area: w * h, perim: 2 * (w + h), rect: true, text: `Make a rectangle: area ${w * h}, fence ${2 * (w + h)}.` });
      }
      t.rocks = L.rocks ? rocks(rng, L.rocks) : new Set();
      if (feasible(t, t.rocks)) { tasks.push(t); break; }
    }
  }
  return { ...L, tasks };
}

// Turf pieces (cells relative to an anchor). Rotation turns (x, y) → (−y, x).
export const PIECES = {
  dot: [[0, 0]],
  two: [[0, 0], [1, 0]],
  three: [[0, 0], [1, 0], [2, 0]],
  corner: [[0, 0], [1, 0], [0, 1]],
  square: [[0, 0], [1, 0], [0, 1], [1, 1]],
  four: [[0, 0], [1, 0], [2, 0], [3, 0]],
  ell: [[0, 0], [0, 1], [0, 2], [1, 2]],
  tee: [[0, 0], [1, 0], [2, 0], [1, 1]],
  zig: [[0, 0], [1, 0], [1, 1], [2, 1]],
};
export function rotate(cells) {
  const r = cells.map(([x, y]) => [-y, x]);
  const mx = Math.min(...r.map((c) => c[0])), my = Math.min(...r.map((c) => c[1]));
  return r.map(([x, y]) => [x - mx, y - my]);
}
export const PIECE_SETS = {
  easy: ['two', 'three', 'square', 'corner', 'two'],
  rect: ['two', 'three', 'four', 'square', 'three'],
  odd: ['corner', 'ell', 'tee', 'zig', 'three', 'square'],
};
