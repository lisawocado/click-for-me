# A list of words decides if Send may be pressed

**Didn't pass.** Where: the order form. Plain code, no model.

## What went wrong

A model sometimes wants to send too early. A word list costs nothing.

## What I changed or tried

Version 1 sends if it finds the right words. Version 2 sends only if it knows every word, asks if one is unknown, and does nothing otherwise.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| no model involved | no model involved |

520 new sentences in ten languages. Early Sends: 26 of 300 with version 1, none with version 2. Clear wishes sent at once: 59 and 66 of 220, and version 2 asks about 102 more. With a synthetic voice: 54 and 34 sent, 87 asked.

Version 2 missed my mark, which asked for clearly more wishes sent at once. I keep it for sending by voice, because a big step should ask first.

Version 1 isn't safe by itself. It lets "Send it tomorrow, not today" through.

## What I don't know

It isn't built into any page.

## Code and data

The raw files aren't in this repository yet.
