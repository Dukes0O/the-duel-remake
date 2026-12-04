"""Compose the card's full-cast comparison from the posed game meshes.

python tools/art/story-people-body-sheet.py .evidence/story-people-body-fix
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

parser = argparse.ArgumentParser()
parser.add_argument('folder', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
folder = args.folder.resolve()
output = root / 'docs/board/looks/story-people/body-fix-round-1.jpg'
cast = list(json.loads((folder / 'after/measurements.json').read_text()))
town = root / 'tools/blender/references/town'
resample = Image.Resampling.LANCZOS
background, ink, muted = '#e6e1d7', '#262725', '#55574f'
font = lambda size: ImageFont.truetype('arial.ttf', size)

donors = dict(zip(['rell','dace','wim',*[f'walker-{n}' for n in range(1,9)]],
                 ['walker-d','story-dace','walker-kid-a','walker-a','walker-b','walker-c',
                  'walker-vane','walker-e','walker-f','walker-g','walker-h']))
donors.update({'dot':'walker-b','odessa':'walker-g','moss':'walker-vane',
               'tin-cook':'walker-b','tin-porter':'walker-e','tin-child':'walker-kid-a',
               'marigold':'walker-b','finch':'story-dace','grower-1':'walker-vane',
               'grower-2':'walker-h','grower-3':'walker-e','hetty':'walker-e',
               'bern':'walker-h','sump':'walker-g','road-rat-lamp':'walker-vane',
               'road-rat-lookout':'walker-c'})

def photograph(name):
    if name in ('auntie-solder','clinker','dot'):
        source = 'dot-mulligan' if name == 'dot' else name
        return Image.open(root / 'tools/blender/references/night-1' / (source+'-front.jpg')).convert('RGB')
    if name in donors:
        return Image.open(town / (donors[name]+'-front.jpg')).convert('RGB')
    sheet = 2 if name == 'cinder' else 1
    photo = Image.open(root / f'tools/blender/references/shared/wasteland-crew-{sheet}.png').convert('RGB')
    return photo.crop((1014,60,1222,650) if name == 'jax' else (0,40,214,650))

width, cell, row = 2400, 600, 188
canvas = Image.new('RGB',(width,640+((len(cast)+3)//4)*row),background)
draw = ImageDraw.Draw(canvas)
draw.text((18,12),'STORY PEOPLE | BODY REPAIR',font=font(32),fill=ink)
draw.text((18,53),'Actual game poses, rendered in Blender. Every triplet: front / side / back. Original photographs at left.',
          font=font(20),fill=muted)

def paste(image, box):
    x,y,w,h = box
    image = ImageOps.contain(image,(w,h),resample)
    canvas.paste(image,(x+(w-image.width)//2,y+(h-image.height)//2))

draw.text((18,90),'CINDER | SOURCE',font=font(21),fill=ink)
draw.text((340,90),'BEFORE',font=font(21),fill=ink)
draw.text((1370,90),'AFTER',font=font(21),fill=ink)
paste(photograph('cinder'),(18,120,300,490))
for stage,x in [('before',340),('after',1370)]:
    paste(Image.open(folder/stage/'cinder.jpg'),(x,120,1010,490))

for n,name in enumerate(cast):
    x,y = (n%4)*cell,640+(n//4)*row
    draw.line((x+12,y-7,x+cell-12,y-7),fill='#a7a69e',width=1)
    draw.text((x+12,y),name.upper(),font=font(16),fill=ink)
    draw.text((x+78,y+24),'BEFORE',font=font(13),fill=muted)
    draw.text((x+336,y+24),'AFTER',font=font(13),fill=muted)
    paste(photograph(name),(x+10,y+30,58,150))
    for stage,dx in [('before',76),('after',336)]:
        paste(Image.open(folder/stage/(name+'.jpg')),(x+dx,y+43,252,135))

output.parent.mkdir(parents=True,exist_ok=True)
for quality in (88,82,76,70,64,58,52,46):
    canvas.save(output,quality=quality,optimize=True,progressive=True)
    if output.stat().st_size<=500_000:
        print(f'{output.name}: {output.stat().st_size} bytes, JPEG quality {quality}')
        break
else:
    raise SystemExit('The full-cast sheet exceeds 500 KB')
