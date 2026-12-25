# When a change helps one thing and harms another

**Not tested yet.** Where: all tests here.

## What went wrong

Seven tests failed because of a harm. In four of them a small harm that is easy to undo stood against a clear gain, and I dropped the change or left it waiting.

| Test | Gain | Harm |
| --- | --- | --- |
| The "stop" question, small model | 119 to 149 of 156 stops obeyed | 6 more wrong pauses, 5 allowed |
| [#12864](https://github.com/vllm-project/vllm-omni/pull/12864), full model | 48 to 116 of 168 later requests done in the first answer | 1 session worse, none allowed |
| Order form page change with [#12864](https://github.com/vllm-project/vllm-omni/pull/12864), full model | 18 to 25 of 36 orders right | 7 empty fields, 3 allowed, 18 before |
| Names in the instructions, small model | 20 to 36 of 36 names right | 3 of 42 other words bent, 2 allowed |

Two others are no trade: an order that was placed twice, and untrue sentences that were spoken. One had no gain to weigh.

## What I changed or tried

These are the rules, changed once on December 24:

- **First try to keep the gain without the harm.** With the mouse position that worked in the next round.
- **Give each mistake its cost to the person, before the run.** 1 for saying it again, 2 for seeing it and putting it right, 3 for something that went on after "stop" or that you may not notice. Then compare the totals on the same new sentences.
- **What can't be undone needs a guard.** That is sending, paying, deleting, or the same order twice. At first I never took a change that did one of these. Now a rare one doesn't rule a change out if the page can guard against it, for example by asking first. The change is judged together with its guard, by what still gets through.
- **Small gains are kept.** Nobody has a standard test for this, so my marks are guesses. Missing one of them alone is no reason to drop a change. It's then called "probably better, not proven".
- **Nobody pays for somebody else's gain.** Look at each language and each kind of voice by itself.

Two tests have used it since. The "stop" question went from 263 points to 75 ([Saying "stop" while steps are still open](stop-question.md)), and reading the words of "that one" from 75 to 46.

With the new rules I went through 49 findings that hadn't passed, had done harm or weren't settled. Ten had been dropped or held up only by a mark, or by a harm that a guard can catch. They are being tried again with a guard.

## What I don't know

If this rule judges better than my old ones. The costs were chosen after these seven results were known, so none of the old verdicts changes.

## Code and data

The calculator and its explanation: [tools/how-many-sentences](../../tools/how-many-sentences).
