# Brainhack — Plan (v1)

A free, game-like exam prep website. Short timed rounds grouped into worlds, a Shortcut card on every miss, spaced repetition for weak spots, and a game layer (XP, streaks, levels, combos, bosses, skill map). It keeps examveda-level depth but plays like a game.

**Status:** v2 is live on Vercel with Neon. [AGENTS.md](AGENTS.md) tracks the deployed features and remaining work. The original v1 design below records the planned experience. The live project uses a local, zero-token content pipeline and publishes through automatic validation.

## Constraints

- **$0 to deploy:** a fully static site on Cloudflare Pages. No paid backend.
- **No runtime AI.** Content is pre-written and checked; AI is used only offline, while authoring.
- **Progress lives in localStorage** for v1. Accounts and leaderboards come later.
- **Mobile-first, fast, accessible.**

---

## 1. Launch exam: SAT

The first worlds are:

- **SAT Math:** Algebra, Advanced Math, Problem-Solving & Data Analysis, Geometry & Trigonometry.
- **SAT Reading & Writing**, limited to *Standard English Conventions* (grammar) and *Words in Context* (vocab).

**Why SAT:**
- Every section is auto-gradable.
- Digital SAT questions are short and stand alone, which suits 60–90 s rounds.
- All three mini-game formats map onto it directly.

The other Reading & Writing areas (Information & Ideas, Craft & Structure, Expression of Ideas) need longer passages, so they move to v2.

---

## 2. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **SvelteKit + static adapter, Svelte 5, TypeScript** | Small bundles for fast phones, built-in transitions for game feel, every page pre-rendered |
| Styling | Svelte's scoped CSS + CSS colour/spacing variables (light/dark) | No extra dependency |
| Math | **KaTeX**, rendered at build time (MathML output for screen readers) | No math-rendering cost on the phone |
| Content | Questions written in **YAML**, checked against a **Zod** schema, compiled to one JSON file per world and loaded lazily | Easy to read and diff when reviewing; a bad question fails the build |
| Saving progress | localStorage under one versioned key, with upgrade steps between versions, plus a progress export/import file | No backend; the file is the backup until accounts exist |
| Offline | SvelteKit service worker (installable app) | Practice offline |
| Tests | **Vitest** (scoring, review scheduling, mastery), **Playwright** smoke tests, **axe** accessibility checks | |
| Hosting | **Cloudflare Pages** | Unlimited bandwidth on the free tier, a preview link for every pull request |
| Analytics | Cloudflare Web Analytics | Free, no cookies |
| Bug reports | "Report question" button that opens a pre-filled GitHub issue | $0, linked to the question ID |
| Authoring scripts | TypeScript in `/pipeline`, Anthropic SDK; run locally, never deployed | One language for the whole repo |

### Planned repo layout

```
/src                      app (routes, components, game engine)
/src/lib/engine           scoring, rating/mastery, review scheduling, question selection (pure TS, unit-tested)
/src/lib/generators       Speed Math question generators (code, unit-tested)
/content/taxonomy/sat.yaml       exams → sections → domains → skills
/content/sat/math/<skill>.yaml   questions, one file per skill
/content/sat/rw/<skill>.yaml
/content/techniques/*.yaml       technique (trick) cards
/pipeline                 authoring and checking scripts (local only, never deployed)
/tests                    Playwright and accessibility tests
```

### API key safety

- **Keys never go in the site, the repo or CI.** Anything shipped in a static site is readable by anyone.
- The authoring scripts run only on the owner's machine, signed in with `ant auth login` or an `ANTHROPIC_API_KEY` in a `.env` file that git ignores.

---

## 3. Data format

There are three content types:

- **Questions** (below).
- **Technique cards:** reusable tricks, collected into the Trick Deck.
- **Speed-math generators:** code, not data. They create endless drills and are unit-tested.

### Question

```yaml
# content/sat/math/linear-equations.yaml  (one file per skill)
- id: sat-m-alg-lineq-0042
  rev: 1                          # bump when content changes
  exam: SAT
  section: math                   # math | rw
  domain: algebra
  skill: linear-equations-one-var
  difficulty: 2                   # 1–5, mapped to a rating for adaptive selection
  format: mcq                     # mcq | grid | match | spot-error
  timeSec: 60                     # target time; beating it earns the speed bonus
  stem: "If $3x - 7 = 2x + 5$, what is the value of $x$?"
  choices:
    - {id: A, text: "$2$"}
    - {id: B, text: "$12$"}
    - {id: C, text: "$-2$"}
    - {id: D, text: "$-12$"}
  answer: B                       # grid questions: {value: "7/2", accept: ["3.5", "7/2"]}
  shortcut:
    technique: collect-on-bigger-side   # links to a technique card
    trick: "Move the x terms to the side with the bigger coefficient: no negatives."
    steps: ["3x − 2x = x", "5 + 7 = 12", "x = 12"]   # at most 3 steps
    trap: "−2 comes from 5 − 7: the −7 moved across without flipping its sign."
    trapChoice: C                 # must be one of the wrong choices
  explanation: "Full worked solution (collapsed by default)…"
  distractors: {A: "…", C: "sign error", D: "…"}
  verify: {kind: js, expr: "solve('3x-7=2x+5')"}   # math only; run by the pipeline
  meta: {author: "ai:claude-opus-5-5", status: ai-verified, reviewedBy: null}
```

### Mini-game formats

- **match:** `pairs: [{term, meaning}]`, 4–6 pairs per set.
- **spot-error:** `segments: [...]`, `errorIndex`, `fix`, `rule` (e.g. `subject-verb-agreement`).

### Technique card

`id`, `name`, `oneLiner`, `whenToUse`, `example`, `skills: [...]`.

### Question status

`draft → checked → ai-verified → human-verified`, or `retired`. Only `ai-verified` and above get published.

### Saved progress (localStorage)

One key, `bh:v1`, holding:

```
{ version, profile{createdAt, testDate, goalScore, dailyGoal},
  xp, level, streak{count, lastDay, freezes},
  skills{[skillId]: {rating, attempts, correct, lastSeen}},
  items{[itemId]: {box, due, seen, wrong, rev}},
  cards[], badges[], settings{timerMode, sound, reducedMotion, theme} }
```

Upgrade steps run whenever `version` changes. Progress export/import uses the same JSON.

---

## 4. Game loop, scoring, progression

### Core loop

1. Pick a skill node, or tap "Daily Brainhack".
2. Play a round of 8 questions (about 5 minutes).
3. Get instant feedback; a wrong answer shows the Shortcut card.
4. See results: XP, stars, and misses sent to review.
5. The map updates.

### Scoring

- **Correct answer:** 10 + 5 × (difficulty − 1) XP.
- **Speed bonus:** +25% if you beat `timeSec`.
- **Combo multiplier:** ×1.5 at 3 in a row, ×2 at 6, ×3 at 10. A miss resets it.
- **Wrong answer:** 0 XP. Tapping "Got it" after reading the Shortcut card (shown for at least 3 s) earns **+2 XP**, which rewards reading the feedback.
- **Comeback:** +5 bonus for getting a review question right.
- **Round bonuses:** +20 for finishing a round, +30 for a perfect round.
- **No hearts and no negative XP**, except lives in boss rounds.

### Mastery and adaptive difficulty

Mastery uses an Elo-style rating:

- **Skill rating** `R` starts at 1000, or wherever the placement quiz puts it.
- **Question rating** `D` comes from difficulty: 1 → 800, 2 → 900, 3 → 1000, 4 → 1100, 5 → 1200.
- **Expected score:** `E = 1 / (1 + 10^((D − R)/400))`.
- **Update:** `R += K × (result − E)`, with `K` = 32 for the first 20 attempts and 16 after that.
- **Question selection:** questions within ±100 of `R`, aiming for 70–80% success. Unseen questions come first.
- **Mastery tiers:** Bronze → Silver → Gold → Mastered, shown as 1–3 stars on each skill node.

### Spaced repetition (Leitner boxes)

- A missed question goes into box 1.
- Boxes 1–5 come back after 1, 3, 7, 14 and 30 days.
- The next day you first get a **twin**: a different question from the same skill and technique. The original comes back later, so you can't just remember the answer.

### Daily habit

- **Daily goal:** Casual 50, Regular 100 or Serious 200 XP.
- **Streak:** meeting the daily goal keeps it. You earn one streak freeze per 7 days, holding up to 2.
- **Daily Brainhack:** 10 questions, made of due reviews plus new questions on your weakest skills.

### Levels

- XP needed for level n: `50 × n × (n + 1)`.
- Levels unlock themes and avatars only. **No content is locked behind levels.**

### Boss rounds

- **Unlock:** Silver or better on 70% of a world's skills.
- **The round:** 10 questions at difficulty 4–5, on the real exam timing (about 95 s per Math question, 71 s per Reading & Writing question), with 3 lives.
- **Win:** a badge, and the world counts as cleared.
- **Lose:** your misses go to review, and you can retry after one review round.

### Mini-games

- **Speed Math:** 60 s of endless generated questions.
- **Match:** tap one word, then tap its meaning. Drag works too, but tapping is the accessible default.
- **Spot the Error:** tap the wrong segment, then choose the fix.

---

## 5. v1 screens

1. **Onboarding:** your test date, goal score and daily goal, then a 12-question placement quiz that sets your starting skill ratings.
2. **Home / Today**
3. **World map**
4. **Skill node detail**
5. **Round:** multiple choice and grid-in
6. **Shortcut card**
7. **Round results**
8. **Speed Math**
9. **Match**
10. **Spot the Error**
11. **Boss round**
12. **Review queue**
13. **Skill map / stats**
14. **Trick Deck:** the collected technique cards
15. **Settings:** timer mode, sound, reduced motion, theme, progress export/import, about and disclaimer

```
HOME                            ROUND                          SHORTCUT CARD
┌──────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐
│ Brainhack    🔥12   Lv 7 │   │ ✕ Linear Eq · 3/8  x1.5  │   │ ✗ Answer: B (12)         │
│ Goal ▓▓▓▓░░ 60/100 XP    │   │ ▓▓▓▓▓░░░  ⏱ 0:42         │   │ ⚡ Collect x on the       │
│┌ DAILY BRAINHACK ──────┐ │   │ If 3x − 7 = 2x + 5,      │   │   bigger side            │
││ 6 reviews · 4 new   ▶ │ │   │ what is x?               │   │ 1. 3x − 2x = x           │
│└───────────────────────┘ │   │ (A) 2      (B) 12        │   │ 2. 5 + 7 = 12            │
│ Continue: Algebra ★★☆ ▶  │   │ (C) −2     (D) −12       │   │ ⚠ TRAP (C) −2: sign not  │
│ 👑 Boss ready: Grammar   │   │                          │   │   flipped moving −7      │
│ ⚡ Speed Math   🔤 Match  │   │        [ Check ]         │   │ [Full solution ▾]        │
│[Home][Map][Review][Deck][Me]│ └──────────────────────────┘   │ [Got it +2 XP]           │
└──────────────────────────┘                                  └──────────────────────────┘
WORLD MAP                       RESULTS                        SKILL MAP
┌──────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐
│ SAT Math › Algebra       │   │ Round clear!  ★★☆        │   │ Algebra       ▓▓▓▓▓░ Gold│
│   (★★★)─(★★☆)─(★☆☆)      │   │ +142 XP   Max combo 6    │   │ Adv Math      ▓▓▓░░░ Silv│
│            │             │   │ Accuracy 7/8  Avg 48s    │   │ Data          ▓▓░░░░ Brnz│
│   (🔒)─(🔒)─(👑 Boss)     │   │ 1 miss → review tomorrow │   │ Geometry      ▓░░░░░ —   │
│ Tap node: skill, stars,  │   │ New card: Backsolve 🃏    │   │ Weakest: Quadratics ▶   │
│ [Practice] [Speed drill] │   │ [Next round] [Home]      │   │                          │
└──────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘
```

### Accessibility (built into v1)

- **Relaxed mode:** no timer, or an extended one. WCAG requires timing to be adjustable.
- **Full keyboard play,** with tap as an alternative to drag.
- **Correct/incorrect results are announced** to screen readers, and colour is never the only signal.
- **Reduced motion** is respected.
- **Math is readable by screen readers** through MathML.

### Performance budget

- Initial JavaScript under about 100 KB (compressed).
- Lighthouse score of at least 95 on mobile.
- Self-hosted, subsetted fonts.
- One JSON file per world, loaded lazily.

---

## 6. Content production and checking

### v1 target: about 600 checked items

| Area | Items |
|---|---|
| SAT Math | ~360: 20 skills × 18 each (6 easy / 6 medium / 6 hard), at least 12 per skill so twins don't run out |
| SAT Reading & Writing: Conventions | ~150: 10 skills × 15 |
| Vocab Match | 60 sets of 4 pairs (240 words) |
| Speed Math generators | 15 |
| Technique cards | ~40 |

### AI-assisted pipeline (offline only)

1. **Blueprint.** Write the skill list based on the official SAT domains, plus per-skill specs: difficulty mix, techniques, common traps.
2. **Generate.** Claude Opus 5.5 (`claude-opus-5-5`) writes the questions, with structured output forced to match the schema, through the Message Batches API at half price.
3. **Automatic checks.**
   - Schema check.
   - Run the `verify` code; it must match the key.
   - All choices distinct.
   - Duplicate detection.
   - At most 3 shortcut steps.
   - KaTeX compiles.
4. **Blind solve, run twice.** A fresh call gets the question without the key, shortcut or trap and must arrive at the key. If keys from another AI provider are available, one of the two solves uses that model for extra independence.
5. **Critic.** A rubric review returns a structured verdict. A failing question gets up to 2 revision attempts and is otherwise rejected.
6. **Auto-publish, no human step.** A question that passes every check above is published automatically. One that still fails after its revisions is rejected automatically and never shown. Boss questions need a third blind solve that also agrees with the key. Nothing is queued for a person.
7. **After launch.** The "Report question" button removes that question from the player's own rotation straight away. Nobody reads reports by hand.

**Cost estimate:** roughly $60–120 for about 600 items at Opus 5.5 batch pricing. A 20-item pilot runs first to measure the real cost. The pipeline enforces a hard spending cap from its config and stops by itself when it reaches it.

### Quality checklist (applied automatically by the critic)

- [ ] The key is correct and exactly one answer can be defended.
- [ ] Each distractor matches a real, common mistake.
- [ ] The trap is one of the wrong choices.
- [ ] The shortcut is valid, at most 3 steps, and actually faster than the full solve.
- [ ] The question matches its SAT skill and difficulty.
- [ ] `timeSec` is realistic.
- [ ] The wording is clear and the units are consistent.
- [ ] Figures are SVG with alt text.
- [ ] Contexts are neutral and avoid cultural bias.
- [ ] It is original: nothing paraphrased from College Board, Khan Academy, examveda or other sources.

The site footer carries the disclaimer: "SAT is a trademark of College Board, which is not affiliated with Brainhack."

---

## 7. Milestones

### v1 MVP

Each milestone ends when its listed things work.

- **M0, Foundations:**
  - The SvelteKit setup, linting and CI.
  - Cloudflare Pages deploys with pull-request previews.
  - The schema and validators.
  - Colour/spacing variables.
  - The saved-progress format and its upgrade steps.
- **M1, Content pipeline:**
  - The skill list and the pipeline scripts.
  - The 20-question pilot with its measured cost.
  - A first batch of 100 checked items.
- **M2, Core round:**
  - Multiple-choice and grid rounds.
  - The Shortcut card.
  - Scoring and combos.
  - Results.
  - Saved progress.
- **M3, Progression:**
  - Skill ratings, stars and mastery.
  - The world map.
  - Levels, streaks and the daily goal.
  - Review boxes and twins.
  - The Daily Brainhack and the review queue.
- **M4, Games:** Speed Math, Match, Spot the Error, and boss rounds.
- **M5, Polish and launch:**
  - Onboarding with the placement quiz.
  - The Trick Deck, the skill map and settings.
  - Export/import, offline mode, and the report button.
  - Pass the accessibility audit and the performance budget.
  - Reach the full 600 items, then launch.

### v2

- **Accounts and sync,** on a free tier such as Cloudflare Workers + D1 or Supabase.
- **Weekly league leaderboards.**
- **Anonymous per-question stats,** to calibrate difficulty from real players.
- **The rest of Reading & Writing:** Information & Ideas, Craft & Structure, transitions.
- **Full adaptive mock modules** like the real digital SAT.
- **Better review scheduling (FSRS).**
- **Friend challenges** via a shared link with a seed.
- **New exams:**
  - **CAT Quant:** reuses the math engine and technique cards.
  - **IELTS:** vocab, grammar and reading.

---

## Defaults (change any of these)

- Questions are published automatically once they pass every AI check. There is no human review step, not even a sample.
- No hearts outside boss rounds.
- English only.
- Leitner boxes for review in v1; FSRS in v2.
- Hosting on Cloudflare Pages.
