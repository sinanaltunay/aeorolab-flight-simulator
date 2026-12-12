// Local-only integration smoke matrix. See docs/AEROLAB_INTEGRATION_PREVIEW.md.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = new URL(process.argv[2] || 'http://localhost:5197/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname));
const out = process.env.QA_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'preview-'));
fs.mkdirSync(out, { recursive: true });
console.log(out);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.argv.includes('--software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});
const starts = {
  ank: ['LTAC-03L', 'LTAC-03L-FINAL', 'LTAC-21R', 'LTAC-21R-FINAL'],
  ist: ['LTFM-35L', 'M-ist-ltfm-inis'],
  sf: ['KSFO-28R', 'M-sfo-28r'],
};
const lighting = {
  original: [20, 255, 1.05, 0.85], daylight: [42, 215, 1.08, 0.65],
  sunrise: [7, 68, 1.24, 1.15], sunset: [5, 300, 1.25, 0.92],
};

async function sample(page, frames) {
  return page.evaluate(count => new Promise((resolve, reject) => {
    const g = window.__game, w = g.world, env = w.environment, scene = env.dome.parent;
    const prior = scene.onAfterRender, samples = [];
    const timeout = setTimeout(() => reject(Error('render timeout')), 120000);
    let prev, draws = 0;
    scene.onAfterRender = function (renderer, scene, camera) {
      prior.apply(this, arguments);
      const now = performance.now();
      const { calls, triangles } = renderer.info.render;
      if (++draws > 3) samples.push([+(now - prev).toFixed(2), calls, triangles]);
      prev = now;
      if (samples.length < count) return;
      scene.onAfterRender = prior;
      clearTimeout(timeout);
      const screens = g.displays.map(({ display: d, mesh }) => ({
        name: mesh.name, type: d.type, draws: d.draws,
        bound: mesh.material.map === d.texture && !mesh.material.toneMapped && d.texture.version > 0,
      }));
      const gl = renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
      resolve({
        map: g.choice.map, crs: w.region.crs, spawn: g.spawn.id, aircraft: g.def.id,
        ground: g.flight.onGround, runway: w.runwayAt(g.spawn.x, g.spawn.z)?.airport || null,
        view: g.cameraRig.view, screens, layers: w.layers.length, bank: !!env.bank,
        sun: env.sunDirection.toArray(), color: env.sunColor.toArray(), exposure: renderer.toneMappingExposure,
        haze: scene.fog.near, terrain: { ...w.terrain.stats }, samples,
        device: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        diagnostics: document.querySelector('#flight-diagnostics').textContent,
        jpeg: renderer.domElement.toDataURL('image/jpeg', 0.9),
      });
    };
  }), frames);
}

async function check(map, spawn, preset) {
  const id = spawn + '-' + preset;
  const mission = spawn.startsWith('M-');
  const query = new URLSearchParams({ map, ...(mission ? { mission: spawn.slice(2) } : { aircraft: 'a320neo', spawn }),
    quality: 'low', pr: '1', pace: '0', diagnostics: '1', telemetry: '0', swnotice: '0', ffc: '0' });
  if (preset !== 'original') query.set('atmosphere', preset);
  const page = await browser.newPage({ viewport: { width: 800, height: 450 }, deviceScaleFactor: 1 });
  const wait = fn => page.waitForFunction(fn, null, { timeout: 120000, polling: 150 });
  let phase = 'load';
  const errors = [], warnings = [], aborted = [], regional = new Set(), finished = new Set(), responses = new Map();
  const result = { query: String(query), errors, warnings, aborted };
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text());
    if (m.type() === 'warning') warnings.push(m.text());
  });
  page.on('request', r => {
    const file = new URL(r.url()).pathname;
    if (/^\/(assets|data)\/(sf|ist|ank)\//.test(file)) regional.add(file);
  });
  page.on('response', r => {
    responses.set(r.request(), r.status());
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  page.on('requestfinished', r => finished.add(r.url()));
  page.on('requestfailed', r => {
    const reason = r.failure()?.errorText;
    if (reason === 'net::ERR_ABORTED') aborted.push({ phase, url: r.url(), status: responses.get(r), range: r.headers().range });
    else errors.push(reason + ' ' + r.url());
  });
  try {
    if (!mission) await page.addInitScript(() => {
      function hold() {
        if (window.__game) window.__game.paused = true;
        else requestAnimationFrame(hold);
      }
      requestAnimationFrame(hold);
    });
    await page.goto(new URL('?' + query, base).href, { timeout: 120000 });
    await wait(() => window.__game?.readyAt && !window.__game.standIn);
    if (mission) {
      await wait(() => window.__game.mission?.debug().phase === 'brief');
      await page.getByRole('button', { name: /[Bb]aşla/ }).first().click();
      await wait(() => window.__game.mission.debug().t > 0);
      result.launched = await page.evaluate(() => {
        window.__game.paused = true;
        return window.__game.mission.debug().t;
      });
    }
    for (const view of ['exterior', 'cockpit']) {
      phase = view;
      if (view === 'cockpit') {
        await page.keyboard.press('t');
        await wait(() => window.__game.rig.cockpitReady && window.__game.displays.length === 7 && window.__game.cameraRig.view === 'cockpit');
      }
      const { jpeg, ...data } = await sample(page, view === 'exterior' ? 5 : 2);
      result[view] = data;
      fs.writeFileSync(path.join(out, id + '-' + view + '.jpg'), Buffer.from(jpeg.split(',')[1], 'base64'));
      assert.deepEqual([data.map, data.crs, data.spawn, data.aircraft, data.view],
        [map, { ank: 'EPSG:32636', ist: 'EPSG:32635', sf: 'EPSG:32610' }[map], spawn, 'a320neo', view]);
      assert.equal(data.ground, !(mission || spawn.endsWith('-FINAL')));
      if (data.ground) assert.equal(data.runway, spawn.slice(0, 4));
      assert.equal(data.bank, map === 'sf');
      const [el, az, exposure, haze] = lighting[preset], [x, y, z] = data.sun;
      assert.ok(Math.abs(Math.asin(y) * 180 / Math.PI - el) < 1e-5);
      assert.ok(Math.abs((Math.atan2(x, -z) * 180 / Math.PI + 360) % 360 - az) < 1e-5);
      assert.deepEqual([data.exposure, data.haze], [exposure, haze]);
    }
    const screens = result.cockpit.screens;
    assert.equal(new Set(screens.map(s => s.name)).size, 7);
    assert.ok(screens.every(s => s.draws && s.bound));
    assert.deepEqual(screens.map(s => s.type).sort(), ['ewd','isis','nd','nd','pfd','pfd','sd'].map(s => 'a320.' + s));
    if (map === 'ank') assert.deepEqual([...regional].sort(), ['/data/ank/region.json', '/data/ank/runways.json']);
    else assert.ok(![...regional].some(p => p.includes('/ank/')));
  } catch (e) { errors.push(String(e.stack)); }
  finally {
    phase = 'closing';
    await page.close();
    for (const r of aborted) r.alsoFinished = finished.has(r.url);
    result.regional = [...regional].sort();
    fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(result, null, 2));
    console.log(new Date().toISOString(), id, aborted.length, 'cancelled', warnings.length, 'warnings', errors);
    if (errors.length) process.exitCode = 1;
  }
}
try {
  for (const preset in lighting) for (const [map, ids] of Object.entries(starts)) for (const spawn of ids) {
    if (!process.env.QA_FILTER || new RegExp(process.env.QA_FILTER).test(spawn + '-' + preset)) await check(map, spawn, preset);
  }
} finally { await browser.close(); }
