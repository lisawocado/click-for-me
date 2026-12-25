# Clearer words about "stop" in the instructions

**Didn't pass.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

See [Saying "stop" while steps are still open](stop-question.md).

## What I changed or tried

A clearer sentence in the instructions, and the same with a reminder.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 23 of 51 stops obeyed, 20 and 26 with new words | 0 of 6 as sent, new words not run |

23 of 51 as it was, 20 with the sentence, 26 with the reminder. 46 were needed.

## What I don't know

The full model with the new words.

## Code and data

The raw files aren't in this repository yet.
