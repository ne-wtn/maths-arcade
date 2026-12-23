import { test } from 'node:test';
import assert from 'node:assert/strict';
import { area, perimeter, isConnected, isRectangle, check, buildLevel, LEVELS, feasible, key, rotate, PIECES, minPerimeter } from '../src/garden.js';

const set = (pts) => new Set(pts.map(([x, y]) => key(x, y)));

test('area and perimeter', () => {
  const r = set([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]); // 3 × 2
  assert.equal(area(r), 6);
  assert.equal(perimeter(r), 10);
  assert.ok(isRectangle(r) && isConnected(r));
  const l = set([[0, 0], [0, 1], [0, 2], [1, 2]]);
  assert.equal(perimeter(l), 10);
  assert.ok(!isRectangle(l));
  assert.ok(!isConnected(set([[0, 0], [2, 0]])));
  assert.equal(minPerimeter(12), 14);
  assert.equal(minPerimeter(7), 12);
});

test('check explains mistakes', () => {
  const r = set([[0, 0], [1, 0], [0, 1], [1, 1]]);
  assert.ok(check({ area: 4, rect: true }, r).ok);
  assert.match(check({ area: 5 }, r).why, /Area is 4/);
  assert.match(check({ perim: 10, rect: true }, r).why, /Fence is 8/);
  assert.match(check({ area: 2 }, set([[0, 0], [3, 3]])).why, /one piece/);
});

test('rotation keeps the piece the same size', () => {
  for (const p of Object.values(PIECES)) {
    let c = p;
    for (let i = 0; i < 4; i++) { c = rotate(c); assert.equal(c.length, p.length); }
    assert.deepEqual(new Set(c.map(String)), new Set(p.map(String)));
  }
});

test('every task can be built around the rocks', () => {
  for (const L of LEVELS) {
    for (let seed = 1; seed <= 120; seed++) {
      const lvl = buildLevel(L.id, seed);
      assert.equal(lvl.tasks.length, L.tasks);
      for (const t of lvl.tasks) {
        const sol = feasible(t, t.rocks);
        assert.ok(sol, `L${L.id} seed ${seed} ${t.text}`);
        assert.ok(check(t, sol).ok);
        assert.equal(t.rocks.size, L.rocks);
      }
    }
  }
});
