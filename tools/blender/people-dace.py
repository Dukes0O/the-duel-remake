"""Dace, fourteen, dressed from his photographs on the male jointed body (PEOPLE-REBUILD-NIGHT-2).

A story person by the worked example of `people-story.py` (loaded here as a library) and of Rell's build
(`people-rell.py`): one row of measures read off `tools/blender/references/night-2/dace-*.jpg`. His blue-grey shirt
is one shell from the collar to its frayed hem; his arms are their own shells, the sleeves rolled to the elbow and
the forearms bare; his trousers run from under the shirt to his boots, short at the ankle, the right knee patched.
His head is carved from the two head photographs (`people-head.py`). The base body gives his hands: the right one
closed round the bail of the lantern he holds up, the left at rest, both in his face's colour.

He is 1.58 m, the fourteen-year-old's row of `child_proportions.py`. His joints and outline are read from his own
photographs, as Wim's and Rell's are; the table is checked against them in the measures, not forced on them.

His satchel is a hard thing worn at his left hip, so it is its own solid piece fixed to the pelvis, painted only
from the satchel as each photograph shows it (`add_satchel`). While the shirt is measured, the front and side
outlines end at the shirt's own edges where the satchel or his spread arms touch it (`shirt_outline`).

The lantern is not in his photographs: the game builds it in code and hangs it from his closed right hand
(`src/world/story-people-view.js`).

What took Rell's build three rounds to learn is here from the first: hands in his face's skin colour, posed in the
model (`hand_skin`, `add_posed_hands`); the lower face's own shadows lifted as a whole area with soft edges, so the
line of his mouth stays (`lift_shadows`); the hair that hangs beside his jaw on the front head photograph cut out of
its outline before painting (`head_shot`); the collar's and cuffs' inner caps in the colour of the shirt or the skin
beside them (`light_caps`); his arms lowered only part of the way, so they stand clear of his body (`rest_angle`).

blender -b --factory-startup -t 2 --python tools/blender/people-dace.py -- --root . [--render DIR]
"""
import argparse
import json
import math
import runpy
import sys
from pathlib import Path

H = 1.58 / (1464 - 187)   # metres for each pixel of his body photographs (crown row 187 to the ground at row 1464)
COLLAR, HEM = 368, 806
SHIRT = 420   # a row of his front photograph where his grey undershirt shows in the open neck of his shirt
DACE = {
    'out': 'dace.glb', 'base': 'Male', 'height': 1.58,
    'photos': 'night-2/dace-{}.jpg', 'side_file': 'left', 'blue': True,
    # His arms are 35 degrees out from his sides in the photographs; lowered by this after painting, they rest about
    # 15 degrees out (the game's standing pose brings them in about 3 more), so his sleeves and hands stand clear of
    # his shirt and his satchel. Rell's arms, lowered to 4 degrees out in her first round, sank into her coat.
    'rest_angle': 20,
    # View: centre column, ground row, crown row.
    'views': {'front': (512, 1464, 187), 'rear': (512, 1464, 187), 'side': (512, 1464, 187)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve
    # where it meets the shirt; the wrist is where the hand leaves the forearm.
    'joints': {
        'pelvis': (512, 850, .01), 'chest': (512, 560, .005),
        'shoulderL': (407, 425, .015), 'shoulderR': (619, 425, .015),
        'elbowL': (295, 615, .02), 'elbowR': (728, 615, .02),
        'wristL': (185, 745, -.015), 'wristR': (838, 745, -.015),
        'tipL': (122, 862, -.03), 'tipR': (905, 860, -.03),
        'hipL': (450, 880, .01), 'hipR': (575, 880, .01),
        'kneeL': (430, 1060, 0.), 'kneeR': (590, 1060, 0.),
        'ankleL': (414, 1395, .025), 'ankleR': (601, 1395, .025),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row (the top of his hair's mass, not the strays) and chin row. The side head
    # photograph's centre is set between where his nose and his ear put it against the body's side photograph.
    'head': {'chin': 350, 'neck_to': COLLAR + 22, 'close': {'front': (528, 122, 885), 'side': (538, 170, 882)}},
    # On the front head photograph locks of his hair hang beside his jaw below the ears; carved from the front they
    # would make lumps beside his jaw and neck. They leave that photograph's outline: on each of these rows,
    # everything left of the first column and right of the second, the line of his jaw (row, left, right).
    'hair_cut': ((708, 320, 735), (740, 327, 728), (770, 339, 716), (800, 346, 705), (830, 349, 702)),
    # His cheeks moved back after carving, as Rell's were (see `recede_cheeks`): the most (metres), how far out from
    # his middle that is reached, how far above the chin it reaches; then the height of his mouth above the chin
    # (metres) and the share of the move kept beside it.
    'cheeks': (.022, .05, .105, .032, 1.),
    # Where his lower face's own shadows are lifted on each head photograph (rows, columns, the box's half width in
    # pixels, the most a pixel is brightened, the lightness the box is brought up to): below the nose, ahead of the ear
    # (see `lift_shadows`). His cheeks are about 140 to 148 in lightness and his lower face 114 to 125. The front
    # zone ends just under his chin (row 885), so the jaw's shadow on his neck is not lifted into a streak.
    'shadow_lift': {'dace-head-front.jpg': ((640, 900), (300, 760), 32, 1.5, 146),
                    'dace-head-left.jpg': ((640, 900), (150, 520), 32, 1.5, 142)},
    # His palms face forward on the body photographs, far paler than the backs of his hands: the skin on each hand's
    # box is brought to his face's colour on the front head photograph (rows, columns of his left cheek).
    'hand_skin': ((600, 690), (330, 470)),
    # The base hand's finger joints bent by these angles (degrees at the knuckle, the middle and the last joint) on
    # each hand: his right hand closed round the lantern's bail, his left at rest, half closed.
    'hand_pose': {
        'R': {'index': (52, 78, 44), 'middle': (58, 84, 46), 'ring': (62, 86, 48), 'pinky': (66, 88, 48), 'thumb': (24, 38, 26)},
        'L': {'index': (20, 28, 16), 'middle': (24, 32, 18), 'ring': (28, 36, 20), 'pinky': (32, 38, 20), 'thumb': (8, 14, 10)},
    },
    # His hand from the wrist to the farthest fingertip on the front photograph (metres): the base hand is made this long.
    'hand_length': math.dist((838, 745), (905, 860)) * H,
    # His hands on each photograph (left column, top row, right column, bottom row). On the side photograph, the hand
    # behind his back.
    'hands': {'curl': 1.25, 'photo': {
        'front': {'L': (100, 735, 215, 875), 'R': (815, 735, 925, 875)},
        'rear': {'L': (815, 735, 925, 875), 'R': (98, 735, 212, 875)},
        'side': (760, 725, 870, 840), 'left': (760, 725, 870, 840)}},
    'shells': [
        {'name': 'shirt', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 20, 'power': 2.35, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.024, .012, .012), 'weights': 'trunk', 'caps': {'top': (.8, .014)},
         'avoid': 'hands'},
        {'name': 'arm', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 12, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        # Above the row where his legs part, each leg keeps that row's width: there the front photograph shows both
        # legs as one, and the satchel beside his left hip.
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (780, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': 895, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .006, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The shirt's own outline where something else touches it on the photographs, while the shirt is measured: row,
    # then its two edges (columns). On the front photograph the satchel hangs against his left side from row 720. On
    # the side photograph his arms are spread forward and back across his body from his shoulders to row 570, and
    # the satchel stands out behind his back from row 700; the edges are read off the shirt itself.
    'shirt_outline': {
        'front': ((712, 388, 1024), (812, 386, 1024)),
        'side': ((372, 488, 572), (390, 490, 577), (410, 474, 579), (430, 465, 579), (460, 452, 577), (500, 443, 575),
                 (540, 439, 573), (570, 436, 572), (600, 435, 569), (650, 430, 564), (700, 425, 575), (760, 420, 575),
                 (812, 418, 574)),
    },
    # The satchel's own solid: its middle across and its half width (metres), its front and back (metres behind the
    # centre line), its top and bottom rows on the photographs; then the box round it on each photograph, which is
    # all it is painted from.
    'satchel': {'across': -.165, 'half': .046, 'front': -.1, 'back': .14, 'top': 722, 'bottom': 870,
                'photo': {'front': (345, 722, 432, 870), 'rear': (600, 722, 688, 872),
                          'side': (576, 700, 637, 848), 'left': (576, 700, 637, 848)}},
    'tint': (.88, .86, .84), 'atlas': 1024, 'quality': 80, 'max_triangles': 8000, 'max_bytes': 520000,
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/trial'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / DACE['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_dace_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector
import child_proportions as table


def head_shot(*arguments):
    """The library's photograph, with the hair beside his jaw taken out of the front head photograph's outline. Its
    pixels are then filled from his jaw and neck beside them, as the library fills the backdrop, so no hair colour is
    painted there. Then his lower face's shadows are lifted on both head photographs."""
    shot = B['Shot'](*arguments)
    if Path(arguments[1]).name == 'dace-head-front.jpg':
        edges = DACE['hair_cut']
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
        cols = np.arange(shot.mask.shape[1])
        before = int(shot.mask.sum())
        for row, a, b in zip(rows, first, last):
            shot.mask[row, (cols < a) | (cols >= b)] = False
        shot.photo.bleed(B['shrink'](shot.mask, 2))
        shot.photo._rgb = None
        shot.rgb = shot.photo.rgb().astype(np.float32)
        shot.near = B['grow'](shot.mask, 3)
        print(f'  hair beside the jaw left out of the front head photograph: {before - int(shot.mask.sum())} pixels')
    lift = DACE['shadow_lift'].get(Path(arguments[1]).name)
    if lift:
        lift_shadows(shot, *lift)
    return shot


def recede_cheeks(person, spec):
    """The library carves a face as a broad oval, its cheeks standing as far forward as the mouth's corners, and the
    side photographs then paint the profile's nose and mouth there as a second face. Each point of the face is moved
    back by up to `amount` metres, the more the further it is from his middle (fully at `half` metres out), between
    just under the chin and `top` metres above it. Level with his mouth only `keep` of that move is made."""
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
    """The head photographs' own deep shadows on his lower face belong to the light they were taken in; painted on
    his carved face they read as a beard. On his skin there each pixel is brightened by as much as its surroundings (a
    box `radius` pixels wide) fall short of `level`, by at most `most` times. The whole box is lifted alike, so his
    lips and the line of his mouth stay darker than the skin beside them. The zone fades in over 60 pixels at each
    edge, so no edge of it shows across his face or neck."""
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
    fade = 60.
    down = np.clip(np.minimum(np.arange(h) - rows[0], rows[1] - np.arange(h)) / fade, 0, 1)
    across = np.clip(np.minimum(np.arange(w) - cols[0], cols[1] - np.arange(w)) / fade, 0, 1)
    zone = down[:, None] * across[None, :]
    gain = 1 + np.where(skin, np.clip(level / np.maximum(around, 1.), 1., most) - 1, 0.) * zone
    shot.rgb = np.minimum(rgb * gain[..., None], 255.)
    print(f'  {shot.name} head photograph: shadows lifted on {int((gain > 1.02).sum())} pixels')


def hand_scale(base, length):
    """The base hand, wrist to the farthest fingertip, made the length of his photographed hand (Wim's way)."""
    wrist = base.head['hand_l']
    aim = B['unit'](base.tail['hand_l'] - wrist)
    names = [n for n in base.head if n.endswith('_l') and n.split('_')[0] in ('hand', *B['CURL'])]
    grip = sum(base.weights[n] for n in names)
    reach = float(((base.verts[grip > .5] - wrist) @ aim).max())
    return length / reach


def hand_skin(person, spec, face):
    """The skin in each hand's box on the body photographs brought to the colour of his face's skin on the front head
    photograph, channel by channel, keeping its light and shade. Skin here is light and warm: the blue backdrop is
    left as it is. The side photograph's picture serves both sides of him, so it is changed once."""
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
        print(f'  hand skin on the {name} photograph brought to his face, colour {np.round(target).astype(int).tolist()}')


def add_posed_hands(person, base):
    """The library's hands, built once for each side with that side's finger bends. The library bends both hands
    alike, by its table of finger angles, so the table it reads is set for each side in turn and given back after;
    the other side's hand from each build is thrown away."""
    spec = person.spec
    table_ = B['add_hands'].__globals__
    curl, hands = table_['CURL'], spec['hands']
    try:
        for side, angles in spec['hand_pose'].items():
            table_['CURL'] = angles
            spec['hands'] = {**hands, 'curl': 1.0, 'finger_curl': {}}
            before = len(person.parts)
            B['add_hands'](person, base)
            for part in person.parts[before:]:
                if part['side'] != side:
                    bpy.data.objects.remove(part['object'])
            person.parts[before:] = [part for part in person.parts[before:] if part['side'] == side]
    finally:
        table_['CURL'], spec['hands'] = curl, hands


def light_caps(person, caps):
    """The library closes the shirt's collar and the arms' cuffs a little way inside with a dark patch, so an open end
    never shows the sky. Round the neck and the wrists that patch shows as a black gap between skin and cloth, so those
    caps take another colour: the collar's takes his undershirt's, from the open neck of his shirt at row `SHIRT`, and
    each cuff's takes his wrist's skin 3 cm beyond it. The trousers' caps stay dark."""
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
                neck = texel('shirt', np.array((0., -.3, person.z(SHIRT))))
            uv, key = neck, 'neck'
        else:
            side = next((s for s, (wrist, _) in places.items() if np.linalg.norm(centre - wrist) < .07), None)
            if side is None:
                continue
            uv, key = places[side][1], side
        for index in polygon.loop_indices:
            layer[index].uv = uv
        counts[key] += 1
    print(f'  caps recoloured: {counts["neck"]} faces round the neck in his undershirt\'s colour, {counts["L"]} and '
          f'{counts["R"]} at the wrists in his skin\'s')


def shirt_outline(person, spec):
    """While the shirt is measured, the front and side photographs' outlines end at the shirt's own edges on the rows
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
        print(f'  shirt outline on the {name} photograph: {int((kept[name] & ~mask).sum())} pixels left out')
    return kept


def add_satchel(person, spec):
    """The satchel as a solid: rounded box rings from its top to its bottom, closed to a point at each end, fixed to the
    pelvis. Each photograph paints it only from the satchel's own box on that photograph, so its outer side, which no
    photograph sees face on, takes the satchel's leather rather than his shirt or trousers."""
    top, bottom = person.z(spec['top']), person.z(spec['bottom'])
    middle = np.array((spec['across'], (spec['front'] + spec['back']) / 2, 0.))
    half_depth = (spec['back'] - spec['front']) / 2
    ends = ((0., .05), (.004, .62), (.012, .9), (.026, 1.))
    levels = [*ends, *[(d, 1.) for d in np.linspace(.05, top - bottom - .05, 6)], *[(top - bottom - d, s) for d, s in reversed(ends)]]
    rings = np.array([B['section'](middle + (0, 0, top - d), np.array((1., 0, 0)), B['Y'], spec['half'] * s,
                                   half_depth * s, 14, 4.) for d, s in levels])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    obj = B['make_object']('satchel', verts, faces, {'pelvis': np.ones(len(verts))}, uvs)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    boxes = {name: B['fit_box'](person.shots[name], verts, box) for name, box in spec['photo'].items()}
    person.parts.append({'name': 'satchel', 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True,
                         'carry': boxes, 'side': ''})
    print(f'  satchel: {len(rings)} rings, {len(faces) * 2} triangles, {2 * spec["half"]:.2f} m thick, '
          f'{top - bottom:.2f} m tall, {2 * half_depth:.2f} m long')


def table_check(person, spec):
    """His measures beside the fourteen-year-old's row of the proportions table, printed, not forced."""
    row = table.AGES['14']
    j, height = person.joints, spec['height']
    head = height - person.z(spec['head']['chin'])
    found = {'heads': height / head, 'legs': j['hipL'][2] / height,
             'upper_arm': float(np.linalg.norm(j['elbowR'] - j['shoulderR'])) / height,
             'forearm': float(np.linalg.norm(j['wristR'] - j['elbowR'])) / height,
             'hand': spec['hand_length'] / height}
    for key, value in found.items():
        print(f'  {key}: his {value:.3f}, the table {row.get(key, float("nan")) if isinstance(row, dict) else getattr(row, key, float("nan"))}')


def build(key, spec):
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    spec['hands']['scale'] = hand_scale(base, spec['hand_length'])
    print(f'  hand scale {spec["hands"]["scale"]:.3f}')
    try:
        table_check(person, spec)
    except Exception as error:   # the table is a check only
        print(f'  proportions table not read: {error}')
    face = [None]

    def head_shot_kept(*arguments):
        shot = head_shot(*arguments)
        if Path(arguments[1]).name == 'dace-head-front.jpg':
            face[0] = shot
        return shot
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    hand_skin(person, spec, face[0])
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = shirt_outline(person, spec['shirt_outline']) if shell['name'] == 'shirt' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    add_satchel(person, spec['satchel'])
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


build('dace', DACE)
