# Four people on one card

**Helped.** Where: vllm-omni's live server. The browser sends sound and pictures, and Qwen3-Omni answers with speech and tool calls.

## What went wrong

The server allows one live session at a time by default, so the card is idle most of the time.

## Cause

`max_sessions` is 1 by default.

## What I changed or tried

Set to 4 for the test.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 100 of 168 right with four at a time, 101 and 101 alone |

42 sessions, four at a time: 100 of 168 requests right, against 101 and 101 one at a time. Answers get slower, 1,628 instead of 1,461 milliseconds on the order form.

**After a lost connection the place stays taken.** Stop, a reload and a closed tab free it at once. When the connection just breaks, the server keeps the place for the person who was there. In one try it was free again after about half a minute. Until then a server with one place refuses everybody, the same person too. That try ran without a graphics card, with the server's own session code and a pretended model. It fits an older run on a card: my test player closed its connections without a goodbye, and after 8 short talks all 8 places were taken ([Mistakes I made while testing](../test-bench/mistakes-in-my-tests.md)). So the install text for the assistant sets `max_sessions: 8`. With it 32 of 32 conversations were played, 16 on each model, one after the other, and none was refused.

## What I don't know

Whether stopping and timing hold with four at a time. They have to be tested alone. Several people with the assistant at once: not tried.

## Code and data

The raw files aren't in this repository yet.
