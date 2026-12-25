# Worked examples for the small helper

Can worked examples teach Qwen3-Omni to do more jobs on web pages? 360 new practice jobs (MiniWoB++).

## What was compared

- `no examples`: the instructions alone
- `the same four examples`: always the same four
- `examples picked to fit`: four that fit the page
- `other text of the same length`: to see whether more text alone does something

## Result

Always the same four examples: 177 of 360 jobs instead of 156. That passed the rule. Examples picked to fit had 171, which wasn't enough for it. Other text of the same length did nothing (152).

The whole story: [worked-examples.md](../../findings/assistant/worked-examples.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `jobs.csv`: the 360 jobs
- `outcomes.csv`: one line per job and version

## What to know

- The model ran in 8 bits on a 48 GB card (L40S). Typed jobs.
- The rule counted by kind of page and in one direction, which gives p = 0.016 and 0.019. `recount.py` counts by job, which looks more certain than it is, because jobs of one kind are alike.
- It isn't shown that fixed examples are better than picked ones: 16 jobs against 10.
