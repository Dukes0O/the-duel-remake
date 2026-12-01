"""Rebuild rooms-round-1.jpg from unretouched browser captures and credited photos.

python tools/art/wall-room-sheet.py --download
python tools/art/wall-room-sheet.py
Downloads are optional review inputs, never runtime network requests.
"""
import argparse
import hashlib
import urllib.request
from pathlib import Path
from urllib.parse import quote

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / '.evidence'
PHOTOS = {
    'bar': ('Interior_of_an_English_pub.png', '55belgianbeerfan / CC0'),
    'crates': ('Wooden_crates_-_geograph.org.uk_-_4351588.jpg', 'Evelyn Simak / CC BY-SA 2.0'),
    'stove': ('PotbellyStove.jpg', 'Ewlyahoocom / public domain'),
    'washing': ('StateLibQld_2_159170_Man_doing_his_washing_in_a_large_metal_tub,_1900-1910.jpg', 'John Oxley Library / public domain'),
}
ROWS = [
    ('chain-hut', "Chain's hut / tag tally and pen key", None),
    ('sump-shack', "Sump's shack / bonnet desk and ringed roads", None),
    ('flat-tyre', 'The Flat Tyre / bar, fizz, pies and tables', 'bar'),
    ('magpie-shed', "Magpie's shed / salvage and seller book", 'crates'),
    ('wash-house', 'Wash-house / tubs, baskets and washing', 'washing'),
    ('nan-bus', "Nan's bus / stove and soup", 'stove'),
    ('rattlings-den', 'Rattlings / chalk tower and warning', None),
    ('buggy-line', 'Buggy line / six builds, tools and aprons', 'works'),
    ('tyre-shop', 'Tyre shop / rubber stacks, camera cleared', 'works'),
    ('tappet-office', "Tappet's office / drawings and ram-truck keys", None),
    ('armoury', 'Armoury / eight rocket crates and weapons', 'crates'),
    ('show-night-box', 'Show Night / forty crates in stacks of four', 'crates'),
    ('loot-store', 'Loot store / cart, glass, panels and camp marks', 'crates'),
    ('counting-house', 'Counting house / accounts, scrap and ledgers', None),
    ('house-of-doors', 'House of Doors / spare keys and ringing bonnet', 'doors'),
]


def download():
    folder = EVIDENCE / 'room-dress-references'
    folder.mkdir(parents=True, exist_ok=True)
    for key, (filename, _) in PHOTOS.items():
        output = folder / (key + '.jpg')
        if output.exists():
            continue
        digest = hashlib.md5(filename.encode()).hexdigest()
        url = 'https://upload.wikimedia.org/wikipedia/commons/' + digest[0] + '/' + digest[:2] + '/' + quote(filename)
        request = urllib.request.Request(url, headers={'User-Agent': 'TheDuel-ArtReview/1.0'})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = response.read()
        from io import BytesIO
        Image.open(BytesIO(data)).convert('RGB').save(output, quality=94)
        print(key, len(data), 'bytes')


def sheet():
    # The retained R2 sheet contains the credited workshop and reclaimed house
    # photographs. Extract only those photo tiles, never an earlier game image.
    prior = Image.open(ROOT / 'docs/board/looks/under-the-wall/round-2.jpg').convert('RGB')
    reference = {}
    for key, row in [('works', 4), ('doors', 6)]:
        top = 92 + row * 244 + 25
        reference[key] = prior.crop((4, top, 296, top + 188))
    for key in PHOTOS:
        reference[key] = Image.open(EVIDENCE / 'room-dress-references' / (key + '.jpg')).convert('RGB')
    credits = {key: credit for key, (_, credit) in PHOTOS.items()}
    credits.update(works='Peter Gamble / CC BY-SA 2.0', doors='seier+seier / CC BY 2.0')
    canvas = Image.new('RGB', (1160, 94 + len(ROWS) * 304 + 260), '#171b1c')
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 18)
    small = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 13)
    title = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 27)
    draw.text((12, 10), 'RATCHET / FIFTEEN ROOMS / ROUND 1', font=title, fill='#e5d9be')
    draw.text((12, 48), 'Reference where useful | Before | Dressed: production room camera, Performance, eight drawn cars', font=font, fill='#c3c5c0')
    for i, (room, label, photo) in enumerate(ROWS):
        top = 94 + i * 304
        draw.text((12, top), label, font=font, fill='#e5d9be')
        pictures = [(None if photo is None else reference[photo], 0, 240, 'Reference / construction or contents'),
                    (Image.open(EVIDENCE / 'room-dress-before' / (room + '.png')), 240, 400, 'Before / same camera'),
                    (Image.open(EVIDENCE / 'room-dress-final' / (room + '.png')), 640, 520, 'Dressed / same camera')]
        for picture, left, width, caption in pictures:
            if picture:
                tile = ImageOps.contain(picture.convert('RGB'), (width - 8, 250))
                canvas.paste(tile, (left + (width - tile.width) // 2, top + 27 + (250 - tile.height) // 2))
            draw.text((left + 6, top + 280), caption if picture else 'Story-specific objects; no photo match', font=small, fill='#c3c5c0')
        if photo:
            # Small print stays on its own column, below the photo.
            draw.text((6, top + 261), credits[photo], font=small, fill='#e5d9be')
    top = 94 + len(ROWS) * 304
    loft = ImageOps.contain(Image.open(EVIDENCE / 'room-dress-final/flat-tyre-loft.png'), (350, 218))
    canvas.paste(loft, (8, top + 25))
    draw.text((8, top + 3), 'Flat Tyre loft / three cots', font=font, fill='#e5d9be')
    lines = ['Photos and captures resized only; full credits in rooms-round-1-review.md.',
             'Town draws: 10-12 before, 10-12 after. Four views add one draw.',
             'The tyre-shop camera obstruction existed before this card and is corrected.',
             "Sump's old ground/rubble overlap is retained and flagged to the Director.",
             'All saves memory-only. No frame-time claim. Art verdict belongs to Claude.']
    for i, line in enumerate(lines):
        draw.text((380, top + 30 + i * 30), line, font=font, fill='#c3c5c0')
    output = ROOT / 'docs/board/looks/under-the-wall/rooms-round-1.jpg'
    for quality in range(90, 29, -3):
        canvas.save(output, quality=quality, optimize=True)
        if output.stat().st_size <= 500_000:
            print(output, output.stat().st_size, 'bytes; quality', quality)
            return
    raise RuntimeError('Redesign the sheet to fit 500 KB')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--download', action='store_true')
    args = parser.parse_args()
    if args.download:
        download()
    else:
        sheet()
