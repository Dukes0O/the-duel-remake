"""Fit photographed cloth and gear to jointed crew bodies, retaining their released skeleton and clips."""
import argparse
import json
import math
import os
import runpy
import sys
import time
from contextlib import contextmanager
from pathlib import Path

# Front, profile and rear crops and their vertical axes in the two approved
# sheets. Axes follow the hips and ankles, not an asymmetric nose or pack.
# sheet, crown, sole, standing height, rig width, three (left, right, axis) panels.
CREW_PHOTOS = {
    'rook':   (1,62,650,1.83,1.00, [(0,215,112),(215,333,265),(333,534,437)]),
    'nell':   (1,77,650,1.73,.91,  [(539,730,639),(730,833,773),(833,1012,924)]),
    'jax':    (1,68,650,1.86,.98,  [(1014,1222,1123),(1222,1350,1277),(1350,1549,1446)]),
    'odessa': (1,76,650,1.77,.98,  [(1553,1758,1667),(1758,1879,1808),(1879,2067,1971)]),
    'cinder': (2,44,650,1.76,.91,  [(0,216,111),(216,342,262),(342,535,439)]),
    'dune':   (2,54,652,1.85,.96,  [(539,750,656),(750,844,784),(844,1020,932)]),
    'wren':   (2,70,652,1.65,.88,  [(1025,1212,1129),(1212,1310,1249),(1310,1473,1390)]),
    'tusk':   (2,37,652,1.94,1.24, [(1475,1741,1616),(1741,1858,1802),(1858,2048,1942)]),
}

CREW = {
    'cinder': {
        'collar_bind':True,'mask_return':.046, 'out': 'cinder.glb', 'base': 'Female', 'tolerance': 26, 'rim_tolerance': 42,
        # The floor's shadow reaches this many rows above the sole. A boot is this many pixels wider at the sole
        # than it is just above the shadow.
        'floor': (22, 4),
        # What is known of the base body: the chin's height, and which way its side names run.
        'base_facts': {'chin': 1.536, 'sides': {'l': 'R', 'r': 'L'}},
        # The line between each arm and the trunk on the front photograph: the top of the sleeve seam, the
        # armpit, one turn in the air beside the arm, and a point low in that air. Above the armpit the arm
        # runs `reach` pixels into the trunk, so the two shells overlap.
        'arms': {'L': {'seam': (59, 160), 'armpit': (64, 238), 'bend': (58, 285), 'gap': (38, 388)},
                 'R': {'seam': (163, 160), 'armpit': (159, 238), 'bend': (163, 280), 'gap': (194, 388)}},
        # The hanging upper arms hide the sides of the rib cage. Fit the chest
        # beneath their overlap and bring the belt in to the trouser cloth.
        'underarm_fit': [(140,1),(171,1.10),(200,1.23),(218,1.27),(238,1.19),(264,1.02),(286,.97),(315,.94),(356,1)],
        'hip_outline': [(276,68,151),(302,60,158),(330,54,165),(360,49,170),(396,46,173)],
        'reach': 10, 'arm_rows_to': 400, 'tip_row': 384,
        # (row, the arm's front edge, its back edge) on the profile.
        'arm_depth': [(165, 290, 248), (180, 293, 247), (200, 291, 250), (220, 288, 253), (240, 290, 252),
                      (265, 290, 256), (285, 293, 262), (300, 300, 265), (320, 303, 268), (340, 303, 274),
                      (365, 300, 280), (385, 298, 284)],
        # The profile shows a canister and the scarf's tail behind her. The trunk's back stops at this line.
        'trunk_back': [(140, 236), (165, 238), (185, 246), (290, 247), (350, 240), (385, 243)],
        # The trousers' outline is evened out from this row down, over this many rows.
        'even': (400, 9),
        # The shared carver takes the whole bun and face down to the collar.
        'head': {'oval': .985, 'chin': 137, 'neck_to': 162},
        # Gloves: where each hand is on each photograph (left column, top row, right column, bottom row).
        'hands': {'scale': 1.0, 'curl': 1.0, 'glove': .004, 'photo': {
            'front': {'L': (13, 335, 47, 397), 'R': (175, 335, 210, 397)},
            'rear': {'L': (498, 335, 530, 399), 'R': (344, 335, 374, 399)},
            'left': (264, 335, 303, 393)}},
        'shells': [
            # `neck_ring` is the radius of the scarf's last ring inside the neck, how far under the chin it lies
            # at the front, and the row it rises to at the sides and the nape. `tuck` is the height of the hem
            # that draws in, and how far it draws in across and in depth.
            {'name': 'top', 'kind': 'column', 'rows': (139, 372), 'around': 24, 'power': 2.4, 'limit': 'armpits',
             'collar': (0., .022, 0.), 'weights': 'trunk', 'vent': .03, 'follow': (1., .6),
             'neck_ring': (.036, .008, 131), 'tuck': (.06, (.86, .76))},
            # `ball` is the arm's rounded end at the shoulder: how far each ring lies above the joint and how
            # wide it is, as a share of the arm there.
            {'name': 'arm', 'kind': 'arm', 'sides': True, 'extend': .006, 'around': 12, 'deepest': 1.4, 'weights': 'arm',
             'ball': ((.043, .15), (.038, .5), (.027, .8), (.013, .95)), 'caps': {'top': (.5, 0), 'bottom': (.86, .02)}},
            # A glove hangs against each thigh down to row 397, so the thigh is measured below the hands.
            {'name': 'leg', 'kind': 'column', 'sides': True, 'rows': (346, 644), 'guide': ('hip', 'knee', 'ankle'),
             'hold_above': 400, 'around': 12, 'power': 2.3, 'depth': .92, 'weights': 'leg', 'sole': True,
             'caps': {'top': (.9, 0), 'bottom': (.92, 0)}},
        ],
        'single_side': [(218,249,276,349,265), (239,255,345,400,265)],
        'canister': (382, 288, 344, 236, 11),
        'fittings': [
            # Centre and extent in the front photograph; rear edge, front edge in the profile.
            ('mask', 110, 157, 32, 31, 289, 309, 2.2),
            ('left-filter', 94, 167, 17, 17, 293, 314, 2),
            ('right-filter', 128, 167, 17, 17, 293, 314, 2),
            ('pouch-left', 70, 286, 17, 24, 269, 280, 4),
            ('pouch-right', 163, 303, 21, 32, 265, 278, 4),
        ],
        'atlas': 1024, 'max_triangles': 8000, 'max_bytes': 1783380,
    },
}

def work_clothes(collar, hem, jaw, hip, separate, sole, waist_tuck=None):
    """Three measured shells for a fitted work jacket, its sleeves, and the trousers."""
    return [
        {'name':'top', 'kind':'column', 'rows':(collar, hem), 'around':24, 'power':2.55,
         'limit':'armpits','collar':(0,.018,0),'weights':'trunk','vent':.025,'follow':(1.,.65),
         'neck_ring':(.046,.006,jaw),'tuck':(.040,(.93,.84))},
        {'name':'arm','kind':'arm','sides':True,'extend':.006,'around':12,'deepest':1.4,'weights':'arm',
         'ball':((.044,.19),(.039,.55),(.027,.83),(.014,.97)),'caps':{'top':(.5,0),'bottom':(.86,.02)}},
        {'name':'leg','kind':'column','sides':True,'rows':(hip,sole),'guide':('hip','knee','ankle'),
         'hold_above':separate,'tuck_at_waist':waist_tuck,'around':12,'power':2.3,'depth':.94,'weights':'leg','sole':True,
         'caps':{'top':(.9,0),'bottom':(.92,0)}},
    ]


CREW['rook'] = {
    'garment_edge_share':.86,  # His diagonal holster strap crosses the hip outline.
    'out':'rook.glb','base':'Male',
    'base_facts':{'chin':1.575,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':42,'floor':(17,4),
    'arms':{'L':{'seam':(57,162),'armpit':(50,254),'bend':(43,300),'gap':(44,376)},
            'R':{'seam':(178,164),'armpit':(178,254),'bend':(183,301),'gap':(183,378)}},
    'arm_rows_to':397,'tip_row':381,'reach':11,
    'arm_depth':[(169,291,249),(192,294,241),(228,290,247),(254,289,245),
                 (278,294,252),(301,296,262),(326,301,272),(351,311,282),(376,307,286)],
    'trunk_back':[(146,236),(170,235),(222,234),(274,237),(302,236),(344,235),(366,239)],
    'underarm_fit':[(151,1),(175,1.01),(208,1.04),(235,1.05),(257,1.04),(279,1.01),(300,.99),(329,.95),(355,1)],
    # The front pockets lie only a handspan above the belt. Spread their
    # differing movements through the intervening cloth.
    'fitting_falloff':1.05, 'fit_final_outline':True,
    # The khaki vest matches the grey studio beside the blue sleeve. These are
    # the occupied cloth columns on the front, inside its photographed seams.
    'torso_solid':[(145,92,137),(155,68,161),(170,57,178),(191,54,174),
                   (211,52,176),(232,51,176),(250,52,176),(275,53,173),(290,56,168),
                   (318,56,166),(343,54,167),(354,54,166)],
    'hip_outline':[(291,55,167),(313,53,168),(335,52,170),(361,52,169),(389,54,169)],
    'even':(402,7),'head':{'oval':.997,'chin':145,'neck_to':164},
    'hands':{'scale':1.04,'curl':.95,'glove':.004,'photo':{
        'front':{'L':(17,336,46,394),'R':(183,336,213,396)},
        'rear':{'L':(496,337,524,395),'R':(342,337,379,394)},'left':(279,334,317,392)}},
    'shells':work_clothes(145,362,142,333,399,646,waist_tuck=(3,.82)),
    'single_side':[(221,244,280,345,262)],
    'fittings':[
        ('buckled-vest-pocket',65,264,25,46,292,303,3.3,'chest'),
        ('right-vest-pocket',159,264,23,48,293,304,3.3,'chest'),
        ('belt-buckle',114,314,15,11,296,308,3.8,'pelvis'),
        ('left-hip-holster',49,380,9,77,253,273,3.6,'pelvis'),
        ('rear-left-pouch',73,315,29,37,222,244,3.5,'pelvis'),
        ('rear-belt-case',112,310,30,35,225,245,3.6,'pelvis'),
        ('rear-right-pouch',150,320,25,34,225,245,3.5,'pelvis'),
    ],
    'atlas':1024,'max_triangles':8000,'max_bytes':1809328,
}

CREW['nell'] = {
    'out':'nell.glb','base':'Female','base_facts':{'chin':1.536,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':42,'floor':(16,4),
    'arms':{'L':{'seam':(600,186),'armpit':(594,252),'bend':(589,285),'gap':(572,383)},
            'R':{'seam':(681,187),'armpit':(681,252),'bend':(684,279),'gap':(701,383)}},
    'reach':9,'arm_rows_to':402,'tip_row':386,
    'arm_depth':[(188,778,753),(208,781,749),(232,778,747),(252,778,748),
                 (276,777,749),(299,777,748),(323,783,747),(350,787,751),(378,793,755)],
    'trunk_back':[(161,754),(183,749),(204,752),(229,752),(267,752),(282,750),(314,749),(344,748)],
    'hip_outline':[(275,595,680),(294,590,685),(312,580,694),(339,575,697),(376,575,696),(408,574,700)],
    'even':(415,7),'head':{'oval':.995,'chin':160,'neck_to':180,'curl_relief':(103,.003)},
    'hands':{'scale':.99,'curl':1.,'glove':.0035,'photo':{
        'front':{'L':(545,342,574,400),'R':(696,342,725,401)},
        'rear':{'L':(982,343,1010,400),'R':(837,343,863,398)},'left':(752,346,794,405)}},
    'shells':work_clothes(163,345,158,321,409,646,waist_tuck=(2,.88)),
    'underarm_fit':[(172,1),(205,1.08),(229,1.37),(247,1.44),(255,1.11),(265,.96),(275,.95),(283,.98),(310,.92),(340,1)],
    'fitting_falloff':1.05,'fit_final_outline':True,'solid_limbs':('R',),
    'single_side':[(731,750,302,348,761)],
    'fittings':[
        ('left-goggle',627,109,19,17,806,822,2.1,'head'),
        ('right-goggle',652,109,19,17,806,822,2.1,'head'),
        ('belt-buckle',640,318,19,16,799,813,3.3,'pelvis'),
        ('hip-tool-case',689,378,18,67,764,788,3.3,'pelvis'),
        ('rear-left-cylinder',653,242,15,60,736,757,2.,'chest'),
        ('rear-right-cylinder',624,242,15,60,736,757,2.,'chest'),
    ],
    'atlas':1024,'max_triangles':8000,'max_bytes':1787092,
}

CREW['odessa'] = {
    'garment_edge_share':.45,  # The loose apron pockets extend beyond the trousers.
    'collar_bind':True, 'out':'odessa.glb','base':'Female','base_facts':{'chin':1.536,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':42,'floor':(17,5),
    'arms':{'L':{'seam':(1626,177),'armpit':(1616,275),'bend':(1609,293),'gap':(1598,350)},
            'R':{'seam':(1709,177),'armpit':(1718,275),'bend':(1723,293),'gap':(1738,351)}},
    'reach':10,'arm_rows_to':397,'tip_row':381,
    'arm_depth':[(181,1820,1781),(207,1826,1778),(229,1825,1779),(250,1828,1778),
                 (266,1825,1785),(285,1826,1791),(306,1833,1796),(333,1840,1807),(375,1847,1816)],
    'trunk_back':[(155,1795),(178,1787),(206,1784),(246,1783),(279,1785),(310,1781),(348,1781)],
    'hip_outline':[(275,1618,1713),(299,1612,1720),(320,1605,1727),(346,1604,1726),(390,1600,1724),(418,1600,1724)],
    'torso_depth':[(156,1794,1843),(176,1787,1844),(204,1784,1850),(222,1782,1857),
                   (242,1783,1860),(258,1784,1862),(275,1785,1860),(290,1785,1857),
                   (308,1783,1861),(328,1781,1858),(345,1782,1855)],
    # Central cloth stays occupied behind the apron loops and the worn yellow shirt.
    'torso_solid':[(157,1650,1683),(173,1639,1696),(183,1626,1707),(207,1620,1710),
                   (236,1620,1710),(258,1619,1711),(278,1619,1712),(299,1612,1719),(339,1606,1725)],
    # Each front seam, read below the hanging gloves. The rubbed knees and
    # pale boot grain blend into the studio and fragment the automatic mask.
    'leg_outline':[(322,1612,1671,1663,1719),(351,1608,1669,1665,1723),(378,1604,1668,1666,1724),
                   (399,1601,1668,1667,1725),(420,1603,1665,1671,1728),(440,1605,1662,1675,1730),
                   (465,1605,1660,1677,1731),(490,1607,1659,1679,1730),(515,1607,1657,1678,1731),
                   (540,1610,1657,1680,1728),(558,1610,1657,1680,1727),(570,1616,1650,1687,1718),
                   (586,1622,1646,1689,1714),(606,1620,1648,1689,1715),(627,1613,1649,1687,1720),
                   (639,1605,1643,1686,1724),(646,1607,1641,1691,1723)],
    'even':(414,7),'head':{'oval':.99,'chin':152,'neck_to':175},
    'hands':{'scale':1.,'curl':.95,'glove':.0035,'photo':{
        'front':{'L':(1572,337,1600,393),'R':(1729,337,1758,394)},
        'rear':{'L':(2035,337,2064,391),'R':(1884,337,1913,393)},'left':(1812,337,1850,396)}},
    'shells':work_clothes(156,345,153,322,413,646,waist_tuck=(2,.87)),
    'underarm_fit':[(177,1),(211,1.12),(237,1.43),(254,1.38),(268,1.10),(278,1.0),(300,.98),(321,.92),(345,1)],
    'fitting_falloff':1.05,'fit_final_outline':True,
    'single_side':[(1771,1802,319,424,1814)], 'near_parts':(4000,994),
    'fittings':[
        ('left-goggle',1656,191,15,15,1844,1858,2.1,'chest'),
        ('right-goggle',1680,191,15,15,1844,1858,2.1,'chest'),
        ('hair-knot',1664,105,28,22,1775,1806,2.,'head'),
        ('hip-rag',1722,377,14,77,1794,1810,2.6,'pelvis'),
        ('apron-pocket',1667,235,53,21,1852,1863,3.5,'chest'),
        ('left-tool-holster',1609,365,18,76,1778,1805,3.8,'pelvis'),
        ('belt-buckle',1665,316,18,15,1843,1862,3.8,'pelvis'),
        ('rear-leather-case',1665,326,54,41,1768,1795,3.8,'pelvis'),
    ],
    'atlas':1024,'max_triangles':8000,'max_bytes':1777472,
}

CREW['wren'] = {
    'collar_bind':True, 'out':'wren.glb','base':'Female','base_facts':{'chin':1.536,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':42,'floor':(17,4),
    'arms':{'L':{'seam':(1080,177),'armpit':(1084,267),'bend':(1077,297),'gap':(1069,361)},
            'R':{'seam':(1175,176),'armpit':(1174,268),'bend':(1182,297),'gap':(1189,360)}},
    'reach':9,'tip_row':376,'arm_rows_to':390,
    'arm_depth':[(178,1260,1230),(198,1264,1227),(218,1263,1228),(238,1266,1227),
                 (258,1273,1237),(278,1276,1246),(300,1283,1251),(322,1291,1257),(346,1293,1264),(372,1297,1272)],
    'trunk_back':[(148,1236),(172,1229),(199,1230),(235,1233),(268,1238),(289,1233),(318,1226),(346,1230)],
    'hip_outline':[(277,1087,1171),(298,1078,1179),(319,1078,1178),(348,1070,1187),(376,1069,1188),(397,1073,1185)],
    'underarm_fit':[(175,1),(204,1.06),(232,1.46),(247,1.58),(257,1.43),(269,1.12),(280,.99),(303,.97),(324,.94),(350,1)],
    'torso_solid':[(150,1114,1147),(174,1086,1171),(199,1080,1176),(219,1081,1175),
                   (239,1080,1175),(259,1085,1171),(275,1090,1168),(298,1080,1176),(329,1077,1178)],
    'torso_depth':[(150,1235,1269),(175,1229,1280),(200,1231,1287),(223,1232,1294),
                   (244,1234,1294),(260,1238,1290),(281,1238,1286),(301,1231,1294),(338,1227,1294)],
    'fit_final_outline':True,'fitting_falloff':1.02,'even':(399,7),
    'head':{'oval':.985,'chin':146,'neck_to':173,'curl_relief':(112,.003)},
    'hands':{'scale':.94,'curl':.70,'finger_curl':{'index':.72,'middle':.89,'thumb':.76},'glove':.0018,'photo':{
         'front':{'L':(1043,328,1071,389),'R':(1181,328,1210,389)},
         'rear':{'L':(1435,328,1465,389),'R':(1311,328,1341,389)},'left':(1269,328,1299,388)}},
    'shells':work_clothes(150,351,144,322,397,646,waist_tuck=(2,.86)),
    'single_side':[(1220,1243,285,348,1256)],
    'fittings':[
        ('rear-rucksack',1129,217,65,103,1213,1236,3.2,'chest'),
        ('rear-pack-flap',1129,194,58,37,1210,1221,3.4,'chest'),
        ('rear-left-pack-pocket',1113,242,19,35,1209,1221,3.4,'chest'),
        ('rear-right-pack-pocket',1144,242,18,35,1209,1221,3.4,'chest'),
        ('left-goggle',1118,80,19,12,1262,1280,2.2,'head'),
        ('right-goggle',1141,80,19,12,1262,1280,2.2,'head'),
        ('tool-holster',1068,368,9,84,1235,1257,3.4,'pelvis'),
        ('belt-buckle',1129,306,17,13,1280,1296,3.5,'pelvis'),
    ],
    'atlas':1024,'max_triangles':8000,'max_bytes':1770920,
}

CREW['dune'] = {
    'collar_bind':True, 'out':'dune.glb','base':'Male','base_facts':{'chin':1.575,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':43,'floor':(26,4),
    'arms':{'L':{'seam':(602,165),'armpit':(604,254),'bend':(600,262),'gap':(588,322)},
            'R':{'seam':(714,167),'armpit':(716,254),'bend':(718,264),'gap':(733,322)}},
    'arm_rows_to':399,'tip_row':382,'reach':11,
    'arm_depth':[(172,801,767),(190,805,765),(209,802,765),(226,801,765),(247,804,765),
                 (263,806,768),(282,810,770),(300,817,779),(320,825,787),(347,832,797),(379,827,799)],
    'flexible_fittings':('hip-tool-sheath',),
    'trunk_back':[(137,777),(159,763),(181,764),(210,767),(241,768),(266,768),(286,763),(323,763),(368,766)],
    'hip_outline':[(275,595,715),(300,593,723),(325,593,722),(355,591,723),(386,587,723),(405,586,726)],
    'underarm_fit':[(158,1),(181,1.11),(211,1.22),(232,1.33),(242,1.27),(250,.88),(257,.81),(263,.84),(273,.95),(294,.97),(322,.94),(378,1)],
    'cloth_interiors':{
        'front':[[(55,654,657),(65,640,674),(81,630,682),(100,621,690),(122,613,694),(138,618,696),(156,616,701)]],
        'left':[[(61,781,790),(72,764,809),(83,757,819),(101,760,810),(121,763,813),(143,762,817),(157,759,817)],
                [(168,779,787),(180,773,792),(200,770,797),(221,769,796),(241,770,796),(255,772,797),(266,775,794)]],
        'rear':[[(56,931,935),(69,918,947),(85,913,957),(107,909,962),(127,899,967),(145,896,971)]]},
    'torso_solid':[(145,628,685),(163,607,708),(181,605,709),(203,604,708),(228,603,710),(248,604,709),(263,606,708),(286,601,715),(320,598,720),(365,592,723)],
    'torso_depth':[(149,769,824),(170,763,830),(197,765,831),(220,767,835),(243,767,835),(265,768,836),(286,763,836),(313,763,829),(345,765,830),(373,768,830)],
    'fit_final_outline':True,'fitting_falloff':1.02,'even':(410,7),'near_parts':(3890,940),
    'head':{'oval':.991,'chin':143,'neck_to':169},
    'hands':{'scale':1.02,'curl':.79,'glove':.0025,'photo':{
          'front':{'L':(561,329,591,396),'R':(720,329,749,395)},
          'rear':{'L':(987,329,1018,398),'R':(844,329,877,396)},'left':(797,328,833,393)}},
    'shells':work_clothes(148,397,145,328,405,645,waist_tuck=(2,.83)),
    'single_side':[(751,777,305,348,782)],
    'fittings':[
        ('front-left-canvas-pouch',602,299,24,42,811,838,3.3,'pelvis'),
        ('front-right-canvas-pouch',701,300,25,44,811,840,3.3,'pelvis'),
        ('narrow-belt-pouch',629,300,17,36,822,838,3.6,'pelvis'),
        ('rear-pack-flap',654,203,41,24,748,763,3.4,'chest'),
        ('belt-buckle',652,299,22,15,824,840,3.5,'pelvis'),
        ('rear-rucksack',654,216,48,82,749,771,3.25,'chest'),
        ('hip-tool-sheath',586,363,15,80,766,786,3.3,'pelvis'),
    ],
    'atlas':1024,'max_triangles':8000,'max_bytes':1855404,
}

CREW['jax'] = {
    'out':'jax.glb','base':'Male','base_facts':{'chin':1.575,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':42,'floor':(19,4),
    'arms':{'L':{'seam':(1068,174),'armpit':(1074,257),'bend':(1070,285),'gap':(1062,337)},
            'R':{'seam':(1182,172),'armpit':(1181,275),'bend':(1190,304),'gap':(1199,338)}},
    'reach':10,'arm_rows_to':393,'tip_row':379,
    'arm_depth':[(173,1284,1251),(197,1286,1245),(217,1286,1244),(242,1284,1243),(264,1284,1245),
                 (285,1297,1253),(308,1303,1258),(331,1311,1270),(354,1314,1279),(380,1312,1282)],
    'trunk_back':[(149,1269),(176,1253),(201,1254),(231,1254),(266,1252),(301,1247),(343,1247)],
    'hip_outline':[(280,1072,1181),(307,1069,1186),(332,1070,1189),(365,1065,1190),(392,1065,1188),(418,1067,1181)],
    'underarm_fit':[(165,1),(192,1.14),(221,1.32),(242,1.33),(258,1.11),(271,.94),(276,.84),(282,.86),(294,.95),(300,.95),(328,.95),(353,1)],
    'torso_depth':[(150,1270,1327),(176,1255,1326),(203,1253,1333),(233,1253,1337),
                   (263,1253,1335),(289,1248,1332),(327,1247,1334),(352,1247,1333)],
    'fit_final_outline':True,'fitting_falloff':1.,'even':(498,7),
    'head':{'oval':.99,'chin':151,'neck_to':172},
    'hands':{'scale':1.02,'curl':.92,'glove':.003,'photo':{'front':{'L':(1044,345,1065,383),'R':(1201,345,1218,381)},
        'rear':{'L':(1521,345,1541,381),'R':(1367,345,1385,381)},'left':(1288,344,1311,382)}},
    'shells':work_clothes(155,356,151,328,493,645,waist_tuck=(2,.86)),
    'coat_skirts':[(314,1062,1107,1142,1187,1246,1334,0),(340,1059,1103,1145,1190,1246,1335,0),
                   (370,1056,1095,1151,1194,1244,1335,0),(396,1050,1091,1158,1202,1243,1333,2),
                   (429,1044,1084,1162,1208,1240,1333,6),(465,1039,1080,1167,1215,1238,1332,11),
                   (491,1036,1077,1174,1217,1235,1330,20)],
    'forearm_inside':{'R':[(290,1184),(302,1190),(312,1194),(317,1198),(321,1198),(328,1199),(333,1199),(346,1197),(354,1191)]},
    'rope':[
        ([(1491,159,1258),(1487,175,1249),(1480,204,1243),(1471,235,1243),(1462,249,1245),(1454,245,1249),(1453,231,1250),(1459,205,1250),(1473,174,1252),(1485,158,1258)],.0065),
        ([(1498,160,1259),(1495,182,1247),(1494,215,1242),(1491,243,1240),(1484,254,1242),(1474,254,1243),(1466,246,1246),(1465,232,1247),(1474,198,1247),(1490,162,1254)],.006),
        ([(1483,163,1254),(1476,191,1245),(1469,222,1241),(1460,264,1241),(1458,286,1244),(1459,301,1247)],.0055)],
    'grapnel':(1051,375,444,1292,15,1078,311),
    'single_side':[(1274,1326,401,446,1261)],
    'fittings':[('belt-buckle',1125,307,23,15,1324,1342,3.5,'pelvis'),
                ('hair-knot',1121,89,24,18,1251,1270,2.2,'head'),
                ('rear-clip',1104,291,17,23,1244,1254,2.4,'pelvis')],
    'atlas':1024,'max_triangles':8000,'max_bytes':1836812,
}

CREW['tusk'] = {
    'out':'tusk.glb','base':'Male','base_facts':{'chin':1.575,'sides':{'l':'R','r':'L'}},
    'tolerance':26,'rim_tolerance':42,'floor':(20,4),'reverse_profile':True,
    'collar_bind':True,
    'registered_rows':{'left':[(0,0),(37,50),(71,77),(115,122),(153,153),(660,660)],
                       'rear':[(0,0),(37,50),(85,91),(123,127),(151,151),(660,660)]},
    'arms':{'L':{'seam':(1555,147),'armpit':(1542,250),'bend':(1541,280),'gap':(1536,324)},
            'R':{'seam':(1682,146),'armpit':(1688,247),'bend':(1694,279),'gap':(1699,326)}},
    'reach':10,'arm_rows_to':388,'tip_row':373,
    'arm_depth':[(149,1844,1764),(172,1842,1756),(193,1841,1758),(218,1835,1761),
                 (240,1834,1767),(257,1831,1777),(280,1838,1785),(299,1843,1797),
                 (321,1849,1802),(343,1852,1807),(372,1848,1807)],
    'trunk_back':[(126,1760),(148,1751),(196,1750),(234,1751),(278,1752),(340,1751)],
    'torso_depth':[(135,1762,1833),(164,1750,1846),(192,1749,1849),(219,1750,1851),
                   (244,1752,1850),(268,1754,1847),(289,1750,1845),(332,1751,1843)],
    'hip_outline':[(263,1550,1687),(287,1551,1689),(310,1545,1689),(339,1542,1693),
                   (365,1530,1698),(388,1527,1701),(417,1522,1702)],
    'underarm_fit':[(145,1),(173,1.09),(197,1.25),(221,1.22),(242,1.09),(259,1.01),
                    (279,.97),(300,.94),(327,.97),(354,1)],
    'fitting_falloff':1.0,'fit_final_outline':True,'even':(390,7),
    'leg_outline':[(309,1544,1620,1610,1691),(349,1534,1619,1611,1697),(375,1527,1616,1615,1701),
                   (395,1524,1612,1622,1700),(417,1521,1603,1627,1703),(430,1520,1603,1628,1701),
                   (450,1520,1595,1637,1703),(468,1524,1594,1639,1702),(485,1524,1590,1640,1703),
                   (507,1519,1588,1642,1709),(525,1523,1589,1641,1705),(545,1518,1582,1648,1711),
                   (565,1521,1575,1653,1708),(585,1525,1573,1655,1704),(607,1519,1571,1659,1706),
                   (627,1509,1572,1655,1720),(644,1504,1564,1655,1721)],
    'head':{'oval':.99,'chin':128,'neck_to':150},
    'hands':{'scale':1.12,'curl':.92,'glove':.004,'photo':{
        'front':{'L':(1493,323,1538,384),'R':(1696,323,1735,383)},
        'rear':{'L':(2006,325,2045,382),'R':(1858,325,1886,381)},'left':(1806,325,1854,384)}},
    'shells':work_clothes(130,348,121,309,389,646,waist_tuck=(2,.88)),
    'knee_return':[(428,1856),(444,1830),(455,1823),(473,1823),(494,1827),(510,1831),(528,1854)],
    'flexible_fittings':('left-knee-backing','right-knee-backing'),
    'metal_fittings':('left-pauldron','right-pauldron','left-lame','right-lame','back-plate','left-knee','right-knee','belt-buckle'),
    'fittings':[
        ('left-pauldron',1535,155,54,51,1765,1837,2.25,'upper_arm.L'),
        ('right-pauldron',1698,154,53,51,1765,1837,2.25,'upper_arm.R'),
        ('left-lame',1531,174,49,36,1760,1839,2.2,'upper_arm.L'),
        ('right-lame',1701,174,49,36,1760,1839,2.2,'upper_arm.R'),
        ('back-plate',1617,196,92,104,1743,1760,3.8,'chest'),
        ('belt-buckle',1610,286,25,18,1835,1850,3.7,'pelvis'),
        ('left-knee',1558,474,47,55,1837,1849,2.6,'shin.L'),
        ('right-knee',1679,473,46,55,1837,1849,2.6,'shin.R'),
        ('left-knee-backing',1558,468,25,21,1815,1841,3.1,'shin.L'),
        ('right-knee-backing',1679,468,25,21,1815,1841,3.1,'shin.R'),
        ('right-belt-pouch',1677,306,24,36,1793,1817,3.6,'pelvis'),
    ],
    'atlas':1024,'max_triangles':8000,'max_bytes':1931372,
}

CREW['vesper'] = {
    'out':'vesper.glb','base':'Female','base_facts':{'chin':1.536,'sides':{'l':'R','r':'L'}},
    'photos':'shared/vesper-{}.jpg','sheet':'tools/blender/references/shared/vesper-front.jpg',
    'collar_bind':True,'crown':72,'sole':1464,'height':1.77,'rig_width':.98,'reverse_profile':True,
    'crops':{'front':(0,1024,511),'left':(0,1024,513),'rear':(0,1024,508)},
    'arms':{'L':{'seam':(394,319),'armpit':(379,479),'bend':(339,531),'gap':(265,664)},
            'R':{'seam':(633,319),'armpit':(637,479),'bend':(656,529),'gap':(725,664)}},
    'reach':18,'arm_rows_to':850,'tip_row':819,
    'arm_depth':[(345,537,434),(378,535,426),(402,532,431),(435,516,433),(462,516,436),
                 (494,516,438),(528,515,439),(552,510,445),(585,508,446),(610,516,455),
                 (641,517,464),(676,530,476),(704,536,472),(737,546,460),(778,545,461),(818,544,462)],
    'rest_arm_degrees':{'L':19.,'R':-19.},
    'armband':('R',447,682,33,44,21),
    'arm_centres':{'L':[(365,358),(406,341),(458,325),(494,307),(558,273),(612,233),(695,174),(742,153),(821,122)],
                   'R':[(365,662),(406,682),(458,689),(494,698),(558,730),(612,770),(695,835),(742,853),(821,883)]},
    'trunk_back':[(267,452),(310,434),(339,427),(400,427),(462,433),(527,442),(592,448),(638,452),(692,444)],
    'torso_depth':[(270,452,558),(311,435,558),(340,430,575),(370,426,593),(410,426,623),(450,427,633),
                   (500,437,629),(552,439,628),(602,446,626),(637,448,629),(676,441,620)],
    'hip_outline':[(620,377,629),(650,369,637),(676,360,648),(706,357,652),(756,348,660),(808,346,661)],
    'underarm_fit':[(306,1),(350,1.05),(393,1.14),(423,1.22),(463,1.25),(490,1.08),(558,.99),(628,.99),(682,1)],
    'fit_final_outline':True,'fitting_falloff':1.,'even':(848,9),
    'head':{'density':2.65,'oval':.992,'chin':256,'neck_to':304,'close':{'front':(519,27,913),'side':(548,39,838)}},
    'hands':{'scale':1.,'curl':.76,'glove':.002,'photo':{
        'front':{'L':(106,703,185,826),'R':(828,704,901,826)},
        'rear':{'L':(838,704,910,831),'R':(106,703,180,828)},'left':(461,694,545,823)}},
    'shells':work_clothes(279,666,248,626,838,1455,waist_tuck=(3,.94)),
    'metal_fittings':('left-pauldron','right-pauldron','breast-plate','back-plate','strap-buckle'),
    'fittings':[
        ('left-pauldron',373,362,82,82,429,539,2.4,'upper_arm.L'),
        ('right-pauldron',654,361,80,82,429,539,2.4,'upper_arm.R'),
        ('strap-buckle',467,425,35,31,612,632,2.7,'chest')],
    'bib':{
        'front':[(361,459,562,583,573),(383,430,589,607,581),(418,410,605,627,582),
                 (457,395,616,638,581),(503,392,615,632,578),(550,388,614,631,571),
                 (594,387,619,631,567),(627,388,623,633,567),(644,437,594,635,577)],
        'rear':[(354,441,576,426,456),(384,422,594,419,454),(432,408,608,418,453),
                (491,402,611,435,460),(547,398,614,434,464),(593,394,622,448,467),
                (623,410,611,460,476)]},
    'harness':{
        'front':[(304,408,29,534),(333,414,32,572),(365,425,34,592),(399,440,36,611),
                 (438,462,33,630),(481,483,31,641),(532,515,31,640),(578,545,30,639),
                 (615,569,28,636),(637,594,28,631)],
        'rear':[(305,407,32,475),(341,422,33,448),(383,435,34,431),(425,462,37,417),
                (476,488,33,423),(528,521,32,434),(585,554,30,445),(623,583,28,455)]},
    'atlas':1024,'max_triangles':8000,'max_bytes':2343052,
}

for name, spec in CREW.items():
    spec['sole_rubber'] = True  # CREW-BOOT-SOLES: the crew's soles take worn rubber, not the black of the collars' insides
    if 'photos' in spec:
        continue
    sheet, crown, sole, height, rig_width, panels = CREW_PHOTOS[name]
    # All profile dimensions in the fitting table face forward to the right.
    if spec.get('reverse_profile'):
        left, right, raw_axis = panels[1]
        panels = [panels[0], (left, right, left + right - 1 - raw_axis), panels[2]]
    studio = 1010 if sheet == 1 else 535
    spec.update(sheet=f'tools/blender/references/shared/wasteland-crew-{sheet}.png',
                studio=(studio, studio+5), crown=crown, sole=sole, height=height,
                rig_width=rig_width, crops=dict(zip(('front','left','rear'), panels)))


parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--only', default='')
parser.add_argument('--trial', action='store_true', help='Write a candidate to the camera stand.')
parser.add_argument('--crew', choices=['all', *CREW])
parser.add_argument('--round', type=int)
parser.add_argument('--skip-renders', action='store_true')
parser.add_argument('--render', default='')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
OUT = root / 'public/assets/models/wasteland' / ('trial' if args.trial else 'crew')
EDITABLE = root / 'art-build/crew'
# A validated private export, such as Vesper's, uses the same fit without
# writing game assets or shared editable files during the source check.
if 'private_directories' in globals():
    OUT, EDITABLE = private_directories
sys.path.insert(0, str(Path(__file__).resolve().parent))
from evidence_date import evidence_date
# Build the named Ash body on the crew skeleton. The default crew batch has its own nine outputs.
if args.only in ('ash-smotherer','ash-thrower','ash-raider'):
    if not args.trial:
        OUT = root / 'public/assets/models/wasteland/people'
    from ash_smotherer import fitting, thrower_fitting, raider_fitting, pose as ash_pose, reach_burner, throw_wrist, riding_limbs, compress_atlas, DURATIONS as SMOTHERER_DURATIONS
    limit = None if args.paths_only else (root / 'public/assets/models/wasteland/crew/vesper.glb').stat().st_size
    build_ash = {'ash-smotherer':fitting,'ash-thrower':thrower_fitting,'ash-raider':raider_fitting}[args.only]
    CREW = {args.only: build_ash(work_clothes, limit)}
    for spec in CREW.values():
        spec['sole_rubber'] = True  # ASH-BOOT-SOLES: the Ash men's soles take the crew's worn rubber, not the black cap
    EDITABLE = root / 'art-build/ash-men'
legacy_review = args.crew is not None or args.round is not None
if args.crew and args.crew != 'all':
    args.only = args.crew
round_number = args.round or 1
evidence_subject = 'PEOPLE-REBUILD-ASH-MEN' if args.only in ('ash-smotherer','ash-thrower','ash-raider') else 'crew'
evidence_folder = Path(os.environ.get('DUEL_EVIDENCE_DIR') or root / '.evidence' / evidence_date() / evidence_subject / f'round-{round_number}')
if not evidence_folder.is_absolute():
    evidence_folder = root / evidence_folder
if args.paths_only:
    names = [name for name in CREW if not args.only or name in args.only.split(',')]
    print(json.dumps({'blend':[str(EDITABLE / (name+'.blend')) for name in names],
                      'glb':[str(OUT / CREW[name]['out']) for name in names], 'evidence':[str(evidence_folder)],
                      'textures':[str(EDITABLE / (name+'-'+role+'.png')) for name in names
                                  for role in ['color','surface']]}))
    raise SystemExit(0)

# The story person's builder is the library. It builds only the people named in --only, so a name it
# does not hold makes it define everything and build nobody.
own_arguments = sys.argv[:]
sys.argv = [own_arguments[0], '--', '--root', str(root), '--only', 'nobody'] + (['--render', args.render] if args.render else [])
B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='people_trial_b')
sys.argv = own_arguments

import bpy
from crew_rig import animate, make_rig
import numpy as np
from mathutils import Vector
from photo_model import Photo, shrink, tidy

Shot, Person, Base, BASES = B['Shot'], B['Person'], B['Base'], B['BASES']
column, finish_shell, add_caps, add_hands, paint = B['column'], B['finish_shell'], B['add_caps'], B['add_hands'], B['paint']
section, thin, tube, make_object, wrap, fit_box = B['section'], B['thin'], B['tube'], B['make_object'], B['wrap'], B['fit_box']
grow, smooth, unit, spread, Y = B['grow'], B['smooth'], B['unit'], B['spread'], B['Y']
X, Z = np.array((1., 0., 0.)), np.array((0., 0., 1.))


# ---------------------------------------------------------------------------
# The photographs: three crops of one sheet

class CrewShot(Shot):
    """One crop of a crew sheet, or the profile mirrored to stand for the side nobody photographed."""

    def __init__(self, name, rgb, mask, centre, spec):
        self.name = name
        self.centre, self.ground, self.crown = centre, spec['sole'], spec['crown']
        self.scale = spec['height'] / (self.ground - self.crown)
        self.normal = np.array(self.NORMALS[name], float)
        self.mask, self.rgb = mask, rgb
        self.near = grow(mask, 3)
        self.cover = None
        self.buffer = None

    @property
    def buffer(self):
        return self._buffer

    @buffer.setter
    def buffer(self, value):
        # A profile shows the hanging arm in front of the trunk and the thigh. Whatever stands behind the
        # photographed arm is hidden there, wherever the arm as built happens to lie.
        if value is not None and self.cover is not None:
            region, depth = self.cover
            value = np.where(region, np.maximum(value, depth), value)
        self._buffer = value


def close_specks(mask, most):
    """A studio-coloured speck inside her outline (a grey buckle) is hers. The air beside an arm is larger and stays air."""
    air = ~mask
    seen = np.zeros(mask.shape, bool)
    out = mask.copy()
    height, width = mask.shape
    for r0, c0 in zip(*np.nonzero(air)):
        if seen[r0, c0]:
            continue
        stack, cells, open_air = [(int(r0), int(c0))], [], False
        seen[r0, c0] = True
        while stack:
            r, c = stack.pop()
            cells.append((r, c))
            for rr, cc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if rr < 0 or cc < 0 or rr >= height or cc >= width:
                    open_air = True
                elif air[rr, cc] and not seen[rr, cc]:
                    seen[rr, cc] = True
                    stack.append((rr, cc))
        if not open_air and len(cells) <= most:
            rows, cols = zip(*cells)
            out[list(rows), list(cols)] = True
    return out


def full_elevations(spec):
    # The large blue-studio photographs are registered separately. Measure
    # them in their original pixels and use the same camera as the crew sheets.
    out = {}
    home = root / 'tools/blender/references'
    for name, (left, right, centre) in spec['crops'].items():
        path = home / spec['photos'].format(name)
        shot = Shot(name, path, (centre, spec['sole'], spec['crown']), spec['height'], [], 30, True)
        rgb = shot.rgb[:,left:right].copy()
        mask = shot.mask[:,left:right].copy()
        if name == 'left' and spec.get('reverse_profile'):
            rgb, mask = rgb[:,::-1].copy(), mask[:,::-1].copy()
        out[name] = CrewShot(name, rgb, mask, centre-left, spec)
    return out


def read_sheet(spec):
    sheet = Photo(root / spec['sheet']).rgb().astype(np.float32)
    # The studio is grey, darker towards the floor. A pixel is hers when it differs from its row's studio colour.
    studio = np.median(sheet[:, spec['studio'][0]:spec['studio'][1]], axis=1)
    hers = np.linalg.norm(sheet - studio[:, None, :], axis=2) > spec['tolerance']
    hers[spec['sole']:] = False
    shots = {}
    sole, (floor, slack) = spec['sole'], spec['floor']
    apart = np.linalg.norm(sheet - studio[:, None, :], axis=2)
    for name, (left, right, centre) in spec['crops'].items():
        silhouette = hers[:, left:right].copy()
        # Grey hood cloth can match the studio in all three views. Fill only
        # between the measured inner contours, keeping the photographed rim.
        interiors = list(spec.get('cloth_interiors', {}).get(name, []))
        if name == 'front' and spec.get('torso_solid'):
            interiors.append(spec['torso_solid'])
        for contour in interiors:
            row_axis, minimum, maximum = np.transpose(contour)
            for row in range(int(row_axis[0]), int(row_axis[-1])+1):
                a = int(np.interp(row, row_axis, minimum))-left
                b = int(np.interp(row, row_axis, maximum))-left
                silhouette[row,a:b+1] = True
        plain = tidy(silhouette, 1)
        mask = close_specks(plain, 40)
        if name != 'left':
            # The floor's shadow joins the boots along the ground. Near the sole keep only what stands under the boots.
            boots = grow(mask[sole - floor - 1:sole - floor], slack)[0]
            mask[sole - floor:sole] &= boots[None, :]
        rgb = sheet[:, left:right].copy()
        # No studio colour may reach the picture. The outline's own rim is half studio, a closed speck is all
        # studio, and loose hair near the rim is hair thinned with studio. Her colours are repeated outward
        # from the pixels that are surely hers: two pixels inside the outline and clear of every speck, and,
        # within seven pixels of the outline, only those well apart from the studio colour.
        inside = shrink(plain & mask, 2) & (shrink(mask, 7) | (apart[:, left:right] > spec['rim_tolerance']))
        known = inside.copy()
        spread(rgb, known, 24)
        rgb[~known] = rgb[inside].mean(axis=0)
        if name in spec.get('registered_rows', {}):
            target_rows, source_rows = np.transpose(spec['registered_rows'][name])
            remap = np.rint(np.interp(np.arange(len(mask)),target_rows,source_rows)).astype(int)
            rgb, mask = rgb[remap], mask[remap]
        if name == 'left' and spec.get('reverse_profile'):
            rgb, mask = rgb[:,::-1].copy(), mask[:,::-1].copy()
        shots[name] = CrewShot(name, rgb, mask, centre - left, spec)
        if name == 'front':
            shots[name].studio_air = apart[:,left:right] <= spec['tolerance']
    return shots


def crew_views(spec):
    shots = full_elevations(spec) if 'photos' in spec else read_sheet(spec)
    left = shots['left']
    width = left.mask.shape[1]
    shots['side'] = CrewShot('side', left.rgb[:, ::-1].copy(), left.mask[:, ::-1].copy(), width - 1 - left.centre, spec)
    # Only the photographed side carries this gear. On the other side use the
    # same view's plain trouser cloth in place of a duplicate canister and strap.
    for left_col, right_col, top, bottom, fabric_col in spec.get('single_side', []):
        photo = shots['side']
        start, end, sample = [width-1-(c-spec['crops']['left'][0]) for c in (right_col,left_col,fabric_col)]
        for i in range(start, end+1):
            photo.rgb[top:bottom,i] = photo.rgb[top:bottom,sample+(i-start)%5]
    if spec.get('armband'):
        # The left photograph shows the single red band. The opposite sleeve
        # borrows only its shirt cloth, sampled just above the band.
        borrowed = shots['left'].rgb
        patch = borrowed[417:469,423:540]
        red = (patch[:,:,0] > patch[:,:,1]*1.28) & (patch[:,:,0] > patch[:,:,2]*1.15)
        cloth = borrowed[391:412,423:540]
        replacement = cloth[np.arange(len(patch))%len(cloth)]
        patch[red] = replacement[red]
    return shots


def save_mask(folder, name, mask):
    image = bpy.data.images.new(name, mask.shape[1], mask.shape[0])
    pixels = np.repeat(mask[::-1].astype(np.float32).ravel(), 4)
    pixels[3::4] = 1
    image.pixels.foreach_set(pixels)
    image.filepath_raw = str(folder / (name + '.png'))
    image.file_format = 'PNG'
    image.save()
    bpy.data.images.remove(image)


class CrewPerson(Person):
    def __init__(self, key, spec, shots, joints):
        self.key, self.spec, self.shots, self.joints = key, spec, shots, joints
        self.parts = []
        self.caps = {'verts': [], 'faces': [], 'weights': []}

    @contextmanager
    def measured_on(self, masks):
        """While a shell is measured, the photographs show only what belongs to that shell."""
        kept = {name: self.shots[name].mask for name in masks}
        for name, mask in masks.items():
            self.shots[name].mask = mask
        try:
            yield
        finally:
            for name, mask in kept.items():
                self.shots[name].mask = mask


def even_run(mask, rows, column_at, window):
    """Even out, along these rows, the run of pixels that holds the given column.

    Baggy cloth steps in and out from row to row, and the library gives a shell a ring for every step
    of four millimetres. Each edge of the run takes the mean of `window` rows.
    """
    kept, lo, hi = [], [], []
    for row in rows:
        line, col = mask[row], int(round(column_at(row)))
        if not line[col]:
            continue
        a = b = col
        while a > 0 and line[a - 1]:
            a -= 1
        while b < len(line) - 1 and line[b + 1]:
            b += 1
        kept.append(row)
        lo.append(a)
        hi.append(b + 1)
    kernel = np.ones(window) / window
    even = [np.convolve(np.pad(np.array(edge, float), window // 2, mode='edge'), kernel, mode='valid') for edge in (lo, hi)]
    for row, a, b, a2, b2 in zip(kept, lo, hi, *even):
        mask[row, a:b] = False
        mask[row, int(round(a2)):int(round(b2))] = True


def air_runs(line):
    edges = np.flatnonzero(np.diff(np.concatenate(([0], line.astype(np.int8), [0]))))
    return list(zip(edges[::2].tolist(), edges[1::2].tolist()))


def arm_lines(spec, mask):
    """On each row, the column of the line between an arm and the trunk on the front photograph."""
    lines = {}
    for side, marks in spec['arms'].items():
        points = [marks[name] for name in ('seam', 'armpit', 'bend', 'gap')]
        edge = np.full(mask.shape[0], np.nan)
        rows = np.arange(points[0][1], spec['arm_rows_to'] + 1)
        edge[rows] = np.interp(rows, [p[1] for p in points], [p[0] for p in points])
        # The air is not a straight strip. On each row take the middle of the air nearest the measured line.
        # Below the last mark the fingertips curl, and the nearest air is the air outside the hand: the line holds.
        for row in range(marks['armpit'][1], marks['gap'][1] + 1):
            guess = int(round(edge[row]))
            air = air_runs(~mask[row, guess - 8:guess + 9])
            if air:
                a, b = min(air, key=lambda run: abs((run[0] + run[1] - 1) / 2 - 8))
                edge[row] = guess - 8 + (a + b - 1) / 2
        edge[marks['gap'][1]:spec['arm_rows_to'] + 1] = edge[marks['gap'][1]]
        lines[side] = edge
    return lines


def split_front(spec, mask, lines):
    """The front photograph's pixels of each arm, with and without its reach into the trunk, and of the rest of her."""
    rows = np.arange(mask.shape[0])[:, None]
    cols = np.arange(mask.shape[1])[None, :]
    arms, reaching, rest = {}, {}, mask.copy()
    for side, sign in (('L', -1), ('R', 1)):
        edge = lines[side][:, None]
        armpit = spec['arms'][side]['armpit'][1]
        with np.errstate(invalid='ignore'):
            beyond = (cols - edge) * sign
            arms[side] = mask & (beyond > 0)
            into = spec['reach'] * np.clip((armpit - rows) / 12, 0, 1)
            reaching[side] = mask & (beyond > -into)
        rest &= ~(arms[side] & (rows >= armpit))
    return arms, reaching, rest


# ---------------------------------------------------------------------------
# Today's skeleton

RIG_JOINTS = {'pelvis': 'pelvis', 'chest': 'chest', 'neck': 'neck', 'head': 'head', 'shoulder': 'upper_arm', 'elbow': 'forearm',
              'wrist': 'hand', 'hip': 'thigh', 'knee': 'shin', 'ankle': 'foot'}


def read_rig(spec):
    rig = make_rig(spec['out'].split('.')[0], spec['height'], spec['rig_width'])
    bones = rig.data.bones
    joints = {'ground': np.zeros(3), 'crown': np.array((0, 0, spec['height']))}
    for name, bone in RIG_JOINTS.items():
        if bone in bones:
            joints[name] = np.array(bones[bone].head_local)
        else:
            for side in 'LR':
                joints[name + side] = np.array(bones[f'{bone}.{side}'].head_local)
    for side in 'LR':
        joints['toe' + side] = np.array(bones['foot.' + side].tail_local)
    return rig, joints


def lay_arms(person, spec, arms):
    """Where each arm lies on the photographs, and how deep it is at each height.

    The shoulder joint goes to the middle of the arm at its own height. The elbow, wrist and fingertip
    points that guide the shell keep the heights of today's joints and take their place across and in
    depth from the photographs. Returns how far each shoulder joint moves.
    """
    front, profile = person.shots['front'], person.shots['left']
    left = spec['crops']['left'][0]
    table = sorted(((front.ground - row) * front.scale, -(a - left - profile.centre) * profile.scale,
                    -(b - left - profile.centre) * profile.scale) for row, a, b in spec['arm_depth'])
    levels = np.array([t[0] for t in table])
    middle = np.array([(t[1] + t[2]) / 2 for t in table])
    half = np.array([(t[2] - t[1]) / 2 for t in table])
    person.arm_depth = (lambda z: np.interp(z, levels, middle), lambda z: np.interp(z, levels, half))
    moves = {}
    for side in 'LR':
        def on_arm(z, x, side=side):
            row = front.ground - z / front.scale
            col = front.centre + x / front.scale
            if 'arm_centres' in spec:
                marks = np.transpose(spec['arm_centres'][side])
                col = np.interp(row, *marks) - spec['crops']['front'][0]
            with person.measured_on({'front': arms[side]}):
                run = front.run(row, col, 14)
            assert run, f'no arm {side} on the front photograph at height {z:.3f}'
            return np.array((((run[0] + run[1]) / 2 - front.centre) * front.scale, float(person.arm_depth[0](z)), z))
        was = person.joints['shoulder' + side]
        person.joints['shoulder' + side] = on_arm(was[2], was[0])
        moves[side] = person.joints['shoulder' + side] - was
        for name in ('elbow', 'wrist'):
            person.joints[name + side] = on_arm(person.joints[name + side][2], person.joints[name + side][0])
        person.joints['tip' + side] = on_arm(person.z(spec['tip_row']), person.joints['wrist' + side][0])
        print(f'  arm {side}: shoulder joint moves {moves[side].round(3).tolist()} to {person.joints["shoulder" + side].round(3).tolist()};'
              f' elbow {person.joints["elbow" + side].round(3).tolist()}, wrist {person.joints["wrist" + side].round(3).tolist()},'
              f' fingertips {person.joints["tip" + side].round(3).tolist()}')
    return moves


def cover_profiles(person, spec):
    """Mark, on each profile, the pixels of the photographed arm and how near the camera the arm is there."""
    profile = person.shots['left']
    left = spec['crops']['left'][0]
    region = np.zeros(profile.mask.shape, bool)
    depth = np.zeros(profile.mask.shape, np.float32)
    rows = [row for row, _, _ in spec['arm_depth']]
    box = spec['hands']['photo']['left']
    joints = [person.joints[name + 'L'] for name in ('shoulder', 'elbow', 'wrist', 'tip')]
    for row in range(rows[0], box[3] + 1):
        a = np.interp(row, rows, [a for _, a, _ in spec['arm_depth']]) - left
        b = np.interp(row, rows, [b for _, _, b in spec['arm_depth']]) - left
        if row >= box[1]:
            a, b = max(a, box[2] - left), min(b, box[0] - left)
        region[row, max(int(b) - 2, 0):int(a) + 3] = True
        z = person.z(row)
        out = abs(float(np.interp(z, [p[2] for p in joints][::-1], [p[0] for p in joints][::-1])))
        depth[row] = out + .012
    person.shots['left'].cover = (region, depth)
    person.shots['side'].cover = (region[:, ::-1].copy(), depth[:, ::-1].copy())


# ---------------------------------------------------------------------------
# Head, hair and arms

def add_shell(person, name, rings, weights, caps):
    """A shell of rings that follows the joints given (the library's finish_shell knows a trunk, a leg and an arm)."""
    travel = np.concatenate([[0], np.cumsum(np.linalg.norm(rings[1:] - rings[:-1], axis=2).mean(axis=1))])
    verts, faces, uvs = tube(rings, 1 - travel / travel[-1])
    weights = {bone: np.full(len(verts), float(value)) for bone, value in weights.items()}
    add_caps(person, rings, weights, caps)
    girth = float(np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2).sum(axis=1).max())
    obj = make_object(name, verts, faces, weights, uvs)
    person.parts.append({'name': name, 'object': obj, 'size': (girth, float(travel[-1])), 'rings': True, 'avoid': None, 'side': ''})
    print(f'  {name}: {len(rings)} rings, {len(faces) * 2} triangles, girth {girth:.2f} m, length {travel[-1]:.2f} m')
    return obj


def fit_hardware(person, item):
    name, col, row, width, height, near, tip, power, *attachment = item
    joint = attachment[0] if attachment else 'chest'
    shot = person.shots['front']
    x = (col - shot.centre) * shot.scale
    front = -(tip - person.spec['crops']['left'][2]) * shot.scale
    back = -(near - person.spec['crops']['left'][2]) * shot.scale
    middle = np.array([x, (front + back) / 2, person.z(row)])
    radii = np.array([width * shot.scale / 2, (back-front)/2, height * shot.scale / 2])
    # The filters have a rounded lip. The stitched pouches keep their square corners.
    rings = np.array([section(middle + Z * radii[2] * z, X, Y, radii[0] * r, radii[1] * r, 16, power)
                      for z, r in [(1,.68),(.78,1),(-.72,1),(-1,.68)]])
    if name == 'rider scarf':
        # The overlapping wraps rise beneath the jaw and taper into the jacket.
        rings = np.array([section(middle + Z*radii[2]*z - Y*radii[1]*offset, X, Y,
                                  radii[0]*width, radii[1]*depth, 24, 2.08)
                          for z,width,depth,offset in [(1,.68,.71,0),(.83,.82,.82,.02),
                              (.65,.88,.84,.06),(.54,.83,.78,.08),(.38,.96,.94,.08),
                              (.23,1,1,.13),(.07,.88,.83,.16),(-.09,.98,.93,.19),
                              (-.27,.91,.85,.23),(-.45,.74,.74,.29),(-.68,.55,.56,.33),(-1,.26,.36,.37)]])
        # The wrap sits high at the back. The loose front corner drops into the
        # collar instead of leaving a level rim standing out above the sleeves.
        for ring in rings:
            for point in ring:
                forward = max(0., (middle[1]-point[1])/radii[1])
                low = float(np.clip((middle[2]+radii[2]-point[2])/(2*radii[2]),0.,1.))
                point[2] -= (.010 + .039*forward)*low
                point[0] = middle[0]+(point[0]-middle[0])*(1.-.14*low)
    if name.startswith('ash sack '):
        # A tied cloth sack pinches below the knot and carries most of its mass low.
        rings = np.array([section(middle + Z*radii[2]*z, X, Y, radii[0]*w, radii[1]*d, 16, 2.)
                          for z,w,d in [(1,.30,.24),(.90,.36,.28),(.75,.16,.17),(.55,.51,.55),
                                        (.21,.80,.82),(-.32,1,1),(-.70,.92,.89),(-.97,.63,.59),(-1,.28,.31)]])
    if name == 'wet sack roll':
        from copy import copy
        # A wet roll sags between its rope bindings. Fit the side and its spiral
        # to their own photographed patches even after moving it behind the arm.
        rings = []
        for axial,radius in [(-1,.56),(-.90,.83),(-.74,.96),(-.66,.79),(-.55,.95),
                             (.02,1.),(.39,.99),(.49,.81),(.61,.98),(.84,.91),(1.,.80),
                             (1.02,.65),(.95,.51),(1.01,.37),(.94,.22),(.99,.04)]:
            centre = middle + X*radii[0]*axial + Z*radii[2]*(.16*axial-.10*(1-axial*axial))
            ring = section(centre,Y,Z,radii[1]*radius,radii[2]*radius,24,2.08)
            for i,point in enumerate(ring):
                angle = 2*math.pi*i/len(ring)
                point[:] = centre + (point-centre)*(1+.047*math.sin(3*angle+axial)+.027*math.sin(7*angle))
            rings.append(ring)
        for label,shell,view,col,row,span in [
                (name,rings[:10],'rear',320,322,150),
                ('wet sack spiral',rings[9:],'left',389,321,143)]:
            add_shell(person,label,np.asarray(shell),{joint:1},{'top':(.04,0),'bottom':(.04,0)})
            source=copy(person.shots[view])
            source.scale=height*shot.scale/span
            across=-middle[0] if view=='rear' else -middle[1]
            source.centre=col-across/source.scale
            source.ground=row+middle[2]/source.scale
            person.parts[-1].update(rigid=joint,surface=(.95,0.),scarf=source)
        return
    if name.endswith(('-pauldron','-lame')):
        # The domed top seats inside the sleeve. The lower rim flares over
        # the outside of the upper arm, as it does in the profile.
        sign = -1 if name.startswith('left') else 1
        rings = np.array([section(middle + X*sign*radii[0]*offset + Z*radii[2]*z,
                                  X, Y, radii[0]*width, radii[1]*depth, 20, 2.1)
                          for z,offset,width,depth in [(1,-.37,.32,.38),(.78,-.2,.67,.74),
                              (.33,-.03,.9,.94),(-.38,.15,1,1),(-.77,.24,1.02,.99),(-1,.24,.92,.94)]])
    if name.endswith('filter'):
        # These are screw-in respirator cartridges. Their circular grilles
        # face forward on either side of the mask, with a raised retaining rim.
        yaw = math.radians(-18 if name.startswith('left') else 18)
        across = X * math.cos(yaw) + Y * math.sin(yaw)
        direction = X * math.sin(yaw) - Y * math.cos(yaw)
        rings = np.array([section(middle + direction*radii[1]*d, across, Z,
                                  radii[0]*r, radii[2]*r, 20, 2.)
                          for d,r in [(-1,.69),(-.37,.81),(-.24,1),(-.13,.88),(.56,.88),(.72,1),(1,.94)]])
    if name == 'hip-rag':
        # A folded rag is tucked under this side of the belt. The soft bottom
        # trails its thigh. Make both creases from the front and profile edges.
        rings = np.array([section(middle + Z*radii[2]*z + X*radii[0]*skew,
                                  X, Y, radii[0]*width, radii[1]*depth, 12, 2.6)
                          for z,skew,width,depth in [(1,-.58,.6,.68),(.65,-.2,.91,.83),
                            (.3,-.08,.76,.65),(-.18,.32,1,.69),(-.72,.49,.75,.47),(-1,.7,.56,.4)]])
    if name.endswith('-goggle'):
        # The lens is recessed inside a round metal retaining rim, seen above
        # the brow in front and protruding ahead of the bare forehead in profile.
        yaw = math.radians(-14 if name.startswith('left') else 14)
        across = X * math.cos(yaw) + Y * math.sin(yaw)
        forward = X * math.sin(yaw) - Y * math.cos(yaw)
        tilt = math.radians(person.spec.get('goggle_tilt', 0.))
        up = Z*math.cos(tilt) - forward*math.sin(tilt)
        forward = forward*math.cos(tilt) + Z*math.sin(tilt)
        rings = np.array([section(middle + forward*radii[1]*d, across, up,
                                  radii[0]*r, radii[2]*r, 20, 2.)
                          for d,r in [(-1,.63),(-.5,.82),(.46,.98),(.79,1),(.94,.89),(.65,.74),(.64,.37),(.64,.035)]])
    add_shell(person, name, rings, {joint:1}, {'top':(.04,0),'bottom':(.04,0)})
    if name != 'hip-rag' and name not in person.spec.get('flexible_fittings', ()):
        person.parts[-1]['rigid'] = joint
    if name == 'hair-knot':
        person.parts[-1]['scarf'] = person.shots['rear']
    if name.endswith('-goggle'):
        # The front of the lens is visible glass. Extend the photographed
        # face through the ring instead of exposing the dark cap at its centre.
        person.parts[-1]['scarf'] = shot
    if name in person.spec.get('metal_fittings', ()):
        person.parts[-1]['surface'] = (.48,.72)
    elif name.endswith('-goggle') and 'goggle_surface' in person.spec:
        person.parts[-1]['surface'] = person.spec['goggle_surface']
    elif name in ('hair-knot', 'hip-rag', 'rider scarf'):
        person.parts[-1]['surface'] = (.93,0.)
    else:
        person.parts[-1]['surface'] = (.48,.55) if name.endswith(('filter','-goggle')) else (.74,.08)


def sleeve_band(person, marks):
    """The stitched band turns around the left upper arm at its photographed slope."""
    side,row,centre,width,depth,thickness=marks
    shot=person.shots['front']
    arm=unit(person.joints['elbow'+side]-person.joints['shoulder'+side])
    across=unit(np.cross(arm,Y))
    deep=unit(np.cross(arm,across))
    z=person.z(row)
    point=np.array([(centre-shot.centre)*shot.scale,person.arm_depth[0](z),z])
    rings = [section(point+arm*shift*thickness*shot.scale,across,deep,
                     width*shot.scale*rim,depth*shot.scale*rim,18,2.1)
             for shift,rim in [(-.5,.96),(-.42,1),(.42,1),(.5,.96)]]
    add_shell(person,'left sleeve band',np.array(rings),{'upper_arm.'+side:1},
              {'top':(.86,0),'bottom':(.86,0)})
    person.parts[-1].update(surface=(.88,.02), scarf=shot)


def steel_bib(person, name, rows, back=False):
    """Follow the domed middle and side returns visible in the two elevations."""
    shot = person.shots['front']
    origin = person.spec['crops']['left'][2]
    rings = []
    for row, lo, hi, middle_col, side_col in rows:
        centre = (lo+hi)*.5
        top = []
        for t in np.linspace(-1,1,17):
            x = (centre+(hi-lo)*.5*t-shot.centre)*shot.scale
            profile = middle_col + (side_col-middle_col)*abs(t)**2.4
            top.append([x,(origin-profile)*shot.scale,person.z(row)])
        outer = np.array(top)
        inner = outer.copy()
        inner[:,1] += -.019 if back else .019
        rings.append(np.concatenate((outer,inner[::-1])))
    add_shell(person,name,np.array(rings),{'chest':1},{'top':(.95,0),'bottom':(.95,0)})
    person.parts[-1].update(surface=(.65,.68),rigid='chest')


def harness(person, rows, back=False):
    """A narrow leather strip follows the breastplate from shoulder to hip."""
    shot = person.shots['front']
    origin = person.spec['crops']['left'][2]
    rings=[]
    for row, col, width, profile in rows:
        x=(col-shot.centre)*shot.scale
        y=(origin-profile)*shot.scale
        inside=-.008 if back else .008
        half=width*shot.scale*.5
        rings.append([[x-half,y,person.z(row)],[x+half,y,person.z(row)],
                      [x+half,y+inside,person.z(row)],[x-half,y+inside,person.z(row)]])
    label='rear harness' if back else 'red harness'
    add_shell(person,label,np.array(rings),{'chest':1},{'top':(.90,0),'bottom':(.90,0)})
    person.parts[-1].update(surface=(.80,.03),scarf=person.shots['rear' if back else 'front'])


def coat_skirts(person, rows):
    """Trace each long coat flap from the open front to the split at the back."""
    shot = person.shots['front']
    centre_x = person.spec['crops']['front'][2]
    centre_side = person.spec['crops']['left'][2]
    for side, sign in [('L',-1),('R',1)]:
        rings = []
        for y, lo, left_lapel, right_lapel, hi, back, front, vent in rows:
            outer = ((lo if sign < 0 else hi) - centre_x)*shot.scale
            inner = ((left_lapel if sign < 0 else right_lapel) - centre_x)*shot.scale
            rear_y, front_y = (centre_side-back)*shot.scale, (centre_side-front)*shot.scale
            waist = abs(outer)
            path = np.array([(inner,front_y),(.55*outer+.45*inner,front_y-.003),
                (.92*outer,front_y+.02),(outer,.55*front_y+.45*rear_y),
                (.95*outer,.28*front_y+.72*rear_y),(.78*outer,rear_y-.008),
                (.42*outer,rear_y),(sign*vent*shot.scale,rear_y-.004)])
            # The two faces of a leather panel lie a few millimetres apart.
            centre = np.array([sign*waist*.30,(rear_y+front_y)/2])
            direction = centre-path
            direction /= np.maximum(.001,np.linalg.norm(direction,axis=1)[:,None])
            cross = np.vstack([path, (path+direction*.009)[::-1]])
            rings.append(np.c_[cross,np.full(len(cross),person.z(y))])
        add_shell(person,'coat skirt '+side,np.array(rings),{'pelvis':1},{'top':(.96,0),'bottom':(.96,0)})


def shoulder_rope(person, measurements):
    """Lay the hanging rope across the rear shoulder, using the rear photo for its colour."""
    rear = person.shots['rear']
    cx = person.spec['crops']['rear'][2]
    cy = person.spec['crops']['left'][2]
    for index,(marks,radius) in enumerate(measurements):
        points = np.array([[(cx-x)*rear.scale,(cy-depth)*rear.scale,person.z(y)] for x,y,depth in marks])
        rings=[]
        for i,point in enumerate(points):
            along = unit(points[min(len(points)-1,i+1)]-points[max(0,i-1)])
            across = unit(np.cross(along,Y))
            rings.append(section(point, across, unit(np.cross(along,across)),radius,radius,9,2))
        add_shell(person,'coiled rope '+str(index),np.array(rings),{'chest':1},{'top':(.8,0),'bottom':(.8,0)})
        person.parts[-1]['scarf']=rear
        person.parts[-1]['surface']=(.94,0.)


def grappling_hook(person, spec):
    """Three curved tines hang from Jax's belt lanyard, next to his relaxed glove."""
    shot = person.shots['front']
    x, top, bottom, profile, extent, loop_x, loop_row = spec
    mid = np.array([(x-person.spec['crops']['front'][2])*shot.scale,
                    (person.spec['crops']['left'][2]-profile)*shot.scale,person.z(bottom)])
    def rod(name, path):
        rings=[]
        for i,(point,radius) in enumerate(path):
            tangent = unit(path[min(i+1,len(path)-1)][0]-path[max(i-1,0)][0])
            basis = unit(np.cross(tangent,X if abs(tangent[0])<.8 else Y))
            rings.append(section(point,basis,unit(np.cross(tangent,basis)),radius,radius,9,2))
        add_shell(person,name,np.array(rings),{'pelvis':1},{'top':(.76,0),'bottom':(.76,0)})
        person.parts[-1]['surface']=(.48,.7)
    # The hook is carried beside his left glove in the photograph. The sewn
    # belt loop stays at his hip when the original reload lifts that hand.
    loop = np.array([(loop_x-person.spec['crops']['front'][2])*shot.scale, mid[1], person.z(loop_row)])
    head = np.array([*mid[:2], person.z(top)])
    rod('left hip lanyard',[(loop,.012),(.6*loop+.4*head,.009),(head,.009)])
    rod('grapnel shank',[(np.array([*mid[:2],person.z(top)]),.009),(mid,.007)])
    for i in range(3):
        angle = i*2*math.pi/3
        side = np.array([math.cos(angle),math.sin(angle),0.])
        path = [(mid+side*offset*shot.scale+Z*rise*shot.scale,thick) for offset,rise,thick in
                [(0,0,.008),(extent*.53,.5,.008),(extent*.88,5,.007),(extent,12,.005),(extent*.86,18,.0025)]]
        rod('grapnel tine '+str(i),path)


def fit_top(person, spec, obj):
    """Close the top's two ends: the scarf onto the neck, and the hem inside the trouser legs.

    The library ends a shell with a dark lid a little way inside. Her scarf is far wider than her
    neck, so that lid showed as a black disc under her chin. And her top ends on her thighs, where a
    lid's edge stood off the legs as a hem.
    """
    # Each slit duplicates one longitudinal column so the edges can move apart.
    slits = spec.get('slits', {})
    around = spec['around'] + sum(edge in slits for edge in ('front', 'back'))
    mesh = obj.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    rings = co.reshape(-1, around, 3)
    if 'underarm_fit' in person.spec:
        rows, scales = np.transpose(person.spec['underarm_fit'])
        front = person.shots['front']
        row = front.ground - rings[:,:,2] / front.scale
        rings[:,:,0] *= np.interp(row, rows, scales, left=1., right=1.)
    # The first ring becomes a ring inside the neck. Her scarf lies snug: under the chin at the front, and up
    # to the jaw at the sides and the nape, so its top rises from the measured rim to the neck.
    radius, under, jaw = spec['neck_ring']
    low, high = person.joints['neck'], person.joints['head']
    way = rings[0, :, :2] - rings[0, :, :2].mean(0)
    turn = np.degrees(np.arctan2(np.abs(way[:, 0]), -way[:, 1]))
    front = person.z(person.spec['head']['chin']) - under
    z = front + (person.z(jaw) - front) * smooth(20, 80, turn)
    middle = low[:2] + (high[:2] - low[:2]) * ((z[:, None] - low[2]) / (high[2] - low[2]))
    rings[0, :, :2] = middle + way / np.linalg.norm(way, axis=1)[:, None] * radius
    rings[0, :, 2] = z
    # The last rings draw in, so the top's end lies inside the legs' shells.
    depth, drawn = spec['tuck']
    floor = rings[-1, :, 2].mean()
    middle = rings[-1, :, :2].mean(0)
    low_down = smooth(floor + depth, floor, rings[..., 2])
    rings[..., :2] = middle + (rings[..., :2] - middle) * (1 - (1 - np.array(drawn)) * low_down[..., None])
    mesh.vertices.foreach_set('co', rings.ravel())
    mesh.update()
    if not slits:
        add_caps(person, rings, B['read_object'](obj)[2], {'bottom': (.9, 0)})


def fit_bracer_return(level, front, spec):
    """Fit the reduced inner sleeve edge to its photographed opening."""
    for side, samples in spec.get('forearm_inside', {}).items():
        rows, cols = np.transpose(samples)
        for vertex in level.data.vertices:
            row = front.ground - vertex.co.z / front.scale
            if not rows[0] <= row <= rows[-1]:
                continue
            names = [level.vertex_groups[g.group].name for g in vertex.groups if g.weight > 0]
            if not any(name.endswith('.' + side) and ('arm' in name or 'hand' in name) for name in names):
                continue
            edge = (np.interp(row, rows, cols) - spec['crops']['front'][0] - front.centre) * front.scale
            vertex.co.x = (max if side == 'R' else min)(vertex.co.x, edge)
        level.data.update()


def arm(person, spec, side):
    """An arm's shell: as wide as the arm's own pixels on the front photograph, as deep as the profile shows the arm."""
    front = person.shots['front']
    mask = person.arm_masks[side]
    # Follow the inner bracer edge before reduction; a long far triangle
    # can otherwise bridge the narrow gap beside a full-length coat.
    if side in person.spec.get('forearm_inside', {}):
        axis, cols = np.transpose(person.spec['forearm_inside'][side])
        mask = mask.copy()
        for row in range(int(axis[0]), int(axis[-1])+1):
            edge = int(np.interp(row, axis, cols))-person.spec['crops']['front'][0]
            if side == 'R':
                mask[row,:edge] = False
            else:
                mask[row,edge+1:] = False
    high, wide = mask.shape
    middle, half = person.arm_depth
    points = [person.joints[name + side] for name in ('shoulder', 'elbow', 'wrist')]
    points.append(points[-1] + unit(points[-1] - points[-2]) * spec.get('extend', 0))
    lengths = np.cumsum([0] + [np.linalg.norm(b - a) for a, b in zip(points, points[1:])])
    stations = []
    for s in np.arange(0, lengths[-1] + .001, .0125):
        i = min(int(np.searchsorted(lengths, s, 'right')) - 1, len(points) - 2)
        t = unit(points[i + 1] - points[i])
        centre = points[i] + t * (s - lengths[i])
        e1 = unit(np.cross(t, Y))
        col, row = front.px(centre)
        step = np.array((e1[0], -e1[2]))
        step /= np.linalg.norm(step)
        found = []
        for sign in (1, -1):
            reach = max(30., .105 / front.scale) if 'photos' in person.spec else 30.
            for k in range(1, round(2*reach)):
                c, r = int(round(col + sign * step[0] * k / 2)), int(round(row + sign * step[1] * k / 2))
                if not (0 <= r < high and 0 <= c < wide) or not mask[r, c]:
                    reach = (k - 1) / 2
                    break
            found.append(reach)
        a = (found[0] + found[1]) / 2 * front.scale
        centre = centre + e1 * (found[0] - found[1]) / 2 * front.scale
        centre[1] = middle(centre[2])
        stations.append([s, centre, t, e1, a, 0.])
    widths = np.array([st[4] for st in stations])
    widths[widths == 0] = np.median(widths[widths > 0])
    widths = np.median(np.stack([np.roll(widths, 1), widths, np.roll(widths, -1)]), axis=0)
    widths[[0, -1]] = widths[[1, -2]]
    for station, a in zip(stations, widths):
        station[4] = float(a)
        # A raised arm shows its depth as its height: an arm much deeper than it is wide reads as a slab.
        station[5] = float(np.clip(half(station[1][2]), a * .9, a * spec['deepest']))
    if 'drape' in spec:
        distance, widths, depths = np.transpose(spec['drape'])
        for station in stations:
            arc, centre, tangent = station[:3]
            if arc > distance[-1] + .055:
                continue
            influence = float(np.clip((distance[-1]+.055-arc)/.055,0.,1.))
            segment = min(np.searchsorted(lengths,arc,'right')-1,len(points)-2)
            axis = points[segment] + tangent*(arc-lengths[segment])
            # Put the crown inside the coat's armhole. The cloth then falls away
            # from the upper arm to a slightly wider hem over the wrapped elbow.
            axis[0] *= 1. - .16*max(0.,1.-arc/.16)
            centre[0] += influence*(axis[0]-centre[0])
            centre[2] += influence*.008*max(0.,1.-arc/.16)
            station[4] += influence*(np.interp(arc,distance,widths)-station[4])
            station[5] += influence*(np.interp(arc,distance,depths)-station[5])
    stations = thin(stations, .003, .05, lambda st: (st[0], st[4], st[5], *st[1]))
    # The arm ends in a ball at the shoulder. Her top is sleeveless, so the ball is her bare shoulder: it
    # shows above the armhole and turns with the arm.
    s0, c0, t0, e0, a0, b0 = stations[0]
    stations = [*([s0 - up, c0 - t0 * up, t0, e0, a0 * share, b0 * share] for up, share in spec['ball']), *stations]
    rings = np.array([section(c, e1, unit(np.cross(e1, t)), a, b, spec['around'], 2.) for s, c, t, e1, a, b in stations])
    return finish_shell(person, spec, side, rings, [st[0] for st in stations], lengths)


# ---------------------------------------------------------------------------
# Build, export, review pictures

def wear_surface(person, material):
    """Keep the metal hardware and worn cloth in one draw using the same atlas cells."""
    size = person.spec['atlas']
    cells, _ = B['pack'](person.parts, size-16)
    rgba = np.empty((size, size, 4), np.float32)
    rgba[:] = (1,.91,0,1)
    for part in person.parts:
        if 'surface' not in part:
            continue
        x,y,w,h = cells[part['name']]
        rough, metal = part['surface']
        rgba[y-2:y+h+2,x-2:x+w+2] = (1,rough,metal,1)
    surface = bpy.data.images.new(person.key+' hardware and cloth',size,size,alpha=False)
    surface.colorspace_settings.name = 'Non-Color'
    surface.pixels.foreach_set(rgba[::-1].ravel())
    surface.pack()
    nodes = material.node_tree.nodes
    source = nodes.new('ShaderNodeTexImage')
    source.image = surface
    channels = nodes.new('ShaderNodeSeparateColor')
    shader = nodes.get('Principled BSDF')
    link = material.node_tree.links.new
    link(source.outputs['Color'],channels.inputs['Color'])
    link(channels.outputs['Green'],shader.inputs['Roughness'])
    link(channels.outputs['Blue'],shader.inputs['Metallic'])


def front_coordinates(spec):
    """The fitting table records columns on the whole sheet; shells work in the front crop."""
    offset = spec['crops']['front'][0]
    arms = {side:{label:(col-offset,row) for label,(col,row) in marks.items()} for side,marks in spec['arms'].items()}
    photos = dict(spec['hands']['photo'])
    photos['front'] = {side:(a-offset,b,c-offset,d) for side,(a,b,c,d) in photos['front'].items()}
    outline = [(row,left-offset,right-offset) for row,left,right in spec.get('hip_outline',[])]
    fittings = [(name,col-offset,*rest) for name,col,*rest in spec.get('fittings',[])]
    legs = [(row, *(col-offset for col in edges)) for row,*edges in spec.get('leg_outline',[])]
    return {**spec,'arms':arms,'hands':{**spec['hands'],'photo':photos},'hip_outline':outline,
            'leg_outline':legs,'fittings':fittings}


def arm_rest_fit(person, side):
    """Map the photographed A pose into the fighter's relaxed arm position."""
    angle = math.radians(person.spec['rest_arm_degrees'][side])
    c,s = math.cos(angle),math.sin(angle)
    rotation = np.array([[c,-s,0],[s,c,0],[0,0,1]],dtype=float)
    x,y,z = person.joints['shoulder'+side]
    pivot = np.array([x,z,-y])
    transform = np.eye(4)
    transform[:3,:3] = rotation
    transform[:3,3] = pivot-rotation@pivot
    return transform


def rest_meshes(person, levels):
    """Keep both the measured photo mesh and the editable fighter rest mesh."""
    pairs=[]
    for level in levels:
        photo = np.empty(len(level.data.vertices)*3,dtype=np.float32)
        level.data.vertices.foreach_get('co',photo)
        neutral = photo.copy().reshape(-1,3)
        for side in 'LR':
            indices = [v.index for v in level.data.vertices if any(
                g.weight>0 and level.vertex_groups[g.group].name in
                ('upper_arm.'+side,'forearm.'+side,'hand.'+side) for g in v.groups)]
            xyz = neutral[indices]
            gltf = np.column_stack((xyz[:,0],xyz[:,2],-xyz[:,1],np.ones(len(xyz))))
            fitted = gltf @ arm_rest_fit(person,side).T
            neutral[indices] = np.column_stack((fitted[:,0],-fitted[:,2],fitted[:,1]))
        neutral = neutral.ravel()
        level.data.vertices.foreach_set('co',neutral)
        level.data.update()
        pairs.append((level,photo,neutral))
    return pairs


def fit_photo_bind(target, person):
    """Keep photo-space vertices and bind them to the neutral animated skeleton."""
    import struct
    data = bytearray(target.read_bytes())
    length = struct.unpack_from('<I',data,12)[0]
    doc = json.loads(data[20:20+length])
    binary = 28+length
    done = set()
    for skin in doc['skins']:
        index = skin['inverseBindMatrices']
        if index in done:
            continue
        done.add(index)
        accessor = doc['accessors'][index]
        view = doc['bufferViews'][accessor['bufferView']]
        assert accessor['type'] == 'MAT4' and accessor['componentType'] == 5126
        for i,node in enumerate(skin['joints']):
            name = doc['nodes'][node]['name']
            if not name.startswith(('upper_arm.','forearm.','hand.')):
                continue
            at=binary+view.get('byteOffset',0)+accessor.get('byteOffset',0)+i*view.get('byteStride',64)
            matrix=np.array(struct.unpack_from('<16f',data,at)).reshape(4,4).T
            fitted=matrix@arm_rest_fit(person,name[-1])
            struct.pack_into('<16f',data,at,*fitted.T.ravel())
    target.write_bytes(data)


def build(key, spec):
    started = time.time()
    spec = front_coordinates(spec)
    print(f'{key}: way B on today\'s crew skeleton, from {spec["sheet"]}')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    BASES[spec['base']] = spec['base_facts']
    shots = crew_views(spec)
    rig, joints = read_rig(spec)
    person = CrewPerson(key, spec, shots, joints)

    front, left = shots['front'], spec['crops']['left'][0]
    lines = arm_lines(spec, front.mask)
    arms, person.arm_masks, rest = split_front(spec, front.mask, lines)
    moves = lay_arms(person, spec, arms)
    cover_profiles(person, spec)
    # The trunk and legs are measured without the arms, the canister and the scarf's tail.
    rows = np.arange(front.mask.shape[0])[:, None]
    limit = np.interp(rows, [row for row, _ in spec['trunk_back']], [col - left for _, col in spec['trunk_back']])
    span = (rows >= spec['trunk_back'][0][0]) & (rows <= spec['trunk_back'][-1][0])
    profile = shots['left'].mask & ~(span & (np.arange(shots['left'].mask.shape[1])[None, :] < limit))
    # The belt and holster do not set her hip width. Use the cloth edge visible inside
    # those fittings at the front, including the lower edge of her trouser pockets.
    outline = spec.get('hip_outline', [])
    if outline:
        row_axis, lefts, rights = np.transpose(outline)
        for row in range(outline[0][0], outline[-1][0]+1):
            rest[row, :int(np.interp(row, row_axis, lefts))] = False
            rest[row, int(np.interp(row, row_axis, rights))+1:] = False
    crotch = next(row for row in range(spec['arms']['L']['armpit'][1], spec['sole']) if not rest[row, front.centre])
    print(f'  the legs part at row {crotch}')
    # The trousers' outline is evened out below the hands, on the front photograph and on the profile.
    low, window = spec['even']
    leg_rows = range(low, spec['sole'])
    for side in 'LR':
        guide = [front.px(joints[name + side]) for name in ('hip', 'knee', 'ankle')]
        even_run(rest, leg_rows, lambda row, guide=guide: np.interp(row, [p[1] for p in guide], [p[0] for p in guide]), window)
    guide = [shots['left'].px(joints[name + 'L']) for name in ('hip', 'knee', 'ankle')]
    even_run(profile, leg_rows, lambda row: np.interp(row, [p[1] for p in guide], [p[0] for p in guide]), window)
    body_masks = {'front': rest, 'left': profile, 'side': profile[:, ::-1].copy()}
    if args.render:
        folder = Path(args.render)
        folder.mkdir(parents=True, exist_ok=True)
        for name, mask in {'front': front.mask, 'front-rest': rest, 'front-arm-L': person.arm_masks['L'], 'front-arm-R': person.arm_masks['R'],
                           'profile': shots['left'].mask, 'profile-rest': profile, 'rear': shots['rear'].mask,
                           'profile-arm': shots['left'].cover[0]}.items():
            save_mask(folder, f'{key}-mask-{name}', mask)

    # The photographs give the shell's hand boxes in the sheet's columns.
    hands = {**spec['hands'], 'photo': dict(spec['hands']['photo'])}
    rear_left = spec['crops']['rear'][0]
    hands['photo']['rear'] = {side: (a - rear_left, b, c - rear_left, d) for side, (a, b, c, d) in hands['photo']['rear'].items()}
    a, b, c, d = hands['photo']['left']
    wide = shots['left'].mask.shape[1]
    hands['photo']['left'] = (a - left, b, c - left, d)
    hands['photo']['side'] = (wide - 1 - (c - left), b, wide - 1 - (a - left), d)
    person.spec = {**spec, 'hands': hands}

    base = Base(spec['base'])
    B['head_builder'].add(person, Shot, make_object, wrap, root)
    add_hands(person, base)
    for shell in spec['shells']:
        for side in ('LR' if shell.get('sides') else ('',)):
            if shell['kind'] == 'arm':
                arm(person, shell, side)
            else:
                joints = dict(person.joints)
                if shell.get('limit') == 'armpits':
                    # The library stops a trunk 15 mm outside each shoulder joint, which suits a coat's shoulder.
                    # Her top stops at its armhole seam, so the line starts there.
                    for side_of, sign in (('L', -1), ('R', 1)):
                        joint = person.joints['shoulder' + side_of].copy()
                        seam = lines[side_of][int(round(front.ground - joint[2] / front.scale))]
                        joint[0] = (seam - front.centre) * front.scale - sign * .015
                        person.joints['shoulder' + side_of] = joint
                with person.measured_on(body_masks):
                    obj = column(person, shell, side)
                person.joints = joints
                if 'tuck' in shell:
                    fit_top(person, shell, obj)
    if spec.get('coat_skirts'):
        coat_skirts(person, spec['coat_skirts'])
    if spec.get('rope'):
        shoulder_rope(person,spec['rope'])
    if spec.get('grapnel'):
        grappling_hook(person, spec['grapnel'])
    for item in spec.get('fittings', []):
        fit_hardware(person, item)
    if spec.get('armband'):
        sleeve_band(person,spec['armband'])
    for direction, rows in spec.get('bib', {}).items():
        steel_bib(person,direction+' bib',rows,back=direction=='rear')
    for direction, rows in spec.get('harness', {}).items():
        harness(person,rows,back=direction=='rear')
    if 'canister' in spec:
        rear_col, top, bottom, profile_col, radius = spec['canister']
        rear = shots['rear']
        x = (spec['crops']['rear'][2] - rear_col) * rear.scale
        y = (spec['crops']['left'][2] - profile_col) * rear.scale
        rings = []
        for t, r in [(0,.34),(.07,.34),(.1,.72),(.17,.94),(.21,.94),(.24,.84),(.72,.84),(.75,.98),(.81,.98),(.84,.87),(.95,.87),(1,.54)]:
            centre = np.array([x, y+(t-.5)*.032, person.z(top*(1-t)+bottom*t)])
            rings.append(section(centre, X, Y, radius*rear.scale*r, radius*rear.scale*r, 14, 2))
        # The tab hooks over her belt. It meets the shoulder of the cylinder
        # below the valve, leaving the rest of the canister hanging clear.
        tab = []
        for blend in [0,.18,.82,1]:
            at = np.array([x*(.46+.54*blend), y*(.58+.35*blend), person.z(top+11)])
            tab.append(section(at, Y, Z, .023, .017, 8, 3))
        add_shell(person,'cylinder-belt-tab',np.array(tab),{'pelvis':1},{'top':(.05,0),'bottom':(.05,0)})
        person.parts[-1]['scarf'] = rear
        person.parts[-1]['rigid'] = 'pelvis'
        add_shell(person, 'belt-cylinder', np.array(rings), {'pelvis':1}, {'top':(.04,0),'bottom':(.04,0)})
        person.parts[-1]['scarf'] = rear
        person.parts[-1]['rigid'] = 'pelvis'
        person.parts[-1]['surface'] = (.56,.56)
    image, caps = paint(person)
    if key in ('ash-smotherer','ash-thrower','ash-raider'):
        # Retain every thread and eye pixel at the full photo resolution. Rounding
        # to the nearest even byte costs at most one level per colour channel.
        rgba = np.empty((spec['atlas'], spec['atlas'], 4), dtype=np.float32)
        image.pixels.foreach_get(rgba.ravel())
        # In the first town picture the blanket read 183/166/135 against its
        # studio patch at 96/91/91. Leave the exposed hands and sack alone.
        cells, _ = B['pack'](person.parts, spec['atlas']-16)
        shades = spec.get('ash_shades', {'top': .66, 'armL': .71, 'armR': .71,
                                        'legL': .76, 'legR': .76, 'head': .79})
        for name, shade in shades.items():
            x, y, w, h = cells[name]
            rgba[::-1][y-2:y+h+2, x-2:x+w+2, :3] *= shade
        rgba[..., :3] = np.clip(np.rint(rgba[..., :3]*127.5)*2, 0, 255)/255
        image.pixels.foreach_set(rgba.ravel())
        image.pack()
        packed = compress_atlas(image.packed_file.data)
        image.pack(data=packed, data_len=len(packed))
    if key in ('dune', 'vesper'):
        # Adjust only the photographed material that the paired game view showed too light.
        cells, _ = B['pack'](person.parts, spec['atlas']-16)
        name = 'armR' if key == 'dune' else 'head'
        x, y, w, h = cells[name]
        rgba = np.empty((spec['atlas'], spec['atlas'], 4), dtype=np.float32)
        image.pixels.foreach_get(rgba.ravel())
        patch = rgba[::-1][y-2:y+h+2, x-2:x+w+2, :3]
        if key == 'dune':
            patch *= .79
        else:
            # Preserve the portrait's eyes and cheek folds at talking distance.
            smooth = (patch[1:-1,:-2]+patch[1:-1,2:]+patch[:-2,1:-1]+patch[2:,1:-1])*.25
            patch[1:-1,1:-1] += .65*(patch[1:-1,1:-1]-smooth)
            patch[:] = np.clip((patch-.25)*1.07+.25,0,1)*.78
        image.pixels.foreach_set(rgba.ravel())
        image.pack()


    material = bpy.data.materials.new(key + '-b photographs')
    material.use_nodes = True
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Metallic'].default_value = 0
    shader.inputs['Roughness'].default_value = .9
    texture = material.node_tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    material.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    if any('surface' in part for part in person.parts):
        wear_surface(person, material)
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
    from crew_shell import clip_trunk_outline, levels, photo_edge_fit
    body, far = levels(body, key, spec['height'], spec['rig_width'],
                       {i:part['rigid'] for i, part in enumerate(person.parts) if 'rigid' in part},
                       spec.get('fitting_falloff', 2.), spec.get('solid_limbs', ()),
                       spec.get('near_parts', (4260,1040)),
                       neck_fit=({i for i,part in enumerate(person.parts) if part['name'] in ('head','inner neck')},
                                 person.z(spec['head']['chin']), person.z(spec['head']['neck_to']),spec.get('mask_return'))
                       if spec.get('collar_bind') else None)
    if key.startswith('ash-'):
        # GLTF flips the atlas vertical coordinate back to the photograph's row.
        def cell_box(name):
            x, y, w, h = cells[name]
            return [value/spec['atlas'] for value in (x-1,y-1,x+w+1,y+h+1)]
        for level in (body, far):
            level['coatUv'] = cell_box('top')
            if key != 'ash-thrower':
                level['coatSleeves'] = cell_box('armL') + cell_box('armR')
    if spec.get('fit_final_outline'):
        for level in (body, far):
            clip_trunk_outline(level, front.mask, front.centre, front.ground, front.scale, spec['height'])
            fit_bracer_return(level, front, spec)
    if hasattr(front,'studio_air'):
        for level in (body, far):
            photo_edge_fit(level,front,lines,spec)
            if spec.get('fit_final_outline'):
                clip_trunk_outline(level, front.mask, front.centre, front.ground, front.scale, spec['height'])

    # Each shoulder joint moves to the middle of its arm. The bone keeps its direction, so every movement
    # keyed on it turns the arm the same way as before.
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side, move in moves.items():
        bone = rig.data.edit_bones['upper_arm.' + side]
        bone.head, bone.tail = bone.head + Vector(move), bone.tail + Vector(move)
    if 'arm_centres' in spec:
        # The open A pose has its elbows and wrists farther from the torso.
        # Move the pivots while retaining every original bone direction and key.
        for side in 'LR':
            for guide, name in [('elbow','forearm.'),('wrist','hand.')]:
                bone = rig.data.edit_bones[name+side]
                x,y,z = person.joints[guide+side]
                if 'rest_arm_degrees' in spec:
                    x,z,back,_ = arm_rest_fit(person,side) @ np.array([x,z,-y,1])
                    y = -back
                delta = Vector((x,y,z)) - bone.head
                bone.head, bone.tail = bone.head + delta, bone.tail + delta
    bpy.ops.object.mode_set(mode='OBJECT')
    missing = [g.name for g in body.vertex_groups if g.name not in rig.data.bones]
    assert not missing, f'weights for joints the skeleton does not have: {missing}'
    for level in (body, far):
        level.parent = rig
        level.modifiers.new('joints', 'ARMATURE').object = rig
    # Author the ground contacts on the body as it stands in the game.
    rest_pairs = rest_meshes(person,(body,far)) if 'rest_arm_degrees' in spec else []
    if key == 'ash-smotherer':
        actions, support = animate(rig, body, spec['height'], SMOTHERER_DURATIONS, ash_pose, reach_burner)
    elif key in ('ash-thrower','ash-raider'):
        role = key.removeprefix('ash-')
        ash_actions = {name: seconds for name,seconds in SMOTHERER_DURATIONS.items() if name not in ('climb','smother')}
        if role == 'thrower':
            ash_actions['throw'] = .8
        else:
            ash_actions['ride'] = 1.
        actions, support = animate(rig, body, spec['height'], ash_actions,
                                   lambda clip,time,rotate: ash_pose(clip,time,rotate,role),
                                   throw_wrist if role == 'thrower' else riding_limbs)
    else:
        actions, support = animate(rig, body, spec['height'])

    # The arm check of tools/test-people-bodies.mjs, at the source: no point of the trunk, legs, head or hair
    # follows an arm joint, and no point of an arm or a hand follows anything else.
    arm_groups = {g.index for g in body.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
    mixed = loose = 0
    for vertex in body.data.vertices:
        on_arm = sum(g.weight for g in vertex.groups if g.group in arm_groups)
        total = sum(g.weight for g in vertex.groups)
        mixed += 1e-4 < on_arm < total - 1e-4
        loose += total < .99
    assert not mixed, f'{mixed} points follow both an arm joint and another joint'
    assert not loose, f'{loose} points follow no joint fully'

    mesh = body.data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    far.data.calc_loop_triangles()
    far_count = len(far.data.loop_triangles)
    tall = max(v.co.z for v in mesh.vertices) - min(v.co.z for v in mesh.vertices)
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / spec['out']
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (rig, body, far):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.context.scene.frame_set(1)
    for level,photo,_ in rest_pairs:
        level.data.vertices.foreach_set('co',photo)
        level.data.update()
    # Every movement starts at 0 s (PEOPLE-MOTION-CREW). The keys sit from frame 1, and without the slide the file
    # held the first pose for a frame and then ran one frame late: the game moves the walk and the run by distance
    # from 0, and a planted foot slid one frame of ground.
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', use_selection=True, export_yup=True,
                              export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
                              export_anim_slide_to_zero=True,
                              export_skins=True, export_materials='EXPORT', export_extras=True,
                              export_image_format='AUTO')
    if 'rest_arm_degrees' in spec:
        fit_photo_bind(target,person)
        for level,_,neutral in rest_pairs:
            level.data.vertices.foreach_set('co',neutral)
            level.data.update()
    # The editable atlases are the exact PNGs drawn by the game. Only their
    # embedded versions belong under public/. Keep the editable scene outside it.
    EDITABLE.mkdir(parents=True, exist_ok=True)
    with target.open('rb') as model:
        model.seek(12)
        length = int.from_bytes(model.read(4),'little')
        assert model.read(4) == b'JSON'
        gltf = json.loads(model.read(length))
        model.seek(8, 1)
        binary_start = model.tell()
        pbr = gltf['materials'][0]['pbrMetallicRoughness']
        for role, link in [('color','baseColorTexture'), ('surface','metallicRoughnessTexture')]:
            texture = gltf['textures'][pbr[link]['index']]
            image = gltf['images'][texture['source']]
            assert image['mimeType'] == 'image/png'
            view = gltf['bufferViews'][image['bufferView']]
            model.seek(binary_start + view.get('byteOffset',0))
            (EDITABLE / (key+'-'+role+'.png')).write_bytes(model.read(view['byteLength']))
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(EDITABLE / (key+'.blend')), compress=True)
    if legacy_review:
        from crew_review import matched_views
        matched_views(root, evidence_folder, key, spec, rig, body, far, actions, support, target,
                      EDITABLE, round_number, args.skip_renders)
    size = target.stat().st_size
    print('CREW BODY', json.dumps({
        'subject': key, 'file': str(target), 'bytes': size, 'nearTriangles': count, 'farTriangles': far_count, 'height': round(tall, 3),
        'tracks': [track.name for track in rig.animation_data.nla_tracks],
        'shoulders': {side: [round(float(c), 3) for c in person.joints['shoulder' + side]] for side in 'LR'},
        'seconds': round(time.time() - started, 1)}))
    if args.render:
        far.hide_render = True
        review(key, body, rig, Path(args.render))
    assert count <= spec['max_triangles'] and far_count <= 1740, f'{key}: over its geometry budget'
    assert size <= spec['max_bytes'], f'{key}: {size} bytes exceeds the old {spec["max_bytes"]}-byte file'


def review(key, body, rig, folder):
    """Plain pictures of her standing and in today's movements, to judge before the game's camera stand is run."""
    folder.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 300, 520
    scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('review')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.7, .7, .72, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 1.3
    scene.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 2.2
    scene.collection.objects.link(sun)
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 2.1
    data = rig.animation_data

    def shoot(name, angles, height=.9, tall=2.1, follow=False):
        tiles = []
        camera.data.ortho_scale = tall
        at = Vector((0, 0, height))
        if follow:
            # A movement that carries her off (a fall) is photographed where she is.
            shape = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            points = np.array([shape.matrix_world @ v.co for v in shape.data.vertices])
            at = Vector((points.min(0) + points.max(0)) / 2)
        for angle in angles:
            a = math.radians(angle)
            camera.location = (at.x + 5 * math.sin(a), at.y - 5 * math.cos(a), at.z)
            camera.rotation_euler = (math.pi / 2, 0, a)
            # The light comes from above the camera's left shoulder in every view.
            sun.rotation_euler = (math.radians(55), 0, a - math.radians(35))
            scene.render.filepath = str(folder / f'{key}-{name}-{angle}.png')
            bpy.ops.render.render(write_still=True)
            tiles.append(scene.render.filepath)
        return tiles

    def sheet(name, grid):
        w, h = scene.render.resolution_x, scene.render.resolution_y
        out = np.zeros((h * len(grid), w * len(grid[0]), 4), np.float32)
        for i, line in enumerate(grid):
            for j, path in enumerate(line):
                image = bpy.data.images.load(path)
                pixels = np.empty(w * h * 4, np.float32)
                image.pixels.foreach_get(pixels)
                out[(len(grid) - 1 - i) * h:(len(grid) - i) * h, j * w:(j + 1) * w] = pixels.reshape(h, w, 4)
                bpy.data.images.remove(image)
                os.remove(path)
        picture = bpy.data.images.new(name, out.shape[1], out.shape[0])
        picture.pixels.foreach_set(out.ravel())
        picture.filepath_raw = str(folder / f'{key}-b-{name}.jpg')
        picture.file_format = 'JPEG'
        picture.save()
        print('review sheet:', picture.filepath_raw)

    sheet('stand', [shoot('stand', (0, 40, 90, 140, 180, 270))])
    sheet('close', [shoot('head', (0, 40, 90, 140, 180, 270), 1.58, .62), shoot('trunk', (0, 40, 90, 140, 180, 270), 1.08, 1.05)])
    grid = []
    # Each movement at its middle, but the walk and the sprint at a quarter: their middle is the passing step.
    for clip, part in (('reload', .5), ('aim', .5), ('walk', .25), ('sprint', .25), ('repair', .5), ('knockdown', .5)):
        action = bpy.data.actions[clip]
        data.action = action
        if hasattr(data, 'action_slot') and getattr(action, 'slots', None):
            data.action_slot = action.slots[0]
        first, last = action.frame_range
        scene.frame_set(int(round(first + (last - first) * part)))
        bpy.context.view_layer.update()
        grid.append(shoot(clip, (0, 50, 270), tall=2.7 if clip == 'knockdown' else 2.1, follow=True))
    data.action = None
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
    scene.frame_set(1)
    # One row for each view, one column for each movement.
    sheet('moves', [list(line) for line in zip(*grid)])


for key, row in CREW.items():
    if not args.only or key in args.only.split(','):
        build(key, row)
