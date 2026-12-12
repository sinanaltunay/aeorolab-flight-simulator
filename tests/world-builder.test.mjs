// AeroLab World Builder. No network, release pack or mutable local data required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, compileRegion, report } from '../tools/geo/world-builder.mjs';
import { createRegionRegistry, loadMap, mapOfId, mapHooks, pickMap, useMap, isMapId } from '../src/maps/index.js';
import { runwayEnds } from '../src/flight/fixedwing-autopilot.js';
import { createPrototypeTerrain } from '../src/world-sf/prototype.js';
import { localToLonLat } from '../src/geo.js';

const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const config = read('tools/geo/regions/ank.json');
const close = (v, expected, tolerance = 1e-4) =>
  assert.ok(Math.abs(v - expected) <= tolerance, v + ' vs ' + expected);

const registry = createRegionRegistry();
const example = { id: 'demo', name: 'Demo', airports: ['RJTT', 'RJAA'], prefixes: ['DEMO'], load: () => { throw new Error('unexpected eager load'); } };
registry.register(example);
assert.equal(registry.route('RJAA-16L'), 'demo');
assert.equal(registry.route('demo-lesson'), 'demo');
assert.equal(registry.maps.demo.assets, 'assets/demo/');
assert.throws(() => registry.register(example), /duplicate/);
assert.throws(() => registry.register({ ...example, id: 'new', airports: ['TEST', 'RJTT'] }), /conflicting/);
assert.throws(() => registry.register({ id: 'bad', name: 'Bad', airports: ['ABCD'] }), /loader/);
assert.equal(registry.route('TEST-01'), 'sf'); // collision must not partially register
assert.throws(() => registry.register({ ...example, id: 'constructor' }), /Invalid/);
assert.equal(mapOfId('LTAC-03L'), 'ank');
assert.equal(mapOfId('ltac-21r-final'), 'ank');
assert.equal(mapOfId('LTXX-99'), 'ist');
for (const [query, expected] of [
  ['aircraft=a320neo&spawn=LTAC-03L-FINAL', 'ank'], ['map=sf&aircraft=a320neo&spawn=LTAC-03L', 'sf'],
  ['aircraft=a320neo&spawn=LTFM-35L', 'ist'], ['mission=ist-landing', 'ist'],
  ['aircraft=a320neo&spawn=KSFO-28R', 'sf'], ['map=ank', 'ank'],
]) assert.equal(pickMap(new URLSearchParams(query)), expected);
assert.equal(pickMap(new URLSearchParams(), { aircraft: 'a320neo', map: 'ank' }), 'ank');
for (const id of ['rjtt', 'rjaa']) {
  assert.equal(build(id).status, 'template');
  assert.equal(isMapId(id), false);
  assert.throws(() => build(id, true), /template/);
}

function invalid(change, error) {
  const c = structuredClone(config);
  change(c, c.airports[0].runways[0]);
  assert.throws(() => compileRegion(c), error);
}
invalid(c => c.id = 'sf', /reserved/);
invalid(c => c.id = '../other', /Invalid/);
invalid(c => c.source = '', /source/);
invalid(c => c.origin.lat = 43, /Origin/);
invalid(c => c.crs = 'EPSG:32654', /UTM/);
invalid(c => c.bboxLonLat[0] = 33.3, /bounds/);
invalid(c => c.terrain.spacingMeters = 0, /resolution/);
invalid(c => c.terrain.heightLevel = 15, /resolution/);
invalid(c => c.airports.push(c.airports[0]), /duplicate airport/);
invalid(c => c.airports[0].runways = [], /missing runways/);
invalid((c, r) => r.ends[1].ident = '21L', /reciprocal/);
invalid((c, r) => r.ends[1].headingDeg = 188, /heading/);
invalid((c, r) => r.ends[0].elevationFt = null, /endpoint/);
invalid((c, r) => r.ends[1].displacedFt = 10000, /displacement/);
invalid((c, r) => r.lengthFt = 8500, /length/);
invalid(c => c.approachMeters = 20000, /spawn outside/);
const prepared = structuredClone(config);
prepared.status = 'prepared';
prepared.airports.push({ ...prepared.airports[0], icao: 'TEST', code: 'TST' });
assert.equal(compileRegion(prepared).runways.airports.length, 2);
assert.equal(build('ank').status, 'prototype');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aerolab-world-'));
try {
  fs.mkdirSync(path.join(tmp, 'tools/geo/regions'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'tools/geo/regions/ank.json'), JSON.stringify(config));
  const files = build('ank', true, tmp);
  assert.equal(files.data.files, 2);
  assert.equal(files.assets.bytes, 0);
  assert.deepEqual(build('ank', false, tmp), files);
  const folder = path.join(tmp, 'assets/ank');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'empty.bin'), '');
  assert.throws(() => report('ank', tmp), /Empty asset/);
  fs.writeFileSync(path.join(folder, 'empty.bin'), 'abc');
  assert.equal(report('ank', tmp).assets.bytes, 3);
  const airportDir = path.join(folder, 'airports');
  fs.mkdirSync(airportDir);
  fs.writeFileSync(path.join(airportDir, 'manifest.json'), '{"airports":["ltac"]}');
  fs.writeFileSync(path.join(airportDir, 'ltac.json'), JSON.stringify({
    icao: 'LTAC', bin: 'ltac.bin', arrays: { 'surf.runway.p': [0, 3, 'f32'] },
  }));
  fs.writeFileSync(path.join(airportDir, 'ltac.bin'), Buffer.alloc(11));
  assert.throws(() => report('ank', tmp), /binary range/);
  fs.writeFileSync(path.join(airportDir, 'ltac.bin'), Buffer.alloc(12));
  assert.equal(report('ank', tmp).assets.files, 4);
  fs.writeFileSync(path.join(tmp, 'data/ank/region.json'), '{}');
  assert.throws(() => build('ank', false, tmp), /Stale/);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

let nav;
Object.assign(mapHooks, { AIRPORTS: {}, AIRPORT_ORDER: [], TIPS: [], TOUCH_TIPS: [], BRIDGES: [], TOWERS: {}, setNavData: d => nav = d });
const requests = [];
const loader = { loadJSON: async p => { requests.push(p); return read(p); } };
await assert.rejects(loadMap('ank', { loadJSON: async p => {
  if (p.endsWith('runways.json')) throw Object.assign(new Error('missing'), { status: 404 });
  return read(p);
} }), /missing/);
const [{ map, runways, spawns }] = await Promise.all([loadMap('ank', loader), loadMap('ank', loader)]);
assert.deepEqual(requests, ['data/ank/region.json', 'data/ank/runways.json']);
useMap('ank');
assert.equal(nav.origin, 'LTAC');
assert.equal(map.defaultSpawns.a320neo, 'LTAC-03L');
assert.equal(spawns.length, 4);
const corrupt = structuredClone(map.region);
corrupt.terrain.spacingMeters = 0;
assert.throws(() => createPrototypeTerrain({ region: corrupt, runways }), /grid/);
const terrain = createPrototypeTerrain({ region: map.region, runways });
assert.equal(terrain.object.children.length, 2);
for (const mesh of terrain.object.children) {
  assert.ok(mesh.geometry.attributes.position.count < 60000);
  assert.ok(mesh.geometry.attributes.normal.getY(0) > .99);
}
// OurAirports 239304. Independent pyproj.Geod WGS84 inverse gives 3386.804 m
// and 36.245° / 216.260°. The simulator uses projected grid distances and headings.
const [a, b] = runwayEnds(runways);
close(a.length, 3386.804 * .9996, .02);
close(a.width, 45.1104);
close(a.course * 180 / Math.PI, 36.245, .02);
close(b.course * 180 / Math.PI, 216.260, .02);
close(a.elevation, 944.88);
close(b.elevation, 951.8904);
close(a.displaced, 349.9104);
close(b.displaced, 0);
for (const [i, end] of [a, b].entries()) {
  const p = localToLonLat(end.px, end.pz), ref = config.airports[0].runways[0].ends[i];
  close(p.lat, ref.lat, 1e-7);
  close(p.lon, ref.lon, 1e-7);
  close(terrain.getHeight(end.x, end.z), end.elevation);
  for (const suffix of ['', '-FINAL']) {
    const spawn = spawns.find(s => s.id === 'LTAC-' + end.ident + suffix);
    const x = spawn.x - end.x, z = spawn.z - end.z;
    close(x * end.dz - z * end.dx, 0);
    close(x * end.dx + z * end.dz, suffix ? -8000 : 45);
    close(Math.sin(spawn.heading), end.dx);
    close(Math.cos(spawn.heading), -end.dz);
    if (suffix) close(spawn.altitude, end.elevation + 8300 * Math.tan(Math.PI / 60));
  }
}
terrain.dispose();
console.log('PASS World Builder: configuration, registration, routing, asset checks, LTAC geometry and spawns');
