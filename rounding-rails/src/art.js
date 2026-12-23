// Rounding Rails art: a top-down countryside railway, all drawn here.
import { canvasTex, rr, commonArt } from '../../shared/common-art.js';

export const LANES = [248, 350, 452];
export const TRACK_H = 46;

export function makeArt(scene) {
  commonArt(scene);

  canvasTex(scene, 'grass', 256, 256, (c, w, h) => {
    c.fillStyle = '#5fbf5a'; c.fillRect(0, 0, w, h);
    let s = 3;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < 0.5 ? '#54b04f' : '#6fcf67';
      const x = r() * w, y = r() * h;
      c.fillRect(x, y, 2, 5 + r() * 4);
    }
    for (let i = 0; i < 18; i++) {
      c.fillStyle = ['#fff6e4', '#ffd35c', '#ff8fb0'][i % 3];
      const x = r() * w, y = r() * h;
      c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill();
    }
  });

  canvasTex(scene, 'night-grass', 256, 256, (c, w, h) => {
    c.fillStyle = '#24435a'; c.fillRect(0, 0, w, h);
    let s = 5;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < 0.5 ? '#1f3b50' : '#2c5068';
      c.fillRect(r() * w, r() * h, 2, 5 + r() * 4);
    }
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(190,255,140,0.8)';
      c.beginPath(); c.arc(r() * w, r() * h, 1.6, 0, Math.PI * 2); c.fill(); // fireflies
    }
  });

  // One horizontal track: gravel bed, wooden sleepers, two steel rails. Tiles along x.
  canvasTex(scene, 'track', 64, TRACK_H, (c, w, h) => {
    c.fillStyle = '#b9a58a'; c.fillRect(0, 2, w, h - 4);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = i % 2 ? '#a8937a' : '#cbb89c';
      c.fillRect((i * 37) % w, (i * 23) % h, 3, 3);
    }
    c.fillStyle = '#7a4b2a';
    for (const x of [6, 38]) { c.fillRect(x, 4, 14, h - 8); c.fillStyle = '#93603a'; c.fillRect(x, 4, 14, 3); c.fillStyle = '#7a4b2a'; }
    for (const y of [12, h - 15]) {
      c.fillStyle = '#5d6577'; c.fillRect(0, y, w, 5);
      c.fillStyle = '#c9d1e0'; c.fillRect(0, y, w, 2);
    }
  });

  // Locomotive, top-down, facing right
  canvasTex(scene, 'loco', 156, 74, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.25)'; rr(c, 6, 10, 146, 62, 16); c.fill();
    c.fillStyle = '#2b2440'; rr(c, 2, 4, 146, 62, 16); c.fill();
    c.fillStyle = '#ff5d73'; rr(c, 6, 8, 138, 54, 14); c.fill();          // body
    c.fillStyle = '#ff8597'; rr(c, 10, 11, 130, 14, 7); c.fill();          // shine
    c.fillStyle = '#ffc83d'; rr(c, 8, 16, 46, 38, 8); c.fill();            // cab roof
    c.fillStyle = '#ffe08a'; rr(c, 12, 19, 38, 10, 5); c.fill();
    c.fillStyle = '#2b2440'; c.beginPath(); c.arc(108, 35, 11, 0, Math.PI * 2); c.fill(); // chimney
    c.fillStyle = '#4b4370'; c.beginPath(); c.arc(108, 35, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff6e4'; c.beginPath(); c.arc(80, 35, 6, 0, Math.PI * 2); c.fill();  // dome
    c.fillStyle = '#2b2440'; rr(c, 140, 14, 14, 42, 6); c.fill();          // cow catcher
    c.fillStyle = '#ffd35c';
    c.beginPath(); c.arc(148, 22, 4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(148, 48, 4, 0, Math.PI * 2); c.fill();
  });

  // Wagon with a crate load
  canvasTex(scene, 'wagon', 124, 66, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.25)'; rr(c, 6, 8, 116, 56, 12); c.fill();
    c.fillStyle = '#2b2440'; rr(c, 2, 4, 116, 56, 12); c.fill();
    c.fillStyle = '#4fc3ff'; rr(c, 6, 8, 108, 48, 10); c.fill();
    c.fillStyle = '#7fd6ff'; rr(c, 10, 11, 100, 10, 5); c.fill();
    c.fillStyle = '#2b2440'; c.fillRect(118, 28, 6, 8); // coupling
  });

  canvasTex(scene, 'tree', 96, 96, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(54, 56, 38, 0, Math.PI * 2); c.fill();
    const blobs = [[48, 48, 34, '#2f8f4e'], [36, 40, 22, '#3aa65b'], [60, 38, 20, '#3aa65b'], [52, 58, 22, '#36a057'], [42, 34, 10, '#5cc777'], [60, 30, 7, '#5cc777']];
    for (const [x, y, r, col] of blobs) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  });
  canvasTex(scene, 'bush', 54, 40, (c) => {
    for (const [x, y, r, col] of [[18, 22, 14, '#3e9a53'], [34, 20, 15, '#45ad5d'], [26, 14, 9, '#69cc80']]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#ff8fb0'; c.beginPath(); c.arc(20, 18, 2.5, 0, Math.PI * 2); c.arc(36, 24, 2.5, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'house', 120, 92, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(10, 12, 108, 78);
    c.fillStyle = '#c4553c'; c.fillRect(4, 4, 108, 78);
    c.fillStyle = '#e0704f'; c.fillRect(4, 4, 108, 39);                     // lit roof half
    c.fillStyle = '#8f3a2a'; c.fillRect(4, 41, 108, 4);                     // ridge
    c.fillStyle = '#d8cfc0'; c.fillRect(80, 12, 14, 14);                    // chimney
    c.strokeStyle = 'rgba(0,0,0,0.12)';
    for (let x = 12; x < 110; x += 10) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, 82); c.stroke(); }
  });
  canvasTex(scene, 'pond', 150, 80, (c) => {
    c.fillStyle = '#3f8fd1'; c.beginPath(); c.ellipse(75, 40, 72, 36, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6ab7ec'; c.beginPath(); c.ellipse(70, 34, 52, 22, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4fb36a'; c.beginPath(); c.arc(104, 48, 7, 0, Math.PI * 2); c.arc(46, 30, 5, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'rock', 60, 52, (c) => {
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(32, 32, 26, 18, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7d7f90';
    c.beginPath(); c.moveTo(8, 34); c.lineTo(16, 12); c.lineTo(36, 6); c.lineTo(52, 18); c.lineTo(54, 36); c.lineTo(36, 46); c.lineTo(14, 44); c.closePath(); c.fill();
    c.fillStyle = '#a2a5b8';
    c.beginPath(); c.moveTo(16, 14); c.lineTo(36, 8); c.lineTo(46, 18); c.lineTo(28, 24); c.closePath(); c.fill();
  });
  canvasTex(scene, 'headlight', 360, 180, (c, w, h) => {
    const g = c.createRadialGradient(0, h / 2, 10, 0, h / 2, w);
    g.addColorStop(0, 'rgba(255,240,180,0.55)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, h / 2 - 12); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(0, h / 2 + 12); c.closePath(); c.fill();
  });
  canvasTex(scene, 'station', 260, 330, (c, w, h) => {
    c.fillStyle = '#d8cfc0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c2b7a5';
    for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? 0 : 20; x < w; x += 40) c.fillRect(x, y, 38, 22);
    c.fillStyle = '#ffc83d'; c.fillRect(0, 0, 8, h);
    c.fillStyle = '#3aa65b'; c.fillRect(40, 20, 180, 60);
    c.fillStyle = '#2f8f4e'; c.fillRect(40, 70, 180, 10);
  });
}
