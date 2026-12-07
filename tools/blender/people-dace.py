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

Round 2 mended his head. His hair's mass is carved from the hair's own outline on both head photographs, with the
crown rows set at the top of each cleaned outline (`set_crowns`), since a crown row set lower cut the hair off flat
and left a pale lid on top. The outlines lose strands thinner than 6 pixels and the sky caught inside the hair is
filled from the hair beside it (`opened`, `head_shot`); the sides of his hair that face partly forward are painted
from the front photograph's hair (`hair_at_sides`). His neck is drawn into his photographs' width and depth so no
flaps of skin stand out at the collar, and narrower still inside the collar (`close_neck`). The paint under his chin
is brought towards his cheeks' lightness (`lift_under_chin`). His boots are painted brown from the boots' own area
and widened by a fifth (`brown_boots`, `widen_boots`).

Round 3 made his hair a mop. From the front the carved outline already met the photograph's within 5%, and it still
read as a smooth cap; so his hair is spread to the photograph's outline with its curls left on, stands 6 mm further
off his head all round, and has 46 clumps raised in it, ridges running down that make it lumpy and its outline rough
(`widen_hair`). Nine locks, pointed clumps flat across and thicker at the root, painted from the hair above their
roots, break up his fringe and hang over his temples and ears (`add_locks`). They replace round 2's twenty thin
curling tufts, which read as small wire rings.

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
    # photograph's centre column, crown row and chin row. The side head photograph's centre is set between where his
    # nose and his ear put it against the body's side photograph. The crown rows are not written here: each is the
    # top of the hair's own mass on that photograph once the loose strays are taken off its outline (`set_crowns`),
    # so the carved hair rounds over at the top. In round 1 the crown rows were set below the hair's top, and the
    # carve was cut off flat at his height, leaving a pale lid 10 cm across on his crown.
    # His chin is set 10 rows below where it is on the body photograph, so his head is 7.1 heads into his height,
    # nearer the table's 7 than the photograph's 7.8: at 7.5, in round 1, his head looked small and him older.
    'head': {'chin': 360, 'neck_to': COLLAR + 22, 'close': {'front': [528, None, 885], 'side': [538, None, 882]},
             'eyes': {'front': 520, 'side': 544}},
    # Loose strays of hair, thinner than this many pixels, are taken off the head photographs' outlines before the
    # head is carved and painted: carved, they stood out as spikes, and painted, they mixed the blue backdrop into the
    # hair. Loose ends are built instead as locks (`add_locks`).
    'hair_open': 6,
    # On the front head photograph locks of his hair hang beside his jaw below the ears; carved from the front they
    # would make lumps beside his jaw and neck. They leave that photograph's outline: on each of these rows,
    # everything left of the first column and right of the second, the line of his jaw (row, left, right).
    'hair_cut': ((708, 320, 735), (740, 327, 728), (770, 339, 716), (800, 346, 705), (830, 349, 702)),
    # His neck below the jaw, as wide and as deep as the head photographs show it (half widths, metres): the carve
    # takes the collar's spread on the head photographs for neck, which stood out as pale flaps at its foot.
    'neck': (.047, .045),
    # The share his neck is narrowed by where it goes into his collar.
    'neck_in_collar': .15,
    # His hair spread across to the front head photograph's outline (`widen_hair`): strays thinner than this many
    # pixels left off that outline, the bands of rows compared (pixels), the most a band is spread, and how far above
    # his chin the spread begins (metres); then how far the hair above his brows stands off his head (metres) and
    # from how far above his chin. The carved outline already met the photograph's within 5%, and the mop still read
    # as a cap, so the hair is thickened all round; on top this keeps his head about 7.1 heads tall, where round 2
    # raised his crown by 6 mm for it. Last, the clumps raised in it: how many, from how far above his chin, the height of each (metres, the least and
    # the most), and its reach across, above and below its point (metres).
    'hair_widen': {'open': 3, 'band': 24, 'most': 1.22, 'from': .07, 'puff': .006, 'puff_from': .125,
                   'lumps': {'count': 46, 'from': .08, 'height': (.004, .010), 'across': .012, 'above': .01,
                             'below': .03}},
    # Locks of hair breaking his outline (`add_locks`): rings along each and points round each ring, how thick each
    # is for its width (a flat lock seen edge on, at the side of his head from the front, read as a spike), and how
    # far up into his hair each point's paint is taken, as a share of its distance below the root. Each lock is either
    # rooted `above` metres over his hairline at `x` across his forehead, or at the point of his hair furthest along
    # `aim` from the middle of his head (across, behind, up); then its length, its width at the root, the way it falls
    # (across, behind, up), how much it leaves his head at the root (`out`) and turns out at its end (`flick`), and how
    # far it stands off his head at its end (metres). Narrow, flat and turned out hard, in the first try they read as
    # feathers and fangs.
    # Standing off his head on top, at the back and at the nape, in the second try they read as dreadlocks and a
    # paddle; there the clumps raised in his hair (`widen_hair`) make the locks.
    'locks': {'segments': 6, 'sides': 6, 'round': .35, 'paint_reach': .6, 'list': [
        {'x': -.048, 'above': .012, 'length': .040, 'width': .024, 'fall': (-.35, -.3, -1), 'out': .1, 'flick': .15, 'stand': .002},
        {'x': -.022, 'above': .016, 'length': .050, 'width': .026, 'fall': (-.1, -.3, -1), 'out': .1, 'flick': .15, 'stand': .003},
        {'x': .004, 'above': .010, 'length': .036, 'width': .022, 'fall': (.15, -.3, -1), 'out': .1, 'flick': .15, 'stand': .002},
        {'x': .028, 'above': .016, 'length': .046, 'width': .026, 'fall': (.3, -.3, -1), 'out': .1, 'flick': .15, 'stand': .003},
        {'x': .052, 'above': .012, 'length': .040, 'width': .023, 'fall': (.5, -.3, -1), 'out': .1, 'flick': .15, 'stand': .002},
        {'aim': (-1, -.35, .45), 'length': .042, 'width': .026, 'fall': (-.12, -.2, -1), 'out': .1, 'flick': .2, 'stand': .003},
        {'aim': (1, -.35, .45), 'length': .040, 'width': .026, 'fall': (.12, -.2, -1), 'out': .1, 'flick': .2, 'stand': .003},
        {'aim': (-1, .1, .15), 'length': .052, 'width': .028, 'fall': (-.1, .05, -1), 'out': .1, 'flick': .2, 'stand': .003},
        {'aim': (1, .1, .15), 'length': .054, 'width': .028, 'fall': (.1, .05, -1), 'out': .1, 'flick': .2, 'stand': .003},
    ]},
    # His boots from the row where they begin on the body photographs: made wider by this share, and their colour on
    # every body photograph shifted from the photographs' pinkish grey to brown (red, green and blue multiplied).
    # In round 1 they came out narrow and pinkish and read from the front as bare feet.
    'boots': {'row': 1316, 'wider': .22, 'colour': (1., .92, .72), 'toes': (1400, .88)},
    # His cheeks moved back after carving, as Rell's were (see `recede_cheeks`): the most (metres), how far out from
    # his middle that is reached, how far above the chin it reaches; then the height of his mouth above the chin
    # (metres) and the share of the move kept beside it.
    'cheeks': (.022, .05, .105, .032, 1.),
    # Where his lower face's own shadows are lifted on each head photograph (rows, columns, the box's half width in
    # pixels, the most a pixel is brightened, the lightness the box is brought up to): below the nose, ahead of the ear
    # (see `lift_shadows`), then how many pixels the zone fades over at its top and at its bottom. His cheeks are about
    # 140 to 148 in lightness and his lower face 114 to 125. The front zone ends just under his chin (row 885), so the
    # jaw's shadow on his neck is not lifted into a streak, and it fades out over only 20 pixels there: fading over 60,
    # in round 1, it hardly reached his chin, which stayed 18% darker than his cheeks and read by lamp light as a
    # goatee.
    'shadow_lift': {'dace-head-front.jpg': ((640, 905), (300, 760), 32, 1.5, 148, (60, 20)),
                    'dace-head-left.jpg': ((640, 900), (150, 520), 32, 1.5, 144, (60, 20))},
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
         'outline_error': .004, 'collar': (.024, .012, .012), 'weights': 'trunk', 'caps': {'top': (.6, .022)},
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
OUT = root / 'public/assets/models/wasteland/people'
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
    if name == 'dace-head-front.jpg':
        edges = DACE['hair_cut']
        rows = np.arange(edges[0][0], edges[-1][0] + 1)
        first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
        last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
        cols = np.arange(shot.mask.shape[1])
        for row, a, b in zip(rows, first, last):
            shot.mask[row, (cols < a) | (cols >= b)] = False
        print(f'  hair beside the jaw left out of the front head photograph: {before - int(shot.mask.sum())} pixels')
    shot.mask = opened(shot.mask, DACE['hair_open'])
    rgb = shot.photo.rgb().astype(float)
    chin_row = DACE['head']['close']['front' if name == 'dace-head-front.jpg' else 'side'][2]
    bluish = rgb[..., 2] > rgb[..., 0] - 4
    bluish[chin_row:] = False
    known = B['shrink'](shot.mask, 3) & ~bluish
    shot.photo.bleed(known, passes=16)
    shot.photo._rgb = None
    shot.rgb = shot.photo.rgb().astype(np.float32)
    shot.near = B['grow'](shot.mask, 3)
    print(f'  {name}: {before - int(shot.mask.sum())} pixels of strays off the outline, '
          f'{int((shot.mask & ~known).sum())} rim and backdrop pixels in the hair filled from beside them')
    lift = DACE['shadow_lift'].get(name)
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
    caps take another colour: the collar's takes the shirt's own cloth, as the inside of a collar is the same cloth,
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
    shirt = next(p['object'].data for p in person.parts if p['name'] == 'shirt')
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
    set_crowns(spec)
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    recede_cheeks(person, spec)
    close_neck(person, spec)
    hand_skin(person, spec, face[0])
    brown_boots(person, spec)
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = shirt_outline(person, spec['shirt_outline']) if shell['name'] == 'shirt' else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    widen_boots(person, spec)
    add_satchel(person, spec['satchel'])
    image, caps = B['paint'](person)
    light_caps(person, caps)
    hair_at_sides(person, spec, image, face[0])
    lift_under_chin(person, spec, image)
    widen_hair(person, spec, image, face[0])
    add_locks(person, spec, image)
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
