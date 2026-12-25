# SPDX-License-Identifier: Apache-2.0
"""Does a gain outweigh a harm? One pair of quotes per kind of sentence. Needs howmany.py beside it and nothing but Python 3. The rule is in WEIGHING.md.

  after a run    python3 weigh.py "stops cost 3 sentences 156 better 30 worse 0" "others cost 1 sentences 234 better 0 worse 6"
  before a run   python3 weigh.py "stops cost 3 sentences 156 fixes 19% breaks 0%" "others cost 1 sentences 234 fixes 0% breaks 3%"

cost: what ONE mistake costs the person: 1 say it again, 2 put something right, 3 it went on or told you something untrue. "cost never": it can't be undone. That is never paid for with points. A version that has clearly fewer of those may cost points, as many as the plan allows.
better, worse: sentences that only the new or only today's page got right. fixes, breaks: what you hope for. "sentences" are different sentences, the same one in another voice is no new one.
"""
import random, sys
import howmany as h
LIMIT, TRIES = .05, 2000


def read(rule):
    w = rule.split(); r = {"name": w[0] if w else ""}
    if len(w) % 2 == 0: raise SystemExit(f"“{rule}”: a name, then pairs of a word and its number")
    for name, number in zip(w[1::2], w[2::2]):
        if name not in ("cost", "sentences", "better", "worse", "fixes", "breaks"): raise SystemExit(f"“{rule}”: I don't know “{name}”")
        try: r[name] = None if (name, number) == ("cost", "never") else float(number[:-1]) / 100 if number.endswith("%") else int(number)
        except ValueError: raise SystemExit(f"“{rule}”: “{number}” is no number")
    r["plan"] = "fixes" in r or "breaks" in r; up, down = ("fixes", "breaks") if r["plan"] else ("better", "worse")
    for name in ("cost", "sentences", up, down):
        if name not in r: raise SystemExit(f"“{rule}”: “{name}” is missing")
    if r["cost"] is not None and r["cost"] <= 0: raise SystemExit(f"“{rule}”: a cost is above 0, or the word never")
    if r[up] + r[down] > (1 if r["plan"] else r["sentences"]): raise SystemExit(f"“{rule}”: {up} and {down} are more than there are sentences")
    r["up"], r["down"] = (r[up], r[down]) if r["plan"] else (r[up] / r["sentences"], r[down] / r["sentences"]); return r


def chance(changes):
    """How often luck alone moves the points at least this far: every changed sentence could as well have gone the other way. [(cost, better, worse), ...]"""
    sums = {0: 1.0}
    for cost, better, worse in changes:
        new = {}
        for k, q in enumerate(h.binomial(better + worse, .5)):
            for s, x in sums.items(): new[t] = new.get(t := s + cost * (2 * k - better - worse), 0) + q * x
        sums = new
    seen = abs(sum(cost * (better - worse) for cost, better, worse in changes))
    return min(1.0, sum(q for s, q in sums.items() if abs(s) >= seen))


def counted(kinds): return [r for r in kinds if r["cost"] is not None]
def saved(kinds): return sum(r["cost"] * (r["better"] - r["worse"]) for r in counted(kinds))


def at_least(kinds):
    """The share of sentences that have to be of the kinds that gain, or the harm costs more. 0: there is no harm. None: there is no gain"""
    side = lambda sign: [(r["sentences"], r["cost"] * abs(r["up"] - r["down"])) for r in counted(kinds) if (r["up"] - r["down"]) * sign > 0]
    each = lambda s: sum(n * x for n, x in s) / sum(n for n, _ in s) if s else 0
    gain, harm = each(side(1)), each(side(-1))
    return None if not gain else harm / (gain + harm)


def grave(kinds): return [r for r in kinds if r["cost"] is None]
def price(kinds, points): n = sum(r["sentences"] for r in counted(kinds)); return f"{points:.0f} points in {n} sentences, that is {100 * points / n:.0f} in 100"


def passes(kinds, limit=LIMIT, tries=TRIES):
    """How often a page as good as you hope gets clearly fewer points, with nothing more of what can't be undone. If fewer of those is what you hope for, that is what has to drop clearly"""
    safety = sum(r["up"] - r["down"] for r in grave(kinds)) > 0
    dice, known, good = random.Random(1), {}, 0
    def draw(r):
        x = [dice.random() for _ in range(r["sentences"])]; return sum(y < r["up"] for y in x), sum(r["up"] <= y < r["up"] + r["down"] for y in x)
    for _ in range(tries):
        got = [(r["cost"], *draw(r)) for r in kinds]
        if any(cost is None and worse > better for cost, better, worse in got): continue
        points = tuple((1, b, w) for c, b, w in got if c is None) if safety else tuple(x for x in got if x[0] is not None)
        if points not in known: known[points] = sum(c * (b - w) for c, b, w in points) > 0 and chance(points) < limit
        good += known[points]
    return good / tries


def main(rules):
    if not rules or rules[0] in ("-h", "--help"): raise SystemExit(__doc__)
    kinds = [read(r) for r in rules]
    if len({r["plan"] for r in kinds}) > 1: raise SystemExit("either better and worse (after a run) or fixes and breaks (before it), not both")
    if not counted(kinds): raise SystemExit("at least one kind needs a cost in points")
    share = at_least(kinds); pays = "There is no gain to weigh." if share is None else "No kind of sentence gets worse on the whole." if not share else f"It pays if at least 1 sentence in {int(1 / share)} is of a kind that gains. Ask how often that is in real use."
    if kinds[0]["plan"]:
        p = passes(kinds); print(f"A page this good passes {h.hundred(p)} times ({TRIES} pretended runs)." + ("" if p >= h.ENOUGH else f" Too few: aim for {h.ENOUGH * 100:.0f}. Take more sentences of the kinds that gain.")); 
        if sum(r["up"] - r["down"] for r in grave(kinds)) > 0:
            cost = -sum(r["cost"] * r["sentences"] * (r["up"] - r["down"]) for r in counted(kinds)); print("Here the gain is fewer mistakes that can't be undone, so that is what has to drop clearly. " + (f"Expected price: {price(kinds, cost)}. Write down the most you accept, before the run." if cost > 0 else "It costs nothing."))
        else: print(pays)
        return
    for r in kinds:
        alone = f"by itself luck does this {h.hundred(chance([(1, r['better'], r['worse'])]))} times"
        print(f"{r['name']}, {r['sentences']} sentences: {r['better']} better, {r['worse']} worse, " + ("can't be undone, no points" if r["cost"] is None else f"{r['cost']} each: {abs(r['cost'] * (r['better'] - r['worse']))} points {'fewer' if r['better'] >= r['worse'] else 'more'}") + f"   ({alone})")
    points, p = saved(kinds), chance([(r["cost"], r["better"], r["worse"]) for r in counted(kinds)])
    print(f"\nTogether {abs(points)} points {'fewer' if points >= 0 else 'more'}, luck does this {h.hundred(p)} times.")
    if bad := [r["name"] for r in kinds if r["cost"] is None and r["worse"] > r["better"]]: print(f"NOT TRADED: more of what can't be undone ({', '.join(bad)}). The page itself has to make that impossible first."); return
    if grave(kinds) and sum(r["better"] - r["worse"] for r in grave(kinds)) > 0 and chance([(1, r["better"], r["worse"]) for r in grave(kinds)]) < LIMIT:
        print("CLEARLY SAFER: fewer mistakes that can't be undone. " + (f"The price: {price(kinds, -points)}. It goes in if that is no more than the plan allowed." if points < 0 else "It costs nothing."))
        if points <= 0 or p >= LIMIT: return
    print("CLEARLY BETTER" if points > 0 and p < LIMIT else "CLEARLY WORSE" if points < 0 and p < LIMIT else "NOT SETTLED"); print(pays)


if __name__ == "__main__": main(sys.argv[1:])
