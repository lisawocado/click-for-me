# Models that talk to each other, and a shared notebook

**Didn't pass.** Where: 180 practice jobs on small web pages (MiniWoB++), typed, one or several models.

## The question

Would a round table do better than one model?

## What I changed or tried

Three seats (Qwen3-Omni twice, Gemma 4 12B) that vote, talk first, or also share a notebook.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 88 of 180 with talking, 88 without, 93 with a notebook |

Talking: 9 jobs more, 9 fewer. Notebook: 11 more, 6 fewer. No gain shown for either, also without the jobs that my own page spoiled. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

## What I don't know

Whether three really different strong models would do better: two of my three seats were the same model. In published work a round table of different strong models can help.

## Code and data

Rule and every outcome: [tests/models-that-talk](../../tests/models-that-talk).
