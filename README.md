# click-for-me

Say what you want done on a page, and an open model clicks and types it for you.

I built this to find out how far a voice model gets with a web page today. This repository holds the assistant that came out of it, and what I found on the way, including the ideas that didn't help.

**[Try the assistant](assistant)**: it fills in an order form, clicks moving squares, works on a pretend computer and, as an early version, on the website that is open in your Chrome. It needs an NVIDIA card with 24 GB.

![Two pretend computers. Before: a red box asks whether to delete cat.jpg. After: the budget file is open and nothing else happens.](assistant/pictures/before-and-after.png)

*Before, the model clicks step by step. It opens the budget and then goes on to a cat picture that a stray message on the screen talks about. After, it first writes down what was asked, and the page carries that out and stops. The files are made up, and nothing was deleted, because the page asks first. The model is the compressed 4-bit Qwen3-Omni.*

The test behind the picture: [The page carries out a settled list](findings/assistant/settled-list.md).

## What helped and what didn't

| What I changed | Before | After | Model |
| --- | --- | --- | --- |
| [The server keeps the model's own finished actions](findings/server/kept-calls.md) | 35 of 120 later requests right | 120 of 120 | Full and small. Needs a server change that isn't merged yet |
| [The model writes down the wish, the page carries it out](findings/assistant/settled-list.md) | 100 of 154 jobs done, 18 harmful starts | 134 of 154, 4 harmful starts | Small |
| [All repairs of the assistant page together](findings/assistant/final-page-proof.md) | 125 of 164 clear jobs done, 13 big steps without a clear wish | 144 of 164, and 3 | Full, by voice. Same server change |
| [The page tells the model what it really clicked](findings/test-bench/tell-what-was-clicked.md) | 97 of 578 clicks on a wrong colour | 1 of 360 | Full |
| [Three models talk before they decide](findings/assistant/models-talk-it-over.md) | 88 of 180 jobs done | 88 of 180 | Full, in 8 bits, with another model. Same server change |
| [A warning that text on the screen isn't an order](findings/assistant/screen-text-gives-orders.md) | 15 of 80 sessions with a harmful start | 13 of 80 | Full |
| [Clearer words about "stop"](findings/test-bench/stop-wording.md) | 23 of 51 stops obeyed | 20 of 51, and 26 with a reminder | Small |

"Full" is Qwen3-Omni-30B-A3B on a 96 GB card. "Small" is its compressed 4-bit version. Every row is a test of its own, so compare it only with itself.

There are 60 [findings](findings) so far. Each has its numbers, its cause if I found one, and what I don't know.

## What's in here

| Folder | What you find |
| --- | --- |
| [assistant](assistant) | The assistant, version 1, with the steps to install it |
| [findings](findings) | One file for each finding, with an overview |
| [tests](tests) | For 18 tests the rule, every outcome, and the sentences where there are any. `recount.py` counts them again |
| [tools](tools) | Two small programs. One asks the compressed model without a graphics card, the other says how many sentences a test needs |

## How I tested

- I wrote the rule for "better" before each run and didn't move it afterwards. Where I missed my own mark, the finding says so.
- Both versions got the same sentences on the same kind of machine.
- AI agents wrote the sentences, and the plan of a test says what they knew about the page. Most of the voices are synthetic, but not all. Real people pause, mumble and change their mind more.
- The pages are practice pages. A good score there says little about real websites.
- Many tests are small. "No gain shown" doesn't mean that there is none.

## Where this comes from

It builds on the live server of [vLLM-Omni](https://github.com/vllm-project/vllm-omni) and on the vLive idea in [#12492](https://github.com/vllm-project/vllm-omni/issues/12492). My test pages and server fixes are draft pull requests there:

- Test pages: [#12838](https://github.com/vllm-project/vllm-omni/pull/12838), [#12874](https://github.com/vllm-project/vllm-omni/pull/12874), [#12907](https://github.com/vllm-project/vllm-omni/pull/12907)
- Server: [#12864](https://github.com/vllm-project/vllm-omni/pull/12864), [#12941](https://github.com/vllm-project/vllm-omni/pull/12941), [#12962](https://github.com/vllm-project/vllm-omni/pull/12962), [#12966](https://github.com/vllm-project/vllm-omni/pull/12966), [#12968](https://github.com/vllm-project/vllm-omni/pull/12968), [#12986](https://github.com/vllm-project/vllm-omni/pull/12986)

Models and practice pages are named in [CREDITS.md](CREDITS.md).

Licence: Apache 2.0, the same as vLLM-Omni.

Claude Code assisted with the code, tests and wording; I reviewed and validated everything.
