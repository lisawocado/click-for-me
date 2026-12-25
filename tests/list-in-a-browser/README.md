# The settled list in a real browser

Can the model turn a spoken wish into the right list on a web page, and does it help when it writes the wish down first? 34 new requests, each in four voices.

## What was compared

- `list only`: the model gives the list of steps at once
- `wish first, then list`: the model first writes down in words what the person wants

## Result

Full model: 91 of 96 recordings with a job right, and it left the page alone in all 40 with nothing to do. Small model: 76 of 96, one below the mark of 77 that I had set. Writing the wish first is clearly better on the small model (8 requests better, none worse). On the full one it isn't shown (6 better, 2 worse).

The whole story: [settled-list-in-a-browser.md](../../findings/assistant/settled-list-in-a-browser.md).

## Files

- `RULE.txt`: the plan and the rule of the run on the full model, written before it
- `sentences.csv`: what was said and what counted as right. `request` says which recordings are the same sentence
- `outcomes.csv`: one line per recording, model and version

The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Full model: Qwen3-Omni on a 96 GB card (RTX PRO 6000 Blackwell). Small model: Qwen3-Omni in 4 bits on a 24 GB card (L4).
- The four voices of one request count as one case in `recount.py`.
- The counts 91 and 76 are for the 96 recordings with a job. `recount.py` adds the 40 with nothing to do.
