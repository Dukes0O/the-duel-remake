"""Build a crew member's first-person arms from the jointed base body and their crew photograph.

Run in Blender with -- --root . --person rook --trial to inspect a candidate on the camera stand.
The released rig source supplies the mounts and motion, so rebuilding never reads the output file.
"""
import argparse
import json
import math
import os
import sys
import struct
import subprocess
import runpy
import time
import zipfile
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--person', default='rook')
parser.add_argument('--trial', action='store_true')
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
root = args.root.resolve()
trial = root / 'public/assets/models/wasteland/trial'
runtime = root / 'public/assets/models/wasteland/first-person/hands'
out = trial / f'arms-{args.person}.glb' if args.trial else runtime / f'{args.person}.glb'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(out)]}))
    raise SystemExit(0)

import bpy
import bmesh
import numpy as np
from mathutils import Quaternion, Vector

started = time.time()
LIBRARY = Path(os.environ.get('DUEL_ART_LIBRARY', 'C:/Users/kyleb/dev/art-library'))
BASE_ZIP = LIBRARY / 'quaternius-universal-base-characters-standard' / 'Standard.zip'
BASE_FOLDER = 'Universal Base Characters[Standard]/Base Characters/'
CACHE = root / 'art-build/people-arms/_base'      # ignored by git
FINGERS = ('index', 'middle', 'ring', 'pinky', 'thumb')

# Original pixels (left, top, right, bottom). Skin, glove, upper sleeve, cuff distance
# from elbow to wrist, and whether the glove covers the fingers. The two sleeveless
# tops stop above the elbow. Jax's coat covers the forearm; his exposed fingertip
# supplies his skin colour, with his own coat and glove from the same costume.
PEOPLE = {
    'rook': ('Male', 1, (279, 299, 290, 320), (287, 338, 307, 371), (247, 178, 283, 236), 0.63, False),
    'cinder': ('Female', 2, (248, 178, 273, 232), (267, 342, 292, 374), (294, 189, 309, 214), -0.60, False),
    'dune': ('Male', 2, (791, 303, 802, 320), (792, 348, 815, 376), (763, 177, 797, 241), 0.52, False),
    'jax': ('Male', 1, (1196, 374, 1199, 378), (1199, 333, 1218, 358), (1247, 179, 1287, 242), 0.93, True),
    'nell': ('Female', 1, (751, 195, 774, 244), (766, 337, 786, 376), (786, 190, 801, 223), -0.60, False),
    'odessa': ('Female', 1, (1799, 284, 1820, 316), (1810, 348, 1831, 378), (1788, 182, 1821, 234), 0.34, False),
    'tusk': ('Male', 2, (1777, 227, 1807, 263), (1753, 342, 1779, 371), (1784, 187, 1817, 211), 0.18, False),
    'wren': ('Female', 2, (1255, 284, 1266, 303), (1260, 345, 1286, 373), (1226, 184, 1253, 238), 0.42, False),
}
body_type, sheet_number, skin_box, glove_box, cloth_box, cuff, full_glove = PEOPLE[args.person]
skin_name = ('T_Superhero_Male_Ligh.png' if body_type=='Male' else
             'T_Superhero_Female_Dark_BaseColor.png' if args.person=='nell' else 'T_Superhero_Female_Light_BaseColor.png')
person = {'base':body_type, 'skin':'Textures/' + skin_name,
          'sheet':f'tools/blender/references/shared/wasteland-crew-{sheet_number}.png',
          'forearm_skin':skin_box, 'glove':glove_box, 'cloth':cloth_box, 'cuff':cuff,
          'sleeve':.007, 'cuff_roll':.012, 'glove_thick':.0025, 'finger_thick':1.12}
bpy.ops.wm.read_factory_settings(use_empty=True)


def unit(v):
    return v / max(np.linalg.norm(v), 1e-12)


def turn_between(a, b):
    return np.array(Vector(unit(a)).rotation_difference(Vector(unit(b))).to_matrix())


def stretch(direction, along, across=1.):
    """Scale by `along` in one direction and by `across` in the other two."""
    d = unit(direction)
    return across * np.eye(3) + (along - across) * np.outer(d, d)


def similarity(matrix3, base_point, target_point):
    out = np.eye(4)
    out[:3, :3] = matrix3
    out[:3, 3] = target_point - matrix3 @ base_point
    return out


def pixels_of(image):
    """Colours 0..1, top row first."""
    w, h = image.size
    flat = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(flat)
    return flat.reshape(h, w, 4)[::-1, :, :3].copy()


def resized(array, height, width):
    """Smooth resize (each new pixel is a blend of the four old pixels round it)."""
    h, w = array.shape[:2]
    ys = np.clip((np.arange(height) + .5) * h / height - .5, 0, h - 1)
    xs = np.clip((np.arange(width) + .5) * w / width - .5, 0, w - 1)
    y0, x0 = np.floor(ys).astype(int), np.floor(xs).astype(int)
    y1, x1 = np.minimum(y0 + 1, h - 1), np.minimum(x0 + 1, w - 1)
    fy, fx = (ys - y0)[:, None, None], (xs - x0)[None, :, None]
    top = array[y0][:, x0] * (1 - fx) + array[y0][:, x1] * fx
    bottom = array[y1][:, x0] * (1 - fx) + array[y1][:, x1] * fx
    return top * (1 - fy) + bottom * fy


def new_image(name, array):
    h, w = array.shape[:2]
    image = bpy.data.images.new(name, w, h, alpha=False)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(array, 0, 1)[::-1]
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image


def material_for(name, image):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Roughness'].default_value = .86
    shader.inputs['Metallic'].default_value = 0
    shader.inputs['Specular IOR Level'].default_value = .24
    picture = material.node_tree.nodes.new('ShaderNodeTexImage')
    picture.image = image
    material.node_tree.links.new(picture.outputs['Color'], shader.inputs['Base Color'])
    return material


# ---------------------------------------------------------------------------
# The base body

if not BASE_ZIP.exists():
    raise SystemExit(f'people-arms: base library not found at {BASE_ZIP}; set DUEL_ART_LIBRARY')
archive = zipfile.ZipFile(BASE_ZIP)
CACHE.mkdir(parents=True, exist_ok=True)
gltf = CACHE / f"{person['base']}.gltf"
if not gltf.exists():
    stem = f"{BASE_FOLDER}Godot - UE/Superhero_{person['base']}_FullBody"
    data = json.loads(archive.read(stem + '.gltf'))
    for key in ('images', 'textures', 'samplers'):
        data.pop(key, None)
    for entry in data.get('materials', []):
        for key in ('baseColorTexture', 'metallicRoughnessTexture'):
            entry.get('pbrMetallicRoughness', {}).pop(key, None)
        for key in ('normalTexture', 'occlusionTexture', 'emissiveTexture'):
            entry.pop(key, None)
    uri = data['buffers'][0]['uri']
    (CACHE / uri).write_bytes(archive.read(stem.rsplit('/', 1)[0] + '/' + uri))
    gltf.write_text(json.dumps(data))
skin_file = CACHE / Path(person['skin']).name
if not skin_file.exists():
    skin_file.write_bytes(archive.read(BASE_FOLDER + person['skin']))

bpy.ops.import_scene.gltf(filepath=str(gltf), merge_vertices=True)
base_rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
# A long triangle crossing the edge of a glove paints a point of leather down the arm.
# Cut rings into the actual base mesh before assigning the photographed surfaces.
edit=bmesh.new()
edit.from_mesh(body.data)
to_mesh=body.matrix_world.inverted() @ base_rig.matrix_world
for suffix in ('l','r'):
    wrist=to_mesh @ base_rig.data.bones[f'hand_{suffix}'].head_local
    elbow=to_mesh @ base_rig.data.bones[f'lowerarm_{suffix}'].head_local
    line=wrist-elbow
    direction=line.normalized()
    for at in (cuff-.10,cuff,.86):
        center=elbow+line*at
        local=[face for face in edit.faces if (face.calc_center_median()-center).length < .19]
        geometry=set(local)
        geometry.update(edge for face in local for edge in face.edges)
        geometry.update(vertex for face in local for vertex in face.verts)
        bmesh.ops.bisect_plane(edit,geom=list(geometry),dist=1e-6,plane_co=center,plane_no=direction)
edit.to_mesh(body.data)
edit.free()
body.data.update()
count = len(body.data.vertices)
points = np.array([body.matrix_world @ v.co for v in body.data.vertices])
group_names = {g.index: g.name for g in body.vertex_groups}
weights = {}
for vertex in body.data.vertices:
    for g in vertex.groups:
        weights.setdefault(group_names[g.group], np.zeros(count))[vertex.index] = g.weight
head = {b.name: np.array(base_rig.matrix_world @ b.head_local) for b in base_rig.data.bones}
tail = {b.name: np.array(base_rig.matrix_world @ b.tail_local) for b in base_rig.data.bones}
base_faces = [tuple(p.vertices) for p in body.data.polygons]
base_uv = np.array([body.data.uv_layers[0].data[i].uv[:] for p in body.data.polygons for i in p.loop_indices])
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

# ---------------------------------------------------------------------------
# Today's first-person file: its joints, mounts and movements are kept as they are

gear = runpy.run_path(str(root / 'tools/blender/first-person-gear.py'))
_, definitions = gear['hand_geometry'](args.person, gear['CREW'][args.person])
hands = gear['armature'](args.person + ' first-person hands', definitions)
bpy.context.scene.render.fps = 60
for label, duration in gear['CLIPS'].items():
    gear['add_action'](hands, label, duration, lambda phase, label=label: gear['hands_pose'](hands, label, phase),
                       32 if label == 'repair' else 16)
hands.animation_data.action = None
for bone in hands.pose.bones:
    bone.matrix_basis.identity()
bpy.context.view_layer.update()
world = hands.matrix_world
joint = {b.name: np.array(world @ b.head_local) for b in hands.data.bones}
# The released sleeve bends at these elbows, then leaves the bottom corners of the camera.
sleeve_from = {side: np.array(gear['bv']((sign * .35, -.43, z))) for side, sign, z in [('R', 1, -.27), ('L', -1, -.39)]}


def hand_frame(wrist, knuckles):
    """Axes of a hand: towards the knuckles, towards the index finger's side, and the third."""
    ahead = unit(np.mean(knuckles[:4], axis=0) - wrist)
    across = knuckles[0] - knuckles[3]
    across = unit(across - across.dot(ahead) * ahead)
    return np.column_stack((ahead, across, np.cross(ahead, across)))


def is_right_hand(letter):
    """On a right hand, towards-the-knuckles crossed with towards-the-index points out of the back."""
    knuckles = [joint[f'finger_{n}_0_{letter}'] for n in FINGERS]
    frame = hand_frame(joint[f'wrist_{letter}'], knuckles)
    curl = np.mean([joint[f'finger_{n}_2_{letter}'] for n in FINGERS[:4]], axis=0) - np.mean(knuckles[:4], axis=0)
    return frame[:, 2].dot(curl) < 0


letters = {('r' if is_right_hand(letter) else 'l'): letter for letter in 'LR'}
if set(letters) != {'l', 'r'}:
    raise SystemExit("people-arms: today's file does not hold one right hand and one left hand")

# ---------------------------------------------------------------------------
# The pictures: skin with the glove beside it, and the sleeve's cloth

sheet = pixels_of(bpy.data.images.load(str(root / person['sheet'])))


def box(name):
    left, top, right, bottom = person[name]
    return sheet[top:bottom, left:right]


skin_whole = pixels_of(bpy.data.images.load(str(skin_file)))
cloth = box('cloth')
# A patch that repeats without a visible join: towards its edges it fades into a copy of itself
# moved half way across, so each edge shows the cloth from the patch's middle.
ys, xs = np.mgrid[0:cloth.shape[0], 0:cloth.shape[1]]
inside = np.minimum(np.minimum(ys, cloth.shape[0] - 1 - ys) / (cloth.shape[0] / 4),
                    np.minimum(xs, cloth.shape[1] - 1 - xs) / (cloth.shape[1] / 4)).clip(0, 1)[..., None]
cloth = cloth * inside + np.roll(cloth, (cloth.shape[0] // 2, cloth.shape[1] // 2), axis=(0, 1)) * (1 - inside)


# ---------------------------------------------------------------------------
# Each arm

report, arms, tiles_of, kinds_of, tile_uv = {}, [], {}, {}, {}
for suffix, letter in sorted(letters.items()):
    chain = [f'upperarm_{suffix}', f'lowerarm_{suffix}', f'hand_{suffix}'] + [
        f'{n}_0{i}_{suffix}' for n in FINGERS for i in (1, 2, 3)] + [f'{n}_04_leaf_{suffix}' for n in FINGERS]
    chain = [name for name in chain if name in weights]
    total = sum(weights[name] for name in chain)
    keep = total >= .5
    wrist_was, elbow_was = head[f'hand_{suffix}'], head[f'lowerarm_{suffix}']
    knuckles_was = [head[f'{n}_01_{suffix}'] for n in FINGERS]
    frame_was = hand_frame(wrist_was, knuckles_was)
    wrist = joint[f'wrist_{letter}']
    knuckles = [joint[f'finger_{n}_0_{letter}'] for n in FINGERS]
    frame = hand_frame(wrist, knuckles)
    size = np.linalg.norm(np.mean(knuckles[:4], axis=0) - wrist) / np.linalg.norm(np.mean(knuckles_was[:4], axis=0) - wrist_was)
    # The palm is as long as today's wrist is from its knuckles and as wide as today's knuckles are apart.
    wide = np.linalg.norm(knuckles[0] - knuckles[3]) / np.linalg.norm(knuckles_was[0] - knuckles_was[3])
    turn = frame @ frame_was.T
    palm_fit = frame_was @ np.diag((size, wide, (size + wide) / 2)) @ frame_was.T
    moves = {f'hand_{suffix}': similarity(turn @ palm_fit, wrist_was, wrist)}
    # The forearm leaves the wrist along today's sleeve, and the upper arm carries straight on.
    along = turn_between(turn @ (wrist_was - elbow_was), wrist - sleeve_from[letter]) @ turn
    fore_scale = np.linalg.norm(wrist - sleeve_from[letter]) / np.linalg.norm(wrist_was - elbow_was)
    moves[f'lowerarm_{suffix}'] = similarity(along @ stretch(wrist_was - elbow_was, fore_scale, 1.13 * size), wrist_was, wrist)
    # A hand held out in front is further from the eye than an arm is long. The upper arm, which
    # is all sleeve, is drawn out until its cut end is past the end of today's sleeve, out of view.
    shoulder_was = head[f'upperarm_{suffix}']
    fore_len, upper_len = size * np.linalg.norm(wrist_was - elbow_was), size * np.linalg.norm(elbow_was - shoulder_was)
    longer = max(1., (.70 - fore_len) / upper_len)
    elbow = (moves[f'lowerarm_{suffix}'] @ np.r_[elbow_was, 1])[:3]
    shoulder_turn = turn_between(along @ (elbow_was - shoulder_was), wrist - elbow) @ along
    moves[f'upperarm_{suffix}'] = similarity(size * shoulder_turn @ stretch(elbow_was - shoulder_was, longer), elbow_was, elbow)
    target = {}
    for n in FINGERS:
        was = [head[f'{n}_0{i}_{suffix}'] for i in (1, 2, 3)]
        was.append(head.get(f'{n}_04_leaf_{suffix}', tail[f'{n}_03_{suffix}']))
        now = [joint[f'finger_{n}_{i}_{letter}'] for i in (0, 1, 2)]
        # The fingertip carries on round the same bend as the joint before it.
        bend = turn_between(now[1] - now[0], now[2] - now[1])
        now.append(now[2] + bend @ unit(now[2] - now[1]) * size * np.linalg.norm(was[3] - was[2]))
        for i in range(3):
            bone = f'{n}_0{i + 1}_{suffix}'
            # Each finger bone is as long as today's joints are apart, and as thick as the palm is wide for it.
            fit = stretch(was[i + 1] - was[i], np.linalg.norm(now[i + 1] - now[i]) / np.linalg.norm(was[i + 1] - was[i]),
                          wide * person['finger_thick'])
            moves[bone] = similarity(turn_between(turn @ (was[i + 1] - was[i]), now[i + 1] - now[i]) @ turn @ fit, was[i], now[i])
            target[bone] = f'finger_{n}_{i}_{letter}'
        moves[f'{n}_04_leaf_{suffix}'] = moves[f'{n}_03_{suffix}']
        target[f'{n}_04_leaf_{suffix}'] = f'finger_{n}_2_{letter}'
    for name in (f'hand_{suffix}', f'lowerarm_{suffix}', f'upperarm_{suffix}'):
        target[name] = f'wrist_{letter}'

    homogeneous = np.c_[points, np.ones(count)]
    moved = sum((homogeneous @ moves[name].T)[:, :3] * weights[name][:, None] for name in chain) / np.maximum(total, 1e-9)[:, None]

    # What each point wears, read on the base body before it is posed.
    forearm = unit(wrist_was - elbow_was)
    down_forearm = (points - elbow_was) @ forearm / np.linalg.norm(wrist_was - elbow_was)
    on_fingers = sum(weights[name] for name in chain if name.split('_')[0] in FINGERS)
    on_hand = weights[f'hand_{suffix}'] + on_fingers
    sleeve = (down_forearm < person['cuff']) & (on_hand < .1)
    glove = (weights[f'hand_{suffix}'] >= .35) | ((down_forearm > .86) & (on_hand < .5))
    # Rook's glove covers the palm and first two finger bones. Only the photographed
    # ends of the digits show skin; a glove cut at the first joint reads as a bare hand.
    for n in FINGERS:
        for section in (1,2):
            name=f'{n}_0{section}_{suffix}'
            if name in weights:
                glove |= weights[name] > .32
        end=head[f'{n}_03_{suffix}']
        leaf=head.get(f'{n}_04_leaf_{suffix}', tail[f'{n}_03_{suffix}'])
        reach=leaf-end
        part=(points-end) @ reach / max(reach @ reach, 1e-10)
        glove |= (weights.get(f'{n}_03_{suffix}', 0)>.30) & (part < .28)
    if full_glove:
        glove |= on_fingers > .1

    index = -np.ones(count, int)
    index[keep] = np.arange(keep.sum())
    faces, uvs, kinds, tiles, offset = [], [], [], [], 0
    for face in base_faces:
        corners = list(face)
        if keep[corners].all():
            faces.append(tuple(int(i) for i in index[corners]))
            uvs.append(base_uv[offset:offset + len(face)])
            station = down_forearm[corners].mean()
            hand_weight = on_hand[corners].mean()
            is_cloth = station < person['cuff'] and hand_weight < .1
            is_glove = station > .86 if hand_weight < .1 else glove[corners].mean() > .5
            kinds.append(2 if is_cloth else 1 if is_glove else 0)
            tiles.append((letter, 'hand' if on_hand[corners].mean() >= .5 else 'arm'))
        offset += len(face)
    mesh = bpy.data.meshes.new(f'arm-{letter}')
    mesh.from_pydata(moved[keep].tolist(), [], faces)
    mesh.update()
    obj = bpy.data.objects.new(f'arm-{letter}', mesh)
    bpy.context.scene.collection.objects.link(obj)
    # Cloth and leather stand off the skin; the rolled cuff stands off furthest.
    lift = np.where(sleeve, np.where(down_forearm > person['cuff'] - .14, person['cuff_roll'], person['sleeve']),
                    np.where(glove, person['glove_thick'], 0))[keep]
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    # The base body stores a point twice wherever its picture has a seam. Both copies take one
    # shared direction, so that lifting the cloth opens no crack and the light shows no line.
    twins = {}
    for vertex in mesh.vertices:
        twins.setdefault(tuple(np.round(vertex.co, 5)), []).append(vertex.index)

    def shared_normals():
        normals = np.array([v.normal[:] for v in mesh.vertices])
        for group in twins.values():
            normals[group] = unit(normals[group].sum(axis=0))
        return normals
    for vertex, normal in zip(mesh.vertices, shared_normals()):
        vertex.co += Vector(normal) * float(lift[vertex.index])
    mesh.update()
    mesh.normals_split_custom_set_from_vertices(shared_normals().tolist())
    for name in sorted(set(target.values())):
        own = sum(weights[bone] for bone, to in target.items() if to == name and bone in weights)[keep] / total[keep]
        if name.startswith('wrist_'):
            # The cover at the shoulder stays put while a hand moves to another tool.
            root_weight = own * .52 * (1 - np.clip(down_forearm[keep], 0, 1)) ** 1.2
            own = own - root_weight
            root_group = obj.vertex_groups.new(name='root')
            for i in np.flatnonzero(root_weight > .001):
                root_group.add([int(i)], float(root_weight[i]), 'REPLACE')
        group = obj.vertex_groups.new(name=name)
        for i in np.flatnonzero(own > .001):
            group.add([int(i)], float(own[i]), 'REPLACE')

    # Where each corner looks in the pictures.
    layer = mesh.uv_layers.new(name='UVMap')
    rest = points[keep]
    along_forearm = down_forearm[keep]
    hand_len = np.linalg.norm(np.mean(knuckles_was[:4], axis=0) - wrist_was)
    hand_wide = np.linalg.norm(knuckles_was[0] - knuckles_was[3])
    centre_line = (np.mean(knuckles_was[:4], axis=0) + wrist_was) / 2
    side_axis = unit(np.cross(forearm, (0, 0, 1)))
    third = np.cross(forearm, side_axis)
    for polygon, own_uv, kind, tile in zip(mesh.polygons, uvs, kinds, tiles):
        polygon.material_index = 1 if kind == 2 else 0
        if kind == 2:      # cloth: wrapped round the arm, repeating twice round and every 17 cm along
            local = [rest[mesh.loops[loop].vertex_index] - elbow_was for loop in polygon.loop_indices]
            round_arm = np.array([math.atan2(p @ third, p @ side_axis) / math.tau * 2 for p in local])
            round_arm[round_arm < round_arm.max() - 1] += 2      # a face across the join stays in one piece
            for loop, u, p in zip(polygon.loop_indices, round_arm, local):
                layer.data[loop].uv = (float(u), float(p @ forearm) / .17)
            continue
        for loop, uv in zip(polygon.loop_indices, own_uv):
            at = rest[mesh.loops[loop].vertex_index]
            if kind == 1:    # glove: the photographed back of the glove, laid flat over back and palm
                u = np.clip(((at - centre_line) @ frame_was[:, 1]) / (hand_wide * 1.5) + .5, .03, .97)
                v = np.clip(((at - wrist_was) @ frame_was[:, 0] + .22 * hand_len) / (hand_len * 1.25), .03, .97)
                layer.data[loop].uv = (u, v)     # placed in the picture below, once the skin's size is known
            elif tile[1]=='arm':
                delta = at - elbow_was
                angle = math.atan2(delta @ third, delta @ side_axis)
                layer.data[loop].uv = (.5 + .47 * math.sin(angle), np.clip(along_forearm[mesh.loops[loop].vertex_index], .01, .99))
            else:
                layer.data[loop].uv = (float(uv[0]), float(uv[1]))
                tile_uv.setdefault(tile, []).append(uv)
    kinds_of[obj.name], tiles_of[obj.name] = kinds, tiles
    arms.append(obj)
    report[letter] = {'base_side': suffix, 'triangles': sum(len(f) - 2 for f in faces), 'palm_length': round(float(size), 3),
                      'palm_width': round(float(wide), 3), 'upper_arm_drawn_out': round(float(longer), 2)}

# The skin picture. The base body paints each hand and each forearm in its own patch of one large
# picture; only those four patches are kept, each at about its own size, with the glove beside them.
WIDE, HIGH = 1024, 1024
PLACES = {('L', 'hand'): (0, 0, 384, 640), ('R', 'hand'): (384, 0, 384, 640),
          ('L', 'arm'): (768, 0, 256, 192), ('R', 'arm'): (768, 192, 256, 192), 'glove': (768, 384, 256, 256)}
light = box('forearm_skin').reshape(-1, 3)
tone = np.median(light, axis=0)     # the skin between the tattoo's lines
rows, cols = skin_whole.shape[:2]
picture = np.zeros((HIGH, WIDE, 3), dtype=np.float32)
picture[:] = tone
bounds, patches = {}, {}
for tile, found in tile_uv.items():
    found = np.vstack(found)
    u0, u1 = max(0, found[:, 0].min() - .004), min(1, found[:, 0].max() + .004)
    v0, v1 = max(0, found[:, 1].min() - .004), min(1, found[:, 1].max() + .004)     # 1 is the picture's top row
    bounds[tile] = (u0, u1, v0, v1)
    patches[tile] = skin_whole[int((1 - v1) * rows):int(math.ceil((1 - v0) * rows)), int(u0 * cols):int(math.ceil(u1 * cols))]
painted = np.vstack([patch.reshape(-1, 3) for patch in patches.values()])
gain = tone / np.maximum(.001, np.median(painted, axis=0))
for letter in 'LR':
    x,y,w,h = PLACES[(letter,'arm')]
    picture[y:y+h,x:x+w] = resized(box('forearm_skin'), h, w)
    bounds[(letter,'arm')] = (0,1,0,1)
for tile, patch in patches.items():
    x, y, w, h = PLACES[tile]
    picture[y:y + h, x:x + w] = np.clip(resized(patch, h, w) * gain, 0, 1)
x, y, w, h = PLACES['glove']
picture[y:y + h, x:x + w] = resized(box('glove'), h, w)      # the wrist is at the top of the photograph
# The lower part of the atlas repeats the photographed cloth three times round and four along.
picture[640:] = np.tile(resized(cloth, 96, 342), (4, 3, 1))[:, :WIDE]
skin_material = material_for(f'{args.person} skin and glove', new_image(f'{args.person}-arms-skin', picture))
for obj in arms:
    layer = obj.data.uv_layers[0]
    for polygon, kind, tile in zip(obj.data.polygons, kinds_of[obj.name], tiles_of[obj.name]):
        for loop in polygon.loop_indices:
            u, v = layer.data[loop].uv
            if kind == 0:
                (u0, u1, v0, v1), (x, y, w, h) = bounds[tile], PLACES[tile]
                layer.data[loop].uv = ((x + (u - u0) / (u1 - u0) * w) / WIDE, 1 - (y + (v1 - v) / (v1 - v0) * h) / HIGH)
            elif kind == 1:    # v = 0 at the wrist, which is the patch's top row
                x, y, w, h = PLACES['glove']
                layer.data[loop].uv = ((x + u * w) / WIDE, 1 - (y + v * h) / HIGH)
            else:
                layer.data[loop].uv = ((u + 1) / 3, (v + 2) * 96 / HIGH)
        polygon.material_index = 0
    obj.data.materials.append(skin_material)

bpy.ops.object.select_all(action='DESELECT')
for obj in arms:
    obj.select_set(True)
bpy.context.view_layer.objects.active = arms[0]
bpy.ops.object.join()
mesh = arms[0]
mesh.name = mesh.data.name = f'{args.person} sleeves gloves fingers'
mesh['crewPhoto'] = args.person
# Preserve the finger joints and glove silhouette; simplify the broad sleeve and forearm first.
fixed = mesh.vertex_groups.new(name='detail weighting')
for vertex in mesh.data.vertices:
    finger = sum(g.weight for g in vertex.groups if mesh.vertex_groups[g.group].name.startswith('finger_'))
    fixed.add([vertex.index], min(1.0, finger), 'REPLACE')
simplify = mesh.modifiers.new('Reduced arm mesh', 'DECIMATE')
simplify.ratio = min(1., 3450 / sum(len(p.vertices) - 2 for p in mesh.data.polygons))
simplify.vertex_group = fixed.name
simplify.invert_vertex_group = True
simplify.vertex_group_factor = 2.0
bpy.ops.object.modifier_apply(modifier=simplify.name)
mesh.vertex_groups.remove(mesh.vertex_groups['detail weighting'])
mesh.parent = hands
mesh.matrix_parent_inverse = world.inverted()
mesh.modifiers.new('Armature', 'ARMATURE').object = hands
bpy.ops.object.select_all(action='DESELECT')
for obj in (hands, mesh):
    obj.select_set(True)
bpy.context.view_layer.objects.active = hands
bpy.context.scene.frame_set(1)
out.parent.mkdir(parents=True, exist_ok=True)
staging = out.with_name(out.stem + '.fitting.glb')
bpy.ops.export_scene.gltf(filepath=str(staging), export_format='GLB', use_selection=True, export_yup=True,
    export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
    export_skins=True, export_materials='EXPORT', export_extras=True,
    export_image_format='AUTO')
# Fit the ends of the fingers against the actual mounted game triangles. Bake the two native
# holds into the existing clips. Additional item fits remain relative to those two holds.
def fit_grips(path):
    relative = path.relative_to(root / 'public/assets/models/wasteland').with_suffix('').as_posix()
    measured = subprocess.run(['node', str(root / 'tools/blender/people-arm-contact.mjs'), relative, '--fit'],
                              cwd=root, check=True, capture_output=True, text=True)
    fits = json.loads(measured.stdout)['grips']
    raw = path.read_bytes()
    json_end = 20 + struct.unpack_from('<I', raw, 12)[0]
    scene = json.loads(raw[20:json_end])
    binary = bytearray(raw[json_end+8:])
    def quat(values):
        x,y,z,w = values
        return Quaternion((w,x,y,z))
    def xyzw(q):
        return (q.x,q.y,q.z,q.w)
    idle = (0.,0.,0.,1.)
    converted = {}
    for animation in scene['animations']:
        base = fits['wrench' if animation['name'] in ('wrench-idle','repair') else 'rpg']
        for channel in animation['channels']:
            target = channel['target']
            bone = scene['nodes'][target['node']]['name']
            if target['path'] != 'rotation' or bone not in base:
                continue
            sampler = animation['samplers'][channel['sampler']]
            source = sampler['output']
            key = (source, tuple(base[bone]))
            if key not in converted:
                accessor = scene['accessors'][source]
                assert accessor['type']=='VEC4' and accessor['componentType']==5126
                view = scene['bufferViews'][accessor['bufferView']]
                start = view.get('byteOffset',0) + accessor.get('byteOffset',0)
                cursor = len(binary)
                delta = quat(base[bone])
                for k in range(accessor['count']):
                    original = quat(struct.unpack_from('<4f',binary,start + k*view.get('byteStride',16)))
                    binary.extend(struct.pack('<4f', *xyzw(original @ delta)))
                new_view = len(scene['bufferViews'])
                scene['bufferViews'].append({'buffer':0,'byteOffset':cursor,'byteLength':len(binary)-cursor})
                converted[key] = len(scene['accessors'])
                scene['accessors'].append({'bufferView':new_view, 'componentType':5126,
                                           'count':accessor['count'], 'type':'VEC4'})
            sampler['output'] = converted[key]
    item_fits = {}
    for item, wanted in fits.items():
        baseline = fits['rpg' if item in ('rpg','shock-charge') else 'wrench']
        offsets={}
        for name in sorted(set(wanted) | set(baseline)):
            delta = quat(baseline.get(name,idle)).inverted() @ quat(wanted.get(name,idle))
            if abs(delta.w)<.99999999:
                offsets[name]=[round(v,7) for v in xyzw(delta)]
        if offsets:
            item_fits[item]=offsets
    hand = next(n for n in scene['nodes'] if 'skin' in n)
    hand.setdefault('extras',{})['itemGrips']=item_fits
    scene['buffers'][0]['byteLength']=len(binary)
    description=json.dumps(scene,separators=(',',':')).encode()
    description+=b' ' * (-len(description)%4)
    binary.extend(b'\0' * (-len(binary)%4))
    length=28+len(description)+len(binary)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,length)+struct.pack('<I4s',len(description),b'JSON')+
                     description+struct.pack('<I4s',len(binary),b'BIN\0')+binary)

try:
    fit_grips(staging)
    staging.replace(out)
finally:
    # The exporter owns this disposable intermediate.
    staging.unlink(missing_ok=True)
print('PEOPLE ARMS', json.dumps({
    'person': args.person, 'file': str(out), 'bytes': out.stat().st_size,
    'triangles': sum(len(p.vertices) - 2 for p in mesh.data.polygons), 'arms': report,
    'seconds': round(time.time() - started, 1)}))
