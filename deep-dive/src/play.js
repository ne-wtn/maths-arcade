import Phaser from 'phaser';
import { SURF_Y, M } from './art.js';
import { buildLevel, LEVELS, MAX_DEPTH, GRID_W, GRID_H, fmtInt, fmtDeg, fmtPt, sharkStep, sharkPoint } from './deep.js';
import { DISPLAY, save, ocean } from './main.js';
import { text, button, muteButton } from '../../shared/ui.js';
import { playMusic, endCard, W, H } from '../../shared/menus.js';
import { hudTop } from '../../shared/common-art.js';

const DW = '700'; // Fredoka weight
const ACC = 1100, MAXV = 240;
// sonar grid placement
const GX = 96, GY = 488, CELL = 46;
const gp = ([x, y]) => ({ x: GX + x * CELL, y: GY - y * CELL });

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }
  init(data) {
    this.levelId = data.level || 1;
    this.seed = data.seed ?? Math.floor(Math.random() * 1e6);
    // Phaser reuses this scene object for every level, so clear what the last one left behind.
    this.ended = false;
    this.answered = -1;
    this.dropping = false;
    this.optBtns = [];
    this.sharks = [];
    this.prev = null;
  }

  create() {
    const lvl = (this.lvl = buildLevel(this.levelId, this.seed));
    playMusic(this, lvl.music);
    this.hearts = 3;
    this.coins = 0;
    this.ti = -1;
    this.over = false;
    this.inv = 0;
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,W,A,S,D,SPACE');
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown', (e) => this.onKey(e));
    this.fx = this.add.particles(0, 0, 'dot', {
      speed: { min: 90, max: 260 }, angle: { min: 0, max: 360 }, scale: { start: 0.8, end: 0 }, lifespan: 700,
      tint: [0xffc83d, 0x3ee6a4, 0xfff6e4], emitting: false,
    }).setDepth(60);

    if (lvl.mode === 'grid') this.setupGrid();
    else this.setupDive();

    this.hud = hudTop(this, { levelId: this.levelId, name: lvl.name, hearts: 3, font: DISPLAY, weight: DW, text });
    muteButton(this, W - 34, 35);
    this.banner();
    this.time.delayedCall(400, () => this.nextTask());
    this.debugHandle();
  }

  banner() {
    const L = this.lvl;
    const c = this.add.container(W / 2, 280).setDepth(400);
    c.add(text(this, 0, -46, `LEVEL ${L.id}`, 24, { weight: '900', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 6 }));
    c.add(text(this, 0, 6, L.name, 60, { font: DISPLAY, weight: DW, stroke: '#1d1530', strokeThickness: 12 }));
    c.add(text(this, 0, 60, L.intro, 24, { weight: '900', stroke: '#1d1530', strokeThickness: 6 }));
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2300, duration: 500, onComplete: () => c.destroy() });
  }

  // Task card: a dark rounded card with the task text.
  makeCard(x, y, w) {
    const c = this.add.container(x, y).setDepth(300);
    const g = this.add.graphics();
    const t = text(this, 0, 0, '', 21, { weight: '900', wrap: w - 40 });
    c.add([g, t]);
    c.set = (str, color = '#fff6e4') => {
      t.setText(str).setColor(color);
      const h = Math.max(56, t.height + 26);
      g.clear().fillStyle(0x1d1530, 0.85).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
      g.lineStyle(3, 0xffc83d, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
      c.setScale(0.92);
      this.tweens.add({ targets: c, scale: 1, duration: 200, ease: 'Back.out' });
    };
    return c;
  }

  nextTask() {
    this.ti++;
    this.drawDots();
    if (this.ti >= this.lvl.tasks.length) return this.finish(true);
    this.task = this.lvl.tasks[this.ti];
    this.task.misses = 0;
    this.airLeft = this.lvl.air;
    if (this.lvl.mode === 'grid') this.startGridTask();
    else this.startDiveTask();
  }

  drawDots() {
    if (!this.dots) this.dots = this.add.graphics().setDepth(300);
    const n = this.lvl.tasks.length;
    const cx = this.lvl.mode === 'grid' ? 775 : W / 2, y = this.lvl.mode === 'grid' ? 500 : H - 16;
    this.dots.clear();
    for (let i = 0; i < n; i++) {
      this.dots.fillStyle(i < this.ti ? 0x3ee6a4 : i === this.ti ? 0xffc83d : 0xffffff, i <= this.ti ? 1 : 0.3).fillCircle(cx + (i - (n - 1) / 2) * 22, y, 6);
    }
  }

  // ================= DIVE MODE (levels 1–2) =================
  setupDive() {
    this.tick = ocean(this);
    this.items = [];
    this.jellies = [];
    const L = this.lvl;
    // cold layers (level 2)
    if (L.mode === 'temp') {
      const g = this.add.graphics().setDepth(3);
      L.layers.forEach((t, i) => {
        const y0 = SURF_Y + i * 2 * M, h = 2 * M;
        const warm = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xffb04d), Phaser.Display.Color.ValueToColor(0x9fdcff), 5, i);
        const col = t > 0 ? Phaser.Display.Color.GetColor(warm.r, warm.g, warm.b) : 0xbfefff;
        g.fillStyle(col, t > 0 ? 0.16 : 0.13 + i * 0.03).fillRect(80, y0, W - 80, h);
        g.lineStyle(1, 0xffffff, 0.25).lineBetween(80, y0 + h, W, y0 + h);
        const tag = this.add.container(W - 58, y0 + h / 2).setDepth(20);
        const tg = this.add.graphics();
        tg.fillStyle(t <= 0 ? 0x4fc3ff : 0xff8a5b).fillRoundedRect(-42, -15, 84, 30, 15);
        tag.add([tg, text(this, 0, 0, fmtDeg(t), 17, { weight: '900', color: '#1d1530' })]);
        if (t <= 0) for (let k = 0; k < 4; k++) this.add.image(120 + k * 210 + (i % 2) * 90, y0 + 10 + (k % 2) * 30, 'dot').setScale(0.35).setAlpha(0.6).setDepth(3); // ice flecks
      });
      // one crystal sample in every layer
      L.layers.forEach((t, i) => this.items.push(this.makeItem('crystal', this.freeX(), SURF_Y + i * 2 * M + M, { layer: i })));
    }
    // depth gauge on the left
    const gg = this.add.graphics().setDepth(20);
    gg.fillStyle(0x1d1530, 0.55).fillRoundedRect(10, SURF_Y - 14, 62, MAX_DEPTH * M + 28, 16);
    for (let d = 0; d <= MAX_DEPTH; d++) {
      const y = SURF_Y + d * M;
      gg.lineStyle(2, 0xfff6e4, d % 2 === 0 ? 1 : 0.5).lineBetween(58, y, 70, y);
      if (L.mode === 'dive' || d % 2 === 0) this.add.text(52, y, fmtInt(-d), { fontFamily: 'Nunito', fontStyle: '900', fontSize: '15px', color: '#fff6e4' }).setOrigin(1, 0.5).setDepth(21);
    }
    this.add.text(41, SURF_Y - 30, 'm', { fontFamily: 'Nunito', fontStyle: '900', fontSize: '15px', color: '#1d1530' }).setOrigin(0.5).setDepth(21);
    this.marker = this.add.triangle(80, SURF_Y, 0, -8, 0, 8, -12, 0, 0xffc83d).setDepth(22);
    this.depthTag = text(this, 120, SURF_Y, '', 16, { weight: '900', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 5 }).setDepth(22);
    // submarine
    this.sub = this.add.image(170, SURF_Y + 40, 'sub').setDepth(30).setScale(0.8);
    this.vx = 0; this.vy = 0;
    this.trail = this.add.particles(0, 0, 'dot', {
      speedX: { min: -80, max: -30 }, speedY: { min: -30, max: -10 }, scale: { start: 0.3, end: 0.1 }, alpha: { start: 0.7, end: 0 },
      lifespan: 900, frequency: 80, tint: 0xe8fbff, follow: this.sub, followOffset: { x: -48, y: 4 },
    }).setDepth(29);
    for (let i = 0; i < L.jellies; i++) this.spawnJelly(i);
    this.card = this.makeCard(W / 2 + 60, 92, 520);
    this.prompt = text(this, W / 2 + 60, 140, '', 17, { weight: '900', stroke: '#1d1530', strokeThickness: 5 }).setDepth(300);
  }

  freeX() {
    // spread items across the water, away from the gauge
    this.slot = ((this.slot ?? Math.floor(Math.random() * 4)) + 1) % 4;
    return 250 + this.slot * 165 + Phaser.Math.Between(-30, 30);
  }

  makeItem(kind, x, y, data) {
    const c = this.add.container(x, y).setDepth(25);
    if (kind === 'clam') c.add(this.add.image(0, 14, 'ledge'));
    const img = this.add.image(0, 0, kind);
    c.add(img);
    c.img = img;
    Object.assign(c, data, { kind, live: true });
    c.setScale(0);
    this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.out' });
    if (kind === 'crystal') this.tweens.add({ targets: img, y: -4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return c;
  }

  spawnJelly(i) {
    const j = this.add.image(Phaser.Math.Between(300, 900), SURF_Y + Phaser.Math.Between(2, MAX_DEPTH - 1) * M, 'jelly').setDepth(26).setScale(0.7);
    j.vx = (i % 2 ? -1 : 1) * Phaser.Math.Between(40, 70 + this.levelId * 10);
    j.baseY = j.y;
    j.t = Math.random() * 6;
    this.tweens.add({ targets: j, scaleY: 0.6, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.jellies.push(j);
  }

  startDiveTask() {
    const t = this.task;
    this.card.set(t.text);
    this.prompt.setText(this.ti === 0 ? 'Steer with arrows · Space to grab' : '');
    if (t.kind === 'depth') {
      this.items.forEach((it) => this.tweens.add({ targets: it, scale: 0, duration: 200, onComplete: () => it.destroy() }));
      this.items = t.choices.map((d) => this.makeItem('clam', this.freeX(), SURF_Y + -d * M, { metres: d }));
    }
  }

  subDepth() { return -Math.round((this.sub.y - SURF_Y) / M); }

  updateDive(dt) {
    const k = this.keys, s = this.sub;
    const ax = ((k.RIGHT.isDown || k.D.isDown) - (k.LEFT.isDown || k.A.isDown)) * ACC;
    const ay = ((k.DOWN.isDown || k.S.isDown) - (k.UP.isDown || k.W.isDown)) * ACC;
    this.vx = Phaser.Math.Clamp(this.vx + ax * dt, -MAXV, MAXV);
    this.vy = Phaser.Math.Clamp(this.vy + ay * dt, -MAXV, MAXV);
    if (!ax) this.vx *= Math.pow(0.04, dt);
    if (!ay) this.vy *= Math.pow(0.04, dt);
    s.x = Phaser.Math.Clamp(s.x + this.vx * dt, 140, W - 110);
    s.y = Phaser.Math.Clamp(s.y + this.vy * dt, SURF_Y + 6, SURF_Y + MAX_DEPTH * M - 6);
    if (this.vx > 20) s.setFlipX(false);
    if (this.vx < -20) s.setFlipX(true);
    this.trail.followOffset.x = s.flipX ? 48 : -48;
    s.angle = Phaser.Math.Clamp(this.vy * 0.04, -8, 8) * (s.flipX ? -1 : 1);
    // gauge marker follows the sub
    const d = this.subDepth();
    this.marker.y = s.y;
    this.depthTag.setPosition(s.x, s.y - 46);
    this.depthTag.setText(this.lvl.mode === 'dive' ? `${fmtInt(d)} m` : '');
    // jellyfish
    for (const j of this.jellies) {
      j.t += dt;
      j.x += j.vx * dt;
      j.y = j.baseY + Math.sin(j.t * 1.5) * 14;
      if (j.x < 100 || j.x > W - 20) { j.vx *= -1; j.setFlipX(j.vx < 0); }
      if (this.inv <= 0 && Phaser.Math.Distance.Between(j.x, j.y, s.x, s.y) < 44) {
        this.vx = (s.x < j.x ? -1 : 1) * 260;
        this.vy = (s.y < j.y ? -1 : 1) * 160;
        this.hurt('Ouch, jellyfish!');
      }
    }
  }

  grab() {
    const s = this.sub;
    const claw = { x: s.x + (s.flipX ? -46 : 46), y: s.y + 20 };
    let best = null, bd = 60;
    for (const it of this.items) {
      if (!it.live) continue;
      const d = Math.min(Phaser.Math.Distance.Between(claw.x, claw.y, it.x, it.y), Phaser.Math.Distance.Between(s.x, s.y, it.x, it.y));
      if (d < bd) { bd = d; best = it; }
    }
    if (!best) { this.prompt.setText('Get closer, then grab'); return; }
    const t = this.task;
    const ok = t.kind === 'depth' ? best.metres === t.target : best.layer === t.layer;
    if (ok) {
      best.live = false;
      this.sound.play('grab', { volume: 0.5 });
      this.sound.play('correct', { volume: 0.45 });
      this.fx.explode(30, best.x, best.y);
      this.gain(t.misses ? 3 : 5);
      this.tweens.add({ targets: best, x: W - 150, y: 35, scale: 0.3, duration: 500, ease: 'Quad.in', onComplete: () => best.destroy() });
      if (t.kind === 'temp') {
        // a fresh sample grows back in that layer
        const i = best.layer;
        this.items = this.items.filter((x) => x !== best);
        this.time.delayedCall(700, () => this.items.push(this.makeItem('crystal', this.freeX(), SURF_Y + i * 2 * M + M, { layer: i })));
      }
      this.time.delayedCall(700, () => !this.over && this.nextTask());
    } else {
      t.misses++;
      if (best.kind === 'clam') { best.img.setTexture('clam-shut'); best.live = false; }
      const where = t.kind === 'depth' ? `That one is at ${fmtInt(best.metres)} m` : `That water is ${fmtDeg(this.lvl.layers[best.layer])}`;
      this.hurt(where);
    }
  }

  // ================= GRID MODE (levels 3–5) =================
  setupGrid() {
    this.add.rectangle(0, 0, W, H, 0x06232e).setOrigin(0);
    const g = this.add.graphics();
    // radar glow panel
    g.fillStyle(0x0b3a46).fillRoundedRect(GX - 66, GY - GRID_H * CELL - 52, GRID_W * CELL + 104, GRID_H * CELL + 110, 26);
    g.lineStyle(2, 0x3ee6a4, 0.18);
    for (let x = 0; x <= GRID_W; x++) g.lineBetween(gp([x, 0]).x, gp([x, 0]).y, gp([x, GRID_H]).x, gp([x, GRID_H]).y);
    for (let y = 0; y <= GRID_H; y++) g.lineBetween(gp([0, y]).x, gp([0, y]).y, gp([GRID_W, y]).x, gp([GRID_W, y]).y);
    g.lineStyle(3, 0x3ee6a4, 0.9);
    g.lineBetween(gp([0, 0]).x, gp([0, 0]).y, gp([GRID_W, 0]).x + 16, gp([GRID_W, 0]).y);
    g.lineBetween(gp([0, 0]).x, gp([0, 0]).y, gp([0, GRID_H]).x, gp([0, GRID_H]).y - 16);
    for (let x = 0; x <= GRID_W; x++) this.add.text(gp([x, 0]).x, GY + 20, String(x), { fontFamily: 'Nunito', fontStyle: '900', fontSize: '15px', color: '#7dffc8' }).setOrigin(0.5);
    for (let y = 1; y <= GRID_H; y++) this.add.text(GX - 20, gp([0, y]).y, String(y), { fontFamily: 'Nunito', fontStyle: '900', fontSize: '15px', color: '#7dffc8' }).setOrigin(0.5);
    text(this, gp([GRID_W, 0]).x + 32, GY, 'x', 18, { weight: '900', color: '#7dffc8' });
    text(this, GX, gp([0, GRID_H]).y - 32, 'y', 18, { weight: '900', color: '#7dffc8' });
    // sweeping sonar line
    this.sweep = this.add.graphics().setDepth(5);
    this.sweepA = 0;
    this.layer = this.add.container(0, 0).setDepth(10);
    this.pos = [0, 0];
    const p = gp(this.pos);
    this.sub = this.add.image(p.x, p.y, 'sub-icon').setDepth(30);
    this.posTag = text(this, p.x, p.y - 28, '', 14, { weight: '900', color: '#ffc83d', stroke: '#06232e', strokeThickness: 4 }).setDepth(31);
    this.sharks = [];
    for (let i = 0; i < (this.lvl.sharks || 0); i++) {
      const axis = i % 2 ? 'y' : 'x';
      const s = { axis, line: axis === 'x' ? Phaser.Math.Between(2, GRID_H - 2) : Phaser.Math.Between(3, GRID_W - 3), pos: Phaser.Math.Between(2, 6), dir: 1 };
      s.img = this.add.image(0, 0, 'shark').setDepth(28).setScale(0.8);
      this.sharks.push(s);
      this.placeShark(s, true);
    }
    this.sharkT = 0;
    // right-hand panel
    this.card = this.makeCard(775, 140, 300);
    this.prompt = text(this, 775, 440, '', 16, { weight: '900', color: '#7dffc8', wrap: 290 }).setDepth(300);
    this.optBtns = [];
    this.moveRepeat = 0;
  }

  placeShark(s, instant) {
    const p = gp(sharkPoint(s));
    s.img.setFlipX(s.dir < 0 && s.axis === 'x');
    s.img.setAngle(s.axis === 'y' ? (s.dir > 0 ? -90 : 90) : 0);
    if (instant) s.img.setPosition(p.x, p.y);
    else this.tweens.add({ targets: s.img, x: p.x, y: p.y, duration: 380 });
  }

  startGridTask() {
    const t = this.task;
    this.tweens.killTweensOf(this.layer.list);
    this.layer.removeAll(true);
    this.optBtns.forEach((b) => b.destroy());
    this.optBtns = [];
    this.card.set(t.text);
    this.prompt.setText(t.kind === 'read' ? 'Press 1, 2 or 3' : 'Arrows to move · Space to drop beacon');
    if (t.kind === 'read') {
      const p = gp(t.target);
      const blip = this.add.image(p.x, p.y, 'wreck').setScale(0.9);
      const ring = this.add.circle(p.x, p.y, 10).setStrokeStyle(3, 0x3ee6a4);
      this.tweens.add({ targets: ring, radius: 34, alpha: 0, duration: 1100, repeat: -1 });
      this.layer.add([ring, blip]);
      t.options.forEach((o, i) => {
        const b = button(this, 775, 250 + i * 66, `${i + 1}   ${fmtPt(o)}`, { w: 220, h: 52, size: 22, fill: 0x1f6f7a, edge: 0x0b3a46 });
        b.setDepth(300).on('click', () => this.answerRead(i));
        this.optBtns.push(b);
      });
      this.sound.play('ping', { volume: 0.35 });
    }
    if (t.kind === 'mirror') {
      const g = this.add.graphics();
      g.lineStyle(4, 0xff5d73, 0.9);
      const a = t.line.axis === 'x' ? gp([t.line.at, -0.4]) : gp([-0.4, t.line.at]);
      const b = t.line.axis === 'x' ? gp([t.line.at, GRID_H + 0.4]) : gp([GRID_W + 0.4, t.line.at]);
      const len = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
      for (let d = 0; d < len; d += 18) {
        const f1 = d / len, f2 = Math.min(1, (d + 10) / len);
        g.lineBetween(a.x + (b.x - a.x) * f1, a.y + (b.y - a.y) * f1, a.x + (b.x - a.x) * f2, a.y + (b.y - a.y) * f2);
      }
      const p = gp(t.known);
      this.layer.add([g, this.add.image(p.x, p.y, 'wreck')]);
      const lab = t.line.axis === 'x' ? `x = ${t.line.at}` : `y = ${t.line.at}`;
      this.layer.add(text(this, t.line.axis === 'x' ? gp([t.line.at, 0]).x : gp([GRID_W, 0]).x + 30, t.line.axis === 'x' ? gp([0, GRID_H]).y - 30 : gp([0, t.line.at]).y - 16, lab, 15, { weight: '900', color: '#ff8aa0' }));
    }
  }

  moveGrid(dx, dy) {
    if (this.over || this.task?.kind === 'read') return;
    const nx = Phaser.Math.Clamp(this.pos[0] + dx, 0, GRID_W), ny = Phaser.Math.Clamp(this.pos[1] + dy, 0, GRID_H);
    if (nx === this.pos[0] && ny === this.pos[1]) return;
    this.prev = [...this.pos];
    this.pos = [nx, ny];
    const p = gp(this.pos);
    this.sound.play('step', { volume: 0.2 });
    if (dx) this.sub.setFlipX(dx < 0);
    this.tweens.add({ targets: this.sub, x: p.x, y: p.y, duration: 110 });
    this.tweens.add({ targets: this.posTag, x: p.x, y: p.y - 28, duration: 110 });
    this.posTag.setText(this.levelId === 3 ? fmtPt(this.pos) : '');
    this.checkSharks();
  }

  dropBeacon() {
    const t = this.task;
    if (this.over || !t || t.kind === 'read' || this.dropping) return;
    const ok = this.pos[0] === t.target[0] && this.pos[1] === t.target[1];
    const p = gp(this.pos);
    const b = this.add.image(p.x, p.y - 30, 'beacon');
    this.layer.add(b);
    this.tweens.add({ targets: b, y: p.y, duration: 200, ease: 'Bounce.out' });
    this.sound.play('ping', { volume: 0.4 });
    if (ok) {
      this.dropping = true;
      this.sound.play('correct', { volume: 0.5 });
      this.fx.explode(30, p.x, p.y);
      if (t.kind === 'mirror') this.layer.add(this.add.image(p.x, p.y, 'wreck').setAlpha(0.9));
      this.gain(t.misses ? 3 : 5);
      this.time.delayedCall(900, () => { this.dropping = false; if (!this.over) this.nextTask(); });
    } else {
      t.misses++;
      this.tweens.add({ targets: b, alpha: 0, delay: 600, duration: 300 });
      const swapped = this.pos[0] === t.target[1] && this.pos[1] === t.target[0];
      this.hurt(swapped ? `You're at ${fmtPt(this.pos)}. Across first, then up!` : `You're at ${fmtPt(this.pos)}`);
      if (t.misses >= 2) this.gridHint(t.target);
    }
  }

  gridHint(target) {
    const g = this.add.graphics();
    g.lineStyle(3, 0xffc83d, 0.6);
    const a = gp([target[0], 0]), b = gp([target[0], target[1]]), c = gp([0, target[1]]);
    g.lineBetween(a.x, a.y, b.x, b.y).lineBetween(c.x, c.y, b.x, b.y);
    this.layer.add(g);
    this.tweens.add({ targets: g, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
  }

  answerRead(i) {
    const t = this.task;
    if (this.over || !t || t.kind !== 'read' || this.answered === this.ti) return;
    this.answered = this.ti;
    const right = t.options.findIndex((o) => o[0] === t.target[0] && o[1] === t.target[1]);
    this.optBtns[right].label.setColor('#3ee6a4');
    if (i === right) {
      this.sound.play('correct', { volume: 0.5 });
      this.fx.explode(24, gp(t.target).x, gp(t.target).y);
      this.gain(5);
    } else {
      this.optBtns[i].label.setColor('#ff8aa0');
      this.hurt(`It was ${fmtPt(t.target)}. Across, then up.`);
    }
    this.time.delayedCall(1300, () => !this.over && this.nextTask());
  }

  checkSharks() {
    for (const s of this.sharks) {
      const p = sharkPoint(s);
      if (p[0] === this.pos[0] && p[1] === this.pos[1] && this.inv <= 0) {
        this.hurt('Shark!');
        if (this.prev) {
          this.pos = this.prev;
          const q = gp(this.pos);
          this.tweens.add({ targets: [this.sub], x: q.x, y: q.y, duration: 150 });
          this.posTag.setPosition(q.x, q.y - 28);
        }
      }
    }
  }

  updateGrid(dt) {
    this.sweepA += dt * 1.6;
    const o = gp([0, 0]);
    const r = Math.hypot(GRID_W * CELL, GRID_H * CELL);
    this.sweep.clear();
    for (let k = 0; k < 10; k++) {
      const a = -this.sweepA + k * 0.03;
      this.sweep.lineStyle(3, 0x3ee6a4, 0.03 + k * 0.02).lineBetween(o.x, o.y, o.x + Math.cos(-Math.abs(Math.sin(a)) * Math.PI / 2) * r, o.y + Math.sin(-Math.abs(Math.sin(a)) * Math.PI / 2) * r);
    }
    // held keys repeat
    const k = this.keys;
    const dx = (k.RIGHT.isDown || k.D.isDown) - (k.LEFT.isDown || k.A.isDown);
    const dy = (k.UP.isDown || k.W.isDown) - (k.DOWN.isDown || k.S.isDown);
    if (dx || dy) {
      this.moveRepeat -= dt;
      if (this.moveRepeat <= 0) { this.moveGrid(dx, dx ? 0 : dy); this.moveRepeat = this.held ? 0.14 : 0.32; this.held = true; }
    } else { this.moveRepeat = 0; this.held = false; }
    // sharks swim on their own
    if (this.sharks.length && !this.over) {
      this.sharkT += dt;
      if (this.sharkT > 0.75) {
        this.sharkT = 0;
        this.sharks.forEach((s, i) => { const n = sharkStep(s); Object.assign(s, n); this.placeShark(s); });
        this.checkSharks();
      }
    }
    // air (level 5)
    if (this.lvl.air && this.task && !this.over) {
      this.airLeft -= dt;
      if (!this.airBar) this.airBar = this.add.graphics().setDepth(300);
      const f = Phaser.Math.Clamp(this.airLeft / this.lvl.air, 0, 1);
      this.airBar.clear().fillStyle(0x1d1530, 0.7).fillRoundedRect(655, 470, 240, 12, 6)
        .fillStyle(f < 0.25 ? 0xff5d73 : 0x4fc3ff).fillRoundedRect(655, 470, Math.max(12, 240 * f), 12, 6);
      if (this.airLeft <= 0) {
        this.airLeft = this.lvl.air;
        this.hurt('Out of air! Quicker.');
      }
    }
  }

  // ================= shared =================
  onKey(e) {
    if (this.over) return;
    if (this.lvl.mode === 'grid') {
      if (e.code === 'Space' || e.code === 'Enter') this.dropBeacon();
      const idx = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (idx !== undefined) this.answerRead(idx);
    } else if (e.code === 'Space' || e.code === 'Enter') this.grab();
  }

  gain(n) {
    this.coins += n;
    this.hud.setCoins(this.coins);
  }

  hurt(msg) {
    if (this.over) return;
    this.hearts--;
    this.inv = 1.4;
    this.hud.setHearts(this.hearts);
    this.sound.play('hurt', { volume: 0.5 });
    this.cameras.main.shake(180, 0.008);
    this.cameras.main.flash(140, 255, 80, 100);
    this.tweens.add({ targets: this.sub, alpha: 0.3, duration: 100, yoyo: true, repeat: 4, onComplete: () => this.sub.setAlpha(1) });
    this.prompt.setText(msg).setColor('#ff8aa0');
    this.time.delayedCall(2200, () => this.prompt.setColor(this.lvl.mode === 'grid' ? '#7dffc8' : '#fff6e4'));
    if (this.hearts <= 0) {
      this.over = true;
      this.time.delayedCall(900, () => this.finish(false));
    }
  }

  update(_, dtMs) {
    const dt = Math.min(dtMs, 50) / 1000;
    if (this.inv > 0) this.inv -= dt;
    if (this.tick) this.tick(dtMs);
    if (this.over) return;
    if (this.lvl.mode === 'grid') this.updateGrid(dt);
    else this.updateDive(dt);
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.over = true;
    this.optBtns?.forEach((b) => b.destroy());
    const stars = Math.max(1, this.hearts);
    if (won) { save.finish(this.levelId, stars); this.sound.play('fanfare', { volume: 0.6 }); }
    endCard(this, {
      won, stars, font: DISPLAY, weight: DW,
      title: won ? 'Mission done!' : 'Back to base',
      line: won ? `${this.coins} coins` : 'Out of hearts. Dive again?',
      hasNext: this.levelId < LEVELS.length,
      onNext: () => this.scene.start('Play', { level: this.levelId + 1 }),
      onReplay: () => this.scene.start('Play', { level: this.levelId }),
      onLevels: () => this.scene.start('Select'),
    });
  }

  debugHandle() {
    const s = this;
    window.dd.play = {
      state: () => ({ level: s.levelId, task: s.ti, tasks: s.lvl.tasks.length, hearts: s.hearts, ended: !!s.ended, won: !!s.ended && s.hearts > 0, kind: s.task?.kind }),
      // dive: park the sub on the right item; grid: put the sub on the target
      toAnswer: (wrong = false) => {
        const t = s.task;
        if (s.lvl.mode === 'grid') {
          if (t.kind === 'read') return;
          s.pos = wrong ? [t.target[1], t.target[0]] : [...t.target];
          const p = gp(s.pos); s.sub.setPosition(p.x, p.y);
          return;
        }
        const it = s.items.find((i) => i.live && (wrong ? (t.kind === 'depth' ? i.metres !== t.target : i.layer !== t.layer) : (t.kind === 'depth' ? i.metres === t.target : i.layer === t.layer)));
        if (it) { s.sub.setPosition(it.x - 40, it.y - 16); s.sub.setFlipX(false); s.vx = s.vy = 0; }
      },
      act: () => (s.lvl.mode === 'grid' ? s.dropBeacon() : s.grab()),
      read: (wrong = false) => {
        const t = s.task;
        const right = t.options.findIndex((o) => o[0] === t.target[0] && o[1] === t.target[1]);
        s.answerRead(wrong ? (right + 1) % 3 : right);
      },
      calm: () => { s.jellies?.forEach((j) => j.setVisible(false).setPosition(-999, -999)); s.sharks?.forEach((k) => { k.line = -50; }); },
    };
  }
}
