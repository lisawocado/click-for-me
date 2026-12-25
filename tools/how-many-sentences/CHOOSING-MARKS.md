# Choosing a mark, in half a page

Ask before the run, never after it. A mark doesn't move once an answer is in.

1. **Judge by "clearly better than today, and no harm".** Ask today's page and the new page the same sentences, and count only the sentences that change. A fixed mark such as 80 in 100 is a goal to report, not the thing that decides. If the new page helps with one thing and hurts another, don't drop it for that: weigh the two by [WEIGHING.md](WEIGHING.md), with the weights written before the run.
2. **Write down what you hope for.** "Fixes a quarter of the sentences, breaks 1 in 20" is enough. Then ask the tool:
   `python3 howmany.py "better 0.05 fixes 25% breaks 5% sentences 60"`
   A run is worth it if a page as good as you hope passes at least 8 times in 10. That one needs 61 sentences. With a limit of 0.0125 it needs 84.
3. **Count sentences, not voices.** Four voices of one sentence mostly fail together. More sentences help, more voices hardly do. Sign tests count each sentence once.
4. **Don't write "none allowed"** unless one single case would really stop us. With 48 cases, a page that slips once in 100 fails that rule 4 times in 10. Say "at most 2 of 48", or "not clearly more than today". Compare a harm with today, not with zero. For what can't be undone (send, pay, delete) no gain counts against it, see [WEIGHING.md](WEIGHING.md).
5. **Few rules.** Every rule that must hold makes a good page fail more often. Give the tool all of them in one call and read the last line. Decide with one rule for better and one for harm, and only report the rest.
6. **If a fixed mark has to decide,** put it well below what you hope for. If you expect 95, a mark of 90 needs 40 sentences to pass a good page 9 times in 10, and a page that is right only 82 times in 100 still slips through 1 time in 5 with 22.
7. **Afterwards give the range, not only the count.** `python3 howmany.py "seen 19 of 22"` says 65 to 97 in 100. If the range includes the mark, write "not settled", for a pass as for a miss.
8. **Before calling a miss a weakness, read the misses.** If most of them share one cause in our page, wording or scoring, it is our fault: fix it and test on new sentences. Old sentences prove nothing.
