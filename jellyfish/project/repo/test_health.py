from pathlib import Path
import json
import subprocess
import sys
import tempfile
import unittest

from health import HERE, reconcile


class PipelineTests(unittest.TestCase):
    def test_published_extract(self):
        self.assertEqual(reconcile(), json.loads((HERE.parent / "orders.json").read_text()))

    def test_retries_count_at_their_own_stage(self):
        data = {row["id"]: row for row in reconcile()}
        self.assertEqual(len(data), 10)
        self.assertEqual((data["1050"]["ga4"], data["1050"]["ga4_cents"], data["1050"]["bq"]),
                         (2, 17900, 1))
        self.assertEqual((data["1057"]["ga4"], data["1057"]["bq"]), (1, 2))
        self.assertIsNone(data["1051"]["server"])
        self.assertEqual(data["1051"]["http"], 503)
        self.assertEqual(data["1055"]["cents"] - data["1055"]["ga4_cents"], 900)

    def test_complete_delivery_loss(self):
        with tempfile.TemporaryDirectory() as t:
            folder = Path(t)
            (folder / "orders.csv").write_bytes((HERE / "orders.csv").read_bytes())
            (folder / "deliveries.csv").write_text("order_id,stage,event_id,cents,status\n")
            rows = reconcile(folder)
            self.assertEqual(len(rows), 10)
            self.assertTrue(all(r["ga4_check"] == "missing" and r["bq"] == 0 for r in rows))

    def test_scheduled_check_signals_exceptions(self):
        job = subprocess.run([sys.executable, "-B", str(HERE / "health.py"), "--check"],
                             capture_output=True, text=True)
        self.assertEqual(job.returncode, 1)
        self.assertEqual(job.stdout.splitlines(), ["09:14 1050 repeated 2 17900",
                                                   "09:23 1051 missing 0 0",
                                                   "10:22 1055 value 1 9000"])
