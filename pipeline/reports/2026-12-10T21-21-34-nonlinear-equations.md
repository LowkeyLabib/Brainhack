# Pipeline run: nonlinear-equations

- Started: 2026-12-10T21:21:34.290Z (4.8 min)
- Provider: openai. Models: generate `google/gemini-3.8-flash` (effort high); revise `google/gemini-3.8-flash` (effort high); solve `openai/gpt-6-luna` + `deepseek-ai/deepseek-v4.1-flash-1017` (effort medium); critic `google/gemini-3.8-flash` (effort high)
- Requested 8, generated 8: **8 published (ai-verified)**, 0 rejected automatically
- Cost: **$0.19** (about ৳23.44), $0.0235 per generated item, $0.0235 per ai-verified item
- Projection for 580 more published items at this rate: $13.61 (about ৳1699)

## Items

| ID | Format | d | Outcome | Attempts | Key | Blind solves | Stem |
|---|---|---|---|---|---|---|---|
| sat-m-adv-nonlin-0001 | mcq | 1 | ai-verified | 1 | B | B, B | What value of $x$ satisfies the equation $\sqrt{3x + 7} = 4$? |
| sat-m-adv-nonlin-0002 | grid | 1 | ai-verified | 1 | 4 | 4, 4 | What value of $x$ satisfies the equation $\frac{45}{2x + 1} = 5$? |
| sat-m-adv-nonlin-0003 | mcq | 2 | ai-verified | 1 | D | D, D | $$y = x^2 - 5$$ $$y = 2x + 3$$ The given system of equations has two real solutions $(x, y |
| sat-m-adv-nonlin-0004 | mcq | 3 | ai-verified | 1 | B | B, B | What is the set of all real solutions to the equation $\sqrt{2x + 11} = x - 2$? |
| sat-m-adv-nonlin-0005 | grid | 3 | ai-verified | 1 | 9 | 9, 9 | $$y = x^2 - 6x + c$$ $$y = 2x - 7$$ In the given system of equations, $c$ is a constant. I |
| sat-m-adv-nonlin-0006 | mcq | 3 | ai-verified | 2 | A | A, A | Which of the following is the complete set of real solutions to the equation $\frac{x^2 -  |
| sat-m-adv-nonlin-0007 | mcq | 4 | ai-verified | 1 | B | B, B | $$\begin{aligned} y &= 2x^2 - 5x + 1 \\ 3x - y &= 5 \end{aligned}$$ If $(x_1, y_1)$ and $( |
| sat-m-adv-nonlin-0008 | mcq | 4 | ai-verified | 1 | B | B, B | In the system of equations below, $a$ is a positive constant. $$\begin{aligned} y &= x^2 - |

## Token usage

| Role | Calls | Input | Output (incl. reasoning) | Cache read | Cache write | Cost |
|---|---|---|---|---|---|---|
| generate | 2 | 12192 | 9142 | 0 | 0 | $0.0869 |
| revise | 1 | 8638 | 6378 | 0 | 0 | $0.0608 |
| solve | 16 | 4217 | 3060 | 0 | 0 | $0.0036 |
| critic | 8 | 14415 | 1967 | 0 | 0 | $0.0364 |
| **total** | 27 | 39462 | 20547 | 0 | 0 | **$0.19** |

Prices come from the endpoint's own model list (USD per million tokens).
