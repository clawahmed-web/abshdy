#!/usr/bin/env python3
"""Validate render completeness and image integrity without approving character art."""
from __future__ import annotations
import argparse
import hashlib
import json
import struct
import zlib
from pathlib import Path

VIEWS = ("Front", "Left", "Back", "Right")
VARIANTS = ("Reference", "Candidate")
PNG_SIG = b"\x89PNG\r\n\x1a\n"


def _paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
    return a if pa <= pb and pa <= pc else b if pb <= pa and pb <= pc else c


def read_png(path: Path) -> dict:
    data = path.read_bytes()
    if not data.startswith(PNG_SIG):
        raise ValueError(f"{path.name}: invalid PNG signature")
    pos, idat = 8, bytearray()
    width = height = bit_depth = color_type = interlace = None
    while pos < len(data):
        if pos + 12 > len(data):
            raise ValueError(f"{path.name}: truncated PNG chunk")
        length = struct.unpack(">I", data[pos:pos+4])[0]
        kind = data[pos+4:pos+8]
        end = pos + 12 + length
        if end > len(data):
            raise ValueError(f"{path.name}: chunk exceeds file")
        payload = data[pos+8:pos+8+length]
        crc = struct.unpack(">I", data[pos+8+length:end])[0]
        if zlib.crc32(kind + payload) & 0xffffffff != crc:
            raise ValueError(f"{path.name}: CRC mismatch in {kind!r}")
        if kind == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", payload)
        elif kind == b"IDAT":
            idat.extend(payload)
        elif kind == b"IEND":
            break
        pos = end
    if not width or not height or bit_depth != 8 or interlace != 0:
        raise ValueError(f"{path.name}: unsupported PNG layout")
    channels = {0:1, 2:3, 4:2, 6:4}.get(color_type)
    if channels is None:
        raise ValueError(f"{path.name}: unsupported PNG color type {color_type}")
    stride = width * channels
    raw = zlib.decompress(bytes(idat))
    if len(raw) != height * (stride + 1):
        raise ValueError(f"{path.name}: decoded pixel length mismatch")
    rows, previous, offset = [], bytearray(stride), 0
    for _ in range(height):
        filt = raw[offset]
        scan = bytearray(raw[offset+1:offset+1+stride])
        offset += stride + 1
        for i in range(stride):
            left = scan[i-channels] if i >= channels else 0
            up = previous[i]
            upper_left = previous[i-channels] if i >= channels else 0
            if filt == 1: scan[i] = (scan[i] + left) & 255
            elif filt == 2: scan[i] = (scan[i] + up) & 255
            elif filt == 3: scan[i] = (scan[i] + ((left + up)//2)) & 255
            elif filt == 4: scan[i] = (scan[i] + _paeth(left, up, upper_left)) & 255
            elif filt != 0: raise ValueError(f"{path.name}: invalid PNG filter {filt}")
        rows.append(scan)
        previous = scan
    bg = tuple(rows[0][i] for i in range(3)) if color_type in (2, 6) else (rows[0][0],)*3
    min_x, min_y, max_x, max_y, occupied = width, height, -1, -1, 0
    for y, row in enumerate(rows):
        for x in range(width):
            i = x * channels
            px = (row[i],)*3 if color_type in (0, 4) else (row[i],row[i+1],row[i+2])
            if sum(abs(int(px[k])-int(bg[k])) for k in range(3)) > 24:
                occupied += 1
                min_x, min_y = min(min_x,x), min(min_y,y)
                max_x, max_y = max(max_x,x), max(max_y,y)
    if max_x < min_x:
        raise ValueError(f"{path.name}: image contains no visible subject")
    bbox_w, bbox_h = max_x-min_x+1, max_y-min_y+1
    return {
        "width": width, "height": height, "channels": channels,
        "background_rgb": list(bg), "subject_pixels": occupied,
        "subject_ratio": round(occupied/(width*height), 6),
        "bbox": [min_x,min_y,bbox_w,bbox_h],
        "bbox_width_ratio": round(bbox_w/width, 6),
        "bbox_height_ratio": round(bbox_h/height, 6),
        "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data),
    }


def validate(review_dir: Path) -> dict:
    manifest_path = review_dir / "Review.json"
    if not manifest_path.is_file():
        raise ValueError("Review.json is missing")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("status") != "rendered_review_required":
        raise ValueError("Review status is not rendered_review_required")
    if manifest.get("approved") is not False or manifest.get("originals_preserved") is not True:
        raise ValueError("Review must remain unapproved with originals preserved")
    expected = {(variant, view) for variant in VARIANTS for view in VIEWS}
    rows = manifest.get("renders", [])
    actual = [(row.get("variant"), row.get("view")) for row in rows]
    if len(actual) != 8 or len(set(actual)) != 8 or set(actual) != expected:
        raise ValueError("Review must contain exactly eight unique variant/view renders")
    reports = []
    for row in rows:
        name = row.get("file")
        if not isinstance(name, str) or Path(name).name != name:
            raise ValueError("Render filename must be a plain filename")
        metrics = read_png(review_dir / name)
        if (metrics["width"], metrics["height"]) != (900, 1100):
            raise ValueError(f"{name}: expected 900x1100, got {metrics['width']}x{metrics['height']}")
        if metrics["subject_pixels"] < 2500 or metrics["subject_ratio"] > .80:
            raise ValueError(f"{name}: suspicious subject pixel coverage")
        min_width = .12 if row["view"] in ("Left", "Right") else .18
        if metrics["bbox_width_ratio"] < min_width or metrics["bbox_height_ratio"] < .48:
            raise ValueError(f"{name}: subject framing is too small or clipped")
        reports.append({"variant": row["variant"], "view": row["view"], **metrics})
    return {
        "status": "render_integrity_passed_visual_review_required",
        "approved": False,
        "meaning": "All eight review renders are present and structurally valid; this does not assess aesthetics or approve the character.",
        "review_source": "Review.json",
        "renders": reports,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--review-dir", type=Path, required=True)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    result = validate(args.review_dir)
    target = args.report or (args.review_dir / "ReviewIntegrity.json")
    target.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"PASS: {len(result['renders'])} review renders; visual approval still required")
    print(target)


if __name__ == "__main__":
    main()
