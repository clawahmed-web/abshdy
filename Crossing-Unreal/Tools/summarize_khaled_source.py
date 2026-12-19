"""Turn a Blender source-mesh audit into a human-readable, non-destructive review report."""
import argparse
import json
from pathlib import Path


def summarize(data):
    if data.get("status") != "source_mesh_inventory_complete":
        raise ValueError("Unexpected source audit status")
    meshes = data.get("meshes")
    if not isinstance(meshes, list) or not meshes:
        raise ValueError("Source audit has no mesh rows")
    rows = []
    for mesh in meshes:
        if not isinstance(mesh.get("object"), str) or not mesh["object"]:
            raise ValueError("Mesh row has no object name")
        categories = mesh.get("categories", ["unclassified"])
        materials = mesh.get("materials", [])
        rows.append({
            "object": mesh["object"],
            "categories": categories,
            "materials": materials,
            "vertices": int(mesh.get("vertices", 0)),
            "polygons": int(mesh.get("polygons", 0)),
            "armature_modifiers": mesh.get("armature_modifiers", []),
            "bounds_world": mesh.get("bounds_world", []),
            "dimensions": mesh.get("dimensions", []),
            "review_action": "inspect_manually",
        })
    rows.sort(key=lambda row: (row["categories"][0], row["object"].casefold()))
    return {
        "status": "source_mesh_review_ready",
        "approved": False,
        "automatic_visibility_changes": False,
        "mesh_count": len(rows),
        "likely_clothing": [r for r in rows if "clothing" in r["categories"]],
        "likely_hair": [r for r in rows if "hair" in r["categories"]],
        "likely_body": [r for r in rows if "body" in r["categories"]],
        "unclassified": [r for r in rows if "unclassified" in r["categories"]],
        "all_meshes": rows,
        "warning": "Name/material matches are clues only. Inspect geometry and renders before hiding or replacing any source mesh.",
    }


def write_markdown(report, path):
    lines = [
        "# Khaled source mesh review",
        "",
        f"- Meshes: {report['mesh_count']}",
        "- Approval: NOT APPROVED",
        "- Automatic visibility changes: NONE",
        "",
        "## Likely original clothing",
        "",
    ]
    for row in report["likely_clothing"]:
        lines.append(f"- **{row['object']}** — materials: {', '.join(row['materials']) or '(none)'}; "
                     f"{row['vertices']} vertices; {row['polygons']} polygons")
    lines += ["", "## Likely hair", ""]
    for row in report["likely_hair"]:
        lines.append(f"- **{row['object']}** — materials: {', '.join(row['materials']) or '(none)'}; "
                     f"{row['vertices']} vertices; {row['polygons']} polygons")
    lines += ["", "## Unclassified meshes", ""]
    for row in report["unclassified"]:
        lines.append(f"- {row['object']} — materials: {', '.join(row['materials']) or '(none)'}")
    lines += ["", "## Safety note", "", report["warning"], ""]
    path.write_text("\n".join(lines), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--json", type=Path, required=True)
    parser.add_argument("--markdown", type=Path, required=True)
    args = parser.parse_args()
    if args.json.exists() or args.markdown.exists():
        raise RuntimeError("Refusing to overwrite existing review reports")
    data = json.loads(args.input.read_text(encoding="utf-8"))
    report = summarize(data)
    args.json.parent.mkdir(parents=True, exist_ok=True)
    args.json.write_text(json.dumps(report, indent=2), encoding="utf-8")
    write_markdown(report, args.markdown)
    print(f"Review report created: {report['mesh_count']} meshes; no source meshes changed")


if __name__ == "__main__":
    main()
