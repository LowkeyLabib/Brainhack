# Pipeline run: right-triangles-trig

- Started: 2026-12-10T22:12:33.174Z (12.6 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 8, generated 8: **7 published (ai-verified)**, 1 rejected automatically
- Cost: **$0.26** (about ৳32.81), $0.0328 per generated item, $0.0375 per ai-verified item
- Projection for 580 more published items at this rate: $21.76 (about ৳2719)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-m-geo-rtrig-0004 | mcq | 1 | ai-verified | 1 | A | A, A | In right triangle $PQR$, the measure of angle $Q$ is $90^\circ$. The length of side $PQ$ i |
| sat-m-geo-rtrig-0002 | grid | 1 | ai-verified | 1 | 52 | 52, 52 | In right triangle $ABC$, the measure of angle $B$ is $90^\circ$. If $\sin(A) = \cos(38^\ci |
| sat-m-geo-rtrig-0001 | mcq | 2 | ai-verified | 1 | B | B, B | In right triangle $XYZ$, the measure of angle $Y$ is $90^\circ$ and the measure of angle $ |
| sat-m-geo-rtrig-0003 | mcq | 3 | ai-verified | 1 | B | B, B | If $\sin((5x - 14)^\circ) = \cos((3x + 8)^\circ)$, where $(5x - 14)^\circ$ and $(3x + 8)^\ |
| sat-m-geo-rtrig-0005 | grid | 3 | ai-verified | 1 | 36 | 36, 36 | In right triangle $ABC$, the measure of angle $B$ is $90^\circ$. If $\tan(A) = \frac{5}{12 |
| sat-m-geo-rtrig-0006 | mcq | 3 | ai-verified | 1 | C | C, C | In right triangle $RST$, the measure of angle $S$ is $90^\circ$, $RS = 28$, and $ST = 96$. |
| (rejected #7) | mcq | 4 | rejected | 2 | C |  | A surveyor stands on level ground at point $A$, facing a vertical antenna tower. The angle |
| sat-m-geo-rtrig-0007 | mcq | 4 | ai-verified | 1 | C | C, C | In right triangle $PQR$, the measure of angle $Q$ is $90^\circ$. Point $S$ lies on hypoten |

## Rejection reasons and critic notes

### (rejected #7) (rejected)

- sat-m-geo-rtrig-9999: verify: predicate is false for the answer C
- revision failed: revise (google/gemini-3.8-flash): output hit max_tokens (24000)

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 2 | 13758 | 23201 | 0 | 0 | $0.19 |
| revise | 2 | 13185 | 2362 | 0 | 0 | $0.0375 |
| solve | 14 | 3994 | 2935 | 0 | 0 | $0.0035 |
| critic | 7 | 11398 | 1322 | 0 | 0 | $0.0270 |
| **total** | 25 | 42335 | 29820 | 0 | 0 | **$0.26** |

Prices come from the endpoint's own model list (USD per million tokens).
