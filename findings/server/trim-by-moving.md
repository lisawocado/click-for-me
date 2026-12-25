# MiniCPM-o pauses: moving old pictures instead of computing them again

**Harm.** Where: vllm-omni's live server with MiniCPM-o 4.5, which gets sound and a picture every second.

## What went wrong

In long sessions MiniCPM-o stops for a third of a second whenever its memory is trimmed.

## Cause

The whole remaining context is computed again at that moment.

## What I changed or tried

Keep the computed pictures and only move them to their new place.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | Pause 342 to 2 ms, but movement questions 183 to 142 of 279 |

The pause was gone (342 to 2 milliseconds). But the model got worse at telling which way a shape moves: 183 right before, 142 after, of 279.

## Code and data

Issue [#12905](https://github.com/vllm-project/vllm-omni/issues/12905) in vLLM-Omni. The raw files aren't in this repository yet.
