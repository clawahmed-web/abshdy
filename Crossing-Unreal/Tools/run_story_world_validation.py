#!/usr/bin/env python3
"""Run the standalone Crossing world/ChapterGraph acceptance gate."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from validate_story_world import MAX_CHAPTER_GRAPH_BYTES, load_graph_text, validate

ROOT = Path(__file__).resolve().parents[1]
EXPECTED_LOCATIONS = 69


def main() -> int:
    graph_path = ROOT / "Design" / "ChapterGraph.json"
    world_path = ROOT / "Docs" / "WORLD_PLAN.md"
    try:
        if graph_path.stat().st_size > MAX_CHAPTER_GRAPH_BYTES:
            raise ValueError(
                f"ChapterGraph JSON exceeds the {MAX_CHAPTER_GRAPH_BYTES}-byte limit"
            )
        graph = load_graph_text(graph_path.read_text(encoding="utf-8"))
        result = validate(graph, world_path.read_text(encoding="utf-8"))
        if result["planned_locations"] != EXPECTED_LOCATIONS:
            raise ValueError(
                f"Expected {EXPECTED_LOCATIONS} planned locations; "
                f"found {result['planned_locations']}"
            )
    except (OSError, ValueError, KeyError, TypeError) as exc:
        print(f"Crossing validation failed: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
