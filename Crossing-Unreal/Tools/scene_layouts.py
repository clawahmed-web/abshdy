"""Validate the scene layout catalog and emit a deterministic map build manifest. No Unreal required."""
import argparse
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
def load(name):
    return json.loads((ROOT / "Design" / name).read_text(encoding="utf-8"))
def validate(layouts, world, story):
    scenes = layouts["scenes"]
    ids = {s["id"] for s in scenes}
    expected = {s["id"] for s in world["scenes"]}
    if len(scenes) != 69 or len(ids) != 69 or ids != expected:
        raise ValueError("Scene coverage mismatch")
    if sum(bool(s["extra"]) for s in scenes) != 50:
        raise ValueError("Additional scene count mismatch")
    if any(n.get("scene") not in ids for n in story["nodes"] if n.get("scene")):
        raise ValueError("Story scene missing")
    for s in scenes:
        if not 1 <= len(s["parts"]) <= 32:
            raise ValueError("Part budget: " + s["id"])
        sx, sy, sz = s["playerStart"]
        for p in s["parts"]:
            if p["shape"] not in ("cube", "sphere") or p["surface"] not in layouts["surfaces"]:
                raise ValueError("Invalid asset reference: " + s["id"])
            x, y, z = p["pos"]
            a, b, c = p["size"]
            if min(a,b,c) <= 0:
                raise ValueError("Invalid dimensions: " + s["id"])
            if p["solid"] and abs(x-sx) < a/2+45 and abs(y-sy) < b/2+45 and z+c/2 > sz-90 and z-c/2 < sz+95:
                raise ValueError("Blocked spawn: " + s["id"])
    return {"locations": len(scenes), "additional": 50, "parts": sum(len(s["parts"]) for s in scenes)}
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--scene", action="append", default=[])
    args=parser.parse_args()
    layouts,world,story=load("SceneLayouts.json"),load("WorldGraph.json"),load("ChapterGraph.json")
    result=validate(layouts,world,story)
    selected=[s for s in layouts["scenes"] if not args.scene or s["id"] in args.scene]
    if args.scene and set(args.scene)!={s["id"] for s in selected}:
        parser.error("Unknown scene")
    print(json.dumps({"mode":"dry-run","validated":result,"maps":[{"scene":s["id"],"package":"/Game/Generated/Maps/"+s["id"],"parts":len(s["parts"])} for s in selected]},indent=2))
if __name__=="__main__":
    main()
