# Several votes on one decision

**Didn't pass.** Where: saved moments of the order form, each asked as one question.

## The question

Would many cheap votes beat one answer?

## Cause

One model repeats its mistake. Models of different companies also share more mistakes than chance (57% against 38%).

## What I changed or tried

Seven ways to decide "press Send?" and "what next after an interruption?", 200 cases each.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| not run | Send: 143 of 200 right, 145 with five votes, 165 with three companies |

Right on Send: one answer 143, five votes 145, five more varied votes 156, three companies 165, asking one model again 161, five angles 166, a word list without a model 164. After an interruption: 104, 102, 98, 53, 69, 71, 97.

No kind of voting passed. Three companies spoiled 14 cases that were right. The varied votes were marked "for information" before the run, and they still pressed Send wrongly 42 times.

On browser jobs one model that votes with itself did 80 of 180, alone 79.

## What I don't know

These are my tasks only. On other tasks voting helps in some papers and hurts in others.

## Code and data

Rule, sentences and every outcome: [tests/voting](../../tests/voting).
