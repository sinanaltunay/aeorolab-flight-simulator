# AeroLab foundation qualification

**10 December 2026.** The official trademark-free release pack builds into a locally playable static site. In Chromium, the Istanbul menu opened with five aircraft planforms and zero missing-thumbnail requests. The A320neo started on LTFM 35L and in the LTFM 35R mission. All seven Airbus displays initialized. Logitech F710 operation, sustained performance on the 8 GB M1 and a human-flown mission landing remain open qualification items. [Physical hardware checklist](AEROLAB_HARDWARE_CHECKLIST.md)

The [technical audit](AEROLAB_TECHNICAL_AUDIT.md) and [roadmap](AEROLAB_ROADMAP.md) describe revision `5759299` before stabilization. The current hardware target is the F710. This phase changes packaging, menu thumbnail discovery, input configuration and opt-in instrumentation.

## Reproduce the build and browser checks

Use the repository root, Node 24, the lockfile and pack `2026.09.25`. On a clean checkout run the following commands. Skip the pack download when its verified files are already installed. On a proxy-based Cloud environment set `NODE_USE_ENV_PROXY=1` for the fetcher.

```sh
npm ci --no-audit --no-fund
node tools/assets/fetch_pack.mjs
npm test
node tools/deploy/build_dist.mjs
node tools/serve.mjs 5175 --root dist
```

For development, `npm start` serves the source and local pack. For browser qualification, keep the dist server running and use a second terminal. Playwright can use its installed Chromium or the executable given in `CHROMIUM_PATH`. Use `--software` only on software-rendering test machines. Set `QA_OUT` to save screenshots in a chosen directory.

```sh
CHROMIUM_PATH=/usr/bin/chromium node tools/qa/foundation.mjs http://localhost:5175/ --software
CHROMIUM_PATH=/usr/bin/chromium node tools/qa/controller-calibration.mjs http://localhost:5175/ --software
```

### Build and asset behavior

The builder previously enumerated `renders/aircraft` unconditionally. The public pack omits that directory. The local server and builder now inventory installed `thumb.jpg` files by aircraft ID. The production page carries the inventory inline with its asset hashes. The menu keeps the aircraft-specific planform and gradient when a thumbnail is absent. An installed thumbnail still loads via its versioned URL. The legacy on-demand server retains model-defined thumbnail lookup. Gallery generation remains available for installations with local renders. [Builder](../tools/deploy/build_dist.mjs) · [Menu](../src/ui/menu.js)

The distribution carries the Apache license, NOTICE, data and asset terms, release-pack notices and the FlightGear sound sources. Original models, textures, audio, maps and attribution were reused from the authorized pack. The pack's non-commercial terms, ODbL data attribution, GPL sound exceptions and branding conditions continue to apply. The screenshots below show the existing simulator with the changes described here. Gökyüzü assets © 2026 Mehmet Eren Dikmen. Map attribution is in NOTICE. [Upstream project](https://github.com/erendikmenn/gokyuzu) · [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) · [Asset terms](../ASSETS-LICENSE.md) · [NOTICE](../NOTICE)

### Verification results

| Check | Result |
|---|---|
| Automated suite, Node 24.22.3 | All 26 test programs exited successfully. The 24 inherited suites reported 1,365 passing checks. The two new programs exercised production packaging and synthetic gamepad input. |
| Skipped checks | One inherited SF terrain comparison requires the source level packs under `assets/sf/terrain/h/`. The release supplies `hz/` for play. Both maps' runtime pack checks ran. |
| Optional renders | Build regressions used absent, partially populated and five-thumbnail fixture trees. They checked the inline and file inventories, versioning and preservation of supplied file bytes. In a separate Chromium fixture, all five installed paths requested the expected version hash and displayed locally supplied JPEGs. The real pack had zero optional thumbnails. |
| Production artifact | Both entry pages bundled. The builder reported 68 JS chunks (3.13 MB), 99 versioned directories and 50,799 published files (2.93 GB). The static output was served locally. |
| Maintainer texture check | The optional check initially lacked the asset toolchain's `ktx-parse` dependency. After `npm ci --prefix tools/assets`, `node tools/assets/textures.mjs --check` exited 0. It reported 88 already-converted models whose unpublished `_orig` sources are absent. Building and serving the pack use only the root lockfile. |
| Chromium 156.0.8078.79, Linux / SwiftShader | A320neo, LTFM 35L on ground from the menu. Entered 35R briefing, launched, opened the cockpit, reset and restarted the mission. Confirmed timeout, retry, scored result and exit to menu. Diagnostics were absent by default and populated when enabled. |
| Network and console, flight smoke | Zero console errors, uncaught page errors, HTTP errors or thumbnail requests. Chromium logged six cancelled transfers during this run (`net::ERR_ABORTED`): LTFM and LTFJ building GLBs, garage/atlas/jetbridge textures and a shared tree GLB. No other request failure was recorded. Cancellations can vary with timing. |
| Controller | A synthetic standard layout and a raw layout exercised the real input module. The browser test edited bindings, captured stick center, read live buttons and axes, checked applied pitch, persistence across reload, reset and disconnect. Zero console, page or HTTP errors. |
| Unverified | Physical F710 X/D discovery and inputs in Chrome/Safari, optional DualSense hardware, real M1 frame time and memory pressure, a human landing and remote hosting. The optional multi-device reference-image gate requires a local capture and noise floor. No reference set was present. |

## Istanbul landing mission

| Stage | Implementation and qualification |
|---|---|
| Plan and initialize | `?map=ist&mission=ist-ltfm-inis` selects the Istanbul catalog, A320neo and synthetic spawn `M-ist-ltfm-inis`. Start geometry comes from the 35R runway threshold and course. Default distance is 8,000 m. Altitude is threshold elevation plus `(8000 + 300) × tan(3°)`, aimed 300 m past threshold. Airborne reset recognizes the final, lowers the gear, selects the landing flap detent and trims the descent at the model's calculated approach speed. The briefing holds physics and mission audio until **Başla**. |
| Fly and observe | The single `land` objective accepts LTFM 35R and requires at least one landing star. The runtime disables autopilot for this manual mission. There are no scheduled failures. The unpaused simulation clock advances toward the 240 s limit. The runtime samples position, AGL, IAS, ground and vertical speed, heading, pitch, roll and ground contact. |
| Trigger and score | The landing card passes a scored touchdown to the active objective. Runway match and minimum stars decide acceptance. Touchdown score includes sink rate, centerline/threshold position and bounce characteristics. Mission points are landing points × 20, maximum 2,000. Landing stars carry over. Wrong runway, off-runway touchdown and insufficient stars fail the objective. Crash, ditch, leaving the region or timeout can also end the run. |
| Debrief and retry | The runtime stops the clock in `ending`, stores the result and best locally, then holds flight and displays score, stars, breakdown or failure reason. `R` during a run and **Tekrar dene** reset the aircraft, objectives and clock and reopen the briefing. **Menü** returns to aircraft selection. |
| Telemetry | The existing mission events cover briefing, start/attempt, quit/restart, done/fail, retry, next and menu. Finish includes elapsed sim time, score, stars and a compact failure reason when applicable. The landing event can include sink rate, centerline, touchdown distance and stars. Browser qualification used `telemetry=0`. Event fields were reviewed in source. |

The browser test advanced the running mission clock by 241 s to exercise the timeout path. For the success path it supplied an 85-point, two-star landing card to the active objective and observed the resulting 1,700-point debrief. Both used the actual result UI. The successful card bypasses touchdown detection and aircraft handling. The existing Node Istanbul tests exercise the flight model and scoring against a synthetic world. A pilot landing on the target Mac is a separate row in the hardware checklist. [Istanbul catalog](../src/missions/ist/catalog.js) · [Start geometry](../src/missions/util.js) · [Runtime](../src/missions/runtime.js) · [Scoring](../src/missions/landing-score.js)

A first guided Academy lesson can reuse the runway-aware start, briefing hold, reset, objective callbacks, simulation samples and results card. A stabilized-approach lesson still needs an instructor-approved envelope, a defined observation window, an explicit go-around outcome and a record of which criterion was met or missed. Existing game stars summarize touchdown and local progress. They cannot establish whether the approach was stable at a preceding gate. [Proposed development roadmap](AEROLAB_ROADMAP.md)

## Rendering and the 8 GB M1

Append `diagnostics=1` to a flight or mission URL, for example `/?map=ist&mission=ist-ltfm-inis&diagnostics=1&telemetry=0`. The overlay counts visible successful flight-render intervals. It reports the latest sample's FPS, average FPS across measured intervals, latest frame interval, and Three.js draw calls and triangles from the main render. Sampling refreshes about once a second, or at the next draw on a slow frame. It also shows the active preset, drawing-buffer size, effective pixel ratio, shadows and terrain error multiplier. Hidden-tab time is excluded. The existing WebGL meter estimates graphics and texture allocations. The JS heap line appears only when the browser exposes a finite measurement. OS memory pressure, swap, CPU/GPU utilization and available unified memory require separate tools. [Overlay](../src/ui/performance-overlay.js) · [GPU meter](../src/core/gpu-meter.js)

| Area inspected | Evidence and next measurement |
|---|---|
| Terrain and imagery | Map manifests, packed heights and imagery load on demand. Higher terrain error reduces mesh refinement. Image tiles have a residency cap and city tiles can be evicted. Compare first and repeated 35R approaches for pop-in, request churn and a memory plateau. |
| Textures and models | The A320 exterior is 3.36 MiB with 179,795 triangles across 92 mesh definitions, its lower-detail shell 0.47 MiB / 39,602 triangles, and the cockpit 3.06 MiB / 103,001 triangles. Counts come from triangle-mode GLB primitive accessors, before instancing, culling and render passes. The phone variants have the same mesh triangle counts. Compare cockpit entry against exterior view to separate geometry, texture upload and display costs. |
| Shadows and resolution | Base high uses up to 1.5 DPR and two 4096 shadow cascades. Medium uses up to 1.25 DPR and one 2048 cascade. Dynamic resolution, device caps, idle shadow reuse, frame pacing and quality fallback already operate. On the M1 measure HUD/cockpit readability, frame intervals and memory before changing any defaults. |
| Sample observation | One headless cockpit sample logged 85 calls, 1,049,973 rendered triangles, 385 MiB estimated WebGL allocations (349 MiB textures), a 138 MiB reported JS heap and 768×480 render pixels at DPR 0.60. This was software rendering during streaming. Use the physical checklist for Mac performance decisions. |

On this Linux Node 24 runner, a synthetic connected standard pad took a median 0.62 µs per input update at `5759299` and 0.77 µs after calibration support. Each version used the same three-axis deflection and idle buttons, two warm-up batches and five measured batches of 300,000 calls to `input.update(1/60)`. The browser's HID polling and drawing costs are outside this isolated measurement.

[Quality presets and caps](../src/core/quality.js) · [Aircraft loading](../src/app/aircraft-lod.js) · [Physical measurement sheet](AEROLAB_HARDWARE_CHECKLIST.md)

## Screenshots

[Audited menu before stabilization](screenshots/foundation/menu-baseline.jpg) · [Release-pack Istanbul menu](screenshots/foundation/istanbul-menu.jpg) · [35R cockpit with diagnostics](screenshots/foundation/cockpit-diagnostics.jpg) · [Timeout debrief](screenshots/foundation/mission-timeout.jpg) · [Calibration with an emulated F710 layout](screenshots/foundation/f710-calibration.jpg)
