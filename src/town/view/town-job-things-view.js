// TOWN-JOBS-2-LOOK: the things the town's jobs are about, drawn as what they are, where the amber rings of TOWN-JOBS-2 stood.
// The wrecks across the East Road for the road clear (pushed off, or flattened where they lay), Dot's fence bundles on the
// ground beside the truck at each stop, and the dead van on the tow rig's chain. The bundles still on the truck are drawn by
// the work vehicle's own stack (src/vehicles/view/work-vehicle-view.js). It reads state and never writes it, and it draws only
// while `wasteland-town` is on and a town job's step has such things; otherwise it removes what it drew.
//
// What each is drawn from (docs/board/cards/TOWN-JOBS-2-LOOK.md):
// - a stripped car body: the Rats' Nest's own shell, drawn in code (src/world/open/looks/rats-nest-look.js);
// - a scrap car: Tin Town's photographed scrapyard car, the shape and photograph the Rats' Nest already borrows;
// - a van body and the towed van: the town's one van, the clinic's ambulance (trucks-2.glb), its paint worn back to bare;
// - a fence bundle: the town's wooden fence in pieces, drawn in code (src/vehicles/view/haul-load-look.js).
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {scablandsSurfaceHeightAt} from '../../world/scablands-ground.js';
import {createGroundShade} from '../../world/scrap-look.js';
import {wreckShellGeometry, WRECK_SHELL_STYLES} from '../../world/open/looks/rats-nest-look.js';
import scrapyardCars from '../../world/open/looks/rats-nest-wrecks.json' with {type: 'json'};
import {createHaulLoadLook, haulWearMaterial} from '../../vehicles/view/haul-load-look.js';

const VAN_SOURCE = Object.freeze({url:'/assets/models/wasteland/town/trucks-2.glb', node:'ambulance'});
const SCRAPYARD_PHOTO = '/assets/textures/rats-nest-wrecks.jpg';
// A flattened wreck keeps this share of its height and spreads a little (a car hit hard enough is pressed, not scattered).
const FLAT = Object.freeze({height:.36, spread:1.08});
// A pushed wreck turns as it goes: radians for each metre it is carried, as far as `most` either way.
const PUSH_TURN = Object.freeze({perMetre:.05, most:.7});
// On the hook the van's front wheels are lifted clear of the ground: it pitches about its rear axle, this far behind its middle.
const ON_HOOK = Object.freeze({pitch:.09, rearAxle:1.35});
// A fence bundle comes off the truck on the side nearest the yard: this far out from the truck's middle.
const BUNDLE_OUT = 2.6;
const ALONG_Y = new THREE.Vector3(0, 1, 0);
const modelName = object => object.userData?.name ?? object.name;
const idSeed = id => [...String(id)].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7);
const share = (seed, salt) => ((Math.imul(seed ^ salt, 2654435761) >>> 0) % 10007) / 10007;

/** The things of the town job's current step that are drawn, or null. Reads only. */
export function townJobThingsToDraw(state, flags) {
  if (state?.arena?.mode !== 'world-job' || flags?.enabled?.('wasteland-town') !== true) return null;
  const job = state.arena.worldJob?.job, step = job?.steps?.[job.stepIndex], stepState = job?.stepState ?? {};
  if (step?.kind === 'clear') return {kind:'clear', line:step.line ?? [], wrecks:stepState.wrecks ?? []};
  if (step?.kind === 'fence') {
    const stops = step.stops ?? [], done = Math.max(0, Math.min(stops.length, stepState.index ?? 0));
    const at = stop => stop?.position ?? stop ?? {};
    const middle = stops.length ? {x:stops.reduce((sum, stop) => sum + at(stop).x, 0) / stops.length, z:stops.reduce((sum, stop) => sum + at(stop).z, 0) / stops.length} : null;
    return {kind:'fence', middle, bundles:stops.slice(0, done).map((stop, index) => ({id:`fence-bundle-${stop.id ?? index}`, x:at(stop).x, z:at(stop).z}))};
  }
  if (step?.kind === 'tow') {
    const origin = step.origin?.position ?? step.origin ?? {};
    const towed = stepState.towed ?? {x:origin.x, z:origin.z};
    return {kind:'tow', id:step.load ?? 'tow-load', towed, hooked:stepState.phase === 'towing' || stepState.phase === 'unhooking'};
  }
  return null;
}

// The direction of a road line near a point (radians, the game's heading: 0 faces +z).
function lineHeading(line, x, z) {
  let best = Infinity, heading = 0;
  for (let index = 0; index + 1 < line.length; index++) {
    const a = line[index].position ?? line[index], b = line[index + 1].position ?? line[index + 1], dx = b.x - a.x, dz = b.z - a.z, square = dx * dx + dz * dz;
    const t = square > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / square)) : 0;
    const gap = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (gap < best) { best = gap; heading = Math.atan2(dx, dz); }
  }
  return heading;
}

// Only the van's own nodes, meshes and photographs are read from the town's second truck file.
const defaultLoad = url => {
  const loader = new GLTFLoader();
  loader.register(parser => ({name:'town-job-van-only', beforeRoot() {
    const nodes = parser.json.nodes, wanted = nodes.findIndex(node => node.name === VAN_SOURCE.node);
    if (wanted < 0) throw Error('The town truck file has no van.');
    for (const scene of parser.json.scenes) for (const index of scene.nodes) {
      const root = nodes[index];
      if (root.children?.includes(wanted)) root.children = [wanted];
    }
    return Promise.resolve();
  }}));
  return loader.loadAsync(url).then(result => result.scene);
};

// The van's photographs with the paint worn back: the red cross and stripe are taken out to the bleached cream round
// them, and the whole is dulled. Years on the road show from the ground up: sand caked low on the body and the tyres, rust
// coming through in patches and running down from the seams, and a dark underside. The lamps' glass goes dark. `seed` moves
// the rust, so no two vans wear alike.
function deadVanMaterial(source, seed = 0, frame = {value:new THREE.Matrix4()}) {
  const material = source.clone();
  material.userData.sharedAsset = false;
  if (/glow|lens/i.test(material.name ?? '')) {
    material.emissive?.setHex(0); material.emissiveIntensity = 0; material.color?.setHex(0x2b2723);
    return material;
  }
  material.roughness = Math.max(material.roughness ?? .8, .88); material.metalness = Math.min(material.metalness ?? 0, .1);
  const uniforms = {uVanSeed:{value:new THREE.Vector3(share(seed, 51) * 40, share(seed, 53) * 40, share(seed, 57) * 40)}, uVanFrame:frame};
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uVanSeed;\nuniform mat4 uVanFrame;\nvarying vec3 vVanPos;\nvarying float vVanHigh;\nvarying vec3 vVanUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 vanOwn = (uVanFrame * modelMatrix * vec4(position, 1.0)).xyz; vVanHigh = vanOwn.y; vVanPos = vanOwn + uVanSeed; vVanUp = mat3(modelMatrix) * normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vVanPos; varying float vVanHigh; varying vec3 vVanUp;
        float vanHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vanNoise(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(vanHash(i), vanHash(i + vec3(1, 0, 0)), f.x), mix(vanHash(i + vec3(0, 1, 0)), vanHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(vanHash(i + vec3(0, 0, 1)), vanHash(i + vec3(1, 0, 1)), f.x), mix(vanHash(i + vec3(0, 1, 1)), vanHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float red = smoothstep(.04, .14, c.r - max(c.g, c.b) * 1.05);
        float lum = dot(c, vec3(.3, .59, .11));
        // Bleached to the cream round it, so the old band and the white cross on it no longer show as a livery.
        vec3 bare = vec3(.8, .76, .66) * (.82 + .3 * lum);
        c = mix(c, bare, red * .95);
        // Sun, sand and years: the white goes to a dull bone and everything greys a little.
        c = mix(c, vec3(dot(c, vec3(.33))), .3) * vec3(.74, .69, .6);
        // Height above the ground the van stands on, in its own metres.
        float high = vVanHigh;
        float big = vanNoise(vVanPos * 1.6), fine = vanNoise(vVanPos * 9.0), spots = vanNoise(vVanPos * 4.2);
        // Rust through the paint in spots and along the seams, thickest low down where the sand has scoured it, and run down
        // in thin streaks from under the windows and the roof. The glass (dark in the photographs) takes none.
        float low = 1.0 - smoothstep(.25, 1.3, high);
        float rust = smoothstep(.66, .8, spots * .6 + fine * .25 + big * .15 + low * .3);
        float streak = vanNoise(vec3(vVanPos.x * 11.0, vVanPos.y * .55, vVanPos.z * 11.0));
        rust = max(rust, smoothstep(.74, .9, streak) * .6 * smoothstep(.5, 1.4, high) * (.4 + .6 * big));
        rust *= smoothstep(.1, .24, lum);
        vec3 rustColour = mix(vec3(.2, .095, .045), vec3(.36, .18, .08), fine);
        c = mix(c, rustColour, rust * .85);
        // Sand caked on from the ground up. The tyres (dark rubber in the photographs) only take a dusting.
        float caked = (1.0 - smoothstep(.05, .95, high)) * (.55 + .45 * big) * mix(.3, 1.0, smoothstep(.08, .22, lum));
        c = mix(c, vec3(.36, .29, .2) * (.8 + .4 * fine), caked * .75);
        // Grime in the dents and the dust settled on top.
        c *= .78 + .3 * fine;
        c = mix(c, vec3(.4, .33, .24), max(normalize(vVanUp).y, 0.0) * .45 * (.4 + .6 * big));
        // Underneath, nothing but dark old grease and road dirt.
        c *= mix(1.0, .16, smoothstep(-.2, -.7, normalize(vVanUp).y));
        diffuseColor.rgb = c;
      }`);
  };
  material.customProgramCacheKey = () => 'town-job-dead-van-2';
  return material;
}

// A smooth bumpiness over the ground plan, 0 to 1, about half a metre across: the same at the same point, so that corners
// shared by two faces move together and the body does not split.
function bumps(x, z, seed) {
  const cell = (i, j) => share(seed, (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0);
  const fx = x / .55, fz = z / .55, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return (cell(i, j) * (1 - su) + cell(i + 1, j) * su) * (1 - sv) + (cell(i, j + 1) * (1 - su) + cell(i + 1, j + 1) * su) * sv;
}
// A wreck hit hard enough is not pressed into a neat slab: the roof and bonnet buckle in, the sides bulge out unevenly. Only a
// wreck's own shapes are bent (a van body's shape is the town's shared model, so it is only pressed).
function crumple(inner, seed) {
  inner.traverse(object => {
    if (!object.isMesh || object.geometry.userData.sharedAsset) return;
    const position = object.geometry.attributes.position;
    object.geometry.computeBoundingBox();
    const top = Math.max(.01, object.geometry.boundingBox.max.y);
    for (let index = 0; index < position.count; index++) {
      const x = position.getX(index), y = position.getY(index), z = position.getZ(index), up = y / top;
      const dent = bumps(x, z, seed), bulge = bumps(z, x, seed ^ 0x5bd1);
      position.setY(index, y * (1 - .55 * up * dent));
      position.setX(index, x * (1 + (bulge - .4) * .14 * up));
    }
    position.needsUpdate = true;
    object.geometry.computeVertexNormals();
    object.geometry.computeBoundingBox(); object.geometry.computeBoundingSphere();
  });
}

export function createTownJobThingsView({loadVan = defaultLoad} = {}) {
  const group = new THREE.Group();
  group.name = 'Town job things';
  let van = {status:'idle', scene:null}, photo = null, shown = false;
  const wrecks = new Map(), bundles = new Map(), materials = [], geometries = [];
  const look = createHaulLoadLook();
  const shade = createGroundShade(), shadeShape = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  let towed = null, chain = null;

  // The ground as it is drawn, as the work vehicle's fallen pieces find it (src/vehicles/view/work-vehicle-view.js).
  let land = null;
  const findLand = scene => { if (land?.parent !== scene) land = scene.children.find(child => typeof child.userData?.drawnGroundHeightAt === 'function') ?? null; };
  const groundAt = (x, z) => {
    const drawn = land?.userData.drawnGroundHeightAt?.(x, z), y = Number.isFinite(drawn) ? drawn : scablandsSurfaceHeightAt(x, z);
    return Number.isFinite(y) ? y : 0;
  };
  const tiltTo = new THREE.Quaternion(), yawTo = new THREE.Quaternion(), normal = new THREE.Vector3();
  // Stand a thing at (x, z) on the ground's own slope, turned to `heading`.
  function stand(object, x, z, heading, lift = 0) {
    const reach = 1.2;
    normal.set(groundAt(x - reach, z) - groundAt(x + reach, z), 2 * reach, groundAt(x, z - reach) - groundAt(x, z + reach)).normalize();
    tiltTo.setFromUnitVectors(ALONG_Y, normal);
    yawTo.setFromAxisAngle(ALONG_Y, heading);
    object.quaternion.copy(tiltTo).multiply(yawTo);
    object.position.set(x, groundAt(x, z) + lift, z);
  }

  // The van's wear follows the van: its frame is the van as it now stands.
  function wearFrame(root) {
    const frame = root.userData.vanFrame;
    if (!frame) return;
    root.updateMatrixWorld(true);
    frame.value.copy(root.matrixWorld).invert();
  }

  function needVan() {
    if (van.status !== 'idle') return van;
    van = {status:'loading', scene:null};
    const entry = van;
    Promise.resolve().then(() => loadVan(VAN_SOURCE.url)).then(scene => {
      const node = scene.getObjectByName(VAN_SOURCE.node) ?? (() => { let found = null; scene.traverse(o => { if (!found && modelName(o) === VAN_SOURCE.node) found = o; }); return found; })();
      if (!node) throw Error('The town truck file has no van.');
      entry.scene = node; entry.status = 'ready';
    }).catch(() => { entry.status = 'error'; });
    return van;
  }

  // The town's van, dead: faced along +z, tyres on y = 0. Without wheels it sits on its drums, lower by most of a wheel.
  function deadVan(seed, {wheels = true} = {}) {
    const body = van.scene.clone(true);
    body.position.set(0, 0, 0); body.rotation.set(0, Math.PI, 0); body.scale.set(1, 1, 1);
    const swap = new Map(), flat = share(seed, 13) < .5 ? 'rear-left' : 'front-right', frame = {value:new THREE.Matrix4()};
    body.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = true; object.receiveShadow = true;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      const next = list.map(material => { if (!swap.has(material)) { const made = deadVanMaterial(material, seed, frame); swap.set(material, made); materials.push(made); } return swap.get(material); });
      object.material = Array.isArray(object.material) ? next : next[0];
    });
    const root = new THREE.Group();
    root.add(body);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(body);
    body.position.y = -box.min.y;
    body.traverse(object => {
      const name = modelName(object);
      if (!wheels && /:wheel-/.test(name)) object.visible = false;
      // One tyre has gone down: that corner sits lower and the tyre is squashed at the ground.
      if (wheels && name === `${VAN_SOURCE.node}:wheel-${flat}`) { object.scale.y = .86; object.position.y -= .03; }
    });
    if (!wheels) body.position.y -= .34;
    // The roof rack, the lamps and the body all lean a little toward the flat corner.
    body.rotation.z = wheels ? (flat === 'rear-left' ? 1 : -1) * .018 : 0;
    body.rotation.x = wheels ? (flat === 'rear-left' ? -1 : 1) * .012 : .02 - share(seed, 17) * .04;
    root.userData.length = box.max.z - box.min.z;
    // The wear is laid on in the van's own metres, so it stays put on the body as the van is moved.
    root.userData.vanFrame = frame;
    return root;
  }

  function scrapyardCar(seed) {
    if (!photo && typeof document !== 'undefined') {
      photo = new THREE.TextureLoader().load(SCRAPYARD_PHOTO);
      photo.flipY = false; photo.colorSpace = THREE.SRGBColorSpace;
    }
    const data = scrapyardCars[share(seed, 3) < .5 ? 'red' : 'brown'], hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    hull.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
    hull.setIndex(data.indices);
    hull.computeVertexNormals();
    // The Nest's scale for a sedan of 1.72 by 4.3 m (src/world/open/looks/rats-nest-look.js, crushedCar).
    hull.scale(1.72 / 1.8, 1, 4.3 / 4.2);
    hull.computeBoundingBox(); hull.translate(0, -hull.boundingBox.min.y, 0);
    geometries.push(hull);
    const material = new THREE.MeshStandardMaterial({name:'Tin Town scrapyard car', map:photo, roughness:.94, side:THREE.DoubleSide});
    materials.push(material);
    const mesh = new THREE.Mesh(hull, material);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const root = new THREE.Group(); root.add(mesh);
    return root;
  }

  function strippedShell(seed) {
    const style = WRECK_SHELL_STYLES[Math.floor(share(seed, 5) * WRECK_SHELL_STYLES.length)];
    const parts = wreckShellGeometry(style, seed, {bonnet:share(seed, 7) < .5 ? 'up' : 'open', wheels:share(seed, 11) < .5});
    const root = new THREE.Group();
    for (const [kind, geometry] of Object.entries(parts)) {
      if (!geometry) continue;
      geometries.push(geometry);
      const material = kind === 'rubber' ? new THREE.MeshStandardMaterial({vertexColors:true, roughness:.97}) : haulWearMaterial('wreck', seed + kind.length);
      if (kind === 'sheet') { material.side = THREE.DoubleSide; material.flatShading = true; }
      // Out on the road in full sun the Nest's rust reads too bright: years of dust take the orange down.
      if (kind !== 'rubber') material.color.setRGB(.64, .59, .56);
      materials.push(material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true; mesh.receiveShadow = true;
      root.add(mesh);
    }
    return root;
  }

  function makeWreck(row, line) {
    const seed = idSeed(row.id) ^ Math.round(row.x * 7) ^ Math.round(row.z * 13);
    if (row.kind === 'van' && needVan().status !== 'ready') return null;
    const root = row.kind === 'van' ? deadVan(seed, {wheels:false}) : row.kind === 'car' ? scrapyardCar(seed) : strippedShell(seed);
    root.name = `town-job-wreck:${row.id}`;
    const inner = new THREE.Group(); inner.name = 'pose';
    while (root.children.length) inner.add(root.children[0]);
    root.add(inner);
    // Left across the road: never square to it, sometimes nearly broadside.
    const across = (share(seed, 19) - .5) * 2.4 + (share(seed, 23) < .5 ? 0 : Math.PI);
    const patch = new THREE.Mesh(shadeShape, shade);
    patch.name = 'town-job-wreck-shade'; patch.renderOrder = -1;
    group.add(patch);
    return {root, inner, patch, seed, heading:lineHeading(line, row.x, row.z) + across, x:row.x, z:row.z, turned:0, flat:false,
      roll:(share(seed, 29) - .5) * .06, size:new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3())};
  }

  function drawWrecks(things) {
    const live = new Set(things.wrecks.map(row => row.id));
    for (const [id, entry] of wrecks) if (!live.has(id)) { entry.root.removeFromParent(); entry.patch.removeFromParent(); wrecks.delete(id); }
    let changed = false;
    for (const row of things.wrecks) {
      let entry = wrecks.get(row.id);
      if (!entry) {
        entry = makeWreck(row, things.line);
        if (!entry) continue;
        wrecks.set(row.id, entry); group.add(entry.root); changed = true;
      }
      // Carried on the truck's nose, the wreck turns a little with every metre it goes.
      const moved = Math.hypot(row.x - entry.x, row.z - entry.z);
      if (moved > 0 && moved < 8) entry.turned = Math.max(-PUSH_TURN.most, Math.min(PUSH_TURN.most, entry.turned + (share(entry.seed, 31) < .5 ? -1 : 1) * moved * PUSH_TURN.perMetre));
      entry.x = row.x; entry.z = row.z;
      const flat = row.flat === true || row.cleared === 'crushed';
      if (flat && !entry.crumpled && row.kind !== 'van') { crumple(entry.inner, entry.seed); entry.crumpled = true; }
      entry.inner.scale.set(flat ? FLAT.spread : 1, flat ? FLAT.height : 1, flat ? 1.03 : 1);
      entry.inner.rotation.z = flat ? entry.roll * 2 : entry.roll;
      stand(entry.root, row.x, row.z, entry.heading + entry.turned, .005);
      wearFrame(entry.root);
      entry.patch.position.set(row.x, groundAt(row.x, row.z) + .03, row.z);
      entry.patch.rotation.y = entry.heading + entry.turned;
      entry.patch.scale.set(entry.size.x * (flat ? 1.35 : 1.15) + .6, 1, entry.size.z * 1.1 + .6);
    }
    return changed;
  }

  function drawBundles(things, player) {
    let changed = false;
    const live = new Set(things.bundles.map(row => row.id));
    for (const [id, entry] of bundles) if (!live.has(id)) { look.release(entry.mesh); entry.patch.removeFromParent(); bundles.delete(id); changed = true; }
    for (const row of things.bundles) {
      if (bundles.has(row.id)) continue;
      const mesh = look.piece({id:row.id, kind:'fence'}, 'timber', {fallen:true});
      let x = row.x, z = row.z, heading = 0;
      const truck = player?.position, near = truck && Math.hypot(truck.x - row.x, truck.z - row.z) < 14;
      if (near) {
        // Lifted off the truck: beside it on the side the yard is, along the truck.
        const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(player.quaternion);
        const side = new THREE.Vector3(forward.z, 0, -forward.x);
        const toYard = things.middle ? Math.sign((things.middle.x - truck.x) * side.x + (things.middle.z - truck.z) * side.z) || 1 : 1;
        x = truck.x + side.x * BUNDLE_OUT * toYard - forward.x * .8; z = truck.z + side.z * BUNDLE_OUT * toYard - forward.z * .8;
        heading = Math.atan2(forward.x, forward.z) + Math.PI / 2;
      } else if (things.middle) {
        // Seen for the first time already down: at the stop, along that side of the yard.
        heading = Math.atan2(row.x - things.middle.x, row.z - things.middle.z);
      }
      stand(mesh, x, z, heading, .01);
      group.add(mesh);
      const patch = new THREE.Mesh(shadeShape, shade);
      patch.name = 'town-job-bundle-shade'; patch.renderOrder = -1;
      patch.position.set(x, groundAt(x, z) + .03, z); patch.rotation.y = heading;
      patch.scale.set(mesh.userData.size.length + 1, 1, mesh.userData.size.width + 1.2);
      group.add(patch);
      bundles.set(row.id, {mesh, patch});
      changed = true;
    }
    return changed;
  }

  // The chain from the rig's hook to the van's front axle: links along a sagging line, rebuilt each frame.
  const LINKS = 26, linkShape = new THREE.TorusGeometry(.045, .012, 4, 8), linkMaterial = new THREE.MeshStandardMaterial({color:0x3a3632, roughness:.6, metalness:.7});
  const linkAt = new THREE.Matrix4(), linkTurn = new THREE.Quaternion(), linkTwist = new THREE.Quaternion(), linkScale = new THREE.Vector3(1, 1, 1);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), along = new THREE.Vector3(), middle = new THREE.Vector3();
  function drawChain(scene, show) {
    if (!show) { if (chain) chain.visible = false; return false; }
    let added = false;
    if (!chain) {
      chain = new THREE.InstancedMesh(linkShape, linkMaterial, LINKS);
      chain.name = 'town-job-tow-chain'; chain.castShadow = true; chain.frustumCulled = false;
      group.add(chain); added = true;
    }
    // The hook on the rig as drawn (TOWN-VEHICLES); without it, the middle of the rig's tail.
    const rig = scene.getObjectByName('work-vehicle:tow-rig');
    let hook = null;
    rig?.traverse(object => { if (!hook && modelName(object) === 'tow-rig:hook') hook = object; });
    if (hook) hook.getWorldPosition(a);
    else if (rig) { rig.updateMatrixWorld(true); a.set(0, 1.1, -3.4).applyMatrix4(rig.matrixWorld); }
    else { chain.visible = false; return added; }
    b.set(0, .42, towed.length / 2 - .25).applyMatrix4(towed.root.matrixWorld);
    const span = a.distanceTo(b), sag = Math.max(.08, .35 - span * .05);
    chain.visible = true;
    for (let index = 0; index < LINKS; index++) {
      const t0 = index / LINKS, t1 = (index + 1) / LINKS;
      p.lerpVectors(a, b, t0); p.y -= sag * 4 * t0 * (1 - t0);
      q.lerpVectors(a, b, t1); q.y -= sag * 4 * t1 * (1 - t1);
      along.subVectors(q, p).normalize();
      linkTurn.setFromUnitVectors(ALONG_Y, along);
      linkTwist.setFromAxisAngle(ALONG_Y, index % 2 ? Math.PI / 2 : 0);
      linkScale.set(1, Math.max(.6, p.distanceTo(q) / .09), 1);
      // A link is a ring stood along the chain (the ring's own plane holds its y), each turned a quarter from the one before.
      linkAt.compose(middle.lerpVectors(p, q, .5), linkTurn.multiply(linkTwist), linkScale);
      chain.setMatrixAt(index, linkAt);
    }
    chain.instanceMatrix.needsUpdate = true;
    return added;
  }

  function drawTowed(scene, things) {
    let changed = false;
    if (!towed) {
      if (needVan().status !== 'ready') return false;
      const seed = idSeed(things.id);
      const root = deadVan(seed, {wheels:true});
      root.name = `town-job-towed:${things.id}`;
      towed = {root, seed, heading:share(seed, 41) * Math.PI * 2, length:root.userData.length};
      group.add(root); changed = true;
    }
    const {x, z} = things.towed;
    if (things.hooked) {
      // On the chain it faces the rig, its front wheels lifted clear on the hook.
      const rig = scene.getObjectByName('work-vehicle:tow-rig');
      if (rig) towed.heading = Math.atan2(rig.position.x - x, rig.position.z - z);
    }
    stand(towed.root, x, z, towed.heading, things.hooked ? ON_HOOK.rearAxle * Math.sin(ON_HOOK.pitch) : 0);
    if (things.hooked) towed.root.rotateX(-ON_HOOK.pitch);
    wearFrame(towed.root);
    changed = drawChain(scene, things.hooked) || changed;
    return changed;
  }

  function clear() {
    for (const entry of wrecks.values()) { entry.root.removeFromParent(); entry.patch.removeFromParent(); }
    wrecks.clear();
    for (const entry of bundles.values()) { look.release(entry.mesh); entry.patch.removeFromParent(); }
    bundles.clear();
    towed?.root.removeFromParent(); towed = null;
    chain?.removeFromParent(); chain?.dispose(); chain = null;
    for (const material of materials.splice(0)) material.dispose();
    for (const geometry of geometries.splice(0)) geometry.dispose();
    group.removeFromParent();
  }

  /** Once a frame, after the work vehicle is drawn. Returns true when it added or removed something from the scene. */
  function update({scene, player, state, flags}) {
    const things = townJobThingsToDraw(state, flags);
    if (!things) { const had = shown; if (shown) clear(); shown = false; return had; }
    let changed = false;
    if (group.parent !== scene) { scene.add(group); changed = true; }
    shown = true;
    findLand(scene);
    if (things.kind !== 'clear' && wrecks.size) { for (const entry of wrecks.values()) { entry.root.removeFromParent(); entry.patch.removeFromParent(); } wrecks.clear(); changed = true; }
    if (things.kind !== 'fence' && bundles.size) { for (const entry of bundles.values()) { look.release(entry.mesh); entry.patch.removeFromParent(); } bundles.clear(); changed = true; }
    if (things.kind !== 'tow' && towed) { towed.root.removeFromParent(); towed = null; if (chain) chain.visible = false; changed = true; }
    if (things.kind === 'clear') changed = drawWrecks(things) || changed;
    if (things.kind === 'fence') changed = drawBundles(things, player) || changed;
    if (things.kind === 'tow') changed = drawTowed(scene, things) || changed;
    return changed;
  }

  return {update, get shown() { return shown; }, get group() { return group; }};
}
