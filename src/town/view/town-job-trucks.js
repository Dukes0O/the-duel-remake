// TOWN-JOBS-2-LOOK: the two trucks of the town's road fights, drawn from the town's own trucks (trucks-1.glb). The rules
// still drive them as the Titan and the rally car (src/world/jobs/town-jobs.js names `renderCar`); these are their looks
// (`vehicleLook`), switched on with `wasteland-town`.
// - 'town-fuel-bowser': the town's water tanker as a slow fuel bowser. The drum is painted a faded oxide red; a hose reel,
//   a pump box, jerrycans, an extinguisher and hazard plates stand on the deck. The drum is the tanker's 5,600 litres, so the
//   2,000 litres she carries leave it far from full.
// - 'rats-flatbed': the town's flatbed as the Road Rats keep it: a plate welded over the windscreen with a slot to see
//   through, a ram of scrap pipe on the front, the model's own roped load of salvage, tyres and a drum chained on the tail,
//   and tally marks painted on the doors.
// Models face -z in the file and +z in the game. Coordinates below are metres in the game's frame, front +z and the
// driver's left +x, before the model is stood on its tyres.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {scrapBuilder} from '../../world/scablands-yard-look.js';
import {haulWearMaterial} from '../../vehicles/view/haul-load-look.js';

const SOURCE = '/assets/models/wasteland/town/trucks-1.glb';
export const TOWN_JOB_TRUCKS = Object.freeze({
  'town-fuel-bowser':Object.freeze({node:'water-tanker', seed:9101}),
  'rats-flatbed':Object.freeze({node:'supply-truck', seed:9203}),
});
export const isTownJobTruck = id => Object.hasOwn(TOWN_JOB_TRUCKS, id);
const modelName = object => object.userData?.name ?? object.name;
const ALONG_X = new THREE.Vector3(1, 0, 0);

// Read only the one truck's nodes, meshes and photographs from the town's shared truck file.
const nodeOnly = node => url => {
  const loader = new GLTFLoader();
  loader.register(parser => ({name:`town-job-truck-${node}`, beforeRoot() {
    const nodes = parser.json.nodes, wanted = nodes.findIndex(item => item.name === node);
    if (wanted < 0) throw Error(`The town truck file has no ${node}.`);
    for (const scene of parser.json.scenes) for (const index of scene.nodes) {
      const root = nodes[index];
      if (root.children?.includes(wanted)) root.children = [wanted];
    }
    return Promise.resolve();
  }}));
  return loader.loadAsync(url);
};

export async function loadTownJobTruck(id, {loadAsset = null} = {}) {
  const row = TOWN_JOB_TRUCKS[id];
  if (!row) throw Error(`Unknown town job truck ${id}.`);
  const gltf = await (loadAsset ?? nodeOnly(row.node))(SOURCE);
  let source = gltf.scene.getObjectByName(row.node);
  if (!source) gltf.scene.traverse(object => { if (!source && modelName(object) === row.node) source = object; });
  if (!source) throw Error(`The town truck file has no ${row.node}.`);
  // Shared by every truck made from it: the renderer's clean-up leaves them alone.
  source.traverse(object => {
    if (object.geometry) object.geometry.userData.sharedAsset = true;
    for (const material of [].concat(object.material ?? [])) {
      material.userData.sharedAsset = true;
      for (const value of Object.values(material)) if (value?.isTexture) value.userData.sharedAsset = true;
    }
  });
  return () => createTruck(id, row, source);
}

// The tanker's drum photograph, painted over: oxide red where the galvanising was, kept dark in the rust runs and seams,
// with the bare steel showing through where the paint has worn thin on the high spots.
function paintedDrum(source) {
  const material = source.clone();
  material.userData.sharedAsset = false;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float lum = dot(c, vec3(.3, .59, .11));
        float rusty = smoothstep(.02, .09, c.r - c.b);
        // Oxide red primer faded by the sun: dull brown-red, chalky where the photograph is brightest, never back to white.
        vec3 paintColour = mix(vec3(.17, .068, .048), vec3(.1), .22) * (.55 + .8 * lum);
        float worn = smoothstep(.55, .8, lum);
        vec3 painted = mix(paintColour, vec3(.3, .22, .18) * (.6 + .5 * lum), worn * .35);
        diffuseColor.rgb = mix(painted, c * vec3(.55, .36, .27), rusty * .5);
      }`);
  };
  material.customProgramCacheKey = () => 'town-fuel-bowser-drum-3';
  return material;
}

// ---- The fittings, drawn in code with the town's scrap builder. ----
const C = Object.freeze({steel:0x4b4741, darkSteel:0x2f2c29, rust:0x6a3a22, rubber:0x1e1c1a, hose:0x232120, brass:0x7d6a3e,
  can:0x4f5232, canRed:0x6b2a1e, extinguisher:0x7a2219, hazard:0x9a3a1a, white:0xb9b2a0, plate:0x514b43, pipe:0x5a5048, paintWhite:0xc7c0ae,
  tyre:0x22201e, drum:0x4a5a5e, oilDrum:0x4e2a1d, chain:0x3a3734, timber:0x5d4c3a});

function jerrycan(f, x, y, z, hex, lean = 0) {
  // A 20-litre can, 470 by 340 by 165 mm, with its three-handle top and the X pressed into its side.
  f.box(.165, .47, .34, x, y + .235, z, hex, {lean});
  for (const dz of [-.09, 0, .09]) f.box(.03, .05, .025, x, y + .5, z + dz, hex);
  f.box(.17, .012, .3, x, y + .47, z, C.darkSteel);
  f.strut([x + .085, y + .06, z - .15], [x + .085, y + .41, z + .15], .012, C.darkSteel);
  f.strut([x + .085, y + .06, z + .15], [x + .085, y + .41, z - .15], .012, C.darkSteel);
}
function hoseReel(f, parts, x, y, z) {
  // A reel 0.55 m across on an A-frame, 25 m of black hose wound on it, the nozzle hung on a hook.
  for (const side of [-1, 1]) {
    f.strut([x + side * .2, y, z - .28], [x + side * .2, y + .38, z], .05, C.steel);
    f.strut([x + side * .2, y, z + .28], [x + side * .2, y + .38, z], .05, C.steel);
    f.add(new THREE.CylinderGeometry(.28, .28, .025, 14).rotateZ(Math.PI / 2).translate(x + side * .17, y + .38, z), C.rust);
  }
  f.add(new THREE.CylinderGeometry(.1, .1, .36, 10).rotateZ(Math.PI / 2).translate(x, y + .38, z), C.darkSteel);
  for (let turn = 0; turn < 5; turn++) f.add(new THREE.TorusGeometry(.17 + (turn % 2) * .035, .03, 6, 16).rotateY(Math.PI / 2).translate(x - .13 + turn * .065, y + .38, z), C.hose);
  f.strut([x, y + .38 - .2, z - .05], [x - .05, y + .05, z - .45], .05, C.hose);
  f.strut([x - .05, y + .05, z - .45], [x - .05, y + .02, z - .7], .04, C.brass);
}
function hazardPlate(f, x, y, z, turnY) {
  // A diamond plate: a white border round an orange-red field, as the old fuel trucks carried them.
  const outer = new THREE.PlaneGeometry(.42, .42).rotateZ(Math.PI / 4).rotateY(turnY).translate(x, y, z);
  const inner = new THREE.PlaneGeometry(.36, .36).rotateZ(Math.PI / 4).translate(0, 0, .004).rotateY(turnY).translate(x, y, z);
  f.add(outer, C.white); f.add(inner, C.hazard);
}

function bowserFittings(f, parts) {
  const deck = 1.28;
  // Jerrycans in a rack on the left of the deck, beside the drum; one is a red one.
  f.box(.06, .5, 1.3, 1.08, deck + .25, -1.2, C.darkSteel);
  for (let n = 0; n < 4; n++) jerrycan(f, .9, deck, -1.7 + n * .36, n === 2 ? C.canRed : C.can, n === 1 ? .04 : 0);
  // The hose reel and the pump box on the deck behind, left and right.
  hoseReel(f, parts, .92, deck, -2.75);
  f.box(.44, .5, .6, -.92, deck + .25, -2.7, C.steel);
  f.box(.46, .04, .62, -.92, deck + .52, -2.7, C.darkSteel);
  f.add(new THREE.CylinderGeometry(.09, .09, .14, 10).rotateX(Math.PI / 2).translate(-.92, deck + .32, -2.36), C.brass);
  f.strut([-.92, deck + .32, -2.3], [-.92, deck + .45, -2.18], .025, C.darkSteel);
  // A pipe from the drum's bottom to the pump.
  f.strut([-.35, deck + .35, -2.4], [-.75, deck + .3, -2.5], .07, C.pipe);
  // An extinguisher strapped behind the cab, on the right.
  f.add(new THREE.CylinderGeometry(.08, .08, .55, 10).translate(-.98, deck + .3, 1.0), C.extinguisher);
  f.box(.18, .04, .04, -.98, deck + .2, 1.0, C.darkSteel); f.box(.18, .04, .04, -.98, deck + .45, 1.0, C.darkSteel);
  // Hazard plates on the drum's back and both its sides.
  hazardPlate(f, 0, 1.9, -3.5, Math.PI);
  hazardPlate(f, .63, 1.75, -2.3, Math.PI / 2);
  hazardPlate(f, -.63, 1.75, -2.3, -Math.PI / 2);
  // Grab rail and a ladder up to the filler.
  f.strut([.66, deck + .05, -1.35], [.66, 2.5, -1.35], .03, C.steel);
  for (let n = 1; n < 5; n++) f.strut([.66, deck + n * .25, -1.35], [.66, deck + n * .25, -1.15], .025, C.steel);
}

function ratsFittings(f) {
  // The windscreen: a plate welded over it, leaning back as the glass does, with a slot to see through. The glass runs from
  // 2.05 m up at its foot to 2.52 m at its head, leaning back 0.7 m in every metre of height (measured on the town's flatbed).
  const lean = -Math.atan(.7), proud = .045, glassZ = y => 1.66 - (y - 2.1) * .7 + proud, slant = 1 / Math.cos(lean);
  const plate = (bottom, top, width, x = 0, hex = C.plate) => f.box(width, (top - bottom) * slant, .025, x, (bottom + top) / 2, glassZ((bottom + top) / 2), hex, {lean});
  plate(2.04, 2.25, 1.74); plate(2.33, 2.53, 1.7);
  for (const x of [-.82, -.3, .3, .82]) plate(2.24, 2.34, x === -.82 || x === .82 ? .14 : .09, x);
  for (const x of [-.78, -.22, .3, .8]) f.box(.05, .05, .04, x, 2.06, glassZ(2.06) + .02, C.rust);
  f.box(1.6, .03, .03, 0, 2.29, glassZ(2.29) + .02, C.rust);
  // The ram: two uprights and three cross pipes of scrap, bolted to the bumper and braced back under the wings.
  for (const x of [-.75, .75]) {
    f.strut([x, .35, 3.42], [x, 1.25, 3.36], .1, C.pipe);
    f.strut([x, .55, 3.38], [x * 1.1, .7, 2.7], .07, C.darkSteel);
  }
  for (const y of [.45, .8, 1.15]) f.strut([-1.05, y, 3.44], [1.05, y, 3.4], .085, y === .8 ? C.rust : C.pipe);
  for (const x of [-.4, 0, .4]) f.strut([x, .4, 3.48], [x + .05, 1.2, 3.44], .05, C.darkSteel);
  // On the tail: two tyres flat, one on the other, a drum, and the chain that holds them.
  for (const [n, y] of [[0, 1.52], [1, 1.77]]) f.add(new THREE.TorusGeometry(.36, .13, 6, 14).rotateX(Math.PI / 2).translate(.45 - n * .05, y + .13, -2.55), C.tyre);
  f.add(new THREE.CylinderGeometry(.29, .29, .87, 12).translate(-.55, 1.52 + .435, -2.6), C.oilDrum);
  f.add(new THREE.CylinderGeometry(.03, .03, .03, 6).translate(-.45, 1.52 + .885, -2.52), C.darkSteel);
  for (const y of [1.7, 2.1]) f.add(new THREE.TorusGeometry(.295, .012, 4, 14).rotateX(Math.PI / 2).translate(-.55, y, -2.6), C.darkSteel);
  f.strut([.9, 1.52, -2.2], [-.2, 2.05, -2.5], .025, C.chain); f.strut([-.2, 2.05, -2.5], [-.9, 1.52, -2.9], .025, C.chain);
  // Tally marks in white paint on both doors, four and a stroke through, twice. The doors stand 1.28 m out from the middle.
  for (const side of [-1, 1]) for (let group = 0; group < 2; group++) {
    const x = side * 1.29, z0 = .7 + group * .3, y = 1.62;
    for (let n = 0; n < 4; n++) f.box(.006, .22, .025, x, y, z0 + n * .055, C.paintWhite);
    f.box(.006, .028, .27, x, y, z0 + .08, C.paintWhite, {lean:.6});
  }
}

// The town's truck photographs as a job truck wears them: the white where the photograph caught the sky or the backdrop
// goes to the grey of road dirt, and underneath is dark with grease and dust.
function grimed(source) {
  const material = source.clone();
  material.userData.sharedAsset = false;
  if (/glow|lens/i.test(material.name ?? '')) return material;
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vJobTruckUp;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvJobTruckUp = mat3(modelMatrix) * objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vJobTruckUp;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float glare = smoothstep(.4, .66, min(c.r, min(c.g, c.b)));
        c = mix(c, vec3(.3, .27, .23), glare * .85);
        c *= mix(1.0, .2, smoothstep(-.25, -.65, normalize(vJobTruckUp).y));
        diffuseColor.rgb = c;
      }`);
  };
  material.customProgramCacheKey = () => 'town-job-truck-grime-1';
  return material;
}

function createTruck(id, row, source) {
  const body = source.clone(true);
  body.position.set(0, 0, 0); body.rotation.set(0, Math.PI, 0); body.scale.set(1, 1, 1);
  const root = new THREE.Group(), turned = new THREE.Group();
  root.name = id; root.add(turned); turned.add(body);
  const spins = [], painted = new Map(), swaps = new Map();
  body.traverse(object => {
    const name = modelName(object);
    if (name.includes(':spin-')) spins.push({object, base:object.quaternion.clone(), front:name.includes('front'), left:name.includes('left')});
    if (!object.isMesh) return;
    object.castShadow = true; object.receiveShadow = true;
    // The bowser's drum takes its own painted copy of the photographs it shares with the cab. The drum has two photographs,
    // so its named node is a group of two meshes.
    if (id === 'town-fuel-bowser' && (name === 'water-tanker:tank-drum' || modelName(object.parent ?? {}) === 'water-tanker:tank-drum')) {
      const list = [].concat(object.material).map(material => { if (!painted.has(material)) painted.set(material, paintedDrum(material)); return painted.get(material); });
      object.material = Array.isArray(object.material) ? list : list[0];
    } else {
      const list = [].concat(object.material).map(material => { if (!swaps.has(material)) swaps.set(material, grimed(material)); return swaps.get(material); });
      object.material = Array.isArray(object.material) ? list : list[0];
    }
  });
  // Stood on its tyres: the lowest point of the wheels is y = 0.
  root.updateMatrixWorld(true);
  const tyres = new THREE.Box3();
  for (const spin of spins) tyres.expandByObject(spin.object);
  turned.position.y = -tyres.min.y;
  root.updateMatrixWorld(true);
  const wheelBox = new THREE.Box3(), centre = new THREE.Vector3();
  const contacts = spins.map(spin => {
    wheelBox.makeEmpty().expandByObject(spin.object);
    wheelBox.getCenter(centre);
    return {x:centre.x, z:centre.z, radius:(wheelBox.max.y - wheelBox.min.y) / 2, front:spin.front, left:spin.left};
  });
  // The fittings, in the game's frame, on the same footing as the truck.
  const builder = scrapBuilder(), f = builder.frame(0, 0, 0, 0);
  if (id === 'town-fuel-bowser') bowserFittings(f, builder.parts); else ratsFittings(f);
  const merged = mergeGeometries(builder.parts, false);
  builder.parts.forEach(part => part.dispose());
  merged.translate(0, turned.position.y, 0);
  const fittingsMaterial = haulWearMaterial('wreck', row.seed);
  const fittings = new THREE.Mesh(merged, fittingsMaterial);
  fittings.name = `${id} fittings`; fittings.castShadow = true; fittings.receiveShadow = true;
  root.add(fittings);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
  const paint = [...swaps.values()][0] ?? fittingsMaterial;
  Object.assign(root.userData, {vehicleKey:id, size:{width:size.x, height:size.y, length:size.z}, wheels:[], wheelPivots:[], brakeLights:[],
    boostFlames:[], damageMeshes:[], paint, originalColor:paint.color.clone(),
    damageSpace:{scale:[size.x / 2.1, size.y / 1.5, size.z / 4.8], offset:[0, 0, 0]}});
  // A scripted job's truck has no suspension: it rests on its front axle and its rear axles where the ground is, and its
  // wheels roll with the distance it goes.
  const front = contacts.filter(wheel => wheel.front), rear = contacts.filter(wheel => !wheel.front);
  const middle = list => list.reduce((sum, wheel) => sum + wheel.z, 0) / Math.max(1, list.length);
  const frontZ = middle(front), rearZ = middle(rear), track = Math.max(...contacts.map(wheel => Math.abs(wheel.x)));
  const radius = contacts[0]?.radius ?? .54, turn = new THREE.Quaternion();
  let lastX, lastZ, roll = 0;
  root.userData.updateWorldRide = groundAt => {
    if (!groundAt) return;
    const {x, z} = root.position, yaw = root.rotation.y, sin = Math.sin(yaw), cos = Math.cos(yaw);
    const at = (lx, lz) => groundAt(x + sin * lz + cos * lx, z + cos * lz - sin * lx);
    if (!root.userData.scablandsFeet?.blocked) {
      const fl = at(track, frontZ), fr = at(-track, frontZ), rl = at(track, rearZ), rr = at(-track, rearZ);
      const pitch = -Math.atan2((fl + fr) / 2 - (rl + rr) / 2, frontZ - rearZ), sideRoll = Math.atan2((fl + rl) / 2 - (fr + rr) / 2, 2 * track);
      root.rotation.x = pitch; root.rotation.z = sideRoll;
      root.position.y = (fl + fr + rl + rr) / 4 + .004;
    } else { root.rotation.x = 0; root.rotation.z = 0; }
    if (lastX !== undefined) {
      const travel = (x - lastX) * sin + (z - lastZ) * cos;
      if (Math.abs(travel) < 5) roll -= travel / radius;
    }
    lastX = x; lastZ = z;
    turn.setFromAxisAngle(ALONG_X, roll);
    for (const spin of spins) spin.object.quaternion.copy(turn).multiply(spin.base);
  };
  root.updateMatrixWorld(true);
  return root;
}
