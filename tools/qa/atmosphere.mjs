// AeroLab paired WebGL captures, using a locally served release pack. No remote scenery.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const base = new URL(process.argv[2] || 'http://localhost:5173/');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));
const out = process.env.QA_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'atmosphere-'));
fs.mkdirSync(out, { recursive: true });
console.log(out);
const selected = process.argv.find(v => v.startsWith('--view='))?.slice(7);
const leap = process.argv.includes('--leap');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.argv.includes('--software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});
const shots = leap ? [
  ['skyline', 'AIR-CITY', ['original', 'night']],
  ['sunset', 'IST-AIR-HALIC', ['original', 'ember']],
  ['bay', 'AIR-BAY', ['original', 'ember', 'twilight']],
  ['short', 'AIR-SHORT-FINAL', ['original', 'night']],
  ['approach', 'AIR-SFO-FINAL', ['original', 'night']],
  ['exterior', 'AIR-GGB', ['original', 'golden']],
] : [
  ['bosphorus', 'IST-AIR-BOGAZ', ['original', 'daylight', 'sunrise']],
  ['old-city', 'IST-AIR-KIZKULESI', ['original', 'sunset']],
];

if (selected) assert.ok(shots.some(([name]) => name === selected), 'Unknown comparison view');

async function capture(view, spawn, preset) {
  const settle = process.argv.includes('--settle');
  const size = { width: 1152, height: 648 };
  const page = await browser.newPage({ viewport: settle ? { width: 384, height: 216 } : size, deviceScaleFactor: 1 });
  const errors = [], aborted = [];
  page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
  page.on('console', m => { if (m.type() === 'error') { console.error(m.text()); errors.push(m.text()); } });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => {
    const error = r.failure()?.errorText;
    (error === 'net::ERR_ABORTED' ? aborted : errors).push(error + ' ' + r.url());
  });
  // Pause before the first flight step. Keep the normal world updates, streaming and draw loop.
  await page.addInitScript(() => {
    function hold() {
      if (window.__game) window.__game.paused = true;
      else requestAnimationFrame(hold);
    }
    requestAnimationFrame(hold);
  });
  const url = new URL(base);
  url.search = new URLSearchParams({ map: spawn.startsWith('IST-') ? 'ist' : 'sf', aircraft: 'a320neo', spawn, quality: 'low', pr: '1',
    diagnostics: '1', telemetry: '0', pace: '0', swnotice: '0', ffc: '0' });
  if (preset !== 'original') url.searchParams.set('atmosphere', preset);
  else if (leap && view === 'sunset') url.searchParams.set('atmosphere', 'sunset');
  const start = performance.now();
  if (process.argv.includes('--quick')) url.searchParams.set('prewarm', '0');
  console.log('Loading', view, preset);
  await page.goto(url.href, { timeout: 90000 });
  await page.waitForFunction(() => window.__game?.readyAt && !window.__game.standIn, null, { timeout: 360000 });
  const loadMs = Math.round(performance.now() - start);
  if (settle) {
    console.log('Streaming', loadMs);
    // Keep normal streaming and update cadence. Only the warmup viewport is small.
    await page.waitForFunction(downtown => {
      const city = window.__game.world.layers.find(l => l.setNight)?.stats;
      // An empty network queue can still leave parsed meshes awaiting upload.
      return !city || (city.visible >= (downtown ? 17 : 1) && !city.queued && !city.active);
    }, view === 'skyline', { timeout: 300000 });
    await page.setViewportSize(size);
    await page.waitForFunction(() => window.__game.renderer.domElement.width === 1152, null, { timeout: 120000 });
  }
  if (leap && view === 'exterior') {
    await page.evaluate(() => {
      const g = window.__game;
      g.cameraRig.select('orbit');
      g.cameraRig.update(0, g.flight);
      const canvas = g.renderer.domElement;
      const drag = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 7, clientX: x, clientY: y }));
      drag('pointerdown', 500, 300);
      drag('pointermove', 700, 325);
      drag('pointerup', 700, 325);
      for (let i = 0; i < 3; i++) canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -200 }));
      g.cameraRig.reset();
    });
  }
  console.log('Ready', loadMs);
  const result = await page.evaluate(quick => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for visible frames')), 360000);
    const game = window.__game, world = game.world, env = world.environment;
    const scene = env.dome.parent, original = scene.onAfterRender;
    const frames = [];
    let draws = 0, previous;
    scene.onAfterRender = function (renderer, scene, camera) {
      original.apply(this, arguments);
      const time = performance.now();
      if (++draws > (quick ? 5 : 12)) {
        const { calls, triangles } = renderer.info.render;
        frames.push({ ms: +(time - previous).toFixed(2), calls, triangles });
      }
      previous = time;
      if (frames.length < (quick ? 5 : 20)) return;
      clearTimeout(timer);
      scene.onAfterRender = original;
      const gl = renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
      resolve({
        device: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), quality: env.quality.id,
        city: world.layers.find(l => l.setNight)?.stats,
        canvasSize: [renderer.domElement.width, renderer.domElement.height],
        lightField: world.terrain.shared?.uMapped?.value,
        pose: [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov], aircraft: game.aircraftId,
        paused: game.paused, spawn: game.spawn.id, sun: env.sunDirection.toArray(), color: env.sunColor.toArray(),
        exposure: renderer.toneMappingExposure, haze: scene.fog.near, terrain: { ...world.terrain.stats },
        diagnostics: document.getElementById('flight-diagnostics').textContent, frames,
        image: renderer.domElement.toDataURL('image/jpeg', 0.95),
      });
    };
  }), process.argv.includes('--quick'));
  if (process.argv.includes('--fly') && preset !== 'original') {
    const start = await page.evaluate(() => {
      const g = window.__game;
      g.paused = false;
      return g.flight.position.toArray();
    });
    await page.waitForFunction(p => {
      const g = window.__game, pos = g.flight.position;
      return !g.paused && !g.flight.crashed && Math.hypot(pos.x-p[0],pos.z-p[2]) > 10;
    }, start, { timeout: 90000 });
    result.flightAdvance = await page.evaluate(p => {
      const pos = window.__game.flight.position;
      return Math.hypot(pos.x-p[0],pos.z-p[2]);
    }, start);
  }
  // Isolate cancellations caused by closing the QA tab from streaming during flight.
  const duringFlight = aborted.length;
  await page.close();
  const name = view + '-' + preset;
  const { image, ...info } = result;
  const file = ext => path.join(out, name + '.' + ext);
  fs.writeFileSync(file('jpg'), Buffer.from(image.split(',')[1], 'base64'));
  fs.writeFileSync(file('json'), JSON.stringify({ ...info, loadMs, query: url.search, errors, aborted, duringFlight, settle }, null, 2) + '\n');
  console.log(name, result.pose, result.diagnostics, { errors, aborted: aborted.length });
  assert.deepEqual(errors, []);
  assert.equal(result.spawn, spawn);
  assert.equal(result.aircraft, 'a320neo');
  assert.ok(result.paused);
  assert.deepEqual(result.canvasSize, [1152,648]);
  if (leap && preset !== 'original' && !spawn.startsWith('IST-')) assert.equal(result.lightField, 1);
  if (preset !== 'original') {
    const reference = JSON.parse(fs.readFileSync(path.join(out, view + '-original.json')));
    assert.ok(result.pose.every((v, i) => Math.abs(v - reference.pose[i]) < 1e-5), 'camera mismatch');
    assert.notDeepEqual(result.sun, reference.sun);
  }
}

try {
  for (const [view, spawn, presets] of shots) for (const preset of presets) {
    if (selected && view !== selected) continue;
    if (process.argv.includes('--before') && preset !== 'original') continue;
    if (process.argv.includes('--after') && preset === 'original') continue;
    await capture(view, spawn, preset);
  }
} finally { await browser.close(); }
