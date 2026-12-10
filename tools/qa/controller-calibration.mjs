// Exercise the settings panel and flight input with an emulated raw Gamepad API layout.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const url = new URL('?map=ist&quality=low&swnotice=0&telemetry=0', process.argv[2] || 'http://localhost:5173/');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.argv.includes('--software') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
page.on('requestfailed', r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.failure()?.errorText + ' ' + r.url()); });
try {
  await page.addInitScript(() => {
    window.qaPad = { id: 'Logitech F710 (simulated)', index: 0, connected: true, mapping: '', axes: [0, 0, 0.05, 0],
      buttons: Array.from({ length: 12 }, () => ({ value: 0, pressed: false })) };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.qaPad] });
  });
  const panel = page.locator('[data-section="controller"]');
  async function openSettings() {
    await page.getByRole('button', { name: 'Ayarlar', exact: true }).first().click();
    await panel.locator('summary').click();
    await panel.getByText('Logitech F710 (simulated)', { exact: false }).waitFor();
  }
  await page.goto(url.href);
  await openSettings();
  assert.equal(await panel.getByLabel('Fiziksel eksen').inputValue(), '-1');
  await panel.getByLabel('Uçuş ekseni').selectOption('pitch');
  await panel.getByLabel('Fiziksel eksen').selectOption('2');
  await panel.getByLabel('Eksen yönü').selectOption('1');
  await panel.getByLabel('Ölü bölge').selectOption('0.2');
  await panel.getByLabel('Hassasiyet').selectOption('0.5');
  await panel.getByRole('button', { name: 'Çubukların nötr konumunu kaydet' }).click();
  await panel.getByLabel('Düğme işlevi').selectOption('gear');
  await panel.getByLabel('Fiziksel girdi').selectOption('1');
  await page.evaluate(() => { window.qaPad.axes[2] = 1; window.qaPad.buttons[1] = { value: 1, pressed: true }; });
  await page.waitForFunction(() => document.querySelector('[data-section="controller"] pre').textContent.includes('B1 1.00●'));
  assert.match(await panel.locator('pre').textContent(), /A2 1\.00/);
  assert.equal(await page.evaluate(() => window.__game.input.state.pitch), 0);
  if (process.env.QA_OUT) {
    fs.mkdirSync(process.env.QA_OUT, { recursive: true });
    await panel.screenshot({ path: path.join(process.env.QA_OUT, 'f710-calibration.jpg'), quality: 90 });
  }
  await page.getByRole('button', { name: 'Tamam', exact: true }).last().click();
  await page.waitForFunction(() => window.__game.input.state.pitch === -0.5);
  await page.reload();
  await openSettings();
  await panel.getByLabel('Uçuş ekseni').selectOption('pitch');
  assert.equal(await panel.getByLabel('Fiziksel eksen').inputValue(), '2');
  assert.equal(await panel.getByLabel('Hassasiyet').inputValue(), '0.5');
  const profile = await page.evaluate(() => window.__game.input.padProfile);
  assert.deepEqual(profile.axes.pitch, { index: 2, center: 0.05, inverted: true, sensitivity: 0.5, deadzone: 0.2 });
  assert.equal(profile.buttons.gear, 1);
  await panel.getByRole('button', { name: 'Kol profilini sıfırla' }).click();
  assert.equal(await page.evaluate(() => window.__game.input.padProfile.axes.pitch.index), -1);
  await page.evaluate(() => { window.qaPad.connected = false; });
  await panel.getByText(/Alıcıyı bağlayıp/).waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS  simulated raw controller: live values, calibration, suppression, applied input, reload, reset and disconnect; zero console, page or HTTP errors');
} finally {
  await browser.close();
}
