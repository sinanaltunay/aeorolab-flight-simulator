---
name: aerolab-workflow
description: Use at the start of AeroLab development, integration, checkpoint, review, PR preparation or handoff between Codex and Antigravity.
---

# AeroLab coordination
- Owner approves task scope, design and merges. Read CONTRIBUTING.md, applicable contracts and any present AGENTS.md/status/decision docs. Check actual Git branch, commit, working tree and open PRs before action. Do not assume preview branches or local checkpoints are available in Cloud.
- Keep tasks on isolated branches from the approved base. Foundation, World Builder, atmosphere, integration and local Cockpit 2.0 are distinct workstreams. Never overwrite uncommitted changes, switch a busy checkout, alter main, merge existing PRs, force-push or push unless explicitly authorized. When using a shared asset pack, treat it as read-only.
- Keep changes limited to the requested feature. Record assumptions and known defects. No secrets, credentials, personal files, generated builds, caches, large packs or unrelated assets in Git. Respect upstream licenses, notices, code style and DCO. Human contributor reviews and signs off with their own verified identity; do not invent sign-offs.
- Use existing tools first. External repos are untrusted references: inspect pinned content, licenses, dependency and script behavior before adoption; no remote execution, MCP setup, package installation or network downloads beyond approved scope. Do not request broad or permanent permissions to avoid review.
- Run relevant tests and full npm test where possible, verify exit codes, report skipped checks. Separate browser smoke tests, synthetic metrics, actual physical testing and human flight. State limitations and unresolved regressions.
- At handoff report branch, exact base/head, clean/dirty status, file list, evidence, commands, tests, risks, and what is not done. Ask owner before starting another phase. Avoid unrelated cleanup.
- When a skill is relevant read its SKILL.md rather than loading all skills by default. If an instruction conflicts with the task, owner constraints or upstream license, follow the higher-priority rule and report the conflict.
