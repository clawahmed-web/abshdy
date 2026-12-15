import hashlib
import io
import tempfile
import unittest
from pathlib import Path
from fetch_opening_characters import acquire, valid, plan, ROLES, REPO

DATA = b'fixture bytes, not a real FBX'
ITEM = {'size': len(DATA), 'git_blob': hashlib.sha1(f'blob {len(DATA)}\0'.encode()+DATA).hexdigest()}


def fixture():
    entries = []
    for i, role in enumerate(sorted(ROLES), 1):
        source = f'Male_Adult_{i:02}'
        prefix = f'Assets/Avatars/Adults/{source}/'
        entries.append({'role': role, 'source': source, 'files': [dict(ITEM, path=prefix+f'Export/{source}_facial.fbx'), dict(ITEM, path=prefix+'Textures/skin.tga')]})
    return {'repository': REPO, 'revision': 'a'*40, 'license': 'MIT', 'characters': entries}


class Intake(unittest.TestCase):
    def test_plan(self):
        self.assertEqual(len(plan(fixture(), ROLES)), 12)
        self.assertEqual(len(plan(fixture(), {'Khaled'})), 2)

    def test_invalid_manifest(self):
        for bad in ('../a', 'Assets/Avatars/Adults/Male_Adult_01/Textures/../x.tga', 'http://bad/x'):
            m = fixture(); m['characters'][0]['files'][0]['path'] = bad
            with self.assertRaises(ValueError): plan(m, ROLES)
        m = fixture(); m['characters'][0]['files'].append(m['characters'][0]['files'][0])
        with self.assertRaises(ValueError): plan(m, ROLES)

    def test_acquire(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'role'/'mesh.fbx'
            self.assertEqual(acquire(path, 'fixture', ITEM, lambda *a, **k: io.BytesIO(DATA)), 'downloaded and verified')
            self.assertTrue(valid(path, ITEM))
            self.assertEqual(acquire(path, 'fixture', ITEM, lambda *a, **k: self.fail('unexpected download')), 'verified existing')
            path.write_bytes(b'bad')
            with self.assertRaises(ValueError): acquire(path, 'fixture', ITEM)
            self.assertEqual(path.read_bytes(), b'bad')

    def test_corrupt_cleanup(self):
        for content in (b'', DATA+b'x', b'x'*len(DATA)):
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp)/'mesh.fbx'
                with self.assertRaises(ValueError): acquire(path, 'fixture', ITEM, lambda *a, **k: io.BytesIO(content))
                self.assertFalse(path.exists())
                self.assertEqual(list(Path(tmp).iterdir()), [])


if __name__ == '__main__':
    unittest.main()
