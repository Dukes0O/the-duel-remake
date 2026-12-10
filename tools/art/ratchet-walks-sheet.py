"""RATCHET-WALKS-LEFT, RATCHET-WALKS-OUTLINES and RATCHET-WALKS-BODY: the look sheets of Ratchet's walks at the changes of the part of day a
player sees. `--card` picks the card; each sheet shows its own card's views.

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
parser.add_argument('--card', default='ratchet-walks-left', choices=['ratchet-walks-left', 'ratchet-walks-outlines', 'ratchet-walks-body'])
parser.add_argument('--round', type=int, default=1, choices=[1, 2], help='round 2 of ratchet-walks-outlines is Dunk asleep')
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
out = root / 'docs/board/looks' / args.card / f'round-{args.round}.jpg'
SHEETS = {
    'ratchet-walks-left': ("RATCHET'S WALKS AT DAY TO DUSK: RATCHET-WALKS-LEFT",
                           ['chain-steps-day', 'chain-on-the-steps-dusk', 'chain-at-the-porch-dusk', 'lug-east-gate-yard-day',
                            'rattlings-roofs-dusk', 'sump-ledge-stairs-dusk', 'flat-tyre-door-dusk']),
    'ratchet-walks-outlines': ("RATCHET'S WALKS ON THE GAME'S OUTLINES: RATCHET-WALKS-OUTLINES",
                               ['gate-gap-day', 'relief-guard-day', 'back-guard-day', 'counting-house-door-dusk',
                                'sump-ledge-stairs-dusk', 'sump-porch-dusk', 'dunk-post-day', 'dunk-asleep-dark']),
}
SHEETS['ratchet-walks-body'] = ("RATCHET'S WALKERS GET OUT OF THE BAR AND ROUND THE CORNER: RATCHET-WALKS-BODY",
                                ['bar-seats-dark', 'bar-seats-dawn', 'bar-door-dawn', 'tyre-shop-corner-dusk'])
# Round 2 of RATCHET-WALKS-OUTLINES: Dunk by day, at dusk and in the dark from one stand and one camera, and a close view.
if args.card == 'ratchet-walks-outlines' and args.round == 2:
    SHEETS['ratchet-walks-outlines'] = ("DUNK ASLEEP IN HIS CHAIR: RATCHET-WALKS-OUTLINES, ROUND 2",
                                        ['dunk-post-day', 'dunk-post-dusk', 'dunk-asleep-dark', 'dunk-asleep-dark-close'])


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
    'gate-gap-day': "The gate's gap by day, a metre clear beside the hut post",
    'relief-guard-day': "The relief guard's day post, clear of the lamp pole",
    'back-guard-day': 'The back guard beside the back door, the passage clear',
    'counting-house-door-dusk': "Dusk: Spanner in the counting house's door, held open",
    'sump-porch-dusk': "Dusk: Sump on his porch, beside the first door",
    'dunk-post-day': "Day: Dunk in his chair at his post, the way in clear",
    'dunk-post-dusk': 'Dusk: Dunk in his chair, the same place',
    'dunk-asleep-dark': 'Dark: Dunk asleep, slumped in his chair, the same place',
    'dunk-asleep-dark-close': 'Dark: the same, closer, from the doorway side',
    'bar-seats-dark': "Dark: the Flat Tyre's first row of seats, in the band between the counter and the benches",
    'bar-seats-dawn': 'Dawn, 6 s on: Spanner is up and out of the band, the seats empty',
    'bar-door-dawn': 'Dawn, 10 s on: Spanner at the street door, on his way out',
    'tyre-shop-corner-dusk': "Dusk: the buggy line's workers past the tyre shop's north-west corner",
}
report = json.loads((args.pictures / 'look-ratchet-walks.json').read_text())
title_text, names = SHEETS[args.card]
views = [view for name in names for view in report['views'] if view['name'] == name]
cols, cell_w, cell_h, gap = (2, 940, 529, 8) if args.round == 2 or args.card == 'ratchet-walks-body' else (3, 628, 353, 8)
rows = (len(views) + cols - 1) // cols
sheet = Image.new('RGB', (gap + cols * (cell_w + gap), 100 + rows * (cell_h + 70)), '#202626')
draw = ImageDraw.Draw(sheet)
title, font, bold = face(True, 30), face(False, 17), face(True, 20)
draw.text((24, 18), title_text, fill='#f1e4ca', font=title)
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
    if view.get('dunk'):
        who += f" | drawn: {view['dunk']['action']}" + (f", seat {view['dunk']['seat']}" if view['dunk']['seat'] else '')
    if args.card == 'ratchet-walks-outlines' and view.get('doorsHeld'):
        who = 'held open: ' + ', '.join(way.split('/')[1].replace('-', ' ') for way in view['doorsHeld']) + ' | ' + who
    draw.text((left + 6, top + cell_h + 34), who[:86], fill='#c2c8c3', font=font)
out.parent.mkdir(parents=True, exist_ok=True)
for quality in range(86, 40, -6):
    sheet.save(out, 'JPEG', quality=quality, optimize=True)
    if out.stat().st_size <= 500 * 1024:
        break
print(out.relative_to(root), out.stat().st_size, 'bytes')
