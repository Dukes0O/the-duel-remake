// Read-only dressing for Carry it in, using the game's diner and pot assets.
import * as THREE from 'three';
import {createTownOutpostsScene} from '../town/view/town-outposts-scene.js';
import {NIGHT_2_SITES} from './jobs/night-2-sites.js';
import {scablandsActorFeet, scablandsSurfaceHeightAt} from './scablands-ground.js';
import {createLoosePot} from './ember-pot.js';
import {NIGHT_1_DINER, NIGHT_1_SITES as sites} from './jobs/night-1.js';
export function createNight1Look(loadAsset, course) {
  const group = new THREE.Group(); group.name = 'Carry it in';
  const diner = createTownOutpostsScene({outposts: [{...NIGHT_1_DINER, people: [], animals: []}], loadAsset});
  group.add(diner.group);
  const pot = createLoosePot(); group.add(pot);
  const iron = new THREE.MeshStandardMaterial({color: 0x60574e, roughness: .8, metalness: .6});
  const red = new THREE.MeshStandardMaterial({color: 0xf4883b, emissive: 0xe84611, emissiveIntensity: 2});
  const tongs = new THREE.Group(); group.add(tongs);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .6, 6), iron);
    arm.rotation.z = side * .09; arm.position.x = side * .03; tongs.add(arm);
  }
  const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(.075), red); coal.position.y = -.3; tongs.add(coal);
  const ovenGlow = new THREE.PointLight(0xff9a43, 0, 9); group.add(ovenGlow);
  ovenGlow.position.set(sites.oven.position.x, sites.oven.position.y + .7, sites.oven.position.z);
  const ovenCoal = coal.clone(); ovenCoal.position.copy(ovenGlow.position); group.add(ovenCoal);
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(.21, .18, .06, 16), new THREE.MeshStandardMaterial({color: 0x9d6c32, roughness: .9}));
  pie.name = "Dot's pie"; group.add(pie);
  const tracks = new THREE.Group(); group.add(tracks);
  const sand = new THREE.MeshStandardMaterial({color: 0x51483c, roughness: 1});
  for (const side of [-1, 1]) {
    const rut = new THREE.Mesh(new THREE.BoxGeometry(.12, .015, 8), sand);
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
    lump.position.set(hearth.x + Math.cos(a) * .3, hearth.y + .2, hearth.z + Math.sin(a) * .3);
    group.add(lump); return lump;
  });
  return {group, update(worldJob, state, here, seconds) {
    const chapter = worldJob?.night1; group.visible = !!chapter;
    if (!chapter) return;
    const step = worldJob.job.steps[worldJob.job.stepIndex];
    diner.update(here, seconds);
    const carrying = state.onFoot && ['walk-hearth', 'hearth', 'tip-hearth', 'walk-bridge-home'].includes(step?.id);
    pot.visible = carrying;
    if (carrying) {
      const f = state.fighter, yaw = f.yaw || 0;
      pot.position.set(f.x + Math.cos(yaw) * .45 + Math.sin(yaw) * .4, f.y + .45, f.z - Math.sin(yaw) * .45 + Math.cos(yaw) * .4);
      pot.userData.update(seconds, chapter.pot.lumps ? chapter.pot.ember / 100 : 0);
    }
    tongs.visible = state.onFoot && step?.id === 'dot-oven';
    if (tongs.visible) {
      const f = state.fighter, yaw = f.yaw || 0;
      tongs.position.set(f.x + Math.sin(yaw) * .65, f.y + 1, f.z + Math.cos(yaw) * .65);
      tongs.rotation.z = 1.25;
    }
    ovenGlow.intensity = chapter.pie ? 12 : 0; ovenCoal.visible = !!chapter.pie;
    pie.visible = !!chapter.pie && !['pie', 'moss', 'lamp', 'company', 'light-gate', 'walkers', 'close'].includes(step?.id);
    if (pie.visible) {
      const car = course.groundAt(state.s, state.lateral), yaw = car.heading + (state.headingError || 0);
      pie.position.set(car.x + Math.cos(yaw) * .4,
        scablandsActorFeet(state, scablandsSurfaceHeightAt(car.x, car.z)) + .75, car.z - Math.sin(yaw) * .4);
      pie.rotation.y = yaw;
    }
    const placed = step?.id === 'tip-hearth' ? worldJob.job.stepState.placed ?? 0 : chapter.ledger.stocks.embers;
    hearthCoals.forEach((lump, i) => {lump.visible = i < placed;});
  }, dispose() {
    diner.dispose();
    const geometries = new Set(), materials = new Set();
    group.traverse(o => {if (o.geometry) geometries.add(o.geometry); for (const m of [].concat(o.material ?? [])) materials.add(m);});
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
  }};
}
