import '@fontsource/titan-one';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import Phaser from 'phaser';
import { makeArt, W, H, ROOF_Y, drawBuilding, plankKey } from './art.js';
import { frac } from './fractions.js';
import { LEVELS } from './levels.js';
import { Play } from './play.js';
import { text, button, chipRow, star, muteButton } from '../../shared/ui.js';
import { makeSave } from '../../shared/save.js';
import { tameAudio } from '../../shared/audio.js';
import './style.css';

export const DISPLAY = 'Titan One';
export const save = makeSave('plank-runner');
const ASSET = '../';

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const bar = this.add.graphics();
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(0xffffff, 0.2).fillRoundedRect(W / 2 - 150, H / 2 - 6, 300, 12, 6);
      bar.fillStyle(0xffc83d).fillRoundedRect(W / 2 - 150, H / 2 - 6, Math.max(12, 300 * p), 12, 6);
    });
    for (const [k, w, h] of [['hero-run', 120, 150], ['hero-idle', 120, 150], ['hero-walk', 120, 150], ['drone', 110, 110]])
      this.load.spritesheet(k, `${ASSET}sprites/${k}.png`, { frameWidth: w, frameHeight: h });
    this.load.image('crate', `${ASSET}sprites/crate.png`);
    this.load.image('cone', `${ASSET}sprites/cone.png`);
    for (const s of ['jump', 'land', 'pickup', 'place', 'correct', 'snap', 'error', 'fall', 'coin', 'fanfare', 'click'])
      this.load.audio(s, `${ASSET}sfx/${s}.wav`);
    this.load.audio('music-menu', `${ASSET}music/menu.ogg`);
    this.load.audio('music-1', `${ASSET}music/stage1.ogg`);
    this.load.audio('music-2', `${ASSET}music/stage2.ogg`);
  }
  create() {
    makeArt(this);
    tameAudio(this);
    this.anims.create({ key: 'run', frames: this.anims.generateFrameNumbers('hero-run'), frameRate: 18, repeat: -1 });
    this.anims.create({ key: 'walk', frames: this.anims.generateFrameNumbers('hero-walk'), frameRate: 12, repeat: -1 });
    this.anims.create({ key: 'idle', frames: this.anims.generateFrameNumbers('hero-idle'), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'drone-tick', frames: this.anims.generateFrameNumbers('drone'), frameRate: 10, repeat: -1 });
    const q = new URLSearchParams(location.search);
    if (q.get('level')) this.scene.start('Play', { level: +q.get('level') });
    else this.scene.start('Title');
  }
}

export function playMusic(scene, key) {
  const cur = scene.game.registry.get('music');
  if (cur && cur.key === key && cur.isPlaying) return;
  if (cur) cur.stop();
  const m = scene.sound.add(key, { loop: true, volume: 0.32 });
  m.play();
  scene.game.registry.set('music', m);
}

// Shared backdrop: sky + two parallax skylines (fixed to the camera).
export function backdrop(scene) {
  scene.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0);
  const far = scene.add.tileSprite(0, H - 330, W, 360, 'city-far').setOrigin(0).setScrollFactor(0);
  const near = scene.add.tileSprite(0, H - 270, W, 360, 'city-near').setOrigin(0).setScrollFactor(0);
  return { far, near };
}

class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    playMusic(this, 'music-menu');
    this.bg = backdrop(this);
    const g = this.add.graphics();
    drawBuilding(g, -10, 520, 0);
    drawBuilding(g, 660, 400, 2);
    // a plank bridging the two roofs, like the game
    this.add.image(510, ROOF_Y, plankKey(this, frac(1, 2), { notches: true })).setOrigin(0, 0);
    this.hero = this.add.sprite(300, ROOF_Y + 3, 'hero-run').setOrigin(0.5, 1).setScale(0.78).play('run');
    this.add.image(880, ROOF_Y, 'cone').setOrigin(0.5, 1).setScale(0.5);

    const logo = this.add.container(W / 2, 128);
    const l1 = text(this, 0, -44, 'PLANK', 92, { font: DISPLAY, weight: 'normal', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 14 });
    const l2 = text(this, 0, 42, 'RUNNER', 92, { font: DISPLAY, weight: 'normal', color: '#fff6e4', stroke: '#1d1530', strokeThickness: 14 });
    logo.add([l1, l2]);
    logo.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: logo, scale: 1, alpha: 1, duration: 650, ease: 'Back.out' });
    this.tweens.add({ targets: l1, angle: { from: -2, to: 2 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: l2, angle: { from: 2, to: -2 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    text(this, W / 2, 238, "Bridge the gap. Don't fall short.", 24, { stroke: '#1d1530', strokeThickness: 6, weight: '900' });

    const play = button(this, W / 2, 312, 'PLAY', { font: DISPLAY, size: 32 });
    this.tweens.add({ targets: play, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const go = () => this.scene.start('Select');
    play.on('click', go);
    this.input.keyboard.once('keydown-ENTER', go);
    this.input.keyboard.once('keydown-SPACE', go);

    chipRow(this, W / 2, 500, [['← →', 'Run'], ['Space', 'Jump'], ['E', 'Lay plank'], ['Q', 'Switch']]);
    muteButton(this);
  }
  update(_, dt) {
    this.bg.far.tilePositionX += dt * 0.01;
    this.bg.near.tilePositionX += dt * 0.025;
  }
}

class Select extends Phaser.Scene {
  constructor() { super('Select'); }
  create() {
    playMusic(this, 'music-menu');
    this.bg = backdrop(this);
    this.add.rectangle(0, 0, W, H, 0x1d1530, 0.35).setOrigin(0);
    text(this, W / 2, 70, 'Pick a run', 48, { font: DISPLAY, weight: 'normal', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 10 });
    const data = save.get();
    const cw = 164, ch = 236, gap = 18;
    const x0 = W / 2 - (5 * cw + 4 * gap) / 2 + cw / 2;
    this.cards = [];
    LEVELS.forEach((L, i) => {
      const locked = L.id > data.unlocked;
      const c = this.add.container(x0 + i * (cw + gap), 280);
      const g = this.add.graphics();
      const R = 22, inset = 8;
      g.fillStyle(0x1d1530, 0.85).fillRoundedRect(-cw / 2, -ch / 2, cw, ch, R);
      g.fillStyle(locked ? 0x3a3150 : [0x3ee6a4, 0x4fc3ff, 0xffc83d, 0xff8a5b, 0xff5d73][i], locked ? 1 : 0.95)
        .fillRoundedRect(-cw / 2 + inset, -ch / 2 + inset, cw - inset * 2, 110, R - inset);
      c.add(g);
      c.add(text(this, 0, -ch / 2 + inset + 55, String(L.id), 64, { font: DISPLAY, weight: 'normal', color: locked ? '#6d6385' : '#1d1530' }));
      c.add(text(this, 0, 18, L.name, 21, { weight: '900', color: locked ? '#8a80a0' : '#fff6e4' }));
      const sg = this.add.graphics();
      const st = data.stars[L.id] || 0;
      for (let s = 0; s < 3; s++) star(sg, (s - 1) * 34, 62, 13, s < st);
      c.add(sg);
      if (locked) {
        const lg = this.add.graphics();
        lg.lineStyle(6, 0x6d6385).beginPath(); lg.arc(0, -30, 13, Math.PI, 0); lg.strokePath();
        lg.fillStyle(0x6d6385).fillRoundedRect(-19, -32, 38, 30, 6);
        c.add(lg);
        c.list[1].setVisible(false);
      } else {
        c.setSize(cw, ch).setInteractive({ useHandCursor: true });
        c.on('pointerover', () => this.tweens.add({ targets: c, y: 270, duration: 120 }));
        c.on('pointerout', () => this.tweens.add({ targets: c, y: 280, duration: 120 }));
        c.on('pointerdown', () => this.start(L.id));
      }
      this.cards.push(c);
    });
    for (let k = 1; k <= 5; k++)
      this.input.keyboard.on(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'][k - 1]}`, () => k <= data.unlocked && this.start(k));
    const back = button(this, W / 2, 470, 'Back', { w: 160, h: 50, size: 22, fill: 0x52407a, edge: 0x2a1d42 });
    back.on('click', () => this.scene.start('Title'));
    muteButton(this);
  }
  start(level) {
    this.sound.play('click', { volume: 0.6 });
    this.scene.start('Play', { level });
  }
  update(_, dt) {
    this.bg.far.tilePositionX += dt * 0.01;
    this.bg.near.tilePositionX += dt * 0.025;
  }
}

async function boot() {
  await Promise.all([
    document.fonts.load(`40px "${DISPLAY}"`),
    document.fonts.load('900 20px Nunito'),
    document.fonts.load('800 20px Nunito'),
  ]).catch(() => {});
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#2b1d58',
    pixelArt: false,
    physics: { default: 'arcade', arcade: { gravity: { y: 1500 }, debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Select, Play],
  });
  window.pr = { game };
}
boot();
