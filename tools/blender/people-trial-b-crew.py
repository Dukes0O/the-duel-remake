"""PEOPLE-TRIAL, way B for a crew fighter: Cinder on the jointed base body, on today's crew skeleton.

The method is the one tools/blender/people-trial-b.py describes, and this file runs that file as a
library without changing it. The base body's head and hands are kept and fitted to the photographs.
Every garment is a shell of rings measured from the photographs. One picture wraps the whole person.

A crew fighter differs from a story person in four ways, and each has its own code here.

1. Her photographs are three crops of one sheet with a dark studio. A pixel is hers when its colour
   differs from the studio colour of its row. Nobody photographed her other side, so the profile is
   mirrored to stand for it.
2. She keeps today's skeleton and its twelve movements. The body is bound to the armature of
   public/assets/models/wasteland/crew/<name>.glb. One thing changes: each shoulder joint moves from
   the arm's outer surface to the middle of the arm, head and tail together, so every keyed movement
   turns the arm the same way as before.
3. Today's skeleton is one general skeleton scaled to her height, so its elbow and wrist do not lie on
   her photographed arm. Each arm shell follows the arm as the photographs show it, and each ring is
   as deep as the profile shows the arm at that height. The joints only decide the weights.
4. The base head is bald. Her hair is one more shell measured from the photographs. Round the face
   and in front of the ears the shell runs inside the head, so the face shows.

The arm lines and the arm's depth on the profile were measured on her front, back and side photographs.
Columns in the table below are the sheet's own columns.

blender -b --factory-startup -t 2 --python tools/blender/people-trial-b-crew.py -- --root . [--render DIR]
"""
import argparse
import json
import math
import os
import runpy
import sys
import time
from contextlib import contextmanager
from pathlib import Path

CREW = {
    'cinder': {
        'out': 'cinder-b.glb', 'base': 'Female', 'today': 'public/assets/models/wasteland/crew/cinder.glb',
        'sheet': 'tools/blender/references/shared/wasteland-crew-2.png',
        'studio': (535, 540), 'tolerance': 26, 'rim_tolerance': 42, 'crown': 44, 'sole': 650, 'height': 1.76,
        # The floor's shadow reaches this many rows above the sole. A boot is this many pixels wider at the sole
        # than it is just above the shadow.
        'floor': (22, 4),
        # View: first column, one past the last column, and the column of her centre line.
        'crops': {'front': (0, 216, 111), 'left': (216, 342, 262), 'rear': (342, 535, 439)},
        # What is known of the base body: the chin's height, and which way its side names run.
        'base_facts': {'chin': 1.536, 'sides': {'l': 'R', 'r': 'L'}},
        # The line between each arm and the trunk on the front photograph: the top of the sleeve seam, the
        # armpit, one turn in the air beside the arm, and a point low in that air. Above the armpit the arm
        # runs `reach` pixels into the trunk, so the two shells overlap.
        'arms': {'L': {'seam': (59, 160), 'armpit': (64, 238), 'bend': (58, 285), 'gap': (38, 388)},
                 'R': {'seam': (163, 160), 'armpit': (159, 238), 'bend': (163, 280), 'gap': (194, 388)}},
        'reach': 10, 'arm_rows_to': 400, 'tip_row': 384,
        # (row, the arm's front edge, its back edge) on the profile.
        'arm_depth': [(165, 290, 248), (180, 293, 247), (200, 291, 250), (220, 288, 253), (240, 290, 252),
                      (265, 290, 256), (285, 293, 262), (300, 300, 265), (320, 303, 268), (340, 303, 274),
                      (365, 300, 280), (385, 298, 284)],
        # The profile shows a canister and the scarf's tail behind her. The trunk's back stops at this line.
        'trunk_back': [(140, 236), (165, 238), (185, 246), (290, 247), (350, 240), (385, 243)],
        # The trousers' outline is evened out from this row down, over this many rows.
        'even': (400, 9),
        # Head: the rows of the chin and of the top of the skull under the hair, the skull's half width in
        # pixels, the columns of the nose tip, the forehead and the back of the skull on the profile, the row
        # the neck runs down to inside the scarf, the neck's half width at the chin with its widening, the
        # skull's half width on the back photograph, and the last row of hair above the scarf there.
        'head': {'chin': 137, 'top': 68, 'half_width': 25, 'nose': 315, 'forehead': 306, 'occiput': 244,
                 'neck_to': 162, 'neck': (.045, .12), 'rear_half_width': 32, 'nape': 126, 'triangles': 760},
        # Hair: its rows, the columns that hold it on the front photograph and on the profile, and how many
        # pixels of loose strand are taken off before it is measured. `hairline` is the row where the hair
        # ends at each angle round the head from the nose. `behind` is the angle where the hair behind the
        # ear begins and the angle where it is whole.
        # `nape` is the row where the hair starts to narrow, the row where it ends, and its half width there (metres).
        'hair': {'rows': (47, 128), 'front': (62, 160), 'profile': (218, 320), 'wisps': 2, 'around': 20, 'power': 2.,
                 'gap': .02, 'hairline': [(0, 80), (50, 90), (62, 99), (114, 99)], 'behind': (102, 114),
                 'nape': (98, 128, .06)},
        # Gloves: where each hand is on each photograph (left column, top row, right column, bottom row).
        'hands': {'scale': 1.0, 'curl': 1.0, 'glove': .004, 'photo': {
            'front': {'L': (13, 335, 47, 397), 'R': (175, 335, 210, 397)},
            'rear': {'L': (498, 335, 530, 399), 'R': (344, 335, 374, 399)},
            'left': (264, 335, 303, 393)}},
        'shells': [
            # `neck_ring` is the radius of the scarf's last ring inside the neck, how far under the chin it lies
            # at the front, and the row it rises to at the sides and the nape. `tuck` is the height of the hem
            # that draws in, and how far it draws in across and in depth.
            {'name': 'top', 'kind': 'column', 'rows': (139, 372), 'around': 24, 'power': 2.4, 'limit': 'armpits',
             'collar': (0., .022, 0.), 'weights': 'trunk', 'vent': .03, 'follow': (1., .6),
             'neck_ring': (.036, .008, 131), 'tuck': (.06, (.86, .76))},
            # `ball` is the arm's rounded end at the shoulder: how far each ring lies above the joint and how
            # wide it is, as a share of the arm there.
            {'name': 'arm', 'kind': 'arm', 'sides': True, 'extend': .006, 'around': 12, 'deepest': 1.4, 'weights': 'arm',
             'ball': ((.043, .15), (.038, .5), (.027, .8), (.013, .95)), 'caps': {'top': (.5, 0), 'bottom': (.86, .02)}},
            # A glove hangs against each thigh down to row 397, so the thigh is measured below the hands.
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (346, 644), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 400, 'around': 12, 'power': 2.3, 'depth': .92, 'weights': 'leg', 'sole': True,
             'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        'atlas': 1024, 'quality': 84, 'max_triangles': 8000, 'max_bytes': 1783380,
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
    print(json.dumps({'blend': [], 'glb': [str(OUT / row['out']) for row in CREW.values()]}))
    raise SystemExit(0)
started = time.time()

# The story person's builder is the library. It builds only the people named in --only, so a name it
# does not hold makes it define everything and build nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-trial-b.py'), run_name='people_trial_b')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector
from photo_model import Photo, shrink, tidy

Shot, Person, Base, BASES = B['Shot'], B['Person'], B['Base'], B['BASES']
column, finish_shell, add_caps, add_hands, paint = B['column'], B['finish_shell'], B['add_caps'], B['add_hands'], B['paint']
section, thin, tube, make_object, wrap, fit_box = B['section'], B['thin'], B['tube'], B['make_object'], B['wrap'], B['fit_box']
grow, smooth, unit, spread, Y = B['grow'], B['smooth'], B['unit'], B['spread'], B['Y']
X, Z = np.array((1., 0., 0.)), np.array((0., 0., 1.))


# ---------------------------------------------------------------------------
# The photographs: three crops of one sheet

class CrewShot(Shot):
    """One crop of a crew sheet, or the profile mirrored to stand for the side nobody photographed."""

    def __init__(self, name, rgb, mask, centre, spec):
        self.name = name
        self.centre, self.ground, self.crown = centre, spec['sole'], spec['crown']
        self.scale = spec['height'] / (self.ground - self.crown)
        self.normal = np.array(self.NORMALS[name], float)
        self.mask, self.rgb = mask, rgb
        self.near = grow(mask, 3)
        self.cover = None
        self.buffer = None

    @property
    def buffer(self):
        return self._buffer

    @buffer.setter
    def buffer(self, value):
        # A profile shows the hanging arm in front of the trunk and the thigh. Whatever stands behind the
        # photographed arm is hidden there, wherever the arm as built happens to lie.
        if value is not None and self.cover is not None:
            region, depth = self.cover
            value = np.where(region, np.maximum(value, depth), value)
        self._buffer = value


def close_specks(mask, most):
    """A studio-coloured speck inside her outline (a grey buckle) is hers. The air beside an arm is larger and stays air."""
    air = ~mask
    seen = np.zeros(mask.shape, bool)
    out = mask.copy()
    height, width = mask.shape
    for r0, c0 in zip(*np.nonzero(air)):
        if seen[r0, c0]:
            continue
        stack, cells, open_air = [(int(r0), int(c0))], [], False
        seen[r0, c0] = True
        while stack:
            r, c = stack.pop()
            cells.append((r, c))
            for rr, cc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if rr < 0 or cc < 0 or rr >= height or cc >= width:
                    open_air = True
                elif air[rr, cc] and not seen[rr, cc]:
                    seen[rr, cc] = True
                    stack.append((rr, cc))
        if not open_air and len(cells) <= most:
            rows, cols = zip(*cells)
            out[list(rows), list(cols)] = True
    return out


def read_sheet(spec):
    sheet = Photo(root / spec['sheet']).rgb().astype(np.float32)
    # The studio is grey, darker towards the floor. A pixel is hers when it differs from its row's studio colour.
    studio = np.median(sheet[:, spec['studio'][0]:spec['studio'][1]], axis=1)
    hers = np.linalg.norm(sheet - studio[:, None, :], axis=2) > spec['tolerance']
    hers[spec['sole']:] = False
    shots = {}
    sole, (floor, slack) = spec['sole'], spec['floor']
    apart = np.linalg.norm(sheet - studio[:, None, :], axis=2)
    for name, (left, right, centre) in spec['crops'].items():
        plain = tidy(hers[:, left:right], 1)
        mask = close_specks(plain, 40)
        if name != 'left':
            # The floor's shadow joins the boots along the ground. Near the sole keep only what stands under the boots.
            boots = grow(mask[sole - floor - 1:sole - floor], slack)[0]
            mask[sole - floor:sole] &= boots[None, :]
        rgb = sheet[:, left:right].copy()
        # No studio colour may reach the picture. The outline's own rim is half studio, a closed speck is all
        # studio, and loose hair near the rim is hair thinned with studio. Her colours are repeated outward
        # from the pixels that are surely hers: two pixels inside the outline and clear of every speck, and,
        # within seven pixels of the outline, only those well apart from the studio colour.
        inside = shrink(plain & mask, 2) & (shrink(mask, 7) | (apart[:, left:right] > spec['rim_tolerance']))
        known = inside.copy()
        spread(rgb, known, 24)
        rgb[~known] = rgb[inside].mean(axis=0)
        shots[name] = CrewShot(name, rgb, mask, centre - left, spec)
    left = shots['left']
    width = left.mask.shape[1]
    shots['side'] = CrewShot('side', left.rgb[:, ::-1].copy(), left.mask[:, ::-1].copy(), width - 1 - left.centre, spec)
    return shots


def save_mask(folder, name, mask):
    image = bpy.data.images.new(name, mask.shape[1], mask.shape[0])
    pixels = np.repeat(mask[::-1].astype(np.float32).ravel(), 4)
    pixels[3::4] = 1
    image.pixels.foreach_set(pixels)
    image.filepath_raw = str(folder / (name + '.png'))
    image.file_format = 'PNG'
    image.save()
    bpy.data.images.remove(image)


class CrewPerson(Person):
    def __init__(self, key, spec, shots, joints):
        self.key, self.spec, self.shots, self.joints = key, spec, shots, joints
        self.parts = []
        self.caps = {'verts': [], 'faces': [], 'weights': []}

    @contextmanager
    def measured_on(self, masks):
        """While a shell is measured, the photographs show only what belongs to that shell."""
        kept = {name: self.shots[name].mask for name in masks}
        for name, mask in masks.items():
            self.shots[name].mask = mask
        try:
            yield
        finally:
            for name, mask in kept.items():
                self.shots[name].mask = mask


def even_run(mask, rows, column_at, window):
    """Even out, along these rows, the run of pixels that holds the given column.

    Baggy cloth steps in and out from row to row, and the library gives a shell a ring for every step
    of four millimetres. Each edge of the run takes the mean of `window` rows.
    """
    kept, lo, hi = [], [], []
    for row in rows:
        line, col = mask[row], int(round(column_at(row)))
        if not line[col]:
            continue
        a = b = col
        while a > 0 and line[a - 1]:
            a -= 1
        while b < len(line) - 1 and line[b + 1]:
            b += 1
        kept.append(row)
        lo.append(a)
        hi.append(b + 1)
    kernel = np.ones(window) / window
    even = [np.convolve(np.pad(np.array(edge, float), window // 2, mode='edge'), kernel, mode='valid') for edge in (lo, hi)]
    for row, a, b, a2, b2 in zip(kept, lo, hi, *even):
        mask[row, a:b] = False
        mask[row, int(round(a2)):int(round(b2))] = True


def air_runs(line):
    edges = np.flatnonzero(np.diff(np.concatenate(([0], line.astype(np.int8), [0]))))
    return list(zip(edges[::2].tolist(), edges[1::2].tolist()))


def arm_lines(spec, mask):
    """On each row, the column of the line between an arm and the trunk on the front photograph."""
    lines = {}
    for side, marks in spec['arms'].items():
        points = [marks[name] for name in ('seam', 'armpit', 'bend', 'gap')]
        edge = np.full(mask.shape[0], np.nan)
        rows = np.arange(points[0][1], spec['arm_rows_to'] + 1)
        edge[rows] = np.interp(rows, [p[1] for p in points], [p[0] for p in points])
        # The air is not a straight strip. On each row take the middle of the air nearest the measured line.
        # Below the last mark the fingertips curl, and the nearest air is the air outside the hand: the line holds.
        for row in range(marks['armpit'][1], marks['gap'][1] + 1):
            guess = int(round(edge[row]))
            air = air_runs(~mask[row, guess - 8:guess + 9])
            if air:
                a, b = min(air, key=lambda run: abs((run[0] + run[1] - 1) / 2 - 8))
                edge[row] = guess - 8 + (a + b - 1) / 2
        edge[marks['gap'][1]:spec['arm_rows_to'] + 1] = edge[marks['gap'][1]]
        lines[side] = edge
    return lines


def split_front(spec, mask, lines):
    """The front photograph's pixels of each arm, with and without its reach into the trunk, and of the rest of her."""
    rows = np.arange(mask.shape[0])[:, None]
    cols = np.arange(mask.shape[1])[None, :]
    arms, reaching, rest = {}, {}, mask.copy()
    for side, sign in (('L', -1), ('R', 1)):
        edge = lines[side][:, None]
        armpit = spec['arms'][side]['armpit'][1]
        with np.errstate(invalid='ignore'):
            beyond = (cols - edge) * sign
            arms[side] = mask & (beyond > 0)
            into = spec['reach'] * np.clip((armpit - rows) / 12, 0, 1)
            reaching[side] = mask & (beyond > -into)
        rest &= ~(arms[side] & (rows >= armpit))
    return arms, reaching, rest


# ---------------------------------------------------------------------------
# Today's skeleton

RIG_JOINTS = {'pelvis': 'pelvis', 'chest': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'upper_arm', 'elbow': 'forearm',
              'wrist': 'hand', 'hip': 'thigh', 'knee': 'shin', 'ankle': 'foot'}


def read_rig(spec):
    """Today's armature with its muted tracks, at rest, and nothing else of today's file."""
    bpy.ops.import_scene.gltf(filepath=str(root / spec['today']))
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    assert all(abs(rig.matrix_world[i][j] - (i == j)) < 1e-6 for i in range(4) for j in range(4)), 'the armature is not at the origin'
    for obj in [o for o in bpy.data.objects if o is not rig]:
        bpy.data.objects.remove(obj, do_unlink=True)
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    bpy.context.view_layer.update()
    bones = rig.data.bones
    joints = {'ground': np.zeros(3), 'crown': np.array((0, 0, spec['height']))}
    for name, bone in RIG_JOINTS.items():
        if bone in bones:
            joints[name] = np.array(bones[bone].head_local)
        else:
            for side in 'LR':
                joints[name + side] = np.array(bones[f'{bone}.{side}'].head_local)
    for side in 'LR':
        joints['toe' + side] = np.array(bones['foot.' + side].tail_local)
    return rig, joints


def lay_arms(person, spec, arms):
    """Where each arm lies on the photographs, and how deep it is at each height.

    The shoulder joint goes to the middle of the arm at its own height. The elbow, wrist and fingertip
    points that guide the shell keep the heights of today's joints and take their place across and in
    depth from the photographs. Returns how far each shoulder joint moves.
    """
    front, profile = person.shots['front'], person.shots['left']
    left = spec['crops']['left'][0]
    table = sorted(((front.ground - row) * front.scale, -(a - left - profile.centre) * profile.scale,
                    -(b - left - profile.centre) * profile.scale) for row, a, b in spec['arm_depth'])
    levels = np.array([t[0] for t in table])
    middle = np.array([(t[1] + t[2]) / 2 for t in table])
    half = np.array([(t[2] - t[1]) / 2 for t in table])
    person.arm_depth = (lambda z: np.interp(z, levels, middle), lambda z: np.interp(z, levels, half))
    moves = {}
    for side in 'LR':
        def on_arm(z, x, side=side):
            with person.measured_on({'front': arms[side]}):
                run = front.run(front.ground - z / front.scale, front.centre + x / front.scale, 14)
            assert run, f'no arm {side} on the front photograph at height {z:.3f}'
            return np.array((((run[0] + run[1]) / 2 - front.centre) * front.scale, float(person.arm_depth[0](z)), z))
        was = person.joints['shoulder' + side]
        person.joints['shoulder' + side] = on_arm(was[2], was[0])
        moves[side] = person.joints['shoulder' + side] - was
        for name in ('elbow', 'wrist'):
            person.joints[name + side] = on_arm(person.joints[name + side][2], person.joints[name + side][0])
        person.joints['tip' + side] = on_arm(person.z(spec['tip_row']), person.joints['wrist' + side][0])
        print(f'  arm {side}: shoulder joint moves {moves[side].round(3).tolist()} to {person.joints["shoulder" + side].round(3).tolist()};'
              f' elbow {person.joints["elbow" + side].round(3).tolist()}, wrist {person.joints["wrist" + side].round(3).tolist()},'
              f' fingertips {person.joints["tip" + side].round(3).tolist()}')
    return moves


def cover_profiles(person, spec):
    """Mark, on each profile, the pixels of the photographed arm and how near the camera the arm is there."""
    profile = person.shots['left']
    left = spec['crops']['left'][0]
    region = np.zeros(profile.mask.shape, bool)
    depth = np.zeros(profile.mask.shape, np.float32)
    rows = [row for row, _, _ in spec['arm_depth']]
    box = spec['hands']['photo']['left']
    joints = [person.joints[name + 'L'] for name in ('shoulder', 'elbow', 'wrist', 'tip')]
    for row in range(rows[0], box[3] + 1):
        a = np.interp(row, rows, [a for _, a, _ in spec['arm_depth']]) - left
        b = np.interp(row, rows, [b for _, _, b in spec['arm_depth']]) - left
        if row >= box[1]:
            a, b = max(a, box[2] - left), min(b, box[0] - left)
        region[row, max(int(b) - 2, 0):int(a) + 3] = True
        z = person.z(row)
        out = abs(float(np.interp(z, [p[2] for p in joints][::-1], [p[0] for p in joints][::-1])))
        depth[row] = out + .012
    person.shots['left'].cover = (region, depth)
    person.shots['side'].cover = (region[:, ::-1].copy(), depth[:, ::-1].copy())


# ---------------------------------------------------------------------------
# Head, hair and arms

def add_shell(person, name, rings, weights, caps):
    """A shell of rings that follows the joints given (the library's finish_shell knows a trunk, a leg and an arm)."""
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = tube(rings, 1 - travel / travel[-1])
    weights = {bone: np.full(len(verts), float(value)) for bone, value in weights.items()}
    add_caps(person, rings, weights, caps)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    obj = make_object(name, verts, faces, weights, uvs)
    person.parts.append({'name': name, 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True, 'avoid': None, 'side': ''})
    print(f'  {name}: {len(rings)} rings, {len(faces) * 2} triangles, girth {girth:.2f} m, length {travel[-1]:.2f} m')
    return obj


def add_head(person, base):
    """The base head fitted to her skull as the photographs show it under the hair, with a plain neck into the scarf."""
    spec, shots = person.spec['head'], person.shots
    front, profile, rear = shots['front'], shots['left'], shots['rear']
    left, back = person.spec['crops']['left'][0], person.spec['crops']['rear'][0]
    info = BASES[base.kind]
    keep = base.weights['Head'] + base.weights['neck_01'] >= .5
    skull = (base.weights['Head'] >= .5) & (base.verts[:, 2] > info['chin'])
    lo, hi = base.verts[skull].min(0), base.verts[skull].max(0)
    chin, top = person.z(spec['chin']), person.z(spec['top'])
    half = spec['half_width'] * front.scale
    behind = lambda col: -(col - left - profile.centre) * profile.scale
    y0, y1, brow = behind(spec['nose']), behind(spec['occiput']), behind(spec['forehead'])
    scale = np.array((2 * half / (hi[0] - lo[0]), (y1 - y0) / (hi[1] - lo[1]), (top - chin) / (hi[2] - info['chin'])))
    origin = np.array(((lo[0] + hi[0]) / 2, lo[1], hi[2]))
    target = np.array((0., y0, top))
    fit = lambda points: target + (np.asarray(points) - origin) * scale
    print(f'  head: the base head is scaled {scale.round(3).tolist()} to the photographs (width, depth, height)')
    weights = {'head': base.weights['Head'], 'neck': base.weights['neck_01'],
               'chest': base.weights['spine_02'] + base.weights['spine_03'] + base.weights['clavicle_l'] + base.weights['clavicle_r']}
    # The neck runs down into the scarf as a plain column round the base neck's own line.
    fitted = fit(base.verts)
    low, high = fit(base.head['neck_01']), fit(base.head['Head'])
    axis = low[:2] + (high[:2] - low[:2]) * ((fitted[:, 2:] - low[2]) / (high[2] - low[2]))
    off = fitted[:, :2] - axis
    reach = np.linalg.norm(off, axis=1)
    width, widen = spec['neck']
    start, ease = chin + .02, .03
    most = width + widen * np.maximum(start - fitted[:, 2], 0)
    below = (fitted[:, 2] < chin - .01) | ((fitted[:, 2] < start) & (base.weights['Head'] < .5))
    keep = (keep | (below & (reach < most + .06))) & (fitted[:, 2] >= person.z(spec['neck_to']))
    pull = below & (reach > most)
    hold = smooth(start, start - ease, fitted[pull, 2])
    fitted[pull, :2] = axis[pull] + off[pull] * (1 + (most[pull] / reach[pull] - 1) * hold)[:, None]
    person.neck = (low, high)
    obj = base.piece(keep, fitted, weights, 'head', spec['triangles'])
    size = wrap(obj, np.array((0., (y0 + y1) / 2, 0.)), Z, X, -Y, 1.1)
    head_points = fit(base.verts[skull])
    # Each photograph's picture of the skull is carried onto the head as built: the face from the front, the
    # ear and cheek from the profile. Under the hair the head takes the hair's own colours.
    wide = profile.mask.shape[1]
    boxes = {'front': (front.centre - spec['half_width'], spec['top'], front.centre + spec['half_width'], spec['chin']),
             'rear': (rear.centre - spec['rear_half_width'], spec['top'], rear.centre + spec['rear_half_width'], spec['chin']),
             'left': (spec['occiput'] - left, spec['top'], spec['nose'] - left, spec['chin']),
             'side': (wide - 1 - (spec['nose'] - left), spec['top'], wide - 1 - (spec['occiput'] - left), spec['chin'])}
    # Below the chin the photographs show the scarf and the mask, and the back photograph shows the scarf from
    # the nape down. The neck repeats the skin under the jaw, and the nape the hair above the scarf.
    last = {'front': spec['chin'] - 2, 'left': spec['chin'] - 2, 'side': spec['chin'] - 2, 'rear': spec['nape']}
    carried = {}
    for name, box in boxes.items():
        carry = fit_box(shots[name], head_points, box)
        carried[name] = lambda col, row, carry=carry, name=name: (carry(col, row)[0], np.minimum(carry(col, row)[1], last[name]))
    person.parts.append({'name': 'head', 'object': obj, 'size': size, 'span': 1.1, 'density': 2., 'carry': carried})
    # The skull as an egg, for the hair to lie on: its middle and its half width, half depth and half height.
    person.skull = (np.array((0., (brow + y1) / 2, (chin + top) / 2)), np.array((half + .003, (y1 - brow) / 2, (top - chin) / 2)))


def add_hair(person):
    """Her hair: a shell as wide as the front photograph shows it and as deep as the profile shows it, row by row."""
    spec, front, profile = person.spec['hair'], person.shots['front'], person.shots['left']
    left = person.spec['crops']['left'][0]
    # Loose strands stand centimetres off her head. The shell is measured on the hair without them.
    whole = {name: grow(shrink(person.shots[name].mask, spec['wisps']), spec['wisps']) for name in ('front', 'left')}
    f0, f1 = spec['front']
    p0, p1 = spec['profile'][0] - left, spec['profile'][1] - left
    rows = []
    for row in range(spec['rows'][0], spec['rows'][1] + 1):
        across = np.flatnonzero(whole['front'][row, f0:f1]) + f0
        deep = np.flatnonzero(whole['left'][row, p0:p1]) + p0
        if len(across) < 3 or len(deep) < 3:
            continue
        rows.append((person.z(row), (across[0] - front.centre) * front.scale, (across[-1] + 1 - front.centre) * front.scale,
                     -(deep[-1] + 1 - profile.centre) * profile.scale, -(deep[0] - profile.centre) * profile.scale))
    rows = np.array(rows)
    # Curls step in and out from row to row. Each edge takes the middle value of five rows, then their mean.
    for blend in (np.median, np.mean):
        padded = np.pad(rows[:, 1:], ((2, 2), (0, 0)), mode='edge')
        rows[:, 1:] = blend(np.stack([padded[k:k + len(rows)] for k in range(5)]), axis=0)
    # Below the ears her hair is loose curls behind the neck, not a mass as wide as the strands reach.
    row_from, row_to, narrow = spec['nape']
    start = person.z(row_from)
    own = np.interp(start, rows[::-1, 0], ((rows[:, 2] - rows[:, 1]) / 2)[::-1])
    for row in rows:
        if row[0] < start:
            most = np.interp(row[0], [person.z(row_to), start], [narrow, own])
            middle = (row[1] + row[2]) / 2
            row[1], row[2] = max(row[1], middle - most), min(row[2], middle + most)
    rows = thin([tuple(row) for row in rows], .004, spec['gap'], lambda row: row)
    rings = np.array([section(np.array(((x0 + x1) / 2, (y0 + y1) / 2, z)), X, Y, (x1 - x0) / 2, (y1 - y0) / 2,
                              spec['around'], spec['power']) for z, x0, x1, y0, y1 in rows])
    # The top of the bun and the ends of the curls close as domes.
    def dome(ring, steps, away):
        middle = ring.mean(0)
        return [middle + (ring - middle) * scale + Z * rise * away for scale, rise in steps]
    rings = np.concatenate([np.array(dome(rings[0], ((.3, .012), (.75, .007)), 1)), rings,
                            np.array(dome(rings[-1], ((.8, .008), (.4, .014)), -1))])
    centre, radii = person.skull
    rel = rings - centre
    # Nowhere may the scalp stand through the hair.
    egg = np.sqrt(((rel / radii) ** 2).sum(axis=2))
    rings = centre + rel * np.where(egg < 1.08, 1.08 / np.maximum(egg, 1e-6), 1.)[..., None]
    # Round the face and in front of the ears there is no hair: there the shell runs inside the head.
    rel = rings - centre
    turn = np.degrees(np.arctan2(np.abs(rel[..., 0]), -rel[..., 1]))
    line = person.z(np.interp(turn, [a for a, _ in spec['hairline']], [row for _, row in spec['hairline']]))
    bare = (1 - smooth(line - .012, line + .002, rings[..., 2])) * (1 - smooth(spec['behind'][0], spec['behind'][1], turn))
    level = np.sqrt(np.clip(1 - (rel[..., 2] / radii[2]) ** 2, .04, 1))
    way = rel[..., :2] / radii[:2]
    way /= np.maximum(np.linalg.norm(way, axis=2), 1e-6)[..., None]
    inside = centre[:2] + way * radii[:2] * (level * .7)[..., None]
    rings[..., :2] = rings[..., :2] * (1 - bare[..., None]) + inside * bare[..., None]
    add_shell(person, 'hair', rings, {'head': 1.}, {'top': (.5, 0), 'bottom': (.5, 0)})


def fit_top(person, spec, obj):
    """Close the top's two ends: the scarf onto the neck, and the hem inside the trouser legs.

    The library ends a shell with a dark lid a little way inside. Her scarf is far wider than her
    neck, so that lid showed as a black disc under her chin. And her top ends on her thighs, where a
    lid's edge stood off the legs as a hem.
    """
    around = spec['around']
    mesh = obj.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    rings = co.reshape(-1, around, 3)
    # The first ring becomes a ring inside the neck. Her scarf lies snug: under the chin at the front, and up
    # to the jaw at the sides and the nape, so its top rises from the measured rim to the neck.
    radius, under, jaw = spec['neck_ring']
    low, high = person.neck
    way = rings[0, :, :2] - rings[0, :, :2].mean(0)
    turn = np.degrees(np.arctan2(np.abs(way[:, 0]), -way[:, 1]))
    front = person.z(person.spec['head']['chin']) - under
    z = front + (person.z(jaw) - front) * smooth(20, 80, turn)
    middle = low[:2] + (high[:2] - low[:2]) * ((z[:, None] - low[2]) / (high[2] - low[2]))
    rings[0, :, :2] = middle + way / np.linalg.norm(way, axis=1)[:, None] * radius
    rings[0, :, 2] = z
    # The last rings draw in, so the top's end lies inside the legs' shells.
    depth, drawn = spec['tuck']
    floor = rings[-1, :, 2].mean()
    middle = rings[-1, :, :2].mean(0)
    low_down = smooth(floor + depth, floor, rings[..., 2])
    rings[..., :2] = middle + (rings[..., :2] - middle) * (1 - (1 - np.array(drawn)) * low_down[..., None])
    mesh.vertices.foreach_set('co', rings.ravel())
    mesh.update()
    add_caps(person, rings, B['read_object'](obj)[2], {'bottom': (.9, 0)})


def arm(person, spec, side):
    """An arm's shell: as wide as the arm's own pixels on the front photograph, as deep as the profile shows the arm."""
    front = person.shots['front']
    mask = person.arm_masks[side]
    high, wide = mask.shape
    middle, half = person.arm_depth
    points = [person.joints[name + side] for name in ('shoulder', 'elbow', 'wrist')]
    points.append(points[-1] + unit(points[-1] - points[-2]) * spec.get('extend', 0))
    lengths = np.cumsum([0] + [np.linalg.norm(b - a) for a, b in zip(points, points[1:])])
    stations = []
    for s in np.arange(0, lengths[-1] + .001, .0125):
        i = min(int(np.searchsorted(lengths, s, 'right')) - 1, len(points) - 2)
        t = unit(points[i + 1] - points[i])
        centre = points[i] + t * (s - lengths[i])
        e1 = unit(np.cross(t, Y))
        col, row = front.px(centre)
        step = np.array((e1[0], -e1[2]))
        step /= np.linalg.norm(step)
        found = []
        for sign in (1, -1):
            reach = 30.
            for k in range(1, 60):
                c, r = int(round(col + sign * step[0] * k / 2)), int(round(row + sign * step[1] * k / 2))
                if not (0 <= r < high and 0 <= c < wide) or not mask[r, c]:
                    reach = (k - 1) / 2
                    break
            found.append(reach)
        a = (found[0] + found[1]) / 2 * front.scale
        centre = centre + e1 * (found[0] - found[1]) / 2 * front.scale
        centre[1] = middle(centre[2])
        stations.append([s, centre, t, e1, a, 0.])
    widths = np.array([st[4] for st in stations])
    widths[widths == 0] = np.median(widths[widths > 0])
    widths = np.median(np.stack([np.roll(widths, 1), widths, np.roll(widths, -1)]), axis=0)
    widths[[0, -1]] = widths[[1, -2]]
    for station, a in zip(stations, widths):
        station[4] = float(a)
        # A raised arm shows its depth as its height: an arm much deeper than it is wide reads as a slab.
        station[5] = float(np.clip(half(station[1][2]), a * .9, a * spec['deepest']))
    stations = thin(stations, .003, .05, lambda st: (st[0], st[4], st[5], *st[1]))
    # The arm ends in a ball at the shoulder. Her top is sleeveless, so the ball is her bare shoulder: it
    # shows above the armhole and turns with the arm.
    s0, c0, t0, e0, a0, b0 = stations[0]
    stations = [*([s0 - up, c0 - t0 * up, t0, e0, a0 * share, b0 * share] for up, share in spec['ball']), *stations]
    rings = np.array([section(c, e1, unit(np.cross(e1, t)), a, b, spec['around'], 2.) for s, c, t, e1, a, b in stations])
    return finish_shell(person, spec, side, rings, [st[0] for st in stations], lengths)


# ---------------------------------------------------------------------------
# Build, export, review pictures

def build(key, spec):
    print(f'{key}: way B on today\'s crew skeleton, from {spec["sheet"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    BASES[spec['base']] = spec['base_facts']
    shots = read_sheet(spec)
    rig, joints = read_rig(spec)
    person = CrewPerson(key, spec, shots, joints)

    front, left = shots['front'], spec['crops']['left'][0]
    lines = arm_lines(spec, front.mask)
    arms, person.arm_masks, rest = split_front(spec, front.mask, lines)
    moves = lay_arms(person, spec, arms)
    cover_profiles(person, spec)
    # The trunk and legs are measured without the arms, the canister and the scarf's tail.
    rows = np.arange(front.mask.shape[0])[:, None]
    limit = np.interp(rows, [row for row, _ in spec['trunk_back']], [col - left for _, col in spec['trunk_back']])
    span = (rows >= spec['trunk_back'][0][0]) & (rows <= spec['trunk_back'][-1][0])
    profile = shots['left'].mask & ~(span & (np.arange(shots['left'].mask.shape[1])[None, :] < limit))
    crotch = next(row for row in range(spec['arms']['L']['armpit'][1], spec['sole']) if not rest[row, front.centre])
    print(f'  the legs part at row {crotch}')
    # The trousers' outline is evened out below the hands, on the front photograph and on the profile.
    low, window = spec['even']
    leg_rows = range(low, spec['sole'])
    for side in 'LR':
        guide = [front.px(joints[name + side]) for name in ('hip', 'knee', 'ankle')]
        even_run(rest, leg_rows, lambda row, guide=guide: np.interp(row, [p[1] for p in guide], [p[0] for p in guide]), window)
    guide = [shots['left'].px(joints[name + 'L']) for name in ('hip', 'knee', 'ankle')]
    even_run(profile, leg_rows, lambda row: np.interp(row, [p[1] for p in guide], [p[0] for p in guide]), window)
    body_masks = {'front': rest, 'left': profile, 'side': profile[:, ::-1].copy()}
    if args.render:
        folder = Path(args.render)
        folder.mkdir(parents=True, exist_ok=True)
        for name, mask in {'front': front.mask, 'front-rest': rest, 'front-arm-L': person.arm_masks['L'], 'front-arm-R': person.arm_masks['R'],
                           'profile': shots['left'].mask, 'profile-rest': profile, 'rear': shots['rear'].mask,
                           'profile-arm': shots['left'].cover[0]}.items():
            save_mask(folder, f'{key}-mask-{name}', mask)

    # The photographs give the shell's hand boxes in the sheet's columns.
    hands = {**spec['hands'], 'photo': dict(spec['hands']['photo'])}
    rear_left = spec['crops']['rear'][0]
    hands['photo']['rear'] = {side: (a - rear_left, b, c - rear_left, d) for side, (a, b, c, d) in hands['photo']['rear'].items()}
    a, b, c, d = hands['photo']['left']
    wide = shots['left'].mask.shape[1]
    hands['photo']['left'] = (a - left, b, c - left, d)
    hands['photo']['side'] = (wide - 1 - (c - left), b, wide - 1 - (a - left), d)
    person.spec = {**spec, 'hands': hands}

    base = Base(spec['base'])
    add_head(person, base)
    add_hair(person)
    add_hands(person, base)
    for shell in spec['shells']:
        for side in ('LR' if shell.get('sides') else ('',)):
            if shell['kind'] == 'arm':
                arm(person, shell, side)
            else:
                joints = dict(person.joints)
                if shell.get('limit') == 'armpits':
                    # The library stops a trunk 15 mm outside each shoulder joint, which suits a coat's shoulder.
                    # Her top stops at its armhole seam, so the line starts there.
                    for side_of, sign in (('L', -1), ('R', 1)):
                        joint = person.joints['shoulder' + side_of].copy()
                        seam = lines[side_of][int(round(front.ground - joint[2] / front.scale))]
                        joint[0] = (seam - front.centre) * front.scale - sign * .015
                        person.joints['shoulder' + side_of] = joint
                with person.measured_on(body_masks):
                    obj = column(person, shell, side)
                person.joints = joints
                if 'tuck' in shell:
                    fit_top(person, shell, obj)
    image, caps = paint(person)

    material = bpy.data.materials.new(key + '-b photographs')
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = 0
    shader.inputs['Roughness'].default_value = .9
    texture = material.node_tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    material.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    objects = [part['object'] for part in person.parts] + [caps]
    for obj in objects:
        obj.data.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    body = objects[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = body.data.name = key + '-b body'

    # Each shoulder joint moves to the middle of its arm. The bone keeps its direction, so every movement
    # keyed on it turns the arm the same way as before.
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side, move in moves.items():
        bone = rig.data.edit_bones['upper_arm.' + side]
        bone.head, bone.tail = bone.head + Vector(move), bone.tail + Vector(move)
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig.data.bones]
    assert not missing, f'weights for joints the skeleton does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig

    # The arm check of tools/test-people-bodies.mjs, at the source: no point of the trunk, legs, head or hair
    # follows an arm joint, and no point of an arm or a hand follows anything else.
    arm_groups = {g.index for g in body.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
    mixed = loose = 0
    for vertex in body.data.vertices:
        on_arm = sum(g.weight for g in vertex.groups if g.group in arm_groups)
        total = sum(g.weight for g in vertex.groups)
        mixed += 1e-4 < on_arm < total - 1e-4
        loose += total < .99
    assert not mixed, f'{mixed} points follow both an arm joint and another joint'
    assert not loose, f'{loose} points follow no joint fully'

    mesh = body.data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    tall = max(v.co.z for v in mesh.vertices) - min(v.co.z for v in mesh.vertices)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (rig, body):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.context.scene.frame_set(1)
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True,
                              export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                              export_skins=True, export_materials='EXPORT', export_extras=True,
                              export_image_format='JPEG', export_image_quality=spec['quality'])
    size = target.stat().st_size
    print('PEOPLE-TRIAL B', json.dumps({
        'subject': key, 'file': str(target), 'bytes': size, 'triangles': count, 'height': round(tall, 3),
        'tracks': [track.name for track in rig.animation_data.nla_tracks],
        'shoulders': {side: [round(float(c), 3) for c in person.joints['shoulder' + side]] for side in 'LR'},
        'seconds': round(time.time() - started, 1)}))
    if args.render:
        review(key, body, rig, Path(args.render))
    assert count <= spec['max_triangles'] and size <= spec['max_bytes'], 'over the trial budget'


def review(key, body, rig, folder):
    """Plain pictures of her standing and in today's movements, to judge before the game's camera stand is run."""
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 300, 520
    scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('review')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.7, .7, .72, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 1.3
    scene.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 2.2
    scene.collection.objects.link(sun)
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 2.1
    data = rig.animation_data

    def shoot(name, angles, height=.9, tall=2.1, follow=False):
        tiles = []
        camera.data.ortho_scale = tall
        at = Vector((0, 0, height))
        if follow:
            # A movement that carries her off (a fall) is photographed where she is.
            shape = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            points = np.array([shape.matrix_world @ v.co for v in shape.data.vertices])
            at = Vector((points.min(0) + points.max(0)) / 2)
        for angle in angles:
            a = math.radians(angle)
            camera.location = (at.x + 5 * math.sin(a), at.y - 5 * math.cos(a), at.z)
            camera.rotation_euler = (math.pi / 2, 0, a)
            # The light comes from above the camera's left shoulder in every view.
            sun.rotation_euler = (math.radians(55), 0, a - math.radians(35))
            scene.render.filepath = str(folder / f'{key}-{name}-{angle}.png')
            bpy.ops.render.render(write_still=True)
            tiles.append(scene.render.filepath)
        return tiles

    def sheet(name, grid):
        w, h = scene.render.resolution_x, scene.render.resolution_y
        out = np.zeros((h * len(grid), w * len(grid[0]), 4), np.float32)
        for i, line in enumerate(grid):
            for j, path in enumerate(line):
                image = bpy.data.images.load(path)
                pixels = np.empty(w * h * 4, np.float32)
                image.pixels.foreach_get(pixels)
                out[(len(grid) - 1 - i) * h:(len(grid) - i) * h, j * w:(j + 1) * w] = pixels.reshape(h, w, 4)
                bpy.data.images.remove(image)
                os.remove(path)
        picture = bpy.data.images.new(name, out.shape[1], out.shape[0])
        picture.pixels.foreach_set(out.ravel())
        picture.filepath_raw = str(folder / f'{key}-b-{name}.jpg')
        picture.file_format = 'JPEG'
        picture.save()
        print('review sheet:', picture.filepath_raw)

    sheet('stand', [shoot('stand', (0, 40, 90, 140, 180, 270))])
    sheet('close', [shoot('head', (0, 40, 90, 140, 180, 270), 1.58, .62), shoot('trunk', (0, 40, 90, 140, 180, 270), 1.08, 1.05)])
    grid = []
    # Each movement at its middle, but the walk and the sprint at a quarter: their middle is the passing step.
    for clip, part in (('reload', .5), ('aim', .5), ('walk', .25), ('sprint', .25), ('repair', .5), ('knockdown', .5)):
        action = bpy.data.actions[clip]
        data.action = action
        if hasattr(data, 'action_slot') and getattr(action, 'slots', None):
            data.action_slot = action.slots[0]
        first, last = action.frame_range
        scene.frame_set(int(round(first + (last - first) * part)))
        bpy.context.view_layer.update()
        grid.append(shoot(clip, (0, 50, 270), tall=2.7 if clip == 'knockdown' else 2.1, follow=True))
    data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    scene.frame_set(1)
    # One row for each view, one column for each movement.
    sheet('moves', [list(line) for line in zip(*grid)])


for key, row in CREW.items():
    if not args.only or key in args.only.split(','):
        build(key, row)
