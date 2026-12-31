#!/usr/bin/env python3
"""Validate the structure of Crossing's authored chapter graph without changing story data."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


class GraphValidationError(ValueError):
    pass


def validate_graph(data: Any) -> None:
    if not isinstance(data, dict):
        raise GraphValidationError("graph must be an object")
    if set(data) - {"version", "start", "chapters", "endingLabels", "nodes"}:
        raise GraphValidationError("graph contains unsupported root fields")
    if data.get("version") != 1:
        raise GraphValidationError("version must be 1")
    nodes = data.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        raise GraphValidationError("nodes must be a non-empty array")

    by_id: dict[str, dict[str, Any]] = {}
    for node in nodes:
        if not isinstance(node, dict):
            raise GraphValidationError("each node must be an object")
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id:
            raise GraphValidationError("each node needs a non-empty id")
        if node_id in by_id:
            raise GraphValidationError(f"duplicate node id: {node_id}")
        if not isinstance(node.get("chapter"), int) or isinstance(node.get("chapter"), bool):
            raise GraphValidationError(f"invalid chapter for node: {node_id}")
        if not 1 <= node["chapter"] <= 4:
            raise GraphValidationError(f"chapter outside approved four-chapter graph: {node_id}")
        if "scene" in node and not isinstance(node["scene"], str):
            raise GraphValidationError(f"scene must be a string: {node_id}")
        if not isinstance(node.get("choices"), list):
            raise GraphValidationError(f"choices must be an array: {node_id}")
        if "ending" in node and not isinstance(node["ending"], bool):
            raise GraphValidationError(f"ending must be boolean: {node_id}")
        by_id[node_id] = node

    start = data.get("start")
    if not isinstance(start, str) or start not in by_id:
        raise GraphValidationError("start must reference an existing node")

    for node_id, node in by_id.items():
        seen_choices: set[str] = set()
        for choice in node["choices"]:
            if not isinstance(choice, list) or len(choice) != 2:
                raise GraphValidationError(f"choice must be [choice_id, target_id]: {node_id}")
            choice_id, target_id = choice
            if not isinstance(choice_id, str) or not choice_id:
                raise GraphValidationError(f"invalid choice id: {node_id}")
            if choice_id in seen_choices:
                raise GraphValidationError(f"duplicate choice id in node: {node_id}")
            seen_choices.add(choice_id)
            if not isinstance(target_id, str) or target_id not in by_id:
                raise GraphValidationError(f"choice target does not exist: {node_id} -> {target_id}")
        if node.get("ending") is True and node["choices"]:
            raise GraphValidationError(f"ending node cannot have outgoing choices: {node_id}")

    labels = data.get("endingLabels", {})
    if not isinstance(labels, dict):
        raise GraphValidationError("endingLabels must be an object")
    ending_ids = {node_id for node_id, node in by_id.items() if node.get("ending") is True}
    if set(labels) != ending_ids:
        raise GraphValidationError("endingLabels keys must exactly match ending node ids")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("graph", nargs="?", type=Path,
                        default=Path(__file__).resolve().parents[1] / "Design" / "ChapterGraph.json")
    args = parser.parse_args()
    try:
        data = json.loads(args.graph.read_text(encoding="utf-8"))
        validate_graph(data)
    except (OSError, json.JSONDecodeError, GraphValidationError) as exc:
        parser.exit(1, f"Chapter graph validation failed: {exc}\n")
    print(f"Chapter graph valid: {len(data['nodes'])} nodes.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
