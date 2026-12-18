import unittest
from processing.parsing.qcm_parser import parse_qcm_pages


class TestQcmParser(unittest.TestCase):
    def test_parses_questions_options_and_explicit_answer_key(self) -> None:
        pages = [
            (
                1,
                """
                1. What is the derivative of $f(x) = x^3$?
                A. $3x^2$
                B. $x^2$
                C. $3x$
                D. $x^4 / 4$

                2. True or False: Every continuous function is differentiable.
                """,
            ),
            (
                2,
                """
                3. Select all prime numbers:
                A. 2
                B. 3
                C. 4
                D. 5
                Answer: A, B, D

                Answer Key:
                1. A
                """,
            ),
        ]

        questions = parse_qcm_pages(pages)
        self.assertEqual(len(questions), 3)

        q1, q2, q3 = questions
        self.assertEqual(q1.question_number, 1)
        self.assertEqual(len(q1.options), 4)
        self.assertEqual(q1.detected_answers, ["A"])
        self.assertEqual(q1.verification_status, "needs_review")
        self.assertEqual(q1.source_page, 1)

        # Q2 has no answer key — must stay unverified with empty answers (never fabricated)
        self.assertEqual(q2.question_type, "true_false")
        self.assertEqual(q2.detected_answers, [])
        self.assertEqual(q2.verification_status, "unverified")

        # Q3 is multiple_select with inline answers
        self.assertEqual(q3.question_type, "multiple_select")
        self.assertEqual(q3.detected_answers, ["A", "B", "D"])
        self.assertEqual(q3.source_page, 2)


if __name__ == "__main__":
    unittest.main()
