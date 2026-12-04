"""PEOPLE-TRIAL, way A: a person carved from photographs, with each arm carved on its own.

The card is docs/board/cards/PEOPLE-TRIAL-VERDICT.md. Today's carve makes one skin from
four flat views. Two faults follow from that and this recipe answers both.

1. Four flat views carve every cross-section square, so at a three-quarter
   view the front photograph and the side photograph stand side by side as two
   coats. Here every level of the body is rounded inside its own width and
   depth before it is skinned.
2. One skin tied to the nearest joint webs the forearm to the chest. Here the
   body is cut at the sleeve seam. The trunk and legs are one solid that no arm
   joint moves. Each arm is its own solid, tied only to its own three joints,
   with a ball at the shoulder so that a lifted arm leaves no hole.

The photographs are the ones the repository already holds. Nothing the game
draws today is written: the output goes to public/assets/models/wasteland/trial/.

    blender -b -t 2 --python tools/blender/people-trial-a.py -- --root . --subject clinker
"""
import argparse
import copy
import json
import math
import sys
import time
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--subject', default='clinker')
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--masks', type=Path, help='a folder outside the repository for the cut masks')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
root = args.root.resolve()
trial = root / 'public/assets/models/wasteland/trial'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(trial / (name + '-a.glb')) for name in ('arms', 'cinder', 'clinker')]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
from photo_model import Photo, shrink, tidy
from hull_model import View, occupancy, largest_part, carve_hull

started = time.time()

# Every number below is a pixel read from a grid over the photograph, or a
# metre. `armpit` is the top of the air between sleeve and coat, `seam` the top
# of the cut, on the shoulder above the armpit, `gap` a point low in that air.
# `depth` rows are (row, sleeve's front edge, sleeve's back edge) on the
# profile that shows that arm. Arms are named by the side of the front
# photograph they stand on: -1 is its left, the skeleton's 'L' joints.
SUBJECTS = {
    'clinker': {
        'photos': 'tools/blender/references/night-1/clinker-{}.jpg',
        'skin': 'skin-clinker',
        'height': 1.83,
        # The game multiplies today's Clinker by this colour (story-people-view.js). It does not for a trial
        # body, so the file carries it.
        'tint': (.35, .38, .40),
        # view: (centre column, ground row, crown row)
        'measures': {'front': (319, 613, 13), 'rear': (319, 625, 15), 'side': (264, 614, 13), 'left': (263, 625, 15)},
        'air': {'front': [(319, 510)], 'rear': [(319, 510)]},
        'bounds': ((-.45, .45), (0, 1.85), (-.27, .30)),
        'arms': {
            -1: {'front': {'armpit': (257, 206), 'seam': (259, 108), 'gap': (228, 356)},
                 'rear': {'armpit': (377, 217), 'seam': (375, 112), 'gap': (406, 356)},
                 'profile': 'left',
                 'depth': [(105, 285, 247), (130, 288, 213), (160, 298, 213), (200, 300, 215), (240, 298, 222),
                           (265, 300, 240), (285, 305, 250), (300, 302, 262), (330, 304, 268), (348, 298, 275)]},
            1: {'front': {'armpit': (381, 206), 'seam': (379, 108), 'gap': (410, 356)},
                'rear': {'armpit': (249, 226), 'seam': (251, 112), 'gap': (222, 356)},
                'profile': 'side',
                'depth': [(105, 262, 300), (130, 244, 314), (160, 240, 316), (200, 250, 312), (240, 256, 302),
                          (265, 244, 296), (285, 240, 290), (300, 234, 276), (330, 234, 274), (348, 240, 268)]},
        },
        # Rows of the front photograph: the shoulder joint lies `inset` pixels inside the outline.
        'joints': {'shoulder': 150, 'inset': 19, 'elbow': 228, 'wrist': 298, 'tip': 350},
        # Rows of each profile that the hanging arm covers; the trunk's flank
        # under the arm wears the skirt's cloth from below these rows instead.
        'flank': {'side': (92, 356, 222, 318), 'left': (92, 356, 218, 322)},
        'head_above': 1.50, 'face_ahead_of': .038,
        'voxel': .010, 'trunk_triangles': 4700, 'arm_triangles': 800,
        'donor': ('public/assets/models/wasteland/town/story-walkers.glb', 'skin-rell'),
    },
    # A crew fighter. Her three photographs stand side by side on one sheet with a
    # dark studio; columns below are the sheet's, as in crew-fighters.py's CREW table.
    'cinder': {
        'base': 'public/assets/models/wasteland/crew/cinder.glb',
        'sheet': 'tools/blender/references/shared/wasteland-crew-2.png',
        'studio': (535, 540), 'crown': 44, 'sole': 650, 'height': 1.76,
        'crops': [(0, 216, 111), (216, 342, 262), (342, 535, 439)],
        'bounds': ((-.36, .36), (.62, 1.48), (-.16, .22)),
        'arms': {
            -1: {'front': {'armpit': (64, 238), 'seam': (59, 160), 'bend': (58, 285), 'gap': (38, 388)},
                 'back': {'armpit': (139, 238), 'seam': (150, 160), 'gap': (163, 388)}},
            1: {'front': {'armpit': (159, 238), 'seam': (163, 160), 'bend': (163, 280), 'gap': (194, 388)},
                'back': {'armpit': (46, 238), 'seam': (44, 160), 'bend': (44, 285), 'gap': (20, 388)}},
        },
        # (row, the arm's front edge, its back edge) on the profile.
        'depth': [(165, 290, 248), (180, 293, 247), (200, 291, 250), (220, 288, 253), (240, 290, 252),
                  (265, 290, 256), (285, 293, 262), (300, 300, 265), (320, 303, 268), (340, 303, 274),
                  (365, 300, 280), (385, 298, 284)],
        'ball': .045, 'voxel': .007, 'arm_triangles': 640,
    },
    # The player's own arms. The camera stand photographs Rook's, so these are carved from Rook's
    # photographs and laid along the wrists of today's first-person file, which keeps its joints,
    # its two tool mounts and its eight movements.
    'arms': {
        'base': 'public/assets/models/wasteland/crew/rook.glb',
        'first_person': 'public/assets/models/wasteland/first-person/hands/rook.glb',
        'sheet': 'tools/blender/references/shared/wasteland-crew-1.png',
        'studio': (534, 539), 'crown': 62, 'sole': 650, 'height': 1.83,
        'crops': [(0, 215, 112), (215, 333, 265), (333, 534, 437)],
        'bounds': ((-.38, .38), (.76, 1.58), (-.15, .21)),
        'window': 6,
        'arms': {
            -1: {'front': {'armpit': (58, 240), 'seam': (56, 165), 'bend': (41, 320), 'gap': (33, 386)},
                 'back': {'armpit': (159, 250), 'seam': (158, 165), 'bend': (168, 320), 'gap': (172, 386)}},
            1: {'front': {'armpit': (172, 240), 'seam': (172, 165), 'bend': (184, 320), 'gap': (188, 386)},
                'back': {'armpit': (54, 245), 'seam': (56, 165), 'bend': (34, 325), 'gap': (37, 386)}},
        },
        'depth': [(170, 295, 236), (200, 298, 237), (240, 286, 245), (260, 285, 246), (275, 291, 255),
                  (290, 290, 258), (310, 293, 265), (330, 299, 275), (345, 309, 281), (360, 313, 284),
                  (375, 314, 286), (388, 311, 291)],
        'ball': .05, 'voxel': .005, 'arm_triangles': 1500, 'grip': .02,
    },
}
subject = SUBJECTS[args.subject]
bpy.ops.wm.read_factory_settings(use_empty=True)

REACH = 12  # pixels by which an arm runs into the trunk above the armpit


def runs(line):
    edges = np.flatnonzero(np.diff(np.concatenate(([0], line.astype(np.int8), [0]))))
    return list(zip(edges[::2].tolist(), edges[1::2].tolist()))


def along(a, b, rows):
    """The column of the line through pixels a and b at each row."""
    return a[0] + (b[0] - a[0]) * (rows - a[1]) / (b[1] - a[1])


def arm_region(mask, marks, outer, reach=0, window=14, touching=False):
    """The arm's pixels in one photograph. `outer` is -1 when the arm is at the picture's left.

    Above the armpit the arm ends at the sleeve seam, below it at a line that
    runs down the air between sleeve and coat. `reach` moves that edge into
    the trunk, so that the two solids overlap instead of meeting on one plane.
    The line may turn once, at `bend`. Where `touching` is set, a row with no
    air (a glove against a pouch) keeps the measured line.
    """
    armpit, seam, gap = marks['armpit'], marks['seam'], marks['gap']
    bend = marks.get('bend', gap)
    rows = np.arange(mask.shape[0], dtype=np.float64)[:, None]
    cols = np.arange(mask.shape[1], dtype=np.float64)[None, :]
    edge = np.where(rows < armpit[1], along(seam, armpit, rows),
                    np.where(rows < bend[1], along(armpit, bend, rows), along(bend, gap, rows) if bend != gap else along(armpit, gap, rows)))
    # The air is not a straight strip (a pocket flap, a cuff). On each row take
    # the middle of the air nearest the measured line.
    for row in range(armpit[1], gap[1] + 1):
        guess = int(round(edge[row, 0]))
        air = runs(~mask[row, guess - window:guess + window + 1])
        if air:
            a, b = min(air, key=lambda run: abs((run[0] + run[1] - 1) / 2 - window))
            edge[row, 0] = guess - window + (a + b - 1) / 2
        elif not touching and row > armpit[1] + 8:
            raise SystemExit(f'No air beside the arm line at row {row}: measure the air again.')
    return mask & ((cols - edge) * outer > -reach) & (rows >= seam[1]) & (rows <= gap[1]), edge[:, 0]


def with_mask(view, mask, name=None, normal=None):
    other = copy.copy(view)
    other.mask = mask
    if name:
        other.name = name
    if normal is not None:
        other.normal = np.array(normal, dtype=np.float64)
    return other


def round_levels(solid, levels, power=2.5, head_above=None, face_power=1.6):
    """Round every level of a square carve inside its own width and depth.

    At one height a carve from flat views is a set of rectangles: each run
    across times each run in depth. Each becomes the rounded shape that fits it.
    A head is not an even oval: the face narrows towards the nose, so above
    `head_above` the front half of each level takes the sharper `face_power`.
    Without that the front photograph's cheek lands well ahead of the place
    where the profile shows it, and the head wears part of a second face.
    """
    out = np.zeros_like(solid)
    for j in range(solid.shape[1]):
        level = solid[:, j, :]
        if not level.any():
            continue
        head = head_above is not None and levels[j] > head_above
        for a, b in runs(level.any(axis=1)):
            for c, d in runs(level[a:b].any(axis=0)):
                u = np.abs((np.arange(a, b) + .5 - (a + b) / 2) / ((b - a) / 2))[:, None]
                v = ((np.arange(c, d) + .5 - (c + d) / 2) / ((d - c) / 2))[None, :]
                p = np.where(v > 0, face_power, power) if head else power
                out[a:b, j, c:d] |= level[a:b, c:d] & (u ** p + np.abs(v) ** p <= 1)
    return out



class Panel:
    """One of the three photographs in a crew body's packed picture."""

    def __init__(self, index, width, top, bottom):
        self.left, self.right = round(index * 1024 / 3), round((index + 1) * 1024 / 3)
        self.width, self.top, self.bottom = width, top, bottom

    def uv(self, px, py):
        return ((self.left + px / self.width * (self.right - self.left)) / 1024,
                (self.bottom - py) / (self.bottom - self.top))


class PanelView:
    """A view of the figure that wears a panel of the packed picture."""
    covers = View.covers

    def __init__(self, name, photo, pick, normal, mask):
        self.name, self.photo, self.pick, self.mask = name, photo, pick, mask
        self.normal = np.array(normal, dtype=np.float64)
        self.favour = None


def first_person(subject, rig, near, far, arms, material):
    """The player's own arms: the carved arms laid along the wrists of today's first-person file.

    A hand in a crew photograph is about fifty pixels long, so it carves as a closed glove
    with no fingers. Past the knuckles the glove is bent round a handle's width, because a
    straight glove would lie beside the tool instead of holding it. Each whole arm follows
    its wrist joint: with no fingers there is nothing for the finger joints to move.
    """
    body = {}
    for obj, s in zip(arms, subject['arms']):
        side = 'L' if s < 0 else 'R'
        low = sorted((v.co.copy() for v in obj.data.vertices), key=lambda c: c.z)[:12]
        body[s] = (obj, rig.data.bones[f'hand.{side}'].head_local.copy(), sum(low, Vector()) / len(low))
    for old in (near, far, rig):
        bpy.data.objects.remove(old, do_unlink=True)
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(root / subject['first_person']))
    fresh = [o for o in bpy.data.objects if o not in before]
    hands = next(o for o in fresh if o.type == 'ARMATURE')
    for obj in fresh:
        if obj.type == 'MESH':
            bpy.data.objects.remove(obj, do_unlink=True)
    if hands.animation_data:
        hands.animation_data.action = None
    for bone in hands.pose.bones:
        bone.matrix_basis.identity()
    bpy.context.view_layer.update()
    world, bones, report = hands.matrix_world, hands.data.bones, {}
    fingers = ('index', 'middle', 'ring', 'pinky')
    for letter, s in (('R', -1), ('L', 1)):   # the rig's L is the picture's left, which is the person's right arm
        obj, wrist_was, tip_was = body[s]
        wrist = world @ bones[f'wrist_{letter}'].head_local
        knuckle = sum((world @ bones[f'finger_{n}_0_{letter}'].head_local for n in fingers), Vector()) / 4
        last = sum((world @ bones[f'finger_{n}_2_{letter}'].head_local for n in fingers), Vector()) / 4
        ahead = (knuckle - wrist).normalized()
        palm = (last - knuckle) - (last - knuckle).dot(ahead) * ahead
        palm.normalize()
        thumb = ahead.cross(palm)
        ahead_was = (tip_was - wrist_was).normalized()
        palm_was = Vector((-s, 0, 0))                    # a hanging hand's palm faces the thigh
        palm_was = (palm_was - palm_was.dot(ahead_was) * ahead_was).normalized()
        thumb_was = ahead_was.cross(palm_was)
        reach, grip, most = (knuckle - wrist).length, subject['grip'], 3.3
        for vertex in obj.data.vertices:
            local = vertex.co - wrist_was
            a, q, h = local.dot(ahead_was), local.dot(palm_was), local.dot(thumb_was)
            if a > reach:
                turn = min((a - reach) / grip, most)
                beyond = max(0, a - reach - most * grip)
                radius = max(grip - q, .003)
                a = reach + radius * math.sin(turn) + beyond * math.cos(turn)
                q = grip - radius * math.cos(turn) + beyond * math.sin(turn)
            vertex.co = wrist + a * ahead + q * palm + h * thumb
        obj.vertex_groups.clear()
        obj.vertex_groups.new(name=f'wrist_{letter}').add([v.index for v in obj.data.vertices], 1, 'REPLACE')
        report[letter] = {'triangles': sum(len(p.vertices) - 2 for p in obj.data.polygons),
                          'hand_length': round((tip_was - wrist_was).length, 3), 'wrist_to_knuckles': round(reach, 3)}
    bpy.ops.object.select_all(action='DESELECT')
    for obj in arms:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = arms[0]
    bpy.ops.object.join()
    mesh = arms[0]
    mesh.name = mesh.data.name = 'rook carved arms and gloves'
    mesh.parent = hands
    mesh.matrix_parent_inverse = world.inverted()
    mesh.modifiers.new('Armature', 'ARMATURE').object = hands
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (hands, mesh):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = hands
    bpy.context.scene.frame_set(1)
    trial.mkdir(parents=True, exist_ok=True)
    out = trial / (args.subject + '-a.glb')
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', use_selection=True, export_yup=True,
        export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
        export_vertex_color='NAME', export_vertex_color_name=mesh.data.color_attributes[0].name,
        export_all_vertex_colors=False,
        export_skins=True, export_materials='EXPORT', export_extras=True)
    print('PEOPLE-TRIAL A', json.dumps({
        'subject': args.subject, 'file': str(out), 'bytes': out.stat().st_size,
        'triangles': sum(len(p.vertices) - 2 for p in mesh.data.polygons), 'arms': report,
        'seconds': round(time.time() - started, 1)}))


def rebuild_arms(subject):
    """A crew fighter keeps her trunk, skeleton and movements. Each arm is carved again.

    Today's crew arm is rounded inside the whole profile, so it is as deep as
    the trunk (Cinder's: 32 cm) and reads as a lump when it is raised. Here the
    arm's depth is read from the profile row by row, and the shoulder joint
    moves from the arm's outer surface to its middle.
    """
    crown, sole, height = subject['crown'], subject['sole'], subject['height']
    scale = height / (sole - crown)
    sheet = Photo(root / subject['sheet']).rgb().astype(np.float64)
    # The studio is dark grey. A pixel belongs to the figure when it differs from its row's studio colour.
    border = np.median(sheet[:sole + 3, subject['studio'][0]:subject['studio'][1]], axis=1)
    masks, centres, panels, picks = {}, {}, {}, {}
    for index, (name, (left, right, axis)) in enumerate(zip(('front', 'side', 'back'), subject['crops'])):
        masks[name] = tidy(np.linalg.norm(sheet[:sole + 3, left:right] - border[:, None, :], axis=2) > 26, 1)
        centres[name] = axis - left
        panels[name] = Panel(index, right - left, crown - 12, sole + 2)

        def pick(x, y, z, name=name, centre=axis - left):
            across = x if name == 'front' else z if name == 'side' else -x
            return centre + across / scale, sole - y / scale
        picks[name] = pick

    bpy.ops.import_scene.gltf(filepath=str(root / subject['base']))
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    near = next(o for o in bpy.data.objects if o.type == 'MESH' and o.get('lod') == 'near')
    far = next(o for o in bpy.data.objects if o.type == 'MESH' and o.get('lod') == 'far')
    material = near.data.materials[0]
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    bpy.context.view_layer.update()

    # Take today's arms out of the near body. They are separate solids, tied only to arm joints.
    arm_groups = {g.index for g in near.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
    old = [v.co.copy() for v in near.data.vertices if sum(g.weight for g in v.groups if g.group in arm_groups) > .5]
    before = max(p.y for p in old) - min(p.y for p in old)
    mesh = bmesh.new()
    mesh.from_mesh(near.data)
    deform = mesh.verts.layers.deform.verify()
    bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if sum(w for g, w in v[deform].items() if g in arm_groups) > .5],
                     context='VERTS')
    mesh.to_mesh(near.data)
    mesh.free()

    voxel = subject['voxel']
    solid, xs, ys, zs = occupancy(subject['bounds'], voxel, [])
    grid_x, grid_y, grid_z = np.meshgrid(xs, ys, zs, indexing='ij')
    smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    side_left = subject['crops'][1][0]
    arms, report = [], {}
    for s, arm in subject['arms'].items():
        side = 'L' if s < 0 else 'R'

        def filled(name, outer, reach):
            """The arm's rows in one photograph, from its outline to the arm line, holes closed."""
            region, edge = arm_region(masks[name], arm[name], outer, window=subject.get('window', 10), touching=True)
            cover = np.zeros_like(region)
            outline = np.zeros(region.shape[0])
            columns = np.arange(region.shape[1])
            for row in np.flatnonzero(region.any(axis=1)):
                found = np.flatnonzero(region[row])
                outline[row] = found[0] if outer < 0 else found[-1] + 1
                lo, hi = sorted((outline[row], edge[row] - outer * reach))
                cover[row] = (columns >= lo - 1) & (columns <= hi + 1)
            return region.any(axis=1), outline, edge, cover

        valid, outline, edge, front_cover = filled('front', s, REACH)
        back_cover = filled('back', -s, 3)[3]
        armpit_row = arm['front']['armpit'][1]
        all_rows = np.arange(len(valid))
        into = REACH * np.clip((armpit_row - all_rows) / 10, 0, 1)
        inner = edge - s * into
        middle, half = (outline + inner) / 2, np.abs(inner - outline) / 2
        rows_valid = np.flatnonzero(valid)
        kernel = np.ones(7) / 7
        middle[rows_valid] = np.convolve(np.pad(middle[rows_valid], 3, mode='edge'), kernel, mode='valid')
        half[rows_valid] = np.convolve(np.pad(half[rows_valid], 3, mode='edge'), kernel, mode='valid')
        # A hand this small in the photograph has no fingers to carve. Keep it as wide as a
        # closed glove down to its end and round the end off, so that it does not end in a point.
        wrist_row = int(round(sole - rig.data.bones[f'hand.{side}'].head_local.z / scale))
        hand_rows = rows_valid[rows_valid >= wrist_row]
        if len(hand_rows) > 8:
            from_end = np.clip((hand_rows[-1] - hand_rows) / 7, 0, 1)
            round_off = np.sqrt(1 - (1 - from_end) ** 2)
            half[hand_rows] = np.maximum(half[hand_rows], .8 * half[hand_rows].max()) * np.maximum(round_off, .4)

        # (row, front edge, back edge) of the arm on the profile, in the sheet's columns. She faces the picture's right.
        table = sorted(((sole - row) * scale, (a - side_left - centres['side']) * scale,
                        (b - side_left - centres['side']) * scale) for row, a, b in subject['depth'])
        levels = np.array([t[0] for t in table])
        depth_mid = np.array([(t[1] + t[2]) / 2 for t in table])
        depth_half = np.array([abs(t[1] - t[2]) / 2 for t in table])

        bones = rig.data.bones
        old_shoulder = bones[f'upper_arm.{side}'].head_local.copy()
        shoulder_row = int(round(sole - old_shoulder.z / scale))
        shoulder = Vector(((((outline[shoulder_row] + edge[shoulder_row]) / 2) - centres['front']) * scale,
                           -float(np.interp(old_shoulder.z, levels, depth_mid)), old_shoulder.z))

        px, py = picks['front'](grid_x, grid_y, grid_z)
        row = np.clip(np.round(py).astype(np.int64), 0, len(valid) - 1)
        u = (px - middle[row]) / np.maximum(half[row], 1)
        v = (grid_z - np.interp(grid_y, levels, depth_mid)) / np.interp(grid_y, levels, depth_half)
        sleeve = valid[row] & (np.abs(u) ** 2.2 + np.abs(v) ** 2.2 <= 1)
        ball = (grid_x - shoulder.x) ** 2 + (grid_y - shoulder.z) ** 2 + (grid_z + shoulder.y) ** 2 <= subject['ball'] ** 2

        profile_mask = np.zeros_like(masks['side'])
        for row_px in range(subject['depth'][0][0], subject['depth'][-1][0] + 1):
            y = (sole - row_px) * scale
            a = centres['side'] + (np.interp(y, levels, depth_mid) - np.interp(y, levels, depth_half)) / scale
            b = centres['side'] + (np.interp(y, levels, depth_mid) + np.interp(y, levels, depth_half)) / scale
            profile_mask[row_px, max(0, int(a) - 3):int(b) + 4] = True
        arm_views = [PanelView('front', panels['front'], picks['front'], (0, 0, 1), front_cover),
                     PanelView('back', panels['back'], picks['back'], (0, 0, -1), back_cover),
                     PanelView('side', panels['side'], picks['side'], (s, 0, 0), profile_mask),
                     PanelView('inner', panels['side'], picks['side'], (-s, 0, 0), profile_mask)]
        obj = carve_hull(f'arm-{side}', arm_views, {view.name: material for view in arm_views},
                         largest_part(sleeve | ball), xs, ys, zs, voxel, subject['arm_triangles'])
        for polygon in obj.data.polygons:
            polygon.material_index = 0
        while len(obj.data.materials) > 1:
            obj.data.materials.pop(index=len(obj.data.materials) - 1)
        # The body's material multiplies the picture by a painted shadow. The new arm carries none.
        for attribute in near.data.color_attributes:
            paint = obj.data.color_attributes.new(name=attribute.name, type=attribute.data_type, domain=attribute.domain)
            for item in paint.data:
                item.color = (1, 1, 1, 1)

        elbow, wrist = bones[f'forearm.{side}'].head_local, bones[f'hand.{side}'].head_local
        fore_axis = (wrist - elbow).normalized()
        hand_axis = (bones[f'hand.{side}'].tail_local - wrist).normalized()
        upper, fore, hand = (obj.vertex_groups.new(name=f'{n}.{side}') for n in ('upper_arm', 'forearm', 'hand'))
        for vertex in obj.data.vertices:
            below_elbow = float(smooth(((vertex.co - elbow).dot(fore_axis) + .04) / .08))
            below_wrist = float(smooth(((vertex.co - wrist).dot(hand_axis) + .025) / .05))
            upper.add([vertex.index], 1 - below_elbow, 'REPLACE')
            fore.add([vertex.index], below_elbow * (1 - below_wrist), 'REPLACE')
            hand.add([vertex.index], below_elbow * below_wrist, 'REPLACE')
        points = [v.co for v in obj.data.vertices]
        report[side] = {'shoulder_was': [round(c, 3) for c in old_shoulder], 'shoulder': [round(c, 3) for c in shoulder],
                        'triangles': sum(len(p.vertices) - 2 for p in obj.data.polygons),
                        'depth': round(max(p.y for p in points) - min(p.y for p in points), 3),
                        'move': shoulder - old_shoulder}
        arms.append(obj)

    if 'first_person' in subject:
        first_person(subject, rig, near, far, arms, material)
        return

    # No photograph shows the trunk under an arm. Today's body draws the front photograph's arm
    # line straight back across it, which is bare skin beside the vest. Slide the picture on
    # those faces inwards until it lies on the vest's own cloth.
    image = next(n.image for n in material.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and 'color' in n.image.name)
    wide, tall = image.size
    light = np.array(image.pixels[:], dtype=np.float32).reshape(tall, wide, 4)[:, :, :3] @ np.array([.3, .6, .1], dtype=np.float32)
    layer = near.data.uv_layers.active.data
    front_centre = panels['front'].uv(centres['front'], 0)[0]
    # Every corner at one point moves by the same amount, so that no point has to be stored twice.
    flank = {v.index for v in near.data.vertices
             if 1.0 < v.co.z < 1.40 and abs(v.co.x) > .10 and abs(v.normal.x) > .5}
    flank_faces = 0
    for loop in near.data.loops:
        p = layer[loop.index].uv
        if loop.vertex_index not in flank or p.x > 1 / 3:
            continue
        row, column, step = int(np.clip(p.y * tall, 0, tall - 1)), int(p.x * wide), 1 if p.x < front_centre else -1
        for shift in range(34):
            if max(light[row, column + step * (shift + k)] for k in range(4)) < .26:
                p.x += step * (shift + 2) / wide
                flank_faces += 1
                break

    # Move each shoulder joint into the middle of its arm. The bone keeps its
    # direction, so every movement keyed on it turns the arm the same way as before.
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side, entry in report.items():
        bone = rig.data.edit_bones[f'upper_arm.{side}']
        bone.head, bone.tail = bone.head + entry['move'], bone.tail + entry['move']
        del entry['move']
    bpy.ops.object.mode_set(mode='OBJECT')

    bpy.ops.object.select_all(action='DESELECT')
    for obj in (*arms, near):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = near
    bpy.ops.object.join()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (rig, near, far):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.context.scene.frame_set(1)
    trial.mkdir(parents=True, exist_ok=True)
    out = trial / (args.subject + '-a.glb')
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', use_selection=True, export_yup=True,
        export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
        export_vertex_color='NAME', export_vertex_color_name=near.data.color_attributes[0].name,
        export_all_vertex_colors=False,
        export_skins=True, export_materials='EXPORT', export_extras=True)
    print('PEOPLE-TRIAL A', json.dumps({
        'subject': args.subject, 'file': str(out), 'bytes': out.stat().st_size,
        'near_triangles': sum(len(p.vertices) - 2 for p in near.data.polygons),
        'far_triangles': sum(len(p.vertices) - 2 for p in far.data.polygons),
        'arm_depth_before': round(before, 3), 'flank_corners': flank_faces, 'arms': report, 'seconds': round(time.time() - started, 1)}))


if 'base' in subject:
    rebuild_arms(subject)
    raise SystemExit(0)

height = subject['height']
normals = {'front': (0, 0, 1), 'rear': (0, 0, -1), 'side': (1, 0, 0), 'left': (-1, 0, 0)}
scales, views = {}, {}
for name, (centre, ground, crown) in subject['measures'].items():
    photo = Photo(root / subject['photos'].format(name))
    scale = scales[name] = height / (ground - crown)

    def pick(x, y, z, name=name, centre=centre, ground=ground, scale=scale):
        across = x if name == 'front' else -x if name == 'rear' else -z if name == 'side' else z
        return centre + across / scale, ground - y / scale

    def trim(mask, ground=ground):
        mask[ground:, :] = False
        return mask

    seeds = [(8, 8), (photo.w - 15, 8), (8, photo.h - 22), (photo.w - 15, photo.h - 22)]
    # The floor shadow seals the pale gap between the boots away from the
    # picture's border. Seed that air, or it becomes a white web.
    seeds += subject['air'].get(name, [])
    views[name] = View(name, photo, seeds, pick, normals[name], trim, tolerance=36)

front, rear = views['front'], views['rear']
# A studio floor's shadow joins the boots along the ground. Below the ankles keep
# only what stands under the boots themselves.
for view, name in ((front, 'front'), (rear, 'rear')):
    ground = subject['measures'][name][1]
    ankle = view.mask[ground - 14]
    under = ankle | np.roll(ankle, 3) | np.roll(ankle, -3)
    view.mask[ground - 13:ground] &= under[None, :]
front_arm, front_edge, front_reach, rear_arm = {}, {}, {}, {}
for s, arm in subject['arms'].items():
    front_arm[s], front_edge[s] = arm_region(front.mask, arm['front'], s)
    front_reach[s] = arm_region(front.mask, arm['front'], s, reach=REACH)[0]
    # The rear photograph shows the figure's arms on the other sides of the picture.
    rear_arm[s] = arm_region(rear.mask, arm['rear'], -s, reach=3)[0]
trunk_front = front.mask & ~front_arm[-1] & ~front_arm[1]
if args.masks:
    args.masks.mkdir(parents=True, exist_ok=True)
    for name, mask in {'trunk-front': trunk_front, 'arm-left': front_arm[-1], 'arm-right': front_arm[1],
                       'rear-arm-left': rear_arm[-1], 'rear-arm-right': rear_arm[1]}.items():
        image = bpy.data.images.new(name, mask.shape[1], mask.shape[0])
        pixels = np.repeat(mask[::-1].astype(np.float32).ravel(), 4)
        pixels[3::4] = 1
        image.pixels.foreach_set(pixels)
        image.filepath_raw = str(args.masks / (args.subject + '-' + name + '.png'))
        image.file_format = 'PNG'
        image.save()

voxel = subject['voxel']
square, xs, ys, zs = occupancy(subject['bounds'], voxel, [front.covers, rear.covers,
    lambda x, y, z: views['side'].covers(x, y, z) | views['left'].covers(x, y, z)])
whole = round_levels(square, ys, head_above=subject['head_above'])
grid_x, grid_y, grid_z = np.meshgrid(xs, ys, zs, indexing='ij')
# The outline's last two pixels are half backdrop. Paint them, and all beyond
# them, with the figure's own colours, or a face turned away from its
# photograph wears the backdrop as pale streaks.
for view in views.values():
    view.photo.bleed(shrink(view.mask, 2), passes=10)


def flank(view, rows):
    """The same profile, but where the hanging arm covers the coat it shows skirt cloth instead."""
    top, bottom, left, right = rows
    span = 60

    def pick(x, y, z, pick=view.pick):
        px, py = pick(x, y, z)
        under = (py >= top) & (py <= bottom)
        fold = (bottom - py) % (2 * span)
        cloth = bottom + 2 + span - np.abs(fold - span)
        return np.where(under, np.clip(px, left, right), px), np.where(under, cloth, py)

    other = copy.copy(view)
    other.pick = pick
    # A profile shows the eye, nose and mouth a second time. On the head it
    # clothes only what lies behind the face: the ear, the hair and the nape.
    other.favour = lambda point: 0 if point[1] > subject['head_above'] and point[2] > subject['face_ahead_of'] else 1
    return other


# The head wears its front and back photographs further round than the body does.
def favour_head(point):
    return 1.6 if point[1] > subject['head_above'] else 1


def favour_face(point):
    # Ahead of the ear the head wears the front photograph alone.
    if point[1] > subject['head_above']:
        return 100 if point[2] > subject['face_ahead_of'] else 0
    return 1


trunk_views = [with_mask(front, trunk_front), rear,
               flank(views['side'], subject['flank']['side']), flank(views['left'], subject['flank']['left'])]
trunk_views[0].favour = favour_face
trunk_views[1] = copy.copy(rear)
trunk_views[1].favour = favour_head
materials = {name: view.photo.material(.94) for name, view in views.items()}
for material in set(materials.values()):
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    picture = shader.inputs['Base Color'].links[0].from_socket
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs[0].default_value = 1
    mix.inputs[7].default_value = (*subject['tint'], 1)
    links.new(picture, mix.inputs[6])
    links.new(mix.outputs[2], shader.inputs['Base Color'])
trunk_solid = largest_part(whole & with_mask(front, trunk_front).covers(grid_x, grid_y, grid_z))
trunk = carve_hull(subject['skin'], trunk_views, materials, trunk_solid, xs, ys, zs, voxel, subject['trunk_triangles'])
bpy.context.view_layer.update()

# The skeleton is the one the game's people already use, read at its rest.
donor_file, donor_name = subject['donor']
bpy.ops.import_scene.gltf(filepath=str(root / donor_file))
donor = bpy.data.objects[donor_name]
rig = next(mod.object for mod in donor.modifiers if mod.type == 'ARMATURE')
rig.animation_data_clear()
for bone in rig.pose.bones:
    bone.matrix_basis.identity()
bpy.context.view_layer.update()
tree = KDTree(len(donor.data.vertices))
for vertex in donor.data.vertices:
    tree.insert(donor.matrix_world @ vertex.co, vertex.index)
tree.balance()
arm_groups = {g.index for g in donor.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
chest = donor.vertex_groups['chest'].index
groups = {g.index: trunk.vertex_groups.new(name=g.name) for g in donor.vertex_groups}
for vertex in trunk.data.vertices:
    neighbours = tree.find_n(trunk.matrix_world @ vertex.co, 3)
    total = sum(1 / max(distance, .008) ** 2 for _, _, distance in neighbours)
    weights = {}
    for _, index, distance in neighbours:
        share = 1 / max(distance, .008) ** 2 / total
        for group in donor.data.vertices[index].groups:
            # No arm joint may move the trunk: what the donor gave an arm goes to the chest.
            target = chest if group.group in arm_groups else group.group
            weights[target] = weights.get(target, 0) + group.weight * share
    for index, weight in sorted(weights.items(), key=lambda pair: -pair[1])[:4]:
        groups[index].add([vertex.index], weight, 'REPLACE')

f_centre, f_ground, _ = subject['measures']['front']
f_scale = scales['front']
joint_rows = subject['joints']
smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
arms, report = [], {}
for s, arm in subject['arms'].items():
    side = 'L' if s < 0 else 'R'
    region = front_arm[s]
    armpit_row = arm['front']['armpit'][1]
    valid = region.any(axis=1)
    first = np.argmax(region, axis=1).astype(np.float64)
    last = (region.shape[1] - 1 - np.argmax(region[:, ::-1], axis=1)).astype(np.float64)
    outline = first if s < 0 else last + 1
    # Below the armpit the arm ends at its own inner outline. Above it the arm
    # runs a little way into the trunk, so the two solids overlap at the seam.
    all_rows = np.arange(region.shape[0])
    into = REACH * np.clip((armpit_row - all_rows) / 10, 0, 1)
    inner = np.where(all_rows < armpit_row, front_edge[s] - s * into, (last + 1) if s < 0 else first)
    middle, half = (outline + inner) / 2, np.abs(inner - outline) / 2
    rows_valid = np.flatnonzero(valid)
    # Even out single-pixel steps along the arm.
    kernel = np.ones(5) / 5
    middle[rows_valid] = np.convolve(np.pad(middle[rows_valid], 2, mode='edge'), kernel, mode='valid')
    half[rows_valid] = np.convolve(np.pad(half[rows_valid], 2, mode='edge'), kernel, mode='valid')

    profile = arm['profile']
    p_centre, p_ground, _ = subject['measures'][profile]
    p_scale = scales[profile]
    toward = -1 if profile == 'side' else 1
    table = sorted(((p_ground - row) * p_scale, toward * (a - p_centre) * p_scale, toward * (b - p_centre) * p_scale)
                   for row, a, b in arm['depth'])
    levels = np.array([t[0] for t in table])
    depth_mid = np.array([(t[1] + t[2]) / 2 for t in table])
    depth_half = np.array([abs(t[1] - t[2]) / 2 for t in table])

    def joint(row, inset=None):
        column = middle[row] if inset is None else outline[row] - s * inset
        y = (f_ground - row) * f_scale
        return Vector(((column - f_centre) * f_scale, y, float(np.interp(y, levels, depth_mid))))

    shoulder = joint(joint_rows['shoulder'], joint_rows['inset'])
    elbow, wrist, tip = joint(joint_rows['elbow']), joint(joint_rows['wrist']), joint(joint_rows['tip'])

    px, py = front.pick(grid_x, grid_y, grid_z)
    row = np.clip(np.round(py).astype(np.int64), 0, region.shape[0] - 1)
    u = (px - middle[row]) / np.maximum(half[row], 1)
    v = (grid_z - np.interp(grid_y, levels, depth_mid)) / np.interp(grid_y, levels, depth_half)
    sleeve = valid[row] & (np.abs(u) ** 2.2 + np.abs(v) ** 2.2 <= 1)
    ball = (grid_x - shoulder.x) ** 2 + (grid_y - shoulder.y) ** 2 + (grid_z - shoulder.z) ** 2 <= .06 ** 2
    solid = largest_part(sleeve | ball)

    profile_mask = np.zeros_like(views[profile].mask)
    for row_px in range(arm['depth'][0][0], arm['depth'][-1][0] + 1):
        y = (p_ground - row_px) * p_scale
        a = p_centre + toward * (np.interp(y, levels, depth_mid) - np.interp(y, levels, depth_half)) / p_scale
        b = p_centre + toward * (np.interp(y, levels, depth_mid) + np.interp(y, levels, depth_half)) / p_scale
        profile_mask[row_px, max(0, int(min(a, b)) - 3):int(max(a, b)) + 4] = True
    outer = with_mask(views[profile], profile_mask)
    # The side of the sleeve that faces the coat wears the same profile, seen through the arm.
    inner = with_mask(views[profile], profile_mask, 'inner', -outer.normal)
    arm_views = [with_mask(front, front_reach[s]), with_mask(rear, rear_arm[s]), outer, inner]
    arm_materials = {**materials, 'inner': materials[profile]}
    obj = carve_hull(f'arm-{side}', arm_views, arm_materials, solid, xs, ys, zs, voxel, subject['arm_triangles'])
    for polygon in obj.data.polygons:
        if polygon.material_index == 3:
            polygon.material_index = 2
    obj.data.materials.pop(index=3)

    # Each point of the arm follows only the arm's own joints.
    to_blender = lambda p: Vector((p.x, -p.z, p.y))
    b_shoulder, b_elbow, b_wrist, b_tip = (to_blender(p) for p in (shoulder, elbow, wrist, tip))
    fore_axis, hand_axis = (b_wrist - b_elbow).normalized(), (b_tip - b_wrist).normalized()
    upper, fore, hand = (obj.vertex_groups.new(name=f'{n}.{side}') for n in ('upper_arm', 'forearm', 'hand'))
    for vertex in obj.data.vertices:
        below_elbow = float(smooth(((vertex.co - b_elbow).dot(fore_axis) + .04) / .08))
        below_wrist = float(smooth(((vertex.co - b_wrist).dot(hand_axis) + .025) / .05))
        upper.add([vertex.index], 1 - below_elbow, 'REPLACE')
        fore.add([vertex.index], below_elbow * (1 - below_wrist), 'REPLACE')
        hand.add([vertex.index], below_elbow * below_wrist, 'REPLACE')
    arms.append(obj)
    report[side] = {'shoulder': b_shoulder, 'elbow': b_elbow, 'wrist': b_wrist, 'tip': b_tip,
                    'triangles': sum(len(p.vertices) - 2 for p in obj.data.polygons)}

# Move the arm joints to where this person's photographs put them.
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for side, joints in report.items():
    bones = rig.data.edit_bones
    for name in ('upper_arm', 'forearm', 'hand'):
        bones[f'{name}.{side}'].use_connect = False
    bones[f'upper_arm.{side}'].head, bones[f'upper_arm.{side}'].tail = joints['shoulder'], joints['elbow']
    bones[f'forearm.{side}'].head, bones[f'forearm.{side}'].tail = joints['elbow'], joints['wrist']
    bones[f'hand.{side}'].head, bones[f'hand.{side}'].tail = joints['wrist'], joints['tip']
bpy.ops.object.mode_set(mode='OBJECT')

trunk_triangles = sum(len(p.vertices) - 2 for p in trunk.data.polygons)
bpy.ops.object.select_all(action='DESELECT')
for obj in (*arms, trunk):
    obj.select_set(True)
bpy.context.view_layer.objects.active = trunk
bpy.ops.object.join()
body = trunk
body.parent = rig
body.matrix_parent_inverse = rig.matrix_world.inverted()
body.modifiers.new('Trial rig', 'ARMATURE').object = rig
points = [body.matrix_world @ v.co for v in body.data.vertices]
tall = max(p.z for p in points) - min(p.z for p in points)
# A wrong photograph axis can still export a valid file that holds a fragment.
assert tall > height * .97, tall
bpy.ops.object.select_all(action='DESELECT')
for obj in (body, rig):
    obj.select_set(True)
bpy.context.view_layer.objects.active = rig
trial.mkdir(parents=True, exist_ok=True)
out = trial / (args.subject + '-a.glb')
bpy.ops.export_scene.gltf(filepath=str(out), use_selection=True,
    export_format='GLB', export_yup=True, export_animations=False,
    export_image_format='JPEG', export_image_quality=90)
total = sum(len(p.vertices) - 2 for p in body.data.polygons)
print('PEOPLE-TRIAL A', json.dumps({
    'subject': args.subject, 'file': str(out), 'bytes': out.stat().st_size, 'triangles': total,
    'trunk_triangles': trunk_triangles, 'arm_triangles': {k: v['triangles'] for k, v in report.items()},
    'joints': {k: {n: [round(c, 3) for c in v[n]] for n in ('shoulder', 'elbow', 'wrist', 'tip')} for k, v in report.items()},
    'height': round(tall, 3), 'materials': [m.name for m in body.data.materials],
    'seconds': round(time.time() - started, 1)}))
