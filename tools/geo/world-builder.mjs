// Offline compiler. Only --write creates files, and only inside a dedicated region data directory.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createUtm } from '../../src/maps/utm.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ft = 0.3048;
const round = n => Math.round(n * 1e6) / 1e6;
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const validId = id => typeof id === 'string' && /^[a-z][a-z0-9]{1,15}$/.test(id) && !(id in Object.prototype);
const named = s => typeof s === 'string' && s.trim().length > 0;
const within = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
function check(ok, reason) { if (!ok) throw new Error(reason); }

export function compileRegion(config) {
  const { id, name, status, crs, origin, bboxLonLat, terrain, approachMeters, source } = config;
  check(validId(id) && !['sf', 'ist'].includes(id) && named(name), 'Invalid or reserved region id/name');
  check(['template', 'prototype', 'prepared'].includes(status), 'Invalid status');
  const template = status === 'template';
  check(template || named(source), 'Missing data source');
  const zone = Number(/^EPSG:326(\d\d)$/.exec(crs)?.[1]);
  check(within(zone, 1, 60), 'Expected northern WGS84 UTM CRS');
  check(Array.isArray(bboxLonLat) && bboxLonLat.length === 4, 'Expected [west,south,east,north]');
  const [w, s, e, n] = bboxLonLat;
  const meridian = zone * 6 - 183;
  check(within(w, meridian - 3, meridian + 3) && within(e, w, meridian + 3) && w < e &&
    within(s, 0, 84) && within(n, s, 84) && s < n, 'Invalid bounds or UTM zone');
  const inside = p => within(p?.lon, w, e) && within(p?.lat, s, n);
  check(inside(origin), 'Origin outside bounds');
  check(within(approachMeters, 1000, 30000), 'Invalid approach distance');
  check(within(terrain?.spacingMeters, 100, 2000) && [7, 8, 9, 10].includes(terrain.heightLevel) &&
    [5, 6, 7, 8].includes(terrain.imageryLevel), 'Invalid terrain resolution');
  const utm = createUtm(crs);
  const originUTM = utm.fwd(origin.lon, origin.lat).map(round);
  function project({ lon, lat }) {
    const [x, y] = utm.fwd(lon, lat);
    return { x: round(x - originUTM[0]), z: round(originUTM[1] - y) };
  }
  const corners = [w, e, Math.max(w, Math.min(e, meridian))].flatMap(lon => [s, n].map(lat => project({ lon, lat })));
  const xs = corners.map(p => p.x), zs = corners.map(p => p.z);
  const local = { minX: Math.floor(Math.min(...xs)), maxX: Math.ceil(Math.max(...xs)),
    minZ: Math.floor(Math.min(...zs)), maxZ: Math.ceil(Math.max(...zs)) };
  check(Object.values(local).every(v => Math.abs(v) <= 57344), 'Bounds exceed terrain root');
  const span = Math.hypot(local.maxX - local.minX, local.maxZ - local.minZ);
  check(span / terrain.spacingMeters <= 256, 'Terrain grid exceeds prototype budget');
  const spawns = [], codes = new Set();
  check(Array.isArray(config.airports) && config.airports.length, 'No airport coverage');
  const airports = config.airports.map(airport => {
    const { icao, code, name, runways } = airport;
    check(named(icao) && /^[A-Z]{4}$/.test(icao) && !codes.has(icao) && named(code) && /^[A-Z]{3}$/.test(code) && named(name), 'Invalid or duplicate airport');
    codes.add(icao);
    check(Array.isArray(runways) && (template || runways.length), icao + ': missing runways');
    const seen = new Set();
    const strips = runways.map(r => {
      check(Array.isArray(r.ends) && r.ends.length === 2 && within(r.lengthFt, 2000, 22000) &&
        within(r.widthFt, 30, 400) && ['asphalt', 'concrete'].includes(r.surface), icao + ': invalid runway');
      const ends = r.ends.map(p => {
        check(inside(p) && within(p.elevationFt, -1500, 18000) && within(p.headingDeg, 0, 360) &&
          within(p.displacedFt, 0, r.lengthFt), icao + ': invalid endpoint');
        check(named(p.ident) && /^(0[1-9]|[12]\d|3[0-6])[LRC]?$/.test(p.ident) && !seen.has(p.ident), icao + ': invalid or duplicate end');
        seen.add(p.ident);
        return { ident: p.ident, ...project(p), headingGeo: p.headingDeg, elevation: round(p.elevationFt * ft),
          displaced: round(p.displacedFt * ft) };
      });
      const [a, b] = ends;
      const side = { L: 'R', R: 'L', C: 'C' };
      check(Math.abs(Number(a.ident.slice(0, 2)) - Number(b.ident.slice(0, 2))) === 18 &&
        side[a.ident[2]] === b.ident[2], 'Non-reciprocal identifiers');
      const length = round(Math.hypot(b.x - a.x, b.z - a.z));
      check(Math.abs(length - r.lengthFt * ft) < length * .01 && length - a.displaced - b.displaced > 600,
        'Runway length or displacement inconsistent with endpoints');
      for (const [i, end] of ends.entries()) {
        const other = ends[1 - i], h = Math.atan2(other.x - end.x, end.z - other.z);
        end.headingTrue = round((h * 180 / Math.PI + 360) % 360); // engine convention: grid course
        const p = r.ends[i];
        const convergence = Math.atan(Math.tan((p.lon - meridian) * Math.PI / 180) * Math.sin(p.lat * Math.PI / 180));
        check(Math.cos(h + convergence - end.headingGeo * Math.PI / 180) > Math.cos(2 * Math.PI / 180),
          'Runway heading inconsistent with endpoints');
        const at = d => ({ x: round(end.x + Math.sin(h) * d), z: round(end.z - Math.cos(h) * d), heading: round(h) });
        const key = icao + '-' + end.ident;
        spawns.push({ id: key, name: code + ' · Pist ' + end.ident, airport: icao, ...at(end.displaced + 45) },
          { id: key + '-FINAL', name: code + ' · ' + end.ident + ' son yaklaşma', ...at(end.displaced - approachMeters),
            airborne: true, final: true, altitude: round(end.elevation + (approachMeters + 300) * Math.tan(Math.PI / 60)) });
      }
      return { id: a.ident + '/' + b.ident, width: round(r.widthFt * ft), length, surface: r.surface,
        elevation: Math.max(a.elevation, b.elevation), center: { x: round((a.x + b.x) / 2), z: round((a.z + b.z) / 2) }, ends };
    });
    if (template) return null;
    return { icao, code, name, center: strips[0].center, elevation: Math.max(...strips.map(r => r.elevation)), runways: strips };
  });
  for (const p of spawns) {
    check(inside(utm.inv(originUTM[0] + p.x, originUTM[1] - p.z)), p.id + ': spawn outside bounds');
  }
  if (template) return null; // no publishable files
  if (status === 'prototype') check(airports.length === 1 && airports[0].runways.length === 1, 'Prototype requires exactly one strip');
  return { region: { id, name, status, crs, origin, originUTM, bboxLonLat, local, terrain, source, spawns },
    runways: { magneticDeclination: 0, airports } };
}

function inventory(dir) {
  let bytes = 0, files = 0;
  if (fs.existsSync(dir)) for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    const { size } = fs.statSync(file);
    check(size > 0, 'Empty asset: ' + file);
    bytes += size;
    files++;
  }
  return { files, bytes };
}

// Check the airport binary layout used by airports_build.py, including truncated local copies.
function validateAirportFiles(assets, airports) {
  const dir = path.join(assets, 'airports');
  const manifest = json(path.join(dir, 'manifest.json'));
  const bytes = { u8: 1, i16: 2, u16: 2, u32: 4, f32: 4 };
  for (const { icao } of airports) {
    check(/^[A-Z]{4}$/.test(icao), 'Invalid airport identifier');
    const key = icao.toLowerCase();
    check(!manifest.airports || manifest.airports.includes(key), 'Missing airport in manifest: ' + key);
    const meta = json(path.join(dir, key + '.json'));
    check(meta.icao === icao && meta.bin === key + '.bin' && meta.arrays?.['surf.runway.p'], 'Invalid airport: ' + key);
    const size = fs.statSync(path.join(dir, meta.bin)).size;
    for (const [name, [offset, count, type]] of Object.entries(meta.arrays)) {
      check(Number.isSafeInteger(offset) && offset >= 0 && Number.isSafeInteger(count) && count >= 0 &&
        offset + count * bytes[type] <= size, 'Invalid binary range: ' + key + '/' + name);
    }
  }
}

export function report(id, base = root) {
  check(validId(id), 'Invalid region id');
  const data = path.join(base, 'data', id), assets = path.join(base, 'assets', id);
  const region = json(path.join(data, 'region.json')), { airports } = json(path.join(data, 'runways.json'));
  check(airports?.length && airports.every(a => a.runways?.length), 'No runways');
  const pack = !['prototype', 'prepared'].includes(region.status);
  if (pack || fs.existsSync(path.join(assets, 'airports/manifest.json'))) validateAirportFiles(assets, airports);
  if (pack) {
    const index = json(path.join(assets, 'terrain/index.json'));
    check(index.grid > 0 && index.rootSize > 0 && fs.existsSync(path.join(assets, 'terrain/index.bin')), 'Missing terrain index');
  }
  return { id, status: region.status || 'pack', data: inventory(data), assets: inventory(assets) };
}

export function build(id, write = false, base = root) {
  check(validId(id), 'Invalid region id');
  const config = json(path.join(base, 'tools/geo/regions', id + '.json'));
  check(config.id === id, 'Configuration id mismatch');
  const result = compileRegion(config);
  if (!result) {
    check(!write, 'Cannot publish template');
    return { id, status: 'template' };
  }
  const dir = path.join(base, 'data', id);
  if (write) fs.mkdirSync(dir, { recursive: true });
  for (const [key, value] of Object.entries(result)) {
    const file = path.join(dir, key + '.json'), content = JSON.stringify(value, null, 2) + '\n';
    if (write) fs.writeFileSync(file, content);
    else check(fs.readFileSync(file, 'utf8') === content, 'Stale output: ' + file);
  }
  return report(id, base);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [action, ...ids] = process.argv.slice(2);
  check(['--check', '--write', '--report'].includes(action) && ids.length, 'Usage: world-builder.mjs --check|--write|--report <region> ...');
  for (const id of ids) console.log(JSON.stringify(action === '--report' ? report(id) : build(id, action === '--write')));
}
