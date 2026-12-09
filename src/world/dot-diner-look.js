// Dot's Diner on the Boneyard road after Night 1 (NIGHTS-THINGS: "Dot's Diner, cold and lit"; docs/story/five-cold-nights.md
// section 16). What stood there before this card: Night 1 draws the diner (the town's outpost model) and Dot's brick bread
// oven five metres out from her doorstep, whose chimney smokes once an ember lights it (src/world/night-1-look.js); the open
// world draws the diner only with the town switch on; and no later chapter draws either. Day 4's girder haul drives past it,
// so this draws the same diner and oven for the chapters after Night 1, with the oven's chimney cold or smoking by the ledger.
//
// `update({lit, viewer, building}, seconds)`: `lit` from `dotOvenLit(ledger)`; `viewer` the car or camera in the land's metres
// (nothing is drawn beyond `DOT_DINER.drawRange` of it); `building` false where the town's own outposts already draw the diner.
import * as THREE from 'three';
import {createTownOutpostsScene} from './neighbours/view/town-outposts-scene.js';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {createFurnaceFlameMaterial} from './furnace-open-look.js';
import {createSmokeColumn} from './smoke-column.js';
import {NIGHT_1_DINER, NIGHT_1_SITES} from './jobs/night-1.js';

export const DOT_DINER = Object.freeze({
  drawRange: 1400,
  // In the oven's own metres (the model of public/assets/models/wasteland/night-1/oven.glb, as Night 1 places it). The mouth
  // was measured from the model: an arch 0.72 m wide in the front face (z -0.59) from the floor at 0.62 m to 1.19 m at its
  // crown, and a chamber running back to z 0.17.
  chimney: Object.freeze({x: 0, y: 2.1, z: .56}),
  mouth: Object.freeze({x: 0, y: .83, z: -.59, floor: .62}),
  // The fire stands back in the chamber, framed by the arch: tongues [x, z, width, height, foot] growing out of a bed of coals,
  // of uneven size, the tallest ending well under the crown.
  tongues: Object.freeze([[-.15, -.3, .17, .27, .3], [-.04, -.22, .22, .38, .26], [.09, -.27, .19, .31, .3], [.2, -.34, .14, .2, .34],
    [.02, -.4, .24, .16, .4], [-.22, -.4, .12, .14, .4]]),
  light: Object.freeze({colour: 0xff9a43, intensity: 3, distance: 8}),
  // The smoke is seen from the road as the car goes by and from a way off across the flats: taller than Night 1's, which is
  // seen from her doorstep.
  smoke: Object.freeze({height: 7, foot: .24, top: 2.4, lean: .2, strength: .55}),
});

// Dot's oven burns when an ember lit it on Night 1 or she was given embers on Day 4, unless a promise to her was broken
// (the same rule that decides whether she holds an ember to lend on Night 5, src/world/jobs/night-5-rule.js).
export function dotOvenLit(ledger) {
  const marks = ledger?.marks ?? [];
  return ['dot-pies', 'dot-bakes-for-school', 'dot-oven-lit'].some(id => marks.includes(id)) && !marks.includes('dot-promise-broken');
}

export function createDotDiner(loadAsset) {
  const group = new THREE.Group();
  group.name = "Dot's Diner on the Boneyard road";
  group.visible = false;
  const diner = createTownOutpostsScene({outposts: [{...NIGHT_1_DINER, people: [], animals: []}], loadAsset});
  group.add(diner.group);
  const oven = new THREE.Group();
  oven.name = "Dot's brick bread oven";
  const at = NIGHT_1_SITES.oven.position;
  oven.position.set(at.x, at.y, at.z);
  group.add(oven);
  let disposed = false, ovenAsset = null, ovenModel = null;
  const ovenReady = Promise.resolve().then(() => loadAsset('/assets/models/wasteland/night-1/oven.glb')).then(asset => {
    if (disposed) { disposeFigureAsset(asset); return; }
    ovenAsset = asset;
    ovenModel = asset.scene.clone(true);
    ovenModel.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
    oven.add(ovenModel);
  }).catch(error => { group.userData.loadError = String(error.message || error); });
  group.userData.ready = Promise.all([ovenReady, diner.ready]);

  // Lit: a bed of coals on the oven floor with flames standing out of it, its light on the ground and the doorstep, and smoke
  // from the chimney leaning off with the wind.
  const fire = new THREE.Group();
  fire.name = "Fire in Dot's oven";
  oven.add(fire);
  const {floor} = DOT_DINER.mouth;
  const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lump = new THREE.DodecahedronGeometry(1, 0);
  const glowing = new THREE.MeshStandardMaterial({color: 0x2b1a12, emissive: 0xd5410f, emissiveIntensity: 1.5, roughness: .9});
  const crust = new THREE.MeshStandardMaterial({color: 0x1d1612, roughness: 1});
  for (let i = 0; i < 16; i++) {
    const coal = new THREE.Mesh(lump, hash(i, 1) < .55 ? glowing : crust);
    coal.name = "Coal in Dot's oven";
    const r = .035 + .035 * hash(i, 2);
    coal.scale.set(r * (1 + .4 * hash(i, 3)), r * .7, r);
    coal.rotation.set(hash(i, 4) * 3, hash(i, 5) * 3, 0);
    coal.position.set((hash(i, 6) - .5) * .5, floor + r * .45, -.44 + .36 * hash(i, 7));
    fire.add(coal);
  }
  const flame = createFurnaceFlameMaterial(), standing = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  DOT_DINER.tongues.forEach(([x, z, width, height, foot], index) => {
    const tongue = new THREE.Mesh(standing, flame);
    tongue.name = "Flame in Dot's oven";
    tongue.position.set(x, floor + .02, z); tongue.scale.set(width, height, 1); tongue.renderOrder = 4;
    tongue.onBeforeRender = () => { flame.uniforms.uSeed.value = .23 + index * .37; flame.uniforms.uFoot.value = foot; flame.uniformsNeedUpdate = true; };
    fire.add(tongue);
  });
  const {colour, intensity, distance} = DOT_DINER.light;
  const glow = new THREE.PointLight(colour, 0, distance);
  glow.name = "Light of Dot's oven";
  glow.position.set(DOT_DINER.mouth.x, DOT_DINER.mouth.y + .05, DOT_DINER.mouth.z - .13);
  fire.add(glow);
  const smoke = createSmokeColumn(DOT_DINER.smoke);
  smoke.name = "Smoke from Dot's chimney";
  smoke.position.set(DOT_DINER.chimney.x, DOT_DINER.chimney.y, DOT_DINER.chimney.z);
  oven.add(smoke);
  fire.visible = smoke.visible = false;

  return {
    group,
    update({lit = false, viewer = null, building = true} = {}, seconds = 0) {
      group.visible = !!viewer && Math.hypot(viewer.x - at.x, viewer.z - at.z) <= DOT_DINER.drawRange;
      if (!group.visible) return;
      diner.group.visible = building;
      if (building) diner.update(viewer, seconds);
      fire.visible = smoke.visible = lit;
      if (!lit) return;
      glow.intensity = intensity * (.85 + .1 * Math.sin(seconds * 7.1) * Math.sin(seconds * 2.3 + 1) + .05 * Math.sin(seconds * 15.7));
      flame.uniforms.uTime.value = seconds;
      smoke.userData.update(seconds);
    },
    dispose() {
      disposed = true;
      diner.dispose();
      // Loaded geometry belongs to its asset; take it off before releasing this file's own.
      if (ovenAsset) { ovenModel.removeFromParent(); disposeFigureAsset(ovenAsset); }
      const geometries = new Set(), materials = new Set();
      group.traverse(node => { if (node.geometry) geometries.add(node.geometry); for (const material of [].concat(node.material ?? [])) materials.add(material); });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      group.removeFromParent();
    },
  };
}
