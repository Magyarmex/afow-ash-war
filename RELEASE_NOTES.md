# AFOW: The Ash War — 1.5.0 War Table

## What changed after playing the public build

In the 1.4 tutorial, finding the Levant required guessing at small dots or using the list. Zooming offered no way to drag across the front. After the first order, the army was locked in combat. The day-seven grid crisis asked only one industry for emergency repairs against a weekly income over 30. The four existing music tracks had no battle scene.

- **Explore and plan.** A flat atlas supports drag, scroll, pinch, twist, keyboard and explicit controls. Labels stay upright. Map names, destination details and plotted routes make the front easier to read. Expand suspends time. Use Plan to draw up to 32 arrows, undo or clear them. Sketches disappear when leaving the campaign. Pan returns to region selection.
- **Control the pace.** Next report advances through quiet days and stops on your next contact, battle result, arrival, diplomatic response or weekly report. Normal clock speeds and individual days remain available.
- **Intervene once per battle.** Press an attack or counterattack at the cost of escalation. Restore the forces on that front or give ground to evacuate civilians. Each bloc has a different discount. The intervention is saved.
- **Weigh real costs.** Seven revised crises put industry, stability, relief and readiness in competition. The new grid repair costs 24 industry. Shortfalls cost stability and appear before confirmation. An envoy now earns enough research to help open both project tracks in the first week.
- **Listen.** Five original pieces, four archive tracks, 54 synthesized cues and a track selector. Auto follows the campaign and resumes the score as the front changes. A manually selected track loops for this session.

## Verification

Local production build, lint, all 150 tests in 25 files, content validation and both headless runs passed. Both 100-campaign AI batches finished without failures. The live batch reached day 210 in every run with eight military victories and 92 peaceful endings. AI runs use scripted crisis choices and do not exercise human battle orders.

Chromium checks covered desktop and touch layouts, drawing and undo, rotation, pinch, camera controls, click selection, day skipping, battle commitments across reloads, all nine music streams, mute and Web Audio activity. The opening push took the Levant on day four. Accelerated Historical, Alternate and Observer runs reached day 210. Both Sandbox playthroughs reached their day-14 endings. The width checks covered 320–1920 pixels. Physical touchscreens, Safari and Firefox remain unverified.

---

## Previous release 1.4.0 Command edition

[Play on GitHub Pages](https://magyarmex.github.io/afow-ash-war/) · [Verified deployment](https://github.com/Magyarmex/afow-ash-war/actions/runs/50926314395)

## From the briefing to the last day

The previous build had a detailed simulation, but selecting a region could issue an order, practice competed with a real save and depleted armies could leave the late game empty. This update puts the player’s next decision on the map.

- Choose a bloc from an illustrated briefing. Learn the controls in eight steps without touching a saved campaign.
- Inspect regions on the map or by name. Preview paths, travel days, combat power and escalation before confirming. Review strategic consequences separately.
- Check the outcome forecast and up to ten optional missions. Their rewards are automatic. Short scenarios leave out milestones that cannot be reached.
- Run both research tracks, preview weekly production and field distinct designs. Compare diplomatic scores, assign envoys and use a pact to hold relief summits.
- Reinforce damaged armies or rebuild lost ones on safe territory. Opponents now rest, rebuild and seek reachable fronts. Capturing a region raises escalation by one point, or two at strategic value five.

## Verification and limits

- Production build, lint, 141 tests in 24 files, content validation, both headless modes, and 100 campaigns per mode passed locally.
- In the live AI batch, 91 campaigns ended in A Peace Worth Keeping and nine in The Cost of Victory. All reached day 210. Before the capture adjustment 71 reached midnight. These scripted runs use the first event choice and do not predict human win rates.
- Chromium at 1366×768 and touch emulation at 390×844 covered the title tools, Sandbox, route confirmation, combat, research, offers, economy, practice, save recovery, a crisis choice and the ending. Further checks covered fielding, neutral accession, a summit and strike cancellation and confirmation.
- Full-length automated browser runs reached day 210 in Historical Campaign, Alternate History and Observer. The harness accelerated the day timer and chose the first option in each crisis. Both player modes resolved 17 decisions.
- One campaign slot per browser origin. Saves remain local. Older designs retain their IDs but cannot recover the module history that earlier versions never stored. New designs retain the modules and name at fielding.
- These checks used Chromium. Physical devices, Firefox and Safari remain unverified. See [STATUS.md](STATUS.md) for deployment status.

---

## Previous release 1.3.0 “The Living War”

**Release date:** 2026-12-21
**Live site:** https://magyarmex.github.io/afow-ash-war/

## What this is

AFOW: The Ash War is an original, single-player browser strategy game set in an alternate 1983 and fought with the uneven, retrofuturistic systems of 2076–2096. The player leads one of three blocs through a seven-month global crisis, balancing operational war, diplomacy, strategic deterrence, civil survival, and the Doomsday Clock.

**The Living War** is the M12 update. It replaces the hard weekly End turn loop with a pausable operational clock, visible formations, direct movement and attack orders, battles, and capture, while keeping the weekly economy, research, events, strategic layer, and archive.

## Highlights

- **The map is now the war.** Nine named formations start on the 48-region map. Select a formation, then click a friendly region to move or a rival region to attack. Travel takes days; battles pin formations and resolve over time.
- **Pausable clock.** Resume, pause, and change speed from 0.25× to 4×. Press Space outside a control to pause or resume. Opening an overlay holds the clock. Events pause the campaign until resolved.
- **Battles and capture.** Attackers and defenders trade strength and organization; terrain, fortification, local defense, supply, and technology matter. A captured region changes owner and surviving attackers continue their route. Defenders retreat or are destroyed.
- **Weekly strategy underneath.** Every seventh day the AI issues strategic orders, industry and research income arrive, global pressure and trade pacts apply, formations reinforce, and an event may fire.
- **Parallel research.** One military and one civil project run at the same time. Opening a project costs research reserve; weekly income advances both. The defense branch is the civil tree.
- **Campaign Design Bureau.** The Ashworks Laboratory now has a campaign face. Field a draft once for a permanent bonus; the cost and bonus derive from the draft’s Reach, Subtlety, Resilience, and Restraint. Fielded designs are listed in the bureau and counted in the war room.
- **Nation diplomacy.** Envoys warm relations daily. Spend political capital to propose non-aggression pacts, ceasefires, trade conventions, and alliances; the AI answers after two days. Pacts block new attacks and strategic strikes until renounced. Withdraw open offers and see accepted, rejected, and withdrawn history.
- **Observer mode runs live.** The AI controls every bloc, including the watched one, and archive events resolve with the first choice. Pause and speed controls remain.
- **M11 saves migrate.** Save version 2 stores the clock, formations, battles, research slots, diplomacy, and fielded designs. Old saves load into a live campaign with formations; new saves round-trip.
- **Archive UI redesigned.** The war room keeps the 1983 archive / 2076 hardware language: order-of-battle rail, active fronts, formation card, region file, weekly HUD, dispatches, and a compact command nav.
- **Existing content preserved.** 48 regions, 36 technologies, 18 events, 61 codex entries, four modes, the fictional laboratory, 35 audio cues, the four-track CC0 score, the guided tutorial, and the Field Manual remain.

## How to play

1. Start a **New Operation** or open the **guided tutorial** from the title.
2. Select a formation in the order-of-battle rail or on the map.
3. Click a friendly region to move there; click a rival region to attack. Use **Inspect** to read the map without issuing an order.
4. Use **Hold position** to clear a movement order and **Reinforce** to spend conventional reserve on a formation.
5. Use the region file for immediate regional orders: fortify, industrial grant, civil defense, garrison, diplomatic overture, or strategic strike.
6. Open **Research**, **Design Bureau**, **Diplomacy**, and **Economy** from the command nav. They hold the clock while open.
7. Resume the clock. Events pause the campaign; choose a response and read the outcome.

## Verification evidence

- **Tests:** 132 Vitest tests across 23 files pass, including live campaign integration, operational movement/battle/capture, parallel research, design fielding, diplomacy and pacts, observer AI control, save round-trip, and M11 migration.
- **Build and lint:** production build passes; lint reports 0 warnings and 0 errors.
- **Content validation:** 4 blocs (3 playable), 48 regions, 36 technologies, 18 events, 61 codex entries, 8 codex sections, 13,169 codex words.
- **Legacy headless campaign:** seed `AFOW-HEADLESS`, Atlantic Command, Alternate History, 30 turns, ending `peace-worth-keeping`; state fingerprint `7dfea3ba`.
- **Live headless campaign:** seed `AFOW-HEADLESS`, 210 days, ending `peace-worth-keeping`, military victory 44%, civilization survival 93%, Doomsday 32 minutes, escalation 45%, state fingerprint `e4c48689`.
- **Live AI batch:** 100 live operational campaigns complete with 0 failures; the legacy 100-campaign batch also completes with 0 failures (98 peace, 2 fragile continuation).
- **Browser QA:** direct move and attack orders, travel, battle start, capture, events, parallel research, design fielding, diplomacy offers and pacts, observer auto-run and auto-resolved events, save reload, the full guided tutorial, and desktop/mobile layouts were exercised on the dev server, with no horizontal overflow at 390×844.
- **CI and live deployment:** PR #1 merged; CI run `50898078269` passed build, lint, tests, content validation, both headless runs, and both 100-campaign batches. The live page references `index-jZ0WLm2T.js` and `index-LJK2Gsl7.css`, matching the local production build; `LiveCampaignRoom-9j1rJJcV.js` and the M12 lazy chunks return HTTP 200. A fresh live session loaded the title, started a new operation, and opened the operational war room.

## Known limits

- Single-player only. There are no accounts, multiplayer, or backend services.
- Progress is stored in the browser’s local storage. Export/import functions exist in the engine, but the release UI is built around browser saves.
- Formal offers are initiated by the player and answered by the AI. The AI issues diplomatic overtures and respects pacts, but it does not initiate formal offers.
- The live AI-vs-AI batch skews toward the same peace ending; it is a stability sample, not a claim that players cannot reach other endings.
- The operational layer has one abstract formation type per bloc. There is no separate air/naval stack, fog of war, or encirclement model.
- Small map regions remain harder to target by touch than by mouse. The order-of-battle rail provides a larger selection surface.
- All blocs, technologies, laboratory modules, events, and statistics are fictional game systems. No real weapon engineering, specifications, targeting data, or actionable design information is included.
- The roadmap’s G1–G3 gates still call for the owner/GPT-6.3 Astra review. The automated evidence above does not replace that review.

## Repository

Source and issues: https://github.com/Magyarmex/afow-ash-war
