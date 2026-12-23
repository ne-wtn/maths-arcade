import '@fontsource/lilita-one';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import Phaser from 'phaser';
import { makeArt, LINE_Y, X0 } from './art.js';
import { LEVELS } from './canyon.js';
import { Play } from './play.js';
import { makeSave } from '../../shared/save.js';
import { makeTitle, makeSelect, loadCommon, W, H } from '../../shared/menus.js';
import { tameAudio } from '../../shared/audio.js';
import './style.css';

export const DISPLAY = 'Lilita One';
export const save = makeSave('pogo-canyon');

// Canyon backdrop shared by menus and play. Returns a tick(dt) for drifting layers.
export function canyon(scene, { kid = false } = {}) {
  scene.add.image(0, 0, 'csky').setOrigin(0).setDepth(0);
  const far = scene.add.tileSprite(0, 200, W, 300, 'mesa-far').setOrigin(0).setDepth(1);
  const near = scene.add.tileSprite(0, 250, W, 300, 'mesa-near').setOrigin(0).setDepth(2);
  const lava = scene.add.tileSprite(0, 440, W, 110, 'lava').setOrigin(0).setDepth(6);
  const glow = scene.add.rectangle(0, 380, W, 70, 0xff8a2b, 0.18).setOrigin(0).setDepth(5);
  scene.add.particles(0, 0, 'soft', {
    x: { min: 0, max: W }, y: 450, speedY: { min: -70, max: -30 }, speedX: { min: -10, max: 10 },
    scale: { start: 0.18, end: 0 }, lifespan: 2600, frequency: 120, tint: [0xffc83d, 0xff8a2b], blendMode: 'ADD',
  }).setDepth(7);
  let t = 0, k = null;
  if (kid) {
    scene.add.image(X0 - 100, LINE_Y, 'ledge').setOrigin(0.5, 0).setDepth(7.9);
    k = scene.add.image(X0 - 60, LINE_Y, 'kid').setOrigin(0.505, 1).setDepth(9);
  }
  return (dt) => {
    t += dt;
    far.tilePositionX += dt * 0.006;
    near.tilePositionX += dt * 0.012;
    lava.tilePositionX += dt * 0.02;
    lava.y = 440 + Math.sin(t / 900) * 3;
    glow.alpha = 0.15 + Math.sin(t / 500) * 0.05;
    if (k) {
      const ph = (t % 700) / 700;
      k.y = LINE_Y - Math.sin(ph * Math.PI) * 46;
      k.setTexture(ph < 0.08 || ph > 0.92 ? 'kid-squash' : 'kid');
    }
  };
}

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    loadCommon(this, ['boing', 'land', 'sizzle', 'geyser', 'crumble', 'rise']);
    this.load.audio('music-menu', '../music/menu.ogg');
    this.load.audio('music-1', '../music/stage1.ogg');
    this.load.audio('music-2', '../music/stage2.ogg');
    this.load.audio('music-boss', '../music/boss.ogg');
  }
  create() {
    makeArt(this);
    tameAudio(this);
    const q = new URLSearchParams(location.search);
    if (q.get('level')) this.scene.start('Play', { level: +q.get('level') });
    else this.scene.start('Title');
  }
}

const Title = makeTitle({
  font: DISPLAY,
  lines: [['POGO', '#ffc83d'], ['CANYON', '#fff6e4']],
  logoSize: 90, lineGap: 84, logoY: 128,
  tagline: 'Bounce in multiples. Miss and it’s lava.',
  taglineY: 236, playY: 310,
  chips: [['1 2 3', 'Spring'], ['↑ ↓', 'Bounces'], ['Space', 'Go']],
  music: 'music-menu',
  accent: 0xff8a2b, accentEdge: 0xb8561a,
  scenery: (scene) => canyon(scene, { kid: true }),
});

const Select = makeSelect({
  font: DISPLAY, levels: LEVELS, save, music: 'music-menu', title: 'Pick a canyon',
  colors: [0x3ee6a4, 0xffc83d, 0xff8a2b, 0x4fc3ff, 0xff5d73],
  scenery: (scene) => canyon(scene),
});

async function boot() {
  await Promise.all([document.fonts.load(`40px "${DISPLAY}"`), document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]).catch(() => {});
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#3a1747',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Select, Play],
  });
  window.pc = { game };
}
boot();
