// PEOPLE-WHOLE-CHECK (Kyle, 8 December 2026): every body a player can meet is measured standing, whole, before any
// detail. Marigold passed every older check with arms like plain tubes and no hands; this check fails a tube's end.
// docs/ART_LINE.md, "A person, whole, before any detail", says what is measured and why; the limits are in
// tools/people-limits.mjs. No renderer and no player storage.
// `node tools/test-people-whole.mjs` measures every body; `node tools/test-people-whole.mjs marigold` measures only the
// bodies whose label holds that text, against their own rows of the list at the end.
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ADULT_BODY, CHILD_SPREAD, HAND_PIECES, JOINT_CENTRE_ARM} from './people-limits.mjs';
import {ASH_BODIES, CAST, CAST_BODIES, CAST_STAND_INS, PROFILES, STORY_SOURCES} from '../src/world/cast.js';

const FOLK = STORY_SOURCES.folk;
// The town's crowd model file (walkers.glb), which the people suites still name.
const TOWN_WALKERS = '/assets/models/wasteland/town/walkers.glb';

// ---- Cutting across a hand ----
// A cut is the set of segments where a plane crosses the body's triangles. Each segment joins two crossed edges, and an
// edge is named by its two welded corners, so the segments of one piece join up.
function cut(body, at, normal, radius, accept) {
  const segments = [];
  const side = body.points.map(p => p.clone().sub(at).dot(normal));
  for (let t = 0; t < body.tris.length; t += 3) {
    const corners = [body.tris[t], body.tris[t + 1], body.tris[t + 2]];
    if (!accept(corners)) continue;
    const crossed = [];
    for (let k = 0; k < 3; k++) {
      const a = corners[k], b = corners[(k + 1) % 3];
      if ((side[a] > 0) === (side[b] > 0)) continue;
      const share = side[a] / (side[a] - side[b]);
      const [wa, wb] = [body.weld[a], body.weld[b]].sort((x, y) => x - y);
      crossed.push({point: body.points[a].clone().lerp(body.points[b], share), key: wa + '/' + wb});
    }
    if (crossed.length === 2 && crossed.every(({point}) => point.distanceTo(at) <= radius)) segments.push(crossed);
  }
  return segments;
}

// The separate pieces a cut crosses (fingers, a thumb, or one tube's end), each by the length of its outline. Slivers
// under 4 mm of outline are left out.
export function piecesOf(segments) {
  const parent = new Map(), length = new Map();
  const root = key => {
    while (parent.get(key) !== key) key = parent.get(key);
    return key;
  };
  for (const [a, b] of segments) {
    for (const {key} of [a, b]) if (!parent.has(key)) parent.set(key, key);
    parent.set(root(a.key), root(b.key));
  }
  for (const [a, b] of segments) length.set(root(a.key), (length.get(root(a.key)) ?? 0) + a.point.distanceTo(b.point));
  return [...length.values()].filter(metres => metres >= .004).length;
}

// ---- The proof, before any body: a tube's end and a mitten are one piece, fingers are four ----
function soup(shapes) {
  const points = [], tris = [];
  for (const {x, r, sides = 16} of shapes) {
    const base = points.length;
    for (let i = 0; i < sides; i++) {
      const angle = i / sides * Math.PI * 2;
      for (const y of [0, .2]) points.push(new Vector3(x + r * Math.cos(angle), y, r * Math.sin(angle)));
    }
    for (let i = 0; i < sides; i++) {
      const a = base + i * 2, b = base + ((i + 1) % sides) * 2;
      tris.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return {points, tris, weld: points.map((_, i) => i)};
}
{
  const at = new Vector3(0, .1, 0), up = new Vector3(0, 1, 0), all = () => true;
  assert.equal(piecesOf(cut(soup([{x: 0, r: .04}]), at, up, .2, all)), 1, 'a tube\'s end is one piece');
  assert.equal(piecesOf(cut(soup([{x: 0, r: .045, sides: 4}]), at, up, .2, all)), 1, 'a mitten is one piece');
  const fingers = soup([-.03, -.01, .01, .03].map(x => ({x, r: .008})));
  assert.equal(piecesOf(cut(fingers, at, up, .2, all)), 4, 'four fingers are four pieces');
  assert.ok(HAND_PIECES > 1, 'a tube\'s end must fail the hand cut');
}

// ---- Which bodies a player can meet ----
const label = (source, node) => source.replace('/assets/models/', '').replace(/\.glb$/, '') +
  (node ? '/' + node.replace(/^skin-/, '').replace(/_root$/, '') : '');
const bodies = new Map();
const addBody = (source, node, wearer) => {
  const id = label(source, node);
  if (!bodies.has(id)) bodies.set(id, {id, source, node, wearers: []});
  if (wearer) bodies.get(id).wearers.push(wearer);
};
for (const [key, {source, node}] of Object.entries(CAST_BODIES)) addBody(source, node, key);
for (const source of Object.values(ASH_BODIES)) addBody(source, null, null);
addBody(TOWN_WALKERS, null, null);
// A body on trial (docs/ART_LINE.md, "How a batch of the rebuild runs", step 3) is measured as the person it is named
// for, and has to pass: none goes on the list below.
const TRIAL = '/assets/models/wasteland/trial/';
if (existsSync(new URL('../public' + TRIAL, import.meta.url))) {
  for (const file of readdirSync(new URL('../public' + TRIAL, import.meta.url)).filter(f => f.endsWith('.glb'))) {
    addBody(TRIAL + file, null, file.replace(/\.glb$/, ''));
  }
}

const scenes = new Map();
async function sceneOf(source) {
  if (!scenes.has(source)) {
    const bytes = readFileSync(new URL('../public' + source, import.meta.url));
    const loader = new GLTFLoader();
    loader.register(() => ({name: 'NODE_COLOR_IMAGE', loadTexture: () => Promise.resolve(new Texture())}));
    const {scene} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
    scene.updateMatrixWorld(true);
    scenes.set(source, scene);
  }
  return scenes.get(source);
}
// Everyone in the Scablands folk file stands in Tin Town (src/world/scablands-scene.js draws the whole file), except
// the file's Moss: Tin Town hides him and stands Moss's own body in his place (`standMoss` in src/world/brand-auntie.js).
assert.match(readFileSync(new URL('../src/world/brand-auntie.js', import.meta.url), 'utf8'), /function standMoss/);
(await sceneOf(FOLK)).traverse(node => {
  if (node.name.endsWith('_root') && node.name !== 'moss_root') addBody(FOLK, node.name, null);
});

// ---- The row a body is measured against ----
const profileHeight = new Map(PROFILES.map(([id, , height]) => [id, height]));
const CHILD = Object.fromEntries([...readFileSync(new URL('./blender/child_proportions.py', import.meta.url), 'utf8')
  .matchAll(/\n {4}'([\d-]+)': \{([\s\S]*?)\n {4}\},/g)].map(([, age, text]) =>
  [age, Object.fromEntries([...text.matchAll(/'(\w+)': ([\d.]+)/g)].map(([, k, v]) => [k, Number(v)]))]));
assert.deepEqual(Object.keys(CHILD).sort(), ['14', '6', '9-10'], 'the child table in child_proportions.py');
function ageOf(row) {
  if (row?.age == null) return null;
  if (typeof row.age === 'number') return row.age;
  if (/teenager/.test(row.age)) return 14;
  const years = /^(?:about )?(\d+)$/.exec(row.age);
  return years ? Number(years[1]) : null;
}
function rowFor(body) {
  const ids = body.wearers.map(id => id.replace(/-old$/, ''));
  const ages = ids.map(id => ageOf(CAST[id])).filter(age => age != null);
  const heights = ids.map(id => profileHeight.get(id)).filter(Boolean);
  let age = ages.length ? Math.min(...ages) : null;
  if (age == null && heights.length && Math.max(...heights) < 1.5) {
    const nearest = Object.entries(CHILD).sort(([, a], [, b]) =>
      Math.abs(a.height - heights[0]) - Math.abs(b.height - heights[0]))[0][0];
    age = {'6': 6, '9-10': 10, '14': 14}[nearest];
  }
  if (age == null || age > 15) return {kind: 'adult', limits: ADULT_BODY};
  const band = age <= 7 ? '6' : age <= 11 ? '9-10' : '14', row = CHILD[band];
  const near = value => [value * (1 - CHILD_SPREAD), value * (1 + CHILD_SPREAD)];
  // A child's head, arm, foot and hip come from the child's own row; the hand and the shoulders keep the wide ranges.
  return {kind: 'child ' + band, limits: {...ADULT_BODY, head: near(1 / row.heads),
    arm: near((row.upper_arm + row.forearm + row.hand) * JOINT_CENTRE_ARM), foot: near(row.foot), leg: near(row.legs + .03)}};
}

// ---- Measuring one body standing ----
function personMeshes(scene, {source, node}) {
  const root = node && source === FOLK ? scene.getObjectByName(node) : scene;
  assert.ok(root, 'no ' + node + ' in ' + source);
  const meshes = [];
  root.traverse(mesh => {
    if (!mesh.isMesh || (node && source !== FOLK && mesh.name !== node)) return;
    if (mesh.userData?.lod === 'far' || /far/.test((mesh.userData?.name ?? '') + ' ' + mesh.name)) return;
    meshes.push(mesh);
  });
  return meshes;
}

function gather(meshes) {
  const points = [], bone = [], weld = [], tris = [], welds = new Map(), bones = new Map();
  for (const [m, mesh] of meshes.entries()) {
    const base = points.length, geometry = mesh.geometry, position = geometry.attributes.position;
    for (const b of mesh.skeleton?.bones ?? []) bones.set(b.userData.name ?? b.name, b);
    for (let i = 0; i < position.count; i++) {
      points.push(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld));
      const key = m + ':' + [position.getX(i), position.getY(i), position.getZ(i)].map(n => n.toFixed(5));
      if (!welds.has(key)) welds.set(key, welds.size);
      weld.push(welds.get(key));
      let name = null;
      if (mesh.isSkinnedMesh) {
        const {skinIndex, skinWeight} = geometry.attributes;
        let slot = 0;
        for (let k = 1; k < skinWeight.itemSize; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, slot)) slot = k;
        const b = mesh.skeleton.bones[skinIndex.getComponent(i, slot)];
        name = b ? b.userData.name ?? b.name : null;
      }
      bone.push(name);
    }
    const index = geometry.index, count = index ? index.count : position.count;
    for (let i = 0; i < count; i++) tris.push(base + (index ? index.getX(i) : i));
  }
  return {points, bone, weld, tris, bones};
}

const where = (body, name) => body.bones.get(name)?.getWorldPosition(new Vector3()) ?? null;

function measureBody(body) {
  const needed = ['head', 'upper_arm.L', 'forearm.L', 'hand.L', 'upper_arm.R', 'forearm.R', 'hand.R',
    'thigh.L', 'foot.L', 'thigh.R', 'foot.R'];
  const missing = needed.filter(name => !body.bones.has(name));
  if (missing.length) return {joints: missing.length === needed.length ? 'none' : 'missing ' + missing.join(', ')};
  let floor = Infinity, top = -Infinity;
  for (const p of body.points) { floor = Math.min(floor, p.y); top = Math.max(top, p.y); }
  const H = top - floor, out = {H};
  const ankles = {L: where(body, 'foot.L'), R: where(body, 'foot.R')};
  // Which way the body faces: the way its toes run from its ankles.
  const front = new Vector3();
  body.points.forEach((p, i) => {
    const side = body.bone[i]?.match(/^foot\.([LR])$/)?.[1];
    if (side) front.add(p.clone().sub(ankles[side]).setY(0));
  });
  if (front.lengthSq() < 1e-8) front.set(0, 0, 1);
  front.normalize();

  // The head: crown to chin. The chin is the lowest point that moves with the head in front of the head's joint.
  const headJoint = where(body, 'head');
  let crown = -Infinity, chin = Infinity;
  body.points.forEach((p, i) => {
    if (body.bone[i] !== 'head') return;
    crown = Math.max(crown, p.y);
    if (p.clone().sub(headJoint).dot(front) > .02) chin = Math.min(chin, p.y);
  });
  out.head = Number.isFinite(chin) ? (crown - chin) / H : 0;
  out.shoulders = where(body, 'upper_arm.L').distanceTo(where(body, 'upper_arm.R')) / H;

  for (const s of ['L', 'R']) {
    const shoulder = where(body, 'upper_arm.' + s), elbow = where(body, 'forearm.' + s), wrist = where(body, 'hand.' + s);
    let tip = null;
    body.points.forEach((p, i) => {
      if (body.bone[i] === 'hand.' + s && (!tip || p.distanceTo(wrist) > tip.distanceTo(wrist))) tip = p;
    });
    const hand = tip ? tip.distanceTo(wrist) : 0;
    out['hand' + s] = hand / H;
    out['arm' + s] = (shoulder.distanceTo(elbow) + elbow.distanceTo(wrist) + hand) / H;
    // Resting fingers curl, so the hand is cut at five places from half way to nine tenths of the way to the tip.
    out['handPieces' + s] = tip ? Math.max(...[.5, .6, 2 / 3, .8, .9].map(share => piecesOf(cut(body,
      wrist.clone().lerp(tip, share), tip.clone().sub(wrist).normalize(), .08,
      corners => corners.some(c => body.bone[c] === 'hand.' + s))))) : 0;
    out['leg' + s] = (where(body, 'thigh.' + s).y - floor) / H;
    // The foot: heel to toe, the widest span along the ground of this side's points below the ankle.
    const ankle = ankles[s], other = ankles[s === 'L' ? 'R' : 'L'];
    const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    const sole = body.points.filter(p => p.y <= ankle.y + .01 && flat(p, ankle) < .3 && flat(p, ankle) < flat(p, other));
    let span = 0;
    for (let i = 0; i < sole.length; i++) for (let j = i + 1; j < sole.length; j++) span = Math.max(span, flat(sole[i], sole[j]));
    out['foot' + s] = span / H;
  }
  return out;
}

const SIDED = ['arm', 'hand', 'foot', 'leg'];
function faultsOf(m, limits) {
  if (m.joints) return ['joints'];
  const faults = new Set();
  const range = (name, value) => {
    const [low, high] = limits[name];
    if (!(value >= low && value <= high)) faults.add(name);
  };
  range('head', m.head);
  range('shoulders', m.shoulders);
  for (const s of ['L', 'R']) {
    for (const name of SIDED) range(name, m[name + s]);
    if (m['handPieces' + s] < HAND_PIECES) faults.add('handPieces');
  }
  return [...faults];
}

// ---- Every body, and the list of those not yet whole ----
const only = process.argv[2] ?? '';
const chosen = [...bodies.values()].filter(body => body.id.includes(only));
assert.ok(chosen.length, 'no body has "' + only + '" in its label');
const actual = [];
const share = value => value.toFixed(3);
for (const body of chosen) {
  const row = rowFor(body);
  const m = measureBody(gather(personMeshes(await sceneOf(body.source), body)));
  const faults = faultsOf(m, row.limits);
  for (const fault of faults) actual.push(body.id + ' ' + fault);
  const shown = m.joints ? 'joints ' + m.joints : 'H ' + m.H.toFixed(2) + ' m, head ' + share(m.head) +
    ', shoulders ' + share(m.shoulders) + ', ' + SIDED.map(k => k + ' ' + share(m[k + 'L']) + '/' + share(m[k + 'R'])).join(', ') +
    ', fingers ' + m.handPiecesL + '/' + m.handPiecesR;
  console.log(body.id + ' (' + row.kind + (body.wearers.length ? ', worn as ' + body.wearers.join(' ') : '') + '): ' +
    shown + (faults.length ? ' -> not whole: ' + faults.join(' ') : ' -> whole'));
}

// Each body that is not whole yet, what it fails, and the card that gives its people bodies of their own. A body
// leaves the list the day it passes; a new body never joins it (docs/ART_LINE.md, "One foundation").
const EXPECTED = `
wasteland/scablands/open-figures-2/marigold         arm foot                  MARIGOLD-REBUILD
wasteland/town/open-figures/moss                    arm foot hand handPieces  PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/dace                   foot handPieces           PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/rell                   arm foot handPieces       PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/walker-a               arm foot handPieces       PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/walker-c               arm foot handPieces       PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/walker-g               arm foot handPieces       PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/walker-kid-a           foot handPieces           PEOPLE-REBUILD-BORROWERS
wasteland/town/story-walkers/walker-vane            arm foot hand handPieces  PEOPLE-REBUILD-BORROWERS
lab/brian                                           joints                    PEOPLE-REBUILD-OWN-BODIES
wasteland/scablands/open-figures-2/bern             arm foot handPieces head  PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/finch            foot handPieces           PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/grower-1         arm foot hand handPieces  PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/grower-2         arm foot handPieces head  PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/grower-3         foot handPieces           PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/hetty            foot handPieces head      PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/road-rat-lamp    arm foot hand handPieces  PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/road-rat-lookout arm foot handPieces       PEOPLE-REBUILD-OPEN-FIGURES
wasteland/scablands/open-figures-2/sump             arm foot handPieces       PEOPLE-REBUILD-OPEN-FIGURES
wasteland/town/open-figures/tin-child               foot handPieces           PEOPLE-REBUILD-TIN-TOWN-FOLK
wasteland/town/open-figures/tin-cook                arm foot handPieces       PEOPLE-REBUILD-TIN-TOWN-FOLK
wasteland/town/open-figures/tin-porter              foot handPieces head      PEOPLE-REBUILD-TIN-TOWN-FOLK
wasteland/town/story-walkers/walker-b               arm foot handPieces       PEOPLE-REBUILD-TRAVELLERS
wasteland/town/story-walkers/walker-e               foot handPieces head      PEOPLE-REBUILD-TRAVELLERS
wasteland/town/story-walkers/walker-f               arm foot handPieces       PEOPLE-REBUILD-TRAVELLERS
wasteland/town/story-walkers/walker-h               foot handPieces head      PEOPLE-REBUILD-TRAVELLERS
wasteland/town/walkers                              joints                    PEOPLE-REBUILD-OWN-BODIES
`.trim().split('\n').filter(Boolean);
const board = readFileSync(new URL('../docs/board/board.yaml', import.meta.url), 'utf8');
const expected = [];
for (const row of EXPECTED) {
  const words = row.trim().split(/\s+/), card = words.pop(), [id, ...faults] = words;
  assert.ok(new RegExp('^  - id: ' + card + '$', 'm').test(board), id + ' names ' + card + ', which is not on the board');
  if (id.includes(only)) for (const fault of faults) expected.push(id + ' ' + fault);
}
console.log(chosen.length + ' bodies measured, ' + new Set(actual.map(row => row.split(' ')[0])).size + ' not whole');
assert.deepEqual(actual.sort(), expected.sort(), 'a new body that is not whole, or a listed body that is now whole');

// ---- The old shared figures are closed to new people ----
// RETIRED-METHODS-AUDIT, P1 and P2 (8 December 2026). Marigold was built by copying an old figure four days after Kyle
// chose the jointed base body for every person. The old figures stay only until their people have bodies of their own,
// so no new file may read them and no new person may be drawn on them. Both numbers below may only fall: when a card
// moves a person off an old figure, it lowers OLD_FIGURE_PEOPLE, and the last user of a file takes it off OLD_READERS.
const OLD_FIGURE_FILE = /story-walkers\.(glb|py)|open-figures(-2)?\.(glb|py)|test-fighter\.(glb|py)|scablands\/folk\.glb|scablands-folk\.py|scablands_folk_body/;
const OLD_READERS = `
src/world/cast.js src/world/scablands-scene.js src/world/scablands-solids.js src/world/story-people-view.js
tools/blender/open-figures-2.py tools/blender/open-figures.py tools/blender/scablands-folk.py
tools/blender/story-walkers.py tools/blender/test-fighter.py tools/people-photo-mask.py
tools/test-blender-output.mjs tools/test-crew-fighters.mjs tools/test-night-2.mjs
tools/test-review-evidence.mjs tools/test-story-people.mjs
`.trim().split(/\s+/);
// 56 on 8 December, then 58 the same day: WALL-PEOPLE-POSTS recorded as stand-ins the two Ratchet guards named on
// 5 December, whom the town already drew on road-rat-lamp; no new person took an old figure. They are on
// PEOPLE-REBUILD-BORROWERS-6. 57 on 10 December: Clinker's boy left Tin Town's child for his own body
// (PEOPLE-REBUILD-LATER-NIGHTS), then 56 the same day when Bo left Wim's old figure for his own, then 55 when Miss Quill
// left walker 6's, then 54 when Old Smoke left the clinker folk's.
const OLD_FIGURE_PEOPLE = 54;
const root = new URL('../', import.meta.url);
const readers = [];
function readersIn(dir) {
  for (const name of readdirSync(new URL(dir, root))) {
    const path = dir + name;
    if (statSync(new URL(path, root)).isDirectory()) { if (name !== 'node_modules') readersIn(path + '/'); continue; }
    if (!/\.(js|mjs|py|json)$/.test(name) || path === 'tools/test-people-whole.mjs') continue;
    if (OLD_FIGURE_FILE.test(readFileSync(new URL(path, root), 'utf8'))) readers.push(path);
  }
}
readersIn('src/');
readersIn('tools/');
assert.deepEqual(readers.sort(), [...OLD_READERS].sort(),
  'a new file reads an old shared figure, which is closed to new people (docs/ART_LINE.md, "One foundation"), or a ' +
  'listed file no longer does and leaves OLD_READERS');
const oldSources = new Set([STORY_SOURCES.walkers, STORY_SOURCES.folk, STORY_SOURCES.tin, STORY_SOURCES['open-figures-2']]);
const onOld = body => Boolean(CAST_BODIES[body]) && oldSources.has(CAST_BODIES[body].source);
const oldPeople = Object.values(CAST).filter(person => onOld(person.body)).length +
  CAST_STAND_INS.filter(row => onOld(row.body)).length;
console.log(oldPeople + ' people still drawn on an old shared figure (at most ' + OLD_FIGURE_PEOPLE + ')');
assert.ok(oldPeople <= OLD_FIGURE_PEOPLE, 'a person was added to an old shared figure; build a body of his or her own');
