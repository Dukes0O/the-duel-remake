// Read-only dressing for Carry it in, using the game's diner and pot assets.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createTownOutpostsScene} from './neighbours/view/town-outposts-scene.js';
import {NIGHT_2_SITES} from './jobs/night-2-sites.js';
import {createFlameMaterial, createScrapWear} from './scrap-look.js';
import {createSmokeColumn} from './smoke-column.js';
import {disposeFigureAsset} from '../rigged-fighter.js';
import {night1BrazierCircle} from './night-1-presentation.js';
import {NIGHT_1_ROAD_RISK, night1SheetPosition} from './jobs/night-1-rule.js';
import {night1WalkVisible, NIGHT_1_DINER, NIGHT_1_SITES as sites} from './jobs/night-1.js';
function closedTexture() {
  const canvas = globalThis.document?.createElement('canvas');
  if (!canvas) return null;
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6f3a26';
  ctx.fillRect(0, 0, 512, 288);
  ctx.strokeStyle = '#dfba83';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 488, 264);
  ctx.fillStyle = '#f5ddb1';
  ctx.textAlign = 'center';
  ctx.font = 'bold italic 49px Georgia';
  ctx.fillText('Closed tonight.', 256, 95);
  ctx.font = 'italic 39px Georgia';
  ctx.fillText("Back when there's", 256, 171);
  ctx.fillText('fire in Tin Town.', 256, 227);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function closedSign() {
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .675),
    new THREE.MeshStandardMaterial({map: closedTexture(), roughness: 1}));
  sign.name = "Closed tonight. Back when there's fire in Tin Town.";
  const at = sites.dinerDoor;
  sign.userData.walkState = 'closed';
  sign.position.set(at.x, NIGHT_1_DINER.base + 2.3, at.z);
  sign.rotation.y = NIGHT_1_DINER.heading - Math.PI / 2;
  return sign;
}

function boneyardDoor() {
  const halfWidth = NIGHT_1_ROAD_RISK.boneyard.sheetWidth / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-halfWidth + .09, -.71);
  outline.lineTo(halfWidth - .1, -.67);
  outline.lineTo(halfWidth - .04, .53);
  outline.lineTo(halfWidth - .19, .7);
  outline.lineTo(-halfWidth + .19, .74);
  outline.lineTo(-halfWidth + .04, .59);
  outline.closePath();
  const panel = new THREE.ExtrudeGeometry(outline, {depth: .09, bevelThickness: .03,
    bevelSize: .04, bevelSegments: 1});
  panel.translate(0, 0, -.045);
  const material = new THREE.MeshStandardMaterial({color: 0x4f2b1d, roughness: .87, metalness: .26});
  const wear = createScrapWear({dust: 0x714525, dustTop: .6});
  wear.apply(material);
  const skin = new THREE.Mesh(panel, material);
  skin.name = 'Night 1 Boneyard door skin';
  skin.userData.walkThrough = 'moving road obstacle';
  const group = new THREE.Group();
  group.name = 'Night 1 Boneyard door';
  group.add(skin);
  group.visible = false;
  return {group, wear};
}

export function createNight1Look(loadAsset, groundHeightAt) {
  const group = new THREE.Group(); group.name = 'Carry it in';
  const diner = createTownOutpostsScene({outposts: [{...NIGHT_1_DINER, people: [], animals: []}], loadAsset});
  group.add(diner.group);
  const sign = closedSign();
  group.add(sign);
  const circle = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 64),
    new THREE.MeshBasicMaterial({color: 0xffc26a, side: THREE.DoubleSide}));
  circle.name = 'Night 1 brazier stop circle';
  circle.userData.walkThrough = 'mark on the ground';
  const unitCircle = circle.geometry.attributes.position.clone();
  const vertices = circle.geometry.attributes.position;
  circle.visible = false;
  group.add(circle);
  let circleAt = null;
  const {group: sheet, wear: sheetWear} = boneyardDoor();
  group.add(sheet);
  let disposed = false, ovenAsset, ovenModel;
  group.userData.assetStatus = 'loading';
  const oven = new THREE.Group(); oven.name = "Dot's brick bread oven";
  const at = sites.oven.position;
  oven.position.set(at.x, at.y, at.z);
  group.add(oven);
  const ovenReady = Promise.resolve().then(() => loadAsset('/assets/models/wasteland/night-1/oven.glb')).then(asset => {
    if (disposed) { disposeFigureAsset(asset); return; }
    ovenAsset = asset;
    const model = ovenModel = asset.scene.clone(true);
    model.traverse(node => { if (node.isMesh) node.castShadow = node.receiveShadow = true; });
    oven.add(model);
    group.userData.assetStatus = 'ready';
  }).catch(error => { group.userData.loadError = String(error.message || error); });
  group.userData.ready = Promise.all([ovenReady, diner.ready]);
  const red = new THREE.MeshStandardMaterial({color: 0xf4883b, emissive: 0xe84611, emissiveIntensity: 2});
  const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(.075), red);
  const ovenGlow = new THREE.PointLight(0xff9a43, 0, 7); oven.add(ovenGlow);
  ovenGlow.position.set(0, .88, -.72);
  const fire = new THREE.Group(); fire.name = 'Fire in the oven mouth'; oven.add(fire);
  const flameMaterial = createFlameMaterial();
  for (let i = 0; i < 3; i++) {
    const tongue = new THREE.Mesh(new THREE.PlaneGeometry(.25, .4), flameMaterial);
    tongue.name = 'Oven flame ' + (i + 1);
    tongue.userData.walkThrough = 'flame';
    tongue.position.set((i - 1) * .17, .83, -.59); fire.add(tongue);
  }
  const smoke = createSmokeColumn({height: 3.2, foot: .23, top: 1.2, lean: .12, strength: .48});
  smoke.userData.walkThrough = 'smoke';
  smoke.name = 'Smoke from the oven chimney'; smoke.position.set(0, 2.1, .56); oven.add(smoke);
  const pie = new THREE.Group(); pie.name = "Dot's pie on the sill"; oven.add(pie);
  pie.userData.walkState = 'pie';
  pie.position.set(.40, .59, -.76);
  const tin = new THREE.MeshStandardMaterial({color: 0x59534c, metalness: .7, roughness: .7});
  const pastry = new THREE.MeshStandardMaterial({color: 0xc38b43, roughness: .97});
  const wear = createScrapWear({dust: 0x77431d, dustTop: .08, paint: .6}); wear.apply(pastry);
  const dish = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.18, 0], [.22, .055], [.225, .065]]
    .map(([x, y]) => new THREE.Vector2(x, y)), 32), tin); pie.add(dish);
  const crust = new THREE.Mesh(new THREE.SphereGeometry(.21, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), pastry);
  crust.scale.y = .32; crust.position.y = .055; pie.add(crust);
  for (let i = 0; i < 28; i++) {
    const crimp = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 4), pastry), angle = i * Math.PI * 2 / 28;
    crimp.scale.set(1, .55, 1.3); crimp.position.set(Math.cos(angle) * .21, .058, Math.sin(angle) * .21); pie.add(crimp);
  }
  for (let i = -1; i <= 1; i++) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(.015, .005, .065), tin);
    slit.position.set(i * .065, .12 - Math.abs(i) * .004, 0); slit.rotation.y = -.5; pie.add(slit);
  }
  for (const material of [pastry, tin]) {
    const parts = pie.children.filter(node => node.material === material).map(node => {
      node.updateMatrix(); node.geometry.applyMatrix4(node.matrix); node.removeFromParent(); return node.geometry;
    });
    pie.add(new THREE.Mesh(mergeGeometries(parts), material));
    parts.forEach(part => part.dispose());
  }
  const tracks = new THREE.Group(); group.add(tracks);
  const sand = new THREE.MeshStandardMaterial({color: 0x51483c, roughness: 1});
  for (const side of [-1, 1]) {
    const rut = new THREE.Mesh(new THREE.BoxGeometry(.12, .015, 8), sand);
    rut.name = 'Wash wheel mark ' + (side < 0 ? 'left' : 'right');
    rut.userData.walkThrough = 'mark on the ground';
    rut.position.set(sites.washTracks.position.x + side * .65, sites.washTracks.position.y + .025, sites.washTracks.position.z); tracks.add(rut);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(.2), sand);
    stone.position.set(sites.washTracks.position.x + 3 + Math.cos(a) * .7, sites.washTracks.position.y + .15, sites.washTracks.position.z + Math.sin(a) * .7); tracks.add(stone);
  }
  const hearthCoals = Array.from({length: 6}, (_, i) => {
    const lump = coal.clone(); const a = i * 2.4;
    // The hearth stands beside the brand's pickup circle.
    const hearth = NIGHT_2_SITES.hearth.position;
    lump.userData.walkState = 'coal-' + i;
    lump.position.set(hearth.x + Math.cos(a) * .3, hearth.y + .2, hearth.z + Math.sin(a) * .3);
    group.add(lump); return lump;
  });
  return {group, update(worldJob, state, here, seconds) {
    const chapter = worldJob?.night1; group.visible = !!chapter;
    if (!chapter) return;
    const step = worldJob.job.steps[worldJob.job.stepIndex];
    diner.update(here, seconds);
    const wreckSheet = chapter.wreckSheet;
    sheet.visible = Boolean(step?.scavengers && wreckSheet);
    if (sheet.visible) {
      const passage = step.scavengers;
      const panel = night1SheetPosition(passage, wreckSheet.hit ? 0 : wreckSheet.progress);
      sheet.position.set(panel.x, groundHeightAt(panel.x, panel.z) + (wreckSheet.hit ? .28 : .81), panel.z);
      sheet.rotation.set(wreckSheet.hit ? -1.1 : 0, Math.atan2(passage.tx, passage.tz), wreckSheet.hit ? .25 : 0, 'YXZ');
      sheetWear.follow(sheet);
    }
    sign.visible = night1WalkVisible('closed', worldJob);
    const stop = night1BrazierCircle(step, here);
    circle.visible = Boolean(stop);
    if (stop && (stop.x !== circleAt?.x || stop.z !== circleAt?.z)) {
      circleAt = stop;
      for (let i = 0; i < vertices.count; i++) {
        const x = stop.x + unitCircle.getX(i) * stop.radius;
        const z = stop.z + unitCircle.getY(i) * stop.radius;
        vertices.setXYZ(i, x, groundHeightAt(x, z) + .08, z);
      }
      vertices.needsUpdate = true;
      circle.geometry.computeBoundingSphere();
    }
    fire.visible = smoke.visible = !!chapter.pie;
    ovenGlow.intensity = chapter.pie ? 2.5 : 0;
    flameMaterial.uniforms.uTime.value = seconds;
    smoke.userData.update(seconds);
    pie.visible = night1WalkVisible('pie', worldJob);
    wear.follow(pie);
    hearthCoals.forEach(lump => { lump.visible = night1WalkVisible(lump.userData.walkState, worldJob); });
  }, dispose() {
    disposed = true;
    diner.dispose();
    sign.material.map?.dispose();
    // Loaded geometry belongs to its asset; remove it before releasing local effects.
    if (ovenAsset) { ovenModel.removeFromParent(); disposeFigureAsset(ovenAsset); }
    const geometries = new Set(), materials = new Set();
    group.traverse(o => {if (o.geometry) geometries.add(o.geometry); for (const m of [].concat(o.material ?? [])) materials.add(m);});
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
  }};
}
