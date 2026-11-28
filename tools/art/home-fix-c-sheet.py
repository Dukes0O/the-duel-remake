"""Matched HOME-GROUND-FIX-C browser pictures; keep one review JPG below 500 KB.

python tools/art/home-fix-c-sheet.py <before folder> <after folder>
The look-home-fix-c scenario supplies both folders. Never alter the scene pixels.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
ROWS = [
    ('delivery', 'Delivery: truck beside the footprint; tin at its nearest edge', (190, 180, 1230, 665)),
    ('crew', 'Builders: delivered sheets and the hammer stroke', (280, 195, 1080, 645)),
    ('crew-later', 'The same view 0.6 seconds later', (280, 195, 1080, 645)),
    ('plants', 'Greenhouse door: ripe peppers and a soft harvest glow', (190, 125, 1130, 655)),
    ('ditch', 'Ditch: open earth walls, a 1.5 m floor and spoil', (220, 180, 1180, 660)),
    ('pump', 'Cast-iron hand pump on its concrete pad', (360, 160, 1040, 640)),
    ('sawpit-first', 'The Sawpit: closed forest horizon, place name and local map', None),
]


def main(before, after):
    tile = (620, 349)
    sheet = Image.new('RGB', (1264, 78 + len(ROWS) * 385 + 42), '#171b18')
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype('arial.ttf', 17)
    title = ImageFont.truetype('arialbd.ttf', 24)
    draw.text((12, 10), 'HOME GROUND / FIX C', fill='#eee5d1', font=title)
    draw.text((12, 47), 'BEFORE / b67fb5007', fill='#c8bca3', font=font)
    draw.text((644, 47), 'AFTER / f59784d63', fill='#d3dfad', font=font)
    for index, (name, label, crop) in enumerate(ROWS):
        y = 78 + index * 385
        draw.text((12, y), label, fill='#eee5d1', font=font)
        for x, folder in [(12, Path(before)), (644, Path(after))]:
            picture = Image.open(folder / (name + '.png')).convert('RGB')
            if crop:
                picture = picture.crop(crop)
            picture = ImageOps.contain(picture, tile, Image.Resampling.LANCZOS)
            sheet.paste(picture, (x + (tile[0] - picture.width) // 2, y + 27))
    draw.text((12, sheet.height - 33),
              'Seeded crawl: turn 6.21° → 7.22°; stop 0.060 m → 0.033 m. Claude: look and hand drive due.',
              fill='#c8bca3', font=font)
    target = ROOT / 'docs/board/looks/home-ground/fix-c.jpg'
    for quality in range(88, 29, -3):
        sheet.save(target, quality=quality, optimize=True)
        if target.stat().st_size <= 500_000:
            print(f'{target}: {target.stat().st_size} bytes')
            return
    raise RuntimeError('Review sheet exceeds 500 KB')


if __name__ == '__main__':
    main(*sys.argv[1:])
