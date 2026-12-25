# Always carrying the last request over

**Harm.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

The same fault as in ["Do that again" has no end](same-again.md).

## What I changed or tried

The page's question got one more answer, "same", which took the number of the last request.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | Follow-ups 2 to 7 of 24, other requests 17 to 13 of 24 |

"Do that again" got a little better (2 to 7 of 24, could be chance). Other requests got worse (17 to 13 of 24): "keep going with the red square" ended after 2 clicks. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

## What I don't know

Small numbers, 3 conversations for each.

## Code and data

The raw files aren't in this repository yet.
