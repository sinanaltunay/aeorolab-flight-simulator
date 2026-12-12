# Integration Preview 0.1 on the 8 GB Apple M1

For Antigravity. Use a separate worktree, localhost origin and browser profile. Leave the Cockpit 2.0 checkout, its server, profiles and branches in place. This build uses the Foundation cockpit. [Cloud results and limitations](AEROLAB_INTEGRATION_PREVIEW.md) · [Controller calibration](AEROLAB_HARDWARE_CHECKLIST.md)

## Isolated setup

Run this block from an existing clone with the installed official pack. Use Node 24. If the current checkout has no pack, set `PACK` to the absolute path of the existing `assets` directory first. Check that 5197 is unused. If 5197 is in use, choose an unused port and replace 5197 in the commands and links. Leave other servers running.

```sh
(
  set -eu
  repo="$(git rev-parse --show-toplevel)"
  pack="$(cd "${PACK:-$repo/assets}" && pwd -P)"
  test -f "$pack/aircraft/a320neo/a320neo_cockpit.glb"
  test -f "$pack/ist/terrain/index.json"
  test -f "$pack/sf/terrain/index.json"
  target="$(dirname "$repo")/aerolab-preview-0-1"
  test ! -e "$target"
  if lsof -nP -iTCP:5197 -sTCP:LISTEN; then exit 1; fi
  git -C "$repo" fetch --no-tags --no-write-fetch-head origin \
    refs/heads/integration/preview-0-1:refs/remotes/origin/integration/preview-0-1
  git -C "$repo" worktree add --detach "$target" refs/remotes/origin/integration/preview-0-1
  cd "$target"
  git log -1 --oneline
  test ! -e assets
  ln -s "$pack" assets
  npm ci --no-audit --no-fund
  node tools/serve.mjs 5197
)
```

Compare the printed revision with the draft PR head. The top-level `assets` symlink lets the server read the same pack without a copy. Treat it as read-only. A symlink can appear as an untracked file despite the directory ignore rule. Never stage the link, run asset generators, install a pack over it or remove files through it. No live-site fallback is needed. Keep the terminal open. Stop **only this server** with Ctrl+C. For cleanup, unlink only the verified symlink in the preview (`test -L assets && unlink assets` there), inspect its status and use `git worktree remove <preview-path>` from the original checkout if clean. Do not force removal.

For a production comparison, from the detached preview use a fresh output path on the same disk and serve it on 5197 after stopping the preview development server.

```sh
out="$(mktemp -d "${TMPDIR:-/tmp}/aerolab-preview.XXXXXX")"
node tools/deploy/build_dist.mjs --out "$out" && node tools/serve.mjs 5197 --root "$out"
```

The pack should reside on the same filesystem as the output for hard links. A cross-device build can copy files. Skip this optional packaging step if space is limited.

## Exact test links

Use [Istanbul](http://localhost:5197/?map=ist&telemetry=0), [San Francisco](http://localhost:5197/?map=sf&telemetry=0) and [Ankara synthetic prototype](http://localhost:5197/?map=ank&telemetry=0) to check selection. The links below use medium quality, normal pacing, dynamic resolution and local diagnostics. Original omits the atmosphere parameter. Start each case in a fresh tab and close the previous one.

| Start | Original | Daylight | Sunrise | Sunset |
| --- | --- | --- | --- | --- |
| Istanbul 35L | [Original](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=LTFM-35L&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=LTFM-35L&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=LTFM-35L&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=LTFM-35L&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| 35R mission | [Original](http://localhost:5197/?map=ist&mission=ist-ltfm-inis&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ist&mission=ist-ltfm-inis&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ist&mission=ist-ltfm-inis&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ist&mission=ist-ltfm-inis&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| Old City | [Original](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=IST-AIR-KIZKULESI&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=IST-AIR-KIZKULESI&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=IST-AIR-KIZKULESI&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ist&aircraft=a320neo&spawn=IST-AIR-KIZKULESI&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| San Francisco 28R | [Original](http://localhost:5197/?map=sf&aircraft=a320neo&spawn=KSFO-28R&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=sf&aircraft=a320neo&spawn=KSFO-28R&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=sf&aircraft=a320neo&spawn=KSFO-28R&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=sf&aircraft=a320neo&spawn=KSFO-28R&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| 28R mission | [Original](http://localhost:5197/?map=sf&mission=sfo-28r&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=sf&mission=sfo-28r&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=sf&mission=sfo-28r&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=sf&mission=sfo-28r&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| Synthetic 03L | [Original](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| Synthetic 03L-FINAL | [Original](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L-FINAL&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L-FINAL&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L-FINAL&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-03L-FINAL&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| Synthetic 21R | [Original](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |
| Synthetic 21R-FINAL | [Original](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R-FINAL&quality=medium&diagnostics=1&telemetry=0) | [Daylight](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R-FINAL&quality=medium&diagnostics=1&telemetry=0&atmosphere=daylight) | [Sunrise](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R-FINAL&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunrise) | [Sunset](http://localhost:5197/?map=ank&aircraft=a320neo&spawn=LTAC-21R-FINAL&quality=medium&diagnostics=1&telemetry=0&atmosphere=sunset) |

## Browser comparison and sustained measurements

1. Record macOS, browser builds, power source, Low Power Mode, display refresh, zoom, CSS viewport, display scale, assist state, other workloads and memory pressure. Use the same viewport (e.g. 1440 × 900 when available) and 100% zoom. Keep the other development server idle. Test Safari and Chrome separately, with hardware acceleration enabled. Record the actual canvas size and DPR from the overlay.
2. Visit every start in the table. Log cold launch time to playable, whether all terrain and aircraft appear, initial cockpit stall, display clarity, WebGL warnings and failed or cancelled URLs. Different ports isolate local storage. Recreate the owner's F710 D-mode bindings on this origin if needed. Do not reset the other checkout's control profile.
3. For Old City compare original and sunset in alternating order over at least three pairs per browser. Use identical camera, heading, altitude and settings. Include a settled ground baseline at 35L. Wait 60 s before each 120 s flight sample where practical. For short missions start the measurement at launch and stop at touchdown or go-around. Repeat a slow case with `&pr=1` on both URLs to separate resolution scaling. Keep cold and warm observations separate.
4. Use the diagnostics overlay for current/average FPS, last frame interval, draw calls, triangles, canvas size, shadows and estimated WebGL allocations. A screenshot gives one interval. To measure a full window, record a Chrome Performance trace or Safari Web Inspector Timelines recording with rendering frames. Alternatively run the optional snippet below in the preview console after launch. Keep the simulator focused and unpaused. Record median, p95, p99 and stalls over 100 ms. Discard any run with a hidden tab or a scene change.
5. Fly a 15–20 minute streaming circuit in Istanbul and repeat an approach. In Activity Monitor → Memory record the pressure graph color, swap used, and browser renderer/GPU process memory at launch, after warmup, after each view change and at the end. Track sustained growth, tab reloads, missing imagery and context loss. JS heap and WebGL estimates do not measure free unified memory. Record missing counters as unavailable.
6. Flag obscured runway cues, broken instruments, lost input or a context loss immediately. Provisional comparison gates from the research report are ≤5% median and ≤10% p95 frame-time increases, and ≤5% persistent increase in WebGL estimates at the same resolution. Log outliers even if the median passes. Hardware results remain pending.

The optional console sampler measures scene draw intervals with browser time. It restores the callback after 120 seconds or when `stopPreviewSample()` is called. Do not use it alongside another draw hook. It does not measure GPU time.

```js
(() => {
  const scene = window.__game.world.environment.dome.parent
  const previous = scene.onAfterRender, samples = []
  let last, timer
  function collect(...args) {
    previous.apply(this, args)
    const now = performance.now()
    if (last !== undefined) samples.push(now - last)
    last = now
  }
  if (window.stopPreviewSample) throw Error('A preview sample is already active')
  window.stopPreviewSample = () => {
    clearTimeout(timer)
    if (scene.onAfterRender === collect) scene.onAfterRender = previous
    delete window.stopPreviewSample
    if (!samples.length) return console.warn('No draw intervals')
    samples.sort((a, b) => a - b)
    const p = q => samples[Math.ceil(samples.length * q) - 1]
    const seconds = samples.reduce((a, b) => a + b, 0) / 1000
    console.table({ seconds, fps: samples.length / seconds, medianMs: p(.5),
      p95Ms: p(.95), p99Ms: p(.99), over100ms: samples.filter(t => t > 100).length })
  }
  scene.onAfterRender = collect
  timer = setTimeout(window.stopPreviewSample, 120000)
})()
```

## Manual simulator checks

- [ ] Verify left/right roll, pitch, yaw, throttle and brakes at rest using keyboard and calibrated F710. Check pause, help, reset and view toggles. Start with 35L, then 28R. Use the normal simulation aids and record their state.
- [ ] Compare exterior and cockpit with **T**. Check both PFDs, both NDs, EWD, SD and ISIS for motion, clipping, glare and contrast. Look across the panel. The initial view does not expose every screen.
- [ ] Test a manual departure. Check flap response (F/V), throttle change (X/Z), brake release (B), centerline control (Q/E), rotation and climb response (S/W), roll (A/D) and gear indication (G). Observe terrain uploads and shadow changes. Record stalls on the first cockpit switch and after returning outside.
- [ ] Launch the 35R and 28R landing briefings with **Başla**. Check configuration, centerline visibility, threshold identification, instruments and approach cues. Fly the final manually. Record flare, touchdown, rollout and debrief, or log a go-around. Verify R restarts and Tab exits. Keep human outcomes separate from scripted tests.
- [ ] Try both directions at LTAC, including both 8 km finals. Report when the strip first becomes identifiable in each view. Expect a synthetic field with illustrative paint, no validated ILS or runway lighting, and no mission score. Remain near the strip. This scenery has no operational navigation validity.

For each issue attach the URL, browser, test order, screenshot or short trace, console/network details and reproduction steps. Send results to the preview review separately from Cockpit 2.0.
