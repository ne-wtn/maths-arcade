import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLevel, LEVELS, reflect, fmtInt, MAX_DEPTH, GRID_W, GRID_H, sharkStep } from '../src/deep.js';

test('helpers', () => {
  assert.equal(fmtInt(-7), '−7');
  assert.deepEqual(reflect([2, 5], { axis: 'x', at: 5 }), [8, 5]);
  assert.deepEqual(reflect([2, 1], { axis: 'y', at: 3 }), [2, 5]);
  assert.deepEqual(sharkStep({ axis: 'x', line: 2, pos: 10, dir: 1 }), { axis: 'x', line: 2, pos: 9, dir: -1 });
});

test('all levels generate valid tasks', () => {
  for (const L of LEVELS) {
    for (let seed = 1; seed <= 300; seed++) {
      const lvl = buildLevel(L.id, seed);
      assert.equal(lvl.tasks.length, L.tasks);
      let at = null;
      for (const t of lvl.tasks) {
        if (t.kind === 'depth') {
          assert.ok(t.target <= -1 && t.target >= -MAX_DEPTH);
          assert.equal(new Set(t.choices).size, 4);
          assert.ok(t.choices.includes(t.target));
          assert.ok(t.choices.every((c) => c <= -1 && c >= -MAX_DEPTH));
          if (t.from !== null) assert.equal(t.from, at);
          at = t.target;
        }
        if (t.kind === 'temp') {
          assert.ok(lvl.layers.includes(t.target));
          assert.equal(lvl.layers[t.layer], t.target);
        }
        if (t.target && Array.isArray(t.target)) {
          const [x, y] = t.target;
          assert.ok(x >= 0 && x <= GRID_W && y >= 0 && y <= GRID_H);
        }
        if (t.kind === 'read') {
          assert.equal(t.options.length, 3);
          assert.equal(t.options.filter((o) => o[0] === t.target[0] && o[1] === t.target[1]).length, 1);
        }
        if (t.kind === 'mirror') assert.deepEqual(reflect(t.known, t.line), t.target);
      }
      if (L.id === 2) assert.ok(lvl.layers.some((v) => v < 0) && lvl.layers.some((v) => v > 0));
    }
  }
});
