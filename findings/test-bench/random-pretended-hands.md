# Random pretended hands find faults that planned cases miss

**Helped.** Where: the page with coloured squares that notices where the mouse points while somebody speaks.

## What went wrong

I had planned 24 situations and played each 20 times. 457 of 480 plays were as expected, so the page looked nearly done. It wasn't.

## Cause

I only plan the cases I can think of.

## What I changed or tried

A program plays people with trembling hands, trackpads, fingers, slow and fast hands, scrolling and changed windows. The rule for what counts as pointing was written first, and so were the pass marks. A second, slow program that shares no code with the page says what the rule wants. Practice hands and the hands that count are kept apart.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| no model involved | no model involved |

320 random visits on both versions of the page:

| | First version | Now |
| --- | --- | --- |
| They point at a square, and the page sees that square | 1,751 of 2,027 | 2,018 of 2,036 |
| They don't point, and the page sees nothing | 997 of 1,433 | 1,397 of 1,411 |
| Of those, the mouse only crosses a square slowly | 63 of 344 | 325 of 334 |

In 7,898 requests the page and the rule disagreed twice, and both times the checking program was wrong. Of the 32 requests that weren't seen as meant, 15 pointed while the square was outside the window, 16 were close calls, and in one a square had jumped under the mouse.

One mark was missed: no kind of hand should get more than 1 in 100 worse. Two of 30 kinds did, by one request each. With about 65 requests of each kind that mark was too fine, see [How large my tests must be](how-large-tests-must-be.md).

A separate AI reviewer still found cases that neither the rule nor the hands had, for example "do that again" after a request without a number. So random hands don't replace a second pair of eyes.

## What I don't know

The hands are my own idea of people, and the pretended server always hears the words right. Real hands, a real browser zoom and a second finger weren't played.

## Code and data

The raw files aren't in this repository yet.
