"""Rebuild Ratchet review sheets from browser captures and credited photos.

python tools/art/wall-town-sheet.py --download
python tools/art/wall-town-sheet.py --round 3

For the way in, set WALL_TOWN_WAY_IN=1 and run look-wall-town on each build.
Keep those reports in before/ and after/ under the same evidence folder, then run
python tools/art/wall-town-sheet.py --way-in PATH_TO_EVIDENCE_FOLDER
The network is used only by this optional art-reference recipe, never by the game.
"""
import argparse
import json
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


def sheet3():
    """Pair every R2 tile with its R3 match; never retouch captured pixels."""
    from PIL import Image, ImageDraw, ImageFont, ImageOps
    rows = [('rim', 'Rim / terraced quarry', 'Gareth James / CC BY-SA 2.0'),
            ('gate-yard', 'Gate Yard / fenced compound', 'Jonathan Thacker / CC BY-SA 2.0'),
            ('bonnet-street', 'Bonnet Street / tin market', 'F. van der Kraaij / CC BY-SA 4.0'),
            ('rows', 'The Rows / house bus', 'Nambassa Trust & P. Terry / CC BY 2.5'),
            ('works', 'The Works / workshop', 'Peter Gamble / CC BY-SA 2.0'),
            ('stores-gate', 'The Stores / compound gate', 'Jonathan Thacker / CC BY-SA 2.0'),
            ('ledge', 'The Ledge / reclaimed-panel house', 'seier+seier / CC BY 2.0'),
            ('quarry', 'Quarry / fractured benches', 'Gareth James / CC BY-SA 2.0')]
    previous = Image.open(ROOT / 'docs/board/looks/under-the-wall/round-2.jpg').convert('RGB')
    captures = ROOT / '.evidence/2026-11-30/WALL-TOWN-LOOK-3/final'
    tile_w, tile_h, photo_w, group_h = 260, 163, 220, 410
    canvas = Image.new('RGB', (photo_w + 6 * tile_w, 90 + 8 * group_h + 56), '#171b1c')
    draw = ImageDraw.Draw(canvas)
    font_path = 'C:/Windows/Fonts/arial.ttf'
    title = ImageFont.truetype(font_path, 25)
    font = ImageFont.truetype(font_path, 17)
    small = ImageFont.truetype(font_path, 13)
    draw.text((12, 10), 'RATCHET / UNDER THE WALL / ROUND 3', font=title, fill='#e5d9be')
    draw.text((12, 44), 'Every matched view: round 2 beside round 3 | Performance above, High below | Day, dusk, night | Eight parked cars', font=font, fill='#c3c5c0')
    for r, (view, label, credit) in enumerate(rows):
        top = 90 + r * group_h
        draw.text((12, top), label, font=font, fill='#e5d9be')
        old_top = 92 + r * 244 + 25
        photo = previous.crop((4, old_top, 296, old_top + 188))
        photo = ImageOps.contain(photo, (photo_w - 12, 210))
        canvas.paste(photo, (6, top + 42))
        draw.text((8, top + 218), 'Photograph from R2 sheet', font=small, fill='#c3c5c0')
        # Keep the credit in the photo column, without overflowing into captures.
        words, line, lines = credit.split(), '', []
        for word in words:
            if draw.textlength(line + ' ' + word, font=small) > photo_w - 16:
                lines.append(line); line = word
            else:
                line = (line + ' ' + word).strip()
        lines.append(line)
        for i, line in enumerate(lines):
            draw.text((8, top + 242 + i * 17), line, font=small, fill='#c3c5c0')
        for q, quality in enumerate(['performance', 'high']):
            for phase_i, phase in enumerate(['day', 'dusk', 'night']):
                old_col = 2 + phase_i * 2 + q
                old = previous.crop((old_col * 300 + 4, old_top, old_col * 300 + 296, old_top + 188))
                new = Image.open(captures / f'{quality}-{phase}-{view}.png').convert('RGB')
                for version, picture in enumerate([old, new]):
                    x = photo_w + (phase_i * 2 + version) * tile_w
                    y = top + 31 + q * 188
                    shot = ImageOps.contain(picture, (tile_w - 6, tile_h))
                    canvas.paste(shot, (x + (tile_w - shot.width) // 2, y + (tile_h - shot.height) // 2))
                    draw.text((x + 4, y + tile_h + 3), f'R{2 + version} {quality.title()} / {phase}', font=small, fill='#c3c5c0')
    y = canvas.height - 48
    draw.text((12, y), 'Full source, author and licence links: round-3-review.md. R2 thumbnails cropped from the retained sheet; R3 captures resized only.', font=small, fill='#c3c5c0')
    draw.text((12, y + 21), "Memory-only saves. Night uses the existing look ratios. No frame timing. Bell lamps unchanged. Claude's verdict pending.", font=small, fill='#e5d9be')
    output = ROOT / 'docs/board/looks/under-the-wall/round-3.jpg'
    for quality in range(90, 24, -2):
        canvas.save(output, quality=quality, optimize=True)
        if output.stat().st_size <= 500_000:
            print(output, output.stat().st_size, 'bytes; JPEG quality', quality)
            return
    raise RuntimeError('Sheet cannot meet 500 KB; reduce tile size')


def way_in_sheet(folder):
    """Compare the same four camera positions in the two memory-only outings."""
    from PIL import Image, ImageDraw, ImageFont

    captures = {}
    for version in ['before', 'after']:
        path = folder / version / 'look-wall-town.json'
        report = json.loads(path.read_text(encoding='utf-8'))
        assert report['memoryOnly'] and report['card'] == 'WALL-WAY-IN-LOOK', path
        captures[version] = {row['name']: row for row in report['pictures']}

    width, height, gap = 464, 290, 8
    canvas = Image.new('RGB', (4 * (width + gap) + gap, 4 * (height + 32) + 74), '#202321')
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype('arial.ttf', 18)
    heading = ImageFont.truetype('arialbd.ttf', 24)
    draw.text((gap, 5), 'Ratchet  /  The way into the Market', font=heading, fill='#f4ead9')
    columns = [('day', 'before'), ('day', 'after'), ('dusk', 'before'), ('dusk', 'after')]
    for column, (phase, version) in enumerate(columns):
        draw.text((gap + column * (width + gap), 39), f'{phase.title()}  /  {version.title()}',
                  font=font, fill='#f4ead9')
    views = [('chain', 'The chain'), ('gate-to-market', 'From the gate'),
             ('back-door', 'At the back door'), ('market-street', 'Down Bonnet Street')]
    for row, (view, label) in enumerate(views):
        top = 68 + row * (height + 32)
        draw.text((gap, top), label, font=font, fill='#dac7a6')
        for column, (phase, version) in enumerate(columns):
            name = f'performance-{phase}-{view}'
            assert captures['before'][name]['camera'] == captures['after'][name]['camera'], name
            with Image.open(folder / version / (name + '.png')) as shot:
                canvas.paste(shot.resize((width, height), Image.Resampling.LANCZOS),
                             (gap + column * (width + gap), top + 24))
    output = folder / 'way-in-comparison.jpg'
    canvas.save(output, quality=88, optimize=True)
    print(output)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--download', action='store_true')
    parser.add_argument('--round', type=int, choices=[2, 3], default=3)
    parser.add_argument('--way-in', type=Path, help='Wall way-in evidence folder with before and after captures')
    args = parser.parse_args()
    if args.download:
        download()
    elif args.way_in:
        way_in_sheet(args.way_in)
    elif args.round == 2:
        sheet()
    else:
        sheet3()
