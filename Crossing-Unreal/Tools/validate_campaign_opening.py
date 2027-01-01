"""Validate the approved Crossing opening campaign graph without editing story data."""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any



MAX_CAMPAIGN_JSON_BYTES = 1_000_000


class CampaignJsonSizeError(ValueError):
    """Raised when campaign input exceeds the bounded parser budget."""


class CampaignJsonEncodingError(ValueError):
    """Raised when input text cannot be represented as valid UTF-8."""


class DuplicateJsonKeyError(ValueError):
    """Raised when campaign JSON contains an ambiguous duplicate object key."""


def _unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise DuplicateJsonKeyError(f"duplicate JSON object key: {key}")
        result[key] = value
    return result


class NonStandardJsonConstantError(ValueError):
    """Raised when Python-only NaN/Infinity tokens appear in JSON input."""


def _reject_nonstandard_constant(value: str) -> None:
    """Reject NaN and Infinity tokens accepted by Python but not by JSON."""
    raise NonStandardJsonConstantError(f"non-standard JSON numeric constant: {value}")


def _parse_finite_float(value: str) -> float:
    """Reject syntactically valid JSON numbers that overflow Python float."""
    parsed = float(value)
    if not math.isfinite(parsed):
        raise NonStandardJsonConstantError(f"JSON number is outside finite range: {value}")
    return parsed


def parse_campaign_json(source: str) -> Any:
    """Parse strict bounded JSON while rejecting ambiguous and non-finite input."""
    if not isinstance(source, str):
        raise TypeError("campaign JSON source must be text")
    try:
        source_bytes = source.encode("utf-8", errors="strict")
    except UnicodeEncodeError as exc:
        raise CampaignJsonEncodingError("campaign JSON source contains invalid Unicode text") from exc
    if len(source_bytes) > MAX_CAMPAIGN_JSON_BYTES:
        raise CampaignJsonSizeError(f"campaign JSON exceeds {MAX_CAMPAIGN_JSON_BYTES} bytes")
    return json.loads(
        source,
        object_pairs_hook=_unique_object,
        parse_constant=_reject_nonstandard_constant,
        parse_float=_parse_finite_float,
    )

def validate_campaign(data: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["root must be an object"]
    if data.get("version") != 2:
        errors.append("version must be 2")
    nodes = data.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        return errors + ["nodes must be a non-empty array"]
    start = data.get("start")
    by_id: dict[str, dict] = {}
    for index, node in enumerate(nodes):
        if not isinstance(node, dict):
            errors.append(f"nodes[{index}] must be an object")
            continue
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id.strip():
            errors.append(f"nodes[{index}].id must be a non-empty string")
            continue
        if node_id in by_id:
            errors.append(f"duplicate node id: {node_id}")
        else:
            by_id[node_id] = node
    if not isinstance(start, str) or start not in by_id:
        errors.append("start must reference an existing node")
    edges: dict[str, list[str]] = {}
    for node_id, node in by_id.items():
        targets: list[str] = []
        if "ending" in node and not isinstance(node["ending"], bool):
            errors.append(f"{node_id}.ending must be a boolean")
        if "status" in node and node["status"] != "continuation pending":
            errors.append(f"{node_id}.status has an unsupported value")
        if "next" in node:
            if not isinstance(node["next"], str) or not node["next"]:
                errors.append(f"{node_id}.next must be a non-empty node id")
            else:
                targets.append(node["next"])
        if "choices" in node:
            choices = node["choices"]
            if not isinstance(choices, dict) or not choices:
                errors.append(f"{node_id}.choices must be a non-empty object")
            else:
                for label, target in choices.items():
                    if not isinstance(label, str) or not label.strip() or not isinstance(target, str) or not target:
                        errors.append(f"{node_id}.choices contains an invalid label or target")
                    else:
                        targets.append(target)
        if node.get("ending") is True and targets:
            errors.append(f"ending node {node_id} must not have outgoing edges")
        if not targets and node.get("ending") is not True and node.get("status") != "continuation pending":
            errors.append(f"non-terminal node {node_id} has no outgoing edge or pending status")
        edges[node_id] = targets
    for source, targets in edges.items():
        for target in targets:
            if target not in by_id:
                errors.append(f"{source} references missing node {target}")
    unresolved = data.get("unresolved", [])
    if not isinstance(unresolved, list) or any(not isinstance(item, str) for item in unresolved):
        errors.append("unresolved must be an array of strings")
    if isinstance(start, str) and start in by_id and not any("references missing node" in e for e in errors):
        seen, stack = set(), [start]
        while stack:
            current = stack.pop()
            if current in seen:
                continue
            seen.add(current)
            stack.extend(edges.get(current, []))
        unreachable = sorted(set(by_id) - seen)
        if unreachable:
            errors.append("unreachable nodes: " + ", ".join(unreachable))
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("campaign", type=Path)
    args = parser.parse_args()
    try:
        data = parse_campaign_json(args.campaign.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError, DuplicateJsonKeyError, NonStandardJsonConstantError, CampaignJsonSizeError, CampaignJsonEncodingError) as exc:
        print(f"ERROR: cannot read campaign JSON: {type(exc).__name__}")
        return 2
    errors = validate_campaign(data)
    if errors:
        for error in errors:
            print(f"ERROR: {error}")
        return 1
    print(f"PASS: campaign graph valid ({len(data['nodes'])} nodes). Narrative content was not modified.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
