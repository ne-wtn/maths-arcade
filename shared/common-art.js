// Small textures every game uses: coin, hearts, a soft dot for particles.
export function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  draw(t.getContext(), w, h);
  t.refresh();
  return key;
}

export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function commonArt(scene) {
  canvasTex(scene, 'dot', 12, 12, (c) => {
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(6, 6, 6, 0, Math.PI * 2); c.fill();
  });
  canvasTex(scene, 'soft', 64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  canvasTex(scene, 'coin', 26, 26, (c) => {
    c.fillStyle = '#b8780f'; c.beginPath(); c.arc(13, 13, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffc83d'; c.beginPath(); c.arc(13, 12, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe9a3'; c.fillRect(9, 6, 3, 12);
  });
  canvasTex(scene, 'heart', 30, 26, (c) => {
    c.fillStyle = '#ff5d73';
    c.beginPath(); c.moveTo(15, 25);
    c.bezierCurveTo(-6, 11, 4, -5, 15, 6);
    c.bezierCurveTo(26, -5, 36, 11, 15, 25);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(7, 6, 4, 4);
  });
  canvasTex(scene, 'heart-empty', 30, 26, (c) => {
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(15, 23);
    c.bezierCurveTo(-3, 11, 5, -2, 15, 8);
    c.bezierCurveTo(25, -2, 33, 11, 15, 23);
    c.stroke();
  });
}

// HUD helpers: level pill with hearts (left) and coin counter (right).
export function hudTop(scene, { levelId, name, hearts, font, weight = 'normal', text }) {
  const fix = (o) => o.setScrollFactor(0).setDepth(300);
  const top = fix(scene.add.graphics());
  fix(text(scene, 34, 35, `${levelId}`, 24, { font, weight, color: '#ffc83d', origin: 0 }));
  const nm = fix(text(scene, 60, 35, name, 20, { weight: '900', origin: 0 }));
  const heartImgs = [];
  for (let i = 0; i < hearts; i++) heartImgs.push(fix(scene.add.image(nm.x + nm.width + 24 + i * 30, 35, 'heart')));
  const pillW = nm.x + nm.width + 24 + (hearts - 1) * 30 + 15 + 16 - 14;
  top.fillStyle(0x1d1530, 0.62).fillRoundedRect(14, 12, pillW, 46, 23);
  const cb = scene.add.graphics();
  cb.fillStyle(0x1d1530, 0.62).fillRoundedRect(960 - 196, 12, 130, 46, 23);
  fix(cb);
  fix(scene.add.image(960 - 170, 35, 'coin'));
  const coinText = fix(text(scene, 960 - 150, 35, '0', 22, { weight: '900', origin: 0 }));
  return {
    setHearts: (n) => heartImgs.forEach((h, i) => h.setTexture(i < n ? 'heart' : 'heart-empty')),
    setCoins: (n) => { coinText.setText(String(n)); scene.tweens.add({ targets: coinText, scale: 1.3, duration: 90, yoyo: true }); },
  };
}
