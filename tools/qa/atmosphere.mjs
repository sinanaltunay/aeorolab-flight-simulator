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
if (selected) assert.ok(['bosphorus', 'old-city'].includes(selected), 'Unknown comparison view');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.argv.includes('--software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});
const shots = [
  ['bosphorus', 'IST-AIR-BOGAZ', ['original', 'daylight', 'sunrise']],
  ['old-city', 'IST-AIR-KIZKULESI', ['original', 'sunset']],
];

async function capture(view, spawn, preset) {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 }, deviceScaleFactor: 1 });
  const errors = [], aborted = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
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
  url.search = new URLSearchParams({ map: 'ist', aircraft: 'a320neo', spawn, quality: 'low', pr: '1',
    diagnostics: '1', telemetry: '0', pace: '0', swnotice: '0', ffc: '0' });
  if (preset !== 'original') url.searchParams.set('atmosphere', preset);
  await page.goto(url.href);
  await page.waitForFunction(() => window.__game?.readyAt && !window.__game.standIn, null, { timeout: 180000 });
  const result = await page.evaluate(() => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for visible frames')), 180000);
    const game = window.__game, world = game.world, env = world.environment;
    const scene = env.dome.parent, original = scene.onAfterRender;
    const frames = [];
    let draws = 0, previous;
    scene.onAfterRender = function (renderer, scene, camera) {
      original.apply(this, arguments);
      const time = performance.now();
      if (++draws > 12) {
        const { calls, triangles } = renderer.info.render;
        frames.push({ ms: +(time - previous).toFixed(2), calls, triangles });
      }
      previous = time;
      if (frames.length < 20) return;
      clearTimeout(timer);
      scene.onAfterRender = original;
      const gl = renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
      resolve({
        device: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL), quality: env.quality.id,
        pose: [...camera.position.toArray(), ...camera.quaternion.toArray()], aircraft: game.aircraftId,
        paused: game.paused, spawn: game.spawn.id, sun: env.sunDirection.toArray(), color: env.sunColor.toArray(),
        exposure: renderer.toneMappingExposure, haze: scene.fog.near, terrain: { ...world.terrain.stats },
        diagnostics: document.getElementById('flight-diagnostics').textContent, frames,
        image: renderer.domElement.toDataURL('image/jpeg', 0.95),
      });
    };
  }));
  await page.close();
  const name = view + '-' + preset;
  const { image, ...info } = result;
  const file = ext => path.join(out, name + '.' + ext);
  fs.writeFileSync(file('jpg'), Buffer.from(image.split(',')[1], 'base64'));
  fs.writeFileSync(file('json'), JSON.stringify({ ...info, query: url.search, errors, aborted }, null, 2) + '\n');
  console.log(name, result.pose, result.diagnostics, { errors, aborted: aborted.length });
  assert.deepEqual(errors, []);
  assert.equal(result.spawn, spawn);
  assert.equal(result.aircraft, 'a320neo');
  assert.ok(result.paused);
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
