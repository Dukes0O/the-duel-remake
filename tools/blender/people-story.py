"""Build a story person on Quaternius's jointed base using the person's photographs.

Measure the clothes and arm joints on the registered elevations, fit the base hands and carve
the head from its portraits. The shared picture is baked with the arms out before the rig
is lowered into its game's resting pose. The crew trial also uses the garment and atlas helpers.

blender -b --factory-startup -t 2 --python tools/blender/people-story.py -- --root . [--only dot]
"""
import argparse
import copy
import json
import math
import os
import sys
import zipfile
from pathlib import Path

PEOPLE = {
    'clinker': {
        'out': 'clinker.glb', 'base': 'Male', 'height': 1.83,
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
        'hands': {'scale': 1.05, 'curl': 1.42, 'finger_curl': {'index': .78, 'middle': .91, 'ring': 1.0, 'pinky': 1.02, 'thumb': .75}, 'glove': .004, 'photo': {
            'front': {'L': (192, 293, 227, 353), 'R': (408, 293, 444, 353)},
            'rear': {'L': (406, 296, 442, 357), 'R': (187, 296, 223, 357)},
            'side': (231, 289, 275, 351), 'left': (264, 294, 309, 358)}},
        # Shells: a `column` is measured row by row down the photographs, a `limb` across the limb between its
        # joints. `collar` is the drop at the throat, the rise at the nape and how far the back is drawn in to the
        # neck (metres). `slits` are the rows where the front opening and the back vent begin; `follow` is how far
        # the skirt's front and back go with the thighs.
        'shells': [
            {'name': 'coat', 'kind': 'column', 'rows': (92, 432), 'around': 24, 'power': 2.5, 'limit': 'armpits',
             'collar': (.03, .03, .018), 'weights': 'trunk', 'vent': .105, 'follow': (1., .65), 'slits': {'back': 328}, 'knee_drape':.84,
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

def woman(name, height, chin, collar, hem, elbow, wrist, tip, head_views, budget):
    # Coordinates on the registered 1024 x 1536 front elevation. Centre and depth are in metres.
    broad = name == 'auntie-solder'
    joints = {'pelvis': (510, 709, .015), 'chest': (510, 480, .01)}
    for side, sign in (('L', -1), ('R', 1)):
        for joint, (width, row, depth) in {
            'shoulder': (144, 374 if broad else 362, .022), 'elbow': (*elbow, .025),
            'wrist': (*wrist, -.018), 'tip': (*tip, -.035), 'hip': (74, 710, .015),
            'knee': (106 if broad else 91, 1080, .01), 'ankle': (133 if broad else 120, 1384, .03)
        }.items():
            joints[joint + side] = (510 + sign * width, row, depth)
    hand = (42, 694, 117, 805) if broad else (59, 687, 141, 790)
    mirrored = (1024 - hand[2], hand[1], 1024 - hand[0], hand[3])
    return {
        'out': ('auntie-solder' if broad else 'dot') + '.glb', 'base': 'Female', 'height': height,
        'photos': 'night-1/' + name + '-{}.jpg', 'side_file': 'left', 'blue': True, 'rest_angle': 30 if broad else 25,
        'views': {'front': (510, 1464, 72), 'rear': (512, 1464, 72), 'side': (512, 1464, 72)},
        'joints': joints, 'head': {'chin': chin, 'neck_to': collar + 22, 'close': head_views},
        'hands': {'scale': .96, 'curl': 1.25, 'photo': {
            'front': {'L': hand, 'R': mirrored}, 'rear': {'L': mirrored, 'R': hand},
            'side': (452, 640, 549, 795), 'left': (452, 640, 549, 795)}},
        'shells': [
            {'name':'shirt', 'kind':'column', 'outline_error':.004 if broad else .006, 'rows':(collar, 775 if broad else 628), 'around':20, 'power':2.35,
             'limit':'armpits', 'collar':(.024,.012,.012), 'weights':'trunk', 'caps':{'top':(.78,.014)}},
            {'name':'arm', 'kind':'limb', 'sides':True, 'joints':('shoulder','elbow','wrist'), 'extend':.008,
             'around':14 if broad else 12, 'depth':.95, 'weights':'arm', 'caps':{'bottom':(.86,.01)}},
            {'name':'leg', 'kind':'column', 'outline_error':.004 if broad else .006, 'sides':True, 'rows':(692 if broad else 598,1458), 'behind_apron':not broad, 'guide':('hip','knee','ankle'),
             'hold_above':hem+32, 'around':12 if broad else 10, 'power':2.25, 'depth':.96, 'weights':'leg', 'sole':True,
             'caps':{'top':(.9,0),'bottom':(.92,0)}},
            {'name':'apron', 'kind':'column', 'rows':(622 if broad else 589,hem), 'around':28, 'power':2.3,
             'weights':'trunk', 'front_panel':True, 'vent':.10, 'follow':(1.,.78)},
        ],
        'tint':(.88,.84,.80), 'atlas':960, 'quality':77, 'max_triangles':8000, 'max_bytes':budget,
    }


PEOPLE['auntie-solder'] = woman('auntie-solder', 1.70, 285, 313, 1025, (251,529), (399,680), (466,794),
    {'front': (512,59,1002), 'side': (508,60,1038)}, 427816)
PEOPLE['dot'] = woman('dot-mulligan', 1.68, 260, 295, 904, (238,536), (382,684), (446,782),
    {'front': (510,83,922), 'side': (508,120,949)}, 427816)

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--only', default='')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/people'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / row['out']) for row in PEOPLE.values()]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

import bpy
import numpy as np
from mathutils import Matrix, Vector
from photo_model import Photo, shrink
from hull_model import View
from importlib.util import spec_from_file_location, module_from_spec
head_module = spec_from_file_location('people_head', root / 'tools/blender/people-head.py')
head_builder = module_from_spec(head_module)
head_module.loader.exec_module(head_builder)

LIBRARY = Path(os.environ.get('DUEL_ART_LIBRARY', 'C:/Users/kyleb/dev/art-library'))
BASE_ZIP = LIBRARY / 'quaternius-universal-base-characters-standard' / 'Standard.zip'
CACHE = root / 'art-build/people-trial/_base'
# What is known of each base body: the chin's height, and which way its side names run.
BASES = {'Female': {'sides': {'l': 'R', 'r': 'L'}}, 'Male': {'chin': 1.575, 'sides': {'l': 'R', 'r': 'L'}}}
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

    def __init__(self, name, path, measures, height, air, tolerance, blue=False):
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
        if blue:
            rgb = self.photo.rgb()
            self.mask = trim((rgb[:, :, 2] - rgb[:, :, 0] < 65) | (rgb[:, :, 2] - rgb[:, :, 1] < 52))
        else:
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
        self.shots = {name: Shot(name, folder / spec['photos'].format(spec.get('side_file', name) if name == 'side' else name), measures, spec['height'],
                                 spec.get('air', {}).get(name, []), spec.get('tolerance', 26), spec.get('blue', False))
                      for name, measures in spec['views'].items()}
        if spec.get('side_file'):
            other = copy.copy(self.shots['side'])
            other.normal = -other.normal
            self.shots['left'] = other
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
        runs = [run for run in (self.shots[name].depth_run(z, behind) for name in ('side', 'left') if name in self.shots and not (self.spec.get('side_file') and name == 'left')) if run]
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
            if spec.get('behind_apron') and row < measured:
                # The apron hides the thighs on the front elevation. The back elevation
                # shows the trousers from the belt down, and the profile gives their seat.
                rear = person.shots['rear']
                col, rear_row = rear.px(np.array([guide_at(z)[0], gy, z]))
                rear_run = rear.run(rear_row, col)
                if rear_run:
                    x0 = (rear.centre - rear_run[1]) * rear.scale
                    x1 = (rear.centre - rear_run[0]) * rear.scale
                    if side == 'L':
                        x1 = min(.009, x1)
                    else:
                        x0 = max(-.009, x0)
                y0, y1 = person.depth(z, gy) or deep
            if limits:
                x0, x1 = max(x0, limits['L'](measured)), min(x1, limits['R'](measured))
            if last and max(abs(x0 - last[0]), abs(x1 - last[1])) > .05:
                print(f'  {spec["name"]}{side}: held the outline at row {row} (it jumped {max(abs(x0 - last[0]), abs(x1 - last[1])):.3f} m)')
                x0, x1 = last[0], last[1]
        last = (x0, x1, y0, y1)
        shift = 0 if spec.get('behind_apron') else guide_at(z)[0] - gx
        trunk_depth = person.spec.get('torso_depth') if spec.get('weights') == 'trunk' else None
        if trunk_depth:
            # On this profile the forearm crosses the middle of the waist.
            # The photographed front and back cloth edges are visible at its sides.
            heights, back_edges, front_edges = np.transpose(trunk_depth)
            axis = person.spec['crops']['left'][2]
            y0 = (axis - np.interp(row, heights, front_edges)) * front.scale
            y1 = (axis - np.interp(row, heights, back_edges)) * front.scale
        if spec['weights'] == 'leg' and person.spec.get('knee_return'):
            heights, front_edges = np.transpose(person.spec['knee_return'])
            if heights[0] <= row <= heights[-1]:
                # The metal floats ahead of the trousers. Only its leather
                # backing touches the cloth, as seen on the side photograph.
                axis = person.spec['crops']['left'][2]
                y0 = max(y0,(axis-np.interp(row,heights,front_edges))*front.scale)
        middle, half = (y0 + y1) / 2, (y1 - y0) / 2 * spec.get('depth', 1)
        x0, x1 = x0 + shift, x1 + shift
        if spec.get('tuck_at_waist') and row < measured:
            # The thigh was measured below the hanging glove. Its full width
            # and depth cannot continue straight up through the waistband.
            outline = person.spec['hip_outline']
            heights, left_edges, right_edges = np.transpose(outline)
            fade = (measured - row) / (measured - spec['rows'][0])
            inset, depth = spec['tuck_at_waist']
            if side == 'L':
                edge = (np.interp(row, heights, left_edges) + inset - front.centre) * front.scale
                x0 += fade * max(0., edge - x0)
            else:
                edge = (np.interp(row, heights, right_edges) - inset - front.centre) * front.scale
                x1 -= fade * max(0., x1 - edge)
            half *= 1 - fade * (1 - depth)
        leg_outline = person.spec.get('leg_outline') if side and spec['weights'] == 'leg' else None
        if leg_outline:
            heights, *edges = np.transpose(leg_outline)
            a, b = edges[:2] if side == 'L' else edges[2:]
            x0 = (np.interp(row, heights, a) - front.centre) * front.scale
            x1 = (np.interp(row, heights, b) - front.centre) * front.scale
        rows.append((z, x0, x1, middle - half, middle + half))
    if spec.get('behind_apron'):
        # The near hand crosses the hip in profile. Remove the isolated one-row
        # jumps at its outline before deciding which rings the trousers need.
        measures = np.array(rows)
        padded = np.pad(measures[:,1:], ((3,3),(0,0)), mode='edge')
        measures[:,1:] = np.median(np.stack([padded[i:i+len(rows)] for i in range(7)]),axis=0)
        rows = measures.tolist()
    if spec.get('sole'):
        rows.append((0., *rows[-1][1:]))
    rows = thin(rows, spec.get('outline_error', .004), .07, lambda r: r)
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
    if spec.get('front_panel'):
        # An apron has a front and two edges tied at the hip. The trousers are visible behind it.
        rings[:, :, 1] -= .012
        if person.key == 'dot':
            # Her waist apron wraps behind the hip seams. Carry the side returns
            # past the trouser outline as the advancing thigh raises the panel.
            rings[:,:,0] *= 1.055
            rings[:,:,1] -= .009
            skip.update(range(2, around // 2 - 2))
        else:
            skip.update(range(around // 2))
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
    stations, one_sided = [], []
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
            for k in range(1, int(.13 / front.scale) * 2):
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
            if spec.get('one_edge') and (found[0] is None) != (found[1] is None):
                one_sided.append((len(stations), 1 if found[0] is not None else -1))
        stations.append([s, centre, t, e1, a])
    if one_sided:
        # `one_edge` (PEOPLE-REST-ARMS-AND-SKIRT round 6): where the limb runs into the body on the photograph (an upper
        # arm against a vest), only its outer edge is found, and the reach to it was taken as the half width: a rod as
        # thin as the gap between the bone's line and that edge. There the ring keeps the outer edge and takes the
        # median half width of the rings whose two edges were found, times `one_edge`, its middle that far inside.
        both = [st[4] for i, st in enumerate(stations) if i not in {k for k, _ in one_sided} and st[4] > 0]
        half = float(np.median(both)) * spec['one_edge'] if both else 0.
        for i, sign in one_sided:
            s, centre, t, e1, a = stations[i]
            if half > a:
                stations[i][1] = centre + e1 * sign * (a - half)
                stations[i][4] = half
        print(f'  {spec["name"]}{side}: {len(one_sided)} rings with one edge on the photograph, half width {half:.3f} m')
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
        # `slit_part` (PEOPLE-REST-ARMS-AND-SKIRT): the share of the gap between the legs by which a slit opens. At 1
        # each edge goes wholly with its own leg, and in a stride the two halves part by the whole distance between the
        # legs. Below it, each edge goes partly with the other leg, and the cloth beside the slit eases from that to its
        # usual weights over twice the vent's width, so the slit opens only as far as a leg pushes it. A front slit only.
        part = spec.get('slit_part', 1.)
        if part < 1 and 'front' in spec.get('slits', {}):
            vent = spec.get('vent', .03)
            ease = part + (1 - part) * smooth(0., 2 * vent, np.abs(x))
            front = (z < person.z(spec['slits']['front'])) & (verts[:, 1] < rings[:, :, 1].mean())
            left[front] = .5 + (left[front] - .5) * ease[front]
        # A leg pushes the cloth in front of it all the way; the cloth behind it hangs and follows part of the way.
        ahead, behind = spec.get('follow', (1., 1.))
        y = verts[:, 1] - rings[:, :, 1].mean()
        follow = skirt * (ahead + (behind - ahead) * smooth(-.07, .07, y))
        if 'outer' in spec:
            # A wide coat: the cloth further than `reach` metres from the middle, beyond the thighs, follows them only
            # `share` of the way and otherwise hangs from the hips, so its sides neither swing out as boards in a
            # stride nor stand out over the knees as boxes when he sits.
            reach, share = spec['outer']
            follow = follow * (share + (1 - share) * smooth(reach + .05, reach - .05, np.abs(x)))
        weights = {'chest': upper * (1 - skirt), 'pelvis': (1 - upper) * (1 - skirt) + skirt - follow,
                   'thigh.L': follow * left, 'thigh.R': follow * (1 - left)}
        if 'knee_drape' in spec:
            # The bottom of the coat rolls forward over a bent knee. The shin
            # supplies that rotation; a hem bound only to a thigh stops above
            # the knee as a horizontal roof with the dark underside facing out.
            # `drape_rows`: where the roll begins and where it is whole, as rows of the front photograph (Clinker's are
            # the default); a person on other photographs names his own.
            first, whole = spec.get('drape_rows', (376, 429))
            at_hem = smooth(person.z(first), person.z(whole), z)
            for leg, share in (('L',left),('R',1-left)):
                carried = follow * share * at_hem * spec['knee_drape']
                weights['thigh.' + leg] -= carried
                weights['shin.' + leg] = carried
    elif spec['weights'] == 'leg':
        knee, ankle = joints['knee' + side][2], joints['ankle' + side][2]
        lower = smooth(knee + .05, knee - .05, z)
        foot = smooth(ankle + .03, ankle - .02, z)
        weights = {'thigh.' + side: 1 - lower, 'shin.' + side: lower * (1 - foot), 'foot.' + side: lower * foot}
    else:
        s = np.repeat(np.array(along), around)
        # `elbow_blend` (PEOPLE-WAVE-AND-SHOWN-HANDS round 2): half the length of sleeve over which the elbow passes from
        # the upper arm to the forearm. At 0.045 m a sleeve bent 75 degrees or more folded into its own inside, a dark
        # slit or flap at the crook.
        blend = spec.get('elbow_blend', .045)
        lower = smooth(-blend, blend, s - lengths[1])
        weights = {'upper_arm.' + side: 1 - lower, 'forearm.' + side: lower}
        if spec.get('cuff_follow'):
            # `cuff_follow` (round 2): the cuff goes this share of the way with the hand, over the sleeve's last 5 cm,
            # so a wrist bent back does not leave the cuff's mouth standing open above the hand.
            follow = spec['cuff_follow'] * smooth(lengths[2] - .05, lengths[2], s)
            weights['forearm.' + side] = lower - follow
            weights['hand.' + side] = follow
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
            raise SystemExit(f'people-story: base library not found at {BASE_ZIP}; set DUEL_ART_LIBRARY')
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

    def piece(self, keep, verts, weights, name, ratio_to, extra=None):
        """Cut the kept vertices out as their own mesh and thin it to about `ratio_to` triangles. `extra` names more
        values a point (three to a point), carried through the thinning as the mesh's own point attributes."""
        index = -np.ones(len(keep), int)
        index[keep] = np.arange(keep.sum())
        faces = [tuple(index[list(face)]) for face in self.faces if keep[list(face)].all()]
        total = sum(weights.values())[keep]
        obj = make_object(name, verts[keep], faces, {bone: values[keep] / np.maximum(total, 1e-9) for bone, values in weights.items()},
                          np.zeros((sum(len(f) for f in faces), 2)))
        for key, values in (extra or {}).items():
            obj.data.attributes.new(key, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.asarray(values)[keep].ravel())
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
        middle = unit(base.tail[f'middle_01_{suffix}'] - base.head[f'middle_01_{suffix}'])

        index = unit(base.tail[f'index_01_{suffix}'] - base.head[f'index_01_{suffix}'])

        def pose(table, curl_by, gather, thumb_in=0., thumb_flat=0., thumb_out=0.):
            # `gather` (PEOPLE-REST-ARMS-AND-SKIRT round 2): the share by which each finger turns at its first knuckle,
            # across the palm, toward the middle finger, so a resting hand's fingers lie together instead of spread as
            # the base hand's are (0, every body until then). The thumb is left as it is.
            # `thumb_in` (round 4): the share by which the thumb turns at its first joint toward the first finger's line,
            # so a resting thumb lies along the first finger instead of standing off it in a hook.
            # `thumb_flat` and `thumb_out` (PEOPLE-WAVE-AND-SHOWN-HANDS round 2): the base thumb stands about 30 degrees
            # out of the palm toward its front, and on an open hand seen palm-on it read with the first finger as a C.
            # The thumb turns at its first joint this share of the way down into the palm's plane, then this many
            # degrees further out in that plane, away from the first finger.
            moves = {'hand_' + suffix: hand, 'lowerarm_' + suffix: hand}
            for finger, angles in table.items():
                parent = hand
                curl = curl_by * hands.get('finger_curl', {}).get(finger, 1.0)
                for i, angle in enumerate(angles, 1):
                    name = f'{finger}_0{i}_{suffix}'
                    bone = unit(base.tail[name] - base.head[name])
                    axis = unit(np.cross(bone, (0, 0, -1)))
                    bend = np.array(Matrix.Rotation(math.radians(angle) * curl, 3, Vector(axis)))
                    if i == 1 and gather and finger not in ('middle', 'thumb'):
                        # Across the palm: about the palm's normal (the base hand's palm faces down, -Z, square to the
                        # bend's axis), from this finger's line toward the middle finger's, both seen square to it.
                        normal = unit(np.cross(axis, bone))
                        flat = lambda v: unit(v - normal * (v @ normal))
                        a, b = flat(bone), flat(middle)
                        turn_by = math.atan2(np.cross(a, b) @ normal, a @ b) * gather
                        bend = np.array(Matrix.Rotation(turn_by, 3, Vector(normal))) @ bend
                    if i == 1 and thumb_in and finger == 'thumb':
                        # Straight toward the first finger's line (the base thumb stands off the palm as well as
                        # across it, so a turn within the palm's plane closed little of the gap).
                        line = bend @ bone
                        apart = math.acos(max(-1., min(1., float(line @ index))))
                        print(f'thumb {suffix}: {math.degrees(apart):.0f} degrees from the first finger, turned in {math.degrees(apart * thumb_in):.0f}')
                        bend = np.array(Matrix.Rotation(apart * thumb_in, 3, Vector(unit(np.cross(line, index))))) @ bend
                    if i == 1 and finger == 'thumb' and (thumb_flat or thumb_out):
                        palm = np.array((0., 0., -1.))
                        line = bend @ bone
                        shadow = unit(line - palm * (line @ palm))
                        tilt = math.acos(max(-1., min(1., float(line @ shadow))))
                        if tilt > 1e-6:
                            bend = np.array(Matrix.Rotation(tilt * thumb_flat, 3, Vector(unit(np.cross(line, shadow))))) @ bend
                        line = bend @ bone
                        away = -1. if np.cross(index, line) @ palm < 0 else 1.
                        bend = np.array(Matrix.Rotation(math.radians(thumb_out) * away, 3, Vector(palm))) @ bend
                        line = bend @ bone
                        print(f'open thumb {suffix}: {math.degrees(math.acos(max(-1., min(1., float(line @ index))))):.0f} degrees from the first finger, '
                              f'{math.degrees(math.asin(max(-1., min(1., float(line @ palm))))):.0f} toward the palm')
                    parent = moves[name] = parent @ about(base.head[name], bend)
                moves[f'{finger}_04_leaf_{suffix}'] = parent
            return moves

        # `thick` and `blunt` (round 3): the base hand's fingers are thin and end in points, read at 1 m as claws. Each
        # finger's flesh is pushed out from its bones' line by `thick`, and the last joint's more toward the tip, by up
        # to `blunt` again; past the tip it is drawn back, so the finger ends round.
        verts = base.verts.copy()
        if hands.get('thick', 1.) != 1. or hands.get('blunt', 0.):
            for finger in CURL:
                for i in (1, 2, 3):
                    name = f'{finger}_0{i}_{suffix}'
                    head, tail = base.head[name], base.tail[name]
                    length = float(np.linalg.norm(tail - head))
                    along_bone = (tail - head) / length
                    weight = base.weights[name]
                    near = weight > .01
                    at = verts[near]
                    t = (at - head) @ along_bone
                    foot = head + t[:, None] * along_bone
                    grow = 1 + (hands.get('thick', 1.) - 1) * weight[near]
                    if i == 3:
                        grow *= 1 + hands.get('blunt', 0.) * smooth(.4, 1., t / length) * weight[near]
                        past = np.maximum(t - length, 0)
                        foot -= (past * .4 * weight[near])[:, None] * along_bone
                    verts[near] = foot + (at - head - t[:, None] * along_bone) * grow[:, None]
        points = np.c_[verts, np.ones(len(verts))]

        def place(moves):
            total = sum(base.weights[name] for name in moves)
            return sum((points @ move.T)[:, :3] * base.weights[name][:, None] for name, move in moves.items()) / np.maximum(total, 1e-9)[:, None]
        moves = pose(CURL, hands['curl'], hands.get('gather', 0.), hands.get('thumb_in', 0.))
        moved = place(moves)
        # `open` (round 3): a second shape of the same hand, open for a wave or for showing the hands, carried as each
        # point's move from the first shape (the point attribute `open`); a walker body is written with it as a shape key.
        extra = None
        if hands.get('open'):
            opened = hands['open']
            extra = {'open': place(pose(opened['angles'], 1.0, opened.get('gather', 0.), 0., opened.get('thumb_flat', 0.),
                                        opened.get('thumb_out', 0.))) - moved}
        grip = sum(base.weights[name] for name in chain)
        keep = grip >= .05
        obj = base.piece(keep, moved, {'hand.' + side: grip, 'forearm.' + side: base.weights['lowerarm_' + suffix]}, 'hand' + side, 520,
                         extra)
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
    boots = []
    for part in parts:
        x, y, w, h = cells[part['name']]
        positions, normals, uv = triangles(part['object'])
        xy = np.stack([pad + uv[..., 0] * w, pad + (1 - uv[..., 1]) * h], axis=-1)
        values, hit = raster(xy, np.concatenate([positions, normals], axis=-1), (h + 2 * pad, w + 2 * pad))
        points, facing = values[hit][:, :3].astype(float), values[hit][:, 3:].astype(float)
        facing /= np.maximum(np.linalg.norm(facing, axis=1), 1e-9)[:, None]
        total = np.zeros((len(points), 3), np.float32)
        weight = np.zeros(len(points), np.float32)
        if 'shots' in part:
            # Project the face from its portrait. A nose or brow tilts its surface normal
            # sideways, but still belongs to the front photograph at this point.
            mid = np.array([0., .005])
            radial = points[:, :2] - mid
            radial /= np.maximum(np.linalg.norm(radial, axis=1), 1e-9)[:, None]
            facing = np.column_stack([radial, np.zeros(len(radial))])
        for name, shot in part.get('shots', shots).items():
            share = np.clip((facing @ shot.normal - .12) / .88, 0, 1) ** 3
            col, row = shot.px(points)
            if 'carry' in part:
                col, row = part['carry'][name](col, row)
            elif 'shots' not in part:
                # Only where this photograph really sees this point, not what stands in front of it.
                c = np.clip(np.round(col).astype(int), 0, shot.mask.shape[1] - 1)
                r = np.clip(np.round(row).astype(int), 0, shot.mask.shape[0] - 1)
                share = share * (points @ shot.normal >= shot.buffer[r, c] - .025)
                if part.get('avoid') and avoid.get(name):
                    box = avoid[name]
                    share = share * ~((col > box[0] - 8) & (col < box[2] + 8) & (row > box[1] - 34) & (row < box[3] + 8))
            share = share * shot.solid(col, row)
            if person.key == 'clinker' and part['name'] == 'coat' and name == 'front':
                # The standing photograph shows trousers through the unbuttoned
                # coat. The joined lap needs the cloth either side of the opening.
                d = col - shot.centre
                opening = smooth(211,285,row) * (1 - smooth(0,58,np.abs(d)))
                col = col + np.where(d < 0, -13, 19) * opening
            total += shot.sample(col, row) * share[:, None]
            weight += share
        rgb = np.zeros((h + 2 * pad, w + 2 * pad, 3), np.float32)
        ok = np.zeros(hit.shape, bool)
        if 'scarf' in part:
            shot = part['scarf']
            total = shot.sample(*shot.px(points))
            weight[:] = 1.
        seen = weight > .08
        colour = total / np.maximum(weight, 1e-6)[:, None]
        if part['name'].startswith('leg'):
            # The boots' own colour, from the lowest 12 cm of each leg: the sole's rubber is taken from it below.
            boots.append(colour[seen & (points[:, 2] < .12)])
        if part['name'] == 'top' and spec.get('coat_flank'):
            # The sack and sleeve hide this flank in the profile photograph. Lay
            # adjacent photographed coat cloth across the hidden area in two axes.
            view, (left, top, right, bottom) = spec['coat_flank']
            across, depth, height = points.T
            flank = smooth(.082, .146, across) * smooth(.08, .66, facing[:, 0])
            flank *= smooth(.84, 1.02, height) * (1 - smooth(1.41, 1.57, height))
            flank *= 1 - smooth(.085, .174, np.abs(depth))
            u = np.clip((depth + .15) / .31, 0, 1)
            v = np.clip((1.54 - height) / .62, 0, 1)
            cloth = shots[view].sample(left + u * (right-left), top + v * (bottom-top))
            blend = np.where(seen, flank, np.where(flank > .02, 1., 0.))[:, None]
            colour = colour * (1-blend) + cloth * blend
            seen |= flank > .02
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
    rubber = None
    if spec.get('sole_rubber'):
        # CREW-BOOT-SOLES: a sole is the bottom of a leg's shell, and no photograph sees it. It takes a patch of its own
        # beside the dark one: the boot's photographed colour, darker, worn rubber and never black.
        photographed = np.concatenate(boots) if boots else np.zeros((0, 3), np.float32)
        boot = photographed.mean(axis=0) if len(photographed) else dark / .22
        rubber = np.maximum(boot * .62, 34.) * np.array([1.04, 1., .94])
        atlas[size - 14:, size - 28:size - 14] = rubber
        done[size - 14:, size - 28:size - 14] = True
        print(f'  soles: boot colour {np.round(boot).astype(int).tolist()}, rubber {np.round(rubber).astype(int).tolist()}')
    spread(atlas, done, 6)
    atlas[~done] = dark
    store = person.caps
    names = sorted({bone for row in store['weights'] for bone in row})
    weights = {bone: np.array([row.get(bone, 0) for row in store['weights']]) for bone in names}
    corner = np.tile(((size - 7) / size, 7 / size), (sum(len(face) for face in store['faces']), 1))
    if rubber is not None:
        # A sole's faces lie at the ground; every collar, cuff and hem lies far above it and keeps the dark patch.
        height, at = np.array(store['verts'])[:, 2], 0
        for face in store['faces']:
            if all(height[i] < .02 for i in face):
                corner[at:at + len(face)] = ((size - 21) / size, 7 / size)
            at += len(face)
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

def fit_rest_pose(person, caps):
    # The photographs expose the sides of each sleeve. Lower the whole arm, including the
    # bone centres, only after projecting the picture so the rig rests with hands at the hips.
    for side, sign in (('L', -1), ('R', 1)):
        origin = person.joints['shoulder' + side].copy()
        angle = math.radians(person.spec.get('rest_angle', 2)) * sign
        turn = np.array(Matrix.Rotation(angle, 3, 'Y'))
        offset = origin[0] * .11 if person.key == 'clinker' else 0.
        def move(point):
            dest = origin + turn @ (point - origin)
            dest[0] += offset
            return dest
        for part in [*(piece['object'] for piece in person.parts), caps]:
            names = {g.index for g in part.vertex_groups if g.name in
                     ('upper_arm.' + side, 'forearm.' + side, 'hand.' + side)}
            for vertex in part.data.vertices:
                if any(g.group in names and g.weight > 0 for g in vertex.groups):
                    vertex.co = move(np.array(vertex.co))
        for name in ('shoulder', 'elbow', 'wrist', 'tip'):
            joint = name + side
            person.joints[joint] = move(person.joints[joint])
    if person.key == 'clinker':
        for part in person.parts:
            if part['name'] == 'coat':
                for v in part['object'].data.vertices:
                    height = v.co.z
                    upper = smooth(person.joints['pelvis'][2] - .08, person.joints['chest'][2], height)
                    v.co.x *= .87 + .24 * upper
        for v in caps.data.vertices:
            names = {caps.vertex_groups[g.group].name for g in v.groups}
            if names & {'chest','pelvis'}:
                v.co.x *= 1.11


def build(key, spec):
    print(f'{key}: way B from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = Person(key, spec)
    base = Base(spec['base'])
    head_builder.add(person, Shot, make_object, wrap, root)
    add_hands(person, base)
    for shell in spec['shells']:
        for side in ('LR' if shell.get('sides') else ('',)):
            (column if shell['kind'] == 'column' else limb)(person, shell, side)
    image, caps = paint(person)
    fit_rest_pose(person, caps)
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
    assert count <= spec['max_triangles'] and size <= spec['max_bytes'], 'over the character budget'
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
