# MiniCPM-o pauses: computing in a quiet moment

**Helped.** Where: vllm-omni's live server with MiniCPM-o 4.5, which gets sound and a picture every second.

## What went wrong

The same pause as in [MiniCPM-o pauses: moving old pictures instead of computing them again](trim-by-moving.md).

## Cause

The same.

## What I changed or tried

The first answer after the trim still uses the long context. The same full computation then runs while nobody speaks.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | Pause 334 to 3.5 ms. Movement on 24 new films 176 to 183 of 327 |

On the main branch of Dec 23: 334 milliseconds before, 3.5 after, so the pause is hidden. Other answers stayed the same (491 and 492 of 516, older default). Movement, on 24 new films: 183 of 327 questions right with the change, 176 without. That is 2.1 points more, and the true difference lies between 0.3 less and 4.9 more (90% interval). My rule was to accept the change if a loss of 10 points could be ruled out, so it is accepted. On the 42 films before it was the other way round, 177 with the change and 192 without, of 281, which could be chance. All 66 films together: 351 of 593 with the change, 357 without.

While the model itself is speaking, the pause is mostly still there (323 and 361 against 302).

**Checked again on the main branch of Dec 24**, after the server's scheduler had been rewritten ([#12823](https://github.com/vllm-project/vllm-omni/pull/12823)). One short run of the change only, with the rule written before: at least 10 cuts in a silent session, the extra wait at most 50 ms in the middle and in 8 of 10 cuts, and a readable answer to 24 of 25 spoken questions. It passed. Over 12 silent cuts the extra wait was 4.2 ms in the middle and 7.0 at most. With questions it was 3, 6 and 6 ms while the model listens, and 293 and 294 ms while it speaks. All 25 questions got a readable answer, 22 of them right (21 before).

## What I don't know

A small loss on movement isn't ruled out, only a large one. In 7 of the 24 films the model gives the same stuck answers with and without the change.

On the newest main branch the server without the change wasn't measured, and the questions about movement weren't played again. One piece of speech there came about 0.4 seconds late, 11 seconds away from the nearest cut. The last stage took that long for it, and I don't know why.

## Code and data

Issue [#12905](https://github.com/vllm-project/vllm-omni/issues/12905) in vLLM-Omni, draft pull request [#12966](https://github.com/vllm-project/vllm-omni/pull/12966) in vLLM-Omni. The plan, the scripts and the results are in the pull request.
