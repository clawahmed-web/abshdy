import json
import struct
import tempfile
import unittest
import zlib
from pathlib import Path
from validate_khaled_review import validate


def chunk(kind, payload):
    return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", zlib.crc32(kind + payload) & 0xffffffff)


def make_png(path, width=900, height=1100, bad_crc=False, subject=(300,600,80,1020)):
    bg, fg = bytes((205,205,205)), bytes((170,130,90))
    x0,x1,y0,y1=subject
    rows=[]
    for y in range(height):
        row=b"\x00"+(bg*x0+fg*(x1-x0)+bg*(width-x1) if y0<=y<y1 else bg*width)
        rows.append(row)
    ihdr=struct.pack(">IIBBBBB",width,height,8,2,0,0,0)
    data=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",ihdr)+chunk(b"IDAT",zlib.compress(b"".join(rows)))+chunk(b"IEND",b"")
    if bad_crc: data=data[:-5]+bytes([data[-5]^1])+data[-4:]
    path.write_bytes(data)


class ReviewTests(unittest.TestCase):
    def build(self,root):
        renders=[]
        for variant in ("Reference","Candidate"):
            for view in ("Front","Left","Back","Right"):
                name=f"{variant}_{view}.png"; make_png(root/name)
                renders.append({"variant":variant,"view":view,"file":name})
        (root/"Review.json").write_text(json.dumps({"status":"rendered_review_required","approved":False,"originals_preserved":True,"renders":renders}))

    def test_eight_render_integrity(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root); result=validate(root)
            self.assertEqual(result["status"],"render_integrity_passed_visual_review_required")
            self.assertEqual(len(result["renders"]),8); self.assertFalse(result["approved"])

    def test_rejects_missing_view(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root)
            data=json.loads((root/"Review.json").read_text()); data["renders"].pop()
            (root/"Review.json").write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError,"exactly eight"): validate(root)

    def test_rejects_approval_flag(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root)
            data=json.loads((root/"Review.json").read_text()); data["approved"]=True
            (root/"Review.json").write_text(json.dumps(data))
            with self.assertRaisesRegex(ValueError,"unapproved"): validate(root)

    def test_rejects_bad_dimensions(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root); make_png(root/"Candidate_Front.png",800,1000)
            with self.assertRaisesRegex(ValueError,"expected 900x1100"): validate(root)

    def test_rejects_corrupt_png(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root); make_png(root/"Candidate_Front.png",bad_crc=True)
            with self.assertRaisesRegex(ValueError,"CRC mismatch"): validate(root)

    def test_rejects_bad_framing(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root); make_png(root/"Candidate_Front.png",subject=(440,460,500,600))
            with self.assertRaisesRegex(ValueError,"suspicious subject pixel coverage"): validate(root)

    def test_accepts_narrow_side_profile(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); self.build(root)
            make_png(root/"Candidate_Left.png",subject=(380,520,80,1020))
            result=validate(root)
            self.assertEqual(len(result["renders"]),8)


if __name__=="__main__": unittest.main()
