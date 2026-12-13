# Visual Leap 1.1 — San Francisco Bay

Run `node tools/serve.mjs 3041` with the existing local release pack or use the separate preview launcher. Choose **Atmosfer** in the simulator menu. **Klasik** restores the original rendering path. The other existing presets retain their URL names, including `sunset` for the earlier research version.

## Run the GitHub preview on macOS

Use Node.js 22 or 24 and the existing release pack in `~/Developer/aeorolab-flight-simulator/assets`. Run this once in Terminal. The detached worktree leaves the current cockpit checkout in place. Only the new worktree gets an npm install. The asset link reads the same files as the cockpit checkout, so keep asset generators and cleanup commands away from that link.

```sh
(
  set -e
  repo="$HOME/Developer/aeorolab-flight-simulator"
  preview="$HOME/Developer/aeorolab-visual-leap-1-0"
  test -f "$repo/assets/aircraft/a320neo/a320neo.glb"
  test -f "$repo/assets/sf/terrain/index.json"
  git -C "$repo" fetch --no-tags --no-write-fetch-head origin refs/heads/feat/visual-leap-1-0:refs/remotes/origin/feat/visual-leap-1-0
  git -C "$repo" worktree add --detach "$preview" origin/feat/visual-leap-1-0
  cd "$preview"
  ln -s "$repo/assets" assets
  npm ci --omit=dev --prefer-offline --no-audit --no-fund
  node tools/qa/visual/gallery.mjs docs/screenshots/visual-leap-1-0 review.html
  node tools/serve.mjs 3041
)
```

Open [the comparison viewer](http://127.0.0.1:3041/review.html) and choose **Fly now**. The gallery uses the [committed captures and measurements](screenshots/visual-leap-1-0/). The flight uses local scenery. The `dev` npm script enables remote asset fetching, so use the plain server command above.

Press Control+C to stop. For later launches, run `cd ~/Developer/aeorolab-visual-leap-1-0 && node tools/serve.mjs 3041`.

## Visual Leap 1.1 night check

For an existing detached preview, stop its server and run the commands below after fetching the 1.1 checkpoint. The worktree keeps its existing scenery link and installed packages. These commands leave the cockpit checkout on its current branch.

```sh
(
  set -e
  cd "$HOME/Developer/aeorolab-visual-leap-1-0"
  test "$(git rev-parse --abbrev-ref HEAD)" = HEAD
  git diff --quiet && git diff --cached --quiet || exit 1
  git fetch --no-tags origin refs/heads/feat/visual-leap-1-0
  git switch --detach FETCH_HEAD
  test -f assets/sf/terrain/index.json
  node tools/serve.mjs 3041
)
```

The comparison gallery above contains the original 1.0 stills. Open [28L on the runway](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=KSFO-28L&atmosphere=night&quality=medium&diagnostics=1&telemetry=0) or [28L on short final](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=AIR-SHORT-FINAL&atmosphere=night&quality=medium&diagnostics=1&telemetry=0) for the live scene.

### Landing lights

In **Ayarlar → Kontroller**, choose **İniş farları → Otomatik** (default) or **Manuel**. **Far tuşu** offers Option/Alt+L (default), Option/Alt+K, F2 or disabled. On fixed-wing aircraft, plain L still operates the other exterior lights. The helicopter retains its existing L shortcut for its combined lamp.

- Automatic mode uses the aircraft position within a runway rectangle, including a runway spawn. Entering any runway on the ground switches the lamps on. Exiting switches them off. A runway crossing counts as an entry because the simulator cannot infer takeoff intent from taxi clearance.
- The lights stay on after liftoff until the landing gear is retracted. Descending or nearly level flight below 1,000 ft AGL on a runway-aligned final turns them on again. The heuristic uses an open landing end within 9 km, heading within 20° and a corridor that narrows toward the touchdown zone. It can miss a steep turn onto very short final. A go-around clears the approach above 1,100 ft AGL or on gear retraction.
- Press the toggle in either mode. In automatic mode another press cancels the override. The next automatic change of demand also clears it. Touchdown itself preserves an override through rollout. Manual mode preserves the switch across flight phases and starts off on a fresh flight. Mode and key preferences persist in this browser.
- For F710 D-mode, press a button to wake the pad, then open **Ayarlar → Oyun kolu → Tanılama ve kalibrasyon**. Under **Düğme işlevi** select **İniş farları** and under **Fiziksel girdi** select an unused button. The default is unassigned. If all buttons are occupied, intentionally clear one first. Verify one toggle per press and confirm that gear, brakes, throttle and view still work.
- The A320 uses its existing forward spotlight with no shadow map or volumetric beam. Its switch is separate from taxi lamps, lever position and cockpit fill. Other aircraft retain their existing mount geometry, including stowage limits on gear-mounted lamps.

### Graphics and Mac verification

A URL quality selection now applies to the whole visit, including the settings panel, HUD and mute events. A deliberate graphics selection takes precedence for the rest of the visit. A fresh deep link reads its own quality again. Graphics memory safeguards can still lower the running profile.

Night uses slightly less sky fill and 25% less directional moonlight. The water shader softens the direct glint and estimates shore reflections using distance to land, wave normals and the local lamp field. These reflections are approximate. No second camera or reflection render target is used.

1. With High saved, open the Medium runway link. Confirm **Orta** and **Gölge kapalı** in diagnostics before and after pressing M, changing HUD mode and adjusting a volume. Check that a deliberate profile change also works.
2. Repeat in Chrome and Safari at the same window size and zoom. Allow streaming to settle, then fly for three minutes. Record the displayed buffer dimensions, DPR, frame intervals, FPS, calls and estimated WebGL memory at 30-second intervals. Check Activity Monitor memory pressure. Ignore paused and parked FPS.
3. At night the Low and Medium buffers are capped at 1.35 and 1.8 million pixels respectively. Medium at a 2520 × 1228 **CSS viewport** with DPR ≥ 1 starts around 1921 × 936. The old diagnostic dimensions were drawing-buffer pixels, so the same numbers need not represent the same window. Omit `pr` for adaptive resolution. A positive `pr` explicitly pins the ratio for comparisons. Medium relaxes distant terrain refinement as resolution drops. High uses one near 1536² shadow map. Ultra retains its existing budget.
4. With the A320 stationary, compare lights on and off from the chase view and flight deck. Verify that the runway brightens, display brightness stays stable and thrust changes alone have no effect. Take off, retract the gear, then test short final, touchdown, taxi exit and a second run with a manual override. Compare the water highlights without changing the view.
5. Confirm sustained performance on the target Mac and physical controller separately. SwiftShader captures and simulated input verify rendering and event handling only.

### Browser evidence

| A320neo at KSFO | Reference | Comparison |
|---|---|---|
| 28L short final, 1152 × 648 | [1.0 night](screenshots/visual-leap-1-0/short-night.jpg) | [1.1 night](screenshots/visual-leap-1-1/short-night.jpg) |
| 28L runway, 768 × 432 | [Manual off](screenshots/visual-leap-1-1/runway-off.jpg) | [Manual on](screenshots/visual-leap-1-1/runway-on.jpg) |
| 28L flight deck, 768 × 432 | [Manual off](screenshots/visual-leap-1-1/cockpit-off.jpg) | [Manual on](screenshots/visual-leap-1-1/cockpit-on.jpg) |

The two final-approach captures share the same aircraft, pose, field of view, Low preset and fixed pixel ratio of 1. In the distant glint rectangle from (730, 330) to (818, 406), mean 8-bit JPEG luma fell from 76.7 to 50.0. The nearer reflection from (720, 465) to (820, 580) shifted from 45.8 to 42.9. These are image comparisons using the top-left origin and exclusive end coordinates. The waves and streaming continue during capture.

The Medium runway pairs use the same camera per pair at idle. From the pilot seat, switching on the light increased mean runway luma from 19.33 to 76.01 in (335, 169)–(445, 194). Panel luma in (249, 248)–(720, 382) stayed at 41.09 and 41.07. The light starts ahead of the nose to prevent illumination through the fuselage. Cockpit fill stayed at 2.5 with all seven displays loaded. Shader program counts held at 46 outside and 54 inside.

The [1.1 software-rendered approach log](screenshots/visual-leap-1-1/short-night.json) records a 14.3 m advance after resuming. The approach and final runway captures recorded zero JavaScript, shader or HTTP status errors. Three aircraft detail requests on approach and two airport prop or aircraft requests on the runway were cancelled. All returned HTTP 200 on separate rechecks. The cause remains open. No human landing or hardware performance estimate follows from these runs.

The production build passed with 73 JavaScript chunks and 50,807 output files (2.93 GB). All 31 test files passed across runs. The first `npm test` stopped on a 5.625 µs LNAV update against a 5 µs limit while SwiftShader was running. An isolated rerun passed 40/40 at 1.231 µs. The remaining 12 test files passed separately. One optional comparison requires both raw `h/` and packed `hz/` heights. The release pack omits `h/`, so that comparison was skipped. Rerun `node tests/landing-lights.test.mjs` and `node tests/night-resolution.test.mjs` for the focused regressions.

The screenshots show modified Gökyüzü scenery and aircraft by Mehmet Eren Dikmen and contributors, with AeroLab lighting changes. See [CC BY-NC 4.0 asset terms](../ASSETS-LICENSE.md) and [data attribution](../NOTICE).

## Direct flights

| Flight | Direct local start |
|---|---|
| Oakland across the bay | [Sunset](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=AIR-BAY&atmosphere=ember&quality=medium&diagnostics=1&telemetry=0) · [Blue hour](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=AIR-BAY&atmosphere=twilight&quality=medium&diagnostics=1&telemetry=0) |
| San Francisco at night | [Downtown](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=AIR-CITY&atmosphere=night&quality=medium&diagnostics=1&telemetry=0) · [SFO 28L](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=AIR-SHORT-FINAL&atmosphere=night&quality=medium&diagnostics=1&telemetry=0) |
| Golden Gate | [Golden hour](http://127.0.0.1:3041/?map=sf&aircraft=a320neo&spawn=AIR-GGB&atmosphere=golden&quality=medium&diagnostics=1&telemetry=0) · Use orbit to inspect the paint and reflections. |

## What to evaluate

* Clouds use a seeded weather texture, projected altitude layers and displaced density samples for directional shading. The same HDR sky supplies prefiltered reflections. Haze varies with distance, height and view angle. The clock, moon and stars are artistic. There is no volumetric weather simulation. The new sky suppresses the legacy cloud mesh and starts without the optional Golden Gate fog bank. Mission fog overrides still work.
* The peninsula light field infers street canyons from building coverage. Its 2,048² single-channel texture uses about 5.33 MiB including mipmaps. Districts, a repeating lamp texture and weather noise add about 4.06 MiB. The SF field loads only on the new SF presets. Run `node tools/geo/sf-light-field.mjs` to reproduce it offline. Other areas rely on district density and illustrative lights. No actual lamp survey, global coverage or new airport is implied. See [data attribution](../data/README.md).
* The A320 exterior uses adjusted roughness on paint and texture-masked fill under low light. The lighting is static. Screen materials and flight-deck systems retain their existing behavior. Inspect screen contrast and window glare on hardware.
* Start at Medium on the M1 and High on the RTX 3060, then compare Ultra. At night, Medium caps imagery at 140 tiles, relaxes distant terrain error starting at 1.4 km, and turns off shadow maps. High caps imagery at 270 and uses a short single shadow cascade. Ultra permits 390, preserves fine imagery and retains the longer shadow range. Existing hardware limits still apply. These caps are upper limits, not memory reservations or FPS promises.

## Alternatives considered

| Component | Decision for the reference flight |
|---|---|
| Three.js WebGL2, PMREM and the local terrain quadtree | Keep the validated runway and height alignment. Replace sky radiance and cloud rendering, add emissive terrain detail and vary refinement with visibility. No new full-screen render target. |
| [Takram three-geospatial](https://github.com/takram-design-engineering/three-geospatial) | Strong candidate for a head-to-head volumetric cloud and precomputed scattering trial. Its beta cloud pass, globe coordinates, depth integration and temporal history need testing through cockpit glass. |
| [3DTilesRendererJS](https://github.com/NASA-AMMOS/3DTilesRendererJS) | Useful for a licensed tiled city model. It supplies traversal, not the data. Test seams, collision agreement and peak residency before replacing the pack. |
| Three.js WebGPU and TSL | Defer the backend switch. The installed Three.js Material API documents WebGL-only shader hooks. The terrain and city rely on those hooks, and fog modifies shader chunks. A separate sky-only TSL trial would isolate compatibility and GPU cost. |

## Reproduction

With Playwright and the official pack available, run the following against a local build.

```sh
export QA_OUT="$(mktemp -d)"
node tools/qa/atmosphere.mjs http://127.0.0.1:3041 --leap --software --quick
node tools/qa/visual/gallery.mjs "$QA_OUT" "$QA_OUT/review.html"
```

Set `CHROMIUM_PATH` for system Chromium. Use `--view=skyline --settle --fly` to let the building queue drain with a smaller warmup viewport, capture at 1152 × 648, then resume and check movement. The orbit test uses normal camera inputs. The quick mode samples five frame intervals after five warmup draws and disables startup precompilation. Remove `--quick` for a longer sample. Browser timings include scheduling and streaming. Use the [hardware checklist](../tools/qa/visual/READ-ME.txt) before judging the M1 or RTX targets.
