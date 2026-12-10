# M5 launch — merge notes (branch claude/m5-launch-939f7f, commit c7ca8cd)

## Progress format v2 (src/lib/state/progress.svelte.ts)
- Storage key stays `bh:v1`; `CURRENT_VERSION = 2`. v1 → v2 adds `profile {testDate, goalScore, onboarded, placedAt}`,
  `hidden: string[]` and `settings.reducedMotion`. v1 saves are marked onboarded (existing players skip /start).
- `migrate()` now validates every field (bad types fall back to defaults; skills/items entries without a numeric
  rating/box are dropped). `readSave()` returns null for non-saves; `parseImport()` handles backup files.
- New store methods: `isHidden(id)`, `hideItem(id)`, `unhideAll()`, `setProfile()`, `completeOnboarding()`,
  `applyPlacement()`, `exportFile()`, `replaceWith()`, getter `needsOnboarding`, field `isNew`.
- If M3/M4 add fields to Progress, add them to `defaultProgress()` AND to `clean()` in migrate, or they get
  stripped on load. Bump to v3 with a new STEPS entry if old saves need a default.

## Things M3 / M4 should hook into
- **Reported questions**: only the play-page loader filters `progress.isHidden`. Daily Brainhack, review queue,
  boss rounds and games that pick items must also filter `!progress.isHidden(item.id)` (select.ts untouched).
- **Export**: backups include every other `bh:*` localStorage key as raw strings in `extra`, restored on import.
  So M4's game-score key is covered if it starts with `bh:`.
- **Reduced motion**: `<html data-motion="reduce">` when the setting is on; app.css mirrors the OS media query.
  JS animations (Tween etc.) should check `progress.data.settings.reducedMotion` as well as `prefersReducedMotion`.
- **Onboarding redirect** lives in `src/routes/+layout.ts` load (browser only). New routes need nothing.
- New tokens in app.css: `--on-good`, `--on-bad` (text on green/red); light `--primary-soft` darkened to #6446f0
  for link contrast. Use them instead of hardcoded #06261a / #fff on `--good` / `--bad`.

## Possible conflicts
- `Round.svelte`: report button (markup after the actions/sheet, `report()` function, `.report*` styles), letter
  colours switched to tokens, striped `.segments .bad`.
- `+layout.svelte` (SW update handling + motion effect), `+layout.ts` (load added), `app.html` (one line in the
  pre-paint script), `Icon.svelte` (download/upload/flag icons), `Results.svelte` (2 lines), `settings/+page.svelte`.
- Service worker uses SvelteKit 3 `$app/manifest` (`$service-worker` is removed in Kit 3). No web manifest added.
