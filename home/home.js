import '@fontsource/titan-one';
import '@fontsource/bungee';
import '@fontsource/lilita-one';
import '@fontsource/fredoka/700.css';
import '@fontsource/luckiest-guy';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './home.css';
import { SCENES, VH } from './scenes.js';
import { makeSave } from '../shared/save.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

// stars earned so far, from the games' own saves
let total = 0;
for (const card of document.querySelectorAll('a.card')) {
  const got = Object.values(makeSave(card.dataset.game).get().stars).reduce((a, b) => a + b, 0);
  total += got;
  card.querySelector('.stars b').textContent = `${got}/15`;
  card.querySelector('.stars').classList.toggle('none', !got);
}
document.querySelector('#total b').textContent = `${total}/75`;

// maths symbols drifting behind everything
const sky = document.querySelector('.symbols');
[...'+×½÷=−¼%<π3°7√¾∠'].forEach((ch, i) => {
  const s = document.createElement('i');
  s.textContent = ch;
  s.style.cssText = `--n:${(i * 43 + 9) % 92};left:${(i * 37 + 5) % 97}%;font-size:${34 + ((i * 29) % 56)}px;animation-duration:${46 + ((i * 17) % 40)}s;animation-delay:-${(i * 23) % 80}s`;
  sky.append(s);
});

// canvas text needs its fonts loaded first
await Promise.all(['Titan One', 'Bungee', 'Lilita One', 'Fredoka', 'Luckiest Guy'].map((f) => document.fonts.load(`20px "${f}"`, '0½¼¾−×'))).catch(() => {});

const cards = [...document.querySelectorAll('a.card')].map((el) => {
  const canvas = el.querySelector('canvas'), scene = SCENES[el.dataset.game]();
  const card = { el, canvas, c: canvas.getContext('2d'), scene, t: scene.still, rate: 1, goal: 1, seen: true };
  const fast = (v) => () => { card.goal = v; };
  el.addEventListener('pointerenter', fast(1.7)); el.addEventListener('pointerleave', fast(1));
  el.addEventListener('focus', fast(1.7)); el.addEventListener('blur', fast(1));
  scene.ready?.then(() => paint(card));
  return card;
});

function paint({ canvas, c, scene, t }) {
  const k = canvas.height / VH;
  if (!k) return;
  c.setTransform(k, 0, 0, k, 0, 0);
  scene.draw(c, t, canvas.width / k);
}
const fit = new ResizeObserver((list) => list.forEach(({ target }) => {
  const d = Math.min(2, devicePixelRatio || 1), card = cards.find((q) => q.canvas === target);
  target.width = Math.round(target.clientWidth * d); target.height = Math.round(target.clientHeight * d);
  paint(card);
}));
const watch = new IntersectionObserver((list) => list.forEach((e) => { cards.find((q) => q.canvas === e.target).seen = e.isIntersecting; }));
for (const card of cards) { fit.observe(card.canvas); watch.observe(card.canvas); }

let last = performance.now();
requestAnimationFrame(function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!still.matches) for (const card of cards) if (card.seen) { card.rate += (card.goal - card.rate) * Math.min(1, dt * 6); card.t += dt * card.rate; paint(card); }
  requestAnimationFrame(loop);
});
window.home = { cards, paint };
