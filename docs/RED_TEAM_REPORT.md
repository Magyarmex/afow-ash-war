# AFOW: The Ash War — M10 Red-Team Report

**Date:** 2026-12-20  
**Scope:** engine rules, content claims, interface behavior, audio, tutorial, save handling, and release documentation.  
**Method:** three read-only red-team passes over the repository, followed by local fixes, regression tests, and desktop/mobile browser QA. The red-team agents did not edit files.

This report records what was found, what changed, and what remains. It is deliberately not a claim that every possible balance or UX question has been closed.

## Priority findings and disposition

| Area | Finding | Disposition | Evidence |
|---|---|---|---|
| AI | The AI could issue two orders per turn because the end-turn path resolved AI orders again after the caller had already done so. | **Fixed.** `AI_ORDERS_PER_TURN = 1`; `resolveAiOrders` accepts `maxOrders`; campaign, observer, and end-turn paths use one pass. | `tests/ai.test.ts`; 300-campaign batch with 0 failures. |
| Economy | A 1% allocation share still produced at least 1 unit, and zero industrial base still produced output. | **Fixed.** Output floors removed; zero share or zero industry income produces zero. | `tests/economy.test.ts`. |
| Economy | Regional stability was mostly display data. | **Fixed in part.** Stability below 40 scales industrial and research base down to 0.5× at zero; the average of owned regions also feeds collapse pressure. | `tests/economy.test.ts`, `tests/collapse.test.ts`. |
| Research | Starting a project cost nothing, so research reserve had no opening decision. | **Fixed.** Opening a project costs `max(1, ceil(cost × 0.25))` research reserve; the reserve is checked and spent at start. AI and auto-start skip unaffordable projects. | `tests/research.test.ts`. |
| Orders | Industrial grant created industry without spending industry reserve. | **Fixed.** It now costs 2 industry reserve and is refused when the reserve is short. | `tests/orders.test.ts`. |
| Collapse | The Peace Battalion was named in the interface but had no mechanical brake. | **Fixed.** At 60+ it blocks AI strategic strikes and cools escalation by 1 per turn. | `tests/ai.test.ts`, `tests/collapse.test.ts`. |
| Endings | A bloc with no territory could win on stockpiled pools; field power was unbounded. | **Fixed.** Military power is territorial power plus field power capped at twice territorial power; zero territory means zero power. | `tests/ending.test.ts`. |
| Endings | Decisive control at 34 regions was too far away to be reached in practice; a zero-region player could still be evaluated as a winner. | **Fixed.** Decisive control is 30 regions; military victory needs at least 8 regions; zero regions is a strategic defeat. | `tests/ending.test.ts`; headless run reaches a peace at 30 turns. |
| Undo | Undo restored the previous state but also restored the previous RNG cursor, allowing a seeded reroll. | **Fixed.** Undo keeps the current RNG cursor. | `tests/undo.test.ts`. |
| Save | Validation checked shape and version but not phase/event consistency, ending shape, allocation sums, region owners, or research IDs. | **Fixed for the audited fields.** Regression tests reject inconsistent phases, pending events, ended states without endings, invalid allocations, invalid owners, and invalid research IDs. | `tests/save.test.ts`. |
| Events | All alternate-history events had the same weight, so the “weighted” claim was cosmetic. | **Fixed.** `EVENT_WEIGHTS` gives crisis and restraint events different weights. | `tests/events.test.ts`, `tests/content.test.ts`. |
| Events | Several flags were written but never read; `neutral-bases` could appear after both named states stopped being neutral. | **Fixed.** Unused flags were removed; the event trigger requires at least one named neutral state. | `tests/events.test.ts`. |
| Events | Some choices had no real cost or no real regional effect. | **Improved, not exhaustively balanced.** Industrial, research, political, alignment, stability, and clock effects were added to the audited events; the command-succession crisis threshold was lowered to 55. | `tests/events.test.ts`; event tables in `src/data/events.ts`. |
| Content | The codex claimed 60 entries and used “Historical” on an entry that was not historical. | **Fixed.** The Quiet Catalog is Original AFOW; The Hotline is a new Historical entry. Validation now requires 61 entries. | `npm run validate`: 61 entries, 13,169 words. |
| Content | Some technology descriptions promised effects the engine did not apply. | **Fixed.** Descriptions now match pool, industry, trade, research, stability, and Peace Battalion effects. | `tests/content.test.ts`, `src/data/techs.ts`. |
| Content | Laboratory stat maxima were a single global cap that did not match the best legal combination. | **Fixed.** Maxima are derived per statistic from the option tables; the lab shows per-stat totals. | `tests/lab.test.ts`. |
| Interface | Title actions wrapped awkwardly when a save existed; the title clock still read 11:57. | **Fixed.** All five title actions fit one row at the QA width; the title clock reads 11:30. | Desktop screenshot QA. |
| Interface | Starting a new operation silently replaced a save. | **Fixed.** The first click becomes a replace confirmation; the second starts. | Browser QA of setup. |
| Interface | Disabled order buttons gave no visible reason. | **Fixed.** Unavailable orders show a reason, and “Show all orders” reveals them. | Browser QA; `OrderPanel.tsx`. |
| Interface | The map had 48 tab stops and no arrow-key navigation. | **Fixed.** Roving `tabIndex`; arrows/Home/End select and focus; region index uses `aria-pressed`. | Browser QA. |
| Interface | Selecting a region on a narrow screen did not bring the dossier into view. | **Fixed.** Map selection scrolls the right panel into view below 760 px. | Mobile browser QA. |
| Interface | Dialog focus could escape to the background; `?` could stack Help over another dialog. | **Fixed in part.** Topmost Escape handling, focus containment, and a Help guard while another dialog is open. Native `inert` is not used. | Browser QA; `Modal.tsx`, `App.tsx`. |
| Interface | The laboratory could lose an unsaved draft by loading a preset or saved project. | **Fixed.** Close, delete, and load-into-dirty-draft all require confirmation. | Browser QA. |
| Interface | The game-root entrance animation left a transform on the root, which made fixed modals scroll with the page on mobile. | **Fixed.** The entrance animation no longer retains its transform after completion. | Mobile ending-modal geometry QA. |
| Interface | Observer mode still exposed Research/Economy navigation and could auto-run behind a dialog. | **Fixed.** Observer navigation hides player-only tabs, the HUD says Watching, and the auto-run timer pauses behind dialogs, help, and the tutorial. | Browser QA. |
| Audio | Sound was off by default and covered only a handful of actions. | **Fixed.** 35 named cues, sound on by default, persisted volume, order-specific and ending-specific mapping. | `tests/audio.test.ts`, `src/ui/audio.ts`. |
| Onboarding | The first-turn callout pointed to a manual but did not teach the loop. | **Fixed.** Six-step guided tutorial with real order/research/allocation/turn completion and persisted completion. | Browser QA of the full tutorial. |

## Verification performed

- `npm test -- --run`: **116 tests across 21 files passed**.
- `npm run lint`: **0 warnings, 0 errors**.
- `npm run build`: production build passes; main JS 496.72 kB (160.08 kB gzip), CSS 71.10 kB (12.98 kB gzip); large overlays are lazy-loaded.
- `npm run validate`: 4 blocs (3 playable), 48 regions, 36 technologies, 18 events, 61 codex entries, 8 sections, 13,169 words.
- `npm run simulate`: seed `AFOW-HEADLESS`, 30 turns, ending `peace-worth-keeping`; military 14%, civilization survival 81%, Doomsday 25 minutes, escalation 99%, fingerprint `0a793e68`.
- `npm run batch -- 100`: 98 peace, 2 fragile, 0 failures.
- `npm run batch -- 300`: 294 peace, 6 fragile, 0 failures.
- Browser QA on the Vite dev server and a production preview:
  - title and setup with an existing save;
  - replace-save confirmation;
  - full six-step tutorial, including order, research start, allocation, end turn, event resolution, manual, and finish;
  - two-click end-turn confirmation and undo;
  - unavailable-order reasons;
  - dialog focus, Escape, and the `?` guard;
  - laboratory dirty-close, dirty-load, and discard flows;
  - observer auto-run, pause under Help, and resume;
  - keyboard map arrows and roving focus;
  - mobile dossier scroll and mobile ending modal;
  - no page errors in the browser console.
- **CI and live deployment:** GitHub Actions run `50721544946` passed the build, lint, 116 tests, content validation, headless run, and 100-campaign batch. The deployed page references `index-B2hzBbUT.js` / `index-BnD-nOhp.css`, matching the local production build; a fresh live browser session loaded the title, started the tutorial, and opened the research modal without console errors.

## Remaining limits and deliberate choices

- **AI-vs-AI batch skew:** the first-choice AI batch now ends in peace or fragile continuation almost every time. That is a property of the deterministic first-choice policy, not a claim that a player cannot reach other endings. A stronger player-policy bot would be the next balance instrument.
- **Event balance is not solved:** weights, triggers, costs, and regional effects are more honest, but the event tables have not been exhaustively balanced for every combination of bloc, turn, and mode.
- **Some values remain secondary:** population is narrative color, and not every regional field has a unique mechanic. Stability, food, infrastructure, industry, alignment, and garrison now have real effects.
- **Save import/export has engine support but no release UI:** browser saves are the primary workflow.
- **Native `inert` is not used:** focus containment is implemented with event handling and ARIA modal semantics, not platform-level inertness.
- **Audio was verified by cue routing, browser execution, tests, and music playback state, not by ear:** a headless QA session cannot judge timbre or perceived volume. M11 adds the four credited CC0 music tracks described in [CREDITS.md](CREDITS.md).
- **External gate review:** the roadmap's G1–G3 gates still call for the owner/GPT-6.3 Astra review. The automated evidence above does not replace that review.

## Files most affected

- Engine: `src/engine/{orders,research,economy,collapse,state,ending,save,events}.ts`
- Data: `src/data/{events,techs,codex,codexLore,lab}.ts`
- UI: `src/App.tsx`, `src/components/{WarRoom,TitleScreen,GameSetup,HelpOverlay,Modal,OrderPanel,ResearchModal,AllocationModal,LaboratoryOverlay,TutorialOverlay,WorldMap}.tsx`, `src/ui/{audio,preferences,tutorial,undo}.ts`
- Tests: `tests/{ai,economy,research,orders,collapse,ending,save,events,audio,undo}.test.ts` and updated content/lab/preferences tests
- Docs: `README.md`, `RELEASE_NOTES.md`, `STATUS.md`, `PLAN.md`, `ROADMAP.md`, `docs/{roadmap.json,cost-ledger.json,DECISIONS.md,ART_DIRECTION.md,TECH_TIMELINE.md}`
