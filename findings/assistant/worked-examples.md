# Worked examples for the small helper on web pages

**Helped.** Where: practice jobs on small web pages (MiniWoB++) with Qwen3-Omni.

## The question

Before a bigger model, try to teach the small one.

## What I changed or tried

360 new jobs with four versions of the instructions: no examples, always the same four, four that fit the job, and other text of the same length.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | 156 to 177 of 360 jobs, and 412 to 434 of 584 on a repaired page (in 8 bits) |

The same four examples help: 29 jobs more and 8 fewer than without (p = 0.016), 33 more and 8 fewer than with the other text (p = 0.019). My rule asked for both below 0.025, counted by kind of page. Examples that fit the page miss it (p = 0.085 against none). More text by itself doesn't help.

| Instructions | Jobs right, of 360 |
| --- | --- |
| No examples | 156 |
| Always the same four examples | 177 |
| Four examples that fit the page | 171 |
| Other text of the same length | 152 |

Qwen3-Omni ran in 8 bits on one 48 GB card. A step takes 0.49 instead of 0.43 seconds.

**What the examples change.** I looked at every job again in the saved recordings, nothing new was played. With the same four examples the model names a fact before it acts in 42 of 100 steps ("The number -4 is even, so ..."). Without examples it's 5, with the other text 6. That this is why it gets better is likely, not shown.

**The 29 jobs more.** In 13 the model had answered without comparing or counting first, and in 8 it had pressed Submit or Send while something was missing. In the other 8 it had repeated a useless step, taken a wrong word or written into the wrong box. 12 of the 29 were also right with the other text, so not every one of them is the examples' work.

**The 8 jobs fewer.** In 5 a section, a tab or a folder had to be opened first, and the model clicked or scrolled somewhere else. In 2 the reply went into the subject line, and in 1 it ticked too many words. 7 of the 8 were also lost with examples that fit the page, so this is a real side effect.

**The 175 jobs that stay wrong.** 90 of them stop on four kinds of page where my own text to the model was faulty. For example, the list of past steps said "+" without the dish. That these faults are mine is confirmed. The repair brought many of them back. All versions had the same faults, so the comparison stays fair.

**A second run, on the repaired page.** 584 new jobs, the same four examples in the new words. 434 right with them, 412 without: 37 jobs more, 15 fewer (p = 0.009, the rule written before allowed 0.05). Wrong last clicks went from 129 to 108. So the examples still help, but the repairs of the page brought more, 101 jobs more and 10 fewer.

**What is special about the 37 jobs more.** 8 are jobs over several pages, 5 ask for similar words, and 4 are the contact book, where the model gave up without the examples instead of turning the page. The rest is spread. On the 25 kinds of pages that weren't in the first run it was only 3 more and 1 fewer, but there 187 of 200 were right without examples, so little was left to win.

**The 15 jobs fewer.** In 6 its reason says that something is already set, marked or done, and it goes on, though it was wrong or not complete. In 3 it gave up. The rest are single slips.

## What I don't know

If fixed examples are better than fitting ones: 16 jobs against 10, not settled. Spoken jobs, real websites, and the compressed 4-bit model. I chose the examples knowing what the model had done wrong in an earlier test. Long jobs stay hard, 15 of 120.

The numbers can't be set beside the 79 of 180 in [The small helper asks a bigger model when unsure](ask-a-bigger-model.md): other page, other jobs.

## Code and data

Rule, sentences and every outcome: [tests/worked-examples](../../tests/worked-examples).
