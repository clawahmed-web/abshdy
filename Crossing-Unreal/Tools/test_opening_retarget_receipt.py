import json
import tempfile
import unittest
from pathlib import Path
from opening_retarget_receipt import RECEIPT, write_receipt, verify_receipt


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.out = self.root / 'Saved/OpeningRetargeted'
        self.roles = {'Khaled': '01', 'Yamen': '15'}
        self.states = ('Idle', 'Walk')
        for role, number in self.roles.items():
            self.put(self.root / f'ThirdParty/Rocketbox/{role}/Export/Male_Adult_{number}_facial.fbx', role.encode())
            for state in self.states:
                self.put(self.out / role / (state + '.fbx'), (role + state).encode())
        for state in self.states:
            self.put(self.root / 'ArtSource/OpeningMotion' / (state + '.bvh'), state.encode())

    def put(self, path, content):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)

    def write(self):
        return write_receipt(self.root, self.out, self.roles, self.states)

    def verify(self):
        return verify_receipt(self.root, self.out, self.roles, self.states)

    def test_roundtrip(self):
        self.assertEqual(self.write(), self.verify())
        self.assertEqual(len(self.verify()['assets']), 4)

    def test_no_overwrite(self):
        self.write()
        with self.assertRaises(FileExistsError):
            self.write()

    def test_missing_receipt(self):
        with self.assertRaises(ValueError):
            self.verify()

    def test_output_swap(self):
        self.write()
        a, b = (self.out / role / 'Idle.fbx' for role in self.roles)
        x, y = a.read_bytes(), b.read_bytes()
        a.write_bytes(y)
        b.write_bytes(x)
        with self.assertRaises(ValueError):
            self.verify()

    def test_source_changed(self):
        self.write()
        (self.root / 'ArtSource/OpeningMotion/Idle.bvh').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.verify()

    def test_rig_changed(self):
        self.write()
        (self.root / 'ThirdParty/Rocketbox/Khaled/Export/Male_Adult_01_facial.fbx').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            self.verify()

    def test_missing_output(self):
        self.write()
        (self.out / 'Khaled/Idle.fbx').unlink()
        with self.assertRaises(ValueError):
            self.verify()

    def test_empty_output(self):
        (self.out / 'Khaled/Idle.fbx').write_bytes(b'')
        with self.assertRaises(ValueError):
            self.write()
        self.assertFalse((self.out / RECEIPT).exists())

    def test_review_required(self):
        self.write()
        path = self.out / RECEIPT
        value = json.loads(path.read_text())
        value['review_required'] = False
        path.write_text(json.dumps(value))
        with self.assertRaises(ValueError):
            self.verify()


if __name__ == '__main__':
    unittest.main()
