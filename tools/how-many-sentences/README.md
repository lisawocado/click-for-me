# How many sentences does a test need?

Two small calculators for tests of a page, a prompt or a model. They need nothing but Python 3.

## Before a run: is the test large enough?

Say what you hope for, and it tells you how often a version that good would pass your rule.

```
$ python3 howmany.py "better 0.05 fixes 25% breaks 5% sentences 60"

better 0.05 fixes 25% breaks 5% sentences 60
   About 18 sentences will change. Then 14 better and 4 worse is just enough.
   A page as good as we hope passes 80 in 100.
   too small. Sentences needed for 8 times in 10: 61, 9 times in 10: 78.
```

## After a run: what does a count stand for?

```
$ python3 howmany.py "seen 19 of 22"

seen 19 of 22
   Stands for 65 to 97 in 100 (95% range).
```

If your mark lies inside that range, the answer is "not settled", for a pass as for a miss.

## When a change helps with one thing and hurts another

Give every kind of mistake its cost, before the run. Then:

```
$ python3 weigh.py "stops cost 3 sentences 156 better 30 worse 0" "others cost 1 sentences 234 better 0 worse 6"
```

It adds up the points, says how often luck does that, and from which share of such sentences the change pays.

## More

- `python3 howmany.py` and `python3 weigh.py` without anything behind them explain all words they know.
- [CHOOSING-MARKS.md](CHOOSING-MARKS.md): how to choose a pass mark, on half a page.
- [WEIGHING.md](WEIGHING.md): how to weigh a gain against a harm, on one page.
- `python3 -m unittest test_howmany test_weigh` runs the tests.
- Where this comes from: [how-large-tests-must-be.md](../../findings/test-bench/how-large-tests-must-be.md) and [gains-against-harms.md](../../findings/test-bench/gains-against-harms.md).
