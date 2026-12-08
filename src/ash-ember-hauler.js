import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {scrapBuilder} from './world/scablands-yard-look.js';
import {bikeSurface} from './trail-bike.js';
import {fitAshFirepot} from './ash-firepot.js';
import {prepareVehicleDamage} from './vehicles.js';
import {prepareVehicleGrounding} from './vehicle-grounding.js';

// ASH-VEHICLES, the ember hauler. The body is the town's photographed flatbed
// (trucks-1.glb, "supply-truck"; TOWN-VEHICLES lists it as the Flatbed). The
// Ash Men cut its cab off at the wings (BELT), bonnet and all, since the town's
// flatbed has its whole cab again (TOWN-FLATBED-CAB). They cut it down further:
// the doors and the rear tandem axle are gone, the bed is shortened, and a
// riveted ember cage rides on it. Coordinates are metres in the game's frame,
// front +Z and the driver's left +X, before the model is grounded and centred.
export const HAULER_SOURCE = Object.freeze({url: '/assets/models/wasteland/town/trucks-1.glb', node: 'supply-truck'});
const CUT = Object.freeze({firewall: 1.60, cabBack: .36, sill: 1.02, tail: -2.05});
const DECK = 1.52, BELT = 1.73;
// The driver sits on the left. The rim is where the fitted gloves meet it.
const RIM = Object.freeze([.50, 1.96, 1.16]);

const defaultLoad = url => {
  const loader = new GLTFLoader();
  // Read only the flatbed's own nodes, meshes and photographs from the town's
  // shared truck file; the fire truck, tanker and tow rig are never decoded.
  loader.register(parser => ({name: 'ash-hauler-flatbed-only', beforeRoot() {
    const nodes = parser.json.nodes, wanted = nodes.findIndex(node => node.name === HAULER_SOURCE.node);
    if (wanted < 0) throw Error('The town truck file has no flatbed.');
    for (const scene of parser.json.scenes) for (const index of scene.nodes) {
      const root = nodes[index];
      if (root.children?.includes(wanted)) root.children = [wanted];
    }
    return Promise.resolve();
  }}));
  return loader.loadAsync(url);
};

export async function loadAshEmberHauler({loadAsset = defaultLoad} = {}) {
  const gltf = await loadAsset(HAULER_SOURCE.url);
  const source = gltf.scene.getObjectByName(HAULER_SOURCE.node);
  if (!source) throw Error('The town truck file has no flatbed.');
  const template = prepareHauler(source);
  return () => createHauler(template);
}

// --- The photographed body: turned to face +Z, cut, and batched by material.

function wheelOf(node) {
  for (let n = node; n; n = n.parent) {
    const match = n.name.match(/spin-(front|rear-1|rear-2)-(left|right)/);
    if (match) return {axle: match[1], side: match[2], node: n};
  }
  return null;
}

// Split each triangle of a non-indexed geometry where it crosses a plane, so a
// later cut follows the plane instead of the carve's large triangles.
function splitAt(geometry, axis, value) {
  const names = Object.keys(geometry.attributes), sources = names.map(n => geometry.attributes[n]);
  const out = names.map(() => []), position = geometry.attributes.position, d = [0, 0, 0];
  const emit = (i, j = i, s = 0) => sources.forEach((a, k) => {
    for (let c = 0; c < a.itemSize; c++) out[k].push(a.getComponent(i, c) * (1 - s) + a.getComponent(j, c) * s);
  });
  for (let t = 0; t < position.count; t += 3) {
    for (let k = 0; k < 3; k++) d[k] = position.getComponent(t + k, axis) - value;
    if ((d[0] >= 0 && d[1] >= 0 && d[2] >= 0) || (d[0] <= 0 && d[1] <= 0 && d[2] <= 0)) { emit(t); emit(t + 1); emit(t + 2); continue; }
    for (const sign of [1, -1]) {
      const polygon = [];
      for (let k = 0; k < 3; k++) {
        const a = d[k] * sign, b = d[(k + 1) % 3] * sign;
        if (a >= 0) polygon.push([t + k]);
        if ((a > 0 && b < 0) || (a < 0 && b > 0)) polygon.push([t + k, t + (k + 1) % 3, a / (a - b)]);
      }
      for (let k = 1; k + 1 < polygon.length; k++) { emit(...polygon[0]); emit(...polygon[k]); emit(...polygon[k + 1]); }
    }
  }
  const result = new THREE.BufferGeometry();
  names.forEach((n, k) => result.setAttribute(n, new THREE.Float32BufferAttribute(out[k], sources[k].itemSize)));
  geometry.dispose();
  return result;
}

function keepWhere(geometry, keep) {
  const names = Object.keys(geometry.attributes), sources = names.map(n => geometry.attributes[n]);
  const out = names.map(() => []), p = geometry.attributes.position;
  for (let t = 0; t < p.count; t += 3) {
    const x = (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3, y = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3;
    const z = (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3;
    if (!keep(x, y, z)) continue;
    for (let v = t; v < t + 3; v++) sources.forEach((a, k) => { for (let c = 0; c < a.itemSize; c++) out[k].push(a.getComponent(v, c)); });
  }
  const result = new THREE.BufferGeometry();
  names.forEach((n, k) => result.setAttribute(n, new THREE.Float32BufferAttribute(out[k], sources[k].itemSize)));
  geometry.dispose();
  return result;
}

// Inside the cut-down cab above the sill, everything ahead of the cab's back above the wings, and behind the shortened bed.
const removed = (x, y, z) => z < CUT.tail || z > CUT.cabBack && (y > BELT || z < CUT.firewall && y > CUT.sill);

function prepareHauler(source) {
  source.updateMatrixWorld(true);
  const turn = new THREE.Matrix4().makeRotationY(Math.PI), inverse = new THREE.Matrix4().copy(source.matrixWorld).invert();
  const batches = new Map(), wheels = new Map(), centre = new THREE.Vector3();
  source.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (let n = mesh; n && n !== source; n = n.parent) if (/load/.test(n.name)) return; // the town's sacks and crates
    const wheel = wheelOf(mesh);
    if (wheel?.axle === 'rear-2') return;
    let geometry = mesh.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)).applyMatrix4(turn);
    for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    if (!geometry.attributes.uv) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 2), 2));
    if (geometry.index) { const flat = geometry.toNonIndexed(); geometry.dispose(); geometry = flat; }
    let index = -1;
    if (wheel) {
      index = (wheel.axle === 'front' ? 0 : 2) + (wheel.side === 'right' ? 1 : 0);
      wheel.node.getWorldPosition(centre).applyMatrix4(inverse).applyMatrix4(turn);
      wheels.set(index, centre.clone());
      geometry.translate(-centre.x, -centre.y, -centre.z);
    } else {
      for (const [axis, value] of [[2, CUT.tail], [2, CUT.cabBack], [2, CUT.firewall], [1, CUT.sill], [1, BELT]]) geometry = splitAt(geometry, axis, value);
      geometry = keepWhere(geometry, (x, y, z) => !removed(x, y, z));
    }
    const material = mesh.material, key = `${material.name}:${index}`;
    if (!batches.has(key)) batches.set(key, {material, wheel: index, geometries: []});
    batches.get(key).geometries.push(geometry);
  });
  if (wheels.size !== 4) throw Error('The flatbed is missing a wheel.');
  const parts = [...batches.values()].map(batch => {
    const geometry = mergeGeometries(batch.geometries);
    batch.geometries.forEach(g => g.dispose());
    geometry.userData.sharedAsset = true;
    for (const value of Object.values(batch.material)) if (value?.isTexture) value.userData.sharedAsset = true;
    return {material: batch.material, wheel: batch.wheel, geometry};
  });
  const box = new THREE.Box3();
  for (const part of parts) if (part.wheel < 0) { part.geometry.computeBoundingBox(); box.union(part.geometry.boundingBox); }
  // Ground the tyres and centre the length; the body stays on its centre line.
  const radius = Math.max(...parts.filter(p => p.wheel >= 0).map(p => { p.geometry.computeBoundingBox(); return -p.geometry.boundingBox.min.y; }));
  const lowest = Math.min(...[...wheels.values()].map(w => w.y)) - radius;
  const offset = new THREE.Vector3(0, -lowest, -(box.min.z + box.max.z) / 2);
  return {parts, wheels: [0, 1, 2, 3].map(i => wheels.get(i)), offset, radius,
    size: {width: box.max.x - box.min.x, length: box.max.z - box.min.z}};
}

// Soot is matte. A plain rough surface still mirrors a little sky, and on
// near-black steel that sheen reads as dark olive plastic: in the Bellows job's
// noon the code-drawn cage and rails, with their full sheen, read khaki (sunlit
// pixels 51, 46, 37) beside the photographed body's 11, 12, 12 (ASH-VEHICLES-FIXES).
export const SOOT_SHEEN = .25;
const MATTE_SOOT = `#include <lights_fragment_end>
        reflectedLight.directSpecular *= ${SOOT_SHEEN.toFixed(2)};
        reflectedLight.indirectSpecular *= ${SOOT_SHEEN.toFixed(2)};`;
// Soot has a blue cast. The noon sun is warm (linear 1, .72, .41) and the sky
// warm too, so neutral black steel in sun reads yellow-dark, which the eye calls
// olive (the photographed body 37, 32, 23 with the old faint cast .93, .97, 1.12).
// This cast takes about half the sun's warmth back out: lit soot reads a warm
// grey-black, and at dawn and by the coals it is still black.
export const SOOT_CAST = Object.freeze([.8, .95, 1.35]);
const CAST = `vec3(${SOOT_CAST.map(v => v.toFixed(2)).join(', ')})`;

// The town's olive photographs read as soot-black steel. Their pale road grime
// becomes ash, thickest low on the body where the road throws it.
function sootPhoto(material, wheel) {
  const result = material.clone();
  result.userData.sharedAsset = false;
  result.roughness = 1; result.metalness = 0;
  result.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 haulerPoint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nhaulerPoint = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 haulerPoint;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // The town's photographs are light (linear .10 to .50, the bonnet near
        // the top). In the game's daylight the code-drawn soot (.012) reads as
        // dark as the ash ground, so the photographed steel is pressed into a
        // narrow band round it (.006 to .02): panels, dents and rivets still
        // show, but the whole truck is black. Soot has a blue cast (SOOT_CAST);
        // without it the warm sun, sky and ground turn black steel olive. Only
        // the lightest, muddiest texels turn to ash, and almost only low down.
        float photoLight = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
        vec3 soot = ${CAST} * (.006 + .031 * min(photoLight, .45));
        float grime = smoothstep(.30, .55, photoLight);
        float low = 1.0 - smoothstep(.40, 1.10, haulerPoint.y);
        float dust = clamp(grime * (.08 + .7 * low), 0.0, .7);
        vec3 sooted = mix(soot, vec3(.05, .048, .044) * (.8 + .6 * photoLight), dust);
        float studio = smoothstep(.42, .55, photoLight);
        // Below the running boards the carve shows the floor between the wheels.
        ${wheel ? '' : 'studio = max(studio, (1.0 - smoothstep(.56, .68, haulerPoint.y)) * smoothstep(.17, .3, photoLight));'}
        diffuseColor.rgb = mix(sooted, ${CAST} * .012, studio);`)
      .replace('#include <lights_fragment_end>', MATTE_SOOT);
  };
  result.customProgramCacheKey = () => 'ash-hauler-soot-photo-9' + (wheel ? '-wheel' : '');
  return result;
}

// --- The Ash Men's own pieces, drawn in code with the scout's finish.

const SOOT = 0x1d1c1b, SOOT_DEEP = 0x141312, SOOT_EDGE = 0x2a2826, ASH = 0x77736b, ASH_PALE = 0x8f8a80;
// Old bellows hide, dark with soot and grease: under the warm sky a redder
// brown reads as new tan leather.
const LEATHER = 0x2f2620, LEATHER_PATCH = 0x41342a, THREAD = 0x857c70;
// Heat tints on dark steel: a straw-bronze edge, then purple, then blue
// nearest the fire. They stay dark; this is oxide on soot, not paint.
const HEAT = [0x1c1b1a, 0x3a3124, 0x33283a, 0x232a3b].map(hex => new THREE.Color(hex));
const heat = t => {
  const at = THREE.MathUtils.clamp(t, 0, 1) * (HEAT.length - 1), i = Math.min(HEAT.length - 2, Math.floor(at));
  return new THREE.Color().lerpColors(HEAT[i], HEAT[i + 1], at - i);
};

function tinted(geometry, colourAt) {
  const piece = geometry.index ? geometry.toNonIndexed() : geometry;
  if (piece !== geometry) geometry.dispose();
  const p = piece.attributes.position, colours = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.set(colourAt(p.getX(i), p.getY(i), p.getZ(i))); colours.set([c.r, c.g, c.b], i * 3); }
  piece.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const uv = piece.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .52, .62);
  piece.setAttribute('uv', uv);
  if (!piece.attributes.normal) piece.computeVertexNormals();
  return piece;
}

function tube(a, b, radius, sides = 6) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), along = to.clone().sub(from);
  return new THREE.CylinderGeometry(radius, radius, along.length(), sides, 1, true)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()))
    .translate(...from.add(to).multiplyScalar(.5).toArray());
}

// Hash for small fixed variations, so every hauler is drawn the same.
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

function drawCab(f, parts) {
  const {firewall, cabBack, sill} = CUT;
  // Floor, sills and the two walls that close the cut body.
  f.box(2.24, .04, firewall - cabBack, 0, sill - .02, (firewall + cabBack) / 2, SOOT_DEEP);
  for (const side of [-1, 1]) {
    f.box(.09, .07, firewall - cabBack + .02, side * 1.13, sill + .015, (firewall + cabBack) / 2, SOOT_EDGE);
    f.strut([side * 1.09, sill + .052, cabBack + .04], [side * 1.09, sill + .052, firewall - .04], .018, ASH); // ash along the sill
  }
  f.box(2.3, BELT - sill + .03, .05, 0, (BELT + sill) / 2, firewall, SOOT);
  f.box(2.42, .05, .1, 0, BELT + .02, firewall - .01, SOOT_EDGE); // the cowl's lip
  f.box(2.4, BELT - sill + .05, .05, 0, (BELT + sill) / 2 + .01, cabBack, SOOT);
  f.box(2.44, .05, .09, 0, BELT + .04, cabBack, SOOT_EDGE);
  // Rivet rows on the back wall, with ash caught along their line.
  for (let n = 0; n < 15; n++) for (const y of [sill + .09, BELT - .05]) f.box(.026, .026, .02, -1.1 + n * .157, y, cabBack + .03 * Math.sign(.5), SOOT_EDGE);
  f.strut([-1.15, sill + .07, cabBack + .035], [1.15, sill + .07, cabBack + .035], .012, ASH_PALE);
  // Dash and two dead gauges.
  f.box(2.16, .26, .07, 0, BELT - .16, firewall - .06, SOOT_DEEP);
  for (const x of [.36, .64]) f.add(new THREE.CylinderGeometry(.045, .045, .02, 12).rotateX(Math.PI / 2).translate(x, BELT - .13, firewall - .1), 0x2b2a27);
  // Steering column and a three-spoke rim, wrapped in leather where it is held.
  // The column runs down and forward from the rim through the dash; the rim
  // faces the driver, its top edge leaning away from him.
  const [rx, ry, rz] = RIM, tilt = .52, column = .5;
  parts.push(tinted(tube([rx, ry, rz], [rx, ry - column * Math.sin(tilt), rz + column * Math.cos(tilt)], .024, 7), () => SOOT_EDGE));
  const ring = new THREE.TorusGeometry(.2, .019, 7, 26).rotateX(tilt).translate(rx, ry, rz);
  parts.push(tinted(ring, (x, y) => Math.abs(y - ry) < .07 ? LEATHER : SOOT_DEEP));
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + k * Math.PI * 2 / 3, local = new THREE.Vector3(Math.cos(a) * .19, Math.sin(a) * .19, 0)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
    parts.push(tinted(tube([rx, ry, rz], [rx + local.x, ry + local.y, rz + local.z], .011, 5), () => SOOT));
  }
  // The gear lever stands through the floor beside the driver's right knee.
  parts.push(tinted(tube([.06, sill, 1.28], [.02, sill + .62, 1.06], .013, 5), () => SOOT));
  f.add(new THREE.SphereGeometry(.035, 8, 6).translate(.02, sill + .63, 1.06), LEATHER);
  // A bench in stitched bellows leather, mended with odd patches.
  const seatTop = 1.42, seatFront = 1.0, seatBack = .56;
  const cushion = new RoundedBoxGeometry(1.86, .16, seatFront - seatBack, 3, .05).translate(0, seatTop - .08, (seatFront + seatBack) / 2);
  parts.push(tinted(cushion, (x) => Math.abs(x - .55) < .22 ? LEATHER_PATCH : LEATHER));
  const back = new RoundedBoxGeometry(1.86, .6, .15, 3, .05).rotateX(-.16).translate(0, seatTop + .26, seatBack - .02);
  parts.push(tinted(back, (x, y) => (x < -.3 && x > -.75 && y > seatTop + .2) ? LEATHER_PATCH : LEATHER));
  f.box(1.8, seatTop - .16 - sill, .5, 0, (seatTop - .16 + sill) / 2, (seatFront + seatBack) / 2 - .02, SOOT_DEEP); // the box under it
  for (let n = 0; n < 24; n++) {
    const x = -.88 + n * .0765;
    f.strut([x, seatTop + .004, seatFront - .015], [x + .02, seatTop + .004, seatFront - .03], .004, THREAD);
    f.strut([x, seatTop + .55, seatBack - .1], [x + .02, seatTop + .53, seatBack - .095], .004, THREAD);
  }
  for (let n = 0; n < 8; n++) { // the patch's hem on the driver's half
    const z = seatBack + .05 + n * .05;
    f.strut([.33, seatTop + .004, z], [.33, seatTop + .004, z + .025], .004, THREAD);
    f.strut([.77, seatTop + .004, z], [.77, seatTop + .004, z + .025], .004, THREAD);
  }
  // A windscreen frame with no glass, and a roll hoop behind the bench,
  // joined by two rails: the roof was cut away with the doors.
  const top = 2.34;
  for (const side of [-1, 1]) {
    f.strut([side * 1.08, BELT + .03, firewall - .02], [side * 1.03, top, firewall - .2], .07, SOOT);
    f.strut([side * 1.06, sill, cabBack + .08], [side * 1.02, top - .04, cabBack + .14], .07, SOOT);
    parts.push(tinted(tube([side * 1.03, top, firewall - .2], [side * 1.02, top - .04, cabBack + .14], .03, 7), () => SOOT_EDGE));
    // Ash settles on the top of each pillar's foot.
    f.strut([side * 1.08, BELT + .07, firewall - .03], [side * 1.075, BELT + .2, firewall - .05], .03, ASH);
  }
  f.box(2.12, .07, .08, 0, top, firewall - .2, SOOT);
  f.box(2.08, .06, .07, 0, BELT + .1, firewall - .04, SOOT_EDGE); // lower frame rail
  parts.push(tinted(tube([-1.02, top - .04, cabBack + .14], [1.02, top - .04, cabBack + .14], .035, 7), () => SOOT_EDGE));
}

function drawBed(f, parts) {
  const {tail, cabBack} = CUT;
  // Tailboard over the cut end: plate, stake pockets, a bumper beam and two dead lamps.
  f.box(2.7, DECK - .62, .06, 0, (DECK + .62) / 2, tail - .01, SOOT);
  f.box(2.76, .06, .1, 0, DECK + .02, tail, SOOT_EDGE);
  f.box(2.7, .05, .08, 0, 1.06, tail - .04, SOOT_EDGE);
  for (const x of [-1.25, -.62, 0, .62, 1.25]) f.box(.09, DECK - .62, .05, x, (DECK + .62) / 2, tail - .05, SOOT_EDGE);
  f.box(2.2, .14, .16, 0, .66, tail - .02, SOOT_DEEP);
  for (const side of [-1, 1]) {
    f.add(new THREE.CylinderGeometry(.06, .06, .05, 10).rotateX(Math.PI / 2).translate(side * .93, .9, tail - .07), 0x2a1d18);
    for (let n = 0; n < 8; n++) f.box(.024, .024, .02, side * .31, .72 + n * .1, tail - .085, SOOT);
  }
  f.strut([-1.34, DECK + .055, tail + .01], [1.34, DECK + .055, tail + .01], .02, ASH_PALE);
  f.strut([-1.34, 1.09, tail - .085], [1.34, 1.09, tail - .085], .012, ASH);
  // The cage is a fire basket: a deep riveted tray with draught holes, heavy
  // round bars above it and an open top. The steel nearest the coals is heat-blued.
  const x0 = 1.0, z0 = tail + .16, z1 = cabBack - .2, tray = .42, trayTop = DECK + tray, cageTop = DECK + .86;
  const midZ = (z0 + z1) / 2, lenZ = z1 - z0;
  const trayTint = (x, y) => heat(smoothstep(DECK + .05, trayTop, y));
  for (const side of [-1, 1]) {
    parts.push(tinted(new THREE.BoxGeometry(.04, tray, lenZ + .04).translate(side * x0, DECK + tray / 2, midZ), trayTint));
    parts.push(tinted(new THREE.BoxGeometry(2 * x0 + .04, tray, .04).translate(0, DECK + tray / 2, side < 0 ? z0 : z1), trayTint));
  }
  const rivet = (x, y, z) => parts.push(tinted(new THREE.BoxGeometry(.03, .03, .03).translate(x, y, z), () => SOOT_EDGE));
  for (const y of [DECK + .05, trayTop - .05]) {
    for (let n = 0; n <= 14; n++) for (const side of [-1, 1]) rivet(side * (x0 + .025), y, z0 + .06 + n * (lenZ - .12) / 14);
    for (let n = 0; n <= 12; n++) for (const z of [z0 - .025, z1 + .025]) rivet(-x0 + .08 + n * (2 * x0 - .16) / 12, y, z);
  }
  // Draught holes along the tray's middle; they glow at night (vents, below).
  const vents = [];
  for (let n = 0; n < 7; n++) for (const side of [-1, 1]) vents.push([side * (x0 + .022), DECK + .2, z0 + .2 + n * (lenZ - .4) / 6, side, 0]);
  for (let n = 0; n < 6; n++) for (const z of [z0, z1]) vents.push([-x0 + .25 + n * (2 * x0 - .5) / 5, z === z1 ? DECK + .31 : DECK + .2, z + (z === z1 ? .022 : -.022), 0, z === z1 ? 1 : -1]);
  for (const [x, y, z, sx, sz] of vents)
    f.add(new THREE.CylinderGeometry(.034, .034, .012, 10).rotateX(Math.PI / 2).rotateY(sx ? Math.PI / 2 : 0).translate(x, y, z), 0x0b0a0a);
  // Corner posts of angle iron, the top rim and a riveted strap round the middle.
  for (const sx of [-1, 1]) for (const z of [z0, z1]) {
    const sz = z === z0 ? -1 : 1;
    f.box(.08, cageTop - DECK + .02, .014, sx * (x0 - .03), (cageTop + DECK) / 2, z + sz * .03, SOOT);
    f.box(.014, cageTop - DECK + .02, .08, sx * (x0 + .03), (cageTop + DECK) / 2, z - sz * .01, SOOT);
  }
  for (const [y, hex, h] of [[cageTop, SOOT, .06], [trayTop + .24, SOOT_EDGE, .05], [trayTop + .015, SOOT_EDGE, .04]]) {
    for (const side of [-1, 1]) {
      f.box(.07, h, lenZ + .1, side * (x0 + .01), y, midZ, hex);
      f.box(2 * x0 + .1, h, .07, 0, y, side < 0 ? z0 : z1, hex);
    }
  }
  for (let n = 0; n <= 10; n++) for (const side of [-1, 1]) rivet(side * (x0 + .05), trayTop + .24, z0 + .1 + n * (lenZ - .2) / 10);
  // Round bars, blued low where the fire reaches them, soot-black above.
  const barTint = (x, y) => heat((1 - smoothstep(trayTop, cageTop - .1, y)) * .8);
  const bars = [];
  for (let n = 1; n < 14; n++) for (const side of [-1, 1]) bars.push([side * x0, z0 + n * lenZ / 14]);
  for (let n = 1; n < 13; n++) for (const z of [z0, z1]) bars.push([-x0 + n * 2 * x0 / 13, z]);
  for (const [x, z] of bars) parts.push(tinted(tube([x, trayTop, z], [x, cageTop - .02, z], .018, 6), barTint));
  // Ash lies along the top rim and drifts in the tray's corners.
  for (const side of [-1, 1]) {
    f.strut([side * (x0 + .01), cageTop + .034, z0], [side * (x0 + .01), cageTop + .034, z1], .016, ASH_PALE);
    f.strut([-x0, cageTop + .034, side < 0 ? z0 : z1], [x0, cageTop + .034, side < 0 ? z0 : z1], .016, ASH);
    f.strut([side * (x0 + .045), trayTop + .045, z0], [side * (x0 + .045), trayTop + .045, z1], .014, ASH);
  }
  // A cover of stitched bellows leather, rolled and strapped along the left rim.
  const roll = new THREE.CylinderGeometry(.075, .075, lenZ - .3, 10).scale(1, 1, .72).rotateX(Math.PI / 2).translate(x0 - .06, cageTop + .085, midZ);
  parts.push(tinted(roll, (x, y, z) => Math.abs(z - midZ + .3) < .25 ? LEATHER_PATCH : LEATHER));
  for (const z of [z0 + .3, midZ, z1 - .3]) f.box(.17, .135, .04, x0 - .06, cageTop + .085, z, 0x2a2622);
  for (let n = 0; n < 24; n++) f.strut([x0 - .06, cageTop + .14, z0 + .2 + n * (lenZ - .4) / 24], [x0 - .04, cageTop + .136, z0 + .22 + n * (lenZ - .4) / 24], .004, THREAD);
  // Two chain lashings each side hold the basket to the bed.
  for (const z of [z0 + .3, z1 - .3]) for (const side of [-1, 1])
    f.strut([side * 1.3, DECK - .05, z], [side * (x0 + .02), trayTop + .2, z], .022, 0x3a3631);
  // The coals by day: a heap of dark lumps rising above the tray into the bars,
  // with grey ash on the cooler crust.
  const peak = .64, rx = x0 - .05, rz = lenZ / 2 - .06;
  const heap = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), hp = heap.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), lump = Math.sin(29 * x + 9 * z) * Math.cos(21 * z - 7 * x) + .5 * Math.sin(53 * z + 17 * x);
    hp.setXYZ(i, x * rx, .1 + Math.pow(y, .8) * (peak - .1) * (1 + .07 * lump), z * rz);
  }
  heap.translate(0, DECK, midZ);
  heap.computeVertexNormals();
  const crust = (x, y, z) => new THREE.Color(0x151413).lerp(new THREE.Color(ASH), smoothstep(DECK + .42, DECK + .6, y) * hash(Math.round(x * 7), Math.round(z * 7)) * .6);
  parts.push(tinted(heap, crust));
  for (let n = 0; n < 80; n++) {
    const a = hash(n, 1) * Math.PI * 2, r = Math.sqrt(hash(n, 2)) * .92, x = Math.cos(a) * r * rx, z = Math.sin(a) * r * rz;
    const y = DECK + .1 + Math.pow(Math.max(0, 1 - r * r), .4) * (peak - .1), size = .05 + hash(n, 3) * .07;
    const lump = new THREE.DodecahedronGeometry(size, 0).rotateX(hash(n, 4) * 3).rotateY(hash(n, 5) * 3).scale(1, .7, 1).translate(x, y, midZ + z);
    parts.push(tinted(lump, () => hash(n, 6) < .18 ? 0x4a4741 : hash(n, 6) < .6 ? 0x1b1a19 : 0x111010));
  }
  return {position: [0, DECK + .1, midZ], radiusX: rx, radiusZ: rz, height: peak - .1, vents};
}

const smoothstep = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b);

function drawMarks(f) {
  // Ash in the seams of the photographed body: along the wing tops, the bonnet
  // sides, the bed rails and the chassis, where it settles on a working truck.
  for (const side of [-1, 1]) {
    f.strut([side * 1.17, BELT - .01, 1.66], [side * 1.18, BELT - .01, 3.0], .02, ASH);
    f.strut([side * 1.33, DECK + .005, CUT.tail + .05], [side * 1.33, DECK + .005, CUT.cabBack - .03], .02, ASH_PALE);
    f.strut([side * 1.345, 1.12, CUT.tail + .1], [side * 1.345, 1.12, CUT.cabBack - .05], .012, ASH);
    // A stitched leather patch riveted over a hole in each bonnet side.
    f.skin([[side * 1.215, 1.48, 2.05], [side * 1.215, 1.48, 2.42], [side * 1.21, 1.24, 2.4], [side * 1.21, 1.25, 2.06]], LEATHER_PATCH);
    for (let n = 0; n < 7; n++) {
      f.strut([side * 1.22, 1.47, 2.08 + n * .05], [side * 1.22, 1.455, 2.1 + n * .05], .004, THREAD);
      f.strut([side * 1.22, 1.26, 2.08 + n * .05], [side * 1.22, 1.275, 2.1 + n * .05], .004, THREAD);
    }
  }
}

function createHauler(template) {
  const root = new THREE.Group(), data = root.userData, o = template.offset;
  root.name = 'ash-ember-hauler';
  const materials = new Map(), damageMeshes = [], pivots = [], spins = [];
  for (const [index, centre] of template.wheels.entries()) {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.copy(centre).add(o);
    pivot.userData.restPosition = pivot.position.clone();
    pivot.userData.front = index < 2;
    pivot.add(spin); root.add(pivot);
    pivots.push(pivot); spins.push(spin);
  }
  for (const part of template.parts) {
    const key = part.material.uuid + (part.wheel < 0 ? ':body' : ':wheel');
    if (!materials.has(key)) materials.set(key, sootPhoto(part.material, part.wheel >= 0));
    const geometry = part.geometry.clone();
    geometry.userData.sharedAsset = false;
    if (part.wheel < 0) geometry.translate(o.x, o.y, o.z);
    const mesh = new THREE.Mesh(geometry, materials.get(key));
    mesh.castShadow = mesh.receiveShadow = true;
    if (part.wheel >= 0) spins[part.wheel].add(mesh);
    else { root.add(mesh); damageMeshes.push({mesh, rest: geometry.attributes.position.array.slice()}); }
  }
  // Code-drawn parts share one batch with the scout's worn steel finish.
  const builder = scrapBuilder(), f = builder.frame(0, 0, 0, 0);
  drawCab(f, builder.parts);
  const coals = drawBed(f, builder.parts);
  drawMarks(f);
  const merged = mergeGeometries(builder.parts, false);
  builder.parts.forEach(g => g.dispose());
  merged.translate(o.x, o.y, o.z);
  // The scout's worn finish, made as matte as the photographed soot.
  const material = bikeSurface(), wear = material.onBeforeCompile;
  material.roughness = 1; material.metalness = 0;
  material.onBeforeCompile = (shader, renderer) => {
    wear.call(material, shader, renderer);
    // Only the dark, near-grey soot takes the cast; the leather, the heat
    // tints and the pale ash keep their own colours.
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        float sootTop = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float sootSpread = sootTop - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float sootShare = (1.0 - smoothstep(.003, .012, sootSpread)) * (1.0 - smoothstep(.04, .08, sootTop));
        diffuseColor.rgb *= mix(vec3(1.0), ${CAST}, sootShare);
        #include <roughnessmap_fragment>`).replace('#include <lights_fragment_end>', MATTE_SOOT);
  };
  material.customProgramCacheKey = () => 'ash-hauler-wear-2';
  const fittings = new THREE.Mesh(merged, material);
  fittings.name = 'Ash hauler fittings';
  fittings.castShadow = fittings.receiveShadow = true;
  root.add(fittings);
  damageMeshes.push({mesh: fittings, rest: merged.attributes.position.array.slice()});
  const box = new THREE.Box3().setFromObject(root);
  const size = {width: template.size.width, height: box.max.y - box.min.y, length: template.size.length};
  Object.assign(data, {vehicleKey: 'ash-ember-hauler', size, wheels: spins, wheelPivots: pivots,
    brakeLights: [], boostFlames: [], paint: material, originalColor: material.color.clone(), damageMeshes,
    damageSpace: {scale: [size.width / 2.1, size.height / 1.5, size.length / 4.8], offset: [0, 0, 0]}});
  data.steeringPivot = new THREE.Group();
  data.steeringPivot.position.fromArray(RIM).add(o);
  root.add(data.steeringPivot);
  // The buggy's burning coals, spread over the tray: a glowing bed with a slow
  // flicker and no shadow-casting light. Its light reaches over the cab's back
  // wall to warm the driver.
  const update = fitAshFirepot(root, o, {position: coals.position, scale: 3.55});
  const fire = root.getObjectByName('Ash firepot');
  // The pot's mound is .267 m across and about .085 m high at scale 1.
  const stretch = [coals.radiusX / .267, (coals.height + .03) / .085, coals.radiusZ / .267];
  fire.scale.set(...stretch);
  // The light stands just above the heap's front, where its glow comes over
  // the cab's back wall onto the driver's shoulders, the bench and the floor.
  const spill = fire.children.find(n => n.isPointLight);
  spill.distance = 3.4;
  spill.position.set(.2 / stretch[0], (coals.height + .05) / stretch[1], (CUT.cabBack - .45 - coals.position[2]) / stretch[2]);
  // The draught holes show the same fire through the tray's sides.
  const discs = coals.vents.map(([x, y, z, sx, sz]) => new THREE.CircleGeometry(.03, 10)
    .rotateY(sx ? sx * Math.PI / 2 : sz < 0 ? Math.PI : 0).translate(x + sx * .008, y, z + sz * .008));
  const vents = new THREE.Mesh(mergeGeometries(discs), new THREE.MeshBasicMaterial({color: 0xff7a2a, transparent: true, depthWrite: false}));
  discs.forEach(g => g.dispose());
  vents.geometry.translate(o.x, o.y, o.z);
  vents.name = 'Ash hauler draught holes';
  vents.visible = false;
  root.add(vents);
  data.updateFirepot = (night, time) => {
    update(night, time);
    spill.intensity *= 5;
    vents.visible = fire.visible;
    vents.material.opacity = night * (.82 + .18 * Math.sin(1.9 * time + root.id));
  };
  // The bench seat: the rider sits up and reaches the rim at nine and three,
  // boots on the floor under the dash (ash-bodies.js reads this). The foot
  // point is the ankle, which stands .2 m above the boot's sole.
  data.cabSeat = {x: RIM[0] + o.x, hip: [RIM[0] + o.x, 1.46 + o.y, .76 + o.z], tilt: .5,
    hand: [.19, RIM[1] - .03 + o.y, RIM[2] - .07 + o.z], foot: [.17, CUT.sill + .2 + o.y, 1.33 + o.z], wristTilt: -.4};
  const contacts = prepareVehicleGrounding(root).wheels;
  // Scripted job actors have no suspension pose. Rest the truck on its drawn
  // front and rear axles, as the scout bike rests on its two tyres.
  let lastX, lastZ;
  data.updateWorldRide = groundAt => {
    if (!groundAt) return;
    const {x, z} = root.position, yaw = root.rotation.y, sin = Math.sin(yaw), cos = Math.cos(yaw);
    if (!data.scablandsFeet?.blocked) {
      const heights = contacts.map(w => groundAt(x + sin * w.z + cos * w.x, z + cos * w.z - sin * w.x));
      const front = (heights[0] + heights[1]) / 2, rear = (heights[2] + heights[3]) / 2;
      const left = (heights[0] + heights[2]) / 2, right = (heights[1] + heights[3]) / 2;
      const pitch = -Math.atan2(front - rear, contacts[0].z - contacts[2].z);
      const roll = Math.atan2(left - right, contacts[0].x - contacts[1].x);
      root.rotation.x = pitch; root.rotation.z = roll;
      // Lift until the lowest tyre meets the ground; none is buried.
      root.position.y = Math.max(...contacts.map((w, i) => heights[i] + w.radius -
        (w.x * Math.sin(roll) + pivots[i].position.y * Math.cos(roll)) * Math.cos(pitch) + w.z * Math.sin(pitch))) + .006;
    } else { root.rotation.x = 0; root.rotation.z = 0; }
    if (lastX !== undefined) {
      const travel = (x - lastX) * sin + (z - lastZ) * cos;
      if (Math.abs(travel) < 5) for (const spin of spins) spin.rotation.x += travel / template.radius;
    }
    lastX = x; lastZ = z;
  };
  prepareVehicleDamage(root);
  root.updateMatrixWorld(true);
  return root;
}
