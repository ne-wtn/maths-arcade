// Bakes the 3D models into 2D sprite strips in public/sprites.
// Usage: node tools/bake.mjs <path-to-playwright-core>   (needs `npx vite` running on 5199)
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);

const SPRITES = [
  { out: 'hero-run', file: 'kid-in-a-caped-hero-costume.glb', anim: 'Run', frames: 10, w: 120, h: 150 },
  { out: 'hero-idle', file: 'kid-in-a-caped-hero-costume.glb', anim: 'Idle', frames: 8, w: 120, h: 150 },
  { out: 'hero-walk', file: 'kid-in-a-caped-hero-costume.glb', anim: 'Walk', frames: 10, w: 120, h: 150 },
  { out: 'kid-pogo', file: 'schoolkid.glb', anim: 'Idle', frames: 1, w: 120, h: 150 },
  { out: 'cat-idle', file: 'lounging-cat.glb', anim: 'Idle', frames: 8, w: 140, h: 110 },
  { out: 'cat-walk', file: 'lounging-cat.glb', anim: 'Walk', frames: 10, w: 140, h: 110 },
  { out: 'drone', file: 'companion-drone.glb', anim: 'tick', frames: 8, w: 110, h: 110, yaw: 0.5, pitch: 0.25 },
  { out: 'crate', file: 'cargo-crate.glb', w: 110, h: 110, yaw: 0.6, pitch: 0.3 },
  { out: 'cone', file: 'traffic-cone.glb', w: 80, h: 100, yaw: 0.6, pitch: 0.2 },
  { out: 'pogo', file: 'spring-rider.glb', w: 110, h: 140, yaw: 0.0, pitch: 0.15 },
];

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage();
page.on('console', (m) => console.log('[page]', m.text()));
page.on('pageerror', (e) => console.log('[error]', e.message));
await page.goto('http://localhost:5199/tools/bake/');
await page.waitForFunction(() => window.bakeReady);
for (const s of SPRITES) {
  const url = await page.evaluate((s) => window.bake(s), s);
  writeFileSync(`public/sprites/${s.out}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log('baked', s.out, s.frames || 1, 'frames');
}
await browser.close();
