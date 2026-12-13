import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { nightAmount, lowLightQuality, finishAirframe } from '../src/core/low-light.js';
import { resolveQuality, QUALITY_ORDER } from '../src/core/quality.js';
import { districtMask } from '../src/world-sf/city-glow.js';
import { weatherTexture } from '../src/world-sf/visual-sky.js';
import { atmospherePreset } from '../src/world-sf/atmosphere-presets.js';
import { buildSpawns } from '../src/app/spawns.js';

const names = ['golden','ember','twilight','night'];
for (const name of names) {
  const preset = atmospherePreset(new URLSearchParams({ atmosphere: name }));
  assert.ok(preset.filter.every(v => Number.isFinite(v) && v > 0));
  assert.equal(preset.name, name);
}
assert.deepEqual(names.map(nightAmount), [.09, .34, .78, 1]);
for (const tier of ['integrated-fast','dedicated','software']) for (const id of QUALITY_ORDER) {
  const base = resolveQuality(id, { kind: 'desktop', tier });
  const old = { ...base };
  for (const k of [null, 'daylight', 'sunrise', 'sunset', 'constructor']) {
    assert.equal(lowLightQuality(base, k), base);
  }
  for (const name of names) {
    const q = lowLightQuality(base, name);
    assert.ok(q.distantError > 0);
    for (const key of ['maxImageryTiles','imageryMaxLevel','pixelRatioMax','shadowMapSize','shadowCascades','treeDensity']) {
      assert.ok(q[key] <= base[key], tier + ' ' + key);
    }
    assert.equal(q.airportLodScale, base.airportLodScale);
    assert.ok(!q.shadows || base.shadows);
    assert.equal(q.gpuBudgetMB, base.gpuBudgetMB);
  }
  assert.deepEqual(base, old);
}
assert.equal(lowLightQuality(resolveQuality('medium', {tier:'integrated-fast'}), 'night').shadows, false);
assert.equal(lowLightQuality(resolveQuality('ultra', {tier:'dedicated'}), 'night').shadowCascades, 2);

const field = inflateSync(readFileSync('data/sf/peninsula.lights'));
assert.equal(field.length, 2048**2);
assert.ok(field.includes(255) && field.includes(0));
const mask = districtMask({ tiles: [
  { i:-2, j:1, minX:-1000, maxX:0, minZ:500, maxZ:1500, buildings:200 },
  { i:-10000, j:128, minX:0, maxX:500, minZ:0, maxZ:500, buildings:100 },
] });
assert.equal(mask.filter(v => v > 0).length, 4);
assert.ok(mask[129*256+126] > 0);
const weather = weatherTexture();
assert.equal(weather.image.data.length, 512*512*4);
assert.equal(weather.minFilter, THREE.LinearMipmapLinearFilter);
weather.dispose();

const jet = new THREE.Group();
const coat = new THREE.MeshStandardMaterial({ name: 'wing', roughness: .5 });
const glass = new THREE.MeshStandardMaterial({ name: 'cockpit_glass', roughness: .5 });
jet.add(new THREE.Mesh(undefined, coat), new THREE.Mesh(undefined, [coat, glass]));
finishAirframe(jet, 'sunset');
assert.equal(coat.roughness, .5);
finishAirframe(jet, 'night');
assert.equal(coat.roughness, .39);
assert.equal(glass.roughness, .5);
const runways = JSON.parse(readFileSync('data/sf/runways.json'));
const spawns = buildSpawns(runways);
const final = spawns.find(s => s.id === 'AIR-SHORT-FINAL');
assert.ok(spawns.find(s => s.id === 'AIR-BAY').airborne);
const sfo = runways.airports.find(a => a.icao === 'KSFO');
const end = sfo.runways.flatMap(r => r.ends).find(e => e.ident === '28L');
const distance = Math.hypot(final.x-end.x, final.z-end.z);
assert.ok(Math.abs(distance-3400)<15 && Math.abs(final.heading*180/Math.PI - end.headingTrue) < .2);
assert.ok(Math.abs((final.altitude-sfo.elevation-15) / distance - Math.tan(Math.PI/60)) < .005);
console.log('PASS low-light presets, device limits, light field, surface isolation and SFO final');
