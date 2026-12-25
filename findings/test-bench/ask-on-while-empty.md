# Asking the model to go on while a field is empty

**Harm.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

After an interruption some fields stayed empty.

## Cause

Asking on isn't the main cause. After a cut the model types into the field that is still selected, and in 5 of 7 lost fields the page did ask and the model waited.

## What I changed or tried

The page asked again as long as a field was empty.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 26 to 24 of 36 orders right, wrong fields 9 to 14 |

36 sessions. Server as it is: 26 orders right before, 24 after, and wrong fields went from 9 to 14. With [#12864](https://github.com/vllm-project/vllm-omni/pull/12864): 18 before, 25 after, but 7 fields still lost their text and 3 were allowed. Without the page change it was 18 fields, so there it did help.

## What I don't know

An idea that wasn't built: the page names the empty field on the screen ("Still empty: City").

## Code and data

The raw files aren't in this repository yet.
