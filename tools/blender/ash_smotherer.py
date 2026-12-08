"""First fit of the lamp smotherer from his registered front, profile and back photographs."""
import math


def fitting(work_clothes, byte_limit):
    # Rows and front/rear columns are in the registered JPEGs. Profile columns in
    # this table face right, as the crew fitter expects (1023 minus the source x).
    shells = work_clothes(304, 1038, 273, 710, 1080, 1458)
    # Set the short sleeve from its own upper-arm cloth. On the sack side the
    # front silhouette also contains the roll and must not set the sleeve width.
    shells[1].update(ball=((.032,.20),(.026,.52),(.015,.80),(.006,.95)),
                     drape=((0,.050,.044),(.065,.055,.049),(.135,.058,.052),
                            (.205,.062,.054),(.255,.067,.058),(.28,.061,.054)),
                     deepest=1.20)
    coat = shells[0]
    coat.update(tuck=(.012, (.995, .995)), slits={'back': 900}, vent=.014)
    return {
        'out': 'ash-smotherer.glb', 'base': 'Male',
        'base_facts': {'chin': 1.575, 'sides': {'l': 'R', 'r': 'L'}},
        # Clean upper-back cloth, clear of the diagonal rope and the rolled sack.
        'coat_flank': ('rear', (538, 382, 611, 491)),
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
        'fittings': [('wet sack roll', 610, 373, 177, 147, 302, 454, 2., 'chest')],
        'ash_shades': {'top':.66, 'armL':.71, 'armR':.71, 'legL':.76,
                       'legR':.76, 'head':.79, 'wet sack roll':.42, 'wet sack spiral':.43},
        # Rear-photo x, height row and forward-facing profile x follow the rope
        # from the knot across the wet sack, over the shoulder and down the chest.
        'rope': [([(463,327,477),(437,320,435),(402,317,388),(355,321,355),
                   (323,344,361),(318,369,388)], .007),
                 ([(459,341,485),(425,354,438),(387,376,393),(348,390,365),
                   (321,389,369),(315,375,394)], .007),
                 ([(444,329,471),(417,304,517),(402,304,558),(403,324,598),
                   (420,361,623),(452,425,645),(491,500,661),(525,561,658),
                   (553,626,660)], .006)],
        'solid_limbs': ('L', 'R'), 'near_parts': (4090, 1080), 'atlas': 1024,
        'max_triangles': 6500, 'max_bytes': byte_limit,
    }


def thrower_fitting(work_clothes, byte_limit):
    # Coordinates come from the registered elevations. Profile x increases towards the nose.
    top = work_clothes(301, 842, 256, 735, 942, 1459)
    top[0].update(tuck=(.018, (.995, .99)), vent=.010)
    # His knitted shirt disappears inside the quilted vest at the shoulder.
    # Keep the outer shirt's bulk down at the elbow, where the cloth bunches.
    top[1].update(ball=((.029,.13),(.021,.49),(.013,.77),(.005,.94)),
                  drape=((0,.047,.044),(.055,.057,.052),(.115,.065,.056),
                         (.16,.067,.058)), deepest=1.28)
    return {
        'out': 'ash-thrower.glb', 'base': 'Male',
        'base_facts': {'chin': 1.575, 'sides': {'l': 'R', 'r': 'L'}},
        'photos': 'night-1/ash-thrower-{}.jpg',
        'sheet': 'tools/blender/references/night-1/ash-thrower-front.jpg',
        'crown': 72, 'sole': 1464, 'height': 1.68, 'rig_width': 1.16, 'reverse_profile': True,
        'crops': {'front': (0,1024,504), 'left': (0,1024,485), 'rear': (0,1024,512)},
        'arms': {'L': {'seam': (311,334), 'armpit': (327,541), 'bend': (291,604), 'gap': (194,710)},
                 'R': {'seam': (708,334), 'armpit': (682,541), 'bend': (724,604), 'gap': (807,710)}},
        'reach': 13, 'arm_rows_to': 839, 'tip_row': 826,
        'arm_centres': {
            'L': [(351,324),(399,308),(461,281),(520,246),(578,224),(630,190),(670,168),(716,128),(774,102),(826,88)],
            'R': [(351,700),(399,717),(461,744),(520,779),(578,792),(630,808),(670,849),(716,879),(774,919),(826,937)]},
        'arm_depth': [(350,540,438),(400,557,439),(460,566,454),(520,571,454),(580,565,455),
                      (630,566,465),(670,566,475),(716,584,476),(774,584,474),(826,563,475)],
        'rest_arm_degrees': {'L': 21., 'R': -21.},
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
        'goggle_surface': (.92,.05), 'goggle_tilt': 35.,
        'ash_shades': {'top':.64, 'armL':.67, 'armR':.67, 'legL':.76, 'legR':.76,
                       'head':.58, 'left-goggle':.38, 'right-goggle':.38},
        'fittings': [('ash sack one',393,432,121,146,592,675,2.,'chest'),
                     ('ash sack two',472,484,106,141,609,692,2.,'chest'),
                     ('ash sack three',555,532,93,113,628,701,2.,'chest'),
                     ('ash sack four',629,578,78,108,640,697,2.,'chest'),
                     ('left-goggle',472,100,48,42,540,568,2.,'head'),
                     ('right-goggle',534,100,48,42,540,568,2.,'head')],
        'solid_limbs': ('L','R'), 'near_parts': (4130,1040), 'atlas': 1024,
        'max_triangles': 6500, 'max_bytes': byte_limit,
    }


def raider_fitting(work_clothes, byte_limit):
    # Front, left and rear are this rider's registered 1,392-pixel elevations.
    jacket = work_clothes(301, 695, 248, 666, 814, 1457)
    jacket[0].update(tuck=(.015,(.98,.98)), vent=.006)
    jacket[1].update(ball=((.030,.16),(.021,.49),(.014,.78),(.006,.95)),
                     drape=((0,.046,.042),(.065,.052,.047),(.12,.055,.049),
                            (.155,.056,.051)))
    return {
        'out':'ash-raider.glb', 'base':'Male', 'base_facts':{'chin':1.575,'sides':{'l':'R','r':'L'}},
        'photos':'night-1/ash-raider-{}.jpg', 'sheet':'tools/blender/references/night-1/ash-raider-front.jpg',
        'crown':72, 'sole':1464, 'height':1.78, 'rig_width':1.0, 'reverse_profile':True,
        'crops':{'front':(0,1024,514),'left':(0,1024,496),'rear':(0,1024,512)},
        'arms':{'L':{'seam':(349,335),'armpit':(376,481),'bend':(303,569),'gap':(230,676)},
                'R':{'seam':(674,335),'armpit':(652,481),'bend':(719,569),'gap':(797,676)}},
        'reach':14, 'arm_rows_to':841, 'tip_row':817,
        'arm_centres':{'L':[(346,343),(394,325),(451,310),(515,295),(565,262),(623,235),(680,196),(728,158),(779,145),(817,123)],
                       'R':[(346,687),(394,702),(451,719),(515,732),(565,762),(623,791),(680,830),(728,865),(779,888),(817,900)]},
        'arm_depth':[(346,536,409),(394,536,410),(451,525,409),(515,518,417),(565,518,420),
                     (623,529,425),(680,528,433),(728,532,433),(779,533,435),(817,532,430)],
        'rest_arm_degrees':{'L':24.,'R':-24.},
        'trunk_back':[(301,407),(335,389),(375,380),(430,380),(475,386),(530,395),(589,411),(635,408),(695,408)],
        'torso_depth':[(301,407,588),(335,389,593),(375,380,590),(430,380,595),(475,386,598),
                       (530,395,603),(589,411,605),(635,408,604),(695,408,603)],
        'hip_outline':[(596,384,645),(635,383,647),(680,377,649),(715,377,649),(750,373,654),(784,368,658)],
        'even':(815,7), 'collar_bind':True,
        'head':{'density':2.8,'oval':.994,'chin':249,'neck_to':302,
                'close':{'front':(513,24,845),'side':(535,26,896)}},
        'hands':{'scale':1.,'curl':.72,'glove':.006,'photo':{
            'front':{'L':(81,682,213,842),'R':(810,682,943,844)},
            'rear':{'L':(809,680,945,839),'R':(79,680,214,840)},'left':(426,657,548,809)}},
        'shells':jacket, 'goggle_surface':(.84,.04),
        'ash_shades':{'top':.71,'armL':.73,'armR':.73,'legL':.71,'legR':.71,'head':.60,'rider scarf':.60,
                      'left-goggle':.29,'right-goggle':.29,'left-knee':.72,'right-knee':.72},
        'fittings':[('rider scarf',514,302,138,110,427,577,2.1,'chest'),
                    ('left-goggle',488,160,42,44,550,573,2.,'head'),
                    ('right-goggle',545,160,42,44,550,573,2.,'head'),
                    ('left-knee',413,1012,96,121,534,565,2.45,'shin.L'),
                    ('right-knee',599,1012,96,121,534,565,2.45,'shin.R')],
        'solid_limbs':('L','R'),'near_parts':(4140,1030),'atlas':1024,
        'max_triangles':6500,'max_bytes':byte_limit,
    }


# Times are seconds. The fall lasts 24 frames at 24 Hz; the lying pose holds its final key. The walk, the run
# ('sprint') and the turn on the spot are the crew's own foot movements (crew_gait.py), placed on these legs.
DURATIONS = {'idle': 2, 'walk': 1, 'sprint': .65, 'turn': .75, 'raise-arm': .5,
             'strike': .25, 'struck': .3, 'fall': 1., 'lying': 1., 'climb': 1., 'smother': .8}


def pose(clip, t, rotate, body='smotherer'):
    """Set the non-locomotion joints. The exporter plants the lowest skin vertex at each key.

    A leg bends forward at the knee: the thigh turns forward with a negative angle and the shin back with a positive
    one (PEOPLE-MOTION-CREW)."""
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
        shoulder = ease(.29 if body == 'raider' else .34, .87 if body == 'raider' else .91, phase)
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
            # The knees buckle forward as he drops, then straighten as he lies back.
            rotate('thigh.'+suffix, -(1.10 if side < 0 else .94)*buckle)
            rotate('shin.'+suffix, (1.73 if side < 0 else 1.48)*buckle+.08*hip)
            rotate('foot.'+suffix, -.42*hip+.48*buckle)
            rotate('upper_arm.'+suffix, -.64*arms_catch-.17*head, 0, side*.66*shoulder)
            rotate('forearm.'+suffix, -.36*arms_catch-.10*head)
    elif clip == 'ride':
        # The Dusthawk has a low roof. Roll the hips under, lean from the
        # waist towards the wheel, and keep his gaze up through the screen.
        # The hips roll .41 further under (from -.27) so the thighs stay within JOINTS.hipSwing. The chest takes back
        # all but .15 of it: his back sits a little more upright, which keeps his shoulders where the gloves reach the
        # rim and his hood under the Dusthawk's roof. Each thigh starts .41 further on, so the reach below leaves the
        # legs turned as before and the knees bend forward (PEOPLE-MOTION-CREW).
        rotate('pelvis', -.68)
        rotate('chest', .16)
        rotate('neck', .22)
        rotate('head', .28)
        for suffix, side in [('L',-1),('R',1)]:
            rotate('thigh.'+suffix, 1.64, 0, side*.37)
            rotate('shin.'+suffix, -1.71)
            rotate('foot.'+suffix, .27)
            rotate('upper_arm.'+suffix, -1.00, 0, side*.11)
            rotate('forearm.'+suffix, -.43)
    elif clip == 'throw':
        # Draw the loaded hand back, drive the shoulder over, then follow through.
        lift = ease(0,.42)*(1.-ease(.44,.81))
        release = ease(.43,.75)
        recovery = 1.-ease(.76,1.)
        rotate('chest', -.16*lift+.20*release*recovery, 0, .30*lift-.37*release*recovery)
        rotate('upper_arm.R', -.48*lift-2.10*release*recovery, -.14*lift, .98*lift)
        rotate('forearm.R', -1.65*lift-.20*release*recovery)
        rotate('upper_arm.L', -.35*lift-.24*release*recovery, 0, -.34*lift)
        rotate('thigh.L', -.21*lift)
        rotate('shin.L', .39*lift)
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
    elif clip in ('climb','smother'):
        settle = ease(0,1) if clip == 'climb' else 1.
        wave = math.sin(t*math.tau)
        rotate('chest', -.19*settle)
        for suffix, sign in [('L',-1),('R',1)]:
            reach = settle*(1.75 + sign*.14*wave)
            rotate('upper_arm.'+suffix, -reach, 0, sign*.20*settle)
            rotate('forearm.'+suffix, (-.63+sign*.18*wave)*settle)
            # Climbing knees come up in front of him, one then the other.
            rotate('thigh.'+suffix, -(.46+sign*.28*wave)*settle)
            rotate('shin.'+suffix, (.72+sign*.30*wave)*settle)


def place_limb(rig, side, chain, destination, joint_towards, blend):
    """Use both authored arm lengths and keep the elbow on its photographed side."""
    import bpy
    from mathutils import Matrix, Vector

    def aim(bone, end, destination):
        start = bone.head.copy()
        rotation = (end-start).rotation_difference(destination-start).to_matrix().to_4x4()
        bone.matrix = Matrix.Translation(start) @ rotation @ Matrix.Translation(-start) @ bone.matrix
        bpy.context.view_layer.update()

    inverse = rig.matrix_world.inverted()
    upper, lower, hand = [rig.pose.bones[name+'.'+side] for name in chain]
    root = upper.head.copy()
    # Blend the hand's direction and its distance from the shoulder apart, so a hand passing from in front of the
    # shoulder to behind it never cuts close to the shoulder and folds the arm shut (PEOPLE-MOTION-CREW).
    start, end = hand.head-root, inverse @ Vector(destination)-root
    way = start.lerp(end, blend)
    wrist = (root+way.normalized()*(start.length+(end.length-start.length)*blend) if way.length > 1e-4
             else hand.head.lerp(inverse @ Vector(destination), blend))
    first = (lower.head-root).length
    second = (hand.head-lower.head).length
    direction = (wrist-root).normalized()
    distance = max(abs(first-second)+.001, min((wrist-root).length, first+second-.001))
    along = (first*first-second*second+distance*distance)/(2*distance)
    outside = inverse @ Vector(joint_towards)-root
    outside -= direction*outside.dot(direction)
    elbow = root+direction*along+outside.normalized()*math.sqrt(max(0.,first*first-along*along))
    aim(upper, lower.head.copy(), elbow)
    # An elbow is a hinge across the upper arm (the bone's x axis; the forearm bends with a negative turn about it).
    # Turn the upper arm about its own length so the hinge lies across the bend this places, or the arm reads as
    # bending backwards (PEOPLE-MOTION-CREW).
    bent = (elbow-root).cross(root+direction*distance-elbow)
    if chain[0] == 'upper_arm' and bent.length > 1e-4:
        along_bone = (elbow-root).normalized()
        hinge = upper.matrix.to_3x3().col[0]
        want = -bent.normalized()
        now = (hinge-along_bone*hinge.dot(along_bone)).normalized()
        want = (want-along_bone*want.dot(along_bone)).normalized()
        turn = math.atan2(now.cross(want).dot(along_bone), now.dot(want))
        start = upper.head.copy()
        upper.matrix = (Matrix.Translation(start) @ Matrix.Rotation(turn, 4, along_bone) @ Matrix.Translation(-start)
                        @ upper.matrix)
        bpy.context.view_layer.update()
    aim(lower, hand.head.copy(), root+direction*distance)


def reach_burner(rig, clip, phase):
    """Bake both reaching wrists against the sides of the measured gate lantern."""
    if clip not in ('climb','smother'):
        return
    import bpy
    bpy.context.view_layer.update()
    blend = 1. if clip == 'smother' else phase*phase*(3.-2.*phase)
    for side, sign in [('L', -1), ('R', 1)]:
        wave = math.sin(phase*math.tau)*sign
        wrist = (sign*(.152+.013*wave), -.570-.015*wave, 1.55+.034*wave)
        # While the arm still hangs nearly straight, its elbow points back and out, so it bends the way an elbow
        # bends; it reaches its photographed side as the hands reach the lantern (PEOPLE-MOTION-CREW).
        towards = tuple(a+(b-a)*blend for a, b in zip((sign*.40,.15,1.15), (sign*.37,-.23,1.25)))
        place_limb(rig, side, ('upper_arm','forearm','hand'), wrist, towards, blend)


def throw_wrist(rig, clip, phase):
    if clip != 'throw':
        return
    import bpy
    from mathutils import Vector
    # The first game wind-up put the loaded glove across his chest. Draw it
    # behind his shoulder, take it over the ear, then reach towards the mark.
    keys = [(0.,(.38,.23,1.46)),(.41,(.38,.23,1.46)),(.57,(.34,.02,1.69)),
            (.75,(.26,-.36,1.61)),(.90,(.19,-.42,1.29)),(1.,(.19,-.42,1.29))]
    for (start, a), (end, b) in zip(keys,keys[1:]):
        if phase <= end:
            t = (phase-start)/(end-start)
            target = Vector(a).lerp(Vector(b), t*t*(3.-2.*t))
            break
    blend = min(1., phase/.31, (1.-phase)/.10)
    bpy.context.view_layer.update()
    place_limb(rig, 'R', ('upper_arm','forearm','hand'), target, (.59,.10,1.30), blend)


def riding_limbs(rig, clip, phase):
    if clip != 'ride':
        return
    import bpy
    bpy.context.view_layer.update()
    hip = (rig.matrix_world @ rig.pose.bones['pelvis'].head).z
    # The footwell is narrow. The toes point towards the pedals and the
    # wrists aim behind the rim so that the glove, rather than the wrist,
    # closes on it. Coordinates here are relative to the seated pelvis. The
    # boots are his lowest point, which the export sets on the ground and the
    # seats place on the floor: move them only with the seats' checks.
    from mathutils import Matrix, Quaternion
    for side, sign in [('L',-1),('R',1)]:
        place_limb(rig, side, ('thigh','shin','foot'), (sign*.115,-.390,hip+.104),
                   (sign*.175,-.30,hip+.32), 1.)
        # Each boot keeps the turn from its rest that it had in the released
        # file before PEOPLE-MOTION-CREW (read from ash-raider.glb), whatever
        # the shin does: the toes point in towards the pedals, and the boot
        # stays the lowest point at the height the seats were fitted to.
        turn = Quaternion((.62094, -.26414, sign*-.27401, sign*-.68526))
        foot = rig.pose.bones['foot.'+side]
        foot.matrix = (Matrix.Translation(foot.head.copy()) @
                       (turn.to_matrix() @ foot.bone.matrix_local.to_3x3()).to_4x4())
        bpy.context.view_layer.update()
        place_limb(rig, side, ('upper_arm','forearm','hand'), (sign*.198,-.453,hip+.235),
                   (sign*.30,-.14,hip+.18), 1.)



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
