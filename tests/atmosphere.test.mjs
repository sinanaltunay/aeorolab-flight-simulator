// AeroLab atmosphere research. Exercise the CPU model and generated shaders without a browser.
import assert from 'node:assert/strict';
import { ShaderChunk, Vector3 } from 'three';
import { atmospherePreset } from '../src/world-sf/atmosphere-presets.js';
import { ATMO, sunTransmittance, createSkyLUT, patchAerialPerspective } from '../src/world-sf/environment-atmosphere.js';

const parse = query => atmospherePreset(new URLSearchParams(query));
for (const value of ['', 'classic', 'constructor', '__proto__', 'midnight']) {
  assert.equal(parse('atmosphere=' + value + '&sunTint=aa0000&sunPower=2'), null);
}
assert.equal(parse('sunEl=42&haze=1&sunPower=2'), null);
const daylight = parse('atmosphere=daylight');
assert.deepEqual(parse('atmosphere=daylight&haze=&exposure=NaN&sunPower=Infinity&sunTint=000000&sunAz=abc'), daylight);
assert.deepEqual(parse('atmosphere=daylight&sunTint=ff0000&sunPower=2').filter, [2, 0, 0]);
assert.deepEqual(parse('atmosphere=daylight&sunTint=nothex').filter, daylight.filter);
assert.ok(Math.abs(parse('atmosphere=daylight&sunTint=808080&sunPower=1').filter[0] - 0.21586) < 1e-5);
const limited = parse('atmosphere=sunset&haze=99&sunEl=-4&sunAz=500&exposure=-1&sunPower=1e9&envI=-2');
assert.deepEqual([limited.haze, limited.sunEl, limited.sunAz, limited.exposure, limited.filter[0], limited.envI], [3, 2, 360, 0.25, 3, 0]);
assert.deepEqual(sunTransmittance(30, Math.sin(20 * Math.PI / 180)).map(x => +(x * 3.4).toFixed(6)), [2.778669, 2.204669, 1.516519]);

// Compare both 12-sample sunlight integrators at identical haze against a dense
// uniform midpoint reference. This checks quadrature only, not physical accuracy.
function uniform(mu, haze, count) {
  const A = ATMO, radius = A.Rg + 30;
  const step = (Math.sqrt(A.Rt ** 2 - radius ** 2 * (1 - mu ** 2)) - radius * mu) / count;
  const depth = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    const d = step * (i + 0.5), h = Math.sqrt(radius ** 2 + d ** 2 + 2 * radius * mu * d) - A.Rg;
    const aerosol = A.betaMe * Math.exp(-h / A.HM) + A.betaHe * haze * Math.exp(-h / A.HH);
    const ozone = Math.max(0, 1 - Math.abs(h - 25000) / 15000);
    for (let k = 0; k < 3; k++) depth[k] += step * (A.betaR[k] * Math.exp(-h / A.HR) + aerosol + A.betaO[k] * ozone);
  }
  return depth.map(d => Math.exp(-d));
}

for (const name of ['daylight', 'sunrise', 'sunset']) {
  const p = parse('atmosphere=' + name), mu = Math.sin(p.sunEl * Math.PI / 180);
  const reference = uniform(mu, p.haze, 8192);
  const error = rgb => Math.max(...rgb.map((x, i) => Math.abs(x - reference[i])));
  const before = error(uniform(mu, p.haze, 12)), after = error(sunTransmittance(30, mu, 12, p.haze));
  console.log(name, '12-step max absolute error', before.toFixed(6), '→', after.toFixed(6));
  assert.ok(after < before && after < 0.01);
  const rgb = sunTransmittance(30, mu, 64, p.haze);
  assert.ok(error(rgb) < 0.0005);
  assert.ok(rgb.every((c, i) => c > 0 && c < sunTransmittance(30, mu, 64, 0)[i]));
}

const fake = { xr: { enabled: false }, getRenderTarget: () => null, setRenderTarget() {},
  render(scene) { this.mat = scene.children[0].material; } };
createSkyLUT(fake, daylight.filter).render();
assert.equal(fake.mat.defines.AEROLAB_SKY, 1);
assert.deepEqual(fake.mat.uniforms.uSolarFilter.value.toArray(), daylight.filter);
createSkyLUT(fake).render();
assert.equal(fake.mat.defines.AEROLAB_SKY, undefined);
const env = { sunDir: new Vector3(0, 1, 0), sunColor: [1, 1, 1], ambient: [0.1, 0.1, 0.1] };
patchAerialPerspective({ ...env, upperSun: [2, 2, 2] });
assert.match(ShaderChunk.fog_pars_fragment, /vec3 airSun = mix/);
patchAerialPerspective(env);
assert.doesNotMatch(ShaderChunk.fog_pars_fragment, /airSun/);
console.log('PASS atmosphere opt-in, overrides, scattering accuracy, original shader path');
