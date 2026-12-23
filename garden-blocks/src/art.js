// Garden Blocks art: a sunny garden, soil and turf tiles, rocks, flowers and Buzz the bee.
import { canvasTex, rr, commonArt } from '../../shared/common-art.js';

export const CELL = 42;
export const GX = 46, GY = 150; // top-left of the garden grid

export function makeArt(scene) {
  commonArt(scene);

  canvasTex(scene, 'garden-bg', 960, 540, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, 130);
    sky.addColorStop(0, '#7fd3ff'); sky.addColorStop(1, '#c9efff');
    c.fillStyle = sky; c.fillRect(0, 0, w, 130);
    c.fillStyle = 'rgba(255,255,255,0.95)';
    for (const [x, y, s] of [[560, 40, 1], [760, 70, 0.8], [380, 84, 0.7]]) {
      c.beginPath(); c.ellipse(x, y, 40 * s, 14 * s, 0, 0, Math.PI * 2); c.ellipse(x + 30 * s, y - 8 * s, 26 * s, 14 * s, 0, 0, Math.PI * 2); c.fill();
    }
    // hills
    c.fillStyle = '#8fd46a';
    c.beginPath(); c.moveTo(0, 130); c.quadraticCurveTo(240, 70, 480, 130); c.quadraticCurveTo(720, 80, 960, 128); c.lineTo(960, 140); c.lineTo(0, 140); c.fill();
    const g = c.createLinearGradient(0, 128, 0, h);
    g.addColorStop(0, '#78c850'); g.addColorStop(1, '#5aa83e');
    c.fillStyle = g; c.fillRect(0, 128, w, h - 128);
    let s = 7;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < 0.5 ? '#6cbc47' : '#86d35d';
      c.fillRect(r() * w, 130 + r() * (h - 130), 2, 5 + r() * 4);
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = ['#fff6e4', '#ffd35c', '#ff8fb0'][i % 3];
      c.beginPath(); c.arc(r() * w, 140 + r() * (h - 140), 2.4, 0, Math.PI * 2); c.fill();
    }
  });

  canvasTex(scene, 'soil', CELL, CELL, (c, w, h) => {
    c.fillStyle = '#8a5a36'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9c6a42'; c.fillRect(2, 2, w - 4, h - 4);
    c.fillStyle = '#7a4c2c';
    for (const [x, y] of [[8, 10], [28, 8], [18, 26], [34, 32], [6, 34]]) c.fillRect(x, y, 3, 2);
  });
  canvasTex(scene, 'turf', CELL, CELL, (c, w, h) => {
    c.fillStyle = '#3f9e3a'; rr(c, 1, 1, w - 2, h - 2, 6); c.fill();
    c.fillStyle = '#5cc24e'; rr(c, 2, 2, w - 4, h - 7, 5); c.fill();
    c.fillStyle = '#7fdc6a';
    for (const [x, y] of [[8, 8], [20, 14], [30, 7], [12, 24], [27, 26]]) { c.fillRect(x, y, 2, 7); c.fillRect(x + 3, y + 2, 2, 5); }
  });
  canvasTex(scene, 'rock', CELL, CELL, (c, w, h) => {
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(22, 30, 17, 8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8a8d9e';
    c.beginPath(); c.moveTo(6, 30); c.lineTo(11, 12); c.lineTo(24, 7); c.lineTo(36, 14); c.lineTo(38, 29); c.lineTo(24, 36); c.closePath(); c.fill();
    c.fillStyle = '#b1b4c4'; c.beginPath(); c.moveTo(12, 14); c.lineTo(24, 9); c.lineTo(30, 16); c.lineTo(18, 20); c.closePath(); c.fill();
  });
  const flower = (key, petal, mid) => canvasTex(scene, key, 34, 34, (c) => {
    c.fillStyle = petal;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      c.beginPath(); c.ellipse(17 + Math.cos(a) * 8, 17 + Math.sin(a) * 8, 6, 4, a, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = mid; c.beginPath(); c.arc(17, 17, 5, 0, Math.PI * 2); c.fill();
  });
  flower('flower0', '#ff8fb0', '#ffd35c');
  flower('flower1', '#fff6e4', '#ffb02e');
  flower('flower2', '#b48cff', '#ffe08a');
  flower('flower3', '#ff6b5b', '#2b2440');

  // Buzz the bee
  canvasTex(scene, 'bee', 60, 48, (c) => {
    c.fillStyle = 'rgba(220,245,255,0.85)';
    c.beginPath(); c.ellipse(24, 12, 10, 13, -0.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(36, 12, 9, 12, 0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffc83d'; c.beginPath(); c.ellipse(30, 30, 20, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b2440';
    c.fillRect(20, 17, 5, 26); c.fillRect(31, 16, 5, 28);
    c.beginPath(); c.moveTo(10, 30); c.lineTo(2, 28); c.lineTo(10, 34); c.fill(); // stinger
    c.fillStyle = '#2b2440'; c.beginPath(); c.arc(46, 27, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(49, 24, 3.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b2440'; c.beginPath(); c.arc(50, 24, 1.7, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2b2440'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(48, 18); c.quadraticCurveTo(52, 8, 56, 8); c.stroke();
    c.strokeStyle = '#ff8fb0'; c.beginPath(); c.arc(48, 30, 3, 0.2, Math.PI - 0.4); c.stroke();
  });
}
