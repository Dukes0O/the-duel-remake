"""Old Smoke on foot, the furnace's keeper, old, heavy and slow, dressed from his photographs on the male jointed body
(PEOPLE-REBUILD-LATER-NIGHTS).

A story person by the worked example of `people-story.py` (loaded here as a library) and Miss Quill's builder
(`people-miss-quill.py`): one row of measures read off `tools/blender/references/later-nights/old-smoke-*.jpg`. His long
coat, stiff with soot and open at the front over his shirt, belly and trousers, is one shell from under his beard to its
hem just above his boots, painted from the photographs, open at the front below the belly so it parts as he walks, its
back whole so it hangs between his legs; it rolls over his knees when he sits (Clinker's coat). The sleeves are their own shells; his
trousers and boots run from the hip to the ground below the coat. His head, beard and wide hat are carved from the two
head photographs (`people-head.py`). The base body gives his hands, half closed, in his face's colour and then
blackened with soot in blotches (the photographs give him clean hands; the look judge asked for dirt on them).

His photographs measure 1,391 pixels from the ground to the top of his hat, and his height on the card, 1.83 m, is
taken to the top of the hat.

Two levels on one rig, as the crew's: the near body, and a far body thinned from it, which the game draws beyond 12 m.

blender -b --factory-startup -t 2 --python-exit-code 1 --python tools/blender/people-old-smoke.py -- --root . [--render DIR]
"""
import argparse
import json
import runpy
import sys
from pathlib import Path

GROUND, CROWN = 1463, 72   # the ground and the top of his hat on his body photographs
H = 1.83 / (GROUND - CROWN)
COLLAR = 285       # under his beard, where the coat's collar begins
HEM = 1335         # the coat's hem, just above his boots
NECK = 300         # a row of his front photograph in the coat's collar, for the cap round his neck
SMOKE = {
    'out': 'old-smoke.glb', 'base': 'Male', 'height': 1.83,
    'photos': 'later-nights/old-smoke-{}.jpg', 'side_file': 'left', 'blue': True,
    # His arms are about 35 degrees out from his sides in the photographs; lowered by this after painting, they rest
    # just clear of the coat's sides.
    'rest_angle': 24,
    'views': {'front': (502, GROUND, CROWN), 'rear': (504, GROUND, CROWN), 'side': (540, GROUND, CROWN)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve
    # where it meets the coat.
    'joints': {
        'pelvis': (502, 760, .02), 'chest': (502, 500, .0),
        'shoulderL': (325, 355, .04), 'shoulderR': (685, 355, .04),
        'elbowL': (243, 522, .04), 'elbowR': (772, 522, .04),
        'wristL': (160, 690, -.01), 'wristR': (860, 690, -.01),
        'tipL': (110, 812, -.04), 'tipR': (905, 812, -.04),
        'hipL': (452, 760, .02), 'hipR': (552, 760, .02),
        'kneeL': (440, 1080, .01), 'kneeR': (575, 1080, .01),
        'ankleL': (367, 1400, .04), 'ankleR': (618, 1400, .04),
    },
    # The chin's row (under the beard) and the row the neck runs down to inside the collar, on the front photograph;
    # then each head photograph's centre column, top row (the hat's) and chin row.
    'head': {'chin': 268, 'neck_to': COLLAR + 22, 'close': {'front': (512, 54, 800), 'side': (540, 104, 800)}},
    # A heavy face: the cheeks moved back less than Miss Quill's.
    'cheeks': (.012, .06, .12, .036, 1.),
    # His cheeks on the front head photograph (rows, columns) give the hands' skin colour before the soot.
    'hand_skin': ((540, 600), (330, 400)),
    # Soot over the skin from the cuff to the fingertips, in blotches, more towards the fingers (Clinker's boy's ash,
    # darker and browner, as the soot on his coat).
    'soot': {'least': .35, 'more': .5, 'darker': .85, 'dirt': (1., .9, .8)},
    # Both hands half closed, heavy.
    'hand_pose': {
        'R': {'index': (24, 34, 18), 'middle': (28, 38, 20), 'ring': (32, 42, 22), 'pinky': (36, 44, 22), 'thumb': (10, 16, 10)},
        'L': {'index': (24, 34, 18), 'middle': (28, 38, 20), 'ring': (32, 42, 22), 'pinky': (36, 44, 22), 'thumb': (10, 16, 10)},
    },
    'hands': {'scale': 1.08, 'curl': 1.25, 'photo': {
        'front': {'L': (45, 660, 205, 835), 'R': (815, 660, 975, 835)},
        'rear': {'L': (850, 660, 975, 835), 'R': (50, 660, 175, 835)},
        'side': (778, 680, 905, 860), 'left': (778, 680, 905, 860)}},
    'shells': [
        # One shell from under his beard to the coat's hem. The back slit starts below the hips, the front opening
        # below his belly, so the coat's halves part with his legs; Clinker's drape rolls its bottom over a bent knee.
        {'name': 'coat', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 24, 'power': 2.5, 'limit': 'armpits',
         'outline_error': .005, 'collar': (.03, .03, .018), 'weights': 'trunk', 'vent': .12, 'follow': (.5, .35),
         # Round 1's coat swung its wide sides out as boards in a stride and stood them over his knees as boxes when he
         # sat: beyond the thighs (.17 m out) it follows them only a quarter of the way. The open front follows them half
         # the way: carried further, the trailing side's front edge swung back behind his stride, its dark inside out.
         'outer': (.17, .25),
         # Only the front is open (below his belly). A back slit made each half of the coat's back follow one thigh, and
         # it kicked out behind his stride as a dark board (Miss Quill's round 1 fault); unslit, the back hangs between
         # his legs.
         'slits': {'front': 800}, 'knee_drape': .84, 'drape_rows': (1206, 1331),
         'caps': {'top': (.82, .015)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 12, 'depth': 1.0, 'weights': 'arm', 'caps': {'bottom': (.86, .015)}},
        # His trousers show between the coat's open edges, and his boots below the hem.
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (760, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': HEM + 32, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .009, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The coat's own outline while it is measured, where his spread arms join it: row, then its two edges (columns).
    # Below these rows his arms stand clear of the coat.
    'coat_outline': {
        'front': ((300, 330, 680), (350, 310, 700), (400, 295, 705), (450, 285, 715), (500, 280, 725), (550, 275, 735),
                  (600, 270, 740), (650, 265, 745)),
        'side': ((330, 450, 700), (380, 420, 725), (430, 390, 738), (480, 360, 743), (530, 345, 745), (580, 338, 745),
                 (630, 336, 745), (690, 340, 743)),
    },
    'tint': (.88, .86, .84), 'atlas': 1024, 'quality': 80, 'max_triangles': 6500, 'far_triangles': 1740,
    'max_bytes': 520000,
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/people'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / SMOKE['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_smoke_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector


def recede_cheeks(person, spec):
    """Rell's (see Miss Quill's builder): the cheeks of the carved face moved back from the mouth's corners."""
    amount, half, top, mouth, keep = spec['cheeks']
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    chin = person.z(spec['head']['chin'])
    mesh = head.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    x, forward, z = co[:, 0], -co[:, 1], co[:, 2]
    rows = np.clip((z - (chin - .012)) / .02, 0, 1) * np.clip((chin + top - z) / .03, 0, 1)
    across = np.clip((np.abs(x) - .012) / (half - .012), 0, 1) ** 2
    front = np.clip(forward / .03, 0, 1)
    rows = rows * (1 - (1 - keep) * np.clip(1 - np.abs(z - chin - mouth) / .028, 0, 1))
    co[:, 1] = -(forward - amount * rows * across * front)
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()
    print(f'  cheeks moved back by up to {amount * 100:.1f} cm')


def sooty_hands(person, spec, face):
    """The skin in each hand's box brought to his face's colour (Rell's), then blackened with soot: greyed and darkened
    in soft blotches, more towards the fingers than at the cuff, keeping its light and shade (Clinker's boy's ash)."""
    rows, cols = spec['hand_skin']
    cheek = face.rgb[rows[0]:rows[1], cols[0]:cols[1]]
    target = cheek[face.mask[rows[0]:rows[1], cols[0]:cols[1]]].reshape(-1, 3).mean(0)
    soot = spec['soot']
    for name, boxes in spec['hands']['photo'].items():
        if name == 'left':
            continue
        shot = person.shots[name]
        rgb = shot.rgb
        for box in (boxes.values() if isinstance(boxes, dict) else (boxes,)):
            left, top, right, bottom = box
            part = rgb[top:bottom, left:right]
            r, b = part[..., 0], part[..., 2]
            skin = shot.mask[top:bottom, left:right] & (r > b + 20) & (part.mean(axis=2) > 110)
            if not skin.any():
                continue
            part[skin] = part[skin] * (target / part[skin].mean(0))
            y, x = np.mgrid[top:bottom, left:right].astype(float)
            blotch = .5 + .25 * np.sin(x * .19 + 1.3) * np.cos(y * .23 + .4) + .25 * np.sin((x - y) * .07 + 2.1)
            down = np.clip((y - top) / max(1, bottom - top), 0, 1)
            a = np.clip(soot['least'] + soot['more'] * (.6 * blotch + .4 * down), 0, .92)[skin][:, None]
            tone = part[skin]
            grey = tone.mean(axis=1, keepdims=True)
            part[skin] = (tone * (1 - a) + grey * a) * (1 - soot['darker'] * a) * np.array(soot['dirt'], np.float32)
        print(f'  hands on the {name} photograph: his face\'s colour {np.round(target).astype(int).tolist()}, then soot')


def add_posed_hands(person, base):
    """Rell's: the library's hands, built once for each side with that side's finger bends."""
    spec = person.spec
    table = B['add_hands'].__globals__
    curl, hands = table['CURL'], spec['hands']
    try:
        for side, angles in spec['hand_pose'].items():
            table['CURL'] = angles
            spec['hands'] = {**hands, 'curl': 1.0, 'finger_curl': {}}
            before = len(person.parts)
            B['add_hands'](person, base)
            for part in person.parts[before:]:
                if part['side'] != side:
                    bpy.data.objects.remove(part['object'])
            person.parts[before:] = [part for part in person.parts[before:] if part['side'] == side]
    finally:
        table['CURL'], spec['hands'] = curl, hands


def dark_caps(person, caps):
    """Rell's light caps, for him: the coat's top cap round his neck takes the coat's colour at the middle of his back (in front the coat is open
    over his beard and shirt),
    and each cuff's cap his sooty wrist's 3 cm beyond the cuff, so no gap shows between his skin and his clothes."""
    mesh = caps.data
    layer = mesh.uv_layers[0].data
    collar = person.z(COLLAR)

    def texel(name, point):
        part = next(p['object'].data for p in person.parts if p['name'] == name)
        co = np.empty(len(part.vertices) * 3)
        part.vertices.foreach_get('co', co)
        nearest = int(np.argmin(np.linalg.norm(co.reshape(-1, 3) - point, axis=1)))
        loop = next(lp for lp in part.loops if lp.vertex_index == nearest)
        return tuple(part.uv_layers[0].data[loop.index].uv)
    joints = person.joints
    places = {}
    for side in 'LR':
        aim = joints['tip' + side] - joints['wrist' + side]
        places[side] = (joints['wrist' + side], texel('hand' + side, joints['wrist' + side] + aim / np.linalg.norm(aim) * .03))
    neck = None
    for polygon in mesh.polygons:
        centre = np.mean([mesh.vertices[i].co[:] for i in polygon.vertices], axis=0)
        if centre[2] > collar - .06:
            if neck is None:
                neck = texel('coat', np.array((0., .3, person.z(600))))
            uv = neck
        else:
            side = next((s for s, (wrist, _) in places.items() if np.linalg.norm(centre - wrist) < .07), None)
            if side is None:
                continue
            uv = places[side][1]
        for index in polygon.loop_indices:
            layer[index].uv = uv


def coat_outline(person, spec):
    """Rell's: while the coat is measured, the photographs' outlines end at the coat's own edges on the rows named."""
    kept = {}
    for name, edges in spec.items():
        shot = person.shots[name]
        kept[name] = shot.mask
        mask = shot.mask.copy()
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
        cols = np.arange(mask.shape[1])
        for row, a, b in zip(rows, first, last):
            mask[row, (cols < a) | (cols >= b)] = False
        shot.mask = mask
        print(f'  coat outline on the {name} photograph: {int((kept[name] & ~mask).sum())} pixels left out')
    return kept


def thin_to(obj, limit):
    """Thin a body to at most `limit` triangles by collapsing edges, keeping its picture and weights (Bo's builder)."""
    obj.data.calc_loop_triangles()
    count = len(obj.data.loop_triangles)
    ratio = .985 * limit / count
    while count > limit:
        modifier = obj.modifiers.new('thin', 'DECIMATE')
        modifier.decimate_type = 'COLLAPSE'
        modifier.ratio = ratio
        modifier.use_collapse_triangulate = True
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_move_to_index(modifier='thin', index=0)
        bpy.ops.object.modifier_apply(modifier='thin')
        obj.data.calc_loop_triangles()
        count = len(obj.data.loop_triangles)
        ratio *= .97
    if obj.data.validate(clean_customdata=False):
        obj.data.calc_loop_triangles()
        count = len(obj.data.loop_triangles)
        print(f'  {obj.name}: a folded face mended after thinning')
    return count


def tip_collar(obj, person):
    """Round 2 (Argus): his collar and the tops of his shoulders face straight up, and the furnace's light, hung close
    above him on the step, lit them to a white band (146 against 33 for the coat below) that read as a fur collar.
    Darkening their colour drew a grey plate round his shoulders by day, so the surface is turned instead: every corner
    between his shoulders and his chin whose face looks up is shaded as if tipped outward, away from his neck, to at
    most 25 degrees above level. The shape and the colour stay as they were; only the light they catch changes."""
    mesh = obj.data
    low, high = person.z(400), person.z(255)
    axis = np.array(person.joints['chest'][:2])
    corners = np.array([c.vector[:] for c in mesh.corner_normals])
    tipped = 0
    for polygon in mesh.polygons:
        if polygon.normal[2] < .35 or not low < polygon.center[2] < high:
            continue
        for index in polygon.loop_indices:
            point = np.array(mesh.vertices[mesh.loops[index].vertex_index].co[:])
            out = point[:2] - axis
            if np.linalg.norm(out) < 1e-4:
                out = np.array(polygon.normal[:2]) if np.linalg.norm(polygon.normal[:2]) > 1e-4 else np.array((0., -1.))
            out = out / np.linalg.norm(out)
            normal = corners[index]
            if normal[2] > np.sin(np.radians(25)):
                corners[index] = (*(out * np.cos(np.radians(25))), np.sin(np.radians(25)))
                tipped += 1
    mesh.normals_split_custom_set([tuple(n / np.linalg.norm(n)) for n in corners])
    print(f'  {obj.name}: {tipped} corners round his collar and shoulders shaded as tipped outward')


def build(key, spec):
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    face = [None]

    def head_shot_kept(*arguments):
        shot = B['Shot'](*arguments)
        if Path(arguments[1]).name == 'old-smoke-head-front.jpg':
            face[0] = shot
        return shot
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    sooty_hands(person, spec, face[0])
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = coat_outline(person, spec['coat_outline']) if shell['name'] == 'coat' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    image, caps = B['paint'](person)
    dark_caps(person, caps)
    B['fit_rest_pose'](person, caps)
    material = B['material_for'](person, image)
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
    for name, parent, head, tail in B['STORY_RIG']:
        bone = rig_data.edit_bones.new(name)
        bone.head, bone.tail = Vector(person.joints[head]), Vector(person.joints[tail])
        if parent:
            bone.parent = rig_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig_data.bones]
    assert not missing, f'weights for joints the game does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig

    count = thin_to(body, spec['max_triangles'])
    tip_collar(body, person)
    body['lod'] = 'near'
    far = body.copy()
    far.data = body.data.copy()
    bpy.context.scene.collection.objects.link(far)
    far.name = far.data.name = body.name + '-far'
    far['lod'] = 'far'
    far_count = thin_to(far, spec['far_triangles'])
    tip_collar(far, person)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, far, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=False, export_image_format='JPEG', export_image_quality=spec['quality'],
                              export_extras=True)
    size = target.stat().st_size
    print(f'{key}: {count} triangles near (limit {spec["max_triangles"]}), {far_count} far (limit '
          f'{spec["far_triangles"]}), {size} bytes (limit {spec["max_bytes"]}), {target}')
    assert count <= spec['max_triangles'] and far_count <= spec['far_triangles'] and size <= spec['max_bytes'], \
        'over the character budget'
    if args.render:
        B['review'](person, body, rig, Path(args.render))


build('old-smoke', SMOKE)
