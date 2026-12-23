import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roundTo, buildLevel, LEVELS, bracket, fmt } from '../src/rails.js';

test('rounding rules', () => {
  assert.equal(roundTo(47, 10), 50);
  assert.equal(roundTo(45, 10), 50); // halfway rounds up
  assert.equal(roundTo(44, 10), 40);
  assert.equal(roundTo(4368, 100), 4400);
  assert.equal(roundTo(4349, 100), 4300);
  assert.equal(roundTo(9500, 1000), 10000);
  assert.deepEqual(bracket(4368, 100), [4300, 4400]);
  assert.equal(fmt(4368), '4,368');
});

test('every gate has three different lanes and exactly one right answer', () => {
  for (const L of LEVELS) {
    for (let seed = 1; seed <= 300; seed++) {
      const lvl = buildLevel(L.id, seed);
      assert.equal(lvl.gates.length, L.gates);
      for (const g of lvl.gates) {
        assert.equal(new Set(g.options).size, 3, JSON.stringify(g));
        assert.equal(g.options.filter((o) => o === g.answer).length, 1);
        if (g.kind === 'round') {
          assert.equal(roundTo(g.n, g.place), g.answer);
          assert.notEqual(g.n % g.place, 0, 'already round');
          if (g.tunnel) {
            const { op, base } = g.tunnel;
            const expect = op === '×10' ? base * 10 : op === '×100' ? base * 100 : base / 10;
            assert.equal(expect, g.n);
          }
        } else {
          const s = String(g.n);
          assert.equal(+s[g.digitIndex], g.digit);
          assert.equal(g.answer, g.digit * 10 ** (3 - g.digitIndex));
        }
      }
    }
  }
});

test('levels ramp up', () => {
  assert.ok(LEVELS[4].speed > LEVELS[0].speed);
  assert.ok(buildLevel(5, 3).gates.some((g) => g.tunnel));
  assert.ok(buildLevel(4, 3).gates.some((g) => g.kind === 'digit'));
  assert.ok(buildLevel(1, 3).gates.every((g) => g.place === 10));
});
