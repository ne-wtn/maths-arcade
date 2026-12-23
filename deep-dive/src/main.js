import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import Phaser from 'phaser';
import { makeArt, SURF_Y } from './art.js';
import { LEVELS } from './deep.js';
import { Play } from './play.js';
import { makeSave } from '../../shared/save.js';
import { makeTitle, makeSelect, loadCommon, W, H } from '../../shared/menus.js';
import { tameAudio } from '../../shared/audio.js';
import './style.css';

export const DISPLAY = 'Fredoka';
export const save = makeSave('deep-dive');

// Ocean backdrop with waves, weed, fish and bubbles. Returns tick(dt).
export function ocean(scene, { sub = false } = {}) {
  scene.add.image(0, 0, 'sea').setOrigin(0).setDepth(0);
  const wave = scene.add.tileSprite(0, SURF_Y - 8, W, 16, 'wave').setOrigin(0).setDepth(1);
  for (let i = 0; i < 9; i++) {
    const w = scene.add.image(40 + i * 112 + (i % 2) * 30, H - 10, 'weed').setOrigin(0.5, 1).setDepth(2).setScale(0.7 + (i % 3) * 0.2);
    scene.tweens.add({ targets: w, angle: { from: -6, to: 6 }, duration: 1800 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  const fish = [];
  for (let i = 0; i < 6; i++) {
    const f = scene.add.image(Math.random() * W, 160 + Math.random() * 330, 'fish').setDepth(2).setAlpha(0.7).setScale(0.6 + Math.random() * 0.5);
    f.v = 20 + Math.random() * 40;
    fish.push(f);
  }
  scene.add.particles(0, 0, 'dot', {
    x: { min: 0, max: W }, y: H, speedY: { min: -60, max: -30 }, speedX: { min: -6, max: 6 },
    scale: { start: 0.25, end: 0.5 }, alpha: { start: 0.5, end: 0 }, lifespan: 7000, frequency: 260, tint: 0xd6f3ff,
  }).setDepth(3);
  let s = null, t = 0;
  if (sub) s = scene.add.image(200, 330, 'sub').setDepth(5);
  return (dt) => {
    t += dt;
    wave.tilePositionX += dt * 0.03;
    for (const f of fish) { f.x += (f.v * dt) / 1000; if (f.x > W + 40) { f.x = -40; f.y = 160 + Math.random() * 330; } }
    if (s) { s.y = 330 + Math.sin(t / 700) * 8; s.x = 200 + Math.sin(t / 2300) * 30; }
  };
}

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    loadCommon(this, ['ping', 'hurt', 'grab', 'step', 'bubbles']);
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
  font: DISPLAY, weight: '700',
  lines: [['DEEP DIVE', '#ffc83d'], ['SONAR', '#fff6e4']],
  logoSize: 88, lineGap: 84, logoY: 150,
  tagline: 'Below zero. Off the grid. Find it.',
  taglineY: 258, playY: 330,
  chips: [['← ↑ → ↓', 'Steer'], ['Space', 'Grab · Drop'], ['1 2 3', 'Answer']],
  music: 'music-menu',
  accent: 0xffc83d, accentEdge: 0xc98a10,
  scenery: (scene) => ocean(scene, { sub: true }),
});

const Select = makeSelect({
  font: DISPLAY, weight: '700', levels: LEVELS, save, music: 'music-menu', title: 'Pick a dive',
  colors: [0x3ee6a4, 0x4fc3ff, 0xffc83d, 0x9b7bff, 0xff5d73],
  scenery: (scene) => ocean(scene),
});

async function boot() {
  await Promise.all([document.fonts.load(`700 40px "${DISPLAY}"`), document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]).catch(() => {});
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#14548f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Select, Play],
  });
  window.dd = { game };
}
boot();
