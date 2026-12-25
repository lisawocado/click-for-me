# Models that talk to each other

Does a round table of models do better than one model? 180 practice jobs on small web pages (MiniWoB++).

## What was compared

- `one model alone`: Qwen3-Omni
- `votes with itself`: the same model, three answers
- `bigger model alone`: Qwen3.8-27B
- `asks a bigger one`: Qwen3-Omni asks Qwen3.8-27B when it is unsure
- `round table`: two Qwen3-Omni and one Gemma 4 12B talk first, then vote
- `same people, no talking`: the same three only vote
- `round table, notebook`: they also share notes
- `household`: a manager gives orders to a web model (MolmoWeb2 9B)
- `clicker alone`: the web model alone
- `clicker, manager on call`: the manager comes when the web model is stuck

## Result

Talking showed no gain: 88 with it and 88 without. The notebook had 93, also not shown. Asking a bigger model when unsure helped: 108 instead of 79 of 180, but the bigger model alone had 117.

The whole story: [models-talk-it-over.md](../../findings/assistant/models-talk-it-over.md), [ask-a-bigger-model.md](../../findings/assistant/ask-a-bigger-model.md), [manager.md](../../findings/assistant/manager.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `outcomes.csv`: one line per job and version. `long` jobs go over several pages

## What to know

- All models ran in 8 bits, except the web model. Typed jobs, no speech.
- The bigger model and the manager ran at temperature 0 without thinking. The makers of that model recommend thinking.
- Only the three comparisons in the rule were set before the run.
- I found faults in our practice page afterwards. It often said that the page had changed when nothing had. Without the touched jobs the three comparisons came out the same. The web model and its manager were played again on the repaired page: [manager-and-notes](../manager-and-notes).
- The server had two changes of my own: finished tool calls are kept, and all calls of one answer go back into the prompt together (vllm-omni #12941 and #12864, not merged).
