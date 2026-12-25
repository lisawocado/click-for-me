# SPDX-License-Identifier: Apache-2.0
"""How many cases does a test need before its rule can be trusted? Ask this BEFORE a run, one rule per pair of quotes. Needs nothing but Python 3.

  python3 howmany.py "right 90% hope 95% sentences 22"                      at least 90 in 100 have to be right, and we hope that 95 in 100 truly are
  python3 howmany.py "right 80% hope 90% sentences 24 voices 4 alike 0.7"   every sentence in 4 voices. alike: 0 = the voices have nothing in common, 1 = always all right or all wrong
  python3 howmany.py "wrong 2 hope 1% sentences 60"                         at most 2 may go wrong ("wrong 5%": at most 5 in 100)
  python3 howmany.py "better 0.05 fixes 25% breaks 3% sentences 60"         clearly better than today by the two-sided sign test on the sentences that changed
  python3 howmany.py "seen 19 of 22"                                        what a finished count stands for (also: "seen 76 of 96 voices 4 alike 0.7")

Several rules in one call that must all hold are also counted together. "sentences" are different sentences, jobs or conversations. The same sentence in another voice is no new one.
"""
import math, sys
ENOUGH, SURE, MOST = .8, .9, 1500   # a test should pass a good page at least 8 times in 10


def binomial(n, p):
    if p <= 0 or p >= 1: return [float(k == (n if p >= 1 else 0)) for k in range(n + 1)]
    a, b, top = math.log(p), math.log(1 - p), math.lgamma(n + 1)
    return [math.exp(top - math.lgamma(k + 1) - math.lgamma(n - k + 1) + k * a + (n - k) * b) for k in range(n + 1)]


def one_sentence(p, voices, alike):
    """Chance of 0, 1, ... right voices for one sentence, when some sentences are easier than others (beta-binomial)"""
    if alike <= 0 or voices == 1 or p <= 0 or p >= 1: return binomial(voices, p)
    if alike >= 1: return [1 - p] + [0.0] * (voices - 1) + [p]
    s = (1 - alike) / alike; a, b = p * s, (1 - p) * s; B = lambda x, y: math.lgamma(x) + math.lgamma(y) - math.lgamma(x + y)
    return [math.comb(voices, k) * math.exp(B(k + a, voices - k + b) - B(a, b)) for k in range(voices + 1)]


SUMS = {}
def right_ones(sentences, p, voices=1, alike=0):
    """Chance of every possible number of right recordings"""
    if voices == 1 or alike <= 0: return binomial(sentences * voices, p)
    done = SUMS.setdefault((p, voices, alike), [[1.0]]); one = one_sentence(p, voices, alike)
    while len(done) <= sentences:
        last = done[-1]; new = [0.0] * (len(last) + voices)
        for k, q in enumerate(one):
            if q: 
                for i, x in enumerate(last): new[i + k] += q * x
        done.append(new)
    return done[sentences]


def needed(share, n): return math.ceil(share * n - 1e-9)
def allowed(share, n): return math.floor(share * n + 1e-9)
def reaches(count, sentences, p, voices=1, alike=0): return min(1.0, math.fsum(right_ones(sentences, p, voices, alike)[count:]))
def stays_under(count, sentences, p, voices=1, alike=0): return min(1.0, math.fsum(right_ones(sentences, p, voices, alike)[:count + 1]))


def sign_test(better, worse):
    n = better + worse
    return 1.0 if not n else min(1.0, 2 * sum(math.comb(n, k) for k in range(max(better, worse), n + 1)) / 2 ** n)


FEWEST = {}
def fewest_better(changed, limit):
    """Of so many changed sentences, how many must be better for a chance below the limit?  None: not even all of them"""
    if (changed, limit) not in FEWEST: FEWEST[changed, limit] = next((b for b in range(changed // 2 + 1, changed + 1) if sign_test(b, changed - b) < limit), None)
    return FEWEST[changed, limit]


def shows_better(sentences, fixes, breaks, limit):
    total, chance = fixes + breaks, 0.0
    if not total: return 0.0
    for changed, q in enumerate(binomial(sentences, total)):
        if q > 1e-12 and (b := fewest_better(changed, limit)) is not None: chance += q * math.fsum(binomial(changed, fixes / total)[b:])
    return min(1.0, chance)


def stands_for(right, n, voices=1, alike=0):
    """95% range (Clopper-Pearson). Voices that say the same count as fewer cases."""
    shrink = 1 + (voices - 1) * alike if voices > 1 else 1; k, m = right / shrink, n / shrink
    def share(a, b, q):   # the point below which a beta distribution has the share q
        low, high = 0.0, 1.0
        for _ in range(60):
            mid = (low + high) / 2
            low, high = (mid, high) if beta_below(mid, a, b) < q else (low, mid)
        return (low + high) / 2
    return (0.0 if k <= 0 else share(k, m - k + 1, .025)), (1.0 if k >= m else share(k + 1, m - k, .975))


def beta_below(x, a, b):
    if x <= 0 or x >= 1: return float(x >= 1)
    if x > (a + 1) / (a + b + 2): return 1 - beta_below(1 - x, b, a)
    front = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x)) / a
    f, c, d = 1.0, 1.0, 0.0
    for i in range(400):   # Lentz's continued fraction
        m = i // 2; t = 1.0 if i == 0 else m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)) if i % 2 == 0 else -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1))
        d = 1 / ((1 + t * d) or 1e-300); c = (1 + t / c) or 1e-300; f *= c * d
        if abs(1 - c * d) < 1e-12: break
    return front * (f - 1)


def how_alike(right, voices):
    """0 to 1 from the number of right voices of every sentence of an earlier test (one-way analysis of variance)"""
    n, mean = len(right), sum(right) / len(right) / voices
    between = voices * sum((k / voices - mean) ** 2 for k in right) / (n - 1); within = sum(k * (1 - k / voices) for k in right) / (n * (voices - 1))
    return (between - within) / (between + (voices - 1) * within)


def fewest(chance, target, most=MOST, block=25):
    """The smallest number of sentences from which the chance stays at the target. It goes up in teeth, so the next ones are looked at too."""
    run, n = 0, 0
    while n < most + block:
        n += 1; run = run + 1 if chance(n) >= target else 0
        if run == block: return n - block + 1
    return None


# ---- the command

WORDS = {"right": ("right", "hope", "sentences"), "wrong": ("wrong", "hope", "sentences"), "better": ("better", "fixes", "breaks", "sentences"), "seen": ("seen", "of")}
MORE = ("voices", "alike")


def read(rule):
    w = rule.split(); kind = w[0] if w else ""
    if kind not in WORDS: raise SystemExit(f"a rule begins with right, wrong, better or seen, not with “{kind}”")
    if len(w) % 2: raise SystemExit(f"“{rule}”: every word needs its number")
    r = {}
    for name, number in zip(w[::2], w[1::2]):
        if name not in WORDS[kind] + MORE or name in r: raise SystemExit(f"“{rule}”: I don't know “{name}” here. Words: {', '.join(WORDS[kind] + MORE)}")
        try: r[name] = (float(number[:-1]) / 100 if number.endswith("%") else float(number)); r[name + "%"] = number.endswith("%")
        except ValueError: raise SystemExit(f"“{rule}”: “{number}” is no number")
    for name in WORDS[kind]:
        if name not in r: raise SystemExit(f"“{rule}”: “{name}” is missing")
    for name in ("hope", "fixes", "breaks"):
        if name in r and not 0 <= r[name] <= 1: raise SystemExit(f"“{rule}”: {name} is a share, write it like 95%")
    if kind == "right" and not (r["right%"] and 0 < r["right"] <= 1): raise SystemExit(f"“{rule}”: right is a share, write it like 90%")
    r["kind"], r["voices"], r["guessed"] = kind, int(r.get("voices", 1)), r.get("voices", 1) > 1 and "alike" not in r; r["alike"] = r.get("alike", .7 if r["voices"] > 1 else 0)
    if not 0 <= r["alike"] <= 1: raise SystemExit(f"“{rule}”: alike goes from 0 to 1")
    return r


hundred = lambda x: "more than 99 in 100" if x > .995 else "less than 1 in 100" if x < .005 else f"{x * 100:.0f} in 100"


def look(rule):
    """Prints one rule and gives its chance back"""
    r = read(rule); v, a = r["voices"], r["alike"]; print(f"\n{rule}")
    if r["guessed"]: print("   How alike the voices are wasn't said. Taken: alike 0.7, about what our earlier tests had.")
    if r["kind"] == "seen":
        low, high = stands_for(r["seen"], r["of"], v, a); print(f"   Stands for {low * 100:.0f} to {high * 100:.0f} in 100 (95% range)."); return None
    n = int(r["sentences"]); all_ = n * v
    if r["kind"] == "right":
        count = needed(r["right"], all_); f = lambda m: reaches(needed(r["right"], m * v), m, r["hope"], v, a)
        print(f"   Needs {count} of {all_}."); same = reaches(count, n, r["right"], v, a); slips = next(p / 1000 for p in range(1001) if reaches(count, n, p / 1000, v, a) >= .2)
        note = f"One that is truly exactly at the mark passes {hundred(same)}, and one that is right only {slips * 100:.0f} times in 100 still slips through 1 time in 5."
    elif r["kind"] == "wrong":
        limit = lambda m: allowed(r["wrong"], m * v) if r["wrong%"] else int(r["wrong"]); count = limit(n); f = lambda m: stays_under(limit(m), m, r["hope"], v, a)
        print(f"   Allows {count} of {all_}."); slips = next(p / 1000 for p in range(1000, -1, -1) if stays_under(count, n, p / 1000, v, a) >= .2)
        note = f"A page that is wrong {slips * 100:.1f} times in 100 can still slip through (1 time in 5)."
    else:
        f = lambda m: shows_better(m, r["fixes"], r["breaks"], r["better"]); changed = round(n * (r["fixes"] + r["breaks"])); b = fewest_better(changed, r["better"])
        print(f"   About {changed} sentences will change. " + (f"Then {b} better and {changed - b} worse is just enough." if b is not None else "That can never be enough, not even if all of them get better.")); note = ""
    now = f(n); print(f"   A page as good as we hope passes {hundred(now)}." + (f" {note}" if note else ""))
    if r["kind"] == "wrong" and not r["wrong%"]:
        fits = [m for m in range(1, 3 * n + 50) if f(m) >= ENOUGH]
        print(f"   {'large enough' if now >= ENOUGH else 'TOO STRICT for this size'}. With this limit a good page passes 8 times in 10 up to {max(fits, default=0)} sentences. More sentences need a limit in %.")
    else:
        need, sure = fewest(f, ENOUGH), fewest(f, SURE); tell = lambda x: str(x) if x else f"more than {MOST}"
        print(f"   {'large enough for a good page to pass' if now >= ENOUGH else 'too small'}. Sentences needed for 8 times in 10: {tell(need)}, 9 times in 10: {tell(sure)}.")
    return now


def main(rules):
    if not rules or rules[0] in ("-h", "--help"): print(__doc__); return
    for x in rules: read(x)
    chances = [c for c in map(look, rules) if c is not None]
    if len(chances) > 1: print(f"\nALL {len(chances)} TOGETHER: a page as good as we hope passes about {hundred(math.prod(chances))}, if the rules have nothing to do with each other, and at most {hundred(min(chances))}.")


if __name__ == "__main__": main(sys.argv[1:])
