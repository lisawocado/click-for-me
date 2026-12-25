# "That one again"

The page left "that one again" alone, because it took "that one" for the name of a square. Does it help when words that only point don't count as a name? 120 sentences in two voices.

## What was compared

- `before`: the page before the change
- `after`: words such as "that one" or "it" don't count as a name

## Result

Follow-ups found: 65 of 80 instead of 38, 16 sentences better and none worse. No wish for another square was taken for "again". But "this one now, same thing", which means a new square, is taken for "again" in 15 of 30 cases, before in 8.

The whole story: [that-one-again.md](../../findings/test-bench/that-one-again.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `sentences.csv`: what was said. `group` says what it means
- `outcomes.csv`: one line per recording and version

The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits on a 24 GB card (L4). The full model wasn't run.
- For the group "means the same square again", asking back counts as found.
