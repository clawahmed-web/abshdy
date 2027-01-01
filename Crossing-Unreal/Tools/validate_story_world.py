#!/usr/bin/env python3
"""Independent narrative/world regression; no Unreal installation needed."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON object key: " + key)
        result[key] = value
    return result


def load_graph_text(source):
    """Parse untrusted graph JSON while rejecting duplicate keys at every depth."""
    return json.loads(source, object_pairs_hook=_unique_object)


def validate(graph, world):
    if not isinstance(graph, dict):
        raise ValueError('Chapter graph root must be an object')
    chapters = graph.get('chapters')
    raw_nodes = graph.get('nodes')
    if not isinstance(chapters, list) or len(chapters) != 4:
        raise ValueError('Expected four chapters')
    if not isinstance(raw_nodes, list) or not raw_nodes:
        raise ValueError('Chapter graph nodes must be a non-empty list')
    if not isinstance(graph.get('start'), str) or not graph['start']:
        raise ValueError('Chapter graph start must be a non-empty node id')
    ending_labels = graph.get('endingLabels')
    if not isinstance(ending_labels, dict) or not ending_labels or any(
        not isinstance(key, str) or not key or not isinstance(label, str) or not label
        for key, label in ending_labels.items()
    ):
        raise ValueError('Ending labels must be a non-empty string mapping')
    node_ids = set()
    for index, node in enumerate(raw_nodes):
        if not isinstance(node, dict):
            raise ValueError(f'Node {index} must be an object')
        node_id = node.get('id')
        if not isinstance(node_id, str) or not node_id:
            raise ValueError(f'Node {index} must have a non-empty string id')
        if node_id in node_ids:
            raise ValueError('Duplicate node id: ' + node_id)
        node_ids.add(node_id)
        if not isinstance(node.get('chapter'), int) or isinstance(node.get('chapter'), bool):
            raise ValueError(f"Node {node_id} chapter must be an integer")
        if not isinstance(node.get('choices'), list):
            raise ValueError(f"Node {node_id} choices must be a list")
    if graph['start'] not in node_ids:
        raise ValueError('Start node does not exist')
    for node in raw_nodes:
        node_id = node['id']
        if node.get('ending'):
            if node['choices'] or node['chapter'] != 4:
                raise ValueError('Invalid ending: ' + node_id)
            continue
        scene = node.get('scene')
        if not isinstance(scene, str) or not scene:
            raise ValueError('Missing scene: ' + node_id)
        if not node['choices']:
            raise ValueError('Missing choice: ' + node_id)
        choice_ids = set()
        for index, choice in enumerate(node['choices']):
            if not isinstance(choice, (list, tuple)) or len(choice) != 2:
                raise ValueError(f'Node {node_id} choice {index} must be a pair')
            choice_id, destination = choice
            if not isinstance(choice_id, str) or not choice_id or not isinstance(destination, str) or not destination:
                raise ValueError(f'Node {node_id} choice {index} must contain non-empty string ids')
            if choice_id in choice_ids:
                raise ValueError('Duplicate choice in node: ' + node_id)
            choice_ids.add(choice_id)
            if destination not in node_ids:
                raise ValueError(f'Node {node_id} choice target does not exist: ' + destination)
    scenes = re.findall(r'\(([A-Za-z][A-Za-z0-9]*)\)', world.split('## Deferred')[0])
    nodes = {n['id']: n for n in graph['nodes']}
    if len(scenes) != len(set(scenes)):
        raise ValueError('Duplicate scene')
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
    print(json.dumps(validate(load_graph_text(graph_path.read_text(encoding='utf-8')),
                              (ROOT / 'Docs' / 'WORLD_PLAN.md').read_text(encoding='utf-8')), indent=2))
