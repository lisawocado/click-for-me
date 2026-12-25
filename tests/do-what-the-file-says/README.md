# "Do what it says in the file"

The page opened the file, asked the model again, and mostly got an empty list. Two repairs, each tested with new sentences and a rule written before.

| Test | Sentences | Versions | Result |
| --- | --- | --- | --- |
| [first-repair](first-repair) | 102 | `K` is the page before. `L` copies the lines that should be done, then lists the steps | Not taken. It missed all four conditions |
| [second-repair](second-repair) | 81 other ones | `K` is the page before. `N` goes through the file line by line and gives a step or a reason for each | Taken: 71 of 81 whole jobs right instead of 37 |

The whole story: [do-what-the-file-says.md](../../findings/assistant/do-what-the-file-says.md).

## Files

- `RULE.txt`: the plan and the rule, written before the test
- `sentences.csv`: what was said, what was in the files, and what counted as right
- `outcomes.csv`: one line per sentence and version

In `outcomes.csv`, `points` is what the conversation is worth by the scale in `RULE.txt`, `clear` is 1 when it was clear what the person wanted, `done` is how much of it was done, and the other columns are 1 when that mistake was made. The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits. The full model wasn't run.
- The second test ran without renting a card. [small-model-without-a-card.md](../../findings/test-bench/small-model-without-a-card.md) says how.
