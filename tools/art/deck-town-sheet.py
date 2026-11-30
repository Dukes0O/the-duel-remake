"""Arrange the Deck Town browser captures without cropping or retouching them."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("evidence", type=Path)
parser.add_argument("--round", type=int, choices=(1, 2), default=1)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
names = ["fleet", "good-hope", "marigold", "patience", "lighthouse", "lamp-room", "pilot-boat", "lockup"]
rows = [[f"{name}-performance", f"{name}-high"] for name in names]
rows.append(["lighthouse-dusk-high", "pilot-boat-home-high"])
if args.round == 2:
    rows = [[f"previous:{name}", f"{name}-high"] for name in names]
    rows += [["lamp-room-performance", "lockup-performance"],
             ["lighthouse-dusk-high", "pilot-boat-home-high"],
             ["airborne-unlit-high", "airborne-lit-high"]]
width, height, label = 640, 360, 25
sheet = Image.new("RGB", (width * 2, 50 + len(rows) * (height + label)), "#202321")
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 17)
title = "DECK TOWN / ROUND 1    Performance left / High right" if args.round == 1 else "DECK TOWN / ROUND 2    Previous High left / new High right; extra views below"
draw.text((12, 12), title, font=font, fill="white")
for row, pair in enumerate(rows):
    for column, name in enumerate(pair):
        x, y = column * width, 50 + row * (height + label)
        draw.text((x + 10, y + 3), name.replace("-", " "), font=font, fill="white")
        if name.startswith("previous:"):
            # Extract only our own unretouched screenshot panel from the retained
            # round-one sheet; the disposable full-size captures no longer exist.
            index = names.index(name.split(":")[1])
            with Image.open(root / "docs/board/looks/deck-town/round-1.jpg") as previous:
                picture = previous.crop((640, 50 + index * 385 + 25, 1280, 50 + index * 385 + 385))
        else:
            picture = Image.open(args.evidence / f"{name}.png")
        sheet.paste(picture.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + label))
        picture.close()
target = root / f"docs/board/looks/deck-town/round-{args.round}.jpg"
target.parent.mkdir(parents=True, exist_ok=True)
for quality in (85, 75, 65, 55, 45, 35):
    sheet.save(target, quality=quality, optimize=True)
    if target.stat().st_size <= 500_000:
        print(f"{target}: {target.stat().st_size} bytes")
        break
else:
    raise RuntimeError("Review sheet exceeds 500 KB")
