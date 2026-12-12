# AeroLab World Builder 0.1

Foundation base `a71d0bd80dfdbd9870953647859f41c5a66aa265`. Use the local release-pack installation and Node 24.
The A320neo is the default on a fresh Ankara menu. Existing aircraft, saved choices and the original two maps remain available.

## Try the preview

Run `npm start` and open the local server with one of these query strings.

| Query | Start |
| --- | --- |
| `?map=ank` | Ankara free-flight menu |
| `?aircraft=a320neo&spawn=LTAC-03L` | On 03L, 45 m beyond its displaced landing threshold |
| `?aircraft=a320neo&spawn=LTAC-03L-FINAL` | 8 km final to 03L |
| `?aircraft=a320neo&spawn=LTAC-21R` | On 21R |
| `?aircraft=a320neo&spawn=LTAC-21R-FINAL` | 8 km final to 21R |

**Prototype only.** The menu and loading screen say “Prototip · Temsili arazi”. The local grid map,
field colours, runway markings and interpolated grade are placeholders. There is no Ankara DEM,
satellite imagery, water mask, other runway, taxiway, terminal, surveyed obstacle, validated lighting,
ILS dataset or mission. Magnetic declination is a zero placeholder. The airport centre and elevation
represent this strip's midpoint and higher end. The rendered field covers the configured rectangle
with some padding from its rotation. It ends outside that area. Keep flights near the strip.
There is no region handover or continuous İstanbul–Ankara route.

## Geometry and uncertainty

The input is [OurAirports runways.csv](https://github.com/davidmegginson/ourairports-data/blob/b025de815aa02d2f0e4de740fb469f73d130e5ce/runways.csv),
record 239304, [public domain](https://github.com/davidmegginson/ourairports-data/blob/b025de815aa02d2f0e4de740fb469f73d130e5ce/LICENSE).
Only the selected values are stored. See [map notices](../data/README.md). Upstream code, assets and map
licences remain in force. The Turkish DHMİ chart could not be accessed (HTTP 403). OurAirports is a
community source. Current identifiers, surveyed threshold positions, elevations and operational
status still need independent verification against an authorized current AIP. Do not use this for navigation.

| End | Latitude, longitude | Source elevation | Source course | Displacement |
| --- | --- | --- | --- | --- |
| 03L | 40.117802, 32.983700 | 3,100 ft / 944.88 m | 36° true | 1,148 ft / 349.9104 m |
| 21R | 40.142399, 33.007198 | 3,123 ft / 951.8904 m | 216° true | Blank, assumed zero |

- The listed 11,125 × 148 ft converts to 3,390.90 × 45.1104 m. An independent WGS84 inverse
  using `pyproj.Geod` on those same endpoints yields 3,386.804 m and 36.245° / 216.260°.
  The discrepancy is 4.10 m. Preserve the endpoints. UTM zone 36N gives 3,385.449 m
  and 36.255° / 216.255° grid courses. The engine field `headingTrue` uses grid north,
  and `headingGeo` retains the source value.
- Treat the coordinates as pavement ends and the reported elevations as threshold heights.
  The synthetic surface stays level outside the thresholds and rises linearly between them.
  This is an approximation, especially over the displaced section.
- Starts use existing autopilot conventions. The landing threshold is offset inward once.
  The final targets 300 m past it at 3°, giving initial altitudes of 1,379.865 and 1,386.875 m MSL.
  WGS84 forward calculations from the same data differed from the grid positions by at most
  0.16 m on the ground and 3.20 m on final, consistent with UTM scale. These are geometry checks,
  not independent observations of airport conditions or flight qualifications.

## Add a region

1. Copy [ank.json](../tools/geo/regions/ank.json) into `tools/geo/regions/<id>.json`.
   Use a unique 2–16 character lowercase ASCII id starting with a letter. Leave `sf` and `ist` alone.
   Use a descriptive name and record the input source, version, permissions and assumptions.
2. Use `template` while collecting data. Use `prototype` for exactly one airport and one strip.
   Use `prepared` for offline compilation of multiple airports or runways. Prepared data needs a
   dedicated renderer/map module or a qualified terrain and airport pack before registration.
3. Provide a WGS84 origin, a northern UTM CRS (`EPSG:32601` through `EPSG:32660`) and
   `bboxLonLat` in west, south, east, north order. Stay within the nominal zone and ±57,344 m
   of the origin on both axes. The frame uses metres east, up (MSL), south. All starts must fit.
4. Set `terrain.spacingMeters` to 100–2,000 m for the synthetic field. The diagonal may span
   at most 256 steps. `heightLevel` (7–10) and `imageryLevel` (5–8) control the optional Python
   terrain pipeline. Level 8 height is an 8 m grid and level 6 imagery is 4 m/pixel. These settings
   do not create source detail. Set `approachMeters` to 1,000–30,000 m.
5. List the covered airports by ICAO, three-letter code and name. Supply runway length and width
   in feet, asphalt or concrete surface, reciprocal end identifiers, decimal-degree coordinates,
   true courses, elevations and displacements in feet. The compiler checks projected length to
   1%, true orientation to 2°, and usable length over 600 m. Check aircraft suitability separately.
6. Run the compiler from the repository root. Substitute the new id for `ank`. Only `--write`
   overwrites files, specifically `data/<id>/region.json` and `runways.json`. Review both files.
   A template cannot be written. The builder never fetches assets.

```sh
node tools/geo/world-builder.mjs --check rjtt rjaa
node tools/geo/world-builder.mjs --write ank
node tools/geo/world-builder.mjs --check ank
node tools/geo/world-builder.mjs --report ank ist sf
```

7. Add an entry alongside Ankara in [the registry](../src/maps/index.js). For example, a
   hypothetical single-strip preview would use the following entry after validation.

```js
registry.register({
  id: 'demo', name: 'Demo', title: 'Demo · Prototip · Temsili arazi',
  airports: ['TEST'], prototypeRegion: true, preferredAircraft: 'a320neo',
});
```

   Explicit ICAO routes take priority over the legacy Turkish airport fallback. Custom modules
   can add unique uppercase mission/spawn `prefixes` and a lazy `load: () => import('./demo.js')`
   following the İstanbul module contract. The query order remains explicit map, mission, resume,
   aircraft/spawn, then stored choice. Changing a menu selection loads metadata only. Once a
   flight starts, its map owns the world, projection and navigation tables for that page.
8. Check the source data licence, add attribution to the UI and distributed notices, then run
   the checks below. Keep templates out of the registry. Review new downloads and their sizes
   before fetching imagery, terrain or urban data.

## Offline pipeline and storage

With the repository's Python geo dependencies (NumPy, pyproj, Shapely and mapbox-earcut),
`GEO_REGION=ank python tools/geo/terrain_common.py` prints the tile plan without fetching data.
The height and imagery settings feed the existing 131,072 m root, with aligned core and mid zones.
Copernicus and Sentinel are source selections only. Their acquisition scripts, coverage, water,
vertical datum, resampling, licences and notices require region-specific review before use.

The optional `GEO_REGION=ank python tools/geo/airports_build.py` writes generic pavement and
illustrative light geometry under `assets/ank/airports/`. Run it only in a scratch checkout.
It uses the existing exporter and requires no OSM download. It produced 48,933 bytes across
four temporary files in validation. The preview ignores those files. Leave them out of deployments.
The packager includes files under regional asset directories, even if the runtime never requests them.

| Region | Local data bytes | Regional asset bytes | Regional asset files |
| --- | ---: | ---: | ---: |
| ank | 2,488 | 0 | 0 |
| ist | 135,327 | 923,924,751 | 20,008 |
| sf | 86,556 | 1,891,348,983 | 30,248 |

The report counts regular files under each regional directory, including any local caches. It excludes
shared aircraft, common code and runtime GPU allocations. It rejects empty files, checks pack terrain
indices and checks airport manifests, array ranges and binaries. It does not verify every terrain tile
or hash. `--check` also catches stale compiled data. The Ankara renderer generates two meshes
(17,466 triangles, 1,886,328 bytes of vertex attributes) and one schematic at runtime.
These are geometry counts, not process memory, GPU memory or an M1 benchmark.

## Tokyo preparation

Both starter files use approximate planning bounds in UTM 54N. Neither contains surveyed airport data.

- [Haneda](../tools/geo/regions/rjtt.json) needs a shoreline and water mask matched to the survey
  date, correct reclaimed airport islands and the offshore runway, and checks that Tokyo Bay water
  cannot cover airfields. Prioritize approach lights and bridges before dense metropolitan scenery.
- [Narita](../tools/geo/regions/rjaa.json) needs inland elevation, parallel runway displacement,
  approach clearances, terrain transitions and vegetation. Verify current works before freezing geometry.
- Start with separate packages. Stream low-detail outskirts first and bound high-detail urban tiles
  by approach distance. A joint Tokyo map needs a common origin and a measured memory budget.
  Never load both packages simply because the airports share a UTM zone.

## Verification

```sh
npm test
node tools/deploy/build_dist.mjs --out /tmp/aerolab-world-review
node tools/serve.mjs 5175 --root /tmp/aerolab-world-review
# In a second terminal, use an installed Chromium or Playwright's bundled browser.
CHROMIUM_PATH=/usr/bin/chromium node tools/qa/world-builder.mjs http://localhost:5175/ --software
```

Choose a fresh build directory because the packaging tool clears its output. Do not pass
`--assets-from`. The test expects locally installed release assets. Set `QA_OUT` to an existing
directory to capture screenshots. It distinguishes browser cancellations from HTTP/network errors.
Run the full tests after changing registry or menu behavior, including the old map and mission tests.
For Apple M1 / 8 GB qualification, compare cold and warm loads, memory pressure, frame times and
map zoom on the owner’s device. Check both thresholds and the edge of coverage before adding scenery.

### Validation record for 0.1

- Node 24 ran all 27 test files with exit code 0. The log contains 1,342 PASS lines and one
  SKIP. The San Francisco terrain source comparison needs `assets/sf/terrain/h/`, which the
  release-only install omits. The compressed `hz/` data is installed.
- The production packager completed with 50,804 files and 2.93 GB of logical output in a
  temporary directory, using existing assets. The official asset pack was not rebuilt.
- Local Chromium with SwiftShader reached the Ankara menu and the full A320neo model at
  each LTAC start, LTFM 35L and KSFO 28R. Each Ankara case requested only its two regional
  JSON paths. Neither original flight requested Ankara data. No console exception, HTTP
  failure or non-cancellation network error was observed during the checked interval.
- The final run logged seven `net::ERR_ABORTED` events. The 21R starts each cancelled one
  A320neo GLB request. The ground case also cancelled two Basis transcoder requests.
  LTFM cancelled one buildings GLB and two shared textures. Initialization completed in each
  case. The test does not establish the cause or verify every background texture.
- No physical Mac, controller, manual landing, airport survey or sustained performance test
  was performed. No Antigravity-owned modules or aircraft physics were changed.
