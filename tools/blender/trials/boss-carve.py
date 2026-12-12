"""CAR-METHOD-TRIAL, carve arm: the Boss 429 carved from its generated pictures with carve_object.

    python tools/blender/trials/boss-carve-prep.py <work>
    python tools/blender/trials/boss-fit-quarter.py <work>/quarter-camera.json
    blender -b --python-exit-code 1 --python tools/blender/trials/boss-carve.py -- --root . --work <work> --out <glb>
    blender -b --python tools/blender/trials/car-trial-scene.py -- --out <dir> --car carve=<glb> [--close | --ortho]

A trial recipe (CAR-METHOD-TRIAL, 11 December 2026), not a game generator: nothing it writes goes into public/.

Game metres, +Y up, +Z forward, +X the driver's left; the origin on the ground at the middle of the length. The body
is one carved solid wearing the photos; the wheels and the four headlamps are their own pieces (tools/blender/bully.py
is the example followed).
"""
import argparse
import json
import math
import sys
from pathlib import Path

argv = sys.argv[sys.argv.index('--') + 1:]
parser = argparse.ArgumentParser()
parser.add_argument('--root', required=True)
parser.add_argument('--work', required=True)
parser.add_argument('--out', required=True)
parser.add_argument('--voxel', type=float, default=.012)
parser.add_argument('--target', type=int, default=32000)
args = parser.parse_args(argv)
sys.path.insert(0, str(Path(args.root).resolve() / 'tools/blender'))

import bpy
from mathutils import Vector
from photo_model import Mesh as PhotoMesh
from hull_model import headlamp, tyre
import numpy as np
import photo_carve
from photo_carve import carve_object, edge_seeds
from photo_model import Photo
from hull_model import View

# The bonnet and windscreen lean forward, and the front photo shows the scoop standing in front of the glass, so above
# the nose (0.80 m) faces wear the overhead photo unless they face forward squarely. carve_object offers favour only
# by length, so its views are given this one on their way to carve_hull. Views: left, right, front, rear, top.
_carve_hull = photo_carve.carve_hull


def front_favour(point):
    x, y, z = point
    if y > .80:
        # Behind the bonnet's lip the front photo shows the scoop at the windscreen's base: it must not paint there.
        return .45 if z > 2.25 else 0

    # The nose's corners turn away from the front photo, which would stretch its lamp surrounds across them as streaks.
    if abs(x) > .66:
        return .55
    return 1


# The nose's corners are seen edge on by all four straight photos, and whichever paints them stretches it into
# streaks. The front three-quarter picture sees the driver's side corner squarely. Its camera is fitted from points on
# the front (boss-fit-quarter.py writes quarter-camera.json); the other corner wears it mirrored. It paints the corners only.
QUARTER = json.loads((Path(args.work).resolve() / 'quarter-camera.json').read_text(encoding='utf-8'))
Q = np.array(QUARTER['P'])


def quarter_view(sign):
    def pick(x, y, z):
        h = Q @ np.vstack([sign * np.asarray(x, float), np.asarray(y, float), np.asarray(z, float), np.ones(np.shape(x))])
        return h[0] / h[2], h[1] / h[2]
    photo = Photo(Path(args.work).resolve() / 'boss-quarter.png')
    view = View('quarter', photo, edge_seeds(photo), pick, (sign * .57, .05, .82))

    def favour(point):
        x, y, z = point
        return 2.2 if sign * x > .55 and z > 1.85 and .12 < y < .9 else 0
    view.favour = favour
    return view


def carve_hull(name, views, materials, *rest, **kw):
    views[2].favour = front_favour
    quarters = [quarter_view(1), quarter_view(-1)]
    materials = dict(materials, quarter=quarters[0].photo.material())
    return _carve_hull(name, views + quarters, materials, *rest, **kw)


photo_carve.carve_hull = carve_hull

bpy.ops.wm.read_factory_settings(use_empty=True)
work = Path(args.work).resolve()
m = json.loads((work / 'measure.json').read_text(encoding='utf-8'))
LENGTH, WIDTH, HEIGHT, WHEELBASE = m['length'], m['width'], m['height'], m['wheelbase']
s, f, r, t = m['side'], m['front'], m['rear'], m['top']
K = s['k']                                   # side pixels per metre
WHEEL_R = .31                                # F60-15 tyre: 0.62 m across
TRACK = 1.486
HALF_TYRE = .10
TYRE_X = TRACK / 2
TYRE_IN = TYRE_X - HALF_TYRE
AXLE = {'front': WHEELBASE / 2, 'rear': -WHEELBASE / 2}
FRONT_S = HEIGHT / (f['ground'] - f['top'])


def blender(point):
    return (point[0], -point[2], point[1])


table = {
    'photos': {'side': 'boss-side.png', 'front': 'boss-front.png', 'rear': 'boss-rear.png', 'top': 'boss-top.png'},
    'length': LENGTH, 'width': WIDTH, 'height': HEIGHT,
    'side': {'start': s['start'], 'end': s['end'], 'ground': s['ground']},
    'front': {'centre': f['centre'], 'ground': f['ground'], 'top': f['top']},
    'rear': {'centre': r['centre'], 'ground': r['ground'], 'top': r['top']},
    'top': {'front': t['front'], 'rear': t['rear'], 'centre': t['centre'], 'x_scale': t['x_scale']},
    'cut': {'side': [tuple(c) for c in s['cut']], 'front': [tuple(c) for c in f['cut']], 'rear': [tuple(c) for c in r['cut']]},
    'wheels': [(AXLE['front'], WHEEL_R, TYRE_IN), (AXLE['rear'], WHEEL_R, TYRE_IN)],
    'underside': .13,
    # Each end photo shapes its own half.
    'ends_split': 0,
    'forward': 1, 'side_front_on_left': True,
    'grey': 26, 'tolerance': 40, 'bleed_tolerance': 48,
    'mask_dir': str(work / 'masks'), 'voxel': args.voxel, 'target': args.target,
}
vehicle = bpy.data.objects.new('boss carve', None)
bpy.context.collection.objects.link(vehicle)
body = carve_object('boss body', work, table)
body.parent = vehicle
# The carve's surface keeps faint steps of its grain, which read as bands along the doors. A volume-keeping smooth
# settles them; the faces keep the photo coordinates they were given.
settle = body.modifiers.new('settle the grain', 'LAPLACIANSMOOTH')
settle.lambda_factor, settle.iterations, settle.use_volume_preserve = 1.0, 14, True
graph = bpy.context.evaluated_depsgraph_get()
settled = bpy.data.meshes.new_from_object(body.evaluated_get(graph))
body.modifiers.clear()
body.data = settled
photos = table['_photos']
materials = {key: photo.material() for key, photo in photos.items()}

# Wheels: faces wear the side photo's wheel, the tread the front photo's left tyre.
for axle, (px, py) in zip(('front', 'rear'), s['hubs']):
    for hand, sign in (('left', 1), ('right', -1)):
        wheel = PhotoMesh()
        tyre(wheel, 'side', photos['side'], px, py, s['wheel_px'], WHEEL_R, HALF_TYRE, 'front', photos['front'],
             f['tread'][0], f['tread'][1], f['tread'][2], f['tread'][3], sides=36)
        obj = wheel.finish(f'boss wheel {axle}-{hand}', {'side': materials['side'], 'front': materials['front']})
        obj.parent = vehicle
        obj.location = blender((sign * TYRE_X, WHEEL_R, AXLE[axle]))

# Headlamps: each sits on the carved nose where a ray from ahead meets it.
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()
for index, (px, py) in enumerate(f['lamps']):
    x = (px - f['centre']) * FRONT_S
    y = (f['ground'] - py) * FRONT_S
    hit, location, normal, _ = body.ray_cast(Vector(blender((x, y, 5))) - body.matrix_world.translation, Vector((0, 1, 0)))
    z = (-location.y if hit else LENGTH / 2 - .1) - .015
    lamp = PhotoMesh()
    headlamp(lamp, 'front', 'bulb', photos['front'], px, py, f['lamp_px'], f['lamp_px'] * FRONT_S, depth=.05, forward=1)
    obj = lamp.finish(f'boss headlamp {index}', {'front': materials['front'], 'bulb': materials['front']})
    obj.parent = vehicle
    obj.location = blender((x, y, z))
    print('lamp', index, round(x, 3), round(y, 3), round(z, 3), 'hit' if hit else 'miss')

for image in bpy.data.images:
    if image.size[0] and not image.packed_file:
        image.pack()
for obj in bpy.data.objects:
    obj.select_set(obj is vehicle or obj.parent is vehicle)
bpy.context.view_layer.objects.active = vehicle
out = Path(args.out).resolve(); out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_apply=True,
                          export_materials='EXPORT', export_extras=True, use_selection=True,
                          export_image_format='JPEG', export_image_quality=86)
corners = [obj.matrix_world @ v.co for obj in vehicle.children if obj.type == 'MESH' for v in obj.data.vertices]
print('size', [round(max(c[i] for c in corners) - min(c[i] for c in corners), 3) for i in range(3)],
      'triangles', sum(len(o.data.polygons) for o in vehicle.children if o.type == 'MESH'))
