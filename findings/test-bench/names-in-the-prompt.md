# A list of names in the model's instructions

**Didn't pass.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

Names and product words are written wrong ("vLLM" becomes "LLM").

## Cause

The model writes the word that it knows best.

## What I changed or tried

A list of 30 names in the instructions.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 20 to 36 of 36 listed names, but 3 other words bent | not run yet |

All 36 listed names were right, 20 before. But three other words became a listed name: "Laura" became "LoRA" twice (one word, two voices), "VLAN" became "vLLM". Two were allowed.

## What I don't know

Later the small model got 395 recordings with 713 names and lists of 30. With the said names on the list 42 more were right and 3 got lost. With only similar names on it 14 more were right and 18 got lost. A list that stays in the page and isn't shown to the model bends nothing.

This is a close miss, and the full model hears ordinary words better. So the same question goes to the full model next.

## Code and data

The raw files aren't in this repository yet.
