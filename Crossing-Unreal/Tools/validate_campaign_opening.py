"""Fail-closed structural validation for the approved CampaignOpening outline.

This tool validates references and field shapes only. It does not author or
interpret narrative content and does not modify the campaign document.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

MAX_CAMPAIGN_BYTES = 1_000_000
MAX_NODES = 500
_ALLOWED_ROOT = {"version", "status", "start", "nodes", "unresolved"}
_ALLOWED_NODE = {"id", "dimension", "event", "choices", "next", "ending", "status"}


class CampaignValidationError(ValueError):
    """Raised when campaign outline data is malformed or has dangling references."""


def _unique_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise CampaignValidationError(f"duplicate JSON object key: {key}")
        result[key] = value
    return result


def validate_campaign(campaign: Any) -> dict[str, int]:
    if not isinstance(campaign, dict):
        raise CampaignValidationError("campaign root must be an object")
    unknown = set(campaign) - _ALLOWED_ROOT
    if unknown:
        raise CampaignValidationError(f"unsupported campaign fields: {sorted(unknown)}")
    version = campaign.get("version")
    if isinstance(version, bool) or version != 2:
        raise CampaignValidationError("campaign version must be integer 2")
    if not isinstance(campaign.get("status"), str) or not campaign["status"]:
        raise CampaignValidationError("campaign status must be a non-empty string")
    start = campaign.get("start")
    if not isinstance(start, str) or not start:
        raise CampaignValidationError("campaign start must be a non-empty node id")
    nodes = campaign.get("nodes")
    if not isinstance(nodes, list) or not 1 <= len(nodes) <= MAX_NODES:
        raise CampaignValidationError("campaign nodes must be a non-empty bounded array")

    by_id: dict[str, dict[str, Any]] = {}
    for index, node in enumerate(nodes):
        if not isinstance(node, dict):
            raise CampaignValidationError(f"nodes[{index}] must be an object")
        extra = set(node) - _ALLOWED_NODE
        if extra:
            raise CampaignValidationError(f"nodes[{index}] has unsupported fields: {sorted(extra)}")
        node_id = node.get("id")
        if not isinstance(node_id, str) or not node_id or len(node_id) > 100:
            raise CampaignValidationError(f"nodes[{index}].id must be a non-empty string")
        if node_id in by_id:
            raise CampaignValidationError(f"duplicate campaign node id: {node_id}")
        if "dimension" in node and (not isinstance(node["dimension"], str) or not node["dimension"]):
            raise CampaignValidationError(f"node {node_id}.dimension must be a non-empty string")
        if "event" in node and (not isinstance(node["event"], str) or len(node["event"]) > 10_000):
            raise CampaignValidationError(f"node {node_id}.event must be bounded text")
        if "status" in node and not isinstance(node["status"], str):
            raise CampaignValidationError(f"node {node_id}.status must be text")
        if "ending" in node and not isinstance(node["ending"], bool):
            raise CampaignValidationError(f"node {node_id}.ending must be boolean")
        if "next" in node and (not isinstance(node["next"], str) or not node["next"]):
            raise CampaignValidationError(f"node {node_id}.next must be a non-empty node id")
        choices = node.get("choices", {})
        if not isinstance(choices, dict) or len(choices) > 32:
            raise CampaignValidationError(f"node {node_id}.choices must be a bounded object")
        for key, target in choices.items():
            if not isinstance(key, str) or not key or not isinstance(target, str) or not target:
                raise CampaignValidationError(f"node {node_id} has an invalid choice reference")
        if node.get("ending") is True and (choices or "next" in node):
            raise CampaignValidationError(f"ending node {node_id} cannot have outgoing edges")
        by_id[node_id] = node

    if start not in by_id:
        raise CampaignValidationError(f"campaign start node does not exist: {start}")

    edge_count = 0
    ending_count = 0
    pending_count = 0
    for node_id, node in by_id.items():
        if node.get("ending") is True:
            ending_count += 1
        if node.get("status") == "continuation pending":
            pending_count += 1
        targets = list(node.get("choices", {}).values())
        if "next" in node:
            targets.append(node["next"])
        for target in targets:
            if target not in by_id:
                raise CampaignValidationError(f"node {node_id} references missing node: {target}")
        edge_count += len(targets)

    unresolved = campaign.get("unresolved", [])
    if not isinstance(unresolved, list) or any(not isinstance(item, str) or not item for item in unresolved):
        raise CampaignValidationError("campaign unresolved must be an array of non-empty strings")
    if ending_count == 0:
        raise CampaignValidationError("campaign must define at least one explicit ending")
    return {"nodes": len(nodes), "edges": edge_count, "endings": ending_count,
            "pending": pending_count, "unresolved": len(unresolved)}


def _check_json_nesting(source: str, maximum: int = 64) -> None:
    depth = 0
    in_string = False
    escaped = False
    for character in source:
        if in_string:
            if escaped:
                escaped = False
            elif character == chr(92):
                escaped = True
            elif character == '"':
                in_string = False
            continue
        if character == '"':
            in_string = True
        elif character in "[{":
            depth += 1
            if depth > maximum:
                raise CampaignValidationError("campaign JSON nesting exceeds the supported depth")
        elif character in "]}":
            depth = max(0, depth - 1)


def load_campaign_text(source: str) -> dict[str, int]:
    if not isinstance(source, str):
        raise CampaignValidationError("campaign source must be text")
    try:
        encoded = source.encode("utf-8", errors="strict")
    except UnicodeEncodeError as exc:
        raise CampaignValidationError("campaign source contains invalid Unicode") from exc
    if len(encoded) > MAX_CAMPAIGN_BYTES:
        raise CampaignValidationError("campaign source exceeds the byte limit")
    _check_json_nesting(source)
    try:
        campaign = json.loads(source, object_pairs_hook=_unique_object,
                              parse_constant=lambda value: (_ for _ in ()).throw(
                                  CampaignValidationError(f"non-standard JSON constant: {value}")))
    except json.JSONDecodeError as exc:
        raise CampaignValidationError(f"invalid campaign JSON: {exc.msg}") from exc
    except RecursionError as exc:
        raise CampaignValidationError("campaign JSON nesting exceeds the parser limit") from exc
    return validate_campaign(campaign)


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    path = root / "Design" / "CampaignOpening.json"
    try:
        raw = path.read_bytes()
        if len(raw) > MAX_CAMPAIGN_BYTES:
            raise CampaignValidationError("campaign source exceeds the byte limit")
        source = raw.decode("utf-8", errors="strict")
        counts = load_campaign_text(source)
    except (OSError, UnicodeDecodeError, CampaignValidationError) as exc:
        print(f"CampaignOpening validation failed: {exc}")
        return 1
    print("CampaignOpening validation passed: "
          f"{counts['nodes']} nodes, {counts['edges']} edges, "
          f"{counts['endings']} endings, {counts['pending']} pending nodes, "
          f"{counts['unresolved']} unresolved notes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
