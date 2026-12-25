# Every picture made the next one slower

**Fixed.** Where: vllm-omni's live server with MiniCPM-o 4.5, not compressed, on a 96 GB card (RTX PRO 6000). It gets pictures without sound at a fixed rate. The time runs from sending a picture to the server's receipt for it.

## The question

How many pictures a second can a live session take?

## What went wrong

At 5 pictures a second it kept up for a whole minute, but the delay grew from 37 to about 95 milliseconds. At 15 a second it kept up for about 10 seconds, and after a minute about 200 pictures were waiting.

## Cause

After every picture the server joined everything that the first stage had put out since the session began. So each picture added about 0.2 milliseconds to the later ones, and shortening the context didn't reset it. A profile of the running server showed it. The growth is older than my receipts ([#12740](https://github.com/vllm-project/vllm-omni/pull/12740)): 0.19 milliseconds for each picture on both versions.

## What I changed or tried

Nothing of my own. An open pull request by somebody else ([#12303](https://github.com/vllm-project/vllm-omni/pull/12303)) already sends only the new part. I put its three changed files on the same server and measured again.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | Delay after 240 to 299 pictures: 90 ms, 47 with the fix |

One silent session of a minute at 5 pictures a second on each side, the usual delay (median):

| Pictures | As it was | With [#12303](https://github.com/vllm-project/vllm-omni/pull/12303) |
| --- | --- | --- |
| 0 to 29 | 38 ms | 40 ms |
| 120 to 149 | 61 ms | 47 ms |
| 240 to 299 | 90 ms | 47 ms |

Sessions of 10 seconds, without the fix:

| Pictures a second | Silent | While the model speaks |
| --- | --- | --- |
| 1 | 38 ms | 159 ms |
| 5 | 40 ms | 147 ms |
| 15 | 48 ms, one in ten over 226 | falls behind, 7.5 done a second |
| 30 | falls behind, 21.5 done a second | falls behind, 7.2 done a second |

All 2,836 pictures of the short sessions got a receipt. Of the 40 milliseconds, the first stage takes 35, and 9 of those go into reading the picture. While the model speaks, the speech parts add 48.

The same runs showed a pause of about 0.4 seconds at picture 113 and then about every 29 pictures. That is a different fault, see [MiniCPM-o pauses: computing in a quiet moment](trim-in-the-gap.md).

## What I don't know

Only one session was measured on each side of the fix, so the exact values are rough. Other cards and other models weren't run.

## Code and data

The script, its tests and the reports are in a zip on pull request [#12740](https://github.com/vllm-project/vllm-omni/pull/12740) in vLLM-Omni. The fix is pull request [#12303](https://github.com/vllm-project/vllm-omni/pull/12303) in vLLM-Omni, by somebody else.
