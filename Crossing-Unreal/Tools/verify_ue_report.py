"""Fail closed on missing, duplicate or unsuccessful required Unreal tests."""
import argparse
import json
from pathlib import Path
import sys

from verify_opening_report import REQUIRED as BASE_REQUIRED, verify as verify_base

REQUIRED = frozenset(BASE_REQUIRED | {'Crossing.Opening.AcceptanceRoutes'})


def verify(report):
    count = verify_base(report)
    seen = {test['fullTestPath'] for test in report['tests']}
    missing = REQUIRED - seen
    if missing:
        raise ValueError('Required opening tests missing: ' + ', '.join(sorted(missing)))
    return count



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('index', type=Path)
    args = parser.parse_args()
    try:
        count = verify(json.loads(args.index.read_text(encoding='utf-8-sig')))
    except (OSError, ValueError, UnicodeError) as exc:
        print(f'FAIL: {exc}', file=sys.stderr)
        return 1
    print(f'PASS: {count} reported Unreal tests; all three opening gates present and successful')
    return 0


if __name__ == '__main__':
    sys.exit(main())
