# Several calls in one answer were split up

**Helped.** Where: vllm-omni's live server. The browser sends sound and pictures, and Qwen3-Omni answers with speech and tool calls.

## What went wrong

When one answer held several calls, for example three form fields, later requests were done one step at a time or stopped early.

## Cause

The server wrote each call back into the prompt as a message of its own. The model's own template puts all calls of one answer into one message.

## What I changed or tried

Calls of one answer go back into the prompt together.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 7 to 50 of 56 later changes of several things done by the model itself in one go. 77 to 63 points for mistakes on 200 new orders, which luck can do | 48 to 116 of 168 later requests done in the first answer |

**The full model:** 42 sessions, played twice on each server. The order form went from 0 to 53 of 56. By session: 22 better, 1 worse, 19 equal.

The verdict by my own rule is "unclear". The rule allowed no task to have more worse than better sessions, and one session was enough to break it. I kept the verdict and say so.

**The small model, 200 new voice orders,** each played on both servers with the same finished page. Both servers keep finished tool calls ([The model forgets its own finished tool calls](kept-calls.md)). Rule and weights were written before.

| | Steps one by one | Steps of one answer together |
| --- | --- | --- |
| Points for mistakes, fewer is better | 77 | 63 |
| Wrong, empty or made-up fields, 2 points each | 38 | 31 |
| A step after a stop, or sent without the person | 0 | 0 |
| Several things in one later sentence, one of them a change: the model does all itself | 7 of 56 | **50 of 56** |
| The same sentences in calm orders, right in the end | 43 of 57 | 52 of 57 |
| Time until those are done, at the pace of a small card | 4.5 s | **3.7 s** |
| Fields that the page had to write or take back | 98 | 50 |

By the rule it's "no worse". 14 orders came out better and 6 worse, and luck makes such a gap 21 times in 100. The true difference lies between 2 points more and 30 fewer in 90 of 100 cases. **So what it brings is speed and less repair work for the page, not fewer mistakes.** A fault of my page made nearly the whole gap: it put the old name or city back when the size changed in the same sentence, and that hit 9 orders one by one and 2 together. With that fault repaired the same orders were played again: 45 points one by one and 43 together, 6 orders better and 6 worse, so the two are level. I had worked out 59 for both from the saved answers.

**Why the model does it all at once:** shown its own earlier steps one by one, it answers in the same way, with one step, mostly the size. Shown them as one answer, it gives one answer with all steps.

**What got worse, 6 orders:** "go on" heard as a stop once, "No, to Amsterdam, please." heard as a stop once, the page fault once more, and three names heard differently. No common cause was found. That these are ordinary differences between two plays is a guess.

**What fails on both:** misheard names, 28 points on each side (Carlo for Carla, Nino for Nina), and "go on" or "that's everything you need" taken for a stop, 16 and 20 points.

**Before that, the small model** played it only together with a change of the page, on 96 new orders. 74 of 123 later changes with several steps were done in the first answer, before it was 0. Early Sends fell from 177 to 57, but the fields didn't get better: 66 wrong or empty before, 82 after. Luck alone can do that.

**Where else it was in.** The file with my other server change, which keeps finished tool calls ([The model forgets its own finished tool calls](kept-calls.md)), holds this one too. So the tests that name [#12941](https://github.com/vllm-project/vllm-omni/pull/12941) as part of their server ran with both, on both sides of the comparison. I noticed that on December 24, when both patches were read side by side. With the full model on home and shopping cart, [#12864](https://github.com/vllm-project/vllm-omni/pull/12864) beside the other change brought all steps in the first answer in 120 of 120 later requests, without it in 40.

## What I don't know

The 200 orders have computer voices, the small model only, and each was played once on each server. Whether fewer mistakes are left once the page is repaired: another 200 orders lie ready for that.

With the full model and an older page, after an interruption more fields stayed empty: 12 against 2 in 24 orders, 18 against 3 in 36. A change to the page may repair that. When results come back in another order than the calls, they are shown in that order.

## Code and data

Draft pull request [#12864](https://github.com/vllm-project/vllm-omni/pull/12864) in vLLM-Omni. The raw files aren't in this repository yet.
