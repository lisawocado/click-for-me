# The compressed model often misreads very large letters

**Not settled.** Where: Intel's 4-bit version of Qwen3-Omni, the one that fits on a 24 GB card. Sizes are font sizes, in pixels of the picture that the model gets.

## What went wrong

Two of my own tests showed the model a number in large digits. It answered with made-up ones, and I first suspected the server.

## Cause

The model, not the server. The same model files, run on a CPU without any server code, gave the same wrong answers to the same 7 pictures. The part that sees is not compressed: its 351 weights are identical to those of the full model. On Dec 24 the full model got the same eight pages with sums and the same question, and read as many of them as the compressed one, so there the compression isn't to blame. The single large numbers weren't shown to it.

## Numbers

| Font size | Alone in the picture | On a page with other text |
| --- | --- | --- |
| 12 to 28 pixels | 39 of 39 pictures read right | 20 of 20 pictures of real pages (as far as the answer went), and every small line on my test pages |
| 32 to 40 pixels | 0 of 6 ("Seat 5294" became "seattle") | Headlines 4 of 4, lines of a list 4 of 6 |
| 48 pixels and more | 0 of 24 ("8964" became "SOS") | Headlines 0 of 6, lines of a list 0 of 6 |

104 pictures in all, asked in writing. On the pages with a headline of 64 or 80 pixels the model didn't say that it couldn't read it. It gave the opening hours below it as the headline.

It is the size in pixels that counts, not the share of the picture: about the same limit showed in pictures of 448, 896 and 1280. So a larger picture of the same page helps with small print and can hurt with headlines. A headline of 40 pixels is read at the page's own size and not at twice the size.

It isn't a fixed limit. In a later test the same compressed model read eight sums such as "7 - 3" in letters of about 60 pixels and got all of them right, and so did the full model, see [Larger pictures for web jobs](../assistant/larger-pictures-for-web-jobs.md).

On Dec 24 I asked the compressed model, on a normal computer, what is written on eight such pages:

| The same eight pages | Letters of the sum | Compressed model | Full model |
| --- | --- | --- | --- |
| Picture of 448 pixels | 63 pixels | 8 of 8 | 8 of 8 |
| Picture of 640 pixels | 90 pixels | 1 of 8 ("7 - x = 37" became "X =") | 1 of 8 |
| Picture of 640 pixels, page drawn smaller | 63 pixels | 8 of 8 | 8 of 8 |

So the larger picture isn't the trouble here, the larger letters are, and in both models. The rule for the full model was written before: at least 6 right at 448 and at most 3 at 640 means that it can't read them either.

## What to do

Keep the letters that matter between 12 and 28 pixels in the picture that the model gets. Never test whether a picture arrives with one big number. Try the test's pictures on this very model first: a small model of the same family read 42 of 42 pictures that this one can't read.

## What I don't know

Why it read those sums and none of my own large numbers. Whether the full model also misreads single large numbers and headlines, and how the 8-bit version does. Other fonts and photos of signs weren't tried, and spoken questions only on those eight sums.

## Code and data

The raw files aren't in this repository yet. The program that asks the compressed model without a card: [tools/model-without-a-card](../../tools/model-without-a-card).
