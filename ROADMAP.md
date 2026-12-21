# AFOW: The Ash War — Cost-Based Roadmap

> **No dates. No durations. Cost is the clock.**
>
> The project finishes when the milestones and acceptance criteria are met. The agent proceeds as fast as verification allows, within a total budget of **300 MXN**.

## Budget

| Envelope | MXN | Purpose |
|---|---:|---|
| Milestones M0–M12 | 250 | Build, verify, and deploy the game |
| Reserve | 50 | GPT-6.3 Astra gate reviews, rework, contingency |
| **Total** | **300** | Hard ceiling |

- At the current DeepSeek V4.1 Flash 1214 rates, 1 MXN buys roughly 0.56M input tokens, 0.19M output tokens, or 18M cached input tokens. See [docs/COST_MODEL.md](docs/COST_MODEL.md).
- **GPT-6.3 Astra is expensive.** It is used only at gates G1 and G3, with a hard cap of 25 MXN per review. If the owner has an existing ChatGPT plan, the incremental cost may be zero; that is the preferred route.
- No paid assets, custom domains, or paid services. GitHub Pages, open fonts, procedural art, and free tiers only.
- The current measured spend is in [docs/cost-ledger.json](docs/cost-ledger.json).

## Milestones

| ID | Milestone | Cap (MXN) | Depends on | Status |
|---|---|---:|---|---|
| M0 | Foundation, docs, live shell | 15 | — | done |
| M1 | Engine core and data model | 25 | M0 | done |
| M2 | Map and command interface | 30 | M1 | done |
| M3 | Conventional war, diplomacy, AI | 35 | M2 | done |
| M4 | Strategic layer and collapse | 35 | M3 | done |
| M5 | Modes and scenarios | 20 | M4 | done |
| M6 | Encyclopedia | 30 | M4 | done |
| M7 | WMD laboratory | 15 | M6 | done |
| M8 | Art, audio, polish, onboarding | 20 | M5, M7 | done |
| M9 | Balance, QA, release | 25 | M8 | done |
| M10 | Red-team, sound, and tutorial | 25 | M9 | done |
| M11 | Background music | 10 | M10 | done |
| M12 | The Living War | 150 | M11 | done |
| | **Budget ceiling** | **300** | | |

The per-milestone caps are limits, not a sum of expected spend. Actual spend is tracked in [docs/cost-ledger.json](docs/cost-ledger.json). M12 is funded from the remaining milestone envelope and reserve; the project stops if the remaining budget falls below 60 MXN.

The machine-readable source of truth is [docs/roadmap.json](docs/roadmap.json). This table is a human summary.

G0 is passed: the repository is public, the documentation is in place, the poster-style title screen is live at <https://magyarmex.github.io/afow-ash-war/>, and the measured M0 cost is **6.05 MXN**.

### M0 — Foundation, docs, live shell

**Deliverables**
- Vite + React + TypeScript scaffold.
- `PLAN.md`, `ROADMAP.md`, `AGENTS.md`, `STATUS.md`, `docs/*`, `docs/roadmap.json`, `docs/cost-ledger.json`.
- `scripts/cost-report.mjs` for measured cost.
- Title screen with the 1983 archive / 2076 hardware visual language.
- GitHub Actions workflow that builds and deploys to Pages.
- First push to `Magyarmex/afow-ash-war`.

**Acceptance**
- `npm run build` passes.
- The live URL loads the title screen.
- CI is green.
- The cost ledger has a measured entry.
- The roadmap and status files agree.

### M1 — Engine core and data model

**Deliverables**
- Pure TypeScript engine in `src/engine`: `state`, `rng`, `economy`, `research`, `turn`, `save`.
- Data schemas in `src/data`: 3 blocs, 48 strategic regions, ~36 techs, ~18 events.
- Seeded RNG; deterministic 30-turn headless simulation.
- Versioned localStorage save/load with export/import.
- Vitest test suite and a headless 30-turn script.
- Content validation for IDs and references.

**Acceptance**
- `npm run build` and `npm test` pass.
- A seeded 30-turn headless run completes without throwing.
- Save/load round-trips the same state.
- Content validation passes.

### M2 — Map and command interface

**Deliverables**
- SVG world map with 48 clickable regions.
- HUD: turn, bloc, industry, research, political capital, Doomsday Clock.
- Region dossier, order panel, end-turn flow.
- Mode select and setup skeleton.
- Title-to-game navigation.

**Acceptance**
- The first five turns are playable against the AI.
- Region selection, orders, and end turn work.
- No console errors; build passes.

### M3 — Conventional war, diplomacy, AI

**Deliverables**
- Conventional unit pools, deployment, combat, fortification.
- Neutral alignment and diplomacy.
- AI order selection.
- Event system; win/lose conditions; full 30-turn campaign loop.

**Acceptance**
- A full 30-turn campaign can be played to an ending.
- AI-vs-AI batches complete without crashes.
- Tests cover combat, diplomacy, and turn resolution.

### M4 — Strategic layer and collapse

**Deliverables**
- Strategic warheads, delivery, interception, orbital and defence systems.
- Doomsday Clock, war exhaustion, and nuclear-winter effects.
- Six collapse indicators; three civilization outcomes; epilogues.
- End report.

**Acceptance**
- A nuclear exchange can trigger collapse and the midnight ending.
- The end report distinguishes victory from survival.
- Tests cover escalation and collapse thresholds.

### M5 — Modes and scenarios

**Deliverables**
- Historical Campaign, Alternate History, Sandbox, and Observer. Age of Ashes is an epilogue label, not a mode.
- Setup screens and mode-specific defaults.
- Observer auto-run; sandbox overrides.

**Acceptance**
- Every mode starts and reaches an end state.
- Observer runs without player input.
- Sandbox overrides apply and are reported.

### M6 — Encyclopedia

**Deliverables**
- 61 entries, 12k–18k words, 8 sections. The original 50–60 cap was raised by one for The Hotline.
- Search, filters, cross-links, dossier art, and classification labels.
- Historical / historically inspired / original AFOW taxonomy.

**Acceptance**
- Every entry is browsable and searchable.
- Cross-links resolve; content validation passes.
- The codex works at desktop and narrow widths.

### M7 — WMD laboratory

**Deliverables**
- Fictional modular laboratory: 5 slots, 3–4 options per slot.
- 6–8 presets; custom projects; save, copy, and sandbox integration.
- Abstract game stats only; disclaimers.

**Acceptance**
- A custom project can be created, saved, copied, and used in sandbox.
- No real technical specifications or actionable design data.
- Presets and disclaimers are visible.

### M8 — Art, audio, polish, onboarding

**Deliverables**
- Visual pass: map, dossier cards, emblems, transitions.
- Tutorial/help, keyboard navigation, reduced motion, contrast.
- 35 synthesized audio cues, on by default, with a mute toggle and persisted volume.
- 1280×720 and 1920×1080 layout checks.

**Acceptance**
- The interface is cohesive and usable by keyboard.
- Reduced-motion mode works.
- The game is playable at both target resolutions.

### M9 — Balance, QA, release

**Deliverables**
- 100 AI-vs-AI batch runs; balance fixes.
- Full human playthrough and bug fixes.
- Save compatibility checks; performance pass.
- Final deploy, release notes, live verification.

**Acceptance**
- 100 AI-vs-AI runs complete without crashes.
- A full human campaign reaches an ending.
- The live site loads the final build.
- Release notes and disclaimers are present.

### M10 — Red-team, sound, and tutorial

**Deliverables**
- Full engine, content, and interface audit with fixes and regression tests.
- AI one-order parity; allocation and research cost fixes; regional pressure; Peace Battalion restraint; territory-capped military power.
- Ending thresholds and strategic-defeat handling; stronger save validation; weighted events; 61-entry codex.
- 35 audio cues on by default; six-step guided tutorial with real-action completion.
- Mobile modal transform fix, map keyboard roving, dialog/title/setup/lab UX fixes.
- 116 Vitest tests; build, lint, validation, headless run, 300-campaign batch, desktop/mobile browser QA.

**Acceptance**
- Reported high- and medium-priority findings are fixed or documented as limits.
- Every order, event, and ending has a mapped audio cue; the tutorial can be completed.
- Tests, lint, build, validation, headless run, and batch pass.
- The live site loads the final build and matches the local production bundles.

### M11 — Background music

**Deliverables**
- Royalty-free music with a clear license, author, and source.
- Four level-matched tracks for title, command, high-tension, and ending scenes.
- Scene-aware playback with autoplay unlock, fades, and loop handling.
- Independent music toggle and volume; the master sound control still mutes both.
- In-game credit and repository credit files.
- Tests for music mapping and preference migration; browser QA of playback and toggles.

**Acceptance**
- Music is clearly licensed and credited.
- Title, command, tension, and ending scenes select the intended track.
- Music can be muted independently while cues remain available.
- Tests, lint, build, validation, CI, and live verification pass.

### M12 — The Living War

**Deliverables**
- Pausable operational clock, named formations, direct move/attack orders, battles, retreat, reinforcement, and region capture in the main campaign.
- Weekly economy, research, events, strategic warfare, and AI strategic orders running under the clock; the hard End turn loop replaced in the main war room.
- Parallel military and civil research projects and a campaign Design Bureau that fields a laboratory draft once for a permanent bonus.
- Nation-level diplomacy with envoys, non-aggression pacts, ceasefires, trade conventions, alliances, responses, withdrawal, and renunciation.
- Save version 2 with M11 migration and round-trip coverage for the clock, formations, battles, research slots, diplomacy, and fielded designs.
- Redesigned archive war room with the order-of-battle rail, active fronts, formation card, region file, weekly HUD, and pausable clock.
- Tests, content validation, headless run, 100-campaign live batch, and desktop/mobile browser QA.
- Documentation, roadmap, status, and measured cost ledger updates.

**Acceptance**
- A full live campaign can be played from title to ending with pause, speed, direct unit orders, and visible battles.
- The research tree and Design Bureau can be used to open, advance, complete, and field projects.
- Nation diplomacy can open, answer, withdraw, and renounce offers and alliances.
- Old M11 saves migrate without loss and new saves round-trip clock, formations, battles, research, and diplomacy.
- Build, lint, tests, content validation, headless run, and 100-campaign batch pass.
- CI is green and the live site loads the deployed M12 build.

### M13 — Command edition

- Bring the four modes, three commands, archive and laboratory together in a single player journey.
- Teach movement, the two research tracks, design, diplomacy and production in practice. Preserve the existing campaign.
- Link route forecasts, political costs and survival pressure to the engine rules. Let depleted forces recover and give a standing pact a humanitarian use.
- Verify desktop and mobile journeys, both simulation batches, CI and the live build. No additional purchases.

### M14 — War table and original score

- Playtest the public game from a new player's perspective and document specific friction.
- Add table navigation, planning arrows, front decisions, crisis tradeoffs and quick advance.
- Compose original music, wire sound feedback, verify input, saves, playback, build, CI and deployment.

## Gates

| Gate | After | What must be true | Review |
|---|---|---|---|
| G0 | M0 | Repo, docs, build, live shell, measured cost | Agent self-check |
| G1 | M4 | Full campaign playable with conventional + strategic layers; collapse and endings work | GPT-6.3 Astra (cap 25 MXN) + owner |
| G2 | M7 | All content complete: codex, lab, modes | Agent self-check + owner spot check |
| G3 | M9 | Release candidate verified live; tests and QA pass | GPT-6.3 Astra (cap 25 MXN) + owner |

M10 is a post-release red-team pass. It does not add a new paid gate; the G1–G3 reviews remain owner/Astra actions. The M10 automated evidence is in [docs/RED_TEAM_REPORT.md](docs/RED_TEAM_REPORT.md).

**Gate status:** G0 passed. G1, G2, and G3 pending.

Gate reviews are **small**: a diff summary, acceptance evidence, and 3–5 specific questions. They are not open-ended code reviews.

## Cost rules

1. Record actual token usage after each milestone in `docs/cost-ledger.json`.
2. If a milestone reaches 80% of its cap, stop adding scope and finish the acceptance criteria.
3. If a milestone would exceed its cap, stop and report before spending more.
4. The reserve is not a slush fund. GPT reviews draw from it; rework draws from it only with a recorded reason.
5. If the total remaining budget drops below 60 MXN, stop and report.
6. The agent may choose a cheaper implementation if it meets the acceptance criteria. Cheap is a feature.

## Progress rule

A milestone is done only when every acceptance criterion is verified and the live site (where relevant) reflects it. A merged commit is not a finished milestone. A plan is not a finished milestone. The measured cost ledger and the green CI run are part of the proof.
