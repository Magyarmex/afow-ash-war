# Status

**Current milestone:** M11 — Background music (in progress)
**Last completed:** M10 — Red-team, sound, and tutorial (done)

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
- M3 conventional war, diplomacy, AI: conventional field pool and deployment into region garrisons; seeded assault combat against the weakest adjacent rival with terrain, fortification, and defence modifiers; per-bloc neutral alignment and threshold accession through diplomatic overtures; AI selection across assault, deploy, diplomacy, and development orders; decisive-control ending; AI-vs-AI batch runner; M2 save migration for per-bloc alignments; HUD field-pool readout and neutral influence dossier. 69 Vitest tests pass, build and lint pass, validation and the 30-turn headless run pass, and a 100-campaign AI-vs-AI batch completes with 0 failures. Browser QA loaded a migrated M2 save, deployed and assaulted from Rhine, captured Danubia, used a fresh turn for deploy-plus-assault, inspected neutral influence, played a full 30-turn campaign through the UI to the ending modal, and found no console errors at desktop and mobile widths. CI run `50589736150` passed, including the batch; the live page was checked after deployment and matches the local M3 bundles.
- M4 strategic layer and collapse: strategic-strike order with political and warhead costs; interception from defence, orbital, and fortification layers; region and indicator damage; nuclear winter and war-exhaustion pressure on the Doomsday Clock; six-indicator civilization outcomes and epilogues; midnight treated as a collapse; end-report outcome, epilogue, and exhaustion fields; M3 ending-save migration; strategic HUD/order/dossier UI and nuclear-winter warning. 78 Vitest tests pass, build and lint pass, validation and the 30-turn headless run pass, and a 100-campaign AI-vs-AI batch completes with 0 failures. Browser QA issued a strategic strike against Danubia, saw the nuclear-winter warning, triggered and inspected the midnight ending report with a collapsed outcome, and checked desktop and mobile layouts with no console errors. CI run `50590846376` passed, including the batch; the live page was checked after deployment and matches the local M4 bundles.
- M5 modes and scenarios: Historical Campaign with scripted event order and pinned seed; Alternate History with weighted events; Sandbox overrides for player pools, stability, clock, and campaign length, validated, clamped, logged, and persisted; Observer mode with engine auto-run and pause control; all four modes selectable in setup with mode-specific hints; Age of Ashes epilogue label. 84 Vitest tests pass, build and lint pass, validation and the 30-turn headless run pass, and a 100-campaign AI-vs-AI batch completes with 0 failures. Browser QA started every mode, verified the historical event sequence and pinned seed, applied sandbox industry/clock/turn overrides and played the five-turn sandbox to an ending, watched Observer auto-run to turn 30 without input, paused the observer clock, and found no console errors at desktop width. CI run `50591955532` passed, including the batch; the live page was checked after deployment and matches the local M5 bundles.
- M6 encyclopedia: 60 codex entries across eight sections and 12,646 words; expanded technology, event, and bloc entries; new concept entries for Biological and Chemical Lore and The Age of Ashes; Historical / Historically inspired / Original AFOW taxonomy; searchable and filterable Field Archive overlay with section/classification filters, related-entry navigation, procedural dossier art, title and in-game access; archive links from regions, research projects, and events; validation of section count and word range. 85 Vitest tests pass, build and lint pass with no warnings, validation and the 30-turn headless run pass, and a 100-campaign AI-vs-AI batch completes with 0 failures. Browser QA searched the archive, filtered by classification and section, followed related links, opened the archive from the title and war room, followed region/research/event archive links, and checked the codex at desktop and narrow widths with no console errors. CI run `50593387240` passed, including the batch; the live page was checked after deployment and matches the local M6 bundles.
- M7 laboratory: five modular slots with four options each, eight presets, custom project editor, live SVG schematic preview, abstract Reach/Subtlety/Resilience/Restraint statistics, save/copy JSON/duplicate/delete, visible fictional disclaimer, title and in-game access, and Sandbox loadout selection. A custom project was created, saved, duplicated, copied, and used in Sandbox; a manual sandbox field overrode the loadout; the project name was persisted and reported in the banner and field log. 91 Vitest tests pass, build and lint pass with no warnings, validation passes, the 30-turn headless run ends at `peace-worth-keeping` with fingerprint `586e1210`, and a 100-campaign AI-vs-AI batch completes with 0 failures. Browser QA covered the laboratory at desktop and narrow widths with no console errors. CI run `50594468185` passed, including the batch; the live page was checked after deployment and matches the local M7 bundles.
- M8 art, audio, polish, and onboarding: Field Manual with quick start, modes, keyboard reference, display/audio settings, and fiction notice; persistent reduced-motion and synthesized-sound preferences with audio off by default; Web Audio cues for clicks, turns, events, and endings; global `?` shortcut; dialog focus trapping and restoration; first-turn onboarding callout; selected-region pulse, dossier accent, emblem depth, and screen transitions. 95 Vitest tests pass, build and lint pass with no warnings, validation passes, and the 30-turn headless run and 100-campaign batch complete with 0 failures. Browser QA covered the Field Manual from the title, setup, and war room, keyboard open/close, focus trapping, settings persistence, reduced-motion CSS, synthesized sound with no console errors, onboarding dismissal, keyboard region activation, and layouts at 1280×720 and 1920×1080 with no horizontal overflow. CI run `50596408837` passed, including the batch; the live page was checked after deployment and matches the local M8 bundles.
- M9 balance, QA, and release: a 300-campaign sample completed with 0 failures; the AI strategic-strike targeting bug was fixed and covered by a regression test; a full 30-turn browser human playthrough reached A Peace Worth Keeping (military 28%, civilization survival 80%, resilient); save compatibility covers older saves without a laboratory loadout; the deployed page measured about 541 ms DOMContentLoaded and 672 ms first contentful paint; release notes document features, QA evidence, performance, and known limits. 97 Vitest tests pass, build and lint pass with no warnings, validation passes, and the 100-campaign batch completes with 0 failures. CI run `50597938913` passed, including the batch; the live page matches the local M9 bundles and a fresh browser session opened the Field Manual and started a new campaign without console errors.
- M10 red-team, sound, and tutorial: engine/content/UI audit fixes; AI one-order parity; allocation floor and research-start reserve; industrial-grant industry cost; regional pressure; Peace Battalion restraint; territory-capped military power; ending thresholds and strategic-defeat handling; stronger save validation; weighted events; 61-entry codex with The Hotline; 35 audio cues on by default; six-step guided tutorial; mobile fixed-modal transform fix; title/setup/dialog/map/lab UX fixes. 116 Vitest tests across 21 files pass; build and lint pass with no warnings; validation passes (61 codex entries, 13,169 words); the headless run ends at `peace-worth-keeping` with fingerprint `0a793e68`; the 300-campaign batch completes with 0 failures. Browser QA covered the full tutorial, order/research/allocation/end-turn/event flow, undo, unavailable-order reasons, dialog Escape and `?` guard, lab dirty-load/close, observer auto-run and pause, keyboard map arrows, mobile dossier scroll, and mobile ending modal with no page errors. CI run `50721544946` passed, including the 100-campaign batch; the live page references `index-B2hzBbUT.js` / `index-BnD-nOhp.css`, matching the local production build. A fresh live session loaded the title, started the guided tutorial, and opened the lazy-loaded research modal without console errors.
- M11 background music: selected the CC0 **Dark Sci-Fi Audio Pack** by SRG774 and added four level-matched tracks — “Sector” (title/setup), “Pulse” (command room), “Urgent” (high escalation or nuclear winter), and “Transmission” (ending). Playback is scene-aware, fades between tracks, loops, and waits for a user gesture when autoplay is refused. The Field Manual has independent music and cue toggles/volumes; the header speaker mutes both. Credits are in-game and in `docs/CREDITS.md` / `public/audio/CREDITS.txt`. 118 Vitest tests pass; build, lint, validation, headless run, and batch pass. Browser QA on the dev server and production preview verified all four scene tracks, the music toggle, master mute, music-volume slider, and no page errors. CI and live verification are pending.

## Measured cost

| Item | Value |
|---|---:|
| Budget total | 300.00 MXN |
| Reserve | 50.00 MXN |
| Milestone envelope | 250.00 MXN |
| Measured spend so far | 40.29 MXN |
| Remaining | 259.71 MXN |
| M2 spend | 8.44 MXN |
| M3 spend | 1.92 MXN |
| M4 spend | 1.00 MXN |
| M5 spend | 1.03 MXN |
| M6 spend | 1.94 MXN |
| M7 spend | 1.15 MXN |
| M8 spend | 1.43 MXN |
| M9 spend | 1.66 MXN |
| M10 implementation spend | 8.66 MXN |
| M10 verify spend | 0.87 MXN |
| M11 implementation spend | 2.00 MXN |
| Current session | `session-1c3a07fc-e9dd-45ea-bcb1-0196e8a80787` |

The 40.29 MXN figure is the measured cost of the concept, planning, repo foundation, title screen, push, Pages setup, live verification, the visual-reference title-screen revision, the complete M1 engine/data implementation and verification, the M2–M9 implementations, browser QA, and verification, the M10 red-team, sound, tutorial, QA, and deployment-verification pass, and the M11 music implementation and browser-QA pass at the current DeepSeek rates. See [docs/cost-ledger.json](docs/cost-ledger.json).

## Next action

No further build milestones. The M10 release candidate is live. Remaining roadmap gates G1, G2, and G3 require owner spot checks and the external GPT-6.3 Astra reviews; the owner can use the release notes, red-team report, and CI/QA evidence as the review packet.

## Blockers

None.

## Harness note

The DSH goal for this project is active and armed for automatic continuation rounds. The work is also documented so any DeepSeek agent can continue from `docs/AGENT_WORKFLOW.md`.
