"""CLOSED to new people (Kyle, 8 December 2026): add no person to this file. A person is built on the jointed base
body by docs/ART_LINE.md, "A person, whole, before any detail", and tools/test-people-whole.mjs fails a new reader
of this figure or a new person drawn on it. This file is deleted with its last person (RETIRED-METHODS-AUDIT, P1).

Dress the Walkers' photographic skins and export the Glasshouse, Radio Hill and Rats.

Marigold's head and hair are carved and painted from portraits derived from Auntie Solder's (MARIGOLD-FACE), a
stand-in until her own photographs exist and MARIGOLD-REBUILD builds her whole on the jointed base body.
The recipe needs Pillow and numpy inside Blender: Blender 5.2 reads them from the laptop's own Python with
--python-use-system-env.

blender -b -t 4 --factory-startup --python-use-system-env --python-exit-code 1 --python tools/blender/open-figures-2.py -- --root .
node tools/art/story-people-poses.mjs .evidence/open-figures-4 --open-figures-4
Repeat the Blender command with --sheet .evidence/open-figures-4 for the comparison.
"""
import argparse
import io
import json
import math
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

parser = argparse.ArgumentParser()
parser.add_argument('--root', type=Path, required=True)
parser.add_argument('--paths-only', action='store_true')
parser.add_argument('--sheet', type=Path)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
root = args.root.resolve()
models = root / 'public/assets/models/wasteland'
town_photos = root / 'tools/blender/references/town'
output = models / 'scablands/open-figures-2.glb'
sheet = root / 'docs/board/looks/open-people/round-4.jpg'
if args.paths_only:
    print(json.dumps({'blend': [], 'glb': [] if args.sheet else [str(output)],
                      **({'summary': [str(sheet)]} if args.sheet else {})}))
    raise SystemExit(0)

import runpy

import bpy
import bmesh
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

# Original atlas row, donor mesh, clothing dye. The face keeps its donor's photograph, except Marigold's
# (MARIGOLD_FACE).
cast = [
    ('marigold', 4, 'walker-b', (.76, .95, .59)),
    ('finch', 1, 'dace', (.76, .90, .77)),
    ('grower-1', 6, 'walker-vane', (1.16, .85, .57)),
    ('grower-2', 10, 'walker-h', (.78, .75, .64)),
    ('grower-3', 7, 'walker-e', (1.16, 1.02, .78)),
    ('hetty', 7, 'walker-e', (.83, .79, .83)),
    ('bern', 10, 'walker-h', (1.30, .79, .57)),
    ('sump', 9, 'walker-g', (.91, .73, .61)),
    ('road-rat-lamp', 6, 'walker-vane', (.58, .67, .72)),
    ('road-rat-lookout', 5, 'walker-c', (1.15, .66, .51)),
]
# Each item of kit is cut from one of the game's material photographs.
swatches = {
    'tin': ('faded-yellow-steel', (.78, .82, .77)),
    'steel': ('machines2-dusty-steel', (1, 1, 1)),
    'boot': ('tire-rubber', (1, 1, 1)),
    'canvas': ('canvas-patched-cream', (.73, .63, .48)),
    'indigo': ('canvas-tan', (.43, .55, .68)),
    'rust': ('pipe-rusted-steel', (1, .78, .59)),
    'cord': ('bleached-plank', (.71, .59, .36)),
    'wood': ('power-pole-wood', (.78, .66, .53)),
    'sage': ('walker-h-cloth', (.88, 1.16, .71)),
    'oxblood': ('patched-canvas', (.84, .43, .32)),
    'pages': ('canvas-cream', (1.16, 1.14, 1.0)),
    'amber': ('broken-glass', (2.1, 1.28, .41)),
    'seat-vinyl': ('big-wheel-seat-top', (.82, .57, .44)),
    'lens': ('broken-glass', (.46, .68, .74)),
    # Marigold's silver hair, from her side portrait (MARIGOLD-FACE), for her braid.
    'hair': (None, (.7, .7, .72)),
    # Her work gloves: the seat's dark red leather turned a worn brown, so they do not read as bare hands.
    'leather': ('big-wheel-seat-top', (1.0, 1.25, .95)),
}
WIDTH, ROW = 1280, 256
HEIGHT = ROW * (len(cast) + 1)
TAU = math.tau

# MARIGOLD-FACE (Claude, 8 December 2026). Marigold's face was the donor's photograph of a bearded man. No unused
# photograph of an old woman exists, so her stand-in portraits are derived here from Auntie Solder's two head
# portraits until her own exist (MARIGOLD-REBUILD), with clear changes of age and build: silver hair, skin browned
# by the sun with its lines deepened, a fuller lower face, and the welding visor and strap cut away level with the
# band, where her tin brim sits. Rows and columns are on the
# 1,024 x 1,536 portraits. `cut`: the band's row, above which everything goes. `blank`: the visor's side wheels.
# `edge`: the visor's and strap's lower edge, a few pixels clear, above which the hair or skin just below is folded
# back up (stopping above the ear). `face`: what stays its own colour while the hair turns silver; `hair_to`: the
# lowest row of hair. `jowl`: the centre column, the rows over which the face widens, and its width at the jaw.
MARIGOLD_FACE = {
    'front': {'cut': 445, 'blank': [(0, 0, 186, 496), (838, 0, 1024, 496)],
              'edge': [(180, 545), (200, 548), (222, 544), (242, 528), (262, 508), (282, 492), (302, 478),
                       (330, 465), (360, 455), (400, 446), (450, 439), (512, 437), (590, 439), (630, 444),
                       (650, 451), (670, 460), (690, 469), (710, 479), (730, 489), (750, 501), (770, 515),
                       (790, 533), (810, 548), (832, 548), (842, 540)],
              'face': (512, 720, 178, 300), 'hair_to': 1010, 'jowl': (512, (600, 960), 1.06)},
    'left': {'cut': 460, 'blank': [(0, 0, 200, 505)],
             'edge': [(200, 512), (250, 518), (300, 528), (316, 548), (340, 546), (400, 548), (450, 563),
                      (500, 580), (550, 596), (600, 611), (650, 631), (700, 660), (750, 676), (800, 691),
                      (850, 703), (900, 713), (932, 716), (944, 700)],
             'ear': (545, 682, 670),
             'face': [(0, 460), (205, 460), (300, 520), (335, 600), (390, 690), (440, 760), (470, 880),
                      (470, 1100), (0, 1100)], 'hair_to': 1060},
}
# Her hair is worn down to the jaw on both sides, over the ears, so it frames her face under the brim (round 2: an
# independent judge took the first round's tucked hair for a man's crop). `MARIGOLD_LOCKS` are those locks on each
# derived portrait, painted with her own silver hair from above the ear in the side portrait (`MARIGOLD_HAIR`, its
# rows and columns), turned so that it falls. In the side portrait the lock is her own photographed hair from behind
# the ear, carried forward over it (`MARIGOLD_FALL`: the lock's column x takes the hair from column
# source + (x - start) * squeeze), with its front edge broken into wisps; round 6's judge read a lock of turned
# strands with a straight front edge as a grey cap.
MARIGOLD_LOCKS = {
    'front': [[(178, 452), (318, 452), (300, 560), (282, 650), (270, 750), (275, 850), (290, 930), (305, 985),
               (280, 1010), (240, 1000), (200, 960), (165, 880), (155, 780), (160, 660), (168, 540)],
              [(872, 452), (732, 452), (750, 560), (768, 650), (780, 750), (775, 850), (760, 930), (745, 985),
               (770, 1010), (810, 1000), (850, 960), (885, 880), (895, 780), (890, 660), (882, 540)]],
    'left': [[(494, 640), (500, 655), (489, 666), (499, 681), (483, 691), (486, 704), (482, 717), (479, 729),
              (479, 742), (478, 755), (479, 768), (475, 781), (479, 794), (487, 806), (479, 820), (492, 830),
              (485, 845), (487, 858), (491, 870), (497, 882), (501, 894), (502, 907), (508, 919), (510, 932),
              (519, 942), (526, 953), (531, 965), (547, 970), (543, 988), (559, 991), (562, 1006), (572, 1014),
              (582, 1021), (594, 1026), (602, 1038), (617, 1037), (700, 1046), (715, 960), (700, 800), (670, 680),
              (580, 630)]],
}
MARIGOLD_HAIR = (470, 670, 430, 700)
MARIGOLD_FALL = {'left': (480, 650, .5)}
# Her head in the figure's own metres: the chin (just above the scarf), the collar the neck runs down to (inside the
# scarf), and its size against Auntie's own head. The game draws this figure 1.21 times as wide as it is tall (her
# cast width), so the head is built narrower and her face ends about a tenth broader than the photograph. `cell` and
# `neck_cell` are where the head's and inner neck's pictures sit in her strip (column, row, width, height): the
# strip's right-hand end, which no panel of the donor uses. Faces of the donor above `donor_cut` are removed.
MARIGOLD_HEAD = {'chin': 1.585, 'collar': 1.50, 'size': 1.1, 'narrow': .9, 'donor_cut': 1.55,
                 'cell': (1012, 6, 260, 206), 'neck_cell': (1012, 226, 260, 24)}
STUDIO_BLUE = (32, 88, 213)
PAD = 4


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def derive_portrait(path, view, combed=None):
    """One of Marigold's two portraits, made from Auntie Solder's by the changes in MARIGOLD_FACE, with the locks of
    MARIGOLD_LOCKS painted from `combed` (the side portrait's hair, when the side portrait is made first)."""
    spec = MARIGOLD_FACE[view]
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    h, w = rgb.shape[:2]
    xs = np.arange(w, dtype=np.float32)
    if 'jowl' in spec:
        # The lower face fills out, widening steadily from the cheekbones to the jaw.
        centre, (top, bottom), most = spec['jowl']
        for y in range(top, h):
            source = centre + (xs - centre) / (1 + (most - 1) * float(smoothstep(top, bottom, y)))
            rgb[y] = np.stack([np.interp(source, xs, rgb[y, :, c]) for c in range(3)], axis=-1)
    out = rgb.copy()
    cut = spec['cut']
    edge = np.interp(xs, *zip(*spec['edge']), left=-1, right=-1)
    seam = np.zeros((h, w), np.float32)
    for x in range(w):
        bottom = int(round(edge[x]))
        if bottom <= cut:
            continue
        # Fold the hair or skin just below the edge back up over the strap, within a band that stops above the ear.
        start = bottom + 1
        limit = start + 220
        if 'ear' in spec and spec['ear'][0] <= x <= spec['ear'][1]:
            limit = min(limit, spec['ear'][2])
        band = max(limit - start, 8)
        for y in range(cut, bottom + 1):
            k = (bottom - y) % (2 * band)
            out[y, x] = rgb[min(start + (k if k < band else 2 * band - 1 - k), h - 1), x]
        seam[max(cut, bottom - 4):bottom + 5, x] = 1
    blurred = np.asarray(Image.fromarray(out.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)),
                         np.float32)
    out = out * (1 - seam[..., None]) + blurred * seam[..., None]
    out[:cut] = STUDIO_BLUE
    for x0, y0, x1, y1 in spec['blank']:
        out[y0:y1, x0:x1] = STUDIO_BLUE
    studio = (out[..., 2] - out[..., 0] > 65) & (out[..., 2] - out[..., 1] > 52)
    # Hair is the cool grey of the photograph; skin is far warmer (red over blue about 30 against 100).
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    hair = (1 - smoothstep(42, 68, r - b)) * (1 - smoothstep(30, 48, r - g)) * ~studio
    keep = Image.new('L', (w, h), 255)
    if view == 'front':
        cx, cy, rx, ry = spec['face']
        ImageDraw.Draw(keep).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=0)
    else:
        ImageDraw.Draw(keep).polygon(spec['face'], fill=0)
    hair *= np.asarray(keep.filter(ImageFilter.GaussianBlur(10)), np.float32) / 255
    hair[spec['hair_to']:] = 0
    lum = out.mean(axis=2)
    silver = 50 + .6 * lum
    white = np.stack([silver * 1.02, silver, silver * .95], axis=-1) + .35 * (out - lum[..., None])
    out = out * (1 - hair[..., None]) + white * hair[..., None]
    # A grower's skin: browner from the sun, with the lines of the face a little deeper.
    skin = smoothstep(55, 80, r - b) * ~studio
    # Brown, not red: darkened, then a third of the way to grey, since Auntie's photographed skin is already ruddy.
    tanned = out * np.array([.85, .75, .63], np.float32)
    tanned += .36 * (tanned.mean(axis=2, keepdims=True) - tanned)
    blur = np.asarray(Image.fromarray(lum.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4)),
                      np.float32)
    tanned += .95 * (lum - blur)[..., None]
    # Weathered by the sun (round 7's judge found her too clean for a grower): uneven colour in broad patches,
    # redder where it is darker, and fine freckles; the broad patches gather on the cheeks and nose and fade on the
    # forehead, where round 8's judge read them as smudges by lamp light.
    def mottle(scale, soften, seed):
        noise = np.random.default_rng(seed).standard_normal((h // scale + 2, w // scale + 2))
        picture = Image.fromarray((128 + 40 * noise).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        values = np.asarray(picture.filter(ImageFilter.GaussianBlur(soften)), np.float32)
        return (values - values.mean()) / max(values.std(), 1e-6)
    seed = 8 if view == 'front' else 9
    broad, fine = mottle(24, 8, seed), mottle(5, 1, seed + 10)
    cheeks = smoothstep(cut + 120, cut + 280, np.arange(h, dtype=np.float32))[:, None]
    tanned *= (1 + .08 * broad * cheeks + .05 * fine)[..., None]
    tanned[..., 0] *= 1 - .03 * broad * cheeks
    out = out * (1 - skin[..., None]) + tanned * skin[..., None]
    out[studio] = STUDIO_BLUE
    if combed is None:
        y0, y1, x0, x1 = MARIGOLD_HAIR
        combed = out[y0:y1, x0:x1]
    # The locks fall, so the hair's strands are turned upright and drawn out to twice their length, long enough for
    # a lock from the brim to the jaw. Each lock starts at the hair's own corner; a wide one repeats it in mirror image.
    strands = Image.fromarray(np.rot90(combed).clip(0, 255).astype(np.uint8))
    strands = np.asarray(strands.resize((strands.width, strands.height * 2), Image.LANCZOS), np.float32)
    strands = np.concatenate([strands, strands[:, ::-1]], axis=1)
    tiled = np.zeros_like(out)
    lock = Image.new('L', (w, h), 0)
    rows, columns = np.mgrid[0:h, 0:w]
    for polygon in MARIGOLD_LOCKS[view]:
        ImageDraw.Draw(lock).polygon(polygon, fill=255)
        # The picture reaches a little past the lock, where its softened edge spreads.
        x0, y0 = min(x for x, _ in polygon) - 6, min(y for _, y in polygon) - 6
        x1, y1 = max(x for x, _ in polygon) + 7, max(y for _, y in polygon) + 7
        tiled[y0:y1, x0:x1] = strands[(rows[y0:y1, x0:x1] - y0) % strands.shape[0],
                                      (columns[y0:y1, x0:x1] - x0) % strands.shape[1]]
    if view in MARIGOLD_FALL:
        start, source, squeeze = MARIGOLD_FALL[view]
        tiled = out[rows, np.clip(source + (columns - start) * squeeze, 0, w - 1).astype(int)]
    # A lock is darker towards its edges, as rounded hair is, and its edge blends over the skin.
    body = np.asarray(lock.filter(ImageFilter.GaussianBlur(22)), np.float32) / 255
    lock = np.asarray(lock.filter(ImageFilter.GaussianBlur(3 if view == 'front' else 5)), np.float32)[..., None] / 255
    # Each lock grows out of the hair above it, with no line where it starts.
    for polygon in MARIGOLD_LOCKS[view]:
        y0 = min(y for _, y in polygon) - 6
        x0, x1 = min(x for x, _ in polygon) - 6, max(x for x, _ in polygon) + 7
        lock[:y0, x0:x1] = 0
        lock[y0:y0 + 70, x0:x1] *= smoothstep(y0, y0 + 70, np.arange(y0, y0 + 70, dtype=np.float32))[:, None, None]
    shade = (.62 + .38 * smoothstep(.15, .6, body))[..., None]
    out = out * (1 - lock) + tiled * shade * lock
    # Her tin brim shades her brow and the hair beside it, lifting by the eyes and gone by the mouth; the game's
    # light alone left the face as bright under the brim as in the open (round 2).
    rows = np.arange(h, dtype=np.float32)
    blue = (out[..., 2] - out[..., 0] > 65) & (out[..., 2] - out[..., 1] > 52)
    out *= .9 * (.32 + .68 * smoothstep(cut, cut + 360, rows))[:, None, None]
    out[blue] = STUDIO_BLUE
    return Image.fromarray(out.clip(0, 255).astype(np.uint8)), combed


class Sitter:
    """What the head builder reads of a person: Marigold's portraits, placed on her figure."""
    key = 'marigold'

    def __init__(self, spec, heights):
        self.spec, self.heights = spec, heights
        self.shots, self.joints, self.parts = {}, {}, []

    def z(self, row):
        return self.heights[row]


def marigold_head(folder):
    """Carve Marigold's head and inner neck as people-story.py carves a head, and paint each part's picture."""
    arguments = sys.argv[:]
    sys.argv = [arguments[0], '--', '--root', str(root), '--only', 'nobody']
    B = runpy.run_path(str(root / 'tools/blender/people-story.py'), run_name='open_figures_2_library')
    sys.argv = arguments
    combed = None
    for view in ('left', 'front'):
        picture, combed = derive_portrait(root / f'tools/blender/references/night-1/auntie-solder-head-{view}.jpg',
                                        view, combed)
        picture.save(folder / f'marigold-head-{view}.png')
    # Auntie's portraits are registered by her crown and chin rows; her chin's height gives their metres to the pixel.
    aunt = B['PEOPLE']['auntie-solder']
    _, ground, crown = aunt['views']['front']
    aunt_chin = (ground - aunt['head']['chin']) * aunt['height'] / (ground - crown)
    _, top, chin = aunt['head']['close']['front']
    metre = (aunt['height'] - aunt_chin) / (chin - top) * MARIGOLD_HEAD['size']
    spec = {'height': MARIGOLD_HEAD['chin'] + metre * (chin - top), 'photos': str(folder / 'marigold-{}.png'),
            'head': {'chin': 'chin', 'neck_to': 'collar', 'close': aunt['head']['close']}}
    sitter = Sitter(spec, {'chin': MARIGOLD_HEAD['chin'], 'collar': MARIGOLD_HEAD['collar']})
    B['head_builder'].add(sitter, B['Shot'], B['make_object'], B['wrap'], root)
    pictures = {}
    for part in sitter.parts:
        cell = MARIGOLD_HEAD['cell' if part['name'] == 'head' else 'neck_cell']
        picture = paint_part(B, part, cell[2:])
        # Sharpened a little: round 7's judge found her face soft beside the hat and collar.
        pictures[part['name']] = (cell, picture.filter(ImageFilter.UnsharpMask(2, 80, 2)))
        place_uvs(part['object'], cell)
        for vertex in part['object'].data.vertices:
            vertex.co.x *= MARIGOLD_HEAD['narrow']
    objects = [part['object'] for part in sitter.parts]
    objects.append(hair_layer(objects[0], MARIGOLD_HEAD['chin'], *pictures['head']))
    print('Marigold: head', {o.name: len(o.data.polygons) for o in objects}, 'faces')
    return objects, pictures, combed


def hair_layer(head, chin, cell, picture):
    """Her hair stands off her head (rounds 6 to 10): round 5's judge read hair painted on the same surface as the
    face as a grey cap. Wherever her painted picture is grey hair, the carved head is copied and lifted outward with
    the same picture, from nothing at the hairline to between 15 and 29 mm from 30 mm behind it, in broad uneven
    lumps, so the hair has volume and an outline that is not smooth, with no step where it meets the skin. At talk
    distance her head is about a fifth of a pixel to the millimetre: round 8's 14 mm went unseen, and a lift counted
    in rings of the mesh (round 9) left the hair over her ears flat. Under the hat's crown the hair lies flatter."""
    x, y, w, h = cell
    top = HEIGHT - ROW
    rgb = np.asarray(picture, np.float32)
    layer = head.copy()
    layer.data = head.data.copy()
    layer.name = 'marigold hair'
    bpy.context.collection.objects.link(layer)
    mesh = bmesh.new()
    mesh.from_mesh(layer.data)
    uv = mesh.loops.layers.uv.active

    def grey(face):
        u = sum(loop[uv].uv.x for loop in face.loops) / len(face.loops)
        v = sum(loop[uv].uv.y for loop in face.loops) / len(face.loops)
        col = int(np.clip(PAD + u * WIDTH - x, 0, rgb.shape[1] - 1))
        row = int(np.clip(PAD + (1 - v) * HEIGHT - top - y, 0, rgb.shape[0] - 1))
        colour = rgb[row, col]
        return colour.max() - colour.min() < .2 * max(colour.max(), 1)

    skin = [f for f in mesh.faces if f.calc_center_median().z < chin + .012 or not grey(f)]
    bmesh.ops.delete(mesh, geom=skin, context='FACES')
    # A grey fleck with no hair around it (an eye's white) lies on the head and is dropped.
    flecks = [f for f in mesh.faces if all(v.is_boundary for v in f.verts)]
    bmesh.ops.delete(mesh, geom=flecks, context='FACES')
    bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if not v.link_faces], context='VERTS')
    # The hair rises from its line on her face and temples over 30 mm; along its lower edge at the nape it stands
    # free, as hair worn down does.
    line = [v.co.copy() for v in mesh.verts if v.is_boundary and v.co.z > chin + .02]
    mesh.normal_update()
    lifts = []
    for v in mesh.verts:
        near = min((v.co - c).length for c in line) if line else 1.
        lump = .5 + .5 * math.sin(v.co.x * 61 + v.co.y * 89 + v.co.z * 47)
        crown = 1 - .7 * float(smoothstep(1.70, 1.74, v.co.z))
        lifts.append((v, .022 * float(smoothstep(0., .03, near)) * (.7 + .6 * lump) * crown))
    for v, lift in lifts:
        v.co += v.normal * lift
    mesh.to_mesh(layer.data)
    mesh.free()
    return layer


def paint_part(B, part, size):
    """Project the portraits onto one carved part, as `paint` in people-story.py does for a head."""
    w, h = size
    positions, _, uv = B['triangles'](part['object'])
    xy = np.stack([PAD + uv[..., 0] * w, PAD + (1 - uv[..., 1]) * h], axis=-1)
    values, hit = B['raster'](xy, positions, (h + 2 * PAD, w + 2 * PAD))
    points = values[hit].astype(float)
    # A nose or brow tilts its surface sideways but still belongs to the front portrait at this point.
    radial = points[:, :2] - np.array([0., .005])
    radial /= np.maximum(np.linalg.norm(radial, axis=1), 1e-9)[:, None]
    facing = np.column_stack([radial, np.zeros(len(radial))])
    total = np.zeros((len(points), 3), np.float32)
    weight = np.zeros(len(points), np.float32)
    for shot in part['shots'].values():
        share = np.clip((facing @ shot.normal - .12) / .88, 0, 1) ** 3
        col, row = shot.px(points)
        share = share * shot.solid(col, row)
        total += shot.sample(col, row) * share[:, None]
        weight += share
    seen = weight > .08
    rgb = np.zeros((h + 2 * PAD, w + 2 * PAD, 3), np.float32)
    ok = np.zeros(hit.shape, bool)
    rows, cols = np.nonzero(hit)
    rgb[rows[seen], cols[seen]] = (total / np.maximum(weight, 1e-6)[:, None])[seen]
    ok[rows[seen], cols[seen]] = True
    B['spread'](rgb, ok, 4 * max(w, h))
    print(f'  {part["name"]}: {w} x {h} px, {1 - seen.mean():.0%} of it seen by no portrait')
    return Image.fromarray(rgb.clip(0, 255).astype(np.uint8))


def place_uvs(obj, cell, index=0):
    """Move a part's picture coordinates into its cell of this figure's strip (Marigold's is the first)."""
    x, y, w, h = cell
    top = HEIGHT - (index + 1) * ROW
    layer = obj.data.uv_layers[0].data
    coords = np.empty(len(layer) * 2)
    layer.foreach_get('uv', coords)
    coords = coords.reshape(-1, 2)
    coords[:, 0] = (x + coords[:, 0] * w) / WIDTH
    coords[:, 1] = 1 - (top + y + (1 - coords[:, 1]) * h) / HEIGHT
    layer.foreach_set('uv', coords.ravel())


def dye(image, factors):
    return Image.merge('RGB', tuple(channel.point(lambda v: int(v * f))
                                    for channel, f in zip(image.split(), factors)))


def texture_atlas(photo, pictures, combed):
    atlas = Image.new('RGB', (WIDTH, HEIGHT))
    for idx, (name, row, donor, tint) in enumerate(cast):
        top = photo.height - (row + 1) * ROW
        strip = photo.crop((0, top, WIDTH, top + ROW))
        clothes = strip.crop((250, 0, WIDTH, ROW))
        strip.paste(dye(clothes, tint), (250, 0))
        if name in ('hetty', 'grower-2'):
            clothes = ImageEnhance.Color(strip.crop((250, 0, WIDTH, ROW))).enhance(.46)
            strip.paste(clothes, (250, 0))
            # Abrasion follows the arm and leg UV islands and fades into the fabric.
            soil = Image.open(town_photos / 'dirt.jpg').convert('RGB')
            for x, y, w, h in [(500,190,100,35),(753,190,100,35),(631,105,90,56),(883,105,90,56)]:
                patch = strip.crop((x,y,x+w,y+h))
                mask = Image.new('L', (w,h))
                for v in range(h):
                    for u in range(w):
                        mask.putpixel((u,v), int(130*max(0,1-(2*u/w-1)**2-(2*v/h-1)**2)))
                strip.paste(ImageOps.fit(soil, patch.size), (x,y), mask)
        if name.startswith('road-rat'):
            # Strip the donor torso's red checks. Put the gang dye on individual kit.
            torso = strip.crop((252,0,500,ROW))
            strip.paste(ImageOps.colorize(ImageOps.grayscale(torso), '#201e19', '#a2977f'), (252,0))
        if name == 'marigold':
            # Arm UV panels run up from each cuff. Work earth into both sleeves.
            soil = Image.open(town_photos / 'dirt.jpg').convert('RGB')
            for x in (500, 753):
                patch = strip.crop((x, 186, x + 113, 252))
                strip.paste(Image.blend(patch, ImageOps.fit(soil, patch.size), .64), (x, 186))
        if name in ('hetty', 'bern'):
            hair = strip.crop((0, 156, 197, 177))
            strip.paste(ImageEnhance.Color(ImageEnhance.Brightness(hair).enhance(1.35)).enhance(.28), (0, 156))
        if name == 'marigold':
            # MARIGOLD-FACE: her carved head's pictures, each with its margin of repeated colour.
            for (x, y, _, _), picture in pictures.values():
                strip.paste(picture, (x - PAD, y - PAD))
        atlas.paste(strip, (0, HEIGHT - (idx + 1) * ROW))
    for n, (source, factors) in enumerate(swatches.values()):
        if source is None:
            # Marigold's hair, its strands upright, so that they run along her braid.
            photo = Image.fromarray(np.rot90(combed).clip(0, 255).astype(np.uint8))
        else:
            photo = Image.open(town_photos / (source + '.jpg')).convert('RGB')
        if source == 'big-wheel-seat-top':
            w,h = photo.size
            photo = photo.crop((w//3,h//3,2*w//3,2*h//3))
        atlas.paste(dye(ImageOps.fit(photo, (156, 124)), factors), (160 * (n % 8), 128 * (n // 8)))
    return atlas


class Tailor:
    """Cut accessories as sections or bent tubing, with a photo patch and bone per piece."""
    def __init__(self):
        self.verts, self.faces, self.uvs, self.weights = [], [], [], []
        # Faces drawn with smooth shading, as hair is; every other piece keeps its flat facets.
        self.smooth = set()

    def loft(self, rings, fabric, bone='chest'):
        n = len(rings[0])
        start = len(self.verts)
        for ring in rings:
            self.verts.extend(ring)
            self.weights.extend([bone] * n)
        slot = list(swatches).index(fabric)
        def uv(u, v):
            return ((160 * (slot % 8) + 3 + 150 * u) / WIDTH,
                    1 - (128 * (slot // 8) + 3 + 118 * v) / HEIGHT)
        for k in range(len(rings) - 1):
            for j in range(n):
                a = start + k * n
                nxt = (j + 1) % n
                self.faces.append((a+j, a+nxt, a+n+nxt, a+n+j))
                self.uvs.append([uv(u / n, v / (len(rings)-1)) for u, v in
                                 [(j,k), (j+1,k), (j+1,k+1), (j,k+1)]])
        for k, order in [(0, reversed(range(n))), (len(rings)-1, range(n))]:
            order = list(order)
            self.faces.append([start + k*n + j for j in order])
            self.uvs.append([uv(.5+.48*math.cos(TAU*j/n), .5+.48*math.sin(TAU*j/n)) for j in order])

    def oval(self, at, sections, fabric, bone='chest', n=20):
        x, y, z = at
        self.loft([[(x+rx*math.cos(TAU*i/n), y+ry*math.sin(TAU*i/n), z+h)
                    for i in range(n)] for h, rx, ry in sections], fabric, bone)

    def box(self, at, size, fabric, bone='chest', bevel=.012):
        x, y, z = at
        w, d, h = (v / 2 for v in size)
        b = min(bevel, w*.5, d*.5, h*.5)
        rings = []
        for level, inset in [(-h,b), (-h+b,0), (h-b,0), (h,b)]:
            a, c = w-inset, d-inset
            rings.append([(x+i, y+j, z+level) for i,j in [
                (-a+b,-c),(a-b,-c),(a,-c+b),(a,c-b),(a-b,c),(-a+b,c),(-a,c-b),(-a,-c+b)]])
        self.loft(rings, fabric, bone)

    def tube(self, points, radius, fabric, bone='chest', n=8):
        points = list(map(Vector, points))
        rings = []
        for i, p in enumerate(points):
            axis = (points[min(i+1,len(points)-1)] - points[max(0,i-1)]).normalized()
            side = axis.cross(Vector((0,1,0)))
            if side.length < .01:
                side = axis.cross(Vector((1,0,0)))
            side.normalize()
            up = axis.cross(side)
            rings.append([p + radius * (side*math.cos(TAU*j/n) + up*math.sin(TAU*j/n)) for j in range(n)])
        self.loft(rings, fabric, bone)

    def loop(self, centre, rx, rz, radius, fabric, bone='chest', tilt=0):
        x, y, z = centre
        self.tube([(x+rx*math.cos(TAU*i/28), y+tilt*math.cos(TAU*i/28),
                    z+rz*math.sin(TAU*i/28)) for i in range(29)], radius, fabric, bone)

    def mesh(self, name, material, bound=False):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.verts, [], self.faces)
        data.update()
        for i in self.smooth:
            data.polygons[i].use_smooth = True
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        data.materials.append(material)
        uv = data.uv_layers.new(name='UVMap')
        for poly, coords in zip(data.polygons, self.uvs):
            for loop, coord in zip(poly.loop_indices, coords):
                uv.data[loop].uv = coord
        if bound:
            for bone in set(self.weights):
                obj.vertex_groups.new(name=bone).add(
                    [i for i, b in enumerate(self.weights) if b == bone], 1, 'REPLACE')
        return obj


def scarf(kit, fabric):
    kit.oval((0,0,1.53), [(-.055,.12,.10),(-.025,.155,.13),(.01,.13,.11),(.036,.105,.093)], fabric)
    kit.tube([(-.08,-.09,1.51),(-.12,-.13,1.44),(-.10,-.145,1.35)], .025, fabric)


def braid(kit):
    """Marigold's hair in one plait (MARIGOLD-FACE, rounds 3 to 6): from the hair at her nape, over her left shoulder
    and down to the middle of her chest, in the grey of her hair, tied off with a strip of dark cloth above a loose
    tuft. Round 2's judge read hair that stopped at the jaw as an old man's; a grey plait is a woman's at any
    distance. Later judges took a thick, even, white plait with a pale knob for a cord."""
    guide = [Vector(p) for p in [(.055, .075, 1.598), (.115, .055, 1.592), (.152, -.005, 1.578),
                                 (.150, -.075, 1.540), (.143, -.118, 1.480), (.137, -.128, 1.420),
                                 (.133, -.130, 1.375)]]
    # A smooth line through the guide points, measured along its length.
    ends = [guide[0] * 2 - guide[1]] + guide + [guide[-1] * 2 - guide[-2]]
    line = []
    for k in range(1, len(ends) - 2):
        p0, p1, p2, p3 = ends[k - 1:k + 3]
        for i in range(24):
            t = i / 24
            line.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    line.append(guide[-1])
    lengths = [0.]
    for a, b in zip(line, line[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    total = lengths[-1]
    def at(d):
        k = max(0, min(len(line) - 2, next((i for i, l in enumerate(lengths) if l >= d), len(line) - 1) - 1))
        t = (d - lengths[k]) / max(lengths[k + 1] - lengths[k], 1e-9)
        return line[k].lerp(line[k + 1], min(max(t, 0), 1)), (line[k + 1] - line[k]).normalized()
    def frame(axis):
        side = axis.cross(Vector((0, 1, 0)))
        side = side if side.length > .01 else axis.cross(Vector((1, 0, 0)))
        side.normalize()
        return side, axis.cross(side)
    def ring(centre, axis, radius, n):
        side, up = frame(axis)
        return [tuple(centre + radius * (side * math.cos(TAU * j / n) + up * math.sin(TAU * j / n)))
                for j in range(n)]
    # Three strands, each crossing from one edge of the plait to the other and passing over and under the others,
    # a full round about every 72 mm; the plait narrows from 40 mm to 30 mm.
    for strand in range(3):
        phase = TAU * strand / 3
        points = []
        for i in range(61):
            d = total * i / 60
            centre, axis = at(d)
            side, up = frame(axis)
            taper = 1 - .26 * d / total
            turn = TAU * d / .072 + .35 * math.sin(d * 61) + phase
            points.append(centre + side * (.012 * taper * math.sin(turn) + .0018 * math.sin(d * 43 + 2.1 * strand))
                          + up * .005 * taper * math.sin(2 * turn))
        first = len(kit.faces)
        rings = []
        for i, point in enumerate(points):
            axis = (points[min(i + 1, 60)] - points[max(i - 1, 0)]).normalized()
            rings.append(ring(point, axis, .0082 * (1 - .24 * i / 60) * (1 + .1 * math.sin(i * 1.7 + strand)), 6))
        kit.loft(rings, 'hair')
        kit.smooth.update(range(first, len(kit.faces)))
    end, axis = at(total)
    kit.tube([tuple(end - axis * .004), tuple(end + axis * .009)], .0135, 'oxblood')
    first = len(kit.faces)
    # Below the tie the hair spreads in a loose tuft of fine locks, not a closed knob (round 5's judge).
    side, up = frame(axis)
    for k in range(7):
        out = side * math.cos(TAU * k / 7) + up * math.sin(TAU * k / 7)
        kit.tube([tuple(end + axis * .006 + out * .006), tuple(end + axis * .022 + out * .010),
                  tuple(end + axis * (.036 + .006 * (k % 3)) + out * .015)], .0035, 'hair', n=4)
    kit.smooth.update(range(first, len(kit.faces)))


def arms(kit):
    """Marigold's arms (Kyle, 8 December 2026: "Her arms need fixing"). The donor's were thin six-sided tubes, bent
    hard at the elbow and ending in a point with no hand, and the game draws her 21% wider than the figure was made,
    which stretches them further when her hands are on her hips. Each arm is now a faded blue work-shirt sleeve as
    thick as a grown woman's arm, creased, rounded at the elbow and cuffed at the wrist, and a worn leather work glove
    with four fingers and a thumb, each piece on its own bone of the rig. Smooth pale sleeves looked like a wooden
    doll's. These arms are a stand-in until MARIGOLD-REBUILD builds her whole on the jointed base body, whose hands
    have real fingers.
    The rig's joints at rest: shoulder (0.25, 0, 1.425), elbow (0.30, -0.008, 1.18), wrist (0.32, -0.027, 0.95),
    mirrored for her right arm."""
    def section(centre, axis, radius, crease, n=10):
        side = Vector((1, 0, 0)) - axis * axis.x
        side = side.normalized() if side.length > .01 else Vector((0, 1, 0))
        up = axis.cross(side)
        ring = []
        for j in range(n):
            a = TAU * j / n
            r = radius * (1 + .06 * math.sin(3 * a + crease) + .03 * math.sin(5 * a + 1.7 * crease))
            ring.append(tuple(centre + r * (side * math.cos(a) + up * math.sin(a))))
        return ring

    def sleeve(start, end, radii, bone):
        """A sleeve along a bone, its radius drawn through `radii` (fraction along, radius) and creased unevenly."""
        axis = (end - start).normalized()
        ts, rs = zip(*radii)
        # Nine rings of ten sides: her whole figure stays within the people's 8,000 triangles.
        steps = [ts[0] + (ts[-1] - ts[0]) * i / 8 for i in range(9)]
        first = len(kit.faces)
        kit.loft([section(start.lerp(end, t), axis, float(np.interp(t, ts, rs)), 2.3 * i) for i, t in enumerate(steps)],
                 'indigo', bone)
        kit.smooth.update(range(first, len(kit.faces)))

    for sign, side in ((-1, 'L'), (1, 'R')):
        shoulder = Vector((sign * .25, 0, 1.425))
        elbow = Vector((sign * .30, -.008, 1.18))
        wrist = Vector((sign * .32, -.027, .95))
        tip = Vector((sign * .32, -.069, .722))
        # The upper sleeve starts inside her poncho and runs a little past the elbow.
        sleeve(shoulder, elbow, [(-.14, .042), (0, .050), (.3, .052), (.65, .047), (.92, .043), (1.05, .039)],
               'upper_arm.' + side)
        # A round elbow on the forearm's bone fills the outside of the bend.
        first = len(kit.faces)
        kit.oval(tuple(elbow), [(-.043, .006, .006), (-.03, .032, .032), (0, .044, .044), (.03, .032, .032),
                                (.043, .006, .006)], 'indigo', 'forearm.' + side, 10)
        kit.smooth.update(range(first, len(kit.faces)))
        # The forearm narrows to a turned-back cuff at the wrist.
        sleeve(elbow, wrist, [(-.06, .040), (.1, .044), (.5, .040), (.8, .036), (.82, .041), (.97, .041),
                              (.99, .034)], 'forearm.' + side)
        # The glove: a flared cuff over the sleeve's, then a flat palm, its back facing out from her side, with the
        # thumb to the front. The palm and fingers sit 18 mm in towards her body, so that with her hands on her hips
        # they rest on the poncho; the judge saw them held off it, and `test-story-people` measures the palms.
        axis = (tip - wrist).normalized()
        out = Vector((sign, 0, 0))
        out = (out - axis * axis.dot(out)).normalized()
        front = axis.cross(out)
        front = front if front.y < 0 else -front
        hand = 'hand.' + side
        first = len(kit.faces)
        rings = []
        for d, wide, thick in [(-.04, .049, .045), (-.014, .043, .039), (0, .038, .031), (.03, .043, .023),
                               (.065, .046, .019), (.092, .044, .017), (.1, .036, .014)]:
            centre = wrist + axis * d - out * .018 * float(smoothstep(0, .03, d))
            rings.append([tuple(centre + front * wide * math.cos(TAU * j / 10) + out * thick * math.sin(TAU * j / 10))
                          for j in range(10)])
        kit.loft(rings, 'leather', hand)
        # Fingers bent a little towards the palm, the middle one longest; the thumb from the front of the palm.
        for offset, length, radius in [(.027, .060, .0088), (.009, .066, .0090), (-.009, .062, .0086),
                                       (-.027, .052, .0078)]:
            base = wrist + axis * .088 + front * offset - out * .018
            kit.tube([tuple(base), tuple(base + axis * length * .55 - out * .008),
                      tuple(base + axis * length - out * .022)], radius, 'leather', hand, n=6)
        base = wrist + axis * .028 + front * .033 - out * .02
        kit.tube([tuple(base), tuple(base + axis * .032 + front * .016 - out * .012),
                  tuple(base + axis * .062 + front * .013 - out * .024)], .0098, 'leather', hand, n=6)
        kit.smooth.update(range(first, len(kit.faces)))


def kit_for(name):
    k = Tailor()
    if name == 'marigold':
        # A pressed wheel liner beaten out into a brim, with a rolled lip and hub flutes.
        k.oval((0,.008,1.76), [(-.018,.275,.248),(-.009,.295,.256),(.004,.292,.252),
                 (.037,.142,.131),(.087,.123,.121),(.103,.09,.094)], 'tin', 'head', 40)
        for i in range(10):
            c,s = math.cos(TAU*i/10),math.sin(TAU*i/10)
            k.tube([(.144*c,.133*s,1.797),(.248*c,.216*s,1.766)],.006,'steel','head')
        scarf(k,'sage')
        braid(k)
        arms(k)
    elif name == 'finch':
        k.oval((0,0,1.711), [(0,.112,.115),(.036,.113,.115)], 'boot','head')
        for x in (-.059,.059):
            k.box((x,-.103,1.729),(.117,.063,.092),'boot','head',.017)
            k.box((x,-.136,1.732),(.095,.018,.067),'lens','head')
        k.tube([(-.011,-.139,1.734),(.011,-.139,1.734)],.009,'tin','head')
        k.tube([(-.12,.02,1.54),(-.13,-.09,1.50),(.02,-.145,1.29),
                (.19,-.10,1.08),(.21,.025,1.02)],.019,'canvas')
        k.box((.193,-.052,1.011),(.187,.128,.209),'canvas','pelvis',.024)
        k.box((.193,-.120,1.047),(.19,.017,.084),'oxblood','pelvis')
        for i in range(5):
            x=.13+.026*i
            k.tube([(x,-.071,1.10),(x+.014,-.08,1.15+i%2*.018),
                    (x+.007,-.073,1.18+i%3*.014)],.011,'sage','pelvis')
    elif name.startswith('grower'):
        index = int(name[-1])
        scarf(k, ['oxblood','indigo','canvas'][index-1])
        if index == 1:
            k.oval((0,0,1.765), [(0,.115,.129),(.028,.124,.137),(.065,.083,.087)],'oxblood','head')
            k.box((.14,-.09,.97),(.12,.07,.17),'canvas','pelvis')
        elif index == 2:
            k.tube([(-.13,.025,1.51),(-.13,-.085,1.47),(.16,-.116,1.09)],.021,'canvas')
            k.oval((0,0,1.02),[(0,.163,.113),(.05,.163,.113)],'wood','pelvis')
        else:
            k.oval((0,0,1.77),[(0,.124,.131),(.032,.12,.128),(.067,.08,.09)],'canvas','head')
            k.tube([(.095,.053,1.79),(.16,.07,1.67),(.17,.08,1.53)],.024,'canvas','head')
    elif name == 'hetty':
        # A padded spring band behind the neck, dropping onto the collarbones.
        k.tube([(-.153,-.120,1.45),(-.150,-.067,1.515),(-.128,.005,1.55),
                (-.084,.069,1.564),(0,.089,1.566),(.084,.069,1.564),
                (.128,.005,1.55),(.150,-.067,1.515),(.153,-.120,1.45)],.022,'seat-vinyl')
        for sign in (-1,1):
            # Turn each drum outwards a little. An oval cushion, pale enamel shell
            # and inset grille are visible together from the front and the side.
            centre = Vector((sign*.133,-.133,1.406))
            normal = Vector((sign*.48,-.86,.13)).normalized()
            across = Vector((.86,sign*.48,0)).normalized()
            vertical = normal.cross(across).normalized()
            def rim(radius, tall, depth):
                return [centre + normal*depth + across*(radius*math.cos(TAU*j/28))
                        + vertical*(tall*math.sin(TAU*j/28)) for j in range(28)]
            k.loft([rim(.072,.086,-.028),rim(.092,.108,-.012),
                    rim(.091,.105,.014)],'boot')
            k.loft([rim(.086,.100,.013),rim(.088,.098,.024),
                    rim(.076,.087,.051),rim(.064,.075,.062)],'pages')
            k.loft([rim(.065,.077,.060),rim(.061,.070,.068),
                    rim(.034,.040,.078)],'steel')
            k.tube([(sign*.155,-.086,1.503),(sign*.214,-.107,1.473),
                    (sign*.226,-.121,1.409)],.011,'steel')
            k.tube([centre + normal*.035 + across*(sign*w) + vertical*h for w,h in
                    [(.082,.003),(.078,-.042),(.051,-.081),(.018,-.096)]],.007,'steel')
        k.tube([(-.143,-.159,1.318),(-.148,-.162,1.263),(-.105,-.15,1.207),
                (-.057,-.132,1.216),(-.034,-.131,1.25)],.008,'boot')
    elif name == 'bern':
        scarf(k,'oxblood')
        for i in range(7):
            k.loop((.14,-.045-i*.009,1.29+i%2*.009), .139+i%3*.004,.226,.009,'rust',tilt=.074)
        k.tube([(.13,-.15,1.07),(.18,-.17,1.0),(.23,-.13,.94)],.008,'rust')
        k.box((.142,-.119,1.505),(.061,.084,.031),'canvas')
    elif name == 'sump':
        # Four shoulder-to-hem gores wrap around the body. The open edges form
        # front and back vents; the skirt follows the corresponding thigh.
        for sign, side in [(-1,'L'),(1,'R')]:
            for back, fabric in [(False,'seat-vinyl' if sign < 0 else 'oxblood'),
                                 (True,'indigo' if sign < 0 else 'boot')]:
                rings, edges = [], []
                for z,w,d,gap in [(.57,.29,.192,.16),(.83,.251,.176,.085),
                                  (1.04,.217,.166,.035),(1.28,.241,.174,.035),
                                  (1.46,.218,.144,.20),(1.52,.133,.112,.28)]:
                    angles = [gap+(math.pi/2-gap)*i/8 for i in range(9)]
                    curve = [(sign*w*math.sin(t), (1 if back else -1)*d*math.cos(t),
                              z+.016*math.sin(2*t)) for t in angles]
                    rings.append(curve+[(x*.97,y*.97,h) for x,y,h in reversed(curve)])
                    edges.append(curve[0])
                first = len(k.weights)
                k.loft(rings,fabric)
                for j, bone in enumerate(['thigh.'+side,'thigh.'+side,'pelvis','chest','chest','chest']):
                    start = first+j*len(rings[j])
                    k.weights[start:start+len(rings[j])] = [bone]*len(rings[j])
                # Welt the fixed bodice edge; leave the moving skirt free.
                k.tube(edges[3:],.008,'cord')
            for x,z,sections,bone in [
                    (.246,1.40,[(-.16,.072,.078),(0,.096,.104),(.077,.067,.08)],'upper_arm.'),
                    (.304,1.15,[(-.14,.068,.071),(.02,.074,.08),(.106,.072,.078)],'forearm.')]:
                k.oval((sign*x,0,z),sections,'seat-vinyl' if sign<0 else 'canvas',bone+side)
        k.box((-.237,-.088,1.20),(.055,.244,.282),'pages')
        for x in (-.273,-.201):
            k.box((x,-.088,1.20),(.014,.259,.30),'oxblood')
        k.box((-.236,.035,1.20),(.078,.021,.294),'boot')
        # Pale moustache follows the raised corners of his grin.
        k.tube([(-.047,-.084,1.65),(-.024,-.094,1.644),(0,-.101,1.65),
                (.024,-.094,1.644),(.047,-.084,1.65)],.008,'canvas','head')
    elif name.startswith('road-rat'):
        side = 'L' if name.endswith('lamp') else 'R'
        sign = -1 if side == 'L' else 1
        k.oval((sign*.215,0,1.425),[(-.054,.124,.114),(0,.139,.131),
               (.042,.098,.093)],'oxblood' if side=='L' else 'boot','upper_arm.'+side)
        for dx in (-.057,0,.057):
            k.tube([(sign*.215+dx,-.105,1.40),(sign*.215+dx,-.064,1.46),
                    (sign*.215+dx,.058,1.467)],.011,'steel','upper_arm.'+side)
        scarf(k,'oxblood' if side=='R' else 'indigo')
        if side == 'R':
            k.oval((0,-.018,1.755),[(0,.119,.185),(.013,.119,.179),
                   (.035,.115,.114),(.074,.076,.082)],'boot','head')
    return k


def tool_meshes(material):
    tools = {}
    hoe = Tailor()
    # Local origin is the lower palm. Local +Z runs up the ash haft.
    hoe.tube([(0,0,-.963),(0,0,.63)],.019,'wood')
    hoe.tube([(0,0,-.963),(0,-.12,-.983)],.022,'steel')
    hoe.box((0,-.164,-1.003),(.184,.115,.021),'rust')
    tools['hoe'] = hoe
    lamp = Tailor()
    lamp.tube([(0,0,-.61),(.009,0,.34),(0,.01,1.27)],.018,'wood')
    lamp.tube([(0,.01,1.22),(.045,.01,1.32),(.145,.01,1.32),(.165,.01,1.24)],.011,'steel')
    lamp.oval((.16,.01,1.17),[(-.13,.079,.077),(-.097,.081,.079),
             (-.083,.060,.059)],'tin')
    lamp.oval((.16,.01,1.17),[(.03,.058,.059),(.048,.079,.076),(.077,.035,.035)],'tin')
    for s in (-1,1):
        lamp.tube([(.16+s*.06,-.018,1.08),(.16+s*.069,-.018,1.15),(.16+s*.058,-.018,1.219)],.006,'steel')
    tools['lamp'] = lamp
    frame = Tailor()
    for z in (0,.64):
        frame.box((.5,0,z),(1.04,.043,.045),'steel')
    for x in (0,.5,1):
        frame.box((x,0,.32),(.038,.05,.645),'rust')
    tools['frame'] = frame
    bindings = Tailor()
    # One wrist to the other; doubled turns and loose end at the knot.
    for z in (0,.018):
        bindings.tube([(0,0,z),(.25,-.018,z),(.75,-.018,z),(1,0,z)],.009,'cord')
    for x in (0,1):
        for y in (-.012,.006):
            bindings.loop((x,y,0),.11,.029,.008,'cord')
    bindings.tube([(.78,-.012,.006),(.74,-.025,-.059),(.79,-.021,-.097)],.008,'cord')
    tools['ties'] = bindings
    objects = [tool.mesh('implement-'+key,material) for key, tool in tools.items()]
    mantle = Tailor()
    mantle.oval((.16,.01,1.17),[(-.087,.057,.057),(-.06,.063,.063),(.031,.052,.052)],'amber')
    wick = bpy.data.materials.new('Amber lamp mantle')
    wick.use_nodes = True
    shader = wick.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.72,.37,.10,1)
    shader.inputs['Emission Color'].default_value = (1,.45,.08,1)
    shader.inputs['Emission Strength'].default_value = 1.5
    objects.append(mantle.mesh('implement-mantle',wick))
    glass = bpy.data.materials.new('Salvaged windscreen')
    glass.use_nodes = True
    bsdf = glass.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (.31,.53,.50,1)
    bsdf.inputs['Roughness'].default_value = .21
    bsdf.inputs['Alpha'].default_value = .33
    pane = Tailor()
    for x in (.25,.75):
        pane.box((x,0,.32),(.474,.008,.61),'lens')
    objects.append(pane.mesh('implement-glass',glass))
    return objects


def build(portraits):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(models / 'town/story-walkers.glb'))
    rig = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    source = bpy.data.objects['skin-dace'].data.materials[0]
    tex = next(n for n in source.node_tree.nodes if n.type == 'TEX_IMAGE')
    head, pictures, combed = marigold_head(portraits)
    atlas = texture_atlas(Image.open(io.BytesIO(tex.image.packed_file.data)).convert('RGB'), pictures, combed)
    with TemporaryDirectory() as folder:
        filename = Path(folder)/'open-scablands-clothes.jpg'
        atlas.save(filename, quality=90)
        tex.image = bpy.data.images.load(str(filename))
        tex.image.pack()
    source.name = 'Scablands work clothes and salvage'
    output_objects = [rig]
    for i, (name, row, donor, _) in enumerate(cast):
        body = bpy.data.objects['skin-'+donor].copy()
        body.data = body.data.copy()
        bpy.context.collection.objects.link(body)
        body.name = 'skin-'+name
        # The leather donors have no roll except walker-c. Drop that donor's old travel pack.
        mesh = bmesh.new()
        mesh.from_mesh(body.data)
        uv = mesh.loops.layers.uv.active
        limbs = {g.index for g in body.vertex_groups if g.name.split('.')[0] in ('upper_arm', 'forearm', 'hand')}
        deform = mesh.verts.layers.deform.active

        def on_arm(face):
            """Whether most of a face's corners follow an arm's bones most strongly."""
            strongest = [max(v[deform].items(), key=lambda kv: kv[1])[0] for v in face.verts if v[deform]]
            return sum(bone in limbs for bone in strongest) * 2 > len(face.verts)
        for face in list(mesh.faces):
            if all(loop[uv].uv.x > .94 and loop[uv].uv.y > .955 for loop in face.loops):
                mesh.faces.remove(face)
            elif name == 'marigold' and face.calc_center_median().z > MARIGOLD_HEAD['donor_cut']:
                # The donor's head, its neck above the scarf and its collar's lid make way for her carved head.
                mesh.faces.remove(face)
            elif name == 'marigold' and on_arm(face):
                # The donor's stick arms make way for her sleeves and gloves (`arms`).
                mesh.faces.remove(face)
        bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if not v.link_faces], context='VERTS')
        mesh.to_mesh(body.data)
        mesh.free()
        for loop in body.data.uv_layers.active.data:
            loop.uv.y = (i + max(0,min(1,loop.uv.y*11-row))) * ROW/HEIGHT
        kit = kit_for(name).mesh(name+' work kit',source,True)
        bpy.ops.object.select_all(action='DESELECT')
        kit.select_set(True)
        body.select_set(True)
        if name == 'marigold':
            for part in head:
                part.data.materials.append(source)
                part.select_set(True)
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.join()
        output_objects.append(body)
    output_objects.extend(tool_meshes(source))
    bpy.ops.object.select_all(action='DESELECT')
    for o in output_objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(output), use_selection=True, export_animations=False,
                              export_format='GLB', export_image_format='AUTO')

def render_sheet(folder):
    """Render the actual skinned game geometry baked by story-people-poses.mjs."""
    if not folder.is_relative_to(root / '.evidence'):
        parser.error('Bake the poses in a directory under .evidence/.')
    panels = json.loads((folder / 'panels.json').read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    width, height = 1024, 360
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.world = bpy.data.worlds.new('Overcast skylight')
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value = (.65,.71,.78,1)
    background.inputs['Strength'].default_value = .95
    bpy.ops.object.light_add(type='SUN')
    sun = bpy.context.object
    sun.rotation_euler = Vector((.55,.65,-.87)).to_track_quat('-Z','Y').to_euler()
    sun.data.energy = 2.7
    sun.data.angle = .19
    sun.data.color = (1,.87,.72)
    bpy.ops.mesh.primitive_plane_add(size=600)
    ground = bpy.data.materials.new('Dust')
    ground.diffuse_color = (.23,.19,.145,1)
    bpy.context.object.data.materials.append(ground)
    bpy.ops.object.camera_add(location=(0,-20,3.08))
    camera = bpy.context.object
    camera.rotation_euler = (Vector((0,0,1.22)) - camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 8.0
    scene.camera = camera
    materials = {}
    def material_for(item):
        key = (item.get('texture'), tuple(item['colour']), item['rough'], item['metal'], item['opacity'])
        if key in materials:
            return materials[key]
        mat = bpy.data.materials.new(item['name'] or 'Stool')
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = item['rough']
        shader.inputs['Metallic'].default_value = item['metal']
        shader.inputs['Base Color'].default_value = tuple(item['colour'])+(1,)
        shader.inputs['Alpha'].default_value = item['opacity']
        if item.get('emissive'):
            shader.inputs['Emission Color'].default_value = tuple(item['emissive'])+(1,)
            shader.inputs['Emission Strength'].default_value = item.get('emissiveIntensity', 1)
        if item.get('texture'):
            node = mat.node_tree.nodes.new('ShaderNodeTexImage')
            node.image = bpy.data.images.load(str(folder/item['texture']),check_existing=True)
            mat.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        materials[key] = mat
        return mat

    gutter, margin, header, caption = 18, 26, 82, 68
    panel_h = height + caption
    rows = (len(panels)+1)//2
    distance_y = header + rows*panel_h + (rows-1)*gutter
    page = Image.new('RGB', (2*width+gutter+2*margin, distance_y+margin+252), '#e9e5d9')
    draw = ImageDraw.Draw(page)
    def font(size, bold=False):
        try:
            return ImageFont.truetype('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf', size)
        except OSError:
            return ImageFont.load_default(size=size)
    draw.text((margin,16), 'Open Scablands', font=font(38,True), fill='#263027')
    draw.text((page.width-margin,33), 'FIGURES   /   ROUND 4     •     RELL   1.78 M', font=font(19,True),
              fill='#44513f', anchor='ra')
    for i, panel in enumerate(panels):
        if 'camera' in panel:
            view = panel['camera']
            camera.data.ortho_scale = view['width']
            camera.location = (0,-20,view['target']+20*math.tan(math.radians(view['elevation'])))
            camera.rotation_euler = (Vector((0,0,view['target']))-camera.location).to_track_quat('-Z','Y').to_euler()
        objects = []
        for item in json.loads((folder/(panel['name']+'.json')).read_text()):
            data = bpy.data.meshes.new(item['name'])
            idx = item['index']
            data.from_pydata(item['position'], [], list(zip(idx[::3],idx[1::3],idx[2::3])))
            if item['normal']:
                for poly in data.polygons:
                    poly.use_smooth = True
                data.normals_split_custom_set_from_vertices(item['normal'])
            if item['uv']:
                layer = data.uv_layers.new()
                for loop in data.loops:
                    layer.data[loop.index].uv = item['uv'][loop.vertex_index]
            data.materials.append(material_for(item))
            obj = bpy.data.objects.new(item['name'],data)
            scene.collection.objects.link(obj)
            objects.append(obj)
        filename = folder/(panel['name']+'.png')
        scene.render.filepath = str(filename)
        bpy.ops.render.render(write_still=True)
        x = margin+(i%2)*(width+gutter)
        y = header+(i//2)*(panel_h+gutter)
        draw.rectangle((x,y,x+width-1,y+32), fill='#3b463b')
        draw.text((x+14,y+4), panel['title'], font=font(18,True), fill='#faf5e5')
        page.paste(Image.open(filename).convert('RGB'),(x,y+33))
        for label in panel['labels']:
            px = x + width*(.5+label['x']/camera.data.ortho_scale)
            draw.text((px,y+height+39), label['text'], font=font(17), fill='#29332c', anchor='ma')
        if i < 3:
            # Show actual apparent size as well as the enlarged outfit studies above.
            camera.location = (0,-20,1.62)
            camera.rotation_euler = (Vector((0,0,1.62))-camera.location).to_track_quat('-Z','Y').to_euler()
            camera.data.type = 'PERSP'
            camera.data.sensor_fit = 'VERTICAL'
            camera.data.sensor_height = 24
            camera.data.lens = 12 / math.tan(math.radians(36))
            scene.render.resolution_x, scene.render.resolution_y = 1280, 720
            distant = folder/(panel['name']+'-20m.png')
            scene.render.filepath = str(distant)
            bpy.ops.render.render(write_still=True)
            bottom = distance_y+(i//2)*126
            crop = Image.open(distant).convert('RGB').crop((128,325,1152,422))
            page.paste(crop,(x,bottom+29))
            draw.text((x,bottom+3), '20 m   /   '+panel['title'].split('  /  ')[0]+
                      '   ·   72° vertical field of view, native pixels',font=font(16),fill='#29332c')
            camera.location = (0,-20,3.08)
            camera.rotation_euler = (Vector((0,0,1.22))-camera.location).to_track_quat('-Z','Y').to_euler()
            camera.data.type = 'ORTHO'
            camera.data.sensor_fit = 'AUTO'
            scene.render.resolution_x, scene.render.resolution_y = width, height
        for obj in objects:
            data = obj.data
            bpy.data.objects.remove(obj,do_unlink=True)
            bpy.data.meshes.remove(data)
    sheet.parent.mkdir(parents=True,exist_ok=True)
    for quality in (89,84,78,70):
        page.save(sheet, quality=quality, optimize=True)
        if sheet.stat().st_size <= 500000:
            return
    raise ValueError('Comparison sheet exceeds 500 kB')


if args.sheet:
    render_sheet((root/args.sheet).resolve())
else:
    with TemporaryDirectory(ignore_cleanup_errors=True) as portraits:
        build(Path(portraits))
