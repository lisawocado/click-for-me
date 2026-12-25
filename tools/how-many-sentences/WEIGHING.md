# Weighing a gain against a harm, on one page

For tests where a new version helps with one thing and hurts another. Written down **before** the run, never after it.

**1. First try to keep the gain without the harm.** Read the harmed cases. If most share one cause, repair that first, for free. *Why: with the mouse position it worked, and then there is nothing to weigh.*

**2. Give every kind of mistake its cost to the person.**

| Points | What happens to the person | Examples |
|---|---|---|
| 1 | Says it again, or answers a needless question | A wrong pause, a request not done |
| 2 | Sees it and puts it right | A wrong click, a wrong or empty field |
| 3 | It went on although they said "stop", or they may not notice | A missed stop, an untrue "done" |
| **never** | Can't be undone | Send, pay, delete, the same order twice |

*Why these: they are in the same order as the scale agreed for the browser test, which stays as it is. Another cost is fine if the reason stands in the plan before the run.*

**3. Add up the points of today's version and the new one on the same new sentences.** The new one wins if it has fewer points and luck does that less than 5 times in 100, counted by sentence, not by voice. *Why: one total can't be broken by a single unlucky case, as one of our rules was by one session of 42.*

**4. "Never" isn't in the total.** The new version may not do it more often than today, whatever it gains. The page itself has to make it impossible, for example because a person presses. *Why: a test that is wrongly failed costs us another test, a wrong payment costs the person.*
The other way round it counts: if the gain itself is **fewer** of these, the new version goes in when they clearly drop and the price stays within a limit written in the plan, for example 10 points in 100 other sentences. *Why: a check that stops wrong Sends always holds back a few right ones, and saying it again is cheap. The limit keeps us from taking a check that is always in the way.*

**5. Compare the harm with today, not with zero.** *Why: the order form fix cut empty fields from 18 to 7 and still failed, because the limit was 3.*

**6. Say how often each kind comes up in real use.** A test holds far more stops and traps than a normal day. If nobody knows, give the point where it turns: "pays if at least 1 in 23 is a stop". Show every kind of mistake by itself too.

**7. Nobody pays for somebody else's gain.** Look at each language and at each kind of voice alone. If one is clearly worse off, repair it or leave the change off there. The same goes for the small and the full model: if only one gains, make it a switch.

**8. An old result stays what it was.** Weights chosen after a result only tell us what to test next.

**The tool** ([weigh.py](weigh.py), needs howmany.py beside it):
- Before a run, how often would a version this good pass? Aim for 80 in 100.
  `python3 weigh.py "stops cost 3 sentences 60 fixes 19% breaks 1%" "others cost 1 sentences 90 fixes 0% breaks 3%"`
- After a run, points, luck and turning point:
  `python3 weigh.py "stops cost 3 sentences 156 better 30 worse 0" "others cost 1 sentences 234 better 0 worse 6"`
