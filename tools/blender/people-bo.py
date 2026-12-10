"""Bo, nine, dressed from his photographs on the male jointed body (PEOPLE-REBUILD-LATER-NIGHTS).

A story person by the worked example of Clinker's boy (`people-clinkers-boy.py`), whose helpers this file repeats: one
row of measures read off `tools/blender/references/later-nights/bo-*.jpg`. His coat, faded olive and buttoned wrong,
is one shell from the collar to its uneven hem at mid-thigh; his arms are their own shells, the sleeves to his wrists;
his trousers run from under the coat to his boots, patched at both knees. His head and his knitted hat are carved
together from the two head photographs (`people-head.py`): his fringe is painted, not built in locks. Two knitted
mittens hang on strings from his cuffs, as the card asks ("mittens on a string"). The base body gives his hands, both
open, in his face's colour with a little dirt.

He is 1.31 m, the row for nine and ten of `child_proportions.py`, a little smaller than Clinker's boy. His head is made
the table's size counting his hat, as the boy's was counted with his hair (the look judge on the boy, 10 December 2026:
1.349 m and 6.09 heads passed): his chin is set 15 rows below where the body photograph shows it.

He carries nothing.

blender -b --factory-startup -t 2 --python tools/blender/people-bo.py -- --root . [--render DIR]
"""
import argparse
import json
import math
import runpy
import sys
from pathlib import Path

H = 1.31 / (1463 - 391)   # metres for each pixel of his body photographs (the top of his hat, row 391, to the ground)
COLLAR, HEM = 578, 1092
FRONT_HEAD = 'bo-head-front.jpg'
BOY = {
    'out': 'bo.glb', 'base': 'Male', 'height': 1.31, 'age': '9-10',
    'photos': 'later-nights/bo-{}.jpg', 'side_file': 'left', 'blue': True,
    # His arms are about 23 degrees out from his sides in the photographs; lowered by this after painting, they hang
    # about 13 degrees out, clear of his coat (round 1's first build lowered them 25 degrees, into it).
    'rest_angle': 10,
    # View: centre column, ground row, crown row.
    'views': {'front': (512, 1463, 391), 'rear': (511, 1463, 391), 'side': (523, 1463, 391)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve
    # where it meets the coat; the wrist is where the hand leaves the cuff. The elbow is the table's forearm length
    # (.138 of his height) up the sleeve from the wrist.
    'joints': {
        'pelvis': (512, 925, 0.), 'chest': (512, 715, .005),
        'shoulderL': (424, 640, .015), 'shoulderR': (600, 640, .015),
        'elbowL': (361, 786, .015), 'elbowR': (663, 786, .015),
        'wristL': (302, 922, -.01), 'wristR': (722, 922, -.01),
        'tipL': (248, 1008, -.025), 'tipR': (776, 1008, -.025),
        'hipL': (458, 955, 0.), 'hipR': (568, 955, 0.),
        'kneeL': (453, 1165, 0.), 'kneeR': (571, 1165, 0.),
        'ankleL': (433, 1418, .02), 'ankleR': (588, 1418, .02),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row (set by `set_crowns`) and chin row, and the rows of the eyes.
    'head': {'chin': 565, 'neck_to': COLLAR + 22, 'close': {'front': [515, None, 890], 'side': [545, None, 870]},
             'eyes': {'front': 540, 'side': 565}},
    'hair_open': 6,
    # Nothing of his hair hangs beside his jaw; these rows, below his ear lobes, cut nothing from the outline and only
    # bound the rows `widen_hair` compares.
    'hair_cut': ((800, 300, 740), (900, 300, 740)),
    'neck': (.040, .042),
    'neck_in_collar': .15,
    # His hat is thick rib-knit and sits wide: spread to the outline and raised a little, its ribs lumped small.
    'hair_widen': {'open': 3, 'band': 24, 'most': 1.10, 'from': .075, 'puff': .004, 'puff_from': .12,
                   'lumps': {'count': 24, 'from': .09, 'height': (.002, .004), 'across': .010, 'above': .010,
                             'below': .020}},
    # No locks: his fringe lies flat under the hat's brim and is painted from the head photographs.
    'locks': {'segments': 6, 'sides': 6, 'round': .35, 'paint_reach': .6, 'list': []},
    # His boots from the row where his trousers end: a little wider, a little warmer, the toes darker.
    'boots': {'row': 1340, 'wider': .10, 'colour': (1., .96, .88), 'toes': (1440, .9)},
    'cheeks': (.018, .045, .095, .028, 1.),
    # His lower face's own shadows lifted only a little: his chapped cheeks and the cold are meant.
    'shadow_lift': {FRONT_HEAD: ((700, 890), (300, 740), 32, 1.3, 132, (60, 20)),
                    'bo-head-left.jpg': ((650, 870), (180, 560), 32, 1.3, 128, (60, 20))},
    # His palms face forward on the body photographs: the skin on each hand's box is brought to his face's colour on
    # the front head photograph (rows, columns across the bridge of his nose, between his red cheeks).
    'hand_skin': ((610, 660), (470, 560)),
    # A little dirt on his hands, from the cuffs at his wrists (row 905) down: nothing clean, he is less grey than
    # Clinker's boy.
    'hand_ash': {'from_row': 905, 'wider': 40, 'least': .12, 'more': .30, 'darker': .55,
                 'dirt': (1., .95, .88)},
    # Both hands open, the fingers a little bent, empty.
    'hand_pose': {
        'R': {'index': (12, 18, 10), 'middle': (14, 22, 12), 'ring': (16, 24, 12), 'pinky': (18, 26, 12), 'thumb': (6, 10, 8)},
        'L': {'index': (12, 18, 10), 'middle': (14, 22, 12), 'ring': (16, 24, 12), 'pinky': (18, 26, 12), 'thumb': (6, 10, 8)},
    },
    # His hand from the wrist to the farthest fingertip: .127 m on the photograph, .136 m in the table; between.
    'hand_length': .131,
    # His hands on each photograph (left column, top row, right column, bottom row). On the side photograph, the hand
    # behind his back.
    'hands': {'curl': 1.0, 'photo': {
        'front': {'L': (222, 912, 300, 1015), 'R': (722, 912, 800, 1015)},
        'rear': {'L': (735, 900, 815, 1005), 'R': (205, 900, 290, 1005)},
        'side': (700, 870, 840, 975), 'left': (700, 870, 840, 975)}},
    # His mittens, each on a string from its cuff: the string's top and bottom (column, row on the front photograph),
    # the mitten's box on each photograph, and its thickness. On the side photograph the forward one is his left.
    'mittens': {
        'string': {'L': ((352, 905), (347, 992)), 'R': ((669, 905), (676, 1007))},
        'photo': {'front': {'L': (318, 990, 374, 1118), 'R': (648, 1005, 707, 1125)},
                  'rear': {'L': (655, 1000, 710, 1120), 'R': (318, 985, 372, 1115)},
                  'side': {'L': (306, 960, 359, 1080), 'R': (656, 985, 715, 1100)},
                  'left': {'L': (306, 960, 359, 1080), 'R': (656, 985, 715, 1100)}},
        'thick': .024, 'string_width': .003},
    # The mittens' own joints, each from its string's top at the cuff to the mitten's lowest point.
    'extra_rig': [('mitten.' + s, 'forearm.' + s, 'mittenTop' + s, 'mittenLow' + s) for s in 'LR'],
    'shells': [
        # His coat keeps the shell name jacket, which the helpers below look for.
        {'name': 'jacket', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 20, 'power': 2.35, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.022, .012, .012), 'weights': 'trunk', 'caps': {'top': (.6, .02)},
         'avoid': 'hands'},
        {'name': 'arm', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 12, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        # Above the row where his legs part, each leg keeps that row's width.
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (1000, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': 1100, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .006, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The coat's own outline on the side photograph while it is measured: his arms are spread forward and back across
    # his body from his shoulders to row 800 (row, front edge, back edge).
    'jacket_outline': {
        'side': ((600, 470, 585), (640, 455, 598), (680, 445, 600), (720, 437, 600), (760, 430, 598), (800, 424, 595)),
    },
    'tint': (.88, .86, .84), 'atlas': 1024, 'quality': 80, 'max_triangles': 6500, 'far_triangles': 1740,
    'max_bytes': 520000,
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/people'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / BOY['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_bo_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Matrix, Vector
import child_proportions as table


def opened(mask, width):
    """The outline without anything thinner than about `width` pixels: loose strays of hair."""
    return B['grow'](B['shrink'](mask, width), width)


def head_shot(*arguments):
    """The library's photograph of his head, made ready for carving and painting his hair from the hair alone.
    On the front head photograph the hair beside his jaw is taken out of the outline. On both, loose strays are taken
    off the outline, and inside it the hair's pixels that the blue backdrop shows through (bluer than they are red)
    are put aside with the outline's rim. Everything put aside is filled from the hair or skin beside it, as the
    library fills the backdrop, so no sky or backdrop is painted into his hair. Then his lower face's shadows are
    lifted on both head photographs."""
    shot = B['Shot'](*arguments)
    name = Path(arguments[1]).name
    before = int(shot.mask.sum())
    if name == FRONT_HEAD:
        edges = BOY['hair_cut']
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
        cols = np.arange(shot.mask.shape[1])
        for row, a, b in zip(rows, first, last):
            shot.mask[row, (cols < a) | (cols >= b)] = False
        print(f'  hair beside the jaw left out of the front head photograph: {before - int(shot.mask.sum())} pixels')
    shot.mask = opened(shot.mask, BOY['hair_open'])
    rgb = shot.photo.rgb().astype(float)
    chin_row = BOY['head']['close']['front' if name == FRONT_HEAD else 'side'][2]
    bluish = rgb[..., 2] > rgb[..., 0] - 4
    bluish[chin_row:] = False
    known = B['shrink'](shot.mask, 3) & ~bluish
    shot.photo.bleed(known, passes=16)
    shot.photo._rgb = None
    shot.rgb = shot.photo.rgb().astype(np.float32)
    shot.near = B['grow'](shot.mask, 3)
    print(f'  {name}: {before - int(shot.mask.sum())} pixels of strays off the outline, '
          f'{int((shot.mask & ~known).sum())} rim and backdrop pixels in the hair filled from beside them')
    lift = BOY['shadow_lift'].get(name)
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


def lift_shadows(shot, rows, cols, radius, most, level, fades=(60, 60)):
    """The head photographs' own deep shadows on his lower face belong to the light they were taken in; painted on
    his carved face they read as a beard. On his skin there each pixel is brightened by as much as its surroundings (a
    box `radius` pixels wide) fall short of `level`, by at most `most` times. The whole box is lifted alike, so his
    lips and the line of his mouth stay darker than the skin beside them. The zone fades in over `fades` pixels at
    its top and its bottom and over 60 at each side, so no edge of it shows across his face or neck."""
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
    down = np.clip(np.minimum((np.arange(h) - rows[0]) / fades[0], (rows[1] - np.arange(h)) / fades[1]), 0, 1)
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
            ash_skin(shot, box, spec['hand_ash'])
        print(f'  hand skin on the {name} photograph brought to his face, colour {np.round(target).astype(int).tolist()}, '
              f'then greyed with ash')


def ash_skin(shot, box, ash):
    """The photographs give him clean pale hands; the story gives every child here the night's dirt. Skin from the
    cuff to the fingertips, the hand's box widened to take in the wrist, is greyed and darkened in soft blotches,
    more on the backs of the fingers than at the wrist, keeping its light and shade."""
    rgb = shot.rgb
    left, top, right, bottom = box
    left, right, top = max(0, left - ash['wider']), min(rgb.shape[1], right + ash['wider']), ash['from_row']
    part = rgb[top:bottom, left:right]
    r, g, b = part[..., 0], part[..., 1], part[..., 2]
    skin = shot.mask[top:bottom, left:right] & (r > b + 12) & (part.mean(axis=2) > 90)
    y, x = np.mgrid[top:bottom, left:right].astype(float)
    blotch = .5 + .25 * np.sin(x * .19 + 1.3) * np.cos(y * .23 + .4) + .25 * np.sin((x - y) * .07 + 2.1)
    down = np.clip((y - top) / max(1, bottom - top), 0, 1)
    a = np.clip(ash['least'] + ash['more'] * (.6 * blotch + .4 * down), 0, .9)[skin][:, None]
    tone = part[skin]
    grey = tone.mean(axis=1, keepdims=True)
    part[skin] = (tone * (1 - a) + grey * a) * (1 - ash['darker'] * a) * np.array(ash['dirt'], np.float32)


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
    """The library closes the jacket's collar and the arms' cuffs a little way inside with a dark patch, so an open end
    never shows the sky. Round the neck and the wrists that patch shows as a black gap between skin and cloth, so those
    caps take another colour: the collar's takes the jacket's own picture at the nearest point (his shirt at the throat, the jacket behind),
    and each cuff's takes his wrist's skin 3 cm beyond it. The trousers' caps stay dark. In round 1
    the collar's took his undershirt's grey; with his neck brought in, in round 2, it showed beside his neck as grey
    patches."""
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
    shirt = next(p['object'].data for p in person.parts if p['name'] == 'jacket')
    shirt_co = np.empty(len(shirt.vertices) * 3)
    shirt.vertices.foreach_get('co', shirt_co)
    shirt_co = shirt_co.reshape(-1, 3)
    shirt_uv = np.zeros((len(shirt_co), 2))
    for loop in shirt.loops:
        shirt_uv[loop.vertex_index] = shirt.uv_layers[0].data[loop.index].uv
    for polygon in mesh.polygons:
        centre = np.mean([mesh.vertices[i].co[:] for i in polygon.vertices], axis=0)
        if centre[2] > collar - .06:
            # Each corner takes the shirt's own picture at the nearest point of the shirt, so the lid inside his
            # collar is the shirt's cloth, shaded as the cloth beside it is; one colour for all of it read as flat pale
            # patches beside his neck.
            for index, vertex in zip(polygon.loop_indices, polygon.vertices):
                point = np.array(mesh.vertices[vertex].co[:])
                layer[index].uv = shirt_uv[int(np.argmin(np.linalg.norm(shirt_co - point, axis=1)))]
            counts['neck'] += 1
            continue
        else:
            side = next((s for s, (wrist, _) in places.items() if np.linalg.norm(centre - wrist) < .07), None)
            if side is None:
                continue
            uv, key = places[side][1], side
        for index in polygon.loop_indices:
            layer[index].uv = uv
        counts[key] += 1
    print(f'  caps recoloured: {counts["neck"]} faces round the neck in the shirt\'s cloth, {counts["L"]} and '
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


def set_crowns(spec):
    """Each head photograph's crown row: the top of the hair's own mass once loose strays are taken off the outline,
    on the front photograph; on the side one, the row that puts his eyes at the same height as the front one does
    (the two photographs' hair stands differently high). The side photograph's own top is printed beside it."""
    head = spec['head']
    folder = root / 'tools/blender/references'
    tops = {}
    for name, file in (('front', 'head-front'), ('side', 'head-left')):
        rgb = B['Photo'](folder / spec['photos'].format(file)).rgb().astype(int)
        mask = opened((rgb[:, :, 2] - rgb[:, :, 0] < 65) | (rgb[:, :, 2] - rgb[:, :, 1] < 52), spec['hair_open'])
        tops[name] = int(np.flatnonzero(mask.sum(axis=1) >= 20)[0])
    front, side = head['close']['front'], head['close']['side']
    eyes = head['eyes']
    front[1] = tops['front']
    share = (eyes['front'] - front[1]) / (front[2] - front[1])
    side[1] = int(round((eyes['side'] - share * side[2]) / (1 - share)))
    print(f'  crown rows: front {front[1]}, side {side[1]} (the side photograph\'s hair reaches row {tops["side"]})')


def close_neck(person, spec):
    """His neck below the jaw brought within the width and depth his head photographs show it, round the head
    joint's middle line: the carve took the collar's spread on the head photographs for neck."""
    half_x, half_y = spec['neck']
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    chin = person.z(spec['head']['chin'])
    mesh = head.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    middle = person.joints['head'][1]
    # Narrower still where it goes into his collar, so it stays inside the shirt there: in round 2 it showed through
    # beside the collar from the front as pale, jagged bits.
    narrow = 1 - spec['neck_in_collar'] * np.clip((person.z(COLLAR) + .012 - co[:, 2]) / .02, 0, 1)
    half_x, half_y = half_x * narrow, half_y * narrow
    reach = np.sqrt((co[:, 0] / half_x) ** 2 + ((co[:, 1] - middle) / half_y) ** 2)
    below = np.clip((chin - .006 - co[:, 2]) / .012, 0, 1)
    pull = np.where(reach > 1, 1 / np.maximum(reach, 1e-6), 1.)
    share = 1 - below * (1 - pull)
    co[:, 0] *= share
    co[:, 1] = middle + (co[:, 1] - middle) * share
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()
    print(f'  neck: {int((share < .98).sum())} points brought in to {2 * spec["neck"][0]:.3f} m wide and '
          f'{2 * spec["neck"][1]:.3f} m deep, {spec["neck_in_collar"]:.0%} less in the collar')


def brown_boots(person, spec):
    """His boots' colour on every body photograph shifted from pinkish grey to brown, and their toes darkened."""
    boots = spec['boots']
    for name in ('front', 'rear', 'side'):
        shot = person.shots[name]
        part = shot.rgb[boots['row']:]
        inside = shot.mask[boots['row']:]
        part[inside] = part[inside] * np.array(boots['colour'], np.float32)
        toe_row, toe = boots['toes']
        shot.rgb[toe_row:][shot.mask[toe_row:]] *= toe
    print(f'  boots browned on the body photographs below row {boots["row"]}')


def widen_boots(person, spec):
    """His boots made wider about each ankle, fading in over 3 cm above where they begin, on the legs and on the
    caps closing their soles."""
    boots = spec['boots']
    top = person.z(boots['row'])

    def wider(points, side):
        ankle = person.joints['ankle' + side][0]
        grow = 1 + boots['wider'] * np.clip((top + .015 - points[:, 2]) / .03, 0, 1)
        points[:, 0] = ankle + (points[:, 0] - ankle) * grow
        return points
    for side in 'LR':
        leg = next(part['object'] for part in person.parts if part['name'] == 'leg' + side)
        co = np.empty(len(leg.data.vertices) * 3)
        leg.data.vertices.foreach_get('co', co)
        leg.data.vertices.foreach_set('co', wider(co.reshape(-1, 3), side).ravel())
        leg.data.update()
    verts = np.array(person.caps['verts'], float)
    low = verts[:, 2] < top + .02
    for side, sign in (('L', -1), ('R', 1)):
        mine = low & (np.sign(verts[:, 0]) == sign)
        verts[mine] = wider(verts[mine], side)
    person.caps['verts'] = [tuple(v) for v in verts]
    print(f'  boots {boots["wider"]:.0%} wider below {top:.2f} m')


def hair_at_sides(person, spec, image, front):
    """The sides of his head above his ears painted again from the front head photograph wherever that photograph
    shows hair there. The library paints a head's sides from the side photograph, and on his the skin of his temples
    stands in front of his hair, so the hair hanging over his temples on the front photograph was painted as skin and
    his hair read from the front as a cap sitting on top of his head."""
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    positions, normals, uv = B['triangles'](head)
    w, h = image.size
    xy = np.stack([uv[..., 0] * w, uv[..., 1] * h], axis=-1)
    values, hit = B['raster'](xy, np.concatenate([positions, normals], axis=-1).astype(np.float32), (h, w))
    points, facing = values[hit][:, :3].astype(float), values[hit][:, 3:].astype(float)
    facing /= np.maximum(np.linalg.norm(facing, axis=1), 1e-9)[:, None]
    chin = person.z(spec['head']['chin'])
    side = np.clip((np.abs(points[:, 0]) - .05) / .02, 0, 1) * np.clip((points[:, 2] - chin - .05) / .01, 0, 1)
    # Only where the surface faces partly forward: painted onto the head's flat sides, the front photograph's hair was
    # drawn out into streaks.
    side *= np.clip((-facing[:, 1] - .15) / .35, 0, 1)
    col, row = front.px(points)
    sample = front.sample(col, row)
    hairy = (sample.mean(axis=1) < 85) & front.solid(col, row)
    share = (side * hairy * .9)[:, None]
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)
    pixels[..., :3][hit] = pixels[..., :3][hit] * (1 - share) + sample / 255 * share
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    image.pack()
    print(f'  hair at the sides of his head painted from the front head photograph on {int((share > .1).sum())} texels')


def lift_under_chin(person, spec, image):
    """The paint under his chin and down the front of his neck brought towards his cheeks' lightness, by at most 18%,
    fading out over a centimetre or two at every edge. His chin and the neck under it face downward, so by the gate's
    lamp light they fell into a dark patch that read as a goatee, though by then their paint was within 8 to 18% of his
    cheeks'. Each texel keeps its own hue."""
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    positions, normals, uv = B['triangles'](head)
    w, h = image.size
    xy = np.stack([uv[..., 0] * w, uv[..., 1] * h], axis=-1)
    values, hit = B['raster'](xy, np.concatenate([positions, normals], axis=-1).astype(np.float32), (h, w))
    points, facing = values[hit][:, :3].astype(float), values[hit][:, 3:].astype(float)
    facing /= np.maximum(np.linalg.norm(facing, axis=1), 1e-9)[:, None]
    chin = person.z(spec['head']['chin'])
    x, z = points[:, 0], points[:, 2]
    zone = (np.clip((.045 - np.abs(x)) / .015, 0, 1) * np.clip((z - (chin - .035)) / .012, 0, 1) *
            np.clip((chin + .012 - z) / .01, 0, 1) * np.clip((-facing[:, 1] - .1) / .3, 0, 1))
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)
    rgb = pixels[..., :3][hit]
    light = rgb.mean(axis=1) * 255
    gain = 1 + (np.clip(145 / np.maximum(light, 1), 1, 1.18) - 1) * zone
    pixels[..., :3][hit] = np.minimum(rgb * gain[:, None], 1)
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    image.pack()
    print(f'  under the chin and down the neck: {int((gain > 1.02).sum())} texels lifted')


def head_points(person, image):
    """The head part's points, their normals, each point's place on the atlas and its painted colour there."""
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    mesh = head.data
    mesh.update()
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    normal = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('normal', normal)
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers[0].data.foreach_get('uv', uv)
    index = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get('vertex_index', index)
    vertex_uv = np.zeros((len(mesh.vertices), 2))
    vertex_uv[index] = uv.reshape(-1, 2)
    w, h = image.size
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)[..., :3]
    colour = pixels[np.clip((vertex_uv[:, 1] * h).astype(int), 0, h - 1),
                    np.clip((vertex_uv[:, 0] * w).astype(int), 0, w - 1)]
    return head, co.reshape(-1, 3), normal.reshape(-1, 3), vertex_uv, colour


def front_outline(spec):
    """The front head photograph's outline with the hair beside his jaw cut away, as `head_shot` cuts it, and only
    strays thinner than spec['hair_widen']['open'] pixels taken off, so the curls on its edge stay."""
    rgb = B['Photo'](root / 'tools/blender/references' / spec['photos'].format('head-front')).rgb().astype(int)
    mask = (rgb[:, :, 2] - rgb[:, :, 0] < 65) | (rgb[:, :, 2] - rgb[:, :, 1] < 52)
    edges = spec['hair_cut']
    rows = np.arange(edges[0][0], edges[-1][0] + 1)
    first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
    last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
    cols = np.arange(mask.shape[1])
    for row, a, b in zip(rows, first, last):
        mask[row, (cols < a) | (cols >= b)] = False
    mask[edges[-1][0]:] = False
    return opened(mask, spec['hair_widen']['open'])


def widen_hair(person, spec, image, front):
    """His hair pushed out at the sides until his head's outline from the front reaches the front head photograph's,
    curls on its edge and all: band by band of rows, each side of his hair is spread across by the share the
    photograph's outline stands beyond the carved one. Only his hair moves, the more the further out it is from his
    face, above his ear lobes. The carve meets the two head photographs' outlines at once, and with the loose strands
    taken off them, so in round 2 his hair read from the front as a smooth cap, narrower than his photograph's mop."""
    settings = spec['hair_widen']
    head, co, _, _, colour = head_points(person, image)
    chin = person.z(spec['head']['chin'])
    outline = front_outline(spec)
    col, row = front.px(co)
    centre = front.centre
    band = settings['band']
    first, last = int(row.min()), int(min(row.max(), spec['hair_cut'][-1][0]))
    starts = np.arange(first, last, band)
    scale = np.ones((2, len(starts)))
    for k, start in enumerate(starts):
        lines = outline[start:start + band]
        inside = (row >= start) & (row < start + band)
        for s, sign in enumerate((-1, 1)):
            mine = inside & (sign * (col - centre) > 0)
            if not mine.any():
                continue
            carved = (sign * (col[mine] - centre)).max()
            reach = [sign * (np.flatnonzero(line)[[0, -1][s]] - centre) for line in lines if line.any()]
            if reach and carved > 20:
                scale[s, k] = np.clip(np.mean(reach) / carved, 1, settings['most'])
    # Each band's spread is eased with its neighbours', so no band juts out alone.
    padded = np.pad(scale, ((0, 0), (1, 1)), mode='edge')
    scale = (padded[:, :-2] + 2 * padded[:, 1:-1] + padded[:, 2:]) / 4
    hair = np.clip((.40 - colour.mean(axis=1)) / .08, 0, 1)
    out = np.clip((np.abs(co[:, 0]) - .035) / .03, 0, 1)
    above = np.clip((co[:, 2] - chin - settings['from']) / .02, 0, 1)
    which = np.clip(np.searchsorted(starts, row) - 1, 0, len(starts) - 1)
    spread = np.where(co[:, 0] < 0, scale[0, which], scale[1, which])
    share = hair * out * above
    co[:, 0] *= 1 + (spread - 1) * share
    # Then the whole mop above his brows stands off his head by `puff` metres along its own facing, for the
    # thickness the photograph's loose curls give it.
    _, _, normal, _, _ = head_points(person, image)
    puffed = hair * np.clip((co[:, 2] - chin - settings['puff_from']) / .02, 0, 1)
    co += normal * (settings['puff'] * puffed)[:, None]
    # Then clumps raised in it, each a ridge running down from a point of his hair, short above the point and long
    # below it, so his mop is lumpy with locks and its outline rough. They take the hair's own paint with them.
    lumps = settings['lumps']
    rng = np.random.default_rng(11)
    # None on the very top, where in the first try they squared off his crown.
    hairy = np.flatnonzero((hair > .5) & (co[:, 2] > chin + lumps['from']) & (co[:, 2] < co[:, 2].max() - .035))
    raised = np.zeros(len(co))
    for index in rng.choice(hairy, lumps['count'], replace=False):
        middle = co[index]
        across = np.hypot(co[:, 0] - middle[0], co[:, 1] - middle[1])
        rise = co[:, 2] - middle[2]
        along = np.where(rise > 0, rise / lumps['above'], rise / lumps['below'])
        height = rng.uniform(*lumps['height'])
        raised = np.maximum(raised, height * np.exp(-(across / lumps['across']) ** 2 - along ** 2))
    co += normal * (raised * hair)[:, None]
    head.data.vertices.foreach_set('co', co.ravel())
    head.data.update()
    print(f'  hair spread across by up to {(scale.max() - 1) * 100:.0f}% (bands: left '
          f'{" ".join(f"{v:.2f}" for v in scale[0])}; right {" ".join(f"{v:.2f}" for v in scale[1])}) '
          f'on {int((share * (spread - 1) > .005).sum())} points')


def add_locks(person, spec, image):
    """Locks of hair breaking his outline: tapering clumps, flat across and thicker at the root, each rooted in his
    hair, following his head down the way it falls and standing out from it by more towards its end, the end turned
    out. Five fall over his forehead in uneven lengths, breaking up the fringe; the rest lie across his outline at his
    temples, above his ears, on top and at the nape. Each point of a lock is painted from his painted hair: from the
    hair as far above its root, back into his hair, as the point lies below it, so the lock carries the hair's own
    light and dark strands. In round 2 twenty thin tubes, one colour along their length, read as small wire rings."""
    settings = spec['locks']
    head, co, normal, _, colour = head_points(person, image)
    chin = person.z(spec['head']['chin'])
    hair = (colour.mean(axis=1) < .33) & (co[:, 2] > chin + .06)
    centre = np.array((0., .01, chin + .11))
    # The hair's painted texels with their places on his head: where each point of a lock takes its paint.
    positions, _, uv = B['triangles'](head)
    w, h = image.size
    xy = np.stack([uv[..., 0] * w, uv[..., 1] * h], axis=-1)
    values, hit = B['raster'](xy, positions.astype(np.float32), (h, w))
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(h, w, 4)[..., :3]
    texel_rows, texel_cols = np.nonzero(hit)
    texel_at = values[hit].astype(float)
    dark = (pixels[hit].mean(axis=1) < .30) & (texel_at[:, 2] > chin + .06)
    pick = np.flatnonzero(dark)
    pick = np.random.default_rng(7).choice(pick, min(len(pick), 12000), replace=False)
    texel_at = texel_at[pick]
    texel_uv = np.stack([(texel_cols[pick] + .5) / w, (texel_rows[pick] + .5) / h], axis=1)

    segments, sides = settings['segments'], settings['sides']
    verts, faces, uvs = [], [], []
    for lock in settings['list']:
        if 'x' in lock:
            # A fringe lock: rooted just above his hairline at this distance across his forehead.
            strip = hair & (-co[:, 1] > .04) & (np.abs(co[:, 0] - lock['x']) < .012) & (co[:, 2] > chin + .145)
            hairline = co[strip, 2].min()
            choice = np.flatnonzero(strip)
            root_index = choice[np.argmin(np.abs(co[choice, 2] - hairline - lock['above']))]
        else:
            choice = np.flatnonzero(hair)
            root_index = choice[np.argmax((co[choice] - centre) @ B['unit'](lock['aim']))]
        root_point, root_normal = co[root_index], B['unit'](normal[root_index])
        fall = B['unit'](lock['fall'])
        step = lock['length'] / segments
        point = root_point - root_normal * .003
        start = len(verts)
        centres = []
        for s in range(segments + 1):
            t = s / segments
            near = int(np.argmin(np.linalg.norm(co - point, axis=1)))
            out = B['unit'](normal[near])
            # Kept off his head by more towards its end.
            lift = (point - co[near]) @ out
            least = .0015 + lock['stand'] * t
            if s > 0 and lift < least:
                point = point + out * (least - lift)
            direction = B['unit'](fall + out * (lock['out'] * (1 - t) + lock['flick'] * t ** 2))
            across = B['unit'](np.cross(direction, out))
            thick = B['unit'](np.cross(across, direction))
            half_width = lock['width'] / 2 * (1 - .6 * t ** 1.3) * (1 + .15 * math.sin(math.pi * min(t * 2.5, 1)))
            half_thick = max(half_width * settings['round'], .0012)
            centres.append(point.copy())
            for j in range(sides):
                a = 2 * math.pi * j / sides
                verts.append(point + half_width * math.cos(a) * across + half_thick * math.sin(a) * thick)
            if s < segments:
                point = point + direction * step
        # It ends in a point a little beyond its last ring, not cut off square.
        tip_index = len(verts)
        verts.append(centres[-1] + direction * step * .4)
        ring_faces = []
        for s in range(segments):
            for j in range(sides):
                a, b = start + s * sides + j, start + s * sides + (j + 1) % sides
                ring_faces.append((a, b, b + sides, a + sides))
        for j in range(sides):
            ring_faces.append((start + segments * sides + j, start + segments * sides + (j + 1) % sides, tip_index))
        # Each lock's sides face outward from its middle line.
        lock_verts = np.array(verts[start:])
        a, b, c = (lock_verts[i - start] for i in ring_faces[sides][:3])
        if np.cross(b - a, c - a) @ (a - centres[1]) < 0:
            ring_faces = [tuple(reversed(face)) for face in ring_faces]
        faces += ring_faces
        # Its paint: each point's place mirrored back up through the root into his hair.
        for s in range(segments + 1):
            mirrored = root_point + (root_point - centres[s]) * settings['paint_reach']
            for j in range(sides):
                v = verts[start + s * sides + j]
                spot = mirrored + (v - centres[s])
                uvs_index = int(np.argmin(np.linalg.norm(texel_at - spot, axis=1)))
                uvs.append(texel_uv[uvs_index])
        uvs.append(uvs[-1])
    verts = np.array(verts)
    vertex_uv = np.array(uvs)
    loop_uv = np.array([vertex_uv[v] for face in faces for v in face])
    obj = B['make_object']('locks', verts, faces, {'head': np.ones(len(verts))}, loop_uv)
    person.parts.append({'name': 'locks', 'object': obj, 'side': ''})
    print(f'  locks: {len(settings["list"])} of them, {sum(len(f) - 2 for f in faces)} triangles, '
          f'painted from {len(texel_at)} hair texels')


def table_check(person, spec):
    """His measures beside his age's row of the proportions table, printed, not forced."""
    row = table.AGES[spec['age']]
    j, height = person.joints, spec['height']
    head = height - person.z(spec['head']['chin'])
    found = {'heads': height / head, 'legs': j['hipL'][2] / height,
             'upper_arm': float(np.linalg.norm(j['elbowR'] - j['shoulderR'])) / height,
             'forearm': float(np.linalg.norm(j['wristR'] - j['elbowR'])) / height,
             'hand': spec['hand_length'] / height}
    for key, value in found.items():
        print(f'  {key}: his {value:.3f}, the table {row.get(key, float("nan")) if isinstance(row, dict) else getattr(row, key, float("nan"))}')


def thin_to(obj, limit):
    """Thin a body to at most `limit` triangles by collapsing edges, keeping its picture and weights; returns the
    count. A body already within it is left as it is."""
    obj.data.calc_loop_triangles()
    count = len(obj.data.loop_triangles)
    ratio = .985 * limit / count
    while count > limit:
        modifier = obj.modifiers.new('thin', 'DECIMATE')
        modifier.decimate_type = 'COLLAPSE'
        modifier.ratio = ratio
        modifier.use_collapse_triangulate = True
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        # The armature must not be applied with it: move the thinning to the top of the stack first.
        bpy.ops.object.modifier_move_to_index(modifier='thin', index=0)
        bpy.ops.object.modifier_apply(modifier='thin')
        obj.data.calc_loop_triangles()
        count = len(obj.data.loop_triangles)
        ratio *= .97
    # Thinning hard (the far level) can leave a face folded onto itself; Blender drops it here, not at export.
    if obj.data.validate(clean_customdata=False):
        obj.data.calc_loop_triangles()
        count = len(obj.data.loop_triangles)
        print(f'  {obj.name}: a folded face mended after thinning')
    return count


def add_mittens(person, spec):
    """Each mitten and its string, one closed piece hanging from the cuff, built where the photographs show it and
    painted from its box on each photograph. Each hangs on a joint of its own below the forearm, which the game keeps
    pointing down (hangMittens in src/world/story-people-view.js)."""
    m = spec['mittens']
    front = person.shots['front']
    person.mitten_tops = {}
    for side in 'LR':
        (top_col, top_row), (low_col, low_row) = m['string'][side]
        left, top, right, bottom = m['photo']['front'][side]
        behind = float(person.joints['wrist' + side][1])
        x = lambda col: (col - front.centre) * front.scale
        attach = np.array((x(top_col), behind, person.z(top_row)))
        hang = np.array((x(low_col), behind, person.z(low_row)))
        centre_x, half_w, half_d = x((left + right) / 2), (right - left) / 2 * front.scale, m['thick'] / 2
        z_top, z_low = person.z(top), person.z(bottom)
        verts, faces = [], []
        # The mitten: rings round its long axis, rounded at the fingers and drawn in a little at the cuff.
        shape = ((0., .45), (.06, .8), (.18, .97), (.4, 1.), (.62, .97), (.72, .86), (.8, .88), (1., .9))
        around = 10
        for along, width in shape:
            z = z_low + (z_top - z_low) * along
            for k in range(around):
                a = 2 * math.pi * k / around
                verts.append((centre_x + math.cos(a) * half_w * width, behind + math.sin(a) * half_d * width, z))
        rings = len(shape)
        for r in range(rings - 1):
            for k in range(around):
                a, b = r * around + k, r * around + (k + 1) % around
                faces.append((a, b, b + around, a + around))
        low_centre, top_centre = len(verts), len(verts) + 1
        verts += [(centre_x, behind, z_low - .004), (centre_x, behind, z_top)]
        faces += [(low_centre, (k + 1) % around, k) for k in range(around)]
        last = (rings - 1) * around
        faces += [(top_centre, last + k, last + (k + 1) % around) for k in range(around)]
        # The string: a thin four-sided cord from the cuff down to the mitten's top, closed at both ends.
        w = m['string_width'] / 2
        start = len(verts)
        for point in (attach, hang * .5 + attach * .5, np.array((centre_x, behind, z_top + .002))):
            for dx, dy in ((-w, -w), (w, -w), (w, w), (-w, w)):
                verts.append((point[0] + dx, point[1] + dy, point[2]))
        for r in range(2):
            for k in range(4):
                a, b = start + r * 4 + k, start + r * 4 + (k + 1) % 4
                faces.append((b, a, a + 4, b + 4))
        faces += [(start, start + 1, start + 2, start + 3), (start + 11, start + 10, start + 9, start + 8)]
        verts = np.array(verts)
        loop_uv = np.zeros((sum(len(f) for f in faces), 2))
        obj = B['make_object']('mitten' + side, verts, faces, {'mitten.' + side: np.ones(len(verts))}, loop_uv)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        size = B['wrap'](obj, np.array((centre_x, behind, (z_top + z_low) / 2)), np.array((0., 0., -1.)),
                         np.array((1., 0., 0.)), np.array((0., -1., 0.)), 1.)
        carry = {name: B['fit_box'](shot, verts[:start], m['photo'][name][side]) for name, shot in person.shots.items()}
        person.parts.append({'name': 'mitten' + side, 'object': obj, 'size': size, 'span': 1., 'carry': carry,
                             'side': side})
        person.mitten_tops[side] = (obj, start)
    print(f'  mittens: two on strings, {sum(len(f) - 2 for f in faces)} triangles each')


def hang_mittens(person):
    """The arms are lowered to rest after painting; the mittens are not on the arm's joints, so each is moved, not
    turned, by as far as its cuff moved, and its string still hangs straight down from the cuff, as a weight on a string
    does. Its joint runs from the string's top to the mitten's lowest point."""
    for side, sign in (('L', -1), ('R', 1)):
        obj, start = person.mitten_tops[side]
        co = np.empty(len(obj.data.vertices) * 3)
        obj.data.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        attach = co[start:start + 4].mean(0)
        # The library's own turn of the arm about the shoulder (`fit_rest_pose`), already applied to the shoulder's
        # joint, which stays where it is.
        origin = person.joints['shoulder' + side]
        turn = np.array(Matrix.Rotation(math.radians(person.spec.get('rest_angle', 2)) * sign, 3, 'Y'))
        moved = origin + turn @ (attach - origin)
        co = co + (moved - attach)
        # With his arms down, the mitten would hang inside the coat's side, where the photographs (arms out) never put
        # it: it drops until its top is level with his fingertips, as in the front photograph, and then moves out
        # sideways until it clears his coat and trousers, its string slanting from the cuff. The cuff end stays put.
        mitten, string = co[:start], co[start:]
        hand = next(p['object'] for p in person.parts if p['name'] == 'hand' + side)
        tips = min((hand.matrix_world @ v.co).z for v in hand.data.vertices)
        drop = max(0., float(mitten[:, 2].max()) - (tips - .01))
        mitten[:, 2] -= drop
        string[8:, 2] -= drop
        string[4:8, 2] -= drop / 2
        low, top = float(mitten[:, 2].min()), float(mitten[:, 2].max())
        depth = float(mitten[:, 1].mean())
        outer = -1.
        for part in person.parts:
            if part['name'] not in ('jacket', 'leg' + side):
                continue
            body = part['object']
            points = np.array([tuple(body.matrix_world @ v.co) for v in body.data.vertices])
            near = points[(points[:, 2] > low - .01) & (points[:, 2] < top + .01) & (abs(points[:, 1] - depth) < .08)]
            if len(near):
                outer = max(outer, float((near[:, 0] * sign).max()))
        inner = float((mitten[:, 0] * sign).min())
        out = max(0., outer + .006 - inner)
        mitten[:, 0] += out * sign
        string[8:, 0] += out * sign
        string[4:8, 0] += out * sign / 2
        co = np.vstack((mitten, string))
        obj.data.vertices.foreach_set('co', co.ravel())
        obj.data.update()
        person.joints['mittenTop' + side] = moved
        person.joints['mittenLow' + side] = moved - (0., 0., float(moved[2] - co[:, 2].min()))
        print(f'  mitten {side}: moved {np.linalg.norm(moved - attach) * 100:.1f} cm with its cuff, dropped {drop * 100:.1f} cm '
              f'to his fingertips, out {out * 100:.1f} cm to clear his coat (its edge {outer * 100:.1f} cm from his middle)')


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
        if Path(arguments[1]).name == FRONT_HEAD:
            face[0] = shot
        return shot
    set_crowns(spec)
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    close_neck(person, spec)
    hand_skin(person, spec, face[0])
    brown_boots(person, spec)
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = shirt_outline(person, spec['jacket_outline']) if shell['name'] == 'jacket' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    widen_boots(person, spec)
    add_mittens(person, spec)
    image, caps = B['paint'](person)
    light_caps(person, caps)
    hair_at_sides(person, spec, image, face[0])
    lift_under_chin(person, spec, image)
    widen_hair(person, spec, image, face[0])
    if spec['locks']['list']:
        add_locks(person, spec, image)
    B['fit_rest_pose'](person, caps)
    hang_mittens(person)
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
    for name, parent, head, tail in B['STORY_RIG'] + spec.get('extra_rig', []):
        bone = rig_data.edit_bones.new(name)
        bone.head, bone.tail = Vector(person.joints[head]), Vector(person.joints[tail])
        if parent:
            bone.parent = rig_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig_data.bones]
    assert not missing, f'weights for joints the game does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig

    count = thin_to(body, spec['max_triangles'])
    body['lod'] = 'near'
    # The far level: the same body thinned to the crew's far count, on the same joints and picture. The game draws it
    # beyond FAR_LEVEL_METRES, and alone where he is seen only across the gate.
    far = body.copy()
    far.data = body.data.copy()
    bpy.context.scene.collection.objects.link(far)
    far.name = far.data.name = body.name + '-far'
    far['lod'] = 'far'
    far_count = thin_to(far, spec['far_triangles'])
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, far, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=False, export_image_format='JPEG', export_image_quality=spec['quality'],
                              export_extras=True)
    size = target.stat().st_size
    print(f'{key}: {count} triangles near (limit {spec["max_triangles"]}), {far_count} far (limit '
          f'{spec["far_triangles"]}), {size} bytes (limit {spec["max_bytes"]}), {target}')
    assert count <= spec['max_triangles'] and far_count <= spec['far_triangles'] and size <= spec['max_bytes'], \
        'over the character budget'
    if args.render:
        B['review'](person, body, rig, Path(args.render))


build('bo', BOY)