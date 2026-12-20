# AGENTS.md — AFOW: The Ash War

This is the operating contract for every agent working in this repository.

## Read order

1. `AGENTS.md` (this file)
2. `STATUS.md`
3. `docs/roadmap.json`
4. `docs/COST_MODEL.md`
5. `docs/AGENT_WORKFLOW.md`
6. `PLAN.md`
7. `docs/ART_DIRECTION.md`
8. `docs/TECH_TIMELINE.md`
9. `docs/DECISIONS.md`

## Mission

Build and deploy **AFOW: The Ash War** to GitHub Pages: a complete, original, single-player browser strategy game with an interactive encyclopedia and a fictional WMD laboratory.

- Political frame: alternate 1983.
- Technological frame: retrofuturistic hard sci-fi, 50–70 years after 2026 (about 2076–2096), unevenly distributed.
- Visual frame: a 1983 command archive looking at 2076–2096 hardware.
- Multiplayer, accounts, and a backend are out of scope for 1.0.

## Non-negotiables

1. **Cost is the clock.** There are no human dates or durations. Every milestone has a cost cap in MXN. Finish as soon as the milestones pass.
2. **Budget: 300 MXN total.** 250 MXN is allocated to milestones; 50 MXN is reserve for GPT-6.3 Astra gate reviews and rework. Never exceed a milestone cap silently. If remaining budget drops below 20%, stop and report.
3. **Models.** DeepSeek V4.1 Flash 1214 is the primary agent. GPT-6.3 Astra is for minimal gate review only (see `docs/AGENT_WORKFLOW.md`). The user is the owner and final authority.
4. **No paid assets, custom domains, or paid services.** Use free tiers, procedural SVG/CSS, open fonts, and the `github.io` URL.
5. **No real weapon engineering.** No real specifications, blueprints, targeting data, bio/chem agent designs, or actionable instructions. All systems are fictional and abstract. Include the in-game disclaimer.
6. **Tech is not 1983 hardware.** The 1983 frame is political and archival. The systems are 2076–2096 hard sci-fi. Do not regress the tech tree to Cold War equipment.
7. **Originality.** Original names, emblems, and art. No real flags, real insignia, or copied game assets.
8. **Architecture.** Pure TypeScript simulation engine in `src/engine`, data in `src/data`, React UI in `src/ui`/`src/components`, styles in `src/styles` or colocated CSS. No React inside the engine.
9. **Verification before claims.** Run `npm run build` and the relevant tests before saying something works. A plan, a file, or a successful command is not proof of a finished milestone.
10. **State updates are part of the work.** After each milestone, update `docs/roadmap.json`, `docs/cost-ledger.json`, `STATUS.md`, and any changed docs.
11. **Commits.** Small, descriptive commits on `main`. The build must pass before push. CI must be green before the milestone is marked done.
12. **Stop and report** if: the budget is below 20%, a milestone cap would be exceeded, a required decision is irreversible, or the work would require a real-world sensitive capability.

## Work loop

1. Read the state files.
2. Pick the first `pending` milestone in `docs/roadmap.json` whose dependencies are `done`.
3. Set it to `in_progress`; set `STATUS.md` to the same milestone.
4. Execute the smallest verified increment. Use tests first where practical.
5. Run build, tests, content validation, and the relevant acceptance checks.
6. Measure cost with `node scripts/cost-report.mjs`; add an entry to `docs/cost-ledger.json`.
7. Commit and push. Wait for CI and verify the live URL if the milestone touches the deploy.
8. Mark the milestone `done` only when every acceptance criterion is met. Otherwise leave it `in_progress` or mark it `blocked` with a concrete reason.
9. Update `STATUS.md` and the roadmap. Move to the next milestone.

## Quality gates

- TypeScript build passes.
- Tests pass (Vitest once M1 introduces them).
- Content validation passes: all codex links resolve, no missing references, no placeholder IDs.
- Live GitHub Pages URL loads the current build.
- No real weapon specifications or sensitive technical detail.
- No paid dependency or service added without owner approval.
- The engine has no UI imports; the UI has no hidden game-rule logic.

## Escalation

Ask the owner only when a decision is irreversible, taste-driven, or changes scope/budget. Otherwise choose the option that best fits `PLAN.md` and `docs/DECISIONS.md`, record the choice in `docs/DECISIONS.md`, and continue.

## Stop conditions

- Remaining budget below 60 MXN (20% of 300).
- A milestone would exceed its cost cap.
- A GPT-6.3 Astra review would exceed the 50 MXN reserve.
- A blocker cannot be resolved within the milestone scope.
- The work requires real-world weapon design, real bio/chem agents, or private data.

When stopping, update `STATUS.md` with the exact reason, the spent amount, and the next action. Do not silently continue.
