// Every movement the crew rig bakes keeps to a body with bones (PEOPLE-MOTION-CREW, Kyle, 8 December 2026). The limits
// are tools/people-limits.mjs; docs/ART_LINE.md, "A person, whole, before any detail", says how they are measured.
//
// 1. Every clip of every body the rig bakes (the nine crew and the three Ash men), frame by frame through a whole cycle,
//    against JOINTS. Every angle is read from where the joints are in the world, never from the numbers the rig stores.
// 2. The crew on foot as the game draws them (src/rigged-fighter.js), at every speed the game drives: a planted foot
//    stays within GAIT.plantedSlide, the stride fits the gait for the speed, no foot crosses the other's line, a person
//    who stands stands, and turning on the spot takes steps.
// 3. The Ash men as the game draws them (src/world/ash-bodies.js), by the same rules at their own speeds.
// 4. Each thing the player carries, placed by the game's own code: every hand that holds it stays within CARRY_GRIP of
//    its grip on every frame, and the thing never passes through the body.
//
// Run: node tools/test-crew-motion.mjs [--only <id>]
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CARRY_GRIP, GAIT, JOINTS} from './people-limits.mjs';
import {createRiggedFighterFigures} from '../src/rigged-fighter.js';
import {createAshFigures} from '../src/world/ash-bodies.js';
import {ASH_BODIES} from '../src/world/cast.js';
import {FIGHTER_RULES} from '../src/onfoot.js';
import {createWallTown} from '../src/world/open/wall-town-ground.js';
import {buildWallTown} from '../src/world/open/looks/wall-town-look.js';
import {createCarriedBrand} from '../src/world/brand-carried.js';
import {createCarriedValve} from '../src/world/valve-carried.js';
import {createNight1WorldCarry} from '../src/first-person-night-1.js';
import {RIDER_RULE} from '../src/world/jobs/rider-rule.js';
import {BRAND_RULE} from '../src/world/jobs/brand-rule.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = path => root + path.replace(/^\//, '').replace(/^assets\//, 'public/assets/');
const CREW = ['rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk', 'vesper'];
const ASH = ['smotherer', 'thrower', 'raider'];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const FPS = 60;
const failures = [];
let checks = 0;
const fail = message => failures.push(message);
// The game builds the local fighter's hold from the duel state (src/combat-scene.js). Today's game has none.
const holdOf = (await import('../src/carry-hold.js').catch(() => null))?.holdOf ?? (() => undefined);

// -------------------------------------------------------------------------------------------------------------------
// Bodies

const cache = new Map();
async function parse(path) {
  if (!cache.has(path)) {
    const bytes = readFileSync(path);
    const loader = new GLTFLoader();
    loader.register(() => ({name: 'TEST_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
    cache.set(path, loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''));
  }
  return cache.get(path);
}
const crewPath = id => file(`public/assets/models/wasteland/crew/${id}.glb`);

const isNear = node => {
  for (let at = node; at; at = at.parent) if (/(^|[-_ ])near($|[-_ ])/i.test(String(at.userData?.lod || at.name))) return true;
  return false;
};
function nearMesh(scene) {
  let mesh = null;
  scene.traverse(node => { if (node.isSkinnedMesh && isNear(node)) mesh = node; });
  if (!mesh) throw Error('no near skin');
  return mesh;
}
function bonesOf(scene) {
  const bones = {};
  scene.traverse(node => { if (node.isBone) bones[node.name] = node; });
  return bones;
}
const SIDES = ['L', 'R'];
const V = () => new THREE.Vector3();

// What a body is at rest, measured once on the loaded file: its height, the soles, the palms and the toes, each kept in
// the frame of the bone that carries it. The same file's clone in the game has the same vertices and bone names.
function anatomy(scene) {
  scene.updateMatrixWorld(true);
  const bones = bonesOf(scene), mesh = nearMesh(scene);
  const geometry = mesh.geometry, count = geometry.attributes.position.count;
  const index = geometry.attributes.skinIndex, weight = geometry.attributes.skinWeight;
  const rest = [], owner = [], share = [];
  for (let i = 0; i < count; i++) {
    rest.push(mesh.getVertexPosition(i, V()).applyMatrix4(mesh.matrixWorld));
    let best = 0, bone = null;
    for (let slot = 0; slot < 4; slot++) {
      const w = weight.getComponent(i, slot);
      if (w > best) { best = w; bone = mesh.skeleton.bones[index.getComponent(i, slot)].name; }
    }
    owner.push(bone); share.push(best);
  }
  const ys = rest.map(p => p.y), floor = Math.min(...ys), height = Math.max(...ys) - floor;
  const restQ = Object.fromEntries(Object.entries(bones).map(([name, bone]) => [name, bone.getWorldQuaternion(new THREE.Quaternion())]));
  const result = {height, restQ, sole: {}, palm: {}, hand: {}, toe: {}, restAnkle: {}, owner, share, count};
  for (const side of SIDES) {
    const foot = [...rest.keys()].filter(i => owner[i] === 'foot' + side && share[i] > .5);
    const low = Math.min(...foot.map(i => rest[i].y));
    result.sole[side] = foot.filter(i => rest[i].y < low + .03);
    if (result.sole[side].length < 4) throw Error('no sole on foot ' + side);
    const toe = foot.reduce((a, b) => rest[b].z > rest[a].z ? b : a);
    result.toe[side] = bones['foot' + side].worldToLocal(rest[toe].clone());
    result.hand[side] = [...rest.keys()].filter(i => owner[i] === 'hand' + side && share[i] > .3);
    result.palm[side] = [...rest.keys()].filter(i => owner[i] === 'hand' + side && share[i] > .6);
    if (result.palm[side].length < 8) throw Error('no hand ' + side);
    result.restAnkle[side] = ankleAngle(bones, result.toe, side);
  }
  return result;
}

const at = (bones, name) => bones[name].getWorldPosition(V());
function axis(bones, body, name, direction) {
  const now = bones[name].getWorldQuaternion(new THREE.Quaternion());
  return direction.clone().applyQuaternion(body.restQ[name].clone().invert()).applyQuaternion(now);
}
const FORWARD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
function bend(a, b, c, forward) {
  // The angle between the two segments, positive when the middle joint lies on the forward side of the line from end to end.
  const first = b.clone().sub(a), second = c.clone().sub(b);
  const angle = THREE.MathUtils.radToDeg(first.angleTo(second));
  const line = c.clone().sub(a).normalize(), off = b.clone().sub(a);
  off.sub(line.multiplyScalar(off.dot(line)));
  return off.length() < 1e-4 || off.dot(forward) >= 0 ? angle : -angle;
}
function ankleAngle(bones, toes, side) {
  const knee = at(bones, 'shin' + side), ankle = at(bones, 'foot' + side);
  const toe = bones['foot' + side].localToWorld(toes[side].clone());
  return THREE.MathUtils.radToDeg(ankle.clone().sub(knee).angleTo(toe.sub(ankle)));
}
function joints(bones, body) {
  const out = {};
  for (const side of SIDES) {
    const hip = at(bones, 'thigh' + side), knee = at(bones, 'shin' + side), ankle = at(bones, 'foot' + side);
    // The knee: in front of the hip-to-ankle line, along the thigh's own forward.
    out['knee ' + side] = bend(hip, knee, ankle, axis(bones, body, 'thigh' + side, FORWARD));
    const shoulder = at(bones, 'upper_arm' + side), elbow = at(bones, 'forearm' + side), wrist = at(bones, 'hand' + side);
    // The elbow is a hinge: its bend is read in the upper arm's own side view, positive when the hand comes forward of
    // the upper arm's line. Seen from in front, an arm hangs with the forearm angled in or out of the upper arm's line
    // (the photographed crew stand so); that angle belongs to the shoulder's turn, not to the elbow's bend.
    const across = axis(bones, body, 'upper_arm' + side, new THREE.Vector3(1, 0, 0));
    const upper = elbow.clone().sub(shoulder).projectOnPlane(across), lower = wrist.clone().sub(elbow).projectOnPlane(across);
    out['elbow ' + side] = THREE.MathUtils.radToDeg(Math.atan2(-upper.clone().cross(lower).dot(across), upper.dot(lower)));
    const thigh = knee.clone().sub(hip).normalize();
    const forward = axis(bones, body, 'pelvis', FORWARD), up = axis(bones, body, 'pelvis', UP);
    out['hip swing ' + side] = THREE.MathUtils.radToDeg(Math.atan2(thigh.dot(forward), -thigh.dot(up)));
    out['ankle ' + side] = body.restAnkle[side] - ankleAngle(bones, body.toe, side);
  }
  return out;
}
const LIMIT = {knee: JOINTS.knee, elbow: JOINTS.elbow, 'hip swing': JOINTS.hipSwing, ankle: JOINTS.ankle};

// -------------------------------------------------------------------------------------------------------------------
// 1. Every clip, frame by frame

async function clipLimits(label, path) {
  const asset = await parse(path), scene = asset.scene, body = anatomy(scene), bones = bonesOf(scene);
  const mixer = new THREE.AnimationMixer(scene);
  for (const clip of asset.animations) {
    checks++;
    mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    action.reset().play();
    const worst = {};
    const steps = Math.max(2, Math.ceil(clip.duration * 48));
    for (let step = 0; step <= steps; step++) {
      const time = clip.duration * step / steps;
      mixer.setTime(time);
      scene.updateMatrixWorld(true);
      for (const [name, value] of Object.entries(joints(bones, body))) {
        const [low, high] = LIMIT[name.replace(/ [LR]$/, '')];
        const over = value < low ? low - value : value > high ? value - high : 0;
        if (over > (worst[name]?.over ?? 0)) worst[name] = {over, value, time};
      }
    }
    for (const [name, {value, time}] of Object.entries(worst))
      fail(`${label} ${clip.name}: ${name} ${value.toFixed(1)} degrees at ${time.toFixed(2)} s (limit ${LIMIT[name.replace(/ [LR]$/, '')].join(' to ')})`);
    action.stop();
  }
  mixer.uncacheRoot(scene);
  return asset.animations.length;
}

// -------------------------------------------------------------------------------------------------------------------
// Feet on the ground

function feet(model, body, ground) {
  const mesh = nearMesh(model), out = {};
  for (const side of SIDES) {
    let low = Infinity, x = 0, z = 0;
    for (const i of body.sole[side]) {
      const p = mesh.getVertexPosition(i, V()).applyMatrix4(mesh.matrixWorld);
      low = Math.min(low, p.y); x += p.x; z += p.z;
    }
    out[side] = {height: low - ground, x: x / body.sole[side].length, z: z / body.sole[side].length};
  }
  return out;
}

// A foot is planted while its sole is within 2 cm of the ground. Each planted spell is measured from where it began.
function steps(frames) {
  const out = {L: [], R: []};
  for (const side of SIDES) {
    let spell = null;
    for (const frame of frames) {
      const foot = frame[side];
      if (foot.height <= .02) {
        if (!spell) out[side].push(spell = {start: foot, slide: 0, frames: 0});
        spell.slide = Math.max(spell.slide, Math.hypot(foot.x - spell.start.x, foot.z - spell.start.z));
        spell.frames++;
      } else spell = null;
    }
  }
  return out;
}

function judgeGait(label, frames, {height, speed, heading, turning = false}) {
  checks++;
  const spells = steps(frames);
  const worst = Math.max(0, ...SIDES.flatMap(side => spells[side].map(spell => spell.slide)));
  if (worst > GAIT.plantedSlide) fail(`${label}: a planted foot slides ${(worst * 100).toFixed(1)} cm (limit ${GAIT.plantedSlide * 100} cm)`);
  if (turning || speed > 0) {
    // Steps: each foot lifts and comes down again.
    for (const side of SIDES) if (spells[side].length < 2) fail(`${label}: foot ${side} takes no step`);
  } else {
    for (const side of SIDES) if (spells[side].length !== 1) fail(`${label}: foot ${side} does not stand still`);
  }
  if (speed > 0) {
    const along = foot => foot.x * Math.sin(heading) + foot.z * Math.cos(heading);
    const strides = SIDES.flatMap(side => spells[side].slice(1).map((spell, i) => along(spell.start) - along(spells[side][i].start)));
    const range = speed > GAIT.walkSpeedLimit ? GAIT.runStride : GAIT.walkStride;
    strides.sort((a, b) => a - b);
    const typical = strides.length ? strides[Math.floor(strides.length / 2)] / height : NaN;
    if (!(typical >= range[0] && typical <= range[1]))
      fail(`${label}: stride ${Number.isFinite(typical) ? typical.toFixed(2) : 'none'} of the height at ${speed} m/s (${speed > GAIT.walkSpeedLimit ? 'run' : 'walk'} range ${range.join(' to ')})`);
    const across = foot => foot.x * Math.cos(heading) - foot.z * Math.sin(heading);
    const line = side => { const planted = frames.filter(f => f[side].height <= .02); return planted.reduce((sum, f) => sum + across(f[side]), 0) / Math.max(1, planted.length); };
    const lines = {L: line('L'), R: line('R')};
    let crossing = 0;
    for (const [side, other] of [['L', 'R'], ['R', 'L']]) {
      const sign = Math.sign(lines[side] - lines[other]) || 1;
      for (const frame of frames) crossing = Math.max(crossing, sign * (lines[other] - across(frame[side])));
    }
    if (crossing > GAIT.crossing) fail(`${label}: a foot crosses the other's line by ${(crossing * 100).toFixed(1)} cm (limit ${GAIT.crossing * 100} cm)`);
  }
}

// -------------------------------------------------------------------------------------------------------------------
// 2. The crew on foot, drawn by the game

async function until(test, what) {
  for (let i = 0; i < 200 && !test(); i++) await new Promise(resolve => setTimeout(resolve, 5));
  if (!test()) throw Error('timed out waiting for ' + what);
}

async function crewFigures(id) {
  const figures = createRiggedFighterFigures({loadAsset: () => parse(crewPath(id))});
  const fighter = {crewId: id, x: 0, y: 0, z: 0, yaw: 0, speed: 0, airHeight: 0, verticalSpeed: 0, knockedDown: false};
  figures.update([{fighter, local: true}], {active: true, enabled: true, time: 0, detail: 'near'});
  await until(() => figures.group.userData.crews[id] === 'ready', id);
  return figures;
}
const drawnModel = figures => figures.group.getObjectByName('rigged-fighter-0')?.children[0];

let clock = 1;
// Drive one fighter through `seconds` at the game's frame rate. `move(fighter, frame)` changes the fighter as the game's
// simulation would; `each(model, fighter, frame)` measures after the figure is posed.
function drive(figures, fighter, seconds, move, each, entry = {}) {
  const frames = Math.round(seconds * FPS);
  for (let frame = 0; frame < frames; frame++) {
    clock += 1 / FPS;
    move(fighter, frame);
    figures.update([{fighter, local: true, input: {}, ...entry}], {active: true, enabled: true, time: clock, detail: 'near'});
    const model = drawnModel(figures);
    model.updateMatrixWorld(true);
    each(model, fighter, frame);
  }
}
const player = (id, heading = .4) => ({crewId: id, x: 0, y: 0, z: 0, yaw: heading, speed: 0, airHeight: 0,
  verticalSpeed: 0, knockedDown: false, locomotion: 'idle'});
const stepAlong = (speed, heading) => fighter => {
  fighter.x += Math.sin(heading) * speed / FPS; fighter.z += Math.cos(heading) * speed / FPS;
  fighter.speed = speed; fighter.locomotion = speed > FIGHTER_RULES.walkMetersPerSecond ? 'sprint' : 'walk';
};
// The speeds the game drives on foot: a stick pushed part way, the valve heist (half pace), the fuel run (seven tenths),
// the ordinary pace, the sprint and the home burst (src/onfoot.js, src/onfoot-transition.js).
const PLAYER_SPEEDS = [1, 1.8, FIGHTER_RULES.walkMetersPerSecond * .5, FIGHTER_RULES.walkMetersPerSecond * .7,
  FIGHTER_RULES.walkMetersPerSecond, FIGHTER_RULES.sprintMetersPerSecond, FIGHTER_RULES.burstMetersPerSecond];

async function crewGait(id) {
  const body = anatomy((await parse(crewPath(id))).scene);
  const figures = await crewFigures(id);
  for (const speed of PLAYER_SPEEDS) {
    const heading = .4, fighter = player(id, heading), frames = [];
    drive(figures, fighter, .5, stepAlong(speed, heading), () => {});
    drive(figures, fighter, 3, stepAlong(speed, heading), (model, f) => frames.push(feet(model, body, f.y)),
      {input: {sprint: speed > FIGHTER_RULES.walkMetersPerSecond}});
    judgeGait(`${id} on foot at ${speed} m/s`, frames, {height: body.height, speed, heading});
  }
  // A person who stands, stands.
  {
    const fighter = player(id), frames = [];
    drive(figures, fighter, 2, f => { f.speed = 0; f.locomotion = 'idle'; }, (model, f) => frames.push(feet(model, body, f.y)));
    judgeGait(`${id} standing`, frames, {height: body.height, speed: 0});
  }
  // Turning on the spot at the keyboard's rate takes steps.
  {
    const fighter = player(id), frames = [];
    const turn = f => { f.speed = 0; f.locomotion = 'idle'; f.yaw += FIGHTER_RULES.turnRadiansPerSecond / FPS; };
    drive(figures, fighter, .5, turn, () => {});
    drive(figures, fighter, 3, turn, (model, f) => frames.push(feet(model, body, f.y)));
    judgeGait(`${id} turning on the spot`, frames, {height: body.height, speed: 0, turning: true});
  }
  figures.dispose();
}

// -------------------------------------------------------------------------------------------------------------------
// 3. The Ash men, drawn by the game

// The paces the game gives them (src/world/jobs/foot-fight-rule.js, rider-rule.js, brand-rule.js).
const ASH_SPEEDS = [RIDER_RULE.crewWalkMps, 2.4, 3.2, BRAND_RULE.ashWalkMps, RIDER_RULE.crewMps, BRAND_RULE.thiefRunMps];
const ASH_KIND = {smotherer: 'ash-smotherer', thrower: 'ash-thrower', raider: 'ash-searcher'};

async function ashGait(role) {
  const path = file(ASH_BODIES[role]);
  const body = anatomy((await parse(path)).scene);
  const figures = createAshFigures({capacity: 1, loadAsset: () => parse(path), defaultRole: role, showBoxes: false});
  let time = 10;
  const run = (actor, seconds, move, each) => {
    for (let frame = 0; frame < Math.round(seconds * FPS); frame++) {
      time += 1 / FPS;
      move(actor, time);
      figures.update([{fighter: actor}], {active: true, time, player: {x: actor.x + 4, y: 0, z: actor.z}});
      const model = figures.group.children.find(child => child.name.startsWith('Ash ') && child.visible);
      if (!model) throw Error('no Ash body drawn for ' + role);
      model.updateMatrixWorld(true);
      each(model, actor);
    }
  };
  const actor = (id, heading) => ({id, x: 0, y: 0, z: 0, yaw: heading, health: 40, footFightKind: ASH_KIND[role], ashShade: 'grey'});
  figures.update([{fighter: actor('warm', 0)}], {active: true, time});
  await figures.whenReady();
  for (const speed of ASH_SPEEDS) {
    const heading = -.7, man = actor(`ash-${role}-${speed}`, heading), frames = [];
    const walk = (a, now) => {
      a.x += Math.sin(heading) * speed / FPS; a.z += Math.cos(heading) * speed / FPS;
      a.walkedMetres = (a.walkedMetres ?? 0) + speed / FPS; a.walkedAt = now; a.approachSpeed = speed;
    };
    run(man, .5, walk, () => {});
    run(man, 3, walk, (model, a) => frames.push(feet(model, body, a.y)));
    judgeGait(`Ash ${role} at ${speed} m/s`, frames, {height: body.height, speed, heading});
  }
  {
    const man = actor(`ash-${role}-turn`, 0), frames = [];
    const turn = a => { a.yaw += 2 / FPS; };
    run(man, .5, turn, () => {});
    run(man, 3, turn, (model, a) => frames.push(feet(model, body, a.y)));
    judgeGait(`Ash ${role} turning on the spot`, frames, {height: body.height, speed: 0, turning: true});
  }
  figures.dispose();
}

// -------------------------------------------------------------------------------------------------------------------
// 4. Carried things, placed by the game's own code

function solids(object) {
  const out = [];
  object.traverseVisible(node => {
    if (!node.isMesh || node.material?.isShaderMaterial || node.material?.isMeshBasicMaterial) return;
    node.geometry.computeBoundingBox();
    out.push(node);
  });
  return out;
}
// Whether a point (in the part's own frame) lies inside the part's own shape by more than 5 mm: inside its box, and
// rays from it in three directions crossing its surface an odd number of times, by majority. A round thing's box holds
// air at its corners, so the box alone would count a hand in that air as inside the thing.
const RAYS = [new THREE.Vector3(.31, .87, .38).normalize(), new THREE.Vector3(-.72, .12, .68).normalize(), new THREE.Vector3(.2, -.6, -.77).normalize()];
function inside(part, point) {
  if (!part.geometry.boundingBox.clone().expandByScalar(-.005).containsPoint(point)) return false;
  const position = part.geometry.attributes.position, index = part.geometry.index;
  const count = index ? index.count : position.count, a = V(), b = V(), c = V(), hit = V(), triangle = new THREE.Triangle();
  const crossings = RAYS.map(() => 0);
  let nearest = Infinity;
  for (let i = 0; i < count; i += 3) {
    const [ia, ib, ic] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
    a.fromBufferAttribute(position, ia); b.fromBufferAttribute(position, ib); c.fromBufferAttribute(position, ic);
    RAYS.forEach((direction, k) => { if (new THREE.Ray(point, direction).intersectTriangle(a, b, c, false, hit)) crossings[k]++; });
    nearest = Math.min(nearest, triangle.set(a, b, c).closestPointToPoint(point, hit).distanceTo(point));
  }
  return nearest > .005 && crossings.filter(n => n % 2).length >= 2;
}
function surfaceDistance(meshes, point) {
  let best = Infinity;
  const triangle = new THREE.Triangle(), closest = V(), a = V(), b = V(), c = V();
  for (const mesh of meshes) {
    const position = mesh.geometry.attributes.position, index = mesh.geometry.index;
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      const [ia, ib, ic] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
      triangle.set(a.fromBufferAttribute(position, ia).applyMatrix4(mesh.matrixWorld),
        b.fromBufferAttribute(position, ib).applyMatrix4(mesh.matrixWorld), c.fromBufferAttribute(position, ic).applyMatrix4(mesh.matrixWorld));
      best = Math.min(best, triangle.closestPointToPoint(point, closest).distanceTo(point));
    }
  }
  return best;
}
function palms(model, body) {
  const mesh = nearMesh(model), out = {};
  for (const side of SIDES) {
    const sum = V();
    for (const i of body.palm[side]) sum.add(mesh.getVertexPosition(i, V()).applyMatrix4(mesh.matrixWorld));
    out[side] = sum.divideScalar(body.palm[side].length);
  }
  return out;
}

// One carried thing: `place(fighter, frame)` runs the game's code that draws it and returns the thing's group.
function judgeCarry(label, figures, body, speed, hands, place, entry) {
  checks++;
  const heading = .4, fighter = player(figures.id, heading);
  const local = {L: [], R: []}, skin = {L: null, R: null}, through = [];
  let solid = null, item = null;
  drive(figures, fighter, .5, stepAlong(speed, heading), () => place(fighter), entry(fighter));
  drive(figures, fighter, 2.5, stepAlong(speed, heading), (model, f, frame) => {
    item = place(f);
    if (!item?.visible) return;
    item.updateWorldMatrix(true, true);
    solid = solids(item);
    const inverse = item.matrixWorld.clone().invert(), palm = palms(model, body), mesh = nearMesh(model);
    for (const side of SIDES) local[side].push(palm[side].clone().applyMatrix4(inverse));
    // The holding hand's skin, summed in the thing's frame, for where the hand meets the thing.
    for (const side of hands) {
      skin[side] ??= body.hand[side].map(() => V());
      body.hand[side].forEach((i, k) => skin[side][k].add(mesh.getVertexPosition(i, V()).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse)));
    }
    if (frame % 3) return;
    // The thing never passes through the body: no point of the trunk, legs, head or arms (the holding hand aside) lies
    // inside one of its solid parts, read from the part's own shape.
    const holding = new Set(hands.flatMap(side => body.hand[side]));
    for (const part of solid) {
      const toPart = part.matrixWorld.clone().invert();
      for (let i = 0; i < body.count; i += 2) {
        if (holding.has(i)) continue;
        if (inside(part, mesh.getVertexPosition(i, V()).applyMatrix4(mesh.matrixWorld).applyMatrix4(toPart))) {
          through.push(`${part.name || 'part'} at ${body.owner[i]}`); break;
        }
      }
    }
  }, entry(fighter));
  if (!solid?.length) { fail(`${label}: the game draws nothing to carry`); return; }
  for (const side of hands) {
    const points = local[side], grip = points.reduce((sum, p) => sum.add(p), V()).divideScalar(points.length);
    const wander = Math.max(...points.map(p => p.distanceTo(grip)));
    if (wander > CARRY_GRIP) fail(`${label}: hand ${side} wanders ${(wander * 100).toFixed(1)} cm from its grip (limit ${CARRY_GRIP * 100} cm)`);
    // The hand touches the thing where its skin meets the thing's surface. The crew's gloved hands are 12 to 15 cm
    // across, so the middle of a hand on the thing lies 5 to 7 cm from it; a hand sunk into the thing is far from the
    // surface at every point and fails too.
    const touch = Math.min(...skin[side].map(sum => surfaceDistance(solid, sum.clone().divideScalar(points.length).applyMatrix4(item.matrixWorld))));
    if (touch > CARRY_GRIP) fail(`${label}: hand ${side} holds nothing; its skin is ${(touch * 100).toFixed(1)} cm from the thing`);
  }
  if (through.length) fail(`${label}: passes through the body (${[...new Set(through)].slice(0, 3).join('; ')})`);
}

async function carrying(id) {
  const body = anatomy((await parse(crewPath(id))).scene);
  const figures = await crewFigures(id);
  figures.id = id;
  // Ratchet's carried load (src/world/open/looks/wall-town-kept-look.js, drawn by wall-town-look.js): one crate, two
  // crates, the tin panels, the whistler and the bonnet.
  const town = createWallTown({x: 40, z: -30}, () => 0), look = buildWallTown(town);
  look.updateMatrixWorld(true);
  const load = look.getObjectByName('Ratchet/carried load');
  for (const [name, kept, asks] of [['one crate', ['crate'], {}], ['two crates', ['crate', 'crate'], {}],
    ['the tin panels', ['panels'], {}], ['the whistler', ['whistler'], {}], ['the bonnet', [], {bonnet: 'carried'}]]) {
    const record = {kept: {cargo: kept, openings: {}}, asks};
    const state = fighter => ({onFoot: true, fighter, arena: {mode: 'world-job', worldJob: {wallTown: town,
      open: {world: {open: {wallTown: record}}}}}});
    const place = fighter => {
      look.userData.updateKeptDriver(record.kept, null, {x: fighter.x, y: fighter.y, z: fighter.z, wallTownYaw: fighter.yaw}, () => 0, asks);
      return load;
    };
    for (const speed of id === 'rook' ? [1.5, FIGHTER_RULES.walkMetersPerSecond] : [FIGHTER_RULES.walkMetersPerSecond])
      judgeCarry(`${id} carrying ${name} at ${speed} m/s`, figures, body, speed, ['L', 'R'], place,
        fighter => ({hold: holdOf(state(fighter))}));
  }
  // The town brand (src/world/brand-carried.js), held in one hand.
  {
    const brand = createCarriedBrand();
    const state = fighter => ({onFoot: true, fighter, stageTimeSec: 1, arena: {mode: 'world-job', worldJob: {clockSec: 1,
      job: {steps: [{brand: true}], stepIndex: 0, stepState: {brandsUsed: 1, brandSeconds: 90}}}}});
    const place = fighter => { brand.update(state(fighter), () => 0); return brand.group; };
    for (const speed of [FIGHTER_RULES.walkMetersPerSecond])
      judgeCarry(`${id} carrying the town brand at ${speed} m/s`, figures, body, speed, [heldBy(figures, body, place, state)], place,
        fighter => ({hold: holdOf(state(fighter))}));
    brand.dispose();
  }
  // The dry pump's spare valve (src/world/valve-carried.js), held against the belly by its two ends: the mall's shoe shop
  // trip and the second trip both carry it.
  for (const missionId of ['dry-pump/mall/shoe-shop', 'dry-pump/second-trip']) {
    const valve = createCarriedValve();
    const state = fighter => ({onFoot: true, fighter, arena: {mode: 'world-job', worldJob: {open: {parts: {missions: {active: {
      mission: {id: missionId, rule: {pickup: [0, 0]}}, state: {carrying: true}}}}}}}});
    const place = fighter => { valve.update(state(fighter), () => 0); return valve.group; };
    for (const speed of id === 'rook' ? [1.5, FIGHTER_RULES.walkMetersPerSecond] : [FIGHTER_RULES.walkMetersPerSecond])
      judgeCarry(`${id} carrying the dry pump valve (${missionId}) at ${speed} m/s`, figures, body, speed, ['L', 'R'], place,
        fighter => ({hold: holdOf(state(fighter))}));
    valve.dispose();
  }
  // Night 1's tools in hand, drawn from above (src/first-person-night-1.js).
  for (const tool of ['ember-tongs', 'ember-pot', 'burning-brand']) {
    const carry = createNight1WorldCarry(), held = {tool, heat: 1};
    const state = fighter => ({onFoot: true, fighter, stageTimeSec: 1, footWeapons: null, arena: {mode: 'world-job',
      worldJob: {night1: {pot: {lumps: 3, ember: 80}}, clockSec: 1,
        job: {steps: [{id: tool === 'ember-tongs' ? 'dot-oven' : tool === 'ember-pot' ? 'walk-hearth' : 'light-gate'}],
          stepIndex: 0, stepState: {brandsUsed: 1, brandSeconds: 50}}}}});
    const place = fighter => { carry.update(held, fighter, {active: true, time: 1, drawnShift: () => 0}); return carry.group; };
    judgeCarry(`${id} carrying the ${tool.replace('-', ' ')} at ${FIGHTER_RULES.walkMetersPerSecond} m/s`, figures, body,
      FIGHTER_RULES.walkMetersPerSecond, [heldBy(figures, body, place, state)], place, fighter => ({hold: holdOf(state(fighter))}));
    carry.dispose();
  }
  figures.dispose();
}
// The hand that holds a one-handed thing is the one nearer to it.
function heldBy(figures, body, place, state) {
  const fighter = player(figures.id);
  let nearest = 'R', best = Infinity;
  drive(figures, fighter, 1 / FPS, () => {}, model => {
    const item = place(fighter);
    item.updateWorldMatrix(true, true);
    const centre = new THREE.Box3().setFromObject(item).getCenter(V()), palm = palms(model, body);
    for (const side of SIDES) if (palm[side].distanceTo(centre) < best) { best = palm[side].distanceTo(centre); nearest = side; }
  }, {hold: holdOf(state(fighter))});
  return nearest;
}

// -------------------------------------------------------------------------------------------------------------------

const crew = CREW.filter(id => !only || id === only);
const ash = ASH.filter(role => !only || 'ash-' + role === only);
for (const id of crew) await clipLimits(id, crewPath(id));
for (const role of ash) await clipLimits('Ash ' + role, file(ASH_BODIES[role]));
for (const id of crew) await crewGait(id);
for (const role of ash) await ashGait(role);
for (const id of crew) await carrying(id);

for (const line of failures) console.log('FAIL ' + line);
console.log(`Crew motion: ${checks} checks, ${failures.length} failures.`);
if (failures.length) process.exitCode = 1;
