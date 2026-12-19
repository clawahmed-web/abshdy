import tempfile
import unittest
from pathlib import Path
from export_khaled_candidate import REQUIRED_TEXTURES, texture_inventory, verify_embedded_texture_payload


class TexturePreflightTests(unittest.TestCase):
    def test_complete_verified_inventory(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for i,name in enumerate(REQUIRED_TEXTURES): (root/name).write_bytes(bytes([i+1])*16)
            rows=texture_inventory(root)
            self.assertEqual([r['name'] for r in rows],list(REQUIRED_TEXTURES))
            self.assertTrue(all(len(r['sha256'])==64 and r['bytes']==16 for r in rows))

    def test_missing_map_is_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for name in REQUIRED_TEXTURES[:-1]: (root/name).write_bytes(b'x')
            with self.assertRaisesRegex(RuntimeError,'m002_opacity_color.tga'):
                texture_inventory(root)

    def test_empty_map_is_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for name in REQUIRED_TEXTURES: (root/name).write_bytes(b'x')
            (root/REQUIRED_TEXTURES[0]).write_bytes(b'')
            with self.assertRaisesRegex(RuntimeError,'m002_body_color.tga'):
                texture_inventory(root)

    def test_missing_directory_is_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaisesRegex(RuntimeError,'Texture directory missing'):
                texture_inventory(Path(d)/'missing')

    def test_embedded_bytes_required_not_just_filenames(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for i,name in enumerate(REQUIRED_TEXTURES): (root/name).write_bytes(bytes([i+1])*512)
            rows=texture_inventory(root)
            names_only=b''.join(name.encode('ascii') for name in REQUIRED_TEXTURES)
            with self.assertRaisesRegex(RuntimeError,'embedded texture payloads'):
                verify_embedded_texture_payload(names_only,root,rows)
            payload=b''.join(name.encode('ascii')+(root/name).read_bytes() for name in REQUIRED_TEXTURES)
            verify_embedded_texture_payload(payload,root,rows)


if __name__=='__main__': unittest.main()
