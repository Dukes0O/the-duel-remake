"""PEOPLE-TRIAL, way B: a person on a jointed base body, dressed and faced from photographs.

The base is Quaternius's CC0 "Universal Base Characters [Standard]" (read from DUEL_ART_LIBRARY as
tools/blender/rescue-people.py reads it; nothing from the library is copied into the repository).
Its head and hands are kept, fitted to the person's photographs. Every garment is a shell measured
from the same photographs: a ring every few centimetres, as wide as the front photograph and as deep
as the side photographs show it there. Each shell is bound to the base body's joints, renamed to the
names the game drives (src/world/story-people-view.js), so a sleeve bends at the elbow with the arm.
One picture wraps the whole person: every point takes the photographs it faces, and a point no
photograph sees (the coat behind the hanging arm) repeats the cloth beside it.

A new person is a new row in PEOPLE: photographs, joints read off the front photograph, and a list
of shells. Output: public/assets/models/wasteland/trial/<row's out>. Metres, glTF +Y up, facing +Z.

blender -b --factory-startup -t 2 --python tools/blender/people-trial-b.py -- --root . [--only clinker] [--render DIR]
"""
import argparse
import json
import math
import os
import sys
import zipfile
from pathlib import Path

PEOPLE = {
    'clinker': {
        'out': 'clinker-b.glb', 'base': 'Male', 'height': 1.83,
        'photos': 'night-1/clinker-{}.jpg',
        # View: centre column, ground row, crown row (the measures tools/blender/night-1.py uses).
        'views': {'front': (319, 613, 13), 'rear': (319, 625, 15), 'side': (264, 614, 13), 'left': (263, 625, 15)},
        'air': {'front': [(319, 510)], 'rear': [(319, 510)]},
        'tolerance': 36,
        # Joints: column and row on the front photograph, then metres behind the side photograph's centre line.
        # L is the side at the left of the front photograph, which is the game's L (x below zero).
        'joints': {
            'pelvis': (319, 300, .02), 'chest': (319, 244, .015),
            'shoulderL': (263, 128, .055), 'shoulderR': (377, 128, .055),
            'elbowL': (232, 214, .045), 'elbowR': (404, 214, .045),
            'wristL': (208, 293, -.02), 'wristR': (426, 293, -.02),
            'tipL': (203, 350, -.05), 'tipR': (425, 350, -.05),
            'hipL': (290, 301, .02), 'hipR': (348, 301, .02),
            'kneeL': (273, 448, .01), 'kneeR': (362, 448, .01),
            'ankleL': (259, 584, .04), 'ankleR': (377, 584, .04),
        },
        # Head: the chin's row, the row the neck runs down to inside the collar, then the neck's half width at
        # the chin (metres) and how much it widens for each metre below.
        'head': {'chin': 80, 'neck_to': 114, 'neck': (.064, .15)},
        # Gloves: where each hand is on each photograph (left column, top row, right column, bottom row).
        'hands': {'scale': 1.05, 'curl': 1.0, 'glove': .004, 'photo': {
            'front': {'L': (192, 293, 227, 353), 'R': (408, 293, 444, 353)},
            'rear': {'L': (406, 296, 442, 357), 'R': (187, 296, 223, 357)},
            'side': (231, 289, 275, 351), 'left': (264, 294, 309, 358)}},
        # Shells: a `column` is measured row by row down the photographs, a `limb` across the limb between its
        # joints. `collar` is the drop at the throat, the rise at the nape and how far the back is drawn in to the
        # neck (metres). `slits` are the rows where the front opening and the back vent begin; `follow` is how far
        # the skirt's front and back go with the thighs.
        'shells': [
            {'name': 'coat', 'kind': 'column', 'rows': (92, 432), 'around': 24, 'power': 2.5, 'limit': 'armpits',
             'collar': (.03, .03, .018), 'weights': 'trunk', 'vent': .03, 'follow': (1., .5), 'slits': {'front': 300, 'back': 328},
             'caps': {'top': (.82, .015)}, 'avoid': 'hands'},
            {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
             'around': 12, 'depth': 1.0, 'weights': 'arm', 'caps': {'bottom': (.86, .02)}},
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (330, 607), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 442, 'around': 12, 'power': 2.3, 'depth': .9, 'weights': 'leg', 'sole': True,
             'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        # The game multiplies today's Clinker by this colour (story-people-view.js); here the file carries it.
        'tint': (.35, .38, .40), 'atlas': 1024, 'quality': 84, 'max_triangles': 8000, 'max_bytes': 427816,
    },
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--only', default='')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/trial'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / row['out']) for row in PEOPLE.values()]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

import bpy
import numpy as np
from mathutils import Matrix, Vector
from photo_model import Photo, shrink
from hull_model import View

LIBRARY = Path(os.environ.get('DUEL_ART_LIBRARY', 'C:/Users/kyleb/dev/art-library'))
BASE_ZIP = LIBRARY / 'quaternius-universal-base-characters-standard' / 'Standard.zip'
CACHE = root / 'art-build/people-trial/_base'
# What is known of each base body: the chin's height, and which way its side names run.
BASES = {'Male': {'chin': 1.575, 'sides': {'l': 'R', 'r': 'L'}}}
# The joints the game drives on a story person, and which shot joints each bone runs between.
STORY_RIG = [
    ('root', None, 'ground', 'pelvis'), ('pelvis', 'root', 'pelvis', 'chest'), ('chest', 'pelvis', 'chest', 'neck'),
    ('neck', 'chest', 'neck', 'head'), ('head', 'neck', 'head', 'crown'),
    *[row for s in 'LR' for row in (
        ('upper_arm.' + s, 'chest', 'shoulder' + s, 'elbow' + s), ('forearm.' + s, 'upper_arm.' + s, 'elbow' + s, 'wrist' + s),
        ('hand.' + s, 'forearm.' + s, 'wrist' + s, 'tip' + s), ('thigh.' + s, 'pelvis', 'hip' + s, 'knee' + s),
        ('shin.' + s, 'thigh.' + s, 'knee' + s, 'ankle' + s), ('foot.' + s, 'shin.' + s, 'ankle' + s, 'toe' + s))],
]
CURL = {'index': (15, 45, 30), 'middle': (18, 48, 32), 'ring': (22, 50, 34), 'pinky': (26, 52, 34), 'thumb': (5, 12, 10)}
Y = np.array((0., 1., 0.))


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grow(mask, passes):
    out = mask.copy()
    for _ in range(passes):
        out = out | np.roll(out, 1, 0) | np.roll(out, -1, 0) | np.roll(out, 1, 1) | np.roll(out, -1, 1)
    return out


# ---------------------------------------------------------------------------
# The photographs

class Shot:
    NORMALS = {'front': (0, -1, 0), 'rear': (0, 1, 0), 'side': (1, 0, 0), 'left': (-1, 0, 0)}

    def __init__(self, name, path, measures, height, air, tolerance):
        self.name = name
        self.centre, self.ground, self.crown = measures
        self.scale = height / (self.ground - self.crown)
        self.photo = Photo(path)
        w, h = self.photo.w, self.photo.h
        ground = self.ground

        def trim(mask):
            mask[ground:, :] = False
            return mask
        seeds = [(8, 8), (w - 15, 8), (8, h - 22), (w - 15, h - 22), *air]
        self.normal = np.array(self.NORMALS[name], float)
        self.mask = View(name, self.photo, seeds, None, self.NORMALS[name], trim, tolerance=tolerance).mask
        # The outline's own rim is half studio. Repeat the subject outward from two pixels inside it, so a sample
        # on the rim or a pixel wide of it is still cloth.
        self.photo.bleed(shrink(self.mask, 2))
        self.rgb = self.photo.rgb().astype(np.float32)
        self.near = grow(self.mask, 3)
        self.buffer = None

    def px(self, points):
        points = np.asarray(points, float)
        across = {'front': points[..., 0], 'rear': -points[..., 0], 'side': points[..., 1], 'left': -points[..., 1]}[self.name]
        return self.centre + across / self.scale, self.ground - points[..., 2] / self.scale

    def run(self, row, col, reach=8):
        """The subject's unbroken run of pixels on this row at (or within `reach` of) this column."""
        row = int(round(row))
        if row < 0 or row >= self.mask.shape[0]:
            return None
        line = self.mask[row]
        col = int(np.clip(round(col), 0, len(line) - 1))
        if not line[col]:
            cols = np.flatnonzero(line)
            if not len(cols) or np.abs(cols - col).min() > reach:
                return None
            col = int(cols[np.abs(cols - col).argmin()])
        lo = hi = col
        while lo > 0 and line[lo - 1]:
            lo -= 1
        while hi < len(line) - 1 and line[hi + 1]:
            hi += 1
        return lo, hi + 1

    def depth_run(self, z, behind):
        """How far the subject reaches in front of and behind the centre line at this height, in metres."""
        run = self.run(self.ground - z / self.scale, self.centre + (behind if self.name == 'side' else -behind) / self.scale)
        if run is None:
            return None
        lo, hi = ((run[0] - self.centre) * self.scale, (run[1] - self.centre) * self.scale)
        return (lo, hi) if self.name == 'side' else (-hi, -lo)

    def sample(self, col, row):
        h, w = self.rgb.shape[:2]
        col = np.clip(col, 0, w - 1.001)
        row = np.clip(row, 0, h - 1.001)
        c0, r0 = np.floor(col).astype(int), np.floor(row).astype(int)
        fc, fr = (col - c0)[:, None], (row - r0)[:, None]
        return ((self.rgb[r0, c0] * (1 - fc) + self.rgb[r0, c0 + 1] * fc) * (1 - fr) +
                (self.rgb[r0 + 1, c0] * (1 - fc) + self.rgb[r0 + 1, c0 + 1] * fc) * fr)

    def solid(self, col, row):
        h, w = self.near.shape
        c, r = np.round(col).astype(int), np.round(row).astype(int)
        inside = (c >= 0) & (r >= 0) & (c < w) & (r < h)
        out = np.zeros(len(c), bool)
        out[inside] = self.near[r[inside], c[inside]]
        return out


class Person:
    def __init__(self, key, spec):
        self.key, self.spec = key, spec
        folder = root / 'tools/blender/references'
        self.shots = {name: Shot(name, folder / spec['photos'].format(name), measures, spec['height'],
                                 spec.get('air', {}).get(name, []), spec.get('tolerance', 26))
                      for name, measures in spec['views'].items()}
        front = self.shots['front']
        self.joints = {name: np.array(((col - front.centre) * front.scale, behind, (front.ground - row) * front.scale))
                       for name, (col, row, behind) in spec['joints'].items()}
        self.joints['ground'] = np.zeros(3)
        self.joints['crown'] = np.array((0, 0, spec['height']))
        for side in 'LR':
            self.joints['toe' + side] = self.joints['ankle' + side] * (1, 1, 0) + (0, -.2, .02)
        self.parts = []
        self.caps = {'verts': [], 'faces': [], 'weights': []}

    def z(self, row):
        return (self.shots['front'].ground - row) * self.shots['front'].scale

    def depth(self, z, behind=0.):
        runs = [run for run in (self.shots[name].depth_run(z, behind) for name in ('side', 'left') if name in self.shots) if run]
        if not runs:
            return None
        return float(np.mean([r[0] for r in runs])), float(np.mean([r[1] for r in runs]))


# ---------------------------------------------------------------------------
# Meshes

def make_object(name, verts, faces, weights, uvs):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for bone, values in weights.items():
        group = obj.vertex_groups.new(name=bone)
        for index in np.flatnonzero(np.asarray(values) > 1e-4):
            group.add([int(index)], float(values[index]), 'REPLACE')
    mesh.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(uvs, np.float32).ravel())
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    return obj


def read_object(obj):
    mesh = obj.data
    verts = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', verts)
    names = {group.index: group.name for group in obj.vertex_groups}
    weights = {name: np.zeros(len(mesh.vertices)) for name in names.values()}
    for vertex in mesh.vertices:
        for group in vertex.groups:
            weights[names[group.group]][vertex.index] = group.weight
    return verts.reshape(-1, 3), [tuple(p.vertices) for p in mesh.polygons], weights


def triangles(obj):
    """Positions, normals and picture coordinates of each triangle's three corners."""
    mesh = obj.data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    corner = np.empty(count * 3, np.int32)
    loop = np.empty(count * 3, np.int32)
    mesh.loop_triangles.foreach_get('vertices', corner)
    mesh.loop_triangles.foreach_get('loops', loop)
    co = np.empty(len(mesh.vertices) * 3)
    normal = np.empty(len(mesh.vertices) * 3)
    uv = np.empty(len(mesh.loops) * 2)
    mesh.vertices.foreach_get('co', co)
    mesh.vertices.foreach_get('normal', normal)
    mesh.uv_layers[0].data.foreach_get('uv', uv)
    return (co.reshape(-1, 3)[corner].reshape(count, 3, 3), normal.reshape(-1, 3)[corner].reshape(count, 3, 3),
            uv.reshape(-1, 2)[loop].reshape(count, 3, 2))


def raster(xy, values, shape, nearest=None):
    """Fill each triangle's pixels with its corners' values. With `nearest`, keep the largest of that value (a depth buffer)."""
    height, width = shape
    out = np.zeros((height, width, values.shape[2]), np.float32)
    hit = np.zeros((height, width), bool)
    best = np.full((height, width), -1e9, np.float32)
    for tri, value in zip(xy, values):
        (x0, y0), (x1, y1), (x2, y2) = tri
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        left, right = max(int(math.floor(tri[:, 0].min() - 1)), 0), min(int(math.ceil(tri[:, 0].max() + 1)), width - 1)
        top, bottom = max(int(math.floor(tri[:, 1].min() - 1)), 0), min(int(math.ceil(tri[:, 1].max() + 1)), height - 1)
        if right < left or bottom < top:
            continue
        gx, gy = np.meshgrid(np.arange(left, right + 1) + .5, np.arange(top, bottom + 1) + .5)
        w1 = ((gx - x0) * (y2 - y0) - (x2 - x0) * (gy - y0)) / area
        w2 = ((x1 - x0) * (gy - y0) - (gx - x0) * (y1 - y0)) / area
        w0 = 1 - w1 - w2
        # Half a pixel of overlap closes the seams between neighbouring triangles.
        slack = .6 / max(math.sqrt(abs(area)), 1e-6)
        inside = (w0 >= -slack) & (w1 >= -slack) & (w2 >= -slack)
        pixels = w0[..., None] * value[0] + w1[..., None] * value[1] + w2[..., None] * value[2]
        view_hit, view_out, view_best = hit[top:bottom + 1, left:right + 1], out[top:bottom + 1, left:right + 1], best[top:bottom + 1, left:right + 1]
        if nearest is not None:
            inside &= pixels[..., nearest] > view_best
            view_best[inside] = pixels[..., nearest][inside]
        else:
            # A pixel well inside one triangle is not overwritten by a neighbour's overlap.
            centre = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            inside &= centre | ~view_hit
        view_out[inside] = pixels[inside]
        view_hit[inside] = True
    return out, hit


def tube(rings, uv_rows, uv_cols=None, skip=()):
    """Quads between successive rings of points (rings x around x 3), wound to face outward. No quads at `skip`."""
    count, around = rings.shape[:2]
    if uv_cols is None:
        uv_cols = np.arange(around + 1) / around
    faces, uvs = [], []
    for i in range(count - 1):
        for k in range(around):
            if k in skip:
                continue
            j = (k + 1) % around
            faces.append((i * around + k, (i + 1) * around + k, (i + 1) * around + j, i * around + j))
            uvs += [(uv_cols[k], uv_rows[i]), (uv_cols[k], uv_rows[i + 1]), (uv_cols[k + 1], uv_rows[i + 1]), (uv_cols[k + 1], uv_rows[i])]
    return rings.reshape(-1, 3), faces, np.array(uvs)


def section(centre, e1, e2, a, b, around, power):
    angle = 2 * math.pi * np.arange(around) / around
    c, s = np.cos(angle), np.sin(angle)
    return (centre + np.outer(np.sign(c) * np.abs(c) ** (2 / power) * a, e1) + np.outer(np.sign(s) * np.abs(s) ** (2 / power) * b, e2))


def thin(rows, tolerance, gap, key):
    """Keep only the rings the outline needs: none is further than `tolerance` from the kept shape."""
    values = np.array([key(row) for row in rows], float)
    keep = {0, len(rows) - 1}
    stack = [(0, len(rows) - 1)]
    while stack:
        i, j = stack.pop()
        if j - i < 2:
            continue
        t = (values[i + 1:j, :1] - values[i, 0]) / (values[j, 0] - values[i, 0])
        error = np.abs(values[i + 1:j, 1:] - (values[i, 1:] + t * (values[j, 1:] - values[i, 1:]))).max(axis=1)
        k = i + 1 + int(error.argmax())
        if error.max() <= tolerance:
            if abs(values[j, 0] - values[i, 0]) <= gap:
                continue
            k = (i + j) // 2
        keep.add(k)
        stack += [(i, k), (k, j)]
    return [rows[i] for i in sorted(keep)]


def add_caps(person, rings, weights, caps):
    """Close a shell's ends a little way inside, so an open cuff, collar or hem shows a dark inside and never the sky."""
    around = rings.shape[1]
    store = person.caps
    for end, (scale, inset) in caps.items():
        ring = rings[0] if end == 'top' else rings[-1]
        inward = unit(rings[1].mean(0) - rings[0].mean(0)) if end == 'top' else unit(rings[-2].mean(0) - rings[-1].mean(0))
        index = np.arange(around) + (0 if end == 'top' else (len(rings) - 1) * around)
        centre = ring.mean(0)
        inner = centre + (ring - centre) * scale + inward * inset
        base = len(store['verts'])
        store['verts'] += [*ring, *inner, centre + inward * inset]
        row = {bone: values[index] for bone, values in weights.items()}
        store['weights'] += [{bone: float(values[k]) for bone, values in row.items()} for k in range(around)] * 2
        store['weights'].append({bone: float(values.mean()) for bone, values in row.items()})
        for k in range(around):
            j = (k + 1) % around
            a, b, c, d, hub = base + k, base + j, base + around + j, base + around + k, base + 2 * around
            if end == 'top':
                store['faces'] += [(a, b, c, d), (d, c, hub)]
            else:
                store['faces'] += [(b, a, d, c), (c, d, hub)]


def column(person, spec, side=''):
    """An upright shell: at each height, as wide as the front photograph and as deep as the side photographs."""
    front = person.shots['front']
    joints = person.joints
    guide = [joints[name + side] for name in spec.get('guide', ())]

    def guide_at(z):
        if not guide:
            return 0., 0.
        zs = [p[2] for p in guide][::-1]
        return float(np.interp(z, zs, [p[0] for p in guide][::-1])), float(np.interp(z, zs, [p[1] for p in guide][::-1]))

    limits = armpits(person) if spec.get('limit') == 'armpits' else None
    rows, last = [], None
    for row in np.arange(spec['rows'][0], spec['rows'][1] + .01, 2):
        z = person.z(row)
        measured = max(row, spec.get('hold_above', row))
        mz = person.z(measured)
        gx, gy = guide_at(mz)
        run = front.run(measured, front.centre + gx / front.scale)
        deep = person.depth(mz, gy)
        if run is None or deep is None:
            assert last, f'{spec["name"]}{side}: nothing on the photographs at row {row}'
            x0, x1, y0, y1 = last
        else:
            x0, x1 = (run[0] - front.centre) * front.scale, (run[1] - front.centre) * front.scale
            y0, y1 = deep
            if limits:
                x0, x1 = max(x0, limits['L'](measured)), min(x1, limits['R'](measured))
            if last and max(abs(x0 - last[0]), abs(x1 - last[1])) > .05:
                print(f'  {spec["name"]}{side}: held the outline at row {row} (it jumped {max(abs(x0 - last[0]), abs(x1 - last[1])):.3f} m)')
                x0, x1 = last[0], last[1]
        last = (x0, x1, y0, y1)
        shift = guide_at(z)[0] - gx
        middle, half = (y0 + y1) / 2, (y1 - y0) / 2 * spec.get('depth', 1)
        rows.append((z, x0 + shift, x1 + shift, middle - half, middle + half))
    if spec.get('sole'):
        rows.append((0., *rows[-1][1:]))
    rows = thin(rows, .004, .07, lambda r: r)
    rings = np.array([section(np.array(((x0 + x1) / 2, (y0 + y1) / 2, z)), np.array((1., 0, 0)), Y, (x1 - x0) / 2, (y1 - y0) / 2,
                              spec['around'], spec['power']) for z, x0, x1, y0, y1 in rows])
    if spec.get('collar'):
        # A collar's edge slopes: lower at the throat and higher at the nape than at the sides, where it was measured.
        # The slope is one flat plane, so the dark lid inside the collar stays hidden behind the edge from the side.
        top, fade = rings[0, 0, 2], .08
        # The third number draws the back of the collar in against the neck, where the outline measured its thickness.
        drop, rise, hug = spec['collar']
        y0, y1 = rows[0][3], rows[0][4]
        for ring, row in zip(rings, rows):
            back, hold = np.clip((ring[:, 1] - y0) / (y1 - y0), 0, 1), max(0, 1 - (top - row[0]) / fade)
            ring[:, 2] += (-drop + (drop + rise) * back) * hold
            ring[:, 1] -= hug * np.clip(2 * back - 1, 0, 1) * hold
    # A vent is a real slit: the ring's point there is doubled, one for each side, with no cloth between the two.
    around, columns, skip, hard = spec['around'], [], set(), []
    slits = {around // 4: ('back', 0., 1.), 3 * around // 4: ('front', 1., 0.)} if spec.get('slits') else {}
    for k in range(around):
        columns.append(k)
        if k in slits and slits[k][0] in spec['slits']:
            name, first, second = slits[k]
            below = person.z(spec['slits'][name])
            hard += [(len(columns) - 1, first, below), (len(columns), second, below)]
            skip.add(len(columns) - 1)
            columns.append(k)
    return finish_shell(person, spec, side, rings[:, columns], None, None, (np.array(columns + [around]) / around, skip, hard))


def armpits(person):
    """Above the armpit the front photograph's outline is trunk and arms together: stop the trunk at the shoulder joint."""
    front = person.shots['front']
    limits = {}
    for side, sign in (('L', -1), ('R', 1)):
        shoulder, elbow, wrist = (front.px(person.joints[name + side]) for name in ('shoulder', 'elbow', 'wrist'))
        rows = [float(p[1]) for p in (shoulder, elbow, wrist)]
        cols = [float(p[0]) for p in (shoulder, elbow, wrist)]
        pit = None
        for row in range(int(rows[0]), int(rows[2])):
            run = front.run(row, front.centre)
            arm = np.interp(row, rows, cols)
            if run and not run[0] <= arm < run[1]:
                pit = (row, run[0] if side == 'L' else run[1])
                break
        assert pit, 'no air between arm and trunk on the front photograph'
        top = cols[0] + sign * .015 / front.scale
        print(f'  armpit {side}: row {pit[0]}, column {pit[1]}')
        limits[side] = lambda row, pit=pit, top=top, start=rows[0], sign=sign: (
            (np.interp(row, [start, pit[0]], [top, pit[1]]) - front.centre) * front.scale if row <= pit[0] else sign * 9.)
    return limits


def limb(person, spec, side):
    """A shell along a limb: each ring is as wide as the limb is on the front photograph, measured across the limb."""
    front = person.shots['front']
    points = [person.joints[name + side] for name in spec['joints']]
    points.append(points[-1] + unit(points[-1] - points[-2]) * spec.get('extend', 0))
    lengths = np.cumsum([0] + [np.linalg.norm(b - a) for a, b in zip(points, points[1:])])
    stations = []
    for s in np.arange(0, lengths[-1] + .001, .0125):
        i = min(int(np.searchsorted(lengths, s, 'right')) - 1, len(points) - 2)
        t = unit(points[i + 1] - points[i])
        centre = points[i] + t * (s - lengths[i])
        e1 = unit(np.cross(t, Y))
        col, row = front.px(centre)
        step = np.array((e1[0], -e1[2])) / front.scale
        step /= np.linalg.norm(step)
        found = []
        for sign in (1, -1):
            reach = None
            for k in range(1, 60):
                c, r = int(round(col + sign * step[0] * k / 2)), int(round(row + sign * step[1] * k / 2))
                if not front.mask[r, c]:
                    reach = (k - 1) / 2
                    break
            found.append(reach)
        if found[0] is not None and found[1] is not None:
            a = (found[0] + found[1]) / 2 * front.scale
            centre = centre + e1 * (found[0] - found[1]) / 2 * front.scale
        else:
            a = (found[0] if found[0] is not None else found[1] if found[1] is not None else 0) * front.scale
        stations.append([s, centre, t, e1, a])
    widths = np.array([st[4] for st in stations])
    widths[widths == 0] = np.median(widths[widths > 0])
    widths = np.median(np.stack([np.roll(widths, 1), widths, np.roll(widths, -1)]), axis=0)
    widths[[0, -1]] = widths[[1, -2]]
    for station, a in zip(stations, widths):
        station[4] = float(a)
    stations = thin(stations, .003, .05, lambda st: (st[0], st[4], *st[1]))
    # The limb starts as a dome inside the trunk, so the shoulder turns like a ball in a socket.
    s0, c0, t0, e0, a0 = stations[0]
    stations = [[s0 - .04, c0 - t0 * .04, t0, e0, a0 * .4], [s0 - .018, c0 - t0 * .018, t0, e0, a0 * .85], *stations]
    rings = np.array([section(c, e1, unit(np.cross(e1, t)), a, a * spec.get('depth', 1), spec['around'], 2.) for s, c, t, e1, a in stations])
    return finish_shell(person, spec, side, rings, [st[0] for st in stations], lengths)


def finish_shell(person, spec, side, rings, along, lengths, slit=(None, (), ())):
    joints = person.joints
    around = rings.shape[1]
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = tube(rings, 1 - travel / travel[-1], slit[0], slit[1])
    x, z = verts[:, 0], verts[:, 2]
    if spec['weights'] == 'trunk':
        hip, chest = joints['hipL'][2], joints['chest'][2]
        upper = smooth(chest - .07, chest + .07, z)
        skirt = 1 - smooth(hip - .16, hip - .02, z)
        left = smooth(spec.get('vent', .03), -spec.get('vent', .03), x)
        for column_index, value, below in slit[2]:
            index = np.arange(len(rings)) * around + column_index
            left[index[z[index] < below]] = value
        # A leg pushes the cloth in front of it all the way; the cloth behind it hangs and follows part of the way.
        ahead, behind = spec.get('follow', (1., 1.))
        y = verts[:, 1] - rings[:, :, 1].mean()
        follow = skirt * (ahead + (behind - ahead) * smooth(-.07, .07, y))
        weights = {'chest': upper * (1 - skirt), 'pelvis': (1 - upper) * (1 - skirt) + skirt - follow,
                   'thigh.L': follow * left, 'thigh.R': follow * (1 - left)}
    elif spec['weights'] == 'leg':
        knee, ankle = joints['knee' + side][2], joints['ankle' + side][2]
        lower = smooth(knee + .05, knee - .05, z)
        foot = smooth(ankle + .03, ankle - .02, z)
        weights = {'thigh.' + side: 1 - lower, 'shin.' + side: lower * (1 - foot), 'foot.' + side: lower * foot}
    else:
        s = np.repeat(np.array(along), around)
        lower = smooth(-.045, .045, s - lengths[1])
        weights = {'upper_arm.' + side: 1 - lower, 'forearm.' + side: lower}
    add_caps(person, rings, weights, spec.get('caps', {}))
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    obj = make_object(spec['name'] + side, verts, faces, weights, uvs)
    person.parts.append({'name': spec['name'] + side, 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True,
                         'avoid': spec.get('avoid'), 'side': side})
    print(f'  {spec["name"]}{side}: {len(rings)} rings, {len(faces) * 2} triangles, girth {girth:.2f} m, length {travel[-1]:.2f} m')
    return obj


# ---------------------------------------------------------------------------
# The base body: its head and its hands

class Base:
    def __init__(self, kind):
        if not BASE_ZIP.exists():
            raise SystemExit(f'people-trial-b: base library not found at {BASE_ZIP}; set DUEL_ART_LIBRARY')
        stem = f'Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_{kind}_FullBody'
        CACHE.mkdir(parents=True, exist_ok=True)
        gltf = CACHE / f'{kind}.gltf'
        if not gltf.exists():
            archive = zipfile.ZipFile(BASE_ZIP)
            data = json.loads(archive.read(stem + '.gltf'))
            for key in ('images', 'textures', 'samplers'):
                data.pop(key, None)
            for material in data.get('materials', []):
                for key in ('baseColorTexture', 'metallicRoughnessTexture'):
                    material.get('pbrMetallicRoughness', {}).pop(key, None)
                for key in ('normalTexture', 'occlusionTexture', 'emissiveTexture'):
                    material.pop(key, None)
            uri = data['buffers'][0]['uri']
            (CACHE / uri).write_bytes(archive.read(stem.rsplit('/', 1)[0] + '/' + uri))
            gltf.write_text(json.dumps(data))
        before = set(bpy.data.objects)
        # Joined where the library split the skin for its own picture: thinning opens every split left in as a crack.
        bpy.ops.import_scene.gltf(filepath=str(gltf), merge_vertices=True)
        new = [o for o in bpy.data.objects if o not in before]
        rig = next(o for o in new if o.type == 'ARMATURE')
        body = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
        assert rig.matrix_world == Matrix.Identity(4), 'base armature is not at the origin'
        self.kind = kind
        self.head = {b.name: np.array(b.head_local) for b in rig.data.bones}
        self.tail = {b.name: np.array(b.tail_local) for b in rig.data.bones}
        self.parent = {b.name: b.parent.name if b.parent else None for b in rig.data.bones}
        self.verts, self.faces, self.weights = read_object(body)
        self.verts = np.array([body.matrix_world @ Vector(v) for v in self.verts])
        print(f'  base body {kind}: {len(self.verts)} points')
        for obj in new:
            bpy.data.objects.remove(obj)

    def piece(self, keep, verts, weights, name, ratio_to):
        """Cut the kept vertices out as their own mesh and thin it to about `ratio_to` triangles."""
        index = -np.ones(len(keep), int)
        index[keep] = np.arange(keep.sum())
        faces = [tuple(index[list(face)]) for face in self.faces if keep[list(face)].all()]
        total = sum(weights.values())[keep]
        obj = make_object(name, verts[keep], faces, {bone: values[keep] / np.maximum(total, 1e-9) for bone, values in weights.items()},
                          np.zeros((sum(len(f) for f in faces), 2)))
        count = sum(len(f) - 2 for f in faces)
        if count > ratio_to:
            modifier = obj.modifiers.new('thin', 'DECIMATE')
            modifier.ratio = ratio_to / count
            modifier.use_collapse_triangulate = True
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier='thin')
        return obj


def wrap(obj, centre, axis, across, forward, span):
    """Unroll a head or a hand round its long axis, with the join at the back."""
    mesh = obj.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    rel = co.reshape(-1, 3) - centre
    along = rel @ axis
    u = np.arctan2(rel @ across, rel @ forward) / (2 * math.pi) + .5
    v = (along - along.min()) / (along.max() - along.min())
    layer = mesh.uv_layers[0].data
    for polygon in mesh.polygons:
        us = u[list(polygon.vertices)].copy()
        if us.max() - us.min() > .5:
            us[us < .5] += 1
        for loop, value, vertex in zip(polygon.loop_indices, us, polygon.vertices):
            layer[loop].uv = (min(value, span) / span, v[vertex])
    radius = float(np.median(np.linalg.norm(rel - np.outer(along, axis), axis=1)))
    return 2 * math.pi * radius * span, float(along.max() - along.min())


def fit_box(shot, points, target):
    """Carry this shot's picture of a part (a box on the photograph) onto the part's own outline as built."""
    col, row = shot.px(points)
    have = (col.min(), row.min(), col.max(), row.max())

    def carry(c, r):
        return (target[0] + (c - have[0]) * (target[2] - target[0]) / (have[2] - have[0]),
                target[1] + (r - have[1]) * (target[3] - target[1]) / (have[3] - have[1]))
    return carry


def add_head(person, base):
    spec, shots = person.spec, person.shots
    front = shots['front']
    info = BASES[base.kind]
    keep = base.weights['Head'] + base.weights['neck_01'] >= .5
    skull = (base.weights['Head'] >= .5) & (base.verts[:, 2] > info['chin'])
    lo, hi = base.verts[skull].min(0), base.verts[skull].max(0)
    chin, crown = person.z(spec['head']['chin']), spec['height']
    runs = [front.run(row, front.centre) for row in range(front.crown + 4, spec['head']['chin'] - 8)]
    x0, x1 = ((min(r[0] for r in runs) - front.centre) * front.scale, (max(r[1] for r in runs) - front.centre) * front.scale)
    deep = [person.depth(z) for z in np.arange(chin + .03, crown - .012, .006)]
    y0, y1 = min(d[0] for d in deep), max(d[1] for d in deep)
    scale = np.array(((x1 - x0) / (hi[0] - lo[0]), (y1 - y0) / (hi[1] - lo[1]), (crown - chin) / (hi[2] - info['chin'])))
    origin = np.array(((lo[0] + hi[0]) / 2, lo[1], hi[2]))
    target = np.array(((x0 + x1) / 2, y0, crown))
    fit = lambda points: target + (np.asarray(points) - origin) * scale
    print(f'  head: the base head is scaled {scale.round(3).tolist()} to the photographs (width, depth, height)')
    side_of = info['sides']
    weights = {'head': base.weights['Head'], 'neck': base.weights['neck_01'],
               'chest': base.weights['spine_02'] + base.weights['spine_03'] + base.weights['clavicle_l'] + base.weights['clavicle_r']}
    # The neck runs down into the collar as a plain column: the base body widens into shoulders there, which the
    # coat already has. Its width at the chin and how fast it widens below are the row's two `neck` numbers.
    fitted = fit(base.verts)
    person.joints['neck'], person.joints['head'] = fit(base.head['neck_01']), fit(base.head['Head'])
    low, high = person.joints['neck'], person.joints['head']
    axis = low[:2] + (high[:2] - low[:2]) * ((fitted[:, 2:] - low[2]) / (high[2] - low[2]))
    off = fitted[:, :2] - axis
    reach = np.linalg.norm(off, axis=1)
    width, widen = spec['head']['neck']
    # The column starts a little above the chin for everything the skull does not carry, and takes hold over a
    # few centimetres: a strong base body's shoulder muscle climbs that high beside the neck, and a column that
    # began at one height left it standing out over the collar as a frill.
    start, ease = chin + .02, .03
    most = width + widen * np.maximum(start - fitted[:, 2], 0)
    below = (fitted[:, 2] < chin - .01) | ((fitted[:, 2] < start) & (base.weights['Head'] < .5))
    keep = (keep | (below & (reach < most + .06))) & (fitted[:, 2] >= person.z(spec['head']['neck_to']))
    pull = below & (reach > most)
    hold = smooth(start, start - ease, fitted[pull, 2])
    fitted[pull, :2] = axis[pull] + off[pull] * (1 + (most[pull] / reach[pull] - 1) * hold)[:, None]
    obj = base.piece(keep, fitted, weights, 'head', 760)
    centre = np.array(((x0 + x1) / 2, (y0 + y1) / 2, 0))
    size = wrap(obj, centre, np.array((0, 0, 1.)), np.array((1., 0, 0)), -Y, 1.1)
    head_points = fit(base.verts[skull])
    boxes = {}
    for name, shot in shots.items():
        rows = (shot.ground - crown / shot.scale, shot.ground - chin / shot.scale)
        runs = [shot.run(row, shot.px(np.array((centre[0], centre[1], 0)))[0], 30) for row in range(int(rows[0]) + 4, int(rows[1]) - 6)]
        boxes[name] = fit_box(shot, head_points, (min(r[0] for r in runs), rows[0], max(r[1] for r in runs), rows[1]))
    person.parts.append({'name': 'head', 'object': obj, 'size': size, 'span': 1.1, 'density': 2., 'carry': boxes})


def add_hands(person, base):
    spec, joints = person.spec, person.joints
    hands = spec['hands']
    for suffix, side in BASES[base.kind]['sides'].items():
        chain = [name for name in base.head if name.endswith('_' + suffix) and name.split('_')[0] in ('hand', *CURL)]
        wrist = base.head['hand_' + suffix]
        rest = unit(base.tail['hand_' + suffix] - wrist)
        aim = unit(joints['tip' + side] - joints['wrist' + side])
        turn = np.array(Vector(rest).rotation_difference(Vector(aim)).to_matrix())

        def about(point, matrix3):
            out = np.eye(4)
            out[:3, :3] = matrix3
            out[:3, 3] = point - matrix3 @ point
            return out
        hand = np.eye(4)
        hand[:3, :3] = turn * hands['scale']
        hand[:3, 3] = joints['wrist' + side] - hand[:3, :3] @ wrist
        moves = {'hand_' + suffix: hand, 'lowerarm_' + suffix: hand}
        for finger, angles in CURL.items():
            parent = hand
            for i, angle in enumerate(angles, 1):
                name = f'{finger}_0{i}_{suffix}'
                bone = unit(base.tail[name] - base.head[name])
                axis = unit(np.cross(bone, (0, 0, -1)))
                bend = np.array(Matrix.Rotation(math.radians(angle) * hands['curl'], 3, Vector(axis)))
                parent = moves[name] = parent @ about(base.head[name], bend)
            moves[f'{finger}_04_leaf_{suffix}'] = parent
        grip = sum(base.weights[name] for name in chain)
        keep = grip >= .05
        total = sum(base.weights[name] for name in moves)
        points = np.c_[base.verts, np.ones(len(base.verts))]
        moved = sum((points @ move.T)[:, :3] * base.weights[name][:, None] for name, move in moves.items()) / np.maximum(total, 1e-9)[:, None]
        obj = base.piece(keep, moved, {'hand.' + side: grip, 'forearm.' + side: base.weights['lowerarm_' + suffix]}, 'hand' + side, 520)
        if hands.get('glove'):
            # A glove is thicker than the hand in it.
            for vertex in obj.data.vertices:
                vertex.co += vertex.normal * hands['glove']
        verts = read_object(obj)[0]
        beyond = verts[(verts - joints['wrist' + side]) @ aim > 0]
        across = unit(np.cross(aim, Y))
        size = wrap(obj, beyond.mean(0), aim, across, unit(np.cross(across, aim)), 1.1)
        boxes = {name: fit_box(person.shots[name], beyond, box[side] if isinstance(box, dict) else box)
                 for name, box in hands['photo'].items()}
        person.parts.append({'name': 'hand' + side, 'object': obj, 'size': size, 'span': 1.1, 'carry': boxes, 'side': side})


# ---------------------------------------------------------------------------
# One picture for the whole person

def pack(parts, size, pad=5):
    """Shelf-pack every part's rectangle into the picture at the largest scale that fits."""
    def lay(density):
        x = y = pad
        shelf = 0
        cells = {}
        for part in sorted(parts, key=lambda p: -p['size'][1] * p.get('density', 1)):
            w = max(int(part['size'][0] * density * part.get('density', 1)), 8)
            h = max(int(part['size'][1] * density * part.get('density', 1)), 8)
            if x + w + pad > size:
                x, y, shelf = pad, y + shelf + pad, 0
            if x + w + pad > size or y + h + pad > size:
                return None
            cells[part['name']] = (x, y, w, h)
            x, shelf = x + w + pad, max(shelf, h)
        return cells
    lo, hi = 20., 3000.
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if lay(mid) else (lo, mid)
    return lay(lo), lo


def mirror_fill(rgb, ok, cyclic=True):
    """Along each line, cover a stretch no photograph saw with the cloth on either side of it, mirrored."""
    for y in range(ok.shape[0]):
        line = ok[y]
        if line.all() or not line.any():
            continue
        width = len(line)
        start = int(np.flatnonzero(line)[0]) if cyclic else 0
        known, colour = np.roll(line, -start), np.roll(rgb[y], -start, axis=0)
        source = colour.copy()
        edges = np.flatnonzero(np.diff(np.concatenate([[1], known.astype(int), [1]])))
        for i, j in zip(edges[::2], edges[1::2]):
            # The seen stretch before this gap and the one after it; a gap at the end of an open line has one only.
            before = i - (edges[edges < i].max() if (edges < i).any() else 0) if i > 0 else 0
            after = ((edges[edges > j].min() if (edges > j).any() else width) - j if j < width else (edges[0] if cyclic else 0))
            k = np.arange(j - i)
            use_before = (before > 0) & ((k < (j - i) / 2) | (after == 0))
            def fold(t, length):
                t = t % (2 * length)
                return np.where(t < length, t, 2 * length - 1 - t)
            take = np.where(use_before, i - 1 - fold(k, max(before, 1)), j + fold(j - i - 1 - k, max(after, 1))) % width
            colour[i:j] = source[take]
        rgb[y] = np.roll(colour, start, axis=0)
        ok[y] = True


def spread(rgb, ok, passes):
    for _ in range(passes):
        if ok.all():
            break
        total = np.zeros_like(rgb)
        count = np.zeros(ok.shape, np.float32)
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            total += np.roll(rgb * ok[..., None], step, axis)
            count += np.roll(ok, step, axis)
        new = ~ok & (count > 0)
        rgb[new] = total[new] / count[new][..., None]
        ok |= new


def paint(person):
    spec, shots, parts = person.spec, person.shots, person.parts
    size = spec['atlas']
    # What each photograph can see of the person as built: the nearest surface at every pixel.
    everything = [triangles(part['object'])[0] for part in parts]
    everything.append(np.array([[person.caps['verts'][i] for i in (face[0], face[k], face[k + 1])]
                                for face in person.caps['faces'] for k in range(1, len(face) - 1)]))
    solid = np.concatenate(everything)
    for shot in shots.values():
        col, row = shot.px(solid)
        # A photograph's pixel is centred on its whole-number column and row.
        depth, hit = raster(np.stack([col + .5, row + .5], axis=-1), (solid @ shot.normal)[..., None], shot.mask.shape, nearest=0)
        shot.buffer = np.where(hit, depth[..., 0], -1e9)
    cells, density = pack(parts, size - 16)
    print(f'  picture: {size} px, {density:.0f} px to the metre (the photographs have {1 / shots["front"].scale:.0f})')
    atlas = np.zeros((size, size, 3), np.float32)
    done = np.zeros((size, size), bool)
    # A side photograph shows one glove in front of the coat: the coat never takes its colour from there.
    avoid = {name: box for name, box in spec['hands']['photo'].items() if not isinstance(box, dict)}
    pad = 4
    for part in parts:
        x, y, w, h = cells[part['name']]
        positions, normals, uv = triangles(part['object'])
        xy = np.stack([pad + uv[..., 0] * w, pad + (1 - uv[..., 1]) * h], axis=-1)
        values, hit = raster(xy, np.concatenate([positions, normals], axis=-1), (h + 2 * pad, w + 2 * pad))
        points, facing = values[hit][:, :3].astype(float), values[hit][:, 3:].astype(float)
        facing /= np.maximum(np.linalg.norm(facing, axis=1), 1e-9)[:, None]
        total = np.zeros((len(points), 3), np.float32)
        weight = np.zeros(len(points), np.float32)
        for name, shot in shots.items():
            share = np.clip((facing @ shot.normal - .12) / .88, 0, 1) ** 3
            col, row = shot.px(points)
            if 'carry' in part:
                col, row = part['carry'][name](col, row)
            else:
                # Only where this photograph really sees this point, not what stands in front of it.
                c = np.clip(np.round(col).astype(int), 0, shot.mask.shape[1] - 1)
                r = np.clip(np.round(row).astype(int), 0, shot.mask.shape[0] - 1)
                share = share * (points @ shot.normal >= shot.buffer[r, c] - .025)
                if part.get('avoid') and avoid.get(name):
                    box = avoid[name]
                    share = share * ~((col > box[0] - 8) & (col < box[2] + 8) & (row > box[1] - 34) & (row < box[3] + 8))
            share = share * shot.solid(col, row)
            total += shot.sample(col, row) * share[:, None]
            weight += share
        rgb = np.zeros((h + 2 * pad, w + 2 * pad, 3), np.float32)
        ok = np.zeros(hit.shape, bool)
        seen = weight > .08
        colour = total / np.maximum(weight, 1e-6)[:, None]
        rows_hit, cols_hit = np.nonzero(hit)
        rgb[rows_hit[seen], cols_hit[seen]] = colour[seen]
        ok[rows_hit[seen], cols_hit[seen]] = True
        unseen = 1 - seen.mean()
        if part.get('rings'):
            inner_rgb, inner_ok = rgb[pad:-pad, pad:-pad], ok[pad:-pad, pad:-pad]
            mirror_fill(inner_rgb, inner_ok)
            # Rings wholly out of sight (trousers under the coat) repeat the rings below them.
            mirror_fill(inner_rgb.transpose(1, 0, 2), inner_ok.T, cyclic=False)
        spread(rgb, ok, 4 * max(w, h))
        atlas[y - pad:y + h + pad, x - pad:x + w + pad] = rgb
        done[y - pad:y + h + pad, x - pad:x + w + pad] = True
        # Move this part's picture coordinates into its place in the shared picture.
        layer = part['object'].data.uv_layers[0].data
        coords = np.empty(len(layer) * 2)
        layer.foreach_get('uv', coords)
        coords = coords.reshape(-1, 2)
        coords[:, 0] = (x + coords[:, 0] * w) / size
        coords[:, 1] = 1 - (y + (1 - coords[:, 1]) * h) / size
        layer.foreach_set('uv', coords.ravel())
        print(f'  {part["name"]}: {w} x {h} px, {unseen:.0%} of it seen by no photograph')
    # The dark inside of collars, cuffs, hems and soles is one small patch in the corner.
    dark = atlas[done].mean(axis=0) * .22
    atlas[size - 14:, size - 14:] = dark
    done[size - 14:, size - 14:] = True
    spread(atlas, done, 6)
    atlas[~done] = dark
    store = person.caps
    names = sorted({bone for row in store['weights'] for bone in row})
    weights = {bone: np.array([row.get(bone, 0) for row in store['weights']]) for bone in names}
    corner = np.tile(((size - 7) / size, 7 / size), (sum(len(face) for face in store['faces']), 1))
    caps = make_object('caps', np.array(store['verts']), store['faces'], weights, corner)
    image = bpy.data.images.new(person.key + '-b', size, size, alpha=False)
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = np.clip(atlas[::-1] / 255, 0, 1)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    if args.render:
        Path(args.render).mkdir(parents=True, exist_ok=True)
        image.save_render(str(Path(args.render) / (person.key + '-b-picture.png')))
    return image, caps


def material_for(person, image):
    material = bpy.data.materials.new(person.key + '-b photographs')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = 0
    shader.inputs['Roughness'].default_value = .94
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = image
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs[0].default_value = 1
    mix.inputs[7].default_value = (*person.spec['tint'], 1)
    links.new(texture.outputs['Color'], mix.inputs[6])
    links.new(mix.outputs[2], shader.inputs['Base Color'])
    return material


# ---------------------------------------------------------------------------
# Joints, export, review pictures

def build(key, spec):
    print(f'{key}: way B from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = Person(key, spec)
    base = Base(spec['base'])
    add_head(person, base)
    add_hands(person, base)
    for shell in spec['shells']:
        for side in ('LR' if shell.get('sides') else ('',)):
            (column if shell['kind'] == 'column' else limb)(person, shell, side)
    image, caps = paint(person)
    material = material_for(person, image)
    objects = [part['object'] for part in person.parts] + [caps]
    for obj in objects:
        obj.data.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    body = objects[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = body.data.name = 'skin-' + key + '-b'

    rig_data = bpy.data.armatures.new(key + '-b rig')
    rig = bpy.data.objects.new(key + '-b rig', rig_data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, parent, head, tail in STORY_RIG:
        bone = rig_data.edit_bones.new(name)
        bone.head, bone.tail = Vector(person.joints[head]), Vector(person.joints[tail])
        if parent:
            bone.parent = rig_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig_data.bones]
    assert not missing, f'weights for joints the game does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig

    mesh = body.data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=False, export_image_format='JPEG', export_image_quality=spec['quality'])
    size = target.stat().st_size
    print(f'{key}: {count} triangles (limit {spec["max_triangles"]}), {size} bytes (limit {spec["max_bytes"]}), {target}')
    assert count <= spec['max_triangles'] and size <= spec['max_bytes'], 'over the trial budget'
    if args.render:
        review(person, body, rig, Path(args.render))


def review(person, body, rig, folder):
    """Plain pictures of the person standing and moving, to judge before the game's camera stand is run."""
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 330, 560
    scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('review')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.7, .7, .72, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 2.4
    scene.world = world
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 2.05
    height = person.spec['height']

    def turn(bone, pitch=0., yaw=0., roll=0.):
        # The game's poseBone: angles about the standing figure's own axes, at the joint (game X, Y, Z are Blender X, Z, -Y).
        pose = rig.pose.bones[bone]
        spin = Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(-roll, 4, 'Y')
        head = pose.head.copy()
        pose.matrix = Matrix.Translation(head) @ spin @ Matrix.Translation(-head) @ pose.matrix
        bpy.context.view_layer.update()
    poses = {
        'stand': [],
        'walk': [('thigh.L', .46), ('shin.L', 0), ('thigh.R', -.46), ('shin.R', .47), ('upper_arm.L', -.31), ('upper_arm.R', .31),
                 ('forearm.L', -.09), ('forearm.R', -.09)],
        'reach': [('upper_arm.R', -1.2, 0, -.3), ('forearm.R', -1.1), ('upper_arm.L', 0, 0, -.9), ('forearm.L', -.5)],
        'sit': [('thigh.L', -1.43, 0, -.23), ('shin.L', 1.65), ('foot.L', -.26), ('thigh.R', -1.43, 0, .23), ('shin.R', 1.65), ('foot.R', -.26),
                ('upper_arm.L', -.43), ('forearm.L', -.66), ('upper_arm.R', -.43), ('forearm.R', -.66)],
    }
    tiles = []
    for name, moves in poses.items():
        for bone in rig.pose.bones:
            bone.matrix_basis.identity()
        bpy.context.view_layer.update()
        # Child joints first: the game turns each joint in the figure's axes, then its parent carries it.
        for move in reversed(moves):
            turn(*move)
        for angle in (0, 40, 90, 140, 180, 270):
            a = math.radians(angle)
            camera.location = (5 * math.sin(a), -5 * math.cos(a), height * .5)
            camera.rotation_euler = (math.pi / 2, 0, a)
            scene.render.filepath = str(folder / f'{person.key}-{name}-{angle}.png')
            bpy.ops.render.render(write_still=True)
            tiles.append(scene.render.filepath)
    w, h = scene.render.resolution_x, scene.render.resolution_y
    sheet = np.zeros((h * len(poses), w * 6, 4), np.float32)
    for i, path in enumerate(tiles):
        image = bpy.data.images.load(path)
        pixels = np.empty(w * h * 4, np.float32)
        image.pixels.foreach_get(pixels)
        row = len(poses) - 1 - i // 6
        sheet[row * h:(row + 1) * h, (i % 6) * w:(i % 6 + 1) * w] = pixels.reshape(h, w, 4)
        os.remove(path)
    out = bpy.data.images.new('sheet', w * 6, h * len(poses))
    out.pixels.foreach_set(sheet.ravel())
    out.filepath_raw = str(folder / f'{person.key}-b-review.jpg')
    out.file_format = 'JPEG'
    out.save()
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    print('review sheet:', out.filepath_raw)


for key, row in PEOPLE.items():
    if not args.only or key in args.only.split(','):
        build(key, row)
