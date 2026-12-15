"""Fail closed on missing, duplicate or unsuccessful required Unreal tests."""
import argparse
import json
from pathlib import Path
import sys

REQUIRED = frozenset({
    'Crossing.Opening.CheckpointIO',
    'Crossing.Opening.Playable',
    'Crossing.Opening.AcceptanceRoutes',
})


def verify(report):
    if not isinstance(report, dict) or not isinstance(report.get('tests'), list) or not report['tests']:
        raise ValueError('No Unreal tests reported')
    seen = set()
    for test in report['tests']:
        if not isinstance(test, dict):
            raise ValueError('Malformed test entry')
        name = test.get('fullTestPath')
        if not isinstance(name, str) or not name.strip():
            raise ValueError('Test fullTestPath missing')
        if name in seen:
            raise ValueError(f'Duplicate test: {name}')
        seen.add(name)
        if test.get('state') != 'Success' or test.get('errors', 0) != 0:
            raise ValueError(f'Unsuccessful test: {name}')
    missing = REQUIRED - seen
    if missing:
        raise ValueError('Required opening tests missing: ' + ', '.join(sorted(missing)))
    return len(seen)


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
