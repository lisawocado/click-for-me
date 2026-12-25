# Two other cures for the wrong colours

**Didn't pass.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

See [The model drifts to other colours](tell-what-was-clicked.md).

## What I changed or tried

(1) A message with the click count every 8 clicks. (2) A new conversation with a note about the clicks so far.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 33 of 187 wrong with a click count, 29 of 191 without |

(1) No gain shown: 33 of 187 wrong clicks, 29 of 191 without it. (2) Few wrong clicks (4 of 180), but it never stopped at the number the person had named (0 of 20).

## What I don't know

Only four sessions of one minute each.

## Code and data

The raw files aren't in this repository yet.
