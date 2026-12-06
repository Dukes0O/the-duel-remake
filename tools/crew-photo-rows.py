"""Compare the photographed bind-pose silhouette with definite cloth and studio in the front photographs."""
import argparse
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PHOTOS = ROOT / 'tools/blender/references/shared'
# Front photograph, crop, centre, crown, sole, height, fingertip row, mask threshold,
# then each side's seam, armpit, bend and opening. Columns are local to the crop.
FRONTS = {
    'cinder': ('wasteland-crew-2.png', 0, 216, 111, 44, 650, 1.76, 384, 26, [[(59, 160), (64, 238), (58, 285), (38, 388)], [(163, 160), (159, 238), (163, 280), (194, 388)]]),
    'rook': ('wasteland-crew-1.png', 0, 215, 112, 62, 650, 1.83, 381, 26, [[(57, 162), (50, 254), (43, 300), (44, 376)], [(178, 164), (178, 254), (183, 301), (183, 378)]]),
    'nell': ('wasteland-crew-1.png', 539, 730, 100, 77, 650, 1.73, 386, 26, [[(61, 186), (55, 252), (50, 285), (33, 383)], [(142, 187), (142, 252), (145, 279), (162, 383)]]),
    'odessa': ('wasteland-crew-1.png', 1553, 1758, 114, 76, 650, 1.77, 381, 26, [[(73, 177), (63, 275), (56, 293), (45, 350)], [(156, 177), (165, 275), (170, 293), (185, 351)]]),
    'wren': ('wasteland-crew-2.png', 1025, 1212, 104, 70, 652, 1.65, 376, 26, [[(55, 177), (59, 267), (52, 297), (44, 361)], [(150, 176), (149, 268), (157, 297), (164, 360)]]),
    'dune': ('wasteland-crew-2.png', 539, 750, 117, 54, 652, 1.85, 382, 26, [[(63, 165), (65, 254), (61, 262), (49, 322)], [(175, 167), (177, 254), (179, 264), (194, 322)]]),
    'jax': ('wasteland-crew-1.png', 1014, 1222, 109, 68, 650, 1.86, 379, 26, [[(54, 174), (60, 257), (56, 285), (48, 337)], [(168, 172), (167, 275), (176, 304), (185, 338)]]),
    'tusk': ('wasteland-crew-2.png', 1475, 1741, 141, 37, 652, 1.94, 373, 26, [[(80, 147), (67, 250), (66, 280), (61, 324)], [(207, 146), (213, 247), (219, 279), (224, 326)]]),
    'vesper': ('vesper-front.jpg', 0, 1024, 511, 72, 1464, 1.77, 819, 30, [[(394, 319), (379, 479), (339, 531), (265, 664)], [(633, 319), (637, 479), (656, 529), (725, 664)]]),
}

def photo_rows(name):
    picture, left, right, centre, crown, sole, height, tip, threshold, arms = FRONTS[name]
    image = np.asarray(Image.open(PHOTOS / picture).convert('RGB'), dtype=float)
    studio = {'wasteland-crew-1.png': 1010, 'wasteland-crew-2.png': 535, 'vesper-front.jpg': 0}[picture]
    distance = np.linalg.norm(image[:, left:right] - np.median(image[:, studio:studio+5], axis=1)[:, None], axis=2)
    mask = np.asarray(Image.fromarray((distance > threshold).astype('uint8')*255).filter(ImageFilter.MedianFilter(3))) > 0
    band = np.zeros(mask.shape, bool)
    columns = np.arange(right-left)
    for marks in arms:
        xs, ys = np.transpose(marks)
        middle = xs[-1]
        for row in range(ys[1], tip-3):
            if row <= ys[-1]:
                middle = np.interp(row, ys, xs)
                guess = round(middle)
                air = ~mask[row, guess-8:guess+9]
                edges = np.flatnonzero(np.diff(np.r_[0, air.astype(np.int8), 0]))
                runs = list(zip(edges[::2], edges[1::2]))
                if runs:
                    a, b = min(runs, key=lambda pair: abs(sum(pair)/2-8.5))
                    middle = guess-8+(a+b-1)/2
            band[row] |= np.abs(columns-middle) <= 12
    bands = {'seam': band}
    if name == 'vesper':
        # Vesper stands with her hands away from her belt. Far below the
        # armpits the middle of that opening is entirely blue studio. Also
        # test both cloth edges visible on each complete photographic row.
        edges_band = np.zeros(mask.shape, bool)
        for row in range(min(arm[1][1] for arm in arms), tip-3):
            changes = np.flatnonzero(np.diff(np.r_[0, mask[row].astype(np.int8), 0]))
            whole = [(a,b) for a,b in zip(changes[::2],changes[1::2]) if b-a >= 8]
            trunk = next(((a,b) for a,b in whole if a <= centre < b), None)
            if not trunk:
                continue
            rims = [trunk[0], trunk[1]-1]
            rims.extend(b-1 for a,b in whole if b <= trunk[0])
            rims.extend(a for a,b in whole if a >= trunk[1])
            for column in rims:
                edges_band[row, max(0,column-12):column+13] = True
        bands['edges'] = edges_band
    cloth = np.asarray(Image.fromarray((distance > 42).astype('uint8')*255).filter(ImageFilter.MinFilter(5))) > 0
    clear = np.asarray(Image.fromarray((distance < 20).astype('uint8')*255).filter(ImageFilter.MinFilter(5))) > 0
    return {key:(area & cloth,area & clear) for key,area in bands.items()}, centre, sole, height/(sole-crown)


def compare(name, raw, include_pixels):
    bands, centre, sole, scale = photo_rows(name)
    rows, cols = bands['seam'][0].shape
    size = struct.unpack_from('<I', raw, 12)[0]
    scene = json.loads(raw[20:20+size])
    def accessor(index):
        item = scene['accessors'][index]
        view = scene['bufferViews'][item['bufferView']]
        count = {'SCALAR':1, 'VEC3':3}[item['type']]
        kind = np.dtype({5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[item['componentType']])
        offset = 28+size+view.get('byteOffset',0)+item.get('byteOffset',0)
        return np.ndarray((item['count'],count),dtype=kind,buffer=raw,offset=offset,
                          strides=(view.get('byteStride',count*kind.itemsize),kind.itemsize))
    result = {}
    for node in scene['nodes']:
        if 'mesh' not in node:
            continue
        mesh = scene['meshes'][node['mesh']]
        raster = Image.new('1',(4*cols,4*rows))
        brush = ImageDraw.Draw(raster)
        for primitive in mesh['primitives']:
            positions = accessor(primitive['attributes']['POSITION']).astype(float)
            screen = np.rint(4*np.column_stack((centre+positions[:,0]/scale, sole-positions[:,1]/scale))).astype(int)
            for face in accessor(primitive['indices']).reshape(-1,3):
                brush.polygon([tuple(p) for p in screen[face]],fill=1)
        cover = np.asarray(raster)[::4,::4]
        level = node['extras']['lod']
        assert level in ('near','far') and level not in result
        result[level] = {}
        for key, (garment, studio) in bands.items():
            missed, covered = garment & ~cover, studio & cover
            counts = {'missed':int(missed.sum()), 'covered':int(covered.sum()),
                      'garment':int(garment.sum()), 'studio':int(studio.sum())}
            if include_pixels:
                counts['missedPixels'] = np.argwhere(missed)[:,::-1].tolist()
                counts['coveredPixels'] = np.argwhere(covered)[:,::-1].tolist()
            if key == 'seam':
                result[level].update(counts)
            else:
                result[level][key] = counts
    assert set(result) == {'near','far'}
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--revision', help='Measure the released assets at this Git revision')
    parser.add_argument('--pixels', action='store_true', help='Include source-column and row pairs')
    parser.add_argument('--folder', default='crew', choices=('crew','trial'))
    parser.add_argument('--trial', choices=FRONTS, help='Measure this fighter from trial and everyone else from the selected folder')
    parser.add_argument('people', nargs='*')
    args = parser.parse_args()
    result = {}
    for name in args.people or FRONTS:
        if name not in FRONTS:
            parser.error('unknown fighter '+name)
        folder = 'trial' if name == args.trial else args.folder
        path = f'public/assets/models/wasteland/{folder}/{name}.glb'
        raw = subprocess.check_output(['git','show',f'{args.revision}:{path}'],cwd=ROOT) if args.revision else (ROOT/path).read_bytes()
        result[name] = compare(name,raw,args.pixels)
    print(json.dumps(result))
