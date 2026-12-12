---
name: threejs-rendering
description: Use for Three.js WebGL2 rendering, atmosphere, lighting, shadows, shaders, PBR materials, texture streaming and GPU resource changes.
---

# AeroLab rendering
- Inspect package.json and lockfile for installed Three.js version (Foundation/Preview use r186); consult version-matched upstream docs or Context7 if actually available. Check existing GLSL injections, SunLight, sky LUT, fog, environment maps, shadow atlas, terrain materials and resource lifecycle before changes.
- Retain WebGL2 as the baseline. Keep current rendering default unless owner approves a change after physical tests. Use opt-in experiments; WebGPU is a separately authorized compatibility spike, not an automatic migration.
- Preserve flight/weather simulation, exterior models and cockpit-specific behavior outside approved scope. Avoid new fullscreen passes, large buffers, global shader changes or asset downloads without measuring their cost and obtaining approval when required.
- For atmosphere compare the same scene, camera, aircraft, viewport, DPR, graphics profile and settled streaming state. Separate the numerical accuracy of the optical model from perceptual quality. Inspect sun glare, aircraft readability, runway markings and displays; avoid hiding geometry defects with lighting.
- Keep linear/sRGB handling, texture compression, emissive displays and shadow resources consistent with existing contracts. Verify shader compilation in actual browser, not only syntax; release temporary render targets and listeners when appropriate.
- Follow the performance-optimization skill for measurements. Report median/p95 frame times, draw calls, triangles, actual resolution and estimated allocations; note browser cancellations separately from failed delivery. Do not assert hardware speedup from software Chromium.
- Review the original path and experimental path, run tests and report regressions. If present read docs/AEROLAB_RENDERING_AUDIT.md and docs/AEROLAB_ATMOSPHERE_RESULTS.md.
Optional reading: https://threejs.org/docs/ and https://github.com/wolffe/three.js-skills (external examples may target a different Three.js release; no scripts installed).
