"""RATCHET-WALKS-LEFT: the look sheet of Ratchet's walks at the changes of the part of day a player sees.

The captures are the `look-ratchet-walks` scenario's own pictures (tools/scenarios/look-ratchet-walks.mjs), taken on the
card's branch in a memory-only open roam. Each caption names the view and where its walker stood, from the scenario's
report.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import argparse
import json

parser = argparse.ArgumentParser()
parser.add_argument('--pictures', type=Path, required=True, help='the scenario output folder')
parser.add_argument('--commit', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
out = root / 'docs/board/looks/ratchet-walks-left/round-1.jpg'


def face(bold, size):
    for path in (['C:/Windows/Fonts/arialbd.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'] if bold
                 else ['C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf']):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    raise RuntimeError('No Arial or Liberation Sans font found')


CAPTIONS = {
    'chain-steps-day': "Chain's steps from the gate yard, by day",
    'chain-on-the-steps-dusk': 'Dusk: Chain climbs his steps',
    'chain-at-the-porch-dusk': 'Dusk: Chain at his porch',
    'lug-east-gate-yard-day': "Lug's day post, the gate yard's east end",
    'rattlings-roofs-dusk': 'Dusk: the Rattlings on the roofs',
    'sump-ledge-stairs-dusk': 'Dusk: Sump on the ledge stairs',
    'flat-tyre-door-dusk': "Dusk: the Flat Tyre's street door, 40 s on",
}
report = json.loads((args.pictures / 'look-ratchet-walks.json').read_text())
views = report['views']
cols, cell_w, cell_h, gap = 3, 628, 353, 8
rows = (len(views) + cols - 1) // cols
sheet = Image.new('RGB', (gap + cols * (cell_w + gap), 100 + rows * (cell_h + 70)), '#202626')
draw = ImageDraw.Draw(sheet)
title, font, bold = face(True, 30), face(False, 17), face(True, 20)
draw.text((24, 18), "RATCHET'S WALKS AT DAY TO DUSK: RATCHET-WALKS-LEFT", fill='#f1e4ca', font=title)
draw.text((24, 62), '9 December 2026 | ' + args.commit + ' | Memory-only open roam, Performance, 1280 x 720 | All pictures are our game',
          fill='#c2c8c3', font=font)
for index, view in enumerate(views):
    row, col = divmod(index, cols)
    left, top = gap + col * (cell_w + gap), 100 + row * (cell_h + 70)
    capture = ImageOps.contain(Image.open(args.pictures / Path(view['picture']).name).convert('RGB'), (cell_w, cell_h))
    sheet.paste(capture, (left, top))
    caption = CAPTIONS.get(view['name'], view['name'])
    if view.get('opened'):
        caption += ' (' + view['opened'].replace('-', ' ') + ' door open)'
    draw.text((left + 6, top + cell_h + 6), caption, fill='#f1e4ca', font=bold)
    who = ', '.join(f"{name} {where}" for name, where in view['people'].items())
    if 'inside' in view:
        who = f"{view['inside']} people inside, {view['atTheDoor']} within 2.5 m of the street door"
    draw.text((left + 6, top + cell_h + 34), who[:86], fill='#c2c8c3', font=font)
out.parent.mkdir(parents=True, exist_ok=True)
for quality in range(86, 40, -6):
    sheet.save(out, 'JPEG', quality=quality, optimize=True)
    if out.stat().st_size <= 500 * 1024:
        break
print(out.relative_to(root), out.stat().st_size, 'bytes')
