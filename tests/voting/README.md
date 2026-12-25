# Many votes on one decision

Do several cheap votes beat one answer? 400 saved moments of an order form: 200 times "press Send now?" and 200 times "what next after an interruption?".

## What was compared

- `one answer`: temperature 0, as the page does it today
- `five votes of one model`: five answers at temperature 0.7, the most frequent one counts
- `five more varied votes`: the same at temperature 1.2, only for information
- `three companies`: Qwen3-Omni, Gemma 4 12B and Nemotron 3 Nano Omni each say yes or no to the first answer
- `one model asked once more`: only Qwen3-Omni says yes or no
- `word check without a model`: a list of words, no model call
- `five views of one model`: five yes-or-no questions from different sides

## Result

No version passed the rule. On Send, 143 of 200 were right with one answer, 145 with five votes, 165 with three companies and 161 when one model was simply asked again. After an interruption no version was better than one answer.

The whole story: [voting.md](../../findings/assistant/voting.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `sentences.csv`: what was said and what stood in the form
- `outcomes.csv`: one line per case and version. `right` is yes or no, `outcome` also says whether it was wrong or did nothing

The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Qwen3-Omni ran uncompressed. The first answer of each case is the same for all versions that check it.
- To pass, a version had to repair clearly more cases than it spoiled (sign test, p below 0.05 / 6) and spoil at most 4 cases that were right before.
- Whisper tiny heard the words for the word check.
