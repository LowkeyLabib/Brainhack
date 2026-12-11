# AGENTS.md

Read this file before changing Brainhack. [PLAN.md](PLAN.md) is the product specification. This handoff records what is deployed and what remains.

Last verified against production on 2026-12-12.

## Project and release rules

- The live site is [Brainhack](https://brainhack-six.vercel.app). The repo is [LowkeyLabib/Brainhack](https://github.com/LowkeyLabib/Brainhack). Pushing to `main` triggers the production Vercel deployment.
- Commit locally and ask the owner for explicit approval before pushing to `main`. Use “Push N commits to main (deploys live)?” Never force-push or rewrite `main`.
- Every commit must be authored and committed as `LowkeyLabib <259932219+LowkeyLabib@users.noreply.github.com>`. Verify `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` before committing. Keep the repo-local config. The separate `Lunxtic` account and the owner's Gmail must never author or push these commits.
- Git commits and pull requests must omit AI attribution and co-author trailers.
- Content is published through automatic validation. The owner never reviews, approves, samples, or edits questions. For a pipeline run, report the generated, published, rejected, and cost totals.
- Keep secrets out of source, logs, chat, and the client build. `DATABASE_URL` is a sensitive Production variable in Vercel and is read only by the server. Keep actual `.env` files untracked and preserve them.
- Keep `adapter()` option-free in `vite.config.ts` so adapter-static detects Vercel. The `postbuild` script packages the separate account function.
- Use Arcade Neon tokens from `src/app.css`, `Icon.svelte` for icons, and `Logo.svelte` for the logo. Dark is the default. Preserve light and system themes, keyboard input, and reduced motion.
- The Claude milestone branches have been integrated. Before removing a milestone worktree, verify that its work is merged and the build passes.

## What is live in v2

Production deployment `0553215` is live. The site serves prerendered SvelteKit pages and a Node account endpoint at `/api/account`. The `brainhack-postgres` Neon database is on the free plan, connected to Production, and has the account, progress, weekly league, and calibration schema applied.

- The SAT game loop is live with timed and relaxed rounds, shortcuts, XP, streaks, mastery, bosses, onboarding, Daily Brainhack, the Trick Deck, reports, FSRS review, and progress import/export. The browser retains guest progress and can play offline. Updates preserve an active round until the player leaves it.
- Username signup accepts passwords of at least six characters without composition rules. Live testing verified that a mobile signup uploads existing XP and a separate desktop sign-in restores progress earned afterward.
- Weekly leagues count distinct correct answers. Anonymous question counts are opt-in and are aggregated by question revision. The `brainhack.question_calibration` view exposes accuracy after 30 attempts.
- Practice includes CAT Quant, IELTS reading with vocabulary-in-context and links to shared vocabulary and grammar games, and SAT Reading & Writing exercises for evidence, context, and transitions. The SAT mock has two adaptive modules per section. All three mini-games support seeded challenge links.
- Production has 600 SAT bank questions across 29 skills, plus 36 SAT Reading & Writing and 24 IELTS practice questions. Match has 60 boards with keyboard, tap, and pointer drag controls. Older challenge links still use the original 30-board pool. Spot the Error has 68 sentences, and Speed Math has 19 generators.
- `npm run pipeline:all` uses local templates and the content compiler. The production bank includes 432 locally generated items, with zero rejected and $0 in API costs on the latest run. The earlier AI blueprints and reports are historical.
- The live v1 mobile launch audit scored 95 for performance and 100 for accessibility. The v2 release passed the test suite and the signup, cross-device sync, and route checks. The browser update and offline checks passed against consecutive v2 builds.

## Plan follow-up

- The local follow-up adds 20 SAT Reading & Writing exercises and gives both mock sections a domain mix based on the published SAT proportions. IELTS gains dedicated grammar and vocabulary routes. Settings gains level-based themes and avatars, and optional answer sounds. GitHub Actions will run the local Playwright and axe checks once the workflow lands.
- Further content work includes harder questions for advanced mock modules and boss rounds, more varied evidence passages and figures, and automatic difficulty adjustments once enough real responses are available in the calibration view.

## Development

Use Node 22.18 or newer.

| Task | Command |
|---|---|
| Install | `npm ci` |
| Build and validate the question bank | `npm run pipeline:all` |
| Preview a skill report | `npm run pipeline -- --skill linear-inequalities --count 3 --dry-run` |
| Check the app | `npm run check` |
| Unit tests | `npm test` (use `-- --pool=threads` if Windows blocks worker processes) |
| Local build and preview | `npm run build`, then `npm run preview` |
| Browser and accessibility tests | `npx playwright install chromium`, `npm run build`, then `npm run test:e2e` |
| Apply the account schema | `npm run accounts:migrate` with the intended server `DATABASE_URL` |

Content compiles from `content/` and `pipeline/offline/` into ignored `src/lib/generated/` files. Save migrations and browser sync live in `src/lib/state/`. Engine logic and the practice banks are under `src/lib/engine/` and `src/lib/practice/`. The account function and schema are under `server/`. Mini-game data lives in `src/lib/games/data/`.

Before requesting a production push, run the content pipeline, type check, tests, build, and the relevant browser flows. After an approved push, verify the deployed commit and affected routes. For changes to accounts, sign in from a second browser and confirm the save loaded from Neon.
