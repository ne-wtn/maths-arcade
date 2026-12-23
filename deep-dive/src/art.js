// Deep Dive art: ocean, submarine, sea life and sonar icons. All drawn here.
import { canvasTex, rr, commonArt } from '../../shared/common-art.js';

export const SURF_Y = 104;  // sea level (0 m)
export const M = 34;        // pixels per metre

export function makeArt(scene) {
  commonArt(scene);

  canvasTex(scene, 'sea', 960, 540, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, SURF_Y);
    sky.addColorStop(0, '#8fd8ff'); sky.addColorStop(1, '#d6f3ff');
    c.fillStyle = sky; c.fillRect(0, 0, w, SURF_Y);
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y, s] of [[140, 40, 1], [520, 30, 0.8], [800, 52, 1.1]]) {
      c.beginPath(); c.ellipse(x, y, 34 * s, 12 * s, 0, 0, Math.PI * 2); c.ellipse(x + 26 * s, y - 6 * s, 22 * s, 12 * s, 0, 0, Math.PI * 2); c.fill();
    }
    const sea = c.createLinearGradient(0, SURF_Y, 0, h);
    sea.addColorStop(0, '#2fc6e0'); sea.addColorStop(0.35, '#1f8fc4'); sea.addColorStop(0.75, '#14548f'); sea.addColorStop(1, '#0b2c5e');
    c.fillStyle = sea; c.fillRect(0, SURF_Y, w, h - SURF_Y);
    // light rays
    c.fillStyle = 'rgba(255,255,255,0.06)';
    for (const x of [120, 330, 600, 820]) {
      c.beginPath(); c.moveTo(x, SURF_Y); c.lineTo(x + 60, SURF_Y); c.lineTo(x - 40, h); c.lineTo(x - 140, h); c.closePath(); c.fill();
    }
    // seabed
    c.fillStyle = '#c9a66b';
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 40) c.lineTo(x, h - 14 - Math.sin(x / 70) * 6);
    c.lineTo(w, h); c.closePath(); c.fill();
  });

  canvasTex(scene, 'wave', 128, 16, (c, w) => {
    c.fillStyle = '#e8fbff';
    c.beginPath(); c.moveTo(0, 16);
    for (let x = 0; x <= w; x += 4) c.lineTo(x, 8 + Math.sin((x / w) * Math.PI * 2) * 4);
    c.lineTo(w, 16); c.closePath(); c.fill();
  });

  // Submarine, side view, facing right
  canvasTex(scene, 'sub', 130, 86, (c) => {
    // propeller
    c.fillStyle = '#5d6577'; c.fillRect(6, 44, 14, 6);
    c.fillStyle = '#ff8a5b'; c.beginPath(); c.ellipse(8, 38, 5, 11, 0, 0, Math.PI * 2); c.ellipse(8, 56, 5, 11, 0, 0, Math.PI * 2); c.fill();
    // hull
    c.fillStyle = '#c98a10'; c.beginPath(); c.ellipse(68, 50, 50, 26, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffc83d'; c.beginPath(); c.ellipse(68, 47, 48, 24, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(62, 36, 32, 8, 0, 0, Math.PI * 2); c.fill();
    // tower + periscope
    c.fillStyle = '#ffc83d'; rr(c, 52, 12, 30, 20, 8); c.fill();
    c.fillStyle = '#e0a52a'; c.fillRect(52, 26, 30, 4);
    c.fillStyle = '#5d6577'; c.fillRect(72, 2, 5, 12); c.fillRect(72, 2, 12, 5);
    // portholes
    for (const x of [60, 84]) {
      c.fillStyle = '#5d6577'; c.beginPath(); c.arc(x, 48, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#7fe0ff'; c.beginPath(); c.arc(x, 48, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(x - 4, 44, 3, 3);
    }
    // claw arm (front, below)
    c.strokeStyle = '#5d6577'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(100, 62); c.lineTo(114, 72); c.stroke();
    c.beginPath(); c.moveTo(114, 72); c.lineTo(124, 68); c.moveTo(114, 72); c.lineTo(122, 80); c.stroke();
    // headlight
    c.fillStyle = '#fff6c4'; c.beginPath(); c.arc(116, 46, 5, 0, Math.PI * 2); c.fill();
  });

  canvasTex(scene, 'clam', 60, 46, (c) => {
    c.fillStyle = '#7a5b9e'; c.beginPath(); c.ellipse(30, 34, 26, 10, 0, 0, Math.PI * 2); c.fill();      // bottom shell
    c.fillStyle = '#9b7bc8'; c.beginPath(); c.ellipse(30, 32, 24, 8, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#b89be0'; c.beginPath(); c.ellipse(30, 16, 24, 12, -0.25, Math.PI, 0); c.fill();     // open lid
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(30, 27, 8, 0, Math.PI * 2); c.fill();                 // pearl
    c.fillStyle = 'rgba(255,255,255,1)'; c.beginPath(); c.arc(27, 24, 2.5, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'clam-shut', 60, 46, (c) => {
    c.fillStyle = '#5c4478'; c.beginPath(); c.ellipse(30, 32, 26, 12, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a2a52'; c.lineWidth = 2; c.beginPath(); c.moveTo(6, 32); c.lineTo(54, 32); c.stroke();
  });
  canvasTex(scene, 'ledge', 80, 26, (c) => {
    c.fillStyle = '#3d4a62'; rr(c, 0, 4, 80, 22, 10); c.fill();
    c.fillStyle = '#56657f'; rr(c, 4, 4, 72, 8, 4); c.fill();
  });
  canvasTex(scene, 'crystal', 40, 54, (c) => {
    const shard = (x, y, w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w / 2, y); c.lineTo(x + w, y + h); c.closePath(); c.fill(); };
    shard(4, 18, 14, 34, '#6fe3ff'); shard(14, 2, 16, 50, '#a8f0ff'); shard(24, 16, 12, 36, '#4fc3ff');
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(20, 12, 3, 14);
  });
  canvasTex(scene, 'jelly', 64, 84, (c) => {
    c.strokeStyle = 'rgba(255,170,210,0.8)'; c.lineWidth = 3; c.lineCap = 'round';
    for (const x of [16, 26, 36, 46]) { c.beginPath(); c.moveTo(x, 34); c.bezierCurveTo(x - 6, 50, x + 6, 62, x - 2, 80); c.stroke(); }
    c.fillStyle = 'rgba(255,120,190,0.85)'; c.beginPath(); c.arc(32, 32, 26, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,200,230,0.9)'; c.beginPath(); c.ellipse(24, 20, 8, 5, -0.4, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'fish', 34, 20, (c) => {
    c.fillStyle = '#ff8a5b'; c.beginPath(); c.ellipse(18, 10, 13, 8, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(6, 10); c.lineTo(0, 3); c.lineTo(0, 17); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(25, 8, 2.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1d1530'; c.beginPath(); c.arc(25.5, 8, 1.2, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'weed', 30, 130, (c) => {
    c.strokeStyle = '#2f9e5a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(15, 130); c.bezierCurveTo(0, 95, 30, 60, 12, 6); c.stroke();
    c.fillStyle = '#3fbf6d';
    for (const [x, y] of [[10, 100], [20, 70], [8, 44], [18, 20]]) { c.beginPath(); c.ellipse(x, y, 8, 4, 0.6, 0, Math.PI * 2); c.fill(); }
  });
  // sonar icons (grid mode)
  canvasTex(scene, 'sub-icon', 56, 36, (c) => {
    c.fillStyle = '#ffc83d'; c.beginPath(); c.ellipse(30, 22, 22, 11, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffc83d'; rr(c, 22, 6, 14, 10, 4); c.fill();
    c.fillStyle = '#7fe0ff'; c.beginPath(); c.arc(36, 22, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ff8a5b'; c.fillRect(4, 18, 6, 8);
  });
  canvasTex(scene, 'wreck', 50, 36, (c) => {
    c.fillStyle = '#8a6a4a'; c.beginPath(); c.moveTo(2, 18); c.lineTo(48, 14); c.lineTo(40, 32); c.lineTo(10, 32); c.closePath(); c.fill();
    c.fillStyle = '#6b4f35'; c.fillRect(22, 0, 4, 16);
    c.fillStyle = '#d8cfc0'; c.beginPath(); c.moveTo(26, 2); c.lineTo(38, 12); c.lineTo(26, 12); c.closePath(); c.fill();
  });
  canvasTex(scene, 'shark', 70, 36, (c) => {
    c.fillStyle = '#7d8aa3'; c.beginPath(); c.ellipse(36, 20, 28, 10, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(34, 12); c.lineTo(42, 0); c.lineTo(46, 13); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(10, 20); c.lineTo(0, 8); c.lineTo(2, 32); c.closePath(); c.fill();
    c.fillStyle = '#c9d1e0'; c.beginPath(); c.ellipse(40, 24, 18, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1d1530'; c.beginPath(); c.arc(54, 17, 2, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'beacon', 24, 24, (c) => {
    c.fillStyle = '#ff5d73'; c.beginPath(); c.arc(12, 12, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(12, 12, 4, 0, Math.PI * 2); c.fill();
  });
}
