# Say the sentence first, then ask for the word in it

**Helped.** Where: a test with the web page's order form. A recorded sentence is played, and Qwen3-Omni should write the name or the city from it into the form.

## What went wrong

I first asked "Put the city from the next sentence into the form." and then played the sentence. The model often wrote the whole sentence into the field. So my first test with real voices had no result: even the computer voice got only 152 of 197 right.

## Cause

The way I asked, not the voices.

## What I changed or tried

Four ways of asking with the same 30 new sentences, then the best one with 60 others. Computer voice only. The rule was written before.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 21 to 29 of 30 right, then 56 of 60 other sentences | 57 of 60, today's way not run beside it |

On an L40S, 54 of the 60 were needed:

| How I asked | Right, of 30 |
| --- | --- |
| Before: "Put the city from the next sentence into the form." | 21 |
| Before: "In the next sentence you hear a city. Write just that city into the city field." | 21 |
| Before: "The next sentence has a city in it. Fill in only the name of that city." | 27 |
| After: "Put the city from that sentence into the form. Only the city." | 29 |

Later the full model got 183 of 190 other sentences right this way, in the computer voice. The servers had my own fix that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

## What I don't know

Whether 29 is really better than 27, that is too close to say. It's a repair of my test and says nothing about how people talk to the page. One name or one city per sentence, nothing longer.

## Code and data

The raw files aren't in this repository yet.
