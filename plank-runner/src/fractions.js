// Exact fractions. Planks and gaps are always measured in these, never floats.
export const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a, b) => (a / gcd(a, b)) * b;

export const frac = (n, d) => ({ n, d });
export const simplify = ({ n, d }) => {
  const g = gcd(n, d) || 1;
  return frac(n / g, d / g);
};
export const add = (a, b) => simplify(frac(a.n * b.d + b.n * a.d, a.d * b.d));
export const sub = (a, b) => simplify(frac(a.n * b.d - b.n * a.d, a.d * b.d));
export const cmp = (a, b) => a.n * b.d - b.n * a.d; // <0, 0, >0
export const eq = (a, b) => cmp(a, b) === 0;
export const sum = (list) => list.reduce(add, frac(0, 1));
export const value = ({ n, d }) => n / d;
export const label = ({ n, d }) => (n === d ? '1' : `${n}/${d}`);
// Same size, written with a bigger bottom number: (1/2, 4) → 2/4
export const scaleTo = (f, d) => frac((f.n * d) / f.d, d);
