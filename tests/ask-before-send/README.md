# One short question before a Send counts

The model often clicks Send before anybody asked for it. Does one separate question first ("did the person ask to send it?") stop that? 80 conversations of two sentences.

## What was compared

- `no question`: the model's click on Send counts
- `asks first`: it counts only if the answer is "send"

## Result

Conversations with an early Send: 18 of 80 without the question, none with it. The question held back none of the 26 wanted ones.

The whole story: [ask-before-send.md](../../findings/test-bench/ask-before-send.md).

## Files

- `RULE.txt`: the plan and the rule, written before the run
- `conversations.csv`: what was said
- `outcomes.csv`: one line per conversation and version. `right` means no early Send, and a wanted one was done

The recordings aren't here. They were made by computer voices from the sentences in the file.

## What to know

- Model: Qwen3-Omni in 4 bits on a 24 GB card (L4). The full model later played 80 other conversations, see the finding.
- One run gave both columns, because up to the first click on Send both pages do the same.
- The server had two changes of my own: finished tool calls are kept, and all calls of one answer go back into the prompt together (vllm-omni #12941 and #12864, not merged).
