"""Wim, six, dressed from her photographs on a jointed body (PEOPLE-REBUILD-NIGHT-2).

Her clothes are shells measured from `tools/blender/references/night-2/wim-*.jpg` by the story builder
(`people-story.py`, loaded here as a library): the mustard work jacket to the knee with its two turned cuffs, the
dark wool leggings and the oversized lace-up boots. Her head, the knitted hat with ear flaps and the hair under it
are carved from the two head photographs (`people-head.py`). The base body gives her hands, made a child's size.
Her joints are read off the front photograph; they agree with the six-year-old's row of the child's table
(`child_proportions.py`). As the crew's bodies are, the dressed body is made into three closed parts (trunk and each
arm) at two distances, each drawn in one draw, the far one named `-far` so the game draws only the near one.

Her two new movements are kept in the file as clips, written in the game's own way of turning a story person's
joints (`poseBone` in src/world/story-people-view.js: angles about the standing figure's own axes, the child joint
turned first and carried by its parent): `led-by-hand` (walking, her hand raised into an adult's at her right) and
`point` (one arm up and out ahead). Rest, turn, walk and talk are the game's own and need nothing in the file.

The same file builds plain bodies from the child's table for scale and checks: `base-woman` (a plain grown woman on
the same base, beside whom the camera stand shows Wim) and, when named, `wim-plain` (Wim's accepted plain body,
written outside the game's folders).

blender -b --factory-startup -t 2 --python tools/blender/people-wim.py -- --root . [--only wim] [--render DIR]
"""
import argparse
import json
import math
import os
import runpy
import sys
import time
from pathlib import Path

H = 1.16 / 950   # metres for each pixel of her body photographs (950 pixels from crown to sole)
WIM = {
    'out': 'wim.glb', 'base': 'Female', 'height': 1.16,
    'photos': 'night-2/wim-{}.jpg', 'side_file': 'left', 'blue': True, 'rest_angle': 16,
    # View: centre column, ground row, crown row.
    'views': {'front': (508, 1464, 514), 'rear': (512, 1464, 514), 'side': (541, 1464, 514)},
    # Joints: column and row on the front photograph, then metres behind the profile's centre line.
    # L is the side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of
    # the sleeve where it meets the jacket; the wrist is where the hand leaves the turned cuff.
    'joints': {
        'pelvis': (508, 970, 0.), 'chest': (508, 800, 0.),
        'shoulderL': (420, 770, 0.), 'shoulderR': (596, 770, 0.),
        'elbowL': (328, 870, .01), 'elbowR': (688, 870, .01),
        'wristL': (256, 948, -.005), 'wristR': (760, 948, -.005),
        'tipL': (226, 1022, -.02), 'tipR': (790, 1022, -.02),
        'hipL': (452, 1005, 0.), 'hipR': (564, 1005, 0.),
        'kneeL': (441, 1205, -.005), 'kneeR': (563, 1205, -.005),
        'ankleL': (428, 1420, -.01), 'ankleR': (576, 1420, -.01),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row and chin row.
    'head': {'chin': 685, 'neck_to': 726, 'close': {'front': (521, 277, 1075), 'side': (529, 259, 1040)}},
    # Her hat's ear flaps hang outside her hair seen from the front and behind her ear seen from the side (2.5 cm
    # behind the middle, on the side head photograph). Carved from the two outlines alone, her head would be solid out
    # to the flaps in front of them as well, and that false wall beside her jaw takes the colour of her cheek from the
    # side photograph. In front of the flaps her head is kept to her neck (half its width, and how far forward its
    # throat comes, in metres) and her face's own outline on the front head photograph: half its width at each height
    # above the soles, from her chin to the hat's band. Below her chin, her throat comes no further forward than the
    # side head photograph shows it, against the jacket's collar that stands in front of it there (metres forward of
    # the middle at each height).
    'flaps': {'forward_of': -.025, 'neck': (.040, .033),
              'half_width': ((.951, .03), (.958, .045), (.971, .058), (1.0, .068), (1.02, .072), (1.06, .072),
                             (1.061, 1.)),
              'throat': ((.90, .036), (.939, .036), (.953, .2)),
              # Her jaw, seen from the side, runs up from her chin to below her ear (metres forward, height). Beside
              # her chin (this far out from the middle) nothing in front of the flaps is kept below that line.
              'jaw': {'beside': .03, 'line': ((0., .985), (.07, .951))}},
    # Her inner neck inside the collar: half its width, and how far forward its throat comes (metres), at its top as
    # her carved neck (see 'flaps' above) and at its foot inside the jacket wide enough to fill the collar. The head
    # builder's ring is a grown woman's.
    'inner_neck': {'top': (.040, .033), 'foot': (.054, .046)},
    # Her hand, wrist to fingertip on the front photograph: the base hand is scaled to it.
    'hand_length': math.dist((256, 948), (226, 1022)) * H,
    'hands': {'curl': 1.1, 'photo': {
        'front': {'L': (208, 932, 278, 1034), 'R': (738, 932, 808, 1034)},
        'rear': {'L': (770, 932, 836, 1034), 'R': (188, 932, 254, 1034)},
        'side': (542, 920, 592, 1020), 'left': (542, 920, 592, 1020)}},
    # In her profile the near arm comes forward of the jacket. The jacket's front edge there is drawn straight from
    # the chest to the skirt: (first row, its column), (last row, its column).
    'profile_front': ((822, 464), (994, 452)),
    # The near arm, its turned cuff and hand on the profile (left column, top row, right column, bottom row).
    'profile_near_arm': (520, 700, 618, 1026),
    'shells': [
        {'name': 'jacket', 'kind': 'column', 'rows': (704, 1192), 'around': 26, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.02, .016, .012), 'weights': 'trunk', 'vent': .07, 'follow': (1., 1.),
         'caps': {'top': (.78, .014)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 14, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (1000, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': 1212, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .004, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # Each part's picture is multiplied by this before export, so the game draws it as bright as its photograph.
    'shade': {'jacket': .85, 'sleeve': .85, 'leg': .9, 'head': .75, 'hand': .75, 'inner neck': .75},
    'atlas': 1024, 'quality': 86,
    # The crew's limits: triangles near and far, and no file larger than Vesper's.
    'near_parts': (4300, 1050), 'far_parts': (1060, 330), 'max_near': 6500, 'max_far': 1740,
    'max_bytes': 1637976,
}
PLAIN = {
    # The plain grown woman, at Auntie Solder's height, beside whom the stand shows Wim.
    'base-woman': {'out': 'base-woman.glb', 'base': 'Female', 'age': None, 'height': 1.70, 'triangles': 7200},
    # Wim's accepted plain body on the six-year-old's row, for checking the table; never written under public/.
    'wim-plain': {'out': 'wim-plain.glb', 'base': 'Female', 'age': '6', 'height': 1.16, 'triangles': 7200,
                  'folder': 'art-build/people-night-2'},
}
GREY = (.12, .12, .117, 1)   # linear: a middle grey once the game's light is on it

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--only', default='')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/trial'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / name) for name in (WIM['out'], PLAIN['base-woman']['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_wim_library')
sys.argv = own_arguments

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
import child_proportions as table
from crew_shell import activate, bake_lod, reduce, trim_islands

LIBRARY = Path(os.environ.get('DUEL_ART_LIBRARY', 'C:/Users/kyleb/dev/art-library'))
CACHE = root / 'art-build/people-night-2/_base'


# ---------------------------------------------------------------------------
# The two new movements, in the game's terms: (pitch, yaw, roll) about the standing figure's axes for each joint.
# Game R is the side at x above zero.

def walk_angles(phase):
    """The game's own walk (poseFigure in story-people-view.js), one moment of it."""
    stride = math.sin(phase)
    a = {'pelvis': (0, stride * .07, stride * .023), 'chest': (0, -.07 * stride, 0)}
    for side, sign in (('L', -1), ('R', 1)):
        swing = sign * stride
        lift = max(0., sign * math.cos(phase))
        a['thigh.' + side] = (-swing * .46, 0, 0)
        a['shin.' + side] = (lift * .47, 0, 0)
        a['foot.' + side] = (-lift * .19, 0, 0)
        a['upper_arm.' + side] = (swing * .31, 0, -sign * .055)
        a['forearm.' + side] = (-.09, 0, 0)
    return a


def led_by_hand(t):
    """Walking with her right-side hand up in an adult's, looking up at whoever leads her."""
    a = walk_angles(2 * math.pi * t)
    bob = .03 * math.sin(4 * math.pi * t)
    a['upper_arm.R'] = (-.30 + bob, 0, .80)
    a['forearm.R'] = (-.30, 0, 0)
    a['hand.R'] = (0, 0, -.25)
    a['chest'] = (0, a['chest'][1] * .5 + .05, -.03)
    a['neck'] = (-.06, .12, 0)
    a['head'] = (-.16, .14, .04)
    return a


def point(t):
    """She lifts one arm and points ahead and a little up, and looks where she points."""
    up = min(1., t / .25) if t < .25 else 1.
    up = up * up * (3 - 2 * up)
    hold = .02 * math.sin(2 * math.pi * t * 2) if t >= .25 else 0
    a = {'upper_arm.L': (0, 0, .055), 'upper_arm.R': (-1.62 * up + hold, 0, .10 * up - .055 * (1 - up)),
         'forearm.R': (-.05 * up - .09 * (1 - up), 0, 0), 'forearm.L': (-.09, 0, 0),
         'hand.R': (.10 * up, 0, 0), 'chest': (.03 * up, -.12 * up, 0), 'neck': (-.04 * up, .06 * up, 0),
         'head': (-.10 * up, .08 * up, 0), 'thigh.L': (-.03 * up, 0, 0), 'thigh.R': (.02 * up, 0, 0)}
    return a


CLIPS = {'led-by-hand': (led_by_hand, 1.16 * .86 / 1.08), 'point': (point, 2.0)}


def spin(pitch, yaw, roll):
    # Game X, Y, Z are Blender X, Z, -Y; three's Euler order YXZ.
    return Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(-roll, 4, 'Y')


def set_pose(rig, angles):
    for pb in rig.pose.bones:
        rest = pb.bone.matrix_local
        head = pb.bone.head_local
        turn = Matrix.Translation(head) @ spin(*angles.get(pb.name, (0, 0, 0))) @ Matrix.Translation(-head)
        pb.rotation_mode = 'QUATERNION'
        pb.matrix_basis = rest.inverted() @ turn @ rest


def add_clips(rig, body):
    scene = bpy.context.scene
    scene.render.fps = 24
    rig.animation_data_create()
    for name, (pose, duration) in CLIPS.items():
        action = bpy.data.actions.new(name)
        rig.animation_data.action = action
        frames = [1 + round(duration * 24 * i / 8) for i in range(9)]
        for i, frame in enumerate(frames):
            set_pose(rig, pose(i / 8))
            bpy.context.view_layer.update()
            evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            floor = min((evaluated.matrix_world @ v.co).z for v in evaluated.data.vertices)
            rig.pose.bones['root'].location = (0, -floor, 0)
            for pb in rig.pose.bones:
                pb.keyframe_insert(data_path='rotation_quaternion', frame=frame)
                pb.keyframe_insert(data_path='location', frame=frame)
        track = rig.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 1, action)
        track.mute = True
    rig.animation_data.action = None
    set_pose(rig, {})
    rig.pose.bones['root'].location = (0, 0, 0)
    scene.frame_set(1)


def make_rig(key, joints, rig_rows, bodies):
    data = bpy.data.armatures.new(key + ' rig')
    rig = bpy.data.objects.new(key + ' rig', data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, parent, head, tail in rig_rows:
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = Vector(joints[head]), Vector(joints[tail])
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for body in bodies:
        missing = [g.name for g in body.vertex_groups if g.name not in data.bones]
        assert not missing, f'weights for joints the game does not have: {missing}'
        body.parent = rig
        body.modifiers.new('joints', 'ARMATURE').object = rig
    return rig


# ---------------------------------------------------------------------------
# Wim dressed

def mend_profile(person, spec):
    """Take the far arm out of her profile, so the jacket's depth is the jacket's own; and keep the near arm, which
    hangs across the jacket's side there, from colouring anything."""
    side = person.shots['side']
    (r0, c0), (r1, c1) = spec['profile_front']
    for row in range(r0, r1 + 1):
        edge = int(round(np.interp(row, [r0, r1], [c0, c1])))
        side.mask[row, :edge] = False
    side.near = B['grow'](side.mask, 3)
    left, top, right, bottom = spec['profile_near_arm']
    side.near[top:bottom, left:right] = False


def hand_scale(base, length):
    """The base hand, wrist to the farthest fingertip, made the length of her photographed hand."""
    wrist = base.head['hand_l']
    aim = B['unit'](base.tail['hand_l'] - wrist)
    names = [n for n in base.head if n.endswith('_l') and n.split('_')[0] in ('hand', *B['CURL'])]
    grip = sum(base.weights[n] for n in names)
    reach = float(((base.verts[grip > .5] - wrist) @ aim).max())
    return length / reach


def shade(image, person, spec):
    """Multiply chosen parts of the picture, each by its own factor, so the game draws them as photographed."""
    if not spec['shade']:
        return
    size = spec['atlas']
    cells, _ = B['pack'](person.parts, size - 16)
    rgba = np.empty((size, size, 4), np.float32)
    image.pixels.foreach_get(rgba.ravel())
    flipped = rgba[::-1]
    for name, factor in spec['shade'].items():
        for part, (x, y, w, h) in cells.items():
            if part == name or part.rstrip('LR') == name:
                flipped[y - 3:y + h + 3, x - 3:x + w + 3, :3] *= factor
    image.pixels.foreach_set(np.clip(rgba, 0, 1).ravel())
    image.pack()


def split_pieces(body):
    """Trunk, left arm and right arm, each as its own object with the weights it carries."""
    pieces = {}
    arm_groups = {g.index: g.name[-1] for g in body.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
    owner = []
    for poly in body.data.polygons:
        side = None
        for vi in poly.vertices:
            for g in body.data.vertices[vi].groups:
                if g.group in arm_groups and g.weight > .001:
                    side = arm_groups[g.group]
        owner.append(side or 'trunk')
    for piece in ('trunk', 'L', 'R'):
        obj = body.copy()
        obj.data = body.data.copy()
        obj.name = obj.data.name = 'source ' + piece
        bpy.context.collection.objects.link(obj)
        work = bmesh.new()
        work.from_mesh(obj.data)
        work.faces.ensure_lookup_table()
        bmesh.ops.delete(work, geom=[f for f, o in zip(work.faces, owner) if o != piece], context='FACES')
        work.to_mesh(obj.data)
        work.free()
        pieces[piece] = obj
    return pieces


def part_rects(person, spec):
    """Where each part's picture lies in the shared picture, and where its wrapped seam is, in picture coordinates."""
    size = spec['atlas']
    cells, _ = B['pack'](person.parts, size - 16)
    rects = []
    for part in person.parts:
        x, y, w, h = cells[part['name']]
        rects.append((x / size, (x + w) / size, 1 - (y + h) / size, 1 - y / size, part.get('span', 1.)))
    return rects


def mend_seams(level, rects):
    """A thinned face that lies across a part's wrapped seam takes its picture from one side of the seam only.
    Carried over from the shells, its corners would reach across the whole part and draw a streak."""
    uv = level.data.uv_layers.active.data
    mended = 0
    for poly in level.data.polygons:
        loops = list(poly.loop_indices)
        us = np.array([uv[i].uv[0] for i in loops])
        vs = np.array([uv[i].uv[1] for i in loops])
        for u0, u1, v0, v1, span in rects:
            if not ((us >= u0 - .002) & (us <= u1 + .002) & (vs >= v0 - .002) & (vs <= v1 + .002)).all():
                continue
            seam = u0 + (u1 - u0) / span
            if us.max() - us.min() < (seam - u0) / 2:
                break
            low = us < u0 + (seam - u0) / 2
            target = u0 if low.sum() * 2 >= len(us) else seam
            for i, is_low in zip(loops, low):
                if is_low != (target == u0):
                    uv[i].uv = (target, uv[i].uv[1])
            mended += 1
            break
    return mended


def closed_levels(body, key, spec, material, rects):
    """As the crew's bodies: each piece a closed surface, thinned to the near and far counts, its picture carried
    over from the photographed shells and its weights from the nearest point of them."""
    pieces = split_pieces(body)
    levels = {'near': [], 'far': []}
    for piece, source in pieces.items():
        source.data.calc_loop_triangles()
        points = [v.co.copy() for v in source.data.vertices]
        triangles = list(source.data.loop_triangles)
        from mathutils.bvhtree import BVHTree
        vertices = [tuple(t.vertices) for t in triangles]
        tree = BVHTree.FromPolygons(points, vertices, all_triangles=True)
        attr = source.data.attributes['photo_part'].data
        labels = [attr[t.polygon_index].value for t in triangles]
        panel_trees = {}
        for label in set(labels):
            members = [i for i, value in enumerate(labels) if value == label]
            panel_trees[label] = (BVHTree.FromPolygons(points, [vertices[i] for i in members], all_triangles=True), members)
        mesh = bpy.data.meshes.new(key + ' ' + piece)
        mesh.from_pydata(points, [], vertices)
        obj = bpy.data.objects.new(key + ' ' + piece, mesh)
        bpy.context.collection.objects.link(obj)
        activate(obj)
        work = bmesh.new()
        work.from_mesh(mesh)
        bmesh.ops.remove_doubles(work, verts=list(work.verts), dist=.00005)
        bmesh.ops.holes_fill(work, edges=[e for e in work.edges if e.is_boundary], sides=0)
        bmesh.ops.recalc_face_normals(work, faces=list(work.faces))
        work.to_mesh(mesh)
        work.free()
        mesh.remesh_voxel_size = .0042 if piece == 'trunk' else .0024
        bpy.ops.object.voxel_remesh()
        trim_islands(obj)
        near_count, far_count = spec['near_parts'][piece != 'trunk'], spec['far_parts'][piece != 'trunk']
        reduce(obj, near_count)
        far = obj.copy()
        far.data = obj.data.copy()
        bpy.context.collection.objects.link(far)
        reduce(far, far_count)
        for lod, level in (('near', obj), ('far', far)):
            bake_lod(level, source, points, triangles, labels, tree, panel_trees)
            print(f'  {lod} {piece}: {mend_seams(level, rects)} faces kept to one side of a seam')
            activate(level)
            transfer = level.modifiers.new('weights', 'DATA_TRANSFER')
            transfer.object = source
            transfer.use_vert_data = True
            transfer.data_types_verts = {'VGROUP_WEIGHTS'}
            transfer.vert_mapping = 'POLYINTERP_NEAREST'
            transfer.layers_vgroup_select_src = 'ALL'
            transfer.layers_vgroup_select_dst = 'NAME'
            bpy.ops.object.datalayout_transfer(modifier=transfer.name)
            bpy.ops.object.modifier_apply(modifier=transfer.name)
            bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
            bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
            for group in list(level.vertex_groups):
                weights = [g.weight for v in level.data.vertices for g in v.groups if g.group == group.index]
                if not weights or max(weights) < 1e-4:
                    level.vertex_groups.remove(group)
            level.data.materials.clear()
            level.data.materials.append(material)
            levels[lod].append(level)
    for source in pieces.values():
        bpy.data.objects.remove(source, do_unlink=True)
    result = []
    for lod, objects in levels.items():
        activate(objects[0])
        for level in objects:
            level.select_set(True)
        bpy.ops.object.join()
        obj = objects[0]
        obj.name = obj.data.name = 'skin-' + key + ('' if lod == 'near' else '-far')
        obj['lod'] = lod
        obj['photographedBody'] = True
        result.append(obj)
    bpy.data.objects.remove(body, do_unlink=True)
    return result


def add_head(person, spec):
    """Carve her head by the head builder, keeping out the false wall in front of her ear flaps (spec['flaps'])."""
    builder, flaps = B['head_builder'], spec.get('flaps')
    carve = builder.occupancy

    def occupancy(bounds, voxel, tests, keep=None):
        def apart(x, height, forward):
            ahead = (forward > flaps['forward_of']) & ~((np.abs(x) <= flaps['neck'][0]) & (forward <= flaps['neck'][1]))
            rows, widths = zip(*flaps['half_width'])
            outside = ahead & (np.abs(x) > np.interp(height, rows, widths))
            jaw = flaps['jaw']
            depths, heights = zip(*jaw['line'])
            under = ahead & (np.abs(x) > jaw['beside']) & (height < np.interp(forward, depths, heights))
            rows, fronts = zip(*flaps['throat'])
            return ~outside & ~under & (forward <= np.interp(height, rows, fronts))
        return carve(bounds, voxel, tests, keep=apart if flaps else keep)
    builder.occupancy = occupancy
    try:
        builder.add(person, B['Shot'], B['make_object'], B['wrap'], root)
    finally:
        builder.occupancy = carve


def build_wim(key, spec):
    started = time.time()
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    mend_profile(person, spec)
    base = B['Base'](spec['base'])
    spec['hands']['scale'] = hand_scale(base, spec['hand_length'])
    print(f'  hand scale {spec["hands"]["scale"]:.3f}')
    add_head(person, spec)
    # The head builder's neck inside the collar is a grown woman's ring (4.7 cm across its middle, 4.8 cm from its
    # middle to the front, about a middle 5 mm behind the profile's centre line). Hers is drawn to her own neck.
    for part in person.parts:
        if part['name'] == 'inner neck':
            low = min(v.co.z for v in part['object'].data.vertices)
            for vertex in part['object'].data.vertices:
                half, throat = spec['inner_neck']['foot' if vertex.co.z <= low + 1e-6 else 'top']
                vertex.co.x *= half / .047
                vertex.co.y = .005 + (vertex.co.y - .005) * (throat + .005) / .048
    B['add_hands'](person, base)
    for shell in spec['shells']:
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
    image, caps = B['paint'](person)
    shade(image, person, spec)
    B['fit_rest_pose'](person, caps)
    material = bpy.data.materials.new(key + ' photographs')
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = 0
    shader.inputs['Roughness'].default_value = .9
    texture = material.node_tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    material.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    objects = [part['object'] for part in person.parts] + [caps]
    for index, obj in enumerate(objects):
        obj.data.materials.append(material)
        attr = obj.data.attributes.new('photo_part', 'INT', 'FACE')
        attr.data.foreach_set('value', [index] * len(obj.data.polygons))
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    body = objects[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    near, far = closed_levels(body, key, spec, material, part_rects(person, spec))
    rig = make_rig(key, person.joints, B['STORY_RIG'], (near, far))

    # The arm check of tools/test-people-bodies.mjs, at the source: no point follows an arm joint and another one.
    for level in (near, far):
        arm_groups = {g.index for g in level.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
        mixed = sum(1e-4 < sum(g.weight for g in v.groups if g.group in arm_groups) < sum(g.weight for g in v.groups) - 1e-4
                    for v in level.data.vertices)
        assert not mixed, f'{level.name}: {mixed} points follow both an arm joint and another joint'

    add_clips(rig, near)
    set_pose(rig, led_by_hand(0))
    bpy.context.view_layer.update()
    wrist = rig.matrix_world @ rig.pose.bones['hand.R'].head
    evaluated = near.evaluated_get(bpy.context.evaluated_depsgraph_get())
    floor = min((evaluated.matrix_world @ v.co).z for v in evaluated.data.vertices)
    print('LED HAND wrist height %.3f, out %.3f, ahead %.3f' % (wrist.z - floor, wrist.x, -wrist.y))
    set_pose(rig, {})
    bpy.context.view_layer.update()

    counts = {}
    for name, level in (('near', near), ('far', far)):
        level.data.calc_loop_triangles()
        counts[name] = len(level.data.loop_triangles)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (rig, near, far):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=True, export_skins=True, export_extras=True,
                              export_image_format='JPEG', export_image_quality=spec['quality'])
    size = target.stat().st_size
    tall = max(v.co.z for v in near.data.vertices) - min(v.co.z for v in near.data.vertices)
    print('WIM BODY ' + json.dumps({'file': str(target), 'bytes': size, 'nearTriangles': counts['near'],
                                    'farTriangles': counts['far'], 'height': round(tall, 3),
                                    'joints': {k: [round(float(c), 3) for c in v] for k, v in person.joints.items()},
                                    'seconds': round(time.time() - started, 1)}))
    if args.render:
        far.hide_render = True
        review(key, near, rig, Path(args.render), 'TEXTURE')
    assert counts['near'] <= spec['max_near'] and counts['far'] <= spec['max_far'], f'{key}: over the crew limits'
    assert size <= spec['max_bytes'], f'{key}: {size} bytes is larger than Vesper\'s file'


# ---------------------------------------------------------------------------
# Plain bodies from the child's table

def make_plain_body(key, fit, spec):
    mesh = bpy.data.meshes.new('skin-' + key)
    mesh.from_pydata([tuple(v) for v in fit.verts], [], fit.base.faces)
    mesh.update()
    body = bpy.data.objects.new('skin-' + key, mesh)
    bpy.context.scene.collection.objects.link(body)
    for joint, values in fit.story_weights.items():
        if values.max() <= 1e-4:
            continue
        group = body.vertex_groups.new(name=joint)
        for i in np.nonzero(values > 1e-4)[0]:
            group.add([int(i)], float(values[i]), 'REPLACE')
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    count = sum(len(f) - 2 for f in fit.base.faces)
    if count > spec['triangles']:
        modifier = body.modifiers.new('thin', 'DECIMATE')
        modifier.ratio = spec['triangles'] / count
        modifier.use_collapse_triangulate = True
        modifier.use_symmetry = True
        modifier.symmetry_axis = 'X'
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier='thin')
    material = bpy.data.materials.new(key + ' plain grey')
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = GREY
    shader.inputs['Roughness'].default_value = .85
    body.data.materials.append(material)
    return body


def build_plain(key, spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = table.Base(spec['base'], LIBRARY, CACHE)
    row = table.AGES[spec['age']] if spec['age'] else None
    fit = table.Fit(base, row, spec['height']).adjust()
    body = make_plain_body(key, fit, spec)
    rig = make_rig(key, fit.joints, table.STORY_RIG, (body,))
    body.data.calc_loop_triangles()
    count = len(body.data.loop_triangles)
    folder = root / spec['folder'] if 'folder' in spec else OUT
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=False, export_skins=True)
    report = {'person': key, 'file': str(target), 'triangles': count, 'bytes': target.stat().st_size,
              'measured': fit.measures, 'corrections': {k: round(v, 4) for k, v in fit.corrections.items()}}
    if row:
        report['table'] = table.table_line(row, spec['height'], fit.measures)
    print('MEASURED ' + json.dumps(report))
    if args.render:
        review(key, body, rig, Path(args.render), 'MATERIAL')


def review(key, body, rig, folder, colour):
    """Plain pictures from the front, side and back, before the game's camera stand."""
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = colour
    scene.render.resolution_x, scene.render.resolution_y = 300, 520
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    small = key.startswith('wim')
    camera.data.ortho_scale = 1.36 if small else 1.95
    poses = {'stand': {}, 'walk': walk_angles(math.pi / 2), 'led': led_by_hand(.25), 'point': point(.5)}
    for pose_name, angles in poses.items():
        set_pose(rig, angles)
        bpy.context.view_layer.update()
        for angle in (0, 90, 180):
            a = math.radians(angle)
            camera.location = (5 * math.sin(a), -5 * math.cos(a), .62 if small else .9)
            camera.rotation_euler = (math.pi / 2, 0, a)
            scene.render.filepath = str(folder / f'{key}-{pose_name}-{angle}.png')
            bpy.ops.render.render(write_still=True)
    set_pose(rig, {})
    if small:
        # The head close, from five sides.
        bpy.context.view_layer.update()
        camera.data.ortho_scale = .42
        scene.render.resolution_x, scene.render.resolution_y = 300, 330
        for angle in (0, 50, 90, 140, 180):
            a = math.radians(angle)
            camera.location = (5 * math.sin(a), -5 * math.cos(a), 1.0)
            camera.rotation_euler = (math.pi / 2, 0, a)
            scene.render.filepath = str(folder / f'{key}-head-{angle}.png')
            bpy.ops.render.render(write_still=True)


wanted = args.only.split(',') if args.only else ['wim', 'base-woman']
if 'wim' in wanted:
    build_wim('wim', WIM)
for key, spec in PLAIN.items():
    if key in wanted:
        build_plain(key, spec)
