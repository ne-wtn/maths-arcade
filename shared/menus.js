// Title screen, level select and end card shared by games 2–5.
import Phaser from 'phaser';
import { text, button, chipRow, star, muteButton } from './ui.js';

export const W = 960, H = 540;

export function playMusic(scene, key, volume = 0.3) {
  const cur = scene.game.registry.get('music');
  if (cur && cur.key === key && cur.isPlaying) return;
  if (cur) cur.stop();
  const m = scene.sound.add(key, { loop: true, volume });
  m.play();
  scene.game.registry.set('music', m);
}

// Load the shared sounds every game uses, from public/.
export function loadCommon(scene, extra = []) {
  for (const s of ['correct', 'error', 'coin', 'fanfare', 'click', ...extra]) scene.load.audio(s, `../sfx/${s}.wav`);
}

/**
 * opts: { font, lines: [[text, color], …], tagline, chips: [[key, label], …],
 *         music, scenery(scene) → optional update(dt) fn, accent }
 */
export function makeTitle(opts) {
  return class Title extends Phaser.Scene {
    constructor() { super('Title'); }
    create() {
      playMusic(this, opts.music);
      this.tick = opts.scenery(this) || null;
      const logo = this.add.container(W / 2, opts.logoY ?? 130).setDepth(50);
      const n = opts.lines.length;
      opts.lines.forEach(([str, color], i) => {
        const t = text(this, 0, (i - (n - 1) / 2) * (opts.lineGap ?? 86), str, opts.logoSize ?? 84, {
          font: opts.font, weight: opts.weight ?? 'normal', color, stroke: '#1d1530', strokeThickness: 14,
        });
        logo.add(t);
        this.tweens.add({ targets: t, angle: { from: i % 2 ? 2 : -2, to: i % 2 ? -2 : 2 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      });
      logo.setScale(0.6).setAlpha(0);
      this.tweens.add({ targets: logo, scale: 1, alpha: 1, duration: 650, ease: 'Back.out' });
      text(this, W / 2, opts.taglineY ?? 240, opts.tagline, 24, { stroke: '#1d1530', strokeThickness: 6, weight: '900' }).setDepth(50);
      const play = button(this, W / 2, opts.playY ?? 314, 'PLAY', { font: opts.font, weight: opts.weight, size: 30, fill: opts.accent ?? 0xff5d73, edge: opts.accentEdge ?? 0xb83149 });
      play.setDepth(50);
      this.tweens.add({ targets: play, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const go = () => this.scene.start('Select');
      play.on('click', go);
      this.input.keyboard.once('keydown-ENTER', go);
      this.input.keyboard.once('keydown-SPACE', go);
      chipRow(this, W / 2, 500, opts.chips).forEach((c) => c.setDepth(50));
      muteButton(this);
    }
    update(_, dt) { if (this.tick) this.tick(dt); }
  };
}

/** opts: { font, levels, save, music, scenery(scene), title, colors: [5 hex] } */
export function makeSelect(opts) {
  return class Select extends Phaser.Scene {
    constructor() { super('Select'); }
    create() {
      playMusic(this, opts.music);
      this.tick = opts.scenery(this) || null;
      this.add.rectangle(0, 0, W, H, 0x1d1530, 0.4).setOrigin(0).setDepth(40);
      text(this, W / 2, 70, opts.title ?? 'Pick a level', 46, { font: opts.font, weight: opts.weight ?? 'normal', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 10 }).setDepth(50);
      const data = opts.save.get();
      const cw = 164, ch = 236, gap = 18;
      const x0 = W / 2 - (5 * cw + 4 * gap) / 2 + cw / 2;
      opts.levels.forEach((L, i) => {
        const locked = L.id > data.unlocked;
        const c = this.add.container(x0 + i * (cw + gap), 280).setDepth(50);
        const g = this.add.graphics();
        const R = 22, inset = 8;
        g.fillStyle(0x1d1530, 0.88).fillRoundedRect(-cw / 2, -ch / 2, cw, ch, R);
        g.fillStyle(locked ? 0x3a3150 : opts.colors[i], 1).fillRoundedRect(-cw / 2 + inset, -ch / 2 + inset, cw - inset * 2, 110, R - inset);
        c.add(g);
        const num = text(this, 0, -ch / 2 + inset + 55, String(L.id), 60, { font: opts.font, weight: opts.weight ?? 'normal', color: locked ? '#6d6385' : '#1d1530' });
        c.add(num);
        c.add(text(this, 0, 18, L.name, 20, { weight: '900', color: locked ? '#8a80a0' : '#fff6e4', wrap: cw - 16 }));
        const sg = this.add.graphics();
        const st = data.stars[L.id] || 0;
        for (let s = 0; s < 3; s++) star(sg, (s - 1) * 34, 64, 13, s < st);
        c.add(sg);
        if (locked) {
          num.setVisible(false);
          const lg = this.add.graphics();
          lg.lineStyle(6, 0x6d6385).beginPath(); lg.arc(0, -30, 13, Math.PI, 0); lg.strokePath();
          lg.fillStyle(0x6d6385).fillRoundedRect(-19, -32, 38, 30, 6);
          c.add(lg);
        } else {
          c.setSize(cw, ch).setInteractive({ useHandCursor: true });
          c.on('pointerover', () => this.tweens.add({ targets: c, y: 270, duration: 120 }));
          c.on('pointerout', () => this.tweens.add({ targets: c, y: 280, duration: 120 }));
          c.on('pointerdown', () => this.start(L.id));
        }
      });
      ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((k, i) =>
        this.input.keyboard.on(`keydown-${k}`, () => i + 1 <= data.unlocked && this.start(i + 1)));
      const back = button(this, W / 2, 470, 'Back', { w: 160, h: 50, size: 22, fill: 0x52407a, edge: 0x2a1d42 });
      back.setDepth(50).on('click', () => this.scene.start('Title'));
      muteButton(this);
    }
    start(level) {
      this.sound.play('click', { volume: 0.6 });
      this.scene.start('Play', { level });
    }
    update(_, dt) { if (this.tick) this.tick(dt); }
  };
}

/**
 * End-of-level card, pinned to the screen (buttons included).
 * opts: { won, stars, font, title, line, hasNext, onNext, onReplay, onLevels }
 */
export function endCard(scene, opts) {
  const c = scene.add.container(W / 2, H / 2 - 10).setDepth(500);
  const dim = scene.add.rectangle(0, 10, W, H, 0x0d0818, 0.55);
  const g = scene.add.graphics();
  const w = 440, h = 330;
  g.fillStyle(0x1d1530, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 28);
  g.lineStyle(4, opts.won ? 0x3ee6a4 : 0xff5d73).strokeRoundedRect(-w / 2, -h / 2, w, h, 28);
  c.add([dim, g]);
  c.add(text(scene, 0, -112, opts.title, 38, { font: opts.font, weight: opts.weight ?? 'normal', color: opts.won ? '#3ee6a4' : '#ff5d73' }));
  if (opts.won) {
    const sg = scene.add.graphics();
    c.add(sg);
    for (let i = 0; i < 3; i++) {
      scene.time.delayedCall(250 + i * 250, () => {
        star(sg, (i - 1) * 64, -48, 26, i < opts.stars);
        if (i < opts.stars) scene.sound.play('coin', { volume: 0.4 });
      });
    }
  }
  c.add(text(scene, 0, opts.won ? 2 : -36, opts.line, 22, { weight: '900', color: opts.won ? '#ffc83d' : '#fff6e4', wrap: 380 }));
  const next = opts.won && opts.hasNext;
  const b1 = button(scene, next ? -105 : 0, 66, next ? 'Next' : opts.won ? 'Replay' : 'Retry', {
    w: 180, h: 56, size: 24, fill: opts.won ? 0x3ee6a4 : 0xff5d73, edge: opts.won ? 0x1f9b6c : 0xb83149, color: opts.won ? '#1d1530' : '#fff6e4',
  });
  b1.on('click', next ? opts.onNext : opts.onReplay);
  c.add(b1);
  if (next) {
    const b2 = button(scene, 105, 66, 'Replay', { w: 180, h: 56, size: 24, fill: 0x52407a, edge: 0x2a1d42 });
    b2.on('click', opts.onReplay);
    c.add(b2);
  }
  const lv = button(scene, 0, 128, 'All levels', { w: 160, h: 40, size: 18, fill: 0x52407a, edge: 0x2a1d42 });
  lv.on('click', opts.onLevels);
  c.add(lv);
  scene.input.keyboard.once('keydown-ENTER', next ? opts.onNext : opts.onReplay);
  c.setScrollFactor(0, 0, true);
  c.setScale(0.85).setAlpha(0);
  scene.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
  return c;
}
