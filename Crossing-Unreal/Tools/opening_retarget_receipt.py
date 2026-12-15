"""Record and verify exact retarget inputs/outputs before Unreal staging."""
import hashlib
import json
from pathlib import Path

RECEIPT = 'OpeningRetargetReceipt.json'


def fingerprint(path):
    if not path.is_file() or path.is_symlink():
        raise ValueError(f'Missing or linked asset: {path}')
    digest = hashlib.sha256()
    count = 0
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
            count += len(block)
    if count == 0:
        raise ValueError(f'Empty asset: {path}')
    return {'size': count, 'sha256': digest.hexdigest()}


def inventory(root, out, roles, states):
    rows = []
    for role, number in sorted(roles.items()):
        rig = root / 'ThirdParty/Rocketbox' / role / 'Export' / f'Male_Adult_{number}_facial.fbx'
        rig_hash = fingerprint(rig)
        for state in states:
            source = root / 'ArtSource/OpeningMotion' / (state + '.bvh')
            result = out / role / (state + '.fbx')
            rows.append({'role': role, 'state': state, 'rig': rig_hash,
                         'source': fingerprint(source), 'output': fingerprint(result)})
    return {'version': 1, 'review_required': True, 'assets': rows}


def write_receipt(root, out, roles, states):
    data = inventory(root, out, roles, states)
    with (out / RECEIPT).open('x', encoding='utf-8') as stream:
        json.dump(data, stream, indent=2)
    return data


def verify_receipt(root, out, roles, states):
    path = out / RECEIPT
    if not path.is_file() or path.is_symlink():
        raise ValueError('Missing retarget receipt; export all six roles first')
    stored = json.loads(path.read_text(encoding='utf-8'))
    actual = inventory(root, out, roles, states)
    if stored != actual:
        raise ValueError('Retarget input/output mismatch; archive staging and regenerate')
    return actual
