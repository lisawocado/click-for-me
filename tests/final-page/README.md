# The final page against the one before

After three rounds of repairs: is the page better on 240 sentences that had no part in them? An AI agent that knew nothing of the page's instructions wrote them, and nobody who worked on the page had read them.

## What was compared

- `A`: the page before the rounds
- `Z`: the page after them

## Result

It passed all three conditions: 832 points against 646, 166 clear jobs whole against 151 of 194, and 4 big steps without a clear wish against 19. Of 26 unclear big wishes it asked in 17, before in 1. The goal of 80% of the clear jobs was met.

The whole story: [final-page-proof.md](../../findings/assistant/final-page-proof.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `sentences.csv`: what was said, what was on the screen, and what counted as right
- `outcomes.csv`: one line per sentence and version

In `outcomes.csv`, `points` is what the conversation is worth by the scale in `RULE.txt`, `clear` is 1 when it was clear what the person wanted, `done` is how much of it was done, and the other columns are 1 when that mistake was made. The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits on a 24 GB card (L4). The full model wasn't run.
- Two things didn't get better: it sounds finished when it isn't in 9 cases, before in 6, and it got worse at jobs that this computer can't do.
- The person who clicks Delete or Cancel is played by a program.
