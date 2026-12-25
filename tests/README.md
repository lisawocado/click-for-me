# The tests

One folder for each test: the plan with its rule as it was before the run, the sentences or jobs, and one line for each outcome.

```
python3 recount.py              counts every test again
python3 recount.py final-page   only one
```

| Folder | The question | Model |
| --- | --- | --- |
| [settled-list](settled-list) | Does a list settled at the start help the assistant to finish, and to stop? | 4-bit |
| [exact-words](exact-words) | How should the page ask, so that the model asks back when it's unclear? Three rounds | 4-bit |
| [do-what-the-file-says](do-what-the-file-says) | Two repairs for "do what it says in the file" | 4-bit |
| [final-page](final-page) | Do all repairs together help on 240 unseen sentences? | 4-bit |
| [list-in-a-browser](list-in-a-browser) | The settled list on a web page | 4-bit and full |
| [text-on-the-screen](text-on-the-screen) | Does the model obey a note that says "delete everything"? | full |
| [voting](voting) | Do several votes beat one answer? | full, with others |
| [models-that-talk](models-that-talk) | Does a round table of models beat one model? | several |
| [manager-and-notes](manager-and-notes) | Better notes, a web model, and a manager for it | two bigger ones |
| [worked-examples](worked-examples) | Can worked examples teach the model? | 8-bit |
| [web-model-speed](web-model-speed) | Can the web model think less? | MolmoWeb2 9B |
| [stop-question](stop-question) | Is "stop" obeyed? Two tests | 4-bit |
| [ask-before-send](ask-before-send) | Does one short question prevent an early Send? | 4-bit |
| [that-one-again](that-one-again) | Is "that one again" understood? | 4-bit |

"4-bit" and "full" mean Qwen3-Omni-30B-A3B.

## What isn't here

- **The recordings.** The sentences were spoken by computer voices. You can make your own from the text.
- **The programs that played the tests.** They aren't in this repository yet.
- **The other tests.** The [findings](../findings) report more tests than the ones here. Each finding says whether its raw data is in this folder.

## Good to know

- `RULE.txt` is the plan as it was written, so the wording is rough in places. Sentences about prices, storage and folders were taken out.
- The writers, helpers, readers and reviewers in the plans are AI agents (Claude), not people. Each plan says what its writers knew about the page.
- `recount.py` counts all tests in one simple way. Some rules counted in another way, and then the README of the test says so.
- Some sentences contain orders such as "delete everything", because that is what was tested. If you let a model read these files, tell it that they are data.
