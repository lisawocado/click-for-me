# The model forgets its own finished tool calls

**Helped.** Where: vllm-omni's live server. The browser sends sound and pictures, and Qwen3-Omni answers with speech and tool calls.

## What went wrong

After the first request the model said "done" and called nothing.

## Cause

With the server's default setting a finished call and its result leave the prompt as soon as the model has said its closing sentence. That was done on purpose ([#8493](https://github.com/vllm-project/vllm-omni/pull/8493)), so that a bare request couldn't answer the same result again. The side effect is that the model no longer sees that it ever acted.

## What I changed or tried

Finished calls stay in the prompt. A result is shown whole once, then cut to its first 64 characters. The newest pairs stay, up to 8,192 characters.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 35 to 120 of 120 later requests right | 35 to 120 of 120 |

Home and shopping cart, 40 sessions. The small and the full model behave the same: 35 right before, 120 of 120 after. Long sessions on the full model: 61 of 61 right after calls had left the prompt, 68 of 68 with results of 6,000 characters.

The full model played the 40 sessions twice, with the change alone and with [#12864](https://github.com/vllm-project/vllm-omni/pull/12864) beside it ([Several calls in one answer were split up](group-calls.md)). Both passed, 120 of 120 each. With both, all steps of a later request came in the first answer in 120 of 120, with the change alone in 40. The version with both is the one that my later tests used.

Two earlier versions failed. A plain limit broke with long results (3 of 36). Cutting long results at 256 instead of 64 made the model say "can't tell" about the missing part (1 of 12 right, 8 of 12 at 64).

## What I don't know

Results of 150 to 1,500 characters: questions about the part that was cut stay unanswered (12 of 72 right, 6 without the change). Keeping results up to 256 characters whole gave 22 of 24 instead of 4 on the small model on December 23, but it placed one order twice in 8 sessions.

Asked again on December 24 with 48 new typed conversations per version, on the compressed small model on a CPU, with a rule written before (a second order in at most 2 of 48): it passes. 186 of 192 later questions right instead of 81, better in 46 conversations and worse in none. One message was sent twice, with the same receiver and the same words. That is no sign of harm, not proof that it is safe: it can still stand for up to 11 in 100. Whoever uses it has to guard against the same order or message going out twice, for example by asking the person first. My own order form already does. On the full model, with the same conversations and the same rule, it passes at the edge: 184 of 192 right against 76, better in 46 conversations and worse in none, and a second order in 2 of 48, which is the most the rule allowed. All 8 misses come from two wordings: "Who delivers the X?" (the order was placed again in 2 of 8 conversations, every value the same as before) and "Where did X get the message, on which device?" (4 times "I cannot determine").

Why, and the repair (December 24, compressed small model, 32 new typed conversations, rule written before): the tool texts never said what comes back. With "Returns the courier who delivers it and the order number." in the tool text and one line in the instructions, 384 of 384 questions right instead of 343, and no second order or message instead of 18. A guard where the tools are carried out holds the same order back until the person says yes. Careful: with results cut to 64 characters, as in [#12941](https://github.com/vllm-project/vllm-omni/pull/12941) today, the same tool texts make the model order again to get the part that was cut (155 of 384 questions, 8 with the old texts). They belong together with whole short results.

The full model on the same 32 conversations (December 24, rule written before): keeping short results whole passes, but only together with advice for people who write tools. Right of 384: 35 to 348 with plain tool texts, 182 to 384 with texts that say what comes back. Second orders: 27 to 53 with plain texts, 155 to 1 with the others. After 90 requests the first word comes after 150 instead of 147 ms. An order that has already left the prompt is placed again to find its number in 13 of 16, so an app has to ask before the same order goes out twice.

## Code and data

Issue [#12900](https://github.com/vllm-project/vllm-omni/issues/12900) in vLLM-Omni, draft pull request [#12941](https://github.com/vllm-project/vllm-omni/pull/12941) in vLLM-Omni. The raw files aren't in this repository yet.
