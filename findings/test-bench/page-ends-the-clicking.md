# When is a request finished?

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

The model called its wait tool in the middle of "keep clicking", or went on after "three times".

## Cause

No single cause in 4,230 requests. The model isn't good at knowing when it is done.

## What I changed or tried

One separate question about the last sentence: keep going, a number, a few, stop or a remark. The page counts and ends the clicking.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 0 of 18 sessions without an end paused, 8 of 8 stops obeyed |

Full model: 266 of 269 clicks right in one-minute sessions, no pause in 18 sessions without an end, no click after 8 stops, "a few" ended 6 of 6 times.

Tried before without success: a lower temperature, a blunter message, a new conversation every 8 clicks, asking again.

## What I don't know

Weak spots: "go crazy on the blue square" (16 of 48 right), and "ten times" ended after one click once.

## Code and data

Draft pull request [#12838](https://github.com/vllm-project/vllm-omni/pull/12838) in vLLM-Omni. The raw files aren't in this repository yet.
