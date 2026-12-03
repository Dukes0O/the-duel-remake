"""Rebuild the one Night 1 review sheet from the private look scenario's captures."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import argparse

parser = argparse.ArgumentParser()
parser.add_argument('--captures', type=Path, required=True)
parser.add_argument('--round', type=int, choices=[1, 2, 3], default=1)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
sources = root / 'tools/blender/references/night-1'
out = root / f'docs/board/looks/night-1/round-{args.round}.jpg'
if args.round == 2:
    sheet = Image.new('RGB', (1920, 650), '#202626')
    draw = ImageDraw.Draw(sheet)
    title = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 30)
    font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 22)
    draw.text((24, 18), 'NIGHT 1 / RESULT WITHOUT TALK PLATES', fill='#f1e4ca', font=title)
    draw.text((24, 62), 'Round 2 | 30 November 2026 | Memory-only browser, 1280 x 720 | Claude verdict pending', fill='#c2c8c3', font=font)
    for col, quality in enumerate(['performance', 'high']):
        capture = Image.open(args.captures / f'{quality}-result.png').convert('RGB')
        capture = ImageOps.contain(capture, (936, 527))
        sheet.paste(capture, (12 + col * 960, 100))
        draw.text((24 + col * 960, 625), quality.capitalize() + ' / Night 1 result', fill='#f1e4ca', font=font)
    out.parent.mkdir(parents=True, exist_ok=True)
    for quality in range(88, 29, -2):
        sheet.save(out, quality=quality, optimize=True)
        if out.stat().st_size <= 500_000:
            break
    else:
        raise RuntimeError('Review sheet exceeds 500 KB')
    print(f'{out}: {out.stat().st_size} bytes')
    raise SystemExit(0)
if args.round == 3:
    # NIGHT-1-BRIDGE-LOOK: the Girder Bridge's ash in the warning second and in the fall, and an ash bank.
    sheet = Image.new('RGB', (1920, 890), '#202626')
    draw = ImageDraw.Draw(sheet)
    title = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 30)
    font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 21)
    draw.text((24, 18), 'NIGHT 1 / THE GIRDER BRIDGE: FALLING ASH, ITS WARNING, THE ASH BANKS', fill='#f1e4ca', font=title)
    draw.text((24, 62), 'Round 3 | 2 December 2026 | Memory-only browser, 1280 x 720 | All pictures are our game', fill='#c2c8c3', font=font)
    views = [('bridge-ash-warning', 'the warning second: a dark patch, ash coming down'),
             ('bridge-ash-fall', 'the fall: ragged, soft, in streaks'), ('bridge-ash-bank', 'an ash bank and its drum')]
    for row, quality in enumerate(['performance', 'high']):
        for col, (name, label) in enumerate(views):
            capture = ImageOps.contain(Image.open(args.captures / f'{quality}-{name}.png').convert('RGB'), (628, 353))
            sheet.paste(capture, (6 + col * 640, 100 + row * 392))
            draw.text((12 + col * 640, 458 + row * 392), quality.capitalize() + ' / ' + label, fill='#f1e4ca', font=font)
    out.parent.mkdir(parents=True, exist_ok=True)
    for quality in range(88, 29, -2):
        sheet.save(out, quality=quality, optimize=True)
        if out.stat().st_size <= 500_000:
            break
    else:
        raise RuntimeError('Review sheet exceeds 500 KB')
    print(f'{out}: {out.stat().st_size} bytes')
    raise SystemExit(0)
sheet = Image.new('RGB', (2100, 2310), '#202626')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 23)
title = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 34)
draw.text((24, 18), 'NIGHT 1 / CARRIED TOOLS, DOT, CLINKER AND THE DAWN', fill='#f1e4ca', font=title)
draw.text((24, 65), 'Round 1 | 30 November 2026 | Memory-only browser, 1280 x 720 | Claude verdict pending', fill='#c2c8c3', font=font)


def cell(path, label, col, row, crop=None, width=700):
    im = Image.open(path).convert('RGB')
    if crop:
        im = im.crop(crop)
    im = ImageOps.contain(im, (width - 24, 390))
    x, y = col * width, 110 + row * 440
    sheet.paste(im, (x + (width - im.width) // 2, y + (390 - im.height) // 2))
    draw.text((x + 14, y + 399), label, fill='#f1e4ca', font=font)


cell(sources / 'oven-front.jpg', 'Generated oven reference', 0, 0)
cell(args.captures / 'performance-oven-fire-pie.png', 'Performance / fire, smoke and pie', 1, 0)
cell(args.captures / 'high-oven-fire-pie.png', 'High / fire, smoke and pie', 2, 0)
cell(sources / 'clinker-front.jpg', 'Generated Clinker reference', 0, 1)
cell(args.captures / 'high-clinker-bridge.png', 'High / Clinker on the Girder Bridge', 1, 1)
cell(args.captures / 'high-clinker-surround.png', 'High / facing the surrounded driver', 2, 1)
for col, (name, label) in enumerate([
    ('tongs-cold-oven', 'Tongs, ember and cold oven'),
    ('carried-pot', 'Pot held by its bail'),
    ('burning-brand', 'Burning brand at the gate lamp'),
]):
    cell(args.captures / ('high-' + name + '.png'), 'High / ' + label, col, 2)
for col, name in enumerate(['tongs', 'pot', 'brand']):
    cell(args.captures / ('high-overhead-' + name + '.png'), 'Overhead / ' + name, col, 3)
cell(args.captures / 'performance-result.png', 'Performance / Night 1 result', 0, 4, (250, 20, 1030, 700), 1050)
cell(args.captures / 'high-result.png', 'High / Night 1 result', 1, 4, (250, 20, 1030, 700), 1050)
out.parent.mkdir(parents=True, exist_ok=True)
for quality in range(88, 29, -2):
    sheet.save(out, quality=quality, optimize=True)
    if out.stat().st_size <= 500_000:
        break
else:
    raise RuntimeError('Review sheet exceeds 500 KB')
print(f'{out}: {out.stat().st_size} bytes')
