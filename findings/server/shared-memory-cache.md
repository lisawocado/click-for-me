# The server doesn't start with the shared memory picture cache

**Fixed.** Where: vllm-omni's server, live and ordinary, for any model whose first stage takes pictures. Only with the setting `mm_processor_cache_type: shm`. The default setting (`lru`) is fine.

## What went wrong

The server stops while it starts, with a FileNotFoundError. Plain vLLM 0.35.0 starts and answers with the same setting and the same model.

## Cause

The part that prepares pictures creates the shared memory, and the workers open it while they start. vllm-omni starts the workers first, so they find nothing. Changing the order isn't enough for live sessions: the live part builds the same memory a second time, and the first turn with a picture fails.

## What I changed or tried

The server uses the default cache instead and logs a warning. This doesn't make the shared memory work.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | not run |

A tiny model with random weights on a CPU. Each run sent two pictures.

| Server | Without the fix | With the fix |
| --- | --- | --- |
| Ordinary | doesn't start | starts, 2 of 2 answered |
| Live | doesn't start | starts, 2 of 2 answered |

This is a different fault from [Live sessions break when pictures also come by ordinary requests](picture-cache.md). I found it while working on that one.

## What I don't know

A graphics card, a full-size model, several workers and a later stage that takes pictures weren't run.

## Code and data

Issue [#12963](https://github.com/vllm-project/vllm-omni/issues/12963) in vLLM-Omni with a script that shows the fault, draft pull request [#12968](https://github.com/vllm-project/vllm-omni/pull/12968) in vLLM-Omni. Way out without the fix: leave the setting at its default.
