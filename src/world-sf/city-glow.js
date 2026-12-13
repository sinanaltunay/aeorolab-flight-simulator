// Local, repeatable light field. Districts come from the active building index.
// Individual blocks, streets and lamps are illustrative, never navigation data.
import * as THREE from 'three';
import { assetData } from '../core/assets.js';

export function districtMask(level, mask = new Uint8Array(256 ** 2)) {
  // Some Istanbul L0 records represent a merged 2 x 2 block.
  for (const t of level.tiles) {
    const w = Math.max(1, Math.round((t.maxX - t.minX) / 500));
    const h = Math.max(1, Math.round((t.maxZ - t.minZ) / 500));
    const density = Math.min(255, 25 + 18 * Math.sqrt(t.buildings / (w * h)));
    for (let y = 128+t.j; y < 128+t.j+h; y++) for (let x = 128+t.i; x < 128+t.i+w; x++) {
      if (x > 0 && y > 0 && x < 255 && y < 255) mask[x+y*256] = Math.max(mask[x+y*256], density);
    }
  }
  return mask;
}

export function makeCityGlow(shared, amount, map) {
  let disposed = false;
  const field = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
  field.needsUpdate = true;
  shared.uField = { value: field };
  shared.uMapped = { value: 0 };
  // This optional extension streams independently of the official pack.
  if (map?.id === 'sf' && typeof DecompressionStream !== 'undefined') {
    assetData(map.data + 'peninsula.lights').then(async buf => {
      const bytes = new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'));
      const data = new Uint8Array(await new Response(bytes).arrayBuffer());
      if (data.length !== 2048**2) throw new Error('Unexpected light field dimensions');
      if (disposed) return;
      const tex = new THREE.DataTexture(data, 2048, 2048, THREE.RedFormat);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      shared.uField.value = tex;
      shared.uMapped.value = 1;
      field.dispose();
    }).catch(e => console.warn('[sky] using district fallback', e.message));
  }
  const districts = new THREE.DataTexture(new Uint8Array(256**2), 256, 256, THREE.RedFormat);
  districts.minFilter = districts.magFilter = THREE.LinearFilter;
  districts.needsUpdate = true;
  const size = 1024;
  const data = new Uint8Array(size * size * 2);
  let seed = 131;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function lamp(x, y, power, cool) {
    // Broad glow survives mipmapping and acts as area lighting at altitude.
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const d = i*i + j*j;
      const k = 2 * (((x+i) & 1023) + ((y+j) & 1023) * size) + cool;
      data[k] = Math.min(255, data[k] + power * (d === 0 ? 1 : .16 * Math.exp(-d*.29)));
    }
  }
  for (let axis = 0; axis < 2; axis++) {
    for (let j = 0; j < (axis ? 16 : 32); j++) {
      const major = j % 5 === 1;
      const cool = random() < .21 ? 1 : 0;
      for (let i = 0; i < size; i += major ? 6 : 9) {
        if (random() < (major ? .05 : .29)) continue;
        const line = j * (axis ? 64 : 32);
        lamp(axis ? line : i, axis ? i : line, (major ? 155 : 58) * (.45 + random()), cool);
      }
    }
  }
  for (let i = 0; i < 8800; i++) lamp(random()*size | 0, random()*size | 0, random()**3*180, random() < .36 ? 1 : 0);
  const lamps = new THREE.DataTexture(data, size, size, THREE.RGFormat);
  lamps.wrapS = lamps.wrapT = THREE.RepeatWrapping;
  lamps.generateMipmaps = true;
  lamps.minFilter = THREE.LinearMipmapLinearFilter;
  lamps.magFilter = THREE.LinearFilter;
  lamps.needsUpdate = true;
  shared.uDistricts = { value: districts };
  shared.uLamps = { value: lamps };
  shared.uNight = { value: amount };
  return {
    populate(level) {
      districtMask(level, districts.image.data);
      districts.needsUpdate = true;
    },
    dispose() { disposed = true; shared.uField.value.dispose(); lamps.dispose(); districts.dispose(); },
  };
}

export const CITY_GLOW = /* glsl */`
  vec2 grid = vSfWorld.xz;
  float urban = texture2D(uDistricts, grid / 128000. + .5).r;
  vec2 blocks = mat2(.974,-.226,.226,.974) * grid;
  blocks += (1. - urban) * 170. * sin(blocks.yx * .002);
  vec2 lamps = texture2D(uLamps, blocks / 3620.).rg;
  vec3 glow = vec3(1.,.36,.083) * lamps.r + vec3(.46,.73,1.) * lamps.g;
  glow = (glow * 3.4 + vec3(.012,.004,.002)) * urban * sfLandA;
  vec2 uv = (grid + vec2(12000.,24000.)) / 16384.;
  vec2 edge = min(uv,1.-uv);
  float mapped = uMapped * smoothstep(0.,.065,min(edge.x,edge.y));
  float street = texture2D(uField,uv,-.8).r;
  // Keep the broad irradiance dim. Separate pinpoints from street spill so
  // that the street grid does not turn into continuous luminous strips.
  vec2 points = texture2D(uLamps, grid.yx / 2210., -.65).rg;
  vec3 sodium = mix(vec3(1.,.39,.106),vec3(.61,.74,1.),smoothstep(.012,.115,points.g));
  float pool = street * (.105 + .13*street);
  vec3 pin = vec3(1.,.51,.18)*points.r + vec3(.52,.74,1.)*points.g;
  vec3 blocksLit = sodium*pool + pin * min(1.,street*3.4) * 2.35;
  glow = mix(glow, sfLandA * (blocksLit + vec3(.004,.003,.002) * urban + glow*.055), mapped);
  // Broken reflections of lights along populated shores. No extra reflection pass.
  if (sfLandA < 1.) {
    vec2 view = (grid - cameraPosition.xz) / max(sfDist,1.);
    #ifdef AL_MOON
    // A short, rough reflection of the nearest populated shore. Sample in
    // world space so highlights follow the waves rather than the camera yaw.
    float reach = min(sfShoreDistance + 180., 1100.);
    vec2 ray = reflect(normalize(vSfWorld - cameraPosition), sfWaterN).xz;
    vec2 bank = grid + ray * reach;
    float district = textureLod(uDistricts, bank / 128000. + .5, 0.).r;
    vec2 lights = textureLod(uLamps, bank / 3620., clamp(1. + sfDist * .00042, 1., 4.)).rg;
    float grazing = smoothstep(.48, .995, dot(view, view));
    float shore = 1. - smoothstep(75., 950., sfShoreDistance);
    vec3 tint = vec3(.94,.39,.13) * lights.r + vec3(.45,.64,.95) * lights.g;
    glow += tint * district * (1.-sfLandA) * grazing * shore * .68;
    #else
    float coast = texture2D(uDistricts, (grid + view * 680.) / 128000. + .5).r;
    float angle = atan(view.y,view.x);
    float ripple = sfWaterN.x*21. + sfWaterN.z*17.;
    float streak = sin(angle * 311. + ripple) * .5+.5;
    streak *= .74 + .26*sin(angle * 61. + ripple*.24);
    glow += vec3(.61,.25,.081) * coast * (1.-sfLandA) * pow(streak, 9.) * (.13+abs(sfWaterN.z)*3.);
    #endif
  }
  totalEmissiveRadiance += glow * uNight;
`;
