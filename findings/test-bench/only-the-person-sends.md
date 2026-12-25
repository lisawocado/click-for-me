# The model presses Send too early

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

On the order form the model pressed Send before it was asked to.

## Cause

The first answer is a whole plan and stops in the right place. Later answers are mostly one step, the page asks again, and the model then sends.

## What I changed or tried

The model's Send only marks the form as ready. Only the person's own click sends it. Speaking or changing something takes "ready" away.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 25 of its 30 wrong orders had Send pressed too early | 15 and 13 of its wrong orders. Now nothing goes out without the person's click |

Full model, 12 sessions: 11 of 12 orders right, and nothing was sent without the person's click. The model marked the form as ready 12 times, 3 times before it was asked and once with a wrong field.

## What I don't know

This stops the harm. It doesn't repair the model. A repair passed with both models, see [Asking one short question before a Send counts](ask-before-send.md).

## Code and data

Draft pull request [#12874](https://github.com/vllm-project/vllm-omni/pull/12874) in vLLM-Omni. The raw files aren't in this repository yet.
