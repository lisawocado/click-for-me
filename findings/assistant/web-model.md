# A model trained for web pages

**Not settled.** Where: practice jobs on small web pages (MiniWoB++), typed, one or several models.

## What went wrong

Clicking is the weak spot of a general model.

## What I changed or tried

MolmoWeb2 9B does the steps.

## Numbers

I compared them twice.

**First test, 180 jobs.** 131 right. That is clearly more than Qwen3-Omni (79). Qwen3.8-27B, a bigger general model, had 117, and that could be luck. My page had faults, and my notes for the bigger model were thin. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

**Second test, on the repaired page, 185 new jobs.** The bigger model now had better notes ([Better notes of its own steps](notes-of-its-steps.md)):

| Jobs | MolmoWeb2 9B | Qwen3.8-27B, better notes |
| --- | --- | --- |
| The 113 long ones, for the rule | 62 | 60 |
| All 185 | 125 | 128 |

24 long jobs more, 22 fewer. So no difference is shown. The true one is probably between 9 in 100 worse and 12 in 100 better. The web model got about as many jobs right as a model three times its size, which wasn't allowed to think first.

MolmoWeb2 ran in 16 bits, Qwen3.8-27B in 8. I found one more fault of the page afterwards. It touched 1 of the 185 jobs, the same one for every model, so no result changes.

## What I don't know

- How the bigger model does whole jobs when it may think first. Here it ran at temperature 0 without thinking, in both tests. MolmoWeb2 ran with the settings that its makers recommend. So the comparison was unfair to the bigger model. On 160 new single pages it has been measured since: thinking first it had 149 right, without 104, MolmoWeb2 109.
- After a click that did nothing, the bigger model reads "nothing changed". The web model isn't told. That may cost it some jobs.
- The two seemed good at different things. On long jobs without many equal buttons the web model had 27 of 37 right and the bigger one 18, on those with them 35 and 42 of 76. I looked at this only after the run. New pages didn't show it.
- Luck is large. Of 122 jobs that the web model played three times, 82 ended the same way each time.
- Its smaller sister had played these kinds of job before, and practice pages aren't real websites.

## Code and data

Rule and every outcome: [tests/manager-and-notes](../../tests/manager-and-notes).
