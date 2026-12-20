# Status

**Current milestone:** M2 — Map and command interface (in progress)
**Last completed:** M1 — Engine core and data model (done)

## Done

- Public repository: `Magyarmex/afow-ash-war`.
- Vite + React + TypeScript scaffold.
- `PLAN.md`, `ROADMAP.md`, `AGENTS.md`, `STATUS.md`, and the full `docs/` set.
- `scripts/cost-report.mjs` for measured session cost.
- Title screen with the 1983 archive / 2076 hardware visual language.
- GitHub Actions Pages workflow.
- Live shell verified at <https://magyarmex.github.io/afow-ash-war/>.
- G0 passed.
- M1 engine core and data model: deterministic RNG, state, economy, research, events, turn loop, endings, save/load, 48 regions, 36 technologies, 18 events, 58 codex entries, 43 Vitest tests, and a seeded 30-turn headless run. CI run `50577593420` passed; the live shell was checked after deployment.

## Measured cost

| Item | Value |
|---|---:|
| Budget total | 300.00 MXN |
| Reserve | 50.00 MXN |
| Milestone envelope | 250.00 MXN |
| Measured spend so far | 10.19 MXN |
| Remaining | 289.81 MXN |
| Current session | `session-1c3a07fc-e9dd-45ea-bcb1-0196e8a80787` |

The 10.19 MXN figure is the measured cost of the concept, planning, repo foundation, title screen, push, Pages setup, live verification, the visual-reference title-screen revision, and the complete M1 engine/data implementation and verification at the current DeepSeek rates. See [docs/cost-ledger.json](docs/cost-ledger.json).

## Next action

Build M2: SVG world map with 48 clickable regions, HUD, region dossier, order panel, end-turn flow, mode select and setup skeleton, and title-to-game navigation. The engine is ready; the UI must call it without owning simulation rules.

## Blockers

None.

## Harness note

The DSH goal for this project is active and armed for automatic continuation rounds. The work is also documented so any DeepSeek agent can continue from `docs/AGENT_WORKFLOW.md`.
