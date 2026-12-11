# Pipeline run: quadratic-functions

- Started: 2026-12-10T21:56:45.950Z (7.4 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 8, generated 8: **8 published (ai-verified)**, 0 rejected automatically
- Cost: **$0.14** (about ৳17.04), $0.0171 per generated item, $0.0171 per ai-verified item
- Projection for 580 more published items at this rate: $9.89 (about ৳1235)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-m-adv-quad-0001 | mcq | 1 | ai-verified | 1 | C | C, C | The function $g$ is defined by $g(x) = (x - 7)^2 + 12$. For what value of $x$ does $g(x)$  |
| sat-m-adv-quad-0002 | grid | 1 | ai-verified | 1 | 15 | 15, 15 | The height $h(t)$, in feet, of a small projectile $t$ seconds after launch is modeled by t |
| sat-m-adv-quad-0008 | mcq | 2 | ai-verified | 2 | A | A, A | The quadratic function $f$ is defined by $f(x) = x^2 - 10x + 21$. Which of the following e |
| sat-m-adv-quad-0003 | mcq | 3 | ai-verified | 1 | A | A, A | The graph of the quadratic function $p(x) = ax^2 + bx + c$, where $a$, $b$, and $c$ are co |
| sat-m-adv-quad-0004 | grid | 3 | ai-verified | 1 | 25 | 25, 25 | The function $f$ is defined by $f(x) = -2(x - 3)^2 + 18$. The function $g$ is defined by $ |
| sat-m-adv-quad-0005 | mcq | 3 | ai-verified | 1 | C | C, C | A company models its daily profit $P(x)$, in hundreds of dollars, from selling $x$ units o |
| sat-m-adv-quad-0006 | mcq | 4 | ai-verified | 1 | B | B, B | The quadratic function $f$ is defined by $f(x) = a(x + 2)(x - 8)$, where $a$ is a constant |
| sat-m-adv-quad-0007 | mcq | 4 | ai-verified | 1 | B | B, B | The quadratic function $f$ is defined by $f(x) = -x^2 + bx - 45$, where $b$ is a positive  |

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 2 | 11762 | 7820 | 0 | 0 | $0.0763 |
| revise | 1 | 6261 | 1379 | 0 | 0 | $0.0197 |
| solve | 18 | 5176 | 3218 | 0 | 0 | $0.0042 |
| critic | 9 | 14750 | 1887 | 0 | 0 | $0.0363 |
| **total** | 30 | 37949 | 14304 | 0 | 0 | **$0.14** |

Prices come from the endpoint's own model list (USD per million tokens).
