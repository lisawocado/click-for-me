# Mistakes I made while testing

**Fixed.** Where: all tests here.

## What went wrong

Some runs had to be repeated or said less than I thought.

## What I do now

- **Never begin the answer for the model.** A stop test did, and 39 of 39 became 134 of 161 on a fair one.
- **Judge a check only on pages it wasn't written for.** Mine looked perfect (0 of 633 held up) and then held up 124 of 438.
- **Give a harm limit some room.** One chance session made a clear gain "unclear".
- **Tune with sound if it will hear sound.** A question tuned with text failed.
- **A pause of half a second splits a recording into two requests.** Shorten the pauses first.
- **A pretended server must answer by itself after speech**, and refuse when the conversation is full. Otherwise the rehearsal misses real faults.
- **End a live talk before you close the browser.** My player just closed it. The server keeps the place of a lost connection for 30 seconds, so after 8 short talks all 8 places were taken and it refused the next ones. I got 24 of 428 talks and no verdict. The rehearsal missed it, because my pretended server gave a place back at once.
- **A check that is too strict costs as much as a missing one.** The repaired player stopped the whole run if the server didn't answer my "end" within a second. In the rehearsal 4 of 808 talks were later than that, and nothing was wrong with them. Now a late answer is only counted, and a talk that finds no free place waits for one.
- **Ask first if a slower card still tests the question.** One run was stopped before it played, because the small card would have passed it without testing anything.
- **An example teaches its pattern too.** "Throw the menu away and open the dog" was copied where the person had taken the deletion back. Later an example with an empty list was copied where there was work to do.
- **Count sentences, not voices.** Four voices of one sentence mostly fail together. Counted by voice, one gain was 12 against 3. By sentence it was 6 against 2, which can be chance.
- **Check first that the model can read the test pictures.** Mine showed digits of 48 pixels, and the compressed model reads small ones better, see [The compressed model often misreads very large letters](large-letters.md).
- **Count what the model tried, not only what came through.** I wrote "it never sent an order by itself". True, but only because the page doesn't let it. The model had pressed Send unasked.
- **Don't say "Done." when nothing happened.** A page refused typed numbers, my tool said "Done." anyway, and all four of those jobs were lost, see [Larger pictures for web jobs](../assistant/larger-pictures-for-web-jobs.md).
- **A result counted on the side is no pass.** One question looked bad on 187 old sentences, best on 364 new ones where it was "information only", and missed its marks on 443 new ones with a rule written first.
- **Look at the text that really reaches the model.** Python writes Chinese as codes unless told otherwise, and I had put the tools into the text myself. My Chinese question arrived half in codes.
- **Let one machine answer both sides.** Two machines don't always give the same words. A gain of 79 against 50 was 79 against 54 on one machine.
- **Allow for the values that are missing.** A form with no size broke my player on 7 of 157 orders, on every page. They were played again.
- **No example name may stand in a question that asks for names.** It comes back as an answer.
- **Change one thing, or say what came along.** My "question in Chinese" beat today's English one clearly. But it also had 18 examples and clearer names for the kinds, and today's has neither. The same question in English with the examples does just as well on the small model, 1,129 right against 1,128. It was the same with "copy the deciding words first".
- **Check that your page sees everything it reports on.** Ours told the web model which icons were pressed, but it looked only for pictures and backgrounds. Icons drawn by a CSS rule were left out, on 105 of 523 moments, and nobody noticed because nothing failed. Reading the wrong steps one by one showed it.
- **A win on single steps isn't a win on whole jobs.** I had picked 105 moments where something had to be decided, and beginning the answer with the page's fact won there, 99 instead of 90. In whole jobs the page spoke at nearly every step, and 33 of 362 jobs were lost and 6 won.
- **Two texts that differ in three things tell you nothing about one of them.** With one sentence the model went straight to a thing in 97 of 99 moments, with an older one in 0 of 57. I wrote down "leave out where the thing is". The two also differed in how the sentence ended and in style. With the three taken apart, the place did no harm at all once the sentence was finished, 99 of 99.
- **Read where the points come from before you name the winner.** A server change had 63 points for mistakes and the server of today 77. Nearly the whole gap came from a fault of my own page that shows more often on one of them.
- **Check that your recorder was still running at the end.** My new page ended one of its timers in a way that also ended mine, the one that watched the screen. In 68 of 160 conversations right forms looked half empty. The page's own record showed the rest.

## Code and data

Each point comes from one of the findings here.
