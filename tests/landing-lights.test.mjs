import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createRig } from '../src/aircraft/a320neo/model.js';
import { createLandingLights } from '../src/app/landing-lights.js';
import { buildSpawns } from '../src/app/spawns.js';
import { createInput } from '../src/flight/input.js';
import { gamepadProfile } from '../src/flight/gamepad-profile.js';

const runways = JSON.parse(readFileSync('data/sf/runways.json'));
const start = buildSpawns(runways).find(s => s.id === 'AIR-SHORT-FINAL');
const world = { runways, isOnRunway: (x, z) => x === 1 && z === 2 };
const taxi = { onGround: true, gear: 1, position: { x: 0, z: 0 } };
const runway = { ...taxi, position: { x: 1, z: 2 } };
const climb = { ...runway, onGround: false, verticalSpeed: 12, agl: 50 };
const final = { position: start, onGround: false, agl: 200, heading: start.heading * 180 / Math.PI,
  verticalSpeed: -3, gear: 1 };
const lamps = createLandingLights();
const tick = (f, mode = 'auto') => lamps.update(Object.freeze(f), world, mode);
assert.equal(tick({ ...taxi, throttle: 1 }), false);
assert.equal(tick({ ...runway, throttle: 0 }), true);
assert.equal(tick({ ...runway, throttle: 1 }), true);
assert.equal(tick(climb), true);
assert.equal(tick({ ...climb, gear: .35, gearHandleDown: false }), true);
assert.equal(tick({ ...climb, gear: 0 }), false);
assert.equal(tick({ ...climb, gear: 0, agl: 600 }), false);
assert.equal(tick({ ...final, agl: 304.8 }), false);
assert.equal(tick({ ...final, heading: final.heading + 90 }), false);
assert.equal(tick({ ...final, position: { x: start.x, z: start.z + 1200 } }), false);
assert.equal(tick({ ...final, verticalSpeed: 5 }), false);
assert.equal(tick({ ...final, agl: 304.79 }), true);
assert.equal(tick({ ...final, agl: 305 }), true); // no chatter
assert.equal(tick(runway), true);
assert.equal(tick(taxi), false);
assert.equal(tick(runway), true);
assert.equal(tick(taxi), false); // rejected takeoff
lamps.reset();
assert.equal(tick(final), true);
assert.equal(lamps.toggle(), false);
assert.ok(lamps.overridden);
for (const f of [final, runway, { ...climb, agl: 1 }, runway, taxi]) assert.equal(tick(f), false);
assert.ok(!lamps.overridden);
assert.equal(lamps.toggle(), true);
assert.equal(tick(taxi), true);
assert.equal(tick(runway), true);
assert.equal(tick({ ...climb, gear: 0 }), false);
assert.equal(lamps.toggle(), true);
assert.equal(tick({ ...climb, gear: 0 }), true); // override with gear stowed
lamps.reset();
assert.equal(tick(runway, 'manual'), false);
assert.equal(lamps.toggle(), true);
for (const f of [climb, { ...climb, gear: 0 }, final, runway, taxi]) assert.equal(tick(f, 'manual'), true);
assert.equal(tick(taxi), false); // explicit return to auto
assert.equal(tick(runway), true);
assert.equal(tick(runway, 'manual'), true); // no flash on mode change
assert.equal(lamps.toggle(), false);
assert.equal(tick(runway), true);

// Exercise the actual A320 rig with only the eye and wing-lamp anchors.
// Canvas drawing is irrelevant here. A shadowless cone behind the flight
// deck lights the instrument panel even if its dedicated fill is unchanged.
const paint = { fillRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {},
  createRadialGradient: () => ({ addColorStop() {} }) };
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
const root = new THREE.Group();
for (const [name, x, y, z] of [['eye_pilot', -.53, .66, -14.06], ['light_landing_L', -3, -1.16, -1.45], ['light_landing_R', 3, -1.16, -1.45]]) {
  const anchor = new THREE.Object3D();
  anchor.name = name;
  anchor.position.set(x, y, z);
  root.add(anchor);
}
const rig = createRig(root);
delete globalThis.document;
const beam = rig.object.getObjectByName('landing_spot');
assert.equal(beam.castShadow, false);
assert.ok(beam.position.z < rig.eye.pilot.z - 3);
assert.ok(beam.target.position.z < beam.position.z && beam.target.position.y < beam.position.y);
for (const landing of [true, false, true]) {
  rig.update(.016, { lights: { landing }, gear: 0, engines: [] });
  assert.equal(beam.intensity > 0, landing);
  assert.ok(beam.visible);
}

// Synthetic keyboard & Gamepad API snapshots only.
const h = {}, events = [];
const input = createInput({ addEventListener(k, cb) { h[k] = cb; } });
for (const name of ['landingLights', 'gear', 'lights', 'speedbrake']) input.on(name, () => events.push(name));
function key(code, altKey = false, extra = {}) {
  const e = { code, altKey, ...extra, preventDefault() {} };
  h.keydown(e); h.keydown({ ...e, repeat: true }); h.keyup(e);
}
input.setLandingKey('Alt+KeyL');
key('KeyL'); key('KeyL', true); key('KeyL', true, { shiftKey: true });
input.setLandingKey('Alt+KeyK');
key('KeyK', true); key('KeyK');
input.setLandingKey('F2'); key('F2');
input.setLandingKey('none'); key('F2');
input.setLandingKey('KeyG'); key('KeyG');
assert.deepEqual(events, ['lights', 'landingLights', 'landingLights', 'landingLights', 'speedbrake', 'landingLights', 'gear']);
const pad = { index: 0, id: 'fixture', mapping: 'standard', axes: [], connected: true,
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
assert.equal(gamepadProfile(pad).buttons.landingLights, -1);
const conflict = gamepadProfile(pad, { buttons: { landingLights: 12 } });
assert.equal(conflict.buttons.gear, 12);
assert.equal(conflict.buttons.landingLights, -1);
pad.mapping = '';
Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => [pad] });
const poll = () => input.update(1 / 30);
poll();
input.configurePad(pad, { buttons: { gear: 1, landingLights: 4 } });
events.length = 0;
pad.buttons[4].pressed = true; poll(); poll();
pad.buttons[4].pressed = false; poll();
pad.buttons[1].pressed = true; poll();
assert.deepEqual(events, ['landingLights', 'gear']);
console.log('PASS landing light transitions, KSFO final, manual override, keyboard and synthetic gamepad edges');
