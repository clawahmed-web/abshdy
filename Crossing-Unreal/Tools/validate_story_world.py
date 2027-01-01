#!/usr/bin/env python3
"""Independent narrative/world regression; no Unreal installation needed."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def validate(graph, world):
    if not isinstance(graph, dict):
        raise ValueError('Chapter graph root must be an object')
    chapters = graph.get('chapters')
    raw_nodes = graph.get('nodes')
    if not isinstance(chapters, list) or len(chapters) != 4:
        raise ValueError('Expected four chapters')
    if not isinstance(raw_nodes, list) or not raw_nodes:
        raise ValueError('Chapter graph nodes must be a non-empty list')
    for index, node in enumerate(raw_nodes):
        if not isinstance(node, dict):
            raise ValueError(f'Node {index} must be an object')
        if not isinstance(node.get('id'), str) or not node['id']:
            raise ValueError(f'Node {index} must have a non-empty string id')
        if not isinstance(node.get('chapter'), int) or isinstance(node.get('chapter'), bool):
            raise ValueError(f'Node {node[\"id\"]} chapter must be an integer')
        if not isinstance(node.get('choices'), list):
            raise ValueError(f'Node {node[\"id\"]} choices must be a list')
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
    print(json.dumps(validate(json.loads((ROOT / 'Design/ChapterGraph.json').read_text(encoding='utf-8')),
                              (ROOT / 'Docs/WORLD_PLAN.md').read_text(encoding='utf-8')), indent=2))
