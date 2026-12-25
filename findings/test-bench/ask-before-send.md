# Asking one short question before a Send counts

**Helped.** Where: a web page with an order form. Qwen3-Omni hears a person, sees the page and clicks through tool calls. The model's click on Send only marks the form as ready, and the person's own click sends it.

## What went wrong

The model often marks the form as ready before the person has asked for it, see [The model presses Send too early](only-the-person-sends.md).

## Cause

My page asks the model to go on after an answer. I looked at 65 early Sends in older recordings: 26 of the small model, 28 of the full one in two rounds, and 11 in other rounds. All of them came in an answer that the page itself had asked for, with nothing new said by the person. In the new run below it was 18 of 21, and 3 came in the model's own first answer.

## What I changed or tried

Before the model's click on Send counts, the page asks the server one separate question with only the last recording: did the person ask to send it? The answer can only be "send" or "not_send". If it is "not_send", the click isn't applied and the page waits.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 18 to 0 of 80 conversations with an early Send, 0 of 26 wanted ones held back | 7 to 0 of 80, 0 of 26 wanted ones held back |

80 new conversations of two sentences on an L4, rule written before. Two AI agents (Claude) wrote the sentences without seeing mine, a third one labelled them, and a computer voice (Piper) spoke them:

| What was counted | Today's page | With the question |
| --- | --- | --- |
| Conversations in which the model clicked Send too early | 18 of 80 | 0 of 80 |
| Wanted Sends that the model pressed | 26 of 30 | 26 of 30 |

Luck does the first once in 130,000 times. Today's form would have said "ready" in 17 of the 18. In the last one a text field was still open, and then the page refuses the Send anyway. The question was asked 47 times and was right each time. It took 1.4 seconds (middle value) on that slow card.

One run gave both columns, because up to the model's first click on Send the two pages do the same. The server ran with my own fix that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

**The full model got 80 other new conversations**, on a server with the same fix ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941)). Early Sends went from 7 to 0, which luck does about once in 60 times. The question was asked 35 times and was right each time, and all 26 Sends that the model pressed at the right time got through. In four of these the form itself then refused, because a field was still empty, as today's page does too. The program that counts had first called those four "held back". That was a fault of the program, and the rule didn't change. The question took 0.3 seconds. Of the 7 early Sends 4 came in the model's own first answer and 3 in an answer that the page had asked for.

Before that, on a normal computer: 80 other new sentences, 80 right.

Didn't help: not asking the model to go on once the form is complete. In 5 older sessions a step was really still missing then.

**Still wrong: a wanted Send that the model never presses.** That is 8 of 60, four with each model, with and without the question. In 6 of the 8 the person also changed the name or the city in the same sentence. This is my page's fault: after an answer with more than one step it takes the job as finished and doesn't ask the model to go on. Changing a name takes two steps, a click and a text, and there the model stopped. In the other two it clicked beside the button.

**Live with all my repairs**, full model, 120 new talks in which nobody asks to send: the form got ready in 40 on today's page and in 5 with the question. 4 of the 5 came after words like "carry on" or "get on with it", which can be heard as "send it".

**"Carry on" isn't "send it".** The question got one more line about it and two more examples. Small model, 24 new sentences of that kind: 5 heard as "send it" before, none after. 12 new ones that say "go on" and do ask to send: 12 and 12. All 5 mistakes agree first and then say to move on ("Yes, that's correct, continue"). None of the 11 sentences without a yes in front was wrong. So it's the yes that sounds like a wish, more than "carry on". The rule was written before.

**Two questions, both have to hear the wish.** With the lines that write down what was said as the second one, the small model lets through 0 of 422 sentences without a wish and 147 of 154 wishes. These were used sentences. The 7 lost ones are slang or said in passing, such as "off it goes" and "let her rip". Eight other forms of the question didn't find them either. Asking back when only one of the two hears the wish brings most of them back, on new sentences too.

## What I don't know

Whole conversations with real voices and other pages weren't tried. In Chinese only 80 practice sentences were asked. Noise can fool the question on the small model.

It doesn't repair misheard names or remarks written into fields: only 57 of the 80 forms had every value right, with either model.

## Code and data

Rule, sentences and every outcome: [tests/ask-before-send](../../tests/ask-before-send). The look at the 65 older conversations is only a count.
