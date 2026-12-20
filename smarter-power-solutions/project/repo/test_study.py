import io
import json
import sqlite3
import unittest

from study import HERE, Run, TIMES, build


class StudyTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.csv = (HERE / "traces.csv").read_text()

    def test_published_results(self):
        study = build(io.StringIO(self.csv), self.db)
        self.assertEqual(study, json.loads((HERE.parent / "study.json").read_text()))
        self.assertEqual([(r["recovery"], r["peak"], r["final"]) for r in study["runs"]],
                         [(200, 1.05, 99), (320, 1.06, 98), (240, 1.13, 93)])

    def test_crossing_inclusive_and_missing(self):
        run = Run("B", "PSSe", [89] * len(TIMES), [1] * len(TIMES))
        self.assertIsNone(run.measurements()["recovery"])
        run.power[0] = 90
        self.assertEqual(run.measurements()["recovery"], 0)

    def test_invalid_batch_preserves_previous_study(self):
        build(io.StringIO(self.csv), self.db)
        lines = self.csv.splitlines()
        for broken in ("", "\n".join(lines[:-1]), self.csv + lines[1],
                       self.csv.replace("PSCAD", "PSSe", 1),
                       self.csv.replace("1.13", "nan"), self.csv.replace("1.13", "-2")):
            with self.subTest(data=broken[:60]), self.assertRaises(ValueError):
                build(io.StringIO(broken), self.db)
        self.assertEqual(self.db.execute("SELECT count(*) FROM study_runs").fetchone(), (3,))

    def test_order_and_reimport(self):
        header, *rows = self.csv.splitlines()
        before = build(io.StringIO(self.csv), self.db)
        after = build(io.StringIO("\n".join([header, *reversed(rows)])), self.db)
        self.assertEqual(before, after)
