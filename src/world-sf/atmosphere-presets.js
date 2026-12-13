// AeroLab research. Static art direction, independent of the simulation clock.
// Elevation and azimuth are degrees. Tint is an sRGB filter on incident sunlight.
import { Color } from 'three';

const presets = {
  golden: { sunEl: 7, sunAz: 284, haze: 0.72, exposure: 1.14, envI: 1.02, sunPower: 1.22, sunTint: 'fff1df' },
  twilight: { sunEl: 3, sunAz: 293, haze: 1.04, exposure: 1.09, envI: 1.06, sunPower: 0.34, sunTint: 'ffc8a8' },
  ember: { sunEl: 3, sunAz: 297, haze: 0.8, exposure: 1.14, envI: 1.03, sunPower: 1.36, sunTint: 'ffdfcc' },
  // At night the directional source represents moonlight.
  night: { sunEl: 17, sunAz: 316, haze: 0.96, exposure: 1.09, envI: 0.86, sunPower: 0.135, sunTint: '82acff' },
  daylight: { sunEl: 42, sunAz: 215, haze: 0.65, exposure: 1.08, envI: 1.04, sunPower: 1.06, sunTint: 'fffaf5' },
  sunrise: { sunEl: 7, sunAz: 68, haze: 1.15, exposure: 1.24, envI: 1.15, sunPower: 1.22, sunTint: 'fff1e1' },
  sunset: { sunEl: 5, sunAz: 300, haze: 0.92, exposure: 1.25, envI: 1.18, sunPower: 1.32, sunTint: 'ffe6d4' },
};

/** A null result leaves the original environment and its tuning parameters in control. */
export function atmospherePreset(params) {
  const name = params.get('atmosphere');
  if (!Object.hasOwn(presets, name)) return null;
  const preset = presets[name];
  function value(key, min, max) {
    const raw = params.get(key)?.trim();
    const n = Number(raw);
    return raw && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : preset[key];
  }
  const hex = params.get('sunTint');
  const tint = /^[0-9a-f]{6}$/i.test(hex) && hex !== '000000' ? hex : preset.sunTint;
  const filter = new Color('#' + tint).multiplyScalar(value('sunPower', 0.1, 3)).toArray();
  return { name, filter, sunEl: value('sunEl', 2, 85), sunAz: value('sunAz', 0, 360),
    haze: value('haze', 0, 3), exposure: value('exposure', 0.25, 2), envI: value('envI', 0, 2) };
}
