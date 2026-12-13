// DPR alone does not bound the cost of large laptop windows. Keep the HUD
// and instrument canvases at their native sizes and scale only the 3D buffer.
export function pixelLimits(q, width, height, dpr, pinned = null) {
  if (pinned != null) return { min: pinned, max: pinned };
  const pixels = Math.max(1, width * height);
  const cap = q.pixelBudget ? Math.sqrt(q.pixelBudget / pixels) : Infinity;
  const max = Math.min(dpr, q.pixelRatioMax, cap);
  return { max, min: Math.min(max, Math.max(q.pixelRatioMin ?? (q.pixelBudget ? .55 : .6), max * .6)) };
}

// One sample per second of active flight. Each preset/viewport gets a fresh
// judge, so a CPU-bound scene cannot permanently pin a different profile.
export function createResolutionController({ min, max }, nightBudget) {
  let smooth = 0, slow = 0, sinceDrop = 99, before = 0, floorSecs = 0, frames = 0, cooldown = 0;
  return {
    sample(ratio, fps, span, cpuMs, target, hitch) {
      if (max === min || !(target > 0)) return ratio;
      cooldown = Math.max(0, cooldown - span);
      sinceDrop += span;
      // Reserve detail once 30 fps is sustainable on the economical night
      // presets. Allow a trial reduction after repeated slow windows even
      // when WebGL backpressure shows up as time on the main thread.
      const low = fps < (nightBudget ? Math.min(33, target * .9) : target * .83);
      slow = low ? slow + span : 0;
      const trial = nightBudget && slow >= 3 && fps >= 12;
      if (hitch && !trial) { smooth = 0; return ratio; }
      if (before && ratio <= min + 1e-6) {
        floorSecs += span;
        frames += fps * span;
        if (floorSecs >= (nightBudget ? 10 : 20)) {
          const helped = frames / floorSecs >= before * 1.15;
          before = frames = floorSecs = 0;
          if (!helped) {
            cooldown = nightBudget ? 45 : Infinity;
            smooth = slow = 0;
            return max;
          }
        }
      } else { floorSecs = frames = 0; }
      if (!cooldown && low && (cpuMs < 500 / target || trial) && ratio > min) {
        if (ratio >= max - 1e-6 && !before) before = fps;
        smooth = sinceDrop = 0;
        return Math.max(min, ratio - (nightBudget ? .1 : .15));
      }
      if (fps > target * .975 && ratio < max) {
        smooth += span;
        if (smooth > 8 && sinceDrop > 20) {
          smooth = 0;
          const next = Math.min(max, ratio + .1);
          if (next === max) before = 0;
          return next;
        }
      } else smooth = 0;
      return ratio;
    },
    get status() { return { fpsBeforeDrop: before, floorSecs, dropsOff: cooldown > 0 }; },
  };
}
