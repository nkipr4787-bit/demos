import json
import subprocess
import unittest
from pathlib import Path

from check import check


class TestRelease(unittest.TestCase):
    def setUp(self):
        script = """
            import {suite,compare} from './harness.mjs'
            const rule={limit:20000,inclusive:false}
            console.log(JSON.stringify({rule,results:suite(rule).map(t=>compare(t,rule))}))
        """
        self.report = json.loads(subprocess.check_output(
            ['node', '--input-type=module', '-e', script], cwd=Path(__file__).parent))

    def test_candidates(self):
        self.assertEqual(check(self.report), [])
        self.assertEqual(check(self.report, 'v1'), ['02', '03', '04', '06'])

    def test_missing(self):
        self.report['results'].pop(1)
        with self.assertRaises(ValueError):
            check(self.report)

    def test_rounding(self):
        row = self.report['results'][1]
        row['v2']['actual']['amount_cents'] = 20000
        self.assertTrue(row['v2']['pass'])
        self.assertEqual(check(self.report), ['02'])

    def test_changed_policy(self):
        self.report['rule']['inclusive'] = True
        self.assertEqual(check(self.report), ['01'])
