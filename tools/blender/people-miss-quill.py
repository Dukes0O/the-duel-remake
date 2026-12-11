"""Miss Quill, the schoolteacher, very old, thin and upright, dressed from her photographs on the female jointed body
(PEOPLE-REBUILD-LATER-NIGHTS).

A story person by the worked example of `people-story.py` (loaded here as a library) and Rell's builder
(`people-rell.py`): one row of measures read off `tools/blender/references/later-nights/miss-quill-*.jpg`. Her light
coat, the scarf wound twice round her neck and hanging down its front, and the long skirt below the coat's hem are one
shell from under her chin to the skirt's hem, painted from the photographs; the sleeves are their own shells, with the
chalk on them; her stockings and boots run from the hip to the ground below the skirt. Her head and the bun of grey hair
are carved from the two head photographs (`people-head.py`). The base body gives her hands: the right closed on a
piece of chalk, the left at rest, both in her face's colour (`add_posed_hands`, `hand_skin`).

The piece of chalk is its own small solid in her right hand, on the hand's joint, painted from the chalk dust on her
sleeve in the front photograph.

Two levels on one rig, as the crew's: the near body, and a far body thinned from it, which the game draws beyond 12 m.

blender -b --factory-startup -t 2 --python-exit-code 1 --python tools/blender/people-miss-quill.py -- --root . [--render DIR]
"""
import argparse
import json
import math
import runpy
import sys
from pathlib import Path

GROUND, CROWN = 1463, 72
H = 1.70 / (GROUND - CROWN)   # metres for each pixel of her body photographs
COLLAR = 252       # under her chin, where the scarf's top ring begins
COAT_HEM = 1092    # the coat's hem; the skirt shows below it
SKIRT_HEM = 1264
SCARF = 272        # a row of her front photograph in the middle of the scarf round her neck
QUILL = {
    'out': 'miss-quill.glb', 'base': 'Female', 'height': 1.70,
    'photos': 'later-nights/miss-quill-{}.jpg', 'side_file': 'left', 'blue': True,
    # Her arms are 28 degrees out from her sides in the photographs; lowered by this after painting, they rest 12
    # degrees out, so her hands hang just outside the coat's sides.
    'rest_angle': 16,
    # View: centre column, ground row, crown row.
    'views': {'front': (507, GROUND, CROWN), 'rear': (512, GROUND, CROWN), 'side': (510, GROUND, CROWN)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve where it
    # meets the coat (round 1 put it 1.5 cm inside that, and her shoulders measured narrower than any grown body's).
    'joints': {
        'pelvis': (507, 745, .015), 'chest': (507, 500, .01),
        'shoulderL': (398, 340, .022), 'shoulderR': (618, 340, .022),
        'elbowL': (318, 540, .025), 'elbowR': (703, 540, .025),
        'wristL': (196, 748, -.018), 'wristR': (828, 748, -.018),
        'tipL': (150, 866, -.035), 'tipR': (876, 866, -.035),
        'hipL': (462, 745, .015), 'hipR': (556, 745, .015),
        'kneeL': (424, 1070, .01), 'kneeR': (588, 1070, .01),
        'ankleL': (391, 1405, .03), 'ankleR': (609, 1405, .03),
    },
    # The chin's row and the row the neck runs down to inside the scarf, on the front photograph; then each head
    # photograph's centre column, crown row and chin row.
    'head': {'chin': 245, 'neck_to': COLLAR + 22, 'close': {'front': (518, 40, 830), 'side': (505, 63, 795)}},
    # Her cheeks moved back after carving (Rell's measure; see `recede_cheeks`).
    'cheeks': (.02, .055, .115, .036, 1.),
    # The skin on each hand's box is brought to her face's colour on the front head photograph (rows, columns of her
    # cheeks): her palms face forward in the photographs, and a palm is far paler than the back of a hand.
    'hand_skin': ((520, 620), (330, 700)),
    # The base hand's finger joints bent by these angles (degrees at the knuckle, the middle and the last joint): her
    # right hand pinches the chalk between thumb and the first two fingers, her left is at rest, half closed.
    'hand_pose': {
        'R': {'index': (38, 52, 30), 'middle': (44, 58, 34), 'ring': (62, 84, 46), 'pinky': (66, 86, 46), 'thumb': (30, 30, 20)},
        'L': {'index': (16, 24, 14), 'middle': (20, 28, 16), 'ring': (24, 32, 18), 'pinky': (28, 34, 18), 'thumb': (8, 14, 10)},
    },
    # Her hands on each photograph (left column, top row, right column, bottom row).
    'hands': {'scale': .93, 'curl': 1.25, 'photo': {
        'front': {'L': (110, 742, 218, 874), 'R': (806, 742, 914, 874)},
        'rear': {'L': (812, 742, 918, 874), 'R': (106, 742, 206, 874)},
        'side': (796, 712, 916, 872), 'left': (796, 712, 916, 872)}},
    'shells': [
        # One shell from under her chin to the skirt's hem: the scarf, the coat and the skirt below it.
        {'name': 'coat', 'kind': 'column', 'rows': (COLLAR, SKIRT_HEM), 'around': 22, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.03, .016, .014), 'weights': 'trunk',
         # Round 2 (Argus): the coat and the skirt are one shell, so a back slit would run on to the skirt's hem and
         # each half would swing with one thigh as a flat board. No slit, a wide share between the thighs and a light
         # follow behind keep the back of the skirt hanging between her legs, curved, as cloth does. In front, the
         # leading thigh carries only part of the skirt, and below the knee the shins carry it (Clinker's drape, from
         # her knee's row to the skirt's hem): a shin hangs nearer upright than a thigh in a stride, so the skirt bends
         # at the knee instead of swinging out as one straight board with a corner at the hem.
         'vent': .16, 'follow': (.72, .32), 'knee_drape': .7, 'drape_rows': (1090, 1250),'caps': {'top': (.82, .015)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 12, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        # Her stockings and boots show only for the 24 cm below the skirt.
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (745, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': SKIRT_HEM + 32, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .009, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The coat's own outline while it is measured, where her spread arms join it on the photographs: row, then its two
    # edges (columns). Below row 520 her arms stand clear of the coat on both photographs.
    'coat_outline': {
        'front': ((252, 452, 590), (290, 440, 602), (320, 410, 628), (360, 396, 636), (400, 392, 638), (440, 390, 640),
                  (480, 390, 640), (520, 390, 640)),
        'side': ((350, 428, 600), (400, 410, 602), (450, 405, 596), (500, 402, 592), (560, 402, 590), (600, 402, 588)),
    },
    # The piece of chalk in her right hand: its length and thickness (metres), and the box of chalk dust on her right
    # sleeve on each photograph that paints it (the only sleeve with chalk on it): its densest patch, as the larger boxes of
    # round 2 mixed in the coat's tan and the stick read as part of her hand.
    'chalk': {'length': .07, 'thick': .013, 'photo': {'front': (774, 638, 786, 650), 'rear': (236, 620, 248, 632),
                                                    'side': (696, 594, 708, 606), 'left': (696, 594, 708, 606)}},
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
    print(json.dumps({'blend': [], 'glb': [str(OUT / QUILL['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_quill_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector


def recede_cheeks(person, spec):
    """Rell's: the library carves a face as a broad oval, its cheeks as far forward as the mouth's corners. Each point
    of the face is moved back by up to `amount` metres, the more the further it is from her middle (fully at `half`
    metres out), between just under the chin and `top` metres above it; level with her mouth only `keep` of it."""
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
    print(f'  cheeks moved back by up to {amount * 100:.1f} cm on {int((rows * across * front > .05).sum())} points')


def hand_skin(person, spec, face):
    """Rell's: the skin in each hand's box on the body photographs brought to the colour of her face's skin on the
    front head photograph, channel by channel, keeping its light and shade."""
    rows, cols = spec['hand_skin']
    cheek = face.rgb[rows[0]:rows[1], cols[0]:cols[1]]
    target = cheek[face.mask[rows[0]:rows[1], cols[0]:cols[1]]].reshape(-1, 3).mean(0)
    for name, boxes in spec['hands']['photo'].items():
        if name == 'left':
            continue
        shot = person.shots[name]
        rgb = shot.rgb
        for box in (boxes.values() if isinstance(boxes, dict) else (boxes,)):
            left, top, right, bottom = box
            part = rgb[top:bottom, left:right]
            r, g, b = part[..., 0], part[..., 1], part[..., 2]
            skin = shot.mask[top:bottom, left:right] & (r > b + 20) & (part.mean(axis=2) > 120)
            if not skin.any():
                continue
            part[skin] = part[skin] * (target / part[skin].mean(0))
        print(f'  hand skin on the {name} photograph brought to her face, colour {np.round(target).astype(int).tolist()}')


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


def light_caps(person, caps):
    """Rell's: the coat's top cap round her neck takes the scarf's colour (row `SCARF`), and each cuff's cap her
    wrist's skin 3 cm beyond the cuff, so no black gap shows between her skin and her clothes."""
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
    counts = {'neck': 0, 'L': 0, 'R': 0}
    neck = None
    for polygon in mesh.polygons:
        centre = np.mean([mesh.vertices[i].co[:] for i in polygon.vertices], axis=0)
        if centre[2] > collar - .06:
            if neck is None:
                neck = texel('coat', np.array((0., -.3, person.z(SCARF))))
            uv, key = neck, 'neck'
        else:
            side = next((s for s, (wrist, _) in places.items() if np.linalg.norm(centre - wrist) < .07), None)
            if side is None:
                continue
            uv, key = places[side][1], side
        for index in polygon.loop_indices:
            layer[index].uv = uv
        counts[key] += 1
    print(f'  caps recoloured: {counts["neck"]} faces round the neck in her scarf\'s colour, {counts["L"]} and '
          f'{counts["R"]} at the wrists in her skin\'s')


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


def add_chalk(person, spec):
    """The chalk: a short square stick, its corners rounded off, held across her right hand's fingers a third of the way
    from the wrist to the fingertips, on the hand's joint. Painted from the chalk dust on her sleeve."""
    m = spec['chalk']
    wrist, tip = person.joints['wristR'], person.joints['tipR']
    along = (tip - wrist) / np.linalg.norm(tip - wrist)
    middle = wrist + (tip - wrist) * .55 + np.array((0., -.012, 0.))
    # The stick lies across the hand, forward and back, as a piece held between thumb and fingers.
    axis = np.cross(along, np.array((1., 0., 0.)))
    axis /= np.linalg.norm(axis)
    across = np.cross(axis, along)
    half, r = m['length'] / 2, m['thick'] / 2
    verts = []
    for end in (-half, half):
        for k in range(6):
            a = 2 * math.pi * k / 6
            verts.append(middle + axis * end + along * math.cos(a) * r + across * math.sin(a) * r)
    verts = np.array(verts)
    faces = [(k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k) for k in range(6)]
    faces += [tuple(range(5, -1, -1)), tuple(range(6, 12))]
    obj = B['make_object']('chalk', verts, faces, {'hand.R': np.ones(len(verts))}, np.zeros((sum(len(f) for f in faces), 2)))
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    size = B['wrap'](obj, middle, axis, along, across, 1.)
    carry = {name: B['fit_box'](shot, verts, m['photo'][name]) for name, shot in person.shots.items()}
    person.parts.append({'name': 'chalk', 'object': obj, 'size': size, 'span': 1., 'carry': carry, 'side': 'R'})
    print(f'  chalk: {m["length"] * 100:.1f} cm stick in her right hand, {len(faces) * 2} triangles')


def hold_chalk(person, spec):
    """Once her arms hang at rest, the chalk is laid again in her right hand, as she would hold it: pinched where her
    curled fingers end (the hand's lowest points) and pointing forward out of the hand, so it shows from the side and
    three-quarter. Built in her palm, in round 1, it lay hidden between her hand and the coat. Its points are moved, not
    renumbered, so its picture stays."""
    m = spec['chalk']
    chalk = next(p['object'] for p in person.parts if p['name'] == 'chalk')
    hand = next(p['object'] for p in person.parts if p['name'] == 'handR')
    points = np.array([tuple(hand.matrix_world @ v.co) for v in hand.data.vertices])
    low = points[points[:, 2] < points[:, 2].min() + .015]
    axis, along, across = np.array((0., -1., 0.)), np.array((0., 0., 1.)), np.array((1., 0., 0.))
    middle = low.mean(0) + axis * (m['length'] / 2 - .015)
    half, r = m['length'] / 2, m['thick'] / 2
    verts = [middle + axis * end + along * math.cos(2 * math.pi * k / 6) * r + across * math.sin(2 * math.pi * k / 6) * r
             for end in (-half, half) for k in range(6)]
    for vertex, point in zip(chalk.data.vertices, verts):
        vertex.co = chalk.matrix_world.inverted() @ Vector(point)
    chalk.data.update()
    print(f'  chalk held at her right fingertips, {m["length"] - .015:.3f} m of it forward of them')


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


def build(key, spec):
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    face = [None]

    def head_shot_kept(*arguments):
        shot = B['Shot'](*arguments)
        if Path(arguments[1]).name == 'miss-quill-head-front.jpg':
            face[0] = shot
        return shot
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    hand_skin(person, spec, face[0])
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = coat_outline(person, spec['coat_outline']) if shell['name'] == 'coat' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    add_chalk(person, spec)
    image, caps = B['paint'](person)
    light_caps(person, caps)
    B['fit_rest_pose'](person, caps)
    hold_chalk(person, spec)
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
    body['lod'] = 'near'
    # The far level: the same body thinned to the crew's far count, on the same joints and picture. The game draws it
    # beyond 12 m.
    far = body.copy()
    far.data = body.data.copy()
    bpy.context.scene.collection.objects.link(far)
    far.name = far.data.name = body.name + '-far'
    far['lod'] = 'far'
    far_count = thin_to(far, spec['far_triangles'])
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


build('miss-quill', QUILL)
