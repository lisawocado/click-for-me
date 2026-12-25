# Better notes of its own steps

**Helped.** Where: 185 new practice jobs on small web pages (MiniWoB++), typed, played by Qwen3.8-27B in 8 bits at temperature 0 without thinking. The rule counts the 113 long ones.

## What went wrong

A model that works on a page sees one picture at a time. What it did before, it knows only from the notes that my page gives it. On a food menu it lost track of what it had already ordered.

## Cause

My notes named each step only by the words on the button: "+" without the dish, "like" without the post, "Even" without the number. On a page with many equal buttons that says too little.

## What I changed or tried

The model now gets its own earlier answers with their reasons, and what every step did, "nothing changed" included. Places on the page replace my numbers, and the picture is plain, without my marks. All of it changed at once.

## Numbers

24 to 60 of 113 long jobs, 42 more and 6 fewer. Nearly the whole gain sits where the old notes said too little:

| Long jobs | Old notes | Better notes |
| --- | --- | --- |
| With a page of many equal buttons (76) | 7 | 42 |
| Without one (37) | 17 | 18 |

The food menu shows it best: 5 of 43 finished with the old notes, 39 of 44 with the better ones. On the short jobs it was 63 and 68 of 71, no gain shown.

So this is mostly my own mistake, repaired. It doesn't show that longer or cleverer notes help in general. I knew the weak spot before the run and kept the old notes in it on purpose, to compare.

**The rule I take from it:** write down what was clicked, not only what stood on the button.

## What I don't know

Which of the changes did it. How much it helps Qwen3-Omni, which didn't play in this run.

## Code and data

Rule and every outcome: [tests/manager-and-notes](../../tests/manager-and-notes).
