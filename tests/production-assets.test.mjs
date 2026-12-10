// Run the production builder on a small pack fixture, independent of generated files in this checkout.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aerolab-build-'));
const out = path.join(root, 'dist');
function write(rel, data) {
  const dest = path.join(root, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data);
}
function build() {
  execFileSync(process.execPath, ['tools/deploy/build_dist.mjs'], { cwd: root, stdio: 'pipe' });
  const stamp = JSON.parse(fs.readFileSync(path.join(out, 'build.json')));
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const inline = JSON.parse(html.match(/id="gk-build">(.*?)<\/script>/s)[1]);
  assert.deepEqual(stamp.thumbnails, inline.thumbnails);
  return inline;
}
try {
  for (const file of ['tools/deploy/build_dist.mjs', 'tools/build/bundle.mjs', 'tools/assets/thumbnails.mjs', 'LICENSE', 'NOTICE']) {
    write(file, fs.readFileSync(path.join(repo, file)));
  }
  // Keep the builder's hash cache private to this fixture.
  const modules = path.join(root, 'node_modules');
  fs.mkdirSync(modules);
  fs.symlinkSync(path.join(repo, 'node_modules/esbuild'), path.join(modules, 'esbuild'), 'dir');
  write('src/app/main.js', 'document.body.dataset.ready = "true";');
  write('index.html', '<html><head></head><body><script type="module" src="./src/app/main.js"></script></body></html>');
  write('assets/_pack/LICENSE-CC-BY-NC-4.0.txt', 'pack license');
  write('data/ist/region.json', '{}');
  assert.deepEqual(build().thumbnails, []);
  assert.equal(fs.readFileSync(path.join(out, 'NOTICE'), 'utf8'), fs.readFileSync(path.join(repo, 'NOTICE'), 'utf8'));
  assert.equal(fs.readFileSync(path.join(out, 'assets/_pack/LICENSE-CC-BY-NC-4.0.txt'), 'utf8'), 'pack license');
  write('renders/aircraft/a320neo/thumb.jpg', 'optional thumbnail fixture');
  write('renders/aircraft/b737/gallery.jpg', 'not a thumbnail');
  const partial = build();
  assert.deepEqual(partial.thumbnails, ['a320neo']);
  assert.ok(partial.versionMap['renders/aircraft/a320neo']);
  assert.equal(fs.readFileSync(path.join(out, 'renders/aircraft/a320neo/thumb.jpg'), 'utf8'), 'optional thumbnail fixture');
  const ids = ['a320neo', 'b737', 'f16', 'f22', 'uh60'];
  for (const id of ids.slice(1)) write('renders/aircraft/' + id + '/thumb.jpg', id);
  const full = build();
  assert.deepEqual(full.thumbnails, ids);
  for (const id of ids) assert.ok(full.versionMap['renders/aircraft/' + id]);
  console.log('PASS  production build, license retention and optional thumbnail inventory (absent, partial and complete)');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
