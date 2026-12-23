// Phaser UI bits shared by all five games: buttons, key chips, stars, mute toggle.
// Alignment rule: text beside text shares one size so baselines line up; corners
// are concentric (inner radius = outer radius − inset).
import { muted } from './save.js';

export const BODY = 'Nunito';

export function text(scene, x, y, str, size, opts = {}) {
  const { color = '#fff6e4', font = BODY, weight = '800', stroke, strokeThickness = 0, align = 'center', origin = 0.5, wrap } = opts;
  const t = scene.add.text(x, y, str, {
    fontFamily: font, fontSize: `${size}px`, fontStyle: weight, color, align,
    stroke: stroke || '#000', strokeThickness, wordWrap: wrap ? { width: wrap } : undefined,
  });
  t.setOrigin(origin, 0.5);
  return t;
}

// Rounded button: returns a container with .on('click')
export function button(scene, x, y, label, { w = 220, h = 62, fill = 0xff5d73, edge = 0xb83149, font, size = 28, color = '#fff6e4', weight } = {}) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const r = h / 2;
  g.fillStyle(edge).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r);
  g.fillStyle(fill).fillRoundedRect(-w / 2, -h / 2, w, h, r);
  // Highlight: even inset, top corners concentric with the button; tall enough that top and bottom corners never overlap.
  const inset = 6, top = r - inset, bottom = 8;
  g.fillStyle(0xffffff, 0.18).fillRoundedRect(-w / 2 + inset, -h / 2 + inset, w - inset * 2, top + bottom, { tl: top, tr: top, bl: bottom, br: bottom });
  const t = text(scene, 0, 0, label, size, { font: font || BODY, weight: weight ?? (font ? 'normal' : '900'), color });
  c.add([g, t]);
  c.setSize(w, h + 5);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => scene.tweens.add({ targets: c, scale: 1.06, duration: 120 }));
  c.on('pointerout', () => scene.tweens.add({ targets: c, scale: 1, duration: 120 }));
  c.on('pointerdown', () => {
    scene.sound.play('click', { volume: 0.6 });
    c.emit('click');
  });
  c.label = t;
  return c;
}

// Key chip: [Space] Jump — the cap and the label use the same font size.
export function chip(scene, x, y, key, label) {
  const c = scene.add.container(x, y);
  const size = 17;
  const k = text(scene, 0, 0, key, size, { color: '#1d1530', weight: '900', origin: 0 });
  const l = text(scene, 0, 0, label, size, { weight: '800', origin: 0 });
  const padX = 10, capH = 30, outerR = 19, inset = 4;
  const capW = k.width + padX * 2;
  const totalW = inset + capW + 10 + l.width + 14;
  const g = scene.add.graphics();
  g.fillStyle(0x1d1530, 0.55).fillRoundedRect(0, -(capH + inset * 2) / 2, totalW, capH + inset * 2, outerR);
  g.fillStyle(0xfff6e4).fillRoundedRect(inset, -capH / 2, capW, capH, outerR - inset);
  k.setPosition(inset + padX, 0);
  l.setPosition(inset + capW + 10, 0);
  c.add([g, k, l]);
  c.width = totalW;
  return c;
}

// Lay chips out centred on a row.
export function chipRow(scene, cx, y, pairs, gap = 12) {
  const chips = pairs.map(([k, l]) => chip(scene, 0, y, k, l));
  const total = chips.reduce((s, c) => s + c.width, 0) + gap * (chips.length - 1);
  let x = cx - total / 2;
  for (const c of chips) { c.x = x; x += c.width + gap; }
  return chips;
}

export function star(g, x, y, r, filled) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr });
  }
  if (filled) g.fillStyle(0xffc83d).fillPoints(pts, true);
  else g.fillStyle(0xffffff, 0.18).fillPoints(pts, true);
  g.lineStyle(2, filled ? 0xb8780f : 0xffffff, filled ? 1 : 0.35).strokePoints(pts, true);
}

// Speaker toggle in the top-right corner. M toggles too.
export function muteButton(scene, x = 924, y = 34) {
  scene.sound.mute = muted.get();
  const c = scene.add.container(x, y).setScrollFactor(0).setDepth(1000);
  const g = scene.add.graphics();
  const draw = () => {
    g.clear();
    g.fillStyle(0x1d1530, 0.55).fillCircle(0, 0, 22);
    g.fillStyle(0xfff6e4);
    g.fillRect(-11, -5, 6, 10);
    g.fillTriangle(-6, -5, 3, -12, 3, 12);
    g.fillTriangle(-6, 5, 3, -12, 3, 12);
    g.lineStyle(2.5, 0xfff6e4);
    if (scene.sound.mute) {
      g.lineBetween(7, -6, 15, 6); g.lineBetween(15, -6, 7, 6);
    } else {
      g.beginPath(); g.arc(4, 0, 7, -0.9, 0.9); g.strokePath();
      g.beginPath(); g.arc(4, 0, 12, -0.9, 0.9); g.strokePath();
    }
  };
  draw();
  c.add(g);
  c.setSize(44, 44).setInteractive({ useHandCursor: true });
  const toggle = () => { scene.sound.mute = !scene.sound.mute; muted.set(scene.sound.mute); draw(); };
  c.on('pointerdown', toggle);
  scene.input.keyboard.on('keydown-M', toggle);
  return c;
}
