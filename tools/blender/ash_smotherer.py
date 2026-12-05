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
        'head': {'density': 2.8, 'oval': .992, 'chin': 274, 'neck_to': 309,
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


# Times are seconds. The fall lasts 24 frames at 24 Hz; the lying pose holds its final key.
DURATIONS = {'idle': 2, 'walk': 1, 'sprint': .65, 'turn': .5, 'raise-arm': .5,
             'strike': .25, 'struck': .3, 'fall': 1., 'lying': 1., 'climb': 1., 'smother': .8}


def pose(clip, t, rotate):
    """Set the non-locomotion joints. The exporter plants the lowest skin vertex at each key."""
    def ease(start, end, time=t):
        x = min(1., max(0., (time-start)/(end-start)))
        return x*x*(3.-2.*x)

    if clip in ('fall', 'lying'):
        phase = 1. if clip == 'lying' else t
        buckle = ease(0., .25, phase) * (1.-ease(.31, .90, phase))
        hip = ease(.17, .83, phase)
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
            rotate('thigh.'+suffix, (.80 if side < 0 else .61)*buckle)
            rotate('shin.'+suffix, -(1.33 if side < 0 else 1.05)*buckle-.08*hip)
            rotate('foot.'+suffix, -.42*hip+.32*buckle)
            rotate('upper_arm.'+suffix, -.64*arms_catch-.17*head, 0, side*.66*shoulder)
            rotate('forearm.'+suffix, -.36*arms_catch-.10*head)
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
