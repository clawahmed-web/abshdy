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
    chapters = graph.get('chapters')
    if not isinstance(chapters, list):
        raise ValueError('Graph chapters must be a list')
    if len(chapters) != 4:
        raise ValueError('Expected four chapters')
    if any(not isinstance(label, str) or not label.strip() for label in chapters):
        raise ValueError('Chapter labels must be non-empty strings')
    for node in raw_nodes:
        if not isinstance(node, dict) or not isinstance(node.get('id'), str) or not node['id'].strip():
            raise ValueError('Node IDs must be non-empty strings')
        if node['id'] != node['id'].strip():
            raise ValueError('Node IDs must not contain surrounding whitespace')
        chapter = node.get('chapter')
        if type(chapter) is not int or not 1 <= chapter <= 4:
            raise ValueError('Invalid chapter')
        ending = node.get('ending', False)
        if type(ending) is not bool:
            raise ValueError('Invalid ending flag')
        if not ending and (not isinstance(node.get('scene'), str) or not node['scene'].strip()):
            raise ValueError('Invalid scene')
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
    start = graph.get('start')
    if not isinstance(start, str) or not start or start not in nodes:
        raise ValueError('Invalid graph start node')
    ending_labels = graph.get('endingLabels')
    if not isinstance(ending_labels, dict) or any(
            not isinstance(key, str) or not key or not isinstance(value, str) or not value.strip()
            for key, value in ending_labels.items()):
        raise ValueError('Invalid ending labels')
    for node in nodes.values():
        for _, destination in node['choices']:
            if destination not in nodes:
                raise ValueError('Unknown choice destination: ' + destination)
    if 'market' not in nodes:
        raise ValueError('Missing market node')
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
    count = walk(start)
    if visited != set(nodes) or endings != set(graph['endingLabels']) or len(endings) != 5:
        raise ValueError('Unreachable nodes or ending mismatch')
    return {'paths': count, 'endings': sorted(endings), 'nodes': len(nodes),
            'planned_locations': len(scenes)}

if __name__ == '__main__':
    print(json.dumps(validate(json.loads((ROOT / 'Design/ChapterGraph.json').read_text(encoding='utf-8')),
                              (ROOT / 'Docs/WORLD_PLAN.md').read_text(encoding='utf-8')), indent=2))
