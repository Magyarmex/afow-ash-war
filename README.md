# AFOW: The Ash War

> **Win the war. Save the world.**
>
> *Victory is not survival.*

A single-player browser strategy game and interactive military encyclopedia set in an alternate 1983, fought with late-twenty-first-century hardware. The player commands one of three blocs through the seven-month Ash War, balancing military victory against the survival of the systems that sustain an advanced civilization.

The visual language is a **1983 command archive looking at 2076–2096 technology**: paper dossiers, CRT terminals, analog instruments, and hard-sci-fi systems. The technology is not 1980s hardware. The archive is.

## Status

**M0–M12 complete — The Living War is live. The game now runs on a pausable operational clock with named formations, direct move/attack orders, visible battles and capture, parallel military/civil research, a campaign Design Bureau, and nation-level diplomacy with envoys, offers, and pacts. The deterministic engine, 48-region map, strategic exchange and collapse, four modes, 61-entry Field Archive, fictional laboratory, 35 audio cues, four-track CC0 score, guided tutorial, and Field Manual remain.**

- Repository scaffold: Vite + React + TypeScript.
- Live: <https://magyarmex.github.io/afow-ash-war/>.
- Release notes: [RELEASE_NOTES.md](RELEASE_NOTES.md).
- Budget: **300 MXN total**. The project is measured in cost, not human timelines.
- Primary build agent: DeepSeek V4.1 Flash 1214. Minimal oversight: GPT-6.3 Astra and the project owner.

## Run locally

```bash
npm install
npm run dev
npm run build
npm test
npm run validate
npm run simulate
npm run simulate -- --live
npm run batch -- 100 --live
```

The production build is a static site; GitHub Pages serves it from the `dist` artifact. `npm run validate` checks the content graph. `npm run simulate` runs the legacy deterministic 30-turn headless campaign; `npm run simulate -- --live` runs a full 210-day live operational campaign. `npm run batch -- 100 --live` runs a 100-campaign live AI batch.

## Documentation

| Document | What it covers |
|---|---|
| [PLAN.md](PLAN.md) | Game identity, 1.0 scope, design, content, architecture, art direction, testing, risks, and definition of done |
| [ROADMAP.md](ROADMAP.md) | Cost-based milestones, acceptance criteria, gates, and budget rules |
| [AGENTS.md](AGENTS.md) | Operating contract for the DeepSeek agent workflow |
| [docs/AGENT_WORKFLOW.md](docs/AGENT_WORKFLOW.md) | The executable agent loop: select, build, verify, measure, commit |
| [docs/COST_MODEL.md](docs/COST_MODEL.md) | Token rates, MXN budget, measurement method, and stop rules |
| [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) | The 1983 archive / 2076 hardware visual system |
| [docs/TECH_TIMELINE.md](docs/TECH_TIMELINE.md) | What "2076–2096 hard sci-fi" means for the setting and content |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decisions already made, so agents do not re-litigate them |
| [docs/reference/README.md](docs/reference/README.md) | The owner's visual reference board and what to take from it |
| [docs/ASSESSMENT.md](docs/ASSESSMENT.md) | Scale, cost, and revenue background |
| [STATUS.md](STATUS.md) | Current milestone, budget, and next action |
| [RELEASE_NOTES.md](RELEASE_NOTES.md) | Release candidate highlights, verification evidence, and known limits |
| [docs/RED_TEAM_REPORT.md](docs/RED_TEAM_REPORT.md) | M10 findings, fixes, verification, and remaining limits |
| [docs/CREDITS.md](docs/CREDITS.md) | Music, sound, font, and art credits and licenses |
| [docs/roadmap.json](docs/roadmap.json) | Machine-readable roadmap state |
| [docs/cost-ledger.json](docs/cost-ledger.json) | Measured cost ledger |

## Cost measurement

```bash
node scripts/cost-report.mjs
```

The script reads the current DSH session log and reports token usage and cost at the current DeepSeek rates. See [docs/COST_MODEL.md](docs/COST_MODEL.md).

## Ownership

All original AFOW content, including the setting, names, text, art, and code, is © 2026 Magyarmex. No license is granted yet. Third-party dependencies retain their own licenses.
