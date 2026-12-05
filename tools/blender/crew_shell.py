"""Join overlapping pieces of clothing to the trunk or its own arm and keep the photographed surface."""
import heapq

import bpy
import bmesh
import numpy as np
from mathutils import Vector, geometry
from mathutils.bvhtree import BVHTree
from crew_rig import bind_body


def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def trim_islands(obj):
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    mesh.verts.ensure_lookup_table()
    unseen = set(mesh.verts)
    islands = []
    while unseen:
        todo = [unseen.pop()]
        members = []
        while todo:
            v = todo.pop()
            members.append(v)
            for e in v.link_edges:
                other = e.other_vert(v)
                if other in unseen:
                    unseen.remove(other)
                    todo.append(other)
        islands.append(members)
    islands.sort(key=len, reverse=True)
    if len(islands) > 1:
        print(obj.name, 'detached voxel islands', [(len(i), tuple(round(x, 3) for x in i[0].co)) for i in islands[1:8]])
        bmesh.ops.delete(mesh, geom=[v for members in islands[1:] for v in members], context='VERTS')
    mesh.to_mesh(obj.data)
    mesh.free()


def reduce(obj, target):
    activate(obj)
    obj.data.calc_loop_triangles()
    mod = obj.modifiers.new('Keep silhouette', 'DECIMATE')
    mod.ratio = min(1, target / len(obj.data.loop_triangles))
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)


def bake_lod(obj, source, points, triangles, labels, tree, panel_trees):
    mesh = obj.data
    mesh.calc_loop_triangles()
    uv = mesh.uv_layers.active or mesh.uv_layers.new(name='UVMap')
    ref = source.data.uv_layers.active.data
    for face in mesh.polygons:
        _, _, i, _ = tree.find_nearest(face.center)
        panel, local_indices = panel_trees[labels[i]]
        for loop in face.loop_indices:
            pt = mesh.vertices[mesh.loops[loop].vertex_index].co
            surface, _, j, _ = panel.find_nearest(pt)
            tri = triangles[local_indices[j]]
            coords = [Vector((*ref[k].uv, 0)) for k in tri.loops]
            p = geometry.barycentric_transform(surface, *(points[k] for k in tri.vertices), *coords)
            uv.data[loop].uv = (p.x, p.y)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))


def rigid_fittings(level, fittings, falloff):
    """Keep the hard surface on its joint and blend the cloth around its fastening."""
    for v in level.data.vertices:
        distances = [(tree.find_nearest(v.co)[3], bone) for tree, bone in fittings]
        distance, bone = min(distances)
        t = max(0., min(1., (distance-.004)/.34))
        rigid = 1-t*t*(3-2*t)
        if rigid <= 0:
            continue
        weights = {level.vertex_groups[g.group].name:g.weight*(1-rigid) for g in v.groups}
        # A belt may run between a chest pouch and a pelvis-mounted canister.
        # Let the nearest fittings share the band, continuously across its middle.
        around = {}
        if distance <= .004:
            around[bone] = 1.
        else:
            for d, joint in distances:
                value = (max(0., .344-d) / max(.0001, d-.004)) ** falloff
                around[joint] = around.get(joint, 0.) + value
        amount = sum(around.values())
        for joint, value in around.items():
            weights[joint] = weights.get(joint,0) + rigid * value / amount
        for index in [g.group for g in v.groups]:
            level.vertex_groups[index].remove([v.index])
        retained = sorted(weights.items(), key=lambda item:-item[1])[:4]
        total = sum(w for _,w in retained)
        for joint,w in retained:
            if w > 1.e-6:
                group = level.vertex_groups.get(joint) or level.vertex_groups.new(name=joint)
                group.add([v.index], w/total, 'REPLACE')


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


def projected_crossings(profile, edges, row):
    a, b = profile[edges[:,0]], profile[edges[:,1]]
    crosses = (a[:,1] <= row) != (b[:,1] <= row)
    a, b = a[crosses], b[crosses]
    t = (row-a[:,1]) / (b[:,1]-a[:,1])
    return edges[crosses], t, a[:,0]*(1-t) + b[:,0]*t


def photo_edge_fit(level, front, seams, spec):
    """Fit the inner sleeve and belt outline, keeping the studio between them open."""
    mesh = level.data
    mesh.calc_loop_triangles()
    position = np.array([tuple(v.co) for v in mesh.vertices])
    projected = np.column_stack((front.centre + position[:,0]/front.scale,
                                 front.ground - position[:,2]/front.scale))
    original = projected.copy()
    groups = [next((level.vertex_groups[g.group].name[-1] for g in v.groups if g.weight > .001
                    and level.vertex_groups[g.group].name.startswith(('upper_arm.','forearm.','hand.'))),
                   'trunk') for v in mesh.vertices]
    faces = np.array([tuple(tri.vertices) for tri in mesh.loop_triangles])
    pieces = {}
    for part in ('L','R','trunk'):
        picked = faces[np.array([groups[i] == part for i in faces[:,0]])]
        pairs = np.concatenate([picked[:,[0,1]],picked[:,[1,2]],picked[:,[2,0]]])
        pieces[part] = np.unique(np.sort(pairs,axis=1),axis=0)
    columns = np.arange(front.mask.shape[1])
    band = {side:np.arange(spec['arms'][side]['armpit'][1]-8,spec['tip_row']+3) for side in 'LR'}

    # A coarse triangle spans several photo rows. Revisit its interpolated rim
    # as the sleeves and fittings approach the independently measured outline.
    for _ in range(3):
        reference = projected.copy()
        for side, sign in [('L',-1),('R',1)]:
            rows = band[side]
            for part in (side,'trunk'):
                rim = []
                push = []
                direction = sign if part == 'trunk' else -sign
                for row in rows:
                    _, _, x = projected_crossings(reference,pieces[part],row)
                    seam = seams[side][row]
                    selected = columns[front.mask[row]]
                    sleeve = selected[(selected-seam)*sign > 0]
                    belt = selected[(selected-seam)*sign <= 0]
                    if not len(x) or not len(sleeve) or not len(belt):
                        rim.append((np.nan,np.nan))
                        push.append(np.nan)
                        continue
                    lo, hi = x.min(), x.max()
                    arm_edge = sleeve.max() if sign < 0 else sleeve.min()
                    cloth_edge = belt.min() if sign < 0 else belt.max()
                    target = arm_edge if part == side else cloth_edge
                    # Contacting layers share a little depth around the limb.
                    # A separately visible edge stops at its antialiased rim.
                    target += direction*(1.6 if abs(arm_edge-cloth_edge)<2 else .3)
                    distance = (target-(hi if direction>0 else lo))*direction
                    rim.append((lo,hi))
                    push.append(direction*max(0.,distance))
                lo, hi = np.array(rim).T
                good = np.isfinite(lo)
                if not np.any(good):
                    continue
                shifts = np.interp(rows,rows[good],np.array(push)[good])
                shifts = np.convolve(np.pad(shifts,2,mode='edge'),[.1,.2,.4,.2,.1],mode='valid')
                ix = np.unique(pieces[part])
                x, y = reference[ix].T
                low = np.interp(y,rows[good],lo[good])
                high = np.interp(y,rows[good],hi[good])
                if part == 'trunk':
                    edge = low if sign < 0 else high
                    share = np.clip((x-front.centre)*sign / np.maximum(1.,abs(edge-front.centre)),0,1)**2.5
                else:
                    across = (x-low) if sign < 0 else (high-x)
                    share = np.clip(across/np.maximum(3.,high-low),0,1)**1.6
                fade = np.clip((y-rows[0])/9,0,1)*np.clip((rows[-1]-y)/9,0,1)
                projected[ix,0] += np.clip(np.interp(y,rows,shifts),-10,12)*share*fade

    # A finger-width opening can be a single source pixel. Find every
    # originally open studio pixel between the two parts, including those a
    # majority filter erased. Limit the two endpoints of any crossing edge.
    delta = projected[:,0]-original[:,0]
    fraction = np.ones(len(delta))
    for side, sign in [('L',-1),('R',1)]:
        for row in band[side]:
            section = {p:projected_crossings(original,pieces[p],row) for p in (side,'trunk')}
            arm, cloth = section[side][2], section['trunk'][2]
            if not len(arm) or not len(cloth):
                continue
            left, right = (arm.max(),cloth.min()) if sign < 0 else (cloth.max(),arm.min())
            light = columns[front.studio_air[row] & (columns>left+.01) & (columns<right-.01)
                            & (abs(columns-seams[side][row])<18)]
            if not len(light):
                continue
            for part,(pairs,t,x) in section.items():
                direction = sign if part == 'trunk' else -sign
                limit = light.min()-.65 if direction>0 else light.max()+.65
                travel = (delta[pairs[:,0]]*(1-t)+delta[pairs[:,1]]*t)*direction
                room = (limit-x)*direction
                crossed = (travel>0)&(travel>room)
                if np.any(crossed):
                    share = np.clip(room[crossed]/travel[crossed],0,1)
                    for ends in pairs[crossed].T:
                        np.minimum.at(fraction,ends,share)
    strength = spec.get('garment_edge_share',1.)
    for vertex,shift,weight in zip(mesh.vertices,delta,fraction):
        vertex.co.x += shift*weight*front.scale*strength
    mesh.update()


def solid_arm(mesh, tree, points, step=.003):
    """Enclose the fitted sleeve and curled fingers between their two outer surfaces."""
    from hull_model import largest_part, voxel_surface
    coords = np.asarray(points, dtype=float)
    low, high = coords.min(0)-step, coords.max(0)+step
    xs = np.arange(low[0], high[0], step)
    heights = np.arange(low[2], high[2], step)
    depths = np.arange(-high[1], -low[1], step)
    solid = np.zeros((len(xs), len(heights), len(depths)), bool)
    for i, x in enumerate(xs):
        for j, z in enumerate(heights):
            front = tree.ray_cast((x,low[1]-step,z), (0,1,0))[0]
            back = tree.ray_cast((x,high[1]+step,z), (0,-1,0))[0]
            if front is not None and back is not None:
                solid[i,j] = (depths >= -back.y-step/2) & (depths <= -front.y+step/2)
    vertices, faces = voxel_surface(largest_part(solid), xs, heights, depths, step)
    mesh.clear_geometry()
    mesh.from_pydata(vertices, [], faces)
    mesh.update()


def bind_knee_plate(level, tree, labels, label, joint):
    """Carry the pad on its shin and ease the cloth along its attached backing."""
    mesh = level.data
    distances = [float('inf')]*len(mesh.vertices)
    frontier = []
    for vertex in mesh.vertices:
        _,_,face,gap = tree.find_nearest(vertex.co)
        if labels[face] == label and gap <= .013:
            distances[vertex.index] = 0.
            frontier.append((0.,vertex.index))
    # Follow the cloth and the leather backing. A distance through the air
    # behind the metal would incorrectly bind all the cloth on the other side.
    neighbours = [[] for _ in mesh.vertices]
    for edge in mesh.edges:
        a,b = edge.vertices
        length = (mesh.vertices[a].co-mesh.vertices[b].co).length
        neighbours[a].append((b,length))
        neighbours[b].append((a,length))
    heapq.heapify(frontier)
    reach = .40
    while frontier:
        distance,node = heapq.heappop(frontier)
        if distance != distances[node]:
            continue
        for other,length in neighbours[node]:
            following = distance + length
            if following < min(distances[other],reach):
                distances[other] = following
                heapq.heappush(frontier,(following,other))
    for vertex, distance in zip(mesh.vertices,distances):
        if distance >= reach:
            continue
        share = (1-distance/reach)**2
        weights = {level.vertex_groups[g.group].name:g.weight*(1-share) for g in vertex.groups}
        weights[joint] = weights.get(joint,0.)+share
        for group in [g.group for g in vertex.groups]:
            level.vertex_groups[group].remove([vertex.index])
        kept = sorted(weights.items(),key=lambda item:-item[1])[:4]
        total = sum(w for _,w in kept)
        for name,w in kept:
            if w > 1.e-6:
                group=level.vertex_groups.get(name) or level.vertex_groups.new(name=name)
                group.add([vertex.index],w/total,'REPLACE')


def bind_carved_neck(level, panels, fittings, chin, collar, mask_return):
    """Transfer the carved neck and jaw back through the reduced surface."""
    def smooth(t):
        t = max(0., min(1., t))
        return t*t*(3-2*t)
    for vertex in level.data.vertices:
        p = vertex.co
        if p.z < collar-.033:
            continue
        gap = min(tree.find_nearest(p)[3] for tree in panels)
        share = 1-smooth((gap-.004)/.045)
        if fittings:
            clearance = min(tree.find_nearest(p)[3] for tree,_ in fittings)
            # Preserve the hard surface of a mask, lens or strap.
            if mask_return:
                # The chin meets the gas mask. Ease the scarf into the chest
                # mount across the photographed return behind its filters.
                share *= smooth((clearance-.002)/mask_return)
            elif clearance < gap:
                share *= smooth((clearance-.003)/.025)
        if share < 1.e-5:
            continue
        share *= smooth((p.z-collar+.033)/.038)
        # The back of the neck meets the skull higher than the throat.
        jaw = smooth((p.z-collar-.009-.24*p.y)/max(.025,chin-collar-.009))
        weights = {level.vertex_groups[g.group].name:g.weight*(1-share) for g in vertex.groups}
        for group, portion in [('head',jaw),('neck',1-jaw)]:
            weights[group] = weights.get(group,0)+share*portion
        for group in [g.group for g in vertex.groups]:
            level.vertex_groups[group].remove([vertex.index])
        kept = sorted(weights.items(),key=lambda item:-item[1])[:4]
        total=sum(x for _,x in kept)
        for name, amount in kept:
            if amount > 1.e-6:
                group = level.vertex_groups.get(name) or level.vertex_groups.new(name=name)
                group.add([vertex.index],amount/total,'REPLACE')


def levels(source, name, height, rig_width, rigid, falloff=2., solid_limbs=(), near_parts=(4260,1040), neck_fit=None):
    material = source.data.materials[0]
    points = [v.co.copy() for v in source.data.vertices]
    source.data.calc_loop_triangles()
    pieces = {'trunk':[], 'L':[], 'R':[]}
    for tri in source.data.loop_triangles:
        v = source.data.vertices[tri.vertices[0]]
        names = [source.vertex_groups[g.group].name for g in v.groups if g.weight > .001]
        arm = next((n[-1] for n in names if n.startswith(('upper_arm.', 'forearm.', 'hand.'))), None)
        pieces[arm or 'trunk'].append(tri)
    lods = {'near':[], 'far':[]}
    for piece, triangles in pieces.items():
        vertices = [tuple(t.vertices) for t in triangles]
        tree = BVHTree.FromPolygons(points, vertices, all_triangles=True)
        attr = source.data.attributes['photo_part'].data
        labels = [attr[t.polygon_index].value for t in triangles]
        panel_trees = {}
        for label in set(labels):
            members = [i for i, val in enumerate(labels) if val == label]
            panel_trees[label] = (BVHTree.FromPolygons(points, [vertices[i] for i in members], all_triangles=True), members)
        mesh = bpy.data.meshes.new(piece)
        used = sorted(set(k for tri in vertices for k in tri))
        indices = {k:i for i,k in enumerate(used)}
        mesh.from_pydata([points[k] for k in used], [], [tuple(indices[k] for k in t) for t in vertices])
        obj = bpy.data.objects.new(piece, mesh)
        bpy.context.collection.objects.link(obj)
        activate(obj)
        work = bmesh.new()
        work.from_mesh(mesh)
        bmesh.ops.remove_doubles(work, verts=list(work.verts), dist=.00005)
        bmesh.ops.holes_fill(work, edges=[e for e in work.edges if e.is_boundary], sides=0)
        bmesh.ops.recalc_face_normals(work, faces=list(work.faces))
        work.to_mesh(mesh)
        work.free()
        mesh.remesh_voxel_size = .005 if piece == 'trunk' else .0028
        if piece in solid_limbs:
            solid_arm(mesh, tree, [points[k] for k in used])
            # When two fingertip voxels touch only at an edge, that edge has
            # four incident faces. Surface the sealed volume on a finer grid.
            mesh.remesh_voxel_size = .0026
            bpy.ops.object.voxel_remesh()
            smooth = obj.modifiers.new('Soften the arm surface', 'SMOOTH')
            smooth.iterations = 3
            smooth.factor = .66
            bpy.ops.object.modifier_apply(modifier=smooth.name)
        else:
            bpy.ops.object.voxel_remesh()
        trim_islands(obj)
        reduce(obj, near_parts[0] if piece == 'trunk' else near_parts[1])
        far = obj.copy()
        far.data = obj.data.copy()
        bpy.context.collection.objects.link(far)
        reduce(far, 1060 if piece == 'trunk' else 330)
        for lod, level in [('near',obj), ('far',far)]:
            bake_lod(level, source, points, triangles, labels, tree, panel_trees)
            if piece != 'trunk':
                level.vertex_groups.new(name='part_arm.'+piece).add(range(len(level.data.vertices)),1,'REPLACE')
            bind_body(level, height, rig_width, jointed=True)
            fittings = [(panel_trees[i][0], joint) for i,joint in rigid.items()
                        if i in panel_trees and not joint.startswith('shin.')]
            if fittings:
                rigid_fittings(level, fittings, falloff)
            if piece == 'trunk':
                for label,joint in rigid.items():
                    if not joint.startswith('shin.') or label not in panel_trees:
                        continue
                    bind_knee_plate(level,tree,labels,label,joint)
            if piece == 'trunk' and neck_fit:
                keys,chin,collar,mask_return = neck_fit
                bind_carved_neck(level,[panel_trees[key][0] for key in keys if key in panel_trees],
                                 fittings,chin,collar,mask_return)
            level.data.materials.clear()
            level.data.materials.append(material)
            lods[lod].append(level)
    result = []
    for lod, objects in lods.items():
        activate(objects[0])
        for level in objects:
            level.select_set(True)
        bpy.ops.object.join()
        obj = objects[0]
        obj.name = obj.data.name = name + '-' + lod
        obj['lod'] = lod
        obj['photographedBody'] = True
        result.append(obj)
    bpy.data.objects.remove(source, do_unlink=True)
    return result
