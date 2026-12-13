// AeroLab. Run from the repository root with the official local pack.
// Output under ODbL 1.0, see data/README.md. No network and no changes to the pack.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, deflateSync } from 'node:zlib';
const base = 'assets/sf/city/';
const { obstacles } = JSON.parse(readFileSync(base + 'index.json'));
if (obstacles.cell !== 4 || obstacles.size !== 1000) throw new Error('Unexpected obstacle cell spacing');
const n = 2048, occupied = new Uint8Array(n*n), lights = new Uint8Array(n*n);
// Aggregate 4 m building cells to 8 m. Keep a single field for the peninsula.
for (const key of obstacles.tiles) {
  const [i,j] = key.split('_').map(Number);
  if (i < -12 || i > 4 || j < -24 || j > -8) continue;
  const buf = gunzipSync(readFileSync(base + obstacles.dir + '/' + key + '.bin.gz'));
  const start = 24 + buf.readUInt32LE(12) * 12;
  const w = buf.readUInt16LE(20);
  for (let z=0; z<w; z++) for (let x=0; x<w; x++) {
    const u = (i+12)*125 + (x>>1), v = (j+24)*125 + (z>>1);
    if (u < n && v < n && buf.readUInt16LE(start + (z*w+x)*2)) occupied[v*n+u]++;
  }
}
// Integrate over neighbourhoods to distinguish street canyons from open space.
// Suppress rooftops and open water. Intensities are illustrative, not surveyed.
const sat = new Uint32Array(n*n);
for (let y = 1; y < n; y++) {
  let row = 0;
  for (let k = y*n; k < (y+1)*n; k++) sat[k] = sat[k-n] + (row += occupied[k]);
}
function density(k, r) {
  const d = r*n;
  return (sat[k+d+r] - sat[k+d-r] - sat[k-d+r] + sat[k-d-r]) / (16*r*r);
}
let seed = 1337;
for (let y=12; y<n-12; y++) for (let x=12; x<n-12; x++) {
  const k = y*n+x;
  const neighbourhood = density(k, 11);
  if (neighbourhood < .012) continue;
  const road = Math.max(0, density(k, 5) - density(k, 1) * .82);
  const variation = (seed = seed * 16807 % 2147483647) / 2147483647;
  const light = (1 - occupied[k]*.22) * (road * 1.8 + neighbourhood * .22);
  lights[k] = Math.min(255, Math.round(light * (63 + variation**5 * 325) / 4) * 4);
}
const out = deflateSync(lights, { level: 9 });
writeFileSync('data/sf/peninsula.lights', out);
console.log(out.length, 'compressed bytes');
