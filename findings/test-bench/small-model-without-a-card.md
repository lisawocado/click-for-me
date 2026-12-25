# The compressed model answers without a graphics card

**Helped.** Where: single questions to Qwen3-Omni with a recording, a picture or words. Not live talks.

## What went wrong

Every new wording had to wait for a card, and some cards cost money.

## What I changed or tried

Two scripts run the 4-bit model on an ordinary computer with 4 cores and 16 GB of memory. I asked it questions that a card had answered before.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| right or wrong like the card in 78 of 80, the same choice in 333 of 364 | doesn't fit |

Four checks against the card:

| What was asked | The same as the card |
| --- | --- |
| 80 recordings, 32 of them ones that the card got wrong | right or wrong in 78, the same step on the page in 75 |
| 364 sentences about "that one" | the same choice in 333, and the same verdict |
| 20 yes or no questions | 20 |
| 4 whole questions that end in a list of steps | the same steps in 4, letter for letter in 3 |

A recording with a short answer takes 11 to 16 seconds, a whole question with about 2,000 tokens takes 21 to 30.

It already paid off: it repeats the fault with "do what it says in the file". Four versions of a repair were tried there for free, and the best one then held on new sentences, see ["Do what it says in the file"](../assistant/do-what-the-file-says.md).

## What I don't know

It can't show the full model, speed, spoken answers or live talks. Long talks with many answers in a row weren't compared.

Never mix its answers with those of a card. Ask both versions here, or both there. The model is a download of 19 GB, and the faster script needs a processor with AVX-512 and AMX.

## Code and data

The program: [tools/model-without-a-card](../../tools/model-without-a-card). The raw files aren't in this repository yet.
