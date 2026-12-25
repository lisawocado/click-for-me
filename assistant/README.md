# The assistant, version 1

You say what you want, and an open model on your own graphics card clicks and types it for you. It hears your voice and sees the page. Both go only to the server that you started yourself.

**[Install it](INSTALL.md)**. You need an NVIDIA card with 24 GB for the compressed model, or 96 GB for the full one.

## What's in it

| Task | Say for example | State |
| --- | --- | --- |
| Moving squares | "Keep clicking the blue square every time it moves." | Tested with hundreds of spoken requests |
| Order form | "My name is Ada, I live in Paris and I want a large. Then send it." | Tested with hundreds of spoken requests |
| Pretend computer | "Open the poem and put bread on the shopping list." | Tested with hundreds of spoken requests. The files are made up, nothing on your computer is touched |
| Chrome extension | "Look up the opening hours." | **An early version**, tested with a few dozen typed jobs. It works on the website that is open in one tab, and there it acts as you |

**Automatic (experimental)** is a setting for the moving squares, and it is off by default. It waits longer when a sentence sounds unfinished, so that it doesn't click while you're still thinking. In a test with older sentences and the full model it clicked too early after such a pause 4 of 30 times, the normal setting 13 times. Otherwise it was as good as the normal setting. New sentences weren't tried yet.

**Dictation (experimental)** is a box for the pretend computer and the extension, and it is off by default. Say "start dictation", and what you say after that is written down word for word until you say "stop dictation". "New line" and "scratch that" work too. Make a short pause before each of these phrases. In a test with computer voices on a 24 GB card, 16 of 17 English dictations began and ended at the first try, and nothing was pressed or sent. Names and numbers often come out wrong, and short phrases in other languages are often misheard.

Say "stop", press **Stop** or press Esc, and it ends. The button always works, and at most one step that was already on its way still happens. The spoken word is sometimes missed, see below.

## How it works

The model doesn't push a mouse around on its own. When you have finished a sentence, the page asks it what you want, and the model writes that down as a short list or as one next step. The page checks it and carries it out.

What a mistake would cost decides how much it asks. Opening a file is done at once, and you can take it back. Sending an order, deleting a file or pressing most buttons on a website waits for you.

## How well it works

The sentences on squares, form and pretend computer were new to the assistant, and spoken by computer voices. The extension's jobs were typed, and some of them weren't new: I had made repairs from them before. "Before" is the page before my repairs. The version you see here is a little newer than the tested ones. On 525 older orders and conversations, with the compressed model, it made fewer mistakes than the tested one. On 240 new sentences for the order form, many with other people in the room, it probably did too, but that can still be luck. What is clear there: words for others landed on the form 4 of 110 times, and 19 times before. Two small repairs came after that, made from its mistakes.

| Test | Before | After | Model |
| --- | --- | --- | --- |
| 240 conversations on squares and form, without any mistake | 43 | 122 | Full |
| In the same 240: stops that it missed | 25 | 9 | Full |
| 114 orders, all boxes right | 61 | 98 | Compressed |
| 137 jobs on the pretend computer, done completely | 106 | 123 | Full |
| The same 137 jobs | 101 | 118 | Compressed |
| Extension: 34 simple jobs on my own practice pages, each tried once | | 31 | Compressed |
| Extension: 16 jobs on Wikipedia and GOV.UK, each tried once | | 14 | Compressed |
| Extension: 12 jobs on eight other public websites, the third round | | 7 | Compressed |

**On a 24 GB card:** the steps in [INSTALL.md](INSTALL.md) were followed word for word on an NVIDIA L4, from an empty folder to a running assistant. Of 38 requests from older tests 34 were right, and nothing big happened unasked. In the middle, the first step came 2 seconds after the sentence on the order form and the pretend computer, and 5 on the squares. That was the second try. In the first, a setting made the model answer one question at a time, which was slow, and a "stop" was missed.

**On a 96 GB card** the full model did the same 38 requests, each once, with the version you see here except for one later repair of the extension ("don't send it", see below). It was set up by the same page, only the model was on the machine already. 35 were right, nothing big happened unasked, and the first step came about 1 second after the sentence.

The 240 conversations were made to be hard: people change their mind, talk to somebody else, or stop in the middle. Even so, about half of them still had a mistake.

## What it can't do

- **It misunderstands.** Names and cities are the hardest part. Look at the form before you send it.
- **A "stop" right after your last sentence** used to be lost most of the time on the squares and the pretend computer, because the page heard both sentences as one. That's repaired. Asked again with the compressed model and older recordings, the squares now miss 7 of 141 such stops (it was 136 before the first click and 68 while the page clicks), and the pretend computer 1 of 96 instead of 65. Live tests with the full model and older sentences agree. On the squares the page went on clicking after 4 of 38 stops, each time by a single click, instead of 24. On the pretend computer five of five such stops ended the work. What was done before the stop stays, and sometimes the page only answers "Okay." The price: some other words right after a request now stop it too, on the squares 6 of 99 and on the pretend computer 1 of 48. Then you have to say your wish again.
- **It can miss a "stop"** when somebody else keeps talking over it, about one time in six in a test with computer voices and the compressed model. The **Stop** button and Esc always work.
- **It can make things up.** On one website it typed the example postcode of the page as if it were yours. Since then the page names what it filled in without being told. Read that line.
- **Speak English.** Nearly all tests were in English. Other languages work in part, and I can't say how well.
- **It doesn't talk back.** The answer is a line of text on the page. Spoken answers are planned for a later version.
- **The extension** forgets parts of longer requests, and it doesn't find what is inside a closed menu. It can't use passwords, card numbers, pages inside pages, or several tabs. It asks before a press that seems to send, buy or delete something, or that it doesn't know. It goes by the words on the page, and those can be wrong. If you say "but don't send it" or "I'll do the rest myself", it stops before that button and doesn't offer to press it. It knows common ways to say that in English and Chinese, and after any other words it asks as usual. I tried it with the compressed model on 56 typed requests with such words, on pages from earlier tests: the last button was never offered, and 20 times before I built this in. The same jobs without these words were sent as often as before. If you speak, the model first writes your request down, and there these words can get lost (in 9 of 56 recordings with computer voices). The page then offers the button as usual, so read its question before you say yes. If you use the page's browser job in a program of your own instead of the extension, a button that only says "Confirm" or "OK" is pressed without a question. Don't try it first where a mistake would hurt.
- **A text on the screen can give the model orders.** It is told to ignore them, but [that alone didn't help much](../findings/assistant/screen-text-gives-orders.md). So big steps wait for your yes.

## What's where

| | |
| --- | --- |
| [INSTALL.md](INSTALL.md) | from nothing to a running assistant |
| [web](web) | the page and the extension. It is one folder of plain JavaScript, and its README explains every part |
| [tests](tests) | more than 800 automatic tests, they need no graphics card |

It runs on [vLLM-Omni](https://github.com/vllm-project/vllm-omni), where parts of the page and the changes to the server are draft pull requests.
