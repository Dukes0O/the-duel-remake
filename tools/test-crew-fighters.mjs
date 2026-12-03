import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRiggedFighterFigures} from '../src/rigged-fighter.js';

// Asset structure and observable rendering behavior only. Likeness, matched
// fidelity rounds and measured frame cost require the separate visual review.
const CREW = ['rook', 'nell', 'jax', 'odessa', 'cinder', 'dune', 'wren', 'tusk'];
// Exported POSITION counts on integration before the connected-body repair (near, far).
const vertexBudget = {rook:[4511,1654], nell:[3961,1620], jax:[4160,1591], odessa:[3537,1536],
  cinder:[3674,1520], dune:[3448,1452], wren:[4151,1673], tusk:[4294,1740]};
// Fixed front-mask contact grid measured before the round 3 repair (ed45f6fa0).
// Each side samples every 2 cm from 5 cm below its armpit to the hand tip.
// Rows with photographed air within 8 mm of the seam are excluded; ray columns
// are at -4, 0 and +4 mm. This reference never derives from the mesh under test.
const ARM_CONTACT = {
  rook: [[[-0.1774,1.26959],[-0.1774,1.24959],[-0.1774,1.22959],[-0.1774,1.20959],[-0.1774,1.18959],[-0.1774,1.16959],[-0.1774,1.14959],[-0.1774,1.12959],[-0.21474,0.88959],[-0.21474,0.86959],[-0.21474,0.84959],[-0.21474,0.82959],[-0.21474,0.80959],[-0.21474,0.78959],[-0.21474,0.76959]],[[0.19296,1.26959],[0.19296,1.24959],[0.19296,1.22959],[0.19296,1.20959],[0.19296,1.18959],[0.19296,1.16959],[0.19296,1.14959],[0.19296,1.12959],[0.19296,1.10959],[0.19296,1.08959],[0.19296,1.06959],[0.19296,1.04959],[0.19296,1.02959],[0.19296,1.00959],[0.19296,0.98959],[0.19296,0.96959],[0.19296,0.94959],[0.19296,0.92959],[0.19296,0.90959],[0.19296,0.88959],[0.19296,0.86959],[0.19296,0.84959],[0.19296,0.82959],[0.19296,0.80959],[0.19296,0.78959],[0.19296,0.76959]]],
  nell: [[[-0.13586,1.19693],[-0.13586,1.17693],[-0.13586,1.15693],[-0.13586,1.13693],[-0.13586,1.11693],[-0.13586,1.09693],[-0.13586,1.07693],[-0.13586,1.05693],[-0.13586,1.03693],[-0.13586,1.01693],[-0.13586,0.99693],[-0.13586,0.97693],[-0.13586,0.95693],[-0.13586,0.93693],[-0.13586,0.91693],[-0.13586,0.89693],[-0.13586,0.87693],[-0.13586,0.85693],[-0.13586,0.83693],[-0.13586,0.81693],[-0.13586,0.79693],[-0.13586,0.77693],[-0.13586,0.75693],[-0.13586,0.73693]],[[0.13586,1.19693],[0.13586,1.17693],[0.13586,1.15693],[0.13586,1.13693],[0.13586,1.11693],[0.13586,1.09693],[0.13586,1.07693],[0.13586,1.05693],[0.13586,1.03693],[0.13586,1.01693],[0.13586,0.99693],[0.13586,0.97693],[0.13586,0.95693],[0.13586,0.93693],[0.13586,0.91693],[0.13586,0.89693],[0.13586,0.87693],[0.13586,0.85693],[0.13586,0.83693],[0.13586,0.81693],[0.13586,0.79693],[0.13586,0.77693],[0.13586,0.75693],[0.13586,0.73693]]],
  jax: [[[-0.1566,1.29227],[-0.1566,1.27227],[-0.1566,1.25227],[-0.1566,1.23227],[-0.1566,1.21227],[-0.1566,1.19227],[-0.1566,1.17227],[-0.1566,1.15227],[-0.1566,1.13227],[-0.1566,1.11227],[-0.1566,1.09227],[-0.1566,1.07227],[-0.1566,1.05227],[-0.1566,1.03227],[-0.1566,1.01227],[-0.1566,0.99227],[-0.1566,0.97227],[-0.1566,0.95227],[-0.1566,0.93227],[-0.1566,0.91227],[-0.1566,0.89227],[-0.1566,0.87227],[-0.1566,0.85227],[-0.1566,0.83227],[-0.1566,0.81227],[-0.1566,0.79227]],[[0.22371,1.29227],[0.22371,1.27227],[0.22371,1.25227],[0.22371,1.23227],[0.22371,1.21227],[0.22371,1.19227],[0.22371,1.17227],[0.22371,1.15227],[0.22371,1.13227],[0.22371,1.11227],[0.22371,1.09227],[0.22371,1.07227],[0.22371,1.05227],[0.22371,1.03227],[0.22371,1.01227],[0.22371,0.99227],[0.22371,0.97227],[0.22371,0.95227],[0.22371,0.93227],[0.22371,0.91227],[0.22371,0.89227],[0.22371,0.87227],[0.22371,0.85227],[0.22371,0.83227],[0.22371,0.81227],[0.22371,0.79227]]],
  odessa: [[[-0.1511,1.22662],[-0.1511,1.20662],[-0.1511,1.18662],[-0.1511,1.16662],[-0.1511,1.14662],[-0.1511,1.12662],[-0.1511,1.10662],[-0.1511,1.08662],[-0.1511,1.06662],[-0.1511,1.04662],[-0.1511,1.02662],[-0.1511,1.00662],[-0.1511,0.98662],[-0.1511,0.96662],[-0.1511,0.94662],[-0.1511,0.92662],[-0.1511,0.90662],[-0.1511,0.88662],[-0.1511,0.86662],[-0.1511,0.84662],[-0.1511,0.82662],[-0.1511,0.80662],[-0.1511,0.78662],[-0.1511,0.76662],[-0.1511,0.74662]],[[0.16035,1.22662],[0.16035,1.20662],[0.16035,1.18662],[0.16035,1.16662],[0.16035,1.14662],[0.16035,1.12662],[0.16035,1.10662],[0.16035,1.08662],[0.16035,1.06662],[0.16035,1.04662],[0.16035,1.02662],[0.16035,1.00662],[0.16035,0.98662],[0.16035,0.96662],[0.16035,0.94662],[0.16035,0.92662],[0.16035,0.90662],[0.16035,0.88662],[0.16035,0.86662],[0.16035,0.84662],[0.16035,0.82662],[0.16035,0.80662],[0.16035,0.78662]]],
  cinder: [[[-0.15102,1.21917],[-0.15102,1.19917],[-0.15102,1.17917],[-0.15102,1.15917],[-0.15102,1.13917],[-0.15102,1.11917],[-0.15102,1.09917],[-0.15102,1.07917],[-0.15102,1.05917],[-0.15102,1.03917],[-0.15102,1.01917],[-0.15102,0.99917],[-0.15102,0.97917],[-0.15102,0.95917],[-0.15102,0.93917],[-0.15102,0.91917],[-0.15102,0.89917],[-0.15102,0.87917],[-0.15102,0.85917],[-0.15102,0.83917],[-0.15102,0.81917],[-0.15102,0.79917],[-0.15102,0.77917],[-0.15102,0.75917],[-0.15102,0.73917]],[[0.15102,1.21917],[0.15102,1.19917],[0.15102,1.17917],[0.15102,1.15917],[0.15102,1.13917],[0.15102,1.11917],[0.15102,1.09917],[0.15102,1.07917],[0.15102,1.05917],[0.15102,1.03917],[0.15102,1.01917],[0.15102,0.99917],[0.15102,0.97917],[0.15102,0.95917],[0.15102,0.93917],[0.15102,0.91917],[0.15102,0.89917],[0.15102,0.87917],[0.15102,0.85917],[0.15102,0.83917],[0.15102,0.81917],[0.15102,0.79917],[0.15102,0.77917],[0.15102,0.75917],[0.15102,0.73917]]],
  dune: [[[-0.15778,1.28336],[-0.15778,1.26336],[-0.15778,1.24336],[-0.15778,1.22336],[-0.15778,1.20336],[-0.15778,1.18336],[-0.15778,1.16336],[-0.15778,1.14336],[-0.15778,1.12336],[-0.15778,1.10336],[-0.15778,1.08336],[-0.15778,1.06336],[-0.15778,1.04336],[-0.15778,1.02336],[-0.15778,1.00336],[-0.15778,0.98336],[-0.15778,0.96336],[-0.15778,0.94336],[-0.15778,0.92336],[-0.15778,0.90336],[-0.15778,0.88336],[-0.15778,0.86336],[-0.15778,0.84336],[-0.15778,0.82336],[-0.15778,0.80336],[-0.15778,0.78336]],[[0.15778,1.28336],[0.15778,1.26336],[0.15778,1.24336],[0.15778,1.22336],[0.15778,1.20336],[0.15778,1.18336],[0.15778,1.16336],[0.15778,1.14336],[0.15778,1.12336],[0.15778,1.10336],[0.15778,1.08336],[0.15778,1.06336],[0.15778,1.04336],[0.15778,1.02336],[0.15778,1.00336],[0.15778,0.98336],[0.15778,0.96336],[0.15778,0.94336],[0.15778,0.92336],[0.15778,0.90336],[0.15778,0.88336],[0.15778,0.86336],[0.15778,0.84336],[0.15778,0.82336],[0.15778,0.80336],[0.15778,0.78336]]],
  wren: [[[-0.13892,1.14072],[-0.13892,1.12072],[-0.13892,1.10072],[-0.13892,1.08072],[-0.13892,1.06072],[-0.13892,1.04072],[-0.15026,0.90072],[-0.15026,0.88072],[-0.15026,0.86072],[-0.15026,0.84072],[-0.15026,0.82072],[-0.15026,0.80072],[-0.15026,0.78072],[-0.15026,0.76072],[-0.15026,0.74072],[-0.15026,0.72072],[-0.15026,0.70072]],[[0.13608,1.14072],[0.13608,1.12072],[0.13608,1.10072],[0.13608,1.08072],[0.13608,1.06072],[0.13608,1.04072],[0.14459,0.92072],[0.14459,0.90072],[0.14459,0.88072],[0.14459,0.86072],[0.14459,0.84072],[0.14459,0.82072],[0.14459,0.80072],[0.14459,0.78072],[0.14459,0.76072],[0.14459,0.74072],[0.14459,0.72072],[0.14459,0.70072]]],
  tusk: [[[-0.19873,1.35059],[-0.19873,1.33059],[-0.19873,1.31059],[-0.19873,1.29059],[-0.23974,0.95059],[-0.23974,0.93059],[-0.23974,0.91059],[-0.23974,0.89059],[-0.23974,0.87059],[-0.23974,0.85059],[-0.23974,0.83059],[-0.23974,0.81059]],[[0.21766,1.35059],[0.21766,1.33059],[0.21766,1.31059],[0.21766,1.29059],[0.21766,1.27059],[0.21766,1.25059],[0.21766,1.23059],[0.21766,1.21059],[0.21766,1.19059],[0.21766,1.17059],[0.21766,1.15059],[0.25551,1.01059],[0.25551,0.99059],[0.25551,0.97059],[0.25551,0.95059],[0.25551,0.93059],[0.25551,0.91059],[0.25551,0.89059],[0.25551,0.87059],[0.25551,0.85059],[0.25551,0.83059],[0.25551,0.81059]]],
};
const CLIPS = ['idle', 'walk', 'sprint', 'jump', 'knockdown', 'get-up',
  'aim', 'fire', 'reload', 'repair', 'enter', 'exit'];
const checks = [];
const check = (name, run) => checks.push({name, run});
const file = path => new URL(`../${path}`, import.meta.url);
const settle = () => new Promise(resolve => setImmediate(resolve));
const fighter = (crewId, extra = {}) => ({crewId, x: 0, y: 0, z: 0, yaw: 0,
  speed: 0, airHeight: 0, knockedDown: false, ...extra});
const options = (detail = 'near', time = .25) => ({active: true, enabled: true, detail, time});
const meshes = group => {
  const result = []; group.traverse(node => {if (node.isSkinnedMesh) result.push(node);}); return result;
};
const visible = node => {
  for (let ancestor = node; ancestor; ancestor = ancestor.parent) if (!ancestor.visible) return false;
  return true;
};
const detailOf = node => {
  for (let ancestor = node; ancestor; ancestor = ancestor.parent) {
    const label = String(ancestor.userData?.lod || ancestor.name).toLowerCase();
    if (/(^|[-_ ])near($|[-_ ])/.test(label)) return 'near';
    if (/(^|[-_ ])far($|[-_ ])/.test(label)) return 'far';
  }
  return null;
};
// WebGLRenderer submits geometry groups only for material arrays. A mesh with
// one material draws once, even when BoxGeometry retains its six face groups.
const primitiveCount = mesh => Array.isArray(mesh.material) ? mesh.geometry.groups.length : 1;
function readGlb(id) {
  const path = file(`public/assets/models/wasteland/crew/${id}.glb`);
  assert.ok(existsSync(path), `${id}: exported crew GLB is missing`);
  const bytes = readFileSync(path);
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
  assert.ok(json && binary, `${id}: GLB needs JSON and embedded geometry`);
  return {bytes, json, binary};
}
// Slice each triangle at shin height. A studio-coloured web can span the
// centreline even when all three of its vertices lie outside the opening.
function checkLegOpening(geometry, id) {
  const positions = geometry.attributes.position;
  const indices = geometry.index.array;
  let left = false, right = false;
  for (let i = 0; i < indices.length; i += 3) {
    const crossings = [];
    for (let edge = 0; edge < 3; edge++) {
      const a = indices[i + edge], b = indices[i + (edge + 1) % 3];
      const ya = positions.getY(a), yb = positions.getY(b);
      if ((ya < .45) === (yb < .45)) continue;
      const t = (.45 - ya) / (yb - ya);
      crossings.push(positions.getX(a) + t * (positions.getX(b) - positions.getX(a)));
    }
    if (!crossings.length) continue;
    const onLeft = Math.max(...crossings) < -.01;
    const onRight = Math.min(...crossings) > .01;
    assert.ok(onLeft || onRight, id + ': studio between the shins must remain open');
    left ||= onLeft;
    right ||= onRight;
  }
  assert.ok(left && right, id + ': both lower legs cross the slice');
}
async function parseAsset(bytes) {
  // Node has no browser image decoder. Inspect embedded PNG dimensions below,
  // and substitute only texture decoding while loading real skins and clips.
  const loader = new GLTFLoader();
  loader.register(() => ({name: 'TEST_EMBEDDED_TEXTURE', loadTexture: () => Promise.resolve(new THREE.Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

check('headless regeneration source and original GFX-00 source remain available', () => {
  // SPEC 0.7: the Blender scripts are the committed source; .blend files are rebuilt, not shipped.
  assert.ok(!existsSync(file('public/assets/models/wasteland/test-fighter.blend')), 'SPEC 0.7: Blender files are rebuilt by the script and never shipped in public/');
  for (const path of ['tools/blender/crew-fighters.py', 'tools/blender/test-fighter.py',
    'public/assets/models/wasteland/test-fighter.glb']) {
    assert.ok(existsSync(file(path)), `${path} is missing`);
    assert.ok(readFileSync(file(path)).length > 100, `${path} is empty`);
  }
});
for (const id of CREW) {
  check(`${id}: front and back rays cannot see through photographed arm contact`, async () => {
    const asset = await parseAsset(readGlb(id).bytes);
    const failures = [];
    for (const detail of ['near', 'far']) {
      const level = meshes(asset.scene).filter(mesh => detailOf(mesh) === detail);
      assert.ok(level.length, `${id}/${detail}: missing body`);
      asset.scene.updateMatrixWorld(true);
      for (const mesh of level) {mesh.skeleton.update(); mesh.material.side = THREE.DoubleSide;}
      for (const direction of [1, -1]) {
        let rays = 0, missed = 0;
        const examples = [];
        for (const side of ARM_CONTACT[id]) for (const [x, y] of side) {
          for (const offset of [-.004, 0, .004]) {
            const ray = new THREE.Raycaster(new THREE.Vector3(x + offset, y, 2 * direction),
              new THREE.Vector3(0, 0, -direction), 0, 4);
            rays++;
            if (!ray.intersectObjects(level, false).length) {
              missed++;
              if (examples.length < 3) examples.push([x + offset, y]);
            }
          }
        }
        assert.ok(rays > 0, `${id}: empty contact grid`);
        console.log(`CONTACT ${id}/${detail}/${direction === 1 ? 'front' : 'back'}: ${rays - missed}/${rays} hit`);
        if (missed) failures.push(`${detail}/${direction}: ${missed}/${rays} missed; first coordinates ${JSON.stringify(examples)}`);
      }
    }
    assert.deepEqual(failures, [], failures.join('; '));
  });
  check(`${id}: raised arms never stretch a triangle edge beyond 1.6 times rest`, async () => {
    const asset = await parseAsset(readGlb(id).bytes);
    const skins = meshes(asset.scene);
    const failures = [];
    for (const name of ['aim', 'fire', 'reload', 'repair', 'enter']) {
      const clip = asset.animations.find(item => item.name === name);
      assert.ok(clip?.duration > 0, `${id}: missing ${name}`);
      const mixer = new THREE.AnimationMixer(asset.scene);
      mixer.clipAction(clip).play();
      mixer.setTime(clip.duration / 2);
      asset.scene.updateMatrixWorld(true);
      for (const mesh of skins) {
        mesh.skeleton.update();
        const rest = mesh.geometry.attributes.position;
        const posed = Array.from({length: rest.count}, (_, i) => mesh.getVertexPosition(i, new THREE.Vector3()));
        const indices = mesh.geometry.index.array;
        let maximum = 0, stretched = 0;
        const a = new THREE.Vector3(), b = new THREE.Vector3();
        for (let i = 0; i < indices.length; i += 3) {
          for (let edge = 0; edge < 3; edge++) {
            const u = indices[i + edge], v = indices[i + (edge + 1) % 3];
            const length = a.fromBufferAttribute(rest, u).distanceTo(b.fromBufferAttribute(rest, v));
            const moved = posed[u].distanceTo(posed[v]);
            const ratio = length > 1e-10 ? moved / length : moved > 1e-10 ? Infinity : 1;
            maximum = Math.max(maximum, ratio);
            if (ratio > 1.6) stretched++;
          }
        }
        const label = `${id}/${detailOf(mesh)}/${name}`;
        console.log(`EDGE ${label}: max=${maximum.toFixed(4)} stretched=${stretched}`);
        if (stretched) failures.push(`${label}: ${maximum.toFixed(4)}x (${stretched} edges)`);
      }
      mixer.stopAllAction(); mixer.uncacheRoot(asset.scene);
    }
    assert.deepEqual(failures, [], failures.join('; '));
  });
  check(`${id}: self-contained rig, both geometry budgets and 1024 texture set`, async () => {
    assert.ok(!existsSync(file(`public/assets/models/wasteland/crew/${id}.blend`)), `${id}: SPEC 0.7: Blender files are rebuilt by the script and never shipped in public/`);
    const {bytes, json, binary} = readGlb(id);
    for (const item of [...(json.buffers || []), ...(json.images || [])])
      assert.ok(!item.uri || item.uri.startsWith('data:'), `${id}: asset requires an external resource`);
    assert.ok(json.images?.length > 0, `${id}: no texture set is embedded`);
    const roles = new Map();
    for (const material of json.materials || []) {
      for (const [role, texture] of Object.entries({color: material.pbrMetallicRoughness?.baseColorTexture,
        surface: material.pbrMetallicRoughness?.metallicRoughnessTexture, normal: material.normalTexture,
        occlusion: material.occlusionTexture, emissive: material.emissiveTexture})) {
        if (!texture) continue;
        const source = json.textures[texture.index].source;
        if (!roles.has(role)) roles.set(role, new Set()); roles.get(role).add(source);
      }
    }
    assert.ok(roles.has('color'), `${id}: a readable textured outfit needs a base color map`);
    for (const [role, sources] of roles) assert.equal(sources.size, 1, `${id}: more than one ${role} atlas`);
    for (const image of json.images) {
      let png;
      if (image.uri) {
        assert.match(image.uri, /^data:image\/png;base64,/); png = Buffer.from(image.uri.split(',')[1], 'base64');
      } else {
        assert.equal(image.mimeType, 'image/png', `${id}: retain lossless PNG texture sources`);
        const view = json.bufferViews[image.bufferView];
        png = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      }
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), 1024); assert.equal(png.readUInt32BE(20), 1024);
    }
    const asset = await parseAsset(bytes), skins = meshes(asset.scene);
    for (const [detail, limit] of [['near', 8000], ['far', 2000]]) {
      const level = skins.filter(mesh => detailOf(mesh) === detail);
      assert.ok(level.length, `${id}: ${detail} bound geometry is missing`);
      const triangles = level.reduce((sum, mesh) => sum +
        (mesh.geometry.index?.count || mesh.geometry.attributes.position.count) / 3, 0);
      assert.ok(triangles > 0 && triangles <= limit, `${id}: ${detail} has ${triangles} triangles; limit ${limit}`);
      assert.equal(level.reduce((sum, mesh) => sum + primitiveCount(mesh), 0), 1,
        `${id}: ${detail} draws the whole photographed body once`);
      const vertices = level.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count, 0);
      console.log(`BUDGET ${id}/${detail}: draws=1 vertices=${vertices} triangles=${triangles}`);
      assert.ok(vertices <= vertexBudget[id][detail === 'near' ? 0 : 1],
        `${id}: ${detail} exceeds its pre-repair vertex budget with ${vertices} vertices`);
      for (const mesh of level) {
        checkLegOpening(mesh.geometry, id);
        assert.ok(mesh.skeleton?.bones.length, `${id}: mesh is not bound to a skeleton`);
        for (const attribute of Object.values(mesh.geometry.attributes))
          assert.ok(Array.from(attribute.array).every(Number.isFinite), `${id}: non-finite geometry`);
        const weights = mesh.geometry.attributes.skinWeight;
        assert.ok(weights, `${id}: missing skin weights`);
        for (let index = 0; index < weights.count; index++) assert.ok(Math.abs(
          weights.getX(index) + weights.getY(index) + weights.getZ(index) + weights.getW(index) - 1) < .001);
      }
    }
  });
  check(`${id}: all twelve clips deform the bound skin`, async () => {
    const asset = await parseAsset(readGlb(id).bytes);
    const skins = meshes(asset.scene).filter(mesh => detailOf(mesh) === 'near');
    assert.ok(skins.length, `${id}: no near skin to animate`);
    for (const name of CLIPS) {
      const clip = asset.animations.find(item => item.name === name);
      assert.ok(clip?.duration > 0, `${id}: ${name} clip is missing`);
      const mixer = new THREE.AnimationMixer(asset.scene);
      mixer.clipAction(clip).play();
      const sample = time => {
        mixer.setTime(time); asset.scene.updateMatrixWorld(true);
        return skins.flatMap(mesh => {
          mesh.skeleton.update(); const points = [], count = mesh.geometry.attributes.position.count;
          for (let index = 0; index < count; index += Math.max(1, Math.floor(count / 256)))
            points.push(...mesh.getVertexPosition(index, new THREE.Vector3()).toArray());
          return points;
        });
      };
      const first = sample(0);
      const changed = [.23, .61].some(fraction => sample(clip.duration * fraction)
        .some((value, index) => Math.abs(value - first[index]) > .001));
      assert.ok(changed, `${id}: ${name} has no visible bound-vertex deformation`);
      mixer.stopAllAction(); mixer.uncacheRoot(asset.scene);
    }
  });
}

function fixture(id) {
  const scene = new THREE.Group(), disposed = {geometry: 0, material: 0};
  const material = new THREE.MeshStandardMaterial();
  material.addEventListener('dispose', () => disposed.material++);
  for (const detail of ['near', 'far']) {
    const geometry = new THREE.BoxGeometry(.5, 1.8, .3);
    geometry.translate(0, .9, 0);
    const count = geometry.attributes.position.count, weights = new Float32Array(count * 4);
    for (let index = 0; index < count; index++) weights[index * 4] = 1;
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geometry.addEventListener('dispose', () => disposed.geometry++);
    const mesh = new THREE.SkinnedMesh(geometry, material), bone = new THREE.Bone();
    bone.name = `Root_${detail}`; mesh.name = `${id}-${detail}`; mesh.userData.lod = detail;
    mesh.add(bone); mesh.bind(new THREE.Skeleton([bone])); scene.add(mesh);
  }
  const animations = CLIPS.map((name, index) => new THREE.AnimationClip(name, 1,
    ['near', 'far'].map(detail => new THREE.NumberKeyframeTrack(`Root_${detail}.position[y]`,
      [0, .5, 1], [0, .03 * (index + 1), 0]))));
  return {scene, animations, disposed};
}
async function ready(roster, loadAsset) {
  const view = createRiggedFighterFigures({loadAsset});
  view.update(roster, options()); await settle(); view.update(roster, options()); return view;
}
check('crew requests are keyed by actual ID and shared between duplicates and frames', async () => {
  const requests = [], roster = [...CREW.map(id => fighter(id)), fighter('rook')];
  const view = await ready(roster, async id => {requests.push(id); return fixture(id);});
  try {
    for (let index = 0; index < 5; index++) view.update(roster, options());
    await settle(); assert.deepEqual([...requests].sort(), [...CREW].sort());
    const shown = meshes(view.group).filter(visible);
    assert.equal(shown.length, roster.length, 'exactly one LOD must draw for each fighter');
    for (const id of CREW) assert.ok(shown.some(mesh => mesh.name.startsWith(`${id}-`)), `wrong model for ${id}`);
    const rook = shown.filter(mesh => mesh.name.startsWith('rook-'));
    assert.equal(rook.length, 2); assert.notEqual(rook[0].skeleton, rook[1].skeleton);
    assert.notEqual(rook[0].skeleton.bones[0], rook[1].skeleton.bones[0]);
  } finally {view.dispose();}
});
check('twelve fighters switch detail without requests, new meshes or hidden LOD draws', async () => {
  let loads = 0; const roster = Array.from({length: 12}, (_, index) => fighter(CREW[index % 8], {x: index * 2}));
  const view = await ready(roster, async id => {loads++; return fixture(id);});
  try {
    const identities = meshes(view.group).map(mesh => [mesh.uuid, mesh.geometry.uuid, mesh.material.uuid]);
    for (const detail of ['far', 'near', 'far']) {
      view.update(roster, options(detail));
      const shown = meshes(view.group).filter(visible);
      assert.equal(shown.length, 12); assert.ok(shown.every(mesh => detailOf(mesh) === detail));
      assert.ok(shown.reduce((sum, mesh) => sum + primitiveCount(mesh), 0) <= 24);
      assert.deepEqual(meshes(view.group).map(mesh => [mesh.uuid, mesh.geometry.uuid, mesh.material.uuid]), identities,
        'detail switching must reuse prepared meshes and materials');
    }
    assert.equal(loads, 8);
  } finally {view.dispose();}
});
check('failed crew preserves its fallback while another crew renders normally', async () => {
  const calls = [];
  const roster = [fighter('rook'), fighter('nell', {x: 4})];
  const view = await ready(roster, async id => {
    calls.push(id); if (id === 'nell') throw new Error('controlled crew failure'); return fixture(id);
  });
  try {
    for (let index = 0; index < 4; index++) view.update(roster, options());
    await settle(); assert.deepEqual(calls.sort(), ['nell', 'rook']);
    assert.equal(meshes(view.group).filter(visible).length, 1);
    let fallback = 0;
    view.group.traverse(node => {if (node.isInstancedMesh && visible(node)) fallback += node.count;});
    assert.ok(fallback > 0, 'failed crew must remain visible as a primitive fallback');
  } finally {view.dispose();}
});
check('disposing pending crew requests releases every late asset once', async () => {
  const pending = new Map(), assets = new Map();
  const view = createRiggedFighterFigures({loadAsset: id => new Promise(resolve => pending.set(id, resolve))});
  view.update([fighter('rook'), fighter('nell')], options()); await settle();
  view.dispose(); view.dispose();
  for (const [id, resolve] of pending) {const asset = fixture(id); assets.set(id, asset); resolve(asset);}
  await settle();
  assert.deepEqual([...pending.keys()].sort(), ['nell', 'rook']);
  assert.equal(view.group.children.length, 0);
  for (const asset of assets.values()) assert.deepEqual(asset.disposed, {geometry: 2, material: 1});
});
check('first-person hiding applies to the selected local crew at either detail', async () => {
  const local = fighter('nell', {x: 8}), roster = [fighter('rook'), {fighter: local, local: true}];
  const view = await ready(roster, async id => fixture(id));
  try {
    const camera = new THREE.PerspectiveCamera();
    for (const detail of ['near', 'far']) {
      view.update(roster, options(detail));
      for (const [distance, expected] of [[0, 1], [6, 2]]) {
        camera.position.set(local.x + distance, local.y + 1.62, local.z);
        let drawn = 0;
        for (const mesh of meshes(view.group).filter(visible)) {
          mesh.onBeforeRender(null, null, camera, mesh.geometry, mesh.material, null);
          if (mesh.geometry.drawRange.count > 0 && mesh.material.visible && camera.layers.test(mesh.layers)) drawn++;
          mesh.onAfterRender(null, null, camera, mesh.geometry, mesh.material, null);
        }
        assert.equal(drawn, expected, `${detail}: local eye/distant body visibility is wrong`);
      }
    }
  } finally {view.dispose();}
});

const bonePose = group => meshes(group).filter(mesh => detailOf(mesh) === 'near' && visible(mesh))
  .flatMap(mesh => mesh.skeleton.bones.flatMap(bone => [...bone.position.toArray(),
    ...bone.quaternion.toArray(), ...bone.scale.toArray()]));

check('an airborne jump late in the race advances the actual authored bone pose', async () => {
  const asset = await parseAsset(readGlb('rook').bytes);
  const entry = {fighter: fighter('rook', {airHeight: .2, verticalSpeed: 4, y: .2})};
  const view = await ready([entry], async () => asset);
  try {
    view.update([entry], options('near', 10)); const first = bonePose(view.group);
    Object.assign(entry.fighter, {airHeight: .8, verticalSpeed: 2, y: .8});
    view.update([entry], options('near', 10.2)); const later = bonePose(view.group);
    assert.ok(first.some((value, index) => Math.abs(value - later[index]) > .001),
      'jump at 10 and 10.2 seconds must not stay clamped at the authored clip endpoint');
  } finally {view.dispose();}
});

for (const [clip, duration] of [['get-up', .8], ['enter', .65], ['exit', .65]]) {
  check(`${clip} reaches the authored endpoint within its simulation event window`, async () => {
    const asset = await parseAsset(readGlb('rook').bytes);
    const authored = asset.animations.find(item => item.name === clip);
    assert.ok(authored?.duration > 0);
    const entry = {fighter: fighter('rook'), presentation: {clip, startedAt: 10, duration}};
    const view = await ready([entry], async () => asset);
    try {
      const progress = .999;
      view.update([entry], options('near', 10 + duration * progress));
      const actual = bonePose(view.group);
      const mixer = new THREE.AnimationMixer(asset.scene);
      const action = mixer.clipAction(authored);
      action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; action.play();
      mixer.setTime(authored.duration * progress); asset.scene.updateMatrixWorld(true);
      const expected = bonePose(asset.scene);
      assert.equal(actual.length, expected.length);
      const error = Math.max(...actual.map((value, index) => Math.abs(value - expected[index])));
      mixer.stopAllAction(); mixer.uncacheRoot(asset.scene);
      assert.ok(error < .002,
        `${clip} ends mid-pose: maximum bone component error ${error} at 99.9% of its event window`);
    } finally {view.dispose();}
  });
}

let failures = 0;
for (const {name, run} of checks) {
  try { await run(); } catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
}
console.log(`Crew fighters: ${checks.length} checks, ${checks.length - failures} passed, ${failures} failed.`);
if (failures) process.exitCode = 1;
