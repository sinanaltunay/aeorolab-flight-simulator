---
name: game-development
description: Use for simulator architecture, aircraft selection, scenarios, mission flow, HUD, or browser game implementation and regression testing.
---

# AeroLab simulation development
1. Read the applicable CONTRIBUTING.md, CONTRACTS.md, CONTRACTS-IST.md and CONTRACTS-SF.md; inspect current code and task-approved base. If project-management docs exist, read current status and decisions. Do not assume unmerged branches are present.
2. Preserve the existing vanilla ES-module Three.js architecture. Identify the simulation update, input, renderer, mission and UI boundaries before editing. Keep authoritative flight state independent from rendering and UI; route actions through existing commands. No changes to flight/weather physics, avionics or controller mappings unless specifically authorized.
3. Use the current asset manifest, aircraft and region contracts. Keep experiments opt-in with a working original path. Ankara in World Builder 0.1 is synthetic, not operational navigation; no continuous intercity route is implied.
4. Define acceptance using actual player flows: aircraft/region selection, briefing, launch, view changes, pause/resume, restart, debrief. Use a representative A320neo case and existing regression cases. Verify live displays and input parity where affected. Test keyboard and controller navigation when in scope; do not redesign working F710 flight mappings gratuitously.
5. Run relevant tests and npm test when dependencies are available; inspect failures/skips and report the exact exit status. Test browser initialization with existing Playwright or available browser tooling; initialization is not a successful human-flown landing. Do not claim physical hardware tests from cloud runs.
6. Deliver a small reviewable diff, exact reproduction URLs, before/after evidence where relevant, known limitations and rollback path. Keep original assets, main and other task branches unchanged.
Reference (optional, not installed): https://github.com/openai/plugins/tree/main/plugins/game-studio — consult for ideas, not permission to execute bundled tools.
