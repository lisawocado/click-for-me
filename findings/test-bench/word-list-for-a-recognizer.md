# A short word list for a separate speech recognizer

**Helped.** Where: a speech recognizer on its own, as the first half of a second setup.

## What went wrong

The same fault as in [A list of names in the model's instructions](names-in-the-prompt.md).

## What I changed or tried

A list of about 30 words, as many as a page shows, goes to the recognizer.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| no model of that kind involved | Qwen3-ASR-1.7B: 44 to 58 of 64 names |

68 synthetic recordings, two voices each, 64 hard names and product words: 44 right without a list, 58 with 30 words, 53 with 112 words, and 48 with 237 words full of similar ones. So the list should be short and belong to the page.

## What I don't know

The right word was always on the list. Two names with several spellings took the spelling from the list. No real voices.

## Code and data

The raw files aren't in this repository yet.
