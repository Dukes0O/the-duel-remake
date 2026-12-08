"""CLOSED to new people (Kyle, 8 December 2026): add no person to this file. A person is built on the jointed base
body by docs/ART_LINE.md, "A person, whole, before any detail", and tools/test-people-whole.mjs fails a new reader
of this figure or a new person drawn on it. This file is deleted with its last person (RETIRED-METHODS-AUDIT, P2).

Recreate the near carved Rook used by the seven original Scablands folk.

The released fighter has its own jointed body. This private donor keeps the
folk build reproducible until their own fitting card replaces these costumes.
"""
import math
from collections import deque
from pathlib import Path
from tempfile import TemporaryDirectory

import bmesh
import bpy
import numpy as np
from crew_rig import bind_body, make_rig
from crew_shell import clip_trunk_outline
from hull_model import View, carve_hull, largest_part, occupancy
from photo_model import Photo, tidy


def atlas_for(name, views, crown, sole, scratch):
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
    image.filepath_raw = str(scratch / (name+'-color.png'))
    image.file_format = 'PNG'
    image.save()
    image.pack()
    # The same UV set has a surface map: cloth is dry, leather smoother, and
    # Woven variation in the donor's clothing
    # is roughness only; it does not paint artificial highlights into albedo.
    yy,xx=np.indices((1024,1024))
    rough=np.full((1024,1024),.89,dtype=np.float32)
    rough[(yy>460)&(yy<560)]=.69
    rough[yy>870]=.70
    metal=np.zeros((1024,1024),dtype=np.float32)
    rough+=.025*np.sin(xx*1.9+yy*.4)*np.sin(yy*2.1)
    surface=np.ones((1024,1024,4),dtype=np.float32)
    surface[:,:,1]=rough;surface[:,:,2]=metal
    finish=bpy.data.images.new(name+'-surface-atlas',width=1024,height=1024,alpha=False)
    finish.colorspace_settings.name='Non-Color'
    finish.pixels.foreach_set(surface[::-1].reshape(-1))
    finish.filepath_raw=str(scratch / (name+'-surface.png'));finish.file_format='PNG'
    finish.save();finish.pack()
    return image, finish, bounds


# Empty pixels enclosed by a sleeve and the torso in each front crop (sheet coordinates).
ARM_AIR = (45, 181)
ARM_SEAMS = (55, 174)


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
            seeds += [(310, x-left) for x in ARM_AIR]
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
            across = x if index == 0 else z if index == 1 else -x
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
    for sign, seam in zip((-1,1), ARM_SEAMS):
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
            # Remove single-row profile noise before carving a continuous flank.
            back_pixels=np.median(np.lib.stride_tricks.sliding_window_view(
                np.pad(back_pixels,4,mode='edge'),9),axis=1)
            back_pixels=np.convolve(np.pad(back_pixels,8,mode='edge'),np.ones(17)/17,mode='valid')
            rear = (back_pixels[rows]-(crops[1][2]-crops[1][0]))*scale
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
            for _ in range(5):
                grown=trunk_clearance.copy()
                for axis in range(3):
                    grown |= np.roll(trunk_clearance,1,axis) | np.roll(trunk_clearance,-1,axis)
                trunk_clearance=grown
        else:
            side_index=0 if label=='arm.L' else 1
            pit=armpits[side_index]
            line=boundaries[side_index]
            front_pixels=np.asarray(side_lo)*.10+np.asarray(side_hi)*.90
            forward=(front_pixels[rows]-(crops[1][2]-crops[1][0]))*scale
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


# The Scablands folk wear this three-strip atlas. The photographic backdrop
# audit reads the same crop coordinates without importing Blender.
DONOR_PHOTO = (1, 62, 650, 1.83, 1., [(0,215,112),(215,333,265),(333,534,437)])


def write_rook_donor(root):
    name = 'rook'
    sheet, crown, sole, height, wide, panels = DONOR_PHOTO
    target = root / 'art-build/scablands-folk/rook-donor.glb'
    target.parent.mkdir(parents=True, exist_ok=True)
    source = root / 'tools/blender/references/shared/wasteland-crew-1.png'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory(dir=target.parent) as scratch:
        body, views = photograph_body(name,sheet,crown,sole,height,panels,source,Path(scratch),4200)
        texture, surface_texture, crops = atlas_for(name,views,crown,sole,Path(scratch))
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
    # packed colour/surface atlas for this private near body.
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
    rig = make_rig(name, height, wide)
    body.parent = rig
    body.modifiers.new('Bound crew skin', 'ARMATURE').object = rig
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    body.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True,
                              export_yup=True, export_animations=False,
                              export_vertex_color='NAME', export_vertex_color_name='Flank shadow',
                              export_all_vertex_colors=False, export_skins=True,
                              export_materials='EXPORT', export_extras=True)
    return target
