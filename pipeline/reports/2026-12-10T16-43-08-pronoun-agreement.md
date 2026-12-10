# Pipeline run: pronoun-agreement

- Started: 2026-12-10T16:43:08.518Z (0.7 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 2, generated 2: **2 ai-verified**, 0 checked (flagged, not published), 0 rejected
- Cost: **$0.0178** (about ৳2.22), $0.0089 per generated item, $0.0089 per ai-verified item
- Projection for 580 more published items at this rate: $5.15 (about ৳643)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-rw-con-pron-0001 | mcq | 1 | ai-verified | 1 | A | A, A | Established in 1904, the London Symphony Orchestra has recorded musical scores for hundred |
| sat-rw-con-pron-0002 | mcq | 3 | ai-verified | 1 | B | B, B | During routine maintenance at the hydroelectric facility, engineers inspected several deep |

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 1 | 2688 | 1231 | 0 | 0 | $0.0133 |
| revise | 0 | 0 | 0 | 0 | 0 | $0.00 |
| solve | 4 | 918 | 255 | 0 | 0 | $0.0004 |
| critic | 2 | 2468 | 48 | 0 | 0 | $0.0041 |
| **total** | 7 | 6074 | 1534 | 0 | 0 | **$0.0178** |

Prices come from the endpoint's own model list (USD per million tokens).
