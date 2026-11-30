"""Arrange the native raider-flight captures without cropping or retouching."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("evidence", type=Path)
parser.add_argument("--round", type=int, choices=(1, 2), default=1)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
rows = [[f"{look}-arc-{n}" for n in (1, 2, 3)] + [f"{look}-fireworks"]
        for look in ("day", "dusk")]
rows.append(["night-flight", "night-shell-1", "night-shell-2", "night-shell-3"])
width, height, label = 480, 270, 26
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 18)
if args.round == 1:
    sheet = Image.new("RGB", (width * 4, 58 + 3 * (height + label)), "#202321")
    draw = ImageDraw.Draw(sheet)
    draw.text((12, 12), "RAIDER FLIGHT / ROUND 1   Day, dusk, and Night 2   Native simulation / High", font=font, fill="white")
    for row, names in enumerate(rows):
        for column, name in enumerate(names):
            x, y = column * width, 58 + row * (height + label)
            draw.text((x + 8, y + 3), name.replace("-", " "), font=font, fill="white")
            with Image.open(args.evidence / f"{name}.png") as picture:
                sheet.paste(picture.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + label))
else:
    # Round one's raw evidence has been retired. Extract its complete native
    # image panels from the kept sheet, without reframing or retouching them.
    sheet = Image.new("RGB", (width * 4, 58 + 6 * (height + label)), "#202321")
    draw = ImageDraw.Draw(sheet)
    draw.text((12, 12), "RAIDER FIREWORKS / ROUND 2   Before | After   Same native ages and cameras / High", font=font, fill="white")
    with Image.open(root / "docs/board/looks/race-raiders/round-1.jpg") as before:
        for row, names in enumerate(rows):
            for column, name in enumerate(names):
                x = (column % 2) * width * 2
                y = 58 + (row * 2 + column // 2) * (height + label)
                old_x, old_y = column * width, 58 + row * (height + label) + label
                draw.text((x + 8, y + 3), f"R1 {name.replace('-', ' ')}", font=font, fill="white")
                draw.text((x + width + 8, y + 3), f"R2 {name.replace('-', ' ')}", font=font, fill="white")
                sheet.paste(before.crop((old_x, old_y, old_x + width, old_y + height)), (x, y + label))
                with Image.open(args.evidence / f"{name}.png") as picture:
                    sheet.paste(picture.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x + width, y + label))

target = root / f"docs/board/looks/race-raiders/round-{args.round}.jpg"
target.parent.mkdir(parents=True, exist_ok=True)
for quality in (85, 75, 65, 55, 45, 35):
    sheet.save(target, quality=quality, optimize=True)
    if target.stat().st_size <= 500_000:
        print(f"{target}: {target.stat().st_size} bytes")
        break
else:
    raise RuntimeError("Review sheet exceeds 500 KB")
