// FAR-REGION: where WW-ART-FAR's kit stands in the Far Side (public/assets/models/wasteland/far-side/far-side.glb). Pure: no DOM,
// no Three.js. The scene (far-side-scene.js) reads this table to place the parts, the land (far-side-land.js) levels a pad
// under each building that asks for one, and tools/test-far-region.mjs checks that each stands on level, dry ground.
//
// Each row is in the Far Side's own frame: `x`, `z` and `yaw` (a turn about the vertical, radians). The kit's notes
// (docs/board/looks/ww-art-far/round-2-review.md): every part's front is -Z except the two people, who face +Z; the mill's
// wheel turns on X at its own origin. `footprint` is the part's own box on the ground (min and max x and z, before the
// turn), read from the file, for the check. `pad`, when given, is the radius of level ground the land makes for it.
const freeze = Object.freeze;
const row = (part, x, z, yaw, extra = {}) => freeze({part, x, z, yaw, ...extra});
const box = (minX, maxX, minZ, maxZ) => freeze({minX, maxX, minZ, maxZ});

export const FAR_KIT = freeze([
  // The mill on the river's east bank, its wheel and race on the river side (west) and its front to the yard (south).
  row('highwater-mill', 40, -120, Math.PI, {place: 'highwater-mill', footprint: box(-4.76, 7.12, -7.5, 8.4)}),
  // The house and the barn east of the mill's yard, their fronts to the track.
  row('highwater-house', 66, -148, Math.PI / 2, {pad: 8, footprint: box(-4.26, 4.26, -4.17, 3.39)}),
  row('highwater-barn', 68, -116, Math.PI / 2, {pad: 12, footprint: box(-6.29, 8.84, -4.65, 3.92)}),
  row('apple-tree', 77, -157, .6),
  // Maud's cart in the yard by the ford, and Maud and Wick beside it, looking at the ford and the track from the tunnel.
  row('maud-cart', 53, -106, Math.PI / 2),
  row('maud-tarn', 47.5, -110.5, -1.33),
  row('wick', 49.2, -108.6, -1.25),
  // The Top Pond's bank on its downhill side, towards the spill flags, and its gate in front of the bank's middle. The bank
  // holds the water: its foot stands `inWater` metres under the pond's level, so that the water laps its stone face (on the
  // shelf's height its water-side toe stood a metre clear of the water).
  row('top-pond-bank', -160.5, 132.8, -.85, {place: 'top-pond', inWater: .25}),
  row('top-pond-gate', -157.5, 130.2, -.85, {place: 'top-pond'}),
]);

// The tunnel's portal stands at each mouth, sized to the bore: the kit's arch is the ring's, 3.22 m round, about its centre
// 3.22 m above the part's foot.
export const PORTAL_ARCH = freeze({radius: 3.22, centre: 3.22});

/** The buildings' pads, for the land: {id, x, z, radius}. */
export const FAR_KIT_PADS = freeze(FAR_KIT.filter(item => item.pad).map(item => freeze({id: item.part, x: item.x, z: item.z, radius: item.pad})));

/** The corners of a row's footprint in the Far Side's frame, after its turn. */
export function kitCorners(item) {
  const {footprint: f} = item, c = Math.cos(item.yaw), s = Math.sin(item.yaw);
  return [[f.minX, f.minZ], [f.maxX, f.minZ], [f.maxX, f.maxZ], [f.minX, f.maxZ]]
    .map(([x, z]) => ({x: item.x + x * c + z * s, z: item.z - x * s + z * c}));
}
