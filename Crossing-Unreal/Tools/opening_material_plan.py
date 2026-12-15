"""Build conservative Rocketbox material bindings from texture and slot names."""
import re

TEXTURE = re.compile(r'^(m\d+)_(body|head|opacity)_(color|normal|specular)$', re.I)


def binding_plan(slots, textures):
    groups = {}
    for name in textures:
        match = TEXTURE.fullmatch(name)
        if not match:
            raise ValueError('Unknown texture: ' + name)
        prefix, region, channel = (s.lower() for s in match.groups())
        key = (prefix, region, channel)
        if key in groups:
            raise ValueError('Duplicate texture: ' + name)
        groups[key] = name
    prefixes = {k[0] for k in groups}
    if len(prefixes) != 1:
        raise ValueError('Expected exactly one avatar texture prefix')
    prefix = next(iter(prefixes))
    for region in ('head', 'body'):
        for channel in ('color', 'normal', 'specular'):
            if (prefix, region, channel) not in groups:
                raise ValueError('Missing texture: ' + region + '/' + channel)
    result = []
    for slot in slots:
        tokens = set(re.findall(r'[a-z]+|\d+', slot.lower()))
        matches = tokens & {'head', 'body', 'opacity', 'hair'}
        region = next(iter(matches)) if len(matches) == 1 else None
        if region == 'hair':
            region = 'opacity'
        foreign = re.findall(r'm\d+', slot.lower())
        maps = {c: n for (p, r, c), n in groups.items() if r == region}
        if any(p != prefix for p in foreign) or not maps:
            maps = {}
        result.append({'slot': slot, 'region': region, 'textures': maps,
                       'review_required': not bool(maps) or region == 'opacity'})
    return result


def self_test():
    names = [f'm002_{r}_{c}' for r in ('head', 'body') for c in ('color', 'normal', 'specular')]
    names.append('m002_opacity_color')
    rows = binding_plan(['m002_head', 'body', 'hair', 'head_body', 'm003_head', 'unknown'], names)
    assert rows[0]['textures']['color'] == 'm002_head_color'
    assert rows[1]['textures']['normal'] == 'm002_body_normal'
    assert rows[2]['review_required'] and rows[2]['textures']['color'] == names[-1]
    assert all(not row['textures'] for row in rows[3:])
    assert not binding_plan(['hair'], names[:-1])[0]['textures']
    for invalid in (names[:-2], names + [names[0]], names + ['m003_head_color'], []):
        try:
            binding_plan(['head'], invalid)
        except ValueError:
            continue
        raise AssertionError('Invalid catalog accepted')
    print('9 material-plan checks passed')


if __name__ == '__main__':
    self_test()
