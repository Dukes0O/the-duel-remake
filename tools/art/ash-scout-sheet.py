"""Compose the scout review sheet from the native memory-only scenario captures."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('pictures', type=Path)
parser.add_argument('--timing', type=Path)
args = parser.parse_args()
out = ROOT / 'docs/board/looks/ash-vehicles/scout-round-1.jpg'
sheet = Image.new('RGB', (1600, 2100), '#191d1b')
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


def shot(name, box, crop=None):
    picture(args.pictures / (name+'.png'), box, crop)


text(20, 15, 'Ash scout bike / Round 1', title)
text(20, 58, 'Shared TC90 trail bike. Soot-black steel, ash in the seams, stitched leather and a saddlebag firepot.', small)
text(20, 96, '1972 Suzuki TC90 / existing reference', small)
text(550, 96, 'Scout / measured side', small)
text(1080, 96, 'Scout / front', small)
reference = ROOT / 'docs/board/looks/home-ground/bike-round-2.jpg'
picture(reference, (20, 126, 520, 455), (20, 116, 785, 690))
shot('day-side-live', (550, 126, 1050, 455), (365, 190, 905, 605))
shot('day-front-live', (1080, 126, 1580, 455), (380, 170, 910, 680))
text(20, 465, 'Reference reused from Home Ground round 2. Pot, carrier and mounts are additions not shown in that photograph.', small)

text(20, 507, 'Alongside / day')
text(810, 507, 'Alongside / night, shared buggy fire')
shot('day-alongside-live', (20, 540, 790, 960), (340, 180, 970, 640))
shot('night-alongside-live', (810, 540, 1580, 960), (340, 180, 970, 640))
text(20, 970, 'One Ash rider. Glove surfaces reach both grips; boots rest at the pegs. Both tyres follow the drawn slope.', small)

text(20, 1012, 'Opposite side / rider and exhaust')
text(810, 1012, 'Night / scout and four buggies')
shot('day-reverse-live', (20, 1045, 790, 1395), (340, 190, 920, 630))
shot('night-formation-live', (810, 1045, 1580, 1395), (160, 210, 1120, 650))

text(20, 1424, 'First sight / day / 250 m')
text(810, 1424, 'First sight / night / 250 m')
shot('day-encounter-live', (20, 1458, 790, 1891))
shot('night-encounter-live', (810, 1458, 1580, 1891))
shot('day-encounter-live', (20, 1903, 790, 1975), (560, 340, 720, 376))
shot('night-encounter-live', (810, 1903, 1580, 1975), (560, 340, 720, 376))
text(20, 1980, 'The scout alone at his East Road post. Detail strips are enlarged 2x. Full frames use the same camera.', small)
views = json.loads((args.pictures / 'scout-views.json').read_text())
text(20, 2010, f"Bike: {views[0]['triangles']:,} triangles; 5 body/wheel draws, plus coal bed and ember points at night. One rider draw.", small)
if args.timing:
    timing = json.loads(args.timing.read_text())
    text(20, 2040, f"Performance / five moving vehicles at night: median {timing['p50']:.1f} ms; p95 {timing['p95']:.1f} ms; world build {timing['worldBuildMs']:.0f} ms.", small)
else:
    text(20, 2040, 'Performance frame reading pending.', small)
text(20, 2070, 'Builder observations: the small crankcase and cable fittings remain simplified. Claude owns the look verdict.', small)
for quality in range(88, 59, -3):
    sheet.save(out, quality=quality, optimize=True, subsampling=0)
    if out.stat().st_size <= 500_000:
        break
assert out.stat().st_size <= 500_000
print(f'{out.relative_to(ROOT)}: {out.stat().st_size:,} bytes')
