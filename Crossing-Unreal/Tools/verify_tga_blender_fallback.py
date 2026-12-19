"""Exercise the pure-Python TGA fallback inside the pinned Blender runtime."""
import argparse
from pathlib import Path
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "Tools"))
from tga_decode import decode_tga_rgba


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--textures", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    names = sorted(args.textures.glob("*.tga"))
    if len(names) != 7:
        raise RuntimeError(f"Expected seven TGA fixtures, found {len(names)}")
    packed = []
    for path in names:
        width, height, rgba = decode_tga_rgba(path)
        image = bpy.data.images.new(path.name, width=width, height=height, alpha=True)
        image.pixels.foreach_set(rgba)
        image.update()
        image.pack()
        if image.packed_file is None or min(image.size) <= 0:
            raise RuntimeError(f"Blender rejected fallback image: {path.name}")
        packed.append(path.name)
    args.out.write_text("\n".join(packed) + "\n", encoding="utf-8")
    print(f"BLENDER_TGA_FALLBACK_PASS: {len(packed)} images decoded and packed")


if __name__ == "__main__":
    main()
