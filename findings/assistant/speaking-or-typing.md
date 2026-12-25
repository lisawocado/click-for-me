# Speaking instead of typing on web pages

**Not settled.** Where: a helper that hears a request and carries it out on other web pages or on a pretend computer.

## The question

Does it cost something to speak?

## What I changed or tried

The same 196 browser jobs, spoken and typed.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 120 spoken, 118 typed, of 196 |

No difference shown. In Spanish 21 of 40, in Chinese 22 of 40. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

## What I don't know

40 jobs are too few to see a small difference between languages. Names that are heard are the weak spot.

## Code and data

The raw files aren't in this repository yet.
