import struct
import tempfile
import unittest
from math import isclose
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'Tools'))
from tga_decode import decode_tga_rgba


def make_tga(width, height, depth, image_type, descriptor, payload):
    header = bytearray(18)
    header[2] = image_type
    struct.pack_into("<HH", header, 12, width, height)
    header[16] = depth
    header[17] = descriptor
    return bytes(header) + payload


def decode(data):
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "fixture.tga"
        path.write_bytes(data)
        return decode_tga_rgba(path)


class TestTgaDecode(unittest.TestCase):
    def assertPixelsAlmostEqual(self, actual, expected):
        self.assertEqual(len(actual), len(expected))
        self.assertTrue(all(isclose(a, b, abs_tol=1e-7)
                            for a, b in zip(actual, expected)))

    def test_rgb24_bottom_left(self):
        width, height, pixels = decode(make_tga(1, 1, 24, 2, 0, bytes([3, 2, 1])))
        self.assertEqual((width, height), (1, 1))
        self.assertPixelsAlmostEqual(pixels, [1/255, 2/255, 3/255, 1])

    def test_rgba32_alpha(self):
        _, _, pixels = decode(make_tga(1, 1, 32, 2, 8, bytes([30, 20, 10, 40])))
        self.assertPixelsAlmostEqual(pixels, [10/255, 20/255, 30/255, 40/255])

    def test_grayscale(self):
        _, _, pixels = decode(make_tga(2, 1, 8, 3, 0, bytes([0, 255])))
        self.assertEqual(list(pixels), [0, 0, 0, 1, 1, 1, 1, 1])

    def test_rle_run_packet(self):
        _, _, pixels = decode(make_tga(2, 1, 24, 10, 0, bytes([0x81, 3, 2, 1])))
        self.assertPixelsAlmostEqual(pixels, [1/255, 2/255, 3/255, 1] * 2)

    def test_rle_raw_packet(self):
        _, _, pixels = decode(make_tga(2, 1, 24, 10, 0, bytes([1, 3, 2, 1, 6, 5, 4])))
        self.assertPixelsAlmostEqual(pixels, [1/255, 2/255, 3/255, 1,
                                               4/255, 5/255, 6/255, 1])

    def test_top_right_origin(self):
        _, _, pixels = decode(make_tga(2, 1, 24, 2, 0x30,
                                       bytes([30, 20, 10, 60, 50, 40])))
        self.assertPixelsAlmostEqual(pixels, [40/255, 50/255, 60/255, 1,
                                               10/255, 20/255, 30/255, 1])

    def test_truncated_pixel_data(self):
        with self.assertRaises(ValueError):
            decode(make_tga(1, 1, 24, 2, 0, bytes([0])))

    def test_rle_packet_overrun(self):
        with self.assertRaises(ValueError):
            decode(make_tga(1, 1, 24, 10, 0, bytes([0x81, 0, 0, 0])))

    def test_reject_indexed_tga(self):
        with self.assertRaises(ValueError):
            decode(make_tga(1, 1, 8, 2, 0, bytes([0])))


if __name__ == "__main__":
    unittest.main()
