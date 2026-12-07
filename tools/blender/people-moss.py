"""Moss, Big Bess's driver, dressed from his photographs on the male jointed body (PEOPLE-REBUILD-NIGHT-2).

A story person by the worked example of `people-story.py` (loaded here as a library) and of Rell's and Dace's builds
(`people-rell.py`, `people-dace.py`): one row of measures read off `tools/blender/references/night-2/moss-*.jpg`. His
long oilcloth driving coat is one shell from the collar to the hem, joined over the lap with a vent at the back; the
sleeves are their own shells; his trousers run from the hip to his boots. His head and his flat cap are carved from
the two head photographs (`people-head.py`). The base body gives his hands, both at rest and half closed, in his
face's colour.

He is 1.89 m, as the cast list has him (`src/world/cast.js`). His gauntlets, tucked through his belt, are their own
solid piece hung from his belt, painted only from the gauntlets on each photograph (`add_gauntlets`). While the coat
is measured, the side outline ends at the coat's own edges where the gauntlets or his spread arms cross it
(`coat_outline`).

What Rell's and Dace's builds learned over seven rounds is here from the first: hands in his face's skin colour, posed
in the model (`hand_skin`, `add_posed_hands`); the lower face's own shadows lifted as one area with soft edges, so the
line of his mouth stays and his grey beard is left as it is (`lift_shadows`); the hair hanging beside his jaw on the
front head photograph cut out of its outline before painting, and the loose strands taken off both head photographs'
outlines (`head_shot`); the cap carved from its own outline, with the crown rows set at the top of each photograph's
cap, so no lid is cut off it (`set_crowns`); his neck drawn in to the width his photographs show and narrower inside
the collar (`close_neck`); the collar's and cuffs' inner caps in the colour of the cloth or skin beside them
(`light_caps`); his arms lowered only part of the way, so they stand clear of his coat (`rest_angle`).

When he sits, his coat falls over his knees: its skirt near the hem goes with his shins as well as his thighs
(`drape_over_knees`). The library's `knee_drape` setting does this for the shells it builds, but it reads the rows of
its own example's photographs (376 to 429), which on his photographs are his chest; the same weighting is given here
over his own rows, from his knee to his hem. A long coat whose skirt went only with the thighs stood out level from
the lap like a table top on Rell's first seated look.

His oilcloth reads as stiff, waxed cloth: the coat and sleeves are less rough than the rest of him, so they take a
dull sheen from the light, more where the photographs show the wax's lighter creases (`oilcloth_sheen`).

blender -b --factory-startup -t 2 --python tools/blender/people-moss.py -- --root . [--render DIR]
"""
import argparse
import json
import math
import runpy
import sys
from pathlib import Path

H = 1.89 / (1463 - 72)   # metres for each pixel of his body photographs (cap's crown row 72 to the ground at row 1463)
COLLAR, HEM = 262, 1155
MOSS = {
    'out': 'moss.glb', 'base': 'Male', 'height': 1.89,
    'photos': 'night-2/moss-{}.jpg', 'side_file': 'left', 'blue': True,
    # His arms are 34 degrees out from his sides in the photographs; lowered by this after painting, they rest about
    # 16 degrees out, so his sleeves and hands hang clear of the coat's flared skirt.
    'rest_angle': 18,
    # View: centre column, ground row, crown row.
    'views': {'front': (512, 1463, 72), 'rear': (512, 1463, 72), 'side': (512, 1463, 72)},
    # Joints: column and row on the front photograph, then metres behind the side photograph's centre line. L is the
    # side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of the sleeve
    # where it meets the coat; the wrist is where the hand leaves the cuff. His knees are under the coat: their rows are
    # his height's share for a grown man, and their columns lie on the line from hip to ankle.
    'joints': {
        'pelvis': (512, 745, .01), 'chest': (512, 490, .005),
        'shoulderL': (372, 352, .015), 'shoulderR': (652, 352, .015),
        'elbowL': (246, 525, .02), 'elbowR': (776, 525, .02),
        'wristL': (150, 682, -.015), 'wristR': (868, 682, -.015),
        'tipL': (58, 798, -.03), 'tipR': (932, 792, -.03),
        'hipL': (455, 745, .01), 'hipR': (570, 745, .01),
        'kneeL': (405, 1066, 0.), 'kneeR': (600, 1066, 0.),
        'ankleL': (372, 1395, .025), 'ankleR': (620, 1395, .025),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row and chin row (the foot of his beard). The crown rows are set by
    # `set_crowns`. The side head photograph's centre is set between where his nose and his ear put it against the
    # body's side photograph.
    'head': {'chin': 252, 'neck_to': COLLAR + 22, 'close': {'front': [512, None, 1030], 'side': [492, None, 1110]},
             'eyes': {'front': 662, 'side': 760}},
    # Loose strands of hair, thinner than this many pixels, are taken off the head photographs' outlines.
    'hair_open': 6,
    # On the front head photograph his grey hair hangs beside his jaw below his ears; carved from the front it would
    # make lumps beside his jaw and neck. It leaves that photograph's outline: on each of these rows, everything left
    # of the first column and right of the second, the line of his jaw and beard (row, left, right).
    'hair_cut': ((850, 268, 772), (880, 300, 750), (920, 312, 738), (960, 322, 714), (1000, 300, 740)),
    # His neck below the jaw, as wide and as deep as the head photographs show it (half widths, metres), and the share
    # it is narrowed by inside his collar.
    'neck': (.058, .056),
    'neck_in_collar': .12,
    # His cheeks moved back after carving, as Rell's and Dace's were (see `recede_cheeks`): the most (metres), how far
    # out from his middle that is reached, how far above the chin it reaches; then the height of his mouth above the
    # chin (metres) and the share of the move kept beside it.
    'cheeks': (.022, .058, .12, .045, 1.),
    # Where his lower face's own shadows are lifted on each head photograph (rows, columns, the box's half width in
    # pixels, the most a pixel is brightened, the lightness the box is brought up to), then how many pixels the zone
    # fades over at its top and at its bottom. Only his skin is lifted, not his grey beard.
    'shadow_lift': {'moss-head-front.jpg': ((780, 1045), (290, 740), 32, 1.4, 150, (60, 20)),
                    'moss-head-left.jpg': ((860, 1120), (110, 560), 32, 1.4, 146, (60, 20))},
    # His palms face forward on the body photographs, far paler than the backs of his hands: the skin on each hand's
    # box is brought to his face's colour on the front head photograph (rows, columns of his left cheek).
    'hand_skin': ((700, 790), (330, 440)),
    # The base hand's finger joints bent by these angles (degrees at the knuckle, the middle and the last joint): both
    # hands at rest, half closed, ready for a wheel.
    'hand_pose': {
        'R': {'index': (24, 32, 18), 'middle': (28, 36, 20), 'ring': (32, 40, 22), 'pinky': (36, 42, 22), 'thumb': (8, 14, 10)},
        'L': {'index': (24, 32, 18), 'middle': (28, 36, 20), 'ring': (32, 40, 22), 'pinky': (36, 42, 22), 'thumb': (8, 14, 10)},
    },
    # His hand from the wrist to the farthest fingertip on the front photograph (metres): the base hand is made this long.
    'hand_length': math.dist((868, 682), (932, 792)) * H,
    # His hands on each photograph (left column, top row, right column, bottom row). On the side photograph, the hand
    # behind his back.
    'hands': {'curl': 1.25, 'photo': {
        'front': {'L': (25, 668, 162, 826), 'R': (850, 668, 975, 826)},
        'rear': {'L': (850, 668, 975, 826), 'R': (45, 668, 178, 826)},
        'side': (805, 640, 925, 790), 'left': (805, 640, 925, 790)}},
    'shells': [
        {'name': 'coat', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 22, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .65),
         'slits': {'back': 880}, 'caps': {'top': (.7, .02)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 14, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (745, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': HEM + 32, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .006, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # The coat's own outline on the side photograph where something else crosses it, while the coat is measured: row,
    # then its two edges (columns). His arms are spread forward and back across his body down to row 560, and the
    # gauntlets hang in front of the coat from the belt to row 800; the edges are read off the coat itself.
    'coat_outline': {
        'side': ((262, 470, 592), (300, 455, 610), (350, 426, 622), (400, 408, 620), (450, 405, 602),
                 (500, 405, 596), (550, 405, 582), (600, 400, 580), (650, 404, 590), (700, 405, 600),
                 (760, 405, 612), (810, 400, 623)),
    },
    # His gauntlets' own solid, hung from his belt on the right of the front photograph: its middle across and its half
    # width (metres), its front and back (metres behind the centre line), its top and bottom rows on the photographs;
    # then the box round them on each photograph, which is all they are painted from. No photograph shows their back,
    # against his coat; the front one paints it.
    'gauntlets': {'across': .096, 'half': .07, 'front': -.19, 'back': -.125, 'top': 560, 'bottom': 795,
                  'photo': {'front': (512, 556, 652, 792), 'rear': (512, 556, 652, 792),
                            'side': (372, 560, 498, 798), 'left': (372, 560, 498, 798)}},
    # His coat over his knees when he sits (`drape_over_knees`): from his knee's row to near his hem, this share of the
    # coat's weight on each thigh goes to the shin below it.
    'knee_drape': {'rows': (1066, HEM - 25), 'share': .84},
    # The oilcloth's sheen (`oilcloth_sheen`): the rest of him keeps the library's roughness; the coat and sleeves
    # take the first, less where their paint is lighter (the wax's creases), down to the second.
    'sheen': {'cloth': .94, 'oilcloth': (.68, .52), 'size': 128},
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
    print(json.dumps({'blend': [], 'glb': [str(OUT / MOSS['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_moss_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Vector


def opened(mask, width):
    """The outline without anything thinner than about `width` pixels: loose strands of hair."""
    return B['grow'](B['shrink'](mask, width), width)


def head_shot(*arguments):
    """The library's photograph of his head, made ready for carving and painting. On the front head photograph the
    hair beside his jaw is taken out of the outline. On both, loose strands are taken off the outline, and inside it
    the pixels the blue backdrop shows through are put aside with the outline's rim; everything put aside is filled
    from beside it, as the library fills the backdrop. Then his lower face's shadows are lifted."""
    shot = B['Shot'](*arguments)
    name = Path(arguments[1]).name
    before = int(shot.mask.sum())
    if name == 'moss-head-front.jpg':
        edges = MOSS['hair_cut']
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
        cols = np.arange(shot.mask.shape[1])
        for row, a, b in zip(rows, first, last):
            shot.mask[row, (cols < a) | (cols >= b)] = False
        print(f'  hair beside the jaw left out of the front head photograph: {before - int(shot.mask.sum())} pixels')
    shot.mask = opened(shot.mask, MOSS['hair_open'])
    rgb = shot.photo.rgb().astype(float)
    chin_row = MOSS['head']['close']['front' if name == 'moss-head-front.jpg' else 'side'][2]
    bluish = rgb[..., 2] > rgb[..., 0] - 4
    bluish[chin_row:] = False
    known = B['shrink'](shot.mask, 3) & ~bluish
    shot.photo.bleed(known, passes=16)
    shot.photo._rgb = None
    shot.rgb = shot.photo.rgb().astype(np.float32)
    shot.near = B['grow'](shot.mask, 3)
    print(f'  {name}: {before - int(shot.mask.sum())} pixels of strands off the outline, '
          f'{int((shot.mask & ~known).sum())} rim and backdrop pixels filled from beside them')
    lift = MOSS['shadow_lift'].get(name)
    if lift:
        lift_shadows(shot, *lift)
    return shot


def recede_cheeks(person, spec):
    """The library carves a face as a broad oval, its cheeks standing as far forward as the mouth's corners. Each point
    of the face is moved back by up to `amount` metres, the more the further it is from his middle, between just under
    the chin and `top` metres above it; level with his mouth only `keep` of that move is made."""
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
    """The head photographs' own deep shadows on his lower face belong to the light they were taken in. On his skin
    there each pixel is brightened by as much as its surroundings (a box `radius` pixels wide) fall short of `level`,
    by at most `most` times. The whole box is lifted alike, so the line of his mouth stays darker than the skin beside
    it. Skin is warm (red over green over blue), so his grey beard is not lifted. The zone fades in over `fades`
    pixels at its top and its bottom and over 60 at each side."""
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


def set_crowns(spec):
    """Each head photograph's crown row: the top of his cap once loose strands are taken off the outline, on the
    front photograph; on the side one, the row that puts his eyes at the same height as the front one does."""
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
    print(f'  crown rows: front {front[1]}, side {side[1]} (the side photograph\'s cap reaches row {tops["side"]})')


def close_neck(person, spec):
    """His neck below the jaw brought within the width and depth his head photographs show it, round the head
    joint's middle line, and narrower still where it goes into his collar: the carve took the collar's spread on the
    head photographs for neck."""
    half_x, half_y = spec['neck']
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    chin = person.z(spec['head']['chin'])
    mesh = head.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    middle = person.joints['head'][1]
    narrow = 1 - spec['neck_in_collar'] * np.clip((person.z(COLLAR) + .012 - co[:, 2]) / .02, 0, 1)
    reach = np.sqrt((co[:, 0] / (half_x * narrow)) ** 2 + ((co[:, 1] - middle) / (half_y * narrow)) ** 2)
    below = np.clip((chin - .006 - co[:, 2]) / .012, 0, 1)
    pull = np.where(reach > 1, 1 / np.maximum(reach, 1e-6), 1.)
    share = 1 - below * (1 - pull)
    co[:, 0] *= share
    co[:, 1] = middle + (co[:, 1] - middle) * share
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()
    print(f'  neck: {int((share < .98).sum())} points brought in to {2 * half_x:.3f} m wide and {2 * half_y:.3f} m deep')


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
    photograph, channel by channel, keeping its light and shade."""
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
    """The library's hands, built once for each side with that side's finger bends; the other side's hand from each
    build is thrown away."""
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
    """The library closes the coat's collar and the sleeves' cuffs a little way inside with a dark patch. Round his
    neck and his wrists that patch shows as a black gap, so those caps take another colour: each corner of the
    collar's takes the coat's own picture at the nearest point of the coat, and each cuff's takes his wrist's skin
    3 cm beyond the cuff. The trousers' caps stay dark."""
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
    coat = next(p['object'].data for p in person.parts if p['name'] == 'coat')
    coat_co = np.empty(len(coat.vertices) * 3)
    coat.vertices.foreach_get('co', coat_co)
    coat_co = coat_co.reshape(-1, 3)
    coat_uv = np.zeros((len(coat_co), 2))
    for loop in coat.loops:
        coat_uv[loop.vertex_index] = coat.uv_layers[0].data[loop.index].uv
    for polygon in mesh.polygons:
        centre = np.mean([mesh.vertices[i].co[:] for i in polygon.vertices], axis=0)
        if centre[2] > collar - .06:
            for index, vertex in zip(polygon.loop_indices, polygon.vertices):
                point = np.array(mesh.vertices[vertex].co[:])
                layer[index].uv = coat_uv[int(np.argmin(np.linalg.norm(coat_co - point, axis=1)))]
            counts['neck'] += 1
            continue
        side = next((s for s, (wrist, _) in places.items() if np.linalg.norm(centre - wrist) < .07), None)
        if side is None:
            continue
        for index in polygon.loop_indices:
            layer[index].uv = places[side][1]
        counts[side] += 1
    print(f'  caps recoloured: {counts["neck"]} faces round the neck in the coat\'s cloth, {counts["L"]} and '
          f'{counts["R"]} at the wrists in his skin\'s')


def coat_outline(person, spec):
    """While the coat is measured, the photographs' outlines end at the coat's own edges on the rows the spec names
    (edges between named rows are drawn straight). The outlines are given back afterwards."""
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


def add_gauntlets(person, spec):
    """His gauntlets as a solid: rounded box rings from the belt to their fingertips, closed at each end. The top
    goes with his pelvis and the lower part more and more with his right thigh, so when he sits they lie on his lap
    rather than through it. Each photograph paints them only from the gauntlets' own box on that photograph."""
    top, bottom = person.z(spec['top']), person.z(spec['bottom'])
    middle = np.array((spec['across'], (spec['front'] + spec['back']) / 2, 0.))
    half_depth = (spec['back'] - spec['front']) / 2
    ends = ((0., .05), (.004, .62), (.012, .9), (.026, 1.))
    levels = [*ends, *[(d, 1.) for d in np.linspace(.05, top - bottom - .05, 7)], *[(top - bottom - d, s) for d, s in reversed(ends)]]
    rings = np.array([B['section'](middle + (0, 0, top - d), np.array((1., 0, 0)), B['Y'], spec['half'] * s,
                                   half_depth * s, 14, 3.) for d, s in levels])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    lap = B['smooth'](top - .04, bottom, verts[:, 2]) * .8
    obj = B['make_object']('gauntlets', verts, faces, {'pelvis': 1 - lap, 'thigh.R': lap}, uvs)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    boxes = {name: B['fit_box'](person.shots[name], verts, box) for name, box in spec['photo'].items()}
    person.parts.append({'name': 'gauntlets', 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True,
                         'carry': boxes, 'side': ''})
    print(f'  gauntlets: {len(rings)} rings, {len(faces) * 2} triangles, {2 * spec["half"]:.2f} m wide, '
          f'{top - bottom:.2f} m tall, {2 * half_depth:.2f} m deep')


def drape_over_knees(person, spec):
    """From his knee's row to near his hem, a share of the coat's weight on each thigh goes to the shin below it, so
    when he sits the skirt turns down over his knees with his shins instead of standing out level from his lap."""
    (knee_row, hem_row), share = spec['knee_drape']['rows'], spec['knee_drape']['share']
    obj = next(part['object'] for part in person.parts if part['name'] == 'coat')
    mesh = obj.data
    z = np.array([v.co[2] for v in mesh.vertices])
    at_hem = B['smooth'](person.z(knee_row), person.z(hem_row), z)
    groups = {g.name: g for g in obj.vertex_groups}
    moved = 0
    for side in 'LR':
        thigh = groups.get('thigh.' + side)
        if thigh is None:
            continue
        shin = groups.get('shin.' + side) or obj.vertex_groups.new(name='shin.' + side)
        for vertex in mesh.vertices:
            weight = next((g.weight for g in vertex.groups if g.group == thigh.index), 0.)
            carried = weight * at_hem[vertex.index] * share
            if carried > 1e-4:
                thigh.add([vertex.index], weight - carried, 'REPLACE')
                shin.add([vertex.index], carried, 'REPLACE')
                moved += 1
    print(f'  coat over the knees: {moved} weights shared with the shins below row {knee_row}')


def oilcloth_sheen(person, image, material, spec):
    """A small roughness picture for the whole atlas: the rest of him keeps the library's roughness, and the coat and
    sleeves are less rough, the lighter their paint the less, so the wax's creases catch the light."""
    settings = spec['sheen']
    size = settings['size']
    w, h = image.size
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    light = pixels.reshape(h, w, 4)[..., :3].mean(axis=2)
    rough = np.full((h, w), settings['cloth'], np.float32)
    for part in person.parts:
        if part['name'] not in ('coat', 'sleeveL', 'sleeveR'):
            continue
        _, _, uv = B['triangles'](part['object'])
        xy = np.stack([uv[..., 0] * w, uv[..., 1] * h], axis=-1)
        _, hit = B['raster'](xy, np.zeros(uv.shape[:2] + (1,), np.float32), (h, w))
        most, least = settings['oilcloth']
        lift = np.clip((light[hit] - light[hit].mean()) / .15, 0, 1)
        rough[hit] = most + (least - most) * lift
    step = w // size
    small = rough[:size * step, :size * step].reshape(size, step, size, step).mean(axis=(1, 3))
    picture = bpy.data.images.new(person.key + '-b roughness', size, size, alpha=False)
    values = np.ones((size, size, 4), np.float32)
    values[..., 0] = values[..., 1] = values[..., 2] = small
    picture.pixels.foreach_set(values.ravel())
    picture.pack()
    picture.colorspace_settings.name = 'Non-Color'
    nodes, links = material.node_tree.nodes, material.node_tree.links
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = picture
    links.new(texture.outputs['Color'], nodes['Principled BSDF'].inputs['Roughness'])
    print(f'  oilcloth sheen: roughness {settings["cloth"]} on the rest of him, {small.min():.2f} to '
          f'{np.percentile(small[small < settings["cloth"] - .01], 50) if (small < settings["cloth"] - .01).any() else 0:.2f} on the coat')


def build(key, spec):
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    spec['hands']['scale'] = hand_scale(base, spec['hand_length'])
    print(f'  hand scale {spec["hands"]["scale"]:.3f}')
    face = [None]

    def head_shot_kept(*arguments):
        shot = head_shot(*arguments)
        if Path(arguments[1]).name == 'moss-head-front.jpg':
            face[0] = shot
        return shot
    set_crowns(spec)
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    close_neck(person, spec)
    hand_skin(person, spec, face[0])
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = coat_outline(person, spec['coat_outline']) if shell['name'] == 'coat' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    drape_over_knees(person, spec)
    add_gauntlets(person, spec['gauntlets'])
    image, caps = B['paint'](person)
    light_caps(person, caps)
    B['fit_rest_pose'](person, caps)
    material = B['material_for'](person, image)
    oilcloth_sheen(person, image, material, spec)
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


build('moss', MOSS)
