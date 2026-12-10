// Every movement the story and town people make keeps to a body with bones (PEOPLE-MOTION-STORY; Kyle, 8 December 2026:
// a person is built and judged whole). Each person stands, talks, sits down, walks and runs (and, for those who do,
// pushes a cart or carries something) on the body the game draws, through whole cycles and the stop at the end, and
// the check fails on any frame where:
// - a knee, elbow, hip or ankle leaves `JOINTS` in tools/people-limits.mjs;
// - a foot that carries the weight slides further than `GAIT.plantedSlide` before it lifts, or the feet that carry the
//   weight, lying flat, move over the ground by more than `SLIDE_PER_METRE` in all for each metre walked or run (the
//   walk's foot slide check of PEOPLE-REBUILD-NIGHT-2, which this one replaces);
// - a stride leaves `GAIT.walkStride` or `GAIT.runStride` (a share of the person's height) for the speed moved at;
// - a foot crosses the other foot's line by more than `GAIT.crossing`, seen from behind;
// - a hand that holds a carried thing leaves its grip by more than `CARRY_GRIP`, or the thing passes through the body;
// - a person who has stopped does not stand on both feet.
// The plain grown woman's trial body (the camera stand's) walks too. The box stand-in of src/onfoot-figures.js walks and
// runs at the player's speeds against the same limits.
//
// How it measures (docs/ART_LINE.md, "A person, whole, before any detail"). Every angle comes from where the joints are
// in the world, read in the person's own frame (forward +z, the right hand at +x, up +y), never from the numbers the rig
// stores. A knee's bend is the angle between thigh and shin, positive when the knee lies in front of the line from hip
// to ankle. A hip's swing is the thigh's angle from straight down in the plane the person faces along, forward positive.
// An ankle's bend is the foot's turn against the shin, from the hip-to-toe-of-boot line the body stands with, positive
// when the toes go down. An elbow's bend is the angle between upper arm and forearm; it counts as bent backward when the
// forearm points more than 100 degrees from the front of the upper arm (the front carried from the standing arm by the
// shortest turn, so a turned upper arm may point the forearm inward or outward, never behind). A foot carries the
// weight when its sole is within 2 cm of the ground and the other foot is higher than 2 cm or at least 5 mm higher
// (lighter); its slide is the farthest the middle of its sole moves from where it landed. A held thing's grip is the
// point of its surface nearest the palm when it is first measured; after that the palm must stay with that point.
//
// node tools/test-people-motion.mjs [--only <id,id>] [--view <story view module>] [--onfoot <stand-in module>]
// --view and --onfoot measure other copies (for a before-and-after) and only print.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {ADULT_BODY, CARRY_GRIP, GAIT, JOINTS} from './people-limits.mjs';
import {PROFILES} from '../src/world/cast.js';
import {advanceStoryPeople, createStoryPeople, setStoryPersonAction, STORY_FIGURES} from '../src/world/jobs/story-people.js';
import {createHomeCrewProp, placeCrewProp} from '../src/world/open/looks/home-crew-props.js';
import {corrugated as buildingTin} from '../src/world/open/looks/home-hens-look.js';
import {HOME_CREW_STROKE_SECONDS} from '../src/world/open/content/home-ground.js';

const option = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const moduleAt = (path, fallback) => path ? pathToFileURL(resolve(path)).href : fallback;
const {createStoryPeopleView} = await import(moduleAt(option('--view'), '../src/world/story-people-view.js'));
const {createOnFootFigures} = await import(moduleAt(option('--onfoot'), '../src/onfoot-figures.js'));
const printOnly = !!(option('--view') || option('--onfoot'));
const only = option('--only')?.split(',');

const FAST = 1 / 120, SLOW = 1 / 60;
const SLIDE_PER_METRE = .05;
const DEG = 180 / Math.PI;
const flat = () => 0;
const assets = new Map();
async function loadRealAsset(path) {
  if (!assets.has(path)) assets.set(path, readFile(new URL('../public' + path, import.meta.url)).then(bytes => {
    const loader = new GLTFLoader();
    // Node does not decode embedded JPEGs; the geometry and rig are real.
    loader.register(() => ({name: 'TEST_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  }));
  return assets.get(path);
}

// Who does what beyond standing, talking, sitting, walking and running (src/world/jobs/story-people.js, the town's
// routines in src/world/open/content/people-town.js and the home builders in src/world/open/looks/home-ground-look.js).
const PUSHERS = new Set(['walker-1', 'walker-3', 'walker-6', 'walker-8', 'finch']);
const CARRIERS = {
  'haul-sack': ['cinder', 'tin-cook', 'tin-porter', 'tin-child'],
  'carry-bucket': ['moss', 'tin-child'],
  'carry-lamp': ['road-rat-lamp'],
  // The home builders' tin sheet and hammer (PEOPLE-MOTION-HOME-SHEET): the props are the look's own
  // (src/world/open/looks/home-crew-props.js), placed by the same function the Home Ground look calls.
  'home-carry-sheet': ['rook'],
  'home-hammer': ['wren'],
};
const HOME_PROP_INDEX = {'home-carry-sheet': 0, 'home-hammer': 1};
// The hands that hold what a person carries in each movement.
const HOLDS = {'haul-sack': ['L', 'R'], 'carry-bucket': ['R'], 'carry-lamp': ['R'], 'home-carry-sheet': ['L', 'R'], 'home-hammer': ['R']};
// Rell's salt rake and Dace's lantern go in their right hands whenever they are on their feet.
const ALWAYS_HOLDS = {rell: ['R'], dace: ['R']};

const faults = [];
const fault = (who, movement, what) => faults.push(`${who}, ${movement}: ${what}`);
const worst = new Map();
function note(key, value, better = Math.max) {
  worst.set(key, worst.has(key) ? better(worst.get(key), value) : value);
}

// --- Measuring one person ----------------------------------------------------------------------------------------------
const spread = (list, most) => list.length <= most ? list : Array.from({length: most}, (_, i) => list[Math.floor(i * list.length / most)]);
function strongest(attributes, i) {
  let joint = -1, weight = 0;
  for (let slot = 0; slot < 4; slot++) {
    const w = attributes.skinWeight.getComponent(i, slot);
    if (w > weight) { weight = w; joint = attributes.skinIndex.getComponent(i, slot); }
  }
  return {joint, weight};
}

function makeProbe(view, person) {
  const actor = view.group.getObjectByName('story-person-' + (person.figure ?? person.id));
  assert.ok(actor, person.id + ' is drawn');
  actor.updateMatrixWorld(true);
  // Every near skinned piece the person is drawn with: the body, and on the older figures the garments bound to it.
  const skins = [];
  actor.traverse(node => {
    if (node.isSkinnedMesh && node.userData?.lod !== 'far' && !node.name.includes('-far')) skins.push(node);
  });
  skins.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count);
  const body = skins[0];
  const bones = {};
  body.skeleton.bones.forEach((bone, index) => { bones[bone.name.replace(/_\d+$/, '').replace(/\./g, '')] = {bone, index}; });
  for (const name of ['thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'upper_armL', 'forearmL', 'handL',
    'upper_armR', 'forearmR', 'handR', 'chest', 'pelvis'])
    assert.ok(bones[name], person.id + ' has a ' + name + ' joint');
  const point = new THREE.Vector3();
  const vertices = skins.filter(skin => skin.skeleton.bones === body.skeleton.bones || skin.skeleton === body.skeleton)
    .flatMap(mesh => Array.from({length: mesh.geometry.attributes.position.count}, (_, i) => ({mesh, i})));
  const world = k => vertices[k].mesh.getVertexPosition(vertices[k].i, point).applyMatrix4(vertices[k].mesh.matrixWorld);
  const local = k => actor.worldToLocal(world(k)).clone();
  // The body as it stands, before any pose: the root is at the origin, facing +z.
  const rest = vertices.map((v, k) => local(k));
  const lowest = Math.min(...rest.map(p => p.y));
  const group = (test, most) => spread(rest.map((p, k) => k).filter(test), most);
  const soles = {L: group(k => rest[k].y < lowest + .02 && rest[k].x < 0, 40), R: group(k => rest[k].y < lowest + .02 && rest[k].x >= 0, 40)};
  const restSole = Object.fromEntries(['L', 'R'].map(side => [side, soles[side].reduce((sum, k) => sum + rest[k].y, 0) / soles[side].length]));
  const weighted = (names, least) => {
    const indices = new Set(names.map(name => bones[name].index));
    return k => { const s = strongest(vertices[k].mesh.geometry.attributes, vertices[k].i); return indices.has(s.joint) && s.weight >= least; };
  };
  const palms = {L: group(weighted(['handL'], .8), 40), R: group(weighted(['handR'], .8), 40)};
  const feet = {L: group(weighted(['footL'], .6), 40), R: group(weighted(['footR'], .6), 40)};
  const torso = group(weighted(['chest', 'pelvis', 'neck'].filter(name => bones[name]), .6), 500);
  for (const side of ['L', 'R']) {
    assert.ok(soles[side].length && palms[side].length && feet[side].length, person.id + ' has a sole, a palm and a foot ' + side);
  }
  const jointAt = name => actor.worldToLocal(bones[name].bone.getWorldPosition(new THREE.Vector3()));
  const centre = list => list.reduce((sum, i) => sum.add(local(i)), new THREE.Vector3()).divideScalar(list.length);
  const sagittal = (a, b) => Math.atan2(a.y * b.z - a.z * b.y, a.dot(b));
  // The reference lines the body stands with.
  const restUpper = {}, restAnkle = {};
  for (const side of ['L', 'R']) {
    restUpper[side] = jointAt('forearm' + side).sub(jointAt('upper_arm' + side)).normalize();
    const shin = jointAt('foot' + side).sub(jointAt('shin' + side));
    const foot = centre(feet[side]).sub(jointAt('foot' + side));
    restAnkle[side] = sagittal(shin, foot);
  }
  const forward = new THREE.Vector3(0, 0, 1), swing = new THREE.Quaternion();
  function joints() {
    const out = {};
    for (const [side, inward] of [['L', 1], ['R', -1]]) {
      const hip = jointAt('thigh' + side), knee = jointAt('shin' + side), ankle = jointAt('foot' + side);
      const thigh = knee.clone().sub(hip), shin = ankle.clone().sub(knee);
      const bend = thigh.angleTo(shin) * DEG;
      out['knee' + side] = thigh.clone().cross(shin).x < 0 ? -bend : bend;
      out['hip' + side] = Math.atan2(thigh.z, -thigh.y) * DEG;
      const foot = centre(feet[side]).sub(ankle);
      let ankleBend = (sagittal(shin, foot) - restAnkle[side]) * DEG;
      ankleBend -= 360 * Math.round(ankleBend / 360);
      out['ankle' + side] = ankleBend;
      const shoulder = jointAt('upper_arm' + side), elbow = jointAt('forearm' + side), wrist = jointAt('hand' + side);
      const upper = elbow.clone().sub(shoulder).normalize(), fore = wrist.clone().sub(elbow);
      const elbowBend = upper.angleTo(fore) * DEG;
      const front = forward.clone().applyQuaternion(swing.setFromUnitVectors(restUpper[side], upper));
      const inside = upper.clone().cross(front).multiplyScalar(-inward);
      const across = fore.clone().addScaledVector(upper, -fore.dot(upper));
      const facing = Math.abs(Math.atan2(across.dot(inside), across.dot(front))) * DEG;
      out['elbow' + side] = elbowBend > 5 && facing > 100 ? -elbowBend : elbowBend;
    }
    return out;
  }
  function soleState() {
    const out = {};
    for (const side of ['L', 'R']) {
      let low = Infinity;
      const middle = new THREE.Vector3();
      for (const k of soles[side]) {
        world(k);
        low = Math.min(low, point.y);
        middle.add(point);
      }
      middle.divideScalar(soles[side].length);
      const ground = actor.parent.localToWorld(new THREE.Vector3(0, 0, 0)).y;
      // `flat`: the middle of the sole within 1 cm of its height as the person stands (a foot not rolled onto its toes
      // or its heel).
      out[side] = {height: low - ground, flat: middle.y - ground - restSole[side] < .01, middle,
        across: actor.worldToLocal(middle.clone()).x};
    }
    return out;
  }
  const palm = side => palms[side].reduce((sum, k) => sum.add(world(k)),
    new THREE.Vector3()).divideScalar(palms[side].length);
  // The body's trunk in slices 4 cm high and 4 cm across: its front and back at each, in the person's frame.
  function trunk() {
    const slices = new Map();
    for (const i of torso) {
      const p = local(i), key = Math.round(p.y / .04) + '/' + Math.round(p.x / .04);
      const slice = slices.get(key) ?? {front: -Infinity, back: Infinity, n: 0};
      slice.front = Math.max(slice.front, p.z); slice.back = Math.min(slice.back, p.z); slice.n++;
      slices.set(key, slice);
    }
    return p => {
      const slice = slices.get(Math.round(p.y / .04) + '/' + Math.round(p.x / .04));
      return !!slice && slice.n >= 3 && p.z < slice.front - .01 && p.z > slice.back + .01;
    };
  }
  // How far each ankle is from its hip: a leg of bones cannot be longer than the body's own, so a figure whose legs look
  // stretched has its skin pulled off its bones or its feet asked to reach further than the leg goes.
  const reach = () => ({L: jointAt('thighL').distanceTo(jointAt('footL')), R: jointAt('thighR').distanceTo(jointAt('footR'))});
  return {actor, body, joints, reach, soleState, palm, trunk, height: person.height};
}

// --- The things a person holds -----------------------------------------------------------------------------------------
const NOT_CARRIED = /_wear_|story-bubble|bandage/;
function carriedThings(actor) {
  const things = new Map();
  actor.updateMatrixWorld(true);
  actor.traverse(node => {
    if (!node.isMesh || node.isSkinnedMesh || NOT_CARRIED.test(node.name)) return;
    for (let at = node; at && at !== actor; at = at.parent) if (!at.visible) return;
    // A thing is its pieces: those sharing an owner and movement in their names, or the highest group under a joint.
    const named = /^([\w-]+_[\w-]+)_/.exec(node.name);
    let top = node;
    while (top.parent && top.parent !== actor && !top.parent.isBone && !top.parent.isSkinnedMesh &&
      top.parent !== actor.children[0]) top = top.parent;
    if (/stool/i.test(top.name)) return;
    const key = named ? named[1] : top.uuid;
    if (!things.has(key)) things.set(key, {key, frame: top, meshes: []});
    things.get(key).meshes.push(node);
  });
  return [...things.values()];
}
const triangle = new THREE.Triangle(), nearest = new THREE.Vector3(), candidate = new THREE.Vector3();
function surfaceNearest(thing, to) {
  let best = Infinity;
  const result = new THREE.Vector3();
  for (const mesh of thing.meshes) {
    const {position} = mesh.geometry.attributes, index = mesh.geometry.index;
    const triangles = (index ? index.count : position.count) / 3;
    const corner = k => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(k) : k).applyMatrix4(mesh.matrixWorld);
    for (let t = 0; t < triangles; t++) {
      triangle.set(corner(3 * t), corner(3 * t + 1), corner(3 * t + 2));
      triangle.closestPointToPoint(to, candidate);
      const gap = candidate.distanceTo(to);
      if (gap < best) { best = gap; result.copy(candidate); }
    }
  }
  return {gap: best, at: result};
}
function thingPoints(thing, most = 200) {
  const out = [];
  for (const mesh of thing.meshes) {
    const {position} = mesh.geometry.attributes;
    const step = Math.max(1, Math.floor(position.count * thing.meshes.length / most));
    for (let i = 0; i < position.count; i += step) out.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
  }
  return out;
}

// --- One movement, frame by frame --------------------------------------------------------------------------------------
// `drive(person, dt, t)` moves the person (or not) and returns false when the movement's measured part is over.
async function measure({id, figure, trialBody, movement, setup, drive, step = FAST, holds = [], stop = true, gait = true, speedOf,
  cart = false, homeProp = null}) {
  const who = id + (figure && figure !== id ? ' (' + figure + ')' : '');
  const people = createStoryPeople([{id, figure, position: {x: 0, y: 0, z: 0}, yaw: 0, cart}]);
  const person = people[0];
  if (trialBody) person.trialBody = trialBody;
  const view = createStoryPeopleView(loadRealAsset);
  const job = {storyPeople: people, open: {}};
  let clock = 0, placeProp = null;
  const draw = () => {
    view.update(job, {x: person.position.x, z: person.position.z - 4}, clock, null,
      {x: person.position.x + 2, z: person.position.z + 3});
    view.group.updateMatrixWorld(true);
    if (placeProp) { placeProp(); view.group.updateMatrixWorld(true); }
  };
  draw();
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  if (homeProp !== null) {
    // The look's own prop, hung under the person like every other carried thing, placed by the look's own function.
    const prop = createHomeCrewProp(id, {tin: new THREE.MeshBasicMaterial(), post: new THREE.MeshBasicMaterial(), buildingTin});
    view.group.getObjectByName('story-person-' + id).add(prop);
    placeProp = () => placeCrewProp(prop, homeProp, person, (side, out) => view.palm(person.id, side, out));
  }
  const probe = makeProbe(view, person);
  setup?.(person, job);
  const H = probe.height;
  const planted = {L: null, R: null}, air = {L: 99, R: 99}, landings = {L: [], R: []};
  const path = {L: 0, R: 0}, before = {L: null, R: null};
  let restReach = null, grips = null, gripFrames = 0, t = 0, moving = true, stoppedAt = null, start = null;
  for (let frame = 0; frame < 2400; frame++) {
    moving = drive(person, step, t, job) !== false;
    clock += step; t += step;
    draw();
    if (moving && start === null) start = {t, distance: person.distance};
    if (!moving && stoppedAt === null) stoppedAt = {t, distance: person.distance};
    if (stoppedAt && (!gait || t - stoppedAt.t > 1.4)) break;
    // Legs: the reach of each ankle from its hip, against the body standing.
    const legs = probe.reach();
    if (!restReach) restReach = {...legs};
    for (const side of ['L', 'R']) {
      note(`${movement}|legReach|max`, legs[side] / restReach[side]);
      if (legs[side] > restReach[side] * 1.03)
        fault(who, movement, `the ${side} ankle is ${(legs[side] * 100).toFixed(0)} cm from its hip, the body standing ${(restReach[side] * 100).toFixed(0)} cm (t=${t.toFixed(2)} s)`);
    }
    // Joints.
    const angles = probe.joints();
    for (const [name, value] of Object.entries(angles)) {
      const kind = name.slice(0, -1), range = JOINTS[kind === 'hip' ? 'hipSwing' : kind];
      note(`${movement}|${kind}|min`, value, Math.min); note(`${movement}|${kind}|max`, value);
      if (value < range[0] - .5 || value > range[1] + .5)
        fault(who, movement, `${name} at ${value.toFixed(0)} degrees, outside ${range[0]} to ${range[1]} (t=${t.toFixed(2)} s)`);
    }
    // Feet.
    const soles = probe.soleState();
    for (const [side, other] of [['L', 'R'], ['R', 'L']]) {
      const h = soles[side].height, o = soles[other].height;
      const bearing = h <= .02 && (o > .02 || h <= o + .005);
      if (bearing) {
        if (!planted[side]) {
          planted[side] = {at: soles[side].middle.clone(), slide: 0, t};
          if (air[side] >= 4) landings[side].push({at: soles[side].middle.clone(), t, moving});
        }
        const slide = Math.hypot(soles[side].middle.x - planted[side].at.x, soles[side].middle.z - planted[side].at.z);
        if (slide > planted[side].slide) planted[side].slide = slide;
        if (moving && before[side] && soles[side].flat)
          path[side] += Math.hypot(soles[side].middle.x - before[side].x, soles[side].middle.z - before[side].z);
        before[side] = soles[side].flat ? soles[side].middle.clone() : null;
        air[side] = 0;
      } else {
        if (planted[side]) finishPlanting(who, movement, side, planted[side]);
        planted[side] = null;
        before[side] = null;
        air[side]++;
      }
    }
    const crossing = soles.L.across - soles.R.across;
    note(`${movement}|crossing|max`, crossing);
    if (crossing > GAIT.crossing) fault(who, movement, `the left foot crosses the right foot's line by ${(crossing * 100).toFixed(1)} cm (t=${t.toFixed(2)} s)`);
    // What the hands hold, once the pose has settled into the movement.
    // Rell's rake and Dace's lantern are put away while they sit.
    const hands = [...new Set([...holds, ...(movement === 'sit' ? [] : ALWAYS_HOLDS[figure ?? id] ?? [])])];
    if (hands.length && t > .35 && (moving || !stoppedAt || t - stoppedAt.t > .8)) {
      const things = carriedThings(probe.actor);
      if (!grips) {
        grips = [];
        if (!things.length) fault(who, movement, 'carries nothing that can be seen');
        for (const thing of things) for (const side of hands) {
          const palm = probe.palm(side), {gap, at} = surfaceNearest(thing, palm);
          grips.push({thing: thing.key, side, local: thing.frame.worldToLocal(at.clone())});
          note(`${movement}|grip|max`, gap);
          if (gap > CARRY_GRIP) fault(who, movement, `${side === 'L' ? 'left' : 'right'} hand is ${(gap * 100).toFixed(1)} cm from ${thingName(thing)}`);
        }
      } else {
        gripFrames++;
        for (const grip of grips) {
          const thing = things.find(entry => entry.key === grip.thing);
          if (!thing) { fault(who, movement, `puts down what it holds (t=${t.toFixed(2)} s)`); grips = grips.filter(g => g !== grip); continue; }
          const gap = probe.palm(grip.side).distanceTo(thing.frame.localToWorld(grip.local.clone()));
          note(`${movement}|grip|max`, gap);
          if (gap > CARRY_GRIP) {
            fault(who, movement, `${grip.side === 'L' ? 'left' : 'right'} hand leaves its grip on ${thingName(thing)} by ${(gap * 100).toFixed(1)} cm (t=${t.toFixed(2)} s)`);
            grip.local = thing.frame.worldToLocal(surfaceNearest(thing, probe.palm(grip.side)).at);
          }
        }
        if (gripFrames % 6 === 1) {
          const inside = probe.trunk();
          for (const thing of things) {
            const through = thingPoints(thing).filter(p => inside(probe.actor.worldToLocal(p))).length;
            if (through) fault(who, movement, `${thingName(thing)} passes through the body (${through} points, t=${t.toFixed(2)} s)`);
          }
        }
      }
    }
  }
  for (const side of ['L', 'R']) if (planted[side]) finishPlanting(who, movement, side, planted[side]);
  // Strides: one foot's landing to the same foot's next, while the person moves.
  if (gait && start && stoppedAt) {
    const speed = speedOf?.(person) ?? (stoppedAt.distance - start.distance) / Math.max(1e-6, stoppedAt.t - start.t);
    const range = speed > GAIT.walkSpeedLimit ? GAIT.runStride : GAIT.walkStride;
    let strides = 0;
    for (const side of ['L', 'R']) {
      const steps = landings[side].filter(landing => landing.moving && landing.t > start.t + .3);
      for (let k = 1; k < steps.length; k++) {
        const stride = Math.hypot(steps[k].at.x - steps[k - 1].at.x, steps[k].at.z - steps[k - 1].at.z) / H;
        strides++;
        note(`${movement}|stride|min`, stride, Math.min); note(`${movement}|stride|max`, stride);
        if (stride < range[0] - .005 || stride > range[1] + .005)
          fault(who, movement, `a stride of ${stride.toFixed(2)} of the height at ${speed.toFixed(2)} m/s, outside ${range[0]} to ${range[1]}`);
      }
    }
    if (!strides) fault(who, movement, `takes no measurable stride at ${speed.toFixed(2)} m/s`);
    const travelled = stoppedAt.distance - start.distance, perMetre = (path.L + path.R) / Math.max(1e-6, travelled);
    note(`${movement}|slide per metre|max`, perMetre);
    if (perMetre > SLIDE_PER_METRE) fault(who, movement, `its planted feet move ${(perMetre * 100).toFixed(1)} cm for each metre `
      + `moved, more than ${SLIDE_PER_METRE * 100} cm`);
  }
  // A person who has stopped stands on both feet.
  if (stop && stoppedAt) {
    const soles = probe.soleState(), angles = probe.joints();
    const standing = ['L', 'R'].every(side => soles[side].height <= .02 && Math.abs(angles['hip' + side]) <= 15 &&
      Math.abs(angles['knee' + side]) <= 20);
    if (!standing) fault(who, movement, `has stopped but does not stand on both feet (soles ${soles.L.height.toFixed(3)} and ` +
      `${soles.R.height.toFixed(3)} m up, hips ${angles.hipL.toFixed(0)} and ${angles.hipR.toFixed(0)}, knees ` +
      `${angles.kneeL.toFixed(0)} and ${angles.kneeR.toFixed(0)} degrees)`);
  }
  view.dispose();
}
const thingName = thing => thing.frame.name || thing.meshes[0].name || 'the carried thing';
function finishPlanting(who, movement, side, planting) {
  note(`${movement}|slide|max`, planting.slide);
  if (planting.slide > GAIT.plantedSlide)
    fault(who, movement, `the ${side === 'L' ? 'left' : 'right'} foot slides ${(planting.slide * 100).toFixed(1)} cm while it carries the weight (from t=${planting.t.toFixed(2)} s)`);
}

// The person walks or runs along +z through the job's own movement until the path ends, then stands.
const along = (action, metres) => person => setStoryPersonAction(person, action, [{x: 0, z: metres}]);
const byJob = (person, dt) => { const was = person.action; advanceStoryPeople([person], dt, flat); return was !== 'stand'; };
// A carrier the job does not move (the town's routines move them): carried along at the person's walking pace.
const carried = (seconds, action) => (person, dt, t) => {
  if (t > seconds) return false;
  person.action = action;
  const pace = STORY_FIGURES[person.figure ?? person.id].pace;
  person.position.z += pace * dt; person.distance += pace * dt; person.yaw = 0;
  return true;
};
const still = seconds => (person, dt, t) => t <= seconds;
// The builder's strokes: the work clock the Home Ground look gives `workPhase`.
const hammering = seconds => (person, dt, t) => {
  if (t > seconds) return false;
  person.action = 'home-hammer';
  person.workPhase = t % HOME_CREW_STROKE_SECONDS / HOME_CREW_STROKE_SECONDS;
  return true;
};

const subjects = PROFILES.map(([id]) => id).filter(id => !only || only.includes(id));
for (const id of subjects) {
  const pace = STORY_FIGURES[id].pace;
  await measure({id, movement: 'stand', step: SLOW, drive: still(1), stop: false, gait: false});
  await measure({id, movement: 'talk', step: SLOW, drive: still(2), stop: false, gait: false, setup: (person, job) => { job.storySpeaker = id; }});
  await measure({id, movement: 'sit', step: SLOW, drive: (person, dt, t) => {
    if (t > .5 && person.action !== 'sit') setStoryPersonAction(person, 'sit');
    return t <= 3;
  }, stop: false, gait: false});
  await measure({id, movement: 'walk', setup: along('walk', pace * 3.2), drive: byJob});
  await measure({id, movement: 'run', setup: along('run', pace * 3.15 * 2.6), drive: byJob});
  if (PUSHERS.has(id)) await measure({id, movement: 'push', cart: true, setup: along('push-cart', pace * .72 * 3.4), drive: byJob});
  for (const [action, carriers] of Object.entries(CARRIERS)) {
    if (!carriers.includes(id)) continue;
    if (action in HOME_PROP_INDEX) {
      const homeProp = HOME_PROP_INDEX[action];
      await measure({id, movement: action, holds: HOLDS[action], homeProp, step: SLOW, stop: false, gait: false,
        drive: homeProp ? hammering(3.5) : still(3.2),
        setup: person => { person.action = action; person.carrying = true; }});
      continue;
    }
    await measure({id, movement: action, holds: HOLDS[action], drive: carried(3.2, action),
      setup: person => { person.action = action; person.carrying = true; }});
  }
  // Odessa holds a billet in her left hand at her post (TIN_TASKS).
  if (id === 'odessa') await measure({id, movement: 'carry (standing)', step: SLOW, holds: ['L'], drive: still(1.5), stop: false,
    gait: false, setup: person => setStoryPersonAction(person, 'carry')});
}
// The plain grown woman's trial body, on the camera stand in Cinder's place.
if (!only || only.includes('plain-woman')) await measure({id: 'cinder', trialBody: 'base-woman', movement: 'walk (trial body)',
  setup: along('walk', STORY_FIGURES.cinder.pace * 3.2), drive: byJob});

// --- The box stand-in --------------------------------------------------------------------------------------------------
// It draws the player and the crews on foot where no body is loaded. Its legs are two limbs each, hip to knee and knee
// to ankle, and a boot box; it is measured at a slow stick walk, the held walk key and the sprint.
if (!only || only.includes('stand-in')) {
  const figures = createOnFootFigures({capacity: 1});
  const limbs = figures.meshes.limbs, plates = figures.meshes.plates;
  const matrix = new THREE.Matrix4();
  const ends = index => {
    limbs.getMatrixAt(index, matrix);
    return [new THREE.Vector3(0, -.5, 0).applyMatrix4(matrix), new THREE.Vector3(0, .5, 0).applyMatrix4(matrix)];
  };
  const box = index => {
    plates.getMatrixAt(index, matrix);
    const centre = new THREE.Vector3().setFromMatrixPosition(matrix), size = new THREE.Vector3().setFromMatrixScale(matrix);
    return {centre, bottom: centre.y - size.y / 2, top: centre.y + size.y / 2};
  };
  for (const speed of [1.2, 4.5, 7.5]) {
    const movement = 'stand-in ' + speed + ' m/s';
    const fighter = {id: 'stand-in', crewId: 'rook', x: 0, y: 0, z: 0, yaw: 0, steps: 0, speed: 0, airHeight: 0};
    figures.update([{fighter}], {active: true});
    let top = 0;
    for (let index = 0; index < 12; index++) top = Math.max(top, box(index).top);
    const sphere = figures.meshes.joints;
    for (let index = 0; index < 5; index++) {
      sphere.getMatrixAt(index, matrix);
      const y = new THREE.Vector3().setFromMatrixPosition(matrix).y, s = new THREE.Vector3().setFromMatrixScale(matrix).y;
      top = Math.max(top, y + s / 2);
    }
    // Its legs are far shorter for its height than any adult's: its hips stand at about 0.37 of its height, against
    // ADULT_BODY.leg's range. A planted foot cannot reach 0.65 of its height ahead of the other, so its stride is judged
    // against the height of an adult whose hips stand where its hips do.
    const hips = ends(4)[0].y, H = hips / ((ADULT_BODY.leg[0] + ADULT_BODY.leg[1]) / 2);
    assert.ok(hips / top < ADULT_BODY.leg[0], 'the box stand-in still has short legs for its height (' + (hips / top).toFixed(2) + ')');
    const planted = {L: null, R: null}, air = {L: 99, R: 99}, landings = {L: [], R: []};
    let t = 0;
    for (let frame = 0; frame < 3 / FAST; frame++) {
      t += FAST;
      fighter.z += speed * FAST; fighter.speed = speed;
      if (frame % 2 === 0) fighter.steps++;
      figures.update([{fighter}], {active: true});
      const feet = {};
      for (const [side, offset, boot] of [['L', 0, 5], ['R', 2, 6]]) {
        const [hip, knee] = ends(4 + offset), [, ankle] = ends(5 + offset);
        const thigh = knee.clone().sub(hip), shin = ankle.clone().sub(knee);
        const bend = thigh.angleTo(shin) * DEG, signed = thigh.clone().cross(shin).x < 0 ? -bend : bend;
        const swing = Math.atan2(thigh.z, -thigh.y) * DEG;
        note(`${movement}|knee|min`, signed, Math.min); note(`${movement}|knee|max`, signed);
        note(`${movement}|hip|min`, swing, Math.min); note(`${movement}|hip|max`, swing);
        if (signed < JOINTS.knee[0] - .5 || signed > JOINTS.knee[1] + .5)
          fault('the box stand-in', movement, `knee${side} at ${signed.toFixed(0)} degrees, outside ${JOINTS.knee[0]} to ${JOINTS.knee[1]} (t=${t.toFixed(2)} s)`);
        if (swing < JOINTS.hipSwing[0] - .5 || swing > JOINTS.hipSwing[1] + .5)
          fault('the box stand-in', movement, `hip${side} at ${swing.toFixed(0)} degrees, outside ${JOINTS.hipSwing[0]} to ${JOINTS.hipSwing[1]} (t=${t.toFixed(2)} s)`);
        feet[side] = box(boot);
      }
      for (const [side, other] of [['L', 'R'], ['R', 'L']]) {
        const h = feet[side].bottom, o = feet[other].bottom;
        if (h <= .02 && (o > .02 || h <= o + .005)) {
          if (!planted[side]) {
            planted[side] = {at: feet[side].centre.clone(), slide: 0, t};
            if (air[side] >= 4) landings[side].push(feet[side].centre.clone());
          }
          planted[side].slide = Math.max(planted[side].slide, feet[side].centre.distanceTo(planted[side].at.clone().setY(feet[side].centre.y)));
          air[side] = 0;
        } else {
          if (planted[side]) finishPlanting('the box stand-in', movement, side, planted[side]);
          planted[side] = null; air[side]++;
        }
      }
    }
    for (const side of ['L', 'R']) if (planted[side]) finishPlanting('the box stand-in', movement, side, planted[side]);
    const range = speed > GAIT.walkSpeedLimit ? GAIT.runStride : GAIT.walkStride;
    let strides = 0;
    for (const side of ['L', 'R']) for (let k = 2; k < landings[side].length; k++) {
      const stride = landings[side][k].distanceTo(landings[side][k - 1]) / H;
      strides++;
      note(`${movement}|stride|min`, stride, Math.min); note(`${movement}|stride|max`, stride);
      if (stride < range[0] - .005 || stride > range[1] + .005)
        fault('the box stand-in', movement, `a stride of ${stride.toFixed(2)} of its height at ${speed} m/s, outside ${range[0]} to ${range[1]}`);
    }
    if (!strides) fault('the box stand-in', movement, `takes no measurable stride at ${speed} m/s (its feet never rest on the ground)`);
  }
  figures.dispose();
}

// --- Report ------------------------------------------------------------------------------------------------------------
const table = new Map();
for (const [key, value] of worst) {
  const [movement, measure, end] = key.split('|');
  if (!table.has(movement)) table.set(movement, {});
  table.get(movement)[measure + ' ' + end] = value;
}
for (const [movement, row] of table) {
  const show = (name, unit = '', scale = 1, digits = 0) => row[name] === undefined ? '' :
    ` ${name.replace(' min', ' from').replace(' max', ' to')} ${(row[name] * scale).toFixed(digits)}${unit}`;
  console.log(`${movement}:` + show('knee min') + show('knee max') + show('hip min') + show('hip max') +
    show('elbow min') + show('elbow max') + show('ankle min') + show('ankle max') +
    show('slide max', ' cm', 100, 1) + show('slide per metre max', ' cm a metre', 100, 1) + show('stride min', ' H', 1, 2) + show('stride max', ' H', 1, 2) +
    show('crossing max', ' cm', 100, 1) + show('grip max', ' cm', 100, 1) + show('legReach max', ' x standing', 1, 3));
}
const grouped = new Map();
for (const line of faults) {
  const [who, rest] = [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 2)];
  const kind = rest.replace(/[-\d.]+/g, '#').replace(/\(.*\)/, '').trim();
  if (!grouped.has(kind)) grouped.set(kind, {count: 0, who: new Set(), example: line});
  const entry = grouped.get(kind); entry.count++; entry.who.add(who.split(',')[0]);
}
if (faults.length) {
  console.log(`\n${faults.length} faults in ${grouped.size} kinds:`);
  for (const [kind, {count, who, example}] of grouped)
    console.log(`- ${count} x ${kind}\n    e.g. ${example}\n    people: ${[...who].slice(0, 14).join(', ')}${who.size > 14 ? ' and ' + (who.size - 14) + ' more' : ''}`);
}
if (!printOnly) {
  assert.equal(faults.length, 0, faults.length + ' frames or moments where a person moves in a way no body with bones can');
  console.log('People motion: every story and town person, and the box stand-in, moves within the limits of a body with bones.');
}
