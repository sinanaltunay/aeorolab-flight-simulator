# AeroLab Agent Toolkit (v0.1)
This repository-scoped pack contains six original, text-only Agent Skills for Codex. It does not install the Game Studio or Build Web Apps plugins, third-party packages, MCP servers or executable scripts. No external source text or code has been vendored.

## Use
Codex discovers repository skills under `.agents/skills/<name>/SKILL.md` in supported environments. Select a checkout containing this pack and start a new task. Explicitly ask for a skill (for example `$threejs-rendering`), or request that the agent read its path. Check that Codex actually lists or reads the skill before relying on it. Cloud/plugin feature availability varies; the plain Markdown instructions are a fallback. Antigravity discovery is not assumed: point it to the relevant file explicitly after its active task finishes.

| Skill | Example task |
| --- | --- |
| game-development | A320 mission/briefing or simulation architecture |
| threejs-rendering | Atmosphere, shaders, shadow changes |
| blender-modeling | Cockpit geometry and optimized GLB pipeline |
| frontend-design | Minimal hangar, landing and flight setup |
| performance-optimization | Comparable M1 and browser performance tests |
| aerolab-workflow | Isolated integration and checkpoint reviews |

Keep the existing AGENTS.md working agreement (when present) and upstream CONTRIBUTING.md/contracts authoritative. The toolkit is proposed separately from the project-management PR and runtime branches. It will not become available in main or other branches until integrated by the owner.

## Reference and compatibility review
- OpenAI [Game Studio](https://github.com/openai/plugins/tree/main/plugins/game-studio) and [Build Web Apps](https://github.com/openai/plugins/tree/main/plugins/build-web-apps): official workflows, optional tools and stacks are not assumed in Cloud. Adopt general methods rather than installing entire plugins; no files copied.
- [Three.js Skills](https://github.com/wolffe/three.js-skills): MIT repository; external examples can target a different engine version. AeroLab Foundation declares Three.js ^0.186.0. No external scripts or skills installed.
- [Blender Skills](https://github.com/EL4CTEO/blender-skills): MIT repository targeting Blender 5.3 in current README. Owner has Blender 4.5 LTS; compatibility unverified. Do not run its installer or addon.
- [Codex skill directory guidance](https://developers.openai.com/api/reference/cli), [Agent Skills format](https://developers.openai.com/plugins/concepts/skills), [skill evals](https://developers.openai.com/blog/eval-skills). Use version-matched official docs.

## Verification before adoption
1. Inspect each SKILL.md and its frontmatter; no executable scripts, dependencies or external tool credentials are included.
2. In a fresh Cloud task on this branch, ask Codex to identify skills relevant to a hypothetical atmosphere change, then read the chosen skill and produce a read-only plan. Expect rendering and performance guidance, no installs, pushes, or unsupported hardware claims.
3. Repeat for a cockpit export or UI task. Verify it selects the matching skill without reading all unrelated skills. A real task should retain owner scope, upstream contracts and testing gates.
4. Compare against a no-skill plan; revise descriptions or instructions if the pack adds overhead without improved decisions. Actual Cloud discovery and effectiveness remain unverified until tested.
5. Owner reviews the original documentation and handles any required DCO sign-off before merge. Do not merge a draft merely because it contains no runtime changes.
