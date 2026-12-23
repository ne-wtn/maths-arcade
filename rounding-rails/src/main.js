import '@fontsource/bungee';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import Phaser from 'phaser';
import { makeArt, LANES, TRACK_H } from './art.js';
import { LEVELS } from './rails.js';
import { Play } from './play.js';
import { makeSave } from '../../shared/save.js';
import { makeTitle, makeSelect, loadCommon, W, H } from '../../shared/menus.js';
import { tameAudio } from '../../shared/audio.js';
import './style.css';

export const DISPLAY = 'Bungee';
export const save = makeSave('rounding-rails');

// Scrolling countryside used behind the menus.
export function menuScenery(scene) {
  const grass = scene.add.tileSprite(0, 0, W, H, 'grass').setOrigin(0);
  const tracks = LANES.map((y) => scene.add.tileSprite(0, y - TRACK_H / 2, W, TRACK_H, 'track').setOrigin(0));
  const loco = scene.add.image(900, LANES[1], 'loco').setDepth(5);
  const w1 = scene.add.image(768, LANES[1], 'wagon').setDepth(5);
  const w2 = scene.add.image(646, LANES[1], 'wagon').setDepth(5);
  const smoke = scene.add.particles(0, 0, 'soft', {
    follow: loco, followOffset: { x: 30, y: 0 }, speedX: { min: -120, max: -60 }, speedY: { min: -20, max: 20 },
    scale: { start: 0.35, end: 1.1 }, alpha: { start: 0.6, end: 0 }, lifespan: 1200, frequency: 90, tint: 0xf4efe6,
  }).setDepth(6);
  const trees = [];
  for (let i = 0; i < 9; i++) {
    const key = ['tree', 'bush', 'tree', 'house', 'bush'][i % 5];
    const y = [175, 300, 400, 515][i % 4];
    trees.push(scene.add.image(i * 130 + 40, y, key).setDepth(3));
  }
  let t = 0;
  return (dt) => {
    t += dt;
    grass.tilePositionX += dt * 0.12;
    tracks.forEach((tr) => (tr.tilePositionX += dt * 0.12));
    for (const tr of trees) { tr.x -= dt * 0.12; if (tr.x < -80) tr.x += 9 * 130; }
    loco.y = LANES[1] + Math.sin(t / 300) * 1.5;
    w1.y = LANES[1] + Math.sin(t / 300 - 0.6) * 1.5;
    w2.y = LANES[1] + Math.sin(t / 300 - 1.2) * 1.5;
  };
}

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    loadCommon(this, ['clack', 'crash', 'tunnel', 'brakes']);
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
  lines: [['ROUNDING', '#ffc83d'], ['RAILS', '#fff6e4']],
  logoSize: 74, lineGap: 78, logoY: 120,
  tagline: 'Pick the right track. Fast.',
  taglineY: 222,
  playY: 296,
  chips: [['↑ ↓', 'Switch track'], ['1 2 3', 'Jump to track'], ['M', 'Sound']],
  music: 'music-menu',
  accent: 0x4fc3ff, accentEdge: 0x2a7fb0,
  scenery: (scene) => {
    const tick = menuScenery(scene);
    scene.add.rectangle(0, 0, W, H, 0x1d1530, 0.25).setOrigin(0).setDepth(10);
    return tick;
  },
});

const Select = makeSelect({
  font: DISPLAY, levels: LEVELS, save, music: 'music-menu', title: 'Pick a line',
  colors: [0x3ee6a4, 0x4fc3ff, 0xffc83d, 0xff8a5b, 0x9b7bff],
  scenery: menuScenery,
});

async function boot() {
  await Promise.all([document.fonts.load(`40px "${DISPLAY}"`), document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]).catch(() => {});
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#5fbf5a',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Select, Play],
  });
  window.rr = { game };
}
boot();
