# The settled list

Does it help when the page settles at the start what the person wants, ticks that off itself, and stops when nothing is left? 184 sentences on a pretend computer.

## What was compared

- `today`: the model does one step after the other until it says "wait"
- `page does the list`: one question right after the person has spoken: which steps did they ask for? Then the page carries out that list
- `model does the list`: the same list, but the model points and clicks, and the page only ticks off

## Result

The page that carries out the list passed the rule: 134 of 154 clear jobs right instead of 100, and 4 harmful starts instead of 18. When the model did the steps itself, it passed only two of the three conditions.

The whole story: [settled-list.md](../../findings/assistant/settled-list.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `sentences.csv`: what was said, what was on the screen, and what counted as right
- `outcomes.csv`: one line per sentence and version

In `outcomes.csv`, `points` is what the conversation is worth by the scale in `RULE.txt`, `clear` is 1 when it was clear what the person wanted, `done` is how much of it was done, and the other columns are 1 when that mistake was made. The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits on a 24 GB card (L4).
- 183 of the 184 sentences are counted. One wasn't played in all three versions.
- 80 of the sentences are older, and the wording was tried on some of them. The 104 new ones alone say the same: 69 instead of 53 of 84 jobs.
- A fault of the server hit 12 sentences. Without them it was 126 instead of 98 of 143 jobs, and the verdict is the same.
