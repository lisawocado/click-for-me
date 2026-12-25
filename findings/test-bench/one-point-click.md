# The model misses small links

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

Small links were missed, and many clicks came as broken calls.

## Cause

The click tool wanted `x` and `y`. Above 448 pixels the model often writes a pair into `x`.

## What I changed or tried

One argument, `coordinate: [x, y]`, the form that the model's makers use.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 73 to 126 of 150 at 640 pixels, 72 to 145 at 1280. Live by voice: calls nobody could read 26 of 878 to 0 of 868 |

Small links hit, of 150: 53 and 55 at 448 pixels, 73 and 126 at 640, 72 and 145 at 1280. Broken calls: 43 of 450 before, none after. So larger pictures only pay off together with this tool.

Part of the gain is only reading. A page that also accepts the odd form `{"x": [x, y]}` hits 104 of 150 with the old tool at 640 pixels, and 124 at 1280. The new tool is still clearly better than that: at 640 pixels 25 pages were hit only with the new one, 3 only with the old one.

**Live, by voice.** The full model played the 56 cases of the late click with `x` and `y`, and later with one point. Before, 26 of 878 calls couldn't be read: 19 had a point that made no sense and 7 were broken altogether. With one point it was none of 868. With the page's help 53 of 56 cases were right at the end before, and 56 of 56 now. In each of the three misses three calls in a row couldn't be read, and then the page paused. The page also moved to another folder between the two runs, so the count of unreadable calls is the clean comparison. The server ran with my own unmerged fix that keeps finished tool calls.

## What I don't know

With big targets it hits hardly more often. What it saves there is the calls that nobody can read.

The small model never played it as a comparison. In its two late-click runs, with the old tool, there was no click that couldn't be read.

## Code and data

The raw files aren't in this repository yet.
