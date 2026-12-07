"""Rell, about fifty, dressed from her photographs on the female jointed body (PEOPLE-REBUILD-NIGHT-2).

A story person by the worked example of `people-story.py` (loaded here as a library): one row of measures read off
`tools/blender/references/night-2/rell-*.jpg`. The long rust coat is one shell from collar to hem, joined over the lap
with a vent at the back; the sleeves are their own shells; the trousers run from the hip to the boots. Her head, the
headscarf and its knot are carved from the two head photographs (`people-head.py`). The base body gives her hands.

Her canvas pack is a hard thing worn on the body, so it is its own solid piece fixed to the chest joint, painted from
the photographs like everything else. While the coat is measured, the front and side outlines end at the coat's own
edges where the pack or her spread arms touch it (`coat_outline`), so the coat is the coat's own shape.

The salt rake she carries like a staff is not in her photographs and is not in this file yet.

blender -b --factory-startup -t 2 --python tools/blender/people-rell.py -- --root . [--render DIR]
"""
import argparse
import json
import runpy
import sys
from pathlib import Path

H = 1.78 / (1464 - 72)   # metres for each pixel of her body photographs (crown row 72 to the ground at row 1464)
HEM, COLLAR = 1200, 262
RELL = {
    'out': 'rell.glb', 'base': 'Female', 'height': 1.78,
    'photos': 'night-2/rell-{}.jpg', 'side_file': 'left', 'blue': True,
    # Her arms are 36 degrees out from her sides in the photographs; lowered by this after painting, they rest close
    # to the coat.
    'rest_angle': 32,
    # View: centre column, ground row, crown row.
    'views': {'front': (510, 1464, 72), 'rear': (512, 1464, 72), 'side': (510, 1464, 72)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve
    # where it meets the coat; the wrist is where the hand leaves the cuff. Her legs stand a little apart.
    'joints': {
        'pelvis': (510, 720, .015), 'chest': (510, 490, .01),
        'shoulderL': (400, 326, .022), 'shoulderR': (620, 326, .022),
        'elbowL': (290, 505, .025), 'elbowR': (726, 505, .025),
        'wristL': (145, 672, -.018), 'wristR': (870, 672, -.018),
        'tipL': (78, 772, -.035), 'tipR': (942, 772, -.035),
        'hipL': (452, 720, .015), 'hipR': (568, 720, .015),
        'kneeL': (412, 1075, .01), 'kneeR': (596, 1075, .01),
        'ankleL': (385, 1395, .03), 'ankleR': (606, 1395, .03),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row (the top of the scarf) and chin row.
    'head': {'chin': 241, 'neck_to': COLLAR + 22, 'close': {'front': (516, 189, 905), 'side': (505, 306, 970)}},
    # Her hands on each photograph (left column, top row, right column, bottom row).
    'hands': {'scale': .96, 'curl': 1.25, 'photo': {
        'front': {'L': (50, 655, 160, 792), 'R': (864, 655, 975, 792)},
        'rear': {'L': (864, 655, 975, 792), 'R': (50, 655, 160, 792)},
        'side': (818, 650, 950, 800), 'left': (818, 650, 950, 800)}},
    'shells': [
        {'name': 'coat', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 24, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .65),
         'slits': {'back': 960}, 'caps': {'top': (.82, .015)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 14, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (720, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': HEM + 32, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .006, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The coat's own outline where something else touches it on the photographs, while the coat is measured: row, then
    # its two edges (columns). On the front photograph the pack shows between her arms and her body down to row 600,
    # wider there than on the back photograph, so below the armpits the edges are the back photograph's, mirrored. On
    # the side photograph her arms are spread forward and back across her body and the pack hides her back, so the
    # edges are read off the coat itself: its front edge, and its back where it meets the pack, then sloping out under
    # the sleeve to where the coat's back shows again below her hand at row 720.
    'coat_outline': {
        'front': ((262, 425, 595), (290, 405, 615), (320, 385, 635), (360, 383, 637), (480, 386, 634), (520, 394, 632),
                  (560, 398, 628), (600, 385, 640), (620, 378, 646)),
        'side': ((262, 470, 565), (300, 452, 582), (340, 428, 588), (390, 405, 590), (440, 400, 590), (500, 400, 590),
                 (560, 396, 591), (620, 386, 600), (680, 378, 632), (720, 374, 648)),
    },
    # The pack's own solid: its middle across and its half width (metres), its front and back (metres behind the
    # centre line, from the side photograph), and its top and bottom rows on the photographs.
    'pack': {'across': 0., 'half': .108, 'front': .100, 'back': .245, 'top': 272, 'bottom': 626},
    'tint': (.86, .84, .82), 'atlas': 1024, 'quality': 80, 'max_triangles': 8000, 'max_bytes': 520000,
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/trial'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / RELL['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_rell_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector


def coat_outline(person, spec):
    """While the coat is measured, the front and side photographs' outlines end at the coat's own edges on the rows
    the spec names (edges between named rows are drawn straight). The outlines are given back afterwards."""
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


def add_pack(person, spec):
    """The pack as a solid: rounded box rings from its top to its bottom, closed to a point at each end."""
    top, bottom = person.z(spec['top']), person.z(spec['bottom'])
    middle = np.array((spec['across'], (spec['front'] + spec['back']) / 2, 0.))
    half_depth = (spec['back'] - spec['front']) / 2
    # Height of each ring below the top, and its share of the full section: rounded at both ends.
    ends = ((0., .05), (.004, .62), (.014, .9), (.03, 1.))
    levels = [*ends, *[(d, 1.) for d in np.linspace(.06, top - bottom - .06, 9)], *[(top - bottom - d, s) for d, s in reversed(ends)]]
    rings = np.array([B['section'](middle + (0, 0, top - d), np.array((1., 0, 0)), B['Y'], spec['half'] * s,
                                   half_depth * s, 16, 4.) for d, s in levels])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    obj = B['make_object']('pack', verts, faces, {'chest': np.ones(len(verts))}, uvs)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    person.parts.append({'name': 'pack', 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True, 'side': ''})
    print(f'  pack: {len(rings)} rings, {len(faces) * 2} triangles, {2 * spec["half"]:.2f} m wide, '
          f'{top - bottom:.2f} m tall, {2 * half_depth:.2f} m deep')


def build(key, spec):
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    B['head_builder'].add(person, B['Shot'], B['make_object'], B['wrap'], root)
    B['add_hands'](person, base)
    for shell in spec['shells']:
        kept = coat_outline(person, spec['coat_outline']) if shell['name'] == 'coat' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    add_pack(person, spec['pack'])
    image, caps = B['paint'](person)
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
        B['review'](person, body, rig, Path(args.render))


build('rell', RELL)
