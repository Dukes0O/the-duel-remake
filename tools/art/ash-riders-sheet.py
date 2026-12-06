"""Assemble the Ash rider and coat sheets from the private native captures."""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def save(sheet, target):
    for quality in (88, 80, 72, 64, 56, 48):
        sheet.save(target, quality=quality, optimize=True)
        if target.stat().st_size <= 500_000:
            return
    raise ValueError(f"Sheet exceeds the 500 KB budget: {target}")


def riders(folder, target):
    rows = json.loads((folder / "ash-seats.json").read_text(encoding="utf-8"))
    distance = next(row["encounterMetres"] for row in rows if row["distance"] == "road")
    width = 560
    with Image.open(folder / "day-road-occupied.jpg") as first:
        height = round(width * first.height / first.width)
    cap = 32
    sheet = Image.new("RGB", (2 * width, 5 * (height + cap)), "#17191e")
    draw = ImageDraw.Draw(sheet)
    for row, (light, view) in enumerate((("day", "road"), ("day", "alongside"),
                                          ("night", "road"), ("night", "alongside"))):
        y = row * (height + cap)
        where = f"player's view at {distance:.1f} m" if view == "road" else "alongside"
        for col, (state, name) in enumerate((("released", "Released helmet"), ("occupied", "Ash driver"))):
            x = col * width
            draw.text((x + 10, y + 4), f"{light.title()} · {where} · {name}", font=font, fill="white")
            with Image.open(folder / f"{light}-{view}-{state}.jpg") as image:
                sheet.paste(image.resize((width, height), Image.Resampling.LANCZOS), (x, y + cap))
    for col, (frame, name) in enumerate((("exit-occupied", "In the driver's seat"),
                                          ("clear-on-foot", "On foot beside the wreck"))):
        x, y = col * width, 4 * (height + cap)
        draw.text((x + 10, y + 4), name, font=font, fill="white")
        with Image.open(folder / f"day-{frame}.jpg") as image:
            sheet.paste(image.resize((width, height), Image.Resampling.LANCZOS), (x, y + cap))
    save(sheet, target)


def coat(before, after, target):
    sheet = Image.new("RGB", (720, 400), "#17191e")
    draw = ImageDraw.Draw(sheet)
    for col, (path, label) in enumerate(((before, "Before · sack-side coat"), (after, "After · same lamp and angle"))):
        draw.text((col * 360 + 12, 10), label, font=font, fill="white")
        with Image.open(path) as image:
            sheet.paste(image.crop((720, 34, 1080, 389)), (col * 360, 42))
    save(sheet, target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("road", type=Path, help="Road scenario output containing ash-seats.json")
    parser.add_argument("before", type=Path, help="The original ash-cloth.jpg lamp stand")
    parser.add_argument("after", type=Path, help="The corrected ash-cloth.jpg lamp stand")
    args = parser.parse_args()
    try:
        font = ImageFont.truetype("Arial.ttf", 17)
    except OSError:
        font = ImageFont.load_default(size=17)
    looks = Path(__file__).resolve().parents[2] / "docs/board/looks/people-trial"
    riders(args.road, looks / "ashriders.jpg")
    coat(args.before, args.after, looks / "ashcoat.jpg")
