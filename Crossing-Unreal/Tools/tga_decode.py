"""Small-memory decoder for uncompressed and RLE TGA images used by the character exporter."""
from array import array
import struct
from pathlib import Path


def decode_tga_rgba(path):
    """Return (width, height, float32 RGBA array); supports grayscale and BGR(A) TGA."""
    raw = Path(path).read_bytes()
    if len(raw) < 18:
        raise ValueError("TGA header is truncated")
    id_len, cmap_type, image_type = raw[0], raw[1], raw[2]
    width, height, bpp = struct.unpack_from("<HHB", raw, 12)
    descriptor = raw[17]
    if cmap_type != 0 or width < 1 or height < 1:
        raise ValueError("Color-mapped or zero-sized TGA is unsupported")
    valid = {2: (24, 32), 3: (8,), 10: (24, 32), 11: (8,)}
    if image_type not in valid or bpp not in valid[image_type]:
        raise ValueError(f"Unsupported TGA type/depth: {image_type}/{bpp}")
    count = width * height
    channels = bpp // 8
    pos = 18 + id_len
    if pos > len(raw):
        raise ValueError("TGA image ID is truncated")
    rgba = array("f", [0.0]) * (count * 4)
    top = bool(descriptor & 0x20)
    right = bool(descriptor & 0x10)
    written = 0

    def pixel():
        nonlocal pos
        if pos + channels > len(raw):
            raise ValueError("TGA pixel stream is truncated")
        b = raw[pos:pos + channels]
        pos += channels
        if channels == 1:
            return (b[0], b[0], b[0], 255)
        return (b[2], b[1], b[0], b[3] if channels == 4 else 255)

    def store(px):
        nonlocal written
        sx, sy = written % width, written // width
        x = width - 1 - sx if right else sx
        y = sy if top else height - 1 - sy
        i = (y * width + x) * 4
        rgba[i] = px[0] / 255.0
        rgba[i + 1] = px[1] / 255.0
        rgba[i + 2] = px[2] / 255.0
        rgba[i + 3] = px[3] / 255.0
        written += 1

    if image_type in (2, 3):
        while written < count:
            store(pixel())
    else:
        while written < count:
            if pos >= len(raw):
                raise ValueError("TGA RLE packet stream is truncated")
            packet = raw[pos]
            pos += 1
            run = (packet & 0x7f) + 1
            if written + run > count:
                raise ValueError("TGA RLE packet exceeds image dimensions")
            if packet & 0x80:
                px = pixel()
                for _ in range(run):
                    store(px)
            else:
                for _ in range(run):
                    store(pixel())
    if written != count:
        raise ValueError("TGA decoded pixel count mismatch")
    return width, height, rgba
