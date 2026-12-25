# Small text on the page can't be read

**Helped.** Where: vllm-omni's live server. The browser sends sound and pictures, and Qwen3-Omni answers with speech and tool calls.

## What went wrong

The model couldn't read small print on a page.

## Cause

The server shrinks every picture to 448 pixels on its longer side.

## What I changed or tried

A setting for the largest side, 448 by default and at most 1280.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 51 of 100 pages read right at 448 pixels, 100 at 1280 |

100 pages with small text, full model: 51 right at 448 pixels, 80 at 640, 97 at 896, 100 at 1280. An answer took 0.35 instead of 0.31 seconds.

It does not help clicking by itself: 29 of 100 small links at 448 pixels, 32 at 1280, with the click tool of that time. See [The model misses small links](../test-bench/one-point-click.md).

## What I don't know

A conversation holds only about 24 pictures of 1280 pixels, about 150 of 448. The computer's own memory with large pictures wasn't measured on a running server.

## Code and data

The raw files aren't in this repository yet.
