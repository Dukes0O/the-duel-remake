// Measure exported geometry in its bind pose. No renderer or player storage.
// With no argument every body is measured. `node tools/test-people-bodies.mjs people/clinker` measures the
// files whose path holds that text and compares them with their own rows of the list below, nothing else.
import assert from 'node:assert/strict';
import {closedParts} from './people-mesh-topology.mjs';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {Vector3, Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const assets = new URL('../public/assets/', import.meta.url);
const wasteland = 'models/wasteland/';
function models(folder, prefix = '', optional = false) {
  const directory = new URL(folder, assets);
  if (optional && !existsSync(directory)) return [];
  const files = readdirSync(directory).filter(f => f.startsWith(prefix) && f.endsWith('.glb'));
  if (!optional) assert.ok(files.length, folder);
  return files.map(f => folder + f);
}
const paths = [
  ...models(wasteland + 'crew/'), ...models(wasteland + 'first-person/hands/'),
  ...['town/walkers', 'town/story-walkers', 'town/open-figures', 'scablands/open-figures-2',
    'scablands/folk'].map(id => wasteland + id + '.glb'),
  ...models(wasteland + 'people/'), ...models('heli/people/'), ...models('models/ski/', 'skier-'), 'models/lab/brian.glb',
  // PEOPLE-TRIAL bodies. The game draws none of them, and each has to pass both checks: none goes on the list below.
  ...models(wasteland + 'trial/', '', true),
];
const bodyFile = path => path.replace(wasteland,'').replace(/\.glb$/,'');
// A fighter's near and far levels are drawn separately.
const crewIds = new Set(models(wasteland + 'crew/').map(path => bodyFile(path).replace('crew/','')));
const ownArms = file => file.startsWith('first-person/hands/');
const ashBody = file => ['trial/ash-smotherer','trial/ash-thrower','trial/ash-raider'].includes(file);
const crewBody = file => ashBody(file) || file.startsWith('crew/') || (file.startsWith('trial/') && crewIds.has(file.slice(6).replace(/-[a-z0-9]+$/,'')));
const only = process.argv[2] ?? '';
const chosen = paths.filter(path => path.includes(only));
assert.ok(chosen.length, 'no body file has "'+only+'" in its path');

// Each nonzero mask entry is either source-confirmed (1) or needs evidence
// of a cut edge (2). Index only candidates and their four edge neighbours.
function decode(bytes, file, name) {
  const helper = fileURLToPath(new URL('./people-photo-mask.py', import.meta.url));
  const result = spawnSync(process.platform === 'win32' ? 'python' : 'python3', [helper,file,name],
    {input:bytes, maxBuffer:96*1024*1024});
  assert.equal(result.status,0,String(result.error || result.stderr));
  const width = result.stdout.readUInt32BE(), height = result.stdout.readUInt32BE(4);
  const mask = result.stdout.subarray(8);
  assert.equal(mask.length,width*height);
  const rows = Array.from({length:height}, () => []);
  const marked = new Uint8Array(mask.length);
  for (let i=0; i<mask.length; i++) {
    if (!mask[i]) continue;
    marked[i] = 1;
    if (mask[i] === 2) for (const n of neighbours(i,width,height)) marked[n] = 1;
  }
  for (let i=0; i<marked.length; i++) if (marked[i]) rows[Math.floor(i/width)].push(i%width);
  return {width,height,mask,rows};
}

function neighbours(i,width,height) {
  const x = i%width, y = Math.floor(i/width);
  return [y*width+(x+width-1)%width, y*width+(x+1)%width,
    ((y+height-1)%height)*width+x, ((y+1)%height)*width+x];
}

// Carry barycentric coordinates through clipping. The clipped polygon's area
// in barycentric space gives its fraction of the physical triangle, even
// when a cap maps to a single texel or a whole triangle maps to a line.
function clip(poly, axis, bound, sign) {
  const out = [];
  for (let i=0; i<poly.length; i++) {
    const a = poly[i], b = poly[(i+1)%poly.length];
    const da = sign*(a[axis]-bound), db = sign*(b[axis]-bound);
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da/(da-db);
      out.push(a.map((v,k) => v+t*(b[k]-v)));
    }
  }
  return out;
}

function fraction(poly) {
  let twice = 0;
  for (let i=0; i<poly.length; i++) {
    const a = poly[i], b = poly[(i+1)%poly.length];
    twice += a[2]*b[3]-a[3]*b[2];
  }
  return Math.abs(twice);
}

const mod = (v,n) => (v%n+n)%n;
const pointKey = p => p.toArray().map(v => Math.round(v*1e6)).join(',');
function largestPatch(surfaces) {
  // Join positive-length contacts, including across UV/material seams. A
  // repeated patch of fabric on two disconnected limbs is two measurements.
  const borders = new Map(), patches = [], footprints = new Map();
  function root(p) {
    while (p.parent !== p) { p.parent = p.parent.parent; p = p.parent; }
    return p;
  }
  function join(a,b) {
    a = root(a); b = root(b);
    if (a === b) return;
    b.parent = a;
    a.area += b.area;
    a.eligible ||= b.eligible;
  }

  for (const {mesh,image} of surfaces) {
    const {width,height,mask,rows} = image;
    const covered = footprints.get(image) || new Set();
    footprints.set(image,covered);
    const {geometry} = mesh, uv = geometry.getAttribute('uv'), index = geometry.index;
    assert.ok(uv,mesh.name+' needs texture coordinates');
    const positions = Array.from({length:uv.count}, (_,i) => worldPoint(mesh,i));
    const keys = positions.map(pointKey);
    for (let start=0; start<(index?.count ?? uv.count); start+=3) {
      const ids = [0,1,2].map(k => index ? index.getX(start+k) : start+k);
      const tri = ids.map((i,k) => [uv.getX(i)*width,uv.getY(i)*height,Number(k===1),Number(k===2)]);
      const [a,b,c] = ids.map(i => positions[i]);
      const area = new Vector3().subVectors(b,a).cross(new Vector3().subVectors(c,a)).length()*5000;
      if (!area) continue;
      const fragments = new Map();
      const ys = tri.map(p => p[1]);
      for (let y=Math.floor(Math.min(...ys)); y<=Math.floor(Math.max(...ys)); y++) {
        const candidates = rows[mod(y,height)];
        if (!candidates.length) continue;
        const strip = clip(clip(tri,1,y,1),1,y+1,-1);
        if (!strip.length) continue;
        const xs = strip.map(p => p[0]);
        const left = Math.floor(Math.min(...xs)), right = Math.floor(Math.max(...xs));
        for (let tile=Math.floor(left/width); tile<=Math.floor(right/width); tile++) {
          for (const column of candidates) {
            const x = tile*width+column;
            if (x < left) continue;
            if (x > right) break;
            const poly = clip(clip(strip,0,x,1),0,x+1,-1);
            const part = fraction(poly)*area;
            if (part <= 1e-12) continue;
            const pixel = mod(y,height)*width+column;
            covered.add(pixel);
            if (!mask[pixel]) continue;
            const patch = {area:part,eligible:mask[pixel]===1,image,pixel};
            patch.parent = patch;
            patches.push(patch);
            // Within this convex triangle, adjacent occupied texels share
            // an edge. Use unwrapped indices so repetitions stay separate.
            for (const key of [(x-1)+','+y,x+','+(y-1)]) {
              if (fragments.has(key)) join(patch,fragments.get(key));
            }
            fragments.set(x+','+y,patch);
            for (let edge=0; edge<3; edge++) {
              const next = (edge+1)%3, opp = (edge+2)%3;
              const contacts = [];
              for (const p of poly) {
                const weights = [1-p[2]-p[3],p[2],p[3]];
                if (Math.abs(weights[opp]) < 1e-9) contacts.push(weights[next]);
              }
              if (contacts.length < 2) continue;
              let lo = Math.min(...contacts), hi = Math.max(...contacts);
              if (hi-lo < 1e-9) continue;
              let from = keys[ids[edge]], to = keys[ids[next]];
              if (from > to) { [from,to] = [to,from]; [lo,hi] = [1-hi,1-lo]; }
              const key = from+'/'+to;
              if (!borders.has(key)) borders.set(key,[]);
              borders.get(key).push({lo,hi,patch});
            }
          }
        }
      }
    }
  }
  for (const contacts of borders.values()) {
    contacts.sort((a,b) => a.lo-b.lo);
    for (let i=0; i<contacts.length; i++) {
      const a = contacts[i];
      for (let j=i+1; j<contacts.length && contacts[j].lo<a.hi-1e-9; j++) join(a.patch,contacts[j].patch);
    }
  }
  // For a source-less image the patch must meet the outside of the body's
  // used UV footprint. Internal triangle edges alone do not qualify.
  let largest = 0;
  for (const patch of patches) {
    const component = root(patch), {image,pixel} = patch;
    if (!component.eligible && neighbours(pixel,image.width,image.height).some(n => !footprints.get(image).has(n))) {
      component.eligible = true;
    }
    if (component.eligible) largest = Math.max(largest,component.area);
  }
  return largest;
}

const worldPoint = (mesh, i) => mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld);
// A rigid attachment inherits its bone. On blended skin use the strongest
// influence to identify the endpoint in the report and to measure arm travel.
function mainBone(mesh, vertex) {
  if (!mesh.isSkinnedMesh) {
    for (let node = mesh.parent; node; node = node.parent) if (node.isBone) return node;
    return null;
  }
  const {skinIndex,skinWeight} = mesh.geometry.attributes;
  let slot = 0;
  for (let k=1; k<skinWeight.itemSize; k++) {
    if (skinWeight.getComponent(vertex,k) > skinWeight.getComponent(vertex,slot)) slot = k;
  }
  return skinWeight.getComponent(vertex,slot) > 0
    ? mesh.skeleton.bones[skinIndex.getComponent(vertex,slot)] : null;
}

function armMotion(id, scene, meshes, side, hands) {
  const joint = (hands ? 'wrist_' : 'upper_arm.')+side;
  const arms = new Set();
  for (const mesh of meshes) {
    const arm = mesh.skeleton?.bones.find(bone => bone.userData.name === joint);
    if (arm) arms.add(arm);
  }
  if (!arms.size) return 'no independent joint';

  const armBones = new Set(), shoulders = [], rotations = new Map();
  for (const arm of arms) {
    arm.traverse(node => { if (node.isBone) armBones.add(node); });
    if (!hands) shoulders.push(arm.getWorldPosition(new Vector3()));
    rotations.set(arm,arm.quaternion.clone());
  }
  const rest = meshes.map(mesh => Array.from({length:mesh.geometry.attributes.position.count},
    (_,i) => worldPoint(mesh,i)));
  let travel = 0, worst = null;
  try {
    for (const arm of arms) arm.rotateZ(Math.PI/3);
    scene.updateMatrixWorld(true);
    for (const [m,mesh] of meshes.entries()) {
      const points = rest[m];
      const turned = points.map((p,i) => {
        const q = worldPoint(mesh,i);
        if (armBones.has(mainBone(mesh,i))) travel = Math.max(travel,q.distanceTo(p));
        return q;
      });
      const index = mesh.geometry.index;
      const count = index?.count ?? points.length;
      for (let i=0; i<count; i+=3) {
        for (let k=0; k<3; k++) {
          const a = index ? index.getX(i+k) : i+k;
          const j = i+(k+1)%3, b = index ? index.getX(j) : j;
          // An edge crossing the boundary can pull on the body outside it.
          if (shoulders.some(p => p.distanceToSquared(points[a]) <= .08**2 &&
              p.distanceToSquared(points[b]) <= .08**2)) continue;
          const before = points[a].distanceTo(points[b]);
          const after = turned[a].distanceTo(turned[b]);
          // Same collapsed-edge treatment as the crew action check.
          const ratio = before > 1e-10 ? after/before : after > 1e-10 ? Infinity : 1;
          if (!worst || ratio > worst.ratio) worst = {a,b,mesh,points,before,after,ratio};
        }
      }
    }
  } finally {
    for (const [arm,rotation] of rotations) arm.quaternion.copy(rotation);
    scene.updateMatrixWorld(true);
  }
  const mm = metres => (1000*metres).toFixed(3);
  let edge = 'no edge outside the shoulder band';
  if (worst) {
    const {mesh,points,a,b,before,after,ratio} = worst;
    const endpoint = i => {
      const bone = mainBone(mesh,i);
      const xyz = points[i].toArray().map(mm).join(', ');
      return '#'+i+' '+(bone?.userData.name ?? bone?.name ?? 'rigid')+' ('+xyz+' mm)';
    };
    edge = mesh.name+' '+endpoint(a)+' to '+endpoint(b)+', '+mm(before)+' to '+mm(after)+' mm, '+ratio.toFixed(4)+'x';
  }
  console.log(id,side,'worst edge:',edge,'arm travel',mm(travel),'mm');
  if (travel < .01) return 'arm travel below 10 mm';
  return worst && worst.ratio > 1.6 ? worst.ratio.toFixed(4)+'x edge stretch' : '';
}

async function measure(path) {
  const bytes = readFileSync(new URL(path, assets));
  const loader = new GLTFLoader();
  loader.register(() => ({name:'NODE_COLOR_IMAGE', loadTexture: () => Promise.resolve(new Texture())}));
  const {scene, parser} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset+bytes.length), '');
  scene.updateMatrixWorld(true);
  const json = parser.json, cache = new Map(), groups = new Map();
  const file = bodyFile(path);
  if (ashBody(file)) {
    const vesper = readFileSync(new URL(wasteland+'crew/vesper.glb',assets));
    assert.ok(bytes.length <= vesper.length, file+' exceeds Vesper’s '+vesper.length+' bytes');
    const levels = new Set();
    scene.traverse(mesh => {
      if (!mesh.isMesh) return;
      const lod = mesh.userData.lod;
      assert.ok(lod === 'near' || lod === 'far', mesh.name+' needs its own detail level');
      assert.ok(mesh.isSkinnedMesh && !levels.has(lod) && !Array.isArray(mesh.material), lod+' needs one skinned draw');
      levels.add(lod);
      assert.ok(mesh.geometry.index.count/3 <= (lod === 'near' ? 6500 : 1740), lod+' triangle budget');
      assert.deepEqual(closedParts(mesh.geometry), {parts:3,openEdges:0}, lod+' needs three closed surfaces');
    });
    assert.deepEqual([...levels].sort(), ['far','near']);
  }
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
      const fault = armMotion(id, scene, meshes, side, ownArms(file));
      if (fault) faults.push(side+' '+fault);
    }
    // 'no-joint' is a fixed pose with no arm joint at all; 'arm' is a jointed body whose arm drags other parts along.
    if (faults.length) {
      const fixed = faults.length === 2 && faults.every(fault => fault.endsWith('no independent joint'));
      record(id, fixed ? 'no-joint' : 'arm', faults.join(', '));
    }
    const levels = new Map();
    for (const mesh of meshes) {
      const material = json.materials[parser.associations.get(mesh.material).materials];
      const texture = material.pbrMetallicRoughness?.baseColorTexture;
      if (!texture) continue;
      assert.equal(texture.texCoord ?? 0,0);
      const source = json.textures[texture.index].source;
      if (!cache.has(source)) {
        const view = await parser.getDependency('bufferView', json.images[source].bufferView);
        cache.set(source,decode(Buffer.from(view),file,json.images[source].name));
      }
      // Near and far geometry are alternate representations of the same
      // body. Only surfaces drawn together can contribute to one patch.
      const level = crewBody(file) ? mesh.name : 'body';
      if (!levels.has(level)) levels.set(level,[]);
      levels.get(level).push({mesh,image:cache.get(source)});
    }
    const largest = Math.max(0,...Array.from(levels.values(),largestPatch));
    console.log(id, 'largest patch', largest.toFixed(5), 'cm²');
    if (largest >= 4) record(id,'backdrop',largest.toFixed(5)+' cm²');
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
town/open-figures/tin-child backdrop
town/open-figures/tin-cook backdrop
town/story-walkers/dace backdrop
town/story-walkers/walker-a backdrop
town/story-walkers/walker-b backdrop
town/story-walkers/walker-f backdrop
town/story-walkers/walker-kid-a backdrop
town/walkers/walker-a no-joint backdrop
town/walkers/walker-b no-joint backdrop
town/walkers/walker-c no-joint backdrop
town/walkers/walker-d no-joint backdrop
town/walkers/walker-e no-joint backdrop
town/walkers/walker-f no-joint backdrop
town/walkers/walker-g no-joint backdrop
town/walkers/walker-guard no-joint backdrop
town/walkers/walker-h no-joint
town/walkers/walker-kid-a no-joint backdrop
town/walkers/walker-kid-b no-joint backdrop
town/walkers/walker-trader no-joint
town/walkers/walker-vane no-joint backdrop
`.trim().split('\n').flatMap(row => {
  const [body, ...checks] = row.split(' ');
  return checks.map(check => body+' '+check);
}).filter(row => !only || chosen.some(path => (row.split(' ')[0]+'/').startsWith(bodyFile(path)+'/')));
for (const path of chosen) await measure(path);
console.log(bodyCount+' bodies, '+actual.length+' body/check failures measured');
assert.deepEqual(actual.sort(),expected.sort(), 'new failure or repaired body still in the list');
