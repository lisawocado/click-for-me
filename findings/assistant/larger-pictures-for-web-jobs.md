# Larger pictures for web jobs

**Not settled.** Where: a helper that hears a request and carries it out on other web pages or on a pretend computer.

## The question

At 448 pixels the model can't read small print, see [Small text on the page can't be read](../server/picture-size.md).

## What I changed or tried

The same 196 spoken jobs at 640 pixels, with the one-point click.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 106 of 196 at 448 pixels, 93 at 640 | 120 of 196 at 448 pixels, 640 not run |

By my rule the two sizes are not shown to differ: 106 of 196 jobs right at 448 pixels, 93 at 640, on the same card. 29 jobs were right only at 448, 16 only at 640 (p = 0.07). The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

But it isn't evenly spread. Whole kinds of job got better or worse together. All recorded steps of the 392 jobs were played again in a browser without the model, and each of the 45 changed jobs was looked at:

| Kind of job | Right only at | What the recordings show |
| --- | --- | --- |
| Sums and algebra, 8 jobs | 448 | The first step has to be a click on the text box. The model does that in 8 of 8 jobs at 448 and in 0 of 8 at 640. There it mostly presses Submit, sometimes while saying "click on the text box". |
| Middle of a circle, 4 | 448 | At 640 the click lands and the dot appears, but the model clicks the same spot 12 times and never presses Submit. |
| Buttons ONE and TWO, 4 | 448 | At 640 it mixes them up on the same two pages. |
| Number spinner, 4 | 640 | At 448 it types the number. The page refuses that, my tool says "Done." anyway, and it submits 0. At 640 it clicks the arrows. |
| Calendar, 4 | 640 | At 448 three clicks miss their target by 27 to 42 pixels. The fourth job types the date ten times, and my tool says "Done." each time. |
| All others, 21 | 13 at 448, 8 at 640 | Many single reasons, no common one. |

So larger pictures help where the target is small. 27 of the 29 losses are on pages with large letters, but so are most of the gains. The sums, circles and spinners aren't chance: at 448 the full model gets the same ones right and the same ones wrong, spoken and typed.

Later I asked the compressed model about the eight sum pages in writing, on a normal computer, with the rules written before:

| Picture | Letters of the sum | Clicks the text box first | Reads the sum right |
| --- | --- | --- | --- |
| 448 pixels | 63 pixels | 8 of 8 | 8 of 8 |
| 640 pixels | 90 pixels | 2 of 8 | 1 of 8 |
| 640 pixels, page drawn smaller | 63 pixels | 6 of 8 | 8 of 8 |

So on these pages it is the size of the things in the picture that decides, not the larger picture. That passed my rule only just: with two more pages the smaller page got 8 of 10, and 8 were needed.

On the circles a plainer answer from my tool didn't help. The model clicked the same spot a third time in 4 of 4, whether the tool said "Done." or "The page did not change."

**Both sizes together,** the newest picture at 448 and at 640: with the full model, live, 126 of the same 196 jobs right, 120 at 448 alone (12 only with both, 6 only at 448). No gain shown, and no harm.

## What I don't know

Why it gets stuck on the circles. Whether a smaller page at 640 also helps in whole, spoken jobs: that is planned for the next run on a card. The full model at 640 pixels hasn't been run. Reading by itself does get better with larger pictures, see [Small text on the page can't be read](../server/picture-size.md).

## Code and data

The raw files aren't in this repository yet.
