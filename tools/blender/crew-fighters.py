"""Reproducible GFX-01 crew, projected from the approved three-view references.

blender -b --python tools/blender/crew-fighters.py -- --root REPO [--crew rook]
The original references are unchanged. Atlas processing was authorized by Kyle.
Blender Z up/-Y forward becomes glTF Y up/+Z forward exactly once at export.
"""
import argparse
import hashlib
import json
import math
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evidence_date import evidence_date  # the one evidence day, shared with tools/evidence-date.mjs

parser = argparse.ArgumentParser()
parser.add_argument('--root', required=True)
parser.add_argument('--crew', default='all')
parser.add_argument('--round', type=int, default=1)
parser.add_argument('--skip-renders', action='store_true')
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
root = Path(args.root).resolve()
out = root / 'public/assets/models/wasteland/crew'
blend_dir = root / 'art-build/crew'
crew_names = ('rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk')
selected_names = [name for name in crew_names if args.crew in ('all', name)]
def glb_path(name):
    return out / f'{name}.glb'
def blend_path(name):
    return blend_dir / f'{name}.blend'
def texture_path(name, label):
    return blend_dir / f'{name}-{label}.png'
shots = Path(os.environ.get('DUEL_EVIDENCE_DIR') or root / '.evidence' / evidence_date() / 'crew' / f'round-{args.round}')
if not shots.is_absolute():
    shots = root / shots
if args.paths_only:
    print(json.dumps({'blend': [str(blend_path(name)) for name in selected_names],
                      'glb': [str(glb_path(name)) for name in selected_names],
                      'textures': [str(texture_path(name, label)) for name in selected_names
                                   for label in ('color', 'surface')],
                      'evidence': [str(shots)]}))
    sys.exit(0)

import bpy
import bmesh
import numpy as np
from mathutils import Vector
from collections import deque
from tempfile import TemporaryDirectory
from photo_model import Photo, tidy
from hull_model import View, occupancy, largest_part, carve_hull

out.mkdir(parents=True, exist_ok=True)
blend_dir.mkdir(parents=True, exist_ok=True)
shots.mkdir(parents=True, exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0

# Front, profile and rear crops and their vertical axes in the two approved
# sheets. Axes follow the hips and ankles, not an asymmetric nose or pack.
# sheet, crown, sole, standing height, rig width, three (left, right, axis) panels.
CREW = {
    'rook':   (1,62,650,1.83,1.00, [(0,215,112),(215,333,265),(333,534,437)]),
    'nell':   (1,77,650,1.73,.91,  [(539,730,639),(730,833,773),(833,1012,924)]),
    'jax':    (1,68,650,1.86,.98,  [(1014,1222,1123),(1222,1350,1277),(1350,1549,1446)]),
    'odessa': (1,76,650,1.77,.98,  [(1553,1758,1667),(1758,1879,1808),(1879,2067,1971)]),
    'cinder': (2,44,650,1.76,.91,  [(0,216,111),(216,342,262),(342,535,439)]),
    'dune':   (2,54,652,1.85,.96,  [(539,750,656),(750,844,784),(844,1020,932)]),
    'wren':   (2,70,652,1.65,.88,  [(1025,1212,1129),(1212,1310,1249),(1310,1473,1390)]),
    'tusk':   (2,37,652,1.94,1.24, [(1475,1741,1616),(1741,1858,1802),(1858,2048,1942)]),
}
CLIPS = ['idle', 'walk', 'sprint', 'jump', 'knockdown', 'get-up',
         'aim', 'fire', 'reload', 'repair', 'enter', 'exit']

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def atlas_for(name, views, crown, sole):
    # Preserve the 1024-square, three-column atlas used by crew costumes.
    atlas = np.ones((1024,1024,4), dtype=np.float32)
    bounds = []
    for i, view in enumerate(views[:3]):
        photo = view.photo
        y0, y1 = crown-12, sole+2
        w = photo.image_w
        pixels = np.empty(photo.image_h*w*4, dtype=np.float32)
        photo.image.pixels.foreach_get(pixels)
        crop = pixels.reshape(photo.image_h,w,4)[::-1][y0:y1]
        left, right = round(i*1024/3), round((i+1)*1024/3)
        xx = np.linspace(0,w-1,right-left)
        yy = np.linspace(0,len(crop)-1,1024)
        xi, yi = xx.astype(int), yy.astype(int)
        xj, yj = np.minimum(xi+1,w-1), np.minimum(yi+1,len(crop)-1)
        tx, ty = (xx-xi)[None,:,None], (yy-yi)[:,None,None]
        atlas[:,left:right] = ((crop[yi[:,None],xi]*(1-tx)+crop[yi[:,None],xj]*tx)*(1-ty)
                              +(crop[yj[:,None],xi]*(1-tx)+crop[yj[:,None],xj]*tx)*ty)
        bounds.append(dict(view=view.name,crop=[0,y0,w,y1],atlas=[left,0,right,1024]))
    image = bpy.data.images.new(name+'-reference-atlas', width=1024, height=1024, alpha=False)
    image.pixels.foreach_set(atlas[::-1].reshape(-1))
    image.filepath_raw = str(texture_path(name, 'color'))
    image.file_format = 'PNG'
    image.save()
    image.pack()
    # The same UV set has a surface map: cloth is dry, leather smoother, and
    # Tusk's plate regions reflect more strongly. Deterministic woven variation
    # is roughness only; it does not paint artificial highlights into albedo.
    yy,xx=np.indices((1024,1024))
    rough=np.full((1024,1024),.89,dtype=np.float32)
    rough[(yy>460)&(yy<560)]=.69
    rough[yy>870]=.70
    metal=np.zeros((1024,1024),dtype=np.float32)
    if name=='tusk':
        plated=(yy>210)&(yy<415)
        rough[plated]=.53;metal[plated]=.55
    rough+=.025*np.sin(xx*1.9+yy*.4)*np.sin(yy*2.1)
    surface=np.ones((1024,1024,4),dtype=np.float32)
    surface[:,:,1]=rough;surface[:,:,2]=metal
    finish=bpy.data.images.new(name+'-surface-atlas',width=1024,height=1024,alpha=False)
    finish.colorspace_settings.name='Non-Color'
    finish.pixels.foreach_set(surface[::-1].reshape(-1))
    finish.filepath_raw=str(texture_path(name, 'surface'));finish.file_format='PNG'
    finish.save();finish.pack()
    return image, finish, bounds


# Empty pixels enclosed by a sleeve and the torso in each front crop (sheet coordinates).
ARM_AIR = {'rook':(45,181), 'nell':(594,687), 'jax':(1058,1193), 'odessa':(1607,1727),
           'cinder':(55,167), 'dune':(603,708), 'wren':(1074,1183), 'tusk':(1536,1696)}
# Inner sleeve seams measured in the front crops, including the clothed
# armpits where the studio is hidden. A low glove/hook gap is not an armpit.
ARM_SEAMS = {'rook':(55,174), 'nell':(55,145), 'jax':(60,179), 'odessa':(65,166),
             'cinder':(59,163), 'dune':(66,168), 'wren':(55,152), 'tusk':(78,210)}


def clean_body_part(obj):
    """Remeshing a narrow cloth corner can leave a detached triangle."""
    bm=bmesh.new();bm.from_mesh(obj.data)
    unseen=set(bm.verts);parts=[]
    while unseen:
        start=unseen.pop();part={start};todo=[start]
        while todo:
            for edge in todo.pop().link_edges:
                for v in edge.verts:
                    if v in unseen: unseen.remove(v);part.add(v);todo.append(v)
        parts.append(part)
    if len(parts)>1:
        keep=max(parts,key=len)
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
        bm.to_mesh(obj.data);obj.data.update()
    bm.free()


def clip_trunk_outline(obj, mask, centre, sole, scale, height):
    """Keep voxel rounding and LOD reduction inside the source silhouette."""
    for vertex in obj.data.vertices:
        if any(('arm' in obj.vertex_groups[g.group].name or 'hand' in obj.vertex_groups[g.group].name)
               and g.weight>0 for g in vertex.groups):
            continue
        if not .45 <= vertex.co.z <= 1.32*height/1.83:
            continue
        row=int(np.clip(round(sole-vertex.co.z/scale),1,len(mask)-2))
        # One source pixel in from the edge prevents a rounded voxel corner
        # or a reduced triangle from intruding into photographed thigh air.
        inside=mask[row].copy()
        if abs(vertex.co.x)<.10 and vertex.co.z<.90*height/1.83:
            inside &= np.roll(mask[row],1) & np.roll(mask[row],-1)
        columns=np.flatnonzero(inside)
        if not len(columns): continue
        px=centre+vertex.co.x/scale
        col=int(round(px))
        if col<0 or col>=len(inside) or not inside[col]:
            vertex.co.x=(columns[np.argmin(abs(columns-px))]-centre)*scale
    obj.data.update()


def taper_trunk_waist(obj,height):
    """Keep the belt under the chest, with a smooth local cloth taper."""
    unit=height/1.83
    def width(y):
        crossings=[]
        for face in obj.data.polygons:
            points=[obj.data.vertices[i].co for i in face.vertices]
            for a,b in zip(points,points[1:]+points[:1]):
                if (a.z<y)!=(b.z<y):
                    crossings.append(a.x+(y-a.z)/(b.z-a.z)*(b.x-a.x))
        return max(crossings)-min(crossings)
    factor=min(1,.96*width(1.32*unit)/width(1.02*unit))
    for vertex in obj.data.vertices:
        distance=abs(vertex.co.z/unit-1.02)/.16
        if distance<1:
            blend=(1+math.cos(math.pi*distance))/2
            vertex.co.x*=1-(1-factor)*blend
    obj.data.update()


def photograph_body(name, sheet, crown, sole, height, crops, source_path, directory, target):
    source = Photo(source_path).rgb()
    scale = height / (sole-crown)
    views = []
    for index, (left, right, axis) in enumerate(crops):
        label = ('front', 'side', 'back')[index]
        filename = directory / (name+'-'+label+'.png')
        crop = source[:sole+3,left:right]
        rgba = np.ones((*crop.shape[:2],4),dtype=np.float32)
        rgba[:,:,:3] = crop[::-1]/255
        panel = bpy.data.images.new(name+' '+label, crop.shape[1], crop.shape[0], alpha=False)
        panel.pixels.foreach_set(rgba.ravel())
        panel.filepath_raw = str(filename)
        panel.file_format = 'PNG'
        panel.save()
        photo = Photo(filename)
        rgb = photo.rgb().astype(float)
        # These approved sheets have a dark grey studio, below Photo.sky's
        # white-background threshold. Compare each row's two studio borders.
        # Measured empty studio between the third and fourth views on each
        # sheet. Crop edges cross sleeves; a percentile includes light cloth.
        studio = 1010 if sheet == 1 else 535
        border = np.median(source[:sole+3,studio:studio+5],axis=1)
        figure = np.linalg.norm(rgb-border[:,None,:],axis=2) > 26
        # Leave the studio's grey floor shadow out of the lowest 20 cm.
        low = slice(sole-round(.20/scale), None)
        level = rgb.sum(axis=2)/border.sum(axis=1)[:,None]
        mix = np.linalg.norm(rgb/np.maximum(rgb.sum(axis=2,keepdims=True),1)
                             - (border/border.sum(axis=1,keepdims=True))[:,None,:],axis=2)
        figure[low] &= ~((mix < .010) & (level > .62))[low]
        mask = tidy(figure, 1)
        # Fill enclosed, studio-coloured patches of cloth, while retaining
        # the measured air between an arm and the waist.
        outside = np.zeros(mask.shape,dtype=bool)
        rows,cols = mask.shape
        seeds = [(y,x) for y in range(rows) for x in (0,cols-1)] + [
            (y,x) for x in range(cols) for y in (0,rows-1)]
        if index == 0:
            # Seed photographed arm openings, including ones sealed at the
            # wrists by gloves. The flood stops at the cloth boundary.
            seeds += [(310, x-left) for x in ARM_AIR[name]]
        if index in (0,2):
            # Hips and the floor shadow can enclose the studio between the legs.
            seeds.append((sole-round(.45/scale), axis-left))
        queue = deque(seeds)
        while queue:
            y,x = queue.popleft()
            if y<0 or x<0 or y>=rows or x>=cols or mask[y,x] or outside[y,x]:
                continue
            outside[y,x] = True
            queue.extend(((y-1,x),(y+1,x),(y,x-1),(y,x+1)))
        mask = ~outside
        mask[:max(0,crown-3)] = False
        mask[sole:] = False
        centre = axis-left
        if index in (0,2):
            # The floor shadow joins the boots in these photographs. It is
            # not cloth and must not turn into a physical bridge at the sole.
            gap = round(.025/scale)
            mask[sole-round(.33/scale):,centre-gap:centre+gap+1] = False
        def pick(x,y,z,index=index,centre=centre):
            across = x if index == 0 else (-z if name == 'tusk' else z) if index == 1 else -x
            return centre+across/scale, sole-y/scale
        view = View(label, photo, [], pick, [(0,0,1),(1,0,0),(0,0,-1)][index])
        view.mask = mask
        photo.bleed(mask, passes=18)
        views.append(view)
    front, side, back = views
    voxel = .006
    # Trace the inner sleeve boundary from the photographed air. Where cloth
    # touches cloth, carry the last trunk edge straight down to the hand tip.
    unit = height/1.83
    top = sole-round(1.48*unit/scale)
    bottom = sole-round(.74*unit/scale)
    centre = crops[0][2]-crops[0][0]
    columns = np.arange(front.mask.shape[1])
    boundaries, armpits = [], []
    for sign, seam in zip((-1,1), ARM_SEAMS[name]):
        previous = seam
        line = np.full(front.mask.shape[0],previous,dtype=float)
        pit = None
        for row in range(top,bottom+1):
            edges = np.diff(np.r_[False,~front.mask[row],False].astype(int))
            gaps = [(a,b-1) for a,b in zip(np.flatnonzero(edges==1),np.flatnonzero(edges==-1))
                    if a>0 and b<len(columns)
                    and .10*unit < sign*((a+b-1)/2-centre)*scale < .28*unit
                    and abs((a+b-1)/2-previous)*scale < .05*unit]
            if gaps:
                a,b = min(gaps,key=lambda ab:abs((ab[0]+ab[1])/2-previous))
                previous = b+1 if sign<0 else a-1
                if pit is None: pit=row
            line[row]=previous
        pit = pit if pit is not None else sole-round(1.32*unit/scale)
        line[:top]=line[top]
        boundaries.append(line)
        # Touching sleeves can conceal the armpit all the way to the wrist.
        # That cannot extend the shoulder overlap down the ribs.
        armpits.append(min(pit,sole-round(1.32*unit/scale)))
    parts = []
    trunk = front.mask.copy()
    for sign,line,pit in zip((-1,1),boundaries,armpits):
        arm = np.zeros_like(front.mask)
        for row in range(top,bottom+1):
            # The shoulder caps overlap; below them the solids have no shared
            # vertices. Leave photographed air open and reserve the physical
            # arm/flank clearance in depth during carving.
            separation = 0 if row>=pit else -.012/scale
            # At touching cloth, the arm's front can overlap the recessed
            # flank in projection. The 3D clearance below cuts the air in
            # depth, instead of leaving a slit through the whole figure.
            col=round(line[row])
            if row>=pit and front.mask[row,col-1:col+2].all():
                separation=-.040/scale
            outside = sign*(columns-line[row]) > separation
            arm[row] = front.mask[row] & outside
            trunk[row] &= sign*(columns-line[row]) <= (-voxel/scale if row>=pit else 0)
        parts.append(('arm'+('.L' if sign<0 else '.R'),arm,700))
    # Voxel rounding and long reduced triangles can bridge a narrow crotch
    # even when their endpoints stay on the legs. Reserve one extra voxel
    # around the photographed inner-leg air before carving the closed trunk.
    leg_air=~front.mask.copy()
    leg_air[:sole-round(.90*unit/scale)]=False
    leg_air[sole-round(.40*unit/scale):]=False
    leg_air[:,abs(columns-centre)*scale>.10]=False
    radius=math.ceil(voxel/scale)
    grown=leg_air.copy()
    for offset in range(1,radius+1):
        grown |= np.roll(leg_air,offset,0) | np.roll(leg_air,-offset,0)
        grown |= np.roll(leg_air,offset,1) | np.roll(leg_air,-offset,1)
    trunk &= ~grown
    parts.insert(0,('trunk',trunk,target-1400))
    # Each row can contain two legs or a torso and two arms. Round each of
    # those measured spans in depth instead of carving a square limb corner.
    spans = []
    side_lo, side_hi = [], []
    for row in side.mask:
        points = np.flatnonzero(row)
        side_lo.append(points[0] if len(points) else 0)
        side_hi.append(points[-1] if len(points) else 0)
    def rounded(x,y,z):
        fx, fy = front.pick(x,y,z)
        sx, _ = side.pick(x,y,z)
        rows = np.clip(np.rint(fy).astype(int),0,len(spans)-1)
        result = np.zeros(x.shape,dtype=bool)
        for row in np.unique(rows):
            here = rows==row
            depth = max(1,(side_hi[row]-side_lo[row])/2)
            middle = (side_hi[row]+side_lo[row])/2
            for low,high in spans[row]:
                width = max(1,(high-low)/2)
                across = (fx[here]-(low+high)/2)/width
                forward = (sx[here]-middle)/depth
                result[here] |= across**2+forward**2 <= 1.03
        return result
    # A mirrored profile covers the unphotographed left side without putting
    # the front face on that cheek for a second time.
    other = View('left',side.photo,[],side.pick,(-1,0,0))
    other.mask = side.mask
    views.append(other)
    for view in (front,back):
        view.favour = lambda p: 2.5
    materials = {v.name:v.photo.material(.92) for v in views}
    original = front.mask
    bodies = []
    trunk_clearance = None
    for label,mask,budget in parts:
        front.mask = mask
        spans.clear()
        for row in mask:
            edges = np.diff(np.r_[False,row,False].astype(int))
            spans.append(list(zip(np.flatnonzero(edges==1),np.flatnonzero(edges==-1)-1)))
        solid,xs,ys,zs = occupancy(((-.48,.48),(0,height+.015),(-.31,.34)),voxel,
                                  [front.covers,side.covers,rounded])
        x,y,z = np.meshgrid(xs,ys,zs,indexing='ij')
        fx,fy = front.pick(x,y,z)
        rows = np.clip(np.rint(fy).astype(int),0,len(mask)-1)
        added_flank = np.zeros_like(solid)
        if label=='trunk':
            # A 32 mm deep return on the rear of the flank stops a sightline
            # through touching cloth. The arm will be recessed around it.
            # Do not close any opening that the front photograph actually shows.
            # Keep the return inside the rear quarter of the profile. The very
            # back outline includes loose straps and single-row cloth folds;
            # placing the band on that outline leaves disconnected slivers.
            back_pixels=np.asarray(side_lo)*.75+np.asarray(side_hi)*.25
            if name=='tusk':
                back_pixels=np.asarray(side_hi)*.75+np.asarray(side_lo)*.25
            # Remove single-row profile noise before carving a continuous flank.
            back_pixels=np.median(np.lib.stride_tricks.sliding_window_view(
                np.pad(back_pixels,4,mode='edge'),9),axis=1)
            back_pixels=np.convolve(np.pad(back_pixels,8,mode='edge'),np.ones(17)/17,mode='valid')
            rear = (back_pixels[rows]-(crops[1][2]-crops[1][0]))*scale
            if name=='tusk': rear=-rear
            for sign,line,pit in zip((-1,1),boundaries,armpits):
                cols = np.clip(np.rint(fx).astype(int),0,original.shape[1]-1)
                flank = ((rows>=pit) & (rows<=bottom) & original[rows,cols]
                         & (sign*(fx-line[rows])*scale>=-.020)
                         & (sign*(fx-line[rows])*scale<=.004)
                         & (z>=rear) & (z<=rear+.032))
                added_flank |= flank & ~solid
                solid |= flank
            # Reserve 30 mm for rounding and distant reduction, retaining
            # at least the original 8 mm voxel between the final surfaces.
            # Above the armpit the existing shoulder cap stays.
            trunk_clearance=solid.copy()
            for _ in range(6 if name=='jax' else 5):
                grown=trunk_clearance.copy()
                for axis in range(3):
                    grown |= np.roll(trunk_clearance,1,axis) | np.roll(trunk_clearance,-1,axis)
                trunk_clearance=grown
        else:
            side_index=0 if label=='arm.L' else 1
            pit=armpits[side_index]
            line=boundaries[side_index]
            front_pixels=np.asarray(side_lo)*.10+np.asarray(side_hi)*.90
            if name=='tusk': front_pixels=np.asarray(side_hi)*.10+np.asarray(side_lo)*.90
            forward=(front_pixels[rows]-(crops[1][2]-crops[1][0]))*scale
            if name=='tusk': forward=-forward
            cols=np.clip(np.rint(fx).astype(int),0,mask.shape[1]-1)
            # Preserve the front of touching sleeves while the trunk returns
            # behind them. A rounded narrow wrist otherwise loses the last
            # photographed contact pixels at either end of an opening.
            arm_return=(mask[rows,cols] & (rows>=pit) & (rows<=bottom)
                        & (abs((fx-line[rows])*scale)<=.040)
                        & (z>=forward-.032) & (z<=forward)
                        & side.covers(x,y,z))
            solid |= arm_return
            solid &= ~(trunk_clearance & (rows>=pit))
        obj = carve_hull(name+'-'+label,views,materials,
                         largest_part(solid),xs,ys,zs,voxel,budget)
        if label=='trunk': clip_trunk_outline(obj,original,centre,sole,scale,height)
        else:
            # Restore up to 4 mm of sleeve thickness lost to smoothing;
            # the carving clearance includes room for this correction.
            for vertex in obj.data.vertices:
                row=int(np.clip(round(sole-vertex.co.z/scale),pit,bottom))
                if vertex.co.z>(sole-pit)*scale: continue
                points=np.flatnonzero(mask[row])
                if not len(points): continue
                middle=((points[0]+points[-1])/2-centre)*scale
                vertex.co.x+=float(np.clip((vertex.co.x-middle)*.10,-.004,.004))
            obj.data.update()
        clean_body_part(obj)
        # Newly exposed inner faces have no side photograph. Sample the nearest
        # front pixel belonging to this part, never the opposite sleeve or sky.
        pixels = np.column_stack(np.nonzero(mask))
        cloth = mask.copy()
        if label=='trunk':
            for sign,line,pit in zip((-1,1),boundaries,armpits):
                for row in range(pit,bottom+1):
                    cloth[row] &= sign*(columns-line[row])*scale < -max(.04,.25*abs((line[row]-centre)*scale))
            # A nearby shoulder above the armpit can be bare skin too.
            cloth[:max(armpits)]=False
            cloth[bottom+1:]=False
        cloth_pixels = np.column_stack(np.nonzero(cloth))
        shade = obj.data.color_attributes.new(name='Flank shadow',type='FLOAT_COLOR',domain='CORNER')
        uv = obj.data.uv_layers.active
        for item in shade.data: item.color=(1,1,1,1)
        for face in obj.data.polygons:
            p = face.center
            row = int(np.clip(round(sole-p.z/scale),0,len(mask)-1))
            # Face centres must touch an added flank cell. A broad seam test
            # also darkens the original shoulder/back and samples bare arms.
            cell = np.rint((np.array((p.x,p.z,-p.y))-np.array((xs[0],ys[0],zs[0])))/voxel).astype(int)
            lo=np.maximum(cell-1,0); hi=np.minimum(cell+2,added_flank.shape)
            occupied=np.column_stack(np.nonzero(solid[lo[0]:hi[0],lo[1]:hi[1],lo[2]:hi[2]]))+lo
            flank=False
            if label=='trunk' and len(occupied):
                centres=np.column_stack((xs[occupied[:,0]],ys[occupied[:,1]],zs[occupied[:,2]]))
                nearest=occupied[np.argmin(((centres-np.array((p.x,p.z,-p.y)))**2).sum(axis=1))]
                flank=added_flank[tuple(nearest)]
            inner = (label=='arm.L' and face.normal.x>.35 or
                     label=='arm.R' and face.normal.x<-.35 or
                     label=='trunk' and top<=row<=bottom and abs(face.normal.x)>.35 or flank)
            if not inner: continue
            face.material_index=0
            for loop in face.loop_indices:
                v = obj.data.vertices[obj.data.loops[loop].vertex_index].co
                px,py = front.pick(v.x,v.z,-v.y)
                source_pixels = cloth_pixels if flank else pixels
                nearest = source_pixels[np.argmin((source_pixels[:,0]-py)**2+(source_pixels[:,1]-px)**2)]
                uv.data[loop].uv=front.photo.uv(float(nearest[1]),float(nearest[0]))
                if flank: shade.data[loop].color=(.8,.8,.8,1)
        if label!='trunk':
            group = obj.vertex_groups.new(name='part_'+label)
            group.add(list(range(len(obj.data.vertices))),1,'REPLACE')
        else:
            taper_trunk_waist(obj,height)
        bodies.append(obj)
    front.mask = original
    bpy.ops.object.select_all(action='DESELECT')
    for obj in bodies: obj.select_set(True)
    bpy.context.view_layer.objects.active=bodies[0]
    bpy.ops.object.join()
    body=bodies[0]
    body.name=name+'-near'

    return body, views


def bind_body(body, height, width):
    # Keep each carved arm on its own bone chain. No weight crosses the air
    # below an armpit, even where the original photograph had touching cloth.
    groups = {}
    def ramp(x, a, b):
        t = max(0.,min(1.,(x-a)/(b-a)))
        return t*t*(3-2*t)
    def chain(z, levels):
        for (lo, first), (hi, second) in zip(levels, levels[1:]):
            if z <= hi:
                # Ease the elbow into its long blend; use a uniform gradient
                # across the hips and knees so thick cloth does not stretch.
                t = ramp(z,lo,hi) if first.startswith(('hand','forearm','upper_arm')) else max(0.,min(1.,(z-lo)/(hi-lo)))
                return [(first,1-t),(second,t)]
        return [(levels[-1][1],1.)]
    for v in body.data.vertices:
        x, _, z = v.co / (height/1.83)
        side = '.L' if x < 0 else '.R'
        arm = float(any(body.vertex_groups[g.group].name.startswith('part_arm') for g in v.groups))
        leg = (1-arm)*(1-ramp(z,.70,1.03))
        weighted = {}
        for share, levels in [
            (arm, [(0,'hand'+side),(.85,'hand'+side),(.93,'forearm'+side),
                   (1.50,'upper_arm'+side)]),
            (leg, [(0,'foot'+side),(.16,'foot'+side),(.25,'shin'+side),
                   (.38,'shin'+side),(.74,'thigh'+side)]),
            (1-arm-leg, [(0,'pelvis'),(1.02,'pelvis'),(1.19,'chest'),(1.45,'chest'),
                         (1.51,'neck'),(1.55,'neck'),(1.61,'head')])]:
            for joint,w in chain(z,levels):
                if joint.startswith(('thigh','shin')):
                    right = max(0.,min(1.,(x/width+.18)/.36))
                    for suffix,portion in [('.L',1-right),('.R',right)]:
                        key=joint.split('.')[0]+suffix
                        weighted[key]=weighted.get(key,0)+share*w*portion
                else:
                    weighted[joint] = weighted.get(joint,0)+share*w
        weights = sorted(weighted.items(),key=lambda item:-item[1])[:4]
        total = sum(w for _,w in weights)
        for joint,w in weights:
            if w <= 0: continue
            if joint not in groups: groups[joint] = body.vertex_groups.new(name=joint)
            groups[joint].add([v.index],w/total,'REPLACE')
    for group in list(body.vertex_groups):
        if group.name.startswith('part_'): body.vertex_groups.remove(group)


def build(name, cfg):
    started = time.perf_counter()
    # A fresh database, not merely deleted scene objects: packed images and
    # animation datablocks from another crew must never enter this .blend.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Neutral crew review world')
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.render.resolution_x = 432
    scene.render.resolution_y = 576
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.fps = 24
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'Medium High Contrast'
    scene.world.color = (.23,.23,.23)
    sheet, crown, sole, height, wide, panels = cfg
    scale = height/1.83
    source = root / f'tools/blender/references/shared/wasteland-crew-{sheet}.png'
    with TemporaryDirectory(dir=blend_dir) as directory:
        body, views = photograph_body(name,sheet,crown,sole,height,panels,source,Path(directory),4200)
        texture, surface_texture, crops = atlas_for(name,views,crown,sole)
    material = bpy.data.materials.new(name+' worn cloth leather and steel')
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .86
    node = material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = texture
    shade_node = material.node_tree.nodes.new('ShaderNodeVertexColor')
    shade_node.layer_name='Flank shadow'
    multiply = material.node_tree.nodes.new('ShaderNodeMixRGB')
    multiply.blend_type='MULTIPLY';multiply.inputs[0].default_value=1
    material.node_tree.links.new(node.outputs['Color'],multiply.inputs[1])
    material.node_tree.links.new(shade_node.outputs['Color'],multiply.inputs[2])
    material.node_tree.links.new(multiply.outputs[0],shader.inputs['Base Color'])
    surface_node=material.node_tree.nodes.new('ShaderNodeTexImage');surface_node.image=surface_texture
    channels=material.node_tree.nodes.new('ShaderNodeSeparateColor')
    material.node_tree.links.new(surface_node.outputs['Color'],channels.inputs['Color'])
    material.node_tree.links.new(channels.outputs['Green'],shader.inputs['Roughness'])
    material.node_tree.links.new(channels.outputs['Blue'],shader.inputs['Metallic'])
    # The hull chooses the photograph per face. Express its UVs in the same
    # packed colour/surface atlas for both LODs and the fitted Vesper costume.
    uv = body.data.uv_layers.active
    for face in body.data.polygons:
        panel = 1 if face.material_index == 3 else face.material_index
        photo, crop = views[panel].photo, crops[panel]
        left, _, right, _ = crop['atlas']
        _, top, _, bottom = crop['crop']
        for loop in face.loop_indices:
            u,v = uv.data[loop].uv
            uv.data[loop].uv = ((left+u*(right-left))/1024,
                                (bottom-(1-v)*photo.image_h)/(bottom-top))
        face.material_index=0
    body.data.materials.clear()
    body.data.materials.append(material)
    body['lod']='near'
    bind_body(body,height,wide)
    far=body.copy();far.data=body.data.copy();far.name=name+'-far';far['lod']='far'
    bpy.context.collection.objects.link(far)
    bpy.context.view_layer.objects.active=far
    far.data.calc_loop_triangles()
    # Reserve Tusk's short arm contact corners within the same 2,000 triangles.
    # The other two reduced targets leave room for their extra UV seams under
    # the original exported-vertex caps. No budget assertion changes.
    far_target=1720 if name=='dune' else 1740 if name=='cinder' else 2000 if name=='tusk' else 1780
    if name=='tusk':
        bpy.ops.object.select_all(action='DESELECT');far.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.separate(type='LOOSE');bpy.ops.object.mode_set(mode='OBJECT')
        levels=list(bpy.context.selected_objects)
    else: levels=[far]
    for level in levels:
        level.data.calc_loop_triangles()
        arm=any(g.weight>0 and level.vertex_groups[g.group].name.startswith(('hand','forearm','upper_arm'))
                for v in level.data.vertices for g in v.groups)
        target=(400 if arm else 1200) if name=='tusk' else far_target
        mod=level.modifiers.new('Distant silhouette topology','DECIMATE')
        mod.ratio=min(1,target/len(level.data.loop_triangles))
        bpy.context.view_layer.objects.active=level
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if len(levels)>1:
        bpy.ops.object.select_all(action='DESELECT')
        for level in levels: level.select_set(True)
        bpy.context.view_layer.objects.active=far;bpy.ops.object.join()
    bpy.context.view_layer.objects.active=far
    clip_trunk_outline(far,views[0].mask,panels[0][2]-panels[0][0],sole,height/(sole-crown),height)
    # Recompute the weights at the reduced vertices, rather than keeping the
    # decimator's interpolated weights at positions that have since moved.
    arms={side:[] for side in ('.L','.R')}
    for vertex in far.data.vertices:
        for g in vertex.groups:
            label=far.vertex_groups[g.group].name
            if g.weight>0 and label.startswith(('hand','forearm','upper_arm')):
                arms[label[-2:]].append(vertex.index)
                break
    for group in list(far.vertex_groups): far.vertex_groups.remove(group)
    for side,indices in arms.items():
        far.vertex_groups.new(name='part_arm'+side).add(indices,1,'REPLACE')
    bind_body(far,height,wide)

    armature=bpy.data.armatures.new(name+' skeleton')
    rig=bpy.data.objects.new(name+' rig',armature);bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(label,head,tail,parent=None):
        b=armature.edit_bones.new(label)
        b.head=Vector((head[0]*wide,head[1],head[2]))*scale
        b.tail=Vector((tail[0]*wide,tail[1],tail[2]))*scale
        if parent:b.parent=armature.edit_bones[parent]
    bone('root',(0,0,0),(0,0,.15))
    bone('pelvis',(0,0,.94),(0,0,1.09),'root')
    bone('chest',(0,0,1.09),(0,0,1.47),'pelvis')
    bone('neck',(0,0,1.47),(0,0,1.56),'chest')
    bone('head',(0,0,1.56),(0,0,1.8),'neck')
    for side,suffix in [(-1,'L'),(1,'R')]:
        bone('thigh.'+suffix,(side*.108,0,.94),(side*.15,-.033,.56),'pelvis')
        bone('shin.'+suffix,(side*.15,-.033,.56),(side*.173,0,.20),'thigh.'+suffix)
        bone('foot.'+suffix,(side*.173,0,.20),(side*.175,-.18,.06),'shin.'+suffix)
        bone('upper_arm.'+suffix,(side*.235,0,1.425),(side*.279,-.014,1.18),'chest')
        bone('forearm.'+suffix,(side*.279,-.014,1.18),(side*.293,-.043,.95),'upper_arm.'+suffix)
        bone('hand.'+suffix,(side*.293,-.043,.95),(side*.298,-.05,.82),'forearm.'+suffix)
    bpy.ops.object.mode_set(mode='OBJECT')
    for mesh in [body,far]:
        mesh.parent=rig
        mod=mesh.modifiers.new('Bound crew skin','ARMATURE');mod.object=rig
    rig.animation_data_create()
    for pb in rig.pose.bones:pb.rotation_mode='XYZ'
    actions={}
    ground_samples=[]
    support_indices={}
    for vertex in body.data.vertices:
        for group in vertex.groups:
            if group.weight>.65:
                support_indices.setdefault(body.vertex_groups[group.group].name,[]).append(vertex.index)

    def support_heights():
        bpy.context.view_layer.update()
        evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        return {group:min((evaluated.matrix_world@evaluated.data.vertices[index].co).z for index in indices)
                for group,indices in support_indices.items()}

    def plant_recovery_hands():
        # Offline pose authoring only. Find shoulder pitch that makes each hand
        # share the body/leg support plane. The exported keys contain the result;
        # no simulation or runtime camera/offset correction is involved.
        heights=support_heights()
        floor=min(value for group,value in heights.items()
                  if not any(word in group for word in ['arm','hand']))
        for suffix in ['L','R']:
            pb=rig.pose.bones['upper_arm.'+suffix]
            def distance(angle):
                pb.rotation_euler.x=angle;bpy.context.view_layer.update()
                evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
                height=min((evaluated.matrix_world@evaluated.data.vertices[index].co).z
                           for index in support_indices['hand.'+suffix])
                return abs(height-(floor+.006))
            best=min([-.1*i for i in range(-8,19)],key=distance)
            best=min([best+(i-5)*.012 for i in range(11)],key=distance)
            pb.rotation_euler.x=best

    def plant_sole(suffix):
        """Bake ankle pitch with a level, downward-facing sole at this key."""
        indices=support_indices['foot.'+suffix]
        sole=[index for index in indices if body.data.vertices[index].co.z<.04*scale]
        pb=rig.pose.bones['foot.'+suffix];authored=pb.rotation_euler.x
        def error(angle):
            pb.rotation_euler.x=angle;bpy.context.view_layer.update()
            evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            zs=[evaluated.data.vertices[index].co.z for index in sole]
            boot=[evaluated.data.vertices[index].co.z for index in indices]
            return max(zs)-min(zs)+max(0,sum(zs)/len(zs)-sum(boot)/len(boot))*5+.002*abs(angle-authored)
        best=min([i*.1 for i in range(-25,26)],key=error)
        best=min([best+(i-5)*.012 for i in range(11)],key=error)
        pb.rotation_euler.x=best
    for clip in CLIPS:
        duration={'idle':2,'walk':1,'sprint':.65,'jump':.8,'knockdown':1,
                  'get-up':1.2,'aim':1,'fire':.3,'reload':2.2,'repair':1.2,'enter':.8,'exit':.8}[clip]
        frames=[1+round(duration*24*i/8) for i in range(9)]
        action=bpy.data.actions.new(clip);rig.animation_data.action=action
        for i,frame in enumerate(frames):
            p=i/8;wave=math.sin(p*math.tau)
            for pb in rig.pose.bones:pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
            def rot(label,x=0,y=0,z=0):rig.pose.bones[label].rotation_euler=(x,y,z)
            if clip=='idle':
                rot('chest',.012*wave);rot('head',0,.035*wave)
                rot('thigh.L',.035);rot('shin.L',-.07)
                rot('thigh.R',.02);rot('shin.R',-.04)
            elif clip in ['walk','sprint']:
                stride=.46 if clip=='walk' else .78
                rot('chest',-.04 if clip=='walk' else -.15,0,.035*wave)
                for side,suffix in [(-1,'L'),(1,'R')]:
                    leg=side*wave
                    rot('thigh.'+suffix,stride*leg)
                    rot('shin.'+suffix,-(.08+.72*max(0,-leg)))
                    rot('foot.'+suffix,.04+.22*max(0,leg)-.10*max(0,-leg))
                    rot('upper_arm.'+suffix,-side*stride*.7*wave)
                    rot('forearm.'+suffix,-.25 if clip=='walk' else -.85)
                rig.pose.bones['pelvis'].location.x=.018*wave
                rot('pelvis',0,.025*wave,-.04*wave)
            elif clip=='jump':
                lift=math.sin(p*math.pi)
                rot('chest',-.12*lift)
                for suffix in ['L','R']:
                    rot('thigh.'+suffix,.45*lift);rot('shin.'+suffix,-.7*lift)
                    rot('upper_arm.'+suffix,-.4*lift);rot('forearm.'+suffix,-.5*lift)
            elif clip=='knockdown':
                fall=min(1,p*1.5)
                rot('root',math.pi*.49*fall);rot('chest',-.05*fall)
                rot('upper_arm.L',-.19*fall,0,-.55*fall)
                rot('upper_arm.R',-.19*fall,0,.62*fall)
                rot('shin.L',-.08*fall);rot('shin.R',-.04*fall)
                rot('foot.L',1.0*fall);rot('foot.R',1.0*fall)
            elif clip=='get-up':
                # Prone -> palms and knee -> one planted boot -> crouch -> rise.
                # Each row is an authored support phase, not one diagonal lift.
                stages=[
                    (1.54,-.05,0,-.08,0,-.04,1.0,-.19,0),
                    (1.50,-.10,.1,-.3,.08,-.2,.95,-.3,-.15),
                    (1.38,-.30,.5,-1.0,.25,-.6,.85,-.6,-.3),
                    (1.10,.20,-.9,-1.9,.5,-1.3,.6,-.9,-.3),
                    (.90,.25,-.8,-2.0,.8,-1.2,.4,-.9,-.15),
                    (.55,.15,-.4,-1.4,.6,-1.0,.3,-.7,-.4),
                    (.20,.05,.2,-.5,.2,-.5,.08,-.4,-.3),
                    (.05,0,.1,-.2,.1,-.2,.02,-.1,-.1),
                    (0,0,0,0,0,0,0,0,0)]
                root_pitch,chest_pitch,thigh_l,knee_l,thigh_r,knee_r,ankle,arm,elbow=stages[i]
                rot('root',root_pitch);rot('chest',chest_pitch)
                rot('thigh.L',thigh_l);rot('shin.L',knee_l)
                rot('thigh.R',thigh_r);rot('shin.R',knee_r)
                for suffix in ['L','R']:
                    rot('foot.'+suffix,ankle)
                    rot('upper_arm.'+suffix,arm,0,-.35 if suffix=='L' else .4)
                    rot('forearm.'+suffix,elbow)
            elif clip in ['aim','fire','reload']:
                recoil=math.sin(p*math.pi)*.16 if clip=='fire' else .015*wave
                rot('upper_arm.R',-1.12-recoil,0,-.2)
                rot('forearm.R',-.60,0,-.1)
                rot('upper_arm.L',-.96,0,.22)
                rot('forearm.L',-.9,0,.15)
                rot('chest',-.03-recoil*.25,0,.06)
                if clip=='reload':
                    rot('upper_arm.L',-.5-.4*math.sin(p*math.pi),0,.3)
                    rot('forearm.L',-.4-1.0*math.sin(p*math.pi),0,.15)
                rot('head',.025*wave)
            elif clip=='repair':
                rot('chest',-.32+.045*wave)
                rot('thigh.L',.12);rot('shin.L',-.25)
                rot('head',.12)
                rot('upper_arm.R',-.85+.22*wave,0,-.1);rot('forearm.R',-.7-.2*wave)
                rot('upper_arm.L',-.65,0,.1);rot('forearm.L',-.5)
            elif clip in ['enter','exit']:
                t=p if clip=='enter' else 1-p
                crouch=math.sin(t*math.pi*.75)
                rot('chest',-.5*crouch,0,-.25*t)
                rot('thigh.L',.8*crouch);rot('shin.L',-1.15*crouch)
                rot('thigh.R',.36*crouch);rot('shin.R',-.58*crouch)
                rot('upper_arm.R',-1.12*crouch,0,-.45*t)
                rot('forearm.R',-.45*crouch)
                rot('upper_arm.L',-.5*crouch,0,.2*t)
            for pb in rig.pose.bones:
                pb.keyframe_insert(data_path='rotation_euler',frame=frame)
                pb.keyframe_insert(data_path='location',frame=frame)
        # Grounded samples. Jump adds no root rise: simulation owns airHeight.
        for frame in frames:
            scene.frame_set(frame);bpy.context.view_layer.update()
            if clip=='get-up' and frame>=frames[3]:
                sides=['L','R'] if frame>=frames[6] else ['R']
                for suffix in sides:
                    plant_sole(suffix)
                    rig.pose.bones['foot.'+suffix].keyframe_insert(data_path='rotation_euler',frame=frame)
            if clip=='get-up' and frame<=frames[4]:
                plant_recovery_hands()
                for suffix in ['L','R']:
                    rig.pose.bones['upper_arm.'+suffix].keyframe_insert(data_path='rotation_euler',frame=frame)
                bpy.context.view_layer.update()
            evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            floor=min((evaluated.matrix_world@v.co).z for v in evaluated.data.vertices)
            rig.pose.bones['root'].location.y-=floor
            rig.pose.bones['root'].keyframe_insert(data_path='location',frame=frame)
            if (clip=='knockdown' and frame==frames[-1]) or (clip=='get-up' and frame in frames[::2]):
                ground_samples.append(dict(clip=clip,time=(frame-1)/24,
                    minimumWorldHeightByWeightedRegion={group:round(height,5) for group,height in support_heights().items()},
                    method='Minimum deformed vertex world Z, vertices with region weight >0.65; metres.'))
        actions[clip]=action
        track=rig.animation_data.nla_tracks.new();track.name=clip
        track.strips.new(clip,1,action);track.mute=True
    rig.animation_data.action=None
    for pb in rig.pose.bones:pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
    scene.frame_set(1);bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [rig,body,far]:obj.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.export_scene.gltf(filepath=str(glb_path(name)),export_format='GLB',
        use_selection=True,export_yup=True,export_animations=True,
        export_vertex_color='NAME',export_vertex_color_name='Flank shadow',export_all_vertex_colors=False,
        export_animation_mode='NLA_TRACKS',export_force_sampling=True,
        export_skins=True,export_materials='EXPORT',export_extras=True)
    far.hide_render=True;far.hide_set(True)
    bpy.ops.object.camera_add(location=(0,-5,.96))
    camera=bpy.context.object;camera.name='Matched five metre crew camera'
    camera.data.type='PERSP';camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=32
    camera.data.lens=32/(2*math.tan(math.radians(28)/2))
    camera.rotation_euler=(Vector((0,0,.96))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=camera
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012))
    floor=bpy.context.object;floor.name='Neutral review floor'
    floor_mat=bpy.data.materials.new('Review neutral grey');floor_mat.diffuse_color=(.22,.22,.22,1)
    floor.data.materials.append(floor_mat)
    for label,location,energy,size in [('Key',(-3,-4,6),500,4),('Fill',(3,-2,3),240,5),('Rim',(0,3,4),350,3)]:
        bpy.ops.object.light_add(type='AREA',location=location)
        light=bpy.context.object;light.name=label;light.data.energy=energy;light.data.size=size
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    rig.animation_data.action=actions['idle'];scene.frame_set(7)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path(name)))
    captures=[]
    if not args.skip_renders:
        for view,yaw in [('front',0),('side',-math.pi/2 if name=='tusk' else math.pi/2),('back',math.pi)]:
            rig.rotation_euler.z=yaw
            path=shots/f'blender-{name}-idle-{view}.png'
            scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
            captures.append(dict(path=path.relative_to(root).as_posix(),sha256=digest(path),
                                 view=view,clip='idle',time=.25,yaw=yaw))
        if name=='rook':
            for clip,sample_time in [('knockdown',1),('get-up',.3),('get-up',.6),('get-up',.9)]:
                rig.animation_data.action=actions[clip];scene.frame_set(round(sample_time*24)+1)
                rig.rotation_euler.z=math.pi/2;bpy.context.view_layer.update()
                evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
                points=[evaluated.matrix_world@v.co for v in evaluated.data.vertices]
                target=Vector(((min(v.x for v in points)+max(v.x for v in points))/2,0,
                    max(.55,(min(v.z for v in points)+max(v.z for v in points))/2)))
                camera.location=target+Vector((0,-6,0))
                camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
                path=shots/f'blender-{name}-{clip}-{sample_time:.2f}-support.png'
                scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
                captures.append(dict(path=path.relative_to(root).as_posix(),sha256=digest(path),
                    view='side-support',clip=clip,time=sample_time,yaw=math.pi/2,
                    cameraBlenderPosition=list(camera.location),cameraBlenderTarget=list(target),distanceMetres=6))
    rig.rotation_euler.z=0
    rig.animation_data.action=actions['idle'];scene.frame_set(7)
    camera.location=(0,-5,.96)
    camera.rotation_euler=(Vector((0,0,.96))-camera.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path(name)))
    counts={}
    for level,mesh in [('near',body),('far',far)]:
        mesh.data.calc_loop_triangles();counts[level]=len(mesh.data.loop_triangles)
    report=dict(crew=name,round=args.round,blender=bpy.app.version_string,seconds=time.perf_counter()-started,
        triangles=counts,materials=1,texture=[1024,1024],height=height,clips=CLIPS,
        axis='Blender Z-up/-Y-forward; export_yup once to glTF Y-up/+Z-forward',
        reference=dict(path=source.relative_to(root).as_posix(),sha256=digest(source),crops=crops,
        process='Bilinear three-view crop atlas; masked photographic hull with colour bled into silhouette edges. Originals untouched.'),
        camera=dict(position=[0,.96,5],target=[0,.96,0],verticalFov=28,width=432,height=576,distanceMetres=5),
        files={p.name:digest(p) for p in [glb_path(name),blend_path(name),
                                       texture_path(name, 'color'),texture_path(name, 'surface')]},
        captures=captures,groundSupportSamples=ground_samples)
    (shots/f'blender-{name}.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print('CREW_ASSET '+json.dumps(dict(crew=name,triangles=counts,seconds=report['seconds'])))
    return report


reports=[]
for crew in selected_names:
    reports.append(build(crew, CREW[crew]))
(shots/'blender-manifest.json').write_text(json.dumps(dict(round=args.round,
    command='blender -b --python tools/blender/crew-fighters.py -- --root REPO --round '+str(args.round),
    scriptSha256=digest(Path(__file__)),assets=reports),indent=2)+'\n',encoding='utf-8')
print('GFX-01 CREW EXPORT COMPLETE')
