"""The walkers' bodies, each carrying two people (PEOPLE-REBUILD-NIGHT-2, "How a walker body carries two heads and two
coats").

A walker body is a story person by the worked example of `people-story.py` (loaded here as a library) and of the
builds of Rell, Dace and Moss: one row of `BODIES` read off `tools/blender/references/night-2/walker-N-*.jpg`. The two
people on one body wear the same hat or headscarf, so the head is carved once, from the first head's photographs, and
both faces are painted onto it: the first as usual, the second from the `alt-head` photographs into its own part of
the picture (`add_second_face`). The second set of photographs is fitted to the carved head by the eyes, nose and chin:
its crown row and centre column are set so that its eyes, the tip of its nose and its chin fall where the first
head's do (`fit_second`). Every point of the body keeps a second set of picture positions (the second UV map); only the
head's differ from the first, and lead to the second face.

The outer garment (body 1's short coat, body 2's tabard, body 3's vest, body 4's smock) is marked point by point in the file (`_garment`, 1 on the
garment and 0 elsewhere), so the game can colour that garment alone in a second undyed shade.

Each body is written with two levels: the near level, drawn beside the player (at most 6,500 triangles), and the far
level (`-far`, at most 1,740), drawn for the town's crowd. Both carry the second face's positions and the garment mark.

What Rell's, Dace's and Moss's builds learned is here from the first: hands in the face's skin colour, posed in the
model; the lower face's own shadows lifted as one soft area, so the mouth line stays; anything beside the jaw cut out
of the head photographs; the collar's and cuffs' inner caps in the colour beside them; arms about 15 degrees out; the
hat or scarf carved from its own outline, with no lid at the crown. A broad hat brim is not carved (the carve would
trim it to the face's plane): it is cut from the head photographs' outlines and built as its own thin ring
(`add_brim`), painted from the same photographs. Packs and bedrolls are solids painted only from their own boxes on
the photographs (`add_box`, `add_roll`).

blender -b --factory-startup -t 2 --python tools/blender/people-walker.py -- --root . [--only walker-1]
"""
import argparse
import json
import math
import runpy
import sys
from pathlib import Path


# Resting hands (PEOPLE-REST-ARMS-AND-SKIRT round 2, the Director's choice): every walker body's fingers are posed when
# the body is built (its rig has no finger bones), so they are posed as a hand hangs at rest and as it grips: bent most
# at the knuckle and least at the tip, more toward the little finger, and drawn together (`gather`, the share by which
# each finger turns toward the middle finger at its first knuckle). Nearly straight (8 to 16 degrees a joint) on the
# base hand's spread, the look judge read them at 1 m as a stiff, spread claw.
RELAXED_HANDS = {s: {'index': (30, 25, 12), 'middle': (34, 28, 14), 'ring': (38, 30, 15), 'pinky': (42, 32, 16),
                     'thumb': (8, 12, 8)} for s in 'LR'}
RELAXED_GATHER = .7
# The resting thumb (round 4): left where the base hand puts it, it stood off the first finger, and the gap read as a
# hook. It turns at its first joint this share of the way toward the first finger's line.
RELAXED_THUMB_IN = .55
# Two hand shapes (round 3, the Director's choice): bent hands built into every body made every wave a cupped, beckoning
# hand and every shown hand a hook. The open hand, the fingers nearly straight as photographed and not drawn together,
# is written into each body as a second shape of the same points (shape keys `openL` and `openR`), which the game
# turns to on a wave or on showing the hands; the relaxed hand stays the body's own, for rest and carries. At the
# photographed bends (8 to 16 degrees a joint) a raised hand still read as cupped, so the open hand is nearly straight.
# Round 4's open hand (0 to 5 degrees a joint) still held the fingers together, curled at the tips, on a wave (round 5):
# the base hand's own curl is taken back a little at the outer joints (negative bends), and `OPEN_GATHER` below 0 turns
# each finger away from the middle finger at its first knuckle, a quarter again of the base hand's spread.
# PEOPLE-WAVE-AND-SHOWN-HANDS round 2: the look judge's open hand, the fingers straight from knuckle to tip and a little
# apart, the palm flat and the thumb out to the side. The base thumb stands about 30 degrees out of the palm toward its
# front and with the first finger makes a C. The thumb now lies in the palm's plane, 15 degrees further out than the
# base hand's (42 degrees from the first finger, `OPEN_THUMB`: share turned into the plane, degrees out), and the
# fingers bend back a little at the knuckle and less toward the tip, spread a third again of the base hand's spread.
# (The "cupped claw" on the earlier sheets was the far body's relaxed hand; see docs/ART_LINE.md.)
OPEN_HANDS = {s: {'index': (-6, -4, -3), 'middle': (-6, -4, -3), 'ring': (-5, -4, -3), 'pinky': (-5, -4, -3),
                  'thumb': (0, -4, -4)} for s in 'LR'}
OPEN_GATHER = -.35
OPEN_THUMB = (1., 15)
# The sleeve at the elbow and the cuff (PEOPLE-WAVE-AND-SHOWN-HANDS round 2): the elbow passes from upper arm to forearm
# over 14 cm of sleeve (was 9), and the last 5 cm of the sleeve goes 45 percent of the way with the hand. They were made
# for a slit at walker-3's crook and an open cuff, both since found on the far body; the near bodies show no difference.
ELBOW_BLEND, CUFF_FOLLOW = .07, .45
# The sleeve's cuff (round 6): the cloth turns in from the sleeve's end, 1.5 cm deep, to 60% of its width, about the
# wrist's, and the middle beyond is dark (`light_caps`). The cap was a flat disc at 86%, 1 cm in, painted in the wrists'
# skin: with the wrist bent the hand left it, and it read as the pink inside of an empty sleeve.
CUFF = (.6, .015)
# Thicker fingers with round ends (round 3): the base hand's thin, pointed fingers read at 1 m as claws.
FINGER_THICK, FINGER_BLUNT = 1.3, .5


def body_scale(height):
    """Metres for each pixel of the walkers' body photographs: the crown at row 72, the soles at row 1463."""
    return height / (1463 - 72)


# The four walker bodies: body 1 (walkers 1 and 5), body 2 (walkers 2 and 6), body 3 (walkers 3 and 7) and body 4
# (Hesp, walker 4, and walker 8).
H1 = body_scale(1.75)
BODIES = {
    'walker-1': {
        'out': 'walker-1.glb', 'base': 'Male', 'height': 1.75,
        'photos': 'night-2/walker-1-{}.jpg', 'alt_photos': 'night-2/walker-1-alt-{}.jpg', 'side_file': 'left', 'blue': True,
        'rest_angle': 18,
        'views': {'front': (507, 1463, 72), 'rear': (512, 1463, 72), 'side': (458, 1463, 72)},
        'joints': {
            'pelvis': (507, 760, 0.), 'chest': (507, 490, .0),
            'shoulderL': (362, 345, .01), 'shoulderR': (652, 345, .01),
            'elbowL': (250, 545, .015), 'elbowR': (766, 545, .015),
            'wristL': (122, 705, -.01), 'wristR': (890, 705, -.01),
            'tipL': (52, 800, -.025), 'tipR': (965, 800, -.025),
            'hipL': (452, 760, .01), 'hipR': (562, 760, .01),
            'kneeL': (410, 1085, 0.), 'kneeR': (596, 1085, 0.),
            'ankleL': (398, 1395, .02), 'ankleR': (600, 1395, .02),
        },
        'collar': 282, 'hem': 805, 'garment': 'coat',
        # The chin (the foot of his goatee) on the body photograph, the row his neck runs to inside his collar; then
        # each head photograph's centre column, crown row (set by `set_crowns`) and chin row, and its eyes' row.
        # Round 1 read his chin at row 240, his mouth: on the photograph he is 7.24 heads tall, hat and all.
        'head': {'chin': 264, 'neck_to': 300, 'close': {'front': [512, None, 1032], 'side': [451, None, 1109]},
                 'eyes': {'front': 751, 'side': 836}},
        # The second face's own measures on the alt-head photographs: eyes' row, chin row, the nose tip's column.
        'second': {'front': {'eyes': 747, 'chin': 990, 'nose': 520}, 'side': {'eyes': 771, 'chin': 990, 'nose': 205},
                   'first_nose': {'front': 512, 'side': 213}},
        'hair_open': 6,
        # Walker 5's light curls under the brim reach wider than walker 1's head: the head is carved to both outlines.
        'union_second': True,
        # The head photographs' outlines, kept only between two columns on each row given (row, left, right); rows
        # between are drawn straight. The brim of his hat and his pack's top are cut off, and built on their own.
        'keep': {
            'walker-1-head-front.jpg': ((585, 300, 726), (700, 300, 726), (960, 305, 720), (1040, 380, 640), (1200, 390, 630)),
            'walker-1-head-left.jpg': ((560, 262, 770), (700, 248, 724), (760, 200, 700), (960, 120, 680), (1060, 150, 600),
                                       (1200, 300, 600)),
            'walker-1-alt-head-front.jpg': ((590, 300, 740), (700, 300, 740), (930, 320, 720), (1000, 380, 640), (1200, 390, 640)),
            'walker-1-alt-head-left.jpg': ((560, 232, 740), (650, 230, 712), (700, 160, 700), (990, 150, 640), (1060, 200, 600),
                                           (1200, 280, 600)),
        },
        # His hat's brim (`add_brim`), on the first front head photograph's rows: the inner edge's and outer edge's
        # half width across and half depth (metres), their centres behind the head's middle (metres), and the rows of
        # each edge at the front, the sides and the back.
        'brim': {'inner': (.087, .103, .023), 'outer': (.162, .167, .023),
                 'inner_rows': (645, 680, 714), 'outer_rows': (602, 810, 857), 'thick': .007, 'around': 30},
        'neck': (.05, .05), 'neck_in_collar': .12,
        'shadow_lift': {'walker-1-head-front.jpg': ((850, 1040), (360, 680), 30, 1.35, 140, (60, 20)),
                        'walker-1-head-left.jpg': ((900, 1110), (150, 520), 30, 1.35, 136, (60, 20)),
                        # Walker 5's russet moustache is left out of the lift, so it stays as full and dark as in
                        # his photographs: the lift starts below it.
                        'walker-1-alt-head-front.jpg': ((905, 1000), (380, 680), 30, 1.3, 150, (30, 20)),
                        'walker-1-alt-head-left.jpg': ((905, 1000), (150, 480), 30, 1.3, 150, (30, 20))},
        # His palms face forward on the body photographs: the skin in each hand's box is brought to his face's colour,
        # from these rows and columns of the first front head photograph (his cheek).
        'hand_skin': ((790, 870), (380, 450)),
        'hand_pose': RELAXED_HANDS,
        'hand_length': math.dist((890, 705), (965, 800)) * H1,
        'open_pose': OPEN_HANDS,
        'hands': {'curl': 1.2, 'gather': RELAXED_GATHER, 'thumb_in': RELAXED_THUMB_IN, 'thick': FINGER_THICK, 'blunt': FINGER_BLUNT, 'photo': {
            'front': {'L': (25, 690, 150, 820), 'R': (870, 690, 995, 820)},
            'rear': {'L': (870, 690, 995, 820), 'R': (25, 690, 150, 820)},
            'side': (860, 690, 975, 820), 'left': (860, 690, 975, 820)}},
        'shells': [
            {'name': 'coat', 'kind': 'column', 'rows': (282, 805), 'around': 18, 'power': 2.4, 'limit': 'armpits',
             'outline_error': .005, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .5),
             'slits': {'front': 700}, 'caps': {'top': (.7, .02)}, 'avoid': 'hands'},
            {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
             'around': 10, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': CUFF},
             'elbow_blend': ELBOW_BLEND, 'cuff_follow': CUFF_FOLLOW},
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (760, 1458), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 896, 'around': 10, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
             'outline_error': .007, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        # The coat's own outline where the bedroll and pack cross it, while the coat is measured (row, left, right).
        'outline': {
            'front': ((282, 440, 575), (300, 400, 615), (330, 352, 660), (360, 338, 672),
                      (400, 330, 680), (575, 335, 676), (600, 330, 680), (650, 328, 682), (700, 335, 676), (725, 335, 678)),
            'side': ((282, 435, 542), (300, 420, 545), (350, 395, 548), (400, 378, 548), (450, 370, 548),
                     (500, 365, 548), (550, 362, 552), (600, 362, 562), (650, 362, 575), (700, 364, 578),
                     (750, 362, 582), (805, 358, 586)),
        },
        # His pack: across, half width, front and back (metres behind the centre line), top and bottom rows, and the
        # boxes it is painted from. His bedroll below it: across, half length, depth of its middle, its half depth and
        # half height, its middle row, and its boxes.
        'pack': {'across': 0., 'half': .135, 'front': .112, 'back': .265, 'top': 290, 'bottom': 590,
                 'photo': {'front': (408, 285, 620, 600), 'rear': (408, 285, 620, 600), 'side': (545, 290, 672, 585),
                           'left': (545, 290, 672, 585)}},
        # His coat as the game lights it by day read cool slate: brought back to the photograph's dusty brown.
        'tones': {'coat': (1.1, 1.0, .84)},
        'roll': {'across': 0., 'half': .255, 'depth': .18, 'size': (.085, .064), 'row': 640,
                 'photo': {'front': (307, 603, 715, 702), 'rear': (307, 603, 715, 702), 'side': (525, 590, 675, 690),
                           'left': (525, 590, 675, 690)}},
        'tint': (.9, .88, .86), 'atlas': 1024, 'quality': 72, 'max_triangles': 6500, 'far_triangles': 1740,
        'max_bytes': 520000,
    },
    'walker-2': {
        'out': 'walker-2.glb', 'base': 'Female', 'height': 1.63,
        'photos': 'night-2/walker-2-{}.jpg', 'alt_photos': 'night-2/walker-2-alt-{}.jpg', 'side_file': 'left', 'blue': True,
        'rest_angle': 18,
        'views': {'front': (505, 1463, 72), 'rear': (507, 1463, 72), 'side': (495, 1463, 72)},
        'joints': {
            'pelvis': (505, 765, 0.), 'chest': (505, 490, .0),
            'shoulderL': (375, 340, .01), 'shoulderR': (635, 340, .01),
            'elbowL': (257, 525, .015), 'elbowR': (755, 525, .015),
            'wristL': (140, 692, -.01), 'wristR': (875, 692, -.01),
            'tipL': (70, 812, -.025), 'tipR': (950, 812, -.025),
            'hipL': (445, 765, .01), 'hipR': (565, 765, .01),
            'kneeL': (398, 1095, 0.), 'kneeR': (600, 1095, 0.),
            'ankleL': (378, 1395, .02), 'ankleR': (612, 1395, .02),
        },
        'collar': 288, 'hem': 840, 'garment': 'tabard',
        'head': {'chin': 246, 'neck_to': 305, 'close': {'front': [520, None, 868], 'side': [430, None, 975]},
                 'eyes': {'front': 633, 'side': 703}},
        'second': {'front': {'eyes': 729, 'chin': 943, 'nose': 543}, 'side': {'eyes': 857, 'chin': 1050, 'nose': 182},
                   'first_nose': {'front': 520, 'side': 120}},
        'hair_open': 6,
        # Her headscarf is grey with a purple cast and her curls are dark: only a clearly blue pixel is backdrop.
        'see_through': (40, 20),
        # Her curls at the temples are kept; below them, the curls beside her jaw and the knot and tails of her
        # headscarf behind her neck are cut off (the knot and tails are built as their own pieces).
        'keep': {
            'walker-2-head-front.jpg': ((600, 225, 795), (700, 245, 785), (780, 300, 735), (880, 360, 680), (1000, 390, 650)),
            'walker-2-head-left.jpg': ((450, 60, 900), (700, 40, 830), (800, 40, 760), (900, 60, 700), (1000, 200, 640),
                                       (1100, 250, 620)),
            'walker-2-alt-head-front.jpg': ((560, 260, 810), (720, 285, 800), (820, 330, 760), (900, 370, 720),
                                            (1000, 400, 690)),
            'walker-2-alt-head-left.jpg': ((600, 150, 720), (800, 150, 680), (900, 150, 640), (1000, 160, 600),
                                           (1100, 300, 580)),
        },
        # The front photograph's neck is about 305 px of skin across (0.114 m): round 2's 0.048 read thin.
        'neck': (.054, .052), 'neck_in_collar': .12,
        # The second face's skin is darker: its lift aims at its own cheek's brightness, not the first face's.
        'shadow_lift': {'walker-2-head-front.jpg': ((770, 875), (330, 710), 30, 1.3, 145, (60, 20)),
                        'walker-2-head-left.jpg': ((810, 990), (60, 420), 30, 1.3, 150, (60, 20)),
                        'walker-2-alt-head-front.jpg': ((830, 950), (350, 740), 30, 1.3, 118, (60, 20)),
                        'walker-2-alt-head-left.jpg': ((930, 1055), (170, 480), 30, 1.3, 118, (60, 20))},
        'hand_skin': ((690, 760), (360, 440)),
        'hand_pose': RELAXED_HANDS,
        'hand_length': math.dist((875, 692), (950, 812)) * body_scale(1.63),
        'open_pose': OPEN_HANDS,
        'hands': {'curl': 1.2, 'gather': RELAXED_GATHER, 'thumb_in': RELAXED_THUMB_IN, 'thick': FINGER_THICK, 'blunt': FINGER_BLUNT, 'photo': {
            'front': {'L': (40, 685, 165, 830), 'R': (855, 685, 975, 830)},
            'rear': {'L': (855, 685, 975, 830), 'R': (40, 685, 165, 830)},
            'side': (840, 680, 935, 810), 'left': (840, 680, 935, 810)}},
        'shells': [
            {'name': 'tabard', 'kind': 'column', 'rows': (288, 840), 'around': 18, 'power': 2.4, 'limit': 'armpits',
             'outline_error': .005, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .5),
             'slits': {'front': 640}, 'caps': {'top': (.7, .02)}, 'avoid': 'hands'},
            {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
             'around': 10, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': CUFF},
             'elbow_blend': ELBOW_BLEND, 'cuff_follow': CUFF_FOLLOW},
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (765, 1458), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 945, 'around': 10, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
             'outline_error': .007, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        # The tabard's own outline where the bedroll's ends and the pack's sides show beside it.
        'outline': {
            'front': ((288, 455, 565), (310, 410, 605), (340, 370, 645), (370, 345, 668), (400, 335, 680),
                      (480, 345, 668), (520, 362, 650), (600, 366, 645), (650, 340, 665), (700, 324, 684),
                      (750, 306, 698), (800, 291, 711), (840, 300, 705)),
            'side': ((288, 425, 545), (330, 410, 560), (400, 400, 565), (500, 395, 568), (600, 392, 575),
                     (650, 383, 593), (700, 373, 608), (750, 368, 614), (800, 359, 622), (840, 355, 612)),
        },
        # Her dark pack, and the grey bedroll strapped across its top.
        'pack': {'across': 0., 'half': .148, 'front': .082, 'back': .228, 'top': 295, 'bottom': 600,
                 'photo': {'front': (355, 300, 612, 600), 'rear': (355, 300, 612, 600), 'side': (565, 295, 690, 612),
                           'left': (565, 295, 690, 612)}},
        'roll': {'across': 0., 'half': .23, 'depth': .2, 'size': (.052, .05), 'row': 287,
                 # Painted from the back and side photographs only, inside the wool: from the front her head and neck
                 # cross it.
                 'photo': {'front': (318, 250, 700, 326), 'rear': (318, 250, 700, 326), 'side': (652, 244, 736, 324),
                           'left': (652, 244, 736, 324)}},
        # Her headscarf's knot at the nape and its two tails hanging behind her neck to the bedroll, each cut from the
        # back and side photographs (centre across and behind, half width and depth, top and bottom rows).
        'pieces': [
            {'name': 'knot', 'joint': 'head', 'centre': (0., .125), 'half': (.032, .028), 'rows': (172, 215),
             'photo': {'front': (472, 172, 540, 215), 'rear': (472, 172, 540, 215), 'side': (565, 172, 628, 215),
                       'left': (565, 172, 628, 215)}},
            {'name': 'tails', 'joint': 'head', 'centre': (0., .135), 'half': (.05, .012), 'rows': (208, 248),
             'photo': {'front': (445, 208, 565, 248), 'rear': (445, 208, 565, 248), 'side': (575, 208, 640, 248),
                       'left': (575, 208, 640, 248)}},
        ],
        # The game's light washed her tabard pale and her bedroll blue: both brought to the photograph's dusty cloth.
        'tones': {'tabard': (.92, .87, .8), 'roll': (1.08, .96, .8)},
        # From the front her scarf wraps wide and low and her curls frame her face and cover her ears: the head's
        # sides (facing sideways from 0.45 to 0.8, in front of 3 to 8 cm behind its middle) take each face's front
        # photograph wherever it shows hair or cloth (redder than blue by less than 28), fading out from 4.5 to 2 cm
        # above the chin (her curls end about 4.4 cm above it in the front photograph).
        'frame': {'side': (.45, .8), 'depth': (.03, .08), 'skin': 28, 'jaw': (.02, .045),
                  'scarf_tone': (1.1, 1., .86)},
        # Only the tabard takes the second shade: the front photograph shows her shirt above row 305 (the collar),
        # in the tabard's V at the neck down to row 380, and in its front opening below row 610.
        'garment_edges': {'top': 305, 'neck': (380, .05), 'opening': (610, .02)},
        'tint': (.9, .88, .86), 'atlas': 1024, 'quality': 72, 'max_triangles': 6500, 'far_triangles': 1740,
        'max_bytes': 520000,
    },
    'walker-3': {
        'out': 'walker-3.glb', 'base': 'Male', 'height': 1.83,
        'photos': 'night-2/walker-3-{}.jpg', 'alt_photos': 'night-2/walker-3-alt-{}.jpg', 'side_file': 'left', 'blue': True,
        'rest_angle': 18,
        'views': {'front': (507, 1463, 72), 'rear': (510, 1463, 72), 'side': (495, 1463, 72)},
        'joints': {
            'pelvis': (508, 790, 0.), 'chest': (508, 490, .0),
            # His shoulders and elbows were set on his arms' upper edges (round 6): the elbows 28 to 30 pixels (4 cm)
            # outside the middle of the arm measured across the front photograph, the shoulders likewise, so his elbow
            # turned about the sleeve's surface and crushed the inside of the bend into a block. Now on the middle line
            # (elbows moved 29 pixels across the arm, shoulders 15; were (365, 335), (650, 335), (240, 525), (772, 525)).
            'shoulderL': (378, 343, .01), 'shoulderR': (637, 343, .01),
            'elbowL': (264, 540, .015), 'elbowR': (747, 541, .015),
            'wristL': (130, 700, -.01), 'wristR': (882, 700, -.01),
            'tipL': (68, 828, -.025), 'tipR': (950, 828, -.025),
            'hipL': (455, 790, .01), 'hipR': (562, 790, .01),
            'kneeL': (405, 1105, 0.), 'kneeR': (607, 1105, 0.),
            'ankleL': (385, 1395, .02), 'ankleR': (625, 1395, .02),
        },
        'collar': 290, 'hem': 795, 'garment': 'vest',
        # His chin on the front body photograph is at row 257, the foot of his jaw below the moustache: 7.5 heads tall,
        # hat and all. On the head photographs: the front's chin at row 808, the profile's at 947; the eyes at 430
        # and 621. Round 1 read the profile's chin at row 900, the front of the chin and not its foot, which the front
        # photograph and the body photograph show: the profile was drawn 14% too large, and the head 14% too deep.
        'head': {'chin': 257, 'neck_to': 305, 'close': {'front': [508, None, 808], 'side': [490, None, 947]},
                 'eyes': {'front': 430, 'side': 621}},
        'second': {'front': {'eyes': 837, 'chin': 1087, 'nose': 525}, 'side': {'eyes': 822, 'chin': 1055, 'nose': 140},
                   'first_nose': {'front': 505, 'side': 150}},
        'hair_open': 6,
        # Only a clearly blue pixel is backdrop: his grey hair and the hat's shade under the brim stay his.
        'see_through': (40, 20),
        # The brim (built as its own ring), the pack, the roll and anything beside the jaw are cut off the outlines;
        # his grey hair under the brim beside his ears is kept. Under the brim the front outline follows his hair and
        # his ears (0.18 m across them): round 1 kept the brim's underside out to 0.215 m, and his head read wide
        # and boxy under the hat.
        'keep': {
            'walker-3-head-front.jpg': ((285, 272, 754), (330, 235, 780), (380, 238, 788), (420, 232, 795),
                                        (450, 212, 808), (500, 218, 806), (550, 222, 800), (600, 236, 786),
                                        (650, 258, 760), (720, 290, 740), (800, 320, 700), (870, 345, 670),
                                        (1100, 350, 665)),
            'walker-3-head-left.jpg': ((300, 355, 820), (450, 200, 820), (560, 120, 820), (760, 120, 840),
                                       (870, 190, 800), (950, 270, 770), (1050, 360, 760), (1150, 400, 760)),
            'walker-3-alt-head-front.jpg': ((720, 340, 700), (760, 300, 735), (900, 290, 740), (960, 320, 720),
                                            (1020, 360, 690), (1100, 390, 655), (1250, 390, 655)),
            'walker-3-alt-head-left.jpg': ((720, 200, 630), (780, 120, 600), (960, 110, 590), (1000, 180, 570),
                                           (1060, 230, 560), (1150, 270, 560), (1250, 300, 560)),
        },
        # His dented field hat's brim, its heights read on the profile head photograph and carried to the front one's
        # rows by the eyes (the front photograph sees the brim's sides from below, lower than they are): it dips at
        # the back. Its width and depth are read on the body photographs, which do not crop it. (Carried again with the
        # profile's chin at row 947.)
        'brim': {'inner': (.075, .10, .01), 'outer': (.148, .163, .01),
                 'inner_rows': (226, 249, 359), 'outer_rows': (282, 336, 583), 'thick': .007, 'around': 30},
        # His face in front of his ears as lean as the front head photograph shows it: from 0.5 cm in front of the
        # head's middle (his ears begin 1.5 cm behind it), the head's sides are brought in to the half width of his
        # face's own outline at each row given (rows of the body photograph, read on the head photograph's rows 500,
        # 600, 700 and 800), starting below the brim's shade (rows 177 to 182) and ending below the chin (257 to 262).
        # The carved sides there were as wide as his ears, so his cheeks bulged.
        'narrow_face': {'rows': ((184, .0675), (208, .067), (231, .0625), (255, .0575)), 'top': (177, 182),
                        'bottom': (257, 262), 'depth': (-.005, .015)},
        'neck': (.05, .05), 'neck_in_collar': .12,
        # The lower faces' own shadows lifted, below the first face's moustache so it stays full and grey.
        'shadow_lift': {'walker-3-head-front.jpg': ((695, 810), (330, 690), 30, 1.3, 140, (30, 20)),
                        'walker-3-head-left.jpg': ((840, 905), (180, 520), 30, 1.3, 140, (30, 20)),
                        'walker-3-alt-head-front.jpg': ((960, 1090), (360, 680), 30, 1.3, 140, (60, 20)),
                        'walker-3-alt-head-left.jpg': ((940, 1060), (150, 450), 30, 1.3, 140, (60, 20))},
        # His moustache is grey and white strands over dark ones, which together read dark brown in the game's warm
        # light: on the first head's photographs, inside the rows and columns given, every pixel no redder than blue by
        # `warmth` (hair, not skin) is made a neutral grey of its own lightness, raised by the gains given (a little
        # more in blue, against the game's warm light), fading in over `fade` pixels at the box's edges.
        'grey_hair': {'walker-3-head-front.jpg': ((585, 705), (285, 725), 32, (1.22, 1.24, 1.28), 15),
                      'walker-3-head-left.jpg': ((730, 850), (150, 340), 32, (1.22, 1.24, 1.28), 15)},
        'hand_skin': ((480, 560), (330, 420)),
        'hand_pose': RELAXED_HANDS,
        # The finger bends are bodies 1 and 2's. His hand as measured on the photograph (10.4% of his height) is a
        # quarter longer than body 1's, and the same bends read splayed and clawed: the hand is drawn at bodies 1 and
        # 2's mean share of the height, 9.4%.
        'hand_length': math.dist((882, 700), (950, 828)) * body_scale(1.83) * .9,
        'open_pose': OPEN_HANDS,
        'hands': {'curl': 1.2, 'gather': RELAXED_GATHER, 'thumb_in': RELAXED_THUMB_IN, 'thick': FINGER_THICK, 'blunt': FINGER_BLUNT, 'photo': {
            'front': {'L': (25, 690, 165, 845), 'R': (845, 690, 990, 845)},
            'rear': {'L': (845, 690, 990, 845), 'R': (25, 690, 165, 845)},
            'side': (800, 680, 905, 835), 'left': (800, 680, 905, 835)}},
        'shells': [
            {'name': 'vest', 'kind': 'column', 'rows': (290, 795), 'around': 18, 'power': 2.4, 'limit': 'armpits',
             'outline_error': .005, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., .5),
             'slits': {'front': 770}, 'caps': {'top': (.7, .02)}, 'avoid': 'hands'},
            # His upper arms run into the vest on the front photograph: `one_edge` (round 6) gives them the forearms'
            # width instead of the 1.4 to 1.9 cm reach to their outer edges, which drew them as rods.
            {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
             'around': 10, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': CUFF},
             'elbow_blend': ELBOW_BLEND, 'cuff_follow': CUFF_FOLLOW, 'one_edge': 1.},
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (790, 1458), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 900, 'around': 10, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
             'outline_error': .007, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        # The vest's own outline where the roll beside his right shoulder and the pack's sides show beside it.
        'outline': {
            'front': ((290, 420, 600), (300, 360, 650), (330, 340, 660), (400, 345, 655), (500, 350, 650),
                      (600, 340, 660), (700, 335, 672), (795, 335, 675)),
            'side': ((290, 435, 542), (300, 425, 545), (400, 412, 560), (500, 400, 565), (600, 390, 575),
                     (700, 385, 585), (795, 385, 590)),
        },
        # His pack, and the oatmeal roll standing on end beside it on his right (`upright`: its middle row, half length,
        # half width across and half depth).
        'pack': {'across': .03, 'half': .171, 'front': .095, 'back': .27, 'top': 265, 'bottom': 615,
                 'photo': {'front': (357, 265, 617, 615), 'rear': (357, 265, 617, 615), 'side': (567, 247, 700, 600),
                           'left': (567, 247, 700, 600)}},
        'roll': {'upright': True, 'across': -.182, 'half': .222, 'depth': .29, 'size': (.041, .048), 'row': 406,
                 'photo': {'front': (342, 234, 405, 607), 'rear': (617, 237, 679, 575), 'side': (680, 240, 753, 573),
                           'left': (680, 240, 753, 573)}},
        # The game's daylight cools cloth: the canvas vest and the oatmeal roll brought back towards the photograph.
        # No `frame`: under his hat only the temples show hair, and the front photograph's grey hair drawn round his
        # cheeks blotched them.
        'tones': {'vest': (1.06, 1., .9), 'roll': (1.04, 1., .92)},
        # The vest's top edge took his neck's skin where it is projected beside the neck on the photographs, and read
        # as skin-coloured streaks at the collar: its top 2.5 cm, away from the 2 cm either side of the front's middle
        # (the open neck), takes his shirt collar's colour (this box of the front body photograph) wherever it was
        # painted as skin, keeping its own light and dark.
        'collar_cloth': {'drop': .025, 'middle': .02, 'skin': 40, 'photo': (440, 300, 470, 330)},
        # Only the vest takes the second shade: the front photograph shows his shirt above row 292 and in the vest's V,
        # 8.5 cm either side at row 292 narrowing to its point at row 505.
        'garment_edges': {'top': 292, 'v': ((292, .085), (400, .042), (505, 0.))},
        'tint': (.9, .88, .86), 'atlas': 1024, 'quality': 72, 'max_triangles': 6500, 'far_triangles': 1740,
        'max_bytes': 520000,
    },
    'walker-4': {
        'out': 'walker-4.glb', 'base': 'Female', 'height': 1.69,
        'photos': 'night-2/walker-4-{}.jpg', 'alt_photos': 'night-2/walker-4-alt-{}.jpg', 'side_file': 'left', 'blue': True,
        'rest_angle': 18,
        'views': {'front': (506, 1463, 72), 'rear': (505, 1463, 72), 'side': (470, 1463, 72)},
        'joints': {
            'pelvis': (506, 760, 0.), 'chest': (506, 480, .0),
            'shoulderL': (390, 330, .01), 'shoulderR': (625, 330, .01),
            'elbowL': (273, 520, .015), 'elbowR': (748, 520, .015),
            'wristL': (125, 690, -.01), 'wristR': (895, 690, -.01),
            'tipL': (72, 785, -.025), 'tipR': (948, 780, -.025),
            'hipL': (455, 760, .01), 'hipR': (560, 760, .01),
            'kneeL': (430, 1090, 0.), 'kneeR': (580, 1090, 0.),
            'ankleL': (401, 1395, .02), 'ankleR': (603, 1395, .02),
        },
        'collar': 265, 'hem': 1185, 'garment': 'smock',
        # Hesp's chin on the front body photograph is at row 247: 7.95 heads tall, headscarf and all. Every chin is
        # the chin's foot, where the shade below it begins on a front photograph and the outline turns back under it on
        # a profile: round 1 read hers higher (rows 708 and 840), so her head was drawn 4% too wide and 12% too deep;
        # and walker 8's profile eyes at row 403, her mouth, so her profile was painted at half size, her cheek's skin
        # spread over her auburn hair.
        'head': {'chin': 247, 'neck_to': 290, 'close': {'front': [500, None, 734], 'side': [440, None, 896]},
                 'eyes': {'front': 397, 'side': 537}},
        'second': {'front': {'eyes': 425, 'chin': 716, 'nose': 505}, 'side': {'eyes': 300, 'chin': 533, 'nose': 113},
                   'first_nose': {'front': 500, 'side': 97}},
        'hair_open': 6,
        'see_through': (40, 20),
        # Her loose silver locks beside the jaw are cut off the outline and built as pieces; the scarf's tails beside
        # the jaw, its knot behind and the shawl round her neck are cut off too.
        'keep': {
            'walker-4-head-front.jpg': ((350, 170, 835), (430, 190, 820), (520, 255, 765), (620, 290, 730),
                                        (700, 330, 690), (800, 360, 655), (1050, 370, 640)),
            'walker-4-head-left.jpg': ((300, 230, 850), (450, 140, 800), (600, 115, 780), (700, 140, 760),
                                       (800, 145, 740), (870, 200, 720), (950, 260, 700), (1050, 330, 700)),
            'walker-4-alt-head-front.jpg': ((300, 215, 800), (450, 215, 790), (550, 240, 760), (620, 270, 725),
                                            (680, 330, 670), (750, 360, 650), (1000, 370, 640)),
            'walker-4-alt-head-left.jpg': ((200, 180, 650), (350, 110, 640), (450, 110, 600), (530, 140, 580),
                                           (600, 200, 570), (700, 250, 570), (800, 270, 570)),
        },
        'neck': (.047, .048), 'neck_in_collar': .12,
        # The lower faces' own shadows lifted; Hesp's lined cheeks above them keep their lines.
        'shadow_lift': {'walker-4-head-front.jpg': ((600, 710), (320, 680), 30, 1.3, 140, (40, 20)),
                        'walker-4-head-left.jpg': ((700, 845), (100, 420), 30, 1.3, 140, (40, 20)),
                        'walker-4-alt-head-front.jpg': ((600, 695), (330, 680), 30, 1.3, 140, (40, 20)),
                        'walker-4-alt-head-left.jpg': ((450, 545), (110, 330), 30, 1.3, 140, (40, 20))},
        'hand_skin': ((470, 540), (330, 400)),
        'hand_pose': RELAXED_HANDS,
        'hand_length': math.dist((895, 690), (948, 780)) * body_scale(1.69),
        'open_pose': OPEN_HANDS,
        'hands': {'curl': 1.2, 'gather': RELAXED_GATHER, 'thumb_in': RELAXED_THUMB_IN, 'thick': FINGER_THICK, 'blunt': FINGER_BLUNT, 'photo': {
            'front': {'L': (40, 670, 165, 800), 'R': (865, 665, 985, 795)},
            'rear': {'L': (865, 665, 985, 795), 'R': (40, 670, 165, 800)},
            'side': (830, 680, 940, 800), 'left': (830, 680, 940, 800)}},
        'shells': [
            {'name': 'smock', 'kind': 'column', 'rows': (265, 1185), 'around': 14, 'power': 2.4, 'limit': 'armpits',
             # The back follows the legs fully (PEOPLE-REST-ARMS-AND-SKIRT round 2): at half, a leg swinging back left the
             # smock at mid-thigh, side on.
             'outline_error': .01, 'collar': (.03, .016, .014), 'weights': 'trunk', 'vent': .09, 'follow': (1., 1.),
             # The slit laps (PEOPLE-REST-ARMS-AND-SKIRT): it opens a third of the legs' spread, as a leg pushes it;
             # each edge wholly on its own leg parted the front by the whole stride, and the far leg showed through.
             'slits': {'front': 880}, 'slit_part': .35, 'caps': {'top': (.7, .02)}, 'avoid': 'hands'},
            {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
             'around': 10, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': CUFF},
             'elbow_blend': ELBOW_BLEND, 'cuff_follow': CUFF_FOLLOW},
            # Under the long smock each leg keeps the width it has just below the hem (row 1217), as Moss's and Rell's
            # legs do under their coats. Held at row 950, inside the smock, each leg took the smock's whole width, and
            # its dark top cap stood out through the smock's side at the hip beside her hand, a black slit.
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (760, 1458), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 1217, 'around': 10, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
             'outline_error': .007, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        # The smock's own outline where the roll's ends and the pack's sides show beside it; at the side the shawl
        # hanging in front is part of it.
        'outline': {
            'front': ((265, 440, 575), (300, 390, 625), (350, 360, 650), (420, 350, 660), (500, 380, 645),
                      (600, 330, 678), (650, 330, 685), (750, 330, 685), (800, 346, 675), (900, 331, 689),
                      (1000, 317, 701), (1100, 306, 709), (1185, 300, 712)),
            'side': ((265, 420, 520), (300, 400, 530), (400, 380, 535), (500, 370, 540), (600, 365, 545),
                     (650, 360, 560), (760, 350, 585), (800, 348, 587), (900, 348, 593), (1000, 359, 602),
                     (1100, 355, 606), (1185, 350, 610)),
        },
        # Moss's long coat taught this: from 11 cm above the knee to near the hem the smock's weight passes from the
        # thighs to the shins, so it walks with her shins, and it hangs in broad folds.
        'knee_drape': {'rows': (1000, 1170), 'share': .84, 'folds': (.13, 7)},
        # Her two-pocket pack, and the brown roll across below it.
        'pack': {'across': 0., 'half': .22, 'front': .074, 'back': .263, 'top': 305, 'bottom': 650,
                 'photo': {'front': (331, 287, 706, 656), 'rear': (331, 287, 706, 656), 'side': (531, 312, 687, 656),
                           'left': (531, 312, 687, 656)}},
        'roll': {'across': 0., 'half': .255, 'depth': .16, 'size': (.057, .057), 'row': 703,
                 'photo': {'front': (300, 656, 719, 750), 'rear': (300, 656, 719, 750), 'side': (519, 656, 694, 750),
                           'left': (519, 656, 694, 750)}},
        # Hesp's loose silver locks, one each side of her jaw from the temple, cut from the head photographs (boxes on
        # the front and profile head photographs; rows on the body photograph). The second face shows whatever her
        # own photographs have in the same place. Round 1's profile box was two thirds her cheek's skin and the right
        # lock's front box held the top of her ear, so each lock's top stood out orange beside her head like an
        # earmuff: the profile box is now the silver hair in front of her ear (7% skin) and the front box starts
        # below her ear's top. On the front photograph her ears, 6 to 7 cm from her middle, are half hidden behind the
        # locks; the locks hang just outside them, placed again for her head's corrected size. Round 2's first build
        # kept round 1's shape: a lock 3.2 cm thick whose rounded top stood clear of her face just below her eyes, a
        # knob even in silver. Each lock is now a thin hank (1.6 cm across, 5 cm deep), its top inside her head under
        # the scarf at her temple (row 150), so it comes out of the scarf and hangs close beside her cheek.
        'pieces': [
            {'name': 'lock-right', 'joint': 'head', 'head_photos': True, 'centre': (-.08, -.0115),
             'half': (.008, .025), 'rows': (150, 250), 'around': 6,
             'photo': {'front': (165, 480, 255, 720), 'side': (380, 440, 500, 580)}},
            {'name': 'lock-left', 'joint': 'head', 'head_photos': True, 'centre': (.086, -.0115),
             'half': (.008, .025), 'rows': (150, 234), 'around': 6,
             'photo': {'front': (765, 440, 860, 660), 'side': (380, 440, 500, 580)}},
        ],
        # The game's daylight turned her pale linen sleeves and the shawl bluish white: the sleeves are brought to the
        # photograph's warm taupe, and in the smock's picture every pale pixel (the shawl, lighter than `pale_tones`'
        # lightness, fully 20 above it) too; the dark smock keeps its own tone.
        'tones': {'smock': (1.06, 1., .92), 'roll': (1.05, 1., .9), 'sleeveL': (1.03, .98, .86),
                  'sleeveR': (1.03, .98, .86)},
        'pale_tones': {'smock': ((1.04, .98, .86), 105)},
        'frame': {'side': (.45, .8), 'depth': (.03, .08), 'skin': 28, 'jaw': (.02, .045), 'scarf_tone': (1., 1., 1.)},
        # Only the smock takes the second shade: the front photograph shows her shirt above row 270 and down its
        # placket to row 420.
        'garment_edges': {'top': 270, 'neck': (420, .035)},
        'tint': (.9, .88, .86), 'atlas': 1024, 'quality': 64, 'max_triangles': 6500, 'far_triangles': 1740,
        'max_bytes': 520000,
    },
}

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--only', default='')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/people'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [str(OUT / spec['out']) for spec in BODIES.values()]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody']
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_walker_library')
sys.argv = own_arguments

import bpy
import numpy as np
from mathutils import Matrix, Vector, kdtree

SPEC = {}


def opened(mask, width):
    """The outline without anything thinner than about `width` pixels: loose strands."""
    return B['grow'](B['shrink'](mask, width), width)


def keep_between(mask, edges):
    """On each row from the first edge's to the last, the outline only between the two columns."""
    rows = np.arange(edges[0][0], edges[-1][0] + 1)
    first = np.interp(rows, [e[0] for e in edges], [e[1] for e in edges])
    last = np.interp(rows, [e[0] for e in edges], [e[2] for e in edges])
    cols = np.arange(mask.shape[1])
    for row, a, b in zip(rows, first, last):
        mask[row, (cols < a) | (cols >= b)] = False


def head_shot(*arguments):
    """The library's photograph of a head, made ready for carving and painting: the hat's brim, the pack and anything
    beside the jaw cut off its outline, loose strands taken off, the backdrop seen through the hair filled from beside
    it, and the lower face's own shadows lifted."""
    shot = B['Shot'](*arguments)
    name = Path(arguments[1]).name
    before = int(shot.mask.sum())
    edges = SPEC['keep'].get(name)
    if edges:
        keep_between(shot.mask, edges)
        shot.mask[edges[-1][0]:] = False
    added = None
    if SPEC.get('union_second') and name in first_heads(SPEC):
        own = shot.mask.copy()
        add_second_outline(shot.mask, name)
        added = shot.mask & ~own
    shot.mask = opened(shot.mask, SPEC['hair_open'])
    rgb = shot.photo.rgb().astype(float)
    if added is not None:
        # The first face's own dark hair where only the second head's outline reaches: its colour, read from the
        # darkest hair beside his temples, with the photograph's own grain, never smeared from the brim or the skin.
        eyes = SPEC['head']['eyes']['front' if first_heads(SPEC)[name] == 'front' else 'side']
        band = np.zeros_like(added)
        band[eyes - 140:eyes + 40] = True
        light = rgb.mean(axis=2)
        dark = band & ~added & B['shrink'](shot.mask, 4) & (light < 55) & ~(rgb[..., 2] > rgb[..., 0] + 10)
        hair = rgb[dark].mean(axis=0)
        grain = np.random.default_rng(5).normal(1., .18, int(added.sum()))[:, None]
        print(f'  {name}: {int(added.sum())} pixels take his own hair, colour {hair.round()}')
    # The backdrop seen through the hair is filled from beside it. A grey-purple headscarf or dark curls are as blue
    # as red, so a body that wears one names how much bluer than red and green the backdrop must be.
    through = SPEC.get('see_through')
    bluish = ((rgb[..., 2] - rgb[..., 0] > through[0]) & (rgb[..., 2] - rgb[..., 1] > through[1]) if through
              else rgb[..., 2] > rgb[..., 0] - 4)
    known = B['shrink'](shot.mask, 3) & ~bluish
    shot.photo.bleed(known, passes=16)
    shot.photo._rgb = None
    shot.rgb = shot.photo.rgb().astype(np.float32)
    if added is not None:
        shot.rgb[added] = np.clip(hair[None, :] * grain, 0, 255)
    shot.near = B['grow'](shot.mask, 3)
    print(f'  {name}: {before - int(shot.mask.sum())} pixels cut off the outline')
    lift = SPEC['shadow_lift'].get(name)
    if lift:
        lift_shadows(shot, *lift)
    grey = SPEC.get('grey_hair', {}).get(name)
    if grey:
        grey_hair(shot, *grey)
    return shot


def first_heads(spec):
    return {Path(spec['photos'].format('head-' + view)).name: view for view in ('front', 'left')}


def add_second_outline(mask, name):
    """Where the second head's outline (fitted as `fit_second` fits it) is wider than the first's, above the middle
    of the face, the carved head takes it too, so the second face's curls under a brim are carved. The first
    photograph shows backdrop there, which is filled from beside it like the backdrop seen through the hair: the first
    face takes its own dark hair there, never the blue."""
    view = first_heads(SPEC)[name]
    key = 'front' if view == 'front' else 'side'
    centre, crown, chin = SPEC['head']['close'][key]
    centre2, crown2, chin2 = fit_second(SPEC)[key]
    folder = root / 'tools/blender/references'
    other = Path(SPEC['alt_photos'].format('head-' + view))
    rgb = B['Photo'](folder / other).rgb().astype(int)
    alt = (rgb[:, :, 2] - rgb[:, :, 0] < 65) | (rgb[:, :, 2] - rgb[:, :, 1] < 52)
    edges = SPEC['keep'].get(other.name)
    if edges:
        keep_between(alt, edges)
        alt[edges[-1][0]:] = False
    alt = opened(alt, SPEC['hair_open'])
    ratio = (chin2 - crown2) / (chin - crown)
    eyes = SPEC['head']['eyes'][key]
    last = int(eyes + (chin - eyes) * .5)
    rows, cols = np.mgrid[0:last, 0:mask.shape[1]]
    r2 = np.clip(np.round(crown2 + (rows - crown) * ratio).astype(int), 0, alt.shape[0] - 1)
    c2 = np.clip(np.round(centre2 + (cols - centre) * ratio).astype(int), 0, alt.shape[1] - 1)
    before = int(mask[:last].sum())
    # Only near the first head's own outline: the curls, not a second head's whole shape.
    mask[:last] |= alt[r2, c2] & B['grow'](mask, 30)[:last]
    print(f"  {name}: {int(mask[:last].sum()) - before} pixels of the second head's outline added")


def lift_shadows(shot, rows, cols, radius, most, level, fades=(60, 60)):
    """The lower face's own shadows lifted as one soft area: on skin (warm) each pixel is brightened by as much as its
    surroundings fall short of `level`, by at most `most` times, so the mouth's line stays darker than beside it."""
    rgb = shot.rgb
    light = rgb.mean(axis=2)
    total = np.pad(light, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    h, w = light.shape
    r0, r1 = np.clip(np.arange(h) - radius, 0, h), np.clip(np.arange(h) + radius + 1, 0, h)
    c0, c1 = np.clip(np.arange(w) - radius, 0, w), np.clip(np.arange(w) + radius + 1, 0, w)
    area = (r1 - r0)[:, None] * (c1 - c0)[None, :]
    around = (total[r1][:, c1] - total[r0][:, c1] - total[r1][:, c0] + total[r0][:, c0]) / area
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    skin = shot.mask & (r > g) & (g > b) & (r - b > 20)
    down = np.clip(np.minimum((np.arange(h) - rows[0]) / fades[0], (rows[1] - np.arange(h)) / fades[1]), 0, 1)
    across = np.clip(np.minimum(np.arange(w) - cols[0], cols[1] - np.arange(w)) / 60., 0, 1)
    zone = down[:, None] * across[None, :]
    gain = 1 + np.where(skin, np.clip(level / np.maximum(around, 1.), 1., most) - 1, 0.) * zone
    shot.rgb = np.minimum(rgb * gain[..., None], 255.)


def grey_hair(shot, rows, cols, warmth, gains, fade):
    """Grey hair kept grey: inside the rows and columns given, every pixel of the outline no redder than blue by
    `warmth` (hair, not skin) becomes a neutral grey of its own lightness times `gains`, fading in over `fade` pixels
    at the box's edges."""
    rgb = shot.rgb
    h, w = rgb.shape[:2]
    down = np.clip(np.minimum(np.arange(h) - rows[0], rows[1] - np.arange(h)) / fade, 0, 1)
    across = np.clip(np.minimum(np.arange(w) - cols[0], cols[1] - np.arange(w)) / fade, 0, 1)
    hair = shot.mask & (rgb[..., 0] - rgb[..., 2] < warmth)
    weight = down[:, None] * across[None, :] * hair
    grey = np.minimum(rgb.mean(axis=2)[..., None] * np.array(gains, np.float32), 255.)
    shot.rgb = (rgb * (1 - weight[..., None]) + grey * weight[..., None]).astype(np.float32)
    print(f'  grey hair: {int((weight > .5).sum())} pixels')


def narrow_face(person, spec):
    """The face in front of the ears brought in to its own outline on the front photograph. At each height between
    `top` and `bottom` (rows of the body photograph, fading in over each pair), the widest point of the head in front
    of `depth`'s first value (metres from the head's middle) is brought to the half width given for that height, and
    every point there with it in proportion; from `depth`'s first value to its second (the ears) the change fades out."""
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    mesh = head.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    smooth = B['smooth']
    middle = person.joints['head'][1]
    heights = np.array([person.z(row) for row, _ in spec['rows']])
    halves = np.array([half for _, half in spec['rows']])
    target = np.interp(co[:, 2], heights[::-1], halves[::-1])
    (top0, top1), (bottom0, bottom1) = spec['top'], spec['bottom']
    rows = smooth(person.z(top0), person.z(top1), co[:, 2]) * smooth(person.z(bottom1), person.z(bottom0), co[:, 2])
    front = co[:, 1] < middle + spec['depth'][0]
    band = np.floor(co[:, 2] / .004).astype(int)
    widest = {}
    for b, x in zip(band[front], np.abs(co[front, 0])):
        widest[b] = max(widest.get(b, 0.), x)
    extent = np.array([widest.get(b, 0.) for b in band])
    share = np.where(extent > 0, np.minimum(1., target / np.maximum(extent, 1e-6)), 1.)
    depth = 1 - smooth(middle + spec['depth'][0], middle + spec['depth'][1], co[:, 1])
    co[:, 0] *= 1 - (1 - share) * rows * depth
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()
    print(f"  narrow face: widest {extent[rows * depth > .5].max():.3f} m brought to {target[rows * depth > .5].min():.3f}"
          f' to {target[rows * depth > .5].max():.3f}')


def set_crowns(spec):
    """Each first head photograph's crown row: the top of the outline on the front one; on the side one, the row that
    puts the eyes at the same height as the front one does."""
    head = spec['head']
    folder = root / 'tools/blender/references'
    rgb = B['Photo'](folder / spec['photos'].format('head-front')).rgb().astype(int)
    mask = opened((rgb[:, :, 2] - rgb[:, :, 0] < 65) | (rgb[:, :, 2] - rgb[:, :, 1] < 52), spec['hair_open'])
    front, side, eyes = head['close']['front'], head['close']['side'], head['eyes']
    front[1] = int(np.flatnonzero(mask.sum(axis=1) >= 20)[0])
    share = (eyes['front'] - front[1]) / (front[2] - front[1])
    side[1] = int(round((eyes['side'] - share * side[2]) / (1 - share)))
    print(f'  crown rows: front {front[1]}, side {side[1]}')


def fit_second(spec):
    """The second head's photographs fitted to the carved head: on each, the crown row and centre column that put its
    eyes, nose tip and chin where the first head's photographs put theirs."""
    head, second = spec['head'], spec['second']
    close = {}
    for name in ('front', 'side'):
        centre, crown, chin = head['close'][name]
        eyes = head['eyes'][name]
        mine = second[name]
        ratio = (mine['chin'] - mine['eyes']) / (chin - eyes)
        crown2 = mine['chin'] - (chin - crown) * ratio
        centre2 = mine['nose'] + (centre - second['first_nose'][name]) * ratio
        close[name] = [int(round(centre2)), int(round(crown2)), mine['chin']]
    print(f'  second head fitted: front {close["front"]}, side {close["side"]}')
    return close


def close_neck(person, spec):
    """The neck below the jaw brought within the width and depth given, narrower inside the collar."""
    half_x, half_y = spec['neck']
    head = next(part['object'] for part in person.parts if part['name'] == 'head')
    chin = person.z(spec['head']['chin'])
    mesh = head.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    middle = person.joints['head'][1]
    narrow = 1 - spec['neck_in_collar'] * np.clip((person.z(spec['collar']) + .012 - co[:, 2]) / .02, 0, 1)
    reach = np.sqrt((co[:, 0] / (half_x * narrow)) ** 2 + ((co[:, 1] - middle) / (half_y * narrow)) ** 2)
    below = np.clip((chin - .006 - co[:, 2]) / .012, 0, 1)
    share = 1 - below * (1 - np.where(reach > 1, 1 / np.maximum(reach, 1e-6), 1.))
    co[:, 0] *= share
    co[:, 1] = middle + (co[:, 1] - middle) * share
    mesh.vertices.foreach_set('co', co.ravel())
    mesh.update()


def hand_scale(base, length):
    wrist = base.head['hand_l']
    aim = B['unit'](base.tail['hand_l'] - wrist)
    names = [n for n in base.head if n.endswith('_l') and n.split('_')[0] in ('hand', *B['CURL'])]
    grip = sum(base.weights[n] for n in names)
    reach = float(((base.verts[grip > .5] - wrist) @ aim).max())
    return length / reach


def hand_skin(person, spec, face):
    """The skin in each hand's box on the body photographs brought to the colour of the face's skin."""
    rows, cols = spec['hand_skin']
    cheek = face.rgb[rows[0]:rows[1], cols[0]:cols[1]]
    target = cheek[face.mask[rows[0]:rows[1], cols[0]:cols[1]]].reshape(-1, 3).mean(0)
    for name, boxes in spec['hands']['photo'].items():
        if name == 'left':
            continue
        shot = person.shots[name]
        for box in (boxes.values() if isinstance(boxes, dict) else (boxes,)):
            left, top, right, bottom = box
            part = shot.rgb[top:bottom, left:right]
            r, b = part[..., 0], part[..., 2]
            skin = shot.mask[top:bottom, left:right] & (r > b + 20) & (part.mean(axis=2) > 100)
            if skin.any():
                part[skin] = part[skin] * (target / part[skin].mean(0))


def add_posed_hands(person, base):
    """The library's hands, built once for each side with that side's finger bends."""
    spec = person.spec
    table_ = B['add_hands'].__globals__
    curl, hands = table_['CURL'], spec['hands']
    try:
        for side, angles in spec['hand_pose'].items():
            table_['CURL'] = angles
            spec['hands'] = {**hands, 'curl': 1.0, 'finger_curl': {}}
            if spec.get('open_pose'):
                spec['hands']['open'] = {'angles': spec['open_pose'][side], 'gather': OPEN_GATHER,
                                         'thumb_flat': OPEN_THUMB[0], 'thumb_out': OPEN_THUMB[1]}
            before = len(person.parts)
            B['add_hands'](person, base)
            for part in person.parts[before:]:
                if part['side'] != side:
                    bpy.data.objects.remove(part['object'])
            person.parts[before:] = [part for part in person.parts[before:] if part['side'] == side]
    finally:
        table_['CURL'], spec['hands'] = curl, hands


def outline(person, spec):
    """While the garment is measured, the photographs' outlines end at its own edges on the rows given."""
    kept = {}
    for name, edges in spec.items():
        shot = person.shots[name]
        kept[name] = shot.mask
        shot.mask = shot.mask.copy()
        keep_between(shot.mask, edges)
    return kept


def box_solid(name, centre, half_x, half_y, top, bottom, around=12, power=4.):
    """A rounded box standing upright, closed at both ends."""
    ends = ((0., .05), (.004, .62), (.012, .9), (.026, 1.))
    height = top - bottom
    levels = [*ends, *[(d, 1.) for d in np.linspace(.05, height - .05, 4)], *[(height - d, s) for d, s in reversed(ends)]]
    rings = np.array([B['section'](centre + (0, 0, top - d), np.array((1., 0, 0)), B['Y'], half_x * s, half_y * s,
                                   around, power) for d, s in levels])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    return verts, faces, uvs, (girth, float(travel[-1]))


def behind(person):
    """The photographs that see what a person carries on the back: the back and the sides. Each point takes them by
    the way it faces from the body's middle; the front photograph, which shows the chest or the face where the
    piece's box lies, never paints it."""
    return {name: person.shots[name] for name in ('rear', 'side', 'left')}


def add_box(person, spec):
    """The pack as a solid on his back, fixed to the chest, painted only from the pack's own boxes."""
    top, bottom = person.z(spec['top']), person.z(spec['bottom'])
    centre = np.array((spec['across'], (spec['front'] + spec['back']) / 2, 0.))
    verts, faces, uvs, size = box_solid('pack', centre, spec['half'], (spec['back'] - spec['front']) / 2, top, bottom)
    obj = B['make_object']('pack', verts, faces, {'chest': np.ones(len(verts))}, uvs)
    boxes = {name: B['fit_box'](person.shots[name], verts, box) for name, box in spec['photo'].items()}
    person.parts.append({'name': 'pack', 'object': obj, 'size': size, 'rings': True, 'carry': boxes, 'side': '',
                         'shots': behind(person)})
    print(f'  pack: {len(faces) * 2} triangles')


def add_roll(person, spec):
    """A bedroll lying across, a rounded cylinder closed at both ends, fixed to the chest. With `upright`, it stands
    on end beside the pack instead: `across` is then its middle's place across, `row` its middle row, `half` its half
    length up and down, and `size` its half width across and half depth."""
    z = person.z(spec['row'])
    a, b = spec['size']
    half = spec['half']
    stations = [(-half, .55), (-half + .006, .85), (-half + .02, 1.), *[(x, 1.) for x in np.linspace(-half + .06, half - .06, 4)],
                (half - .02, 1.), (half - .006, .85), (half, .55)]
    if spec.get('upright'):
        rings = np.array([B['section'](np.array((spec['across'], spec['depth'], z + t)), np.array((1., 0, 0)), B['Y'],
                                       a * s, b * s, 12, 2.) for t, s in stations])
    else:
        rings = np.array([B['section'](np.array((spec['across'] + x, spec['depth'], z)), B['Y'], np.array((0., 0, 1.)),
                                       a * s, b * s, 12, 2.) for x, s in stations])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    obj = B['make_object']('roll', verts, faces, {'chest': np.ones(len(verts))}, uvs)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    boxes = {name: B['fit_box'](person.shots[name], verts, box) for name, box in spec['photo'].items()}
    person.parts.append({'name': 'roll', 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True,
                         'carry': boxes, 'side': '', 'shots': behind(person)})
    print(f'  roll: {len(faces) * 2} triangles')


def add_pieces(person, pieces):
    """Small solids cut from the photographs and fixed to one joint, such as a headscarf's knot and its tails: each a
    rounded upright box, painted only from its own boxes on the body photographs."""
    for piece in pieces:
        top, bottom = person.z(piece['rows'][0]), person.z(piece['rows'][1])
        centre = np.array((piece['centre'][0], piece['centre'][1], 0.))
        verts, faces, uvs, size = box_solid(piece['name'], centre, *piece['half'], top, bottom,
                                            around=piece.get('around', 10), power=2.6)
        obj = B['make_object'](piece['name'], verts, faces, {piece['joint']: np.ones(len(verts))}, uvs)
        if piece.get('head_photos'):
            head_piece(person, piece, obj, size)
        else:
            boxes = {name: B['fit_box'](person.shots[name], verts, box) for name, box in piece['photo'].items()}
            person.parts.append({'name': piece['name'], 'object': obj, 'size': size, 'rings': True, 'carry': boxes,
                                 'side': '', 'shots': behind(person)})
        print(f'  {piece["name"]}: {len(faces) * 2} triangles')


def head_piece(person, piece, obj, size):
    """A piece of one head only, such as Hesp's loose locks beside her jaw: cut from the first head's photographs
    (its boxes are on the front and profile head photographs) and painted from them by the way it faces. A copy is
    painted for the second face from that face's photographs in the same place, the boxes carried over by the fit of
    the second head (`fit_second`), so the second face shows whatever its own photograph has there."""
    first = next(p for p in person.parts if p['name'] == 'head')['shots']
    second = next(p for p in person.parts if p['name'] == 'head-second')['shots']
    close = fit_second(SPEC)
    verts = np.array([v.co[:] for v in obj.data.vertices])
    for shots, suffix in ((first, ''), (second, '-second')):
        boxes = {}
        for name in ('front', 'side', 'left'):
            left, top, right, bottom = piece['photo']['front' if name == 'front' else 'side']
            if suffix:
                key = 'front' if name == 'front' else 'side'
                centre, crown, chin = SPEC['head']['close'][key]
                centre2, crown2, chin2 = close[key]
                ratio = (chin2 - crown2) / (chin - crown)
                left, right = (centre2 + (c - centre) * ratio for c in (left, right))
                top, bottom = (crown2 + (r - crown) * ratio for r in (top, bottom))
            boxes[name] = B['fit_box'](shots[name], verts, (left, top, right, bottom))
        target = obj
        if suffix:
            target = obj.copy()
            target.data = obj.data.copy()
            target.name = piece['name'] + suffix
            bpy.context.scene.collection.objects.link(target)
        person.parts.append({'name': piece['name'] + suffix, 'object': target, 'size': size, 'rings': True,
                             'carry': boxes, 'side': '', 'shots': {n: shots[n] for n in ('front', 'side', 'left')}})


def drape_over_knees(person, spec):
    """A long garment walks as Moss's coat sits: from above the knee to near the hem, a growing share of its weight on
    each thigh goes to the shin below it, so the skirt swings with the shins instead of standing out from the thighs,
    and round the skirt that share rises and falls (`folds`), so it hangs in broad folds. Its sides go with the thighs
    as its front does; only its back, behind the hips, stays with the pelvis. Moss's own steps, on the garment named."""
    (knee_row, hem_row), share = spec['knee_drape']['rows'], spec['knee_drape']['share']
    shell = next(s for s in spec['shells'] if s['name'] == spec['garment'])
    obj = next(part['object'] for part in person.parts if part['name'] == spec['garment'])
    mesh = obj.data
    z = np.array([v.co[2] for v in mesh.vertices])
    y = np.array([v.co[1] for v in mesh.vertices])
    at_hem = B['smooth'](person.z(knee_row), person.z(hem_row), z)
    groups = {g.name: g for g in obj.vertex_groups}
    ahead, behind = shell['follow']
    depth = y - y.mean()
    old = ahead + (behind - ahead) * B['smooth'](-.07, .07, depth)
    new = ahead + (behind - ahead) * B['smooth'](.03, .10, depth)
    pelvis = groups['pelvis']
    for vertex in mesh.vertices:
        legs = [(g, name) for g in vertex.groups for name in ('thigh.L', 'thigh.R')
                if obj.vertex_groups[g.group].name == name]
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
    print(f"  {spec['garment']} over the knees: {moved} weights shared with the shins below row {knee_row}")


def part_cells(person, image):
    """Each part's place in the picture, as rows and columns of the image's pixels (bottom row first)."""
    size = image.size[0]
    cells = {}
    for part in person.parts:
        layer = part['object'].data.uv_layers[0].data
        uv = np.empty(len(layer) * 2)
        layer.foreach_get('uv', uv)
        uv = uv.reshape(-1, 2)
        lo, hi = np.floor(uv.min(axis=0) * size).astype(int) - 4, np.ceil(uv.max(axis=0) * size).astype(int) + 4
        cells[part['name']] = (max(lo[1], 0), min(hi[1], size), max(lo[0], 0), min(hi[0], size))
    return cells


def tone_cells(person, image, tones):
    """The named parts' pictures multiplied by a colour: a cloth brought nearer the photograph's own as the game
    lights it (warmer, dustier), never brighter than the photograph."""
    size = image.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    for name, (r0, r1, c0, c1) in part_cells(person, image).items():
        if name in tones:
            pixels[r0:r1, c0:c1, :3] = np.clip(pixels[r0:r1, c0:c1, :3] * np.array(tones[name], np.float32), 0, 1)
    image.pixels.foreach_set(pixels.ravel())
    image.pack()


def pale_tones(person, image, tones):
    """Like `tone_cells`, but only on a part's pale pixels: each named part's picture multiplied by a colour wherever it
    is lighter than the lightness given (fully from 20 above it), so a pale shawl on a dark smock is toned alone."""
    size = image.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    for name, (r0, r1, c0, c1) in part_cells(person, image).items():
        if name in tones:
            colour, lightness = tones[name]
            cell = pixels[r0:r1, c0:c1, :3]
            weight = np.clip((cell.mean(axis=2) * 255 - lightness) / 20, 0, 1)[..., None]
            toned = np.clip(cell * np.array(colour, np.float32), 0, 1)
            pixels[r0:r1, c0:c1, :3] = cell * (1 - weight) + toned * weight
    image.pixels.foreach_set(pixels.ravel())
    image.pack()


def collar_cloth(person, image, spec):
    """The garment's top edge in the shirt collar's colour where it was painted as skin: every picture point of the
    garment within `drop` metres below its top and more than `middle` metres from the front's middle, painted redder
    than blue by more than `skin`, takes the mean colour of the `photo` box on the front body photograph, scaled by
    its own lightness against the skin's mean, so the cloth keeps its light and dark."""
    size = image.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    part = next(p for p in person.parts if p['name'] == SPEC['garment'])
    positions, _, uv = B['triangles'](part['object'])
    values, hit = B['raster'](uv * size, positions, (size, size))
    points = values[hit].astype(float)
    top = points[:, 2].max()
    rows, cols = np.nonzero(hit)
    old = pixels[rows, cols, :3]
    smooth = B['smooth']
    front = points[:, 1] < person.joints['chest'][1]
    away = np.where(front, smooth(spec['middle'], spec['middle'] + .01, np.abs(points[:, 0])), 1.)
    weight = smooth(top - spec['drop'], top - spec['drop'] + .008, points[:, 2]) * away
    weight *= np.clip(((old[:, 0] - old[:, 2]) * 255 - spec['skin']) / 10, 0, 1)
    left, upper, right, lower = spec['photo']
    shirt = person.shots['front'].rgb[upper:lower, left:right].reshape(-1, 3).mean(axis=0) / 255
    light = old.mean(axis=1)
    skin_light = light[weight > .5].mean() if (weight > .5).any() else 1.
    new = np.clip(shirt[None, :] * (light / max(skin_light, 1e-6))[:, None], 0, 1)
    pixels[rows, cols, :3] = old * (1 - weight[:, None]) + new * weight[:, None]
    print(f"  {SPEC['garment']}: {int((weight > .5).sum())} picture points of its top edge take the shirt collar's colour")
    image.pixels.foreach_set(pixels.ravel())
    image.pack()


def second_neck(person, image, above=.005, depth=(.02, .05), skin=20):
    """The second face's neck in the second face's own skin. The second face's copy of the head is painted from the
    `alt-head` photographs at the front and the sides, but the back of its neck, facing the body's rear photograph,
    took the first person's neck, a lighter or darker tan than the second face. Below the chin (and `above` metres
    over it), every point of the copy in front of `depth` behind the head's middle (fading out across it) takes the
    second face's front photograph where that photograph shows skin (redder than blue by more than `skin`)."""
    size = image.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    smooth = B['smooth']
    chin = person.z(SPEC['head']['chin'])
    middle = person.joints['head'][1]
    part = next(p for p in person.parts if p['name'] == 'head-second')
    front = part['shots']['front']
    positions, _, uv = B['triangles'](part['object'])
    values, hit = B['raster'](uv * size, positions, (size, size))
    points = values[hit].astype(float)
    col, row = front.px(points)
    colour = front.sample(col, row)
    weight = (1 - smooth(chin + above - .01, chin + above, points[:, 2])) * \
        (1 - smooth(middle + depth[0], middle + depth[1], points[:, 1]))
    weight *= np.clip((colour[:, 0] - colour[:, 2] - skin) / 10, 0, 1)
    rows, cols = np.nonzero(hit)
    old = pixels[rows, cols, :3]
    pixels[rows, cols, :3] = old * (1 - weight[:, None]) + np.clip(colour / 255, 0, 1) * weight[:, None]
    print(f"  head-second: {int((weight > .5).sum())} picture points of the neck take the second face's own skin")
    image.pixels.foreach_set(pixels.ravel())
    image.pack()


def frame_face(person, image, frame):
    """Each face's sides as its own front photograph shows them. From the front, the head's outline beside the cheeks
    is her curls and the scarf's wrap; the profile photograph shows the cheek and the ear at that depth, so the sides
    were painted as skin and the scarf read as a cap sitting high. Every point of the head (and of the second face's
    copy, from its own photographs) that faces sideways and lies in front of the ears takes the front photograph's
    colour wherever that photograph shows hair or cloth there and the profile painted skin. The scarf's cloth (as grey as it is red) is
    then toned by `scarf_tone`, so the game's daylight does not turn its purple cast navy."""
    size = image.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)
    smooth = B['smooth']
    chin = person.z(SPEC['head']['chin'])
    for part in person.parts:
        if part['name'] not in ('head', 'head-second'):
            continue
        front = part['shots']['front']
        positions, _, uv = B['triangles'](part['object'])
        xy = uv * size
        values, hit = B['raster'](xy, positions, (size, size))
        points = values[hit].astype(float)
        col, row = front.px(points)
        colour = front.sample(col, row)
        warmth = colour[:, 0] - colour[:, 2]
        radial = points[:, :2] - np.array([0., .005])
        radial /= np.maximum(np.linalg.norm(radial, axis=1), 1e-9)[:, None]
        weight = smooth(*frame['side'], np.abs(radial[:, 0])) * (1 - smooth(*frame['depth'], points[:, 1]))
        weight *= np.clip((frame['skin'] - warmth) / 10, 0, 1) * front.solid(col, row)
        rows, cols = np.nonzero(hit)
        old = pixels[rows, cols, :3]
        # Only where the profile painted skin: its own hair and cloth keep their texture, which the front photograph
        # would draw out in streaks across the side. Fading out above the jaw, where her curls end in the photograph.
        weight *= np.clip(((old[:, 0] - old[:, 2]) * 255 - frame['skin'] + 8) / 10, 0, 1)
        weight *= smooth(chin + frame['jaw'][0], chin + frame['jaw'][1], points[:, 2])
        new = old * (1 - weight[:, None]) + np.clip(colour / 255, 0, 1) * weight[:, None]
        light = new.mean(axis=1) * 255
        now_warm = (new[:, 0] - new[:, 2]) * 255
        cloth = (np.abs(now_warm) < frame['skin'] - 10) & (light > 55)
        new[cloth] = np.clip(new[cloth] * np.array(frame['scarf_tone']), 0, 1)
        pixels[rows, cols, :3] = new
        print(f"  {part['name']}: {int((weight > .5).sum())} picture points take the front photograph's sides, "
              f'{int(cloth.sum())} toned as the scarf')
    image.pixels.foreach_set(pixels.ravel())
    image.pack()


def add_brim(person, spec, shots):
    """A hat's brim as a thin ring round the carved crown: its inner edge where the crown's band ends, its outer edge
    as wide and deep as the head photographs show it, each edge's height read at the front, the sides and the back
    (a brim that droops at the sides and the back). It goes with the head and is painted from the head photographs."""
    settings = spec['brim']
    front = shots['front']
    height = lambda row: (front.ground - row) * front.scale
    around = settings['around']
    angle = 2 * math.pi * np.arange(around) / around
    middle = person.joints['head'][1]

    def edge(sizes, rows):
        ax, ay, behind = sizes
        at_front, at_side, at_back = rows
        a_ = (at_front + at_back) / 2 * .5 + at_side * .5
        c_ = (at_front + at_back) / 2 - a_
        b_ = (at_front - at_back) / 2
        # Angle 0 at the front (-y); the row is A + B cos + C cos 2.
        row = a_ + b_ * np.cos(angle) + c_ * np.cos(2 * angle)
        return np.stack([ax * np.sin(angle), middle + behind - ay * np.cos(angle), height(row)], axis=1)
    inner, outer = edge(settings['inner'], settings['inner_rows']), edge(settings['outer'], settings['outer_rows'])
    thick = np.array((0, 0, settings['thick']))
    rings = np.array([inner + thick, (inner * .45 + outer * .55) + thick, outer + thick * .5, outer - thick * .5,
                      (inner * .45 + outer * .55) - thick, inner - thick])
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = B['tube'](rings, 1 - travel / travel[-1])
    obj = B['make_object']('brim', verts, faces, {'head': np.ones(len(verts))}, uvs)
    size = B['wrap'](obj, np.array([0., middle, 0.]), np.array([0., 0., 1.]), np.array([1., 0., 0.]), np.array([0., -1., 0.]), 1.1)
    person.parts.append({'name': 'brim', 'object': obj, 'size': size, 'density': 1.2, 'span': 1.1, 'shots': shots})
    print(f'  brim: {len(faces) * 2} triangles')


def add_second_face(person, spec):
    """A copy of the carved head, painted from the second head's photographs into its own cell of the picture."""
    head = next(part for part in person.parts if part['name'] == 'head')
    close = fit_second(spec)
    alt_spec = {**spec, 'photos': spec['alt_photos'], 'head': {**spec['head'], 'close': close}}

    class Second:
        pass
    second = Second()
    second.spec, second.z, second.shots = alt_spec, person.z, person.shots
    shots = B['head_builder'].head_shots(second, head_shot, root)
    copy = head['object'].copy()
    copy.data = head['object'].data.copy()
    copy.name = 'head-second'
    bpy.context.scene.collection.objects.link(copy)
    person.parts.append({**head, 'name': 'head-second', 'object': copy, 'shots': shots})


def second_uvs(person, caps):
    """Every part keeps a second set of picture positions: the head's lead to the second face's cell, every other
    part's are its first. A piece of one head only (`head_piece`) leads, like the head, to its own copy painted for the
    second face. The second face's copies are then put away."""
    seconds = {part['name'][:-len('-second')]: part for part in person.parts if part['name'].endswith('-second')}
    for second in seconds.values():
        person.parts.remove(second)
    for part in [*(p['object'] for p in person.parts), caps]:
        layer = part.data.uv_layers.new(name='second')
        source = (seconds[part.name]['object'] if part.name in seconds else part).data.uv_layers[0].data
        coords = np.empty(len(source) * 2)
        source.foreach_get('uv', coords)
        layer.data.foreach_set('uv', coords)
    for second in seconds.values():
        bpy.data.objects.remove(second['object'])


def mark_garment(person, caps, name, edges=None):
    """`_garment`: 1 on every point of the outer garment, 0 elsewhere. With `edges`, read on the front photograph,
    the shell's points where the photograph shows the shirt and not the garment are left unmarked, so the second shade
    colours the garment alone: above its top edge (the collar), inside its neck opening at the front (its lowest row
    and half width), inside its front opening below the belt (its top row and half width), and inside a V at the
    front (`v`: its half width at each row given, narrowing to the last)."""
    for part in [*(p['object'] for p in person.parts), caps]:
        mesh = part.data
        values = np.full(len(mesh.vertices), 1. if part.name == name else 0.)
        if part.name == name and edges:
            co = np.empty(len(mesh.vertices) * 3)
            mesh.vertices.foreach_get('co', co)
            x, y, z = co.reshape(-1, 3).T
            front = y < person.joints['chest'][1]
            shirt = z > person.z(edges['top'])
            if 'neck' in edges:
                neck_row, neck_half = edges['neck']
                shirt |= front & (z > person.z(neck_row)) & (np.abs(x) < neck_half)
            if 'opening' in edges:
                opening_row, opening_half = edges['opening']
                shirt |= front & (z < person.z(opening_row)) & (np.abs(x) < opening_half)
            if 'v' in edges:
                heights = np.array([person.z(row) for row, _ in edges['v']])
                halves = np.array([half for _, half in edges['v']])
                half = np.interp(z, heights[::-1], halves[::-1], left=-1., right=-1.)
                shirt |= front & (np.abs(x) < half)
            values[shirt] = 0.
            print(f'  {name}: {int(values.sum())} of {len(values)} points marked as the garment')
        attribute = mesh.attributes.new('_garment', 'FLOAT', 'POINT')
        attribute.data.foreach_set('value', values)


def light_caps(person, caps, spec):
    """The collar's inner cap in the garment's own cloth; each cuff's turned-in cloth in its sleeve's, its middle dark."""
    mesh = caps.data
    layer = mesh.uv_layers[0].data
    collar = person.z(spec['collar'])

    def uv_of(name):
        part = next(p['object'].data for p in person.parts if p['name'] == name)
        co = np.empty(len(part.vertices) * 3)
        part.vertices.foreach_get('co', co)
        uv = np.zeros((len(part.vertices), 2))
        for loop in part.loops:
            uv[loop.vertex_index] = part.uv_layers[0].data[loop.index].uv
        return co.reshape(-1, 3), uv
    garment_co, garment_uv = uv_of(spec['garment'])
    joints = person.joints
    for polygon in mesh.polygons:
        centre = np.mean([mesh.vertices[i].co[:] for i in polygon.vertices], axis=0)
        if centre[2] > collar - .06:
            for index, vertex in zip(polygon.loop_indices, polygon.vertices):
                point = np.array(mesh.vertices[vertex].co[:])
                layer[index].uv = garment_uv[int(np.argmin(np.linalg.norm(garment_co - point, axis=1)))]
            continue
        for side in 'LR':
            # The cuff's ring of turned-in cloth takes the colour of the sleeve's point nearest each quad's middle; the
            # middle (the triangles about the centre) keeps the dark patch the painting gave every cap. One place a quad
            # (round 2): a quad whose corners took their own nearest points could span the sleeve's seam, from one end
            # of its picture to the other, and showed a pale chip of whatever lay between.
            if np.linalg.norm(centre - joints['wrist' + side]) < .07 and polygon.loop_total == 4:
                sleeve_co, sleeve_uv = uv_of('sleeve' + side)
                uv = sleeve_uv[int(np.argmin(np.linalg.norm(sleeve_co - centre, axis=1)))]
                for index in polygon.loop_indices:
                    layer[index].uv = uv


def turn_open_shape(person):
    """`fit_rest_pose` lowers each arm by turning its points about the shoulder; the open hand's moves turn with it."""
    for part in person.parts:
        if part['name'] not in ('handL', 'handR') or 'open' not in part['object'].data.attributes:
            continue
        sign = -1 if part['side'] == 'L' else 1
        turn = np.array(Matrix.Rotation(math.radians(person.spec.get('rest_angle', 2)) * sign, 3, 'Y'))
        layer = part['object'].data.attributes['open']
        moves = np.empty(len(layer.data) * 3)
        layer.data.foreach_get('vector', moves)
        layer.data.foreach_set('vector', (moves.reshape(-1, 3) @ turn.T).ravel())


def open_shape(body):
    """The open hand as the body's shape keys `openL` and `openR`, one for each hand (a wave opens the waving hand
    alone), from each point's move (zero away from the hands)."""
    mesh = body.data
    moves = np.empty(len(mesh.vertices) * 3)
    mesh.attributes['open'].data.foreach_get('vector', moves)
    mesh.attributes.remove(mesh.attributes['open'])
    moves = moves.reshape(-1, 3)
    groups = {group.index: group.name for group in body.vertex_groups}
    side = np.array([max(((g.weight, groups[g.group][-1]) for g in v.groups if groups[g.group][:-1] in ('hand.', 'forearm.')),
                         default=(0, ''))[1] for v in mesh.vertices])
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    body.shape_key_add(name='Basis', from_mix=False)
    for s in 'LR':
        mine = moves * (side == s)[:, None]
        body.shape_key_add(name='open' + s, from_mix=False).data.foreach_set('co', co + mine.ravel())
        moved = np.linalg.norm(mine, axis=1)
        print(f'{body.name}: open hand shape {s} moves {int((moved > 1e-5).sum())} points, at most {moved.max():.3f} m')


def far_level(body, rig, spec):
    """The far level: the near body's copy, its triangles collapsed to the far budget; its garment mark read again from
    the nearest point of the near body."""
    far = body.copy()
    far.data = body.data.copy()
    far.modifiers.clear()
    bpy.context.scene.collection.objects.link(far)
    count = len(body.data.loop_triangles)
    decimate = far.modifiers.new('fewer', 'DECIMATE')
    decimate.ratio = spec['far_triangles'] / count * .97
    bpy.context.view_layer.objects.active = far
    bpy.ops.object.modifier_apply(modifier='fewer')
    near = body.data
    tree = kdtree.KDTree(len(near.vertices))
    for v in near.vertices:
        tree.insert(v.co, v.index)
    tree.balance()
    marks = np.empty(len(near.vertices))
    near.attributes['_garment'].data.foreach_get('value', marks)
    if '_garment' not in far.data.attributes:
        far.data.attributes.new('_garment', 'FLOAT', 'POINT')
    values = np.array([marks[tree.find(v.co)[1]] for v in far.data.vertices])
    far.data.attributes['_garment'].data.foreach_set('value', values)
    far.name = far.data.name = body.name + '-far'
    far['lod'] = 'far'
    far.parent = rig
    far.modifiers.new('joints', 'ARMATURE').object = rig
    far.data.calc_loop_triangles()
    return far


def build(key, spec):
    SPEC.clear()
    SPEC.update(spec)
    print(f'{key}: dressed from {spec["photos"]}, second face from {spec["alt_photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    base = B['Base'](spec['base'])
    spec['hands']['scale'] = hand_scale(base, spec['hand_length'])
    face = [None]

    def head_shot_kept(*arguments):
        shot = head_shot(*arguments)
        if Path(arguments[1]).name == Path(spec['photos'].format('head-front')).name:
            face[0] = shot
        return shot
    set_crowns(spec)
    B['head_builder'].add(person, head_shot_kept, B['make_object'], B['wrap'], root)
    close_neck(person, spec)
    if spec.get('narrow_face'):
        narrow_face(person, spec['narrow_face'])
    head = next(part for part in person.parts if part['name'] == 'head')
    if spec.get('brim'):
        add_brim(person, spec, head['shots'])
    add_second_face(person, spec)
    hand_skin(person, spec, face[0])
    add_posed_hands(person, base)
    for shell in spec['shells']:
        kept = outline(person, spec['outline']) if shell['name'] == spec['garment'] else {}
        for side in ('LR' if shell.get('sides') else ('',)):
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
        for name, mask in kept.items():
            person.shots[name].mask = mask
    if spec.get('knee_drape'):
        drape_over_knees(person, spec)
    if spec.get('pack'):
        add_box(person, spec['pack'])
    if spec.get('roll'):
        add_roll(person, spec['roll'])
    if spec.get('pieces'):
        add_pieces(person, spec['pieces'])
    image, caps = B['paint'](person)
    if spec.get('tones'):
        tone_cells(person, image, spec['tones'])
    if spec.get('pale_tones'):
        pale_tones(person, image, spec['pale_tones'])
    if spec.get('collar_cloth'):
        collar_cloth(person, image, spec['collar_cloth'])
    if spec.get('frame'):
        frame_face(person, image, spec['frame'])
    second_neck(person, image)
    light_caps(person, caps, spec)
    second_uvs(person, caps)
    mark_garment(person, caps, spec['garment'], spec.get('garment_edges'))
    B['fit_rest_pose'](person, caps)
    turn_open_shape(person)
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
    for name, parent, head_joint, tail in B['STORY_RIG']:
        bone = rig_data.edit_bones.new(name)
        bone.head, bone.tail = Vector(person.joints[head_joint]), Vector(person.joints[tail])
        if parent:
            bone.parent = rig_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig_data.bones]
    assert not missing, f'weights for joints the game does not have: {missing}'
    body.parent = rig
    body.modifiers.new('joints', 'ARMATURE').object = rig
    body.data.calc_loop_triangles()
    count = len(body.data.loop_triangles)
    far = far_level(body, rig, spec)
    far_count = len(far.data.loop_triangles)
    if 'open' in far.data.attributes:
        far.data.attributes.remove(far.data.attributes['open'])
    open_shape(body)

    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, far, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    # The open hand shapes (round 3) add about 25 KB; where the file then passes its limit, the picture is written at a
    # lower JPEG quality, two steps at a time and never below 50 (the Director, 12 December: a slightly smaller picture
    # is fine). The quality used is printed.
    quality = spec['quality']
    while True:
        bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                                  export_animations=False, export_image_format='JPEG', export_image_quality=quality,
                                  export_extras=True, export_attributes=True)
        size = target.stat().st_size
        if size <= spec['max_bytes'] or quality <= 50:
            break
        quality -= 2
    print(f'{key}: {count} triangles near (limit {spec["max_triangles"]}), {far_count} far (limit '
          f'{spec["far_triangles"]}), {size} bytes (limit {spec["max_bytes"]}), picture quality {quality} (set '
          f'{spec["quality"]}), {target}')
    assert count <= spec['max_triangles'] and far_count <= spec['far_triangles'] and size <= spec['max_bytes'], \
        'over the character budget'


for key, spec in BODIES.items():
    if not args.only or args.only == key:
        build(key, spec)
