# Visual Leap 1.0 — San Francisco Bay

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
