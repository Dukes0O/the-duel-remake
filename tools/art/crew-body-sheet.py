"""Assemble matched, full-frame game captures for the crew release review."""
import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
CAST = ('rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk', 'vesper')
COLUMNS = (('talk', 'before'), ('talk', 'after'), ('arena', 'before'), ('arena', 'after'))

def font(size):
    for name in ('DejaVuSans.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='before/ and after/ each contain <fighter>-talk.png and <fighter>-arena.png')
    parser.add_argument('--output', type=Path, default=ROOT / 'docs/board/looks/crew/body-round-1.jpg')
    args = parser.parse_args()
    width, height = 480, 270
    row_height = height + 35
    sheet = Image.new('RGB', (4*width, 80+len(CAST)*row_height), '#e6e1d7')
    pen = ImageDraw.Draw(sheet)
    title, label = font(27), font(19)
    pen.text((12, 6), 'Crew bodies at talking distance and in the arena', font=title, fill='#202322')
    for i, (scene, version) in enumerate(COLUMNS):
        pen.text((i*width+12, 49), f'{scene.title()} · {version}', font=label, fill='#313831')
    for row, fighter in enumerate(CAST):
        top = 80 + row*row_height
        pen.text((12, top), fighter.title(), font=label, fill='#202322')
        for i, (scene, version) in enumerate(COLUMNS):
            with Image.open(args.folder / version / f'{fighter}-{scene}.png') as source:
                frame = ImageOps.contain(source.convert('RGB'), (width-4, height), Image.Resampling.LANCZOS)
            sheet.paste(frame, (i*width+(width-frame.width)//2, top+29+(height-frame.height)//2))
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
