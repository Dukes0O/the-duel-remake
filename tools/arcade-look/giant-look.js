// ARCADE-GAMES-LOOK, Junk Giant's new look for the look plan's test scene (docs/board/looks/arcade-games-look/plan.md):
// everything the plan adds over the game's own picture, drawn from the rules' go and the events of its steps. A
// painted sky for each place with a sun, lit clouds and far smoke; a light from behind that rims the monsters and the
// buildings; an asphalt street with its paint, patches and kerb; lamp posts and sagging wires between the buildings
// and low junk along the near kerb; fire and soot in smashed windows; headlamps, the helicopter's searchlight; a soft
// shadow, dust at the feet and glowing eyes for the monsters; and the Giant's back, which the player sees whenever he
// climbs (Kyle's choice: on a wall he faces the wall): a boiler with a firebox, a valve and two smoking stacks.
// Lengths are the game's points (a quarter of a metre): x along the street, y up, z towards the camera.
// It changes no rule and reads no game file: the test page (giant-trial.js) lays it over the game's scene.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {beam, createChunks, createPool, fireBall, paint, puff, scorch, seeded, softDot} from './fx.js';

const MONSTER_Z = 10, CAR_Z = 46, HELI_Z = 26;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

// Each place's sky: its colours from the top down to the horizon, where its sun stands (across, up, both 0 to 1),
// the colour of its clouds' lit undersides, and the far hills' colours in its air.
const SKIES = {
  'TIN TOWN': {bands: ['#1a2a5c', '#4a4a86', '#b8607a', '#f09a5c', '#ffd896'], sun: [.75, .2], glow: '255,206,140', cloud: ['66,50,92', '255,158,98'], hills: [0x6a5470, 0x94605a],
    key: 0xffc890, fill: 0x9ab0e0, floor: 0x7a5a48, haze: 0xd8a090, sunColour: 0xffd09a, dirt: 0x7c6454},
  'THE DEAD MALL': {bands: ['#1e4c8c', '#3e78b4', '#7eaed2', '#bcd6de', '#ece8d4'], sun: [.28, .7], glow: '255,250,232', cloud: ['252,252,248', '132,150,170'], hills: [0x74869a, 0x9c9a8c],
    key: 0xfff0d8, fill: 0xb8d0f0, floor: 0x8a8070, haze: 0xccd8d8, sunColour: 0xfff2dc, dirt: 0x8c8678},
  'RATCHETS WALL': {bands: ['#141030', '#3a2058', '#8a3058', '#e06030', '#ffb85c'], sun: [.2, .1], glow: '255,160,84', cloud: ['46,30,64', '255,120,58'], hills: [0x4a3450, 0x70403c],
    key: 0xffa060, fill: 0x8a8ad0, floor: 0x6a4434, haze: 0xb8684e, sunColour: 0xffb478, dirt: 0x6c4838},
  'THE BONEYARD': {bands: ['#1e5a84', '#4a8ca8', '#94b8a8', '#d8d8a4', '#f6ecc0'], sun: [.62, .5], glow: '255,246,200', cloud: ['255,248,216', '122,148,142'], hills: [0x628078, 0x96926c],
    key: 0xfff4d0, fill: 0xa8d0d8, floor: 0x8a8060, haze: 0xd8d8b0, sunColour: 0xfff4d0, dirt: 0x948a68},
};

// A soft blob: full in the middle, gone at its edge, as wide as `rx` and as tall as `ry`.
function blob(ctx, x, y, rx, ry, colour, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.scale(rx / ry, 1);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
  g.addColorStop(0, `rgba(${colour},${alpha})`); g.addColorStop(.55, `rgba(${colour},${alpha * .45})`); g.addColorStop(1, `rgba(${colour},0)`);
  ctx.fillStyle = g; ctx.fillRect(-ry, -ry, ry * 2, ry * 2);
  ctx.restore();
}
// The sky fills the camera's view: the horizon lies this far down the picture.
const HORIZON = .46;
function skyPicture(doc, look, seed) {
  return paint(doc, 2048, 1152, (ctx, w, h) => {
    const rand = seeded(seed), floor = h * HORIZON, g = ctx.createLinearGradient(0, 0, 0, floor);
    look.bands.forEach((colour, i) => g.addColorStop(Math.pow(i / (look.bands.length - 1), .8), colour));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // The sun: a wide glow, a nearer glow, a small hot disc.
    const sx = look.sun[0] * w, sy = floor * (1 - look.sun[1]);
    blob(ctx, sx, sy, h * 1.1, h * .8, look.glow, .34);
    blob(ctx, sx, sy, h * .34, h * .3, look.glow, .5);
    blob(ctx, sx, sy, h * .09, h * .09, '255,252,236', .95);
    ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.arc(sx, sy, h * .017, 0, TAU); ctx.fill();
    // Clouds: long ragged bars, big overhead and thin towards the horizon. Each is many soft blobs in its body colour,
    // then its other colour along its underside, stronger near the sun.
    for (let row = 0; row < 7; row++) {
      const t = row / 6, y = floor * (.07 + .8 * Math.pow(t, .75)), thick = h * (.034 - t * .024), count = 2 + Math.floor(rand() * 3);
      for (let c = 0; c < count; c++) {
        const cx = rand() * w, long = w * (.1 + rand() * .2) * (1.2 - t * .4), lumps = 5 + Math.floor(rand() * 5), tilt = (rand() - .5) * .04;
        for (let i = 0; i < 110; i++) {
          const u = rand(), x = cx + (u - .5) * long, shape = Math.sin(u * Math.PI) * (.55 + .45 * Math.sin(u * lumps * 3 + c));
          const r = thick * (.5 + rand() * .7) * Math.max(.15, shape), yy = y + (x - cx) * tilt + (rand() - .5) * thick * .7;
          blob(ctx, x, yy, r * (3 + rand() * 3), r, look.cloud[0], .13);
        }
        for (let i = 0; i < 70; i++) {
          const u = rand(), x = cx + (u - .5) * long * .92, shape = Math.sin(u * Math.PI);
          const r = thick * (.25 + rand() * .3) * Math.max(.15, shape), near = 1 - Math.min(1, Math.hypot(x - sx, y - sy) / (w * .55));
          blob(ctx, x, y + (x - cx) * tilt + thick * (.4 + rand() * .3), r * (4 + rand() * 4), r, look.cloud[1], .06 + near * .16);
        }
      }
    }
    // Far smoke from the town's stacks, leaning with the wind.
    for (let i = 0; i < 3; i++) {
      const x = w * (.3 + rand() * .4), lean = 120 + rand() * 160;
      for (let k = 0; k < 90; k++) { const u = k / 90, r = 8 + u * 60;
        blob(ctx, x + u * u * lean + (rand() - .5) * r * .6, floor - u * floor * .5, r, r, '40,32,44', (look.sun[1] > .4 ? .02 : .05) * (1 - u)); }
    }
    // A few birds.
    ctx.globalAlpha = .7; ctx.strokeStyle = '#1c1624'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { const x = w * (.3 + rand() * .4), y = floor * (.3 + rand() * .4), s = 5 + rand() * 5;
      ctx.beginPath(); ctx.moveTo(x - s, y - s * .4); ctx.quadraticCurveTo(x - s * .4, y - s * .7, x, y); ctx.quadraticCurveTo(x + s * .4, y - s * .7, x + s, y - s * .4); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // Dust in the air along the horizon.
    const haze = ctx.createLinearGradient(0, floor * .7, 0, floor);
    haze.addColorStop(0, `rgba(${look.glow},0)`); haze.addColorStop(1, `rgba(${look.glow},.45)`);
    ctx.fillStyle = haze; ctx.fillRect(0, floor * .7, w, h);
  });
}

// The street: old asphalt, its patches, cracks, a worn double line, tyre marks and drain covers; it repeats every 256
// points along the street.
const roadPicture = doc => paint(doc, 2048, 400, (ctx, w, h) => {
  const rand = seeded(91);
  ctx.fillStyle = '#26242a'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const t = 24 + rand() * 40; ctx.fillStyle = `rgba(${t + 2},${t + 2},${t + 8},${.25 + rand() * .4})`; ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 2); }
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(${12 + rand() * 16},${12 + rand() * 14},${16 + rand() * 16},.75)`; const x = rand() * w, y = rand() * h; ctx.fillRect(x, y, 60 + rand() * 220, 30 + rand() * 90); }
  ctx.strokeStyle = 'rgba(12,10,12,.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) { let x = rand() * w, y = rand() * h; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += (rand() - .5) * 90; y += (rand() - .5) * 60; ctx.lineTo(x, y); } ctx.stroke(); }
  // Tyre marks along the lanes.
  for (const y of [h * .2, h * .32, h * .68, h * .8]) { const g = ctx.createLinearGradient(0, y - 14, 0, y + 14);
    g.addColorStop(0, 'rgba(14,12,14,0)'); g.addColorStop(.5, 'rgba(14,12,14,.4)'); g.addColorStop(1, 'rgba(14,12,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, y - 14, w, 28); }
  // The paint: a double yellow line, worn through; white lines at the edges.
  for (let x = 0; x < w; x += 6) for (const [y, colour] of [[h * .48, '#d8b040'], [h * .53, '#d8b040'], [h * .04, '#d8d2c4'], [h * .955, '#d8d2c4']]) {
    if (rand() < .3) continue; ctx.globalAlpha = .35 + rand() * .5; ctx.fillStyle = colour; ctx.fillRect(x, y, 6, h * .016); }
  ctx.globalAlpha = 1;
  for (const x of [w * .2, w * .7]) { ctx.fillStyle = '#1c1a1e'; ctx.beginPath(); ctx.ellipse(x, h * .3, 34, 22, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5a5458'; ctx.lineWidth = 3; ctx.stroke();
    for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x - 26, h * .3 + k * 7); ctx.lineTo(x + 26, h * .3 + k * 7); ctx.stroke(); } }
  // Sand blown in along the near edge.
  const sand = ctx.createLinearGradient(0, h * .8, 0, h); sand.addColorStop(0, 'rgba(150,116,84,0)'); sand.addColorStop(1, 'rgba(150,116,84,.75)');
  ctx.fillStyle = sand; ctx.fillRect(0, h * .8, w, h * .2);
}, {repeat: true});

// The pavement under the buildings: slabs with dark joints, some cracked or sunk, grit along the kerb.
const pavementPicture = doc => paint(doc, 1024, 256, (ctx, w, h) => {
  const rand = seeded(17);
  for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) {
    const t = 118 + rand() * 34; ctx.fillStyle = `rgb(${t + 12},${t + 4},${t - 8})`; ctx.fillRect(x, y, 64, 64);
    ctx.strokeStyle = 'rgba(30,24,20,.8)'; ctx.lineWidth = 3; ctx.strokeRect(x + .5, y + .5, 64, 64);
    if (rand() < .3) { ctx.strokeStyle = 'rgba(30,24,20,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + rand() * 64, y); ctx.lineTo(x + rand() * 64, y + 32); ctx.lineTo(x + rand() * 64, y + 64); ctx.stroke(); }
  }
  for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(40,30,24,${rand() * .3})`; ctx.fillRect(rand() * w, rand() * h, 2, 2); }
}, {repeat: true});

export function createGiantLook({scene, doc, field, square, monsterHigh, sun, hemi, renderer, hills, dirt, metal = {}}) {
  const dot = softDot(doc);
  const pools = {
    shade: createPool(scene, dot, {most: 40, order: 2}),
    soot: createPool(scene, scorch(doc), {most: 120, order: 3}),
    lamp: createPool(scene, beam(doc), {most: 40, additive: true, order: 4}),
    smoke: createPool(scene, puff(doc), {most: 500, order: 6}),
    fire: createPool(scene, fireBall(doc), {most: 300, additive: true, order: 7}),
    light: createPool(scene, dot, {most: 400, additive: true, order: 8}),
  };
  const chunks = createChunks(scene, {most: 120});
  const mine = [chunks.mesh, ...Object.values(pools).map(pool => pool.mesh)];
  const add = object => { scene.add(object); mine.push(object); return object; };

  // ----- the sky, on a sheet of its own far behind, as wide as the camera sees.
  const skyMaterial = new THREE.MeshBasicMaterial({fog: false, depthWrite: false, toneMapped: false});
  const sky = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), skyMaterial));
  sky.renderOrder = -9;
  sky.frustumCulled = false;
  const SKY_FAR = 3000, ahead = new THREE.Vector3();
  const skies = new Map();

  // ----- a light from behind and to the left, low: it rims every roof, shoulder and feather.
  const rim = add(new THREE.DirectionalLight(0xffc890, 0));
  rim.position.set(-260, 300, -520);
  rim.target.position.set(field.width / 2, 60, 0);
  scene.add(rim.target);

  // ----- the street.
  const roadMap = roadPicture(doc);
  roadMap.repeat.set(4000 / 256, 1);
  const road = add(new THREE.Mesh(new THREE.PlaneGeometry(4000, 52).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map: roadMap, roughness: .82, metalness: .05})));
  road.position.set(field.width / 2, .06, 48);
  road.receiveShadow = true;
  const paveMap = pavementPicture(doc);
  paveMap.repeat.set(4000 / 80, 1);
  const pave = add(new THREE.Mesh(new THREE.BoxGeometry(4000, 1.6, 23), new THREE.MeshStandardMaterial({map: paveMap, roughness: .95})));
  pave.position.set(field.width / 2, .2, 10.5);
  pave.receiveShadow = true;
  const kerbStone = new THREE.MeshStandardMaterial({color: 0xb0a48e, roughness: .9});
  const nearKerb = add(new THREE.Mesh(new THREE.BoxGeometry(4000, 1.8, 3), kerbStone));
  nearKerb.position.set(field.width / 2, .3, 75.5);
  nearKerb.receiveShadow = true;

  // ----- junk along the near kerb, low enough never to hide a car: drums, tyres, crates, a hydrant. One mesh for each colour.
  {
    const rand = seeded(63), pieces = [], tint = new THREE.Color();
    const put = (geometry, colour, x, y, z, turn = 0, tilt = 0) => {
      const piece = geometry.rotateX(tilt).rotateY(turn).translate(x, y, z).toNonIndexed(), count = piece.attributes.position.count, colours = new Float32Array(count * 3);
      tint.set(colour);
      for (let i = 0; i < count; i++) colours.set([tint.r, tint.g, tint.b], i * 3);
      piece.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      pieces.push(piece);
    };
    for (let x = -260; x < field.width + 260; x += 14 + rand() * 40) {
      const z = 80 + rand() * 7, roll = rand();
      if (roll < .4) { const colour = [0x8a4a2a, 0x2a5a78, 0x7a6a3a, 0x5a2a22][Math.floor(rand() * 4)], fallen = rand() < .3;
        put(new THREE.CylinderGeometry(1.7, 1.7, 4.6, 10), colour, x, fallen ? 1.7 : 2.3, z, rand() * 3, fallen ? Math.PI / 2 : 0); }
      else if (roll < .7) for (let k = 0, n = 1 + Math.floor(rand() * 3); k < n; k++) put(new THREE.TorusGeometry(1.7, .8, 6, 12), 0x1a1816, x + (rand() - .5), .8 + k * 1.5, z, 0, Math.PI / 2);
      else if (roll < .9) put(new THREE.BoxGeometry(4, 3.2, 3.4), 0x7a6248, x, 1.6, z, rand());
      else { put(new THREE.CylinderGeometry(.8, 1, 3.4, 8), 0xa8281c, x, 1.7, z); put(new THREE.SphereGeometry(1, 8, 6), 0xa8281c, x, 3.4, z); }
    }
    const junk = add(new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8, metalness: .2})));
    junk.castShadow = junk.receiveShadow = true;
  }

  // ----- lamp posts in the gaps between the buildings, and the wires strung along them. Built for a day's buildings.
  const iron = new THREE.MeshStandardMaterial({color: 0x2a2624, roughness: .7, metalness: .5});
  const lampGlass = new THREE.MeshBasicMaterial({color: 0xffe2a0, toneMapped: false});
  let posts = null, postsFor = null, lamps = [];
  function buildPosts(towers) {
    if (posts) { scene.remove(posts); mine.splice(mine.indexOf(posts), 1); }
    posts = new THREE.Group();
    lamps = [];
    const spots = [towers[0].left - 16];
    for (let i = 0; i < towers.length - 1; i++) spots.push((towers[i].left + towers[i].cols * square + towers[i + 1].left) / 2);
    spots.push(towers.at(-1).left + towers.at(-1).cols * square + 16, -60, field.width + 60);
    spots.sort((a, b) => a - b);
    for (const x of spots) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.55, .8, 40, 8), iron);
      post.position.set(x, 20, -7);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, 12), iron);
      arm.position.set(x, 39.5, -1.5);
      const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 3.6), iron);
      head.position.set(x, 39.4, 4.6);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2, .5, 3), lampGlass);
      glass.position.set(x, 38.7, 4.6);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(9, .7, .7), iron);
      bar.position.set(x, 34, -7);
      post.castShadow = true;
      posts.add(post, arm, head, glass, bar);
      lamps.push({x, y: 38.4, z: 4.6});
    }
    // Wires sag from post to post.
    const points = [];
    for (let i = 0; i < spots.length - 1; i++) for (const side of [-3.8, 0, 3.8]) {
      const a = spots[i], b = spots[i + 1], dip = 2 + (b - a) * .05 + Math.abs(side) * .3;
      for (let k = 0; k < 12; k++) for (const t of [k / 12, (k + 1) / 12]) points.push(a + side + (b - a) * t, 34.4 - dip * 4 * t * (1 - t), -7);
    }
    const wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), new THREE.LineBasicMaterial({color: 0x141214}));
    posts.add(wires);
    add(posts);
    postsFor = towers;
  }

  // ----- the Giant's back: a boiler strapped to him, its firebox door glowing at the seams, a valve, two stacks.
  let pack = null;
  const stackTop = new THREE.Vector3(), fireboxAt = new THREE.Vector3();
  // `chest` is the Giant's chest joint: the barrel stands on it from 0 to 18 points up, 10 points round, its front at +z.
  function buildPack(chest) {
    const group = new THREE.Group();
    const boiler = metal.rust ?? new THREE.MeshStandardMaterial({color: 0x7a5236, roughness: .65, metalness: .5});
    const hot = new THREE.MeshBasicMaterial({color: 0xffa030, toneMapped: false});
    const red = new THREE.MeshStandardMaterial({color: 0xb42a1c, roughness: .6, metalness: .3});
    const hose = new THREE.MeshStandardMaterial({color: 0x1c1a18, roughness: .9});
    const part = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); return mesh; };
    part(new THREE.CylinderGeometry(6.6, 6.6, 16, 18), boiler, 0, 9, -12.5);
    part(new THREE.SphereGeometry(6.6, 18, 8, 0, TAU, 0, Math.PI / 2), boiler, 0, 17, -12.5);
    for (const y of [2.5, 9, 15.5]) part(new THREE.TorusGeometry(6.7, .55, 6, 24), iron, 0, y, -12.5).rotation.x = Math.PI / 2;
    part(new THREE.BoxGeometry(7.6, 7.4, 1.4), iron, 0, 6.4, -18.9);
    for (const y of [4.2, 6.4, 8.6]) part(new THREE.BoxGeometry(5.6, .85, .5), hot, 0, y, -19.7);
    part(new THREE.TorusGeometry(2.2, .45, 6, 16), red, -3.6, 14.4, -18.9);
    part(new THREE.CylinderGeometry(.4, .4, 2, 6), iron, -3.6, 14.4, -18.2).rotation.x = Math.PI / 2;
    part(new THREE.CylinderGeometry(1.7, 2.1, 17, 12), iron, 4.2, 27, -13.5);
    part(new THREE.CylinderGeometry(2.4, 2.4, 1.2, 12), boiler, 4.2, 35.4, -13.5);
    part(new THREE.CylinderGeometry(1.2, 1.5, 10, 10), iron, -4.4, 24, -13.5);
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(side * 5, 13, -10), new THREE.Vector3(side * 11, 19.5, -7), new THREE.Vector3(side * 13, 17.5, -2)]);
      part(new THREE.TubeGeometry(curve, 10, .9, 6), hose, 0, 0, 0);
    }
    chest.add(group);
    pack = {group};
  }

  let place = null, last = 0, owed = 0;
  const lastX = [];
  function frame(go, events, clock, camera, {chest = null, faceWall = false} = {}) {
    const dt = Math.max(0, Math.min(.1, clock - last));
    last = clock;
    const look = SKIES[go.plan.place] ?? SKIES['TIN TOWN'];
    if (place !== go.plan.place) {
      place = go.plan.place;
      if (!skies.has(place)) skies.set(place, skyPicture(doc, look, place.length * 37));
      skyMaterial.map = skies.get(place);
      skyMaterial.needsUpdate = true;
      rim.color.set(look.key);
    }
    rim.intensity = 2.4;
    const tall = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * SKY_FAR;
    sky.position.copy(camera.position).addScaledVector(camera.getWorldDirection(ahead), SKY_FAR);
    sky.quaternion.copy(camera.quaternion);
    sky.scale.set(tall * camera.aspect, tall, 1);
    scene.fog.near = 620; scene.fog.far = 2300;
    dirt.color.set(look.dirt);
    // The place's light and air: a warmer, stronger sun, a cooler sky light, so lit sides and shaded sides part.
    sun.color.set(look.sunColour); sun.intensity = 3;
    hemi.color.set(look.fill); hemi.groundColor.set(look.floor); hemi.intensity = .95;
    scene.fog.color.set(look.haze);
    renderer.toneMappingExposure = 1;
    hills[0].color.set(look.hills[0]); hills[1].color.set(look.hills[1]);
    if (postsFor !== go.towers) buildPosts(go.towers);
    if (chest && !pack) buildPack(chest);
    for (const pool of Object.values(pools)) pool.begin();
    owed += dt * 30;
    const ticks = Math.floor(owed);
    owed -= ticks;
    const ground = y => field.ground - y;

    for (const event of events) {
      if (event.type === 'towerDown') {
        // The dust rolls out along the street both ways, and sheets of the building fly.
        const tower = go.towers[event.tower], mid = tower.left + tower.cols * square / 2, wide = tower.cols * square;
        for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1;
          pools.smoke.spawn({x: mid + (Math.random() - .5) * wide, y: 4 + Math.random() * 12, z: 8 + Math.random() * 30, vx: side * (20 + Math.random() * 70), vy: 3 + Math.random() * 8, vz: Math.random() * 10,
            delay: Math.random() * .8, life: 2.6 + Math.random() * 2, size: [14, 46 + Math.random() * 30], colour: [0xd8c4a4, 0xa89478], alpha: .7, turn: Math.random() * 6, spin: (Math.random() - .5) * .6, drag: .9, power: 1.3, fadeIn: .1}); }
        for (let i = 0; i < 40; i++) chunks.spawn({x: mid + (Math.random() - .5) * wide, y: 10 + Math.random() * tower.rows * square * .5, z: 6 + Math.random() * 10, vx: (Math.random() - .5) * 90, vy: 20 + Math.random() * 50, vz: 10 + Math.random() * 40,
          spin: 3 + Math.random() * 8, w: 2 + Math.random() * 5, h: .4, d: 2 + Math.random() * 4, colour: [0x8a8f92, 0x7a4a30, 0xb0b4b0, 0x4a4440][i % 4], life: 4 + Math.random() * 2, floor: .6});
      } else if (event.type === 'hole') {
        const tower = go.towers[event.tower], x = tower.left + (event.col + .5) * square, y = (event.row + .5) * square;
        for (let i = 0; i < 5; i++) pools.fire.spawn({x: x + (Math.random() - .5) * 4, y: y + (Math.random() - .5) * 4, z: 3, vx: (Math.random() - .5) * 20, vy: 6 + Math.random() * 14, vz: 8 + Math.random() * 12, life: .3 + Math.random() * .3,
          size: [3, 9 + Math.random() * 5], colour: [0xfff0b0, 0xc03008], turn: Math.random() * 6, drag: 2});
      }
    }

    // Smashed windows burn: a share of the holes hold a fire that licks out, smokes up the wall and leaves soot.
    for (const tower of go.towers) {
      if (tower.state !== 'standing' && tower.state !== 'shaking') continue;
      for (let i = 0; i < tower.hp.length; i++) {
        if (tower.hp[i] > 0 || hash(i, tower.id * 13 + go.day) > .42) continue;
        const row = Math.floor(i / tower.cols), col = i % tower.cols, x = tower.left + (col + .5) * square, y = (row + .5) * square;
        const flick = .75 + .25 * Math.sin(clock * 19 + i * 1.7) + .15 * Math.sin(clock * 31 + i);
        pools.soot.now(x, y + 11, .6, 9, 24, 0, 0xffffff, .5, false, camera);
        pools.fire.now(x, y + 1 + flick, 1.6, 6.5 * flick, 8.5 * flick, Math.sin(clock * 7 + i) * .2, 0xffb040, .95, false, camera);
        pools.light.now(x, y, 2.4, 19, 19, 0, 0xff6a14, .34 * flick, false, camera);
        for (let k = 0; k < ticks; k++) if (Math.random() < .09) pools.smoke.spawn({x: x + (Math.random() - .5) * 3, y: y + 4, z: 2.5, vx: 2 + Math.random() * 3, vy: 9 + Math.random() * 6, life: 1.6 + Math.random(), size: [4, 12 + Math.random() * 6],
          colour: [0x141012, 0x4a4448], alpha: .5, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.2, fadeIn: .15});
      }
    }

    // The monsters: a soft shadow on the pavement, dust at the feet, the Giant's eyes, his firebox and his stacks.
    for (const monster of go.monsters) {
      if (monster.state !== 'walk') continue;
      const up = monster.h + monster.jump, near = Math.max(0, 1 - up / 70);
      if (near > 0) pools.shade.now(monster.x, 1.15, MONSTER_Z + 3, 44 * (1.2 - near * .2), 17, 0, 0x000000, .5 * near, true, camera);
      const moved = Math.abs(monster.x - (lastX[monster.index] ?? monster.x)) > .05;
      lastX[monster.index] = monster.x;
      if (up < 1 && monster.on === null && moved) for (let k = 0; k < ticks; k++) if (Math.random() < .12)
        pools.smoke.spawn({x: monster.x + (Math.random() - .5) * 16, y: 1.5, z: MONSTER_Z + 6, vx: (Math.random() - .5) * 8, vy: 2 + Math.random() * 3, life: .9 + Math.random() * .6, size: [3, 11], colour: [0xc8b090, 0xc8b090], alpha: .34, turn: Math.random() * 6, power: 1.2});
      if (monster.index === 0) {
        const back = monster.on !== null && monster.h > 0 && faceWall;
        if (pack) {
          pack.group.updateWorldMatrix(true, false);
          stackTop.set(4.2, 36.5, -13.5).applyMatrix4(pack.group.matrixWorld);
          fireboxAt.set(0, 6.4, -21).applyMatrix4(pack.group.matrixWorld);
          for (let k = 0; k < ticks; k++) if (Math.random() < .4) pools.smoke.spawn({x: stackTop.x, y: stackTop.y, z: stackTop.z, vx: 3 + Math.random() * 3, vy: 12 + Math.random() * 6, life: 1.2 + Math.random() * .8, size: [3, 11 + Math.random() * 5],
            colour: [0x2a2428, 0x6a6468], alpha: .55, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.2, fadeIn: .1});
          if (back) pools.light.now(fireboxAt.x, fireboxAt.y, fireboxAt.z + 1.5, 20, 20, 0, 0xff7a18, .5 + .12 * Math.sin(clock * 13), false, camera);
        }
      }
    }

    // The street's lamps: a glow at each, and a pool of light on the pavement under it.
    for (const lamp of lamps) {
      pools.light.now(lamp.x, lamp.y, lamp.z + .6, 17, 17, 0, 0xffd890, .9, false, camera);
      pools.light.now(lamp.x, 1.2, lamp.z + 4, 42, 26, 0, 0xffc070, .2, true, camera);
    }
    // Cars and the crane truck: headlamps that throw a beam along the road, and red lamps behind.
    for (const [list, z, long] of [[go.cars, CAR_Z, 14], [go.trucks, 54, 18]]) for (const car of list) {
      const dir = (car.vx ?? 1) < 0 ? -1 : 1;
      pools.lamp.now(car.x + dir * (long + 17), .5, z, 16, 36, -dir * Math.PI / 2, 0xfff0d0, .4, true, camera);
      pools.light.now(car.x + dir * long, 4.6, z + 4, 6, 6, 0, 0xfff4d8, .9, false, camera);
      pools.light.now(car.x - dir * long, 4.6, z + 4, 4.5, 4.5, 0, 0xff2a18, .8, false, camera);
    }
    // The helicopter's searchlight finds the nearest monster.
    for (const heli of go.helis) {
      if (heli.state === 'spin') continue;
      const target = go.monsters.filter(m => m.state === 'walk').sort((a, b) => Math.abs(a.x - heli.x) - Math.abs(b.x - heli.x))[0];
      if (!target) continue;
      const hy = ground(heli.y) - 4, tx = target.x, ty = target.h + target.jump + monsterHigh * .5, dx = tx - heli.x, dy = ty - hy, long = Math.hypot(dx, dy);
      pools.lamp.now(heli.x + dx / 2, hy + dy / 2, HELI_Z - 4, long * .42, long, Math.atan2(-dx, dy) + Math.PI, 0xd8ecff, .45, false, camera);
      pools.light.now(tx, ty, MONSTER_Z + 12, 46, 46, 0, 0xcfe4ff, .16, false, camera);
      pools.light.now(heli.x, hy, HELI_Z + 2, 8, 8, 0, 0xffffff, .9, false, camera);
    }
    // Shots glow.
    for (const shot of go.shots) pools.light.now(shot.x, ground(shot.y), 15, shot.kind === 'shell' ? 13 : 7, shot.kind === 'shell' ? 13 : 7, 0, shot.kind === 'shell' ? 0xff7a20 : 0xffe080, .7, false, camera);

    for (const pool of Object.values(pools)) pool.update(dt, camera, 0);
    chunks.update(dt, 0);
  }

  return {
    frame, mine,
    stats: () => ({sprites: Object.fromEntries(Object.entries(pools).map(([name, pool]) => [name, pool.mesh.count]))}),
    look: name => SKIES[name] ?? SKIES['TIN TOWN'],
    show(on) { for (const object of mine) object.visible = on; if (pack) pack.group.visible = on; if (!on) rim.intensity = 0; },
    reset() { for (const pool of Object.values(pools)) pool.clear(); chunks.clear(); last = 0; },
  };
}
