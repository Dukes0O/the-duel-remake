"""Arrange the Deck Town browser captures without cropping or retouching them."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("evidence", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
names = ["fleet", "good-hope", "marigold", "patience", "lighthouse", "lamp-room", "pilot-boat", "lockup"]
rows = [[f"{name}-performance", f"{name}-high"] for name in names]
rows.append(["lighthouse-dusk-high", "pilot-boat-home-high"])
width, height, label = 640, 360, 25
sheet = Image.new("RGB", (width * 2, 50 + len(rows) * (height + label)), "#202321")
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 17)
draw.text((12, 12), "DECK TOWN / ROUND 1    Performance left / High right", font=font, fill="white")
for row, pair in enumerate(rows):
    for column, name in enumerate(pair):
        x, y = column * width, 50 + row * (height + label)
        draw.text((x + 10, y + 3), name.replace("-", " "), font=font, fill="white")
        with Image.open(args.evidence / f"{name}.png") as picture:
            sheet.paste(picture.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + label))
target = root / "docs/board/looks/deck-town/round-1.jpg"
target.parent.mkdir(parents=True, exist_ok=True)
for quality in (85, 75, 65, 55, 45, 35):
    sheet.save(target, quality=quality, optimize=True)
    if target.stat().st_size <= 500_000:
        print(f"{target}: {target.stat().st_size} bytes")
        break
else:
    raise RuntimeError("Review sheet exceeds 500 KB")
