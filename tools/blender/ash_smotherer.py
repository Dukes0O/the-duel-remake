"""First fit of the lamp smotherer from his registered front, profile and back photographs."""
import math


def fitting(work_clothes, byte_limit):
    # Rows and front/rear columns are in the registered JPEGs. Profile columns in
    # this table face right, as the crew fitter expects (1023 minus the source x).
    shells = work_clothes(304, 1038, 273, 710, 1080, 1458)
    coat = shells[0]
    coat.update(tuck=(.012, (.995, .995)), slits={'back': 900}, vent=.014)
    return {
        'out': 'ash-smotherer.glb', 'base': 'Male',
        'base_facts': {'chin': 1.575, 'sides': {'l': 'R', 'r': 'L'}},
        'photos': 'night-1/ash-smotherer-{}.jpg',
        'sheet': 'tools/blender/references/night-1/ash-smotherer-front.jpg',
        'crown': 72, 'sole': 1464, 'height': 1.89, 'rig_width': .94, 'reverse_profile': True,
        'crops': {'front': (0, 1024, 510), 'left': (0, 1024, 561), 'rear': (0, 1024, 511)},
        'arms': {
            'L': {'seam': (390, 298), 'armpit': (379, 510), 'bend': (335, 585), 'gap': (240, 769)},
            'R': {'seam': (625, 298), 'armpit': (644, 510), 'bend': (690, 585), 'gap': (785, 769)},
        },
        'reach': 20, 'arm_rows_to': 825, 'tip_row': 805,
        'arm_centres': {
            'L': [(332,366),(380,344),(435,315),(500,299),(550,285),(590,248),(650,203),(705,158),(750,137),(805,117)],
            'R': [(332,657),(380,680),(435,707),(500,725),(550,737),(590,772),(650,819),(705,865),(750,886),(805,907)],
        },
        'arm_depth': [(334,566,464),(380,564,454),(435,563,448),(480,562,452),(520,562,456),
                      (553,563,461),(595,568,470),(650,573,480),(705,581,492),(750,605,511),(805,614,527)],
        'rest_arm_degrees': {'L': 27., 'R': -27.},
        'trunk_back': [(295,474),(341,466),(420,458),(484,461),(550,472),(600,485)],
        'torso_depth': [(290,476,628),(345,464,630),(435,457,654),(510,459,663),(578,482,669),
                        (650,474,672),(750,459,690),(885,446,697),(950,441,704),(1038,447,700)],
        'hip_outline': [(600,393,630),(650,368,653),(750,344,669),(830,330,677),(950,320,690),(1010,318,692)],
        'even': (1080, 9), 'collar_bind': True,
        'head': {'density': 2.8, 'oval': .992, 'hood_fall': .065, 'chin': 274, 'neck_to': 309,
                 'close': {'front': (501,66,875), 'side': (499,73,868)}},
        'hands': {'scale': 1.02, 'curl': .69, 'glove': 0., 'photo': {
            'front': {'L': (91,687,192,820), 'R': (833,688,934,820)},
            'rear': {'L': (843,682,941,817), 'R': (82,684,176,817)},
            'left': (505,688,623,819)}},
        'shells': shells,
        'fittings': [('wet sack roll', 680, 328, 162, 177, 314, 512, 2., 'chest')],
        # The upper loop crosses the wet roll and meets the knot below the left shoulder.
        # The coordinates follow the rear photograph from the neck across its visible spiral.
        'rope': [([(424,298,491),(387,319,451),(329,342,378),(278,359,340),(248,362,350)], .008),
                 ([(418,315,492),(373,350,445),(322,380,388),(272,398,370),(253,382,353)], .007)],
        'solid_limbs': ('L', 'R'), 'near_parts': (4090, 1080), 'atlas': 1024,
        'max_triangles': 6500, 'max_bytes': byte_limit,
    }


def thrower_fitting(work_clothes, byte_limit):
    # Coordinates come from the registered elevations. Profile x increases towards the nose.
    top = work_clothes(301, 842, 256, 735, 942, 1459)
    top[0].update(tuck=(.018, (.995, .99)), vent=.010)
    return {
        'out': 'ash-thrower.glb', 'base': 'Male',
        'base_facts': {'chin': 1.575, 'sides': {'l': 'R', 'r': 'L'}},
        'photos': 'night-1/ash-thrower-{}.jpg',
        'sheet': 'tools/blender/references/night-1/ash-thrower-front.jpg',
        'crown': 72, 'sole': 1464, 'height': 1.68, 'rig_width': 1.16, 'reverse_profile': True,
        'crops': {'front': (0,1024,504), 'left': (0,1024,485), 'rear': (0,1024,512)},
        'arms': {'L': {'seam': (337,328), 'armpit': (327,541), 'bend': (291,604), 'gap': (194,710)},
                 'R': {'seam': (685,328), 'armpit': (682,541), 'bend': (724,604), 'gap': (807,710)}},
        'reach': 13, 'arm_rows_to': 839, 'tip_row': 826,
        'arm_centres': {
            'L': [(351,324),(399,308),(461,281),(520,246),(578,224),(630,190),(670,168),(716,128),(774,102),(826,88)],
            'R': [(351,700),(399,717),(461,744),(520,779),(578,792),(630,808),(670,849),(716,879),(774,919),(826,937)]},
        'arm_depth': [(350,540,438),(400,557,439),(460,566,454),(520,571,454),(580,565,455),
                      (630,566,465),(670,566,475),(716,584,476),(774,584,474),(826,563,475)],
        'rest_arm_degrees': {'L': 24., 'R': -24.},
        'trunk_back': [(301,365),(350,341),(405,336),(470,334),(530,337),(590,339),(670,335),(750,323),(838,329)],
        'torso_depth': [(301,365,557),(350,341,582),(405,336,610),(470,334,626),(530,337,644),
                        (590,339,653),(670,335,663),(750,323,671),(838,329,664)],
        'hip_outline': [(540,326,679),(585,325,685),(631,319,691),(701,312,692),(748,300,705),(821,292,714)],
        'even': (951,7), 'collar_bind': True,
        'head': {'density': 2.8, 'oval': .993, 'chin': 259, 'neck_to': 294,
                 'close': {'front': (513,20,851), 'side': (489,23,814)}},
        'hands': {'scale': 1.06, 'curl': .67, 'glove': .006,
                  'photo': {'front': {'L': (38,681,192,835), 'R': (812,680,984,838)},
                            'rear': {'L': (818,680,972,836), 'R': (45,682,203,838)},
                            'left': (448,686,582,840)}},
        'shells': top,
        'fittings': [('ash sack one',393,432,121,146,592,675,2.,'chest'),
                     ('ash sack two',472,484,106,141,609,692,2.,'chest'),
                     ('ash sack three',555,532,93,113,628,701,2.,'chest'),
                     ('ash sack four',629,578,78,108,640,697,2.,'chest'),
                     ('left-goggle',472,100,48,42,551,580,2.,'head'),
                     ('right-goggle',534,100,48,42,551,580,2.,'head')],
        'solid_limbs': ('L','R'), 'near_parts': (4130,1040), 'atlas': 1024,
        'max_triangles': 6500, 'max_bytes': byte_limit,
    }


# Times are seconds. The fall lasts 24 frames at 24 Hz; the lying pose holds its final key.
DURATIONS = {'idle': 2, 'walk': 1, 'sprint': .65, 'turn': .5, 'raise-arm': .5,
             'strike': .25, 'struck': .3, 'fall': 1., 'lying': 1., 'climb': 1., 'smother': .8}


def pose(clip, t, rotate, body='smotherer'):
    """Set the non-locomotion joints. The exporter plants the lowest skin vertex at each key."""
    def ease(start, end, time=t):
        x = min(1., max(0., (time-start)/(end-start)))
        return x*x*(3.-2.*x)

    if clip in ('fall', 'lying'):
        phase = 1. if clip == 'lying' else t
        heavy = body == 'thrower'
        buckle = ease(0., .21 if heavy else .18, phase) * (1.-ease(.37 if heavy else .36, .90, phase))
        if heavy:
            buckle *= 1.09
        hip = ease(.14 if heavy else .17, .76 if heavy else .83, phase)
        shoulder = ease(.34, .91, phase)
        head = ease(.52, 1., phase)
        hip_bend = ease(.14,.34,phase)*(1.-ease(.38,.84,phase))
        arms_catch = ease(.34,.59,phase)*(1.-shoulder)
        neck_catch = ease(.52,.73,phase)*(1.-head)
        # The neutral rig faces -Y in Blender. Negative root pitch lets the back descend first.
        rotate('root', -1.52*hip)
        rotate('pelvis', .16*hip_bend)
        rotate('chest', -.15*hip_bend-.11*(hip-shoulder))
        rotate('neck', -.23*neck_catch)
        rotate('head', -.09*neck_catch, .09*head)
        for suffix, side in [('L',-1), ('R',1)]:
            rotate('thigh.'+suffix, (1.10 if side < 0 else .94)*buckle)
            rotate('shin.'+suffix, -(1.73 if side < 0 else 1.48)*buckle-.08*hip)
            rotate('foot.'+suffix, -.42*hip+.48*buckle)
            rotate('upper_arm.'+suffix, -.64*arms_catch-.17*head, 0, side*.66*shoulder)
            rotate('forearm.'+suffix, -.36*arms_catch-.10*head)
    elif clip == 'throw':
        # Draw the loaded hand back, drive the shoulder over, then follow through.
        lift = ease(0,.42)*(1.-ease(.44,.81))
        release = ease(.43,.75)
        recovery = 1.-ease(.76,1.)
        rotate('chest', -.16*lift+.20*release*recovery, 0, .30*lift-.37*release*recovery)
        rotate('upper_arm.R', -.48*lift-2.10*release*recovery, -.14*lift, .98*lift)
        rotate('forearm.R', -1.65*lift-.20*release*recovery)
        rotate('upper_arm.L', -.35*lift-.24*release*recovery, 0, -.34*lift)
        rotate('thigh.L', .21*lift)
        rotate('shin.L', -.39*lift)
    elif clip in ('raise-arm', 'strike'):
        wind = ease(0,1) if clip == 'raise-arm' else 1.-ease(0,.82)
        swing = 0. if clip == 'raise-arm' else ease(0,.65)
        rotate('chest', -.07*wind, 0, .28*wind-.30*swing)
        rotate('upper_arm.R', -.65*wind-1.34*swing, 0, .70*wind)
        rotate('forearm.R', -1.44*wind-.25*swing)
        rotate('upper_arm.L', -.28*wind-.20*swing, 0, -.22*wind)
    elif clip == 'struck':
        recoil = math.sin(t*math.pi)
        rotate('chest', .27*recoil, 0, -.11*recoil)
        rotate('head', .13*recoil)
        rotate('forearm.L', -.33*recoil)
        rotate('forearm.R', -.23*recoil)
    elif clip == 'turn':
        look = math.sin(t*math.pi)
        rotate('chest', 0, .18*look)
        rotate('head', 0, .30*look)
    elif clip in ('climb','smother'):
        settle = ease(0,1) if clip == 'climb' else 1.
        wave = math.sin(t*math.tau)
        rotate('chest', -.19*settle)
        for suffix, sign in [('L',-1),('R',1)]:
            reach = settle*(1.75 + sign*.14*wave)
            rotate('upper_arm.'+suffix, -reach, 0, sign*.20*settle)
            rotate('forearm.'+suffix, (-.63+sign*.18*wave)*settle)
            rotate('thigh.'+suffix, (.46+sign*.28*wave)*settle)
            rotate('shin.'+suffix, (-.72-sign*.30*wave)*settle)


def reach_burner(rig, clip, phase):
    """Bake both reaching wrists against the sides of the measured gate lantern."""
    if clip not in ('climb', 'smother'):
        return
    import bpy
    from mathutils import Matrix, Vector

    def aim(bone, end, destination):
        start = bone.head.copy()
        rotation = (end-start).rotation_difference(destination-start).to_matrix().to_4x4()
        bone.matrix = Matrix.Translation(start) @ rotation @ Matrix.Translation(-start) @ bone.matrix
        bpy.context.view_layer.update()

    blend = 1. if clip == 'smother' else phase*phase*(3.-2.*phase)
    inverse = rig.matrix_world.inverted()
    bpy.context.view_layer.update()
    for side, sign in [('L', -1), ('R', 1)]:
        upper, lower, hand = [rig.pose.bones[name+'.'+side] for name in ('upper_arm','forearm','hand')]
        root = upper.head.copy()
        wave = math.sin(phase*math.tau)*sign
        # The mount stands 0.660 m from the burner. The wrist stays back from
        # its face by the palm and fingers. Each hand works on its own side.
        wrist = inverse @ Vector((sign*(.152+.013*wave), -.570-.015*wave, 1.55+.034*wave))
        wrist = hand.head.lerp(wrist, blend)
        first = (lower.head-root).length
        second = (hand.head-lower.head).length
        direction = (wrist-root).normalized()
        distance = max(abs(first-second)+.001, min((wrist-root).length, first+second-.001))
        along = (first*first-second*second+distance*distance)/(2*distance)
        outside = inverse @ Vector((sign*.37, -.23, 1.25))-root
        outside -= direction*outside.dot(direction)
        elbow = root+direction*along+outside.normalized()*math.sqrt(max(0.,first*first-along*along))
        aim(upper, lower.head.copy(), elbow)
        aim(lower, hand.head.copy(), root+direction*distance)


def compress_atlas(png):
    """Keep the full photo and PNG metadata, and compress its existing scanlines losslessly."""
    import struct
    import zlib
    signature = b'\x89PNG\r\n\x1a\n'
    if not png.startswith(signature):
        raise ValueError('Expected the packed photo atlas as PNG')
    chunks = []
    at = len(signature)
    while at < len(png):
        length, kind = struct.unpack_from('>I4s', png, at)
        chunks.append((kind, png[at+8:at+8+length]))
        at += 12+length
    image = zlib.compress(zlib.decompress(b''.join(data for kind, data in chunks if kind==b'IDAT')), 9)
    result = bytearray(signature)
    for kind, data in chunks:
        if kind == b'IDAT':
            if image is None:
                continue
            data, image = image, None
        result.extend(struct.pack('>I', len(data))+kind+data+struct.pack('>I', zlib.crc32(kind+data)))
    return bytes(result)
