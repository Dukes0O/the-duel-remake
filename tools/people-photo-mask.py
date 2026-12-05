"""Map shipped base-colour texels to the studio in their source photographs."""
import ast
from bisect import bisect_right
from functools import lru_cache
from io import BytesIO
from math import cos, dist, pi, sin
from pathlib import Path
from statistics import median
import struct
import sys

from PIL import Image, ImageChops, ImageFilter, ImageOps

BLENDER = Path(__file__).parent / "blender"
PHOTOS = BLENDER / "references"


def recipe_table(recipe, name):
    # Read just the literal tables, without importing bpy or running an exporter.
    for node in ast.parse((BLENDER / recipe).read_text(encoding="utf8")).body:
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == name for t in node.targets):
            return ast.literal_eval(node.value)
    raise ValueError(f"{recipe} has no {name} table")


@lru_cache(None)
def photo(relative):
    with Image.open(PHOTOS / relative) as source:
        return source.convert("RGB")


def clip(value, lo, hi):
    return max(lo, min(hi, value))


@lru_cache(None)
def studio_row(source, y):
    im = photo(source)
    edges = [im.getpixel((x, y)) for x in [*range(14), *range(im.width - 14, im.width)]]
    return tuple(median(channel) for channel in zip(*edges))


def similar(a, b):
    return max(abs(x-y) for x,y in zip(a,b)) < 36


def story_sky(source, view, x, y, shipped):
    path = f"town/{source}-{view}.jpg"
    im = photo(path)
    if source == "story-dace":
        x, y = (x-29)*2, (y+2)*512/254
    xy = (clip(round(x), 0, im.width-1), clip(round(y), 0, im.height-1))
    studio = studio_row(path, xy[1])
    return similar(shipped, studio) and dist(im.getpixel(xy), studio) <= 255*(.145 if source == "story-dace" else .123)


def story_panels(style):
    # Invert the cylindrical wraps of story-walkers.py, in the order they
    # occupy one 1280 x 256 strip. Coordinates below are source photo pixels.
    cx, crown, chin, _, widths, torso, arms, legs = STYLES[style]
    def symmetric(rows):
        return [(y, -w, w) for y, w in rows]
    head = symmetric(zip([crown+(chin-crown)*t for t in (0,.13,.39,.61,.84,1)], widths))
    neck = symmetric([(chin-5,5.2), (chin+1,5), (torso[0][0]+7,7)])
    yield "head", 192, 96, head
    yield "neck", 48, 40, neck
    yield "body", 242, 226, symmetric(torso[:-1] if style == "coat" else torso)
    if style == "coat":
        yield "skirt", 169, 132, symmetric([(116,29.5),(125,32),(139,33.5),(151,35),
                                            (171,37),(186,38.5),(200,40.6),(206,40.8)])
    for side in (-1,1):
        for kind, w, h, rows in [("arm",113,172,arms), ("leg",128,243,legs)]:
            yield kind, w, h, [(y,lo,hi) if side == 1 else (y,-hi,-lo) for y,lo,hi in rows]
    if style == "teen":
        yield "bag", 66, 64, [(100,-18,-15),(104,-21,-12),(112,-22,-11),(122,-20,-12),(125,-18,-14)]


def smooth(t):
    t = clip(t, 0, 1)
    return t*t*(3-2*t)


@lru_cache(None)
def swatch(index):
    # The accessory strip uses centre-fitted material photographs. Keep
    # the studio sample in the original frame, before cropping the leather.
    name, _ = list(SWATCHES.values())[index]
    im = photo(f"town/{name}.jpg")
    sky = im.getpixel((8,8))
    if name == "big-wheel-seat-top":
        w,h = im.size
        im = im.crop((w//3,h//3,2*w//3,2*h//3))
    return ImageOps.fit(im,(156,124)), sky


def story_reference(name, x, y, shipped):
    if name == "open-scablands-clothes":
        row = 10-y//256
        if row == 10:
            index = y//128*8+x//160
            if index >= len(SWATCHES) or x%160 >= 156 or y%128 >= 124:
                return False  # gap between the photo tiles
            im, sky = swatch(index)
            return similar(shipped,sky) and similar(im.getpixel((x%160,y%128)),sky)
        y = (10-CAST[row][1])*256 + y%256
    if 1205 <= x < 1265 and 15 <= y < 120:
        return story_sky("walker-trader", "back", 64+x-1205, 14+y-15, shipped)
    row, within = divmod(y, 256)
    _, source, style = PEOPLE[10-row]
    cx = STYLES[style][0]
    start = 0
    for kind, w, h, rows in PANELS[style]:
        if start <= x < start+w+6 and within >= 256-h-6:
            u = clip(x-start-3, 0, w-1)/(w-1)
            v = clip(within-(256-h-3), 0, h-1)/(h-1)
            py = rows[0][0]+v*(rows[-1][0]-rows[0][0])
            i = clip(bisect_right([r[0] for r in rows], py), 1, len(rows)-1)
            a, b = rows[i-1], rows[i]
            t = (py-a[0])/(b[0]-a[0])
            lo, hi = (a[k]+t*(b[k]-a[k]) for k in (1,2))
            angle = 2*pi*u - (0 if kind == "skirt" else pi)
            dx = (lo+hi)/2 + sin(angle)*max(.25,(hi-lo)/2-1.3)
            if kind == "body" and style in ("leather", "blue"):
                py += smooth((-.05-cos(angle))/.75)*(min(py,137)-py)
            front = smooth(.5+cos(angle)*1.65)
            # A blended side pixel belongs to the studio if at least half
            # its sampled colour comes from photographed background.
            return (front*story_sky(source,"front",cx+dx,py,shipped) +
                    (1-front)*story_sky(source,"back",(93.4 if style=="teen" else cx)-dx,py,shipped)) >= .5
        start += w+6
    return False


def reference_for(file, name, size):
    if file == "town/walkers":
        im = photo(f"{file.split('/')[0]}/{name}.jpg")
        assert im.size == size
        sky = im.getpixel((8,8))
        return lambda x,y,rgb: similar(im.getpixel((x,y)), sky) and similar(rgb, sky)
    # Only the carved figures store three full elevations side by side. The
    # jointed bodies pack their sleeves and clothing into individual islands.
    if file == "scablands/folk" or (file.startswith("crew/") and name.endswith("-color")):
        if file == "scablands/folk":
            sheet, crown, sole, _, _, crops = recipe_table("scablands_folk_body.py", "DONOR_PHOTO")
        else:
            ident = file.split("/")[-1]
            ident = "odessa" if ident == "vesper" else ident
            sheet, crown, sole, _, _, crops = recipe_table("people-crew.py", "CREW_PHOTOS")[ident]
        im = photo(f"shared/wasteland-crew-{sheet}.png")
        studio = 1010 if sheet == 1 else 535
        bounds = [round(i*size[0]/3) for i in range(4)]
        @lru_cache(None)
        def background(y):
            return tuple(median(c) for c in zip(*(im.getpixel((x,y)) for x in range(studio,studio+5))))
        def crew(x,y,rgb):
            panel = bisect_right(bounds,x)-1
            left,right,_ = crops[panel]
            sx = left+round((x-bounds[panel])*(right-left-1)/(bounds[panel+1]-bounds[panel]-1))
            sy = crown-12+round(y*(sole+1-(crown-12))/(size[1]-1))
            sky = background(sy)
            return similar(rgb,sky) and dist(im.getpixel((sx,sy)),sky) <= 26
        return crew
    if name in ("salt-road-clothes","open-scablands-clothes"):
        assert size == (1280,2816)
        return lambda x,y,rgb: story_reference(name,x,y,rgb)
    if name == "worn-apron":
        im = photo("town/big-wheel-seat-top.jpg")
        w,h = im.size
        grain = im.crop((int(.23*w),int(.17*h),int(.78*w),int(.39*h)))
        assert grain.size == size
        sky = im.getpixel((8,8))
        return lambda x,y,rgb: similar(grain.getpixel((x,y)),sky) and similar(rgb,sky)
    return None  # authored hand atlases, no photographed figure to project


def jointed_studio(file, name, im):
    """A swatch on folded cloth needs a real cut edge before it counts as backdrop."""
    ident = file.rsplit("/", 1)[-1]
    if not file.startswith(("crew/", "trial/")) or name != ident + "-b":
        return None
    table = recipe_table("people-crew.py", "CREW_PHOTOS")
    if ident not in table:
        return None
    sheet, crown, sole, _, _, _ = table[ident]
    source = photo(f"shared/wasteland-crew-{sheet}.png")
    edge = 1010 if sheet == 1 else 535
    rgb = im.convert("RGB")
    candidates = Image.new("L", im.size)
    for y in range(crown, sole, 60):
        swatch = tuple(round(median(channel)) for channel in
                       zip(*(source.getpixel((x, y)) for x in range(edge, edge+5))))
        r, g, b = ImageChops.difference(rgb, Image.new("RGB", im.size, swatch)).split()
        distance = ImageChops.lighter(r, ImageChops.lighter(g, b))
        candidates = ImageChops.lighter(candidates, distance.point(lambda x: 255 if x <= 3 else 0))
    # The original wall is even over neighbouring texels. Worn khaki can
    # fall on the same colour, so exclude textured and isolated samples.
    spread = ImageChops.difference(rgb.filter(ImageFilter.MaxFilter(3)),
                                   rgb.filter(ImageFilter.MinFilter(3)))
    r, g, b = spread.split()
    flat = ImageChops.lighter(r, ImageChops.lighter(g, b)).point(lambda x: 255 if x <= 8 else 0)
    return ImageChops.multiply(candidates, flat)


if __name__ == "__main__":
    file, name = sys.argv[1:]
    if name in ("salt-road-clothes","open-scablands-clothes"):
        PEOPLE = recipe_table("story-walkers.py","PEOPLE")
        STYLES = recipe_table("story-walkers.py","STYLES")
        CAST = recipe_table("open-figures-2.py","cast")
        SWATCHES = recipe_table("open-figures-2.py","swatches")
        PANELS = {style:list(story_panels(style)) for style in STYLES}
    im = Image.open(BytesIO(sys.stdin.buffer.read())).convert("RGBA")
    ref = reference_for(file, name, im.size)
    r,g,b,alpha = im.split()
    low = ImageChops.darker(r,ImageChops.darker(g,b))
    high = ImageChops.lighter(r,ImageChops.lighter(g,b))
    pale = ImageChops.multiply(low.point(lambda c: 255 if c >= 195 else 0),
                               ImageChops.subtract(high,low).point(lambda c: 255 if c <= 14 else 0))
    mask = bytearray(im.width*im.height)
    for i,value in enumerate(pale.tobytes()):
        if value:
            y,x = divmod(i, im.width)
            if alpha.getpixel((x,y)) >= 128:
                rgb = im.getpixel((x,y))[:3]
                if ref:
                    mask[i] = int(ref(x,y,rgb))
                elif all(max(abs(a-b) for a,b in zip(rgb,im.getpixel((xx,yy)))) <= 12
                         for xx,yy in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]
                         if 0 <= xx < im.width and 0 <= yy < im.height):
                    mask[i] = 2
    studio = jointed_studio(file, name, im)
    if studio is not None:
        for i, value in enumerate(studio.tobytes()):
            if value and not mask[i]:
                mask[i] = 2
    # The cook's and smith's elevations use a saturated studio blue.
    # Their registered backdrop is (32,88,213); filtering can soften the exact colour at a cut.
    if file in ('trial/auntie-solder', 'trial/dot', 'people/auntie-solder', 'people/dot'):
        blue = ImageChops.multiply(ImageChops.subtract(b,r).point(lambda c: 255 if c >= 115 else 0),
                                   ImageChops.subtract(b,g).point(lambda c: 255 if c >= 85 else 0))
        for i, value in enumerate(blue.tobytes()):
            if value:
                mask[i] = 1
    sys.stdout.buffer.write(struct.pack(">II", *im.size) + mask)
