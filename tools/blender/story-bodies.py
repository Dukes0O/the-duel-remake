"""Repair story-only crew bodies from the original photographic turnarounds.

blender -b -t 2 --python-exit-code 1 --python tools/blender/story-bodies.py -- --root .
The released crew GLBs are rig donors only. No animations or far body are exported.
"""
import argparse
import json
import math
import re
import sys
from collections import deque
from pathlib import Path
from tempfile import TemporaryDirectory

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--people', default='cinder,jax,folk')
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
root = args.root.resolve()
models = root / 'public/assets/models/wasteland'
output = models / 'story'
people = args.people.split(',')
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(output / (name + '.glb')) for name in people]}))
    raise SystemExit(0)

sys.path.insert(0, str(Path(__file__).parent))
import bpy
import bmesh
import numpy as np
from mathutils.kdtree import KDTree
from photo_model import Photo, tidy
from hull_model import View, occupancy, largest_part, carve_hull

# Measured on the original 2048-wide crew sheets: crop edges, body axis,
# crown and sole. The profile's axis is the ankle/hip line, not its nose.
MEASURES = {
    'cinder': (2, 1.76, 44, 650, [(0,216,111), (214,342,262), (342,535,439)]),
    'jax': (1, 1.86, 68, 650, [(1014,1222,1123), (1222,1350,1277), (1350,1545,1446)]),
    'rook': (1, 1.83, 62, 650, [(0,215,112), (215,333,265), (333,534,437)]),
}


def build(identity, directory):
    name = 'rook' if identity == 'folk' else identity
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sheet, height, crown, sole, crops = MEASURES[name]
    source = Photo(root / f'tools/blender/references/shared/wasteland-crew-{sheet}.png').rgb()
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
        mask = tidy(np.linalg.norm(rgb-border[:,None,:],axis=2) > 26, 1)
        # Fill enclosed, studio-coloured patches of cloth, while retaining
        # the measured air between an arm and the waist.
        outside = np.zeros(mask.shape,dtype=bool)
        rows,cols = mask.shape
        seeds = [(y,x) for y in range(rows) for x in (0,cols-1)] + [
            (y,x) for x in range(cols) for y in (0,rows-1)]
        if index == 0:
            seeds += {'cinder':[(310,55),(310,167)],
                      'rook':[(340,45),(340,181)],
                      'jax':[(310,44),(310,179)]}[name]
        if name == 'cinder' and index in (0,2):
            # The air between her trouser legs is enclosed too (hips above,
            # floor shadow below). Unseeded it became a sheet of studio grey
            # between her legs, 790 cm2 from 0.30 to 0.70 m (measured 2 Dec).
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
            gap = round(.09/scale)
            mask[sole-round(.33/scale):,centre-gap:centre+gap+1] = False
        def pick(x,y,z,index=index,centre=centre):
            across = x if index == 0 else z if index == 1 else -x
            return centre+across/scale, sole-y/scale
        view = View(label, photo, [], pick, [(0,0,1),(1,0,0),(0,0,-1)][index])
        view.mask = mask
        photo.bleed(mask, passes=18)
        views.append(view)
    front, side, back = views
    # Each row can contain two legs or a torso and two arms. Round each of
    # those measured spans in depth instead of carving a square limb corner.
    spans = []
    for row in front.mask:
        padded = np.r_[False,row,False].astype(int)
        starts = np.flatnonzero(np.diff(padded)==1)
        ends = np.flatnonzero(np.diff(padded)==-1)-1
        spans.append(list(zip(starts,ends)))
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
    voxel = .008
    solid,xs,ys,zs = occupancy(((-.43,.43),(0,height+.015),(-.25,.30)),voxel,
                              [front.covers,side.covers,rounded])
    # A mirrored profile covers the unphotographed left side without putting
    # the front face on that cheek for a second time.
    other = View('left',side.photo,[],side.pick,(-1,0,0))
    other.mask = side.mask
    views.append(other)
    for view in (front,back):
        view.favour = lambda p: 2.5
    body = carve_hull(name+'-near',views,{v.name:v.photo.material(.92) for v in views},
                      largest_part(solid),xs,ys,zs,voxel,3400 if identity == 'folk' else 7400)

    # A single packed colour image keeps the original one body draw. Each
    # photographic panel retains its measured pixels and separate projection.
    atlas_width = sum(v.photo.image_w for v in views[:3])
    atlas_height = max(v.photo.image_h for v in views[:3])
    pixels = np.ones((atlas_height,atlas_width,4),dtype=np.float32)
    offsets = []
    cursor = 0
    for view in views[:3]:
        photo = view.photo
        rgba = np.empty(photo.image_w*photo.image_h*4,dtype=np.float32)
        photo.image.pixels.foreach_get(rgba)
        pixels[:photo.image_h,cursor:cursor+photo.image_w] = rgba.reshape(photo.image_h,photo.image_w,4)
        offsets.append(cursor)
        cursor += photo.image_w
    for face in body.data.polygons:
        panel = 1 if face.material_index == 3 else face.material_index
        photo = views[panel].photo
        for index in face.loop_indices:
            uv = body.data.uv_layers.active.data[index].uv
            uv.x = (offsets[panel]+uv.x*photo.image_w)/atlas_width
            uv.y *= photo.image_h/atlas_height
        face.material_index = 0
    image = bpy.data.images.new(name+' story photographs',atlas_width,atlas_height,alpha=False)
    image.pixels.foreach_set(pixels.ravel())
    image.filepath_raw = str(directory/(name+'-atlas.png'))
    image.file_format = 'PNG'
    image.save()
    image.pack()
    mat = bpy.data.materials.new(name+' photographed work clothes')
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .92
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    body.data.materials.clear()
    body.data.materials.append(mat)

    bpy.ops.import_scene.gltf(filepath=str(models/'crew'/(name+'.glb')))
    donor = next(o for o in bpy.context.scene.objects if o.type=='MESH' and o is not body and o.name.startswith(name+'-near'))
    rig = next(mod.object for mod in donor.modifiers if mod.type=='ARMATURE')
    rig.animation_data_clear()
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    bpy.context.view_layer.update()
    tree = KDTree(len(donor.data.vertices))
    for vertex in donor.data.vertices:
        tree.insert(donor.matrix_world@vertex.co,vertex.index)
    tree.balance()
    groups = {g.index:body.vertex_groups.new(name=g.name) for g in donor.vertex_groups}
    for vertex in body.data.vertices:
        nearby = tree.find_n(body.matrix_world@vertex.co,4)
        weights = {}
        total = sum(1/max(d,.008)**2 for _,_,d in nearby)
        for _,index,distance in nearby:
            share = 1/max(distance,.008)**2/total
            for g in donor.data.vertices[index].groups:
                weights[g.group] = weights.get(g.group,0)+g.weight*share
        kept = sorted(weights.items(),key=lambda pair:-pair[1])[:4]
        total = sum(w for _,w in kept)
        for index,weight in kept:
            groups[index].add([vertex.index],weight/total,'REPLACE')
    body.parent = rig
    body.matrix_parent_inverse = rig.matrix_world.inverted()
    body.modifiers.new('Shipped story rig','ARMATURE').object = rig
    selected = [body,rig]
    if identity == 'folk':
        before = set(bpy.context.scene.objects)
        bpy.ops.import_scene.gltf(filepath=str(models/'scablands/folk.glb'))
        imported = set(bpy.context.scene.objects)-before
        roots = [o for o in imported if o.name in ('auntie-solder root','ash-man-raider-1 root')]
        assert len(roots)==2, 'Both story folk roots must be in the shipped family'
        selected = []
        for parent in roots:
            members = [parent,*parent.children_recursive]
            skin = next(o for o in members if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers))
            names = {re.sub(r'\.\d+$','',g.name):g.name for g in skin.vertex_groups}
            skin.vertex_groups.clear()
            skin.data = body.data.copy()
            for group in body.vertex_groups:
                skin.vertex_groups.new(name=names[re.sub(r'\.\d+$','',group.name)])
            if parent.name == 'ash-man-raider-1 root':
                for garment in members:
                    if garment.type != 'MESH' or garment is skin:
                        continue
                    # The old boxes were placed well ahead of the old body.
                    # Seat the same goggles and scarf on the repaired face,
                    # and let the split coat follow the legs in shallow folds.
                    mesh = bmesh.new()
                    mesh.from_mesh(garment.data)
                    bmesh.ops.subdivide_edges(mesh,
                        edges=[e for e in mesh.edges if e.calc_length() > .14],
                        cuts=2, use_grid_fill=True)
                    mesh.to_mesh(garment.data)
                    mesh.free()
                    to_root = parent.matrix_world.inverted() @ garment.matrix_world
                    from_root = to_root.inverted()
                    for vertex in garment.data.vertices:
                        point = to_root @ vertex.co
                        if point.z > 1.70:
                            point.x *= .70
                            point.y += .08
                            point.z -= .10
                        elif point.z > 1.4:
                            point.y += .14+.10*(point.x/.20)**2
                            point.x *= .80
                            point.z -= .03
                        else:
                            fall = max(0,min(1,(1.2-point.z)/.9))
                            point.x *= .90
                            if point.y < -.17:
                                point.y = -.15+(point.y+.20)*.2
                            elif point.y < 0:
                                point.y = -.13+(point.y+.13)*.12
                            else:
                                point.y = .16+(point.y-.16)*.12
                            point.y += .018*math.sin(point.z*11+point.x*24)*fall
                            point.z += .014*math.sin(point.x*31)*fall
                        vertex.co = from_root @ point
                    garment.data.update()
                    cloth = set()
                    for i, old in enumerate(garment.data.materials):
                        if 'cloth' not in old.name and 'workwear' not in old.name:
                            continue
                        cloth.add(i)
                        worn = mat.copy()
                        worn.name = old.name+' photographed folds'
                        # Keep the grey coat and soot scarf, with photographed
                        # fabric grain rather than a second picture of an arm.
                        textile = image.copy()
                        colour = pixels.copy()
                        light = colour[:,:,:3] @ np.array((.2126,.7152,.0722))
                        tint = (.32,.33,.33) if 'workwear' in old.name else (.75,.80,.82)
                        colour[:,:,:3] = light[:,:,None]*np.array(tint)
                        textile.pixels.foreach_set(colour.ravel())
                        textile.filepath_raw = str(directory/('cloth-'+str(i)+'.png'))
                        textile.save()
                        textile.pack()
                        next(n for n in worn.node_tree.nodes if n.type=='TEX_IMAGE').image = textile
                        garment.data.materials[i] = worn
                    uv = garment.data.uv_layers.active
                    for face in garment.data.polygons:
                        if face.material_index not in cloth:
                            continue
                        face.use_smooth = True
                        for index in face.loop_indices:
                            point = to_root @ garment.data.vertices[garment.data.loops[index].vertex_index].co
                            panel = 0
                            view = views[panel]
                            px = 50+27*(.5+.5*math.sin(point.x*9))
                            py = 405+140*max(0,min(1,(1.22-point.z)))
                            u,v = view.photo.uv(px,py)
                            uv.data[index].uv = ((offsets[panel]+u*view.photo.image_w)/atlas_width,
                                                 v*view.photo.image_h/atlas_height)
            selected.extend(members)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in selected:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = selected[0]
    output.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(output/(identity+'.glb')),use_selection=True,
        export_format='GLB',export_yup=True,export_animations=False,export_image_format='JPEG',export_image_quality=93)
    print('STORY BODY',identity,'vertices',len(body.data.vertices),'height',height)


scratch = root/'.qa-dist'
scratch.mkdir(exist_ok=True)
with TemporaryDirectory(dir=scratch) as folder:
    for name in people:
        build(name,Path(folder))
