# AeroLab Integration Preview 0.1

Review build for testing before Cockpit 2.0. The original WebGL2 lighting is still the default. The three alternate presets require an explicit URL parameter. No production rollout or cockpit changes are included.

[Mac setup, exact test URLs and flight checklist](AEROLAB_PREVIEW_M1.md) · [Run-by-run measurements](screenshots/preview-0-1/matrix.csv) · [Cancelled requests](screenshots/preview-0-1/cancelled.csv) · [Old City samples](screenshots/preview-0-1/old-city.csv)

## Integration record

| Remote PR | Source head verified on GitHub | Integration |
| --- | --- | --- |
| #1 Foundation | `a71d0bd80dfdbd9870953647859f41c5a66aa265` | Created `integration/preview-0-1` at this exact revision |
| #3 World Builder | `53090ed74b24af3a9374469fe8976d1520c093d9` | Fast-forward on the new branch only |
| #4 Atmosphere | `291769041bef5033379a7a0dfe75730d39229196` | Merged the exact commit into the preview with both histories preserved |

The signed-off integration commit is `1075bb1c574d2050c8f0300e2263448130a1d410`. The runtime was built and tested at that tree. The subsequent checkpoint adds QA tools, evidence and documentation only. The 22 World Builder paths and 14 Atmosphere paths are disjoint. A path-by-path Git comparison against each source found no differences. There were **no conflicts** and no manual runtime edits. Source PRs remain separate. Compare against Foundation for the entire change or against `1075bb1` for the qualification materials alone.

## Build and automated tests

- Node 24.22.3, Three 0.186.0, Playwright 1.63.0. The installed official release pack receipt lists version `2026.09.25` and 50,678 entries. No optional thumbnail pack, scenery download or rebake was needed.
- `npm test` exited **0**. All 28 test programs ran, with 1,343 lines labelled PASS. These are output lines, not a count of individual assertions. Both [World Builder](../tests/world-builder.test.mjs) and [Atmosphere](../tests/atmosphere.test.mjs) printed their success messages. The sole skip was the SF built-height comparison requiring raw `assets/sf/terrain/h/0.bin`. Runtime compressed `hz/` tiles were available. The unexplained shell exit from the earlier Atmosphere checkpoint did not recur. The test invocation captured npm's exit status before filtering output.
- The production builder exited **0** and reported **50,804 files, 2.93 GB**, including 71 JS chunks (3.14 MB). The output directory also contains 71 source maps and two generated manifests outside the builder's tally. Packaged notices, licence files, region JSON and the empty optional thumbnail inventory were checked. Production output stayed outside Git. The LTAC data check reported two JSON files (2,488 bytes) and zero local scenery files.
- The controller suite and the production [simulated raw Gamepad API check](../tools/qa/controller-calibration.mjs) passed. The latter exercised calibration, input suppression in settings, live pitch, button assignment, persistence, reset and disconnect. No physical controller or Apple hardware was used.

## Production browser matrix

Linux Chromium 156.0.8078.79, SwiftShader, 800 × 450, low quality, DPR 1, shadows and pacing off. Each case used a fresh page and the A320neo. The [runner](../tools/qa/integration-preview.mjs) waited for the full aircraft, checked the map and projection, spawn, ground state and airport where applicable, sampled the exterior, pressed T and waited for the detailed cockpit. The two missions reached briefing and advanced the mission clock after **Başla**. Free flight was paused for observation and missions were paused just after launch. World streaming continued. No human takeoff, landing, scoring, sustained flight or flight-model validation is implied.

Each number following “Pass” counts Chromium cancellation events in that case. The two M-prefixed starts are landing missions. LTAC rows use synthetic scenery.

| Start | Original | Daylight | Sunrise | Sunset |
| --- | --- | --- | --- | --- |
| LTFM-35L | Pass · 4 | Pass · 5 | Pass · 6 | Pass · 2 |
| M-ist-ltfm-inis | Pass · 1 | Pass · 6 | Pass · 5 | Pass · 3 |
| KSFO-28R | Pass · 4 | Pass · 2 | Pass · 3 | Pass · 0 |
| M-sfo-28r | Pass · 5 | Pass · 5 | Pass · 3 | Pass · 3 |
| LTAC-03L | Pass · 1 | Pass · 1 | Pass · 1 | Pass · 1 |
| LTAC-03L-FINAL | Pass · 2 | Pass · 0 | Pass · 2 | Pass · 2 |
| LTAC-21R | Pass · 1 | Pass · 1 | Pass · 1 | Pass · 1 |
| LTAC-21R-FINAL | Pass · 2 | Pass · 0 | Pass · 0 | Pass · 0 |

Every passing cell includes the exterior and cockpit. Each of the seven distinct screen meshes had a bound, updated, non-tone-mapped texture. Expected display types were both PFDs, both NDs, EWD, SD and ISIS. This checks screen integration and draw activity. It does not verify instrument accuracy, off-axis readability or navigation data completeness.

| Preset | Elevation / azimuth | Exposure / haze | Linear direct light RGB |
| --- | --- | --- | --- |
| original | 20° / 255° | 1.05 / 0.85 | 2.779 / 2.205 / 1.517 |
| daylight | 42° / 215° | 1.08 / 0.65 | 3.259 / 2.764 / 2.179 |
| sunrise | 7° / 68° | 1.24 / 1.15 | 2.376 / 1.152 / 0.359 |
| sunset | 5° / 300° | 1.25 / 0.92 | 2.204 / 0.802 / 0.171 |

The measured direction, exposure and haze matched the preset constants in both views. Direct light RGB matched across regions for each preset. The angles are art direction, independent of location and time. The SF fog bank object was confined to SF. Shadow quality and high-detail rendering remain unqualified. Preset angles differ from the sun used to bake the release terrain, so baked terrain occlusion can drop out.

### Regional loading and visual review

- **Istanbul.** The 35L runway, paint and surrounding airport loaded. The 35R final showed the field ahead over mixed building and imagery detail. Daylight exposes blurred terrain and sharp changes in ground detail. At sunrise the approach lights are conspicuous but several merge into bright cyan-white bands at this resolution. Do not infer precise light separation or PAPI readability.
- **San Francisco.** The 28R ground view showed runway markings and the adjacent bay. The airborne mission showed shoreline, water and the approach ahead. The distant threshold is small at this resolution. Sunset placed the reflection from the bay directly over the 28R approach. Glare obscured threshold detail and the exterior aircraft lost contrast. This is a visibility concern for a lesson even though the scene loaded.
- **Ankara.** The sky, clouds, light changes, aircraft, cockpit and synthetic surface rendered in both runway directions. The strip and markings are clear on the ground. Both wings lose contrast against the dark field at sunset. At 8 km it is a narrow dark feature with few surrounding references. Low-angle light makes acquisition harder. The common rendering path does not supply missing airport features.
- **Loading.** The matrix counts distinct regional URL paths under `assets/{ist,sf,ank}` and `data/{ist,sf,ank}`, ignoring query strings. Ankara requested only its region and runway JSON, with zero streamed world layers. Istanbul and SF had loaded terrain textures and three additional world layers. Neither requested Ankara paths. Istanbul reused 11 SF-prefixed resources for airport surfaces, props, trees and vehicles. No second region's terrain or runway data was requested. Shared files must remain available when isolating packs.

**Ankara LTAC is synthetic prototype scenery.** Only the approximate 03L/21R strip is present. Terrain, slope, schematic map and paint are illustrative. Both final starts are about 8 km out. There is no surveyed DEM, city, validated runway lighting, ILS or Ankara mission. DHMİ chart verification remains outstanding. The region has a finite edge. Do not use it for navigation. See [World Builder limitations](AEROLAB_WORLD_BUILDER.md).

| Istanbul 35L · original | Istanbul 35R · sunrise |
| --- | --- |
| ![Istanbul 35L · original](screenshots/preview-0-1/LTFM-35L-original-exterior.jpg) | ![Istanbul 35R · sunrise](screenshots/preview-0-1/M-ist-ltfm-inis-sunrise-cockpit.jpg) |

| San Francisco 28R · daylight | San Francisco 28R final · sunset |
| --- | --- |
| ![San Francisco 28R · daylight](screenshots/preview-0-1/KSFO-28R-daylight-exterior.jpg) | ![San Francisco 28R final · sunset](screenshots/preview-0-1/M-sfo-28r-sunset-exterior.jpg) |

| Synthetic LTAC 03L · sunrise | Synthetic LTAC 21R final · sunset |
| --- | --- |
| ![Synthetic LTAC 03L · sunrise](screenshots/preview-0-1/LTAC-03L-sunrise-exterior.jpg) | ![Synthetic LTAC 21R final · sunset](screenshots/preview-0-1/LTAC-21R-FINAL-sunset-cockpit.jpg) |

These are WebGL canvas captures without the HTML HUD. Gökyüzü assets © 2026 Mehmet Eren Dikmen, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), from [Gökyüzü](https://github.com/erendikmenn/gokyuzu). AeroLab changed lighting and added synthetic LTAC geometry. See [asset terms](../ASSETS-LICENSE.md), [NOTICE](../NOTICE) and [geographic sources](../data/README.md).

### Diagnostics and request investigation

| Region | Distinct regional paths per start | Cockpit GL MiB | Exterior calls | Exterior triangles | Cancelled |
| --- | ---: | ---: | ---: | ---: | ---: |
| Istanbul | 162–168 | 407–413 | 192–207 | 640,197–812,304 | 32 |
| San Francisco | 142–176 | 437–455 | 224–250 | 603,307–948,553 | 25 |
| Ankara prototype | 2 | 59 | 147–149 | 201,443–201,447 | 16 |

Across the 32 cases, no page or console errors, shader compilation errors, HTTP failures or other network failures were logged. Chromium reported **73 cancellations** before page closure, each after an HTTP 200 response. A status code alone does not establish body completeness. SwiftShader warned that KHR_parallel_shader_compile was unavailable. Shader compilation can therefore block draws.

The CSV reports three discarded draws then five exterior and two cockpit intervals per case. The intervals measure elapsed time between scene render callbacks, including scheduling and upload stalls. They can include fast queued submissions followed by long waits. The overlay refreshes once per second. A blank GL estimate means no reading was available yet. Counts are medians for the main exterior scene. Memory is an estimate for one WebGL context. Some runs overlapped other QA processes. **Software-rendered Chromium timings cannot predict M1 frame rates or establish a speedup.**

In a separate menu pass, all five aircraft were selectable with all five fallback illustrations. Each reached a full model and rendered every configured screen with a bound texture. The A320neo started at LTFM 35L (7 bindings). The 737 (9), UH-60 (4), F-16 (5) and F-22 (7) started at synthetic LTAC 03L. These checks cover the existing simulator's display bindings, not fidelity of each instrument or every combination of aircraft, region and lighting.

The menu pass recorded four cancellations. A temporary reader observer compared decoded stream byte counts with the HTTP Content-Length and checked end of stream. The A320neo cockpit, a parked 737 LOD and the 737 exterior all completed their streams despite Chromium reporting `net::ERR_ABORTED`. One Basis transcoder script was outside that observer's scope. Its cancellation remains unclassified.

To investigate the 55 earlier events, I grouped the [PR #4 request log](screenshots/atmosphere/diagnostics.json) by pathname. All 23 unique paths existed in the build (29 GLB and 26 KTX2 **events**). On a blank local page I requested each path once through `response.arrayBuffer()` and once through a reader wrapped in a second stream, alternating order. The latter emulates the consumption pattern of Three r186 FileLoader. **All 46 responses returned HTTP 200 and matched the packaged SHA-256.** Seven wrapped reads were also reported cancelled, versus zero direct reads. [Per-file results](screenshots/preview-0-1/readback.csv). The [single-file probe](../tools/qa/preview-streams.mjs) independently read the cockpit ten times each way. Two wrapped reads were marked cancelled and all 20 hashes matched.

These reproductions require neither a city unload nor a page close. A cancellation event alone cannot establish a truncated body. The checks do not prove that every original request succeeded or that a decoded resource reached the GPU. Actual city loads can also be aborted when obsolete (`src/world-sf/city.js:142–151,273,364`), and the aircraft header reader may cancel a range once it has enough bytes (`src/app/aircraft-lod.js:69–78`). Keep events visible in diagnostics. Correlate an affected URL with byte counts, decode completion, renderer state and visible gaps before changing loader policy.

### Old City sunset repeat

| Run order | Original median / p95 ms | Sunset median / p95 ms | Original / sunset cancellations |
| --- | ---: | ---: | ---: |
| PR #4 packaged pair | 794.8 / 841.6 | 861.7 / 1,606.1 | 12 / 6 |
| Overlapping QA, original first | 967.7 / 1,691.0 | 827.9 / 1,180.7 | 3 / 3 |
| Isolated, original first | 586.6 / 610.5 | 599.6 / 671.4 | 3 / 3 |
| Isolated, sunset first | 593.5 / 757.7 | 575.5 / 668.4 | 13 / 4 |

The preview used the existing [Atmosphere QA harness](../tools/qa/atmosphere.mjs) on the packaged Old City A320neo spawn. Each page sampled 20 render intervals after 12 warm-up draws at 1152 × 648, low, DPR 1, unpaced and paused. Camera positions and orientations matched within 0.00001. The p95 is the 19th sorted interval, so a small number of stalls can dominate this measurement. The first preview pair overlapped other browser tests and is included to show sensitivity to load. The other two pairs ran sequentially without other browser tests, one in each order. The reverse pair used a fresh browser for each preset. Cancellation counts here are separate from the matrix.

The large p95 increase in [PR #4](AEROLAB_ATMOSPHERE_RESULTS.md) did not consistently reproduce. In isolation sunset p95 increased about 10% in the first pair and decreased about 12% with the order reversed. No causal link to a shader or a particular cancelled request was established. This does not clear the regression or demonstrate an optimization. Repeat on the Mac with sustained flight, hardware acceleration and comparable asset residency before considering any default change.

## Cockpit 2.0 compatibility review

The future model was not available in this integration. These are review risks for its owner. No cockpit, controller, flight, audio or avionics implementation was edited.

| Area | Existing contract and qualification risk |
| --- | --- |
| Lighting and reflections | `src/world-sf/environment.js:28–48,130–161` shares the incident light and generates a static sky PMREM. `src/app/main.js:307–309,467,900` attaches a warm point light near the pilot at intensity 2.5 in cockpit view. Check the new eye transform, glass glare, panel shadows and any duplicate fill lights after lazy attachment. PMREM does not track cloud or altitude changes. |
| Shaders and exposure | `environment-atmosphere.js:237–337` modifies global Three fog and tone-mapping chunks. A custom shader may omit aerial perspective or apply exposure twice. Test glass, painted surfaces and emissive backlighting with ACES exposure from 1.05 to 1.25, in linear working space with one output conversion. Confirm no haze or clipped lettering on nearby instruments. |
| Displays | Preserve the seven mesh names in `src/aircraft/a320neo/model.js:18–21`, pilot eye, root, UV orientation and lazy rig attachment. `src/app/main.js:610–644,899–905` installs self-lit screen materials. `src/avionics/index.js:84–103` shares matching display cores and watches mesh visibility. Verify all seven redraw after a view switch, reload and lower-detail upgrade. Watch for duplicate canvases, stale NDs, transparent layers and material merges. |
| Day and night | These presets are static daytime conditions. Later dimming should distinguish environmental light, panel backlight and screen luminance. Check dark adaptation, runway cue visibility and display legibility separately. Night flight and comprehensive runway lighting remain outside the preview. |
| Unified memory | Measure peak residency during the exterior-to-cockpit transition, not just the final scene. A single uncompressed RGBA8 4096² texture with mips costs about 85 MiB. Check KTX2 transcode format, temporary decode buffers, geometry duplication, draw calls, live canvas uploads and disposal. Compare the same region, browser and DPR against this cockpit while watching macOS pressure. |

## Reproduction

Use the installed release pack and Node 24, with dependencies installed. Run from the repository root. The QA tools expect a local server. No fallback to the live website is required.

```sh
npm test
node tools/geo/world-builder.mjs --check ank
out="$(mktemp -d)"
node tools/deploy/build_dist.mjs --out "$out/dist"
node tools/serve.mjs 5197 --root "$out/dist"
```

In a second terminal, use an installed Chromium binary and keep QA output outside the checkout.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
qa="$(mktemp -d)"
base=http://localhost:5197/
QA_OUT="$qa/matrix" node tools/qa/integration-preview.mjs "$base" --software
node tools/qa/controller-calibration.mjs "$base" --software
node tools/qa/preview-streams.mjs "$base"
QA_OUT="$qa/old" node tools/qa/atmosphere.mjs "$base" --view=old-city --software
```

Set `QA_FILTER='LTAC-21R-FINAL-sunset'` for a targeted matrix rerun. For the reverse Old City order, reuse the reference directory after saving the first pair elsewhere, then run the same command with `--after` followed by `--before`. Compare the recorded camera poses. Network counts and timing can vary. Use the [M1 procedure](AEROLAB_PREVIEW_M1.md) for hardware testing.
