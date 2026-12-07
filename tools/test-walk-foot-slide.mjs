// The walk's foot slide (PEOPLE-REBUILD-NIGHT-2): walk Wim, the plain grown woman and one rebuilt crew body three
// metres on flat ground through the game's own walk and measure how far a planted foot moves over the ground.
// A foot counts as planted while its sole is within 1 cm of where it stands at rest. Both feet's movement while
// planted, added together, must stay within 5 cm for each metre walked.
// node tools/test-walk-foot-slide.mjs [--view <module path>] [--trace <file.json>]
// --view measures another copy of the view (for a before-and-after sheet) and only prints; --trace writes each
// foot's path over the ground.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFile, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {advanceStoryPeople, createStoryPeople, setStoryPersonAction} from '../src/world/jobs/story-people.js';

const option = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const other = option('--view');
const {createStoryPeopleView} = await import(other ? pathToFileURL(resolve(other)).href : '../src/world/story-people-view.js');

const LIMIT = .05, WALKED = 3, PLANTED = .01, STEP = 1 / 120;
const SUBJECTS = [
  {id: 'wim', figure: 'wim', trialBody: 'wim', label: 'Wim (trial body)'},
  {id: 'plain-woman', figure: 'cinder', trialBody: 'base-woman', label: 'the plain grown woman (trial body)'},
  {id: 'clinker', label: 'Clinker (rebuilt crew body)'},
];

async function loadRealAsset(path) {
  const bytes = await readFile(new URL('../public' + path, import.meta.url));
  const loader = new GLTFLoader();
  // Node does not decode embedded JPEGs; the geometry and rig are real.
  loader.register(() => ({name: 'TEST_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

const flat = () => 0;
const results = [];
for (const subject of SUBJECTS) {
  const people = createStoryPeople([{id: subject.id, figure: subject.figure, position: {x: 0, y: 0, z: 0}, yaw: 0}]);
  const person = people[0];
  if (subject.trialBody) person.trialBody = subject.trialBody;
  const job = {storyPeople: people};
  const view = createStoryPeopleView(loadRealAsset);
  let clock = 0;
  const draw = () => { view.update(job, {x: 0, z: -4}, clock); view.group.updateMatrixWorld(true); };
  draw();
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  draw();
  // Each actor carries its figure's name.
  const actor = view.group.getObjectByName('story-person-' + (subject.figure ?? subject.id));
  let body = null;
  actor.traverse(node => {
    if (node.isSkinnedMesh && (!body || node.geometry.attributes.position.count > body.geometry.attributes.position.count))
      body = node;
  });
  // Each foot's sole: the vertices within 2 cm of the lowest point as the person stands, on each side.
  const point = new THREE.Vector3(), count = body.geometry.attributes.position.count;
  const world = [];
  for (let i = 0; i < count; i++) world.push(body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld).clone());
  const lowest = Math.min(...world.map(p => p.y));
  const local = p => actor.worldToLocal(p.clone());
  const soles = {L: [], R: []};
  world.forEach((p, i) => { if (p.y < lowest + .02) soles[local(p).x < 0 ? 'L' : 'R'].push(i); });
  assert.ok(soles.L.length && soles.R.length, subject.label + ' has two soles');
  const centre = side => {
    const c = new THREE.Vector3();
    for (const i of soles[side]) c.add(body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld));
    return c.divideScalar(soles[side].length);
  };
  const rest = {L: centre('L').y, R: centre('R').y};
  setStoryPersonAction(person, 'walk', [{x: 0, z: 40}]);
  // A second of walking first, so the turn and the start are behind.
  for (let t = 0; t < 1; t += STEP) { advanceStoryPeople(people, STEP, flat); clock += STEP; draw(); }
  assert.equal(person.action, 'walk', subject.label + ' is walking');
  const start = {...person.position};
  const last = {L: centre('L'), R: centre('R')};
  const slide = {L: 0, R: 0}, trace = {L: [], R: []};
  let lowestSole = Infinity;
  while (Math.hypot(person.position.x - start.x, person.position.z - start.z) < WALKED) {
    advanceStoryPeople(people, STEP, flat);
    clock += STEP;
    draw();
    for (const side of ['L', 'R']) {
      const now = centre(side);
      trace[side].push([+Math.hypot(now.x - start.x, now.z - start.z).toFixed(4), +(now.y - rest[side]).toFixed(4),
        +Math.hypot(person.position.x - start.x, person.position.z - start.z).toFixed(4)]);
      lowestSole = Math.min(lowestSole, now.y - rest[side]);
      if (now.y - rest[side] < PLANTED && last[side].y - rest[side] < PLANTED)
        slide[side] += Math.hypot(now.x - last[side].x, now.z - last[side].z);
      last[side] = now;
    }
  }
  const walked = Math.hypot(person.position.x - start.x, person.position.z - start.z);
  const perMetre = (slide.L + slide.R) / walked;
  results.push({subject, perMetre, slide, walked, lowestSole, trace});
  console.log(`${subject.label}: planted feet moved ${(perMetre * 100).toFixed(1)} cm for each metre walked ` +
    `(left ${(slide.L * 100).toFixed(1)} cm, right ${(slide.R * 100).toFixed(1)} cm over ${walked.toFixed(2)} m)`);
  view.dispose();
}
if (option('--trace')) await writeFile(option('--trace'), JSON.stringify(results.map(({subject, perMetre, trace}) =>
  ({label: subject.label, perMetre, trace}))));
if (!other) {
  for (const {subject, perMetre} of results)
    assert.ok(perMetre <= LIMIT, `${subject.label}'s planted feet move ${(perMetre * 100).toFixed(1)} cm for each ` +
      `metre walked, more than ${LIMIT * 100} cm`);
  console.log('Walk foot slide: every planted foot keeps within 5 cm for each metre walked.');
}
