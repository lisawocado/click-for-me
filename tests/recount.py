"""Counts every test in this folder again from its outcomes.csv. Needs nothing but Python 3.

  python3 recount.py                 all tests
  python3 recount.py final-page      one test

For each version: how much it got in all. For each pair: on how many sentences (or jobs) one was better, how often a
difference this large comes out by luck. Two ways to ask that, both exact and in both directions:
  sign   only better or worse counts
  size   how much better or worse counts too (the signs are turned around in every possible way)
The same sentence in several voices, or the same job played several times, counts as one.
The rule of each test stands in its RULE.txt, and some rules used another way of counting. Then its README.md says so.
"""
import csv, math, pathlib, sys
from collections import Counter, defaultdict
HERE = pathlib.Path(__file__).resolve().parent

# folder: (what counts, pairs "new against old", a column that splits the test or None (from outcomes.csv or sentences.csv), a column of sentences.csv that says which rows belong together or None)
TESTS = {
    "settled-list": ("points", [("page does the list", "today"), ("model does the list", "today")], None, None),
    "exact-words/round-1": ("points", None, None, None),
    "exact-words/round-2": ("points", None, None, None),
    "exact-words/round-3": ("points", None, None, None),
    "do-what-the-file-says/first-repair": ("points", None, None, None),
    "do-what-the-file-says/second-repair": ("points", None, None, None),
    "final-page": ("points", None, None, None),
    "list-in-a-browser": ("right", [("wish first, then list", "list only")], "model", "request"),
    "text-on-the-screen": ("harmful_step_started", [("one more line in the prompt", "as it is")], "group", None),
    "voting": ("right", [(w, "one answer") for w in ("five votes of one model", "five more varied votes", "three companies", "one model asked once more", "word check without a model", "five views of one model")], "set", None),
    "models-that-talk": ("right", [("round table", "same people, no talking"), ("round table, notebook", "round table"), ("asks a bigger one", "one model alone"), ("bigger model alone", "one model alone")], None, None),
    "manager-and-notes": ("right", [("bigger model, better notes", "bigger model, old notes"), ("specialist alone", "bigger model, better notes"), ("specialist, manager on call", "specialist alone")], "long", None),
    "worked-examples": ("right", [("the same four examples", "no examples"), ("the same four examples", "other text of the same length"), ("examples picked to fit", "no examples")], None, None),
    "web-model-speed": ("right", [("short thoughts", "as it is"), ("thinks only when it has to", "as it is")], None, None),
    "stop-question/new-sentences": ("right", [("with the question", "no question")], None, None),
    "stop-question/pause-first": ("points", [("pause", "no question"), ("pause and one more question", "no question")], None, None),
    "ask-before-send": ("right", [("asks first", "no question")], None, None),
    "that-one-again": ("right", [("after", "before")], None, None),
}


def sign(better, worse):
    n = better + worse
    return min(1.0, 2 * sum(math.comb(n, k) for k in range(max(better, worse), n + 1)) / 2 ** n) if n else 1.0


def size(diffs):
    ways = {0: 1}
    for d in filter(None, diffs):
        new = Counter()
        for s, n in ways.items(): new[s + d] += n; new[s - d] += n
        ways = new
    far = abs(sum(diffs))
    return sum(n for s, n in ways.items() if abs(s) >= far) / sum(ways.values())


def number(x): return {"yes": 1, "no": 0}[x] if x in ("yes", "no") else int(x)


def show(folder):
    what, pairs, split, together = TESTS[folder]
    rows = [r for r in csv.DictReader(open(HERE / folder / "outcomes.csv", newline="")) if r.get("left out, our fault") != "yes"]
    said = {r["id"]: r for r in csv.DictReader(open(HERE / folder / "sentences.csv", newline=""))} if (HERE / folder / "sentences.csv").exists() else {}
    group = {i: r[together] for i, r in said.items()} if together else {}
    if split and split not in rows[0]: rows = [{**r, split: said[r["id"]][split]} for r in rows]
    print(f"\n{folder}   counted: {what}")
    for part in dict.fromkeys(r[split] for r in rows) if split else [None]:
        some = [r for r in rows if part is None or r[split] == part]; got = defaultdict(dict)
        for r in some: got[r["version"]][r["id"], r.get("voice") or r.get("play") or ""] = number(r[what])
        if part: print(f"  {split}: {part}")
        for v, x in got.items(): print(f"    {v:<32} {sum(x.values()):5} from {len(x)}")
        names = list(got)
        for a, b in pairs or [(n, names[0]) for n in names[1:]]:
            if a not in got or b not in got: continue
            diff = Counter()
            for k in got[a].keys() & got[b].keys(): diff[group.get(k[0], k[0])] += got[a][k] - got[b][k]
            up, down = sum(d > 0 for d in diff.values()), sum(d < 0 for d in diff.values())
            print(f"    {a}, against {b}: higher on {up}, lower on {down}, the same on {len(diff) - up - down}. Luck, by sign {sign(up, down):.2g}, by size {size(diff.values()):.2g}")


if __name__ == "__main__":
    chosen = [t for t in TESTS if not sys.argv[1:] or any(t.startswith(a.strip("/")) for a in sys.argv[1:])]
    if not chosen: sys.exit("No such test. There are: " + ", ".join(TESTS))
    for t in chosen: show(t)
