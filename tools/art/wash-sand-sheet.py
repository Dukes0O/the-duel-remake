"""WASH-SAND-SEEN-ALWAYS: the look sheet of the Wash outside Night 1, before and after the card.

The captures are the `look-wash-sand` scenario's own pictures (tools/scenarios/look-wash-sand.mjs), taken in Hot Delivery,
once on the commit before the card and once on the card's branch. Top row before, bottom row after; the columns are the
chase camera 150 m and 100 m before the sand's middle and the crossing from 120 m up.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import argparse

parser = argparse.ArgumentParser()
parser.add_argument('--before', type=Path, required=True, help='the scenario output folder of the commit before the card')
parser.add_argument('--after', type=Path, required=True, help='the scenario output folder of the card')
parser.add_argument('--before-commit', required=True)
parser.add_argument('--after-commit', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
out = root / 'docs/board/looks/wash-sand-seen-always/round-1.jpg'


def face(bold, size):
    for path in (['C:/Windows/Fonts/arialbd.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'] if bold
                 else ['C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf']):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    raise RuntimeError('No Arial or Liberation Sans font found')


views = [('wash-sand-from-150-metres', '150 m from the middle, on the road'),
         ('wash-sand-from-100-metres', '100 m from the middle, on the road'),
         ('wash-sand-from-above', 'The crossing from 120 m up')]
rows = [(args.before, 'Before (' + args.before_commit + '): sand drawn only in Night 1'),
        (args.after, 'After (' + args.after_commit + '): sand drawn whenever the land is')]
cell_w, cell_h, gap = 628, 353, 8
sheet = Image.new('RGB', (gap + 3 * (cell_w + gap), 100 + 2 * (cell_h + 70)), '#202626')
draw = ImageDraw.Draw(sheet)
title, font, bold = face(True, 30), face(False, 19), face(True, 21)
draw.text((24, 18), 'THE WASH OUTSIDE NIGHT 1: HOT DELIVERY, BEFORE AND AFTER WASH-SAND-SEEN-ALWAYS', fill='#f1e4ca', font=title)
draw.text((24, 62), '9 December 2026 | Memory-only browser, Performance, 1280 x 720 | All pictures are our game', fill='#c2c8c3', font=font)
for row, (folder, label) in enumerate(rows):
    top = 100 + row * (cell_h + 70)
    draw.text((gap + 6, top), label, fill='#f1e4ca', font=bold)
    for col, (name, caption) in enumerate(views):
        capture = Image.open(folder / ('performance-' + name + '.png')).convert('RGB')
        capture = ImageOps.contain(capture, (cell_w, cell_h))
        sheet.paste(capture, (gap + col * (cell_w + gap), top + 30))
        draw.text((gap + 6 + col * (cell_w + gap), top + 34 + cell_h), caption, fill='#c2c8c3', font=font)
out.parent.mkdir(parents=True, exist_ok=True)
for quality in range(86, 40, -6):
    sheet.save(out, 'JPEG', quality=quality, optimize=True)
    if out.stat().st_size <= 500 * 1024:
        break
print(out.relative_to(root), out.stat().st_size, 'bytes')
