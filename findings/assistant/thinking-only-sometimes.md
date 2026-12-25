# The web model thinks only at certain steps

**Didn't pass.** Where: practice jobs on small web pages (MiniWoB++), typed. 144 jobs, 35 of them played twice, so 179 plays. One model, MolmoWeb2 9B, not compressed, on a 48 GB card (L40S).

## The question

Most of the web model's time goes into the thought before each click. Can it skip the thought at easy steps?

## What I changed or tried

It thinks at the first step, on a new page and after a step that did nothing. Otherwise it answers without a thought. If that quick answer repeats a step, presses a button that finishes something or can't be carried out, I throw it away and let it think.

## Numbers

| MolmoWeb2 9B on a 48 GB card (L40S) | Other models |
| --- | --- |
| 110 of 179 plays right against 124, no time saved | not run |

All ways played the same jobs side by side, on the same page.

| | As it is | Thinks only at certain steps |
| --- | --- | --- |
| Jobs finished, all plays | 124 of 179 | 110 of 179 |
| First plays only | 99 of 144 | 93 of 144 |
| Short jobs | 98 of 120 | 93 of 120 |
| Long jobs | 26 of 59 | 17 of 59 |
| Wrong last click | 35 | 34 |
| Ran out of steps | 20 | 34 |
| Seconds per step | 4.1 | 3.8 |
| Seconds per job | 49 | 51 |

The rule, written before the run: at most 5 of 100 jobs lost. It lost 7.8 of 100 (25 finished only as it is, 11 only this way), so it doesn't pass.

It also saved no time. It skipped the thought at 37% of the steps. But at 27% it answered twice, because the quick answer was thrown away, and it needed more steps, 2,383 against 2,127. The seconds are worked out from single calls of the same run, for one user, and count only the model.

Only seen, not counted: with no thought at all it ran in circles. In the 8 jobs begun it asked for the same web address again and again, and clicked one button 12 to 15 times. Of the 4 jobs played to the end it finished 1.

That was the first version of this idea. The one in the table took its place after those 8 jobs were seen. Without those 8 it lost 6.1 of 100, and still doesn't pass.

## What I don't know

If other rules for when to think would do better.

## Code and data

Rule and every outcome: [tests/web-model-speed](../../tests/web-model-speed).
