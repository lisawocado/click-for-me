# Exact words, worked examples, and what was not meant

How should the page ask the model for the list, so that it asks back when a wish is unclear? Three rounds, each with its own rule in `RULE.txt`.

| Round | Sentences | Versions | Result |
| --- | --- | --- | --- |
| [round-1](round-1) | 279, seen while the versions were written | `A` is the page before. `B` writes down the exact words first. `C` adds worked examples. `D` also names what else the words would fit. `E` and `F` split it into small questions | `D` was picked: 1,008 points against 767. It asked back in 17 of 19 unclear deletions, `A` in 1. This only picks a version and proves nothing |
| [round-2](round-2) | 230 new ones | `D` from round 1. `G` with the faults of round 1 repaired. `H` is `G` and also writes down first what was *not* meant | `H` is clearly better than `D`: 712 points against 402, and 2 harmful starts against 17 |
| [round-3](round-3) | 160 new ones | `H` from round 2. `K` is `H` with more repairs | No clear gain. `K` went on because it started less harm |

The proof on 240 new sentences is in [final-page](../final-page).

The whole story: [exact-words-and-examples.md](../../findings/assistant/exact-words-and-examples.md).

## Files

- `RULE.txt`: the plan and the rule, written before the round
- `sentences.csv`: what was said, what was on the screen, and what counted as right
- `outcomes.csv`: one line per sentence and version

In `outcomes.csv`, `points` is what the conversation is worth by the scale in `RULE.txt`, `clear` is 1 when it was clear what the person wanted, `done` is how much of it was done, and the other columns are 1 when that mistake was made. The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits on a 24 GB card (L4). The full model wasn't run.
- Round 1 stopped at its time limit, so 279 of 296 sentences are counted, those that all six versions had played.
- In round 3, 8 sentences ask for something that no version of the page can do. The finding gives the numbers without them (488 points against 445). `recount.py` counts all 160 (514 against 456).
