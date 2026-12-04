"""PEOPLE-TRIAL, the head: a way B body wearing the head and hair carved from the person's photographs.

Way B's weakest parts are the ones that never bend: the face is smoother than the photograph and the
hair is a plain shell. The carved body the game draws today has the opposite strength, because its
head and hair are the photographs themselves, in the round. A head turns as one solid piece on the head
joint, so a carved head can stand on a jointed body without a stretched edge anywhere.

This file takes the finished way B body (people-trial-b-crew.py), removes its head and hair, and sets
in their place the part of today's carved body that follows the head joint. The carved head keeps its
own weights, so it turns on the same joint as before. Its picture is cut down to the rows the head
uses. The seam lies under the scarf.

blender -b --factory-startup -t 2 --python tools/blender/people-trial-c-head.py -- --root .
"""
import argparse
import json
import sys
import time
from pathlib import Path

PEOPLE = {
    'cinder': {
        'out': 'cinder-c.glb',
        'body': 'public/assets/models/wasteland/trial/cinder-b.glb',
        'carved': 'public/assets/models/wasteland/crew/cinder.glb', 'level': 'near',
        # A point belongs to a piece when these joints together carry at least this share of it. The carved
        # piece comes down to the base of the neck, inside the scarf; the body gives up only its own head and
        # keeps its neck, which stands inside the carved one.
        'share': .5, 'carved_joints': ('head', 'neck'), 'body_joints': ('head',),
        # How far outside the head's oval, seen from above, a point may stand (1 is on the oval).
        'oval': 1.05,
        'quality': 90, 'max_triangles': 8000, 'max_bytes': 1783380,
    },
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--person', default='cinder')
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/trial'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / row['out']) for row in PEOPLE.values()]}))
    raise SystemExit(0)

import bmesh
import bpy
import numpy as np
from mathutils import Vector

started = time.time()
person = PEOPLE[args.person]
SCRATCH = root / 'art-build/people-trial'


def triangles(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


def joint_share(obj, joints):
    """How much of each point the named joints carry together."""
    wanted = {obj.vertex_groups[name].index for name in joints if name in obj.vertex_groups}
    share = np.zeros(len(obj.data.vertices))
    for vertex in obj.data.vertices:
        for group in vertex.groups:
            if group.group in wanted:
                share[vertex.index] += group.weight
    return share


def keep_points(obj, keep):
    """Remove every point that is not kept, with the faces that used it."""
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    mesh.verts.ensure_lookup_table()
    bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if not keep[v.index]], context='VERTS')
    mesh.to_mesh(obj.data)
    mesh.free()
    obj.data.update()


def height_range(obj):
    zs = [(obj.matrix_world @ v.co).z for v in obj.data.vertices]
    return round(min(zs), 3), round(max(zs), 3)


bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / person['body']))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = next(o for o in bpy.data.objects if o.type == 'MESH')
for stray in [o for o in bpy.data.objects if o not in (rig, body)]:
    bpy.data.objects.remove(stray, do_unlink=True)
body_before = triangles(body)

# The carved body the game draws today. Only its head is kept; its skeleton and movements are the same
# ones the way B body already carries.
objects, actions = set(bpy.data.objects), set(bpy.data.actions)
bpy.ops.import_scene.gltf(filepath=str(root / person['carved']))
fresh = [o for o in bpy.data.objects if o not in objects]
carved = next(o for o in fresh if o.type == 'MESH' and person['level'] in o.name)
world = carved.matrix_world.copy()
carved.parent = rig
carved.matrix_world = world
for modifier in carved.modifiers:
    if modifier.type == 'ARMATURE':
        modifier.object = rig
for obj in fresh:
    if obj is not carved:
        bpy.data.objects.remove(obj, do_unlink=True)
for action in [a for a in bpy.data.actions if a not in actions]:
    bpy.data.actions.remove(action)
bpy.context.view_layer.update()

keep_points(carved, joint_share(carved, person['carved_joints']) >= person['share'])
keep_points(body, joint_share(body, person['body_joints']) < person['share'])
# The carved head follows the head and neck joints and nothing else, so it turns as one piece.
head_groups = {carved.vertex_groups[name].index for name in person['carved_joints'] if name in carved.vertex_groups}
for vertex in carved.data.vertices:
    kept = [(g.group, g.weight) for g in vertex.groups if g.group in head_groups]
    total = sum(weight for _, weight in kept)
    for group in [g.group for g in vertex.groups]:
        carved.vertex_groups[group].remove([vertex.index])
    for group, weight in kept:
        carved.vertex_groups[group].add([vertex.index], weight / total, 'REPLACE')

# A carve cuts the front outline against the side outline, so a head comes out with corners: a point as far
# out as the ear and as far forward as the brow at once. Seen from the front or the side it hides; seen from
# between the two it stands out of the brow as a thin spike (measured on Cinder: one point 114 mm out and
# 148 mm forward at 1.635 m). Seen from above, a head is an oval, so each point of the head is held inside one.
head_only = joint_share(carved, ('head',)) >= person['share']
world = np.array([list(carved.matrix_world @ v.co) for v in carved.data.vertices])
middle = np.array([np.median(world[head_only, 0]), (world[head_only, 1].min() + world[head_only, 1].max()) / 2])
half = np.array([np.ptp(world[head_only, 0]), np.ptp(world[head_only, 1])]) / 2
reach = np.sqrt((((world[:, :2] - middle) / half) ** 2).sum(1))
rounded = 0
for vertex in carved.data.vertices:
    if head_only[vertex.index] and reach[vertex.index] > person['oval']:
        target = world[vertex.index].copy()
        target[:2] = middle + (target[:2] - middle) * person['oval'] / reach[vertex.index]
        vertex.co = carved.matrix_world.inverted() @ Vector(target)
        rounded += 1
carved.data.update()
carved.name = carved.data.name = args.person + '-c head'
body.name = body.data.name = args.person + '-c body'

# The carved body's picture holds the whole person, front, side and back. The head uses a band of rows
# at the top, so only that band goes into the file.
old = carved.data.materials[0]
source = next(n.image for n in old.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and 'color' in n.image.name)
wide, tall = source.size
pixels = np.empty(wide * tall * 4, dtype=np.float32)
source.pixels.foreach_get(pixels)
pixels = pixels.reshape(tall, wide, 4)
layer = carved.data.uv_layers.active
uv = np.empty(len(layer.data) * 2, dtype=np.float32)
layer.data.foreach_get('uv', uv)
uv = uv.reshape(-1, 2)
low = max(0, int(np.floor(uv[:, 1].min() * tall)) - 6)
high = min(tall, int(np.ceil(uv[:, 1].max() * tall)) + 6)
uv[:, 1] = (uv[:, 1] * tall - low) / (high - low)
layer.data.foreach_set('uv', uv.ravel())
band = bpy.data.images.new(args.person + '-c-head', wide, high - low, alpha=False)
band.pixels.foreach_set(np.ascontiguousarray(pixels[low:high]).ravel())
SCRATCH.mkdir(parents=True, exist_ok=True)
band.filepath_raw = str(SCRATCH / (args.person + '-c-head.jpg'))
band.file_format = 'JPEG'
scene = bpy.context.scene
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = person['quality']
band.save_render(band.filepath_raw, scene=scene)
picture = bpy.data.images.load(band.filepath_raw)
picture.name = args.person + '-c-head'
picture.pack()
bpy.data.images.remove(band)

# The carved body's material multiplies the picture by a painted shade kept on the points. The head keeps both.
material = bpy.data.materials.new(args.person + ' carved head')
material.use_nodes = True
nodes, links = material.node_tree.nodes, material.node_tree.links
shader = nodes['Principled BSDF']
shader.inputs['Metallic'].default_value = 0
shader.inputs['Roughness'].default_value = .9
texture = nodes.new('ShaderNodeTexImage')
texture.image = picture
shade = carved.data.color_attributes[0].name if carved.data.color_attributes else None
if shade:
    paint = nodes.new('ShaderNodeVertexColor')
    paint.layer_name = shade
    mix = nodes.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs[0].default_value = 1
    links.new(texture.outputs['Color'], mix.inputs[6])
    links.new(paint.outputs['Color'], mix.inputs[7])
    links.new(mix.outputs[2], shader.inputs['Base Color'])
else:
    links.new(texture.outputs['Color'], shader.inputs['Base Color'])
carved.data.materials.clear()
carved.data.materials.append(material)
for unused in [m for m in bpy.data.materials if not m.users]:
    bpy.data.materials.remove(unused)

count = triangles(body) + triangles(carved)
assert count <= person['max_triangles'], f'{count} triangles'
bpy.ops.object.select_all(action='DESELECT')
for obj in (rig, body, carved):
    obj.select_set(True)
bpy.context.view_layer.objects.active = rig
scene.frame_set(1)
OUT.mkdir(parents=True, exist_ok=True)
target = OUT / person['out']
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                          export_skins=True, export_materials='EXPORT', export_extras=True)
size = target.stat().st_size
print('PEOPLE-TRIAL C', json.dumps({
    'person': args.person, 'file': str(target), 'bytes': size, 'triangles': count,
    'body_triangles': [body_before, triangles(body)], 'head_triangles': triangles(carved), 'rounded_points': rounded,
    'body_height': height_range(body), 'head_height': height_range(carved),
    'picture': [wide, high - low], 'tracks': [t.name for t in rig.animation_data.nla_tracks],
    'seconds': round(time.time() - started, 1)}))
assert size <= person['max_bytes'], f'{size} bytes'
