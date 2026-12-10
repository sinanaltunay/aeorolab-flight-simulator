# Roadmap

Updated 2026-12-10. No fixed delivery dates; exit criteria govern progress.

| Phase | Scope | Status / gate |
|---|---|---|
| 0 | Audit upstream Gökyüzü baseline | Done; 5759299 |
| 1 | Foundation stability, gamepad mapping, diagnostics, packaging | PR #1 open; local M1/F710 and human landing pending |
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
