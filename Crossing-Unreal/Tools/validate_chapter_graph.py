#!/usr/bin/env python3
"""Validate Crossing's declarative chapter graph without importing Unreal or executing story code."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


def validate_graph(data: Any) -> dict[str, int]:
    if not isinstance(data, dict):
        raise ValueError("root must be an object")
    chapters = data.get("chapters")
    nodes = data.get("nodes")
    labels = data.get("endingLabels")
    start = data.get("start")
    if not isinstance(chapters, list) or not chapters or not all(isinstance(x, str) and x.strip() for x in chapters):
        raise ValueError("chapters must be a non-empty list of labels")
    if not isinstance(labels, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in labels.items()):
        raise ValueError("endingLabels must map string IDs to string labels")
    if not isinstance(nodes, list) or not nodes:
        raise ValueError("nodes must be a non-empty list")
    if not isinstance(start, str) or not start:
        raise ValueError("start must be a non-empty node ID")

    by_id: dict[str, dict[str, Any]] = {}
    edge_count = 0
    ending_ids: set[str] = set()
    for node in nodes:
        if not isinstance(node, dict):
            raise ValueError("each node must be an object")
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id.strip() or node_id in by_id:
            raise ValueError("node IDs must be unique non-empty strings")
        chapter = node.get("chapter")
        if isinstance(chapter, bool) or not isinstance(chapter, int) or not 1 <= chapter <= len(chapters):
            raise ValueError(f"node {node_id}: chapter is outside the declared chapter range")
        choices = node.get("choices", [])
        if not isinstance(choices, list):
            raise ValueError(f"node {node_id}: choices must be a list")
        choice_ids: set[str] = set()
        for choice in choices:
            if not isinstance(choice, list) or len(choice) != 2:
                raise ValueError(f"node {node_id}: each choice must be [choice_id, target_id]")
            choice_id, target = choice
            if not isinstance(choice_id, str) or not choice_id.strip() or choice_id in choice_ids:
                raise ValueError(f"node {node_id}: choice IDs must be unique non-empty strings")
            if not isinstance(target, str) or not target:
                raise ValueError(f"node {node_id}: choice target must be a non-empty node ID")
            choice_ids.add(choice_id)
            edge_count += 1
        if node.get("ending") is True:
            if choices:
                raise ValueError(f"ending {node_id} cannot contain outgoing choices")
            ending_ids.add(node_id)
        by_id[node_id] = node

    if start not in by_id:
        raise ValueError("start node does not exist")
    if ending_ids != set(labels):
        raise ValueError("ending node IDs must exactly match endingLabels keys")
    for node_id, node in by_id.items():
        for _, target in node.get("choices", []):
            if target not in by_id:
                raise ValueError(f"node {node_id}: unknown choice target {target}")

    visited: set[str] = set()
    pending = [start]
    while pending:
        current = pending.pop()
        if current in visited:
            continue
        visited.add(current)
        pending.extend(target for _, target in by_id[current].get("choices", []))
    if visited != set(by_id):
        missing = ", ".join(sorted(set(by_id) - visited))
        raise ValueError(f"unreachable nodes: {missing}")

    return {
        "nodeCount": len(by_id),
        "edgeCount": edge_count,
        "endingCount": len(ending_ids),
        "reachableCount": len(visited),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "graph",
        nargs="?",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "Design" / "ChapterGraph.json",
    )
    args = parser.parse_args()
    try:
        data = json.loads(args.graph.read_text(encoding="utf-8"))
        report = validate_graph(data)
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
        return 1
    print(json.dumps({"ok": True, **report}, ensure_ascii=False, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
