"""Rebuild WALL-TOWN-LOOK-2's single review sheet from browser captures and credited photos.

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
EVIDENCE = ROOT / '.evidence/2026-11-30/WALL-TOWN-LOOK-2'
REFERENCES = {
    'quarry': 'Terraces on northern face of Taffs Well Quarry (geograph 6799241).jpg',
    'works': 'Corrugated Iron Workshop Gledfield - geograph.org.uk - 724207.jpg',
    'bus': 'Nambassa 1981. House-bus.jpg',
    'market': 'ASC Leiden - F. van der Kraaij Collection - 19 - 055 - Shoppers near market stalls with corrugated iron roofs - Joe Bar market, Old Road, Monrovia, Liberia, 1976 or 1977.tiff',
    'gate': 'Entrance to Scrapyard, Wybeck Road, Scunthorpe - geograph.org.uk - 1921863.jpg',
    'shack': 'Christiania, glass house, february 2009 (4415670931).jpg',
    'doors': 'Doors, Belvoir "3Rs, Reclaimed, Recycled, Raw" Sculpture Trail, Grantham Canal - geograph.org.uk - 3939469.jpg',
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
        link = re.search(r'class="fullImageLink".*?<img[^>]+src="([^"]+)', html, re.S).group(1)
        request = urllib.request.Request(link, headers={'User-Agent': 'TheDuel-ArtReview/1.0'})
        data = urllib.request.urlopen(request, timeout=30).read()
        (folder / (name + '.jpg')).write_bytes(data)
        (folder / (name + '.html')).write_text(html, encoding='utf8')
        print(name, len(data), link)


def sheet():
    from PIL import Image, ImageDraw, ImageFont, ImageOps
    rows = [('rim', 'quarry', 'Rim / terraced quarry'),
            ('gate-yard', 'gate', 'Gate Yard / fenced compound'),
            ('bonnet-street', 'market', 'Bonnet Street / tin market'),
            ('rows', 'bus', 'The Rows / house bus'),
            ('works', 'works', 'The Works / corrugated workshop'),
            ('stores-gate', 'gate', 'The Stores / compound gate'),
            ('ledge', 'shack', 'The Ledge / reclaimed-panel house'),
            ('quarry', 'quarry', 'Quarry detail / cut-rock benches')]
    tile_w, tile_h, row_h = 300, 188, 244
    canvas = Image.new('RGB', (2400, 92 + len(rows) * row_h + 70), '#171b1c')
    draw = ImageDraw.Draw(canvas)
    font_path = 'C:/Windows/Fonts/arial.ttf'
    font = ImageFont.truetype(font_path, 18)
    title = ImageFont.truetype(font_path, 30)
    small = ImageFont.truetype(font_path, 16)
    draw.text((14, 10), 'RATCHET / UNDER THE WALL / ROUND 2', font=title, fill='#e5d9be')
    draw.text((14, 51), 'Real photographs | Round 1 (Gate Yard and Rows cameras widened in R2) | Round 2: Performance and High, day / dusk / night', font=font, fill='#c3c5c0')
    for r, (view, reference, label) in enumerate(rows):
        top = 92 + r * row_h
        draw.text((14, top), label, font=font, fill='#e5d9be')
        tiles = [(EVIDENCE / 'references' / (reference + '.jpg'), 'Real photograph'),
                 (EVIDENCE / 'before' / f'performance-day-{view}.png', 'Round 1 / day')]
        for phase in ['day', 'dusk', 'night']:
            for quality in ['performance', 'high']:
                tiles.append((EVIDENCE / 'final' / f'{quality}-{phase}-{view}.png', f'R2 {quality.title()} / {phase}'))
        for col, (path, caption) in enumerate(tiles):
            shot = ImageOps.contain(Image.open(path).convert('RGB'), (tile_w - 8, tile_h))
            x = col * tile_w
            canvas.paste(shot, (x + (tile_w - shot.width) // 2, top + 25 + (tile_h - shot.height) // 2))
            draw.text((x + 6, top + 216), caption, font=small, fill='#c3c5c0')
    y = canvas.height - 63
    draw.text((14, y), 'Photographs resized only. Full source, author and licence credits: round-2-review.md. Eight parked cars; memory-only saves.', font=font, fill='#c3c5c0')
    draw.text((14, y + 27), "Night uses the look stand light ratios. Claude's art verdict pending. No frame-timing claim; bell lamps stay unlit.", font=font, fill='#e5d9be')
    output = ROOT / 'docs/board/looks/under-the-wall/round-2.jpg'
    output.parent.mkdir(parents=True, exist_ok=True)
    for quality in range(88, 28, -3):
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
