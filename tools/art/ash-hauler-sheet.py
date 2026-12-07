"""Compose the ember hauler review sheet from the native memory-only scenario captures.

python tools/art/ash-hauler-sheet.py PICTURES [--timing TIMING_DIR]
PICTURES holds the ash-ember-hauler scenario's day and night captures and
hauler-views.json; TIMING_DIR holds the ASH_HAULER_TIMING=1 run's
four-haulers.json and its night formation picture.
"""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('pictures', type=Path)
parser.add_argument('--timing', type=Path)
args = parser.parse_args()
out = ROOT / 'docs/board/looks/ash-vehicles/hauler-round-1.jpg'
sheet = Image.new('RGB', (1600, 2440), '#191d1b')
draw = ImageDraw.Draw(sheet)
font_path = 'C:/Windows/Fonts/arial.ttf'
font = ImageFont.truetype(font_path, 21)
small = ImageFont.truetype(font_path, 18)
title = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 31)


def text(x, y, label, face=font, color='#e8e8df'):
    draw.text((x, y), label, font=face, fill=color)


def picture(image, box, crop=None):
    image = Image.open(image).convert('RGB') if isinstance(image, Path) else image
    if crop:
        image = image.crop(crop)
    image = ImageOps.contain(image, (box[2]-box[0], box[3]-box[1]), Image.Resampling.LANCZOS)
    sheet.paste(image, (box[0]+(box[2]-box[0]-image.width)//2, box[1]+(box[3]-box[1]-image.height)//2))


def shot(name, box, crop=None, folder=None):
    picture((folder or args.pictures) / (name+'.png'), box, crop)


text(20, 15, 'Ash ember hauler / Round 1', title)
text(20, 58, "The town's photographed flatbed, cut down: no doors, no rear axle, a short bed and a riveted fire basket.", small)
text(20, 96, 'Started from: the town flatbed\'s side plate', small)
text(550, 96, 'Hauler / side, driver\'s side', small)
text(1080, 96, 'Hauler / front', small)
picture(ROOT / 'tools/blender/references/town/supply-side.jpg', (20, 126, 520, 455), (15, 80, 945, 455))
shot('day-side-live', (550, 126, 1050, 455), (290, 150, 1030, 540))
shot('day-front-live', (1080, 126, 1580, 455), (400, 200, 840, 520))
text(20, 465, 'Same body photographs as the town truck (trucks-1.glb, "supply-truck"). No new model file and no new pictures.', small)

text(20, 507, 'Hauler / three-quarters')
text(810, 507, "The furnace riders' watch / day")
shot('day-three-live', (20, 540, 790, 960), (330, 180, 930, 530))
shot('day-watch-live', (810, 540, 1580, 960), (250, 200, 1050, 470))
text(20, 970, 'Soot-black steel, ash dust low on the body and along the rails, heat tints on the basket, stitched bellows leather.', small)

text(20, 1012, 'Alongside / day')
text(810, 1012, 'Alongside / night, the buggy\'s coals in a bigger bed')
shot('day-alongside-live', (20, 1045, 790, 1465), (240, 70, 1280, 670))
shot('night-alongside-live', (810, 1045, 1580, 1465), (240, 70, 1280, 670))
text(20, 1475, 'One Ash rider on the bench. Gloves hold the rim, boots rest on the cab floor. Four tyres follow the drawn ground.', small)

text(20, 1517, "The furnace riders' watch / night")
text(810, 1517, 'Night / four haulers moving (timing run)')
shot('night-watch-live', (20, 1550, 790, 1900), (250, 200, 1050, 470))
if args.timing and (args.timing / 'night-formation-live.png').exists():
    shot('night-formation-live', (810, 1550, 1580, 1900), folder=args.timing)
else:
    text(830, 1700, 'Timing run pending.', small)

text(20, 1930, 'First sight / day / 250 m')
text(810, 1930, 'First sight / night / 250 m')
shot('day-encounter-live', (20, 1963, 790, 2210))
shot('night-encounter-live', (810, 1963, 1580, 2210))
shot('day-encounter-live', (20, 2218, 790, 2338), (575, 338, 705, 378))
shot('night-encounter-live', (810, 2218, 1580, 2338), (575, 338, 705, 378))
text(20, 2346, "The pair coming over the watch's edge, the first place a car's eye 250 m out can see them. Strips: the same frames, 3x.", small)
views = json.loads((args.pictures / 'hauler-views.json').read_text())
text(20, 2376, f"Hauler: {views[0]['triangles']:,} triangles in {views[0]['draws']} meshes; the coal bed and draught holes draw only at night, with the cinders. One rider draw.", small)
if args.timing:
    timing = json.loads((args.timing / 'four-haulers.json').read_text())
    text(20, 2406, f"Performance / four moving haulers at night: median {timing['p50']:.1f} ms; p95 {timing['p95']:.1f} ms; longest {timing['max']:.1f} ms; world build {timing['worldBuildMs']:.0f} ms.", small)
else:
    text(20, 2406, 'Performance frame reading pending.', small)
for quality in range(88, 59, -3):
    sheet.save(out, quality=quality, optimize=True, subsampling=0)
    if out.stat().st_size <= 500_000:
        break
assert out.stat().st_size <= 500_000
print(f'{out.relative_to(ROOT)}: {out.stat().st_size:,} bytes')
