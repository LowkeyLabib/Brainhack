# Pipeline run: one-variable-data

- Started: 2026-12-10T22:04:11.070Z (8.3 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 8, generated 8: **8 published (ai-verified)**, 0 rejected automatically
- Cost: **$0.22** (about ৳26.88), $0.0269 per generated item, $0.0269 per ai-verified item
- Projection for 580 more published items at this rate: $15.61 (about ৳1948)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-m-psd-ovd-0006 | mcq | 1 | ai-verified | 2 | A | A, A | The table shows the number of books read over the summer by a group of $15$ students. $$\b |
| sat-m-psd-ovd-0002 | grid | 1 | ai-verified | 1 | 19 | 19, 19 | A researcher recorded the number of seeds per fruit for a sample of $5$ melons: $12$, $15$ |
| sat-m-psd-ovd-0004 | mcq | 2 | ai-verified | 2 | A | A, A | The frequency tables summarize two datasets, each consisting of $20$ measurements. $$\begi |
| sat-m-psd-ovd-0001 | mcq | 3 | ai-verified | 1 | B | B, B | In an introductory chemistry course, Section 1 has $30$ students with a mean exam score of |
| sat-m-psd-ovd-0007 | grid | 3 | ai-verified | 2 | 76 | 76, 76 | A dataset contains $7$ distinct positive integers. The median of the dataset is $24$, the  |
| sat-m-psd-ovd-0003 | mcq | 3 | ai-verified | 1 | C | C, C | A marine biologist recorded the daily water salinity, in practical salinity units (PSU), a |
| sat-m-psd-ovd-0008 | mcq | 4 | ai-verified | 2 | C | C, C | Dataset A consists of 25 integers with a median of $40$ and a range of $30$. The minimum v |
| sat-m-psd-ovd-0005 | mcq | 4 | ai-verified | 1 | C | C, C | The frequency table summarizes the distribution of scores on a 5-point quiz for a group of |

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 2 | 11878 | 9337 | 0 | 0 | $0.0878 |
| revise | 4 | 26050 | 4899 | 0 | 0 | $0.0758 |
| solve | 20 | 6183 | 6547 | 0 | 0 | $0.0074 |
| critic | 10 | 17989 | 2290 | 0 | 0 | $0.0442 |
| **total** | 36 | 62100 | 23073 | 0 | 0 | **$0.22** |

Prices come from the endpoint's own model list (USD per million tokens).
