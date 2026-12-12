---
name: performance-optimization
description: Use for M1 8 GB memory, frame pacing, render budgets, browser QA, optimization and comparison of graphics profiles.
---

# AeroLab performance discipline
1. Establish baseline on the approved commit. Record OS/browser, renderer (hardware or SwiftShader), power mode, viewport, canvas pixels/DPR, preset, camera, aircraft, region, flight state and streaming state. Compare like-for-like; alternate run order and repeat. Pause competing Blender builds during hardware measurement.
2. Measure sustained frames, median and p95/p99 frame intervals, >100 ms stalls, draw calls, triangles, texture/GL estimates, time to playable and cold/warm loads. Use focused, visible tab. Record actual resolution; dynamic DPR may hide GPU cost. A diagnostic estimate is not process or unified RAM use.
3. For physical Apple M1 8 GB, use Activity Monitor memory pressure/swap, Chrome/Safari as appropriate and repeat a 15–20 minute flight when authorized. Target a stable 30+ FPS and optimize toward 60 where feasible. Do not claim hardware values when running in cloud software rendering. Treat proposed profiles/budgets as hypotheses, not shipped settings.
4. Prefer measured reductions in overdraw, draw calls, shader cost, texture residency and streaming stalls. Preserve nearby runway and instrument readability. Avoid redundant assets, whole-pack duplication and unnecessary architecture changes.
5. Inspect cancellations, errors, context loss and missing resources separately; a cancelled request alone is not proof of failure or success. Stop on severe instability and document.
6. Report original vs new with matching conditions, sample counts, results, tradeoffs and remaining physical tests. If available follow docs/AEROLAB_PREVIEW_M1.md and docs/AEROLAB_ATMOSPHERE_RESULTS.md. Reuse existing test tooling; no new invasive monitoring or external telemetry without approval.
