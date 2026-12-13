// Presentation only. Never write back to the aircraft's systems or infer
// takeoff from the thrust levers. Geometry is shared with the approach logic.
import { approachGeometry, runwayEnds } from '../flight/fixedwing-autopilot.js';
import { DEG, FT } from '../flight/fixedwing-util.js';

function onFinal(f, world, geometry) {
  if (!(f.agl < 1000 * FT) || f.verticalSpeed > 1) return false;
  const { x, z } = f.position;
  for (const end of runwayEnds(world.runways)) {
    if (!end.landing || Math.cos(f.heading * DEG - end.course) < Math.cos(20 * DEG)) continue;
    const g = approachGeometry(end, x, z, geometry);
    // A tapering final corridor, extending through the threshold to the aim point.
    if (g.along >= 0 && g.distThreshold <= 9000 &&
        Math.abs(g.lateral) <= end.width + .09 * g.along) return true;
  }
  return false;
}

export function createLandingLights() {
  let phase, previousGear, manual, on;
  const geometry = {};
  const demanded = p => p === 'runway' || p === 'final';
  function reset() {
    phase = previousGear = undefined;
    manual = on = false;
  }
  reset();
  return {
    reset,
    get on() { return on; },
    get overridden() { return !manual && on !== demanded(phase); },
    toggle() { on = !on; return on; },
    update(f, world, mode) {
      const wasManual = manual;
      manual = mode === 'manual';
      let next = phase;
      if (f.onGround) {
        next = world.isOnRunway(f.position.x, f.position.z) ? 'runway' : 'taxi';
      } else if (previousGear > .01 && f.gear <= .01) {
        next = 'retracted';
      } else if (phase !== 'final' && (phase !== 'retracted' || f.gear > .01) && onFinal(f, world, geometry)) {
        next = 'final';
      } else if (f.agl > 1100 * FT && (phase === 'retracted' || phase === 'final')) {
        next = 'airborne';
      }
      previousGear = f.gear;
      // React to edges only. A descent through the threshold, flare, bounce
      // and rollout are one continuous demand, even after a manual toggle.
      const demandChanged = demanded(next) !== demanded(phase);
      const retracted = next === 'retracted' && next !== phase;
      phase = next;
      if (!manual && (wasManual || demandChanged || retracted)) on = demanded(phase);
      return on;
    },
  };
}
