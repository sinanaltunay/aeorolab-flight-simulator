// Compare Chromium request events with the bytes actually received, without running the simulator.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';

const base = new URL(process.argv[2] || 'http://localhost:5197/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname));
const asset = 'assets/aircraft/a320neo/a320neo_cockpit.glb';
const file = fs.readFileSync(new URL('../../' + asset, import.meta.url));
const expected = crypto.createHash('sha256').update(file).digest('hex');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage();
  await page.goto(new URL('build.json', base).href);
  const events = new Map();
  page.on('requestfailed', r => events.set(r.url(), r.failure()?.errorText));
  page.on('requestfinished', r => events.set(r.url(), 'finished'));
  const results = await page.evaluate(async asset => {
    const calls = [];
    async function test(method, id) {
      const r = await fetch(new Request(asset + '?case=' + method + '-' + id));
      let data;
      if (method === 'array') data = await r.arrayBuffer();
      else {
        // Three FileLoader similarly consumes the body through a reader and wraps a new stream.
        const reader = r.body.getReader();
        const stream = new ReadableStream({
          async start(controller) {
            for (;;) {
              const chunk = await reader.read();
              if (chunk.done) { controller.close(); return; }
              controller.enqueue(chunk.value);
            }
          },
        });
        data = await new Response(stream).arrayBuffer();
      }
      const hash = await crypto.subtle.digest('SHA-256', data);
      calls.push({ url: r.url, method, status: r.status, bytes: data.byteLength,
        sha256: Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('') });
    }
    for (let i = 0; i < 10; i++) {
      for (const method of i % 2 ? ['stream', 'array'] : ['array', 'stream']) await test(method, i);
    }
    return calls;
  }, asset);
  await page.waitForTimeout(500);
  for (const r of results) {
    const event = events.get(r.url);
    console.log(r.url, event, r.status, r.bytes, r.sha256);
    assert.equal(r.status, 200);
    assert.equal(r.bytes, file.length);
    assert.equal(r.sha256, expected);
    assert.ok(['finished', 'net::ERR_ABORTED'].includes(event));
  }
} finally { await browser.close(); }
