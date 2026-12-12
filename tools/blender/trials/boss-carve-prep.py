"""CAR-METHOD-TRIAL, carve arm: working copies of the Boss 429's generated photographs, fitted to factory sizes.

    python boss-carve-prep.py <out dir>

The generated pictures are not exact: the side picture stands 3% tall and its wheels sit 2% too far apart for its
length. Each working copy is moved row by row (or column by column) so the factory length 4.76 m, wheelbase 2.743 m
and height 1.29 m hold; no size is taken from a picture. The measurements of the working copies are written beside
them in measure.json.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path(r'C:/Users/kyleb/dev/art-library/ford-mustang-boss-429-1969/generated')
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
LENGTH, WHEELBASE, HEIGHT, WIDTH = 4.76, 2.743, 1.29, 1.812


def warp_cols(a, src, dst):
    xs = np.interp(np.arange(a.shape[1]), dst, src)
    lo = np.clip(np.floor(xs).astype(int), 0, a.shape[1] - 1); hi = np.clip(lo + 1, 0, a.shape[1] - 1)
    t = (xs - lo)[None, :, None]
    return a[:, lo] * (1 - t) + a[:, hi] * t


def warp_rows(a, src, dst, fill):
    ys = np.interp(np.arange(a.shape[0]), dst, src, left=-1, right=a.shape[0])
    lo = np.clip(np.floor(ys).astype(int), 0, a.shape[0] - 1); hi = np.clip(lo + 1, 0, a.shape[0] - 1)
    t = (ys - lo)[:, None, None]
    r = a[lo] * (1 - t) + a[hi] * t
    r[ys < 0] = fill
    return r


# Side, 2172 x 724, nose at the left. Bumper's face x 108, tail lamp bezel's x 2036, tyres' bottom y 625, roof y 83.
# Hubs at x 506 and 1638, y 498; tyre radius 126 px.
side = np.asarray(Image.open(SRC / 'side.png').convert('RGB')).astype(np.float32)
START, END, GROUND, ROOF = 108, 2036, 625, 83
k = (END - START) / LENGTH                                   # pixels per metre along the car
over = (LENGTH - WHEELBASE) / 2 * k                          # the picture's two overhangs are equal (398 px each)
side = warp_cols(side, [0, START, 506, 1638, END, side.shape[1] - 1],
                 [0, START, START + over, END - over, END, side.shape[1] - 1])
squash = HEIGHT * k / (GROUND - ROOF)
fill = side[5:15, 5:60].mean(axis=(0, 1))
side = warp_rows(side, [0, GROUND, side.shape[0] - 1], [GROUND - GROUND * squash, GROUND, GROUND + (side.shape[0] - 1 - GROUND) * squash], fill)
side_image = Image.fromarray(np.clip(side, 0, 255).astype(np.uint8))
# The front bumper's chrome tip and the tail lamp's bezel are grey like the studio, so the mask's fill
# runs into them and the carve breaks up at both ends. A thin dark line along the true outline (read from the working
# copy) closes each gap.
from PIL import ImageDraw
pen = ImageDraw.Draw(side_image)
for line in ([(160, 404), (130, 406), (113, 413), (114, 422), (125, 428), (165, 431)],
             [(2050, 362), (2058, 380), (2056, 408), (2032, 432), (2012, 462), (1990, 478)]):
    pen.line(line, fill=(90, 12, 16), width=3)
side_image.save(out / 'boss-side.png')
hub_y = GROUND - (GROUND - 498) * squash

# Top, 1024 x 1536, nose up. Nose y 57, rear bumper y 1452; hubs (tyres seen beside the body) y 341 and 1170; body
# x 248 to 768 at the doors. Rows are moved so the hubs sit at the factory wheelbase.
top = np.asarray(Image.open(SRC / 'top.png').convert('RGB')).astype(np.float32)
T0, T1 = 57, 1452
kt = (T1 - T0) / LENGTH
overt = (LENGTH - WHEELBASE) / 2 * kt
# The overhead camera is not far off, so the roof, nearer it, is drawn larger than the bonnet (328 against 247 pixels
# a metre): its windscreen lands 14 cm ahead of the side picture's. Rows are moved to marks read off the side
# picture, in metres from the bumper's face: front hub, windscreen's base (side x 830) and top (side x 990), rear hub.
def side_m(x):
    return (START + over + (x - 506) * (END - START - 2 * over) / (1638 - 506) - START) / k


marks = [(T0, 0), (341, over / k), (535, side_m(830)), (655, side_m(990)), (1170, LENGTH - over / k), (T1, LENGTH)]
top = warp_rows(top, [0] + [r for r, _ in marks] + [top.shape[0] - 1],
                [0] + [T0 + d * kt for _, d in marks] + [top.shape[0] - 1], 0)
Image.fromarray(np.clip(top, 0, 255).astype(np.uint8)).save(out / 'boss-top.png')

for name in ('front', 'rear'):
    Image.open(SRC / f'{name}.png').convert('RGB').save(out / f'boss-{name}.png')
Image.open(SRC / 'front-three-quarter.png').convert('RGB').save(out / 'boss-quarter.png')

# Under the overhangs the picture's floor shadow joins the body. The valance's underside, read from a grid over the
# source picture (x, the row below which is floor), each step moved into the working copy.
def fx(x):
    if x <= START: return x
    if x <= 506: return START + (x - START) * over / (506 - START)
    if x >= 1638: return END - (END - x) * over / (END - 1638)
    return x


def fy(y):
    return GROUND - (GROUND - y) * squash


under_ends = [[int(fx(x0)), int(fy(y)), int(fx(x1)) + 1, 724] for x0, x1, y in
              ((0, 150, 450), (150, 200, 480), (200, 260, 545), (260, 385, 585), (1770, 2172, 505))]
measure = {
    'length': LENGTH, 'wheelbase': WHEELBASE, 'height': HEIGHT, 'width': WIDTH,
    'side': {'start': START, 'end': END, 'ground': GROUND, 'k': k,
             'hubs': [[START + over, hub_y], [END - over, hub_y]], 'wheel_px': 126 * squash,
             # Below the sills between the tyres the picture shows the floor and the car's shadow.
             'cut': [[int(START + over + 135), int(GROUND - 82 * squash), int(END - over - 135), 724]] + under_ends},
    'top': {'front': T0, 'rear': T1, 'centre': 508, 'x_scale': WIDTH / 520},
    # Front, 1672 x 941: body x 193 to 1473, roof y 22, tyres' bottom y 909. Lamps (287, 496), (480, 496),
    # (1191, 496), (1383, 496), radius 57 px. The left tyre's tread x 200 to 373, rows 790 to 900 (below the valance).
    'front': {'centre': 833, 'ground': 909, 'top': 22,
              'lamps': [[287, 496], [480, 496], [1191, 496], [1383, 496]], 'lamp_px': 57,
              'tread': [286, 86, 790, 900],
              # Its door mirrors stand out beside the bonnet; left in, they widen the whole front half at that height
              # into a shelf along the wings' tops.
              'cut': [[380, 760, 1290, 941], [0, 180, 362, 300], [1310, 180, 1672, 300]]},
    # Rear, 1672 x 941: body x 221 to 1445, roof y 36, tyres' bottom y 898.
    'rear': {'centre': 833, 'ground': 898, 'top': 36, 'cut': [[380, 740, 1280, 941]]},
}
(out / 'measure.json').write_text(json.dumps(measure, indent=1), encoding='utf-8')
print(json.dumps(measure, indent=1))
