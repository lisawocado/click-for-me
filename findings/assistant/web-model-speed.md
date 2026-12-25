# Short thoughts make the web model faster

**Helped.** Where: practice jobs on small web pages (MiniWoB++), typed. 144 jobs, 35 of them played twice, so 179 plays. One model, MolmoWeb2 9B, not compressed, on a 48 GB card (L40S).

## The question

The web model needs 2.65 seconds per step on the 96 GB card, Qwen3-Omni 0.3. Can it think less without doing worse?

## Cause

80% of the time is the thought that it writes before each click, about 171 tokens.

## What I changed or tried

Cut the thought at 100 tokens, about 75 words.

## Numbers

| MolmoWeb2 9B on a 48 GB card (L40S) | Other models |
| --- | --- |
| 121 of 179 plays right against 124, 31% less time per job | not run |

All ways played the same jobs side by side, on the same page.

| | As it is | Short thoughts |
| --- | --- | --- |
| Jobs finished, all plays | 124 of 179 | 121 of 179 |
| First plays only | 99 of 144 | 99 of 144 |
| Short jobs | 98 of 120 | 100 of 120 |
| Long jobs | 26 of 59 | 21 of 59 |
| Wrong last click | 35 | 28 |
| Ran out of steps | 20 | 30 |
| Seconds per step | 4.1 | 2.7 |
| Seconds per job | 49 | 34 |

The rule, written before the run: at most 5 of 100 jobs lost, and at most 3 of 100 more wrong last clicks. It lost 1.7 of 100 and made 3.9 of 100 fewer wrong last clicks, so it passes. That means no big loss, not just as good. The fewer wrong clicks can be luck (20 to 13, p 0.30). Time was up after 5 of 8 blocks of jobs, and the plan asked for at least 4.

The time per job is 31% lower, and the 95% interval goes from 18 to 42%. The seconds are worked out from single calls of the same run, not measured on the counted jobs, because those played side by side. They hold for one user and count only the model.

## What I don't know

- If it costs a few jobs. The 95% interval goes from 7.9 of 100 fewer finished to 4.4 more.
- If long jobs suffer (21 against 26, which can be luck). With short thoughts it repeats a step more often (10.6% of steps against 5.7%) and gets stuck more often (35 jobs against 25).
- How it does on the 96 GB card and on real websites.
- A full thought only after a step that did nothing.

## Code and data

Rule and every outcome: [tests/web-model-speed](../../tests/web-model-speed).
