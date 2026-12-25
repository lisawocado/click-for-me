# Live sessions break when pictures also come by ordinary requests

**Fixed.** Where: vllm-omni's live server. The browser sends sound and pictures, and Qwen3-Omni answers with speech and tool calls.

## What went wrong

A live conversation suddenly fails at every turn with "duplex session request failed" and never recovers. Ordinary requests get one error and go on.

## Cause

The server prepares pictures in two places. Each keeps its own list of what the engine's one picture cache holds. Once the cache is full, a list can be wrong. It needs live sessions, ordinary requests with pictures and a full cache at the same time.

## What I changed or tried

Only live sessions use the shared cache. Ordinary requests on a live server always send their pictures.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 84 of 144 live turns failed, 0 with the fix. All 144 answers were right with it | not run |

On a small card with a picture cache of 0.1 GB, the same 32 live sessions with both versions. Ordinary requests ran beside them, as many as fit. Every picture showed a number, and the question asked for it.

| | Without the fix | With the fix |
| --- | --- | --- |
| Live turns that failed | 84 of 144 | 0 of 144 |
| Live sessions that broke | 26 of 32 | 0 of 32 |
| Live answers that were right | 60 of 144 | 144 of 144 |
| Ordinary requests that failed | 2 of 46 | 0 of 75 |

No session worked again after its first failed turn. This was the third check, and it passes the rule written before the first one. The first showed the fault too (81 of 144 against 0), but didn't pass, because the model read none of the test pictures. The second stopped for the same reason and counted nothing. The reason was my digits: they were too large for the compressed model, see [The compressed model often misreads very large letters](../test-bench/large-letters.md).

## What I don't know

How it behaves with the full model, with spoken answers, with several copies of the model and with a cache of the usual size.

## Code and data

Issue [#12947](https://github.com/vllm-project/vllm-omni/issues/12947) in vLLM-Omni, draft pull request [#12962](https://github.com/vllm-project/vllm-omni/pull/12962) in vLLM-Omni. Way out without the fix: a larger `mm_processor_cache_gb`.
