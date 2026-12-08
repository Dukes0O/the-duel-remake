// Old Smoke's furnace in a fight (EVERBURN-FURNACE-LOOK round 4): what a chasing driver must read from 30 m behind it. The door
// being stoked warms red and leaks orange smoke; the glowing door throws fire out past the body and lights the air round it; a
// broken door hangs off one hinge with fire and black smoke in the hole; each hit throws that door's two shields onto the road;
// the wreck sits low on a broken axle. Claude's drawing, shaped in code: no model files.
//
// Everything on the furnace is in its rig's own metres (+z the way it faces, +x its left, y up from the road), read from the
// photo-carved model (tools/blender/old-smoke-photo.py), so the drawing rides with the rig. The thrown shields leave the rig
// and lie in the metres of the scene's own group. The scene passes the fight as data (`update`), says when a door breaks
// (`hit`) and passes the clock (`animate`); nothing here reads the job or changes it.
import * as THREE from 'three';
import {ironKit, createFurnaceFlameMaterial} from './furnace-open-look.js';
import {createScrapWear, createSmokeMaterial, scrapNoise} from './scrap-look.js';

// The three fire doors in rig metres: the middle of each, how wide (along the body) and tall, the way it faces, and the hinge
// a broken door hangs from (the left and right doors from their front edge, the rear door from its edge on the furnace's left).
export const FURNACE_FIGHT = Object.freeze({
  doors: Object.freeze({
    left: Object.freeze({x: 2.04, y: 2.255, z: -1.0, wide: 1.76, tall: .93, out: Object.freeze({x: 1, z: 0}), hinge: Object.freeze({x: 2.06, z: -.1})}),
    right: Object.freeze({x: -2.04, y: 2.255, z: -1.0, wide: 1.76, tall: .93, out: Object.freeze({x: -1, z: 0}), hinge: Object.freeze({x: -2.06, z: -.1})}),
    rear: Object.freeze({x: 0, y: 2.23, z: -4.11, wide: 1.82, tall: .92, out: Object.freeze({x: 0, z: -1}), hinge: Object.freeze({x: .93, z: -4.13})}),
  }),
  // How far a broken door has swung out from shut, and how far its free end has dropped on the broken hinge, in radians.
  swing: Object.freeze({left: 1.25, right: 1.25, rear: 1.4}),
  droop: Object.freeze({left: .42, right: .42, rear: .5}),
  // The wreck on its broken axle: rolled down on its left and a little down at the nose, and sunk this far, in metres.
  lean: Object.freeze({roll: -.05, pitch: .022, sink: .08}),
  // The shields thrown off at a hit: metres a second out from the door, up, and a share of the furnace's own speed kept.
  throwOut: 4.6, throwUp: 4.2, keepSpeed: .35, gravity: 9.8,
  // A thrown shield comes off the furnace's side a dull cherry red and cools to dark iron over this many seconds.
  coolSec: 3,
});
const ORDER = ['left', 'right', 'rear'];
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// Burnt iron and rust a little lighter than the furnace's own photo, so that a hanging door reads as a door and not a hole.
const IRON = [0x4a3d33, 0x45392f, 0x53412f, 0x3e332a], RUST = [0x6a3a20, 0x784424, 0x5c3420];
const pick = (list, key) => list[Math.floor(hash(key, 3) * list.length) % list.length];

// A barred fire door as it hangs broken: hinged at the origin, reaching along -x, its face to +z. A heavy frame, four upright
// bars and two straps across (the photo's own door), a bent corner and the torn hinge strap.
function brokenDoorShape(kit, wide, tall, seed) {
  const half = tall / 2;
  kit.box(.1, tall, .09, pick(IRON, seed), kit.at(-.05, 0, 0), {bend: .015});
  kit.box(.1, tall, .09, pick(IRON, seed + 1), kit.at(-wide + .05, 0, 0), {bend: .02});
  kit.box(wide, .1, .09, pick(RUST, seed + 2), kit.at(-wide / 2, half - .05, 0), {bend: .02});
  kit.box(wide, .1, .09, pick(IRON, seed + 3), kit.at(-wide / 2, -half + .05, 0, 0, 0, .03), {bend: .03});
  for (let i = 1; i <= 4; i++) kit.box(.07, tall - .12, .06, pick(IRON, seed + 4 + i), kit.at(-wide * i / 5, 0, 0, 0, 0, (hash(seed, i) - .5) * .12), {bend: .02});
  for (const y of [-.17, .17]) kit.box(wide - .12, .07, .06, pick(RUST, seed + 9 + y), kit.at(-wide / 2, y, .02, 0, 0, (hash(seed, y) - .5) * .05), {bend: .025});
  // A thin liner plate behind the bars, buckled and scaled by the heat: the face a driver behind sees once it hangs open.
  kit.box(wide - .16, tall - .16, .02, 0x4a2e1e, kit.at(-wide / 2, 0, -.035, 0, 0, .02), {bend: .04});
  for (let i = 0; i < 5; i++) for (const y of [half - .05, -half + .05]) kit.rivet(kit.at(-.12 - i * (wide - .24) / 4, y, .05));
  kit.box(.22, .06, .03, 0x2a2622, kit.at(.06, half - .16, .03, 0, 0, -.5), {bend: 0});
}

// The firebox seen through a broken door: soot-black at the top, a bed of coals at the foot breathing red, and low tongues
// of flame. `uHeat` 1 is a door glowing behind it, about .3 a door that is only burning on: dull red, never the glowing door's
// orange.
function createHoleMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {uNoise: {value: scrapNoise()}, uTime: {value: 0}, uHeat: {value: .5}, uSeed: {value: 0}},
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
      uniform sampler2D uNoise;uniform float uTime;uniform float uHeat;uniform float uSeed;varying vec2 vUv;
      void main(){
        float a=texture2D(uNoise,vec2(vUv.x*.9+uSeed,vUv.y*.5-uTime*.35)).r,b=texture2D(uNoise,vec2(vUv.x*2.3-uSeed,vUv.y*1.1-uTime*.9)).b;
        float coals=smoothstep(.62,.0,vUv.y+(a-.5)*.35)*(.55+.6*b);
        float tongue=smoothstep(.55,.95,a*.7+b*.5-vUv.y*.55);
        float heat=uHeat*(coals+tongue*.55)*(.85+.15*sin(uTime*6.1+a*9.0));
        vec3 colour=mix(vec3(.015,.012,.010),vec3(.55,.07,.0),smoothstep(.05,.45,heat));
        colour=mix(colour,vec3(1.0,.42,.06),smoothstep(.4,.85,heat));
        colour=mix(colour,vec3(1.0,.78,.4),smoothstep(.85,1.2,heat));
        // The broken frame's edge stays dark iron.
        float edge=min(min(vUv.x,1.0-vUv.x)*7.0,min(vUv.y,1.0-vUv.y)*5.0);
        colour*=smoothstep(.0,.6,edge);
        gl_FragColor=vec4(colour,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
}

// Light hanging in the dusty air round a glowing door: a soft glow that faces the viewer and flickers with the fire.
function createHaloMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uStrength: {value: 1}},
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
        mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `
      uniform float uTime;uniform float uStrength;varying vec2 vUv;
      void main(){
        vec2 p=(vUv-.5)*2.0;p.y*=1.15;
        float d=length(p);
        float glow=pow(max(0.0,1.0-d),2.0)*(.82+.12*sin(uTime*9.7)*sin(uTime*5.3)+.06*sin(uTime*23.0))*uStrength;
        gl_FragColor=vec4(vec3(1.0,.4,.09)*glow*.75,glow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

// Sparks and burning flakes blown out of a door at the hit, falling as they cool and left behind by the moving furnace (`drift`,
// its speed in metres a second): placed from the time since the hit.
function createHitBurst(count = 56) {
  const positions = new Float32Array(count * 3), heat = new Float32Array(count), geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: `attribute float aHeat;varying float vHeat;
      void main(){vHeat=aHeat;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(120.0*(.4+.6*aHeat)/max(1.0,-mv.z),1.5,6.0);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vHeat;
      void main(){float d=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.4,1.0,d))*vHeat;
        vec3 colour=mix(vec3(.5,.06,.0),vec3(1.0,.55,.14),smoothstep(.1,.7,vHeat));
        gl_FragColor=vec4(colour*a*2.6,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'Sparks blown out at the hit';
  points.frustumCulled = false; points.visible = false;
  points.userData.place = (age, door, drift = 0) => {
    const {x, y, z, out} = door;
    for (let i = 0; i < count; i++) {
      const life = .7 + .8 * hash(i, 1), t = Math.min(1, age / life);
      const speed = 3 + 6 * hash(i, 2), along = (hash(i, 3) - .5) * 2.4, up = 1.5 + 4.5 * hash(i, 4);
      const reach = speed * age;
      positions[i * 3] = x + out.x * reach + out.z * along * age * 2;
      positions[i * 3 + 1] = y + (hash(i, 5) - .5) * .6 + up * age - 4.9 * age * age;
      positions[i * 3 + 2] = z + out.z * reach + out.x * along * age * 2 - Math.min(drift, 30) * .7 * age;
      heat[i] = Math.max(0, 1 - t) * (.6 + .4 * hash(i, 6));
    }
    geometry.attributes.position.needsUpdate = true; geometry.attributes.aHeat.needsUpdate = true;
  };
  return points;
}

// Smoke from one door: `count` puffs that rise from its top edge and stream back as the furnace moves.
function doorSmoke(group, material, door, count, name, seed) {
  const card = new THREE.PlaneGeometry(1, 1), puffs = [];
  for (let i = 0; i < count; i++) {
    const puff = new THREE.Mesh(card, material);
    puff.name = name; puff.renderOrder = 2; puff.userData.fade = 0; puff.visible = false;
    puff.onBeforeRender = () => { material.uniforms.uFade.value = puff.userData.fade; material.uniforms.uSeed.value = seed + i * .29; material.uniformsNeedUpdate = true; };
    group.add(puff); puffs.push(puff);
  }
  return {puffs, door, place(seconds, drift, strength, {rate = .32, rise = 5.5, size = 1.1, grow = 3.6, back = .55, reach = 1.1} = {}) {
    const {x, y, z, tall, out} = door;
    puffs.forEach((puff, i) => {
      const age = (seconds * rate + i / count + hash(seed, i) * .1) % 1;
      // Out of the door and up its face, then back along the body as the furnace drives on.
      puff.position.set(x + out.x * (.35 + reach * age) + Math.sin(seconds * .5 + i * 2.1) * .4 * age,
        y + tall / 2 + age * rise, z + out.z * (.35 + reach * age) - Math.min(drift, 30) * back * age);
      puff.scale.setScalar(size + grow * age);
      puff.userData.fade = strength * Math.min(1, age / .08) * Math.pow(1 - age, 1.25);
      puff.visible = puff.userData.fade > .004;
    });
  }};
}

export function createFurnaceFightLook({heightAt = () => 0} = {}) {
  const rule = FURNACE_FIGHT;
  const group = new THREE.Group();
  group.name = "Old Smoke's furnace in a fight";
  const wear = createScrapWear({paint: .6, soot: [[0, .9, 0, 1.4]]});
  const iron = wear.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .84, metalness: .35}));
  const kit = ironKit();
  const flame = createFurnaceFlameMaterial(), standing = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), card = new THREE.PlaneGeometry(1, 1);
  const blackSmoke = createSmokeMaterial(0x1b1714), stokeSmoke = createSmokeMaterial(0x6b5444);
  const STOKE_GREY = new THREE.Color(0x5a4c42), STOKE_ORANGE = new THREE.Color(0xc8641c);

  const doors = Object.fromEntries(ORDER.map((name, index) => {
    const door = rule.doors[name], hole = createHoleMaterial();
    hole.uniforms.uSeed.value = index * .37;
    const parts = new THREE.Group();
    parts.name = `The broken ${name} door`; parts.visible = false;
    // The hole where the door was, just proud of the photo's own bars.
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(door.wide, door.tall), hole);
    mouth.name = 'Fire in the broken doorway';
    mouth.position.set(door.x + door.out.x * .01, door.y, door.z + door.out.z * .01);
    mouth.rotation.y = name === 'left' ? Math.PI / 2 : name === 'right' ? -Math.PI / 2 : Math.PI;
    parts.add(mouth);
    // The door itself, hanging off its hinge: swung out from shut and dropped at its free end.
    brokenDoorShape(kit, door.wide, door.tall, 10 + index * 20);
    const leaf = new THREE.Mesh(kit.build(), iron);
    leaf.name = 'Broken fire door';
    leaf.castShadow = leaf.receiveShadow = true;
    // The hinge that held is the top one: the door turns about it, and its free end drops.
    const hinge = new THREE.Group(), drop = new THREE.Group();
    hinge.position.set(door.hinge.x, door.y + door.tall / 2 - .06, door.hinge.z);
    leaf.position.y = -door.tall / 2 + .06;
    const side = name === 'left' ? 1 : name === 'right' ? -1 : 0;
    hinge.userData.shut = side ? -Math.PI / 2 : 0;
    hinge.userData.open = side ? -Math.PI / 2 - side * rule.swing[name] : -rule.swing[name];
    drop.rotation.z = rule.droop[name];
    drop.add(leaf); hinge.add(drop); parts.add(hinge);
    group.add(parts);
    const smoke = doorSmoke(group, blackSmoke, door, 6, `Smoke from the broken ${name} door`, 1.3 + index);
    // The glowing door's fire bursting out: tongues stepping out from the door, shorter as they go, so that from behind the
    // furnace the fire stands past its side.
    const tongues = [[.35, -.45, 1.25, 2.9], [.75, .35, 1.15, 2.6], [1.15, -.15, 1.0, 2.1], [1.55, .4, .8, 1.5], [1.9, -.3, .6, 1.0]].map(([reach, across, wide, tall], i) => {
      const tongue = new THREE.Mesh(standing, flame);
      tongue.name = `Fire bursting out of the ${name} door`;
      tongue.position.set(door.x + door.out.x * reach + door.out.z * across, door.y - door.tall / 2 - .1 - reach * .25, door.z + door.out.z * reach + door.out.x * across);
      tongue.scale.set(wide, tall, 1); tongue.userData.tall = tall; tongue.visible = false; tongue.renderOrder = 4;
      tongue.onBeforeRender = () => { flame.uniforms.uSeed.value = .7 + index * 1.3 + i * .53; flame.uniforms.uFoot.value = .3; flame.uniformsNeedUpdate = true; };
      group.add(tongue);
      return tongue;
    });
    const leak = doorSmoke(group, stokeSmoke, door, 4, `Smoke leaking from the stoked ${name} door`, 4.1 + index);
    return [name, {door, parts, hinge, leaf, hole, smoke, tongues, leak, broken: false, brokenAt: -Infinity}];
  }));

  const haloMaterial = createHaloMaterial();
  const halo = new THREE.Mesh(card, haloMaterial);
  halo.name = 'Firelight round the glowing door';
  halo.renderOrder = 3; halo.visible = false;
  group.add(halo);
  const burst = createHitBurst(96);
  group.add(burst);

  // The thrown shields, in the scene's own metres: one copy of each of the six, set apart from the furnace.
  const debris = new THREE.Group();
  debris.name = "Shields thrown off Old Smoke's furnace";
  const pieces = [], dustMaterial = createSmokeMaterial(0x8c7a62), copies = [dustMaterial];
  let state ={glowing: null, stoked: null, heat: 0, wreck: false, hidden: true}, hitDoor = null, hitAt = -Infinity, clock = 0;

  const look = {
    group, debris,
    // The six shields of the model, two a door (`{left: [a, b], right: [...], rear: [...]}`). Shields without a shape of their
    // own (a test's stand-ins) are not copied.
    takeShields(shields) {
      for (const door of ORDER) for (const [index, shield] of (shields[door] ?? []).entries()) {
        if (!shield?.isMesh || !shield.geometry || Array.isArray(shield.material)) continue;
        const geometry = shield.geometry.clone();
        geometry.computeBoundingBox();
        const middle = geometry.boundingBox.getCenter(new THREE.Vector3()), size = geometry.boundingBox.getSize(new THREE.Vector3());
        geometry.translate(-middle.x, -middle.y, -middle.z);
        // Its own copy of the photo's material, without the furnace's wear: that wear is laid out in the moving furnace's metres,
        // and would slide over a shield lying still on the road. The copy glows red-hot through the photo's own rust and soot
        // while it cools.
        const material = shield.material.clone();
        material.emissive = new THREE.Color(0xd8380c); material.emissiveMap = material.map ?? null; material.emissiveIntensity = 0;
        copies.push(material);
        const piece = new THREE.Mesh(geometry, material);
        piece.name = 'Shield thrown off the furnace';
        piece.castShadow = piece.receiveShadow = true;
        piece.visible = false;
        // Which way the shield is thin, so that it can come to rest on the road, and how wide it is across the way it lands.
        const thin = size.x < size.z ? 'x' : 'z', span = thin === 'z' ? size.x : size.y;
        // Dust kicked up where it lands.
        const dust = Array.from({length: 3}, (_, i) => {
          const puff = new THREE.Mesh(card, dustMaterial);
          puff.name = 'Dust where a shield landed'; puff.renderOrder = 2; puff.visible = false; puff.userData.fade = 0;
          puff.onBeforeRender = () => { dustMaterial.uniforms.uFade.value = puff.userData.fade; dustMaterial.uniforms.uSeed.value = index * .61 + i * .23; dustMaterial.uniformsNeedUpdate = true; };
          debris.add(puff);
          return puff;
        });
        piece.userData = {door, index: pieces.length, shield, middle, thin, span, dust, thrownAt: null, landed: null};
        debris.add(piece); pieces.push(piece);
      }
    },
    // The fight as the scene reads it: which door glows, which door is stoked and how hot it is (0 to 1), which doors are broken,
    // whether the furnace is the wreck, and whether none of this is drawn (its doors stand open on Night 5, or there is no fight).
    update({glowing = null, stoked = null, heat = 0, broken = [], wreck = false, hidden = false} = {}) {
      state = {glowing, stoked, heat: Math.max(0, Math.min(1, heat)), wreck, hidden};
      group.visible = !hidden;
      for (const name of ORDER) {
        const part = doors[name], isBroken = broken.includes(name);
        if (isBroken && !part.broken) part.brokenAt = clock;
        part.broken = isBroken;
        part.parts.visible = isBroken;
        for (const tongue of part.tongues) tongue.visible = glowing === name;
      }
      halo.visible = Boolean(glowing) && !hidden;
      group.rotation.set(wreck ? rule.lean.pitch : 0, 0, wreck ? rule.lean.roll : 0);
      group.position.y = wreck ? -rule.lean.sink : 0;
    },
    // A door broke just now: its two shields are thrown, from where they stood on the furnace (`rig`, moving at `speed` metres a
    // second along its heading), and sparks and smoke burst out of it.
    // `shields` false: the door's shields were already off (the battle's furnace comes out with its rear door hurt), and only
    // the sparks and smoke burst out.
    hit(name, rig, speed = 0, shields = true) {
      hitDoor = name; hitAt = clock; burst.visible = true;
      if (!rig || !shields) return;
      rig.updateWorldMatrix(true, true);
      const parent = debris.parent;
      if (parent) parent.updateWorldMatrix(true, false);
      const toLocal = parent ? parent.matrixWorld.clone().invert() : new THREE.Matrix4();
      const heading = rig.rotation.y, forward = {x: Math.sin(heading), z: Math.cos(heading)};
      const out = rule.doors[name].out, outX = out.x * Math.cos(heading) + out.z * Math.sin(heading), outZ = -out.x * Math.sin(heading) + out.z * Math.cos(heading);
      for (const piece of pieces) {
        const data = piece.userData;
        if (data.door !== name) continue;
        const matrix = toLocal.clone().multiply(data.shield.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(data.middle.x, data.middle.y, data.middle.z));
        matrix.decompose(piece.position, piece.quaternion, piece.scale);
        const k = data.index;
        data.from = piece.position.clone(); data.turn = piece.quaternion.clone();
        data.velocity = new THREE.Vector3(outX * rule.throwOut * (.8 + .4 * hash(k, 7)) + forward.x * speed * rule.keepSpeed,
          rule.throwUp * (.85 + .3 * hash(k, 8)), outZ * rule.throwOut * (.8 + .4 * hash(k, 7)) + forward.z * speed * rule.keepSpeed);
        data.spin = new THREE.Vector3(hash(k, 9) - .5, hash(k, 10) - .5, hash(k, 11) - .5).normalize().multiplyScalar(7 + 5 * hash(k, 12));
        data.thrownAt = clock; data.landed = null; piece.visible = true;
      }
    },
    // A new fight, or the furnace drawn whole again: the thrown shields are taken off the road.
    clear() {
      for (const piece of pieces) {
        piece.visible = false; piece.userData.thrownAt = null; piece.userData.landed = null;
        for (const puff of piece.userData.dust) puff.visible = false;
      }
      hitDoor = null; burst.visible = false;
    },
    animate(seconds, drift = 0) {
      clock = seconds;
      for (const material of [flame, haloMaterial]) material.uniforms.uTime.value = seconds;
      for (const name of ORDER) {
        const part = doors[name];
        part.hole.uniforms.uTime.value = seconds;
        part.hole.uniforms.uHeat.value = state.glowing === name ? 1 : state.stoked === name ? .3 + .5 * state.heat : state.wreck ? .2 : .3;
        if (part.parts.visible) {
          // The door swings on its last hinge with the furnace's running.
          const sway = .07 * Math.sin(seconds * 2.3 + ORDER.indexOf(name) * 1.7) + .03 * Math.sin(seconds * 5.1);
          part.hinge.rotation.y = part.hinge.userData.open + (name === 'rear' ? sway : (name === 'left' ? -sway : sway));
        }
        // Black smoke pours out of a broken door: heavy for the first seconds after the hit, then steady; thinner on the wreck.
        const since = seconds - part.brokenAt, gust = part.broken ? 1 + 1.4 * Math.max(0, 1 - since / 4) : 0;
        part.smoke.place(seconds, drift, part.broken && !state.hidden ? (state.wreck ? .45 : .6) * gust : 0);
        // The stoked door leaks orange smoke as it warms, out past its side of the body, so that a driver behind sees which
        // side is coming.
        const leaking = state.stoked === name && !state.hidden ? state.heat : 0;
        part.leak.place(seconds, drift, .8 * leaking, {rate: .45, rise: 3.2, size: 1, grow: 3, back: .45, reach: 2.4});
        for (const [i, tongue] of part.tongues.entries()) if (tongue.visible) tongue.scale.y = tongue.userData.tall * (.78 + .32 * Math.abs(Math.sin(seconds * (4.4 + i * .9) + i * 2.1)));
      }
      stokeSmoke.color.copy(STOKE_GREY).lerp(STOKE_ORANGE, state.heat);
      if (halo.visible) {
        const door = rule.doors[state.glowing];
        halo.position.set(door.x + door.out.x * 1.3, door.y + .5, door.z + door.out.z * 1.3);
        halo.scale.set(6.4, 5.4, 1);
      }
      const hitAge = seconds - hitAt;
      burst.visible = Boolean(hitDoor) && hitAge >= 0 && hitAge < 1.6 && !state.hidden;
      if (burst.visible) burst.userData.place(hitAge, rule.doors[hitDoor], drift);
      for (const piece of pieces) {
        const data = piece.userData;
        if (data.thrownAt === null) continue;
        const age = Math.max(0, seconds - data.thrownAt);
        if (!data.landed) {
          const v = data.velocity;
          piece.position.set(data.from.x + v.x * age, data.from.y + v.y * age - rule.gravity * age * age / 2, data.from.z + v.z * age);
          piece.quaternion.copy(data.turn).premultiply(new THREE.Quaternion().setFromAxisAngle(data.spin.clone().normalize(), data.spin.length() * age));
          const ground = heightAt(piece.position.x, piece.position.z);
          if (age > .15 && piece.position.y < ground + .25) {
            // It lands on the road, turned however it came down, propped up on its bent edge, and stays there as the furnace
            // drives on: lying flat, it would be edge on to a driver's eye at 30 m.
            const k = data.index, yaw = Math.atan2(v.x, v.z) + (hash(k, 13) - .5) * 1.6, tilt = (.28 + .22 * hash(k, 14)) * (hash(k, 15) > .5 ? 1 : -1);
            const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(data.thin === 'z' ? -Math.PI / 2 : 0, yaw, data.thin === 'x' ? Math.PI / 2 : 0, 'YXZ'));
            flat.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), tilt));
            data.landed = {at: seconds, x: piece.position.x + v.x * .12, z: piece.position.z + v.z * .12, turn: flat, from: piece.quaternion.clone(),
              lift: .5 * data.span * Math.abs(Math.sin(tilt)) + .04};
          }
        }
        piece.material.emissiveIntensity = .7 * Math.pow(Math.max(0, 1 - age / rule.coolSec), 1.6);
        if (data.landed) {
          const settle = Math.min(1, (seconds - data.landed.at) / .25);
          const ground = heightAt(data.landed.x, data.landed.z);
          piece.position.set(data.landed.x, ground + data.landed.lift + .25 * (1 - settle) * Math.abs(Math.sin(settle * Math.PI)), data.landed.z);
          piece.quaternion.copy(data.landed.from).slerp(data.landed.turn, settle);
          // The dust it kicks up rises, spreads and settles over a second and a half.
          const since = seconds - data.landed.at;
          data.dust.forEach((puff, i) => {
            const t = since / 1.6;
            puff.visible = t < 1 && !state.hidden;
            if (!puff.visible) return;
            const angle = data.index * 2.1 + i * 2.4;
            puff.position.set(data.landed.x + Math.sin(angle) * (.3 + 1.1 * t), ground + .3 + .9 * t + i * .15, data.landed.z + Math.cos(angle) * (.3 + 1.1 * t));
            puff.scale.setScalar(.8 + 2.4 * t);
            puff.userData.fade = .5 * Math.min(1, since / .06) * Math.pow(1 - t, 1.5);
          });
        }
      }
    },
    // Call after the rig moves, so the wear's soot and rust stay on the iron.
    follow(rig) { wear.follow(rig); },
    dispose() {
      const geometries = new Set(), materials = new Set();
      for (const root of [group, debris]) root.traverse(node => {
        if (node.geometry) geometries.add(node.geometry);
        if (root === group) for (const material of [].concat(node.material || [])) materials.add(material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of [...materials, ...copies]) material.dispose();
      group.removeFromParent(); debris.removeFromParent();
    },
  };
  look.update(state);
  return look;
}

// Fire behind the bars of a glowing or stoked door: the door's light moves like coals and flame instead of glowing flat. It works
// on the model's own door lights (their emissive colour and strength stay the scene's to set) by changing how they draw.
export function createDoorFire() {
  const uniforms = {uDoorNoise: {value: scrapNoise()}, uDoorTime: {value: 0}};
  return {
    uniforms,
    apply(material) {
      if (!material?.isMeshStandardMaterial || material.userData.doorFire) return material;
      material.userData.doorFire = true;
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vDoorPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDoorPos=position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uDoorNoise;uniform float uDoorTime;varying vec3 vDoorPos;')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            {
              vec2 doorP=vec2(vDoorPos.x+vDoorPos.y*.0+vDoorPos.z,vDoorPos.y)*2.2;
              float a=texture2D(uDoorNoise,doorP*.5+vec2(.0,-uDoorTime*.5)).r,b=texture2D(uDoorNoise,doorP*1.3+vec2(.31,-uDoorTime*1.3)).b;
              float lick=a*.65+b*.5;
              // How hot the door's light is: the stoked door's dull warmth (about .15) up to the glowing door (2.8).
              float level=max(max(totalEmissiveRadiance.r,totalEmissiveRadiance.g),totalEmissiveRadiance.b);
              float fill=smoothstep(.2,1.6,level);
              // A stoked door shows only coals catching here and there behind the bars; a glowing door is fire behind them all,
              // dark red where it is low and yellow where it licks up.
              float coals=smoothstep(.5,.95,lick)*(.7+.3*sin(uDoorTime*3.1+lick*11.0));
              totalEmissiveRadiance*=mix(.15+2.2*coals,.35+1.05*smoothstep(.25,.9,lick),fill);
              totalEmissiveRadiance+=vec3(.9,.45,.1)*smoothstep(.78,1.05,lick)*level*.35*fill;
            }`);
      };
      material.customProgramCacheKey = () => 'furnace-door-fire-2';
      material.needsUpdate = true;
      return material;
    },
  };
}
