# M4 Games: hand-over notes

Branch: `claude/m4-games-d139cb` (3 commits on top of c7a655e). Merges cleanly into main as of 10e2dba (checked with `git merge-tree`).

## Built
- `/games/speed`: Speed Math. 19 seeded generators in `src/lib/games/speed/generators.ts`, 60 s (120 s in relaxed timer mode), combo multiplier, countdown ring, number pad plus keyboard. `?seed=N` replays a fixed run.
- `/games/match`: 25 vocab boards (`src/lib/games/data/match.ts`), 90 s, keys 1–4 and A–D.
- `/games/spot`: 48 sentences, 11 rules (`src/lib/games/data/spot.ts`), 8 per round, keys 1–5.
- `/boss/[world]`: unlocks at Silver on ceil(70%) of the world's playable skills. Up to 10 of the hardest questions, 3 hearts, boss HP = questions − 2. Per-question timer = world.secPerQuestion (none in relaxed mode). Answers go through `progress.recordAnswer` (misses go to review) and `progress.addXp`. Win bonus: 100 + 20 per heart left.
- `/games` hub with best scores and the boss trophy shelf.
- Storage: `bh:games:v1` (`src/lib/games/store.svelte.ts`). `bh:v1` is not touched.
- Tests: 66 new (generators re-checked by an independent evaluator, content checks, boss rules, store migration).

## Files touched outside src/lib/games, src/routes/games, src/routes/boss
- `src/lib/components/Icon.svelte`: added 7 icons (heart, trophy, timer, erase, link, target, pad) after `cards`.
- `src/routes/+page.svelte`: 1 import plus `<GamesEntry />` before the sections loop (M3 owns home: keep these 2 lines).
- `src/routes/world/[world]/+page.svelte`: boss node only, plus 4 script lines and boss CSS.

## Merge notes
- No change to Round.svelte, select.ts, review.ts or progress.svelte.ts.
- PLAN says "retry after one review round" after a boss loss. Not built: retry is open straight away. M3's review queue could gate this later.
- The game routes have no bottom nav. If M3's nav is a layout component, it may need to be hidden on `/games/*` play screens and `/boss/*`.
