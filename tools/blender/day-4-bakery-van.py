"""Carve Dot's step van from the five measured studio views in references/day-4.

Run Blender in background with --python tools/blender/day-4-bakery-van.py [-- --root . --paths-only].
The serving side is -X, the nose -Z. All dimensions below are metres.

Reference brief (built-in image generator): one full 1950s step van on pale
grey in diffuse light, nose left, worn cream enamel, ochre skirt, riveted
alloy roof, steel hubs and DOT'S BAKERY above a closed serving shutter.
From that side photograph request four separate orthographic views: the split
windscreen and grille head on, double rear doors, overhead with nose left,
and the unlettered driver's side with nose right. No people or registration
marks. The checked-in JPEGs are the measured sources for this recipe.
"""
import argparse
import json
import sys
from pathlib import Path

tools = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, default=tools.parents[1])
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
root = args.root.resolve()
out = root / 'public/assets/models/wasteland/day-4/bakery-van.glb'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(out)]}))
    raise SystemExit(0)

import bpy
import numpy as np

sys.path.insert(0, str(tools))
from hull_model import View, occupancy, carve_hull, wheel_well, tyre
from photo_model import Mesh, Photo, slab

bpy.ops.wm.read_factory_settings(use_empty=True)
photos = {key: Photo(tools / 'references' / 'day-4' / f'bakery-{key}.jpg')
          for key in ('side', 'driver', 'front', 'rear', 'top')}
length, height, half_width = 5.05, 2.85, 1.02
scale = length / 750


def side_z(px):
    return -length / 2 + (px - 8) * scale


def side_y(py):
    return (474 - py) * scale


def serving(x, y, z):
    return 8 + (z + length / 2) / scale, 474 - y / scale


def end_view(centre, half_span, ground, crown, sign):
    return lambda x, y, z: (centre + sign * x * half_span / half_width,
                            ground - y * (ground - crown) / height)


# The aluminium and the grey studio have the same value. Trace their shared
# edge explicitly. Tires have their own turned meshes below the wheel arches.
class TracedView(View):
    def __init__(self, key, normal, pick, outline):
        self.name, self.normal, self.photo = key, np.array(normal), photos[key]
        self.pick, self.favour = pick, None
        yy, xx = np.indices((self.photo.h, self.photo.w))
        mask = np.zeros(xx.shape, dtype=bool)
        for (a, b), (c, d) in zip(outline, outline[1:] + outline[:1]):
            if b != d:
                mask ^= ((yy > b) != (yy > d)) & (xx < a + (yy - b) * (c - a) / (d - b))
        self.mask = mask


side = TracedView('side', (-1, 0, 0), serving, [
    (8,380),(30,374),(34,286),(42,259),(65,237),(100,224),(140,113),(146,85),
    (157,67),(178,55),(204,51),(687,53),(709,61),(726,76),(735,90),(735,375),
    (756,383),(757,404),(717,411),(48,411),(9,403)])
driver = TracedView('driver', (1, 0, 0),
    lambda x,y,z: (760 - (z + length/2)/scale, 474 - y/scale),
    [(10,378),(34,373),(36,89),(44,68),(68,55),(91,52),(568,52),(603,65),
     (625,89),(635,118),(673,224),(708,237),(733,265),(742,292),(741,372),
     (758,380),(758,408),(11,410)])
front = TracedView('front', (0,0,-1), end_view(384,239,728,28,-1),
    [(144,604),(145,562),(150,554),(147,354),(154,296),(160,145),(164,93),
     (182,67),(209,45),(246,34),(338,28),(430,28),(532,36),(566,52),(590,78),
     (604,111),(608,148),(615,300),(619,354),(618,561),(622,567),(622,604)])
rear = TracedView('rear', (0,0,1), end_view(384,204,486,16,1),
    [(180,413),(180,385),(186,379),(187,100),(191,55),(205,33),(225,21),
     (258,16),(522,16),(546,21),(565,35),(577,56),(581,111),(582,383),
     (588,388),(588,414)])
top = TracedView('top', (0,1,0),
    lambda x,y,z: (29 + (z + length/2)*711/length, 192 - x*114/half_width),
    [(28,140),(31,112),(44,96),(64,92),(81,99),(146,92),(175,83),(194,78),
     (676,78),(701,85),(722,92),(736,109),(741,146),(741,249),(734,280),
     (716,296),(700,297),(679,305),(192,306),(168,297),(146,292),(73,286),
     (63,295),(44,289),(32,274),(28,247)])
views = [side, driver, front, rear, top]
front.favour = lambda p: 1.7 if p[2] < side_z(167) else 1
wheels = [(side_z(px), 67*scale, .73) for px in (128, 590)]
z_lo, z_hi = side_z(376), side_z(632)
y_lo, y_hi = side_y(255), side_y(155)
arch = wheel_well(wheels)


def keep(x, y, z):
    shell = np.where(z < -.75, front.covers(x,y,z), rear.covers(x,y,z))
    for axle, radius, inner in wheels:
        shell &= ~((np.abs(x) > inner) & ((z-axle)**2 + (y-radius)**2 < (radius+.038)**2))
    opening = (x < -.53) & (z > z_lo) & (z < z_hi) & (y > y_lo) & (y < y_hi)
    return shell & ~opening


def inner_metal(p, n):
    x, y, z = p
    inside = x < -.48 and z_lo-.03 < z < z_hi+.03 and y_lo-.03 < y < y_hi+.03 and x > -.95
    return inside or arch(p,n)


grain = .028
solid, xs, ys, zs = occupancy(((-1.08,1.08),(.37,height+.04),(-2.56,2.56)),grain,
                              [side.covers,top.covers],keep)
materials = {v.name: v.photo.material() for v in views}
body = carve_hull('Riveted step van',views,materials,solid,xs,ys,zs,grain,3200,dark=inner_metal)

# The lid wears the exact shutter and hinge from the serving-side photograph.
hatch = Mesh()
shutter = [[(370,150),(639,150),(639,262),(370,262)]]
def lifted(px, py, d):
    t = (py-150)/112
    return (-1.027-t*.71,side_y(150)-t*.16+d,side_z(px))
slab(hatch,'side',photos['side'],shutter,lifted,0,.025)
counter = [[(369,260),(637,260),(637,266),(369,266)]]
slab(hatch,'side',photos['side'],counter,
     lambda px,py,d: (-1.02-(py-260)*.043,side_y(260)+d,side_z(px)),0,.035)
hatch.finish('Serving shutter and folding counter',{'side': materials['side']})

for i, (axle,radius,_) in enumerate(wheels):
    for sign in (-1,1):
        wheel = Mesh()
        tyre(wheel,'side',photos['side'],(128,590)[i],406,66,radius,.112,
             'front',photos['front'],(193 if sign == 1 else 577),24,625,715)
        part = wheel.finish('Steel hub and worn tire',{'side':materials['side'],'front':materials['front']})
        part.location = (sign*.897,-axle,radius)

# Join static pieces sharing materials so each photograph draws once.
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = 'Dot bakery van'
out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_image_format='JPEG',
                          export_jpeg_quality=85,export_yup=True,export_animations=False)
