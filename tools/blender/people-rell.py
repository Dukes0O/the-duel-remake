"""Rell, about fifty, dressed from her photographs on the female jointed body (PEOPLE-REBUILD-NIGHT-2).

A story person by the worked example of `people-story.py` (loaded here as a library): one row of measures read off
`tools/blender/references/night-2/rell-*.jpg`. The long rust coat is one shell from collar to hem, joined over the lap
with a vent at the back; the sleeves are their own shells; the trousers run from the hip to the boots. Her head, the
headscarf and its knot are carved from the two head photographs (`people-head.py`). The base body gives her hands:
the right one closed round the rake's shaft, the left at rest, both in her face's colour (`add_posed_hands`,
`hand_skin`).

Her canvas pack is a hard thing worn on the body, so it is its own solid piece fixed to the chest joint, painted from
the photographs like everything else. While the coat is measured, the front and side outlines end at the coat's own
edges where the pack or her spread arms touch it (`coat_outline`), so the coat is the coat's own shape.

The salt rake she carries like a staff is not in her photographs: the game builds it in code and puts it through her
closed right hand (`src/world/story-people-view.js`).

blender -b --factory-startup -t 2 --python-exit-code 1 --python tools/blender/people-rell.py -- --root . [--render DIR]

The file is written before its size is checked, so without `--python-exit-code 1` a body over its limit would still
be written and Blender would end as if it had passed.
"""
import argparse
import json
import runpy
import sys
from pathlib import Path

H = 1.78 / (1464 - 72)   # metres for each pixel of her body photographs (crown row 72 to the ground at row 1464)
HEM, COLLAR = 1200, 262
SHIRT = 420   # a row of her front photograph where her shirt shows in the open front of her coat
RELL = {
    'out': 'rell.glb', 'base': 'Female', 'height': 1.78,
    'photos': 'night-2/rell-{}.jpg', 'side_file': 'left', 'blue': True,
    # Her arms are 36 degrees out from her sides in the photographs; lowered by this after painting, they rest 16
    # degrees out (the game's standing pose brings them in about 3 more), so the sleeves stand clear of the coat's
    # flared sides and her hands hang outside it. At 4 degrees out, in round 1, her arms and hands sank into the coat.
    'rest_angle': 20,
    # View: centre column, ground row, crown row.
    'views': {'front': (510, 1464, 72), 'rear': (512, 1464, 72), 'side': (510, 1464, 72)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve
    # where it meets the coat; the wrist is where the hand leaves the cuff. Her legs stand a little apart.
    'joints': {
        'pelvis': (510, 720, .015), 'chest': (510, 490, .01),
        'shoulderL': (400, 326, .022), 'shoulderR': (620, 326, .022),
        'elbowL': (290, 505, .025), 'elbowR': (726, 505, .025),
        'wristL': (145, 672, -.018), 'wristR': (870, 672, -.018),
        'tipL': (78, 772, -.035), 'tipR': (942, 772, -.035),
        'hipL': (452, 720, .015), 'hipR': (568, 720, .015),
        'kneeL': (412, 1075, .01), 'kneeR': (596, 1075, .01),
        'ankleL': (385, 1395, .03), 'ankleR': (606, 1395, .03),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row (the top of the scarf) and chin row.
    'head': {'chin': 241, 'neck_to': COLLAR + 22, 'close': {'front': (516, 189, 905), 'side': (505, 306, 970)}},
    # On the front head photograph the scarf's knot hangs beside her jaw on the picture's left; on the side photograph
    # (and her back photograph) it sits at her nape. Carved from the front, it made a lump beside her neck, so it
    # leaves that photograph's outline: everything left of this edge (row, column), the line of her jaw and neck.
    'knot_edge': ((770, 330), (800, 345), (850, 366), (900, 374), (950, 378), (1000, 382)),
    # Her cheeks moved back after carving: the most (metres), how far out from her middle that is reached, and how far
    # above the chin it reaches; then the height of her mouth above the chin (metres) and the share of the move kept
    # beside it (see `recede_cheeks`). Moved back fully beside the mouth, in round 2, her mouth stood out as a pursed
    # blur from three-quarter.
    'cheeks': (.025, .055, .115, .036, 1.),
    # Where her lower face's own shadows are lifted on each head photograph (rows, columns, the box's half width in
    # pixels, the most a pixel is brightened, the lightness the box is brought up to): below the nose, ahead of the ear
    # (see `lift_shadows`).
    # The front photograph's zone ends just under her chin (row 905): reaching to row 960, in round 3, it lifted the
    # jaw's shadow on her neck into an orange streak under her near jaw.
    'shadow_lift': {'rell-head-front.jpg': ((720, 920), (330, 705), 32, 1.5, 172),
                    'rell-head-left.jpg': ((780, 1030), (100, 520), 32, 1.5, 162)},
    # Her hands are photographed palm forward, and a palm is far paler than the back of a hand: painted as they are,
    # her hands came out nearly white beside her face. The skin on each hand's box is brought to her face's colour on
    # the front head photograph (rows, columns of her cheeks).
    'hand_skin': ((600, 680), (380, 660)),
    # The base hand's finger joints bent by these angles (degrees at the knuckle, the middle and the last joint) on
    # each hand: her right hand closed round the rake's shaft, her left at rest, half closed. The thumb bends across.
    'hand_pose': {
        'R': {'index': (52, 78, 44), 'middle': (58, 84, 46), 'ring': (62, 86, 48), 'pinky': (66, 88, 48), 'thumb': (24, 38, 26)},
        'L': {'index': (20, 28, 16), 'middle': (24, 32, 18), 'ring': (28, 36, 20), 'pinky': (32, 38, 20), 'thumb': (8, 14, 10)},
    },
    # Her hands on each photograph (left column, top row, right column, bottom row).
    'hands': {'scale': .96, 'curl': 1.25, 'photo': {
        'front': {'L': (50, 655, 160, 792), 'R': (864, 655, 975, 792)},
        'rear': {'L': (864, 655, 975, 792), 'R': (50, 655, 160, 792)},
        'side': (818, 650, 950, 800), 'left': (818, 650, 950, 800)}},
    'shells': [
        # Round 5 (lighter, so that she carries her salt rake within the 8,000 triangles a person may have up close): the
        # coat 22 round and the sleeves 12 round, as Moss's, from 24 and 14; the trousers' outline below.
        {'name': 'coat', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 22, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .65),
         'slits': {'back': 960}, 'caps': {'top': (.82, .015)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 12, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (720, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': HEM + 32, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         # Round 5: her trousers show only for the 33 cm below the long coat's hem, so their outline may stray 9 mm
         # from the photographs' (6 mm before), with fewer rings.
         'outline_error': .009, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The coat's own outline where something else touches it on the photographs, while the coat is measured: row, then
    # its two edges (columns). On the front photograph the pack shows between her arms and her body down to row 600,
    # wider there than on the back photograph, so below the armpits the edges are the back photograph's, mirrored. On
    # the side photograph her arms are spread forward and back across her body and the pack hides her back, so the
    # edges are read off the coat itself: its front edge, and its back where it meets the pack, then sloping out under
    # the sleeve to where the coat's back shows again below her hand at row 720.
    'coat_outline': {
        'front': ((262, 425, 595), (290, 405, 615), (320, 385, 635), (360, 383, 637), (480, 386, 634), (520, 394, 632),
                  (560, 398, 628), (600, 385, 640), (620, 378, 646)),
        'side': ((262, 470, 565), (300, 452, 582), (340, 428, 588), (390, 405, 590), (440, 400, 590), (500, 400, 590),
                 (560, 396, 591), (620, 386, 600), (680, 378, 632), (720, 374, 648)),
    },
    # The pack's own solid: its middle across and its half width (metres), its front and back (metres behind the
    # centre line, from the side photograph), and its top and bottom rows on the photographs.
    'pack': {'across': 0., 'half': .108, 'front': .100, 'back': .245, 'top': 272, 'bottom': 626},
    # Her body leaves room for the salt rake the game puts in her hand (about 600 triangles, `SALT_RAKE` in
    # src/world/story-people-view.js) within the 8,000 a person may have up close.
    'tint': (.86, .84, .82), 'atlas': 1024, 'quality': 80, 'max_triangles': 7400, 'max_bytes': 520000,
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/people'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / RELL['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_rell_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector


def head_shot(*arguments):
    """The library's photograph, with the scarf's knot taken out of the front head photograph's outline. Its pixels are
    then filled from her jaw and neck beside them, as the library fills the backdrop, so no knot colour is painted."""
    shot = B['Shot'](*arguments)
    if Path(arguments[1]).name == 'rell-head-front.jpg':
        edges = RELL['knot_edge']
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        edge = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        cols = np.arange(shot.mask.shape[1])
        before = int(shot.mask.sum())
        for row, col in zip(rows, edge):
            shot.mask[row, cols < col] = False
        shot.photo.bleed(B['shrink'](shot.mask, 2))
        shot.photo._rgb = None
        shot.rgb = shot.photo.rgb().astype(np.float32)
        shot.near = B['grow'](shot.mask, 3)
        print(f'  scarf knot left out of the front head photograph: {before - int(shot.mask.sum())} pixels')
    lift = RELL['shadow_lift'].get(Path(arguments[1]).name)
    if lift:
        lift_shadows(shot, *lift)
    return shot


def recede_cheeks(person, spec):
    """The library carves her face as a broad oval: from the chin to the brow her cheeks stood 1.5 to 2.5 cm too far
    forward, as far forward as her mouth's corners, and the side photographs painted her profile's nose and mouth
    there as a second face. Each point of the face is moved back by up to `amount` metres, the more the further it is
    from her middle (fully at `half` metres out), between just under the chin and `top` metres above it. Level with her
    mouth only `keep` of that move is made, so her mouth's corners stay in her face rather than standing out."""
    amount, half, top, mouth, keep = spec['cheeks']
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    chin = person.z(spec['head']['chin'])
    mesh = head.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    x, forward, z = co[:, 0], -co[:, 1], co[:, 2]
    rows = np.clip((z - (chin - .012)) / .02, 0, 1) * np.clip((chin + top - z) / .03, 0, 1)
    across = np.clip((np.abs(x) - .012) / (half - .012), 0, 1) ** 2
    front = np.clip(forward / .03, 0, 1)
    rows = rows * (1 - (1 - keep) * np.clip(1 - np.abs(z - chin - mouth) / .028, 0, 1))
    co[:, 1] = -(forward - amount * rows * across * front)
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()
    print(f'  cheeks moved back by up to {amount * 100:.1f} cm on {int((rows * across * front > .05).sum())} points')


def lift_shadows(shot, rows, cols, radius, most, level):
    """The head photographs' own deep shadows on her lower face (under the cheekbone, along the jaw and under the lower
    lip) belong to the light they were taken in. Painted on her carved face they read as a beard, so on her skin there
    each pixel is brightened by as much as its surroundings (a box `radius` pixels wide) fall short of `level`, by at
    most `most` times. The whole box is lifted alike, so her lips and the line of her mouth stay darker than the skin
    beside them; in round 2 each pixel was lifted to its own surroundings, which wiped out the line of her mouth."""
    rgb = shot.rgb
    light = rgb.mean(axis=2)
    total = np.pad(light, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    h, w = light.shape
    r0 = np.clip(np.arange(h) - radius, 0, h)
    r1 = np.clip(np.arange(h) + radius + 1, 0, h)
    c0 = np.clip(np.arange(w) - radius, 0, w)
    c1 = np.clip(np.arange(w) + radius + 1, 0, w)
    area = (r1 - r0)[:, None] * (c1 - c0)[None, :]
    around = (total[r1][:, c1] - total[r0][:, c1] - total[r1][:, c0] + total[r0][:, c0]) / area
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    skin = shot.mask & (r > g) & (g > b) & (r - b > 25)
    # The zone fades in over `fade` pixels at each edge, so no edge of it shows across her face or neck.
    fade = 60.
    down = np.clip(np.minimum(np.arange(h) - rows[0], rows[1] - np.arange(h)) / fade, 0, 1)
    across = np.clip(np.minimum(np.arange(w) - cols[0], cols[1] - np.arange(w)) / fade, 0, 1)
    zone = down[:, None] * across[None, :]
    gain = 1 + np.where(skin, np.clip(level / np.maximum(around, 1.), 1., most) - 1, 0.) * zone
    shot.rgb = np.minimum(rgb * gain[..., None], 255.)
    print(f'  {shot.name} head photograph: shadows lifted on {int((gain > 1.02).sum())} pixels')


def hand_skin(person, spec, face):
    """The skin in each hand's box on the body photographs brought to the colour of her face's skin on the front head
    photograph, channel by channel, keeping its light and shade. Skin here is light and warm: the blue backdrop and the
    dark cuffs are left as they are. The side photograph's picture serves both sides of her, so it is changed once."""
    rows, cols = spec['hand_skin']
    cheek = face.rgb[rows[0]:rows[1], cols[0]:cols[1]]
    target = cheek[face.mask[rows[0]:rows[1], cols[0]:cols[1]]].reshape(-1, 3).mean(0)
    for name, boxes in spec['hands']['photo'].items():
        if name == 'left':
            continue
        shot = person.shots[name]
        rgb = shot.rgb
        for box in (boxes.values() if isinstance(boxes, dict) else (boxes,)):
            left, top, right, bottom = box
            part = rgb[top:bottom, left:right]
            r, g, b = part[..., 0], part[..., 1], part[..., 2]
            skin = shot.mask[top:bottom, left:right] & (r > b + 20) & (part.mean(axis=2) > 120)
            if not skin.any():
                continue
            scale = target / part[skin].mean(0)
            part[skin] = part[skin] * scale
        print(f'  hand skin on the {name} photograph brought to her face, colour {np.round(target).astype(int).tolist()}')


def add_posed_hands(person, base):
    """The library's hands, built once for each side with that side's finger bends. The library bends both hands
    alike, by its table of finger angles, so the table it reads is set for each side in turn and given back after;
    the other side's hand from each build is thrown away."""
    spec = person.spec
    table = B['add_hands'].__globals__
    curl, hands = table['CURL'], spec['hands']
    try:
        for side, angles in spec['hand_pose'].items():
            table['CURL'] = angles
            spec['hands'] = {**hands, 'curl': 1.0, 'finger_curl': {}}
            before = len(person.parts)
            B['add_hands'](person, base)
            for part in person.parts[before:]:
                if part['side'] != side:
                    bpy.data.objects.remove(part['object'])
            person.parts[before:] = [part for part in person.parts[before:] if part['side'] == side]
    finally:
        table['CURL'], spec['hands'] = curl, hands


def light_caps(person, caps):
    """The library closes the coat's collar and the sleeves' cuffs a little way inside with a dark patch, so an open
    end never shows the sky. Round her neck and her wrists that patch showed as a black gap between her skin and the
    coat, so those caps take another colour: the collar's takes her shirt's, from the open front of her coat at row
    `SHIRT`, and each cuff's takes her wrist's skin 3 cm beyond the cuff. The collar's in her neck's skin colour, in
    round 3, showed as an orange streak under her jaw. The pack's and the trousers' caps stay dark."""
    mesh = caps.data
    layer = mesh.uv_layers[0].data
    collar = person.z(COLLAR)

    def texel(name, point):
        part = next(p['object'].data for p in person.parts if p['name'] == name)
        co = np.empty(len(part.vertices) * 3)
        part.vertices.foreach_get('co', co)
        nearest = int(np.argmin(np.linalg.norm(co.reshape(-1, 3) - point, axis=1)))
        loop = next(lp for lp in part.loops if lp.vertex_index == nearest)
        return tuple(part.uv_layers[0].data[loop.index].uv)
    joints = person.joints
    places = {}
    for side in 'LR':
        aim = joints['tip' + side] - joints['wrist' + side]
        places[side] = (joints['wrist' + side], texel('hand' + side, joints['wrist' + side] + aim / np.linalg.norm(aim) * .03))
    counts = {'neck': 0, 'L': 0, 'R': 0}
    neck = None
    for polygon in mesh.polygons:
        centre = np.mean([mesh.vertices[i].co[:] for i in polygon.vertices], axis=0)
        if centre[2] > collar - .06:
            if neck is None:
                neck = texel('coat', np.array((0., -.3, person.z(SHIRT))))
            uv, key = neck, 'neck'
        else:
            side = next((s for s, (wrist, _) in places.items() if np.linalg.norm(centre - wrist) < .07), None)
            if side is None:
                continue
            uv, key = places[side][1], side
        for index in polygon.loop_indices:
            layer[index].uv = uv
        counts[key] += 1
    print(f'  caps recoloured: {counts["neck"]} faces round the neck in her shirt\'s colour, {counts["L"]} and '
          f'{counts["R"]} at the wrists in her skin\'s')


def coat_outline(person, spec):
    """While the coat is measured, the front and side photographs' outlines end at the coat's own edges on the rows
    the spec names (edges between named rows are drawn straight). The outlines are given back afterwards."""
    kept = {}
    for name, edges in spec.items():
        shot = person.shots[name]
        kept[name] = shot.mask
        mask = shot.mask.copy()
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
        cols = np.arange(mask.shape[1])
        for row, a, b in zip(rows, first, last):
            mask[row, (cols < a) | (cols >= b)] = False
        shot.mask = mask
        print(f'  coat outline on the {name} photograph: {int((kept[name] & ~mask).sum())} pixels left out')
    return kept


def add_pack(person, spec):
    """The pack as a solid: rounded box rings from its top to its bottom, closed to a point at each end."""
    top, bottom = person.z(spec['top']), person.z(spec['bottom'])
    middle = np.array((spec['across'], (spec['front'] + spec['back']) / 2, 0.))
    half_depth = (spec['back'] - spec['front']) / 2
    # Height of each ring below the top, and its share of the full section: rounded at both ends.
    ends = ((0., .05), (.004, .62), (.014, .9), (.03, 1.))
    levels = [*ends, *[(d, 1.) for d in np.linspace(.06, top - bottom - .06, 9)], *[(top - bottom - d, s) for d, s in reversed(ends)]]
    rings = np.array([B['section'](middle + (0, 0, top - d), np.array((1., 0, 0)), B['Y'], spec['half'] * s,
                                   half_depth * s, 16, 4.) for d, s in levels])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    obj = B['make_object']('pack', verts, faces, {'chest': np.ones(len(verts))}, uvs)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    person.parts.append({'name': 'pack', 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True, 'side': ''})
    print(f'  pack: {len(rings)} rings, {len(faces) * 2} triangles, {2 * spec["half"]:.2f} m wide, '
          f'{top - bottom:.2f} m tall, {2 * half_depth:.2f} m deep')


def build(key, spec):
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    face = [None]

    def head_shot_kept(*arguments):
        shot = head_shot(*arguments)
        if Path(arguments[1]).name == 'rell-head-front.jpg':
            face[0] = shot
        return shot
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    hand_skin(person, spec, face[0])
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = coat_outline(person, spec['coat_outline']) if shell['name'] == 'coat' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    add_pack(person, spec['pack'])
    image, caps = B['paint'](person)
    light_caps(person, caps)
    B['fit_rest_pose'](person, caps)
    material = B['material_for'](person, image)
    objects = [part['object'] for part in person.parts] + [caps]
    for obj in objects:
        obj.data.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    body = objects[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = body.data.name = 'skin-' + key + '-b'

    rig_data = bpy.data.armatures.new(key + '-b rig')
    rig = bpy.data.objects.new(key + '-b rig', rig_data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, parent, head, tail in B['STORY_RIG']:
        bone = rig_data.edit_bones.new(name)
        bone.head, bone.tail = Vector(person.joints[head]), Vector(person.joints[tail])
        if parent:
            bone.parent = rig_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig_data.bones]
    assert not missing, f'weights for joints the game does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig

    mesh = body.data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=False, export_image_format='JPEG', export_image_quality=spec['quality'])
    size = target.stat().st_size
    print(f'{key}: {count} triangles (limit {spec["max_triangles"]}), {size} bytes (limit {spec["max_bytes"]}), {target}')
    assert count <= spec['max_triangles'] and size <= spec['max_bytes'], 'over the character budget'
    if args.render:
        B['review'](person, body, rig, Path(args.render))


build('rell', RELL)
