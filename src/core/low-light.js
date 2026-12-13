// Rendering only. Apply after the device caps, including on live quality changes.
const light = new Map([['golden', .09], ['ember', .34], ['twilight', .78], ['night', 1]]);
export const nightAmount = name => light.get(name);

export function lowLightQuality(base, name) {
  const darkness = nightAmount(name);
  if (!darkness) return base;
  const q = { ...base };
  const ultra = q.id === 'ultra';
  const economical = ['low','medium'].includes(q.id);
  // Protect near-field geometry and the dedicated airport layers. Increase the
  // error tolerance progressively for distant quadtree nodes under reduced light.
  q.distantError = darkness * (ultra ? .32 : economical ? 1.45 : .78);
  if (darkness >= .7) {
    q.maxImageryTiles = Math.min(q.maxImageryTiles, ultra ? 390 : economical ? 140 : 270);
    q.imageryMaxLevel = Math.min(q.imageryMaxLevel, ultra ? 0 : economical ? -2 : -1);
    q.treeDistance *= ultra ? .9 : .65;
    q.treeDensity *= ultra ? .9 : .6;
    q.cityUnloadAfter = Math.min(q.cityUnloadAfter ?? 20, economical ? 8 : 12);
    if (!ultra) {
      q.cityShadows = false;
      q.shadowCascades = 1;
      q.shadowSingleCascade = economical || darkness === 1;
      q.shadowMapSize = Math.min(q.shadowMapSize, economical ? 1024 : 2048);
    }
    if (darkness === 1) {
      if (economical) {
        q.shadows = false;
        q.pixelBudget = q.id === 'medium' ? 1800000 : 1350000;
        q.anisotropy = Math.min(q.anisotropy, 2);
      } else if (!ultra) {
        q.shadowMapSize = Math.min(q.shadowMapSize, 1536);
      }
    }
  }
  if (economical) q.pixelRatioMax = Math.min(q.pixelRatioMax, 1);
  return q;
}

// Only named paint surfaces on the full exterior model. Keep baked roughness
// variation, glass, displays and all separate cockpit materials intact.
export function finishAirframe(root, name) {
  const darkness = nightAmount(name);
  if (!darkness) return;
  const paint = new Set(['fuselage', 'belly', 'tail', 'htail', 'wing']);
  const visited = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m?.isMeshStandardMaterial || !paint.has(m.name) || visited.has(m)) continue;
      visited.add(m);
      m.roughness = Math.max(.18, m.roughness * .78);
      m.envMapIntensity = 1.15 + darkness * .68;
      // Simulate the diffuse bounce of lit streets onto white paint. Reuse the
      // texture as the mask so dark logos and windows retain their contrast.
      if (darkness > .7 && m.map) {
        m.emissiveMap = m.map;
        m.emissive.setRGB(.035, .038, .055).multiplyScalar(darkness);
      }
    }
  });
}
