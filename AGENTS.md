# AeroLab agent working agreement

Read this file and docs/PROJECT_STATUS.md, PROJECT_VISION.md, ROADMAP.md and DECISIONS.md before working. Existing upstream CONTRIBUTING.md, licenses and technical contracts remain applicable. This is a personal, non-commercial educational simulator, not certified flight training.

## Coordination
- Sinan is product owner and approves scope, design and merges. ChatGPT coordinates and reviews; Codex primarily handles simulation/scenario architecture; Antigravity primarily handles UI and local hardware tests. Assignments can change by explicit agreement.
- Fetch refs and inspect git status and existing PRs before starting. Use a separate branch from the agreed base for each task. Do not duplicate active work or overwrite uncommitted changes. Declare file ownership when work overlaps.
- Do not merge, force push, rewrite shared history or push without explicit task authorization. Never modify main directly. A PR must describe scope, tests, screenshots if relevant, limitations and follow-up.
- Keep changes narrow; preserve flight physics, contracts and existing behavior unless explicitly tasked. Run relevant tests and report skipped/failed checks truthfully.
- Use official authorized assets; retain all notices, attribution and license terms. Do not commit downloaded asset packs, build output, secrets or personal files. Confirm rights before adding branded assets.
- Local agents work within the project directory. No sudo, system-wide installs, destructive operations, external exposure or paid services without owner approval. Routine project commands may run under configured permissions.
- Report simulated versus physical testing separately. Never infer actual hardware compatibility from synthetic tests.
- Update PROJECT_STATUS and decision records when significant changes land; GitHub PRs/issues remain the durable evidence. Do not claim a merge or test without evidence.
