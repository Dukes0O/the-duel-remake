// Raider Run's look (docs/board/cards/ARCADE-GAMES-LOOK.md; docs/board/looks/arcade-games-look/plan.md): everything
// drawn over the models, from the rules' go and the events of its steps and from nothing else. The ground and its
// banks (ground.js); a lower sun for longer shadows; tracers that light the ground under them; the raiders' shots with
// a dark ring so they show on salt and on ash alike; gun flashes; dust behind every wheel; blasts made in code (a
// flash, fire, smoke, sparks, a ring on the ground, thrown scrap, a scorch and a burning wreck left behind, all carried
// away by the ground); the glow and the burst of a pickup; headlamps in the Everburn; a darkened edge to the picture.
//
// One rule holds on every land: nothing on the ground is as bright as a raider's shot, or could be taken for one.
// It changes no rule. The scene (scene.js) makes it once and calls `frame` before it draws.
import * as THREE from 'three';
import {POWER_COLOURS, STAGES} from './rules.js';
import {beam, createChunks, createPool, fireBall, flare, puff, hotDot, ring, scorch, shotBall, softDot, tracer} from './look-fx.js';
import {createGround, landLook} from './ground.js';

// One of the rules' points in metres, as the scene draws it.
const POINT = .3;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// Each player's shots: the tracer's hot middle, its light on the ground, and its solid colour on a pale land.
const OWNER = [{core: 0xfff4c0, glow: 0xff8a20, solid: 0xe06000}, {core: 0xd0f6ff, glow: 0x209cff, solid: 0x0070e0}];
// A raider's shot is the same black-ringed crimson ball on every land; its middle differs with the land's own
// brightness, so that it stands out from the ground round it. On the pale Wash and the road the middle is white hot.
// On the white salt a white middle would be lost, so it stays a hot red, and the players' tracers get a solid streak
// of their colour under them. On the Everburn's dark crust the ball also throws a red glow.
const SHOT = {
  wash: {core: 0xfff4d0, size: 1.5},
  road: {core: 0xfff4d0, size: 1.5},
  salt: {core: 0xf02c0c, size: 1.5, pale: true},
  ash: {core: 0xfffce0, size: 1.7, glow: true},
};
const SCRAP = [0x2a2624, 0x5a3420, 0x7a2418, 0x3a3634, 0x141210];
// What goes on burning on the ground (a wreck, a boss's shot-away part): a deep orange, thin, so that it is never as
// bright as a raider's shot.
const EMBER = [0xe0621a, 0x7a1804];
const PLANKS = [0x8a6a48, 0x6e5238, 0xa07c54, 0x4e3a28];
// How big each raider is on the ground, in metres: its soft shadow, its dust and its wreck.
const BODY = {bike: {w: 2.2, d: 5.4, dust: 1}, buggy: {w: 5.4, d: 8, dust: 1.6}, truck: {w: 6.4, d: 13, dust: 2.2}, turret: {w: 7.4, d: 7.4, dust: 0}};

export function createLook({scene, doc, field, photo, sun, hemi, renderer}) {
  const wx = x => (x - field.width / 2) * POINT, wz = y => (y - field.height / 2) * POINT, halfWidth = field.width / 2 * POINT;
  const ground = createGround(scene, doc, photo);
  const dot = softDot(doc);
  // The raiders' shots have pools of their own (`ball`, `hot`), and their shadows and glows are written first each
  // frame into `shade` and `light`, so however much else is on the screen none of them is ever left out. The light
  // under the players' shots has a pool of its own for the same reason.
  const pools = {
    soot: createPool(scene, scorch(doc), {most: 80, order: 1}),
    shade: createPool(scene, dot, {most: 400, order: 2}),
    lamp: createPool(scene, beam(doc), {most: 40, additive: true, order: 3}),
    under: createPool(scene, dot, {most: 1240, additive: true, order: 4}),
    light: createPool(scene, dot, {most: 1100, additive: true, order: 5}),
    ring: createPool(scene, ring(doc), {most: 40, additive: true, order: 5}),
    smoke: createPool(scene, puff(doc), {most: 500, order: 6}),
    fire: createPool(scene, fireBall(doc), {most: 300, additive: true, order: 7}),
    flare: createPool(scene, flare(doc), {most: 300, additive: true, order: 8}),
    streak: createPool(scene, tracer(doc), {most: 1240, order: 9}),
    tracer: createPool(scene, tracer(doc), {most: 1240, additive: true, order: 10}),
    // The raiders' shots are drawn last, over everything else the look draws.
    ball: createPool(scene, shotBall(doc), {most: 420, order: 11}),
    hot: createPool(scene, hotDot(doc), {most: 420, order: 12}),
  };
  const chunks = createChunks(scene);
  // The picture's edge, darkened: a sheet held in front of the camera.
  const edgePicture = doc.createElement('canvas');
  edgePicture.width = edgePicture.height = 256;
  {
    const ctx = edgePicture.getContext('2d'), g = ctx.createRadialGradient(128, 128, 60, 128, 128, 182);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(8,4,0,.16)'); g.addColorStop(1, 'rgba(8,4,0,.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  }
  const edgeMap = new THREE.CanvasTexture(edgePicture);
  edgeMap.colorSpace = THREE.SRGBColorSpace;
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: edgeMap, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false}));
  edge.renderOrder = 50;
  edge.frustumCulled = false;
  scene.add(edge);

  const burning = [], ahead = new THREE.Vector3();
  let land = null, look = null, last = 0, lastMetres = 0, dustOwed = 0, wasPlaying = false, painting = true, longest = 0;

  function clear() {
    for (const pool of Object.values(pools)) pool.clear();
    chunks.clear();
    burning.length = 0;
  }
  function setLand(name) {
    if (land === name) return;
    land = name;
    look = landLook(name);
    ground.setLand(name, halfWidth);
    // The light: a lower sun to the upper left, so every car and bank throws a long shadow down and to the right.
    sun.position.set(-84, 104, -58);
    sun.intensity = look.sunPower;
    sun.color.set(look.sun);
    hemi.color.set(look.sky); hemi.groundColor.set(look.floor);
    hemi.intensity = name === 'ash' ? .75 : 1.15;
    scene.fog.color.set(look.haze);
    scene.background.set(look.haze);
    renderer.toneMappingExposure = name === 'ash' ? 1.3 : 1.12;
    // What the last land left lying does not belong on this one.
    clear();
  }

  // A blast, `size` metres across at its widest, at a place on the field (in the rules' points). `wreck` names the
  // raider it leaves burning; `soot` is false for a blast in the air.
  function blast(x, y, size, {lift = 1.5, wreck = null, soot = true} = {}) {
    const X = wx(x), Z = wz(y), r = () => Math.random() - .5;
    pools.light.spawn({x: X, y: .3, z: Z, flat: true, size: [size * 1.4, size * 3.6], life: .18, colour: [0xfff4c8, 0xff8a20], alpha: .95, fadeIn: .01});
    pools.light.spawn({x: X, y: lift + 1, z: Z, size: [size * .9, size * 2], life: .24, colour: [0xffffff, 0xffa030], alpha: 1, fadeIn: .01});
    pools.ring.spawn({x: X, y: .25, z: Z, flat: true, size: [size * .5, size * 3.6], life: .34, colour: [0xffe6b0, 0xff6a18], alpha: .85, fadeIn: .02});
    for (let i = 0, n = 5 + size / 2; i < n; i++) pools.fire.spawn({x: X + r() * size * .3, y: lift + Math.random() * 1.5, z: Z + r() * size * .3, vx: r() * size * 1.6, vy: 2 + Math.random() * 5, vz: r() * size * 1.6,
      life: .34 + Math.random() * .34, size: [size * .25, size * (.7 + Math.random() * .5)], colour: [0xfff2b8, 0xc02c04], turn: Math.random() * 6, spin: r() * 3, drag: 3, power: 1.3, fadeIn: .02});
    for (let i = 0, n = 4 + size / 3; i < n; i++) pools.smoke.spawn({x: X + r() * size * .3, y: lift + 1, z: Z + r() * size * .3, vx: r() * size * .6, vy: 1.5 + Math.random() * 2.5, vz: r() * size * .6,
      delay: .06 + Math.random() * .16, life: 1.1 + Math.random() * 1.2, size: [size * .4, size * (1.1 + Math.random() * .7)], colour: [0x1c1612, 0x5c544e], alpha: .72, turn: Math.random() * 6, spin: r(), drag: 1.2, power: 1.2, fadeIn: .16});
    for (let i = 0, n = 8 + size; i < n; i++) { const a = Math.random() * 6.283, v = 10 + Math.random() * 18;
      pools.light.spawn({x: X, y: lift, z: Z, vx: Math.cos(a) * v, vy: 4 + Math.random() * 12, vz: Math.sin(a) * v, gravity: 24, floor: .2, life: .35 + Math.random() * .5, size: [.7, .2], colour: [0xfff2c8, 0xff5a10], fadeIn: .01}); }
    for (let i = 0, n = 4 + size * .8; i < n; i++) { const a = Math.random() * 6.283, v = 4 + Math.random() * 11, big = .25 + Math.random() * size * .07;
      chunks.spawn({x: X, y: lift, z: Z, vx: Math.cos(a) * v, vy: 6 + Math.random() * 11, vz: Math.sin(a) * v, spin: 4 + Math.random() * 10, w: big, h: big * (.3 + Math.random() * .5), d: big * (.6 + Math.random()),
        colour: SCRAP[Math.floor(Math.random() * SCRAP.length)], life: 3 + Math.random() * 2}); }
    if (soot) pools.soot.spawn({x: X, y: .09, z: Z, flat: true, size: [size * 1.2, size * 1.6], life: 12, colour: [0xffffff, 0xffffff], alpha: .8, fadeIn: .01, power: .35, turn: Math.random() * 6});
    if (wreck) {
      // What is left of the raider: a black hull in three pieces that burns until the ground has carried it off.
      const body = BODY[wreck] ?? BODY.buggy, turn = Math.random() * 6;
      for (const [share, tone, dx] of [[1, 0x1a1512, 0], [.55, 0x2c1c14, .45], [.4, 0x100e0c, -.5]]) {
        const w = body.w * .7 * share, h = body.w * (.1 + share * .06), d = body.d * .6 * share, a = turn + dx * 2;
        chunks.spawn({x: X + Math.cos(a) * dx * body.w * .5, y: h / 2, z: Z + Math.sin(a) * dx * body.d * .4, vx: 0, vy: 0, vz: 0, spin: 0, w, h, d, colour: tone, life: 11, floor: h / 2, rx: (Math.random() - .5) * .3, ry: a});
      }
      burning.push({x: X, z: Z, age: 0, life: 7, size: body.w});
    }
  }
  // A pickup taken: its crate bursts into planks, and sparks of its colour rise.
  function burst(x, y, colour) {
    const X = wx(x), Z = wz(y);
    pools.light.spawn({x: X, y: .3, z: Z, flat: true, size: [6, 26], life: .4, colour: [colour, colour], alpha: .7, fadeIn: .02});
    for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, v = 5 + Math.random() * 8;
      chunks.spawn({x: X, y: 1.2, z: Z, vx: Math.cos(a) * v, vy: 7 + Math.random() * 8, vz: Math.sin(a) * v, spin: 5 + Math.random() * 9, w: .5, h: .14, d: 1.6 + Math.random(), colour: PLANKS[i % PLANKS.length], life: 2.2 + Math.random()}); }
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 9;
      pools.flare.spawn({x: X, y: 1.5, z: Z, vx: Math.cos(a) * v, vy: 5 + Math.random() * 9, vz: Math.sin(a) * v, drag: 2, life: .5 + Math.random() * .5, size: [2.2, .3], colour: [0xffffff, colour], turn: Math.random() * 6}); }
  }

  // `smoking` is where a boss's shot-away parts are, in the world: each goes on burning.
  function frame(go, events, clock, camera, smoking = []) {
    const dt = Math.max(0, Math.min(.1, clock - last));
    last = clock;
    const metres = go.scroll * POINT, drift = dt > 0 ? Math.max(0, Math.min(1.5, metres - lastMetres)) : 0;
    lastMetres = metres;
    const playing = go.phase !== 'garage';
    // The garage shows the car alone: nothing of the stage is left lying round it.
    if (!playing && wasPlaying) clear();
    wasPlaying = playing;
    // The lands not yet painted are painted a little in each frame: more while a menu or the garage is up than in play,
    // and the land of the stage chosen in the garage before the others.
    if (painting) {
      const start = performance.now();
      painting = !ground.work(go.phase === 'play' ? 1 : 3, go.garage ? STAGES[go.garage.stage - 1]?.ground : null);
      longest = Math.max(longest, performance.now() - start);
    }
    ground.scroll(metres);
    if (look) ground.uniforms.uLookGlowPower.value = (look.glow ?? 0) * (1 + .18 * Math.sin(clock * 2.3));

    for (const event of events) {
      if (event.type === 'enemyDown') blast(event.x, event.y, event.kind === 'truck' ? 12 : event.kind === 'bike' ? 6 : 9, {wreck: event.kind});
      else if (event.type === 'boom') blast(event.x, event.y, 6, {soot: false});
      else if (event.type === 'bossPart') blast(event.x, event.y, 15, {lift: 4});
      else if (event.type === 'bossDown') for (let i = 0; i < 7; i++) blast(event.x + (hash(i, 1) - .5) * 60, event.y + (hash(i, 2) - .5) * 40, 17, {lift: 4});
      else if (event.type === 'carDown') blast(event.x, event.y, 13, {wreck: 'buggy'});
      else if (event.type === 'rescue') {
        pools.ring.spawn({x: wx(event.x), y: .3, z: wz(event.y), flat: true, size: [2, 16], life: .5, colour: [0xb0ffe0, 0x30e0a0], alpha: .9});
        for (let i = 0; i < 10; i++) pools.flare.spawn({x: wx(event.x) + (Math.random() - .5) * 5, y: 1 + Math.random() * 3, z: wz(event.y) + (Math.random() - .5) * 5, vy: 6 + Math.random() * 6, life: .5 + Math.random() * .4, size: [1.6, .3], colour: [0xd8fff0, 0x40e0a8]});
      } else if (event.type === 'special') {
        const car = go.cars[event.player];
        if (car) { pools.light.spawn({x: wx(car.x), y: .4, z: wz(car.y), flat: true, size: [10, 150], life: .5, colour: [0xfff6d8, 0xffb040], alpha: .7, fadeIn: .02});
          pools.ring.spawn({x: wx(car.x), y: .35, z: wz(car.y), flat: true, size: [6, 190], life: .6, colour: [0xffffff, 0xffc060], alpha: 1, fadeIn: .02}); }
      } else if (event.type === 'powerDrop') {
        pools.ring.spawn({x: wx(event.x), y: .3, z: wz(event.y), flat: true, size: [2, 14], life: .45, colour: [0xffffff, POWER_COLOURS[event.kind]], alpha: .8});
      } else if (event.type === 'powerUp' || event.type === 'powerFull') burst(event.x, event.y, POWER_COLOURS[event.kind]);
      else if (event.type === 'carHit') {
        const car = go.cars[event.player];
        if (car) for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, v = 8 + Math.random() * 14;
          pools.light.spawn({x: wx(car.x), y: 1.6, z: wz(car.y), vx: Math.cos(a) * v, vy: 4 + Math.random() * 9, vz: Math.sin(a) * v, gravity: 24, floor: .2, life: .3 + Math.random() * .3, size: [.8, .2], colour: [0xffffff, 0xff7a20], fadeIn: .01}); }
      }
    }

    for (const pool of Object.values(pools)) pool.begin();
    const ash = land === 'ash';

    // The raiders' shots first: a crimson ball in a black ring with a hot middle, pulsing, and its shadow on the ground.
    const pulse = 1 + Math.sin(clock * 20) * .1, style = SHOT[land] ?? SHOT.wash;
    if (playing) for (const shot of go.shots) {
      const x = wx(shot.x), z = wz(shot.y);
      pools.shade.now(x + .5, .12, z + .8, 4.6, 4.6, 0, 0x000000, .45, true, camera);
      if (style.glow) {
        pools.light.now(x, .2, z + .6, 8, 8, 0, 0xff2a08, .4, true, camera);
        pools.light.now(x, 1.5, z, 6.4 * pulse, 6.4 * pulse, 0, 0xff3410, .7, false, camera);
      }
      pools.ball.now(x, 1.6, z, 4.5 * pulse, 4.5 * pulse, 0, 0xffffff, 1, false, camera);
      pools.hot.now(x, 1.7, z, style.size * pulse, style.size * pulse, 0, style.core, 1, false, camera);
    }

    // Under every raider, a soft dark patch that sits it on the ground; behind every wheel, dust.
    dustOwed += dt * 34;
    const puffs = Math.floor(dustOwed);
    dustOwed -= puffs;
    const dust = (x, z, wide, strength) => pools.smoke.spawn({x: x + (Math.random() - .5) * wide, y: .5, z, vx: (Math.random() - .5) * 2, vy: .6 + Math.random(), vz: (Math.random() - .5) * 2,
      life: .7 + Math.random() * .7, size: [wide * .6, wide * (1.6 + Math.random())], colour: [look.dust, look.dust], alpha: (ash ? .4 : .36) * strength, turn: Math.random() * 6, spin: (Math.random() - .5), drag: 1, power: 1.2, fadeIn: .12});
    if (playing) for (const enemy of go.enemies) {
      const body = BODY[enemy.kind] ?? BODY.buggy, x = wx(enemy.x), z = wz(enemy.y);
      pools.shade.now(x + .5, .1, z + .6, body.w * 1.5, body.d * 1.25, 0, 0x000000, .4, true, camera);
      if (body.dust) for (let i = 0; i < puffs; i++) if (Math.random() < .55) dust(x, z - body.d * .45, body.w * .7, body.dust * .8);
      if (ash && enemy.kind !== 'turret') pools.lamp.now(x, .14, z + body.d * .5 + 6.5, 8, 13, Math.PI, 0xffe0b0, .3, true, camera);
    }
    for (const car of go.cars) {
      if (!car || !car.alive || !playing) continue;
      const x = wx(car.x), z = wz(car.y), tint = OWNER[car.index ?? 0] ?? OWNER[0];
      pools.shade.now(x + .5, .1, z + .6, 6.4, 9.6, 0, 0x000000, .42, true, camera);
      for (let i = 0; i < puffs; i++) dust(x, z + 3.4, 3, 1);
      if (ash) pools.lamp.now(x, .14, z - 12.5, 12, 22, 0, 0xfff2d0, .42, true, camera);
      // The speed pickup: pale streaks off the back wheels, longer at each level.
      const fast = car.power?.speed ?? 0;
      if (fast > 0) for (const side of [-1.5, 1.5]) pools.tracer.now(x + side, .5, z + 3.5 + fast * 1.4, .9, 5 + fast * 2.6, 0, POWER_COLOURS.speed, .22 + fast * .08, true, camera);
      // The guns' flash: it flickers, two frames in three.
      const tick = Math.floor(clock * 30) + car.index * 7;
      if (tick % 3) {
        const size = 3 + hash(tick, 3) * 2.4;
        pools.flare.now(x, 3.4, z - 4.6, size, size * 1.3, hash(tick, 5) * .5 - .25, tint.core, .95, true, camera);
        pools.light.now(x, .3, z - 5, 9, 9, 0, tint.glow, .3, true, camera);
      }
    }
    // The boss throws a wide soft shadow too, further off when it flies; its shot-away parts burn.
    if (go.boss && !go.boss.down && playing) {
      const def = go.boss.def, flies = go.boss.kind === 'gunship';
      pools.shade.now(wx(go.boss.x) + (flies ? 5 : 1), .1, wz(go.boss.y) + (flies ? 6 : 1), def.halfWidth * 2 * POINT * 1.25, def.halfHeight * 2 * POINT * 1.25, 0, 0x000000, flies ? .3 : .38, true, camera);
      if (dt > 0) for (const spot of smoking) {
        if (Math.random() < .5) pools.smoke.spawn({x: spot.x, y: spot.y + 1.5, z: spot.z, vx: 1.5, vy: 3 + Math.random() * 2, vz: 3 + Math.random() * 2, life: 1.2 + Math.random(), size: [2.2, 6 + Math.random() * 3],
          colour: [0x14100e, 0x4a4440], alpha: .6, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.1, fadeIn: .2});
        if (Math.random() < .4) pools.fire.spawn({x: spot.x + (Math.random() - .5) * 1.5, y: spot.y + 1, z: spot.z + (Math.random() - .5) * 1.5, vy: 3 + Math.random() * 3, life: .3 + Math.random() * .3,
          size: [1.2, 2.6 + Math.random() * 1.6], colour: EMBER, alpha: .5, turn: Math.random() * 6, power: 1.2});
      }
    }

    // A pickup: a soft shadow under its crate and a pool of its colour on the ground, beating.
    if (playing) for (const pickup of go.pickups ?? []) {
      const x = wx(pickup.x), z = wz(pickup.y), beat = .8 + .2 * Math.sin(clock * 6 + pickup.id);
      pools.shade.now(x + .5, .1, z + .6, 6.6, 6, 0, 0x000000, .4, true, camera);
      pools.light.now(x, .2, z, 13 * beat, 13 * beat, 0, POWER_COLOURS[pickup.kind], .34, true, camera);
    }

    // The players' shots: a hot streak, and its light on the ground as it passes.
    if (playing) for (const bullet of go.bullets) {
      const x = wx(bullet.x), z = wz(bullet.y), angle = Math.atan2(-bullet.vx, -bullet.vy), tint = OWNER[bullet.owner ?? 0] ?? OWNER[0];
      if (bullet.kind === 'rocket') {
        pools.fire.now(x + Math.sin(angle) * 1.6, 1.6, z + Math.cos(angle) * 1.6, 1.6, 3.4, angle, 0xffb050, 1, true, camera);
        pools.light.now(x, .25, z, 7, 7, 0, 0xff7a20, .4, true, camera);
        if (dt > 0 && Math.random() < .7) pools.smoke.spawn({x, y: 1.4, z: z + 1.5, vy: .6, life: .6, size: [.8, 2.6], colour: [0x8a8078, 0x6a625c], alpha: .4, turn: Math.random() * 6});
        continue;
      }
      const main = bullet.kind === 'gun';
      if (style.pale) pools.streak.now(x + Math.sin(angle) * 1.2, 1.5, z + Math.cos(angle) * 1.2, main ? 1.9 : 1.5, main ? 6.4 : 5, angle, tint.solid, .9, true, camera);
      pools.under.now(x, .22, z + 1, main ? 3.6 : 2.8, main ? 7 : 5.5, angle, tint.glow, main ? .3 : .22, true, camera);
      pools.tracer.now(x + Math.sin(angle) * 1.2, 1.6, z + Math.cos(angle) * 1.2, main ? 1.25 : 1, main ? 5.6 : 4.4, angle, tint.core, 1, true, camera);
    }
    // The stars twinkle.
    if (playing) for (const star of go.stars) {
      const glint = .5 + .5 * Math.sin(clock * 9 + star.id * 1.7);
      pools.flare.now(wx(star.x), 2, wz(star.y), 1.4 + glint * 2.2, 1.4 + glint * 2.2, clock + star.id, 0xffe070, .25 + glint * .6, false, camera);
      pools.light.now(wx(star.x), .2, wz(star.y) + .5, 3.2, 3.2, 0, 0xffb020, .2, true, camera);
    }
    // Wrecks burn where they lie.
    for (let i = burning.length - 1; i >= 0; i--) {
      const item = burning[i];
      item.age += dt; item.z += drift;
      if (item.age > item.life || item.z > 80) { burning.splice(i, 1); continue; }
      const fade = 1 - item.age / item.life;
      if (dt > 0 && Math.random() < .45 * fade + .12) pools.fire.spawn({x: item.x + (Math.random() - .5) * item.size * .5, y: 1, z: item.z + (Math.random() - .5) * item.size * .5, vy: 3 + Math.random() * 3, life: .3 + Math.random() * .3,
        size: [item.size * .3, item.size * (.5 + Math.random() * .4)], colour: EMBER, alpha: .5, turn: Math.random() * 6, power: 1.2});
      if (dt > 0 && Math.random() < .35) pools.smoke.spawn({x: item.x, y: 2, z: item.z, vx: 1.5, vy: 2.5 + Math.random() * 2, vz: -1, life: 1.4 + Math.random(), size: [item.size * .5, item.size * (1.6 + Math.random())],
        colour: [0x14100e, 0x4a4440], alpha: .5 * fade + .15, turn: Math.random() * 6, spin: Math.random() - .5, power: 1.1, fadeIn: .2});
      pools.light.now(item.x, .25, item.z, item.size * 3.4, item.size * 3.4, 0, 0xd0440c, .2 * fade * (.8 + .2 * Math.sin(clock * 17 + i)), true, camera);
    }

    for (const pool of Object.values(pools)) pool.update(dt, camera, drift);
    chunks.update(dt, drift);

    // The darkened edge, held just in front of the camera.
    const d = camera.near * 1.05, high = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d;
    edge.position.copy(camera.position).addScaledVector(camera.getWorldDirection(ahead), d);
    edge.quaternion.copy(camera.quaternion);
    edge.scale.set(high * camera.aspect, high, 1);
    edge.visible = playing;
  }

  return {
    setLand, frame, blast,
    // Paints the first stage's land before a go opens. The others are painted a little in each frame (`frame`).
    prepare() { ground.prepare(STAGES[0].ground); },
    reset() { clear(); last = 0; lastMetres = 0; wasPlaying = false; },
    // `wrecks` is where each wreck burns, in the field's points (the picture runner measures the fire there).
    stats: () => ({painting, longestPaint: longest, wrecks: burning.map(item => ({x: item.x / POINT + field.width / 2, y: item.z / POINT + field.height / 2})), sprites: Object.fromEntries(Object.entries(pools).map(([name, pool]) => [name, pool.mesh.count]))}),
  };
}
