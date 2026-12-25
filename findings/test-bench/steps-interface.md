# Steps, cancelling and a second setup of models

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

The page's loop was made for one model.

## What I changed or tried

One small class takes steps from any planner, carries them out one by one, and refuses what comes too late.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 6 of 8 sessions right, 5 of 8 before |

The full model behaves as before (6 of 8 against 5 of 8), and all five rules hold. 40,000 random sessions gave the same events with the old and the new code.

A second setup, a recognizer plus Qwen3.8-27B, did 22 of 24 orders with a change in the middle. Three late steps came, and all were refused.

## What I don't know

Whether the second setup is better than Qwen3-Omni alone. It is slower (2.5 against 1.1 seconds), and the servers differed: 16 of 24 for Qwen3-Omni on the server as it is, 12 with [#12864](https://github.com/vllm-project/vllm-omni/pull/12864). Hard names: no difference shown.

## Code and data

Draft pull request [#12907](https://github.com/vllm-project/vllm-omni/pull/12907) in vLLM-Omni. The raw files aren't in this repository yet.
