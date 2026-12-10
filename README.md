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
| `scripts/build-content.ts` | Validates content, runs `verify` checks, renders KaTeX, writes `src/lib/generated/` |
| `src/lib/engine/` | Pure game logic: scoring, rating/mastery, review boxes, streaks, levels, selection |
| `src/lib/state/` | Progress saved to localStorage (`bh:v1`) |
| `src/lib/components/`, `src/routes/` | The app (SvelteKit 3, Svelte 5, static adapter) |

### Writing questions

- The schema lives in `src/lib/content/schema.ts`. `npm run content` fails on any problem and names the file and question ID.
- Math questions should include a `verify` predicate. The build checks that it's true for the answer and false for every distractor.
- Only `ai-verified` and `human-verified` questions are published. Set `BH_INCLUDE_DRAFTS=1` to preview drafts locally.
- Text supports `$inline math$`, `$$display math$$`, `\$` for a literal dollar sign, `**bold**`, `*italic*` and `____` for a blank.

## Deploy

On Cloudflare Pages, use build command `npm run build` and output directory `build`.

SAT is a trademark of College Board, which is not affiliated with Brainhack.
