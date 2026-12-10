# AeroLab Flight Simulator development roadmap

**Deliver the first training feature as a single local A320neo lesson at Istanbul Airport.** The existing manual landing mission already loads a runway-specific approach, a working aircraft and a scored objective. Building on that path gives the Academy a small, reviewable increment while keeping free flight, both maps, all five aircraft and the island simulator available. The milestones below are proposals. The [Phase 0 audit](AEROLAB_TECHNICAL_AUDIT.md) records what actually ran.

| Milestone | Depends on | Deliverable | Decision to proceed |
|---|---|---|---|
| 0. Record the baseline | Audited revision and authorized pack | Reproducible local flight, test inventory and known gaps | Local development baseline verified. Use it for comparison. |
| 1. Qualify play and packaging | 0 | Release-pack-only build, usable menu artwork/fallback, artifact notices and a repeatable browser smoke | Accept the build, license inventory, physical controls and M1 measurements before promising supported hardware or sharing a release. |
| 2. Author one Academy lesson | Local baseline and reviewed learning objectives | Versioned lesson definition for the existing LTFM approach | Instructors can identify what the simulation can observe and reproduce each pass, retry and go-around case. |
| 3. Assess and debrief locally | 2 | Rubric evaluation, evidence timeline and repeatable debrief | Replaying the same evidence produces the same outcome. Existing mission and free-flight results retain their semantics. |
| 4. Pilot an Academy integration | 1 and 3, plus approved data and asset use | Small opt-in integration for the reviewed lesson | Offline attempts, retries, version changes and delivery failures have tested outcomes. |
| 5. Extend coverage | Accepted pilot | A second lesson using different objectives | Reuse is demonstrated across two lessons before expanding the curriculum or redesigning the interface. |

## 1. Qualify the baseline

1. **Make the pack-only build reproducible.** From a fresh checkout and the official release pack, exercise the menu, A320neo free flight at LTFM 35L, and `ist-ltfm-inis`. Handle missing `renders/aircraft` in the builder, or generate authorized artwork locally. Verify the five menu cards remain selectable. Put the resulting static output behind the documented local server and run the same smoke against it. Archive source revision, lockfile, release tag, manifest digest, browser and commands. Keep the artifact license inventory with the build.
2. **Add the missing regression at its true boundary.** CI already runs Node 22 and 24 across the full suite. Add a pack-backed smoke in a job with access to an authorized cached pack. Assert map, aircraft, runway, mission briefing-to-run transition, physical-state change, cockpit attachment and screen bindings. Distinguish an unavailable fixture from a passing test. Reuse the same asset download across jobs. For terrain-authoring changes, generate the missing SF height comparison inputs in a separate asset test job.
3. **Measure the real M1.** Use a base Apple M1 with 8 GB, record OS/browser versions, power mode, resolution and pixel ratio. Use Safari and Chrome for a cold LTFM start, a warm restart, cockpit entry, an approach and a 20-minute Istanbul route over the city. Repeat each short case at least three times. Report time to player control, p50/p95 frame time, long-frame count, memory pressure/swap, browser and GPU process footprints, context loss and visual regressions. Record cold and warm results separately.
4. **Agree a hardware gate.** A proposed starting target is sustained 30 fps with a p95 drawn-frame interval under 40 ms during settled approach, no context loss over the soak and readable instruments at the tested resolution. Review the baseline with the Academy before adopting that target. Tune one of pixel ratio, shadows, resident imagery, city distance or cockpit upload timing at a time. Compare against identical flight traces and the project's visual references. Keep terrain contact, obstacle samples, input response and physics substeps covered by regression tests.
5. **Verify a DualSense on that Mac.** In Safari and Chrome, record USB and Bluetooth results for standard mapping, axis direction, neutral drift, trigger travel, held-button edges, pause/view, connection loss, reconnect and immediate keyboard takeover. Check menu and briefing interaction separately from in-flight control. Record unsupported actions, such as browser-reserved buttons. If a device reports a nonstandard mapping, scope a small input adapter with fixtures for that mapping. Preserve keyboard and touch behavior.

**Exit evidence:** a runnable local and packaged A320neo flight, a completed human-flown approach through debrief, a reproducible on-device performance record, input results by browser/transport and a distributable attribution inventory. Record any hardware limitation on the support matrix before release. Use the [existing build](../tools/deploy/build_dist.mjs), [QA tools](../tools/qa), [performance harnesses](../tools/perf) and [input tests](../tests/input-layout.test.mjs).

## 2. Author the first lesson

Use the existing `ist-ltfm-inis` plan and LTFM 35R geometry for an opt-in **stabilized approach and landing decision** lesson. Keep its existing mission ID, daily seeds, scoring and unlock behavior for current players. Give the Academy lesson a separate ID and revision. An instructor should specify the maneuver, conditions, altitude reference, target configuration, acceptable deviations, timing window, assist policy and when a go-around is correct.

| Proposed lesson field | Existing implementation to reuse | Acceptance test |
|---|---|---|
| Lesson ID, version, prerequisites, learning objective | Per-map mission catalog, briefing and aircraft/start selection | Old deep links and stored progress still resolve. Unknown versions fail explicitly in the Academy adapter. |
| Aircraft, map, runway end, spawn, seed | `planMission`, `resolveStart`, Istanbul runway data | Identical inputs produce the same spawn and runway. Use end-specific elevation and displaced thresholds where applicable. |
| Phase sequence and decision options | Existing objectives, simulation clock, hold/reset and go-around evaluator | Briefing/pause cannot earn time toward a criterion. A retry clears timers, evidence and scheduled events. A valid go-around follows its own completion path. |
| Rubric and required evidence | Flight sample, landing score components, assist flag | Passing, failing and boundary traces have instructor-reviewed expected outcomes. A late correction cannot erase an earlier required decision. |
| Briefing and feedback | Existing mission card and results presentation | Learner can identify the objective, what happened, when it happened and what to practice next. |

Start with local data and an adapter that builds the existing runtime plan. Add a pure objective evaluator only for a criterion the engine cannot already express. Classify each signal as modeled, approximate or unavailable. Grade only observable behavior. For example, visual agreement between the cockpit gear lever and its animation is a poor independent cross-check because both may read the same state. Compare the requested lever position, modeled deployment and recorded flight phase. [Istanbul lesson catalog](../src/missions/ist/catalog.js) · [Objective evaluators](../src/missions/objectives.js)

## 3. Produce an evidence-based debrief

Sample values at a bounded rate and record discrete transitions with simulation timestamps. Start with distance to threshold, AGL, IAS, vertical speed, lateral deviation, configuration and assist mode where available. Publish the unit and reference for every field. Store one local attempt per run with lesson, rubric, engine and data revisions. The debrief should identify the first sustained deviation, the learner's response, the landing or go-around outcome and the relevant rubric rule.

Drive the evaluator with recorded pass, unstable-then-go-around, late recovery, bounce, pause, retry and incomplete-data cases. Compare results across different render cadences. Reuse the current landing metrics for touchdown evidence. Keep educational completion distinct from the game's local stars and leaderboard maxima. Have an instructor fly the cases and reconcile disagreements between simulator data and evaluator results before adding more lessons. [Landing scoring](../src/missions/landing-score.js) · [Mission runtime](../src/missions/runtime.js)

## 4. Integrate with AeroLab Flight Academy

Define the integration contract after local assessment is accepted. Begin with an exported, versioned attempt summary. Agree with the Academy on learner identity, consent, retention, deletion and whether raw flight samples are needed. For a network pilot, use a scoped authenticated endpoint and a unique attempt ID for idempotent submission. Test offline completion, duplicate delivery and an Academy outage. Keep public scoreboards and usage telemetry out of the learner record. The saved attempt should remain available locally after an interrupted upload.

Before any external pilot, review the intended Academy use against the asset pack's non-commercial terms, verify the built artifact includes applicable notices and source materials, and use AeroLab-owned public branding. Review navigation data and fidelity with the instructor for the precise exercise. Make instructional claims only for the validated scope. [Asset terms](../ASSETS-LICENSE.md) · [Attribution](../NOTICE) · [Map-data terms](../data/README.md)

## 5. Expand only after a second exercise works

Use the A320neo `ist-aktarma` transfer as a second candidate for route management. It exercises departure, LNAV and arrival with a different evidence shape from the landing lesson. Compare both exercises before generalizing branching, authoring tools or instructor dashboards. Propose flight-model changes separately when a repeatable discrepancy blocks a learning objective. Each proposal should include a trace, an authorized reference, an agreed tolerance and adjacent-aircraft regression results.
