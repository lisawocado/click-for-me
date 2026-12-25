# Code looks at the page before Submit

**Didn't pass.** Where: 1,800 recorded plays of practice jobs on small web pages (MiniWoB++). No model ran.

## What went wrong

Many jobs are lost by a wrong last click.

## Cause

An empty field is often right (90 of the 124). A look at the page finds work that wasn't done, not work that was done wrong.

## What I changed or tried

Plain checks before Submit, Order or a similar button, and again when the model says "finished".

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| no model involved | 38 of 88 wrong presses caught, 124 of 438 right ones held up |

Judged on 16 kinds of page that the checks weren't written for. Before the button: 38 of 88 wrong presses caught, 124 of 438 right ones held up. At "finished": 50 of 57 caught, 135 of 616 right ends held up, 1 in 20 was allowed. On the 14 kinds they were written for it was 0 of 633.

Plays on one kind of page belong together, so the true shares can lie far from these. Before the button: 25 to 78 in 100 caught, 5 to 65 held up. At "finished": 73 to 94 caught, 2 to 46 held up.

## What I don't know

Pages that mark required fields or show error messages. None of these did.

A model that works out the answer by itself does better.

A bigger model that is only asked for its own next move stops too many right clicks as well.

## Code and data

The raw files aren't in this repository yet.
