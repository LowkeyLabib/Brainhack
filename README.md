# Brainhack

Free, game-like exam prep. Short timed rounds, a shortcut card on every miss, spaced review and a game layer (XP, combos, streaks, mastery). The game is served as a static site. Progress is saved in your browser and can sync through the account service.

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

Browser checks use the built site. Install Chromium with `npx playwright install chromium`, then run `npm run build` and `npm run test:e2e`. GitHub Actions runs these checks alongside the type check and unit suite.

## How it fits together

| Path | What |
|---|---|
| `content/taxonomy/*.yaml` | Exam → sections → domains (worlds) → skills |
| `content/techniques/*.yaml` | Technique ("trick") cards that shortcuts link to |
| `content/<exam>/<section>/<skill>.yaml` | Questions, one file per skill |
| `pipeline/` | Offline question templates, plus historical blueprints and reports |
| `scripts/build-content.ts` | Validates content, runs `verify` checks, renders KaTeX, writes `src/lib/generated/` |
| `src/lib/engine/` | Pure game logic: scoring, rating/mastery, review boxes, streaks, levels, selection |
| `src/lib/state/` | Progress saved to localStorage (`bh:v1`) |
| `src/lib/components/`, `src/routes/` | The app (SvelteKit 3, Svelte 5, static adapter) |

### Writing questions

- The schema lives in `src/lib/content/schema.ts`. `npm run content` fails on any problem and names the file and question ID.
- Math questions should include a `verify` predicate. The build checks that it's true for the answer and false for every distractor.
- Questions marked `ai-verified`, `human-verified`, or `template-verified` are published. Set `BH_INCLUDE_DRAFTS=1` to preview drafts locally.
- Text supports `$inline math$`, `$$display math$$`, `\$` for a literal dollar sign, `**bold**`, `*italic*` and `____` for a blank.

### Offline question pipeline

Run `npm run pipeline:all` to generate and validate a bank of at least 20 questions for each SAT skill, with additional challenge and expert questions. The content build runs the same process automatically for development and releases. Generation uses local templates and costs $0 in API tokens.

```sh
npm run pipeline:all
npm run pipeline -- --skill linear-inequalities --count 3 --dry-run
```

`--skill` filters the report, `--count` lists up to that many examples per skill, and `--dry-run` validates the full bank without writing build output. Templates produce reproducible questions and stable IDs. The build checks answer predicates for numeric questions, removes duplicate stems, validates the schema, and renders the questions. Language templates pair fixed grammar rules or context clues with a single keyed answer. The generated drills cover fewer problem patterns than the existing question bank. Published YAML remains in the bank, and previous run reports and blueprints are available in `pipeline/`.

## Cloud accounts

The site works as a guest with local browser progress. Account creation takes a username and a password of at least six characters. Signed-in browsers save locally and sync XP, streaks, review, and game scores to Postgres when online.

Connect the Neon database to the Vercel project and set `DATABASE_URL` in the server environment. Run `npm run accounts:migrate` once against that database before deploying the account feature. The Vercel build packages the account endpoint alongside the static site. The database connection stays server-side.

The weekly league counts each correctly answered question once per player per week. Anonymous calibration is opt-in from Settings. The server aggregates the outcomes by question and revision. After at least 60 attempts and a sustained difference from the authored difficulty, the calibration endpoint can adjust future selection by one level. It uses the existing `brainhack.question_calibration` view. XP and saved skill ratings continue to use the authored difficulty.

## Deploy

Vercel builds the site and the account function with `npm run build`. The project deploys from `main` and uses the sensitive Production `DATABASE_URL` set by the Neon integration. See [AGENTS.md](AGENTS.md) for the release workflow.

SAT is a trademark of College Board, which is not affiliated with Brainhack.
