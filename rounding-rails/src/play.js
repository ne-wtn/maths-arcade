import Phaser from 'phaser';
import { LANES, TRACK_H } from './art.js';
import { buildLevel, LEVELS, fmt, bracket, PLACE_NAME } from './rails.js';
import { DISPLAY, save } from './main.js';
import { text, muteButton } from '../../shared/ui.js';
import { playMusic, endCard, W, H } from '../../shared/menus.js';
import { hudTop } from '../../shared/common-art.js';

const TRAIN_X = 260;     // loco centre on screen
const FRONT = 70;        // loco half-length
const GATE_SECONDS = [7, 6.4, 6, 5.6, 5.4];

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
    this.night = this.levelId === 5;
    this.speed = 0;
    this.baseSpeed = lvl.speed;
    this.dist = 0;
    this.lane = 1;
    this.hearts = 3;
    this.coins = 0;
    this.streak = 0;
    this.gateIdx = 0;
    this.missHint = 0;
    this.state = 'run'; // run | stopping | over
    this.spacing = lvl.speed * GATE_SECONDS[this.levelId - 1];

    // ground and tracks
    this.grass = this.add.tileSprite(0, 0, W, H, this.night ? 'night-grass' : 'grass').setOrigin(0).setDepth(0);
    this.tracks = LANES.map((y) => this.add.tileSprite(0, y - TRACK_H / 2, W, TRACK_H, 'track').setOrigin(0).setDepth(1));

    // world objects, positioned by world x (screen x = wx - dist)
    this.objs = [];
    const first = TRAIN_X + lvl.speed * 6.5;
    lvl.gates.forEach((g, i) => {
      g.wx = first + i * this.spacing;
      g.i = i;
      if (g.tunnel) this.objs.push({ type: 'tunnel', wx: g.wx - this.spacing * 0.5, gate: g });
      // rocks and coins between this gate and the previous one
      const prev = i === 0 ? TRAIN_X + 200 : g.wx - this.spacing;
      const rocks = lvl.rocks;
      const spots = g.tunnel ? [0.25, 0.8] : [0.5, 0.75];
      for (let r = 0; r < rocks; r++) {
        if (i === 0) break;
        this.objs.push({ type: 'rock', wx: prev + this.spacing * spots[r], lane: Phaser.Math.Between(0, 2) });
      }
      const cl = Phaser.Math.Between(0, 2);
      const cx = prev + (g.wx - prev) * (rocks ? 0.12 : 0.4);
      for (let k = 0; k < 5; k++) this.objs.push({ type: 'coin', wx: cx + k * 42, lane: cl });
      this.objs.push({ type: 'gate', wx: g.wx, gate: g });
    });
    this.stationWx = lvl.gates.at(-1).wx + this.spacing * 0.75;
    this.objs.push({ type: 'station', wx: this.stationWx });
    this.objs.sort((a, b) => a.wx - b.wx);
    this.scenery = [];
    this.nextScenery = 0;

    // train
    this.locoY = LANES[1];
    this.wagons = [this.add.image(TRAIN_X - 132, LANES[1], 'wagon').setDepth(10), this.add.image(TRAIN_X - 252, LANES[1], 'wagon').setDepth(10)];
    this.loco = this.add.image(TRAIN_X, LANES[1], 'loco').setDepth(10);
    this.plate = this.add.container(this.wagons[0].x, LANES[1]).setDepth(11);
    const pg = this.add.graphics();
    pg.fillStyle(0xfff6e4).fillRoundedRect(-48, -15, 96, 30, 10);
    this.plateText = text(this, 0, 1, '', 16, { font: DISPLAY, weight: 'normal', color: '#1d1530' });
    this.plate.add([pg, this.plateText]);
    this.smoke = this.add.particles(0, 0, 'soft', {
      speedX: { min: -140, max: -80 }, speedY: { min: -25, max: 25 }, scale: { start: 0.3, end: 1.2 },
      alpha: { start: this.night ? 0.35 : 0.6, end: 0 }, lifespan: 1100, frequency: 70, tint: 0xf4efe6, emitting: true,
    }).setDepth(12);
    this.burst = this.add.particles(0, 0, 'dot', {
      speed: { min: 120, max: 340 }, angle: { min: 0, max: 360 }, scale: { start: 0.8, end: 0 }, lifespan: 700,
      tint: [0xffc83d, 0x3ee6a4, 0xfff6e4], emitting: false,
    }).setDepth(40);
    this.debris = this.add.particles(0, 0, 'dot', {
      speed: { min: 100, max: 300 }, angle: { min: 0, max: 360 }, scale: { start: 1, end: 0.2 }, lifespan: 600,
      tint: [0x7d7f90, 0xa2a5b8, 0xff5d73], emitting: false,
    }).setDepth(40);
    if (this.night) {
      this.add.rectangle(0, 0, W, H, 0x0b1430, 0.35).setOrigin(0).setDepth(8);
      this.light = this.add.image(TRAIN_X + 70, LANES[1], 'headlight').setOrigin(0, 0.5).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
    }

    this.buildHud();
    this.input.keyboard.on('keydown', (e) => this.onKey(e));
    this.input.on('pointerdown', (p) => {
      if (this.state !== 'run' || p.y < 160) return;
      if (p.y < this.locoY - 30) this.steer(this.lane - 1);
      else if (p.y > this.locoY + 30) this.steer(this.lane + 1);
    });
    this.banner();
    this.showQuestion();
    this.debugHandle();
  }

  // ---------- HUD ----------
  buildHud() {
    this.hud = hudTop(this, { levelId: this.levelId, name: this.lvl.name, hearts: 3, font: DISPLAY, text });
    muteButton(this, W - 34, 35);
    // question card
    this.qCard = this.add.container(W / 2, 92).setDepth(300);
    const g = this.add.graphics();
    g.fillStyle(0x1d1530, 0.85).fillRoundedRect(-160, -58, 320, 104, 24);
    this.qLine = text(this, 0, -32, '', 18, { weight: '900', color: '#ffc83d' });
    this.qCargo = this.add.container(0, 12);
    this.qCard.add([g, this.qLine, this.qCargo]);
    // hint: number line or place-value labels
    this.hint = this.add.container(W / 2, 168).setDepth(300);
    // progress bar
    const pb = this.add.graphics().setDepth(300);
    pb.fillStyle(0x1d1530, 0.55).fillRoundedRect(W / 2 - 200, H - 22, 400, 12, 6);
    this.progress = this.add.graphics().setDepth(301);
    this.prompt = text(this, W / 2, H - 46, '', 18, { weight: '900', stroke: '#1d1530', strokeThickness: 5 }).setDepth(300);
    this.setProgress();
  }

  setProgress() {
    const f = this.gateIdx / this.lvl.gates.length;
    this.progress.clear().fillStyle(0x3ee6a4).fillRoundedRect(W / 2 - 200, H - 22, Math.max(12, 400 * f), 12, 6);
  }

  // Cargo number drawn digit by digit so one digit can glow.
  setCargo(n, highlightIdx = -1, labels = false) {
    this.qCargo.removeAll(true);
    const s = fmt(n);
    const parts = [];
    let digitPos = 0;
    for (const ch of s) {
      const isDigit = ch !== ',';
      const hl = isDigit && digitPos === highlightIdx;
      const t = text(this, 0, 0, ch, 40, { font: DISPLAY, weight: 'normal', color: hl ? '#ffc83d' : '#fff6e4', origin: 0 });
      parts.push({ t, isDigit, pos: isDigit ? digitPos : -1 });
      if (isDigit) digitPos++;
    }
    const total = parts.reduce((a, p) => a + p.t.width, 0);
    let x = -total / 2;
    for (const p of parts) { p.t.x = x; x += p.t.width; this.qCargo.add(p.t); }
    if (labels) {
      const names = ['Th', 'H', 'T', 'O'].slice(4 - digitPos);
      for (const p of parts) if (p.isDigit) this.qCargo.add(text(this, p.t.x + p.t.width / 2, -30, names[p.pos], 13, { weight: '900', color: '#4fc3ff' }));
    }
    this.plateText.setText(s);
  }

  showQuestion() {
    const g = this.lvl.gates[this.gateIdx];
    this.hint.removeAll(true);
    if (!g) { this.qLine.setText('Station ahead!'); return; }
    const showHint = this.lvl.hint === 'always' || this.missHint > 0;
    if (g.tunnel && !g.tunnelDone) {
      this.qLine.setText(`${g.tunnel.op} tunnel ahead`);
      this.setCargo(g.tunnel.base);
      return;
    }
    if (g.kind === 'digit') {
      this.qLine.setText(`What is the ${g.digit} worth?`);
      this.setCargo(g.n, g.digitIndex, showHint || this.levelId <= 4 && g.i < 3);
      return;
    }
    this.qLine.setText(`Round to the nearest ${PLACE_NAME[g.place]}`);
    this.setCargo(g.n);
    if (showHint) this.numberLine(g.n, g.place);
  }

  numberLine(n, p) {
    const [lo, hi] = bracket(n, p);
    const w = 320, x0 = -w / 2;
    const g = this.add.graphics();
    g.fillStyle(0x1d1530, 0.8).fillRoundedRect(x0 - 70, -20, w + 140, 44, 22);
    g.lineStyle(4, 0xfff6e4).lineBetween(x0, 2, x0 + w, 2);
    g.lineStyle(3, 0xfff6e4).lineBetween(x0, -8, x0, 12).lineBetween(x0 + w, -8, x0 + w, 12);
    g.lineStyle(2, 0xffc83d, 0.8);
    for (let y = -8; y < 12; y += 5) g.lineBetween(0, y, 0, y + 3); // halfway (dashed)
    const mx = x0 + ((n - lo) / p) * w;
    g.fillStyle(0xff5d73).fillTriangle(mx - 8, -12, mx + 8, -12, mx, 2);
    this.hint.add(g);
    this.hint.add(text(this, x0 - 12, 2, fmt(lo), 15, { weight: '900', origin: 1 }));
    this.hint.add(text(this, x0 + w + 12, 2, fmt(hi), 15, { weight: '900', origin: 0 }));
  }

  banner() {
    const L = this.lvl;
    const c = this.add.container(W / 2, 300).setDepth(400);
    c.add(text(this, 0, -44, `LEVEL ${L.id}`, 24, { weight: '900', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 6 }));
    c.add(text(this, 0, 6, L.name, 52, { font: DISPLAY, weight: 'normal', stroke: '#1d1530', strokeThickness: 12 }));
    c.add(text(this, 0, 58, L.intro, 24, { weight: '900', stroke: '#1d1530', strokeThickness: 6 }));
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2200, duration: 500, onComplete: () => c.destroy() });
    this.tweens.addCounter({ from: 0, to: this.baseSpeed, duration: 1600, onUpdate: (t) => { if (this.state === 'run') this.speed = t.getValue(); } });
    if (L.id === 1) this.prompt.setText('↑ ↓  switch track');
  }

  // ---------- input ----------
  onKey(e) {
    if (this.state !== 'run') return;
    const k = e.code;
    if (k === 'ArrowUp' || k === 'KeyW') this.steer(this.lane - 1);
    if (k === 'ArrowDown' || k === 'KeyS') this.steer(this.lane + 1);
    if (k === 'Digit1' || k === 'Numpad1') this.steer(0);
    if (k === 'Digit2' || k === 'Numpad2') this.steer(1);
    if (k === 'Digit3' || k === 'Numpad3') this.steer(2);
  }

  steer(l) {
    l = Phaser.Math.Clamp(l, 0, 2);
    if (l === this.lane) return;
    this.lane = l;
    this.sound.play('clack', { volume: 0.35 });
    this.tweens.killTweensOf(this, ['locoY']);
    this.tweens.add({ targets: this, locoY: LANES[l], duration: 160, ease: 'Sine.out' });
    if (this.levelId === 1 && this.prompt.text) this.time.delayedCall(1500, () => this.prompt.setText(''));
  }

  // ---------- loop ----------
  update(_, dtMs) {
    const dt = Math.min(dtMs, 50) / 1000;
    this.dist += this.speed * dt;
    this.grass.tilePositionX = this.dist;
    this.tracks.forEach((t) => (t.tilePositionX = this.dist));

    // train + wagons snake behind
    const prevY = this.loco.y;
    this.loco.y = this.locoY;
    this.loco.angle = Phaser.Math.Clamp((this.loco.y - prevY) * 1.2, -12, 12);
    let lead = this.loco.y;
    this.wagons.forEach((w, i) => {
      const before = w.y;
      w.y += (lead - w.y) * Math.min(1, dt * (i ? 9 : 11));
      w.angle = Phaser.Math.Clamp((w.y - before) * 1.4, -10, 10);
      lead = w.y;
    });
    this.plate.y = this.wagons[0].y;
    this.plate.angle = this.wagons[0].angle;
    this.smoke.setPosition(TRAIN_X + 40, this.loco.y);
    if (this.light) this.light.y = this.loco.y;

    this.spawnScenery();
    this.updateObjs();
  }

  spawnScenery() {
    while (this.nextScenery < this.dist + W + 200) {
      const wx = this.nextScenery;
      const band = Phaser.Math.Between(0, 9);
      let key, y;
      if (band < 4) { key = Phaser.Utils.Array.GetRandom(['tree', 'tree', 'bush', 'house', 'pond']); y = Phaser.Math.Between(178, 196); }
      else if (band < 7) { key = Phaser.Utils.Array.GetRandom(['tree', 'bush', 'house', 'pond']); y = Phaser.Math.Between(508, 530); }
      else { key = 'bush'; y = Phaser.Utils.Array.GetRandom([299, 401]); }
      const img = this.add.image(-500, y, key).setDepth(key === 'pond' ? 2 : 3);
      if (key === 'bush') img.setScale(0.8);
      img.wx = wx;
      this.scenery.push(img);
      this.nextScenery += Phaser.Math.Between(90, 200);
    }
    for (const s of this.scenery) s.x = s.wx - this.dist;
    this.scenery = this.scenery.filter((s) => (s.x < -200 ? (s.destroy(), false) : true));
  }

  updateObjs() {
    for (const o of this.objs) {
      const x = o.wx - this.dist;
      if (!o.view && x < W + 220 && !o.gone) this.makeView(o);
      if (!o.view) continue;
      o.view.x = x;
      if (o.type === 'rock' && !o.hit && Math.abs(x - TRAIN_X) < FRONT + 16 && o.lane === this.lane && this.state === 'run') this.hitRock(o);
      if (o.type === 'coin' && !o.got && Math.abs(x - TRAIN_X) < 60 && o.lane === this.lane) this.getCoin(o);
      if (o.type === 'gate' && !o.gate.done && x < TRAIN_X + FRONT - 10) this.passGate(o.gate, o);
      if (o.type === 'tunnel' && !o.gate.tunnelDone && x < TRAIN_X) this.throughTunnel(o);
      if (o.type === 'station' && this.state === 'run' && x < TRAIN_X + 260) this.arrive();
      if (x < -320) { o.view.destroy(); o.view = null; o.gone = true; }
    }
  }

  makeView(o) {
    if (o.type === 'rock') o.view = this.add.image(0, LANES[o.lane], 'rock').setDepth(9);
    if (o.type === 'coin') {
      o.view = this.add.image(0, LANES[o.lane], 'coin').setDepth(9);
      this.tweens.add({ targets: o.view, scaleX: 0.25, duration: 420, yoyo: true, repeat: -1 });
    }
    if (o.type === 'gate') o.view = this.makeGate(o.gate);
    if (o.type === 'tunnel') o.view = this.makeTunnel(o.gate.tunnel.op);
    if (o.type === 'station') {
      const c = this.add.container(0, 0).setDepth(13);
      c.add(this.add.image(0, LANES[1], 'station').setOrigin(0, 0.5).setAlpha(0.95));
      c.add(text(this, 130, LANES[0] - 72, 'STATION', 30, { font: DISPLAY, weight: 'normal', color: '#fff6e4', stroke: '#1d1530', strokeThickness: 8 }));
      o.view = c;
    }
  }

  makeGate(g) {
    const c = this.add.container(0, 0).setDepth(12);
    const top = LANES[0] - 58, bot = LANES[2] + 58;
    const gg = this.add.graphics();
    gg.fillStyle(0x2b2440).fillRect(-7, top, 14, bot - top);
    gg.fillStyle(0x4b4370).fillRect(-3, top, 4, bot - top);
    gg.fillStyle(0x2b2440).fillRoundedRect(-16, top - 12, 32, 24, 6).fillRoundedRect(-16, bot - 12, 32, 24, 6);
    c.add(gg);
    g.signs = g.options.map((v, i) => {
      const s = this.add.container(0, LANES[i]);
      const bg = this.add.graphics();
      const t = text(this, 0, 1, fmt(v), 24, { font: DISPLAY, weight: 'normal', color: '#1d1530' });
      const w = Math.max(96, t.width + 30), h = 50;
      const draw = (fill, edge) => {
        bg.clear();
        bg.fillStyle(edge).fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 16);
        bg.fillStyle(fill).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      };
      draw(0xfff6e4, 0xb9aed6);
      s.add([bg, t]);
      s.draw = draw;
      s.t = t;
      c.add(s);
      return s;
    });
    return c;
  }

  makeTunnel(op) {
    const c = this.add.container(0, 0).setDepth(14);
    const top = LANES[0] - 48, bot = LANES[2] + 48, w = 190;
    const g = this.add.graphics();
    g.fillStyle(0x0d0818, 0.35).fillRect(-w / 2 + 8, top + 8, w, bot - top);
    g.fillStyle(0x6b5a8e).fillRoundedRect(-w / 2, top, w, bot - top, 18);
    g.fillStyle(0x7d6ba3);
    for (let y = top + 8; y < bot - 8; y += 22) for (let x = -w / 2 + ((y / 22) % 2 ? 6 : 20); x < w / 2 - 24; x += 34) g.fillRoundedRect(x, y, 28, 16, 4);
    g.fillStyle(0x4f4270).fillRect(-w / 2, top, 10, bot - top).fillRect(w / 2 - 10, top, 10, bot - top);
    c.add(g);
    const plate = this.add.graphics();
    plate.fillStyle(0x1d1530).fillRoundedRect(-62, top - 46, 124, 52, 18);
    plate.lineStyle(3, 0xffc83d).strokeRoundedRect(-62, top - 46, 124, 52, 18);
    c.add(plate);
    c.add(text(this, 0, top - 19, op, 30, { font: DISPLAY, weight: 'normal', color: '#ffc83d' }));
    return c;
  }

  // ---------- events ----------
  getCoin(o) {
    o.got = true;
    this.tweens.add({ targets: o.view, y: o.view.y - 40, alpha: 0, duration: 250 });
    this.coins++;
    this.hud.setCoins(this.coins);
    this.sound.play('coin', { volume: 0.25 });
  }

  hitRock(o) {
    o.hit = true;
    this.sound.play('crash', { volume: 0.5 });
    this.debris.explode(26, TRAIN_X + 40, this.loco.y);
    this.tweens.add({ targets: o.view, alpha: 0, scale: 1.6, duration: 250 });
    this.loseHeart('Rock!');
  }

  passGate(g, o) {
    g.done = true;
    const ok = g.options[this.lane] === g.answer;
    const right = g.options.indexOf(g.answer);
    g.signs[right].draw(0x3ee6a4, 0x1f9b6c);
    if (ok) {
      this.streak++;
      const bonus = 3 + Math.min(this.streak - 1, 4);
      this.coins += bonus;
      this.hud.setCoins(this.coins);
      this.sound.play('correct', { volume: 0.55 });
      this.burst.explode(30, TRAIN_X + 60, this.loco.y);
      this.floatText(`+${bonus}${this.streak > 1 ? `  ×${this.streak} streak` : ''}`, '#3ee6a4');
      this.speed = this.baseSpeed = this.baseSpeed * 1.02;
    } else {
      this.streak = 0;
      const wrong = g.signs[this.lane];
      wrong.draw(0xff5d73, 0xb83149);
      this.tweens.add({ targets: wrong, angle: Phaser.Math.Between(-30, 30), alpha: 0.4, duration: 300 });
      this.sound.play('crash', { volume: 0.5 });
      this.debris.explode(30, TRAIN_X + 60, this.loco.y);
      this.floatText(`It was ${fmt(g.answer)}`, '#ff8aa0');
      this.missHint = this.lvl.hint === 'never' ? 0 : 2;
      this.loseHeart();
    }
    if (this.missHint > 0 && ok) this.missHint--;
    this.gateIdx++;
    this.setProgress();
    this.time.delayedCall(450, () => this.state !== 'over' && this.showQuestion());
  }

  throughTunnel(o) {
    const g = o.gate;
    g.tunnelDone = true;
    this.sound.play('tunnel', { volume: 0.5 });
    this.cameras.main.flash(250, 20, 10, 40);
    const { op, base } = g.tunnel;
    this.qLine.setText(`${fmt(base)} ${op} = ${fmt(g.n)}`);
    this.setCargo(g.n);
    this.tweens.add({ targets: this.qCargo, scale: { from: 1.4, to: 1 }, duration: 350, ease: 'Back.out' });
    this.time.delayedCall(1100, () => this.state !== 'over' && this.gateIdx === g.i && this.showQuestion());
  }

  floatText(str, color) {
    const t = text(this, TRAIN_X + 40, this.loco.y - 50, str, 22, { weight: '900', color, stroke: '#1d1530', strokeThickness: 6 }).setDepth(50);
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, duration: 1400, delay: 300, onComplete: () => t.destroy() });
  }

  loseHeart(msg) {
    if (this.state === 'over') return;
    this.hearts--;
    this.hud.setHearts(this.hearts);
    this.cameras.main.shake(220, 0.01);
    this.cameras.main.flash(150, 255, 80, 100);
    if (msg) this.floatText(msg, '#ff8aa0');
    if (this.hearts <= 0) {
      this.state = 'over';
      this.tweens.add({ targets: this, speed: 0, duration: 900 });
      this.tweens.add({ targets: this.loco, angle: 25, duration: 500 });
      this.smoke.stop();
      this.time.delayedCall(1100, () => this.finish(false));
    }
  }

  arrive() {
    this.state = 'stopping';
    this.sound.play('brakes', { volume: 0.5 });
    this.tweens.add({ targets: this, speed: 0, duration: 1300, ease: 'Quad.out', onComplete: () => this.finish(true) });
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.state = 'over';
    const stars = Math.max(1, this.hearts);
    if (won) { save.finish(this.levelId, stars); this.sound.play('fanfare', { volume: 0.6 }); }
    endCard(this, {
      won, stars, font: DISPLAY,
      title: won ? 'All aboard!' : 'Off the rails',
      line: won ? `${this.coins} coin${this.coins === 1 ? '' : 's'}` : 'Three crashes. Try that line again.',
      hasNext: this.levelId < LEVELS.length,
      onNext: () => this.scene.start('Play', { level: this.levelId + 1 }),
      onReplay: () => this.scene.start('Play', { level: this.levelId }),
      onLevels: () => this.scene.start('Select'),
    });
  }

  debugHandle() {
    const s = this;
    window.rr.play = {
      state: () => ({ level: s.levelId, gate: s.gateIdx, gates: s.lvl.gates.length, lane: s.lane, hearts: s.hearts, ended: !!s.ended, won: !!s.ended && s.hearts > 0 }),
      answerLane: () => { const g = s.lvl.gates[s.gateIdx]; return g ? g.options.indexOf(g.answer) : -1; },
      steer: (l) => s.steer(l),
      clearRocks: () => s.objs.forEach((o) => o.type === 'rock' && (o.hit = true)),
      // jump forward so the next gate (or the station) is just ahead
      skip: () => {
        const g = s.lvl.gates[s.gateIdx];
        const target = g ? g.wx : s.stationWx;
        s.dist = Math.max(s.dist, target - TRAIN_X - 260);
        for (const o of s.objs) if (o.type === 'rock' && o.wx < s.dist + TRAIN_X + 300) o.hit = true;
      },
    };
  }
}
