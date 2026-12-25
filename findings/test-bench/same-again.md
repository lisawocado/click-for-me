# "Do that again" has no end

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

After "three clicks on red", "do that again" made the page click 18 or 19 times.

## Cause

The page's question hears only the last sentence. It has no number in it, so the page doesn't know when to stop.

## What I changed or tried

A second question asks what was heard, which words name a square, and if the same is wanted again. It only runs when the last request had a number and the new sentence has none.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 20 to 175 of 180 | As a part of the page with every repair, 240 new conversations: "the same again" right in 7 of 22 sentences on the public page and 13 with the repairs |

190 new sentences, each in three voices, small model: 175 of 180 follow-ups handled right (60 sentences), 20 today. No sentence that names a square was taken for "again" (0 of 180).

The first version missed its mark (140 of 180, 144 were needed). The model wrote down the last colour as if the person had said it. Now it copies the words from the sentence.

## What I don't know

Real voices, and the small model on the live page. The full model has met it only together with every other repair. The question takes about 2.5 seconds on the small card.

## Code and data

The raw files aren't in this repository yet. A related test: [tests/that-one-again](../../tests/that-one-again).
