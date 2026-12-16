"""Validate a separate Unreal animation asset acceptance report."""
import json
import sys
from pathlib import Path

REQUIRED='Crossing.Assets.OpeningAnimations'

def verify(report):
    if not isinstance(report,dict) or not isinstance(report.get('tests'),list):
        raise ValueError('Missing tests')
    rows=report['tests']
    if len(rows)!=1 or not isinstance(rows[0],dict):
        raise ValueError('Expected exactly one dedicated asset test')
    row=rows[0]
    if row.get('fullTestPath')!=REQUIRED or row.get('state')!='Success' or row.get('errors')!=0:
        raise ValueError('Animation asset acceptance failed')
    if any(report.get(k,0)!=0 for k in ('failed','notRun','inProcess')):
        raise ValueError('Incomplete automation report')
    return True

if __name__=='__main__':
    try:
        verify(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig')))
    except (OSError,ValueError,IndexError) as e:
        print('REJECTED:',e,file=sys.stderr)
        sys.exit(1)
    print('Animation asset acceptance report passed; rendered gameplay still required.')
