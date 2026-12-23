// Per-game progress in localStorage: unlocked level and best stars per level.
export function makeSave(game, levels = 5) {
  const key = `g4-${game}`;
  const load = () => {
    try {
      return { unlocked: 1, stars: {}, ...JSON.parse(localStorage.getItem(key) || '{}') };
    } catch {
      return { unlocked: 1, stars: {} };
    }
  };
  const store = (d) => localStorage.setItem(key, JSON.stringify(d));
  return {
    get: load,
    finish(level, stars) {
      const d = load();
      d.stars[level] = Math.max(d.stars[level] || 0, stars);
      d.unlocked = Math.min(levels, Math.max(d.unlocked, level + 1));
      store(d);
      return d;
    },
    reset: () => localStorage.removeItem(key),
  };
}

export const muted = {
  get: () => localStorage.getItem('g4-muted') === '1',
  set: (v) => localStorage.setItem('g4-muted', v ? '1' : '0'),
};
