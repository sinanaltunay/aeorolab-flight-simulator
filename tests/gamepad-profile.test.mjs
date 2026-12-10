// Synthetic Gamepad API snapshots through the real input path. No HID/OS compatibility is implied.
import assert from 'node:assert/strict';
import { createInput } from '../src/flight/input.js';
import { gamepadProfile } from '../src/flight/gamepad-profile.js';

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) } });
const pad = { id: 'fixture', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => [pad] });
const input = createInput(null);
const tick = () => input.update(1 / 30);
const press = (i, down) => { pad.buttons[i] = { pressed: down, value: Number(down) }; tick(); };
let gear = 0;
input.on('gear', () => gear++);
pad.axes[0] = 1;
press(12, true); tick();
assert.equal(input.state.roll, 1);
assert.equal(gear, 1);
press(12, false);
press(7, true);
assert.ok(input.state.throttle > 0);
press(7, false);

pad.mapping = '';
tick();
assert.equal(input.state.roll, 0);
press(12, true);
assert.equal(gear, 1);
const raw = gamepadProfile(pad);
raw.axes.pitch = { index: 2, center: 0.1, inverted: true, deadzone: 0.2, sensitivity: 0.5 };
raw.buttons.gear = 1;
raw.triggers.brake = { index: 3, inverted: true };
input.setPadEditing(true);
assert.ok(input.configurePad(pad, raw));
pad.axes[2] = 1;
pad.axes[3] = 1;
press(1, true);
assert.equal(input.state.pitch, 0);
input.setPadEditing(false);
tick();
assert.equal(gear, 1); // held during calibration
assert.equal(input.state.pitch, -0.5);
assert.equal(input.state.brake, 0);
pad.axes[2] = 0.15;
pad.axes[3] = -1;
press(1, false); press(1, true);
assert.equal(input.state.pitch, 0);
assert.equal(input.state.brake, 1);
assert.equal(gear, 2);
pad.connected = false; tick();
assert.equal(input.gamepadConnected, false);
assert.equal(input.state.brake, 0);
pad.connected = true; tick();
assert.deepEqual(input.padProfile, raw);
pad.mapping = 'standard'; tick();
assert.equal(input.padProfile.buttons.gear, 12);
assert.equal(input.padProfile.axes.pitch.inverted, false);
console.log('PASS  standard and raw mappings, calibration, analog triggers, action edges, reconnect and per-layout persistence');
