"""Rebuild WALL-TOWN-LOOK's single review sheet from browser captures and credited photos.

python tools/art/wall-town-sheet.py --download
python tools/art/wall-town-sheet.py
The network is used only by this optional art-reference recipe, never by the game.
"""
import argparse
import re
import urllib.request
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / '.evidence/2026-11-30/WALL-TOWN-LOOK'
REFERENCES = {
    'quarry': 'Exposed rock face in old quarry pit - geograph.org.uk - 3402457.jpg',
    'works': 'Scrapyard and former bus depot (geograph 4970529).jpg',
    'bus': 'Nambassa 1981. House-bus.jpg',
    'doors': 'Doors, Belvoir "3Rs, Reclaimed, Recycled, Raw" Sculpture Trail, Grantham Canal - geograph.org.uk - 3939469.jpg',
    'shack': "Herme's Art Room, 3Rs sculpture trail, Grantham Canal - geograph.org.uk - 3939477.jpg",
}


def download():
    folder = EVIDENCE / 'references'
    folder.mkdir(parents=True, exist_ok=True)
    for name, title in REFERENCES.items():
        if (folder / (name + '.jpg')).exists():
            continue
        url = 'https://commons.wikimedia.org/wiki/File:' + quote(title.replace(' ', '_'))
        request = urllib.request.Request(url, headers={'User-Agent': 'TheDuel-ArtReview/1.0'})
        html = urllib.request.urlopen(request, timeout=30).read().decode()
        link = re.search(r'class="fullImageLink"[^>]*>\s*<a href="([^"]+)', html).group(1).split('?')[0]
        request = urllib.request.Request(link, headers={'User-Agent': 'TheDuel-ArtReview/1.0'})
        data = urllib.request.urlopen(request, timeout=30).read()
        (folder / (name + '.jpg')).write_bytes(data)
        (folder / (name + '.html')).write_text(html, encoding='utf8')
        print(name, len(data), link)


def sheet():
    from PIL import Image, ImageDraw, ImageFont, ImageOps
    width, tile_h = 1800, 178
    # Each row compares a real photograph with the six required lighting/quality views.
    rows = [('quarry', 'quarry', 'Cut rock / Lairich Rig, CC BY-SA 2.0'),
            ('rows', 'bus', 'Bus home / Nambassa Trust & Peter Terry, CC BY 2.5'),
            ('works', 'works', 'Works yard / Bob Harvey, CC BY-SA 2.0'),
            ('ledge', 'shack', 'Reclaimed shack and doors / Kate Jewell, CC BY-SA 2.0'),
            ('bonnet-street', 'works', 'Market / yard material reference'),
            ('stores-gate', 'works', 'Stores / yard material reference'),
            ('rim', 'quarry', 'Whole town / quarry reference')]
    canvas = Image.new('RGB', (width, 80 + len(rows) * 245 + 105), '#171b1c')
    draw = ImageDraw.Draw(canvas)
    font_path = Path('C:/Windows/Fonts/arial.ttf')
    font = ImageFont.truetype(str(font_path), 17)
    title = ImageFont.truetype(str(font_path), 27)
    small = ImageFont.truetype(str(font_path), 14)
    draw.text((18, 12), 'RATCHET / UNDER THE WALL / ROUND 1', font=title, fill='#e5d9be')
    draw.text((18, 47), 'Actual installed town. Memory-only fixture, eight parked cars. Night uses the existing look-stand light ratios.', font=font, fill='#c3c5c0')
    for r, (view, reference, label) in enumerate(rows):
        top = 80 + r * 245
        draw.text((18, top), label, font=font, fill='#e5d9be')
        # Photo beside every pair of game views: no unlabeled generated reference.
        ref = Image.open(EVIDENCE / 'references' / (reference + '.jpg')).convert('RGB')
        if reference == 'shack':
            pair = Image.new('RGB', (320, 356), '#171b1c')
            for index, name in enumerate(['shack', 'doors']):
                part = ImageOps.contain(Image.open(EVIDENCE / 'references' / (name + '.jpg')).convert('RGB'), (320, 178))
                pair.paste(part, ((320 - part.width) // 2, index * 178 + (178 - part.height) // 2))
            ref = pair
        for phase_index, phase in enumerate(['day', 'dusk', 'night']):
            x = phase_index * 600 + 6
            photo = ImageOps.contain(ref, (194, tile_h))
            canvas.paste(photo, (x + (194 - photo.width) // 2, top + 30 + (tile_h - photo.height) // 2))
            draw.text((x + 3, top + 211), 'Real photo', font=small, fill='#b7bcb7')
            for q, quality in enumerate(['performance', 'high']):
                shot = Image.open(EVIDENCE / 'after' / f'{quality}-{phase}-{view}.png').convert('RGB')
                shot = ImageOps.contain(shot, (194, tile_h))
                xx = x + 200 + q * 198
                canvas.paste(shot, (xx, top + 30 + (tile_h - shot.height) // 2))
                draw.text((xx, top + 211), f'{quality.title()} / {phase}', font=small, fill='#b7bcb7')
    y = canvas.height - 95
    draw.text((18, y), 'Photographs resized only; full credits, source links and licences: round-1-review.md.', font=font, fill='#c3c5c0')
    draw.text((18, y + 25), 'References show construction and wear; the fictional town is not a reconstruction of these places.', font=font, fill='#c3c5c0')
    draw.text((18, y + 50), 'Claude: art verdict pending. No frame-timing claim. Bell lamps are unlit.', font=font, fill='#e5d9be')
    output = ROOT / 'docs/board/looks/under-the-wall/round-1.jpg'
    output.parent.mkdir(parents=True, exist_ok=True)
    for quality in range(88, 34, -3):
        canvas.save(output, quality=quality, optimize=True)
        if output.stat().st_size <= 500_000:
            print(output, output.stat().st_size, 'bytes; JPEG quality', quality)
            return
    raise RuntimeError('Sheet cannot meet 500 KB without redesigning the layout')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--download', action='store_true')
    args = parser.parse_args()
    if args.download:
        download()
    else:
        sheet()
