import hashlib
import struct
import tempfile
import unittest
from pathlib import Path
from generate_opening_art import generate, SIZE, SURFACES, rock, reeds


class OpeningArt(unittest.TestCase):
    def test_generation(self):
        with tempfile.TemporaryDirectory() as tmp:
            a, b = Path(tmp)/'a', Path(tmp)/'b'
            first, second = generate(a), generate(b)
            self.assertEqual(len(first), 10)
            self.assertEqual([x.name for x in first], [x.name for x in second])
            self.assertEqual([hashlib.sha256(x.read_bytes()).digest() for x in first], [hashlib.sha256(x.read_bytes()).digest() for x in second])
            for name in SURFACES:
                data = (a/f'T_{name}.png').read_bytes()
                self.assertEqual(data[:8], b'\x89PNG\r\n\x1a\n')
                self.assertEqual(struct.unpack('>II', data[16:24]), (SIZE, SIZE))
            for name in ('Rock', 'Reeds'):
                data = (a/f'SM_{name}.obj').read_text()
                self.assertIn('vt ', data)
                self.assertIn('f ', data)

    def test_topology(self):
        for recipe in (rock, reeds):
            vertices, faces = recipe()
            self.assertLess(len(faces), 150)
            self.assertGreater(len(vertices), 30)
            for face in faces:
                self.assertEqual(len(set(face)), 3)
                self.assertTrue(all(1 <= i <= len(vertices) for i in face))
        vertices, faces = rock()
        edges = {}
        for a,b,c in faces:
            for edge in ((a,b),(b,c),(c,a)):
                edge = tuple(sorted(edge))
                edges[edge] = edges.get(edge, 0)+1
        self.assertTrue(all(count == 2 for count in edges.values()))


if __name__ == '__main__':
    unittest.main()
