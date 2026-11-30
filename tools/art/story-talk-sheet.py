"""Pack the story-talk-look browser run into its one review sheet (Pillow)."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

source = Path(sys.argv[1])
target = Path('docs/board/looks/story-talk/round-1.jpg')
layout = json.loads((source / 'look-layout.json').read_text(encoding='utf-8'))
rows = [('night-one-specimen', 'Night One words / talk-view specimen, not a gameplay path'),
        ('night-two', 'Night Two / hearth'), ('radio', 'Night Two / radio'),
        ('answers', 'Night Two / answers, fourth answer weighed')]
sheet = Image.new('RGB', (1920, 2180), '#171c1d')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 20)
small = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
title = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 27)
draw.text((24, 16), 'STORY TALK / ROUND 1', font=title, fill='#f2cd78')
draw.text((24, 52), 'Existing CSS (left) and tin / radio (right). Same shipped view, text and frozen review world.', font=font, fill='#e1e4e3')
draw.text((24, 81), 'Night One is a labelled specimen. Night Two uses its authored pages. Full-frame insets retain the scene context.', font=small, fill='#b4b8bc')
for section, width in enumerate([1280, 1920]):
    for index, (scene, label) in enumerate(rows):
        y = 120 + (section * 4 + index) * 255
        draw.text((24, y), f'{width} x {720 if width == 1280 else 1080}  /  {label}', font=font, fill='#f2cd78')
        for column, look in enumerate(['before', 'after']):
            x = 24 + column * 960
            name = f'{scene}-{width}-{look}'
            image = Image.open(source / (name + '.png')).convert('RGB')
            bounds = next(item['bounds'] for item in layout['captures'] if item['name'] == name)
            crop = image.crop((max(0, bounds['x'] - 9), max(0, bounds['y'] - 9),
                               min(image.width, bounds['x'] + bounds['width'] + 22),
                               min(image.height, bounds['y'] + bounds['height'] + 24)))
            draw.text((x, y + 30), 'TODAY' if look == 'before' else 'TIN / RADIO', font=small, fill='#cbd0cd')
            if scene == 'answers':
                crop.thumbnail((910, 175), Image.Resampling.LANCZOS)
                sheet.paste(crop, (x, y + 57))
            else:
                image.thumbnail((295, 166), Image.Resampling.LANCZOS)
                sheet.paste(image, (x, y + 57))
                # Do not enlarge the type: close crops stay at native size whenever they fit.
                crop.thumbnail((600, 183), Image.Resampling.LANCZOS)
                sheet.paste(crop, (x + 310, y + 57))
draw.text((24, 2160), 'Memory-only browser. Grain and scan lines are procedural CSS/SVG. No portrait art added.', font=small, fill='#b4b8bc')
target.parent.mkdir(parents=True, exist_ok=True)
for quality in range(92, 39, -2):
    sheet.save(target, quality=quality, optimize=True, subsampling=0)
    if target.stat().st_size <= 500_000:
        break
if target.stat().st_size > 500_000:
    raise RuntimeError('Sheet exceeds 500 KB')
print(f'{target}: {target.stat().st_size} bytes, JPEG quality {quality}')
