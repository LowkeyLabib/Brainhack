# Pipeline run: two-variable-data

- Started: 2026-12-10T22:39:55.719Z (8.1 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 8, generated 8: **8 published (ai-verified)**, 0 rejected automatically
- Cost: **$0.34** (about ৳42.98), $0.0430 per generated item, $0.0430 per ai-verified item
- Projection for 580 more published items at this rate: $24.94 (about ৳3116)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-m-psd-scat-0006 | mcq | 1 | ai-verified | 1 | C | C, C | A botanist tracked the growth of a certain species of sunflower after germination. The lin |
| sat-m-psd-scat-0001 | grid | 1 | ai-verified | 1 | 5 | 5, 5 | A keyboarding instructor recorded the practice time and typing speed of several students.  |
| sat-m-psd-scat-0002 | mcq | 2 | ai-verified | 1 | A | A, A | The atmospheric pressure $P$, in kilopascals ($\text{kPa}$), at an altitude of $h$ kilomet |
| sat-m-psd-scat-0003 | mcq | 3 | ai-verified | 1 | D | D, D | A marine biologist recorded the estimated population $P$ of a newly introduced species of  |
| sat-m-psd-scat-0007 | grid | 3 | ai-verified | 1 | 2 | 2, 2 | An automotive engineer measured the mass $x$, in kilograms, and peak output power $y$, in  |
| sat-m-psd-scat-0004 | mcq | 3 | ai-verified | 1 | C | C, C | A climatologist developed a linear model to predict the average daily temperature, in degr |
| sat-m-psd-scat-0005 | mcq | 4 | ai-verified | 1 | A | A, A | An environmental engineer evaluated a water filtration system and modeled the relationship |
| sat-m-psd-scat-0008 | mcq | 4 | ai-verified | 2 | C | C, C | An aerospace engineer measured the aerodynamic drag force $F$, in newtons, on a drone comp |

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 2 | 13931 | 28408 | 0 | 0 | $0.23 |
| revise | 1 | 9076 | 6210 | 0 | 0 | $0.0602 |
| solve | 16 | 6003 | 2973 | 0 | 0 | $0.0041 |
| critic | 8 | 16044 | 2895 | 0 | 0 | $0.0458 |
| **total** | 27 | 45054 | 40486 | 0 | 0 | **$0.34** |

Prices come from the endpoint's own model list (USD per million tokens).
