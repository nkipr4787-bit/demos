import json
from pathlib import Path
import sqlite3
import tempfile
import unittest

from pipeline import HERE, build


class IngestionTests(unittest.TestCase):
    def test_published_runs_match_sql(self):
        self.assertEqual(build(), json.loads((HERE.parent / 'runs.json').read_text()))

    def test_stores_net_to_zero_with_missing_day_and_repeated_invoice(self):
        stores = build()[0]['locations']
        differences = [sum(r['loadedCents'] - r['cents'] for r in loc['invoices']) for loc in stores]
        self.assertEqual(differences, [0, 86000, 0, -86000])
        self.assertEqual(stores[1]['invoices'][1]['copies'], 2)
        self.assertEqual([r['copies'] for r in stores[3]['invoices']], [0, 0])

    def test_preserves_group_key_discrepancy(self):
        loc = build()[1]['locations'][1]
        self.assertEqual(loc['key'], 'V02')
        self.assertEqual({r['loadedKey'] for r in loc['invoices']}, {'V92'})

    def test_rejects_bad_inputs(self):
        data = (HERE / 'pos.csv').read_text()
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'pos.csv'
            for invalid in (data + data.splitlines()[1], data.replace('152000', '1.50'),
                            data.replace('R01', 'R99'), data.replace('Store 01', 'Store 99'),
                            data.replace('1,S01', '0,S01'), data.replace('1,S01', '3,S01')):
                path.write_text(invalid)
                with self.assertRaises(sqlite3.IntegrityError):
                    build(path)
            path.write_text(data.splitlines()[0] + '\n')
            with self.assertRaises(ValueError):
                build(path)
