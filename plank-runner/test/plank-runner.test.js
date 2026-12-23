import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frac, add, sub, eq, sum, simplify, value } from '../src/fractions.js';
import { buildLevel, LEVELS, MIN_HOLE, BAG_SIZE, bridgeState } from '../src/levels.js';

test('fraction maths', () => {
  assert.ok(eq(add(frac(1, 4), frac(1, 4)), frac(1, 2)));
  assert.ok(eq(sub(frac(7, 8), frac(3, 8)), frac(1, 2)));
  assert.ok(eq(frac(2, 4), frac(3, 6)));
  assert.deepEqual(simplify(frac(6, 8)), frac(3, 4));
  assert.ok(eq(sum([frac(1, 2), frac(1, 4), frac(1, 4)]), frac(1, 1)));
});

test('every level, many seeds: gaps are solvable, wide enough, fit the bag', () => {
  for (const L of LEVELS) {
    for (let seed = 1; seed <= 300; seed++) {
      const lvl = buildLevel(L.id, seed);
      assert.ok(lvl.steps.length >= 3);
      for (const s of lvl.steps) {
        if (s.kind === 'gate') {
          assert.equal((s.whole / s.d) * s.n, s.answer);
          assert.ok(s.n < s.d && s.whole % s.d === 0);
          continue;
        }
        assert.equal(bridgeState(s, s.planks), 'exact', `L${L.id} seed ${seed} ${s.text}`);
        assert.ok(value(s.needed) >= MIN_HOLE - 1e-9, `hole too small L${L.id} ${s.text}`);
        assert.ok(value(s.total) <= 1 + 1e-9);
        assert.ok(s.planks.length + s.decoys.length <= BAG_SIZE);
        for (const p of [...s.planks, ...s.decoys]) assert.ok(p.n > 0 && p.d > 0);
        if (s.stub) assert.ok(value(s.stub) > 0 && value(s.stub) < value(s.total));
      }
    }
  }
});

test('level 3 gaps use different names for the same size', () => {
  let mixed = 0;
  for (let seed = 1; seed <= 100; seed++) {
    for (const s of buildLevel(3, seed).steps) if (s.planks.some((p) => p.d !== s.total.d)) mixed++;
  }
  assert.ok(mixed > 200);
});

test('bridge states', () => {
  const g = { needed: frac(3, 4) };
  assert.equal(bridgeState(g, [frac(1, 2)]), 'short');
  assert.equal(bridgeState(g, [frac(1, 2), frac(2, 8)]), 'exact');
  assert.equal(bridgeState(g, [frac(1, 2), frac(1, 2)]), 'over');
});

test('levels get harder', () => {
  const count = (id) => buildLevel(id, 7).steps.length;
  assert.ok(count(5) > count(1));
  assert.ok(LEVELS[4].collapse > 0 && LEVELS[0].collapse === 0);
});
