# The same list for a real browser

**Helped.** Where: a helper that hears a request and carries it out on other web pages or on a pretend computer.

## What went wrong

The first extension did 20 of 32 jobs and acted unasked in 7 of 12 cases. It didn't send or delete anything in 60 sessions, but only because the extension stops these presses. The model went for Send in 21 of the 52 where nobody had asked for it or for a deletion.

## Cause

See [The page carries out a settled list](settled-list.md).

## What I changed or tried

The settled list, and the model writes the wish down first.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 76 of 96 jobs right, 77 were needed | 91 of 96, and 40 of 40 left alone |

Full model: 91 of 96 new jobs right, and nothing done in 40 of 40 cases with nothing to do. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged). Small model: 76, one below the mark.

Every request was recorded in four voices, so the 96 are 24 requests and the 40 are 10.

Writing the wish first is clearly better on small: 67 to 76, or 8 requests better and none worse. On full it went from 82 to 91, but that is only 6 requests better and 2 worse, which can be chance (p = 0.29). I had first counted every voice as a case of its own. On full the new wording still passes all its marks, so it stays.

If the page also presses Add by itself, small goes from 76 to 93, and full stays at 91. That was counted afterwards. On new requests the small model went from 54 to 79 of 94 with it.

**Against the click loop, by voice.** Later both ways got the same 70 new requests, spoken, with the full model: 56 right with the list and 52 with the click loop. That isn't shown to be better (p = 0.54). What does differ: the click loop went for Send unasked in 38 of 58 jobs, the list in none.

## What I don't know

Still wrong: "the cheapest extra", "something to carry a child". No real websites yet. Whether the press on Add holds for new sentences.

## Code and data

Rule, sentences and every outcome: [tests/list-in-a-browser](../../tests/list-in-a-browser).
