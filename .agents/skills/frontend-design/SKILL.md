---
name: frontend-design
description: Use for AeroLab landing page, main menu, minimal hangar, flight preparation, settings, HUD and accessible responsive UI.
---

# AeroLab interface quality
- Inspect existing implementation and available approved design docs/Figma references. Preserve working functionality; use original assets with permission. OleoFlight is inspiration for hierarchy and cinematic restraint, not a source of copied art, code or branding. This personal simulator needs no pricing, signup or commercial landing-page bloat.
- Original Aviation direction: matte dark canvas #0B111B, surface #141E2D, elevated #202D3F, text #F5F7FA / #AEBCCD, border #3B4C62, primary #81C8FF, on-primary #091A2A. Prefer restrained contrast, clean typography, light animation and generous spacing; these are concept tokens until actual design review.
- Turkish UI by default; concise navigation and obvious primary actions. Hangar is a minimal aircraft selector/preview, not a separate educational system. Flight preparation should expose supported region, aircraft, start position and validated atmosphere options; do not present unfinished routes/weather as available. Preserve cockpit visibility and avoid costly glass effects.
- Use existing framework and components; do not introduce React, databases, billing, remote analytics, heavy dependencies or new graphics engines without authorization. Treat Figma as design reference, not proof of implementation.
- Check responsive layouts, focus order, keyboard and controller navigation when in scope, touch targets, readable contrast, reduced motion and error/loading/empty states. No decorative inactive controls masquerading as features. Keep visual polish and performance balanced.
- Capture actual screenshots at target desktop size and smaller viewports. Compare with approved design, exercise interactions using available browser tools, check console and report visual differences. Avoid claiming pixel-perfect results without evidence.
Optional reading: https://github.com/openai/plugins/tree/main/plugins/build-web-apps — reference only; do not require plugin-specific tools that may be absent in Cloud.
