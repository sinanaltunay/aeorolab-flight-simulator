# Architecture — initial orientation

This is a high-level map, not a completed source-code architecture audit. Preserve upstream contracts and inspect source before modifying behavior.

- Browser 3D simulation based on Gökyüzü, Three.js/WebGL2.
- Existing root HTML entry points, src/ runtime, data/ resources, tools/ scripts, tests/ automated checks, infra/ deployment-related files.
- Official assets installed locally with tools/assets/fetch_pack.mjs; version 2026.09.25 for the tested Foundation setup. Preserve upstream licenses and checksum validation.
- Node/npm lockfile-based development. Consult package.json and README for exact commands rather than assuming tooling.
- Foundation PR introduces gamepad mapping/calibration and optional diagnostics query parameter; use its technical and hardware checklist docs after merge.
- Mission lifecycle (briefing, start, restart, timeout/retry, scored debrief, exit) must stay functional through UI changes.
- Separate UI shell from simulation state via existing interfaces where possible; exact interfaces and dependency boundaries require a source audit before Phase 2 implementation.
- No hosting architecture selected. Large assets and build size require explicit distribution feasibility and rights review.
