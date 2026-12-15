"""Fetch pinned, licensed Rocketbox source assets and verify Git blob digests."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import tempfile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
REPO = 'microsoft/Microsoft-Rocketbox'
ROLES = {'Khaled', 'Traveller', 'GuardWest', 'GuardEast', 'King', 'Yamen'}
HEX = re.compile(r'[0-9a-f]{40}')


def plan(manifest, selected):
    if manifest['repository'] != REPO or not HEX.fullmatch(manifest['revision']) or manifest['license'] != 'MIT':
        raise ValueError('Unexpected upstream repository, revision or license')
    entries = manifest['characters']
    if len(entries) != len(ROLES) or {e['role'] for e in entries} != ROLES:
        raise ValueError('Unexpected role catalog')
    result = []
    for entry in entries:
        role, source = entry['role'], entry['source']
        if not re.fullmatch(r'Male_Adult_\d{2}', source):
            raise ValueError('Invalid source avatar')
        prefix = f'Assets/Avatars/Adults/{source}/'
        seen = set()
        for item in entry['files']:
            raw = item['path']
            p = PurePosixPath(raw)
            if not raw.startswith(prefix) or str(p) != raw or '..' in p.parts or '\\' in raw:
                raise ValueError('Invalid upstream path')
            if not HEX.fullmatch(item['git_blob']) or type(item['size']) is not int or not 0 < item['size'] <= 64*1024*1024:
                raise ValueError('Invalid blob metadata')
            relative = raw[len(prefix):]
            if not (relative == f'Export/{source}_facial.fbx' or re.fullmatch(r'Textures/[\w.-]+\.(?:tga|png|jpg)', relative, re.I)):
                raise ValueError('Unexpected asset path')
            if relative in seen:
                raise ValueError('Duplicate asset')
            seen.add(relative)
            if role in selected:
                url = f'https://raw.githubusercontent.com/{REPO}/{manifest["revision"]}/{raw}'
                result.append((role, relative, url, item))
        if f'Export/{source}_facial.fbx' not in seen or len(seen) < 2:
            raise ValueError('Missing FBX or textures')
    return result


def valid(path, item):
    if not path.is_file() or path.stat().st_size != item['size']:
        return False
    digest = hashlib.sha1(f'blob {item["size"]}\0'.encode())
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024*1024), b''):
            digest.update(block)
    return digest.hexdigest() == item['git_blob']


def acquire(path, url, item, opener=urlopen):
    if path.exists():
        if valid(path, item):
            return 'verified existing'
        raise ValueError(f'Existing file does not match pinned blob: {path}')
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
            temp = Path(out.name)
            with opener(url, timeout=90) as response:
                remaining = item['size']
                while remaining:
                    block = response.read(min(1024*1024, remaining))
                    if not block:
                        break
                    out.write(block)
                    remaining -= len(block)
                if response.read(1):
                    raise ValueError('Oversized download')
        if not valid(temp, item):
            raise ValueError(f'Incomplete or corrupt download: {url}')
        if path.exists():
            raise ValueError(f'Destination appeared during download: {path}')
        temp.replace(path)
        return 'downloaded and verified'
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--manifest', type=Path, default=ROOT/'Design/OpeningCharacterSources.json')
    p.add_argument('--out', type=Path, default=ROOT/'Saved/OpeningCharacterSource')
    p.add_argument('--role', nargs='+', choices=sorted(ROLES), default=sorted(ROLES))
    mode = p.add_mutually_exclusive_group()
    mode.add_argument('--dry-run', action='store_true')
    mode.add_argument('--verify-only', action='store_true')
    a = p.parse_args()
    jobs = plan(json.loads(a.manifest.read_text(encoding='utf-8')), set(a.role))
    for role, relative, url, item in jobs:
        path = a.out/role/relative
        if a.dry_run:
            print(role, relative, item['size'], item['git_blob'])
        elif a.verify_only:
            if not valid(path, item):
                raise ValueError(f'Missing or corrupt: {path}')
        else:
            seed = ROOT/'ThirdParty/Rocketbox'/role/relative
            opener = (lambda *args, **kwargs: seed.open('rb')) if seed.is_file() else urlopen
            print(role, relative, acquire(path, url, item, opener), flush=True)
    print(f'{len(jobs)} files; {sum(j[3]["size"] for j in jobs)} bytes; ' + ('planned only' if a.dry_run else 'verified'))


if __name__ == '__main__':
    main()
