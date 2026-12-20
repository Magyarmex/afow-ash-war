# Status

**Current milestone:** M1 — Engine core and data model (ready to start)
**Last completed:** M0 — Foundation, docs, live shell (done)

## Done

- Public repository: `Magyarmex/afow-ash-war`.
- Vite + React + TypeScript scaffold.
- `PLAN.md`, `ROADMAP.md`, `AGENTS.md`, `STATUS.md`, and the full `docs/` set.
- `scripts/cost-report.mjs` for measured session cost.
- Title screen with the 1983 archive / 2076 hardware visual language.
- GitHub Actions Pages workflow.
- Live shell verified at <https://magyarmex.github.io/afow-ash-war/>.
- G0 passed.

## Measured cost

| Item | Value |
|---|---:|
| Budget total | 300.00 MXN |
| Reserve | 50.00 MXN |
| Milestone envelope | 250.00 MXN |
| Measured spend so far | 6.05 MXN |
| Remaining | 293.95 MXN |
| Current session | `session-1c3a07fc-e9dd-45ea-bcb1-0196e8a80787` |

The 6.05 MXN figure is the measured cost of the concept, planning, repo foundation, title screen, push, Pages setup, live verification, and the visual-reference title-screen revision at the current DeepSeek rates. See [docs/cost-ledger.json](docs/cost-ledger.json).

## Next action

Start M1: define the engine core and data model, add the seeded RNG and 30-turn headless simulation, add Vitest tests, and validate content references. Use the workflow in [docs/AGENT_WORKFLOW.md](docs/AGENT_WORKFLOW.md).

## Blockers

None.

## Harness note

The DSH goal for this project is currently paused. Resume it in the DSH interface to allow automatic continuation rounds. The work itself is documented and can be continued by any DeepSeek agent from `docs/AGENT_WORKFLOW.md`.
