# Brainhack

Free, game-like exam prep. Short timed rounds, a shortcut card on every miss, spaced review and a game layer (XP, combos, streaks, mastery). It's a fully static site: progress is saved in your browser, and there's no backend or runtime AI.

See [PLAN.md](PLAN.md) for the product plan and milestones.

## Run it

Needs Node 22.18 or newer.

```sh
npm install
npm run dev       # http://localhost:5173
npm test          # unit tests (engine + content compiler)
npm run check     # content build + type check
npm run build     # static site in ./build
npm run preview   # serve ./build on http://localhost:4173
```

## How it fits together

| Path | What |
|---|---|
| `content/taxonomy/*.yaml` | Exam → sections → domains (worlds) → skills |
| `content/techniques/*.yaml` | Technique ("trick") cards that shortcuts link to |
| `content/<exam>/<section>/<skill>.yaml` | Questions, one file per skill |
| `pipeline/` | Local AI authoring pipeline: blueprints, generator, checks, reports (see below) |
| `scripts/build-content.ts` | Validates content, runs `verify` checks, renders KaTeX, writes `src/lib/generated/` |
| `src/lib/engine/` | Pure game logic: scoring, rating/mastery, review boxes, streaks, levels, selection |
| `src/lib/state/` | Progress saved to localStorage (`bh:v1`) |
| `src/lib/components/`, `src/routes/` | The app (SvelteKit 3, Svelte 5, static adapter) |

### Writing questions

- The schema lives in `src/lib/content/schema.ts`. `npm run content` fails on any problem and names the file and question ID.
- Math questions should include a `verify` predicate. The build checks that it's true for the answer and false for every distractor.
- Only `ai-verified` and `human-verified` questions are published. Set `BH_INCLUDE_DRAFTS=1` to preview drafts locally.
- Text supports `$inline math$`, `$$display math$$`, `\$` for a literal dollar sign, `**bold**`, `*italic*` and `____` for a blank.

### AI question pipeline (local only, fully automatic)

`pipeline/` writes, checks and publishes questions with AI models, with no human review step. It runs only on your machine. The site never calls an AI, and the key never goes in the repo or in CI.

It works with any OpenAI-compatible endpoint (currently tokens.bd) or with Anthropic directly. Default models on tokens.bd:
- Gemini 3.8 Flash writes, revises and reviews the questions. It reasons the most deeply of the available models.
- GPT-6 Luna and DeepSeek V4.1 Flash are the blind solvers. They come from two other model families, so their mistakes don't overlap with the writer's.

You can override the model for each role in `.env` (see `.env.example`).

1. Copy `.env.example` to `.env` (git-ignored) and fill in the key and base URL. `npm run pipeline -- --check-key` sends each model one tiny test question.
2. Write a blueprint at `pipeline/blueprints/<exam>/<skill>.yaml`: subskills, techniques, traps, the format mix and the difficulty mix.
3. Preview the prompts without spending anything: `npm run pipeline -- --skill linear-inequalities --count 10 --dry-run`
4. Run one skill, `npm run pipeline -- --skill linear-inequalities --count 10`, or every blueprint, `npm run pipeline -- --all --count 10`.

For each question the pipeline:

1. Generates it with structured output. The writer must work the question out and test every choice before it gives the key.
2. Runs the same checks as `npm run content` (schema, `verify` code, distinct choices, at most 3 shortcut steps, KaTeX, technique exists), plus a near-duplicate check.
3. Has two fresh calls solve it blind, without the key, shortcut or trap. Both must match the key. Boss-level questions (difficulty 5) need a third blind solve, with the choices in a shuffled order, that also matches.
4. Asks a critic to review it against the PLAN.md checklist.

A question that fails any step is revised, up to 2 times, and every check runs again after each revision.

| Result | What happens |
|---|---|
| Passes every check | Published automatically: appended to `content/<exam>/<section>/<skill>.yaml` as `ai-verified` |
| Still fails after its revisions | Rejected automatically: never written to content, kept only in the run log |

**Spending caps.** Both caps are enforced automatically, and the pipeline stops by itself when it reaches either one.

| Cap | Default | Set in `.env` |
|---|---|---|
| Per run | $5 | `PIPELINE_MAX_RUN_USD` |
| Total, across every run logged in `pipeline/reports/` | $50 | `PIPELINE_BUDGET_USD` |

The defaults live in `pipeline/lib/config.ts`.

**Stopping and resuming.** It's safe to stop a run at any time:
- Each question is saved as soon as it passes, and each API call's cost goes into `pipeline/reports/ledger.jsonl` as soon as the call returns.
- Re-running `npm run pipeline:all` picks up where it left off: it skips existing blueprints and fills each skill's gap in passes (every skill to 8, then 12, then 20).
- Skills are taken one world at a time in rotation, so a run that hits its cap still leaves every world playable.

Each run writes `pipeline/reports/<time>-<skill>.md` and a `.json` log. They record:
- how many questions were generated, published and rejected,
- why each rejected question failed,
- token usage,
- cost, using the prices the endpoint lists for each model.

## Cloud accounts

The site works as a guest with local browser progress. Account creation takes a username and a password of at least six characters. Signed-in browsers save locally and sync XP, streaks, review, and game scores to Postgres when online.

Connect the Neon database to the Vercel project and set `DATABASE_URL` in the server environment. Run `npm run accounts:migrate` once against that database before deploying the account feature. The Vercel build packages the account endpoint alongside the static site. The database connection stays server-side.

The weekly league counts each correctly answered question once per player per week. Anonymous calibration is opt-in from Settings. The server aggregates the outcomes by question and revision. The `brainhack.question_calibration` view exposes aggregate accuracy after 30 attempts.

## Deploy

On Cloudflare Pages, use build command `npm run build` and output directory `build`.

SAT is a trademark of College Board, which is not affiliated with Brainhack.
