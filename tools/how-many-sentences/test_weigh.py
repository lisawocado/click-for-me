# SPDX-License-Identifier: Apache-2.0
"""python3 -m unittest test_weigh   (nothing but Python's standard library)"""
import subprocess, sys, unittest
import howmany as h, weigh as w

STOPS = ["stops cost 3 sentences 156 better 30 worse 0", "others cost 1 sentences 234 better 0 worse 6"]


def told(*rules): return subprocess.run([sys.executable, "weigh.py", *rules], capture_output=True, text=True)


class Chance(unittest.TestCase):
    def test_with_one_kind_it_is_the_sign_test_whatever_the_cost(self):
        for cost in (1, 2, 3): self.assertAlmostEqual(w.chance([(cost, 14, 3)]), h.sign_test(14, 3), 12)

    def test_two_costs_by_hand(self):
        self.assertEqual(w.chance([(3, 1, 0), (1, 0, 1)]), 1.0)        # sums 4, 2, -2, -4: all at least 2 away from 0
        self.assertEqual(w.chance([(3, 2, 0), (1, 0, 1)]), 0.5)        # seen 5. Of the 8 sums 7 5 1 -1 1 -1 -5 -7 half are that far out

    def test_nothing_changed(self): self.assertEqual(w.chance([(3, 0, 0)]), 1.0)


class Pays(unittest.TestCase):
    def test_the_stop_question(self):      # by hand: 90 points in 156 stops, 6 in 234 others. 0.02564 / (0.57692 + 0.02564) = 0.0426, 1 in 23.5
        r = [w.read(x) for x in STOPS]
        self.assertEqual(w.saved(r), 84); self.assertAlmostEqual(w.at_least(r), .04255, 4); self.assertLess(w.chance([(x["cost"], x["better"], x["worse"]) for x in r]), 1e-6)

    def test_no_harm_always_pays(self): self.assertEqual(w.at_least([w.read(STOPS[0])]), 0)
    def test_no_gain_never_pays(self): self.assertIsNone(w.at_least([w.read(STOPS[1])]))

    def test_the_command_says_it(self):
        said = told(*STOPS).stdout
        for words in ("84 points fewer", "CLEARLY BETTER", "1 sentence in 23"): self.assertIn(words, said)


class Never(unittest.TestCase):
    def test_what_cannot_be_undone_beats_any_gain(self):
        said = told("clicks cost 2 sentences 100 better 60 worse 0", "sent cost never sentences 100 better 0 worse 1").stdout
        self.assertIn("NOT TRADED", said); self.assertNotIn("CLEARLY BETTER", said)

    def test_fewer_of_them_is_fine(self):
        self.assertIn("CLEARLY BETTER", told("clicks cost 2 sentences 100 better 60 worse 0", "sent cost never sentences 100 better 3 worse 1").stdout)


class Safer(unittest.TestCase):
    """The gain itself is fewer mistakes that can't be undone, the price is a few points"""
    AFTER = ["wanted cost 1 sentences 80 better 0 worse 4", "early cost never sentences 80 better 24 worse 0"]
    BEFORE = ["wanted cost 1 sentences 80 fixes 0% breaks 5%", "early cost never sentences 80 fixes 30% breaks 0%"]

    def test_after_a_run_it_names_the_price(self):
        said = told(*self.AFTER).stdout
        for words in ("CLEARLY SAFER", "4 points", "5 in 100", "the plan"): self.assertIn(words, said)
        for words in ("NOT SETTLED", "no gain"): self.assertNotIn(words, said)

    def test_a_few_fewer_are_not_clearly_safer(self): self.assertNotIn("CLEARLY SAFER", told(self.AFTER[0], "early cost never sentences 80 better 3 worse 1").stdout)
    def test_without_a_price(self): self.assertIn("costs nothing", told("wanted cost 1 sentences 80 better 2 worse 2", self.AFTER[1]).stdout)
    def test_clearly_worse_in_points_is_still_said(self): self.assertRegex(told("wanted cost 1 sentences 80 better 0 worse 20", self.AFTER[1]).stdout, r"(?s)CLEARLY SAFER.*20 points.*25 in 100")
    def test_before_a_run_the_grave_mistake_has_to_drop(self): self.assertAlmostEqual(w.passes([w.read(x) for x in self.BEFORE]), h.shows_better(80, .3, 0, .05), delta=.03)
    def test_the_plan_says_what_it_costs(self):
        said = told(*self.BEFORE).stdout
        for words in ("can't be undone", "4 points", "the most"): self.assertIn(words, said)


class Before(unittest.TestCase):
    def test_a_page_that_changes_nothing_for_the_better_rarely_passes(self):
        self.assertLess(w.passes([w.read("a cost 3 sentences 60 fixes 10% breaks 10%"), w.read("b cost 1 sentences 60 fixes 5% breaks 5%")]), .045)

    def test_with_one_kind_it_agrees_with_howmany(self):
        self.assertAlmostEqual(w.passes([w.read("a cost 2 sentences 60 fixes 25% breaks 5%")]), h.shows_better(60, .25, .05, .05), delta=.03)

    def test_a_slip_that_cannot_be_undone_fails_a_try(self):
        self.assertAlmostEqual(w.passes([w.read("a cost 3 sentences 200 fixes 50% breaks 0%"), w.read("sent cost never sentences 50 fixes 0% breaks 2%")]), .98 ** 50, delta=.03)

    def test_the_command_says_how_often(self): self.assertRegex(told("stops cost 3 sentences 156 fixes 19% breaks 0%", "others cost 1 sentences 234 fixes 0% breaks 3%").stdout, r"passes .* 100")


class Reading(unittest.TestCase):
    def test_mistakes_are_named(self):
        for wrong, words in (("stops sentences 10 better 1 worse 0", "cost"), ("stops cost 3 sentences 10 better 1", "worse"), ("stops cost 3 sentences 10 better 9 worse 4", "more than"),
                             ("stops cost x sentences 10 better 1 worse 0", "no number"), ("stops cost 0 sentences 10 better 1 worse 0", "above 0"), ("stops cost 1 sentences 10 fixes 80% breaks 30%", "more than"), ("stops cost 1 sentences 10 colour 3", "colour")):
            r = told(wrong); self.assertNotEqual(r.returncode, 0, wrong); self.assertIn(words, r.stderr, wrong)

    def test_a_plan_and_a_result_do_not_mix(self): self.assertNotEqual(told(STOPS[0], "others cost 1 sentences 234 fixes 0% breaks 3%").returncode, 0)


if __name__ == "__main__": unittest.main()
