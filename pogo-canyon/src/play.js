import Phaser from 'phaser';
import { LINE_Y, X0, XT } from './art.js';
import { buildLevel, LEVELS, simulate, solveLeg } from './canyon.js';
import { DISPLAY, save, canyon } from './main.js';
import { text, button, muteButton } from '../../shared/ui.js';
import { playMusic, endCard, W, H } from '../../shared/menus.js';
import { hudTop } from '../../shared/common-art.js';

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }
  init(data) {
    this.levelId = data.level || 1;
    this.seed = data.seed ?? Math.floor(Math.random() * 1e6);
    // Phaser reuses this scene object for every level, so clear what the last one left behind.
    this.ended = false;
    this.busy = false;
    this.crumbleTimer = null;
  }

  create() {
    const lvl = (this.lvl = buildLevel(this.levelId, this.seed));
    playMusic(this, lvl.music);
    this.tick = canyon(this);
    this.lava = this.children.list.find((o) => o.texture && o.texture.key === 'lava');
    this.hearts = 3;
    this.coins = 0;
    this.ci = -1;          // crossing index
    this.phase = 'plan';   // plan | fly | over
    this.layer = this.add.container(0, 0).setDepth(8);
    this.add.image(X0 - 100, LINE_Y, 'ledge').setOrigin(0.5, 0).setDepth(7.9);
    this.kid = this.add.image(X0 - 40, LINE_Y, 'kid').setOrigin(0.505, 1).setDepth(20);
    this.sparks = this.add.particles(0, 0, 'dot', {
      speed: { min: 120, max: 320 }, angle: { min: 200, max: 340 }, gravityY: 500, scale: { start: 0.8, end: 0 },
      lifespan: 800, tint: [0xffc83d, 0x3ee6a4, 0xfff6e4], emitting: false,
    }).setDepth(40);
    this.splash = this.add.particles(0, 0, 'soft', {
      speed: { min: 80, max: 260 }, angle: { min: 230, max: 310 }, gravityY: 600, scale: { start: 0.35, end: 0 },
      lifespan: 700, tint: [0xffd34d, 0xff8a2b, 0xc8321e], blendMode: 'ADD', emitting: false,
    }).setDepth(40);

    this.hud = hudTop(this, { levelId: this.levelId, name: lvl.name, hearts: 3, font: DISPLAY, text });
    muteButton(this, W - 34, 35);
    this.prompt = text(this, W / 2, 210, '', 20, { weight: '900', stroke: '#1d1530', strokeThickness: 6 }).setDepth(300);
    this.eq = text(this, W / 2, 508, '', 30, { font: DISPLAY, weight: 'normal', stroke: '#1d1530', strokeThickness: 8 }).setDepth(300);
    this.dots = this.add.graphics().setDepth(300);
    this.input.keyboard.on('keydown', (e) => this.onKey(e));
    this.banner();
    this.time.delayedCall(300, () => this.nextCrossing());
    this.debugHandle();
  }

  banner() {
    const L = this.lvl;
    const c = this.add.container(W / 2, 290).setDepth(400);
    c.add(text(this, 0, -46, `LEVEL ${L.id}`, 24, { weight: '900', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 6 }));
    c.add(text(this, 0, 6, L.name, 60, { font: DISPLAY, weight: 'normal', stroke: '#1d1530', strokeThickness: 12 }));
    c.add(text(this, 0, 60, L.intro, 24, { weight: '900', stroke: '#1d1530', strokeThickness: 6 }));
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2300, duration: 500, onComplete: () => c.destroy() });
  }

  // number → screen x for the current crossing
  x(n) { return X0 + n * this.ppu; }

  // ---------- crossings ----------
  nextCrossing() {
    this.ci++;
    this.drawDots();
    if (this.ci >= this.lvl.crossings.length) return this.finish(true);
    this.cross = this.lvl.crossings[this.ci];
    this.cross.attempts = 0;
    this.legIdx = 0;
    this.setupCrossing();
  }

  setupCrossing() {
    const c = this.cross;
    this.layer.removeAll(true);
    this.ppu = (XT - X0) / c.T;
    this.stones = [];
    this.ruler();
    // the flag pillar
    this.layer.add(this.add.image(XT, LINE_Y, 'stone').setOrigin(0.5, 0));
    this.layer.add(this.add.image(XT - 4, LINE_Y, 'flag').setOrigin(0.1, 1));
    this.layer.add(this.tag(XT, LINE_Y + 34, String(c.T), 0xffc83d));
    if (c.mid) {
      this.layer.add(this.add.image(this.x(c.mid), LINE_Y, 'island').setOrigin(0.5, 0).setScale(0.6, 1));
      this.layer.add(this.tag(this.x(c.mid), LINE_Y + 34, String(c.mid), 0x3ee6a4));
    }
    if (c.geyser) {
      const gx = this.x(c.geyser);
      const v = this.add.image(gx, 446, 'vent').setOrigin(0.5, 1);
      this.layer.add(v);
      this.layer.add(this.tag(gx, 408, String(c.geyser), 0xff5d73, 15));
      this.geyserPuff = this.add.particles(gx, 432, 'soft', {
        speedY: { min: -160, max: -90 }, speedX: { min: -16, max: 16 }, scale: { start: 0.3, end: 0.9 },
        alpha: { start: 0.5, end: 0 }, lifespan: 900, frequency: 160, tint: 0xfff0e0,
      }).setDepth(7);
      this.layer.add(this.geyserPuff);
    }
    this.startLeg();
    this.timeLeft = this.lvl.timer;
  }

  startLeg() {
    const lg = this.cross.legs[this.legIdx];
    this.leg = lg;
    this.pos = lg.start;
    this.kid.setPosition(lg.start === 0 ? X0 - 40 : this.x(lg.start), LINE_Y).setAngle(0).setAlpha(1).setTexture('kid');
    this.plan = { size: lg.options.length === 1 ? lg.options[0] : null, count: 1, hop: 0 };
    this.bounced = 0;
    this.phase = 'plan';
    this.eq.setText('');
    this.buildPanel();
    this.clearGhosts();
    if (this.cross.attempts >= 2 && this.levelId < 5) this.showGhosts();
  }

  ruler() {
    const T = this.cross.T, ppu = this.ppu;
    const g = this.add.graphics();
    const y = LINE_Y + 62;
    g.fillStyle(0x1d1530, 0.55).fillRoundedRect(X0 - 14, y - 12, XT - X0 + 28, 24, 12);
    g.lineStyle(3, 0xfff6e4, 0.9).lineBetween(X0, y, XT, y);
    const tick = [1, 2, 5, 10, 20].find((s) => s * ppu >= 7);
    const lab = [5, 10, 20, 50, 100].find((s) => s * ppu >= 46);
    for (let n = 0; n <= T; n += tick) {
      const big = n % lab === 0;
      g.lineStyle(big ? 3 : 2, 0xfff6e4, big ? 1 : 0.6).lineBetween(this.x(n), y - (big ? 9 : 5), this.x(n), y + (big ? 9 : 5));
    }
    this.layer.add(g);
    for (let n = 0; n <= T - lab * 0.6; n += lab)
      this.layer.add(text(this, this.x(n), y + 26, String(n), 15, { weight: '900', stroke: '#1d1530', strokeThickness: 4 }));
  }

  tag(x, y, str, fill, size = 18) {
    const c = this.add.container(x, y);
    const t = text(this, 0, 0, str, size, { font: DISPLAY, weight: 'normal', color: '#1d1530' });
    const w = Math.max(40, t.width + 18), h = size + 12;
    const g = this.add.graphics();
    g.fillStyle(0x1d1530, 0.45).fillRoundedRect(-w / 2, -h / 2 + 3, w, h, h / 2);
    g.fillStyle(fill).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    c.add([g, t]);
    return c;
  }

  showGhosts() {
    const sol = solveLeg(this.leg, this.cross.geyser);
    if (!sol) return;
    this.ghosts = [];
    let p = this.leg.start;
    for (let k = 0; k < sol.count; k++) {
      p += sol.size;
      const gh = this.add.image(this.x(p), LINE_Y + 8, 'ghost').setDepth(9).setScale(Math.min(1, (sol.size * this.ppu) / 54), 1);
      this.tweens.add({ targets: gh, alpha: { from: 0.4, to: 1 }, duration: 600, yoyo: true, repeat: -1 });
      this.ghosts.push(gh);
    }
    this.prompt.setText('The glowing marks show one way across');
  }

  clearGhosts() {
    (this.ghosts || []).forEach((g) => g.destroy());
    this.ghosts = [];
  }

  // ---------- plan panel ----------
  buildPanel() {
    if (this.panel) this.panel.destroy();
    const lg = this.leg, manual = this.lvl.manual;
    this.steppers = [];
    const p = this.add.container(W / 2, 108).setDepth(300);
    this.panel = p;
    const parts = [];
    // springs
    const springW = 74;
    const springs = this.add.container(0, 0);
    lg.options.forEach((s, i) => {
      const b = this.add.container(i * (springW + 10), 0);
      const g = this.add.graphics();
      const t = text(this, 0, -2, String(s), 30, { font: DISPLAY, weight: 'normal', color: '#1d1530' });
      const k = text(this, 0, 23, lg.options.length > 1 ? String(i + 1) : '', 11, { weight: '900', color: '#6d6385' });
      b.add([g, t, k]);
      b.draw = (on) => {
        g.clear();
        g.fillStyle(on ? 0xb8561a : 0x8a80a0).fillRoundedRect(-springW / 2, -30 + 4, springW, 60, 16);
        g.fillStyle(on ? 0xffc83d : 0xfff6e4).fillRoundedRect(-springW / 2, -30, springW, 60, 16);
      };
      b.draw(this.plan.size === s);
      b.setSize(springW, 64).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.pickSpring(s));
      b.size = s;
      springs.add(b);
    });
    springs.w = lg.options.length * (springW + 10) - 10;
    parts.push({ c: springs, label: lg.options.length > 1 ? 'SPRING' : 'YOUR SPRING', w: springs.w, firstOffset: springW / 2 });
    this.springBtns = springs.list;

    if (!manual) {
      parts.push(this.stepper('BOUNCES', () => this.plan.count, (d) => this.setCount(this.plan.count + d)));
      if (lg.hop) parts.push(this.stepper('HOP', () => this.plan.hop, (d) => this.setHop(this.plan.hop + d)));
      const go = button(this, 0, 0, 'GO', { w: 96, h: 60, size: 28, font: DISPLAY, fill: 0x3ee6a4, edge: 0x1f9b6c, color: '#1d1530' });
      go.on('click', () => this.launch());
      parts.push({ c: go, label: '', w: 96, firstOffset: 48 });
    }
    // lay out the parts in a row, centred, on a dark card
    const gap = 26;
    const total = parts.reduce((a, q) => a + q.w, 0) + gap * (parts.length - 1);
    const bg = this.add.graphics();
    bg.fillStyle(0x1d1530, 0.82).fillRoundedRect(-total / 2 - 22, -58, total + 44, 104, 26);
    p.add(bg);
    let x = -total / 2;
    for (const q of parts) {
      q.c.x = x + q.firstOffset;
      q.c.y = 8;
      p.add(q.c);
      if (q.label) p.add(text(this, x + q.w / 2, -40, q.label, 13, { weight: '900', color: '#ffc83d' }));
      x += q.w + gap;
    }
    p.setScale(0.9).setAlpha(0);
    this.tweens.add({ targets: p, scale: 1, alpha: 1, duration: 200, ease: 'Back.out' });
    this.prompt.setText(manual ? (this.plan.size ? 'Space · Bounce' : 'Pick a spring') : '');
    if (this.ghosts && this.ghosts.length) this.prompt.setText('The glowing marks show one way across');
  }

  stepper(label, get, change) {
    const c = this.add.container(0, 0);
    const w = 132;
    const minus = text(this, -w / 2 + 16, 0, '−', 34, { weight: '900', color: '#ffc83d' });
    const plus = text(this, w / 2 - 16, 0, '+', 34, { weight: '900', color: '#ffc83d' });
    const val = text(this, 0, 0, String(get()), 36, { font: DISPLAY, weight: 'normal' });
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.08).fillRoundedRect(-w / 2, -30, w, 60, 16);
    c.add([g, minus, plus, val]);
    minus.setInteractive({ useHandCursor: true }).on('pointerdown', () => change(-1));
    plus.setInteractive({ useHandCursor: true }).on('pointerdown', () => change(1));
    c.refresh = () => val.setText(String(get()));
    this.steppers.push(c);
    return { c, label, w, firstOffset: w / 2 };
  }

  refreshPanel() {
    this.springBtns.forEach((b) => b.draw(b.size === this.plan.size));
    this.steppers.forEach((s) => s.refresh());
  }

  pickSpring(s) {
    if (this.phase !== 'plan' || (this.lvl.manual && this.bounced > 0)) return;
    this.plan.size = s;
    this.sound.play('click', { volume: 0.5 });
    this.refreshPanel();
    if (this.lvl.manual) this.prompt.setText('Space · Bounce');
  }
  setCount(n) {
    if (this.phase !== 'plan') return;
    this.plan.count = Phaser.Math.Clamp(n, 1, 20);
    this.sound.play('click', { volume: 0.35 });
    this.refreshPanel();
  }
  setHop(n) {
    if (this.phase !== 'plan') return;
    this.plan.hop = Phaser.Math.Clamp(n, 0, 12);
    this.sound.play('click', { volume: 0.35 });
    this.refreshPanel();
  }

  onKey(e) {
    if (this.phase !== 'plan') return;
    const k = e.code;
    const idx = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[k];
    if (idx !== undefined && this.leg.options[idx] !== undefined) this.pickSpring(this.leg.options[idx]);
    if (this.lvl.manual) {
      if (k === 'Space' || k === 'Enter' || k === 'ArrowRight') this.manualBounce();
      return;
    }
    if (k === 'ArrowUp' || k === 'KeyW') this.setCount(this.plan.count + 1);
    if (k === 'ArrowDown' || k === 'KeyS') this.setCount(this.plan.count - 1);
    if (this.leg.hop && (k === 'ArrowRight' || k === 'KeyD')) this.setHop(this.plan.hop + 1);
    if (this.leg.hop && (k === 'ArrowLeft' || k === 'KeyA')) this.setHop(this.plan.hop - 1);
    if (k === 'Space' || k === 'Enter') this.launch();
  }

  // ---------- flight ----------
  launch() {
    if (this.phase !== 'plan') return;
    if (!this.plan.size) { this.prompt.setText('Pick a spring first'); return; }
    const res = simulate(this.leg, this.plan, this.cross.geyser);
    this.phase = 'fly';
    this.tweens.add({ targets: this.panel, alpha: 0.35, duration: 200 });
    this.prompt.setText('');
    this.flySequence(res.spots, res.result);
  }

  manualBounce() {
    if (!this.plan.size) { this.prompt.setText('Pick a spring first'); return; }
    if (this.busy) return;
    this.busy = true;
    if (this.crumbleTimer) this.crumbleTimer.remove();
    const next = this.pos + this.plan.size;
    this.bounced++;
    this.refreshPanel();
    const result = next > this.leg.end ? 'over' : next === this.leg.end ? 'flag' : 'mid';
    this.hopTo(next, this.bounced, () => {
      this.busy = false;
      if (result === 'flag') return this.legDone();
      if (result === 'over') return this.fallIn('Too far!');
      // waiting on a stone too long makes it crumble
      this.prompt.setText('Space · Bounce');
      this.crumbleTimer = this.time.delayedCall(4000, () => this.crumble('Keep moving!'));
    });
  }

  flySequence(spots, result) {
    let i = 0;
    const step = () => {
      if (i >= spots.length) {
        if (result === 'flag') return this.legDone();
        if (result === 'short') return this.time.delayedCall(250, () => this.crumble('Too short!'));
        return;
      }
      const n = spots[i];
      i++;
      const isLast = i === spots.length;
      const isHop = this.leg.hop && isLast && this.plan.hop > 0;
      this.hopTo(n, i, () => {
        if (isLast && result === 'over') return this.fallIn('Too far!');
        if (isLast && result === 'geyser') return this.erupt();
        step();
      }, isHop);
    };
    step();
  }

  // hop from the current spot to number n; counter k for the equation
  hopTo(n, k, done, isHop = false) {
    const fromX = this.kid.x;
    const landX = Math.min(this.x(n), W + 60);
    const onStone = n <= this.leg.end && n !== this.cross.geyser;
    if (onStone && n !== this.cross.T && n !== this.cross.mid) this.raiseStone(n);
    const dist = Math.abs(landX - fromX);
    const apex = 60 + Math.min(140, dist * 0.35);
    const dur = Phaser.Math.Clamp(300 + dist * 1.2, 380, 900);
    this.sound.play('boing', { volume: 0.35 });
    this.kid.setTexture('kid');
    const startY = this.kid.y;
    const landY = onStone ? LINE_Y : LINE_Y + 40;
    this.tweens.addCounter({
      from: 0, to: 1, duration: dur,
      onUpdate: (tw) => {
        const t = tw.getValue();
        this.kid.x = fromX + (landX - fromX) * t;
        this.kid.y = startY + (landY - startY) * t - Math.sin(t * Math.PI) * apex;
        this.kid.angle = (t - 0.5) * 16;
      },
      onComplete: () => {
        this.kid.angle = 0;
        this.pos = n;
        if (onStone) {
          this.sound.play('land', { volume: 0.3 });
          this.kid.setTexture('kid-squash');
          this.time.delayedCall(110, () => this.kid.setTexture('kid'));
          const label = isHop ? `+${this.plan.hop}` : String(n);
          this.popLabel(this.x(n), label, isHop ? '#4fc3ff' : '#fff6e4');
        }
        this.updateEq(k, isHop);
        done();
      },
    });
  }

  updateEq(k, isHop) {
    const s = this.plan.size, from = this.leg.start;
    const pre = from ? `${from} + ` : '';
    if (isHop) this.eq.setText(`${pre}${s} × ${k - 1} + ${this.plan.hop} = ${this.pos}`);
    else this.eq.setText(`${pre}${s} × ${k} = ${this.pos}`);
  }

  popLabel(x, str, color) {
    const t = text(this, x, LINE_Y - 116, str, 26, { font: DISPLAY, weight: 'normal', color, stroke: '#1d1530', strokeThickness: 7 }).setDepth(30);
    t.setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: 900, duration: 400, onComplete: () => t.destroy() });
  }

  raiseStone(n) {
    const w = Phaser.Math.Clamp(this.plan.size * this.ppu * 0.8, 22, 50);
    const st = this.add.image(this.x(n), H + 10, 'stone').setOrigin(0.5, 0).setDepth(9).setDisplaySize(w, 170);
    this.tweens.add({ targets: st, y: LINE_Y, duration: 260, ease: 'Back.out' });
    this.sound.play('rise', { volume: 0.15 });
    this.stones.push(st);
    return st;
  }

  legDone() {
    const c = this.cross;
    if (this.legIdx < c.legs.length - 1) {
      this.legIdx++;
      this.sound.play('correct', { volume: 0.4 });
      this.sparks.explode(20, this.kid.x, LINE_Y);
      this.time.delayedCall(600, () => this.startLeg());
      return;
    }
    // crossing complete
    this.phase = 'over-cross';
    const bonus = c.attempts === 0 ? 8 : 5;
    this.coins += bonus;
    this.hud.setCoins(this.coins);
    this.sound.play('correct', { volume: 0.6 });
    this.sparks.explode(50, XT, LINE_Y - 40);
    this.popLabel(XT, `+${bonus}`, '#ffc83d');
    if (this.panel) this.tweens.add({ targets: this.panel, alpha: 0, duration: 200 });
    this.tweens.add({ targets: this.kid, y: LINE_Y - 50, duration: 220, yoyo: true, repeat: 1 });
    this.time.delayedCall(1500, () => {
      this.tweens.add({
        targets: this.stones, y: H + 20, duration: 400, ease: 'Quad.in',
        onComplete: () => this.stones.forEach((s) => s.destroy()),
      });
      this.time.delayedCall(450, () => this.nextCrossing());
    });
  }

  crumble(msg) {
    if (this.phase === 'over') return;
    const st = this.stones.at(-1);
    this.sound.play('crumble', { volume: 0.5 });
    if (st) this.tweens.add({ targets: st, x: st.x + 3, duration: 50, yoyo: true, repeat: 4, onComplete: () => this.tweens.add({ targets: st, y: H + 20, duration: 500, ease: 'Quad.in' }) });
    this.time.delayedCall(320, () => this.fallIn(msg));
  }

  erupt() {
    this.sound.play('geyser', { volume: 0.5 });
    this.splash.explode(40, this.kid.x, 440);
    this.cameras.main.shake(260, 0.012);
    this.tweens.add({ targets: this.kid, y: LINE_Y - 160, angle: 200, duration: 450, ease: 'Quad.out', onComplete: () => this.fallIn('Geyser!') });
  }

  fallIn(msg) {
    if (this.phase === 'over') return;
    this.phase = 'falling';
    if (this.crumbleTimer) this.crumbleTimer.remove();
    this.tweens.add({
      targets: this.kid, y: 470, angle: this.kid.angle + 40, duration: 380, ease: 'Quad.in',
      onComplete: () => {
        this.sound.play('sizzle', { volume: 0.5 });
        this.splash.explode(30, this.kid.x, 445);
        this.kid.setAlpha(0);
        this.loseHeart(msg);
        if (this.phase === 'over') return;
        this.cross.attempts++;
        this.time.delayedCall(900, () => {
          this.stones.forEach((s) => s.destroy());
          this.stones = [];
          this.busy = false;
          this.startLeg();
        });
      },
    });
  }

  loseHeart(msg) {
    this.hearts--;
    this.hud.setHearts(this.hearts);
    this.cameras.main.flash(150, 255, 80, 100);
    this.prompt.setText(msg).setColor('#ff8aa0');
    this.time.delayedCall(1200, () => this.prompt.setColor('#fff6e4'));
    if (this.hearts <= 0) {
      this.phase = 'over';
      this.time.delayedCall(900, () => this.finish(false));
    }
  }

  drawDots() {
    const n = this.lvl.crossings.length, g = this.dots;
    g.clear();
    for (let i = 0; i < n; i++) {
      const x = W / 2 + (i - (n - 1) / 2) * 22;
      g.fillStyle(i < this.ci ? 0x3ee6a4 : i === this.ci ? 0xffc83d : 0xffffff, i <= this.ci ? 1 : 0.25).fillCircle(x, 166, 6);
    }
  }

  // ---------- loop ----------
  update(_, dt) {
    this.tick(dt);
    if (!this.lvl.timer || !this.cross || this.phase === 'over' || this.phase === 'over-cross') return;
    this.timeLeft -= dt / 1000;
    const f = Phaser.Math.Clamp(1 - this.timeLeft / this.lvl.timer, 0, 1);
    if (this.lava) this.lava.y = 440 - f * 40;
    if (!this.timerBar) this.timerBar = this.add.graphics().setDepth(300);
    this.timerBar.clear().fillStyle(0x1d1530, 0.6).fillRoundedRect(W / 2 - 80, 182, 160, 8, 4)
      .fillStyle(f > 0.75 ? 0xff5d73 : 0xff8a2b).fillRoundedRect(W / 2 - 80, 182, Math.max(8, 160 * (1 - f)), 8, 4);
    if (this.timeLeft <= 0 && this.phase === 'plan') {
      this.timeLeft = this.lvl.timer;
      this.sound.play('sizzle', { volume: 0.5 });
      this.loseHeart('Lava rising! Be quicker.');
    }
  }

  finish(won) {
    if (this.ended) return;
    this.ended = true;
    this.phase = 'over';
    if (this.panel) this.panel.setVisible(false);
    const stars = Math.max(1, this.hearts);
    if (won) { save.finish(this.levelId, stars); this.sound.play('fanfare', { volume: 0.6 }); }
    endCard(this, {
      won, stars, font: DISPLAY,
      title: won ? 'Canyon crossed!' : 'Lava wins',
      line: won ? `${this.coins} coins` : 'Out of hearts. Bounce back?',
      hasNext: this.levelId < LEVELS.length,
      onNext: () => this.scene.start('Play', { level: this.levelId + 1 }),
      onReplay: () => this.scene.start('Play', { level: this.levelId }),
      onLevels: () => this.scene.start('Select'),
    });
  }

  debugHandle() {
    const s = this;
    window.pc.play = {
      state: () => ({ level: s.levelId, crossing: s.ci, crossings: s.lvl.crossings.length, leg: s.legIdx, phase: s.phase, hearts: s.hearts, ended: !!s.ended, won: !!s.ended && s.hearts > 0 }),
      answer: () => s.leg && solveLeg(s.leg, s.cross.geyser),
      // set the plan the way a player would, then press go
      go: (size, count, hop = 0) => { s.pickSpring(size); if (s.lvl.manual) return; s.plan.count = count; s.plan.hop = hop; s.refreshPanel(); s.launch(); },
      bounce: () => s.manualBounce(),
    };
  }
}
