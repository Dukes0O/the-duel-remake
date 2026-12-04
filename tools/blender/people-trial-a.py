"""PEOPLE-TRIAL, way A: a person carved from photographs, with each arm carved on its own.

The card is docs/board/cards/PEOPLE-TRIAL.md. Today's carve makes one skin from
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
    print(json.dumps({'blend': [], 'glb': [str(trial / (args.subject + '-a.glb'))]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
from photo_model import Photo, shrink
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
}
subject = SUBJECTS[args.subject]
bpy.ops.wm.read_factory_settings(use_empty=True)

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


def runs(line):
    edges = np.flatnonzero(np.diff(np.concatenate(([0], line.astype(np.int8), [0]))))
    return list(zip(edges[::2].tolist(), edges[1::2].tolist()))


def along(a, b, rows):
    """The column of the line through pixels a and b at each row."""
    return a[0] + (b[0] - a[0]) * (rows - a[1]) / (b[1] - a[1])


def arm_region(mask, marks, outer, reach=0):
    """The arm's pixels in one photograph. `outer` is -1 when the arm is at the picture's left.

    Above the armpit the arm ends at the sleeve seam, below it at a line that
    runs down the air between sleeve and coat. `reach` moves that edge into
    the trunk, so that the two solids overlap instead of meeting on one plane.
    """
    armpit, seam, gap = marks['armpit'], marks['seam'], marks['gap']
    rows = np.arange(mask.shape[0], dtype=np.float64)[:, None]
    cols = np.arange(mask.shape[1], dtype=np.float64)[None, :]
    edge = np.where(rows < armpit[1], along(seam, armpit, rows), along(armpit, gap, rows))
    # The air is not a straight strip (a pocket flap, a cuff). On each row take
    # the middle of the air nearest the measured line.
    for row in range(armpit[1], gap[1] + 1):
        guess = int(round(edge[row, 0]))
        air = runs(~mask[row, guess - 14:guess + 15])
        if air:
            a, b = min(air, key=lambda run: abs((run[0] + run[1] - 1) / 2 - 14))
            edge[row, 0] = guess - 14 + (a + b - 1) / 2
        elif row > armpit[1] + 8:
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


front, rear = views['front'], views['rear']
# A studio floor's shadow joins the boots along the ground. Below the ankles keep
# only what stands under the boots themselves.
for view, name in ((front, 'front'), (rear, 'rear')):
    ground = subject['measures'][name][1]
    ankle = view.mask[ground - 14]
    under = ankle | np.roll(ankle, 3) | np.roll(ankle, -3)
    view.mask[ground - 13:ground] &= under[None, :]
REACH = 12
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
