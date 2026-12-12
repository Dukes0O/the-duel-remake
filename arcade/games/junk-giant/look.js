// Junk Giant's look (docs/board/cards/ARCADE-GAMES-LOOK.md; docs/board/looks/arcade-games-look/plan.md): the sky, the
// light and the street, drawn in code from the rules' go and the events of its steps. A painted sky for each place
// with a sun, lit clouds and far smoke (Tin Town at dusk, Ratchet's Wall at a red sunset: the Director's choice of 10
// December 2026, so the monsters stand out from the sky); a light from behind that rims the monsters and the
// buildings; an asphalt street with its paint, patches and kerb; lamp posts and sagging wires between the buildings
// and low junk along the near kerb; fire and soot in smashed windows; headlamps; the helicopter's searchlight; a soft
// shadow and dust at the monsters' feet. It changes no rule and touches no monster's body.
// Lengths are the game's points (a quarter of a metre): x along the street, y up, z towards the camera.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {beam, createChunks, createPool, fireBall, paint, paneGlow, puff, scorch, seeded, softDot, tongue} from './look-fx.js';

const MONSTER_Z = 10, WALKER_Z = 30, CAR_Z = 46, TRUCK_Z = 54, HELI_Z = 26;
// A fire in a smashed window: its tongues of flame, their colour as each is born and as it dies.
const FLAME = Object.freeze({tongues: 3, born: new THREE.Color(0xffe69a), dying: new THREE.Color(0xff5410)});
// A window's glass within its square of the building's face (towers.js): its middle, and the lit pane's size.
const PANE = Object.freeze({x: 5, y: 5.4, wide: 6.6, high: 7});
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

// Each place's sky: its colours from the top down to the horizon, where its sun stands (across, up, both 0 to 1),
// the colour of its clouds' lit undersides, and the far hills' colours in its air; then its light: the light from
// behind (`key`), the sky's light and the ground's (`fill`, `floor`), the air (`haze`), the sun and the bare ground;
// then what sets the monsters apart from the town: the colour and strength of the air that hangs between the
// buildings in play and the town behind them (`veil`), and of the glow in the air behind each monster (`halo`).
// `smoke` is how strongly the far smoke shows, where a sky needs other than the usual (Ratchet's dark red sunset).
// `rooms` is the colour and strength of the lamp light in a window that has someone in it, at the dusk places: the
// player sees at a glance which windows hold a person.
// BONUS is the bonus round's sky, whatever the place: a gold evening under green-blue, unlike any place's own.
export const SKIES = {
  'TIN TOWN': {bands: ['#1a2a5c', '#4a4a86', '#b8607a', '#f09a5c', '#ffd896'], sun: [.75, .2], glow: '255,206,140', cloud: ['66,50,92', '255,158,98'], hills: [0x6a5470, 0x94605a],
    key: 0xffc890, fill: 0x9ab0e0, floor: 0x7a5a48, haze: 0xd8a090, sunColour: 0xffd09a, dirt: 0x7c6454, veil: [0x3a3870, .5], halo: [0xffc070, .3], rooms: [0xffb45a, .62]},
  'THE DEAD MALL': {bands: ['#1e4c8c', '#3e78b4', '#7eaed2', '#bcd6de', '#ece8d4'], sun: [.28, .7], glow: '255,250,232', cloud: ['252,252,248', '132,150,170'], hills: [0x74869a, 0x9c9a8c],
    key: 0xfff0d8, fill: 0xb8d0f0, floor: 0x8a8070, haze: 0xccd8d8, sunColour: 0xfff2dc, dirt: 0x8c8678, veil: [0xc6d6e6, .36], halo: [0xfff0d0, .14]},
  'RATCHETS WALL': {bands: ['#141030', '#3a2058', '#8a3058', '#e06030', '#ffb85c'], sun: [.2, .1], glow: '255,160,84', cloud: ['46,30,64', '255,120,58'], hills: [0x4a3450, 0x70403c],
    key: 0xffa060, fill: 0x8a8ad0, floor: 0x6a4434, haze: 0xb8684e, sunColour: 0xffb478, dirt: 0x6c4838, veil: [0x221c4c, .55], halo: [0xff9a50, .32], smoke: .64, rooms: [0xffac50, .66]},
  'THE BONEYARD': {bands: ['#1e5a84', '#4a8ca8', '#94b8a8', '#d8d8a4', '#f6ecc0'], sun: [.62, .5], glow: '255,246,200', cloud: ['255,248,216', '122,148,142'], hills: [0x628078, 0x96926c],
    key: 0xfff4d0, fill: 0xa8d0d8, floor: 0x8a8060, haze: 0xd8d8b0, sunColour: 0xfff4d0, dirt: 0x948a68, veil: [0xd2dcc8, .36], halo: [0xfff4d0, .14]},
  BONUS: {bands: ['#0c3440', '#2a6a70', '#9aa070', '#f0b04a', '#ffe48a'], sun: [.34, .14], glow: '255,214,120', cloud: ['28,60,70', '255,196,96'], hills: [0x4a6460, 0x8a7448],
    key: 0xffd080, fill: 0x90c4c0, floor: 0x7a6038, haze: 0xe0b070, sunColour: 0xffd890, dirt: 0x8a7040, veil: [0xf2c880, .3], halo: [0xffd070, .18]},
};
const skyOf = (place, bonus) => bonus ? 'BONUS' : SKIES[place] ? place : 'TIN TOWN';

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
// Where each sky's columns of far smoke stand, as shares of the picture: `x` across at the foot, `lean` how far the
// top has leaned, `floor` the horizon down the picture (the picture runner cuts the smoke out there for the look judge).
export const FAR_SMOKE = new Map();
function skyPicture(doc, name, seed) {
  const look = SKIES[name];
  const smoke = [];
  const picture = paint(doc, 2048, 1152, (ctx, w, h) => {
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
    // Far smoke from the town's stacks, leaning with the wind. It is painted small and dark on a sheet of its own,
    // then laid over the sky enlarged and faint. (Painted straight onto the sky as many very faint blobs, the
    // browser's dithering of each blob added up to a grid of dots.)
    const small = doc.createElement('canvas'), fine = 8;
    small.width = w / fine; small.height = h / fine;
    const far = small.getContext('2d');
    for (let i = 0; i < 3; i++) {
      const x = w * (.3 + rand() * .4), lean = 120 + rand() * 160;
      smoke.push({x: x / w, lean: lean / w, floor: floor / h});
      for (let k = 0; k < 40; k++) { const u = k / 40, r = 10 + u * 60;
        blob(far, (x + u * u * lean + (rand() - .5) * r * .5) / fine, (floor - u * floor * .5) / fine, r / fine, r / fine, '40,32,44', .34 * (1 - u)); }
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = look.smoke ?? (look.sun[1] > .4 ? .16 : .42);
    ctx.drawImage(small, 0, 0, w, h);
    ctx.restore();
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
  FAR_SMOKE.set(name, smoke);
  return picture;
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

// `hills` are the far hills' two materials and `dirt` the bare ground's, which take each place's colours.
export function createLook({scene, doc, field, square, monsterHigh, sun, hemi, renderer, hills, dirt}) {
  const dot = softDot(doc);
  // The right half of the soft dot, for a glow that stops at a building's corner.
  const halfDot = dot.clone();
  halfDot.repeat.set(.5, 1); halfDot.offset.set(.5, 0); halfDot.needsUpdate = true;
  const pools = {
    shade: createPool(scene, dot, {most: 40, order: 2}),
    soot: createPool(scene, scorch(doc), {most: 120, order: 3}),
    lamp: createPool(scene, beam(doc), {most: 40, additive: true, order: 4}),
    smoke: createPool(scene, puff(doc), {most: 500, order: 6}),
    fire: createPool(scene, fireBall(doc), {most: 300, additive: true, order: 7}),
    flame: createPool(scene, tongue(doc), {most: 320, additive: true, order: 7}),
    light: createPool(scene, dot, {most: 400, additive: true, order: 8}),
    half: createPool(scene, halfDot, {most: 4, additive: true, order: 8}),
    rooms: createPool(scene, paneGlow(doc), {most: 64, additive: true, order: 8}),
  };
  const poolList = Object.values(pools);
  const chunks = createChunks(scene, {most: 120});
  const add = object => { scene.add(object); return object; };

  // ----- the sky, on a sheet of its own far behind, as wide as the camera sees. A place's sky is painted the first
  // time the place opens (between days, never in play), and kept. It is drawn after the solid things and after the
  // air behind the buildings (below), wherever nothing solid stands in front, so that air never dulls the sky.
  const skyMaterial = new THREE.MeshBasicMaterial({fog: false, depthWrite: false, toneMapped: false, transparent: true});
  const sky = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), skyMaterial));
  sky.renderOrder = -4;
  sky.frustumCulled = false;
  const ahead = new THREE.Vector3();
  const skies = new Map();
  const skyFor = name => { if (!skies.has(name)) skies.set(name, skyPicture(doc, name, name.length * 37)); return skies.get(name); };

  // ----- a low light from behind, on the side where the place's painted sun stands: it catches the sun-side edges
  // of every roof, wall and monster.
  const rim = add(new THREE.DirectionalLight(0xffc890, 0));
  rim.target.position.set(field.width / 2, 60, 0);
  scene.add(rim.target);

  // ----- the air between the buildings in play and the town behind them: a sheet that stands just behind the
  // buildings and tints the ground, the town and the hills beyond it, darker and cooler at dusk, paler by day, so
  // the monsters and the buildings in play stand out. It thickens over its lowest part, through which the camera
  // sees the ground just behind it, so that ground darkens with distance and shows no line.
  const VEIL_HIGH = 520;
  const veilMap = paint(doc, 4, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(18 / VEIL_HIGH, 'rgba(255,255,255,.7)'); g.addColorStop(44 / VEIL_HIGH, 'rgba(255,255,255,1)');
    g.addColorStop(.92, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const hsl = {h: 0, s: 0, l: 0};
  let stackSmoke = [0x3a3438, 0xb4aca8], stackSmokeAlpha = .6, lastGiantUp = 0;
  const veil = add(new THREE.Mesh(new THREE.PlaneGeometry(8000, VEIL_HIGH), new THREE.MeshBasicMaterial({map: veilMap, transparent: true, depthWrite: false, fog: false, toneMapped: false})));
  veil.position.set(field.width / 2, VEIL_HIGH / 2, -62);
  veil.renderOrder = -5;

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
  const wire = new THREE.LineBasicMaterial({color: 0x141214});
  // Which windows are steel shutters (three punches): no lamp light shows through a shutter.
  let posts = null, postsFor = null, lamps = [], shutters = [];
  function buildPosts(towers) {
    shutters = towers.map(tower => tower.hp.map(hp => hp === 3));
    if (posts) { scene.remove(posts); for (const item of posts.children) item.geometry.dispose(); }
    posts = new THREE.Group();
    lamps = [];
    const spots = [towers[0].left - 16];
    for (let i = 0; i < towers.length - 1; i++) spots.push((towers[i].left + towers[i].cols * square + towers[i + 1].left) / 2);
    spots.push(towers.at(-1).left + towers.at(-1).cols * square + 16, -60, field.width + 60);
    spots.sort((a, b) => a - b);
    // All the posts' iron is one mesh, and all their lamp glass another.
    const ironParts = [], glassParts = [];
    for (const x of spots) {
      ironParts.push(new THREE.CylinderGeometry(.55, .8, 40, 8).translate(x, 20, -7).toNonIndexed(), new THREE.BoxGeometry(.6, .6, 12).translate(x, 39.5, -1.5).toNonIndexed(),
        new THREE.BoxGeometry(2.6, 1, 3.6).translate(x, 39.4, 4.6).toNonIndexed(), new THREE.BoxGeometry(9, .7, .7).translate(x, 34, -7).toNonIndexed());
      glassParts.push(new THREE.BoxGeometry(2, .5, 3).translate(x, 38.7, 4.6).toNonIndexed());
      lamps.push({x, y: 38.4, z: 4.6});
    }
    const ironMesh = new THREE.Mesh(mergeGeometries(ironParts), iron);
    ironMesh.castShadow = true;
    posts.add(ironMesh, new THREE.Mesh(mergeGeometries(glassParts), lampGlass));
    // Wires sag from post to post.
    const points = [];
    for (let i = 0; i < spots.length - 1; i++) for (const side of [-3.8, 0, 3.8]) {
      const a = spots[i], b = spots[i + 1], dip = 2 + (b - a) * .05 + Math.abs(side) * .3;
      for (let k = 0; k < 12; k++) for (const t of [k / 12, (k + 1) / 12]) points.push(a + side + (b - a) * t, 34.4 - dip * 4 * t * (1 - t), -7);
    }
    const wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), wire);
    posts.add(wires);
    add(posts);
    postsFor = towers;
  }


  // The place's sky, light and air: a warmer, stronger sun and a cooler sky light, so lit sides and shaded sides part.
  let place = null, last = 0, owed = 0;
  const stackTop = new THREE.Vector3(), flameColour = new THREE.Color();
  function apply() {
    const look = SKIES[place];
    if (!look) return;
    if (skyMaterial.map !== skyFor(place)) { skyMaterial.map = skyFor(place); skyMaterial.needsUpdate = true; }
    rim.color.set(look.key); rim.intensity = 2.3;
    rim.position.set(field.width / 2 + (look.sun[0] - .5) * 2600, 200 + look.sun[1] * 260, -760);
    veil.material.color.set(look.veil[0]); veil.material.opacity = look.veil[1];
    // The smoke from the Giant's stacks: dark soot against pale air, and pale, lit by the low sun, against dark air
    // (dark smoke does not show against a dusk town).
    // At the dusk places the stacks' smoke is pale and thick, lit by the low sun: dark smoke does not show there.
    const dusk = veil.material.color.getHSL(hsl).l < .4;
    stackSmoke = dusk ? [0xf2c8a2, 0xcab6bc] : [0x3a3438, 0xb4aca8];
    stackSmokeAlpha = dusk ? .85 : .6;
    scene.fog.near = 620; scene.fog.far = 2300; scene.fog.color.set(look.haze);
    dirt.color.set(look.dirt);
    sun.color.set(look.sunColour); sun.intensity = 3;
    hemi.color.set(look.fill); hemi.groundColor.set(look.floor); hemi.intensity = .95;
    renderer.toneMappingExposure = 1;
    hills[0].color.set(look.hills[0]); hills[1].color.set(look.hills[1]);
  }
  // The scene calls this when a day opens, after it has set its own light for the place.
  function setPlace(name, bonus) { place = skyOf(name, bonus); apply(); }

  const lastX = [];
  const ground = y => field.ground - y;
  // Headlamps that throw a beam along the road, and red lamps behind.
  function carLamps(list, z, long, camera) {
    for (const car of list) {
      const dir = (car.vx ?? 1) < 0 ? -1 : 1;
      pools.lamp.now(car.x + dir * (long + 17), .5, z, 16, 36, -dir * Math.PI / 2, 0xfff0d0, .4, true, camera);
      pools.light.now(car.x + dir * long, 4.6, z + 4, 6, 6, 0, 0xfff4d8, .9, false, camera);
      pools.light.now(car.x - dir * long, 4.6, z + 4, 4.5, 4.5, 0, 0xff2a18, .8, false, camera);
    }
  }
  // `giant` is the scene's Junk Giant (monsters.js): the smoke from his stacks starts where he says their tops are.
  function frame(go, events, clock, camera, giant = null) {
    const dt = Math.max(0, Math.min(.1, clock - last));
    last = clock;
    if (skyOf(go.plan.place, go.plan.bonus) !== place) setPlace(go.plan.place, go.plan.bonus);
    // The sky stands behind the far hills (the last of them 1,980 points back) and before the ground's far edge
    // (3,800 points back). The game draws nothing below the ground, the sky included, and from here the line where
    // the sky is cut off stays hidden behind the ground.
    const far = Math.min(camera.far * .9, camera.position.z + 2400), tall = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * far;
    sky.position.copy(camera.position).addScaledVector(camera.getWorldDirection(ahead), far);
    sky.quaternion.copy(camera.quaternion);
    sky.scale.set(tall * camera.aspect, tall, 1);
    if (postsFor !== go.towers) buildPosts(go.towers);
    for (const pool of poolList) pool.begin();
    owed += dt * 30;
    const ticks = Math.floor(owed);
    owed -= ticks;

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
        // The fire's bed in the window, and over it tongues of flame, each born at the sill, climbing as it thins and
        // leans, and gone above the window's top as the next is born.
        pools.fire.now(x, y - 1.2, 1.6, 7 * flick, 5.4 * flick, Math.sin(clock * 7 + i) * .2, 0xffb040, .9, false, camera);
        for (let k = 0; k < FLAME.tongues; k++) {
          const t = (clock * (1.5 + hash(i, k + 3) * .9) + hash(k, i * 7 + 1)) % 1, lean = Math.sin(clock * (4.6 + k * 1.9) + i * 2.1 + k * 2) * (.3 + 1.3 * t);
          const high = (7 + 4.5 * hash(i + k, 5)) * (.5 + .7 * t), wide = 5.2 * (1 - .5 * t);
          flameColour.copy(FLAME.born).lerp(FLAME.dying, t);
          pools.flame.now(x + (k - 1) * 1.6 + lean, y - 3.4 + t * 3.2 + high * .4, 1.7 + k * .02, wide, high, -lean * .14, flameColour, .95 * Math.min(1, t / .12) * Math.pow(1 - t, .8), false, camera);
        }
        pools.light.now(x, y, 2.4, 19, 19, 0, 0xff6a14, .34 * flick, false, camera);
        for (let k = 0; k < ticks; k++) if (Math.random() < .09) pools.smoke.spawn({x: x + (Math.random() - .5) * 3, y: y + 4, z: 2.5, vx: 2 + Math.random() * 3, vy: 9 + Math.random() * 6, life: 1.6 + Math.random(), size: [4, 12 + Math.random() * 6],
          colour: [0x141012, 0x4a4448], alpha: .5, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.2, fadeIn: .15});
      }
    }

    // At dusk, a window with someone in it has its lamp lit: the pane glows warm, and a little of the light falls on
    // the wall round it. The light goes out with the person.
    const rooms = SKIES[place].rooms;
    if (rooms) for (const [t, tower] of go.towers.entries()) {
      if (tower.state !== 'standing' && tower.state !== 'shaking') continue;
      for (let i = 0; i < tower.folk.length; i++) {
        if (tower.folk[i]?.kind !== 'person' || tower.hp[i] <= 0 || shutters[t]?.[i]) continue;
        const row = Math.floor(i / tower.cols), col = i % tower.cols, x = tower.left + col * square + PANE.x, y = row * square + PANE.y;
        const lamp = 1 + .04 * Math.sin(clock * 2.6 + i * 1.9);
        pools.rooms.now(x, y, 1.1, PANE.wide, PANE.high, 0, rooms[0], rooms[1] * lamp, false, camera);
        pools.light.now(x, y, 1.3, 19, 19, 0, rooms[0], rooms[1] * .3 * lamp, false, camera);
      }
    }

    // The monsters: a glow in the air behind each (between him and the wall he is on), a soft shadow on the pavement,
    // and dust at their feet as they walk.
    const halo = SKIES[place].halo;
    // The smoke leaves the stacks faster than he climbs, or it would be left behind his pack, out of sight.
    const giantUp = go.monsters[0].h + go.monsters[0].jump, rising = dt > 0 ? Math.max(0, Math.min(60, (giantUp - lastGiantUp) / dt)) : 0;
    lastGiantUp = giantUp;
    if (giant && go.monsters[0].state === 'walk') for (let k = 0; k < ticks; k++) for (const [i, chance] of [[0, .6], [1, .5]]) {
      if (Math.random() >= chance) continue;
      giant.stackTop(i, stackTop);
      pools.smoke.spawn({x: stackTop.x, y: stackTop.y, z: stackTop.z, vx: 3 + Math.random() * 3, vy: rising + 12 + Math.random() * 6, life: 1.1 + Math.random() * .8,
        size: [i ? 3 : 3.4, (i ? 11 : 13) + Math.random() * 5], colour: stackSmoke, alpha: stackSmokeAlpha, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.2, fadeIn: .1});
    }
    for (const monster of go.monsters) {
      if (monster.state !== 'walk') continue;
      const up = monster.h + monster.jump, near = Math.max(0, 1 - up / 70);
      // The glow only where a building stands behind his chest: on a roof he stands against the sky, which needs none.
      // On a building's edge he hangs out past its corner, and the Giant's far leg stands round the corner, behind the
      // building's face. So the glow there is in two parts that meet at the corner: half of it in front of the face,
      // and the whole of it further back, where the building hides all but the part in the gap, behind his leg.
      const chest = up + monsterHigh * .52, held = monster.on !== null && !monster.roof && monster.edge ? go.towers[monster.on] : null;
      if (go.towers.some(tower => (tower.state === 'standing' || tower.state === 'shaking') && chest < tower.rows * square
        && monster.x > tower.left - 22 && monster.x < tower.left + tower.cols * square + 22)) {
        if (held) {
          const corner = monster.edge < 0 ? held.left : held.left + held.cols * square, inward = -monster.edge;
          pools.half.now(corner + inward * 37.5, chest, 4.5, 75, 150, inward > 0 ? 0 : Math.PI, halo[0], halo[1], false, camera);
          pools.light.now(corner, chest, -16, 150, 150, 0, halo[0], halo[1], false, camera);
        } else pools.light.now(monster.x, chest, 4.5, 150, 150, 0, halo[0], halo[1], false, camera);
      }
      if (near > 0) pools.shade.now(monster.x, 1.15, MONSTER_Z + 3, 44 * (1.2 - near * .2), 17, 0, 0x000000, .5 * near, true, camera);
      const moved = Math.abs(monster.x - (lastX[monster.index] ?? monster.x)) > .05;
      lastX[monster.index] = monster.x;
      if (up < 1 && monster.on === null && moved) for (let k = 0; k < ticks; k++) if (Math.random() < .12)
        pools.smoke.spawn({x: monster.x + (Math.random() - .5) * 16, y: 1.5, z: MONSTER_Z + 6, vx: (Math.random() - .5) * 8, vy: 2 + Math.random() * 3, life: .9 + Math.random() * .6, size: [3, 11], colour: [0xc8b090, 0xc8b090], alpha: .34, turn: Math.random() * 6, power: 1.2});
    }

    // The people running in the street: a small soft shadow under each. The road is dark, so the part of it that shows
    // best lies on the pavement's edge behind the runner, where the sun throws it.
    for (const walker of go.walkers) {
      pools.shade.now(walker.x, .24, WALKER_Z + 1, 11, 6, 0, 0x000000, .75, true, camera);
      pools.shade.now(walker.x + 2, 1.14, 19.4, 13, 5, 0, 0x000000, .7, true, camera);
    }

    // The street's lamps: a glow at each, and a pool of light on the pavement under it.
    for (const lamp of lamps) {
      pools.light.now(lamp.x, lamp.y, lamp.z + .6, 17, 17, 0, 0xffd890, .9, false, camera);
      pools.light.now(lamp.x, 1.2, lamp.z + 4, 42, 26, 0, 0xffc070, .2, true, camera);
    }
    carLamps(go.cars, CAR_Z, 14, camera);
    carLamps(go.trucks, TRUCK_Z, 18, camera);
    // The helicopter's searchlight finds the nearest monster.
    for (const heli of go.helis) {
      if (heli.state === 'spin') continue;
      let target = null;
      for (const monster of go.monsters) if (monster.state === 'walk' && (!target || Math.abs(monster.x - heli.x) < Math.abs(target.x - heli.x))) target = monster;
      if (!target) continue;
      const hy = ground(heli.y) - 4, tx = target.x, ty = target.h + target.jump + monsterHigh * .5, dx = tx - heli.x, dy = ty - hy, long = Math.hypot(dx, dy);
      pools.lamp.now(heli.x + dx / 2, hy + dy / 2, HELI_Z - 4, long * .42, long, Math.atan2(-dx, dy) + Math.PI, 0xd8ecff, .45, false, camera);
      pools.light.now(tx, ty, MONSTER_Z + 12, 46, 46, 0, 0xcfe4ff, .16, false, camera);
      pools.light.now(heli.x, hy, HELI_Z + 2, 8, 8, 0, 0xffffff, .9, false, camera);
    }
    // Shots glow.
    for (const shot of go.shots) { const size = shot.kind === 'shell' ? 13 : 7;
      pools.light.now(shot.x, ground(shot.y), 15, size, size, 0, shot.kind === 'shell' ? 0xff7a20 : 0xffe080, .7, false, camera); }

    for (const pool of poolList) pool.update(dt, camera, 0);
    chunks.update(dt, 0);
  }

  return {
    setPlace, frame,
    reset() { for (const pool of poolList) pool.clear(); chunks.clear(); last = 0; },
    stats: () => ({sprites: Object.fromEntries(Object.entries(pools).map(([key, pool]) => [key, pool.mesh.count]))}),
  };
}
