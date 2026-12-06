"""Wim, six, on the female base body fitted to the six-year-old's row of the child's table (PEOPLE-REBUILD-NIGHT-2).

This first round builds her plain body only: no clothes, no carved head and no picture, one even grey. Her
photographs come later, and then her clothes, head and surface follow the story builder (`people-story.py`).
The same run writes a plain grown woman on the same base and rig, for scale on the camera stand.

Her two new movements are kept in the file as clips, written in the game's own way of turning a story person's
joints (`poseBone` in src/world/story-people-view.js: angles about the standing figure's own axes, the child joint
turned first and carried by its parent): `led-by-hand` (walking, her hand raised into an adult's at her right) and
`point` (one arm up and out ahead). Rest, turn, walk and talk are the game's own and need nothing in the file.

blender -b --factory-startup -t 2 --python tools/blender/people-wim.py -- --root . [--only wim] [--render DIR]
"""
import argparse
import json
import math
import os
import sys
from pathlib import Path

PEOPLE = {
    'wim': {'out': 'wim.glb', 'base': 'Female', 'age': '6', 'height': 1.16, 'triangles': 7200, 'clips': True},
    # The plain grown woman, at Auntie Solder's height, beside whom the stand shows Wim.
    'base-woman': {'out': 'base-woman.glb', 'base': 'Female', 'age': None, 'height': 1.70, 'triangles': 7200,
                   'clips': False},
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
    print(json.dumps({'blend': [], 'glb': [str(OUT / row['out']) for row in PEOPLE.values()]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

import bpy
import numpy as np
from mathutils import Matrix, Vector
import child_proportions as table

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
    a['upper_arm.R'] = (-.30 + bob, 0, .93)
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
    a = {'upper_arm.L': (0, 0, .055), 'upper_arm.R': (-1.72 * up + hold, 0, .14 * up - .055 * (1 - up)),
         'forearm.R': (-.05 * up - .09 * (1 - up), 0, 0), 'forearm.L': (-.09, 0, 0),
         'hand.R': (.10 * up, 0, 0), 'chest': (.03 * up, -.12 * up, 0), 'neck': (-.04 * up, .06 * up, 0),
         'head': (-.10 * up, .08 * up, 0), 'thigh.L': (-.03 * up, 0, 0), 'thigh.R': (.02 * up, 0, 0)}
    return a


CLIPS = {'led-by-hand': (led_by_hand, 1.16 * .86 / 1.08), 'point': (point, 2.0)}


# ---------------------------------------------------------------------------

def make_body(key, fit, spec):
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


def make_rig(key, fit, body):
    data = bpy.data.armatures.new(key + ' rig')
    rig = bpy.data.objects.new(key + ' rig', data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, parent, head, tail in table.STORY_RIG:
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = Vector(fit.joints[head]), Vector(fit.joints[tail])
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in data.bones]
    assert not missing, f'weights for joints the game does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig
    return rig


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


def build(key, spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = table.Base(spec['base'], LIBRARY, CACHE)
    row = table.AGES[spec['age']] if spec['age'] else None
    fit = table.Fit(base, row, spec['height']).adjust()
    body = make_body(key, fit, spec)
    rig = make_rig(key, fit, body)
    if spec['clips']:
        add_clips(rig, body)
        set_pose(rig, led_by_hand(0))
        bpy.context.view_layer.update()
        wrist = rig.matrix_world @ rig.pose.bones['hand.R'].head
        evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        floor = min((evaluated.matrix_world @ v.co).z for v in evaluated.data.vertices)
        print('LED HAND wrist height %.3f, out %.3f, ahead %.3f' % (wrist.z - floor, wrist.x, -wrist.y))
        set_pose(rig, {})
    body.data.calc_loop_triangles()
    count = len(body.data.loop_triangles)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=spec['clips'], export_skins=True)
    report = {'person': key, 'triangles': count, 'bytes': target.stat().st_size, 'measured': fit.measures,
              'corrections': {k: round(v, 4) for k, v in fit.corrections.items()}}
    if row:
        report['table'] = table.table_line(row, spec['height'], fit.measures)
    print('MEASURED ' + json.dumps(report))
    if args.render:
        review(key, body, rig, Path(args.render))


def review(key, body, rig, folder):
    """Plain pictures from the front, side and back, before the game's camera stand."""
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'MATERIAL'
    scene.render.resolution_x, scene.render.resolution_y = 300, 520
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 1.95 if key != 'wim' else 1.36
    poses = {'stand': {}, 'walk': walk_angles(math.pi / 2), 'led': led_by_hand(.25), 'point': point(.5)}
    for pose_name, angles in poses.items():
        set_pose(rig, angles)
        bpy.context.view_layer.update()
        for angle in (0, 90, 180):
            a = math.radians(angle)
            camera.location = (5 * math.sin(a), -5 * math.cos(a), .9 if key != 'wim' else .62)
            camera.rotation_euler = (math.pi / 2, 0, a)
            scene.render.filepath = str(folder / f'{key}-{pose_name}-{angle}.png')
            bpy.ops.render.render(write_still=True)
    set_pose(rig, {})


for key, row in PEOPLE.items():
    if not args.only or key in args.only.split(','):
        build(key, row)
