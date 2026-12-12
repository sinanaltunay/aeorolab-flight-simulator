# Atmosphere experiment • results and next steps

[Technical audit and WebGPU matrix](AEROLAB_RENDERING_AUDIT.md) · [Compare with a slider](atmosphere-comparison.html) · [Raw frame samples and request logs](screenshots/atmosphere/diagnostics.json)

**Decision.** Keep the original WebGL2 setup as the default. The experimental low sun gives stronger separation between the two banks of the Bosphorus and a more visible reflection across the water. Daylight is brighter but exposes blocky city geometry and pale shoreline seams. Sunset silhouettes the skyline while losing some aircraft detail. The test supports a lighting experiment and a more accurate optical-depth approximation. It does not establish a speedup, photorealism or superiority over another simulator.

## Checkpoint for remote review

Original WebGL2 rendering remains the default. Daylight, sunrise and sunset are opt-in experiments. Production integration has not been approved.

- Physical validation on the Apple M1 MacBook with 8 GB RAM is pending. Software-rendered Chromium FPS does not predict hardware performance.
- The packaged sunset repeat showed a p95 frame-time regression from 841.6 ms to 1,606.1 ms. Its cause and reproducibility require investigation.
- The 55 cancelled resource requests remain unexplained. Check when they occur and whether any requested scenery stays missing.
- Aircraft visibility needs improvement under some sunset conditions, especially against bright water and sky.
- The proposed Performance, Balanced and Quality profiles have neither been implemented nor validated.
- WebGPU migration is deferred. Night flight and comprehensive runway lighting remain future work.

## Matched views

Original captures came from Foundation before editing the environment. The test holds the same aircraft spawn and checks the camera position and quaternion to within 0.00001 per component. It captures the WebGL canvas directly, excluding the HTML HUD. Each run starts a new page. Clouds, streaming and blinking lights can differ. These are existing Istanbul assets at low quality.

| Bosphorus · Foundation | Bosphorus · daylight |
| --- | --- |
| ![Original light over the Bosphorus](screenshots/atmosphere/bosphorus-original.jpg) | ![Daylight over the Bosphorus](screenshots/atmosphere/bosphorus-daylight.jpg) |

| Bosphorus · Foundation | Bosphorus · sunrise |
| --- | --- |
| ![Foundation looking toward the bridge](screenshots/atmosphere/bosphorus-original.jpg) | ![Sunrise with water reflection and atmospheric depth](screenshots/atmosphere/bosphorus-sunrise.jpg) |

| Old City · Foundation | Old City · sunset |
| --- | --- |
| ![Foundation from the Old City view](screenshots/atmosphere/old-city-original.jpg) | ![Sunset over Istanbul](screenshots/atmosphere/old-city-sunset.jpg) |

## Optical-depth check

`tests/atmosphere.test.mjs` compares 12 uniform and 12 quadratically spaced sunlight samples with an independent 8,192-step uniform midpoint integration of the same model at 30 m. Each pair uses the same sun elevation and haze. The metric is the largest absolute RGB transmittance error on a 0–1 scale. This CPU check reproduces the light-ray sampling rule in double precision. It does not measure final GLSL pixel errors, human preference or actual Turkish atmospheric conditions.

| Preset | Uniform error | Quadratic error | Reduction |
| --- | ---: | ---: | ---: |
| Daylight | 0.016950 | 0.004190 | 75% |
| Sunrise | 0.067054 | 0.008363 | 88% |
| Sunset | 0.060126 | 0.005946 | 90% |

## Frame diagnostics

Chromium 156 on Linux, ANGLE Vulkan SwiftShader, A320neo, 1152×648, DPR pinned at 1, low preset, software device caps, shadows and MSAA off, frame pacing off. The QA harness paused flight, left world streaming active, discarded 12 draws after readiness and recorded 20 subsequent scene render intervals. It did not run flight physics during sampling. FPS is 1,000 divided by mean interval in milliseconds. p95 is the 19th sorted interval. Calls and triangles are medians from Three's main scene render. The memory columns give the last displayed estimate from the existing diagnostics overlay, with texture bytes included in the total. These short measurements include scheduling and streaming. They are neither GPU timestamps nor Apple Silicon measurements.

| Scene | FPS | Median ms | p95 ms | Calls | Triangles | WebGL / textures MiB | Cancelled |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Bosphorus original | 1.23 | 764.3 | 886.2 | 209 | 463,498 | 345 / 311 | 7 |
| Bosphorus daylight | 1.28 | 779.1 | 838.5 | 209 | 463,498 | 345 / 311 | 0 |
| Bosphorus sunrise | 1.21 | 782.5 | 868.5 | 209 | 463,498 | 345 / 311 | 4 |
| Old City original | 1.22 | 799.8 | 925.7 | 234 | 419,355 | 346 / 315 | 11 |
| Old City sunset | 1.18 | 801.2 | 853.5 | 235 | 419,357 | 367 / 335 | 15 |
| Packaged repeat original | 1.15 | 794.8 | 841.6 | 234 | 419,355 | 346 / 315 | 12 |
| Packaged repeat sunset | 1.02 | 861.7 | 1,606.1 | 234 | 419,355 | 346 / 315 | 6 |

The first five runs used the source server. The last pair ran against the production bundle with the original path and preset on the same branch. The 21 MiB sunset difference did not repeat. A slow sunset tail did occur in the packaged repeat. Twenty intervals cannot isolate its cause. Repeat under hardware acceleration with settled residency before approval. No new geometry, full-screen pass or additional texture is required by this patch.

- All seven runs completed with zero page errors, console errors, HTTP failures or other network failures. There were 55 separate `net::ERR_ABORTED` events involving streamed resources. Per-run URLs are in the raw data. Completion of the start does not verify every distant texture.
- The production build succeeded locally with 50,799 files and 2.93 GB of logical content from the installed release pack. Production smoke checks at LTFM 35L also passed on the original path and with `quality=medium&device=integrated&atmosphere=sunrise&sunTint=ffe4ce&sunPower=1.4&haze=0.8`. The latter allocated the expected 4,096-pixel-wide shadow atlas. This forced profile only exercised the shader path on software. Both starts reported zero console or network failures.
- Node 24 ran all 27 automated test files with exit code 0 and 1,342 PASS lines. One San Francisco comparison was skipped because `assets/sf/terrain/h/0.bin` is missing in the release-only pack. No official assets were rebuilt. The comparison viewer also passed a narrow-screen image load and keyboard slider check.

## E. Proposed Apple M1 / 8 GB profiles

These are **proposed targets**, not presets installed by the patch. The current code classifies a base Apple GPU as high unless overridden. Its default ceiling is 3,000 MiB with up to 520 imagery tiles. Start testing on medium. Browser, OS, video memory, other applications and browser tabs share physical RAM. A GL allocation estimate cannot tell how much is free.

Use a fixed 1440×900 CSS viewport. Scale the backing buffer using DPR ranges below and cap total pixels when the window grows. Calls are provisional median budgets across the scene including active shadow work. GPU budget means estimated WebGL allocations, not a hardware reservation. The thresholds require calibration on the MacBook.

| Target | Performance | Balanced, test first | Quality |
| --- | --- | --- | --- |
| Base settings to start from | low | medium | high |
| DPR range / max pixels | 0.65–1.0 / 1.30 M | 0.75–1.25 / 2.03 M | 0.90–1.5 / 2.92 M |
| Frame goal / p95 interval | 60 fps / ≤20 ms | 40 fps / ≤28 ms | 30 fps / ≤36 ms |
| Median draw calls | ≤400 | ≤650 | ≤900 |
| Meter ceiling | 900 MiB | 1,250 MiB | 1,600 MiB |
| Imagery count / estimated texture cost | 120 / 160 MiB | 200 / 267 MiB | 300 / 400 MiB |
| 32-bit shadow depth estimate | off / 0 | 2 × 2048² / 32 MiB | 2 × 2048² / 32 MiB, longer range |
| Terrain error / imagery level offset | 2.5 / −2 | 1.6 / −1 | 1.0 / 0 |
| Cloud / water shader | low / simple | medium / medium | high / high |
| Tile requests in flight | 6 | 8 | 10 |
| Upload work per frame | ≤1.5 ms, 1 tile | ≤2 ms, 2 tiles | ≤3 ms, 2 tiles |
| City retention / GLB texture cap | 6 s / 2048 | 10 s / 2048 | 12 s / 4096 subject to meter |

The 40 fps entry is a throughput goal. On a 60 Hz panel also evaluate a stable 30 or 60 fps cap for uniform cadence. A 512² RGBA8 tile with a full mip chain costs roughly 1.33 MiB. The table omits city, aircraft, geometry, intermediate buffers, compressed texture variants and other allocations from the imagery column. Two 2048² depth images at four bytes per pixel cost 32 MiB when the color attachment can be removed. Maintain headroom for tile churn and shader compilation. Keep runway and nearby aircraft detail ahead of distant buildings. Do not force 4096² cascades on a base M1 until measured.

## Improvement roadmap and acceptance gates

1. **Qualify the presets on a real M1 first.** In both Safari and Chrome record browser/OS, power mode and display size. Alternate original and preset order at least three times. Test a cold load, 60 seconds settled, then 120 seconds of unpaused A320neo flight at the Bosphorus, Old City and LTFM 35L/35R. Include cockpit and chase views, runway visibility and a 15-minute streaming loop. Record median/p95/p99 frame intervals, stalls over 100 ms, calls, triangles, GL estimates, terrain queues, memory pressure, reloads and cancellations. Use `diagnostics=1`. Leave DPR dynamic for normal tests, then pin it for cost isolation. No physical M1 run has been performed here.
2. **Resolve any regression before adopting a default.** At identical settings target ≤5% median and ≤10% p95 degradation, no persistent memory increase over 5%, no missing cues, no context losses and no thermal collapse. Compare with the same lighting parameters on both paths to separate the integration change from art direction. Check the hard low-sun horizon, overbright shoreline and reflective wings. Reject any change that obscures runway identification, PAPI colors or display contrast.
3. **Improve depth where the comparison exposes gaps.** Prioritize shoreline masks and terrain/imagery transitions, then test slope-aware relighting and tighter near-aircraft shadow bias. Check the baked shadow cutoff and support a moving sun before considering live time. Review one upgrade at a time with matched shots and the same profile budgets.
4. **Prototype clouds and night separately.** Try a second low-cost cloud altitude or projected cloud shadow before volumetrics. Establish shared twilight state and calibrated airport light falloff before adding any bloom. Test ACES against one alternative only with consistent linear input, one output transform and exposure held fixed. Require before/after comparisons in bright sky, dim cockpit and runway scenes.
5. **Revisit WebGPU only with evidence.** A small standalone spike should target the dominant measured GPU workload and demonstrate a sustained advantage at equal visual quality, without weakening fallback or memory recovery.

## Reproduction

Use Node 24, installed dependencies, a local release pack and a local Chromium. Keep the development server running in a separate terminal. These commands create QA files beneath a temporary directory. The source server does not fetch remote scenery unless explicitly configured.

```sh
npm test
node tools/serve.mjs 5190
# In a second terminal
QA_OUT=/tmp/aerolab-comparison CHROMIUM_PATH=/usr/bin/chromium \
  node tools/qa/atmosphere.mjs http://localhost:5190/ --software
```

On a hardware renderer omit `--software` and set the browser path appropriately. The script still uses low quality and paused aircraft for matched images. `--view=old-city` or `--view=bosphorus` restricts the scene. `--before` writes the originals and `--after` checks against them in the same output directory. For an independent baseline, run the harness against a local server at Foundation, then point it at the research branch. Use a fresh `--out` directory with `node tools/deploy/build_dist.mjs` for a packaged comparison and serve it using `--root`.
