# Roadmap

Updated 2026-12-10. No fixed delivery dates; exit criteria govern progress.

| Phase | Scope | Status / gate |
|---|---|---|
| 0 | Audit upstream Gökyüzü baseline | Done; 5759299 |
| 1 | Foundation stability, gamepad mapping, diagnostics, packaging | PR #1 open; D-mode flight confirmed by owner; remaining qualification and review pending |
| 2A | Design system and main menu | Approved concept; implementation after Phase 1 gate |
| 2B | Education center and mission briefing | Approved concepts; preserve mission lifecycle |
| 2C | Flight HUD and instructor panel | Approved concept; verify cockpit visibility and input |
| 2D | Debrief, free flight configuration, pilot profile, settings | Design pending; validate flows before implementation |
| 3 | Scenario depth, learning feedback, progression | Proposed; Codex leads technical work |
| 4 | Interactive cockpit lab | Deferred; separate scope and feasibility check |
| 5 | Performance and release evaluation | Proposed; deployment depends on licensing, assets, cost and hosting limits |

## Phase 1 exit criteria
- Official pack integrity verified; local server and baseline tests pass (document any exception).
- M1 performance measured with actual graphics settings, browser, FPS/frame pacing and memory observations; no invented target.
- Physical F710 axes, buttons, calibration and flight tested; human landing and debrief verified or blockers documented.
- Review PR #1 and obtain owner merge approval.

## Phase 2 workflow
One screen/flow per small PR. Start from merged baseline, use isolated branches, validate keyboard/controller navigation, readable layout, responsive behavior, and no regressions to mission lifecycle. Compare real screenshots with approved concept references. Design references are not evidence of implemented graphics quality.

## Playtest-driven backlog (2026-12-10)

| Priority | Work | Initial acceptance |
|---|---|---|
| P0 | Controller completeness | Verify D-mode mappings, pause/help, profile persistence, controller-only navigation; avoid breaking working flight controls |
| P1 | Audio mixer | Surface existing master/engine/voice/ATC/ambient controls, verify live changes and persistence; assess extra channels for systems, wheels and instructor |
| P1 | Time-of-day presets | Dawn/day/sunset/night feasibility; preserve physics; validate lighting, visibility and M1 performance |
| P1 | Free flight configuration | Aircraft, available airport/spawn, supported environment presets and clear start flow; no nonfunctional options presented as working |
| P2 | Visual weather | Clear/cloud/fog first; rain/snow/storm only after feasibility; separate from physical weather |
| P2 | Physical weather | Wind direction/speed, gusts and turbulence only after simulation validation |
| P3 | Map expansion | Evaluate Ankara LTAC first as a candidate, then Izmir/Antalya/international regions; verify data rights, pipelines, size and M1 budget |
| P3 | Continuous intercity flight | Separate architecture study; independent regional maps do not establish seamless flight |

### Next Codex task: read-only technical discovery
Trace existing controller, audio, environment and map implementations on Foundation head. Report evidence by file/line, current vs missing behavior, incremental PR boundaries, risks, dependencies and tests. Existing pause/help mapping and five audio categories are implemented in source; verify actual exposure and D-mode indices rather than duplicating them. Investigate lighting/fog and fixed sun, then visual vs physical weather separately. Assess Ankara and regional streaming feasibility without downloading data. No code changes, commits, pushes, merges, paid services or physics modifications. Physical testing remains owner-led.
