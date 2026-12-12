// PEOPLE-REBUILD-NIGHT-2, "How a walker body carries two heads and two coats". Each walker body (people/walker-1.glb to
// people/walker-4.glb) carries, at both its levels, a second set of picture positions that differs from the first only
// on the head, and a mark on every point of its outer garment. The game's view gives each walker its body, face and
// shade (WALKER_LOOKS): the second face moves only head points to the second face, and the second shade colours only
// marked points. In the game a walker draws her near level within FAR_LEVEL_METRES of the player's eye and her far
// level beyond it. No renderer, storage or network: the real files and the real view, in memory.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createStoryPeople} from '../src/world/jobs/story-people.js';
import {createStoryPeopleView, FAR_LEVEL_METRES, WALKER_LOOKS, WALKER_SHADES} from '../src/world/story-people-view.js';

const BODIES = ['walker-1', 'walker-2', 'walker-3', 'walker-4'];
const LIMITS = {near: 6500, far: 1740};

async function load(path) {
  const bytes = readFileSync(new URL('../public' + path, import.meta.url));
  const loader = new GLTFLoader();
  // Node does not decode embedded JPEGs; the geometry and rig are the real ones.
  loader.register(() => ({name: 'TEST_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

// Points carried by the head and neck joints (more than half their weight).
function headPoints(mesh) {
  const names = mesh.skeleton.bones.map(b => b.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const joints = new Set(names.flatMap((name, i) => ['head', 'neck'].includes(name) ? [i] : []));
  assert.ok(joints.has(names.indexOf('head')), mesh.name + ' has a head joint');
  const index = mesh.geometry.attributes.skinIndex, weight = mesh.geometry.attributes.skinWeight;
  const out = new Uint8Array(index.count);
  for (let i = 0; i < index.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (joints.has(index.getComponent(i, k))) w += weight.getComponent(i, k);
    out[i] = w > .5 ? 1 : 0;
  }
  return out;
}

const same = (a, b, i) => a.getX(i) === b.getX(i) && a.getY(i) === b.getY(i);

// The files themselves.
const levels = {};
for (const body of BODIES) {
  const path = '/assets/models/wasteland/people/' + body + '.glb';
  assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);
  const {scene} = await load(path);
  const meshes = [];
  scene.traverse(node => { if (node.isSkinnedMesh) meshes.push(node); });
  const found = {};
  for (const mesh of meshes) {
    const level = mesh.userData.lod === 'far' || mesh.name.includes('-far') ? 'far' : 'near';
    assert.ok(!found[level], body + ' has one ' + level + ' level');
    const g = mesh.geometry, uv = g.attributes.uv, uv1 = g.attributes.uv1, marks = g.attributes._garment;
    assert.ok(uv1 && uv1.count === uv.count, body + ' ' + level + ': the second face\'s picture positions');
    assert.ok(marks && marks.count === uv.count, body + ' ' + level + ': the garment mark');
    assert.ok(g.index.count / 3 <= LIMITS[level], body + ' ' + level + ' triangle budget');
    const head = headPoints(mesh);
    let moved = 0, marked = 0;
    for (let i = 0; i < uv.count; i++) {
      const m = marks.getX(i);
      assert.ok(m === 0 || m === 1, body + ' ' + level + ': a garment mark is 0 or 1');
      marked += m;
      if (!same(uv, uv1, i)) {
        assert.equal(head[i], 1, body + ' ' + level + ': point ' + i + ' leads to the second face but is not on the head');
        moved++;
      }
    }
    assert.ok(moved >= (level === 'near' ? 300 : 60), body + ' ' + level + ': the head carries the second face (' + moved + ' points)');
    assert.ok(marked >= (level === 'near' ? 200 : 40) && marked < uv.count / 2, body + ' ' + level + ': the garment is marked (' + marked + ' points)');
    found[level] = {mesh, head, moved, marked};
    console.log(body, level, g.index.count / 3, 'triangles,', moved, 'points to the second face,', marked, 'garment points');
  }
  assert.deepEqual(Object.keys(found).sort(), ['far', 'near'], body + ' has a near and a far level');
  levels[body] = found;
}

// The looks the game gives the eight walkers: walkers 1 to 4 the first face and shade, walkers 5 to 8 the second.
assert.deepEqual(WALKER_LOOKS['walker-1'], {body: 'walker-1', head: 0, shade: 0});
assert.deepEqual(WALKER_LOOKS['walker-5'], {body: 'walker-1', head: 1, shade: 1});
assert.deepEqual(WALKER_LOOKS['walker-2'], {body: 'walker-2', head: 0, shade: 0});
assert.deepEqual(WALKER_LOOKS['walker-6'], {body: 'walker-2', head: 1, shade: 1});
assert.deepEqual(WALKER_LOOKS['walker-3'], {body: 'walker-3', head: 0, shade: 0});
assert.deepEqual(WALKER_LOOKS['walker-7'], {body: 'walker-3', head: 1, shade: 1});
assert.deepEqual(WALKER_LOOKS['walker-4'], {body: 'walker-4', head: 0, shade: 0});
assert.deepEqual(WALKER_LOOKS['walker-8'], {body: 'walker-4', head: 1, shade: 1});
for (const body of BODIES) {
  const tone = WALKER_SHADES[body];
  assert.equal(tone.length, 3);
  // Undyed: the three channels within a fifth of each other, and a clear step from the photographed cloth.
  assert.ok(Math.max(...tone) / Math.min(...tone) < 1.4, body + ': the second shade is undyed');
  assert.ok(Math.abs(tone.reduce((a, b) => a + b) / 3 - 1) > .25, body + ': the second shade is a clear step lighter or darker');
}

// The view: each body at each level, in all four mixes of face and shade, and each walker in its own look.
const assets = new Map();
const loadAsset = path => { if (!assets.has(path)) assets.set(path, load(path)); return assets.get(path); };
// The one level drawn, seen from `metres` away.
async function worn(person, metres = 3) {
  const view = createStoryPeopleView(loadAsset);
  const job = {storyPeople: [person]};
  view.update(job, {x: 0, z: metres}, 0);
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  view.update(job, {x: 0, z: metres}, 1 / 60);
  let mesh = null;
  view.group.traverse(node => { if (node.isSkinnedMesh && node.visible) { assert.ok(!mesh, 'one body drawn'); mesh = node; } });
  return {view, mesh};
}
const cases = [];
// The camera stand asks for each level and each mix of face and shade; in the game each walker wears her own look,
// near and far by distance.
for (const body of BODIES) for (const level of ['near', 'far']) for (const [head, shade] of [[0, 0], [1, 0], [0, 1], [1, 1]])
  cases.push({id: body, body, level, stand: true, look: {head, shade}, expect: {head, shade}});
for (const id of ['walker-1', 'walker-5', 'walker-2', 'walker-6', 'walker-3', 'walker-7', 'walker-4', 'walker-8'])
  for (const level of ['near', 'far'])
    cases.push({id, body: WALKER_LOOKS[id].body, level, look: null, expect: WALKER_LOOKS[id]});
for (const {id, figure = id, body, level, stand, look, expect} of cases) {
  const person = createStoryPeople([{id, figure, position: {x: 0, y: 0, z: 0}}])[0];
  if (stand) person.trialLevel = level;
  if (look) person.trialLook = look;
  const {view, mesh} = await worn(person, level === 'far' ? FAR_LEVEL_METRES + 8 : 3);
  const name = `${id} on ${body}, ${level}, face ${expect.head + 1}, shade ${expect.shade + 1}`;
  const source = levels[body][level], g = mesh.geometry, original = source.mesh.geometry.attributes;
  assert.equal(g.attributes.position.count, original.position.count, name + ': the ' + level + ' level is drawn');
  const uv = g.attributes.uv, colour = g.attributes.color, marks = original._garment;
  assert.ok(colour, name + ': the shade is drawn by point');
  assert.ok(mesh.material.vertexColors, name + ': the material reads the shade');
  let moved = 0, shaded = 0;
  for (let i = 0; i < uv.count; i++) {
    const expected = expect.head ? original.uv1 : original.uv;
    assert.ok(same(uv, expected, i), name + ': point ' + i + ' has the wrong picture position');
    if (!same(uv, original.uv, i)) { assert.equal(source.head[i], 1, name + ': a point off the head moved'); moved++; }
    const tinted = [0, 1, 2].some(c => colour.getComponent(i, c) !== 1);
    if (tinted) { assert.equal(marks.getX(i), 1, name + ': an unmarked point took the shade'); shaded++; }
    if (expect.shade && marks.getX(i) === 1)
      assert.deepEqual([0, 1, 2].map(c => +colour.getComponent(i, c).toFixed(4)), WALKER_SHADES[body].map(v => +v.toFixed(4)), name);
  }
  assert.equal(moved, expect.head ? source.moved : 0, name + ': head points moved');
  assert.equal(shaded, expect.shade ? source.marked : 0, name + ': points in the second shade');
  view.dispose();
}
// Anyone else drawn in a walker's figure, named or not, keeps the old drawing, so no stallholder or guest wears a
// Walker's carved face (PEOPLE-REBUILD-NIGHT-2, "How Night 2's people move into the game").
for (const [id, figure, node] of [['ratchet-stallholder-1', 'walker-1', 'skin-walker-a'], ['captain-imre', 'walker-3', 'skin-walker-c']]) {
  const person = createStoryPeople([{id, figure, position: {x: 0, y: 0, z: 0}}])[0];
  const {view, mesh} = await worn(person);
  assert.equal(mesh.name, node, id + ' keeps the old drawing of ' + figure);
  assert.ok(!mesh.geometry.getAttribute('uv1'), id + ' wears no walker look');
  view.dispose();
}
// The line of families (PEOPLE-REBUILD-LATER-NIGHTS, "The line of families"): four people of their own, three on a
// Walker body and the child on Wim's, each in a coat shade of its own and carrying bedding built in the view. Only
// their coats take the shade; their faces are the bodies' own pictures, and the child's hand is not tinted.
const {FAMILY_BODIES} = await import('../src/world/cast.js');
assert.deepEqual(FAMILY_BODIES, {'day-4-family-1': 'walker-1', 'day-4-family-2': 'walker-2', 'day-4-family-3': 'walker-4',
  'day-4-family-4': 'wim'});
const wim = {};
{
  const {scene} = await load('/assets/models/wasteland/people/wim.glb');
  scene.traverse(node => { if (node.isSkinnedMesh) wim[node.userData.lod === 'far' || node.name.includes('-far') ? 'far' : 'near'] = node; });
  assert.deepEqual(Object.keys(wim).sort(), ['far', 'near'], 'Wim\'s body has a near and a far level');
}
// Points carried by the head, neck, hands and fingers (more than half their weight): left untinted.
function skinPoints(mesh) {
  const names = mesh.skeleton.bones.map(b => b.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const joints = new Set(names.flatMap((name, i) => /^(head|neck|hand|finger|thumb)/i.test(name) ? [i] : []));
  const index = mesh.geometry.attributes.skinIndex, weight = mesh.geometry.attributes.skinWeight, out = new Uint8Array(index.count);
  for (let i = 0; i < index.count; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (joints.has(index.getComponent(i, k))) w += weight.getComponent(i, k);
    out[i] = w > .5 ? 1 : 0;
  }
  return out;
}
let families = 0;
for (const [id, file] of Object.entries(FAMILY_BODIES)) {
  const look = WALKER_LOOKS[id];
  assert.equal(look.body, file, id + ' wears the look of its own body');
  assert.equal(look.tone.length, 3);
  assert.ok(Math.max(...look.tone) / Math.min(...look.tone) < 1.4, id + ': the coat shade is undyed');
  for (const level of ['near', 'far']) {
    const person = createStoryPeople([{id, position: {x: 0, y: 0, z: 0}}])[0];
    const {view, mesh} = await worn(person, level === 'far' ? FAR_LEVEL_METRES + 8 : 3);
    const name = `${id} on ${file}, ${level}`;
    const source = file === 'wim' ? wim[level] : levels[file][level].mesh, original = source.geometry.attributes;
    assert.equal(mesh.geometry.attributes.position.count, original.position.count, name + ': the ' + level + ' level of ' + file + ' is drawn');
    const uv = mesh.geometry.attributes.uv, colour = mesh.geometry.attributes.color;
    const expectedUv = look.head ? original.uv1 : original.uv;
    const coat = file === 'wim' ? skinPoints(source).map(v => 1 - v) : original._garment.array;
    let shaded = 0;
    for (let i = 0; i < uv.count; i++) {
      assert.ok(same(uv, expectedUv, i), name + ': point ' + i + ' has the wrong picture position');
      const rgb = [0, 1, 2].map(c => +colour.getComponent(i, c).toFixed(4));
      if (coat[i]) { assert.deepEqual(rgb, look.tone.map(v => +v.toFixed(4)), name + ': a coat point in the shade'); shaded++; }
      else assert.deepEqual(rgb, [1, 1, 1], name + ': point ' + i + ' off the coat took the shade');
    }
    assert.ok(shaded >= (level === 'near' ? 200 : 40), name + ': the coat takes the shade (' + shaded + ' points)');
    // Bedding: the man, the woman and the old woman carry theirs; the child carries nothing.
    const bedding = [];
    view.group.traverse(node => { if (node.name === id + '-bedding') bedding.push(node); });
    assert.equal(bedding.length, {'day-4-family-1': 1, 'day-4-family-2': 2, 'day-4-family-3': 1, 'day-4-family-4': 0}[id], name + ': its bedding');
    for (const node of bedding) assert.ok(node.parent?.isBone, name + ': the bedding moves with a joint');
    // Each piece is one shape with one drawn cloth picture, and the light reads its weave.
    for (const node of bedding) {
      assert.ok(node.material.map?.image?.data?.length > 0 && node.material.bumpMap, name + ': the bedding has a drawn cloth picture');
      assert.ok(node.geometry.attributes.uv && node.geometry.attributes.color, name + ': the bedding is placed on its picture and shaded');
      for (const v of node.geometry.attributes.position.array) assert.ok(Number.isFinite(v), name + ': a bedding point is not a number');
    }
    view.dispose();
    families++;
  }
}
// Night 5 (PEOPLE-REBUILD-LATER-NIGHTS, part 5b): standing a watch, each of the four has one thing in place of the
// day's load: the man a pole that stands on the ground beside him, the woman her pan, the child a small pan, and the
// old woman her blanket. A dressed figure may draw 8,000 triangles and a body takes up to 6,500, so a load has 1,500.
let watches = 0;
for (const id of Object.keys(FAMILY_BODIES)) for (const watch of ['fence', 'ease']) {
  const person = createStoryPeople([{id, position: {x: 0, y: 0, z: 0}, watch}])[0];
  assert.equal(person.watch, watch, id + ' is told it stands a watch');
  const {view, mesh} = await worn(person);
  const things = [];
  view.group.traverse(node => { if (node.name === id + '-bedding') things.push(node); });
  assert.equal(things.length, 1, id + ' on watch has one thing');
  const [thing] = things, triangles = (thing.geometry.index?.count ?? thing.geometry.attributes.position.count) / 3;
  assert.ok(thing.material.map?.image?.data?.length > 0 && thing.material.bumpMap, id + ' on watch: its thing has a drawn picture');
  assert.ok(triangles <= 1500, id + ' on watch: its thing has ' + triangles + ' triangles');
  assert.ok((mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3 + triangles <= 8000, id + ' on watch stays within 8,000 triangles');
  if (id === 'day-4-family-1') {
    // The pole stands on the ground he stands on, upright, within reach of his right hand.
    const root = view.group.getObjectByName('story-person-' + id);
    assert.equal(thing.parent, root, 'the pole stands with him, not on a joint');
    assert.equal(thing.position.y, 0, 'the pole\'s foot is on the ground');
    const hand = new THREE.Vector3();
    root.traverse(node => { if (node.isBone && node.name.replace(/_\d+$/, '').replace(/\./g, '') === 'handR') node.getWorldPosition(hand); });
    root.worldToLocal(hand);
    const apart = Math.hypot(hand.x - thing.position.x, hand.z - thing.position.z);
    assert.ok(apart < .12 && hand.y > .9 && hand.y < 1.5, 'his right hand is on the pole (' + apart.toFixed(3) + ' m from it, ' + hand.y.toFixed(2) + ' m up)');
  } else assert.ok(thing.parent?.isBone, id + ' on watch: its thing moves with a joint');
  view.dispose();
  watches++;
}
console.log('Walker looks: both levels of all four bodies carry the second face and the garment mark; ' + cases.length +
  ' looks change only head points and marked points; the four families (' + families +
  ' levels) wear their own bodies, coat shades and bedding, and on watch (' + watches + ' cases) each has its pole, pan or blanket.');
