# AeroLab Flight Simulator technical audit

**Baseline decision, 9 December 2026.** Use this revision for local A320neo scenario development. In headless Chromium the Istanbul landing lesson reached its briefing, accepted the start command, advanced the aircraft, and loaded seven cockpit screens. The Node suite passed. The release pack alone does not produce a deployable build with the current distribution script. Performance on an 8 GB M1, physical DualSense operation and instructional validity still need direct testing.

Audited checkout: `sinanaltunay/aeorolab-flight-simulator` at `575929905d388611385db80927cea81677f855ec`, matching the previously verified `main` revision. The inspection inventoried 663 tracked files and traced the runtime and its dependencies through source, data contracts, asset manifests, tests and build scripts. Browser results below describe sampled paths. Source observations describe implementation. Proposed acceptance criteria appear in the [roadmap](AEROLAB_ROADMAP.md).

## Reproduce the local baseline

From the repository root, use a Node 24 environment with npm, a WebGL 2 browser and the upstream trademark-free release pack. Node 22 is also in the upstream CI matrix. Development serves native ES modules through an import map. No build step, API credentials or remote service is required for the flight tested here.

```sh
npm ci --no-audit --no-fund
# On a fresh checkout with no installed assets, fetch the official GitHub Release.
NODE_USE_ENV_PROXY=1 node tools/assets/fetch_pack.mjs
npm test
npm start
```

The pack installer checks part and file SHA-256 values. Reuse the completed pack on subsequent runs. Here the installer receipt identified version `2026.09.25`, and an independent pass over the previously downloaded release manifest matched all **50,678 installed entries** (2,921,374,912 bytes). The fetcher's optional manifest-hash pin is empty at this revision. Record a trusted manifest digest alongside the source revision for future comparisons. The audit used the installed release assets and local serving throughout. `npm run dev` enables upstream live-site fallback and is unnecessary for this workflow. [Asset fetcher](../tools/assets/fetch_pack.mjs) · [Asset terms](../ASSETS-LICENSE.md)

Open the development server on port 5173 and select İstanbul, A320neo and a runway. Use `/?map=ist&aircraft=a320neo&spawn=LTFM-35L&telemetry=0` for a repeatable runway start, or `/?map=ist&mission=ist-ltfm-inis&telemetry=0` for the authored approach. For headless Linux validation we used Chromium with SwiftShader, `quality=low` and `swnotice=0`. The latter suppresses the software graphics notice for automation. [Startup](../src/app/main.js) · [Development server](../tools/serve.mjs)

## Verification results

| Check | Observed result | Scope |
|---|---|---|
| Clean npm install | Passed on Node 24.22.3 and npm 11.19.1. Resolved Three.js 0.186.0, Playwright 1.63.0 and esbuild 0.28.2. npm warned that esbuild's postinstall was outside its allow list. | Both application entry bundles subsequently compiled with the installed binary. |
| Official Node suite | `npm test` exited 0. All 24 test programs ran and reported 1,365/1,365 passing assertions. | One additional block of built-data comparisons was explicitly skipped. Node 22 was not run in this audit. |
| Release-pack terrain | Both maps' pack tests ran. The terrain suite passed its nine executed checks and skipped the SF comparison of sampled decoded tiles with source level packs. | The release has `assets/sf/terrain/hz/` but lacks the build intermediate `h/0.bin`. Rebuilding that input is necessary to exercise the omitted comparison. |
| A320neo free flight from the menu | Selected the A320neo and LTFM 35L in the Istanbul menu and clicked **Uç**. The app reported the correct map, aircraft, spawn and on-ground state after 12.7 s from the loader start. | All five menu aircraft thumbnails returned HTTP 404. Selection and flight startup succeeded, with zero uncaught page exceptions. |
| A320neo Istanbul mission | Chromium 156 on Linux reached the `ist-ltfm-inis` briefing in 27.0 s from the app's loader start. Clicking **Başla** entered the run phase. Altitude moved from 529.5 m to 527.0 m with the landing objective active. | A keyboard view change loaded the detailed cockpit and all seven displays. No uncaught page exceptions, HTTP error responses or external HTTP hosts were observed on this mission path. Software rendering and local delivery make this timing unsuitable as an M1 benchmark. |
| Aircraft input | Keyboard layout suite passed 12/12. A separate synthetic standard gamepad drove pitch, roll, throttle and brake, fired gear once while held, and cleared the connected flag on disconnect. | The fixture used the actual input module. Its first assertion used the wrong probe name, `brakes`. Repeating with the module's `brake` field passed. Physical transport and browser mapping remain untested. |
| Production packaging | Running `node tools/deploy/build_dist.mjs --out <fresh-temporary-directory>` exited 1 at line 74 on `readdirSync('renders/aircraft')`. The independent `bundlePage` step succeeded for both `index.html` and `ada.html`. | The public pack contains the aircraft GLBs but omits the thumbnail and gallery renders. A clean release-pack-only build needs an optional-thumbnail path or authorized locally generated renders. No deployment was attempted. |

Counts from this run, grouped in the runner's filename order. Each number is a passing assertion count for the named `tests/*.test.mjs` file.

| Suite | Pass | Suite | Pass | Suite | Pass |
|---|---:|---|---:|---|---:|
| aircraft-lod | 5 | assets | 44 | assist | 71 |
| audio-pause | 9 | fixedwing | 258 | gpu | 62 |
| helicopter | 57 | input-layout | 12 | leaderboard-names | 9 |
| leaderboard | 412 | maps | 36 | missions-ist | 39 |
| missions | 38 | mobile | 36 | nav | 40 |
| pacing | 49 | packs | 26 | physics | 26 |
| progress-store | 12 | retention | 55 | settings | 34 |
| telemetry | 20 | terrain | 9 | urlparams | 6 |

The Istanbul tests exercise runway restrictions, displaced and sloped thresholds, mission variants, actual flight models and objective evaluation against a **synthetic world**. The A320 approach regression uses autoland as a repeatable test pilot. The playable lesson enforces manual flight. A successful human-flown landing, end-to-end debrief and repeatability on physical hardware remain separate acceptance checks. [Istanbul tests](../tests/missions-ist.test.mjs) · [CI](../.github/workflows/ci.yml)

## Repository and runtime architecture

| Area | Responsibility and dependency direction |
|---|---|
| Main application | `index.html` maps Three.js to local npm modules. `src/app/main.js` owns renderer, scene, camera, quality, input, world and aircraft lifecycle. It resolves menu, resume, free-flight and mission choices, prepares world and aircraft concurrently, warms shaders and starts deferred streaming. The frame loop applies input, steps physics, updates presentation and advances either missions or free-flight challenges. |
| Rendering and assets | `src/core/assets.js` configures GLTFLoader with Draco, Meshopt and KTX2/Basis. Production uses content-versioned URLs. The dev server handles MIME types and byte ranges. WebGLRenderer uses logarithmic depth, ACES tone mapping and quality-dependent shadows. The app prewarms shader programs and spreads texture uploads. Frame pacing, device detection, GPU accounting, quality fallback and session recovery live in `src/app/frame-pacing.js` and `src/core/`. |
| World and coordinates | `src/maps/` selects a region and activates its UI and geospatial hooks. Despite its name, `src/world-sf/` builds both maps. Terrain, city, airports, landmarks, weather/lighting and markers share a context. Terrain selects hierarchical tiles by view/error, loads heights and imagery asynchronously, pins important heights, budgets uploads and evicts unused content. City LOD, trees and obstacle data have separate lifecycles. Flight contact and navigation consume world queries. |
| Aircraft and physics | `src/aircraft/registry.js` lazy-loads each aircraft's spec and rig. Fixed-wing aircraft share a DOM-independent six-degree-of-freedom model. Body forces and moments use fixed substeps (default 1/240 s), semi-implicit integration and interpolated visual poses. Atmosphere, aerodynamics, engines, control laws, automation and failures are separate modules. The UH-60 has its own rotorcraft model. Rig contact points and world elevations affect ground response. |
| Avionics, navigation and sound | `src/avionics/` draws instruments with Canvas2D into Three.js textures. Fast attitude displays and slow navigation/engine pages have different update budgets. `src/nav/` handles route geometry, guidance and speed planning. `src/audio/` consumes aircraft and camera state via WebAudio. `src/ui/` contains the HUD, camera controls, map, instructions, mission cards and input surfaces. |
| Missions and services | `src/missions/` holds catalogs, start planning, objectives, scoring and runtime. `src/retention/` and `src/net/` connect game progress, sharing and optional boards. `infra/` contains leaderboard, stats feed and security configuration. Local play and grading of the sampled mission started without those services. |
| Other entry points and production tools | `ada.html` and `src/ada/` implement the island simulator with a separate game/world/flight path. `dev/`, `dev-ada/` and `galeri.html` provide developer views and a render gallery. `tools/` covers serving, bundling, asset preparation, geodata, audio, QA, performance and deployment. `blender/` contains procedural source art. `data/` holds committed map inputs. `docs/`, the three root contracts, `.github/` and `tests/` document interfaces and regression coverage. |

For changes to either map, follow the world and aircraft contracts from producer through consumer. A missing optional map layer can be replaced by an empty list during development. A rendered scene alone therefore gives weak evidence of terrain, runway and obstacle accuracy. [Runtime contract](../CONTRACTS-SF.md) · [Istanbul contract](../CONTRACTS-IST.md) · [World factory](../src/world-sf/index.js)

## A320neo in Istanbul

| Component | Required path or behavior |
|---|---|
| Map selection and spawn | Select `ist`, load `src/maps/ist.js`, `data/ist/region.json` and `data/ist/runways.json`, then activate the projection in `src/geo.js`. Coordinates are local metres, east +X, up +Y, south +Z, UTM 35N (EPSG:32635) relative to Galata Tower. Runway data supplies each threshold's elevation, true course and displacement. Render/physics distances are in metres. Catalog speed and heading fields require their documented units. |
| Streamed environment | `assets/ist/terrain/` provides index, heights, imagery, pinned and packed data. `city/` supplies LOD, atlases, tree and obstacle tiles. `airports/` has manifests, geometry and shared models for LTFM, LTFJ and LTBA. `landmarks/` supplies placed models and LODs. `packs.json` selects optimized resources. `data/ist/landmarks.json` supplies placements. Bridge, terrain-airport and exclusion inputs also matter when regenerating assets. |
| Aircraft simulation | `src/aircraft/a320neo/spec.js` supplies masses, inertia, Mach-dependent coefficients, engine tables, flaps/slats, thrust and ground-contact parameters. The shared fixed-wing modules implement twin-engine spool and fuel flow, reverse thrust, gear, braking, Airbus-style normal law, protections, autopilot/autothrust, route/approach guidance and modeled failures. Validate fidelity per maneuver and configuration before using these signals to grade learners. |
| Aircraft presentation | `src/aircraft/a320neo/model.js` binds named GLB nodes to flight state, controls and camera eye points. `assets/aircraft/a320neo/` includes full exterior, cockpit, LOD and phone variants. A ground start can use a stand-in and upgrade later. A memory-limited profile can defer the cockpit until requested. The model's `renders/aircraft/a320neo/thumb.jpg` is a menu illustration, independent of the flight geometry. |
| Cockpit and audio | The detailed rig binds captain and first-officer PFD/ND pairs, EWD, SD and ISIS via `src/avionics/airbus.js`. Seven bindings were observed. WebAudio uses `assets/audio/manifest.json`, `common/` and `a320neo/`. Keep fonts, decoders and the separately licensed disconnect sounds. Display presence establishes integration; display accuracy, audio audibility, complete electrical/hydraulic logic and interactive MCDU/SOP coverage require separate evidence. |
| Tools | Pack-based play uses Node, the locked packages and WebGL 2. The separate asset-authoring workflow calls for Blender 5.2, Python 3.12 with `requirements.txt`, geodata dependencies and KTX tooling. This image has Blender 4.3.2 and Python 3.12.14. `toktx` was absent from PATH. The full authoring pipeline, optional gallery, real audio playback and hardware QA were outside this run. |

## From missions to structured training

The best first lesson is already present. `ist-ltfm-inis` starts the A320neo on an 8 km final for LTFM 35R by default. Its catalog entry specifies a manual landing, a 240 s limit and a runway-specific landing objective. `ist-aktarma` exercises departure, NAV and arrival. `ist-marmara` demonstrates scheduled failures. Daily variants and free-flight challenge tracking are useful examples of reuse. [Istanbul catalog](../src/missions/ist/catalog.js) · [Free-flight challenges](../src/missions/ff-runtime.js)

1. **Plan.** The per-map catalog resolves a mission ID and optional daily seed. `planMission` calls `resolveStart` against runway ends and returns aircraft, spawn and initial state. The app builds the normal world and flight model around that plan.
2. **Run.** `createMissionRuntime` holds the aircraft during briefing, enters `run`, advances an ordered objective list, then shows the result. Its sample contains simulation time, current/previous position, AGL, speed, attitude and ground state. Failures can trigger on time, AGL or IAS. Reset reinitializes objectives and scheduled failures. Keep retries independent of wall-clock time and shader/streaming stalls.
3. **Grade.** Objective evaluators implement `update` and event handlers independently of the DOM. Landing scoring breaks contact into sink rate, position, alignment, bounce and other components. The runtime applies mission score/stars and tracks assist use. Per-map local storage holds game progress. Score bounds also feed leaderboard tooling.
4. **Extend.** Introduce one versioned lesson definition that compiles to the existing mission plan. Add an instructor-reviewed rubric, applicability conditions and named evidence events. A stabilized-approach evaluator could record configuration, speed and vertical path over a defined window, with explicit AGL/MSL and IAS units. Model a go-around as an allowed decision when warranted. Retain the game's touchdown score as one observation. A smooth touchdown after an unstable approach should not independently earn mastery.
5. **Debrief.** Record a bounded timeline using simulation time, an attempt identifier, lesson/rubric revision, assist mode and data-set version. Test retry, pause, missing samples and threshold crossings with deterministic traces. Keep training progress distinct from stars, daily results and public boards. Add an Academy adapter only after the local attempt and replay contract stabilizes.

Primary coupling risks are mutable map activation, the large orchestration module and mission runtime dependencies on HUD, audio, navigation, retention and storage. New metrics belong in pure evaluators driven by a documented sample. Adding objective types also requires reviewing score maxima and leaderboard rules if those missions participate. [Runtime](../src/missions/runtime.js) · [Objectives](../src/missions/objectives.js) · [Landing rubric](../src/missions/landing-score.js) · [Score bounds](../src/missions/score-max.js)

## Keyboard and DualSense

Keyboard axes ramp and return toward neutral. W/S or up/down control pitch, A/D or left/right roll, Q/E yaw. X/Z adjust throttle. B or Space brakes, G toggles gear, F/V change flap detents, O invokes autopilot and T changes view. US, Turkish Q and German punctuation handling has automated coverage. The mission smoke exercised T in Chromium. [Input implementation](../src/flight/input.js) · [Keyboard tests](../tests/input-layout.test.mjs)

The input module polls the first connected `navigator.getGamepads()` entry, uses a 0.12 stick dead zone and interprets indices in standard layout. It does not check `pad.mapping`. **Expected DualSense mapping if the browser reports standard indices:** left stick rolls/pitches, right-stick X and L1/R1 yaw, R2/L2 and right-stick Y adjust throttle. Cross brakes, Circle/Square change flaps, Triangle cycles the camera, D-pad Up toggles gear and Options pauses. Nonstandard ordering or a second attached pad can change the outcome. The inspection found no DualSense-specific remapping or adaptive-trigger/haptic path. On an M1 Mac, test first-input discovery, all axes and action edges, neutral drift, reconnect, keyboard fallback and menu/briefing operation over both USB and Bluetooth in Safari and Chrome. Record browser/OS, reported mapping and symptoms per transport.

## Apple M1 with 8 GB unified memory

The project's published profile matrix used an M4 Max with simulated device classes and reported GPU contention. Those results help choose experiments. This audit ran Linux software rendering. Neither measures a base M1's sustained frame time or memory pressure. The generic Apple tier defaults to high, whose preset specifies a 3,000 MB GPU budget before device-specific adjustments. That counter covers only part of the memory used by WebContent, textures, workers and the GPU process. [Device policy](../src/core/quality.js) · [Upstream measurements](perf/findings-2026-09.md)

| First experiments on the actual machine | What would justify a change |
|---|---|
| Fly the same LTFM approach and a dense Bosphorus leg in Safari and Chrome, exterior then cockpit. Compare cold/warm loads and medium/high at the same window size and device pixel ratio. | Record time to controllable flight and instrument readiness, p50/p95 frame time, frames over 50 ms, draw calls and shader stalls. Check runway visibility and readable instruments with matched views. |
| Sweep pixel ratio, shadows/cascades and city/airport LOD one at a time. | A reduction in GPU frame time or landing-area hitches at acceptable visual quality. Use the existing frame pacer and runtime quality controls. Preserve the flight integrator timestep and collision heights. |
| Compare resident imagery limits, city eviction and deferred flight-deck loads over a 20-minute route and repeat approach. | Resident geometry/textures plateau, macOS memory pressure stays acceptable and the second cockpit entry avoids a long stall. Capture WebContent/GPU footprint and system swap along with JS heap. Over-aggressive eviction can cause tile churn. |
| Inspect the first cockpit entry and landing stream with the existing perf tools. | Prefer changes to measured decode, upload or draw costs. KTX2, worker decoding, shared displays, shader prewarming, tiered display updates and LOD swaps already exist. Confirm improvements against baseline after thermal warm-up. |

Use `tools/perf/{load,scenes,soak,webkit-memory,refshots}.mjs` as applicable. Configure the Istanbul route explicitly because several harness defaults target SF. Reference images and their noise floor are generated locally. Browser software emulation can verify functionality while physical M1 measurements decide any preset change. [Performance workflow](perf/plan.md)

## Licensing, attribution and release risks

| Material | Obligation for AeroLab |
|---|---|
| Gökyüzü source, scripts and shaders | Apache-2.0. On redistribution include the license, preserve relevant notices and give modified upstream files prominent change notices. Carry a readable copy of the applicable NOTICE attributions. Upstream also requests a visible credit such as “Based on Gökyüzü by Mehmet Eren Dikmen” with its project link. |
| Original release-pack art, models, imagery processing, textures, sounds and committed minimaps/screenshots | CC BY-NC 4.0. Credit Mehmet Eren Dikmen, identify the source, link the license, indicate changes and retain underlying data credits. Preserve permitted downstream uses. Reassess permissions before connecting the assets to a paid, sponsored or commercially advantageous Academy offering. |
| Geodata | Preserve OSM, Overture and Microsoft credits and ODbL 1.0 obligations for derivative databases, including offering applicable database changes under ODbL when publicly used. Keep Produced Work attribution. Preserve Copernicus DEM and Sentinel notices, EMODnet CC BY 4.0 credit and modifications, DHMİ AIP and OurAirports provenance. SF keeps its USGS, USDA, NOAA and DataSF notices. Retain the navigation-use limitation. |
| Audio exceptions and bundled dependencies | FlightGear-derived A320/737 disconnect cues remain GPL-2.0. Retain corresponding originals/source, credits and GPL text from the pack and `tools/audio/third_party/`. ElevenLabs-generated pack sounds follow the pack terms. Retain third-party Three.js, decoder/transcoder, icon and font notices, including the SIL OFL for B612. |
| Branding and delivery | The Gökyüzü name/logo are reserved. Use AeroLab's own public identity while preserving attribution. Third-party logos, live-site liveries and reference materials do not gain redistribution rights through the code license. Keep the trademark-free release pack as the baseline. |

Before distributing a built site, inventory **the output** against the notices required for the files it actually ships. The build copies Three.js's license, skips underscore-prefixed directories such as `assets/_pack/` and has no explicit copy of the root LICENSE or NOTICE. A license file present in the checkout alone does not establish that recipients will receive it. Review the visible attribution and downloadable license/source materials together. The roadmap treats the missing thumbnails and release notices as packaging work, independent of local flight readiness. [LICENSE](../LICENSE) · [NOTICE](../NOTICE) · [Asset license](../ASSETS-LICENSE.md) · [Data license](../data/README.md) · [Distribution builder](../tools/deploy/build_dist.mjs)
