# Ten-minute conversations

**Not settled.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

The demo gets worse the longer somebody talks.

## Cause

All 80 misses of the best version were read. 30: forgotten, because the conversation was full and started again. 27: it went on after the request was done. 18: a question got no answer in words. 5: cut off in the middle.

## What I changed or tried

Finished calls stay, the click takes one point, and pictures are 1280 pixels wide.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| repairs planned on a 48 GB card | 79 of 212 right today, 131 of 211 with three repairs |

Six conversations of ten minutes each. Together the three repairs are clearly better than today (131 of 211 against 79 of 212), but 85% was asked, so it isn't ready for long use. Taking old pictures out made it worse again (105 of 213). The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

An earlier run of 12 messy conversations: 174 of 180 right on the order form. The same recordings were right 65 of 70 times early in the talk and 70 of 70 times late, so nothing got worse there. My rule was that a drop of 15 points can be ruled out, and it can (between 1 and 13 points better late). There were only six voices, and "better late" isn't shown (p = 0.06). On the squares it was 97 of 144, 38 of 54 early and 35 of 54 late. That is too few to say if it gets worse.

## What I don't know

Two new versions are built and rehearsed without a model: every sentence as one question of its own with notes kept by the page, and the old loop with planned restarts. No run yet.

## Code and data

The raw files aren't in this repository yet.
