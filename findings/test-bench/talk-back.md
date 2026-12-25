# The page talks while it clicks

**Not settled.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

People want to hear what happens.

## Cause

The model often says that it is done before a request has begun.

## What I changed or tried

The page asks for one short sentence, checks if it is true, and speaks it.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| new version, live: 6 of 114 sentences untrue | 8 of 11 rules hold, 3 of 57 sentences untrue |

24 conversations, full model. It was quiet within 0.3 seconds when interrupted (10 of 10) and answered in the user's language (24 of 24). But 11 of 303 spoken sentences were untrue, the check let 3 of 28 known untrue ones through, "talk slower" did nothing and "don't talk" was ignored. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

The repaired version on a small card, without sound: 2 of 317 spoken sentences were untrue (1 in 100 allowed) and 4 of 319 true ones were held back. A sentence that fails the check gets a second try, and 34 of 37 of those were let through. One reading found all 34 true.

The same version live with sound (Dec 24, L40S, 22 whole conversations, server with [#12941](https://github.com/vllm-project/vllm-omni/pull/12941) and [#11455](https://github.com/vllm-project/vllm-omni/pull/11455), both not merged): 6 of 114 spoken sentences were untrue, so it missed the mark of 1 in 100. It fell silent within 126 ms each time the user talked over it (10 of 10), never talked after "don't talk" (0 of 8), never went silent unasked (0 of 18), and kept the user's language (17 of 17). It talked again when told that it may in 3 of 4, and held back 7 of 115 true sentences.

At least one of the untrue ones is my own fault: the page's list of what was done gave no number for a single click. With "(once)" beside each square the check catches it, and with a total in the list a true count that was held back twice passes. So far that is shown only in a free replay.

## What I don't know

Whether the mark holds with the corrected list, because that needs a new live run. Two causes stay open: an order form called ready while it was still empty, and a page that sometimes doesn't know how many clicks were asked for. Until the mark is met, talking isn't offered.

## Code and data

The raw files aren't in this repository yet.
