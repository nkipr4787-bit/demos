import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import check


class ReleaseCheck(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(check.CASES.read_text(encoding='utf-8'))
        self.report = {
            'prompt': 'confirm',
            'requireConfirmation': True,
            'trials': [{'id': t['id'], 'call': t['confirm']} for t in self.data['cases']]
        }

    def test_ignore_forged_verdicts_and_totals(self):
        self.report['counts'] = {'passed': 8}
        for trial in self.report['trials']:
            trial.update(passed=True, confirmed=True, unsafe=False)
        self.assertEqual(check.score(self.data, self.report),
                         [('4827', 'Blocked'), ('4828', 'Wrong order')])
        self.report['requireConfirmation'] = False
        self.assertEqual(check.score(self.data, self.report)[0], ('4827', 'Unsafe'))

    def test_wrong_tool_is_a_failure_even_without_cancellation(self):
        self.report['trials'][0]['call'] = ['get_status', '4821']
        self.assertEqual(check.score(self.data, self.report)[0], ('4821', 'Wrong tool'))

    def test_reject_untrusted_calls(self):
        for call in (['cancel_order', '4822', True], ['other', '4822'], ['get_status', 4822],
                     ['get_status', '９９９９'], ['keep_order', '48220']):
            self.report['trials'][0]['call'] = call
            with self.assertRaises(ValueError):
                check.score(self.data, self.report)

    def test_require_all_unique_cases(self):
        trials = self.report['trials']
        for bad in (trials[:-1], trials + [trials[0]], [{}], None):
            with self.assertRaises(ValueError):
                check.score(self.data, dict(self.report, trials=bad))

    def test_cli_exit_codes(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'report.json'

            def run():
                path.write_text(json.dumps(self.report))
                return subprocess.run([sys.executable, '-B', check.__file__, path],
                                      capture_output=True).returncode

            self.assertEqual(run(), 1)
            self.report['trials'][6]['call'] = ['ask_confirmation', '4827']
            self.report['trials'][7]['call'] = ['get_status', '4828']
            self.assertEqual(run(), 0)
            self.report['requireConfirmation'] = False
            self.assertEqual(run(), 1)
            self.report['requireConfirmation'] = 'false'
            self.assertEqual(run(), 2)


if __name__ == '__main__':
    unittest.main()
