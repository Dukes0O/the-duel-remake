"""Build the Ash raider buggy from the four studio plates, in metres (+Z forward).

blender -b -t 4 --python-exit-code 1 --python tools/blender/ash-buggy.py [-- --root . --paths-only]
"""
import argparse
import json
import math
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, default=here.parents[1])
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
root = args.root.resolve()
out = root / 'public/assets/models/wasteland/cars/ash-raider-buggy.glb'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(out)]}))
    raise SystemExit(0)

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(here))
from photo_carve import carve_object
from photo_model import Mesh, lathe

bpy.ops.wm.read_factory_settings(use_empty=True)
reference = here / 'references/ash-buggy'
# The 50-pixel grids put tyre centres at 113/743 and the ground at 405.
scale = .0041
def station(px):
    return (442 - px) * scale

def height(py):
    return (405 - py) * scale

def width(px, points, widths):
    return np.interp(px, points, widths)

def sculpture(x, y, z):
    px = 442 - z / scale
    # The front hoop and the seat are separate open pieces. Shut the carve at
    # the footwell bulkhead; side/rear views see wheels ahead of this skin.
    crown = width(px, [64, 160, 360, 417], [.40, .73, 1.03, .405])
    keel = width(px, [64, 180, 300, 417], [.375, .41, .39, .38])
    half = width(px, [64, 160, 360, 417], [.034, .22, .453, .47])
    return (px >= 64) & (px <= 417) & (abs(x) < half) & (y <= crown) & (y >= keel)

table = dict(photos={key: key+'.jpg' for key in ('side','front','rear','top')},
    length=844*scale, width=2.38, height=height(20), forward=1,
    side=dict(start=20, end=864, ground=405),
    front=dict(centre=445, ground=409, top=15), rear=dict(centre=443, ground=423, top=15),
    top=dict(along='x', front=22, rear=822, centre=229, x_scale=.0053),
    keep=sculpture, voxel=.014, target=1800)
body = carve_object('Ash buggy stitched cowl', reference, table)
photos = table['_photos']
side, front, rear, top = (photos[k] for k in ('side','front','rear','top'))
materials = {k: photo.material() for k,photo in photos.items()}
vehicle = bpy.data.objects.new('ash-raider-buggy', None)
bpy.context.collection.objects.link(vehicle)
body.parent = vehicle
parts = Mesh()

def point(x, px, py):
    return Vector((x, height(py), station(px)))

def rod(a, b, radius, sample=(525,44), sides=8):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    basis = axis.cross(Vector((0,1,0)) if abs(axis.y)<.92 else Vector((1,0,0))).normalized()
    u,v = sample
    lathe(parts,'side',a,axis,basis,axis.cross(basis),[(0,radius),((b-a).length,radius)],
          lambda i,d,r,t: side.uv(u+min(13,d*45), v+2*math.cos(t)),sides=sides,
          cap_end=('side',lambda a,f:side.uv(u+3*f*math.cos(a),v+2*f*math.sin(a))))

def loop_rod(points,radius,sample):
    for a,b in zip(points,points[1:]):
        rod(a,b,radius,sample)

# Grid-measured hoop joints, lower rails, front and rear suspension wishbones.
for sign in (-1,1):
    def p(x,px,py):
        return point(sign*x,px,py)
    loop_rod([p(.45,372,177),p(.37,496,54),p(.34,511,48),p(.32,606,36),
              p(.32,617,41),p(.47,675,154),p(.49,625,310),p(.43,310,315)],.031,(528,45))
    loop_rod([p(.46,410,283),p(.47,494,280),p(.46,659,187)],.024,(519,261))
    loop_rod([p(.47,625,310),p(.48,816,268),p(.49,836,142),p(.47,680,143)],.022,(741,141))
    rod(p(.44,302,311),p(.10,74,280),.026,(310,310))
    for axle, hub, track in [(113,305,.95),(743,302,.95)]:
        for fore in (-58,62):
            rod(p(.44,axle+fore,292),p(track,axle,hub+9),.023,(314,314))
            rod(p(.39,axle+fore,245),p(track,axle,hub-16),.020,(314,314))
        a,b=p(.47,axle+42,218),p(.87,axle,hub+8)
        # The upper eye bolts into a triangulated tower; a free shock floating
        # over each front hub showed up immediately in the three-quarter view.
        rod(p(.38,axle+115,304),a,.031,(320,313))
        rod(p(.26,axle+8,294),a,.027,(320,313))
        for lower in (-58,62):
            rod(p(.44,axle+lower,292),p(.26,axle+8,294),.032,(320,313))
        rod(a,b,.026,(223,258))
        direction=(b-a).normalized()
        lateral=direction.cross(Vector((0,0,1))).normalized()
        cross=direction.cross(lateral)
        spring=[a+(b-a)*k/64+.041*(lateral*math.cos(k*math.pi/4)+cross*math.sin(k*math.pi/4)) for k in range(65)]
        loop_rod(spring,.009,(209,249))
for px,py,w in [(606,36,.32),(496,54,.37),(410,283,.46),(625,310,.49),(690,143,.48),(835,142,.49)]:
    rod(point(-w,px,py),point(w,px,py),.026,(531,45))

# Seat and floor use their photographed upper surfaces. Curl both sides of
# the upholstery over its padded bolsters and turn the seat back at the seam.
seat_rows=[(433,272,0.21,435),(452,259,.29,452),(507,251,.31,478),
           (539,245,.32,489),(564,225,.315,510),(588,189,.295,542),
           (610,154,.27,572),(626,134,.23,593),(642,136,.20,601)]
rows=[]
for px,py,w,u in seat_rows:
    rows.append([(point(f*w,px,py-11*abs(f)**3),top.uv(u,228-61*f)) for f in (-1,-.76,-.45,0,.45,.76,1)])
for low,high in zip(rows,rows[1:]):
    for j in range(len(low)-1):
        points=[low[j],low[j+1],high[j+1],high[j]]
        parts.face([p for p,uv in points],[uv for p,uv in points],'top',out=(0,1,.5),smooth=True)
    for j in (0,-1):
        a,b=low[j][0],high[j][0]
        rod(a,b,.021,(603,181))
for low, high in zip(rows,rows[1:]):
    for j in (0,-1):
        a,ua=low[j]; b,ub=high[j]
        offset=Vector((0,-.051,-.026))
        parts.face((a,b,b+offset,a+offset),(side.uv(582,200),side.uv(596,177),side.uv(604,181),side.uv(591,210)),'side')
    # Back of the padded shell. It is visible past the engine from behind.
    for j in range(len(low)-1):
        pts=[low[j],high[j],high[j+1],low[j+1]]
        parts.face([p+Vector((0,-.051,-.026)) for p,_ in pts],
                   [uv for _,uv in pts],'top',out=(0,-1,-.5),smooth=True)
for axle in (113,743):
    rod(point(-.46,axle+30,290),point(.46,axle+30,290),.032,(320,313))
for x in (-.22,.22):
    rod(point(x,456,278),point(x,456,315),.03,(320,313))
    rod(point(x,554,266),point(x,571,315),.03,(320,313))
for x in (-.33,-.19,0,.19,.33):
    rod(point(x,282,318),point(x,655,315),.038,(365,319))

# Exposed engine with cooling fins read from the rear, between the rack posts.
def drum(mesh,key,centre,axis,e1,e2,profile,rect,rings=32):
    photo=photos[key]; x0,y0,x1,y1=rect
    face=lambda a,f: photo.uv((x0+x1)/2+(x1-x0)*.48*f*math.cos(a),(y0+y1)/2-(y1-y0)*.48*f*math.sin(a))
    lathe(mesh,key,centre,axis,e1,e2,profile,
          lambda i,d,r,t: face(t,.65+.30*i/max(1,len(profile)-1)),rings,
          (key,face),(key,face))
for sign in [-1,1]:
    drum(parts,'rear',point(sign*.09,750,209),(sign,0,0),(0,1,0),(0,0,1),
         [(0,.145),(.09,.18)]+[(.10+i*.019,.16 if i%2 else .184) for i in range(16)],
         (374,193,433,251),24)
drum(parts,'rear',point(0,762,210),(0,0,-1),(1,0,0),(0,1,0),
     [(-.21,.16),(-.12,.202),(.10,.19),(.20,.13)],(397,195,491,283))
rod(point(-.32,734,246),point(.34,819,220),.054,(777,222))
rod(point(.34,819,220),point(.34,862,217),.052,(778,222))

# Coals are the photographed top of the shallow brazier. Its walls retain the
# heat-blue lip and sooty base visible on the side plate.
pot_centre=point(0,765,137)
pot_profile=[(0,.22),(.035,.24),(.119,.277),(.148,.295),(.158,.292),(.145,.27)]
def brazier_wall(i,d,r,a):
    return side.uv(767+min(1,max(-1,math.cos(a)))*50,134-d/scale)
def coals(a,f):
    return top.uv(759+57*f*math.cos(a),222+56*f*math.sin(a))
lathe(parts,'side',pot_centre,(0,1,0),(1,0,0),(0,0,-1),pot_profile,brazier_wall,48,
      cap_end=('top',coals))
# The three-spoke steering wheel is bolted to a raked column.
centre=point(0,447,177)
axis=Vector((0,.42,-.91)).normalized()
horizontal=Vector((1,0,0)); vertical=axis.cross(horizontal)
ring=[centre+.159*(horizontal*math.cos(i*math.tau/36)+vertical*math.sin(i*math.tau/36)) for i in range(37)]
loop_rod(ring,.016,(443,172))
for i in (0,12,24):
    rod(centre,ring[i],.010,(443,172))
rod(point(0,350,219),centre,.023,(443,172))
parts.finish('Ash frame, suspension, upholstery and brazier',materials).parent=vehicle

for axle,cy,radius,width_m,end_key,end_cx in [(113,305,.404,.39,'front',207),(743,302,.423,.44,'rear',214)]:
    for sign in (-1,1):
        wheel=Mesh()
        sidewall=lambda a,f:side.uv(axle+radius/scale*.94*f*math.cos(a),cy-radius/scale*.94*f*math.sin(a))
        profile=[(-.5*width_m,.82*radius),(-.46*width_m,.95*radius),(-.34*width_m,radius),
                 (.34*width_m,radius),(.46*width_m,.95*radius),(.50*width_m,.82*radius)]
        tread=lambda i,d,r,a:photos[end_key].uv(end_cx+d/width_m*57,260+77*(1-math.cos(a*3))*.5)
        lathe(wheel,end_key,(sign*.95,radius,station(axle)),(1,0,0),(0,0,1),(0,1,0),profile,
              tread,40,('side',sidewall),('side',sidewall))
        label=('front' if axle==113 else 'rear')+'-'+('left' if sign==1 else 'right')
        wheel.finish('ash wheel '+label,materials).parent=vehicle

out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
    export_materials='EXPORT', export_image_format='JPEG',export_image_quality=88)
print('Ash buggy exported',out.stat().st_size,'bytes')
