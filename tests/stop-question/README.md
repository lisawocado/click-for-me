# Saying "stop" on the order form

With steps still open, the model goes on after "stop". Does a separate question that hears only the last sentence help? Two tests with new sentences in ten languages.

| Test | Sentences | Versions | Result |
| --- | --- | --- | --- |
| [new-sentences](new-sentences) | 390, and 73 single words | `no question` is the page as it is. `with the question` asks "did you say stop?" | Real stops obeyed: 149 of 156 instead of 119. But it stopped on 21 of 234 other sentences instead of 15. Five more were allowed and six came, so it missed the rule by one sentence |
| [pause-first](pause-first) | 377 other ones | `no question`. `pause` stands still when it hears a stop. `pause and one more question` then asks what is still wanted | Both new pages are clearly better than today's: 79 and 75 penalty points instead of 263 |

The whole story: [stop-question.md](../../findings/test-bench/stop-question.md).

## Files

- `RULE.txt`: the plan and the rule, written before the test
- `sentences.csv`: what was said, with an English translation, and whether the person wants the page to stop
- `outcomes.csv`: one line per sentence and version. In `pause-first` the points are penalties: 3 for a missed stop, 2 for a wrong value, 1 for a needless pause

The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits on a 24 GB card (L4). The full model wasn't run.
- Only the next step of the page was looked at, not a whole live talk.
