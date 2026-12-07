"""How a child's body is made on Quaternius's jointed base body (card PEOPLE-REBUILD-NIGHT-2, part 1 of Claude's list).

A child keeps the base body's joints and their names, so every movement the game plays on a person plays on her.
Only the length of each bone and the girth of each part change, and both come from the table below for the child's
age. The base body is never made smaller as a whole: a child of six is not an adult shrunk.

The fitting runs in five steps on the base body's own points and weights:
  1. the lower face is drawn in towards the eyes, so the skull stands larger over a smaller face;
  2. every base joint is placed where the table puts it, and each bone carries the points it moves with it,
     stretched along the bone to the bone's new length and across it to the part's new girth;
  3. the trunk between the crotch and the armpits is drawn towards the table's sections (width, depth and how
     much of the depth lies in front of the spine), which flattens a woman's chest and evens out her waist;
  4. the arms are lowered from the base's held-out pose to hang at the sides, and the fingers curl a little;
  5. the base's sixty-five weights are summed onto the seventeen joints the game turns on a story person.

The table's measures are fractions of the child's standing height (except heads tall), rounded from ordinary
growth tables for each age. Joint heights are the joint centres above the ground. A section's width is across the
trunk seen from the front, its depth front to back, both without the arms. Limb girths are diameters at the middle
of the limb. `legs` is the height of the crotch; `shoulders` is the width across the outside of the upper arms at
the height of the shoulder joints, in heads.

The module keeps no Blender state at import, so the table can be read without Blender.
"""
import json
import math
import zipfile
from pathlib import Path

import numpy as np

AGES = {
    # Wim. A head nearly as large as an adult's, a round belly and no waist, short arms, small hands and feet,
    # narrow shoulders no wider than the head and a half.
    '6': {
        'height': 1.16, 'heads': 5.5, 'legs': .45, 'shoulders': 1.38,
        'shoulder': .768, 'knee': .272, 'ankle': .042,
        'upper_arm': .165, 'forearm': .128, 'hand': .100, 'foot': .150,
        'navel': .60, 'chest': .70,
        # section: (width, depth, share of the depth in front of the spine)
        'sections': {'hips': (.185, .124, .44), 'navel': (.160, .138, .60), 'chest': (.166, .128, .50)},
        # Distance between the hip joints' centres.
        'hip_joints': .110,
        'neck': .066, 'upper_arm_girth': .049, 'forearm_girth': .045, 'thigh_girth': .085, 'calf_girth': .062,
        # How far the lower face is drawn in towards the eyes, and how much the skull above them swells.
        'face': .86, 'skull': 1.04, 'arm_out_degrees': 13,
    },
    # Bo and Clinker's boy (about 1.32 m and 1.38 m). Longer legs, the belly gone, knees and elbows that look too big.
    '9-10': {
        'height': 1.35, 'heads': 6.1, 'legs': .47, 'shoulders': 1.5,
        'shoulder': .785, 'knee': .280, 'ankle': .042,
        'upper_arm': .172, 'forearm': .138, 'hand': .104, 'foot': .153,
        'navel': .61, 'chest': .71,
        'sections': {'hips': (.176, .112, .45), 'navel': (.146, .108, .52), 'chest': (.158, .112, .48)},
        'hip_joints': .104,
        'neck': .060, 'upper_arm_girth': .042, 'forearm_girth': .037, 'thigh_girth': .082, 'calf_girth': .058,
        'face': .92, 'skull': 1.02, 'arm_out_degrees': 9,
        # Knees and elbows keep a child's width while the limbs between them thin and lengthen.
        'joint_girth': 1.12,
    },
    # Dace. A man's length of limb before a man's width: narrow chest, long forearms, large hands and feet.
    '14': {
        'height': 1.58, 'heads': 7.0, 'legs': .50, 'shoulders': 1.7,
        'shoulder': .800, 'knee': .287, 'ankle': .041,
        'upper_arm': .182, 'forearm': .155, 'hand': .112, 'foot': .160,
        'navel': .615, 'chest': .72,
        'sections': {'hips': (.172, .108, .45), 'navel': (.142, .100, .50), 'chest': (.160, .108, .47)},
        'hip_joints': .100,
        'neck': .058, 'upper_arm_girth': .043, 'forearm_girth': .038, 'thigh_girth': .084, 'calf_girth': .060,
        'face': .97, 'skull': 1.0, 'arm_out_degrees': 8,
        'joint_girth': 1.08,
    },
}

# What is known of each base body: the chin's height (the crew fitter's base facts), and which way its side names
# run: the base's own left (`_l`, at x above zero) is the game's right.
BASE_FACTS = {'Female': {'chin': 1.536}, 'Male': {'chin': 1.575}}
SIDES = {'l': 'R', 'r': 'L'}

# The seventeen joints the game turns on a story person (`poseBone` in src/world/story-people-view.js), the joint
# each runs from and to, and which base joints each one takes its weight from.
STORY_RIG = [
    ('root', None, 'ground', 'pelvis'), ('pelvis', 'root', 'pelvis', 'chest'), ('chest', 'pelvis', 'chest', 'neck'),
    ('neck', 'chest', 'neck', 'head'), ('head', 'neck', 'head', 'crown'),
    *[row for s in 'LR' for row in (
        ('upper_arm.' + s, 'chest', 'shoulder' + s, 'elbow' + s), ('forearm.' + s, 'upper_arm.' + s, 'elbow' + s, 'wrist' + s),
        ('hand.' + s, 'forearm.' + s, 'wrist' + s, 'tip' + s), ('thigh.' + s, 'pelvis', 'hip' + s, 'knee' + s),
        ('shin.' + s, 'thigh.' + s, 'knee' + s, 'ankle' + s), ('foot.' + s, 'shin.' + s, 'ankle' + s, 'toe' + s))],
]
FINGERS = ('index', 'middle', 'ring', 'pinky', 'thumb')
# Degrees each finger joint bends towards the palm in a relaxed hand. The index stays the most open.
CURL = {'index': (6, 20, 14), 'middle': (10, 30, 20), 'ring': (13, 34, 22), 'pinky': (16, 36, 24), 'thumb': (4, 10, 8)}
# How far each finger closes towards the middle finger (the base holds its fingers spread), and the thumb to the index.
CLOSE = {'index': .6, 'ring': .6, 'pinky': .7, 'thumb': .35}


def story_joint(name):
    """The story joint a base joint's weight goes to."""
    if name in ('root', 'pelvis'):
        return name
    if name.startswith(('spine_', 'clavicle_')):
        return 'chest'
    if name.startswith('neck'):
        return 'neck'
    if name == 'Head':
        return 'head'
    stem, side = name.rsplit('_', 1)
    side = SIDES[side]
    if stem == 'upperarm':
        return 'upper_arm.' + side
    if stem == 'lowerarm':
        return 'forearm.' + side
    if stem == 'hand' or stem.split('_')[0] in FINGERS:
        return 'hand.' + side
    if stem == 'thigh':
        return 'thigh.' + side
    if stem == 'calf':
        return 'shin.' + side
    return 'foot.' + side   # foot, ball, ball_leaf


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rotation_between(a, b):
    a, b = unit(a), unit(b)
    v, c = np.cross(a, b), float(a @ b)
    if np.linalg.norm(v) < 1e-9:
        return np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def axis_angle(axis, angle):
    x, y, z = unit(axis)
    c, s = math.cos(angle), math.sin(angle)
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                     [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])


def stretch(direction, along, first, second):
    """Scale `along` a bone and `first`, `second` across it (across: x then y for an upright bone, z then y for a
    level one)."""
    d = unit(direction)
    ref = np.array((1., 0, 0)) if abs(d[0]) < .9 else np.array((0, 0, 1.))
    e1 = unit(ref - (ref @ d) * d)
    e2 = np.cross(d, e1)
    return along * np.outer(d, d) + first * np.outer(e1, e1) + second * np.outer(e2, e2)


# ---------------------------------------------------------------------------
# The base body

class Base:
    """Quaternius's 'Universal Base Characters [Standard]' (CC0), read from the art library without its pictures."""

    def __init__(self, kind, library, cache):
        import bpy
        from mathutils import Matrix
        archive_path = Path(library) / 'quaternius-universal-base-characters-standard' / 'Standard.zip'
        if not archive_path.exists():
            raise SystemExit(f'child_proportions: base library not found at {archive_path}; set DUEL_ART_LIBRARY')
        stem = f'Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_{kind}_FullBody'
        cache = Path(cache)
        cache.mkdir(parents=True, exist_ok=True)
        gltf = cache / f'{kind}.gltf'
        if not gltf.exists():
            archive = zipfile.ZipFile(archive_path)
            data = json.loads(archive.read(stem + '.gltf'))
            for key in ('images', 'textures', 'samplers'):
                data.pop(key, None)
            for material in data.get('materials', []):
                for key in ('baseColorTexture', 'metallicRoughnessTexture'):
                    material.get('pbrMetallicRoughness', {}).pop(key, None)
                for key in ('normalTexture', 'occlusionTexture', 'emissiveTexture'):
                    material.pop(key, None)
            uri = data['buffers'][0]['uri']
            (cache / uri).write_bytes(archive.read(stem.rsplit('/', 1)[0] + '/' + uri))
            gltf.write_text(json.dumps(data))
        before = set(bpy.data.objects)
        # Joined where the library split the skin for its own picture: thinning opens every split left in as a crack.
        bpy.ops.import_scene.gltf(filepath=str(gltf), merge_vertices=True)
        new = [o for o in bpy.data.objects if o not in before]
        rig = next(o for o in new if o.type == 'ARMATURE')
        assert rig.matrix_world == Matrix.Identity(4), 'base armature is not at the origin'
        body = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
        eyes = next(o for o in new if o.type == 'MESH' and o.name.startswith('Eyes'))
        self.kind = kind
        self.names = [b.name for b in rig.data.bones]
        self.head = {b.name: np.array(b.head_local) for b in rig.data.bones}
        self.tail = {b.name: np.array(b.tail_local) for b in rig.data.bones}
        self.parent = {b.name: b.parent.name if b.parent else None for b in rig.data.bones}
        mesh = body.data
        self.verts = np.array([body.matrix_world @ v.co for v in mesh.vertices])
        self.faces = [tuple(p.vertices) for p in mesh.polygons]
        groups = {g.index: g.name for g in body.vertex_groups}
        weights = np.zeros((len(mesh.vertices), len(self.names)))
        column = {name: i for i, name in enumerate(self.names)}
        for v in mesh.vertices:
            for g in v.groups:
                name = groups[g.group]
                if name in column:
                    weights[v.index, column[name]] += g.weight
        self.weights = weights / np.maximum(weights.sum(1, keepdims=True), 1e-9)
        self.column = column
        eye_points = np.array([eyes.matrix_world @ v.co for v in eyes.data.vertices])
        self.eye = eye_points.mean(0)
        self.chin = BASE_FACTS[kind]['chin']
        for obj in new:
            bpy.data.objects.remove(obj)

    def w(self, *names):
        """Summed weight of these base joints at every point."""
        return sum(self.weights[:, self.column[n]] for n in names)

    def side_names(self, side, stems):
        return [n for n in self.names if n.endswith('_' + side) and n.rsplit('_', 1)[0].split('_')[0] in stems]


# ---------------------------------------------------------------------------
# Measures, on any set of points carrying the base weights

def trunk_mask(base):
    arms = sum(base.w(*base.side_names(s, ('upperarm', 'lowerarm', 'hand', *FINGERS))) for s in 'lr')
    legs = base.w('thigh_l', 'thigh_r', 'calf_l', 'calf_r')
    trunk = base.w('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r')
    return trunk, arms, legs


def section(base, verts, z, band=.012):
    """Width and depth of the trunk at height z, and its front and back."""
    trunk, arms, legs = trunk_mask(base)
    pick = (np.abs(verts[:, 2] - z) < band) & (trunk > .5) & (arms < .02) & (legs < .5)
    if pick.sum() < 6:
        pick = (np.abs(verts[:, 2] - z) < band) & (arms < .02)
    p = verts[pick]
    return {'width': float(p[:, 0].max() - p[:, 0].min()), 'depth': float(p[:, 1].max() - p[:, 1].min()),
            'front': float(p[:, 1].min()), 'back': float(p[:, 1].max())}


def limb_girth(base, verts, name, heads, tails):
    """Mean diameter of a limb across the middle of its bone."""
    a, b = heads[name], tails[name]
    d = b - a
    length = np.linalg.norm(d)
    t = (verts - a) @ d / length ** 2
    pick = (base.w(name) > .6) & (t > .35) & (t < .65)
    rel = verts[pick] - a
    radial = rel - np.outer(rel @ d / length ** 2, d)
    return 2 * float(np.median(np.linalg.norm(radial, axis=1)))


def crotch(verts, height, trunk):
    """The top of the gap between the legs: the lowest point on the middle line that belongs to the trunk."""
    near = (np.abs(verts[:, 0]) < .012 * height) & (verts[:, 2] > .3 * height) & (verts[:, 2] < .65 * height) & (trunk > .5)
    return float(verts[near, 2].min())


def measure(verts, head_weight, trunk_weight, joints):
    """Height, heads tall, legs as a share of height, shoulder width in heads: the numbers on the sheet."""
    top = float(verts[:, 2].max())
    ground = float(verts[:, 2].min())
    tall = top - ground
    front = verts[:, 1] < joints['head'][1]
    chin = float(verts[(head_weight > .5) & front, 2].min())
    shoulder_z = (joints['shoulderL'][2] + joints['shoulderR'][2]) / 2
    band = np.abs(verts[:, 2] - shoulder_z) < .012 * tall
    across = float(verts[band, 0].max() - verts[band, 0].min())
    head = top - chin
    return {'height': round(tall, 3), 'head': round(head, 3), 'heads_tall': round(tall / head, 2),
            'legs': round((crotch(verts, tall, trunk_weight) - ground) / tall, 3),
            'shoulders_in_heads': round(across / head, 2), 'shoulder_width': round(across, 3)}


# ---------------------------------------------------------------------------
# Fitting

def draw_in_face(base, verts, face, skull):
    """Step 1: the lower face drawn towards the eyes and the skull above them swollen a little."""
    out = verts.copy()
    head = base.w('Head')
    eye = base.eye
    pivot = np.array((0., base.head['Head'][1], eye[2]))
    rel = verts - pivot
    below = smooth(eye[2] + .012, eye[2] - .02, verts[:, 2])
    front = smooth(pivot[1] + .01, pivot[1] - .03, verts[:, 1])
    lower = head * below * front
    out += rel * (np.array((.5 + .5 * face, face, face)) - 1) * lower[:, None]
    above = head * smooth(eye[2] - .01, eye[2] + .03, verts[:, 2])
    out += rel * (skull - 1) * above[:, None]
    return out


class Fit:
    """The base body fitted to one row of the table at one height (or plain, with no row)."""

    def __init__(self, base, row, height, corrections=None):
        self.base, self.row, self.height = base, row, height
        self.corrections = corrections or {'crotch': 0., 'shoulder': 0.}
        self.run()

    def run(self):
        base, row, h = self.base, self.row, self.height
        A, T = base.head, base.tail
        verts = base.verts
        if row is None:
            # A plain adult: the base body as it is, at its own proportions, set to the height asked for.
            s = h / float(verts[:, 2].max())
            self.joint_head = {n: A[n] * s for n in base.names}
            self.joint_tail = {n: T[n] * s for n in base.names}
            self.child = verts * s
            self.arm_out = math.radians(9)
            self.pose()
            return
        verts = draw_in_face(base, verts, row['face'], row['skull'])
        top_a = float(verts[:, 2].max())
        front = verts[:, 1] < A['Head'][1]
        chin_a = float(verts[(base.w('Head') > .5) & front, 2].min())
        hh = h / row['heads']
        s_head = hh / (top_a - chin_a)
        chin_c = h - hh
        sh_a, sh_c = A['upperarm_l'][2], row['shoulder'] * h
        hip_a = A['thigh_l'][2]
        crotch_a = crotch(base.verts, top_a, base.w('pelvis', 'spine_01'))
        crotch_c = row['legs'] * h + self.corrections['crotch']
        d_a, span_a = hip_a - crotch_a, sh_a - hip_a
        hip_c = (crotch_c + d_a * sh_c / span_a) / (1 + d_a / span_a)
        k = (sh_c - hip_c) / span_a
        trunk_z = lambda z: hip_c + (z - hip_a) * k

        # The table's trunk sections at the child's heights, and the base's at the matching heights.
        sec = row['sections']
        rows = [(hip_c, sec['hips']), (row['navel'] * h, sec['navel']), (row['chest'] * h, sec['chest'])]
        def target(z):
            zs = [r[0] for r in rows]
            return [float(np.interp(z, zs, [r[1][i] * (h if i < 2 else 1) for r in rows])) for i in range(3)]
        def across(name):
            z_a = (A[name][2] + T[name][2]) / 2
            sa = section(base, base.verts, z_a)
            width, depth, _ = target(trunk_z(z_a))
            return width / sa['width'], depth / sa['depth']
        trunk_scale = {n: across(n) for n in ('pelvis', 'spine_01', 'spine_02', 'spine_03')}
        sx_hip, sy_hip = trunk_scale['pelvis']
        sx_chest, sy_chest = trunk_scale['spine_03']

        heads, tails, frame = {}, {}, {}
        # The trunk.
        heads['root'], tails['root'], frame['root'] = A['root'].copy(), T['root'].copy(), ('uniform', 1.)
        for n in ('pelvis', 'spine_01', 'spine_02', 'spine_03'):
            sx, sy = trunk_scale[n]
            heads[n] = np.array((A[n][0] * sx, A[n][1] * sy, trunk_z(A[n][2])))
            tails[n] = np.array((T[n][0] * sx, T[n][1] * sy, trunk_z(T[n][2])))
            frame[n] = ('trunk', sx, sy)
        # Neck and head. The head keeps nearly an adult's size; the neck is short and slight.
        neck_c = sh_c + (A['neck_01'][2] - sh_a) * (chin_c - sh_c) / (chin_a - sh_a)
        skull_c = chin_c + (A['Head'][2] - chin_a) * s_head
        heads['neck_01'] = np.array((0., A['neck_01'][1] * sy_chest, neck_c))
        heads['Head'] = np.array((0., A['Head'][1] * sy_chest, skull_c))
        tails['neck_01'] = heads['Head']
        tails['Head'] = heads['Head'] + (T['Head'] - A['Head']) * s_head
        neck_pts = base.verts[(base.w('neck_01') > .5) & (np.abs(base.verts[:, 2] - (A['neck_01'][2] + A['Head'][2]) / 2) < .015)]
        neck_ratio = row['neck'] * h / float(neck_pts[:, 0].max() - neck_pts[:, 0].min())
        frame['neck_01'] = ('limb', neck_ratio, neck_ratio)
        frame['Head'] = ('uniform', s_head)
        # Arms, held out level as the base holds them; lowered after fitting.
        girth = lambda name, key: row[key] * h / limb_girth(base, base.verts, name, A, T)
        r_upper = row['upper_arm_girth'] * h / 2
        half = row['shoulders'] * hh / 2 - 1.2 * r_upper + self.corrections['shoulder']
        hand_a = float(base.verts[base.w(*base.side_names('l', ('hand', *FINGERS))) > .5, 0].max()) - A['hand_l'][0]
        s_hand = row['hand'] * h / hand_a
        foot_pts = base.verts[base.w('foot_l', 'ball_l', 'ball_leaf_l') > .5]
        foot_a = float(foot_pts[:, 1].max() - foot_pts[:, 1].min())
        s_foot = row['foot'] * h / foot_a
        for side, sign in (('l', 1), ('r', -1)):
            c = 'clavicle_' + side
            heads[c] = np.array((A[c][0] * sx_chest, A[c][1] * sy_chest, trunk_z(A[c][2])))
            ua, la, hd = 'upperarm_' + side, 'lowerarm_' + side, 'hand_' + side
            shoulder = np.array((sign * half, A[ua][1] * sy_chest, sh_c))
            tails[c] = shoulder
            frame[c] = ('clavicle', k, sy_chest)
            heads[ua] = shoulder
            tails[ua] = heads[la] = shoulder + unit(T[ua] - A[ua]) * row['upper_arm'] * h
            tails[la] = heads[hd] = heads[la] + unit(T[la] - A[la]) * row['forearm'] * h
            frame[ua] = ('limb', girth(ua, 'upper_arm_girth'), girth(ua, 'upper_arm_girth'))
            frame[la] = ('limb', girth(la, 'forearm_girth'), girth(la, 'forearm_girth'))
            for n in [hd, *base.side_names(side, FINGERS)]:
                heads[n] = heads[hd] + (A[n] - A[hd]) * s_hand
                tails[n] = heads[hd] + (T[n] - A[hd]) * s_hand
                frame[n] = ('uniform', s_hand)
            th, ca, ft = 'thigh_' + side, 'calf_' + side, 'foot_' + side
            hip = np.array((sign * row['hip_joints'] * h / 2, A[th][1] * sy_hip, hip_c))
            knee = np.array((hip[0], T[th][1] * sy_hip, row['knee'] * h))
            ankle = np.array((hip[0], T[ca][1] * s_foot, row['ankle'] * h))
            heads[th], tails[th] = hip, knee
            heads[ca], tails[ca] = knee, ankle
            frame[th] = ('limb', girth(th, 'thigh_girth'), girth(th, 'thigh_girth'))
            frame[ca] = ('limb', girth(ca, 'calf_girth'), girth(ca, 'calf_girth'))
            for n in (ft, 'ball_' + side, 'ball_leaf_' + side):
                heads[n] = ankle + (A[n] - A[ft]) * s_foot
                tails[n] = ankle + (T[n] - A[ft]) * s_foot
                frame[n] = ('uniform', s_foot)

        # Step 2: every point moves with the bones that carry it.
        moved = np.zeros_like(verts)
        for n in base.names:
            w = base.weights[:, base.column[n]]
            if w.max() <= 0:
                continue
            kind, *scale = frame[n]
            if kind == 'uniform':
                M = np.eye(3) * scale[0]
            else:
                da, dc = T[n] - A[n], tails[n] - heads[n]
                along = np.linalg.norm(dc) / np.linalg.norm(da)
                M = rotation_between(da, dc) @ stretch(da, along, scale[0], scale[1])
            moved += w[:, None] * (heads[n] + (verts - A[n]) @ M.T)
        self.joint_head, self.joint_tail = heads, tails
        moved = self.taper_thighs(moved, row['thigh_girth'] * h / 2)
        moved = self.widen_joints(moved, row.get('joint_girth', 1.))
        self.child = self.shape_trunk(moved, rows, target, crotch_c, sh_c)
        self.arm_out = math.radians(row['arm_out_degrees'])
        self.pose()

    def taper_thighs(self, verts, radius):
        """A grown woman's thigh is widest at the top. A child's tapers only a little from the hip to the knee."""
        out = verts.copy()
        for side in 'lr':
            a, b = self.joint_head['thigh_' + side], self.joint_tail['thigh_' + side]
            axis = b - a
            length = np.linalg.norm(axis)
            axis = axis / length
            w = self.base.w('thigh_' + side)
            t = (verts - a) @ axis / length
            radial = (verts - a) - np.outer(t * length, axis)
            r = np.linalg.norm(radial, axis=1)
            cap = radius * (1 + .28 * np.clip((.55 - t) / .55, 0, 1))
            over = np.maximum(r - cap, 0) * .65 * np.clip(w * 1.4, 0, 1) * smooth(-.25, -.05, t) * smooth(.85, .6, t)
            out -= radial / np.maximum(r, 1e-9)[:, None] * over[:, None]
        return out

    def widen_joints(self, verts, factor):
        """Knees and elbows that keep a younger child's width while the limbs between them thin."""
        if factor == 1.:
            return verts
        out, h = verts.copy(), self.height
        for side in 'lr':
            for upper, lower in (('upperarm_', 'lowerarm_'), ('thigh_', 'calf_')):
                a, b = self.joint_head[upper + side], self.joint_head[lower + side]
                c = self.joint_tail[lower + side]
                axis = unit(c - a)
                limb = self.base.w(upper + side, lower + side)
                along = (verts - b) @ axis
                near = limb * smooth(.05 * h, 0., np.abs(along))
                radial = (verts - b) - np.outer(along, axis)
                out += radial * ((factor - 1) * near)[:, None]
        return out

    def shape_trunk(self, verts, rows, target, crotch_c, sh_c):
        """Step 3: draw the trunk towards the table's sections between the crotch and the armpits."""
        base, h = self.base, self.height
        trunk, arms, legs = trunk_mask(base)
        # Above the crotch the tops of the thighs are part of the hips' outline, so they are drawn in too.
        share = np.clip(1 - arms * 25, 0, 1) * np.clip(1 - base.w('neck_01', 'Head') * 4, 0, 1)
        armpit = sh_c - .025 * h
        z = verts[:, 2]
        band = smooth(crotch_c + .005 * h, crotch_c + .05 * h, z) * smooth(armpit + .012 * h, armpit - .03 * h, z)
        out = verts.copy()
        # The spine line at each height: midway between the trunk's front and back.
        step = .01 * h
        levels = np.arange(crotch_c - step, armpit + 2 * step, step)
        mids = []
        for level in levels:
            pick = (np.abs(z - level) < step) & (share > .5)
            mids.append((verts[pick, 1].min() + verts[pick, 1].max()) / 2 if pick.sum() > 4 else np.nan)
        mids = np.array(mids)
        good = ~np.isnan(mids)
        mids = np.interp(levels, levels[good], mids[good])
        mids = np.convolve(np.pad(mids, 2, mode='edge'), np.ones(5) / 5, mode='valid')
        weight = band * share
        for i in np.nonzero(weight > 1e-3)[0]:
            x, y, zi = verts[i]
            centre = float(np.interp(zi, levels, mids))
            width, depth, front_share = target(zi)
            a = width / 2
            dy = y - centre
            b = depth * (front_share if dy < 0 else 1 - front_share)
            r = math.hypot(x, dy)
            if r < 1e-6:
                continue
            sx, sy = abs(x) / r, abs(dy) / r
            p = 2.3
            goal = 1 / ((sx / a) ** p + (sy / b) ** p) ** (1 / p)
            facing = .5 - .5 * dy / r          # 1 at the front, 0 at the back
            pull = weight[i] * (.75 + .25 * facing)
            scale = 1 + pull * (goal / r - 1)
            out[i, 0] = x * scale
            out[i, 1] = centre + dy * scale
        return self.even_out(out, weight)

    def even_out(self, verts, weight, passes=10, rate=.5):
        """Smooth the drawn-in trunk so no trace of the grown body's folds is left (navel, breasts, the cleft)."""
        n = len(verts)
        pairs = np.array([(f[i], f[(i + 1) % len(f)]) for f in self.base.faces for i in range(len(f))])
        out = verts.copy()
        count = np.bincount(pairs[:, 0], minlength=n).astype(float)
        for _ in range(passes):
            total = np.zeros_like(out)
            np.add.at(total, pairs[:, 0], out[pairs[:, 1]])
            mean = total / np.maximum(count, 1)[:, None]
            out += (mean - out) * (rate * np.clip(weight * 1.5, 0, 1))[:, None]
        return out

    def pose(self):
        """Step 4: lower the arms to hang at the sides and curl the fingers, by the base's own weights."""
        base = self.base
        heads, tails = self.joint_head, self.joint_tail
        local = {n: np.eye(3) for n in base.names}
        for side, sign in (('l', 1), ('r', -1)):
            # The base holds its arms level. Lower them about the forward axis, a little at the collarbone.
            down = math.pi / 2 - self.arm_out
            collar = math.radians(6)
            local['clavicle_' + side] = axis_angle((0, 1, 0), sign * collar)
            local['upperarm_' + side] = axis_angle((0, 1, 0), sign * (down - collar))
            # A slight bend at the elbow, the hand forward.
            local['lowerarm_' + side] = axis_angle((0, 0, 1), -sign * .16)
            middle = unit(tails['middle_01_' + side] - heads['middle_01_' + side])
            for finger, angles in CURL.items():
                for i, angle in enumerate(angles, 1):
                    n = f'{finger}_0{i}_{side}'
                    d = unit(tails[n] - heads[n])
                    local[n] = axis_angle(np.cross(d, (0, 0, -1)), math.radians(angle))
                if finger in CLOSE:
                    n = f'{finger}_01_{side}'
                    d = unit(tails[n] - heads[n])
                    towards = middle if finger != 'thumb' else unit(tails['index_01_' + side] - heads['index_01_' + side])
                    local[n] = local[n] @ rotation_between(d, unit(d + CLOSE[finger] * (towards - d)))
        world = {}
        for n in base.names:                      # parents come before children in the base's list
            R = local[n]
            m = np.eye(4)
            m[:3, :3] = R
            m[:3, 3] = heads[n] - R @ heads[n]
            p = base.parent[n]
            world[n] = world[p] @ m if p else m
        pts = np.c_[self.child, np.ones(len(self.child))]
        posed = np.zeros((len(pts), 3))
        for n in base.names:
            w = base.weights[:, base.column[n]]
            if w.max() > 0:
                posed += w[:, None] * (pts @ world[n].T)[:, :3]
        place = lambda n, p: (world[n] @ np.r_[p, 1])[:3]
        self.posed_head = {n: place(n, heads[n]) for n in base.names}
        self.posed_tail = {n: place(n, tails[n]) for n in base.names}
        # Stand on the ground.
        lift = posed[:, 2].min()
        posed[:, 2] -= lift
        for d in (self.posed_head, self.posed_tail):
            for n in d:
                d[n] = d[n] - np.array((0, 0, lift))
        self.verts = posed
        self.joints = self.story_joints()
        self.story_weights = self.sum_weights()
        self.measures = measure(posed, self.story_weights['head'],
                                self.story_weights['pelvis'] + self.story_weights['chest'], self.joints)

    def story_joints(self):
        H, T, v = self.posed_head, self.posed_tail, self.verts
        j = {'pelvis': H['pelvis'], 'chest': H['spine_01'], 'neck': H['neck_01'], 'head': H['Head']}
        j['crown'] = np.array((0., H['Head'][1], v[:, 2].max()))
        j['ground'] = np.array((0., H['pelvis'][1], 0.))
        for side, game in SIDES.items():
            j['shoulder' + game] = H['upperarm_' + side]
            j['elbow' + game] = H['lowerarm_' + side]
            j['wrist' + game] = H['hand_' + side]
            j['tip' + game] = T['middle_04_leaf_' + side]
            j['hip' + game] = H['thigh_' + side]
            j['knee' + game] = H['calf_' + side]
            j['ankle' + game] = H['foot_' + side]
            j['toe' + game] = T['ball_' + side]
        return j

    def sum_weights(self):
        """Step 5: the base's weights summed onto the game's seventeen joints."""
        out = {}
        for n in self.base.names:
            key = story_joint(n)
            out[key] = out.get(key, 0) + self.base.weights[:, self.base.column[n]]
        return out

    def adjust(self):
        """Correct the crotch and the shoulder width against the table, measured on the fitted body."""
        if self.row is None:
            return self
        for _ in range(3):
            m = self.measures
            head = m['head']
            self.corrections['crotch'] += (self.row['legs'] - m['legs']) * m['height']
            self.corrections['shoulder'] += (self.row['shoulders'] - m['shoulders_in_heads']) * head / 2
            self.run()
        return self


def table_line(row, height, measures):
    """The table's numbers beside the measured ones, as (table, measured)."""
    return {'height': (height, measures['height']), 'heads_tall': (row['heads'], measures['heads_tall']),
            'legs': (row['legs'], measures['legs']), 'shoulders_in_heads': (row['shoulders'], measures['shoulders_in_heads'])}
