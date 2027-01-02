#!/usr/bin/env python3
"""Independent narrative/world regression; no Unreal installation needed."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def validate(graph, world):
    if not isinstance(graph, dict):
        raise ValueError('Graph must be an object')
    if not isinstance(world, str):
        raise ValueError('World plan must be text')
    raw_nodes = graph.get('nodes')
    if not isinstance(raw_nodes, list):
        raise ValueError('Graph nodes must be a list')
    if not isinstance(graph.get('chapters'), list):
        raise ValueError('Graph chapters must be a list')
    for node in raw_nodes:
        if not isinstance(node, dict) or not isinstance(node.get('id'), str) or not node['id']:
            raise ValueError('Node IDs must be non-empty strings')
        choices = node.get('choices')
        if not isinstance(choices, list):
            raise ValueError('Node choices must be a list')
        for choice in choices:
            if (not isinstance(choice, (list, tuple)) or len(choice) != 2 or
                    not isinstance(choice[0], str) or not choice[0] or
                    not isinstance(choice[1], str) or not choice[1]):
                raise ValueError('Choice labels and destinations must be non-empty strings')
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
