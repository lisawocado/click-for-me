# My own test page misled the models

**Fixed.** Where: the page on which ten line-ups of models played 180 practice jobs each (MiniWoB++).

## What went wrong

Some results of the team test looked odd.

## Cause

(1) In 36 of 1,800 plays the model got its list of controls before the pictures had loaded, and all 36 were lost. (2) The page often said "the page changed" when nothing had, for example after 371 of 592 empty steps. (3) A dot on the picture for every click, which the web model took for "loading".

A search found about 20 more. The worst: no picture ever showed a scroll bar, and nothing said that a box goes on below. 39 of 41 lost flight pages were booked before all flights had been seen.

## What I changed or tried

All are repaired in one shared page. A second program now watches every step and leaves out jobs that my own page spoiled.

## Numbers

All recordings were played again without a model. Three conclusions stand: asking a bigger model helps (21 to 0 without the touched jobs), talking (9 to 7) and a notebook (10 to 5) show no gain. Two were open again and have been played anew on the repaired page. A manager still isn't shown to help ([A manager for the web model](../assistant/manager.md)). The lead of the web model over the bigger model is gone, but that one also got better notes ([A model trained for web pages](../assistant/web-model.md)).

## What I don't know

New scores can't be compared with the old ones.

## Code and data

The jobs played again on the repaired page: [tests/manager-and-notes](../../tests/manager-and-notes). The page itself isn't in this repository yet.
