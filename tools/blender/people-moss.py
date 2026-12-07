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

Round 1's seated coat was a stiff bell over his knees, so the coat opens at the front below his belt, its front and
sides go with his thighs and its back stays with his hips. Round 1's hair under his cap was short and dark: it is now
painted from the front head photograph's grey hair at the sides (`hair_at_sides`), brought to that hair's grey at the
sides and back (`grey_hair`) and spread to that photograph's outline with waves (`widen_hair`). His beard is lifted to
read grey (`grey_beard`), the side photograph's shadow under his jaw, which ran along it like a chin strap, is painted
again from the beard above it (`jaw_band`), and his cap is a little browner (`brown_cap`).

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
    # The shadow under his jaw on the side head photograph (`jaw_band`): the line it runs along (column, row), how far
    # either side of it is painted again (pixels), and the rows above the line, at each column, whose beard gives the
    # colour. Carved onto the jaw's edge, that shadow ran from his ear to his chin like a chin strap.
    'jaw_band': {'line': ((210, 1112), (350, 1085), (450, 1045), (500, 1028), (570, 998)), 'half': 28,
                 'above': (64, 36)},
    # His grey beard brought up towards this lightness, by at most this much, and its warmth taken down by this share
    # (`grey_beard`), in these rows and columns of each head photograph. Its grey read as dark shadow in the game.
    'beard': {'zones': {'moss-head-front.jpg': ((830, 1050), (280, 750)), 'moss-head-left.jpg': ((870, 1130), (90, 600))},
              'level': 150, 'most': 1.35, 'grey': .45},
    # His cap's tweed a little warmer, towards the photographs' brown (`brown_cap`): above this row on the front head
    # photograph, and above this line (column, row) on the side one.
    'cap': {'moss-head-front.jpg': ((0, 588), (1024, 588)),
            'moss-head-left.jpg': ((0, 660), (100, 662), (300, 688), (500, 703), (800, 718), (1024, 722)),
            'warm': (1.06, 1., .9)},
    # His grey hair under the cap's brim (`hair_at_sides`, `grey_hair`, `widen_hair`): between these rows of the front
    # head photograph it is painted from that photograph's hair; at the back the brim comes lower by this many rows;
    # the boxes on the front photograph (rows, columns) where its grey hair curls out beside his face give the hair's
    # colour; then the spread to the front photograph's outline and the waves raised in it.
    # The front edge of his ear on the side head photograph (column): the grey is kept behind it, so his temple, cheek
    # and jaw keep his skin and stubble (in round 2 the grey showed there as bluish patches).
    'hair': {'rows': (600, 880), 'back_brim': 26, 'ear_front': 530, 'boxes': (((600, 850), (180, 275)), ((600, 850), (750, 840))),
             'open': 3, 'band': 24, 'most': 1.15, 'from': .055,
             'lumps': {'count': 34, 'height': (.003, .008), 'across': .012, 'above': .01, 'below': .03}},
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
        # The coat opens at the front below his belt (row 620) and at the back vent; its front goes with his thighs,
        # its back only a little, so seated its front panels lie on his thighs and its back hangs behind the seat.
        {'name': 'coat', 'kind': 'column', 'rows': (COLLAR, HEM), 'around': 22, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .12),
         'slits': {'back': 880, 'front': 620}, 'caps': {'top': (.7, .02)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 12, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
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
    # His coat over his knees when he sits (`drape_over_knees`): from the first row, above his knee (row 1066), to the
    # second, near his hem, more and more of the coat's weight on each thigh goes to the shin below it, up to `share`.
    # From his knee's row in round 2 it hinged at a sharp corner just past the knee; begun 11 cm above the knee it
    # rolls over it. Then the folds: that share is raised and lowered by `folds` round the skirt, this many times.
    'knee_drape': {'rows': (985, HEM - 15), 'share': .84, 'folds': (.13, 7)},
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
OUT = root / 'public/assets/models/wasteland/people'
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
    if name == 'moss-head-left.jpg':
        jaw_band(shot, MOSS['jaw_band'])
    lift = MOSS['shadow_lift'].get(name)
    if lift:
        lift_shadows(shot, *lift)
    grey_beard(shot, MOSS['beard'], name)
    brown_cap(shot, MOSS['cap'], name)
    return shot


def jaw_band(shot, spec):
    """The side head photograph's shadow under his jaw painted again: along the line it runs, each pixel within
    `half` pixels of it takes the colour of the beard just above the line at its column, keeping its own fine light
    and shade, more the nearer it is to the line. The photograph's light left that shadow on the carved jaw's edge,
    where it ran from his ear to his chin like a chin strap."""
    rgb, half = shot.rgb, spec['half']
    line = np.array(spec['line'], float)
    light = rgb.mean(axis=2)
    h, w = light.shape
    pad = np.pad(light, 4, mode='edge')
    soft = sum(pad[4 + dr:4 + dr + h, 4 + dc:4 + dc + w] for dr in range(-4, 5) for dc in range(-4, 5)) / 81.
    far, near = spec['above']
    changed = 0
    for col in range(int(line[0, 0]), int(line[-1, 0]) + 1):
        centre = int(round(np.interp(col, line[:, 0], line[:, 1])))
        span = slice(max(col - 10, 0), col + 11)
        beard = rgb[centre - far:centre - near, span][shot.mask[centre - far:centre - near, span]]
        if not len(beard):
            continue
        colour = beard.reshape(-1, 3).mean(0)
        ends = min(1., (col - line[0, 0]) / 25, (line[-1, 0] - col) / 25)
        for row in range(centre - half, centre + half + 1):
            if not shot.mask[row, col]:
                continue
            share = max(0., 1 - abs(row - centre) / half) ** .6 * max(ends, 0.)
            detail = np.clip(light[row, col] / max(soft[row, col], 1.), .75, 1.3)
            rgb[row, col] = rgb[row, col] * (1 - share) + np.minimum(colour * detail, 255.) * share
            changed += share > .05
    shot.rgb = rgb
    print(f'  shadow under the jaw on the side head photograph painted from the beard above it: {changed} pixels')


def grey_beard(shot, spec, name):
    """His grey beard, the pixels in its zone that are not warm skin, brought up towards `level` by at most `most`
    times and made less warm by `grey`, so it reads as grey stubble, not dark shadow. The zone fades over 30 pixels
    at every edge."""
    zone = spec['zones'].get(name)
    if not zone:
        return
    (top, bottom), (left, right) = zone
    rgb = shot.rgb
    h, w = rgb.shape[:2]
    light = rgb.mean(axis=2)
    pad = np.pad(light, 3, mode='edge')
    soft = sum(pad[3 + dr:3 + dr + h, 3 + dc:3 + dc + w] for dr in range(-3, 4) for dc in range(-3, 4)) / 49.
    rows, cols = np.arange(h), np.arange(w)
    fade = (np.clip(np.minimum(rows - top, bottom - rows) / 30, 0, 1)[:, None] *
            np.clip(np.minimum(cols - left, right - cols) / 30, 0, 1)[None, :])
    r, b = rgb[..., 0], rgb[..., 2]
    weight = shot.mask * fade * np.clip((60 - (r - b)) / 15, 0, 1)
    gain = 1 + (np.clip(spec['level'] / np.maximum(soft, 1.), 1., spec['most']) - 1) * weight
    lifted = rgb * gain[..., None]
    mean = lifted.mean(axis=2, keepdims=True)
    lifted = mean + (lifted - mean) * (1 - spec['grey'] * weight[..., None])
    shot.rgb = np.minimum(lifted, 255.).astype(np.float32)
    print(f'  {name}: grey beard lifted on {int((weight > .3).sum())} pixels')


def brown_cap(shot, spec, name):
    """His cap's tweed, everything in the outline above the brim's line, made a little warmer."""
    line = np.array(spec.get(name, ()), float)
    if not len(line):
        return
    h, w = shot.rgb.shape[:2]
    brim = np.interp(np.arange(w), line[:, 0], line[:, 1])
    cap = (np.arange(h)[:, None] < brim[None, :]) & shot.mask
    shot.rgb[cap] = np.minimum(shot.rgb[cap] * np.array(spec['warm'], np.float32), 255.)
    print(f'  {name}: cap warmed on {int(cap.sum())} pixels')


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


def head_texels(person, image):
    """Every texel of the head part on the atlas: its point on the head, its facing, and the atlas's pixels."""
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    positions, normals, uv = B['triangles'](head)
    w, h = image.size
    xy = np.stack([uv[..., 0] * w, uv[..., 1] * h], axis=-1)
    values, hit = B['raster'](xy, np.concatenate([positions, normals], axis=-1).astype(np.float32), (h, w))
    points, facing = values[hit][:, :3].astype(float), values[hit][:, 3:].astype(float)
    facing /= np.maximum(np.linalg.norm(facing, axis=1), 1e-9)[:, None]
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    return points, facing, hit, pixels.reshape(h, w, 4)


def store(image, pixels):
    image.pixels.foreach_set(pixels.ravel())
    image.update()
    image.pack()


def brim_row(person, spec, points):
    """The row on the front head photograph below which his hair shows under the cap: lower at the back."""
    behind = np.clip((points[:, 1] - person.joints['head'][1]) / .08, 0, 1)
    return spec['hair']['rows'][0] + spec['hair']['back_brim'] * behind


def behind_ear(spec, side, points):
    """How far each point lies behind the front edge of his ear on the side head photograph: 0 in front of it, 1 from
    15 pixels behind it."""
    col, _ = side.px(points)
    return np.clip((col - spec['hair']['ear_front']) / 15, 0, 1)


def hair_colour(front, spec):
    """The grey hair curling out beside his face on the front head photograph: its mean and spread, channel by
    channel, from the hair's own pixels (not skin, not backdrop) in the boxes the spec names."""
    found = []
    for (top, bottom), (left, right) in spec['hair']['boxes']:
        part = front.rgb[top:bottom, left:right].reshape(-1, 3)
        solid = front.mask[top:bottom, left:right].ravel()
        found.append(part[solid & (part[:, 0] - part[:, 2] < 35) & (part.mean(axis=1) > 45)])
    hair = np.concatenate(found)
    # The grey strands, not the dark gaps between them: the lighter 60% of the hair's pixels.
    hair = hair[hair.mean(axis=1) >= np.percentile(hair.mean(axis=1), 40)]
    return hair.mean(0), hair.std(0)


def hair_at_sides(person, spec, image, front, side_shot):
    """The sides of his head under his cap painted again from the front head photograph wherever that photograph
    shows hair there (pixels that are not warm skin). The library paints a head's sides from the side photograph, on
    which his cheek and the skin before his ear stand in front of his hair, so from the front his grey hair, which
    curls out under the cap beside his face, was painted as skin and read as short and dark."""
    points, facing, hit, pixels = head_texels(person, image)
    col, row = front.px(points)
    top, bottom = spec['hair']['rows']
    rows = np.clip((row - brim_row(person, spec, points)) / 8, 0, 1) * np.clip((bottom - row) / 30, 0, 1)
    side = np.clip((np.abs(points[:, 0]) - .065) / .02, 0, 1) * rows
    # Only where the surface faces well forward: on the head's flat sides the front photograph's hair is drawn out
    # into streaks, and over his temples it was laid across skin the side photograph shows.
    side *= np.clip((-facing[:, 1] - .25) / .3, 0, 1) * behind_ear(spec, side_shot, points)
    sample = front.sample(col, row)
    hairy = np.clip((40 - (sample[:, 0] - sample[:, 2])) / 15, 0, 1) * front.solid(col, row)
    share = (side * hairy * .9)[:, None]
    pixels[..., :3][hit] = pixels[..., :3][hit] * (1 - share) + sample / 255 * share
    store(image, pixels)
    print(f'  hair at the sides of his head painted from the front head photograph on {int((share > .1).sum())} texels')


def grey_hair(person, spec, image, front, side_shot):
    """The hair under his cap at the sides and the back, wherever its paint is not warm skin, brought to the colour
    of the grey hair beside his face on the front head photograph, keeping its own waves of light and shade. At the
    back it was painted from photographs on which it is dark."""
    mean, spread = hair_colour(front, spec)
    points, facing, hit, pixels = head_texels(person, image)
    _, row = front.px(points)
    rgb = pixels[..., :3][hit] * 255
    outer = np.clip((np.abs(points[:, 0]) - .05) / .02, 0, 1)
    behind = np.clip((points[:, 1] - person.joints['head'][1] + .01) / .03, 0, 1)
    # Down to his jaw's hair at the sides; at the back down to his nape, where the hair hangs to his collar.
    bottom = spec['hair']['rows'][1] + 140 * behind
    rows = np.clip((row - brim_row(person, spec, points)) / 8, 0, 1) * np.clip((bottom - row) / 30, 0, 1)
    warm = np.clip((rgb[:, 0] - rgb[:, 2] - 30) / 20, 0, 1)
    share = rows * np.maximum(outer, behind) * (1 - warm) * .9 * behind_ear(spec, side_shot, points)
    if not (share > .1).any():
        return
    own_mean, own_spread = rgb[share > .1].mean(0), rgb[share > .1].std(0)
    grey = (rgb - own_mean) / np.maximum(own_spread, 1.) * spread + mean
    pixels[..., :3][hit] = np.clip(rgb * (1 - share[:, None]) + grey * share[:, None], 0, 255) / 255
    store(image, pixels)
    print(f'  hair under the cap brought to the grey of the photograph\'s hair, colour {np.round(mean).astype(int).tolist()} '
          f'from {np.round(own_mean).astype(int).tolist()}, on {int((share > .1).sum())} texels')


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
    strands thinner than spec['hair']['open'] pixels taken off, so the curls on its edge stay."""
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
    return opened(mask, spec['hair']['open'])


def widen_hair(person, spec, image, front):
    """His hair under the cap pushed out at the sides until his head's outline from the front reaches the front head
    photograph's, curls on its edge and all (Dace's way): band by band of rows, each side of his hair is spread across
    by the share the photograph's outline stands beyond the carved one. Only his hair below the brim moves, the more
    the further it is from his face. Then waves are raised in it, ridges running down from points of his hair, so its
    outline is rough as the photographs' curls are. The cap is left as carved."""
    settings = spec['hair']
    head, co, normal, _, colour = head_points(person, image)
    chin = person.z(spec['head']['chin'])
    outline = front_outline(spec)
    col, row = front.px(co)
    centre = front.centre
    band = settings['band']
    first, last = settings['rows'][0], spec['hair_cut'][0][0]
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
    padded = np.pad(scale, ((0, 0), (1, 1)), mode='edge')
    scale = (padded[:, :-2] + 2 * padded[:, 1:-1] + padded[:, 2:]) / 4
    rgb = colour * 255
    hair = np.clip((40 - (rgb[:, 0] - rgb[:, 2])) / 15, 0, 1)
    under = np.clip((row - brim_row(person, spec, co)) / 8, 0, 1)
    out = np.clip((np.abs(co[:, 0]) - .045) / .03, 0, 1)
    above = np.clip((co[:, 2] - chin - settings['from']) / .02, 0, 1)
    which = np.clip(np.searchsorted(starts, row) - 1, 0, len(starts) - 1)
    spread = np.where(co[:, 0] < 0, scale[0, which], scale[1, which])
    share = hair * out * above * under
    co[:, 0] *= 1 + (spread - 1) * share
    lumps = settings['lumps']
    rng = np.random.default_rng(13)
    back = np.clip((co[:, 1] - person.joints['head'][1]) / .03, 0, 1)
    wavy = hair * under * np.maximum(out, back) * np.clip((co[:, 2] - chin - .02) / .02, 0, 1)
    candidates = np.flatnonzero(wavy > .6)
    raised = np.zeros(len(co))
    for index in rng.choice(candidates, min(lumps['count'], len(candidates)), replace=False):
        middle = co[index]
        across = np.hypot(co[:, 0] - middle[0], co[:, 1] - middle[1])
        rise = co[:, 2] - middle[2]
        along = np.where(rise > 0, rise / lumps['above'], rise / lumps['below'])
        height = rng.uniform(*lumps['height'])
        raised = np.maximum(raised, height * np.exp(-(across / lumps['across']) ** 2 - along ** 2))
    co += normal * (raised * wavy)[:, None]
    head.data.vertices.foreach_set('co', co.ravel())
    head.data.update()
    print(f'  hair spread across by up to {(scale.max() - 1) * 100:.0f}% (bands: left '
          f'{" ".join(f"{v:.2f}" for v in scale[0])}; right {" ".join(f"{v:.2f}" for v in scale[1])}) '
          f'on {int((share * (spread - 1) > .005).sum())} points; {len(candidates)} points could take waves')


def drape_over_knees(person, spec):
    """From above his knee to near his hem, a growing share of the coat's weight on each thigh goes to the shin below
    it, so when he sits the skirt rolls down over his knees with his shins instead of standing out level from his lap
    or hinging at a corner, and hangs in broad folds."""
    (knee_row, hem_row), share = spec['knee_drape']['rows'], spec['knee_drape']['share']
    obj = next(part['object'] for part in person.parts if part['name'] == 'coat')
    mesh = obj.data
    z = np.array([v.co[2] for v in mesh.vertices])
    y = np.array([v.co[1] for v in mesh.vertices])
    at_hem = B['smooth'](person.z(knee_row), person.z(hem_row), z)
    groups = {g.name: g for g in obj.vertex_groups}
    # The library hands the skirt from the thighs to the pelvis evenly across the whole depth of the coat, so seated
    # his coat's sides stretched from his knees down to the back of the seat as one sloping sheet. Here the sides go
    # with the thighs as the front does, and only the back, behind his hips, stays with the pelvis and hangs behind the
    # seat.
    ahead, behind = next(s for s in spec['shells'] if s['name'] == 'coat')['follow']
    depth = y - y.mean()
    old = ahead + (behind - ahead) * B['smooth'](-.07, .07, depth)
    new = ahead + (behind - ahead) * B['smooth'](.03, .10, depth)
    pelvis = groups['pelvis']
    turned = 0
    for vertex in mesh.vertices:
        legs = [(g, groups_name) for g in vertex.groups for groups_name in ('thigh.L', 'thigh.R')
                if obj.vertex_groups[g.group].name == groups_name]
        if not legs:
            continue
        ratio = new[vertex.index] / old[vertex.index]
        if abs(ratio - 1) < 1e-3:
            continue
        before = sum(g.weight for g, _ in legs)
        for g, name in legs:
            groups[name].add([vertex.index], g.weight * ratio, 'REPLACE')
        own = next((g.weight for g in vertex.groups if g.group == pelvis.index), 0.)
        pelvis.add([vertex.index], max(own + before - before * ratio, 0.), 'REPLACE')
        turned += 1
    print(f'  coat sides given to the thighs: {turned} points')
    # Broad folds in the hanging skirt: round the coat the share going to the shins rises and falls, so seated some
    # strips hang with the shins and those between stay a little further out with the thighs. Standing, a thigh and a
    # shin hold the cloth in the same place, so the folds show only when his knees bend.
    amount, count = spec['knee_drape']['folds']
    x = np.array([v.co[0] for v in mesh.vertices])
    fold = 1 + amount * np.sin(count * np.arctan2(x, depth))
    moved = 0
    for side in 'LR':
        thigh = groups.get('thigh.' + side)
        if thigh is None:
            continue
        shin = groups.get('shin.' + side) or obj.vertex_groups.new(name='shin.' + side)
        for vertex in mesh.vertices:
            weight = next((g.weight for g in vertex.groups if g.group == thigh.index), 0.)
            carried = weight * min(at_hem[vertex.index] * share * fold[vertex.index], 1.)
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
    face = [None, None]

    def head_shot_kept(*arguments):
        shot = head_shot(*arguments)
        if Path(arguments[1]).name == 'moss-head-front.jpg':
            face[0] = shot
        if Path(arguments[1]).name == 'moss-head-left.jpg':
            face[1] = shot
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
    hair_at_sides(person, spec, image, face[0], face[1])
    grey_hair(person, spec, image, face[0], face[1])
    widen_hair(person, spec, image, face[0])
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
