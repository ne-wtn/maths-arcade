import Phaser from 'phaser';
import { W, H, ROOF_Y, drawBuilding, plankKey } from './art.js';
import { buildLevel, UNIT, BAG_SIZE, bridgeState, LEVELS } from './levels.js';
import { frac, sum, sub, value, label, lcm, eq } from './fractions.js';
import { DISPLAY, save, playMusic, backdrop } from './main.js';
import { text, button, chipRow, star, muteButton } from '../../shared/ui.js';

const HERO_SCALE = 0.62;
const RUN = 250, ACCEL = 2200, JUMP = 600;
const GIRDER_TOP = ROOF_Y - 122, GIRDER_H = 22;

export class Play extends Phaser.Scene {
  constructor() { super('Play'); }

  init(data) {
    this.levelId = data.level || 1;
    this.seed = data.seed ?? Math.floor(Math.random() * 1e6);
    // Phaser reuses this scene object for every level, so clear what the last one left behind.
    this.endShown = false;
    this.busy = false;
    this.flashLock = false;
    this.wall = null;
    this.rubble = null;
  }

  create() {
    const lvl = (this.lvl = buildLevel(this.levelId, this.seed));
    playMusic(this, this.levelId >= 4 ? 'music-2' : 'music-1');
    this.hearts = lvl.hearts;
    this.coins = 0;
    this.bag = [];
    this.sel = 0;
    this.stepIdx = 0;
    this.mode = 'run'; // run | gate | over
    this.coyote = 0;
    this.jumpBuf = 0;
    this.wasGrounded = true;
    this.front = -400; // Meltdown wall (level 5)
    this.frontOn = false;
    this.notches = lvl.ruler !== 'none';

    this.bg = backdrop(this);
    this.solids = this.physics.add.staticGroup();
    this.pickups = [];
    this.coinItems = [];
    this.layout();

    // Hero
    this.hero = this.physics.add.sprite(140, ROOF_Y - 60, 'hero-idle').setScale(HERO_SCALE).setDepth(20);
    this.hero.body.setSize(40, 126).setOffset(40, 20);
    this.hero.body.setMaxVelocity(RUN, 1100);
    this.hero.body.setDragX(2600);
    this.hero.play('idle');
    this.physics.add.collider(this.hero, this.solids);
    this.checkpoint = 140;

    this.cameras.main.setBounds(0, 0, this.worldW, H);
    this.cameras.main.startFollow(this.hero, true, 0.12, 0.12, -120, 40);
    this.physics.world.setBounds(0, -400, this.worldW, H + 800);

    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,W,A,S,D,E,Q,R,SPACE,ENTER,TAB,ONE,TWO,THREE,FOUR,FIVE');
    this.input.keyboard.addCapture('TAB,SPACE,UP,DOWN,LEFT,RIGHT');

    this.dust = this.add.particles(0, 0, 'dot', {
      speed: { min: 20, max: 80 }, angle: { min: 200, max: 340 }, scale: { start: 0.6, end: 0 },
      lifespan: 400, tint: 0xf3d9c2, alpha: { start: 0.7, end: 0 }, emitting: false,
    }).setDepth(19);
    this.sparks = this.add.particles(0, 0, 'dot', {
      speed: { min: 120, max: 320 }, angle: { min: 0, max: 360 }, scale: { start: 0.7, end: 0 },
      lifespan: 700, tint: [0xffc83d, 0x3ee6a4, 0xfff6e4], gravityY: 500, emitting: false,
    }).setDepth(40);

    this.buildHud();
    this.banner();
    this.debugHandle();
  }

  // ---------- world layout ----------
  layout() {
    const steps = this.lvl.steps;
    let roofStart = 0, cursor = 300, hue = 0;
    const g = this.add.graphics().setDepth(5);
    const alley = this.add.graphics().setDepth(4);
    const roof = (x0, x1) => {
      drawBuilding(g, x0, x1 - x0, hue++);
      const r = this.add.rectangle((x0 + x1) / 2, ROOF_Y + 300, x1 - x0, 600, 0, 0);
      this.solids.add(r);
      // coins to jump for
      for (let cx = x0 + 180; cx < x1 - 160; cx += 260 + ((cx * 7) % 90)) this.coinArc(cx);
      // props
      if (x1 - x0 > 500) this.add.image(x1 - 70, ROOF_Y, 'cone').setOrigin(0.5, 1).setScale(0.38).setDepth(6);
    };
    steps.forEach((s, i) => {
      s.i = i;
      if (s.kind === 'gate') {
        s.x = cursor + 200;
        this.makeGate(s);
        cursor += 470;
        return;
      }
      // planks for this gap lie on the roof before it
      const items = Phaser.Utils.Array.Shuffle([...s.planks, ...s.decoys].map((f) => ({ f })));
      for (const it of items) {
        const w = value(it.f) * UNIT;
        const high = this.lvl.high > 0 && w <= 240 && Math.random() < this.lvl.high;
        const cx = cursor + 60 + w / 2;
        this.makePickup(it.f, cx, high);
        cursor += w + (high ? 110 : 80);
      }
      cursor += 200; // run-up and build zone
      roof(roofStart, cursor);
      s.x0 = cursor;
      s.x1 = cursor + value(s.total) * UNIT;
      s.laid = [];
      s.laidObjs = [];
      s.mistakes = 0;
      alley.fillStyle(0x140d24, 1).fillRect(s.x0, ROOF_Y + 70, s.x1 - s.x0, H);
      alley.fillGradientStyle(0x140d24, 0x140d24, 0x140d24, 0x140d24, 0, 0, 1, 1).fillRect(s.x0, ROOF_Y, s.x1 - s.x0, 70);
      this.makeGap(s);
      roofStart = s.x1;
      cursor = s.x1 + 160;
    });
    // finish roof
    this.flagX = cursor + 220;
    roof(roofStart, cursor + 520);
    this.add.image(this.flagX, ROOF_Y, 'flag').setOrigin(0.1, 1).setDepth(6);
    this.worldW = cursor + 520;
  }

  coinArc(cx) {
    for (let k = -1; k <= 1; k++) {
      const c = this.add.image(cx + k * 34, ROOF_Y - 92 - (k === 0 ? 16 : 0), 'coin').setDepth(8);
      this.tweens.add({ targets: c, scaleX: 0.2, duration: 500, yoyo: true, repeat: -1, delay: k * 120 + cx % 300 });
      this.coinItems.push(c);
    }
  }

  makePickup(f, cx, high) {
    let y = ROOF_Y;
    if (high) {
      const crate = this.add.image(cx, ROOF_Y, 'crate').setOrigin(0.5, 1).setScale(0.6).setDepth(7);
      const top = ROOF_Y - crate.displayHeight + 6;
      const body = this.add.rectangle(cx, (top + ROOF_Y) / 2, crate.displayWidth - 10, ROOF_Y - top, 0, 0);
      this.solids.add(body);
      y = top;
    }
    const img = this.add.image(cx, y, plankKey(this, f, { notches: this.notches })).setOrigin(0.5, 1).setDepth(9);
    const tag = this.tag(cx, y - 40, label(f), 0xfff6e4, '#1d1530').setDepth(9);
    const p = { f, cx, y, w: img.displayWidth, img, tag, taken: false };
    this.tweens.add({ targets: tag, y: tag.y - 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.pickups.push(p);
  }

  // A rounded label chip (fraction tag) as a container
  tag(x, y, str, fill, color, size = 22) {
    const c = this.add.container(x, y);
    const t = text(this, 0, 0, str, size, { color, weight: '900' });
    const w = Math.max(44, t.width + 22), h = size + 14;
    const g = this.add.graphics();
    g.fillStyle(0x1d1530, 0.35).fillRoundedRect(-w / 2, -h / 2 + 3, w, h, h / 2);
    g.fillStyle(fill).fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    c.add([g, t]);
    c.text = t;
    return c;
  }

  makeGap(s) {
    const holeW = s.x1 - s.x0;
    // girder over the gap: you can't jump across, you have to build
    const gx0 = s.x0 - 34, gw = holeW + 68;
    const posts = this.add.graphics().setDepth(6);
    posts.fillStyle(0x8f2f22).fillRect(gx0 + 4, GIRDER_TOP, 8, ROOF_Y - GIRDER_TOP);
    posts.fillRect(gx0 + gw - 12, GIRDER_TOP, 8, ROOF_Y - GIRDER_TOP);
    const girder = this.add.tileSprite(gx0, GIRDER_TOP, gw, GIRDER_H, 'girder').setOrigin(0).setDepth(7);
    const gb = this.add.rectangle(gx0 + gw / 2, GIRDER_TOP + GIRDER_H / 2, gw, GIRDER_H, 0, 0);
    this.solids.add(gb);
    // hanging sign with the gap size
    const sign = this.add.container(s.x0 + holeW / 2, GIRDER_TOP + GIRDER_H + 34).setDepth(8);
    const sg = this.add.graphics();
    sg.lineStyle(3, 0x3a2a1a).lineBetween(-22, -34, -22, -18).lineBetween(22, -34, 22, -18);
    const st = text(this, 0, 0, s.text, 30, { font: DISPLAY, weight: 'normal', color: '#1d1530' });
    const sw = Math.max(78, st.width + 30), sh = 46;
    sg.fillStyle(0x1d1530, 0.4).fillRoundedRect(-sw / 2, -sh / 2 + 4, sw, sh, 12);
    sg.fillStyle(0xffc83d).fillRoundedRect(-sw / 2, -sh / 2, sw, sh, 12);
    sign.add([sg, st]);
    this.tweens.add({ targets: sign, angle: { from: -3, to: 3 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    s.girder = girder; s.girderBody = gb; s.posts = posts; s.sign = sign; s.signBg = sg; s.signText = st;

    // stub already in place (subtraction gaps)
    s.offset = s.x0;
    if (s.stub) {
      const img = this.add.image(s.x0, ROOF_Y, plankKey(this, s.stub, { stub: true })).setOrigin(0, 0).setDepth(10);
      const r = this.add.rectangle(s.x0 + img.width / 2, ROOF_Y + 10, img.width, 20, 0, 0);
      this.solids.add(r);
      this.tag(s.x0 + img.width / 2, ROOF_Y + 44, label(s.stub), 0x8fa3c4, '#1d1530', 18).setDepth(10);
      s.offset += img.width;
    }
    // measuring tape across the hole
    if (this.lvl.ruler !== 'none') this.ruler(s, s.total.d, this.lvl.ruler === 'numbers');
  }

  ruler(s, D, numbers, hint = false) {
    const g = this.add.graphics().setDepth(hint ? 12 : 3);
    const y = ROOF_Y + 2;
    const holeW = s.x1 - s.x0;
    g.fillStyle(hint ? 0x3ee6a4 : 0xffc83d, hint ? 0.35 : 0.22).fillRect(s.x0, y, holeW, 22);
    const n = Math.round(value(s.total) * D);
    const objs = [g];
    for (let k = 0; k <= n; k++) {
      const x = s.x0 + (k * UNIT) / D;
      g.fillStyle(hint ? 0x3ee6a4 : 0xffc83d, 0.9).fillRect(x - 1, y, 2, k === 0 || k === n ? 22 : 14);
      if (numbers && k > 0 && k < n + (hint ? 1 : 0)) {
        objs.push(text(this, x, y + 38, `${k}/${D}`, 15, { color: hint ? '#3ee6a4' : '#ffc83d', weight: '900' }).setDepth(12));
      }
    }
    return objs;
  }

  makeGate(s) {
    const x = s.x;
    s.open = false; s.mistakes = 0; s.dial = 0;
    const g = this.add.graphics().setDepth(7);
    g.fillStyle(0x2a2440).fillRoundedRect(x - 14, ROOF_Y - 170, 28, 170, 6);
    g.fillStyle(0x4b4370).fillRect(x - 10, ROOF_Y - 166, 6, 162);
    const lasers = this.add.graphics().setDepth(8);
    const drawLasers = (a) => {
      lasers.clear();
      for (let k = 0; k < 4; k++) lasers.fillStyle(0xff3b5c, a).fillRect(x + 16 + k * 10, ROOF_Y - 160, 3, 160);
    };
    drawLasers(0.9);
    this.tweens.addCounter({ from: 0.6, to: 1, duration: 300, yoyo: true, repeat: -1, onUpdate: (tw) => !s.open && drawLasers(tw.getValue()) });
    const body = this.add.rectangle(x + 30, ROOF_Y - 120, 50, 240, 0, 0);
    this.solids.add(body);
    const bot = this.add.sprite(x + 30, ROOF_Y - 222, 'drone').setScale(0.75).setDepth(9).play('drone-tick');
    this.tweens.add({ targets: bot, y: bot.y - 10, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // the toll board
    const board = this.add.container(x - 150, ROOF_Y - 300).setDepth(9);
    const bw = 300, bh = 120;
    const bg = this.add.graphics();
    bg.fillStyle(0x1d1530, 0.92).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 18);
    bg.lineStyle(3, 0xff5d73).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 18);
    board.add(bg);
    board.add(text(this, 0, -32, 'TOLL', 18, { color: '#ff5d73', weight: '900' }));
    const q = text(this, 0, 2, `${s.n}/${s.d} of ${s.whole}`, 34, { font: DISPLAY, weight: 'normal', color: '#fff6e4' });
    board.add(q);
    // coin groups: the whole split into d equal groups
    const groups = this.add.container(0, 42);
    const k = s.whole / s.d;
    const gw = Math.min(54, (bw - 24) / s.d);
    for (let gi = 0; gi < s.d; gi++) {
      const gx = -((s.d - 1) * gw) / 2 + gi * gw;
      const gg = this.add.graphics();
      gg.fillStyle(gi < s.n ? 0xffc83d : 0xffffff, gi < s.n ? 0.25 : 0.08).fillRoundedRect(gx - gw / 2 + 3, -10, gw - 6, 22, 8);
      const per = Math.min(k, 6);
      for (let ci = 0; ci < per; ci++) gg.fillStyle(0xffc83d).fillCircle(gx - ((per - 1) * 6) / 2 + ci * 6, 1, 2.6);
      groups.add(gg);
    }
    board.add(groups);
    // Easier toll bots show the groups straight away; the hard ones only as a hint.
    const showGroups = this.levelId === 4 && s.whole <= 30;
    groups.setVisible(showGroups);
    s.groups = groups;
    s.board = board; s.lasers = lasers; s.gateBody = body; s.bot = bot; s.drawLasers = drawLasers;
  }

  // ---------- HUD ----------
  buildHud() {
    const hud = (o) => o.setScrollFactor(0).setDepth(100);
    const top = this.add.graphics();
    top.fillStyle(0x1d1530, 0.6).fillRoundedRect(14, 12, 300, 46, 23);
    hud(top);
    hud(text(this, 36, 35, `${this.levelId}`, 24, { font: DISPLAY, weight: 'normal', color: '#ffc83d', origin: 0 }));
    hud(text(this, 60, 35, this.lvl.name, 20, { weight: '900', origin: 0 }));
    this.heartImgs = [];
    for (let i = 0; i < this.lvl.hearts; i++) this.heartImgs.push(hud(this.add.image(222 + i * 30, 35, 'heart')));
    const cb = this.add.graphics();
    cb.fillStyle(0x1d1530, 0.6).fillRoundedRect(W - 196, 12, 130, 46, 23);
    hud(cb);
    hud(this.add.image(W - 170, 35, 'coin'));
    this.coinText = hud(text(this, W - 150, 35, '0', 22, { weight: '900', origin: 0 }));
    muteButton(this, W - 34, 35);

    // the bag: planks drawn to scale (half size)
    this.bagSlots = [];
    const sw = 152, gap = 8, total = BAG_SIZE * sw + (BAG_SIZE - 1) * gap;
    const bx = W / 2 - total / 2;
    const panel = this.add.graphics();
    panel.fillStyle(0x1d1530, 0.62).fillRoundedRect(bx - 10, H - 66, total + 20, 58, 20);
    hud(panel);
    for (let i = 0; i < BAG_SIZE; i++) {
      const x = bx + i * (sw + gap);
      const g = hud(this.add.graphics());
      const img = hud(this.add.image(x + 10, H - 30, '__DEFAULT').setOrigin(0, 0.5).setVisible(false));
      const t = hud(text(this, x + sw - 10, H - 37, '', 18, { weight: '900', origin: 1 }));
      const n = hud(text(this, x + 12, H - 52, `${i + 1}`, 11, { weight: '900', color: '#8a80a0', origin: 0 }));
      const zone = hud(this.add.zone(x, H - 62, sw, 50).setOrigin(0).setInteractive({ useHandCursor: true }));
      zone.on('pointerdown', () => { this.sel = i; this.refreshBag(); });
      this.bagSlots.push({ x, g, img, t, n });
    }
    this.prompt = hud(text(this, W / 2, H - 92, '', 20, { weight: '900', stroke: '#1d1530', strokeThickness: 6 }));
    this.refreshBag();
  }

  refreshBag() {
    if (this.sel >= this.bag.length) this.sel = Math.max(0, this.bag.length - 1);
    this.bagSlots.forEach((s, i) => {
      const f = this.bag[i];
      s.g.clear();
      const sel = i === this.sel && f;
      s.g.fillStyle(sel ? 0xffc83d : 0xffffff, sel ? 0.28 : 0.07).fillRoundedRect(s.x, H - 60, 152, 46, 14);
      if (sel) s.g.lineStyle(2.5, 0xffc83d).strokeRoundedRect(s.x, H - 60, 152, 46, 14);
      if (f) {
        s.img.setTexture(plankKey(this, f, { notches: this.notches })).setVisible(true).setScale(0.32, 0.6);
        s.t.setText(label(f));
      } else {
        s.img.setVisible(false);
        s.t.setText('');
      }
    });
  }

  setHearts() {
    this.heartImgs.forEach((h, i) => h.setTexture(i < this.hearts ? 'heart' : 'heart-empty'));
  }

  banner() {
    const L = this.lvl;
    const c = this.add.container(W / 2, 200).setScrollFactor(0).setDepth(150);
    const t1 = text(this, 0, -30, `LEVEL ${L.id}`, 26, { weight: '900', color: '#ffc83d', stroke: '#1d1530', strokeThickness: 6 });
    const t2 = text(this, 0, 16, L.name, 64, { font: DISPLAY, weight: 'normal', stroke: '#1d1530', strokeThickness: 12 });
    const t3 = text(this, 0, 70, L.intro, 24, { weight: '900', stroke: '#1d1530', strokeThickness: 6 });
    c.add([t1, t2, t3]);
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, y: 170, delay: 2300, duration: 500, onComplete: () => c.destroy() });
    if (L.id === 1) {
      const chips = chipRow(this, W / 2, 330, [['E', 'Lay plank'], ['Q', 'Switch'], ['R', 'Take back']]);
      chips.forEach((ch) => {
        ch.setScrollFactor(0).setDepth(150);
        this.tweens.add({ targets: ch, alpha: 0, delay: 4200, duration: 500, onComplete: () => ch.destroy() });
      });
    }
    this.time.delayedCall(2600, () => { this.frontOn = L.collapse > 0; });
  }

  // ---------- main loop ----------
  update(time, dtMs) {
    const dt = dtMs / 1000;
    const cam = this.cameras.main;
    this.bg.far.tilePositionX = cam.scrollX * 0.15;
    this.bg.near.tilePositionX = cam.scrollX * 0.35;
    if (this.mode === 'over') return;
    const h = this.hero, b = h.body, k = this.keys;
    const grounded = b.blocked.down || b.touching.down;

    if (this.mode === 'gate') {
      this.gateInput();
    } else {
      const left = k.LEFT.isDown || k.A.isDown, right = k.RIGHT.isDown || k.D.isDown;
      const ax = (grounded ? ACCEL : ACCEL * 0.6) * ((right ? 1 : 0) - (left ? 1 : 0));
      b.setAccelerationX(ax);
      if (left) h.setFlipX(true);
      if (right) h.setFlipX(false);

      this.coyote = grounded ? 0.1 : this.coyote - dt;
      const jumpPressed = Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.UP) || Phaser.Input.Keyboard.JustDown(k.W);
      this.jumpBuf = jumpPressed ? 0.12 : this.jumpBuf - dt;
      if (this.jumpBuf > 0 && this.coyote > 0) {
        b.setVelocityY(-JUMP);
        this.jumpBuf = 0; this.coyote = 0;
        this.sound.play('jump', { volume: 0.35 });
      }
      const holding = k.SPACE.isDown || k.UP.isDown || k.W.isDown;
      if (!holding && b.velocity.y < -250) b.setVelocityY(-250); // short hop when released early

      if (Phaser.Input.Keyboard.JustDown(k.Q) || Phaser.Input.Keyboard.JustDown(k.TAB)) this.cycle();
      ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((key, i) => {
        if (Phaser.Input.Keyboard.JustDown(k[key]) && this.bag[i]) { this.sel = i; this.refreshBag(); }
      });
      if (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.DOWN) || Phaser.Input.Keyboard.JustDown(k.S)) this.layPlank();
      if (Phaser.Input.Keyboard.JustDown(k.R)) this.takeBack();
    }

    // animation
    if (!grounded) { h.anims.stop(); h.setTexture('hero-run', b.velocity.y < 0 ? 2 : 7); }
    else if (Math.abs(b.velocity.x) > 150) h.play('run', true);
    else if (Math.abs(b.velocity.x) > 20) h.play('walk', true);
    else h.play('idle', true);
    if (grounded && !this.wasGrounded) {
      this.sound.play('land', { volume: 0.25 });
      this.dust.explode(6, h.x, h.y + h.displayHeight / 2 - 4);
    }
    this.wasGrounded = grounded;

    this.collect();
    this.checkZones(grounded);
    this.meltdown(dt);

    if (h.y > H + 120) this.fell();
    if (h.x > this.flagX) this.win();
  }

  cycle() {
    if (this.bag.length < 2) return;
    this.sel = (this.sel + 1) % this.bag.length;
    this.sound.play('click', { volume: 0.4 });
    this.refreshBag();
  }

  collect() {
    const h = this.hero, feet = h.body.bottom;
    for (const p of this.pickups) {
      if (p.taken) continue;
      if (Math.abs(h.x - p.cx) < p.w / 2 + 6 && Math.abs(feet - p.y) < 34) {
        if (this.bag.length >= BAG_SIZE) {
          this.flash('Bag full');
          continue;
        }
        p.taken = true;
        this.bag.push(p.f);
        this.sel = this.bag.length - 1;
        this.refreshBag();
        this.sound.play('pickup', { volume: 0.5 });
        this.tweens.add({ targets: [p.img, p.tag], y: '-=60', alpha: 0, duration: 300, onComplete: () => { p.img.destroy(); p.tag.destroy(); } });
      }
    }
    for (const c of this.coinItems) {
      if (!c.active) continue;
      if (Math.abs(h.x - c.x) < 26 && Math.abs(h.y - c.y) < 50) {
        c.destroy();
        this.addCoins(1);
        this.sound.play('coin', { volume: 0.3 });
      }
    }
  }

  addCoins(n) {
    this.coins += n;
    this.coinText.setText(String(this.coins));
    this.tweens.add({ targets: this.coinText, scale: 1.3, duration: 90, yoyo: true });
  }

  flash(msg) {
    if (this.flashLock) return;
    this.flashLock = true;
    this.prompt.setText(msg).setColor('#ff8aa0');
    this.time.delayedCall(900, () => { this.flashLock = false; this.prompt.setColor('#fff6e4'); });
  }

  currentStep() { return this.lvl.steps[this.stepIdx]; }

  checkZones(grounded) {
    const s = this.currentStep(), h = this.hero;
    if (this.flashLock) return;
    let msg = '';
    if (s && s.kind === 'gap' && this.inBuildZone(s)) {
      if (this.bag.length) msg = `E · Lay ${label(this.bag[this.sel])}` + (s.laid.length ? '    R · Take back' : '');
      else msg = s.laid.length ? 'R · Take back' : 'Grab some planks';
    }
    if (this.mode === 'run' && s && s.kind === 'gate' && !s.open && h.x > s.x - 70 && h.x < s.x + 10 && grounded) this.enterGate(s);
    if (this.mode === 'gate') msg = '↑ ↓ Coins    Space · Pay    ← Leave';
    this.prompt.setText(msg);
  }

  inBuildZone(s) {
    const laidW = value(s.laid.length ? sum(s.laid) : frac(0, 1)) * UNIT;
    return this.hero.x > s.x0 - 130 && this.hero.x < s.offset + laidW + 20;
  }

  layPlank() {
    const s = this.currentStep();
    if (!s || s.kind !== 'gap' || !this.inBuildZone(s) || !this.bag.length || this.busy) return;
    const f = this.bag.splice(this.sel, 1)[0];
    this.refreshBag();
    const x = s.offset + value(s.laid.length ? sum(s.laid) : frac(0, 1)) * UNIT;
    s.laid.push(f);
    const img = this.add.image(x, ROOF_Y - 70, plankKey(this, f, { notches: this.notches })).setOrigin(0, 0).setDepth(11).setAlpha(0);
    const lt = text(this, x + img.width / 2, ROOF_Y + 10, label(f), 13, { color: '#3a1f0b', weight: '900' }).setDepth(12).setAlpha(0);
    const body = this.add.rectangle(x + img.width / 2, ROOF_Y + 10, img.width, 20, 0, 0);
    const obj = { f, img, lt, body };
    s.laidObjs.push(obj);
    this.busy = true;
    this.tweens.add({
      targets: img, y: ROOF_Y, alpha: 1, duration: 220, ease: 'Quad.in',
      onComplete: () => {
        lt.setAlpha(img.width >= 36 ? 1 : 0);
        this.sound.play('place', { volume: 0.5 });
        this.cameras.main.shake(80, 0.003);
        const st = bridgeState(s, s.laid);
        if (st === 'over') return this.snap(s, obj);
        this.solids.add(body);
        this.busy = false;
        if (st === 'exact') this.bridged(s);
      },
    });
  }

  snap(s, obj) {
    // too long: it pokes past the far roof and snaps
    this.sound.play('snap', { volume: 0.6 });
    this.cameras.main.shake(200, 0.008);
    s.mistakes++;
    this.loseHeart('Too long!');
    const { img, lt } = obj;
    this.tweens.add({ targets: img, angle: 25, y: H + 100, alpha: 0.2, duration: 700, ease: 'Quad.in', delay: 150 });
    this.tweens.add({ targets: lt, alpha: 0, duration: 200 });
    this.time.delayedCall(900, () => {
      img.destroy(); lt.destroy(); obj.body.destroy();
      s.laid.pop(); s.laidObjs.pop();
      if (this.mode === 'over') return;
      this.bag.push(obj.f);
      this.sel = this.bag.length - 1;
      this.refreshBag();
      this.busy = false;
      this.maybeHint(s);
    });
  }

  takeBack() {
    const s = this.currentStep();
    if (!s || s.kind !== 'gap' || !s.laid.length || this.busy || !this.inBuildZone(s) || this.bag.length >= BAG_SIZE) return;
    const obj = s.laidObjs.pop();
    s.laid.pop();
    this.solids.remove(obj.body, true, true);
    this.tweens.add({ targets: [obj.img, obj.lt], y: '-=50', alpha: 0, duration: 220, onComplete: () => { obj.img.destroy(); obj.lt.destroy(); } });
    this.bag.push(obj.f);
    this.sel = this.bag.length - 1;
    this.sound.play('pickup', { volume: 0.4 });
    this.refreshBag();
  }

  bridged(s) {
    s.done = true;
    this.sound.play('correct', { volume: 0.6 });
    this.addCoins(5);
    for (const o of s.laidObjs) this.tweens.add({ targets: o.img, tint: 0x9dffd2, duration: 120, yoyo: true, repeat: 2 });
    this.sparks.explode(40, (s.x0 + s.x1) / 2, ROOF_Y);
    // girder and sign lift away
    this.solids.remove(s.girderBody, true, true);
    this.tweens.add({ targets: [s.girder, s.sign, s.posts], y: '-=320', alpha: 0, duration: 900, ease: 'Back.in' });
    if (s.hintObjs) s.hintObjs.forEach((o) => this.tweens.add({ targets: o, alpha: 0, duration: 300 }));
    if (s.drone) this.tweens.add({ targets: s.drone, y: -100, duration: 800, ease: 'Quad.in' });
    // leftover planks from this roof are recycled
    if (this.bag.length) {
      this.bag = [];
      this.refreshBag();
    }
    this.checkpoint = s.x1 + 60;
    this.nextStep();
  }

  nextStep() {
    this.stepIdx++;
  }

  maybeHint(s) {
    if (s.mistakes < 2 || s.hinted || s.done) return;
    s.hinted = true;
    // the drone shows the measuring tape in slices that fit the planks
    const D = [...s.planks, s.needed, s.total].reduce((a, f) => lcm(a, f.d), 1);
    const drone = this.add.sprite(s.x0 - 200, 80, 'drone').setScale(0.6).setDepth(30).play('drone-tick');
    s.drone = drone;
    this.tweens.add({
      targets: drone, x: (s.x0 + s.x1) / 2, y: GIRDER_TOP - 60, duration: 900, ease: 'Sine.out',
      onComplete: () => {
        this.tweens.add({ targets: drone, y: drone.y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        s.hintObjs = this.ruler(s, D <= 12 ? D : s.total.d, true, true);
        s.hintObjs.forEach((o) => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 400 }); });
      },
    });
  }

  // ---------- toll gates ----------
  enterGate(s) {
    this.mode = 'gate';
    this.gate = s;
    this.hero.body.setAccelerationX(0).setVelocityX(0);
    this.hero.setFlipX(false);
    s.dial = 0;
    const c = this.add.container(s.board.x, s.board.y + 128).setDepth(120);
    const g = this.add.graphics();
    g.fillStyle(0x1d1530, 0.92).fillRoundedRect(-150, -50, 300, 100, 22);
    g.lineStyle(3, 0xffc83d).strokeRoundedRect(-150, -50, 300, 100, 22);
    const up = text(this, -110, -18, '▲', 26, { color: '#ffc83d' });
    const dn = text(this, -110, 20, '▼', 26, { color: '#ffc83d' });
    const val = text(this, -30, 0, '0', 48, { font: DISPLAY, weight: 'normal' });
    const pay = button(this, 82, -2, 'Pay', { w: 104, h: 52, size: 24, fill: 0x3ee6a4, edge: 0x1f9b6c, color: '#1d1530' });
    c.add([g, up, dn, val, pay]);
    [up, dn].forEach((t, i) => t.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.dial(i ? -1 : 1)));
    pay.on('click', () => this.payToll());
    this.gateUi = { c, val };
    c.setScale(0.8).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 200, ease: 'Back.out' });
    this.repeatT = 0;
  }

  dial(d) {
    const s = this.gate;
    s.dial = Phaser.Math.Clamp(s.dial + d, 0, s.whole);
    this.gateUi.val.setText(String(s.dial));
    this.sound.play('click', { volume: 0.35 });
  }

  gateInput() {
    const k = this.keys, J = Phaser.Input.Keyboard.JustDown;
    const upK = k.UP.isDown || k.W.isDown, dnK = k.DOWN.isDown || k.S.isDown;
    if (J(k.UP) || J(k.W)) { this.dial(1); this.repeatT = 0.35; }
    else if (J(k.DOWN) || J(k.S)) { this.dial(-1); this.repeatT = 0.35; }
    else if (upK || dnK) {
      this.repeatT -= this.game.loop.delta / 1000;
      if (this.repeatT <= 0) { this.dial(upK ? 1 : -1); this.repeatT = 0.07; }
    }
    if (J(k.SPACE) || J(k.E) || J(k.ENTER)) this.payToll();
    if (J(k.LEFT) || J(k.A)) this.leaveGate(true);
  }

  leaveGate(stepBack) {
    if (this.gateUi) this.gateUi.c.destroy();
    this.gateUi = null;
    this.mode = 'run';
    if (stepBack) this.hero.x -= 90;
  }

  payToll() {
    const s = this.gate;
    if (!s || this.mode !== 'gate') return;
    if (s.dial === s.answer) {
      s.open = true;
      this.sound.play('correct', { volume: 0.6 });
      this.sound.play('coin', { volume: 0.4 });
      this.addCoins(5);
      s.drawLasers(0);
      this.solids.remove(s.gateBody, true, true);
      this.tweens.add({ targets: s.bot, angle: 360, y: -80, duration: 1000, ease: 'Quad.in' });
      this.tweens.add({ targets: s.board, alpha: 0, y: '-=40', duration: 500 });
      this.sparks.explode(30, s.x + 30, ROOF_Y - 100);
      this.checkpoint = s.x + 80;
      this.leaveGate(false);
      this.nextStep();
    } else {
      s.mistakes++;
      this.sound.play('error', { volume: 0.5 });
      this.tweens.add({ targets: s.bot, x: s.bot.x + 8, duration: 50, yoyo: true, repeat: 3 });
      this.tweens.add({ targets: this.gateUi.c, x: this.gateUi.c.x + 10, duration: 50, yoyo: true, repeat: 3 });
      if (s.mistakes >= 2 && !s.groups.visible) {
        s.groups.setVisible(true).setAlpha(0);
        this.tweens.add({ targets: s.groups, alpha: 1, duration: 400 });
      }
      this.loseHeart('Not quite');
    }
  }

  // ---------- Meltdown wall (level 5) ----------
  meltdown(dt) {
    if (!this.lvl.collapse) return;
    if (!this.wall) {
      this.wall = this.add.graphics().setDepth(30);
      this.rubble = this.add.particles(0, 0, 'dot', {
        x: 0, y: { min: ROOF_Y - 20, max: ROOF_Y + 10 }, speedX: { min: -40, max: 40 }, speedY: { min: -60, max: 20 },
        gravityY: 700, lifespan: 1200, scale: { start: 0.8, end: 0.3 }, tint: [0x5a3d6e, 0xff6a3d, 0x2a1d42], frequency: 40,
      }).setDepth(31);
    }
    if (this.frontOn && this.mode !== 'over') this.front += this.lvl.collapse * dt * (this.mode === 'gate' ? 0.8 : 1);
    const f = this.front;
    this.wall.clear();
    this.wall.fillStyle(0x0d0818, 0.92).fillRect(f - 2000, 0, 2000, H);
    for (let i = 0; i < 6; i++) this.wall.fillStyle(0xff5a2b, 0.12 * (6 - i)).fillRect(f - 4 - i * 6, 0, 6, H);
    this.rubble.setPosition(f, 0);
    if (this.mode !== 'over' && this.hero.x - 14 < f) {
      this.loseHeart('Too slow!');
      if (this.mode !== 'over') this.respawn();
    }
  }

  // ---------- hearts, falling, ending ----------
  loseHeart(msg) {
    if (this.mode === 'over') return;
    this.hearts--;
    this.setHearts();
    this.cameras.main.flash(160, 255, 80, 100);
    this.flashLock = false;
    this.flash(msg);
    if (this.hearts <= 0) this.time.delayedCall(700, () => this.lose());
  }

  fell() {
    const s = this.currentStep();
    if (s && s.kind === 'gap') { s.mistakes++; }
    this.sound.play('fall', { volume: 0.5 });
    this.loseHeart(s && s.kind === 'gap' && s.laid.length ? 'Too short!' : 'Whoops!');
    if (s && s.kind === 'gap') this.maybeHint(s);
    if (this.mode !== 'over') this.respawn();
  }

  respawn() {
    const h = this.hero;
    h.setPosition(this.checkpoint, ROOF_Y - 70);
    h.body.setVelocity(0, 0).setAccelerationX(0);
    if (this.lvl.collapse) this.front = Math.min(this.front, this.checkpoint - 420);
    h.setAlpha(0.3);
    this.tweens.add({ targets: h, alpha: 1, duration: 120, yoyo: true, repeat: 3, onComplete: () => h.setAlpha(1) });
  }

  win() {
    if (this.mode === 'over') return;
    this.mode = 'over';
    this.hero.body.setAccelerationX(0).setVelocityX(0);
    const stars = Math.max(1, this.hearts);
    save.finish(this.levelId, stars);
    this.sound.play('fanfare', { volume: 0.6 });
    this.sparks.explode(80, this.flagX, ROOF_Y - 60);
    this.endCard(true, stars);
  }

  lose() {
    if (this.mode === 'over') return;
    this.mode = 'over';
    this.hero.body.setAccelerationX(0);
    this.endCard(false, 0);
  }

  endCard(won, stars) {
    if (this.gateUi) this.leaveGate(false), (this.mode = 'over');
    this.prompt.setText('');
    const c = this.add.container(W / 2, H / 2 - 10).setDepth(200);
    const dim = this.add.rectangle(0, 10, W, H, 0x0d0818, 0.55);
    const g = this.add.graphics();
    const w = 440, h = 330;
    g.fillStyle(0x1d1530, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 28);
    g.lineStyle(4, won ? 0x3ee6a4 : 0xff5d73).strokeRoundedRect(-w / 2, -h / 2, w, h, 28);
    c.add([dim, g]);
    c.add(text(this, 0, -112, won ? 'Run complete!' : 'Out of hearts', 40, { font: DISPLAY, weight: 'normal', color: won ? '#3ee6a4' : '#ff5d73' }));
    if (won) {
      const sg = this.add.graphics();
      c.add(sg);
      for (let i = 0; i < 3; i++) {
        this.time.delayedCall(250 + i * 250, () => {
          star(sg, (i - 1) * 64, -48, 26, i < stars);
          if (i < stars) this.sound.play('coin', { volume: 0.4 });
        });
      }
      c.add(text(this, 0, 2, `${this.coins} coin${this.coins === 1 ? '' : 's'}`, 22, { weight: '900', color: '#ffc83d' }));
    } else {
      c.add(text(this, 0, -30, 'The roofs win this time.', 22, { weight: '900' }));
    }
    const next = this.levelId < LEVELS.length && won;
    const b1 = button(this, next ? -105 : 0, 66, next ? 'Next' : won ? 'Replay' : 'Retry', { w: 180, h: 56, size: 24, fill: won ? 0x3ee6a4 : 0xff5d73, edge: won ? 0x1f9b6c : 0xb83149, color: won ? '#1d1530' : '#fff6e4' });
    b1.on('click', () => this.scene.start('Play', { level: next ? this.levelId + 1 : this.levelId }));
    c.add(b1);
    if (next) {
      const b2 = button(this, 105, 66, 'Replay', { w: 180, h: 56, size: 24, fill: 0x52407a, edge: 0x2a1d42 });
      b2.on('click', () => this.scene.start('Play', { level: this.levelId }));
      c.add(b2);
    }
    const lv = button(this, 0, 128, 'All levels', { w: 160, h: 40, size: 18, fill: 0x52407a, edge: 0x2a1d42 });
    lv.on('click', () => this.scene.start('Select'));
    c.add(lv);
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Play', { level: next ? this.levelId + 1 : this.levelId }));
    // pin the card and everything in it (buttons too) to the screen, so clicks land after the camera has scrolled
    c.setScrollFactor(0, 0, true);
    c.setScale(0.85).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
    this.endShown = true;
  }

  // ---------- test handle ----------
  debugHandle() {
    const scene = this;
    window.pr.play = {
      state: () => ({
        level: scene.levelId, step: scene.stepIdx, steps: scene.lvl.steps.length, mode: scene.mode, hearts: scene.hearts,
        bag: scene.bag.map(label), x: Math.round(scene.hero.x), ended: !!scene.endShown, won: scene.endShown && scene.hearts > 0,
      }),
      // Walk to the current step and solve it the honest way (lay the solution planks / pay the toll).
      solve: () => {
        const s = scene.currentStep();
        if (!s) { scene.hero.setPosition(scene.flagX + 20, ROOF_Y - 70); return 'to flag'; }
        if (s.kind === 'gate') {
          scene.hero.setPosition(s.x - 60, ROOF_Y - 70);
          return 'at gate';
        }
        for (const p of scene.pickups) if (!p.taken && s.planks.includes(p.f)) { p.taken = true; p.img.destroy(); p.tag.destroy(); scene.bag.push(p.f); }
        scene.refreshBag();
        scene.hero.setPosition(s.x0 - 60, ROOF_Y - 70);
        return 'ready';
      },
      lay: () => scene.layPlank(),
      dialTo: (n) => { if (scene.gate) { scene.gate.dial = n; scene.payToll(); } },
      answer: () => { const s = scene.currentStep(); return s && (s.kind === 'gate' ? s.answer : s.planks.map(label)); },
      wrong: () => { const s = scene.currentStep(); if (s.kind === 'gate') { scene.gate.dial = s.answer + 1; scene.payToll(); } },
    };
  }
}
