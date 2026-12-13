// Calibration is local to the browser and the layout it exposes. An unmapped HID device starts unassigned.
export const AXIS_DEFAULTS = { roll: 0, pitch: 1, yaw: 2, throttle: 3 };
export const BUTTON_DEFAULTS = {
  brake: 0, flapsDown: 1, flapsUp: 2, camera: 3, yawLeft: 4, yawRight: 5, throttleDown: 6, throttleUp: 7,
  landingLights: -1,
  reset: 8, pause: 9, reverser: 10, view: 11, gear: 12, speedbrake: 13, autopilot: 14, hud: 15, help: 16,
};
export const TRIGGER_ACTIONS = ['throttleUp', 'throttleDown', 'brake'];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const bounded = (n, lo, hi, fallback) => Number.isFinite(n) ? clamp(n, lo, hi) : fallback;
function binding(n, count, fallback) {
  const index = Number.isInteger(n) ? n : fallback;
  return index >= 0 && index < count ? index : -1;
}

export function profileKey(pad) {
  return 'aerolab.pad.v1.' + JSON.stringify([pad.id, pad.mapping, pad.axes.length, pad.buttons.length]);
}

export function gamepadProfile(pad, saved = null) {
  const standard = pad.mapping === 'standard';
  const axes = {}, buttons = {};
  for (const [action, index] of Object.entries(AXIS_DEFAULTS)) {
    const config = saved?.axes?.[action];
    axes[action] = {
      index: binding(config?.index, pad.axes.length, standard ? index : -1),
      center: bounded(config?.center, -0.95, 0.95, 0),
      deadzone: bounded(config?.deadzone, 0, 0.8, 0.12),
      sensitivity: bounded(config?.sensitivity, 0.25, 2, 1),
      inverted: config?.inverted === true,
    };
  }
  for (const [action, index] of Object.entries(BUTTON_DEFAULTS)) {
    buttons[action] = binding(saved?.buttons?.[action], pad.buttons.length, standard ? index : -1);
  }
  // An old or hand-edited profile must never fire a second action.
  if (buttons.landingLights >= 0 && Object.keys(buttons).some(k =>
    k !== 'landingLights' && buttons[k] === buttons.landingLights)) buttons.landingLights = -1;
  const triggers = {};
  for (const action of TRIGGER_ACTIONS) {
    const trigger = saved?.triggers?.[action];
    const index = binding(trigger?.index, pad.axes.length, -1);
    if (index >= 0) triggers[action] = { index, inverted: trigger.inverted === true };
  }
  return { axes, buttons, triggers };
}

export function loadGamepadProfile(pad) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(profileKey(pad))); } catch { /* optional storage */ }
  return gamepadProfile(pad, saved);
}

export function axisInput(pad, config) {
  const raw = pad.axes[config.index];
  if (!Number.isFinite(raw)) return 0;
  const d = raw - config.center;
  const travel = d < 0 ? 1 + config.center : 1 - config.center;
  const x = clamp((Math.abs(d / travel) - config.deadzone) / (1 - config.deadzone), 0, 1);
  const response = Math.min(1, config.sensitivity * (0.35 * x + 0.65 * x * x * x));
  return (config.inverted ? -1 : 1) * Math.sign(d) * response;
}

// Some raw layouts expose independent triggers as signed axes with rest at one end.
export function analogButton(pad, profile, action) {
  const trigger = profile.triggers[action];
  if (trigger) {
    const raw = pad.axes[trigger.index];
    return Number.isFinite(raw) ? clamp((1 + (trigger.inverted ? -raw : raw)) / 2, 0, 1) : 0;
  }
  const button = pad.buttons[profile.buttons[action]];
  return button?.value || Number(!!button?.pressed);
}
