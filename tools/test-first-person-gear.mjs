import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SIGNATURE_GEAR} from '../src/crew-gear/gear.js';
import {footBeltAction, heldFootItem, selectFootGear, stepFootWeapons} from '../src/onfoot-weapons.js';

// Structural budgets and lifecycle behavior do not establish visual fidelity.
// Three matched Blender/game rounds and the real frame budget remain required.
const CREW = ['rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk'];
const CLIPS = ['idle', 'aim', 'fire', 'reload', 'repair', 'wrench-idle', 'aim-fire', 'aim-reload'];
const tests = [], check = (name, run) => tests.push({name, run});
const file = path => new URL(`../${path}`, import.meta.url);
const settle = () => new Promise(resolve => setImmediate(resolve));
const nodes = (root, predicate) => {const result = []; root.traverse(node => {
  if (predicate(node)) result.push(node);
}); return result;};
const meshes = root => nodes(root, node => node.isMesh);
const visible = node => {
  for (let ancestor = node; ancestor; ancestor = ancestor.parent) if (!ancestor.visible) return false;
  return true;
};
// Installed Three submits groups only for material arrays. BoxGeometry with a
// single material is one draw, despite retaining six geometry face groups.
const draws = mesh => Array.isArray(mesh.material) ? mesh.geometry.groups.length : 1;
const triangles = mesh => (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
const freeze = value => {if (value && typeof value === 'object') {
  Object.values(value).forEach(freeze); Object.freeze(value);
} return value;};
const entry = (id = 'rook', weapon = 'rpg', extra = {}) => ({
  fighter: {crewId: id, x: 3, y: 0, z: 4, yaw: .2, speed: 0,
    airHeight: 0, verticalSpeed: 0, knockedDown: false}, input: {},
  weapons: {selected: weapon, ammo: 2, serial: 1, lastFireAt: 10,
    nextFireAt: 12.2, repairing: false, repairSeconds: 0, repairAmount: 0}, ...extra,
});
const options = (camera, time = 10.05) => ({enabled: true, active: true, firstPerson: true, camera, time});

function glb(path) {
  assert.ok(existsSync(file(path)), `${path} is missing`);
  const bytes = readFileSync(file(path));
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2); assert.equal(bytes.readUInt32LE(8), bytes.length);
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    if (type === 0x004e4942) binary = chunk;
    offset += 8 + length;
  }
  assert.ok(json && binary, 'self-contained geometry is required');
  for (const item of [...(json.buffers || []), ...(json.images || [])])
    assert.ok(!item.uri || item.uri.startsWith('data:'), 'asset cannot require external resources');
  assert.ok(json.images?.length, 'authored texture set is required');
  const colorSources = new Set((json.materials || []).flatMap(material => {
    const texture = material.pbrMetallicRoughness?.baseColorTexture;
    return texture ? [json.textures[texture.index].source] : [];
  }));
  assert.equal(colorSources.size, 1, 'one shared base-color atlas per asset');
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView];
    const png = image.uri ? Buffer.from(image.uri.split(',')[1], 'base64') :
      binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 1024); assert.equal(png.readUInt32BE(20), 1024);
  }
  return bytes;
}
async function asset(path) {
  const bytes = glb(path), loader = new GLTFLoader();
  // Node cannot decode browser images; only texture decoding is substituted.
  // Geometry, material slots, skins, bones and clips use installed Three.
  loader.register(() => ({name: 'TEST_EMBEDDED_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}
const modelPath = id => `public/assets/models/wasteland/first-person/${id}.glb`;

check('headless source and both retained shared tool sources exist', () => {
  // SPEC 0.7: the Blender script is the committed source; .blend files are rebuilt, not shipped.
  for (const tool of ['rpg', 'wrench'])
    assert.ok(!existsSync(file(`public/assets/models/wasteland/first-person/${tool}.blend`)), 'SPEC 0.7: Blender files are rebuilt by the script and never shipped in public/');
  for (const path of ['tools/blender/first-person-gear.py','tools/blender/people-arms.py']) {
    assert.ok(existsSync(file(path)), `${path} is missing`);
    assert.ok(readFileSync(file(path)).length > 100, `${path} is empty`);
  }
});
check('shared tools are textured and RPG has an independently hideable loaded rocket', async () => {
  const rpg = await asset(modelPath('rpg')), wrench = await asset(modelPath('wrench'));
  assert.ok(meshes(rpg.scene).length && meshes(wrench.scene).length);
  const rockets = meshes(rpg.scene).filter(mesh => /loaded[-_ ]rocket/i.test(mesh.name));
  assert.ok(rockets.length, 'last-rocket state needs a separate loaded-rocket mesh');
  assert.ok(meshes(rpg.scene).some(mesh => !rockets.includes(mesh)), 'empty launcher stays present');
});
// The arm recipe records each game hand's bytes; a hand file changes only with a new recorded build.
check('all eight game hand files are the ones the arm recipe recorded', () => {
  const {people} = JSON.parse(readFileSync(file('tools/blender/people-arm-colours.json'), 'utf8'));
  assert.deepEqual(Object.keys(people).sort(), [...CREW].sort());
  for (const [id, {gameHandSha256}] of Object.entries(people))
    assert.equal(createHash('sha256').update(readFileSync(file(modelPath(`hands/${id}`)))).digest('hex'),
      gameHandSha256, `${id}: the hand file changed without a new record`);
});
// Every crew model has a separate pose for each held item.
function checkItemGrips(mesh) {
  const keys=new Set(['ember-pot','ember-tongs','burning-brand','rpg','wrench','hammer','shock-charge','hand-flamer',
    'belt-shock-charge','belt-hand-flamer','taser','bop-gun',...Object.values(SIGNATURE_GEAR).map(item=>item.id)]);
  assert.deepEqual(new Set(Object.keys(mesh.userData.itemGrips)),keys);
  const bones=new Set(mesh.skeleton.bones.map(bone=>bone.name));
  for (const [tool,grip] of Object.entries(mesh.userData.itemGrips)) {
    assert.ok(Object.keys(grip).length,tool+' needs finger rotations');
    for (const [name,offset] of Object.entries(grip)) {
      const potWrist=tool==='ember-pot' && name==='wrist_R';
      assert.ok((name.startsWith('finger_') || potWrist) && bones.has(name),tool+' must use a permitted real joint: '+name);
      if(potWrist) assert.ok(2*Math.acos(Math.min(1,Math.abs(offset[3])))<=Math.PI/2+.00001,'the pot wrist roll stays within 90 degrees');
    }
  }
}
for (const id of CREW) {
  check(`${id}: retained bound hands and actual combined geometry/material budget`, async () => {
    assert.ok(!existsSync(file(`public/assets/models/wasteland/first-person/hands/${id}.blend`)), 'SPEC 0.7: Blender files are rebuilt by the script and never shipped in public/');
    const hands = await asset(modelPath(`hands/${id}`));
    const skins = meshes(hands.scene).filter(mesh => mesh.isSkinnedMesh);
    assert.equal(skins.length, 1, 'one skinned mesh and one colour atlas');
    const limits = {rook:3942036, cinder:3882936, dune:3944780, jax:3651732,
      nell:3947652, odessa:3994156, tusk:3957548, wren:3996288};
    assert.ok(glb(modelPath(`hands/${id}`)).length <= limits[id], `${id}: larger than its previous hands`);
    assert.ok(skins.reduce((sum, mesh) => sum + triangles(mesh), 0) <= (id === 'tusk' ? 3536 : 3656),
      `${id}: more triangles than its previous hands`);
    assert.equal(skins[0].userData.crewPhoto, id, `${id}: missing the person's photographed arm`);
    checkItemGrips(skins[0]);
    for (const tool of ['rpg', 'wrench']) {
      const loaded = await asset(modelPath(tool)), combined = [...meshes(hands.scene), ...meshes(loaded.scene)];
      assert.ok(combined.reduce((sum, mesh) => sum + triangles(mesh), 0) <= 8000,
        `${id}/${tool} exceeds 8000 combined triangles`);
      assert.ok(combined.reduce((sum, mesh) => sum + draws(mesh), 0) <= 3,
        `${id}/${tool} exceeds three actual material draws`);
    }
    for (const socket of ['rpg-mount', 'wrench-mount'])
      assert.ok(hands.scene.getObjectByName(socket), `${id} is missing ${socket}`);
    const weightedFingers = new Set();
    for (const mesh of skins) {
      const indices = mesh.geometry.attributes.skinIndex, weights = mesh.geometry.attributes.skinWeight;
      assert.ok(indices && weights && mesh.skeleton?.bones.length);
      for (let vertex = 0; vertex < weights.count; vertex++) {
        let total = 0;
        for (let component = 0; component < 4; component++) {
          const weight = weights.getComponent(vertex, component); total += weight;
          const bone = mesh.skeleton.bones[indices.getComponent(vertex, component)];
          if (weight > .05 && /finger/i.test(bone?.name || '')) weightedFingers.add(bone.name);
        }
        assert.ok(Math.abs(total - 1) < .001, 'bound weights must be normalized');
      }
    }
    assert.deepEqual(hands.animations.map(clip => clip.name).sort(), [...CLIPS].sort());
    const potGrip = skins[0].userData.itemGrips['ember-pot'];
    for (const side of ['L','R']) for (const digit of ['thumb','index','middle','ring','pinky']) {
      for (let joint = 0; joint < 3; joint++) {
        const name = 'finger_'+digit+'_'+joint+'_'+side;
        assert.ok(weightedFingers.has(name), id+' needs a weighted '+name);
        if (side === 'L' && digit !== 'thumb')
          assert.ok(potGrip[name], id+' needs the relaxed left finger rotation '+name);
      }
    }
  });
  check(`${id}: aim, recoil, reload and repair deform bound hand vertices`, async () => {
    const hands = await asset(modelPath(`hands/${id}`));
    const skins = meshes(hands.scene).filter(mesh => mesh.isSkinnedMesh);
    for (const name of CLIPS) {
      const clip = hands.animations.find(item => item.name === name);
      assert.ok(clip?.duration > 0, `${id}: ${name} clip missing`);
      const mixer = new THREE.AnimationMixer(hands.scene);
      mixer.clipAction(clip).play();
      const sample = time => {
        mixer.setTime(time); hands.scene.updateMatrixWorld(true);
        return skins.flatMap(mesh => {
          mesh.skeleton.update(); const result = [], count = mesh.geometry.attributes.position.count;
          for (let index = 0; index < count; index += Math.max(1, Math.floor(count / 256)))
            result.push(...mesh.getVertexPosition(index, new THREE.Vector3()).toArray());
          return result;
        });
      };
      const first = sample(0);
      assert.ok([.23, .61].some(fraction => sample(clip.duration * fraction)
        .some((value, index) => Math.abs(value - first[index]) > .001)),
      `${id}: ${name} has no visible skin deformation`);
      mixer.stopAllAction(); mixer.uncacheRoot(hands.scene);
    }
  });
}

async function factory() {
  assert.ok(existsSync(file('src/first-person-gear.js')), 'first-person gear runtime is missing');
  const module = await import('../src/first-person-gear.js');
  assert.equal(typeof module.createFirstPersonGear, 'function');
  return module.createFirstPersonGear;
}
function fixture(kind, id = kind) {
  const scene = new THREE.Group(), disposed = {geometry: 0, material: 0};
  const material = new THREE.MeshStandardMaterial();
  material.addEventListener('dispose', () => disposed.material++);
  const geometry = new THREE.BoxGeometry(.1, .1, .3);
  geometry.addEventListener('dispose', () => disposed.geometry++);
  let animations = [];
  if (kind === 'hands') {
    const count = geometry.attributes.position.count, weights = new Float32Array(count * 4);
    for (let index = 0; index < count; index++) weights[index * 4] = 1;
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    const mesh = new THREE.SkinnedMesh(geometry, material), root = new THREE.Bone();
    root.name = `finger-fixture-${id}`; mesh.name = `hands-${id}`;
    for (const name of ['rpg-mount', 'wrench-mount']) {const socket = new THREE.Bone(); socket.name = name; root.add(socket);}
    mesh.add(root); mesh.bind(new THREE.Skeleton([root, ...root.children])); scene.add(mesh);
    animations = CLIPS.map((name, index) => new THREE.AnimationClip(name, 1, [
      new THREE.NumberKeyframeTrack(`${root.name}.position[y]`, [0, .5, 1], [0, .02 * (index + 1), 0])]));
  } else {
    const mesh = new THREE.Mesh(geometry, material); mesh.name = kind; scene.add(mesh);
    if (kind === 'rpg') {const rocket = new THREE.Mesh(geometry, material); rocket.name = 'loaded-rocket'; scene.add(rocket);}
  }
  return {scene, animations, disposed};
}
async function ready(snapshot = entry(), loadAsset = async (kind, id) => fixture(kind, id)) {
  const create = await factory(), camera = new THREE.PerspectiveCamera(72, 16 / 9, .15, 1000);
  const view = create({loadAsset});
  view.update(snapshot, options(camera)); await settle(); await settle();
  view.update(snapshot, options(camera)); return {view, camera};
}
function drawn(view, camera) {
  let count = 0;
  for (const mesh of meshes(view.group).filter(visible)) {
    mesh.onBeforeRender(null, null, camera, mesh.geometry, mesh.material, null);
    const materials = [].concat(mesh.material);
    if (mesh.geometry.drawRange.count > 0 && materials.some(material => material.visible) &&
        camera.layers.test(mesh.layers)) count += draws(mesh);
    mesh.onAfterRender(null, null, camera, mesh.geometry, mesh.material, null);
  }
  return count;
}
const bones = root => nodes(root, node => node.isBone);
const pose = root => {root.updateMatrixWorld(true); return bones(root).flatMap(bone => bone.matrixWorld.toArray());};

check('item grips start from the movement or rest on every frame and clear on a tool swap', async () => {
  const {applyItemGrip}=await import('../src/first-person-gear.js');
  assert.equal(typeof applyItemGrip,'function');
  const unfitted = fixture('hands', 'historical').scene;
  const finger = unfitted.getObjectByProperty('isBone',true);
  const before = finger.quaternion.toArray();
  applyItemGrip(unfitted, unfitted, {getClip: () => new THREE.AnimationClip('idle',1,[])}, 'ember-pot');
  assert.deepEqual(finger.quaternion.toArray(), before);
  const source=new THREE.Group(), tracked=new THREE.Bone(), untracked=new THREE.Bone();
  tracked.name='finger_index_2_R'; untracked.name='finger_middle_1_R';
  tracked.quaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),.12);
  untracked.quaternion.setFromAxisAngle(new THREE.Vector3(0,0,1),.21);
  source.add(tracked,untracked);
  const mesh=new THREE.SkinnedMesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());
  mesh.userData.itemGrips={'ember-pot':{[tracked.name]:[0,.1,0,Math.sqrt(.99)],
    [untracked.name]:[0,.2,0,Math.sqrt(.96)]}};
  source.add(mesh);
  const track=new THREE.QuaternionKeyframeTrack(tracked.name+'.quaternion',[0,1],
    [0,0,0,1,.4,0,0,Math.sqrt(.84)]);
  const movement=new THREE.AnimationClip('wrench-idle',1,[track]);
  function sample(withPot) {
    const model=source.clone(), mixer=new THREE.AnimationMixer(model), action=mixer.clipAction(movement);
    action.play();
    const update=item=>{mixer.setTime(.25); applyItemGrip(model,source,action,item);};
    const pose=()=>[tracked,untracked].map(b=>model.getObjectByName(b.name).quaternion.toArray());
    if(withPot) {
      update('ember-pot'); const first=pose();
      assert.notDeepEqual(first[1],untracked.quaternion.toArray());
      for(let i=0;i<100;i++) update('ember-pot');
      assert.deepEqual(pose(),first);
    }
    update('wrench'); return pose();
  }
  assert.deepEqual(sample(true),sample(false));
});
check('off-belt coil sits across the palm and pot and belt retain every released part placement', async () => {
  const {loadFootTool} = await import('../src/first-person-gear.js');
  const [coil,light] = loadFootTool('shock-charge').scene.children;
  assert.deepEqual(coil.position.toArray(),[-.078,-.012,.069]);
  const normal=new THREE.Vector3(0,0,1).applyQuaternion(coil.quaternion);
  assert.ok(normal.distanceTo(new THREE.Vector3(.660,-.274,-.699).normalize())<1e-6);
  assert.deepEqual(light.position.toArray(),coil.position.toArray());
  assert.deepEqual(light.quaternion.toArray(),coil.quaternion.toArray());
  const retained = {
    'belt-shock-charge':'e73de2df9b876a5ead9735fe1805fb6a01cdc5330d156a30183da2008309356b',
    'ember-pot':'94f4ee658b027ea086df7c4cd84c6676c803f0288d233f8392e2aa9ffcdef27f',
  };
  for(const [item,expected] of Object.entries(retained)) {
    // The loose pot gained its ember lumps and flame (NIGHT-5-COLD-ENDING round 2); only the released parts are pinned here.
    const {scene}=loadFootTool(item);
    scene.updateMatrixWorld(true);
    const poses=meshes(scene).filter(mesh=>!/^(Ember lump \d|Flame over the loose pot)$/.test(mesh.name)).map(mesh=>[mesh.name,...mesh.matrixWorld.toArray().map(value=>+value.toFixed(8))]);
    assert.equal(createHash('sha256').update(JSON.stringify(poses)).digest('hex'),expected,item);
  }
});
check('requests and draws require explicit enabled, active first-person view and matching camera', async () => {
  const create = await factory(), calls = [], camera = new THREE.PerspectiveCamera();
  const view = create({loadAsset: async (kind, id) => {calls.push([kind, id]); return fixture(kind, id);}});
  try {
    for (const settings of [{}, {enabled: false, active: true, firstPerson: true, camera},
      {enabled: true, active: false, firstPerson: true, camera},
      {enabled: true, active: true, firstPerson: false, camera}]) view.update(entry(), settings);
    await settle(); assert.equal(calls.length, 0, 'hidden views must not request models');
    assert.equal(drawn(view, camera), 0);
    view.update(entry(), options(camera)); await settle(); await settle(); view.update(entry(), options(camera));
    assert.ok(drawn(view, camera) > 0);
    assert.equal(drawn(view, new THREE.PerspectiveCamera()), 0, 'other camera passes cannot draw the held model');
    assert.ok(drawn(view, camera) > 0, 'filtering another camera must restore the intended pass');
    for (const key of ['enabled', 'active', 'firstPerson']) {
      view.update(entry(), {...options(camera), [key]: false}); assert.equal(drawn(view, camera), 0);
    }
  } finally {view.dispose();}
});
check('crew/tool cache and prepared meshes survive switching without frame allocations', async () => {
  const calls = [], {view, camera} = await ready(entry(), async (kind, id) => {
    calls.push(`${kind}:${id || ''}`); return fixture(kind, id);
  });
  try {
    const identity = mesh => [mesh.geometry.uuid, [].concat(mesh.material).map(m => m.uuid)];
    const prepared = new Map(meshes(view.group).map(mesh => [mesh.uuid, identity(mesh)]));
    for (const snapshot of [entry('nell'), entry('nell', 'wrench'), entry('rook')]) {
      view.update(snapshot, options(camera)); await settle(); await settle(); view.update(snapshot, options(camera));
      for (const mesh of meshes(view.group)) prepared.set(mesh.uuid, identity(mesh));
    }
    for (let frame = 0; frame < 8; frame++) {
      view.update(entry(frame % 2 ? 'rook' : 'nell'), options(camera));
      for (const mesh of meshes(view.group)) assert.deepEqual(identity(mesh), prepared.get(mesh.uuid),
        'crew switching must reuse prepared meshes, geometry and materials');
    }
    assert.equal(new Set(calls).size, calls.length, 'each crew/shared tool loads only once');
    assert.ok(calls.includes('hands:rook') && calls.includes('hands:nell'));
  } finally {view.dispose();}
});
check('switching crew during loading never draws the stale resolved crew', async () => {
  const create = await factory(), pending = new Map(), camera = new THREE.PerspectiveCamera();
  const view = create({loadAsset: (kind, id) => kind === 'hands'
    ? new Promise(resolve => pending.set(id, resolve)) : Promise.resolve(fixture(kind, id))});
  try {
    view.update(entry('rook'), options(camera)); await settle();
    view.update(entry('nell'), options(camera)); await settle();
    pending.get('nell')(fixture('hands', 'nell')); await settle(); await settle();
    view.update(entry('nell'), options(camera));
    pending.get('rook')(fixture('hands', 'rook')); await settle();
    view.update(entry('nell'), options(camera));
    const shown = meshes(view.group).filter(mesh => mesh.isSkinnedMesh && visible(mesh));
    assert.equal(shown.length, 1); assert.equal(shown[0].name, 'hands-nell');
  } finally {view.dispose();}
});
check('separate view instances have independent bones and reusable pause/rewind poses', async () => {
  const assets = new Map(), loader = async (kind, id) => {
    const key = `${kind}:${id}`; if (!assets.has(key)) assets.set(key, fixture(kind, id)); return assets.get(key);
  };
  const snapshot = freeze(entry()), before = JSON.stringify(snapshot);
  const a = await ready(snapshot, loader), b = await ready(snapshot, loader);
  try {
    const aBones = bones(a.view.group), bBones = bones(b.view.group);
    assert.ok(aBones.length && bBones.length); assert.notEqual(aBones[0], bBones[0]);
    const first = pose(a.view.group);
    for (let frame = 0; frame < 6; frame++) {a.view.update(snapshot, options(a.camera)); assert.deepEqual(pose(a.view.group), first);}
    a.view.update(snapshot, options(a.camera, 11));
    assert.notDeepEqual(pose(a.view.group), first);
    a.view.update(snapshot, options(a.camera)); assert.deepEqual(pose(a.view.group), first);
    assert.equal(JSON.stringify(snapshot), before);
  } finally {a.view.dispose(); b.view.dispose();}
});
function beltFixture(snapshot, selected = null, signature = null) {
  Object.assign(snapshot.weapons, {belt: {choice: signature?.id ?? 'rpg'}, selected, serial: 0, nextFireAt: 0});
  const state = {mode: 'wasteland', status: 'racing', wastelandGateDiscovered: true,
    onFoot: true, fighter: snapshot.fighter, fighterInput: snapshot.input, footWeapons: snapshot.weapons,
    armor: 100, opponents: [], combat: {projectiles: []}, crewGear: signature};
  snapshot.heldItem = heldFootItem(state);
  const duel = {state, emit() {}};
  const select = (time, slot) => {
    state.stageTimeSec = time;
    assert.ok(slot ? selectFootGear(duel, slot) : footBeltAction(duel, 'draw'));
    snapshot.heldItem = heldFootItem(state);
  };
  return {state, duel, select};
}
const grapple = {id: 'grapple', crewId: 'jax', ammo: 2, rpgLastFireAt: null, rpgNextFireAt: 0};

check('belt draw and stow move the held grip together and finish with empty hands', async () => {
  const snapshot = entry('jax');
  const {select} = beltFixture(snapshot, null, {...grapple});
  select(10, 3);
  const {view, camera} = await ready(snapshot);
  try {
    const grip = view.group.getObjectByName('Leather grip');
    assert.equal(grip.parent.parent.name, 'wrench-mount');
    const height = time => {
      view.update(snapshot, options(camera, time));
      return grip.getWorldPosition(new THREE.Vector3()).y;
    };
    const rising = height(10.17), held = height(10.45);
    assert.ok(held > rising + .05, 'the tool rises with its hand');
    select(10.46);
    const lowering = height(10.58);
    assert.ok(view.group.visible && lowering < held - .05, 'the old grip travels down before it leaves the view');
    assert.equal(height(10.58), lowering, 'pausing holds the same pose');
    height(10.68);
    assert.equal(drawn(view, camera), 0, 'the stowed item leaves no visible model at the end of the lower');
  } finally {view.dispose();}
});

check('a belt change lowers the wrench before the launcher rises, and can fire on the first fully raised frame', async () => {
  const snapshot = entry();
  const {state, duel, select} = beltFixture(snapshot, 'wrench');
  const {view, camera} = await ready(snapshot);
  try {
    const frame = time => {
      view.update(snapshot, options(camera, time));
      const tools = meshes(view.group).filter(mesh => ['rpg','wrench'].includes(mesh.name) && visible(mesh));
      assert.ok(tools.length <= 1, 'two tools never share the frame');
      return tools[0];
    };
    const height = mesh => mesh.getWorldPosition(new THREE.Vector3()).y;
    const raisedWrench = height(frame(11));
    select(11, 1);
    assert.equal(frame(11).name, 'wrench');
    const lowering = frame(11.12);
    assert.equal(lowering?.name, 'wrench');
    const halfwayDown = height(lowering);
    assert.ok(halfwayDown < raisedWrench - .05);
    assert.equal(height(frame(11.12)), halfwayDown, 'pausing holds the outgoing wrench');
    await settle();
    assert.equal(frame(11.22), undefined, 'nothing is raised at the handoff');
    const incoming = frame(11.36);
    assert.equal(incoming?.name, 'rpg');
    const rising = height(incoming);
    assert.equal(height(frame(11.36)), rising, 'pausing holds the incoming launcher');

    const at = 11.48;
    state.stageTimeSec = at - .0001;
    snapshot.input.fire = true;
    stepFootWeapons(duel, 1 / 120);
    assert.equal(state.combat.projectiles.length, 0);
    snapshot.input.fire = false;
    stepFootWeapons(duel, 1 / 120);
    state.stageTimeSec = at;
    snapshot.input.fire = true;
    stepFootWeapons(duel, 1 / 120);
    assert.equal(state.combat.projectiles.length, 1);
    const launcher = frame(at);
    assert.equal(launcher?.name, 'rpg');
    assert.ok(Math.abs(view.group.children[0].position.y) < 1e-9, 'the full-height grip is drawn on the shot frame');
    assert.equal(view.group.userData.presentation.action, 'fire', 'the recoil starts on that same frame');
  } finally {view.dispose();}
});

check('a partial stow and a partial draw reverse from the current grip height', async () => {
  const snapshot = entry('jax');
  const {select} = beltFixture(snapshot, 'grapple', {...grapple});
  const {view, camera} = await ready(snapshot);
  try {
    const grip = view.group.getObjectByName('Leather grip');
    const height = time => {
      view.update(snapshot, options(camera, time));
      assert.ok(visible(grip));
      return grip.getWorldPosition(new THREE.Vector3()).y;
    };
    const raised = height(11);
    select(11, 1);
    const lowering = height(11.1);
    assert.ok(lowering < raised - .05);
    select(11.1, 3);
    assert.ok(Math.abs(height(11.1) - lowering) < 1e-9, 'reselecting the outgoing item reverses from the same height');
    const rising = height(11.15);
    assert.ok(rising > lowering);
    select(11.15);
    assert.ok(Math.abs(height(11.15) - rising) < 1e-9, 'stowing a rising item reverses from the same height');
    assert.ok(height(11.18) < rising);
    view.update(snapshot, options(camera, 11.315));
    assert.equal(drawn(view, camera), 0, 'only the remaining fraction of the lower is needed');
  } finally {view.dispose();}
});

check('last rocket hides its loaded mesh without hiding the empty launcher', async () => {
  const snapshot = entry(); snapshot.weapons.ammo = 0;
  const {view, camera} = await ready(snapshot);
  try {
    for (const time of [10.05, 11]) {
      view.update(snapshot, options(camera, time));
      assert.ok(meshes(view.group).some(mesh => mesh.name === 'rpg' && visible(mesh)));
      assert.ok(meshes(view.group).filter(mesh => /loaded[-_ ]rocket/i.test(mesh.name)).every(mesh => !visible(mesh)));
    }
  } finally {view.dispose();}
});
check('spent rocket is hidden through recoil and reserve appears only at reload insertion', async () => {
  const snapshot = entry(), {view, camera} = await ready(snapshot);
  try {
    const showRocket = () => meshes(view.group).filter(mesh => /loaded[-_ ]rocket/i.test(mesh.name));
    assert.ok(showRocket().length, 'fixture has a separately visible loaded rocket');
    const recoilEnds = 10.22, reloadDuration = snapshot.weapons.nextFireAt - recoilEnds;
    for (const time of [10, 10.05, 10.219, recoilEnds, recoilEnds + reloadDuration * .119]) {
      view.update(snapshot, options(camera, time));
      assert.ok(showRocket().every(mesh => !visible(mesh)),
        `spent rocket remains absent before replacement insertion at simulation time ${time}`);
    }
    for (const phase of [.121, .5, .99]) {
      view.update(snapshot, options(camera, recoilEnds + reloadDuration * phase));
      assert.ok(showRocket().some(visible), 'available replacement appears during authored insertion');
    }
    view.update(snapshot, options(camera, snapshot.weapons.nextFireAt));
    assert.ok(showRocket().some(visible), 'loaded replacement remains ready after reload');
    snapshot.weapons.ammo = 0;
    for (const time of [10, 10.1, 10.219, 10.5, 11.5, 12.2]) {
      view.update(snapshot, options(camera, time));
      assert.ok(showRocket().every(mesh => !visible(mesh)), 'last rocket never creates a replacement');
      assert.ok(meshes(view.group).some(mesh => mesh.name === 'rpg' && visible(mesh)),
        'empty launcher remains visible');
    }
  } finally {view.dispose();}
});
check('failed loads remain bounded and cannot mutate the playable snapshot', async () => {
  const snapshot = freeze(entry()), before = JSON.stringify(snapshot), calls = [];
  const {view, camera} = await ready(snapshot, async (kind, id) => {calls.push(`${kind}:${id}`); throw Error('controlled load failure');});
  try {
    for (let frame = 0; frame < 6; frame++) view.update(snapshot, options(camera));
    await settle(); assert.equal(new Set(calls).size, calls.length, 'no per-frame failure request loop');
    assert.equal(JSON.stringify(snapshot), before);
  } finally {view.dispose();}
});
check('late resolutions after disposal release resources once and cannot resurrect models', async () => {
  const create = await factory(), pending = [], camera = new THREE.PerspectiveCamera();
  const view = create({loadAsset: (kind, id) => new Promise(resolve => pending.push({kind, id, resolve}))});
  view.update(entry(), options(camera)); await settle(); view.dispose(); view.dispose();
  assert.ok(pending.length);
  for (const request of pending) {request.asset = fixture(request.kind, request.id); request.resolve(request.asset);}
  await settle(); await settle(); view.update(entry(), options(camera));
  assert.equal(view.group.children.length, 0); assert.equal(drawn(view, camera), 0);
  for (const request of pending) assert.deepEqual(request.asset.disposed, {geometry: 1, material: 1});
});

check('the launcher support fingers gather on both reloads and take the grip again on hold', async () => {
  const {applyItemGrip}=await import('../src/first-person-gear.js');
  const source=new THREE.Group(), mesh=new THREE.SkinnedMesh();
  const left='finger_index_0_L', right='finger_index_0_R';
  for (const name of [left,right]) {
    const bone=new THREE.Bone();
    bone.name=name;
    source.add(bone);
  }
  source.add(mesh);
  const turn=angle=>new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);
  const held=turn(.23), gathered=turn(.54), trigger=turn(.31);
  mesh.userData.itemGrips={rpg:{[left]:held.toArray(),[right]:trigger.toArray()},
    'shock-charge':{[left]:gathered.toArray(),[right]:turn(.71).toArray()}};
  const model=source.clone(), motion=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.12);
  const tracks=[left,right].map(name=>new THREE.QuaternionKeyframeTrack(name+'.quaternion',[0],motion.toArray()));
  for (const name of ['idle','reload','aim-reload','idle']) {
    const clip=new THREE.AnimationClip(name,1,tracks);
    applyItemGrip(model,source,{getClip:()=>clip,time:.25},'rpg');
    for (const [joint,offset] of [[left,name==='idle'?held:gathered],[right,trigger]]) {
      const expected=motion.clone().multiply(offset);
      const actual=model.getObjectByName(joint).quaternion.clone().normalize();
      assert.ok(actual.angleTo(expected.normalize())<.0001,name+' '+joint);
    }
  }
});

check('the little-finger web relaxes when the Taser is put away', async () => {
  const {applyItemGrip}=await import('../src/first-person-gear.js');
  const {clone}=await import('three/addons/utils/SkeletonUtils.js');
  for (const who of CREW) {
    const source=await asset(modelPath('hands/'+who)), model=clone(source.scene);
    const skin=model.getObjectByProperty('isSkinnedMesh',true);
    const channel=skin.morphTargetDictionary?.['taser-pinky-web'];
    if (!['tusk','wren','jax'].includes(who)) {
      assert.equal(channel,undefined,who);
      continue;
    }
    assert.equal(typeof channel,'number',who);
    const mixer=new THREE.AnimationMixer(model);
    const action=mixer.clipAction(source.animations.find(c=>c.name==='wrench-idle')).play();
    mixer.setTime(.25);
    for(const item of ['taser','bop-gun','taser','wrench']) {
      applyItemGrip(model,source.scene,action,item);
      assert.equal(skin.morphTargetInfluences[channel],item==='taser'?1:0,who+' '+item);
    }
  }
});

// PEOPLE-ARMS-SKIN (Kyle, 5 December 2026: "the skin colour looks like a skin condition"). Every bare skin area
// of a hand's colour picture is one even tone: no step in brightness between neighbouring texels larger than a
// fine grain makes, no run of identical 8 by 8 blocks (an enlarged photograph or a flat bake patch), and its mean
// within 15 of the rebuilt body's skin in the same game light (the body's own picture over its face, plus the
// recorded same-light difference). Rook's wrist wears a linen wrap, which is cloth, not skin. Every glove is
// fingerless: the skin faces of a fingertip short of the glove's ring (gloveCuffs in the painter) are leather.
const SKIN_STEP = 14, SKIN_COLOUR = 15;
for (const id of CREW) check(`${id}: bare skin is one even tone, the colour of the rebuilt body's skin`, async () => {
  const skin = await import('./blender/people-arm-skin.mjs');
  const doc = skin.readGlb(glb(modelPath(`hands/${id}`))), hand = skin.handMesh(doc), tris = skin.triangles(hand);
  assert.equal(hand.person, id);
  const raster = skin.rasterize(hand, tris, tri => tri.surface === 'skin');
  const {owner} = raster, leather = skin.fingertipLeather(hand, tris, raster);
  const info = hand.material.pbrMetallicRoughness.baseColorTexture;
  const {rgb} = skin.decodePng(skin.imageBytes(doc, doc.json.images[doc.json.textures[info.index].source]));
  const S = skin.SIZE, inside = k => owner[k] >= 0 && leather[k] === 0;
  // Judge the inside of each skin area, two texels clear of its outline.
  const core = new Uint8Array(S * S);
  for (let y = 2; y < S - 2; y++) for (let x = 2; x < S - 2; x++) {
    let all = true;
    for (let dy = -2; dy <= 2 && all; dy++) for (let dx = -2; dx <= 2 && all; dx++) all = inside((y + dy) * S + x + dx);
    core[y * S + x] = all ? 1 : 0;
  }
  const light = k => .2126 * rgb[k * 3] + .7152 * rgb[k * 3 + 1] + .0722 * rgb[k * 3 + 2];
  let pairs = 0, steepest = 0, where = null;
  for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) {
    const k = y * S + x;
    if (!core[k]) continue;
    for (const j of [k + 1, k + S]) if (core[j]) {
      pairs++;
      const step = Math.abs(light(k) - light(j));
      if (step > steepest) { steepest = step; where = [x, y]; }
    }
  }
  assert.ok(pairs > 20000, `${id}: too little bare skin to judge (${pairs} texel pairs)`);
  assert.ok(steepest <= SKIN_STEP, `${id}: a hard edge in the skin, a step of ${steepest.toFixed(1)} at texel ${where}`);
  let blocks = 0;
  for (let by = 0; by + 8 <= S; by += 8) for (let bx = 0; bx + 8 <= S; bx += 8) {
    const first = by * S + bx;
    let whole = true, same = true;
    for (let y = 0; y < 8 && whole; y++) for (let x = 0; x < 8 && whole; x++) {
      const k = (by + y) * S + bx + x;
      whole = !!core[k];
      if (rgb[k * 3] !== rgb[first * 3] || rgb[k * 3 + 1] !== rgb[first * 3 + 1] || rgb[k * 3 + 2] !== rgb[first * 3 + 2]) same = false;
    }
    if (whole && same) blocks++;
  }
  assert.equal(blocks, 0, `${id}: ${blocks} identical 8 by 8 blocks of skin (an enlarged photograph or a flat bake patch)`);
  const mean = [0, 0, 0]; let count = 0;
  for (let k = 0; k < S * S; k++) if (inside(k)) { for (let c = 0; c < 3; c++) mean[c] += rgb[k * 3 + c]; count++; }
  const target = skin.skinTarget(id);
  const difference = mean.map((v, c) => v / count - target[c]);
  assert.ok(difference.every(d => Math.abs(d) <= SKIN_COLOUR),
    `${id}: skin ${mean.map(v => Math.round(v / count))} is more than ${SKIN_COLOUR} from the body's ${target.map(Math.round)}`);
});

let failures = 0;
for (const {name, run} of tests) {
  try {await run();} catch (error) {failures++; console.error(`FAIL ${name}: ${error.message}`);}
}
console.log(`First-person gear: ${tests.length} checks, ${tests.length - failures} passed, ${failures} failed.`);
if (failures) process.exitCode = 1;
