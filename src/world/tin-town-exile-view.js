import * as THREE from 'three';
import {EXILE_BARRICADES, EXILE_CAMP, EXILE_PILES} from './tin-town-exile-places.js';
import {TIN_TOWN_GATE} from './tin-town-gate.js';

export function createTinTownExileView(gate, loadAsset, heightAt) {
  const group = new THREE.Group(), camp = new THREE.Group();
  group.name = 'Tin Town exile camp and scrap closures';
  camp.name = EXILE_CAMP.name;
  group.add(camp);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const palette = Object.fromEntries(Object.entries({
    iron: '#695950', rust: '#844e32', steel: '#575b58', cloth: '#737b62', blanket: '#8c5947',
    wood: '#76604c', stone: '#665b52',
  }).map(([key, color]) => [key, new THREE.MeshStandardMaterial({color, roughness: .91})]));
  palette.fire = new THREE.MeshStandardMaterial({color: '#f1af61', emissive: '#bf4d12', emissiveIntensity: 1.1});
  const box = (parent, color, x, y, z, w, h, d) => {
    const mesh = new THREE.Mesh(unit, palette[color]);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = color !== 'fire';
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const barricades = new THREE.Group();
  group.add(barricades);
  for (const panel of EXILE_BARRICADES) {
    const frame = new THREE.Group();
    frame.name = panel.id;
    frame.position.set(panel.x, panel.base, panel.z);
    frame.rotation.y = panel.heading;
    barricades.add(frame);
    const width = panel.halfX * 2, rows = Math.ceil(width / 1.4);
    for (let i = 0; i < rows; i++) {
      const color = ['iron', 'steel', 'rust'][i % 3], x = -panel.halfX + (i + .5) * width / rows;
      box(frame, color, x, panel.height / 2 - .13 * (i % 3), 0, width / rows + .07, panel.height, .62);
    }
    for (const y of [.7, 2.2]) box(frame, 'iron', 0, y, -.39, width, .15, .26);
  }

  const centre = place => heightAt(place.x, place.z);
  // The steel and timber piles are drawn only while amends are owed, like the camp.
  const piles = new THREE.Group();
  group.add(piles);
  for (const [material, pile] of Object.entries(EXILE_PILES)) {
    const at = pile.position, stack = new THREE.Group();
    stack.name = pile.name;
    stack.position.set(at.x + 7, heightAt(at.x + 7, at.z), at.z);
    piles.add(stack);
    if (material === 'steel') {
      for (let i = 0; i < 6; i++)
        box(stack, i % 2 ? 'steel' : 'rust', .14 * (i % 3), .29 + i * .13, 0, 3.4, .13, 2.1).rotation.y = .04 * i;
      for (let i = 0; i < 3; i++) box(stack, 'iron', -1.3 + i * 1.4, .14, 0, .19, .26, 2.5);
    } else {
      for (let i = 0; i < 18; i++)
        box(stack, 'wood', (i % 6 - 2.5) * .3, .17 + Math.floor(i / 6) * .29, .25 * (i % 3), .29, .27, 4.2);
      for (const z of [-1, 1]) box(stack, 'iron', 0, .88, z, 1.86, .045, .13);
    }
  }
  const {fire, tarp, crate, flatbed} = EXILE_CAMP;
  const y = centre(fire);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    box(camp, 'stone', fire.x + Math.cos(angle) * .59, y + .11, fire.z + Math.sin(angle) * .59, .33, .25, .29).rotation.y = angle;
  }
  for (let i = 0; i < 4; i++) box(camp, 'fire', fire.x + (i - 1.5) * .19, y + .18, fire.z, .25, .24 + i % 2 * .22, .24).rotation.z = .25 - i * .18;
  const light = new THREE.PointLight('#ef8538', 8, 9, 2);
  light.position.set(fire.x, y + .58, fire.z);
  camp.add(light);

  const tentY = centre(tarp);
  for (const side of [-1, 1]) {
    box(camp, 'cloth', tarp.x + side * .93, tentY + 1.48, tarp.z, 2.15, .075, 3.5).rotation.z = -side * .55;
    for (const z of [-1.53, 1.53]) box(camp, 'wood', tarp.x + side * 1.65, tentY + .56, tarp.z + z, .12, 1.12, .12);
  }
  box(camp, 'blanket', tarp.x, tentY + .13, tarp.z, .88, .24, 2);
  box(camp, 'cloth', tarp.x, tentY + .3, tarp.z - .76, .78, .19, .35);
  const crateY = centre(crate);
  box(camp, 'wood', crate.x, crateY + .35, crate.z, .84, .7, .69);
  for (const x of [-.25, .25]) box(camp, 'iron', crate.x + x, crateY + .35, crate.z, .08, .72, .72);
  let loan = null, disposed = false;
  if (loadAsset) Promise.resolve(loadAsset('/assets/models/wasteland/town/trucks-1.glb')).then(asset => {
    if (disposed) return;
    let truck;
    (asset.scene ?? asset).traverse(node => {
      if ((node.userData.name ?? node.name) === 'supply-truck') truck = node;
    });
    if (!truck) return;
    loan = truck.clone(true);
    loan.name = 'supply-truck';
    loan.position.set(0, 0, 0);
    loan.rotation.y = flatbed.heading;
    loan.traverse(node => {
      if ((node.userData.name ?? node.name) === 'supply-truck:load') node.visible = false;
      if (node.isMesh) node.castShadow = node.receiveShadow = true;
    });
    loan.updateMatrixWorld(true);
    const base = new THREE.Box3().setFromObject(loan).min.y;
    loan.position.set(flatbed.x, centre(flatbed) - base, flatbed.z);
    camp.add(loan);
  }).catch(() => {});

  const span = TIN_TOWN_GATE.opening / 2;
  const leaves = [-1, 1].map(side => {
    const hinge = new THREE.Group();
    hinge.position.x = side * span;
    const x = -side * span / 2;
    box(hinge, 'iron', x, 1.58, 0, span, 3.15, .32);
    for (let i = 0; i < 7; i++)
      box(hinge, i % 3 ? 'steel' : 'rust', -side * ((i + .5) * span / 7), 1.57, -.21, span / 7, 3.06, .23);
    for (const y of [.54, 2.55]) box(hinge, 'iron', x, y, -.38, span, .2, .25);
    gate.add(hinge);
    return hinge;
  });

  return {
    group,
    update(job) {
      const closed = job?.tinTownExile?.gateClosed === true;
      camp.visible = barricades.visible = piles.visible = closed;
      if (loan) loan.visible = !job?.tinTownExileLoanTaken;
      for (let i = 0; i < leaves.length; i++) {
        leaves[i].visible = !!job?.tinTownExile && (closed || job.definition.id === 'open-roam');
        leaves[i].rotation.y = (i ? 1 : -1) * (job?.tinTownGateProgress ?? 0) * Math.PI / 2;
      }
    },
    dispose() {
      disposed = true;
      for (const leaf of leaves) gate.remove(leaf);
      group.removeFromParent();
      unit.dispose();
      for (const material of Object.values(palette)) material.dispose();
    },
  };
}
