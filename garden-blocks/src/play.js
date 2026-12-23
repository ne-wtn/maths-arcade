import Phaser from 'phaser';
import { CELL, GX, GY } from './art.js';
import { buildLevel, LEVELS, COLS, ROWS, key, parse, check, feasible, PIECES, PIECE_SETS, rotate } from './garden.js';
import { DISPLAY, save } from './main.js';
import { text, button, muteButton } from '../../shared/ui.js';
import { playMusic, endCard, W, H } from '../../shared/menus.js';
import { hudTop } from '../../shared/common-art.js';

const PX = 768; // right panel centre
const cellXY = (x, y) => ({ x: GX + x * CELL, y: GY + y * CELL });

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }
  init(data) {
    this.levelId = data.level || 1;
    this.seed = data.seed ?? Math.floor(Math.random() * 1e6);
    // Phaser reuses this scene object for every level, so clear what the last one left behind.
    this.ended = false;
  }

  create() {
    const lvl = (this.lvl = buildLevel(this.levelId, this.seed));
    playMusic(this, lvl.music);
    this.add.image(0, 0, 'garden-bg').setOrigin(0);
    this.hearts = 3;
    this.coins = 0;
    this.ti = -1;
    this.over = false;
    this.busy = false;
    this.turf = new Map();
    this.stack = [];
    this.rockImgs = [];
    this.pieceSet = PIECE_SETS[this.levelId === 1 ? 'easy' : this.levelId <= 3 ? 'rect' : 'odd'];

    // soil plot with a wooden border
    const border = this.add.graphics();
    border.fillStyle(0x6b4423).fillRoundedRect(GX - 12, GY - 12, COLS * CELL + 24, ROWS * CELL + 24, 16);
    border.fillStyle(0x8a5a36).fillRoundedRect(GX - 6, GY - 6, COLS * CELL + 12, ROWS * CELL + 12, 10);
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) this.add.image(GX + x * CELL, GY + y * CELL, 'soil').setOrigin(0);
    this.turfLayer = this.add.container(0, 0).setDepth(5);
    this.fence = this.add.container(0, 0).setDepth(8);
    this.hintLayer = this.add.container(0, 0).setDepth(9);
    this.ghost = this.add.container(0, 0).setDepth(10);
    this.cursor = [5, 3];

    this.hud = hudTop(this, { levelId: this.levelId, name: lvl.name, hearts: 3, font: DISPLAY, text });
    muteButton(this, W - 34, 35);
    this.buildPanel();
    this.bee = this.add.image(PX + 150, 190, 'bee').setDepth(30);
    this.beeIdle = this.tweens.add({ targets: this.bee, y: 180, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.sparks = this.add.particles(0, 0, 'dot', {
      speed: { min: 80, max: 240 }, angle: { min: 200, max: 340 }, gravityY: 400, scale: { start: 0.7, end: 0 }, lifespan: 700,
      tint: [0xffc83d, 0xff8fb0, 0xfff6e4, 0xb48cff], emitting: false,
    }).setDepth(40);

    this.input.mouse.disableContextMenu();
    this.input.on('pointermove', (p) => this.pointerCell(p));
    this.input.on('pointerdown', (p) => {
      if (!this.overGrid(p)) return;
      this.pointerCell(p);
      if (p.rightButtonDown()) this.turn();
      else this.place();
    });
    this.input.keyboard.on('keydown', (e) => this.onKey(e));
    this.banner();
    this.time.delayedCall(300, () => this.nextTask());
    this.debugHandle();
  }

  banner() {
    const L = this.lvl;
    const c = this.add.container(W / 2, 290).setDepth(400);
    c.add(text(this, 0, -50, `LEVEL ${L.id}`, 24, { weight: '900', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 6 }));
    c.add(text(this, 0, 6, L.name, 64, { font: DISPLAY, weight: 'normal', stroke: '#1d1530', strokeThickness: 12 }));
    c.add(text(this, 0, 62, L.intro, 24, { weight: '900', stroke: '#1d1530', strokeThickness: 6 }));
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2300, duration: 500, onComplete: () => c.destroy() });
  }

  // ---------- right panel ----------
  buildPanel() {
    const w = 336;
    this.card = this.add.container(PX, 112).setDepth(300);
    this.cardBg = this.add.graphics();
    this.cardText = text(this, 0, -6, '', 21, { weight: '900', color: '#1d1530', wrap: w - 44 });
    this.resultText = text(this, 0, 34, '', 17, { weight: '900', color: '#2f8f4e' });
    this.card.add([this.cardBg, this.cardText, this.resultText]);
    this.cardBg.fillStyle(0x6b4423).fillRoundedRect(-w / 2, -56 + 5, w, 112, 22);
    this.cardBg.fillStyle(0xfff6e4).fillRoundedRect(-w / 2, -56, w, 112, 22);

    // tray of turf pieces
    this.slots = [0, 1, 2].map((i) => {
      const c = this.add.container(PX - 112 + i * 112, 282).setDepth(300);
      const g = this.add.graphics();
      const piece = this.add.container(0, -4);
      const n = text(this, 0, 38, String(i + 1), 13, { weight: '900', color: '#6b4423' });
      c.add([g, piece, n]);
      c.setSize(100, 100).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.select(i));
      return { c, g, piece, cells: null };
    });
    this.slots[0].cells = PIECES.dot;
    this.slots[1].cells = this.randomPiece();
    this.slots[2].cells = this.randomPiece();
    this.sel = 1;
    this.drawSlots();

    const plant = button(this, PX, 402, 'PLANT', { w: 210, h: 58, size: 30, font: DISPLAY, fill: 0x3ee6a4, edge: 0x1f9b6c, color: '#1d1530' });
    plant.setDepth(300).on('click', () => this.plant());
    const undo = button(this, PX - 72, 470, 'Undo', { w: 128, h: 44, size: 19, fill: 0x8a5a36, edge: 0x5c3a20 });
    undo.setDepth(300).on('click', () => this.undo());
    const clear = button(this, PX + 72, 470, 'Clear', { w: 128, h: 44, size: 19, fill: 0x8a5a36, edge: 0x5c3a20 });
    clear.setDepth(300).on('click', () => this.clearAll());
    this.prompt = text(this, GX + (COLS * CELL) / 2, GY + ROWS * CELL + 30, '', 17, { weight: '900', stroke: '#1d1530', strokeThickness: 5 }).setDepth(300);
    this.dots = this.add.graphics().setDepth(300);
  }

  randomPiece() { return PIECES[Phaser.Utils.Array.GetRandom(this.pieceSet)]; }

  drawSlots() {
    this.slots.forEach((s, i) => {
      const on = i === this.sel;
      s.g.clear();
      s.g.fillStyle(on ? 0xb8780f : 0x6b4423).fillRoundedRect(-50, -50 + 5, 100, 100, 20);
      s.g.fillStyle(on ? 0xffc83d : 0xfff6e4).fillRoundedRect(-50, -50, 100, 100, 20);
      s.piece.removeAll(true);
      const c = s.cells;
      const mw = Math.max(...c.map((p) => p[0])) + 1, mh = Math.max(...c.map((p) => p[1])) + 1;
      const sz = Math.min(18, 70 / Math.max(mw, mh));
      for (const [x, y] of c) {
        s.piece.add(this.add.image((x - mw / 2 + 0.5) * sz, (y - mh / 2 + 0.5) * sz, 'turf').setDisplaySize(sz - 1, sz - 1));
      }
    });
  }

  select(i) {
    if (this.over) return;
    this.sel = i;
    this.sound.play('click', { volume: 0.4 });
    this.drawSlots();
    this.drawGhost();
  }

  turn() {
    const s = this.slots[this.sel];
    s.cells = rotate(s.cells);
    this.sound.play('click', { volume: 0.3 });
    this.drawSlots();
    this.drawGhost();
  }

  // ---------- grid placing ----------
  overGrid(p) { return p.x >= GX && p.x < GX + COLS * CELL && p.y >= GY && p.y < GY + ROWS * CELL; }

  pointerCell(p) {
    if (!this.overGrid(p)) { this.ghost.setVisible(false); return; }
    this.ghost.setVisible(true);
    const c = this.slots[this.sel].cells;
    const mw = Math.max(...c.map((q) => q[0])) + 1, mh = Math.max(...c.map((q) => q[1])) + 1;
    const cx = Math.floor((p.x - GX) / CELL - (mw - 1) / 2 + 0.0001), cy = Math.floor((p.y - GY) / CELL - (mh - 1) / 2 + 0.0001);
    if (cx !== this.cursor[0] || cy !== this.cursor[1]) { this.cursor = [cx, cy]; this.drawGhost(); }
  }

  pieceCells() {
    const [ax, ay] = this.cursor;
    return this.slots[this.sel].cells.map(([x, y]) => [ax + x, ay + y]);
  }

  canPlace(cells) {
    return cells.every(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !this.turf.has(key(x, y)) && !this.task?.rocks.has(key(x, y)));
  }

  drawGhost() {
    this.ghost.removeAll(true);
    const cells = this.pieceCells();
    const ok = this.canPlace(cells);
    for (const [x, y] of cells) {
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
      const p = cellXY(x, y);
      this.ghost.add(this.add.rectangle(p.x + CELL / 2, p.y + CELL / 2, CELL - 4, CELL - 4, ok ? 0x7fdc6a : 0xff5d73, 0.55).setStrokeStyle(2, 0xffffff, 0.8));
    }
  }

  place() {
    if (this.over || this.busy || !this.task) return;
    const cells = this.pieceCells();
    if (!this.canPlace(cells)) { this.sound.play('error', { volume: 0.25 }); return; }
    this.clearFence();
    const keys = [];
    for (const [x, y] of cells) {
      const p = cellXY(x, y);
      const img = this.add.image(p.x + CELL / 2, p.y + CELL / 2, 'turf').setScale(0.4);
      this.tweens.add({ targets: img, scale: 1, duration: 160, ease: 'Back.out' });
      this.turfLayer.add(img);
      this.turf.set(key(x, y), img);
      keys.push(key(x, y));
    }
    this.stack.push(keys);
    this.sound.play('place', { volume: 0.4 });
    if (this.sel !== 0) { this.slots[this.sel].cells = this.randomPiece(); this.drawSlots(); }
    this.drawGhost();
  }

  undo() {
    if (this.busy || !this.stack.length) return;
    this.clearFence();
    for (const k of this.stack.pop()) { this.turf.get(k).destroy(); this.turf.delete(k); }
    this.sound.play('pickup', { volume: 0.35 });
    this.drawGhost();
  }

  clearAll() {
    if (this.busy) return;
    this.clearFence();
    for (const img of this.turf.values()) img.destroy();
    this.turf.clear();
    this.stack = [];
    this.drawGhost();
  }

  clearFence() {
    this.fence.removeAll(true);
    this.resultText.setText('');
  }

  onKey(e) {
    if (this.over) return;
    const k = e.code;
    const idx = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[k];
    if (idx !== undefined) return this.select(idx);
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] }[k];
    if (mv) {
      this.cursor = [Phaser.Math.Clamp(this.cursor[0] + mv[0], -3, COLS - 1), Phaser.Math.Clamp(this.cursor[1] + mv[1], -3, ROWS - 1)];
      this.ghost.setVisible(true);
      this.drawGhost();
    }
    if (k === 'KeyR') this.turn();
    if (k === 'Space') this.place();
    if (k === 'KeyZ' || k === 'Backspace') this.undo();
    if (k === 'KeyC') this.clearAll();
    if (k === 'Enter') this.plant();
  }

  // ---------- tasks ----------
  nextTask() {
    this.ti++;
    this.drawDots();
    if (this.ti >= this.lvl.tasks.length) return this.finish(true);
    this.task = this.lvl.tasks[this.ti];
    this.task.misses = 0;
    this.timeLeft = this.lvl.timer;
    // clear garden, lay new rocks
    for (const img of this.turf.values()) this.tweens.add({ targets: img, alpha: 0, scale: 0.6, duration: 250, onComplete: () => img.destroy() });
    this.turf.clear();
    this.stack = [];
    this.clearFence();
    this.hintLayer.removeAll(true);
    this.rockImgs.forEach((r) => r.destroy());
    this.rockImgs = [...this.task.rocks].map((k) => {
      const [x, y] = parse(k);
      const p = cellXY(x, y);
      return this.add.image(p.x, p.y, 'rock').setOrigin(0).setDepth(4);
    });
    this.cardText.setText(this.task.text);
    this.card.setScale(0.92);
    this.tweens.add({ targets: this.card, scale: 1, duration: 220, ease: 'Back.out' });
    this.prompt.setText(this.ti === 0 && this.levelId === 1 ? 'Click to place turf · R to turn · Enter to plant' : '');
    this.drawGhost();
  }

  drawDots() {
    const n = this.lvl.tasks.length;
    this.dots.clear();
    for (let i = 0; i < n; i++)
      this.dots.fillStyle(i < this.ti ? 0x3ee6a4 : i === this.ti ? 0xffc83d : 0xffffff, i <= this.ti ? 1 : 0.4).fillCircle(PX + (i - (n - 1) / 2) * 22, 200, 6);
  }

  cellSet() { return new Set(this.turf.keys()); }

  // Buzz flies the fence, counting each edge, then counts the squares.
  plant() {
    if (this.over || this.busy || !this.task) return;
    const cells = this.cellSet();
    const res = check(this.task, cells);
    if (!res.connected) { this.say(res.why, '#c2453a'); this.sound.play('error', { volume: 0.3 }); return; }
    this.busy = true;
    this.clearFence();
    this.beeIdle.pause();
    const edges = this.edges(cells);
    const per = Phaser.Math.Clamp(2400 / edges.length, 60, 150);
    const g = this.add.graphics();
    this.fence.add(g);
    const countText = text(this, 0, 0, '', 22, { font: DISPLAY, weight: 'normal', color: '#fff6e4', stroke: '#1d1530', strokeThickness: 6 }).setDepth(35);
    this.fence.add(countText);
    let i = 0;
    const step = () => {
      if (i >= edges.length) return this.countSquares(cells, res, edges.length);
      const e = edges[i++];
      this.tweens.add({
        targets: this.bee, x: e.mx, y: e.my - 18, duration: per, ease: 'Sine.inOut',
        onComplete: () => {
          g.lineStyle(5, 0x6b4423).lineBetween(e.x1, e.y1, e.x2, e.y2);
          g.lineStyle(2, 0xd99a4e).lineBetween(e.x1, e.y1, e.x2, e.y2);
          g.fillStyle(0x5c3a20).fillCircle(e.x1, e.y1, 3.5).fillCircle(e.x2, e.y2, 3.5);
          countText.setText(String(i)).setPosition(e.mx, e.my - 44);
          this.sound.play('tick', { volume: 0.18, rate: 0.8 + Math.min(i, 30) * 0.02 });
          step();
        },
      });
    };
    step();
  }

  edges(cells) {
    const out = [];
    for (const k of cells) {
      const [x, y] = parse(k);
      const p = cellXY(x, y);
      const sides = [
        [0, -1, p.x, p.y, p.x + CELL, p.y], [1, 0, p.x + CELL, p.y, p.x + CELL, p.y + CELL],
        [0, 1, p.x, p.y + CELL, p.x + CELL, p.y + CELL], [-1, 0, p.x, p.y, p.x, p.y + CELL],
      ];
      for (const [dx, dy, x1, y1, x2, y2] of sides) if (!cells.has(key(x + dx, y + dy))) out.push({ x1, y1, x2, y2, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 });
    }
    // order the fence around the bed so Buzz flies a loop
    const cx = out.reduce((a, e) => a + e.mx, 0) / out.length, cy = out.reduce((a, e) => a + e.my, 0) / out.length;
    return out.sort((a, b) => Math.atan2(a.my - cy, a.mx - cx) - Math.atan2(b.my - cy, b.mx - cx));
  }

  countSquares(cells, res, fenceLen) {
    const list = [...cells];
    list.forEach((k, j) => {
      this.time.delayedCall(j * 45, () => {
        const [x, y] = parse(k);
        const p = cellXY(x, y);
        const t = text(this, p.x + CELL / 2, p.y + CELL / 2, String(j + 1), 16, { weight: '900', stroke: '#1d1530', strokeThickness: 4 }).setDepth(20);
        this.fence.add(t);
        this.tweens.add({ targets: t, alpha: 0, delay: 500, duration: 300 });
      });
    });
    this.time.delayedCall(list.length * 45 + 450, () => {
      this.resultText.setText(`Area ${res.a}  ·  Fence ${fenceLen}`).setColor(res.ok ? '#2f8f4e' : '#c2453a');
      this.tweens.add({ targets: this.bee, x: PX + 150, y: 190, duration: 500, ease: 'Sine.inOut', onComplete: () => this.beeIdle.resume() });
      if (res.ok) this.success(cells);
      else this.mistake(res);
    });
  }

  success(cells) {
    this.sound.play('bloom', { volume: 0.5 });
    this.sound.play('correct', { volume: 0.4 });
    let j = 0;
    for (const k of cells) {
      const [x, y] = parse(k);
      const p = cellXY(x, y);
      const f = this.add.image(p.x + CELL / 2, p.y + CELL / 2, `flower${(x * 3 + y) % 4}`).setScale(0).setDepth(7);
      this.turfLayer.add(f);
      this.tweens.add({ targets: f, scale: 0.9, angle: 90, duration: 300, delay: j++ * 30, ease: 'Back.out' });
    }
    this.sparks.explode(40, GX + (COLS * CELL) / 2, GY + (ROWS * CELL) / 2);
    const n = this.task.misses ? 3 : 5;
    this.coins += n;
    this.hud.setCoins(this.coins);
    this.time.delayedCall(1700, () => {
      this.turfLayer.removeAll(true);
      this.busy = false;
      if (!this.over) this.nextTask();
    });
  }

  mistake(res) {
    this.busy = false;
    this.task.misses++;
    this.say(res.why, '#c2453a');
    this.sound.play('error', { volume: 0.4 });
    this.loseHeart();
    if (this.task.misses >= 2 && !this.hintLayer.length) this.showHint();
  }

  showHint() {
    const sol = feasible(this.task, this.task.rocks);
    if (!sol) return;
    const g = this.add.graphics();
    g.lineStyle(3, 0xffc83d, 0.9);
    for (const k of sol) {
      const [x, y] = parse(k);
      const p = cellXY(x, y);
      g.strokeRoundedRect(p.x + 5, p.y + 5, CELL - 10, CELL - 10, 6);
    }
    this.hintLayer.add(g);
    this.tweens.add({ targets: g, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
    this.prompt.setText('Buzz marked one bed that works');
  }

  say(msg, color) {
    this.prompt.setText(msg).setColor(color === '#c2453a' ? '#ff8aa0' : '#fff6e4');
  }

  loseHeart() {
    this.hearts--;
    this.hud.setHearts(this.hearts);
    this.cameras.main.shake(160, 0.006);
    this.tweens.add({ targets: this.bee, angle: 20, duration: 80, yoyo: true, repeat: 3 });
    if (this.hearts <= 0) {
      this.over = true;
      this.time.delayedCall(900, () => this.finish(false));
    }
  }

  update(_, dtMs) {
    if (!this.lvl.timer || this.over || this.busy || !this.task) return;
    this.timeLeft -= dtMs / 1000;
    if (!this.timerBar) this.timerBar = this.add.graphics().setDepth(300);
    const f = Phaser.Math.Clamp(this.timeLeft / this.lvl.timer, 0, 1);
    this.timerBar.clear().fillStyle(0x6b4423, 0.6).fillRoundedRect(PX - 120, 222, 240, 10, 5)
      .fillStyle(f < 0.25 ? 0xff5d73 : 0xffc83d).fillRoundedRect(PX - 120, 222, Math.max(10, 240 * f), 10, 5);
    if (this.timeLeft <= 0) {
      this.timeLeft = this.lvl.timer;
      this.say('Too slow! The clock reset.', '#c2453a');
      this.sound.play('error', { volume: 0.4 });
      this.loseHeart();
    }
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.over = true;
    this.ghost.setVisible(false);
    const stars = Math.max(1, this.hearts);
    if (won) { save.finish(this.levelId, stars); this.sound.play('fanfare', { volume: 0.6 }); }
    endCard(this, {
      won, stars, font: DISPLAY,
      title: won ? 'In full bloom!' : 'Weeds win',
      line: won ? `${this.coins} coins` : 'Out of hearts. Plant again?',
      hasNext: this.levelId < LEVELS.length,
      onNext: () => this.scene.start('Play', { level: this.levelId + 1 }),
      onReplay: () => this.scene.start('Play', { level: this.levelId }),
      onLevels: () => this.scene.start('Select'),
    });
  }

  debugHandle() {
    const s = this;
    window.gb.play = {
      state: () => ({ level: s.levelId, task: s.ti, tasks: s.lvl.tasks.length, hearts: s.hearts, busy: s.busy, ended: !!s.ended, won: !!s.ended && s.hearts > 0 }),
      // place a working bed square by square with the 1×1 turf, the way a player could
      build: (wrong = false) => {
        s.clearAll();
        const sol = [...feasible(s.task, s.task.rocks)];
        if (wrong) sol.pop();
        s.select(0);
        for (const k of sol) { s.cursor = parse(k); s.place(); }
      },
      plant: () => s.plant(),
    };
  }
}
