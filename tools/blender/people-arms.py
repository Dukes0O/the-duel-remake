"""Build a crew member's first-person arms from the jointed base body and their crew photograph.

Run in Blender with -- --root . --person rook to rebuild his game model.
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
parser.add_argument('--person', default='rook', choices=('rook','cinder','dune','tusk','wren','jax','nell','odessa'))
parser.add_argument('--paths-only', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
root = args.root.resolve()
runtime = root / 'public/assets/models/wasteland/first-person/hands'
out = runtime / f'{args.person}.glb'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(out)]}))
    raise SystemExit(0)

import bpy
import bmesh
import numpy as np
from mathutils import Vector

started = time.time()
LIBRARY = Path(os.environ.get('DUEL_ART_LIBRARY', 'C:/Users/kyleb/dev/art-library'))
BASE_ZIP = LIBRARY / 'quaternius-universal-base-characters-standard' / 'Standard.zip'
BASE_FOLDER = 'Universal Base Characters[Standard]/Base Characters/'
CACHE = root / 'art-build/people-arms/_base'      # ignored by git
FINGERS = ('index', 'middle', 'ring', 'pinky', 'thumb')

# Original pixels (left, top, right, bottom). Skin, glove, upper sleeve, cuff distance
# from elbow to wrist. All eight photographs show exposed fingertips. The two sleeveless
# tops stop above the elbow. Jax's coat ends above his bracer. His exposed fingertip
# supplies his skin colour, with his own coat and glove from the same costume.
PEOPLE = {
    'rook': ('Male', 1, (279, 299, 290, 320), (287, 338, 307, 371), (247, 178, 283, 236), 0.63),
    'cinder': ('Female', 2, (248, 178, 273, 232), (267, 342, 292, 374), (294, 189, 309, 214), 0.36),
    'dune': ('Male', 2, (791, 303, 802, 320), (792, 348, 815, 376), (763, 177, 797, 241), 0.52),
    'jax': ('Male', 1, (1196, 374, 1199, 378), (1199, 333, 1218, 358), (1247, 179, 1287, 242), 0.24),
    'nell': ('Female', 1, (751, 195, 774, 244), (766, 337, 786, 376), (786, 190, 801, 223), -0.60),
    'odessa': ('Female', 1, (1799, 284, 1820, 316), (1810, 348, 1831, 378), (1788, 182, 1821, 234), 0.34),
    'tusk': ('Male', 2, (1777, 227, 1807, 263), (1753, 342, 1779, 371), (1784, 187, 1817, 211), 0.18),
    'wren': ('Female', 2, (1255, 284, 1266, 303), (1260, 345, 1286, 373), (1226, 184, 1253, 238), 0.42),
}
# Position down the forearm where the photographed wrist leather begins;
# the broad Tusk gauntlet and Jax's laced forearm guard start farther up.
BRACER_START = {'tusk': .46, 'wren': .80, 'jax': .29, 'nell': .56, 'odessa': .78}
# Brass rims at photo rows 282, 301 and 321, between the upper and lower
# edges of Jax's right guard. The left guard is worn leather.
JAX_RIMS = [(.37,.003), (.575,.0025), (.795,.003)]
# Nell's leather straps sit at different heights on the two photographed guards.
NELL_STRAPS = {'l': (.49,.65), 'r': (.61,.73)}
FOREARM_WIDTH = {'cinder': 1.15, 'dune': .945, 'tusk': 1.54, 'wren': 1.34,
                 'jax': 1.34, 'nell': 1.27, 'odessa': 1.36}
body_type, sheet_number, skin_box, glove_box, cloth_box, cuff = PEOPLE[args.person]
skin_name = ('T_Superhero_Male_Ligh.png' if body_type=='Male' else
             'T_Superhero_Female_Dark_BaseColor.png' if args.person=='nell' else 'T_Superhero_Female_Light_BaseColor.png')
person = {'base':body_type, 'skin':'Textures/' + skin_name,
          'sheet':f'tools/blender/references/shared/wasteland-crew-{sheet_number}.png',
          'forearm_skin':skin_box, 'glove':glove_box, 'cloth':cloth_box, 'cuff':cuff,
          'sleeve':.007, 'cuff_roll':.012, 'glove_thick':.0025, 'finger_thick':1.12}
# Left and right are the wearer's sides. Jax wears a brass guard on his
# right and a shorter, dark leather guard below a longer left sleeve.
def garment_edges(suffix):
    if args.person == 'jax' and suffix == 'l':
        return .35,.37
    if args.person == 'nell' and suffix == 'l':
        # The left guard reaches farther up the bare forearm than the right.
        return cuff,.39
    return cuff,BRACER_START.get(args.person)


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


def new_image(name, array, is_data=False):
    h, w = array.shape[:2]
    image = bpy.data.images.new(name, w, h, alpha=False, is_data=is_data)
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
    shader.inputs['Specular IOR Level'].default_value = .18
    shader.inputs['Emission Color'].default_value = (.0022,.0019,.0014,1)
    shader.inputs['Emission Strength'].default_value = 1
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
    sleeve_end, bracer_start = garment_edges(suffix)
    cuts = [sleeve_end-.10, sleeve_end, .86]
    if bracer_start is not None:
        cuts.append(bracer_start)
    if args.person == 'cinder':
        cuts.extend([-.12, .68])
    elif args.person == 'dune':
        cuts.extend([.59, .81])
    if args.person == 'odessa':
        # Her shirt has a wide turn-up with two worn, rounded creases.
        cuts.extend(sleeve_end-offset for offset in (.14,.105,.075,.045,.018))
    if args.person == 'nell':
        for strap in NELL_STRAPS[suffix]:
            cuts.extend((strap-.022,strap,strap+.022))
    if args.person == 'nell' and suffix == 'l':
        cuts.extend([-.40,-.32])
    if args.person == 'jax' and suffix == 'r':
        for station, height in JAX_RIMS:
            cuts.extend((station-.022, station, station+.022))
    for at in sorted(cuts):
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
# Use the released wrists, mounts, thirty finger joints and eight movements.

gear = runpy.run_path(str(root / 'tools/blender/first-person-gear.py'))
definitions = gear['hand_definitions'](gear['CREW'][args.person])
# The base mesh follows the released fingers and both unchanged tool mounts.
released = json.loads((root/'tools/blender/people-arm-released-holds.json').read_text(encoding='utf-8'))['people'][args.person]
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
colour_file = root / 'tools/blender/people-arm-colours.json'
colour_registration = json.loads(colour_file.read_text())['people'].get(args.person)
elbow_height = {'cinder': -.49, 'dune': -.394, 'jax': -.471}.get(args.person, -.43)
right_elbow = (colour_registration or {}).get('forearmElbow', [.35,elbow_height,-.27])
sleeve_from = {'R': np.array(gear['bv'](right_elbow)),
               'L': np.array(gear['bv']((-right_elbow[0],right_elbow[1],-.39)))}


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
# ---------------------------------------------------------------------------
# Each arm

report, arms, tiles_of, kinds_of, tile_uv = {}, [], {}, {}, {}
for suffix, letter in sorted(letters.items()):
    sleeve_end, bracer_start = garment_edges(suffix)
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
    # Dune's 27-pixel forearm sits beside a 31-pixel palm in the photograph.
    forearm_width = FOREARM_WIDTH.get(args.person, 1.085)
    moves[f'lowerarm_{suffix}'] = similarity(along @ stretch(wrist_was - elbow_was, fore_scale, forearm_width * size), wrist_was, wrist)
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
        # The library's leaf is a joint marker. Fit the end of the visible skin
        # to the old mesh's tip, including the last piece beyond the third joint.
        leaf_weight = weights.get(f'{n}_04_leaf_{suffix}', np.zeros(count))
        distal = points[weights[f'{n}_03_{suffix}'] + leaf_weight > .55]
        reach = (distal - was[2]) @ unit(was[3]-was[2])
        was[3] = distal[reach >= reach.max()-.0003].mean(axis=0)
        tip = np.array(released['restTips'][letter+n]['point']) / 1000
        now.append(np.array(gear['bv'](tip)))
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
    # The base mesh has a thick pad behind each first knuckle. Shape its inner
    # surface around the carrying space; leave the joint centres and outer skin fixed.
    grip = gear['RPG_GRIP'].copy()
    if letter == 'L':
        grip.z -= .34
    centre = np.array(gear['bv'](grip))
    transverse = moved[:, :2] - centre[:2]
    radius = np.linalg.norm(transverse,axis=1)
    share = np.clip((on_hand-.35)/.60,0,1)
    # Wrist-bound palm skin must still reach narrow game props. The backs
    # of the fingers need the wider envelope; ease it into the palm itself.
    pad = np.clip((on_fingers-.12)/.64,0,1)
    # A triangle shared with the palm is still part of the proximal pad. Shape
    # both ends of that triangle; its flat interpolation otherwise cuts corners.
    neighbour = np.zeros(count, dtype=bool)
    for face in base_faces:
        if max(on_fingers[i] for i in face)>.48:
            neighbour[list(face)]=True
    pad = np.maximum(pad,neighbour.astype(float))
    back = np.clip(transverse[:,1] / np.maximum(radius,1e-8),0,1)
    inner = np.maximum(0., .019 + (.0175+.007*back**2)*pad - radius)
    # Keep the thumb cap registered to the old mesh when the fitted palm expands.
    distal_thumb = weights.get(f'thumb_03_{suffix}',0) + weights.get(f'thumb_04_leaf_{suffix}',0)
    share *= 1-np.clip(distal_thumb/.80,0,1)
    moved[:, :2] += transverse / np.maximum(radius[:,None],1e-8) * (inner*share)[:,None]

    # Shape the inner glove padding on the wrist without dragging the web
    # between the fingers when the finger joints turn.
    palm_normal = frame[:, 2].copy()
    finger_curl = np.mean([joint[f'finger_{n}_2_{letter}'] for n in FINGERS[:4]], axis=0) - np.mean(knuckles[:4], axis=0)
    if palm_normal.dot(finger_curl) < 0:
        palm_normal *= -1
    towards_grip = np.zeros_like(moved)
    towards_grip[:, :2] = -transverse / np.maximum(radius[:, None], 1e-8)
    front = np.clip((towards_grip @ palm_normal - .12) / .70, 0, 1)
    along_palm = (points - wrist_was) @ frame_was[:, 0]
    palm_length = np.linalg.norm(np.mean(knuckles_was[:4], axis=0) - wrist_was)
    palm_pad = np.clip((along_palm/palm_length-.22)/.40, 0, 1)*front
    palm_pad *= np.clip((weights[f'hand_{suffix}']-.35)/.6, 0, 1)*(1-on_fingers)**2
    moved += towards_grip*(palm_pad*np.clip(radius-.020, 0, .015))[:, None]

    sleeve = (down_forearm < sleeve_end) & (on_hand < .1)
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
            is_cloth = station < sleeve_end and hand_weight < .1
            is_glove = station > .86 if hand_weight < .1 else glove[corners].mean() > .5
            kind = 2 if is_cloth else 1 if is_glove else 0
            if args.person == 'cinder' and hand_weight < .1:
                # The upper arm is bare. A sleeve circles her elbow and a
                # separate leather bracer starts below the exposed forearm.
                if station < -.12 or sleeve_end <= station < .68:
                    kind = 3
            elif args.person == 'dune' and hand_weight < .1 and .59 <= station < .81:
                # Bare skin separates the rolled shirt and leather wrist wrap.
                kind = 3
            elif bracer_start is not None and hand_weight < .1:
                if bracer_start <= station < .86:
                    kind = 0
                elif args.person == 'nell' and station < bracer_start:
                    # Her photographed arm is bare from the shoulder to the bracer.
                    kind = 2
                    if letter == 'L' and -.40 <= station < -.32:
                        kind = 4
                elif sleeve_end <= station < bracer_start:
                    kind = 3
            kinds.append(kind)
            tiles.append((letter, 'hand' if on_hand[corners].mean() >= .5 else 'arm'))
        offset += len(face)
    mesh = bpy.data.meshes.new(f'arm-{letter}')
    mesh.from_pydata(moved[keep].tolist(), [], faces)
    mesh.update()
    obj = bpy.data.objects.new(f'arm-{letter}', mesh)
    bpy.context.scene.collection.objects.link(obj)
    # Cloth and leather stand off the skin; the rolled cuff stands off furthest.
    lift = np.where(sleeve, np.where(down_forearm > sleeve_end - .14, person['cuff_roll'], person['sleeve']),
                    np.where(glove, person['glove_thick'], 0))[keep]
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    if args.person == 'odessa':
        margin = sleeve_end-down_forearm[keep]
        for centre in (.105,.045):
            lift += .003*np.maximum(0,1-abs(margin-centre)/.03)*sleeve[keep]
    if args.person == 'nell':
        lift[sleeve[keep]] = 0
        station = down_forearm[keep]
        for strap in NELL_STRAPS[suffix]:
            lift += .0025*np.maximum(0,1-abs(station-strap)/.022)*(on_hand[keep]<.1)
        if letter == 'L':
            lift += .0016*((station>=-.40)&(station<=-.32)&(on_hand[keep]<.1))
    if args.person == 'jax' and letter == 'R':
        station = down_forearm[keep]
        for centre, height in JAX_RIMS:
            lift += height*np.maximum(0,1-abs(station-centre)/.022)*(on_hand[keep]<.1)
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
    normals = shared_normals()
    if args.person == 'wren':
        # Round the covered middle pads of Wren's short leather gloves. The
        # photograph leaves the ends exposed. Keep those ends and the joints fixed.
        for digit in FINGERS[:4]:
            joints = [joint[f'finger_{digit}_{i}_{letter}'] for i in (0,1,2)]
            proximal, middle = joints[1]-joints[0], joints[2]-joints[1]
            inner = unit(np.cross(np.cross(proximal,middle),middle))
            facing = np.clip(normals @ inner,0,1)
            pad_weight = weights[f'{digit}_02_{suffix}'][keep]
            lift += .0018*pad_weight*facing*glove[keep]
    for vertex, normal in zip(mesh.vertices, normals):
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
    palm_side = frame_was[:,2].copy()
    if np.dot(palm_side,knuckles_was[4]-centre_line)<0:
        palm_side *= -1
    for polygon, own_uv, kind, tile in zip(mesh.polygons, uvs, kinds, tiles):
        polygon.material_index = 1 if kind == 2 else 0
        if kind in (2,4):      # cloth: wrapped round the arm, repeating twice round and every 17 cm along
            local = [rest[mesh.loops[loop].vertex_index] - elbow_was for loop in polygon.loop_indices]
            round_arm = np.array([.5 + .48 * math.sin(math.atan2(p @ third, p @ side_axis)) for p in local])
            for loop, u, p in zip(polygon.loop_indices, round_arm, local):
                layer.data[loop].uv = (float(u), float(np.clip(.5 + (p @ forearm) / .65, .01, .99)))
            continue
        for loop, uv in zip(polygon.loop_indices, own_uv):
            at = rest[mesh.loops[loop].vertex_index]
            if kind == 1:    # glove: the photographed back of the glove, laid flat over back and palm
                u = np.clip(((at - centre_line) @ frame_was[:, 1]) / (hand_wide * 1.5) + .5, .03, .97)
                v = np.clip(((at - wrist_was) @ frame_was[:, 0] + .22 * hand_len) / (hand_len * 1.25), .03, .97)
                corners = rest[[mesh.loops[j].vertex_index for j in polygon.loop_indices[:3]]]
                faces_palm = np.dot(np.cross(corners[1]-corners[0],corners[2]-corners[0]),palm_side)>0
                layer.data[loop].uv = ((float(faces_palm)+u)*.5, v)
            elif args.person == 'nell' and kind == 0 and tile[1] == 'arm':
                # Line the photographed leather and buckle wear up with the end
                # of each guard. The source body's skin UV winds round the elbow.
                local = at-elbow_was
                station = (local @ forearm)/np.linalg.norm(wrist_was-elbow_was)
                fraction = np.clip((station-bracer_start)/(.86-bracer_start),0,1)
                angle = math.atan2(local @ third,local @ side_axis)
                layer.data[loop].uv = (.5+.48*math.sin(angle),float(fraction))
                tile_uv.setdefault(tile, []).append(uv)
            elif args.person == 'tusk' and letter == 'R' and kind == 3:
                # His photograph shows a faded tattoo on the exposed right forearm.
                local = at-elbow_was
                fraction = np.clip(((local @ forearm)/np.linalg.norm(wrist_was-elbow_was)-cuff)/(BRACER_START['tusk']-cuff), 0, 1)
                angle = math.atan2(local @ third, local @ side_axis)
                layer.data[loop].uv = (.5+.48*math.sin(angle/2), float(fraction))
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
if args.person == 'tusk':
    PLACES[('R', 'hand')] = (384, 0, 256, 640)
    PLACES['tattoo'] = (640, 0, 128, 160)
# The colours come from front-facing triangles of the selected crew GLB.
# new_image writes a byte-backed sRGB image, so supply the encoded texels.
def photographed_strip(stations, h, w, mirror=False):
    top, bottom = np.array(stations)
    y, x = np.mgrid[:h, :w]
    fraction = y / (h-1)
    left = top[0] + fraction*(bottom[0]-top[0])
    right = top[1] + fraction*(bottom[1]-top[1])
    across = 1-x/(w-1) if mirror else x/(w-1)
    px = np.rint(colour_registration['crop'] + left + across*(right-left)).astype(int)
    py = np.rint(top[2] + fraction*(bottom[2]-top[2])).astype(int)
    return sheet[py,px]

def body_tone(region, fallback):
    if not colour_registration:
        return fallback
    # The body carries baked photo lighting. Use the recorded difference from
    # its normal game camera to match the same material on the moving hand.
    offset = colour_registration.get('sameLightOffset', {}).get(region, [0, 0, 0])
    return (np.array(colour_registration['unlitRGB'][region], dtype=float) + offset) / 255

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
# Keep the base figure's fine shading, using only luminance; its source skin hue
# must not leak into a crew member's photographed fingertips.
base_luminance = np.maximum(.001, np.median(painted @ np.array([.2126,.7152,.0722])))
for tile, patch in patches.items():
    x, y, w, h = PLACES[tile]
    picture[y:y + h, x:x + w] = np.clip(tone * np.clip((resized(patch,h,w) @ np.array([.2126,.7152,.0722])) / base_luminance,.82,1.12)[...,None],0,1)
x, y, w, h = PLACES['glove']
# The photographs establish colour, not detail they do not contain. Draw
# leather pores, knuckle wear, backed seams and canvas threads at atlas size.
rng = np.random.default_rng(1841)
gy, gx = np.mgrid[:h,:w]
u = (gx % (w//2))/(w//2-1)
v = gy/(h-1)
back = gx < w//2
glove_tone = body_tone('glove', box('glove').mean(axis=(0,1)))
grain = rng.normal(0,.045,(h,w)) + resized(rng.normal(0,.055,(55,63,1)),h,w)[:,:,0]
knuckles = sum(np.exp(-((u-k)/.085)**2-((v-.86)/.12)**2) for k in (.26,.44,.60,.76))
seam_at = .14+.07*np.cos((v-.10)*np.pi)
seam = np.exp(-((u-seam_at)/.019)**2)
stitches = np.exp(-((u-seam_at-.025)/.012)**2)*(np.cos(gy*.53)>.15)
wear = back*(.19*knuckles-.18*seam+.20*stitches)
if colour_registration and 'gloveStrip' in colour_registration:
    # Keep the seam and worn edge from the back of this person's actual glove.
    # The palm retains the leather grain and folds authored above.
    leather_back = photographed_strip(colour_registration['gloveStrip'], h, w//2)
    value = leather_back @ np.array([.2126,.7152,.0722])
    contrast = value / max(.001,float(np.median(value)))
    wear[:, :w//2] += .60*(np.clip(contrast,.50,1.55)-1)
crease = np.exp(-((v-.20-.04*np.cos(u*3))/.022)**2)
leather = np.clip(1+grain+wear-.11*crease,.66,1.50)
picture[y:y+h,x:x+w] = glove_tone*leather[:,:,None]
cy,cx = np.mgrid[:HIGH-640,:WIDE]
weave = np.sin(cx*1.22+.30*np.sin(cy*.38))*np.cos(cy*1.37)
thread = .045*weave+.020*np.sin(cy*.46)+rng.normal(0,.022,weave.shape)
side_seam = np.exp(-((cx/WIDE-.76-.018*np.cos(cy/110))/.004)**2)
cloth = 1+thread-.16*side_seam+.09*side_seam*(np.sin(cy*.53)>.05)
if args.person == 'cinder':
    # Her elbow binding overlaps in broad dark turns, above the leather bracer.
    edge = (cy + .18*cx) % 67
    cloth = 1 + .55*thread-.24*np.exp(-((edge-3)/3.5)**2)+.12*np.exp(-((edge-9)/4.2)**2)
elif args.person == 'nell':
    # Use skin grain over the exposed upper arm; the woven material begins on her vest.
    cloth = 1 + rng.normal(0,.012,weave.shape) + .014*np.cos(cy/48)
elif args.person == 'dune':
    # Worn shirt twill remains visible between the raised sleeve seams.
    cloth += .030*np.sin(.82*cx+.64*cy) * np.sin(.39*cy)
if colour_registration and 'sleeveStrip' in colour_registration:
    # A larger region of the sleeve provides the fold pattern. The base grain
    # stays sharp and the rolled cuff lines up with its own edge on the mesh.
    fabric = photographed_strip(colour_registration['sleeveStrip'], cloth.shape[0], WIDE)
    fabric = fabric @ np.array([.2126,.7152,.0722])
    native_length = np.linalg.norm(wrist_was-elbow_was)
    station = ((1-np.arange(cloth.shape[0])/(cloth.shape[0]-1))-.5)*.65/native_length
    source_row = np.rint(np.clip((station+.55)/(cuff+.55),0,1)*(cloth.shape[0]-1)).astype(int)
    relief = np.clip(fabric[source_row] / max(.001,float(np.median(fabric))),.65,1.38)
    cloth *= .48+.52*relief

picture[640:] = body_tone('sleeve', box('cloth').mean(axis=(0,1)))*cloth[:,:,None]
if args.person == 'odessa':
    # At the turned hem the camera sees the pale reverse of her mustard shirt.
    painted = photographed_strip(colour_registration['cuffStrip'], cloth.shape[0], WIDE)
    texture = painted @ np.array([.2126,.7152,.0722])
    texture /= max(.001,float(np.median(texture)))
    selected = (station >= cuff-.14) & (station <= cuff+.01)
    local_row = np.rint(np.clip((station-(cuff-.14))/.14,0,1)*(cloth.shape[0]-1)).astype(int)
    pale = np.array(colour_registration['cuffRGB'])/255
    picture[640:][selected] = pale*(.78+.22*np.clip(texture[local_row[selected]],.65,1.5))[:,:,None]
if colour_registration:
    for side in ('L', 'R'):
        x, y, w, h = PLACES[(side, 'arm')]
        wy, wx = np.mgrid[:h, :w]
        # Narrow diagonal folds and thread run around the forearm wrap.
        grain = thread[:h, :w]
        fold = (wy + .23 * wx) % 34
        wrap = 1 + grain - .22 * np.exp(-((fold-2)/2.0)**2) + .09 * np.exp(-((fold-6)/2.6)**2)
        if args.person in ('cinder', 'tusk', 'jax', 'nell', 'odessa', 'wren'):
            edge = np.minimum(wx, w-1-wx)
            seam = np.exp(-((edge-12)/2.3)**2)
            rivet = np.exp(-((edge-22)/3.2)**2 - (((wy+20)%79-39)/3.2)**2)
            wrap = 1 + .45*grain - .23*seam + .42*rivet
        if 'wristStrip' in colour_registration:
            # Follow the photographed plate between the two leather edges.
            # Its hammered highlights and band edges survive the game camera.
            own_left = side == 'L' and 'leftWristStrip' in colour_registration
            strip = colour_registration['leftWristStrip' if own_left else 'wristStrip']
            swatch = photographed_strip(strip, h, w, side=='L')
            wear = swatch @ np.array([.2126,.7152,.0722])
            wear = np.clip(wear / max(.001,float(np.mean(wear))),.50,1.60)
            wrap = .43*wrap + .57*wear
        wrap_colour = body_tone('wrap', tone)
        if side == 'L' and 'leftWristRGB' in colour_registration:
            # Both colours come from the corresponding surfaces of the same crew GLB.
            wrap_colour = wrap_colour * np.array(colour_registration['leftWristRGB']) / np.maximum(1,colour_registration['unlitRGB']['wrap'])
        picture[y:y+h, x:x+w] = wrap_colour * wrap[:,:,None]

if args.person == 'nell':
    band = np.array(colour_registration['leftBandRGB'])/255
    picture[641:672,990:1024] = band*(1+thread[:31,:34,None]*.55)
if 'tattoo' in PLACES:
    x, y, w, h = PLACES['tattoo']
    swatch = photographed_strip([[35,57,231], [28,51,269]], h, w)
    # Blend the edges into his skin. Keep the photographed marks at their own contrast.
    fade = np.minimum(np.arange(w),np.arange(w)[::-1]).clip(0,16)[None,:,None]/16
    picture[y:y+h,x:x+w] = fade*swatch + (1-fade)*tone

# The in-game sun lifts the photographed reds and greens above the source.
# These per-channel scales come from the normal camera's visible surface pixels.
picture[:640,:768] *= (.84,.81,.81)
if not colour_registration:
    picture[:384,768:] *= (.84,.81,.81)
    picture[384:640,768:] *= (.963,.94,1.02)
skin_material = material_for(f'{args.person} skin and glove', new_image(f'{args.person}-arms-skin', picture))
# Keep the broad photographed light in colour. Only small fabric and leather
# variations carry into the normal map, so a crease does not become a printed shadow.
nodes=skin_material.node_tree.nodes
shader=nodes.get('Principled BSDF')
height=np.sqrt(np.clip(picture @ np.array([.2126,.7152,.0722]),0,1))
smooth=height.copy()
for _ in range(3):
    smooth=(smooth*4+np.roll(smooth,3,0)+np.roll(smooth,-3,0)+np.roll(smooth,3,1)+np.roll(smooth,-3,1))/8
gy,gx=np.gradient(height-smooth)
normals=np.stack((-gx*2,gy*2,np.ones_like(height)),axis=2)
normals/=np.linalg.norm(normals,axis=2,keepdims=True)
normal_map=nodes.new('ShaderNodeNormalMap')
normal_map.inputs['Strength'].default_value=.45
normal_tex=nodes.new('ShaderNodeTexImage')
normal_tex.image=new_image(f'{args.person}-arms-fabric-relief',.5+.5*normals,True)
skin_material.node_tree.links.new(normal_tex.outputs['Color'],normal_map.inputs['Color'])
skin_material.node_tree.links.new(normal_map.outputs['Normal'],shader.inputs['Normal'])
roughness=np.full_like(height,.8)
roughness[640:]=.94
roughness[384:640,768:]=np.clip(.70-(height-smooth)[384:640,768:]*1.4,.53,.83)
rough_tex=nodes.new('ShaderNodeTexImage')
surface = np.repeat(roughness[...,None],3,axis=2)
if args.person == 'jax':
    x,y,w,h = PLACES[('R','arm')]
    source_y = np.linspace(275,327,h)[:,None]
    brass = np.maximum.reduce([np.exp(-((source_y-row)/2.1)**2) for row in (282,301,321)])
    surface[:,:,2] = 0
    surface[y:y+h,x:x+w,1] = roughness[y:y+h,x:x+w]*(1-.48*brass)
    surface[y:y+h,x:x+w,2] = .62*brass
rough_tex.image=new_image(f'{args.person}-arms-finish',surface,True)
if args.person == 'jax':
    split=nodes.new('ShaderNodeSeparateColor')
    skin_material.node_tree.links.new(rough_tex.outputs['Color'],split.inputs['Color'])
    skin_material.node_tree.links.new(split.outputs['Green'],shader.inputs['Roughness'])
    skin_material.node_tree.links.new(split.outputs['Blue'],shader.inputs['Metallic'])
else:
    skin_material.node_tree.links.new(rough_tex.outputs['Color'],shader.inputs['Roughness'])
for obj in arms:
    layer = obj.data.uv_layers[0]
    for polygon, kind, tile in zip(obj.data.polygons, kinds_of[obj.name], tiles_of[obj.name]):
        for loop in polygon.loop_indices:
            u, v = layer.data[loop].uv
            if 'tattoo' in PLACES and tile[0] == 'R' and kind == 3:
                x,y,w,h = PLACES['tattoo']
                layer.data[loop].uv = ((x+u*w)/WIDE, 1-(y+v*h)/HIGH)
            elif args.person == 'nell' and kind == 0 and tile[1] == 'arm':
                x,y,w,h = PLACES[tile]
                layer.data[loop].uv = ((x+u*w)/WIDE,1-(y+v*h)/HIGH)
            elif kind in (0, 3):
                paint_tile = (tile[0], 'hand') if kind == 3 else tile
                (u0, u1, v0, v1), (x, y, w, h) = bounds[tile], PLACES[paint_tile]
                layer.data[loop].uv = ((x + (u - u0) / (u1 - u0) * w) / WIDE, 1 - (y + (v1 - v) / (v1 - v0) * h) / HIGH)
            elif kind == 1:    # v = 0 at the wrist, which is the patch's top row
                x, y, w, h = PLACES['glove']
                layer.data[loop].uv = ((x + u * w) / WIDE, 1 - (y + v * h) / HIGH)
            elif kind == 4:
                # Her short leather biceps band takes its own sampled colour.
                layer.data[loop].uv = ((992+26*u)/WIDE, 1-(643+24*v)/HIGH)
            else:
                layer.data[loop].uv = (u, v * 384 / HIGH)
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
if colour_registration and 'forearmElbow' in colour_registration:
    mesh['forearmElbow'] = right_elbow
# Preserve the finger joints and glove silhouette; simplify the broad sleeve and forearm first.
fixed = mesh.vertex_groups.new(name='detail weighting')
# The elbow binding and the short wrist bracer have distinct edges. A
# collapse across an atlas boundary makes a triangular point of cloth.
seam = set()
if args.person in ('cinder', 'dune') or args.person in BRACER_START:
    uv_layer = mesh.data.uv_layers.active.data
    surfaces = {}
    for polygon in mesh.data.polygons:
        xy = np.mean([uv_layer[i].uv[:] for i in polygon.loop_indices], axis=0)
        kind = 'cloth' if xy[1] >= .625 else 'skin' if xy[0] < .75 else 'wrap' if xy[1] < .375 else 'glove'
        for index in polygon.vertices:
            if index in surfaces and surfaces[index] != kind:
                seam.add(index)
            surfaces[index] = kind
for vertex in mesh.data.vertices:
    finger = sum(g.weight for g in vertex.groups if mesh.vertex_groups[g.group].name.startswith('finger_'))
    fixed.add([vertex.index], 1.0 if vertex.index in seam else min(1.0, finger), 'REPLACE')
simplify = mesh.modifiers.new('Reduced arm mesh', 'DECIMATE')
triangle_target = 3090 if args.person == 'dune' else 3450
simplify.ratio = min(1., triangle_target / sum(len(p.vertices) - 2 for p in mesh.data.polygons))
simplify.vertex_group = fixed.name
simplify.invert_vertex_group = True
simplify.vertex_group_factor = 2.0
bpy.ops.object.modifier_apply(modifier=simplify.name)
mesh.vertex_groups.remove(mesh.vertex_groups['detail weighting'])
if args.person in ('jax','odessa'):
    # The native camera put their forearms too steeply across the lower
    # corner. Move each elbow out and up, tapering to zero before the hand.
    outward, upward = (.50,.20) if args.person == 'jax' else (.26,.09)
    depth_axis = Vector(gear['bv']((0,0,1)))
    for vertex in mesh.data.vertices:
        side = 'R' if vertex.co.x>0 else 'L'
        wrist_at = Vector(joint['wrist_'+side])
        local = vertex.co-wrist_at
        depth = max(0., local.dot(depth_axis)-.025)
        if args.person == 'jax':
            # The slice through his photographed bracer row measured 130 mm for a
            # 122 mm target. Narrow the guard evenly, tapering towards the wrist.
            centreline = (Vector(sleeve_from[side])-wrist_at).normalized()
            radial = local-centreline*local.dot(centreline)
            vertex.co -= radial*(.052*min(1.,depth/.05))
        side_sign = 1 if side == 'R' else -1
        vertex.co += Vector(gear['bv']((side_sign*outward*depth,upward*depth,0)))
    if args.person == 'jax':
        # The cut edge of his left guard shares its bend with the forearm. A
        # single depth curve keeps the two sides of each narrow leather fold together.
        wrist_at = Vector(joint['wrist_L'])
        forearm_length = (Vector(sleeve_from['L'])-wrist_at).dot(depth_axis)
        root_group, wrist_group = mesh.vertex_groups['root'], mesh.vertex_groups['wrist_L']
        for vertex in mesh.data.vertices:
            if vertex.co.x >= 0:
                continue
            groups = {g.group for g in vertex.groups if g.weight > .0001}
            if wrist_group.index not in groups or groups - {wrist_group.index, root_group.index}:
                continue
            station = (vertex.co-wrist_at).dot(depth_axis)/forearm_length
            anchor = min(.52,max(0.,.44*station))
            root_group.add([vertex.index], anchor, 'REPLACE')
            wrist_group.add([vertex.index], 1-anchor, 'REPLACE')
    mesh.data.update()
    # These are the actual bind-space limb landmarks. An uneven metal rim can
    # shift the mean of two surface-vertex rings away from this forearm axis.
    wrist_depth = (Vector(sleeve_from['R'])-Vector(joint['wrist_R'])).dot(depth_axis)
    depth = max(0.,wrist_depth-.025)
    mesh['forearmElbow'] = [right_elbow[0]+outward*depth,right_elbow[1]+upward*depth,right_elbow[2]]
if args.person == 'tusk':
    # The broad plate pulled the whole forearm flat when his wrist rolled to
    # the pot bail. Give the right forearm two bands across which to twist.
    edit = bmesh.new()
    edit.from_mesh(mesh.data)
    wrist_at = Vector(joint['wrist_R'])
    camera_depth = Vector(gear['bv']((0,0,1)))
    limb = Vector(sleeve_from['R'])-wrist_at
    for length in (.09,.18):
        faces = [f for f in edit.faces if f.calc_center_median().x>0]
        geometry = set(faces)
        geometry.update(e for f in faces for e in f.edges)
        geometry.update(v for f in faces for v in f.verts)
        bmesh.ops.bisect_plane(edit,geom=list(geometry),plane_co=wrist_at+camera_depth*length,
                               plane_no=camera_depth,dist=.000001)
    bmesh.ops.triangulate(edit,faces=list(edit.faces))
    deform=edit.verts.layers.deform.active
    root_group=mesh.vertex_groups['root'].index
    wrist_group=mesh.vertex_groups['wrist_R'].index
    for vertex in edit.verts:
        influence=vertex[deform]
        if vertex.co.x<=0 or wrist_group not in influence:
            continue
        local = vertex.co - wrist_at
        station = local.dot(limb) / limb.length_squared
        if station <= 0:
            continue
        finger_groups = [k for k in influence.keys() if k not in (root_group, wrist_group)]
        on_plate = local.dot(camera_depth) >= .055 and station > .18
        if sum(influence[k] for k in finger_groups) > (.02 if on_plate else .0001):
            continue
        for k in finger_groups:
            del influence[k]
        # Tusk's photographed plate widens along the forearm. Fade the
        # extra breadth out before the wrist and the covered upper arm.
        plate = max(0., min(1., (station-.18)/.16, (1.03-station)/.18))
        vertex.co += (local-limb*station)*(.10*plate)
        # The plate turns with the hand. The cloth behind it blends back to
        # the elbow over the rest of the jointed base.
        anchor=min(.94,.48*min(1.,station/.78)+1.20*max(0.,station-.78))
        influence[root_group]=anchor
        influence[wrist_group]=1-anchor
    edit.normal_update()
    while len(edit.faces)>3536:
        edges=[edge for edge in edit.edges if len(edge.link_faces)==2 and edge.calc_face_angle(0)<.8
               and all(v.co.x>0 and (v.co-wrist_at).dot(camera_depth)>.215 for v in edge.verts)]
        if not edges:
            raise ValueError("Tusk's covered upper arm cannot give back the new twist-band triangles")
        bmesh.ops.collapse(edit,edges=[min(edges,key=lambda edge:edge.calc_length())],uvs=True)
        edit.normal_update()
    edit.to_mesh(mesh.data)
    edit.free()
    mesh.data.update()
if args.person == 'dune':
    # Four bands distribute the bend through Dune's bare forearm and cuff.
    # His decimated sleeve had only eight vertices in its elbow section and
    # rolled the wrist towards the sleeve edge instead of along the arm.
    edit = bmesh.new()
    edit.from_mesh(mesh.data)
    depth = Vector(gear['bv']((0, 0, 1)))
    for side, sign in [('R', 1), ('L', -1)]:
        wrist_at = Vector(joint['wrist_'+side])
        length = (Vector(sleeve_from[side])-wrist_at).dot(depth)
        for fraction in (.2, .4, .6, .8):
            section = wrist_at + depth*(length*fraction)
            faces = [f for f in edit.faces if sign*f.calc_center_median().x > 0]
            geometry = set(faces)
            geometry.update(edge for f in faces for edge in f.edges)
            geometry.update(v for f in faces for v in f.verts)
            bmesh.ops.bisect_plane(edit, geom=list(geometry), plane_co=section, plane_no=depth, dist=.000001)
    bmesh.ops.triangulate(edit, faces=list(edit.faces))
    # Keep the photographed cuff and all finger surfaces. The covered upper
    # arms behind the elbow have room to give back the new rings' triangles.
    edit.normal_update()
    while len(edit.faces) > 3656:
        candidates = []
        for edge in edit.edges:
            if len(edge.link_faces) != 2 or edge.calc_face_angle(0) > .8:
                continue
            a, b = edge.verts
            side = 'R' if a.co.x > 0 else 'L'
            wrist_at = Vector(joint['wrist_'+side])
            if min((v.co-wrist_at).dot(depth) for v in (a,b)) > .22:
                candidates.append(edge)
        if not candidates:
            raise ValueError("Dune's upper arms have too few interior edges to meet the released triangle budget")
        bmesh.ops.collapse(edit, edges=[min(candidates,key=lambda e:e.calc_length())], uvs=True)
        edit.normal_update()
    # The plane cuts interpolate weights from each triangle separately. Fit
    # the whole cuff at a shared depth so a wrist turn cannot split its folds.
    deform = edit.verts.layers.deform.active
    root_group = mesh.vertex_groups['root'].index
    for vertex in edit.verts:
        side = 'R' if vertex.co.x > 0 else 'L'
        wrist_group = mesh.vertex_groups['wrist_'+side].index
        influence = vertex[deform]
        finger_bound = any(weight > .0001 and group not in (root_group, wrist_group)
                           for group, weight in influence.items())
        if wrist_group not in influence or finger_bound:
            continue
        wrist_at = Vector(joint['wrist_'+side])
        length = (Vector(sleeve_from[side])-wrist_at).dot(depth)
        station = (vertex.co-wrist_at).dot(depth) / length
        if station > 0:
            anchor = min(.52, .44*station)
            influence[root_group] = anchor
            influence[wrist_group] = 1-anchor
    edit.to_mesh(mesh.data)
    edit.free()
    mesh.data.update()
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
# Store one anatomical grip per item and leave all eight movement clips intact.
def fit_grips(path):
    relative = path.relative_to(root / 'public/assets/models/wasteland').with_suffix('').as_posix()
    measured = subprocess.run(['node', str(root / 'tools/blender/people-arm-contact.mjs'), relative, '--fit'],
                              cwd=root, check=True, capture_output=True, text=True)
    fits = json.loads(measured.stdout)['grips']
    raw = path.read_bytes()
    json_end = 20 + struct.unpack_from('<I', raw, 12)[0]
    scene = json.loads(raw[20:json_end])
    binary = bytearray(raw[json_end+8:])
    hand = next(n for n in scene['nodes'] if 'skin' in n)
    hand.setdefault('extras',{})['itemGrips']=fits
    scene['buffers'][0]['byteLength']=len(binary)
    description=json.dumps(scene,separators=(',',':')).encode()
    description+=b' ' * (-len(description)%4)
    binary.extend(b'\0' * (-len(binary)%4))
    length=28+len(description)+len(binary)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,length)+struct.pack('<I4s',len(description),b'JSON')+
                     description+struct.pack('<I4s',len(binary),b'BIN\0')+binary)

try:
    fit_grips(staging)
    relative = staging.relative_to(root / 'public/assets/models/wasteland').with_suffix('').as_posix()
    subprocess.run(['node', str(root / 'tools/blender/people-arm-contact.mjs'), relative,
                    '--tool=taser','--stored','--fit-taser-web','--bake'],
                   cwd=root, check=True, capture_output=True, text=True)
    # PEOPLE-ARMS-SKIN: the skin, glove and wrist leather painted above are drawn again in code at the atlas
    # size (one even skin tone from the rebuilt body's face, plain worn leather); the cloth rows stay.
    subprocess.run(['node', str(root / 'tools/blender/people-arm-skin.mjs'), relative],
                   cwd=root, check=True, capture_output=True, text=True)
    staging.replace(out)
finally:
    # The exporter owns this disposable intermediate.
    staging.unlink(missing_ok=True)
print('PEOPLE ARMS', json.dumps({
    'person': args.person, 'file': str(out), 'bytes': out.stat().st_size,
    'triangles': sum(len(p.vertices) - 2 for p in mesh.data.polygons), 'arms': report,
    'seconds': round(time.time() - started, 1)}))
