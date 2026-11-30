// All movement is supplied by home-mule-rule. Loading and drawing never change a job, clock or record.
import * as THREE from 'three';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {wildlifeModelUrl, WILDLIFE_MODELS} from '../../../wildlife-models.js';
import {IRON_ASSETS} from '../../iron-line-scene.js';
import {IRON_LINE, sampleIronLine, nearestIronLineDistance} from '../../iron-line.js';
import {MULE_PLACES, MULE_SWITCHES, MULE_HALT} from '../content/home-mule.js';
import {MULE_TWO_PLACES} from '../content/home-mule-jobs.js';

export function createHomeMuleLook(parent, loadAsset, heightAt) {
  const group = new THREE.Group(); group.name = 'home-iron-mule'; parent.add(group); group.visible = false;
  const metal = new THREE.MeshStandardMaterial({color: 0x6b5544, roughness: .9, metalness: .3});
  const red = new THREE.MeshStandardMaterial({color: 0x992b20, roughness: .9});
  const paper = new THREE.MeshStandardMaterial({color: 0xc2b58f, roughness: 1});
  const geometries = [], cars = [];
  let retired = false, asked = false, dog, mixer, idle, walk, wagon;
  const box = (root, x, y, z, w, h, d, mat = metal) => {
    const shape = new THREE.BoxGeometry(w, h, d); geometries.push(shape);
    const mesh = new THREE.Mesh(shape, mat); mesh.position.set(x, y, z); root.add(mesh); mesh.castShadow = true; return mesh;
  };
  const levers = MULE_SWITCHES.map((at, n) => {
    const root = new THREE.Group(); root.name = at.id; group.add(root);
    box(root, 0, .1, 0, .9, .2, .8);
    const handle = box(root, 0, .9, 0, .1, 1.6, .1, red); handle.rotation.z = -.35;
    return {root, handle, at, n};
  });
  const rods = new THREE.Group(); rods.name = 'mule-steel-rods'; group.add(rods);
  for (let n = 0; n < 10; n++) box(rods, 0, .08 + Math.floor(n / 5) * .08, (n % 5 - 2) * .08, 2.5, .06, .06);
  const barricade = new THREE.Group(); barricade.name = 'mule-bridge-barricade'; group.add(barricade);
  for (const x of [-2.5, 2.5]) box(barricade, x, .6, 0, .2, 1.2, .4);
  for (const y of [.4, .9]) box(barricade, 0, y, 0, 6, .2, .25, red);
  const ledger = new THREE.Group(); ledger.name = 'mr-pell-ledger'; group.add(ledger);
  box(ledger, 0, .8, 0, .5, .07, .36, paper);
  const timber = new THREE.MeshStandardMaterial({color: 0x695442, roughness: 1});
  const lookout = new THREE.Group(); lookout.name = 'mule-bridge-lookout'; group.add(lookout);
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) box(lookout, x, 1.5, z, .18, 3, .18, timber);
  box(lookout, 0, 2.5, 0, 3, .2, 3, timber);
  for (const x of [-1.4, 1.4]) box(lookout, x, 3.2, 0, .12, .12, 3, timber);
  const charge = new THREE.Group(); charge.name = 'nells-charge'; group.add(charge);
  box(charge, 0, .9, 0, .45, .3, .3, red);
  const plate = new THREE.Group(); plate.name = 'mule-boiler-plate'; group.add(plate);
  for (let n = 0; n < 5; n++) box(plate, 0, .08 + n * .08, 0, 2.4, .06, 3.2);
  const covers = Array.from({length: 4}, () => {
    const root = new THREE.Group(); root.name = 'mule-halt-cover'; group.add(root);
    box(root, 0, 1.2, 0, 4, 2.4, .08);
    for (const x of [-1.9, 1.9]) box(root, x, 1.2, 0, .12, 2.4, .16, timber);
    return root;
  });

  // A low cinder platform, a working semaphore and Pim's patched signal hut.
  // They use the Halt's rail pose, so the station follows the shared line.
  const haltHeading = sampleIronLine(IRON_LINE, nearestIronLineDistance(IRON_LINE, MULE_HALT.position).metres).heading;
  const halt = new THREE.Group(); halt.name = 'rail-halt-station'; group.add(halt);
  const platform = box(halt, 7, .08, 0, 7, .16, 22, timber); platform.name = 'rail-halt-platform';
  for (let z = -10; z <= 10; z += 1) box(halt, 3.6, .12, z, .22, .14, .9, paper);
  const signal = new THREE.Group(); signal.name = 'rail-halt-signal'; halt.add(signal);
  box(signal, 2.7, 2.7, -8, .18, 5.4, .18, paper);
  box(signal, 3.4, 5.1, -8, 1.6, .25, .14, red);
  for (let y = .5; y < 5; y += .4) box(signal, 2.7, y, -8.22, .46, .045, .08);
  const hut = new THREE.Group(); hut.name = 'pims-signal-hut'; halt.add(hut);
  box(hut, 10, 1.3, -6, 3.4, 2.6, .12);
  for (const x of [8.3, 11.7]) box(hut, x, 1.3, -4.5, .12, 2.6, 3);
  for (const x of [8.85, 11.15]) box(hut, x, 1.3, -3, 1.1, 2.6, .12);
  box(hut, 10, 2.35, -3, 1.2, .5, .12);
  for (const x of [8.25, 11.75]) box(hut, x, 1.4, -2.95, .13, 2.8, .16, timber);
  const roof = box(hut, 10, 2.75, -4.5, 3.8, .12, 3.6); roof.rotation.x = -.08;
  for (let x = 8.2; x <= 11.8; x += .18) box(hut, x, 2.81, -4.5, .025, .045, 3.5);
  box(hut, 10, .7, -4, 1.5, .12, .55, timber);
  for (const x of [9.4, 10.6]) box(hut, x, .35, -4, .12, .7, .5, timber);
  box(halt, 7.5, .65, 3, 2.6, .14, .6, timber);
  for (const x of [6.5, 8.5]) box(halt, x, .3, 3, .16, .6, .65);

  const place = (root, at, shift, lift = 0) => root.position.set(at.x, heightAt(at.x, at.z, shift) + lift, at.z);
  function load() {
    if (asked || typeof loadAsset !== 'function') return;
    asked = true;
    Promise.resolve(loadAsset(wildlifeModelUrl('camp-dog'))).then(asset => {
      if (retired) return;
      dog = cloneSkeleton(asset.scene); dog.name = 'Tuesday'; dog.scale.setScalar(WILDLIFE_MODELS['camp-dog'].scale ?? 1); group.add(dog);
      mixer = new THREE.AnimationMixer(dog);
      for (const [key, assign] of [['idle', action => idle = action], ['move', action => walk = action]]) {
        const clip = THREE.AnimationClip.findByName(asset.animations ?? [], WILDLIFE_MODELS['camp-dog'][key]);
        if (clip) assign(mixer.clipAction(clip).play());
      }
    }).catch(() => {}); // A failed asset draws nothing. No substitute model.
    Promise.resolve(loadAsset(IRON_ASSETS.mule)).then(asset => {
      if (retired) return;
      for (const [name, behind] of [['mule-cab', 6], ['mule-tank-wagon-1', 18.25], ['mule-tank-wagon-2', 31.25],
        ['mule-guard-wagon', 42.1], ['mule-box-wagon', 50.06]]) {
        let source;
        asset.scene.traverse(node => { if (node.name.replaceAll('_', ' ') === name) source = node; });
        if (!source) continue;
        const root = new THREE.Group(), model = source.clone(true); model.position.x += behind; root.add(model); group.add(root);
        root.visible = false; cars.push({root, behind, boxWagon: name === 'mule-box-wagon'});
        if (name === 'mule-box-wagon') {
          wagon = root.clone(true); wagon.name = 'the-wrong-wagon'; group.add(wagon);
        }
      }
    }).catch(() => {});
  }
  return {
    group,
    update(home, state, people, seconds, shift) {
      group.visible = !!state && home?.mule?.opened !== null;
      if (!group.visible) return;
      load();
      place(halt, MULE_HALT.position, shift);
      halt.rotation.y = haltHeading;
      for (const {root, handle, at, n} of levers) {
        place(root, at.position, shift); handle.rotation.z = (state.job?.stepState.index ?? 0) > n || home.mule.choice === 'points' ? .6 : -.35;
      }
      rods.visible = ['stack', 'bed', 'site'].includes(home.mule.load);
      if (rods.visible) {
        const bed = home.mule.load === 'bed', at = bed ? home.flatbed : home.mule.load === 'site' ? MULE_HALT.position : MULE_PLACES.rods.position;
        place(rods, at, shift, bed ? 1.6 : 0); rods.rotation.y = bed ? home.flatbed.yaw : 0;
      }
      barricade.visible = home.mule.choice === 'tin-town';
      if (barricade.visible) {
        const at = MULE_PLACES.dropped.position;
        place(barricade, {...at, x: at.x - 24}, shift); barricade.rotation.x = home.mule.stopped ? Math.PI / 2 : 0;
      }
      const pell = people?.find(p => p.id === 'mr-pell'); ledger.visible = !!pell;
      if (pell) place(ledger, {...pell.position, x: pell.position.x + .25}, shift);
      const m = home.mule;
      covers.forEach((root, n) => {
        const at = state.battle?.defences?.[n]; root.visible = !!at;
        if (at) place(root, at, shift);
      });
      lookout.visible = !!m.lookoutTimber;
      if (lookout.visible) { place(lookout, MULE_TWO_PLACES.bridge.position, shift); lookout.scale.y = .2 + .8 * m.lookout / 3600; }
      charge.visible = !!m.charge?.ready && m.charge.load !== 'used';
      if (charge.visible) place(charge, MULE_TWO_PLACES.forge.position, shift);
      plate.visible = m.boiler?.towed && ['stack', 'longhaul', 'site'].includes(m.boiler.load);
      if (plate.visible) place(plate, m.boiler.load === 'site' ? MULE_HALT.position : m.boiler.load === 'longhaul' ? state.towPosition ?? MULE_TWO_PLACES.plate.position : MULE_TWO_PLACES.plate.position, shift, m.boiler.load === 'longhaul' ? 1.5 : 0);
      if (dog && state.dog) {
        place(dog, state.dog, shift); dog.rotation.y = state.dog.yaw;
        if (idle) idle.weight = state.dog.walking ? 0 : 1;
        if (walk) { walk.weight = state.dog.walking ? 1 : 0; walk.time = seconds * .8; }
        if (idle) idle.time = seconds;
        mixer.setTime(seconds);
      }
      for (const {root, behind, boxWagon} of cars) {
        root.visible = !!state.train && !(boxWagon && state.train.detached);
        if (state.train?.owned && behind > 32) root.visible = false;
        if (!state.train && m.jobs?.includes(4) && m.owned === null && behind === 6) {
          root.visible = true;
          place(root, m.boiler.towed ? MULE_HALT.position : state.towPosition ?? MULE_TWO_PLACES.bridge.position, shift, .5);
          root.rotation.y = 0; continue;
        }
        if (home.collection?.target === 'mule' && home.collection.where !== 'home' && behind > 6 && behind < 32) { root.visible = false; continue; }
        if (!state.train && m.wagons && m.wagons.load !== 'boneyard' && behind > 6 && behind < 32) {
          root.visible = true;
          const at = m.wagons.load === 'bed' ? home.flatbed : MULE_HALT.position;
          place(root, {...at, z: at.z + behind}, shift, .5); root.rotation.y = 0; continue;
        }
        if (!root.visible) continue;
        const at = sampleIronLine(state.train.path, Math.max(0, state.train.metres - behind));
        root.position.set(at.x, at.y, at.z); root.rotation.y = at.heading - Math.PI / 2;
      }
      if (wagon) {
        wagon.visible = !!state.wagon;
        if (state.wagon) { place(wagon, state.wagon, shift, .5); wagon.rotation.y = 0; }
      }
    },
    dispose() {
      retired = true; mixer?.stopAllAction(); if (dog) mixer?.uncacheRoot(dog);
      geometries.forEach(g => g.dispose()); metal.dispose(); red.dispose(); paper.dispose(); timber.dispose(); group.removeFromParent();
    },
  };
}
