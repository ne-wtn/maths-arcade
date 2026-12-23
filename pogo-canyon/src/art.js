// Pogo Canyon art: a volcanic canyon at sunset and a kid on a pogo stick. All drawn here.
import { canvasTex, rr, commonArt } from '../../shared/common-art.js';

export const LINE_Y = 392;   // top of the stepping stones
export const X0 = 128;       // number 0 (edge of the start ledge)
export const XT = 820;       // the flag

export function makeArt(scene) {
  commonArt(scene);

  canvasTex(scene, 'csky', 960, 540, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a1747');
    g.addColorStop(0.5, '#a0395a');
    g.addColorStop(0.8, '#ff8a4c');
    g.addColorStop(1, '#ffb45e');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sg = c.createRadialGradient(240, 300, 10, 240, 300, 150);
    sg.addColorStop(0, 'rgba(255,235,170,0.95)');
    sg.addColorStop(0.4, 'rgba(255,190,110,0.5)');
    sg.addColorStop(1, 'rgba(255,150,90,0)');
    c.fillStyle = sg; c.fillRect(0, 0, w, h);
  });

  const mesas = (key, color, base, peak, seed) => canvasTex(scene, key, 1024, 300, (c, w, h) => {
    let s = seed;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    c.fillStyle = color;
    c.beginPath(); c.moveTo(0, h);
    let x = 0;
    while (x < w) {
      const top = h - base - r() * peak;
      const bw = 80 + r() * 160;
      c.lineTo(x + 14, top); c.lineTo(x + bw - 14, top); c.lineTo(x + bw, h - base * 0.6);
      x += bw;
    }
    c.lineTo(w, h); c.closePath(); c.fill();
  });
  mesas('mesa-far', '#7a2f55', 90, 120, 11);
  mesas('mesa-near', '#4d1d3d', 50, 90, 29);

  canvasTex(scene, 'lava', 128, 64, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffd34d'); g.addColorStop(0.25, '#ff8a2b'); g.addColorStop(1, '#c8321e');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,240,160,0.55)';
    for (const [x, y, r] of [[20, 20, 7], [70, 34, 10], [108, 16, 6], [44, 50, 5]]) { c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.7, 0, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(120,20,10,0.35)';
    for (const [x, y] of [[90, 52], [10, 44], [60, 12]]) { c.beginPath(); c.ellipse(x, y, 10, 3, 0, 0, Math.PI * 2); c.fill(); }
  });

  // basalt stepping stone (pillar), top at y=0
  canvasTex(scene, 'stone', 50, 170, (c, w, h) => {
    c.fillStyle = '#2b1f33'; rr(c, 4, 6, w - 8, h, 8); c.fill();
    c.fillStyle = '#4a3a56'; rr(c, 6, 6, w - 12, h, 7); c.fill();
    c.fillStyle = '#6e5a80'; rr(c, 2, 0, w - 4, 16, 8); c.fill();
    c.fillStyle = '#8c77a0'; rr(c, 6, 2, w - 12, 5, 3); c.fill();
    c.strokeStyle = 'rgba(255,140,60,0.75)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(16, h - 10); c.lineTo(22, h - 40); c.lineTo(18, h - 60); c.stroke();
    c.beginPath(); c.moveTo(34, h - 6); c.lineTo(30, h - 30); c.stroke();
  });
  canvasTex(scene, 'ghost', 50, 20, (c, w, h) => {
    c.strokeStyle = 'rgba(160,255,210,0.9)'; c.lineWidth = 3; c.setLineDash([6, 5]);
    rr(c, 3, 3, w - 6, h - 6, 7); c.stroke();
  });
  canvasTex(scene, 'ledge', 200, 200, (c, w, h) => {
    c.fillStyle = '#3a2a45'; c.fillRect(0, 10, w, h);
    c.fillStyle = '#5b4870'; c.fillRect(0, 0, w, 18);
    c.fillStyle = '#7c6795'; c.fillRect(0, 0, w, 5);
    c.fillStyle = '#2b1f33';
    for (let y = 40; y < h; y += 34) for (let x = (y / 34) % 2 ? 0 : 30; x < w; x += 60) c.fillRect(x, y, 50, 4);
  });
  canvasTex(scene, 'island', 120, 170, (c, w, h) => {
    c.fillStyle = '#2b1f33'; rr(c, 6, 8, w - 12, h, 12); c.fill();
    c.fillStyle = '#4a3a56'; rr(c, 8, 8, w - 16, h, 10); c.fill();
    c.fillStyle = '#5fbf5a'; rr(c, 0, 0, w, 16, 8); c.fill();
    c.fillStyle = '#7fd67a'; rr(c, 6, 2, w - 12, 5, 3); c.fill();
  });
  canvasTex(scene, 'flag', 70, 110, (c) => {
    c.fillStyle = '#e8e8f0'; c.fillRect(6, 0, 6, 110);
    const sq = 10;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
      c.fillStyle = (x + y) % 2 ? '#1d1530' : '#fff6e4';
      c.fillRect(12 + x * sq, 6 + y * sq, sq, sq);
    }
  });
  canvasTex(scene, 'vent', 60, 40, (c, w, h) => {
    c.fillStyle = '#2b1f33';
    c.beginPath(); c.moveTo(0, h); c.lineTo(18, 8); c.lineTo(42, 8); c.lineTo(w, h); c.closePath(); c.fill();
    const g = c.createRadialGradient(30, 10, 2, 30, 10, 16);
    g.addColorStop(0, '#fff0a0'); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(30, 10, 14, 6, 0, 0, Math.PI * 2); c.fill();
  });

  // The pogo kid (front view): hands on the handlebar at chest height. `squash` compresses the spring.
  const kid = (key, squash) => canvasTex(scene, key, 90, 160, (c) => {
    const k = squash ? 12 : 0; // everything above the spring drops when squashed
    c.lineCap = 'round';
    // spring + rubber foot
    c.strokeStyle = '#c9d1e0'; c.lineWidth = 3;
    c.beginPath();
    const top = 116 + k, bot = 146, turns = 5;
    for (let i = 0; i <= turns * 2; i++) c.lineTo(i % 2 ? 54 : 36, top + ((bot - top) * i) / (turns * 2));
    c.stroke();
    c.fillStyle = '#1d1530'; rr(c, 39, 145, 13, 14, 5); c.fill();
    // pole
    c.fillStyle = '#5d6577'; c.fillRect(43, 50 + k, 5, 68);
    // legs (knees out) and shoes on the foot pegs
    c.strokeStyle = '#2f3f63'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(39, 84 + k); c.lineTo(squash ? 24 : 30, 98 + k); c.lineTo(34, 110 + k); c.stroke();
    c.beginPath(); c.moveTo(52, 84 + k); c.lineTo(squash ? 67 : 61, 98 + k); c.lineTo(57, 110 + k); c.stroke();
    c.fillStyle = '#2b2440'; c.fillRect(26, 112 + k, 40, 6);                // foot pegs
    c.fillStyle = '#1d1530'; rr(c, 26, 106 + k, 15, 8, 3); c.fill(); rr(c, 50, 106 + k, 15, 8, 3); c.fill();
    // body
    c.fillStyle = '#3ee6a4'; rr(c, 32, 46 + k, 27, 40, 11); c.fill();
    c.fillStyle = '#2bbd85'; c.fillRect(32, 76 + k, 27, 6);
    // handlebar across the chest, red grips
    c.fillStyle = '#2b2440'; c.fillRect(22, 60 + k, 47, 6);
    c.fillStyle = '#ff5d73'; rr(c, 16, 57 + k, 11, 12, 4); c.fill(); rr(c, 64, 57 + k, 11, 12, 4); c.fill();
    // arms: shoulders down to the grips
    c.strokeStyle = '#f2b48a'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(35, 51 + k); c.lineTo(23, 56 + k); c.lineTo(21, 61 + k); c.stroke();
    c.beginPath(); c.moveTo(56, 51 + k); c.lineTo(68, 56 + k); c.lineTo(70, 61 + k); c.stroke();
    // head, helmet, goggles, smile
    const hy = 28 + k;
    c.fillStyle = '#f2b48a'; c.beginPath(); c.arc(46, hy, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffc83d'; c.beginPath(); c.arc(46, hy - 3, 15, Math.PI * 1.02, Math.PI * 1.98); c.fill();
    c.fillStyle = '#e0a52a'; c.fillRect(31, hy - 4, 30, 3);
    c.fillStyle = '#4fc3ff'; rr(c, 36, hy - 1, 9, 7, 3); c.fill(); rr(c, 47, hy - 1, 9, 7, 3); c.fill();
    c.fillStyle = '#2b2440'; c.fillRect(44, hy + 1, 4, 2);
    c.fillStyle = '#ffffff'; c.fillRect(38, hy, 2, 2); c.fillRect(49, hy, 2, 2);
    c.strokeStyle = '#8a4b3a'; c.lineWidth = 2;
    c.beginPath(); c.arc(46, hy + 7, 4, 0.2, Math.PI - 0.2); c.stroke();
  });
  kid('kid', false);
  kid('kid-squash', true);
}
