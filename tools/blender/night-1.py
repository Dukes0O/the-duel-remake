"""Night 1 oven and Clinker's cloth coat, from the built-in image tool, 30 November 2026.

Prompts: one squat weathered brick bread oven, front/right/rear/top on pale grey,
with a hollow arched mouth, stone sill and rear chimney; no fire or food.
One lean middle-aged stoker, ash-grey knee-length canvas coat, gloves and boots,
front/right/rear/left on pale grey; no armour, weapon or pack. Same subject per set.
The JPEGs in tools/blender/references/night-1 are the cropped source photographs.

blender -b -t 2 --python tools/blender/night-1.py -- --root .
"""
import argparse
import json
import sys
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
root = args.root.resolve()
if args.paths_only:
    folder = root / 'public/assets/models/wasteland/night-1'
    print(json.dumps({'blend': [], 'glb': [str(folder / 'oven.glb'), str(folder / 'clinker.glb')]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
from photo_carve import edge_seeds
from photo_model import Photo
from hull_model import View, occupancy, largest_part, carve_hull

folder = root / 'public/assets/models/wasteland/night-1'
textures = root / 'tools/blender/references/night-1'
bpy.ops.wm.read_factory_settings(use_empty=True)

# Grid measurements on the 652 x 595 crops. The opening is removed in depth,
# not just painted black: the fire and pie stand inside the model's real mouth.
def oven_keep(x, y, z):
    mouth = (np.abs(x) < .34) & (y > .59) & (y < 1.04 + .12 * np.sqrt(np.clip(1 - (x / .34) ** 2, 0, 1))) & (z < .20)
    chimney = (np.abs(x) < .10) & (np.abs(z - .56) < .11) & (y > 1.62)
    return ~(mouth | chimney)

# This top photograph faces down the page. Its projection must therefore
# subtract distance from row 544; photo_carve's vehicle top runs the other way.
oven_views = []
oven_maps = {
    'side': (lambda x, y, z: (82 + (z + .825) / (1.65 / 438), 575 - y / (1.65 / 438)), (-1, 0, 0)),
    'front': (lambda x, y, z: (325 - x / (2.1 / 554), 575 - y / (2.1 / 554)), (0, 0, -1)),
    'rear': (lambda x, y, z: (325 + x / (2.1 / 554), 575 - y / (2.1 / 554)), (0, 0, 1)),
    'top': (lambda x, y, z: (325 - x / (1.5 / 370), 544 - (z + .825) / (1.65 / 498)), (0, 1, 0)),
}
for name, (project, normal) in oven_maps.items():
    photo = Photo(textures / f'oven-{name}.jpg')
    view = View(name, photo, edge_seeds(photo), project, normal, None)
    if name != 'top':
        view.mask[575:, :] = False
    photo.bleed(view.mask)
    oven_views.append(view)
side, front, rear, top = oven_views
right = View('side', side.photo, [(8, 8)], oven_maps['side'][0], (1, 0, 0), None)
right.mask = side.mask
solid, xs, ys, zs = occupancy(((-.78, .78), (0, 2.13), (-.86, .86)), .016,
    [side.covers, top.covers, lambda x, y, z: front.covers(x, y, z) | rear.covers(x, y, z)], oven_keep)
oven = carve_hull('Dot brick oven', [*oven_views, right],
    {view.name: view.photo.material() for view in oven_views}, largest_part(solid), xs, ys, zs, .016, 5500)
# A wrong photo axis can still export a valid GLB containing a tiny fragment.
assert max(v.co.z for v in oven.data.vertices) - min(v.co.z for v in oven.data.vertices) > 1.9
bpy.ops.object.select_all(action='DESELECT')
oven.select_set(True)
bpy.context.view_layer.objects.active = oven
bpy.ops.export_scene.gltf(filepath=str(folder / 'oven.glb'), use_selection=True,
    export_format='GLB', export_yup=True, export_animations=False,
    export_image_format='JPEG', export_image_quality=90)

# The coat is carved from the front, back and two profiles. The front's air
# between sleeves and coat, and the split below the hem, must remain air.
bpy.ops.wm.read_factory_settings(use_empty=True)
height = 1.83
measures = {'front': (319, 613, 13), 'rear': (319, 625, 15),
            'side': (264, 614, 13), 'left': (263, 625, 15)}
views = []
for name, (centre, ground, crown) in measures.items():
    photo = Photo(textures / ('clinker-' + name + '.jpg'))
    scale = height / (ground - crown)
    def pick(x, y, z, name=name, centre=centre, ground=ground, scale=scale):
        across = x if name == 'front' else -x if name == 'rear' else -z if name == 'side' else z
        return centre + across / scale, ground - y / scale
    def trim(mask, ground=ground):
        mask[ground:, :] = False
        return mask
    normal = {'front': (0, 0, 1), 'rear': (0, 0, -1), 'side': (1, 0, 0), 'left': (-1, 0, 0)}[name]
    seeds = [(8, 8), (580, 8), (8, 630), (580, 630)]
    # The floor shadow seals the pale gap between the boots away from the
    # image border. Seed that air explicitly so it cannot become a white web.
    if name in ('front', 'rear'):
        seeds.append((319, 510))
    views.append(View(name, photo, seeds, pick, normal, trim, tolerance=36))

solid, xs, ys, zs = occupancy(((-.45, .45), (0, height + .02), (-.27, .30)), .012,
    [views[0].covers, views[1].covers, lambda x, y, z: views[2].covers(x, y, z) | views[3].covers(x, y, z)])
for view in views:
    view.photo.bleed(view.mask)
body = carve_hull('skin-clinker', views, {v.name: v.photo.material(.94) for v in views},
    largest_part(solid), xs, ys, zs, .012, 6500)

# Transfer the shipped cloth rig's weights in its bind pose. The donor is a
# coat, so the hem follows thighs rather than inheriting a rigid chest plate.
bpy.ops.import_scene.gltf(filepath=str(root / 'public/assets/models/wasteland/town/story-walkers.glb'))
donor = bpy.data.objects['skin-rell']
rig = next(mod.object for mod in donor.modifiers if mod.type == 'ARMATURE')
rig.animation_data_clear()
for bone in rig.pose.bones:
    bone.matrix_basis.identity()
bpy.context.view_layer.update()
tree = KDTree(len(donor.data.vertices))
for vertex in donor.data.vertices:
    tree.insert(donor.matrix_world @ vertex.co, vertex.index)
tree.balance()
groups = {g.index: body.vertex_groups.new(name=g.name) for g in donor.vertex_groups}
for vertex in body.data.vertices:
    neighbours = tree.find_n(body.matrix_world @ vertex.co, 3)
    total = sum(1 / max(distance, .008) ** 2 for _, _, distance in neighbours)
    weights = {}
    for _, index, distance in neighbours:
        share = 1 / max(distance, .008) ** 2 / total
        for group in donor.data.vertices[index].groups:
            weights[group.group] = weights.get(group.group, 0) + group.weight * share
    for index, weight in sorted(weights.items(), key=lambda pair: -pair[1])[:4]:
        groups[index].add([vertex.index], weight, 'REPLACE')
body.parent = rig
body.matrix_parent_inverse = rig.matrix_world.inverted()
body.modifiers.new('Clinker cloth rig', 'ARMATURE').object = rig
bpy.ops.object.select_all(action='DESELECT')
for obj in (body, rig):
    obj.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(filepath=str(folder / 'clinker.glb'), use_selection=True,
    export_format='GLB', export_yup=True, export_animations=False,
    export_image_format='JPEG', export_image_quality=90)
print('Night 1: exported oven and skinned Clinker.')
