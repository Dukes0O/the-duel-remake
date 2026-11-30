import {MULE_HALT} from '../content/home-mule.js';
import {sampleIronLine} from '../../iron-line.js';
import {collectionReleaseTray} from '../home-collection-recovery.js';
// HOME-GROUND-14. All clocks, contacts and choices belong to the rule. This view only reads them.
import * as THREE from 'three';
import {collectionPoint, collectionStations, COLLECTION_DEPOT} from '../home-collection-rule.js';
import {COLLECTION_WORDS} from '../content/home-collection.js';
import {IRON_ASSETS} from '../../iron-line-scene.js';
import {gateOf, newsBoardSpot} from '../home-rule.js';
import {createStoryPeople} from '../../jobs/story-people.js';
import {createStoryPeopleView} from '../../story-people-view.js';
import {createWaterStreamView} from '../../../arsenal/water-stream-view.js';

const modelName = node => node.userData?.name ?? node.name.replaceAll('_', ':');
export function createHomeCollectionLook(parent, loadAsset, ground) {
  const group = new THREE.Group(); group.name = 'home-polite-collection'; parent.add(group);
  const steel = new THREE.MeshStandardMaterial({color: 0x64645c, roughness: .87, metalness: .4});
  const wood = new THREE.MeshStandardMaterial({color: 0x6b5137, roughness: .95});
  const paper = new THREE.MeshStandardMaterial({color: 0xe4d7b5, roughness: 1, side: THREE.DoubleSide});
  const shapes = [], textures = [], keep = shape => (shapes.push(shape), shape);
  const box = (root, x, y, z, w, h, d, material = steel) => {
    const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); return mesh;
  };
  const root = name => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
  const truck = root('vane-tow-truck'), cab = new THREE.Group(); truck.add(cab);
  const load = root('vane-collected-load'), stations = root('collection-defences');
  const cannon = new THREE.Group(), thrower = new THREE.Group(); stations.add(cannon, thrower);
  const pay = root('crisp-payment-tray'); box(pay, 0, .75, 0, .7, .06, .5, wood);
  for (const x of [-.28, .28]) box(pay, x, .37, 0, .06, .75, .4, wood);
  box(pay, 0, .82, 0, .35, .08, .22, paper);
  box(cannon, 0, .5, 0, .22, 1, .22); box(cannon, 0, .08, 0, 1.2, .16, 1.2);
  const arm = new THREE.Group(); thrower.add(arm);
  box(thrower, 0, .13, 0, 1.5, .26, 1.3, wood);
  for (const x of [-.5, .5]) { const brace = box(thrower, x, .6, 0, .12, 1.1, .12, wood); brace.rotation.z = x > 0 ? -.35 : .35; }
  box(arm, 0, .8, -.2, .15, .15, 2, wood); box(arm, 0, .9, .7, .5, .12, .5, paper);
  const ladder = root('tow-driver-ladder');
  for (const x of [-.3, .3]) box(ladder, x, 1.65, 0, .07, 3.3, .07);
  for (let n = 0; n < 10; n++) box(ladder, 0, .15 + n * .32, 0, .65, .05, .05);
  const egg = new THREE.Mesh(keep(new THREE.SphereGeometry(.1, 10, 8)), paper); group.add(egg);
  const splat = box(truck, 0, 1.8, 2.8, .8, .5, .025, paper);
  const clerkProps = Array.from({length: 2}, () => {
    const g = root('clerk-grey-coat-and-satchel');
    box(g, 0, 1.03, 0, .44, .64, .28); box(g, .28, .75, 0, .18, .3, .25, wood);
    box(g, .29, .87, .13, .14, .2, .02, paper); return g;
  });
  const sheet = keep(new THREE.PlaneGeometry(.22, .3)), formDraws = Array.from({length: 12}, (_, n) => {
    const mesh = new THREE.Mesh(sheet, paper); mesh.name = 'collection-form-' + n;
    mesh.rotation.x = -Math.PI / 2; group.add(mesh); return mesh;
  });
  const notice = root('collection-cream-notice');
  box(notice, 0, 1.5, 0, .65, .85, .012, paper);
  let cardText = '';
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (canvas) {
    canvas.width = 512; canvas.height = 640;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture);
    const ink = new THREE.MeshBasicMaterial({map: texture, side: THREE.DoubleSide});
    textures.push(ink); const front = new THREE.Mesh(keep(new THREE.PlaneGeometry(.63, .83)), ink); front.position.set(0, 1.5, .008); notice.add(front);
  }
  const people = createStoryPeopleView(loadAsset), stream = createWaterStreamView({name: 'home-collection-water'});
  group.add(people.group);
  let asked = false, retired = false, filterLoad, wagons, engine, cast = [], castKey = '';
  // Split the Workshop flatbed at the back of the cab. Its photo materials and geometry stay the same.
  function splitTruck(source) {
    source.updateMatrixWorld(true);
    const inverse = source.matrixWorld.clone().invert();
    source.traverse(node => {
      if (!node.isMesh) return;
      for (let parent = node; parent && parent !== source; parent = parent.parent)
        if (modelName(parent).startsWith('supply-truck:load')) return;
      const geometry = node.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, node.matrixWorld));
      const indices = geometry.index?.array ?? Array.from({length: geometry.attributes.position.count}, (_, n) => n);
      const front = new Map(), back = new Map(), points = geometry.attributes.position;
      for (let n = 0; n < indices.length; n += 3) {
        const triangle = [indices[n], indices[n + 1], indices[n + 2]];
        const into = triangle.reduce((sum, i) => sum + points.getZ(i), 0) / 3 < -.7 ? front : back;
        const material = geometry.groups.find(g => n >= g.start && n < g.start + g.count)?.materialIndex ?? 0;
        if (!into.has(material)) into.set(material, []);
        into.get(material).push(...triangle);
      }
      for (const [list, into] of [[front, cab], [back, truck]]) {
        if (!list.size) continue;
        const half = keep(geometry.clone()), indices = []; half.clearGroups();
        for (const [material, part] of list) { half.addGroup(indices.length, part.length, material); indices.push(...part); }
        half.setIndex(indices); half.computeBoundingSphere();
        const mesh = new THREE.Mesh(half, node.material); mesh.rotation.y = Math.PI; mesh.castShadow = mesh.receiveShadow = true; into.add(mesh);
      }
      geometry.dispose();
    });
  }
  function ask() {
    if (asked || typeof loadAsset !== 'function') return;
    asked = true;
    Promise.resolve(loadAsset('/assets/models/wasteland/town/trucks-1.glb')).then(asset => {
      if (retired) return;
      let flatbed, nozzle;
      (asset.scene ?? asset).traverse(node => {
        if (modelName(node) === 'supply-truck') flatbed = node;
        if (modelName(node) === 'fire-truck:cannon') nozzle = node;
      });
      if (flatbed) splitTruck(flatbed);
      if (nozzle) { const copy = nozzle.clone(true); copy.position.set(0, 1, 0); cannon.add(copy); }
    }).catch(() => {});
    Promise.resolve(loadAsset(IRON_ASSETS.mule)).then(asset => {
      if (retired) return;
      engine = new THREE.Group(); engine.name = 'collection-mule-engine'; group.add(engine);
      asset.scene.traverse(node => { if (node.name.replaceAll('_', ' ') === 'mule-cab') {
        const model = node.clone(true); model.position.set(0, 0, 0); model.rotation.y = Math.PI / 2; engine.add(model);
      }});
      wagons = new THREE.Group(); load.add(wagons);
      let index = 0;
      asset.scene.traverse(node => {
        if (!['mule-tank-wagon-1', 'mule-tank-wagon-2'].includes(node.name.replaceAll('_', ' '))) return;
        const copy = node.clone(true); copy.position.set(0, 0, 0); copy.rotation.y = Math.PI / 2;
        copy.position.z = index++ * -13; wagons.add(copy);
      });
    }).catch(() => {});
  }
  function filterTank() {
    if (filterLoad) return;
    // Reuse the actual settling-tank geometry once the sibling Filter House has drawn it.
    const source = parent.getObjectByName('settling-tank');
    if (source) { filterLoad = source.clone(true); load.add(filterLoad); }
  }
  const place = (g, p, shift, lift = 0) => g.position.set(p.x, ground(p.x, p.z, shift) + lift, p.z);
  return {group, update(home, state, view, here, seconds, shift) {
    const c = home?.collection, work = state?.collectionWork;
    group.visible = !!c;
    if (!c) return;
    ask(); filterTank();
    const point = collectionPoint(home), spots = collectionStations(home), active = !c.ending && home.raids.sittings >= c.sitting;
    const board = newsBoardSpot(gateOf(home), home);
    notice.visible = !!board;
    if (board) { place(notice, {...board, x: board.x + Math.cos(board.yaw) * .8, z: board.z - Math.sin(board.yaw) * .8}, shift); notice.rotation.y = board.yaw; }
    const text = c.ending ? COLLECTION_WORDS[c.ending] : COLLECTION_WORDS.notice;
    if (canvas && text !== cardText) {
      cardText = text;
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#e4d7b5'; ctx.fillRect(0, 0, 512, 640);
      ctx.fillStyle = '#2f302b'; ctx.font = '28px Georgia';
      let line = '', y = 70;
      for (const word of text.split(' ')) { if (ctx.measureText(line + word).width > 440) { ctx.fillText(line, 30, y); y += 44; line = ''; } line += word + ' '; }
      ctx.fillText(line, 30, y); textures[0].needsUpdate = true;
    }
    pay.visible = active || c.where === 'depot'; stations.visible = active;
    place(pay, c.where === 'depot' ? collectionReleaseTray() : spots.pay, shift);
    place(cannon, spots.cannon, shift); place(thrower, spots.thrower, shift);
    arm.rotation.x = work?.egg && work.egg.seconds < .6 ? -Math.sin(work.egg.seconds / .6 * Math.PI) : 0;
    truck.visible = !!work && (work.departed ?? 0) < 12;
    splat.visible = (work?.blinded ?? 0) > 0;
    egg.visible = !!work?.egg && work.egg.seconds < .6;
    if (egg.visible) {
      const {from, to, seconds: age} = work.egg, t = age / .6;
      const p = {x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t};
      place(egg, p, shift, 1 + Math.sin(t * Math.PI) * 4);
    }
    if (truck.visible) {
      place(truck, work.truck.position, shift); truck.rotation.set(0, work.truck.yaw, 0); cab.position.set(0, 0, 0); cab.rotation.set(0, 0, 0);
      const comedy = work.comedy, t = comedy?.seconds ?? 0;
      if (comedy?.kind === 'cab') { cab.position.z = Math.min(30, t * 5); cab.rotation.x = Math.min(t, 6) * Math.PI; }
      if (comedy?.kind === 'rear') truck.rotation.x = -Math.min(Math.PI / 2, t * .8);
      if (comedy?.kind === 'spin') truck.rotation.y += t * 5;
      if (comedy?.kind === 'roll') { truck.rotation.x = t * 6; truck.position.y += Math.abs(Math.sin(t * 2)) * 4; }
    }
    load.visible = c.where !== 'home';
    const rail = work?.train && sampleIronLine(work.train.path, Math.max(0, work.train.metres - 18));
    const yaw = rail?.heading ?? (c.target === 'filter' && c.where === 'returning' ? home.flatbed.yaw : 0);
    const from = work?.recoveryPosition ?? home.flatbed;
    const loadAt = c.where === 'depot' ? COLLECTION_DEPOT : c.where === 'returning' ?
      c.target === 'mule' ? rail ?? MULE_HALT.position : {x: from.x - Math.sin(yaw) * 2, z: from.z - Math.cos(yaw) * 2} :
      {x: work?.truck?.position.x ?? point.x, z: (work?.truck?.position.z ?? point.z) - 8};
    if (load.visible) { place(load, loadAt, shift, c.target === 'filter' && c.where === 'returning' ? 1.5 : 0); load.rotation.y = yaw; }
    if (engine) { engine.visible = c.target === 'mule' && c.where === 'depot'; place(engine, {...COLLECTION_DEPOT, z: COLLECTION_DEPOT.z + 14}, shift); }
    if (filterLoad) filterLoad.visible = c.target === 'filter';
    if (wagons) wagons.visible = c.target === 'mule';
    ladder.visible = truck.visible && work.comedy?.kind === 'rear';
    if (ladder.visible) place(ladder, {x: work.truck.position.x + 1.8, z: work.truck.position.z + 1}, shift);
    const rows = work && (work.departed ?? 0) < 12 ? [...work.clerks, ...(ladder.visible ? [{id: 'collection-driver', position: {
      x: work.truck.position.x + 1.8, z: work.truck.position.z + 1}, down: 0, yaw: 0, ladder: Math.max(0, 3 - (work.comedy.seconds ?? 0) * .7)}] : [])] : [];
    const key = rows.map(r => r.id).join('/');
    const placements = rows.map((r, n) => ({id: r.id, figure: n % 2 ? 'walker-2' : 'walker-3',
      position: {...(r.flightFrom && r.down > 0 ? {x: r.flightFrom.x + (r.position.x - r.flightFrom.x) * (3 - r.down) / 3,
        z: r.flightFrom.z + (r.position.z - r.flightFrom.z) * (3 - r.down) / 3} : r.position), y: ground(r.position.x, r.position.z, shift) + (r.ladder ?? 0) +
        (r.down > 0 && r.launch ? Math.sin((3 - r.down) / 3 * Math.PI) * r.launch : 0)},
      yaw: r.yaw, action: r.down > 0 ? 'sit' : 'walk'}));
    if (key !== castKey) { castKey = key; cast = createStoryPeople(placements.map(r => ({...r, action: 'stand'}))); }
    placements.forEach((r, n) => Object.assign(cast[n], {position: r.position, yaw: r.yaw, action: r.action, distance: rows[n].travel ?? 0}));
    people.update({open: view.open, storyPeople: cast}, here, seconds, shift);
    clerkProps.forEach((g, n) => { const row = placements[n]; g.visible = !!row; if (row) {
      g.position.set(row.position.x, row.position.y, row.position.z); g.rotation.set(0, row.yaw, rows[n].down > 0 ? 1.3 : 0);
      const person = people.group.getObjectByName('story-person-' + row.id); if (person) person.rotation.z = rows[n].down > 0 ? 1.3 : 0;
    }});
    formDraws.forEach((mesh, n) => {
      const at = work?.forms?.[n]; mesh.visible = !!at;
      if (!at) return;
      const t = at.flying ? Math.min(3, work.comedy?.seconds ?? 0) : 3;
      const drift = at.flying ? t : 0;
      const lift = .04 + Math.sin(t / 3 * Math.PI) * 3 + (1 - t / 3) * 1.4;
      place(mesh, {x: at.x + (n % 3 - 1) * drift * 3, z: at.z + drift * 2}, shift, lift);
      mesh.rotation.set(-Math.PI / 2 + (t < 3 ? t * 7 : 0), 0, n * 1.7 + (t < 3 ? t * 5 : 0));
    });
    if (work?.jet) {
      const jet = work.jet, from = {...jet, y: ground(jet.x, jet.z, shift) + 1.2}, to = {...jet.to, y: ground(jet.to.x, jet.to.z, shift) + .8};
      stream.draw(group, from, to, seconds);
    } else stream.rest(seconds);
  }, dispose() {
    retired = true; people.dispose(); stream.dispose(); shapes.forEach(g => g.dispose());
    textures.forEach(t => t.dispose()); steel.dispose(); wood.dispose(); paper.dispose(); group.removeFromParent();
  }};
}
