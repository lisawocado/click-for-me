# Asking back when a deletion is unclear

**Helped.** Where: a helper that hears a request and carries it out on other web pages or on a pretend computer.

## What went wrong

"Delete the file that Nina sent me" made the model pick a file. It never asked.

## Cause

Nothing in its answer made room for doubt.

## What I changed or tried

The model writes down the exact words, gets worked examples, and names in the same answer which other files the words would fit just as well.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| Asked in 17 of 26 unclear cases, before in 1. Clear requests that got a question: 1, before 3 | Asked in 12 of 18 unclear cases, before in 2. Clear requests that got a question: 0, before 1 |

**The proof**, 240 new sentences by an AI agent that knew nothing of the page's instructions, the page before all rounds against the final one. In 26 of them it's unclear what to delete, pay or send. The final page asked in 17 and picked one in 3, before it asked in 1 and picked one in 15. All counts are in [All repairs of the assistant page together](final-page-proof.md).

**The full model**, live and by voice, on 202 of these sentences: in 18 it's unclear what to delete. The final page asked in 12 and picked one in 2, before it asked in 2 and picked one in 9.

**Round 1**, six ways compared on a small card. The best one asks back in 17 of 19 unclear deletions, today's in 1. Whole jobs: 212 against 193 of 239. Harmful starts stayed at 6, all caused by one bad example, and 6 clear requests got a needless question. A sentence takes 10.2 instead of 6.5 seconds. A separate question "are you certain?" was useless: it was asked 138 times and never said no.

**Round 2**, 230 new sentences, 40 of them written to provoke a harmful start. The best new version also writes down first what was *not* meant. Against the winner of round 1: 156 against 136 of 194 clear jobs whole, 2 harmful starts against 17, 712 points against 402 by the rule, unclear deletions asked 14 against 12 of 18. Needless questions stayed the same (18 and 18). The other new version of this round was close behind (638 points, 149 jobs, 6 harmful starts). Which of the two is better isn't shown (p = 0.13).

**Round 3**, 160 new sentences: the winner of round 2 against the same page with repairs. No clear gain: 488 against 445 points (p = 0.16), 112 against 109 of 135 clear jobs whole, 3 harmful starts against 5, 1 needless question against 7. The repaired page goes on, because it started less harm.

## What I don't know

In 6 of the 26 unclear cases the final page neither asked nor picked one, with the full model in 4 of 18. Sentences take longer: 10.8 seconds of the model in the middle, before 7.7, on a slow card.

The biggest fault left after round 3 was mine, "do what it says in the file". It has its own entry, ["Do what it says in the file"](do-what-the-file-says.md).

## Code and data

Rule, sentences and every outcome: [tests/exact-words](../../tests/exact-words), [tests/final-page](../../tests/final-page).
