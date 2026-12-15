"""Fail closed unless both required Unreal opening tests actually succeeded."""
import json
from pathlib import Path
import sys

REQUIRED = {'Crossing.Opening.CheckpointIO', 'Crossing.Opening.Playable'}


def verify(report):
    if not isinstance(report, dict) or not isinstance(report.get('tests'), list) or not report['tests']:
        raise ValueError('Missing or empty Unreal tests')
    seen = set()
    for test in report['tests']:
        if not isinstance(test, dict):
            raise ValueError('Malformed test record')
        name = test.get('fullTestPath')
        if not isinstance(name, str) or not name or name in seen:
            raise ValueError('Missing or duplicate fullTestPath')
        seen.add(name)
        if test.get('state') != 'Success' or test.get('errors', 0) != 0:
            raise ValueError(f'Unsuccessful Unreal test: {name}')
    if REQUIRED - seen:
        raise ValueError('Missing required opening tests: ' + ', '.join(sorted(REQUIRED - seen)))
    if any(report.get(key, 0) != 0 for key in ('failed', 'notRun', 'inProcess')):
        raise ValueError('Unreal summary reports incomplete or failed tests')
    return len(seen)


def main():
    if len(sys.argv) != 2:
        print('Usage: verify_opening_report.py INDEX_JSON', file=sys.stderr)
        return 2
    try:
        report = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
        count = verify(report)
    except (OSError, ValueError, UnicodeError) as exc:
        print(f'REJECTED: {exc}', file=sys.stderr)
        return 1
    print(f'ACCEPTED AUTOMATION REPORT: {count} successful tests; manual visual acceptance still required')
    return 0


if __name__ == '__main__':
    sys.exit(main())
