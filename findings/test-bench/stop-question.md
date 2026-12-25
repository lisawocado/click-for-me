# Saying "stop" while steps are still open

**Helped.** Where: a web page with coloured squares or an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls.

## What went wrong

With steps still open the model goes on after "stop". Right after a field was filled, today's order form stands still at once after 44 of 76 stops.

## Cause

The model is busy with its plan. When it is asked about the sentence alone it understands, but one in five answers came in a form that the page couldn't read.

## What I changed or tried

A separate question that hears only the last sentence. The server fixes the form of the answer, the wording is new, and worked examples come with it, ten at first and now fifteen.

In the last version the page pauses first. While it stands still, it asks one more question: which new name, city or size did the sentence ask for? It writes that one value itself and stays stopped. It never presses Send.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 111 to 176 of 192 new stops obeyed on the order form, 26 of 185 other sentences also stopped it, 20 before | 110 to 183 of 192 stops obeyed, 29 of 185 other sentences also stopped it, 22 before. Live: went on after 26 to 3 of 64 stops |

The first version failed on 443 new sentences in ten languages: 134 of 161 stops, 90% were needed. An earlier 39 of 39 came from a test that began the answer for the model.

**Picking a version.** Seven versions were then compared on the same sentences. The best one hears 153 of 161 stops, today's page 71, and takes 3 of 253 other sentences for one. Unreadable answers went from 110 to 0. This picks a version. It proves nothing, because the sentences had been seen.

Then every miss was read. A short stop is now asked about once more, and the model first writes down the word it heard. On the saved recordings 3 of 15 sound-alikes still fool it, 6 before, and all 14 real one-word stops are kept. Reading also found a fault that nobody had named: after a stop, a remark such as "thanks" let the steps start again. That is repaired.

**The fresh test** against today's page, with 390 new sentences, on December 23. Real stops: 119 to 149 of 156, with 30 better and none worse. All 48 Chinese ones were right, 36 before. Other sentences that stopped the page: 15 to 21 of 234. Five more were allowed and six came, so it missed my rule by one sentence. The six are tricky ones, such as "when it's sent, then you can stop". None of 80 ordinary wishes was stopped.

That was a near miss, and it stays one.

**Pause first, then ask.** The next test, also on December 23, weighed the mistakes, with the weights written before: 3 points for a missed stop, 2 for a wrong value, 1 for having to say it again. 377 new sentences in ten languages, 192 of them real stops, on an L4:

| Page | Stands still after a real stop, of 192 | Stands still without a stop, of 185 | Points |
| --- | --- | --- | --- |
| Today | 111 | 20 | 263 |
| Pause alone | 177 | 34 | 79 |
| Pause, then ask what is still wanted | 176 | 26 | 75 |

Both new pages are clearly better than today's, and no language got clearly worse. Whether the second question adds anything to the pause alone isn't settled: 4 points can be luck.

**The full model on the same 377 sentences**, December 24. They were known from the small model, so this only asks whether the full one does as well:

| Page | Stands still after a real stop, of 192 | Stands still without a stop, of 185 | Points |
| --- | --- | --- | --- |
| Today | 110 | 22 | 268 |
| Pause alone | 185 | 36 | 57 |
| Pause, then ask what is still wanted | 183 | 29 | 56 |

It is as good as on the small model, and no language is clearly worse off. The second question again isn't clearly better than the pause alone. The 17 of 30 remarks to other people that stop the page are as many as today. Two real stops were followed by a wrong value: the model wrote an example from its own instructions into the form.

**Live, on a page with all my repairs**, with 120 new talks and the full model: after a real stop today's page went on in 26 of 64, the new one in 3. The price: it stood still for nothing in 8 of 56 other talks, today's page in none.

**On 240 newer conversations** the page with every repair obeyed 57 of 57 plain stops at the form, the public page 37. Soft ones at the squares ("okay, that'll do") went the other way, 26 to 22 of 28.

**What I learned about asking.**

- Let the model first write down what it heard. On 97 old wishes that gave 89 right values. Asking only for the value gave 86, and asking only for the words that ask for something gave 80.
- Over noise the model can answer with an example from its own instructions, 3 times in 585 answers. The page now checks for that.
- When the form of the answer is fixed, the model may write "nothing" into the field for the value. The page has to read that too.

A built-in list of stop words beside the question brings nothing.

## What I don't know

15 stops are still missed, mostly wishes taken back in the same breath ("put me down for a medium, or, hmm, no, just wait"). 16 of 30 remarks to somebody else also stop the page, as they do today. If something else is said before the first answer about a stop has come, that stop is lost.

The voices were made by a computer, and all tests but the live one looked only at the next step of the page. About 80 of the new sentences were seen by accident before the run, after both questions were written. The small model hasn't been played live with it. The answer about the stop takes 1.31 seconds for one person alone on an L4, and the page waits 1.5.

## Code and data

Rule, sentences and every outcome: [tests/stop-question](../../tests/stop-question).
