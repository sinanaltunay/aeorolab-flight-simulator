// Qualify a locally served release-pack build. QA_OUT and CHROMIUM_PATH are optional.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const base = process.argv[2] || 'http://localhost:5173/';
const out = process.env.QA_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'aerolab-qa-'));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.argv.includes('--software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [], failed = [], cancelled = [], thumbnails = new Set();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
page.on('requestfailed', r => {
  const error = r.failure()?.errorText;
  (error === 'net::ERR_ABORTED' ? cancelled : failed).push(`${error} ${r.url()}`);
});
page.on('request', r => { if (r.url().includes('/thumb.jpg')) thumbnails.add(r.url()); });
const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 180000, polling: 200 });
const shot = name => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 85 });
const phase = value => wait(value => window.__game?.mission?.debug().phase === value, value);
const start = async () => {
  await page.getByRole('button', { name: /[Bb]aşla/ }).first().click();
  await wait(() => window.__game.mission.debug().t > 0);
};
try {
  fs.mkdirSync(out, { recursive: true });
  const params = '?map=ist&quality=low&swnotice=0&telemetry=0';
  await page.goto(new URL(params, base).href);
  const stamp = await page.locator('#gk-build').textContent();
  assert.deepEqual(JSON.parse(stamp).thumbnails, [], 'expected a release-pack-only production build');
  await page.locator('.gkm-card[data-id="a320neo"]').click();
  assert.equal(await page.locator('.gkm-card-img > svg').count(), 5);
  assert.equal(await page.locator('#flight-diagnostics').count(), 0);
  await shot('istanbul-menu');
  await page.locator('.gkm-group').filter({ hasText: /LTFM|İstanbul Havalimanı/ }).locator('.gkm-spawn')
    .filter({ has: page.locator('.gkm-sp-id', { hasText: /^35L$/ }) }).first().click();
  await page.locator('.gkm-fly').click();
  await wait(() => window.__game?.readyAt > 0);
  const free = await page.evaluate(() => {
    const g = window.__game;
    return [g.choice.map, g.def.id, g.spawn.id, g.flight.onGround];
  });
  assert.deepEqual(free, ['ist', 'a320neo', 'LTFM-35L', true]);
  console.log('Free flight', free);

  // Use the normal menu exit before opening the mission deep link.
  await page.keyboard.press('Tab');
  await page.locator('.gkm-card').first().waitFor();
  await page.goto(new URL(params + '&mission=ist-ltfm-inis&diagnostics=1', base).href);
  await wait(() => window.__game?.readyAt && window.__game.mission?.debug().phase === 'brief');
  assert.deepEqual(await page.evaluate(() => [window.__game.def.id, window.__game.spawn.id, window.__game.mission.debug().hold]),
    ['a320neo', 'M-ist-ltfm-inis', true]);
  await start();
  await page.keyboard.press('t');
  await wait(() => window.__game.rig.cockpitReady && window.__game.displays.length === 7 && window.__game.cameraRig.view === 'cockpit');
  await wait(() => document.querySelector('#flight-diagnostics')?.textContent.includes('Üçgen'));
  console.log('Cockpit diagnostics', await page.locator('#flight-diagnostics').innerText());
  await shot('cockpit-diagnostics');

  await page.keyboard.press('r');
  await phase('brief');
  assert.equal(await page.evaluate(() => window.__game.mission.debug().t), 0);
  await start();
  // Advance the mission clock only. The game handles the normal timeout, result and retry paths.
  await page.evaluate(() => window.__game.mission.update(241));
  await phase('result');
  assert.equal(await page.evaluate(() => window.__game.mission.debug().result.reason), 'Süre doldu');
  await shot('mission-timeout');
  await page.getByRole('button', { name: /Tekrar dene/ }).click();
  await phase('brief');
  await start();
  // A synthetic scored landing exercises the success transition independently of flight skill.
  await page.evaluate(() => window.__game.mission.objective.onLanding({
    onRunway: true, runway: 'LTFM 35R', points: 85, stars: 2, fpm: 175, label: 'Test', tdz: 400, cl: 2,
  }));
  await phase('result');
  const result = await page.evaluate(() => window.__game.mission.debug().result);
  assert.ok(result.ok && result.score === 1700 && result.stars === 2);
  console.log('Synthetic debrief', result);
  await page.getByRole('button', { name: /^Menü$/ }).last().click();
  await page.locator('.gkm-card').first().waitFor();
  assert.equal(new URL(page.url()).searchParams.has('mission'), false);
  assert.equal(thumbnails.size, 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(failed, []);
} finally {
  console.log(JSON.stringify({ errors, failed, cancelled, thumbnails: [...thumbnails], screenshots: out }, null, 2));
  await browser.close();
}
