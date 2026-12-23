// The five little scenes on the home screen, drawn with the games' own artwork.
// The art functions only need somewhere to put their canvases, so a tiny stand-in
// takes the place of a Phaser scene. Every scene is VH units tall and as wide as its card.
import * as plankArt from '../plank-runner/src/art.js';
import * as railsArt from '../rounding-rails/src/art.js';
import * as pogoArt from '../pogo-canyon/src/art.js';
import * as diveArt from '../deep-dive/src/art.js';
import * as gardenArt from '../garden-blocks/src/art.js';

export const VH = 260;
const SHARP = 2, INK = '#1d1530', CREAM = '#fff6e4', GOLD = '#ffc83d', TAU = Math.PI * 2;

function artBox(make) {
  const list = {};
  make({ textures: {
    exists: (k) => k in list,
    createCanvas(key, w, h) {
      const el = document.createElement('canvas');
      el.width = Math.ceil(w * SHARP); el.height = Math.ceil(h * SHARP);
      const c = el.getContext('2d'); c.scale(SHARP, SHARP);
      list[key] = { el, w, h };
      return { getContext: () => c, refresh() {} };
    },
  } });
  return list;
}

// ---------- drawing helpers ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, p) => a + (b - a) * p;
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
const back = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
// draw a texture; ox, oy say which point of it sits at x, y
function put(c, a, x, y, s = 1, ox = 0.5, oy = 0.5, rot = 0) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); c.drawImage(a.el, -a.w * ox, -a.h * oy, a.w, a.h); c.restore();
}
function cover(c, a, w, h, ay = 0.5) { const s = Math.max(w / a.w, h / a.h); c.drawImage(a.el, (w - a.w * s) / 2, (h - a.h * s) * ay, a.w * s, a.h * s); }
function tile(c, a, y, w, scroll, s = 1) { const tw = a.w * s; for (let x = -(((scroll % tw) + tw) % tw); x < w; x += tw) c.drawImage(a.el, x, y, tw + 0.6, a.h * s); }
function word(c, str, x, y, size, font, fill = CREAM, line = 5) {
  c.font = `${size}px "${font}"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (line) { c.lineWidth = line; c.strokeStyle = INK; c.strokeText(str, x, y); }
  c.fillStyle = fill; c.fillText(str, x, y);
}
function pill(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); }
function dot(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

// ---------- Plank Runner: planks drop in just before the kid needs them ----------
function plankScene() {
  const A = artBox((s) => {
    plankArt.makeArt(s);
    plankArt.plankKey(s, { n: 1, d: 2 }, { notches: true }); plankArt.plankKey(s, { n: 1, d: 4 }, { notches: true });
    for (let i = 0; i < 3; i++) {
      // drawBuilding expects Phaser graphics: these three calls are all it uses
      const c = s.textures.createCanvas(`roof${i}`, 320, 170).getContext(); c.translate(6, -plankArt.ROOF_Y);
      const g = { fillStyle(col, a = 1) { c.fillStyle = `rgba(${col >> 16},${(col >> 8) & 255},${col & 255},${a})`; return g; }, fillRect(...q) { c.fillRect(...q); return g; } };
      plankArt.drawBuilding(g, 0, 308, i);
    }
  });
  const hero = new Image(); hero.src = 'sprites/hero-run.png';
  const half = A['plank-1-2-n'], quarter = A['plank-1-4-n'];
  const TOP = 202, ROOF = 300, GAP = 114, P = ROOF + GAP, ready = new Promise((r) => { hero.onload = hero.onerror = r; });
  return { ready, still: 2.05, draw(c, t, w) {
    cover(c, A.sky, w, VH, 1);
    tile(c, A['city-far'], 96, w, t * 9, 0.5); tile(c, A['city-near'], 112, w, t * 20, 0.5);
    const cam = t * 118, hx = w * 0.36, k0 = Math.floor((cam - P) / P);
    for (let k = k0; k * P - cam < w; k++) put(c, A[`roof${((k % 3) + 3) % 3}`], k * P - cam - 5, TOP, 1, 0, 0);
    for (let k = k0; k * P - cam < w; k++) {
      const gx = k * P + ROOF - cam; // left edge of the gap
      const ahead = gx - hx;
      // the gap says how much it needs
      const need = clamp((ahead - 120) / 40) * clamp((w + 40 - gx) / 60);
      if (need > 0) { c.globalAlpha = need; word(c, '¾', gx + GAP / 2, TOP - 14, 26, 'Titan One', GOLD); c.globalAlpha = 1; }
      [[half, 0, (GAP * 2) / 3, '½', 175], [quarter, (GAP * 2) / 3, GAP / 3, '¼', 125]].forEach(([tex, dx, pw, name, at]) => {
        const p = clamp((at - ahead) / 48);
        if (!p) return;
        const y = mix(TOP - 100, TOP, p * p);
        c.globalAlpha = clamp(p * 3); c.drawImage(tex.el, gx + dx, y, pw, 14);
        c.globalAlpha *= clamp((gx + dx + pw / 2 - hx - 34) / 26); // gone before the kid runs past
        word(c, name, gx + dx + pw / 2, y - 14, 20, 'Titan One'); c.globalAlpha = 1;
        const land = (at - ahead - 48) / 26;
        if (land > 0 && land < 1) for (const d of [-1, 1]) dot(c, gx + dx + pw / 2 + d * (pw / 2 + land * 9), TOP + 8 - land * 5, 4 * (1 - land), 'rgba(255,246,228,.8)');
      });
    }
    if (hero.naturalWidth) c.drawImage(hero, (Math.floor(t * 18) % 10) * 120, 0, 120, 150, hx - 37, TOP - 90, 74, 93);
  } };
}

// ---------- Rounding Rails: the train steers to the right answer ----------
function railsScene() {
  const A = artBox(railsArt.makeArt);
  const Q = [[62, [60, 70, 50], 0], [347, [340, 350, 400], 1], [185, [180, 200, 190], 2], [734, [740, 730, 700], 1]];
  const LANE = [128, 176, 224], PER = 4.6, S = 0.62, V = 120;
  return { still: 1.95, draw(c, t, w) {
    const roll = t * V;
    for (let y = 0; y < VH; y += 154) tile(c, A.grass, y, w, roll, 0.6);
    LANE.forEach((y) => tile(c, A.track, y - 16, w, roll, 0.7));
    const span = w + 260;
    [['tree', 96, 0, 0.55], ['house', 88, 0.22, 0.5], ['bush', 99, 0.4, 0.7], ['tree', 90, 0.52, 0.7], ['pond', 92, 0.72, 0.5], ['bush', 152, 0.12, 0.5], ['bush', 200, 0.63, 0.5], ['tree', 254, 0.33, 0.6], ['tree', 258, 0.85, 0.7]]
      .forEach(([k, y, at, s]) => put(c, A[k], ((((at * span - roll) % span) + span) % span) - 90, y, s));
    const n = Math.floor(t / PER), p = (t / PER) % 1, q = Q[n % Q.length], prev = Q[(n + Q.length - 1) % Q.length][2];
    const tx = w * 0.42, sx = tx + 46 + (0.72 - p) * PER * V; // the signs reach the engine at p = 0.72
    const lane = (d) => mix(LANE[n ? prev : 1], LANE[q[2]], ease(clamp((p - 0.3 - d) / 0.14)));
    put(c, A.wagon, tx - 82, lane(0.035), S); put(c, A.loco, tx, lane(0), S, 0.5, 0.48);
    pill(c, tx - 83, lane(0.035) + 1, 56, 21, 7, CREAM); word(c, String(q[0]), tx - 83, lane(0.035) + 2, 15, 'Bungee', INK, 0);
    for (let i = 0; i < 9; i++) { const a = (t * 0.9 + i / 9) % 1; dot(c, tx + 18 - a * 74, lane(a * 0.05) - 4 + (hash(i) - 0.5) * 22 * a, 4 + a * 11, `rgba(244,239,230,${0.6 * (1 - a)})`); }
    if (sx < w + 60) {
      c.fillStyle = '#2b2440'; c.fillRect(sx - 3, LANE[0] - 22, 6, LANE[2] - LANE[0] + 44);
      q[1].forEach((v, i) => { const done = p > 0.72 && i === q[2], k = done ? 1 + Math.sin(clamp((p - 0.72) * 9) * Math.PI) * 0.25 : 1; c.save(); c.translate(sx, LANE[i]); c.scale(k, k); pill(c, 0, 2.5, 58, 28, 9, done ? '#1f9b6c' : '#b9aed6'); pill(c, 0, 0, 58, 28, 9, done ? '#3ee6a4' : CREAM); word(c, String(v), 0, 1, 17, 'Bungee', INK, 0); c.restore(); });
    }
  } };
}

// ---------- Pogo Canyon: bounce along the four times table ----------
function pogoScene() {
  const A = artBox(pogoArt.makeArt), HOP = 0.82, GAPX = 88, TOP = 186;
  return { still: 2.05, draw(c, t, w) {
    cover(c, A.csky, w, VH, 0.6);
    const i = Math.floor(t / HOP), p = (t / HOP) % 1, air = clamp((p - 0.12) / 0.76), pos = i + ease(air) * 1, kx = w * 0.38;
    tile(c, A['mesa-far'], 86, w, pos * 9, 0.55); tile(c, A['mesa-near'], 112, w, pos * 20, 0.55);
    c.fillStyle = 'rgba(255,138,43,.2)'; c.fillRect(0, 186, w, 40);
    for (let k = i - 5; k < i + 9; k++) {
      const x = kx + (k - pos) * GAPX; if (x < -40 || x > w + 40) continue;
      const on = k === i && p < 0.2 ? Math.sin((p / 0.2) * Math.PI) * 4 : 0, been = k <= i, n = ((((k % 10) + 10) % 10) + 1) * 4;
      put(c, A.stone, x, TOP + on, 0.92, 0.5, 0);
      word(c, String(n), x, TOP + 33 + on, 23, 'Lilita One', been ? '#7dffc8' : CREAM, 5);
    }
    tile(c, A.lava, 234 + Math.sin(t * 1.3) * 2, w, t * 16, 0.6);
    const y = TOP + 1 - Math.sin(air * Math.PI) * 36;
    put(c, air <= 0 || air >= 1 ? A['kid-squash'] : A.kid, kx, y, 0.54, 0.505, 1);
    if (p > 0.1 && p < 0.7) { c.globalAlpha = 1 - (p - 0.1) / 0.6; word(c, '+4', kx + 44, TOP - 34 - p * 26, 20, 'Lilita One', GOLD); c.globalAlpha = 1; }
    for (let k = 0; k < 14; k++) { const a = (t * (0.22 + hash(k) * 0.2) + hash(k + 40)) % 1; dot(c, hash(k + 9) * w + Math.sin(t + k) * 6, 236 - a * 130, 2.6 * (1 - a), k % 2 ? '#ffc83d' : '#ff9a3b'); }
  } };
}

// ---------- Deep Dive Sonar: down past the negative numbers ----------
function diveScene() {
  const A = artBox(diveArt.makeArt), y0 = 74, step = 20.5;
  return { still: 3.4, draw(c, t, w) {
    c.drawImage(A.sea.el, 0, 0, w, VH + 24);
    tile(c, A.wave, 48, w, t * 26, 0.7);
    for (let i = 0; i * 62 < w + 40; i++) put(c, A.weed, 24 + i * 62 + (i % 2) * 14, VH + 4, 0.36 + (i % 3) * 0.1, 0.5, 1, Math.sin(t * 1.4 + i) * 0.09);
    for (let i = 0; i < 6; i++) { const v = 12 + hash(i) * 22, sp = w + 60, x = ((hash(i + 5) * sp + t * v) % sp) - 30; c.globalAlpha = 0.85; put(c, A.fish, x, 100 + hash(i + 20) * 120 + Math.sin(t * 2 + i) * 3, 0.6 + hash(i + 30) * 0.4); c.globalAlpha = 1; }
    put(c, A.crystal, w * 0.62, VH - 6, 0.6, 0.5, 1); put(c, A.jelly, w * 0.64 + Math.sin(t * 0.7) * 6, 128 + Math.sin(t * 1.1) * 9, 0.5);
    // depth scale
    const rx = w - 48;
    c.fillStyle = 'rgba(29,21,48,.5)'; c.beginPath(); c.roundRect(rx - 6, y0 - 15, 44, step * 8 + 28, 12); c.fill();
    const d = 4.6 - Math.cos(t * 0.62) * 3.4, sy = y0 + d * step, sx = w * 0.34 + Math.sin(t * 0.5) * 12;
    for (let n = 0; n <= 8; n++) { c.fillStyle = n % 2 ? 'rgba(255,246,228,.5)' : CREAM; c.fillRect(rx - 6, y0 + n * step - 1, n % 2 ? 5 : 9, 2); if (n % 2 === 0) word(c, n ? `−${n}` : '0', rx + 20, y0 + n * step + 1, 15, 'Fredoka', Math.abs(n - d) < 0.7 ? GOLD : CREAM, 0); }
    c.strokeStyle = 'rgba(255,200,61,.75)'; c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(sx + 48, sy); c.lineTo(rx - 8, sy); c.stroke(); c.setLineDash([]);
    // sonar
    for (let i = 0; i < 3; i++) { const a = ((t * 0.55) % 1) * 1.5 - i * 0.16; if (a > 0 && a < 1) { c.strokeStyle = `rgba(125,255,200,${0.75 * (1 - a)})`; c.lineWidth = 3; c.beginPath(); c.arc(sx + 40, sy, 10 + a * 92, -0.62, 0.62); c.stroke(); } }
    for (let i = 0; i < 9; i++) { const a = (t * 0.45 + i / 9) % 1; c.strokeStyle = `rgba(232,251,255,${0.8 * (1 - a)})`; c.lineWidth = 1.5; c.beginPath(); c.arc(sx - 44 - a * 26 + Math.sin(t * 3 + i) * 3, sy - a * 46, 1.5 + hash(i) * 3, 0, TAU); c.stroke(); }
    put(c, A.sub, sx, sy, 0.72, 0.5, 0.55, Math.sin(t * 0.62) * 0.09);
  } };
}

// ---------- Garden Blocks: Buzz counts the fence, then the bed blooms ----------
function gardenScene() {
  const A = artBox(gardenArt.makeArt), CELL = 29, BEDS = [[6, 3], [4, 3], [5, 3]], WALK = 5.4, REST = 3.2;
  return { still: 6.9, draw(c, t, w) {
    c.drawImage(A['garden-bg'].el, 0, 0, w, Math.max(VH, w * 0.5625));
    const T = WALK + REST, n = Math.floor(t / T), at = t % T, [bw, bh] = BEDS[n % 3], P = (bw + bh) * 2;
    const x0 = w / 2 - (bw * CELL) / 2, y0 = 138, out = clamp((at - T + 0.35) / 0.35), inn = clamp(at / 0.3);
    const point = (d) => { d = ((d % P) + P) % P; if (d <= bw) return [d, 0]; if (d <= bw + bh) return [bw, d - bw]; if (d <= bw * 2 + bh) return [bw * 2 + bh - d, bh]; return [0, P - d]; };
    const xy = (d) => { const [a, b] = point(d); return [x0 + a * CELL, y0 + b * CELL]; };
    const done = clamp(at / WALK) * P;
    c.globalAlpha = Math.min(inn, 1 - out);
    pill(c, w / 2, y0 + (bh * CELL) / 2 + 2, bw * CELL + 14, bh * CELL + 14, 8, 'rgba(60,35,15,.35)');
    for (let i = 0; i < bw; i++) for (let j = 0; j < bh; j++) {
      const x = x0 + i * CELL, y = y0 + j * CELL, b = clamp((at - WALK - 0.1 - (i + j) * 0.09) / 0.32);
      c.drawImage(A.turf.el, x, y, CELL, CELL);
      if (b > 0) put(c, A[`flower${(i * 2 + j) % 4}`], x + CELL / 2, y + CELL / 2, 0.8 * back(b), 0.5, 0.5, Math.sin(t * 2 + i) * 0.12);
    }
    // the fence, edge by edge
    c.lineCap = 'round';
    for (let e = 0; e < done; e++) { const a = xy(e), b = xy(Math.min(done, e + 1)); for (const [col, lw] of [['#6b4423', 6], ['#e0a55c', 3]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }
    for (let e = 0; e < done; e++) { const [x, y] = xy(e); dot(c, x, y, 4.2, '#6b4423'); dot(c, x, y - 0.6, 2.4, '#f2c27e'); }
    c.globalAlpha = 1;
    const rest = clamp((at - WALK) / 0.5), [px, py] = xy(done), bx = mix(px, w / 2 + bw * CELL * 0.5 + 34, ease(rest)), by = mix(py, y0 - 8, ease(rest)) + Math.sin(t * 9) * 3, left = point(done + 0.01)[1] === bh && done < P;
    c.save(); c.translate(bx, by - 13); if (left && !rest) c.scale(-1, 1); put(c, A.bee, 0, 0, 0.72 + Math.sin(t * 40) * 0.012); c.restore();
    c.globalAlpha = 1 - out;
    if (!rest) word(c, String(Math.max(1, Math.ceil(done))), bx, by - 41, 21, 'Luckiest Guy');
    else { word(c, `${bw} × ${bh} = ${bw * bh}`, w / 2, y0 + (bh * CELL) / 2 + 3, 32 * back(clamp((at - WALK - 0.7) / 0.35)) + 0.01, 'Luckiest Guy', GOLD, 8); }
    c.globalAlpha = 1;
  } };
}

export const SCENES = { 'plank-runner': plankScene, 'rounding-rails': railsScene, 'pogo-canyon': pogoScene, 'deep-dive': diveScene, 'garden-blocks': gardenScene };
