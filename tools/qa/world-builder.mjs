// Local release-pack smoke test. Serve without --assets-from. No hardware or performance assertions.
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright';
import region from '../../data/ank/region.json' with { type: 'json' };

const base = new URL(process.argv[2] || 'http://localhost:5173/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), 'Use a local server');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.argv.includes('--software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});

async function check(start, id) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 680 } });
  const errors = [], aborted = [], regional = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => {
    const error = r.failure()?.errorText;
    (error === 'net::ERR_ABORTED' ? aborted : errors).push(error + ' ' + r.url());
  });
  page.on('request', r => {
    const file = new URL(r.url()).pathname;
    if (/^\/(assets|data)\/(sf|ist|ank)\/|\/(ist|bay)-map\./.test(file)) regional.add(file);
  });
  const query = start ? 'aircraft=a320neo&spawn=' + start : 'map=ank';
  await page.goto(new URL('?' + query + '&telemetry=0&swnotice=0&quality=low', base).href);
  if (start) {
    await page.waitForFunction(() => window.__game?.readyAt && !window.__game.standIn, null, { timeout: 180000 });
    const flight = await page.evaluate(() => {
      const { world, spawn, choice } = window.__game;
      return { id: spawn.id, map: choice.map, runway: world.runwayAt(spawn.x, spawn.z)?.airport || null };
    });
    assert.equal(flight.id, start);
    assert.equal(flight.map, id);
    if (id === 'ank') assert.equal(flight.runway, start.endsWith('FINAL') ? null : 'LTAC');
  } else {
    await page.locator('.gkm-map.ready').waitFor();
    assert.equal(await page.locator('.gkm-card[aria-checked=true]').getAttribute('data-id'), 'a320neo');
    assert.equal(await page.locator('.gkm-spawn').count(), 4);
  }
  if (process.env.QA_OUT) await page.screenshot({ path: path.join(process.env.QA_OUT, (start || 'menu') + '.jpg') });
  if (id === 'ank') assert.deepEqual(regional, new Set(['/data/ank/region.json', '/data/ank/runways.json']));
  else assert.ok(![...regional].some(file => file.includes('/ank/')));
  console.log(start || 'menu', { errors, aborted, regionalFiles: regional.size });
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await check(null, 'ank');
  for (const spawn of region.spawns) await check(spawn.id, 'ank');
  await check('LTFM-35L', 'ist');
  await check('KSFO-28R', 'sf');
} finally { await browser.close(); }
