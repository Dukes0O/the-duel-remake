"""Assemble matched game pictures of the crew bodies for the release review.

python tools/art/crew-body-sheet.py FOLDER --output docs/board/looks/crew/round-N.jpg

FOLDER/before and FOLDER/after each hold game-high-<fighter>-<pose>-<view>.png for
the nine crew, as the `crew-fighters` browser scenario writes them: the game's
own on-foot fighter, High quality, one camera 5 m away. Vesper is photographed
by the same scenario as Rook's candidate (GFX_CREW_ONLY=rook with
GFX_ROOK_CANDIDATE set to a copy of vesper.glb) and her four pictures renamed.
"""
import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

CAST = ('rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk', 'vesper')
VIEWS = (('idle', 'front'), ('idle', 'side'), ('idle', 'back'), ('aim', 'front'))
COLUMNS = tuple((version, pose, view) for version in ('before', 'after') for pose, view in VIEWS)

def font(size):
    for name in ('DejaVuSans.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='before/ and after/ each contain idle front/side/back and aim front captures')
    parser.add_argument('--output', type=Path, required=True, help='the round sheet, docs/board/looks/crew/round-N.jpg')
    args = parser.parse_args()
    width, height, margin = 216, 288, 96
    row_height = height + 6
    sheet = Image.new('RGB', (margin + len(COLUMNS)*width + 12, 76 + len(CAST)*row_height), '#e6e1d7')
    pen = ImageDraw.Draw(sheet)
    title, label = font(25), font(17)
    pen.text((12, 8), 'Crew bodies in the game: released (before) and repaired (after)', font=title, fill='#202322')
    for i, (version, pose, view) in enumerate(COLUMNS):
        label_text = 'aim' if pose == 'aim' else view
        pen.text((margin + i*width + (12 if i >= len(VIEWS) else 0) + 8, 48), f'{version}, {label_text}', font=label, fill='#313831')
    for row, fighter in enumerate(CAST):
        top = 76 + row*row_height
        pen.text((10, top + height//2 - 10), fighter.title(), font=label, fill='#202322')
        for i, (version, pose, view) in enumerate(COLUMNS):
            with Image.open(args.folder / version / f'game-high-{fighter}-{pose}-{view}.png') as source:
                frame = source.convert('RGB').resize((width, height), Image.Resampling.LANCZOS)
            sheet.paste(frame, (margin + i*width + (12 if i >= len(VIEWS) else 0), top))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    # Keep every comparison in frame while meeting the board's 500 KB cap.
    while True:
        for quality in (88, 78, 68, 58):
            encoded = BytesIO()
            sheet.save(encoded, format='JPEG', quality=quality, optimize=True)
            if encoded.tell() <= 500_000:
                args.output.write_bytes(encoded.getvalue())
                return
        sheet = sheet.resize((sheet.width*4//5, sheet.height*4//5), Image.Resampling.LANCZOS)

if __name__ == '__main__':
    main()
