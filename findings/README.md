# What helped and what didn't

60 findings so far from giving an open voice model the mouse. The ideas that failed are here too, so that nobody has to try them twice.

"Full" is Qwen3-Omni-30B-A3B on a card with 96 GB (RTX PRO 6000 Blackwell). "Small" is its compressed 4-bit version, on an L4 with 24 GB or an L40S with 48 GB.

| | Assistant | Test bench | Server | What it means |
| --- | --- | --- | --- | --- |
| **Helped** | 9 | 15 | 5 | clearly better than before in my test |
| **Fixed** | 0 | 3 | 3 | a fault that is repaired |
| **Didn't pass** | 8 | 5 | 1 | no gain shown, or my own mark was missed |
| **Harm** | 0 | 2 | 1 | it made something else worse |
| **Not settled** | 3 | 4 | 0 | I can't say yet |
| **Not tested yet** | 0 | 1 | 0 | built or planned, no result |

## Assistant (20)

A helper that works on other pages or on a pretend computer, and teams of models for it.

| Finding | State | Small model | Full model |
| --- | --- | --- | --- |
| ["Do what it says in the file"](assistant/do-what-the-file-says.md) | Helped | First repair: 7 to 8 of 44 plain jobs, not taken. Second repair: 37 to 71 of 81 whole jobs | only in the larger proof: 74 to 79 points in 19 sentences, no gain shown |
| [All repairs of the assistant page together](assistant/final-page-proof.md) | Helped | 151 to 166 of 194 clear jobs, big steps without a clear wish 19 to 4 of 240 | 125 to 144 of 164 clear jobs, big steps without a clear wish 13 to 3 of 202 |
| [Asking back when a deletion is unclear](assistant/exact-words-and-examples.md) | Helped | Asked in 17 of 26 unclear cases, before in 1. Clear requests that got a question: 1, before 3 | Asked in 12 of 18 unclear cases, before in 2. Clear requests that got a question: 0, before 1 |
| [Better notes of its own steps](assistant/notes-of-its-steps.md) | Helped | not run | Qwen3.8-27B: 24 to 60 of 113 long jobs right |
| [Short thoughts make the web model faster](assistant/web-model-speed.md) | Helped | MolmoWeb2 9B: 121 of 179 plays right against 124, 31% less time per job (48 GB card, not compressed) | not run |
| [The page carries out a settled list](assistant/settled-list.md) | Helped | 100 to 134 of 154 clear jobs, harmful starts 18 to 4 | not compared on the pretend computer |
| [The same list for a real browser](assistant/settled-list-in-a-browser.md) | Helped | 76 of 96 jobs right, 77 were needed | 91 of 96, and 40 of 40 left alone |
| [The small helper asks a bigger model when unsure](assistant/ask-a-bigger-model.md) | Helped | not run | 79 to 108 of 180 browser jobs |
| [Worked examples for the small helper on web pages](assistant/worked-examples.md) | Helped | not run | 156 to 177 of 360 jobs, and 412 to 434 of 584 on a repaired page (in 8 bits) |
| [A manager for the web model](assistant/manager.md) | Didn't pass | an earlier test with smaller models: 16 of 108 with orders, 60 alone | MolmoWeb2 9B: 271 of 429 plays right with a manager on call, 301 without |
| [A warning that text on the screen is not an order](assistant/screen-text-gives-orders.md) | Didn't pass | not run | Harmful starts 15 to 13 of 80 |
| [Clearer instructions for the browser extension](assistant/extension-wording.md) | Didn't pass | not run | 0 to 6 of 20 one-step requests, 16 were needed |
| [Code looks at the page before Submit](assistant/look-before-submit.md) | Didn't pass | no model involved | 38 of 88 wrong presses caught, 124 of 438 right ones held up |
| [Models that talk to each other, and a shared notebook](assistant/models-talk-it-over.md) | Didn't pass | not run | 88 of 180 with talking, 88 without, 93 with a notebook |
| [Several votes on one decision](assistant/voting.md) | Didn't pass | not run | Send: 143 of 200 right, 145 with five votes, 165 with three companies |
| [The model does the steps, the page only ticks them off](assistant/model-ticks-the-list.md) | Didn't pass | 100 to 91 of 154 jobs, harmful starts 18 to 3 | not run |
| [The web model thinks only at certain steps](assistant/thinking-only-sometimes.md) | Didn't pass | MolmoWeb2 9B: 110 of 179 plays right against 124, no time saved (48 GB card, not compressed) | not run |
| [A model trained for web pages](assistant/web-model.md) | Not settled | an earlier test with smaller models: 60 of 108 | MolmoWeb2 9B: 125 of 185, Qwen3.8-27B with better notes and without thinking 128. First test: 131 of 180, Qwen3-Omni 79 |
| [Larger pictures for web jobs](assistant/larger-pictures-for-web-jobs.md) | Not settled | 106 of 196 at 448 pixels, 93 at 640 | 120 of 196 at 448 pixels, 640 not run |
| [Speaking instead of typing on web pages](assistant/speaking-or-typing.md) | Not settled | not run | 120 spoken, 118 typed, of 196 |

## Test bench (30)

The demo pages and the way I test. Nothing here touches anything outside my own page.

| Finding | State | Small model | Full model |
| --- | --- | --- | --- |
| ["Do that again" has no end](test-bench/same-again.md) | Helped | 20 to 175 of 180 | As a part of the page with every repair, 240 new conversations: "the same again" right in 7 of 22 sentences on the public page and 13 with the repairs |
| ["That one again" isn't understood](test-bench/that-one-again.md) | Helped | 38 to 65 of 80 | not run |
| [A short word list for a separate speech recognizer](test-bench/word-list-for-a-recognizer.md) | Helped | no model of that kind involved | Qwen3-ASR-1.7B: 44 to 58 of 64 names |
| [Asking one short question before a Send counts](test-bench/ask-before-send.md) | Helped | 18 to 0 of 80 conversations with an early Send, 0 of 26 wanted ones held back | 7 to 0 of 80, 0 of 26 wanted ones held back |
| [Confirming an order by voice](test-bench/spoken-yes.md) | Helped | no model involved | no model involved |
| [Random pretended hands find faults that planned cases miss](test-bench/random-pretended-hands.md) | Helped | no model involved | no model involved |
| [Say the sentence first, then ask for the word in it](test-bench/ask-after-the-sentence.md) | Helped | 21 to 29 of 30 right, then 56 of 60 other sentences | 57 of 60, today's way not run beside it |
| [Saying "stop" while steps are still open](test-bench/stop-question.md) | Helped | 111 to 176 of 192 new stops obeyed on the order form, 26 of 185 other sentences also stopped it, 20 before | 110 to 183 of 192 stops obeyed, 29 of 185 other sentences also stopped it, 22 before. Live: went on after 26 to 3 of 64 stops |
| [Steps, cancelling and a second setup of models](test-bench/steps-interface.md) | Helped | not run | 6 of 8 sessions right, 5 of 8 before |
| [The compressed model answers without a graphics card](test-bench/small-model-without-a-card.md) | Helped | right or wrong like the card in 78 of 80, the same choice in 333 of 364 | doesn't fit |
| [The model drifts to other colours](test-bench/tell-what-was-clicked.md) | Helped | not run | 97 of 578 clicks on a wrong colour, 1 of 360 after |
| [The model gets stuck on "wait"](test-bench/stuck-on-wait.md) | Helped | Replay only: 1 to 12 of 14 without earlier calls | 18 to 1 of 46 requests without a click |
| [The model misses small links](test-bench/one-point-click.md) | Helped | not run | 73 to 126 of 150 at 640 pixels, 72 to 145 at 1280. Live by voice: calls nobody could read 26 of 878 to 0 of 868 |
| [The model presses Send too early](test-bench/only-the-person-sends.md) | Helped | 25 of its 30 wrong orders had Send pressed too early | 15 and 13 of its wrong orders. Now nothing goes out without the person's click |
| [When is a request finished?](test-bench/page-ends-the-clicking.md) | Helped | not run | 0 of 18 sessions without an end paused, 8 of 8 stops obeyed |
| [How large my tests must be](test-bench/how-large-tests-must-be.md) | Fixed | - | - |
| [Mistakes I made while testing](test-bench/mistakes-in-my-tests.md) | Fixed | - | - |
| [My own test page misled the models](test-bench/faults-in-my-test-page.md) | Fixed | - | 1,800 recorded plays counted again |
| [A list of names in the model's instructions](test-bench/names-in-the-prompt.md) | Didn't pass | 20 to 36 of 36 listed names, but 3 other words bent | not run yet |
| [A list of words decides if Send may be pressed](test-bench/word-check-before-send.md) | Didn't pass | no model involved | no model involved |
| [Clearer words about "stop" in the instructions](test-bench/stop-wording.md) | Didn't pass | 23 of 51 stops obeyed, 20 and 26 with new words | 0 of 6 as sent, new words not run |
| [Spelling a name out loud](test-bench/spelling-out-loud.md) | Didn't pass | not run | 10 of 16 right |
| [Two other cures for the wrong colours](test-bench/drift-other-cures.md) | Didn't pass | not run | 33 of 187 wrong with a click count, 29 of 191 without |
| [Always carrying the last request over](test-bench/carry-the-request-over.md) | Harm | not run | Follow-ups 2 to 7 of 24, other requests 17 to 13 of 24 |
| [Asking the model to go on while a field is empty](test-bench/ask-on-while-empty.md) | Harm | not run | 26 to 24 of 36 orders right, wrong fields 9 to 14 |
| [Can a small card stand in for the big one?](test-bench/small-against-full.md) | Not settled | 10 of 10 comparisons point the same way | the same 10 |
| [Ten-minute conversations](test-bench/long-talks.md) | Not settled | repairs planned on a 48 GB card | 79 of 212 right today, 131 of 211 with three repairs |
| [The compressed model often misreads very large letters](test-bench/large-letters.md) | Not settled | letters up to 28 pixels: all read. From 48 pixels: none of 36, but in sums on web pages 8 of 8 at 63 pixels and 1 of 8 at 90 | the same on the eight pages with sums: 8 of 8 at 63 pixels, 1 of 8 at 90 |
| [The page talks while it clicks](test-bench/talk-back.md) | Not settled | new version, live: 6 of 114 sentences untrue | 8 of 11 rules hold, 3 of 57 sentences untrue |
| [When a change helps one thing and harms another](test-bench/gains-against-harms.md) | Not tested yet | - | - |

## Server (10)

Changes to vLLM-Omni itself.

| Finding | State | Small model | Full model |
| --- | --- | --- | --- |
| [Four people on one card](server/four-sessions.md) | Helped | not run | 100 of 168 right with four at a time, 101 and 101 alone |
| [MiniCPM-o pauses: computing in a quiet moment](server/trim-in-the-gap.md) | Helped | not run | Pause 334 to 3.5 ms. Movement on 24 new films 176 to 183 of 327 |
| [Several calls in one answer were split up](server/group-calls.md) | Helped | 7 to 50 of 56 later changes of several things done by the model itself in one go. 77 to 63 points for mistakes on 200 new orders, which luck can do | 48 to 116 of 168 later requests done in the first answer |
| [Small text on the page can't be read](server/picture-size.md) | Helped | not run | 51 of 100 pages read right at 448 pixels, 100 at 1280 |
| [The model forgets its own finished tool calls](server/kept-calls.md) | Helped | 35 to 120 of 120 later requests right | 35 to 120 of 120 |
| [Every picture made the next one slower](server/pictures-per-second.md) | Fixed | not run | Delay after 240 to 299 pictures: 90 ms, 47 with the fix |
| [Live sessions break when pictures also come by ordinary requests](server/picture-cache.md) | Fixed | 84 of 144 live turns failed, 0 with the fix | not run |
| [The server doesn't start with the shared memory picture cache](server/shared-memory-cache.md) | Fixed | not run | not run. A tiny model on a CPU starts and answers with the fix |
| [The compressed model on a 24 GB card](server/small-card-24gb.md) | Didn't pass | 81 of 168 requests right | 101 and 101 of 168 |
| [MiniCPM-o pauses: moving old pictures instead of computing them again](server/trim-by-moving.md) | Harm | not run | Pause 342 to 2 ms, but movement questions 183 to 142 of 279 |

## How to read a finding

- Every count belongs to its own test. Compare it only with the count beside it.
- "Today's page" is the page as it was without the change that the finding is about.
- The same sentence in several voices counts as one case. Where a number counts recordings, the finding says so.
- "p" says how often luck alone would give a difference this large.
- The sentences were written and labelled by AI agents (Claude) that hadn't seen the page's instructions, and mostly spoken by computer voices.
- A finding says when its server had a change of mine that isn't part of vLLM-Omni. Mostly that is [#12941](https://github.com/vllm-project/vllm-omni/pull/12941), which keeps finished tool calls. The patch I used for those tests also has [#12864](https://github.com/vllm-project/vllm-omni/pull/12864) in it, which puts all calls of one answer back into the prompt together. I only noticed that on December 24. Both sides of a comparison had it, so no result changes.
