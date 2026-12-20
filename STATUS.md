# Status

**Current milestone:** M3 — Conventional war, diplomacy, AI (in progress)
**Last completed:** M2 — Map and command interface (done)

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
- M2 map and command interface: 48-region interactive SVG world map, setup and title-to-game navigation, war-room HUD with turn/bloc/industry/research/political/stability/Doomsday Clock, region dossier, five regional orders with two slots per turn and deterministic AI orders, research and allocation modals, event/ending modals, field log, autosave/continue, and responsive styling. 56 Vitest tests pass; build and lint pass; content validation and the 30-turn headless run pass. Browser QA played turns 1–5 through the UI against AI orders, resolved events, selected a neutral region for a diplomatic overture, started research, applied an allocation, reloaded and continued the save, and found no console errors at desktop and mobile widths. CI run `50588241597` passed; the live page was checked after deployment and matches the local M2 bundles.

## Measured cost

| Item | Value |
|---|---:|
| Budget total | 300.00 MXN |
| Reserve | 50.00 MXN |
| Milestone envelope | 250.00 MXN |
| Measured spend so far | 18.63 MXN |
| Remaining | 281.37 MXN |
| M2 spend | 8.44 MXN |
| Current session | `session-1c3a07fc-e9dd-45ea-bcb1-0196e8a80787` |

The 18.63 MXN figure is the measured cost of the concept, planning, repo foundation, title screen, push, Pages setup, live verification, the visual-reference title-screen revision, the complete M1 engine/data implementation and verification, and the M2 implementation, browser QA, and verification at the current DeepSeek rates. See [docs/cost-ledger.json](docs/cost-ledger.json).

## Next action

Build M3: conventional unit pools, deployment, combat, fortification, neutral alignment and diplomacy resolution, AI order selection across those systems, and the full 30-turn campaign loop.

## Blockers

None.

## Harness note

The DSH goal for this project is active and armed for automatic continuation rounds. The work is also documented so any DeepSeek agent can continue from `docs/AGENT_WORKFLOW.md`.
