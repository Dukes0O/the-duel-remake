// Raider Run in 3D (docs/board/cards/ARCADE-RAIDER-RUN.md, "The picture" and "The art"): drawn with Three.js at the
// window's own resolution, from a camera high above the field and a little behind it, with The Duel's own models and
// Scablands ground textures loaded live. The rules (rules.js) are the game; this file only draws a go and the events of
// its steps. The models are made here; the ground, the light, the shots, the blasts and all that burns, smokes and
// glows are the look's (look.js, ARCADE-GAMES-LOOK).
//
// Lengths: one of the rules' points is 0.3 metres, and the world is in metres, so The Duel's models are drawn at their
// own size. The field's middle is the world's origin; the rules' x runs along the world's x, and the rules' y (down the
// field) along the world's z, towards the camera. A model faces +z, so a raider coming down the field is not turned and
// the player's car, driving up it, is turned half round.
import * as THREE from 'three';
import {driverProgress, BOSSES, CAR, FIELD, POWER, POWER_COLOURS, POWER_KINDS, POWER_NAMES, RESCUE, STAGES} from './rules.js';
import {createAssets} from './assets.js';
import {createLook} from './look.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const POINT = .3;
const wx = x => (x - FIELD.width / 2) * POINT, wz = y => (y - FIELD.height / 2) * POINT;
const HALF_W = FIELD.width / 2 * POINT, HALF_H = FIELD.height / 2 * POINT;
// The camera: tilted this far from straight down, its view this wide (degrees).
const TILT = THREE.MathUtils.degToRad(25), FOV = 38;
// How much bigger than its own size each thing is drawn. On a field this wide a car at its own size is a speck, so the
// cars, raiders and people are drawn about one and a half to two times their hit boxes (a shooter's sprites are larger
// than what hits them; the bosses are already as big as their parts).
const SCALE = Object.freeze({car: 1.7, buggy: 2, truck: 1.8, turret: 1.5, bike: 2.6, person: 3.6, gunship: 2.8});
// What lies about on each stage's land and slides past with it. The land itself and its light are the look's
// (ground.js).
const LANDS = Object.freeze({wash: {props: 'boulders'}, salt: {props: 'salt'}, ash: {props: 'embers'}, road: {props: 'wrecks'}});
const PLAYER_RING = [0xff8a2a, 0x3ad0ff];
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// A light rim round a raider: each mesh drawn again a little larger, back faces only, in pale sand, so a dark bike or
// bunker keeps its own outline on dark ground. One material for each thickness, so they share a shader.
const RIM = 0xf2dcb0;
const rimMaterials = new Map();
function rimMaterial(thickness) {
  if (!rimMaterials.has(thickness)) {
    const material = new THREE.MeshBasicMaterial({color: RIM, side: THREE.BackSide, toneMapped: false});
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
        `vec3 transformed = vec3(position) + normalize(normal) * ${thickness.toFixed(3)};`);
    };
    material.customProgramCacheKey = () => 'rim-' + thickness;
    rimMaterials.set(thickness, material);
  }
  return rimMaterials.get(thickness);
}
// Melds a shape built in code from many small pieces (none with a picture on it) into one mesh for each material, and,
// given a thickness, one rim round all of it, so a raider or a boss's frame costs a few draw calls.
function meld(object, rim = 0) {
  object.updateMatrixWorld(true);
  const inverse = object.matrixWorld.clone().invert(), byMaterial = new Map(), all = [];
  // A piece marked noRim (a sandbag) is drawn without the rim round it.
  object.traverse(item => {
    if (!item.isMesh) return;
    const geometry = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, item.matrixWorld));
    if (!byMaterial.has(item.material)) byMaterial.set(item.material, []);
    byMaterial.get(item.material).push(geometry);
    if (!item.userData.noRim) all.push(geometry);
  });
  const out = new THREE.Group();
  for (const [material, list] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  }
  if (rim && all.length) { const hull = new THREE.Mesh(mergeGeometries(all), rimMaterial(rim)); hull.userData.plain = true; out.add(hull); }
  out.position.copy(object.position);
  return out;
}

export function createScene(win, doc) {
  const assets = createAssets();
  const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  doc.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 10, 600);
  const hemi = new THREE.HemisphereLight(0xe8eeff, 0x8a7458, 1.3);
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.7);
  sun.position.set(-50, 120, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -110, right: 110, top: 90, bottom: -90, near: 20, far: 320});
  sun.shadow.bias = -.0005;
  sun.shadow.normalBias = .04;
  scene.add(hemi, sun, sun.target);
  scene.fog = new THREE.Fog(0xb8a890, 160, 420);
  scene.background = new THREE.Color(0xb8a890);

  // ----- the look: the painted ground and its banks, the light, and every effect (look.js).
  const look = createLook({scene, doc, field: FIELD, photo: name => assets.texture(name), sun, hemi, renderer});

  // Props that scroll with the ground: rocks, salt crust plates, embers or wrecks, by the stage. Each has a place along
  // a loop as long as the ground, and a new place across it each time round.
  const LOOP = 220, PROPS = 46;
  const rockMaterial = new THREE.MeshStandardMaterial({color: 0x7a6a5a, roughness: .95, flatShading: true});
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMaterial, PROPS);
  rocks.castShadow = rocks.receiveShadow = true;
  // Dim: nothing on the ground is as bright as a raider's shot.
  const emberMaterial = new THREE.MeshBasicMaterial({color: 0xa83c12, toneMapped: false});
  const embers = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 6, 4), emberMaterial, PROPS);
  rocks.frustumCulled = embers.frustumCulled = false;
  scene.add(rocks, embers);
  const wrecks = [];

  // ----- rockets, stars and cards: one instanced mesh each. The shots are the look's.
  const MOST = 400;
  const glow = colour => new THREE.MeshBasicMaterial({color: colour, toneMapped: false});
  const rocketMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.35, 1.2, 2, 6).rotateX(Math.PI / 2), glow(0xffa040), 40);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? .42 : 1, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starMesh = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(starShape, {depth: .3, bevelEnabled: false}).center(),
    new THREE.MeshStandardMaterial({color: 0xffc830, emissive: 0x8a5a00, metalness: .6, roughness: .3}), MOST);
  const cardMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, .2, 2.2), new THREE.MeshStandardMaterial({color: 0xffffff, emissive: 0x302030}), 20);
  cardMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(20 * 3).fill(1), 3);
  for (const mesh of [rocketMesh, starMesh, cardMesh]) { mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); }
  starMesh.castShadow = true;
  const CARD_COLOURS = {lucky: new THREE.Color(0x4ae07a), thick: new THREE.Color(0x4aa0ff), bang: new THREE.Color(0xff4a4a)};

  // Four reusable crate pools: no textures, meshes or materials allocated during play. A pickup is a strapped wooden
  // crate with its sign stencilled on every face in its own colour, a label over it that reads on salt, ash and pebbles
  // alike, and a ring on the ground; shape and words also distinguish each colour. The look adds its shadow, its glow
  // on the ground and its burst when a car takes it.
  const powerPools = new Map();
  const caseGeometry = new THREE.BoxGeometry(4.4, 2.6, 3.8);
  const ringGeometry = new THREE.RingGeometry(POWER.radius * POINT - .2, POWER.radius * POINT, 32).rotateX(-Math.PI / 2);
  // A pickup's sign, drawn with the pen already set: chevrons, a fan, a bolt, a rocket.
  const sign = (ctx, kind, x, y, size) => {
    const s = size / 60;
    ctx.beginPath();
    if (kind === 'speed') {
      for (const dy of [-24, 0]) { ctx.moveTo(x - 36 * s, y + (dy + 14) * s); ctx.lineTo(x, y + dy * s); ctx.lineTo(x + 36 * s, y + (dy + 14) * s); }
    } else if (kind === 'fan') {
      for (const dx of [-36, 0, 36]) { ctx.moveTo(x, y + 24 * s); ctx.lineTo(x + dx * s, y - 24 * s); }
    } else if (kind === 'power') {
      ctx.moveTo(x + 11 * s, y - 30 * s); ctx.lineTo(x - 18 * s, y - 1 * s); ctx.lineTo(x + 15 * s, y - 1 * s); ctx.lineTo(x - 9 * s, y + 28 * s);
    } else {
      ctx.moveTo(x, y - 30 * s); ctx.lineTo(x - 23 * s, y); ctx.lineTo(x - 9 * s, y - 4 * s); ctx.lineTo(x - 9 * s, y + 24 * s);
      ctx.moveTo(x, y - 30 * s); ctx.lineTo(x + 23 * s, y); ctx.lineTo(x + 9 * s, y - 4 * s); ctx.lineTo(x + 9 * s, y + 24 * s);
    }
    ctx.stroke();
  };
  for (const kind of POWER_KINDS) {
    const colour = POWER_COLOURS[kind];
    // The label over the crate.
    const canvas = doc.createElement('canvas'); canvas.width = 256; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#171417'; ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = colour; ctx.lineWidth = 8; ctx.strokeRect(5, 5, 246, 118);
    ctx.fillStyle = '#b0a092';
    for (const x of [16, 240]) for (const y of [16, 112]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = colour; ctx.textAlign = 'center'; ctx.font = 'bold 28px Arial';
    ctx.fillText(POWER_NAMES[kind], 128, 108);
    ctx.lineWidth = 7; ctx.lineJoin = 'round';
    sign(ctx, kind, 128, 48, 60);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const labelMaterial = new THREE.SpriteMaterial({map: texture, depthTest: false, toneMapped: false});
    // The crate's face: boards, a dark frame nailed round them, two iron straps, and the sign in the pickup's colour.
    const face = doc.createElement('canvas'); face.width = face.height = 256;
    const f = face.getContext('2d');
    let seed = 17 + POWER_KINDS.indexOf(kind) * 31;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 6; i++) {
      const tone = 118 + rand() * 40;
      f.fillStyle = `rgb(${tone + 26},${tone},${tone - 34})`; f.fillRect(i * 43, 0, 43, 256);
      for (let k = 0; k < 14; k++) { f.fillStyle = `rgba(50,34,20,${.08 + rand() * .14})`; f.fillRect(i * 43 + rand() * 40, rand() * 256, 1 + rand() * 2, 30 + rand() * 80); }
      f.fillStyle = 'rgba(26,18,12,.8)'; f.fillRect(i * 43, 0, 2, 256);
    }
    f.strokeStyle = '#4a3422'; f.lineWidth = 30; f.strokeRect(15, 15, 226, 226);
    f.strokeStyle = 'rgba(20,14,10,.7)'; f.lineWidth = 2; f.strokeRect(30, 30, 196, 196); f.strokeRect(1, 1, 254, 254);
    f.fillStyle = '#2c2a2a';
    for (const y of [52, 190]) { f.fillRect(0, y, 256, 14); for (let x = 12; x < 256; x += 46) { f.fillStyle = '#8a8480'; f.beginPath(); f.arc(x, y + 7, 3, 0, 7); f.fill(); f.fillStyle = '#2c2a2a'; } }
    f.fillStyle = '#1a1614'; f.beginPath(); f.arc(128, 128, 62, 0, 7); f.fill();
    f.strokeStyle = colour; f.lineWidth = 6; f.beginPath(); f.arc(128, 128, 58, 0, 7); f.stroke();
    f.lineWidth = 11; f.lineJoin = f.lineCap = 'round';
    sign(f, kind, 128, 128, 68);
    const faceMap = new THREE.CanvasTexture(face); faceMap.colorSpace = THREE.SRGBColorSpace; faceMap.anisotropy = 4;
    const caseMaterial = new THREE.MeshStandardMaterial({map: faceMap, roughness: .85, emissive: 0xffffff, emissiveMap: faceMap, emissiveIntensity: .18});
    const ringMaterial = new THREE.MeshBasicMaterial({color: colour, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, toneMapped: false});
    const objects = [];
    // Slow drift leaves fewer than 16 of any one kind on screen, even on Hard with both cars firing.
    for (let i = 0; i < 16; i++) {
      const object = new THREE.Group(), box = new THREE.Mesh(caseGeometry, caseMaterial);
      box.position.y = 1.5; box.castShadow = true;
      // The label stands behind the crate (further up the screen), so the crate itself shows.
      const label = new THREE.Sprite(labelMaterial); label.position.set(0, 2.2, -5.8); label.scale.set(7.6, 3.8, 1); label.renderOrder = 60;
      const ring = new THREE.Mesh(ringGeometry, ringMaterial); ring.position.y = .2;
      object.add(box, label, ring); object.visible = false; scene.add(object); objects.push(object);
    }
    powerPools.set(kind, objects);
  }
  const collectRings = [0, 1].map(() => {
    const material = new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide});
    const ring = new THREE.Mesh(ringGeometry, material); scene.add(ring); return ring;
  });

  // ----- the things on the field, made as they come and dropped when they go.
  const drawn = {cars: [], enemies: new Map(), people: new Map(), boss: null, bossKind: null};
  // Each drawn thing gets its own copies of its materials, so a hit can light it alone.
  function ownMaterials(object) {
    const list = [];
    object.traverse(item => {
      // A rim or a dust tail keeps the one shared material: a hit lights the body, not them.
      if (!item.isMesh || item.userData.plain) return;
      item.material = [item.material].flat().map(material => { const own = material.clone(); own.userData.base = own.color?.clone(); list.push(own); return own; });
      if (item.material.length === 1) item.material = item.material[0];
    });
    return list;
  }
  function lit(materials, amount) {
    for (const material of materials) {
      if (!material.color || !material.userData.base) continue;
      const base = material.userData.base;
      material.color.setRGB(base.r + (1 - base.r) * amount, base.g + (1 - base.g) * amount * .8, base.b + (1 - base.b) * amount * .6);
      if (material.emissive) material.emissive.setRGB(amount * .5, amount * .3, amount * .15);
    }
  }
  function model(name, scale) {
    const part = assets.part(name);
    const group = new THREE.Group();
    if (part) { part.scale.setScalar(scale); group.add(part); }
    return group;
  }
  const raiderRed = new THREE.MeshStandardMaterial({color: 0xa8281c, roughness: .7});
  const iron = new THREE.MeshStandardMaterial({color: 0x3a3634, roughness: .6, metalness: .5});
  const rust = new THREE.MeshStandardMaterial({color: 0x7a4428, roughness: .9, metalness: .2});
  const tyre = new THREE.MeshStandardMaterial({color: 0x1c1a18, roughness: .95});
  const skin = new THREE.MeshStandardMaterial({color: 0xc89070, roughness: .8});
  const box = (w, h, d, material, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; return mesh; };
  // Weathered planks, as the Rustwall's, drawn once on a canvas: grey-brown boards with dark gaps, nail heads and rust
  // runs. `planks(across, up)` is a material with the boards repeated that many times on each face; `planks(across, up,
  // true)` is the same boards under old red paint, faded and flaking off to the wood.
  const plankPictures = new Map();
  const plankPicture = painted => {
    if (plankPictures.has(painted)) return plankPictures.get(painted);
    const canvas = doc.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    let seed = 71;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let row = 0; row < 8; row++) {
      const y = row * 32, tone = 92 + Math.floor(rand() * 40);
      ctx.fillStyle = `rgb(${tone + 18},${tone + 6},${tone - 10})`;
      ctx.fillRect(0, y, 256, 32);
      if (painted) {
        // The paint, a little different on each board, faded paler towards the top where the sun has had it.
        const fade = rand() * .25;
        ctx.fillStyle = `rgba(${Math.round(150 + fade * 60)},${Math.round(62 + fade * 50)},${Math.round(46 + fade * 40)},.9)`;
        ctx.fillRect(0, y, 256, 30);
        // Flakes where it has come off and the grey wood shows.
        for (let i = 0; i < 16; i++) { ctx.fillStyle = `rgba(${tone + 18},${tone + 6},${tone - 10},${.6 + rand() * .4})`;
          ctx.beginPath(); ctx.ellipse(rand() * 256, y + 4 + rand() * 24, 3 + rand() * 12, 1.5 + rand() * 4, 0, 0, 7); ctx.fill(); }
      }
      for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(40,30,22,${.08 + rand() * .12})`; ctx.fillRect(rand() * 256, y + rand() * 30, 20 + rand() * 60, 1 + rand() * 2); }
      ctx.fillStyle = 'rgba(20,14,10,.85)'; ctx.fillRect(0, y + 30, 256, 2);
      const joint = Math.floor(rand() * 200) + 28;
      ctx.fillRect(joint, y, 2, 32);
      ctx.fillStyle = '#2a2420';
      for (const nx of [6, joint - 6, joint + 8, 248]) { ctx.beginPath(); ctx.arc(nx, y + 10, 1.6, 0, 7); ctx.arc(nx, y + 22, 1.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(130,60,24,.35)';
      for (const nx of [6, joint - 6, joint + 8, 248]) ctx.fillRect(nx - 1, y + 12, 2, 8 + rand() * 14);
    }
    const picture = new THREE.CanvasTexture(canvas);
    picture.colorSpace = THREE.SRGBColorSpace;
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
    plankPictures.set(painted, picture);
    return picture;
  };
  const planks = (across, up, painted = false) => {
    const map = plankPicture(painted).clone();
    map.repeat.set(across, up);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({map, roughness: .95});
  };
  const cylinder = (r, h, material, x = 0, y = 0, z = 0, sides = 12) => { const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, sides), material); mesh.position.set(x, y, z); mesh.castShadow = true; return mesh; };
  const wheel = (x, z, r = .34) => { const mesh = cylinder(r, .18, tyre, x, r, z); mesh.rotation.z = Math.PI / 2; return mesh; };
  const leather = new THREE.MeshStandardMaterial({color: 0x4a3426, roughness: .85});
  const bone = new THREE.MeshStandardMaterial({color: 0xd8ccb0, roughness: .6});
  // Sandbags: three dusty tones, darker than the ground, flat-shaded so each bag's facets catch the sun, and a dark
  // for the seams and the gaps between bags.
  const bagTones = [0x4e4232, 0x413226, 0x574835].map(color => new THREE.MeshStandardMaterial({color, roughness: 1, flatShading: true}));
  const bagDark = new THREE.MeshStandardMaterial({color: 0x241c14, roughness: 1});
  const bagShape = new THREE.SphereGeometry(1, 8, 5);
  // A ring of sandbags, two courses, the lower `r1` round at height `y1` and the upper `r2` round at `y2`, the upper
  // laid half a bag round from the lower. Each bag is a low rounded lump `high` tall and `wide` deep, a little shorter
  // than its share of the circle so a dark seam shows between neighbours, with a stitched seam along its top; sizes and
  // turns vary a little by a fixed hash of `seed`. A dark ring inside each course fills the seams.
  function sandbags(r1, y1, r2, y2, high, wide, seed) {
    const ring = new THREE.Group(), dark = mesh => { mesh.userData.noRim = true; return mesh; };
    const course = (r, y, offset, k) => {
      const n = Math.max(6, Math.round(Math.PI * 2 * r / (wide * 1.2))), share = Math.PI * 2 * r / n;
      const fill = new THREE.Mesh(new THREE.TorusGeometry(r, wide * .3, 4, n * 2).rotateX(Math.PI / 2), bagDark);
      fill.scale.y = high / (wide * .6) * .7;
      fill.position.y = y - high * .1;
      ring.add(dark(fill));
      for (let i = 0; i < n; i++) {
        const a = (i + offset) / n * Math.PI * 2, h1 = hash(seed + k, i), h2 = hash(i, seed + k), h3 = hash(seed * 3 + k, i * 7);
        const long = share * (.43 + h2 * .04), tall = high / 2 * (.88 + h3 * .2), deep = wide / 2 * (.9 + h1 * .15);
        const bag = new THREE.Group();
        bag.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
        bag.rotation.set((h3 - .5) * .1, a + (h1 - .5) * .14, (h2 - .5) * .08);
        const lump = new THREE.Mesh(bagShape, bagTones[Math.floor(h1 * 2.999)]);
        lump.scale.set(long, tall, deep);
        const stitch = new THREE.Mesh(new THREE.BoxGeometry(long * 1.3, .05, .07), bagDark);
        stitch.position.y = tall * .93;
        bag.add(dark(lump), dark(stitch));
        ring.add(bag);
      }
    };
    course(r1, y1, 0, 1);
    course(r2, y2, .5, 2);
    return ring;
  }
  const plate = new THREE.MeshStandardMaterial({color: 0x5c5852, roughness: .55, metalness: .6, flatShading: true});
  const drab = new THREE.MeshStandardMaterial({color: 0x5e6046, roughness: .8, metalness: .2});
  const fuel = new THREE.MeshStandardMaterial({color: 0x9a6a3a, roughness: .7, metalness: .3});
  // A rocket pod's face: its tubes' dark mouths in a drab disc, drawn once.
  let tubeMaterial = null;
  function tubes() {
    if (!tubeMaterial) {
      const canvas = doc.createElement('canvas');
      canvas.width = canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#5e6046'; ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#141210';
      for (const [x, y] of [[32, 32], ...Array.from({length: 6}, (_, i) => [32 + Math.cos(i / 6 * Math.PI * 2) * 19, 32 + Math.sin(i / 6 * Math.PI * 2) * 19])]) {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      tubeMaterial = new THREE.MeshStandardMaterial({map, roughness: .8});
    }
    return tubeMaterial;
  }
  // The dust a raider throws up behind it: a pale streak on the ground, thick at the back wheel and gone a bike's length
  // behind. Drawn once on a canvas and shared.
  let dustMaterial = null;
  function dust(width, length) {
    if (!dustMaterial) {
      const canvas = doc.createElement('canvas');
      canvas.width = 64; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const along = ctx.createLinearGradient(0, 0, 0, 256);
      along.addColorStop(0, 'rgba(220,200,165,0)'); along.addColorStop(.5, 'rgba(226,206,172,.4)'); along.addColorStop(1, 'rgba(236,220,190,.85)');
      ctx.fillStyle = along; ctx.fillRect(0, 0, 64, 256);
      // Soft at the sides.
      ctx.globalCompositeOperation = 'destination-in';
      const across = ctx.createLinearGradient(0, 0, 64, 0);
      across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(.5, 'rgba(0,0,0,1)'); across.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = across; ctx.fillRect(0, 0, 64, 256);
      const map = new THREE.CanvasTexture(canvas);
      map.colorSpace = THREE.SRGBColorSpace;
      dustMaterial = new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, toneMapped: false});
    }
    // Laid flat, the picture's foot (its thick end) is at the plane's +z end, which sits at the back wheel.
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2), dustMaterial);
    plane.position.set(0, .12, -length / 2);
    plane.userData.plain = true;
    plane.renderOrder = 1;
    return plane;
  }
  // A raider's bike: there is no bike model, so it is a code shape (the card's "The art"): a long low frame, a red tank,
  // a rider in leathers leaning over the bars with a bone-white helmet, a light rim round it all and a dust tail behind.
  // Its front is +z.
  let bikeBody = null;
  function bike() {
    const group = new THREE.Group();
    if (bikeBody) { group.add(bikeBody.clone(), dust(1.1, 2.6).translateZ(-1)); group.scale.setScalar(SCALE.bike); return group; }
    const body = new THREE.Group();
    const lean = (mesh, x) => { mesh.rotation.x = x; return mesh; };
    body.add(wheel(0, 1, .4), wheel(0, -1, .42),
      box(.24, .22, 2, iron, 0, .62, 0),                       // the frame
      box(.4, .34, .5, iron, 0, .52, -.1),                     // the engine
      box(.44, .26, .66, raiderRed, 0, .9, .38),               // the tank
      box(.36, .12, .64, tyre, 0, .86, -.3),                   // the seat
      box(.34, .07, .6, rust, 0, .82, -1),                     // the back mudguard
      lean(box(.08, .08, .9, iron, 0, .8, .8), -.7),           // the fork
      box(1, .07, .07, iron, 0, 1.18, .9),                     // the bars
      cylinder(.07, 1.1, rust, .3, .45, -.45).rotateX(Math.PI / 2), // the exhaust
      lean(box(.5, .66, .34, leather, 0, 1.34, -.12), .55),     // the rider's back, leaning on
      box(.56, .16, .3, raiderRed, 0, 1.6, .1),                // a red scarf on the shoulders
      lean(box(.12, .12, .62, leather, -.3, 1.36, .5), .35), lean(box(.12, .12, .62, leather, .3, 1.36, .5), .35), // arms
      box(.14, .5, .16, leather, -.26, .78, -.18), box(.14, .5, .16, leather, .26, .78, -.18), // legs
      new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), bone).translateY(1.74).translateZ(.24)); // the helmet
    bikeBody = meld(body, .05);
    return bike();
  }
  // A turret on the ground: The Duel's own Gunn turret in a ring of sandbags, two courses high, on a rusted plate, with
  // a light rim round the plate so it keeps its shape on any ground. The bunker is built once and shared.
  let bunkerShape = null;
  function turret() {
    const group = new THREE.Group();
    if (!bunkerShape) {
      const bunker = new THREE.Group();
      bunker.add(cylinder(2.3, .2, rust, 0, .1, 0, 10), sandbags(1.9, .42, 1.75, 1.02, .62, .84, 3), cylinder(1.4, .3, iron, 0, .5, 0, 10));
      bunkerShape = meld(bunker, .06);
    }
    group.add(bunkerShape.clone());
    const head = model('turret', 2.6);
    head.position.y = .7;
    group.add(head);
    group.userData.head = head;
    group.scale.setScalar(SCALE.turret);
    return group;
  }
  function enemyObject(kind) {
    if (kind === 'bike') return bike();
    if (kind === 'buggy') return model('buggy', SCALE.buggy);
    if (kind === 'truck') return model('truck', SCALE.truck);
    return turret();
  }

  // The player's car: The Duel's Rattler with a turret on its roof; what has been bought shows on it.
  function playerCar(index) {
    const group = new THREE.Group();
    const body = model('rattler', 1);
    group.add(body);
    const gun = model('turret', 1.5);
    gun.position.set(0, 1.85, -.2);
    gun.rotation.y = Math.PI;
    group.add(gun);
    const wings = new THREE.Group(), side = new THREE.Group(), rockets = new THREE.Group(), armour = new THREE.Group();
    for (const s of [-1, 1]) {
      wings.add(box(.5, .4, 1.6, iron, s * 1.45, 1.05, -.6), cylinder(.08, 1.2, iron, s * 1.45, 1.05, -1.6).rotateX(Math.PI / 2));
      side.add(box(.6, .35, .5, iron, s * 1.55, .9, .5), cylinder(.07, .8, iron, s * 1.95, .9, .5).rotateZ(Math.PI / 2));
      rockets.add(box(.55, .5, 1.1, raiderRed, s * .55, 2.05, .9));
      armour.add(box(.12, .7, 3.4, rust, s * 1.32, .7, 0));
    }
    armour.add(box(2.2, .5, .14, rust, 0, .7, -2.35));
    group.add(wings, side, rockets, armour);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.05, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({color: PLAYER_RING[index], transparent: true, opacity: .7, depthWrite: false, toneMapped: false}));
    ring.position.y = .15;
    group.add(ring);
    const shield = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16),
      new THREE.MeshBasicMaterial({color: 0x9ad8ff, transparent: true, opacity: .22, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending}));
    shield.position.y = 1.2;
    group.add(shield);
    const materials = ownMaterials(body);
    if (index === 1) for (const material of materials) { material.userData.base?.multiply(new THREE.Color(.75, .95, 1.25)); material.color?.copy(material.userData.base); }
    group.userData = {body, wings, side, rockets, armour, shield, materials};
    group.rotation.y = Math.PI;
    group.scale.setScalar(SCALE.car);
    return group;
  }
  function dressCar(group, up) {
    const parts = group.userData;
    parts.wings.visible = up.wings > 0;
    parts.side.visible = up.side > 0;
    parts.rockets.visible = up.rockets > 0;
    parts.armour.visible = up.armour > 0;
  }

  // A stranded person, waving, with a ring on the ground that fills as the car takes them in.
  function person(id) {
    const group = new THREE.Group();
    const made = assets.body(id % 2 ? 'walker2' : 'walker1');
    if (made) {
      made.object.scale.setScalar(SCALE.person);
      made.object.rotation.y = Math.PI * .1;
      group.add(made.object);
      const arm = made.object.getObjectByName('upper_arm.R'), fore = made.object.getObjectByName('forearm.R');
      group.userData.arm = arm;
      group.userData.fore = fore;
      group.userData.rest = arm ? arm.rotation.clone() : null;
    }
    const radius = RESCUE.radius * POINT;
    const green = (opacity, extra = {}) => new THREE.MeshBasicMaterial({color: 0x7affc8, transparent: true, opacity, depthWrite: false, toneMapped: false, ...extra});
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - .55, radius, 48).rotateX(-Math.PI / 2), green(.75));
    ring.position.y = .3;
    ring.renderOrder = 2;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius - .55, 48).rotateX(-Math.PI / 2), green(.35));
    fill.position.y = .25;
    fill.renderOrder = 2;
    // A soft column of light over them, so a stranded person is found at a glance, and still seen under the car.
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.6, 14, 20, 1, true).translate(0, 7, 0),
      green(.18, {side: THREE.DoubleSide, blending: THREE.AdditiveBlending}));
    beam.renderOrder = 3;
    group.add(ring, fill, beam);
    group.userData.ring = ring;
    group.userData.fill = fill;
    return group;
  }

  // The bosses, built from The Duel's models where it has them; each part is its own group, where the rules put it.
  function bossObject(kind) {
    const def = BOSSES[kind], group = new THREE.Group(), parts = new Map();
    const at = (part, object) => { object.position.set(part.dx * POINT, 0, part.dy * POINT); group.add(object); parts.set(part.id, object); };
    // A part's own size on the ground, in metres, from its hit box.
    const size = part => [part.halfWidth * 2 * POINT, part.halfHeight * 2 * POINT];
    // A gun mount out on the boss's outriggers, each with its own shape, as big as its hit box: a ring of sandbags round
    // The Duel's Gunn turret, a plated cupola with twin barrels, or a bolted drum with the turret on its lid. It stands
    // on a rusted plate `lift` up, where the trusses hold it.
    const mount = (part, style, lift) => {
      const [w, d] = size(part), r = Math.min(w, d) * .42, p = new THREE.Group();
      let gun = false;
      p.add(cylinder(r * 1.08, .3, rust, 0, lift, 0, 10));
      const head = model('turret', w * .5 / .97);
      if (style === 0) {
        p.add(sandbags(r * .9, lift + .55, r * .8, lift + 1.25, .82, 1.1, 5));
        head.position.y = lift + .3;
        gun = true;
      } else if (style === 1) {
        p.add(cylinder(r * .9, .6, rust, 0, lift + .45, 0, 12));
        const dome = new THREE.Mesh(new THREE.SphereGeometry(r * .82, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), plate);
        dome.position.y = lift + .7;
        p.add(dome, box(r * .7, .5, r * .5, iron, 0, lift + .9 + r * .55, r * .35));
        for (const side of [-1, 1]) p.add(cylinder(.22, r * 1.3, iron, side * r * .22, lift + .9 + r * .4, r * 1.05, 8).rotateX(Math.PI / 2));
      } else {
        p.add(cylinder(r * .78, 2.2, rust, 0, lift + 1.25, 0, 9), cylinder(r * .84, .3, iron, 0, lift + .4, 0, 9), cylinder(r * .84, .3, iron, 0, lift + 2.2, 0, 9));
        for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI * 2; p.add(box(.3, .3, .3, iron, Math.sin(a) * r * .86, lift + 1.3, Math.cos(a) * r * .86)); }
        head.position.y = lift + 2.35;
        gun = true;
      }
      const melded = meld(p);
      if (gun) melded.add(head);
      return melded;
    };
    // An open truss of two thin rusted rods with ties between them, from `x0` out to `x1`, `lift` up, at depth `z`: the
    // ground shows through it.
    const truss = (x0, x1, lift, z, gap = 1.4) => {
      const t = new THREE.Group(), long = Math.abs(x1 - x0), mid = (x0 + x1) / 2;
      for (const side of [-1, 1]) t.add(cylinder(.16, long, rust, mid, lift, z + side * gap / 2, 6).rotateZ(Math.PI / 2));
      const ties = Math.max(2, Math.round(long / 2.5));
      for (let i = 0; i <= ties; i++) t.add(box(.16, .16, gap, iron, x0 + (x1 - x0) * i / ties, lift, z));
      return meld(t);
    };
    // A war rig: the Longhaul towing the convoy tanker on its A-frame (the Longhaul in front, towards the player),
    // the pair as long as `depth`. `top` is the height of the tanker's back.
    let top = 0;
    const rig = (x, depth) => {
      const r = new THREE.Group();
      const truck = model('truck', 1), tanker = model('tanker', 1);
      const boxOf = object => { object.updateMatrixWorld(true); return new THREE.Box3().setFromObject(object); };
      const along = boxOf(truck).getSize(new THREE.Vector3()).z + boxOf(tanker).getSize(new THREE.Vector3()).z;
      const scale = along > 0 ? depth / along : 1;
      let back = -depth / 2;
      for (const object of [tanker, truck]) {
        object.scale.setScalar(scale);
        const b = boxOf(object), centre = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
        object.position.set(-centre.x, -b.min.y, back - b.min.z);
        if (object === tanker) top = Math.max(top, size.y);
        back += size.z;
        r.add(object);
      }
      r.position.x = x;
      return r;
    };
    if (kind === 'rig' || kind === 'doubleRig') {
      const depth = def.halfHeight * 2 * POINT, double = kind === 'doubleRig', rigs = double ? [-14.4, 14.4] : [0];
      for (const x of rigs) group.add(rig(x, depth * (double ? .85 : .95)));
      const lift = double ? 4.5 : 2.5;
      let style = 0;
      for (const part of def.parts) {
        const x = part.dx * POINT, z = part.dy * POINT, [w, d] = size(part);
        if (part.id === 'core') {
          // The gun deck: a plated cupola with twin guns on the tanker's back (between the two tankers, on the double
          // rig, slung on trusses), small enough that the Longhaul's cab and the round tank show round it.
          const core = new THREE.Group(), r = Math.min(w, d) * .16, y = top + .1;
          if (double) for (const side of [-1, 1]) group.add(truss(rigs[0], rigs[1], y, z + side * r * 1.1, .9));
          core.add(cylinder(r * 1.15, .35, iron, 0, y + .15, 0, 12), cylinder(r * 1.05, .7, rust, 0, y + .6, 0, 12));
          const dome = new THREE.Mesh(new THREE.SphereGeometry(r * .95, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), plate);
          dome.position.y = y + .9;
          core.add(dome);
          for (const side of [-1, 1]) core.add(cylinder(.3, r * 1.6, iron, side * r * .3, y + 1 + r * .4, r * 1.2, 8).rotateX(Math.PI / 2));
          at(part, meld(core));
        } else {
          // Out from the nearest rig to the mount.
          const from = rigs.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
          group.add(truss(from, x, lift + .15, z));
          at(part, mount(part, style++ % 3, lift));
        }
      }
    } else if (kind === 'gunship') {
      const heli = model('heli', SCALE.gunship);
      group.add(heli);
      for (const part of def.parts) {
        const [w, d] = size(part), p = new THREE.Group(), x = part.dx * POINT;
        if (part.id === 'tail') {
          // A long fuel tank slung under the tail boom on two straps.
          const tank = cylinder(w * .3, d * .85, fuel, 0, 1.6, 0, 14).rotateX(Math.PI / 2);
          p.add(tank);
          for (const k of [-.28, .28]) p.add(cylinder(w * .32, .3, iron, 0, 1.6, k * d, 14).rotateX(Math.PI / 2), box(.2, 1.6, .2, iron, 0, 2.8, k * d));
          p.add(cylinder(w * .31, .5, raiderRed, 0, 1.6, d * .05, 14).rotateX(Math.PI / 2));
        } else if (part.id === 'core') {
          // A gun gondola slung under the nose on a boom and two long cables: a rusted tub, a gunner in it and twin guns.
          // It hangs low, so from the camera it shows clear of the canopy.
          const ahead = d * .6, y = -4.4;
          p.add(box(.6, .5, ahead, iron, 0, 1, ahead / 2), cylinder(.08, 5.2, iron, -.5, y + 3, ahead), cylinder(.08, 5.2, iron, .5, y + 3, ahead));
          p.add(cylinder(w * .13, 1.1, rust, 0, y, ahead, 9));
          const rail = new THREE.Mesh(new THREE.TorusGeometry(w * .13, .1, 4, 16).rotateX(Math.PI / 2), iron);
          rail.position.set(0, y + .6, ahead);
          p.add(rail, box(.7, .8, .5, leather, 0, y + .8, ahead - .3));
          p.add(new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 6), bone).translateY(y + 1.4).translateZ(ahead - .2));
          for (const side of [-1, 1]) p.add(cylinder(.14, 2.6, iron, side * .3, y + .7, ahead + w * .13 + .8, 8).rotateX(Math.PI / 2));
        } else {
          // A stub wing out from the body to a rocket pod hung under its tip: the pod's face shows its tubes.
          const wing = box(Math.abs(x), .3, 2.2, drab, -x / 2, 3.2, 0);
          const pod = cylinder(w * .18, d * .8, drab, 0, 2.2, 0, 12).rotateX(Math.PI / 2);
          const face = new THREE.Mesh(new THREE.CircleGeometry(w * .18, 12), tubes());
          face.position.set(0, 2.2, d * .4 + .02);
          p.add(wing, pod, face, box(.3, .8, d * .3, iron, 0, 2.8, 0), cylinder(w * .19, .5, raiderRed, 0, 2.2, -d * .2, 12).rotateX(Math.PI / 2));
        }
        at(part, p);
      }
      group.userData.flies = true;
    } else {
      // Ratchet's gate on its crawler: a wall of the Rustwall's weathered planks, drawn in code, with a tower at each
      // end and the door between, its boards under old red paint.
      const wide = def.halfWidth * 2 * POINT;
      group.add(box(wide, 5, 3, planks(wide / 5, 1), 0, 2.5, -1.5), box(wide + 2, 1, 6, iron, 0, .5, -1.5));
      for (let i = -12; i <= 12; i++) group.add(box(.3, 5.4, .3, iron, i * wide / 26, 2.9, .05));
      for (const part of def.parts) {
        const [w, d] = size(part), p = new THREE.Group();
        if (part.id === 'door') {
          p.add(box(w * .9, 6.4, 1.6, planks(w * .9 / 6, 1, true), 0, 3.2, .6));
          for (const y of [1.2, 5.2]) p.add(box(w * .92, .35, 1.7, iron, 0, y, .62));
          for (const x of [-.44, 0, .44]) p.add(box(.35, 6.6, 1.7, iron, x * w, 3.3, .62));
        } else { p.add(box(w * .8, 10, d * .7, planks(1, 2), 0, 5, 0), box(w * .9, .8, d * .8, iron, 0, 10.4, 0)); const head = model('turret', w * .5 / .97); head.position.y = 10.8; p.add(head); }
        at(part, p);
      }
    }
    group.traverse(item => { if (item.isMesh) { item.castShadow = true; item.receiveShadow = true; } });
    const materials = new Map();
    for (const [id, object] of parts) materials.set(id, ownMaterials(object));
    group.userData = {...group.userData, parts, materials, dead: new Set()};
    return group;
  }

  // ----- the camera: high over the field and a little behind it, the field's near edge across the window and its far
  // edge at the top (or the whole field in view, in a tall window).
  let width = 0, height = 0, ratio = Math.min(win.devicePixelRatio || 1, 2), most = ratio;
  const view = {target: new THREE.Vector3(), distance: 100, shake: 0};
  const corners = [[-HALF_W, -HALF_H], [HALF_W, -HALF_H], [-HALF_W, HALF_H], [HALF_W, HALF_H]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  function place(target, distance) {
    camera.position.set(target.x, target.y + Math.cos(TILT) * distance, target.z + Math.sin(TILT) * distance);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
  }
  function fits(target, distance) {
    place(target, distance);
    let top = -9, bottom = 9, edge = 0;
    for (const corner of corners) {
      const p = corner.clone().project(camera);
      top = Math.max(top, p.y); bottom = Math.min(bottom, p.y); edge = Math.max(edge, Math.abs(p.x));
    }
    return {top, bottom, edge};
  }
  function fit() {
    width = win.innerWidth || 1280;
    height = win.innerHeight || 800;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = FOV;
    camera.near = 20;
    camera.far = 600;
    camera.updateProjectionMatrix();
    // The nearest camera that keeps all four corners in the window, the field's middle moved to sit midway between its
    // top and bottom on the screen.
    const target = new THREE.Vector3();
    let distance = 100;
    for (let round = 0; round < 6; round++) {
      let low = 20, high = 900;
      for (let i = 0; i < 40; i++) {
        const mid = (low + high) / 2, f = fits(target, mid);
        if (f.top <= 1 && f.bottom >= -1 && f.edge <= 1) high = mid; else low = mid;
      }
      distance = high;
      const f = fits(target, distance);
      target.z -= (f.top + f.bottom) / 2 * HALF_H * .9;
    }
    view.target.copy(target);
    view.distance = distance;
    place(view.target, view.distance);
  }
  fit();
  win.addEventListener('resize', fit);

  // Holding the frame time, as Junk Giant does: a lower resolution while frames come slowly, then lighter shadows.
  const pace = {sum: 0, count: 0, since: 0, last: null, lightShadows: false};
  function holdFrameTime(now) {
    if (pace.last != null) { const ms = now - pace.last; if (ms < 1000) { pace.sum += ms; pace.count++; } }
    pace.last = now;
    if (now - pace.since < 1500 || pace.count < 5) return;
    const mean = pace.sum / pace.count;
    pace.sum = pace.count = 0;
    pace.since = now;
    if (mean > 19 && ratio > .67) { ratio = Math.max(.67, ratio * .85); fit(); }
    else if (mean > 19 && !pace.lightShadows) {
      pace.lightShadows = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    } else if (mean < 15 && ratio < most) { ratio = Math.min(most, ratio * 1.1); fit(); }
  }

  // Where a boss's shot-away parts are, for the look: the same few places used again each frame.
  const smokeSpots = Array.from({length: 12}, () => new THREE.Vector3()), smoking = [];

  // ----- a stage's land.
  let land = null;
  function setLand(name) {
    if (land === name) return;
    land = name;
    look.setLand(name);
    rockMaterial.color.set(name === 'salt' ? 0xe8e2d8 : name === 'ash' ? 0x2e2a28 : 0x7a6a5a);
    embers.visible = name === 'ash';
    for (const wreck of wrecks) scene.remove(wreck.object);
    wrecks.length = 0;
    if (name === 'road' || name === 'ash') {
      for (let i = 0; i < 6; i++) {
        const object = model(i % 2 ? 'buggy' : 'rattler', 1);
        object.traverse(item => { if (item.isMesh) item.material = rust; });
        object.rotation.set(0, hash(i, 3) * 6, hash(i, 4) > .5 ? Math.PI * .5 : 0);
        scene.add(object);
        wrecks.push({object, along: i * LOOP / 6 + 20});
      }
    }
  }
  const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), scaleV = new THREE.Vector3(), spot = new THREE.Vector3(), euler = new THREE.Euler();
  function scrollLand(scroll) {
    const metres = scroll * POINT;
    const props = LANDS[land]?.props;
    for (let i = 0; i < PROPS; i++) {
      const along = i / PROPS * LOOP + metres, lap = Math.floor(along / LOOP), z = along - lap * LOOP - LOOP * .72;
      const outside = hash(i, lap * 7) < .55;
      const side = hash(i, lap * 3) < .5 ? -1 : 1;
      const x = outside ? side * (HALF_W + 4 + hash(i, lap * 5) * 50) : (hash(i, lap * 11) - .5) * HALF_W * 1.8;
      const size = (outside ? 1.2 + hash(i, lap) * 3.2 : .4 + hash(i, lap) * .9) * (props === 'salt' ? .6 : 1);
      spot.set(x, size * .3 + (outside ? .6 : 0), z);
      euler.set(hash(i, 9), hash(i, lap * 13) * 6, hash(i, 2));
      scaleV.set(size, size * (props === 'salt' ? .25 : .7), size);
      rocks.setMatrixAt(i, matrix.compose(spot, quaternion.setFromEuler(euler), scaleV));
      spot.set(x * .7 + 3, .3, z + 4);
      scaleV.setScalar(.6 + hash(i, lap * 17) * .8);
      embers.setMatrixAt(i, matrix.compose(spot, quaternion.identity(), scaleV));
    }
    rocks.instanceMatrix.needsUpdate = true;
    embers.instanceMatrix.needsUpdate = true;
    for (const wreck of wrecks) {
      const along = wreck.along + metres, lap = Math.floor(along / LOOP);
      wreck.object.position.set((hash(wreck.along, lap) < .5 ? -1 : 1) * (HALF_W + 6 + hash(lap, wreck.along) * 24), .2, along - lap * LOOP - LOOP * .72);
    }
  }

  // ----- each frame.
  let lastClock = 0;
  const shown = new THREE.Object3D();
  function frame(go, events, clock, now) {
    const dt = Math.max(0, Math.min(.1, clock - lastClock));
    lastClock = clock;
    // While the go stands still (paused by the cabinet) the picture does too, at the same resolution: the frame time is
    // held only while the clock runs, as Junk Giant does (a pause changed the resolution when the laptop was busy).
    if (dt > 0) holdFrameTime(now); else pace.last = null;
    const stage = STAGES[(go.garage?.stage ?? go.stage) - 1];
    setLand(stage.ground);
    scrollLand(go.scroll);

    // The blasts are the look's; here they only shake the camera.
    for (const event of events) {
      if (event.type === 'bossPart') view.shake = .35;
      else if (event.type === 'bossDown') view.shake = .8;
      else if (event.type === 'carHit') view.shake = Math.max(view.shake, .25);
      else if (event.type === 'carDown') view.shake = .6;
    }

    // The player's cars.
    const garage = go.phase === 'garage';
    for (const [kind, objects] of powerPools) {
      const pickups = go.pickups.filter(pickup => pickup.kind === kind);
      objects.forEach((object, index) => {
        const pickup = pickups[index]; object.visible = !!pickup && !garage;
        if (!object.visible) return;
        object.position.set(wx(pickup.x), 0, wz(pickup.y));
        object.children[0].rotation.y = clock * .8 + pickup.id;
        object.children[1].position.y = 4 + .35 * Math.sin(clock * 5 + pickup.id);
        object.children[2].scale.setScalar(.9 + .1 * Math.sin(clock * 6 + pickup.id));
      });
    }
    collectRings.forEach((ring, index) => {
      const car = go.cars[index]; ring.visible = !!car && car.alive && car.powerFlash > 0 && !garage;
      if (!ring.visible) return;
      ring.position.set(wx(car.x), .3, wz(car.y)); ring.scale.setScalar(1 + (1 - car.powerFlash / .8) * 3);
      ring.material.color.set(POWER_COLOURS[car.powerKind]); ring.material.opacity = car.powerFlash / .8;
    });
    for (let i = 0; i < 2; i++) {
      const car = go.cars[i];
      if (car && !drawn.cars[i]) { drawn.cars[i] = playerCar(i); scene.add(drawn.cars[i]); }
      const object = drawn.cars[i];
      if (!object) continue;
      object.visible = !!car && (car.alive || garage) && !(i === 1 && garage);
      if (!object.visible) continue;
      const up = driverProgress(go, car.index).up;
      dressCar(object, {...up, rockets: Math.max(up.rockets, car.power.rocket)});
      if (garage) {
        object.position.set(0, 0, 0);
        object.rotation.set(0, Math.PI + clock * .5, 0);
        object.userData.shield.visible = false;
        lit(object.userData.materials, 0);
        continue;
      }
      object.position.set(wx(car.x), 0, wz(car.y));
      object.rotation.set(0, Math.PI, -car.vx / CAR.speed * .08);
      object.userData.shield.visible = car.shield > 0;
      // Hit: a short bright blink; then, while nothing can hurt it, the car flickers.
      const blink = car.hurt > 0 ? (Math.floor(clock * 18) % 2 ? .6 : .1) : 0;
      lit(object.userData.materials, blink);
      object.visible = !(car.invulnerable > 0 && car.hurt <= 0 && Math.floor(clock * 14) % 2);
    }

    // The raiders.
    const seen = new Set();
    for (const enemy of go.enemies) {
      seen.add(enemy.id);
      let item = drawn.enemies.get(enemy.id);
      if (!item) {
        const object = enemyObject(enemy.kind);
        item = {object, materials: ownMaterials(object), kind: enemy.kind, last: {x: enemy.x, y: enemy.y}};
        scene.add(object);
        drawn.enemies.set(enemy.id, item);
      }
      const o = item.object, vx = enemy.x - item.last.x, vy = enemy.y - item.last.y;
      o.position.set(wx(enemy.x), 0, wz(enemy.y));
      if (enemy.kind === 'turret') {
        const target = go.cars.find(car => car.alive);
        if (target && o.userData.head) o.userData.head.rotation.y = Math.atan2(wx(target.x) - o.position.x, wz(target.y) - o.position.z);
      } else if (Math.hypot(vx, vy) > .01) o.rotation.y = Math.atan2(vx, vy);
      item.last = {x: enemy.x, y: enemy.y};
      lit(item.materials, enemy.hit > 0 ? .7 : 0);
    }
    for (const [id, item] of drawn.enemies) if (!seen.has(id)) { scene.remove(item.object); drawn.enemies.delete(id); }

    // The boss.
    smoking.length = 0;
    if (go.boss && (drawn.bossKind !== go.boss.kind || !drawn.boss)) {
      if (drawn.boss) scene.remove(drawn.boss);
      drawn.boss = bossObject(go.boss.kind);
      drawn.bossKind = go.boss.kind;
      scene.add(drawn.boss);
    }
    if (drawn.boss) {
      const boss = go.boss;
      if (!boss) { scene.remove(drawn.boss); drawn.boss = null; drawn.bossKind = null; }
      else {
        const flies = drawn.boss.userData.flies;
        drawn.boss.position.set(wx(boss.x), flies ? 9 + Math.sin(clock * 2) * .4 : 0, wz(boss.y));
        drawn.boss.rotation.set(flies ? .05 : 0, 0, flies ? Math.cos(boss.age * boss.def.swayRate) * -.12 : 0);
        drawn.boss.updateMatrixWorld(true);
        for (const part of boss.parts) {
          const object = drawn.boss.userData.parts.get(part.id), dead = drawn.boss.userData.dead;
          if (!part.alive && !dead.has(part.id)) { dead.add(part.id); object.visible = false; }
          // Where a part was shot away, the look keeps it burning.
          if (!part.alive && smoking.length < smokeSpots.length) smoking.push(drawn.boss.localToWorld(smokeSpots[smoking.length].copy(object.position)));
          lit(drawn.boss.userData.materials.get(part.id), part.hit > 0 ? .7 : 0);
        }
        // A boss shot down goes up in its blasts, and is gone.
        drawn.boss.visible = !boss.down && go.phase !== 'garage';
      }
    }

    // The stranded people.
    const here = new Set();
    for (const p of go.people) {
      here.add(p.id);
      let object = drawn.people.get(p.id);
      if (!object) { object = person(p.id); scene.add(object); drawn.people.set(p.id, object); }
      object.position.set(wx(p.x), 0, wz(p.y));
      const {arm, fore, rest, ring, fill} = object.userData;
      if (arm && rest) { arm.rotation.set(rest.x, rest.y, rest.z + 2.4 + Math.sin(clock * 9 + p.id) * .5); if (fore) fore.rotation.z = .6 + Math.sin(clock * 9 + p.id) * .4; }
      const share = Math.min(1, p.progress / RESCUE.seconds);
      fill.scale.setScalar(Math.max(.01, share));
      ring.material.opacity = .45 + .35 * Math.abs(Math.sin(clock * 4 + p.id));
    }
    for (const [id, object] of drawn.people) if (!here.has(id)) { scene.remove(object); drawn.people.delete(id); }

    // Rockets, stars and cards. The look draws the shots.
    let rockets = 0;
    for (const bullet of go.bullets) {
      if (bullet.kind !== 'rocket' || rockets >= 40) continue;
      shown.position.set(wx(bullet.x), 1.6, wz(bullet.y));
      shown.rotation.set(0, Math.atan2(bullet.vx, bullet.vy), 0);
      shown.scale.setScalar(.8);
      shown.updateMatrix();
      rocketMesh.setMatrixAt(rockets++, shown.matrix);
    }
    rocketMesh.count = rockets;
    rocketMesh.instanceMatrix.needsUpdate = true;
    let stars = 0;
    for (const star of go.stars) {
      if (stars >= MOST) break;
      shown.position.set(wx(star.x), 1.2 + Math.sin(clock * 6 + star.id) * .2, wz(star.y));
      shown.rotation.set(-Math.PI / 2 + .5, 0, clock * 4 + star.id);
      shown.scale.setScalar(.85);
      shown.updateMatrix();
      starMesh.setMatrixAt(stars++, shown.matrix);
    }
    starMesh.count = stars;
    starMesh.instanceMatrix.needsUpdate = true;
    let cards = 0;
    for (const card of go.cards) {
      if (cards >= 20) break;
      shown.position.set(wx(card.x), 1.6, wz(card.y));
      shown.rotation.set(.4, clock * 3, 0);
      shown.scale.setScalar(1.2);
      shown.updateMatrix();
      cardMesh.setMatrixAt(cards, shown.matrix);
      cardMesh.setColorAt(cards++, CARD_COLOURS[card.kind]);
    }
    cardMesh.count = cards;
    cardMesh.instanceMatrix.needsUpdate = true;
    if (cardMesh.instanceColor) cardMesh.instanceColor.needsUpdate = true;

    // The camera: the play view, shaken a little by hits and blasts; in the garage, close round the car.
    view.shake = Math.max(0, view.shake - dt);
    if (garage) {
      // The car stands on the left of the window, the garage's list on the right.
      const turn = .7;
      camera.position.set(Math.sin(turn) * 26 + 6, 12, Math.cos(turn) * 26);
      camera.lookAt(6.5, 1, 0);
      camera.near = 1;
      camera.updateProjectionMatrix();
    } else {
      if (camera.near !== 20) { camera.near = 20; camera.updateProjectionMatrix(); }
      const s = view.shake * 1.2;
      place(new THREE.Vector3(view.target.x + Math.sin(clock * 53) * s, 0, view.target.z + Math.cos(clock * 47) * s), view.distance);
    }
    look.frame(go, events, clock, camera, smoking);
    renderer.render(scene, camera);
  }
  async function warmUp() {
    // Every kind of thing once, so no shader is built in play.
    const temp = [playerCar(0), playerCar(1), bike(), turret(), model('buggy', 1), model('truck', 1), person(1), person(2)];
    for (const kind of Object.keys(BOSSES)) temp.push(bossObject(kind));
    temp.forEach((object, i) => { object.position.set((i - temp.length / 2) * 6, 0, 0); scene.add(object); });
    // The first stage's land is painted now; the look paints the others a little in each frame, before their stages.
    look.prepare();
    setLand(STAGES[0].ground);
    try { await (renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera)); } catch {}
    for (const object of temp) scene.remove(object);
    land = null;
  }

  return {
    renderer, assets, scene,
    async prepare() {
      try { await assets.first(); } finally { await warmUp(); }
    },
    frame,
    // A new go: its things are numbered from 1 again, so everything drawn for the last one goes.
    reset() {
      for (const item of drawn.enemies.values()) scene.remove(item.object);
      for (const object of drawn.people.values()) scene.remove(object);
      drawn.enemies.clear();
      drawn.people.clear();
      if (drawn.boss) scene.remove(drawn.boss);
      drawn.boss = null;
      drawn.bossKind = null;
      look.reset();
    },
    // Where a point of the field is on the window, in pixels (for the words over the picture).
    screenOf(x, y, lift = 0) {
      const p = new THREE.Vector3(wx(x), lift, wz(y)).project(camera);
      return {x: (p.x + 1) / 2 * width * ratio, y: (1 - p.y) / 2 * height * ratio};
    },
    // The look's own figures are gathered only when they are read (the game reads the sizes every frame).
    stats: () => ({get look() { return look.stats(); }, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio, width, height,
      textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries}),
  };
}
