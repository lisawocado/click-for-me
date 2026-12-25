# Confirming an order by voice

**Helped.** Where: the order form. Two small recognizers run in the browser.

## What went wrong

People who dictate can't or don't want to click Send.

## What I changed or tried

The page reads the order aloud, then two small recognizers in the browser listen to the answer. Only a clear "yes, confirm" sends at once. Everything else that sounds like a yes gets one more question. The model has no part in it.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| no model involved | no model involved |

None of 19,916 recordings of other sentences sent an order, and 28 of 10,608 sound-alikes did. "Yes, confirm" was sent or asked about in 99.5% of normal recordings, 96% very soft, 84% with a strong echo, 90% with stammering.

## What I don't know

Somebody who talks clearly right beside the user: only 14%. Telling voices apart was tried and left out, because it refuses 1 in 4 of the user's own short answers.

## Code and data

More tables are in [a comment in vLLM-Omni](https://github.com/vllm-project/vllm-omni/issues/12856#issuecomment-8020030214). The code isn't public yet.
