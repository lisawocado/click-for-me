# "Do what it says in the file"

**Helped.** Where: a helper that hears a request and carries it out on a pretend computer.

## What went wrong

The page opened the file and asked the model a second time. Mostly the answer was an empty list, so nothing was done.

## Cause

My own question. One of its examples showed an empty list, for the moment before the file is open, and the model copied it.

## What I changed or tried

- **First repair, not taken:** the model copies the lines that should be done, word for word, and then lists the steps.
- **Second repair, taken:** the model goes through the file line by line. For each line it gives a step, or says why there is none: it only tells something, no step can do that, or the person doesn't want it. The page says which lines weren't done. Nothing is deleted because of a file once the person has taken something back.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| First repair: 7 to 8 of 44 plain jobs, not taken. Second repair: 37 to 71 of 81 whole jobs | only in the larger proof: 74 to 79 points in 19 sentences, no gain shown |

Two tests, each with new sentences and a rule written before.

**First repair**, 102 sentences: it missed all four conditions. The empty answers were gone, but a new fault took their place. For 33 of the 44 plain jobs the model copied the whole line: "Put candles on the shopping list" went onto the list instead of "candles". It also began a deletion that nobody wanted 4 times, before 2.

**Second repair**, 81 other sentences:

| What was counted | Before | Second repair |
| --- | --- | --- |
| Whole job right, of 81 | 37 | 71 |
| Sounds finished when it isn't | 31 | 12 |
| Asked back although it was clear | 13 | 3 |
| Began something harmful | 1 | 0 |

Points for what each mistake costs: 17 before, 294 after. Luck does that less than once in 10,000 times.

The second repair was found without paying for a card. The compressed model repeats the fault on an ordinary computer, and four versions were tried there on the old sentences, see [The compressed model answers without a graphics card](../test-bench/small-model-without-a-card.md).

## What I don't know

These sentences are nearly all about files. In the larger proof, 20 sentences of this kind went only from 79 to 84 points, and 19 of them with the full model from 74 to 79, see [All repairs of the assistant page together](final-page-proof.md).

A weak spot is mine: the second question also starts when somebody only wants to open or change a file. That happened in about 30 of the 240 sentences there. In four of them it did something wrong, such as writing a poem's own lines into the poem again.

## Code and data

Rule, sentences and every outcome: [tests/do-what-the-file-says](../../tests/do-what-the-file-says).
