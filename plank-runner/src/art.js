// Everything that isn't a baked sprite is drawn here, once, into textures.
import { UNIT } from './levels.js';

export const W = 960, H = 540;
export const ROOF_Y = 400;
export const COL = {
  ink: '#1d1530', cream: '#fff6e4', gold: '#ffc83d', coral: '#ff5d73', mint: '#3ee6a4', sky: '#5b3d8f',
  wood: 0xd99a4e, woodDark: 0x9a5d2b, woodLight: 0xf2c27e, steel: 0x6f7891, stub: 0x8fa3c4,
};

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  draw(t.getContext(), w, h);
  t.refresh();
  return key;
}

export function makeArt(scene) {
  // Dusk sky
  canvasTex(scene, 'sky', W, H, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2b1d58');
    g.addColorStop(0.55, '#7a3f86');
    g.addColorStop(0.85, '#ff8a6b');
    g.addColorStop(1, '#ffc27a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // stars
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % w, y = ((i * 89.3) % (h * 0.45));
      c.globalAlpha = 0.3 + ((i * 7) % 10) / 14;
      c.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    c.globalAlpha = 1;
    // big low sun
    const sg = c.createRadialGradient(w * 0.72, h * 0.78, 10, w * 0.72, h * 0.78, 120);
    sg.addColorStop(0, 'rgba(255,240,190,1)');
    sg.addColorStop(0.45, 'rgba(255,190,120,0.8)');
    sg.addColorStop(1, 'rgba(255,150,110,0)');
    c.fillStyle = sg;
    c.fillRect(0, 0, w, h);
  });

  // Two layers of skyline silhouettes, tileable horizontally
  const skyline = (key, color, winColor, minH, maxH, seed) =>
    canvasTex(scene, key, 1024, 360, (c, w, h) => {
      let s = seed;
      const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
      let x = 0;
      while (x < w) {
        const bw = 50 + r() * 90, bh = minH + r() * (maxH - minH);
        c.fillStyle = color;
        c.fillRect(x, h - bh, Math.min(bw, w - x), bh);
        if (r() < 0.3) c.fillRect(x + bw * 0.4, h - bh - 24, 6, 24); // antenna
        if (r() < 0.25) { // water tower
          c.fillRect(x + bw * 0.2, h - bh - 30, 26, 22);
          c.fillRect(x + bw * 0.2 + 4, h - bh - 8, 3, 8);
          c.fillRect(x + bw * 0.2 + 19, h - bh - 8, 3, 8);
        }
        c.fillStyle = winColor;
        for (let wy = h - bh + 14; wy < h - 10; wy += 18)
          for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() < 0.35) c.fillRect(wx, wy, 5, 7);
        x += bw + 4 + r() * 10;
      }
    });
  skyline('city-far', '#4a2f6e', 'rgba(255,210,140,0.45)', 120, 280, 7);
  skyline('city-near', '#2e1d4a', 'rgba(255,220,150,0.7)', 80, 220, 21);

  canvasTex(scene, 'dot', 12, 12, (c) => {
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(6, 6, 6, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'coin', 26, 26, (c) => {
    c.fillStyle = '#b8780f'; c.beginPath(); c.arc(13, 13, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffc83d'; c.beginPath(); c.arc(13, 12, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe9a3'; c.fillRect(9, 6, 3, 12);
  });
  canvasTex(scene, 'heart', 30, 26, (c) => {
    c.fillStyle = '#ff5d73';
    c.beginPath();
    c.moveTo(15, 25);
    c.bezierCurveTo(-6, 11, 4, -5, 15, 6);
    c.bezierCurveTo(26, -5, 36, 11, 15, 25);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(7, 6, 4, 4);
  });
  canvasTex(scene, 'heart-empty', 30, 26, (c) => {
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(15, 23);
    c.bezierCurveTo(-3, 11, 5, -2, 15, 8);
    c.bezierCurveTo(25, -2, 33, 11, 15, 23);
    c.stroke();
  });
  canvasTex(scene, 'flag', 70, 120, (c) => {
    c.fillStyle = '#e8e8f0'; c.fillRect(4, 0, 6, 120);
    c.fillStyle = '#3ee6a4';
    c.beginPath(); c.moveTo(10, 6); c.lineTo(66, 22); c.lineTo(10, 40); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(30, 22, 6, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'girder', 64, 22, (c, w, h) => {
    c.fillStyle = '#c0462f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e2673f'; c.fillRect(0, 0, w, 4); c.fillRect(0, h - 4, w, 4);
    c.strokeStyle = '#8f2f22'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, h - 4); c.lineTo(32, 4); c.lineTo(64, h - 4); c.stroke();
    c.fillStyle = '#ffd9a8'; c.fillRect(30, 9, 4, 4);
  });
}

// A plank texture to scale: width = fraction × UNIT. `notches` draws its slices.
export function plankKey(scene, f, { notches = false, stub = false } = {}) {
  const key = `plank-${f.n}-${f.d}-${notches ? 'n' : ''}${stub ? 's' : ''}`;
  const w = Math.round((f.n / f.d) * UNIT), h = 20;
  return canvasTex(scene, key, w, h, (c) => {
    const base = stub ? '#8fa3c4' : '#d99a4e', dark = stub ? '#5c6d8c' : '#9a5d2b', light = stub ? '#c3d2ea' : '#f2c27e';
    c.fillStyle = dark; c.fillRect(0, 0, w, h);
    c.fillStyle = base; c.fillRect(1, 1, w - 2, h - 4);
    c.fillStyle = light; c.fillRect(2, 2, w - 4, 3);
    c.strokeStyle = 'rgba(90,50,20,0.35)'; c.lineWidth = 1;
    if (!stub) for (let y = 8; y < h - 4; y += 4) {
      c.beginPath(); c.moveTo(4, y); c.bezierCurveTo(w * 0.3, y - 2, w * 0.6, y + 2, w - 4, y); c.stroke();
    }
    if (notches && f.n > 1) {
      c.fillStyle = dark;
      for (let i = 1; i < f.n; i++) c.fillRect(Math.round((i * w) / f.n) - 1, 1, 2, h - 4);
    }
    // nail heads
    c.fillStyle = stub ? '#3d4a62' : '#6b3f1d';
    c.fillRect(3, h / 2 - 2, 3, 3); c.fillRect(w - 6, h / 2 - 2, 3, 3);
  });
}

// Building body (drawn straight into a Graphics object in the world)
export function drawBuilding(g, x, w, hue) {
  const palette = [
    [0x3b2a5c, 0x52407a, 0x2a1d42],
    [0x2f3f63, 0x435784, 0x202c47],
    [0x5a2f4f, 0x784068, 0x3e1f37],
    [0x2f4f4f, 0x3f6b68, 0x1f3534],
  ][hue % 4];
  const [body, ledge, shade] = palette;
  g.fillStyle(body).fillRect(x, ROOF_Y, w, H - ROOF_Y + 400);
  g.fillStyle(shade).fillRect(x + w - 10, ROOF_Y, 10, H - ROOF_Y + 400);
  g.fillStyle(ledge).fillRect(x - 4, ROOF_Y, w + 8, 12);
  g.fillStyle(0xffffff, 0.12).fillRect(x - 4, ROOF_Y, w + 8, 3);
  for (let wy = ROOF_Y + 34; wy < H + 300; wy += 46)
    for (let wx = x + 22; wx < x + w - 40; wx += 44) {
      const lit = ((wx * 7 + wy * 13) % 5) < 2;
      g.fillStyle(lit ? 0xffd98a : 0x1c1430, lit ? 0.9 : 0.8).fillRect(wx, wy, 18, 24);
    }
}
