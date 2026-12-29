#!/usr/bin/env python3
"""Read-only structural validator for the legacy ChapterGraph JSON contract.

This checks data integrity only; it does not author or modify narrative content,
and it does not establish Unreal Engine acceptance or Campaign V2 parity.
"""
from __future__ import annotations
import json
from pathlib import Path
import sys

def validate(data: object) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["root must be an object"]
    if data.get("version") != 1:
        errors.append("version must be 1")
    nodes = data.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        return errors + ["nodes must be a non-empty array"]
    ids: set[str] = set()
    for i, node in enumerate(nodes):
        if not isinstance(node, dict):
            errors.append(f"nodes[{i}] must be an object")
            continue
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id:
            errors.append(f"nodes[{i}].id must be a non-empty string")
        elif node_id in ids:
            errors.append(f"duplicate node id: {node_id}")
        else:
            ids.add(node_id)
        if not isinstance(node.get("chapter"), int) or isinstance(node.get("chapter"), bool) or node["chapter"] < 1:
            errors.append(f"nodes[{i}].chapter must be a positive integer")
        if "ending" in node and not isinstance(node["ending"], bool):
            errors.append(f"nodes[{i}].ending must be boolean")
        choices = node.get("choices")
        if not isinstance(choices, list):
            errors.append(f"nodes[{i}].choices must be an array")
            continue
        for j, choice in enumerate(choices):
            if not isinstance(choice, list) or len(choice) != 2 or not all(isinstance(v, str) and v for v in choice):
                errors.append(f"nodes[{i}].choices[{j}] must be [choice_id, target_id]")
    if data.get("start") not in ids:
        errors.append("start must reference an existing node")
    for node in nodes:
        if not isinstance(node, dict) or not isinstance(node.get("choices"), list):
            continue
        for choice in node["choices"]:
            if isinstance(choice, list) and len(choice) == 2 and isinstance(choice[1], str) and choice[1] not in ids:
                errors.append(f"{node.get('id')}: choice target does not exist: {choice[1]}")
    labels = data.get("endingLabels")
    if not isinstance(labels, dict):
        errors.append("endingLabels must be an object")
    else:
        ending_ids = {n.get("id") for n in nodes if isinstance(n, dict) and n.get("ending") is True}
        if set(labels) != ending_ids:
            errors.append("endingLabels keys must exactly match ending node ids")
    return errors

def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parents[1] / "Design" / "ChapterGraph.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        print(f"ERROR: cannot read valid JSON ({type(exc).__name__})")
        return 2
    errors = validate(data)
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: chapter graph structure is internally consistent")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
