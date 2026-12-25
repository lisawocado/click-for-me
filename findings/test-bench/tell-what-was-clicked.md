# The model drifts to other colours

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

Asked to keep clicking blue, the model slowly starts to click other squares.

## Cause

The more clicks since the person last spoke, the more wrong ones: 1.6% after 1 to 5 clicks, 44% after 31 to 40. It is not the length of the conversation. The page answered "ok" to every click, also to a wrong one.

## What I changed or tried

The page says what was clicked: "You clicked the blue square. Since the user last spoke you have clicked 8 squares: 7 blue, 1 red."

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 97 of 578 clicks on a wrong colour, 1 of 360 after |

Choice run: 29 of 191 wrong before, 0 of 180 after. Larger run: 97 of 578 before, 1 of 360 after. Clicks of one conversation belong together, but it holds by conversation too: 3 to 21 wrong clicks in each of 12 before, 0 or 1 in each of 8 after. Only the larger run is in the pull request.

**Recorded once more on December 24,** for a short film, in another voice: 32 of 189 before, 0 of 180 after. That is 4 conversations on each page, too few to prove anything new. The first wrong click never came before the 8th click after the person had spoken, in 7 stretches. One stretch of 12 clicks had none.

## What I don't know

Why the model drifts is a guess: it may copy its own pattern of clicks. The page says what happened, never which colour is right.

## Code and data

Draft pull request [#12838](https://github.com/vllm-project/vllm-omni/pull/12838) in vLLM-Omni. The raw files aren't in this repository yet.
