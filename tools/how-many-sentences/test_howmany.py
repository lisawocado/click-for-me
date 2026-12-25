# SPDX-License-Identifier: Apache-2.0
"""python3 -m unittest test_howmany   (nothing but Python's standard library)"""
import subprocess, sys, unittest
import howmany as h


class Range(unittest.TestCase):
    def test_19_of_22_stands_for_65_to_97(self):
        low, high = h.stands_for(19, 22)
        self.assertAlmostEqual(low, .651, 3); self.assertAlmostEqual(high, .971, 3)

    def test_none_wrong_of_48_can_still_be_7_in_100(self):
        low, high = h.stands_for(0, 48)
        self.assertEqual(low, 0); self.assertAlmostEqual(high, .074, 3)

    def test_voices_that_always_agree_count_as_one_sentence(self):
        self.assertEqual(h.stands_for(76, 96, voices=4, alike=1), h.stands_for(19, 24))


class Mark(unittest.TestCase):
    def test_a_page_that_is_truly_90_right_misses_20_of_22_in_38_of_100(self):
        self.assertAlmostEqual(h.reaches(20, 22, .9), 1 - .37996, 4)

    def test_voices_that_always_agree_give_the_chance_of_the_sentences(self):
        self.assertAlmostEqual(h.reaches(77, 24, .9, voices=4, alike=1), h.reaches(20, 24, .9), 9)

    def test_unrelated_voices_count_one_by_one(self):
        self.assertAlmostEqual(h.reaches(77, 24, .85, voices=4, alike=0), h.reaches(77, 96, .85), 9)

    def test_at_most_none_allowed(self):
        self.assertAlmostEqual(h.stays_under(0, 48, .02), .98 ** 48, 9)

    def test_needed_right_is_rounded_up(self):
        self.assertEqual(h.needed(.9, 22), 20); self.assertEqual(h.needed(.8, 96), 77); self.assertEqual(h.needed(.9, 40), 36)

    def test_allowed_wrong_is_rounded_down(self):
        self.assertEqual(h.allowed(.05, 253), 12); self.assertEqual(h.allowed(.05, 60), 3)


class Better(unittest.TestCase):
    def test_sign_test(self):
        self.assertAlmostEqual(h.sign_test(14, 3), .012726, 6); self.assertAlmostEqual(h.sign_test(15, 2), .002350, 6)
        self.assertEqual(h.sign_test(0, 0), 1)

    def test_of_17_changed_15_have_to_be_better_below_0_0125(self):
        self.assertEqual(h.fewest_better(17, .0125), 15); self.assertEqual(h.fewest_better(17, .05), 13); self.assertIsNone(h.fewest_better(5, .05))

    def test_no_effect_passes_less_often_than_the_limit(self):
        self.assertLess(h.shows_better(60, .15, .15, .05), .025)

    def test_chance_by_hand_with_6_sentences(self):   # only 6 better and none worse is below 0.05
        self.assertAlmostEqual(h.shows_better(6, .5, .1, .05), .5 ** 6, 9)


class HowMany(unittest.TestCase):
    def test_the_number_found_keeps_the_chance_and_one_block_less_does_not(self):
        chance = lambda n: h.reaches(h.needed(.9, n), n, .95)
        n = h.fewest(chance, .8)
        self.assertTrue(all(chance(m) >= .8 for m in range(n, n + 25))); self.assertLess(chance(n - 1), .8)

    def test_gives_up_when_the_hope_is_no_better_than_the_mark(self):
        self.assertIsNone(h.fewest(lambda n: h.reaches(h.needed(.9, n), n, .9), .8, most=300))


class Alike(unittest.TestCase):
    def test_from_right_voices_per_sentence(self):   # the 96 jobs of the list test on the small card, 24 requests in 4 voices
        self.assertAlmostEqual(h.how_alike([0, 0, 1, 1, 1, 2, 3] + [4] * 17, 4), .674, 3)


def say(*rules): return subprocess.run([sys.executable, "howmany.py", *rules], capture_output=True, text=True)


class Command(unittest.TestCase):
    def test_a_mark(self):
        out = say("right 90% hope 92% sentences 22").stdout
        self.assertIn("20 of 22", out); self.assertIn("too small", out)

    def test_a_mark_names_the_poor_page_that_slips_through(self):   # 20 of 22 or more happens 1 time in 5 at 81.5% (scipy: binom.sf(19, 22, .8154) = .2)
        self.assertIn("right only 82 times in 100", say("right 90% hope 95% sentences 22").stdout)

    def test_a_large_enough_mark(self):
        self.assertIn("large enough", say("right 80% hope 95% sentences 60").stdout)

    def test_at_most(self):
        self.assertIn("2 of 60", say("wrong 2 hope 1% sentences 60").stdout)

    def test_none_allowed_says_what_can_slip_through(self):
        self.assertIn("slip", say("wrong 0 hope 1% sentences 24").stdout)

    def test_better(self):
        self.assertIn("large enough", say("better 0.05 fixes 25% breaks 3% sentences 60").stdout)

    def test_all_rules_together_are_harder_than_each_one(self):
        out = say("right 90% hope 95% sentences 60", "wrong 2 hope 1% sentences 60").stdout
        self.assertIn("ALL 2 TOGETHER", out)

    def test_seen_names_the_range(self):
        self.assertIn("65 to 97 in 100", say("seen 19 of 22").stdout)

    def test_voices_need_to_say_how_alike(self):
        out = say("right 80% hope 90% sentences 24 voices 4").stdout
        self.assertIn("alike 0.7", out)

    def test_a_word_it_does_not_know_ends_it(self):
        r = say("right 90% hoping 95% sentences 22"); self.assertNotEqual(r.returncode, 0); self.assertIn("hoping", r.stderr)

    def test_a_missing_word_ends_it(self):
        r = say("right 90% sentences 22"); self.assertNotEqual(r.returncode, 0); self.assertIn("hope", r.stderr)


if __name__ == "__main__": unittest.main()
