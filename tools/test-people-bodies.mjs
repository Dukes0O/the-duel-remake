// Measure exported geometry in its bind pose. No renderer or player storage.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {Line3, Vector3, Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const assets = new URL('../public/assets/', import.meta.url);
const wasteland = 'models/wasteland/';
function models(folder, prefix = '') {
  const files = readdirSync(new URL(folder, assets)).filter(f => f.startsWith(prefix) && f.endsWith('.glb'));
  assert.ok(files.length, folder);
  return files.map(f => folder + f);
}
const paths = [
  ...models(wasteland + 'crew/'), ...models(wasteland + 'first-person/hands/'),
  ...['town/walkers', 'town/story-walkers', 'town/open-figures', 'scablands/open-figures-2',
    'scablands/folk', 'night-1/clinker'].map(id => wasteland + id + '.glb'),
  ...models('heli/people/'), ...models('models/ski/', 'skier-'), 'models/lab/brian.glb',
];

// Pillow (also used by the asset recipes) only decodes the embedded JPEG/PNG.
// glTF's origin for texture coordinates is the upper left of the image.
function decode(bytes, reference) {
  const script = `from PIL import Image
import io, sys, struct
im = Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA")
if len(sys.argv) > 1:
    original = Image.open(sys.argv[1]).convert("RGB")
    assert original.size == im.size
    from PIL import ImageChops
    # Both the source at this UV and the shipped pixel must retain the pale
    # studio colour. Edge bleeding can legitimately replace sky with cloth.
    sky = original.getpixel((8, 8))
    delta = ImageChops.difference(original, Image.new("RGB", im.size, sky))
    channels = delta.split()
    distance = ImageChops.lighter(ImageChops.lighter(*channels[:2]), channels[2])
    im.putalpha(distance.point(lambda d: 255 if d < 36 else 0))
sys.stdout.buffer.write(struct.pack(">II", *im.size) + im.tobytes())`;
  const result = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', script, ...(reference ? [reference] : [])],
    {input: bytes, maxBuffer: 96 * 1024 * 1024});
  assert.equal(result.status, 0, String(result.error || result.stderr));
  const width = result.stdout.readUInt32BE(), height = result.stdout.readUInt32BE(4);
  const pixels = result.stdout.subarray(8);
  // The original Clinker studio is RGB 218/218/220 at the front sky seed.
  // Allow shade and JPEG error. A locally uniform pale neutral patch excludes
  // isolated shine and high-contrast edges. Cache a mask for shared materials.
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) {
    const k = i*4, r = pixels[k], g = pixels[k+1], b = pixels[k+2];
    if (pixels[k+3] < 128 || Math.min(r,g,b) < 195 || Math.max(r,g,b)-Math.min(r,g,b) > 14) continue;
    mask[i] = Boolean(reference) || [-1,1,-width,width].every(d =>
      Math.abs(r-pixels[k+4*d]) <= 12 && Math.abs(g-pixels[k+4*d+1]) <= 12 &&
      Math.abs(b-pixels[k+4*d+2]) <= 12) ? 1 : 0;
  }
  return {width, height, mask};
}

// Scan texel centres inside each UV triangle, plus its corners for subpixel
// triangles. Modulo addresses the repeat-wrapped coordinates in these GLBs.
function backdrop(mesh, image) {
  const {width, height, mask} = image;
  const uv = mesh.geometry.getAttribute('uv'), indices = mesh.geometry.index;
  assert.ok(uv, mesh.name + ' needs texture coordinates');
  const wraps = (v, size) => ((v % size) + size) % size;
  const pale = (x,y) => mask[wraps(y,height)*width + wraps(x,width)];
  const total = indices?.count ?? uv.count;
  for (let i = 0; i < total; i += 3) {
    const points = [0,1,2].map(n => {
      const j = indices ? indices.getX(i+n) : i+n;
      return [uv.getX(j)*width, uv.getY(j)*height];
    });
    if (points.some(([x,y]) => pale(Math.floor(x), Math.floor(y)))) return true;
    const ys = points.map(p => p[1]);
    for (let y = Math.ceil(Math.min(...ys)-.5); y+.5 < Math.max(...ys); y++) {
      const xs = [];
      for (let e = 0; e < 3; e++) {
        const [x1,y1] = points[e], [x2,y2] = points[(e+1)%3];
        if ((y1 > y+.5) !== (y2 > y+.5)) xs.push(x1 + (x2-x1)*(y+.5-y1)/(y2-y1));
      }
      for (let x = Math.ceil(Math.min(...xs)-.5); x+.5 <= Math.max(...xs); x++) {
        if (pale(x,y)) return true;
      }
    }
  }
  return false;
}

const worldPoint = (mesh, i) => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
const position = bone => bone.getWorldPosition(new Vector3());
function armMotion(scene, meshes, side, hands) {
  const skin = meshes.find(mesh => mesh.isSkinnedMesh);
  if (!skin) return 'no independent joint';
  const bone = name => skin.skeleton.bones.find(b => b.userData.name === name);
  const arm = bone(hands ? 'wrist_'+side : 'upper_arm.'+side);
  if (!arm) return 'missing ' + side + ' joint';
  const other = bone(hands ? 'wrist_'+(side === 'L' ? 'R' : 'L') : 'pelvis');
  const shoulder = position(arm), centre = position(other);
  const midX = hands ? (shoulder.x + centre.x)/2 : centre.x;
  const direction = Math.sign(shoulder.x - midX);
  const wrist = hands ? shoulder : position(bone('hand.'+side));
  const neck = hands ? null : position(bone('neck'));
  // Define protected regions from rest-space landmarks, independently of the
  // skin weights being tested: opposite side, central trunk, head and legs.
  const halfWidth = Math.abs(shoulder.x-midX);
  const rest = meshes.map(mesh => Array.from({length: mesh.geometry.attributes.position.count},
    (_,i) => worldPoint(mesh,i)));
  // The first-person bind pose holds a long tool: both wrists are on the
  // right of the camera, but the left sleeve approaches from the left.
  function sleeve(wrist, side) {
    const sign = side === 'R' ? 1 : -1;
    const elbow = new Vector3(sign*.35,-.43,side === 'R' ? -.27 : -.39);
    return new Line3(elbow,wrist);
  }
  const ownSleeve = hands && sleeve(shoulder,side);
  const otherSleeve = hands && sleeve(centre,side === 'L' ? 'R' : 'L');
  const distance = (line,p) => line.closestPointToPoint(p,true,new Vector3()).distanceToSquared(p);
  const saved = arm.quaternion.clone();
  arm.rotateZ(Math.PI/3);
  scene.updateMatrixWorld(true);

  let drift = 0, travel = 0, protectedCount = 0;
  meshes.forEach((mesh,m) => rest[m].forEach((p,i) => {
    const delta = worldPoint(mesh,i).distanceTo(p);
    const lateral = (p.x-midX)*direction;
    const protectedPoint = hands ? distance(otherSleeve,p) < distance(ownSleeve,p) :
      lateral < .7*halfWidth || p.y > neck.y || p.y < wrist.y-.25;
    if (protectedPoint) {
      drift = Math.max(drift,delta);
      protectedCount++;
    } else travel = Math.max(travel,delta);
  }));
  arm.quaternion.copy(saved);
  scene.updateMatrixWorld(true);
  assert.ok(protectedCount, 'empty protected region');
  if (travel < .01) return 'arm travel below 10 mm';
  return drift > .005 ? (drift*1000).toFixed(1)+' mm drift' : '';
}

async function measure(path) {
  const bytes = readFileSync(new URL(path, assets));
  const loader = new GLTFLoader();
  loader.register(() => ({name:'NODE_COLOR_IMAGE', loadTexture: () => Promise.resolve(new Texture())}));
  const {scene, parser} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset+bytes.length), '');
  scene.updateMatrixWorld(true);
  const json = parser.json, cache = new Map(), groups = new Map();
  const file = path.replace(wasteland,'').replace(/\.glb$/,'');
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const lineage = [];
    for (let n = mesh; n; n = n.parent) {
      if (n.userData.name) lineage.push(n.userData.name);
    }
    let variant;
    if (file.endsWith('/folk')) variant = lineage.find(n => n.endsWith(' root'))?.replace(/ root$/,'');
    if (file.endsWith('/walkers')) variant = lineage.find(n => /^walker-[\w-]+$/.test(n));
    if (/story-walkers|open-figures/.test(file)) {
      const name = lineage.find(n => n.startsWith('skin-') || /_wear_|_carry|_cook_|_weld_|_scrub_|_haul-/.test(n));
      if (!name || /_carry|_cook_|_weld_|_scrub_|_haul-/.test(name)) return; // carried implements
      variant = name.replace(/^skin-/,'').split('_')[0];
    }
    if (file.endsWith('/walkers') || file.endsWith('/folk')) assert.ok(variant, mesh.name);
    const id = variant ? file+'/'+variant : file;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(mesh);
  });
  assert.ok(groups.size, path);
  for (const [id, meshes] of groups) {
    const faults = [];
    for (const side of ['L','R']) {
      const fault = armMotion(scene, meshes, side, file.includes('/hands/'));
      if (fault) faults.push(side+' '+fault);
    }
    // 'no-joint' is a fixed pose with no arm joint at all; 'arm' is a jointed body whose arm drags other parts along.
    if (faults.length) record(id, faults.every(fault => /no independent joint|missing/.test(fault)) ? 'no-joint' : 'arm', faults.join(', '));
    for (const mesh of meshes) {
      const material = json.materials[parser.associations.get(mesh.material).materials];
      const texture = material.pbrMetallicRoughness?.baseColorTexture;
      if (!texture) continue;
      assert.equal(texture.texCoord ?? 0,0);
      const source = json.textures[texture.index].source;
      if (!cache.has(source)) {
        const view = await parser.getDependency('bufferView', json.images[source].bufferView);
        const folder = file === 'night-1/clinker' ? 'night-1' : file === 'town/walkers' ? 'town' : null;
        const reference = folder && fileURLToPath(new URL(
          './blender/references/'+folder+'/'+json.images[source].name+'.jpg', import.meta.url));
        cache.set(source,decode(Buffer.from(view),reference));
      }
      if (backdrop(mesh,cache.get(source))) {
        record(id,'backdrop',json.images[source].name);
        break;
      }
    }
    bodyCount++;
  }
}

const actual = [];
let bodyCount = 0;
function record(id, check, detail) {
  actual.push(id+' '+check);
  console.log(id, check, detail);
}
// Delete a check as soon as its body passes. New failures require a repair.
// Whether a fixed pose ('no-joint') needs a joint is decided body by body at PEOPLE-REBUILD.
const expected = `
crew/cinder arm backdrop
crew/dune arm
crew/jax arm backdrop
crew/nell arm
crew/odessa arm backdrop
crew/rook arm
crew/tusk arm backdrop
crew/vesper arm
crew/wren arm backdrop
heli/people/driver-lying no-joint
heli/people/driver-standing no-joint
heli/people/hiker-sitting no-joint
heli/people/hiker-standing no-joint
heli/people/hiker-walking no-joint
heli/people/paramedic-1-walking no-joint
heli/people/paramedic-2-walking no-joint
heli/people/rescuer-casualty-hanging no-joint
heli/people/rescuer-hanging no-joint
heli/people/skier-sitting no-joint
heli/people/skier-standing no-joint
models/lab/brian no-joint
models/ski/skier-air no-joint
models/ski/skier-crouch no-joint
models/ski/skier-lean-left no-joint
models/ski/skier-lean-right no-joint
models/ski/skier-stand no-joint
models/ski/skier-tuck no-joint
models/ski/skier-tumble no-joint
night-1/clinker arm backdrop
scablands/folk/ash-man-raider-1 arm
scablands/folk/ash-man-raider-2 arm
scablands/folk/auntie-solder arm
scablands/folk/moss arm
scablands/folk/tin-town-resident-1 arm
scablands/folk/tin-town-resident-2 arm
scablands/folk/tin-town-resident-3 arm
scablands/open-figures-2/bern arm
scablands/open-figures-2/finch arm
scablands/open-figures-2/grower-1 arm
scablands/open-figures-2/grower-2 arm
scablands/open-figures-2/grower-3 arm
scablands/open-figures-2/hetty arm backdrop
scablands/open-figures-2/marigold arm backdrop
scablands/open-figures-2/road-rat-lamp arm
scablands/open-figures-2/road-rat-lookout arm
scablands/open-figures-2/sump arm
town/open-figures/moss arm
town/open-figures/odessa arm
town/open-figures/tin-child arm backdrop
town/open-figures/tin-cook arm
town/open-figures/tin-porter arm
town/story-walkers/dace arm backdrop
town/story-walkers/rell arm
town/story-walkers/walker-a arm backdrop
town/story-walkers/walker-b arm
town/story-walkers/walker-c arm
town/story-walkers/walker-e arm
town/story-walkers/walker-f arm
town/story-walkers/walker-g arm
town/story-walkers/walker-h arm
town/story-walkers/walker-kid-a arm backdrop
town/story-walkers/walker-vane arm
town/walkers/walker-a no-joint backdrop
town/walkers/walker-b no-joint backdrop
town/walkers/walker-c no-joint backdrop
town/walkers/walker-d no-joint backdrop
town/walkers/walker-e no-joint backdrop
town/walkers/walker-f no-joint backdrop
town/walkers/walker-g no-joint backdrop
town/walkers/walker-guard no-joint backdrop
town/walkers/walker-h no-joint backdrop
town/walkers/walker-kid-a no-joint backdrop
town/walkers/walker-kid-b no-joint backdrop
town/walkers/walker-trader no-joint backdrop
town/walkers/walker-vane no-joint backdrop
`.trim().split('\n').flatMap(row => {
  const [body, ...checks] = row.split(' ');
  return checks.map(check => body+' '+check);
});
for (const path of paths) await measure(path);
console.log(bodyCount+' bodies, '+actual.length+' body/check failures measured');
assert.deepEqual(actual.sort(),expected.sort(), 'new failure or repaired body still in the list');
