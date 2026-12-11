// The line of families' bedding (PEOPLE-REBUILD-LATER-NIGHTS), drawn in code: every shape and every cloth picture is
// made here, with no model file. The man carries a rolled mattress in striped ticking on his right shoulder; the woman
// a knotted bundle in faded check cloth hanging from her left hand and a sooty iron pan from her right; the old woman
// wears a wool blanket round her shoulders. The child carries nothing: the child holds the man's hand.
// Each piece is bound to the joint it rests on, as the body stands at rest, so it moves with that joint.
// On Night 5 the same four stand a watch on Tin Town's fence with pans and poles ("watch"): the man leans on a pole in
// place of his mattress, the woman holds her pan up and has put her bundle down, the child has a small pan, and the
// old woman keeps her blanket.
// Sizes in metres. Colours are given as they look on screen, undyed or faded and dirty, never bright.
// A whole dressed figure draws at most 8,000 triangles (tools/test-story-people.mjs), and a body takes up to 6,500, so
// one person's load has about 1,500: the roll about 900, the blanket about 1,450, the bundle and pan about 1,400.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const FAMILY_BEDDING = Object.freeze({
  mattress: Object.freeze({radius: .092, length: .64, ties: .19, pinch: .87, sag: .022, lift: 0, inward: -.02, back: .07,
    ground: [.58, .55, .49], stripe: [.3, .34, .42], rope: [.36, .29, .2], stain: [.5, .4, .28]}),
  bundle: Object.freeze({size: [.18, .15, .16], drop: .2, cloth: [.6, .52, .4], check: [.45, .27, .2], dirt: [.36, .3, .23]}),
  // `grip`: how far the handle's end stands beyond the shape's origin. Held on watch, the handle's end lies `through`
  // past the middle of the woman's hand, `proud` in front of her palm and leaning `cross` (radians) from straight across
  // it; and `inside` within the child's curled hand, towards the wrist.
  pan: Object.freeze({radius: .118, base: .092, depth: .042, handle: .19, grip: .027, through: .05, proud: .02, cross: 1.3,
    inside: .012,
    iron: [.2, .19, .18], rust: [.36, .22, .14], soot: [.035, .035, .035], worn: [.34, .34, .34]}),
  pole: Object.freeze({length: 1.96, foot: .021, top: .015, reach: .07, wood: [.25, .21, .16], bark: [.09, .075, .06], knot: [.07, .06, .05],
    worn: [.36, .31, .24], rag: [.36, .13, .1]}),
  childPan: .78,
  blanket: Object.freeze({rows: [[.065, .055], [.11, .045], [.165, .01], [.2, -.055], [.212, -.2], [.212, -.4], [.215, -.6]],
    wide: 1.08, deep: .8, lap: .5, folds: .034, hem: .007, wool: [.29, .265, .25], band: [.5, .41, .3], stitch: [.5, .46, .38],
    patch: [.4, .34, .26]}),
});

// A number from 0 to 1 that is always the same for the same two whole numbers.
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
// Smooth cloud-like variation from 0 to 1 that repeats after `period` cells each way, so a picture's edges meet.
export function cloud(u, v, period) {
  const x = u * period, y = v * period, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), wrap = i => ((i % period) + period) % period;
  const h = (i, j) => hash(wrap(i), wrap(j));
  return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
}
export const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
export const band = (value, middle, half, soft = .25) => Math.min(1, Math.max(0, (half - Math.abs(value - middle)) / (half * soft)));
export const shade = (colour, k) => colour.map(value => value * k);

// The blanket's folds at a place round it (`angle`, 0 straight ahead) and down it (`down`, 0 at the neck, 1 at the hem):
// from -1 in a crease to 1 on a ridge. Round ridges with sharp creases between, deeper lower down; in front they slant
// towards the middle where the blanket is held shut, and below the forearms they fall in a different place. The shape
// and the wool picture both read this, so the drawn creases lie in the shape's hollows.
const BLANKET_START = -.32;
function blanketFold(angle, down) {
  const front = Math.max(0, Math.cos(angle)), hang = Math.min(1, Math.max(0, (down - .16) / .5));
  const over = Math.min(1, Math.max(0, (down - .5) / .22)), below = 1.9 * over * over * (3 - 2 * over);
  const fold = k => 2 * Math.abs(Math.sin(k * angle / 2 + 1.7 * k + front * (down * 5 + below))) ** .55 - 1;
  return (.6 * fold(13) + .25 * fold(21) + .15 * fold(7)) * hang;
}
// How far down the blanket (0 to 1 by height) a place along its cloth is (0 to 1 from neck to hem).
function blanketDown(v) {
  const {rows} = FAMILY_BEDDING.blanket;
  let length = 0;
  const run = rows.map(([r, y], k) => k === 0 ? 0 : length += Math.hypot(r - rows[k - 1][0], y - rows[k - 1][1]));
  const at = Math.min(1, v / .97) * length, k = Math.max(1, run.findIndex(value => value >= at));
  const y = rows[k - 1][1] + (rows[k][1] - rows[k - 1][1]) * (at - run[k - 1]) / (run[k] - run[k - 1]);
  return (rows[0][1] - y) / (rows[0][1] - rows.at(-1)[1]);
}

// The cloth pictures. Each takes a place on the cloth (u across from 0 to 1, v along from 0 to 1) and gives its colour
// there and how far the surface stands up (0 to 1), which the light reads as weave, stitches and rope.
export const FAMILY_PICTURES = Object.freeze({
  // The mattress roll: u runs round the roll; v runs from one end's middle (0 to .16), along its length (.16 to .84)
  // and to the other end's middle. Broad stripes of blue-grey ticking ring the roll, two ropes pull it in, the ends
  // show the rolled layers, and the outer edge lies along it under a line of stitches.
  ticking(u, v) {
    const {ground, stripe, rope, stain, length, ties} = FAMILY_BEDDING.mattress;
    const weave = .5 + .5 * Math.sin(u * 2513) * Math.sin(v * 1759), grime = cloud(u, v, 6), blotch = cloud(u + .37, v + .11, 3);
    if (v < .16 || v > .84) {
      // An end: rings of rolled layers, darker in the gaps between them, the ticking's edge showing as broken stripes.
      const out = (v < .16 ? v : 1 - v) / .16, ring = out * 5.2 - Math.floor(out * 5.2), gap = band(ring, 0, .16, 1);
      const edge = band(ring, .55, .12) * (cloud(u * 3, out, 9) > .45 ? 1 : 0);
      const colour = mix(mix(shade(ground, .86 + .14 * grime), stripe, edge * .7), [.12, .1, .09], gap * .8 + (1 - out) ** 3 * .5);
      return [...colour, .25 + .6 * (1 - gap) * Math.sin(Math.PI * ring) + .1 * weave];
    }
    const along = ((v - .16) / .68 - .5) * length, tie = Math.min(Math.abs(along - ties), Math.abs(along + ties));
    if (tie < .013) {
      // A rope: two strands twisted, so light and dark slant across it.
      const twist = .5 + .5 * Math.sin(u * 150 + along * 520);
      return [...shade(rope, .62 + .5 * twist), .75 + .25 * twist];
    }
    const place = along / .058, wide = band(place - Math.floor(place), .5, .17), fine = band(place - Math.floor(place), .12, .035) +
      band(place - Math.floor(place), .88, .035);
    let colour = mix(shade(ground, .84 + .16 * grime), stripe, Math.min(1, wide * .88 + fine * .7));
    colour = mix(colour, stain, Math.max(0, blotch - .55) * 1.5);
    // The shadow in the rope's pinch, and under the mattress's outer edge where it lies along the roll.
    colour = shade(colour, 1 - .4 * band(tie, 0, .034, 1) - .5 * band(u, .012, .012, 1));
    const stitch = band(u, .034, .006) * (Math.sin(along * 420) > .2 ? 1 : 0);
    colour = mix(colour, [.74, .7, .6], stitch * .8);
    return [...colour, .35 + .25 * weave + .4 * stitch - .3 * band(u, .012, .012, 1)];
  },
  // The wool blanket: u runs round it from the under edge to the outer edge, v from the neck (0) to the hem (1).
  // Coarse grey-brown wool in a slanting weave, mottled, with three faded bands above the hem, a darned patch,
  // and blanket stitch along the hem and both edges.
  wool(u, v) {
    const {wool, band: stripe, stitch, patch, lap} = FAMILY_BEDDING.blanket;
    const ridge = blanketFold(BLANKET_START + u * (Math.PI * 2 + lap), blanketDown(v));
    const twill = .5 + .5 * Math.sin((u * 2.5 + v) * 150), mottle = cloud(u, v, 10), blotch = cloud(u + .5, v + .23, 4);
    const pill = hash(Math.floor(u * 170), Math.floor(v * 110)) > .965 ? 1 : 0;
    let colour = shade(wool, .78 + .24 * mottle + .05 * twill + .16 * (blotch - .5));
    let height = .4 + .2 * twill + .3 * pill;
    colour = mix(colour, [.56, .52, .47], pill * .4);
    // Three woven bands above the hem: two narrow about one broad, faded and uneven.
    const bands = Math.max(band(v, .775, .012), band(v, .82, .03), band(v, .865, .012));
    colour = mix(colour, shade(stripe, .8 + .25 * mottle), bands * (.55 + .3 * cloud(u, v, 30)));
    // A darned patch on the front of one arm, a square of other cloth sewn on with pale thread.
    const ragged = .12 * (cloud(u * 9, v * 9, 40) - .5);
    const pu = (u - .2) / .055 + ragged, pv = (v - .34) / .09 + ragged;
    if (Math.abs(pu) < 1 && Math.abs(pv) < 1) {
      const rim = Math.max(Math.abs(pu), Math.abs(pv)) > .88;
      const thread = rim && (Math.sin(pu * 30) * Math.sin(pv * 30) > .35);
      colour = thread ? stitch : shade(patch, .8 + .25 * cloud(u * 3, v * 3, 12) + .1 * twill);
      height = thread ? 1 : .55 + .3 * twill;
    }
    // The folds: dark in the creases, lighter on the ridges, and standing up for the light.
    colour = shade(colour, .42 + .64 * (.5 + .5 * ridge) ** 1.5);
    height = Math.min(1, Math.max(0, height * .45 + .3 + .3 * ridge));
    // Blanket stitch: a dark bound edge with pale upright stitches, along the hem and down both edges.
    const hem = v > .972, side = u < .007 || u > .993;
    if (hem || side) {
      const along = hem ? u * 118 : v * 46, upright = along - Math.floor(along) < .22;
      colour = upright ? stitch : shade(wool, .62);
      height = upright ? 1 : .8;
    } else if (v > .95) colour = shade(colour, .85);
    return [...colour, height];
  },
  // The bundle's cloth: u runs round the bundle, v from its foot (0) to the knot (1). A faded check of rust on dun
  // cloth, creased dark where it is gathered to the knot, dirty towards the foot.
  check(u, v) {
    const {cloth, check, dirt} = FAMILY_BEDDING.bundle;
    const weave = .5 + .5 * Math.sin(u * 1900) * Math.sin(v * 1300), mottle = cloud(u, v, 8);
    const cu = u * 14 - Math.floor(u * 14), cv = v * 7 - Math.floor(v * 7);
    const lines = Math.max(band(cu, .5, .16), band(cv, .5, .16)), cross = band(cu, .5, .16) * band(cv, .5, .16);
    let colour = mix(shade(cloth, .8 + .2 * mottle), check, lines * .55 + cross * .3);
    colour = mix(colour, dirt, Math.max(0, .45 - v) * 1.1 + Math.max(0, cloud(u + .3, v + .6, 3) - .6));
    // Gathers: narrow dark creases running up to the knot, deeper the nearer it.
    const crease = Math.max(0, Math.sin(u * Math.PI * 22 + 3 * cloud(u, v, 5))) ** 6 * Math.max(0, v - .45) / .55;
    colour = shade(colour, 1 - .55 * crease);
    return [...colour, .4 + .3 * weave - .35 * crease];
  },
  // The pole's wood: u runs round it, v from its foot (0) to its top (1). A sapling roughly peeled: grey-brown with
  // long grain, strips of dark bark left on it, dark knots where side shoots were cut, paler where hands have worn it,
  // damp and dark at the foot, and a rag bound round it below the top.
  wood(u, v) {
    const {wood, bark, knot, worn, rag} = FAMILY_BEDDING.pole;
    const grain = .5 * cloud(u * 3, v, 60) + .5 * cloud(u, v * 4, 14), streak = .5 + .5 * Math.sin(u * 44 + 6 * cloud(u, v, 9));
    let colour = shade(wood, .62 + .42 * grain + .1 * streak), height = .3 + .3 * grain;
    const left = cloud(u * 2, v, 11) * .6 + cloud(u, v * 3, 5) * .4;
    if (left > .56) { const edge = Math.min(1, (left - .56) / .05); colour = mix(colour, shade(bark, .8 + .4 * grain), edge); height = .55 + .4 * edge * grain; }
    for (const [ku, kv] of [[.2, .2], [.7, .38], [.45, .66], [.88, .8], [.05, .52]]) {
      const far = Math.hypot(Math.min(Math.abs(u - ku), 1 - Math.abs(u - ku)) / .16, (v - kv) / .018);
      if (far < 1) { colour = mix(knot, colour, far * far); height = .95 - .5 * far; }
    }
    colour = mix(colour, worn, band(v, .6, .06, 1) * .5);
    colour = shade(colour, .5 + .5 * Math.min(1, v / .08));
    const tied = band(v, .9, .035), wound = .5 + .5 * Math.sin(v * 1100 + u * 12);
    colour = mix(colour, shade(rag, .65 + .5 * wound), tied);
    return [...colour, Math.max(height, tied * (.7 + .3 * wound))];
  },
  // The pan's iron: v runs from the middle of its underside (0), up its outside wall (.3 to .45), over the rim
  // (.45 to .55), down its inside wall and across its inside (to 1); the handle takes v .2. Rusted and dull outside,
  // worn bright on the rim, black with soot inside with a paler scraped ring.
  iron(u, v) {
    const {iron, rust, soot, worn} = FAMILY_BEDDING.pan;
    const pit = cloud(u, v, 16), fleck = hash(Math.floor(u * 90), Math.floor(v * 90));
    if (v < .45) {
      const rusty = Math.max(0, pit - .42) * 2.4 + (fleck > .9 ? .5 : 0);
      return [...mix(shade(iron, .75 + .5 * cloud(u + .2, v, 5)), rust, Math.min(1, rusty)), .4 + .5 * pit];
    }
    if (v < .55) return [...mix(iron, worn, .3 + .7 * cloud(u * 4, v, 20)), .9];
    const inside = (v - .55) / .45, scrape = band(inside, .52, .16) * (.35 + .65 * cloud(u * 2, inside, 12));
    const grease = Math.max(0, cloud(u + .7, v + .4, 4) - .5);
    return [...mix(mix(soot, [.13, .13, .13], scrape * .5), rust, grease * .22), .3 + .5 * pit];
  },
});

// Draws one cloth picture into a colour picture and a height picture for a material, owned by the figure.
// (The pole's wood is drawn the same way.)
// `name` is one of FAMILY_PICTURES, or a picture's own function (Clinker's blanket of sacks, sack-blanket.js).
export function clothMaterial(figure, name, size, wrap, options = {}) {
  const paint = typeof name === 'function' ? name : FAMILY_PICTURES[name], colour = new Uint8Array(size * size * 4), height = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b, h] = paint((x + .5) / size, (y + .5) / size), at = (y * size + x) * 4;
    colour.set([r, g, b].map(value => Math.round(255 * Math.min(1, Math.max(0, value)))), at);
    colour[at + 3] = 255;
    height.fill(Math.round(255 * Math.min(1, Math.max(0, h))), at, at + 3);
    height[at + 3] = 255;
  }
  const map = new THREE.DataTexture(colour, size, size, THREE.RGBAFormat);
  const bumpMap = new THREE.DataTexture(height, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const picture of [map, bumpMap]) {
    picture.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    picture.wrapT = THREE.ClampToEdgeWrapping;
    picture.magFilter = THREE.LinearFilter;
    picture.minFilter = THREE.LinearMipmapLinearFilter;
    picture.generateMipmaps = true;
    picture.needsUpdate = true;
  }
  const material = new THREE.MeshStandardMaterial({color: 0xffffff, map, bumpMap, bumpScale: 1.6, vertexColors: true,
    roughness: .96, metalness: 0, side: THREE.DoubleSide, ...options});
  figure.owned.push(map, bumpMap, material);
  return material;
}

// Gives every point of a shape its light or shadow from `pick(point, index)`: 1 leaves the cloth picture as drawn,
// less darkens it (a fold's hollow, the dirt low down).
function shadePoints(geometry, pick) {
  const position = geometry.attributes.position, colours = new Float32Array(position.count * 3), point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    colours.fill(Math.max(0, pick(point, i)) ** 2.2, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

// The rolled mattress, its length along y: bulging between its two ropes and at its ends, pulled in under each rope,
// its ends soft and a little hollow in the middle, its outer edge standing proud along it, and sagging at both ends
// as it hangs over a shoulder (towards +z).
export function mattressRoll() {
  const {radius, length, ties, pinch, sag} = FAMILY_BEDDING.mattress, half = length / 2, points = [], places = [];
  const girth = y => {
    const tie = Math.min(Math.abs(y - ties), Math.abs(y + ties)), pull = Math.max(0, 1 - tie / .05) ** 2;
    const outer = Math.abs(y) > ties ? Math.sin(Math.PI * (Math.abs(y) - ties) / (half - ties)) : Math.sin(Math.PI * (Math.abs(y) + ties) / (2 * ties));
    return radius * (1 + .07 * Math.max(0, outer)) * (1 - (1 - pinch) * pull);
  };
  // An end: from its hollow middle out over a soft bulge to the roll's rounded shoulder.
  const end = side => [[0, .012], [.3, -.004], [.62, -.012], [.86, -.004], [.97, .02]].map(([r, y]) => [r * girth(side * half), side * (half - y)]);
  const add = (r, y, v) => { points.push(new THREE.Vector2(r, y)); places.push(v); };
  end(-1).forEach(([r, y], i) => add(r, y, .16 * [0, .3, .62, .86, .97][i]));
  for (let i = 0; i <= 18; i++) { const y = -half + .034 + (length - .068) * i / 18; add(girth(y), y, .16 + .68 * (y + half) / length); }
  end(1).reverse().forEach(([r, y], i) => add(r, y, 1 - .16 * [.97, .86, .62, .3, 0][i]));
  // The lathe starts at the outer edge, set up and outward on the shoulder where it shows.
  const roll = new THREE.LatheGeometry(points, 16, Math.PI * .75, Math.PI * 2), position = roll.attributes.position, uv = roll.attributes.uv;
  const light = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const row = i % points.length, x = position.getX(i), y = position.getY(i), z = position.getZ(i), turn = uv.getX(i);
    uv.setY(i, places[row]);
    // The outer edge: the roll is a little fatter just past it, so it stands proud; lumps keep the outline from
    // being a ruled line; and the roll is flatter than it is round where it lies on the shoulder.
    const lump = 1 + .035 * (cloud(turn, places[row], 7) - .5) * 2 + .045 * (1 - turn);
    position.setXYZ(i, x * lump * 1.04, y, z * lump * .93 + sag * (y / half) ** 2);
    light[i] = .82 + .18 * cloud(turn + .4, places[row], 5);
  }
  roll.computeVertexNormals();
  return shadePoints(roll, (_, i) => light[i]);
}

// The wool blanket, hung from the neck (at the origin, +z ahead): over the shoulders, wider than it is deep, lapped
// over itself in front with the outer edge on top, in folds that hang from the shoulders, pull slantwise towards the
// front where it is held shut, and break over the forearms folded beneath it; its hem doubled and uneven.
export function woolBlanket() {
  const {rows, wide, deep, lap, folds, hem} = FAMILY_BEDDING.blanket, points = [], places = [];
  let length = 0;
  const run = rows.map(([r, y], k) => k === 0 ? 0 : length += Math.hypot(r - rows[k - 1][0], y - rows[k - 1][1]));
  for (let k = 0; k < rows.length; k++) {
    const steps = k === 0 ? 1 : 2;
    for (let s = 1; s <= steps; s++) {
      const t = k === 0 ? 1 : s / steps, a = rows[Math.max(0, k - 1)], b = rows[k];
      points.push(new THREE.Vector2(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
      places.push((run[Math.max(0, k - 1)] + (run[k] - run[Math.max(0, k - 1)]) * t) / length * .97);
    }
  }
  // The doubled hem: the cloth turns under and back up a little way, so the edge has thickness.
  const [edgeR, edgeY] = rows.at(-1);
  points.push(new THREE.Vector2(edgeR - hem * .5, edgeY - hem * .6), new THREE.Vector2(edgeR - hem, edgeY + hem));
  places.push(.985, 1);
  const turnStart = BLANKET_START, blanket = new THREE.LatheGeometry(points, 52, turnStart, Math.PI * 2 + lap);
  const position = blanket.attributes.position, uv = blanket.attributes.uv, light = new Float32Array(position.count);
  const top = rows[0][1], bottom = edgeY;
  for (let i = 0; i < position.count; i++) {
    const row = i % points.length, x = position.getX(i), y = position.getY(i), z = position.getZ(i), turn = uv.getX(i);
    uv.setY(i, places[row]);
    const angle = turnStart + turn * (Math.PI * 2 + lap), front = Math.max(0, Math.cos(angle)), down = Math.min(1, Math.max(0, (top - y) / (top - bottom)));
    const ridge = blanketFold(angle, down);
    // Over the forearms folded beneath, the front stands out; over the shoulders the cloth lies on the body.
    const arms = front ** 2 * Math.min(1, Math.max(0, (down - .22) / .25)) * .05;
    const grow = 1 + folds / .2 * ridge + arms / .2 + .05 * turn;
    position.setXYZ(i, x * grow * wide, y + (row >= points.length - 4 ? .03 * ridge - .02 * Math.sin(angle * 2 + .6) : 0), z * grow * deep);
    light[i] = row >= points.length - 2 ? .8 : 1;
  }
  blanket.computeVertexNormals();
  return shadePoints(blanket, (_, i) => light[i]);
}

// The bundle, hung from the origin by its knot (y down to its foot): a cloth gathered up round bedding and a pot or two,
// pear-shaped as it hangs, lumpy, creased where it is gathered, with the knot's two ends standing out above.
export function clothBundle() {
  const {size, drop} = FAMILY_BEDDING.bundle, parts = [];
  const body = new THREE.SphereGeometry(1, 22, 16), position = body.attributes.position, uv = body.attributes.uv;
  const light = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), turn = uv.getX(i), up = (y + 1) / 2;
    // Pear-shaped and lumpy; drawn in to a neck under the knot; creases run up to it.
    const lump = 1 + .16 * (cloud(turn, up, 5) - .5) * 2 * (1 - up * .6);
    const crease = Math.max(0, Math.sin(turn * Math.PI * 22 + 3 * cloud(turn, up, 5))) ** 6 * Math.max(0, up - .45) / .55;
    const neck = up > .8 ? 1 - .72 * ((up - .8) / .2) ** 1.4 : 1, pear = 1 + .16 * (1 - up) ** 1.5;
    const girth = lump * neck * pear * (1 - .1 * crease);
    position.setXYZ(i, x * girth * size[0], y * size[1] - drop + (up > .8 ? (up - .8) * .08 : 0), z * girth * size[2]);
    uv.setY(i, up * .86);
    light[i] = (.78 + .22 * cloud(turn + .2, up, 4)) * (.75 + .25 * Math.min(1, up * 2.2));
  }
  body.computeVertexNormals();
  parts.push(shadePoints(body, (_, i) => light[i]));
  // The knot and its two ends: a small lump with a flat twisted ear standing out each side.
  const knot = new THREE.SphereGeometry(.036, 10, 8);
  knot.scale(1.25, .8, 1);
  knot.translate(0, -.035, 0);
  for (let i = 0; i < knot.attributes.uv.count; i++) knot.attributes.uv.setY(i, .9 + .08 * knot.attributes.uv.getY(i));
  parts.push(shadePoints(knot, () => .85));
  for (const side of [-1, 1]) {
    const ear = new THREE.ConeGeometry(.034, .1, 8, 3, true);
    ear.scale(1, 1, .45);
    ear.rotateZ(side * -1.05);
    ear.translate(side * .06, -.012, 0);
    for (let i = 0; i < ear.attributes.uv.count; i++) ear.attributes.uv.setY(i, .88 + .1 * ear.attributes.uv.getY(i));
    parts.push(shadePoints(ear, point => .7 + 2.5 * Math.abs(point.x) * .8));
  }
  return mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part));
}

// The frying pan, hung from the origin by the end of its handle (the handle along -y, the pan's inside towards +x):
// a flat base, a sloping wall, a rolled rim and a flat tapered handle.
export function fryingPan() {
  const {radius, base, depth, handle} = FAMILY_BEDDING.pan, wall = .006;
  const profile = [[0, 0, 0], [base * .6, 0, .15], [base, .002, .3], [radius, depth, .45], [radius + .004, depth + .003, .5],
    [radius - .003, depth + .002, .55], [base - .004, wall + .003, .68], [base * .55, wall, .85], [0, wall, 1]];
  const dish = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 30);
  for (let i = 0; i < dish.attributes.uv.count; i++) dish.attributes.uv.setY(i, profile[i % profile.length][2]);
  dish.computeVertexNormals();
  // The lathe's axis is y; turn it so the pan's inside faces +x, and hang its middle below the handle.
  dish.rotateZ(-Math.PI / 2);
  dish.translate(0, -(handle + radius * .96), 0);
  const grip = new THREE.BoxGeometry(.007, handle + .03, .03, 1, 6, 1), position = grip.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const along = position.getY(i) / (handle + .03) + .5;
    // Narrower in the middle, broad where it is riveted to the pan, with a little upward bow.
    position.setXYZ(i, position.getX(i) + depth * .9 + .012 * Math.sin(Math.PI * along), position.getY(i) - handle / 2 + .012,
      position.getZ(i) * (.72 + .5 * (1 - along) ** 2 + .25 * along ** 6));
    grip.attributes.uv.setXY(i, .1 + .8 * along, .2);
  }
  grip.computeVertexNormals();
  const pan = mergeGeometries([dish.toNonIndexed(), grip.toNonIndexed()]);
  return shadePoints(pan, () => 1);
}

// The watch's pole, standing on the ground at the origin: a peeled pole a little crooked, thicker at the foot.
export function watchPole() {
  const {length, foot, top} = FAMILY_BEDDING.pole, pole = new THREE.CylinderGeometry(top, foot, length, 7, 12);
  pole.translate(0, length / 2, 0);
  const position = pole.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    position.setXYZ(i, position.getX(i) + .024 * Math.sin(y * 2.3 + .4), y, position.getZ(i) + .016 * Math.sin(y * 3.4 + 1.2));
  }
  pole.computeVertexNormals();
  return shadePoints(pole, () => .8);
}

// Gives a family member the load for what the person is doing, in place of any other: the bedding carried by day, or
// the watch's pan or pole (`watch`). It is built once and bound to the body as it stands at rest; asking again for
// the same load does nothing. `figure` has the body's root, its joints by name and the list of things it owns
// (disposed with it).
export function setFamilyLoad(figure, id, watch = false) {
  const kind = watch ? 'watch' : 'carry';
  if (figure.familyLoad?.kind === kind) return;
  for (const node of figure.familyLoad?.nodes ?? []) node.removeFromParent();
  const load = figure.familyLoad = {kind, nodes: [], pole: null};
  const {root, joints} = figure;
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const at = name => joints[name].bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(toRoot);
  const place = (geometry, material, joint, position, quaternion = null) => {
    const node = new THREE.Mesh(geometry, material);
    node.name = id + '-bedding';
    node.castShadow = true;
    node.position.copy(position);
    if (quaternion) node.quaternion.copy(quaternion);
    root.add(node);
    node.updateMatrixWorld(true);
    if (joint) joints[joint].bone.attach(node);
    figure.owned.push(geometry);
    load.nodes.push(node);
    return node;
  };
  // Hangs a shape from a hand: the bundle by its knot, a pan by the end of its handle with its inside outward.
  const inHand = (side, geometry, material) => {
    const hand = at('hand' + side), down = hand.clone().sub(at('forearm' + side)).normalize();
    const out = new THREE.Vector3(Math.sign(hand.x - at('pelvis').x) || 1, 0, 0);
    return place(geometry, material, 'hand' + side, hand.clone().addScaledVector(down, .05), hung(down, out));
  };
  // The middle of a hand as drawn at rest: the mean of the body's points that move with that hand alone.
  const palm = side => {
    const {body} = figure, {skinIndex, skinWeight} = body.geometry.attributes, bone = joints['hand' + side].index;
    const sum = new THREE.Vector3(), point = new THREE.Vector3();
    let count = 0;
    for (let i = 0; i < skinIndex.count; i++) {
      if (skinIndex.getX(i) !== bone || skinWeight.getX(i) < .8) continue;
      sum.add(body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld).applyMatrix4(toRoot)); count++;
    }
    return count ? sum.divideScalar(count) : at('hand' + side);
  };
  // A pan held by its handle (PEOPLE-REBUILD-LATER-NIGHTS round 2 of the watch): the handle runs along `along` from
  // its end, which lies `end` metres behind the middle of the hand; the pan's inside faces `out`. `scale` is the pan's.
  const gripped = (side, scale, along, out, end, shift = null) => {
    const geometry = fryingPan();
    if (scale !== 1) geometry.scale(scale, scale, scale);
    const {grip} = FAMILY_BEDDING.pan, at = palm(side).addScaledVector(along, grip * scale - end);
    if (shift) at.add(shift);
    return place(geometry, iron(), 'hand' + side, at, hung(along, out));
  };
  const iron = () => clothMaterial(figure, 'iron', 64, true, {roughness: 1, metalness: 0, bumpScale: 1});
  // Turns a shape made with its length down -y and its face to +x so that it hangs along `down`, facing `out`.
  const hung = (down, out) => {
    const y = down.clone().negate().normalize(), x = out.clone().addScaledVector(y, -out.dot(y)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  };
  if (id === 'day-4-family-1' && watch) {
    // The pole stands on the ground beside him, upright; placeFamilyPole keeps it in his right hand.
    load.pole = {node: place(watchPole(), clothMaterial(figure, 'wood', 128, true, {bumpScale: 1.4}), null, new THREE.Vector3()), side: 'R'};
  } else if (id === 'day-4-family-1') {
    // The roll lies front to back across the top of his right shoulder.
    const {radius, lift, inward, back} = FAMILY_BEDDING.mattress;
    const shoulder = at('upper_armR'), toNeck = Math.sign(at('neck').x - shoulder.x);
    place(mattressRoll(), clothMaterial(figure, 'ticking', 256, true), 'chest',
      shoulder.clone().add(new THREE.Vector3(toNeck * inward, radius + lift, -back)),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
  } else if (id === 'day-4-family-2') {
    // The bundle hangs by its knot from her left hand, and the pan by its handle from her right, its inside outward.
    // On watch she has put the bundle down and holds only the pan.
    if (!watch) {
      inHand('L', clothBundle(), clothMaterial(figure, 'check', 128, true));
      inHand('R', fryingPan(), iron());
    } else {
      // On watch she grips it in her hand: at rest, with her arm down and her palm forward, the handle lies across the
      // front of her palm from its heel out past her thumb and towards her fingertips; posed, her forearm stands up
      // before her shoulder, so the handle rises across her palm with her fingers behind it and the pan stands up beside
      // her hand with its inside towards her. `cross` is how far it leans from straight across towards her fingertips.
      const down = at('handR').sub(at('forearmR')).normalize();
      const front = new THREE.Vector3(0, 0, 1).addScaledVector(down, -down.z).normalize();
      const thumb = new THREE.Vector3().crossVectors(down, front);
      if (thumb.x * (at('handR').x - at('pelvis').x) < 0) thumb.negate();
      const {cross, proud} = FAMILY_BEDDING.pan;
      const along = thumb.multiplyScalar(Math.cos(cross)).addScaledVector(down, Math.sin(cross));
      gripped('R', 1, along, front.clone().negate(), FAMILY_BEDDING.pan.through, front.multiplyScalar(proud));
    }
  } else if (id === 'day-4-family-4' && watch) {
    // The child's pan is a small one, hanging by its handle with the handle's end inside the curled hand.
    const down = at('handR').sub(at('forearmR')).normalize();
    const out = new THREE.Vector3(Math.sign(at('handR').x - at('pelvis').x) || 1, 0, 0);
    gripped('R', FAMILY_BEDDING.childPan, down, out, FAMILY_BEDDING.pan.inside);
  } else if (id === 'day-4-family-3') {
    place(woolBlanket(), clothMaterial(figure, 'wool', 256, false, {bumpScale: 2}), 'chest', at('neck'));
  }
}

// Keeps the watch's pole upright on the ground and in the hand that holds it, after the body is posed.
const poleHand = new THREE.Vector3(), poleElbow = new THREE.Vector3();
export function placeFamilyPole(figure) {
  const pole = figure.familyLoad?.pole;
  if (!pole) return;
  const {root, joints} = figure;
  joints['hand' + pole.side].bone.getWorldPosition(poleHand);
  joints['forearm' + pole.side].bone.getWorldPosition(poleElbow);
  // The palm lies a little beyond the wrist, along the forearm.
  poleHand.addScaledVector(poleElbow.sub(poleHand).normalize(), -FAMILY_BEDDING.pole.reach);
  root.worldToLocal(poleHand);
  pole.node.position.set(poleHand.x, 0, poleHand.z);
}
