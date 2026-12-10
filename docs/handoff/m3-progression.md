# M3 progression — hand-over (branch claude/m3-progression-cc4747)

Built: /review (review queue + twins), /daily + home DailyCard (Daily Brainhack, +50 once a day),
/deck (Trick Deck + dialog), /stats ("Me"), BottomNav (home, world, review, deck, stats).
Engine: select.ts findTwin/pickReview/countDue, review.ts serveTwin, daily.ts planDaily (tests in
twins.test.ts, daily.test.ts). Checks: svelte-check 0/0, vitest 44 passed, build OK.

## Files touched outside M3-only areas (merge attention)
- src/lib/state/progress.svelte.ts (M5 owns format/migration): two NEW OPTIONAL fields on Progress,
  `brainhackDay?: string` and `bestStreak?: number`. Read defensively (getters `brainhackDoneToday`,
  `bestStreak` fall back). Current migrate() keeps them via `...p`; M5's migration must keep
  (or default) them. Also new methods: markTwinServed, dueCount, completeBrainhack. addXp updates bestStreak.
- src/lib/components/Round.svelte (M5 adds a report button): added a module <script> exporting
  `MixedRound`, made world/skill/pool optional, one optional `mixed` prop. Small hunks in startRound,
  check (onAnswer hook), finish (onFinish bonus), exit link, skill label, <Results> props.
- src/lib/components/Results.svelte: props changed from world/skill to title/backHref/backLabel
  (+ optional bonusNote, starsFromAccuracy); onReplay now optional. Any other caller of Results must update.
- src/routes/world/[world]/+page.svelte (M4 owns the boss node): only added the BottomNav import
  and `<BottomNav />` after </main>.
- src/routes/+page.svelte: DailyCard at top, BottomNav at bottom, padding-bottom 48→24.
- src/lib/components/Icon.svelte: new icons home, user, clock, target.
- src/lib/content/load.ts: loadAllQuestions(), skillName().

## Notes
- Twin served => original's due moves to the next day (so it isn't repeated right after its twin).
- Nav badge counts due items from saved state only; /review counts against loaded content (rev match),
  so a retired/rewritten item could make the badge 1 higher than the queue.
- New pages (/review, /daily, /deck, /stats) should be added to the service worker / prerender lists if M5 keeps one.
