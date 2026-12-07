"""Wim, six, dressed from her photographs on a jointed body (PEOPLE-REBUILD-NIGHT-2).

Her clothes are shells measured from `tools/blender/references/night-2/wim-*.jpg` by the story builder
(`people-story.py`, loaded here as a library): the mustard work jacket to the knee with its two turned cuffs, the
dark wool leggings and the oversized lace-up boots. Her head, the knitted hat with ear flaps and the hair under it
are carved from the two head photographs (`people-head.py`). The base body gives her hands, made a child's size.
Her joints are read off the front photograph; they agree with the six-year-old's row of the child's table
(`child_proportions.py`). As the crew's bodies are, the dressed body is made into three closed parts (trunk and each
arm) at two distances, each drawn in one draw, the far one named `-far` so the game draws only the near one.

Her two new movements are kept in the file as clips, written in the game's own way of turning a story person's
joints (`poseBone` in src/world/story-people-view.js: angles about the standing figure's own axes, the child joint
turned first and carried by its parent): `led-by-hand` (walking, her hand raised into an adult's at her right) and
`point` (one arm up and out ahead). Rest, turn, walk and talk are the game's own and need nothing in the file.

The same file builds plain bodies from the child's table for scale and checks: `base-woman` (a plain grown woman on
the same base, beside whom the camera stand shows Wim) and, when named, `wim-plain` (Wim's accepted plain body,
written outside the game's folders).

blender -b --factory-startup -t 2 --python tools/blender/people-wim.py -- --root . [--only wim] [--render DIR]
"""
import argparse
import json
import math
import os
import runpy
import sys
import time
from pathlib import Path

H = 1.16 / 950   # metres for each pixel of her body photographs (950 pixels from crown to sole)
WIM = {
    'out': 'wim.glb', 'base': 'Female', 'height': 1.16,
    'photos': 'night-2/wim-{}.jpg', 'side_file': 'left', 'blue': True, 'rest_angle': 16,
    # View: centre column, ground row, crown row.
    'views': {'front': (508, 1464, 514), 'rear': (512, 1464, 514), 'side': (541, 1464, 514)},
    # Joints: column and row on the front photograph, then metres behind the profile's centre line.
    # L is the side at the left of the front photograph, the game's L (x below zero). The shoulder is the middle of
    # the sleeve where it meets the jacket; the wrist is where the hand leaves the turned cuff.
    'joints': {
        'pelvis': (508, 970, 0.), 'chest': (508, 800, 0.),
        'shoulderL': (420, 770, 0.), 'shoulderR': (596, 770, 0.),
        'elbowL': (328, 870, .01), 'elbowR': (688, 870, .01),
        'wristL': (256, 948, -.005), 'wristR': (760, 948, -.005),
        'tipL': (226, 1022, -.02), 'tipR': (790, 1022, -.02),
        'hipL': (452, 1005, 0.), 'hipR': (564, 1005, 0.),
        'kneeL': (441, 1205, -.005), 'kneeR': (563, 1205, -.005),
        'ankleL': (428, 1420, -.01), 'ankleR': (576, 1420, -.01),
    },
    # The chin's row and the row the neck runs down to inside the collar, on the front photograph; then each head
    # photograph's centre column, crown row and chin row.
    'head': {'chin': 685, 'neck_to': 726, 'close': {'front': (521, 277, 1075), 'side': (529, 259, 1040)},
             # How much more picture detail her head takes than her clothes.
             'density': 1.6},
    # How her head is carved (see carve_head): the cells' size in metres, the smoothing passes over their surface, her
    # neck's half width below her chin, and where her hat's ear flaps hang: out beyond her hair on the front head
    # photograph, between their back and front edges on the side head photograph (metres forward of the middle), and
    # from their tips to the hat's band (metres above her soles).
    'carve': {'step': .002, 'smooth': 8, 'neck_half': .037, 'flap_zone': (.064, -.085, -.010, .936, 1.06),
              # Seen from the front, her cheeks are flattened as the head builder flattens them down to this height
              # and not below it, fading out over the band between these two heights (metres above her soles):
              # below her mouth her jaw and chin are rounded, as the oval alone rounds them.
              'cheek_plane_from': (.955, .988),
              # The hat's band at the back is a roll: below the plate's top, and below the band's bottom edge at the
              # back (a height above her soles, from the back photograph), its underside curls in on a quarter circle
              # this wide (metres), behind her face, so it sits against her hair with no shelf; and each level of it
              # is rounded at its corners, as a curve of this power.
              'band_roll': .018, 'band_bottom': .995, 'band_round': 2.5,
              # Each flap is a plate of knitted wool this thick (metres), up to this height; above it the hat's band.
              # Its edges are found where both head photographs show knit: pixels less than this much redder than
              # blue, and darker than this (0 to 255 a channel). Hair is redder and skin brighter.
              # Its tip is rounded over this share of its width.
              'plate': {'thickness': .014, 'top': 1.035, 'knit': (30, 120), 'tip_round': .5,
                        # The hat above this height and the flaps take this share of her face's picture detail.
                        'hat_from': 1.075, 'knit_picture': .6},
              # Her face: from this height to this one, and forward of this (metres).
              'face_front': (.93, 1.07, .015),
              # In that stretch, the faces turned less than this from straight ahead (degrees) are drawn as one
              # piece of her head's picture.
              'face_piece': 75, 'face_fold': .972,
              # See carve_head: the side outline is restored down the middle of her face after smoothing.
              'profile_true': (.955, 1.07, .012, .004),
              # The rest of her head is wrapped by direction round this point (metres), as on a ball this wide.
              'wrap_centre': (0., .003, 1.03), 'wrap_radius': .09},
    # Her head is thinned to this many triangles near and far before its picture is painted, and keeps them.
    'head_triangles': (2700, 380),
    # When her head is painted, how much the way its surface faces counts beside its direction from the head's middle.
    'head_facing': 2.,
    # How her head's picture blends its photographs (see repaint_head): the passes that smooth the way its surface
    # faces before the photographs are weighed; how far a photograph's outline is softened (pixels); a point is seen
    # well by a photograph that it faces within this angle (degrees); the side photograph's colours are matched to
    # the front's where both photographs face a point at least this well; where, on the front head photograph, the
    # knitted collar is (left, top, right, bottom: its knit pixels are those less than this much redder than blue,
    # more than 8, and darker than this, 0 to 255 a channel). Her throat is shaded as repaint_head says (half its
    # width in metres; its share of the photograph's brightness at her jaw, over what height below it that lightens,
    # and the share just above the knit).
    'head_paint': {'normal_passes': 6, 'soft_outline': 6, 'seen': 65, 'both_see': .55,
                   'knit': (420, 1120, 640, 1320), 'knit_colour': (50, 115), 'knit_shade': (.7, 1.3),
                   'throat': {'half': .04, 'at_jaw': .8, 'soften': .02, 'at_knit': .88,
                                 'under_x': .02, 'under_drop': .018}},
    # Carved from the two outlines alone, her head would be solid out to the flaps in front of them too, and that false
    # wall beside her jaw takes the colour of her cheek from the side photograph. In front of the flaps her head is
    # kept to her neck (half its width, and how far forward her throat comes, in metres) or to the skin of her face on the
    # front head photograph, widening smoothly to her temples under the hat: half its width at each height above her
    # soles. Out to the hair over her cheeks, it would leave a ledge at her mouth that takes a streak of picture. Below her chin, her throat
    # comes no further forward than the side head photograph shows it (metres forward of the middle at each height).
    # Below her jaw (see 'jaw_front') her face's width is not kept to this table, so her jaw's underside can turn in to
    # her neck.
    'flaps': {'forward_of': -.025, 'slope': .03, 'slope_from': .985, 'neck': (.037, .036),
              'half_width': ((.971, .038), (.981, .043),
                             (.992, .047), (1.0, .05), (1.013, .053), (1.03, .061), (1.045, .068), (1.06, .072),
                             (1.061, 1.)),
              'throat': ((.90, .037), (.944, .037), (.950, .2)),
              # Behind her face, up to the top of the flaps, half her head's width at each height: her neck and
              # hair below her ears, then her ears.
              'behind': ((.90, .046), (.985, .048), (.995, .062), (1.04, .068), (1.06, .075), (1.061, 1.)),
              # Her jaw, seen from the side, runs up from her chin to below her ear (metres forward, height). Under
              # her jaw nothing in front of the flaps is kept below that line, except at her chin: the line rises
              # to it smoothly between these distances out from the middle.
              'jaw': {'beside': (.012, .045), 'line': ((-.01, .99), (.077, .947))}},
    # Her jaw's lower edge seen from the front, traced on the front head photograph where her lit skin meets the
    # shadow under her jaw, the flaps, hair and knit (both sides averaged): its height above her soles at each
    # distance out from the middle (metres). Her jaw's underside is the side photograph's line under her chin, raised
    # by this edge's rise at each distance out, and set back by 'set_back' times the square of that distance (her
    # face's front turns back towards her ears).
    'jaw_front': {'edge': ((0., .9516), (.006, .9527), (.010, .9526), (.014, .9538), (.018, .9564), (.022, .9595),
                           (.026, .9623), (.030, .9644), (.034, .9668), (.038, .9704), (.042, .9722)),
                  'set_back': 24.,
                  # Where the side photograph's line under her chin is read: from her throat's front to her chin's tip
                  # (metres forward of the middle), down from this height.
                  'under': (.036, .08, .955),
                  # The trace and the game's outline start below the lower lip within 12 mm of the middle (height).
                  'below_lip': .9665},
    # The knitted collar round her neck, as both head photographs show it standing up from the jacket: a wall this
    # thick (metres) round her neck, its top at each distance out from the middle in front of her neck (the knit's
    # two edges either side of the open V at her throat), at her neck's sides and at its back (heights above her
    # soles). The knit is carved with her head and painted from her head photographs. The front is the knit's top
    # edge traced on the front head photograph (both sides averaged), rising steeply beside her throat; at her neck's
    # sides it is the side photograph's line, about 1.5 cm under her jaw, so her throat shows between the two as on
    # the side photograph. Its top rolls down by 'roll' (metres) at its outside.
    'knit_collar': {'thickness': .012, 'centre': .006, 'roll': .008,
                    'front': ((0., .905), (.005, .913), (.008, .919), (.016, .920), (.021, .924), (.024, .926),
                              (.026, .931), (.029, .936), (.031, .942), (.034, .944), (.040, .940), (.050, .936)),
                    'side': .936, 'back': .935},
    # The jacket's collar is drawn in round the knit at its top, as a collar follows the neck: within this height
    # (metres) of its top edge, to an outline this wide and this deep (half each, metres, round the knit's middle) and
    # this round (2 an ellipse; the jacket's own outline is squarer).
    'jacket_collar': {'fade': .016, 'half': .060, 'deep': .054, 'power': 2.},
    # Her inner neck inside the collar: half its width, and how far forward its throat comes (metres), at its top as
    # her carved neck (see 'flaps' above) and at its foot inside the jacket wide enough to fill the collar. The head
    # builder's ring is a grown woman's.
    # It must fill the gaps beside the knit's V between her throat and the knit: set 4 mm or more further back at its
    # top, or narrowed to inside her neck above the V, it left them open, and the knit's inside showed through them
    # as pale and dark bars and a dark point. As it is, it comes through the front of her throat above the V as a
    # small dark speck (still open: the gaps need closing in the head's carving first).
    'inner_neck': {'top': (.036, .027), 'foot': (.054, .046)},
    # Her hand, wrist to fingertip on the front photograph: the base hand is scaled to it.
    'hand_length': math.dist((256, 948), (226, 1022)) * H,
    'hands': {'curl': 1.1, 'photo': {
        'front': {'L': (208, 932, 278, 1034), 'R': (738, 932, 808, 1034)},
        'rear': {'L': (770, 932, 836, 1034), 'R': (188, 932, 254, 1034)},
        'side': (542, 920, 592, 1020), 'left': (542, 920, 592, 1020)}},
    # In her profile the near arm comes forward of the jacket. The jacket's front edge there is drawn straight from
    # the chest to the skirt: (first row, its column), (last row, its column).
    'profile_front': ((822, 464), (994, 452)),
    # The near arm, its turned cuff and hand on the profile (left column, top row, right column, bottom row).
    'profile_near_arm': (520, 700, 618, 1026),
    'shells': [
        {'name': 'jacket', 'kind': 'column', 'rows': (704, 1192), 'around': 26, 'power': 2.4, 'limit': 'armpits',
         'outline_error': .004, 'collar': (.02, .016, .012), 'weights': 'trunk', 'vent': .07, 'follow': (1., 1.),
         'caps': {'top': (.78, .014)}, 'avoid': 'hands'},
        {'name': 'sleeve', 'kind': 'limb', 'sides': True, 'joints': ('shoulder', 'elbow', 'wrist'), 'extend': .006,
         'around': 14, 'depth': .95, 'weights': 'arm', 'caps': {'bottom': (.86, .01)}},
        {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (1000, 1458), 'guide': ('hip', 'knee', 'ankle'),
         'hold_above': 1212, 'around': 12, 'power': 2.3, 'depth': .96, 'weights': 'leg', 'sole': True,
         'outline_error': .004, 'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
    ],
    # Each part's picture is multiplied by this before export, so the game draws it as bright as its photograph.
    'shade': {'jacket': .85, 'sleeve': .85, 'leg': .9, 'head': .82, 'hand': .75, 'inner neck': .75},
    'atlas': 1024, 'quality': 86,
    # A picture pixel this much bluer than it is red and green (0 to 255 a channel) is the photographs' backdrop
    # blue (32, 88, 213) and is treated as missing; and where the jacket's collar beside the knit is in shadow on the
    # front head photograph (left, top, right, bottom): the inside of the jacket's collar takes that colour.
    'backdrop_reach': (10, 5), 'collar_shadow': ((300, 1075, 330, 1105), (722, 1075, 748, 1105)),
    # The crew's limits: triangles near and far (trunk below the head, each arm), and no file larger than Vesper's.
    'near_parts': (1650, 1050), 'far_parts': (680, 330), 'max_near': 6500, 'max_far': 1740, 'max_bytes': 1637976,
    # The cells of the closed trunk and arms (metres).
    'remesh': (.003, .0024),
    # Where her head's side outline is measured on the side head photograph: the rows of its front edge (brow to
    # chin), and the columns under her chin, searched down from a row.
    'profile': {'rows': (680, 1046), 'under': (255, 385, 1000)},
}
PLAIN = {
    # The plain grown woman, at Auntie Solder's height, beside whom the stand shows Wim.
    # Only the camera stand draws her, from the trial folder.
    'base-woman': {'out': 'base-woman.glb', 'base': 'Female', 'age': None, 'height': 1.70, 'triangles': 7200,
                   'folder': 'public/assets/models/wasteland/trial'},
    # Wim's accepted plain body on the six-year-old's row, for checking the table; never written under public/.
    'wim-plain': {'out': 'wim-plain.glb', 'base': 'Female', 'age': '6', 'height': 1.16, 'triangles': 7200,
                  'folder': 'art-build/people-night-2'},
}
GREY = (.12, .12, .117, 1)   # linear: a middle grey once the game's light is on it

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--only', default='')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland/people'
if args.paths_only:
    woman = PLAIN['base-woman']
    print(json.dumps({'blend': [], 'glb': [str(OUT / WIM['out']), str(root / woman['folder'] / woman['out'])]}))
    raise SystemExit(0)
sys.path.insert(0, str(root / 'tools/blender'))

# The story person's builder is the library. Given a name it does not hold, it defines everything and builds nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_wim_library')
sys.argv = own_arguments

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
import child_proportions as table
from crew_shell import activate, bake_lod, reduce, trim_islands

LIBRARY = Path(os.environ.get('DUEL_ART_LIBRARY', 'C:/Users/kyleb/dev/art-library'))
CACHE = root / 'art-build/people-night-2/_base'


# ---------------------------------------------------------------------------
# The two new movements, in the game's terms: (pitch, yaw, roll) about the standing figure's axes for each joint.
# Game R is the side at x above zero.

def walk_angles(phase):
    """The game's own walk (poseFigure in story-people-view.js), one moment of it."""
    stride = math.sin(phase)
    a = {'pelvis': (0, stride * .07, stride * .023), 'chest': (0, -.07 * stride, 0)}
    for side, sign in (('L', -1), ('R', 1)):
        swing = sign * stride
        lift = max(0., sign * math.cos(phase))
        a['thigh.' + side] = (-swing * .46, 0, 0)
        a['shin.' + side] = (lift * .47, 0, 0)
        a['foot.' + side] = (-lift * .19, 0, 0)
        a['upper_arm.' + side] = (swing * .31, 0, -sign * .055)
        a['forearm.' + side] = (-.09, 0, 0)
    return a


def led_by_hand(t):
    """Walking with her right-side hand up in an adult's, looking up at whoever leads her."""
    a = walk_angles(2 * math.pi * t)
    bob = .03 * math.sin(4 * math.pi * t)
    a['upper_arm.R'] = (-.30 + bob, 0, .80)
    a['forearm.R'] = (-.30, 0, 0)
    a['hand.R'] = (0, 0, -.25)
    a['chest'] = (0, a['chest'][1] * .5 + .05, -.03)
    a['neck'] = (-.06, .12, 0)
    a['head'] = (-.16, .14, .04)
    return a


def point(t):
    """She lifts one arm and points ahead and a little up, and looks where she points."""
    up = min(1., t / .25) if t < .25 else 1.
    up = up * up * (3 - 2 * up)
    hold = .02 * math.sin(2 * math.pi * t * 2) if t >= .25 else 0
    a = {'upper_arm.L': (0, 0, .055), 'upper_arm.R': (-1.62 * up + hold, 0, .10 * up - .055 * (1 - up)),
         'forearm.R': (-.05 * up - .09 * (1 - up), 0, 0), 'forearm.L': (-.09, 0, 0),
         'hand.R': (.10 * up, 0, 0), 'chest': (.03 * up, -.12 * up, 0), 'neck': (-.04 * up, .06 * up, 0),
         'head': (-.10 * up, .08 * up, 0), 'thigh.L': (-.03 * up, 0, 0), 'thigh.R': (.02 * up, 0, 0)}
    return a


CLIPS = {'led-by-hand': (led_by_hand, 1.16 * .86 / 1.08), 'point': (point, 2.0)}


def spin(pitch, yaw, roll):
    # Game X, Y, Z are Blender X, Z, -Y; three's Euler order YXZ.
    return Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(-roll, 4, 'Y')


def set_pose(rig, angles):
    for pb in rig.pose.bones:
        rest = pb.bone.matrix_local
        head = pb.bone.head_local
        turn = Matrix.Translation(head) @ spin(*angles.get(pb.name, (0, 0, 0))) @ Matrix.Translation(-head)
        pb.rotation_mode = 'QUATERNION'
        pb.matrix_basis = rest.inverted() @ turn @ rest


def add_clips(rig, body):
    scene = bpy.context.scene
    scene.render.fps = 24
    rig.animation_data_create()
    for name, (pose, duration) in CLIPS.items():
        action = bpy.data.actions.new(name)
        rig.animation_data.action = action
        frames = [1 + round(duration * 24 * i / 8) for i in range(9)]
        for i, frame in enumerate(frames):
            set_pose(rig, pose(i / 8))
            bpy.context.view_layer.update()
            evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            floor = min((evaluated.matrix_world @ v.co).z for v in evaluated.data.vertices)
            rig.pose.bones['root'].location = (0, -floor, 0)
            for pb in rig.pose.bones:
                pb.keyframe_insert(data_path='rotation_quaternion', frame=frame)
                pb.keyframe_insert(data_path='location', frame=frame)
        track = rig.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 1, action)
        track.mute = True
    rig.animation_data.action = None
    set_pose(rig, {})
    rig.pose.bones['root'].location = (0, 0, 0)
    scene.frame_set(1)


def make_rig(key, joints, rig_rows, bodies):
    data = bpy.data.armatures.new(key + ' rig')
    rig = bpy.data.objects.new(key + ' rig', data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, parent, head, tail in rig_rows:
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = Vector(joints[head]), Vector(joints[tail])
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for body in bodies:
        missing = [g.name for g in body.vertex_groups if g.name not in data.bones]
        assert not missing, f'weights for joints the game does not have: {missing}'
        body.parent = rig
        body.modifiers.new('joints', 'ARMATURE').object = rig
    return rig


# ---------------------------------------------------------------------------
# Wim dressed

def mend_profile(person, spec):
    """Take the far arm out of her profile, so the jacket's depth is the jacket's own; and keep the near arm, which
    hangs across the jacket's side there, from colouring anything."""
    side = person.shots['side']
    (r0, c0), (r1, c1) = spec['profile_front']
    for row in range(r0, r1 + 1):
        edge = int(round(np.interp(row, [r0, r1], [c0, c1])))
        side.mask[row, :edge] = False
    side.near = B['grow'](side.mask, 3)
    left, top, right, bottom = spec['profile_near_arm']
    side.near[top:bottom, left:right] = False


def hand_scale(base, length):
    """The base hand, wrist to the farthest fingertip, made the length of her photographed hand."""
    wrist = base.head['hand_l']
    aim = B['unit'](base.tail['hand_l'] - wrist)
    names = [n for n in base.head if n.endswith('_l') and n.split('_')[0] in ('hand', *B['CURL'])]
    grip = sum(base.weights[n] for n in names)
    reach = float(((base.verts[grip > .5] - wrist) @ aim).max())
    return length / reach


def repaint_head(image, person, spec):
    """Paint her head again from its photographs, each point from the photographs that face it. The shared painter
    judges that by the point's direction from the middle of the head, which suits a round head; but the sides of her
    narrow jaw sit far forward and face sideways, and by that rule they took one column of the front photograph,
    drawn out along the jaw as a streak. Here the way the surface itself faces counts too (spec['head_facing'] times
    as much as the direction from the middle, smoothed over its neighbours), so the front and side photographs blend
    across the turn of her cheek and jaw, and her nose still takes its colour from the front photograph. The side
    photograph is first matched to the front's colours, and a point that no photograph faces squarely takes its
    colour from the surface beside it (spec['head_paint'])."""
    size, pad, rule = spec['atlas'], 4, spec['head_paint']
    part = person.parts[spec['head_label']]
    cells, _ = B['pack'](person.parts, size - 16)
    x, y, w, h = cells['head']
    mesh = part['object'].data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    corner, loop = np.empty(count * 3, np.int32), np.empty(count * 3, np.int32)
    mesh.loop_triangles.foreach_get('vertices', corner)
    mesh.loop_triangles.foreach_get('loops', loop)
    co, normal = np.empty(len(mesh.vertices) * 3), np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    mesh.vertices.foreach_get('normal', normal)
    co, normal = co.reshape(-1, 3), normal.reshape(-1, 3)
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers[0].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)[loop].reshape(count, 3, 2)
    # The way the surface faces, smoothed over its neighbours: the thinned surface's own facing changes from level
    # to level, and a photograph chosen by it drew bands across her cheek.
    edges = np.empty(len(mesh.edges) * 2, np.int64)
    mesh.edges.foreach_get('vertices', edges)
    edges = edges.reshape(-1, 2)
    smoothed = normal.copy()
    neighbours = 1 + np.bincount(edges.ravel(), minlength=len(co))
    for _ in range(rule['normal_passes']):
        total = smoothed.copy()
        np.add.at(total, edges[:, 0], smoothed[edges[:, 1]])
        np.add.at(total, edges[:, 1], smoothed[edges[:, 0]])
        smoothed = total / neighbours[:, None]
    smoothed /= np.maximum(np.linalg.norm(smoothed, axis=1), 1e-9)[:, None]
    corners = np.concatenate([co[corner], normal[corner], smoothed[corner]], axis=-1).reshape(count, 3, 9)
    xy = np.stack([uv[..., 0] * size - x + pad, (1 - uv[..., 1]) * size - y + pad], axis=-1)
    values, hit = B['raster'](xy, corners, (h + 2 * pad, w + 2 * pad))
    points, soft_normal = (values[hit][:, k:k + 3].astype(float) for k in (0, 6))
    radial = points[:, :2] - np.array([0., .005])
    radial /= np.maximum(np.linalg.norm(radial, axis=1), 1e-9)[:, None]
    facing = radial + spec['head_facing'] * soft_normal[:, :2]
    facing /= np.maximum(np.linalg.norm(facing, axis=1), 1e-9)[:, None]
    facing = np.column_stack([facing, np.zeros(len(facing))])
    # Each photograph's share rises smoothly with how squarely the point faces it, and fades softly at its outline,
    # so no point changes from one photograph to another all at once.
    reach = rule['soft_outline']
    samples, shares = {}, {}
    for name, shot in part['shots'].items():
        padded = np.pad(shot.near.astype(np.float32), ((reach + 1, reach), (reach + 1, reach)))
        summed = padded.cumsum(0).cumsum(1)
        k = 2 * reach + 1
        soft = (summed[k:, k:] - summed[:-k, k:] - summed[k:, :-k] + summed[:-k, :-k]) / (k * k)
        col, row = shot.px(points)
        c = np.clip(np.round(col).astype(int), 0, soft.shape[1] - 1)
        r = np.clip(np.round(row).astype(int), 0, soft.shape[0] - 1)
        samples[name] = shot.sample(col, row)
        # Where a photograph shows its blue backdrop there (between her hair and the flaps, from behind), it has
        # nothing to give.
        reach_blue = spec['backdrop_reach']
        backdrop = ((samples[name][:, 2] - samples[name][:, 0] > reach_blue[0]) &
                    (samples[name][:, 2] - samples[name][:, 1] > reach_blue[1]))
        shares[name] = np.clip(facing @ shot.normal, 0, 1) ** 2 * soft[r, c] * ~backdrop
    # The side photograph's colours matched to the front's where both face a point well, one gain for each colour;
    # then the back photograph's matched to the side's in the same way.
    gains = {}

    def match(reference, names):
        both = np.zeros(len(points), bool)
        source = np.zeros((len(points), 3), np.float32)
        for name in names:
            mine = (shares[reference] >= rule['both_see'] ** 2) & (shares[name] >= rule['both_see'] ** 2)
            source[mine] = samples[name][mine]
            both |= mine
        gain = samples[reference][both].sum(axis=0) / np.maximum(source[both].sum(axis=0), 1e-6)
        for name in names:
            samples[name] = samples[name] * gain
        return [round(float(g), 3) for g in gain], int(both.sum())
    sides = [name for name in ('side', 'left') if name in samples]
    gains['side'] = match('front', sides)
    if 'rear' in samples:
        gains['rear'] = match(sides[0], ['rear'])
    total = sum(samples[name] * shares[name][:, None] for name in samples)
    weight = sum(shares.values())
    # A point that no photograph faces within the angle `seen` is not drawn from a photograph at all: stretched, it
    # draws streaks. It takes the colour of well-seen surface beside it, except under her jaw (below).
    soft_normal /= np.maximum(np.linalg.norm(soft_normal, axis=1), 1e-9)[:, None]
    squarely = np.max([soft_normal @ shot.normal for shot in part['shots'].values()], axis=0)
    seen = (squarely >= math.cos(math.radians(rule['seen']))) & (weight > .02)
    rgb = np.zeros((h + 2 * pad, w + 2 * pad, 3), np.float32)
    ok = np.zeros(hit.shape, bool)
    rows, cols = np.nonzero(hit)
    rgb[rows[seen], cols[seen]] = (total / np.maximum(weight, 1e-6)[:, None])[seen]
    ok[rows[seen], cols[seen]] = True
    B['spread'](rgb, ok, 4 * max(w, h))
    chin = person.z(spec['head']['chin'])
    # Only above the knit's top: below it, the knit's own unseen faces took her skin and drew pale bars in its V.
    front_x, front_h = zip(*spec['knit_collar']['front'])
    knit_line = np.interp(np.abs(points[:, 0]), front_x, front_h)
    under = ~seen & (points[:, 2] < chin + .008) & (points[:, 2] > knit_line + .002) & (-points[:, 1] > -.01) & \
        (np.abs(points[:, 0]) < .065)
    # Her jaw's underside is not filled from beside it: beside it at her jaw's corners lie hair and the flaps, and
    # the fill drew a dark line under her jaw from her chin back to the flap, seen edge-on from the side like a cord.
    # Taken from the side photograph at the same place, it drew a brown band with square corners under her jaw from
    # the front (there the side photograph shows the flap and hair behind her jaw). It takes her throat's own skin
    # from the front photograph, a little way below her chin and inside her throat's width, in the shadow her throat
    # has at her jaw (rule 'throat' 'at_jaw'), so her jaw shades into her throat as in the side photograph.
    # It takes one even skin colour, her throat's, shaded as her throat is (rule 'throat'): darkest at her jaw,
    # lightening below. Any change in its colour from side to side is drawn down her throat as bars, because the
    # front sees these points edge-on.
    throat_rule = rule['throat']
    skin = seen & (np.abs(points[:, 0]) < throat_rule['under_x']) & (points[:, 2] < chin - throat_rule['under_drop']) & \
        (points[:, 2] > knit_line + .008) & (soft_normal[:, 1] < -.5)
    below = np.clip((chin + .003 - points[under, 2]) / throat_rule['soften'], 0, 1)
    below = below * below * (3 - 2 * below)
    rgb[rows[under], cols[under]] = samples['front'][skin].mean(axis=0) * \
        (throat_rule['at_jaw'] + (1 - throat_rule['at_jaw']) * below)[:, None]
    # The knitted collar's top faces up under her jaw, where no photograph sees it, and filled from the skin beside
    # it, it drew a pale shelf out either side of her neck. It takes the knit's colour from the front photograph.
    left, top, right, bottom = rule['knit']
    patch = part['shots']['front'].rgb[top:bottom, left:right].reshape(-1, 3).astype(float)
    patch_warm, patch_bright = patch[:, 0] - patch[:, 2], patch.mean(axis=1)
    knit = patch[(patch_warm < rule['knit_colour'][0]) & (patch_bright < rule['knit_colour'][1]) &
                 (patch_warm > 8)].mean(axis=0)
    # Only at the knit: higher up, the fold where her jaw meets her throat also faces up, and painted knit it drew a
    # dark line under her jaw seen from the side.
    knit_top = ~seen & (soft_normal[:, 2] > .4) & (points[:, 2] < chin - .002) & (points[:, 2] <= knit_line + .006)
    rgb[rows[knit_top], cols[knit_top]] = knit
    # The strip of throat between her jaw and the knit faces forward and is drawn from the front photograph alone,
    # where the photograph shows it in soft shadow under her chin. The game lights it as fully as her cheek, and it
    # read as a flat panel with a hard edge at her jaw: it is shaded down to this share of the photograph's brightness
    # at her jaw, lightening over this height (metres) below it, and a little darker again just above the knit.
    throat = (np.abs(points[:, 0]) < throat_rule['half']) & (points[:, 2] < chin + .003) & \
        (points[:, 2] > knit_line - .004) & (soft_normal[:, 1] < -.35) & (shares['front'] > .02)
    below_jaw = np.clip((chin + .003 - points[:, 2]) / throat_rule['soften'], 0, 1)
    below_jaw = below_jaw * below_jaw * (3 - 2 * below_jaw)
    shade = throat_rule['at_jaw'] + (1 - throat_rule['at_jaw']) * below_jaw
    above_knit = np.clip((points[:, 2] - knit_line) / .008, 0, 1)
    shade *= throat_rule['at_knit'] + (1 - throat_rule['at_knit']) * above_knit
    rgb[rows[throat], cols[throat]] = samples['front'][throat] * shade[throat, None]
    # On her left the front photograph's ribbed knit stands higher than the collar's top (the collar's height is both
    # sides averaged), and its ribs were drawn on her throat's skin as pale and dark bars. Throat points above the
    # collar that the photograph shows as knit take her throat's even skin colour, shaded the same way.
    photo = samples['front']
    photo_warm, photo_bright = photo[:, 0] - photo[:, 2], photo.mean(axis=1)
    ribs = throat & (points[:, 2] > knit_line + .002) & (photo_warm < rule['knit_colour'][0]) & \
        (photo_bright < rule['knit_colour'][1])
    rgb[rows[ribs], cols[ribs]] = samples['front'][skin].mean(axis=0) * shade[ribs, None]
    # The knitted collar where the photographs show something else there (the shirt in the knit's V, the throat's
    # skin a little above its edge) drew grey and pale patches in it. Every point of the collar takes the knit's
    # colour, keeping only its own light and shade within limits ('knit_shade'), so the knit's texture stays and no
    # patch stands out. Choosing points one by one by their colour drew pale and dark bars and a dark point in the V,
    # where skin in shadow passed for knit beside skin that did not. Then the whole collar is matched to the
    # photograph's knit, one gain for each colour (its blue came out 14 short).
    collar_spec = spec['knit_collar']
    ax, cf = np.abs(points[:, 0]), -points[:, 1] - collar_spec['centre']
    around = np.arctan2(ax, cf)
    top_at = np.where(around <= math.pi / 2, np.interp(ax, front_x, front_h), collar_spec['side'] +
                      (collar_spec['back'] - collar_spec['side']) * B['smooth'](math.pi / 2, math.pi, around))
    neck_half = spec['flaps']['neck'][0]
    # Never her throat's skin: only points at or below the knit's top, and none of the throat drawn above.
    in_knit = ((ax / neck_half) ** 2 + (cf / .030) ** 2 >= 1.15 ** 2) & (points[:, 2] <= top_at) & \
        (ax <= spec['carve']['flap_zone'][0]) & ~knit_top & ~throat
    current = rgb[rows, cols]
    warm, bright = current[:, 0] - current[:, 2], current.mean(axis=1)
    is_knit = (warm < rule['knit_colour'][0]) & (bright < rule['knit_colour'][1]) & (warm > 8)
    recoloured = in_knit & ~is_knit
    low, high = rule['knit_shade']
    light = np.clip(bright[in_knit] / knit.mean(), low, high)
    current[in_knit] = knit * light[:, None]
    knit_gain = knit / np.maximum(current[in_knit].mean(axis=0), 1.)
    current[in_knit] *= knit_gain
    rgb[rows[in_knit], cols[in_knit]] = current[in_knit]
    rgba = np.empty((size, size, 4), np.float32)
    image.pixels.foreach_get(rgba.ravel())
    rgba[::-1][y - pad:y + h + pad, x - pad:x + w + pad, :3] = np.clip(rgb / 255, 0, 1)
    image.pixels.foreach_set(rgba.ravel())
    print(f'  head painted again: {1 - seen.mean():.0%} of it seen squarely by no photograph, {int(under.sum())} pixels '
          f'under her jaw drawn from her throat; {int(recoloured.sum())} pixels of the knit not knit on the '
          f'photograph; knit gain {[round(float(g), 3) for g in knit_gain]}; colour gains (gain, points): {gains}')


def finish_picture(image, person, spec, collar_cap):
    """Three corrections to the shared picture. Each part is multiplied by its own factor, so the game draws it as
    bright as its photograph. Any pixel near the photographs' blue backdrop is treated as missing and filled from its
    neighbours. And the jacket's collar, closed a little way inside like every opening, shows its inside through the
    dip at her throat: that inside takes the colour of the jacket's collar in shadow beside the knit on the front head
    photograph, not the dark of the other openings."""
    size = spec['atlas']
    cells, _ = B['pack'](person.parts, size - 16)
    rgba = np.empty((size, size, 4), np.float32)
    image.pixels.foreach_get(rgba.ravel())
    flipped = rgba[::-1]
    for name, factor in spec['shade'].items():
        for part, (x, y, w, h) in cells.items():
            if part == name or part.rstrip('LR') == name:
                flipped[y - 3:y + h + 3, x - 3:x + w + 3, :3] *= factor
    rgb = flipped[..., :3] * 255
    # Near the blue: much bluer than it is red or green, as the backdrop is (32, 88, 213), however dark.
    reach = spec['backdrop_reach']
    ok = ~((rgb[..., 2] - rgb[..., 0] > reach[0]) & (rgb[..., 2] - rgb[..., 1] > reach[1]))
    print(f'  {int((~ok).sum())} pixels near the backdrop blue filled from their neighbours')
    B['spread'](rgb, ok, 40)
    front = person.parts[spec['head_label']]['shots']['front'].rgb
    shade = np.concatenate([front[r0:r1, c0:c1].reshape(-1, 3) for c0, r0, c1, r1 in spec['collar_shadow']])
    colour = np.median(shade, axis=0) * spec['shade'].get('jacket', 1)
    print(f'  inside of the jacket\'s collar: {[round(float(v)) for v in colour]}')
    rgb[size - 14:size - 2, 2:14] = colour
    flipped[..., :3] = rgb / 255
    image.pixels.foreach_set(np.clip(rgba, 0, 1).ravel())
    image.pack()
    layer = collar_cap[0].data.uv_layers[0].data
    for poly in collar_cap[0].data.polygons[collar_cap[1]:collar_cap[2]]:
        for loop in poly.loop_indices:
            layer[loop].uv = (8 / size, 8 / size)


def split_pieces(body, head_label):
    """Trunk, left arm, right arm and her carved head, each as its own object with the weights it carries."""
    pieces = {}
    arm_groups = {g.index: g.name[-1] for g in body.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
    labels = body.data.attributes['photo_part'].data
    owner = []
    for poly in body.data.polygons:
        side = None
        for vi in poly.vertices:
            for g in body.data.vertices[vi].groups:
                if g.group in arm_groups and g.weight > .001:
                    side = arm_groups[g.group]
        owner.append('head' if labels[poly.index].value == head_label else side or 'trunk')
    for piece in ('trunk', 'L', 'R', 'head'):
        obj = body.copy()
        obj.data = body.data.copy()
        obj.name = obj.data.name = 'source ' + piece
        bpy.context.collection.objects.link(obj)
        work = bmesh.new()
        work.from_mesh(obj.data)
        work.faces.ensure_lookup_table()
        bmesh.ops.delete(work, geom=[f for f, o in zip(work.faces, owner) if o != piece], context='FACES')
        work.to_mesh(obj.data)
        work.free()
        pieces[piece] = obj
    return pieces


def part_rects(person, spec):
    """Where each part's picture lies in the shared picture, and where its wrapped seam is, in picture coordinates."""
    size = spec['atlas']
    cells, _ = B['pack'](person.parts, size - 16)
    rects = []
    for part in person.parts:
        x, y, w, h = cells[part['name']]
        rects.append((x / size, (x + w) / size, 1 - (y + h) / size, 1 - y / size, part.get('span', 1.)))
    return rects


def mend_seams(level, rects):
    """A thinned face that lies across a part's wrapped seam takes its picture from one side of the seam only.
    Carried over from the shells, its corners would reach across the whole part and draw a streak."""
    uv = level.data.uv_layers.active.data
    mended = 0
    for poly in level.data.polygons:
        loops = list(poly.loop_indices)
        us = np.array([uv[i].uv[0] for i in loops])
        vs = np.array([uv[i].uv[1] for i in loops])
        for u0, u1, v0, v1, span in rects:
            if not ((us >= u0 - .002) & (us <= u1 + .002) & (vs >= v0 - .002) & (vs <= v1 + .002)).all():
                continue
            seam = u0 + (u1 - u0) / span
            if us.max() - us.min() < (seam - u0) / 2:
                break
            low = us < u0 + (seam - u0) / 2
            target = u0 if low.sum() * 2 >= len(us) else seam
            for i, is_low in zip(loops, low):
                if is_low != (target == u0):
                    uv[i].uv = (target, uv[i].uv[1])
            mended += 1
            break
    return mended


def keep_head(source, spec):
    """Her carved head was thinned and given its own picture before painting, so the near level keeps it exactly as
    painted. The far level is the same head thinned further; thinning keeps each corner's picture coordinates."""
    near = source.copy()
    near.data = source.data.copy()
    bpy.context.collection.objects.link(near)
    far = source.copy()
    far.data = source.data.copy()
    bpy.context.collection.objects.link(far)
    reduce(far, spec['head_triangles'][1])
    for level in (near, far):
        level.data.polygons.foreach_set('use_smooth', [True] * len(level.data.polygons))
    return near, far


def closed_levels(body, key, spec, material, rects, head_label):
    """As the crew's bodies: each piece a closed surface, thinned to the near and far counts, its picture carried
    over from the photographed shells and its weights from the nearest point of them. Her head is kept as carved."""
    pieces = split_pieces(body, head_label)
    levels = {'near': [], 'far': []}
    for piece, source in pieces.items():
        if piece == 'head':
            for lod, level in zip(('near', 'far'), keep_head(source, spec)):
                activate(level)
                level.data.materials.clear()
                level.data.materials.append(material)
                for group in list(level.vertex_groups):
                    weights = [g.weight for v in level.data.vertices for g in v.groups if g.group == group.index]
                    if not weights or max(weights) < 1e-4:
                        level.vertex_groups.remove(group)
                levels[lod].append(level)
            continue
        source.data.calc_loop_triangles()
        points = [v.co.copy() for v in source.data.vertices]
        triangles = list(source.data.loop_triangles)
        from mathutils.bvhtree import BVHTree
        vertices = [tuple(t.vertices) for t in triangles]
        tree = BVHTree.FromPolygons(points, vertices, all_triangles=True)
        attr = source.data.attributes['photo_part'].data
        labels = [attr[t.polygon_index].value for t in triangles]
        panel_trees = {}
        for label in set(labels):
            members = [i for i, value in enumerate(labels) if value == label]
            panel_trees[label] = (BVHTree.FromPolygons(points, [vertices[i] for i in members], all_triangles=True), members)
        mesh = bpy.data.meshes.new(key + ' ' + piece)
        mesh.from_pydata(points, [], vertices)
        obj = bpy.data.objects.new(key + ' ' + piece, mesh)
        bpy.context.collection.objects.link(obj)
        activate(obj)
        work = bmesh.new()
        work.from_mesh(mesh)
        bmesh.ops.remove_doubles(work, verts=list(work.verts), dist=.00005)
        bmesh.ops.holes_fill(work, edges=[e for e in work.edges if e.is_boundary], sides=0)
        bmesh.ops.recalc_face_normals(work, faces=list(work.faces))
        work.to_mesh(mesh)
        work.free()
        mesh.remesh_voxel_size = spec['remesh'][piece != 'trunk']
        bpy.ops.object.voxel_remesh()
        trim_islands(obj)
        near_count, far_count = spec['near_parts'][piece != 'trunk'], spec['far_parts'][piece != 'trunk']
        reduce(obj, near_count)
        far = obj.copy()
        far.data = obj.data.copy()
        bpy.context.collection.objects.link(far)
        reduce(far, far_count)
        for lod, level in (('near', obj), ('far', far)):
            bake_lod(level, source, points, triangles, labels, tree, panel_trees)
            print(f'  {lod} {piece}: {mend_seams(level, rects)} faces kept to one side of a seam')
            activate(level)
            transfer = level.modifiers.new('weights', 'DATA_TRANSFER')
            transfer.object = source
            transfer.use_vert_data = True
            transfer.data_types_verts = {'VGROUP_WEIGHTS'}
            transfer.vert_mapping = 'POLYINTERP_NEAREST'
            transfer.layers_vgroup_select_src = 'ALL'
            transfer.layers_vgroup_select_dst = 'NAME'
            bpy.ops.object.datalayout_transfer(modifier=transfer.name)
            bpy.ops.object.modifier_apply(modifier=transfer.name)
            bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
            bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
            for group in list(level.vertex_groups):
                weights = [g.weight for v in level.data.vertices for g in v.groups if g.group == group.index]
                if not weights or max(weights) < 1e-4:
                    level.vertex_groups.remove(group)
            level.data.materials.clear()
            level.data.materials.append(material)
            levels[lod].append(level)
    for source in pieces.values():
        bpy.data.objects.remove(source, do_unlink=True)
    result = []
    for lod, objects in levels.items():
        activate(objects[0])
        for level in objects:
            level.select_set(True)
        bpy.ops.object.join()
        obj = objects[0]
        obj.name = obj.data.name = 'skin-' + key + ('' if lod == 'near' else '-far')
        obj['lod'] = lod
        obj['photographedBody'] = True
        result.append(obj)
    bpy.data.objects.remove(body, do_unlink=True)
    return result


def profile_gap(level, shot, spec):
    """Her head's side outline against the side head photograph's, at its scale: the front edge on each row from
    brow to chin, and the line under her chin on each column across the notch in front of her throat. Returns the
    largest gap in millimetres, where it is, and the mean."""
    rule = spec['profile']
    mesh = level.data
    mesh.calc_loop_triangles()
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    tri = np.array([t.vertices[:] for t in mesh.loop_triangles])
    tri = tri[co[tri][:, :, 2].max(axis=1) > spec['height'] - .32]
    col, row = shot.px(co[tri])
    _, model = B['raster'](np.stack([col + .5, row + .5], axis=-1), np.zeros((len(tri), 3, 1), np.float32),
                           shot.mask.shape)

    def front_edge(mask, r):
        solid = np.flatnonzero(np.convolve(mask[r].astype(int), np.ones(12, int), 'valid') >= 12)
        return int(solid[0]) if len(solid) else None

    def under_edge(mask, c, start, reach):
        open_rows = np.flatnonzero(~mask[start:start + reach, c])
        return start + int(open_rows[0]) if len(open_rows) else start + reach
    gaps = []
    for r in range(*rule['rows']):
        a, b = front_edge(shot.mask, r), front_edge(model, r)
        if a is not None:
            b = b if b is not None else shot.mask.shape[1]
            gaps.append((abs(b - a) * shot.scale * 1000, 'front edge ' + ('behind' if b > a else 'ahead') + ', row', r))
    c0, c1, start = rule['under']
    for c in range(c0, c1):
        a, b = under_edge(shot.mask, c, start, 120), under_edge(model, c, start, 120)
        gaps.append((abs(b - a) * shot.scale * 1000, 'under the chin, column', c))
    worst = max(gaps)
    print('  largest gaps: ' + ', '.join(f'{g[0]:.1f} mm at {g[1]} {g[2]}' for g in sorted(gaps, reverse=True)[:6]))
    return {'largestMm': round(worst[0], 1), 'at': f'{worst[1]} {worst[2]}',
            'meanMm': round(float(np.mean([g[0] for g in gaps])), 1),
            'over3mm': sum(g[0] > 3 for g in gaps), 'measured': len(gaps)}


def jaw_gap(level, spec):
    """Her lower face's outline seen from the front against the jaw edge traced on the front head photograph
    (spec['jaw_front']): on each column of a front view, going down from below her mouth, the first point where the
    nearest surface turns more downward than forward, or steps back behind her jaw. Returns the largest gap in
    millimetres, where it is, and the mean."""
    mesh = level.data
    mesh.calc_loop_triangles()
    co, normal = np.empty(len(mesh.vertices) * 3), np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    mesh.vertices.foreach_get('normal', normal)
    co, normal = co.reshape(-1, 3), normal.reshape(-1, 3)
    tri = np.array([t.vertices[:] for t in mesh.loop_triangles])
    tri = tri[(co[tri][:, :, 2].min(axis=1) < .985) & (co[tri][:, :, 2].max(axis=1) > .925) &
              (np.abs(co[tri][:, :, 0]).min(axis=1) < .07)]
    res, top, left = .0005, .975, -.06
    xy = np.stack([(co[tri][..., 0] - left) / res, (top - co[tri][..., 2]) / res], axis=-1)
    values = np.concatenate([-co[tri][..., 1:2], normal[tri]], axis=-1).astype(np.float32)
    out, hit = B['raster'](xy, values, (int(.05 / res), int(.12 / res)), nearest=0)
    edge_x, edge_h = zip(*spec['jaw_front']['edge'])
    gaps = []
    for c in range(out.shape[1]):
        x = left + (c + .5) * res
        if not .002 <= abs(x) <= edge_x[-2]:
            continue
        found = None
        # Under her lower lip the trace starts lower, as it does on the photograph, below the lip's own shadow.
        first = int(round((top - (spec['jaw_front']['below_lip'] if abs(x) < .012 else top)) / res))
        for r in range(max(1, first), out.shape[0]):
            if not (hit[r, c] and hit[r - 1, c]):
                continue
            forward, down = -out[r, c, 2], -out[r, c, 3]
            if down > forward or out[r - 1, c, 0] - out[r, c, 0] > .004:
                found = top - (r + .5) * res
                break
        if found is None:
            continue
        gaps.append((abs(found - float(np.interp(abs(x), edge_x, edge_h))) * 1000, round(x, 4), round(found, 4)))
    worst = max(gaps)
    print('  jaw from the front, largest gaps: ' + ', '.join(f'{g[0]:.1f} mm at {g[1]} m out (edge at {g[2]})'
                                                             for g in sorted(gaps, reverse=True)[:6]))
    return {'largestMm': round(worst[0], 1), 'at': f'{worst[1]} m out from the middle',
            'meanMm': round(float(np.mean([g[0] for g in gaps])), 1), 'over3mm': sum(g[0] > 3 for g in gaps),
            'measured': len(gaps)}


def voxel_surface(solid, xs, heights, depths, step):
    """The outer faces of a block of filled cells, as one surface in Blender's frame (x, -forward, height)."""
    nx, ny, nz = solid.shape
    padded = np.zeros((nx + 2, ny + 2, nz + 2), bool)
    padded[1:-1, 1:-1, 1:-1] = solid
    corner = lambda i, j, k: (i * (ny + 1) + j) * (nz + 1) + k
    quads = []
    # A face wherever a filled cell meets an empty one, its corners turning so that its normal points out.
    for axis in range(3):
        a = np.moveaxis(padded, axis, 0)
        change = a[1:] != a[:-1]
        outward = a[:-1] & ~a[1:]
        for i, j, k in zip(*np.nonzero(change)):
            j, k = j - 1, k - 1
            if axis == 0:
                c = [corner(i, j, k), corner(i, j + 1, k), corner(i, j + 1, k + 1), corner(i, j, k + 1)]
            elif axis == 1:
                c = [corner(j, i, k), corner(j, i, k + 1), corner(j + 1, i, k + 1), corner(j + 1, i, k)]
            else:
                c = [corner(j, k, i), corner(j + 1, k, i), corner(j + 1, k + 1, i), corner(j, k + 1, i)]
            quads.append(c if outward[i, j + 1, k + 1] else c[::-1])
    used = np.unique(np.array(quads).ravel())
    remap = np.full(used.max() + 1, -1)
    remap[used] = np.arange(len(used))
    i, rest = np.divmod(used, (ny + 1) * (nz + 1))
    j, k = np.divmod(rest, nz + 1)
    verts = np.stack([xs[0] - step / 2 + i * step, -(depths[0] - step / 2 + k * step), heights[0] - step / 2 + j * step], axis=1)
    return verts, remap[np.array(quads)]


def carve_head(person, spec):
    """Her head, carved from the front and side head photographs by the head builder's method (people-head.py:
    the cells both outlines allow, each level made an oval that flattens at the cheeks and narrows at the nose), with
    four changes for a child in a hat with ear flaps (spec['carve'] and spec['flaps']). The cells are finer (2 mm);
    the surface is taken from the cells themselves and smoothed, not traced in rings from each level's middle, so
    the nose, lips and chin keep their outline and the notch under her chin stays open; in front of the flaps her
    head is kept within her face's outline, jaw and throat; and the flaps are kept as both photographs show them,
    hanging free beside her neck."""
    builder, carve, flaps = B['head_builder'], spec['carve'], spec['flaps']
    head = spec['head']
    shots = builder.head_shots(person, B['Shot'], root)
    chin, collar = person.z(head['chin']), person.z(head['neck_to'])
    crown = spec['height']
    front, side = shots['front'], shots['side']
    step = carve['step']

    def covers(shot, mask=None):
        def test(x, height, forward):
            col, row = shot.px(np.stack([x, -forward, height], axis=-1))
            if mask is None:
                return shot.solid(col.ravel(), row.ravel()).reshape(x.shape)
            c = np.clip(np.round(col).astype(int), 0, mask.shape[1] - 1)
            r = np.clip(np.round(row).astype(int), 0, mask.shape[0] - 1)
            return mask[r, c]
        return test
    limits = ((-.18, .18), (collar, crown), (-.22, .22))
    raw, xs, heights, depths = builder.occupancy(limits, step, [covers(front), covers(side)])
    x3, h3, f3 = np.meshgrid(xs, heights, depths, indexing='ij')
    # The flaps: out beyond her hair, between their front and back edges on the side photograph, from their tips to
    # the hat's band. Each is a plate of knitted wool, hanging from its front edge near her cheek back and outward
    # to its back edge, as the two photographs show it: wide on the front photograph and wide on the side one.
    (out, back, ahead, low, high) = carve['flap_zone']
    plate = carve['plate']
    box = (np.abs(x3) > out) & (f3 >= back) & (f3 <= ahead) & (h3 >= low) & (h3 <= high)

    def knit(shot):
        warm, bright = shot.rgb[..., 0] - shot.rgb[..., 2], shot.rgb.mean(axis=-1)
        mask = shot.mask & (warm < plate['knit'][0]) & (bright < plate['knit'][1])
        # Closed over the stray hairs that cross it.
        return ~B['grow'](~B['grow'](mask, 3), 3)
    seen = box & raw & covers(front, knit(front))(x3, h3, f3) & covers(side, knit(side))(x3, h3, f3)
    zone = box & raw & (h3 >= plate['top'])
    ends = {}
    ax, fz = np.meshgrid(np.abs(xs), depths, indexing='ij')
    for sign in (1, -1):
        found = []
        for j, z in enumerate(heights):
            ix, iz = np.nonzero(seen[:, j, :] & (np.sign(xs)[:, None] == sign))
            if len(ix) > 4 and z < plate['top']:
                found.append((z, *np.percentile(np.abs(xs[ix]), (5, 95)), *np.percentile(depths[iz], (95, 5))))
        found = np.array(found)
        # Each edge is one smooth curve over the flap's height, so no level of cells juts out on its own.
        curves = [np.polyfit(found[:, 0], found[:, k], 2) for k in range(1, 5)]
        tip = found[:, 0].min()
        for j, z in enumerate(heights):
            if not tip <= z <= found[:, 0].max():
                continue
            x_in, x_out, f_front, f_back = (float(np.polyval(c, z)) for c in curves)
            ends.setdefault(sign, []).append((round(float(z), 3), round(x_in, 3), round(x_out, 3), round(f_front, 3),
                                              round(f_back, 3)))
            # The plate's middle runs from its front edge (inner, forward) to its back edge (outer, behind).
            p0, p1 = np.array([x_in, f_front]), np.array([x_out, f_back])
            d = p1 - p0
            along = ((ax - p0[0]) * d[0] + (fz - p0[1]) * d[1]) / max(float(d @ d), 1e-9)
            t = np.clip(along, 0, 1)
            gap = np.hypot(ax - p0[0] - t * d[0], fz - p0[1] - t * d[1])
            # The tip is rounded, a half circle across the flap's width (spec plate 'tip_round' of it): cut square,
            # it ended in a step.
            rise = (z - tip) / max(plate['tip_round'] * math.sqrt(float(d @ d)), step)
            half = .5 * math.sqrt(max(0., 1 - (1 - rise) ** 2)) if rise < 1 else .5
            zone[:, j, :] |= (np.sign(xs)[:, None] == sign) & (gap <= plate['thickness'] / 2) & box[:, j, :] & \
                (np.abs(along - .5) <= half + .02)
    for sign, rows in ends.items():
        print(f'  flap {"R" if sign > 0 else "L"}: {len(rows)} levels; tip {rows[0]}, top {rows[-1]} '
              f'(height, inner and outer edge out from the middle, front and back edge forward)')
    # In front of the flaps: within her neck, or within her face's outline and above her jaw line.
    neck = (np.abs(x3) <= flaps['neck'][0]) & (f3 <= flaps['neck'][1])
    forward_part = (f3 > flaps['forward_of']) & ~neck
    rows, widths = zip(*flaps['half_width'])
    face_width = np.interp(h3, rows, widths)
    # Behind her face, where the flaps hang free, she is neck and hair only below her ears; wider, the stray hairs
    # between her face and the flaps on the front photograph would leave thin fins of head at the levels they cross,
    # and a strip of the back of her head would join the two flaps.
    rows, widths = zip(*flaps['behind'])
    back_width = np.interp(h3, rows, widths)
    # Between the two the width changes over a slope (spec flaps 'slope', metres front to back), not at a step: a
    # step faced forward beside her cheek, took the front photograph drawn out from front to back, and drew stripes.
    blend = np.clip((flaps['forward_of'] + flaps['slope'] - f3) / flaps['slope'], 0, 1)
    face_width = face_width + np.maximum(0., np.minimum(back_width, 1.) - face_width) * blend * (
        (h3 > flaps['slope_from']) & (h3 < plate['top']))
    outside = forward_part & (np.abs(x3) > face_width)
    outside |= (f3 <= flaps['forward_of']) & (h3 < plate['top']) & (np.abs(x3) > back_width)
    del face_width, back_width, blend
    line_depths, line_heights = zip(*flaps['jaw']['line'])
    # Her jaw's underside, a U: at the middle her chin as the side photograph shows it, rising smoothly to the jaw
    # line from the middle outwards.
    inner, outer = flaps['jaw']['beside']
    rise = np.clip((np.abs(x3) - inner) / (outer - inner), 0, 1)
    rise = rise * rise * (3 - 2 * rise)
    floor = line_heights[-1] + (np.interp(f3, line_depths, line_heights) - line_heights[-1]) * rise
    # Seen from the front her jaw curves in from her cheeks to a narrow, rounded chin (spec['jaw_front']): under it,
    # the side photograph's line under her chin, raised by the jaw edge's rise and set back as her face turns back.
    jaw = spec['jaw_front']
    edge_x, edge_h = zip(*jaw['edge'])
    throat, tip, from_height = jaw['under']
    middle = int(np.argmin(np.abs(xs)))
    line = []
    for k, f in enumerate(depths):
        j = int(np.searchsorted(heights, from_height))
        if throat <= f <= tip and raw[middle, j, k]:
            while j > 0 and raw[middle, j - 1, k]:
                j -= 1
            line.append((f, heights[j]))
    line_f, line_h = zip(*line)
    raised = np.interp(np.abs(x3), edge_x, edge_h) - edge_h[0]
    floor = np.maximum(floor, raised + np.interp(f3 + jaw['set_back'] * x3 * x3, line_f, line_h))
    print(f'  under her chin (side photograph): ' + ', '.join(f'{f:.3f} m forward at {h:.3f}' for f, h in line[::4]))
    under = forward_part & (h3 < floor)
    rows, fronts = zip(*flaps['throat'])
    core = raw & ~box & ~outside & ~under & (f3 <= np.interp(h3, rows, fronts))
    del x3, h3, f3, neck, forward_part, outside, under

    # Each level an oval that flattens at the cheeks and narrows at the nose, as the head builder makes it. The
    # oval's width and back are evened over five levels (1 cm), so the 2 mm levels do not draw ridges; the front edge
    # (her profile) is kept as photographed.
    front_edge = np.array([depths[np.where(raw[:, j, :])[1]].max() if raw[:, j, :].any() else 0.
                           for j in range(len(heights))])
    support = max(2, int(.028 / step))
    cheek = np.array([np.percentile(front_edge[max(0, j - support):j + support + 1], 15) for j in range(len(heights))])
    # Where the flaps hang free, the hat's band behind her neck is far wider than her jaw and neck, and an oval as
    # wide as the band would leave her jaw and neck square: there the oval is fitted to what lies in front of the
    # band, and the band is kept as carved. So up to the flaps' top, above the plate's top too: the levels would
    # otherwise widen by 2 cm each side at once at the plate's top, and the oval with them, which drew a ledge
    # across her brow.
    ahead_of_band = np.ones_like(raw)
    for j, z in enumerate(heights):
        if z < high:
            ahead_of_band[:, j, :] = depths[None, :] >= back
    rows = []
    for j in range(len(heights)):
        ix, iz = np.nonzero(core[:, j, :] & ahead_of_band[:, j, :])
        rows.append((xs[ix].min(), xs[ix].max(), depths[iz].min(), depths[iz].max()) if len(ix) else None)
    filled = [j for j, row in enumerate(rows) if row]
    even = {}
    for j in filled:
        # Where the hat's band joins the levels (the flaps' top) they widen at once; there they are evened over up
        # to 4 cm, but not down to her eyes: a flatter face there let smoothing shave 3.5 mm off her nose.
        reach = 2 + int(round(8 * max(0., 1 - abs(heights[j] - high) / .015)))
        near = [rows[k] for k in range(j - reach, j + reach + 1) if 0 <= k < len(rows) and rows[k]]
        even[j] = np.mean([r[:3] for r in near], axis=0)
    shaped = np.zeros_like(raw)
    for j, z in enumerate(heights):
        level = core[:, j, :] & ahead_of_band[:, j, :]
        if rows[j]:
            lo, hi, back_edge = even[j]
            nose = rows[j][3]
            mid_x = (lo + hi) / 2
            rx = max(step, (hi - lo) / 2)
            if z < chin - .012:
                rx = min(rx, carve['neck_half'])
            rz = max(step, (nose - back_edge) / 2)
            middle = (back_edge + nose) / 2
            u = (xs[:, None] - mid_x) / rx
            v = (depths[None, :] - middle) / rz
            keep = level & (u * u + v * v <= head.get('oval', 1.025))
            plane_low, plane_full = carve['cheek_plane_from']
            if plane_low < z < crown - .040:
                facial_plane = min(nose, cheek[j] - .008)
                breadth = np.sqrt(np.maximum(0., 1 - u * u))
                cheek_depth = middle + (facial_plane - middle) * breadth
                # Fading out below her mouth: there the levels around reach down to her throat, and a plane set by
                # them cut her chin to a narrow tab with a straight edge either side.
                # The depth allowed moves evenly from the plane's to the oval's over the band, so the surface slopes
                # there and no ledge faces down across her cheek.
                fade = 1 - np.clip((z - plane_low) / (plane_full - plane_low), 0, 1)
                plane = cheek_depth + (nose - facial_plane) * np.exp(-.5 * (u / .23) ** 2)
                oval = middle + rz * np.sqrt(np.maximum(0., head.get('oval', 1.025) - u * u))
                keep &= depths[None, :] <= plane + fade * np.maximum(0., oval - plane)
            shaped[:, j, :] = keep
        shaped[:, j, :] |= zone[:, j, :] | (core[:, j, :] & ~ahead_of_band[:, j, :])
    # The hat's band behind her face is a roll, not a shelf: below the plate's top its underside curls in on a quarter
    # circle (spec 'band_roll') until it meets her hair, within both outlines.
    roll, band_bottom, roundness = carve['band_roll'], carve['band_bottom'], carve['band_round']
    behind_face = np.broadcast_to(depths[None, :] <= flaps['forward_of'], shaped[:, 0, :].shape)
    # At the back, from below its bottom edge up to the flaps' top, each level of the band is rounded at its corners,
    # as the hat is round seen from above. Below the plate's top the flaps hang there, and are left as they are:
    # rounded with the band, their back edges were cut square.
    rows_b, widths_b = zip(*flaps['behind'])
    for j, z in enumerate(heights):
        if not band_bottom - roll <= z < high:
            continue
        flap_cells = zone[:, j, :] if z < plate['top'] else np.zeros_like(zone[:, j, :])
        level = shaped[:, j, :] & behind_face & ~flap_cells
        if not level.any():
            continue
        ix, iz = np.nonzero(level)
        reach_x, back_edge = np.abs(xs[ix]).max(), depths[iz].min()
        mid = (flaps['forward_of'] + back_edge) / 2
        corner = (np.abs(xs[:, None]) / reach_x) ** roundness + \
            (np.maximum(0., mid - depths[None, :]) / max(mid - back_edge, step)) ** roundness
        shaped[:, j, :] &= ~(behind_face & (corner > 1) & ~flap_cells)
    # The roll is kept within her head's width behind her face: across the whole band it filled the space between
    # the flaps and her head, and the flaps and band became one slab jutting back with a stepped lower edge.
    rolled = 0
    for start in (plate['top'], band_bottom):
        j_from = int(np.searchsorted(heights, start))
        band = shaped[:, j_from, :] & behind_face
        for j in range(j_from - 1, -1, -1):
            drop = heights[j_from] - heights[j]
            if drop >= roll:
                break
            cells_in = int(round((roll - math.sqrt(roll * roll - drop * drop)) / step))
            within = np.abs(xs)[:, None] <= np.interp(heights[j], rows_b, widths_b)
            added = (band if cells_in == 0 else ~B['grow'](~band, cells_in)) & raw[:, j, :] & ~shaped[:, j, :] & within
            shaped[:, j, :] |= added
            rolled += int(added.sum())
    # The knitted collar stands up round her neck from inside the jacket (spec 'knit_collar'): a wall round the
    # cells of her neck, within both outlines, up to its top at each angle round her neck.
    collar_spec = spec['knit_collar']
    reach = int(round(collar_spec['thickness'] / step))
    ax2, fz2 = np.meshgrid(np.abs(xs), depths, indexing='ij')
    around = np.arctan2(ax2, fz2 - collar_spec['centre'])
    front_x, front_h = zip(*collar_spec['front'])
    knit_top = np.where(around <= math.pi / 2, np.interp(ax2, front_x, front_h),
                        collar_spec['side'] + (collar_spec['back'] - collar_spec['side']) *
                        B['smooth'](math.pi / 2, math.pi, around))
    knit_cells = 0
    # Grown round her neck only: grown round everything within 5 cm of the middle, near her jaw it grew round the
    # jaw too and stood out beside it as a flat shelf. Its top rolls down over its thickness (spec 'roll', metres at
    # its outside), so it is round, not cut flat.
    near_neck = (ax2 <= flaps['neck'][0] + step) & (fz2 <= flaps['neck'][1] + step) & (fz2 >= -.045)
    for j, z in enumerate(heights):
        if z > max(collar_spec['back'], collar_spec['side'], *front_h):
            break
        neck_cells = shaped[:, j, :] & near_neck & ~zone[:, j, :]
        wall = np.zeros_like(neck_cells)
        grown = neck_cells
        for k in range(1, reach + 1):
            grown = B['grow'](grown, 1)
            if k % 2 == 0:
                grown = grown | np.roll(np.roll(grown, 1, 0), 1, 1) | np.roll(np.roll(grown, 1, 0), -1, 1) | \
                    np.roll(np.roll(grown, -1, 0), 1, 1) | np.roll(np.roll(grown, -1, 0), -1, 1)
            wall |= grown & (z <= knit_top - collar_spec['roll'] * (k / reach) ** 2)
        wall &= ~shaped[:, j, :] & raw[:, j, :] & ~box[:, j, :]
        shaped[:, j, :] |= wall
        knit_cells += int(wall.sum())
    print(f'  hat band rolled under with {rolled} cells; knit collar {knit_cells} cells')
    # The cells' outer faces, made one closed surface at the cells' own size and smoothed.
    verts, quads = voxel_surface(shaped, xs, heights, depths, step)
    blocks = B['make_object']('head cells', verts, [tuple(q) for q in quads], {}, np.zeros((len(quads) * 4, 2)))
    activate(blocks)
    blocks.data.remesh_voxel_size = step
    bpy.ops.object.voxel_remesh()
    trim_islands(blocks)
    smooth = blocks.modifiers.new('smooth', 'LAPLACIANSMOOTH')
    smooth.iterations, smooth.lambda_factor, smooth.use_volume_preserve = carve['smooth'], 1., True
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    # Smoothing fills the small hollow under her lower lip and rounds the corner under her nose. Down the middle of
    # her face the front of the surface is moved back to the side photograph's outline, the move fading out to
    # nothing 12 mm either side (spec 'profile_true': from this height to this one, that width, and the most moved).
    low_true, high_true, width_true, most = carve['profile_true']
    co = np.empty(len(blocks.data.vertices) * 3)
    blocks.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    bands = np.arange(low_true, high_true, step)
    middle_front = np.full(len(bands), np.nan)
    for b, z in enumerate(bands):
        sel = (np.abs(co[:, 0]) < .004) & (np.abs(co[:, 2] - z) < step / 2)
        if sel.any():
            middle_front[b] = (-co[sel, 1]).max()
    known = ~np.isnan(middle_front)
    middle_front = np.interp(bands, bands[known], middle_front[known])
    target = np.interp(bands, heights, front_edge)
    # The move is smoothed a little with height (about 2 mm), so no one level's measure moves the surface on its
    # own; smoothed over a centimetre it no longer reached the bridge of her nose.
    move = np.clip(target - middle_front, -most, most)
    weights = np.exp(-.5 * (np.arange(-6, 7) / 1.) ** 2)
    move = np.convolve(np.pad(move, 6, mode='edge'), weights / weights.sum(), 'valid')
    reach = np.clip(1 - np.abs(co[:, 0]) / width_true, 0, 1) ** 2
    ends = np.clip(np.minimum(co[:, 2] - low_true, high_true - co[:, 2]) / .006, 0, 1)
    shift = np.interp(co[:, 2], bands, move) * reach * ends
    # Only the front of the surface moves, fading out from 10 to 16 mm behind the middle line.
    front_part = np.clip((-co[:, 1] - np.interp(co[:, 2], bands, middle_front) + .016) / .006, 0, 1)
    co[:, 1] -= shift * front_part
    blocks.data.vertices.foreach_set('co', co.ravel())
    blocks.data.update()
    print(f'  profile moved back to the photograph by up to {np.abs(move).max() * 1000:.1f} mm')
    # Thinned now to the near level's count, and kept so: the picture is painted onto these very faces. No point is
    # held still: held points down the middle of her face folded the faces round them into a zigzag of small creases
    # from her brim to her chin, which drew a pale streak and dark dashes across her brow. Her outline is put back
    # before thinning (above) instead.
    activate(blocks)
    blocks.data.calc_loop_triangles()
    thin = blocks.modifiers.new('thin', 'DECIMATE')
    thin.ratio = min(1, spec['head_triangles'][0] / len(blocks.data.loop_triangles))
    thin.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=thin.name)
    mesh = blocks.data
    verts = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', verts)
    verts = verts.reshape(-1, 3)
    faces = [tuple(poly.vertices) for poly in mesh.polygons]
    bpy.data.objects.remove(blocks, do_unlink=True)
    influence = np.clip((verts[:, 2] - collar - .012) / max(.01, chin - collar - .012), 0, 1)
    obj = B['make_object']('head', verts, faces, {'head': influence, 'neck': 1 - influence},
                           np.zeros((sum(len(f) for f in faces), 2)))
    # Her head's picture is laid out so no two surfaces share a pixel. A picture wrapped round her by angle and
    # height cannot do that here: the flaps hang outside her jaw at the same angle and height, and the underside of
    # her chin lies flat across the wrap. Her face is one piece, drawn as the front photograph sees it, so no seam
    # crosses it.
    activate(obj)
    bpy.ops.object.mode_set(mode='EDIT')
    work = bmesh.from_edit_mesh(obj.data)
    layer = work.loops.layers.uv.active
    low_face, high_face, ahead_of = carve['face_front']
    turn = math.cos(math.radians(carve['face_piece']))
    front_faces = set()
    work.faces.ensure_lookup_table()
    region = set()
    for f in work.faces:
        c = f.calc_center_median()
        # A face that looks downward under her chin and jaw would lie over her neck in a front view. Above her jaw
        # (spec 'face_fold') a face turned down a little (a small step left on her brow or under her lip) stays in
        # the piece: left out, each was a piece of its own whose edges drew a dark dash across her face.
        if low_face < c.z < high_face and -c.y > ahead_of and (f.normal.z > -.4 or c.z > carve['face_fold']):
            region.add(f.index)
            if -f.normal.y > turn or (c.z > carve['face_fold'] and f.normal.z < 0 and -f.normal.y > .2 and
                                      abs(f.normal.x) < .6):
                front_faces.add(f.index)
    # Small holes in the piece (a face turned a little further on her nose or along her profile) are filled, since
    # each would be a tiny piece of its own whose edges show as a seam.
    for _ in range(3):
        add = [i for i in region - front_faces if -work.faces[i].normal.y > 0 and
               sum(g.index in front_faces for e in work.faces[i].edges for g in e.link_faces if g.index != i) >= 2]
        front_faces.update(add)
    # Each flap's outer and inner faces are drawn as the side photograph sees them, apart from each other. The rest
    # of her head is one piece, wrapped by direction round a point inside it (spec 'wrap_centre'): away from the
    # flaps nothing on her head lies behind anything else as seen from there, and the join is at the back.
    out_flap, _, ahead_flap = carve['flap_zone'][:3]
    centre = Vector(carve['wrap_centre'])
    pieces = {'face': 0, 'flaps': 0, 'collar': 0, 'wrapped': 0}
    # The knitted collar's faces: outside her neck and no higher than the collar's top at their angle round it.
    collar_radius = max(flaps['neck']) + collar_spec['thickness']
    collar_faces = set()

    def in_collar(c):
        x, f = abs(c.x), -c.y - collar_spec['centre']
        if x > out_flap or (x / flaps['neck'][0]) ** 2 + (f / .030) ** 2 < 1.15 ** 2:
            return False
        angle = math.atan2(x, f)
        if angle <= math.pi / 2:
            top = float(np.interp(x, front_x, front_h))
        else:
            top = collar_spec['side'] + (collar_spec['back'] - collar_spec['side']) * float(
                B['smooth'](math.pi / 2, math.pi, angle))
        return c.z <= top + .004
    for f in work.faces:
        c = f.calc_center_median()
        if f.index in front_faces:
            pieces['face'] += 1
            for loop in f.loops:
                loop[layer].uv = (loop.vert.co.x, loop.vert.co.z)
        elif abs(c.x) > out_flap + .004 and -c.y < ahead_flap and c.z < carve['plate']['top']:
            pieces['flaps'] += 1
            side = 1 if c.x > 0 else -1
            outer = f.normal.x * side > 0
            n = f.normal
            # A flap's rims (its front and back edges, its top against the band) face another way, and drawn as the
            # side photograph sees the flap they were squeezed to a line and drew stripes: each is drawn as seen
            # along the way it faces.
            if abs(n.y) > abs(n.x) and abs(n.y) >= abs(n.z):
                for loop in f.loops:
                    loop[layer].uv = (loop.vert.co.x + (10. if n.y < 0 else 11.), loop.vert.co.z)
            elif abs(n.z) > abs(n.x):
                for loop in f.loops:
                    loop[layer].uv = (loop.vert.co.x + (12. if n.z > 0 else 13.), -loop.vert.co.y)
            else:
                for loop in f.loops:
                    co = loop.vert.co
                    loop[layer].uv = (-co.y * side + (1. if side > 0 else 2.) + (0. if outer else 2.), co.z)
        elif in_collar(c):
            # The knitted collar is unrolled round her neck: angle round it across, height up, and its top turned
            # outward so it is not drawn as a line.
            pieces['collar'] += 1
            collar_faces.add(f.index)
            spots = np.array([[math.atan2(l.vert.co.x, -l.vert.co.y - collar_spec['centre']), l.vert.co.z,
                               math.hypot(l.vert.co.x, -l.vert.co.y - collar_spec['centre'])] for l in f.loops])
            if spots[:, 0].max() - spots[:, 0].min() > math.pi:
                spots[spots[:, 0] < 0, 0] += 2 * math.pi
            for loop, (a, z, r) in zip(f.loops, spots):
                loop[layer].uv = (a * collar_radius + 8., z + max(0., collar_radius - r))
        else:
            pieces['wrapped'] += 1
            spots = []
            for loop in f.loops:
                rel = loop.vert.co - centre
                spots.append([math.atan2(rel.x, -rel.y), math.atan2(rel.z, math.hypot(rel.x, rel.y))])
            spots = np.array(spots)
            if spots[:, 0].max() - spots[:, 0].min() > math.pi:
                spots[spots[:, 0] < 0, 0] += 2 * math.pi
            radius = carve['wrap_radius']
            for loop, (a, b) in zip(f.loops, spots):
                loop[layer].uv = (a * radius - 4., b * radius)
        f.select = True
    bmesh.update_edit_mesh(obj.data)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    print(f'  head picture: {pieces} faces')
    # The knitted hat and flaps repeat one knit, so their pieces are drawn smaller than her face's, and the pieces
    # are packed again, turned to fit closely.
    work = bmesh.from_edit_mesh(obj.data)
    layer = work.loops.layers.uv.active
    island = {f: f.index for f in work.faces}

    def find(f):
        while island[f] != f.index:
            f = work.faces[island[f]]
        return f
    work.faces.ensure_lookup_table()
    for edge in work.edges:
        if len(edge.link_faces) != 2:
            continue
        a, b = edge.link_faces
        ends = [[l[layer].uv.copy() for l in f.loops if l.vert in edge.verts] for f in (a, b)]
        if all(any((p - q).length < 1e-5 for q in ends[1]) for p in ends[0]):
            ra, rb = find(a), find(b)
            if ra != rb:
                island[ra] = rb.index
    groups = {}
    for f in work.faces:
        groups.setdefault(find(f).index, []).append(f)
    print(f'  head picture: {len(groups)} pieces')
    knit_scale = carve['plate']['knit_picture']
    for members in groups.values():
        centre = np.mean([f.calc_center_median()[:] for f in members], axis=0)
        flap = abs(centre[0]) > carve['flap_zone'][0] and -centre[1] < carve['flap_zone'][2]
        knit_collar = sum(f.index in collar_faces for f in members) * 2 > len(members)
        if centre[2] > carve['plate']['hat_from'] or flap or knit_collar:
            uvs = [l[layer] for f in members for l in f.loops]
            middle = sum((u.uv for u in uvs), Vector((0, 0))) / len(uvs)
            for u in uvs:
                u.uv = middle + (u.uv - middle) * knit_scale
    bmesh.update_edit_mesh(obj.data)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=.006, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    # The picture's side in metres, so that her face (not the knit) is drawn at the head's own detail.
    positions, _, uv = B['triangles'](obj)
    middle = positions.mean(axis=1)
    face = (middle[:, 2] <= carve['plate']['hat_from']) & ~((np.abs(middle[:, 0]) > carve['flap_zone'][0]) &
                                                         (-middle[:, 1] < carve['flap_zone'][2]))
    face &= ~np.array([in_collar(Vector(m)) for m in middle])
    area = lambda p: np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=-1).sum() / 2
    uv3 = np.concatenate([uv, np.zeros((len(uv), 3, 1))], axis=-1)
    side = float(math.sqrt(area(positions[face]) / max(area(uv3[face]), 1e-9)))
    spec['head_label'] = len(person.parts)
    person.parts.append({'name': 'head', 'object': obj, 'size': (side, side), 'density': head.get('density', 2.3),
                         'shots': shots})
    person.joints['neck'] = np.array([0., .005, collar + .008])
    person.joints['head'] = np.array([0., .005, chin + .014])
    print(f'  head: {len(faces)} faces carved from {int(shaped.sum())} cells of {step * 1000:.0f} mm, '
          f'its picture {side:.3f} m square')

    # A short neck inside the collar keeps it filled when the head turns: the head builder's ring, drawn to her own
    # neck at its top and wide enough at its foot to fill the jacket's collar.
    levels = ((collar - .012, spec['inner_neck']['foot']), (chin + .005, spec['inner_neck']['top']))
    angles = np.arange(16) * (2 * math.pi / 16)
    ring = []
    for z, (half, throat) in levels:
        ring += [(half * math.cos(a), .005 + (throat + .005) * math.sin(a), z) for a in angles]
    faces = [(16 * r + i, 16 * r + (i + 1) % 16, 16 * (r + 1) + (i + 1) % 16, 16 * (r + 1) + i)
             for r in range(len(levels) - 1) for i in range(16)]
    inner = B['make_object']('inner neck', np.array(ring), faces, {'neck': np.ones(len(ring))},
                             np.zeros((len(faces) * 4, 2)))
    size = B['wrap'](inner, np.zeros(3), np.array([0., 0., 1.]), np.array([1., 0., 0.]), np.array([0., -1., 0.]), 1.1)
    person.parts.append({'name': 'inner neck', 'object': inner, 'size': size, 'span': 1.1, 'shots': shots})
    return shots


def hug_collar(person, spec, cap_faces):
    """Draw the jacket's collar in round the knit at its top (spec 'jacket_collar'), its closing lid with it. The
    jacket's outline at its top is as square and as wide as the body photograph's collar, and showed behind the knit
    as a squared band."""
    rule = spec['jacket_collar']
    centre = np.array([0., -spec['knit_collar']['centre']])
    store = person.caps
    used = sorted({i for face in store['faces'][cap_faces[0]:cap_faces[1]] for i in face})
    around = (len(used) - 1) // 2
    ring, inner = used[:around], used[around:2 * around]
    ring_co = np.array([store['verts'][i] for i in ring], float)
    ring_angle = np.arctan2(ring_co[:, 0] - centre[0], ring_co[:, 1] - centre[1])
    order = np.argsort(ring_angle)
    angles = np.concatenate([ring_angle[order] - 2 * math.pi, ring_angle[order], ring_angle[order] + 2 * math.pi])
    tops = np.tile(ring_co[order, 2], 3)

    def pulled(co, full=False):
        rel = co[:, :2] - centre
        r = np.linalg.norm(rel, axis=1)
        angle = np.arctan2(rel[:, 0], rel[:, 1])
        if full:
            h = np.ones(len(co))
        else:
            h = np.clip(1 - (np.interp(angle, angles, tops) - co[:, 2]) / rule['fade'], 0, 1)
            h = h * h * (3 - 2 * h)
        c, s = np.abs(np.sin(angle)), np.abs(np.cos(angle))
        target = 1 / ((c / rule['half']) ** rule['power'] + (s / rule['deep']) ** rule['power']) ** (1 / rule['power'])
        new_r = r - np.maximum(0., r - target) * h
        out = co.copy()
        out[:, :2] = centre + rel * (new_r / np.maximum(r, 1e-9))[:, None]
        return out
    jacket = next(part['object'] for part in person.parts if part['name'] == 'jacket')
    co = np.empty(len(jacket.data.vertices) * 3)
    jacket.data.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    moved = pulled(co)
    jacket.data.vertices.foreach_set('co', moved.ravel())
    jacket.data.update()
    new_ring = pulled(ring_co, True)
    for k, i in enumerate(ring):
        store['verts'][i] = new_ring[k]
    for k, i in enumerate(inner):
        store['verts'][i] = np.array(store['verts'][i], float) + (new_ring[k] - ring_co[k]) * spec['shells'][0]['caps']['top'][0]
    hub = used[-1]
    store['verts'][hub] = np.array(store['verts'][hub], float) + np.append((new_ring - ring_co).mean(0)[:2], 0.)
    print(f'  jacket collar drawn in round the knit: points moved up to '
          f'{np.linalg.norm(moved - co, axis=1).max() * 1000:.0f} mm')


def build_wim(key, spec):
    started = time.time()
    print(f'{key}: dressed from {spec["photos"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    person = B['Person'](key, spec)
    mend_profile(person, spec)
    base = B['Base'](spec['base'])
    spec['hands']['scale'] = hand_scale(base, spec['hand_length'])
    print(f'  hand scale {spec["hands"]["scale"]:.3f}')
    head_shots = carve_head(person, spec)
    B['add_hands'](person, base)
    for shell in spec['shells']:
        for side in ('LR' if shell.get('sides') else ('',)):
            first = len(person.caps['faces'])
            (B['column'] if shell['kind'] == 'column' else B['limb'])(person, shell, side)
            if shell['name'] == 'jacket':
                collar_faces = (first, len(person.caps['faces']))
    hug_collar(person, spec, collar_faces)
    image, caps = B['paint'](person)
    repaint_head(image, person, spec)
    finish_picture(image, person, spec, (caps, *collar_faces))
    B['fit_rest_pose'](person, caps)
    material = bpy.data.materials.new(key + ' photographs')
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = 0
    shader.inputs['Roughness'].default_value = .9
    texture = material.node_tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    material.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    objects = [part['object'] for part in person.parts] + [caps]
    for index, obj in enumerate(objects):
        obj.data.materials.append(material)
        attr = obj.data.attributes.new('photo_part', 'INT', 'FACE')
        attr.data.foreach_set('value', [index] * len(obj.data.polygons))
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    body = objects[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    near, far = closed_levels(body, key, spec, material, part_rects(person, spec), spec['head_label'])
    gap = profile_gap(near, head_shots['side'], spec)
    gap['headTriangles'] = spec['head_triangles']
    print('PROFILE GAP ' + json.dumps(gap))
    near['profileGapMm'], near['profileGapMeanMm'], near['profileGapAt'] = gap['largestMm'], gap['meanMm'], gap['at']
    jaw = jaw_gap(near, spec)
    print('JAW GAP ' + json.dumps(jaw))
    near['jawGapMm'], near['jawGapMeanMm'], near['jawGapAt'] = jaw['largestMm'], jaw['meanMm'], jaw['at']
    rig = make_rig(key, person.joints, B['STORY_RIG'], (near, far))

    # The arm check of tools/test-people-bodies.mjs, at the source: no point follows an arm joint and another one.
    for level in (near, far):
        arm_groups = {g.index for g in level.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
        mixed = sum(1e-4 < sum(g.weight for g in v.groups if g.group in arm_groups) < sum(g.weight for g in v.groups) - 1e-4
                    for v in level.data.vertices)
        assert not mixed, f'{level.name}: {mixed} points follow both an arm joint and another joint'

    add_clips(rig, near)
    set_pose(rig, led_by_hand(0))
    bpy.context.view_layer.update()
    wrist = rig.matrix_world @ rig.pose.bones['hand.R'].head
    evaluated = near.evaluated_get(bpy.context.evaluated_depsgraph_get())
    floor = min((evaluated.matrix_world @ v.co).z for v in evaluated.data.vertices)
    print('LED HAND wrist height %.3f, out %.3f, ahead %.3f' % (wrist.z - floor, wrist.x, -wrist.y))
    set_pose(rig, {})
    bpy.context.view_layer.update()

    counts = {}
    for name, level in (('near', near), ('far', far)):
        level.data.calc_loop_triangles()
        counts[name] = len(level.data.loop_triangles)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (rig, near, far):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=True, export_skins=True, export_extras=True,
                              export_image_format='JPEG', export_image_quality=spec['quality'])
    size = target.stat().st_size
    tall = max(v.co.z for v in near.data.vertices) - min(v.co.z for v in near.data.vertices)
    print('WIM BODY ' + json.dumps({'file': str(target), 'bytes': size, 'nearTriangles': counts['near'],
                                    'farTriangles': counts['far'], 'height': round(tall, 3),
                                    'joints': {k: [round(float(c), 3) for c in v] for k, v in person.joints.items()},
                                    'seconds': round(time.time() - started, 1)}))
    if args.render:
        far.hide_render = True
        review(key, near, rig, Path(args.render), 'TEXTURE')
    assert counts['near'] <= spec['max_near'] and counts['far'] <= spec['max_far'], f'{key}: over the crew limits'
    assert size <= spec['max_bytes'], f'{key}: {size} bytes is larger than Vesper\'s file'


# ---------------------------------------------------------------------------
# Plain bodies from the child's table

def make_plain_body(key, fit, spec):
    mesh = bpy.data.meshes.new('skin-' + key)
    mesh.from_pydata([tuple(v) for v in fit.verts], [], fit.base.faces)
    mesh.update()
    body = bpy.data.objects.new('skin-' + key, mesh)
    bpy.context.scene.collection.objects.link(body)
    for joint, values in fit.story_weights.items():
        if values.max() <= 1e-4:
            continue
        group = body.vertex_groups.new(name=joint)
        for i in np.nonzero(values > 1e-4)[0]:
            group.add([int(i)], float(values[i]), 'REPLACE')
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    count = sum(len(f) - 2 for f in fit.base.faces)
    if count > spec['triangles']:
        modifier = body.modifiers.new('thin', 'DECIMATE')
        modifier.ratio = spec['triangles'] / count
        modifier.use_collapse_triangulate = True
        modifier.use_symmetry = True
        modifier.symmetry_axis = 'X'
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.modifier_apply(modifier='thin')
    material = bpy.data.materials.new(key + ' plain grey')
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = GREY
    shader.inputs['Roughness'].default_value = .85
    body.data.materials.append(material)
    return body


def build_plain(key, spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = table.Base(spec['base'], LIBRARY, CACHE)
    row = table.AGES[spec['age']] if spec['age'] else None
    fit = table.Fit(base, row, spec['height']).adjust()
    body = make_plain_body(key, fit, spec)
    rig = make_rig(key, fit.joints, table.STORY_RIG, (body,))
    body.data.calc_loop_triangles()
    count = len(body.data.loop_triangles)
    folder = root / spec['folder'] if 'folder' in spec else OUT
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (body, rig):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format='GLB', export_yup=True,
                              export_animations=False, export_skins=True)
    report = {'person': key, 'file': str(target), 'triangles': count, 'bytes': target.stat().st_size,
              'measured': fit.measures, 'corrections': {k: round(v, 4) for k, v in fit.corrections.items()}}
    if row:
        report['table'] = table.table_line(row, spec['height'], fit.measures)
    print('MEASURED ' + json.dumps(report))
    if args.render:
        review(key, body, rig, Path(args.render), 'MATERIAL')


def review(key, body, rig, folder, colour):
    """Plain pictures from the front, side and back, before the game's camera stand."""
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = colour
    scene.render.resolution_x, scene.render.resolution_y = 300, 520
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    small = key.startswith('wim')
    camera.data.ortho_scale = 1.36 if small else 1.95
    poses = {'stand': {}, 'walk': walk_angles(math.pi / 2), 'led': led_by_hand(.25), 'point': point(.5)}
    for pose_name, angles in poses.items():
        set_pose(rig, angles)
        bpy.context.view_layer.update()
        for angle in (0, 90, 180):
            a = math.radians(angle)
            camera.location = (5 * math.sin(a), -5 * math.cos(a), .62 if small else .9)
            camera.rotation_euler = (math.pi / 2, 0, a)
            scene.render.filepath = str(folder / f'{key}-{pose_name}-{angle}.png')
            bpy.ops.render.render(write_still=True)
    set_pose(rig, {})
    if small:
        # The head close, from five sides.
        bpy.context.view_layer.update()
        camera.data.ortho_scale = .42
        scene.render.resolution_x, scene.render.resolution_y = 300, 330
        for angle in (0, 50, 90, 140, 180):
            a = math.radians(angle)
            camera.location = (5 * math.sin(a), -5 * math.cos(a), 1.0)
            camera.rotation_euler = (math.pi / 2, 0, a)
            scene.render.filepath = str(folder / f'{key}-head-{angle}.png')
            bpy.ops.render.render(write_still=True)


wanted = args.only.split(',') if args.only else ['wim', 'base-woman']
if 'wim' in wanted:
    build_wim('wim', WIM)
for key, spec in PLAIN.items():
    if key in wanted:
        build_plain(key, spec)
