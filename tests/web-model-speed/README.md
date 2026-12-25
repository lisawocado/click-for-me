# Can the web model think less?

MolmoWeb2 9B writes a thought before every click, and that takes 80% of its time. Can it think less without losing jobs? 144 practice jobs (MiniWoB++), 35 of them played twice.

## What was compared

- `as it is`: a thought before every click
- `short thoughts`: the thought is cut after 100 tokens
- `thinks only when it has to`: no thought unless something went wrong, a page is new, or a button finishes the job

## Result

Short thoughts passed the rule: 121 of 179 plays instead of 124, and 31% less time per job. Thinking only when it has to lost 14 plays and saved no time, so it didn't pass.

The whole story: [web-model-speed.md](../../findings/assistant/web-model-speed.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `outcomes.csv`: one line per play and version

## What to know

- One 48 GB card (L40S), 16 bits.
- "Passed" means no big loss, not "just as good". Up to 8 of 100 jobs fewer isn't ruled out.
- Time per job is worked out from the tokens, because the plays ran side by side.
- `play 2` in an id is the same job with other random numbers. `recount.py` counts it as its own play.
