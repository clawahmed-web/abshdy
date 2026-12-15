import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from verify_ue_report import REQUIRED, verify


def good():
    return {'tests': [{'fullTestPath': n, 'state': 'Success', 'errors': 0} for n in sorted(REQUIRED)]}


class ReportTests(unittest.TestCase):
    def test_valid(self):
        self.assertEqual(verify(good()), 3)

    def test_legacy_extra(self):
        r = good()
        r['tests'].append({'fullTestPath': 'Crossing.Story.Legacy', 'state': 'Success'})
        self.assertEqual(verify(r), 4)

    def test_missing(self):
        for n in REQUIRED:
            with self.subTest(n=n):
                r = good()
                r['tests'] = [t for t in r['tests'] if t['fullTestPath'] != n]
                with self.assertRaises(ValueError):
                    verify(r)

    def test_non_success(self):
        for state in ['Fail', 'NotRun', 'InProcess', 'Skipped', None]:
            with self.subTest(state=state):
                r = good()
                r['tests'][0]['state'] = state
                with self.assertRaises(ValueError):
                    verify(r)

    def test_error_count(self):
        r = good()
        r['tests'][0]['errors'] = 1
        with self.assertRaises(ValueError):
            verify(r)

    def test_summary_incomplete(self):
        for key in ('failed', 'notRun', 'inProcess'):
            r = good()
            r[key] = 1
            with self.subTest(key=key), self.assertRaises(ValueError):
                verify(r)

    def test_duplicate(self):
        r = good()
        r['tests'].append(copy.deepcopy(r['tests'][0]))
        with self.assertRaises(ValueError):
            verify(r)

    def test_malformed(self):
        for r in [None, [], {}, {'tests': []}, {'tests': 'bad'}, {'tests': [None]}, {'tests': [{}]}]:
            with self.subTest(r=r), self.assertRaises(ValueError):
                verify(r)

    def test_failed_unrelated_test(self):
        r = good()
        r['tests'].append({'fullTestPath': 'Crossing.Story.Legacy', 'state': 'Fail'})
        with self.assertRaises(ValueError):
            verify(r)

    def test_cli(self):
        tool = Path(__file__).with_name('verify_ue_report.py')
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'index.json'
            for content, expected in [(json.dumps(good()), 0), ('not json', 1), ('{}', 1)]:
                p.write_text(content, encoding='utf-8')
                self.assertEqual(subprocess.run([sys.executable, str(tool), str(p)], capture_output=True).returncode, expected)
            p.unlink()
            self.assertEqual(subprocess.run([sys.executable, str(tool), str(p)], capture_output=True).returncode, 1)


if __name__ == '__main__':
    unittest.main()
