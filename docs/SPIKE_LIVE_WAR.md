# Spike: Live War

> **Historical record — retired in M12.** The isolated `liveWar` engine, `LiveWarRoom` prototype, `?live=1` route, and title-screen prototype link were removed when the feature was integrated into the main campaign. The production implementation is in `src/engine/operational.ts`, `src/engine/operationalState.ts`, `src/engine/nations.ts`, `src/engine/design.ts`, `src/components/LiveCampaignRoom.tsx`, and `src/components/OperationalMap.tsx`. This document preserves the Phase 0 question, results, and cost measurement.

**Status at the time of the spike:** experimental on branch `spike/live-war`. Not merged into the release candidate, not listed in the roadmap, and not connected to campaign saves, research, diplomacy, or the laboratory.

## Question

Can AFOW feel like a living war room — a map you command — without rebuilding the entire campaign engine?

The current campaign is a weekly turn loop: two order slots, an "End turn" button, and a war that resolves in numbers. The owner's feedback is that the content and events are fine, but the war itself is not interactive enough. The proposed direction is a **pausable operational clock** with visible formations, movement, battles, and capture.

## What the spike implements

- A new isolated state in `src/engine/liveWar.ts`: clock, 48 real regions, nine formations (three per bloc), movement orders, battles, ownership, logs, and deterministic RNG.
- A **daily tick** and a **two-day AI pulse**. AI blocs can open at most one new order per bloc per pulse; committed units keep moving and fighting every day.
- **Pausable time** with speeds 0.25x, 0.5x, 1x, 2x, 4x and Space to pause/resume. The clock starts paused.
- **Formation orders:** select a formation, then click a region. Friendly region = move; rival region = attack. Routes pass through friendly territory only.
- **Battles:** daily progress, attrition, organization, supply, local defense, terrain and strategic-value defense, capture, retreat, and destruction.
- **Map overlays:** formation counters with strength bars, movement arrows, battle bubbles, contested regions, front highlighting, selected-unit region, and the existing ownership map.
- **Command UI:** order of battle, active fronts, selected formation card, region file, dispatches, restart, and end-of-run summary.
- **Entry points:** the title screen link "Prototype: Live War (pausable real-time)" and `?live=1`.

The existing campaign, title flow, tutorial, Field Manual, research, diplomacy, laboratory, music, saves, and 48-region content are otherwise untouched.

## How to try it

```bash
npm run dev
```

Open `http://localhost:5173/afow-ash-war/?live=1`, or use the title-screen prototype link.

1. The clock starts paused. Select a formation in the left rail or click its counter.
2. Click a friendly region to move; click a rival region to attack.
3. Press Space to pause/resume, or use the speed buttons.
4. Watch the front list and battle bubbles. A formation that is engaged cannot be given a new order until the battle ends.
5. Use Restart to reset the run. Reloading the page also resets it.

## What the spike proves

- The map can become the primary surface without losing the archive aesthetic. Formations, arrows, battle bubbles, and front lines read as a command table rather than a dashboard.
- A continuous clock can sit on top of the existing map and region data without touching the campaign engine. The 30-week horizon remains 210 days.
- Visible movement and battle progress make the war legible: the player can see a formation move, a front form, a region change hands, and a counterattack begin.
- Deterministic ticks are practical. The same seed and orders produce the same state; the speed control only changes the UI timer.
- The existing title screen and campaign remain functional while the prototype is lazy-loaded as a separate screen.

## What the spike does not prove

- **Balance.** AI pressure, attrition, and the 18-region victory target are first-pass values. The player can lose three fronts quickly if they do not concentrate forces.
- **Campaign integration.** The spike does not replace `endTurn`, does not use campaign economy/research/AI, and does not save. That integration is the real next milestone.
- **Depth.** There is no air, naval, strategic, supply-network, fog-of-war, or encirclement model. Units are one abstract formation type.
- **Research, design, and diplomacy.** Those are deliberately out of scope. The recommendation remains: make the map live first, then wire research and diplomacy into a world that already moves.
- **Mobile ergonomics.** The layout stacks correctly at an iPhone 12 viewport, but targeting small regions by touch is still hard. A region picker or larger hit areas would be needed.
- **Accessibility polish.** Map regions and formation counters are keyboard focusable, and the battle bubbles have labels, but focus management around the clock and the end dialog is not complete.

## Verification

- `npm test -- --run`: 132 tests across 22 files, including 14 new live-war tests (creation, pause, speed, movement, multi-step paths, battle start, defender lock, capture, invalid targets, cancel, AI, AI pacing, determinism, endings).
- `npm run build`, `npm run lint`, `npm run validate`, `npm run simulate`, and `npm run batch -- 100`: passed.
- Browser QA on the dev server and production preview at 1280×720 and iPhone 12:
  - title → prototype entry point;
  - start paused, resume, pause, speed change;
  - select a formation and issue a move;
  - move arrow and ETA visible;
  - attack order starts a battle;
  - battle bubble, progress, and front list update;
  - capture changes region ownership;
  - AI counterattack begins;
  - no page errors.
- Existing campaign setup still opens from the title screen.

## Cost

Measured with `node scripts/cost-report.mjs` at the end of the spike:

- Session total: **45.52 MXN** (previous recorded total: 40.75 MXN).
- Spike delta: **4.77 MXN**.
- Remaining against the 300 MXN budget: **254.48 MXN**.

The official milestone ledger is unchanged because this is a spike, not a milestone.

## Technical shape

- The simulation is pure TypeScript and deterministic. `tickLiveWar(state)` clones and returns a new state; the UI calls it from a timer.
- The campaign `GameState` is unchanged. The spike has its own `LiveWarState`.
- The map is a separate SVG component using the same region geometry and ownership data. It does not alter the campaign `WorldMap`.
- The prototype is lazy-loaded, so it does not add to the initial campaign bundle except for the title entry point and route.

## Recommendation

Do not merge the spike as a release feature. Use it to settle the direction:

1. **If the feel is right:** the next milestone should replace the campaign's weekly `End turn` with this operational clock and make formations the primary unit of play. Keep the weekly economy/research/AI liquidation silent, or move it to daily ticks, but do not keep a hard order phase.
2. **Then** rebuild research as a civil/military tree with parallel slots, and wire the existing laboratory into the campaign as a design bureau.
3. **Then** add nation-level diplomacy with envoys, offers, and counteroffers.

The most important lesson from the spike is that the map does not need more buttons. It needs formations, time, and consequences. The existing content can carry the rest.
