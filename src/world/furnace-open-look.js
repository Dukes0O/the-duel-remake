// Old Smoke's furnace on wheels, stopped on the road with its fire doors open (NIGHTS-THINGS; docs/story/five-cold-nights.md
// section 15, "After the fight: his fire"). Claude's drawing, shaped in code: no model files.
//
// The furnace's body is the photo-carved model of src/world/scablands-scene.js, whose rear fire door is a barred window. When the
// furnace stops for good its stoker lets down the step and swings both doors of the rear firebox wide: a heavy iron collar stands
// out from the rear face, its two riveted doors folded back against the body, and inside it the largest fire in the Wasteland, a
// bed of coal and flame that throws its light on the road behind. The step comes down from a footplate across the rear to the
// road, and its lower tread is where Old Smoke sits.
//
// Everything is in the furnace rig's own metres (+z the way the furnace faces, +x its left, y up from the road), so the drawing
// rides with the rig. The scene passes the state as data (`update`) and the clock (`animate`); nothing here reads the job.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createGroundGlowMaterial, createScrapWear, createSmokeMaterial, scrapNoise} from './scrap-look.js';

// Metres in the rig. The rear face of the carved body stands at z -4.06 behind the old barred door (its bars at -4.09).
export const FURNACE_OPEN = Object.freeze({
  face: -4.11,
  mouth: Object.freeze({y: 2.2, width: 1.5, height: 1.0, depth: .44, wall: .17}),
  leaf: Object.freeze({width: .86, height: 1.18, thick: .1}),
  // How far each door swings back, in radians, when fully open: flung wide, past square.
  swing: 2.2,
  footplate: Object.freeze({y: 1.06, depth: .62, half: 1.98}),
  // The step down to the road on the furnace's right. Its lower tread is the seat the chapter puts Old Smoke on
  // (src/world/jobs/night-5-last.js, `hisFire`: 1.1 m to the right of the middle and 5.65 m behind it). The game sits a
  // person with level thighs and feet on the road, so the hip lands at knee height: on his own body (PEOPLE-REBUILD-
  // LATER-NIGHTS) Old Smoke's hip stands 0.55 m over the road there, and the tread's top is at 0.45, a chair's height,
  // so he sits on it rather than in it. (At 0.53 it suited the clinker folk's longer legs.)
  step: Object.freeze({from: -1.82, to: -.38, treads: Object.freeze([{top: .45, z: -5.55, deep: .46}, {top: .8, z: -5.02, deep: .34}])}),
  seat: Object.freeze({side: -1.1, back: -5.65}),
  light: Object.freeze({colour: 0xff7a2e, intensity: 70, distance: 30, decay: 1.4}),
  glowMetres: 17,
});

const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const IRON = [0x2c2723, 0x292522, 0x312922, 0x241f1c], RUST = [0x4a2a19, 0x56301b, 0x3f2618], SOOT = 0x0b0a09, LINER = [0x171412, 0x1c1815];

// One merged mesh of bevelled, slightly bent iron pieces, each with its own colour, under the shared scrap wear (the watchtower
// of src/world/watchtower-look.js is built with it too).
export function ironKit() {
  const parts = [];
  const colourOf = hex => new THREE.Color(hex).convertSRGBToLinear();
  const add = (geometry, hex, matrix, {bend = .006, seed = parts.length} = {}) => {
    let piece = geometry.index ? geometry.toNonIndexed() : geometry;
    if (piece.attributes.uv) piece.deleteAttribute('uv');
    piece.applyMatrix4(matrix);
    const position = piece.attributes.position, colours = new Float32Array(position.count * 3), base = colourOf(hex);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      // Bent and battered: every corner is pushed a little off true, and the colour drifts across the piece.
      if (bend) position.setXYZ(i, x + (hash(x * 13 + seed, y * 7) - .5) * bend, y + (hash(y * 11 + seed, z * 5) - .5) * bend,
        z + (hash(z * 17 + seed, x * 3) - .5) * bend);
      const drift = .82 + .3 * hash(Math.round(x * 9) + seed, Math.round(y * 9) + Math.round(z * 9));
      colours[i * 3] = base.r * drift; colours[i * 3 + 1] = base.g * drift; colours[i * 3 + 2] = base.b * drift;
    }
    piece.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    piece.computeVertexNormals();
    parts.push(piece);
  };
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const box = (w, h, d, hex, matrix, options) => add(new RoundedBoxGeometry(w, h, d, 1, Math.min(.02, w * .3, h * .3, d * .3)), hex, matrix, options);
  const rivet = (matrix, hex = 0x2a2522) => add(new THREE.SphereGeometry(.026, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), hex, matrix, {bend: 0});
  const bar = (from, to, w, d, hex, options) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), along = b.clone().sub(a);
    const geometry = new RoundedBoxGeometry(w, along.length(), d, 1, Math.min(.015, w * .3, d * .3));
    const matrix = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()), new THREE.Vector3(1, 1, 1));
    add(geometry, hex, matrix, options);
  };
  const build = () => { const merged = mergeGeometries(parts, false); for (const part of parts) part.dispose(); parts.length = 0; return merged; };
  return {add, at, box, rivet, bar, build};
}

const pick = (list, key) => list[Math.floor(hash(key, 3) * list.length) % list.length];

// The collar round the firebox mouth, its flange on the rear face, the hinge knuckles and the ash lip.
function collarShape(kit) {
  const {face, mouth} = FURNACE_OPEN, {width, height, depth, wall, y} = mouth;
  const front = face - depth, mid = face - depth / 2;
  const outerW = width + wall * 2, outerH = height + wall * 2;
  // Flange plate riveted to the body, larger than the collar, its edge ragged with soot.
  const flange = [[-outerW / 2 - .1, outerW / 2 + .1, y + outerH / 2 + .05, y + outerH / 2 + .16], [-outerW / 2 - .1, outerW / 2 + .1, y - outerH / 2 - .16, y - outerH / 2 - .05]];
  for (const [left, right, low, high] of flange) kit.box(right - left, high - low, .035, pick(IRON, low), kit.at((left + right) / 2, (low + high) / 2, face - .018));
  for (const side of [-1, 1]) kit.box(.15, outerH + .32, .035, pick(IRON, side + 9), kit.at(side * (outerW / 2 + .025), y, face - .018));
  // Four walls of the collar, each a thick casting with a raised rim at the front.
  kit.box(outerW, wall, depth, pick(IRON, 1), kit.at(0, y + height / 2 + wall / 2, mid));
  kit.box(outerW + .06, wall * .9, depth + .08, pick(IRON, 2), kit.at(0, y - height / 2 - wall * .45, mid - .04));
  for (const side of [-1, 1]) kit.box(wall, height, depth, pick(IRON, side + 4), kit.at(side * (width / 2 + wall / 2), y, mid));
  kit.box(outerW + .05, .07, .07, pick(RUST, 1), kit.at(0, y + outerH / 2 - .02, front + .02));
  for (const side of [-1, 1]) kit.box(.07, outerH, .07, pick(RUST, side + 2), kit.at(side * (outerW / 2 - .02), y, front + .02));
  // The ash lip: a worn plate sloping out under the mouth, where the stoker rakes.
  kit.box(width + .1, .035, .34, pick(RUST, 7), kit.at(0, y - height / 2 - wall + .03, front - .14, 0, -.32));
  // Rivets round the flange and along the collar's front rim.
  for (let i = 0; i <= 12; i++) {
    const x = -outerW / 2 - .04 + (outerW + .08) * i / 12;
    kit.rivet(kit.at(x, y + outerH / 2 + .11, face - .04));
    kit.rivet(kit.at(x, y - outerH / 2 - .11, face - .04));
  }
  for (let i = 0; i <= 6; i++) for (const side of [-1, 1]) kit.rivet(kit.at(side * (outerW / 2 + .03), y - outerH / 2 + outerH * i / 6, face - .04));
  // Hinge knuckles: three on each jamb, a pin through them.
  for (const side of [-1, 1]) {
    const x = side * (outerW / 2 + .02);
    for (const k of [-1, 0, 1]) kit.add(new THREE.CylinderGeometry(.045, .045, .15, 8), pick(IRON, k + side * 3), kit.at(x, y + k * .38, front - .04));
    kit.bar([x, y - .62, front - .04], [x, y + .62, front - .04], .022, .022, 0x2a2622, {bend: 0});
  }
}

// One door leaf, hinged on its own z axis at the origin, reaching along -x: an outer face of riveted plate with a frame and
// a latch bar, and an inner face lined with a cracked liner plate black with soot.
function leafShape(kit, side) {
  const {width, height, thick} = FURNACE_OPEN.leaf, dir = -side;
  const mx = dir * width / 2;
  kit.box(width, height, thick, pick(IRON, 20 + side), kit.at(mx, 0, 0), {bend: .012});
  // Frame round the outer face (the face that looks out when the door is shut: -z here).
  kit.box(width, .08, .04, pick(RUST, 21 + side), kit.at(mx, height / 2 - .04, -thick / 2 - .02));
  kit.box(width, .08, .04, pick(RUST, 22 + side), kit.at(mx, -height / 2 + .04, -thick / 2 - .02));
  kit.box(.08, height, .04, pick(RUST, 23 + side), kit.at(dir * (width - .04), 0, -thick / 2 - .02));
  kit.box(.08, height, .04, pick(RUST, 24 + side), kit.at(dir * .04, 0, -thick / 2 - .02));
  // A cross strap and the latch: a heavy bar with a handle that the stoker knocks up with a poker.
  kit.box(width * .92, .1, .035, pick(IRON, 25 + side), kit.at(mx, .12, -thick / 2 - .04), {bend: .01});
  kit.bar([dir * (width - .02), -.05, -thick / 2 - .07], [dir * (width - .02), .32, -thick / 2 - .07], .035, .035, 0x2c2723);
  kit.box(.16, .035, .05, 0x2c2723, kit.at(dir * (width - .1), .32, -thick / 2 - .08));
  for (let i = 0; i < 6; i++) for (const row of [height / 2 - .04, -height / 2 + .04, .12]) kit.rivet(kit.at(dir * (.08 + i * (width - .16) / 5), row, -thick / 2 - .05));
  // The inner face is a casting: a rim and a grid of ribs that kept it from warping, burnt black, the ribs scaled to rust where
  // the fire licked them, and a cracked liner panel in each bay.
  const inner = thick / 2;
  kit.box(width - .04, .06, .05, pick(RUST, 26 + side), kit.at(mx, height / 2 - .05, inner + .025), {bend: .02});
  kit.box(width - .04, .06, .05, pick(RUST, 27 + side), kit.at(mx, -height / 2 + .05, inner + .025), {bend: .02});
  kit.box(.06, height - .1, .05, pick(RUST, 28 + side), kit.at(dir * (width - .05), 0, inner + .025), {bend: .02});
  kit.box(.06, height - .1, .05, pick(RUST, 29 + side), kit.at(dir * .05, 0, inner + .025), {bend: .02});
  for (const f of [1 / 3, 2 / 3]) kit.box(.035, height - .12, .04, pick(LINER, 30 + f * 3), kit.at(dir * width * f, 0, inner + .02), {bend: .015});
  for (const y of [-.2, .2]) kit.box(width - .1, .035, .04, pick(LINER, 31 + y), kit.at(mx, y, inner + .02), {bend: .015});
  for (let bay = 0; bay < 9; bay++) {
    const bx = dir * width * (bay % 3 + .5) / 3, by = (Math.floor(bay / 3) - 1) * .39;
    kit.box(width / 3 - .07, .32, .015, pick(LINER, bay), kit.at(bx, by, inner + .008, 0, 0, (hash(bay, side) - .5) * .06), {bend: .02});
  }
  kit.box(width - .2, .022, .036, SOOT, kit.at(mx, -.14, thick / 2 + .02, 0, 0, .22 * side), {bend: 0});
  kit.box(.022, height * .45, .036, SOOT, kit.at(dir * width * .35, .2, thick / 2 + .02, 0, 0, -.18 * side), {bend: 0});
}

// The footplate across the rear and the step down to the road on the right.
function stepShape(kit) {
  const {face, footplate, step} = FURNACE_OPEN, plateFront = face - footplate.depth;
  // Checker plate on two channel bearers bolted to the body, worn bright where boots go and rusted at the ends.
  kit.box(footplate.half * 2, .05, footplate.depth, pick(IRON, 40), kit.at(0, footplate.y, face - footplate.depth / 2), {bend: .01});
  for (let i = 0; i < 5; i++) kit.box(.32 + .3 * hash(i, 41), .008, .2 + .2 * hash(i, 42), pick(RUST, 41 + i), kit.at(-1.6 + i * .8 + hash(i, 43) * .3, footplate.y + .027, face - .15 - hash(i, 44) * .3, hash(i, 45)), {bend: 0});
  // Bearers under the plate, each with a gusset plate back to the body: a triangle of iron, not a leg.
  for (const x of [-1.6, -.2, 1.2]) {
    kit.box(.09, .16, footplate.depth, pick(IRON, 43 + x), kit.at(x, footplate.y - .1, face - footplate.depth / 2));
    const gusset = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(footplate.depth - .08, 0), new THREE.Vector2(0, -.46)]);
    const plate = new THREE.ExtrudeGeometry(gusset, {depth: .025, bevelEnabled: false}).rotateY(Math.PI / 2);
    kit.add(plate, pick(IRON, 44 + x), kit.at(x - .012, footplate.y - .17, face - .01));
  }
  kit.box(footplate.half * 2 + .04, .1, .05, pick(RUST, 45), kit.at(0, footplate.y - .03, plateFront - .02), {bend: .015});
  // The step: two channel stringers from the footplate's edge to the road, two treads of grating, and a rail post.
  for (const x of [step.from, step.to]) {
    kit.bar([x, footplate.y - .02, plateFront], [x, .02, plateFront - 1.62], .06, .15, pick(IRON, 50 + x), {bend: .012});
    kit.box(.18, .03, .2, 0x2f2a25, kit.at(x, .015, plateFront - 1.6));
  }
  for (const [index, tread] of step.treads.entries()) {
    const wide = step.to - step.from + .06, middle = (step.from + step.to) / 2;
    kit.box(wide, .045, tread.deep, pick(IRON, 60 + index), kit.at(middle, tread.top - .022, tread.z), {bend: .01});
    // Grating bars across the tread and a bent nosing at its front edge.
    for (let i = 0; i < 7; i++) kit.box(wide - .06, .02, .025, pick(RUST, 61 + i + index), kit.at(middle, tread.top + .006, tread.z - tread.deep / 2 + .04 + i * (tread.deep - .08) / 6), {bend: 0});
    kit.box(wide, .06, .04, pick(RUST, 63 + index), kit.at(middle, tread.top - .03, tread.z - tread.deep / 2), {bend: .02});
    // Under each tread a bracket to each stringer.
    for (const x of [step.from, step.to]) kit.box(.04, .12, tread.deep * .8, 0x2f2a25, kit.at(x + (x < middle ? .05 : -.05), tread.top - .1, tread.z));
  }
}

// Fire seen inside the mouth: the back of the firebox and the inner walls of the collar, drawn as light. `aDeep` runs from 0 at the
// collar's front edge to 1 at the back; the deeper, the whiter. `uHeat` 1 is a roaring fire, 0 is cold black iron.
function createFireboxMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {uNoise: {value: scrapNoise()}, uTime: {value: 0}, uHeat: {value: 1}},
    vertexShader: `attribute float aDeep;varying float vDeep;varying vec2 vP;
      void main(){vDeep=aDeep;vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `
      uniform sampler2D uNoise;uniform float uTime;uniform float uHeat;varying float vDeep;varying vec2 vP;
      void main(){
        float a=texture2D(uNoise,vec2(vP.x*.45,vP.y*.35-uTime*.55)).r,b=texture2D(uNoise,vec2(vP.x*1.1+.3,vP.y*.8-uTime*1.3)).b;
        float lick=a*.65+b*.5;
        // Firebrick courses on the walls, dark mortar lines that the heat swallows at the back.
        float course=smoothstep(.0,.06,abs(fract(vP.y*7.0)-.5)-.44);
        // Hottest low down by the coals and at the back; the roof of the firebox is dark red under the smoke.
        // Light rises off the coals in tongues up the back wall and dies into dark red before the roof.
        float low=clamp((vP.y-1.7)/1.0,0.0,1.0);
        float tongue=smoothstep(.5,.95,lick-low*.7);
        float heat=uHeat*(.22+.45*vDeep)*(pow(1.0-low,1.7)*(.55+.6*lick)+tongue*.45*(1.0-low));
        vec3 colour=mix(vec3(.18,.02,.0),vec3(.95,.3,.03),smoothstep(.12,.55,heat));
        colour=mix(colour,vec3(1.0,.72,.32),smoothstep(.62,1.0,heat));
        colour*=1.0-.55*smoothstep(.55,1.0,low)*(.6+.4*b);
        colour*=mix(1.0,.55,course*(1.0-vDeep));
        colour=mix(vec3(.02,.018,.016)*(.6+.8*b),colour,clamp(uHeat*1.6,0.0,1.0));
        colour+=vec3(.5,.06,.0)*smoothstep(.72,.95,b)*uHeat*.0+vec3(.35,.04,.0)*step(uHeat,.2)*smoothstep(.8,.95,a)*uHeat*4.0;
        gl_FragColor=vec4(colour*(1.0+.15*uHeat*vDeep),1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
}

// The inside of the collar: four inner walls and the back, each vertex carrying how deep it lies.
function fireboxShape() {
  const {face, mouth} = FURNACE_OPEN, {width, height, depth, y} = mouth, back = face - .005, front = face - depth + .01;
  const w = width / 2, top = y + height / 2, low = y - height / 2;
  const quads = [
    [[-w, low, back], [w, low, back], [w, top, back], [-w, top, back]],
    [[-w, top, front], [w, top, front], [w, top, back], [-w, top, back]],
    [[-w, low, back], [w, low, back], [w, low, front], [-w, low, front]],
    [[-w, low, front], [-w, low, back], [-w, top, back], [-w, top, front]],
    [[w, low, back], [w, low, front], [w, top, front], [w, top, back]],
  ];
  const position = [], deep = [];
  const depthOf = z => (z - front) / (back - front);
  for (const [a, b, c, d] of quads) for (const p of [a, b, c, a, c, d]) { position.push(...p); deep.push(depthOf(p[2])); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1));
  return geometry;
}

// The coal bed on the firebox floor, heaped at the back and spilling over the lip: lumps with a black crust and glowing cracks.
function coalShape() {
  const {face, mouth} = FURNACE_OPEN, {width, height, depth, y} = mouth, floor = y - height / 2;
  const parts = [];
  for (let i = 0; i < 150; i++) {
    const u = hash(i, 1), v = hash(i, 2), r = .03 + .045 * hash(i, 3);
    const x = (u - .5) * (width - .08), z = face - .03 - v * (depth + .06);
    const heap = Math.max(0, .2 * (1 - v) * (1 - Math.abs(u - .5) * 1.2));
    const lump = new THREE.IcosahedronGeometry(r, 0);
    const p = lump.attributes.position;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (.8 + .5 * hash(i, k + 4)), p.getY(k) * (.55 + .4 * hash(i, k + 9)), p.getZ(k) * (.8 + .5 * hash(i, k + 13)));
    lump.rotateY(hash(i, 5) * 6).translate(x, floor + .02 + heap + r * .4 - (v > .9 ? .06 : 0), z);
    const heat = new Float32Array(p.count).fill(.55 + .45 * (1 - v * .6) * hash(i, 6));
    lump.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1));
    lump.deleteAttribute('uv');
    parts.push(lump);
  }
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return merged;
}

function createCoalBedMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {uNoise: {value: scrapNoise()}, uTime: {value: 0}, uHeat: {value: 1}},
    vertexShader: `attribute float aHeat;varying float vHeat;varying vec3 vP;varying vec3 vN;
      void main(){vHeat=aHeat;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `
      uniform sampler2D uNoise;uniform float uTime;uniform float uHeat;varying float vHeat;varying vec3 vP;varying vec3 vN;
      void main(){
        float a=texture2D(uNoise,vP.xz*2.3+vec2(vP.y*1.7,uTime*.05)).r,b=texture2D(uNoise,vP.xy*4.1-vec2(0.0,uTime*.09)).g;
        float crack=smoothstep(.35-.2*vHeat,.75,a*.55+b*.55+.12*sin(uTime*2.6+a*8.0));
        float under=.5-.5*normalize(vN).y;
        float glow=uHeat*vHeat*(crack*.85+under*.3+.06);
        vec3 crust=vec3(.012,.010,.009)*(.6+.8*b)+vec3(.03,.028,.026)*max(normalize(vN).y,0.0)*a*(1.0-uHeat*.7);
        vec3 colour=mix(crust,vec3(.8,.16,.02),clamp(glow*1.6,0.0,1.0));
        colour=mix(colour,vec3(1.0,.45,.07),smoothstep(.5,.85,glow));
        colour=mix(colour,vec3(1.0,.8,.42),smoothstep(.92,1.15,glow)*.6);
        gl_FragColor=vec4(colour,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Tongues of fire: [x, y, z, width, height, foot] in rig metres, the foot of each card, and how much of the card's height its
// foot takes to grow out of the light below it. The first seven stand in the coal bed and end below the lintel (the mouth's top
// is at 2.7), so the fire stays in the box; the last six rise in the top of the doorway, come out from under the lintel and lick up
// the face of the frame over it and up its two top corners, overlapping into one sheet, and end below the roof.
const TONGUES = Object.freeze([
  [-.52, 1.8, -4.2, .42, .62, .12], [-.26, 1.82, -4.3, .5, .72, .12], [0, 1.84, -4.22, .55, .78, .12], [.27, 1.82, -4.32, .5, .7, .12],
  [.53, 1.8, -4.2, .42, .6, .12], [-.12, 1.78, -4.42, .45, .5, .12], [.16, 1.78, -4.44, .45, .48, .12],
  [-.66, 2.18, -4.59, .44, .8, .62], [-.38, 2.26, -4.61, .62, .82, .6], [-.08, 2.2, -4.63, .72, .9, .62], [.22, 2.28, -4.62, .66, .8, .6],
  [.5, 2.22, -4.6, .58, .82, .62], [.7, 2.16, -4.59, .42, .78, .64],
]);

const FACING_VERTEX = `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
    mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
    gl_Position=projectionMatrix*mv;
  }`;

// The furnace's own flame (the shared one of scrap-look.js is white-hot right at its foot, which shows as a straight edge here);
// Dot's oven (dot-diner-look.js) burns with it too.
// Each tongue grows out of the light under it over `uFoot` of its height, is hottest low and turns red as it thins at the top.
export function createFurnaceFlameMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {uNoise: {value: scrapNoise()}, uTime: {value: 0}, uSeed: {value: 0}, uFoot: {value: .12}},
    vertexShader: FACING_VERTEX,
    fragmentShader: `
      uniform sampler2D uNoise;uniform float uTime;uniform float uSeed;uniform float uFoot;varying vec2 vUv;
      void main(){
        float y=vUv.y,x=(vUv.x-.5)*2.0;
        float a=texture2D(uNoise,vec2(vUv.x*.55+uSeed,y*.45-uTime*.85)).r;
        float b=texture2D(uNoise,vec2(vUv.x*1.2-uSeed*1.7,y*.9-uTime*1.9)).b;
        float lick=a*.75+b*.45;
        float body=1.0-smoothstep(0.0,1.0,abs(x+(lick-.6)*.5*y)*(1.15+y*2.2)+y*1.25-lick*.95+.12);
        body*=smoothstep(0.0,uFoot,y+(b-.5)*uFoot*.6);
        float heat=body*(1.0-y*.6);
        vec3 colour=mix(vec3(.7,.09,.01),vec3(1.0,.48,.07),smoothstep(.1,.45,heat));
        colour=mix(colour,vec3(1.0,.84,.48),smoothstep(.5,.85,heat));
        gl_FragColor=vec4(colour*body,body);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

// Sparks off the fire: a few, small and of mixed size, leaving the tips of the tongues over the doorway and rising, fading from
// orange to dark as they go; most die close above the doorway and only a few climb high. `place(seconds)` moves them, in rig
// metres.
function createFurnaceSparks(count = 34) {
  const {face, mouth} = FURNACE_OPEN, top = mouth.y + mouth.height / 2, front = face - mouth.depth;
  const positions = new Float32Array(count * 3), heat = new Float32Array(count), size = new Float32Array(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aHeat', new THREE.BufferAttribute(heat, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: `attribute float aHeat;attribute float aSize;varying float vHeat;
      void main(){vHeat=aHeat;vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=clamp(aSize*(.45+.55*aHeat)/max(1.0,-mv.z),1.5,6.0);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vHeat;
      void main(){float d=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.55,1.0,d))*vHeat;
        vec3 colour=mix(vec3(.3,.035,.0),vec3(1.0,.5,.12),smoothstep(.05,.7,vHeat));
        colour=mix(colour,vec3(1.0,.88,.6),smoothstep(.55,.95,vHeat));
        gl_FragColor=vec4(colour*a*3.0,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'Sparks from the open furnace';
  points.frustumCulled = false;
  for (let i = 0; i < count; i++) size[i] = 14 + 30 * Math.pow(hash(i, 9), 2);
  geometry.attributes.aSize.needsUpdate = true;
  points.userData.place = seconds => {
    for (let i = 0; i < count; i++) {
      const life = .7 + .9 * hash(i, 1), t = (seconds / life + hash(i, 2)) % 1;
      const rise = .25 + 1.9 * Math.pow(hash(i, 4), 2.4);
      positions[i * 3] = (hash(i, 3) - .5) * (mouth.width - .1) + Math.sin(seconds * (2 + 3 * hash(i, 6)) + i) * .05 * t + (hash(i, 7) - .5) * .35 * t;
      positions[i * 3 + 1] = top + .12 + .3 * hash(i, 10) + rise * t * (1.25 - .25 * t);
      positions[i * 3 + 2] = front - .04 - (.2 + .6 * hash(i, 5)) * t;
      heat[i] = Math.pow(1 - t, 1.2) * (.7 + .3 * hash(i, 8)) * Math.min(1, t * 12);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aHeat.needsUpdate = true;
  };
  return points;
}

export function createFurnaceOpenLook() {
  const group = new THREE.Group();
  group.name = "Old Smoke's furnace, stopped, doors open";
  group.visible = false;
  const {face, mouth, leaf, swing, light: lightRule} = FURNACE_OPEN;
  const wear = createScrapWear({paint: .5, soot: [[0, mouth.y + .9, face - .3, 1.5], [0, mouth.y - .2, face - .5, .7]]});
  const iron = wear.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .86, metalness: .32}));
  const kit = ironKit();
  collarShape(kit);
  const collar = new THREE.Mesh(kit.build(), iron);
  collar.name = 'Firebox collar';
  collar.castShadow = collar.receiveShadow = true;
  group.add(collar);
  const doors = [1, -1].map(side => {
    leafShape(kit, side);
    const door = new THREE.Mesh(kit.build(), iron);
    door.name = side > 0 ? 'Left fire door' : 'Right fire door';
    door.castShadow = door.receiveShadow = true;
    const hinge = new THREE.Group();
    hinge.position.set(side * (mouth.width / 2 + mouth.wall + .02), mouth.y, face - mouth.depth - .04);
    hinge.add(door);
    group.add(hinge);
    return {hinge, side};
  });
  stepShape(kit);
  const step = new THREE.Mesh(kit.build(), iron);
  step.name = "The furnace's step";
  step.castShadow = step.receiveShadow = true;
  group.add(step);

  const fire = new THREE.Group();
  fire.name = 'The fire in the open furnace';
  group.add(fire);
  const fireboxMaterial = createFireboxMaterial();
  const firebox = new THREE.Mesh(fireboxShape(), fireboxMaterial);
  firebox.name = 'Inside the firebox';
  group.add(firebox);
  const coalMaterial = createCoalBedMaterial();
  const coal = new THREE.Mesh(coalShape(), coalMaterial);
  coal.name = 'Coal bed';
  group.add(coal);
  const flame = createFurnaceFlameMaterial(), standing = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  const tongues = TONGUES.map(([x, y, z, w, h, foot], index) => {
    const tongue = new THREE.Mesh(standing, flame);
    tongue.name = 'Fire out of the open door';
    tongue.position.set(x, y, z); tongue.scale.set(w, h, 1); tongue.userData.tall = h; tongue.renderOrder = 4;
    tongue.onBeforeRender = () => { flame.uniforms.uSeed.value = .19 + index * .41; flame.uniforms.uFoot.value = foot; flame.uniformsNeedUpdate = true; };
    fire.add(tongue);
    return tongue;
  });
  const sparks = createFurnaceSparks();
  fire.add(sparks);
  const card = new THREE.PlaneGeometry(1, 1);
  const glowMaterial = createGroundGlowMaterial();
  const glow = new THREE.Mesh(card, glowMaterial);
  glow.name = 'Firelight on the road behind the furnace';
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, .16, face - 5.2); glow.scale.set(FURNACE_OPEN.glowMetres * .8, FURNACE_OPEN.glowMetres, 1);
  glow.renderOrder = 3;
  fire.add(glow);
  const lamp = new THREE.PointLight(lightRule.colour, 0, lightRule.distance, lightRule.decay);
  lamp.name = 'Light of the open furnace';
  // The fire's light comes out of the mouth: from just inside it, the doors' inner faces and the rear face beside it get
  // only a grazing light, and the road, the step and whoever sits on it get the full of it.
  lamp.position.set(0, mouth.y - .2, face - mouth.depth * .55);
  fire.add(lamp);
  // Smoke rolls up the rear face from the top of the mouth: black over a roaring fire, pale steam once it is put out.
  const steamMaterial = createSmokeMaterial(0x8a847c), SMOKE_DARK = new THREE.Color(0x2a221c), STEAM = new THREE.Color(0x8a847c);
  const steam = [];
  for (let i = 0; i < 9; i++) {
    const puff = new THREE.Mesh(card, steamMaterial);
    puff.name = 'Steam from the quenched furnace'; puff.renderOrder = 2; puff.userData.fade = 0;
    puff.onBeforeRender = () => { steamMaterial.uniforms.uFade.value = puff.userData.fade; steamMaterial.uniforms.uSeed.value = i * .27; steamMaterial.uniformsNeedUpdate = true; };
    group.add(puff); steam.push(puff);
  }

  let state = {doors: 0, fire: 'roaring', step: false}, open = 0;
  const look = {
    group,
    // `doors` 0 (shut: nothing of this is drawn and the photo's own door shows) to 1 (wide open); `fire` 'roaring' or 'out';
    // `step` whether the step is let down. Call when the state changes or every frame; it keeps only what it is given.
    update(next = {}) {
      state = {doors: Math.max(0, Math.min(1, next.doors ?? 0)), fire: next.fire === 'out' ? 'out' : 'roaring', step: next.step === true};
      // The doors stand where the state puts them at once: Night 5 opens them as a talk begins, and the world's clock stands
      // still while people talk, so doors that swung on that clock stayed shut through all of Old Smoke's lines.
      open = state.doors;
      group.visible = state.doors > 0 || state.step;
      step.visible = state.step;
      const lit = state.fire === 'roaring' && state.doors > 0;
      fire.visible = lit;
      for (const puff of steam) puff.visible = state.doors > 0;
      steamMaterial.color.copy(lit ? SMOKE_DARK : STEAM);
      fireboxMaterial.uniforms.uHeat.value = coalMaterial.uniforms.uHeat.value = lit ? 1 : .12;
      collar.visible = firebox.visible = coal.visible = state.doors > 0;
      for (const door of doors) door.hinge.visible = state.doors > 0;
    },
    // The scene's clock: the doors sway a little on their hinges, the fire breathes and the light flickers with it.
    animate(seconds) {
      if (!group.visible) return;
      for (const door of doors) door.hinge.rotation.y = -door.side * swing * open * (1 + .012 * Math.sin(seconds * .7 + door.side));
      for (const material of [fireboxMaterial, coalMaterial, flame, glowMaterial]) material.uniforms.uTime.value = seconds;
      if (fire.visible) {
        const breath = .86 + .1 * Math.sin(seconds * 7.3) * Math.sin(seconds * 3.1 + 1) + .06 * Math.sin(seconds * 17.9);
        lamp.intensity = lightRule.intensity * breath * open;
        tongues.forEach((tongue, index) => { tongue.scale.y = tongue.userData.tall * open * (.82 + .3 * Math.abs(Math.sin(seconds * (4.1 + index * .7) + index * 2.3))); });
        sparks.userData.place(seconds);
      }
      steam.forEach((puff, index) => {
        if (!puff.visible) return;
        const roaring = fire.visible, age = (seconds * (roaring ? .24 : .16) + index / steam.length) % 1;
        puff.position.set(Math.sin(seconds * .4 + index * 2.1) * .6 * age, mouth.y + (roaring ? 1.5 : .2) + age * (roaring ? 9 : 6.5),
          face - mouth.depth - .2 - age * (roaring ? .4 : 1.2));
        puff.scale.setScalar((roaring ? 1.1 : .7) + age * (roaring ? 5.5 : 4.2));
        puff.userData.fade = Math.min(1, age / .1) * Math.pow(1 - age, 1.4) * (roaring ? .55 : .7) * open;
      });
    },
    // Call after the rig moves, so the wear's soot and rust stay on the iron.
    follow(rig) { wear.follow(rig); },
    dispose() {
      const geometries = new Set(), materials = new Set();
      group.traverse(node => { if (node.geometry) geometries.add(node.geometry); for (const material of [].concat(node.material || [])) materials.add(material); });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      group.removeFromParent();
    },
  };
  look.update(state);
  return look;
}
