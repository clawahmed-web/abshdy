"""Generate original, deterministic opening art source assets (PNG + OBJ)."""
import argparse
import math
import random
import struct
import zlib
from pathlib import Path

SIZE = 256
SURFACES = {'Earth': (105, 72, 44), 'Sand': (190, 151, 98), 'Stone': (132, 119, 101),
            'Crop': (66, 100, 43), 'Water': (38, 105, 127), 'Wood': (112, 72, 40),
            'Gold': (171, 126, 49), 'Fabric': (112, 31, 38)}


def png(path, size, data):
    def chunk(kind, payload):
        return struct.pack('>I', len(payload)) + kind + payload + struct.pack('>I', zlib.crc32(kind + payload))
    rows = b''.join(b'\0' + data[y*size*3:(y+1)*size*3] for y in range(size))
    path.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b''))


def texture(name, base):
    rng = random.Random(730 + list(SURFACES).index(name))
    grid = [[rng.uniform(-1, 1) for _ in range(16)] for _ in range(16)]
    def noise(x, y):
        u, v = x/16, y/16
        i, j = int(u), int(v)
        a, b = u-i, v-j
        a, b = a*a*(3-2*a), b*b*(3-2*b)
        return (grid[j%16][i%16]*(1-a)+grid[j%16][(i+1)%16]*a)*(1-b)+(grid[(j+1)%16][i%16]*(1-a)+grid[(j+1)%16][(i+1)%16]*a)*b
    data = bytearray()
    for y in range(SIZE):
        for x in range(SIZE):
            n = noise(x, y)
            fine = rng.uniform(-4, 4)
            wave = math.sin(math.tau*(y/32 + .14*n))
            delta = n*22 + fine
            if name == 'Stone':
                row = y//64
                mortar = y%64 < 3 or (x+(row%2)*64)%128 < 3
                delta = -32 if mortar else delta + 5*wave
            elif name == 'Wood':
                delta += 13*math.sin(math.tau*(x/16 + .2*n))
            elif name == 'Water':
                delta = 13*wave + 8*math.sin(math.tau*(x/64+y/128)) + fine
            elif name == 'Sand':
                delta += 6*wave
            elif name == 'Crop':
                delta += 10*math.sin(math.tau*x/16)
            elif name == 'Fabric':
                delta += 4*((x+y)%2)
            data.extend(max(0, min(255, round(c+delta))) for c in base)
    return bytes(data)


def rock():
    # Irregular closed rings, triangular caps, z-up, centimetres.
    rng = random.Random(19)
    vertices = [(0, 0, -40)]
    for z, radius in [(-28, 36), (0, 50), (25, 36)]:
        for i in range(12):
            a = math.tau*i/12
            r = radius*rng.uniform(.84, 1.16)
            vertices.append((r*math.cos(a), r*.78*math.sin(a), z+rng.uniform(-3, 3)))
    vertices.append((3, -2, 39))
    faces = []
    for i in range(12):
        j = (i+1)%12
        faces.append((1, 2+j, 2+i))
        for ring in range(2):
            a, b, c, d = 2+ring*12+i, 2+ring*12+j, 14+ring*12+j, 14+ring*12+i
            faces.extend(((a,b,c),(a,c,d)))
        faces.append((26+i, 26+j, 38))
    return vertices, faces


def reeds():
    rng = random.Random(42)
    verts, faces = [], []
    for i in range(15):
        a = math.tau*i/15
        x, y = 16*math.cos(a), 16*math.sin(a)
        h = rng.uniform(35, 65)
        k = len(verts)+1
        verts.extend(((x-2,y,0),(x+2,y,0),(x+5*math.cos(a),y+5*math.sin(a),h)))
        faces.append((k,k+1,k+2))
    return verts, faces


def obj(path, vertices, faces):
    path.write_text('# Original Crossing procedural mesh, cm\n' + ''.join('v %.5f %.5f %.5f\n'%v for v in vertices) + ''.join('vt %.5f %.5f\n'%((v[0]+60)/120,(v[2]+40)/110) for v in vertices) + ''.join('f '+' '.join(f'{i}/{i}' for i in f)+'\n' for f in faces), encoding='ascii')


def generate(out):
    out.mkdir(parents=True, exist_ok=True)
    for name, base in SURFACES.items():
        png(out/f'T_{name}.png', SIZE, texture(name, base))
    for name, recipe in [('Rock', rock), ('Reeds', reeds)]:
        obj(out/f'SM_{name}.obj', *recipe())
    return sorted(out.glob('T_*.png')) + sorted(out.glob('SM_*.obj'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=Path(__file__).resolve().parents[1]/'Saved/OpeningArtSource')
    args = parser.parse_args()
    for file in generate(args.out):
        print(file.name, file.stat().st_size)
