"""Make four uncropped strips from the private fight scenario's game frames."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("evidence", type=Path)
parser.add_argument("--round", type=int, required=True)
parser.add_argument('--rocket-evidence', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
width, height = 448, 252
sheet = Image.new("RGB", (4 * width, (5 if args.rocket_evidence else 4) * (height + 43)), "#221e1a")
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 17)
bold = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 17)
for row, (event, title, frames) in enumerate([
        ("brand", "Brand hit", 3), ("down", "Finishing blow", 8),
        ("hurt", "Opponent hits player", 2), ("car", "Car hits scout", 4)]):
    phases = ["before", "impact", "hold", "release"] if event != "car" else ["before", "impact", "flight", "ash"]
    for col, phase in enumerate(phases):
        x, y = col * width, row * (height + 43)
        caption = f"{title}   /   {frames} frames" if col == 0 else {
            "impact": "Impact", "hold": "Held", "release": "Released",
            "flight": "In flight", "ash": "Landing ash"}[phase]
        draw.text((x + 9, y + 12), caption, fill="#ffe4bf", font=bold if col == 0 else font)
        with Image.open(args.evidence / f"{event}-{phase}.png") as frame:
            sheet.paste(frame.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + 43))
if args.rocket_evidence:
    y = 4 * (height + 43)
    for col, (shot, caption) in enumerate([
            ("night-flight", "Night 2 rocket carrier / straight up"),
            ("night-shell-1", "First shell"), ("night-shell-2", "Next shell"),
            ("night-shell-3", "Night fireworks")]):
        x = col * width
        draw.text((x + 9, y + 12), caption, fill="#ffe4bf", font=bold if col == 0 else font)
        with Image.open(args.rocket_evidence / f"{shot}.png") as frame:
            sheet.paste(frame.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + 43))
target = root / "docs/board/looks/fight-hit-feel" / f"round-{args.round}.jpg"
target.parent.mkdir(parents=True, exist_ok=True)
for quality in (84, 76, 68, 60):
    sheet.save(target, quality=quality, optimize=True)
    if target.stat().st_size <= 500_000:
        print(target, target.stat().st_size)
        break
else:
    raise ValueError("Sheet exceeds 500 KB")
