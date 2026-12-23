import '@fontsource/luckiest-guy';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import Phaser from 'phaser';
import { makeArt, CELL } from './art.js';
import { LEVELS } from './garden.js';
import { Play } from './play.js';
import { makeSave } from '../../shared/save.js';
import { makeTitle, makeSelect, loadCommon, W, H } from '../../shared/menus.js';
import { tameAudio } from '../../shared/audio.js';
import './style.css';

export const DISPLAY = 'Luckiest Guy';
export const save = makeSave('garden-blocks');

// Garden backdrop for menus: little flower beds and Buzz the bee.
export function meadow(scene, { bee = false } = {}) {
  scene.add.image(0, 0, 'garden-bg').setOrigin(0);
  const beds = [[60, 380, 4, 2], [720, 340, 3, 3]];
  for (const [x, y, w, h] of beds)
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      scene.add.image(x + i * CELL, y + j * CELL, 'turf').setOrigin(0);
      scene.add.image(x + i * CELL + CELL / 2, y + j * CELL + CELL / 2, `flower${(i + j) % 4}`).setScale(0.9);
    }
  let b = null, t = 0;
  if (bee) b = scene.add.image(780, 200, 'bee').setDepth(20);
  return (dt) => {
    t += dt;
    if (b) { b.x = 760 + Math.sin(t / 900) * 90; b.y = 230 + Math.sin(t / 400) * 18; b.setFlipX(Math.cos(t / 900) < 0); }
  };
}

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    loadCommon(this, ['place', 'pickup', 'tick', 'bloom']);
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
  lines: [['GARDEN', '#ffc83d'], ['BLOCKS', '#fff6e4']],
  logoSize: 92, lineGap: 88, logoY: 132,
  tagline: 'Build the bed. Count the fence.',
  taglineY: 246, playY: 320,
  chips: [['1 2 3', 'Pick turf'], ['R', 'Turn'], ['Space', 'Place'], ['Enter', 'Plant']],
  music: 'music-menu',
  accent: 0x3ee6a4, accentEdge: 0x1f9b6c,
  scenery: (scene) => meadow(scene, { bee: true }),
});

const Select = makeSelect({
  font: DISPLAY, levels: LEVELS, save, music: 'music-menu', title: 'Pick a garden',
  colors: [0x3ee6a4, 0xffc83d, 0xff8fb0, 0xb48cff, 0xff6b5b],
  scenery: (scene) => meadow(scene),
});

async function boot() {
  await Promise.all([document.fonts.load(`40px "${DISPLAY}"`), document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]).catch(() => {});
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#78c850',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, Title, Select, Play],
  });
  window.gb = { game };
}
boot();
