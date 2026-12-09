"""A car judged whole: its pictures before and after a round, at the photographs' views and the game's cameras.

  python tools/art/car-whole-sheet.py --car mclaren_f1 --before DIR --after DIR --output FILE.jpg
      [--photos C:/Users/kyleb/dev/art-library/mclaren-f1/reference] [--title TEXT]

CAR-RECIPE (docs/ART_LINE.md, "A car, whole, before any detail"). DIR holds the pictures of
tools/scenarios/car-whole-look.mjs (<car>-photo-side.png and so on, with its report.json). Rows: side,
front three-quarter and rear three-quarter at the photographs' views, then the menu and the chase cameras,
cropped round the car at the showroom's own size (1280 by 720), so the car is as large as the player sees
it. With --photos, the real car's photographs fill a first column. The photographs carry share-alike
licences and stay in the art library, so a sheet with them is written outside this repository only; the
committed sheet shows the game's pictures alone.
"""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
CELL = (420, 236)
GAP = 12
# Each row: the scenario's view, its caption, the photograph's view in sources.json (mirrored when the
# photograph shows the other side), and the crop round the car for the game's own cameras.
ROWS = [
    ('photo-side', 'Side, square on', 'side', False, None),
    ('photo-front', 'Front three-quarter', 'front', False, None),
    ('photo-rear', 'Rear three-quarter', 'rear-three-quarter', False, None),
    ('menu', 'Menu camera, crop at 1:1', 'three-quarter', True, (735, 330, 1155, 566)),
    ('chase', 'Chase camera, crop at 1:1', 'rear', False, (430, 445, 850, 681)),
]


def picture(folder, car, view, crop):
    path = folder / (car.replace('_', '-') + '-' + view + '.png')
    with Image.open(path) as source:
        if source.size != (1280, 720):
            raise ValueError('The showroom viewport changed: ' + str(path))
        image = source.convert('RGB')
    if crop:
        image = image.crop(crop)
    return ImageOps.fit(image, CELL, Image.Resampling.LANCZOS)


def photograph(folder, view, mirror):
    sources = json.loads((folder / 'sources.json').read_text(encoding='utf-8'))
    entry = next((item for item in sources if item['view'] == view), None)
    if entry is None:
        return None, ''
    with Image.open(folder / entry['file']) as source:
        image = source.convert('RGB')
    if mirror:
        image = ImageOps.mirror(image)
    credit = entry['author'] + ', ' + entry['licence'] + (' (mirrored)' if mirror else '')
    return ImageOps.pad(image, CELL, Image.Resampling.LANCZOS, color='#182126'), credit


def checked(folder):
    report = json.loads((folder / 'report.json').read_text(encoding='utf-8'))
    if not report.get('passed') or not report.get('memoryOnlySaves') or report.get('issues') or report.get('warnings'):
        raise ValueError('A passed memory-only report with no issues or warnings is needed: ' + str(folder))
    return folder


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--car', required=True)
    parser.add_argument('--before', type=Path, required=True)
    parser.add_argument('--after', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--photos', type=Path)
    parser.add_argument('--title', default='')
    args = parser.parse_args()
    output = args.output.resolve()
    if args.photos and output.is_relative_to(ROOT):
        raise ValueError('A sheet with the photographs is written outside the repository')
    before, after = checked(args.before), checked(args.after)
    columns = (['Photograph'] if args.photos else []) + ['Before', 'After']
    width = len(columns) * CELL[0] + (len(columns) + 1) * GAP
    height = 86 + len(ROWS) * (CELL[1] + 34) + (8 + 17 * (len(ROWS) + 1) if args.photos else 0)
    sheet = Image.new('RGB', (width, height), '#182126')
    draw = ImageDraw.Draw(sheet)
    fonts = Path('C:/Windows/Fonts')
    title = ImageFont.truetype(str(fonts / 'segoeuib.ttf'), 26)
    label = ImageFont.truetype(str(fonts / 'segoeui.ttf'), 17)
    small = ImageFont.truetype(str(fonts / 'segoeui.ttf'), 13)
    draw.text((GAP, 8), (args.title or args.car.replace('_', ' ').upper()) + ' - WHOLE, BEFORE ANY DETAIL', font=title, fill='#e5e8e5')
    for index, name in enumerate(columns):
        draw.text((GAP + index * (CELL[0] + GAP), 44), name, font=label, fill='#bdcbd0')
    credits = []
    for row, (view, caption, photo_view, mirror, crop) in enumerate(ROWS):
        y = 100 + row * (CELL[1] + 34)
        cells = []
        if args.photos:
            image, credit = photograph(args.photos, photo_view, mirror)
            cells.append(image)
            if credit:
                credits.append(caption.split(',')[0] + ': ' + credit)
        cells += [picture(before, args.car, view, crop), picture(after, args.car, view, crop)]
        for column, image in enumerate(cells):
            if image is not None:
                sheet.paste(image, (GAP + column * (CELL[0] + GAP), y))
        draw.text((GAP, y - 26), caption, font=label, fill='#dce5e7')
    for line, text in enumerate(['Photographs from Wikimedia Commons, scaled:'] + credits if credits else []):
        draw.text((GAP, 92 + len(ROWS) * (CELL[1] + 34) + line * 17), text, font=small, fill='#9fb0b5')
    output.parent.mkdir(parents=True, exist_ok=True)
    for quality in [88, 84, 80, 76, 72, 68]:
        sheet.save(output, quality=quality, optimize=True)
        if output.stat().st_size <= 500000:
            print(str(output) + ': ' + str(output.stat().st_size) + ' bytes')
            return
    raise ValueError('Sheet exceeds 500 KB')


if __name__ == '__main__':
    main()
