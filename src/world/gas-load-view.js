import * as THREE from 'three';
import {shadePhotographedBody} from '../photographed-body.js';
import {standingMoss} from './brand-auntie.js';
import {GAS_LOAD_RULE} from './jobs/gas-load-rule.js';
import {scrapNoise} from './scrap-look.js';

// NIGHTS-THINGS: ash lying over the first open hole in Bess's tank on Day 3's bridge. While ash falls on her and she has
// holes, a grey crust with a ragged edge lies over the first hole from the moment the men on the girders' sack bursts on
// her tank (src/world/girder-men-look.js), and that hole's spray stops. When the ash stops it lies a second longer, then
// crumbles away in 0.9 s.
const CRUST = Object.freeze({build: .35, lies: 1, crumbles: .9, flakes: 7});

// A crust about 0.6 m by 0.5 m, standing a little proud of the hole and lumpy, its edge torn by the noise and its pieces
// breaking away from the edge inward as it crumbles. It faces out from the tank like the hole.
function createHoleCrust() {
  const geometry = new THREE.PlaneGeometry(.62, .5, 12, 10), place = geometry.attributes.position;
  const grit = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i), y = place.getY(i), middle = Math.max(0, 1 - Math.hypot(x / .31, y / .25));
    place.setZ(i, .008 + middle * (.022 + .018 * grit(x, y)));
  }
  geometry.rotateY(Math.PI / 2);
  geometry.computeVertexNormals();
  const cover = {value: 0}, crumble = {value: 0};
  const material = new THREE.MeshStandardMaterial({color: 0x908a80, roughness: 1, metalness: 0});
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {uNoise: {value: scrapNoise()}, uCover: cover, uCrumble: crumble});
    shader.vertexShader = 'varying vec2 vCrustUv;\n' + shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvCrustUv = uv;');
    shader.fragmentShader = 'uniform sampler2D uNoise;uniform float uCover,uCrumble;varying vec2 vCrustUv;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float r = length((vCrustUv - .5) * vec2(2.0, 2.0));
        float blot = texture2D(uNoise, vCrustUv * .9 + .13).r, grain = texture2D(uNoise, vCrustUv * 3.1 + .41).g;
        float piece = texture2D(uNoise, vCrustUv * 2.3 + .7).b;
        // A ragged edge: the crust's reach is pushed in and out by the noise; it spreads from the middle as it settles.
        if (r + (blot - .5) * .62 + (grain - .5) * .22 > .9 * uCover) discard;
        // Crumbling: pieces break away from the edge inward.
        if (uCrumble > 0.0 && piece * .62 + (1.0 - r) * .38 < uCrumble) discard;
        diffuseColor.rgb *= mix(.6, 1.12, grain);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .12, .11), smoothstep(.9, .97, grain));`);
  };
  material.customProgramCacheKey = () => 'tank-hole-crust-v1';
  const crust = new THREE.Mesh(geometry, material);
  crust.name = 'Ash crust on a tank hole'; crust.position.x = .012; crust.receiveShadow = true; crust.visible = false;
  // Flakes that drop from it as it crumbles.
  const flakeShape = new THREE.DodecahedronGeometry(.028), flakeColour = new THREE.MeshStandardMaterial({color: 0x7f7a71, roughness: 1, flatShading: true});
  const flakes = Array.from({length: CRUST.flakes}, (_, index) => {
    const flake = new THREE.Mesh(flakeShape, flakeColour);
    flake.name = 'Ash crust flake'; flake.visible = false;
    flake.userData.from = {y: (grit(index, 3) - .5) * .36, z: (grit(index, 7) - .5) * .48};
    crust.add(flake);
    return flake;
  });
  return {crust, cover, crumble, place(build, crumbling) {
    crust.visible = build > 0 && crumbling < 1;
    cover.value = build; crumble.value = crumbling;
    flakes.forEach((flake, index) => {
      const age = crumbling * CRUST.crumbles - index * .06;
      flake.visible = crust.visible && crumbling > 0 && age > 0;
      if (!flake.visible) return;
      const {y, z} = flake.userData.from;
      flake.position.set(.03 + age * .35, y - 4.9 * age * age, z);
      flake.rotation.set(age * 7 + index, age * 5, 0);
      flake.scale.setScalar(Math.max(.05, 1 - age / CRUST.crumbles));
    });
  }};
}

// Plain meeting drawing for Claude to redraw. It reads job state only.
export function createGasLoadView() {
  const group = new THREE.Group();
  group.name = 'Slow Ride meeting';
  // Moss stands at the meeting on his own body (PEOPLE-REBUILD-NIGHT-2), once the scene has loaded it (`install`), and
  // turns to the player. Climbing into Bess waits for the Everburn story's rebuild: the card says why.
  const moss = new THREE.Group();
  moss.name = 'Moss beside Big Bess';
  group.add(moss);
  let mossCopy = null;
  const ring = new THREE.Mesh(new THREE.RingGeometry(GAS_LOAD_RULE.meetingRadiusMetres - .15,
    GAS_LOAD_RULE.meetingRadiusMetres, 48), new THREE.MeshBasicMaterial({color: 0xe4c58a, side: THREE.DoubleSide}));
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  const hose = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0x211e19}));
  hose.name = 'Plane wing gas hose';
  group.add(hose);
  const leaks = new THREE.Group();
  leaks.name = 'Tank holes and spray';
  group.add(leaks);
  const holes = Array.from({length:GAS_LOAD_RULE.maxHoles}, (_, index) => {
    const mark = new THREE.Group();
    mark.position.set(1.42, 2, (index - 1) * 1.1);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.12, 8), new THREE.MeshBasicMaterial({color:0x171714, side:THREE.DoubleSide}));
    hole.rotation.y = Math.PI / 2;
    mark.add(hole);
    const spray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(.9, -.7, .12)]),
      new THREE.LineBasicMaterial({color:0xd4d2b2}));
    mark.add(spray);
    mark.userData.spray = spray;
    leaks.add(mark);
    return mark;
  });
  const holeCrust = createHoleCrust();
  holes[0].add(holeCrust.crust);
  // The crust's own memory, in the road's clock (`roadSeconds`): when the ash last lay on the hole.
  let crustLaidAt = null, crustLastLaid = null;
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(5, 2), new THREE.MeshBasicMaterial({
    color:0xffe7a0, transparent:true, opacity:.85, side:THREE.DoubleSide, depthWrite:false}));
  flash.name = 'Tank gas flash';
  flash.rotation.y = Math.PI / 2;
  flash.position.set(1.5, 2, 0);
  leaks.add(flash);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4, 12),
    new THREE.MeshStandardMaterial({color:0x544c3a, roughness:.9}));
  tank.name = 'Forge gas tank';
  group.add(tank);
  const arrivalHose = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color:0x211e19}));
  arrivalHose.name = 'Forge tank hose';
  group.add(arrivalHose);
  let placed = null;
  // The ash over the first hole. `ashLands` is how long after the rules counted the sack it bursts on her tank.
  function placeCrust(state, ashLands) {
    const now = state.roadSeconds, sackAt = state.sack?.seconds;
    if (!Number.isFinite(now) || !(state.holes > 0) || crustLastLaid != null && now < crustLastLaid) crustLaidAt = crustLastLaid = null;
    const laid = Number.isFinite(now) && state.ashFalling === true && state.holes > 0 && Number.isFinite(sackAt) &&
      now - sackAt >= (ashLands ?? 0);
    if (laid) { crustLaidAt ??= sackAt + (ashLands ?? 0); crustLastLaid = now; }
    let build = 0, crumbling = 0;
    if (laid) build = Math.min(1, (now - crustLaidAt) / CRUST.build);
    else if (crustLastLaid != null) {
      const after = now - crustLastLaid;
      build = 1;
      crumbling = Math.max(0, (after - CRUST.lies) / CRUST.crumbles);
      if (crumbling >= 1) crustLaidAt = crustLastLaid = null;
    }
    holeCrust.place(build, crumbling);
    holes[0].userData.spray.visible = !(build > 0 && crumbling < .5);
  }
  // `ashLands`: how long after the rules counted a sack it bursts on her tank (src/world/girder-men-look.js). `rig`: Big
  // Bess's drawn rig. Where the rig stands at her place, the holes go with it, so on the Girder Bridge they stay on her
  // tank on the deck and are not drawn down on the gorge's floor 8 m below; elsewhere they stand on the drawn ground.
  return {group, install(body) {
    if (mossCopy) return;
    mossCopy = standingMoss(body);
    if (!mossCopy) return;
    shadePhotographedBody(mossCopy);
    moss.add(mossCopy);
  }, update(worldJob, groundAt, {ashLands = null, rig = null, viewer = null} = {}) {
    const step = worldJob?.job?.steps?.[worldJob.job.stepIndex];
    group.visible = Boolean(step?.gasLoad);
    if (!group.visible) return;
    const state = worldJob.job.stepState;
    const meeting = !state.gasLoaded;
    moss.visible = ring.visible = hose.visible = meeting;
    const bess = worldJob.actors?.find(actor => actor.id === step.actorId);
    leaks.visible = !!bess?.position;
    if (leaks.visible) {
      const drawn = rig?.visible && Math.hypot(rig.position.x - bess.position.x, rig.position.z - bess.position.z) < .01;
      if (drawn) { leaks.position.copy(rig.position); leaks.rotation.y = rig.rotation.y; }
      else {
        leaks.position.set(bess.position.x, groundAt(bess.position.x, bess.position.z), bess.position.z);
        leaks.rotation.y = bess.heading ?? 0;
      }
      flash.visible = state.flashVisible > 0;
      holes.forEach((hole, index) => {hole.visible = index < (state.holes ?? 0);});
      placeCrust(state, ashLands);
    }
    const destination = step.gasTank?.position;
    tank.visible = !!destination;
    arrivalHose.visible = !!destination && worldJob.forgeGasShare != null && !!bess;
    if (destination) tank.position.set(destination.x, groundAt(destination.x, destination.z) + 2, destination.z);
    if (arrivalHose.visible) {
      const from = bess.position;
      arrivalHose.geometry.setFromPoints([new THREE.Vector3(from.x, groundAt(from.x, from.z) + 2, from.z),
        new THREE.Vector3((from.x + destination.x) / 2, groundAt(from.x, from.z) + .15, (from.z + destination.z) / 2),
        new THREE.Vector3(destination.x, groundAt(destination.x, destination.z) + 1, destination.z)]);
    }
    if (!meeting) return;
    const at = step.meeting.position;
    moss.position.set(at.x, groundAt(at.x, at.z), at.z);
    // He faces the player, or his truck while the player is away.
    const facing = viewer && Number.isFinite(viewer.x) ? viewer : step.path[0].position;
    moss.rotation.y = Math.atan2(facing.x - at.x, facing.z - at.z);
    ring.position.set(at.x, groundAt(at.x, at.z) + .08, at.z);
    // Lower the hose to the ground when Moss starts speaking.
    const key = `${step.path[0].position.x}:${step.path[0].position.z}:${!!worldJob.job.stepState.gasMeeting}`;
    if (key !== placed) {
      placed = key;
      const from = step.hoseFrom.position, to = step.path[0].position;
      const lift = worldJob.job.stepState.gasMeeting ? .08 : 2.5;
      hose.geometry.setFromPoints([new THREE.Vector3(from.x, groundAt(from.x, from.z) + lift, from.z),
        new THREE.Vector3(to.x, groundAt(to.x, to.z) + lift, to.z)]);
    }
  }, dispose() {
    // His shapes and paints belong to the loaded body, which the scene lets go; only his copy's skeleton is his own.
    mossCopy?.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
    mossCopy?.removeFromParent();
    mossCopy = null;
    const geometries = new Set(), materials = new Set();
    group.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material ?? [])) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    group.clear();
  }};
}
