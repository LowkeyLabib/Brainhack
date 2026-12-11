# Pipeline run: exponential-functions

- Started: 2026-12-10T22:30:29.437Z (6.9 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 8, generated 8: **7 published (ai-verified)**, 1 rejected automatically
- Cost: **$0.31** (about ৳39.26), $0.0386 per generated item, $0.0441 per ai-verified item
- Projection for 580 more published items at this rate: $25.60 (about ৳3253)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-m-adv-expo-0005 | mcq | 1 | ai-verified | 1 | A | A, A | An architect purchases a 3D scanner for his studio. The estimated value $V(t)$, in dollars |
| sat-m-adv-expo-0001 | grid | 1 | ai-verified | 1 | 2400 | 2400, 2400 | A biologist models the population of a bacterial colony using the function $P(t) = 150(2)^ |
| sat-m-adv-expo-0002 | mcq | 2 | ai-verified | 1 | A | A, A | The estimated resale value of a commercial delivery van, in dollars, is modeled by the fun |
| sat-m-adv-expo-0007 | mcq | 3 | ai-verified | 2 | A | A, A | A technology company's annual revenue $R(t)$, in thousands of dollars, $t$ years after its |
| sat-m-adv-expo-0003 | grid | 3 | ai-verified | 1 | 486 | 486, 486 | An exponential function $f$ is defined by $f(x) = a \cdot b^x$, where $a$ and $b$ are posi |
| sat-m-adv-expo-0004 | mcq | 3 | ai-verified | 1 | C | C, C | A marine biologist models the population of sea otters in a coastal reserve using the func |
| sat-m-adv-expo-0006 | mcq | 4 | ai-verified | 1 | C | C, C | The mass of a sample of an unstable radioisotope decays exponentially over time. At time $ |
| (rejected #8) | mcq | 4 | rejected | 1 | B |  | The mass of a bacterial culture $P(t)$, in milligrams, $t$ hours after an experiment begin |

## Rejection reasons and critic notes

### sat-m-adv-expo-0005 (ai-verified)

- minor: critic (7): In the explanation, '$f(t) = a \n\ncdot b^t$' contains a double newline inside inline math delimiters, which can cause LaTeX/KaTeX rendering errors. It should be written as '$f(t) = a \cdot b^t$'.

### (rejected #8) (rejected)

- pipeline error: solve (deepseek-ai/deepseek-v4.1-flash-1017): output hit max_tokens (12000)

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 2 | 11774 | 21553 | 4024 | 0 | $0.18 |
| revise | 1 | 6628 | 1310 | 0 | 0 | $0.0198 |
| solve | 18 | 5606 | 14836 | 0 | 0 | $0.0182 |
| critic | 8 | 14953 | 9131 | 0 | 0 | $0.0909 |
| **total** | 29 | 38961 | 46830 | 4024 | 0 | **$0.31** |

Prices come from the endpoint's own model list (USD per million tokens).
