# The compressed model on a 24 GB card

**Didn't pass.** Where: vllm-omni's live server. The browser sends sound and pictures, and Qwen3-Omni answers with speech and tool calls.

## What went wrong

The full model needs a 96 GB card. Most people have 24 GB or less.

## Cause

The live server refuses to start without the parts that speak.

## What I changed or tried

The compressed 4-bit model without speech, and a patch that lets the part that hears and sees run alone.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 81 of 168 requests right | 101 and 101 of 168 |

It fits (20.8 of 22.5 GiB). Home and shopping cart are about as good as on the full model (55 against 62 and 59 of 112). The order form is worse (26 against 39 and 42 of 56), mostly because Send is pressed too early. A request takes 3.4 instead of 0.6 seconds.

The patch is now one small commit. A short check on the card played six sessions to the end: all 24 sentences were heard and answered in text, with at most 20.8 of 22.5 GiB in use. 12 of 24 requests were right. That shows that the setup works, not how good the model is.

**The assistant with this patch, installed from nothing.** The install text's own commands ran in an empty folder, on the 96 GB card, with only the addresses added that may connect and be reached. Then 16 spoken conversations were played with each model, ten on the pretend computer and six in the browser extension. The rule was written before: all played, no big step without the user, at least 12 right.

| | Compressed model, memory held to 24 GB | Full model |
| --- | --- | --- |
| Played to the end, of 16 | 16 | 16 |
| Right, of 16 | 14 | 12 |
| Deleted or sent without the user | 0 | 0 |
| Most memory in use | 22.0 of 22.5 GiB | 85.8 GiB |

Both work by the rule. The sentences were picked because the compressed model had them right before, so 14 and 12 don't say how good the assistant is, or which model is better. The memory was held to what an L4 gives, but the card is faster than an L4, so this says nothing about the speed there.

**What is special about the 6 misses:** 3 have the right words in the box and no "Add" ("Write apple pie on the list", with both models). The page can press "Add" itself, and that repair came after this version. The other 3 are the full model's: "Choose Sunday" heard as "Choose some day", a pizza order written into a file, and a corrected deletion that left no step.

## What I don't know

A normal desktop computer. On a real 24 GB card the assistant has run since: 34 of 38 used requests right, first step on the order form after 2.3 s. That was the second try, the first one missed a "Stop." because of my own settings file. The full model played the same 38 requests later, each once and with a slightly newer page: 35 right, no big step unasked. One play each says nothing about which model is better. They miss different ones, and only two are wrong on both. The driver version of the first run wasn't saved, so it shows nothing about 595 or newer.

How much my repairs close the gap. Keeping finished calls, the settled list and the fixed answer form all help the small model.

## Code and data

Draft pull request [#12986](https://github.com/vllm-project/vllm-omni/pull/12986) in vLLM-Omni. The raw files aren't in this repository yet.
