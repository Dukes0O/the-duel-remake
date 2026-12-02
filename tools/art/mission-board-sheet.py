"""Build the mission board's current look sheet from the single look scenario's own frames."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--pictures', type=Path, required=True)
args = parser.parse_args()
font = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 17)
small = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 14)
# Round 2 (MISSION-BOARD-READ): the board being read. The board in the land is unchanged from round 1.
frames = [
    ('board-read', 'THE BOARD BEING READ / each note: title, one sentence, danger, time'),
    ('note-in-hand', 'A CHOSEN NOTE / the whole note, labels in bold; F takes it, Escape hangs it up'),
    ('yard-strip', 'THE YARD / the same short slips; the first one opened'),
    ('day-near', 'THE BOARD IN TIN TOWN / unchanged, 4.3 m'),
]
sheet = Image.new('RGB', (1440, 1025), '#202526')
draw = ImageDraw.Draw(sheet)
draw.text((20, 14), 'MISSION BOARD / ROUND 2 / READING THE BOARD / PERFORMANCE / MEMORY-ONLY LOOK', font=font, fill='#e3d8bb')
for index, (name, label) in enumerate(frames):
    x, y = (index % 2) * 720, 48 + (index // 2) * 480
    frame = Image.open(args.pictures / (name + '.png')).convert('RGB')
    frame.thumbnail((720, 450), Image.Resampling.LANCZOS)
    sheet.paste(frame, (x, y))
    draw.text((x + 10, y + 455), label, font=small, fill='#ddd1b9')
draw.text((20, 1008), 'All pictures are our game. Frozen art fixture; rules and saves are unchanged.', font=small, fill='#b5bbb4')
output = ROOT / 'docs/board/looks/mission-board/round-2.jpg'
output.parent.mkdir(parents=True, exist_ok=True)
for quality in range(88, 39, -4):
    sheet.save(output, quality=quality, optimize=True)
    if output.stat().st_size <= 500_000:
        break
else:
    raise SystemExit('Sheet exceeds 500 KB')
print(f'{output}: {output.stat().st_size} bytes')
