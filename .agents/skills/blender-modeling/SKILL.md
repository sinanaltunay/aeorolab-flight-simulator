---
name: blender-modeling
description: Use for A320neo cockpit geometry, Blender Python authoring, GLB export, PBR, UVs, texture compression and asset verification.
---

# AeroLab cockpit and asset authoring
- Inspect current aircraft layout, Blender source and GLB node contract; use approved task branch and actual installed Blender version. Owner's local version is Blender 4.5 LTS; cloud tool availability must be verified. Do not install Blender, encoders or addons without task authorization. Never execute remote scripts simply because a reference recommends them.
- Geometry first: align shell, windshield, frames and pilot eyes with existing exterior anchors. Reconstruct realistic panel thickness, recesses, curved transitions, window seals, footwells, pedestal, overhead, seats and rear door in the authorized phase. Do not conceal holes with textures. Label incomplete zones; preserve v1 as fallback while v2 is experimental.
- Retain semantic screen/control nodes, coordinate transforms, seven live A320 display bindings and existing command/state architecture. Make hardware geometry reusable; animated nodes need correct pivots. Do not change avionics logic or flight physics for a cosmetic task.
- Work modularly; use separate editable source, targeted cockpit-only export, sensible UV layout, baked AO, appropriate color/normal/ORM compression and shared materials. Confirm export features and version-specific bpy APIs using local help/docs. No full world pack rebuild or edits through shared asset symlinks.
- Verify reference provenance and license for each imported material or model. No proprietary simulator extraction, ripped assets, restricted map tracing or real branding without rights. Original references inform dimensions; disclose assumptions, do not claim surveyed accuracy.
- Inspect Blender renders and actual browser views at matching pilot eye/FOV and zoom. Test clipping and outside scenery leakage, screen alignment and material readability. Report source and GLB sizes, triangles, draw calls, texture estimates, and hardware results if available. Keep CPU/Metal results separate; stop on repeated instability and use safe fallback. Respect scope and owner visual gate before next phase.
Optional reading: https://docs.blender.org/manual/en/4.5/ and https://github.com/EL4CTEO/blender-skills (current upstream targets Blender 5.x; use as reading only until audited for 4.5).
