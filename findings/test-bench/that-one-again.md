# "That one again" isn't understood

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

"That one again" was left alone, because the page took "that one" for the name of a square.

## Cause

The model writes "that one" or "it" down as the words that name the square.

## What I changed or tried

Words that only point don't count as a name.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 38 to 65 of 80 | not run |

120 new sentences, small model: 65 of 80 follow-ups found, 38 before. The 80 are 40 sentences in two voices: 16 sentences better, none worse. None of 50 wishes for another square and none of 40 remarks was taken for "again".

## What I don't know

A side effect: "this one now, same thing" means a new square, and it is taken for "again" in 15 of 30 cases, 8 before. A new question lowers that. With the mouse as a pointer the square under the mouse must win.

## Code and data

Rule, sentences and every outcome: [tests/that-one-again](../../tests/that-one-again).
