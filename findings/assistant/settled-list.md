# The page carries out a settled list

**Helped.** Where: a helper that hears a request and carries it out on other web pages or on a pretend computer.

## What went wrong

The model acted on every half sentence, did extra steps, and sometimes began to delete something.

## Cause

It works while it listens, and it doesn't know when it is done.

## What I changed or tried

The model first writes down what was asked as a short list. The page carries it out, ticks it off and then stops.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 100 to 134 of 154 clear jobs, harmful starts 18 to 4 | not compared on the pretend computer |

183 sentences on a pretend computer, small model. Clear jobs done whole: 100 before, 134 after, of 154. Harmful starts: 18 before, 4 after. No pretend file was lost in any version, because the page asks first.

## What I don't know

In this test it never asked back: all 12 unclear requests were guessed. Corrections in the middle of a sentence were written down wrongly three times. The repairs are in [Asking back when a deletion is unclear](exact-words-and-examples.md), and the proof on 240 new sentences is in [All repairs of the assistant page together](final-page-proof.md).

## Code and data

Rule, sentences and every outcome: [tests/settled-list](../../tests/settled-list).
