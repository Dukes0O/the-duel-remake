// The Sawpit borrows only natural pieces and surfaces from the Far Side kit.
// Poses, trades, road events and collisions belong to the rule. This view only draws them.
import * as THREE from 'three';
import {makeRng} from '../../../rng.js';
import {TIMBER, SAWPIT_LAYOUT, sawpitRiseAt} from '../content/home-timber.js';
import {timberRoadPoint, timberEventPoint, sawpitPeople} from '../home-timber-rule.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {createStoryPeople} from '../../jobs/story-people.js';
import {createStoryPeopleView} from '../../story-people-view.js';

export const SAWPIT_KIT = '/assets/models/wasteland/far-side/far-side.glb';

export function buildSawpit(asset, {heightAt = () => 0} = {}) {
  const source = asset.scene ?? asset, group = new THREE.Group(); group.name = 'The Sawpit';
  const ownedGeometry = [], ownedMaterials = [], ownedTextures = [], surfaces = new Map();
  source.traverse(node => { for (const material of [node.material].flat().filter(Boolean)) surfaces.set(material.name, material); });
  const surface = name => {
    if (!surfaces.has('far-side-' + name)) throw Error('Sawpit needs the Far Side surface ' + name);
    return surfaces.get('far-side-' + name);
  };
  const add = (name, geometry, material, x, y, z, yaw = 0) => {
    ownedGeometry.push(geometry);
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name;
    mesh.position.set(x, heightAt(x, z) + y, z); mesh.rotation.y = yaw;
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  const plank = (name, x, y, z, w, h, d, yaw = 0) => add(name, new THREE.BoxGeometry(w, h, d), surface('planks'), x, y, z, yaw);
  // Batch each primitive of each natural piece. The original mesh, UVs and bark/leaf maps stay intact.
  for (const kind of ['conifer-tall', 'conifer-small', 'grass-clump', 'wet-rock']) {
    const model = source.getObjectByName(kind);
    if (!model) throw Error('Sawpit needs the Far Side piece ' + kind);
    model.updateWorldMatrix(true, true);
    const inverse = model.matrixWorld.clone().invert(), rows = SAWPIT_LAYOUT.forest.filter(row => row.kind === kind);
    model.traverse(node => {
      if (!node.isMesh) return;
      const mesh = new THREE.InstancedMesh(node.geometry, node.material, rows.length);
      mesh.name = 'sawpit-' + kind + '-' + node.name; mesh.castShadow = mesh.receiveShadow = true;
      const local = inverse.clone().multiply(node.matrixWorld), pose = new THREE.Object3D(), matrix = new THREE.Matrix4();
      rows.forEach((row, n) => {
        pose.position.set(row.x, heightAt(row.x, row.z)+sawpitRiseAt(row.x,row.z), row.z); pose.rotation.y = row.yaw; pose.scale.setScalar(row.scale); pose.updateMatrix();
        mesh.setMatrixAt(n, matrix.multiplyMatrices(pose.matrix, local));
      });
      mesh.instanceMatrix.needsUpdate = true; group.add(mesh);
    });
  }
  // The ground follows the same height sampler as the truck, with a worn clearing and a narrow entrance.
  const floor = new THREE.PlaneGeometry(360, 360, 120, 120).rotateX(-Math.PI / 2);
  const p = floor.attributes.position, colours = [];
  for (let n = 0; n < p.count; n++) {
    const x = p.getX(n), z = p.getZ(n), worn = Math.hypot(x, z) < 17 || z > 0 && Math.abs(x) < 4;
    p.setY(n, heightAt(x, z) + sawpitRiseAt(x,z) + .035);
    colours.push(...(worn ? [.48, .36, .22] : [.50, .57, .40]));
  }
  floor.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); floor.computeVertexNormals();
  const earth = surface('grass').clone(); earth.vertexColors = true;
  if (earth.map) { earth.map = earth.map.clone(); earth.map.wrapS = earth.map.wrapT = THREE.RepeatWrapping; earth.map.repeat.set(45, 45); ownedTextures.push(earth.map); }
  ownedMaterials.push(earth); add('sawpit-forest-floor', floor, earth, 0, -heightAt(0, 0), 0);
  for (const side of [-1, 1]) for (const z of [-.42, .42]) plank('saw-bench-splayed-leg', -4 + side * 1.5, .45, z, .15, .9, .15, side * .08);
  for (let n = 0; n < 5; n++) plank('worn-saw-bench-board', -4, .93, -.5 + n * .24, 4.3, .12, .22, n * .002);
  plank('bench-low-brace', -4, .25, 0, 3.4, .13, .12);
  // A long hand saw, its teeth cut into the silhouette, rests across the bench.
  const saw = new THREE.Shape(); saw.moveTo(-.9, 0); saw.lineTo(.9, .04); saw.lineTo(.85, -.12);
  for (let n = 20; n >= 0; n--) { const x = -.9 + n * .0875; saw.lineTo(x, -.17); saw.lineTo(x - .035, -.10); }
  saw.closePath();
  const blade = add('toothed-crosscut-saw', new THREE.ShapeGeometry(saw), surface('iron'), -4, 1.02, 0, .23); blade.rotation.x = -Math.PI / 2;
  for (const side of [-1, 1]) plank('saw-wooden-grip', -4 + side * .92, 1.05, -side * .2, .13, .13, .35, .23);
  const rng = makeRng(9109);
  for (let row = 0; row < 3; row++) for (let n = 0; n < 5 - row; n++) {
    const radius = .23 + rng.float() * .06, length = 4.3 + rng.float() * .6;
    const log = new THREE.CylinderGeometry(radius * .88, radius, length, 11, 1);
    log.rotateZ(Math.PI / 2);
    add('stacked-bark-log', log, [surface('bark'), surface('timber'), surface('timber')],
      7 + (rng.float() - .5) * .3, .27 + row * .43, -7 + n * .5 + row * .25, (rng.float() - .5) * .045);
  }
  // A dented stove, chimney, latch and firebox. Smoke rises from its actual mouth.
  add('iron-stove', new THREE.CylinderGeometry(.38, .44, .95, 12), surface('old-iron'), -9, .65, -6);
  add('stove-door', new THREE.BoxGeometry(.45, .40, .10), surface('iron'), -9, .65, -5.58);
  add('stove-door-latch', new THREE.BoxGeometry(.22, .035, .04), surface('iron'), -8.83, .68, -5.50);
  for (const x of [-9.3, -8.7]) for (const z of [-6.3, -5.7]) add('stove-foot', new THREE.BoxGeometry(.07, .23, .07), surface('iron'), x, .12, z);
  add('stove-pipe', new THREE.CylinderGeometry(.10, .12, 2.3, 10), surface('iron'), -9, 2.1, -6);
  // Lumber ready to lift, on two old bearers beside Agnes.
  for (const z of [4, 7]) plank('timber-bearer', -7, .12, z, 2.1, .24, .25);
  for (let row = 0; row < 3; row++) for (let n = 0; n < 5; n++) plank('cut-timber', -7.8 + n * .36, .33 + row * .19, 5.5, .32, .17, 3.8, .008 * row);
  for (const x of [-3.7, 3.7]) {
    plank('sawpit-road-post', x, .8, 43, .16, 1.6, .16, .04);
    plank('sawpit-road-arrow', x, 1.25, 43, .6, .16, .05);
  }
  const smokeMaterial = new THREE.ShaderMaterial({transparent: true, depthWrite: false,
    uniforms: {opacity: {value: .22}},
    vertexShader: 'varying vec2 uvSmoke; void main(){uvSmoke=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 uvSmoke; uniform float opacity; void main(){float d=length(uvSmoke-.5)*2.;float a=pow(max(0.,1.-d),2.)*opacity;gl_FragColor=vec4(.36,.38,.36,a);}' });
  ownedMaterials.push(smokeMaterial);
  const smoke = new THREE.Group(); smoke.name = 'sawpit-stove-smoke'; group.add(smoke);
  const card = new THREE.PlaneGeometry(1, 1); ownedGeometry.push(card);
  for (let n = 0; n < 9; n++) smoke.add(new THREE.Mesh(card, smokeMaterial));
  group.userData.smoke = smoke;
  group.userData.dispose = () => {
    group.traverse(node => { if (node.isInstancedMesh) node.dispose(); });
    ownedGeometry.forEach(g => g.dispose()); ownedMaterials.forEach(m => m.dispose()); ownedTextures.forEach(t => t.dispose());
  };
  return group;
}

export function updateSawpit(group, seconds, here = null, heightAt = () => 0) {
  const smoke = group.userData.smoke;
  smoke.children.forEach((puff, n) => {
    const age = (seconds * .19 + n / smoke.children.length) % 1;
    puff.position.set(-9 + age * 1.7, heightAt(-9, -6) + 3.2 + age * 4, -6 + age * .5);
    puff.scale.setScalar(.5 + age * 2.5);
    if (here) puff.lookAt(here.x, here.y ?? 2, here.z);
  });
}

export function createHomeTimberLook(loadAsset) {
  const group = new THREE.Group(); group.name = 'home-timber'; group.visible = false;
  const people = createStoryPeopleView(loadAsset); group.add(people.group);
  const trader = new THREE.Group(); trader.name = 'stranded-trader-flatbed'; group.add(trader);
  const parked = new THREE.Group(); parked.name = 'apprentice-returned-flatbed'; group.add(parked);
  let parkedLoading = null;
  let traderLoading = null;
  let forest = null, loading = null, disposed = false, loadError = null;
  const boardMaterial = new THREE.MeshStandardMaterial({color: 0x71604a, roughness: .95});
  const postGeometry = new THREE.BoxGeometry(.14, 1.7, .14), arrowGeometry = new THREE.BoxGeometry(.65, .14, .05);
  const posts = new THREE.Group(); posts.name = 'timber-road-posts'; group.add(posts);
  for (let n = 0; n <= 30; n++) {
    const at = timberRoadPoint(n / 30), post = new THREE.Group();
    for (const [geometry, y] of [[postGeometry, .85], [arrowGeometry, 1.35]]) {
      const mesh = new THREE.Mesh(geometry, boardMaterial); mesh.position.y = y; mesh.castShadow = true; post.add(mesh);
    }
    post.position.set(at.x + 5, scablandsSurfaceHeightAt(at.x + 5, at.z), at.z); posts.add(post);
  }
  const fordGeometry = new THREE.PlaneGeometry(28, 9, 14, 5).rotateX(-Math.PI / 2);
  const fordMaterial = new THREE.MeshStandardMaterial({color: 0x4e5a53, roughness: .25, metalness: .15, transparent: true, opacity: .75});
  const ford = new THREE.Mesh(fordGeometry, fordMaterial); ford.name = 'washed-out-ford'; group.add(ford);
  const ropeGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const ropeMaterial = new THREE.LineBasicMaterial({color: 0x72614a});
  const rope = new THREE.Line(ropeGeometry, ropeMaterial); rope.name = 'trader-tow-rope'; group.add(rope);
  const cargo = new THREE.Group(); cargo.name = 'timber-cargo'; group.add(cargo);
  const cargoGeometry = new THREE.BoxGeometry(.39, .23, .48), lumberGeometry = new THREE.BoxGeometry(.11, .10, 2.5);
  const strapMaterial = new THREE.MeshStandardMaterial({color: 0x302e24, roughness: .9});
  const cargoMaterial = new THREE.MeshStandardMaterial({color: 0x8a7655, roughness: .96});
  let cargoKey = '', castKey = '', peopleRows = [];
  function prepare() {
    if (!loading && loadAsset) loading = Promise.resolve(loadAsset(SAWPIT_KIT)).then(asset => {
      if (disposed) return;
      forest = buildSawpit(asset, {heightAt: (x, z) => scablandsSurfaceHeightAt(TIMBER.sawpit.x + x, TIMBER.sawpit.z + z)});
      forest.position.set(TIMBER.sawpit.x, 0, TIMBER.sawpit.z); group.add(forest);
    }).catch(error => { loadError = error; console.error('The Sawpit could not load its forest kit.', error); });
  }
  function drawCargo(rows, truck, shift) {
    const key = JSON.stringify(rows.map(row => row.kind));
    if (key !== cargoKey) {
      cargoKey = key; cargo.clear();
      rows.forEach((row, n) => {
        const x = (n % 5 - 2) * .41, z = -.2 - Math.floor(n % 30 / 5) * .5, y = 1.64 + Math.floor(n / 30) * .25;
        if (row.kind === 'timber') {
          for (let k = 0; k < 3; k++) { const mesh = new THREE.Mesh(lumberGeometry, cargoMaterial); mesh.position.set(x - .11 + k * .11, y + Math.floor(n % 30 / 5) * .1, -1.3); cargo.add(mesh); }
        } else { const mesh = new THREE.Mesh(cargoGeometry, cargoMaterial); mesh.position.set(x, y, z); cargo.add(mesh); }
      });
    }
    cargo.position.set(truck.x, scablandsSurfaceHeightAt(truck.x, truck.z) + (shift?.(truck.x, truck.z) ?? 0), truck.z); cargo.rotation.y = truck.yaw;
  }
  return {
    group,
    get ready() { return loading; },
    get error() { return loadError; },
    update(world, here, seconds, shift) {
      const home = world.open?.parts.home, run = home?.timberRun;
      if (run) posts.children.forEach((post, n) => {
        const at = timberRoadPoint(n / 30, run.homeAt);
        post.position.set(at.x + 5, scablandsSurfaceHeightAt(at.x + 5, at.z) + (shift?.(at.x + 5, at.z) ?? 0), at.z);
      });
      const record = world.open?.world.open.home, returned = record?.apprentice?.outcome.returned;
      group.visible = !!run || !!returned || !!home?.apprenticeLoad?.cargo.length;
      if (!group.visible) return;
      parked.visible = !!returned && !home.flatbedOuting;
      if (parked.visible) {
        if (!parkedLoading && loadAsset) parkedLoading = Promise.resolve(loadAsset('/assets/models/wasteland/town/trucks-1.glb')).then(asset => {
          if (disposed) return;
          let model; (asset.scene ?? asset).traverse(node => { if ((node.userData.name ?? node.name) === 'supply-truck') model = node; });
          if (!model) throw Error('Wren needs the existing flatbed model.');
          const copy = model.clone(true); copy.position.set(0, 0, 0); copy.rotation.y = Math.PI;
          copy.traverse(node => { if ((node.userData.name ?? node.name) === 'supply-truck:load') node.visible = false;
            if (node.isMesh) node.castShadow = node.receiveShadow = true; });
          copy.updateMatrixWorld(true); copy.position.y = -new THREE.Box3().setFromObject(copy).min.y; parked.add(copy);
        }).catch(error => { loadError = error; console.error('Wren\'s flatbed could not load.', error); });
        const truck = record.flatbed;
        parked.position.set(truck.x, scablandsSurfaceHeightAt(truck.x, truck.z) + (shift?.(truck.x, truck.z) ?? 0), truck.z);
        parked.rotation.y = truck.yaw;
      }
      if (!run) {
        posts.visible = ford.visible = trader.visible = rope.visible = false;
        if (forest) forest.visible = false;
        people.group.visible = false;
        drawCargo(returned ? Array.from({length: record.apprentice.outcome.bundles}, () => ({kind: 'timber'})) : home.apprenticeLoad.cargo, record.flatbed, shift);
        return;
      }
      people.group.visible = true;
      prepare();
      const atSawpit = run.atSawpit === true;
      posts.visible = !atSawpit;
      if (forest) {
        forest.visible = atSawpit;
        forest.position.y = shift?.(TIMBER.sawpit.x, TIMBER.sawpit.z) ?? 0;
        updateSawpit(forest, seconds, here ? {x: here.x - TIMBER.sawpit.x, y: here.y, z: here.z - TIMBER.sawpit.z} : null,
          (x, z) => scablandsSurfaceHeightAt(TIMBER.sawpit.x + x, TIMBER.sawpit.z + z));
      }
      const at = timberEventPoint(run), truck = world.open.world.open.home.flatbed;
      const cast = atSawpit ? sawpitPeople(world.peopleHarmOn ? world.open.world.open.peopleHarm : null, world.open.world.ledger?.night)
        .map(row => ({...row, position: {x: TIMBER.sawpit.x + row.x, z: TIMBER.sawpit.z + row.z}, action: 'stand'})) : [];
      // The two familiar crew figures sit in the cab while driving and stand by the truck at the Sawpit.
      if (!run.battle) for (const [n, row] of run.friends.entries()) {
        const side = n % 2 ? .7 : -.7, behind = 1 - Math.floor(n / 2);
        cast.push({...row, id: 'timber-friend/' + row.id, action: atSawpit ? 'stand' : 'sit', seat: 'handcart', yaw: truck.yaw,
          position: {x: truck.x + Math.cos(truck.yaw) * (atSawpit ? 3 + n : side), z: truck.z - Math.sin(truck.yaw) * (atSawpit ? 3 + n : side) + behind,
            y: scablandsSurfaceHeightAt(truck.x, truck.z) + (atSawpit ? 0 : .7)}});
      }
      const nextCastKey = cast.map(row => row.id + '/' + row.figure).join(',');
      const placed = cast.map(row => ({...row, position: {...row.position,
        y: row.position.y ?? scablandsSurfaceHeightAt(row.position.x, row.position.z)}}));
      // This view loads asynchronously when its array changes. Keep the cast stable between frames.
      if (nextCastKey !== castKey) { castKey = nextCastKey; peopleRows = createStoryPeople(placed); }
      placed.forEach((row, n) => Object.assign(peopleRows[n], {position: row.position, yaw: row.yaw ?? 0, action: row.action, seat: row.seat}));
      people.update({open: world.open, storyPeople: peopleRows}, here, seconds, shift);
      ford.visible = !atSawpit && run.event.kind === 'ford';
      if (ford.visible) {
        const p = fordGeometry.attributes.position;
        for (let n = 0; n < p.count; n++) p.setY(n, scablandsSurfaceHeightAt(at.x + p.getX(n), at.z + p.getZ(n)) + .06);
        p.needsUpdate = true; fordGeometry.computeVertexNormals(); ford.position.set(at.x, shift?.(at.x, at.z) ?? 0, at.z);
      }
      const tow = run.towing, traderAt = tow ? {x: truck.x - Math.sin(truck.yaw) * 9, z: truck.z - Math.cos(truck.yaw) * 9} : {x: at.x + 9, z: at.z};
      trader.visible = !atSawpit && run.event.kind === 'trader' && !run.event.resolved;
      if (trader.visible) {
        if (!traderLoading && loadAsset) traderLoading = Promise.resolve(loadAsset('/assets/models/wasteland/town/trucks-1.glb')).then(asset => {
          if (disposed) return;
          let model; (asset.scene ?? asset).traverse(node => { if ((node.userData.name ?? node.name) === 'supply-truck') model = node; });
          if (!model) throw Error('The trader needs the existing flatbed model.');
          const copy = model.clone(true); copy.position.set(0, 0, 0); copy.rotation.y = Math.PI;
          copy.traverse(node => { if ((node.userData.name ?? node.name) === 'supply-truck:load') node.visible = false;
            if (node.isMesh) node.castShadow = node.receiveShadow = true; });
          copy.updateMatrixWorld(true); copy.position.y = -new THREE.Box3().setFromObject(copy).min.y; trader.add(copy);
        }).catch(error => { loadError = error; console.error('The stranded trader could not load.', error); });
        trader.position.set(traderAt.x, scablandsSurfaceHeightAt(traderAt.x, traderAt.z) + (shift?.(traderAt.x, traderAt.z) ?? 0), traderAt.z);
        trader.rotation.y = tow ? truck.yaw : .25;
      }
      rope.visible = !!tow && !atSawpit;
      if (rope.visible) {
        const p = ropeGeometry.attributes.position;
        p.setXYZ(0, truck.x - Math.sin(truck.yaw) * 3.5, scablandsSurfaceHeightAt(truck.x, truck.z) + .6, truck.z - Math.cos(truck.yaw) * 3.5);
        p.setXYZ(1, traderAt.x + Math.sin(truck.yaw) * 3.5, scablandsSurfaceHeightAt(traderAt.x, traderAt.z) + .6, traderAt.z + Math.cos(truck.yaw) * 3.5); p.needsUpdate = true;
      }
      drawCargo(run.cargo, truck, shift);
    },
    dispose() {
      disposed = true; forest?.userData.dispose(); people.dispose();
      [postGeometry, arrowGeometry, fordGeometry, ropeGeometry, cargoGeometry, lumberGeometry].forEach(g => g.dispose());
      [boardMaterial, fordMaterial, ropeMaterial, strapMaterial, cargoMaterial].forEach(m => m.dispose()); group.clear();
    },
  };
}
