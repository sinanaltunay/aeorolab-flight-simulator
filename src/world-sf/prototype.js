// AeroLab preview: a runway-aligned synthetic field, not a DEM. Break the field at both
// thresholds so the mesh and the simulator sample exactly the same longitudinal grade.
import * as THREE from 'three';

export function createPrototypeTerrain({ region, runways }) {
  const runway = runways.airports[0].runways[0];
  const [a, b] = runway.ends, { length, width } = runway;
  const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length;
  const along = (x, z) => (x - a.x) * dx + (z - a.z) * dz;
  const start = a.displaced, end = length - b.displaced, half = width / 2;
  const slope = (b.elevation - a.elevation) / (end - start);
  const height = s => a.elevation + slope * (Math.max(start, Math.min(s, end)) - start);
  const object = new THREE.Group();

  // Two batches, one for opaque ground and pavement, one for the illustrative paint.
  const positions = [], colors = [], tint = new THREE.Color();
  function rect(s0, s1, t0, t1, color) {
    tint.setHex(color);
    for (const [s, t] of [[s0,t0], [s0,t1], [s1,t1], [s0,t0], [s1,t1], [s1,t0]]) {
      positions.push(a.x + dx * s - dz * t, height(s), a.z + dz * s + dx * t);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  function batch(paint) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    // Logarithmic depth can ignore polygon offsets. Lift only the paint, never the ground sampler.
    if (paint) geometry.translate(0, .035, 0);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.renderOrder = paint ? 1 : 0;
    object.add(mesh);
    positions.length = colors.length = 0;
  }
  const { minX, maxX, minZ, maxZ } = region.local;
  const corners = [minX, maxX].flatMap(x => [minZ, maxZ].map(z => ({ s: along(x, z), t: (z - a.z) * dx - (x - a.x) * dz })));
  function divisions(axis, cuts) {
    const coords = corners.map(c => c[axis]), lo = Math.min(...coords), hi = Math.max(...coords);
    const step = region.terrain.spacingMeters;
    const count = Math.ceil((hi - lo) / step);
    if (!Number.isFinite(count) || count < 1 || count > 256) throw new Error('Invalid prototype grid');
    const values = new Set([lo, hi, ...cuts]);
    for (let i = 1; i < count; i++) values.add(lo + i * step);
    return [...values].sort((l, r) => l - r);
  }
  const rows = divisions('s', [0, start, end, length]), cols = divisions('t', [-half, half]);
  const field = [0x868856, 0x91905c, 0x818453, 0x8a8b57, 0x878759];
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < cols.length; j++) {
    const paved = rows[i - 1] >= 0 && rows[i] <= length && cols[j - 1] >= -half && cols[j] <= half;
    rect(rows[i - 1], rows[i], cols[j - 1], cols[j], paved ? 0x44474a : field[(i * j + i + j * j) % field.length]);
  }
  batch(false);

  const white = 0xf8f5e8;
  for (const side of [-1, 1]) {
    const edge = side * (half - 1);
    rect(start, end, edge - .3, edge + .3, white);
    for (const s of [start + 300, end - 300]) {
      const t = side * width * .25;
      rect(s - 20, s + 20, t - 2.5, t + 2.5, white);
    }
  }
  for (const s of [start, end - 2]) rect(s, s + 2, -half, half, white);
  for (let t = -half + 3; t < half - 3; t += 3) {
    rect(start + 6, start + 36, t, t + 1.5, white);
    rect(end - 36, end - 6, t, t + 1.5, white);
  }
  for (let s = start + 65; s + 30 < end - 60; s += 60) rect(s, s + 30, -.5, .5, white);
  batch(true);
  return {
    object, ready: Promise.resolve(), stats: {}, update() {}, isWater: () => false,
    getHeight: (x, z) => height(along(x, z)),
    getNormal(x, z, out = new THREE.Vector3()) {
      const s = along(x, z), grade = s > start && s < end ? slope : 0;
      return out.set(-grade * dx, 1, -grade * dz).normalize();
    },
    dispose() { for (const mesh of object.children) { mesh.geometry.dispose(); mesh.material.dispose(); } },
  };
}
