"""Bounded, dimensionless face offsets; no Blender dependency."""
import math


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x-a)/(b-a)))
    return t*t*(3-2*t)


def offsets(x, y, z, head_weight):
    """Coordinates in eye-span units: left, forward, up from eye midpoint."""
    if not all(math.isfinite(v) for v in (x,y,z,head_weight)) or not 0 <= head_weight <= 1:
        raise ValueError('Invalid facial coordinates/weight')
    mask = head_weight * smooth(-.45,.05,y) * (1-smooth(.85,1.35,abs(x)))
    jaw = mask * smooth(-1.85,-1.3,z) * (1-smooth(-.65,-.25,z))
    cheek = mask * smooth(-.9,-.55,z) * (1-smooth(-.15,.2,z)) * smooth(.25,.65,abs(x))
    return ((.045*x*jaw,0.,-.025*jaw), (.025*x*cheek,.035*cheek,0.))
