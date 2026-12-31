#!/usr/bin/env python3
"""Validate CampaignOpening.json structure without editing narrative content."""
from __future__ import annotations
import argparse, json
from pathlib import Path

class ValidationError(ValueError):
    pass

def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValidationError(f"duplicate JSON key: {key}")
        result[key] = value
    return result

def validate(data):
    if not isinstance(data, dict):
        raise ValidationError("campaign root must be an object")
    if data.get("version") != 2:
        raise ValidationError("campaign version must be 2")
    nodes = data.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        raise ValidationError("nodes must be a non-empty array")
    by_id = {}
    for index, node in enumerate(nodes):
        if not isinstance(node, dict):
            raise ValidationError(f"node {index} must be an object")
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id.strip():
            raise ValidationError(f"node {index} has no valid id")
        if node_id in by_id:
            raise ValidationError(f"duplicate node id: {node_id}")
        by_id[node_id] = node
    start = data.get("start")
    if start not in by_id:
        raise ValidationError("start must reference an existing node")
    for node_id, node in by_id.items():
        choices = node.get("choices", {})
        if not isinstance(choices, dict):
            raise ValidationError(f"{node_id}: choices must be an object")
        if "next" in node and choices:
            raise ValidationError(f"{node_id}: next and choices are mutually exclusive")
        for choice, target in choices.items():
            if not isinstance(choice, str) or not choice.strip():
                raise ValidationError(f"{node_id}: invalid choice key")
            if not isinstance(target, str) or target not in by_id:
                raise ValidationError(f"{node_id}: choice target does not exist: {target}")
        if "next" in node and node["next"] not in by_id:
            raise ValidationError(f"{node_id}: next target does not exist")
    return len(by_id)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("campaign", type=Path)
    args = parser.parse_args()
    try:
        data = json.loads(args.campaign.read_text(encoding="utf-8"), object_pairs_hook=unique_object)
        count = validate(data)
    except (OSError, UnicodeError, json.JSONDecodeError, ValidationError) as exc:
        parser.exit(1, f"FAIL: {exc}\n")
    print(f"PASS: campaign graph structure valid ({count} nodes).")

if __name__ == "__main__":
    main()
