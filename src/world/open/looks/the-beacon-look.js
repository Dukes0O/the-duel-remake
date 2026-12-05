import * as THREE from 'three';
import {createHandcartView} from '../../handcart-view.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {distance} from '../site-rule.js';
import {beaconCart, beaconLampLit, beaconPlace, beaconTrialLit} from '../content/the-beacon-places.js';

export function createBeaconLook(parent) {
  const lamp = new THREE.Group();
  lamp.name = 'Bell Buoy shutter and lamp';
  const iron = new THREE.MeshStandardMaterial({color: 0x423b34, roughness: .87, metalness: .47});
  const glass = new THREE.MeshStandardMaterial({color: 0xaf8551, roughness: .28, transparent: true, opacity: .49});
  const warm = new THREE.MeshBasicMaterial({color: 0xffb66b, fog: false, toneMapped: false});
  const foot = new THREE.Mesh(new THREE.BoxGeometry(.53, .12, .37), iron);
  foot.name = 'Bell Buoy bracket';
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .34, 8), glass);
  housing.position.y = .23;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.22, .15, 8), iron);
  cap.position.y = .47;
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(.33, .34, .06), iron);
  shutter.position.set(0, .23, .13);
  shutter.name = 'Bell Buoy lamp shutter';
  const flame = new THREE.Mesh(new THREE.SphereGeometry(.10, 8, 6), warm);
  flame.position.y = .24;
  flame.scale.y = 1.6;
  flame.name = 'Bell Buoy lamp flame';
  const light = new THREE.PointLight(0xff9852, 17, 13);
  light.position.set(0, .25, .28);
  lamp.add(foot, housing, cap, shutter, flame, light);
  const supplies = new THREE.Group();
  supplies.name = 'Bell Buoy lantern and oil tin';
  const oil = new THREE.Mesh(new THREE.CylinderGeometry(.12, .13, .37, 8), iron);
  oil.position.set(.23, .19, 0);
  const spare = new THREE.Mesh(new THREE.BoxGeometry(.22, .34, .22), glass);
  spare.position.set(-.12, .17, 0);
  supplies.add(oil, spare);
  const cart = createHandcartView();
  cart.root.name = 'Bell Buoy crew handcart';
  const cartLamp = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), warm);
  cartLamp.position.set(-.23, .76, -.35);
  cart.root.add(cartLamp);
  parent.add(lamp, supplies, cart.root);
  return {
    update(open, shift, viewer) {
      const view = open?.parts.threads?.places;
      const world = view?.checkpointsEnabled && open.world;
      const bracket = world && beaconPlace(['bell-buoy','lamp-housing'], world);
      const mission = open?.parts.missions?.active;
      const record = world && world.open.threads['the-beacon'];
      const assembled = !!record && world.ledger.made.includes('the-beacon/lamp');
      lamp.visible = !!record && distance(viewer, bracket) < (assembled ? 1600 : 160);
      housing.visible = cap.visible = assembled;
      flame.visible = light.visible = lamp.visible && assembled && (beaconTrialLit(open) || beaconLampLit(world, view.partOfDay));
      shutter.visible = assembled && !flame.visible;
      const cargoSpot = !record?.end && ({
        'with-wick': ['the-beacon','galley'], lantern:['the-beacon','ladder'],
        'drive-the-glass':['the-beacon','landing'], 'by-hand':['bell-buoy','unload'],
      })[record?.beat];
      const cargo = cargoSpot && beaconPlace(cargoSpot, world);
      supplies.visible = !!cargo && !mission?.state.carrying && distance(viewer, cargo) < 100;
      if (supplies.visible)
        supplies.position.set(cargo.x + .8, (cargo.y ?? scablandsSurfaceHeightAt(cargo.x, cargo.z)) +
          (shift?.(cargo.x, cargo.z) ?? 0), cargo.z);
      if (lamp.visible) {
        lamp.position.set(bracket.x - .55, scablandsSurfaceHeightAt(bracket.x, bracket.z) +
          (shift?.(bracket.x, bracket.z) ?? 0) + 1.34, bracket.z);
      }
      const at = world && beaconCart(world, {...view, seconds:open.seconds, friendScenes:open.parts.threads.friends}, mission);
      cart.root.visible = !!at && distance(viewer, at) < 400;
      cartLamp.visible = view?.partOfDay === 'dark';
      if (cart.root.visible)
        cart.update({...at, y:scablandsSurfaceHeightAt(at.x, at.z), yaw:at.heading ?? 0,
          travel:mission?.thread === 'the-beacon' ? mission.state.walked ?? 0 : 0}, shift?.(at.x, at.z) ?? 0);
    },
    dispose() {
      lamp.traverse(node => { if (node.geometry) node.geometry.dispose(); });
      oil.geometry.dispose();
      spare.geometry.dispose();
      supplies.removeFromParent();
      cartLamp.geometry.dispose();
      for (const material of [iron, glass, warm]) material.dispose();
      cart.dispose();
      lamp.removeFromParent();
    },
  };
}
