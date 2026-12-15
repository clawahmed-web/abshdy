import unittest
from verify_opening_report import REQUIRED, verify


def valid():
    return {'tests': [{'fullTestPath': name, 'state': 'Success', 'errors': 0} for name in sorted(REQUIRED)]}


class ReportGate(unittest.TestCase):
    def test_success(self):
        self.assertEqual(verify(valid()), 2)

    def test_missing(self):
        for report in ({}, {'tests': []}, {'tests': valid()['tests'][:1]}, None):
            with self.subTest(report=report), self.assertRaises(ValueError):
                verify(report)

    def test_failed_or_skipped(self):
        for state in ('Fail', 'Skipped', 'NotRun', 'InProcess', None):
            report = valid()
            report['tests'][0]['state'] = state
            with self.subTest(state=state), self.assertRaises(ValueError):
                verify(report)

    def test_duplicate(self):
        report = valid()
        report['tests'].append(report['tests'][0])
        with self.assertRaises(ValueError):
            verify(report)

    def test_errors(self):
        report = valid()
        report['tests'][0]['errors'] = 1
        with self.assertRaises(ValueError):
            verify(report)

    def test_summary(self):
        for key in ('failed', 'notRun', 'inProcess'):
            report = valid()
            report[key] = 1
            with self.subTest(key=key), self.assertRaises(ValueError):
                verify(report)

    def test_malformed(self):
        for record in (None, {}, {'state': 'Success'}, {'fullTestPath': 4, 'state': 'Success'}):
            report = valid()
            report['tests'].append(record)
            with self.subTest(record=record), self.assertRaises(ValueError):
                verify(report)

    def test_legacy_only(self):
        with self.assertRaises(ValueError):
            verify({'tests': [{'fullTestPath': 'Crossing.Story.DataGraph', 'state': 'Success'}]})


if __name__ == '__main__':
    unittest.main()
