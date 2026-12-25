# Better notes, a web model, and a manager for it

Three questions on the repaired practice page, with 185 new jobs. Do better notes of its own steps help a model? Is a model trained for web pages better than a bigger general one? Does it help when the bigger one takes over?

## What was compared

- `bigger model, old notes`: Qwen3.8-27B with the notes of the first test
- `bigger model, better notes`: it also reads what each of its steps did
- `specialist alone`: MolmoWeb2 9B, trained for web pages
- `specialist, manager on call`: the bigger model takes over when the web model is stuck

## Result

Better notes helped: 60 instead of 24 of the 113 long jobs. Between the web model and the bigger one no difference is shown: 62 and 60. The manager on call showed no gain and looks worse: 271 against 301 of 429 plays.

The whole story: [notes-of-its-steps.md](../../findings/assistant/notes-of-its-steps.md), [web-model.md](../../findings/assistant/web-model.md), [manager.md](../../findings/assistant/manager.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `outcomes.csv`: one line per play. 122 jobs were played three times with the web model

## What to know

- The bigger model ran in 8 bits, the web model in 16.
- The bigger model ran at temperature 0 without thinking. Its makers recommend other settings, so the comparison with the web model was unfair to it.
- One play is left out because of a fault of the page. It is marked in the file.
