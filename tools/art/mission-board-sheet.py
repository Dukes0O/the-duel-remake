"""Build the MISSION-BOARD-LOOK sheet from the single look scenario's own frames."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--pictures', type=Path, required=True)
args = parser.parse_args()
font = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 17)
small = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 14)
sheet = Image.new('RGB', (1440, 1505), '#202526')
draw = ImageDraw.Draw(sheet)
draw.text((20, 14), 'MISSION BOARD / ROUND 1 / PERFORMANCE / MEMORY-ONLY LOOK', font=font, fill='#e3d8bb')
frames = [
    ('day-near', 'DAY / 4.3 m / hood, feet and six live-catalog notes'),
    ('dusk-near', 'DUSK / same camera / shaded lamp'),
    ('day-road', 'DAY / road / 19 m from the board'),
    ('dusk-road', 'DUSK / road / same camera'),
    ('pocket', 'POCKET / normal driving HUD and mirror visible'),
    ('loose-note', 'WIND / presentation only; no chase or payment rule'),
]
for index, (name, label) in enumerate(frames):
    x, y = (index % 2) * 720, 48 + (index // 2) * 480
    frame = Image.open(args.pictures / (name + '.png')).convert('RGB')
    frame.thumbnail((720, 450), Image.Resampling.LANCZOS)
    sheet.paste(frame, (x, y))
    draw.text((x + 10, y + 455), label, font=small, fill='#ddd1b9')
draw.text((20, 1488), 'All pictures are our game. Frozen art fixture; rules and saves are unchanged.', font=small, fill='#b5bbb4')
output = ROOT / 'docs/board/looks/mission-board/round-1.jpg'
output.parent.mkdir(parents=True, exist_ok=True)
for quality in range(88, 39, -4):
    sheet.save(output, quality=quality, optimize=True)
    if output.stat().st_size <= 500_000:
        break
else:
    raise SystemExit('Sheet exceeds 500 KB')
print(f'{output}: {output.stat().st_size} bytes')
