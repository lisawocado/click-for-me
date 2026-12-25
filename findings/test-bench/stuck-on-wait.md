# The model gets stuck on "wait"

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

After many clicks the model answered every new request with its wait tool. One session did it 23 times in a row.

## Cause

The long list of earlier calls in the conversation. In a replay of 14 such requests the full model clicked 1 time as sent, and 14 times without the earlier calls. The small model agrees (12 of 14).

## What I changed or tried

When the model waits at a new request, nothing was clicked and the page knows that clicks are wanted, the page says the same words once more in a new conversation.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| Replay only: 1 to 12 of 14 without earlier calls | 18 to 1 of 46 requests without a click |

Full model, 6 conversations: 18 of 46 requests without a click before, 1 after, and no wrong click after 32 stops or remarks. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

Not better: a new conversation after every request. Worse: clearer words for the page's question (92 against 96 of 103).

A trap: a new conversation that starts within about half a second hears the end of the sentence twice. The second patch repairs that.

## What I don't know

Only 6 conversations, and three of them are the same one played three times. All six got better. The version with the repair hasn't been judged on the public page yet.

## Code and data

The raw files aren't in this repository yet.
