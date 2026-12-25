# The small helper asks a bigger model when unsure

**Helped.** Where: 180 practice jobs on small web pages (MiniWoB++), typed, one or several models.

## What went wrong

Qwen3-Omni alone does 79 of 180 practice jobs.

## What I changed or tried

It asks Qwen3.8-27B when it isn't sure.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 79 to 108 of 180 browser jobs |

108 of 180, with 29 jobs more and none fewer. Without the jobs that my own page spoiled it is still 21 to 0. The bigger model alone did 117.

All models ran in 8 bits on the big card. The jobs were typed. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

## What I don't know

How much more it would help if the bigger model could think first. In this test its thinking was switched off, and that costs it a lot on single pages.

How much comes from asking at the right moment. I didn't test asking at random moments. Qwen3-Omni didn't play in the rerun on the repaired page, so these numbers are from the first run. The size of the gain is less sure than the gain itself, because the faults of my page hit Qwen3-Omni hardest.

## Code and data

Rule and every outcome: [tests/models-that-talk](../../tests/models-that-talk).
