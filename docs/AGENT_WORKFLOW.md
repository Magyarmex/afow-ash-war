# Agent Workflow

This is the executable loop for a DeepSeek agent building AFOW: The Ash War. It is designed for an agent with no prior context beyond the repository.

## Roles

| Role | Responsibility |
|---|---|
| **DeepSeek V4.1 Flash 1214** | Primary builder: code, content, tests, docs, commits, deployment |
| **GPT-6.3 Astra** | Minimal gate reviewer at G1 and G3 only; small diff summaries and specific questions; hard cap 25 MXN per review |
| **Owner** | Final authority on scope, budget, taste, and irreversible decisions |

The owner does not need to approve every step. The agent proceeds until a stop condition or a gate.

## State files

Read these before every run:

| File | Purpose |
|---|---|
| `AGENTS.md` | Operating contract and non-negotiables |
| `STATUS.md` | Current milestone, spend, next action, blockers |
| `docs/roadmap.json` | Machine-readable milestones, caps, status, dependencies |
| `docs/cost-ledger.json` | Measured spend |
| `docs/COST_MODEL.md` | Rates and measurement method |
| `PLAN.md` | Game design and 1.0 scope |
| `docs/DECISIONS.md` | Decisions already made |

`docs/roadmap.json` is the source of truth for milestone state. `ROADMAP.md` is a human-readable summary. If they disagree, fix the summary.

## The loop

### 1. Select

Find the first milestone in `docs/roadmap.json` with:

- `status: "pending"`, and
- every `depends_on` entry has `status: "done"`.

If none is available, the project is complete or blocked. Report.

Set the milestone to `in_progress` and update `STATUS.md`.

### 2. Budget check

Before spending:

- Compare `spent_mxn` and `cost_cap_mxn` for the milestone.
- Compare the total remaining budget.
- If the milestone is at 80% of its cap, stop adding scope and finish the acceptance criteria.
- If the total remaining is below 60 MXN, stop and report.

### 3. Build the smallest verified increment

- Prefer the smallest change that advances an acceptance criterion.
- Write or update tests when the change is in the engine or data layer.
- Keep engine logic pure; no React imports in `src/engine`.
- Keep content in `src/data`; validate IDs and cross-links.
- Do not add a paid dependency. Check the license if adding a free dependency.
- Do not write real weapon specifications, real bio/chem agent designs, or actionable technical detail.

### 4. Verify

Run the relevant commands:

```bash
npm run build
npm test          # once M1 adds the script
npm run lint      # if configured
node scripts/cost-report.mjs
```

Check the acceptance criteria in `docs/roadmap.json`. If the milestone touches the UI, run the app and inspect it. If it touches deployment, verify the live URL after CI.

### 5. Measure

Run:

```bash
node scripts/cost-report.mjs
```

Add an entry to `docs/cost-ledger.json` with:

- milestone,
- description,
- model,
- session id,
- input/output/cached tokens,
- cost in MXN,
- source (`scripts/cost-report.mjs`).

Update the totals in the ledger and in `docs/roadmap.json` (`budget.spent_mxn`, `budget.remaining_mxn`).

### 6. Commit and push

Use a small, descriptive commit message:

```
M1: add seeded turn engine and 30-turn headless run
```

Push to `main`. The GitHub Actions workflow builds and deploys. Wait for CI to finish. If it fails, fix it before marking the milestone done.

### 7. Verify the live site

For milestones that change the UI or deployment:

- Open <https://magyarmex.github.io/afow-ash-war/>.
- Confirm the page loads and the current change is visible.
- Check the browser console for errors.

### 8. Update state

- Mark the milestone `done` only if every acceptance criterion is verified.
- If not done, leave it `in_progress` and record the next increment.
- If blocked, set `blocked` with a concrete reason.
- Update `STATUS.md`.
- Update `ROADMAP.md` if the summary changed.
- Add a decision to `docs/DECISIONS.md` if the work made a non-obvious choice.

### 9. Continue

Move to the next eligible milestone. Repeat until the objective is complete or a stop condition applies.

## Gate reviews

### G1 — after M4

The campaign is playable with conventional and strategic layers, collapse, and endings.

Send GPT-6.3 Astra a **small** package:

- The milestone acceptance evidence.
- The changed file list.
- A 1-page summary of the game loop and state model.
- 3–5 specific questions (e.g., "Is the victory/survival distinction clear in the end report?").

Do not send the whole repository or the full session transcript. If the review would exceed 25 MXN, skip it and ask the owner.

### G3 — after M9

The release candidate is verified live. Send the same kind of small package, focused on release readiness, the final acceptance evidence, and any known limitations.

## Stop conditions

Stop and write a report in `STATUS.md` if:

- Remaining budget < 60 MXN.
- A milestone would exceed its cap.
- A GPT review would exceed the reserve.
- The work requires a real-world sensitive capability.
- A required decision is irreversible and the owner has not decided.
- CI or deployment is broken and the cause is outside the milestone scope.

## Commit and branch policy

- Work on `main` for speed; the repository has a single builder.
- Commit at least once per verified increment.
- Do not commit secrets, API keys, session transcripts, or private data.
- Do not commit `node_modules`, `dist`, or build caches.
- The GitHub Actions workflow deploys from `main`.

## Definition of done for a milestone

A milestone is done when:

1. Every deliverable exists.
2. Every acceptance criterion is verified with evidence.
3. Build and tests pass.
4. Content validation passes (where relevant).
5. The live site reflects the change (where relevant).
6. The cost ledger and roadmap are updated.
7. CI is green.

## Example run

1. Read `STATUS.md`, `docs/roadmap.json`, `docs/COST_MODEL.md`.
2. M1 is pending and depends on M0 (done). Set M1 to `in_progress`.
3. Implement the seeded RNG and state model with tests.
4. Run `npm test`; run the headless 30-turn script.
5. Run `node scripts/cost-report.mjs`; record 8.40 MXN.
6. Commit, push, wait for CI.
7. Mark M1 done; set M2 in progress; update `STATUS.md`.
