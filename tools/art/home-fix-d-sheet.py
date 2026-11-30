"""Build the FIX-D review sheet from unaltered browser captures.

python tools/art/home-fix-d-sheet.py .evidence/home-ground-fix-d
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SHOTS = [
    ('kiosk-performance', 'Kiosk and queue / Performance'),
    ('kiosk-high', 'Kiosk and queue / High'),
    ('rail-halt-day', 'Rail Halt / platform, signal and Pim\'s hut'),
    ('pim-options', 'Pim / walking and turning while answers stay visible'),
]


def main(folder):
    sheet = Image.new('RGB', (1280, 850), '#191c1b')
    draw = ImageDraw.Draw(sheet)
    title = ImageFont.truetype('arialbd.ttf', 24)
    label = ImageFont.truetype('arial.ttf', 17)
    draw.text((16, 12), 'HOME GROUND / FIX D / ROUND 2', fill='#eee5d1', font=title)
    for n, (name, caption) in enumerate(SHOTS):
        x, y = 16 + n % 2 * 632, 54 + n // 2 * 385
        draw.text((x, y), caption, fill='#eee5d1', font=label)
        picture = Image.open(Path(folder) / (name + '.png')).convert('RGB')
        picture = ImageOps.contain(picture, (616, 347), Image.Resampling.LANCZOS)
        sheet.paste(picture, (x, y + 27))
    draw.text((16, 826), 'Memory-only player; private port. Claude\'s next hand drive remains due.', fill='#c8bca3', font=label)
    target = ROOT / 'docs/board/looks/home-ground/round-2.jpg'
    for quality in range(88, 29, -3):
        sheet.save(target, quality=quality, optimize=True)
        if target.stat().st_size <= 500_000:
            print(f'{target}: {target.stat().st_size} bytes')
            return
    raise RuntimeError('Review sheet exceeds 500 KB')


if __name__ == '__main__':
    main(sys.argv[1])
