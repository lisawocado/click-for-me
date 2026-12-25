# A manager for the web model

**Didn't pass.** Where: practice jobs on small web pages (MiniWoB++), typed. The web model is MolmoWeb2 9B, the manager Qwen3.8-27B at temperature 0 without thinking.

## The question

Would a bigger model that gives orders, or helps when things go wrong, do better?

## What I changed or tried

- A manager that gives every order.
- A manager on call, who takes over only when the web model is stuck.
- A manager that only writes a one-line hint.

## Numbers

Two tests, and an exam for the hint.

**First test, 180 jobs.** With every order from the manager 104 were right, alone 131. That is clearly worse. With the manager on call it was 120, not shown to help. But my page hid when the web model was stuck, so the manager came in 30 jobs instead of 63. The server had my own change that keeps finished tool calls ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941), not merged).

**Second test, on the repaired page, 185 new jobs.** 122 of them were played three times, so 429 plays with the manager on call and the same 429 without:

| Plays | With the manager | Without |
| --- | --- | --- |
| All 429 | 271 | 301 |
| The 125 in which it was asked | 27 | 59 |
| The 304 in which it was never asked | 244 | 242 |

30 plays more, 60 fewer. So it isn't shown to help, and it looks worse. The rule asked only whether it helps, so "it harms" is something I saw and not a verdict. The line with 125 plays is unfair to the manager, because it is only called when things already go wrong.

**The one-line hint** failed its exam and wasn't played. It stopped 7 of 24 wrong clicks, 12 were needed, and held up 3 of 180 right ones.

**It wasn't the form of the hint.** I checked that afterwards with advice that is always right, because the page knows what is missing. As a hint it lifts the right next steps from 19 to 53 of 100, on 66 new moments. So good advice helps a lot, and this bigger model mostly gave wrong advice or none.

## Why it didn't help

13 of the jobs that were lost with the manager were read order by order. The web model nearly always did what it was told. The orders were mostly wrong: a click into a field that is still locked, search opened and closed again, a button that isn't there. This wasn't a count planned before.

## What I don't know

How a manager or an adviser does that may think first. On single pages thinking helped the same model a lot. Also open: a manager that sees better what is on the page. And if it's enough to tell the web model that its click did nothing. With a fact from the page it saves useless steps.

## Code and data

Rule and every outcome: [tests/manager-and-notes](../../tests/manager-and-notes), [tests/models-that-talk](../../tests/models-that-talk).
