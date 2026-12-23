import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLevel, LEVELS, simulate, solveLeg } from '../src/canyon.js';

test('simulate', () => {
  const l = { start: 0, end: 56, options: [7] };
  assert.equal(simulate(l, { size: 7, count: 8 }).result, 'flag');
  assert.equal(simulate(l, { size: 7, count: 7 }).result, 'short');
  assert.equal(simulate(l, { size: 7, count: 9 }).result, 'over');
  assert.equal(simulate(l, { size: 7, count: 8 }, 21).result, 'geyser');
  const r = { start: 0, end: 45, options: [7], hop: true };
  assert.equal(simulate(r, { size: 7, count: 6, hop: 3 }).result, 'flag');
  assert.equal(simulate(r, { size: 7, count: 6, hop: 2 }).result, 'short');
});

test('every crossing in every level can be solved', () => {
  for (const L of LEVELS) {
    for (let seed = 1; seed <= 300; seed++) {
      const lvl = buildLevel(L.id, seed);
      assert.equal(lvl.crossings.length, L.crossings);
      for (const c of lvl.crossings) {
        for (const lg of c.legs) {
          const plan = solveLeg(lg, c.geyser);
          assert.ok(plan, `L${L.id} seed ${seed} ${JSON.stringify(c)}`);
          assert.equal(simulate(lg, plan, c.geyser).result, 'flag');
          if (lg.hop) assert.ok(plan.hop > 0 && plan.hop < plan.size);
        }
        if (L.id <= 2) assert.ok(c.legs[0].options.some((s) => c.T % s !== 0), 'one spring should fail');
        if (c.geyser) {
          // exactly one of the dividing springs is blocked by the geyser
          const ok = c.legs[0].options.filter((s) => c.T % s === 0 && simulate(c.legs[0], { size: s, count: c.T / s }, c.geyser).result === 'flag');
          assert.ok(ok.length >= 1);
          assert.ok(c.legs[0].options.some((s) => c.T % s === 0 && c.geyser % s === 0));
        }
      }
    }
  }
});
