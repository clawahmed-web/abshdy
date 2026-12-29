#!/usr/bin/env python3
"""Read-only structural checks for the owner-authored Campaign V2 opening outline."""
from __future__ import annotations
import json
from pathlib import Path
import sys

MAX_NODES = 500
MAX_CHOICES_PER_NODE = 64
MAX_ID_LENGTH = 120

MAX_INPUT_BYTES = 1_048_576


def load_document(path: Path) -> object:
    """Read a bounded UTF-8 JSON document and reject duplicate object keys."""
    if path.stat().st_size > MAX_INPUT_BYTES:
        raise ValueError(f"input exceeds limit of {MAX_INPUT_BYTES} bytes")
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=_reject_duplicate_keys)


def validate(data: object) -> list[str]:
    if not isinstance(data, dict):
        return ["root must be an object"]
    errors: list[str] = []
    if data.get("version") != 2:
        errors.append("version must be 2")
    nodes = data.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        return errors + ["nodes must be a non-empty array"]
    if len(nodes) > MAX_NODES:
        return errors + [f"nodes exceeds limit of {MAX_NODES}"]
    ids: set[str] = set()
    for i, node in enumerate(nodes):
        if not isinstance(node, dict):
            errors.append(f"nodes[{i}] must be an object")
            continue
        ident = node.get("id")
        if not isinstance(ident, str) or not ident or len(ident) > MAX_ID_LENGTH:
            errors.append(f"nodes[{i}].id must be a non-empty string up to {MAX_ID_LENGTH} characters")
        elif ident in ids:
            errors.append(f"duplicate node id: {ident}")
        else:
            ids.add(ident)
        choices = node.get("choices", {})
        if not isinstance(choices, dict):
            errors.append(f"nodes[{i}].choices must be an object")
        elif len(choices) > MAX_CHOICES_PER_NODE:
            errors.append(f"nodes[{i}].choices exceeds limit of {MAX_CHOICES_PER_NODE}")
        elif any(not isinstance(k, str) or not k or not isinstance(v, str) or not v for k, v in choices.items()):
            errors.append(f"nodes[{i}].choices must map non-empty labels to node ids")
        if "next" in node and (not isinstance(node["next"], str) or not node["next"]):
            errors.append(f"nodes[{i}].next must be a non-empty node id")
        if "ending" in node and not isinstance(node["ending"], bool):
            errors.append(f"nodes[{i}].ending must be boolean")
        if node.get("ending") is True:
            has_choices = isinstance(choices, dict) and bool(choices)
            if has_choices or "next" in node:
                errors.append(f"nodes[{i}] is terminal but declares outgoing transitions")
    start = data.get("start")
    if not isinstance(start, str) or start not in ids:
        errors.append("start must reference an existing node")
    for node in nodes:
        if not isinstance(node, dict):
            continue
        choices = node.get("choices", {})
        targets = list(choices.values()) if isinstance(choices, dict) else []
        if isinstance(node.get("next"), str):
            targets.append(node["next"])
        for target in targets:
            if not isinstance(target, str) or target not in ids:
                errors.append(f"{node.get('id')}: invalid or missing target {target}")
    return errors


def _reject_duplicate_keys(pairs: list[tuple[str, object]]) -> dict[str, object]:
    result: dict[str, object] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON object key: {key}")
        result[key] = value
    return result


def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parents[1] / "Design" / "CampaignOpening.json"
    try:
        data = load_document(path)
    except (OSError, UnicodeError, json.JSONDecodeError, ValueError) as exc:
        print(f"ERROR: cannot read valid JSON ({type(exc).__name__})")
        return 2
    errors = validate(data)
    if errors:
        for error in errors:
            print(f"FAIL: {error}")
        return 1
    print("PASS: opening outline references are structurally consistent")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
