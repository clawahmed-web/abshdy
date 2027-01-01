#!/usr/bin/env python3
"""Independent narrative/world regression; no Unreal installation needed."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAX_CHAPTER_GRAPH_BYTES = 1_000_000


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON object key: " + key)
        result[key] = value
    return result


def _reject_nonstandard_constant(value):
    raise ValueError("Non-standard JSON numeric constant: " + value)


def load_graph_text(source):
    """Load bounded ChapterGraph JSON with strict keys and numeric constants."""
    if not isinstance(source, str):
        raise ValueError("ChapterGraph JSON must be text")
    try:
        source_size = len(source.encode("utf-8"))
    except UnicodeEncodeError as exc:
        raise ValueError("ChapterGraph JSON is not valid UTF-8 text") from exc
    if source_size > MAX_CHAPTER_GRAPH_BYTES:
        raise ValueError(
            f"ChapterGraph JSON exceeds the {MAX_CHAPTER_GRAPH_BYTES}-byte limit"
        )
    try:
        graph = json.loads(source, object_pairs_hook=_unique_object,
                           parse_constant=_reject_nonstandard_constant)
    except RecursionError as exc:
        raise ValueError("ChapterGraph JSON nesting exceeds the supported limit") from exc
    if not isinstance(graph, dict):
        raise ValueError("ChapterGraph JSON root must be an object")
    return graph


def _validate_graph_document_shape(graph):
    """Reject malformed ChapterGraph container and node shapes predictably."""
    if not isinstance(graph, dict):
        raise ValueError("ChapterGraph root must be an object")
    if graph.get("version") != 1 or isinstance(graph.get("version"), bool):
        raise ValueError("ChapterGraph version must be 1")
    if not isinstance(graph.get("start"), str) or not graph["start"]:
        raise ValueError("ChapterGraph start must be a non-empty string")
    if not isinstance(graph.get("chapters"), list):
        raise ValueError("ChapterGraph chapters must be an array")
    if not isinstance(graph.get("endingLabels"), dict):
        raise ValueError("ChapterGraph endingLabels must be an object")
    nodes = graph.get("nodes")
    if not isinstance(nodes, list):
        raise ValueError("ChapterGraph nodes must be an array")
    for index, node in enumerate(nodes):
        prefix = f"ChapterGraph nodes[{index}]"
        if not isinstance(node, dict):
            raise ValueError(prefix + " must be an object")
        if not isinstance(node.get("id"), str) or not node["id"]:
            raise ValueError(prefix + ".id must be a non-empty string")
        chapter = node.get("chapter")
        if not isinstance(chapter, int) or isinstance(chapter, bool):
            raise ValueError(prefix + ".chapter must be an integer")
        choices = node.get("choices")
        if not isinstance(choices, list):
            raise ValueError(prefix + ".choices must be an array")
        if "ending" in node and not isinstance(node["ending"], bool):
            raise ValueError(prefix + ".ending must be a boolean")
        if not node.get("ending") and (not isinstance(node.get("scene"), str) or not node["scene"]):
            raise ValueError(prefix + ".scene must be a non-empty string")
        for choice_index, choice in enumerate(choices):
            if (not isinstance(choice, (list, tuple)) or len(choice) != 2 or
                    not all(isinstance(part, str) and part for part in choice)):
                raise ValueError(
                    f"{prefix}.choices[{choice_index}] must contain non-empty string key and destination"
                )


def validate(graph, world):
    _validate_graph_document_shape(graph)
    scenes = re.findall(r'\(([A-Za-z][A-Za-z0-9]*)\)', world.split('## Deferred')[0])
    nodes = {n['id']: n for n in graph['nodes']}
    if len(nodes) != len(graph['nodes']) or len(scenes) != len(set(scenes)):
        raise ValueError('Duplicate node or scene')
    if len(graph['chapters']) != 4:
        raise ValueError('Expected four chapters')
    if dict(nodes['market']['choices']) != {'intervene': 'yemen', 'leave': 'aseel'}:
        raise ValueError('Market routing changed')
    endings, visited = set(), set()
    def walk(node_id, trail=()):
        if node_id in trail:
            raise ValueError('Cycle: ' + node_id)
        n = nodes[node_id]
        visited.add(node_id)
        if not 1 <= n['chapter'] <= 4:
            raise ValueError('Invalid chapter')
        if n.get('ending'):
            if n['choices'] or n['chapter'] != 4:
                raise ValueError('Invalid ending')
            endings.add(node_id)
            return 1
        if n['scene'] not in scenes or not n['choices']:
            raise ValueError('Missing scene or choice: ' + node_id)
        if len(dict(n['choices'])) != len(n['choices']):
            raise ValueError('Duplicate choice')
        return sum(walk(dest, trail + (node_id,)) for _, dest in n['choices'])
    count = walk(graph['start'])
    if visited != set(nodes) or endings != set(graph['endingLabels']) or len(endings) != 5:
        raise ValueError('Unreachable nodes or ending mismatch')
    return {'paths': count, 'endings': sorted(endings), 'nodes': len(nodes),
            'planned_locations': len(scenes)}


if __name__ == '__main__':
    graph_path = ROOT / 'Design' / 'ChapterGraph.json'
    graph = load_graph_text(graph_path.read_text(encoding='utf-8'))
    print(json.dumps(validate(graph, (ROOT / 'Docs' / 'WORLD_PLAN.md').read_text(encoding='utf-8')), indent=2))
