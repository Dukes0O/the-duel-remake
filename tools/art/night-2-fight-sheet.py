"""Pack the private scout fight's uncropped game frames for review."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("capture", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
frames = [
    ("scout-walk", "Scout approaching"), ("scout-windup", "Strike windup"),
    ("brand-fall-pose", "Shared brand fall pose"), ("ready-on-pale-face", "Brand mark on a pale face"),
    ("flamer-contact", "Hand flamer contact"), ("scout-ash", "Thump and ash"),
    ("ash-drifting", "Ash drifting"), ("after-the-ash", "After the ash"),
]
width, height, label = 480, 270, 30
sheet = Image.new("RGB", (width * 2, (height + label) * 4), "#211e1a")
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype("arial.ttf", 17)
for i, (name, title) in enumerate(frames):
    x, y = i % 2 * width, i // 2 * (height + label)
    with Image.open(args.capture / (name + ".png")) as frame:
        sheet.paste(frame.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + label))
    draw.text((x + 10, y + 5), title, font=font, fill="#f2e7d7")
args.output.parent.mkdir(parents=True, exist_ok=True)
sheet.save(args.output, quality=86, optimize=True)
