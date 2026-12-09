"""WALL-DRESS-LOOK: the Rat's jacket cloth, made from the town's own patched tent canvas.

Reads tools/blender/references/town/patched-canvas.jpg (original, generated for the town; see its CREDITS.md, source 11)
and writes public/assets/textures/rat-jacket-canvas.jpg: the same seamless picture made grey, with its broad light and
dark evened out so that two pieces of the jacket cut from different places match, and its weave, creases and repairs
kept. The jacket's own colours tint it.

    python tools/art/rat-jacket-canvas.py
"""
from pathlib import Path
from PIL import Image, ImageFilter, ImageStat

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'tools/blender/references/town/patched-canvas.jpg'
OUT = ROOT / 'public/assets/textures/rat-jacket-canvas.jpg'
MEAN, SPREAD, BROAD, WEAVE = 196, 30, .3, .35   # grey level, how far the detail swings, how much of the broad tone
# and of the weave is kept

picture = Image.open(SOURCE).convert('L')
n = picture.width
# Blur a three-by-three tiling, so that the broad tone wraps as the seamless picture does.
tiled = Image.new('L', (n * 3, n * 3))
for i in range(3):
    for j in range(3):
        tiled.paste(picture, (i * n, j * n))
broad = tiled.filter(ImageFilter.GaussianBlur(28)).crop((n, n, 2 * n, 2 * n))
# The weave is what a blur of a couple of texels takes away; the creases and repairs are what lies between.
soft = tiled.filter(ImageFilter.GaussianBlur(2.2)).crop((n, n, 2 * n, 2 * n))
stats = ImageStat.Stat(picture)
mean, spread = stats.mean[0], stats.stddev[0]
source, low, mid = picture.load(), broad.load(), soft.load()
out = Image.new('L', (n, n))
pixels = out.load()
for y in range(n):
    for x in range(n):
        detail = (source[x, y] - mid[x, y]) * WEAVE + mid[x, y] - low[x, y]
        tone = (low[x, y] - mean) * BROAD
        pixels[x, y] = max(0, min(255, round(MEAN + (detail + tone) / spread * SPREAD)))
out.save(OUT, 'JPEG', quality=90, optimize=True)
print(OUT.relative_to(ROOT), OUT.stat().st_size, 'bytes')
